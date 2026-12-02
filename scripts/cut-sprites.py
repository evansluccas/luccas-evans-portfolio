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
    # lossy at q95 with lossless alpha: indistinguishable on these sprites, about a third of the size
    out.save(OUT / f"{out_name or 'traveler-' + name}.webp", "WEBP", quality=95, method=6, alpha_quality=100, exact=True)
    print(name, "frames:", [f.size for f in frames][:3], "scale", round(k, 3))


import sys

# python3 scripts/cut-sprites.py --dengu   re-cuts only the dog
for n in (() if "--dengu" in sys.argv else ("a", "b")):
    cut(n)
    # seated poses: 2 rows (back at a desk, front reading) x 2 frames.
    # Height chosen so the HEAD matches the standing sprite's head (measured: a x1.51, b x1.33 of 140px).
    cut(n, src=f"traveler-{n}-sit-sheet.png", rows=2, cols=2, out_name=f"traveler-{n}-sit",
        target_h={"a": 211, "b": 186}[n], cell=(200, 240))



def cut_dengu():
    """Dengu's final sheet, 8 columns x 4 rows (cell 100x84):
    row 0 walk toward the lower right (8 frames), row 1 walk away to the upper right (8 frames),
    row 2 sit (4 frames), row 3 lie down (4 frames).
    Walking toward the viewer comes from dengu-walk-rig.png (legs rigged by make-dengu-walk.py); walking away
    from dengu-walk-sheet.png rows 3-4 (row 4 was drawn facing left, so it is mirrored). Sit / lie come from dengu-sheet.png. Frames are aligned on the BODY (the top
    60% of the sprite: ears, back, tail), not on the legs, so a reaching leg never shifts the whole dog."""
    CW, CH, COLS_OUT = 100, 84, 8

    def frames_of(src, rows, cols):
        sheet = key_green(Image.open(SRC / src))
        W, H = sheet.size
        out = []
        for r in range(rows):
            for c in range(cols):
                cell = sheet.crop((int(c * W / cols), int(r * H / rows), int((c + 1) * W / cols), int((r + 1) * H / rows)))
                bb = bbox_alpha(cell)
                out.append(cell.crop(bb))
        return out

    walk = frames_of("dengu-walk-sheet.png", 4, 4)
    # toward the viewer: the rigged cycle (make-dengu-walk.py), where all four legs swing
    toward = frames_of("dengu-walk-rig.png", 1, 8)
    away = walk[8:12] + [f.transpose(Image.FLIP_LEFT_RIGHT) for f in walk[12:16]]
    old = frames_of("dengu-sheet.png", 4, 4)
    sit, lie = old[8:12], old[12:16]

    # one scale: the walk frames keep the height the old walk had (66 px for the tallest frame)
    k = 66 / max(f.size[1] for f in toward + away)
    k_old = 66 / max(f.size[1] for f in old)

    def body_box(f):
        a = f.getchannel("A").point(lambda v: 255 if v > 40 else 0)
        top = a.crop((0, 0, f.size[0], int(f.size[1] * 0.6))).getbbox()
        return top  # (x0, y0, x1, y1) of the upper body

    sheet = Image.new("RGBA", (CW * COLS_OUT, CH * 4), (0, 0, 0, 0))

    def place(row, frames, scale, anchor_body):
        resized = [f.resize((max(1, round(f.size[0] * scale)), max(1, round(f.size[1] * scale))), Image.LANCZOS) for f in frames]
        if anchor_body:
            # horizontal: body centre; vertical: body top, then drop the whole row so its lowest paw sits on the baseline
            bodies = [body_box(f) for f in resized]
            tops = [b[1] for b in bodies]
            lowest = max(f.size[1] - t for f, t in zip(resized, tops))
            for i, (f, b) in enumerate(zip(resized, bodies)):
                cx = (b[0] + b[2]) / 2
                x = i * CW + round(CW / 2 - cx)
                y = row * CH + CH - 3 - lowest - b[1]
                sheet.alpha_composite(f, (x, y))
        else:
            for i, f in enumerate(resized):
                sheet.alpha_composite(f, (i * CW + (CW - f.size[0]) // 2, row * CH + CH - 3 - f.size[1]))

    place(0, toward, k, True)
    place(1, away, k, True)
    place(2, sit, k_old, False)
    place(3, lie, k_old, False)
    sheet.save(OUT / "dengu.webp", "WEBP", lossless=True)
    print("dengu: walk scale", round(k, 3), "sit/lie scale", round(k_old, 3))


if "--dengu" in sys.argv:
    cut_dengu()
