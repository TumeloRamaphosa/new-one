"""Studex Link: AG-UI stream, receipts, Hermes board connector, A2A.
Run: python3 -m unittest discover -s model-bridge/tests"""
import json
import sqlite3
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import a2a  # noqa: E402
import agui  # noqa: E402
import board  # noqa: E402
import server  # noqa: E402
from receipts import GENESIS, ReceiptBook  # noqa: E402

AGENTS = server.load_agents()


def events_of(raw: bytes) -> list[dict]:
    return [json.loads(line[6:]) for line in raw.decode().splitlines() if line.startswith("data: ")]


class ReceiptTest(unittest.TestCase):
    def test_chain_signature_tamper_and_reload(self):
        with tempfile.TemporaryDirectory() as d:
            book = ReceiptBook(d, "k3y")
            r1 = book.issue(agent="deploy-ship", task="t_1", title="Write compose file", result="done",
                            machine="NODE-A", evidence=["commit abc123"], approvedBy="founder")
            r2 = book.issue(agent="arcade", task="t_2", title="RAM report", result="weird-value")
            self.assertEqual(r1["prev"], GENESIS)
            self.assertEqual(r2["prev"], r1["hash"])
            self.assertEqual(r2["result"], "done")
            self.assertTrue(r1["sig"])
            self.assertNotIn("k3y", json.dumps(r1))
            v = book.verify()
            self.assertTrue(v["ok"])
            self.assertEqual(v["count"], 2)
            # reload continues the same chain
            book2 = ReceiptBook(d, "k3y")
            r3 = book2.issue(agent="arcade", task="t_3", title="x")
            self.assertEqual(r3["prev"], r2["hash"])
            # wrong key fails, edited receipt fails
            self.assertEqual(ReceiptBook(d, "other").verify()["reason"], "bad signature")
            f = next(Path(d).glob("*.jsonl"))
            f.write_text(f.read_text().replace("RAM report", "RAM rep0rt"))
            bad = ReceiptBook(d, "k3y").verify()
            self.assertFalse(bad["ok"])
            self.assertEqual(bad["brokenAt"], 1)

    def test_unsigned_still_chained(self):
        with tempfile.TemporaryDirectory() as d:
            book = ReceiptBook(d)
            book.issue(agent="a", task="1", title="<script>x</script>")
            self.assertFalse(book.signed)
            self.assertTrue(book.verify()["ok"])
            self.assertNotIn("<", book.recent()[0]["title"])


class AguiTest(unittest.TestCase):
    def test_chat_run_events_order_and_error(self):
        evs = list(agui.chat_run_events(lambda: {"reply": "All systems green today", "agent": "sentinel"},
                                        "th", "run", "sentinel"))
        types = [e["type"] for e in evs]
        self.assertEqual(types[0], "RUN_STARTED")
        self.assertEqual(types[-1], "RUN_FINISHED")
        self.assertIn("TEXT_MESSAGE_START", types)
        self.assertEqual("".join(e["delta"] for e in evs if e["type"] == "TEXT_MESSAGE_CONTENT"),
                         "All systems green today")

        def boom():
            raise RuntimeError("backend down")
        evs = list(agui.chat_run_events(boom, "th", "run", "x"))
        self.assertEqual(evs[-1]["type"], "RUN_ERROR")
        self.assertIn("backend down", evs[-1]["message"])

    def test_bus_state_snapshot_delta_and_backlog(self):
        bus = agui.Bus()
        q, first = bus.subscribe()
        self.assertEqual(first[0][1]["type"], "STATE_SNAPSHOT")
        bus.agent("arcade", "working", task="RAM report")
        bus.needs_you("t_9", "deploy-ship", "Deploy AppFlowy", "needs SSH")
        bus.clear_needs_you("t_9")
        got = []
        while not q.empty():
            got.append(q.get()[1])
        names = [e.get("name") for e in got if e["type"] == "CUSTOM"]
        self.assertEqual(names, ["studex.agent.activity", "studex.needs_you"])
        deltas = [e["delta"][0]["op"] for e in got if e["type"] == "STATE_DELTA"]
        self.assertEqual(deltas, ["add", "add", "remove"])
        self.assertEqual(bus.snapshot()["agents"]["arcade"]["task"], "RAM report")
        self.assertEqual(bus.snapshot()["needsYou"], {})
        _, again = bus.subscribe(since=1)
        self.assertGreater(len(again), 1)

    def test_slow_subscriber_never_blocks(self):
        bus = agui.Bus(queue_size=3)
        bus.subscribe()
        for i in range(50):
            bus.agent("a", "working", task=str(i))
        self.assertEqual(bus.snapshot()["agents"]["a"]["task"], "49")


