import importlib.util
import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("fleet_status", Path(__file__).with_name("fleet-status.py"))
f = importlib.util.module_from_spec(spec)
spec.loader.exec_module(f)


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_POST(self):
        if self.path != "/v1/chat/completions" or self.headers.get("Authorization") != "Bearer test-key":
            self.send_response(401); self.end_headers(); return
        request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        nonce = request["messages"][0]["content"].split()[-1]
        assert request["max_tokens"] == 40 and not request["stream"]
        self.send_response(200); self.end_headers()
        self.wfile.write(json.dumps({"choices": [{"message": {"content": nonce}}], "usage": {"total_tokens": 50}}).encode())
    def do_GET(self):
        if self.path == "/redirect":
            self.send_response(302)
            self.send_header("Location", "http://127.0.0.1:1/")
            self.end_headers()
            return
        if self.path == "/models" and self.headers.get("Authorization") != "Bearer test-key":
            self.send_response(401)
            self.end_headers()
            return
        data = json.dumps({"data": [{"id": "studex-routine"}], "secret": "do-not-return"}).encode()
        self.send_response(200)
        self.end_headers()
        self.wfile.write(data)


class StatusTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Fixture)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = "http://127.0.0.1:" + str(cls.server.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def test_unconfigured_is_never_online(self):
        data = f.snapshot({})
        self.assertEqual(len(data["services"]), 8)
        self.assertTrue(all(x["state"] == "unconfigured" for x in data["services"]))

    def test_private_url(self):
        for url in ["https://example.com/health", "http://node.tail.ts.net/health", "http://user:pass@127.0.0.1/a",
                    "http://127.0.0.1/a?token=x", "http://127.0.0.1/a#x", "ftp://localhost/a",
                    "https://example.ts.net.evil.com/a", "https://localhost:bad/a"]:
            self.assertFalse(f.private_url(url), url)
        self.assertTrue(f.private_url(self.base + "/health"))
        self.assertTrue(f.private_url("https://node.tail.ts.net/health"))

    def test_reachable_only(self):
        row = f.probe("paperclip", {"url": self.base + "/health"})
        self.assertEqual(row["state"], "responding")
        self.assertIn("not verified", row["detail"])
        self.assertNotIn("do-not-return", json.dumps(row))
        self.assertNotIn(self.base, json.dumps(row))

    def test_model_key_and_alias(self):
        c = {"url": self.base + "/models", "mode": "models", "token_env": "TEST_SCOPED_KEY", "expected_model": "studex-routine"}
        with patch.dict(os.environ, {"TEST_SCOPED_KEY": "test-key"}):
            row = f.probe("model_bridge", c)
            self.assertEqual(row["state"], "responding")
            self.assertIn("inference not tested", row["detail"])
            self.assertNotIn("test-key", json.dumps(row))
            self.assertEqual(f.probe("model_bridge", dict(c, expected_model="other"))["state"], "unverified")
        with patch.dict(os.environ, {"TEST_SCOPED_KEY": "wrong"}):
            self.assertEqual(f.probe("model_bridge", c)["state"], "auth_required")

    def test_bounded_inference_fixture(self):
        spec = importlib.util.spec_from_file_location("smoke", Path(__file__).with_name("deepseek-smoke.py"))
        smoke = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(smoke)
        result = smoke.run(self.base + "/v1", "test-key", "studex-routine")
        self.assertTrue(result["replyMatched"])
        self.assertEqual(result["usage"]["total_tokens"], 50)
        self.assertNotIn("test-key", json.dumps(result))
        self.assertNotIn("fleet-", json.dumps(result))
        with self.assertRaises(ValueError):
            smoke.run("https://example.com/v1", "test-key", "studex-routine")

    def test_redirect_rejected(self):
        self.assertEqual(f.probe("orca", {"url": self.base + "/redirect"})["state"], "unreachable")

    def test_server_read_only_and_path_allowlist(self):
        with tempfile.TemporaryDirectory() as temp:
            assets = Path(temp)
            (assets / "index.html").write_text("dashboard")
            (assets / "secret.txt").write_text("private")
            s = ThreadingHTTPServer(("127.0.0.1", 0), f.handler_for({}, assets, f.LOOPBACK))
            t = threading.Thread(target=s.serve_forever, daemon=True); t.start()
            base = "http://127.0.0.1:" + str(s.server_port)
            try:
                with urllib.request.urlopen(base + "/api/fleet-status") as r:
                    self.assertEqual(json.load(r)["schema"], 1)
                for req, expected in [(urllib.request.Request(base + "/secret.txt"), 404),
                        (urllib.request.Request(base + "/api/fleet-status", method="POST", data=b"{}"), 405),
                        (urllib.request.Request(base + "/", headers={"Host": "evil.example"}), 403),
                        (urllib.request.Request(base + "/", headers={"Sec-Fetch-Site": "cross-site"}), 403)]:
                    with self.assertRaises(urllib.error.HTTPError) as err:
                        urllib.request.urlopen(req)
                    self.assertEqual(err.exception.code, expected)
            finally:
                s.shutdown(); s.server_close(); t.join()


if __name__ == "__main__":
    unittest.main()
