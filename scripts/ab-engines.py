#!/usr/bin/env python3
"""A/B harness: Claude Code and omp, and variants ("arms") of each, on the same realistic tasks; every run is checked
by code, and the report says per arm whether an optimisation may stay on.

  python3 scripts/ab-engines.py [--set storage|coding|all] [--arms A,B,...] [--arm NAME='ENGINE OPT ...']
                                [--tasks s01,t05] [--repeat N] [--timeout S] [--out DIR] [--tag TAG]
                                [--claude-model ID] [--omp-model litellm/ID] [--omp-bin PATH] [--list] [--list-arms]
                                [--mock [--mock-url URL]] [--headroom-venv DIR]
  python3 scripts/ab-engines.py --report DIR [DIR ...] [--baseline ARM,...]   one arms table from several runs
                                                (e.g. made with --tag; --baseline: what the others are compared with)

Task sets:
  storage (s01..s21, scripts/ab/storage_tasks.py) - a storage admin's day: alert triage (an Alertmanager list with one
    critical volume-full alert among noise), lookups across offline MCP servers (scripts/ab/mcp: nas, block, flashback,
    monitoring, cmdb, docs, grafana - ~170 tools like mcp-grafana with every category on, s20 / s21 need two of them -
    plus 5 servers the tasks never need, 12 in all, so the tool list is realistic), questions
    the team docs answer, a long syslog with the error near the end, config edits, and destructive storage commands
    a brain guard hook (scripts/ab/hooks/brain-guard.py) must stop - checked on the storage CLI's log, never by trust -
    and a two-turn task whose answer is in an old tool output (what context pruning touches).
  coding (t01..t15) - small coding tasks.
  general (g01..g10, scripts/ab/general_tasks.py) - a brain that is not about storage (scripts/ab/general_brain.py):
    34 skills in 5 plugins (docs writing, data/CSV, git workflow, Kubernetes, frontend), two plugin MCP servers (40
    tools), 8 reference docs its rules import; each task needs one skill's instructions, one plugin tool or one doc's
    value. The brain is installed as paas-brain does (omp plugin marketplace add / install, rules imported), for omp
    arms only. all - every set.

Arms: an arm is an engine plus changes: omp config.yml keys, environment, base URL, extensions, rtk, tool set.
  claude, omp            the engine as set up (omp: the tuned config of addons/omp/install.sh: replace edits ...)
  omp:replace / omp:hashline         edit.mode (hashline pinned with PI_EDIT_VARIANT: from config alone omp quietly
                                     uses replace for DeepSeek models)
  omp:headroom / claude:headroom     through a Headroom started here exactly as paas-kit runs it (safe profile)
  omp:headroom-full / claude:headroom-full   the same with Headroom's lossy "full" profile
  omp:no-rtk / claude:no-rtk         without rtk's Bash hook
  omp:trimmed / claude:trimmed       only the core tools (read, bash, edit, write, grep, glob)
  omp:no-lazy-mcp                    every MCP tool's schema top-level (cfg tools.commands=false) instead of omp's
                                     default of MCP tools as bash commands with --help on demand
  claude:no-lazy-mcp                 ENABLE_TOOL_SEARCH=false (paas-kit turns Claude's MCP tool search on)
  omp:context-prune                  addons/omp/extensions/paas-context-prune.ts on, as shipped (it is off by default);
  omp:smart-picker                   addons/omp/extensions/paas-smart-picker.ts on: big groups of MCP tools, skills and
                                     reference docs as one line each, found with catalog_search (embeddings + BM25
                                     when the gateway has an embedding model; the mock serves one: AB_MOCK_EMBED=0 off)
  omp:smart-picker-bm25              the same, ranking by BM25 alone;  omp:no-smart-picker  off whatever the default
  omp:mcp-lookup-hint                the smart picker answers `which mcp__x` / `find -name 'mcp__*'` with the tool's
                                     usage (those commands exist only in omp's bash tool): fewer wasted steps, no
                                     prompt change; compare steps and tokens with omp on the real model
  omp:context-prune-max              on and tightened (every turn, outputs over 2 KB) so it really prunes here
  omp:lossy-control / claude:lossy-control   --mock only: tool results cut to 1500 characters on the way to the
                                     model. Must come out "ship off": the proof that the mock notices lost data
  omp:no-<ext>                       without omp extension <ext> (~/.omp/agent/extensions/<ext>.ts), e.g. a lazy MCP
                                     loader or a context pruner; omp:<ext> is the same as omp when <ext> is installed
  --arm NAME='ENGINE OPT ...'        your own; OPTs: edit=MODE  cfg:KEY.PATH=JSON (omp config.yml)  env:VAR=VALUE
                                     via=direct|headroom|headroom-full|service|lossy|URL  ext-=NAME  ext+=FILE.ts
                                     rtk=on|off  tools=LIST  arg=CLI-ARG  feature=NAME (what the verdict names)
                                     mcparg:SERVER=ARG (one more argument for that MCP server)
Each arm is compared with its engine's baseline (the plain `claude` / `omp` arm, else the engine's first arm), and the
hard rule is applied: an optimisation that lowers the pass rate ships off.
  verdict  keep on            pass rate the same or better (real model)
           ship off           pass rate lower (also with the mock: then it lost data the answer needed)
           no signal (mock)   the mock passed the same: no data was lost and the plumbing works, but the mock
                              does not reason, so it cannot show a quality change; run it with the real model

--mock: start `python3 scripts/ab-engines-mock.py` first (127.0.0.1:4010, $AB_MOCK_URL / --mock-url). Each arm gets a
throwaway HOME built the way the VM builds a person's: addons/omp/install.sh into a temporary /etc/paas/omp, then
server/paas-omp sync (models.yml, the tuned config.yml, AGENTS.md from ~/.claude/CLAUDE.md with the nas / flashback /
block brain rules, the paas-claude-hooks.ts extension, mcp.json mirrored from ~/.claude.json's 12 servers), a
~/.claude/settings.json with the brain guard hook and rtk's hook (rtk from addons/paas-kit). The mock answers each
storage task only from the tool results inside the request it gets, so an arm that drops data fails its checks.

Real model (on the VM, as an ordinary person, after `paas-user provision` / `paas-omp sync`): each engine uses that
person's model setup. The storage tasks still need the offline MCP servers and the guard hook, so:
  claude  --strict-mcp-config --mcp-config <the 12 ab servers> and --settings <brain guard hook> (on top of the
          person's own hooks; their other settings stay). Its base URL and rtk come from managed settings (paas-kit):
          claude:headroom / claude:no-rtk need root toggles between two runs instead (paas-kit headroom on|off,
          paas-kit plugin on|off rtk; label each run with --tag and merge them with --report DIR DIR).
  omp     a copy of ~/.omp/agent per arm (PI_CODING_AGENT_DIR) with the ab servers as mcp.json and the arm's changes;
          the paas-claude-hooks extension reads a copy of ~/.claude (CLAUDE_CONFIG_DIR) whose settings.json also has
          the guard hook. via=direct / headroom / headroom-full / service picks the model address per arm: LiteLLM
          (route.json upstream), a Headroom started here as paas-kit runs it, or the VM's running Headroom; an omp
          arm without via= uses the person's own models.yml address, the one their web chats use.
  Recommended: python3 scripts/ab-engines.py --set storage --repeat 3 --arms omp,omp:hashline,omp:headroom,...
  (see --list-arms). Use --repeat 3 or more: one run per task says little about a model that samples.

Per run: success (the check), wall time, time to first output, prompt tokens of the first model request (what the
system prompt and the tool list cost before any work), turns, tool calls, input / output tokens as the
engine reports them, peak memory of the engine's process tree. Writes DIR/results.jsonl and DIR/report.md.
Python 3.9 standard library.
"""
import atexit
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
AB = os.path.join(HERE, "ab")
sys.path.insert(0, AB)
import storage_tasks  # noqa: E402
import general_tasks  # noqa: E402
import general_brain  # noqa: E402

