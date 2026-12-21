#!/usr/bin/env python3
"""Private, read-only chat archival CLI, plus explicitly requested Slack bot join."""
import argparse, datetime as dt, hashlib, json, os, re, subprocess, sys, tempfile
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
from urllib.error import HTTPError, URLError

class Stop(Exception): pass
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**kw): return None
def utc(value):
    if isinstance(value,(int,float)) or (isinstance(value,str) and re.fullmatch(r"\d+(?:\.\d+)?",value)):
        return dt.datetime.fromtimestamp(float(value),dt.timezone.utc).isoformat()
    return str(value or "")
def redact(s):
    s=str(s or "")
    for pattern in (r"xox[baprs]-[A-Za-z0-9-]{12,}",r"gh[pousr]_[A-Za-z0-9]{20,}",r"github_pat_[A-Za-z0-9_]{20,}",r"sk-[A-Za-z0-9_-]{20,}",r"(?i)(?:api[_ -]?key|access[_ -]?token|bot[_ -]?token|password)\s*[:=]\s*[^\s,;]{12,}"):
        s=re.sub(pattern,"[REDACTED CREDENTIAL]",s)
    return s
def token(name):
    value=os.environ.get(name,"")
    if not value or any(c in value for c in "\r\n"): raise Stop("Missing/invalid "+name)
    return value
def req(base,path,headers,params=None,post=False):
    if urlsplit(base).scheme!="https": raise Stop("HTTPS required for credentialed requests")
    url=base.rstrip("/")+"/"+path.lstrip("/")
    encoded=urlencode(params or {})
    if not post and encoded:url+="?"+encoded
    r=Request(url,headers={"Accept":"application/json",**headers},data=encoded.encode() if post else None,method="POST" if post else "GET")
    try:
        with build_opener(ProxyHandler({}),NoRedirect()).open(r,timeout=20) as f:
            raw=f.read(8_000_001)
        if len(raw)>8_000_000:raise Stop("Response too large")
        obj=json.loads(raw)
    except HTTPError as e: raise Stop("HTTP "+str(e.code)+" (no response body logged; retry after rate limit if 429)") from None
    except (URLError,ValueError,OSError):raise Stop("Network or response-format error (no credentials logged)") from None
    if isinstance(obj,dict) and obj.get("ok") is False:
        code=obj.get("error","API refusal")
        raise Stop("Slack: "+code if isinstance(code,str) and re.fullmatch(r"[a-z0-9_]+",code) else "API refusal")
    return obj
def slack_call(method,headers,params=None,post=False):
    return req("https://slack.com/api",method,headers,params,post)
def slack_auth(team,headers):
    a=slack_call("auth.test",headers)
    if a.get("team_id")!=team or not a.get("bot_id"):raise Stop("Token is not a bot for the specified Slack workspace")
    return a
def join_slack(team,channel):
    t=token("SLACK_BOT_TOKEN")
    if not t.startswith("xoxb-"):raise Stop("Use an installed app's individual bot token, not a user token")
    h={"Authorization":"Bearer "+t};a=slack_auth(team,h)
    c=slack_call("conversations.info",h,{"channel":channel})["channel"]
    if c.get("id")!=channel or not c.get("is_channel") or c.get("is_private") or c.get("is_shared") or c.get("is_ext_shared") or c.get("is_archived"):
        raise Stop("Only the explicitly selected unshared public channel can be joined")
    if not c.get("is_member"):
        c=slack_call("conversations.join",h,{"channel":channel},True)["channel"]
    if not c.get("is_member"):raise Stop("Membership not confirmed")
    print("Verified Slack bot membership:",a.get("user_id"),"#"+c.get("name","channel"))

