#!/usr/bin/env python3
"""Turn a full offline package into a small one for a VM that runs paas-ui <base> (make-offline-installer.sh
--delta-from <base>): leave out of src/ every file that is the same at <base> (same content and mode; DELTA.json lists
them, the VM takes them from its <base> copy) and, when the web UI bundle changed, put in only the files of the UI that
changed (ui-delta.tar.gz + the new bundle's file list in DELTA.json) instead of the ~200 MB bundle.

  python3 -I make_delta.py <repo> <base sha> <new sha> <package dir>

Run after src/ and SHA256SUMS are written. Python 3.9 standard library.
"""
import hashlib
import json
import os
import subprocess
import sys
import tarfile

SERVER = "app/dist-server/"   # always sent whole (~1 MB): ui/install-ui.sh edits files there in the installed UI


def tree(root, rev):
    out = subprocess.run(["git", "-C", root, "ls-tree", "-r", "-z", rev], capture_output=True, check=True).stdout
    t = {}
    for e in out.split(b"\0"):
        if e:
            meta, path = e.split(b"\t", 1)
            mode, _typ, blob = meta.decode().split()
            t[path.decode()] = (mode, blob)
    return t


def parts(names):
    return sorted(p for p in names if p.startswith("ui/bundle/paas-ui-") and ".tar.gz.part-" in p)


def listing(fileobj):
    """{path below paas-ui/: [kind, mode, sha256 or link target]} of a bundle tar.gz stream"""
    out = {}
    with tarfile.open(fileobj=fileobj, mode="r|gz") as t:
        for m in t:
            name = m.name[len("paas-ui/"):] if m.name.startswith("paas-ui/") else None
            if not name or os.path.basename(name).startswith("._"):
                continue
            if m.isdir():
                out[name.rstrip("/")] = ["d", m.mode & 0o7777, ""]
            elif m.islnk():    # a hard link: the same content as the file it names
                out[name] = ["h", m.mode & 0o7777, m.linkname[len("paas-ui/"):] if m.linkname.startswith("paas-ui/") else m.linkname]
            elif m.issym():
                out[name] = ["l", 0o777, m.linkname]
            elif m.isfile():
                h = hashlib.sha256()
                f = t.extractfile(m)
                for b in iter(lambda: f.read(1 << 20), b""):
                    h.update(b)
                out[name] = ["f", m.mode & 0o7777, h.hexdigest()]
    return out


def cat_stream(paths):
    r, w = os.pipe()
    p = subprocess.Popen(["cat"] + paths, stdout=w)
    os.close(w)
    return p, os.fdopen(r, "rb")


def git_parts_stream(root, rev, names):
    r, w = os.pipe()
    sh = " && ".join(f"git -C '{root}' show '{rev}:{n}'" for n in names)
    p = subprocess.Popen(["sh", "-c", sh], stdout=w)
    os.close(w)
    return p, os.fdopen(r, "rb")


def main():
    root, base, new, pkg = sys.argv[1:5]
    src = os.path.join(pkg, "src")
    b, n = tree(root, base), tree(root, new)
    take = {p: v for p, v in n.items() if b.get(p) == v and v[0] in ("100644", "100755")}
    delta = {"base": base, "base_short": base[:7], "take": {p: v[1] for p, v in take.items()},
             "modes": {p: v[0] for p, v in take.items()}}
    newparts, oldparts = parts(n), parts(b)
    ui_changed = newparts and oldparts and b.get("ui/bundle/SHA256SUMS") != n.get("ui/bundle/SHA256SUMS")
    if ui_changed:
        p1, f1 = git_parts_stream(root, base, oldparts)
        old = listing(f1)
        p1.wait()
        p2, f2 = cat_stream([os.path.join(src, x) for x in newparts])
        nl = listing(f2)
        p2.wait()
        changed = {k for k, v in nl.items() if (v[0] != "d" and (old.get(k) != v or k.startswith(SERVER))) or (v[0] == "d" and k not in old)}
        p3, f3 = cat_stream([os.path.join(src, x) for x in newparts])
        size = 0
        with tarfile.open(fileobj=f3, mode="r|gz") as t, \
                tarfile.open(os.path.join(pkg, "ui-delta.tar.gz"), "w:gz") as out:
            for m in t:
                name = m.name[len("paas-ui/"):] if m.name.startswith("paas-ui/") else None
                if name in changed:
                    m.name = name
                    out.addfile(m, t.extractfile(m) if m.isfile() else None)
                    size += m.size
        p3.wait()
        sums = open(os.path.join(src, "ui", "bundle", "SHA256SUMS")).read()
        delta["ui"] = {"old_sum": subprocess.run(["git", "-C", root, "show", f"{base}:ui/bundle/SHA256SUMS"],
                                                 capture_output=True, text=True, check=True).stdout,
                       "new_sum": sums, "parts": [os.path.basename(x) for x in newparts], "files": nl}
        for x in newparts:      # empty stand-ins: ui/install-ui.sh wants them there; it unpacks nothing (same checksum)
            open(os.path.join(src, x), "w").close()
        print(f"   web UI: {len(changed)} of {len(nl)} files changed ({size // 1024} KB), sent without the bundle")
    for p in take:
        os.remove(os.path.join(src, p))
    if ui_changed:
        keep = [ln for ln in open(os.path.join(pkg, "SHA256SUMS")) if ln.rstrip("\n").split("  ", 1)[1] not in newparts]
        open(os.path.join(pkg, "SHA256SUMS"), "w").writelines(keep)
    json.dump(delta, open(os.path.join(pkg, "DELTA.json"), "w"))
    print(f"   small package: {len(n) - len(take)} changed or new files, {len(take)} taken from {base[:7]} on the VM")


if __name__ == "__main__":
    main()
