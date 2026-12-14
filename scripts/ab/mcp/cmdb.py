#!/usr/bin/env python3
"""Offline MCP server "cmdb": configuration items with owner team and on-call contact. ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import S, data, schema, serve  # noqa: E402

D = data()

TOOLS = {
    "get_ci": ("One configuration item by id. NAS volumes are '<host>:<volume>', e.g. nas01:vol_home_users.",
               schema({"ci": S("configuration item id")}, ["ci"]),
               lambda a: next((r for r in D.cmdb_records() if r["ci"] == a["ci"]), {"error": f"no CI {a['ci']}"})),
    "search": ("Search configuration items whose id contains the text.", schema({"query": S("text to look for")}, ["query"]),
               lambda a: [r for r in D.cmdb_records() if a["query"] in r["ci"]][:50]),
}

if __name__ == "__main__":
    serve("cmdb", TOOLS, instructions="CMDB: owners and on-call of storage CIs.")
