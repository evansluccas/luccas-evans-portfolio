"""Pre-render the front-door scene as pixel-art frames (no smoothing anywhere).

Inputs:  scripts/art-src/door-exterior.png (1536x1024 AI art), scripts/art-src/room.png (the study)
Outputs: public/home/door-frames.webp  the door leaf (318x520 cells) in FRAMES steps of the swing, transparent around it
         public/home/door-inside.webp  the study seen through the doorway, graded for night
         public/home/door-light.webp   dithered light levels for the doorstep spill and the lantern

Run: python3 scripts/make-door-frames.py
"""
from __future__ import annotations

import math
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts/art-src"
OUT = ROOT / "public/home"

# the door leaf in the exterior art
X0, Y0, W, H = 600, 256, 318, 520
ARCH_C, ARCH_RX, ARCH_RY = (759 - X0, 378 - Y0), 159, 122
FRAMES, COLS = 48, 8
MAX_ANGLE = 84.0  # degrees at the last frame
FOCAL = 1100.0  # perspective strength, in art pixels
EYE_Y = H * 0.56  # the viewer's eye height on the leaf

BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def arch_mask() -> np.ndarray:
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = ARCH_C
    above = yy < cy
    inside_arch = ((xx - cx) / ARCH_RX) ** 2 + ((yy - cy) / ARCH_RY) ** 2 <= 1.0
    return np.where(above, inside_arch, True)


def dither(level: np.ndarray, block: int) -> np.ndarray:
    """Ordered (Bayer) dither of a 0..1 map, on a grid of `block`-sized pixels."""
    h, w = level.shape
    yy, xx = np.mgrid[0:h, 0:w]
    thr = BAYER4[(yy // block) % 4, (xx // block) % 4]
    return level > thr


def interior() -> np.ndarray:
    """A slice of the study at 1:1 pixels, graded for night: dark room, warm firelight."""
    room = Image.open(SRC / "room.png").convert("RGB")
    crop = np.asarray(room.crop((690, 205, 690 + W, 205 + H)), dtype=np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    fire = np.exp(-(((xx - 268) / 190.0) ** 2 + ((yy - 330) / 260.0) ** 2))  # the fireplace sits right of center
    light = 0.42 + 0.75 * fire
    tint = np.stack([1.0 + 0.0 * light, 0.86 + 0.0 * light, 0.66 + 0.0 * light], -1)
    out = crop * light[..., None] * tint
    # the leaded window (top left of the slice) shows the night outside, not daylight
    win = (xx < 165) & (yy < 175)
    out = np.where(win[..., None], crop * np.array([0.22, 0.27, 0.42]), out)
    # posterize a touch so the grade keeps a pixel-art palette feel
    out = np.round(out / 8) * 8
    return np.clip(out, 0, 255)


def leaf_frame(leaf: np.ndarray, leaf_mask: np.ndarray, angle_deg: float) -> tuple[np.ndarray, np.ndarray]:
    """Project the leaf rotated about its left edge (opening inward). Nearest-neighbor, inverse-mapped."""
    th = math.radians(angle_deg)
    c, s = math.cos(th), math.sin(th)
    vv, uu = np.mgrid[0:H, 0:W].astype(np.float32)
    denom = c * FOCAL - uu * s
    with np.errstate(divide="ignore", invalid="ignore"):
        x = uu * FOCAL / denom
    z = x * s
    y = EYE_Y + (vv - EYE_Y) * (FOCAL + z) / FOCAL
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    ok = (denom > 0) & (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
    xi, yi = np.clip(xi, 0, W - 1), np.clip(yi, 0, H - 1)
    rgb = leaf[yi, xi]
    m = ok & leaf_mask[yi, xi]
    # the far edge of the door: a dark band, so the plank reads as a solid slab
    edge = ok & (xi >= W - 6)
    rgb = np.where(edge[..., None], rgb * 0.45, rgb)
    # turning away from the moonlight: stepped shading, four bands
    shade = 1.0 - 0.55 * min(1.0, angle_deg / 80.0)
    shade = round(shade * 8) / 8
    return rgb * shade, m


def main() -> None:
    art = np.asarray(Image.open(SRC / "door-exterior.png").convert("RGB"), dtype=np.float32)
    leaf = art[Y0 : Y0 + H, X0 : X0 + W]
    mask = arch_mask()
    inside = interior()

    rows = math.ceil(FRAMES / COLS)
    sheet = np.zeros((rows * H, COLS * W, 4), dtype=np.uint8)
    for i in range(FRAMES):
        a = MAX_ANGLE * i / (FRAMES - 1)
        rgb, m = leaf_frame(leaf, mask, a)
        cell = np.concatenate([np.clip(rgb, 0, 255), (m * 255)[..., None]], -1).astype(np.uint8)
        r, c = divmod(i, COLS)
        sheet[r * H : (r + 1) * H, c * W : (c + 1) * W] = cell
    Image.fromarray(sheet).save(OUT / "door-frames.webp", "WEBP", quality=80, method=6, alpha_quality=100, exact=True)
    room = np.concatenate([inside, (mask * 255)[..., None]], -1).astype(np.uint8)
    Image.fromarray(room).save(OUT / "door-inside.webp", "WEBP", quality=92, method=6)

    # dithered light: LEVELS strips, drawn with "lighter" blending over the scene
    LEVELS = 8
    SX0, SY0, SW, SH = 360, 700, 800, 324  # doorstep, step and cobbles
    yy, xx = np.mgrid[0:SH, 0:SW]
    fall = np.clip(1 - (((xx + SX0 - 759) / 360.0) ** 2 + ((yy + SY0 - 778) / 210.0) ** 2), 0, 1) ** 1.6
    fall = np.where(yy + SY0 < 776, 0, fall)  # nothing above the threshold line
    warm = np.array([255, 178, 92], dtype=np.float32)
    strips = []
    for lv in range(1, LEVELS + 1):
        on = dither(fall * lv / LEVELS, 3)
        strips.append((on[..., None] * warm * 0.55).astype(np.uint8))
    Image.fromarray(np.concatenate(strips, 0)).save(OUT / "door-light.webp", "WEBP", lossless=True)
    print("frames", sheet.shape, "light", (SW, SH * LEVELS))


if __name__ == "__main__":
    main()
