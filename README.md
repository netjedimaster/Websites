# Websites

Website mock-ups built by Phyllena Management LLC.

- `g-menswear/` – G Menswear (Carolina Mall, Concord NC). `index.html` is the website mock-up; `scorecard.html` is the Local Authority Scorecard audit.

## Kickoff plans (/k/)

`/k/<slug>` is a client's one-page kickoff checklist for Neighborhood Authority or Whole Town: onboarding form, Facebook profile privacy, Facebook business page, Nextdoor page (Neighborhood Authority only), past customer list, truck count, and (Whole Town only) Google access and local links. Steps tick off and save on the client's phone.

To add a client, copy `k/c/sample-na-7q4x.js` to `k/c/<name>-<4 random chars>.js` and fill in `first`, `biz`, `town`, `st`, `area`, `trade_line`, `tier` (`na` or `wt`) and `form_url` (their HighLevel onboarding form link, or blank). The random ending is what keeps the link private, so never use a bare name. Send them `https://go.phyllenamanagement.com/k/<name>-<chars>`.
