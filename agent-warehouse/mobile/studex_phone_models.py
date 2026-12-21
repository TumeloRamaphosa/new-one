#!/usr/bin/env python3
"""Configure Pi and OpenCode for an existing Ollama endpoint, without storing API keys.
Defaults to read-only model discovery. --apply writes isolated OpenCode config + merged Pi config.
"""
import argparse, datetime, ipaddress, json, os, re, shutil, socket, stat, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request
from pathlib import Path

PROVIDER="studex-ollama"
CLOUD="https://ollama.com/v1"
def checked_endpoint(raw):
    u=urllib.parse.urlsplit(raw.rstrip("/"))
    if u.scheme not in ("http","https") or not u.hostname or u.username or u.password or u.query or u.fragment:
        raise ValueError("Use a plain HTTP(S) endpoint without credentials, query or fragment.")
    try: ip=ipaddress.ip_address(u.hostname)
    except ValueError: ip=None
    # Cleartext permitted only on loopback; tailnet HTTPS preferred (no key sent over cleartext).
    if u.scheme=="http" and not (u.hostname=="localhost" or (ip and ip.is_loopback)):
        raise ValueError("Remote endpoint must use HTTPS (e.g. authenticated Tailscale Serve or model bridge).")
    path=u.path.rstrip("/")
    if not path.endswith("/v1"): path+="/v1"
    return urllib.parse.urlunsplit((u.scheme,u.netloc,path,"",""))

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def models(endpoint, token=None):
    headers={"Accept":"application/json"}
    if token: headers["Authorization"]="Bearer "+token
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    with opener.open(urllib.request.Request(endpoint+"/models",headers=headers),timeout=12) as r:
        data=json.loads(r.read(2_000_001))
    if not isinstance(data,dict) or not isinstance(data.get("data"),list):
        raise ValueError("Endpoint did not return an OpenAI model list.")
    return sorted(set(x["id"] for x in data["data"] if isinstance(x,dict) and isinstance(x.get("id"),str) and 0<len(x["id"])<=200 and not any(ord(c)<32 for c in x["id"])))

def version(name):
    if not shutil.which(name): return None
    try:
        p=subprocess.run([name,"--version"],capture_output=True,text=True,timeout=8,check=False)
        if p.returncode==0:
            m=re.search(r"(?<!\d)(\d+\.\d+(?:\.\d+)?(?:[-+][A-Za-z0-9.]+)?)",p.stdout+" "+p.stderr)
            return m.group(1) if m else "present (version unrecognized)"
        return "present (version check failed)"
    except (OSError,subprocess.TimeoutExpired): return "present (version check failed)"

def health(home):
    print("=== READ-ONLY PHONE HEALTH ===")
    print("Disk free (GiB):",round(shutil.disk_usage(home).free/1024**3,1))
    for x in ("node","npm","pi","opencode","python","git"):
        print(x+":",version(x) or "not found")
    for x in ("hermes","openclaw","ollama","orca-ide","orca","tailscale"):
        print(x+":","found" if shutil.which(x) else "not found") # do not run stateful CLIs
    hp=home/".hermes/hermes-agent/venv/bin/python"
    print("Hermes expected venv Python:","exists" if hp.is_file() and os.access(hp,os.X_OK) else "missing/unusable")
    print("Hermes checkout:","exists" if (home/".hermes/hermes-agent/pyproject.toml").is_file() else "not found at expected path")
    cfg=home/".openclaw/openclaw.json"
    try:
        d=json.loads(cfg.read_text())
        print("OpenClaw gateway.mode:",d.get("gateway",{}).get("mode","missing"))
    except (OSError,ValueError,AttributeError): print("OpenClaw config: not readable strict JSON (not modified)")
    db=home/".openclaw/state/openclaw.sqlite"
    print("OpenClaw database:","present" if db.exists() else "not found")
    print("OpenClaw WAL present:",Path(str(db)+"-wal").exists())
    print("OpenClaw SHM present:",Path(str(db)+"-shm").exists())
    # No database open or lock deletion. Report owner/mode of known ancestors only.
    for p in [home,home/".openclaw",home/".openclaw/state"]:
        try: print(p.name or "home","mode",oct(stat.S_IMODE(p.stat().st_mode)))
        except OSError: pass
    print("No agent startup, state migration, repair, process kill or permission change performed.")

def config_objects(endpoint,model,oc_major,auth_env=None):
    key="$"+auth_env if auth_env else "ollama"
    pi={"baseUrl":endpoint,"api":"openai-completions","apiKey":key,"models":[{"id":model}]}
    settings={"baseURL":endpoint}
    if auth_env: settings["apiKey"]="{env:"+auth_env+"}"
    if oc_major==1:
        oc={"$schema":"https://opencode.ai/config.json","model":PROVIDER+"/"+model,
            "provider":{PROVIDER:{"npm":"@ai-sdk/openai-compatible","name":"Studex Ollama","options":settings,"models":{model:{"name":model}}}}}
    elif oc_major==2:
        oc={"$schema":"https://opencode.ai/config.json","model":PROVIDER+"/"+model,
            "providers":{PROVIDER:{"package":"@opencode/ai/providers/openai-compatible","name":"Studex Ollama","settings":settings,"models":{model:{"modelID":model,"name":model}}}}}
    else: raise ValueError("OpenCode major version must be 1 or 2.")
    return pi,oc

