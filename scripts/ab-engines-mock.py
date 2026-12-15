#!/usr/bin/env python3
"""A stand-in model for `ab-engines.py --mock`: serves Anthropic /v1/messages (Claude Code) and OpenAI
/v1/chat/completions (omp, as LiteLLM does) on 127.0.0.1:4010 (AB_MOCK_PORT).

It plays each task of ab-engines.py by its plan (coding tasks: one shell command; storage tasks and the edit tasks:
scripts/ab/storage_tasks.py, scripts/ab/mockplan.py), one tool call per request, and answers "Done." at the end.
It is stateless: every request is read from scratch, and the plan sees only the tool results inside that request,
as they reached the model (after the engine, hooks, rtk, Headroom, context pruning ...). Every fact a storage
answer needs is read out of that text, so when something between the engine and the model drops or garbles data,
the mock writes a wrong answer and the task's check fails. That is what the mock measures: whether the plumbing
delivers the data. It says nothing about how well a real model reasons.

Tool calls are made in the form the request's tool list asks for: Bash/Read/Edit (Claude Code), bash/read/edit
(omp) with the edit tool's own format - replace (old_string/new_string, made unique with lines above when needed),
hashline (`[path#TAG]` + `PUT N.=N:` from the tag and line numbers of the latest read) or sloppy (@@:find/@@:rep).
MCP tools are found by name (mcp__<server>__<tool> or mcp__<server>_<tool>); when a tool is not in the list (lazy
MCP loading) the mock first calls a tool that looks like an MCP search / loader, or a generic call-proxy tool.
When the request has a catalog search tool (arguments query + kind, e.g. paas-smart-picker's catalog_search) and the
tool, skill or doc a plan needs is not listed in full, the mock searches like a careful model: words of the task
(once more within the group its group line names), then uses what the search returned - a command with its usage
(no --help), a skill's instructions or skill:// path, a doc's passage or path (scripts/ab/mockplan.py lookup).
GET /v1/models and /model/info also list an embedding model (mock-embed; AB_MOCK_EMBED=0 hides it) and
POST /v1/embeddings answers with hashed bag-of-words vectors, so an embeddings client runs its whole path.
It streams reasoning on the OpenAI side, like DeepSeek through LiteLLM. Each reply waits AB_MOCK_DELAY seconds
(default 0). AB_MOCK_LOG=<file> appends every request body and its session headers (debugging).
It also plays a model server's prefix cache (vLLM's automatic prefix caching): a request whose start, part by part
(tools, system, each message, as tokens would see them: text blocks joined, cache_control ignored), was seen before
reports those tokens as cached (Anthropic cache_read_input_tokens, OpenAI prompt_tokens_details.cached_tokens), so
the A/B's cache column shows an engine that changes the start of its prompt between turns. AB_MOCK_PREFILL=<seconds
per 1,000 uncached tokens> (default 0) makes uncached tokens cost time, like prefill on a GPU. AB_MOCK_REPLICAS=<n>
(default 1) plays n model servers that each cache only what they served; AB_MOCK_STICKY=1 sends a session (header
x-claude-code-session-id / x-session-id / x-litellm-session-id) to the same one every time, like LiteLLM's
session_affinity, otherwise each request goes to a random one. AB_MOCK_REPORT_CACHED=0 leaves the cached counts out
(vLLM without --enable-prompt-tokens-details). AB_MOCK_CC_ONLY=1 plays the user's site gateway, which admits on
/v1/messages only a system prompt that starts like Claude Code's own ("You are Claude Code") and answers others 403. `paas-model cache-check` is tested against this.
Python 3.9 standard library.
"""
import importlib.util
import hashlib
import json
import os
import random
import re
import shlex
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ab_engines", os.path.join(HERE, "ab-engines.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
sys.path.insert(0, os.path.join(HERE, "ab"))
import mockplan  # noqa: E402

