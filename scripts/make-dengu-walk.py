"""Rig Dengu's side walk: the AI walk sheet never moves the hind legs, so we animate the legs ourselves.

One frame of scripts/art-src/dengu-walk-sheet.png (top row, 4th frame) is split into the body and its four
legs. Each leg swings around its hip / shoulder on a four-beat dog walk (left hind, left front, right hind,
right front, a quarter cycle apart), with nearest-neighbour rotation so it stays pixel art, and the body bobs
a pixel on each footfall.

Out: scripts/art-src/dengu-walk-rig.png, 8 frames in a row of 256x256 cells on green (read by cut-sprites.py).
Run: python3 scripts/make-dengu-walk.py
"""
from __future__ import annotations

import math
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts/art-src"
CELL = 256
FRAMES = 8

# legs in the base frame (cell px): outline, pivot (hip / shoulder), swing amplitude (deg), phase (cycles),
# and whether the leg is on the far side (drawn behind the body)
LEGS = [
    # far hind leg (beige, behind the body)
    {"poly": [(80, 146), (104, 140), (112, 166), (120, 190), (120, 208), (96, 208), (92, 186), (84, 166)], "pivot": (95, 146), "cut": 160, "amp": 24, "phase": 0.5, "far": True},
    # far front leg (beige)
    {"poly": [(148, 152), (174, 148), (192, 176), (214, 212), (214, 224), (198, 224), (184, 202), (164, 178)], "pivot": (162, 154), "cut": 170, "amp": 22, "phase": 0.75, "far": True},
    # near hind leg (orange, stretched back in the base frame)
    {"poly": [(24, 156), (44, 144), (64, 142), (84, 146), (82, 158), (60, 164), (46, 176), (44, 204), (22, 204)], "pivot": (68, 146), "cut": 162, "amp": 26, "phase": 0.0, "far": False},
    # near front leg (orange)
    {"poly": [(122, 142), (152, 140), (150, 180), (148, 226), (122, 226), (124, 180)], "pivot": (137, 144), "cut": 166, "amp": 22, "phase": 0.25, "far": False},
]
# the base pose already has each leg at some angle; this offset centres the swing around a natural stance
REST = {0: -6, 1: -14, 2: 22, 3: 0}


def key_green(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if g > 140 and g - max(r, b) > 55:
                px[x, y] = (0, 0, 0, 0)
            elif g > max(r, b) + 10:
                px[x, y] = (r, max(r, b), b, a)
    return im


def components(mask: Image.Image):
    """4-connected blobs of a binary mask, as lists of (x, y)."""
    w, h = mask.size
    px = mask.load()
    seen = set()
    out = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and (x, y) not in seen:
                stack, blob = [(x, y)], []
                seen.add((x, y))
                while stack:
                    cx, cy = stack.pop()
                    blob.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
                out.append(blob)
    return out


def mask_of(poly):
    m = Image.new("L", (CELL, CELL), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    return m


def main() -> None:
    sheet = Image.open(SRC / "dengu-walk-sheet.png")
    base = key_green(sheet.crop((3 * CELL, 0, 4 * CELL, CELL)))

    # each leg = its outline, completed with every blob of pixels below the belly that mostly falls inside it
    # (so no stray paw pixels stay behind on the body)
    alpha = base.getchannel("A").point(lambda v: 255 if v > 40 else 0)
    below_belly = Image.new("L", (CELL, CELL), 0)
    below_belly.paste(alpha.crop((0, 168, CELL, CELL)), (0, 168))
    blobs = components(below_belly)
    masks = []
    for leg in LEGS:
        m = mask_of(leg["poly"])
        mp = m.load()
        for blob in blobs:
            inside = sum(1 for x, y in blob if mp[x, y])
            if inside > len(blob) * 0.5:
                for x, y in blob:
                    mp[x, y] = 255
        masks.append(m)

    legs, body = [], base.copy()
    for leg, m in zip(LEGS, masks):
        # the leg swings from just above its cut line; above it (shoulder / thigh) stays on the body
        part_mask = Image.new("L", (CELL, CELL), 0)
        part_mask.paste(m.crop((0, leg["cut"] - 6, CELL, CELL)), (0, leg["cut"] - 6))
        part = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        part.paste(base, (0, 0), part_mask)
        legs.append(part)
        # a short stub stays on the body under the joint, so the swinging leg never opens a gap there
        off = Image.new("L", (CELL, CELL), 0)
        off.paste(m.crop((0, leg["cut"] + 6, CELL, CELL)), (0, leg["cut"] + 6))
        body.paste((0, 0, 0, 0), (0, 0), off)

    out = Image.new("RGBA", (CELL * FRAMES, CELL), (0, 255, 0, 255))
    for f in range(FRAMES):
        p = f / FRAMES
        frame = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        bob = -1 if (f % 4) in (1, 2) else 0  # a pixel up between footfalls

        def leg_at(i):
            leg = LEGS[i]
            ang = REST[i] + leg["amp"] * math.sin(2 * math.pi * (p + leg["phase"]))
            # PIL rotates counter-clockwise for positive angles: the paw swings forward (to the right)
            return legs[i].rotate(ang, resample=Image.NEAREST, center=leg["pivot"])

        for i in range(len(LEGS)):
            if LEGS[i]["far"]:
                frame.alpha_composite(leg_at(i))
        frame.alpha_composite(body, (0, bob))
        for i in range(len(LEGS)):
            if not LEGS[i]["far"]:
                frame.alpha_composite(leg_at(i))
        cell = Image.new("RGBA", (CELL, CELL), (0, 255, 0, 255))
        cell.alpha_composite(frame)
        out.paste(cell, (f * CELL, 0))
    out.convert("RGB").save(SRC / "dengu-walk-rig.png")
    print("wrote", SRC / "dengu-walk-rig.png")


if __name__ == "__main__":
    main()
