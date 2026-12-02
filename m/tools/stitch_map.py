#!/usr/bin/env python3
"""Build a client's Whole Town map image once, at kickoff.

Stitches OpenStreetMap tiles (zoom 13) for a box around the client's search
spots and competitors, softens the colors to sit under our pins, and writes
m/img/<slug>.jpg plus the "map" block to paste into m/c/<slug>.js.

Usage: python3 m/tools/stitch_map.py <slug> <south> <north> <west> <east>
Pick the box so every spot and pin sits inside with room for labels
(about 0.02 degrees of margin on each side).
"""
import io, json, math, sys, time, urllib.request
from PIL import Image, ImageEnhance

Z, T, WIDTH = 13, 256, 1400
UA = {"User-Agent": "phyllena-report-map/1.0"}


def px(lat, lng):
    n = 2 ** Z * T
    r = math.radians(lat)
    return (lng + 180) / 360 * n, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n


def main():
    slug, S, N, W, E = sys.argv[1], *map(float, sys.argv[2:6])
    x0, y0 = px(N, W)
    x1, y1 = px(S, E)
    tx0, ty0, tx1, ty1 = int(x0 // T), int(y0 // T), int(x1 // T), int(y1 // T)
    img = Image.new("RGB", ((tx1 - tx0 + 1) * T, (ty1 - ty0 + 1) * T))
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            url = f"https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png"
            data = urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()
            img.paste(Image.open(io.BytesIO(data)).convert("RGB"), ((tx - tx0) * T, (ty - ty0) * T))
            time.sleep(0.05)
    img = img.crop((int(x0 - tx0 * T), int(y0 - ty0 * T), int(x1 - tx0 * T), int(y1 - ty0 * T)))
    img = img.resize((WIDTH, round(img.size[1] * WIDTH / img.size[0])), Image.LANCZOS)
    img = ImageEnhance.Brightness(ImageEnhance.Color(img).enhance(0.55)).enhance(1.04)
    out = f"m/img/{slug}.jpg"
    img.save(out, quality=72, optimize=True)
    print(json.dumps({"img": "/" + out, "S": S, "N": N, "W": W, "E": E, "w": img.size[0], "h": img.size[1]}))


if __name__ == "__main__":
    main()
