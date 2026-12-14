#!/usr/bin/env python3
"""Offline MCP server "monitoring": current alerts and metrics of the storage estate. ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import S, data, schema, serve  # noqa: E402

D = data()


def metric(a):
    for v in D.volumes(a["host"]):
        if v["name"] == a.get("volume"):
            return {"host": a["host"], "volume": v["name"], "metric": a.get("metric", "used_pct"),
                    "points": [{"t": f"2026-12-14T0{h}:00:00Z", "v": round(v["used_pct"] - (7 - h) * 0.4, 1)} for h in range(8)]}
    raise ValueError("no such volume")


TOOLS = {
    "list_alerts": ("Current alerts (firing and recently resolved) with severity, host, volume, value and threshold.",
                    schema({"severity": S("only this severity: critical, warning, info")}),
                    lambda a: [x for x in D.monitoring_alerts() if not a.get("severity") or x["severity"] == a["severity"]]),
    "get_metric": ("Time series of a volume metric (used_pct) for the last 8 hours.",
                   schema({"host": S("host"), "volume": S("volume"), "metric": S("metric name, default used_pct")}, ["host", "volume"]),
                   metric),
    "list_silences": ("Active silences.", schema(), lambda a: [{"id": "s-77", "matcher": "host=nas02,alertname=FanDegraded", "until": "2026-12-15T00:00:00Z"}]),
}

if __name__ == "__main__":
    serve("monitoring", TOOLS, instructions="Monitoring for NAS and block storage.")
