#!/usr/bin/env python3
"""Square checkout picture: the app's business name in big letters + its trade art.

Stripe shows the product image in a small fixed box, so a phone screenshot reads as a smudge.
This card fills the box with the name. Made from the app's own get/app.jpg (hero colors + art).

Usage: python3 tools/bookapp/card.py b/<slug> [b/<slug> ...]   (writes b/<slug>/get/card.jpg)
"""
import html, os, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
S = 800


def font(sz):
    for f in (FONT, '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def make_card(app_jpg, name, out):
    app = Image.open(app_jpg).convert('RGB')
    if app.width != 400:
        app = app.resize((400, round(app.height * 400 / app.width)), Image.LANCZOS)
    if app.height < 240:
        app = app.resize((400, 620), Image.LANCZOS)
    def dark(c, top=85):
        lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
        k = min(1.0, top / lum) if lum else 1.0
        return tuple(int(v * k) for v in c)
    c1, c2 = dark(app.getpixel((10, 10)), 110), dark(app.getpixel((390, 230)))
    bg = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(bg)
    for y in range(S):
        t = y / S
        d.line([(0, y), (S, y)], fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)))
    art = app.crop((250, 10, 400, 120)).resize((450, 330), Image.LANCZOS)
    m = Image.new('L', art.size, 0)
    ImageDraw.Draw(m).ellipse((70, 40, 380, 290), fill=255)
    bg.paste(art, (S - 460, 10), m.filter(ImageFilter.GaussianBlur(35)))
    d = ImageDraw.Draw(bg)
    words = name.split()
    for sz in range(170, 55, -5):
        f = font(sz)
        ls, cur = [], ''
        for w in words:
            t = (cur + ' ' + w).strip()
            if d.textlength(t, font=f) <= 720 or not cur:
                cur = t
            else:
                ls.append(cur)
                cur = w
        ls.append(cur)
        if len(ls) <= 3 and all(d.textlength(l, font=f) <= 720 for l in ls):
            break
    lh = int(sz * 1.05)
    y = S - 140 - lh * len(ls)
    for l in ls:
        d.text((40, y), l, font=f, fill='white')
        y += lh
    fp = font(54)
    pill = 'Your booking app'
    tw = d.textlength(pill, font=fp)
    d.rounded_rectangle((40, S - 115, 40 + tw + 60, S - 35), radius=40, fill=(64, 224, 200))
    d.text((70, S - 108), pill, font=fp, fill=(12, 52, 70))
    bg.save(out, quality=88)


def app_name(folder):
    h = open(os.path.join(folder, 'index.html'), encoding='utf-8').read()
    m = re.search(r'<h1[^>]*>([^<]+)', h)
    return html.unescape(m.group(1)).strip() if m else None


if __name__ == '__main__':
    for folder in sys.argv[1:]:
        src = os.path.join(folder, 'get', 'app.jpg')
        name = app_name(folder) if os.path.exists(os.path.join(folder, 'index.html')) else None
        if not (name and os.path.exists(src)):
            print('skip', folder)
            continue
        make_card(src, name, os.path.join(folder, 'get', 'card.jpg'))
        print('card', folder, '|', name)
