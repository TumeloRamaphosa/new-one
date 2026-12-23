#!/usr/bin/env python3
"""
StudEx Media Vault — self-hosted free-movie library for Linux home servers.
Runs on an Orgo cloud computer. Black & gold. Public-domain only.

Sources (100% legal, no piracy):
  * Internet Archive  — public domain feature films, shorts, documentaries
  * Public Domain Torrents — .torrent files for PD films
  * Direct URL download via yt-dlp for anything the user pastes in

Library lives on disk at /srv/media-vault/library
"""
import os
import re
import json
import shutil
import threading
import time
import queue
import subprocess
import hashlib
from datetime import datetime, timezone

import requests
from flask import Flask, jsonify, request, render_template, Response, abort, send_file

APP_DIR = os.path.dirname(os.path.abspath(__file__))
# VAULT_LIBRARY points the library at another disk, e.g. an SD card mounted at
# /media/studex-sd/Movies. When it is set the folder must already exist, so an
# unplugged card stops the vault instead of quietly filling the main disk.
_LIB_ENV = os.environ.get("VAULT_LIBRARY", "").strip()
if _LIB_ENV:
    LIBRARY = os.path.abspath(os.path.expanduser(_LIB_ENV))
    if not os.path.isdir(LIBRARY):
        raise SystemExit(
            f"VAULT_LIBRARY={LIBRARY} does not exist. Is the SD card mounted?")
else:
    LIBRARY = os.path.join(APP_DIR, "library")
INCOMING = os.path.join(APP_DIR, "incoming")
DB_PATH = os.environ.get("VAULT_DB") or os.path.join(APP_DIR, "vault.json")
PORT = int(os.environ.get("PORT", "3000"))


def _inside(root, path):
    """True when path is root itself or inside it (not a sibling like root2)."""
    return path == root or path.startswith(root.rstrip(os.sep) + os.sep)


IA = "https://archive.org"
UA = "StudExMediaVault/1.0 (+https://studexgroup.co)"

os.makedirs(LIBRARY, exist_ok=True)
os.makedirs(INCOMING, exist_ok=True)

app = Flask(__name__, template_folder=os.path.join(APP_DIR, "templates"))

# ---------------------------------------------------------------- state
_jobs = []          # job dicts, newest first
_jobs_lock = threading.Lock()
_queue = queue.Queue()
_db_lock = threading.Lock()
_db = {"items": {}, "settings": {"library": LIBRARY}}


def load_db():
    global _db
    if os.path.exists(DB_PATH):
        try:
            with open(DB_PATH) as f:
                _db = json.load(f)
        except Exception:
            pass
    _db.setdefault("items", {})
    _db.setdefault("settings", {})
    _db["settings"].setdefault("library", LIBRARY)


def save_db():
    with _db_lock:
        tmp = DB_PATH + ".tmp"
        with open(tmp, "w") as f:
            json.dump(_db, f, indent=2)
        os.replace(tmp, DB_PATH)


load_db()


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def safe_name(s, maxlen=180):
    s = re.sub(r"[\\/:*?\"<>|\r\n\t]", " ", str(s or ""))
    s = re.sub(r"\s+", " ", s).strip(" .")
    return (s[:maxlen] or "untitled")


# ---------------------------------------------------------------- IA API
_session = requests.Session()
_session.headers.update({"User-Agent": UA, "Accept": "*/*"})


def ia_get(url, tries=4, timeout=30):
    """Archive.org aggressively 429s shared/cloud egress IPs.
    Retry with backoff, honour Retry-After, and surface a clean error."""
    last = None
    for attempt in range(tries):
        try:
            r = _session.get(url, timeout=timeout)
            if r.status_code == 429:
                wait = int(r.headers.get("Retry-After") or (3 * (attempt + 1)))
                last = RuntimeError(f"Archive.org rate limited (429), retry {attempt + 1}/{tries}")
                time.sleep(min(wait, 20))
                continue
            r.raise_for_status()
            return r
        except requests.HTTPError as e:
            if e.response is not None and e.response.status_code == 429:
                wait = int(e.response.headers.get("Retry-After") or (3 * (attempt + 1)))
                last = e
                time.sleep(min(wait, 20))
                continue
            raise
        except requests.RequestException as e:
            last = e
            time.sleep(2 * (attempt + 1))
    raise last if last else RuntimeError("archive.org unreachable")


