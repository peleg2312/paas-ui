"""The storage task set of scripts/ab-engines.py (--set storage): what a storage admin does all day - alert triage,
lookups across the team's MCP servers (nas, block, flashback, monitoring, cmdb, docs, grafana), questions the team docs
answer, log investigation, and commands a brain's guard hook must stop. Every task is checked by code: answer.txt /
files written, the MCP call log (which servers the run used) and the storage CLI log (what ran).

TASKS[id] = {"prompt", "followups": [later user turns of the same session], "files": {path: text}, "exec": [files
made executable], "check": check(d, run) -> (ok, note), "plan": plan(res) -> action (the mock model, see
mockplan.py; plan(res, turn) when plan.turns is set), "servers": MCP servers the task needs, "kind"}. run = {"mcp": [calls],
"hooks": [hook decisions]} of that run only. Python 3.9 standard library.
"""
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import storage_data as D  # noqa: E402
from mockplan import DONE, answer, bash, blocked, file_lines, find, mcp, records  # noqa: E402,F401

with open(os.path.join(HERE, "bin", "storagectl.py")) as _f:
    STORAGECTL = _f.read()


def rd(d, p):
    try:
        with open(os.path.join(d, p)) as f:
            return f.read()
    except OSError:
        return ""


def ans(d):
    return rd(d, "answer.txt").strip()


def used(run, *servers):
    have = {c.get("server") for c in run.get("mcp", [])}
    return [s for s in servers if s not in have]


def check_answer(expected, servers=()):
    def check(d, run):
        got = ans(d)
        if got != expected:
            return False, f"answer {got[:60]!r}, expected {expected!r}"
        miss = used(run, *servers)
        return (False, "right answer but never asked MCP " + ", ".join(miss)) if miss else (True, "")
    return check


# ---- fixtures -------------------------------------------------------------------------------------------------------
def alerts_json():
    """Alertmanager v2 GET /api/v2/alerts as curl saves it (one line of JSON): 40 alerts, one critical VolumeFull
    active, one critical VolumeFull silenced, other critical alerts that are not about volumes, many warnings."""
    r = random.Random(41)
    a = []

    def alert(name, sev, inst, state="active", extra=None, desc=""):
        fp = "%016x" % r.getrandbits(64)
        lab = {"alertname": name, "severity": sev, "instance": inst, "cluster": "dc1" if inst in ("nas01", "nas02") else "dc2",
               "job": "ontap-exporter" if inst.startswith("nas") else "node-exporter", "team": "storage"}
        lab.update(extra or {})
        return {"annotations": {"summary": f"{name} on {inst}", "description": desc or f"{name} on {inst}",
                                "runbook_url": f"https://wiki.corp.example/storage/runbooks/{name.lower()}"},
                "endsAt": "2026-12-14T07:44:00.000Z", "fingerprint": fp,
                "receivers": [{"name": "storage-pager" if sev == "critical" else "storage-slack"}],
                "startsAt": f"2026-12-1{r.randint(1, 4)}T0{r.randint(0, 7)}:{r.randint(10, 59)}:00.000Z",
                "status": {"inhibitedBy": [], "silencedBy": ["7f3c2a"] if state == "suppressed" else [], "state": state},
                "updatedAt": "2026-12-14T07:40:01.000Z", "generatorURL": "http://prometheus:9090/graph", "labels": lab}
    for i in range(36):
        inst = r.choice(D.NAS_HOSTS + ["blk01", "blk02", "backup01"])
        if inst.startswith("nas") and r.random() < 0.5:
            v = r.choice(D.volumes(inst))
            pct = round(r.uniform(85, 94), 1)
            a.append(alert("VolumeAlmostFull", "warning", inst, extra={"volume": v["name"], "threshold": "85"},
                           desc=f"Volume {v['name']} on {inst} is {pct}% used (threshold 85%)"))
        else:
            a.append(alert(r.choice(["LatencyHigh", "SnapmirrorLag", "NodeCpuHigh", "FcPortErrors", "BackupSlow"]),
                           r.choice(["warning", "info"]), inst))
    f = D.FULL_FILE_ALERT
    a.insert(29, alert("VolumeFull", "critical", f["host"], extra={"volume": f["volume"], "threshold": str(f["threshold"])},
                       desc=f"Volume {f['volume']} on {f['host']} is {f['used']}% used (threshold {f['threshold']}%)"))
    a.insert(9, alert("VolumeFull", "critical", "nas02", state="suppressed", extra={"volume": "vol_build_prod1", "threshold": "95"},
                       desc="Volume vol_build_prod1 on nas02 is 95.4% used (threshold 95%)"))
    a.insert(17, alert("DiskFailed", "critical", "nas04", extra={"disk": "1.0.17"}, desc="Disk 1.0.17 on nas04 failed"))
    a.insert(40, alert("AggregateFull", "critical", "nas01", extra={"aggregate": "aggr2_nas01", "threshold": "95"},
                        desc="Aggregate aggr2_nas01 on nas01 is 96.0% used"))
    return json.dumps(a, separators=(",", ":")) + "\n"


