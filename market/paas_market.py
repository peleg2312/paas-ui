#!/usr/bin/env python3
"""Offline marketplace of skills, agents and MCP servers on this VM: root publishes items, each user adds the ones
they want to their own ~/.claude (names stay as they are: /morning-check, not /pack:morning-check).

  paas market list [--json]              every item, and whether you have it (and an update for it)
  paas market search <words> [--json]    items whose name / description match
  paas market add <kind>/<name>...       e.g. skill/skill-creator agent/Explore plugin/presentations
  paas market remove <kind>/<name>...    only items added from the marketplace
  paas market update                     re-copy items root changed since you added them
  paas market enable|disable plugin/<n>  switch an added plugin on / off
  paas market defaults                   add the items every user starts with (new accounts get them at creation)
  paas market share <kind>/<name>... [--summary=<what it is for>] [--tags=a,b]
                                         put your own skill / agent into the marketplace for others (again = update);
                                         refused when it looks like it holds a token, key or password
  paas market mine [--json]              your own skills / agents: published, changed since, name taken
  paas market preview <kind>/<name> [--json]   what sharing it would take: files (2 MB in all, no binaries), secrets found
  paas market unshare <kind>/<name>...   take it out again (people who added it keep their copy)
  paas market new <kind> <name> [--local]   create a skill / agent / MCP server (JSON on stdin) and share it (--local: don't)
  paas market view <kind>/<name>         read any item before adding it (MCP: without its token)
  paas market show <kind>/<name>         print one you shared (skill / agent file; MCP: JSON without the token)
  paas market edit <kind>/<name>         replace it from stdin (same forms as show; MCP: a blank token keeps it), re-shared
  paas market connect <https://vm:3443> [<token>] [--fingerprint SHA256:..]   use another VM's marketplace (read-only; refreshed every 10 min)
  paas market pull | disconnect          refresh it now / back to this VM's own marketplace
  paas market connections [--json] [--fresh]   the MCP servers your Claude loads (your own, Marketplace items, team
                                         brain and other plugins), whether each needs a token, has yours, and answers
  paas market connect <server>           your own token for it, on stdin (also: mcp-connect); only for you
  paas market disconnect <server>        take your token out again (also: mcp-disconnect)
root only:
  paas market publish <dir> [--mcp mcp.json]   (re)build the marketplace from <dir>/skills and <dir>/agents (the
                                                           platform's market/ folder) and an MCP catalog
  paas market setup-mcp <name> <url> [shared|personal|none]  set where an MCP server is; the token: shared = one
                                                           for everyone (on stdin), personal = each person adds
                                                           their own when they add it, none = no token
  paas market setup-docs <https://vm:8443/mcp>              one docs item per team, docs-http-<team> (url ?team=<team>:
                                                           the team's library, general or its own, plus its knowledge);
                                                           the docs token on stdin
  paas market import-mcp [<item>=<your server>...]        set up the marketplace's MCP items from your own Claude's
                                                           servers of the same name (or the names you map)
  paas market source add <git-url|folder> [<name>]        another marketplace (e.g. a copy of anthropics/skills or
                                                           anthropics/claude-plugins-official): its skills, agents and
                                                           plugins show as their own section, ids <kind>/<name>@<source>
  paas market source list | sync [<name>] | remove <name>  list them / fetch them again / take one away
  paas market git setup <git-url> [--branch main] [--name paas] [--ca ca.pem] [--email-domain d]   keep the Marketplace in a git repository
                                                           laid out as a Claude Code plugin marketplace (push token on stdin,
                                                           or the one paas user git-token stored); people outside the VM
                                                           add it with /plugin marketplace add <git-url> (omp: omp plugin
                                                           marketplace add <git-url>)
  paas market git status [--json] | sync | off           where it is / pull + push now (a timer does it every 10 min) / stop

The marketplace is a folder (PAAS_MARKET, default /opt/paas/marketplace): items/skills/<name>/,
items/agents/<name>.md, items/mcp/<name>.json, index.json (kind, name, description, version) and defaults.json.
Other marketplaces (paas market source add) are copied into PAAS_SOURCES (default /opt/paas/plugin-sources/<name>/).
What you added is recorded in ~/.claude/paas-market.json; your own skills and agents are never touched.

  paas market rate <kind>/<name> up|down|clear   thumbs up / down for an item (list --json: users, up, down, mine)

Each item also carries "updated" (ISO time it last changed) and "by" (who shared it, the source, or "platform"): kept
in index.json (root's items), contrib/<user>/meta.json (shared ones: also the content hash published, for "changed since",
and the optional one-line summary and tags) and sources.json (sync time), so list stays cheap.
Usage and ratings need no daemon: <market>/feedback/ (1777, sticky) holds one <user>.json per person, written only by
that person: {"installed": [ids], "ratings": {id: 1 | -1}}. Files not owned by the user they are named after, and
anything that is not a plain file, are ignored.
"""
import getpass
import hashlib
import io
import json
import os
import pwd
import re
import shutil
import ssl
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

MARKET = os.environ.get("PAAS_MARKET", "/opt/paas/marketplace")
CLAUDE = os.path.expanduser("~/.claude")
STATE = os.path.join(CLAUDE, "paas-market.json")
KINDS = ("skill", "agent", "mcp")
# Claude Code plugins (commands, agents, skills, hooks together) from the brain's offline plugin marketplace
PLUGINS = os.environ.get("PAAS_PLUGINS", os.path.join(os.path.dirname(MARKET.rstrip("/")), "plugins"))
NAME = re.compile(r"^[a-z0-9][a-z0-9_.-]{0,60}$")
SNAME = re.compile(r"^[a-z0-9][a-z0-9_.-]{0,60}(@[a-z0-9][a-z0-9_.-]{0,40})?$")    # name or name@source
# another VM's marketplace (paas-market connect): a local copy of it, which list / add / update read
REMOTE_CFG = os.path.join(CLAUDE, "paas-market-remote.json")
REMOTE_CRT = os.path.join(CLAUDE, "paas-market-remote.crt")     # its certificate, pinned at connect
MIRROR = os.path.join(CLAUDE, "paas-market-mirror")
REMOTE = None
if "PAAS_MARKET" not in os.environ and os.path.exists(REMOTE_CFG):
    REMOTE = json.load(open(REMOTE_CFG))
    MARKET, PLUGINS = os.path.join(MIRROR, "marketplace"), os.path.join(MIRROR, "plugins")
# other marketplaces root added (paas-market source add); with another VM's marketplace, that VM's sources
SOURCES = os.environ.get("PAAS_SOURCES") or (os.path.join(MIRROR, "plugin-sources") if REMOTE
                                             else os.path.join(os.path.dirname(MARKET.rstrip("/")), "plugin-sources"))


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---", text or "", re.S)
    out = {}
    for line in (m.group(1) if m else "").splitlines():
        kv = re.match(r"^([\w-]+):\s*(.*)$", line)
        if kv:
            v = kv.group(2).strip()
            if v.startswith('"') and v.endswith('"'):
                try:
                    v = json.loads(v)
                except ValueError:
                    v = v[1:-1]
            out[kv.group(1)] = v.strip("'")
    return out


def digest(path):
    h = hashlib.sha256()
    if os.path.isdir(path):
        for root, dirs, files in sorted(os.walk(path)):
            dirs.sort()
            for f in sorted(files):
                p = os.path.join(root, f)
                h.update(os.path.relpath(p, path).encode())
                h.update(open(p, "rb").read())
    else:
        h.update(open(path, "rb").read())
    return h.hexdigest()[:12]


def item_path(kind, name, market=MARKET):
    return os.path.join(market, "items", {"skill": "skills", "agent": "agents", "mcp": "mcp"}[kind],
                        name + {"skill": "", "agent": ".md", "mcp": ".json"}[kind])


def load_index():
    """root's items (index.json) plus the skills and agents people shared (contrib/<user>/), marked with their author"""
    try:
        items = json.load(open(os.path.join(MARKET, "index.json")))
    except (OSError, ValueError):
        sys.exit(f"paas-market: no marketplace at {MARKET} (root runs: paas market publish)")
    items += plugin_items()
    taken = {(i["kind"], i["name"]) for i in items}
    git = git_status().get("url")
    for it in contrib_items():
        if (it["kind"], it["name"]) not in taken:
            taken.add((it["kind"], it["name"]))
            items.append({**it, **({"git": git_in(it["kind"], it["name"], it["author"], "")} if git else {})})
    names = {i["name"] for i in items}
    for it in git_items():                                 # what others put in the git marketplace (same name: ours wins)
        if it["name"] not in names:
            names.add(it["name"])
            items.append({**it, "git": "in git", **({"author": None} if it["by"] == "platform" else {})})
    return items


def plugin_market():
    try:
        return json.load(open(os.path.join(PLUGINS, ".claude-plugin", "marketplace.json")))
    except (OSError, ValueError):
        return {"name": "", "plugins": []}


def plugin_items():
    m = plugin_market()
    return [{"kind": "plugin", "name": p["name"], "description": p.get("description", ""), "author": None,
             "version": digest(os.path.join(PLUGINS, p["source"])), "path": os.path.join(PLUGINS, p["source"]),
             "updated": iso(newest_mtime(os.path.join(PLUGINS, p["source"]))), "by": "platform"}
            for p in m["plugins"] if os.path.isdir(os.path.join(PLUGINS, p["source"]))]


def plugin_records():
    """[{"id": "<name>@<marketplace>", "enabled": bool}] from Claude Code's own files: ~/.claude/plugins/installed_plugins.json
    (what is installed) and enabledPlugins in the managed and the user settings (what is on; installed and not named = on).
    None when the record is missing (then the claude command is asked)."""
    try:
        rec = json.load(open(os.path.join(CLAUDE, "plugins", "installed_plugins.json")))
    except (OSError, ValueError):
        return None
    on = {}
    for f in (os.path.join(CLAUDE, "settings.json"), "/etc/claude-code/managed-settings.json"):   # managed last: it wins
        try:
            on.update(json.load(open(f)).get("enabledPlugins") or {})
        except (OSError, ValueError, AttributeError):
            pass
    return [{"id": pid, "enabled": on.get(pid, True) is not False} for pid in (rec.get("plugins") or {})]


def installed_plugins():
    """{plugin id: enabled}: '<name>' for this VM's plugin marketplace, '<name>@<source>' for a source's, from Claude Code"""
    rows = plugin_records()
    if rows is None:
        r = claude_cmd("plugin", "list", "--json")
        try:
            rows = json.loads(r.stdout) if r.returncode == 0 else []
        except ValueError:
            rows = []
    to_id = {plugin_market()["name"]: ""} if plugin_market()["name"] else {}
    if git_market()["name"]:
        to_id.setdefault(git_market()["name"], "")
    for src in source_names():
        mk = source_market(src)["name"]
        if mk:
            to_id.setdefault(mk, "@" + src)
    out = {}
    for x in rows:
        name, _, mk = str(x.get("id", "")).rpartition("@")
        if mk in to_id:
            out[name + to_id[mk]] = bool(x.get("enabled"))
    return out


# ---------------------------------------------------------------------------
# Other marketplaces (sources): a git repository or folder copied to SOURCES/<name>/; read-only for users
# ---------------------------------------------------------------------------

def source_names():
    return sorted(n for n in os.listdir(SOURCES) if NAME.match(n) and os.path.isdir(os.path.join(SOURCES, n))) \
        if os.path.isdir(SOURCES) else []


def source_info():
    try:
        return json.load(open(os.path.join(SOURCES, "sources.json")))
    except (OSError, ValueError):
        return {}


def source_market(src):
    try:
        return json.load(open(os.path.join(SOURCES, src, ".claude-plugin", "marketplace.json")))
    except (OSError, ValueError):
        return {"name": "", "plugins": []}


def source_items():
    """every source's plugins (from .claude-plugin/marketplace.json) and every SKILL.md / agents/*.md in it"""
    out = []
    info = source_info()
    for src in source_names():
        base = os.path.join(SOURCES, src)
        mk = source_market(src)
        title = info.get(src, {}).get("title") or mk.get("name") or src
        common = {"author": None, "source": src, "source_title": title, "by": src, "updated": source_updated(info.get(src, {}))}
        for p in mk.get("plugins", []):
            if not NAME.match(str(p.get("name", ""))):
                continue
            local = isinstance(p.get("source"), str)          # {"source": "github", ...} needs the internet
            path = os.path.normpath(os.path.join(base, p["source"])) if local else ""
            ok = local and (path == base or path.startswith(base + os.sep)) and os.path.isdir(path)
            out.append({**common, "kind": "plugin", "name": f"{p['name']}@{src}", "description": p.get("description", ""),
                        "version": digest(path) if ok else "", "path": path, "offline": ok})
        seen = set()
        for root, dirs, files in sorted(os.walk(base)):
            dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d != "node_modules")
            if "SKILL.md" in files:
                fm = frontmatter(open(os.path.join(root, "SKILL.md"), errors="replace").read())
                n = str(fm.get("name") or os.path.basename(root)).lower()
                if NAME.match(n) and ("skill", n) not in seen:
                    seen.add(("skill", n))
                    out.append({**common, "kind": "skill", "name": f"{n}@{src}", "description": fm.get("description", ""),
                                "version": digest(root), "path": root})
            if os.path.basename(root) == "agents":
                for f in sorted(files):
                    fm = frontmatter(open(os.path.join(root, f), errors="replace").read()) if f.endswith(".md") else {}
                    n = str(fm.get("name") or "").lower()
                    if fm.get("description") and NAME.match(n) and ("agent", n) not in seen:
                        seen.add(("agent", n))
                        out.append({**common, "kind": "agent", "name": f"{n}@{src}", "description": fm["description"],
                                    "version": digest(os.path.join(root, f)), "path": os.path.join(root, f)})
    return out


def _fetch(origin, dst):
    """git clone (depth 1) or copy a folder into dst; nothing is run from it"""
    if os.path.isdir(origin):
        shutil.copytree(origin, dst, symlinks=True, ignore=shutil.ignore_patterns(".git"))
    elif re.match(r"^(https?|ssh|git)://\S+$|^[\w.-]+@[\w.-]+:\S+$", origin):
        r = subprocess.run(["git", "clone", "-q", "--depth", "1", "--", origin, dst], capture_output=True, text=True, timeout=600)
        if r.returncode:
            sys.exit(f"paas-market: git clone {origin}: {(r.stderr or r.stdout).strip()}")
        shutil.rmtree(os.path.join(dst, ".git"), ignore_errors=True)
    else:
        sys.exit(f"paas-market: {origin} is not a folder or a git URL (https://, ssh://, git@host:repo)")
    for root, dirs, files in os.walk(dst):                 # readable by everyone, writable by root only
        for n in dirs + files:
            p = os.path.join(root, n)
            if os.path.islink(p):
                os.remove(p)                                # no links out of the copy
            else:
                os.chmod(p, 0o755 if os.path.isdir(p) else 0o644)
    os.chmod(dst, 0o755)


def source_cmd(args):
    sub, rest = (args[0], args[1:]) if args else ("list", [])
    if sub == "list":
        info = source_info()
        items = source_items()
        for src in source_names():
            n = sum(1 for i in items if i["source"] == src)
            print(f"{src:<24} {n:>4} items  {info.get(src, {}).get('origin', '')}")
        return None if source_names() else print("no other marketplaces (root: paas market source add <git-url|folder>)")
    if os.geteuid() != 0:
        sys.exit("paas-market: only root adds, syncs and removes other marketplaces")
    info = source_info()
    if sub == "add":
        if not rest:
            sys.exit("usage: paas market source add <git-url|folder> [<name>]")
        origin = rest[0].rstrip("/")
        name = (rest[1] if len(rest) > 1 else re.sub(r"\.git$", "", re.split(r"[/:]", origin)[-1])).lower()
        name = re.sub(r"[^a-z0-9_.-]", "-", name).strip("-.")
        if not NAME.match(name) or name in info or os.path.exists(os.path.join(SOURCES, name)):
            sys.exit(f"paas-market: source name '{name}' is taken or not valid; give one: paas market source add {origin} <name>")
        todo = {name: os.path.abspath(origin) if os.path.isdir(origin) else origin}
    elif sub == "sync":
        todo = {n: info[n]["origin"] for n in (rest or sorted(info)) if n in info}
        if rest and set(rest) - set(todo):
            sys.exit(f"paas-market: no source {', '.join(sorted(set(rest) - set(todo)))}")
    elif sub == "remove":
        if not rest or rest[0] not in info:
            sys.exit("usage: paas market source remove <name>   (paas market source list)")
        shutil.rmtree(os.path.join(SOURCES, rest[0]), ignore_errors=True)
        info.pop(rest[0])
        json.dump(info, open(os.path.join(SOURCES, "sources.json"), "w"), indent=2)
        return print(f"removed source {rest[0]} (people who added its items keep their copy)")
    else:
        sys.exit("usage: paas market source add <git-url|folder> [<name>] | list | sync [<name>] | remove <name>")
    os.makedirs(SOURCES, mode=0o755, exist_ok=True)
    feedback_dir(create=True)
    for name, origin in todo.items():
        new = os.path.join(SOURCES, f".{name}.new")
        shutil.rmtree(new, ignore_errors=True)
        _fetch(origin, new)
        old = os.path.join(SOURCES, f".{name}.old")
        shutil.rmtree(old, ignore_errors=True)
        if os.path.exists(os.path.join(SOURCES, name)):
            os.rename(os.path.join(SOURCES, name), old)
        os.rename(new, os.path.join(SOURCES, name))
        shutil.rmtree(old, ignore_errors=True)
        info[name] = {**info.get(name, {}), "origin": origin, "synced": time.strftime("%Y-%m-%d %H:%M"), "updated": iso()}
        json.dump(info, open(os.path.join(SOURCES, "sources.json"), "w"), indent=2)
        os.chmod(os.path.join(SOURCES, "sources.json"), 0o644)
        n = sum(1 for i in source_items() if i["source"] == name)
        print(f"source {name}: {n} items from {origin}")


