"""paas-settings: one person's settings checked against the layers (VM, team brain, model, omp) and fixed.

Runs the real server/paas-settings and server/paas-brain in a temporary VM layout (no root, no claude), with a fake
paas-model and paas-omp that speak their JSON. python3 tests/test_settings.py
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, "server", "paas-settings")
BRAIN = os.path.join(ROOT, "server", "paas-brain")


def wj(p, v):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        json.dump(v, f, indent=2)


def rj(p):
    with open(p) as f:
        return json.load(f)


class Settings(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp(prefix="paas-settings-test-")
        t = self.t
        self.home = os.path.join(t, "home")
        self.claude = os.path.join(self.home, ".claude")
        os.makedirs(self.claude)
        self.managed = os.path.join(t, "etc-claude-code", "managed-settings.json")
        wj(self.managed, {"apiKeyHelper": "/opt/paas/bin/paas-api-key", "model": "opus", "theme": "custom:paas",
                          "statusLine": {"type": "command", "command": "python3 status.py"},
                          "env": {"DISABLE_AUTOUPDATER": "1"}, "permissions": {"deny": ["WebFetch"]}})
        # a folder brain with a skill, rules, a setting and a tab
        src = os.path.join(t, "src-brain")
        os.makedirs(os.path.join(src, "skills", "triage"))
        with open(os.path.join(src, "skills", "triage", "SKILL.md"), "w") as f:
            f.write("---\nname: triage\ndescription: x\n---\nsteps\n")
        with open(os.path.join(src, "CLAUDE.md"), "w") as f:
            f.write("# rules\n")
        os.makedirs(os.path.join(src, "paas", "tabs", "board"))
        wj(os.path.join(src, "paas", "tabs", "board", "manifest.json"), {"name": "board"})
        self.brains = os.path.join(t, "brains")
        self.etc = os.path.join(t, "etc-brains")
        os.makedirs(self.brains)
        shutil.copytree(src, os.path.join(self.brains, "teamx"))
        wj(os.path.join(self.etc, "brains.json"), {"teamx": {"url": src, "default": True}})
        with open(os.path.join(self.etc, "teamx.env"), "w") as f:
            f.write("TEAMX_URL=http://teamx\n")
        self.tabs = os.path.join(t, "ui-tabs")
        os.makedirs(os.path.join(self.tabs, "paas-help"))
        with open(os.path.join(self.tabs, "paas-help", "index.js"), "w") as f:
            f.write("export function mount(){}\n")
        self.bin = os.path.join(t, "bin")
        os.makedirs(self.bin)
        self.env = {"PATH": "/usr/bin:/bin", "HOME": self.home, "LANG": "C.UTF-8", "CLAUDE_CLI_PATH": "",
                    "PAAS_DIR": os.path.join(t, "opt"), "PAAS_MANAGED_SETTINGS": self.managed,
                    "PAAS_BRAINS": self.brains, "PAAS_BRAINS_ETC": self.etc, "PAAS_UI_TABS": self.tabs,
                    "PAAS_BRAIN_BIN": BRAIN, "PAAS_MODEL_BIN": os.path.join(self.bin, "none"),
                    "PAAS_OMP_BIN": os.path.join(self.bin, "none"), "PAAS_USERS_ETC": os.path.join(t, "users"),
                    "PAAS_SETTINGS_STATUS": os.path.join(t, "status.json"), "PAAS_SETTINGS_LOCK": os.path.join(t, "lock"),
                    "PAAS_SETTINGS_ME": "alice", "PAAS_ROOT_ENV": json.dumps({"HTTPS_CA_FILE": "/etc/ca.pem"})}
        # the platform's first setup of alice: provision (sync-user, tabs) then paas-brain sync (default brain on)
        self.run_("sync-user")
        shutil.copytree(os.path.join(self.tabs, "paas-help"), os.path.join(self.home, ".claude-code-ui", "plugins", "paas-help"))
        r = subprocess.run([sys.executable, BRAIN, "sync"], env=self.env, capture_output=True, text=True, cwd=self.home)
        self.assertEqual(r.returncode, 0, r.stderr)

    def tearDown(self):
        shutil.rmtree(self.t, ignore_errors=True)

    def run_(self, *args):
        r = subprocess.run([sys.executable, TOOL, *args], env=self.env, capture_output=True, text=True, cwd=self.home)
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        return r.stdout

    def check(self):
        return json.loads(self.run_("check", "--me", "--json"))["items"]

    def settings(self):
        return rj(os.path.join(self.claude, "settings.json"))

    def test_fresh_person_is_in_sync(self):
        self.assertEqual(self.check(), [])
        s = self.settings()
        self.assertEqual(s["statusLine"], {"type": "command", "command": "python3 status.py"})
        self.assertEqual(s["env"]["HTTPS_CA_FILE"], "/etc/ca.pem")
        self.assertEqual(s["env"]["TEAMX_URL"], "http://teamx")
        self.assertTrue(rj(os.path.join(self.home, ".claude.json"))["hasCompletedOnboarding"])

    def test_tampering_is_found_and_fixed(self):
        s = self.settings()
        s["statusLine"] = {"type": "command", "command": "old"}            # an old copy of the look
        s["env"]["DISABLE_AUTOUPDATER"] = "0"                               # dead: the VM sets it
        s["env"]["TEAMX_URL"] = "http://elsewhere"                          # the brain's value changed by hand
        s["env"]["HTTPS_CA_FILE"] = "/tmp/other.pem"                        # root's shared value changed
        s["env"]["MY_OWN"] = "kept"                                         # personal: never drift
        s["enabledPlugins"] = {k: False for k in s["enabledPlugins"]}       # the team brain switched off by hand
        s["apiKeyHelper"] = "/home/alice/mykey.sh"                          # dead: the VM's helper wins
        wj(os.path.join(self.claude, "settings.json"), s)
        with open(os.path.join(self.claude, "CLAUDE.md"), "w") as f:
            f.write("# mine\n")                                             # the brain's rules import removed
        shutil.rmtree(os.path.join(self.home, ".claude-code-ui", "plugins", "brain-teamx-board"))
        with open(os.path.join(self.home, ".claude-code-ui", "plugins", "paas-help", "index.js"), "a") as f:
            f.write("// old\n")
        whats = " | ".join(i["what"] for i in self.check())
        for want in ("statusLine differs", "env DISABLE_AUTOUPDATER has no effect", "env TEAMX_URL differs",
                     "env HTTPS_CA_FILE differs", "is not enabled", "rules are not imported", "tab brain-teamx-board is missing",
                     "UI tab paas-help is an older copy", "apiKeyHelper has no effect"):
            self.assertIn(want, whats)
        self.assertNotIn("MY_OWN", whats)
        # fix as the person (root's timer runs provision first; here paas-brain sync is run by fix itself)
        shutil.rmtree(os.path.join(self.home, ".claude-code-ui", "plugins", "paas-help"))   # provision's part
        shutil.copytree(os.path.join(self.tabs, "paas-help"), os.path.join(self.home, ".claude-code-ui", "plugins", "paas-help"))
        self.run_("fix", "--me", "--quiet")
        self.assertEqual(self.check(), [])
        s = self.settings()
        self.assertEqual(s["env"]["MY_OWN"], "kept")
        self.assertNotIn("DISABLE_AUTOUPDATER", s["env"])
        self.assertNotIn("apiKeyHelper", s)
        self.assertTrue(os.path.exists(os.path.join(self.claude, "settings.json.paas-bak")))

    def test_root_changes_reach_the_person(self):
        m = rj(self.managed)
        m["statusLine"] = {"type": "command", "command": "python3 new-status.py"}
        m["spinnerTipsOverride"] = {"tips": ["new"]}
        wj(self.managed, m)
        self.env["PAAS_ROOT_ENV"] = json.dumps({"NEW_SHARED": "1"})          # HTTPS_CA_FILE no longer shared
        whats = " | ".join(i["what"] for i in self.check())
        for want in ("statusLine differs", "spinnerTipsOverride differs", "env NEW_SHARED differs",
                     "env HTTPS_CA_FILE is no longer shared"):
            self.assertIn(want, whats)
        self.run_("sync-user")
        self.assertEqual(self.check(), [])
        s = self.settings()
        self.assertEqual(s["statusLine"]["command"], "python3 new-status.py")
        self.assertNotIn("HTTPS_CA_FILE", s["env"])
        self.assertEqual(s["env"]["NEW_SHARED"], "1")

    def test_team_rules_with_imports_are_not_drift(self):
        # rules/main.md importing its neighbours (@~/.claude/brain/x.md): paas-brain writes one @line per file
        d = os.path.join(self.brains, "teamx")
        os.remove(os.path.join(d, "CLAUDE.md"))
        os.makedirs(os.path.join(d, "rules"))
        with open(os.path.join(d, "rules", "main.md"), "w") as f:
            f.write("@~/.claude/brain/persona.md\n")
        with open(os.path.join(d, "rules", "persona.md"), "w") as f:
            f.write("be brief\n")
        r = subprocess.run([sys.executable, BRAIN, "sync"], env=self.env, capture_output=True, text=True, cwd=self.home)
        self.assertEqual(r.returncode, 0, r.stderr)
        with open(os.path.join(self.claude, "CLAUDE.md")) as f:
            self.assertIn("persona.md", f.read())
        self.assertEqual([i["what"] for i in self.check() if "rules" in i["what"]], [])

    def test_brain_layer(self):
        # a required brain that is not on, and an update waiting for the one that is
        # copy the brain's own files only: the generated marketplace.json would name it paas-teamx
        # (root re-derives it, a person does not), and two brains would fight over one marketplace
        shutil.copytree(os.path.join(self.brains, "teamx"), os.path.join(self.brains, "guard"),
                        ignore=shutil.ignore_patterns(".claude-plugin"))
        reg = rj(os.path.join(self.etc, "brains.json"))
        reg["guard"] = {"url": "x", "required": True}
        wj(os.path.join(self.etc, "brains.json"), reg)
        with open(os.path.join(self.brains, "teamx", "CLAUDE.md"), "a") as f:
            f.write("more\n")
        os.utime(os.path.join(self.brains, "teamx", "CLAUDE.md"), (1, 1))
        whats = " | ".join(i["what"] for i in self.check())
        self.assertIn("required brain guard is not on", whats)
        self.assertIn("brain teamx has an update not applied yet", whats)
        self.run_("fix", "--me", "--quiet")
        self.assertEqual([i["what"] for i in self.check()], [])

    def test_model_and_omp_layers(self):
        pm = os.path.join(self.bin, "paas-model")
        with open(pm, "w") as f:
            f.write("#!/bin/sh\ncase $1 in current) echo '{\"profile\":\"ds\",\"source\":\"default\",\"applied\":null,\"stale\":true}';;"
                    " apply) touch \"$HOME/applied\";; esac\n")
        os.chmod(pm, 0o755)
        po = os.path.join(self.bin, "paas-omp")
        with open(po, "w") as f:
            f.write("#!/bin/sh\ncase $1 in status) echo '{\"installed\":true,\"team_model\":true,"
                    "\"managed\":{\"models.yml\":false,\"config.yml\":true},\"mirrored_mcp\":[]}';; sync) touch \"$HOME/omp-synced\";; esac\n")
        os.chmod(po, 0o755)
        self.env["PAAS_MODEL_BIN"], self.env["PAAS_OMP_BIN"] = pm, po
        wj(os.path.join(self.home, ".claude.json"), {"hasCompletedOnboarding": True, "mcpServers": {"jira": {"command": "jira-mcp"}}})
        agent = os.path.join(self.home, ".omp", "agent")
        os.makedirs(agent)
        with open(os.path.join(agent, "models.yml"), "w") as f:
            f.write("my own\n")
        items = self.check()
        layers = {(i["layer"], i["what"]) for i in items}
        self.assertIn(("model", "model profile not applied"), layers)
        self.assertIn(("omp", "omp models.yml is the person's own, not the team's model"), layers)
        self.assertIn(("omp", "omp does not import the rules (AGENTS.md)"), layers)
        self.assertIn(("omp", "omp MCP servers differ from Claude's"), layers)
        self.run_("fix", "--me", "--quiet")
        self.assertTrue(os.path.exists(os.path.join(self.home, "applied")))
        self.assertTrue(os.path.exists(os.path.join(self.home, "omp-synced")))
        self.assertTrue(os.path.exists(os.path.join(agent, "models.yml.paas-bak")))

    def test_show_lists_the_layers_and_personal_additions(self):
        os.makedirs(os.path.join(self.claude, "skills", "my-skill"))
        wj(os.path.join(self.home, ".claude.json"), {"hasCompletedOnboarding": True, "mcpServers": {"jira": {"command": "j"}}})
        out = json.loads(self.run_("show", "--json"))
        layers = {L["layer"]: L for L in out["layers"]}
        self.assertEqual(set(layers), {"vm", "brain", "personal"})
        self.assertIn("teamx", layers["brain"]["values"])
        self.assertEqual(layers["personal"]["values"]["MCP servers"], ["jira"])
        self.assertEqual(layers["personal"]["values"]["skills"], ["my-skill"])
        self.assertEqual(out["items"], [])

    def test_broken_managed_file_is_reported(self):
        with open(self.managed, "w") as f:
            f.write("{oops")
        items = self.check()
        self.assertTrue(any("is not valid JSON" in i["what"] and not i["fix"] for i in items))


if __name__ == "__main__":
    unittest.main()
