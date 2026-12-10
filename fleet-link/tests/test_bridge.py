import json, os, subprocess, sys, tempfile, unittest, uuid, itertools
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "bridge"))
import task_bridge as tb

_clock = itertools.count(1)
def ts(): return f"2026-12-10T00:00:{next(_clock):02d}.000Z"

class FakeNotion:
    """In-memory stand-in that stores real Notion-shaped page JSON."""
    def __init__(self): self.pages = {}
    def _page(self, pid, props):
        rich = lambda xs: [{"plain_text": x["text"]["content"], **x} for x in xs]
        out = {}
        for k, v in props.items():
            if "title" in v: out[k] = {"title": rich(v["title"])}
            elif "rich_text" in v: out[k] = {"rich_text": rich(v["rich_text"])}
            else: out[k] = v
        return {"id": pid, "url": f"https://notion/{pid}", "last_edited_time": ts(), "properties": out}
    def query(self, filter_=None):
        ps = list(self.pages.values())
        if filter_:
            ps = [p for p in ps if tb.page_to_task(p).task_id == filter_["rich_text"]["equals"]]
        return ps
    def create(self, t):
        pid = str(uuid.uuid4()); self.pages[pid] = self._page(pid, tb.task_to_props(t)); return self.pages[pid]
    def update(self, t):
        self.pages[t.notion_id] = self._page(t.notion_id, tb.task_to_props(t)); return self.pages[t.notion_id]
    def edit_remote(self, pid, **kw):
        t = tb.page_to_task(self.pages[pid])
        for k, v in kw.items(): setattr(t, k, v)
        self.update(t)

class SyncTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp()); self.n = FakeNotion(); self.v = lambda: tb.Vault(self.tmp)
    def run_sync(self): return tb.sync(self.n, self.v(), log=lambda *_: None)
    def files(self): return {p.name: tb.read_task(p) for p in (self.tmp / "Tasks").glob("*.md")}

    def test_pull_then_idempotent(self):
        p = self.n.create(tb.Task(title="Build helper", task_id="t_1", status="Running", agent="builder", notes="line1\nline2"))
        self.assertEqual(self.run_sync()["pulled"], 1)
        f = self.files()["t-1.md"]
        self.assertEqual((f.title, f.status, f.agent, f.notion_id, f.notes), ("Build helper", "Running", "builder", p["id"], "line1\nline2"))
        self.assertEqual(self.run_sync(), {"pulled": 0, "pushed": 0, "created": 0, "conflicts": 0, "archived": 0})

    def test_local_edit_pushes(self):
        p = self.n.create(tb.Task(title="A", task_id="t_2")); self.run_sync()
        path = self.tmp / "Tasks" / "t-2.md"
        path.write_text(path.read_text().replace("status: Todo", "status: Done"))
        self.assertEqual(self.run_sync()["pushed"], 1)
        self.assertEqual(tb.page_to_task(self.n.pages[p["id"]]).status, "Done")
        self.assertEqual(self.run_sync()["pushed"], 0)

    def test_remote_edit_pulls(self):
        p = self.n.create(tb.Task(title="A", task_id="t_3")); self.run_sync()
        self.n.edit_remote(p["id"], status="Blocked")
        self.assertEqual(self.run_sync()["pulled"], 1)
        self.assertEqual(self.files()["t-3.md"].status, "Blocked")

    def test_conflict_keeps_notion_and_saves_local(self):
        p = self.n.create(tb.Task(title="A", task_id="t_4")); self.run_sync()
        path = self.tmp / "Tasks" / "t-4.md"
        path.write_text(path.read_text().replace("status: Todo", "status: Done"))
        self.n.edit_remote(p["id"], status="Blocked")
        self.assertEqual(self.run_sync()["conflicts"], 1)
        self.assertEqual(self.files()["t-4.md"].status, "Blocked")
        self.assertEqual(len(list((self.tmp / "Tasks" / "_conflicts").glob("t-4.*.md"))), 1)
        self.assertEqual(self.run_sync(), {"pulled": 0, "pushed": 0, "created": 0, "conflicts": 0, "archived": 0})

    def test_remote_edit_same_timestamp_still_pulls(self):
        p = self.n.create(tb.Task(title="A", task_id="t_6")); self.run_sync()
        stamp = self.n.pages[p["id"]]["last_edited_time"]
        self.n.edit_remote(p["id"], status="Done")
        self.n.pages[p["id"]]["last_edited_time"] = stamp
        self.assertEqual(self.run_sync()["pulled"], 1)
        self.assertEqual(self.files()["t-6.md"].status, "Done")

    def test_new_local_note_creates_page(self):
        (self.tmp / "Tasks").mkdir(parents=True)
        (self.tmp / "Tasks" / "idea.md").write_text("---\nstatus: Todo\nagent: quill\n---\n# Write docs\n\nSome notes\n")
        self.assertEqual(self.run_sync()["created"], 1)
        t = tb.page_to_task(next(iter(self.n.pages.values())))
        self.assertEqual((t.title, t.agent, t.notes), ("Write docs", "quill", "Some notes"))
        self.assertTrue(self.files()["idea.md"].notion_id)
        self.assertEqual(self.run_sync()["created"], 0)

    def test_remote_delete_archives(self):
        p = self.n.create(tb.Task(title="A", task_id="t_5")); self.run_sync()
        del self.n.pages[p["id"]]
        self.assertEqual(self.run_sync()["archived"], 1)
        self.assertTrue((self.tmp / "Tasks" / "_archive" / "t-5.md").exists())

    def test_same_title_no_overwrite(self):
        self.n.create(tb.Task(title="Same")); self.n.create(tb.Task(title="Same"))
        self.run_sync()
        self.assertEqual(len(self.files()), 2)

    def test_upsert_by_task_id_and_board_import(self):
        board = """ t_4ee65d37  running   builder               Build Factory decision-tracker helper script
⊘ t_20ae4187  blocked   rumo                  Release gate: hold handoffs for Agent Lord OK
✓ t_c80544cb  done      builder               Write factory_status.sh: board status report script
[root@localhost ~]#"""
        tasks = tb.parse_board(board, "host")
        self.assertEqual([(t.task_id, t.status, t.agent) for t in tasks],
                         [("t_4ee65d37", "Running", "builder"), ("t_20ae4187", "Blocked", "rumo"), ("t_c80544cb", "Done", "builder")])
        for t in tasks: tb.upsert(self.n, t)
        tb.upsert(self.n, tb.Task(title="", task_id="t_20ae4187", status="Done"))
        self.assertEqual(len(self.n.pages), 3)
        st = {tb.page_to_task(p).task_id: tb.page_to_task(p) for p in self.n.pages.values()}
        self.assertEqual(st["t_20ae4187"].status, "Done")
        self.assertTrue(st["t_20ae4187"].title.startswith("Release gate"))