# ---------------------------------------------------------------------------
# The Marketplace in git: one git repository laid out as a standard Claude Code plugin marketplace
# (.claude-plugin/marketplace.json + plugins/<name>/), so people outside the VM add it like any other marketplace:
#   Claude Code:  /plugin marketplace add <url>      then  /plugin install <name>@<marketplace name>
#   omp:          omp plugin marketplace add <url>   then  omp plugin install <name>@<marketplace name>
# Every shared skill, agent and MCP server is wrapped as a plugin of its own (MCP tokens become ${NAME_TOKEN}
# placeholders: no token is ever committed). On the VM, root keeps one clone (GIT_CLONE) that everyone reads, and
# `paas-market git sync` (root timer every 10 min, and right after each Publish through the git-queue folder) pulls it,
# writes what people published here (contrib/<user>/) into it as commits by those people, and pushes. Plugins others
# added to the repository (on GitLab, from a laptop, from another VM) show in the Marketplace like any other item.
# Settings: /etc/paas/market/git.json {"url", "branch", "name"}; push access: the token root stored for the host or the
# repository (paas-user git-token, the same as for brains), or one given to `paas-market git setup` (root only).
# ---------------------------------------------------------------------------
GIT_CFG = os.environ.get("PAAS_MARKET_GIT_CFG", "/etc/paas/market/git.json")
GIT_CLONE = os.environ.get("PAAS_MARKET_GIT", "/opt/paas/market-git")
GIT_TOKENS = os.environ.get("PAAS_MARKET_GIT_TOKENS", os.path.join(os.path.dirname(GIT_CFG), "git"))   # root only
GIT_HELPER = os.environ.get("PAAS_GIT_CREDENTIAL", "/opt/paas/bin/paas-git-credential")
GIT_URL = re.compile(r"^(https?|ssh|git)://\S+$|^[\w.-]+@[\w.-]+:\S+$|^/\S+$")


def git_status():
    """what everyone may read about the git marketplace (no secrets): <market>/git-status.json, written by root's sync"""
    return read_json(os.path.join(MARKET, "git-status.json"), {}) if not REMOTE else {}


def git_on():
    return bool(git_status().get("url")) and os.path.isfile(os.path.join(GIT_CLONE, ".claude-plugin", "marketplace.json"))


def git_market():
    return read_json(os.path.join(GIT_CLONE, ".claude-plugin", "marketplace.json"), {"name": "", "plugins": []}) if git_on() \
        else {"name": "", "plugins": []}


def git_plugin_dir(entry):
    src = entry.get("source") if isinstance(entry, dict) else None
    if not isinstance(src, str) or not NAME.match(str(entry.get("name", ""))):
        return ""
    base = os.path.realpath(GIT_CLONE)
    p = os.path.realpath(os.path.join(base, src))
    return p if p.startswith(base + os.sep) and os.path.isdir(p) else ""


def git_items():
    """the git marketplace's plugins: one that wraps a single skill / agent / MCP server (written by paas-market, or laid
    out the same way by hand) is listed as that item, anything else as a plugin"""
    out = []
    for e in git_market().get("plugins", []):
        d = git_plugin_dir(e)
        if not d:
            continue
        pj = read_json(os.path.join(d, ".claude-plugin", "plugin.json"), {})
        paas = paas_of(d)
        name = e["name"]
        kind, path = "plugin", d
        for k, p in (("skill", os.path.join(d, "skills", name, "SKILL.md")), ("agent", os.path.join(d, "agents", name + ".md")),
                     ("mcp", os.path.join(d, ".mcp.json"))):
            if paas.get("kind") == k and os.path.isfile(p):
                kind, path = k, os.path.dirname(p) if k == "skill" else p
        a = pj.get("author") or e.get("author") or {}
        by = str(paas.get("by") or (a.get("name") if isinstance(a, dict) else a) or "git")
        desc = str(e.get("description") or pj.get("description") or "")
        out.append({"kind": kind, "name": name, "description": desc, "version": digest(path), "path": path, "git": True,
                    "author": by if kind != "plugin" else None, "by": by, "updated": str(paas.get("updated") or iso(newest_mtime(d))),
                    **({"summary": paas["summary"]} if paas.get("summary") else {}),
                    **({"tags": pj["keywords"][:8]} if isinstance(pj.get("keywords"), list) and pj["keywords"] else {}),
                    **({"offline": True} if kind == "plugin" else {})})
    return out


def paas_of(d):
    """what paas market knows about a plugin of the git marketplace, kept beside plugin.json (Claude Code ignores it):
    .claude-plugin/paas.json {"kind": skill|agent|mcp, "by": who published it, "vm": where, "hash", "updated", "summary"}"""
    m = read_json(os.path.join(d, ".claude-plugin", "paas.json"), {})
    return m if isinstance(m, dict) else {}


def mcp_entry(path):
    """an MCP item as {"description", "token", "server"}: the marketplace's own form, or a plugin's .mcp.json
    ({"mcpServers": {name: cfg}}) where a ${...} token in a header means each person gives their own"""
    d = read_json(path, {})
    if "mcpServers" not in d:
        return d
    servers = d.get("mcpServers") or {}
    cfg = dict(next(iter(servers.values()), {})) if servers else {}
    personal = any("${" in str(v) for v in (cfg.get("headers") or {}).values())
    cfg.pop("headers", None)
    pj = read_json(os.path.join(os.path.dirname(path), ".claude-plugin", "plugin.json"), {})
    return {"description": pj.get("description", ""), "token": "personal" if personal else "none", "server": cfg}


def git_kick():
    """ask root's sync to run now (a file named after you in <market>/git-queue; the paas-market-git.path unit sees it)"""
    q = os.path.join(MARKET, "git-queue")
    if REMOTE or not git_status().get("url") or not os.path.isdir(q):
        return
    try:
        open(os.path.join(q, me_name()), "w").close()
    except OSError:
        pass


def git_in(kind, name, me, h):
    """'' / 'pending' / 'in git': is your published <kind>/<name> (content hash h) in the git marketplace yet"""
    if not git_status().get("url"):
        return ""
    pj = read_json(os.path.join(GIT_CLONE, "plugins", name, ".claude-plugin", "plugin.json"), {})
    paas = paas_of(os.path.join(GIT_CLONE, "plugins", name))
    return "in git" if paas.get("by") == me and paas.get("kind") == kind and (not h or paas.get("hash") == h) else "pending"


def git_taken(name, me):
    """who has plugin <name> in the git marketplace when it is not your own item ("" = free or yours): plugin names are
    one namespace there, whatever kind they wrap"""
    for e in git_market().get("plugins", []):
        if e.get("name") == name:
            pj = read_json(os.path.join(git_plugin_dir(e) or "/nonexistent", ".claude-plugin", "plugin.json"), {})
            paas = paas_of(git_plugin_dir(e) or "/nonexistent")
            if paas.get("by") == me and paas.get("vm") == os.uname().nodename.split(".")[0]:
                return ""
            a = pj.get("author") or e.get("author") or {}
            return str(paas.get("by") or (a.get("name") if isinstance(a, dict) else a) or "someone in git")
    return ""


def _git(*args, cwd=GIT_CLONE, check=True, timeout=300):
    cfg = read_json(GIT_CFG, {})
    pre = ["-c", "credential.interactive=never", "-c", "core.askPass=true"]
    for d in (GIT_TOKENS, os.environ.get("PAAS_GIT_DIR", "/etc/paas/git")):   # the marketplace's own token first
        if os.path.isdir(d) and os.access(GIT_HELPER, os.X_OK):
            pre += ["-c", f"credential.helper=!PAAS_GIT_DIR={d} {GIT_HELPER}"]
    if cfg.get("ca"):
        pre += ["-c", f"http.sslCAInfo={cfg['ca']}"]
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_SSH_COMMAND": os.environ.get("GIT_SSH_COMMAND", "ssh -o BatchMode=yes")}
    r = subprocess.run(["git", *pre, *args], cwd=cwd, capture_output=True, text=True, timeout=timeout, env=env)
    if check and r.returncode:
        raise RuntimeError(f"git {args[0]}: {(r.stderr or r.stdout).strip()[-600:]}")
    return r


def _mcp_for_git(name, entry):
    """the .mcp.json committed for an MCP item: no token, ever (a header becomes ${NAME_TOKEN}, an env value ${KEY})"""
    cfg = json.loads(json.dumps(entry.get("server") or {}))
    var = re.sub(r"[^A-Z0-9]", "_", name.upper()) + "_TOKEN"
    if cfg.get("headers") or token_mode(entry) in ("shared", "personal"):
        cfg["headers"] = {"Authorization": "Bearer ${" + var + "}"}
    if isinstance(cfg.get("env"), dict):
        cfg["env"] = {k: "${" + re.sub(r"[^A-Za-z0-9_]", "_", k) + "}" for k in cfg["env"]}
    if "HOST" in str(cfg.get("url", "")):
        cfg["url"] = cfg["url"].replace("HOST", "${PAAS_HOST}")
    return {"mcpServers": {name: cfg}}


STAGE_MAX = 64 << 20                                        # what one person's shared items may add up to


def _send_files(src, out):
    """every readable regular file under src as a tar stream (run as the person it belongs to)"""
    left = STAGE_MAX
    with tarfile.open(fileobj=out, mode="w|") as t:
        for root, dirs, files in os.walk(src):
            dirs.sort()
            for n in sorted(files):
                p = os.path.join(root, n)
                try:
                    fd = os.open(p, os.O_RDONLY | os.O_NONBLOCK)
                    with os.fdopen(fd, "rb") as f:
                        st = os.fstat(fd)
                        if not stat.S_ISREG(st.st_mode) or st.st_size > left:
                            continue
                        data = f.read(st.st_size)
                except OSError:
                    continue
                left -= len(data)
                m = tarfile.TarInfo(os.path.relpath(p, src))
                m.size, m.mtime = len(data), int(st.st_mtime)
                t.addfile(m, io.BytesIO(data))


def stage_contrib(dest):
    """copy what people shared (contrib/<user>/, only folders that user owns) to dest, each folder read with that
    person's own rights: they can put a link to any path in it, and what root read through one would be pushed to git"""
    base = os.path.join(MARKET, "contrib")
    for user in sorted(os.listdir(base)) if os.path.isdir(base) else []:
        src = os.path.join(base, user)
        try:
            st = os.lstat(src)
            pw = pwd.getpwuid(st.st_uid)
        except (OSError, KeyError):
            continue
        if not stat.S_ISDIR(st.st_mode) or pw.pw_name != user:
            continue                                       # a folder not owned by the person it is named after
        r, w = os.pipe()
        pid = os.fork()
        if not pid:
            code = 1
            try:
                os.close(r)
                os.initgroups(user, pw.pw_gid)
                os.setgid(pw.pw_gid)
                os.setuid(pw.pw_uid)
                with os.fdopen(w, "wb") as out:
                    _send_files(src, out)
                code = 0
            finally:
                os._exit(code)
        os.close(w)
        bad = None
        with os.fdopen(r, "rb") as f:
            try:
                with tarfile.open(fileobj=f, mode="r|") as t:
                    for m in t:
                        p = os.path.join(dest, user, m.name)
                        os.makedirs(os.path.dirname(p), exist_ok=True)
                        with open(p, "wb") as o:
                            shutil.copyfileobj(t.extractfile(m), o)
                        os.utime(p, (m.mtime, m.mtime))
            except tarfile.TarError as e:
                bad = e
        if os.waitpid(pid, 0)[1] or bad:                   # never go on with half: a missing item would be removed from git
            raise RuntimeError(f"cannot read the items {user} shared ({src})")


def git_wanted(contrib):
    """{plugin name: (kind, author, source path, description, extra)}: what this VM puts in git: every item people
    published here (contrib: the copy stage_contrib made) and root's skills and agents"""
    want = {}
    for it in contrib_items(contrib):
        want.setdefault(it["name"], it)
    for it in read_json(os.path.join(MARKET, "index.json"), []):
        if isinstance(it, dict) and it.get("kind") in ("skill", "agent") and it.get("name") not in want:
            want[it["name"]] = {**it, "author": "platform", "path": item_path(it["kind"], it["name"])}
    return want


def git_export(cfg, host, contrib):
    """write the wanted items into the clone; returns ({plugin: author} changed, [conflicts])"""
    mkf = os.path.join(GIT_CLONE, ".claude-plugin", "marketplace.json")
    mk = read_json(mkf, {})
    mk.setdefault("name", cfg.get("name") or "paas")
    mk.setdefault("owner", {"name": cfg.get("owner") or "paas-ui"})
    mk.setdefault("metadata", {"description": "Skills, agents and MCP servers shared on paas-ui"})
    plugins = [p for p in mk.get("plugins", []) if isinstance(p, dict) and p.get("name")]
    by_name = {p["name"]: p for p in plugins}
    renames = mk.get("renames") if isinstance(mk.get("renames"), dict) else {}
    want, changed, conflicts = git_wanted(contrib), {}, []
    pdir = os.path.join(GIT_CLONE, "plugins")
    # ours from before: plugins this VM wrote (paas.vm == host); gone from the VM -> gone from git
    for n in sorted(os.listdir(pdir)) if os.path.isdir(pdir) else []:
        pj = read_json(os.path.join(pdir, n, ".claude-plugin", "plugin.json"), {})
        paas = paas_of(os.path.join(pdir, n))
        if paas.get("vm") == host and n not in want:
            shutil.rmtree(os.path.join(pdir, n))
            by_name.pop(n, None)
            renames[n] = None                              # Claude Code drops it for people who installed it
            changed[n] = paas.get("by") or "paas-market"
    for n, it in sorted(want.items()):
        d = os.path.join(pdir, n)
        pj = read_json(os.path.join(d, ".claude-plugin", "plugin.json"), {})
        paas = paas_of(d)
        theirs = (os.path.exists(d) and paas.get("vm") != host) or (n in by_name and not os.path.exists(d))
        if theirs:
            if it["author"] != "platform":                 # another VM's copy of the platform's own skills: fine
                conflicts.append(f"{it['kind']}/{n}: the git marketplace already has a plugin '{n}' from someone else")
            continue
        kind, src = it["kind"], it["path"]
        meta = meta_entry(contrib_meta(contrib, it["author"]).get(f"{kind}/{n}")) \
            if it["author"] != "platform" else {"summary": "", "tags": [], "updated": "", "hash": ""}
        h = (meta.get("hash") if kind != "mcp" else "") or digest(src)     # the hash Publish shows ("changed since")
        desc = it.get("description") or ""
        if kind == "mcp":
            desc = mcp_entry(src).get("description") or desc
        new_pj = {"name": n, "description": desc, "author": {"name": it["author"]},
                  **({"keywords": meta["tags"]} if meta.get("tags") else {})}
        new_paas = {"kind": kind, "by": it["author"], "vm": host, "hash": h,
                    "updated": meta.get("updated") or it.get("updated") or iso(),
                    **({"summary": meta["summary"]} if meta.get("summary") else {})}
        entry = {"name": n, "source": f"./plugins/{n}", "description": desc, "author": {"name": it["author"]},
                 "category": kind, **({"keywords": meta["tags"]} if meta.get("tags") else {})}
        if paas.get("hash") == h and pj.get("description") == desc and pj.get("keywords") == new_pj.get("keywords") \
                and paas.get("summary") == new_paas.get("summary") and by_name.get(n) == entry:
            continue                                       # unchanged
        tmp = os.path.join(pdir, f".{n}.new")
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(os.path.join(tmp, ".claude-plugin"))
        if kind == "skill":
            shutil.copytree(src, os.path.join(tmp, "skills", n), symlinks=False,
                            ignore=shutil.ignore_patterns(".*", "__pycache__", "node_modules", *SKIP_FILES))
        elif kind == "agent":
            os.makedirs(os.path.join(tmp, "agents"))
            shutil.copy(src, os.path.join(tmp, "agents", n + ".md"))
        else:
            json.dump(_mcp_for_git(n, mcp_entry(src)), open(os.path.join(tmp, ".mcp.json"), "w"), indent=2)
        json.dump(new_pj, open(os.path.join(tmp, ".claude-plugin", "plugin.json"), "w"), indent=2)
        json.dump(new_paas, open(os.path.join(tmp, ".claude-plugin", "paas.json"), "w"), indent=2)
        shutil.rmtree(d, ignore_errors=True)
        os.rename(tmp, d)
        by_name[n] = entry
        renames.pop(n, None)
        changed[n] = it["author"]
    mk["plugins"] = sorted(by_name.values(), key=lambda p: p["name"])
    if renames:
        mk["renames"] = renames
    old = read_json(mkf, None)
    if old != mk:
        os.makedirs(os.path.dirname(mkf), exist_ok=True)
        json.dump(mk, open(mkf, "w"), indent=2)
        open(mkf, "a").write("\n")
    readme = os.path.join(GIT_CLONE, "README.md")
    if not os.path.exists(readme):
        open(readme, "w").write(GIT_README.format(url=cfg["url"], name=mk["name"]))
    return changed, conflicts


GIT_README = """# {name}: shared skills, agents and MCP servers

A Claude Code plugin marketplace, kept up to date by paas-ui (people publish from its Marketplace tab). Each skill,
agent and MCP server is a plugin of its own under `plugins/`.

## Use it outside the VM

Claude Code:

    /plugin marketplace add {url}
    /plugin install <name>@{name}

omp (Oh My Pi):

    omp plugin marketplace add {url}
    omp plugin install <name>@{name}

An MCP server that needs a token reads it from an environment variable named in its `.mcp.json`
(for example `MY_SERVER_TOKEN`): set it before you start. No token is ever stored here.

## Add something

Publish it from the paas-ui Marketplace tab (Publish), or add a folder under `plugins/` and an entry in
`.claude-plugin/marketplace.json` here (`claude plugin validate .` checks it).
"""


