# Booking app builder

`python3 tools/bookapp/build.py seller.json` writes `b/<slug>/` (served at booktoppro.com/<slug>/).

- tpl/ = Benjamin's app, sales, pay, $77 and buyer-kit pages with {{PLACEHOLDERS}}.
- trades.json = per-trade jobs, prices, words and default colors (14 trades). "booking" per trade: size question (price multiplier), how often (flag r), photo tip, second address (moving), per-job flags: e = free estimate, m = morning start only, h = start by noon. Every app also gets a "Something else" job (customer types the job, price = quote).
- No phone in seller.json = preview: top strip + Book button shows "Make it mine. $27".
- 2 ad photos (before, after) = 15s video ad + before/after made into done/.
- Shared videos live in b/shared/ (how-<trade>.mp4 per trade key, oto.mp4).
- tools/ is in .vercelignore, so none of this is served.

## Daily: apps for new leads, cleanup (Bo 12/16)
- `python3 tools/bookapp/batch.py prospects.json --map /mnt/project-files/outreach-dashboard/app-urls.json` builds an app for every new side lead on the desk (no appUrl yet), with the seller's ad price and rivalPrices as local prices. Prints lead id -> app URL. Then commit `b/` + `tools/bookapp/sellers.json` to main and write appUrl on each desk card.
- `python3 tools/bookapp/cleanup.py prospects.json --map ...` deletes apps of leads with no reply 7+ days after sending. Never touches replied/page/call/paid leads or any app someone bought (checks /api/app?do=phone). Use `--dry` to see the list first. Clear appUrl on the cards it prints.

## Self-built apps (booktoppro.com/build/)
- b/build/ is the builder: trade, name, town, cell, hours, colors, logo, photos, prices (starter prices = going rate in his state from real Marketplace ads, api/_live/prices.json), then "Make it mine, $27".
- api/app.js do=pic uploads each photo to Stripe files; do=start saves his settings on the $27 payment (metadata c0..) and opens checkout. No files are written.
- Paid = live: middleware.js sends booktoppro.com/<slug>/ (and /yes/, /done/, /edit/, manifest) to api/_live/serve.js when b/<slug>/ has no files; api/_live/serve.js fills the same templates (api/_live/tpl, copied by `tools/bookapp/sync_live.sh`).
- Edits, phone, kit and plan work like any other app (they key off the paid $27). The HighLevel sale text/email sends his link and edit link as usual.
