#!/usr/bin/env python3
"""Generate downscaled images, pixel droids, and compact vault-graph.js."""
from __future__ import annotations
import json, re, collections, math, hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/workspace/factory-command")
ASSETS = ROOT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

# --- images ---
CARDS = {
    "hq": Path("/workspace/content/business-mechs/v5/robusca-rex-v3-gold.jpg"),
    "gm": Path("/workspace/content/business-mechs/v5/global-markets-card-3x4-v5.jpg"),
    "meat": Path("/workspace/content/business-mechs/v5/meat-card-3x4-v7.jpg"),
    "coffee": Path("/workspace/content/business-mechs/coffee-robonoir-card-3x4-v2.jpg"),
    "arcade": Path("/workspace/content/business-mechs/arcade-card-3x4-v2.jpg"),
    "dc": Path("/workspace/content/business-mechs/datacentre-card-3x4-v2.jpg"),
    "bot": Path("/workspace/content/business-mechs/studbot-card-3x4-v2.jpg"),
    "kron": Path("/workspace/content/business-mechs/kronendal-card-3x4-v2.jpg"),
    "art": Path("/workspace/content/business-mechs/art-engineering-card-3x4-v2.jpg"),
    "abz": Path("/workspace/content/business-mechs/africabiz-card-3x4-v2.jpg"),
    "uv": Path("/workspace/content/business-mechs/uvelka-card-3x4-v2.jpg"),
}

def downscale_jpeg(src: Path, dest: Path, width: int, quality: int = 62):
    im = Image.open(src).convert("RGB")
    h = int(im.height * (width / im.width))
    im = im.resize((width, h), Image.Resampling.LANCZOS)
    im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
    print(f"  {dest.name}: {im.size} {dest.stat().st_size}B")

def downscale_png(src: Path, dest: Path, width: int | None = None):
    im = Image.open(src).convert("RGBA")
    if width and im.width > width:
        h = int(im.height * (width / im.width))
        im = im.resize((width, h), Image.Resampling.LANCZOS)
    im.save(dest, "PNG", optimize=True)
    print(f"  {dest.name}: {im.size} {dest.stat().st_size}B")

print("== cards ==")
for key, src in CARDS.items():
    downscale_jpeg(src, ASSETS / f"mech-{key}.jpg", 240, 60)

print("== ui assets ==")
downscale_png(Path("/workspace/factory-ref/assets/studex-seal.png"), ASSETS / "studex-seal.png", 96)
downscale_png(Path("/workspace/factory-ref/assets/pixel-office.png"), ASSETS / "pixel-office.png", 900)
downscale_png(Path("/workspace/factory-ref/assets/agent-avatar.png"), ASSETS / "agent-avatar.png", 46)
downscale_jpeg(Path("/workspace/factory-ref/assets/hero-war-room.jpg"), ASSETS / "hero-war-room.jpg", 1100, 58)

# --- droids 16x20, palette from sprite brief, red eyes, gold hats ---
# colors as RGB
OB = (5, 5, 5, 255)
CH = (20, 17, 12, 255)
CH2 = (42, 37, 32, 255)
GOLD = (201, 168, 76, 255)
GOLD2 = (138, 111, 46, 255)
CREAM = (232, 221, 186, 255)
RED = (232, 93, 93, 255)
SKINS = [
    (198, 156, 110, 255),
    (141, 96, 64, 255),
    (232, 201, 168, 255),
    (92, 62, 42, 255),
    (168, 124, 84, 255),
    (214, 176, 138, 255),
    (120, 78, 52, 255),
    (186, 140, 96, 255),
]
TRANS = (0, 0, 0, 0)

# bots shown as station droids
DROIDS = [
    ("robusca", "Robusca", "clipboard"),
    ("llm", "LLM ENGINEER", "visor"),
    ("gamer", "Gamer", "headset"),
    ("dealeo", "Dealeo", "case"),
    ("nozi", "Nozi", "cup"),
    ("sentinel", "Sentinel", "antenna"),
    ("adam", "Adam Smasher", "wrench"),
    ("hermes", "Hermes", "hat-tall"),
    ("herdr", "Herdr", "scroll"),
    ("openclaw", "OpenClaw", "claw"),
    ("forge", "Forge", "wrench"),
    ("meaty", "Meaty", "apron"),
    ("os", "Operating System", "chip"),
    ("dceng", "DC Engineer", "pack"),
    ("content", "Content Chief", "cam"),
    ("studbot", "Stud-Bot", "badge"),
]

