#!/usr/bin/env python3
"""paas-ui offline installer: put a new paas-ui on an air-gapped VM and keep the changes made on that VM.

This file travels inside the package that scripts/make-offline-installer.sh builds on a connected machine. On the VM,
as root, from the unpacked package:

  sh install.sh plan                 what would happen; changes nothing
  sh install.sh                      merge your changes, back up, install, check (undone by itself if the check fails)
  sh install.sh check                check the installed version: code, UI bundle, services, gate
  sh install.sh rollback             go back to before the last install made with this package
  sh install.sh resume               an install that was cut off (power, ssh): run it again from the same backup

Options: --source DIR   the paas-ui copy the VM runs now (default: where /opt/paas/source points)
         --to DIR       where the new copy goes (default /opt/paas-ui/releases/<version>)
         --yes          do not ask before installing      --redo-merge   throw away an earlier merge and merge again
         --take-new     settle every conflict with the package's version (yours kept in .offline/yours/)
         --no-rollback  leave a failed install in place to look into it

How your changes are kept: the package carries every earlier version of the repository's text files. The copy on the
VM is matched to the version it came from (the base); each file is then merged three ways (base, yours, new) the way
git does: a file only you changed stays yours, a file only the new version changed is the new one, a file both changed
is merged line by line. Files edited by hand in /opt/paas (bin, gate, ui-tabs, tools) count as your changes too. When
a merge has conflicts nothing is installed: the new copy holds the conflict markers, you fix them, run it again.

A small package (paas-ui-offline-<new>-from-<old>.tar, scripts/make-offline-installer.sh --delta-from <old>) holds
only the files that changed since <old>; it takes the others from the <old> copy the VM runs (/opt/paas/source) and
refuses a VM that runs another version.

Nothing outside the new copy changes before the backup is made. docs/OFFLINE-INSTALL.md has the whole procedure.
"""
import difflib
import gzip
import hashlib
import io
import json
import os
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import time

HERE = os.path.dirname(os.path.realpath(__file__))
ROOT = os.environ.get("PAAS_OFFLINE_ROOT", "")          # tests: a folder that stands in for /
SYSTEMCTL = os.environ.get("PAAS_SYSTEMCTL", "systemctl")


def R(p):
    return ROOT + p if ROOT else p


def real(link):
    """where a link points (inside PAAS_OFFLINE_ROOT in the tests), or None"""
    if not os.path.lexists(link):
        return None
    if ROOT and os.path.islink(link):
        t = os.readlink(link)
        return os.path.realpath(R(t) if os.path.isabs(t) and not t.startswith(ROOT) else os.path.join(os.path.dirname(link), t))
    return os.path.realpath(link)


OPT = R("/opt/paas")
ETC = R("/etc/paas")
MARK = os.path.join(ETC, ".offline-upgrade.json")        # there while an install is under way
RELEASE = os.path.join(ETC, ".offline-release.json")     # what the last finished install put in
BACKUPS = R("/var/backups/paas")
RELEASES = R("/opt/paas-ui/releases")
SKIP_DIRS = {".git", "__pycache__", "node_modules", "work-ui", ".offline"}
ALWAYS_NEW = ("ui/bundle/", "UPDATE-LEVEL")              # generated: the package's version always wins
CONFLICT = "<<<<<<< yours"
LARGE = "large"                                          # scan(): a file too big to read, taken as unchanged


def say(m):
    print("==> " + m, flush=True)


def note(m):
    print("    " + m, flush=True)


def die(m, code=1):
    print("offline-install: " + m, file=sys.stderr, flush=True)
    sys.exit(code)


# --------------------------------------------------------------------------------------------- the package

def package():
    src = os.path.join(HERE, "src")
    rev = json.load(open(os.path.join(HERE, "REV.json")))
    return src, rev


DELTA_FILE = os.path.join(HERE, "DELTA.json")


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def assemble(a):
    """A small package: fill src/ with the files that did not change since its base, from the base copy on the VM
    (only where that copy still has the base's version; else the base's text from history/blobs). Once."""
    if not os.path.exists(DELTA_FILE):
        return
    src, rev = package()
    done = os.path.join(HERE, ".delta-assembled")
    if os.path.exists(done):
        return
    d = json.load(open(DELTA_FILE))
    full = f"paas-ui-offline-{rev['short']}.tar"
    cur = current_source(a)
    if not cur:
        die(f"this small package only adds what changed since paas-ui {d['base_short']}, and this VM has no paas-ui "
            f"copy at /opt/paas/source to take the rest from: use the full package {full}")
    ok = os.path.basename(cur.rstrip("/")) == d["base_short"]
    try:
        ok = ok or json.load(open(os.path.join(cur, ".offline-merge.json"))).get("rev") == d["base"]
    except (OSError, ValueError):
        pass
    if not ok:
        die(f"this small package upgrades paas-ui {d['base_short']} only, and this VM runs {cur}: use the full "
            f"package {full}")
    want = {}
    for line in open(os.path.join(HERE, "SHA256SUMS")):
        h, rel = line.rstrip("\n").split("  ", 1)
        want[rel] = h
    say(f"small package: the {len(d['take'])} files unchanged since {d['base_short']} come from {cur}")
    blobs, missing, from_blobs = None, [], 0
    for path, gb in sorted(d["take"].items()):
        out = os.path.join(src, path)
        if os.path.lexists(out):
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        mine = os.path.join(cur, path)
        if os.path.isfile(mine) and not os.path.islink(mine) and sha256_of(mine) == want.get(path):
            shutil.copyfile(mine, out)
        else:
            if blobs is None:
                blobs = Blobs()
            data = blobs.get(gb)
            if data is None or hashlib.sha256(data).hexdigest() != want.get(path):
                if path.startswith("ui/bundle/paas-ui-") and ui_release_ready(cur):
                    open(out, "w").close()    # a stand-in, as the small package that put this UI in left it
                    continue
                missing.append(path)
                continue
            with open(out, "wb") as f:
                f.write(data)
            from_blobs += 1
        os.chmod(out, 0o755 if d["modes"].get(path) == "100755" else 0o644)
    if missing:
        die(f"{len(missing)} file(s) are changed or gone in {cur} and are not in this small package, e.g. "
            f"{', '.join(missing[:5])}: use the full package {full}")
    if from_blobs:
        note(f"{from_blobs} of them were changed in {cur}: the {d['base_short']} version from history is used "
             f"(your changes are merged in as usual)")
    with open(done, "w") as f:
        f.write(d["base"] + "\n")


UI_RELEASES = R("/opt/paas/ui-releases")


def ui_release_ready(cur):
    """the UI release of the bundle in copy <cur> is installed (unpacked, same checksum)"""
    try:
        sums = open(os.path.join(cur, "ui", "bundle", "SHA256SUMS")).read()
        return open(os.path.join(UI_RELEASES, sums[:12], ".bundle-sum")).read() == sums
    except OSError:
        return False