def make_board(path: Path) -> None:
    con = sqlite3.connect(path)
    con.execute("CREATE TABLE settings (k TEXT, v TEXT)")
    con.execute("CREATE TABLE tasks (id TEXT PRIMARY KEY, title TEXT, status TEXT, assignee TEXT, "
                "updated_at TEXT, block_reason TEXT)")
    con.executemany("INSERT INTO tasks VALUES (?,?,?,?,?,?)", [
        ("t_old", "Old finished task", "done", "arcade", "2026-12-24T10:00:00", ""),
        ("t_run", "Check disk", "running", "linux-chief", "2026-12-24T12:00:00", ""),
        ("t_app", "AppFlowy: deploy on another machine", "ready", "", "2026-12-24T12:40:00", ""),
    ])
    con.commit()
    con.close()


def set_status(path: Path, tid: str, status: str, assignee: str = None, reason: str = "") -> None:
    con = sqlite3.connect(path)
    if assignee is not None:
        con.execute("UPDATE tasks SET assignee=? WHERE id=?", (assignee, tid))
    con.execute("UPDATE tasks SET status=?, block_reason=?, updated_at=? WHERE id=?",
                (status, reason, time.strftime("%Y-%m-%dT%H:%M:%S"), tid))
    con.commit()
    con.close()


class BoardTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "kanban.db"
        make_board(self.db)
        self.bus = agui.Bus()
        self.book = ReceiptBook(str(Path(self.tmp.name) / "receipts"), "k")
        self.w = board.BoardWatcher(board.BoardSource(str(self.db)), self.bus, self.book,
                                    agent_map={"linux-chief": "sentinel"}, machine="NODE-A")

    def tearDown(self):
        self.tmp.cleanup()

    def test_detects_schema_and_baseline_writes_no_receipts(self):
        self.w.poll()
        st = self.w.status()
        self.assertEqual(st["table"], "tasks")
        self.assertEqual(st["columns"]["assignee"], "assignee")
        self.assertTrue(st["connected"])
        self.assertEqual(self.book.recent(), [])
        self.assertEqual(self.bus.snapshot()["agents"]["sentinel"]["status"], "working")

    def test_transitions_needs_you_and_receipt(self):
        self.w.poll()
        set_status(self.db, "t_app", "claimed", "deploy-ship")
        self.assertEqual(self.w.poll(), 1)
        self.assertEqual(self.bus.snapshot()["agents"]["deploy-ship"]["status"], "claimed")
        set_status(self.db, "t_app", "blocked", reason="kind=capability: no SSH to the target")
        self.w.poll()
        ny = self.bus.snapshot()["needsYou"]
        self.assertIn("t_app", ny)
        self.assertIn("SSH", ny["t_app"]["reason"])
        set_status(self.db, "t_app", "done")
        self.w.poll()
        self.assertEqual(self.bus.snapshot()["needsYou"], {})
        recs = self.book.recent()
        self.assertEqual(len(recs), 1)
        self.assertEqual(recs[0]["agent"], "deploy-ship")
        self.assertEqual(recs[0]["machine"], "NODE-A")
        self.assertEqual(self.bus.snapshot()["receipts"][0]["task"], "t_app")
        self.assertTrue(self.book.verify()["ok"])
        self.assertEqual(self.w.poll(), 0)  # nothing new, nothing repeated

    def test_read_only_and_missing_board(self):
        src = board.BoardSource(str(self.db))
        src.read()
        con = src._connect()
        try:
            with self.assertRaises(sqlite3.OperationalError):
                con.execute("DELETE FROM tasks")
        finally:
            con.close()
        w = board.BoardWatcher(board.BoardSource(str(Path(self.tmp.name) / "nope.db")), self.bus)
        self.assertEqual(w.poll(), 0)
        self.assertTrue(w.error)

    def test_column_override_and_json_source(self):
        con = sqlite3.connect(self.db)
        con.execute("CREATE TABLE jobs (job TEXT, state TEXT, who TEXT)")
        con.execute("INSERT INTO jobs VALUES ('j1','in_progress','movie')")
        con.commit()
        con.close()
        src = board.BoardSource(str(self.db), "jobs", {"id": "job", "assignee": "who"})
        rows = src.read()
        self.assertEqual(rows[0]["id"], "j1")
        self.assertEqual(rows[0]["status"], "working")
        self.assertEqual(rows[0]["assignee"], "movie")
        j = Path(self.tmp.name) / "board.json"
        j.write_text(json.dumps([{"id": "x1", "title": "T", "status": "Completed", "assignee": "arcade"}]))
        self.assertEqual(board.BoardSource(str(j)).read()[0]["status"], "done")

    def test_replay_writes_nothing(self):
        q, _ = self.bus.subscribe()
        n = self.w.replay(speed=100)
        self.assertEqual(n, 3)
        self.assertEqual(self.book.recent(), [])
        evs = []
        while not q.empty():
            evs.append(q.get()[1])
        tasks = [e["value"] for e in evs if e.get("name") == "studex.task"]
        self.assertTrue(all(t["replay"] for t in tasks))
        self.assertTrue(any(e.get("name") == "studex.receipt" and e["value"]["replay"] for e in evs))

    def test_normalise(self):
        for raw, want in [("In Progress", "working"), ("needs-input", "blocked"), ("TODO", "ready"),
                          ("Completed", "done"), ("", "ready"), ("mystery", "working")]:
            self.assertEqual(board.normal_status(raw), want)
        self.assertEqual(board.parse_map("a=b, c = d ,bad"), {"a": "b", "c": "d"})