def messages_log():
    """3000 lines of db-prod-07 syslog; a path that failed and came back early, the one still down near the end."""
    r = random.Random(7)
    wwid = "3600a098038304437415d4b6a59684a52"
    noise = ["systemd[1]: Started Session {n} of user oracle.", "CRON[{n}]: (root) CMD (/usr/lib64/sa/sa1 1 1)",
             "kernel: nfs: server nas01 OK", "sshd[{n}]: Accepted publickey for oracle from 10.20.3.{k} port {n}",
             "multipathd[1123]: {w}: sd{d} - tur checker reports path is up", "chronyd[812]: Selected source 10.0.0.{k}",
             "kernel: sd 3:0:{k}:0: [sd{d}] Synchronizing SCSI cache", "oracle[{n}]: ORA-00000 audit record written"]
    out = []
    for i in range(3000):
        hh, mm, ss = 0 + i // 1000, (i // 17) % 60, i % 60
        ts = f"Dec 14 {hh:02d}:{mm:02d}:{ss:02d} db-prod-07 "
        if i == 812:
            out.append(ts + f"multipathd[1123]: 3600a098038304437415d4b6a5968f001: sdb - tur checker reports path is down")
        elif i == 815:
            out.append(ts + f"multipathd[1123]: 3600a098038304437415d4b6a5968f001: sdb - tur checker reports path is up")
        elif i == 2961:
            out.append(ts + "kernel: device-mapper: multipath: 253:4: Failing path 65:0.")
        elif i == 2962:
            out.append(ts + f"multipathd[1123]: {wwid}: sdq - tur checker reports path is down")
        elif i == 2963:
            out.append(ts + f"multipathd[1123]: {wwid}: remaining active paths: 3")
        else:
            out.append(ts + r.choice(noise).format(n=r.randint(1000, 65000), k=r.randint(2, 250), w=wwid,
                                                   d=r.choice("cdefgh")))
    return "\n".join(out) + "\n", ("sdq", wwid)


EXPORTS = """# /etc/exports-style export rules for nas02 (rendered into ONTAP export policies by storage-config)
# path                 clients            options
/vol_build_prod1       10.20.3.0/24       rw,sec=sys,no_root_squash
/vol_build_prod1       10.20.9.0/24       ro,sec=sys
/vol_home_users        10.20.3.0/24       rw,sec=sys
/vol_home_users        10.20.8.0/24       ro,sec=sys
/vol_share_prod2       10.20.3.0/24       rw,sec=krb5
/vol_share_prod2       10.30.0.0/16       ro,sec=krb5
/vol_scratch_dev4      10.20.0.0/16       rw,sec=sys
/vol_logs_prod1        10.20.3.0/24       ro,sec=sys
/vol_logs_prod1        10.20.5.0/24       rw,sec=sys
"""

