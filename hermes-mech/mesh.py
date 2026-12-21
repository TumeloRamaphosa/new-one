"""Studex model mesh. python mesh.py serves a local planning dashboard.
No outbound requests. Credentials stay in the environment. Python 3.10+.
"""
import json
import os
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer

# Process environment contains references only, never serialize secret values.
routes = {
    "Ollama": ("Private text", "http://127.0.0.1:11434/v1/chat/completions", ["OLLAMA_MODEL"]),
    "Hugging Face": ("Text", "https://router.huggingface.co/v1/chat/completions", ["HF_TOKEN", "HF_MODEL"]),
    "NVIDIA NIM": ("Text prototype", "https://integrate.api.nvidia.com/v1/chat/completions", ["NVIDIA_API_KEY", "NVIDIA_MODEL"]),
    "Freepik / Magnific": ("Storyboard image", "https://api.magnific.com/v1/ai/text-to-image/imagen3", ["MAGNIFIC_API_KEY"]),
    "Higgsfield": ("Motion transfer", "https://api.higgsfield.ai/higgsfield/genjutsu/motion-transfer/v1.0", ["HIGGSFIELD_KEY_ID", "HIGGSFIELD_KEY_SECRET"]),
}
def inventory():
    return [{"provider": name, "job": job, "url": url,
             "missing": [key for key in keys if not os.environ.get(key)]}
            for name, (job, url, keys) in routes.items()]

def plan(provider, prompt, private=True, image="", video=""):
    if private and provider != "Ollama":
        raise ValueError("Private prompts stay on the local route")
    if not prompt.strip():
        raise ValueError("Enter a brief")
    job, url, keys = routes[provider]
    body = {"prompt": prompt}
    if provider == "Higgsfield":
        body.update(image_url=image or "[source image required]", video_url=video or "[motion reference required]")
    elif provider == "Freepik / Magnific":
        body.update(num_images=1)
    else:
        model = keys[-1]
        body = {"model": os.getenv(model) or "[" + model + "]",
                "messages": [{"role": "user", "content": prompt}]}
    return {"state":"Draft only", "endpoint":url, "body":body}

def page():
    html = Path(__file__).with_name("index.html").read_text(encoding="utf8")
    return html.replace("<main>", """<main><details style="margin-bottom:24px">
<summary style="cursor:pointer;color:#ffc454">Model mesh · GitHub source · 5 draft routes</summary>
<p>Local configuration only. No balances, availability or API connections verified here. Cloud calls may cost money.</p>
<div id="routes" class="list"></div>
<form id="brief"><label>Route<select name="provider"></select></label>
<label>Brief<textarea name="prompt" required></textarea></label>
<label><input name="private" type="checkbox" checked style="display:inline;width:auto"> Keep on this machine only</label>
<button>Preview request locally</button></form>
<pre id="result" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details>
<script>
for (const entry of INVENTORY) {
 const row=document.createElement('div');row.className='item';
 row.textContent=[entry.provider,entry.job,entry.missing.length?'Missing '+entry.missing.join(', '):'Configured · untested'].join(' · ');
 row.style.display='block';document.querySelector('#routes').append(row);
 document.querySelector('#brief select').add(new Option(entry.provider,entry.provider));
}
document.querySelector('#brief').onsubmit=async event=>{
 event.preventDefault();
 const response=await fetch('/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(event.target)))});
 document.querySelector('#result').textContent=await response.text();
};
</script>""".replace("INVENTORY", json.dumps(inventory()))).encode()

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def reply(self, data, mime="text/plain"):
        self.send_response(200)
        self.send_header("Content-Type", mime+"; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.path not in ("/","/robusca.html") or self.headers.get("Host") != "127.0.0.1:8765":
            return self.send_error(404)
        self.reply(page() if self.path == "/" else Path(__file__).with_name("robusca.html").read_bytes(),"text/html")
    def do_POST(self):
        if (self.path != "/preview" or self.headers.get("Origin") != "http://127.0.0.1:8765"
            or self.headers.get("Host") != "127.0.0.1:8765" or self.headers.get("Content-Type") != "application/json"):
            return self.send_error(403)
        try:
            size=int(self.headers["Content-Length"])
            if not 0 < size <= 20000:
                return self.send_error(413)
            d=json.loads(self.rfile.read(size))
            self.reply(json.dumps(plan(d["provider"],d["prompt"],"private" in d), indent=2).encode())
        except (ValueError, KeyError, TypeError, AttributeError):
            self.reply(b"Check your brief. Private prompts require Ollama.")

if __name__ == "__main__":
    print("Open http://127.0.0.1:8765/")
    HTTPServer(("127.0.0.1",8765),Handler).serve_forever()
