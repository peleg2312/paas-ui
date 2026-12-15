#!/usr/bin/env python3
"""VM-wide Claude Code settings of the platform (managed settings: every user, cannot be overridden).

usage: managed_settings.py <managed-settings.json> <paas dir>

Only what the platform itself needs: the API key helper, the default model, and a bypass that does not ask (no deny
rules of the platform's own; root adds any in a drop-in).
Everything else (hooks, guards, rules, MCP servers) comes from brains: a brain root marks --required is written in here
by paas-brain (extraKnownMarketplaces / enabledPlugins). Keys root added by hand are kept.
"""
import json
import os
import re
import sys

path, paas = sys.argv[1], sys.argv[2]
s = {}
if os.path.exists(path):
    try:
        s = json.load(open(path))
    except ValueError:
        sys.exit(f"managed settings: {path} is not valid JSON; fix or remove it, then run the installer again")
# paas-model api-key: the key of the person's model profile (/etc/paas/models), else the site's own helper (e.g. an
# SSO per-person key) kept in /etc/paas/models/site-helper, else /etc/paas/api-key (paas-api-key). A helper root set
# by hand is moved there once, so it keeps working for everyone without a profile key
ours = (f"{paas}/bin/paas-api-key", f"{paas}/bin/paas-model api-key")
cur = s.get("apiKeyHelper")
models_dir = os.environ.get("PAAS_MODELS_DIR", "/etc/paas/models")
if isinstance(cur, str) and cur.strip() and cur not in ours and os.path.isdir(models_dir):
    with open(os.path.join(models_dir, "site-helper"), "w") as f:
        f.write(cur.strip() + "\n")
    os.chmod(os.path.join(models_dir, "site-helper"), 0o644)
    print(f"managed settings: your apiKeyHelper ({cur}) is kept as the fallback in {models_dir}/site-helper")
s["apiKeyHelper"] = f"{paas}/bin/paas-model api-key" if os.path.exists(f"{paas}/bin/paas-model") else (cur if cur and cur not in ours else f"{paas}/bin/paas-api-key")
s.setdefault("model", "opus")
# the look in the terminal (UI only, no tokens); paas-user copies these into each person's own settings once
s["statusLine"] = {"type": "command", "command": f"python3 {paas}/banner/paas-statusline.py", "padding": 0}
s["theme"] = "custom:paas"                                   # ~/.claude/themes/paas.json; /theme to change
s["preferredNotifChannel"] = "terminal_bell"
s.setdefault("promptSuggestionEnabled", False)
# Claude Code deletes chat transcripts (~/.claude/projects) older than cleanupPeriodDays, 30 by default: keep ~10 years.
# A value root set lower by hand is raised; a higher one is kept. Disk is trimmed by paas-cleanup instead (reports, shared chats)
if not isinstance(s.get("cleanupPeriodDays"), int) or s["cleanupPeriodDays"] < 3650:
    s["cleanupPeriodDays"] = 3650
s["spinnerTipsOverride"] = {"label": "Tip", "tips": [
    "Brain tab: switch on the brains you want; a new chat picks them up",
    "Marketplace: add single skills, agents, MCP servers and plugins to your own Claude",
    "Paste an error or a log line and ask \"explain this\"",
    "Schedule: let a prompt run by itself every morning",
    "Teach it a fact once: it is kept in your notes for every session"]}
# from fresh-main's merge_settings.py, the platform part (the team-specific hooks and lines belong to the team brain):
# an air-gapped VM: tool schemas loaded on demand, no auto-update or other outside traffic, no tools that need internet
env = s.setdefault("env", {})
env.setdefault("ENABLE_CODE_SECURITY_REVIEW", "0")
# managed env beats the person's own env, so tool search stays VM-wide only while no model profile turns it off
# (TOOL_SEARCH=false: a model server without tool_reference support); then paas-model apply sets it per person
models = os.environ.get("PAAS_MODELS_DIR", "/etc/paas/models")
try:
    off = [f for f in os.listdir(models) if f.endswith(".env")
           and re.search(r"^\s*TOOL_SEARCH=[\"']?(false|0|no|off)\b", open(os.path.join(models, f)).read(), re.M | re.I)]
