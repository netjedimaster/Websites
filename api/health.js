// GET  /api/health              -> today's system check as JSON (colors, counts and ages only: no names, phones or emails).
// POST /api/health?alert=<ids>  -> emails Bo (HighLevel workflow "System alert", Vercel HL_ALERT_HOOK + ALERT_EMAIL) about those problems,
//                                  but only the ones that are really red right now. The hourly GitHub checker calls this once per new problem.
// Checks: (1) every free score request got a score page, (2) every $97 plan payment got a built plan.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const HOUR = 3600e3;
const DIR = path.join(__dirname, '_data', 'b');
// Bo's own test buys and leads that should never ring the alarm (comma separated slugs or emails in Vercel).
const IGNORE = new Set(String(process.env.HEALTH_IGNORE || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean));

function send(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj, null, 1)); }
function fileFor(slug) { try { return fs.readFileSync(path.join(DIR, slug + '.js'), 'utf8'); } catch (e) { return ''; } }
function shortId(s) { return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 8); }
function worst(list) { return list.includes('red') ? 'red' : list.includes('yellow') ? 'yellow' : list.includes('gray') ? 'gray' : 'green'; }
// Hours that count toward "1 business day": Saturday and Sunday (Eastern) don't count.
function businessHours(fromMs, toMs) {
  let h = 0;
  for (let t = fromMs; t < toMs; t += HOUR) {
    const day = new Date(t - 5 * HOUR).getUTCDay();
    if (day !== 0 && day !== 6) h += Math.min(1, (toMs - t) / HOUR);
  }
  return h;
}

// (2) Every $97 plan payment in the last 7 days has a built plan. Yellow after 4 hours, red after 1 business day.
async function planCheck(now) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { id: 'plans', name: 'Paid plans built', color: 'gray', summary: 'Stripe key missing', items: [] };
  const base = (process.env.STRIPE_API_BASE || 'https://api.stripe.com').replace(/\/$/, '');
  const since = Math.floor((now - 7 * 24 * HOUR) / 1000);
  const r = await fetch(`${base}/v1/checkout/sessions?limit=100&status=complete&created[gte]=${since}`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) return { id: 'plans', name: 'Paid plans built', color: 'red', summary: `Stripe did not answer (${r.status})`, items: [] };
  const j = await r.json();
  const items = [];
  let paid = 0;
  for (const s of j.data || []) {
    const m = s.metadata || {};
    if (s.payment_status !== 'paid' || (m.offer || '') !== 'plan') continue;
    const slug = String(s.client_reference_id || m.slug || '').toLowerCase();
    if (!slug || IGNORE.has(slug) || IGNORE.has(String((s.customer_details || {}).email || '').toLowerCase())) continue;
    paid++;
    const f = fileFor(slug);
    if (f && !/"light":\s*true/.test(f)) continue; // built
    const ageH = (now - s.created * 1000) / HOUR, bizH = businessHours(s.created * 1000, now);
    const color = bizH >= 24 ? 'red' : ageH >= 4 ? 'yellow' : 'green';
    items.push({ id: 'plan-' + shortId(s.id), color, age_h: +ageH.toFixed(1), what: 'Paid $97, plan not built yet', _who: [m.first || (s.customer_details || {}).name || '', m.biz || '', m.town || ''].filter(Boolean).join(', '), _ref: slug });
  }
  const waiting = items.length;
  return { id: 'plans', name: 'Paid plans built', color: worst(items.map(i => i.color)), summary: waiting ? `${waiting} of ${paid} plan${paid === 1 ? '' : 's'} this week not built yet` : `All ${paid} plan${paid === 1 ? '' : 's'} this week built`, items };
}

