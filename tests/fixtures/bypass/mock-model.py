#!/usr/bin/env python3
"""Scripted stand-in model for tests/test_bypass_e2e.sh (the idea of scripts/ab-engines-mock.py, any tool call).

Serves Anthropic /v1/messages (Claude Code) and OpenAI /v1/chat/completions (omp) on 127.0.0.1:$PORT.
Steps come from $MOCK_STEPS (a JSON file, re-read on every request): a list of
  {"tool": "bash", "command": "..."} | {"tool": "write", "path": "...", "content": "..."} | {"tool": "read", "path": "..."}
Request n (n = tool results already in the conversation) gets step n as one tool call; after the last step "Done.".
"""
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STEPS = os.environ["MOCK_STEPS"]


def steps():
    try:
        return json.load(open(STEPS))
    except (OSError, ValueError):
        return []


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def send_json(self, obj, code=200):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.endswith("/models"):
            return self.send_json({"object": "list", "data": [{"id": "mock", "object": "model"}]})
        self.send_json({}, 404)

    def do_HEAD(self):
        self.send_response(200)
        self.send_header("content-length", "0")
        self.end_headers()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}")
        if "/messages" in self.path:
            return self.anthropic(body)
        if self.path.endswith("/chat/completions"):
            return self.openai(body)
        self.send_json({}, 404)

    def stream(self):
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.send_header("connection", "close")
        self.end_headers()
        self.close_connection = True

    def anthropic(self, b):
        if "count_tokens" in self.path:
            return self.send_json({"input_tokens": len(json.dumps(b)) // 4})
        msgs = b.get("messages") or []
        tools = [t.get("name") for t in b.get("tools") or []]
        n = sum(1 for m in msgs if isinstance(m.get("content"), list)
                for c in m["content"] if c.get("type") == "tool_result")
        # only the main loop (it has the Bash tool) follows the script; side calls (titles...) get text
        st = steps()
        step = st[n] if "Bash" in tools and n < len(st) else None
        call = None
        if step:
            t = step["tool"]
            if t == "bash":
                call = ("Bash", {"command": step["command"], "description": "step"})
            elif t == "write":
                call = ("Write", {"file_path": step["path"], "content": step["content"]})
            elif t == "read":
                call = ("Read", {"file_path": step["path"]})
        n_in = len(json.dumps(b)) // 4
        if not b.get("stream"):
            return self.send_json({"id": "m", "type": "message", "role": "assistant", "model": b.get("model"),
                                   "content": [{"type": "text", "text": "ok"}], "stop_reason": "end_turn",
                                   "usage": {"input_tokens": n_in, "output_tokens": 1}})
        self.stream()

        def e(t, d):
            self.wfile.write(f"event: {t}\ndata: {json.dumps(d)}\n\n".encode())
        e("message_start", {"type": "message_start", "message": {"id": "m", "type": "message", "role": "assistant",
                                                                 "model": b.get("model"), "content": [], "stop_reason": None,
                                                                 "usage": {"input_tokens": n_in, "output_tokens": 1}}})
        if call:
            e("content_block_start", {"type": "content_block_start", "index": 0,
                                      "content_block": {"type": "tool_use", "id": f"toolu_{time.time_ns()}", "name": call[0], "input": {}}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0,
                                      "delta": {"type": "input_json_delta", "partial_json": json.dumps(call[1])}})
            stop = "tool_use"
        else:
            e("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Done."}})
            stop = "end_turn"
        e("content_block_stop", {"type": "content_block_stop", "index": 0})
        e("message_delta", {"type": "message_delta", "delta": {"stop_reason": stop}, "usage": {"output_tokens": 20}})
        e("message_stop", {"type": "message_stop"})
        self.wfile.flush()

    def openai(self, b):
        msgs = b.get("messages") or []
        tools = [(t.get("function") or {}).get("name") for t in b.get("tools") or []]
        # tool results since the last user message
        n = 0
        for m in msgs:
            if m.get("role") == "user":
                n = 0
            elif m.get("role") == "tool":
                n += 1
        st = steps()
        step = st[n] if "bash" in tools and n < len(st) else None
        call = None
        if step:
            t = step["tool"]
            if t == "bash":
                call = ("bash", {"command": step["command"]})
            elif t == "write":
                call = ("write", {"path": step["path"], "content": step["content"]})
            elif t == "read":
                call = ("read", {"path": step["path"]})
        n_in = len(json.dumps(b)) // 4
        base = {"id": "c", "object": "chat.completion.chunk", "created": int(time.time()), "model": "mock"}
        if not b.get("stream"):
            return self.send_json({**base, "object": "chat.completion", "choices": [
                {"index": 0, "message": {"role": "assistant", "content": "ok"}, "finish_reason": "stop"}],
                "usage": {"prompt_tokens": n_in, "completion_tokens": 1, "total_tokens": n_in + 1}})
        self.stream()

        def s(delta, finish=None, usage=None):
            d = {**base, "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
            if usage:
                d["usage"] = usage
            self.wfile.write(f"data: {json.dumps(d)}\n\n".encode())
        s({"role": "assistant"})
        if call:
            s({"tool_calls": [{"index": 0, "id": f"call_{time.time_ns()}", "type": "function",
                               "function": {"name": call[0], "arguments": json.dumps(call[1])}}]})
            finish = "tool_calls"
        else:
            s({"content": "Done."})
            finish = "stop"
        s({}, finish, {"prompt_tokens": n_in, "completion_tokens": 20, "total_tokens": n_in + 20})
        self.wfile.write(b"data: [DONE]\n\n")
        self.wfile.flush()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "4791"))
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