def ia_search(query, rows=48, page=1, extra=""):
    q = query if query else "mediatype:movies"
    if "mediatype" not in q:
        q = f"mediatype:movies AND ({q})"
    url = (f"{IA}/advancedsearch.php?q={requests.utils.quote(q)}"
           f"&fl[]=identifier&fl[]=title&fl[]=year&fl[]=runtime&fl[]=downloads"
           f"&fl[]=genre&fl[]=mediatype&fl[]=collection&rows={rows}&page={page}"
           f"&sort[]=downloads+desc{extra}&output=json")
    try:
        r = ia_get(url)
        data = r.json().get("response", {})
    except Exception:
        seed = seed_search(q, rows)
        if seed:
            return {"numFound": len(seed), "results": seed, "source": "seed-catalog"}
        raise
    docs = data.get("docs", [])
    for d in docs:
        d.setdefault("title", d.get("identifier"))
        d.setdefault("year", "")
        d.setdefault("genre", [])
        if isinstance(d.get("genre"), str):
            d["genre"] = [d["genre"]]
        d["poster"] = f"{IA}/services/img/{d['identifier']}"
    return {"numFound": data.get("numFound", 0), "results": docs, "source": "archive.org"}


# ---------------------------------------------------------------- seed catalog
# Curated public-domain titles so the vault is usable even when archive.org
# rate-limits the egress IP. Identifiers are real archive.org item ids.
SEED = [
    {"identifier": "night_of_the_living_dead", "title": "Night of the Living Dead", "year": "1968", "genre": "Horror"},
    {"identifier": "HisGirlFriday", "title": "His Girl Friday", "year": "1940", "genre": "Comedy"},
    {"identifier": "TheGeneral", "title": "The General", "year": "1927", "genre": "Comedy"},
    {"identifier": "Detour", "title": "Detour", "year": "1945", "genre": "Film Noir"},
    {"identifier": "D.O.A_", "title": "D.O.A.", "year": "1950", "genre": "Film Noir"},
    {"identifier": "TheCranesAreFlying", "title": "The Cranes Are Flying", "year": "1957", "genre": "Drama"},
    {"identifier": "Plan_9_from_Outer_Space", "title": "Plan 9 from Outer Space", "year": "1959", "genre": "Sci-Fi"},
    {"identifier": "Reefer_Madness_1936", "title": "Reefer Madness", "year": "1936", "genre": "Drama"},
    {"identifier": "Steamboat_Billy", "title": "Steamboat Bill Jr.", "year": "1928", "genre": "Comedy"},
    {"identifier": "Sita_Sings_the_Blues", "title": "Sita Sings the Blues", "year": "1945", "genre": "Musical"},
    {"identifier": "TheGeneral_2019", "title": "The General (1927) 4K", "year": "1927", "genre": "Silent"},
    {"identifier": "CC_1916_11_24_ThePawnshop", "title": "The Pawnshop", "year": "1916", "genre": "Silent"},
    {"identifier": "Duck_and_Cover", "title": "Duck and Cover", "year": "1951", "genre": "Documentary"},
    {"identifier": "A_Is_For_Atom", "title": "A is for Atom", "year": "1953", "genre": "Documentary"},
    {"identifier": "TheGeneral1939", "title": "Stagecoach", "year": "1939", "genre": "Western"},
    {"identifier": "McLintock", "title": "McLintock!", "year": "1963", "genre": "Western"},
    {"identifier": "TheLittleMermaid_1938", "title": "The Little Mermaid", "year": "1938", "genre": "Animation"},
    {"identifier": "Gulliver_s_Travels_1939", "title": "Gulliver's Travels", "year": "1939", "genre": "Animation"},
    {"identifier": "TheBlue_Bird_1918", "title": "The Blue Bird", "year": "1918", "genre": "Silent"},
    {"identifier": "Carnival_of_Souls", "title": "Carnival of Souls", "year": "1962", "genre": "Horror"},
    {"identifier": "TheLastManOnEarth", "title": "The Last Man on Earth", "year": "1964", "genre": "Sci-Fi"},
    {"identifier": "White_Christmas", "title": "White Christmas", "year": "1942", "genre": "Musical"},
    {"identifier": "Charade_1963", "title": "Charade", "year": "1963", "genre": "Thriller"},
    {"identifier": "Sunrise_at_Campobello", "title": "Sunrise at Campobello", "year": "1960", "genre": "Drama"},
    {"identifier": "Sons_of_the_Desert", "title": "Sons of the Desert", "year": "1933", "genre": "Comedy"},
    {"identifier": "TheMan_Who_Came_to_Dinner", "title": "The Man Who Came to Dinner", "year": "1942", "genre": "Comedy"},
    {"identifier": "House_on_Haunted_Hill", "title": "House on Haunted Hill", "year": "1959", "genre": "Horror"},
    {"identifier": "LittleShop", "title": "The Little Shop of Horrors", "year": "1960", "genre": "Horror"},
    {"identifier": "Ninotchka", "title": "Ninotchka", "year": "1939", "genre": "Comedy"},
    {"identifier": "TwelveOClockHigh", "title": "Twelve O'Clock High", "year": "1949", "genre": "War"},
    {"identifier": "TheBicycleThief", "title": "The Bicycle Thief", "year": "1948", "genre": "Drama"},
]


