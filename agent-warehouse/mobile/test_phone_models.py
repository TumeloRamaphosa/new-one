import json,os,tempfile,unittest,threading
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
from unittest.mock import patch
import studex_phone_models as m
class Tests(unittest.TestCase):
    def test_endpoint(self):
        self.assertEqual(m.checked_endpoint("http://127.0.0.1:11434"),"http://127.0.0.1:11434/v1")
        self.assertEqual(m.checked_endpoint("https://host.example/ollama"),"https://host.example/ollama/v1")
        for x in ("http://100.64.1.2:11434","https://user:pass@host/v1","https://host/v1?key=x"):
            with self.assertRaises(ValueError):m.checked_endpoint(x)
    def test_versions(self):
        for major in [1,2]:
            pi,oc=m.config_objects(m.CLOUD,"test:model",major,"OLLAMA_API_KEY")
            self.assertEqual(pi["apiKey"],"$OLLAMA_API_KEY")
            self.assertIn("{env:OLLAMA_API_KEY}",json.dumps(oc))
            self.assertIn("provider" if major==1 else "providers",oc)
    def test_merge_backup_and_permissions(self):
        with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,{},clear=True):
            h=Path(t);p=h/".pi/agent/models.json";p.parent.mkdir(parents=True)
            p.write_text('{"providers":{"existing":{"models":[{"id":"keep"}]}}}')
            pi,oc=m.config_objects("http://127.0.0.1:11434/v1","test",1)
            pp,op,back=m.write_configs(h,pi,oc)
            self.assertIn("existing",json.loads(pp.read_text())["providers"])
            self.assertIn(m.PROVIDER,json.loads(pp.read_text())["providers"])
            self.assertEqual(len(back),1)
            self.assertEqual(op.stat().st_mode&0o777,0o600)
            self.assertEqual(back[0].stat().st_mode&0o777,0o600)
    def test_invalid_preserved(self):
        with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,{},clear=True):
            h=Path(t);p=h/".pi/agent/models.json";p.parent.mkdir(parents=True);p.write_text("{invalid")
            with self.assertRaises(ValueError):m.write_configs(h,{}, {})
            self.assertEqual(p.read_text(),"{invalid")
    def test_catalog(self):
        class H(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200);self.end_headers();self.wfile.write(b'{"data":[{"id":"qwen-test"},{"id":"qwen-test"}]}')
            def log_message(self,*a):pass
        server=HTTPServer(("127.0.0.1",0),H)
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        try:self.assertEqual(m.models("http://127.0.0.1:"+str(server.server_port)+"/v1"),["qwen-test"])
        finally:server.shutdown();server.server_close();t.join()
    def test_no_secret_in_config(self):
        pi,oc=m.config_objects(m.CLOUD,"model",2,"OLLAMA_API_KEY")
        self.assertNotIn("not-real-secret",json.dumps([pi,oc]))
if __name__=="__main__":unittest.main()
