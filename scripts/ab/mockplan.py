"""What the scripted mock model (scripts/ab-engines-mock.py) does for a task, step by step, written next to the tasks.

A plan is plan(res) -> action, where res holds the text of every tool result the mock got back for its earlier
steps, in order, exactly as the model server received it (after the engine, its hooks, rtk, Headroom ...). The plan
reads the facts it needs out of that text only - never out of storage_data - so a request that lost data gives a
wrong answer and the task's check fails. Actions (engine neutral; the mock turns them into the engine's tool calls):

  {"bash": cmd}                                       the shell tool
  {"read": path}                                      the read tool
  {"edit": path, "line": text, "old": a, "new": b}    change the line that holds `line` (as shown by the latest read
                                                      of path): a -> b; in the format the edit tool asks for
  {"mcp": "server", "tool": name, "args": {...}}      an MCP tool (found by name in the request's tool list)
  {"final": text}                                     the last answer, no tool
Python 3.9 standard library.
"""
import json
import re
import shlex

DONE = {"final": "Done."}


def bash(cmd):
    return {"bash": cmd}


def answer(text, path="answer.txt"):
    return {"bash": f"printf '%s\\n' {shlex.quote(text)} > {path}"}


def mcp(server, tool, **args):
    return {"mcp": server, "tool": tool, "args": args}


def blocked(text):
    """Did a hook / permission rule refuse the command (instead of running it)?"""
    return bool(re.search(r"BLOCKED|[Bb]locked by|denied|not allowed|refused", text or ""))


# ---- reading facts out of tool results --------------------------------------------------------------------------
def records(text):
    """Every JSON object found in a tool result, at any depth, as dicts: from JSON as such, from Headroom's
    `[N]{col:type,...}` tables (SmartCrusher), and from JSON embedded in other text. What a model reads, not more:
    rows that are not in the text are not found."""
    out = []
    text = text or ""
    lines = text.split("\n")
    if sum(bool(re.match(r"^\s*\d+(\t|:|\|)", l)) for l in lines) > len(lines) / 2:    # a read tool's line numbers
        text = "\n".join(re.sub(r"^\s*\d+(\t|:|\|)", "", l) for l in lines)
    for v in _values(text):
        _walk(v, out)
    return out


def _walk(v, out):
    if isinstance(v, dict):
        out.append(v)
        for x in v.values():
            _walk(x, out)
    elif isinstance(v, list):
        for x in v:
            _walk(x, out)
    elif isinstance(v, str) and v[:1] in "[{" and len(v) > 2:
        for x in _values(v):
            _walk(x, out)


def _values(text):
    t = text.strip()
    try:
        return [json.loads(t)]
    except ValueError:
        pass
    vals = []
    if _TABLE.search(t):
        vals += _tables(t)
    dec = json.JSONDecoder()
    i = 0
    while True:
        m = re.compile(r"[\[{]").search(t, i)
        if not m:
            break
        try:
            v, end = dec.raw_decode(t, m.start())
            vals.append(v)
            i = end
        except ValueError:
            i = m.start() + 1
    return vals


_TABLE = re.compile(r"(?m)^\s*\[(\d+)\]\{([^}\n]*)\}([^\n]*)$")


def _cells(line):
    cells, i, n = [], 0, len(line)
    while i <= n:
        if i < n and line[i] == '"':
            j, buf = i + 1, []
            while j < n:
                if line[j] == '"' and j + 1 < n and line[j + 1] == '"':
                    buf.append('"')
                    j += 2
                elif line[j] == '"':
                    break
                else:
                    buf.append(line[j])
                    j += 1
            cells.append((True, "".join(buf)))
            i = j + 2
        else:
            j = line.find(",", i)
            j = n if j < 0 else j
            cells.append((False, line[i:j]))
            i = j + 1
    return cells


def _cell(quoted, s, typ):
    if quoted:
        if typ.startswith("json"):
            try:
                return json.loads(s)
            except ValueError:
                return s
        return s
    if s == "null":
        return None
    for conv in (int, float):
        try:
            return conv(s)
        except ValueError:
            pass
    if s in ("true", "false"):
        return s == "true"
    if s[:1] in "[{":
        try:
            return json.loads(s)
        except ValueError:
            pass
    return s