class FakeNotionFilters(FakeNotion):
    def query(self, filter_=None):
        ps = list(self.pages.values())
        if not filter_:
            return ps
        field = {v: k for k, v in tb.NOTION_PROPS.items()}[filter_["property"]]
        want = (filter_.get("select") or filter_.get("rich_text"))["equals"]
        return [p for p in ps if getattr(tb.page_to_task(p), field) == want]


SPYNEL_DOC = """---
id: {id}
title: "{title}"
status: {status}
created_at: 2026-12-10T00:00:00Z
updated_at: 2026-12-10T00:00:00Z
review_required: true
notify:
  enabled: true
  on: [done, failed]
---
# {title}

Scope...

## Progress

- 2026-12-10T00:01:00Z Claimed.
- 2026-12-10T00:05:00Z {last}
"""


class SpynelTest(unittest.TestCase):
    def setUp(self):
        self.ws = Path(tempfile.mkdtemp())
        self.n = FakeNotionFilters()

    def put(self, folder, sid, title, last="Tests pass."):
        d = self.ws / ".spynel" / "tasks" / folder
        d.mkdir(parents=True, exist_ok=True)
        (d / f"{sid}.md").write_text(SPYNEL_DOC.format(id=sid, title=title, status=folder, last=last))

    def rows(self):
        return {t.task_id: t for t in map(tb.page_to_task, self.n.pages.values())}

    def test_mirror_creates_updates_and_is_idempotent(self):
        self.put("working", "T-1", "Fix login: edge cases")
        self.put("waiting", "T-2", "Need API key")
        (self.ws / ".spynel" / "tasks" / "todo").mkdir(parents=True)
        (self.ws / ".spynel" / "tasks" / "todo" / "AGENTS.md").write_text("contract")
        self.assertEqual(tb.spynel_mirror(self.n, self.ws, "studex"), 2)
        r = self.rows()
        self.assertEqual((r["spynel:T-1"].status, r["spynel:T-1"].title, r["spynel:T-1"].machine), ("Running", "Fix login: edge cases", "studex"))
        self.assertEqual(r["spynel:T-1"].notes, "- 2026-12-10T00:05:00Z Tests pass.")
        self.assertEqual(r["spynel:T-2"].status, "Blocked")
        self.assertEqual(tb.spynel_mirror(self.n, self.ws, "studex"), 0)
        (self.ws / ".spynel/tasks/done").mkdir()
        (self.ws / ".spynel/tasks/working/T-1.md").rename(self.ws / ".spynel/tasks/done/T-1.md")
        self.assertEqual(tb.spynel_mirror(self.n, self.ws, "studex"), 1)
        self.assertEqual(self.rows()["spynel:T-1"].status, "Done")
        self.assertEqual(len(self.n.pages), 2)

    def test_intake_creates_spynel_task_once(self):
        self.n.create(tb.Task(title="Add dark mode", agent="spynel", status="Todo", notes="Settings page"))
        self.n.create(tb.Task(title="Not for spynel", agent="builder", status="Todo"))
        calls = []
        def fake_spynel(cmd, cwd, **kw):
            calls.append(cmd)
            self.put("todo", "T-9", cmd[-1].splitlines()[0])
            return subprocess.CompletedProcess(cmd, 0, "created", "")
        self.assertEqual(tb.spynel_intake(self.n, self.ws, run=fake_spynel, log=lambda *_: None), 1)
        self.assertEqual(calls[0][:3], ["spynel", "task", "--"])
        self.assertIn("Settings page", calls[0][3])
        self.assertIn("spynel:T-9", self.rows())
        self.assertEqual(tb.spynel_intake(self.n, self.ws, run=fake_spynel, log=lambda *_: None), 0)
        self.assertEqual(tb.spynel_mirror(self.n, self.ws, "studex"), 1)
        self.assertEqual(len(self.n.pages), 2)

    def test_intake_failure_leaves_row_for_retry(self):
        self.n.create(tb.Task(title="X", agent="spynel", status="Todo"))
        fail = lambda cmd, cwd, **kw: subprocess.CompletedProcess(cmd, 1, "", "no config")
        self.assertEqual(tb.spynel_intake(self.n, self.ws, run=fail, log=lambda *_: None), 0)
        self.assertEqual(next(iter(self.rows())), "")