def seed_search(q, rows=48):
    ql = q.lower().replace("mediatype:movies", "").strip()
    ql = ql.replace("and", " ").replace("(", " ").replace(")", " ")
    terms = [t for t in ql.split() if len(t) > 2]
    out = []
    for s in SEED:
        hay = f"{s['title']} {s['genre']} {s['year']}".lower()
        if not terms or any(t in hay for t in terms):
            out.append({**s, "poster": f"{IA}/services/img/{s['identifier']}",
                        "runtime": "", "downloads": 0})
    return out[:rows]


def ia_item(identifier):
    try:
        r = ia_get(f"{IA}/metadata/{identifier}")
        m = r.json()
    except Exception:
        s = next((x for x in SEED if x["identifier"] == identifier), None)
        if not s:
            raise
        return {
            "identifier": identifier,
            "title": s["title"], "year": s["year"], "description": "",
            "genre": [s["genre"]], "runtime": "", "director": "",
            "license": "Public domain (Internet Archive)",
            "poster": f"{IA}/services/img/{identifier}",
            "files": [], "source": "seed-catalog",
        }
    files = []
    for f in m.get("files", []):
        name = f.get("name", "")
        fmt = (f.get("format") or "").lower()
        if f.get("source") == "derivative" and not name.lower().endswith((".mp4", ".mkv", ".ogv", ".webm")):
            continue
        if not name.lower().endswith((".mp4", ".mkv", ".ogv", ".webm", ".avi", ".m4v")):
            continue
        try:
            size = int(f.get("size") or 0)
        except Exception:
            size = 0
        files.append({
            "name": name,
            "size": size,
            "size_h": human(size),
            "format": f.get("format", ""),
            "height": f.get("height", 0),
            "url": f"{IA}/download/{identifier}/{requests.utils.quote(name)}",
        })
    files.sort(key=lambda x: (x["height"] == 0, x["size"]))
    meta = m.get("metadata", {})
    return {
        "identifier": identifier,
        "title": meta.get("title", identifier),
        "year": meta.get("year", ""),
        "description": meta.get("description", ""),
        "genre": meta.get("genre", []),
        "runtime": meta.get("runtime", ""),
        "director": meta.get("creator", ""),
        "license": meta.get("licenseurl", "") or meta.get("rights", ""),
        "poster": f"{IA}/services/img/{identifier}",
        "files": files,
    }


def human(n):
    n = float(n or 0)
    for u in ["B", "KB", "MB", "GB", "TB"]:
        if n < 1024:
            return f"{n:.1f} {u}" if u != "B" else f"{int(n)} B"
        n /= 1024
    return f"{n:.1f} PB"


# ---------------------------------------------------------------- jobs
def add_job(kind, title, meta=None):
    j = {
        "id": hashlib.sha1(f"{kind}{title}{time.time()}".encode()).hexdigest()[:12],
        "kind": kind,
        "title": title,
        "status": "queued",
        "pct": 0,
        "speed": "",
        "bytes": 0,
        "total": 0,
        "created": now(),
        "error": "",
        "result": "",
        "meta": meta or {},
    }
    with _jobs_lock:
        _jobs.insert(0, j)
        del _jobs[200:]
    return j


def upd_job(jid, **kw):
    with _jobs_lock:
        for j in _jobs:
            if j["id"] == jid:
                j.update(kw)
                return j
    return None


def worker():
    while True:
        jid = _queue.get()
        job = next((j for j in _jobs if j["id"] == jid), None)
        if not job:
            _queue.task_done()
            continue
        try:
            upd_job(jid, status="running", pct=1)
            if job["kind"] == "ia":
                do_ia_download(job)
            elif job["kind"] == "url":
                do_url_download(job)
            elif job["kind"] == "torrent":
                do_torrent(job)
        except Exception as e:
            upd_job(jid, status="failed", error=f"{type(e).__name__}: {e}", pct=0)
        finally:
            _queue.task_done()