def ui_stage():
    """A small package with a new web UI: its release folder, made from the old one plus the changed files and checked
    file by file against the new bundle's list, so ui/install-ui.sh finds it in place and unpacks nothing."""
    if not os.path.exists(DELTA_FILE):
        return
    u = json.load(open(DELTA_FILE)).get("ui")
    if not u:
        return
    new_id, old_id = u["new_sum"][:12], u["old_sum"][:12]
    t = os.path.join(UI_RELEASES, new_id)
    try:
        if open(os.path.join(t, ".bundle-sum")).read() == u["new_sum"]:
            return
    except OSError:
        pass
    old = os.path.join(UI_RELEASES, old_id)
    if not os.path.isdir(old):
        die(f"the web UI this small package builds on is not in {old}: use the full package")
    say(f"web UI: the new release {new_id} from {old_id} and the {len(u['files'])} files' list")
    tmp = os.path.join(UI_RELEASES, ".offline-" + new_id)
    shutil.rmtree(tmp, ignore_errors=True)
    if subprocess.run(["cp", "-a", old, tmp]).returncode != 0:
        shutil.rmtree(tmp, ignore_errors=True)
        die(f"could not copy {old}")
    if subprocess.run(["tar", "--no-same-owner", "-xzf", os.path.join(HERE, "ui-delta.tar.gz"), "-C", tmp]).returncode:
        shutil.rmtree(tmp, ignore_errors=True)
        die("could not unpack ui-delta.tar.gz: copy the package again")
    files = u["files"]
    for d, dirs, fs in os.walk(tmp, topdown=True):
        for x in list(dirs) + fs:
            full = os.path.join(d, x)
            rel = os.path.relpath(full, tmp)
            if rel == ".bundle-sum":
                continue
            if rel not in files:
                if os.path.isdir(full) and not os.path.islink(full):
                    shutil.rmtree(full)
                    dirs.remove(x)
                else:
                    os.remove(full)
    bad = []
    for rel, (kind, mode, val) in files.items():
        full = os.path.join(tmp, rel)
        if kind == "d":
            if not os.path.isdir(full):
                bad.append(rel)
        elif kind == "l":
            if not os.path.islink(full) or os.readlink(full) != val:
                bad.append(rel)
        elif kind == "h":
            tgt = files.get(val) or ["", 0, ""]
            if os.path.islink(full) or not os.path.isfile(full) or sha256_of(full) != tgt[2]:
                bad.append(rel)
            else:
                os.chmod(full, mode)
        elif os.path.islink(full) or not os.path.isfile(full) or sha256_of(full) != val:
            bad.append(rel)
        else:
            os.chmod(full, mode)
    if bad:
        shutil.rmtree(tmp, ignore_errors=True)
        die(f"the web UI made from {old} does not match the new bundle ({len(bad)} files, e.g. {', '.join(bad[:4])}): "
            f"use the full package")
    with open(os.path.join(tmp, ".bundle-sum"), "w") as f:
        f.write(u["new_sum"])
    shutil.rmtree(t, ignore_errors=True)
    os.rename(tmp, t)
    if shutil.which("restorecon"):
        subprocess.run(["restorecon", "-R", t], capture_output=True)
    note(f"web UI release {new_id} ready (every file checked)")


def load_history(name=""):
    """{sha: {path: blob}} for every commit of the package's history, and the commit order (oldest first)"""
    with gzip.open(os.path.join(HERE, "history", f"manifests{'-' + name if name else ''}.json.gz"), "rt") as f:
        h = json.load(f)
    trees, order, meta = {}, [], {}
    for c in h["commits"]:
        files = dict(trees[c["from"]]) if c.get("from") else {}
        for p in c.get("del", []):
            files.pop(p, None)
        files.update(c.get("add", {}))
        trees[c["sha"]] = files
        order.append(c["sha"])
        meta[c["sha"]] = {"date": c.get("date", ""), "subject": c.get("subject", "")}
    return trees, order, meta


class Blobs:
    """earlier versions of the text files, by git blob id (history/blobs.tar.gz)"""

    def __init__(self):
        self.t = tarfile.open(os.path.join(HERE, "history", "blobs.tar.gz"))
        self.names = set(self.t.getnames())

    def get(self, sha):
        if sha not in self.names:
            return None
        return self.t.extractfile(sha).read()


def blob_id(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def read_entry(path):
    """the bytes git would store for this file: its content, or a link's target"""
    if os.path.islink(path):
        return os.readlink(path).encode()
    with open(path, "rb") as f:
        return f.read()


def scan(top):
    """{relative path: blob id} of a copy, without .git, caches and build folders"""
    out = {}
    for d, dirs, files in os.walk(top):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not os.path.islink(os.path.join(d, x))]
        for f in files:
            if f.endswith(".pyc") or f == ".offline-merge.json":
                continue
            p = os.path.join(d, f)
            try:
                if not os.path.islink(p) and os.path.getsize(p) > 64 << 20:
                    out[os.path.relpath(p, top)] = LARGE  # docs library parts and the like: never edited by hand
                    continue
                out[os.path.relpath(p, top)] = blob_id(read_entry(p))
            except OSError:
                pass
        for x in os.listdir(d):  # links to folders count as files (git keeps them so)
            p = os.path.join(d, x)
            if os.path.islink(p) and os.path.isdir(p):
                out[os.path.relpath(p, top)] = blob_id(read_entry(p))
    return out


def is_text(data):
    return data is not None and b"\0" not in data[:8192] and len(data) < 4 << 20


# --------------------------------------------------------------------------------------------- where the VM is now

def current_source(a):
    if a.get("source"):
        s = os.path.realpath(a["source"])
        if not os.path.isfile(os.path.join(s, "install.sh")):
            die(f"{a['source']} is not a paas-ui copy (no install.sh in it)")
        return s
    s = real(os.path.join(OPT, "source"))
    if s and os.path.isfile(os.path.join(s, "install.sh")):
        return s
    return None


def find_base(mine, trees, order, src_dir):
    """the commit the copy on the VM came from: the one most of its files match; hints first (git, UPDATE-LEVEL)"""
    hints = []
    if src_dir:
        r = subprocess.run(["git", "-C", src_dir, "rev-parse", "HEAD"], capture_output=True, text=True)
        if r.returncode == 0:
            hints.append(r.stdout.strip())
        try:  # "paas-ui update pack: abc1234 -> def5678 (date)"
            first = open(os.path.join(src_dir, "UPDATE-LEVEL")).readline()
            hints.append(first.split("->")[1].split()[0])
        except (OSError, IndexError):
            pass
    best, best_score = None, -1.0
    for sha in order:
        t = trees[sha]
        same = sum(1 for p, b in t.items() if mine.get(p) == b)
        score = same / max(len(t), 1)
        for h in hints:
            if h and sha.startswith(h):
                score += 0.02  # a tie goes to what the copy says it is
        if score > best_score:
            best, best_score = sha, score
    return best, best_score


def deployed_pairs(src_new):
    """(source path, file in /opt/paas) for the files install.sh copies as they are, so hand edits there are found"""
    pairs = [("server/gate.js", "gate/gate.js"), ("server/paas", "bin/paas"),
             ("server/managed_settings.py", "bin/paas-managed-settings"), ("market/paas_market.py", "bin/paas-market"),
             ("server/paas-market-serve.py", "bin/paas-market-serve"),
             ("tools/claude-tools/paas-team", "bin/paas-team"), ("tools/claude-tools/paas-library", "bin/paas-library")]
    for t in ("paas-user", "paas-brain", "paas-omp", "paas-open", "paas-git-credential", "paas-git-login",
              "paas-model", "paas-schedule", "paas-settings", "paas-cleanup"):
        pairs.append(("server/" + t, "bin/" + t))
    for top, dst in (("ui/tabs", "ui-tabs"), ("tools/claude-tools", "tools")):
        base = os.path.join(src_new, top)
        for d, dirs, files in os.walk(base):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            for f in files:
                rel = os.path.relpath(os.path.join(d, f), base)
                if top == "ui/tabs" and ("/" not in rel or f.startswith("test_")):
                    continue   # install.sh leaves out the tabs' build-time files and tests
                pairs.append((top + "/" + rel, dst + "/" + rel))
    return pairs


def hand_edits(pairs, known):
    """files in /opt/paas that match no version the repository ever had: edited on the VM by hand"""
    out = {}
    for s, d in pairs:
        p = os.path.join(OPT, d)
        if not os.path.isfile(p) or os.path.islink(p):
            continue
        data = read_entry(p)
        if not is_text(data):
            continue
        if blob_id(data) not in known.get(s, set()):
            out[s] = (p, data)
    return out


# --------------------------------------------------------------------------------------------- the merge

def merge3(mine, base, new):
    """(merged bytes, conflicts?) with git merge-file, or diff3, or (no tool) the whole file as one conflict"""
    with tempfile.TemporaryDirectory() as t:
        fm, fb, fn = (os.path.join(t, x) for x in ("yours", "base", "new"))
        for f, d in ((fm, mine), (fb, base), (fn, new)):
            with open(f, "wb") as o:
                o.write(d)
        if shutil.which("git"):
            r = subprocess.run(["git", "merge-file", "-p", "-L", "yours", "-L", "base", "-L", "new", fm, fb, fn],
                               capture_output=True)
            if r.returncode >= 0 and r.returncode < 128:
                return r.stdout, r.returncode > 0
        if shutil.which("diff3"):
            r = subprocess.run(["diff3", "-m", "-L", "yours", "-L", "base", "-L", "new", fm, fb, fn], capture_output=True)
            if r.returncode in (0, 1):
                return r.stdout, r.returncode == 1
    return merge3_py(mine, base, new)


