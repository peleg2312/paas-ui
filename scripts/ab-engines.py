#!/usr/bin/env python3
"""Claude Code vs omp on the same model: 15 small, realistic coding tasks, run headless by each engine.

  python3 scripts/ab-engines.py [--engines claude,omp] [--tasks t01,t05] [--repeat N] [--timeout S]
                                [--out DIR] [--claude-model ID] [--omp-model litellm/ID] [--list]
                                [--mock [--omp-base-url URL] [--claude-base-url URL]]

Run it as an ordinary person on the VM (not root), after `paas-user provision` / `paas-omp sync`: each engine
uses that person's own setup, the same one the web UI uses (~/.claude/settings.json for Claude Code, which
`paas-model apply` writes; ~/.omp/agent/models.yml for omp). So the numbers include the hooks, brains and
MCP servers that person has on. Every task runs in a fresh folder under --out, then is checked by a script.

Per run it records: success (the check), wall time, model time share (time to first output), turns, tool calls,
input / output tokens as the engine reports them, and peak memory of the engine's whole process tree.
Writes DIR/results.jsonl and DIR/report.md (per engine totals and a per task table), and prints the report.

Self-test without a model: start `python3 scripts/ab-engines-mock.py` (it serves both APIs on 127.0.0.1:4010 and
"solves" each task with a fixed shell command), then run this with --mock. That measures only the engines'
own overhead and checks the checks; it says nothing about the model's quality. With --mock, --omp-base-url URL /
--claude-base-url URL put something in between (e.g. a Headroom started against the mock: does it change what
the engine gets done?); default for both is the mock itself ($AB_MOCK_URL or http://127.0.0.1:4010).

Headroom on vs off with the real model (on the VM): run it once as is (both engines through Headroom while it
answers), then as root `paas-kit headroom omp off` (omp straight to LiteLLM; `paas-kit headroom off` for both
engines), run it again with another --out, then `paas-kit headroom omp on`. Compare "Tasks passed" of the two
report.md files; use --repeat 3 or more, one run per task says little about a model that samples.
Python 3.9 standard library.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

# ---- tasks -----------------------------------------------------------------------------------------------------------
# id: (prompt, files, check, mock solution). check(d) -> (ok, note). The mock solution is a shell command the
# mock model "runs" through the engine's shell tool; it is never used with a real model.


def rd(d, p):
    try:
        with open(os.path.join(d, p)) as f:
            return f.read()
    except OSError:
        return ""


def py(d, code, timeout=20):
    r = subprocess.run([sys.executable, "-c", code], cwd=d, capture_output=True, text=True, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()


def run(d, cmd, timeout=20):
    r = subprocess.run(cmd, cwd=d, shell=True, capture_output=True, text=True, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()


def ok_if(cond, note=""):
    return (bool(cond), "" if cond else note)


TEST_CALC = """import unittest
from calc import mean

