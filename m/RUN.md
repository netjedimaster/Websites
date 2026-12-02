# Whole Town monthly map: how to run it

Every active Whole Town client gets one report a month at
`https://go.phyllenamanagement.com/m/<slug>`. The page (`m/index.html`) draws
everything from `m/c/<slug>.js`, which holds the client's settings and one
entry per month. The newest month shows by default; `?m=2026-12` shows an
older one. Progress arrows compare each month with the one before it.

Sample: `m/c/sample-concord-cleaning-7k2p.js` (not a client, `active: false`).

## Rules for every word on the page

- Never show a competitor's prices. Not in text, not in data.
- Never mention AI. We "set up", "checked", "searched".
- Plain words a busy owner gets in one read. No marketing speak, no em dashes.
- Every number comes from the data pulled this month. Never invent a rank,
  review count or result. If something can't be checked, leave it out.
- Name competitors by their Google name. Be fair to them: say what they do,
  never trash them.
- Don't promise a rank. Say what we're doing and what we'll measure.

## Kickoff check (once, when a client signs Whole Town)

This is their "before" picture and the first entry in their file.

1. Make the slug: `<business>-<4 random letters/numbers>` (the random ending
   keeps the link private).
2. Find the client on Google Maps with Firecrawl `firecrawl-maps`
   `businesses/search` (query: business name + town). Save its `feature_id`,
   lat/lng, rating and review count.
3. Pick the search keyword (the phrase neighbors use, like "house cleaning
   service") and 4 search spots: the client's home area, plus the towns in
   their locked ZIPs and the next town they want. Give each a short id and name.
4. Run `businesses/search` with the keyword (no town name) at each spot's
   lat/lng, `limit: 10`, `include_opening_hours: false` (10 credits each).
   The position in `results` (1-10) is the rank. Not in the list = 0.
5. Pick the 4 competitors: same trade, show up in those searches, closest to
   the client. Skip chains based far away unless they rank top 3.
6. Run `businesses/rating_trend` on the client and the 4 competitors
   (5 credits each). Count reviews per calendar month for the last 6 months.
7. Build the map once: `python3 m/tools/stitch_map.py <slug> S N W E` and put
   the printed block in `client.map`.
8. Write `m/c/<slug>.js` with `client` (biz, first, town, st, trade_noun,
   avg_job, zips, spots, map, active: true) and the first month entry
   (headline "Your starting point.", results null, winning/losing, focus).
9. Open a pull request. Bo merges it, then Phyllena texts the link.

## Monthly run (1st of each month, 8 AM ET)

For each file in `m/c/` with `"active": true`:

1. Re-run step 4 (same keyword, same spots) and step 6 (same 5 businesses).
   About 65 Firecrawl credits per client. Nothing else.
2. If a competitor closed or a new one now ranks top 3 in 2+ spots, swap it in
   and say so under "losing" or "winning".
3. Results (jobs, revenue, missed calls booked, quotes won): copy from
   `m/results/<slug>/<YYYY-MM>.json` if it exists. If not, set `results: null`
   and the page shows a plain note instead. Never guess these.
4. Add a new month entry with `month`, `label` (the report month, e.g.
   "January 2027"), `covers` (the month just ended), `checked` (today's date),
   `keyword`, `biz`, `trend_months`, `results`, and:
   - `headline`: the best real win in one line (money first if results exist,
     else the biggest rank move). If nothing went up, lead with what's next.
   - `note`: 2-3 sentences from Phyllena, first name, one win, the focus.
   - `done`: what we set up or fixed this month ("Done") and what's next
     ("This week"). Only things that really happened.
   - `winning` / `losing`: 2-4 each, short bold line + one sentence.
   - `focus`: ONE pillar (Be Seen, Be Trusted or Be Chosen), whichever moves
     them most next month. A countable goal, what we do, what they do (one
     small thing), what we measure, and a one-line "coming up next".
5. Keep the file to the last 13 months.
6. Open one pull request for all clients that month, titled
   "Whole Town maps <Month YYYY>", listing each client's report link and their
   headline. Bo reviews and merges. Phyllena texts each client their link.

## Results from HighLevel (feeds the money box)

Every client sub-account is cloned from the HighLevel snapshot
"Phyllena Client - Booked Jobs Tracking". It holds:

- Pipeline **Booked Jobs**: Quote Sent > Booked > Done > Paid.
- Opportunity field **Job Source** (Missed call text back, Quote follow-up,
  Website booking, Google, Referral, Rebook, Win-back, Owner booked).
- Contact field **Last Touch**: each automation that texts someone sets it
  (first removing them from "Booked Jobs - Touch Expiry"), and it clears after
  14 days. A booking inside 14 days credits that touch; no touch = Website
  booking. Owner-entered jobs use Owner booked.
- Tags `missed-call` (every missed inbound call) and `quote-sent` (owner or
  quote form marks a quote; creates the Quote Sent card).
- Custom values **Average Job Value** and **Texting Live Date** (set both at
  launch; the date as YYYY-MM-DD the day texting goes live).

Any new automation we add for a client (Google, referral, rebook, win-back)
must stamp Last Touch the same way, or its jobs land as Website booking.

Monthly, before writing the report, for each active client read the client's
sub-account through the HighLevel API (token in the routine's environment as
`HL_TOKEN_<SLUG>`; never in the repo) and write
`m/results/<slug>/<YYYY-MM>.json` for the month just ended:

```json
{
  "jobs": 0, "revenue": 0,
  "missed_booked": 0, "missed_total": 0,
  "quotes_won": 0, "quotes_total": 0,
  "counted_jobs": ["opportunity ids"],
  "counted_missed": ["contact ids"],
  "counted_quotes": ["opportunity ids"]
}
```

- `jobs`: Booked Jobs cards now in Booked, Done or Paid (status not lost) whose
  id is not in any earlier month's `counted_jobs`. List them in `counted_jobs`.
- `revenue`: `jobs` x Average Job Value. Never actual prices.
- `missed_total`: contacts tagged `missed-call` not in an earlier
  `counted_missed`. `missed_booked`: new jobs with Job Source Missed call text
  back.
- `quotes_total`: cards that reached Quote Sent, not in an earlier
  `counted_quotes`. `quotes_won`: new jobs with Job Source Quote follow-up.
- First month for a client: count only cards created on or after Texting Live
  Date.

## 60-day guarantee check (same monthly run)

For each client whose Texting Live Date is 60+ days ago and who has not been
checked yet: add up `jobs` from every results file since that date, leaving
out Owner booked. If the total is 0, put this at the top of the monthly pull
request: "GUARANTEE: <biz> had no traced booked job in 60 days. Next month is
free." Then add `"guarantee_checked": "<date>", "guarantee_met": false` (or
true) to `m/c/<slug>.js` so it is checked once. Bo decides the credit; we
never tell the client before he does.
