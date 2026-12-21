#!/usr/bin/env python3
"""Minimal MCP stdio adapter. Read-only, no secrets, no case contents."""
import json,sys
from server import feed, cases
TOOLS=[
 {"name":"warehouse_status","description":"Observe available connector snapshot counts and model endpoint status","inputSchema":{"type":"object","properties":{},"additionalProperties":False}},
 {"name":"warehouse_tools","description":"List warehouse tool verification and blockers without credentials","inputSchema":{"type":"object","properties":{},"additionalProperties":False}},
 {"name":"warehouse_sites","description":"List site portfolio titles and known published URLs","inputSchema":{"type":"object","properties":{},"additionalProperties":False}},
 {"name":"warehouse_case_counts","description":"Return aggregate local call-desk case status counts only","inputSchema":{"type":"object","properties":{},"additionalProperties":False}},
]
def handle(req):
    rid=req.get("id"); method=req.get("method"); params=req.get("params") or {}
    if rid is None: return None
    def result(obj): return {"jsonrpc":"2.0","id":rid,"result":obj}
    def error(code,msg): return {"jsonrpc":"2.0","id":rid,"error":{"code":code,"message":msg}}
    if method=="initialize":
        return result({"protocolVersion":"2025-11-25" if params.get("protocolVersion")=="2025-11-25" else "2025-06-18","capabilities":{"tools":{}},"serverInfo":{"name":"studex-warehouse","version":"0.1.0"}})
    if method=="ping": return result({})
    if method=="tools/list": return result({"tools":TOOLS})
    if method=="tools/call":
        name=params.get("name")
        if params.get("arguments") not in ({},None): return error(-32602,"No arguments accepted")
        d=feed()
        if name=="warehouse_status": out={"snapshot_at":d["observed_at"],"verified_connector_count":sum(t.get("status")=="Verified snapshot" for t in d["tools"]),"sites":len(d["sites"]),"device_inventory_count":len(d["devices"]),"models":d["models"],"note":"Inventory and connector snapshots are not live agent telemetry."}
        elif name=="warehouse_tools": out=[{k:t.get(k) for k in ("name","group","status","detail","observed_at")} for t in d["tools"]]
        elif name=="warehouse_sites": out=[{k:t.get(k) for k in ("title","url","status")} for t in d["sites"]]
        elif name=="warehouse_case_counts":
            out={}
            for c in cases(): out[c["state"]]=out.get(c["state"],0)+1
        else: return error(-32602,"Unknown tool")
        return result({"content":[{"type":"text","text":json.dumps(out,ensure_ascii=False)}],"isError":False})
    return error(-32601,"Method not found")
if __name__=="__main__":
    import os
    os.umask(0o077)
    for line in sys.stdin:
        try:
            r=handle(json.loads(line))
            if r is not None: print(json.dumps(r),flush=True)
        except Exception:
            print(json.dumps({"jsonrpc":"2.0","id":None,"error":{"code":-32603,"message":"Warehouse request failed"}}),flush=True)
