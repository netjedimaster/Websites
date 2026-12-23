// booktoppro.com/<slug>/ for apps built on booktoppro.com/build/ (middleware.js sends here when b/<slug>/ has no files).
// GET /api/app?do=live&a=<slug>&p=<''|yes|done|edit|manifest.json|icon.svg|icon-180.png|icon-512.png>
// Live only once his $27 is paid: the settings are on that payment (metadata c0..). Before that: a short "not ready" page.
const R = require('./render');
const fs = require('fs');
const path = require('path');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const SLUG = /^[a-z0-9-]{3,60}$/;

async function paidLive(slug) {
  const sq = encodeURIComponent(`metadata['slug']:'${slug}' AND metadata['offer']:'app' AND status:'succeeded'`);
  const r = await fetch(`${STRIPE}/v1/payment_intents/search?query=${sq}&limit=1&expand[]=data.latest_charge`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'stripe ' + r.status);
  let pi = j.data && j.data[0];
  if (!pi) {  // search lags new payments: check the last 2 hours' payments directly
    const r2 = await fetch(`${STRIPE}/v1/payment_intents?limit=100&created[gte]=${Math.floor(Date.now() / 1000) - 7200}&expand[]=data.latest_charge`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } });
    const j2 = await r2.json();
    if (r2.ok) pi = (j2.data || []).find(x => x.status === 'succeeded' && x.metadata && x.metadata.slug === slug && x.metadata.offer === 'app');
  }
  if (pi && pi.latest_charge && typeof pi.latest_charge === 'object' && pi.latest_charge.refunded) return null; // refunded = off
  return pi ? R.fromMeta(pi.metadata || {}) : null;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const slug = String(q.a || '').toLowerCase(), p = String(q.p || '').replace(/^\/+|\/+$/g, '');
  const send = (code, type, body, cache) => { res.statusCode = code; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', cache || 'no-store'); res.end(body); };
  const nf = () => send(404, 'text/html; charset=utf-8', `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Not found</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 16px;line-height:1.6;color:#14181f"><h1 style="font-size:24px">This app isn't live yet.</h1><p>If you just paid, give it a minute and refresh. Questions? Email hello@phyllenamanagement.com.</p><p><a href="https://booktoppro.com/build/">Build your own booking app →</a></p></body>`, 'no-store');
  if (!SLUG.test(slug)) return nf();
  if (p === 'icon-180.png' || p === 'icon-512.png') {
    const f = path.join(__dirname, 'app-icon.png');
    return send(200, 'image/png', fs.readFileSync(f), 'public, max-age=86400');
  }
  let c;
  try { c = await paidLive(slug); } catch (e) { console.error('live', slug, e.message); return send(502, 'text/plain', 'Try again in a minute.'); }
  if (!c) return nf();
  const html = 'text/html; charset=utf-8', ok = 'public, s-maxage=60, stale-while-revalidate=600';
  try {
    if (p === '') return send(200, html, R.app(c, slug), ok);
    if (p === 'yes') return send(200, html, R.yes(c), ok);
    if (p === 'done') return send(200, html, R.done(c, slug), ok);
    if (p === 'edit') return send(200, html, fs.readFileSync(path.join(__dirname, 'tpl', 'edit', 'index.html'), 'utf8'), ok);
    if (p === 'get') { res.statusCode = 302; res.setHeader('Location', '../'); return res.end(); }
    if (p === 'manifest.json') return send(200, 'application/manifest+json', R.manifest(c), ok);
    if (p === 'icon.svg') return send(200, 'image/svg+xml', R.icon(c), ok);
  } catch (e) { console.error('live render', slug, e.message); return send(500, 'text/plain', 'Something broke. Email hello@phyllenamanagement.com.'); }
  return nf();
};
module.exports.paidLive = paidLive;
