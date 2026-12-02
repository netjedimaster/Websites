# Websites

Website mock-ups built by Phyllena Management LLC.

- `g-menswear/` – G Menswear (Carolina Mall, Concord NC). `index.html` is the website mock-up; `scorecard.html` is the Local Authority Scorecard audit.

## Kickoff plans (/k/)

`/k/<slug>` is a client's one-page kickoff checklist for Neighborhood Authority or Whole Town: onboarding form, Facebook profile privacy, Facebook business page, Nextdoor page (Neighborhood Authority only), past customer list, truck count, and (Whole Town only) Google access and local links. Steps tick off and save on the client's phone.

To add a client, copy `k/c/sample-na-7q4x.js` to `k/c/<name>-<4 random chars>.js` and fill in `first`, `biz`, `town`, `st`, `area`, `trade_line`, `tier` (`na` or `wt`) and `form_url` (their HighLevel onboarding form link, or blank). The random ending is what keeps the link private, so never use a bare name. Send them `https://go.phyllenamanagement.com/k/<name>-<chars>`.

## Direct payment links (owners who skip the $97 plan)

Phyllena sends these after the sales call. No person-link needed.

- Neighborhood Authority setup ($397): https://go.phyllenamanagement.com/api/checkout?o=na
- Neighborhood Authority monthly ($297/mo, send on launch day): https://go.phyllenamanagement.com/api/checkout?o=na-monthly
- Whole Town setup ($697): https://go.phyllenamanagement.com/api/checkout?o=wt
- Whole Town monthly ($497/mo, send on launch day): https://go.phyllenamanagement.com/api/checkout?o=wt-monthly

$97 buyers upgrade from their own plan page: setup is $300 within 14 days of buying (30 days for plans bought before Dec 1 2026), then $397.

## Whole Town monthly map (/m/)

`/m/<slug>` is a Whole Town client's monthly report: results, progress since last month, a street map of their Google rank at 4 search spots vs their closest competitors, and next month's focus. Data lives in `m/c/<slug>.js`; how to run the kickoff check and the monthly update is in `m/RUN.md`. Sample: https://go.phyllenamanagement.com/m/sample-concord-cleaning-7k2p