def merge3_py(mine, base, new):
    """a line-based three-way merge (as diff3 -m) for a VM without git or diffutils"""
    b, m, n = (x.splitlines(True) for x in (base, mine, new))

    def hunks(other):
        return [(i1, i2, other[j1:j2]) for op, i1, i2, j1, j2 in
                difflib.SequenceMatcher(None, b, other, autojunk=False).get_opcodes() if op != "equal"]
    hm, hn = hunks(m), hunks(n)
    out, i, bad, x, y = [], 0, False, 0, 0
    while x < len(hm) or y < len(hn):
        # the next group of hunks that touch each other, from either side
        cand = [h for h in (hm[x] if x < len(hm) else None, hn[y] if y < len(hn) else None) if h]
        lo = min(h[0] for h in cand)
        hi = lo
        gm, gn = [], []
        grew = True
        while grew:
            grew = False
            # touching counts as overlapping (as git does): an edit right beside the other side's is a conflict
            while x < len(hm) and hm[x][0] <= hi:
                gm.append(hm[x]); hi = max(hi, hm[x][1]); x += 1; grew = True
            while y < len(hn) and hn[y][0] <= hi:
                gn.append(hn[y]); hi = max(hi, hn[y][1]); y += 1; grew = True
        out += b[i:lo]

        def side(g):
            r, k = [], lo
            for i1, i2, rep_ in g:
                r += b[k:i1] + rep_
                k = i2
            return r + b[k:hi]
        sm, sn = side(gm), side(gn)
        if not gn:
            out += sm
        elif not gm:
            out += sn
        elif sm == sn:
            out += sm
        else:
            bad = True
            end = lambda L: L if not L or L[-1].endswith(b"\n") else L[:-1] + [L[-1] + b"\n"]  # noqa: E731
            out += [b"<<<<<<< yours\n"] + end(sm) + [b"=======\n"] + end(sn) + [b">>>>>>> new\n"]
        i = hi
    out += b[i:]
    return b"".join(out), bad


def plan_merge(src_new, new_files, base_files, mine_files, src_dir, blobs, edits):
    """per path: (action, detail). Actions: new, yours, merged, conflict, binary-conflict, gone, kept-deleted"""
    plan = {}
    paths = set(new_files) | set(base_files) | set(mine_files) | set(edits)
    for p in sorted(paths):
        n, b, m = new_files.get(p), base_files.get(p), mine_files.get(p)
        hand = p in edits
        if hand:
            m = blob_id(edits[p][1])
        if p.startswith(ALWAYS_NEW) or p == "UPDATE-LEVEL":
            plan[p] = ("new" if n else "gone", "generated: the package's version" + (" (yours differed)" if m and m != b else ""))
            continue
        if m == b:          # you did not touch it
            plan[p] = ("new", "") if n else ("gone", "removed in the new version")
        elif m == n:
            plan[p] = ("new", "same change on both sides") if n else ("gone", "")
        elif n == b:        # only you changed it
            if m is None:
                plan[p] = ("gone", "you removed it; the new version did not change it")
            else:
                plan[p] = ("yours", "edited by hand in /opt/paas" if hand else "your change")
        elif m is None:     # you removed it, the new version changed it
            plan[p] = ("new", "you had removed it, the new version changed it: the new one is put back")
        elif n is None:     # the new version removed it, you changed it
            plan[p] = ("yours", "removed in the new version, kept because you changed it")
        else:
            plan[p] = ("merge", "both changed" + (" (yours: edited by hand in /opt/paas)" if hand else ""))
    return plan


def write_copy(dst, src_new, mine_loc, plan, base_files, blobs, edits):
    """the new copy in dst: the package's files, your changes, the merges. Returns the conflicts"""
    conflicts, merged = [], []
    for p, (act, why) in plan.items():
        out = os.path.join(dst, p)
        if act == "gone":
            continue
        os.makedirs(os.path.dirname(out) or dst, exist_ok=True)
        if act == "new":
            copy_entry(os.path.join(src_new, p), out)
        elif act == "yours":
            if p in edits:
                with open(out, "wb") as f:
                    f.write(edits[p][1])
                _mode_from(os.path.join(src_new, p), out)
            else:
                copy_entry(mine_loc[p], out)
        else:
            mine = edits[p][1] if p in edits else read_entry(mine_loc[p])
            new = read_entry(os.path.join(src_new, p))
            base = blobs.get(base_files[p]) if base_files.get(p) else b""
            if base is None or not (is_text(mine) and is_text(new) and is_text(base)):
                copy_entry(os.path.join(src_new, p), out)
                with open(out + ".yours", "wb") as f:
                    f.write(mine)
                conflicts.append((p, "binary or no earlier version: the new file is in place, yours is beside it as "
                                  f"{p}.yours; keep one and delete the .yours file"))
                continue
            data, bad = merge3(mine, base, new)
            with open(out, "wb") as f:
                f.write(data)
            _mode_from(os.path.join(src_new, p), out)
            (conflicts.append((p, "conflict markers (<<<<<<< yours / ======= / >>>>>>> new)")) if bad else merged.append(p))
    return conflicts, merged


def copy_entry(a, b):
    if os.path.lexists(b):
        os.remove(b)
    if os.path.islink(a):
        os.symlink(os.readlink(a), b)
    else:
        shutil.copy2(a, b)


def _mode_from(ref, out):
    try:
        os.chmod(out, stat.S_IMODE(os.stat(ref).st_mode))
    except OSError:
        pass


def your_patch(mine_loc, base_files, blobs, plan, edits, names=None):
    """a unified diff of your changes against the version you had (for your records)"""
    parts = []
    for p, (act, why) in plan.items():
        if act not in ("yours", "merge") and not (act == "gone" and "you removed" in why):
            continue
        b = blobs.get(base_files[p]) if base_files.get(p) else b""
        if p in edits:
            m = edits[p][1]
        else:
            f = mine_loc.get(p, "")
            m = read_entry(f) if f and os.path.lexists(f) else b""
        if b is None or not is_text(b) or not is_text(m):
            parts.append(f"Binary or unknown base: {p}\n")
            continue
        parts.extend(difflib.unified_diff(b.decode("utf-8", "replace").splitlines(True),
                                          m.decode("utf-8", "replace").splitlines(True),
                                          "a/" + (names or {}).get(p, p), "b/" + (names or {}).get(p, p)))
    return "".join(x if x.endswith("\n") else x + "\n" for x in parts)


# --------------------------------------------------------------------------------------------- backup and rollback

BACKUP_GLOBS = ["/etc/paas", "/etc/paas-kit", "/etc/claude-code", "/etc/systemd/system/paas*",
                "/etc/systemd/system/*.wants/paas*", "/etc/systemd/journald.conf.d/paas.conf", "/etc/profile.d/zz-paas*",
                "/usr/local/bin/paas*", "/usr/local/sbin/paas", "/usr/local/bin/claude", "/usr/local/bin/omp", "/opt/paas",
                "/opt/paas-kit"]
# people's data and big folders install.sh does not replace: not in the backup (and never removed by rollback)
BACKUP_SKIP = ["/opt/paas/library", "/opt/paas/brains", "/opt/paas/shared-chats", "/opt/paas/market-git",
               "/opt/paas/rollback", "/opt/paas/ui-releases", "/opt/paas/plugin-sources", "/opt/paas/claude",
               "/etc/paas/.offline-upgrade.json", "/opt/paas-kit/kit/wheels", "/opt/paas-kit/kit/tiktoken",
               "/opt/paas-kit/kit/hf"]
# where rollback also deletes what the new version added
ROLLBACK_PRUNE = ["/opt/paas/bin", "/opt/paas/gate", "/opt/paas/ui-tabs", "/opt/paas/tools", "/etc/systemd/system",
                  "/usr/local/bin", "/usr/local/sbin"]


