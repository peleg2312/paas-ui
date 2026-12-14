#!/usr/bin/env python3
"""Offline MCP server "docs": search over the team's docs folder (scripts/ab/fixtures/team-docs, or $AB_TEAM_DOCS).
ab-engines storage set."""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import I, S, schema, serve  # noqa: E402

ROOT = os.environ.get("AB_TEAM_DOCS") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fixtures", "team-docs")


def _docs():
    for n in sorted(os.listdir(ROOT)):
        if n.endswith(".md"):
            with open(os.path.join(ROOT, n)) as f:
                yield n, f.read()


def search(a):
    words = [w for w in re.findall(r"\w+", a["query"].lower()) if len(w) > 2]
    hits = []
    for name, text in _docs():
        for para in re.split(r"\n\s*\n", text):
            low = para.lower()
            score = sum(low.count(w) for w in words)
            if score:
                hits.append((score, name, para.strip()))
    hits.sort(key=lambda h: -h[0])
    return [{"doc": n, "score": s, "text": p} for s, n, p in hits[:int(a.get("limit") or 5)]]


TOOLS = {
    "search": ("Full-text search over the storage team's docs (runbooks, standards, escalation). Returns the best "
               "matching paragraphs.", schema({"query": S("what to look for"), "limit": I("max results, default 5")}, ["query"]), search),
    "get_doc": ("A whole doc by name.", schema({"doc": S("file name, e.g. runbook-volume-full.md")}, ["doc"]),
                lambda a: dict(_docs()).get(a["doc"], f"no doc {a['doc']}")),
    "list_docs": ("Names of all docs.", schema(), lambda a: [n for n, _ in _docs()]),
}

if __name__ == "__main__":
    serve("docs", TOOLS, instructions="The storage team's docs.")
