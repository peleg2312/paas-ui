#!/usr/bin/env python3
"""Offline MCP server "block": SAN arrays, LUNs, host mappings and multipath state. ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import S, data, schema, serve  # noqa: E402

D = data()


def _hostname(a):
    h = a.get("host")
    if h not in {x["name"] for x in D.block_hosts()}:
        raise ValueError(f"unknown host {h!r}")
    return h


TOOLS = {
    "list_arrays": ("List the block arrays with model, capacity and firmware.", schema(),
                    lambda a: [{"array": "blk01", "model": "FlashArray//X70", "capacity_tb": 220, "purity": "6.5.8"},
                               {"array": "blk02", "model": "FlashArray//X90", "capacity_tb": 410, "purity": "6.5.8"}]),
    "list_hosts": ("List the SAN hosts with their OS, WWPNs and array.", schema(), lambda a: D.block_hosts()),
    "list_luns": ("List LUNs, optionally only those mapped to one host or on one array.",
                  schema({"host": S("only LUNs mapped to this host"), "array": S("only LUNs on this array")}),
                  lambda a: [l for l in D.luns() if (not a.get("host") or l["host"] == a["host"])
                             and (not a.get("array") or l["array"] == a["array"])]),
    "get_lun": ("One LUN in detail.", schema({"lun": S("LUN id, e.g. lun_0412")}, ["lun"]),
                lambda a: next(l for l in D.luns() if l["id"] == a["lun"])),
    "list_paths": ("Multipath state of every path of every LUN mapped to a host (active or failed).",
                   schema({"host": S("SAN host")}, ["host"]), lambda a: D.paths(_hostname(a))),
}

if __name__ == "__main__":
    serve("block", TOOLS, instructions="Block storage: arrays blk01/blk02, FC hosts and LUNs.")
