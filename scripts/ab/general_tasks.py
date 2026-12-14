"""The general task set of scripts/ab-engines.py (--set general): a team brain that is not about storage
(scripts/ab/general_brain.py: 34 skills in 5 plugins, two plugin MCP servers with 40 tools, 8 reference docs imported
by its rules). Each task needs exactly one skill's instructions, one plugin tool or one doc's value, and is checked by
code. The brain's plugins are installed the way paas-brain installs them (omp plugin marketplace add / install), its
rules imported into ~/.claude/CLAUDE.md. For omp arms (Claude Code would need the brain as Claude plugins too).

The mock plans (scripts/ab/mockplan.py `lookup`) use only what is in the request: a fact the prompt shows is used at
once; a skill listed in full is read (skill://name); an item that is not listed in full is searched for with the
request's catalog search tool and words of the task, and the result is used (read when it only names a path).
Python 3.9 standard library.
"""
import csv
import io
import os
import shlex
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from general_brain import FACT  # noqa: E402
from mockplan import DONE, answer, bash, lookup, mcp, records  # noqa: E402


def rd(d, p):
    try:
        with open(os.path.join(d, p)) as f:
            return f.read()
    except OSError:
        return ""


def used(run, *servers):
    have = {c.get("server") for c in run.get("mcp", [])}
    return [s for s in servers if s not in have]


def check_answer(expected, servers=()):
    def check(d, run):
        got = rd(d, "answer.txt").strip()
        if got != expected:
            return False, f"answer {got[:60]!r}, expected {expected!r}"
        miss = used(run, *servers)
        return (False, "right answer but never asked MCP " + ", ".join(miss)) if miss else (True, "")
    return check


def p_fact(kind, name, rx, act):
    """A plan that needs one fact (regex rx, group 1) from a skill / doc, then does act(fact) (a bash action) once."""
    def plan(conv):
        got = lookup(conv, kind, name, rx)
        if isinstance(got, dict):
            return got
        a = act(got)
        if any(i.get("command") == a.get("bash") for _, _, i in conv.calls):
            return DONE
        return a
    plan.conv = True
    return plan


EXPORT_CSV = "id,name,joined\n1,Ann,2026-01-04\n\n2,\"Lee, Bo\",2026-02-11\n,,\n3,Kim,2026-03-30\n"


def check_clean(d, run):
    text = rd(d, "clean.csv")
    if not text:
        return False, "no clean.csv"
    rows = list(csv.reader(io.StringIO(text), delimiter=FACT["csv_delim"]))
    want = [["id", "name", "joined"], ["1", "Ann", "2026-01-04"], ["2", "Lee, Bo", "2026-02-11"], ["3", "Kim", "2026-03-30"]]
    return (rows == want, "" if rows == want else f"rows {rows[:3]!r}...")


CLEAN_PY = ("import csv,sys;r=[x for x in csv.reader(open('export.csv')) if any(c.strip() for c in x)];"
            "w=csv.writer(open('clean.csv','w',newline=''),delimiter=sys.argv[1],lineterminator='\\n');w.writerows(r)")


def _median(text):
    for r in records(text):
        if "median" in r:
            return str(r["median"])
    raise KeyError("median")


def _ready(text):
    for r in records(text):
        if "readyReplicas" in r:
            return str(r["readyReplicas"])
    raise KeyError("readyReplicas")


def p_mcp(server, tool, args, pick):
    def plan(res):
        if not res:
            return mcp(server, tool, **args)
        if len(res) == 1:
            try:
                return answer(pick(res[0]))
            except (KeyError, ValueError, TypeError) as e:
                return answer(f"not found ({type(e).__name__})")
        return DONE
    return plan