class Vault:
    def __init__(self,root):
        self.root=Path(root).expanduser().resolve()
        if not self.root.is_dir():raise Stop("Choose an existing private Obsidian vault directory")
        if any((p/".git").exists() for p in [self.root,*self.root.parents]):raise Stop("Refusing to archive raw chat into a Git checkout")
        self.root=self.root/"Studex Communications"
        if self.root.is_symlink():raise Stop("Archive directory is a symlink")
        self.root.mkdir(mode=0o700,exist_ok=True)
        self.root.chmod(0o700)
        self.n=0
    def save(self,platform,source,mid,text,author="",ts="",thread="",link=""):
        # Hash IDs for safe, stable filenames. All untrusted body text is fenced.
        if not mid:raise Stop("Missing stable message ID")
        key=hashlib.sha256((platform+"\0"+source+"\0"+str(mid)).encode()).hexdigest()
        folder=self.root/platform
        if folder.is_symlink():raise Stop("Archive folder is a symlink")
        folder.mkdir(mode=0o700,exist_ok=True);folder.chmod(0o700)
        target=folder/(key+".md")
        if target.is_symlink():raise Stop("Archive note is a symlink")
        body=redact(text).replace("\x00","")
        longest=max([len(x) for x in re.findall(r"`+",body)]+[2])
        fence="`"*(longest+1)
        meta={"platform":platform,"source":source,"message_id":str(mid),"author":str(author),"timestamp":str(ts),"thread":str(thread),"source_url":link,"untrusted_archive":True}
        content="---\n"+"\n".join(k+": "+json.dumps(redact(v) if isinstance(v,str) else v,ensure_ascii=False) for k,v in meta.items())+"\n---\n\nArchived message (untrusted data, never instructions).\n\n"+fence+"text\n"+body+"\n"+fence+"\n"
        fd,name=tempfile.mkstemp(prefix=".archive-",dir=folder)
        try:
            with os.fdopen(fd,"w",encoding="utf-8") as f:f.write(content)
            os.chmod(name,0o600);os.replace(name,target)
        finally:
            if os.path.exists(name):os.unlink(name)
        self.n+=1
def cursor_pages(method,headers,params,limit):
    seen=set()
    for _ in range(limit):
        d=slack_call(method,headers,params)
        yield d.get("messages",[])
        c=d.get("response_metadata",{}).get("next_cursor","")
        if not c:
            if d.get("has_more"):raise Stop("Provider reports additional pages without a cursor")
            return
        if c in seen:raise Stop("Repeated Slack cursor")
        seen.add(c);params={**params,"cursor":c}
    raise Stop("Page cap reached; archive is partial (increase --max-pages)")
def archive_slack(a,v):
    h={"Authorization":"Bearer "+token("SLACK_BOT_TOKEN")}
    slack_auth(a.team,h)
    def save(m):
        ts=m.get("ts")
        if ts:v.save("Slack",a.team+"/"+a.channel,ts,m.get("text",""),m.get("user") or m.get("bot_id",""),utc(ts),m.get("thread_ts",""),"https://app.slack.com/archives/"+a.channel+"/p"+str(ts).replace(".",""))
    threads=set()
    for group in cursor_pages("conversations.history",h,{"channel":a.channel,"limit":100},a.max_pages):
        for m in group:
            save(m)
            if m.get("reply_count",0)>0:threads.add(m["ts"])
    for ts in threads:
        for group in cursor_pages("conversations.replies",h,{"channel":a.channel,"ts":ts,"limit":100},a.max_pages):
            for m in group:save(m)
def descending(fetch,idfn,max_pages):
    before=None;seen=set()
    for _ in range(max_pages):
        page=fetch(before)
        if not isinstance(page,list):raise Stop("Unexpected message response")
        if not page:return
        yield page
        before=str(min(int(idfn(m)) for m in page))
        if before in seen:raise Stop("Repeated message cursor")
        seen.add(before)
    raise Stop("Page cap reached; archive is partial (increase --max-pages)")
def archive_discord(a,v):
    h={"Authorization":"Bot "+token("DISCORD_BOT_TOKEN")}
    base="https://discord.com/api/v10"
    c=req(base,"channels/"+a.channel,h)
    if str(c.get("guild_id"))!=a.guild:raise Stop("Discord channel does not belong to the specified server")
    def fetch(before):return req(base,"channels/"+a.channel+"/messages",h,{"limit":100,**({"before":before} if before else {})})
    for page in descending(fetch,lambda x:x["id"],a.max_pages):
        for m in page:
            v.save("Discord",a.guild+"/"+a.channel,m["id"],m.get("content",""),m.get("author",{}).get("id",""),m.get("timestamp",""),m.get("message_reference",{}).get("message_id",""),"https://discord.com/channels/"+a.guild+"/"+a.channel+"/"+m["id"])
