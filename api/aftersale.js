// After-sale check (Bo 1/2: "a validated process going forward"). Vercel cron, every 10 minutes (vercel.json "crons").
// Each $27 app sale that is at least 10 minutes old and not checked yet gets every step checked, then ONE text to staff
// (ALERT_PHONES) through api/_alert.js. Marked on his Stripe customer (as_st, as_ck) so a passed sale is checked once.
// Checks: 1 app page opens, 2 app is switched on with the phone he paid with (or the one he saved since),
// 3 short setup link opens his setup page, 4 edit page opens with his key, 5 the sale reached HighLevel
// (Stripe shows no webhook still waiting). Text + email delivery are inside HighLevel (message Details), not checked here.
// FIX, NOT JUST REPORT (Bo 1/2: "If it fails I want you to fix it"). Steps, kept on his customer as as_st:
//   1st check fails -> fix what the server can fix alone (sale never reached HighLevel: send it again), no text yet,
//                      check again next run (a blip or a slow Stripe index fixes itself in 10 minutes).
//   2nd check fails -> ring the Claude fixer (FIXER_URL + FIXER_TOKEN, a routine that fixes the code and puts the fix live)
//                      and text staff "found a problem, fixing it now".
//   every run after -> check again. Works -> text "FIXED". Still broken after 2 hours -> text "needs you".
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
    hl = (!!mine && mine.pending_webhooks === 0) || !!(C && C.metadata && C.metadata.hl_rs);
  } catch (e) { hl = false; }
  add(hl, 'HighLevel got it (setup text + email sent from there)', 'sale did NOT reach HighLevel, so no setup text or email went out');
  return { slug, ok: out.every(x => x.ok), out };
}
const who = S => (S.customer_details || {}).name || 'buyer';
const broken = r => r.out.filter(x => !x.ok).map(x => x.msg).join('; ');
function report(r, S) {
  return `Sale check PASSED: ${who(S)}, booktoppro.com/${r.slug}/ ${r.out.map(x => x.msg).join(', ')}.`;
}

// Fixes the server can do alone. Today: the sale never reached HighLevel (no setup text or email) -> send it again.
// The Stripe webhook skips HighLevel once hl_rs is set, so a late Stripe retry can't send the buyer a second text.
async function selfFix(r, S, C, cus) {
  const did = [];
  const hlBad = r.out.some(x => !x.ok && /HighLevel/.test(x.msg));
  if (hlBad && process.env.GHL_WEBHOOK_URL && !(C && C.metadata && C.metadata.hl_rs)) {
    const cd = S.customer_details || {}, m = S.metadata || {};
    const payload = require('./app').appPayload({ slug: r.slug, offer: 'app', amount: (S.amount_total || 0) / 100, biz: m.biz || '', name: cd.name || '',
      first: ((cd.name || '').trim().split(/\s+/)[0]) || 'there', email: cd.email || '', phone: cd.phone || '', session: S.id });
    try {
      const h = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (h.ok) { did.push('sent the sale to HighLevel again'); if (cus) await mark(cus, { hl_rs: String(Date.now()) }); }
    } catch (e) { console.error('aftersale hl resend', e.message); }
  }
  return did;
}
// Rings the Claude fixer. Only the slug, session id and what broke go out: no phone, no email.
async function ringFixer(r, S) {
  const url = process.env.FIXER_URL, token = (process.env.FIXER_TOKEN || '').trim();
  if (!url || !token) return 'off';
  const text = `Broken app sale. slug=${r.slug} | session=${S.id} | broken=${broken(r).replace(/\|/g, '/')} | ok=${r.out.filter(x => x.ok).map(x => x.msg).join(', ')}`;
  try {
    const f = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!f.ok) console.error('fixer fire failed', f.status);
    return f.ok ? 'sent' : 'failed';
  } catch (e) { console.error('fixer fire error', e.message); return 'failed'; }
}
async function mark(cus, o) {
  const f = new URLSearchParams(); for (const k in o) f.set(`metadata[${k}]`, o[k]);
  await stripe('POST', `/v1/customers/${cus}`, f).catch(() => null);
}
const GIVE_UP = 2 * 3600e3;

// One sale, one step forward. Returns the text sent to staff ('' = none this run).
async function step(S, C, cus, r) {
  const md = (C && C.metadata) || {}, st = md.as_st || '', t = Date.now();
  const app = `booktoppro.com/${r.slug}/`;
  if (r.ok) {
    if (st === 'fixing') { await mark(cus, { as_st: 'ok', as_ck: String(t), as_ok: '1' }); return `FIXED: ${who(S)}'s app works now, ${app} Every step checked.`; }
    await mark(cus, { as_st: 'ok', as_ck: String(t), as_ok: '1' });
    return report(r, S) + (md.as_fx ? ` (It fixed itself: ${md.as_fx}.)` : '');
  }
  if (!st) {
    const did = await selfFix(r, S, C, cus);
    await mark(cus, { as_st: 'retry', as_t: String(t), as_fx: did.join(', ') });
    return '';
  }
  if (st === 'retry') {
    const rung = await ringFixer(r, S);
    await mark(cus, { as_st: 'fixing', as_t: String(t), as_ok: '0' });
    return rung === 'sent'
      ? `Sale check found a problem: ${who(S)}, ${app} Broken: ${broken(r)}. Claude is fixing it now. You'll get a text when it's fixed.`
      : `Sale check FAILED: ${who(S)}, ${app} Broken: ${broken(r)}. The auto fixer is off, so a person needs to fix it.`;
  }
  if (st === 'fixing' && t - Number(md.as_t || 0) > GIVE_UP) {
    await mark(cus, { as_st: 'gaveup', as_ck: String(t) });
    return `Still broken after 2 hours: ${who(S)}, ${app} Broken: ${broken(r)}. Claude could not fix it. This one needs you.`;
  }
  return '';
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
      const st = (C && C.metadata && C.metadata.as_st) || (C && C.metadata && C.metadata.as_ck ? 'ok' : '');
      if (!dry && (st === 'ok' || st === 'gaveup')) continue;
      const r = await checkOne(S, C);
      if (dry) { done.push({ slug: r.slug, ok: r.ok, broken: broken(r), text: r.ok ? report(r, S) : `FAILED: ${broken(r)}` }); continue; }
      const text = await step(S, C, cus, r);
      if (text) await A.tellStaff(text, 'check');
      done.push({ slug: r.slug, ok: r.ok, text });
    }
    return res.end(JSON.stringify({ checked: done.length, done }));
  } catch (e) { console.error('aftersale', e.message); res.statusCode = 500; return res.end(JSON.stringify({ error: e.message })); }
};