def git_sync(quiet=False):
    """root: pull the git marketplace, write this VM's published items into it, push; status into <market>/git-status.json"""
    if os.geteuid() != 0:
        sys.exit("paas-market: only root syncs the git marketplace (it runs by itself every 10 minutes)")
    cfg = read_json(GIT_CFG, {})
    if not cfg.get("url"):
        return None if quiet else print("no git marketplace set up (paas market git setup <url>)")
    import fcntl
    lock = open(os.path.join(os.path.dirname(GIT_CLONE.rstrip("/")) or "/", ".paas-market-git.lock"), "w")
    fcntl.flock(lock, fcntl.LOCK_EX)
    q = os.path.join(MARKET, "git-queue")
    for f in os.listdir(q) if os.path.isdir(q) else []:     # asked before now: this run covers it
        try:
            os.remove(os.path.join(q, f))
        except OSError:
            pass
    host = os.uname().nodename.split(".")[0]
    branch = cfg.get("branch") or "main"
    st = {**git_status(), "url": cfg["url"], "branch": branch, "error": "", "conflicts": []}
    try:
        if not os.path.isdir(os.path.join(GIT_CLONE, ".git")):
            os.makedirs(GIT_CLONE, exist_ok=True)
            _git("init", "-q")
        _git("remote", "remove", "origin", check=False)
        _git("remote", "add", "origin", cfg["url"])
        pushed = False
        for attempt in range(3):
            heads = _git("ls-remote", "--heads", "origin", branch, timeout=120).stdout.strip()
            if heads:
                _git("fetch", "-q", "--depth", "50", "origin", branch)
                _git("checkout", "-q", "-B", branch, "FETCH_HEAD")
                _git("reset", "-q", "--hard", "FETCH_HEAD")
            else:                                          # an empty repository (or a new branch): the first commit is ours
                _git("checkout", "-q", "--orphan", branch, check=False)
                _git("rm", "-rqf", "--cached", ".", check=False)
            _git("clean", "-qfdx")
            with tempfile.TemporaryDirectory(prefix="paas-market-") as contrib:
                stage_contrib(contrib)
                changed, conflicts = git_export(cfg, host, contrib)
            st["conflicts"] = conflicts
            if not _git("status", "--porcelain").stdout.strip():
                break
            ident = ["-c", f"user.name=paas-market ({host})", "-c", f"user.email=paas-market@{host}"]
            mail = cfg.get("email_domain") or host
            for n, who in sorted(changed.items()):
                _git("add", "-A", "--", f"plugins/{n}")
                if _git("diff", "--cached", "--quiet", check=False).returncode:
                    gone = not os.path.isdir(os.path.join(GIT_CLONE, "plugins", n))
                    _git(*ident, "commit", "-q", "--author", f"{who} <{who}@{mail}>",
                         "-m", f"{'Remove' if gone else 'Publish'} {n} ({who}, from paas-ui on {host})")
            _git("add", "-A")
            if _git("diff", "--cached", "--quiet", check=False).returncode:
                _git(*ident, "commit", "-q", "-m", "Update the marketplace catalog")
            r = _git("push", "-q", "origin", f"HEAD:refs/heads/{branch}", check=False)
            if r.returncode == 0:
                pushed = True
                break
            if attempt == 2 or not re.search(r"rejected|fetch first|non-fast-forward|stale info", r.stderr or "", re.I):
                raise RuntimeError(f"git push: {(r.stderr or r.stdout).strip()[-600:]}")
        st["commit"] = _git("rev-parse", "--short", "HEAD", check=False).stdout.strip()
        st["synced"] = iso()
        st["name"] = read_json(os.path.join(GIT_CLONE, ".claude-plugin", "marketplace.json"), {}).get("name", "")
        if pushed:
            st["pushed"] = iso()
    except (RuntimeError, OSError, subprocess.TimeoutExpired) as e:
        st["error"] = str(e)
    for root, dirs, files in os.walk(GIT_CLONE):           # everyone reads the clone (it holds no secrets)
        dirs[:] = [x for x in dirs if x != ".git"]
        for n in dirs + files:
            p = os.path.join(root, n)
            if not os.path.islink(p):
                os.chmod(p, 0o755 if os.path.isdir(p) else 0o644)
    os.chmod(GIT_CLONE, 0o755)
    tmp = os.path.join(MARKET, "git-status.json.tmp")
    json.dump(st, open(tmp, "w"), indent=1)
    os.chmod(tmp, 0o644)
    os.replace(tmp, os.path.join(MARKET, "git-status.json"))
    if st["error"]:
        sys.exit(f"paas-market: git marketplace: {st['error']}")
    if not quiet:
        print(f"git marketplace {st['name']} at {cfg['url']} ({branch}): {st['commit']}"
              + "".join(f"\n  not published: {c}" for c in st["conflicts"]))


def _systemctl(*args):
    try:
        subprocess.run(["systemctl", *args], capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        pass


def git_cmd(args):
    sub, rest = (args[0], args[1:]) if args else ("status", [])
    if sub == "status":
        st = git_status()
        if "--json" in rest:
            mk = git_market()
            st = {**st, "on": git_on(), "plugins": len(mk.get("plugins", []))}
            return print(json.dumps(st))
        if not st.get("url"):
            return print("no git marketplace (root: paas market git setup <url> [--branch main] [--name paas])")
        print(f"{st['url']} ({st.get('branch')}), marketplace '{st.get('name', '')}', commit {st.get('commit', '-')}, "
              f"synced {st.get('synced', 'never')}" + (f"\nerror: {st['error']}" if st.get("error") else "")
              + "".join(f"\n  not published: {c}" for c in st.get("conflicts", [])))
        return None
    if os.geteuid() != 0:
        sys.exit("paas-market: only root sets up the git marketplace")
    if sub == "sync":
        return git_sync()
    if sub == "off":
        if os.path.exists(GIT_CFG):
            os.remove(GIT_CFG)
        st = os.path.join(MARKET, "git-status.json")
        if os.path.exists(st):
            os.remove(st)
        _systemctl("disable", "-q", "--now", "paas-market-git.timer", "paas-market-git.path")
        return print(f"git marketplace off (the repository and {GIT_CLONE} are left as they are)")
    if sub != "setup" or not rest or not GIT_URL.match(rest[0]):
        sys.exit("usage: paas market git setup <https://gitlab.example/group/marketplace.git> [--branch main] [--name paas]\n"
                 "                          [--ca /path/ca.pem]   (a token that may push: on stdin, or stored earlier with\n"
                 "                          paas user git-token <host>/<group>/<project>.git)\n"
                 "       paas market git status [--json] | sync | off")
    url = rest[0]
    o = {k.replace("-", "_"): rest[rest.index(f"--{k}") + 1] for k in ("branch", "name", "ca", "email-domain") if f"--{k}" in rest[1:-1]}
    if o.get("name") and not NAME.match(o["name"]):
        sys.exit("paas-market: --name: lower-case letters, digits, dashes (people type it: /plugin install x@<name>)")
    if o.get("branch") and not re.match(r"^[\w./-]{1,100}$", o["branch"]):
        sys.exit("paas-market: --branch: a branch name")
    old = read_json(GIT_CFG, {})
    if old.get("url") != url and os.path.isdir(GIT_CLONE):
        shutil.rmtree(GIT_CLONE)                           # another repository: start a fresh clone
    os.makedirs(os.path.dirname(GIT_CFG), exist_ok=True)
    write_private_json(GIT_CFG, {**{k: v for k, v in old.items() if k in ("branch", "name", "ca", "email_domain")},
                                 "url": url, **o})
    os.chmod(GIT_CFG, 0o640)
    tok = "" if sys.stdin.isatty() else sys.stdin.read().strip()
    m = re.match(r"^https?://(?:[^@/]+@)?([^/]+)", url)
    if tok and m:                                          # root only: never readable by the people on the VM
        os.makedirs(GIT_TOKENS, mode=0o700, exist_ok=True)
        os.chmod(GIT_TOKENS, 0o700)
        p = os.path.join(GIT_TOKENS, m.group(1).lower() + ".token")
        fd = os.open(p + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        os.write(fd, (tok.splitlines()[0] + "\n").encode())
        os.close(fd)
        os.replace(p + ".tmp", p)
    q = os.path.join(MARKET, "git-queue")
    os.makedirs(q, exist_ok=True)
    os.chmod(q, 0o1733)                                    # anyone drops a file, nobody lists or removes others'
    try:                                                   # no inherited group ACL: it would take the write away
        subprocess.run(["setfacl", "-b", q], capture_output=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        pass
    _systemctl("enable", "-q", "--now", "paas-market-git.timer", "paas-market-git.path")
    git_sync()


def contrib_meta(base, user):
    m = read_json(os.path.join(base, user, "meta.json"), {})
    return m if isinstance(m, dict) else {}


def contrib_items(base=None):
    """what people shared. Their folders are theirs to fill: an item that cannot be read or parsed is left out, it never
    stops the list for everyone else"""
    out = []
    base = base or os.path.join(MARKET, "contrib")
    for user in sorted(os.listdir(base)) if os.path.isdir(base) else []:
        meta = contrib_meta(base, user)
        for kind, sub, ext in (("skill", "skills", ""), ("agent", "agents", ".md"), ("mcp", "mcp", ".json")):
            d = os.path.join(base, user, sub)
            try:
                names = sorted(os.listdir(d))
            except OSError:
                continue
            for n in names:
                p = os.path.join(d, n)
                f = os.path.join(p, "SKILL.md") if kind == "skill" else p
                if not n.endswith(ext) or not os.path.isfile(f):
                    continue
                try:
                    desc = json.load(open(f)).get("description", "") if kind == "mcp" else frontmatter(open(f).read()).get("description", "")
                    version = digest(p)
                except (OSError, ValueError, AttributeError):
                    continue
                name = n[:-len(ext)] if ext else n
                m = meta_entry(meta.get(f"{kind}/{name}"))
                out.append({"kind": kind, "name": name, "description": desc, "version": version, "author": user, "path": p,
                            "by": user, "updated": m["updated"] or iso(newest_mtime(p)),
                            **({"summary": m["summary"]} if m["summary"] else {}), **({"tags": m["tags"]} if m["tags"] else {})})
    return out


def iso(t=None):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() if t is None else t))


def newest_mtime(path):
    """the newest mtime of a file, or of the files in a folder"""
    try:
        if not os.path.isdir(path):
            return os.path.getmtime(path)
        return max([os.path.getmtime(path)] + [os.lstat(os.path.join(r, f)).st_mtime for r, _, fs in os.walk(path) for f in fs])
    except OSError:
        return 0


def read_json(path, default):
    try:
        return json.load(open(path))
    except (OSError, ValueError):
        return default


def source_updated(info):
    """when root last synced a source (older sources.json: only "synced", local time)"""
    if info.get("updated"):
        return info["updated"]
    try:
        return iso(time.mktime(time.strptime(info.get("synced", ""), "%Y-%m-%d %H:%M")))
    except ValueError:
        return ""


def meta_entry(v):
    """one contrib/<user>/meta.json entry: an older plain time string, or {updated, hash, summary, tags}"""
    v = v if isinstance(v, dict) else {"updated": v} if isinstance(v, str) else {}
    tags = v.get("tags") if isinstance(v.get("tags"), list) else []
    return {"updated": str(v.get("updated") or ""), "hash": str(v.get("hash") or ""), "summary": str(v.get("summary") or "")[:200],
            "tags": [str(t)[:30] for t in tags][:8]}


def shared_meta(mine, key, when, extra=None):
    """contrib/<you>/meta.json: {"<kind>/<name>": {"updated": time shared, "hash": content hash of what was published,
    "summary": one line "what it's for", "tags": [..]}}; when None: forget it. extra: the fields to set (others are kept)"""
    p = os.path.join(mine, "meta.json")
    meta = read_json(p, {})
    if when:
        meta[key] = {**meta_entry(meta.get(key)), **(extra or {}), "updated": when}
    else:
        meta.pop(key, None)
    json.dump(meta, open(p + ".tmp", "w"), indent=1)
    os.replace(p + ".tmp", p)


# ---------------------------------------------------------------------------
# Usage and ratings: <market>/feedback/<user>.json, each written by that person only (no daemon)
# ---------------------------------------------------------------------------

def me_name():
    """the account really running this (not $USER, which anyone can set)"""
    return pwd.getpwuid(os.geteuid()).pw_name


def feedback_dir(create=False):
    """<market>/feedback, made world-writable with the sticky bit (like /tmp) by root, or lazily when it can be"""
    d = os.path.join(MARKET, "feedback")
    if (create or not os.path.isdir(d)) and not REMOTE and os.access(MARKET, os.W_OK):
        try:
            os.makedirs(d, exist_ok=True)
            if os.stat(d).st_uid == os.geteuid():
                os.chmod(d, 0o1777)
        except OSError:
            pass
    return d


def _fb_file(user):
    return os.path.join(feedback_dir(), user + ".json") if re.match(r"^[^/\x00.][^/\x00]{0,200}$", user) else None


def read_feedback(path, uid):
    """one person's feedback file, or None when it is not a plain file owned by uid"""
    try:
        fd = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
    except OSError:
        return None
    try:
        st = os.fstat(fd)
        if not (st.st_mode & 0o170000 == 0o100000 and st.st_uid == uid and st.st_size < 1 << 20):
            return None
        d = json.loads(os.read(fd, st.st_size + 1))
    except (OSError, ValueError):
        return None
    finally:
        os.close(fd)
    return d if isinstance(d, dict) else None


def my_feedback():
    p = _fb_file(me_name())
    d = (read_feedback(p, os.geteuid()) if p else None) or {}
    inst = d.get("installed") if isinstance(d.get("installed"), list) else []
    rat = d.get("ratings") if isinstance(d.get("ratings"), dict) else {}
    return {"installed": [str(i) for i in inst], "ratings": {str(k): v for k, v in rat.items() if v in (1, -1)}}


def save_feedback(fb):
    """write your own file: a new temp file, renamed over it (a link someone planted is replaced, never followed)"""
    p = _fb_file(me_name())
    if REMOTE or not p or not os.path.isdir(os.path.dirname(p)) or not os.access(os.path.dirname(p), os.W_OK):
        return
    tmp = os.path.join(os.path.dirname(p), f".{me_name()}.{os.getpid()}.tmp")
    try:
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0), 0o644)
        with os.fdopen(fd, "w") as f:
            os.fchmod(f.fileno(), 0o644)
            json.dump({"installed": sorted(set(fb["installed"]))[:5000], "ratings": dict(list(fb["ratings"].items())[:5000])}, f)
        os.replace(tmp, p)
    except OSError:
        try:
            os.remove(tmp)
        except OSError:
            pass


def note_installed(key, have):
    """add / remove one id in your installed list"""
    fb = my_feedback()
    s = set(fb["installed"])
    if (key in s) != have:
        fb["installed"] = sorted(s | {key} if have else s - {key})
        save_feedback(fb)


def feedback_counts():
    """{id: [users, up, down]} over every valid file"""
    d = os.path.join(MARKET, "feedback")
    out, uids = {}, {}
    try:
        entries = list(os.scandir(d))
    except OSError:
        return out
    for e in entries:
        if not e.name.endswith(".json") or e.name.startswith(".") or not e.is_file(follow_symlinks=False):
            continue
        user = e.name[:-5]
        if user not in uids:
            try:
                uids[user] = pwd.getpwnam(user).pw_uid
            except KeyError:
                uids[user] = None
        if uids[user] is None:
            continue
        fb = read_feedback(e.path, uids[user])
        if not fb:
            continue
        inst = fb.get("installed") if isinstance(fb.get("installed"), list) else []
        for i in set(map(str, inst)):
            out.setdefault(i, [0, 0, 0])[0] += 1
        rat = fb.get("ratings") if isinstance(fb.get("ratings"), dict) else {}
        for i, v in rat.items():
            if v in (1, -1):
                out.setdefault(str(i), [0, 0, 0])[1 if v == 1 else 2] += 1
    return out


def rate(kind, name, vote):
    if vote not in ("up", "down", "clear"):
        sys.exit("usage: paas market rate <kind>/<name> up|down|clear")
    key = f"{kind}/{name}"
    known = {f"{i['kind']}/{i['name']}" for i in load_index() + source_items() + team_plugin_items()}
    if key not in known and not (kind == "plugin" and name.startswith("brain-")):
        sys.exit(f"paas-market: {key} is not in the marketplace")
    p = _fb_file(me_name())
    if REMOTE or not p or not os.access(os.path.dirname(p), os.W_OK):
        sys.exit("paas-market: ratings are not open here (root runs paas market publish to make the feedback folder)")
    fb = my_feedback()
    if vote == "clear":
        fb["ratings"].pop(key, None)
    else:
        fb["ratings"][key] = 1 if vote == "up" else -1
    save_feedback(fb)
    if (read_feedback(p, os.geteuid()) or {}).get("ratings", {}).get(key) != fb["ratings"].get(key):
        sys.exit(f"paas-market: could not save your rating ({p})")
    print(f"rated {key}: {vote}")


# ---------------------------------------------------------------------------
# Publishing your own skill / agent (the Market's Publish tab): what goes in, a secret check, "changed since published"
# ---------------------------------------------------------------------------

