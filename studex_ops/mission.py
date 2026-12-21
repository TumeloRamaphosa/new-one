"""Local coordination and integrity checks. No network, subprocess or billing."""
import sys, json, hashlib, datetime, tempfile, fcntl
from pathlib import Path

root = Path(__file__).resolve().parents[1]
base = root / "studex_ops" / ".studex-runs"
roles = dict(quill="evidence.md", bloop="shots.md", plix="draft.md", vexa="review.md")
sources = {"hermes-mech/robusca.html", "hermes-mech/mesh.py"}

def require(ok, reason):
    if not ok:
        raise SystemExit(reason)

def main(cmd, value, role=None):
    if cmd == "start":
        require(value.strip(), "Empty goal")
        base.mkdir(exist_ok=True)
        d = Path(tempfile.mkdtemp(dir=base))
        (d/"brief.md").write_text(value+"\nDraft only. No paid work. Read AGENTS.md.\n")
        print(d.relative_to(root))
        return
    d = (root/value).resolve()
    require(d.parent == base and (d/"brief.md").is_file(), "Unknown mission")
    def read(name):
        p=d/name
        require(p.is_file() and not p.is_symlink(), "Missing "+name)
        s=p.read_text().strip()
        require(s, "Empty "+name)
        return s
    def digest(name):
        read(name)
        return hashlib.sha256((d/name).read_bytes()).hexdigest()
    with (d/"board.jsonl").open("a+") as log:
        fcntl.flock(log, fcntl.LOCK_EX)
        log.seek(0)
        events=[json.loads(line) for line in log]
        done={e["role"]:e["hash"] for e in events if e["event"]=="finish"}
        for r,h in done.items():
            require(digest(roles[r])==h, "Changed after finish: "+r)
        if cmd=="report":
            print(json.dumps(dict(events=events, local_api_spend_usd=0,
                host_usage="unmetered here", status="Human review" if "vexa" in done else "Incomplete or blocked"),indent=2))
            return
        require(not any(e["event"]=="rejected" for e in events),"Review rejected")
        require(role in roles and role not in done, "Unknown or completed role")
        deps={"plix":{"quill","bloop"},"vexa":{"quill","bloop","plix"}}
        require(deps.get(role,set())<=done.keys(),"Dependencies incomplete")
        claims=[e for e in events if e["event"]=="claim"]
        attempts=sum(e["role"]==role for e in claims)
        h=None
        if cmd=="claim":
            require(len(claims)<8 and attempts<2,"Attempt limit")
            if role=="vexa":
                (d/"manifest.json").write_text(json.dumps({roles[r]:v for r,v in done.items()}, indent=2))
        elif cmd=="finish":
            require(attempts,"Claim first")
            name=roles[role]
            text=read(name)
            if role=="quill":
                seen=set()
                for line in text.splitlines():
                    path,_,quote=line.partition(" | ")
                    require(path in sources and len(quote.strip())>=10 and quote in (root/path).read_text(),"Invalid evidence")
                    seen.add(path)
                require(seen==sources,"Missing source")
            if role=="plix":
                require(all(p in text for p in sources),"Missing citation")
            if role=="vexa":
                require(text.splitlines()[0] in ("PASS","FAIL"),"No explicit verdict")
                require(all(v in text for v in done.values()),"Unbound review")
                if text.splitlines()[0]=="FAIL":
                    cmd="rejected"
            h=digest(name)
        else:
            raise SystemExit("Use start, claim, finish or report")
        log.write(json.dumps(dict(event=cmd,role=role,hash=h,time=datetime.datetime.now(datetime.timezone.utc).isoformat()))+"\n")
        require(cmd!="rejected","Review rejected. Stop for owner.")
if __name__=="__main__":
    main(*sys.argv[1:])
