#!/usr/bin/env python3
"""paas-model cache-check: the verdicts, the parsing of each engine's output, and (when `claude` is installed) a real
run against scripts/ab-engines-mock.py playing a model server with prefix caching, with one server, several at
random, several with sticky sessions, and one that reports no cached counts.   python3 tests/test_cache_check.py"""
import importlib.machinery
import importlib.util
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
loader = importlib.machinery.SourceFileLoader("paas_model", os.path.join(REPO, "server", "paas-model"))
spec = importlib.util.spec_from_loader("paas_model", loader)
pm = importlib.util.module_from_spec(spec)
loader.exec_module(pm)

T = 12000


def run(ttft, prompt, cached, error=None):
    return {"ttft": ttft, "prompt": prompt, "cached": cached, "error": error}


class Verdict(unittest.TestCase):
    def test_hit_by_counts(self):
        v = pm.cache_verdict({"cold": run(4.0, 30000, 16000), "turn2": run(0.1, 30030, 30000),
                              "turn3": run(0.1, 30060, 30030), "newchat": run(0.1, 30000, 30000)}, T)
        self.assertEqual(v["state"], "ok")
        self.assertTrue(v["server_reports_cached"])
        self.assertNotIn("deployment_affinity", v["say"])       # new chats reached the same server

    def test_system_prompt_cached_is_not_a_hit(self):
        # the engine's own 16K system prompt cached from earlier chats, the new text not: a miss
        v = pm.cache_verdict({"cold": run(4.0, 30000, 16000), "turn2": run(4.0, 30030, 16000),
                              "turn3": run(4.0, 30060, 16000), "newchat": run(4.0, 30000, 16000)}, T)
        self.assertEqual(v["state"], "miss")

    def test_partly(self):
        v = pm.cache_verdict({"cold": run(4.0, 30000, 0), "turn2": run(0.1, 30030, 30000),
                              "turn3": run(4.0, 30060, 0), "newchat": run(4.0, 30000, 0)}, T)
        self.assertEqual(v["state"], "partly")
        self.assertIn("session_affinity", v["say"])

    def test_new_chat_elsewhere_is_still_ok(self):
        v = pm.cache_verdict({"cold": run(4.0, 30000, 0), "turn2": run(0.1, 30030, 30000),
                              "turn3": run(0.1, 30060, 30030), "newchat": run(4.0, 30000, 0)}, T)
        self.assertEqual(v["state"], "ok")
        self.assertIn("deployment_affinity", v["say"])

    def test_timing_when_no_counts(self):
        v = pm.cache_verdict({"cold": run(4.0, 30000, 0), "turn2": run(0.2, 30030, 0),
                              "turn3": run(0.2, 30060, 0), "newchat": run(0.2, 30000, 0)}, T)
        self.assertEqual(v["state"], "ok")
        self.assertIn("--enable-prompt-tokens-details", v["say"])
        v = pm.cache_verdict({"cold": run(4.0, 30000, 0), "turn2": run(3.9, 30030, 0),
                              "turn3": run(4.1, 30060, 0), "newchat": run(4.0, 30000, 0)}, T)
        self.assertEqual(v["state"], "miss")

    def test_too_fast_to_tell(self):
        v = pm.cache_verdict({"cold": run(0.2, 30000, 0), "turn2": run(0.2, 30030, 0),
                              "turn3": run(0.2, 30060, 0), "newchat": run(0.2, 30000, 0)}, T)
        self.assertEqual(v["state"], "unclear")
        self.assertIn("--tokens", v["say"])

    def test_error(self):
        v = pm.cache_verdict({"cold": run(None, None, None, "403 client not allowed")}, T)
        self.assertEqual(v["state"], "error")
        self.assertIn("403", v["say"])
        self.assertFalse(v["ok"])


