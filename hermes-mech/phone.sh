#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
case "${1:-check}" in
check)
  command -v ssh >/dev/null || { echo 'OpenSSH missing in Termux'; exit 1; }
  ssh -o ConnectTimeout=8 -o StrictHostKeyChecking=yes -o BatchMode=yes -o ForwardAgent=no -o ClearAllForwardings=yes factory-user@section-9.tailf7273b.ts.net 'export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:$PATH"; hostname; for cmd in t3 hermes; do command -v "$cmd" || echo "$cmd missing from SSH PATH"; done'
  ;;
dashboard)
  exec python -c 'from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
page=Path("index.html").read_bytes()
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path not in ("/","/robusca.html"): return self.send_error(404)
  self.send_response(200)
  self.send_header("Content-Type","text/html; charset=utf-8")
  self.send_header("Content-Length",str(len(page)))
  self.end_headers()
  self.wfile.write(page if self.path == "/" else Path("robusca.html").read_bytes())
print("Open http://127.0.0.1:8765/ on this phone",flush=True)
HTTPServer(("127.0.0.1",8765),Handler).serve_forever()'
  ;;
*) echo 'Use check or dashboard'; exit 2;;
esac