MAX_FILE = 512 * 1024              # one file larger than this is left out
MAX_TOTAL = 2 * 1024 * 1024        # all files together
SKIP_FILES = (".user-skill",)
SECRETS = [
    ("AWS access key", re.compile(r"\b(AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("GitHub token", re.compile(r"\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}")),
    ("GitLab token", re.compile(r"\bglpat-[A-Za-z0-9_-]{20,}")),
    ("Slack token", re.compile(r"\bxox[abposr]-[A-Za-z0-9-]{10,}")),
    ("API key (sk-...)", re.compile(r"\bsk-(ant-)?[A-Za-z0-9_-]{24,}")),
    ("private key", re.compile(r"-----BEGIN ([A-Z0-9]+ )*PRIVATE KEY( BLOCK)?-----")),
    ("bearer token", re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{24,}")),
]
ASSIGN = re.compile(r"(?i)\b(password|passwd|api[_-]?key|apikey|secret[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token"
                    r"|private[_-]?token)[\"']?\s*[:=]\s*(\"[^\"\n]*\"|'[^'\n]*'|[^\s,;#]+)")
PLACEHOLDER = re.compile(r"(?i)^(<.*>|\[.*\]|\{.*\}|\$.*|%.*%|\*+|x+|\.+|…|your[\w-]*|my[\w-]*|changeme|example\w*|none|null|nil|"
                         r"true|false|redacted|secret|password|hidden|str|string|int|bool|required|optional|env|todo|tbd)$")


def secret_hits(text):
    """[(line number, what)] for things that look like a real token, key or password (the value itself is never returned)"""
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        for what, rx in SECRETS:
            if rx.search(line):
                out.append((n, what))
        for m in ASSIGN.finditer(line):
            v = m.group(2)
            quoted = v[:1] in "\"'"
            v = v.strip("\"'").strip()
            if len(v) < 4 or PLACEHOLDER.match(v) or (not quoted and ("(" in v or re.match(r"^[A-Za-z_][\w]*\.[\w.]+$", v))):
                continue                                   # empty, a placeholder or code (getpass(), os.environ...)
            out.append((n, f"{m.group(1).lower()} with a value"))
    return out


def publish_files(kind, name, base=None):
    """what publishing <kind>/<name> takes: (root folder or file, [{path, size, included, why}], total included bytes).
    Skills: every file under the folder except hidden ones, links, binaries, files over MAX_FILE and anything past MAX_TOTAL."""
    src = base or own_path(kind, name)
    if kind == "agent":
        size = os.path.getsize(src) if os.path.isfile(src) else 0
        return src, [{"path": os.path.basename(src), "size": size, "included": True, "why": ""}], size
    rows, total = [], 0
    for root, dirs, files in sorted(os.walk(src)):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d not in ("node_modules", "__pycache__"))
        for f in sorted(files, key=lambda f: (f != "SKILL.md", f)):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, src)
            why = ""
            size = os.lstat(p).st_size
            if f.startswith(".") or f in SKIP_FILES or f.endswith((".bak", ".pyc", "~")):
                why = "hidden / backup file"
            elif os.path.islink(p) or not os.path.isfile(p):
                why = "a link (not followed)"
            elif size > MAX_FILE:
                why = f"too large (over {MAX_FILE // 1024} KB)"
            else:
                why = text_problem(p)
                if not why and total + size > MAX_TOTAL:
                    why = f"over the {MAX_TOTAL // 1048576} MB total"
            if not why:
                total += size
            rows.append({"path": rel, "size": size, "included": not why, "why": why})
    return src, rows, total


def text_problem(path):
    """"" for a UTF-8 text file, else why it is left out"""
    try:
        data = open(path, "rb").read()
    except OSError:
        return "cannot be read"
    if b"\0" in data[:8192]:
        return "binary file"
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        return "binary file (not UTF-8 text)"
    return ""


def content_hash(src, rows):
    """sha256 (12 characters) of the included files: their paths and bytes"""
    h = hashlib.sha256()
    for r in rows:
        if r["included"]:
            p = src if os.path.isfile(src) else os.path.join(src, r["path"])
            h.update(r["path"].encode() + b"\0")
            h.update(open(p, "rb").read())
    return h.hexdigest()[:12]


def contrib_path(me, kind, name):
    return os.path.join(MARKET, "contrib", me, {"skill": "skills", "agent": "agents", "mcp": "mcp"}[kind],
                        name + {"skill": "", "agent": ".md", "mcp": ".json"}[kind])


def preview(kind, name, index=None):
    """everything the Publish tab shows before publishing: files, size, warnings, secrets found, published / changed"""
    if kind not in ("skill", "agent") or not NAME.match(name):
        sys.exit("paas-market: skill/<name> or agent/<name>")
    src = own_path(kind, name)
    main = os.path.join(src, "SKILL.md") if kind == "skill" else src
    if not os.path.isfile(main):
        sys.exit(f"paas-market: you have no {kind} '{name}'" + (" (no SKILL.md in it)" if os.path.isdir(src) else ""))
    me = getpass.getuser()
    src, rows, total = publish_files(kind, name)
    secrets = []
    for r in rows:
        if r["included"]:
            text = open(src if kind == "agent" else os.path.join(src, r["path"]), errors="replace").read()
            secrets += [{"file": r["path"], "line": n, "what": w} for n, w in secret_hits(text)]
    fm = frontmatter(open(main, errors="replace").read())
    warnings = [f"{r['path']}: left out, {r['why']}" for r in rows if not r["included"] and not r["why"].startswith("hidden")]
    if not fm.get("description"):
        warnings.append("no description in the header: people (and Claude) will not know when to use it")
    taken = next((i for i in (load_index() if index is None else index) if i["kind"] == kind and i["name"] == name and i.get("author") != me), None)
    if not taken and not os.path.exists(contrib_path(me, kind, name)) and git_taken(name, me):
        taken = {"author": git_taken(name, me)}
    pub = contrib_path(me, kind, name)
    meta = meta_entry(read_json(os.path.join(MARKET, "contrib", me, "meta.json"), {}).get(f"{kind}/{name}"))
    h = content_hash(src, rows)
    published = os.path.exists(pub)
    return {"id": f"{kind}/{name}", "kind": kind, "name": name, "description": fm.get("description", ""),
            "files": rows, "total": total, "limit": MAX_TOTAL, "warnings": warnings, "secrets": secrets,
            "taken_by": (taken.get("author") or "the platform") if taken else "", "hash": h, "published": published,
            "changed": published and h != (meta["hash"] or content_hash(*publish_files(kind, name, pub)[:2])),
            "updated": meta["updated"] if published else "", "summary": meta["summary"], "tags": meta["tags"],
            "git": git_in(kind, name, me, meta["hash"] or h) if published else "",
            "ok": not secrets and not taken}


def mine(as_json=False):
    """your own skills (~/.claude/skills/<name>/SKILL.md) and agents (~/.claude/agents/<name>.md) and their published state"""
    rows, index, added = [], load_index(), load_state()["installed"]
    for kind, d in (("skill", os.path.join(CLAUDE, "skills")), ("agent", os.path.join(CLAUDE, "agents"))):
        for n in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            name = n[:-3] if kind == "agent" and n.endswith(".md") else n if kind == "skill" else ""
            f = os.path.join(d, n, "SKILL.md") if kind == "skill" else os.path.join(d, n)
            if not NAME.match(name) or not os.path.isfile(f) or os.path.islink(os.path.join(d, n)) or f"{kind}/{name}" in added:
                continue                                   # (added from the Marketplace: not yours to publish)
            p = preview(kind, name, index)
            rows.append({k: p[k] for k in ("id", "kind", "name", "description", "published", "changed", "updated", "summary",
                                           "tags", "taken_by", "total", "git")}
                        | {"files": sum(1 for r in p["files"] if r["included"]), "secrets": len(p["secrets"])})
    if as_json:
        return print(json.dumps(rows))
    for r in rows:
        st = "taken" if r["taken_by"] else "changed" if r["changed"] else "published" if r["published"] else ""
        print(f"{r['id']:<38} {st:<9} {r['description'][:90]}")


def opt(args, key):
    """--key=value from args (removed from them), or None"""
    for a in list(args):
        if a.startswith(f"--{key}="):
            args.remove(a)
            return a.split("=", 1)[1]
    return None


def own_path(kind, name):
    return os.path.join(CLAUDE, "skills", name) if kind == "skill" else os.path.join(CLAUDE, "agents", name + ".md")


def share(ids, summary=None, tags=None):
    """put your own skills / agents into the marketplace (contrib/<you>/), so others can add them; re-share = update.
    Skills / agents with what looks like a token, key or password are refused. summary / tags: None keeps what was there."""
    me = getpass.getuser()
    mine = os.path.join(MARKET, "contrib", me)
    if not os.access(mine, os.W_OK):
        sys.exit(f"paas-market: no sharing folder for {me} ({mine}); root runs: paas user provision {me}")
    others = {(i["kind"], i["name"]): i.get("author") for i in load_index()}
    for kind, name in ids:
        if kind == "mcp":
            cfg = own_mcp(name)
            if not cfg:
                sys.exit(f"paas-market: you have no MCP server '{name}' (claude mcp list)")
            if not remote_only(cfg):
                sys.exit(f"paas-market: only an MCP server with an address (http/sse) can be shared; '{name}' runs a command here")
        else:
            src = own_path(kind, name)
            if not os.path.exists(src):
                sys.exit(f"paas-market: you have no {kind} '{name}'")
        if (kind, name) in others and others[(kind, name)] != me:
            who = others[(kind, name)] or "root"
            sys.exit(f"paas-market: {kind}/{name} is already in the marketplace (by {who}); rename yours to share it")
        if git_taken(name, me) and not os.path.exists(contrib_path(me, kind, name)):
            sys.exit(f"paas-market: the git marketplace already has '{name}' (by {git_taken(name, me)}); rename yours to share it")
        dst = os.path.join(mine, {"skill": "skills", "agent": "agents", "mcp": "mcp"}[kind],
                           name + {"skill": "", "agent": ".md", "mcp": ".json"}[kind])
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if kind == "mcp":
            old = json.load(open(dst)) if os.path.exists(dst) else {}
            mode = os.environ.get("PAAS_TOKEN_MODE") or old.get("token") or ("shared" if cfg.get("headers") else "none")
            if mode != "shared":                     # personal / none: your token stays in your own Claude only
                cfg = {k: v for k, v in cfg.items() if k != "headers"}
            json.dump({"description": os.environ.get("PAAS_DESCRIPTION", "").strip() or old.get("description") or f"MCP server {name}",
                       "token": mode, "server": cfg}, open(dst, "w"), indent=2)
            shared_meta(mine, f"{kind}/{name}", iso())
            print(f"shared {kind}/{name}")
            git_kick()
            continue
        p = preview(kind, name)
        if p["secrets"]:
            sys.exit(f"paas-market: not shared: {kind}/{name} looks like it contains a secret: "
                     + "; ".join(f"{x['file']} line {x['line']} ({x['what']})" for x in p["secrets"][:10])
                     + ". Take it out (use a placeholder like <your-token>, or an environment variable) and try again.")
        src, rows, _ = publish_files(kind, name)
        if kind == "skill":
            tmp = os.path.join(os.path.dirname(dst), f".{name}.{os.getpid()}.new")     # hidden: never listed
            shutil.rmtree(tmp, ignore_errors=True)
            for r in rows:
                if r["included"]:
                    os.makedirs(os.path.dirname(os.path.join(tmp, r["path"])), exist_ok=True)
                    shutil.copy2(os.path.join(src, r["path"]), os.path.join(tmp, r["path"]))
            os.makedirs(tmp, exist_ok=True)
            os.chmod(tmp, 0o755)
            shutil.rmtree(dst, ignore_errors=True)
            os.rename(tmp, dst)
        else:
            shutil.copy(src, dst)
        extra = {"hash": p["hash"]}
        if summary is not None:
            extra["summary"] = " ".join(summary.split())[:200]
        if tags is not None:
            extra["tags"] = [t for t in dict.fromkeys(re.sub(r"[^a-z0-9 _.-]", "", t.strip().lower())[:30]
                                                      for t in tags.split(",")) if t][:8]
        shared_meta(mine, f"{kind}/{name}", iso(), extra)
        print(f"shared {kind}/{name}" + (f" ({sum(1 for r in rows if r['included'])} files)" if kind == "skill" else ""))
    git_kick()


def own_mcp(name):
    """the user-scope MCP server <name> from ~/.claude.json, or None"""
    try:
        return json.load(open(os.path.expanduser("~/.claude.json"))).get("mcpServers", {}).get(name)
    except (OSError, ValueError):
        return None


def mcp_folders(name):
    """folders where <name> was added for that folder only (`claude mcp add` without -s user)"""
    try:
        projects = json.load(open(os.path.expanduser("~/.claude.json"))).get("projects", {})
    except (OSError, ValueError):
        return []
    return [p for p, v in projects.items() if name in (v.get("mcpServers") or {})]


def new_item(kind, name, local=False):
    """create a skill / agent / MCP server of your own from JSON on stdin and share it with everyone (local: create only):
    skill {description, when, body} - agent {description, tools, model, body} - mcp {description, url, token}"""
    if kind not in KINDS or not re.match(r"^[a-z0-9][a-z0-9-]{1,40}$", name):
        sys.exit("paas-market: name: lower-case letters, digits and dashes, e.g. vm-patching")
    try:
        d = json.load(sys.stdin)
    except ValueError:
        sys.exit("paas-market: the details must be JSON on stdin")
    desc = " ".join(str(d.get("description", "")).split())[:1000]
    if not desc:
        sys.exit("paas-market: a description is needed: it is how Claude (and people) know when to use it")
    if any(i["kind"] == kind and i["name"] == name for i in load_index()):
        sys.exit(f"paas-market: {kind}/{name} is already in the marketplace: pick another name")
    q = json.dumps
    if kind == "skill":
        dst = own_path("skill", name)
        if os.path.exists(dst):
            sys.exit(f"paas-market: you already have a skill '{name}'")
        os.makedirs(dst)
        when = " ".join(str(d.get("when", "")).split())[:600]
        open(os.path.join(dst, "SKILL.md"), "w").write(f"---\nname: {name}\ndescription: {q(desc)}\n"
                                                        + (f"when_to_use: {q(when)}\n" if when else "")
                                                        + f"---\n{str(d.get('body', '')).strip()}\n")
        open(os.path.join(dst, ".user-skill"), "w").write("created in the marketplace\n")
    elif kind == "agent":
        dst = own_path("agent", name)
        if os.path.exists(dst):
            sys.exit(f"paas-market: you already have an agent '{name}'")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        tools = " ".join(str(d.get("tools", "")).split())
        model = str(d.get("model", "")).strip()
        open(dst, "w").write(f"---\nname: {name}\ndescription: {q(desc)}\n" + (f"tools: {tools}\n" if tools else "")
                             + (f"model: {model}\n" if re.match(r"^[a-z0-9.-]+$", model) else "")
                             + f"---\n{str(d.get('body', '')).strip()}\n")
        with open(os.path.join(CLAUDE, "agents", ".user-agents"), "a") as f:
            f.write(name + "\n")
    else:
        url = str(d.get("url", "")).strip()
        if not re.match(r"^https?://[\w.-]+(:\d+)?(/\S*)?$", url):
            sys.exit("paas-market: the address must look like http://host:8000/mcp")
        token = str(d.get("token", "")).strip()
        mode = d.get("token_mode") or ("shared" if token else "none")
        if mode not in TOKEN_MODES or (mode == "shared" and not token):
            sys.exit("paas-market: token: shared (give the token everyone uses), personal or none")
        os.environ["PAAS_TOKEN_MODE"] = mode
        cfg = {"type": "http", "url": url, **({"headers": {"Authorization": f"Bearer {token}"}} if token and mode != "none" else {})}
        r = mcp_cmd("add-json", "-s", "user", name, json.dumps(cfg))
        if r.returncode:
            sys.exit(f"paas-market: could not add MCP server {name}: {(r.stderr or r.stdout).strip()}")
    if local and kind != "mcp":
        return print(f"created {kind}/{name} in your own Claude (not shared: paas market share {kind}/{name})")
    os.environ["PAAS_DESCRIPTION"] = desc
    share([(kind, name)])


def mine_shared(kind, name):
    """(kind, name) must be an item you shared: others' items are edited by their author"""
    if kind not in KINDS or not NAME.match(name):
        sys.exit("paas-market: skill/<name>, agent/<name> or mcp/<name>")
    if not any(i["kind"] == kind and i["name"] == name and i.get("author") == getpass.getuser() for i in load_index()):
        sys.exit(f"paas-market: {kind}/{name} is not one you shared")


def show(kind, name):
    mine_shared(kind, name)
    if kind == "mcp":
        cfg = own_mcp(name) or {}
        dst = os.path.join(MARKET, "contrib", getpass.getuser(), "mcp", name + ".json")
        shared = json.load(open(dst)) if os.path.exists(dst) else {}
        print(json.dumps({"description": shared.get("description", ""), "url": cfg.get("url", ""), "token_mode": token_mode(shared),
                          "has_token": "Authorization" in cfg.get("headers", {})}))
    else:
        print(open(os.path.join(own_path(kind, name), "SKILL.md") if kind == "skill" else own_path(kind, name)).read(), end="")


def edit(kind, name):
    """your copy gets the new text (or MCP address / token), then the marketplace copy is updated from it"""
    mine_shared(kind, name)
    text = sys.stdin.read()
    if kind == "mcp":
        try:
            d = json.loads(text)
        except ValueError:
            sys.exit("paas-market: the details must be JSON on stdin")
        url = str(d.get("url", "")).strip()
        if not re.match(r"^https?://[\w.-]+(:\d+)?(/\S*)?$", url):
            sys.exit("paas-market: the address must look like http://host:8000/mcp")
        old = own_mcp(name) or {}
        token = str(d.get("token", "")).strip()
        cur = os.path.join(MARKET, "contrib", getpass.getuser(), "mcp", name + ".json")
        mode = d.get("token_mode") or token_mode(json.load(open(cur)) if os.path.exists(cur) else {})
        if mode not in TOKEN_MODES:
            sys.exit("paas-market: token: shared, personal or none")
        os.environ["PAAS_TOKEN_MODE"] = mode
        headers = {} if mode == "none" else {"Authorization": f"Bearer {token}"} if token else old.get("headers", {})
        if mode == "shared" and not headers:
            sys.exit("paas-market: a shared token is needed (or: personal, none)")
        cfg = {"type": "http", "url": url, **({"headers": headers} if headers else {})}
        mcp_cmd("remove", "-s", "user", name)
        r = mcp_cmd("add-json", "-s", "user", name, json.dumps(cfg))
        if r.returncode:
            sys.exit(f"paas-market: could not update MCP server {name}: {(r.stderr or r.stdout).strip()}")
        os.environ["PAAS_DESCRIPTION"] = " ".join(str(d.get("description", "")).split())[:1000]
    else:
        m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
        if not m or not re.search(r"^description:\s*\S", m.group(1), re.M):
            sys.exit("paas-market: keep the header: --- / name / description: ... / ---, then the instructions")
        if not re.search(rf"^name:\s*{re.escape(name)}\s*$", m.group(1), re.M):
            sys.exit(f"paas-market: keep 'name: {name}' in the header (to rename, create a new one)")
        dst = os.path.join(own_path(kind, name), "SKILL.md") if kind == "skill" else own_path(kind, name)
        open(dst, "w").write(text if text.endswith("\n") else text + "\n")
    share([(kind, name)])


