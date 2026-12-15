#!/usr/bin/env python3
"""Chats tab backend (Python stdlib, 3.9+): search over the person's own Claude Code chats and chat sharing.

  python3 -I chats.py <command>      JSON request on stdin, JSON answer on stdout (exit 0), {"error", "code"} on failure

Search: ~/.claude/projects/<folder>/<session>.jsonl indexed incrementally (by size and mtime; appended bytes only when a
file grew) into SQLite FTS5 at ~/.cache/paas-chats/index.sqlite. Without FTS5 (an sqlite built without it) search
falls back to a streaming scan of the files.
Sharing: a sanitized copy of a chat is written to the drop folder (PAAS_SHARED_CHATS, default /opt/paas/shared-chats,
root:paas-users 3730: people can create files there but not list it; sticky: nobody deletes another's) as <id>.json,
<id> a random 128-bit hex name that is the link's secret. The viewer reads it through their own tab server.
"""
import fcntl, json, os, pwd, re, secrets, sqlite3, stat, sys, time, uuid
from datetime import datetime, timezone

HOME = os.path.expanduser("~")
PROJECTS = os.path.join(os.environ.get("CLAUDE_CONFIG_DIR") or os.path.join(HOME, ".claude"), "projects")
CACHE = os.path.join(HOME, ".cache", "paas-chats")
DB_PATH = os.path.join(CACHE, "index.sqlite")
REGISTRY = os.path.join(CACHE, "shares.json")
SHARE_DIR = os.environ.get("PAAS_SHARED_CHATS") or "/opt/paas/shared-chats"
APP_DB = os.environ.get("DATABASE_PATH") or os.path.join(HOME, ".cloudcli", "auth.db")
CHATS_DIR = os.path.join(HOME, "chats")            # where "Copy to my chats" puts a copy (the plain-chats folder)

INDEX_TOOL_CAP = 2000          # tool calls and outputs longer than this are not indexed
SHARE_IN_CAP = 2000            # a tool call's input in a share is cut here
SHARE_OUT_CAP = 4000           # a tool output longer than this is left out of a share
SHARE_MAX = 8 * 1024 * 1024    # a share file is at most this big
ID_RE = re.compile(r"^[0-9a-f]{32}$")
SID_RE = re.compile(r"^[0-9A-Za-z][0-9A-Za-z_-]{0,127}$")
UNTITLED = "Untitled Claude Session"
MARK_A, MARK_B = "\x02", "\x03"   # highlight markers in snippets (the page escapes, then turns them into <mark>)


class Fail(Exception):
    def __init__(self, msg, code=400):
        super().__init__(msg)
        self.code = code


# ---------------------------------------------------------------- reading chat files

def ts_ms(v):
    """ISO time (as Claude Code writes it) -> epoch ms, or 0."""
    if not isinstance(v, str) or not v:
        return 0
    try:
        return int(datetime.fromisoformat(v.replace("Z", "+00:00")).timestamp() * 1000)
    except ValueError:
        return 0


def iso(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


REMINDER_RE = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)


def block_text(c):
    """tool_result content (string or blocks) -> text"""
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text")
    return ""


def compact(v):
    try:
        return json.dumps(v, ensure_ascii=False, separators=(",", ":")) if not isinstance(v, str) else v
    except (TypeError, ValueError):
        return ""


def rows_of(d):
    """one parsed jsonl object -> [(role, text)] worth indexing (user / assistant text, short tool calls and outputs)"""
    t = d.get("type")
    if t not in ("user", "assistant") or d.get("isMeta") or d.get("isSidechain") or d.get("isCompactSummary"):
        return []
    c = (d.get("message") or {}).get("content")
    out = []
    if isinstance(c, str):
        s = REMINDER_RE.sub("", c).strip()
        if s:
            out.append((t, s))
        return out
    if not isinstance(c, list):
        return out
    for b in c:
        if not isinstance(b, dict):
            continue
        bt = b.get("type")
        if bt == "text":
            s = REMINDER_RE.sub("", b.get("text") or "").strip()
            if s:
                out.append((t, s))
        elif bt == "tool_use":
            s = "%s %s" % (b.get("name", ""), compact(b.get("input")))
            if len(s) <= INDEX_TOOL_CAP:
                out.append(("tool", s))
        elif bt == "tool_result":
            s = block_text(b.get("content")).strip()
            if s and len(s) <= INDEX_TOOL_CAP:
                out.append(("tool", s))
    return out


def first_prompt(d):
    """CloudCLI's title fallback: the first real user line, 60 characters"""
    c = (d.get("message") or {}).get("content")
    text = c if isinstance(c, str) else next((p.get("text") for p in c if isinstance(p, dict) and isinstance(p.get("text"), str)), "") if isinstance(c, list) else ""
    clean = re.sub(r"\s+", " ", text or "").strip()
    if not clean or clean.startswith("<"):
        return None
    return clean[:59].rstrip() + "…" if len(clean) > 60 else clean


def title_of(f):
    """the same title the Chat sidebar shows: the app's own name for it (renamed there), else custom-title (/rename)
    over ai-title over last-prompt over the first message (claude-session-synchronizer.provider.js)"""
    for k in ("app_title", "custom_title", "ai_title", "last_prompt", "first_prompt", "summary"):
        v = f.get(k)
        if v and v.strip() and v != UNTITLED:
            return re.sub(r"\s+", " ", v).strip()[:200]
    return UNTITLED