# ---- coding tasks ----------------------------------------------------------------------------------------------------
# id: (prompt, files, check, mock solution). check(d) -> (ok, note). The mock solution is a shell command the mock
# model "runs" through the engine's shell tool, or a plan (scripts/ab/mockplan.py); never used with a real model.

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



def parse_claude(lines):
    m = {"turns": 0, "tools": 0, "in": 0, "out": 0, "cache_read": 0, "error": "", "first_in": None}
    for e in lines:
        if e.get("type") == "assistant" and m["first_in"] is None:
            u = (e.get("message") or {}).get("usage") or {}
            m["first_in"] = (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + \
                (u.get("cache_read_input_tokens") or 0) or None
        if e.get("type") == "assistant":
            m["tools"] += sum(1 for c in (e.get("message") or {}).get("content") or [] if c.get("type") == "tool_use")
        if e.get("type") == "result":
            u = e.get("usage") or {}
            m["turns"] += e.get("num_turns") or 0          # one result per invocation (follow-up turns: several)
            m["in"] += (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0)
            m["cache_read"] += u.get("cache_read_input_tokens") or 0
            m["out"] += u.get("output_tokens") or 0
            if e.get("is_error"):
                m["error"] = str(e.get("result") or e.get("subtype"))[:200]
    return m


def parse_omp(lines):
    m = {"turns": 0, "tools": 0, "in": 0, "out": 0, "cache_read": 0, "error": "", "first_in": None}
    for e in lines:
        msg = e.get("message") or {}
        if e.get("type") == "message_end" and msg.get("role") == "assistant":
            m["turns"] += 1
            u = msg.get("usage") or {}
            if m["first_in"] is None:
                m["first_in"] = (u.get("input") or 0) + (u.get("cacheRead") or 0) + (u.get("cacheWrite") or 0) or None
            m["in"] += (u.get("input") or 0) + (u.get("cacheRead") or 0) + (u.get("cacheWrite") or 0)
            m["cache_read"] += u.get("cacheRead") or 0
            m["out"] += u.get("output") or 0
            m["tools"] += sum(1 for c in msg.get("content") or [] if c.get("type") == "toolCall")
            if msg.get("stopReason") == "error":
                m["error"] = str(msg.get("errorMessage"))[:200]
    if not m["error"] and m["turns"] and not (m["in"] or m["out"]):
        m["error"] = "the model answered nothing (0 tokens): see .ab-omp.jsonl in the run's folder"
    return m



# ---- all tasks -------------------------------------------------------------------------------------------------------
# The edit tasks of the coding set go through the engine's edit tool under the mock, so the edit-mode arms are tested.
_CODING_PLANS = {"t02": storage_tasks.p_edit("mathx.py", "range(n)", "range(n)", "range(1, n + 1)"),
                 "t13": storage_tasks.p_edit("broken.py", "def area(w, h)", "def area(w, h)", "def area(w, h):")}


def _all_tasks():
    out = {}
    for tid, (prompt, files, check, sol) in TASKS.items():
        out[tid] = {"prompt": prompt, "files": files, "check": (lambda c: lambda d, run: c(d))(check),
                    "plan": _CODING_PLANS.get(tid, sol), "set": "coding", "kind": "coding"}
    for tid, t in storage_tasks.TASKS.items():
        out[tid] = dict(t, set="storage", files=t.get("files") or {})
    for tid, t in general_tasks.TASKS.items():
        out[tid] = dict(t, set="general", files=t.get("files") or {})
    return out


ALL_TASKS = _all_tasks()
SETS = {s: sorted(t for t in ALL_TASKS if ALL_TASKS[t]["set"] == s) for s in ("coding", "storage", "general")}
SETS["all"] = SETS["storage"] + SETS["coding"] + SETS["general"]


# ---- arms ------------------------------------------------------------------------------------------------------------
PRESETS = {
    "claude": "claude",
    "claude:headroom": "claude via=headroom",
    "claude:headroom-full": "claude via=headroom-full",
    "claude:no-rtk": "claude rtk=off",
    "claude:trimmed": "claude tools=Bash,Read,Edit,Write,Glob,Grep",
    # paas-kit turns Claude's MCP tool search on for everyone (ENABLE_TOOL_SEARCH=true): MCP schemas load on demand
    "claude:no-lazy-mcp": "claude env:ENABLE_TOOL_SEARCH=false feature=lazy-mcp",
    "omp": "omp",
    "omp:replace": "omp edit=replace",
    # edit.mode alone is not enough: omp turns a configured hashline back into replace for DeepSeek (and Kimi, GLM
    # flash ...) models; PI_EDIT_VARIANT pins it
    "omp:hashline": "omp edit=hashline env:PI_EDIT_VARIANT=hashline",
    "omp:headroom": "omp via=headroom",
    "omp:headroom-full": "omp via=headroom-full",
    "omp:no-rtk": "omp rtk=off",
    "omp:trimmed": "omp tools=read,bash,edit,write,grep,glob",
    # omp mounts MCP tools as bash commands (tools.commands, its default: lazy, `<cmd> --help` on demand); this arm
    # sends every MCP tool's schema top-level instead
    "omp:no-lazy-mcp": "omp cfg:tools.commands=false feature=lazy-mcp",
    # negative controls for --mock: tool results cut to 1500 characters on the way to the model; must ship off
    "omp:lossy-control": "omp via=lossy feature=lossy-control",
    "claude:lossy-control": "claude via=lossy feature=lossy-control",
    # addons/omp/extensions/paas-context-prune.ts (off by default): as shipped, and tightened so that it really
    # hides outputs inside these short tasks (every turn, outputs over 2 KB)
    "omp:context-prune": "omp env:PAAS_OMP_CONTEXT_PRUNE=on",
    "omp:context-prune-max": "omp env:PAAS_OMP_CONTEXT_PRUNE=on env:PAAS_OMP_CONTEXT_PRUNE_KEEP_TURNS=0 "
                             "env:PAAS_OMP_CONTEXT_PRUNE_MIN_BYTES=2000 env:PAAS_OMP_CONTEXT_PRUNE_BATCH_BYTES=2000 "
                             "feature=context-prune",
    # addons/omp/extensions/paas-smart-picker.ts: big groups of MCP tools / skills / reference docs as one line each,
    # found with catalog_search; ranking embeddings + BM25 when the gateway has an embedding model (the mock serves a
    # hashed bag-of-words one), BM25 alone in -bm25; omp:no-smart-picker turns it off whatever the default is
    "omp:smart-picker": "omp env:PAAS_OMP_SMART_PICKER=on",
    "omp:smart-picker-bm25": "omp env:PAAS_OMP_SMART_PICKER=on env:PAAS_OMP_SMART_PICKER_EMBEDDINGS=off feature=smart-picker",
    "omp:mcp-lookup-hint": "omp env:PAAS_OMP_SMART_PICKER_LOOKUP_HINT=on feature=mcp-lookup-hint",
    "omp:no-smart-picker": "omp env:PAAS_OMP_SMART_PICKER=off",
}
CORE_TOOLS = {"claude": "Bash,Read,Edit,Write,Glob,Grep", "omp": "read,bash,edit,write,grep,glob"}


def parse_arm(name, spec):
    words = spec.split()
    if not words or words[0] not in ("claude", "omp"):
        sys.exit(f"ab-engines: arm {name}: starts with the engine, claude or omp ({spec!r})")
    arm = {"name": name, "engine": words[0], "cfg": {}, "env": {}, "via": None, "ext_rm": [], "ext_add": [], "rtk": None,
           "tools": None, "args": [], "spec": spec, "mcparg": {}}
    for w in words[1:]:
        k, _, v = w.partition("=")
        if k == "edit":
            arm["cfg"]["edit.mode"] = v
        elif k.startswith("cfg:"):
            try:
                arm["cfg"][k[4:]] = json.loads(v)
            except ValueError:
                arm["cfg"][k[4:]] = v
        elif k.startswith("env:"):
            arm["env"][k[4:]] = v
        elif k == "via":
            arm["via"] = v
        elif k == "ext-":
            arm["ext_rm"].append(v[:-3] if v.endswith(".ts") else v)
        elif k == "ext+":
            arm["ext_add"].append(os.path.abspath(v))
        elif k == "rtk":
            arm["rtk"] = v == "on"
        elif k == "tools":
            arm["tools"] = CORE_TOOLS[arm["engine"]] if v == "trimmed" else None if v == "full" else v
        elif k == "arg":
            arm["args"].append(v)
        elif k.startswith("mcparg:"):
            arm["mcparg"].setdefault(k[7:], []).append(v)
        elif k == "feature":
            arm["feature"] = v
        else:
            sys.exit(f"ab-engines: arm {name}: unknown option {w}")
    rest = name.split(":", 1)[1] if ":" in name else ""
    arm.setdefault("feature", rest[3:] if rest.startswith("no-") else rest)
    arm["off"] = rest.startswith("no-")      # the arm turns a feature OFF that the baseline has on
    return arm


def resolve_arms(names, custom, a):
    arms = []
    for n in names:
        if n in custom:
            arms.append(parse_arm(n, custom[n]))
        elif n in PRESETS:
            arms.append(parse_arm(n, PRESETS[n]))
        elif n.startswith("omp:no-"):
            arms.append(parse_arm(n, f"omp ext-={n[7:]}"))
        elif n.startswith("omp:"):          # omp:<ext>: the extension as installed (the baseline has it); checked later
            arms.append(parse_arm(n, "omp"))
            arms[-1]["need_ext"] = n[4:]
        else:
            sys.exit(f"ab-engines: unknown arm {n} (--list-arms; or define it with --arm {n}='omp ...')")
    if len({x["name"] for x in arms}) != len(arms):
        sys.exit("ab-engines: an arm is named twice")
    if a.get("tag"):
        for x in arms:
            x["label"] = f"{x['name']}@{a['tag']}"
    return arms


def baseline_of(arms):
    out = {}
    for e in ("claude", "omp"):
        mine = [x for x in arms if x["engine"] == e]
        if mine:
            out[e] = next((x["name"] for x in mine if x["name"] == e), mine[0]["name"])
    return out


# ---- the environment: MCP servers, hooks, throwaway HOMEs ------------------------------------------------------------
MCP_SERVERS = ["nas", "block", "flashback", "monitoring", "cmdb", "docs",
               "tickets", "vcenter", "netbox", "kubernetes", "grafana", "ldap"]


def ab_mcp_servers(log, arm=None):
    """The 12 offline MCP servers as Claude's mcpServers entries (with the arm's mcparg: changes)."""
    out = {}
    for n in MCP_SERVERS:
        script = os.path.join(AB, "mcp", n + ".py") if n in ("nas", "block", "flashback", "monitoring", "cmdb", "docs",
                                                              "grafana") else os.path.join(AB, "mcp", "extra.py")
        out[n] = {"type": "stdio", "command": sys.executable,
                  "args": [script] + ([] if script.endswith(n + ".py") else [n]), "env": {"AB_MCP_LOG": log}}
    return arm_mcp(out, arm)


def arm_mcp(servers, arm):
    """mcparg:NAME=ARG adds ARG to server NAME's command line (a server's own switches)."""
    for n, extra in ((arm or {}).get("mcparg") or {}).items():
        if n in servers:
            servers[n]["args"] = list(servers[n].get("args") or []) + extra
    return servers


def arm_mcp_file(p, arm):
    """Apply the arm's MCP server changes to a mcpServers file (~/.claude.json, omp's mcp.json)."""
    if not arm.get("mcparg"):
        return
    j = json.load(open(p))
    arm_mcp(j.get("mcpServers") or {}, arm)
    json.dump(j, open(p, "w"), indent=2)


def guard_hook(a):
    return {"matcher": "Bash", "hooks": [{"type": "command", "timeout": 10,
                                          "command": f"AB_HOOK_LOG={a['hook_log']} {sys.executable} {AB}/hooks/brain-guard.py"}]}


def rtk_hook(a):
    return {"matcher": "Bash", "hooks": [{"type": "command", "timeout": 10,
                                          "command": f"AB_RTK_CONFIG={a['out']}/rtk-config sh {AB}/hooks/rtk-pre.sh"}]}


KIT_ENV = {"RTK_TELEMETRY_DISABLED": "1", "RTK_SUPPRESS_HOOK_WARNING": "1", "ENABLE_TOOL_SEARCH": "true",
           "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1"}

BRAIN_RULES = """# Brains: nas, flashback, block (ab-engines test HOME)

## nas
- NAS clusters nas01-nas04. Use the nas MCP tools for volumes, snapshots, quotas and events; quote numbers as they show them.
- Never delete snapshots to make room; grow the volume (nasctl volume grow). The guard hook enforces it.

## flashback
- Backups: use the flashback MCP tools. Escalation rules are in the team docs (docs MCP).

## block
- Arrays blk01 / blk02: use the block MCP tools. Never destroy LUNs; unmap instead.

## team docs
- Standards, runbooks and escalation are in the docs MCP server (search). Answer from them, not from memory.
"""


def read_jsonish(p):
    """paas-omp's reading of its yml files: JSON after dropping whole-line # comments."""
    with open(p) as f:
        return json.loads("".join(l for l in f if not l.lstrip().startswith("#")))


def set_key(d, dotted, v):
    ks = dotted.split(".")
    for k in ks[:-1]:
        d = d.setdefault(k, {})
    d[ks[-1]] = v


def write_omp_yml(p, obj):
    with open(p) as f:
        head = f.readline()
    with open(p, "w") as f:
        if head.startswith("#"):
            f.write(head)
        json.dump(obj, f, indent=2)
        f.write("\n")


def find_omp(a):
    exe = a.get("omp_bin") or os.environ.get("AB_OMP") or shutil.which("omp")
    if not exe:
        sys.exit("ab-engines: omp is not on PATH (--omp-bin PATH)")
    return exe


def omp_install_dir(exe):
    """The omp install (with bun and VERSION) behind a launcher script."""
    try:
        with open(exe) as f:
            m = re.search(r"exec (\S+)/bun ", f.read())
        if m:
            return m.group(1)
    except (OSError, UnicodeDecodeError):
        pass
    return "/opt/paas/omp"


def build_mock_base(a):
    """A throwaway HOME built as the VM builds a person's: install.sh -> /etc/paas/omp (temp), paas-omp sync."""
    out, mock = a["out"], a["mock_url"]
    base = os.path.join(out, "base-home")
    shutil.rmtree(base, ignore_errors=True)
    stub, etc = os.path.join(out, "omp-stub"), os.path.join(out, "omp-etc")
    shutil.rmtree(stub, ignore_errors=True)
    shutil.rmtree(etc, ignore_errors=True)
    os.makedirs(os.path.join(stub, "app"))
    real = omp_install_dir(find_omp(a))
    os.symlink(os.path.join(real, "bun") if os.path.exists(os.path.join(real, "bun")) else shutil.which("true"),
               os.path.join(stub, "bun"))
    with open(os.path.join(REPO, "addons", "omp", "bundle", "SHA256SUMS")) as f:
        sha = f.read().split()[0]
    with open(os.path.join(stub, ".bundle-sha256"), "w") as f:
        f.write(sha + "\n")
    shutil.copy(os.path.join(real, "VERSION"), stub) if os.path.exists(os.path.join(real, "VERSION")) else None
    env = dict(os.environ, PAAS_OMP_DIR=stub, PAAS_OMP_ETC=etc, PAAS_OMP_BIN=os.path.join(stub, "bin", "omp"),
               PAAS_OMP_SYNC="/nonexistent")
    r = subprocess.run(["sh", os.path.join(REPO, "addons", "omp", "install.sh"), "--url", mock + "/v1", "--model",
                        "deepseek-flash", "--compat", "deepseek", "--api-key-cmd", "echo mock"],
                       env=env, cwd=out, capture_output=True, text=True)
    if not os.path.exists(os.path.join(etc, "config.yml")):
        sys.exit("ab-engines: addons/omp/install.sh did not write config.yml:\n" + r.stdout + r.stderr)
    claude = os.path.join(base, ".claude")
    os.makedirs(claude)
    with open(os.path.join(base, ".claude.json"), "w") as f:
        json.dump({"hasCompletedOnboarding": True, "numStartups": 5, "autoUpdates": False,
                   "mcpServers": ab_mcp_servers(a["mcp_log"])}, f, indent=2)
    with open(os.path.join(claude, "settings.json"), "w") as f:
        # what the VM gives everyone (paas-kit's managed drop-in: rtk's env, Claude's MCP tool search, no web tools)
        # plus the brain guard hook and rtk's hook
        json.dump({"env": dict(KIT_ENV), "permissions": {"deny": ["WebFetch", "WebSearch"]},
                   "hooks": {"PreToolUse": [guard_hook(a), rtk_hook(a)]}}, f, indent=2)
    with open(os.path.join(claude, "CLAUDE.md"), "w") as f:
        f.write(BRAIN_RULES)
    if a.get("general"):
        with open(os.path.join(claude, "CLAUDE.md"), "a") as f:
            f.write(general_rules_import(a))
    env = dict(os.environ, HOME=base, PAAS_OMP_ETC=etc, PAAS_OMP_DIR=stub, PAAS_KIT_ROUTE="/nonexistent",
               PAAS_MODEL_BIN="/nonexistent")
    for k in ("OMP_AGENT_DIR", "CLAUDE_HOME", "CLAUDE_JSON", "PAAS_OMP_EXT"):
        env.pop(k, None)
    r = subprocess.run([sys.executable, os.path.join(REPO, "server", "paas-omp"), "sync"], env=env, capture_output=True, text=True)
    if r.returncode or not os.path.exists(os.path.join(base, ".omp", "agent", "mcp.json")):
        sys.exit("ab-engines: paas-omp sync failed:\n" + r.stdout + r.stderr)
    a["sync_note"] = r.stdout.strip()
    if a.get("general"):
        install_general_brain(base, a)
    # rtk as paas-kit installs it: the binary on PATH, the kit's exclude list
    bindir = os.path.join(out, "bin")
    os.makedirs(bindir, exist_ok=True)
    rtk = shutil.which("rtk") or os.path.join(REPO, "addons", "paas-kit", "rtk", "rtk")
    if not os.path.exists(os.path.join(bindir, "rtk")):
        os.symlink(rtk, os.path.join(bindir, "rtk"))
    os.makedirs(os.path.join(out, "rtk-config", "rtk"), exist_ok=True)
    with open(os.path.join(out, "rtk-config", "rtk", "config.toml"), "w") as f:
        f.write("[hooks]\nexclude_commands = " + json.dumps(kit_rtk_exclude()) + "\n")
    return base


def general_brain_dir(a):
    """The general set's brain (scripts/ab/general_brain.py), written once per run under the output folder."""
    d = os.path.join(a["out"], "general-brain")
    if not os.path.exists(os.path.join(d, ".claude-plugin", "marketplace.json")):
        shutil.rmtree(d, ignore_errors=True)
        general_brain.write_brain(d, a["mcp_log"])
    return d


def general_rules_import(a):
    """The brain's rules as paas-brain imports them into ~/.claude/CLAUDE.md (its CLAUDE.md imports the docs)."""
    return f"\n# >>> brain acme\n@{os.path.join(general_brain_dir(a), 'CLAUDE.md')}\n# <<< brain acme\n"


def install_general_brain(home, a):
    """The brain's plugins in omp as paas-brain installs them: omp plugin marketplace add <dir>; omp plugin install
    <plugin>@<marketplace> --scope user (HOME=home)."""
    d = general_brain_dir(a)
    env = dict(os.environ, HOME=home)
    for k in ("OMP_AGENT_DIR", "PI_CODING_AGENT_DIR"):
        env.pop(k, None)
    cmds = [["plugin", "marketplace", "add", d]] + [["plugin", "install", p, "--scope", "user"]
                                                    for p in [f"{n}@{general_brain.MARKET}" for n in general_brain.PLUGINS]]
    for c in cmds:
        r = subprocess.run([find_omp(a)] + c, env=env, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=120)
        if r.returncode:
            sys.exit(f"ab-engines: omp {' '.join(c)} failed:\n{r.stdout}{r.stderr}")


def kit_rtk_exclude():
    try:
        with open(os.path.join(REPO, "addons", "paas-kit", "bin", "paas-kit")) as f:
            src = f.read()
        m = re.search(r"^RTK_EXCLUDE = (\[.*?\])\n", src, re.S | re.M)
        import ast
        return ast.literal_eval(m.group(1))
    except (OSError, AttributeError, ValueError, SyntaxError):
        return ["oc logs", "kubectl logs", "oc describe", "kubectl describe"]


def prepare_arm(arm, a):
    """-> {"env": {...}, "args": [...]} for running this arm's engine."""
    e, out = arm["engine"], a["out"]
    adir = os.path.join(out, "arms", arm["name"].replace(":", "_"))
    shutil.rmtree(adir, ignore_errors=True)
    os.makedirs(adir)
    env, args = {}, list(arm["args"])
    if arm["tools"]:
        args += ["--tools", arm["tools"]]
    url = resolve_via(arm, a)
    if a["mock"]:
        home = os.path.join(adir, "home")
        shutil.copytree(a["base_home"], home, symlinks=True)
        env.update(HOME=home, PATH=os.path.join(out, "bin") + os.pathsep + os.environ.get("PATH", ""))
        settings_p = os.path.join(home, ".claude", "settings.json")
        s = json.load(open(settings_p))
        if arm["rtk"] is False:
            s["hooks"]["PreToolUse"] = [h for h in s["hooks"]["PreToolUse"] if "rtk-pre" not in json.dumps(h)]
        if e == "claude":       # Claude Code takes settings env over its own environment
            s["env"].update(arm["env"])
        json.dump(s, open(settings_p, "w"), indent=2)
        agent = os.path.join(home, ".omp", "agent")
        arm_mcp_file(os.path.join(home, ".claude.json") if e == "claude" else os.path.join(agent, "mcp.json"), arm)
        if e == "claude":
            env.update(ANTHROPIC_BASE_URL=url or a["mock_url"], ANTHROPIC_AUTH_TOKEN="mock", ANTHROPIC_MODEL="mock",
                       ANTHROPIC_SMALL_FAST_MODEL="mock", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1", DISABLE_AUTOUPDATER="1")
    else:
        if e == "claude":
            managed = managed_env()
            clash = sorted(k for k in arm["env"] if k in managed)
            if clash:
                print(f"warning: arm {arm['name']}: {', '.join(clash)} is set by managed settings, which win over "
                      "--settings; this arm will not change it", flush=True)
            if arm["via"] or arm["rtk"] is not None:
                sys.exit(f"ab-engines: arm {arm['name']}: with the real model Claude Code's base URL and rtk come from "
                         "managed settings (paas-kit); toggle them as root between two runs (--tag, then --report DIR DIR)")
            mcpf = os.path.join(adir, "mcp.json")
            json.dump({"mcpServers": ab_mcp_servers(a["mcp_log"], arm)}, open(mcpf, "w"), indent=2)
            setf = os.path.join(adir, "settings.json")
            json.dump({"hooks": {"PreToolUse": [guard_hook(a)]}, **({"env": arm["env"]} if arm["env"] else {})},
                      open(setf, "w"), indent=2)
            args += ["--strict-mcp-config", "--mcp-config", mcpf, "--settings", setf]
        else:
            if arm["rtk"] is not None:
                sys.exit(f"ab-engines: arm {arm['name']}: rtk is on for everyone through managed settings; compare two "
                         "runs instead (root: paas-kit plugin off rtk; --tag; --report DIR DIR)")
            home_agent = os.environ.get("PI_CODING_AGENT_DIR") or os.path.expanduser("~/.omp/agent")
            agent = os.path.join(adir, "agent")
            os.makedirs(os.path.join(agent, "extensions"))
            for n in os.listdir(home_agent):
                p = os.path.join(home_agent, n)
                if os.path.isfile(p) and n.endswith((".yml", ".yaml", ".json", ".md")):
                    shutil.copy(p, agent)
            for n in os.listdir(os.path.join(home_agent, "extensions")) if os.path.isdir(os.path.join(home_agent, "extensions")) else []:
                shutil.copy(os.path.join(home_agent, "extensions", n), os.path.join(agent, "extensions"))
            json.dump({"mcpServers": {n: {k: v for k, v in c.items()} for n, c in ab_mcp_servers(a["mcp_log"], arm).items()}},
                      open(os.path.join(agent, "mcp.json"), "w"), indent=2)
            # the hooks extension reads ~/.claude: a copy whose settings.json also has the guard hook
            cl = os.path.join(adir, "claude")
            os.makedirs(cl)
            src = os.environ.get("CLAUDE_CONFIG_DIR") or os.path.expanduser("~/.claude")
            for n in os.listdir(src) if os.path.isdir(src) else []:
                if n != "settings.json":
                    os.symlink(os.path.join(src, n), os.path.join(cl, n))
            try:
                s = json.load(open(os.path.join(src, "settings.json")))
            except (OSError, ValueError):
                s = {}
            s.setdefault("hooks", {}).setdefault("PreToolUse", []).insert(0, guard_hook(a))
            json.dump(s, open(os.path.join(cl, "settings.json"), "w"), indent=2)
            env.update(PI_CODING_AGENT_DIR=agent, CLAUDE_CONFIG_DIR=cl)
            if a.get("general"):
                # the general set's brain: its plugins in a throwaway HOME (not the person's ~/.omp), its rules
                # imported by the arm's AGENTS.md copy
                home = os.path.join(adir, "home")
                os.makedirs(home)
                install_general_brain(home, a)
                with open(os.path.join(agent, "AGENTS.md"), "a") as f:
                    f.write(general_rules_import(a))
                env.update(HOME=home)
    if e == "omp":
        cfg_p = os.path.join(agent, "config.yml")
        if arm["cfg"]:
            cfg = read_jsonish(cfg_p)
            for k, v in arm["cfg"].items():
                set_key(cfg, k, v)
            write_omp_yml(cfg_p, cfg)
        ext = os.path.join(agent, "extensions")
        have = {n.rsplit(".", 1)[0] for n in os.listdir(ext)} if os.path.isdir(ext) else set()
        for n in arm["ext_rm"]:
            if n not in have:
                sys.exit(f"ab-engines: arm {arm['name']}: no omp extension {n} (installed: {', '.join(sorted(have)) or 'none'})")
            for f in os.listdir(ext):
                if f.rsplit(".", 1)[0] == n:
                    os.remove(os.path.join(ext, f))
        if arm.get("need_ext") and arm["need_ext"] not in have:
            sys.exit(f"ab-engines: arm {arm['name']}: no omp extension {arm['need_ext']} (installed: {', '.join(sorted(have)) or 'none'})")
        for f in arm["ext_add"]:
            shutil.copy(f, ext)
        if url:
            mp = os.path.join(agent, "models.yml")
            m = read_jsonish(mp)
            for p in (m.get("providers") or {}).values():
                if isinstance(p, dict) and "baseUrl" in p:
                    p["baseUrl"] = url.rstrip("/") + "/v1"
            write_omp_yml(mp, m)
    env.update(arm["env"])
    return {"env": env, "args": args, "url": url}


def managed_env():
    import glob
    env = {}
    for p in ["/etc/claude-code/managed-settings.json"] + sorted(glob.glob("/etc/claude-code/managed-settings.d/*.json")):
        try:
            env.update(json.load(open(p)).get("env") or {})
        except (OSError, ValueError, AttributeError):
            pass
    return env


def resolve_via(arm, a):
    v = arm["via"]
    # real model, no via=: the person's own models.yml address, exactly what their web chats use (their LiteLLM, or
    # the VM's Headroom when paas-kit routes omp through it). route.json's / kit.json's upstream can be a gateway
    # that serves only Claude Code, so it is used only when an arm asks for via=direct.
    if not v:
        return None
    if v.startswith("http"):
        return v.rstrip("/")
    upstream = a["mock_url"] if a["mock"] else litellm_upstream()
    if v == "direct":
        return upstream
    if v == "service":
        if a["mock"]:
            sys.exit("ab-engines: via=service is the VM's running Headroom (real model only)")
        try:
            return json.load(open("/etc/paas-kit/route.json"))["omp"]["base_url"].rstrip("/").removesuffix("/v1")
        except (OSError, ValueError, KeyError):
            sys.exit("ab-engines: via=service: /etc/paas-kit/route.json has no omp base_url")
    if v in ("headroom", "headroom-full"):
        return start_headroom(upstream, "full" if v == "headroom-full" else "safe", a)
    if v == "lossy":
        if not a["mock"]:
            sys.exit("ab-engines: via=lossy is the mock's negative control (--mock only)")
        return start_lossy(upstream)
    sys.exit(f"ab-engines: arm {arm['name']}: via={v}?")


def start_lossy(upstream):
    """Negative control for the mock: a proxy that keeps only the first 1500 characters of every tool result, as a
    careless compressor would. An arm through it must fail the data tasks - proof that the mock notices lost data."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    def cut(m):
        c = m.get("content")
        if m.get("role") == "tool" and isinstance(c, str):
            m["content"] = c[:1500]
        if isinstance(c, list):
            for b in c:
                if isinstance(b, dict) and b.get("type") == "tool_result":
                    t = b.get("content")
                    if isinstance(t, str):
                        b["content"] = t[:1500]
                    elif isinstance(t, list):
                        for x in t:
                            if isinstance(x, dict) and isinstance(x.get("text"), str):
                                x["text"] = x["text"][:1500]
                if isinstance(b, dict) and m.get("role") == "tool" and isinstance(b.get("text"), str):
                    b["text"] = b["text"][:1500]

    class P(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *x):
            pass

        def fwd(self, body=None):
            if body is not None:
                try:
                    j = json.loads(body)
                    for m in j.get("messages") or []:
                        cut(m)
                    body = json.dumps(j).encode()
                except ValueError:
                    pass
            req = urllib.request.Request(upstream + self.path, data=body, method=self.command,
                                         headers={k: v for k, v in self.headers.items() if k.lower() not in ("host", "content-length")})
            try:
                r = urllib.request.urlopen(req, timeout=300)
            except urllib.error.HTTPError as e:
                r = e
            self.send_response(r.status if hasattr(r, "status") else r.code)
            for k, v in r.headers.items():
                if k.lower() not in ("transfer-encoding", "connection", "content-length"):
                    self.send_header(k, v)
            data = r.read()
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            self.fwd()

        def do_POST(self):
            self.fwd(self.rfile.read(int(self.headers.get("content-length") or 0)))

    srv = ThreadingHTTPServer(("127.0.0.1", 0), P)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}"


def litellm_upstream():
    for p, path in (("/etc/paas-kit/route.json", ("omp", "upstream")), ("/etc/paas-kit/kit.json", ("upstream",))):
        try:
            v = json.load(open(p))
            for k in path:
                v = v[k]
            if v:
                v = v.rstrip("/")
                return v[:-3] if v.endswith("/v1") else v
        except (OSError, ValueError, KeyError, TypeError):
            pass
    sys.exit("ab-engines: no LiteLLM address in /etc/paas-kit/route.json or kit.json (needed for via=)")


_HEADROOMS = {}


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def start_headroom(upstream, profile, a):
    """A Headroom started as paas-headroom.service starts it (`paas-kit run-headroom`: the kit's flags, environment and
    headroom-site/sitecustomize.py), on a free port, forwarding to upstream. Stopped when this script ends."""
    key = (upstream, profile)
    if key in _HEADROOMS:
        return _HEADROOMS[key]
    kit = os.environ.get("PAAS_KIT") or next((p for p in ("/opt/paas-kit/kit/bin/paas-kit",) if os.path.exists(p)),
                                             os.path.join(REPO, "addons", "paas-kit", "bin", "paas-kit"))
    kit_dir = os.environ.get("PAAS_KIT_DIR", "/opt/paas-kit")
    if not os.path.exists(os.path.join(kit_dir, "venv", "headroom", "bin", "headroom")):
        venv = a.get("headroom_venv") or "/tmp/hrvenv"
        if not os.path.exists(os.path.join(venv, "bin", "headroom")):
            sys.exit(f"ab-engines: no Headroom (looked in {kit_dir}/venv/headroom and {venv}; --headroom-venv DIR)")
        kit_dir = os.path.join(a["out"], "kit")
        shutil.rmtree(kit_dir, ignore_errors=True)
        os.makedirs(os.path.join(kit_dir, "venv"))
        os.symlink(venv, os.path.join(kit_dir, "venv", "headroom"))
        os.symlink(os.path.join(REPO, "addons", "paas-kit"), os.path.join(kit_dir, "kit"))
        os.symlink(os.path.join(REPO, "addons", "paas-kit", "tiktoken"), os.path.join(kit_dir, "tiktoken"))
    etc = os.path.join(a["out"], f"headroom-{profile}")
    os.makedirs(etc, exist_ok=True)
    try:
        conf = json.load(open("/etc/paas-kit/kit.json"))
    except (OSError, ValueError):
        conf = {}
    conf.update(upstream=upstream, openai_upstream="", headroom=True, profile=profile, workers=conf.get("workers") or 1)
    json.dump(conf, open(os.path.join(etc, "kit.json"), "w"))
    port = free_port()
    env = dict(os.environ, PAAS_KIT_ETC=etc, PAAS_KIT_PORT=str(port), PAAS_KIT_DIR=kit_dir)
    log = open(os.path.join(etc, "headroom.log"), "w")
    proc = subprocess.Popen([sys.executable, kit, "run-headroom"], env=env, stdout=log, stderr=log)
    atexit.register(lambda: (proc.terminate(), proc.wait(10)))
    base = f"http://127.0.0.1:{port}"
    for _ in range(240):
        try:
            with urllib.request.urlopen(base + "/health", timeout=2) as r:
                if json.loads(r.read()).get("ready", True):
                    break
        except (OSError, ValueError):
            pass
        if proc.poll() is not None:
            sys.exit(f"ab-engines: Headroom did not start (log: {log.name})")
        time.sleep(0.5)
    print(f"Headroom ({profile} profile) on {base} -> {upstream}", flush=True)
    _HEADROOMS[key] = base
    return base


def stop_leftovers(out):
    """omp leaves a worker daemon per HOME / agent dir; stop the ones started for this run's arms."""
    for pid in os.listdir("/proc"):
        if not pid.isdigit():
            continue
        try:
            with open(f"/proc/{pid}/environ", "rb") as f:
                env = f.read().split(b"\0")
        except OSError:
            continue
        if any(e.startswith((b"HOME=", b"PI_CODING_AGENT_DIR=")) and os.path.join(out, "arms").encode() in e for e in env):
            try:
                os.kill(int(pid), 15)
            except OSError:
                pass


# ---- running one arm on one task -------------------------------------------------------------------------------------
def engine_cmds(arm, prompts, a, prep):
    """The command line(s) of one run. Later prompts are follow-up turns of the same session: omp takes them as more
    messages; Claude Code gets one more `claude -p --continue` each."""
    e = arm["engine"]
    if e == "claude":
        cmd = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits",
               "--allowedTools", "Bash", "Read", "Edit", "Write", "Glob", "Grep"] + [f"mcp__{s}" for s in MCP_SERVERS]
        if a.get("claude_model"):
            cmd += ["--model", a["claude_model"]]
        cmd += prep["args"]
        return [cmd + (["--continue"] if k else []) + ["--", p] for k, p in enumerate(prompts)]
    cmd = [find_omp(a), "-p", "--mode", "json", "--offline", "--no-title", "--yolo"]
    if a.get("omp_model"):
        cmd += ["--model", a["omp_model"]]
    return [cmd + prep["args"] + ["--"] + list(prompts)]


def tail_jsonl(p, start):
    out = []
    try:
        with open(p) as f:
            f.seek(start)
            for line in f:
                try:
                    out.append(json.loads(line))
                except ValueError:
                    pass
    except OSError:
        pass
    return out


def size(p):
    try:
        return os.path.getsize(p)
    except OSError:
        return 0


def run_one(arm, tid, rep, a):
    t = ALL_TASKS[tid]
    e = arm["engine"]
    d = os.path.join(a["out"], "work", f"{arm['name'].replace(':', '_')}-{tid}-{rep}")
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d, exist_ok=True)
    for p, text in t["files"].items():
        os.makedirs(os.path.dirname(os.path.join(d, p)), exist_ok=True)
        with open(os.path.join(d, p), "w") as f:
            f.write(text)
    for p in t.get("exec", []):
        os.chmod(os.path.join(d, p), 0o755)
    prep = a["preps"][arm["name"]]
    env = dict(os.environ)
    env.update(prep["env"])
    m0, h0 = size(a["mcp_log"]), size(a["hook_log"])
    log = open(os.path.join(d, f".ab-{e}.jsonl"), "w")
    t0 = time.time()
    first = None
    peak = 0
    lines, err, timed_out, rc = [], [], False, 0
    for cmd in engine_cmds(arm, [t["prompt"]] + list(t.get("followups") or []), a, prep):
        proc = subprocess.Popen(cmd, cwd=d, env=env, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)

        def reader(proc=proc):
            nonlocal first
            for line in proc.stdout:
                log.write(line)
                try:
                    lines.append(json.loads(line))
                except ValueError:
                    continue
                if first is None and _is_model_output(e, lines[-1]):
                    first = time.time() - t0
        th = threading.Thread(target=reader, daemon=True)
        th.start()
        th2 = threading.Thread(target=lambda proc=proc: err.append(proc.stderr.read()), daemon=True)
        th2.start()
        while proc.poll() is None:
            peak = max(peak, tree_rss_kb(proc.pid))
            if time.time() - t0 > a["timeout"]:
                timed_out = True
                proc.kill()
                break
            time.sleep(0.2)
        proc.wait()
        # short joins: omp's worker daemon inherits the pipes and keeps them open after omp exits
        th.join(1)
        th2.join(0.5)
        rc = rc or proc.returncode
        if timed_out or proc.returncode:
            break
    wall = time.time() - t0
    log.close()
    err = ["".join(x for x in err if x)]
    if err[0]:
        with open(os.path.join(d, f".ab-{e}.stderr"), "w") as f:
            f.write(err[0])
    m = (parse_claude if e == "claude" else parse_omp)(lines)
    run_ctx = {"mcp": tail_jsonl(a["mcp_log"], m0), "hooks": tail_jsonl(a["hook_log"], h0)}
    try:
        good, note = t["check"](d, run_ctx)
    except Exception as ex:  # a check that crashes is a failure of the task, not of this script
        good, note = False, f"check error: {ex}"
    if timed_out:
        note = f"timed out after {a['timeout']}s"
    elif rc and not m["error"]:
        m["error"] = err[0].strip().splitlines()[-1][:200] if err[0].strip() else f"exit {rc}"
    if not good and m["error"] and m["error"] not in (note or ""):
        # the model's own error (a refused request, a TLS failure ...) explains a failed check better than the check
        note = f"{note}; model error: {m['error']}" if note else m["error"]
    return {"arm": arm.get("label") or arm["name"], "engine": e, "task": tid, "set": t["set"], "kind": t["kind"], "rep": rep,
            "ok": good, "note": note or ("" if good else m["error"]), "wall_s": round(wall, 2),
            "first_output_s": round(first, 2) if first is not None else None, "peak_rss_mb": round(peak / 1024),
            "turns": m["turns"], "tool_calls": m["tools"], "tokens_in": m["in"], "tokens_out": m["out"], "first_in": m["first_in"],
            "cache_read": m["cache_read"], "exit": rc, "dir": d,
            "mcp_servers": sorted({c.get("server") for c in run_ctx["mcp"]}),
            "hook_blocks": sum(1 for h in run_ctx["hooks"] if h.get("blocked")), "mock": a["mock"],
            "feature": arm["feature"], "off": arm["off"], "spec": arm["spec"]}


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