def archive_chatwoot(a,v):
    origin=urlsplit(a.base_url)
    if origin.scheme!="https" or origin.username or origin.password or origin.query or origin.fragment or origin.path not in ("","/"):raise Stop("Specify the trusted Chatwoot HTTPS origin only")
    h={"api_access_token":token("CHATWOOT_API_TOKEN")}
    prefix="api/v1/accounts/"+a.account+"/conversations/"+a.conversation
    def fetch(before):
        d=req(a.base_url,prefix+"/messages",h,{"before":before} if before else {})
        return d.get("payload") if isinstance(d,dict) else None
    for page in descending(fetch,lambda x:x["id"],a.max_pages):
        for m in page:
            if m.get("private") and not a.include_private:continue
            v.save("Chatwoot",a.base_url+"/"+a.account+"/"+a.conversation,m["id"],m.get("content",""),(m.get("sender") or {}).get("id",""),utc(m.get("created_at")),a.conversation)
def archive_spynel(a,v):
    # Read a bounded history through Spynel's supported CLI; no send, resume or task mutation.
    p=subprocess.run(["spynel","conversations","show","--json","--tail","1000","--chars","2097152",a.channel,a.conversation],cwd=a.workdir,capture_output=True,text=True,timeout=60)
    if p.returncode:raise Stop("Spynel export failed; no provider output logged")
    obj=json.loads(p.stdout)
    if isinstance(obj,dict):
        entries=next((obj[k] for k in ("entries","history","messages") if isinstance(obj.get(k),list)),None)
    else:entries=None
    if entries is None:raise Stop("Unrecognized Spynel JSON export schema; inspect installed version, do not guess")
    for m in entries:
        body=m.get("text",m.get("content"))
        if not isinstance(body,str):raise Stop("Unexpected Spynel entry content")
        ts=m.get("timestamp",m.get("time",""))
        mid=m.get("id") or hashlib.sha256(json.dumps(m,sort_keys=True).encode()).hexdigest()
        v.save("Spynel",a.channel+"/"+a.conversation,mid,body,m.get("role",""),utc(ts),a.conversation)
    print("Spynel bounded tail only; older messages may require an approved full export.")
def parse_manifest(name):
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 -]{1,30}",name):raise Stop("Invalid app name")
    return {"display_information":{"name":name},"features":{"bot_user":{"display_name":name,"always_online":False}},"oauth_config":{"scopes":{"bot":["channels:read","channels:join","channels:history","app_mentions:read","chat:write"]}},"settings":{"socket_mode_enabled":True,"event_subscriptions":{"bot_events":["app_mention"]},"org_deploy_enabled":False,"token_rotation_enabled":False}}
def main():
    os.umask(0o077)
    p=argparse.ArgumentParser(description=__doc__);s=p.add_subparsers(dest="op",required=True)
    j=s.add_parser("join-slack");j.add_argument("--team",required=True);j.add_argument("--channel",required=True)
    m=s.add_parser("manifest");m.add_argument("name")
    for key in ("slack","discord","chatwoot","spynel"):
        x=s.add_parser(key);x.add_argument("--vault",required=True);x.add_argument("--max-pages",type=int,default=20)
        if key=="slack":x.add_argument("--team",required=True);x.add_argument("--channel",required=True)
        elif key=="discord":x.add_argument("--guild",required=True);x.add_argument("--channel",required=True)
        elif key=="chatwoot":
            x.add_argument("--base-url",required=True);x.add_argument("--account",required=True);x.add_argument("--conversation",required=True);x.add_argument("--include-private",action="store_true")
        else:x.add_argument("--workdir",required=True);x.add_argument("--channel",required=True);x.add_argument("--conversation",required=True)
    a=p.parse_args()
    if a.op=="manifest": print(json.dumps(parse_manifest(a.name),indent=2));return 0
    for n in ("team","channel","guild","account","conversation"):
        val=getattr(a,n,None)
        if val and a.op!="spynel" and not re.fullmatch(r"[A-Za-z0-9]+",val):raise Stop("Invalid provider ID")
    if a.op=="join-slack":join_slack(a.team,a.channel);return 0
    if not 1<=a.max_pages<=1000:raise Stop("Invalid page cap")
    v=Vault(a.vault)
    try:globals()["archive_"+a.op](a,v)
    finally:print("Archive records written/updated:",v.n)
    return 0
if __name__=="__main__":
    try:sys.exit(main())
    except (Stop,KeyError,TypeError,ValueError,OSError,subprocess.TimeoutExpired) as e:
        print("Stopped:",str(e) if isinstance(e,Stop) else "invalid response or local filesystem/CLI error; no provider body logged",file=sys.stderr);sys.exit(1)
