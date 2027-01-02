// Booking app sales (booktoppro.com/<slug>/, built by tools/bookapp/build.py).
// GET  /api/app?do=buy&a=<slug>     ->  $27 Stripe checkout. Saves the card for the one-tap offer. The phone he types = his booking number.
//                                       Success: /<slug>/yes/?s=<session>   Cancel: /<slug>/get/
// POST /api/app?do=oto&s=<session>  ->  one-tap $70 Town Domination Kit on the card saved at the $27 checkout (within 3 hours).
//                                       If the bank wants a check (3-D Secure) or the card can't be reused: a normal $70 checkout.
// GET  /api/app?do=kit&a=<slug>     ->  the same kit later (emails, kit card on /done/): $170 checkout, his $27 counts toward the $197.
//                                       Only for a paid app; someone who already has the kit goes to /done/?plus=1.
// GET  /api/app?do=has&a=<slug>     ->  {"kit": true|false}. His done page asks this on every open, so the kit shows unlocked however he got there.
// GET  /api/app?do=plan&a=<slug>&s=<checkout session>  ->  his 7-day plan (/p/<slug>?k=...), once his receipt matches and the plan is built.
// GET  /api/app?do=phone&a=<slug>   ->  {"phone": "+1...", "ed": {...}} once his $27 is paid, else {"phone": ""}. His app calls this to switch on
//                                       and to pick up his edits (prices, work days, start times, booked times, phone).
// GET  /api/app?do=edit&a=<slug>&k=<edit key>   ->  his saved edits, for the edit page.
// POST /api/app?do=save&a=<slug>&k=<edit key>   ->  saves them. Kept on his Stripe customer (metadata), no other storage.
// GET  /api/app?do=hero&a=<slug>&v=<version>  ->  small copy of his own banner photo, kept on his $27 payment (hp0..hp39).
//                                       The sharp copy is a Stripe file link (ed_hu); the app shows it over the small one.
// GET  /api/app?do=editkey&a=<slug>&s=<receipt> or &em=<checkout email>&l4=<card last 4>  ->  {"k": "..."}: opens the edit page from his setup page.
// POST /api/app?do=textlink&a=<slug>  ->  texts his short setup link to the phone he paid with (edit page "Text my setup link to me").
// Self-built apps (booktoppro.com/build/, no files in b/<slug>/; drawn by api/_live/serve.js from the paid $27's metadata c0..):
// GET  /api/app?do=prices&t=<trade key>&st=<ST>  ->  {"jobs": [[name, note, price], ...]} starter jobs at the going rate in his state.
// POST /api/app?do=pic   {d: data:image/jpeg}  ->  {"u": "https://files.stripe.com/links/..."} one photo for his app (max ~600 KB).
// POST /api/app?do=demo  {ph, fi, ...}            ->  texts the sample booking to his phone through HighLevel (see below).
// POST /api/app?do=start {settings}            ->  {"url": Stripe checkout, "slug"}. Paid = live at booktoppro.com/<slug>/ right away.
// The webhook (api/stripe-webhook.js) tells HighLevel about each sale. Card numbers never touch this server.
const { siteUrl, readyToken, planKey, editKey, setupCode, setupUrl } = require('./_plan');
const { townWithState } = require('./_town');
const crypto = require('crypto');
const LIVE = require('./_live/render');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const SLUG = /^[a-z0-9-]{3,60}$/;
const FRONT = 2700, KIT = 7000, KIT_LATER = 17000;
const TESTKEY = 'btf715fdf4';  // builder test link: booktoppro.com/build/?test=btf715fdf4

