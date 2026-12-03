// What a $97 Kickstart buyer pays to start Neighborhood Authority setup (Bo 12/3: the one-time offer must really be one-time).
//   once:   on the upgrade page right after buying the $97 (the Stripe receipt in the link, under 3 hours old): $150 now, $150 on launch day.
//   credit: any later visit inside the credit window: $300 up front (the $97 still comes off, no split).
//   full:   after the window, or no $97 found: $397.
// The receipt check reads that one Stripe checkout directly, so it works the second they pay. Stripe search can lag up to a minute,
// which used to send hot buyers to a "We could not find your plan" page.
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const ONCE_HOURS = 3;
const SID_RE = /^cs_[A-Za-z0-9_]{10,200}$/;

async function stripeGet(path) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(STRIPE + path, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, signal: ctl.signal });
    const j = await r.json();
    if (!r.ok) throw new Error((j && j.error && j.error.message) || 'stripe ' + r.status);
    return j;
  } finally { clearTimeout(t); }
}

// The $97 checkout behind this receipt, if it really is this person's paid plan.
async function paidSession(slug, sid) {
  if (!SID_RE.test(String(sid || ''))) return null;
  try {
    const s = await stripeGet('/v1/checkout/sessions/' + encodeURIComponent(sid));
    const m = s.metadata || {};
    if (s.payment_status !== 'paid' || (s.client_reference_id || m.slug) !== slug || (m.offer || 'plan') !== 'plan') return null;
    return s;
  } catch (e) { console.error('session check', e.message); return null; }
}

// When this person bought the $97 (ms), from Stripe search. Fine for later visits; not for the seconds after paying.
async function boughtAt(slug) {
  const q = encodeURIComponent(`metadata['slug']:'${slug}' AND metadata['offer']:'plan' AND status:'succeeded'`);
  const j = await stripeGet(`/v1/payment_intents/search?query=${q}&limit=10`);
  if (!Array.isArray(j.data) || !j.data.length) return 0;
  return Math.min(...j.data.map(p => p.created)) * 1000;
}

const day = 86400000;
const fmt = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' });

// { mode: 'once'|'credit'|'full'|'none', cents, until } . 'none' = no $97 found (cents is still the full $397).
// If Stripe can't be reached at all, the buyer gets the credit price, never the error page.
async function setupDeal(slug, sid) {
  const s = await paidSession(slug, sid);
  if (s) {
    const bought = s.created * 1000;
    if (Date.now() - bought <= ONCE_HOURS * 3600000) return { mode: 'once', cents: 15000, until: fmt(bought + 14 * day) };
  }
  let bought = s ? s.created * 1000 : 0;
  if (!bought) {
    try { bought = await boughtAt(slug); } catch (e) { console.error('deal search', e.message); return { mode: 'credit', cents: 30000, until: '' }; }
  }
  if (!bought) return { mode: 'none', cents: 39700, until: '' };
  // 14 days on every page and reminder, counted from plan delivery. Checkout allows 17 from payment so a late plan never costs the buyer the credit.
  const days = bought < Date.UTC(2026, 11, 1) ? 30 : 17;
  if (Date.now() - bought <= days * day) return { mode: 'credit', cents: 30000, until: fmt(bought + 14 * day) };
  return { mode: 'full', cents: 39700, until: '' };
}

module.exports = { setupDeal, paidSession, SID_RE };
