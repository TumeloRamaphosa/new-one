"""Dark Factory NorthCUA coordinate helpers (2026-11-05).

NorthCUA's Harness expects click points on a 0-1000 normalised grid, not
pixels. Our screengrounding.py screens and target boxes are in pixels
(default 1280x800). Convert before scoring NorthCUA answers against those
boxes, or before comparing to qwen3-vl:8b pixel answers.

Usage (stdlib only, no model calls):
  from northcua_coords import northcua_to_pixel, pixel_to_northcua, score_point
  px, py = northcua_to_pixel(650, 470, 1280, 800)
  ok = score_point((650, 470), [650, 470, 840, 520], space="northcua", width=1280, height=800)

Ready to import into screengrounding.py. Does not pull models, call Ollama,
or restart anything.
"""
from __future__ import annotations


def northcua_to_pixel(x: float, y: float, width: int = 1280, height: int = 800) -> tuple[float, float]:
    """Map a NorthCUA 0-1000 point to pixel coordinates for a W x H screenshot."""
    return (x * width / 1000.0, y * height / 1000.0)


def pixel_to_northcua(x: float, y: float, width: int = 1280, height: int = 800) -> tuple[float, float]:
    """Map a pixel point to NorthCUA's 0-1000 grid."""
    return (x * 1000.0 / width, y * 1000.0 / height)


def box_pixel_to_northcua(box, width: int = 1280, height: int = 800):
    """Convert a pixel [x0,y0,x1,y1] target box to 0-1000 space."""
    x0, y0, x1, y1 = box
    a = pixel_to_northcua(x0, y0, width, height)
    b = pixel_to_northcua(x1, y1, width, height)
    return [a[0], a[1], b[0], b[1]]


def inside(point, box) -> bool:
    x, y = point
    return box[0] <= x <= box[2] and box[1] <= y <= box[3]


def score_point(point, box_pixel, space: str = "northcua", width: int = 1280, height: int = 800) -> bool:
    """Return True if point lands in box_pixel.

    space="northcua": point is 0-1000; convert to pixels then test.
    space="pixel": point is already pixels.
    """
    if space == "northcua":
        point = northcua_to_pixel(point[0], point[1], width, height)
    elif space != "pixel":
        raise ValueError("space must be 'northcua' or 'pixel'")
    return inside(point, box_pixel)


def self_check() -> None:
    """Tiny sanity check: Sign-in button centre on 1280x800 should convert both ways."""
    # Pixel centre of Sign-in button from screengrounding test 1: box [650,470,840,520]
    cx, cy = 745.0, 495.0
    nx, ny = pixel_to_northcua(cx, cy)
    px, py = northcua_to_pixel(nx, ny)
    assert abs(px - cx) < 1e-6 and abs(py - cy) < 1e-6
    assert score_point((nx, ny), [650, 470, 840, 520], space="northcua")
    assert score_point((cx, cy), [650, 470, 840, 520], space="pixel")
    # A 0-1000 reading of (745, 495) would be wrong as pixels; as northcua it is in-box after convert
    print("northcua_coords self_check ok", f"pixel=({cx},{cy})", f"northcua=({nx:.2f},{ny:.2f})")


if __name__ == "__main__":
    self_check()