DELAY = float(os.environ.get("AB_MOCK_DELAY", "0"))
LOG = os.environ.get("AB_MOCK_LOG")
PREFILL = float(os.environ.get("AB_MOCK_PREFILL", "0"))
REPLICAS = max(1, int(os.environ.get("AB_MOCK_REPLICAS", "1")))
STICKY = os.environ.get("AB_MOCK_STICKY", "") == "1"
CC_ONLY = os.environ.get("AB_MOCK_CC_ONLY", "") == "1"
REPORT_CACHED = os.environ.get("AB_MOCK_REPORT_CACHED", "1") != "0"
SESSION_HEADERS = ("x-litellm-session-id", "x-claude-code-session-id", "x-session-id")
_seen = [set() for _ in range(REPLICAS)]       # per replica: hashes of every request start it has served


def _tokens_view(v):
    """A message part as the model's tokens see it: text blocks joined, cache_control markers dropped."""
    if isinstance(v, list) and v and all(isinstance(x, dict) and x.get("type") == "text" for x in v):
        return "".join(x.get("text") or "" for x in v)
    if isinstance(v, dict):
        return {k: _tokens_view(x) for k, x in v.items() if k != "cache_control"}
    if isinstance(v, list):
        return [_tokens_view(x) for x in v]
    return v


