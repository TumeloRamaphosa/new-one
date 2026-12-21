#!/usr/bin/env python3
"""Warehouse: local-only, private state, no shell/remote command endpoints."""
import json, os, secrets, sqlite3, time, urllib.request, urllib.error
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parent
DATA=Path(os.getenv("STUDEX_DATA_DIR", str(ROOT/"private"))).resolve()
PORT=int(os.getenv("STUDEX_PORT","7725"))
TOKEN=secrets.token_urlsafe(32)
STATIC={"/":"index.html","/index.html":"index.html","/mech.webp":"mech.webp","/manifest.webmanifest":"manifest.webmanifest","/sw.js":"sw.js","/icon-192.png":"icon-192.png","/icon-512.png":"icon-512.png"}
CHANNELS={"Voice","WhatsApp","Email","Web chat","Telegram","Slack","Discord"}
STATES={"Draft","Ready for review","Resolved"}
def now(): return datetime.now(timezone.utc).isoformat()
def read_json(name, fallback):
    try:
        p=DATA/name
        if p.stat().st_size>2_000_000: return fallback
        return json.loads(p.read_text())
    except (OSError,ValueError): return fallback
def database():
    DATA.mkdir(parents=True,exist_ok=True,mode=0o700)
    db=sqlite3.connect(DATA/"warehouse.sqlite",timeout=5)
    db.row_factory=sqlite3.Row
    db.execute("CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, created TEXT NOT NULL, channel TEXT NOT NULL, subject TEXT NOT NULL, notes TEXT NOT NULL, state TEXT NOT NULL)")
    return db
def cases():
    with database() as db: return [dict(x) for x in db.execute("SELECT * FROM cases ORDER BY created DESC LIMIT 100")]
def create_case(d):
    channel=d.get("channel")
    subject=d.get("subject")
    notes=d.get("notes","")
    if channel not in CHANNELS or not isinstance(subject,str) or not 1<=len(subject.strip())<=160 or not isinstance(notes,str) or len(notes)>2000:
        raise ValueError("Invalid case")
    item=dict(id=secrets.token_hex(8),created=now(),channel=channel,subject=subject.strip(),notes=notes,state="Draft")
    with database() as db: db.execute("INSERT INTO cases VALUES(:id,:created,:channel,:subject,:notes,:state)",item)
    return item
def update_case(d):
    if d.get("state") not in STATES or not isinstance(d.get("id"),str): raise ValueError("Invalid case update")
    with database() as db:
        if not db.execute("UPDATE cases SET state=? WHERE id=?",(d["state"],d["id"])).rowcount: raise ValueError("Unknown case")
    return {"ok":True}
def model_list():
    if os.getenv("STUDEX_OLLAMA")!="1": return {"status":"Disabled","models":[]}
    try:
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
        with opener.open("http://127.0.0.1:11434/api/tags",timeout=3) as res:
            data=json.loads(res.read(2_000_000))
        return {"status":"Verified local Ollama","models":[m["name"] for m in data.get("models",[]) if isinstance(m,dict) and isinstance(m.get("name"),str)][:100],"observed_at":now()}
    except Exception: return {"status":"Local Ollama unreachable","models":[]}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def feed():
    snap=read_json("feed.json",{})
    if not isinstance(snap,dict) or snap.get("schema")!="studex.warehouse.v1": snap={"schema":"studex.warehouse.v1","observed_at":None,"tools":[],"sites":[],"devices":[]}
    out={k:snap.get(k) for k in ("schema","observed_at","tools","sites","devices")}
    for key in ("tools","sites","devices"):
        if not isinstance(out[key],list): out[key]=[]
    catalog=read_json("catalog.json",{})
    out["catalog"]=catalog if isinstance(catalog,dict) else {}
    # Host-written heartbeat only; never treat an old sample as live.
    telemetry=read_json("fleet.json",{})
    if not isinstance(telemetry,dict): telemetry={}
    out["fleet"]=telemetry if telemetry.get("schema")=="ryoku.feed.v1" else {}
    out["models"]=model_list()
    out["served_at"]=now()
    return out
class Handler(BaseHTTPRequestHandler):
    server_version="StudexWarehouse/0.1"
    def log_message(self,format,*args): pass
    def host_ok(self):
        return self.headers.get("Host","") in {f"127.0.0.1:{PORT}",f"localhost:{PORT}"}
    def respond(self,code,body,mime="application/json",private=True):
        if not isinstance(body,bytes): body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store" if private else "no-cache")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if not self.host_ok(): return self.respond(403,{"error":"Loopback host required"})
        path=urlsplit(self.path).path
        if path=="/api/feed": return self.respond(200,{**feed(),"csrf":TOKEN})
        if path=="/api/cases": return self.respond(200,{"cases":cases()})
        if path=="/api/health": return self.respond(200,{"status":"ok","time":now()})
        if path in STATIC:
            p=ROOT/"ui"/STATIC[path]
            mime={".html":"text/html; charset=utf-8",".webp":"image/webp",".png":"image/png",".js":"text/javascript",".webmanifest":"application/manifest+json"}[p.suffix]
            if p.exists(): return self.respond(200,p.read_bytes(),mime,False)
        return self.respond(404,{"error":"Not found"})
    def do_POST(self):
        if not self.host_ok() or self.headers.get("Origin") not in {f"http://127.0.0.1:{PORT}",f"http://localhost:{PORT}"} or not secrets.compare_digest(self.headers.get("X-Warehouse-CSRF",""), TOKEN):
            return self.respond(403,{"error":"Same-origin token required"})
        if self.headers.get("Content-Type","").split(";")[0]!="application/json": return self.respond(415,{"error":"JSON required"})
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<=8192: raise ValueError("Invalid body length")
            data=json.loads(self.rfile.read(n))
            if not isinstance(data,dict): raise ValueError("Expected JSON object")
            if self.path=="/api/cases": return self.respond(201,create_case(data))
            if self.path=="/api/cases/state": return self.respond(200,update_case(data))
            return self.respond(404,{"error":"Not found"})
        except (ValueError,TypeError,sqlite3.Error): return self.respond(400,{"error":"Invalid request"})
if __name__=="__main__":
    os.umask(0o077)
    print(f"Studex Agent Warehouse: http://127.0.0.1:{PORT}",flush=True)
    ThreadingHTTPServer(("127.0.0.1",PORT),Handler).serve_forever()
