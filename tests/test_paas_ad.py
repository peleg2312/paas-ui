"""paas-ad (Active Directory sign-in): paas.yaml ad: checked, sssd files written for both ways (not joined: LDAPS;
joined: a drop-in), /etc/hosts for name=IP servers, ad: off, the names people type, and paas install's questions.

Runs the real server/paas-ad and server/paas in a temporary /etc (no root, no sssd): stand-ins for systemctl, getent and
sss_cache log how they were called. python3 tests/test_paas_ad.py
The same against a real AD (Samba, LDAPS) with sssd: sh tests/test-ad.sh
"""
import importlib.machinery
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import textwrap
import unittest

try:
    import yaml
except ImportError:
    print("SKIPPED: no PyYAML")
    sys.exit(77)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AD = os.path.join(ROOT, "server", "paas-ad")
PAAS = os.path.join(ROOT, "server", "paas")
FAKE = """#!/bin/sh
echo "$(basename "$0") $*" >> "{log}"
case "$(basename "$0")" in
  systemctl) [ "$1" = is-active ] && echo active ;;
  getent) echo "svc-paas:*:1234:1234:svc-paas:/home/svc-paas:/bin/bash" ;;
esac
exit 0
"""


def load_mod(env):
    old = dict(os.environ)
    os.environ.update(env)
    try:
        loader = importlib.machinery.SourceFileLoader("paas_ad_t", AD)
        m = importlib.util.module_from_spec(importlib.util.spec_from_loader("paas_ad_t", loader))
        loader.exec_module(m)
        return m
    finally:
        os.environ.clear()
        os.environ.update(old)


