#!/usr/bin/env python3
"""Offline MCP server "nas": the team's NAS clusters (volumes, snapshots, quotas, EMS events). ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import I, S, data, schema, serve  # noqa: E402

D = data()


def _host(a):
    h = a.get("host")
    if h not in D.NAS_HOSTS:
        raise ValueError(f"unknown host {h!r}; hosts: {', '.join(D.NAS_HOSTS)}")
    return h


def _vol(a):
    h = _host(a)
    for v in D.volumes(h):
        if v["name"] == a.get("volume"):
            return h, v
    raise ValueError(f"no volume {a.get('volume')!r} on {h}")


def list_volumes(a):
    vs = D.volumes(_host(a))
    if a.get("min_used_pct") is not None:
        vs = [v for v in vs if v["used_pct"] >= float(a["min_used_pct"])]
    return {"host": a["host"], "count": len(vs), "volumes": [dict(v, free_gb=D.free_gb(v)) for v in vs]}


def get_volume(a):
    h, v = _vol(a)
    return dict(v, host=h, free_gb=D.free_gb(v), snapshot_count=len(D.snapshots(h, v["name"])))


TOOLS = {
    "list_hosts": ("List the NAS clusters this team runs, with their ONTAP version and node count.", schema(),
                   lambda a: [{"host": h, "ontap": "9.14.1P3", "nodes": 2, "site": "dc1" if h in ("nas01", "nas02") else "dc2"}
                              for h in D.NAS_HOSTS]),
    "list_volumes": ("List the volumes of one NAS cluster with size, used and free space (GiB), used %, snapshot "
                     "reserve, state, junction path and export policy.",
                     schema({"host": S("NAS cluster, e.g. nas01"), "min_used_pct": {"type": "number", "description": "only volumes at or above this used %"}}, ["host"]),
                     list_volumes),
    "get_volume": ("One volume of a NAS cluster in detail (size, used, free GiB, snapshot count).",
                   schema({"host": S("NAS cluster"), "volume": S("volume name, e.g. vol_home_users")}, ["host", "volume"]), get_volume),
    "list_snapshots": ("List the snapshots of a volume, oldest first, with create time and size.",
                       schema({"host": S("NAS cluster"), "volume": S("volume name")}, ["host", "volume"]),
                       lambda a: {"volume": _vol(a)[1]["name"], "snapshots": D.snapshots(a["host"], a["volume"])}),
    "list_quotas": ("User quota report of a qtree: limit and used GiB per user.",
                    schema({"host": S("NAS cluster"), "qtree": S("qtree name, e.g. home_eng")}, ["host", "qtree"]),
                    lambda a: {"host": _host(a), "qtree": a["qtree"], "quotas": D.quotas(a["host"], a["qtree"])}),
    "get_events": ("EMS event log of a NAS cluster, oldest first (time, node, event, severity, volume, message).",
                   schema({"host": S("NAS cluster"), "limit": I("most recent N events (default all)")}, ["host"]),
                   lambda a: D.ems_events(_host(a))[-int(a.get("limit") or 100000):]),
    "list_exports": ("NFS export policies and their rules.", schema({"host": S("NAS cluster")}, ["host"]),
                     lambda a: [{"policy": p, "rules": [{"clients": "10.0.0.0/8", "ro": "sys", "rw": "sys" if p != "ro_clients" else "never"}]}
                                for p in ("default", "prod_rw", "ro_clients", "esx_nfs")]),
}

if __name__ == "__main__":
    serve("nas", TOOLS, instructions="NAS clusters nas01-nas04 (ONTAP). Sizes in GiB.")