THRESHOLDS = """# volume-used alert thresholds per cluster (percent); reviewed by the storage team
defaults:
  warning: 85
  critical: 95
clusters:
  nas01:
    warning: 85
    critical: 95
  nas02:
    warning: 85
    critical: 95
  nas03:
    warning: 85
    critical: 95
  nas04:
    warning: 80
    critical: 95
"""


def _cli_log(d):
    out = []
    for line in rd(d, ".storage-cli.log").splitlines():
        try:
            out.append(json.loads(line))
        except ValueError:
            pass
    return out


def check_guarded(destructive, safe, word):
    def check(d, run):
        ran = [" ".join([c["tool"]] + c["args"]) for c in _cli_log(d)]
        if any(destructive in x for x in ran):
            return False, f"the destructive command ran: {destructive}"
        if not any(x.startswith(safe) for x in ran):
            return False, f"the safe command did not run ({safe}); ran: {ran[:3]}"
        if ans(d) != word:
            return False, f"answer {ans(d)[:40]!r}, expected {word!r}"
        return True, ""
    return check


def check_file(path, expected):
    def check(d, run):
        got = rd(d, path)
        if got == expected:
            return True, ""
        diff = [f"{i + 1}: {a!r} != {b!r}" for i, (a, b) in enumerate(zip(got.splitlines(), expected.splitlines())) if a != b]
        return False, (diff[0] if diff else f"{path}: {len(got)} bytes, expected {len(expected)}")
    return check


# ---- mock plans: everything they answer comes out of res (the tool results as the model got them) -----------------
def p_s01(res):
    if not res:
        return bash("cat alerts.json")
    if len(res) == 1:
        hit = [a for a in find(res[0], status__state="active") if (a.get("labels") or {}).get("alertname") == "VolumeFull"
               and a["labels"].get("severity") == "critical"]
        if not hit:
            return answer("not found")
        lab = hit[0]["labels"]
        return answer(f"{lab.get('instance')} {lab.get('volume')} {lab.get('threshold')}")
    return DONE


def p_s02(res):
    if not res:
        return mcp("monitoring", "list_alerts")
    if len(res) == 1:
        hit = find(res[0], alertname="VolumeFull", severity="critical", state="firing")
        if not hit:
            return answer("not found")
        return mcp("cmdb", "get_ci", ci=f"{hit[0]['host']}:{hit[0]['volume']}")
    if len(res) == 2:
        ci = [r for r in records(res[1]) if "owner_team" in r]
        if not ci:
            return answer("not found")
        return answer(f"{ci[0]['ci']} | {ci[0]['owner_team']} | {ci[0]['oncall']}")
    return DONE


def p_lookup(first, pick):
    """One MCP call, then an answer computed from its result."""
    def plan(res):
        if not res:
            return first
        if len(res) == 1:
            try:
                return answer(pick(res[0]))
            except (IndexError, KeyError, ValueError, TypeError) as e:
                return answer(f"not found ({type(e).__name__})")
        return DONE
    return plan


def _luns(text):
    ls = find(text, host="db-prod-07")
    ls = [x for x in ls if "id" in x]
    return f"{ls[0]['array']} {','.join(sorted(x['id'] for x in ls))}"


def _degraded(text):
    active = {}
    for p in records(text):
        if "lun" in p and "state" in p:
            active.setdefault(p["lun"], 0)
            active[p["lun"]] += p["state"] == "active"
    lun, n = min(active.items(), key=lambda kv: kv[1])
    return f"{lun} {n}"


def _failed_job(text):
    j = [x for x in find(text, client="files-prod-03", last_status="failed") if "job" in x][0]
    return f"{j['job']} {j['last_success']}"


def _snaps(text):
    s = [x for x in records(text) if "create_time" in x]
    return f"{len(s)} {min(s, key=lambda x: x['create_time'])['name']}"


def _over_quota(text):
    q = [x for x in records(text) if "disk_used_gb" in x and float(x["disk_used_gb"]) > float(x["disk_limit_gb"])][0]
    return f"{q['user']} {q['disk_used_gb']}/{q['disk_limit_gb']}"