def backup_roots():
    import glob
    out = []
    for g in BACKUP_GLOBS:
        out += sorted(glob.glob(R(g)))
    return out


def du(paths, skip):
    total = 0
    for top in paths:
        for d, dirs, files in os.walk(top):
            dirs[:] = [x for x in dirs if os.path.join(d, x) not in skip]
            for f in files:
                try:
                    total += os.lstat(os.path.join(d, f)).st_size
                except OSError:
                    pass
        if os.path.isfile(top):
            total += os.lstat(top).st_size
    return total


def free(path):
    while not os.path.exists(path):
        path = os.path.dirname(path)
    s = os.statvfs(path)
    return s.f_bavail * s.f_frsize


def tar_flags():
    h = subprocess.run(["tar", "--help"], capture_output=True, text=True).stdout
    return [f for f in ("--acls", "--xattrs", "--selinux") if f in h]


def make_backup(stamp, state):
    skip = {R(x) for x in BACKUP_SKIP}
    roots = backup_roots()
    need = du(roots, skip)
    os.makedirs(BACKUPS, exist_ok=True)
    if free(BACKUPS) < need * 1.2 + (64 << 20):
        die(f"not enough room in {BACKUPS} for the backup ({need >> 20} MB needed): free some space; nothing changed")
    d = os.path.join(BACKUPS, "offline-" + stamp)
    while os.path.exists(d) or os.path.exists(d + ".undone"):
        d += "x"
    os.makedirs(d)
    rel = [os.path.relpath(r, R("/")) for r in roots]
    ex = []
    for s in BACKUP_SKIP:
        ex += ["--exclude", "./" + s.lstrip("/")]
    say(f"backup of {len(rel)} place(s) into {d} (~{need >> 20} MB before compression)")
    r = subprocess.run(["tar", "-C", R("/") or "/", "-czpf", os.path.join(d, "system.tar.gz"), "--numeric-owner"] +
                       tar_flags() + ex + ["./" + x for x in rel])
    if r.returncode not in (0, 1):  # 1: a file changed while read (a log): fine
        shutil.rmtree(d, ignore_errors=True)
        die("the backup failed; nothing changed")
    files = subprocess.run(["tar", "-tzf", os.path.join(d, "system.tar.gz")], capture_output=True, text=True).stdout
    with open(os.path.join(d, "files.txt"), "w") as f:
        f.write(files)
    ui = os.path.join(OPT, "ui")
    state["ui_link"] = os.readlink(ui) if os.path.islink(ui) else None
    # links are put back by rollback itself, whatever the tar on the VM does with links that point outside
    links = {}
    for top in roots:
        if os.path.islink(top):
            links[top] = os.readlink(top)
            continue
        for dd, dirs, files in os.walk(top):
            dirs[:] = [x for x in dirs if os.path.join(dd, x) not in skip]
            for x in files + dirs:
                q = os.path.join(dd, x)
                if os.path.islink(q):
                    links[q] = os.readlink(q)
    state["links"] = {(q[len(ROOT):] if ROOT else q): t for q, t in links.items()}
    state["backup"] = d
    json.dump(state, open(os.path.join(d, "state.json"), "w"), indent=1)
    n = snapshot_people(d)
    note(f"backup done: settings, units, /opt/paas code, {n} personal settings file(s) (not chats, brains or the docs library)")
    return d


def units_now():
    import glob
    return {os.path.basename(p) for p in glob.glob(R("/etc/systemd/system/paas*")) if not os.path.isdir(p)}


def systemctl(*a):
    if ROOT:  # tests
        return subprocess.CompletedProcess(a, 0, "", "")
    return subprocess.run([SYSTEMCTL] + list(a), capture_output=True, text=True)


def restore(d):
    st = json.load(open(os.path.join(d, "state.json")))
    listed = set()
    for line in open(os.path.join(d, "files.txt")):
        x = line.strip().rstrip("/")
        if x.startswith("./"):
            x = x[2:]
        if x:
            listed.add("/" + x)
    say(f"rolling back to {st.get('old_source') or 'what was installed'} (backup {d})")
    # units the new version brought: stop and disable them first
    for u in sorted(units_now()):
        if "/etc/systemd/system/" + u not in listed and (u.endswith(".service") or u.endswith(".timer") or
                                                         u.endswith(".socket") or u.endswith(".path")):
            if "@" not in u:
                systemctl("disable", "--now", u)
    for top in ROLLBACK_PRUNE:
        t = R(top)
        if not os.path.isdir(t):
            continue
        for dd, dirs, files in os.walk(t, topdown=False):
            for f in files + [x for x in dirs if os.path.islink(os.path.join(dd, x))]:
                p = os.path.join(dd, f)
                v = "/" + os.path.relpath(p, R("/")) if ROOT else p
                if top in ("/etc/systemd/system", "/usr/local/bin", "/usr/local/sbin") and \
                        not os.path.basename(p).startswith(("paas", "claude", "omp")):
                    continue
                if v not in listed:
                    try:
                        os.remove(p)
                    except OSError:
                        pass
    if "/opt/paas/source" not in listed and os.path.islink(os.path.join(OPT, "source")):
        os.remove(os.path.join(OPT, "source"))
    if not st.get("ui_link") and os.path.islink(os.path.join(OPT, "ui")):
        os.remove(os.path.join(OPT, "ui"))           # it was a folder before: the tar below puts it back
    for x in ("/etc/paas/paas.yaml", "/etc/paas/.apply-state.json", "/etc/paas/install.conf"):
        if x not in listed and os.path.exists(R(x)):
            os.rename(R(x), R(x) + ".from-new-version")
    r = subprocess.run(["tar", "-C", R("/") or "/", "-xzpf", os.path.join(d, "system.tar.gz"), "--numeric-owner"] +
                       tar_flags())
    if r.returncode != 0:
        die(f"restoring {d}/system.tar.gz failed: run it by hand: tar -C / -xzpf {d}/system.tar.gz --numeric-owner")
    restore_people(d)
    for q, t in st.get("links", {}).items():
        q = R(q)
        if os.path.lexists(q) and not os.path.isdir(q) or os.path.islink(q):
            os.remove(q)
        if not os.path.lexists(q):
            os.makedirs(os.path.dirname(q), exist_ok=True)
            os.symlink(t, q)
    ui = os.path.join(OPT, "ui")
    if st.get("ui_link"):
        if os.path.isdir(st["ui_link"] if not ROOT else R(st["ui_link"])):
            if os.path.lexists(ui):
                os.remove(ui)
            os.symlink(st["ui_link"], ui)
        elif st.get("old_source") and os.path.isfile(os.path.join(st["old_source"], "ui", "install-ui.sh")):
            subprocess.run(["sh", os.path.join(st["old_source"], "ui", "install-ui.sh")])
    systemctl("daemon-reload")
    systemctl("restart", "paas-gate.service")
    r = systemctl("list-units", "--plain", "--no-legend", "paas-ui@*")
    for line in (r.stdout or "").splitlines():
        if line.split():
            systemctl("restart", line.split()[0])
    for x in (MARK,):
        if os.path.exists(x):
            os.remove(x)
    rel = json.load(open(RELEASE)) if os.path.exists(RELEASE) else None
    if rel and rel.get("backup") == d:
        os.rename(RELEASE, RELEASE + ".undone")
    if not d.endswith(".undone"):
        u, i = d + ".undone", 1
        while os.path.exists(u):
            u, i = f"{d}.undone{i}", i + 1
        os.rename(d, u)
    if not ROOT:
        for _ in range(20):
            r = subprocess.run(["curl", "-sk", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5",
                                "https://127.0.0.1:3001/"], capture_output=True, text=True)
            if r.stdout.strip()[:1] in ("2", "3"):
                break
            time.sleep(2)
        print("gate: " + (systemctl("is-active", "paas-gate.service").stdout or "").strip())
    print("rolled back; the new copy is left where it was, to look into or delete")


# --------------------------------------------------------------------------------------------- settings: copy and report

PERSON_FILES = (".claude/settings.json", ".claude.json", ".claude/CLAUDE.md")


