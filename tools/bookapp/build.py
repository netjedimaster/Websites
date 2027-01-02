#!/usr/bin/env python3
"""Build a seller's booking app from his Marketplace ad.

Usage: python3 tools/bookapp/build.py seller.json [--root .] [--no-shot]

seller.json fields:
  name      "Adan Gonzalez" (first word = first name)
  trade     "Handyman" (free text; matched to trades.json) or tradeKey
  towns     ["Dallas", "Irving"]  (or town)
  price     150 (ad price, optional; sets the first job's price)
  local_prices  [99, 150, 300] (optional: prices on other sellers' ads for this trade in his town;
            each job gets the local going rate instead of our standard price)
  phone     "+12145550000" (leave out for a preview: book button pitches $27)
  biz       optional business name (default "<First>'s <Trade label>")
  photos    optional {"before": path, "after": path} or [path, ...] (ad photos)
  slug      optional (default first-name + 6 hex)
  dark, accent  optional brand colors (default = trade colors)
  hero      optional path: his own photo for the app banner (else photos 'after', else trade stock)
  jobs      optional [[name, desc, price], ...]: his own menu from his ad (replaces trade jobs + local rates)
  tagline   optional: his own slogan from his ad
  logo      optional path: his logo/flyer crop, shown on a white card at the top of the banner

Writes b/<slug>/ : app, get/, pay/, yes/, done/ (video + before/after if 2 photos).
"""
import argparse, hashlib, html, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageOps

PLAN_TRADE = {'junk': 'junk', 'cleaning': 'cleaning', 'lawn': 'lawn', 'pressure': 'pressure-washing', 'handyman': 'handyman', 'moving': 'moving', 'flooring': 'flooring', 'painting': 'painting', 'pest': 'pest', 'pool': 'pool', 'fence': 'decks'}
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
E = html.escape


def font(w, size):
    return ImageFont.truetype(FONT % w, size)


def usd(n):
    return '$' + format(int(n), ',')


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def pick_trade(trades, s):
    key = s.get('tradeKey')
    if key in trades:
        return key
    t = ' ' + (s.get('trade', '') + ' ' + s.get('title', '')).lower() + ' '
    if 'handy' in t:  # "Handyman: plumbing, electrical" is still a handyman
        return 'handyman'
    for k, v in trades.items():
        if any(m in t for m in v['match']):
            return k
    return 'handyman'


def local_rates(jobs, prices):
    """Set each job to the going rate in his town: rival ad prices go to the job they fit best (median per job);
    jobs no rival priced move by the town's overall ratio (kept between 0.6x and 1.6x). Prices round to $5."""
    import math, statistics
    base = [j[2] for j in jobs]
    hits = {}
    for p in prices:
        try:
            p = float(p)
        except (TypeError, ValueError):
            continue
        if p < 20:  # $0, $1, "$5 and up" placeholders
            continue
        i = min(range(len(jobs)), key=lambda k: abs(math.log(p / base[k])))
        if .4 <= p / base[i] <= 2.5:
            hits.setdefault(i, []).append(p)
    if not hits:
        return
    ratio = statistics.median([v / base[i] for i, vs in hits.items() for v in vs])
    ratio = min(1.6, max(0.6, ratio))
    r5 = lambda x: max(5, int(round(x / 5.0)) * 5)
    for i, j in enumerate(jobs):
        j[2] = r5(statistics.median(hits[i])) if i in hits else r5(base[i] * ratio)


def patch(p, d):
    t = open(p).read()
    open(p, 'w').write(fill(t, d))


def fill(text, d):
    for k, v in d.items():
        text = text.replace('{{%s}}' % k, v)
    left = re.findall(r'\{\{[A-Z0-9]+\}\}', text)
    if left:
        raise SystemExit('unfilled: %s' % left)
    return text


def slugify(t):
    return re.sub('-+', '-', re.sub('[^a-z0-9]+', '-', t.lower().replace("'", ''))).strip('-')


