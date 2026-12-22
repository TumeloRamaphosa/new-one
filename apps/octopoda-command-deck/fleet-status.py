#!/usr/bin/env python3
"""Read-only, loopback-only integration evidence server for Octopoda.

Private configuration lives outside the checkout. No commands, credentials,
raw provider bodies, task contents, or machine addresses reach the browser.
"""
import concurrent.futures
import datetime
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SERVICES = {
    "model_bridge": "Model bridge / DeepSeek",
    "paperclip": "Paperclip",
    "starnet": "StarNet",
    "orca": "Orca fleet",
    "herdr": "Herdr fleet",
    "openrig": "Open Rig fleet",
    "ryoku": "Ryoku / Hermes",
    "mesh": "Device health gateway",
}
ASSETS = {
    "/": "index.html", "/index.html": "index.html",
    "/app.js": "app.js", "/config.js": "config.js",
    "/fleet.js": "fleet.js", "/fleet.css": "fleet.css",
    "/fleet-live.js": "fleet-live.js", "/manifest.webmanifest": "manifest.webmanifest",
    "/octopoda-icon.svg": "octopoda-icon.svg", "/health-report.py": "health-report.py",
}
MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css",
        ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json",
        ".py": "text/plain"}
LOOPBACK = {"127.0.0.1", "localhost", "::1"}
MAX_BODY = 128 * 1024


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def private_url(url):
    try:
        p = urllib.parse.urlsplit(url)
    except ValueError:
        return False
    # Never follow a redirect, embed a credential, send arbitrary query strings,
    # use public hosts, or disable TLS validation. Host addresses stay local.
    if (p.username or p.password or p.query or p.fragment or not p.hostname
            or not p.path.startswith("/") or any(c in url for c in "\r\n\t\\")):
        return False
    try:
        p.port
    except ValueError:
        return False
    host = p.hostname.lower()
    return (p.scheme in {"http", "https"} and host in LOOPBACK
            or p.scheme == "https" and host.endswith(".ts.net")
            and bool(re.fullmatch(r"[a-z0-9.-]+\.ts\.net", host)))


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def probe(service_id, config, timeout=3):
    result = {"id": service_id, "label": SERVICES[service_id],
              "observedAt": now(), "state": "unconfigured", "detail": "No private URL configured"}
    url = config.get("url", "")
    if not url:
        return result
    mode = config.get("mode", "http")
    if not isinstance(url, str) or not private_url(url) or mode not in {"http", "models"}:
        return dict(result, state="invalid_config", detail="Only loopback HTTP(S) or private tailnet HTTPS URLs are permitted")
    token_name = config.get("token_env")
    headers = {"Accept": "application/json", "User-Agent": "OctopodaFleetStatus/1.0"}
    if token_name:
        if not isinstance(token_name, str) or not re.fullmatch(r"[A-Z_][A-Z0-9_]*", token_name):
            return dict(result, state="invalid_config", detail="Invalid token environment variable")
        token = os.environ.get(token_name)
        if not token:
            return dict(result, state="unconfigured", detail="Scoped credential absent on gateway")
        headers["Authorization"] = "Bearer " + token
    if mode == "models" and not isinstance(config.get("expected_model"), str):
        return dict(result, state="invalid_config", detail="Missing expected model alias")
    start = time.monotonic()
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    try:
        with opener.open(urllib.request.Request(url, headers=headers, method="GET"), timeout=timeout) as response:
            if not 200 <= response.status < 300:
                return dict(result, state="unreachable", detail="Non-success response")
            if mode == "models":
                body = response.read(MAX_BODY + 1)
                if len(body) > MAX_BODY:
                    return dict(result, state="unverified", detail="Model list exceeded limit")
                data = json.loads(body)
                if not isinstance(data, dict) or not isinstance(data.get("data"), list):
                    return dict(result, state="unverified", detail="Unexpected model-list response")
                ids = {x.get("id") for x in data["data"] if isinstance(x, dict) and isinstance(x.get("id"), str)}
                if config["expected_model"] not in ids:
                    return dict(result, state="unverified", detail="Expected model alias not advertised")
                detail = "Expected model alias advertised; inference not tested"
            else:
                detail = "HTTP success; runtime/agent activity not verified"
            return dict(result, state="responding", detail=detail,
                        observedAt=now(), latencyMs=round((time.monotonic() - start) * 1000))
    except urllib.error.HTTPError as e:
        state = "auth_required" if e.code in {401, 403} else "unreachable"
        return dict(result, state=state, detail="HTTP " + str(e.code))
    except (OSError, ValueError, TypeError, urllib.error.URLError):
        return dict(result, state="unreachable", detail="Probe failed or response was invalid")


def load_config(path):
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) - SERVICES.keys():
        raise ValueError("Use the example's service IDs only")
    if any(not isinstance(v, dict) for v in data.values()):
        raise ValueError("Service configuration must be an object")
    return data


def snapshot(config):
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(SERVICES)) as pool:
        rows = list(pool.map(lambda key: probe(key, config.get(key, {})), SERVICES))
    return {"schema": 1, "observedAt": now(), "services": rows,
            "scope": "read-only endpoint checks; not device or agent activity"}


def handler_for(config, assets, allowed_hosts):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def send(self, code, body, content_type="application/json"):
            self.send_response(code)
            self.send_header("Content-Type", content_type + "; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            raw = self.headers.get("Host", "")
            try:
                host = urllib.parse.urlsplit("//" + raw).hostname
            except ValueError:
                host = None
            if host not in allowed_hosts or self.headers.get("Sec-Fetch-Site") == "cross-site":
                return self.send(403, b'{"error":"denied"}')
            if self.path == "/api/fleet-status":
                return self.send(200, json.dumps(snapshot(config)).encode())
            file = ASSETS.get(self.path)
            if not file:
                return self.send(404, b'{"error":"not found"}')
            target = assets / file
            if not target.is_file():
                return self.send(404, b'{"error":"not found"}')
            return self.send(200, target.read_bytes(), MIME[target.suffix])

        def do_POST(self):
            self.send(405, b'{"error":"read only"}')

    return Handler


def main():
    config_path = Path(os.environ.get("OCTOPODA_FLEET_CONFIG",
                       "~/.config/octopoda/fleet-status.json")).expanduser()
    config = load_config(config_path)
    port = int(os.environ.get("OCTOPODA_FLEET_PORT", "8791"))
    hosts = LOOPBACK | {x.strip().lower() for x in os.environ.get(
        "OCTOPODA_FLEET_ALLOWED_HOSTS", "").split(",") if x.strip().endswith(".ts.net")}
    server = ThreadingHTTPServer(("127.0.0.1", port), handler_for(config, Path(__file__).resolve().parent, hosts))
    print(f"Octopoda integration status: http://127.0.0.1:{port}/", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