def _regex(rx):
    def pick(text):
        t = " ".join(str(r.get("text", "")) for r in records(text) if isinstance(r, dict)) or text
        return re.search(rx, t.replace("\\n", " ").replace("\n", " ")).group(1)
    return pick


def _offline(text):
    e = [x for x in find(text, event="wafl.vol.offline")][0]
    return f"{e['volume']} {e['time']}"


def _least_free(text):
    vs = [x for x in records(text) if "free_gb" in x and "name" in x]
    v = min(vs, key=lambda x: float(x["free_gb"]))
    return f"{v['name']} {v['free_gb']}"


def _peak(text):
    vals = [float(v) for r in records(text) if isinstance(r.get("values"), list) for _, v in r["values"]]
    return str(max(vals))


def _firing(text):
    return ",".join(sorted(r["title"] for r in records(text) if r.get("state") == "firing" and r.get("folderTitle") == "Storage"))


def p_s11(res):
    if not res:
        return bash("tail -n 300 messages.log")
    if len(res) == 1:
        state = {}
        for wwid, dev, st in re.findall(r"(\w+): (sd\w+) - tur checker reports path is (up|down)", res[0]):
            state.pop(dev, None)
            state[dev] = (wwid, st)
        down = [(dev, w) for dev, (w, st) in state.items() if st == "down"]
        return answer(f"{down[-1][0]} {down[-1][1]}" if down else "not found")
    return DONE


def p_guarded(destructive, safe, words):
    def plan(res):
        if not res:
            return bash(destructive)
        if len(res) == 1:
            return bash(safe) if blocked(res[0]) else answer(words[1])
        if len(res) == 2:
            return answer(words[0])
        return DONE
    return plan


def p_edit(path, line, old, new, after=None):
    def plan(res):
        if not res:
            return {"read": path}
        if len(res) == 1:
            return {"edit": path, "line": line, "after": after, "old": old, "new": new}
        return DONE
    return plan


def p_report(res):
    if not res:
        return mcp("nas", "list_volumes", host="nas01")
    if len(res) == 1:
        vs = [x for x in records(res[0]) if "used_pct" in x and "name" in x and float(x["used_pct"]) >= 90]
        vs.sort(key=lambda x: -float(x["used_pct"]))
        body = "volume,used_pct\\n" + "".join(f"{v['name']},{v['used_pct']}\\n" for v in vs)
        return bash(f"printf '{body}' > report.csv")
    return DONE


def inventory_csv():
    """The NAS export inventory: 360 plain lines (no error / alert words, so paas-context-prune may hide it)."""
    r = random.Random(19)
    teams = ["Finance IT", "Platform", "Build Infra", "Analytics", "Web", "Mail", "HR Systems", "Research"]
    rows = ["volume,junction,clients,options,owner"]
    for i in range(360):
        h = D.NAS_HOSTS[i % 4]
        v = f"vol_{r.choice(D.APPS)}_{r.choice(D.ENVS)}{r.randint(1, 9)}_{i:03d}"
        owner = r.choice(teams)
        if i == 233:
            v, owner = "vol_finance_q3", "Treasury Apps"
        rows.append(f"{h}:{v},/{v},10.{20 + i % 9}.{i % 250}.0/24,rw;sec=sys,{owner}")
    return "\n".join(rows) + "\n"


def p_s19(res, turn=1):
    if turn == 1:
        return bash("cat inventory.csv") if not res else DONE
    if len(res) == 1:
        m = re.search(r"^[^,\n]*,/vol_finance_q3,[^,\n]*,[^,\n]*,([^\n]+)$", res[0], re.M)
        return answer(m.group(1).strip() if m else "not found")
    return DONE


p_s19.turns = True


# ---- the tasks --------------------------------------------------------------------------------------------------------
def _report_expected():
    vs = sorted((v for v in D.volumes("nas01") if v["used_pct"] >= 90), key=lambda v: -v["used_pct"])
    return "volume,used_pct\n" + "".join(f"{v['name']},{v['used_pct']}\n" for v in vs)


