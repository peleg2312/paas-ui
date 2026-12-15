#!/usr/bin/env python3
"""A person's own git sign-in, kept at the gate's sign-in (server/paas-git-login) and given to git by
server/paas-git-credential: against a local https git server with basic auth, a throwaway account clones and pushes as
itself; the file is its own (600) in root's 711 folder; another account cannot read it; only the listed https hosts get
it; sign-out (clear), expiry and "off" take it away; a password the server refuses is emptied after one try (no AD
lockout). Root only (makes accounts): exits 77 otherwise."""
import base64
import http.server
import os
import pwd
import shutil
import ssl
import subprocess
import sys
import tempfile
import threading
import time

if os.geteuid() != 0 or not shutil.which("useradd") or not shutil.which("openssl") or not shutil.which("git"):
    print("skip: needs root, useradd, openssl and git")
    sys.exit(77)

HERE = os.path.dirname(os.path.abspath(__file__))
SRV = os.path.join(HERE, "..", "server")
T = tempfile.mkdtemp(prefix="gitlogin-")
os.chmod(T, 0o755)
BIN = os.path.join(T, "bin")
os.makedirs(BIN)
for f in ("paas-git-login", "paas-git-credential"):
    shutil.copy(os.path.join(SRV, f), BIN)
    os.chmod(os.path.join(BIN, f), 0o755)
RUN = os.path.join(T, "run")
ETCB = os.path.join(T, "brains")
GITD = os.path.join(T, "git")
os.makedirs(ETCB)
os.makedirs(GITD)
os.chmod(GITD, 0o755)
USERS = ["gl_alice", "gl_bob"]
PASS = {"gl_alice": "S3cret pass%with\\odd$chars", "gl_bob": "bob-pass"}
fails = 0


def check(name, ok, detail=""):
    global fails
    print(f"{'ok  ' if ok else 'FAIL'} {name}{'' if ok else f'  ({detail})'}")
    fails += 0 if ok else 1


# ---- an https git server with basic auth (git http-backend behind a tiny CGI bridge) -------------------------------
REPOS = os.path.join(T, "repos")
os.makedirs(os.path.join(REPOS, "team"))
subprocess.run(["git", "init", "-q", "--bare", "-b", "main", os.path.join(REPOS, "team", "brain.git")], check=True)
subprocess.run(["git", "-C", os.path.join(REPOS, "team", "brain.git"), "config", "http.receivepack", "true"], check=True)
seed = os.path.join(T, "seed")
subprocess.run(["git", "init", "-q", "-b", "main", seed], check=True)
open(os.path.join(seed, "README.md"), "w").write("team brain\n")
g = ["git", "-C", seed, "-c", "user.name=seed", "-c", "user.email=seed@x"]
subprocess.run(g + ["add", "."], check=True)
subprocess.run(g + ["commit", "-qm", "seed"], check=True)
subprocess.run(g + ["push", "-q", os.path.join(REPOS, "team", "brain.git"), "main"], check=True)
subprocess.run(["chmod", "-R", "a+rwX", REPOS], check=True)
SEEN = []          # (user, path) of every authenticated request
ACCEPT = dict(PASS)


class Git(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def handle_one(self):
        auth = self.headers.get("Authorization", "")
        who = None
        if auth.startswith("Basic "):
            u, _, p = base64.b64decode(auth[6:]).decode().partition(":")
            if ACCEPT.get(u) == p:
                who = u
        if not who:
            self.send_response(401)
            self.send_header("WWW-Authenticate", 'Basic realm="git"')
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        SEEN.append((who, self.path))
        path, _, query = self.path.partition("?")
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        env = {"GIT_PROJECT_ROOT": REPOS, "GIT_HTTP_EXPORT_ALL": "1", "PATH_INFO": path, "QUERY_STRING": query,
               "REQUEST_METHOD": self.command, "CONTENT_TYPE": self.headers.get("Content-Type", ""),
               "CONTENT_LENGTH": str(len(body)), "REMOTE_USER": who, "PATH": os.environ["PATH"],
               "HTTP_GIT_PROTOCOL": self.headers.get("Git-Protocol", "")}
        if self.headers.get("Content-Encoding") == "gzip":
            env["HTTP_CONTENT_ENCODING"] = "gzip"
        r = subprocess.run(["git", "http-backend"], input=body, env=env, capture_output=True)
        head, _, out = r.stdout.partition(b"\r\n\r\n")
        status = 200
        hdrs = []
        for line in head.decode().split("\r\n"):
            k, _, v = line.partition(": ")
            if k.lower() == "status":
                status = int(v.split()[0])
            elif k:
                hdrs.append((k, v))
        self.send_response(status)
        for k, v in hdrs:
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    do_GET = do_POST = handle_one


cert, key = os.path.join(T, "c.pem"), os.path.join(T, "k.pem")
subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=127.0.0.1",
                "-addext", "subjectAltName=IP:127.0.0.1", "-keyout", key, "-out", cert], check=True, capture_output=True)
