#!/usr/bin/env python3
"""Build booking apps for new side-hustle leads straight from the Operations Desk.

Usage:
  python3 tools/bookapp/batch.py prospects.json [--map app-urls.json] [--no-shot]

prospects.json = desk prospects, either db_query lines/objects ({"id":..., "data":{...}})
or plain dicts with an "id" field. Only side leads (maturity "side") with no appUrl yet
and status "new" are built. Everyone else is skipped.

Each app: name, trade, town from the card, the seller's own ad price (price/adPrice field,
or "$N listed" in research when hasPrice is true), and rivalPrices as local_prices so the
jobs use the local going rate (median, never the top).

Prints {"<lead id>": "https://booktoppro.com/<slug>/", ...} and merges it into --map.
The caller then commits b/<slug>/ + tools/bookapp/sellers.json to main and writes
appUrl on each desk card.
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build import build  # noqa: E402

PLACEHOLDER = {0, 1, 123, 1234, 12345}


def load(path):
    txt = open(path).read().strip()
    rows = []
    try:
        j = json.loads(txt)
        rows = j if isinstance(j, list) else j.get('docs', [j])
    except ValueError:
        for line in txt.splitlines():
            i = line.find('{')
            if i < 0:
                continue
            try:
                rows.append(json.loads(line[i:]))
            except ValueError:
                pass
    out = []
    for r in rows:
        d = dict(r.get('data') or r)
        d['id'] = r.get('id') or d.get('id')
        if d['id']:
            out.append(d)
    return out


def ad_price(p):
    for k in ('price', 'adPrice'):
        v = p.get(k)
        if isinstance(v, (int, float)) and v not in PLACEHOLDER and v >= 20:
            return int(v)
    if p.get('hasPrice') is False:
        return None
    for line in p.get('research') or []:
        m = (re.search(r'\$(\d[\d,]*)\s*(listed|price|flat|and up|\+)', str(line), re.I)
             or re.search(r'price:?\s*\$(\d[\d,]*)', str(line), re.I))
        if m:
            v = int(m.group(1).replace(',', ''))
            if v not in PLACEHOLDER and v >= 20:
                return v
    return None


def rivals(p):
    out = []
    for v in p.get('rivalPrices') or []:
        try:
            v = float(v)
        except (TypeError, ValueError):
            continue
        if v >= 20 and int(v) not in PLACEHOLDER:
            out.append(v)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('prospects')
    ap.add_argument('--root', default=os.path.abspath(os.path.join(HERE, '..', '..')))
    ap.add_argument('--map', help='lead id -> app URL json file to merge into')
    ap.add_argument('--no-shot', action='store_true')
    ap.add_argument('--any-status', action='store_true', help='also build for leads past "new" (repliers moved to the app pitch)')
    a = ap.parse_args()

    done = json.load(open(a.map)) if a.map and os.path.exists(a.map) else {}
    built, skipped = {}, []
    for p in load(a.prospects):
        pid = p['id']
        if p.get('maturity') != 'side' or p.get('appUrl') or pid in done or (p.get('status', 'new') != 'new' and not a.any_status):
            continue
        if not (p.get('name') and p.get('trade')):
            skipped.append((pid, 'no name or trade'))
            continue
        town = p.get('town') or p.get('searchCity') or 'your area'
        s = {'name': p['name'], 'trade': p['trade'], 'towns': [town],
             'listingUrl': p.get('listingUrl') or pid}
        pr = ad_price(p)
        if pr:
            s['price'] = pr
        rp = rivals(p)
        if rp:
            s['local_prices'] = rp
        try:
            slug, tk = build(s, a.root, not a.no_shot)
        except Exception as e:  # one bad lead never stops the batch
            skipped.append((pid, repr(e)[:200]))
            continue
        built[pid] = 'https://booktoppro.com/%s/' % slug
        print('built', pid, '->', slug, '(%s, price %s, %d rival prices)' % (tk, pr, len(rp)), file=sys.stderr)

    if a.map and built:
        cur = json.load(open(a.map)) if os.path.exists(a.map) else {}
        cur.update(built)
        json.dump(cur, open(a.map, 'w'), indent=1)
    for pid, why in skipped:
        print('skipped', pid, why, file=sys.stderr)
    print(json.dumps(built, indent=1))


if __name__ == '__main__':
    main()