class A2ATest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.router = server.Router(server.Config({}), AGENTS)
        self.book = ReceiptBook(self.tmp.name, "k")
        self.svc = a2a.A2AService(self.router, "https://hub.example", "tok", True, bus=agui.Bus(), book=self.book)

    def tearDown(self):
        self.tmp.cleanup()

    def msg(self, text, **kw):
        return {"jsonrpc": "2.0", "id": 1, "method": "message/send",
                "params": {"message": {"kind": "message", "role": "user", "messageId": "m1",
                                       "parts": [{"kind": "text", "text": text}], **kw}}}

    def test_cards(self):
        hub = self.svc.hub_card()
        self.assertEqual(hub["protocolVersion"], "0.3.0")
        self.assertEqual(hub["url"], "https://hub.example/a2a")
        self.assertEqual(len(hub["skills"]), len(AGENTS))
        card = self.svc.agent_card("sentinel")
        self.assertEqual(card["url"], "https://hub.example/a2a/sentinel")
        self.assertIsNone(self.svc.agent_card("nobody"))

    def test_send_get_and_errors(self):
        out = self.svc.handle(self.msg("status please"), "sentinel")
        task = out["result"]
        self.assertEqual(task["kind"], "task")
        self.assertEqual(task["status"]["state"], "completed")
        self.assertIn("Sentinel", task["artifacts"][0]["parts"][0]["text"])
        self.assertEqual(task["history"][1]["role"], "agent")
        got = self.svc.handle({"jsonrpc": "2.0", "id": 2, "method": "tasks/get", "params": {"id": task["id"]}})
        self.assertEqual(got["result"]["id"], task["id"])
        self.assertEqual(self.book.recent()[0]["source"], "a2a")
        # follow-up in the same context keeps history
        out2 = self.svc.handle(self.msg("and now?", contextId=task["contextId"]), "sentinel")
        self.assertEqual(out2["result"]["contextId"], task["contextId"])
        self.assertEqual(len(self.svc.contexts[task["contextId"]]), 4)
        codes = [
            self.svc.handle({"jsonrpc": "2.0", "id": 3, "method": "nope"})["error"]["code"],
            self.svc.handle({"id": 4})["error"]["code"],
            self.svc.handle(self.msg(""))["error"]["code"],
            self.svc.handle(self.msg("hi"), "ghost")["error"]["code"],
            self.svc.handle({"jsonrpc": "2.0", "id": 5, "method": "tasks/get", "params": {"id": "x"}})["error"]["code"],
            self.svc.handle({"jsonrpc": "2.0", "id": 6, "method": "message/stream", "params": {}})["error"]["code"],
        ]
        self.assertEqual(codes, [-32601, -32600, -32602, -32602, -32001, -32004])

    def test_auth_and_visibility(self):
        self.assertTrue(self.svc.authorised("Bearer tok"))
        self.assertFalse(self.svc.authorised("Bearer nope"))
        self.assertFalse(a2a.A2AService(self.router, "x", "", True).authorised("Bearer "))
        self.assertFalse(a2a.A2AService(self.router, "x", "tok", False).authorised("Bearer tok"))
        client = a2a.A2AService(self.router, "x", "tok", True, visible=lambda aid: aid == "studbot")
        self.assertEqual([s["id"] for s in client.hub_card()["skills"]], ["studbot"])
        self.assertEqual(client.handle(self.msg("hi"), "sentinel")["error"]["code"], -32602)


