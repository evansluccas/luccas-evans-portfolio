"""Animated hearth: the fire painted in the room, brought to life.

The painted flames are lifted off the art and animated by warping their own pixels (tongues stretching up at
different paces, a sway that grows toward the tips, a light flicker), so the fire keeps exactly its look and place.
Sampling is nearest-neighbour, so it stays pixel art.

In:  scripts/art-src/room.png
Out: public/home/fire.webp        FRAMES frames side by side, each the size of the fireplace patch
     public/home/fire-base.webp   the fireplace opening with the painted flames put out (inpainted wall)
     public/home/fire-front.webp  the iron grate in front of the fire, cut out, drawn over the flames
Geometry (room px) is mirrored in src/home/hearth.ts (HEARTH).

Run: python3 scripts/make-fire.py
"""
from __future__ import annotations

import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts/art-src"
OUT = ROOT / "public/home"

BOX = (920, 425, 1010, 530)  # the fireplace opening, where we patch the art


FRAMES = 12  # one loop; every motion below is periodic over it
BASE_Y = 506  # the flames' base line (room px), behind the grate


def below_arch(rx: np.ndarray, ry: np.ndarray) -> np.ndarray:
    """Inside the opening: under the inner edge of the arch stones (their bottoms are lit orange by the fire, so
    they must never be read as flames, nor be painted over by a swaying flame) and left of the right jamb."""
    edge = 424 + (rx - 950) * (28 / 58) + 3  # the arch's inner edge runs from (950,424) to (1008,452)
    return (ry > edge) & (rx < 1006)
TALL = 74  # how high the flames reach above it


def animate(patch: np.ndarray, flame: np.ndarray, y0: int, x0: int) -> list[np.ndarray]:
    """Frames of the painted fire: each output pixel samples the original flames a little lower / to the side."""
    H, W = flame.shape
    yy, xx = np.mgrid[0:H, 0:W]
    ry, rx = yy + y0, xx + x0
    h = np.clip((BASE_Y - ry) / TALL, 0, 1)  # 0 at the base, 1 at the tips
    rgba = np.concatenate([patch, (flame * 255.0)[..., None]], -1)
    inside = below_arch(rx, ry)
    out = []
    for k in range(FRAMES):
        p = 2 * np.pi * k / FRAMES
        # tongues: each column stretches up and down at its own phase (stronger toward the tips)
        lift = h * (3.2 * (0.5 + 0.5 * np.sin(p + rx * 0.21)) + 1.6 * (0.5 + 0.5 * np.sin(2 * p + rx * 0.47 + 1.3)))
        # sway: rows lean left / right, more the higher they are
        sway = h ** 1.4 * (2.4 * np.sin(p + ry * 0.19) + 1.2 * np.sin(2 * p - ry * 0.31 + 0.7))
        sy = np.clip(np.round(yy + lift).astype(int), 0, H - 1)
        sx = np.clip(np.round(xx - sway).astype(int), 0, W - 1)
        f = rgba[sy, sx].copy()
        # flicker: the whole fire breathes a little, the core more than the tips
        f[..., :3] *= (0.94 + 0.06 * np.sin(p * 2 + 0.4) + 0.03 * np.sin(p * 3)) * (1 - 0.04 * h[..., None] * np.sin(p + 1))
        f[..., 3] *= inside  # never over the stone
        out.append(np.clip(f, 0, 255).astype(np.uint8))
    return out


def main() -> None:
    room = np.asarray(Image.open(SRC / "room.png").convert("RGB")).astype(np.float32)
    x0, y0, x1, y1 = BOX
    patch = room[y0:y1, x0:x1].copy()
    lum = patch @ np.array([0.299, 0.587, 0.114])
    r, g, b = patch[..., 0], patch[..., 1], patch[..., 2]
    yy, xx = np.mgrid[y0:y1, x0:x1]
    # painted flames only: bright and fiery, in the fire's own column (not the firelit bricks around it)
    flame = (lum > 105) & (r > 150) & (r >= g) & (g >= b) & (yy > 430) & (yy < BASE_Y) & (xx > 938) & below_arch(xx, yy)
    grown = flame.copy()  # 1 px more, for the anti-aliased rim
    grown[1:, :] |= flame[:-1, :]; grown[:-1, :] |= flame[1:, :]; grown[:, 1:] |= flame[:, :-1]; grown[:, :-1] |= flame[:, 1:]
    flame = grown & (yy > 430) & (yy < BASE_Y) & (xx > 937) & below_arch(xx, yy)
    # put them out by inpainting: fill the holes from the surrounding wall (diffusion), so bricks and shading carry on,
    # then dim the filled part a little: behind the flames the wall is darker
    fill = patch.copy()
    known = ~flame
    fill[flame] = 0
    for _ in range(400):
        acc = np.zeros_like(fill); cnt = np.zeros(flame.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(np.roll(fill, dy, 0), dx, 1); kn = np.roll(np.roll(known, dy, 0), dx, 1)
            acc += sh * kn[..., None]; cnt += kn
        upd = flame & (cnt > 0)
        fill[upd] = acc[upd] / cnt[upd][..., None]
        known = known | upd
    t = np.clip((yy - 430) / 76.0, 0, 1)[..., None]
    back = fill * (0.6 + 0.3 * t)
    base = np.where(flame[..., None], back, patch)
    alpha = np.where(flame, 255, 0).astype(np.uint8)
    Image.fromarray(np.concatenate([np.clip(base, 0, 255).astype(np.uint8), alpha[..., None]], -1)).save(
        OUT / "fire-base.webp", "WEBP", lossless=True)

    frames = animate(patch, flame, y0, x0)
    W = x1 - x0
    sheet = np.zeros((y1 - y0, W * FRAMES, 4), np.uint8)
    for i, f in enumerate(frames):
        sheet[:, i * W:(i + 1) * W] = f
    Image.fromarray(sheet).save(OUT / "fire.webp", "WEBP", lossless=True)

    # the iron grate: the dark metal in front of the fire, from the logs line down
    grate = (lum < 70) & (yy > 476) & (xx > 912) & (xx < 1006)
    front = np.concatenate([patch.astype(np.uint8), np.where(grate, 255, 0).astype(np.uint8)[..., None]], -1)
    Image.fromarray(front).save(OUT / "fire-front.webp", "WEBP", lossless=True)
    print("frames", FRAMES, "size", (W, y1 - y0), "| patch at", (x0, y0), "| flame px", int(flame.sum()), "grate px", int(grate.sum()))


if __name__ == "__main__":
    main()
