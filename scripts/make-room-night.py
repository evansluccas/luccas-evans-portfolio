"""The study at night: the same painting with the window's sunbeams taken out.

The room art has daylight baked in (bright shafts on the floor, the wall left of the window and the stone sill).
Darkening the whole room at night still leaves those shafts showing, so inside hand-drawn masks each colour channel
is pulled down to the shadow colour around it (a low percentile of its neighbourhood). Texture is kept because the
gain is smooth; only the light is removed.

Input:  scripts/art-src/room.png
Output: public/home/room-night.webp (drawn instead of room.webp when it is night)

Run: python3 scripts/make-room-night.py   (needs numpy, scipy, pillow)
"""
from __future__ import annotations

import pathlib

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parent.parent
PCT, SIZE = 15, 41  # shadow reference: 15th percentile over ~82 px (computed at half resolution)

SHAFTS = [
    [(440, 505), (470, 410), (560, 388), (660, 395), (735, 420), (740, 470), (640, 505), (520, 510)],  # floor under the window
    [(720, 470), (900, 470), (900, 520), (760, 525)],  # floor by the side table
    [(560, 95), (700, 60), (705, 330), (640, 330), (560, 280)],  # wall beam left of the window
    [(705, 318), (860, 330), (870, 395), (712, 380)],  # the stone sill
]


def main() -> None:
    src = Image.open(ROOT / "scripts/art-src/room.png").convert("RGB")
    a = np.asarray(src, dtype=np.float32)
    h, w = a.shape[:2]
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    for p in SHAFTS:
        d.polygon(p, fill=255)
    mask = nd.gaussian_filter(np.asarray(m, dtype=np.float32) / 255, 6)

    out = a.copy()
    for c in range(3):
        ch = a[..., c]
        cb = nd.gaussian_filter(ch, 3)
        ref = nd.percentile_filter(cb[::2, ::2], PCT, size=SIZE)
        ref = nd.gaussian_filter(nd.zoom(ref, 2, order=1)[:h, :w], 6)
        g = np.clip(ref * 1.05 / np.maximum(cb, 1), 0.25, 1.0)
        g = nd.gaussian_filter(g, 1.5)
        out[..., c] = ch * (1 - (1 - g) * mask)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(ROOT / "public/home/room-night.webp", "WEBP", quality=90, method=6)


if __name__ == "__main__":
    main()