class WorkerTest(unittest.TestCase):
    roster = {"agents": {"builder": "project-2571", "vexa": "section-9"},
              "cua_sandboxes": {"cua:dev": {"ref": "local:dev", "harness": "claude-code", "env_from_host": ["ANTHROPIC_API_KEY"]}}}

    def setUp(self):
        self.n = FakeNotionFilters()
        os.environ["HOME"] = tempfile.mkdtemp()

    def test_claims_only_own_tasks_by_priority_and_reports_droid_result(self):
        self.n.create(tb.Task(title="other machine", agent="vexa", status="Todo"))
        self.n.create(tb.Task(title="low", agent="builder", status="Todo", priority="P2"))
        hi = self.n.create(tb.Task(title="urgent build", agent="builder", status="Todo", priority="P0", notes="make it"))
        self.n.create(tb.Task(title="spynel owns", agent="spynel", status="Todo", machine="project-2571"))
        seen = []
        def fake(cmd, **kw):
            seen.append(cmd)
            return subprocess.CompletedProcess(cmd, 0, json.dumps({"is_error": False, "result": "built + tested"}) + "\n", "")
        self.assertEqual(tb.work_once(self.n, "project-2571", self.roster, False, run=fake, log=lambda *_: None), "Done")
        self.assertEqual(seen[0][:3], ["droid", "exec", "--auto"])
        self.assertIn("urgent build", seen[0][-1])
        self.assertIn("make it", seen[0][-1])
        t = tb.page_to_task(self.n.pages[hi["id"]])
        self.assertEqual((t.status, t.machine), ("Done", "project-2571"))
        self.assertIn("built + tested", t.notes)
        self.assertIn("--- brief ---\nmake it", t.notes)

    def test_failure_blocks_and_idle_returns_none(self):
        self.n.create(tb.Task(title="t", agent="vexa", status="Todo"))
        fail = lambda cmd, **kw: subprocess.CompletedProcess(cmd, 1, json.dumps({"is_error": True, "result": "need creds"}), "")
        self.assertEqual(tb.work_once(self.n, "section-9", self.roster, False, run=fail, log=lambda *_: None), "Blocked")
        self.assertIsNone(tb.work_once(self.n, "section-9", self.roster, False, run=fail, log=lambda *_: None))

    def test_timeout_blocks(self):
        self.n.create(tb.Task(title="t", agent="vexa", status="Todo"))
        def slow(cmd, **kw): raise subprocess.TimeoutExpired(cmd, 1)
        self.assertEqual(tb.work_once(self.n, "section-9", self.roster, False, run=slow, log=lambda *_: None), "Blocked")
        self.assertIn("timed out", tb.page_to_task(next(iter(self.n.pages.values()))).notes)

    def test_cua_tasks_only_on_cua_enabled_worker(self):
        self.n.create(tb.Task(title="click through signup", machine="cua:dev", status="Todo"))
        seen = []
        ok = lambda cmd, **kw: (seen.append(cmd), subprocess.CompletedProcess(cmd, 0, "done in sandbox", ""))[1]
        self.assertIsNone(tb.work_once(self.n, "studex", self.roster, False, run=ok, log=lambda *_: None))
        self.assertEqual(tb.work_once(self.n, "studex", self.roster, True, run=ok, log=lambda *_: None), "Done")
        self.assertEqual(seen[0][:5], ["cua", "agent", "run", "local:dev", "claude-code"])
        self.assertEqual(seen[0][-2:], ["--env-from-host", "ANTHROPIC_API_KEY"])

    def test_self_managed_agents_are_not_claimed(self):
        self.n.create(tb.Task(title="hermes job", agent="hermes", status="Todo", machine="section-9"))
        roster = {**self.roster, "self_managed": ["hermes"]}
        never = lambda cmd, **kw: self.fail("worker must not run hermes tasks")
        self.assertIsNone(tb.work_once(self.n, "section-9", roster, False, run=never, log=lambda *_: None))

    def test_claim_next_for_hermes(self):
        self.n.create(tb.Task(title="low", agent="hermes", status="Todo", priority="P2"))
        hi = self.n.create(tb.Task(title="high", agent="hermes", status="Todo", priority="P0"))
        self.n.create(tb.Task(title="other", agent="builder", status="Todo", priority="P0"))
        t = tb.claim_next(self.n, "hermes", "macbook-pro-8")
        self.assertEqual((t.title, t.status, t.task_id, t.machine), ("high", "Running", "hermes:" + hi["id"][:8], "macbook-pro-8"))
        self.assertEqual(tb.page_to_task(self.n.pages[hi["id"]]).status, "Running")
        tb.upsert(self.n, tb.Task(title="", task_id=t.task_id, status="Done"))
        self.assertEqual(tb.page_to_task(self.n.pages[hi["id"]]).status, "Done")
        self.assertEqual(tb.claim_next(self.n, "hermes", "x").title, "low")
        self.assertIsNone(tb.claim_next(self.n, "hermes", "x"))

    review_roster = {"agents": {"toro": "project-2571", "vexa": "project-2571"}, "reviews": {"toro": "vexa"},
                     "agent_roles": {"toro": "coder", "vexa": "reviewer"}}

    def replies(self, *texts):
        prompts, it = [], iter(texts)
        def run(cmd, **kw):
            prompts.append(cmd[-1])
            return subprocess.CompletedProcess(cmd, 0, json.dumps({"is_error": False, "result": next(it)}), "")
        work = lambda: tb.work_once(self.n, "project-2571", self.review_roster, False, run=run, log=lambda *_: None)
        return prompts, work

    def by_tid(self):
        return {t.task_id: t for t in map(tb.page_to_task, self.n.pages.values())}

    def test_toro_work_goes_to_vexa_review_then_done(self):
        p = self.n.create(tb.Task(title="Add login API", agent="toro", status="Todo", notes="spec"))
        tid = "toro:" + p["id"][:8]
        prompts, work = self.replies("diff ready", "tests pass\n**VERDICT: PASS - 12 tests green**")
        self.assertEqual(work(), "Review")
        self.assertIn("(role: coder)", prompts[0])
        self.assertEqual(self.by_tid()[tid].status, "Review")
        rev = self.by_tid()["review:" + tid]
        self.assertEqual((rev.title, rev.agent, rev.status, rev.machine), ("Review: Add login API", "vexa", "Todo", "project-2571"))
        for s in ("diff ready", "Task brief:", "spec", "VERDICT: PASS"):
            self.assertIn(s, rev.notes)
        # Vexa's own result is not re-reviewed; her verdict closes toro's task.
        self.assertEqual(work(), "Done")
        self.assertIn("(role: reviewer)", prompts[1])
        orig = self.by_tid()[tid]
        self.assertEqual(orig.status, "Done")
        self.assertTrue(orig.notes.startswith("[vexa review 1: PASS"))
        self.assertIn("12 tests green", orig.notes.splitlines()[0])
        self.assertIsNone(work())
        self.assertEqual(len(self.n.pages), 2)

    def test_failed_reviews_send_work_back_then_block_after_two(self):
        p = self.n.create(tb.Task(title="Add login API", agent="toro", status="Todo", notes="spec"))
        tid = "toro:" + p["id"][:8]
        prompts, work = self.replies("v1", "VERDICT: FAIL - no input validation", "v2 with validation", "VERDICT: FAIL - still no tests")
        self.assertEqual([work(), work()], ["Review", "Done"])
        self.assertEqual(self.by_tid()[tid].status, "Todo")
        self.assertEqual(work(), "Review")
        self.assertIn("no input validation", prompts[2])
        rev = self.by_tid()["review:" + tid]
        self.assertEqual((rev.title, rev.status), ("Review (round 2): Add login API", "Todo"))
        self.assertEqual(work(), "Done")
        orig = self.by_tid()[tid]
        self.assertEqual(orig.status, "Blocked")
        self.assertIn("stopped after 2 failed reviews", orig.notes)
        self.assertIn("still no tests", orig.notes)
        self.assertIsNone(work())
        self.assertEqual(len(self.n.pages), 2)

    def test_review_without_verdict_blocks_review_and_keeps_work_in_review(self):
        p = self.n.create(tb.Task(title="Add login API", agent="toro", status="Todo"))
        tid = "toro:" + p["id"][:8]
        _, work = self.replies("diff", "looks fine I guess")
        self.assertEqual([work(), work()], ["Review", "Blocked"])
        rows = self.by_tid()
        self.assertEqual(rows[tid].status, "Review")
        self.assertIn("No 'VERDICT", rows["review:" + tid].notes)

    def test_verdict_ignored_when_human_already_moved_the_task(self):
        p = self.n.create(tb.Task(title="Add login API", agent="toro", status="Todo"))
        tid = "toro:" + p["id"][:8]
        _, work = self.replies("diff", "VERDICT: FAIL - nope")
        self.assertEqual(work(), "Review")
        tb.upsert(self.n, tb.Task(title="", task_id=tid, status="Done"))
        self.assertEqual(work(), "Done")
        self.assertEqual(self.by_tid()[tid].status, "Done")

    def test_claude_runner_uses_litellm_model(self):
        self.n.create(tb.Task(title="t", agent="vexa", status="Todo"))
        seen = []
        ok = lambda cmd, **kw: (seen.append(cmd), subprocess.CompletedProcess(cmd, 0, json.dumps({"is_error": False, "result": "ok"}), ""))[1]
        os.environ.update(FLEET_RUNNER="claude", FLEET_MODEL="fast")
        try:
            self.assertEqual(tb.work_once(self.n, "section-9", self.roster, False, run=ok, log=lambda *_: None), "Done")
        finally:
            del os.environ["FLEET_RUNNER"], os.environ["FLEET_MODEL"]
        self.assertEqual(seen[0][:2], ["claude", "-p"])
        self.assertEqual(seen[0][-2:], ["--model", "fast"])

    def test_wrapper_loads_agenthub_secrets_then_fleet_env(self):
        home = Path(tempfile.mkdtemp())
        (home / ".config/agenthub").mkdir(parents=True); (home / ".config/fleet").mkdir(parents=True)
        (home / ".config/agenthub/secrets.env").write_text("NOTION_TOKEN=from-agenthub\nFLEET_MACHINE=wrong\n")
        (home / ".config/fleet/fleet.env").write_text("FLEET_MACHINE=section-9\nFLEET_VAULT=~/vault\n")
        probe = home / "probe.py"
        probe.write_text("import os;print(os.environ['NOTION_TOKEN'],os.environ['FLEET_MACHINE'],os.environ['FLEET_VAULT'])")
        wrapper = Path(__file__).resolve().parents[1] / "bin" / "fleet-task"
        script = wrapper.read_text().replace('exec python3 "$here/bridge/task_bridge.py" "$@"', f'exec python3 {probe}')
        out = subprocess.run(["bash", "-c", script], env={"HOME": str(home), "PATH": os.environ["PATH"]},
                             capture_output=True, text=True)
        self.assertEqual(out.stdout.split(), ["from-agenthub", "section-9", f"{home}/vault"])

    def test_post_fills_machine_from_roster(self):
        t = tb.Task(title="x", agent="builder")
        self.assertEqual(tb.machine_for(t, self.roster), "project-2571")
        t.machine = "section-9"
        self.assertEqual(tb.machine_for(t, self.roster), "section-9")


if __name__ == "__main__":
    unittest.main()