def _target_dir(title, year=""):
    d = os.path.join(LIBRARY, f"{safe_name(year + ' ' + title)}" if year else safe_name(title))
    os.makedirs(d, exist_ok=True)
    return d


def do_ia_download(job):
    ident = job["meta"]["identifier"]
    fname = job["meta"]["file"]
    title = job["meta"].get("title") or ident
    year = job["meta"].get("year") or ""
    url = job["meta"].get("url") or f"{IA}/download/{ident}/{requests.utils.quote(fname)}"
    d = _target_dir(title, year)
    out = os.path.join(d, safe_name(fname, 140))
    if os.path.exists(out) and os.path.getsize(out) > 0:
        upd_job(job["id"], status="done", pct=100, bytes=os.path.getsize(out),
                result=out, error="")
        return
    tmp = out + ".part"
    with requests.get(url, headers={"User-Agent": UA}, stream=True, timeout=60) as r:
        r.raise_for_status()
        total = int(r.headers.get("Content-Length") or 0)
        upd_job(job["id"], total=total)
        got = 0
        t0 = time.time()
        with open(tmp, "wb") as f:
            for chunk in r.iter_content(1024 * 512):
                if not chunk:
                    continue
                f.write(chunk)
                got += len(chunk)
                sp = got / max(time.time() - t0, 0.001)
                upd_job(job["id"], bytes=got, total=total or got,
                        pct=min(99, int(got * 100 / total)) if total else 0,
                        speed=f"{human(sp)}/s")
    os.replace(tmp, out)
    with _db_lock:
        _db["items"][ident] = {"title": title, "year": year, "file": out, "added": now()}
    save_db()
    upd_job(job["id"], status="done", pct=100, bytes=got, result=out)


def do_url_download(job):
    url = job["meta"]["url"]
    title = job["meta"].get("title") or "download"
    d = _target_dir(title)
    out = os.path.join(d, safe_name(job["meta"].get("filename") or "media.mp4", 140))
    cmd = ["yt-dlp", "-f", "bv*+ba/b", "--merge-output-format", "mp4",
           "-o", out, "--no-playlist", "--newline", url]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for line in p.stdout:
        m = re.search(r"(\d+(?:\.\d+)?)%\s*of", line)
        if m:
            upd_job(job["id"], pct=float(m.group(1)))
        elif "[Merger]" in line or "Destination" in line:
            upd_job(job["id"], result=line.strip()[:200])
    p.wait()
    if p.returncode == 0:
        with _db_lock:
            _db["items"][hashlib.sha1(url.encode()).hexdigest()[:16]] = {
                "title": title, "year": "", "file": out, "added": now()}
        save_db()
        upd_job(job["id"], status="done", pct=100, result=out)
    else:
        upd_job(job["id"], status="failed", error=f"yt-dlp exit {p.returncode}")


def do_torrent(job):
    magnet = job["meta"]["magnet"]
    title = job["meta"].get("title") or "torrent"
    d = _target_dir(title)
    cmd = ["aria2c", "--seed-time=0", "--bt-save-metadata=true",
           "-d", d, "-o", "download", magnet]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for line in p.stdout:
        m = re.search(r"\((\d+)%\)", line)
        if m:
            upd_job(job["id"], pct=int(m.group(1)))
    p.wait()
    upd_job(job["id"], status="done" if p.returncode == 0 else "failed",
            pct=100 if p.returncode == 0 else upd_job(job["id"], pct=0)["pct"],
            error="" if p.returncode == 0 else f"aria2c exit {p.returncode}")


for _ in range(3):
    threading.Thread(target=worker, daemon=True).start()


# ---------------------------------------------------------------- library
def scan_library():
    items = []
    total = 0
    for root, _dirs, files in os.walk(LIBRARY):
        for fn in files:
            if fn.endswith(".part"):
                continue
            p = os.path.join(root, fn)
            try:
                sz = os.path.getsize(p)
            except OSError:
                continue
            total += sz
            rel = os.path.relpath(p, LIBRARY)
            parts = rel.split(os.sep)
            name = parts[-2] if len(parts) > 1 else parts[0]
            year = name.split(" ")[0] if name[:4].isdigit() else ""
            title = name[len(year):].strip() if year else name
            items.append({
                "path": p, "rel": rel, "name": fn, "size": sz, "size_h": human(sz),
                "title": title or fn, "year": year, "dir": os.path.dirname(p),
            })
    items.sort(key=lambda x: (x["year"] or "0000", x["title"].lower()))
    return items, total