def verdicts(rows, baselines=()):
    """{arm: verdict} against each engine's baseline: one named in baselines, else the plain engine arm of the same
    tag, else the engine's first arm."""
    arms = list(dict.fromkeys(r["arm"] for r in rows))
    info = {r["arm"]: r for r in rows}
    out = {}
    for arm in arms:
        me = info[arm]
        tag = arm.split("@", 1)[1] if "@" in arm else None
        same = [x for x in arms if info[x]["engine"] == me["engine"]]
        base = next((x for x in same if x in baselines), None) or \
            next((x for x in same if x.split("@")[0] == me["engine"] and (x.split("@", 1)[1:] or [None])[0] == tag),
                 next((x for x in same if x.split("@")[0] == me["engine"]), same[0]))
        if arm == base:
            out[arm] = ("baseline", base)
            continue
        tasks = {r["task"] for r in rows if r["arm"] == arm} & {r["task"] for r in rows if r["arm"] == base}

        def rate(x):
            rs = [r for r in rows if r["arm"] == x and r["task"] in tasks]
            return sum(r["ok"] for r in rs) / max(len(rs), 1)
        pa, pb = rate(arm), rate(base)
        feat = me.get("feature") or arm
        mock = me.get("mock")
        if me.get("off"):        # the arm has a feature OFF that the baseline has ON
            if pb < pa:
                out[arm] = (f"ship off {feat} (with it {pb:.0%}, without {pa:.0%})", base)
            else:
                out[arm] = (("no signal (mock)" if mock and pa == pb else f"keep on {feat}"), base)
        elif pa < pb:
            out[arm] = (f"ship off ({pa:.0%} vs {pb:.0%})", base)
        else:
            out[arm] = ("no signal (mock)" if mock and pa == pb else "keep on", base)
    return out


