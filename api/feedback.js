// POST /api/feedback  JSON { b, k, kind, text, share, video, booked, amount }
// The "Tell us what you think" box on a Kickstart plan (after Day 1) and the My Jobs boxes (first booked job, 10 booked jobs).
// We check the private plan code, find the buyer's email and phone in Stripe (they never pass through the page),
// and hand GHL an offer=feedback event so Phyllena gets the words and the OK to share. Nothing is stored here.
const crypto = require('crypto');
const { planKey, SLUG_RE, buyerName } = require('./_plan');

const STRIPE = (process.env.STRIPE_API_BASE || 'https://api.stripe.com').replace(/\/$/, '');
const KINDS = { day1: 'After Day 1', day7: 'After Day 7', job1: 'First booked job', job10: '10 booked jobs' };

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(body); }
function same(a, b) { a = String(a || ''); b = String(b || ''); return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); }
async function stripeGet(p) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(STRIPE + p, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, signal: ctl.signal });
    if (!r.ok) throw new Error('stripe ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
// The buyer's paid $97 checkout, for their name, email and phone. Empty if Stripe can't find it; the words still go through.
async function buyer(slug) {
  try {
    const q = encodeURIComponent(`metadata['slug']:'${slug}' AND metadata['offer']:'plan' AND status:'succeeded'`);
    const pi = await stripeGet(`/v1/payment_intents/search?query=${q}&limit=1`);
    const p = pi && pi.data && pi.data[0];
    if (!p) return null;
    const ss = await stripeGet(`/v1/checkout/sessions?payment_intent=${encodeURIComponent(p.id)}&limit=1`);
    return (ss && ss.data && ss.data[0]) || null;
  } catch (e) { console.error('feedback stripe', e.message); return null; }
}
function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve({}); } }
  return new Promise(ok => { let d = ''; req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { ok({}); } }); req.on('error', () => ok({})); });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const j = await readBody(req);
  const slug = String(j.b || '').toLowerCase(), kind = String(j.kind || '');
  const text = String(j.text || '').replace(/\s+/g, ' ').trim().slice(0, 1500);
  if (!SLUG_RE.test(slug) || !/^ks-/.test(slug) || !KINDS[kind]) return send(res, 400, 'bad request');
  if (!same(String(j.k || '').toLowerCase(), planKey(slug))) return send(res, 403, 'bad code');
  if (text.length < 2) return send(res, 400, 'empty');
  if (!process.env.GHL_WEBHOOK_URL) return send(res, 500, 'no GHL webhook');
  const s = await buyer(slug), cd = (s && s.customer_details) || {}, m = (s && s.metadata) || {}, who = buyerName(cd, m, slug);
  const payload = {
    event: 'kickstart_feedback', tag: 'kickstart-feedback', offer: 'feedback', slug,
    name: who.name, first_name: who.first, email: cd.email || '', phone: cd.phone || '',
    biz: m.biz || '', trade: m.trade || '', town: m.town || '',
    feedback_when: KINDS[kind], feedback_text: text,
    ok_to_share: j.share ? 'Yes, with first name, trade and town' : 'No, keep it private',
    video_ok: j.video ? 'Yes, text me about a quick video' : 'No',
    booked_jobs: Math.max(0, Math.min(9999, parseInt(j.booked, 10) || 0)),
    booked_amount: Math.max(0, Math.min(10000000, Math.round(+j.amount || 0))),
  };
  const g = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!g.ok) return send(res, 502, 'GHL failed');
  return send(res, 200, 'ok');
};