def prefix_cache(b, session=None):
    """(prompt tokens, cached tokens) of one request on a model server with prefix caching. Tokens are chars / 4."""
    parts = [json.dumps(_tokens_view(b.get("tools") or [])), json.dumps(_tokens_view(b.get("system") or ""))]
    parts += [json.dumps(_tokens_view(m)) for m in b.get("messages") or []]
    if REPLICAS == 1:
        r = 0
    elif STICKY and session:
        r = int(hashlib.sha256(session.encode()).hexdigest(), 16) % REPLICAS
    else:
        r = random.randrange(REPLICAS)
    h, chars, cached, hit = hashlib.sha256(), 0, 0, True
    for p in parts:
        h.update(p.encode())
        chars += len(p)
        d = h.hexdigest()
        if hit and d in _seen[r]:
            cached = chars
        else:
            hit = False
        _seen[r].add(d)
    total = max(1, chars // 4)
    cached = min(total, cached // 4)
    if PREFILL:
        time.sleep(PREFILL * (total - cached) / 1000)
    return total, (cached if REPORT_CACHED else 0)


def _plan_of(t):
    if callable(t):
        return t
    return lambda res: {"bash": t} if not res else mockplan.DONE


PLANS = [(t["prompt"][:60], _plan_of(t["plan"]), [f[:60] for f in t.get("followups") or []],
          [t["prompt"]] + list(t.get("followups") or [])) for t in ab.ALL_TASKS.values()]


def plan_for(msgs_json):
    """-> (plan, turn, prompt): the task whose prompt is in the request, which of its user turns this is, and that
    turn's text (what the mock searches with when it must find a tool, skill or doc)."""
    for key, plan, follow, prompts in PLANS:
        if json.dumps(key)[1:-1] in msgs_json:     # msgs_json is JSON: quotes in the prompt arrive escaped
            turn = 1 + sum(json.dumps(f)[1:-1] in msgs_json for f in follow)
            return plan, turn, prompts[min(turn, len(prompts)) - 1]
    return None, 0, ""


def text_of(c):
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(text_of(x) for x in c)
    if isinstance(c, dict):
        if c.get("type") == "text" or "text" in c:
            return str(c.get("text", ""))
        if "content" in c:
            return text_of(c["content"])
    return ""


class Conv:
    """One request, engine neutral: tools {name: (description, schema)}, calls [(id, name, input)], results {id: text}."""

    def __init__(self, api, b):
        self.api, self.tools, self.calls, self.results, self.system = api, {}, [], {}, ""
        msgs = b.get("messages") or []
        if api == "anthropic":
            self.system = text_of(b.get("system") or "")
            for t in b.get("tools") or []:
                if t.get("name"):
                    self.tools[t["name"]] = (t.get("description") or "", t.get("input_schema") or {})
            for m in msgs:
                for c in m.get("content") if isinstance(m.get("content"), list) else []:
                    if c.get("type") == "tool_use":
                        self.calls.append((c.get("id"), c.get("name"), c.get("input") or {}))
                    elif c.get("type") == "tool_result":
                        self.results[c.get("tool_use_id")] = text_of(c.get("content"))
        else:
            for t in b.get("tools") or []:
                f = t.get("function") or {}
                self.tools[f.get("name")] = (f.get("description") or "", f.get("parameters") or {})
            for m in msgs:
                if m.get("role") in ("system", "developer"):
                    self.system += text_of(m.get("content"))
                for tc in m.get("tool_calls") or []:
                    try:
                        args = json.loads((tc.get("function") or {}).get("arguments") or "{}")
                    except ValueError:
                        args = {}
                    self.calls.append((tc.get("id"), (tc.get("function") or {}).get("name"), args))
                if m.get("role") == "tool":
                    self.results[m.get("tool_call_id")] = text_of(m.get("content"))
        self.msgs_json = json.dumps(msgs)
        self.task = ""
        # everything the model reads besides tool results: the system prompt and the user-side messages (omp
        # announces MCP commands that connected late in a notice there)
        self.context = self.system + "\n" + "\n".join(text_of(m.get("content")) for m in msgs if m.get("role") == "user")

    NOTES = [(re.compile(r"Read (local://[\w./-]+) for full output"), "path"),          # omp: output elided
             (re.compile(r"Full output saved to: (/\S+)"), "file"),                      # Claude Code: persisted
             (re.compile(r'context_tree_query \{"id": "([^"]+)"\}'), "id")]              # paas-context-prune

    def _steps(self):
        return [(i, n, inp) for i, n, inp in self.calls if i and not re.search(r"_[dr]\d", i.split("x")[0])]

    def main_results(self):
        """Results of the plan's own steps (not of MCP discovery calls), in order. When a step's result says part of
        it was left out and the mock fetched it back (`_r` calls), the full text is added to that step."""
        out = [self.results.get(i, "") for i, _, _ in self._steps()]
        for i, n, inp in self.calls:
            if not re.search(r"_r\d", (i or "").split("x")[0]):
                continue
            args = json.dumps(inp)
            for k, t in enumerate(out):
                if any(m.group(1) in args for rx, _ in self.NOTES for m in rx.finditer(t)):
                    out[k] = t + "\n" + self.results.get(i, "")
                    break
        return out

    def tool_or_command(self, name, args):
        """(tool, input) for a tool that is top-level, or run as a bash command where omp mounted it as one."""
        if name in self.tools:
            return (name, args)
        shell = self.has("bash")
        if shell and f"`{name}`" in self.system or (shell and re.search(rf"\b{re.escape(name)}\b", self.system)):
            return (shell, {"command": f"{name} -j {shlex.quote(json.dumps(args))}"})
        return None

    def recovery(self):
        """When a plan step's result says part of it was left out and how to get it back, the call that gets it -
        what a careful model does: omp's "Read local://N.log for full output", Claude Code's "Full output saved to:
        FILE", paas-context-prune's context_tree_query {"id": ...}. None when nothing is missing or it was fetched."""
        done = " ".join(json.dumps(inp) for i, _, inp in self.calls if re.search(r"_r\d", (i or "").split("x")[0]))
        for i, _, _ in self._steps():
            text = self.results.get(i, "")
            for rx, kind in self.NOTES:
                for m in rx.finditer(text):
                    ref = m.group(1)
                    if ref in done:
                        continue
                    if kind == "path" and self.has("read"):
                        return ("read", {"path": ref})
                    if kind == "file" and self.has("Read", "read"):
                        return (self.has("Read", "read"), {"file_path" if self.has("Read") else "path": ref})
                    if kind == "id":
                        call = self.tool_or_command("context_tree_query", {"id": ref})
                        if call:
                            return call
        return None

    def discovery_since_last_main(self):
        n = 0
        for i, _, _ in self.calls:
            n = n + 1 if (i and re.search(r"_d\d", i.split("x")[0])) else 0
        return n

    def cwd(self):
        m = re.search(r"(?:[Ww]orking directory|cwd|Current directory)[^:\n]*:\s*`?(/[^\s`]+)", self.system)
        return m.group(1) if m else ""

    def has(self, *names):
        return next((n for n in names if n in self.tools), None)


def last_read(conv, path):
    for i, name, inp in reversed(conv.calls):
        p = inp.get("file_path") or inp.get("path") or ""
        if name in ("Read", "read") and (p == path or p.endswith("/" + path)):
            return conv.results.get(i, "")
    return ""


def edit_call(conv, a):
    """The edit action as the edit tool of this request wants it, from the latest read of the file."""
    shown = last_read(conv, a["edit"])
    lines = mockplan.file_lines(shown)
    start = 0
    if a.get("after"):
        start = next((k for k, (_, t) in enumerate(lines) if a["after"] in t), len(lines))
    k = next((k for k in range(start, len(lines)) if a["line"] in lines[k][1]), None)
    if k is None:
        return None, "the line to change is not in what read showed"
    num, target = lines[k]
    changed = target.replace(a["old"], a["new"], 1)
    texts = [t for _, t in lines]
    if conv.has("Edit"):
        name = "Edit"
    else:
        name = conv.has("edit")
    if not name:
        return None, "no edit tool"
    desc, sch = conv.tools[name]
    props = (sch.get("properties") or {})
    if "old_string" in props:
        # replace: the smallest window ending at the line that is unique in the file as shown
        lo = k
        whole = "\n".join(texts)
        while whole.count("\n".join(texts[lo:k + 1])) > 1 and lo > 0:
            lo -= 1
        old = "\n".join(texts[lo:k + 1])
        new = "\n".join(texts[lo:k] + [changed])
        key = "file_path" if name == "Edit" else "path"
        path = os.path.join(conv.cwd(), a["edit"]) if name == "Edit" and conv.cwd() else a["edit"]
        return (name, {key: path, "old_string": old, "new_string": new}), ""
    if "input" in props and ("PUT" in desc or "ashline" in desc):
        m = re.search(r"\[([^\]\n]+)#([0-9A-F]{4})\]", shown)
        if not m or num is None:
            return None, "hashline: no tag / line numbers in the read result"
        return (name, {"input": f"[{m.group(1)}#{m.group(2)}]\nPUT {num}.={num}:\n+{changed}\n"}), ""
    if "input" in props and "@@:find" in json.dumps([desc, sch]):
        return (name, {"input": f"@@:open {a['edit']}\n@@:find\n{target}\n@@:rep\n{changed}\n"}), ""
    return None, f"edit tool format not known to the mock ({sorted(props)})"


def mcp_call(conv, a):
    server, tool = a["mcp"], a["tool"]
    for n in conv.tools:
        if n in (f"mcp__{server}__{tool}", f"mcp__{server}_{tool}") or (
                n.startswith("mcp") and n.endswith("_" + tool) and f"_{server}_" in n):
            return (n, a["args"]), False
    # a generic proxy: call(server, tool, arguments)
    for n, (desc, sch) in conv.tools.items():
        props = sch.get("properties") or {}
        if "server" in props and ("tool" in props or "name" in props):
            return (n, {"server": server, ("tool" if "tool" in props else "name"): tool,
                        **({"arguments": a["args"]} if "arguments" in props else {"args": a["args"]})}), False
    # omp's tool commands (tools.commands): MCP tools mounted as bash commands, listed in the system prompt (a plugin's
    # server gets a prefix: mcp__<plugin>_<server>_<tool>); `<cmd> --help` first (as the prompt asks), then
    # `<cmd> -j '<json>'`. A command a catalog search returned is used the same way; its usage came with it.
    shell = conv.has("bash", "Bash")
    names = (f"mcp__{server}_{tool}", f"mcp__{server}__{tool}")
    pat = re.compile(r"`(mcp__(?:\w+_)?" + re.escape(server) + r"__?" + re.escape(tool) + r")`")
    cmd = next((n for n in names if f"`{n}`" in conv.context), None) or next((m.group(1) for m in [pat.search(conv.context)] if m), None)
    st = mockplan.search_tool(conv)
    found = [conv.results.get(i, "") for i, n, _ in conv.calls if st and n == st]
    if not cmd:
        cmd = next((m.group(1) for t in found for m in [pat.search(t)] if m), None)
    if not cmd and st and shell and len(found) < 2:
        # not listed one by one: search with words of the task, then once more only in the server's group (its
        # group line names it)
        args = {"query": mockplan.task_words(conv.task), "kind": "tool"}
        grp = re.search(r"(?m)^- ((?:[\w.-]+:)?" + re.escape(server) + r"): \d+ tools", conv.system)
        if found and grp:
            args["group"] = grp.group(1)
        return (st, args), True
    if not cmd and "mcp__<server>__<tool-name>" in conv.system:     # omp's bounded list: guess the command name
        cmd = names[1]
    if cmd and shell:
        helped = any(n == shell and str(i.get("command", "")).startswith(f"{cmd} --help") for _, n, i in conv.calls) \
            or any(f"Usage (bash): {cmd} " in t for t in found)
        if not helped and conv.discovery_since_last_main() < 2:
            return (shell, {"command": f"{cmd} --help"}), True
        return (shell, {"command": f"{cmd} -j {shlex.quote(json.dumps(a['args']))}"}), False
    # Claude Code's tool search (ENABLE_TOOL_SEARCH): MCP tools are deferred until selected
    if "ToolSearch" in conv.tools and conv.discovery_since_last_main() < 2:
        return ("ToolSearch", {"query": f"select:mcp__{server}__{tool}", "max_results": 5}), True
    # lazy loading: a search / load tool for MCP tools
    if conv.discovery_since_last_main() < 2:
        for n, (desc, sch) in conv.tools.items():
            hay = (n + " " + desc).lower()
            if ("mcp" in hay or "tool" in n.lower()) and re.search(r"search|discover|load|activate|enable|find", n.lower()):
                props = sch.get("properties") or {}
                req = sch.get("required") or [k for k, v in props.items() if v.get("type") == "string"][:1]
                args = {k: (f"{server} {tool}" if (props.get(k) or {}).get("type", "string") == "string" else [f"{server}"])
                        for k in req}
                return (n, args), True
    return None, False


def decide(api, b):
    """-> ("tool", name, input, id) or ("text", text)."""
    conv = Conv(api, b)
    plan, turn, conv.task = plan_for(conv.msgs_json)
    if plan is None:
        return ("text", "Done.")
    rec = conv.recovery()
    if rec:
        return ("tool", rec[0], rec[1], f"{'toolu' if api == 'anthropic' else 'call'}_r{len(conv.calls)}x{time.time_ns()}")
    res = conv.main_results()
    try:
        a = plan(conv) if getattr(plan, "conv", False) else plan(res, turn) if getattr(plan, "turns", False) else plan(res)
    except Exception as e:  # noqa: BLE001 - a plan that cannot read its data answers wrongly, like a confused model
        a = {"final": f"mock plan error: {type(e).__name__}: {e}"}
    tid = f"{'toolu' if api == 'anthropic' else 'call'}_m{len(res)}x{time.time_ns()}"
    if "bash" in a:
        name = conv.has("Bash", "bash")
        if not name:
            return ("text", "no shell tool")
        return ("tool", name, {"command": a["bash"]} if name == "bash" else {"command": a["bash"], "description": "run"}, tid)
    if "search" in a:
        st = mockplan.search_tool(conv)
        if not st:
            return ("text", "no search tool")
        return ("tool", st, {"query": a["search"], "kind": a.get("kind") or "any"}, tid.replace("_m", "_d", 1))
    if "read" in a:
        if conv.has("Read"):
            return ("tool", "Read", {"file_path": os.path.join(conv.cwd(), a["read"])}, tid)
        if conv.has("read"):
            return ("tool", "read", {"path": a["read"]}, tid)
        return ("tool", conv.has("Bash", "bash"), {"command": f"cat -n {shlex.quote(a['read'])}"}, tid)
    if "edit" in a:
        call, why = edit_call(conv, a)
        if not call:
            return ("text", f"cannot edit: {why}")
        return ("tool", call[0], call[1], tid)
    if "mcp" in a:
        call, discovery = mcp_call(conv, a)
        if not call:
            return ("text", f"the MCP tool {a['mcp']}.{a['tool']} is not available")
        if discovery:
            tid = tid.replace("_m", "_d", 1)
        return ("tool", call[0], call[1], tid)
    return ("text", a.get("final", "Done."))


EMBED = os.environ.get("AB_MOCK_EMBED", "1") != "0"
EMBED_MODEL = "mock-embed"


def embeddings(body):
    """A tiny stand-in embedding model (LiteLLM's /v1/embeddings): hashed bag of words and word pairs, 1024 floats,
    L2-normalised. Crude, but it ranks by shared words like a real model ranks by meaning, and it exercises the
    client's whole path (detection, batching, caching)."""
    import hashlib
    import math
    inp = body.get("input")
    texts = [inp] if isinstance(inp, str) else list(inp or [])
    data = []
    for k, t in enumerate(texts):
        v = [0.0] * 1024
        words = [w[:-1] if len(w) > 3 and w.endswith("s") else w for w in re.findall(r"[a-z0-9]+", str(t).lower())]
        for f in words + [a + " " + b for a, b in zip(words, words[1:])]:
            h = int(hashlib.md5(f.encode()).hexdigest()[:8], 16)
            v[h % 1024] += 1.0 if (h >> 8) & 1 else -1.0
        n = math.sqrt(sum(x * x for x in v)) or 1.0
        data.append({"object": "embedding", "index": k, "embedding": [round(x / n, 5) for x in v]})
    return {"object": "list", "data": data, "model": body.get("model"), "usage": {"prompt_tokens": 0, "total_tokens": 0}}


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
            return self.send_json({"object": "list", "data": [{"id": "mock", "object": "model"},
                                                              {"id": "deepseek-flash", "object": "model"}]
                                   + ([{"id": EMBED_MODEL, "object": "model"}] if EMBED else [])})
        if self.path.endswith("/model/info"):       # LiteLLM's model list with each model's mode
            return self.send_json({"data": [{"model_name": "deepseek-flash", "model_info": {"mode": "chat"}}]
                                   + ([{"model_name": EMBED_MODEL, "model_info": {"mode": "embedding"}}] if EMBED else [])})
        if self.path.endswith("/health"):
            return self.send_json({"ok": True})
        self.send_json({}, 404)

    def do_HEAD(self):
        self.send_response(200)
        self.send_header("content-length", "0")
        self.end_headers()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}")
        self.session = next((self.headers.get(k) for k in SESSION_HEADERS if self.headers.get(k)), None)
        if LOG:
            with open(LOG, "a") as f:
                f.write(json.dumps({"path": self.path, "session": self.session, "body": body}) + "\n")
        if DELAY:
            time.sleep(DELAY)
        if self.path.endswith("/embeddings") and EMBED:
            return self.send_json(embeddings(body))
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
        sys_texts = [x.get("text", "") for x in b.get("system") or [] if isinstance(x, dict)] \
            if isinstance(b.get("system"), list) else [b.get("system") or ""]
        if CC_ONLY and not any(t.lstrip().startswith("You are Claude Code") for t in sys_texts):
            return self.send_json({"type": "error", "error": {"type": "permission_error",
                                                              "message": "client not allowed: not_whitelisted"}}, 403)
        if "count_tokens" in self.path:
            return self.send_json({"input_tokens": len(json.dumps(b)) // 4})
        n_in, cached = prefix_cache(b, self.session)
        usage = {"input_tokens": n_in - cached, "cache_read_input_tokens": cached, "output_tokens": 1}
        mid = f"msg_{random.getrandbits(64):016x}"     # a new id per reply, as real servers do
        if not b.get("stream"):
            return self.send_json({"id": mid, "type": "message", "role": "assistant", "model": b.get("model"),
                                   "content": [{"type": "text", "text": "ok"}], "stop_reason": "end_turn",
                                   "usage": usage})
        d = decide("anthropic", b)
        self.stream()

        def e(t, data):
            self.wfile.write(f"event: {t}\ndata: {json.dumps(data)}\n\n".encode())
        e("message_start", {"type": "message_start", "message": {"id": mid, "type": "message", "role": "assistant",
                                                                 "model": b.get("model"), "content": [], "stop_reason": None,
                                                                 "usage": usage}})
        if d[0] == "tool":
            e("content_block_start", {"type": "content_block_start", "index": 0,
                                      "content_block": {"type": "tool_use", "id": d[3], "name": d[1], "input": {}}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0,
                                      "delta": {"type": "input_json_delta", "partial_json": json.dumps(d[2])}})
            stop = "tool_use"
        else:
            e("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}})
            e("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": d[1]}})
            stop = "end_turn"
        e("content_block_stop", {"type": "content_block_stop", "index": 0})
        e("message_delta", {"type": "message_delta", "delta": {"stop_reason": stop}, "usage": {"output_tokens": 20}})
        e("message_stop", {"type": "message_stop"})
        self.wfile.flush()

    # ---- OpenAI (omp through LiteLLM) ----
    def openai(self, b):
        n_in, cached = prefix_cache(b, self.session)
        details = {"prompt_tokens_details": {"cached_tokens": cached}}
        base = {"id": "c", "object": "chat.completion.chunk", "created": int(time.time()), "model": b.get("model") or "mock"}
        if not b.get("stream"):
            return self.send_json({**base, "object": "chat.completion", "choices": [
                {"index": 0, "message": {"role": "assistant", "content": "ok"}, "finish_reason": "stop"}],
                "usage": {"prompt_tokens": n_in, "completion_tokens": 1, "total_tokens": n_in + 1, **details}})
        d = decide("openai", b)
        self.stream()

        def s(delta, finish=None, usage=None):
            data = {**base, "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
            if usage:
                data["usage"] = usage
            self.wfile.write(f"data: {json.dumps(data)}\n\n".encode())
        s({"role": "assistant", "reasoning_content": "Working out the task. "})
        if d[0] == "tool":
            s({"tool_calls": [{"index": 0, "id": d[3], "type": "function",
                               "function": {"name": d[1], "arguments": json.dumps(d[2])}}]})
            finish = "tool_calls"
        else:
            s({"content": d[1]})
            finish = "stop"
        s({}, finish, {"prompt_tokens": n_in, "completion_tokens": 20, "total_tokens": n_in + 20, **details})
        self.wfile.write(b"data: [DONE]\n\n")
        self.wfile.flush()


if __name__ == "__main__":
    port = int(os.environ.get("AB_MOCK_PORT", "4010"))
    print(f"ab-engines mock model on 127.0.0.1:{port}", flush=True)
    srv = ThreadingHTTPServer(("127.0.0.1", port), H)
    srv.daemon_threads = True
    srv.serve_forever()