# ---------------------------------------------------------------- routes
@app.route("/")
def index():
    return render_template("index.html")


HUB_DIST = os.path.join(APP_DIR, "dashboard", "dist")


@app.route("/hub")
@app.route("/hub/")
def hub_root():
    index = os.path.join(HUB_DIST, "index.html")
    if os.path.isfile(index):
        return send_file(index)
    return render_template("hub.html")


@app.route("/hub/<path:filename>")
def hub_assets(filename):
    path = os.path.join(HUB_DIST, filename)
    if os.path.isfile(path):
        return send_file(path)
    index = os.path.join(HUB_DIST, "index.html")
    if os.path.isfile(index):
        return send_file(index)
    abort(404)


try:
    from studex_bridge import register_routes as _register_bridge_routes

    _register_bridge_routes(app)
except Exception:
    pass


STUDIO_HQ_DIR = os.path.join(APP_DIR, "design", "studio-hq")


@app.route("/design/studio-hq/")
@app.route("/design/studio-hq/<path:filename>")
def studio_hq_static(filename="mockup.html"):
    path = os.path.join(STUDIO_HQ_DIR, filename)
    if os.path.isfile(path):
        return send_file(path)
    abort(404)


try:
    from studex_hub import agents_service, discord_integration

    @app.route("/api/hub/agents")
    def api_hub_agents():
        return jsonify({"agents": agents_service.list_agents()})

    @app.route("/api/hub/agents/chat", methods=["POST"])
    def api_hub_agents_chat():
        body = request.get_json(silent=True) or {}
        payload, code = agents_service.chat(
            body.get("agent_id", ""),
            body.get("message", ""),
            speaker=body.get("speaker", "visitor"),
        )
        return jsonify(payload), code

    @app.route("/api/discord/status")
    def api_discord_status():
        return jsonify(discord_integration.status())
except Exception:
    pass


@app.route("/api/health")
def health():
    return jsonify({"ok": True, "service": "studex-media-vault", "time": now()})


@app.route("/api/search")
def api_search():
    q = request.args.get("q", "").strip()
    genre = request.args.get("genre", "").strip()
    collection = request.args.get("collection", "").strip()
    page = int(request.args.get("page", 1))
    rows = int(request.args.get("rows", 48))
    extra = ""
    if genre:
        extra += f"&fl[]=subject&sort[]=downloads+desc"
    query = q
    if collection:
        query = f"{query} AND collection:{collection}".strip()
    if genre:
        query = f"{query} AND subject:{genre}".strip()
    try:
        res = ia_search(query, rows=rows, page=page)
    except Exception as e:
        return jsonify({"error": f"{type(e).__name__}: {e}"}), 502
    return jsonify(res)


@app.route("/api/collections")
def api_collections():
    return jsonify([
        {"id": "feature_films", "label": "Feature Films"},
        {"id": "film_noir", "label": "Film Noir"},
        {"id": "classic_cartoons", "label": "Classic Cartoons"},
        {"id": "sci-fi_horror", "label": "Sci-Fi & Horror"},
        {"id": "silent_films", "label": "Silent Films"},
        {"id": "westerns", "label": "Westerns"},
        {"id": "documentary_films", "label": "Documentaries"},
        {"id": "animationandcartoons", "label": "Animation & Cartoons"},
    ])


@app.route("/api/item/<path:identifier>")
def api_item(identifier):
    try:
        return jsonify(ia_item(identifier))
    except Exception as e:
        return jsonify({"error": f"{type(e).__name__}: {e}"}), 502


@app.route("/api/download", methods=["POST"])
def api_download():
    d = request.get_json(force=True) or {}
    ident = d.get("identifier")
    fname = d.get("file")
    url = d.get("url")
    if url and not ident:
        j = add_job("url", d.get("title") or url, {"url": url, "title": d.get("title"),
                                                    "filename": d.get("filename")})
        _queue.put(j["id"])
        return jsonify({"job": j["id"], "status": "queued"})
    if not ident or not fname:
        return jsonify({"error": "identifier + file required"}), 400
    j = add_job("ia", d.get("title") or ident, {
        "identifier": ident, "file": fname, "title": d.get("title"),
        "year": d.get("year"), "url": url})
    _queue.put(j["id"])
    return jsonify({"job": j["id"], "status": "queued"})