def session_files():
    """{path: (size, mtime_ns, ino)} for every top-level chat file"""
    out = {}
    try:
        dirs = os.listdir(PROJECTS)
    except OSError:
        return out
    for d in dirs:
        pd = os.path.join(PROJECTS, d)
        try:
            names = os.listdir(pd)
        except OSError:
            continue
        for n in names:
            if not n.endswith(".jsonl"):
                continue
            p = os.path.join(pd, n)
            try:
                st = os.stat(p)
            except OSError:
                continue
            if os.path.isfile(p):
                out[p] = (st.st_size, st.st_mtime_ns, st.st_ino)
    return out


def app_titles():
    """names the web UI keeps in its own database (a rename there), by Claude session id; {} when unreadable"""
    try:
        con = sqlite3.connect("file:%s?mode=ro" % APP_DB, uri=True, timeout=1)
        try:
            rows = con.execute("SELECT COALESCE(provider_session_id, session_id), custom_name FROM sessions WHERE custom_name IS NOT NULL").fetchall()
        finally:
            con.close()
        return {r[0]: r[1] for r in rows if r[1] and r[1] != UNTITLED}
    except sqlite3.Error:
        return {}


def app_sessions():
    """the chats the Chat sidebar lists (the web UI's own database, not archived), newest first; [] when unreadable.
    The sidebar reads this list, the index reads the chat files: a chat the index has not reached yet (first index
    of a big history) or whose file is gone still shows here, so the two lists never disagree."""
    try:
        con = sqlite3.connect("file:%s?mode=ro" % APP_DB, uri=True, timeout=1)
        try:
            rows = con.execute("SELECT COALESCE(provider_session_id, session_id), custom_name, project_path, created_at, updated_at "
                               "FROM sessions WHERE COALESCE(isArchived, 0) = 0").fetchall()
        finally:
            con.close()
    except sqlite3.Error:
        return []
    out = []
    for sid, name, folder, created, updated in rows:
        if not sid:
            continue
        last = ts_ms(updated) or ts_ms(created)
        out.append({"id": sid, "title": name if name and name != UNTITLED else UNTITLED, "folder": folder or "", "project": "",
                    "first": ts_ms(created), "last": last, "messages": 0, "size": 0, "unindexed": True})
    return out


# ---------------------------------------------------------------- the index

def has_fts5():
    try:
        c = sqlite3.connect(":memory:")
        c.execute("CREATE VIRTUAL TABLE t USING fts5(a)")
        c.close()
        return True
    except sqlite3.Error:
        return False


FTS5 = has_fts5() and os.environ.get("PAAS_CHATS_NO_FTS") != "1"
SCHEMA = 3


def db():
    os.makedirs(CACHE, mode=0o700, exist_ok=True)
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("PRAGMA synchronous=NORMAL")
    v = con.execute("PRAGMA user_version").fetchone()[0]
    if v != SCHEMA or (FTS5 and not con.execute("SELECT 1 FROM sqlite_master WHERE name='msg'").fetchone()):
        for t in ("msg", "rows", "files"):
            con.execute("DROP TABLE IF EXISTS %s" % t)
        con.execute("""CREATE TABLE files(id INTEGER PRIMARY KEY, path TEXT UNIQUE, sid TEXT, project TEXT, cwd TEXT,
            size INTEGER, mtime INTEGER, ino INTEGER, offset INTEGER, first_ts INTEGER, last_ts INTEGER, msgs INTEGER,
            custom_title TEXT, ai_title TEXT, last_prompt TEXT, first_prompt TEXT, summary TEXT, version TEXT)""")
        con.execute("CREATE INDEX files_sid ON files(sid)")
        con.execute("CREATE TABLE rows(id INTEGER PRIMARY KEY, file_id INTEGER, ts INTEGER, role TEXT)")
        con.execute("CREATE INDEX rows_file ON rows(file_id)")
        if FTS5:
            con.execute("CREATE VIRTUAL TABLE msg USING fts5(text, tokenize='unicode61 remove_diacritics 2')")
        con.execute("PRAGMA user_version=%d" % SCHEMA)
        con.commit()
    return con


