"""Chats tab backend (ui/tabs/paas-chats/chats.py), one account, no root: incremental index (append, rewrite, delete),
search (prefix, phrase, filters, odd input), titles as the Chat sidebar shows them, share sanitizing, share / open /
copy / revoke, scan fallback.  python3 tests/test_paas_chats.py
The multi-account test (permissions between people, claude --resume of a copy) is ui/tabs/paas-chats/test_chats.sh."""
import json, os, shutil, sqlite3, subprocess, sys, tempfile, time

here = os.path.dirname(os.path.abspath(__file__))
tab = os.path.join(here, "..", "ui", "tabs", "paas-chats")
home = tempfile.mkdtemp(prefix="pc-")
drop = os.path.join(home, "drop")
os.mkdir(drop)
env = {"HOME": home, "PATH": os.environ.get("PATH", "/usr/bin:/bin"), "PAAS_SHARED_CHATS": drop}
fails = 0


def call(cmd, req=None, **extra):
    r = subprocess.run([sys.executable, "-I", os.path.join(tab, "chats.py"), cmd], input=json.dumps(req or {}),
                       capture_output=True, text=True, env=dict(env, **extra))
    return json.loads(r.stdout)


def check(name, ok):
    global fails
    print(("  ok   " if ok else "  FAIL ") + name)
    fails += not ok