class LinkHTTPTest(unittest.TestCase):
    def start(self, env):
        self.tmp = tempfile.TemporaryDirectory()
        db = Path(self.tmp.name) / "kanban.db"
        make_board(db)
        env = {"RECEIPTS_DIR": str(Path(self.tmp.name) / "r"), "RECEIPT_SIGNING_KEY": "k",
               "MODEL_BRIDGE_ADMIN_TOKEN": "adm", "BOARD_DB": str(db), "CONVERSATIONS_DIR": "", **env}
        router = server.Router(server.Config(env), AGENTS)
        link = server.Link(router, 0, start_board=False)
        link.watcher.poll()
        self.link, self.db = link, db
        self.srv = ThreadingHTTPServer(("127.0.0.1", 0), server.make_handler(router, link))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.srv.server_address[1]}"

    def tearDown(self):
        self.srv.shutdown()
        self.srv.server_close()
        self.tmp.cleanup()

    def call(self, path, body=None, headers=None):
        req = urllib.request.Request(self.base + path, data=json.dumps(body).encode() if body is not None else None,
                                     headers={"Content-Type": "application/json", **(headers or {})})
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                return r.status, r.headers.get("Content-Type", ""), r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.headers.get("Content-Type", ""), e.read()

    def test_stream_run_receipts_and_a2a(self):
        self.start({"A2A_ENABLED": "true", "A2A_TOKEN": "tok"})
        code, ctype, raw = self.call("/api/agui/stream?once=1")
        self.assertEqual(code, 200)
        self.assertIn("text/event-stream", ctype)
        snap = events_of(raw)[0]
        self.assertEqual(snap["type"], "STATE_SNAPSHOT")
        self.assertIn("linux-chief", snap["snapshot"]["agents"])

        code, ctype, raw = self.call("/api/agui/run", {"threadId": "th1", "runId": "r1",
                                                       "messages": [{"id": "1", "role": "user", "content": "hi"}],
                                                       "forwardedProps": {"agent": "cindy"}})
        types = [e["type"] for e in events_of(raw)]
        self.assertEqual(types[0], "RUN_STARTED")
        self.assertEqual(types[-1], "RUN_FINISHED")

        set_status(self.db, "t_app", "done", "deploy-ship")
        self.link.watcher.poll()
        self.assertEqual(self.call("/api/receipts")[0], 403)
        code, _, raw = self.call("/api/receipts", headers={"X-Admin-Token": "adm"})
        self.assertEqual(json.loads(raw)["receipts"][0]["task"], "t_app")
        code, _, raw = self.call("/api/receipts/verify", headers={"X-Admin-Token": "adm"})
        self.assertTrue(json.loads(raw)["ok"])
        self.assertEqual(json.loads(self.call("/api/board")[2])["table"], "tasks")

        code, _, raw = self.call("/.well-known/agent-card.json")
        self.assertEqual(json.loads(raw)["protocolVersion"], "0.3.0")
        self.assertEqual(self.call("/a2a/hermes", {"jsonrpc": "2.0", "id": 1, "method": "tasks/get",
                                                   "params": {"id": "x"}})[0], 401)
        body = {"jsonrpc": "2.0", "id": 1, "method": "message/send",
                "params": {"message": {"role": "user", "messageId": "m", "parts": [{"kind": "text", "text": "hello"}]}}}
        code, _, raw = self.call("/a2a/hermes", body, {"Authorization": "Bearer tok"})
        self.assertEqual(json.loads(raw)["result"]["status"]["state"], "completed")

        code, _, raw = self.call("/api/board/replay?speed=100", {})
        self.assertEqual(code, 202)

    def test_a2a_off_and_client_mode_hides_crew(self):
        self.start({"SHOW_CREW": "false", "TALK_AGENT": "studbot"})
        self.assertEqual(self.call("/.well-known/agent-card.json")[0], 404)
        self.assertEqual(self.call("/a2a", {"jsonrpc": "2.0", "id": 1, "method": "x"})[0], 404)
        snap = events_of(self.call("/api/agui/stream?once=1")[2])[0]["snapshot"]
        self.assertNotIn("linux-chief", snap["agents"])
        self.assertEqual(self.call("/api/board")[0], 404)
        self.assertEqual(self.call("/api/agui/run", {"forwardedProps": {"agent": "cindy"}, "messages": []})[0], 404)


if __name__ == "__main__":
    unittest.main()
