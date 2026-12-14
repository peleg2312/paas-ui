#!/usr/bin/env python3
"""Make fake Claude Code chats for tests: python3 test_gen_chats.py <home> <chats> <total MB> [seed]
Lines look like Claude Code 2.1's: user / assistant rows (one per content block), tool_use / tool_result, attachments,
ai-title, last-prompt; some big tool outputs. A known chat (id 11111111-...) holds planted words and secrets."""
import json, os, random, sys, uuid
from datetime import datetime, timedelta, timezone

home, n, mb = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
rnd = random.Random(int(sys.argv[4]) if len(sys.argv) > 4 else 7)
WORDS = ("deploy cluster kubernetes terraform invoice postgres migration report budget quarterly ansible playbook nginx "
         "certificate rotation backup restore latency dashboard grafana alert pipeline jenkins artifact registry "
         "python script parser excel export customer churn forecast model training dataset schema index query "
         "firewall subnet gateway vpn ldap kerberos ticket outage incident review summary meeting notes roadmap").split()
FOLDERS = ["/home/%s/chats" % os.path.basename(home), "/home/%s/projects/infra" % os.path.basename(home),
           "/home/%s/projects/reports" % os.path.basename(home), "/srv/data/etl"]
per_file = int(mb * 1024 * 1024 / n)


def sentence(k):
    return " ".join(rnd.choice(WORDS) for _ in range(k)).capitalize() + "."


def enc(cwd):
    return "".join(c if c.isalnum() else "-" for c in cwd)


def chat(sid, cwd, start, budget, planted=None):
    lines, parent = [], None
    t = start
    base = {"isSidechain": False, "userType": "external", "entrypoint": "paas-ui", "cwd": cwd, "sessionId": sid,
            "version": "2.1.346", "gitBranch": "main"}

    def add(d):
        nonlocal parent, t
        t += timedelta(seconds=rnd.randint(2, 90))
        u = str(uuid.uuid4())
        lines.append(json.dumps(dict({"parentUuid": parent}, **base, uuid=u, timestamp=t.isoformat().replace("+00:00", "Z")[:23] + "Z", **d)))
        parent = u
    size = 0
    turn = 0
    first = planted[0] if planted else sentence(rnd.randint(6, 18))
    while size < budget or turn < 2:
        prompt = first if turn == 0 else (planted[min(turn, len(planted) - 1)] if planted and turn < len(planted) else sentence(rnd.randint(5, 30)))
        add({"type": "user", "message": {"role": "user", "content": prompt}, "promptId": str(uuid.uuid4())})
        add({"type": "attachment", "attachment": {"type": "date", "date": "x"}})
        mid = "msg_" + uuid.uuid4().hex[:20]
        add({"type": "assistant", "message": {"id": mid, "type": "message", "role": "assistant", "model": "claude-opus-5-5",
                                              "content": [{"type": "text", "text": " ".join(sentence(rnd.randint(8, 25)) for _ in range(rnd.randint(1, 6)))}]}})
        for _ in range(rnd.randint(0, 3)):
            tid = "toolu_" + uuid.uuid4().hex[:20]
            cmd = "grep -rn %s /srv/%s" % (rnd.choice(WORDS), rnd.choice(WORDS))
            add({"type": "assistant", "message": {"id": mid, "type": "message", "role": "assistant", "model": "claude-opus-5-5",
                                                  "content": [{"type": "tool_use", "id": tid, "name": "Bash", "input": {"command": cmd}}]}})
            big = rnd.random() < 0.3
            out = "\n".join(sentence(12) for _ in range(rnd.randint(400, 2500) if big else rnd.randint(1, 15)))
            add({"type": "user", "message": {"role": "user", "content": [{"type": "tool_result", "tool_use_id": tid, "content": out}]},
                 "toolUseResult": {"stdout": out}})
        add({"type": "assistant", "message": {"id": mid, "type": "message", "role": "assistant", "model": "claude-opus-5-5",
                                              "content": [{"type": "text", "text": sentence(rnd.randint(10, 40))}]}})
        turn += 1
        size = sum(len(l) + 1 for l in lines)
    lines.append(json.dumps({"type": "ai-title", "aiTitle": first[:50], "sessionId": sid}))
    lines.append(json.dumps({"type": "last-prompt", "lastPrompt": prompt, "sessionId": sid}))
    return lines


