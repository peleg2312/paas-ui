"""Marketplace items that come with a brain picked in the Brain tab (paas-brain): labelled as the brain's, never removed,
turned off or added again from the Marketplace. No root needed: python3 tests/test_market_brain.py"""
import json, os, subprocess, sys, tempfile

here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "market", "paas_market.py")
base = tempfile.mkdtemp(prefix="mkbrain-")
home = os.path.join(base, "home")
claude = os.path.join(home, ".claude")
src = os.path.join(base, "sources", "storage")                       # the brain's Marketplace section (paas-brain market add)
os.makedirs(os.path.join(src, ".claude-plugin"))
os.makedirs(os.path.join(src, "plugins", "storage-tools", "skills", "nas-health"))
with open(os.path.join(src, ".claude-plugin", "marketplace.json"), "w") as f:
    json.dump({"name": "storage-brain", "plugins": [{"name": "storage-tools", "source": "./plugins/storage-tools",
                                                       "description": "NAS and SAN tools"}]}, f)
with open(os.path.join(src, "plugins", "storage-tools", "skills", "nas-health", "SKILL.md"), "w") as f:
    f.write("---\nname: nas-health\ndescription: Check NAS health\n---\nRun the checks.\n")
other = os.path.join(base, "sources", "extras")                      # an ordinary source: stays an ordinary plugin
os.makedirs(os.path.join(other, ".claude-plugin"))
os.makedirs(os.path.join(other, "plugins", "pdf"))
with open(os.path.join(other, ".claude-plugin", "marketplace.json"), "w") as f:
    json.dump({"name": "extras", "plugins": [{"name": "pdf", "source": "./plugins/pdf", "description": "PDF tools"}]}, f)
os.makedirs(os.path.join(base, "marketplace"))
with open(os.path.join(base, "marketplace", "index.json"), "w") as f:
    json.dump([], f)
os.makedirs(os.path.join(claude, "plugins"))
with open(os.path.join(claude, "plugins", "installed_plugins.json"), "w") as f:
    json.dump({"plugins": {"storage-tools@storage-brain": [{}], "pdf@extras": [{}]}}, f)
with open(os.path.join(claude, "paas-brains.json"), "w") as f:
    json.dump({"on": {"storage": {"plugins": ["storage-tools@storage-brain"], "marketplace": "storage-brain"}}}, f)
env = {"HOME": home, "PATH": "/usr/bin:/bin", "PAAS_MARKET": os.path.join(base, "marketplace"),
       "PAAS_PLUGINS": os.path.join(base, "plugins"), "PAAS_SOURCES": os.path.join(base, "sources"),
       "PAAS_TEAMS": os.path.join(base, "teams")}


def run(*args, ok=True):
    r = subprocess.run([sys.executable, tool, *args], capture_output=True, text=True, env=env)
    assert (r.returncode == 0) == ok, (args, r.stdout, r.stderr)
    return r.stdout


rows = {r["id"]: r for r in json.loads(run("list", "--json"))}
p = rows["plugin/storage-tools@storage"]
assert p.get("brain") == "storage" and p["added"] and p["enabled"], p
s = rows["skill/nas-health@storage"]
assert s.get("brain") == "storage" and s["added"], s                  # comes with the brain's plugin: not to add again
assert "brain" not in rows["plugin/pdf@extras"], rows["plugin/pdf@extras"]
for cmd in ("remove", "disable", "add"):
    out = run(cmd, "plugin/storage-tools@storage")
    assert "comes with your brain storage" in out, (cmd, out)
assert "comes with your brain storage" in run("add", "skill/nas-health@storage")
assert not os.path.exists(os.path.join(claude, "skills", "nas-health"))    # nothing copied
# brain off: an ordinary item again
with open(os.path.join(claude, "paas-brains.json"), "w") as f:
    json.dump({"on": {}}, f)
rows = {r["id"]: r for r in json.loads(run("list", "--json"))}
assert "brain" not in rows["plugin/storage-tools@storage"] and not rows["skill/nas-health@storage"]["added"]
print("ok: brain items labelled and guarded")