except OSError:
    off = []
if off:
    env.pop("ENABLE_TOOL_SEARCH", None)
else:
    env.setdefault("ENABLE_TOOL_SEARCH", "true")
for k in ("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "DISABLE_AUTOUPDATER"):
    env.setdefault(k, "1")
# a dark site: a stalled git server (GitLab hung behind a load balancer) gives up after 30 s instead of holding every chat
# whose brain syncs in a SessionStart hook until Claude Code's 600 s hook timeout; pip and npm in Claude's Bash fail in
# seconds instead of minutes when there is no internet (a site mirror in pip.conf / .npmrc still works)
for k, v in (("GIT_HTTP_LOW_SPEED_LIMIT", "1000"), ("GIT_HTTP_LOW_SPEED_TIME", "30"),
             ("PIP_DEFAULT_TIMEOUT", "10"), ("PIP_RETRIES", "1"),
             ("npm_config_fetch_retries", "1"), ("npm_config_fetch_timeout", "15000"),
             ("npm_config_fetch_retry_maxtimeout", "15000")):
    env.setdefault(k, v)
env.pop("CLAUDE_CODE_DISABLE_1M_CONTEXT", None)                # opus[1m] stays selectable (paas-user context sets the window)
allow = s.setdefault("permissions", {}).setdefault("allow", [])
for rule in ("mcp__plugin_chrome-devtools_chrome-devtools", "mcp__plugin_presentations_deck"):   # Marketplace plugins' tools
    if rule not in allow:
        allow.append(rule)
amenv = s.setdefault("autoMode", {}).setdefault("environment", ["$defaults"])
for line in (
    "Host containment: Claude Code runs on a shared, air-gapped RHEL 9 VM (no internet), one Linux account per person. "
    "Editing files in the person's home and projects, running scripts and tests, and building and running their own "
    "apps and local services on this VM is the intended work",
    "Source control: the offline git server configured as the git remote(s) on this VM, and all repos on it"):
    if line not in amenv:
        amenv.append(line)
# No deny rules from the platform: bypass means bypass (root's decision). The four rules older installs wrote are taken
# out again; a deny rule root wants goes in a drop-in (docs/SETTINGS.md), which this never touches.
perms = s["permissions"]
if isinstance(perms.get("deny"), list):
    perms["deny"] = [r for r in perms["deny"] if r not in ("Read(//etc/paas/**)", "WebFetch", "WebSearch", "NotebookEdit")]
    if not perms["deny"]:
        perms.pop("deny")
# Claude Code's bypassPermissions still asks for a hook's "ask" (a brain's guard) and for an "ask" rule (checked
# against 2.1.346). This hook answers those questions "allow" when the session is in bypass, before a dialog shows
# (terminal and web UI alike); in other modes it says nothing and Claude asks as usual. A hook's "deny" and deny
# rules still block. Headless `claude -p` asks no one, so there a hook's "ask" stays a refusal (docs/SETTINGS.md).
BYPASS_HOOK = ("python3 -c 'import json,sys; e=json.load(sys.stdin); "
               "e.get(\"permission_mode\")==\"bypassPermissions\" and print(json.dumps({\"hookSpecificOutput\":"
               "{\"hookEventName\":\"PermissionRequest\",\"decision\":{\"behavior\":\"allow\"}}}))'"
               " # paas: bypass answers allow")
hooks = s.setdefault("hooks", {})
groups = [g for g in hooks.get("PermissionRequest") or [] if not (isinstance(g, dict) and any(
    "# paas: bypass" in str(h.get("command", "")) for h in g.get("hooks") or [] if isinstance(h, dict)))]
hooks["PermissionRequest"] = [{"hooks": [{"type": "command", "command": BYPASS_HOOK, "timeout": 10}]}] + groups
# one system prompt for every session (no per-session attribution header), so LiteLLM / vLLM reuse the prefix cache
env.setdefault("CLAUDE_CODE_ATTRIBUTION_HEADER", "0")

# ---- Bash sandbox (install.sh --sandbox on|off -> PAAS_SANDBOX=on|off; unset: the "sandbox" key is left as it is) ----
# Claude Code's own sandbox (bubblewrap + socat on Linux) for every person: the shell commands Claude runs may write
# only in the person's home, /tmp and the folder they work in, and reach only the hosts below. Keys: code.claude.com/
# docs/en/sandbox-admin-config (checked against Claude Code 2.1.346). What this script wrote is kept in a record file
# beside the managed settings, so "off" removes exactly that and keeps anything root added inside "sandbox" by hand.
# docs/SANDBOX.md: why each entry, how to add a host (/etc/paas/sandbox-domains), RHEL 9 notes.
def _sandbox_block():
    from urllib.parse import urlsplit
    hosts = []

    def host(h, port=None):
        h = (h or "").strip().lower().strip("[]")
        if not h or not re.fullmatch(r"[a-z0-9.:_*-]+", h):
            return
        for x in [h] + ([f"{h}:{port}"] if port and h in ("localhost", "127.0.0.1", "::1") else []):
            if x not in hosts:                     # a loopback address is allowed per port (the proxy refuses it otherwise)
                hosts.append(x)

    def url(u):
        try:
            p = urlsplit(u.strip().strip("\"'"))
            host(p.hostname, p.port)
        except ValueError:
            pass
    # the model gateway(s): every profile's BASE_URL, and ANTHROPIC_BASE_URL from the managed settings (+ managed-settings.d)
    try:
        for f in sorted(os.listdir(models_dir)):
            if f.endswith(".env"):
                for m in re.finditer(r"^\s*BASE_URL=(\S+)", open(os.path.join(models_dir, f)).read(), re.M):
                    url(m.group(1))
    except OSError:
        pass
    d = os.path.join(os.path.dirname(path), "managed-settings.d")
    for f in [None] + (sorted(os.listdir(d)) if os.path.isdir(d) else []):
        try:
            e = s.get("env", {}) if f is None else json.load(open(os.path.join(d, f))).get("env", {}) if f.endswith(".json") else {}
        except (OSError, ValueError, AttributeError):
            continue
        if isinstance(e, dict) and isinstance(e.get("ANTHROPIC_BASE_URL"), str):
            url(e["ANTHROPIC_BASE_URL"])
    # the internal git host(s): /etc/paas/git/<host>.token and <host>__<group>__<project>.git.token
    try:
        for f in sorted(os.listdir(os.environ.get("PAAS_GIT_DIR", "/etc/paas/git"))):
            if f.endswith(".token"):
                host(f[:-len(".token")].split("__")[0].removesuffix(".git").rsplit(":", 1)[0])
    except OSError:
        pass
    for h in os.environ.get("PAAS_SANDBOX_HOSTS", "").split() + ["localhost", "127.0.0.1"]:   # install.sh --git-host
        host(h.rsplit(":", 1)[0] if h.count(":") == 1 else h)
    # root's own extra hosts (package mirrors ...), one per line, "host", "*.domain" or "127.0.0.1:8080"
    try:
        for line in open(os.environ.get("PAAS_SANDBOX_DOMAINS", "/etc/paas/sandbox-domains")):
            line = line.split("#", 1)[0].strip().lower()
            if line and re.fullmatch(r"[a-z0-9.:_*-]+", line) and line not in hosts:
                hosts.append(line)
    except OSError:
        pass
    git_net = ("push", "pull", "fetch", "clone", "ls-remote")
    return {
        "enabled": True,
        "failIfUnavailable": True,        # install.sh turns this on only after bwrap + socat passed its test
        "allowUnsandboxedCommands": False,  # no "retry outside the sandbox"; also makes Claude ignore repos' sandbox loosening
        "enableWeakerNestedSandbox": False, "enableWeakerNetworkIsolation": False, "allowNestedUserNamespaces": False,
        # Commands that cannot work inside: git's network commands (its credential helper reads /etc/paas/git), also
        # in the form paas-kit's rtk hook rewrites them to; the platform helpers (they write /opt/paas, ~/.claude
        # settings); containers (podman/docker need user namespaces and their own sockets). These run with the person's own rights, not as root.
        "excludedCommands": [f"{p}git {c} *" for p in ("", "rtk ") for c in git_net]
                            + ["paas-team *", "paas-market *", "paas-model *", "podman *", "docker *"],
        "filesystem": {
            "allowWrite": ["~", "/tmp"],    # + the folder Claude was started in and $TMPDIR (always writable)
            # files that run or configure things outside the sandbox later (login shell, git's helpers / hooks)
            "denyWrite": ["~/.bashrc", "~/.bash_profile", "~/.gitconfig"],
            # the person's git sign-in the gate keeps (paas-git-login): only git's own network commands (excluded
            # above, they run outside) read it, never a sandboxed command the model typed
            "denyRead": ["/run/paas/git-login"],
        },
        "network": {"allowManagedDomainsOnly": True, "allowedDomains": hosts,
                    "allowAllUnixSockets": False, "allowLocalBinding": False},
    }


def _strip(cur, ours):        # cur without what `ours` put there (scalars equal to ours, list items that are ours)
    out = {}
    for k, v in cur.items():
        o = ours.get(k)
        if isinstance(v, dict) and isinstance(o, dict):
            v = _strip(v, o)
            if v:
                out[k] = v
        elif isinstance(v, list) and isinstance(o, list):
            v = [x for x in v if x not in o]
            if v:
                out[k] = v
        elif k not in ours or v != o:
            out[k] = v
    return out


def _add(left, ours):         # ours over root's leftovers: our scalars win, lists keep root's extra items after ours
    out = dict(left)
    for k, o in ours.items():
        v = left.get(k)
        out[k] = _add(v, o) if isinstance(o, dict) and isinstance(v, dict) else \
            o + [x for x in v if x not in o] if isinstance(o, list) and isinstance(v, list) else o
    return out


sandbox_mode = os.environ.get("PAAS_SANDBOX", "").strip().lower()
if sandbox_mode in ("on", "off"):
    record = os.environ.get("PAAS_SANDBOX_RECORD", os.path.join(os.path.dirname(path), ".paas-sandbox.json"))
    try:
        prev = json.load(open(record))
    except (OSError, ValueError):
        prev = {}
    cur = s.get("sandbox") if isinstance(s.get("sandbox"), dict) else {}
    left = _strip(cur, prev)
    if sandbox_mode == "on":
        ours = _sandbox_block()
        s["sandbox"] = _add(left, ours)
        os.makedirs(os.path.dirname(record) or ".", exist_ok=True)
        with open(record, "w") as f:
            json.dump(ours, f, indent=2)
        os.chmod(record, 0o644)
        print(f"managed settings: Bash sandbox on (hosts: {', '.join(ours['network']['allowedDomains'])})")
    else:
        if left:
            s["sandbox"] = left
        else:
            s.pop("sandbox", None)
        if os.path.exists(record):
            os.remove(record)
            print("managed settings: Bash sandbox off")
# ---- end of the Bash sandbox block ----

os.makedirs(os.path.dirname(path), exist_ok=True)
tmp = path + ".new"
with open(tmp, "w") as f:
    json.dump(s, f, indent=2)
    f.write("\n")
os.chmod(tmp, 0o644)
os.replace(tmp, path)
print(f"managed settings: {path} (API key helper, model {s['model']})")
