"""Run: python3 -m unittest discover -s model-bridge/tests"""
import json
import sys
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server  # noqa: E402

AGENTS = server.load_agents()


class RosterTest(unittest.TestCase):
    def test_all_agents_present_with_briefs(self):
        names = {a["name"] for a in AGENTS}
        for n in ["Phathu", "Cindy", "Schpielberg", "Sentinel", "Robusca", "Adam Smasher", "Hermes", "Jarvis",
                  "Naledi", "Stud-Bot", "AutoMEat", "Gamer", "DC Engineer", "Legalize", "Dealeo"]:
            self.assertIn(n, names)
        for a in AGENTS:
            self.assertIn(a["name"], a["system"])
            self.assertIn("approval", a["system"])


class RouterTest(unittest.TestCase):
    def test_sample_mode(self):
        r = server.Router(server.Config({}), AGENTS)
        self.assertEqual(r.cfg.mode, "sample")
        out = r.chat("cindy", [{"role": "user", "content": "status?"}])
        self.assertEqual(out["mode"], "sample")
        self.assertTrue(out["reply"].startswith("[Sample Mode] Cindy"))
        self.assertEqual({a["status"] for a in r.agent_list()}, {"sample"})

    def test_ollama_mode_sends_system_prompt_and_strips_think(self):
        seen = {}

        def fetch(url, body=None, headers=None, timeout=0):
            if url.endswith("/api/tags"):
                return {"models": [{"name": "qwen3:4b"}, {"name": "llama3.2:3b"}]}
            seen.update(url=url, body=body)
            return {"message": {"content": "<think>hmm</think>\nAll green."}}

        r = server.Router(server.Config({"OLLAMA_BASE_URL": "http://127.0.0.1:11434"}), AGENTS, fetch)
        out = r.chat("sentinel", [{"role": "user", "content": "check"}], model="llama3.2:3b")
        self.assertEqual(out["reply"], "All green.")
        self.assertTrue(seen["url"].endswith("/api/chat"))
        self.assertEqual(seen["body"]["model"], "llama3.2:3b")
        self.assertEqual(seen["body"]["messages"][0]["role"], "system")
        self.assertIn("Sentinel", seen["body"]["messages"][0]["content"])
        self.assertEqual(r.models()[0], "qwen3:4b")
        self.assertEqual(r.agent_list()[0]["status"], "online")

    def test_bridge_mode_uses_key_server_side(self):
        seen = {}

        def fetch(url, body=None, headers=None, timeout=0):
            seen["auth"] = (headers or {}).get("Authorization")
            if url.endswith("/models"):
                return {"data": [{"id": "studex-routine"}]}
            return {"choices": [{"message": {"content": "Deal drafted."}}]}

        cfg = server.Config({"MODEL_BRIDGE_URL": "https://bridge.example/v1", "MODEL_BRIDGE_API_KEY": "k1",
                             "OLLAMA_BASE_URL": "http://ignored"})
        r = server.Router(cfg, AGENTS, fetch)
        self.assertEqual(cfg.mode, "bridge")
        self.assertEqual(r.chat("dealeo", [{"role": "user", "content": "go"}])["reply"], "Deal drafted.")
        self.assertEqual(seen["auth"], "Bearer k1")

    def test_offline_backend_and_bad_input(self):
        def fetch(*a, **k):
            raise urllib.error.URLError("down")
        r = server.Router(server.Config({"OLLAMA_BASE_URL": "http://127.0.0.1:9"}), AGENTS, fetch)
        self.assertEqual(r.agent_list()[0]["status"], "offline")
        with self.assertRaises(urllib.error.URLError):
            r.chat("hermes", [{"role": "user", "content": "hi"}])
        with self.assertRaises(KeyError):
            r.chat("nobody", [{"role": "user", "content": "hi"}])
        with self.assertRaises(ValueError):
            r.chat("hermes", [{"role": "assistant", "content": "hi"}])


class HttpTest(unittest.TestCase):
    def start(self, env):
        r = server.Router(server.Config(env), AGENTS)
        srv = ThreadingHTTPServer(("127.0.0.1", 0), server.make_handler(r))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        self.addCleanup(srv.shutdown)
        return f"http://127.0.0.1:{srv.server_address[1]}"

    def get(self, url, token=None, body=None):
        h = {"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})}
        req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=h)
        try:
            with urllib.request.urlopen(req) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def test_api_static_and_token(self):
        base = self.start({"MODEL_BRIDGE_UI_TOKEN": "t0k"})
        self.assertEqual(self.get(base + "/api/agents")[0], 401)
        code, body = self.get(base + "/api/agents", "t0k")
        self.assertEqual(code, 200)
        self.assertEqual(len(json.loads(body)["agents"]), 15)
        code, body = self.get(base + "/api/chat", "t0k", {"agent": "phathu", "messages": [{"role": "user", "content": "hi"}]})
        self.assertEqual((code, json.loads(body)["mode"]), (200, "sample"))
        self.assertEqual(self.get(base + "/")[0], 200)
        self.assertEqual(self.get(base + "/app.js")[0], 200)
        self.assertEqual(self.get(base + "/../model-bridge/server.py")[0], 404)
        self.assertEqual(self.get(base + "/%2e%2e/model-bridge/.env.example")[0], 404)


if __name__ == "__main__":
    unittest.main()
