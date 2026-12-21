"""paas: paas.yaml checked, turned into the installer's settings, applied once, imported from an older install.

Runs the real server/paas in a temporary /etc/paas and /opt/paas (no root) with stand-ins for the installer,
systemctl, paas-model, paas-kit, paas-settings and paas-user that log how they were called. python3 tests/test_paas.py
"""
import json
import pwd
import shutil
import os
import stat
import subprocess
import sys
import tarfile
import tempfile
import textwrap
import unittest

try:
    import yaml  # noqa: F401  paas needs it (python3-pyyaml)
except ImportError:
    print("SKIPPED: no PyYAML")
    sys.exit(77)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAAS = os.path.join(ROOT, "server", "paas")

FAKE = """#!/bin/sh
echo "$(basename "$0") $*" >> "{log}"
case "$(basename "$0") $1 $2" in
  "paas-model list --json") echo '{{"profiles":[]}}' ;;
  "paas-settings check --all") echo '{{"vm":[],"people":{{"bob":{{"items":[1]}}}}}}' ;;
  "paas-user list --json") echo '[{{"name":"bob","home":"/nonexistent"}}]' ;;
  "paas-model key"*) cat > "{log}.key" ;;
  "systemctl is-active"*) [ -e "{log}.down" ] && echo failed || echo active ;;
  "installer "*) cp "{etc}/install.conf" "{log}.conf" ;;
esac
exit 0
"""