def homes():
    import glob
    out = set(glob.glob(R("/home/*")) + [R("/root")])
    if not ROOT:
        import pwd
        for p in pwd.getpwall():
            if p.pw_uid >= 1000 or p.pw_uid == 0:
                out.add(p.pw_dir)
    return sorted(h for h in out if os.path.isdir(os.path.join(h, ".claude")))


def snapshot_people(d):
    """each person's settings files into the backup, with owner and mode, so rollback puts them back as they were"""
    rec = {}
    for h in homes():
        for f in PERSON_FILES:
            p = os.path.join(h, f)
            if os.path.isfile(p) and not os.path.islink(p):
                rel = os.path.relpath(p, R("/"))
                out = os.path.join(d, "people", rel)
                os.makedirs(os.path.dirname(out), exist_ok=True)
                shutil.copy2(p, out)
                st = os.stat(p)
                rec[rel] = [st.st_uid, st.st_gid, stat.S_IMODE(st.st_mode)]
    json.dump(rec, open(os.path.join(d, "people.json"), "w"), indent=0)
    return len(rec)


def restore_people(d):
    try:
        rec = json.load(open(os.path.join(d, "people.json")))
    except OSError:
        return
    for rel, (uid, gid, mode) in rec.items():
        src, dst = os.path.join(d, "people", rel), os.path.join(R("/"), rel)
        if os.path.isfile(src) and os.path.isdir(os.path.dirname(dst)) and not os.path.islink(os.path.dirname(dst)):
            if os.path.islink(dst):
                os.remove(dst)      # made since the backup: root must not write (and chown) where a person's link points
            shutil.copy2(src, dst)
            os.chmod(dst, mode)
            try:
                os.chown(dst, uid, gid)
            except OSError:
                pass


def _flat(x, pre=""):
    """{"env.X": value, "permissions.deny": [...]}: two levels, enough to read what changed"""
    out = {}
    for k, v in (x or {}).items():
        if isinstance(v, dict) and k in ("env", "permissions", "sandbox", "hooks", "enabledPlugins", "extraKnownMarketplaces"):
            for k2, v2 in v.items():
                out[f"{pre}{k}.{k2}"] = v2
        else:
            out[pre + k] = v
    return out


def _load(p):
    try:
        return json.load(open(p))
    except (OSError, ValueError):
        return None


def settings_changes(d):
    """what the install changed in the managed settings and in each person's settings, written to the backup"""
    lines = []

    def compare(name, old, new):
        if old is None and new is None:
            return
        a, b = _flat(old or {}), _flat(new or {})
        ch = []
        for k in sorted(set(a) | set(b)):
            if a.get(k) != b.get(k):
                if k not in b:
                    ch.append(f"  removed  {k}")
                elif k not in a:
                    ch.append(f"  added    {k}")
                else:
                    ch.append(f"  changed  {k}")
        if ch:
            lines.append(name)
            lines.extend(ch)
    tmp = tempfile.mkdtemp()
    try:
        subprocess.run(["tar", "-xzf", os.path.join(d, "system.tar.gz"), "-C", tmp, "./etc/claude-code"],
                       capture_output=True)
        for f in ["managed-settings.json"] + sorted(os.listdir(R("/etc/claude-code/managed-settings.d"))
                                                   if os.path.isdir(R("/etc/claude-code/managed-settings.d")) else []):
            rel = f if f == "managed-settings.json" else "managed-settings.d/" + f
            compare("/etc/claude-code/" + rel, _load(os.path.join(tmp, "etc/claude-code", rel)),
                    _load(R("/etc/claude-code/" + rel)))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    managed = len(lines)
    rec = _load(os.path.join(d, "people.json")) or {}
    for rel in sorted(rec):
        if rel.endswith("settings.json"):
            compare("/" + rel, _load(os.path.join(d, "people", rel)), _load(os.path.join(R("/"), rel)))
    with open(os.path.join(d, "settings-changes.txt"), "w") as f:
        f.write("What the install changed in the settings (the copies from before are in this folder)\n\n" +
                ("\n".join(lines) if lines else "nothing") + "\n")
    return lines, managed


def migrate_conf():
    """a VM installed by storage-mcp-servers keeps its flags in /etc/paas/multiuser.conf: give paas-ui the same"""
    old = os.path.join(ETC, "multiuser.conf")
    conf = os.path.join(ETC, "install.conf")
    if os.path.exists(conf) or os.path.exists(os.path.join(ETC, "paas.yaml")) or not os.path.exists(old):
        return None
    v = {}
    for line in open(old):
        if "=" in line and not line.startswith("#"):
            k, _, val = line.rstrip("\n").partition("=")
            v[k.strip()] = val.strip().strip("'\"")
    brains = []
    for x in (v.get("TEAM_URLS") or "").split():
        n, _, u = x.partition("=")
        if n:
            brains.append(f"{n}={u or '/opt/paas/teams/' + n}")
    for n in sorted(os.listdir(R("/opt/paas/teams")) if os.path.isdir(R("/opt/paas/teams")) else []):
        if os.path.isdir(R(f"/opt/paas/teams/{n}/.git")) and not any(b.startswith(n + "=") for b in brains):
            brains.append(f"{n}=/opt/paas/teams/{n}")      # a team built on the VM (no GitLab url)
    port = ""
    try:
        for line in open(os.path.join(ETC, "docs.env")):
            if line.startswith("PAAS_DOCS_PORT="):
                port = line.split("=", 1)[1].strip()
    except OSError:
        pass
    out = {"BRAINS": " ".join(brains), "GROUPS_CSV": v.get("GROUPS_CSV", ""), "PEOPLE": v.get("PEOPLE", ""),
           "GIT_HOST": v.get("GITLAB_HOST", ""), "DOCS_PORT": port,
           "SCHEME": "http" if os.path.exists(os.path.join(ETC, "plain-http")) else ""}
    with open(conf, "w") as f:
        f.write("# written by the offline installer from /etc/paas/multiuser.conf (storage-mcp-servers)\n")
        for k, val in out.items():
            f.write(f"{k}='{val}'\n")
    return out


# --------------------------------------------------------------------------------------------- the check