def pick_slug(root, biz, town, key):
    """Business name first (adans-handyman), then + town, then + number. Registry is not served."""
    reg_p = os.path.join(HERE, 'sellers.json')
    reg = json.load(open(reg_p)) if os.path.exists(reg_p) else {}
    for k, v in reg.items():
        if v == key:
            return k
    base = slugify(biz)
    tries = [base, base + '-' + slugify(town)] + ['%s-%s-%d' % (base, slugify(town), i) for i in range(2, 99)]
    for t in tries:
        if t not in reg and not os.path.exists(os.path.join(root, 'b', t)):
            reg[t] = key
            json.dump(reg, open(reg_p, 'w'), indent=0, sort_keys=True)
            return t


# ---------- pictures ----------
def trim_bars(im):
    # cut solid black/white bands (letterboxed screenshots) so they never end up in a banner
    g = im.convert('L')
    W, H = g.size
    def flat(box):
        px = g.crop(box).getextrema()
        return px[1] < 18 or px[0] > 240
    t, b, l, r = 0, H, 0, W
    while t < H // 2 and flat((0, t, W, t + 1)): t += 1
    while b > H // 2 and flat((0, b - 1, W, b)): b -= 1
    while l < W // 2 and flat((l, t, l + 1, b)): l += 1
    while r > W // 2 and flat((r - 1, t, r, b)): r -= 1
    return im.crop((l, t, r, b)) if (t or l or b < H or r < W) else im


def cover(im, w, h):
    return ImageOps.fit(trim_bars(im.convert('RGB')), (w, h), Image.LANCZOS)


def rrect(d, box, r, fill):
    d.rounded_rectangle(box, r, fill=fill)


def tag(d, t, x, col):
    f = font('Black', 40)
    w = d.textlength(t, font=f) + 52
    rrect(d, (x, 28, x + w, 92), 8, col)
    d.text((x + 26, 75), t, font=f, fill='white', anchor='ls')


def bar(img, c):
    d = ImageDraw.Draw(img)
    d.rectangle((0, 900, 1080, 1080), fill=c['dark'])
    p = c['from']
    f = font('Black', 46)
    w = d.textlength(p, font=f) + 52
    bs = 52  # long business names shrink so they never run under the price tag
    while bs > 28 and d.textlength(c['biz'], font=font('ExtraBold', bs)) > 1080 - 44 - w - 44 - 30:
        bs -= 2
    d.text((44, 975), c['biz'], font=font('ExtraBold', bs), fill='white', anchor='ls')
    d.text((44, 1030), c['town'], font=font('Medium', 32), fill=(235, 238, 242), anchor='ls')
    rrect(d, (1080 - 44 - w, 952, 1080 - 44, 1034), 12, c['accent'])
    d.text((1080 - 44 - w + 26, 1010), p, font=f, fill=c['dark'], anchor='ls')


def split_img(b, a, c):
    img = Image.new('RGB', (1080, 1080), '#e6e1d6')
    img.paste(cover(b, 540, 900), (0, 0))
    img.paste(cover(a, 540, 900), (540, 0))
    d = ImageDraw.Draw(img)
    d.rectangle((537, 0, 543, 900), fill='white')
    tag(d, 'BEFORE', 28, '#c0392b')
    tag(d, 'AFTER', 568, '#1e8e3e')
    bar(img, c)
    return img


def single(im, label, col, c):
    img = Image.new('RGB', (1080, 1080), '#e6e1d6')
    img.paste(cover(im, 1080, 900), (0, 0))
    d = ImageDraw.Draw(img)
    tag(d, label, 28, col)
    bar(img, c)
    return img


def end_card(c):
    img = Image.new('RGB', (1080, 1080), c['dark'])
    d = ImageDraw.Draw(img)
    d.text((540, 330), c['kicker'], font=font('Black', 44), fill=c['accent'], anchor='ms')
    bf = 92
    while d.textlength(c['biz'], font=font('Black', bf)) > 980:
        bf -= 4
    d.text((540, 450), c['biz'], font=font('Black', bf), fill='white', anchor='ms')
    d.text((540, 620), c['from'], font=font('Black', 120), fill=c['accent'], anchor='ms')
    d.text((540, 780), 'Message me to book', font=font('Bold', 54), fill='white', anchor='ms')
    d.text((540, 850), 'Pick your time, save 5%', font=font('Medium', 38), fill=(205, 210, 218), anchor='ms')
    return img