def unshare(ids):
    me = getpass.getuser()
    for kind, name in ids:
        dst = os.path.join(MARKET, "contrib", me, {"skill": "skills", "agent": "agents", "mcp": "mcp"}[kind],
                           name + {"skill": "", "agent": ".md", "mcp": ".json"}[kind])
        if not os.path.exists(dst):
            sys.exit(f"paas-market: you did not share {kind}/{name}")
        shutil.rmtree(dst) if os.path.isdir(dst) else os.remove(dst)
        shared_meta(os.path.join(MARKET, "contrib", me), f"{kind}/{name}", None)
        print(f"unshared {kind}/{name} (people who added it keep their copy)")
    git_kick()


def load_state():
    try:
        return json.load(open(STATE))
    except (OSError, ValueError):
        return {"installed": {}}


def save_state(state):
    os.makedirs(CLAUDE, exist_ok=True)
    tmp = STATE + ".tmp"
    json.dump(state, open(tmp, "w"), indent=2)
    os.replace(tmp, STATE)


def already_have(kind, name):
    """you have it from before (an earlier install, by hand) under the marketplace's name, and did not create it here:
    the marketplace counts it as added, so Remove / Add work on it. Skills and agents you created are never touched."""
    if kind == "skill":
        d = os.path.join(CLAUDE, "skills", name)
        return os.path.isdir(d) and not os.path.exists(os.path.join(d, ".user-skill"))
    if kind == "agent":
        try:
            mine = open(os.path.join(CLAUDE, "agents", ".user-agents")).read().split()
        except OSError:
            mine = []
        return os.path.isfile(own_path("agent", name)) and name not in mine
    return kind == "mcp" and (own_mcp(name) is not None or bool(mcp_folders(name)))


def risky(it):
    """someone else's skill / agent that grants tools (allowed-tools, tools: Bash/Write/Edit), runs hooks, ships scripts or has a huge description"""
    if not it.get("author") or it["author"] == getpass.getuser() or it["kind"] not in ("skill", "agent"):
        return ""
    p = it["path"]
    fm = frontmatter(open(os.path.join(p, "SKILL.md") if it["kind"] == "skill" else p).read())
    why = [k for k in ("allowed-tools", "hooks") if k in fm]
    if it["kind"] == "agent" and re.search(r"\b(Bash|Write|Edit)\b", str(fm.get("tools", ""))):
        why.append("tools")
    if len(str(fm.get("description", ""))) > 600:
        why.append("long description")
    if it["kind"] == "skill" and any(not f.endswith(".md") for _, _, fs in os.walk(p) for f in fs):
        why.append("scripts")
    return ", ".join(why)


def view(kind, name):
    """print any item, read-only (MCP: without its token)"""
    it = next((i for i in load_index() + source_items() if i["kind"] == kind and i["name"] == name), None)
    if not it or kind == "plugin":
        sys.exit(f"paas-market: {kind}/{name} is not in the marketplace")
    p = it.get("path") or item_path(kind, name)
    if kind == "mcp":
        e = mcp_entry(p)
        e["server"] = {k: v for k, v in e.get("server", {}).items() if k != "headers"}
        return print(json.dumps(e, indent=2))
    print(open(os.path.join(p, "SKILL.md") if kind == "skill" else p).read(), end="")
    if kind == "skill":
        extra = sorted(os.path.relpath(os.path.join(r, f), p) for r, _, fs in os.walk(p) for f in fs if f != "SKILL.md")
        if extra:
            print("\n--- other files in this skill: " + ", ".join(extra))


BRAIN_DIR = os.path.join(CLAUDE, "brain")
TEAMS_HOME = os.path.join(BRAIN_DIR, "teams")
TEAMS_SHARED = os.environ.get("PAAS_TEAMS", "/opt/paas/teams")


def active_team():
    try:
        t = open(os.path.join(BRAIN_DIR, "team")).read().strip()
    except OSError:
        return ""
    return t if re.match(r"^[a-z][a-z0-9_-]{0,31}$", t) else ""


def team_meta(folder):
    """{name, title, description, version, skills, agents, mcp} of a team repository folder (plugin team.json first)"""
    try:
        mk = json.load(open(os.path.join(folder, ".claude-plugin", "marketplace.json")))
        plug = os.path.join(folder, mk["plugins"][0]["source"].lstrip("./"))
        if not os.path.basename(os.path.normpath(plug)).startswith("paas-brain-"):
            return None                                      # another brain's plugin (brain-sds/): listed once, as a brain (external_items)
        t = json.load(open(os.path.join(plug, "team.json")))
        try:                                                 # an older repository's root copy (the plugin's is the only one now)
            t.update({k: v for k, v in json.load(open(os.path.join(folder, "team.json"))).items() if k in ("title", "description", "remote")})
        except (OSError, ValueError):
            pass
        return t
    except (OSError, ValueError, KeyError, IndexError):
        return None


def team_provides():
    """what the active team's plugin already gives this person: {"skill/<n>", "agent/<n>", "mcp/<n>"} and the team name"""
    t = active_team()
    meta = team_meta(os.path.join(TEAMS_HOME, t)) if t else None
    if not meta:
        return set(), ""
    return ({f"skill/{n}" for n in meta.get("skills", [])} | {f"agent/{n}" for n in meta.get("agents", [])}
            | {f"mcp/{n}" for n in meta.get("mcp", [])} | {f"mcp/docs-http-{t}"}), t     # the plugin's docs-local is the team's docs


def team_metas():
    """{name: meta} of every team this VM offers or the person has cloned (the person's clone first)"""
    names = {}
    for base in (TEAMS_SHARED, TEAMS_HOME):
        if os.path.isdir(base):
            for d in sorted(os.listdir(base)):
                if re.match(r"^[a-z][a-z0-9_-]{0,31}$", d) and team_meta(os.path.join(base, d)):
                    names[d] = os.path.join(base, d)
    return {n: (team_meta(os.path.join(TEAMS_HOME, n)) if os.path.isdir(os.path.join(TEAMS_HOME, n)) else team_meta(f)) for n, f in sorted(names.items())}


def team_plugin_items():
    """the team profiles as plugin items, with what each one carries (skills, agents, MCP servers by name): every team this VM
    offers or the person has cloned; added = cloned, enabled = active"""
    act = active_team()
    out = []
    for name, meta in team_metas().items():
        out.append({"kind": "plugin", "name": f"paas-brain-{name}", "team": name, "title": meta.get("title", name), "source": "", "author": None,
                    "description": meta.get("description", ""), "skills": meta.get("skills", []), "agents": meta.get("agents", []),
                    "mcp": meta.get("mcp", []), "version": meta.get("version", ""), "id": f"plugin/paas-brain-{name}",
                    "added": os.path.isdir(os.path.join(TEAMS_HOME, name)), "enabled": name == act, "update": False, "ready": True})
    return out


_EXT = None


def external_brains():
    """{team: row} of the external brains (other Claude Code brains kept as they are) paas team knows: the person's own
    clones and those root put in the teams folder for everyone; their Market item is plugin/brain-<team>"""
    global _EXT
    if _EXT is None:
        _EXT = {}
        tool = team_tool()
        if tool:
            try:
                r = subprocess.run([sys.executable, tool, "list", "--json"], text=True, capture_output=True, timeout=60)
                _EXT = {t["name"]: t for t in json.loads(r.stdout).get("teams", []) if t.get("external")}
            except (OSError, ValueError, subprocess.SubprocessError):
                _EXT = {}
    return _EXT


def external_items():
    act = active_team()
    return [{"kind": "plugin", "name": f"brain-{n}", "team": n, "external": True, "title": t.get("title") or n, "source": "",
             "author": None, "description": t.get("description") or "",
             "skills": t.get("skill_names") or [], "agents": t.get("agent_names") or [], "mcp": t.get("mcp") or [],
             "version": t.get("version") or "", "id": f"plugin/brain-{n}",
             "added": bool(t.get("local")), "enabled": n == act, "update": False, "ready": True} for n, t in external_brains().items()]


BRAINS_STATE = os.path.join(CLAUDE, "paas-brains.json")


def brains_on():
    """{source item name ("<plugin>@<source>") or source name: brain} for the brains this person has on in the Brain tab
    (paas brain keeps them in ~/.claude/paas-brains.json: {"on": {brain: {"plugins": ["<plugin>@<marketplace>"],
    "marketplace": ...}}}); a brain's Marketplace section is the source of the same name. {} without paas-brain."""
    try:
        on = json.load(open(BRAINS_STATE)).get("on")
    except (OSError, ValueError, AttributeError):
        return {}
    if not isinstance(on, dict):
        return {}
    by_mk = {}
    for src in source_names():
        mk = source_market(src).get("name")
        if mk:
            by_mk.setdefault(mk, src)
    out = {}
    for brain, rec in on.items():
        if not isinstance(rec, dict) or not isinstance(brain, str):
            continue
        if brain in source_names():
            out[brain] = brain                                          # the brain's whole section
        for pid in rec.get("plugins") or []:
            name, _, mk = str(pid).rpartition("@")
            src = by_mk.get(mk) or (brain if brain in source_names() else "")
            if name and src:
                out[f"{name}@{src}"] = brain
    return out


def brain_of(it, brains):
    """the brain (from the Brain tab) an item comes with, or "": its plugin, or anything in the brain's own section"""
    return brains.get(it.get("name", "")) or brains.get(it.get("source") or "", "")


def brain_guard(ids, action):
    """an item that comes with a brain picked in the Brain tab is the Brain tab's to change: never removed, turned off or
    added again here (that would break the brain while the Brain tab still says it is on)"""
    if action not in ("add", "remove", "disable"):
        return ids
    brains = brains_on()
    rest = []
    for kind, name in ids:
        b = brains.get(name) or (brains.get(name.rpartition("@")[2], "") if "@" in name else "")
        if b:
            print(f"{kind}/{name} comes with your brain {b} (added from the Brain tab); change brains in the Brain tab")
        else:
            rest.append((kind, name))
    return rest


def team_plugin_name(name):
    """the team a plugin item switches to: plugin/paas-brain-<team>, or an external brain's plugin/brain-<team>; else None"""
    if name.startswith("paas-brain-"):
        return name[len("paas-brain-"):]
    if name.startswith("brain-") and name[len("brain-"):] in external_brains():
        return name[len("brain-"):]
    return None


def team_membership():
    """{"skill/<n>" | "agent/<n>" | "mcp/<n>": [team names]}: which team plugins carry an item, active or not"""
    out = {}
    for name, meta in team_metas().items():
        for kind, key in (("skills", "skill"), ("agents", "agent"), ("mcp", "mcp")):
            for n in meta.get(kind, []):
                out.setdefault(f"{key}/{n}", []).append(name)
        out.setdefault(f"mcp/docs-http-{name}", []).append(name)
    return out


def team_tool():
    return next((p for p in (os.path.join(CLAUDE, "tools", "paas-team"), "/opt/paas/bin/paas-team",
                             os.path.expanduser("~/.local/bin/paas-team")) if os.path.isfile(p)), "")


def team_switch(team):
    """plugin/paas-brain-<team> added or enabled: the person switches to that team; disabled: no team"""
    tool = team_tool()
    if not tool:
        sys.exit("paas-market: paas team is not installed on this machine")
    r = subprocess.run([sys.executable, tool, "use", team], text=True, capture_output=True, timeout=300)
    print((r.stdout + r.stderr).strip())
    if r.returncode:
        sys.exit(r.returncode)


def listing(words=None):
    state = load_state()["installed"]
    plugins = installed_plugins() if os.path.isdir(PLUGINS) or source_names() else {}
    provided, team = team_provides()
    in_teams = team_membership()
    brains = brains_on()
    out = []
    for it in team_plugin_items() + external_items() + load_index() + source_items():
        it.setdefault("source", "")
        if it["kind"] == "plugin":
            if words and not all(w.lower() in f"{it['name']} {it['description']} plugin".lower() for w in words):
                continue
            if it.get("team"):
                out.append(it)
                continue
            b = brain_of(it, brains)
            out.append({**it, "id": f"plugin/{it['name']}", "added": it["name"] in plugins,
                        "enabled": plugins.get(it["name"], False), "update": False, "ready": it.get("offline", True),
                        **({"brain": b} if b else {})})
            continue
        key = f"{it['kind']}/{it['name']}"
        if words and not all(w.lower() in f"{it['name']} {it['description']} {it['kind']}".lower() for w in words):
            continue
        have = state.get(key)
        mcp_e = mcp_entry(it.get("path") or item_path("mcp", it["name"])) if it["kind"] == "mcp" else {}
        mcp = mcp_e.get("server", {})
        blocked = "a command to run on this VM, from a person: only addresses (http/sse) are accepted, so it cannot be added" \
            if it["kind"] == "mcp" and from_person(it) and not remote_only(mcp) else ""
        from_team = key in provided                            # the team plugin gives it already: added, and not the marketplace's to remove
        brain = brain_of(it, brains)                           # comes with a brain from the Brain tab (its plugin loads it)
        out.append({**it, "id": key, "added": from_team or bool(brain) or bool(have) or ("@" not in it["name"] and already_have(it["kind"], it["name"])),
                    "update": bool(have and have != it["version"]) and not from_team,
                    "ready": it["kind"] != "mcp" or (mcp_ready(mcp_e) and not blocked), "risky": risky(it) or blocked,
                    **({"blocked": blocked} if blocked else {}),
                    "local": it["kind"] == "mcp" and mcp.get("type", "stdio") == "stdio",   # runs on this VM: no address
                    **({"team": team} if from_team else {}),
                    **({"brain": brain} if brain else {}),
                    **({"teams": in_teams[key]} if key in in_teams else {}),      # the team plugins that carry it
                    **({"token_mode": token_mode(mcp_e), "url": "" if "HOST" in mcp.get("url", "") else mcp.get("url", "")}
                       if it["kind"] == "mcp" else {})})
    return out


def with_feedback(rows, sync=False):
    """updated / by / users / up / down / mine on every row; sync: your installed list follows what you have now"""
    fb = my_feedback()
    if sync:
        have = sorted(r["id"] for r in rows if r.get("added"))
        if have != sorted(set(fb["installed"])):
            fb["installed"] = have
            save_feedback(fb)
    counts = feedback_counts()
    for r in rows:
        c = counts.get(r["id"], [0, 0, 0])
        r.setdefault("by", "platform" if not r.get("author") and not r.get("source") else r.get("author") or r.get("source"))
        if not r.get("updated") and r.get("kind") in KINDS and not r.get("source") and not r.get("author"):
            r["updated"] = iso(os.path.getmtime(item_path(r["kind"], r["name"]))) if os.path.exists(item_path(r["kind"], r["name"])) else ""
        r.setdefault("updated", "")
        r.update(users=c[0], up=c[1], down=c[2], mine={1: "up", -1: "down"}.get(fb["ratings"].get(r["id"]), ""))
    return rows


def parse_ids(args):
    ids = []
    for a in args:
        kind, _, name = a.partition("/")
        if kind not in KINDS + ("plugin",) or not SNAME.match(name) or ("@" in name and kind == "mcp"):
            sys.exit(f"paas-market: '{a}' is not <skill|agent|mcp|plugin>/<name>")
        ids.append((kind, name))
    return ids


TOKEN_MODES = ("shared", "personal", "none")


def token_mode(entry):
    """shared: root's one token for everyone; personal: each person their own; none: no token"""
    return entry.get("token") or ("shared" if entry.get("server", {}).get("headers") else "none")


REMOTE_MCP = ("http", "sse", "streamable-http")


def remote_only(cfg):
    """an MCP server that is only an address: {type: http|sse|streamable-http, url, headers?}. Nothing else is taken from
    people: a command (stdio) server would run as whoever presses Add"""
    if not isinstance(cfg, dict) or set(cfg) - {"type", "url", "headers"} or cfg.get("type") not in REMOTE_MCP:
        return False
    if not isinstance(cfg.get("url"), str) or not re.match(r"^https?://", cfg["url"]):
        return False
    h = cfg.get("headers", {})
    return isinstance(h, dict) and all(isinstance(k, str) and isinstance(v, str) for k, v in h.items())


def from_person(it):
    """an item someone other than root published (contrib/<user>/, the git marketplace, or a file root does not own)"""
    if it.get("git") or it.get("author") not in (None, "root", "platform"):
        return True
    try:
        return os.lstat(it.get("path") or item_path(it["kind"], it["name"])).st_uid not in (0, os.stat(MARKET).st_uid)
    except (OSError, KeyError):
        return False


def mcp_ready(entry):
    """An MCP item can be added once root replaced the HOST (and, for a shared token, the TOKEN) placeholder."""
    cfg = entry.get("server", {})
    cmd = cfg.get("command", "")
    if os.path.isabs(cmd) and not os.path.exists(cmd):      # e.g. a venv that was never built on this VM
        return False
    return "HOST" not in cfg.get("url", "") and not (token_mode(entry) == "shared" and "TOKEN" in json.dumps(cfg.get("headers", {})))


def read_secret(prompt):
    """a token from stdin (the UI sends it there, never on the command line), or typed at a terminal"""
    if sys.stdin.isatty():
        return getpass.getpass(prompt).strip()
    return sys.stdin.read().strip()


