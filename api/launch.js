// GET  /api/launch?pi=<setup payment>&t=<code>  ->  Phyllena's launch-day page: who it is and exactly what will be charged.
// POST /api/launch?pi=<setup payment>&t=<code>  ->  charges the card saved at setup and starts the monthly plan.
// The link comes to Phyllena in the setup alert (launch_url from api/stripe-webhook.js). Tap it the day the client's texting number is live.
// NA: $297 a month (+ the other $150 of setup if they paid the $150 split). WT: $497 a month. Charging twice is blocked.
// If the card fails, the page gives the old pay link to text the client instead.
const crypto = require('crypto');
const { launchKey, siteUrl, buyerName } = require('./_plan');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

async function stripe(method, path, form, idem) {
  const headers = { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` };
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  if (idem) headers['Idempotency-Key'] = idem;
  const r = await fetch(STRIPE + path, { method, headers, body: form ? form.toString() : undefined });
  const j = await r.json();
  if (!r.ok) { const e = new Error((j && j.error && j.error.message) || 'Stripe ' + r.status); e.code = j && j.error && (j.error.decline_code || j.error.code); throw e; }
  return j;
}
// One Stripe product per thing we bill, found by its key or made once.
async function product(key, name) {
  try {
    const q = encodeURIComponent(`metadata['pm_key']:'${key}'`);
    const j = await stripe('GET', `/v1/products/search?query=${q}&limit=1`);
    if (j.data && j.data[0]) return j.data[0].id;
  } catch (e) { /* make one below */ }
  const f = new URLSearchParams({ name, 'metadata[pm_key]': key });
  return (await stripe('POST', '/v1/products', f, 'product-' + key)).id;
}
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (c) => '$' + (c / 100).toLocaleString('en-US');

module.exports = async (req, res) => {
  const q = req.query || {};
  const pi = String(q.pi || '');
  const t = String(q.t || '').toLowerCase();
  const page = (title, body, code) => {
    res.statusCode = code || 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex');
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:32px auto;padding:0 16px;line-height:1.6;color:#2b2530;background:#fff"><h1 style="color:#173663;font-size:26px">${esc(title)}</h1>${body}</body></html>`);
  };
  let ok = false;
  try { ok = /^pi_[A-Za-z0-9]{10,100}$/.test(pi) && /^[a-f0-9]{16}$/.test(t) && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(launchKey(pi))); } catch (e) { ok = false; }
  if (!ok) return page('Link not valid', '<p>This launch link is not right. Use the link from the setup alert.</p>', 403);

  let P;
  try { P = await stripe('GET', `/v1/payment_intents/${pi}?expand[]=customer`); } catch (e) { return page('Could not reach Stripe', `<p>${esc(e.message)}. Try again in a minute.</p>`, 502); }
  const m = P.metadata || {};
  const C = P.customer && typeof P.customer === 'object' ? P.customer : null;
  const offer = m.offer || '';
  if (P.status !== 'succeeded' || !/^(setup|na-setup|wt-setup)$/.test(offer)) return page('Not a setup payment', '<p>This payment is not a paid setup, so there is nothing to launch.</p>', 400);
  const tier = offer === 'wt-setup' ? 'wt' : 'na';
  const monthlyCents = tier === 'wt' ? 49700 : 29700;
  const half = offer === 'setup' && P.amount === 15000;
  const todayCents = monthlyCents + (half ? 15000 : 0);
  const slug = m.slug || '';
  let biz = '';
  try { if (slug) biz = (require('fs').readFileSync(require('path').join(__dirname, '_data', 'b', slug + '.js'), 'utf8').match(/"biz":\s*"([^"]{1,80})"/) || [])[1] || ''; } catch (e) { biz = ''; }
  const who = [C && C.name, biz].filter(Boolean).join(', ') || (C && C.email) || 'this client';
  const plan = tier === 'wt' ? 'Whole Town' : 'Neighborhood Authority';
  const site = siteUrl(req);
  const fallback = slug && tier === 'na' ? `${site}/api/checkout?b=${encodeURIComponent(slug)}&o=monthly` : `${site}/api/checkout?o=${tier}-monthly`;

  // Already live? Never charge twice.
  if (C) {
    try {
      const subs = await stripe('GET', `/v1/subscriptions?customer=${C.id}&status=all&limit=20`);
      const live = (subs.data || []).find((x) => /^(active|trialing|past_due|incomplete)$/.test(x.status));
      if (live) return page('Already live', `<p>${esc(who)} already has a ${esc(plan)} monthly plan (${esc(live.status)}). Nothing was charged.</p>`);
    } catch (e) { return page('Could not reach Stripe', `<p>${esc(e.message)}. Try again in a minute.</p>`, 502); }
  }
  const pm = typeof P.payment_method === 'string' ? P.payment_method : P.payment_method && P.payment_method.id;
  const noCard = !C || !pm;

  if (req.method !== 'POST') {
    if (noCard) return page('No saved card', `<p>${esc(who)} paid setup before we started saving cards, or paid with a method that can't be saved. Text them this link to start their plan:</p><p style="word-break:break-all"><a href="${esc(fallback)}">${esc(fallback)}</a></p>`);
    return page(`Launch ${who}`, `<p>Tap this only when their texting number is live and their site is up.</p>
<div style="background:#f4f6fb;border-radius:14px;padding:14px 16px;margin:14px 0"><b>Charges today: ${money(todayCents)}</b><br>${half ? `The other $150 of setup + first ${money(monthlyCents)} month` : `First ${money(monthlyCents)} month`} of ${esc(plan)}.<br>Then ${money(monthlyCents)} every month, same day. Card on file from setup.</div>
<p>Text them first: "Your system is live today. Your ${money(todayCents)} goes through this afternoon."</p>
<form method="post"><button style="font:700 17px system-ui;background:#c83266;color:#fff;border:0;border-radius:12px;padding:14px 20px;width:100%">Charge ${money(todayCents)} and start the plan</button></form>`);
  }
  if (noCard) return page('No saved card', `<p>Text them this link instead:</p><p style="word-break:break-all">${esc(fallback)}</p>`, 400);

  // Charge it.
  let sub;
  try {
    const monthlyProduct = await product(tier + '-monthly', `${plan} monthly`);
    const f = new URLSearchParams();
    f.set('customer', C.id);
    f.set('default_payment_method', pm);
    f.set('items[0][price_data][currency]', 'usd');
    f.set('items[0][price_data][unit_amount]', String(monthlyCents));
    f.set('items[0][price_data][recurring][interval]', 'month');
    f.set('items[0][price_data][product]', monthlyProduct);
    if (half) {
      f.set('add_invoice_items[0][price_data][currency]', 'usd');
      f.set('add_invoice_items[0][price_data][unit_amount]', '15000');
      f.set('add_invoice_items[0][price_data][product]', await product('na-setup-second-half', 'Neighborhood Authority setup, second half'));
      f.set('metadata[setup_second_half]', '1');
    }
    f.set('payment_behavior', 'error_if_incomplete');
    f.set('off_session', 'true');
    f.set('metadata[slug]', slug);
    f.set('metadata[offer]', tier === 'wt' ? 'wt-monthly' : slug ? 'monthly' : 'na-monthly');
    f.set('metadata[launched_from]', pi);
    sub = await stripe('POST', '/v1/subscriptions', f, 'launch-' + pi);
  } catch (e) {
    console.error('launch charge failed', pi, e.message);
    return page('Card did not go through', `<p>Stripe said: ${esc(e.message)}</p><p>Nothing was charged. Text ${esc(who)} this link so they can pay with another card:</p><p style="word-break:break-all"><a href="${esc(fallback)}">${esc(fallback)}</a></p>`, 402);
  }

  // Same "launch" hand-off to HighLevel as a paid monthly checkout (their "you're live" text and email).
  if (process.env.GHL_WEBHOOK_URL) {
    const nm = buyerName({ name: (C && C.name) || '' }, {}, slug);
    const payload = {
      event: tier === 'wt' ? 'wt_monthly_started' : 'na_monthly_started', offer: 'launch', offer_detail: tier === 'wt' ? 'wt-monthly' : 'monthly', tier,
      slug, zip: m.zip || '', trade: m.trade || '', name: nm.name, first_name: nm.first, email: (C && C.email) || '', phone: (C && C.phone) || '',
      amount: todayCents / 100, monthly_price: monthlyCents / 100, launch_note: '', plan_url: '', jobs_url: '', upgrade_url: '', launch_url: '',
      source: 'launch', biz: biz || 'your business', service: '', town: '', tag: tier === 'wt' ? 'wt-monthly-paid' : 'na-monthly', stripe_session: sub.id,
    };
    try { const r = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); if (!r.ok) console.error('GHL launch hand-off failed', r.status); } catch (e) { console.error('GHL launch hand-off error', e.message); }
  }
  return page('Charged. They are live.', `<p>${money(todayCents)} went through for ${esc(who)}. ${esc(plan)} is now ${money(monthlyCents)} a month on the same card. Their "you're live" text and email are on the way.</p>`);
};