def make_video(frames, out):
    """frames: list of (PIL image, seconds). 1080 square, subtle zoom, crossfades."""
    tmp = tempfile.mkdtemp()
    ins, parts = [], []
    for i, (im, sec) in enumerate(frames):
        p = os.path.join(tmp, '%d.png' % i)
        im.save(p)
        ins += ['-loop', '1', '-t', str(sec + 0.5), '-i', p]
        n = int((sec + 0.5) * 30)
        parts.append('[%d:v]scale=1188:1188,zoompan=z=\'min(zoom+0.0007,1.06)\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d=%d:s=1080x1080:fps=30,format=yuv420p,setsar=1[v%d]' % (i, n, i))
    chain, last, t = [], 'v0', 0
    for i in range(1, len(frames)):
        t += frames[i - 1][1]
        chain.append('[%s][v%d]xfade=transition=fade:duration=0.5:offset=%.2f[x%d]' % (last, i, t, i))
        last = 'x%d' % i
    fc = ';'.join(parts + chain)
    cmd = ['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', fc, '-map', '[%s]' % last,
           '-t', str(sum(s for _, s in frames)), '-c:v', 'libx264', '-crf', '24', '-preset', 'medium',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    shutil.rmtree(tmp)


def icon(c, size, out):
    img = Image.new('RGB', (size, size), c['dark'])
    d = ImageDraw.Draw(img)
    letter = c['biz'][0].upper()
    d.text((size / 2, size / 2), letter, font=font('Black', int(size * .62)), fill=c['accent'], anchor='mm')
    img.save(out)


# ---------- build ----------
def build(s, root, shot=True):
    trades = json.load(open(os.path.join(HERE, 'trades.json')))
    tk = pick_trade(trades, s)
    tr = trades[tk]
    first = (s.get('first') or s['name'].split()[0]).strip().title()
    biz = s.get('biz') or "%s's %s" % (first, tr['label'])
    towns = s.get('towns') or [s.get('town', 'your area')]
    town = towns[0]
    slug = s.get('slug') or pick_slug(root, biz, town, s.get('listingUrl') or s['name'])
    dark, accent = s.get('dark') or tr['dark'], s.get('accent') or tr['accent']
    if s.get('tagline'):
        tr = dict(tr, tagline=s['tagline'])
    jobs = [list(j) for j in tr['jobs']]
    local_rates(jobs, s.get('local_prices') or [])
    price = s.get('price')
    if s.get('jobs'):  # his real menu off his ad (Bo 12/20: make it unmistakably his)
        jobs = [[j[0], j[1], int(j[2] or 0)] + (['priced'] if j[2] else []) for j in s['jobs']]
        price = None
    if price:  # his ad's price goes on the job it fits best, and that job leads
        import math
        best = min(range(len(jobs)), key=lambda i: abs(math.log(price / jobs[i][2])))
        if .4 <= price / jobs[best][2] <= 2.5:
            jobs[best][2] = int(price)
            jobs[best].append('priced')  # his real price shows, even on a free-estimate job
            jobs.insert(0, jobs.pop(best))
    p0 = jobs[0][2]
    phone = s.get('phone') or ''
    preview = not phone
    out = os.path.join(root, 'b', slug)
    if os.path.isdir(out):
        shutil.rmtree(out)
    shutil.copytree(os.path.join(HERE, 'tpl'), out)
    noun = tr['noun']
    jobword = 'One %s job' % tr['label'].lower().replace('&', 'or')
    n = p0 // 27
    pays = '%s pays for it %d times over.' % (jobword, n) if n >= 2 else (
        '%s pays for it.' % jobword if n == 1 else 'Two jobs pay for it.')
    covers = '%s covers it.' % jobword if p0 >= 77 else 'A couple of jobs cover it.'

    # photos
    ph = s.get('photos') or {}
    if isinstance(ph, list):
        ph = {'before': ph[0], 'after': ph[1]} if len(ph) >= 2 else ({'after': ph[0]} if ph else {})
    c = {'dark': dark, 'accent': accent, 'biz': biz, 'town': ' · '.join(towns[:2]),
         'from': 'From ' + usd(p0), 'kicker': ('%s · %s' % (tr['label'], town)).upper()}
    have_ba = 'before' in ph and 'after' in ph
    hero_photo = s.get('hero') or ph.get('after') or ph.get('before')
    if hero_photo:
        hw, hh = (780, 580) if s.get('hero') else (960, 500)  # his own banner: phone-shaped so nothing important is cut
        cover(Image.open(hero_photo), hw, hh).save(os.path.join(out, 'work.jpg'), quality=85)
    if have_ba:
        b, a = Image.open(ph['before']), Image.open(ph['after'])
        ba = split_img(b, a, c)
        ba.save(os.path.join(out, 'done', 'before-after.jpg'), quality=90)
        ba.resize((300, 300)).save(os.path.join(out, 'done', 'ba.jpg'), quality=80)
        make_video([(single(b, 'BEFORE', '#c0392b', c), 3), (single(a, 'AFTER', '#1e8e3e', c), 3),
                    (ba, 4), (end_card(c), 5)], os.path.join(out, 'done', 'video.mp4'))
        end_card(c).resize((300, 300)).save(os.path.join(out, 'done', 'poster.jpg'), quality=80)

    # icons + manifest
    icon(c, 180, os.path.join(out, 'icon-180.png'))
    icon(c, 512, os.path.join(out, 'icon-512.png'))
    short = "%s's" % first
    json.dump({'name': biz, 'short_name': short, 'start_url': './', 'display': 'standalone',
               'background_color': '#f4f1ea', 'theme_color': dark,
               # Read by api/app.js when he buys the $70 kit: the Kickstart plan builder needs his trade and town.
               'pm': {'first': first, 'trade': PLAN_TRADE.get(tk, 'other'), 'service': tr['label'], 'town': town},
               'icons': [{'src': 'icon-180.png', 'sizes': '180x180', 'type': 'image/png'},
                         {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'}]},
              open(os.path.join(out, 'manifest.json'), 'w'))

    # app page
    r, g, bl = rgb(dark)
    # Bo 1/2/27: banner is always our premium trade photo + their name; we no longer put their ad photos in the banner
    if hero_photo and not os.path.exists(os.path.join(root, 'b', 'shared', 'hero', tk + '.jpg')):
        herobg, heroicon = 'url(work.jpg) center/cover', ''
    elif os.path.exists(os.path.join(root, 'b', 'shared', 'hero', tk + '.jpg')):
        # premium trade banner (OpenArt, Bo 12/16: emoji looked cheesy)
        herobg, heroicon = '%s url(../shared/hero/%s.jpg) center 40%%/cover' % (dark, tk), ''
    else:
        herobg = 'linear-gradient(135deg,%s 0%%,%s 140%%)' % (dark, accent)
        heroicon = '<div class="hi">%s</div>' % tr['emoji']
    if s.get('logo'):  # his own brand on the banner (Bo 12/20: they must see it's really theirs)
        lg = Image.open(s['logo']).convert('RGB')
        lg.thumbnail((640, 280), Image.LANCZOS)
        lg.save(os.path.join(out, 'logo.jpg'), quality=90)
        heroicon = '<div class="lg"><img src="logo.jpg" alt=""></div>'
    strip = sheet = css = ''
    if preview:
        strip = ('<div class="demo">👋 This is your business phone app, %s. Built from your ad, nothing to download. Try booking yourself.'
                 '<a class="backbig" href="get/">Make it mine today, $27 →</a></div>') % E(first)
        sheet = ('<div class="ok" id="pv"><div class="ck">📲</div><h2>This is what your customers see.</h2>'
                 '<p>When they tap this, a text with the job, day, time and address goes straight to '
                 '<span class="w">your phone</span>.</p><p>No phone tag. No back and forth. Booked.</p>'
                 '<a class="pvgo" href="get/">Make it mine today. $27 one time</a>'
                 '<button onclick="document.getElementById(\'pv\').classList.remove(\'show\')">Keep looking</button></div>')
    css = ('.hi{position:absolute;right:18px;top:14px;font-size:84px;opacity:.9;z-index:2}'
           '.lg{position:absolute;left:14px;top:14px;z-index:2;background:#fff;border-radius:14px;padding:8px 10px;'
           'box-shadow:0 6px 18px rgba(0,0,0,.35);max-width:62%%}.lg img{display:block;width:100%%;max-height:96px;object-fit:contain}'
           '.pvgo{display:block;margin-top:24px;background:%s;color:%s;font-weight:900;font-size:19px;'
           'border-radius:14px;padding:16px 22px;text-decoration:none}' % (accent, dark))
    app = open(os.path.join(out, 'index.html')).read()
    app = app.replace('#0f1c2e', dark).replace('#f5b301', accent).replace('rgba(15,28,46,', 'rgba(%d,%d,%d,' % (r, g, bl))
    jobsjs = json.dumps([[j[0], j[1], j[2]] for j in jobs])
    bk = dict(tr.get('booking', {}))  # size question, how often, photo tip, 2nd address, per-job flags
    if s.get('jobs'):
        bk.pop('size', None)  # his own package prices already set the size
    flag = {j[0]: f for j, f in zip(tr['jobs'], bk.get('flags', []))}
    bk['flags'] = [flag.get(j[0], '').replace('e', '') if 'priced' in j[3:] else flag.get(j[0], '') for j in jobs]
    if s.get('jobs'):  # his own menu: a job with no price on his ad = free estimate
        bk['flags'] = ['e' if not j[2] else '' for j in jobs]
    app = fill(app, {
        'BIZ': E(biz), 'SHORT': E(short), 'DARK': dark, 'CSSVARS': css, 'HEROBG': herobg, 'STRIP': strip,
        'HEROICON': heroicon, 'TOWNS': E(' · '.join(towns[:3])), 'TAGLINE': E(tr['tagline']),
        'TRUST': ''.join('<span>%s</span>' % E(t) for t in tr['trust']), 'ASK': E(tr['ask']),
        'FIRST': E(first), 'SLUGJS': json.dumps(slug), 'PHONEJS': json.dumps(phone), 'FIRSTJS': json.dumps(first), 'JOBSJS': jobsjs, 'TRADEJS': json.dumps(bk, ensure_ascii=False),
        'PREVIEWSHEET': sheet})
    open(os.path.join(out, 'index.html'), 'w').write(app)

    # sales page
    th1 = '<img src="../done/poster.jpg">' if have_ba else '<div class="ic">🎬</div>'
    th2 = '<img src="../done/ba.jpg">' if have_ba else '<div class="ic">📸</div>'
    p = os.path.join(out, 'get', 'index.html')
    plural = json.load(open(os.path.join(HERE, 'plurals.json'))).get(tk, tr['label'].lower() + ' pros')
    patch(p, {'FIRST': E(first), 'GETSTRIP': '', 'PAYS': E(pays), 'SLUG': slug, 'VTRADE': tk,
              'PLURAL': E(plural), 'TOWN': E(town.split(' (')[0].strip()),
                                             'THUMB1': th1, 'THUMB2': th2})
    p = os.path.join(out, 'yes', 'index.html')
    patch(p, {'AGUY': E(tr['guy']), 'TOWN': E(town), 'ASKPOST': E(tr['post']),
                                             'COVERS': E(covers)})

    # buyer kit
    link = 'booktoppro.com/' + slug
    if have_ba:
        ready = '<h4>First, save your photos</h4><p class="why">Your first video ad and before + after picture are ready. Tap <b>Save video</b> and <b>Save before + after</b> to put them on your phone. You\'ll add them to your listing in a minute.</p><div class="thumbs"><video src="video.mp4" muted autoplay loop playsinline></video><img src="before-after.jpg"></div><div class="acts"><a class="btn" href="video.mp4" download>Save video</a><a class="btn" href="before-after.jpg" download>Save before + after</a></div>'
    else:
        ready = '<h4>First, get your photos</h4><p class="why">Pick 2 photos of one job you did: one from before you started and one after you finished. We recommend real photos of your own work, because they build the most trust. Just starting out? Sample pictures are fine for now. Swap in your real ones as soon as you have them. Then tap <a href="#mk">Make your video + before &amp; after</a> below. It turns them into your video ad and your before + after picture right on your phone, ready to save.</p><div class="tip">No photos yet? You can still post the listing now with any photos you have, and add the new ones later.</div>'
    desc = '%s %s. Price before I start.\n%s from %s. %s from %s.\nServing %s.\nMessage me to book. Book online and save 5%%.' % (
        tr['tagline'], tr['trust'][0], jobs[0][0], usd(jobs[0][2]), jobs[1][0], usd(jobs[1][2]), ', '.join(towns[:3]))
    p = os.path.join(out, 'done', 'index.html')
    hk = tr.get('hook') or [tr['tagline'], '', 'Book Online']
    srv = ', '.join(towns[:3])
    jl = '\n'.join('\u2022 %s: %s' % (j[0], 'from ' + usd(j[2]) if j[2] else 'free estimate') for j in jobs[:3])
    tl = tr['trust'][0] + '.' if not re.search('price before', tr['trust'][0], re.I) else ''
    ask = "Message me and I'll send my booking link. Book online and save 5%."
    ads = [
        {'n': 'Fix their problem', 't': '%s \u00b7 %s \u00b7 %s' % (tr['label'], town, hk[2]),
         'd': '%s %s\n\n%s\n\n%sPrice before I start.\nServing %s.\n%s' % (hk[0], hk[1], jl, tl + ' ' if tl else '', srv, ask)},
        {'n': 'Price up front', 't': ('%s from %s \u00b7 %s' % (tr['label'], usd(p0), town)) if p0 else '%s \u00b7 %s \u00b7 Free Estimates' % (tr['label'], town),
         'd': 'Straight prices. No surprises.\n%s\n\nYou get the price before I start. %s\nServing %s.\n%s' % (jl, tl, srv, ask)},
        {'n': 'Easy booking', 't': '%s \u00b7 %s \u00b7 Save 5%% Online' % (tr['label'], town), 'd': desc},
    ]
    maker = json.dumps({'slug': slug, 'biz': biz, 'town': c['town'], 'price': c['from'], 'kicker': c['kicker'], 'dark': dark, 'accent': accent})
    patch(p, {'MAKERJS': maker,
        'FIRST': E(first), 'SLUG': slug, 'READY': ready, 'AGUY': E(tr['guy']),
        'LTITLE': E('%s · %s · Save 5%% Online' % (tr['label'], town)), 'LDESC': E(desc),
        'ADSJSON': E(json.dumps(ads)),
        'AUTO': E('Yes! %s from %s. Pick your time here and save 5%%: %s' % (jobs[0][0], usd(p0), link)),
        'BIO': E('%s, %s. Book here: %s' % (tr['label'], town, link))})

    if shot:
        js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();"
              "const p=await b.newPage({viewport:{width:400,height:620}});await p.goto('file://%s/index.html');"
              "await p.evaluate(()=>{var d=document.querySelector('.demo');if(d)d.remove()});"
              "await p.waitForTimeout(600);await p.screenshot({path:'%s/get/app.jpg',type:'jpeg',quality:80});"
              "await b.close()})()") % (os.path.abspath(out), os.path.abspath(out))
        subprocess.run(['node', '-e', js], check=True)
        from card import make_card
        make_card(os.path.join(out, 'get', 'app.jpg'), biz, os.path.join(out, 'get', 'card.jpg'))
    return slug, tk


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('seller')
    ap.add_argument('--root', default='.')
    ap.add_argument('--no-shot', action='store_true')
    a = ap.parse_args()
    slug, tk = build(json.load(open(a.seller)), a.root, not a.no_shot)
    print(slug, tk)