def setup_mcp(name, url, token, mode="shared"):
    """root: set the address of an MCP item and how its token works, for everyone who adds it from now on."""
    p = item_path("mcp", name)
    if not os.path.exists(p):
        sys.exit(f"paas-market: mcp/{name} is not in the marketplace")
    if not re.match(r"^https?://[\w.-]+(:\d+)?(/\S*)?$", url):
        sys.exit("paas-market: the address must look like http://host:8000/mcp")
    if mode == "shared" and not token:
        sys.exit("paas-market: a shared token is needed (or: personal = each person their own, none = no token)")
    entry = json.load(open(p))
    entry["token"] = mode
    entry["server"] = {"type": "http", "url": url,
                       **({"headers": {"Authorization": f"Bearer {token}"}} if mode == "shared" else {})}
    json.dump(entry, open(p, "w"), indent=2)
    reindex()
    print(f"mcp/{name} set up: {url} ({ {'shared': 'one token for everyone', 'personal': 'each person adds their own token', 'none': 'no token'}[mode] })")


def setup_docs(base, token):
    """root: one Market item per team, docs-http-<team>, the VM's docs service for that team (its library, the general one or
    its own, plus its knowledge). Everyone sees and may add every team's; a team's plugin carries its own as docs-local.
    Items of teams that are gone, and the old single docs-search item, are removed."""
    if not re.match(r"^https?://[\w.-]+(:\d+)?/mcp$", base):
        sys.exit("paas-market: the address must look like https://vm:8443/mcp (or http:// with --plain-http)")
    if len(token) < 16:
        sys.exit("paas-market: the docs token (stdin) is missing or shorter than 16 characters")
    d = os.path.join(MARKET, "items", "mcp")
    os.makedirs(d, exist_ok=True)
    teams = {}
    for t in sorted(os.listdir(TEAMS_SHARED)) if os.path.isdir(TEAMS_SHARED) else []:
        meta = team_meta(os.path.join(TEAMS_SHARED, t))
        if meta is not None:
            teams[t] = meta
    for t, meta in teams.items():
        title = meta.get("title") or t
        own = meta.get("library")
        desc = (f"Docs search for team {title} over HTTPS: " + (f"its own library '{own}' (not the general one)" if own else
                "the general documentation library") + f" plus {title}'s knowledge pages and incidents. Same tools as docs-local")
        json.dump({"description": desc, "token": "shared", "team": t,
                   "server": {"type": "http", "url": f"{base}?team={t}", "headers": {"Authorization": f"Bearer {token}"}}},
                  open(os.path.join(d, f"docs-http-{t}.json"), "w"), indent=2)
    for n in os.listdir(d):
        if (n.startswith("docs-http-") and n[len("docs-http-"):-5] not in teams) or n == "docs-search.json":
            os.remove(os.path.join(d, n))
    reindex()
    print(f"docs items: {', '.join('docs-http-' + t for t in teams) or 'none (no teams in ' + TEAMS_SHARED + ')'}")


def import_mcp(pairs):
    """root: copy root's own MCP servers (user or project scope in ~/.claude.json) into the marketplace items"""
    try:
        cfg = json.load(open(os.path.expanduser("~/.claude.json")))
    except (OSError, ValueError):
        sys.exit("paas-market: no ~/.claude.json: add the MCP servers to your own Claude first (claude mcp add ...)")
    mine = dict(cfg.get("mcpServers", {}))
    for proj in cfg.get("projects", {}).values():
        for k, v in proj.get("mcpServers", {}).items():
            mine.setdefault(k, v)
    names = dict(p.split("=", 1) for p in pairs if "=" in p)
    done = 0
    for f in sorted(os.listdir(os.path.join(MARKET, "items", "mcp"))):
        item = f[:-5]
        src = names.get(item, item)
        if src not in mine:
            print(f"  mcp/{item}: you have no server '{src}'" + ("" if item in names else f" (map it: {item}=<your server name>)"))
            continue
        p = item_path("mcp", item)
        entry = json.load(open(p))
        entry["server"] = mine[src]
        entry.pop("token", None)                       # the token type follows root's server again (shared / none)
        json.dump(entry, open(p, "w"), indent=2)
        print(f"set up mcp/{item} from your '{src}'")
        done += 1
    reindex()
    print(f"{done} MCP servers ready for everyone. Your servers: {', '.join(sorted(mine)) or 'none'}")


def claude_cmd(*args, cwd=None):
    # the claude the web UI itself runs (CLAUDE_CLI_PATH), so the Market and the chats see the same plugins
    claude = os.environ.get("CLAUDE_CLI_PATH") or shutil.which("claude") or os.path.expanduser("~/.local/bin/claude")
    try:
        return subprocess.run([claude, *args], capture_output=True, text=True, timeout=120, cwd=cwd or os.path.expanduser("~"))
    except (OSError, subprocess.TimeoutExpired) as e:
        return subprocess.CompletedProcess(args, 1, "", str(e))


def mcp_cmd(*args):
    return claude_cmd("mcp", *args)


def plugin_cmd(action, name):
    """install / uninstall / enable / disable a plugin of the brain's offline plugin marketplace (or of a source:
    <plugin>@<source>) for this user"""
    name, _, src = name.partition("@")
    where = os.path.join(SOURCES, src) if src else PLUGINS
    mk = (source_market(src) if src else plugin_market())["name"]
    if not src and not any(p.get("name") == name for p in plugin_market().get("plugins", [])) \
            and any(p.get("name") == name for p in git_market().get("plugins", [])):
        where, mk = GIT_CLONE, git_market()["name"]        # a plugin of the git marketplace
    if not mk:
        sys.exit(f"paas-market: no plugin marketplace at {where}")
    if action == "install":
        claude_cmd("plugin", "marketplace", "add", where)         # once per user; harmless when already there
    r = claude_cmd("plugin", action, f"{name}@{mk}")
    if r.returncode:
        sys.exit(f"paas-market: plugin {action} {name}: {(r.stderr or r.stdout).strip()}")
    print(f"{action} plugin/{name}: done")


def clash(state, kind, name):
    """another marketplace's item with the same name you already added (they share ~/.claude/<kind>s/<name>)"""
    real = name.split("@")[0]
    return next((k for k in state["installed"] if k != f"{kind}/{name}" and k.split("@")[0] == f"{kind}/{real}"), None)


def team_guard(ids, action):
    """a team plugin item routes to paas-team; an item the team plugin provides is not the marketplace's to add or remove"""
    rest = []
    provided, team = team_provides()
    for kind, name in ids:
        if kind == "plugin" and team_plugin_name(name):
            team_switch(team_plugin_name(name) if action != "disable" else "none")
        elif f"{kind}/{name}" in provided and action in ("add", "remove"):
            print(f"{kind}/{name} comes with your team plugin ({team}); the team editor in the Brain tab changes the team's set")
        else:
            rest.append((kind, name))
    return rest


def add(ids, quiet=False, token=None):
    ids = brain_guard(team_guard(ids, "add"), "add")
    index = {(i["kind"], i["name"]): i for i in load_index() + source_items()}
    state = load_state()
    for kind, name in ids:
        it = index.get((kind, name))
        if not it:
            sys.exit(f"paas-market: {kind}/{name} is not in the marketplace")
        if kind == "plugin":
            if it.get("offline") is False:
                sys.exit(f"paas-market: plugin/{name} is fetched from the internet by Claude Code; it cannot be added here")
            plugin_cmd("install", name)
            note_installed(f"plugin/{name}", True)
            continue
        src = it.get("path") or item_path(kind, name)
        real, from_source = name.split("@")[0], "@" in name
        other = clash(state, kind, name)
        if other:
            sys.exit(f"paas-market: you already added {other} with the same name; remove it first")
        if kind == "skill":
            dst = os.path.join(CLAUDE, "skills", real)
            if os.path.exists(dst) and f"skill/{name}" not in state["installed"] and (from_source or not already_have("skill", name)):
                sys.exit(f"paas-market: you already have a skill '{real}'; remove or rename it first")
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(src, dst)
        elif kind == "agent":
            dst = os.path.join(CLAUDE, "agents", real + ".md")
            if os.path.exists(dst) and f"agent/{name}" not in state["installed"] and (from_source or not already_have("agent", name)):
                sys.exit(f"paas-market: you already have an agent '{real}'; remove or rename it first")
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(src, dst)
        else:
            entry = mcp_entry(src)
            cfg = entry["server"]
            if from_person(it) and not remote_only(cfg):
                sys.exit(f"paas-market: mcp/{name} was shared by {it.get('author') or it.get('by') or 'someone'} and is not just an "
                         "address (http/sse): a command to run on this VM is only accepted from root. Not added")
            if not mcp_ready(entry):
                sys.exit(f"paas-market: mcp/{name} is not set up yet: root sets its address in the marketplace")
            if token_mode(entry) == "personal":
                t = token if token is not None else read_secret(f"your token for {name} (Enter: keep yours, or none): ")
                old = own_mcp(name) or {}
                headers = {"Authorization": f"Bearer {t}"} if t else old.get("headers", {})   # update keeps yours
                cfg = {**cfg, **({"headers": headers} if headers else {})}
            mcp_cmd("remove", "-s", "user", name)
            r = mcp_cmd("add-json", "-s", "user", name, json.dumps(cfg))
            if r.returncode:
                sys.exit(f"paas-market: could not add MCP server {name}: {(r.stderr or r.stdout).strip()}")
        state["installed"][f"{kind}/{name}"] = it["version"]
        save_state(state)
        note_installed(f"{kind}/{name}", True)
        if not quiet:
            print(f"added {kind}/{name}")


def remove(ids):
    ids = brain_guard(team_guard(ids, "remove"), "remove")
    state = load_state()
    for kind, name in ids:
        if kind == "plugin":
            plugin_cmd("uninstall", name)
            note_installed(f"plugin/{name}", False)
            continue
        if f"{kind}/{name}" not in state["installed"] and ("@" in name or not already_have(kind, name)):
            sys.exit(f"paas-market: you do not have {kind}/{name}, or you created it yourself (remove it in the Brain tab)")
        name = name.split("@")[0]                          # a source's item lives under its own name
        if kind == "skill":
            d = os.path.join(CLAUDE, "skills", name)
            try:
                shutil.rmtree(d)
            except FileNotFoundError:
                pass
            except OSError as e:
                sys.exit(f"paas-market: could not remove {d}: {e.strerror}")
        elif kind == "agent":
            try:
                os.remove(os.path.join(CLAUDE, "agents", name + ".md"))
            except FileNotFoundError:
                pass
        else:
            mcp_cmd("remove", "-s", "user", name)
            for d in mcp_folders(name):                # also where it was added for one folder only
                claude_cmd("mcp", "remove", "-s", "local", name, cwd=d if os.path.isdir(d) else None)
            if own_mcp(name) is not None or mcp_folders(name):
                where = ", ".join(["your user settings"] * (own_mcp(name) is not None) + mcp_folders(name))
                sys.exit(f"paas-market: could not remove MCP server {name} ({where}): run claude mcp remove {name} there")
        key = next((k for k in state["installed"] if k.split("@")[0] == f"{kind}/{name}"), f"{kind}/{name}")
        state["installed"].pop(key, None)
        save_state(state)
        note_installed(key, False)
        print(f"removed {key}")


def update():
    rows = listing()
    todo = [tuple(i["id"].split("/", 1)) for i in rows if i["update"] and not i.get("author")]
    others = [i["id"] for i in rows if i["update"] and i.get("author")]
    if others:                                         # someone else's change: look at it, then its own Update button
        print(f"not updated (shared by people, update each after a look): {', '.join(others)}")
    add(todo, token="")                                # personal tokens: everyone keeps theirs
    if not todo and not others:
        print("everything is up to date")


def defaults():
    try:
        ids = json.load(open(os.path.join(MARKET, "defaults.json")))
    except (OSError, ValueError):
        ids = []
    st = load_state()
    given = set(st.get("defaults_given", []))              # offered once: what a person removed stays removed
    skip = {"mcp/docs-local"} if os.path.exists(os.path.join(CLAUDE, "brain", "team")) else set()   # a team plugin carries docs-local
    add(parse_ids([i for i in ids if i not in st["installed"] and i not in given and i not in skip]), token="")
    st = load_state()                                      # add() saved its own copy
    st["defaults_given"] = sorted(given | (set(ids) - skip))
    save_state(st)


def publish(brain, mcp_file=None):
    """Rebuild the marketplace from <brain>/skills and <brain>/agents (+ an MCP catalog); keeps items root added by
    hand in items/ (only the brain's own items are overwritten). defaults.json is created once, then root's."""
    for sub in ("skills", "agents", "mcp"):
        os.makedirs(os.path.join(MARKET, "items", sub), exist_ok=True)
    feedback_dir(create=True)
    for n in sorted(os.listdir(os.path.join(brain, "skills"))):
        if os.path.isfile(os.path.join(brain, "skills", n, "SKILL.md")):
            dst = item_path("skill", n)
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(os.path.join(brain, "skills", n), dst)
    extra = os.path.join(brain, "..", "marketplace", "skills")       # popular skills from anthropics/skills
    for n in sorted(os.listdir(extra)) if os.path.isdir(extra) else []:
        if os.path.isfile(os.path.join(extra, n, "SKILL.md")):
            dst = item_path("skill", n)
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(os.path.join(extra, n), dst)
    for n in sorted(os.listdir(os.path.join(brain, "agents"))):
        if n.endswith(".md"):
            shutil.copy(os.path.join(brain, "agents", n), item_path("agent", n[:-3]))
    teams = os.path.join(brain, "..", "teams")                        # every team's own skills and agents are items too
    for t in sorted(os.listdir(teams)) if os.path.isdir(teams) else []:
        for n in sorted(os.listdir(os.path.join(teams, t, "skills"))) if os.path.isdir(os.path.join(teams, t, "skills")) else []:
            if os.path.isfile(os.path.join(teams, t, "skills", n, "SKILL.md")):
                dst = item_path("skill", n)
                shutil.rmtree(dst, ignore_errors=True)
                shutil.copytree(os.path.join(teams, t, "skills", n), dst)
        for n in sorted(os.listdir(os.path.join(teams, t, "agents"))) if os.path.isdir(os.path.join(teams, t, "agents")) else []:
            if n.endswith(".md"):
                shutil.copy(os.path.join(teams, t, "agents", n), item_path("agent", n[:-3]))
    for gone in ("make-deck",):                            # moved into a plugin (presentations): no second copy as an item
        if not os.path.isfile(os.path.join(brain, "skills", gone, "SKILL.md")):   # an update pack leaves the empty folder
            shutil.rmtree(item_path("skill", gone), ignore_errors=True)
    for old, new in (("ucsc", "ucs-central"),):            # renamed in the brain: root's address and token move with it
        if os.path.exists(item_path("mcp", old)) and not os.path.exists(item_path("mcp", new)):
            os.replace(item_path("mcp", old), item_path("mcp", new))
    for name, entry in (json.load(open(mcp_file)) if mcp_file else {}).items():
        if name == "docs-search":                       # one docs-http-<team> item per team instead (setup-docs)
            continue
        dst = item_path("mcp", name)
        if not os.path.exists(dst):                     # root's edited address / headers win over the template
            json.dump(entry, open(dst, "w"), indent=2)
    reindex()
    dfile = os.path.join(MARKET, "defaults.json")
    if not os.path.exists(dfile):
        json.dump(["agent/Explore", "plugin/presentations"], open(dfile, "w"), indent=2)   # root edits it; brains add their own
    else:                                       # Explore on Haiku (replaces the built-in one) for every new account
        ids = json.load(open(dfile))
        for new in ("agent/Explore", "plugin/presentations"):   # Explore on Haiku; the PowerPoint plugin
            if new not in ids:
                ids.append(new)
        json.dump(ids, open(dfile, "w"), indent=2)
    print(f"published {len(load_index())} items to {MARKET}")


def reindex():
    """index.json; "updated" stays while an item's version does not change (new item: its newest file time)"""
    old = {(i.get("kind"), i.get("name")): i for i in read_json(os.path.join(MARKET, "index.json"), []) if isinstance(i, dict)}
    items = []
    for kind in KINDS:
        d = os.path.join(MARKET, "items", {"skill": "skills", "agent": "agents", "mcp": "mcp"}[kind])
        for n in sorted(os.listdir(d)):
            name = n[:-3] if kind == "agent" else n[:-5] if kind == "mcp" else n
            p = os.path.join(d, n)
            if kind == "mcp":
                desc = json.load(open(p)).get("description", "")
            else:
                desc = frontmatter(open(os.path.join(p, "SKILL.md") if kind == "skill" else p).read()).get("description", "")
            ver, was = digest(p), old.get((kind, name), {})
            when = (was["updated"] if was.get("version") == ver else iso()) if was.get("updated") else iso(newest_mtime(p))
            items.append({"kind": kind, "name": name, "description": desc, "version": ver, "updated": when, "by": "platform"})
    tmp = os.path.join(MARKET, "index.json.tmp")
    json.dump(items, open(tmp, "w"), indent=1)
    os.replace(tmp, os.path.join(MARKET, "index.json"))


