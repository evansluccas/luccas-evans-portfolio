"""
Cut the AI-generated character sheets (4 rows x 3 columns on a flat green background)
into clean, feet-aligned sprite sheets for the pixel home.

  python3 scripts/cut-sprites.py

in:  scripts/art-src/traveler-{a,b}-sheet.png
out: public/home/traveler-{a,b}.webp  (3 cols x 4 rows, every cell CELL_W x CELL_H, feet at the bottom centre)
"""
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


def cut(name: str):
    sheet = key_green(Image.open(SRC / f"traveler-{name}-sheet.png"))
    W, H = sheet.size
    cw, ch = W / COLS, H / ROWS
    frames = []
    for r in range(ROWS):
        for c in range(COLS):
            cell = sheet.crop((int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)))
            bb = bbox_alpha(cell)
            frames.append(cell.crop(bb) if bb else Image.new("RGBA", (1, 1)))
    # one scale for every frame so the character never changes size
    tallest = max(f.size[1] for f in frames)
    widest = max(f.size[0] for f in frames)
    k = min((CELL_H - PAD) / tallest, (CELL_W - PAD) / widest)
    out = Image.new("RGBA", (CELL_W * COLS, CELL_H * ROWS), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        f = f.resize((max(1, round(f.size[0] * k)), max(1, round(f.size[1] * k))), Image.LANCZOS)
        r, c = divmod(i, COLS)
        x = c * CELL_W + (CELL_W - f.size[0]) // 2
        y = r * CELL_H + CELL_H - PAD // 2 - f.size[1]
        out.alpha_composite(f, (x, y))
    OUT.mkdir(parents=True, exist_ok=True)
    out.save(OUT / f"traveler-{name}.webp", "WEBP", lossless=True)
    print(name, "frames:", [f.size for f in frames][:3], "scale", round(k, 3))


for n in ("a", "b"):
    cut(n)
