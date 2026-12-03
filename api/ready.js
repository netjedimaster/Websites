// POST /api/ready?b=<slug>&s=<stripe session id>&t=<ready code>
// The plan builder calls this after a Kickstart plan is live. We check the code, check the plan file
// is really deployed, read the buyer's phone and email from Stripe (they never pass through the builder),
// and hand GHL a "plan ready" event so it texts the buyer their private link.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { planKey, siteUrl, SLUG_RE, readyToken } = require('./_plan');
const { shortFor, shortCode } = require('./_short');

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(body); }
function same(a, b) { a = String(a || ''); b = String(b || ''); return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); }

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const q = req.query || {};
  const slug = String(q.b || '').toLowerCase(), sid = String(q.s || ''), t = String(q.t || '').toLowerCase();
  if (!SLUG_RE.test(slug) || !/^(ks|fs)-/.test(slug) || !/^cs_[A-Za-z0-9_]+$/.test(sid)) return send(res, 400, 'bad request');
  if (!same(t, readyToken(slug))) return send(res, 403, 'bad code');
  let planFile = '';
  try { planFile = fs.readFileSync(path.join(__dirname, '_data', 'b', slug + '.js'), 'utf8'); } catch (e) { return send(res, 409, 'plan not deployed yet'); }
  if (/"light":\s*true/.test(planFile)) return send(res, 409, 'plan not deployed yet'); // still only the free score
  const base = (process.env.STRIPE_API_BASE || 'https://api.stripe.com').replace(/\/$/, '');
  const r = await fetch(`${base}/v1/checkout/sessions/${encodeURIComponent(sid)}`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } });
  if (!r.ok) return send(res, 502, 'stripe lookup failed');
  const s = await r.json();
  const owner = s.client_reference_id || (s.metadata && s.metadata.slug);
  if (owner !== slug || s.payment_status !== 'paid') return send(res, 403, 'session does not match');
  const cd = s.customer_details || {}, m = s.metadata || {}, site = siteUrl(req);
  // Short plan link: /p/<business>-<code>. Falls back to the long link if the file has no business name.
  const sh = shortFor(slug);
  const shortPlan = sh ? `${site}/p/${sh}-${shortCode(slug)}` : `${site}/p/${slug}?k=${planKey(slug)}`;
  const payload = {
    event: 'kickstart_plan_ready', tag: 'kickstart-plan-ready', slug,
    name: cd.name || m.first || '', first_name: (cd.name || m.first || 'there').trim().split(' ')[0], email: cd.email || '', phone: cd.phone || '',
    biz: m.biz || 'your business', trade: m.trade || '', town: m.town || '',
    plan_url: shortPlan, jobs_url: `${shortPlan}${shortPlan.includes('?') ? '&' : '?'}view=jobs`, upgrade_url: `${site}/u/${slug}?k=${planKey(slug)}`, offer: 'plan_ready',
  };
  if (!process.env.GHL_WEBHOOK_URL) return send(res, 500, 'no GHL webhook');
  const g = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!g.ok) return send(res, 502, 'GHL failed');
  return send(res, 200, 'ok');
};
