#!/usr/bin/env python3
"""Delete booking apps of leads who never replied (Bo 12/16: no reply after 7 days = remove).

Usage:
  python3 tools/bookapp/cleanup.py prospects.json [--map app-urls.json] [--days 7] [--dry]

An app is removed only when ALL hold:
  - the lead has an app (appUrl on the card, or its id in --map)
  - no reply: no repliedAt, and status is not replied / page / call / paid
  - the last send (latest of sentAt / appSentAt / videoSentAt, else addedAt) is more than --days days ago
  - nobody bought it: /api/app?do=phone returns an empty phone (a buyer's app is NEVER removed)
Removes b/<slug>/ and its sellers.json entry, drops the id from --map, and prints
{"<lead id>": "<slug>"} so the caller can clear appUrl on those desk cards and commit.
"""
import argparse, datetime as dt, json, os, shutil, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from batch import load  # noqa: E402

KEEP = {'replied', 'page', 'call', 'paid'}
PROTECT = {'benjamin-x7k2', 'pros', 'sample', 'start', 'shared', 'test-handyman'}


def bought(slug):
    try:
        u = 'https://booktoppro.com/api/app?do=phone&f=1&a=' + slug
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'bookapp-cleanup'}), timeout=20) as r:
            return bool(json.load(r).get('phone'))
    except Exception:
        return True  # can't tell = keep it


def when(s):
    try:
        return dt.datetime.fromisoformat(str(s).replace('Z', '+00:00'))
    except ValueError:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('prospects')
    ap.add_argument('--root', default=os.path.abspath(os.path.join(HERE, '..', '..')))
    ap.add_argument('--map')
    ap.add_argument('--days', type=int, default=7)
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()

    m = json.load(open(a.map)) if a.map and os.path.exists(a.map) else {}
    now = dt.datetime.now(dt.timezone.utc)
    reg_p = os.path.join(HERE, 'sellers.json')
    reg = json.load(open(reg_p)) if os.path.exists(reg_p) else {}
    gone = {}
    for p in load(a.prospects):
        url = p.get('appUrl') or m.get(p['id'])
        if not url:
            continue
        slug = url.rstrip('/').split('/')[-1]
        if slug in PROTECT or not os.path.isdir(os.path.join(a.root, 'b', slug)):
            continue
        if p.get('repliedAt') or p.get('status') in KEEP:
            continue
        # clock starts at the LAST thing we sent (opener, app link or video), so a fresh
        # video push restarts the 7 days (Bo 12/19: urgency line must stay true)
        ts = [when(p.get(k)) for k in ('sentAt', 'appSentAt', 'videoSentAt', 'addedAt') if p.get(k)]
        ts = [x for x in ts if x]
        t = max(ts) if ts else None
        if not t or (now - t).days < a.days:
            continue
        if bought(slug):
            continue
        gone[p['id']] = slug
        if not a.dry:
            shutil.rmtree(os.path.join(a.root, 'b', slug))
            reg.pop(slug, None)
            m.pop(p['id'], None)
    if not a.dry and gone:
        json.dump(reg, open(reg_p, 'w'), indent=0, sort_keys=True)
        if a.map:
            json.dump(m, open(a.map, 'w'), indent=1)
    print(json.dumps(gone, indent=1))


if __name__ == '__main__':
    main()