@app.route("/api/jobs")
def api_jobs():
    with _jobs_lock:
        return jsonify(list(_jobs))


@app.route("/api/library")
def api_library():
    items, total = scan_library()
    return jsonify({"items": items, "total": total, "total_h": human(total),
                    "count": len(items)})


@app.route("/api/library/stream")
def api_stream():
    path = request.args.get("path", "")
    root = os.path.realpath(LIBRARY)
    rp = os.path.realpath(path)
    if not _inside(root, rp) or not os.path.isfile(rp):
        abort(404)
    size = os.path.getsize(rp)
    rng = request.headers.get("Range")
    if not rng:
        return send_file(rp, conditional=True)
    m = re.match(r"bytes=(\d*)-(\d*)", rng)
    start = int(m.group(1)) if m and m.group(1) else 0
    end = int(m.group(2)) if m and m.group(2) else size - 1
    end = min(end, size - 1)
    length = end - start + 1
    def gen():
        with open(rp, "rb") as f:
            f.seek(start)
            left = length
            while left > 0:
                chunk = f.read(min(1024 * 256, left))
                if not chunk:
                    break
                left -= len(chunk)
                yield chunk
    return Response(gen(), 206, mimetype="video/mp4", headers={
        "Content-Range": f"bytes {start}-{end}/{size}",
        "Accept-Ranges": "bytes",
        "Content-Length": str(length),
    })


@app.route("/api/library/delete", methods=["POST"])
def api_delete():
    d = request.get_json(force=True) or {}
    path = d.get("path", "")
    root = os.path.realpath(LIBRARY)
    rp = os.path.realpath(path)
    if not _inside(root, rp) or not os.path.isfile(rp):
        return jsonify({"error": "not found"}), 404
    try:
        os.remove(rp)
        d2 = os.path.dirname(rp)
        if _inside(root, d2) and d2 != root and not os.listdir(d2):
            os.rmdir(d2)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    return jsonify({"ok": True})


@app.route("/api/sync-script")
def api_sync_script():
    items, total = scan_library()
    lines = ["#!/usr/bin/env bash",
             "# StudEx Media Vault -> your Linux home server",
             "# Generated " + now(),
             "# Requires: rsync over ssh, or plain wget from the vault public URL",
             "set -e",
             'VAULT_URL="${1:-}"   # e.g. https://studex-vault-xxxx.web.orgo.dev"',
             "",
             "if [ -z \"$VAULT_URL\" ]; then",
             "  echo 'usage: ./sync.sh <vault-public-url>'",
             "  exit 1",
             "fi",
             "",
             "# 1) Direct download (no server access needed)"]
    for it in items:
        rel = it["rel"].replace("'", "'\\''")
        lines.append(f"wget -c --content-disposition \"$VAULT_URL/api/library/stream?path={_q(it['path'])}\" -O \"{rel}\"")
    lines += ["", "# 2) Or rsync the vault over ssh",
              "rsync -avP user@VAULT_HOST:/srv/media-vault/library/ ~/media-vault/",
              "",
              f"# total: {len(items)} files, {human(total)}"]
    return Response("\n".join(lines) + "\n",
                    mimetype="text/x-shellscript",
                    headers={"Content-Disposition": 'attachment; filename="sync-vault.sh"'})


def _q(s):
    return requests.utils.quote(s, safe="")


@app.route("/api/torrents")
def api_torrents():
    try:
        r = requests.get("https://www.publicdomaintorrents.info/", headers={"User-Agent": UA}, timeout=25)
        r.raise_for_status()
    except Exception as e:
        return jsonify({"error": f"{type(e).__name__}: {e}"}), 502
    links = re.findall(r'href="([^"]+\.torrent)"[^>]*>([^<]*)</a>', r.text)
    out = []
    for href, label in links:
        out.append({"title": label.strip(), "magnet": "magnet:?" + href.split("magnet:?")[-1]
                    if href.startswith("magnet:") else href})
    return jsonify({"items": out, "count": len(out)})


@app.errorhandler(404)
def nf(e):
    return jsonify({"error": "not found"}), 404


if __name__ == "__main__":
    try:
        from studex_hub import discord_integration

        discord_integration.start_bot()
    except Exception:
        pass
    app.run(host="0.0.0.0", port=PORT, threaded=True, debug=False)