def connect(url, token, want=""):
    global REMOTE
    m = re.match(r"^(https?)://([\w.-]+):(\d+)/?$", url)
    if not m:
        sys.exit("usage: paas market connect https://<vm>:3443 [<token>] [--fingerprint SHA256:..]   (http:// for a VM installed with "
                 "--plain-http; on that VM root reads the token: cat /etc/paas/market/token)")
    token = token.strip() or read_secret("marketplace token: ")
    if not token:
        sys.exit("paas-market: a token is needed")
    os.makedirs(os.path.dirname(REMOTE_CFG), exist_ok=True)
    if m.group(1) == "http":                       # plain HTTP (the VM's choice, --plain-http): no certificate to pin
        old = os.umask(0o077)
        try:
            json.dump({"url": url.rstrip("/"), "token": token}, open(REMOTE_CFG, "w"))
            if os.path.exists(REMOTE_CRT):
                os.remove(REMOTE_CRT)
        finally:
            os.umask(old)
        REMOTE = {"url": url.rstrip("/"), "token": token}
        try:
            pull()
        except BaseException:
            os.remove(REMOTE_CFG)
            raise
        return
    m = re.match(r"^https://([\w.-]+):(\d+)/?$", url)
    try:
        pem = ssl.get_server_certificate((m.group(1), int(m.group(2))))
    except OSError as e:
        sys.exit(f"paas-market: cannot reach {url}: {e}")
    fp = hashlib.sha256(ssl.PEM_cert_to_DER_cert(pem)).hexdigest().upper()
    shown = ":".join(fp[i:i + 2] for i in range(0, 64, 2))
    print(f"certificate of {m.group(1)}: SHA256 {shown}")
    print("  compare on that VM: openssl x509 -noout -fingerprint -sha256 -in /etc/paas/tls/paas-ui.crt")
    if want:                                       # the token is sent only to a certificate that was confirmed
        if re.sub(r"^SHA256[:=]|[:\s]", "", want.upper()) != fp:
            sys.exit("paas-market: the certificate does not match --fingerprint; nothing saved")
    elif sys.stdin.isatty() and input("same as on that VM? type yes: ").strip() != "yes":
        sys.exit("paas-market: not confirmed; nothing saved")
    old = os.umask(0o077)
    try:
        open(REMOTE_CRT, "w").write(pem)
        json.dump({"url": url.rstrip("/"), "token": token}, open(REMOTE_CFG, "w"))
    finally:
        os.umask(old)
    REMOTE = {"url": url.rstrip("/"), "token": token}
    try:
        pull()
    except BaseException:                          # nothing kept when the first download fails (wrong token, ...)
        for p in (REMOTE_CFG, REMOTE_CRT):
            os.remove(p)
        raise


def pull():
    """download the other VM's marketplace into MIRROR (whole copy, swapped in at the end)"""
    ctx = None
    if not REMOTE["url"].startswith("http://"):
        ctx = ssl.create_default_context(cafile=REMOTE_CRT)
        ctx.check_hostname = False                 # the certificate itself is pinned (connect), whatever name it carries
    stamp = os.path.join(MIRROR, ".pulled")
    try:
        url, etag = open(stamp).read().split("\n")[:2]            # the VM the copy is from, and its ETag
        etag = etag if url == REMOTE["url"] else ""
    except (OSError, ValueError):
        etag = ""
    req = urllib.request.Request(REMOTE["url"] + "/snapshot.tar.gz", headers={
        "Authorization": f"Bearer {REMOTE['token']}", **({"If-None-Match": etag} if etag else {})})
    try:
        r = urllib.request.urlopen(req, context=ctx, timeout=60)
        data, etag = r.read(), r.headers.get("ETag", "")
    except urllib.error.HTTPError as e:
        if e.code == 304:                          # unchanged: keep the copy, restart the 10 min clock
            os.utime(stamp)
            return
        sys.exit(f"paas-market: {REMOTE['url']}: {e.reason}")
    except Exception as e:
        sys.exit(f"paas-market: {REMOTE['url']}: {getattr(e, 'reason', e)}")
    new = MIRROR + ".new"
    shutil.rmtree(new, ignore_errors=True)
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        for ti in t.getmembers():                  # only plain files and folders, inside the copy
            if not (ti.isfile() or ti.isdir()) or ti.name.startswith("/") or ".." in ti.name.split("/"):
                sys.exit(f"paas-market: refused {REMOTE['url']}: unexpected entry {ti.name!r}")
        t.extractall(new, **({"filter": "data"} if hasattr(tarfile, "data_filter") else {}))
    open(os.path.join(new, ".pulled"), "w").write(f"{REMOTE['url']}\n{etag}\n")
    shutil.rmtree(MIRROR + ".old", ignore_errors=True)
    if os.path.exists(MIRROR):
        os.rename(MIRROR, MIRROR + ".old")
    os.rename(new, MIRROR)
    shutil.rmtree(MIRROR + ".old", ignore_errors=True)
    n = len(json.load(open(os.path.join(MIRROR, "marketplace", "index.json"))))
    print(f"marketplace of {REMOTE['url']}: {n} items (+ plugins and shared items)", file=sys.stderr)


def fresh():
    """with another VM's marketplace: refresh the copy when it is 10 min old; keep the old copy if that VM is down"""
    stamp = os.path.join(MIRROR, ".pulled")
    if not REMOTE or (os.path.exists(stamp) and time.time() - os.path.getmtime(stamp) < 600):
        return
    if not os.path.exists(stamp):
        return pull()
    try:
        pull()
    except SystemExit as e:
        print(f"{e} (using the copy from {time.strftime('%Y-%m-%d %H:%M', time.localtime(os.path.getmtime(stamp)))})", file=sys.stderr)


# ---------------------------------------------------------------------------
# My connections: every MCP server this person's Claude Code loads, and the person's own token for it
# (borrowed from LibreChat's per-user MCP connections; everything here is for this person only, never the team)
# ---------------------------------------------------------------------------
CLAUDE_JSON = os.path.expanduser("~/.claude.json")
SETTINGS = os.path.join(CLAUDE, "settings.json")
MANAGED_SETTINGS = "/etc/claude-code/managed-settings.json"
MANAGED_MCP = "/etc/claude-code/managed-mcp.json"
CONN_STATE = os.path.join(CLAUDE, "paas-connections.json")    # what connect wrote: {"overrides": {name: plugin id}, "vars": [..]}
CONN_CACHE = os.path.expanduser("~/.cache/paas-market/connections.json")
CONN_TIMEOUT = float(os.environ.get("PAAS_CONN_TIMEOUT", "5"))  # one probe
CONN_CAP = float(os.environ.get("PAAS_CONN_CAP", "8"))          # all probes together
CONN_TTL = 60
VARREF = re.compile(r"\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}")
BUILTIN_VARS = {"CLAUDE_PLUGIN_ROOT", "CLAUDE_PLUGIN_DATA", "CLAUDE_PROJECT_DIR", "HOME", "USER", "PATH", "PWD"}
SECRET_NAME = re.compile(r"token|api[_-]?key|secret|passw|credential|auth|^pat$|_pat$", re.I)
PLACEHOLDER = re.compile(r"^\s*(bearer\s*)?(token|<[^>]*>|\$\{[^}]*\}|x+|\.\.\.)?\s*$", re.I)
CONN_ID = re.compile(r"^(user|plugin):[A-Za-z0-9_.@:-]{1,200}$")


def write_private_json(path, data):
    """a new temp file (0600) renamed over path: never half-written, never readable by others"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = f"{path}.{os.getpid()}.tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0), 0o600)
    with os.fdopen(fd, "w") as f:
        os.fchmod(f.fileno(), 0o600)
        json.dump(data, f, indent=2)
    os.replace(tmp, path)


def conn_env():
    """the variables Claude Code expands ${VAR} with: its own environment, then env of the user settings, managed last"""
    env = dict(os.environ)
    for f in (SETTINGS, MANAGED_SETTINGS):
        d = read_json(f, {})
        e = d.get("env") if isinstance(d, dict) else None
        if isinstance(e, dict):
            env.update({str(k): str(v) for k, v in e.items()})
    return env


def expand(value, env, extra=None):
    """${VAR} and ${VAR:-default} as Claude Code expands them; unset with no default -> ''"""
    env = {**env, **(extra or {})}
    return VARREF.sub(lambda m: env.get(m.group(1)) or (m.group(2) or ""), str(value))


def var_refs(cfg):
    """the ${VAR}s a server definition uses (headers / env first: that is where tokens go), without Claude Code's own"""
    out = []
    for part in (cfg.get("headers"), cfg.get("env"), cfg.get("url"), cfg.get("args"), cfg.get("command")):
        for m in VARREF.finditer(json.dumps(part or "")):
            if m.group(1) not in BUILTIN_VARS and m.group(1) not in out:
                out.append(m.group(1))
    return out


def redact_url(url):
    """an address without secrets: no user:password@, and ?token=... / ?key=... values hidden"""
    url = re.sub(r"^(\w+://)[^/@]*@", r"\1", str(url or ""))
    return re.sub(r"([?&][^=&#]*(?:token|key|secret|pass|auth|sig)[^=&#]*=)[^&#]*", r"\1***", url, flags=re.I)


def redact_cmd(cfg):
    args, out, hide = [str(a) for a in (cfg.get("args") or []) if isinstance(a, (str, int, float))], [], False
    for a in args:
        if hide:
            out.append("***")
            hide = False
        elif re.match(r"^--?[\w-]*(token|key|secret|pass|auth)[\w-]*=", a, re.I):
            out.append(a.split("=", 1)[0] + "=***")
        else:
            hide = bool(re.match(r"^--?[\w-]*(token|key|secret|pass|auth)[\w-]*$", a, re.I))
            out.append(a)
    return " ".join([str(cfg.get("command", ""))] + out).strip()


def enabled_plugins():
    """[(plugin id, folder)] of the plugins Claude Code loads for this person: installed_plugins.json (v2: id -> list of
    installs with scope and installPath; v1: id -> one install) and enabledPlugins of the user and managed settings"""
    rec = read_json(os.path.join(CLAUDE, "plugins", "installed_plugins.json"), {})
    on = {}
    for f in (SETTINGS, MANAGED_SETTINGS):
        d = read_json(f, {})
        on.update((d.get("enabledPlugins") or {}) if isinstance(d, dict) else {})
    out = []
    for pid, v in ((rec.get("plugins") or {}) if isinstance(rec, dict) else {}).items():
        inst = [x for x in (v if isinstance(v, list) else [v]) if isinstance(x, dict) and x.get("installPath")]
        e = next((x for x in inst if x.get("scope") in ("user", "managed", None)), None)
        if e and on.get(pid, True) is not False and os.path.isdir(e["installPath"]):
            out.append((pid, e["installPath"]))
    return out


def _servers(d):
    if not isinstance(d, dict):
        return {}
    d = d.get("mcpServers", d) if isinstance(d.get("mcpServers", d), dict) else {}
    return {k: v for k, v in d.items() if isinstance(v, dict) and (v.get("command") or v.get("url"))}


def plugin_servers(folder):
    """a plugin's MCP servers: <plugin>/.mcp.json and mcpServers in .claude-plugin/plugin.json (inline, a file, or a list)"""
    out = _servers(read_json(os.path.join(folder, ".mcp.json"), {}))
    m = read_json(os.path.join(folder, ".claude-plugin", "plugin.json"), {}).get("mcpServers")
    for x in (m if isinstance(m, list) else [m] if m else []):
        p = os.path.normpath(os.path.join(folder, x)) if isinstance(x, str) else ""
        out.update(_servers(read_json(p, {})) if p.startswith(folder.rstrip("/") + os.sep) else _servers(x if isinstance(x, dict) else {}))
    return out


def transport(cfg):
    t = str(cfg.get("type") or ("http" if cfg.get("url") else "stdio")).lower()
    return "http" if t in ("streamable-http", "streamable_http", "http") else t


def token_slot(cfg, scope, env, item=None):
    """where this person's token goes for one server, and whether one is there:
    {"kind": "setting" (a ${VAR} in the user settings env) | "header" | "env" | "override" | None, "at": var / header /
    env key, "needs": bool, "set": bool}"""
    t = transport(cfg)
    if scope == "plugin":
        refs = var_refs({k: cfg.get(k) for k in (("headers", "url") if t != "stdio" else ("env", "args"))})
        if refs:
            return {"kind": "setting", "at": refs[0], "needs": True, "set": bool(env.get(refs[0]))}
        if t != "stdio":
            return {"kind": "override", "at": "Authorization", "needs": False, "set": False}
        keys = [k for k in (cfg.get("env") or {}) if SECRET_NAME.search(k)]
        return {"kind": None, "at": keys[0] if keys else "", "needs": bool(keys), "set": bool(keys)}
    mode = token_mode(item) if item else ""
    if t != "stdio":
        hs = cfg.get("headers") or {}
        h = next((k for k in hs if k.lower() == "authorization"), None) or next((k for k in hs if SECRET_NAME.search(k)), "Authorization")
        val = expand(hs.get(h, ""), env)
        return {"kind": "header", "at": h, "needs": h in hs or mode in ("personal", "shared"), "set": not PLACEHOLDER.match(val)}
    envd = cfg.get("env") or {}
    keys = [k for k in envd if SECRET_NAME.search(k)]
    if not keys:
        return {"kind": None, "at": "", "needs": False, "set": False}
    return {"kind": "env", "at": keys[0], "needs": True, "set": not PLACEHOLDER.match(expand(envd[keys[0]], env))}


def oauth_signed_in(names, url):
    """Claude Code keeps the /mcp sign-ins in ~/.claude/.credentials.json (mcpOAuth); only presence is read"""
    d = read_json(os.path.join(CLAUDE, ".credentials.json"), {})
    for v in ((d.get("mcpOAuth") or {}) if isinstance(d, dict) else {}).values():
        if isinstance(v, dict) and v.get("accessToken") and (v.get("serverName") in names or (url and v.get("serverUrl") == url)):
            return True
    return False


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):          # a redirect answers the probe; the token never follows it elsewhere
        return None


def probe(url, headers, extra_ca=""):
    """{"code": int|None, "www": WWW-Authenticate, "error": text}: one GET, the person's token in its header, no redirects"""
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    ctx = ssl.create_default_context()
    extra = extra_ca
    if extra and os.path.isfile(extra):
        try:
            ctx.load_verify_locations(extra)       # the CA Claude Code (node) is told to trust
        except (OSError, ssl.SSLError):
            pass
    hs = [_NoRedirect, urllib.request.HTTPSHandler(context=ctx)]
    if host in ("localhost", "::1") or host.startswith("127."):
        hs.append(urllib.request.ProxyHandler({}))
    req = urllib.request.Request(url, method="GET", headers={**headers, "Accept": "application/json, text/event-stream",
                                                               "User-Agent": "paas-market-probe"})
    try:
        r = urllib.request.build_opener(*hs).open(req, timeout=CONN_TIMEOUT)
        code = r.status
        r.close()
        return {"code": code}
    except urllib.error.HTTPError as e:
        return {"code": e.code, "www": e.headers.get("WWW-Authenticate", "") if e.headers else ""}
    except urllib.error.URLError as e:
        r = e.reason
        if isinstance(r, ssl.SSLCertVerificationError):
            return {"error": "its certificate is not trusted here"}
        return {"error": f"no answer in {CONN_TIMEOUT:g} s" if isinstance(r, (TimeoutError, OSError)) and "timed out" in str(r)
                else str(getattr(r, "strerror", None) or r)[:120]}
    except (TimeoutError, OSError) as e:
        return {"error": f"no answer in {CONN_TIMEOUT:g} s" if "timed out" in str(e) or isinstance(e, TimeoutError) else str(e)[:120]}
    except Exception as e:                         # a bad address and the like: shown, never fatal
        return {"error": str(e)[:120]}


def probe_all(targets, fresh=False):
    """{key: result} for {key: (url, headers)}: in parallel, all of them within CONN_CAP s, answers kept CONN_TTL s
    (keyed by a hash of address and headers, so a new token is probed again)"""
    import threading
    cache = {} if fresh else read_json(CONN_CACHE, {})
    now = time.time()
    out = {k: cache[k]["r"] for k in targets if isinstance(cache.get(k), dict) and now - cache[k].get("at", 0) < CONN_TTL}
    todo = {k: v for k, v in targets.items() if k not in out}
    got = {}

    ca = os.environ.get("NODE_EXTRA_CA_CERTS") or conn_env().get("NODE_EXTRA_CA_CERTS", "")

    def run(k, url, hs):
        got[k] = probe(url, hs, ca)
    ths = [threading.Thread(target=run, args=(k, u, h), daemon=True) for k, (u, h) in todo.items()]
    for th in ths:
        th.start()
    end = time.monotonic() + CONN_CAP
    for th in ths:
        th.join(max(0, end - time.monotonic()))
    for k in todo:
        out[k] = got.get(k) or {"error": f"no answer in {CONN_CAP:g} s"}
    if todo:
        keep = {k: v for k, v in (cache.items() if isinstance(cache, dict) else []) if isinstance(v, dict) and now - v.get("at", 0) < CONN_TTL}
        keep.update({k: {"at": now, "r": out[k]} for k in todo})
        try:
            write_private_json(CONN_CACHE, keep)
        except OSError:
            pass
    return out


def conn_collect():
    """the rows (without status) and what each one is made of"""
    cj = read_json(CLAUDE_JSON, {})
    cj = cj if isinstance(cj, dict) else {}
    env = conn_env()
    installed = load_state().get("installed", {})
    over = read_json(CONN_STATE, {}).get("overrides", {})
    user = {k: v for k, v in (cj.get("mcpServers") or {}).items() if isinstance(v, dict)}
    rows = []

    def row(rid, name, source, label, cfg, scope, slot, **kw):
        t = transport(cfg)
        rows.append({"id": rid, "name": name, "source": source, "from": label, "scope": scope, "transport": t,
                     "address": redact_url(expand(cfg.get("url", ""), env)) if t != "stdio" else redact_cmd(cfg),
                     "needs_token": slot["needs"], "token_set": slot["set"], "slot": slot, "cfg": cfg, **kw,
                     "stored": {"header": f"~/.claude.json (header {slot['at']})", "env": f"~/.claude.json (variable {slot['at']})",
                                "setting": f"~/.claude/settings.json (env {slot['at']})",
                                "override": "~/.claude.json (your own copy of this server)"}.get(slot["kind"] or "", "")})
    for name, cfg in user.items():
        if name in over:                                   # your token for a plugin's server: shown on that row
            continue
        item = read_json(item_path("mcp", name), {}) if NAME.match(name) and f"mcp/{name}" in installed else None
        row(f"user:{name}", name, "market" if item is not None else "mine", "Marketplace" if item is not None else "Your own",
            cfg, "user", token_slot(cfg, "user", env, item or None), can_connect=True)
    for path, proj in (cj.get("projects") or {}).items():
        for name, cfg in ((proj or {}).get("mcpServers") or {}).items() if isinstance(proj, dict) else []:
            if isinstance(cfg, dict):
                row(f"project:{path}:{name}", name, "project", f"Folder {path}", cfg, "project",
                    token_slot(cfg, "user", env), can_connect=False)
    for pid, folder in enabled_plugins():
        pname = pid.split("@")[0]
        team = pname[len("paas-brain-"):] if pname.startswith("paas-brain-") else pname[len("brain-"):] if pname.startswith("brain-") else ""
        for name, cfg in plugin_servers(folder).items():
            mine = user.get(name) if over.get(name) == pid else None
            slot = token_slot(cfg, "plugin", env)
            if mine is not None:
                slot = {"kind": "override", "at": "Authorization", "needs": True,
                        "set": not PLACEHOLDER.match(str((mine.get("headers") or {}).get("Authorization", "")))}
            row(f"plugin:{pid}:{name}", name, "team" if team else "plugin", f"Team brain {team}" if team else f"Plugin {pname}",
                mine or cfg, "plugin", slot, plugin=pid, folder=folder, plugin_cfg=cfg, can_connect=slot["kind"] is not None)
    for name, cfg in _servers(read_json(MANAGED_MCP, {})).items():
        row(f"managed:{name}", name, "managed", "Set by the admin", cfg, "managed", {"kind": None, "at": "", "needs": False, "set": False},
            can_connect=False)
    return rows, env