class Paas(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp()
        self.etc, self.opt = os.path.join(self.t, "etc"), os.path.join(self.t, "opt")
        self.bin = os.path.join(self.opt, "bin")
        self.log = os.path.join(self.t, "calls.log")
        os.makedirs(self.etc)
        os.makedirs(self.bin)
        for n in ("paas-model", "paas-kit", "paas-settings", "paas-user", "systemctl", "installer"):
            p = os.path.join(self.bin, n)
            with open(p, "w") as f:
                f.write(FAKE.format(log=self.log, etc=self.etc))
            os.chmod(p, 0o755)
        self.env = {**os.environ, "PAAS_TEST": "1", "PAAS_ETC": self.etc, "PAAS_DIR": self.opt,
                    "PAAS_BIN_DIR": self.bin, "PAAS_SOURCE": ROOT, "PAAS_SYSTEMCTL": os.path.join(self.bin, "systemctl"),
                    "PAAS_INSTALL_CMD": os.path.join(self.bin, "installer"),
                    "PAAS_KIT_CONF": os.path.join(self.t, "kit", "kit.json")}

    def paas(self, *a, ok=True, stdin=None):
        r = subprocess.run([sys.executable, PAAS, *a], env=self.env, capture_output=True, text=True, input=stdin)
        if ok and r.returncode:
            self.fail(f"paas {' '.join(a)} -> {r.returncode}\n{r.stdout}\n{r.stderr}")
        return r

    def write(self, text):
        with open(os.path.join(self.etc, "paas.yaml"), "w") as f:
            f.write(textwrap.dedent(text))

    def calls(self):
        try:
            return open(self.log).read().splitlines()
        except OSError:
            return []

    def conf(self):
        out = {}
        for ln in open(os.path.join(self.etc, "install.conf")):
            if "=" in ln and not ln.startswith("#"):
                k, v = ln.rstrip("\n").split("=", 1)
                out[k] = v.strip("'")
        return out

    def secret(self, name, value):
        self.paas("secret", "set", name, stdin=value + "\n")

    # ------------------------------------------------------------------

    def test_check_reports_every_problem_and_changes_nothing(self):
        self.write("""
            sitee: {}
            model: {name: x}
            brains:
              list: {nas: {groups: [nas-team]}}
              default: san
            addons: {headroom: maybe}
            git: {token: missing-one}
            """)
        r = self.paas("apply", ok=False)
        self.assertEqual(r.returncode, 1)
        for want in ("sitee: unknown section", "addons.headroom: should be on or off", "model.base_url: needed",
                     "brains.list.nas.url: missing", "brains.default: san is not in brains.list",
                     "git.token: no secret missing-one"):
            self.assertIn(want, r.stderr)
        self.assertEqual(self.calls(), [])
        self.assertFalse(os.path.exists(os.path.join(self.etc, "install.conf")))

    def test_apply_renders_the_installer_settings_and_runs_it_once(self):
        self.secret("gl", "glpat-secret")
        self.write("""
            site: {people_at_once: 9}
            sign_in: {groups: [paas-users, Storage-Eng]}
            git: {host: GitLab.lab, token: gl}
            brains:
              list:
                nas: {url: https://gitlab.lab/b/nas.git, groups: [nas-team, ops]}
                san: {url: https://gitlab.lab/b/san.git}
              default: nas
              required: [san]
            marketplace: {git: https://gitlab.lab/p/market.git, branch: prod}
            addons: {sandbox: on, kit: off, headroom: on, schedule: on, login_banner: off}
            """)
        out = self.paas("apply").stdout
        self.assertIn("installer", out)
        c = self.conf()
        self.assertEqual(c["PEOPLE"], "9")
        self.assertEqual(c["GROUPS_CSV"], "storage-eng")
        self.assertEqual(c["GIT_HOST"], "gitlab.lab")
        self.assertEqual(c["BRAINS"], "nas=https://gitlab.lab/b/nas.git san=https://gitlab.lab/b/san.git")
        self.assertEqual(c["BRAIN_GROUPS"], "nas=nas-team,ops")
        self.assertEqual((c["DEFAULTS"], c["REQUIRED"]), ("nas", "san"))
        self.assertEqual((c["MARKET_GIT"], c["MARKET_BRANCH"]), ("https://gitlab.lab/p/market.git", "prod"))
        self.assertEqual((c["SANDBOX"], c["LOGIN_BANNER"]), ("on", "0"))
        self.assertEqual(c["NO_KIT"], "", "Headroom on brings the kit back even with kit: off")
        calls = self.calls()
        inst = [x for x in calls if x.startswith("installer")]
        self.assertEqual(len(inst), 1)
        self.assertIn("--git-token-file " + os.path.join(self.etc, "secrets", "gl"), inst[0])
        self.assertNotIn("glpat-secret", out + "".join(calls))
        self.assertIn("paas-kit headroom on", calls)
        self.assertIn("systemctl enable --now -q paas-schedule.timer", calls)
        self.assertIn("paas-settings fix --all --quiet", calls)

        open(self.log, "w").close()
        out = self.paas("apply").stdout
        self.assertIn("nothing changed", out)
        self.assertFalse([x for x in self.calls() if x.startswith("installer")], "unchanged: no installer run")
        self.paas("apply", "--full")
        self.assertTrue([x for x in self.calls() if x.startswith("installer")], "--full runs it anyway")

    def test_left_out_keys_keep_the_vm_values(self):
        with open(os.path.join(self.etc, "install.conf"), "w") as f:
            f.write("BRAINS='old=/srv/old'\nSANDBOX='on'\nPEOPLE='4'\n")
        self.write("site: {people_at_once: 7}\n")
        self.paas("apply")
        c = self.conf()
        self.assertEqual((c["BRAINS"], c["SANDBOX"], c["PEOPLE"]), ("old=/srv/old", "on", "7"))

    def test_model_profiles_and_key_from_a_secret(self):
        self.secret("litellm", "sk-abc")
        self.write("""
            model:
              base_url: https://litellm.lab/
              name: deepseek-v4.1-flash
              context: 128000
              key: litellm
              profiles:
                big: {name: deepseek-v4.1, context: 256000}
            addons: {}
            """)
        self.paas("apply")
        calls = self.calls()
        self.assertIn("paas-model add site --base-url https://litellm.lab/ --model deepseek-v4.1-flash "
                      "--context 128000 --no-apply", calls)
        self.assertIn("paas-model add big --base-url https://litellm.lab/ --model deepseek-v4.1 "
                      "--context 256000 --no-apply", calls)
        self.assertIn("paas-model default site --no-apply", calls)
        self.assertEqual(open(self.log + ".key").read().strip(), "sk-abc")
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "https://litellm.lab", "Headroom forwards to the model")

    def test_secret_is_private_and_never_printed(self):
        r = self.paas("secret", "set", "tok", stdin="s3cret\n")
        self.assertNotIn("s3cret", r.stdout + r.stderr)
        p = os.path.join(self.etc, "secrets", "tok")
        self.assertEqual(stat.S_IMODE(os.stat(p).st_mode), 0o600)
        self.assertEqual(self.paas("secret", "list").stdout.split(), ["tok"])
        self.assertNotIn("s3cret", self.paas("secret", "list").stdout)
        self.paas("secret", "set", "../x", stdin="v\n", ok=False)

    def test_import_from_an_older_install_round_trips(self):
        with open(os.path.join(self.etc, "install.conf"), "w") as f:
            f.write("BRAINS='nas=https://g/nas.git team=/srv/team'\nDEFAULTS=' nas'\nREQUIRED=''\n"
                    "BRAIN_GROUPS=' nas=nas-team'\nGROUPS_CSV='eng'\nPEOPLE='6'\nGIT_HOST='g'\nSANDBOX='on'\n"
                    "MARKET_GIT='https://g/m.git'\nNO_KIT=''\nDOCS_PORT='9443'\n")
        with open(os.path.join(self.etc, "allowed-groups"), "w") as f:
            f.write("# who\npaas-users\neng\n")
        os.makedirs(os.path.join(self.etc, "models"))
        with open(os.path.join(self.etc, "models", "default"), "w") as f:
            f.write("site\n")
        with open(os.path.join(self.etc, "models", "site.env"), "w") as f:
            f.write("BASE_URL=https://litellm\nMODEL=ds\nCONTEXT=128000\n")
        with open(os.path.join(self.etc, "models", "site-helper"), "w") as f:
            f.write("/usr/bin/sso-key\n")
        os.makedirs(os.path.dirname(self.env["PAAS_KIT_CONF"]))
        with open(self.env["PAAS_KIT_CONF"], "w") as f:
            json.dump({"headroom": True, "plugins": {"rtk": False}}, f)
        before = self.conf()
        self.paas("config", "import")
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["brains"]["list"]["nas"], {"url": "https://g/nas.git", "groups": ["nas-team"]})
        self.assertEqual(c["brains"]["default"], ["nas"])
        self.assertEqual(c["sign_in"]["groups"], ["paas-users", "eng"])
        self.assertEqual(c["model"], {"profile": "site", "base_url": "https://litellm", "name": "ds",
                                      "context": 128000, "key": "sso-helper"})
        self.assertEqual((c["addons"]["headroom"], c["addons"]["rtk"], c["addons"]["sandbox"]), (True, False, True))
        self.assertEqual(c["addons"]["docs_service"], {"port": 9443})
        self.paas("config", "check")
        self.paas("config", "import", ok=False)            # exists: needs --force
        self.paas("apply")
        after = self.conf()
        for k in ("BRAINS", "DEFAULTS", "BRAIN_GROUPS", "GROUPS_CSV", "PEOPLE", "GIT_HOST", "SANDBOX", "MARKET_GIT",
                  "DOCS_PORT"):
            self.assertEqual(after[k].split(), before[k].split(), k)

    def test_sso_key_helper_gives_each_person_their_own_key(self):
        # a key file left from an earlier install made everyone share one key although model.key is sso-helper
        os.makedirs(os.path.join(self.etc, "models"), exist_ok=True)
        with open(os.path.join(self.etc, "models", "site.key"), "w") as f:
            f.write("sk-shared\n")
        self.write("""
            model: {profile: site, base_url: "https://litellm.lab", name: ds, key: sso-helper,
                    key_helper: "npx -y --package=@site/sso sso-key"}
            """)
        out = self.paas("apply").stdout
        self.assertFalse(os.path.exists(os.path.join(self.etc, "models", "site.key")), out)
        self.assertEqual(open(os.path.join(self.etc, "models", "site-helper")).read(), "npx -y --package=@site/sso sso-key\n")
        self.assertIn("each person their own key", out)
        self.assertNotIn("site-helper is missing", out)

    def test_doctor_reports_drift_and_install_conf_edits(self):
        self.write("site: {people_at_once: 3}\naddons: {schedule: on}\n")
        self.paas("apply")
        r = self.paas("doctor", "--json", ok=False)
        j = json.loads(r.stdout)
        self.assertEqual(j["drift"]["people"], {"bob": 1})
        self.assertEqual(j["services"]["paas-schedule.timer"], "active")
        self.assertEqual(j["config"], [])
        with open(os.path.join(self.etc, "install.conf"), "a") as f:
            f.write("PEOPLE='5'\n")
        j = json.loads(self.paas("doctor", "--json", ok=False).stdout)
        self.assertIn("install.conf differs", j["config"][0])

    def test_omp_flags_in_install_conf_survive_an_apply_that_says_nothing_about_omp(self):
        # darksite F5: install.sh --omp-url/--omp-model, then `sh install.sh` (= paas install) must not wipe them
        with open(os.path.join(self.etc, "install.conf"), "w") as f:
            f.write("PEOPLE='4'\nOMP_URL='http://litellm.lab:4000/v1'\nOMP_MODEL='deepseek-v4.1-flash'\n"
                    "OMP_NAME='DeepSeek Flash'\nOMP_CONTEXT='131072'\nOMP_COMPAT='deepseek'\nNO_OMP=''\n")
        self.write("site: {people_at_once: 7}\n")
        self.paas("apply")
        c = self.conf()
        self.assertEqual((c["OMP_URL"], c["OMP_MODEL"], c["OMP_NAME"], c["OMP_CONTEXT"], c["OMP_COMPAT"], c["NO_OMP"]),
                         ("http://litellm.lab:4000/v1", "deepseek-v4.1-flash", "DeepSeek Flash", "131072", "deepseek", ""))
        self.assertEqual(open(self.log + ".conf").read(), open(os.path.join(self.etc, "install.conf")).read(),
                         "the installer saw them")
        j = json.loads(self.paas("doctor", "--json", ok=False).stdout)
        self.assertEqual(j["config"], [], "no drift: paas.yaml says nothing about omp")
        # paas config import keeps them too
        self.paas("config", "import", "--force")
        y = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(y["omp"], {"url": "http://litellm.lab:4000/v1", "model": "deepseek-v4.1-flash",
                                    "name": "DeepSeek Flash", "compat": "deepseek", "context": 131072})

    def test_omp_on_takes_address_and_model_from_model(self):
        self.write("""
            model: {base_url: "https://litellm.lab/", name: deepseek-v4.1-flash}
            omp: on
            """)
        out = self.paas("apply").stdout
        c = self.conf()
        self.assertEqual((c["OMP_URL"], c["OMP_MODEL"], c["NO_OMP"]), ("https://litellm.lab/v1", "deepseek-v4.1-flash", ""))
        self.assertIn("omp: litellm/deepseek-v4.1-flash at https://litellm.lab/v1", out)
        self.assertNotIn("once it is merged", out)
        j = json.loads(self.paas("doctor", "--json", ok=False).stdout)
        self.assertEqual(j["config"], [])

    def test_omp_block_and_off(self):
        self.write("""
            model: {base_url: "https://litellm.lab", name: claude-alias}
            omp: {url: "http://litellm:4000/v1", model: deepseek-flash, name: Flash, context: 262144, compat: auto}
            """)
        self.paas("apply")
        c = self.conf()
        self.assertEqual((c["OMP_URL"], c["OMP_MODEL"], c["OMP_NAME"], c["OMP_CONTEXT"], c["OMP_COMPAT"]),
                         ("http://litellm:4000/v1", "deepseek-flash", "Flash", "262144", "auto"))
        self.write("omp: off\n")
        out = self.paas("apply").stdout
        c = self.conf()
        self.assertEqual((c["NO_OMP"], c["OMP_URL"], c["OMP_MODEL"]), ("1", "http://litellm:4000/v1", "deepseek-flash"),
                         "off leaves it out but remembers it")
        self.assertIn("omp: off", out)
        self.write("addons: {omp: on}\n")                 # the older spelling: on again, as it was
        self.paas("apply")
        self.assertEqual((self.conf()["NO_OMP"], self.conf()["OMP_MODEL"]), ("", "deepseek-flash"))

    def test_omp_problems_are_reported(self):
        self.write("omp: {url: litellm:4000, compat: qwen, context: big}\n")
        r = self.paas("config", "check", ok=False)
        for want in ("omp.compat: should be one of auto, deepseek, none", "omp.url: should start with http",
                     "omp.context: should be a number", "omp.model: needed"):
            self.assertIn(want, r.stderr)
        self.write("omp: on\n")
        self.assertIn("omp.url: needed", self.paas("config", "check", ok=False).stderr)
        self.write("omp: maybe\n")
        self.assertIn("omp: should be a block", self.paas("config", "check", ok=False).stderr)
        self.assertNotIn("omp.url", self.paas("config", "check", ok=False).stderr)
        self.write("site: {people_at_once: 2}\n")
        self.paas("config", "set", "omp", "off")              # paas config set works on it
        self.assertEqual(self.paas("config", "get", "omp").stdout.strip(), "false")
        r = self.paas("config", "set", "omp.enabled", "on", ok=False)   # on, but with no address anywhere: refused
        self.assertIn("omp.url: needed", r.stderr)
        self.paas("config", "write", "-", stdin="omp: {url: 'http://litellm:4000/v1', model: deepseek-flash}\n")
        self.paas("config", "set", "omp.context", "131072")
        self.assertEqual(yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))["omp"],
                         {"url": "http://litellm:4000/v1", "model": "deepseek-flash", "context": 131072})
        self.paas("config", "check")

    def test_backup_holds_settings_not_homes(self):
        self.secret("k", "v")
        self.write("site: {people_at_once: 3}\n")
        dest = os.path.join(self.t, "b.tgz")
        self.paas("backup", dest)
        self.assertEqual(stat.S_IMODE(os.stat(dest).st_mode), 0o600)
        names = tarfile.open(dest).getnames()
        self.assertIn(self.etc.lstrip("/") + "/paas.yaml", names)
        self.assertIn(self.etc.lstrip("/") + "/secrets/k", names)

    def test_backup_homes_adds_brains_without_links(self):
        b = os.path.join(self.opt, "brains", "nas")
        os.makedirs(b)
        open(os.path.join(b, "README.md"), "w").write("x")
        os.symlink("/etc/passwd", os.path.join(b, "link"))
        dest = os.path.join(self.t, "h.tgz")
        self.assertNotIn("brains", " ".join(tarfile.open(self.paas_backup(dest)).getnames()))
        names = tarfile.open(self.paas_backup(dest, "--homes")).getnames()
        self.assertIn(b.lstrip("/") + "/README.md", names)
        self.assertNotIn(b.lstrip("/") + "/link", names)    # paas restore refuses links
        self.assertFalse(os.path.exists(dest + ".part"))

    def test_backup_homes_people(self):
        # a person's home: omp's chats too; their links are left out (one used to make the whole backup unrestorable),
        # and a home folder that points at someone else's place is not followed
        self.write("site: {people_at_once: 3}\n")
        me = pwd.getpwuid(os.getuid()).pw_name
        home, elsewhere, big = (os.path.join(self.t, x) for x in ("home", "elsewhere", "bigdisk"))
        for p in (".claude/projects/p/a.jsonl", ".omp/agent/sessions/s/b.jsonl", ".claude/paas-schedule/jobs.json"):
            os.makedirs(os.path.dirname(os.path.join(home, p)), exist_ok=True)
            open(os.path.join(home, p), "w").write("x")
        os.symlink("/etc/passwd", os.path.join(home, ".claude", "paas-schedule", "link"))
        os.makedirs(big)
        open(os.path.join(big, "r.md"), "w").write("report")
        os.symlink(big, os.path.join(home, "reports"))              # their own folder on another disk: kept
        os.makedirs(elsewhere)
        open(os.path.join(elsewhere, "other.txt"), "w").write("not theirs")
        os.symlink(elsewhere, os.path.join(home, "chats"))
        if os.geteuid() == 0:
            os.chown(elsewhere, 12345, 12345)
        contrib = os.path.join(self.opt, "marketplace", "contrib", me)
        os.makedirs(contrib)
        os.symlink("/etc/passwd", os.path.join(contrib, "x.md"))
        with open(os.path.join(self.bin, "paas-user"), "w") as f:
            f.write("#!/bin/sh\necho '%s'\n" % json.dumps([{"name": me, "home": home}]))
        dest = os.path.join(self.t, "p.tgz")
        self.paas("backup", "--homes", dest)
        with tarfile.open(dest) as t:
            names = [m.name for m in t.getmembers()]
            self.assertEqual([m.name for m in t.getmembers() if m.issym() or m.islnk()], [])
        h = home.lstrip("/")
        self.assertIn(h + "/.omp/agent/sessions/s/b.jsonl", names)
        self.assertIn(h + "/.claude/projects/p/a.jsonl", names)
        self.assertIn(h + "/.claude/paas-schedule/jobs.json", names)
        self.assertIn(big.lstrip("/") + "/r.md", names)
        if os.geteuid() == 0:
            self.assertNotIn(elsewhere.lstrip("/") + "/other.txt", names)
        # put back; a link that is in the way (the person made one since) is never written through
        shutil.rmtree(os.path.join(home, ".omp"))
        shutil.rmtree(os.path.join(home, ".claude", "projects"))
        os.symlink(elsewhere, os.path.join(home, ".claude", "projects"))
        if os.geteuid() == 0:
            os.chown(os.path.join(home, ".claude", "projects"), 12345, 12345, follow_symlinks=False)
        self.paas("restore", dest)
        self.assertEqual(open(os.path.join(home, ".omp/agent/sessions/s/b.jsonl")).read(), "x")
        if os.geteuid() == 0:
            self.assertEqual(os.listdir(elsewhere), ["other.txt"])

    def test_restore_skips_links_of_an_older_backup(self):
        self.write("site: {people_at_once: 3}\n")
        dest = os.path.join(self.t, "old.tgz")
        f = os.path.join(self.t, "kept", "f")
        os.makedirs(os.path.dirname(f))
        open(f, "w").write("x")
        os.symlink("/etc/passwd", os.path.join(self.t, "kept", "l"))
        with tarfile.open(dest, "w:gz") as t:
            t.add(os.path.dirname(f), arcname=os.path.dirname(f).lstrip("/"))
        shutil.rmtree(os.path.dirname(f))
        self.paas("restore", dest)
        self.assertEqual(os.listdir(os.path.dirname(f)), ["f"])

    def paas_backup(self, dest, *a):
        self.paas("backup", *a, dest)
        return dest

    def test_timer_never_runs_the_installer(self):
        self.write("site: {people_at_once: 3}\n")
        self.paas("apply")
        open(self.log, "w").close()
        self.paas("apply", "--timer")                       # nothing changed: only the settings fix
        self.assertEqual(self.calls(), ["paas-settings fix --all --quiet"])
        self.write("site: {people_at_once: 5}\naddons: {headroom: on}\n")
        out = self.paas("apply", "--timer").stdout
        self.assertIn("run `paas apply`", out)
        calls = self.calls()
        self.assertFalse([x for x in calls if x.startswith("installer")], "the timer never runs the installer")
        self.assertIn("paas-kit headroom on", calls)       # the rest of a changed file is applied
        self.assertEqual(self.conf()["PEOPLE"], "3")
        open(self.log, "w").close()
        self.paas("apply")                                 # root's own apply runs the installer it held back
        self.assertTrue([x for x in self.calls() if x.startswith("installer")])
        self.assertEqual(self.conf()["PEOPLE"], "5")
        self.write("site: {people_at_once: nope}\n")
        open(self.log, "w").close()
        out = self.paas("apply", "--timer").stdout
        self.assertIn("not applied", out)
        self.assertEqual(self.calls(), ["paas-settings fix --all --quiet"])

    def test_marketplace_in_git_turns_the_3443_server_off(self):
        self.write("marketplace: {git: https://g/m.git}\n")
        self.paas("apply")
        self.assertEqual(self.conf()["MARKET_SERVE"], "0")
        self.write("marketplace: {git: https://g/m.git}\naddons: {market_server: on}\n")
        self.paas("apply")
        self.assertEqual(self.conf()["MARKET_SERVE"], "1")

    def test_config_set_get_unset_and_write(self):
        self.write("site: {people_at_once: 3}\n")
        self.paas("config", "set", "addons.headroom", "on")
        self.paas("config", "set", "sign_in.groups", "[paas-users, eng]")
        self.assertEqual(self.paas("config", "get", "addons.headroom").stdout.strip(), "true")
        self.assertEqual(json.loads(self.paas("config", "get", "sign_in.groups").stdout), ["paas-users", "eng"])
        r = self.paas("config", "set", "addons.headroom", "maybe", ok=False)
        self.assertIn("addons.headroom: should be on or off", r.stderr)
        self.assertEqual(self.paas("config", "get", "addons.headroom").stdout.strip(), "true", "a bad value is not saved")
        self.paas("config", "unset", "addons.headroom")
        self.assertEqual(self.paas("config", "get", "addons.headroom").stdout.strip(), "null")
        bad = self.paas("config", "check", "-", stdin="site: {people_at_once: x}\n", ok=False)
        self.assertEqual(json.loads(bad.stdout)["ok"], False)
        self.assertEqual(json.loads(self.paas("config", "check", "-", stdin="site: {}\n").stdout)["ok"], True)
        self.paas("config", "write", "-", stdin="# mine\nsite: {people_at_once: [}\n", ok=False)
        self.paas("config", "write", "-", stdin="# my comment stays\nsite: {people_at_once: 8}\n")
        self.assertIn("# my comment stays", open(os.path.join(self.etc, "paas.yaml")).read())

    def test_model_is_reapplied_only_when_its_section_changed(self):
        self.write("model: {base_url: https://m, name: a}\naddons: {headroom: on}\n")
        self.paas("apply")
        open(self.log, "w").close()
        self.paas("apply")
        calls = self.calls()
        self.assertFalse([x for x in calls if x.startswith("paas-model add")], "a Users tab edit is not overwritten")
        self.assertNotIn("paas-kit headroom on", calls)
        self.write("model: {base_url: https://m, name: b}\naddons: {headroom: on}\n")
        self.paas("apply")
        self.assertTrue([x for x in self.calls() if "--model b" in x])

    def make_source(self):
        src = os.path.join(self.t, "src")
        os.makedirs(os.path.join(src, "server"))
        for f, body in (("install.sh", "# installer\n"), ("a.txt", "old a\n"), ("old.txt", "going\n")):
            with open(os.path.join(src, f), "w") as fh:
                fh.write(body)
        self.env["PAAS_SOURCE"] = src
        return src

    def make_pack(self, damage=False):
        import hashlib
        w = os.path.join(self.t, "w", "update-aaa-bbb")
        os.makedirs(os.path.join(w, "files"))
        for f, body in (("a.txt", "new a\n"), ("new.txt", "added\n")):
            with open(os.path.join(w, "files", f), "w") as fh:
                fh.write(body)
        with open(os.path.join(w, "REMOVED.txt"), "w") as fh:
            fh.write("old.txt\n")
        with open(os.path.join(w, "SHA256SUMS"), "w") as fh:
            for f in ("a.txt", "new.txt"):
                h = hashlib.sha256(open(os.path.join(w, "files", f), "rb").read()).hexdigest()
                fh.write(f"{'0' * 64 if damage and f == 'a.txt' else h}  {f}\n")
        with open(os.path.join(w, "CHANGES.txt"), "w") as fh:
            fh.write("paas-ui update pack: aaa -> bbb\n")
        with open(os.path.join(w, "apply-update.sh"), "w") as fh:
            fh.write('H=$(cd "$(dirname "$0")" && pwd); cp -R "$H/files/." "$1/"; '
                     'while read -r f; do rm -f "$1/$f"; done < "$H/REMOVED.txt"; head -n1 "$H/CHANGES.txt" > "$1/UPDATE-LEVEL"\n')
        pack = os.path.join(self.t, "paas-ui-update-aaa-bbb.tar.gz")
        with tarfile.open(pack, "w:gz") as t:
            t.add(w, arcname="update-aaa-bbb")
        return pack

    def read(self, *p):
        try:
            with open(os.path.join(*p)) as f:
                return f.read()
        except OSError:
            return None

    def test_upgrade_with_a_pack_and_rollback(self):
        src = self.make_source()
        self.write("site: {people_at_once: 3}\n")
        self.paas("apply")
        open(self.log, "w").close()
        out = self.paas("upgrade", self.make_pack()).stdout
        self.assertIn("upgraded", out)
        self.assertEqual((self.read(src, "a.txt"), self.read(src, "new.txt"), self.read(src, "old.txt")),
                         ("new a\n", "added\n", None))
        self.assertTrue([x for x in self.calls() if x.startswith("installer")], "upgrade runs the installer")
        snaps = os.listdir(os.path.join(self.opt, "rollback"))
        self.assertTrue(os.path.exists(os.path.join(self.opt, "rollback", snaps[0], "backup.tar.gz")))
        self.paas("rollback")
        self.assertEqual((self.read(src, "a.txt"), self.read(src, "new.txt"), self.read(src, "old.txt"),
                          self.read(src, "UPDATE-LEVEL")), ("old a\n", None, "going\n", None))
        self.paas("rollback", ok=False)                      # only once

    def test_upgrade_refuses_a_damaged_pack(self):
        src = self.make_source()
        self.write("site: {people_at_once: 3}\n")
        r = self.paas("upgrade", self.make_pack(damage=True), ok=False)
        self.assertIn("damaged", r.stderr)
        self.assertEqual(self.read(src, "a.txt"), "old a\n")

    def test_upgrade_undoes_itself_when_the_gate_is_down(self):
        src = self.make_source()
        self.write("site: {people_at_once: 3}\n")
        open(self.log + ".down", "w").close()
        r = self.paas("upgrade", self.make_pack(), ok=False)
        self.assertIn("undone", r.stderr)
        self.assertEqual((self.read(src, "a.txt"), self.read(src, "old.txt")), ("old a\n", "going\n"))

    def test_tool_verbs_pass_through(self):
        self.paas("user", "list", "--json")
        self.assertIn("paas-user list --json", self.calls())

    def test_every_noun_reaches_its_tool(self):
        for n in ("paas-omp", "paas-git-login", "paas-cleanup"):
            p = os.path.join(self.bin, n)
            with open(p, "w") as f:
                f.write(FAKE.format(log=self.log, etc=self.etc))
            os.chmod(p, 0o755)
        self.paas("omp", "check", "--json")
        self.paas("kit", "status")
        self.paas("headroom")
        self.paas("headroom", "status")
        self.paas("rtk", "exclude", "default")
        self.paas("plugin", "on", "ponytail")
        self.paas("model", "cache-check", "--engine", "omp")
        self.paas("git-login", "status", "bob")
        self.paas("cleanup", "--dry-run")
        self.assertEqual(self.calls(), ["paas-omp check --json", "paas-kit status", "paas-kit status", "paas-kit status",
                                        "paas-kit rtk exclude default", "paas-kit plugin on ponytail",
                                        "paas-model cache-check --engine omp", "paas-git-login status bob",
                                        "paas-cleanup --dry-run"])

    def test_headroom_changes_are_kept_in_paas_yaml_and_apply_does_not_undo_them(self):
        self.write("""
            model: {base_url: http://gw.site, name: m}
            addons: {headroom: on}
        """)
        self.paas("apply")
        self.paas("headroom", "upstream", "https://gw.site")
        self.paas("headroom", "off")
        self.paas("headroom", "openai-upstream", "http://litellm:4000")
        import yaml
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["headroom"], {"upstream": "https://gw.site", "openai_upstream": "http://litellm:4000"})
        self.assertIs(c["addons"]["headroom"], False)
        # the installer would now forward to Headroom's own address, not model.base_url, and is not due for it
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "https://gw.site")
        open(self.log, "w").close()
        self.paas("apply", "--timer")
        self.assertFalse([x for x in self.calls() if x.startswith("installer")], self.calls())

    def test_headroom_section_is_applied_only_where_kit_json_differs(self):
        os.makedirs(os.path.join(self.t, "kit"))
        with open(os.path.join(self.t, "kit", "kit.json"), "w") as f:
            json.dump({"upstream": "http://gw.site", "omp": True, "profile": "safe"}, f)
        self.write("""
            model: {base_url: http://gw.site, name: m}
            headroom: {upstream: https://gw.site, omp: on, profile: safe}
        """)
        self.paas("apply")
        self.assertIn("paas-kit headroom upstream https://gw.site", self.calls())
        self.assertFalse([x for x in self.calls() if x.startswith("paas-kit headroom omp")])

    def test_omp_tuning_needs_no_omp_address_and_lands_in_its_files(self):
        omp = os.path.join(self.t, "omp")
        os.makedirs(omp)
        with open(os.path.join(omp, "config.yml"), "w") as f:
            f.write('# managed by paas\n{\n# effort\n  "edit": {\n    "mode": "replace"\n  },\n'
                    '# x\n  "defaultThinkingLevel": "high"\n}\n')
        with open(os.path.join(omp, "models.yml"), "w") as f:
            f.write('# managed by paas\n' + json.dumps({"providers": {"litellm": {"models": [{"id": "m", "thinking": {
                "mode": "effort", "efforts": ["low", "high", "max"], "defaultLevel": "high"}}]}}}, indent=2) + "\n")
        os.makedirs(os.path.join(self.etc, "users"))
        open(os.path.join(self.etc, "users", "bob.env"), "w").close()
        self.env["PAAS_OMP_ETC"] = omp
        self.env["PAAS_RUN"] = os.path.join(self.t, "run")
        self.write("site: {people_at_once: 5}\n")
        self.paas("config", "set", "omp.effort", "low", "omp.idle_minutes", "30", "omp.edit_mode", "hashline",
                  "gate.idle_minutes", "120", "cleanup.report_days", "30")
        self.paas("apply")
        cfg = json.loads("".join(x for x in open(os.path.join(omp, "config.yml")) if not x.startswith("#")))
        self.assertEqual((cfg["defaultThinkingLevel"], cfg["edit"]["mode"]), ("low", "hashline"))
        mod = json.loads("".join(x for x in open(os.path.join(omp, "models.yml")) if not x.startswith("#")))
        self.assertEqual(mod["providers"]["litellm"]["models"][0]["thinking"]["defaultLevel"], "low")
        self.assertEqual(json.load(open(os.path.join(omp, "site.json"))), {"effort": "low", "edit_mode": "hashline"})
        env = open(os.path.join(self.etc, "engine.env")).read()
        self.assertIn("OMP_RPC_IDLE_MINUTES=30", env)
        self.assertIn("PI_EDIT_VARIANT=hashline", env)
        self.assertIn("GATE_IDLE_MINUTES=120", open(os.path.join(self.etc, "gate.env")).read())
        self.assertIn("REPORT_DAYS=30", open(os.path.join(self.etc, "cleanup.env")).read())
        self.assertTrue(os.path.exists(os.path.join(self.t, "run", "restart-pending", "bob")))
        self.assertIn("systemctl try-restart paas-gate.service", self.calls())
        self.assertIn("paas-user refresh --all", self.calls())
        self.assertNotIn("OMP_URL", [k for k, v in self.conf().items() if v])     # tuning alone installs nothing
        # a second apply finds nothing to change: no gate restart, no UI refresh
        open(self.log, "w").close()
        self.paas("apply")
        self.assertFalse([x for x in self.calls() if "try-restart" in x or "refresh" in x], self.calls())

    def test_config_set_several_and_omp_switch_kept(self):
        self.write("omp: on\nmodel: {base_url: http://l:4000, name: m}\n")
        self.paas("config", "set", "omp.effort", "max")
        import yaml
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["omp"], {"enabled": True, "effort": "max"})
        r = self.paas("config", "set", "omp.effort", "huge", ok=False)
        self.assertIn("omp.effort: should be one of", r.stderr)
        self.assertIn("omp.effort", self.paas("config", "keys").stdout)

    def test_import_and_doctor_find_settings_made_by_hand(self):
        units = os.path.join(self.t, "units", "paas-runner@.service.d")
        os.makedirs(units)
        with open(os.path.join(units, "omp.conf"), "w") as f:
            f.write("[Service]\nEnvironment=OMP_RPC_IDLE_MINUTES=45 PI_EDIT_VARIANT=replace\n")
        with open(os.path.join(self.etc, "gate.env"), "w") as f:
            f.write("GATE_PORT=3001\nGATE_IDLE_MINUTES=240\n")
        os.makedirs(os.path.join(self.t, "kit"))
        with open(os.path.join(self.t, "kit", "kit.json"), "w") as f:
            json.dump({"upstream": "https://gw.site", "openai_upstream": "http://litellm:4000"}, f)
        with open(os.path.join(self.etc, "install.conf"), "w") as f:
            f.write("PEOPLE='4'\n")
        self.env["PAAS_UNIT_DIR"] = os.path.join(self.t, "units")
        self.env["PAAS_OMP_ETC"] = os.path.join(self.t, "no-omp")
        self.write("site: {people_at_once: 4}\n")
        r = self.paas("doctor", ok=False)
        self.assertIn("paas config set omp.idle_minutes 45", r.stdout)
        os.remove(os.path.join(self.etc, "paas.yaml"))
        self.paas("config", "import")
        import yaml
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["omp"], {"idle_minutes": 45, "edit_mode": "replace"})
        self.assertEqual(c["gate"], {"idle_minutes": 240})
        self.assertEqual(c["headroom"], {"upstream": "https://gw.site", "openai_upstream": "http://litellm:4000"})

    def test_apply_keeps_hand_set_headroom_address_and_omp_effort(self):
        os.makedirs(os.path.join(self.t, "kit"))
        with open(os.path.join(self.t, "kit", "kit.json"), "w") as f:
            json.dump({"upstream": "https://gw.site", "headroom": True}, f)
        omp = os.path.join(self.t, "omp")
        os.makedirs(omp)
        with open(os.path.join(omp, "config.yml"), "w") as f:
            f.write('# managed by paas\n{\n  "defaultThinkingLevel": "low"\n}\n')
        self.env["PAAS_OMP_ETC"] = omp
        self.write("model: {base_url: http://gw.site, name: m}\nomp: on\n")
        self.paas("apply")
        import yaml
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["headroom"], {"upstream": "https://gw.site"})
        self.assertEqual(c["omp"], {"enabled": True, "effort": "low"})
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "https://gw.site")
        # a new model address in paas.yaml is meant to move Headroom: not taken from kit.json then
        self.write("model: {base_url: http://gw2.site, name: m}\n")
        with open(os.path.join(self.t, "kit", "kit.json"), "w") as f:
            json.dump({"upstream": "https://gw.site", "headroom": True}, f)
        self.paas("apply")
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "http://gw2.site")

    def test_apply_keeps_headroom_address_set_by_hand_after_paas_yaml_had_one(self):
        # paas.yaml already names a Headroom address (an earlier apply used it); then paas-kit is pointed elsewhere by
        # hand: the next apply (an upgrade's) keeps the hand-set address instead of putting the old one back
        os.makedirs(os.path.join(self.t, "kit"))
        kit = os.path.join(self.t, "kit", "kit.json")
        with open(kit, "w") as f:
            json.dump({"upstream": "http://127.0.0.1:9", "headroom": True}, f)
        self.write("model: {base_url: http://gw.site, name: m}\nheadroom: {upstream: 'http://127.0.0.1:9'}\n")
        self.paas("apply")
        with open(kit, "w") as f:
            json.dump({"upstream": "https://gw.example.test", "headroom": True}, f)
        self.paas("apply")
        import yaml
        c = yaml.safe_load(open(os.path.join(self.etc, "paas.yaml")))
        self.assertEqual(c["headroom"], {"upstream": "https://gw.example.test"})
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "https://gw.example.test")
        self.assertFalse([x for x in self.calls() if x == "paas-kit headroom upstream http://127.0.0.1:9"])
        # a new address written into paas.yaml by the admin wins over kit.json
        self.write("model: {base_url: http://gw.site, name: m}\nheadroom: {upstream: 'https://gw3.site'}\n")
        self.paas("apply")
        self.assertEqual(self.conf()["KIT_UPSTREAM"], "https://gw3.site")


if __name__ == "__main__":
    unittest.main()
