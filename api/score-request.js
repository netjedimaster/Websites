// POST /api/score-request?t=<SCORE_HOOK_SECRET>
// HighLevel calls this (Webhook step in the "Free score form" workflow) when someone asks for a free score on phyllenamanagement.com.
// We turn the form into a score request and ring the score builder, which researches the business, puts the score page live
// at /s/<slug> and calls /api/score-ready. The builder never sees the lead's phone or email: they travel sealed and come back to us.
const crypto = require('crypto');
const { seal, scoreReadyToken } = require('./_plan');

// Form trade -> plan trade (a Kickstart plan template exists for it) plus the words the score page uses.
const TRADES = {
  'hvac': ['other', 'hvac', 'HVAC company'],
  'plumbing': ['other', 'plumbing', 'plumber'],
  'roofing': ['other', 'roofing', 'roofer'],
  'electrical': ['other', 'electrical', 'electrician'],
  'garage doors': ['other', 'garage door', 'garage door company'],
  'appliance repair': ['other', 'appliance repair', 'appliance repair tech'],
  'cleaning': ['cleaning', 'cleaning', 'cleaner'],
  'carpet cleaning': ['other', 'carpet cleaning', 'carpet cleaner'],
  'junk removal': ['junk', 'junk removal', 'junk removal business'],
  'moving': ['moving', 'moving', 'mover'],
  'lawn care': ['lawn', 'lawn care', 'lawn care business'],
  'handyman': ['handyman', 'handyman', 'handyman'],
  'painting': ['painting', 'painting', 'painter'],
  'pool service': ['pool', 'pool service', 'pool service'],
  'landscaping': ['other', 'landscaping', 'landscaper'],
  'pest control': ['pest', 'pest control', 'pest control business'],
  'power washing': ['pressure-washing', 'pressure washing', 'pressure washer'],
  'pressure washing': ['pressure-washing', 'pressure washing', 'pressure washer'],
};

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(body); }
function same(a, b) { a = String(a || ''); b = String(b || ''); return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); }
// Plain words only: no pipes, line breaks or symbols that could bend the request line.
function clean(v, max, re) { return String(v == null ? '' : v).replace(re || /[^A-Za-z0-9 &'.,-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise(ok => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => { const t = Buffer.concat(c).toString('utf8'); try { ok(JSON.parse(t)); } catch (e) { ok(Object.fromEntries(new URLSearchParams(t))); } }); req.on('error', () => ok({})); });
}
// HighLevel puts our "Custom Data" pairs under customData, and its own contact fields at the top level. Take ours first.
function pick(b, ...keys) {
  const cd = (b && typeof b.customData === 'object' && b.customData) || {};
  for (const k of keys) { if (cd[k] != null && String(cd[k]).trim()) return String(cd[k]); }
  for (const k of keys) { if (b && b[k] != null && typeof b[k] !== 'object' && String(b[k]).trim()) return String(b[k]); }
  return '';
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const hook = (process.env.SCORE_HOOK_SECRET || '').trim();
  if (!hook || !same(String((req.query && req.query.t) || ''), hook)) return send(res, 403, 'bad code');
  const b = await readBody(req);

  const email = pick(b, 'email').trim().toLowerCase();
  const phone = pick(b, 'phone').replace(/[^0-9+]/g, '');
  const first = clean(pick(b, 'first', 'first_name'), 40, /[^A-Za-z' -]/g) || 'there';
  const biz = clean(pick(b, 'biz', 'company_name', 'organization', 'business'), 80);
  const tradeLabel = clean(pick(b, 'trade', 'Your trade'), 40).toLowerCase();
  const town = clean(pick(b, 'city', 'town'), 60);
  const website = clean(pick(b, 'website'), 100, /[^A-Za-z0-9./:_-]/g).replace(/^https?:\/\//i, '');
  const smsRaw = String(pick(b, 'sms_ok', 'consent_transactional', 'Consent Transactional') || '').trim();
  const smsOk = !!smsRaw && !/^(no|false|off|0|\[\]|null|undefined)$/i.test(smsRaw);
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 200, 'skipped: no email');
  if (!biz) return send(res, 200, 'skipped: no business name');
  // Spam gate: every score costs research credits, so skip what a real owner wouldn't send.
  const tenDigits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!/^[2-9]\d{9}$/.test(tenDigits)) return send(res, 200, 'skipped: no real phone');
  if (/https?:|www\.|\.(com|net|ru|xyz)\b|[<>]/i.test(pick(b, 'biz', 'company_name', 'organization', 'business') + ' ' + pick(b, 'first', 'first_name'))) return send(res, 200, 'skipped: looks like spam');
  if (first === 'there' && !town) return send(res, 200, 'skipped: no name or town');

  const [trade, service, pro] = TRADES[tradeLabel] || ['other', '', ''];
  const digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const area = /^\d{10}$/.test(digits) ? digits.slice(0, 3) : '';
  // Same email, same link: a second request resends the score instead of building a new one.
  const tag = crypto.createHmac('sha256', process.env.PLAN_SECRET || '').update('score-slug:' + email).digest('hex').slice(0, 6);
  const slug = 'fs-' + (first.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12) || 'biz') + '-' + tag;
  const c = seal({ e: email, p: phone, n: clean(pick(b, 'full_name', 'name'), 80) || first, s: smsOk ? 1 : 0, id: clean(pick(b, 'contact_id'), 40, /[^A-Za-z0-9]/g) });

  const token = (process.env.SCORE_BUILDER_TOKEN || '').trim();
  if (!token) return send(res, 200, 'no-token ' + slug);
  const fireUrl = process.env.SCORE_BUILDER_URL;
  if (!fireUrl) return send(res, 200, 'no-url ' + slug);
  const text = `New free score request. slug=${slug} | first=${first} | biz=${biz} | trade=${trade} | service=${service} | pro=${pro} | town=${town} | area=${area} | website=${website} | ready=${scoreReadyToken(slug)} | c=${c}`;
  try {
    const f = await fetch(fireUrl, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!f.ok) {
      let why = '';
      try { const j = await f.json(); why = [j && j.error && j.error.type, j && j.error && j.error.message].filter(Boolean).join(': '); } catch (e) { why = ''; }
      console.error('score builder fire failed', f.status, why.replace(/sk-ant-[A-Za-z0-9_-]+/g, '[token]'));
      return send(res, 200, `builder=${f.status} ${slug}`);
    }
  } catch (e) { console.error('score builder fire error', e.message); return send(res, 200, 'builder=error ' + slug); }
  console.log('score requested', slug);
  return send(res, 200, 'ok ' + slug);
};
