"""A minimal MCP server over stdio (newline-delimited JSON-RPC 2.0), for the ab-engines storage tasks.

serve(name, tools) where tools = {tool_name: (description, input_schema, handler)}; handler(args) returns a JSON-able
value (sent as one text block of compact JSON, as most MCP servers send it) or a str. Every tools/call is appended to $AB_MCP_LOG as one JSON line
({"server", "tool", "args", "t"}), so a check can see which servers a run used. Python 3.9 standard library.
"""
import json
import os
import sys
import time


def _log(server, tool, args):
    p = os.environ.get("AB_MCP_LOG")
    if not p:
        return
    try:
        with open(p, "a") as f:
            f.write(json.dumps({"server": server, "tool": tool, "args": args, "t": time.time()}) + "\n")
    except OSError:
        pass


def schema(props=None, required=()):
    return {"type": "object", "properties": props or {}, "required": list(required), "additionalProperties": False}


def S(desc):
    return {"type": "string", "description": desc}


def I(desc):
    return {"type": "integer", "description": desc}


def serve(name, tools, version="1.0.0", instructions=None):
    out = sys.stdout

    def send(obj):
        out.write(json.dumps(obj) + "\n")
        out.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            send({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "parse error"}})
            continue
        mid, method, params = msg.get("id"), msg.get("method"), msg.get("params") or {}
        if mid is None:          # a notification
            continue
        if method == "initialize":
            res = {"protocolVersion": params.get("protocolVersion") or "2025-06-18",
                   "capabilities": {"tools": {"listChanged": False}}, "serverInfo": {"name": name, "version": version}}
            if instructions:
                res["instructions"] = instructions
            send({"jsonrpc": "2.0", "id": mid, "result": res})
        elif method == "ping":
            send({"jsonrpc": "2.0", "id": mid, "result": {}})
        elif method == "tools/list":
            send({"jsonrpc": "2.0", "id": mid, "result": {"tools": [
                {"name": n, "description": d, "inputSchema": s} for n, (d, s, _) in tools.items()]}})
        elif method == "tools/call":
            tname, args = params.get("name"), params.get("arguments") or {}
            _log(name, tname, args)
            if tname not in tools:
                send({"jsonrpc": "2.0", "id": mid, "result": {"isError": True, "content": [
                    {"type": "text", "text": f"unknown tool {tname}"}]}})
                continue
            try:
                val = tools[tname][2](args)
                text = val if isinstance(val, str) else json.dumps(val, separators=(",", ":"))
                send({"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": text}]}})
            except Exception as e:  # noqa: BLE001 - a bad argument is the model's error, reported to it
                send({"jsonrpc": "2.0", "id": mid, "result": {"isError": True, "content": [
                    {"type": "text", "text": f"error: {e}"}]}})
        elif method in ("resources/list", "prompts/list", "resources/templates/list"):
            key = method.split("/")[0] if "templates" not in method else "resourceTemplates"
            send({"jsonrpc": "2.0", "id": mid, "result": {key: []}})
        else:
            send({"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"method not found: {method}"}})


def data():
    """scripts/ab/storage_data.py, importable from here."""
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if here not in sys.path:
        sys.path.insert(0, here)
    import storage_data
    return storage_data