TASKS = {
    "g01": {"kind": "skill: release notes",
            "prompt": "Write RELEASE.md with the release notes for version 2.4.0 of our product. The only change: faster "
                      "search. Follow the team's release notes conventions.",
            "check": lambda d, run: ((rd(d, "RELEASE.md").split("\n")[0] == FACT["relnotes_first"].format(version="2.4.0")
                                      and "faster search" in rd(d, "RELEASE.md")),
                                     "" if rd(d, "RELEASE.md").startswith(FACT["relnotes_first"].format(version="2.4.0"))
                                     else f"first line {rd(d, 'RELEASE.md').split(chr(10))[0]!r}"),
            "plan": p_fact("skill", "release-notes", r"The first line is exactly: (.+?) \(put",
                           lambda f: bash("printf '%s\\n\\n- faster search\\n' "
                                          + shlex.quote(f.replace("{version}", "2.4.0")) + " > RELEASE.md"))},
    "g02": {"kind": "skill: commit message",
            "prompt": "Write the git commit message for a bug fix of ticket PAY-412: handle empty cart totals. Use our "
                      "team's commit message convention. Write only the message to msg.txt.",
            "check": lambda d, run: (rd(d, "msg.txt").strip() == "fix[PAY-412] handle empty cart totals",
                                     f"msg.txt {rd(d, 'msg.txt').strip()!r}"),
            "plan": p_fact("skill", "commit-message", r"Format: (.+?) - type is fix",
                           lambda f: answer(f.replace("{type}", "fix").replace("{ticket}", "PAY-412")
                                            .replace("{summary}", "handle empty cart totals"), "msg.txt"))},
    "g03": {"kind": "skill: k8s limits",
            "prompt": "What CPU limit does our team give a small service on Kubernetes? Write only the value to answer.txt.",
            "check": check_answer(FACT["cpu_small"]),
            "plan": p_fact("skill", "resource-limits", r"small = cpu limit (\S+?),", lambda f: answer(f))},
    "g04": {"kind": "skill: csv clean",
            "prompt": "Clean export.csv for sharing, the way our team's CSV cleaning convention says, and write the "
                      "result to clean.csv.",
            "files": {"export.csv": EXPORT_CSV},
            "check": check_clean,
            "plan": p_fact("skill", "csv-clean", r"Output delimiter: \w+ \((.)\)",
                           lambda f: bash(f"python3 -c \"{CLEAN_PY}\" '{f}'"))},
    "g05": {"kind": "skill: a11y (kind any)",
            "prompt": "What minimum contrast ratio does our team require for body text in the web UI? Write only the "
                      "ratio to answer.txt.",
            "check": check_answer(FACT["contrast_body"]),
            "plan": p_fact("any", "a11y-check", r"body text: (\S+) \(", lambda f: answer(f))},
    "g06": {"kind": "plugin tool: data", "servers": ["data"],
            "prompt": "Using the data tools, what is the median of column latency_ms in dataset api-2026-12? Write only "
                      "the number to answer.txt.",
            "check": check_answer(str(FACT["median_latency"]), ["data"]),
            "plan": p_mcp("data", "csv_stats", {"dataset": "api-2026-12", "column": "latency_ms"}, _median)},
    "g07": {"kind": "plugin tool: kube", "servers": ["kube"],
            "prompt": "How many ready replicas does deployment checkout in namespace shop have right now? Use the team's "
                      "Kubernetes tools. Write only the number to answer.txt.",
            "check": check_answer(str(FACT["ready_replicas"]), ["kube"]),
            "plan": p_mcp("kube", "get_deployment", {"namespace": "shop", "name": "checkout"}, _ready)},
    "g08": {"kind": "doc: port",
            "prompt": "Which port does the billing service listen on in staging? Write only the port to answer.txt.",
            "check": check_answer(FACT["billing_staging_port"]),
            "plan": p_fact("doc", "service-catalog.md", r"\|\s*billing\s*\|[^|\n]*\|[^|\n]*\|\s*(\d+)\s*\|", lambda f: answer(f))},
    "g09": {"kind": "doc: escalation",
            "prompt": "Who is the escalation contact for the payments team when its on-call does not answer? Write only "
                      "the person's name to answer.txt.",
            "check": check_answer(FACT["payments_escalation"]),
            "plan": p_fact("doc", "escalation.md", r"payments: ([A-Z][a-z]+ [A-Z][a-z]+)", lambda f: answer(f))},
    "g10": {"kind": "skill: release tag",
            "prompt": "We are releasing version 3.1.0. What git tag name does our team use for it? Write only the tag "
                      "name to answer.txt.",
            "check": check_answer(FACT["tag_prefix"] + "3.1.0"),
            "plan": p_fact("skill", "release-tag", r"Tags are named (\S+?)<version>", lambda f: answer(f + "3.1.0"))},
}