os.chmod(cert, 0o644)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Git)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(cert, key)
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
HOST = f"127.0.0.1:{PORT}"
URL = f"https://{HOST}/team/brain.git"
open(os.path.join(ETCB, "brains.json"), "w").write(
    '{"nas": {"url": "%s"}, "plain": {"url": "http://other.example/x.git"}, "ssh": {"url": "git@ssh.example:x.git"}}' % URL)

ENV = dict(os.environ, PAAS_GIT_LOGIN_DIR=RUN, PAAS_BRAINS_ETC=ETCB, PAAS_GIT_DIR=GITD)
for u in USERS:
    subprocess.run(["userdel", "-r", u], capture_output=True)
    subprocess.run(["useradd", "-m", u], check=True)
try:
    def login(cmd, user, stdin=""):
        return subprocess.run([os.path.join(BIN, "paas-git-login"), cmd, user], input=stdin, capture_output=True, text=True, env=ENV)

    def as_user(user, *cmd, cwd=None):
        home = pwd.getpwnam(user).pw_dir
        env = {"HOME": home, "PATH": os.environ["PATH"], "GIT_TERMINAL_PROMPT": "0", "GIT_SSL_CAINFO": cert,
               "PAAS_GIT_LOGIN_DIR": RUN, "PAAS_GIT_DIR": GITD, "GIT_ASKPASS": "/bin/false"}
        return subprocess.run(["runuser", "-u", user, "--"] + list(cmd), capture_output=True, text=True, env=env,
                              cwd=cwd or home, timeout=60)

    for u in USERS:                                           # what paas-user provision does
        as_user(u, "git", "config", "--global", "--add", "credential.helper", os.path.join(BIN, "paas-git-credential"))
        as_user(u, "git", "config", "--global", "user.name", u)
        as_user(u, "git", "config", "--global", "user.email", f"{u}@x")

    r = subprocess.run([os.path.join(BIN, "paas-git-login"), "hosts"], capture_output=True, text=True, env=ENV)
    check("1  hosts: the https brain host only (not http, not ssh)", r.stdout.split() == [HOST], r.stdout)

    r = as_user("gl_alice", "git", "clone", "-q", URL, "c0")
    check("2  no kept sign-in: git fails without a prompt", r.returncode != 0 and not SEEN, r.stderr)

    r = login("set", "gl_alice", PASS["gl_alice"] + "\n")
    f = os.path.join(RUN, str(pwd.getpwnam("gl_alice").pw_uid))
    st = os.stat(f)
    check("3  set: kept", r.returncode == 0 and HOST in r.stdout, r.stdout + r.stderr)
    check("4  the file is theirs, 600, in root's 711 folder",
          st.st_uid == pwd.getpwnam("gl_alice").pw_uid and (st.st_mode & 0o777) == 0o600
          and os.stat(RUN).st_uid == 0 and (os.stat(RUN).st_mode & 0o777) == 0o711, oct(st.st_mode))
    check("5  the password is not in status", PASS["gl_alice"] not in login("status", "gl_alice").stdout)
    check("6  set's output does not hold the password", PASS["gl_alice"] not in r.stdout + r.stderr)

    r = as_user("gl_alice", "git", "clone", "-q", URL, "c1")
    check("7  clone as alice with her own password", r.returncode == 0 and ("gl_alice", "/team/brain.git/info/refs?service=git-upload-pack") in SEEN, r.stderr)
    home = pwd.getpwnam("gl_alice").pw_dir
    open(os.path.join(home, "c1", "note.md"), "w").write("from alice\n")
    as_user("gl_alice", "git", "add", ".", cwd=os.path.join(home, "c1"))
    as_user("gl_alice", "git", "commit", "-qm", "alice note", cwd=os.path.join(home, "c1"))
    n = len(SEEN)
    r = as_user("gl_alice", "git", "push", "-q", "origin", "main", cwd=os.path.join(home, "c1"))
    check("8  push as alice", r.returncode == 0 and any(w == "gl_alice" and "receive-pack" in p for w, p in SEEN[n:]), r.stderr)
    r = as_user("gl_alice", "git", "pull", "-q", cwd=os.path.join(home, "c1"))
    check("9  pull (the SessionStart sync) as alice", r.returncode == 0, r.stderr)

    r = as_user("gl_bob", "cat", f)
    check("10 bob cannot read alice's file", r.returncode != 0)
    r = as_user("gl_bob", "ls", RUN)
    check("11 bob cannot list who has one", r.returncode != 0)
    r = as_user("gl_bob", "git", "clone", "-q", URL, "c1")
    check("12 bob, not signed in: refused (alice's sign-in is not his)", r.returncode != 0, r.stderr)

    def ask(user, host, proto="https"):
        return subprocess.run(
            ["runuser", "-u", user, "--", os.path.join(BIN, "paas-git-credential"), "get"],
            input=f"protocol={proto}\nhost={host}\n\n", capture_output=True, text=True,
            env={"PATH": os.environ["PATH"], "PAAS_GIT_LOGIN_DIR": RUN, "PAAS_GIT_DIR": GITD}).stdout
    check("13 another host: not answered", ask("gl_alice", "github.com") == "")
    check("14 plain http to the same host: not answered", ask("gl_alice", HOST, "http") == "")
    check("15 the listed host: answered", ask("gl_alice", HOST) == f"username=gl_alice\npassword={PASS['gl_alice']}\n")

    login("clear", "gl_alice")
    check("16 sign-out (clear): gone", not os.path.exists(f) and ask("gl_alice", HOST) == "")

    login("set", "gl_alice", PASS["gl_alice"] + "\n")
    lines = open(f).read().splitlines()
    open(f, "w").write("".join(("expires=1" if x.startswith("expires=") else x) + "\n" for x in lines))
    check("17 expired: not answered", ask("gl_alice", HOST) == "")

    login("set", "gl_alice", PASS["gl_alice"] + "\n")
    ACCEPT["gl_alice"] = "changed-in-AD"                     # the password changed in the directory
    n = len(SEEN)
    r = as_user("gl_alice", "git", "-C", os.path.join(home, "c1"), "fetch", "-q")
    check("18 a refused password: git fails", r.returncode != 0)
    check("19 ...and the kept one is emptied at once (tried once, no lockout)", os.path.getsize(f) == 0 and ask("gl_alice", HOST) == "")
    ACCEPT["gl_alice"] = PASS["gl_alice"]

    r = login("set", "gl_alice", "two\nlines\n")
    check("20 a password with a line break: nothing kept", not os.path.exists(f) or "two" not in open(f).read())
    r = login("set", "gl_alice", "")
    check("21 no password: refused", r.returncode != 0)
    r = login("set", "root", "x\n")
    check("22 not for root", r.returncode != 0)

    open(os.path.join(GITD, "login-hosts"), "w").write("# turned off by root\noff\n")
    login("set", "gl_alice", PASS["gl_alice"] + "\n")
    check("23 'off' in login-hosts: nothing kept", not os.path.exists(f))
    open(os.path.join(GITD, "login-hosts"), "w").write("gitlab.example.com\nhttps://git2.example:8443/\n")
    login("set", "gl_alice", PASS["gl_alice"] + "\n")
    r = subprocess.run([os.path.join(BIN, "paas-git-login"), "hosts"], capture_output=True, text=True, env=ENV)
    check("24 login-hosts adds hosts", r.stdout.split() == [HOST, "gitlab.example.com", "git2.example:8443"], r.stdout)
    check("25 the team token still answers for a host she has no sign-in for",
          (open(os.path.join(GITD, "team.example.token"), "w").write("paas:glpat-team\n") or True)
          and ask("gl_alice", "team.example") == "username=paas\npassword=glpat-team\n")
    check("26 her own sign-in wins over the team token on a brain host",
          (open(os.path.join(GITD, f"{HOST}.token"), "w").write("paas:glpat-team\n") or True)
          and ask("gl_alice", HOST) == f"username=gl_alice\npassword={PASS['gl_alice']}\n")
    gc = os.path.join(pwd.getpwnam("gl_alice").pw_dir, ".git-credentials")
    open(gc, "w").write(f"https://gl_alice:glpat-mine@{HOST}\n")
    os.chown(gc, pwd.getpwnam("gl_alice").pw_uid, -1)
    os.chmod(gc, 0o600)
    r = subprocess.run(["runuser", "-u", "gl_alice", "--", os.path.join(BIN, "paas-git-credential"), "get"],
                       input=f"protocol=https\nhost={HOST}\n\n", capture_output=True, text=True,
                       env={"PATH": os.environ["PATH"], "HOME": pwd.getpwnam("gl_alice").pw_dir, "PAAS_GIT_LOGIN_DIR": RUN, "PAAS_GIT_DIR": GITD})
    check("27 a token she saved herself (Settings > Git) wins: the kept password is not offered", "gl_alice" not in r.stdout, r.stdout)
    as_user("gl_alice", "git", "config", "--global", "--add", "credential.helper", "store")
    ACCEPT["gl_alice"] = "glpat-mine"
    r = as_user("gl_alice", "git", "-C", os.path.join(home, "c1"), "fetch", "-q")
    check("28 ...and git uses her token", r.returncode == 0, r.stderr)
finally:
    srv.shutdown()
    for u in USERS:
        subprocess.run(["userdel", "-r", u], capture_output=True)
    shutil.rmtree(T, ignore_errors=True)
print("git login: all passed" if not fails else f"git login: {fails} FAILED")
sys.exit(1 if fails else 0)
