import json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import communications as c
class Tests(unittest.TestCase):
    def test_vault_idempotent(self):
        with tempfile.TemporaryDirectory() as d:
            v=c.Vault(d);v.save("Slack","team/channel","1","hello")
            v.save("Slack","team/channel","1","edited")
            files=list(Path(d).rglob("*.md"));self.assertEqual(len(files),1);self.assertIn("edited",files[0].read_text())
            self.assertEqual(files[0].stat().st_mode&0o777,0o600)
    def test_git_blocked(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d)/".git").mkdir()
            with self.assertRaises(c.Stop):c.Vault(d)
    def test_redaction_and_fence(self):
        with tempfile.TemporaryDirectory() as d:
            v=c.Vault(d);v.save("Slack","a","1","xoxb-12345678901234567890\n```\n![[file]]")
            text=next(Path(d).rglob("*.md")).read_text()
            self.assertNotIn("xoxb-",text);self.assertIn("````text",text)
    def test_pages(self):
        pages={None:[{"id":"7"},{"id":"9"}],"7":[{"id":"5"}],"5":[]}
        self.assertEqual(len(list(c.descending(lambda b:pages[b],lambda x:x["id"],4))),2)
    def test_cap_reports_partial(self):
        with self.assertRaises(c.Stop):list(c.descending(lambda b:[{"id":"3"}],lambda x:x["id"],1))
    def test_manifest(self):
        self.assertIn("channels:join",c.parse_manifest("Hermes")["oauth_config"]["scopes"]["bot"])
    def test_join_rejects_wrong_team(self):
        with patch.object(c,"slack_call",return_value={"team_id":"other","bot_id":"B1"}):
            with self.assertRaises(c.Stop):c.slack_auth("target",{})
if __name__=="__main__":unittest.main()