root = os.path.join(home, ".claude", "projects")
now = datetime.now(timezone.utc)
for i in range(n):
    sid = str(uuid.UUID(int=rnd.getrandbits(128), version=4))
    cwd = rnd.choice(FOLDERS)
    start = now - timedelta(days=rnd.randint(0, 400), minutes=rnd.randint(0, 1440))
    d = os.path.join(root, enc(cwd))
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, sid + ".jsonl"), "w") as fh:
        fh.write("\n".join(chat(sid, cwd, start, int(per_file * rnd.uniform(0.3, 1.7)))) + "\n")
# the known chat: planted words, a secret, a private-file tool step, a big output
sid = "11111111-2222-4333-8444-555555555555"
cwd = FOLDERS[0]
d = os.path.join(root, enc(cwd)); os.makedirs(d, exist_ok=True)
t = now - timedelta(days=3)
L = []
def row(typ, content, extra=None, mid=None, k=[0]):
    k[0] += 1
    msg = {"role": typ, "content": content}
    if typ == "assistant":
        msg.update(id=mid or "msg_k%d" % k[0], type="message", model="claude-opus-5-5")
    return json.dumps(dict({"parentUuid": None, "isSidechain": False, "userType": "external", "cwd": cwd, "sessionId": sid,
                            "version": "2.1.346", "type": typ, "message": msg, "uuid": str(uuid.uuid4()),
                            "timestamp": (t + timedelta(minutes=k[0])).isoformat().replace("+00:00", "Z")}, **(extra or {})))
L.append(row("user", "How do I rotate the zebrafish certificate on the quokka gateway?"))
L.append(row("assistant", [{"type": "text", "text": "Use the quokka rotation playbook. My key is sk-ant-api03-SECRETSECRETSECRET and password=hunter2hunter."}], mid="msg_a"))
L.append(row("assistant", [{"type": "tool_use", "id": "toolu_1", "name": "Bash", "input": {"command": "cat ~/.claude/.credentials.json"}}], mid="msg_a"))
L.append(row("user", [{"type": "tool_result", "tool_use_id": "toolu_1", "content": "{\"token\":\"abc\"}"}]))
L.append(row("assistant", [{"type": "tool_use", "id": "toolu_2", "name": "Bash", "input": {"command": "ls /srv/quokka"}}], mid="msg_a"))
L.append(row("user", [{"type": "tool_result", "tool_use_id": "toolu_2", "content": "zebrafish.pem\nconfig.yml"}]))
L.append(row("assistant", [{"type": "tool_use", "id": "toolu_3", "name": "Read", "input": {"file_path": "/srv/quokka/big.log"}}], mid="msg_a"))
L.append(row("user", [{"type": "tool_result", "tool_use_id": "toolu_3", "content": "x" * 9000}]))
L.append(row("assistant", [{"type": "text", "text": "Done: the zebrafish certificate is rotated."}], mid="msg_a"))
L.append(row("user", "<command-name>/cost</command-name>", {"isMeta": True}))
L.append(row("user", "Thanks, now write the quokka runbook"))
L.append(row("assistant", [{"type": "text", "text": "Here is the runbook for quokka."}], mid="msg_b"))
L.append(json.dumps({"type": "ai-title", "aiTitle": "Rotate zebrafish certificate", "sessionId": sid}))
L.append(json.dumps({"type": "custom-title", "customTitle": "Quokka cert rotation", "sessionId": sid}))
open(os.path.join(d, sid + ".jsonl"), "w").write("\n".join(L) + "\n")
print(json.dumps({"files": n + 1, "known": sid}))
