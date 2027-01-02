// After-sale check (Bo 1/2: "a validated process going forward"). Vercel cron, every 10 minutes (vercel.json "crons").
// Each $27 app sale that is at least 10 minutes old and not checked yet gets every step checked, then ONE text to staff
// (ALERT_PHONES) through api/_alert.js: "passed" or "FAILED: <what>". Marked on his Stripe customer (as_ck) so it runs once.
// Checks: 1 app page opens, 2 app is switched on with the phone he paid with (or the one he saved since),
// 3 short setup link opens his setup page, 4 edit page opens with his key, 5 the sale reached HighLevel
// (Stripe shows no webhook still waiting). Text + email delivery are inside HighLevel (message Details), not checked here.
// GET /api/aftersale                      (cron; Authorization: Bearer CRON_SECRET)
// GET /api/aftersale?dry=1&a=<slug>       (same auth) checks one sale now, texts nobody, marks nothing, returns JSON.
const { setupCode, editKey } = require('./_plan');
const A = require('./_alert');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const SITE = process.env.APP_SITE || 'https://booktoppro.com';
const WAIT = 10 * 60, LOOKBACK = 24 * 3600;

async function stripe(method, path, form) {
  const headers = { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` };
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  const r = await fetch(STRIPE + path, { method, headers, body: form ? form.toString() : undefined });
  const j = await r.json();
  if (!r.ok) throw new Error((j && j.error && j.error.message) || 'Stripe ' + r.status);
  return j;
}
const last10 = p => String(p || '').replace(/\D/g, '').slice(-10);
async function get(url, manual) {
  try { const r = await fetch(url, { redirect: manual ? 'manual' : 'follow', headers: { 'User-Agent': 'BookTopPro-aftersale' } }); return r; } catch (e) { return null; }
}

async function checkOne(S, C) {
  const slug = (S.metadata || {}).slug || S.client_reference_id || '';
  const out = [];
  const add = (ok, good, bad) => out.push({ ok, msg: ok ? good : bad });
  const a = await get(`${SITE}/${slug}/`);
  add(!!a && a.status === 200, 'app opens', `app page did not open (${a ? a.status : 'no answer'})`);
  let ph = '';
  try { const r = await get(`${SITE}/api/app?do=phone&a=${slug}&f=1`); ph = r && r.ok ? ((await r.json()).phone || '') : ''; } catch (e) { ph = ''; }
  const want = last10(((C && C.metadata) || {}).ed_ph || (S.customer_details || {}).phone);
  add(!!ph && (!want || last10(ph) === want), `booking texts go to ${A.prettyPhone(ph)}`, ph ? `booking phone is ${A.prettyPhone(ph)}, he paid with ${A.prettyPhone(want)}` : 'app is NOT switched on (no booking phone)');
  const su = await get(`${SITE}/${slug}/setup-${setupCode(slug)}`, true);
  const loc = su && su.headers.get('location') || '';
  let setupOk = !!su && su.status === 302 && /\/done\/\?s=cs_/.test(loc);
  if (setupOk) { const d = await get(new URL(loc, SITE).href); setupOk = !!d && d.status === 200; }
  add(setupOk, 'setup link works', 'setup link does NOT open his setup page');
  const k = editKey(slug);
  const e1 = await get(`${SITE}/${slug}/edit/?k=${k}`), e2 = await get(`${SITE}/api/app?do=edit&a=${slug}&k=${k}`);
  add(!!e1 && e1.status === 200 && !!e2 && e2.status === 200, 'edit page works', 'edit page does NOT open');
  let hl = false;
  try {
    const ev = await stripe('GET', `/v1/events?type=checkout.session.completed&created[gte]=${S.created - 60}&created[lte]=${S.created + 3600}&limit=100`);
    const mine = (ev.data || []).find(x => x.data && x.data.object && x.data.object.id === S.id);
    hl = !!mine && mine.pending_webhooks === 0;
  } catch (e) { hl = false; }
  add(hl, 'HighLevel got it (setup text + email sent from there)', 'sale did NOT reach HighLevel, so no setup text or email went out');
  return { slug, ok: out.every(x => x.ok), out };
}
function report(r, S) {
  const who = (S.customer_details || {}).name || 'buyer';
  if (r.ok) return `Sale check PASSED: ${who}, booktoppro.com/${r.slug}/ ${r.out.map(x => x.msg).join(', ')}.`;
  return `Sale check FAILED: ${who}, booktoppro.com/${r.slug}/ Broken: ${r.out.filter(x => !x.ok).map(x => x.msg).join('; ')}. OK: ${r.out.filter(x => x.ok).map(x => x.msg).join(', ') || 'nothing'}. Fix before they notice.`;
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) { res.statusCode = 401; return res.end('{"error":"auth"}'); }
  const q = req.query || {}, now = Math.floor(Date.now() / 1000), dry = q.dry === '1';
  try {
    const L = await stripe('GET', `/v1/checkout/sessions?limit=100&status=complete&created[gte]=${now - LOOKBACK}`);
    let list = (L.data || []).filter(S => S.payment_status === 'paid' && (S.metadata || {}).offer === 'app');
    if (dry) list = list.filter(S => (S.metadata || {}).slug === String(q.a || ''));
    const done = [];
    for (const S of list) {
      if (!dry && now - S.created < WAIT) continue;
      const cus = typeof S.customer === 'string' ? S.customer : S.customer && S.customer.id;
      const C = cus ? await stripe('GET', `/v1/customers/${cus}`) : null;
      if (!dry && C && C.metadata && C.metadata.as_ck) continue;
      const r = await checkOne(S, C), text = report(r, S);
      if (!dry) {
        if (cus) { const f = new URLSearchParams(); f.set('metadata[as_ck]', String(Date.now())); f.set('metadata[as_ok]', r.ok ? '1' : '0'); await stripe('POST', `/v1/customers/${cus}`, f).catch(() => null); }
        await A.tellStaff(text, 'check');
      }
      done.push({ slug: r.slug, ok: r.ok, text });
    }
    return res.end(JSON.stringify({ checked: done.length, done }));
  } catch (e) { console.error('aftersale', e.message); res.statusCode = 500; return res.end(JSON.stringify({ error: e.message })); }
};