async function stripe(method, path, form, idem) {
  const headers = { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` };
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  if (idem) headers['Idempotency-Key'] = idem;
  const r = await fetch(STRIPE + path, { method, headers, body: form ? form.toString() : undefined });
  const j = await r.json();
  if (!r.ok) { const e = new Error((j && j.error && j.error.message) || 'Stripe ' + r.status); e.code = j && j.error && (j.error.decline_code || j.error.code); e.pi = j && j.error && j.error.payment_intent; throw e; }
  return j;
}
function appExists(slug) {
  try { return require('fs').existsSync(require('path').join(__dirname, '..', 'b', slug, 'manifest.json')); } catch (e) { return false; }
}
function appInfo(slug) {
  try { return JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'b', slug, 'manifest.json'), 'utf8')).pm || {}; } catch (e) { return {}; }
}
function appName(slug) {
  try { return JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'b', slug, 'manifest.json'), 'utf8')).name || ''; } catch (e) { return ''; }
}
// A self-built app: its settings off the paid $27 (null if none or not paid).
async function liveCfg(slug) { const pi = await findPaid(slug, 'app'); return pi ? LIVE.fromMeta(pi.metadata || {}) : null; }
async function isApp(slug) { return appExists(slug) || !!(await liveCfg(slug)); }
// booktoppro.com/<slug> on the app domain, go.phyllenamanagement.com/b/<slug> everywhere else.
function base(req, slug) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  return /booktoppro\.com$/.test(host) ? `https://booktoppro.com/${slug}` : `${siteUrl(req)}/b/${slug}`;
}
// A paid charge for this app: offer 'app' = the $27, 'app-oto' = the kit (one tap, or later).
async function findPaid(slug, offer) {
  const sq = encodeURIComponent(`metadata['slug']:'${slug}' AND metadata['offer']:'${offer}' AND status:'succeeded'`);
  const r = await stripe('GET', `/v1/payment_intents/search?query=${sq}&limit=1&expand[]=data.latest_charge`);
  let pi = r.data && r.data[0];
  // Search lags new payments by up to a minute or so: also check the last 2 hours' payments directly.
  if (!pi) {
    const L = await stripe('GET', `/v1/payment_intents?limit=100&created[gte]=${Math.floor(Date.now() / 1000) - 7200}&expand[]=data.latest_charge`).catch(() => ({}));
    pi = (L.data || []).find(x => x.status === 'succeeded' && x.metadata && x.metadata.slug === slug && x.metadata.offer === offer);
  }
  // Fully refunded = the app is off (and the name is free again).
  return pi && !(pi.latest_charge && typeof pi.latest_charge === 'object' && pi.latest_charge.refunded) ? pi : undefined;
}
// His edits live on the Stripe customer from his $27 checkout: ed_d work days "123456" (0 = Sun), ed_ph phone "+1...",
// ed_j0..ed_j3 his services as JSON [[name, note, price, flags], ...] split into 450-char pieces (flags: e = free estimate,
// m/h/r/n = the trade's own), ed_tw / ed_te start hours on weekdays / weekends "8,10,12,14,16", ed_b booked "261217-08,..."
// (date-hour), ed_tr trust lines "Insured|Same-day", ed_st stars "4.9,23", ed_of online discount % "5" (0 = off),
// ed_l0..ed_l15 his logo as a small data:image URL (max 8000 chars) split into 500-char pieces,
// ed_wh his answers on the edit page "8-17,9-13,3" (weekday from-to, weekend from-to, job hours, 0 = all day); ed_tw/ed_te come from them.
// Older saves: ed_p prices "150,250" (one per built-in job), ed_t "01234" (8, 10, 12, 2, 4), ed_b "261217-1" (date-slot).
async function owner(slug) {
  const pi = await findPaid(slug, 'app');
  if (!pi) return null;
  const cus = typeof pi.customer === 'string' ? pi.customer : pi.customer && pi.customer.id;
  const ss = await stripe('GET', `/v1/checkout/sessions?payment_intent=${pi.id}&limit=1`);
  const cd = (ss.data && ss.data[0] && ss.data[0].customer_details) || {};
  const C = cus ? await stripe('GET', `/v1/customers/${cus}`) : null;
  return { cus, pid: pi.id, pm: pi.metadata || {}, session: (ss.data && ss.data[0] && ss.data[0].id) || '', phone: cd.phone || '', email: (cd.email || '').toLowerCase(), meta: (C && C.metadata) || {} };
}
function today6() { const d = new Date(Date.now() - 5 * 3600e3); return String(d.getUTCFullYear()).slice(2) + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); }
const OLDH = [8, 10, 12, 14, 16];
const LGN = 16, LGRX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/;
// His own banner photo (Bo 12/16): too big for the customer, so it sits on his $27 payment as hp0..hp39 (500-char pieces).
// ed_hm on the customer = which banner shows: '' our trade photo, 'o' his photo, 'p' plain color. ed_hv = photo version (new URL per save).
const HPN = 40, HPRX = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/;
// The sharp copy (up to ~500 KB JPEG) goes to Stripe's file storage with a public link (ed_hu); the small copy above is the fallback.
const STRIPE_FILES = process.env.STRIPE_FILES_BASE || 'https://files.stripe.com', HBRX = /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/, HURX = /^https:\/\/files\.stripe\.com\/links\/[A-Za-z0-9_-]{10,300}$/;
async function heroUpload(slug, dataUrl) {
  const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  if (buf.length > 500000) return '';
  const fd = new FormData();
  fd.append('purpose', 'business_logo');
  fd.append('file_link_data[create]', 'true');
  fd.append('file', new Blob([buf], { type: 'image/jpeg' }), `banner-${slug}.jpg`);
  const r = await fetch(STRIPE_FILES + '/v1/files', { method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, body: fd });
  const j = await r.json().catch(() => ({}));
  const u = r.ok && j.links && j.links.data && j.links.data[0] && j.links.data[0].url;
  if (!u) console.log('banner upload failed', slug, r.status, j && j.error && j.error.message);
  return u && HURX.test(u) ? u : '';
}
// A builder photo (before paying) -> Stripe file storage with a public link, like his banner above.
async function picUpload(dataUrl) {
  const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  if (buf.length > 600000) return '';
  const fd = new FormData();
  fd.append('purpose', 'business_logo');
  fd.append('file_link_data[create]', 'true');
  fd.append('file', new Blob([buf], { type: 'image/jpeg' }), `build-${Date.now().toString(36)}.jpg`);
  const r = await fetch(STRIPE_FILES + '/v1/files', { method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, body: fd });
  const j = await r.json().catch(() => ({}));
  const u = r.ok && j.links && j.links.data && j.links.data[0] && j.links.data[0].url;
  if (!u) console.log('builder photo upload failed', r.status, j && j.error && j.error.message);
  return u && HURX.test(u) ? u : '';
}
// booktoppro.com/<business name>, then + town, then + number: never one with files in b/ or a paid app.
const RESERVED = /^(api|b|shared|build|pros|start|sample|p|s|u|k|m|trades|terms|kickstart|welcome|embed|media|case-studies|invoice)$/;
async function freeSlug(name, town) {
  const sl = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
  const base = sl(name) || 'pro', tw = sl(String(town).split(',')[0]);
  const tries = [base, `${base}-${tw}`].concat(Array.from({ length: 6 }, () => `${base}-${crypto.randomBytes(2).toString('hex')}`));
  for (const t of tries) {
    if (!SLUG.test(t) || RESERVED.test(t) || require('fs').existsSync(require('path').join(__dirname, '..', 'b', t))) continue;
    if (!(await findPaid(t, 'app'))) return t;
  }
  return '';
}
const hpOf = (pm) => Array.from({ length: HPN }, (_, i) => (pm || {})['hp' + i] || '').join('');
function hrs(v) { return [...new Set(String(v || '').split(',').map(Number).filter(h => Number.isInteger(h) && h >= 6 && h <= 20))].sort((a, b) => a - b); }
function hh(h) { return String(h).padStart(2, '0'); }
function edOf(m, pub) {
  const ed = {};
  const js = ['ed_j0', 'ed_j1', 'ed_j2', 'ed_j3'].map(k => m[k] || '').join('');
  if (js) { try { ed.j = JSON.parse(js); } catch (e) { /* half-written: fall back to the built-in jobs */ } }
  if (!ed.j && m.ed_p) ed.p = m.ed_p.split(',').map(Number);
  if (m.ed_d) ed.d = m.ed_d;
  const old = m.ed_t ? m.ed_t.split('').map(k => OLDH[+k]).filter(Boolean).join(',') : '';
  if (m.ed_tw || old) ed.tw = hrs(m.ed_tw || old);
  if (m.ed_te || old) ed.te = hrs(m.ed_te || m.ed_tw || old);
  if (m.ed_b) { const t = today6(); ed.b = m.ed_b.split(',').filter(x => x.slice(0, 6) >= t).map(x => /-\d$/.test(x) ? x.slice(0, 7) + hh(OLDH[+x.slice(7)]) : x); }
  if (m.ed_r) ed.r = m.ed_r.split(',').filter(x => /^\d{6}-\d\d-[124]$/.test(x));
  if (/^\d{1,2}-\d{1,2},\d{1,2}-\d{1,2},[0-4]$/.test(m.ed_wh || '')) ed.wh = m.ed_wh;
  if (['0', '30', '60', '90'].includes(m.ed_gp)) ed.gp = +m.ed_gp;
  const ks = jobsOf(m);
  if (ks.length) ed.k = pub ? ks.map(k => k.slice(0, 5)) : ks;  // customers never see his customers' names or numbers
  if (m.ed_tr) ed.tr = m.ed_tr.split('|').filter(Boolean);
  if (m.ed_of !== undefined && m.ed_of !== '') ed.of = Math.max(0, Math.min(30, Math.round(+m.ed_of) || 0));
  if (m.ed_st) { const [r, n] = m.ed_st.split(',').map(Number); if (r) ed.st = [r, n || 0]; }
  const lg = Array.from({ length: LGN }, (_, i) => m['ed_l' + i] || '').join('');
  if (LGRX.test(lg)) ed.lg = lg;
  if (['o', 'p', '1', '2', '3', '4', '5'].includes(m.ed_hm)) ed.hm = m.ed_hm;
  if (HURX.test(m.ed_hu || '')) ed.hu = m.ed_hu;
  if (m.ed_hv) ed.hv = String(m.ed_hv).replace(/[^a-z0-9]/g, '').slice(0, 12);
  return ed;
}
// Schedule adjuster (Bo 12/24): his booked jobs with real start and finish, ed_k0..ed_k5 = JSON in 500-char pieces:
// [[date "YYMMDD", start minute, finish minute, repeat weeks 0/1/2/4, skipped dates [...], customer phone, customer name], ...]
// Open times for customers are counted from these plus ed_gp (minutes between jobs, 0/30/60/90; none saved = 30).
const KN = 6;
function jobsOf(m) {
  const js = Array.from({ length: KN }, (_, i) => m['ed_k' + i] || '').join('');
  if (!js) return [];
  try { return cleanJobs(JSON.parse(js)); } catch (e) { return []; }
}
function cleanJobs(a) {
  const t = today6(), D = /^\d{6}$/;
  const out = (Array.isArray(a) ? a : []).slice(0, 80).map(x => Array.isArray(x) ? x : []).map(x => {
    const s = Math.round(+x[1]), e = Math.round(+x[2]), rp = [0, 1, 2, 4].includes(+x[3]) ? +x[3] : 0;
    const sk = [...new Set((Array.isArray(x[4]) ? x[4] : []).map(String).filter(d => D.test(d) && d >= t))].sort().slice(-10);
    return [String(x[0]), s, e, rp, sk, String(x[5] || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').slice(0, 10), txt(x[6], 20)];
  }).filter(x => D.test(x[0]) && x[1] >= 0 && x[2] > x[1] && x[2] <= 1440 && (x[3] || x[0] >= t));
  out.sort((a, b) => (a[0] + String(a[1]).padStart(4, '0')).localeCompare(b[0] + String(b[1]).padStart(4, '0')));
  while (out.length && JSON.stringify(out).length > KN * 500) out.pop();
  return out;
}
const txt = (v, n) => String(v == null ? '' : v).replace(/[<>"\\\n\r\t|]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
function keyOk(slug, k) {
  k = String(k || '').toLowerCase();
  try { return /^[a-f0-9]{16}$/.test(k) && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(editKey(slug))); } catch (e) { return false; }
}
const TERMS = 'By paying, you agree to our [terms](https://booktoppro.com/app-terms/) and [privacy](https://booktoppro.com/privacy/) policy and to get texts and emails about your app. Message and data rates may apply. Reply STOP to opt out.';

module.exports = async (req, res) => {
  const q = req.query || {};
  const act = String(q.do || '');
  const oops = (msg, code) => {
    res.statusCode = code || 400; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>One moment</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 16px;line-height:1.6;color:#0f1c2e"><h1 style="font-size:24px">${msg}</h1><p>Questions? Email hello@phyllenamanagement.com and we'll sort it out fast.</p></body>`);
  };
  const go = (url) => { res.statusCode = 303; res.setHeader('Location', url); res.setHeader('Cache-Control', 'no-store'); res.end(); };

  try {
    if (act === 'live') return require('./_live/serve')(req, res);

    if (act === 'logo') {  // his builder logo, same-origin so the invoice maker can draw it on a canvas
      const c = await liveCfg(String(q.a || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80));
      const u = c && c.l ? String(c.l) : '';
      if (!/^https:\/\/files\.stripe\.com\//.test(u)) { res.statusCode = 404; return res.end(); }
      const r = await fetch(u); if (!r.ok) { res.statusCode = 502; return res.end(); }
      const ct = r.headers.get('content-type') || '';
      if (!/^image\//.test(ct)) { res.statusCode = 415; return res.end(); }
      res.setHeader('Content-Type', ct); res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.end(Buffer.from(await r.arrayBuffer()));
    }

    if (act === 'prices') {
      const tk = String(q.t || ''), st = String(q.st || '').toUpperCase().slice(0, 2);
      res.setHeader('Content-Type', 'application/json');
      if (!LIVE.TRADES[tk]) { res.statusCode = 400; return res.end('{"jobs":[]}'); }
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      return res.end(JSON.stringify({ jobs: LIVE.localJobs(tk, st) }));
    }

    if (act === 'pic') {
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"u":""}'); }
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      const d = String(b.d || '');
      if (d.length > 820000 || !HBRX.test(d)) { res.statusCode = 400; return res.end('{"u":""}'); }
      const u = await picUpload(d);
      if (!u) { res.statusCode = 502; return res.end('{"u":""}'); }
      return res.end(JSON.stringify({ u }));
    }

    // TEST MODE (Bo 12/24): booktoppro.com/build/?test=<TESTKEY> lets someone tap the $27 button without paying, to try the
    // upsell page and the setup page after it. Nothing is charged, nothing is saved, no app goes live. Pages carry a red TEST bar.
    if (act === 'test') {
      res.setHeader('Cache-Control', 'no-store');
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      if (req.method !== 'POST' || b.key !== TESTKEY) { res.statusCode = 403; return res.end('Test link not valid.'); }
      let c;
      try { c = LIVE.clean(b); } catch (e) { res.statusCode = 400; return res.end('Something is missing in the builder: ' + e.message); }
      const slug = String(LIVE.biz(c)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'your-business';
      const pg = b.p === 'done' ? 'done' : b.p === 'app' ? 'app' : 'yes';
      let h = pg === 'done' ? LIVE.done(c, slug) : pg === 'app' ? LIVE.app(c, slug) : LIVE.yes(c);
      // His app in test: same page as live; base makes ../shared/ photos load from the site root.
      if (pg === 'app') h = h.replace(/<head([^>]*)>/i, (m) => m + '<base href="/' + slug + '/">');
      const bar = `<div style="position:sticky;top:0;z-index:9999;background:#dc2626;color:#fff;font:800 14px Inter,Arial,sans-serif;text-align:center;padding:10px 12px">TEST MODE. No charge. Nothing goes live.${pg === 'done' ? ' The edit page opens after a real purchase.' : pg === 'app' ? ' <a href="/build/test/?p=done" style="color:#fff">Back to setup</a>' : ''}</div>`;
      h = h.replace(/<body([^>]*)>/i, (m) => m + bar);
      // Test done page: ?kit=1 shows the kit as bought; any kit buy link stays in test mode (no checkout, no real app lookup).
      // Test: the real 7-day plan is custom built for each buyer's town, so the test opens our full test plan (Bo's made-up cleaning business; handyman has its own) with the banner maker.
      const tps = c.k === 'handyman' ? 'ks-test-handyman' : 'fs-bo-e544ff', tpu = `${process.env.SITE_URL ? process.env.SITE_URL.replace(/\/$/, '') : 'https://go.phyllenamanagement.com'}/p/${tps}?k=${planKey(tps)}`;
      if (pg === 'done') h = h.replace(/<\/body>/i, `<script>plan=function(go){location.href='${tpu}'+(go==='cb'?'&go=cb':'')};(function(){if(/kit=1/.test(location.search)){try{plus=true;kitDraw();mkShow();var k=document.getElementById('kit');if(k)k.insertAdjacentHTML('beforeend','<p style="margin-top:8px;font-size:13px;opacity:.75">Test mode: These open our test plan for a made-up business. Real buyers get one built for their own business and town.</p>')}catch(e){}}document.addEventListener('click',function(e){var c=e.target.closest&&e.target,a=c&&c.closest('a[href*="do=kit"],a[href*="do=buy"]');if(a){e.preventDefault();e.stopPropagation();location.href='/build/test/?p=done&kit=1';return}a=c&&c.closest('a[href="../?paid=1"]');if(a){e.preventDefault();e.stopPropagation();location.href='/build/test/?p=app';return}a=c&&c.closest('a[href="../edit/"]');if(a){e.preventDefault();e.stopPropagation();var n=document.getElementById('tnote');if(!n){n=document.createElement('div');n.id='tnote';n.style.cssText='position:fixed;left:12px;right:12px;bottom:16px;z-index:9999;background:#0f1c2e;color:#fff;border-radius:14px;padding:14px 16px;font:600 15px Inter,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)';document.body.appendChild(n)}n.textContent='Test mode: The edit page opens after a real purchase. There is nothing saved to edit yet.';clearTimeout(n._t);n._t=setTimeout(function(){n.remove()},4500)}},true)})();</script></body>`);
      if (pg === 'yes') h = h.replace(/<\/body>/i, `<script>(function(){var f=document.getElementById('oto'),n=document.getElementById('nob');if(f)f.onsubmit=function(e){e.preventDefault();location.href='/build/test/?p=done&kit=1'};if(n)n.href='/build/test/?p=done'})();</script></body>`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(h);
    }

    // POST /api/app?do=demo {ph, fi, nm, job, pr, when, k, fu}  ->  {"ok": true}. A visitor on /build booked the sample job and asked to get
    // that booking text on his own phone. HighLevel sends it (1 text per number, tag demo-texted), plus one later text with his build link
    // only if he ticked the separate unchecked follow-up box (fu). Fixed wording, no free text from the page reaches the text but short names.
    if (act === 'demo') {
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"POST"}'); }
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      const d = String(b.ph || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
      if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) { res.statusCode = 400; return res.end('{"error":"phone"}'); }
      const nameOnly = (v, n) => String(v || '').replace(/[^A-Za-z' -]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
      const fi = nameOnly(b.fi, 20), nm = nameOnly(b.nm, 15) || 'Dana';
      const job = String(b.job || '').replace(/[^A-Za-z0-9 ,&'()\/-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const pr = String(b.pr || '').replace(/[^0-9$ .,]/g, '').trim().slice(0, 14), when = String(b.when || '').replace(/[^A-Za-z0-9 :]/g, '').trim().slice(0, 24);
      const k = String(b.k || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);
      if (!fi || !job || !when) { res.statusCode = 400; return res.end('{"error":"fields"}'); }
      const fu = b.fu === true || b.fu === 'yes';
      const demo = `Book Top Pro sample: Hi ${fi}! I'd like to book ${job}${pr ? ' (' + pr + ')' : ''} on ${when}. - ${nm}\nThis is how bookings land on your phone. Reply STOP to opt out.`;
      const build = `https://booktoppro.com/build/${k ? '?t=' + k : ''}`;
      const follow = `Book Top Pro: Hi ${fi}, here's your link to build your own booking app, $27 one time: ${build} Reply STOP to opt out.`;
      const payload = { event: 'booking_demo_text', offer: 'demo_text', offer_detail: 'demo_text', tier: '', first_name: fi, name: fi, phone: '+1' + d,
        trade: k, demo_msg: demo, follow_up: fu ? 'yes' : 'no', follow_msg: fu ? follow : '', build_url: build, tag: fu ? 'demo-followup-optin' : 'demo-texted', test: b.test ? 'yes' : '' };
      const HOOK = process.env.GHL_DEMO_WEBHOOK_URL; if (!HOOK) { res.statusCode = 503; return res.end('{"error":"off"}'); }
      try { const r = await fetch(HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); if (!r.ok) throw new Error('GHL ' + r.status); }
      catch (e) { console.error('demo text', e.message); res.statusCode = 502; return res.end('{"error":"send"}'); }
      return res.end('{"ok":true}');
    }

    if (act === 'start') {
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"POST"}'); }
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      let c;
      try { c = LIVE.clean(b); } catch (e) { res.statusCode = 400; return res.end(JSON.stringify({ error: e.message })); }
      const name = LIVE.biz(c);
      const slug = await freeSlug(name, c.t);
      if (!slug) { res.statusCode = 409; return res.end('{"error":"name"}'); }
      const bu = `https://booktoppro.com/${slug}`, host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const back = /booktoppro\.com$/.test(host) ? bu : `${siteUrl(req)}/b/${slug}`;
      const f = new URLSearchParams();
      f.set('mode', 'payment');
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', String(FRONT));
      f.set('line_items[0][price_data][product_data][name]', `${name} booking app, live the minute you pay`);
      f.set('line_items[0][price_data][product_data][description]', `Your link: booktoppro.com/${slug}. Beat your competition to every job. No job in 30 days? Get your $${FRONT / 100} back.`);
      f.set('line_items[0][quantity]', '1');
      f.set('client_reference_id', slug);
      for (const k of ['metadata', 'payment_intent_data[metadata]']) { f.set(`${k}[slug]`, slug); f.set(`${k}[offer]`, 'app'); f.set(`${k}[built]`, 'self'); }
      f.set('payment_intent_data[statement_descriptor_suffix]', 'BOOK TOP PRO');
      f.set('metadata[biz]', name.slice(0, 80));
      for (const [k, v] of Object.entries(LIVE.toMeta(c))) f.set(`payment_intent_data[metadata][${k}]`, v);
      f.set('customer_creation', 'always');
      f.set('phone_number_collection[enabled]', 'true');
      f.set('custom_text[submit][message]', `Your app goes live at booktoppro.com/${slug} the minute you pay, with your edit link. Yours to keep. One time, $${FRONT / 100}. No subscription, no cut of your jobs. No job from it in 30 days? Text 704-741-3167 and get your $${FRONT / 100} back. Booking texts go to ${c.ph.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3')}. ` + TERMS);
      f.set('success_url', `${back}/yes/?s={CHECKOUT_SESSION_ID}&paid=1`);
      f.set('cancel_url', String(b.back || '').startsWith('https://booktoppro.com/build') ? String(b.back).slice(0, 200) : 'https://booktoppro.com/build/');
      const S = await stripe('POST', '/v1/checkout/sessions', f);
      return res.end(JSON.stringify({ url: S.url, slug }));
    }

    if (act === 'phone') {
      const slug = String(q.a || '').toLowerCase();
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Access-Control-Allow-Origin', '*');
      if (!SLUG.test(slug)) { res.statusCode = 400; return res.end('{"phone":""}'); }
      const o = await owner(slug);
      const phone = o ? (o.meta.ed_ph || ((LIVE.fromMeta(o.pm) || {}).ph) || o.phone) : '';
      // Paid apps are asked again every minute (so his edits show fast); unpaid previews every 2 minutes.
      res.setHeader('Cache-Control', phone ? 'public, s-maxage=60, stale-while-revalidate=600' : 'public, s-maxage=120');
      const lc = o && LIVE.fromMeta(o.pm);  // self-built app: his builder hours until he edits them
      return res.end(JSON.stringify(phone ? { phone, ed: edOf(Object.assign(LIVE.edDefaults(lc), o.meta), true) } : { phone }));
    }

    if (act === 'hero') {
      const slug = String(q.a || '').toLowerCase();
      if (!SLUG.test(slug)) { res.statusCode = 400; return res.end(); }
      const o = await owner(slug), hp = o && o.pid ? hpOf((await stripe('GET', `/v1/payment_intents/${o.pid}`)).metadata) : '';
      if (!HPRX.test(hp)) { res.statusCode = 404; res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.end(); }
      res.setHeader('Content-Type', hp.slice(5, hp.indexOf(';')));
      res.setHeader('Access-Control-Allow-Origin', '*');
      // The app asks with ?v=<version>, so a new photo gets a new URL and this one can be kept a long time.
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');
      return res.end(Buffer.from(hp.slice(hp.indexOf(',') + 1), 'base64'));
    }

    if (act === 'editkey') {
      const slug = String(q.a || '').toLowerCase(), sid = String(q.s || ''), em = String(q.em || '').trim().toLowerCase();
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (!SLUG.test(slug)) { res.statusCode = 400; return res.end('{"k":""}'); }
      let ok = false;
      if (/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) {
        try { const S = await stripe('GET', `/v1/checkout/sessions/${sid}`); ok = S.payment_status === 'paid' && (S.metadata || {}).slug === slug; } catch (e) { ok = false; }
      } else if (/^[^\s@]+@[^\s@]+$/.test(em)) {
        // Email alone is not enough (Bo 12/23): he also types the last 4 digits of the card he paid with.
        // A Link payment has no card digits we can see, so that buyer is sent to the link we texted and emailed him.
        const o = await owner(slug), l4 = String(q.l4 || '').replace(/\D/g, '');
        if (o && o.email && o.email === em) {
          let c = null;
          try { const P = await stripe('GET', `/v1/payment_intents/${o.pid}?expand[]=latest_charge`); c = ((P.latest_charge || {}).payment_method_details || {}).card || null; } catch (e) { c = null; }
          if (!c || !c.last4) { res.statusCode = 403; return res.end('{"k":"","why":"nocard"}'); }
          ok = l4.length === 4 && l4 === c.last4;
        }
      }
      if (!ok) { res.statusCode = 403; return res.end('{"k":""}'); }
      return res.end(JSON.stringify({ k: editKey(slug), su: setupUrl(slug) }));  // su: his short setup link, for the page or a resend
    }

    if (act === 'edit' || act === 'save') {
      const slug = String(q.a || '').toLowerCase();
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (!SLUG.test(slug) || !keyOk(slug, q.k)) { res.statusCode = 403; return res.end('{"error":"bad link"}'); }
      const o = await owner(slug);
      if (!o || !o.cus) { res.statusCode = 404; return res.end('{"error":"not paid"}'); }
      const lph = (LIVE.fromMeta(o.pm) || {}).ph;
      if (act === 'edit') return res.end(JSON.stringify({ ed: edOf(Object.assign(LIVE.edDefaults(LIVE.fromMeta(o.pm)), o.meta)), phone: o.meta.ed_ph || lph || o.phone }));
      if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"POST"}'); }
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      const f = new URLSearchParams();
      if (Array.isArray(b.j)) {
        const J = b.j.slice(0, 10).map(x => Array.isArray(x) ? x : []).map(x => {
          const fl = [...new Set(String(x[3] || '').replace(/[^mhrne]/g, ''))].join('');
          return [txt(x[0], 30), txt(x[1], 50), fl.includes('e') ? 0 : Math.max(0, Math.min(99999, Math.round(Number(x[2]) || 0))), fl];
        }).filter(x => x[0]);
        if (!J.length) { res.statusCode = 400; return res.end('{"error":"jobs"}'); }
        const js = JSON.stringify(J);
        for (let i = 0; i < 4; i++) f.set(`metadata[ed_j${i}]`, js.slice(i * 450, (i + 1) * 450));
        f.set('metadata[ed_p]', '');
      }
      if (typeof b.d === 'string') { const d = [...new Set(b.d.replace(/[^0-6]/g, ''))].sort().join(''); f.set('metadata[ed_d]', d || '123456'); }
      if (b.tw !== undefined) { f.set('metadata[ed_tw]', hrs(b.tw).join(',') || OLDH.join(',')); f.set('metadata[ed_t]', ''); }
      if (typeof b.wh === 'string' && /^\d{1,2}-\d{1,2},\d{1,2}-\d{1,2},[0-4]$/.test(b.wh)) f.set('metadata[ed_wh]', b.wh);
      if (b.te !== undefined) f.set('metadata[ed_te]', hrs(b.te).join(',') || OLDH.join(','));
      if (Array.isArray(b.r)) f.set('metadata[ed_r]', [...new Set(b.r.map(String).filter(x => /^\d{6}-\d\d-[124]$/.test(x) && +x.slice(7, 9) >= 6 && +x.slice(7, 9) <= 20))].sort().slice(0, 30).join(','));
      if (Array.isArray(b.b)) { const t = today6(); f.set('metadata[ed_b]', [...new Set(b.b.map(String).filter(x => /^\d{6}-\d\d$/.test(x) && x.slice(0, 6) >= t && +x.slice(7) >= 6 && +x.slice(7) <= 20))].sort().slice(0, 45).join(',')); }
      if (Array.isArray(b.k)) { const js = JSON.stringify(cleanJobs(b.k)); for (let i = 0; i < KN; i++) f.set(`metadata[ed_k${i}]`, js === '[]' ? '' : js.slice(i * 500, (i + 1) * 500)); }
      if (b.gp !== undefined && [0, 30, 60, 90].includes(Number(b.gp))) f.set('metadata[ed_gp]', String(Number(b.gp)));
      if (Array.isArray(b.tr)) f.set('metadata[ed_tr]', b.tr.slice(0, 3).map(x => txt(x, 32)).filter(Boolean).join('|'));
      if (b.of !== undefined) f.set('metadata[ed_of]', String(Math.max(0, Math.min(30, Math.round(Number(b.of)) || 0))));
      if (Array.isArray(b.st)) {
        const r = Math.round(Number(b.st[0]) * 10) / 10, n = Math.round(Number(b.st[1]));
        f.set('metadata[ed_st]', r >= 1 && r <= 5 ? r + ',' + Math.max(0, Math.min(99999, Math.round(n) || 0)) : '');
      }
      if (typeof b.lg === 'string') {
        if (b.lg && (b.lg.length > LGN * 500 || !LGRX.test(b.lg))) { res.statusCode = 400; return res.end('{"error":"logo"}'); }
        for (let i = 0; i < LGN; i++) f.set(`metadata[ed_l${i}]`, b.lg.slice(i * 500, (i + 1) * 500));
      }
      if (typeof b.ph === 'string') {
        const dg = b.ph.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
        if (dg && dg.length !== 10) { res.statusCode = 400; return res.end('{"error":"phone"}'); }
        f.set('metadata[ed_ph]', dg ? '+1' + dg : '');
      }
      if (typeof b.hm === 'string') {
        const hm = ['o', 'p', '1', '2', '3', '4', '5'].includes(b.hm) ? b.hm : '';
        if (typeof b.hp === 'string' && b.hp) {
          if (b.hp.length > HPN * 500 || !HPRX.test(b.hp)) { res.statusCode = 400; return res.end('{"error":"banner"}'); }
          const g = new URLSearchParams();
          for (let i = 0; i < HPN; i++) g.set(`metadata[hp${i}]`, b.hp.slice(i * 500, (i + 1) * 500));
          await stripe('POST', `/v1/payment_intents/${o.pid}`, g);
          f.set('metadata[ed_hv]', Date.now().toString(36));
          let hu = '';
          if (typeof b.hb === 'string' && b.hb.length <= 700000 && HBRX.test(b.hb)) { try { hu = await heroUpload(slug, b.hb); } catch (e) { console.log('banner upload error', slug, e.message); } }
          f.set('metadata[ed_hu]', hu);
        } else if (hm === 'o' && !HPRX.test(hpOf(o.pm))) { res.statusCode = 400; return res.end('{"error":"banner"}'); }
        f.set('metadata[ed_hm]', hm);
      }
      const C = await stripe('POST', `/v1/customers/${o.cus}`, f);
      return res.end(JSON.stringify({ ok: true, ed: edOf(Object.assign(LIVE.edDefaults(LIVE.fromMeta(o.pm)), C.metadata || {})), phone: (C.metadata || {}).ed_ph || lph || o.phone }));
    }

    // Short setup link: /<slug>/setup-<code> (middleware sends it here). Right code + paid app = on to his setup page
    // with his receipt, exactly as the long link did. Wrong code or unpaid = the public app page, nothing private.
    // "Text my setup link to me" on the edit page (for Link / Apple Pay buyers, or a lost receipt). Nothing to type:
    // the short setup link only ever goes to the phone he paid with, so a stranger tapping it gets nothing.
    // Once per 10 minutes per app (kept on his Stripe customer as ll_at).
    if (act === 'textlink') {
      const slug = String(q.a || '').toLowerCase();
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"ok":false}'); }
      if (!SLUG.test(slug)) { res.statusCode = 400; return res.end('{"ok":false}'); }
      const o = await owner(slug).catch(() => null);
      if (!o) { res.statusCode = 404; return res.end('{"ok":false,"why":"unpaid"}'); }
      const d = String(o.phone || '').replace(/\D/g, '').slice(-10);
      if (d.length !== 10) return res.end('{"ok":false,"why":"nophone"}');
      const l4 = d.slice(-4);
      if (Date.now() - Number(o.meta.ll_at || 0) < 10 * 60e3) return res.end(JSON.stringify({ ok: true, l4, again: true }));
      if (o.cus) { const f = new URLSearchParams(); f.set('metadata[ll_at]', String(Date.now())); await stripe('POST', `/v1/customers/${o.cus}`, f).catch(() => null); }
      const sent = await require('./_alert').sendText(d, `Book Top Pro: here's your private setup link for ${appName(slug) || 'your app'}. Tap it to edit your app: ${setupUrl(slug)} Save this text.`, 'link');
      if (!sent) { res.statusCode = 502; return res.end('{"ok":false,"why":"send"}'); }
      return res.end(JSON.stringify({ ok: true, l4 }));
    }

    if (act === 'setup') {
      const slug = String(q.a || '').toLowerCase(), c = String(q.c || '').toLowerCase();
      res.setHeader('Cache-Control', 'no-store');
      let to = SLUG.test(slug) ? `/${slug}/` : '/';
      if (SLUG.test(slug) && /^[a-z0-9]{8}$/.test(c) && crypto.timingSafeEqual(Buffer.from(c), Buffer.from(setupCode(slug)))) {
        const o = await owner(slug);
        if (o && o.session) to = `/${slug}/done/?s=${o.session}`;
      }
      res.statusCode = 302; res.setHeader('Location', to); return res.end();
    }

    if (act === 'has') {
      const slug = String(q.a || '').toLowerCase();
      res.setHeader('Content-Type', 'application/json');
      if (!SLUG.test(slug)) { res.statusCode = 400; return res.end('{"kit":false}'); }
      const kit = !!(await findPaid(slug, 'app-oto'));
      const plan = kit && require('fs').existsSync(require('path').join(__dirname, '_data', 'b', planSlug(slug) + '.js'));
      if (kit && !plan) await retryPlan(slug);
      res.setHeader('Cache-Control', kit ? 'public, s-maxage=60, stale-while-revalidate=600' : 'no-store');
      return res.end(JSON.stringify({ kit, plan }));
    }

    if (act === 'plan') {
      const slug = String(q.a || '').toLowerCase(), sid = String(q.s || ''), em = String(q.em || '').trim().toLowerCase();
      if (!SLUG.test(slug) || !(await isApp(slug))) return oops('We could not find that app.', 404);
      let mine = false, session = '';
      if (/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) {
        try { const S = await stripe('GET', `/v1/checkout/sessions/${sid}`); mine = S.payment_status === 'paid' && (S.metadata || {}).slug === slug; session = sid; } catch (e) { mine = false; }
      }
      const o = await owner(slug);
      if (!mine && em && o && o.email === em) { mine = true; session = o.session; }
      if (!mine) {
        res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
        return res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Your 7-day plan</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 16px;line-height:1.6;color:#0f1c2e"><h1 style="font-size:24px">Open your 7-day plan</h1>${em ? '<p style="color:#C83266;font-weight:700">That email doesn\'t match this app. Use the email from your receipt.</p>' : ''}<p>Type the email you used when you paid.</p><form method="get" action="/api/app"><input type="hidden" name="do" value="plan"><input type="hidden" name="a" value="${slug}"><input name="em" type="email" required placeholder="you@email.com" style="width:100%;font-size:18px;padding:12px;border:2px solid #d9dde4;border-radius:10px;box-sizing:border-box"><button style="margin-top:12px;background:#173663;color:#fff;border:0;border-radius:12px;font-size:17px;font-weight:800;padding:13px 18px">Open my plan</button></form><p>Questions? Email hello@phyllenamanagement.com.</p></body>`);
      }
      if (!(await findPaid(slug, 'app-oto'))) return go(`${base(req, slug)}/done/`);
      const ps = planSlug(slug), built = require('fs').existsSync(require('path').join(__dirname, '_data', 'b', ps + '.js'));
      if (built) return go(`${process.env.SITE_URL ? process.env.SITE_URL.replace(/\/$/, '') : 'https://go.phyllenamanagement.com'}/p/${ps}?k=${planKey(ps)}${q.go === 'cb' ? '&go=cb' : ''}`);
      await retryPlan(slug);
      return oops("Your 7-day plan is being custom built for you right now. Check back later today. We'll also text and email you the link the moment it's ready.", 200);
    }

    if (act === 'buy') {
      const slug = String(q.a || '').toLowerCase();
      if (!SLUG.test(slug) || !appExists(slug)) return oops('We could not find that app.', 404);
      const b = base(req, slug), name = appName(slug) || 'Your';
      const f = new URLSearchParams();
      f.set('mode', 'payment');
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', String(FRONT));
      f.set('line_items[0][price_data][product_data][name]', `${name} booking app, ready to use today`);
      f.set('line_items[0][price_data][product_data][images][0]', `${b}/get/card.jpg`);
      f.set('line_items[0][price_data][product_data][description]', `Beat your competition to every job. No job in 30 days? Get your $${FRONT / 100} back.`);
      f.set('line_items[0][quantity]', '1');
      f.set('client_reference_id', slug);
      for (const k of ['metadata', 'payment_intent_data[metadata]']) { f.set(`${k}[slug]`, slug); f.set(`${k}[offer]`, 'app'); }
      f.set('payment_intent_data[statement_descriptor_suffix]', 'BOOK TOP PRO');
      f.set('customer_creation', 'always');
      f.set('phone_number_collection[enabled]', 'true');
      f.set('custom_text[submit][message]', `You get your booking app, edit link, first video ad, before + after, and listing words. Yours to keep. One time, $${FRONT / 100}. No subscription, no cut of your jobs. No job from it in 30 days? Text 704-741-3167 and get your $${FRONT / 100} back. The phone number above gets your booking texts. ` + TERMS);
      f.set('success_url', `${b}/yes/?s={CHECKOUT_SESSION_ID}`);
      f.set('cancel_url', `${b}/get/`);
      const s = await stripe('POST', '/v1/checkout/sessions', f);
      return go(s.url);
    }

    if (act === 'kit') {
      const slug = String(q.a || '').toLowerCase();
      if (!SLUG.test(slug) || !(await isApp(slug))) return oops('We could not find that app.', 404);
      const b = base(req, slug);
      const find = (offer) => findPaid(slug, offer);
      const paid = await find('app');
      if (!paid) return go(`${b}/get/`);
      if (await find('app-oto')) return go(`${b}/done/?plus=1`);
      const cust = typeof paid.customer === 'string' ? paid.customer : paid.customer && paid.customer.id;
      const f = new URLSearchParams();
      f.set('mode', 'payment');
      if (cust) f.set('customer', cust);
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', String(KIT_LATER));
      f.set('line_items[0][price_data][product_data][name]', 'Town Domination Kit');
      f.set('line_items[0][price_data][product_data][description]', 'Your 7-Day Kickstart Plan, the Secret Vault, the second free place, unlimited video ads and before + afters, and your badges. Your $27 counts toward the $197.');
      f.set('line_items[0][quantity]', '1');
      f.set('client_reference_id', slug);
      for (const k of ['metadata', 'payment_intent_data[metadata]']) { f.set(`${k}[slug]`, slug); f.set(`${k}[offer]`, 'app-oto'); f.set(`${k}[parent]`, 'later'); }
      f.set('custom_text[submit][message]', 'One time. No subscription. ' + TERMS);
      f.set('success_url', `${b}/done/?plus=1&s={CHECKOUT_SESSION_ID}`);
      f.set('cancel_url', `${b}/done/`);
      const C = await stripe('POST', '/v1/checkout/sessions', f);
      return go(C.url);
    }

    if (act === 'oto') {
      if (req.method !== 'POST') return oops('Use the button on the offer screen.', 405);
      const sid = String(q.s || (req.body && req.body.s) || '');
      if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) return oops('This offer link is missing your receipt.');
      const S = await stripe('GET', `/v1/checkout/sessions/${sid}?expand[]=payment_intent`);
      const m = S.metadata || {}, slug = m.slug || '';
      if (m.offer !== 'app' || S.payment_status !== 'paid' || !SLUG.test(slug)) return oops('We could not find your $27 app purchase.');
      const b = base(req, slug), done = `${b}/done/?plus=1&s=${sid}`;
      if (Date.now() / 1000 - S.created > 3 * 3600) return oops('This one-time offer has ended.', 410);
      const P = S.payment_intent && typeof S.payment_intent === 'object' ? S.payment_intent : null;
      const pm = P && (typeof P.payment_method === 'string' ? P.payment_method : P.payment_method && P.payment_method.id);
      const cust = typeof S.customer === 'string' ? S.customer : S.customer && S.customer.id;
      const meta = (f) => { for (const [k, v] of Object.entries({ slug, offer: 'app-oto', parent: sid })) f.set(`metadata[${k}]`, v); };
      if (pm && cust) {
        try {
          const f = new URLSearchParams({ amount: String(KIT), currency: 'usd', customer: cust, payment_method: pm, off_session: 'true', confirm: 'true',
            description: `${appName(slug) || slug} Town Domination Kit (one-time offer)`, statement_descriptor_suffix: 'BOOK TOP PRO' });
          meta(f);
          const K = await stripe('POST', '/v1/payment_intents', f, 'app-oto-' + sid);
          if (K.status === 'succeeded') { await tellHL(S, slug, 'app_kit', KIT / 100); return go(done); }
        } catch (e) { console.error('one-tap kit failed', e.code || e.message); }
      }
      // Bank wants a check, or the card can't be reused (some wallets): a normal $70 checkout, same price, card details prefilled when Stripe can.
      const f = new URLSearchParams();
      f.set('mode', 'payment');
      if (cust) f.set('customer', cust);
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', String(KIT));
      f.set('line_items[0][price_data][product_data][name]', 'Town Domination Kit (one-time offer)');
      f.set('line_items[0][quantity]', '1');
      f.set('client_reference_id', slug);
      for (const k of ['metadata', 'payment_intent_data[metadata]']) { f.set(`${k}[slug]`, slug); f.set(`${k}[offer]`, 'app-oto'); f.set(`${k}[parent]`, sid); }
      f.set('payment_intent_data[statement_descriptor_suffix]', 'BOOK TOP PRO');
      f.set('custom_text[submit][message]', 'One time. No subscription. ' + TERMS);
      f.set('success_url', done);
      f.set('cancel_url', `${b}/yes/?s=${sid}`);
      const C = await stripe('POST', '/v1/checkout/sessions', f);
      return go(C.url);
    }
    return oops('Nothing here.', 404);
  } catch (e) { console.error(e); return oops('Checkout is not working right now. Try again in a minute.', 502); }
};

// One-tap kit sale: no checkout session, so the webhook never sees it. Tell HighLevel here (same payload shape as the webhook).
async function tellHL(S, slug, offer, amount) {
  const cd = S.customer_details || {};
  if (offer === 'app_kit') await fireKitPlan(slug, S.id);
  if (!process.env.GHL_WEBHOOK_URL) return;
  const first = ((cd.name || '').trim().split(/\s+/)[0]) || 'there';
  const payload = appPayload({ slug, offer, amount, name: cd.name || '', first, email: cd.email || '', phone: cd.phone || '', session: S.id });
  try { const r = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); if (!r.ok) console.error('GHL failed', r.status); } catch (e) { console.error('GHL error', e.message); }
  const A = require('./_alert');
  await A.tellStaff(A.saleText(payload), 'sale').catch(() => false);
}
// Links in texts and emails always use the app domain.
function appPayload(o) {
  const b = `https://booktoppro.com/${o.slug}`;
  return {
    event: o.offer === 'app_kit' ? 'booking_app_kit_paid' : 'booking_app_paid', offer: o.offer, offer_detail: o.offer, tier: '',
    slug: o.slug, name: o.name, first_name: o.first, email: o.email, phone: o.phone, amount: o.amount,
    biz: o.biz || appName(o.slug) || '', app_url: `${b}/`, kit_url: `https://booktoppro.com/api/app?do=kit&a=${o.slug}`, done_url: setupUrl(o.slug), done_url_long: `${b}/done/?${o.offer === 'app_kit' ? 'plus=1&' : ''}s=${o.session}`, edit_url: `${b}/edit/?k=${editKey(o.slug)}`,
    tag: o.offer === 'app_kit' ? 'booking-app-kit' : 'booking-app-buyer', stripe_session: o.session,
  };
}
// $70 kit = the Kickstart 7-day plan (with the second free place, banners, Vault plays): ring the same plan builder a Kickstart sale rings.
// It builds /p/ks-<slug> and calls /api/ready, which sends the plan link by text and email (HighLevel "plan ready").
// The builder only accepts its Kickstart format: slug ks-..., town "Town, ST", no extra fields.
const CITY_ST = { tampa: 'FL', orlando: 'FL', jacksonville: 'FL', miami: 'FL', phoenix: 'AZ', tempe: 'AZ', mesa: 'AZ', houston: 'TX', dallas: 'TX',
  'san antonio': 'TX', austin: 'TX', 'fort worth': 'TX', columbus: 'OH', nashville: 'TN', memphis: 'TN', raleigh: 'NC', charlotte: 'NC', concord: 'NC',
  atlanta: 'GA', 'kansas city': 'MO', indianapolis: 'IN', birmingham: 'AL', louisville: 'KY', richmond: 'VA', greenville: 'SC', columbia: 'SC',
  'oklahoma city': 'OK', tulsa: 'OK' };
function planSlug(slug) { return 'ks-' + slug; }
// Paid kit, plan still not built (a failed run): ask the builder again, at most every 2 hours. The time is kept on his Stripe customer.
async function retryPlan(slug) {
  try {
    const o = await owner(slug);
    if (!o || !o.cus || !o.session || Date.now() - Number(o.meta.plan_fired || 0) < 2 * 3600e3) return 'wait';
    return await fireKitPlan(slug, o.session, o.cus);
  } catch (e) { console.error('plan retry error', e.message); return 'error'; }
}
async function fireKitPlan(slug, session, cus) {
  const token = (process.env.PLAN_BUILDER_TOKEN || '').trim();
  if (!token) return 'no-token';
  try {  // mark first, so a page open during the build doesn't start a second one
    if (!cus) { const pi = await findPaid(slug, 'app'); cus = pi && (typeof pi.customer === 'string' ? pi.customer : pi.customer && pi.customer.id); }
    if (cus) { const f = new URLSearchParams(); f.set('metadata[plan_fired]', String(Date.now())); await stripe('POST', `/v1/customers/${cus}`, f); }
  } catch (e) { console.error('plan_fired mark failed', e.message); }
  let i = appInfo(slug), lbiz = '';
  if (!i.trade) { const c = await liveCfg(slug).catch(() => null); if (c) { const P = { junk: 'junk', cleaning: 'cleaning', lawn: 'lawn', pressure: 'pressure-washing', handyman: 'handyman', moving: 'moving', flooring: 'flooring', painting: 'painting', pest: 'pest', pool: 'pool', fence: 'decks' }; i = { first: c.f, trade: P[c.k] || 'other', service: LIVE.TRADES[c.k].label, town: c.t }; lbiz = LIVE.biz(c); } }
  let town = String(i.town || '').trim();
  if (town && !/,\s*[A-Za-z]{2}$/.test(town)) {
    let addr = null;
    try { const S = await stripe('GET', `/v1/checkout/sessions/${session}`); addr = S.customer_details && S.customer_details.address; } catch (e) { addr = null; }
    town = townWithState(town, addr);
    if (!/,\s*[A-Za-z]{2}$/.test(town) && CITY_ST[town.toLowerCase()]) town = `${town}, ${CITY_ST[town.toLowerCase()]}`;
  }
  const clean = (v, n) => String(v || '').replace(/[|\n\r]/g, ' ').trim().slice(0, n);
  const ps = planSlug(slug), trade = i.trade || 'other';
  const text = `New Kickstart sale. slug=${ps} | first=${clean(i.first, 40)} | biz=${clean(appName(slug) || lbiz, 60)} | trade=${trade} | town=${clean(town, 60)} | session=${session} | ready=${readyToken(ps)}`
    + (trade === 'other' ? ` | service=${clean(i.service, 40).replace(/[^A-Za-z0-9 &'-]/g, '')}` : '');
  const url = process.env.PLAN_BUILDER_URL || 'https://api.anthropic.com/v1/claude_code/routines/trig_01UTRGeVpvjPEPx1ETb9x9NX/fire';
  try {
    const f = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!f.ok) console.error('kit plan builder fire failed', f.status);
    return String(f.status);
  } catch (e) { console.error('kit plan builder fire error', e.message); return 'error'; }
}
module.exports.appPayload = appPayload;
module.exports.fireKitPlan = fireKitPlan;
module.exports.planSlug = planSlug;