def atomic_json(path, obj):
    path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    if path.is_symlink(): raise ValueError("Refusing to replace symlink: "+str(path))
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix=".studex-")
    try:
        with os.fdopen(fd,"w") as f:
            json.dump(obj,f,indent=2,ensure_ascii=False);f.write("\n");f.flush();os.fsync(f.fileno())
        os.chmod(tmp,0o600);os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def backup(path):
    if path.is_symlink(): raise ValueError("Refusing symlink: "+str(path))
    if not path.exists(): return None
    suffix=datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    dest=path.with_name(path.name+".studex-backup-"+suffix)
    with dest.open("xb") as f:
        os.chmod(dest,0o600); f.write(path.read_bytes())
    return dest

def write_configs(home,pi,oc):
    pi_dir=Path(os.environ.get("PI_CODING_AGENT_DIR",str(home/".pi/agent"))).expanduser()
    pp=pi_dir/"models.json"
    op=home/".config/studex-model-client/opencode.json"
    for p in (pp,op):
        if p.is_symlink(): raise ValueError("Refusing symlink: "+str(p))
    if pp.exists():
        data=json.loads(pp.read_text()) # fail safely on invalid JSON
        if not isinstance(data,dict) or not isinstance(data.get("providers",{}),dict): raise ValueError("Pi config is not a provider object")
    else:data={"$schema":"https://pi.dev/schemas/models.schema.json","providers":{}}
    data.setdefault("providers",{})[PROVIDER]=pi
    backups=[backup(pp),backup(op)]
    atomic_json(pp,data);atomic_json(op,oc)
    return pp,op,[p for p in backups if p]

def main():
    os.umask(0o077)
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--health",action="store_true",help="Read-only agent health diagnostic; no network")
    ap.add_argument("--endpoint",default="http://127.0.0.1:11434/v1")
    ap.add_argument("--cloud",action="store_true",help="Use official Ollama Cloud and OLLAMA_API_KEY")
    ap.add_argument("--bridge-key-env",help="Name of env variable for an authenticated HTTPS private bridge (not cloud)")
    ap.add_argument("--model",help="Exact ID selected from model catalog")
    ap.add_argument("--opencode-major",type=int,choices=(1,2),help="Explicit version if OpenCode is not yet installed")
    ap.add_argument("--apply",action="store_true",help="Write private Pi and isolated OpenCode configs")
    args=ap.parse_args()
    home=Path.home()
    if args.health: health(home); return 0
    endpoint=checked_endpoint(CLOUD if args.cloud else args.endpoint)
    auth_env="OLLAMA_API_KEY" if args.cloud else args.bridge_key_env
    if args.bridge_key_env and args.cloud: raise ValueError("Choose cloud or private bridge, not both.")
    if endpoint==CLOUD and not args.cloud: raise ValueError("Use --cloud for the official cloud endpoint.")
    if auth_env and (not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*",auth_env) or urllib.parse.urlsplit(endpoint).scheme!="https"):
        raise ValueError("Authenticated endpoints require HTTPS and a valid environment variable name.")
    token=os.environ.get(auth_env) if auth_env else None
    if auth_env and not token: raise ValueError(auth_env+" is not set (enter it locally, never in chat).")
    available=models(endpoint,token)
    if not available: raise ValueError("The endpoint returned no models.")
    print("Available model IDs (select one with --model):")
    for model in available:print(" ",model)
    if not args.apply: print("Read-only discovery complete; no configuration changed.");return 0
    if not args.model or args.model not in available: raise ValueError("Select an exact listed ID with --model.")
    v=version("opencode")
    discovered=int(v.split(".")[0]) if v and re.match(r"^[12]\.",v) else None
    if discovered and args.opencode_major and discovered!=args.opencode_major: raise ValueError("Explicit major does not match installed OpenCode.")
    major=discovered or args.opencode_major
    if major is None: raise ValueError("OpenCode version not detected. Install/check it first or use --opencode-major 1 or 2.")
    pi,oc=config_objects(endpoint,args.model,major,auth_env)
    pp,op,backs=write_configs(home,pi,oc)
    print("Pi models file:",pp)
    print("Isolated OpenCode file:",op)
    for b in backs:print("Backup:",b)
    print("No agent prompts transmitted. Tool-calling compatibility has not been tested.")
    print("Run Pi: pi --provider "+PROVIDER+" --model "+args.model)
    print("Run OpenCode with OPENCODE_CONFIG pointing to:",op)
    return 0
if __name__=="__main__":
    try:sys.exit(main())
    except (ValueError,OSError,urllib.error.URLError) as e:
        # Never print server response body or secret.
        print("Setup stopped:",str(e),file=sys.stderr);sys.exit(1)