def index_file(con, path, size, mtime, ino, old):
    """read the new part of one file (all of it when it shrank or was replaced) into the index"""
    if old and (size < old["offset"] or ino != old["ino"]):
        drop_file(con, old["id"])
        old = None
    if old:
        fid, start = old["id"], old["offset"]
        meta = {k: old[k] for k in old.keys()}
    else:
        fid, start = None, 0
        meta = {"sid": os.path.basename(path)[:-6], "project": os.path.basename(os.path.dirname(path)), "cwd": None,
                "first_ts": 0, "last_ts": 0, "msgs": 0, "custom_title": None, "ai_title": None, "last_prompt": None,
                "first_prompt": None, "summary": None, "version": None}
    rows = []
    with open(path, "rb") as fh:
        fh.seek(start)
        data = fh.read(max(0, size - start))
    end = data.rfind(b"\n") + 1                        # a line still being written is read next time
    pos = start + end
    for raw in data[:end].split(b"\n"):
        if not raw.strip():
            continue
        try:
            d = json.loads(raw)
        except ValueError:
            continue
        if not isinstance(d, dict):
            continue
        t = d.get("type")
        if t == "custom-title" and d.get("customTitle"):
            meta["custom_title"] = d["customTitle"]
        elif t == "ai-title" and d.get("aiTitle"):
            meta["ai_title"] = d["aiTitle"]
        elif t == "last-prompt" and d.get("lastPrompt"):
            meta["last_prompt"] = d["lastPrompt"]
        elif t == "summary" and d.get("summary"):
            meta["summary"] = d["summary"]
        if t not in ("user", "assistant"):
            continue
        if not meta["cwd"] and isinstance(d.get("cwd"), str):
            meta["cwd"] = d["cwd"]
        if not meta["version"] and isinstance(d.get("version"), str):
            meta["version"] = d["version"]
        ms = ts_ms(d.get("timestamp"))
        if ms:
            meta["first_ts"] = meta["first_ts"] or ms
            meta["last_ts"] = max(meta["last_ts"] or 0, ms)
        if t == "user" and not meta["first_prompt"] and not d.get("isMeta"):
            meta["first_prompt"] = first_prompt(d)
        r = rows_of(d)
        if any(x[0] == t for x in r):                   # a prompt, or a line of the answer's text
            meta["msgs"] = (meta["msgs"] or 0) + 1
        for role, text in r:
            rows.append((ms or meta["last_ts"] or 0, role, text))
    cols = ("sid", "project", "cwd", "first_ts", "last_ts", "msgs", "custom_title", "ai_title", "last_prompt", "first_prompt", "summary", "version")
    if fid is None:
        cur = con.execute("INSERT INTO files(path,size,mtime,ino,offset,%s) VALUES(?,?,?,?,?,%s)" % (",".join(cols), ",".join("?" * len(cols))),
                          [path, size, mtime, ino, pos] + [meta[c] for c in cols])
        fid = cur.lastrowid
    else:
        con.execute("UPDATE files SET size=?,mtime=?,ino=?,offset=?,%s WHERE id=?" % ",".join("%s=?" % c for c in cols),
                    [size, mtime, ino, pos] + [meta[c] for c in cols] + [fid])
    if FTS5:
        for ms, role, text in rows:
            rid = con.execute("INSERT INTO rows(file_id,ts,role) VALUES(?,?,?)", (fid, ms, role)).lastrowid
            con.execute("INSERT INTO msg(rowid,text) VALUES(?,?)", (rid, text))
    return len(rows), len(data)


def drop_file(con, fid):
    if FTS5:
        con.execute("DELETE FROM msg WHERE rowid IN (SELECT id FROM rows WHERE file_id=?)", (fid,))
    con.execute("DELETE FROM rows WHERE file_id=?", (fid,))
    con.execute("DELETE FROM files WHERE id=?", (fid,))