class Parse(unittest.TestCase):
    def test_claude(self):
        ev = [(0.5, {"type": "system", "subtype": "init", "session_id": "s1"}),
              (1.0, {"type": "stream_event", "event": {"type": "message_start"}}),
              (2.5, {"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "thinking_delta"}}}),
              (3.0, {"type": "result", "usage": {"input_tokens": 30, "cache_read_input_tokens": 20000,
                                                 "cache_creation_input_tokens": 0}})]
        r = pm._claude_turns(ev)
        self.assertEqual((r["session"], r["ttft"], r["prompt"], r["cached"]), ("s1", 2.0, 20030, 20000))

    def test_omp(self):
        def turn(t0, cached):
            return [(t0, {"type": "turn_start"}),
                    (t0 + 0.1, {"type": "message_end", "message": {"role": "user"}}),
                    (t0 + 1.0, {"type": "message_update", "assistantMessageEvent": {"type": "thinking_start"}}),
                    (t0 + 1.5, {"type": "message_end", "message": {"role": "assistant",
                                                                   "usage": {"input": 40, "cacheRead": cached}}}),
                    (t0 + 1.6, {"type": "turn_end"})]
        t = pm._omp_turns(turn(0, 0) + turn(5, 9000))
        self.assertEqual([(x["ttft"], x["prompt"], x["cached"]) for x in t], [(1.0, 40, 0), (1.0, 9040, 9000)])


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


@unittest.skipUnless(shutil.which("claude"), "claude (Claude Code) is not installed")
class MockServer(unittest.TestCase):
    """The real command, Claude Code as the engine, against the mock playing the model server."""

    def check(self, **mock_env):
        port = free_port()
        env = dict(os.environ, AB_MOCK_PORT=str(port), AB_MOCK_PREFILL="0.1", **mock_env)
        srv = subprocess.Popen([sys.executable, os.path.join(REPO, "scripts", "ab-engines-mock.py")], env=env,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        home = tempfile.mkdtemp()
        try:
            for _ in range(50):
                try:
                    socket.create_connection(("127.0.0.1", port), 0.2).close()
                    break
                except OSError:
                    time.sleep(0.1)
            e = {k: v for k, v in os.environ.items() if not k.startswith(("ANTHROPIC_", "CLAUDE_"))}
            e.update(HOME=home, ANTHROPIC_BASE_URL=f"http://127.0.0.1:{port}", ANTHROPIC_API_KEY="sk-test",
                     ANTHROPIC_MODEL="deepseek-flash")
            p = subprocess.run([sys.executable, os.path.join(REPO, "server", "paas-model"), "cache-check", "--json"],
                               env=e, cwd=home, capture_output=True, text=True, timeout=600)
            import json
            out = json.loads(p.stdout)["claude"]
            leftovers = [os.path.join(d, f) for d, _, fs in os.walk(os.path.join(home, ".claude", "projects")) for f in fs]
            self.assertEqual(leftovers, [], "the test chats are deleted")
            return p.returncode, out
        finally:
            srv.terminate()
            srv.wait(10)
            shutil.rmtree(home, ignore_errors=True)

    def test_one_server(self):
        rc, out = self.check()
        self.assertEqual((rc, out["state"]), (0, "ok"), out)

    def test_no_counts(self):
        rc, out = self.check(AB_MOCK_REPORT_CACHED="0")
        self.assertEqual((rc, out["state"], out["server_reports_cached"]), (0, "ok", False), out)

    def test_sticky_servers(self):
        rc, out = self.check(AB_MOCK_REPLICAS="8", AB_MOCK_STICKY="1")
        self.assertEqual(out["state"], "ok", out)

    def test_random_servers(self):
        # 8 servers at random: turn 2 and turn 3 both on turn 1's server has a 1 in 64 chance
        rc, out = self.check(AB_MOCK_REPLICAS="8")
        self.assertIn(out["state"], ("miss", "partly"), out)
        self.assertEqual(rc, 2)


if __name__ == "__main__":
    unittest.main(verbosity=2)
