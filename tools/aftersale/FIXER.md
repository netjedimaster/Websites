# After-sale fixer (Claude routine, rung by api/aftersale.js)

Bo 1/2/27: "If it fails I want you to fix it." When a $27 app sale fails its after-sale check twice
(10 minutes apart), api/aftersale.js rings this routine with one line:

    Broken app sale. slug=<slug> | session=cs_... | broken=<what broke> | ok=<what works>

Your job: make that buyer's paid app work again, put the fix live, and stop. The cron checks again every
10 minutes and texts Bo "FIXED" when every step passes, or "needs you" after 2 hours. You never text anyone.

## What each failure usually means
- "app page did not open": booktoppro.com/<slug>/ is not 200. Look at b/<slug>/index.html and vercel.json rewrites. A build or deploy broke.
- "app is NOT switched on" / "booking phone is X, he paid with Y": /api/app?do=phone&a=<slug>&f=1 is empty or wrong. Look at owner() and do=phone in api/app.js (Stripe search by metadata slug). Do not change the buyer's saved edits (ed_*) by hand.
- "setup link does NOT open": booktoppro.com/<slug>/setup-<code> should 302 to /<slug>/done/?s=cs_... and that page should be 200. See setupUrl/setupCode in api/_plan.js and do=setup in api/app.js, and b/<slug>/done/.
- "edit page does NOT open": b/<slug>/edit/index.html and do=edit in api/app.js.
- "sale did NOT reach HighLevel": the server already resent it once. If still broken it is an env or HighLevel problem, not code: leave it for a person.

## Rules
1. Repo netjedimaster/websites. Branch claude/fix-sale-<slug>, smallest change that fixes it, PR, merge when the change only touches what is needed to make paid apps work. Vercel deploys main.
2. Never change prices, offers, refunds, or any wording a customer reads (texts, emails, page copy). Never message, text or email the buyer or anyone. Never print or commit the buyer's phone, email or name.
3. Never touch PLAN_SECRET, env vars, Stripe data, or HighLevel. If the fix needs one of those, stop: the cron will tell Bo after 2 hours.
4. After the merge, wait for the deploy and confirm the broken URL works with curl. If it does not, try once more, then stop.
5. If many apps break the same way, fix the shared cause (template, api), not just this app.