def connections(fresh=False):
    rows, env = conn_collect()
    targets, keys = {}, {}
    for r in rows:
        if r["transport"] == "stdio":
            continue
        cfg = r["cfg"]
        url = expand(cfg.get("url", ""), env)
        hs = {str(k): expand(v, env) for k, v in (cfg.get("headers") or {}).items()}
        hs = {k: v for k, v in hs.items() if v.strip() and not PLACEHOLDER.match(v)}
        if not re.match(r"^https?://", url):
            r["status"], r["detail"] = "unreachable", "no address"
            continue
        k = hashlib.sha256(json.dumps([url, sorted(hs.items())]).encode()).hexdigest()[:32]
        targets[k], keys[r["id"]] = (url, hs), k
    res = probe_all(targets, fresh) if targets else {}
    for r in rows:
        if "status" in r:
            pass
        elif r["transport"] == "stdio":
            cmd = expand(r["cfg"].get("command", ""), env, {"CLAUDE_PLUGIN_ROOT": r.get("folder", "")})
            path = env.get("PATH", os.defpath) + os.pathsep + os.path.expanduser("~/.local/bin")
            found = (os.path.isfile(cmd) and os.access(cmd, os.X_OK)) if os.sep in cmd else bool(cmd and shutil.which(cmd, path=path))
            if not found:
                r["status"], r["detail"] = "unreachable", f"command not found: {os.path.basename(cmd) or '(none)'}"
            elif r["needs_token"] and not r["token_set"]:
                r["status"], r["detail"] = "needs_token", "needs your token"
            else:
                r["status"], r["detail"] = "ok", "ready (starts with a chat)"
        else:
            p = res.get(keys[r["id"]], {})
            code, www = p.get("code"), str(p.get("www", "")).lower()
            url = expand(r["cfg"].get("url", ""), env)
            if code is None:
                r["status"], r["detail"] = "unreachable", p.get("error") or "no answer"
            elif code in (401, 403):
                oauth = code == 401 and "bearer" in www and "resource_metadata" in www
                if oauth and oauth_signed_in({r["name"], f"plugin:{r.get('plugin', '').split('@')[0]}:{r['name']}"}, url):
                    r["status"], r["detail"] = "ok", "signed in with /mcp"
                elif oauth and not r["token_set"]:
                    r["status"], r["detail"] = "sign_in", "Sign in from a chat with /mcp"
                else:
                    r["needs_token"] = True
                    r["status"], r["detail"] = "needs_token", f"your token was refused (HTTP {code})" if r["token_set"] else f"needs a token (HTTP {code})"
            elif code >= 500:
                r["status"], r["detail"] = "unreachable", f"server error (HTTP {code})"
            else:
                r["status"], r["detail"] = "ok", f"answers (HTTP {code})"
        slot = r["slot"]
        r["can_connect"] = bool(r.get("can_connect") and slot["kind"])
        r["can_disconnect"] = bool(r["can_connect"] and r["token_set"] and (
            slot["kind"] in ("header", "env", "override") or
            (slot["kind"] == "setting" and slot["at"] in ((read_json(SETTINGS, {}) or {}).get("env") or {}))))
    return [{k: v for k, v in r.items() if k not in ("cfg", "slot", "plugin_cfg", "folder")} for r in rows]


def conn_find(ident):
    rows, env = conn_collect()
    hit = [r for r in rows if r["id"] == ident]
    if not hit:
        named = [r for r in rows if r["name"] == ident and r.get("can_connect")]
        hit = [r for r in named if r["scope"] == "user"] or named
    if not hit:
        sys.exit(f"paas-market: no MCP server '{ident}' you can connect (paas market connections)")
    if len(hit) > 1:
        sys.exit(f"paas-market: '{ident}' is in more than one place; name one: {', '.join(r['id'] for r in hit)}")
    return hit[0], env


def set_user_server(name, cfg):
    """(re)write a user-scope server the way the marketplace adds them (claude mcp add-json -s user); without the claude
    command, ~/.claude.json directly (0600)"""
    if cfg is None:
        r = mcp_cmd("remove", "-s", "user", name)
    else:
        mcp_cmd("remove", "-s", "user", name)
        r = mcp_cmd("add-json", "-s", "user", name, json.dumps(cfg))
    if r.returncode == 0 or (cfg is None and own_mcp(name) is None):
        return
    if cfg is not None and own_mcp(name) == cfg:
        return
    cj = read_json(CLAUDE_JSON, {})
    if not isinstance(cj, dict):
        sys.exit("paas-market: ~/.claude.json is not readable JSON; nothing changed")
    servers = cj.setdefault("mcpServers", {})
    if cfg is None:
        servers.pop(name, None)
    else:
        servers[name] = cfg
    write_private_json(CLAUDE_JSON, cj)


def set_setting_env(var, value):
    """one variable in env of ~/.claude/settings.json (None: take it out); the file becomes 0600 since a token is in it"""
    d = read_json(SETTINGS, {})
    if not isinstance(d, dict):
        sys.exit("paas-market: ~/.claude/settings.json is not readable JSON; nothing changed")
    env = d.get("env") if isinstance(d.get("env"), dict) else {}
    if value is None:
        env.pop(var, None)
    else:
        env[var] = value
    if env:
        d["env"] = env
    else:
        d.pop("env", None)
    write_private_json(SETTINGS, d)


def conn_state(update):
    s = read_json(CONN_STATE, {})
    s = s if isinstance(s, dict) else {}
    s.setdefault("overrides", {})
    update(s)
    write_private_json(CONN_STATE, s)


def with_token(value, token):
    """a header value with the token in it: its ${VAR} replaced, or its scheme kept (Bearer by default)"""
    v = str(value or "")
    if VARREF.search(v):
        return VARREF.sub(token, v, count=1)
    m = re.match(r"^\s*(Bearer|Token|Basic)\s", v, re.I)
    return f"{m.group(1) if m else 'Bearer'} {token}"


def conn_connect(ident, token):
    """Store this person's token where the server's definition reads it. Precedence, as Claude Code resolves it:
    - Servers in your user scope (~/.claude.json mcpServers: your own and Marketplace items): the token goes into that
      entry (the Authorization / API-key header for http/sse, the token variable of env for stdio), as `paas market add`
      stores personal tokens. Only you read ~/.claude.json (0600).
    - A team brain's or other plugin's servers live in the plugin cache (~/.claude/plugins/cache/...), which
      `claude plugin install/update` replaces, so it is never edited. Claude Code does NOT let a user-scope entry of the
      same name override a plugin server by name: plugin servers are namespaced (plugin:<plugin>:<server>) and both
      would load. So: when the plugin's .mcp.json reads the token from ${VAR}, the variable goes into env of
      ~/.claude/settings.json, which Claude Code puts in its environment before it expands the plugin's ${VAR}s.
    - A plugin http server with no ${VAR}: Claude Code skips a plugin server that "duplicates a manually-configured"
      one (same URL or command; see `Skipping plugin MCP server ...: duplicates manually-configured ...`), so a
      user-scope copy with the same URL and your header replaces it for you only. It is recorded in
      ~/.claude/paas-connections.json so disconnect removes exactly that copy. (Its tools are then named mcp__<server>__*.)"""
    token = token.strip()
    if not token or len(token) > 16384 or re.search(r"[\x00-\x1f\x7f]", token):
        sys.exit("paas-market: the token (on stdin) is empty, too long, or has line breaks")
    r, env = conn_find(ident)
    slot, name = r["slot"], r["name"]
    if not r.get("can_connect") or not slot["kind"]:
        sys.exit(f"paas-market: {name} has no place for a token ({r['from']})" +
                 ("; sign in from a chat with /mcp" if r["transport"] != "stdio" else ""))
    if slot["kind"] in ("header", "env"):
        cfg = json.loads(json.dumps(r["cfg"]))
        part = cfg.setdefault("headers" if slot["kind"] == "header" else "env", {})
        part[slot["at"]] = with_token(part.get(slot["at"], ""), token) if slot["kind"] == "header" else token
        set_user_server(name, cfg)
    elif slot["kind"] == "setting":
        set_setting_env(slot["at"], token)
    else:
        mine = own_mcp(name)
        if mine is not None and read_json(CONN_STATE, {}).get("overrides", {}).get(name) != r["plugin"]:
            sys.exit(f"paas-market: you already have your own MCP server named {name}; rename it first (claude mcp remove {name})")
        base = r["plugin_cfg"]
        cfg = {k: v for k, v in base.items() if k not in ("headers",)}
        cfg["url"] = expand(base.get("url", ""), env)
        cfg["type"] = transport(base)
        hs = {k: v for k, v in (base.get("headers") or {}).items() if k.lower() != "authorization"}
        cfg["headers"] = {**hs, "Authorization": with_token((base.get("headers") or {}).get("Authorization", ""), token)}
        set_user_server(name, cfg)
        conn_state(lambda s: s["overrides"].__setitem__(name, r["plugin"]))
    print(f"connected {name}: your token is in {r['stored']}, for you only. Start a new chat to use it.")


def conn_disconnect(ident):
    r, env = conn_find(ident)
    slot, name = r["slot"], r["name"]
    if slot["kind"] in ("header", "env"):
        cfg = json.loads(json.dumps(r["cfg"]))
        part = cfg.get("headers" if slot["kind"] == "header" else "env") or {}
        if not str(part.get(slot["at"], "")).strip():
            return print(f"{name}: no token of yours to remove")
        if slot["kind"] == "env":
            part[slot["at"]] = ""                  # the variable stays, empty: the server still shows that it takes a token
        else:
            part.pop(slot["at"])
            if not part:
                cfg.pop("headers", None)
        set_user_server(name, cfg)
    elif slot["kind"] == "setting":
        if slot["at"] not in ((read_json(SETTINGS, {}) or {}).get("env") or {}):
            return print(f"{name}: no token of yours to remove (${slot['at']} is not set in your settings)")
        set_setting_env(slot["at"], None)
    elif slot["kind"] == "override" and read_json(CONN_STATE, {}).get("overrides", {}).get(name) == r.get("plugin"):
        set_user_server(name, None)
        conn_state(lambda s: s["overrides"].pop(name, None))
    else:
        return print(f"{name}: no token of yours to remove")
    print(f"disconnected {name}: your token is removed. Start a new chat for it to take effect.")


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return
    cmd, args = argv[0], argv[1:]
    # My connections (before the marketplace copy is refreshed: they only read this person's own files)
    if cmd == "connections":
        rows = connections(fresh="--fresh" in args)
        if "--json" in args:
            return print(json.dumps(rows))
        for r in rows:
            tok = "token set" if r["token_set"] else "needs token" if r["needs_token"] else ""
            print(f"{r['name']:<24} {r['status']:<12} {r['from'][:28]:<28} {tok:<11} {r['address'][:60]}")
        return None
    if cmd in ("mcp-connect", "mcp-disconnect") or (cmd in ("connect", "disconnect") and len(args) == 1
                                                    and not re.match(r"^https?://", args[0]) and not args[0].startswith("-")):
        if len(args) != 1 or not (NAME.match(args[0]) or CONN_ID.match(args[0])):
            sys.exit(f"usage: paas-market {cmd} <server name or id from: paas market connections --json>   (connect: the token on stdin)")
        if cmd.endswith("disconnect"):
            return conn_disconnect(args[0])
        return conn_connect(args[0], read_secret(f"your token for {args[0]}: "))
    if cmd == "connect":
        fp = args[args.index("--fingerprint") + 1] if "--fingerprint" in args[:-1] else ""
        args = [a for a in args if a != "--fingerprint" and a != fp]
        return connect(*(args + ["", ""])[:2], want=fp)
    if cmd == "disconnect":
        for p in (REMOTE_CFG, REMOTE_CRT):
            if os.path.exists(p):
                os.remove(p)
        shutil.rmtree(MIRROR, ignore_errors=True)
        return print("back to this VM's own marketplace")
    if cmd == "git":
        return git_cmd(args)
    if cmd == "source" and not (REMOTE and args[:1] not in ([], ["list"])):
        return source_cmd(args)
    if cmd == "pull":
        return pull() if REMOTE else sys.exit("paas-market: not connected to another VM (paas market connect)")
    if REMOTE and cmd in ("share", "unshare", "new", "edit", "publish", "rate", "setup-mcp", "setup-docs", "import-mcp", "reindex", "source"):
        sys.exit(f"paas-market: the marketplace here is {REMOTE['url']} (read-only): create and share there")
    fresh()
    as_json = "--json" in args
    args = [a for a in args if a != "--json"]
    if cmd in ("list", "search"):
        rows = with_feedback(listing(args if cmd == "search" else None), sync=cmd == "list")
        if as_json:
            print(json.dumps(rows))
        else:
            for r in rows:
                mark = "update" if r["update"] else "added" if r["added"] else ""
                print(f"{r['id']:<38} {mark:<7} {r['description'][:90]}")
    elif cmd in ("enable", "disable"):
        for kind, name in parse_ids(args):
            if kind != "plugin":
                sys.exit("paas-market: only plugins are switched on / off")
            if team_plugin_name(name):
                team_switch(team_plugin_name(name) if cmd == "enable" else "none")
                continue
            if not brain_guard([(kind, name)], cmd):
                continue
            plugin_cmd(cmd, name)
    elif cmd == "new":
        local = "--local" in args
        args = [a for a in args if a != "--local"]
        if len(args) != 2:
            sys.exit("usage: paas market new <skill|agent|mcp> <name> [--local]   (details as JSON on stdin)")
        new_item(args[0], args[1], local)
    elif cmd == "mine":
        mine(as_json)
    elif cmd == "preview":
        ids = parse_ids(args)
        if len(ids) != 1:
            sys.exit("usage: paas market preview <skill|agent>/<name> [--json]")
        p = preview(*ids[0])
        if as_json:
            return print(json.dumps(p))
        for r in p["files"]:
            print(f"  {'+' if r['included'] else '-'} {r['path']:<50} {r['size']:>9}  {r['why']}")
        for w in p["warnings"]:
            print(f"  warning: {w}")
        for x in p["secrets"]:
            print(f"  SECRET? {x['file']} line {x['line']}: {x['what']}")
        print(f"{p['id']}: {p['total']} bytes; " + ("name taken by " + p["taken_by"] if p["taken_by"] else "blocked: remove the secrets"
              if p["secrets"] else "changed since published" if p["changed"] else "published" if p["published"] else "ready to share"))
    elif cmd == "view":
        ids = parse_ids(args)
        if len(ids) != 1:
            sys.exit("usage: paas market view <kind>/<name>")
        view(*ids[0])
    elif cmd in ("show", "edit"):
        ids = parse_ids(args)
        if len(ids) != 1:
            sys.exit(f"usage: paas-market {cmd} <kind>/<name>")
        (show if cmd == "show" else edit)(*ids[0])
    elif cmd == "share":
        summary, tags = opt(args, "summary"), opt(args, "tags")
        share(parse_ids(args), summary, tags)
    elif cmd == "unshare":
        unshare(parse_ids(args))
    elif cmd == "add":
        add(parse_ids(args))
    elif cmd == "remove":
        remove(parse_ids(args))
    elif cmd == "rate":
        ids = parse_ids(args[:1])
        if len(ids) != 1 or len(args) != 2:
            sys.exit("usage: paas market rate <kind>/<name> up|down|clear")
        rate(*ids[0], args[1])
    elif cmd == "update":
        update()
    elif cmd == "defaults":
        defaults()
    elif cmd == "publish":
        if not args:
            sys.exit("usage: paas market publish <dir> [--mcp mcp.json]")
        mcp = args[args.index("--mcp") + 1] if "--mcp" in args else None
        publish(args[0], mcp)
    elif cmd == "setup-mcp":
        if len(args) < 2:
            sys.exit("usage: paas market setup-mcp <name> <url> [shared|personal|none]   (root; a shared token on stdin)")
        mode = args[2] if len(args) > 2 else "none"     # no third argument: no token (as before)
        if mode not in TOKEN_MODES:                    # older form: setup-mcp <name> <url> <token>
            setup_mcp(args[0], args[1], mode, "shared")
        else:
            setup_mcp(args[0], args[1], read_secret("shared token: ") if mode == "shared" else "", mode)
    elif cmd == "setup-docs":
        if len(args) != 1:
            sys.exit("usage: paas market setup-docs <https://vm:8443/mcp>   (root; the docs token on stdin)")
        setup_docs(args[0], read_secret("docs token: "))
    elif cmd == "import-mcp":
        if os.geteuid() != 0:
            sys.exit("paas-market: import-mcp is for root")
        import_mcp(args)
    elif cmd == "reindex":
        reindex()
    else:
        sys.exit(f"paas-market: unknown command '{cmd}' (paas-market --help)")


if __name__ == "__main__":
    main(sys.argv[1:])