def check(src, quiet=False):
    """problems with the installed version (empty when good)"""
    bad, ok = [], []
    now = real(os.path.join(OPT, "source"))
    if src and now != os.path.realpath(src):
        bad.append(f"/opt/paas/source points at {now}, not the new copy {src}")
    elif src:
        ok.append(f"/opt/paas/source -> {src}")
    if src:
        diff, soft = [], []
        for s, d in deployed_pairs(src):
            a, b = os.path.join(src, s), os.path.join(OPT, d)
            if os.path.isfile(a) and not os.path.islink(a):
                if not os.path.isfile(b):
                    diff.append(d + " (missing)")
                elif read_entry(a) != read_entry(b):
                    # /opt/paas/tools is everyone's ~/.claude/tools (a link): a person's session, a brain hook or an
                    # older kit can write there after the installer copied it. Reported, never a reason to roll back
                    (soft if d.startswith("tools/") else diff).append(d)
        for d in soft:
            ok.append(f"note: /opt/paas/{d} differs from the new copy (changed after the install: compare with "
                      f"diff {os.path.join(src, 'tools/claude-tools', d[6:])} /opt/paas/{d})")
        if diff:
            bad.append(f"{len(diff)} installed file(s) differ from the new copy (install cut off?): " + ", ".join(diff[:6]))
        else:
            ok.append("the installed scripts, gate and tabs match the new copy")
        want = os.path.join(src, "ui", "bundle", "SHA256SUMS")
        have = os.path.join(real(os.path.join(OPT, "ui")) or os.path.join(OPT, "ui"), ".bundle-sum")
        if os.path.isfile(want):
            if not os.path.isfile(have) or open(want).read() != open(have).read():
                bad.append("the web UI in /opt/paas/ui is not the new bundle")
            else:
                ok.append("web UI = the new bundle (" + open(os.path.join(src, "ui", "bundle", "VERSION")).read().strip() + ")")
    kit = os.path.join(src or "", "addons", "paas-kit", "bin", "paas-kit")
    have_kit = R("/opt/paas-kit/kit/bin/paas-kit")
    if src and os.path.isfile(kit) and os.path.isdir(R("/opt/paas-kit")):
        if os.path.isfile(have_kit) and read_entry(kit) == read_entry(have_kit):
            ok.append("paas-kit (rtk, Headroom) = the new copy's; settings in /etc/paas-kit/kit.json kept")
        elif not ROOT and not shutil.which("python3.12"):
            ok.append("paas-kit NOT updated: python3.12 is missing (dnf install python3.12, then paas apply --full); "
                      "the old rtk and Headroom keep running")
        else:
            bad.append("paas-kit (rtk, Headroom) is not the new copy's: see /tmp/paas-kit-install.log")
    if not ROOT:
        for u in ("paas-gate.service", "paas-apply.timer"):
            if not os.path.exists("/etc/systemd/system/" + u):
                continue
            s = systemctl("is-active", u).stdout.strip()
            (ok if s == "active" else bad).append(f"{u} is {s}")
        port = "3001"
        try:
            for line in open("/etc/paas/gate.env"):
                if line.startswith("GATE_PORT="):
                    port = line.split("=", 1)[1].strip()
        except OSError:
            pass
        code = ""
        for _ in range(20):
            r = subprocess.run(["curl", "-sk", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5",
                                f"https://127.0.0.1:{port}/"], capture_output=True, text=True)
            code = r.stdout.strip()
            if code and code[0] in "23" or code in ("401", "403"):
                break
            r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5",
                                f"http://127.0.0.1:{port}/"], capture_output=True, text=True)
            if r.stdout.strip()[:1] in ("2", "3"):
                code = r.stdout.strip()
                break
            time.sleep(3)
        (ok if code[:1] in ("2", "3") or code in ("401", "403") else bad).append(f"the sign-in page on :{port} answers {code or 'nothing'}")
    if os.path.exists(MARK):
        m = json.load(open(MARK))
        bad.append(f"an install started {m.get('at')} did not finish (phase: {m.get('phase')})")
    if not quiet:
        for x in ok:
            print("  ok   " + x)
        for x in bad:
            print("  BAD  " + x)
        if not ROOT and os.path.exists("/usr/local/sbin/paas"):
            r = subprocess.run(["/usr/local/sbin/paas", "doctor"], capture_output=True, text=True)
            print("\n`paas doctor` (for information; the model and brains are checked there):")
            print("\n".join("  " + x for x in (r.stdout + r.stderr).strip().splitlines()[-25:]))
    return bad


# --------------------------------------------------------------------------------------------- commands

def need_root():
    if not ROOT and os.geteuid() != 0:
        die("run as root (sudo sh install.sh ...)")


def verify_package(src, rev):
    say(f"package: paas-ui {rev['short']} ({rev['date']}: {rev['subject'][:70]})")
    sums = os.path.join(HERE, "SHA256SUMS")
    bad = 0
    for line in open(sums):
        want, rel = line.rstrip("\n").split("  ", 1)
        p = os.path.join(src, rel)
        h = hashlib.sha256()
        try:
            with open(p, "rb") as f:
                for b in iter(lambda: f.read(1 << 20), b""):
                    h.update(b)
        except OSError:
            bad += 1
            continue
        if h.hexdigest() != want:
            bad += 1
    if bad:
        die(f"{bad} file(s) of the package are damaged or missing: copy the package again")
    note("package checksums ok")


STORAGE_HOMES = ["/root", "/opt", "/srv", "/home/*", "/root/*", "/opt/*", "/data", "/data/*"]


def find_storage_copy(a):
    """the storage-mcp-servers copy the old web UI was installed from (the test_temp zips unpack it)"""
    import glob
    if a.get("source") and os.path.isfile(os.path.join(a["source"], "brain", "multiuser", "install-multiuser.sh")):
        return [os.path.realpath(a["source"])]
    found = []
    for h in STORAGE_HOMES:
        for d in glob.glob(R(h) + "/*/brain/multiuser/install-multiuser.sh") + glob.glob(R(h) + "/brain/multiuser/install-multiuser.sh"):
            found.append(os.path.realpath(os.path.dirname(os.path.dirname(os.path.dirname(d)))))
    return sorted(set(found))


def old_deployed_pairs(top):
    """(storage-mcp-servers path, file in /opt/paas) that the old installer copied as they were"""
    pairs = [("brain/multiuser/gate.js", "gate/gate.js"), ("brain/multiuser/paas-user", "bin/paas-user"),
             ("brain/multiuser/paas-git-credential", "bin/paas-git-credential"),
             ("brain/multiuser/managed_settings.py", "bin/paas-managed-settings"),
             ("brain/multiuser/paas-market-serve.py", "bin/paas-market-serve"),
             ("brain/marketplace/paas_market.py", "bin/paas-market"), ("brain/claude/tools/paas-team", "bin/paas-team"),
             ("brain/claude/tools/paas-library", "bin/paas-library")]
    for sub, dst in (("brain/ui/plugins", "ui-plugins"), ("brain/claude/tools", "tools")):
        base = os.path.join(top, sub)
        for d, dirs, files in os.walk(base):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            for f in files:
                rel = os.path.relpath(os.path.join(d, f), base)
                pairs.append((sub + "/" + rel, dst + "/" + rel))
    return pairs


def known_blobs(trees):
    known = {}
    for t in trees.values():
        for p, b in t.items():
            known.setdefault(p, set()).add(b)
    return known