def cmd_update(req):
    """bring the index up to date; one writer at a time (a second caller returns busy at once)"""
    os.makedirs(CACHE, mode=0o700, exist_ok=True)
    lock = open(os.path.join(CACHE, "update.lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | (0 if req.get("wait") else fcntl.LOCK_NB))
    except OSError:
        return {"busy": True}
    t0 = time.time()
    con = db()
    disk = session_files()
    known = {r["path"]: r for r in con.execute("SELECT * FROM files")}
    gone = [r["id"] for p, r in known.items() if p not in disk]
    for fid in gone:
        drop_file(con, fid)
    todo = [(p, s) for p, s in disk.items() if p not in known or (known[p]["size"], known[p]["mtime"]) != (s[0], s[1])]
    todo.sort(key=lambda x: -x[1][1])                  # newest first: what people look for is searchable soonest
    n_rows = n_bytes = 0
    last_commit = time.time()
    for p, (size, mtime, ino) in todo:
        try:
            r, b = index_file(con, p, size, mtime, ino, known.get(p))
        except OSError:
            continue
        n_rows += r
        n_bytes += b
        if time.time() - last_commit > 1.0:            # readers see progress while a first index is built
            con.commit()
            last_commit = time.time()
    con.commit()
    if todo and len(todo) > 200 and FTS5:
        con.execute("INSERT INTO msg(msg) VALUES('optimize')")
        con.commit()
    con.close()
    return {"files": len(disk), "changed": len(todo), "removed": len(gone), "rows": n_rows, "bytes": n_bytes,
            "seconds": round(time.time() - t0, 3), "fts": FTS5}


def cmd_status(req):
    con = db()
    n = con.execute("SELECT COUNT(*) FROM files").fetchone()[0]
    con.close()
    disk = session_files()
    return {"fts": FTS5, "indexed": n, "files": len(disk), "sqlite": sqlite3.sqlite_version, "shareDir": share_dir_state()}


def chat_json(f, titles):
    d = dict(f)
    d["app_title"] = titles.get(f["sid"])
    return {"id": f["sid"], "title": title_of(d), "folder": f["cwd"] or "", "project": f["project"],
            "first": f["first_ts"], "last": f["last_ts"] or (f["mtime"] // 1000000), "messages": f["msgs"], "size": f["size"]}


def filters(req, alias="f"):
    """folder and date filters -> (sql, args) on the files table"""
    sql, args = [], []
    if req.get("folder"):
        sql.append("%s.cwd = ?" % alias)
        args.append(req["folder"])
    return sql, args


def date_range(req):
    lo = int(req.get("from") or 0)
    hi = int(req.get("to") or 0) or 1 << 62
    return lo, hi


def cmd_chats(req):
    """the person's chats, newest first (optionally one folder / date range / title filter)"""
    con = db()
    titles = app_titles()
    sql, args = filters(req)
    lo, hi = date_range(req)
    sql.append("f.last_ts BETWEEN ? AND ?")
    args += [lo, hi]
    rows = con.execute("SELECT * FROM files f WHERE %s ORDER BY f.last_ts DESC" % " AND ".join(sql), args).fetchall()
    con.close()
    out = [chat_json(r, titles) for r in rows if r["msgs"]]
    have = {r["sid"] for r in con_sids()}
    for c in app_sessions():                       # chats the sidebar lists that the index does not hold (yet)
        if c["id"] in have or (req.get("folder") and c["folder"] != req["folder"]) or not lo <= c["last"] <= hi:
            continue
        out.append(c)
    out.sort(key=lambda c: -(c["last"] or 0))
    q = (req.get("title") or "").strip().lower()
    if q:
        out = [c for c in out if q in c["title"].lower()]
    off, lim = int(req.get("offset") or 0), min(int(req.get("limit") or 100), 500)
    return {"chats": out[off:off + lim], "total": len(out)}


def con_sids():
    """every chat id the index knows (with or without messages)"""
    con = db()
    try:
        return con.execute("SELECT sid FROM files").fetchall()
    finally:
        con.close()


def cmd_folders(req):
    con = db()
    rows = con.execute("SELECT cwd, COUNT(*) n, MAX(last_ts) last FROM files WHERE cwd IS NOT NULL AND msgs > 0 GROUP BY cwd ORDER BY last DESC").fetchall()
    con.close()
    out = {r["cwd"]: {"folder": r["cwd"], "chats": r["n"], "last": r["last"]} for r in rows}
    have = {r["sid"] for r in con_sids()}
    for c in app_sessions():
        if c["id"] in have or not c["folder"]:
            continue
        f = out.setdefault(c["folder"], {"folder": c["folder"], "chats": 0, "last": 0})
        f["chats"] += 1
        f["last"] = max(f["last"] or 0, c["last"] or 0)
    return {"folders": sorted(out.values(), key=lambda f: -(f["last"] or 0))}


def fts_query(q):
    """people's words -> a safe FTS5 query: "quoted phrases" stay phrases, other words match as prefixes, all required"""
    parts = []
    for m in re.finditer(r'"([^"]+)"|(\S+)', q):
        if m.group(1):
            words = re.findall(r"\w+", m.group(1))
            if words:
                parts.append('"%s"' % " ".join(words))
        else:
            for w in re.findall(r"\w+", m.group(2)):
                parts.append('"%s"*' % w)
    return " ".join(parts[:20])


def cmd_search(req):
    q = (req.get("q") or "").strip()
    if not q:
        return {"results": [], "mode": "fts" if FTS5 else "scan"}
    if not FTS5:
        return search_scan(req, q)
    fq = fts_query(q)
    if not fq:
        return {"results": [], "mode": "fts"}
    t0 = time.time()
    con = db()
    sql, args = filters(req)
    lo, hi = date_range(req)
    sql += ["r.ts BETWEEN ? AND ?"]
    args += [lo, hi]
    if not req.get("tools"):
        sql.append("r.role != 'tool'")
    rows = con.execute(
        "SELECT r.file_id, r.ts, r.role, snippet(msg, 0, ?, ?, '…', 18) snip, bm25(msg) score FROM msg "
        "JOIN rows r ON r.id = msg.rowid JOIN files f ON f.id = r.file_id "
        "WHERE msg MATCH ? AND %s ORDER BY score LIMIT 2000" % " AND ".join(sql),
        [MARK_A, MARK_B, fq] + args).fetchall()
    by = {}
    for r in rows:
        e = by.get(r["file_id"])
        if e is None:
            by[r["file_id"]] = {"fid": r["file_id"], "hits": 1, "score": r["score"], "snippets": [(r["snip"], r["role"], r["ts"])]}
        else:
            e["hits"] += 1
            e["score"] += r["score"] * 0.1            # more hits in a chat rank it a little higher
            if len(e["snippets"]) < 3:
                e["snippets"].append((r["snip"], r["role"], r["ts"]))
    best = sorted(by.values(), key=lambda e: e["score"])[: int(req.get("limit") or 50)]
    titles = app_titles()
    out = []
    for e in best:
        f = con.execute("SELECT * FROM files WHERE id=?", (e["fid"],)).fetchone()
        c = chat_json(f, titles)
        c.update(hits=e["hits"], snippets=[{"text": s, "role": ro, "ts": ts} for s, ro, ts in e["snippets"]])
        out.append(c)
    con.close()
    return {"results": out, "mode": "fts", "ms": int((time.time() - t0) * 1000), "query": fq}


def search_scan(req, q):
    """no FTS5: read the files one line at a time; every word must appear in one message (case ignored)"""
    t0 = time.time()
    words = [w.lower() for w in re.findall(r"\w+", q)]
    if not words:
        return {"results": [], "mode": "scan"}
    lo, hi = date_range(req)
    con = db()
    cmd_update({})                                     # file metadata (titles, folders) still lives in sqlite
    titles = app_titles()
    files = con.execute("SELECT * FROM files WHERE msgs > 0 ORDER BY last_ts DESC").fetchall()
    con.close()
    out = []
    lim = int(req.get("limit") or 50)
    for f in files:
        if req.get("folder") and f["cwd"] != req["folder"]:
            continue
        if f["last_ts"] and f["last_ts"] < lo or f["first_ts"] and f["first_ts"] > hi:
            continue
        hits, snips = 0, []
        try:
            fh = open(f["path"], "rb")
        except OSError:
            continue
        with fh:
            for raw in fh:
                low = raw.lower()
                if not all(w.encode() in low for w in words):
                    continue
                try:
                    d = json.loads(raw)
                except ValueError:
                    continue
                ms = ts_ms(d.get("timestamp"))
                if ms and not lo <= ms <= hi:
                    continue
                for role, text in rows_of(d) if isinstance(d, dict) else []:
                    if role == "tool" and not req.get("tools"):
                        continue
                    tl = text.lower()
                    if all(w in tl for w in words):
                        hits += 1
                        if len(snips) < 3:
                            snips.append({"text": scan_snippet(text, words), "role": role, "ts": ms})
        if hits:
            c = chat_json(f, titles)
            c.update(hits=hits, snippets=snips)
            out.append(c)
            if len(out) >= lim:
                break
    return {"results": out, "mode": "scan", "ms": int((time.time() - t0) * 1000)}


def scan_snippet(text, words):
    tl = text.lower()
    i = min((tl.find(w) for w in words if tl.find(w) >= 0), default=0)
    a = max(0, i - 80)
    s = text[a:a + 220]
    for w in sorted(set(words), key=len, reverse=True):
        s = re.sub("(%s)" % re.escape(w), MARK_A + r"\1" + MARK_B, s, flags=re.I)
    return ("…" if a else "") + s + ("…" if a + 220 < len(text) else "")


# ---------------------------------------------------------------- sharing

SECRET_PATHS = re.compile(r"\.claude/\.credentials|\.credentials\.json|\.claude\.json|/etc/paas|api-key|\.git-credentials|"
                          r"\.ssh/|\.netrc|\.aws/credentials|\.pgpass|(^|[/\s'\"])\.env\b|id_rsa\b|id_ed25519\b|/etc/shadow|/run/paas/git-login")
SECRET_TEXT = [
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"\bsk-ant-[A-Za-z0-9_-]{8,}"),
    re.compile(r"\bsk-[A-Za-z0-9]{20,}"),
    re.compile(r"\b(?:ghp|gho|ghs|ghu|github_pat|glpat)[-_][A-Za-z0-9_]{16,}"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}"),
    re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}"),
    re.compile(r"(?i)\bbearer\s+[A-Za-z0-9._~+/=-]{16,}"),
    re.compile(r"(?i)(?<=://)[^/\s:@]+:[^/\s@]+(?=@)"),                    # user:password@ in URLs
]
SECRET_KV = re.compile(r"(?i)\b([A-Za-z0-9_]*(?:password|passwd|secret|token|api[_-]?key|apikey)[A-Za-z0-9_]*)(\"?\s*[:=]\s*[\"']?)([^\s\"',;]{4,})")


def redact(s, stats):
    for rx in SECRET_TEXT:
        s, n = rx.subn("[redacted]", s)
        stats["redacted"] += n
    s, n = SECRET_KV.subn(lambda m: m.group(1) + m.group(2) + "[redacted]" if m.group(3) != "[redacted]" else m.group(0), s)
    stats["redacted"] += n
    return s


def find_session(sid):
    if not SID_RE.match(sid or ""):
        raise Fail("not a chat id")
    try:
        con = db()
        r = con.execute("SELECT path FROM files WHERE sid=?", (sid,)).fetchone()
        con.close()
        if r and os.path.isfile(r["path"]):
            return r["path"]
    except sqlite3.Error:
        pass
    for d in os.listdir(PROJECTS) if os.path.isdir(PROJECTS) else []:
        p = os.path.join(PROJECTS, d, sid + ".jsonl")
        if os.path.isfile(p):
            return p
    raise Fail("chat not found", 404)


def read_meta(path):
    meta = {"custom_title": None, "ai_title": None, "last_prompt": None, "first_prompt": None, "summary": None}
    cwd = model = version = None
    msgs = []                                  # [{role, ts, parts:[{t:'text', text} | {t:'tool', id, name, input, output}]}]
    tools = {}
    with open(path, "rb") as fh:
        for raw in fh:
            try:
                d = json.loads(raw)
            except ValueError:
                continue
            if not isinstance(d, dict):
                continue
            t = d.get("type")
            if t == "custom-title" and d.get("customTitle"):
                meta["custom_title"] = d["customTitle"]
            elif t == "ai-title" and d.get("aiTitle"):
                meta["ai_title"] = d["aiTitle"]
            elif t == "last-prompt" and d.get("lastPrompt"):
                meta["last_prompt"] = d["lastPrompt"]
            elif t == "summary" and d.get("summary"):
                meta["summary"] = d["summary"]
            if t not in ("user", "assistant") or d.get("isMeta") or d.get("isSidechain") or d.get("isCompactSummary"):
                continue
            cwd = cwd or d.get("cwd")
            version = version or d.get("version")
            m = d.get("message") or {}
            if t == "assistant" and m.get("model") and not str(m.get("model")).startswith("<"):
                model = m.get("model")
            if t == "user" and not meta["first_prompt"]:
                meta["first_prompt"] = first_prompt(d)
            ms = ts_ms(d.get("timestamp"))
            c = m.get("content")
            blocks = [{"type": "text", "text": c}] if isinstance(c, str) else c if isinstance(c, list) else []
            parts = []
            for b in blocks:
                if not isinstance(b, dict):
                    continue
                bt = b.get("type")
                if bt == "text":
                    s = REMINDER_RE.sub("", b.get("text") or "").strip()
                    if s:
                        parts.append({"t": "text", "text": s})
                elif bt == "image":
                    parts.append({"t": "text", "text": "[image]"})
                elif bt == "tool_use":
                    p = {"t": "tool", "id": b.get("id"), "name": str(b.get("name") or "tool"), "input": compact(b.get("input")), "output": None}
                    tools[b.get("id")] = p
                    parts.append(p)
                elif bt == "tool_result":
                    p = tools.get(b.get("tool_use_id"))
                    if p is not None:
                        p["output"] = block_text(b.get("content"))
                        p["error"] = bool(b.get("is_error"))
            if not parts:
                continue                       # a line of tool outputs only: they went into their tool calls above
            if msgs and msgs[-1]["role"] == t:
                msgs[-1]["parts"].extend(parts)            # Claude Code writes one line per content block
            else:
                msgs.append({"role": t, "ts": ms, "parts": parts})
    meta["app_title"] = app_titles().get(os.path.basename(path)[:-6])
    return {"title": title_of(meta), "cwd": cwd, "model": model, "version": version, "messages": msgs}


def sanitize(chat, include_tools, exclude=()):
    """the shareable form: text with secrets redacted; tool steps only when asked, inputs cut, long outputs and steps
    that touch private files (~/.claude credentials, keys, .env, /etc/paas) left out"""
    stats = {"redacted": 0, "toolsDropped": 0, "outputsDropped": 0, "private": 0, "messagesExcluded": 0}
    out = []
    ex = set(int(x) for x in exclude or ())
    for i, m in enumerate(chat["messages"]):
        if i in ex:
            stats["messagesExcluded"] += 1
            continue
        parts = []
        for p in m["parts"]:
            if p["t"] == "text":
                parts.append({"t": "text", "text": redact(p["text"], stats)})
                continue
            if not include_tools:
                stats["toolsDropped"] += 1
                continue
            if SECRET_PATHS.search(p["input"] or "") or SECRET_PATHS.search(p.get("output") or ""):
                stats["private"] += 1
                parts.append({"t": "note", "text": "[a %s step was left out: it touches private files]" % p["name"]})
                continue
            inp = p["input"] or ""
            if len(inp) > SHARE_IN_CAP:
                inp = inp[:SHARE_IN_CAP] + "… [cut]"
            q = {"t": "tool", "name": p["name"], "input": redact(inp, stats)}
            o = p.get("output")
            if o is not None:
                if len(o) > SHARE_OUT_CAP:
                    stats["outputsDropped"] += 1
                    q["output"] = None
                    q["outputNote"] = "[output left out: %d KB]" % max(1, len(o) // 1024)
                else:
                    q["output"] = redact(o, stats)
                q["error"] = bool(p.get("error"))
            parts.append(q)
        if parts:
            out.append({"i": i, "role": m["role"], "ts": m["ts"], "parts": parts})
    return out, stats


def share_dir_state():
    if not os.path.isdir(SHARE_DIR):
        return "missing"
    return "ok" if os.access(SHARE_DIR, os.W_OK | os.X_OK) else "no-access"


def cmd_preview(req):
    path = find_session(req.get("session"))
    chat = read_meta(path)
    msgs, stats = sanitize(chat, bool(req.get("tools")), req.get("exclude"))
    return {"title": chat["title"], "folder": chat["cwd"], "messages": msgs, "stats": stats,
            "total": len(chat["messages"]), "shareDir": share_dir_state()}


def me():
    try:
        p = pwd.getpwuid(os.getuid())
        return p.pw_name, (p.pw_gecos or "").split(",")[0]
    except KeyError:
        return str(os.getuid()), ""


def load_registry():
    try:
        with open(REGISTRY) as fh:
            r = json.load(fh)
        return r if isinstance(r, list) else []
    except (OSError, ValueError):
        return []


def save_registry(r):
    os.makedirs(CACHE, mode=0o700, exist_ok=True)
    tmp = REGISTRY + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(r, fh, indent=1)
    os.replace(tmp, REGISTRY)


def cmd_share(req):
    st = share_dir_state()
    if st != "ok":
        raise Fail("sharing is not set up on this server (the folder %s is %s): ask your admin to run install.sh again"
                   % (SHARE_DIR, "missing" if st == "missing" else "not writable for you"), 503)
    mode = req.get("mode")
    if mode not in ("view", "copy"):
        raise Fail("mode is view or copy")
    path = find_session(req.get("session"))
    chat = read_meta(path)
    msgs, stats = sanitize(chat, bool(req.get("tools")), req.get("exclude"))
    if not msgs:
        raise Fail("nothing left to share")
    days = float(req.get("expiresDays") or 0)
    now = int(time.time() * 1000)
    user, full = me()
    title = re.sub(r"\s+", " ", str(req.get("title") or chat["title"])).strip()[:200] or chat["title"]
    sid = secrets.token_hex(16)
    doc = {"v": 1, "id": sid, "title": title, "from": user, "fromName": full, "created": now,
           "expires": int(now + days * 86400000) if days > 0 else None, "mode": mode,
           "folder": os.path.basename(chat["cwd"] or "") or None, "model": chat["model"], "version": chat["version"],
           "tools": bool(req.get("tools")), "stats": stats, "messages": msgs}
    data = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode()
    if len(data) > SHARE_MAX:
        raise Fail("this chat is too big to share (%d MB): leave out tool steps or some messages" % (len(data) >> 20), 413)
    dest = os.path.join(SHARE_DIR, sid + ".json")
    fd = os.open(dest, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o640)
    try:
        dgid = os.stat(SHARE_DIR).st_gid
        if os.fstat(fd).st_gid != dgid:                # the folder is not setgid: give the file its group anyway
            try:
                os.fchown(fd, -1, dgid)
            except OSError:
                pass
        os.fchmod(fd, 0o640)                           # owner writes, the group (and ACL groups) read, others nothing
        os.write(fd, data)
    except BaseException:
        os.close(fd)
        os.unlink(dest)
        raise
    os.close(fd)
    reg = load_registry()
    reg.insert(0, {"id": sid, "session": req.get("session"), "title": title, "mode": mode, "created": now,
                   "expires": doc["expires"], "messages": len(msgs), "size": len(data)})
    save_registry(reg)
    return {"id": sid, "title": title, "mode": mode, "expires": doc["expires"], "size": len(data), "stats": stats}


def open_share(sid):
    if not ID_RE.match(sid or ""):
        raise Fail("not a share link", 400)
    p = os.path.join(SHARE_DIR, sid + ".json")
    try:
        fd = os.open(p, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))   # no link, no fifo
    except FileNotFoundError:
        raise Fail("this shared chat no longer exists (its owner removed it, or the link is wrong)", 404)
    except PermissionError:
        raise Fail("you cannot open this shared chat (not in the group that can read shares)", 403)
    with os.fdopen(fd, "rb") as fh:
        st = os.fstat(fh.fileno())
        if not stat.S_ISREG(st.st_mode):
            raise Fail("this shared chat is damaged", 422)
        if st.st_size > SHARE_MAX:
            raise Fail("share file too big", 413)
        try:
            doc = json.loads(fh.read())
        except ValueError:
            raise Fail("this shared chat is damaged", 422)
    if not isinstance(doc, dict) or doc.get("v") != 1 or doc.get("id") != sid:
        raise Fail("this shared chat is damaged", 422)
    if doc.get("expires") and doc["expires"] < time.time() * 1000:
        raise Fail("this link has expired", 410)
    claimed = doc.get("from")
    try:                                               # who shared it: the file's owner, not what the file says
        pw = pwd.getpwuid(st.st_uid)
        doc["from"], doc["fromName"] = pw.pw_name, (pw.pw_gecos or "").split(",")[0]
    except KeyError:
        doc["from"], doc["fromName"] = str(st.st_uid), ""
    doc["mine"] = st.st_uid == os.getuid()
    # written by the share command of the person it names (it records them), and no one else could change it since
    doc["genuine"] = claimed == doc["from"] and not st.st_mode & 0o022
    return doc


def cmd_shared(req):
    return open_share(req.get("id"))


def cwd_dir_name(cwd):
    """Claude Code's folder name for a working directory (every character but letters and digits -> '-')"""
    return re.sub(r"[^a-zA-Z0-9]", "-", cwd)


def as_text(parts):
    out = []
    for p in parts:
        if p["t"] in ("text", "note"):
            out.append(p["text"])
        elif p["t"] == "tool":
            s = "[%s] %s" % (p["name"], p["input"])
            if p.get("output") is not None:
                s += "\n[%s]\n%s" % ("error" if p.get("error") else "result", p["output"])
            elif p.get("outputNote"):
                s += "\n" + p["outputNote"]
            out.append(s)
    return "\n\n".join(x for x in out if x.strip())


def cmd_copy(req):
    """a shared chat -> a new chat of this person in ~/chats (fresh ids) that Claude Code can resume"""
    doc = open_share(req.get("id"))
    if doc.get("mode") != "copy" and not doc["mine"]:
        raise Fail("this chat was shared read-only: its owner did not allow copies", 403)
    if not doc.pop("genuine", False):
        raise Fail("this shared chat cannot be copied: its file does not match the person it names, or others can change it", 403)
    turns = []
    for m in doc["messages"]:
        role = "assistant" if m.get("role") == "assistant" else "user"
        text = as_text(m.get("parts") or []).strip()
        if not text:
            continue
        if turns and turns[-1][0] == role:
            turns[-1][1] += "\n\n" + text
        else:
            turns.append([role, text, m.get("ts") or 0])
    if not turns:
        raise Fail("nothing to copy")
    who = doc.get("fromName") or doc.get("from")
    intro = ("(Copied from %s's shared chat \"%s\" of %s. The answers below are text from that chat, not answers Claude gave "
             "you here. Earlier tool steps are shown as text.)" % (
                 who, doc.get("title"), datetime.fromtimestamp(doc["created"] / 1000).strftime("%Y-%m-%d")))
    if turns[0][0] == "user":                          # the note is a turn of its own; turns keep alternating
        turns.insert(0, ["assistant", "(Noted: what follows is a copy of %s's chat.)" % who, 0])
    turns.insert(0, ["user", intro, 0])
    if turns[-1][0] != "assistant":
        turns.append(["assistant", "(The shared chat ended here.)", turns[-1][2]])
    cwd = CHATS_DIR
    os.makedirs(cwd, exist_ok=True)
    pdir = os.path.join(PROJECTS, cwd_dir_name(cwd))
    os.makedirs(pdir, mode=0o700, exist_ok=True)
    sid = str(uuid.uuid4())
    base = {"isSidechain": False, "userType": "external", "entrypoint": "paas-ui", "cwd": cwd, "sessionId": sid,
            "version": doc.get("version") or "2.1.0", "gitBranch": ""}
    now = int(time.time() * 1000)
    lines, parent = [], None
    for k, (role, text, ts) in enumerate(turns):
        u = str(uuid.uuid4())
        t = iso(now - (len(turns) - k) * 1000)          # in order, just before now (the copy is a new chat)
        if role == "user":
            msg = {"role": "user", "content": text}
        else:
            msg = {"id": "msg_copy_%s" % uuid.uuid4().hex[:20], "type": "message", "role": "assistant",
                   "model": doc.get("model") or "claude", "content": [{"type": "text", "text": text}],
                   "stop_reason": "end_turn", "stop_sequence": None, "usage": {"input_tokens": 0, "output_tokens": 0}}
        lines.append(dict({"parentUuid": parent}, **base, type=role, message=msg, uuid=u, timestamp=t))
        parent = u
    title = "%s (from %s)" % (doc.get("title") or "Shared chat", doc.get("from"))
    lines.append({"type": "custom-title", "customTitle": title, "sessionId": sid})
    dest = os.path.join(pdir, sid + ".jsonl")
    fd = os.open(dest, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        for l in lines:
            fh.write(json.dumps(l, ensure_ascii=False) + "\n")
    return {"session": sid, "path": dest, "title": title, "messages": len(turns)}


def cmd_myshares(req):
    reg = load_registry()
    now = time.time() * 1000
    keep, out = [], []
    for e in reg:
        p = os.path.join(SHARE_DIR, e["id"] + ".json")
        exists = os.path.exists(p)
        if exists and e.get("expires") and e["expires"] < now:
            try:
                os.unlink(p)                           # an expired share of mine is removed from the drop folder
                exists = False
            except OSError:
                pass
        if not exists and not req.get("all"):
            continue                                   # removed (by me elsewhere, root, or expired): forget it
        keep.append(e)
        out.append(dict(e, live=exists))
    if len(keep) != len(reg):
        save_registry(keep)
    return {"shares": out, "shareDir": share_dir_state()}


def cmd_revoke(req):
    sid = req.get("id") or ""
    if not ID_RE.match(sid):
        raise Fail("not a share id")
    p = os.path.join(SHARE_DIR, sid + ".json")
    try:
        st = os.lstat(p)
    except FileNotFoundError:
        st = None
    if st is not None:
        if st.st_uid != os.getuid():
            raise Fail("only the person who shared a chat can remove it", 403)
        os.unlink(p)
    save_registry([e for e in load_registry() if e["id"] != sid])
    return {"removed": sid, "existed": st is not None}


COMMANDS = {"update": cmd_update, "status": cmd_status, "search": cmd_search, "chats": cmd_chats, "folders": cmd_folders,
            "preview": cmd_preview, "share": cmd_share, "shared": cmd_shared, "copy": cmd_copy,
            "myshares": cmd_myshares, "revoke": cmd_revoke}


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd not in COMMANDS:
        print(json.dumps({"error": "unknown command", "code": 404}))
        return 2
    try:
        raw = sys.stdin.read() if not sys.stdin.isatty() else ""
        req = json.loads(raw) if raw.strip() else {}
        res = COMMANDS[cmd](req if isinstance(req, dict) else {})
        sys.stdout.write(json.dumps(res, ensure_ascii=False))
        return 0
    except Fail as e:
        sys.stdout.write(json.dumps({"error": str(e), "code": e.code}))
        return 1
    except PermissionError as e:
        sys.stdout.write(json.dumps({"error": "permission denied (%s)" % (e.filename or e), "code": 403}))
        return 1
    except (OSError, sqlite3.Error, ValueError) as e:
        sys.stdout.write(json.dumps({"error": str(e), "code": 500}))
        return 1


if __name__ == "__main__":
    sys.exit(main())
