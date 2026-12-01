"""Draw src/home/layout.json over the room image, to check walkable floor, obstacles and hotspots."""
import json, pathlib, sys
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parent.parent
L = json.loads((ROOT / "src/home/layout.json").read_text())
im = Image.open(ROOT / "scripts/art-src/room.png").convert("RGBA")
ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
d.polygon([tuple(p) for p in L["floor"]], outline=(0, 255, 255, 255), width=3)
for o in L["props"]:
    d.polygon([tuple(p) for p in o["foot"]], fill=(255, 0, 0, 90), outline=(255, 0, 0, 255))
    if "sil" in o:
        d.polygon([tuple(p) for p in o["sil"]], outline=(255, 0, 255, 255), width=2)
for it in L["interactables"]:
    d.polygon([tuple(p) for p in it["hit"]], outline=(255, 220, 0, 255), width=2)
    if "zone" in it:
        d.polygon([tuple(p) for p in it["zone"]], fill=(0, 255, 0, 50), outline=(0, 200, 0, 255))
    x, y = it["stand"]; d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(0, 255, 0, 255))
    x, y = it["anchor"]; d.rectangle((x - 40, y - 12, x + 40, y + 12), fill=(0, 0, 0, 200)); d.text((x - 36, y - 6), it["label"], fill=(255, 255, 255, 255))
x, y = L["spawn"]; d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(0, 120, 255, 255))
Image.alpha_composite(im, ov).convert("RGB").save(sys.argv[1])