def do_merge(a, src, rev, dst):
    """build the merged copy in dst; returns its state (conflicts kept in it)"""
    src_dir = current_source(a)
    new_files = scan(src)
    trees, order, meta = load_history()
    blobs = Blobs()
    state = {"rev": rev["sha"], "short": rev["short"], "old_source": src_dir, "new_source": dst}
    names, mine_loc, report = {}, {}, []
    base, mine, base_files, edits = None, {}, {}, {}
    storage = [] if (src_dir or a.get("no_source")) else find_storage_copy(a)
    if src_dir:
        say(f"your copy: {src_dir}")
        mine = scan(src_dir)
        base, score = find_base(mine, trees, order, src_dir)
        if score < 0.5:
            die(f"{src_dir} matches no paas-ui version in the package (best {score:.0%}). Give the right folder with "
                "--source, or install without merging: --source none")
        base_files = trees[base]
        for p in [p for p, b in mine.items() if b == LARGE and p in base_files]:
            mine[p] = base_files[p]
        known = known_blobs(trees)
        base_files = dict(base_files)
        for p, b in mine.items():   # a file as some other release had it (a partial update): not your change
            if b != base_files.get(p) and b in known.get(p, ()):
                base_files[p] = b
        m = meta[base]
        note(f"it came from {base[:7]} ({m['date']}: {m['subject'][:60]}), {score:.0%} of the files as they were")
        edits = hand_edits(deployed_pairs(src), known)
        # a hand edit only counts when the copy itself still has that file as it was
        edits = {p: v for p, v in edits.items() if mine.get(p) == base_files.get(p) and p in base_files}
        mine_loc = {p: os.path.join(src_dir, p) for p in mine}
    elif storage and os.path.exists(os.path.join(HERE, "history", "manifests-storage.json.gz")):
        ftrees, forder, fmeta = load_history("storage")
        pmap = json.load(open(os.path.join(HERE, "history", "pathmap-storage.json")))
        best = None
        for cand in storage:
            fm = scan(cand)
            fb, sc = find_base(fm, ftrees, forder, cand)
            if best is None or sc > best[2]:
                best = (cand, fm, sc, fb)
        cand, fmine, score, fbase = best
        if score < 0.5:
            die(f"{cand} matches no storage-mcp-servers version in the package (best {score:.0%}); give the right "
                "folder with --source, or install without carrying changes over: --source none")
        say(f"this VM runs the older web UI from storage-mcp-servers: {cand}")
        m = fmeta[fbase]
        note(f"it came from {fbase[:7]} ({m['date']}: {m['subject'][:60]}), {score:.0%} of the files as they were")
        note("this is the move to paas-ui (docs/MIGRATING.md): the old copy and its services stay as they are")
        state.update(migration=True, storage_source=cand, storage_base=fbase)
        fbase_files = ftrees[fbase]
        fknown = known_blobs(ftrees)
        removed = [p for p in fbase_files if p not in fmine]
        # your change = a file as no released version had it (a file from a later update zip, e.g. paas-kit, is not)
        changed = sorted(p for p in fmine if fmine[p] != fbase_files.get(p) and fmine[p] != LARGE
                         and "ui/bundle/" not in p and fmine[p] not in fknown.get(p, ()))
        # hand edits in /opt/paas, measured against what the old installer copied there
        fedits = {}
        for s, d in old_deployed_pairs(cand):
            f = os.path.join(OPT, d)
            if os.path.isfile(f) and not os.path.islink(f):
                data = read_entry(f)
                if is_text(data) and blob_id(data) not in fknown.get(s, set()) and fmine.get(s) == fbase_files.get(s):
                    fedits[s] = (f, data)
        carried, stays = [], []
        for fp in sorted(set(changed) | set(fedits)):
            pp = pmap.get(fp)
            if not pp or pp not in new_files:
                stays.append((fp, "not part of paas-ui: stays in " + cand))
                continue
            names[pp] = fp
            base_files[pp] = fbase_files.get(fp)
            if fp in fedits:
                edits[pp] = fedits[fp]
                mine[pp] = blob_id(fedits[fp][1])
            else:
                mine[pp] = fmine[fp]
                mine_loc[pp] = os.path.join(cand, fp)
            carried.append((fp, pp))
        # files neither side touched: the paas-ui version, so no base/mine entries for them
        for pp in new_files:
            if pp not in mine:
                mine[pp] = base_files[pp] = new_files[pp]
        say(f"your changes in {cand}: {len(changed)} file(s), and {len(fedits)} edited by hand in /opt/paas")
        if removed:
            note(f"({len(removed)} file(s) of that version are not in your copy; nothing is removed because of it)")
        if carried:
            note(f"{len(carried)} carried into paas-ui (merged with its version of the file):")
            for fp, pp in carried[:60]:
                note(f"   {fp}" + (f"  ->  {pp}" if fp != pp else "") + ("  (edited in /opt/paas)" if fp in fedits else ""))
        if stays:
            note(f"{len(stays)} not carried over (kept in the old copy and in the backup):")
            for fp, why in stays[:60]:
                note(f"   {fp}  ({why})")
            if len(stays) > 60:
                note(f"   ... and {len(stays) - 60} more: .offline/not-carried.txt in the new copy")
        report = stays
        sp = {fp: os.path.join(cand, fp) for fp in changed if fp in fmine}
        state["storage_patch"] = your_patch(sp, fbase_files, blobs, {fp: ("yours", "") for fp in sp}, {})
    else:
        say("no earlier web UI copy found on this VM: a first install of paas-ui")
        if not a.get("no_source"):
            note("(an older UI from storage-mcp-servers in an unusual folder: give it with --source DIR)")
    state["base"] = base
    plan = plan_merge(src, new_files, base_files, mine, src_dir, blobs, edits)
    yours = {p: w for p, (x, w) in plan.items() if x == "yours"}
    merges = [p for p, (x, w) in plan.items() if x == "merge"]
    gone_yours = [p for p, (x, w) in plan.items() if x == "gone" and "you removed" in w]
    news = sum(1 for p, (x, w) in plan.items() if x == "new" and new_files.get(p) != mine.get(p))
    say("the merge")
    if state.get("migration"):
        note(f"paas-ui's {len(new_files)} files, with your changes below")
    else:
        note(f"{news} file(s) new or updated from the package")
    note(f"{len(yours)} of your change(s) kept as they are" + (":" if yours else ""))
    for p, w in list(yours.items())[:40]:
        note(f"   {p}  ({w})")
    if gone_yours:
        note(f"{len(gone_yours)} file(s) you removed stay removed: " + ", ".join(gone_yours[:10]))
    note(f"{len(merges)} file(s) changed on both sides, merged line by line" + (":" if merges else ""))
    for p in merges[:40]:
        note(f"   {p}")
    for p, (x, w) in plan.items():
        if x == "new" and "had removed" in w:
            note(f"put back (you had removed it, the new version changed it): {p}")
    if edits:
        note("edited by hand in /opt/paas, counted as your changes: " + ", ".join(sorted(edits)[:10]))
    settings_note()
    if a.get("dry"):
        return plan, None
    if os.path.exists(dst):
        shutil.rmtree(dst)
    os.makedirs(dst)
    conflicts, merged = write_copy(dst, src, mine_loc, plan, base_files, blobs, edits)
    os.makedirs(os.path.join(dst, ".offline"), exist_ok=True)
    with open(os.path.join(dst, ".offline", "your-changes.patch"), "w") as f:
        f.write(state.pop("storage_patch", None) or your_patch(mine_loc, base_files, blobs, plan, edits, names))
    if report:
        with open(os.path.join(dst, ".offline", "not-carried.txt"), "w") as f:
            f.write("".join(f"{fp}\t{why}\n" for fp, why in report))
    state.update(conflicts=[c[0] for c in conflicts], conflict_notes=dict(conflicts), merged=merged,
                 yours=sorted(yours), at=time.strftime("%Y-%m-%d %H:%M:%S"))
    json.dump(state, open(os.path.join(dst, ".offline-merge.json"), "w"), indent=1)
    return plan, state


def settings_note():
    say("settings")
    note("kept: /etc/paas (accounts, ports, key, certificate), your own keys and hooks in managed-settings.json,")
    note("      managed-settings.d/, each person's MCP servers, skills, agents, chats and own CLAUDE.md lines")
    note("updated: the platform's keys (status line, theme, apiKeyHelper: yours becomes the fallback); 4 old deny rules")
    note("         removed; each person's look settings. A copy of all of it goes in the backup, and the install")
    note("         prints what changed (settings-changes.txt in the backup folder)")


def unresolved(dst, state):
    left = []
    for p in state.get("conflicts", []):
        f = os.path.join(dst, p)
        if os.path.exists(f + ".yours"):
            left.append(p + " (delete " + p + ".yours once you chose)")
            continue
        try:
            data = open(f, "rb").read()
        except OSError:
            continue
        if CONFLICT.encode() in data or b"\n>>>>>>> new" in data:
            left.append(p)
    return left


def installer_running(dst):
    """an installer of the new copy still at work (the offline installer was cut off, its child was not)"""
    if ROOT or not dst:
        return []
    out = []
    for pid in os.listdir("/proc"):
        if not pid.isdigit() or int(pid) == os.getpid():
            continue
        try:
            cmd = open(f"/proc/{pid}/cmdline", "rb").read().replace(b"\0", b" ").decode("utf-8", "replace")
        except OSError:
            continue
        if dst in cmd and ("install" in cmd):
            out.append(pid)
    return out


def wait_running(dst):
    busy = installer_running(dst)
    if busy:
        die(f"the installer of {dst} is still running (pid {', '.join(busy)}): wait for it to end, then run this again")