class PaasAd(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp()
        self.etc = os.path.join(self.t, "paas")
        self.sssd = os.path.join(self.t, "sssd")
        self.bin = os.path.join(self.t, "bin")
        self.log = os.path.join(self.t, "calls.log")
        self.hosts = os.path.join(self.t, "hosts")
        for d in (self.etc, self.sssd, self.bin, os.path.join(self.etc, "secrets")):
            os.makedirs(d)
        with open(self.hosts, "w") as f:
            f.write("127.0.0.1 localhost\n")
        for n in ("systemctl", "getent", "sss_cache"):
            p = os.path.join(self.bin, n)
            with open(p, "w") as f:
                f.write(FAKE.format(log=self.log))
            os.chmod(p, 0o755)
        with open(os.path.join(self.etc, "secrets", "ad-bind"), "w") as f:
            f.write("S3cret pw\n")
        self.ca = os.path.join(self.t, "corp-ca.pem")
        with open(self.ca, "w") as f:
            f.write("-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n")
        self.env = {**os.environ, "PAAS_TEST": "1", "PAAS_ETC": self.etc, "PAAS_SSSD_DIR": self.sssd,
                    "PAAS_HOSTS_FILE": self.hosts, "PAAS_SYSTEMCTL": os.path.join(self.bin, "systemctl"),
                    "PAAS_AD_SKIP_PACKAGES": "1", "PATH": self.bin + os.pathsep + os.environ["PATH"],
                    "PAAS_DIR": os.path.join(self.t, "opt"), "PAAS_BIN_DIR": os.path.join(self.t, "opt", "bin"),
                    "PAAS_SOURCE": ROOT}
        self.m = load_mod(self.env)

    def write_yaml(self, c):
        with open(os.path.join(self.etc, "paas.yaml"), "w") as f:
            yaml.safe_dump(c, f)

    def ad(self, *a, ok=True, stdin=None):
        r = subprocess.run([sys.executable, AD, *a], env=self.env, capture_output=True, text=True, input=stdin)
        if ok and r.returncode:
            self.fail(f"paas-ad {' '.join(a)} -> {r.returncode}\n{r.stdout}\n{r.stderr}")
        return r

    def config(self, **ad):
        base = {"domain": "Corp.Example.com", "servers": ["dc1.corp.example.com", "ldaps://dc2.corp.example.com:3269",
                                                         "dc3.corp.example.com=10.0.0.13"],
                "bind_user": "svc-paas", "bind_password": "ad-bind", "ca": self.ca}
        base.update(ad)
        return {"sign_in": {"groups": ["paas-users", "AI-Users", "Storage Eng"]}, "ad": base}

    # ------------------------------------------------------------------ pieces

    def test_servers(self):
        p = self.m.parse_server
        self.assertEqual(p("dc1.corp.example.com")["uri"], "ldaps://dc1.corp.example.com:636")
        self.assertEqual(p("DC1.corp.example.com:3269")["uri"], "ldaps://dc1.corp.example.com:3269")
        self.assertEqual(p("ldap://dc1.corp.example.com")["uri"], "ldap://dc1.corp.example.com:389")
        s = p("dc3.corp.example.com=10.0.0.13")
        self.assertEqual((s["host"], s["ip"], s["port"]), ("dc3.corp.example.com", "10.0.0.13", 636))
        self.assertEqual(p("10.0.0.5")["uri"], "ldaps://10.0.0.5:636")

    def test_names_people_type(self):
        n = self.m.normal_name
        self.assertEqual(n("CORP\\John.Smith"), "john.smith")
        self.assertEqual(n("john.smith@corp.example.com"), "john.smith")
        self.assertEqual(n("alice"), "alice")

    def test_bind_and_base(self):
        a = {"domain": "corp.example.com", "bind_user": "svc-paas"}
        self.assertEqual(self.m.bind_dn(a), "svc-paas@corp.example.com")
        self.assertEqual(self.m.bind_dn({**a, "bind_user": "CORP\\svc-paas"}), "svc-paas@corp.example.com")
        dn = "CN=svc,OU=Service,DC=corp,DC=example,DC=com"
        self.assertEqual(self.m.bind_dn({**a, "bind_user": dn}), dn)
        self.assertEqual(self.m.base_dn(a), "DC=corp,DC=example,DC=com")
        self.assertEqual(self.m.base_dn({**a, "base_dn": "OU=People,DC=corp"}), "OU=People,DC=corp")

    def test_validate(self):
        v = lambda a, g=("paas-users",): self.m.validate(a, list(g), secrets=os.path.join(self.etc, "secrets"),
                                                         sssd=self.sssd)
        good = self.config()["ad"]
        self.assertEqual(v(good, ["paas-users"]), [])
        self.assertTrue(any("CORP short name" in e for e in v({**good, "domain": "CORP"})))
        self.assertTrue(any("ad.servers" in e for e in v({**good, "servers": []})))
        self.assertTrue(any("no secret nope" in e for e in v({**good, "bind_password": "nope"})))
        self.assertTrue(any("ad.ca: no file" in e for e in v({**good, "ca": "/nonexistent.pem"})))
        self.assertEqual(v({**good, "ca": "/nonexistent.pem", "verify": False}), [])
        self.assertTrue(any("ad.mode" in e for e in v({**good, "mode": "kerberos"})))
        self.assertTrue(any("unknown setting" in e for e in v({**good, "colour": "x"})))
        self.assertTrue(any("sign_in.groups" in e for e in v(good, [])))
        self.assertEqual(v({"enabled": False}), [])

    def test_ldif(self):
        out = "dn: CN=Storage Eng,CN=Users,DC=corp\nmember: CN=bob,CN=Users,DC=corp\nmember:: Q049w6lsaWU=\n\n" \
              "dn: CN=x\n folded\n"
        e = self.m.ldif(out)
        self.assertEqual(e[0]["member"], ["CN=bob,CN=Users,DC=corp", "CN=élie"])
        self.assertEqual(e[1]["dn"], ["CN=xfolded"])
        self.assertEqual(self.m.ldap_escape("a*(b)\\"), "a\\2a\\28b\\29\\5c")

    # ------------------------------------------------------------------ apply

    def test_apply_ldaps(self):
        self.write_yaml(self.config())
        r = self.ad("apply")
        conf = open(os.path.join(self.sssd, "sssd.conf")).read()
        self.assertIn("domains = corp.example.com", conf)
        self.assertIn("[domain/corp.example.com]", conf)
        self.assertIn("ldap_uri = ldaps://dc1.corp.example.com:636, ldaps://dc2.corp.example.com:3269, "
                      "ldaps://dc3.corp.example.com:636", conf)
        self.assertIn("ldap_default_bind_dn = svc-paas@corp.example.com", conf)
        self.assertIn("ldap_default_authtok = S3cret pw", conf)
        self.assertIn("simple_allow_groups = paas-users, ai-users, storage eng", conf)
        self.assertIn("use_fully_qualified_names = false", conf)
        self.assertIn("ldap_tls_reqcert = demand", conf)
        self.assertIn(f"ldap_tls_cacert = {self.etc}/ad/ca.pem", conf)
        self.assertNotIn("ldap_id_use_start_tls", conf)
        self.assertEqual(os.stat(os.path.join(self.sssd, "sssd.conf")).st_mode & 0o777, 0o600)
        self.assertEqual(open(os.path.join(self.etc, "ad", "ca.pem")).read(), open(self.ca).read())
        hosts = open(self.hosts).read()
        self.assertIn("127.0.0.1 localhost", hosts)
        self.assertIn("10.0.0.13\tdc3.corp.example.com", hosts)
        calls = open(self.log).read()
        self.assertIn("systemctl restart sssd", calls)
        self.assertIn("sss_cache -E", calls)
        st = json.load(open(os.path.join(self.etc, "ad", ".applied.json")))
        self.assertEqual((st["mode"], st["domain"]), ("ldaps", "corp.example.com"))
        self.assertIn("the VM sees AD accounts", r.stdout)
        # again, nothing changed: no restart
        open(self.log, "w").close()
        r = self.ad("apply")
        self.assertNotIn("restart", open(self.log).read())
        self.assertIn("already as paas.yaml says", r.stdout)
        self.assertEqual(open(self.hosts).read().count("dc3.corp.example.com"), 1)

    def test_apply_ldaps_options(self):
        c = self.config(servers=["ldap://dc1.corp.example.com"], verify=False, posix_ids=True, ca="system")
        self.write_yaml(c)
        self.ad("apply")
        conf = open(os.path.join(self.sssd, "sssd.conf")).read()
        self.assertIn("ldap_id_use_start_tls = true", conf)
        self.assertIn("ldap_tls_reqcert = allow", conf)
        self.assertIn("ldap_id_mapping = false", conf)
        self.assertIn("ldap_tls_cacert = /etc/pki/tls/certs/ca-bundle.crt", conf)
        self.assertNotIn("paas ad: begin", open(self.hosts).read())
        self.write_yaml({**c, "ad": {**c["ad"], "ca": "/nonexistent.pem"}})     # not copied with verify off: never pointed at
        self.ad("apply")
        self.assertIn("ldap_tls_cacert = /etc/pki/tls/certs/ca-bundle.crt", open(os.path.join(self.sssd, "sssd.conf")).read())

    def test_joined_vm(self):
        with open(os.path.join(self.sssd, "sssd.conf"), "w") as f:
            f.write("[sssd]\ndomains = corp.example.com\n[domain/corp.example.com]\nid_provider = ad\n"
                    "use_fully_qualified_names = True\n")
        self.write_yaml({"sign_in": {"groups": ["paas-users", "AI-Users"]}, "ad": {"domain": "corp.example.com"}})
        r = self.ad("apply")
        self.assertIn("joined VM", r.stdout)
        drop = open(os.path.join(self.sssd, "conf.d", "50-paas.conf")).read()
        self.assertIn("[domain/corp.example.com]", drop)
        self.assertIn("use_fully_qualified_names = false", drop)
        self.assertIn("simple_allow_groups = paas-users, ai-users", drop)
        self.assertIn("id_provider = ad", open(os.path.join(self.sssd, "sssd.conf")).read())   # theirs, untouched
        # joined to another domain: said plainly, nothing written
        self.write_yaml({"sign_in": {"groups": ["g1"]}, "ad": {"domain": "other.example.com", "mode": "joined"}})
        r = self.ad("apply", ok=False)
        self.assertIn("joined to corp.example.com", r.stderr)
        # LDAPS asked on a joined VM: refused, the join kept
        self.write_yaml(self.config(mode="ldaps", domain="other.example.com"))
        r = self.ad("apply", ok=False)
        self.assertIn("already sets up corp.example.com", r.stderr)

    def test_off(self):
        self.write_yaml(self.config())
        self.ad("apply")
        self.write_yaml({**self.config(), "ad": False})
        self.ad("apply")
        self.assertFalse(os.path.exists(os.path.join(self.sssd, "sssd.conf")))
        self.assertFalse(os.path.exists(os.path.join(self.etc, "ad", ".applied.json")))
        self.assertNotIn("dc3", open(self.hosts).read())
        self.assertIn("127.0.0.1 localhost", open(self.hosts).read())

    def test_not_in_yaml(self):
        self.write_yaml({"sign_in": {"groups": ["paas-users"]}})
        r = self.ad("apply")
        self.assertIn("untouched", r.stdout)
        self.assertFalse(os.path.exists(os.path.join(self.sssd, "sssd.conf")))

    def test_bad_config_changes_nothing(self):
        self.write_yaml(self.config(bind_password="missing"))
        r = self.ad("apply", ok=False)
        self.assertIn("no secret missing", r.stderr)
        self.assertFalse(os.path.exists(os.path.join(self.sssd, "sssd.conf")))

    # ------------------------------------------------------------------ through paas

    def test_paas_config_check(self):
        self.write_yaml({**self.config(), "ad": {**self.config()["ad"], "domain": "CORP"}})
        r = subprocess.run([sys.executable, PAAS, "config", "check"], env=self.env, capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ad.domain", r.stdout + r.stderr)
        self.write_yaml(self.config())
        r = subprocess.run([sys.executable, PAAS, "config", "check"], env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_install_questions(self):
        """paas install's AD questions, answered on stdin: paas.yaml gets ad: and the groups"""
        os.makedirs(os.path.join(self.t, "opt", "bin"), exist_ok=True)
        answers = "\n".join(["",                       # 1. no model yet
                             "y",                      # 2. AD
                             "CORP",                   # not a DNS name: asked again
                             "corp.example.com",
                             "dc1.corp.example.com, dc2.corp.example.com=10.0.0.12",
                             "svc-paas",
                             "Bind pw",
                             self.ca,
                             "AI-Users, Storage Eng",
                             "",                       # 3. no brain
                             ""]) + "\n"
        code = textwrap.dedent(f"""
            import importlib.machinery, importlib.util, sys, json
            loader = importlib.machinery.SourceFileLoader("paas_t", {PAAS!r})
            m = importlib.util.module_from_spec(importlib.util.spec_from_loader("paas_t", loader))
            loader.exec_module(m)
            m.getpass.getpass = lambda prompt="": sys.stdin.readline().rstrip("\\n")
            c = m.first_config()
            print("JSON" + json.dumps(c))
        """)
        r = subprocess.run([sys.executable, "-c", code], env=self.env, capture_output=True, text=True, input=answers)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        c = json.loads(r.stdout.split("JSON", 1)[1])
        self.assertIn("not the short CORP name", r.stdout)
        self.assertEqual(c["sign_in"]["groups"], ["paas-users", "ai-users", "storage eng"])
        self.assertEqual(c["ad"]["domain"], "corp.example.com")
        self.assertEqual(c["ad"]["servers"], ["dc1.corp.example.com", "dc2.corp.example.com=10.0.0.12"])
        self.assertEqual(c["ad"]["bind_password"], "ad-bind")
        self.assertEqual(c["ad"]["ca"], self.ca)
        self.assertEqual(open(os.path.join(self.etc, "secrets", "ad-bind")).read().strip(), "Bind pw")


if __name__ == "__main__":
    unittest.main()