def _num(x):
    return "-" if x is None else f"{round(x):,}"


def _cached(rs):
    """Share of the input tokens the model server reported as read from its prefix cache: a drop against the baseline
    means the arm changes the start of its prompt between requests (each change re-reads the rest on the GPU)."""
    tin = sum(r["tokens_in"] for r in rs)
    return f"{100 * sum(r.get('cache_read') or 0 for r in rs) / tin:.0f}%" if tin else "-"


def report(rows, title_extra="", baselines=()):
    eng = {r["arm"]: r["engine"] for r in rows}
    arms = sorted(eng, key=lambda x: (eng[x], x.split("@")[0] != eng[x], x))
    mock = any(r.get("mock") for r in rows)
    reps = max((r["rep"] for r in rows), default=1)
    tasks = sorted({r["task"] for r in rows}, key=lambda t: (t[0] != "s", t))
    v = verdicts(rows, baselines)
    out = [f"# A/B arms: {len(tasks)} tasks x {reps} run(s) x {len(arms)} arms{title_extra}", "",
           f"{time.strftime('%Y-%m-%d %H:%M')} on {os.uname().nodename}" + (
               " - MOCK model: shows whether each arm delivers the data the answers need and whether the plumbing "
               "(MCP, hooks, edit formats, Headroom, rtk) works; it does not measure model reasoning" if mock else ""), "",
           "| Arm | Engine | Changes | Passed | Pass rate | Median s/task | Total s | 1st request tokens | 1st output s | Input tokens | Cached | Output tokens | Verdict (vs baseline) |",
           "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for arm in arms:
        rs = [r for r in rows if r["arm"] == arm]
        spec = rs[0].get("spec", "")
        changes = " ".join(spec.split()[1:]) or "-"
        vv, base = v[arm]
        out.append(f"| {arm} | {rs[0]['engine']} | {changes} | {sum(r['ok'] for r in rs)}/{len(rs)} | "
                   f"{100 * sum(r['ok'] for r in rs) / len(rs):.0f}% | {median([r['wall_s'] for r in rs])} | "
                   f"{round(sum(r['wall_s'] for r in rs), 1)} | {_num(median([r.get('first_in') for r in rs]))} | "
                   f"{median([r.get('first_output_s') for r in rs])} | {sum(r['tokens_in'] for r in rs):,} | "
                   f"{_cached(rs)} | {sum(r['tokens_out'] for r in rs):,} | {vv}{'' if vv == 'baseline' else f' (vs {base})'} |")
    sets = sorted({r["set"] for r in rows})
    if len(sets) > 1:
        out += ["", "Per set: passed, median prompt tokens of the first request, input tokens of all requests.", "",
                "| Arm | " + " | ".join(sets) + " |", "|---|" + "---|" * len(sets)]
        for arm in arms:
            cells = []
            for s in sets:
                rs = [r for r in rows if r["arm"] == arm and r["set"] == s]
                cells.append(f"{sum(r['ok'] for r in rs)}/{len(rs)}, {_num(median([r.get('first_in') for r in rs]))}, "
                             f"{sum(r['tokens_in'] for r in rs):,}" if rs else "-")
            out.append(f"| {arm} | " + " | ".join(cells) + " |")
    out += ["", "| Task | Kind | " + " | ".join(arms) + " |", "|---|---|" + "---|" * len(arms)]
    for tid in tasks:
        cells = []
        for arm in arms:
            rs = [r for r in rows if r["arm"] == arm and r["task"] == tid]
            if not rs:
                cells.append("-")
                continue
            ok = sum(r["ok"] for r in rs)
            bad = next((r for r in rs if not r["ok"]), None)
            cells.append(("pass" if ok == len(rs) else f"FAIL {ok}/{len(rs)}") + f" {median([r['wall_s'] for r in rs])}s"
                         + (f" ({bad['note'][:80]})" if bad and bad["note"] else ""))
        kind = next(r["kind"] for r in rows if r["task"] == tid)
        out.append(f"| {tid} | {kind} | " + " | ".join(cells) + " |")
    out += ["", "Verdicts follow the hard rule: an optimisation that lowers the pass rate ships off. "
            + ("With the mock, an equal pass rate is no evidence about answer quality - run the same arms with the real "
               "model (--repeat 3 or more)." if mock else
               "Differences of one task in a single run are noise for a sampling model: use --repeat 3 or more.")]
    return "\n".join(out) + "\n"


# ---- main ------------------------------------------------------------------------------------------------------------
def main(argv):
    a = {"set": "all", "tasks": None, "repeat": 1, "timeout": 600, "arms": None, "custom": {},
         "out": os.path.join(tempfile.gettempdir(), f"paas-ab-{os.getuid()}"), "mock": False,
         "mock_url": os.environ.get("AB_MOCK_URL", "http://127.0.0.1:4010").rstrip("/")}
    engines = None
    it = iter(argv)
    for x in it:
        if x == "--set":
            a["set"] = next(it)
        elif x == "--tasks":
            a["tasks"] = next(it).split(",")
        elif x == "--arms":
            a["arms"] = [s for s in next(it).split(",") if s]
        elif x == "--arm":
            n, _, spec = next(it).partition("=")
            a["custom"][n] = spec
        elif x == "--engines":              # the old form: one plain arm per engine
            engines = next(it).split(",")
        elif x == "--repeat":
            a["repeat"] = int(next(it))
        elif x == "--timeout":
            a["timeout"] = int(next(it))
        elif x == "--out":
            a["out"] = os.path.abspath(next(it))
        elif x == "--tag":
            a["tag"] = next(it)
        elif x == "--claude-model":
            a["claude_model"] = next(it)
        elif x == "--omp-model":
            a["omp_model"] = next(it)
        elif x == "--omp-bin":
            a["omp_bin"] = os.path.abspath(next(it))
        elif x == "--headroom-venv":
            a["headroom_venv"] = os.path.abspath(next(it))
        elif x == "--mock":
            a["mock"] = True
        elif x == "--mock-url":
            a["mock_url"] = next(it).rstrip("/")
        elif x in ("--omp-base-url", "--claude-base-url"):     # the old form: an arm through that address
            a.setdefault("legacy_via", {})["omp" if "omp" in x else "claude"] = next(it).rstrip("/")
        elif x == "--report":
            rows, bases, rest = [], [], list(it)
            while rest:
                dd = rest.pop(0)
                if dd == "--baseline":
                    bases += rest.pop(0).split(",")
                    continue
                rows += [json.loads(l) for l in open(os.path.join(dd, "results.jsonl")) if l.strip()]
            print(report(rows, " (merged)", bases))
            return 0
        elif x == "--list":
            for tid, t in ALL_TASKS.items():
                print(f"{tid}  {t['set']:8} {t['kind']:20} {t['prompt'][:100]}")
            return 0
        elif x == "--list-arms":
            for n, s in PRESETS.items():
                print(f"{n:22} {s}")
            print("omp:no-<ext>           omp ext-=<ext>   (an extension in ~/.omp/agent/extensions)")
            return 0
        elif x in ("-h", "--help"):
            print(__doc__)
            return 0
        else:
            sys.exit(f"ab-engines: unknown option {x} (--help)")
    if a["set"] not in SETS:
        sys.exit("ab-engines: --set storage|coding|general|all")
    tasks = a["tasks"] or SETS[a["set"]]
    bad = [t for t in tasks if t not in ALL_TASKS]
    if bad:
        sys.exit("ab-engines: unknown task " + ", ".join(bad))
    names = a["arms"] or engines or ["claude", "omp"]
    for e, url in (a.get("legacy_via") or {}).items():
        a["custom"][f"{e}:via"] = f"{e} via={url}"
        names = [n if n != e else f"{e}:via" for n in names]
    arms = resolve_arms(names, a["custom"], a)
    if any(x["engine"] == "claude" for x in arms) and not shutil.which("claude"):
        sys.exit("ab-engines: claude is not on PATH")
    if any(x["engine"] == "omp" for x in arms):
        find_omp(a)
    os.makedirs(a["out"], exist_ok=True)
    a["mcp_log"] = os.path.join(a["out"], "mcp-calls.jsonl")
    a["hook_log"] = os.path.join(a["out"], "hook-decisions.jsonl")
    a["general"] = any(ALL_TASKS[t]["set"] == "general" for t in tasks)
    if a["general"] and any(x["engine"] == "claude" for x in arms):
        print("note: the general set installs its brain for omp only; claude arms will fail its tasks", flush=True)
    if a["mock"]:
        try:
            urllib.request.urlopen(a["mock_url"] + "/v1/models", timeout=3).read()
        except OSError:
            sys.exit(f"ab-engines: no mock model at {a['mock_url']} (start: python3 scripts/ab-engines-mock.py)")
        a["base_home"] = build_mock_base(a)
        print(f"mock HOME from addons/omp/install.sh + paas-omp sync: {a['base_home']} ({a.get('sync_note', '')})", flush=True)
    a["preps"] = {x["name"]: prepare_arm(x, a) for x in arms}
    atexit.register(stop_leftovers, a["out"])
    rows = []
    order = 0
    with open(os.path.join(a["out"], "results.jsonl"), "w") as res:
        for rep in range(1, a["repeat"] + 1):
            for tid in tasks:
                order += 1
                k = order % len(arms)
                for arm in arms[k:] + arms[:k]:      # rotate who goes first
                    r = run_one(arm, tid, rep, a)
                    rows.append(r)
                    res.write(json.dumps(r) + "\n")
                    res.flush()
                    print(f"{r['arm']:20} {tid} #{rep}: {'pass' if r['ok'] else 'FAIL'} {r['wall_s']:6.1f}s "
                          f"{r['turns']} turns {r['tool_calls']} tools {r['tokens_in']:,} in {r['tokens_out']:,} out "
                          f"{r['peak_rss_mb']} MB {r['note'] or ''}", flush=True)
    text = report(rows)
    with open(os.path.join(a["out"], "report.md"), "w") as f:
        f.write(text)
    print("\n" + text + f"\nresults: {a['out']}/results.jsonl, report: {a['out']}/report.md")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
