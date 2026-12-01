"""
Cut the AI-generated character sheets (4 rows x 3 columns on a flat green background)
into clean, feet-aligned sprite sheets for the pixel home.

  python3 scripts/cut-sprites.py

in:  scripts/art-src/traveler-{a,b}-sheet.png
out: public/home/traveler-{a,b}.webp  (3 cols x 4 rows, every cell CELL_W x CELL_H, feet at the bottom centre)
"""
from __future__ import annotations
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "art-src"
OUT = ROOT / "public" / "home"
ROWS, COLS = 4, 3
CELL_W, CELL_H, PAD = 150, 190, 6


def key_green(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if g > 140 and g - max(r, b) > 55:
                px[x, y] = (0, 0, 0, 0)
            elif g > max(r, b) + 10:  # despill green fringes
                px[x, y] = (r, max(r, b), b, a)
    return im


def bbox_alpha(im: Image.Image):
    return im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()


def cut(name: str, src: str | None = None, rows: int = ROWS, cols: int = COLS, out_name: str | None = None, target_h: int | None = None,
        cell: tuple[int, int] = (CELL_W, CELL_H)):
    """Cut a rows x cols sheet; target_h fixes the tallest frame's height (cell px) instead of fitting the cell."""
    ROWS_, COLS_ = rows, cols
    CELL_W, CELL_H = cell
    sheet = key_green(Image.open(SRC / (src or f"traveler-{name}-sheet.png")))
    W, H = sheet.size
    cw, ch = W / COLS_, H / ROWS_
    frames = []
    for r in range(ROWS_):
        for c in range(COLS_):
            cell = sheet.crop((int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)))
            bb = bbox_alpha(cell)
            frames.append(cell.crop(bb) if bb else Image.new("RGBA", (1, 1)))
    # one scale for every frame so the character never changes size
    tallest = max(f.size[1] for f in frames)
    widest = max(f.size[0] for f in frames)
    k = min((CELL_H - PAD) / tallest, (CELL_W - PAD) / widest)
    if target_h:
        k = min(target_h / tallest, (CELL_W - PAD) / widest)
    out = Image.new("RGBA", (CELL_W * COLS_, CELL_H * ROWS_), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        f = f.resize((max(1, round(f.size[0] * k)), max(1, round(f.size[1] * k))), Image.LANCZOS)
        r, c = divmod(i, COLS_)
        x = c * CELL_W + (CELL_W - f.size[0]) // 2
        y = r * CELL_H + CELL_H - PAD // 2 - f.size[1]
        out.alpha_composite(f, (x, y))
    OUT.mkdir(parents=True, exist_ok=True)
    out.save(OUT / f"{out_name or 'traveler-' + name}.webp", "WEBP", lossless=True)
    print(name, "frames:", [f.size for f in frames][:3], "scale", round(k, 3))


import sys

# python3 scripts/cut-sprites.py --dengu   re-cuts only the dog
for n in (() if "--dengu" in sys.argv else ("a", "b")):
    cut(n)
    # seated poses: 2 rows (back at a desk, front reading) x 2 frames.
    # Height chosen so the HEAD matches the standing sprite's head (measured: a x1.51, b x1.33 of 140px).
    cut(n, src=f"traveler-{n}-sit-sheet.png", rows=2, cols=2, out_name=f"traveler-{n}-sit",
        target_h={"a": 211, "b": 186}[n], cell=(200, 240))

# Dengu, the Shiba Inu: 4 rows (walk toward the lower right, walk away to the upper right, sit, lie down) x 4 frames.
# Left-facing directions are drawn mirrored. Tallest frame 66px: about 40% of the traveler, a Shiba next to a person.
cut("dengu", src="dengu-sheet.png", rows=4, cols=4, out_name="dengu", target_h=66, cell=(100, 84))
