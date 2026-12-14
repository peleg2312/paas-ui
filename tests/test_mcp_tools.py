#!/usr/bin/env python3
"""Fewer MCP tools: server/paas-mcp-tools (a tool allowlist / denylist in front of a stdio MCP server, the person's
own lists winning over the brain's), the mock grafana server's mcp-grafana flags, and the ab-engines arms that use
them. Standard library only; no engine needed."""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
WRAP = os.path.join(ROOT, "server", "paas-mcp-tools")
GRAFANA = os.path.join(ROOT, "scripts", "ab", "mcp", "grafana.py")
T = tempfile.mkdtemp(prefix="paas-mcp-tools-test.")


def talk(cmd, msgs, env=None):
    """Send JSON-RPC lines to a stdio MCP server, return the answers by id."""
    inp = "".join(json.dumps(m) + "\n" for m in msgs)
    r = subprocess.run(cmd, input=inp, capture_output=True, text=True, timeout=30,
                       env={**os.environ, "PAAS_MCP_TOOLS_FILE": os.path.join(T, "none.json"), **(env or {})})
    assert r.returncode == 0, r.stderr
    return {m["id"]: m for m in (json.loads(l) for l in r.stdout.splitlines() if l.strip()) if "id" in m}


INIT = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18"}}
LIST = {"jsonrpc": "2.0", "id": 2, "method": "tools/list"}


def names(cmd, env=None):
    return [t["name"] for t in talk(cmd, [INIT, LIST], env)[2]["result"]["tools"]]


def call(n, name, args):
    return {"jsonrpc": "2.0", "id": n, "method": "tools/call", "params": {"name": name, "arguments": args}}


# the mock grafana server: ~170 tools, and mcp-grafana's own switches trim it
full = names([sys.executable, GRAFANA])
assert 160 <= len(full) <= 190, len(full)
assert {"query_prometheus", "alerting_rules_read", "list_oncall_schedules", "find_error_pattern_logs"} <= set(full)
cats = names([sys.executable, GRAFANA, "--enabled-tools=prometheus,alerting", "--disable-write"])
assert "query_prometheus" in cats and "alerting_rules_write" not in cats and "list_oncall_schedules" not in cats, cats
assert "list_oncall_schedules" not in names([sys.executable, GRAFANA, "--disable-oncall"])

# the wrapper: an allowlist with a pattern, a denylist, and a hidden tool that cannot be called
base = [sys.executable, WRAP, "--name", "grafana"]
allow = names(base + ["--allow", "query_prometheus,alerting_rules_*", "--", sys.executable, GRAFANA])
assert sorted(allow) == ["alerting_rules_read", "alerting_rules_write", "query_prometheus"], allow
deny = names(base + ["--deny=alerting_*,*oncall*", "--", sys.executable, GRAFANA])
assert "query_prometheus" in deny and not [n for n in deny if n.startswith("alerting_") or "oncall" in n]
assert len(deny) < len(full)
out = talk(base + ["--allow", "query_prometheus", "--", sys.executable, GRAFANA],
           [INIT, call(3, "list_oncall_schedules", {}),
            call(4, "query_prometheus", {"datasourceUid": "prom-storage",
                                         "expr": 'netapp_volume_used_percent{cluster="nas04",volume="vol_vmware_prod2"}'})])
assert out[3]["result"]["isError"] and "not enabled" in out[3]["result"]["content"][0]["text"], out[3]
assert "93.8" in out[4]["result"]["content"][0]["text"], out[4]
assert out[1]["result"]["serverInfo"]["name"] == "grafana"      # everything else passes through as it is

# per person: ~/.claude/paas-mcp-tools.json replaces the brain's lists for that server name; {} shows them all
mine = os.path.join(T, "mine.json")
json.dump({"grafana": {"allow": ["list_datasources"]}, "other": {"allow": []}}, open(mine, "w"))
env = {"PAAS_MCP_TOOLS_FILE": mine}
assert names(base + ["--allow", "query_prometheus", "--", sys.executable, GRAFANA], env) == ["list_datasources"]
json.dump({"grafana": {}}, open(mine, "w"))
assert len(names(base + ["--allow", "query_prometheus", "--", sys.executable, GRAFANA], env)) == len(full)
assert names([sys.executable, WRAP, "--name", "x", "--allow", "query_prometheus", "--", sys.executable, GRAFANA], env) \
    == ["query_prometheus"]                                    # another server's name: the brain's list stays

# ab-engines: the grafana arms change only the grafana server, in the file each engine reads
spec = importlib.util.spec_from_file_location("ab", os.path.join(ROOT, "scripts", "ab-engines.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
for e in ("claude", "omp"):
    arm = ab.parse_arm(f"{e}:grafana-trimmed", ab.PRESETS[f"{e}:grafana-trimmed"])
    s = ab.ab_mcp_servers("/tmp/log", arm)
    assert s["grafana"]["args"][0].endswith("paas-mcp-tools") and "query_prometheus" in s["grafana"]["args"][4]
    assert s["nas"] == ab.ab_mcp_servers("/tmp/log")["nas"]
    assert not arm["off"] and arm["feature"] == "grafana-trimmed"
    cat = ab.parse_arm(f"{e}:grafana-categories", ab.PRESETS[f"{e}:grafana-categories"])
    assert ab.ab_mcp_servers("/tmp/log", cat)["grafana"]["args"][-2:] == [
        "--enabled-tools=" + ab.GRAFANA_CATEGORIES, "--disable-write"]
    nl = ab.parse_arm(f"{e}:grafana-trimmed-no-lazy", ab.PRESETS[f"{e}:grafana-trimmed-no-lazy"])
    assert not nl["off"] and nl["feature"] == "grafana-trimmed"
p = os.path.join(T, "claude.json")
json.dump({"mcpServers": ab.ab_mcp_servers("/tmp/log")}, open(p, "w"))
ab.arm_mcp_file(p, ab.parse_arm("omp:grafana-trimmed", ab.PRESETS["omp:grafana-trimmed"]))
assert "paas-mcp-tools" in json.load(open(p))["mcpServers"]["grafana"]["args"][0]
# every tool the trimmed list keeps exists, and covers what the grafana tasks call
keep = ab.GRAFANA_TOOLS.split(",")
assert set(keep) <= set(full) and {"query_prometheus", "alerting_rules_read"} <= set(keep)
assert ab.ALL_TASKS["s20"]["servers"] == ["grafana"] and ab.ALL_TASKS["s21"]["servers"] == ["grafana"]
print("mcp-tools: ok")