def cmd_install(a, resume=False):
    need_root()
    src, rev = package()
    if not os.path.exists(MARK) or resume:
        ui_stage()      # a small package's new web UI, made and checked before anything else changes
    if os.path.exists(MARK):
        m = json.load(open(MARK))
        if not resume:
            die(f"an install started {m.get('at')} did not finish (phase: {m.get('phase')}). The VM may be half "
                f"upgraded even if it looks fine. Either go back:  sh install.sh rollback   or try again from the "
                f"same backup:  sh install.sh resume", 3)
        dst, backup = m["new_source"], m["backup"]
        wait_running(dst)
        say(f"resuming the install of {dst} (backup {backup} is kept as it is)")
    else:
        if resume:
            die("nothing to resume (no install under way)")
        verify_package(src, rev)
        dst = os.path.realpath(a["to"]) if a.get("to") else os.path.join(RELEASES, rev["short"])
        cur = current_source(a)
        if cur and os.path.realpath(cur) == os.path.realpath(dst):
            die(f"{dst} is the copy running now; give another place with --to")
        state = None
        sf = os.path.join(dst, ".offline-merge.json")
        if os.path.exists(sf) and not a.get("redo"):
            state = json.load(open(sf))
            if state.get("rev") != rev["sha"]:
                state = None
            else:
                say(f"using the merge made {state.get('at')} in {dst} (--redo-merge to merge again)")
        if state is None:
            if free(os.path.dirname(dst)) < du([src], set()) * 1.1:
                die(f"not enough room for the new copy in {os.path.dirname(dst)}; free some space or use --to")
            plan, state = do_merge(a, src, rev, dst)
        left = unresolved(dst, state)
        if left and a.get("take_new"):
            for p in state.get("conflicts", []):
                f = os.path.join(dst, p)
                keep = os.path.join(dst, ".offline", "yours", p)
                os.makedirs(os.path.dirname(keep), exist_ok=True)
                if os.path.exists(f + ".yours"):
                    os.replace(f + ".yours", keep)
                elif os.path.exists(f):
                    shutil.copy2(f, keep + ".conflict")
                    copy_entry(os.path.join(src, p), f)
            note(f"--take-new: the package's version of {len(left)} file(s); yours are in {dst}/.offline/yours/")
            left = []
        if left:
            print()
            say(f"{len(left)} file(s) need you before anything is installed (the VM is unchanged):")
            for p in left:
                note(f"{dst}/{p}")
            note("fix them (keep the part you want between <<<<<<< yours / ======= / >>>>>>> new), then run the same")
            note("command again. Or take the package's version of each with --take-new (yours are kept aside).")
            note("Your changes as a patch: " + os.path.join(dst, ".offline", "your-changes.patch"))
            sys.exit(2)
        if not a.get("yes"):
            if not sys.stdin.isatty():
                die("add --yes to install without a terminal")
            ans = input(f"\nInstall {dst} now? Everyone's web UI restarts once. [y/N] ").strip().lower()
            if ans not in ("y", "yes"):
                die("stopped; nothing installed (the merged copy stays in " + dst + ")")
        stamp = time.strftime("%Y%m%d-%H%M%S")
        st = {"at": stamp, "rev": rev["sha"], "short": rev["short"], "old_source": cur, "new_source": dst,
              "base": state.get("base")}
        backup = make_backup(stamp, st)
        if os.path.isdir(os.path.join(dst, ".offline")):
            shutil.copy2(os.path.join(dst, ".offline-merge.json"), os.path.join(backup, "merge.json"))
            pf = os.path.join(dst, ".offline", "your-changes.patch")
            if os.path.exists(pf):
                shutil.copy2(pf, os.path.join(backup, "your-changes.patch"))
        json.dump({"at": stamp, "phase": "installing", "backup": backup, "new_source": dst, "old_source": cur},
                  open(MARK, "w"), indent=1)
        if state.get("migration"):
            mc = migrate_conf()
            if mc:
                say("settings of the old install carried over into /etc/paas/install.conf")
                note("brains (your teams): " + (mc["BRAINS"] or "none") + "; sign-in groups: " + (mc["GROUPS_CSV"] or "-"))
    say(f"installing {dst} (this restarts the gate and everyone's UI once)")
    os.chmod(dst, 0o755)
    env = dict(os.environ, PAAS_SOURCE=dst)
    if ROOT:
        r = subprocess.run(os.environ.get("PAAS_OFFLINE_FAKE_INSTALL", "true"), shell=True, cwd=dst, env=env)
    elif subprocess.run(["python3", "-c", "import yaml"], capture_output=True).returncode == 0:
        r = subprocess.run(["python3", os.path.join(dst, "server", "paas"), "install"], cwd=dst, env=env)
    else:
        r = subprocess.run(["sh", os.path.join(dst, "install.sh")], cwd=dst, env=dict(env, PAAS_FROM_APPLY="1"))
    m = json.load(open(MARK))
    m["phase"] = "checking" if r.returncode == 0 else "install failed"
    json.dump(m, open(MARK, "w"), indent=1)
    say("checking the result")
    os.remove(MARK)  # the check must not count the marker; put back below when it fails
    bad = check(dst, quiet=False) if r.returncode == 0 else [f"the installer stopped with code {r.returncode}"]
    if bad:
        json.dump(m, open(MARK, "w"), indent=1)
        if a.get("no_rollback"):
            die("the check failed and --no-rollback was given: the VM is left as it is. Go back with: sh install.sh "
                "rollback", 4)
        print()
        say("the check failed: going back to the backup")
        restore(m["backup"])
        die("the upgrade was undone; the problems: " + "; ".join(bad), 4)
    lines, managed = settings_changes(m["backup"])
    if lines:
        say("settings the install changed (all of it: " + os.path.join(m["backup"], "settings-changes.txt") + ")")
        for x in lines[:managed][:30]:
            note(x)
        people = sum(1 for x in lines[managed:] if not x.startswith("  "))
        if people:
            note(f"and the settings.json of {people} person(s): their look and values that only repeated the VM's")
    json.dump({"rev": rev["sha"], "short": rev["short"], "source": dst, "backup": m["backup"],
               "old_source": m.get("old_source"), "at": time.strftime("%Y-%m-%d %H:%M:%S")},
              open(RELEASE, "w"), indent=1)
    print()
    say(f"installed paas-ui {rev['short']} from {dst}")
    note(f"the old copy is untouched: {m.get('old_source') or '-'}; back to it: sh install.sh rollback")
    note(f"backup: {m['backup']}")


def cmd_rollback(a):
    need_root()
    if os.path.exists(MARK):
        m = json.load(open(MARK))
        wait_running(m.get("new_source"))
        d = m["backup"]
    elif os.path.exists(RELEASE):
        d = json.load(open(RELEASE))["backup"]
    else:
        import glob
        ds = sorted(x for x in glob.glob(os.path.join(BACKUPS, "offline-*")) if not x.endswith(".undone"))
        if not ds:
            die("nothing to roll back (no backup made by this installer)")
        d = ds[-1]
    if not os.path.isdir(d):
        die(f"the backup {d} is gone")
    restore(d)


def cmd_check(a):
    src = None
    if os.path.exists(RELEASE):
        src = json.load(open(RELEASE)).get("source")
    elif os.path.exists(os.path.join(OPT, "source")):
        src = current_source({})
    if os.path.exists(MARK):
        src = json.load(open(MARK)).get("new_source")
    say(f"checking the installed paas-ui ({src or 'unknown copy'})")
    bad = check(src)
    sys.exit(1 if bad else 0)


def parse(argv):
    a = {"cmd": "install"}
    it = iter(argv)
    for x in it:
        if x in ("install", "plan", "check", "rollback", "resume"):
            a["cmd"] = x
        elif x == "--source":
            a["source"] = next(it, "")
        elif x == "--to":
            a["to"] = next(it, "")
        elif x == "--yes":
            a["yes"] = True
        elif x == "--no-rollback":
            a["no_rollback"] = True
        elif x == "--take-new":
            a["take_new"] = True
        elif x == "--redo-merge":
            a["redo"] = True
        elif x in ("-h", "--help", "help"):
            print(__doc__)
            sys.exit(0)
        else:
            die(f"unknown argument {x} (sh install.sh --help)")
    if a.get("source") == "none":
        a["source"] = None
        a["no_source"] = True
    return a


def main():
    os.umask(0o022)   # the new copy is code root runs: never group- or world-writable, whatever the shell's umask
    a = parse(sys.argv[1:])
    if a.get("no_source"):
        global current_source
        current_source = lambda _a: None  # noqa: E731
    if a["cmd"] in ("plan", "install", "resume"):
        assemble(a)
    if a["cmd"] == "plan":
        src, rev = package()
        verify_package(src, rev)
        a["dry"] = True
        do_merge(a, src, rev, None)
        print("\nplan only: nothing changed. Install with: sudo sh install.sh")
    elif a["cmd"] == "install":
        cmd_install(a)
    elif a["cmd"] == "resume":
        cmd_install(a, resume=True)
    elif a["cmd"] == "rollback":
        cmd_rollback(a)
    elif a["cmd"] == "check":
        cmd_check(a)


if __name__ == "__main__":
    main()