// (1) Every free score form lead in the last 3 days got a score page. Yellow after 1 hour, red after 3 hours.
// Reads the form submissions from HighLevel (needs a HighLevel private integration key in Vercel as HL_API_KEY).
async function scoreCheck(now) {
  const key = (process.env.HL_API_KEY || '').trim();
  if (!key) return { id: 'scores', name: 'Free scores delivered', color: 'gray', summary: 'Waiting for the HighLevel key', items: [] };
  const loc = process.env.HL_LOCATION_ID || 'mvR8IqYRbOhqOtdg0WBM';
  const form = process.env.HL_SCORE_FORM_ID || '';
  const day = d => new Date(d).toISOString().slice(0, 10);
  const q = new URLSearchParams({ locationId: loc, startAt: day(now - 3 * 24 * HOUR), endAt: day(now + 24 * HOUR), limit: '100' });
  if (form) q.set('formId', form);
  const r = await fetch(`https://services.leadconnectorhq.com/forms/submissions?${q}`, { headers: { Authorization: `Bearer ${key}`, Version: '2021-07-28', Accept: 'application/json' } });
  if (!r.ok) return { id: 'scores', name: 'Free scores delivered', color: 'yellow', summary: `HighLevel did not answer (${r.status})`, items: [] };
  const j = await r.json();
  const files = fs.readdirSync(DIR).filter(n => n.startsWith('fs-'));
  const items = [];
  let leads = 0, skipped = 0;
  for (const s of j.submissions || []) {
    const o = s.others || {};
    const email = String(s.email || o.email || '').trim().toLowerCase();
    if (!email || IGNORE.has(email)) continue;
    // Same gate as api/score-request.js: no real phone means it was skipped on purpose (spam, or one of Bo's own tests).
    const phone = String(o.phone || s.phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (!/^[2-9]\d{9}$/.test(phone)) { skipped++; continue; }
    leads++;
    const tag = crypto.createHmac('sha256', process.env.PLAN_SECRET || '').update('score-slug:' + email).digest('hex').slice(0, 6);
    if (files.some(n => n.endsWith('-' + tag + '.js'))) continue; // score page built
    const ageH = (now - Date.parse(s.createdAt)) / HOUR;
    const color = ageH >= 3 ? 'red' : ageH >= 1 ? 'yellow' : 'green';
    items.push({ id: 'score-' + shortId(s.id || email), color, age_h: +ageH.toFixed(1), what: 'Asked for a free score, no score page yet', _who: [s.name || o.first_name || '', o.company_name || o.organization || ''].filter(Boolean).join(', '), _ref: 'fs-*-' + tag });
  }
  return { id: 'scores', name: 'Free scores delivered', color: worst(items.map(i => i.color)), summary: (items.length ? `${items.length} of ${leads} leads waiting on a score` : `All ${leads} leads in 3 days got a score`) + (skipped ? ` (${skipped} skipped, no real phone)` : ''), items };
}

// Pages the GitHub checker watches from outside Vercel. Before emailing about one, we look at it again from here.
const SITES = {
  'site-home': ['Agency website', 'https://phyllenamanagement.com/', c => c >= 200 && c < 400],
  'site-kickstart': ['Kickstart sales page', 'https://go.phyllenamanagement.com/kickstart', c => c >= 200 && c < 400],
  'site-score': ['Score pages', 'https://go.phyllenamanagement.com/s/sample-cleaning', c => c >= 200 && c < 400],
  'site-api': ['Checkout (api)', 'https://go.phyllenamanagement.com/api/checkout', c => c === 400], // no name code -> 400 means the function is alive
};
async function siteDown(id) {
  const [, url, good] = SITES[id];
  try { const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) }); return good(r.status) ? '' : 'answered ' + r.status; } catch (e) { return 'no answer'; }
}

async function run() {
  const now = Date.now();
  const checks = await Promise.all([scoreCheck(now), planCheck(now)].map(p => p.catch(e => ({ id: 'error', name: 'Checker', color: 'red', summary: 'Check crashed: ' + String(e.message).slice(0, 120), items: [] }))));
  return { checked_at: new Date(now).toISOString(), color: worst(checks.map(c => c.color)), checks };
}
// Public view: drop the fields that start with _ (names, slugs).
function publicView(r) { return JSON.parse(JSON.stringify(r, (k, v) => (k.startsWith('_') ? undefined : v))); }

module.exports = async (req, res) => {
  const r = await run();
  const ask = String((req.query && req.query.alert) || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 10);
  if (req.method !== 'POST' || !ask.length) return send(res, 200, publicView(r));
  const reds = r.checks.flatMap(c => c.items.map(i => ({ ...i, check: c.name }))).filter(i => i.color === 'red' && ask.includes(i.id));
  for (const id of ask.filter(a => SITES[a])) {
    const why = await siteDown(id);
    if (why) reds.push({ id, check: 'Site up', what: `${SITES[id][0]} is down (${why})`, age_h: 0, _who: '', _ref: SITES[id][1] });
  }
  const sent = [];
  for (const i of reds) {
    const hook = process.env.HL_ALERT_HOOK; // its own HighLevel workflow ("System alert"), not the sales router
    if (!hook) break;
    const body = { offer: 'system_alert', event: 'system_alert', tag: 'system-alert', alert_id: i.id, alert_check: i.check,
      alert_text: `${i.check}: ${i.what}${i.age_h ? ` (${Math.round(i.age_h)} hours)` : ''}. ${i._who ? 'Who: ' + i._who + '. ' : ''}Ref: ${i._ref}`,
      first_name: 'Bo', email: process.env.ALERT_EMAIL || '' };
    const g = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (g.ok) sent.push(i.id);
  }
  return send(res, 200, { sent });
};
