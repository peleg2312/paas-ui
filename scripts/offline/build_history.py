#!/usr/bin/env python3
"""Write history/manifests.json.gz and history/blobs.tar.gz for the offline installer (scripts/make-offline-installer.sh).

  python3 build_history.py <repo> <rev> <out dir> [--also <name> <repo> <rev>]

--also: another repository the VM may run instead (storage-mcp-servers, where the web UI lived before): its manifests
(manifests-<name>.json.gz), its text file versions (in the same blobs.tar.gz) and pathmap-<name>.json: its path -> the
path of the same file here, from files that were copied as they were (same content), else by the folders that moved.

manifests: every commit reachable from <rev>, oldest first, each as the files added/changed/removed against its first
parent: lets the VM find which version its copy came from. blobs: every text file version (< 1 MB, not ui/bundle)
those commits hold, named by git blob id: the base of the three-way merge of the VM's own changes.
"""
import gzip
import io
import json
import os
import subprocess
import sys
import tarfile

repo, rev, out = sys.argv[1:4]
also = sys.argv[sys.argv.index("--also") + 1:sys.argv.index("--also") + 4] if "--also" in sys.argv else None
# where the web UI's folders went when it moved out of storage-mcp-servers (used when content does not tell)
MOVED = [("brain/multiuser/", "server/"), ("brain/ui/plugins/", "ui/tabs/"), ("brain/ui/brand/", "ui/build/brand/"),
         ("brain/ui/build-bundle.sh", "ui/build/build-bundle.sh"), ("brain/ui/install-ui.sh", "ui/install-ui.sh"),
         ("brain/ui/branding.json", "ui/branding.json"), ("brain/claude/tools/", "tools/claude-tools/"),
         ("brain/marketplace/", "market/"), ("brain/plugins/", "plugins/")]


def history(repo, rev, want):
    def git(*a, **k):
        return subprocess.run(["git", "-C", repo] + list(a), check=True, capture_output=True, **k).stdout
    commits = git("rev-list", "--topo-order", "--reverse", "--parents", rev, text=True).split("\n")
    present = {}  # objects this clone holds and their sizes (a partial clone lacks the big ones: never fetch them)
    for rec in git("cat-file", "--batch-all-objects", "--batch-check=%(objectname) %(objecttype) %(objectsize)",
                   text=True).split("\n"):
        x = rec.split()
        if len(x) == 3 and x[1] == "blob":
            present[x[0]] = int(x[2])
    info = {}
    for rec in git("log", "--format=%H%x00%ad%x00%s", "--date=short", rev, text=True).split("\n"):
        x = rec.split("\0")
        if len(x) == 3:
            info[x[0]] = x[1:]
    trees, entries = {}, []
    for line in commits:
        if not line.strip():
            continue
        shas = line.split()
        sha, parents = shas[0], shas[1:]
        files = {}
        for rec in git("ls-tree", "-r", "-z", sha).split(b"\0"):
            if not rec:
                continue
            meta, path = rec.split(b"\t", 1)
            mode, typ, blob = meta.split()
            if typ != b"blob":
                continue
            p = path.decode("utf-8", "surrogateescape")
            b = blob.decode()
            files[p] = b
            if "ui/bundle/" not in p and present.get(b, 1 << 30) < 1 << 20:
                want[b] = 1
        trees[sha] = files
        base = trees.get(parents[0]) if parents else None
        if base is None:
            entries.append({"sha": sha, "add": files})
        else:
            add = {p: b for p, b in files.items() if base.get(p) != b}
            dele = [p for p in base if p not in files]
            entries.append({"sha": sha, "from": parents[0], "add": add, "del": dele})
        entries[-1]["date"], entries[-1]["subject"] = info.get(sha, ["", ""])
    return trees, entries


want = {}
trees, entries = history(repo, rev, want)
os.makedirs(out, exist_ok=True)
with gzip.open(os.path.join(out, "manifests.json.gz"), "wt") as f:
    json.dump({"rev": rev, "commits": entries}, f, separators=(",", ":"))
if also:
    name, frepo, frev = also
    fwant = {}
    ftrees, fentries = history(frepo, frev, fwant)
    with gzip.open(os.path.join(out, f"manifests-{name}.json.gz"), "wt") as f:
        json.dump({"rev": frev, "commits": fentries}, f, separators=(",", ":"))
    head = trees[entries[-1]["sha"]]
    where = {}
    for t in trees.values():
        for p, b in t.items():
            if p in head:
                where.setdefault(b, set()).add(p)
    seen = {}
    for t in ftrees.values():
        for p, b in t.items():
            seen.setdefault(p, set()).add(b)
    pmap = {}
    for p, blobs in seen.items():
        if "ui/bundle/" in p:
            continue
        hits = set()
        for b in blobs:
            hits |= where.get(b, set())
        same_name = {h for h in hits if os.path.basename(h) == os.path.basename(p)}
        if len(same_name) == 1:
            pmap[p] = same_name.pop()
            continue
        for a, b in MOVED:
            if p == a or (a.endswith("/") and p.startswith(a)):
                q = b + p[len(a):] if a.endswith("/") else b
                if q in head:
                    pmap[p] = q
                break
    json.dump(pmap, open(os.path.join(out, f"pathmap-{name}.json"), "w"), indent=0, sort_keys=True)
    # only the versions of files that moved here can be merged: the rest of that repository is not needed
    for t in ftrees.values():
        for p, b in t.items():
            if p in pmap and b in fwant:
                want[b] = 1
    print(f"{name}: {len(fentries)} commits, {len(pmap)} files mapped to their place here")
# the blobs, text only
readers = [subprocess.Popen(["git", "-C", r, "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
           for r in [repo] + ([also[1]] if also else [])]


def blob(b):
    for p in readers:
        p.stdin.write((b + "\n").encode())
        p.stdin.flush()
        head = p.stdout.readline().split()
        if len(head) < 3 or head[1] == b"missing":
            continue
        data = p.stdout.read(int(head[2]))
        p.stdout.read(1)
        return data
    return None


n = 0
with tarfile.open(os.path.join(out, "blobs.tar.gz"), "w:gz") as t:
    for b in want:
        data = blob(b)
        if data is None or b"\0" in data[:8192]:
            continue
        ti = tarfile.TarInfo(b)
        ti.size = len(data)
        ti.mtime = 0
        t.addfile(ti, io.BytesIO(data))
        n += 1
for p in readers:
    p.stdin.close()
    p.wait()
print(f"history: {len(entries)} commits, {n} text file versions")