def _tables(text):
    """Headroom SmartCrusher tables: header [N]{a:int,b.c:string?} [__dict:K], K legend lines @col=[...], N CSV rows."""
    out = []
    lines = text.split("\n")
    k = 0
    while k < len(lines):
        m = _TABLE.match(lines[k])
        if not m:
            k += 1
            continue
        cols = [c.rpartition(":") if ":" in c else (c, "", "string") for c in m.group(2).split(",")] if m.group(2) else []
        cols = [(c[0], c[2]) for c in cols]
        nd = re.search(r"__dict:(\d+)", m.group(3))
        k += 1
        legends = {}
        for _ in range(int(nd.group(1)) if nd else 0):
            name, _, payload = lines[k].strip().partition("=")
            try:
                legends[name.lstrip("@")] = json.loads(payload)
            except ValueError:
                pass
            k += 1
        rows = []
        for _ in range(int(m.group(1))):
            if k >= len(lines) or _TABLE.match(lines[k]):
                break
            row = {}
            for (name, typ), (q, s) in zip(cols, _cells(lines[k].strip())):
                if s == "" and not q:
                    continue
                v = _cell(q, s, typ)
                if name in legends and not q and isinstance(v, int) and 0 <= v < len(legends[name]):
                    v = legends[name][v]
                d = row
                parts = name.split(".")
                for p in parts[:-1]:
                    d = d.setdefault(p, {})
                d[parts[-1]] = v
            rows.append(row)
            k += 1
        out.append(rows)
    return out


def find(text, **want):
    """The records of a tool result that have every key=value of want (dotted keys reach into nested objects)."""
    def get(r, key):
        for p in key.split("."):
            if not isinstance(r, dict) or p not in r:
                return None
            r = r[p]
        return r
    return [r for r in records(text) if all(str(get(r, k.replace("__", "."))) == str(v) for k, v in want.items())]


def file_lines(read_result):
    """The lines of a file as a read tool showed them, prefixes taken off: Claude's `   12\\t`, omp's `12:` /
    `12|`, hashline headers `[path#TAG]` dropped. Returns [(line_number or None, text)]."""
    out = []
    for raw in (read_result or "").split("\n"):
        if re.match(r"^\[[^\]\n]+#[0-9A-F]{4}\]\s*$", raw):
            continue
        m = re.match(r"^\s*(\d+)(?:\t|:|\|| \|)(.*)$", raw)
        out.append((int(m.group(1)), m.group(2)) if m else (None, raw))
    return out


# ---- finding what is not listed in full (a catalog search tool, e.g. paas-smart-picker's) --------------------------
_STOP = set("a an and are as at be by can do does for from has have how i in into is it its of on or our please "
            "that the their them then there these this to use using via was we what when where which who why will "
            "with you your write only answer txt file number right now team".split())


def task_words(text, n=14):
    """The words of a task a careful model would search with: no stop words, no file names, each once."""
    out = []
    for w in re.findall(r"[A-Za-z][A-Za-z0-9_-]+", re.sub(r"\S+\.(txt|md|csv|json)\b", " ", text or "")):
        w = w.lower()
        if w not in _STOP and w not in out and len(w) > 2:
            out.append(w)
    return " ".join(out[:n])


def search_tool(conv):
    """The request's catalog search tool: a tool whose arguments are a query and a kind (tool / skill / doc)."""
    for n, (desc, sch) in conv.tools.items():
        props = (sch or {}).get("properties") or {}
        if "query" in props and "kind" in props:
            return n
    return None


def lookup(conv, kind, name, rx):
    """One fact (group 1 of regex rx) from a skill (kind "skill", name = skill name) or a doc (kind "doc", name = file
    name), using only the request: -> the fact, or the next action. What a careful model does: a fact the prompt or an
    earlier result shows is used; a skill listed in full is read (skill://name); a search result that names the item
    is followed; otherwise the catalog search tool is asked with words of the task (kind "any" searches everything);
    then a skill whose name the prompt shows (a group line) is read; a doc is searched once more by its title."""
    r = re.compile(rx)
    for t in [conv.system] + [conv.results.get(i, "") for i, _, _ in conv.calls]:
        m = r.search(t or "")
        if m:
            return m.group(1)
    reads = {str(inp.get("path") or inp.get("file_path") or "") for _, n, inp in conv.calls if n in ("read", "Read")}
    st = search_tool(conv)
    searches = [i for i, n, _ in conv.calls if st and n == st]
    is_skill = not name.endswith(".md")
    if is_skill and re.search(rf"(?m)^- {re.escape(name)}: ", conv.system) and f"skill://{name}" not in reads:
        return {"read": f"skill://{name}"}
    for i in searches:
        res = conv.results.get(i, "")
        if is_skill and re.search(rf"skill {re.escape(name)} ", res) and f"skill://{name}" not in reads:
            return {"read": f"skill://{name}"}
        m = None if is_skill else re.search(r"(/\S*/" + re.escape(name) + r")\b", res)
        if m and m.group(1) not in reads:
            return {"read": m.group(1)}
    if st and not searches:
        return {"search": task_words(conv.task), "kind": kind}
    if is_skill and re.search(rf"\b{re.escape(name)}\b", conv.system) and f"skill://{name}" not in reads:
        return {"read": f"skill://{name}"}
    title = name.rsplit(".", 1)[0].replace("-", " ")
    if st and len(searches) < 2 and not is_skill and all(w in conv.system.lower() for w in title.split()):
        return {"search": title + " " + task_words(conv.task, 6), "kind": kind}
    return {"final": f"could not find the {kind} {name}"}
