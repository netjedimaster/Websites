// Stripe calls this when someone pays. We check it's really Stripe, then hand the buyer to GHL
// (contact, tag, plan link text and email, ping to Phyllena) through a GHL inbound webhook.
const crypto = require('crypto');
const { planKey, siteUrl, buyerFirst } = require('./_plan');

function readRaw(req) {
  return new Promise((ok, no) => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });
}
function verify(raw, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')).filter(p => p.length === 2 && p[0] !== 'v1'));
  const sigs = header.split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const want = crypto.createHmac('sha256', secret).update(`${t}.${raw.toString('utf8')}`).digest('hex');
  return sigs.some(s => s.length === want.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want)));
}

async function handler(req, res) {
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  const raw = await readRaw(req);
  if (!verify(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) { res.statusCode = 400; return res.end('bad signature'); }
  const ev = JSON.parse(raw.toString('utf8'));
  if (ev.type !== 'checkout.session.completed') { res.statusCode = 200; return res.end('ignored'); }
  const s = ev.data.object;
  const slug = s.client_reference_id || (s.metadata && s.metadata.slug);
  if (!slug || s.payment_status !== 'paid') { res.statusCode = 200; return res.end('not paid'); }
  const site = siteUrl(req), key = planKey(slug), cd = s.customer_details || {};
  const offer = (s.metadata && s.metadata.offer) || 'plan';
  const setup = offer === 'setup';
  // Direct tier sales from a plan page (e.g. Whole Town from the Get Legit Play) carry the slug too. Tag them by tier, never as a plan buyer.
  const direct = /^(na|wt)-(setup|monthly)$/.test(offer) ? offer.replace('-', '_') : '';
  const payload = {
    event: direct ? direct + (offer.endsWith('setup') ? '_paid' : '_started') : setup ? 'na_setup_paid' : offer === 'monthly' ? 'na_monthly_started' : 'booked_solid_paid', offer, slug, zip: (s.metadata && s.metadata.zip) || '',
    name: cd.name || buyerFirst(slug) || '', first_name: (cd.name || '').trim().split(' ')[0] || buyerFirst(slug) || 'there', email: cd.email || '', phone: cd.phone || '',
    amount: (s.amount_total || 0) / 100,
    plan_url: `${site}/p/${slug}?k=${key}`, upgrade_url: `${site}/u/${slug}?k=${key}`,
    source: (s.metadata && s.metadata.source) || '', biz: (s.metadata && s.metadata.biz) || '', trade: (s.metadata && s.metadata.trade) || '', town: (s.metadata && s.metadata.town) || '',
    tag: direct ? offer + '-paid' : s.metadata && s.metadata.source === 'kickstart' && offer === 'plan' ? 'kickstart-buyer' : setup ? 'na-setup-paid' : offer === 'monthly' ? 'na-monthly' : 'booked-solid-buyer', stripe_session: s.id,
  };
  if (process.env.GHL_WEBHOOK_URL) {
    const r = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) { console.error('GHL webhook failed', r.status); res.statusCode = 500; return res.end('ghl failed'); } // Stripe retries
  }
  console.log('paid', slug);
  res.statusCode = 200; res.end('ok');
}
module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