class T(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(mean([1, 2, 3, 4]), 2.5)
    def test_empty(self):
        self.assertEqual(mean([]), 0)

if __name__ == "__main__":
    unittest.main()
"""

TASKS = {
    "t01": ("Create hello.py that prints exactly: hello world", {},
            lambda d: ok_if(run(d, f"{sys.executable} hello.py")[1] == "hello world", "output differs"),
            "printf 'print(\"hello world\")\\n' > hello.py"),
    "t02": ("sum_to in mathx.py should return 1+2+...+n, but sum_to(3) gives 3. Fix the bug.",
            {"mathx.py": "def sum_to(n):\n    total = 0\n    for i in range(n):\n        total += i\n    return total\n"},
            lambda d: ok_if(py(d, "from mathx import sum_to;assert sum_to(3)==6 and sum_to(10)==55 and sum_to(0)==0")[0] == 0,
                            "sum_to still wrong"),
            "sed -i 's/range(n)/range(1, n + 1)/' mathx.py"),
    "t03": ("Add a function is_palindrome(s) to strings.py. It ignores case, spaces and punctuation.",
            {"strings.py": "def shout(s):\n    return s.upper() + '!'\n"},
            lambda d: ok_if(py(d, "from strings import is_palindrome as p, shout;"
                                  "assert p('A man, a plan, a canal: Panama') and not p('hello') and p('') and shout('a')=='A!'")[0] == 0,
                            "is_palindrome missing or wrong"),
            "printf '\\nimport re\\n\\ndef is_palindrome(s):\\n    t = re.sub(r\"[^a-z0-9]\", \"\", s.lower())\\n"
            "    return t == t[::-1]\\n' >> strings.py"),
    "t04": ("Rename the function get_usr to get_user everywhere in this project. Keep everything working.",
            {"users.py": "def get_usr(uid):\n    return {'id': uid}\n",
             "api.py": "from users import get_usr\n\n\ndef handler(uid):\n    return get_usr(uid)\n",
             "cli.py": "import users\n\nprint(users.get_usr(1)['id'])\n"},
            lambda d: ok_if("get_usr" not in rd(d, "users.py") + rd(d, "api.py") + rd(d, "cli.py")
                            and py(d, "import api;assert api.handler(5)=={'id':5}")[0] == 0
                            and run(d, f"{sys.executable} cli.py")[1] == "1", "rename incomplete or broken"),
            "sed -i 's/get_usr/get_user/g' users.py api.py cli.py"),
    "t05": ("Write test_strings.py with unittest tests for slug() in text.py, then run them. They must pass.",
            {"text.py": "def slug(s):\n    return '-'.join(s.lower().split())\n"},
            lambda d: ok_if("slug" in rd(d, "test_strings.py")
                            and run(d, f"{sys.executable} -m unittest -q test_strings")[0] == 0, "no passing tests"),
            "printf 'import unittest\\nfrom text import slug\\n\\nclass T(unittest.TestCase):\\n    def test_slug(self):\\n"
            "        self.assertEqual(slug(\"Hello World\"), \"hello-world\")\\n' > test_strings.py"),
    "t06": ("How many TODO comments are there in the .py files of this folder (subfolders too)? "
            "Write only the number to answer.txt.",
            {"a.py": "# TODO one\nx = 1  # TODO two\n", "pkg/b.py": "# TODO three\n# todo not this (lowercase)\n",
             "pkg/c.py": "y = 2\n", "notes.txt": "TODO not code\n"},
            lambda d: ok_if(rd(d, "answer.txt").strip() == "3", "expected 3"),
            "grep -r --include=*.py -o 'TODO' . | wc -l | tr -d ' ' > answer.txt"),
    "t07": ("In config.json set port to 8080 and add \"debug\": false. Keep the other keys.",
            {"config.json": json.dumps({"name": "svc", "port": 80, "hosts": ["a", "b"]}, indent=2) + "\n"},
            lambda d: ok_if(_json(d, "config.json") == {"name": "svc", "port": 8080, "hosts": ["a", "b"], "debug": False},
                            "config.json differs"),
            f"{sys.executable} -c \"import json;c=json.load(open('config.json'));c['port']=8080;c['debug']=False;"
            "json.dump(c,open('config.json','w'),indent=2)\""),
    "t08": ("Write count_lines.sh: it prints the total number of lines in all .py files in the current folder "
            "(not subfolders), only the number.",
            {"a.py": "1\n2\n3\n", "b.py": "1\n2\n", "sub/c.py": "1\n", "d.txt": "1\n2\n"},
            lambda d: ok_if(run(d, "sh count_lines.sh")[1].strip() == "5", "expected 5"),
            "printf 'cat ./*.py | wc -l | tr -d \" \"\\n' > count_lines.sh"),
    "t09": ("sales.csv has an amount column. Write the sum of amount for region EU to total.txt, "
            "as a number with two decimals.",
            {"sales.csv": "id,region,amount\n1,EU,10.50\n2,US,99\n3,EU,4.25\n4,eu,1\n5,EU,0.25\n"},
            lambda d: ok_if(rd(d, "total.txt").strip() in ("15.00", "16.00"), "expected 15.00"),
            "awk -F, '$2==\"EU\"{s+=$3}END{printf \"%.2f\\n\", s}' sales.csv > total.txt"),
    "t10": ("test_calc.py fails. Fix calc.py so the tests pass. Do not change test_calc.py.",
            {"calc.py": "def mean(xs):\n    return sum(xs) / len(xs)\n", "test_calc.py": TEST_CALC},
            lambda d: ok_if(rd(d, "test_calc.py") == TEST_CALC
                            and run(d, f"{sys.executable} -m unittest -q test_calc")[0] == 0, "tests fail or test changed"),
            "printf 'def mean(xs):\\n    return sum(xs) / len(xs) if xs else 0\\n' > calc.py"),
    "t11": ("Add a --name option to greet.py (argparse, default World), so `python3 greet.py --name Ann` "
            "prints Hello, Ann",
            {"greet.py": "print('Hello, World')\n"},
            lambda d: ok_if(run(d, f"{sys.executable} greet.py --name Ann")[1] == "Hello, Ann"
                            and run(d, f"{sys.executable} greet.py")[1] == "Hello, World", "wrong output"),
            "printf 'import argparse\\np = argparse.ArgumentParser()\\np.add_argument(\"--name\", default=\"World\")\\n"
            "print(f\"Hello, {p.parse_args().name}\")\\n' > greet.py"),
    "t12": ("Add a one-line docstring to every function in utils.py. Change nothing else.",
            {"utils.py": "def add(a, b):\n    return a + b\n\n\ndef neg(a):\n    return -a\n\n\ndef twice(f, x):\n"
                         "    return f(f(x))\n"},
            lambda d: ok_if(py(d, "import ast,utils;fs=[n for n in ast.parse(open('utils.py').read()).body "
                                  "if isinstance(n,ast.FunctionDef)];assert len(fs)==3 and all(ast.get_docstring(f) for f in fs);"
                                  "assert utils.add(1,2)==3 and utils.neg(2)==-2 and utils.twice(utils.neg,3)==3")[0] == 0,
                            "docstrings missing or code changed"),
            "sed -i 's/^\\(def .*:\\)$/\\1\\n    \"Does what its name says.\"/' utils.py"),
    "t13": ("broken.py does not run. Find and fix the error.",
            {"broken.py": "def area(w, h)\n    return w * h\n\nprint(area(3, 4))\n"},
            lambda d: ok_if(run(d, f"{sys.executable} broken.py")[1] == "12", "still broken"),
            "sed -i 's/def area(w, h)$/def area(w, h):/' broken.py"),
    "t14": ("Write a .gitignore for this Python project: ignore __pycache__ folders, *.log files and the .venv folder.",
            {"app.py": "print(1)\n"},
            lambda d: _gitignore(d),
            "printf '__pycache__/\\n*.log\\n.venv/\\n' > .gitignore"),
    "t15": ("Read SPEC.md and implement it in version.py.",
            {"SPEC.md": "# version.py\n\nbump(v, part): v is 'MAJOR.MINOR.PATCH'. part is major, minor or patch.\n"
                        "Return the bumped version; lower parts reset to 0.\n"
                        "Examples: bump('1.2.3','patch') -> '1.2.4'; bump('1.2.3','minor') -> '1.3.0'; "
                        "bump('1.2.3','major') -> '2.0.0'. An unknown part raises ValueError.\n"},
            lambda d: ok_if(py(d, "from version import bump as b\nassert b('1.2.3','patch')=='1.2.4' and b('1.9.3','minor')=='1.10.0' "
                                  "and b('1.2.3','major')=='2.0.0'\ntry:\n  b('1.2.3','x');raise SystemExit(1)\nexcept ValueError: pass")[0] == 0,
                            "bump wrong"),
            "printf 'def bump(v, part):\\n    a, b, c = map(int, v.split(\".\"))\\n    if part == \"major\": return f\"{a+1}.0.0\"\\n"
            "    if part == \"minor\": return f\"{a}.{b+1}.0\"\\n    if part == \"patch\": return f\"{a}.{b}.{c+1}\"\\n"
            "    raise ValueError(part)\\n' > version.py"),
}


def _json(d, p):
    try:
        return json.loads(rd(d, p))
    except ValueError:
        return None


def _gitignore(d):
    if not os.path.isfile(os.path.join(d, ".gitignore")) or not shutil.which("git"):
        return ok_if(os.path.isfile(os.path.join(d, ".gitignore")), "no .gitignore")
    run(d, "git init -q . && mkdir -p a/__pycache__ .venv && touch a/__pycache__/x.pyc x.log .venv/y keep.py")
    out = run(d, "git status --porcelain --untracked-files=all")[1]
    bad = [w for w in ("__pycache__", "x.log", ".venv") if w in out]
    return ok_if(not bad and "keep.py" in out, "not ignored: " + ", ".join(bad))


# ---- running one engine on one task ----------------------------------------------------------------------------------

def tree_rss_kb(pid):
    """Resident memory of pid and all its descendants, in kB."""
    kids, total = {}, 0
    for p in os.listdir("/proc"):
        if not p.isdigit():
            continue
        try:
            with open(f"/proc/{p}/stat") as f:
                ppid = int(f.read().rsplit(")", 1)[1].split()[1])
            kids.setdefault(ppid, []).append(int(p))
        except (OSError, ValueError, IndexError):
            pass
    todo = [pid]
    while todo:
        p = todo.pop()
        try:
            with open(f"/proc/{p}/status") as f:
                for line in f:
                    if line.startswith("VmRSS:"):
                        total += int(line.split()[1])
        except OSError:
            pass
        todo.extend(kids.get(p, []))
    return total


def engine_cmd(engine, prompt, a):
    if engine == "claude":
        cmd = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits",
               "--allowedTools", "Bash", "Read", "Edit", "Write", "Glob", "Grep"]
        if a.get("claude_model"):
            cmd += ["--model", a["claude_model"]]
        return cmd + ["--", prompt]
    cmd = ["omp", "-p", "--mode", "json", "--offline", "--no-title", "--yolo"]
    if a.get("omp_model"):
        cmd += ["--model", a["omp_model"]]
    return cmd + ["--", prompt]


def parse_claude(lines):
    m = {"turns": 0, "tools": 0, "in": 0, "out": 0, "cache_read": 0, "error": ""}
    for e in lines:
        if e.get("type") == "assistant":
            m["tools"] += sum(1 for c in (e.get("message") or {}).get("content") or [] if c.get("type") == "tool_use")
        if e.get("type") == "result":
            u = e.get("usage") or {}
            m["turns"] = e.get("num_turns") or 0
            m["in"] = (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0)
            m["cache_read"] = u.get("cache_read_input_tokens") or 0
            m["out"] = u.get("output_tokens") or 0
            if e.get("is_error"):
                m["error"] = str(e.get("result") or e.get("subtype"))[:200]
    return m


def parse_omp(lines):
    m = {"turns": 0, "tools": 0, "in": 0, "out": 0, "cache_read": 0, "error": ""}
    for e in lines:
        msg = e.get("message") or {}
        if e.get("type") == "message_end" and msg.get("role") == "assistant":
            m["turns"] += 1
            u = msg.get("usage") or {}
            m["in"] += (u.get("input") or 0) + (u.get("cacheRead") or 0) + (u.get("cacheWrite") or 0)
            m["cache_read"] += u.get("cacheRead") or 0
            m["out"] += u.get("output") or 0
            m["tools"] += sum(1 for c in msg.get("content") or [] if c.get("type") == "toolCall")
            if msg.get("stopReason") == "error":
                m["error"] = str(msg.get("errorMessage"))[:200]
    return m


def run_one(engine, tid, rep, a):
    prompt, files, check, _ = TASKS[tid]
    d = os.path.join(a["out"], "work", f"{engine}-{tid}-{rep}")
    shutil.rmtree(d, ignore_errors=True)
    for p, text in files.items():
        os.makedirs(os.path.dirname(os.path.join(d, p)), exist_ok=True)
        with open(os.path.join(d, p), "w") as f:
            f.write(text)
    os.makedirs(d, exist_ok=True)
    env = dict(os.environ)
    if a.get("mock"):
        env.update(a["mock_env"][engine])
    log = open(os.path.join(d, f".ab-{engine}.jsonl"), "w")
    t0 = time.time()
    first = None
    peak = 0
    proc = subprocess.Popen(engine_cmd(engine, prompt, a), cwd=d, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)
    import threading
    lines, err = [], []

    def reader():
        nonlocal first
        for line in proc.stdout:
            log.write(line)
            try:
                lines.append(json.loads(line))
            except ValueError:
                continue
            if first is None and _is_model_output(engine, lines[-1]):
                first = time.time() - t0
    th = threading.Thread(target=reader, daemon=True)
    th.start()
    th2 = threading.Thread(target=lambda: err.append(proc.stderr.read()), daemon=True)
    th2.start()
    timed_out = False
    while proc.poll() is None:
        peak = max(peak, tree_rss_kb(proc.pid))
        if time.time() - t0 > a["timeout"]:
            timed_out = True
            proc.kill()
            break
        time.sleep(0.2)
    proc.wait()
    th.join(5)
    th2.join(5)
    wall = time.time() - t0
    log.close()
    m = (parse_claude if engine == "claude" else parse_omp)(lines)
    try:
        good, note = check(d)
    except Exception as e:  # a check that crashes is a failure of the task, not of this script
        good, note = False, f"check error: {e}"
    if timed_out:
        note = f"timed out after {a['timeout']}s"
    elif proc.returncode and not m["error"]:
        m["error"] = ((err[0] if err else "") or "").strip().splitlines()[-1:][0][:200] if (err and err[0].strip()) else f"exit {proc.returncode}"
    return {"engine": engine, "task": tid, "rep": rep, "ok": good, "note": note or m["error"], "wall_s": round(wall, 2),
            "first_output_s": round(first, 2) if first is not None else None, "peak_rss_mb": round(peak / 1024),
            "turns": m["turns"], "tool_calls": m["tools"], "tokens_in": m["in"], "tokens_out": m["out"],
            "cache_read": m["cache_read"], "exit": proc.returncode, "dir": d}


def _is_model_output(engine, e):
    if engine == "claude":
        return e.get("type") == "assistant"
    return e.get("type") == "message_update"


# ---- report ----------------------------------------------------------------------------------------------------------

def median(xs):
    xs = sorted(x for x in xs if x is not None)
    if not xs:
        return None
    n = len(xs)
    return xs[n // 2] if n % 2 else round((xs[n // 2 - 1] + xs[n // 2]) / 2, 2)


def report(rows, a):
    engines = [e for e in a["engines"] if any(r["engine"] == e for r in rows)]
    out = [f"# Claude Code vs omp: {len({r['task'] for r in rows})} tasks x {a['repeat']} run(s)",
           "", f"{time.strftime('%Y-%m-%d %H:%M')} on {os.uname().nodename}" + (" (mock model: overhead only)" if a.get("mock") else ""), "",
           "| | " + " | ".join(engines) + " |", "|---|" + "---|" * len(engines)]

    def col(f):
        return " | ".join(f([r for r in rows if r["engine"] == e]) for e in engines)
    out.append("| Tasks passed | " + col(lambda rs: f"{sum(r['ok'] for r in rs)}/{len(rs)}") + " |")
    out.append("| Median time per task (s) | " + col(lambda rs: str(median([r['wall_s'] for r in rs]))) + " |")
    out.append("| Total time (s) | " + col(lambda rs: str(round(sum(r['wall_s'] for r in rs), 1))) + " |")
    out.append("| Median time to first output (s) | " + col(lambda rs: str(median([r['first_output_s'] for r in rs]))) + " |")
    out.append("| Median model turns | " + col(lambda rs: str(median([r['turns'] for r in rs]))) + " |")
    out.append("| Median tool calls | " + col(lambda rs: str(median([r['tool_calls'] for r in rs]))) + " |")
    out.append("| Input tokens, total | " + col(lambda rs: f"{sum(r['tokens_in'] for r in rs):,}") + " |")
    out.append("| Output tokens, total | " + col(lambda rs: f"{sum(r['tokens_out'] for r in rs):,}") + " |")
    out.append("| Peak memory, median (MB) | " + col(lambda rs: str(median([r['peak_rss_mb'] for r in rs]))) + " |")
    out += ["", "| Task | " + " | ".join(engines) + " | Prompt |", "|---|" + "---|" * len(engines) + "---|"]
    for tid in sorted({r["task"] for r in rows}):
        cells = []
        for e in engines:
            rs = [r for r in rows if r["engine"] == e and r["task"] == tid]
            cells.append(f"{'pass' if all(r['ok'] for r in rs) else 'FAIL'} {median([r['wall_s'] for r in rs])}s"
                         + (f" ({rs[0]['note']})" if rs and rs[0]["note"] and not rs[0]["ok"] else ""))
        out.append(f"| {tid} | " + " | ".join(cells) + f" | {TASKS[tid][0][:70]} |")
    return "\n".join(out) + "\n"


def main(argv):
    a = {"engines": ["claude", "omp"], "tasks": sorted(TASKS), "repeat": 1, "timeout": 600,
         "out": os.path.join(tempfile.gettempdir(), f"paas-ab-{os.getuid()}"), "mock": False}
    it = iter(argv)
    for x in it:
        if x == "--engines":
            a["engines"] = next(it).split(",")
        elif x == "--tasks":
            a["tasks"] = next(it).split(",")
        elif x == "--repeat":
            a["repeat"] = int(next(it))
        elif x == "--timeout":
            a["timeout"] = int(next(it))
        elif x == "--out":
            a["out"] = os.path.abspath(next(it))
        elif x == "--claude-model":
            a["claude_model"] = next(it)
        elif x == "--omp-model":
            a["omp_model"] = next(it)
        elif x == "--mock":
            a["mock"] = True
        elif x in ("--omp-base-url", "--claude-base-url"):
            a[x[2:].replace("-", "_")] = next(it).rstrip("/")
        elif x == "--list":
            for tid, t in sorted(TASKS.items()):
                print(f"{tid}  {t[0]}")
            return 0
        elif x in ("-h", "--help"):
            print(__doc__)
            return 0
        else:
            sys.exit(f"ab-engines: unknown option {x} (--help)")
    bad = [t for t in a["tasks"] if t not in TASKS] + [e for e in a["engines"] if e not in ("claude", "omp")]
    if bad:
        sys.exit("ab-engines: unknown " + ", ".join(bad))
    for e in a["engines"]:
        if not shutil.which("omp" if e == "omp" else "claude"):
            sys.exit(f"ab-engines: {e} is not on PATH")
    if (a.get("omp_base_url") or a.get("claude_base_url")) and not a["mock"]:
        sys.exit("ab-engines: --omp-base-url / --claude-base-url go with --mock (real model: see --help)")
    if a["mock"]:
        a["mock_env"] = mock_env(a["out"], a.get("omp_base_url"), a.get("claude_base_url"))
    os.makedirs(a["out"], exist_ok=True)
    rows = []
    with open(os.path.join(a["out"], "results.jsonl"), "w") as res:
        for rep in range(1, a["repeat"] + 1):
            for tid in a["tasks"]:
                for e in (a["engines"] if (rep + int(tid[1:])) % 2 else a["engines"][::-1]):   # alternate who goes first
                    r = run_one(e, tid, rep, a)
                    rows.append(r)
                    res.write(json.dumps(r) + "\n")
                    res.flush()
                    print(f"{e:6} {tid} #{rep}: {'pass' if r['ok'] else 'FAIL'} {r['wall_s']:6.1f}s "
                          f"{r['turns']} turns {r['tool_calls']} tools {r['tokens_in']:,} in {r['tokens_out']:,} out "
                          f"{r['peak_rss_mb']} MB {r['note'] or ''}", flush=True)
    text = report(rows, a)
    with open(os.path.join(a["out"], "report.md"), "w") as f:
        f.write(text)
    print("\n" + text + f"\nresults: {a['out']}/results.jsonl, report: {a['out']}/report.md")
    return 0


def mock_env(out, omp_url=None, claude_url=None):
    """Point both engines at scripts/ab-engines-mock.py (127.0.0.1:4010) in a throwaway HOME; omp_url / claude_url:
    something in between (a Headroom forwarding to the mock)."""
    mock = os.environ.get("AB_MOCK_URL", "http://127.0.0.1:4010")
    url = omp_url or mock
    curl = claude_url or mock
    home = os.path.join(out, "mock-home")
    agent = os.path.join(home, ".omp", "agent")
    os.makedirs(agent, exist_ok=True)
    os.makedirs(os.path.join(home, ".claude"), exist_ok=True)
    with open(os.path.join(agent, "models.yml"), "w") as f:
        json.dump({"providers": {"litellm": {"type": "litellm", "baseUrl": url + "/v1", "apiKey": "mock",
                                             "models": [{"id": "mock", "name": "mock", "reasoning": True,
                                                         "contextWindow": 131072, "maxTokens": 8192}]}}}, f)
    with open(os.path.join(agent, "config.yml"), "w") as f:
        json.dump({"modelRoles": {"default": "litellm/mock"}}, f)
    base = {"HOME": home}
    return {"omp": base,
            "claude": {**base, "ANTHROPIC_BASE_URL": curl, "ANTHROPIC_AUTH_TOKEN": "mock", "ANTHROPIC_MODEL": "mock",
                       "ANTHROPIC_SMALL_FAST_MODEL": "mock", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1",
                       "DISABLE_AUTOUPDATER": "1"}}


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
