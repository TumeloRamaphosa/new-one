#!/usr/bin/env python3
"""Inline CSS, JS and images into a single standalone index.html."""
from pathlib import Path
import base64, mimetypes

ROOT = Path("/workspace/factory-command")
ASSETS = ROOT / "assets"

ASSET_NAMES = [
    "studex-seal.png",
    "hero-war-room.jpg",
    "pixel-office.jpg",
] + [f"mech-{k}.jpg" for k in ("hq","gm","meat","coffee","arcade","dc","bot","kron","art","abz","uv")] + [
    f"droid-{k}.png" for k in (
        "robusca","llm","gamer","dealeo","nozi","sentinel","adam","hermes",
        "herdr","openclaw","forge","meaty","os","dceng","content","studbot"
    )
]

def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"

asset_map = {}
for name in ASSET_NAMES:
    p = ASSETS / name
    if not p.exists():
        raise SystemExit(f"missing asset {p}")
    asset_map[name] = data_uri(p)
    print(f"  {name:24} {p.stat().st_size:7d} -> {len(asset_map[name]):8d} chars")

assets_js = "window.STUDEX_ASSETS = " + __import__("json").dumps(asset_map) + ";\n"

css = (ROOT / "styles.css").read_text()
scripts = [
    assets_js,
    (ROOT / "data.js").read_text(),
    (ROOT / "vault-graph.js").read_text(),
    (ROOT / "brains-view.js").read_text(),
    (ROOT / "tools-panel.js").read_text(),
    (ROOT / "app.js").read_text(),
]

html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Studex Factory Command</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
{css}
  </style>
</head>
<body>
  <div id="app"></div>
  <script>
{chr(10).join(scripts)}
  </script>
</body>
</html>
"""
out = ROOT / "index.html"
out.write_text(html)
print("index.html", out.stat().st_size, "bytes", len(html), "chars")
if out.stat().st_size > 900_000:
    print("WARNING: approaching Drive 1MB text limit")
