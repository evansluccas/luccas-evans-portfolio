"""Candles: the five candle flames painted in the room, brought to life the same way as the fireplace.

Each flame is lifted off the art (its box is inpainted underneath) and animated by warping its own pixels: the tip
sways, the flame stretches up a pixel or two and the light flickers, every candle at its own pace. Each box ends at
the top of the wax, so the candle body and the wall around never change. Nearest-neighbour sampling: pixel art.

In:  scripts/art-src/room.png
Out: public/home/candles.webp  one row per candle, FRAMES opaque frames of its box side by side
The boxes / rows are mirrored in src/home/hearth.ts (CANDLES).

Run: python3 scripts/make-candles.py
"""
from __future__ import annotations

import json
import math
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts/art-src"
OUT = ROOT / "public/home"
FRAMES = 12

# box = (x0, y0, x1, y1) in room px: the flame plus room to sway, ending at the top of the wax (y1 exclusive)
CANDLES = [
    {"name": "mantle tall", "box": (896, 254, 914, 280), "phase": 0.0, "speed": 1},
    {"name": "mantle short", "box": (919, 293, 934, 312), "phase": 2.1, "speed": 2},
    {"name": "mantle right", "box": (1009, 333, 1024, 351), "phase": 4.0, "speed": 1},
    {"name": "side table", "box": (829, 421, 844, 438), "phase": 1.3, "speed": 2},
    {"name": "chest", "box": (297, 641, 313, 666), "phase": 3.2, "speed": 1},
]


def inpaint(img: np.ndarray, hole: np.ndarray) -> np.ndarray:
    fill = img.copy()
    known = ~hole
    fill[hole] = 0
    for _ in range(200):
        acc = np.zeros_like(fill)
        cnt = np.zeros(hole.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(np.roll(fill, dy, 0), dx, 1)
            kn = np.roll(np.roll(known, dy, 0), dx, 1)
            acc += sh * kn[..., None]
            cnt += kn
        upd = hole & ~known & (cnt > 0)
        fill[upd] = acc[upd] / cnt[upd][..., None]
        known = known | upd
    return fill


def main() -> None:
    room = np.asarray(Image.open(SRC / "room.png").convert("RGB")).astype(np.float32)
    rows, meta, sheet_w, y = [], [], 0, 0
    for c in CANDLES:
        x0, y0, x1, y1 = c["box"]
        patch = room[y0:y1, x0:x1].copy()
        H, W = patch.shape[:2]
        r, g, b = patch[..., 0], patch[..., 1], patch[..., 2]
        lum = patch @ np.array([0.299, 0.587, 0.114])
        # the flame: its near-white / pale-yellow teardrop (the firelit wall around is bright orange, but never this
        # pale), kept off the box's outer frame so the edges stay the painted wall
        flame = (lum > 200) & (g > 180) & (r > 215) & (b > 90)
        flame[:, :2] = flame[:, -2:] = False
        # only the teardrop that rises from the wick: pale pixels not connected to it (a rug's border) stay put
        seeds = [(y, x) for y in range(H - 4, H) for x in range(W) if flame[y, x]]
        keep = np.zeros_like(flame)
        while seeds:
            sy0, sx0 = seeds.pop()
            if keep[sy0, sx0]:
                continue
            keep[sy0, sx0] = True
            for ny, nx in ((sy0 + 1, sx0), (sy0 - 1, sx0), (sy0, sx0 + 1), (sy0, sx0 - 1)):
                if 0 <= ny < H and 0 <= nx < W and flame[ny, nx] and not keep[ny, nx]:
                    seeds.append((ny, nx))
        flame = keep
        grown = flame.copy()
        grown[1:, :] |= flame[:-1, :]; grown[:-1, :] |= flame[1:, :]; grown[:, 1:] |= flame[:, :-1]; grown[:, :-1] |= flame[:, 1:]
        flame = grown
        flame[:, :1] = flame[:, -1:] = False
        flame[:1, :] = False
        print(f"{c['name']:13s} flame px {int(flame.sum())}")
        back = inpaint(patch, flame)
        yy, xx = np.mgrid[0:H, 0:W]
        top = yy[flame].min() if flame.any() else 0
        tall = max(4, H - top)
        h = np.clip((H - 1 - yy) / tall, 0, 1)  # 0 at the wick, 1 at the tip
        rgba = np.concatenate([patch, (flame * 255.0)[..., None]], -1)
        frames = []
        for k in range(FRAMES):
            p = 2 * math.pi * k / FRAMES * c["speed"] + c["phase"]
            sway = h ** 1.5 * (1.3 * math.sin(p) + 0.5 * math.sin(2 * p + 1.1))
            lift = h * (1.2 * (0.5 + 0.5 * math.sin(p + 0.8)) + 0.6 * (0.5 + 0.5 * math.sin(3 * p)))
            sy = np.clip(np.round(yy + lift).astype(int), 0, H - 1)
            sx = np.clip(np.round(xx - sway).astype(int), 0, W - 1)
            f = rgba[sy, sx].copy()
            f[..., :3] *= 1.0 + 0.05 * math.sin(2 * p + 0.3)  # flicker around the painted brightness, never duller
            a = f[..., 3:] / 255.0
            frame = back * (1 - a) + f[..., :3] * a  # opaque: the wall with the flame on it
            frames.append(np.clip(frame, 0, 255).astype(np.uint8))
        row = np.concatenate(frames, 1)
        rows.append(row)
        meta.append({"x": x0, "y": y0, "w": W, "h": H, "row": y})
        sheet_w = max(sheet_w, row.shape[1])
        y += H
    sheet = np.zeros((y, sheet_w, 4), np.uint8)
    for row, m in zip(rows, meta):
        sheet[m["row"]:m["row"] + m["h"], :row.shape[1], :3] = row
        sheet[m["row"]:m["row"] + m["h"], :row.shape[1], 3] = 255
    Image.fromarray(sheet).save(OUT / "candles.webp", "WEBP", lossless=True)
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