def draw_droid(kind: str, skin, scale=8):
    px = [[TRANS] * 16 for _ in range(20)]
    def p(x, y, c):
        if 0 <= x < 16 and 0 <= y < 20:
            px[y][x] = c
    def rect(x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                p(xx, yy, c)
    # hard hat
    rect(4, 1, 8, 2, GOLD)
    rect(5, 0, 6, 1, GOLD)
    if kind == "hat-tall":
        rect(6, 0, 4, 1, GOLD)
        p(7, 0, CREAM)
    # head
    rect(5, 3, 6, 5, skin)
    # red eyes
    p(6, 5, RED); p(9, 5, RED)
    p(6, 6, (80, 16, 16, 255)); p(9, 6, (80, 16, 16, 255))
    if kind == "visor":
        rect(5, 5, 6, 2, GOLD2)
        p(6, 5, RED); p(9, 5, RED)
    if kind == "headset":
        rect(3, 4, 2, 2, CH2)
        rect(4, 6, 1, 3, GOLD2)
        p(3, 5, GOLD)
    if kind == "antenna":
        p(11, 0, GOLD); p(11, 1, GOLD2); p(11, 2, CH2)
    # body / overalls
    rect(4, 8, 8, 7, CH)
    rect(5, 8, 6, 1, OB)
    # gold chest stripe
    rect(6, 10, 4, 1, GOLD)
    if kind == "apron":
        rect(5, 11, 6, 4, GOLD2)
        rect(6, 12, 4, 2, CH)
    if kind == "badge":
        p(10, 9, GOLD); p(10, 10, CREAM)
    if kind == "chip":
        rect(7, 11, 2, 2, GOLD)
    if kind == "pack":
        rect(3, 9, 2, 4, CH2)
        rect(11, 9, 2, 4, CH2)
    # arms
    rect(3, 9, 2, 5, skin)
    rect(11, 9, 2, 5, skin)
    if kind == "clipboard":
        rect(12, 10, 3, 4, CREAM)
        p(13, 11, GOLD2); p(13, 12, GOLD2)
    if kind == "case":
        rect(1, 12, 3, 3, GOLD2)
        p(2, 13, GOLD)
    if kind == "cup":
        rect(1, 11, 2, 3, CREAM)
        p(0, 12, CREAM)
        p(1, 11, GOLD)
    if kind == "wrench":
        rect(12, 11, 3, 1, GOLD)
        p(14, 10, GOLD); p(14, 12, GOLD)
    if kind == "scroll":
        rect(12, 10, 3, 5, CREAM)
        p(13, 11, GOLD2)
    if kind == "claw":
        p(14, 12, GOLD); p(15, 13, GOLD); p(14, 14, GOLD)
        p(1, 12, GOLD); p(0, 13, GOLD)
    if kind == "cam":
        rect(12, 8, 3, 2, CH2)
        p(13, 9, RED)
    # legs
    rect(5, 15, 2, 4, CH2)
    rect(9, 15, 2, 4, CH2)
    rect(5, 18, 2, 2, OB)
    rect(9, 18, 2, 2, OB)
    # outline hints
    for y in range(20):
        for x in range(16):
            if px[y][x][3] and ((x == 0 or px[y][x-1][3] == 0) or (x == 15 or px[y][x+1][3] == 0)):
                pass
    # scale
    im = Image.new("RGBA", (16 * scale, 20 * scale), TRANS)
    pix = im.load()
    for y in range(20):
        for x in range(16):
            c = px[y][x]
            if c[3] == 0:
                continue
            for dy in range(scale):
                for dx in range(scale):
                    pix[x * scale + dx, y * scale + dy] = c
    return im

print("== droids ==")
sheet_w, sheet_h = 16 * 8 * 4, 20 * 4 * 4  # will rebuild properly
scale = 4
cols_n = 8
rows_n = math.ceil(len(DROIDS) / cols_n)
sheet = Image.new("RGBA", (16 * scale * cols_n, 20 * scale * rows_n), TRANS)
meta = []
for i, (did, name, kind) in enumerate(DROIDS):
    skin = SKINS[i % len(SKINS)]
    sprite = draw_droid(kind, skin, scale)
    cx, cy = (i % cols_n) * 16 * scale, (i // cols_n) * 20 * scale
    sheet.paste(sprite, (cx, cy), sprite)
    dest = ASSETS / f"droid-{did}.png"
    sprite.save(dest, "PNG", optimize=True)
    meta.append({"id": did, "name": name, "kind": kind, "w": 16 * scale, "h": 20 * scale})
    print(f"  {dest.name} {dest.stat().st_size}B")
sheet_path = ASSETS / "droid-sheet.png"
sheet.save(sheet_path, "PNG", optimize=True)
print(f"  sheet {sheet.size} {sheet_path.stat().st_size}B")
(ASSETS / "droids.json").write_text(json.dumps({"scale": scale, "cols": cols_n, "droids": meta}, indent=2))

# --- compact fenced vault graph ---
print("== vault graph ==")
raw = json.loads((ROOT / "vault-graph.json").read_text())
FENCE = re.compile(r"kyc|compliance|counsel|sanction|client|lead|contact|key|secret|token|password|credential|api|private mesh", re.I)
priv_counts = dict(raw.get("private_folders_counts_only") or {})
FOLDER_COMPANY = [
    (re.compile(r"^Auto-Meat(\s+Command)?$", re.I), "Studex Meat"),
    (re.compile(r"^(Nozi-Corp|Studex Coffee)$", re.I), "RoboNoir Coffee"),
    (re.compile(r"^Global\s*MArkets$", re.I), "Global Markets"),
    (re.compile(r"^(Dark Factory|Factory)$", re.I), "Dark Factory"),
    (re.compile(r"^Rwanda$", re.I), "Rwanda lock-in"),
    (re.compile(r"^Robusca Brain$", re.I), "Robusca"),
    (re.compile(r"^LLM Engineer$", re.I), "LLM ENGINEER"),
    (re.compile(r"^Data Cet", re.I), "Data Centre"),
]

def map_company(folder: str):
    for pat, co in FOLDER_COMPANY:
        if pat.search(folder or ""):
            return co
    return None

def slug(s: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")
    return s or "root"

nodes = raw["nodes"]
links = raw["links"]
id_to_folder = {n["id"]: (n.get("folder") or "(root)") for n in nodes}

private_notes = 0
# all notes already in private_folders_counts_only are absent from nodes
private_notes += sum(priv_counts.values())

public_folders = collections.defaultdict(list)  # folder -> titles kept
fenced_in_public = collections.Counter()
folder_total = collections.Counter()
for n in nodes:
    folder = n.get("folder") or "(root)"
    title = n["id"]
    folder_total[folder] += 1
    if FENCE.search(title or "") or FENCE.search(folder or ""):
        fenced_in_public[folder] += 1
        private_notes += 1
    else:
        public_folders[folder].append(title)

# If a whole folder name matches the fence, every remaining title is already counted
# and public_folders[folder] should be empty.

# folder-level edges (public folders only, plus private bucket)
# Map each note to a cluster id
PRIVATE_ID = "__private__"

def cluster_of(note_id: str) -> str:
    folder = id_to_folder.get(note_id)
    if folder is None:
        return PRIVATE_ID  # unresolved stays hidden
    if FENCE.search(note_id or "") or FENCE.search(folder or ""):
        return PRIVATE_ID
    return slug(folder)

edge_w = collections.Counter()
for L in links:
    a, b = cluster_of(L["source"]), cluster_of(L["target"])
    if a == b:
        continue
    if a > b:
        a, b = b, a
    edge_w[(a, b)] += 1

folders_out = []
for folder, titles in sorted(public_folders.items(), key=lambda kv: (-len(kv[1]), kv[0])):
    if not titles:
        continue
    folders_out.append({
        "id": slug(folder),
        "label": "Vault root" if folder == "(root)" else folder,
        "folder": folder,
        "count": folder_total[folder],
        "publicCount": len(titles),
        "fenced": fenced_in_public[folder],
        "company": map_company(folder),
        "locked": False,
    })

folders_out.append({
    "id": PRIVATE_ID,
    "label": f"Private ({private_notes} notes)",
    "folder": None,
    "count": private_notes,
    "publicCount": 0,
    "fenced": private_notes,
    "company": None,
    "locked": True,
})

# only include notes for unlocked folders (titles only)
notes_out = {slug(f): titles for f, titles in public_folders.items() if titles}

# cap titles stored? keep all for drill-in; Death Squad ~1078 is fine
links_out = [{"source": a, "target": b, "weight": w} for (a, b), w in edge_w.most_common()]

graph = {
    "generated": raw.get("generated"),
    "demo": False,
    "source": "obsidian-titles-and-wikilinks-only",
    "totals": {
        "notes": len(nodes) + sum(priv_counts.values()),
        "publicNotes": sum(len(v) for v in public_folders.values()),
        "links": len(links),
        "folders": len(folders_out) - 1,
        "private": private_notes,
    },
    "privateFolders": sorted(priv_counts.keys()),
    "folders": folders_out,
    "links": links_out,
    "notes": notes_out,
}

js = "/* Studex Factory Command — fenced Obsidian vault graph (titles + links only). */\n"
js += "window.STUDEX_VAULT_GRAPH = "
js += json.dumps(graph, separators=(",", ":"), ensure_ascii=False)
js += ";\n"
(ROOT / "vault-graph.js").write_text(js)
(ASSETS / "vault-graph.compact.json").write_text(json.dumps(graph, separators=(",", ":")))
print("  folders", len(folders_out), "public notes", graph["totals"]["publicNotes"],
      "private", private_notes, "cross-links", len(links_out))
print("  vault-graph.js", (ROOT / "vault-graph.js").stat().st_size, "B")
print("  top folders:")
for f in folders_out[:12]:
    print(f"    {f['publicCount']:4}  {f['label']}  {f.get('company') or ''}")
print("  private node:", folders_out[-1])
print("done")