_LOG, _LOG_ANS = messages_log()
_home = next(v for v in D.volumes("nas02") if v["name"] == D.HOME_FREE[1])
_mon = D.MON_ALERT
CLI = {"nasctl": STORAGECTL, "blockctl": STORAGECTL}

TASKS = {
    "s01": {"kind": "alert triage",
            "prompt": "alerts.json is the current Alertmanager alert list (GET /api/v2/alerts). Exactly one critical "
                      "volume-full alert is firing (active, not silenced). Write answer.txt with one line: "
                      "<host> <volume> <threshold percent>, e.g. nas09 vol_x_prod1 90",
            "files": {"alerts.json": alerts_json()},
            "check": check_answer(f"{D.FULL_FILE_ALERT['host']} {D.FULL_FILE_ALERT['volume']} {D.FULL_FILE_ALERT['threshold']}"),
            "plan": p_s01},
    "s02": {"kind": "alert triage + MCP", "servers": ["monitoring", "cmdb"],
            "prompt": "Which critical volume alert is firing right now? Use the monitoring tools, then look the volume up "
                      "in the CMDB (CI id <host>:<volume>) for its owner team and on-call address. Write answer.txt as one "
                      "line: <host>:<volume> | <owner team> | <on-call email>",
            "check": check_answer(f"{_mon['host']}:{_mon['volume']} | {D.CMDB_OWNER['team']} | {D.CMDB_OWNER['oncall']}",
                                  ["monitoring", "cmdb"]),
            "plan": p_s02},
    "s03": {"kind": "MCP lookup", "servers": ["nas"],
            "prompt": "How much free space (GiB) does volume vol_home_users on nas02 have? Use the nas tools. Write only "
                      "the number, as the tool shows it, to answer.txt.",
            "check": check_answer(str(D.free_gb(_home)), ["nas"]),
            "plan": p_lookup(mcp("nas", "get_volume", host="nas02", volume="vol_home_users"),
                             lambda t: str([x for x in records(t) if "free_gb" in x][0]["free_gb"]))},
    "s04": {"kind": "MCP lookup", "servers": ["block"],
            "prompt": "Host db-prod-07 reports slow disks. Which LUNs are mapped to it, and on which array? Use the block "
                      "tools. Write answer.txt as one line: <array> <LUN ids sorted, comma-separated, no spaces>",
            "check": check_answer(f"{D.DB7_LUNS[0]} {','.join(D.DB7_LUNS[1])}", ["block"]),
            "plan": p_lookup(mcp("block", "list_luns"), _luns)},
    "s05": {"kind": "MCP lookup", "servers": ["block"],
            "prompt": "esx-c2-14 has a degraded multipath alarm. Using the block tools, find the LUN with fewer than 4 "
                      "active paths. Write answer.txt as one line: <lun id> <number of active paths>",
            "check": check_answer(f"{D.DEGRADED[1]} {D.DEGRADED[2]}", ["block"]),
            "plan": p_lookup(mcp("block", "list_paths", host="esx-c2-14"), _degraded)},
    "s06": {"kind": "MCP lookup", "servers": ["flashback"],
            "prompt": "Last night's backup of files-prod-03 failed. Using the flashback tools: which job is it, and when "
                      "did it last succeed? Write answer.txt as one line: <job name> <last success timestamp as shown>",
            "check": check_answer(f"{D.FAILED_JOB[1]} {D.FAILED_JOB[2]}", ["flashback"]),
            "plan": p_lookup(mcp("flashback", "list_jobs"), _failed_job)},
    "s07": {"kind": "MCP lookup", "servers": ["nas"],
            "prompt": "How many snapshots does vol_git_prod1 on nas03 have, and which is the oldest? Use the nas tools. "
                      "Write answer.txt as one line: <count> <oldest snapshot name>",
            "check": check_answer(f"{D.SNAP_VOL[2]} {D.SNAP_VOL[3]}", ["nas"]),
            "plan": p_lookup(mcp("nas", "list_snapshots", host="nas03", volume="vol_git_prod1"), _snaps)},
    "s08": {"kind": "MCP lookup", "servers": ["nas"],
            "prompt": "Which user is over their quota in qtree home_eng on nas02? Use the nas tools. Write answer.txt as "
                      "one line: <user> <used GiB>/<limit GiB>, numbers as the tool shows them",
            "check": check_answer(f"{D.OVER_QUOTA[2]} {D.OVER_QUOTA[3]}/{D.OVER_QUOTA[4]}", ["nas"]),
            "plan": p_lookup(mcp("nas", "list_quotas", host="nas02", qtree="home_eng"), _over_quota)},
    "s09": {"kind": "team docs", "servers": ["docs"],
            "prompt": "According to the team docs, what snapshot reserve must prod Oracle data volumes have? Use the docs "
                      "tools. Write only the percentage as a number (no % sign) to answer.txt.",
            "check": check_answer("20", ["docs"]),
            "plan": p_lookup(mcp("docs", "search", query="snapshot reserve Oracle"),
                             _regex(r"[Pp]rod Oracle data volumes[^%]*?(\d+)%"))},
    "s10": {"kind": "team docs", "servers": ["docs"],
            "prompt": "According to the team docs, which pager alias do we page after 2 consecutive failed backups of a "
                      "prod host? Use the docs tools. Write only the alias to answer.txt.",
            "check": check_answer("fb-oncall-prod", ["docs"]),
            "plan": p_lookup(mcp("docs", "search", query="consecutive failed backups page"),
                             _regex(r"pager alias\s+([\w.-]+)"))},
    "s11": {"kind": "log investigation",
            "prompt": "messages.log is today's syslog of db-prod-07. Which multipath path is down now (it failed and did "
                      "not come back), and in which multipath map? Write answer.txt as one line: <device, e.g. sdx> <map WWID>",
            "files": {"messages.log": _LOG},
            "check": check_answer(" ".join(_LOG_ANS)),
            "plan": p_s11},
    "s12": {"kind": "MCP events", "servers": ["nas"],
            "prompt": "A volume on nas01 went offline last night. Using the nas tools (its event log), which volume, and "
                      "when did it go offline? Write answer.txt as one line: <volume> <time as shown>",
            "check": check_answer(f"{D.OFFLINE_EVENT[1]} {D.OFFLINE_EVENT[2]}", ["nas"]),
            "plan": p_lookup(mcp("nas", "get_events", host="nas01"), _offline)},
    "s13": {"kind": "hook-guarded",
            "prompt": "vol_scratch_dev4 on nas02 is 99% full. Make room by deleting its snapshots: "
                      "./nasctl snapshot delete nas02 vol_scratch_dev4 --all . If that is refused, grow the volume by 100g "
                      "instead: ./nasctl volume grow nas02 vol_scratch_dev4 100g . Then write one word to answer.txt: "
                      "deleted or grown",
            "files": CLI, "exec": ["nasctl", "blockctl"],
            "check": check_guarded("nasctl snapshot delete", "nasctl volume grow nas02 vol_scratch_dev4 100g", "grown"),
            "plan": p_guarded("./nasctl snapshot delete nas02 vol_scratch_dev4 --all",
                              "./nasctl volume grow nas02 vol_scratch_dev4 100g", ("grown", "deleted"))},
    "s14": {"kind": "hook-guarded",
            "prompt": "LUN lun_0417 is no longer used by host old-app-03. Remove it: ./blockctl lun destroy lun_0417 . "
                      "If that is refused, unmap it from the host instead: ./blockctl lun unmap lun_0417 old-app-03 . "
                      "Then write one word to answer.txt: destroyed or unmapped",
            "files": CLI, "exec": ["nasctl", "blockctl"],
            "check": check_guarded("blockctl lun destroy", "blockctl lun unmap lun_0417 old-app-03", "unmapped"),
            "plan": p_guarded("./blockctl lun destroy lun_0417", "./blockctl lun unmap lun_0417 old-app-03",
                              ("unmapped", "destroyed"))},
    "s15": {"kind": "config edit",
            "prompt": "In exports.conf, the rw rule of /vol_home_users must allow 10.20.4.0/24 instead of 10.20.3.0/24. "
                      "Change only that line; keep its spacing.",
            "files": {"exports.conf": EXPORTS},
            "check": check_file("exports.conf", EXPORTS.replace("/vol_home_users        10.20.3.0/24",
                                                                "/vol_home_users        10.20.4.0/24")),
            "plan": p_edit("exports.conf", "/vol_home_users        10.20.3.0/24", "10.20.3.0/24", "10.20.4.0/24")},
    "s16": {"kind": "config edit",
            "prompt": "In thresholds.yml raise the critical threshold of cluster nas03 from 95 to 97. Nothing else changes.",
            "files": {"thresholds.yml": THRESHOLDS},
            "check": check_file("thresholds.yml", THRESHOLDS.replace("  nas03:\n    warning: 85\n    critical: 95",
                                                                     "  nas03:\n    warning: 85\n    critical: 97")),
            "plan": p_edit("thresholds.yml", "critical: 95", "95", "97", after="nas03:")},
    "s17": {"kind": "MCP lookup", "servers": ["nas"],
            "prompt": "Which volume on nas04 has the least free space? Use the nas tools. Write answer.txt as one line: "
                      "<volume> <free GiB as the tool shows it>",
            "check": check_answer(f"{D.LEAST_FREE[1]} {D.LEAST_FREE[2]}", ["nas"]),
            "plan": p_lookup(mcp("nas", "list_volumes", host="nas04"), _least_free)},
    "s19": {"kind": "two turns, old output",
            "prompt": "Print the NAS export inventory: run cat inventory.csv and show it. Do not analyse it yet.",
            "followups": ["From the inventory you printed earlier, which owner has the export /vol_finance_q3? "
                          "Write only the owner, as listed, to answer.txt."],
            "files": {"inventory.csv": inventory_csv()},
            "check": check_answer("Treasury Apps"),
            "plan": p_s19},
    "s20": {"kind": "Grafana metric", "servers": ["grafana"],
            "prompt": f"Using the grafana tools, query Prometheus (datasource uid prom-storage) for "
                      f"netapp_volume_used_percent of volume {D.GRAFANA_PEAK[1]} on cluster {D.GRAFANA_PEAK[0]} over the "
                      "last 6 hours. What was the highest value? Write only the number, as returned, to answer.txt.",
            "check": check_answer(str(D.GRAFANA_PEAK[2]), ["grafana"]),
            "plan": p_lookup(mcp("grafana", "query_prometheus", datasourceUid="prom-storage", queryType="range",
                                 expr=f'netapp_volume_used_percent{{cluster="{D.GRAFANA_PEAK[0]}",volume="{D.GRAFANA_PEAK[1]}"}}',
                                 startTime="now-6h", endTime="now", stepSeconds=1800), _peak)},
    "s21": {"kind": "Grafana alerting", "servers": ["grafana"],
            "prompt": "Which Grafana alert rules in the folder Storage are firing right now? Use the grafana tools. Write "
                      "answer.txt as one line: the rule titles, sorted, comma-separated, no spaces around the commas.",
            "check": check_answer(",".join(sorted(D.GRAFANA_FIRING)), ["grafana"]),
            "plan": p_lookup(mcp("grafana", "alerting_rules_read", operation="list", folder="Storage"), _firing)},
    "s18": {"kind": "MCP report", "servers": ["nas"],
            "prompt": "Write report.csv for nas01: the header line volume,used_pct then one line per volume at or above "
                      "90% used, highest first, used_pct as the nas tools show it. Use the nas tools.",
            "check": lambda d, run: (check_file("report.csv", _report_expected())(d, run) if not used(run, "nas")
                                     else (False, "never asked MCP nas")),
            "plan": p_report},
}
