#!/usr/bin/env python3
"""A stand-in model for `ab-engines.py --mock`: serves Anthropic /v1/messages (Claude Code) and OpenAI
/v1/chat/completions (omp, as LiteLLM does) on 127.0.0.1:4010 (AB_MOCK_PORT).

For a prompt that is one of ab-engines.py's tasks it asks for one shell tool call with that task's fixed
solution, then answers "Done." once the tool result comes back. Anything else gets a short text answer.
It streams reasoning on the OpenAI side, like DeepSeek through LiteLLM. Each reply waits AB_MOCK_DELAY seconds
(default 0) so a slow model can be imitated. Use it only to measure the engines' own overhead and test the
checks. Python 3.9 standard library.
"""
import importlib.util
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ab_engines", os.path.join(HERE, "ab-engines.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
SOLUTIONS = [(t[0][:60], t[3]) for t in ab.TASKS.values()]
DELAY = float(os.environ.get("AB_MOCK_DELAY", "0"))


def solution_for(text):
    for key, cmd in SOLUTIONS:
        if json.dumps(key)[1:-1] in text:     # text is JSON: quotes in the prompt arrive escaped
            return cmd
    return None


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
        if DELAY:
            time.sleep(DELAY)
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

    # ---- Anthropic (Claude Code) ----
    def anthropic(self, b):
        if "count_tokens" in self.path:
            return self.send_json({"input_tokens": len(json.dumps(b)) // 4})
        msgs = b.get("messages") or []
        last = msgs[-1] if msgs else {}
        content = last.get("content")
        after_tool = isinstance(content, list) and any(c.get("type") == "tool_result" for c in content)
        tools = [t.get("name") for t in b.get("tools") or []]
        cmd = None if after_tool or "Bash" not in tools else solution_for(json.dumps(msgs))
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
        if cmd:
            e("content_block_start", {"type": "content_block_start", "index": 0,
                                      "content_block": {"type": "tool_use", "id": f"toolu_{time.time_ns()}", "name": "Bash", "input": {}}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0,
                                      "delta": {"type": "input_json_delta", "partial_json": json.dumps({"command": cmd})}})
            stop = "tool_use"
        else:
            e("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Done."}})
            stop = "end_turn"
        e("content_block_stop", {"type": "content_block_stop", "index": 0})
        e("message_delta", {"type": "message_delta", "delta": {"stop_reason": stop}, "usage": {"output_tokens": 20}})
        e("message_stop", {"type": "message_stop"})
        self.wfile.flush()

    # ---- OpenAI (omp through LiteLLM) ----
    def openai(self, b):
        msgs = b.get("messages") or []
        last = msgs[-1] if msgs else {}
        tools = [(t.get("function") or {}).get("name") for t in b.get("tools") or []]
        cmd = None if last.get("role") == "tool" or "bash" not in tools else solution_for(json.dumps(msgs))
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
        s({"role": "assistant", "reasoning_content": "Working out the task. "})
        if cmd:
            s({"tool_calls": [{"index": 0, "id": f"call_{time.time_ns()}", "type": "function",
                               "function": {"name": "bash", "arguments": json.dumps({"command": cmd})}}]})
            finish = "tool_calls"
        else:
            s({"content": "Done."})
            finish = "stop"
        s({}, finish, {"prompt_tokens": n_in, "completion_tokens": 20, "total_tokens": n_in + 20})
        self.wfile.write(b"data: [DONE]\n\n")
        self.wfile.flush()


if __name__ == "__main__":
    port = int(os.environ.get("AB_MOCK_PORT", "4010"))
    print(f"ab-engines mock model on 127.0.0.1:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