subprocess.run([sys.executable, os.path.join(tab, "test_gen_chats.py"), home, "12", "1"], check=True, capture_output=True)
K = "11111111-2222-4333-8444-555555555555"
proj = os.path.join(home, ".claude", "projects")
kfile = [os.path.join(r, f) for r, _, fs in os.walk(proj) for f in fs if f == K + ".jsonl"][0]
try:
    u = call("update")
    check("first index: every file", u["changed"] == 13 and u["fts"])
    check("nothing to do the second time", call("update")["changed"] == 0)
    r = call("search", {"q": "zebrafish"})["results"]
    check("search finds the known chat", r and r[0]["id"] == K and r[0]["title"] == "Quokka cert rotation")
    check("prefix", call("search", {"q": "zebraf"})["results"][0]["id"] == K)
    check("phrase", len(call("search", {"q": '"quokka runbook"'})["results"]) == 1 and not call("search", {"q": '"runbook quokka"'})["results"])
    check("odd input is not FTS syntax", "error" not in call("search", {"q": 'NEAR( "a OR * -b:c ^'}))
    check("folder filter", not call("search", {"q": "zebrafish", "folder": "/nowhere"})["results"])
    check("date filter", not call("search", {"q": "zebrafish", "to": 1000})["results"])
    with open(kfile, "a") as fh:                                      # Claude Code appends while a chat goes on
        fh.write(json.dumps({"type": "user", "sessionId": K, "cwd": "/x", "message": {"role": "user", "content": "platypus question"},
                             "timestamp": "2026-01-01T00:00:00.000Z"}) + "\n" + '{"type":"user","message":{"role":"user","content":"half a li')
    u = call("update")
    check("append: only the new bytes", u["changed"] == 1 and u["rows"] == 1 and call("search", {"q": "platypus"})["results"])
    with open(kfile, "a") as fh:
        fh.write('ne wombat"},"sessionId":"%s"}\n' % K)
    call("update")
    check("a line finished later is indexed then", call("search", {"q": "wombat"})["results"])
    with open(kfile, "a") as fh:
        fh.write(json.dumps({"type": "custom-title", "customTitle": "Renamed later", "sessionId": K}) + "\n")
    call("update")
    check("a later /rename is the title", call("search", {"q": "zebrafish"})["results"][0]["title"] == "Renamed later")
    os.makedirs(os.path.join(home, ".cloudcli"))
    db = sqlite3.connect(os.path.join(home, ".cloudcli", "auth.db"))
    db.execute("CREATE TABLE sessions(session_id TEXT, provider_session_id TEXT, custom_name TEXT)")
    db.execute("INSERT INTO sessions VALUES(?,?,?)", ("app-1", K, "Named in the web UI"))
    db.commit(); db.close()
    check("a rename in the web UI wins", call("search", {"q": "zebrafish"})["results"][0]["title"] == "Named in the web UI")
    lines = open(kfile).read().splitlines()
    open(kfile, "w").write("\n".join(l for l in lines if "platypus" not in l) + "\n")
    call("update")
    check("a rewritten (shorter) file is indexed again", not call("search", {"q": "platypus"})["results"] and call("search", {"q": "zebrafish"})["results"])
    other = call("chats", {"limit": 100})["chats"][-1]["id"]
    os.remove([os.path.join(r, f) for r, _, fs in os.walk(proj) for f in fs if f == other + ".jsonl"][0])
    check("a deleted chat leaves the index", call("update")["removed"] == 1 and other not in [c["id"] for c in call("chats")["chats"]])

    p = call("preview", {"session": K, "tools": True})
    s = json.dumps(p)
    check("secrets redacted", "hunter2" not in s and "sk-ant-api03" not in s and p["stats"]["redacted"] == 2)
    check("credentials step left out, long output left out", p["stats"]["private"] == 1 and p["stats"]["outputsDropped"] == 1 and ".credentials" not in s)
    check("bad session ids refused", call("preview", {"session": "../x"})["code"] == 400 and call("preview", {"session": "nope"})["code"] == 404)
    sh = call("share", {"session": K, "mode": "copy", "tools": True, "expiresDays": 1})
    f = os.path.join(drop, sh["id"] + ".json")
    check("share file 0640", oct(os.stat(f).st_mode & 0o777) == "0o640")
    d = call("shared", {"id": sh["id"]})
    check("open: sharer is the file's owner", d["mine"] and d["mode"] == "copy" and d["messages"])
    c = call("copy", {"id": sh["id"]})
    L = [json.loads(l) for l in open(c["path"])]
    check("copy: ~/chats project, fresh ids, alternating", c["path"].startswith(os.path.join(proj, home.replace("/", "-").replace(".", "-") + "-chats"))
          and all(l["sessionId"] == c["session"] for l in L)
          and [l["type"] for l in L if l["type"] in ("user", "assistant")][:2] == ["user", "assistant"])
    check("copy: a note turn first names the sharer", "shared chat" in L[0]["message"]["content"] and "not answers Claude gave" in L[0]["message"]["content"])
    doc = json.load(open(f))
    for k, (who, mode) in enumerate((("someone-else", 0o640), (doc["from"], 0o662))):   # names another person / others may write it
        fid = "%032x" % (k + 1)
        g = os.path.join(drop, fid + ".json")
        open(g, "w").write(json.dumps(dict(doc, id=fid, **{"from": who})))
        os.chmod(g, mode)
        check("copy refused: %s" % ("not the person it names" if k == 0 else "group/world-writable"), call("copy", {"id": fid}).get("code") == 403)
        os.unlink(g)
    os.mkfifo(os.path.join(drop, "%032x.json" % 9))
    check("a fifo share is refused, not waited on", call("shared", {"id": "%032x" % 9}).get("code") == 422)
    os.unlink(os.path.join(drop, "%032x.json" % 9))
    check("my shares", [x["id"] for x in call("myshares")["shares"]] == [sh["id"]])
    check("revoke", call("revoke", {"id": sh["id"]})["existed"] and not os.path.exists(f) and call("shared", {"id": sh["id"]})["code"] == 404)
    check("no drop folder: 503 with a plain message", call("share", {"session": K, "mode": "view"}, PAAS_SHARED_CHATS=home + "/none")["code"] == 503)
    sc = call("search", {"q": "zebrafish"}, PAAS_CHATS_NO_FTS="1")
    check("scan fallback", sc["mode"] == "scan" and K in [x["id"] for x in sc["results"]])
finally:
    shutil.rmtree(home, ignore_errors=True)
print("%d failed" % fails if fails else "all passed")
sys.exit(1 if fails else 0)
