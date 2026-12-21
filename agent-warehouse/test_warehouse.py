import unittest,tempfile,json
from pathlib import Path
import server,warehouse_mcp
class WarehouseTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.old=server.DATA;server.DATA=Path(self.temp.name)
    def tearDown(self):server.DATA=self.old;self.temp.cleanup()
    def test_empty_feed(self):
        self.assertEqual(server.feed()["tools"],[])
    def test_feed(self):
        (server.DATA/"feed.json").write_text(json.dumps({"schema":"studex.warehouse.v1","tools":[{"name":"Shopify","status":"Verified snapshot"}]}))
        self.assertEqual(server.feed()["tools"][0]["name"],"Shopify")
    def test_case(self):
        item=server.create_case({"channel":"Voice","subject":"Test only","notes":"Local"})
        self.assertEqual(server.cases()[0]["state"],"Draft")
        server.update_case({"id":item["id"],"state":"Ready for review"})
        self.assertEqual(server.cases()[0]["state"],"Ready for review")
    def test_invalid(self):
        with self.assertRaises(ValueError):server.create_case({"channel":"Other","subject":"test"})
        with self.assertRaises(ValueError):server.update_case({"id":"missing","state":"Resolved"})
    def test_mcp_tools(self):
        r=warehouse_mcp.handle({"id":1,"method":"tools/list"})
        self.assertEqual(len(r["result"]["tools"]),4)
    def test_mcp_counts_no_body(self):
        server.create_case({"channel":"Email","subject":"Do not disclose","notes":"private"})
        r=warehouse_mcp.handle({"id":1,"method":"tools/call","params":{"name":"warehouse_case_counts","arguments":{}}})
        self.assertNotIn("Do not disclose",json.dumps(r))
        self.assertEqual(json.loads(r["result"]["content"][0]["text"]),{"Draft":1})
    def test_no_command_tools(self):
        r=warehouse_mcp.handle({"id":1,"method":"tools/call","params":{"name":"execute_shell"}})
        self.assertIn("error",r)
if __name__=="__main__": unittest.main()
