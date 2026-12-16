# Booking app builder

`python3 tools/bookapp/build.py seller.json` writes `b/<slug>/` (served at booktoppro.com/<slug>/).

- tpl/ = Benjamin's app, sales, pay, $77 and buyer-kit pages with {{PLACEHOLDERS}}.
- trades.json = per-trade jobs, prices, words and default colors (14 trades). "booking" per trade: size question (price multiplier), how often (flag r), photo tip, second address (moving), per-job flags: e = free estimate, m = morning start only, h = start by noon. Every app also gets a "Something else" job (customer types the job, price = quote).
- No phone in seller.json = preview: top strip + Book button shows "Make it mine. $27".
- 2 ad photos (before, after) = 15s video ad + before/after made into done/.
- Shared videos live in b/shared/ (how.mp4, oto.mp4).
- tools/ is in .vercelignore, so none of this is served.
