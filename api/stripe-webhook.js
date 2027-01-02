// Stripe calls this when someone pays. We check it's really Stripe, then hand the buyer to GHL
// (contact, tag, plan link text and email, ping to Phyllena) through a GHL inbound webhook.
const crypto = require('crypto');
const { planKey, siteUrl, buyerName, readyToken, launchKey } = require('./_plan');
const { townWithState } = require('./_town');
const { shortFor, shortCode } = require('./_short');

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
  if (s.payment_status !== 'paid') { res.statusCode = 200; return res.end('not paid'); }
  const m = s.metadata || {};
  const offer = m.offer || 'plan';
  // Booking app sales (api/app.js): $27 app, or the $70 kit when the one-tap charge fell back to a checkout.
  if (m.offer === 'app' || m.offer === 'app-oto') {
    const slugA = s.client_reference_id || m.slug || '', cdA = s.customer_details || {};
    const payloadA = require('./app').appPayload({ slug: slugA, offer: m.offer === 'app' ? 'app' : 'app_kit', amount: (s.amount_total || 0) / 100,
      biz: m.biz || '', name: cdA.name || '', first: ((cdA.name || '').trim().split(/\s+/)[0]) || 'there', email: cdA.email || '', phone: cdA.phone || '', session: s.id });
    // The after-sale check may already have sent this sale to HighLevel itself (hl_rs on the customer): don't text the buyer twice.
    let resent = false;
    const cusA = typeof s.customer === 'string' ? s.customer : '';
    if (cusA && process.env.STRIPE_SECRET_KEY) {
      try { const c = await (await fetch(`${process.env.STRIPE_API_BASE || 'https://api.stripe.com'}/v1/customers/${cusA}`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } })).json(); resent = !!(c && c.metadata && c.metadata.hl_rs); } catch (e) { resent = false; }
    }
    if (process.env.GHL_WEBHOOK_URL && !resent) {
      const r = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadA) });
      if (!r.ok) { console.error('GHL webhook failed', r.status); res.statusCode = 500; return res.end('ghl failed'); }
    }
    // Tell Bo + Phyllena right away, so whoever answers the chats knows this seller paid. Never fails the webhook.
    const A = require('./_alert');
    await A.tellStaff(A.saleText(payloadA), 'sale').catch(() => false);
    const kitFire = m.offer === 'app-oto' ? await require('./app').fireKitPlan(slugA, s.id) : '';
    res.statusCode = 200; return res.end('ok app' + (kitFire ? ' plan-builder=' + kitFire : ''));
  }
  // Direct tier sales (Compare page, or Whole Town from a plan page). From Compare they carry no slug.
  const direct = /^(na|wt)-(setup|monthly)$/.test(offer) ? offer.replace('-', '_') : '';
  const slug = s.client_reference_id || m.slug || '';
  if (!slug && !direct) { res.statusCode = 200; return res.end('no slug'); }
  const site = siteUrl(req), key = slug ? planKey(slug) : '', cd = s.customer_details || {};
  const tier = direct ? offer.slice(0, 2) : (offer === 'setup' || offer === 'monthly') ? 'na' : '';
  const isSetup = offer === 'setup' || /-setup$/.test(offer);
  const isMonthly = offer === 'monthly' || /-monthly$/.test(offer);
  const amount = (s.amount_total || 0) / 100;
  // Business name and plan file (score-page buyers have a plan file before they pay; cold /kickstart buyers don't yet).
  let file = '';
  try { if (slug) file = require('fs').readFileSync(require('path').join(__dirname, '_data', 'b', slug + '.js'), 'utf8'); } catch (e) { file = ''; }
  const fileBiz = (file.match(/"biz":\s*"([^"]{1,80})"/) || [])[1] || '';
  // A free score file ("light": true) has only the score research; paying for the plan sends it back to the score builder to finish.
  const light = /"light":\s*true/.test(file);
  const planReady = offer === 'plan' && m.source !== 'kickstart' && !!file && !light;
  // The last line of the welcome email, so one email fits all three setups.
  const launchNote = !isSetup ? ''
    : offer === 'setup' && amount <= 150 ? 'The first $150 of your setup is in. The other $150 and your first $297 month are due on launch day, when your business number is live, about 3 weeks from now. Nothing goes live before then.'
    : tier === 'wt' ? 'Your setup is paid. Your $497 a month starts on launch day, when your business number is live, about 3 weeks from now.'
    : 'Your setup is paid. Your $297 a month starts on launch day, when your business number is live, about 3 weeks from now.';
  const who = buyerName(cd, m, slug), first = who.first;
  // Short plan link (/p/<business>-<code>) like the plan-ready text; long link if the file has no business name.
  const sh = slug ? shortFor(slug) : '';
  const planLink = !slug ? '' : sh ? `${site}/p/${sh}-${shortCode(slug)}` : `${site}/p/${slug}?k=${key}`;
  const payload = {
    // GHL routes on "offer": plan (cold Kickstart, plan being built), plan_ready (plan exists, send the link now),
    // setup (any setup paid: split, NA or WT), launch (first monthly payment, they're live). offer_detail keeps the exact product.
    event: planReady ? 'kickstart_plan_ready' : direct ? direct + (isSetup ? '_paid' : '_started') : offer === 'setup' ? 'na_setup_paid' : offer === 'monthly' ? 'na_monthly_started' : 'booked_solid_paid',
    offer: planReady ? 'plan_ready' : isSetup ? 'setup' : isMonthly ? 'launch' : offer, offer_detail: offer, tier,
    slug, zip: m.zip || '', trade: m.trade || (file.match(/"trade":\s*"([a-z-]+)"/) || [])[1] || '',
    name: who.name, first_name: first, email: cd.email || '', phone: cd.phone || '',
    amount, monthly_price: tier === 'wt' ? 497 : tier === 'na' ? 297 : '', launch_note: launchNote,
    plan_url: planLink, jobs_url: planLink ? `${planLink}${planLink.includes('?') ? '&' : '?'}view=jobs` : '', upgrade_url: slug ? `${site}/u/${slug}?k=${key}` : '',
    // Setup paid: Phyllena's one-tap launch-day charge (saved card). Internal only, never in a customer text.
    launch_url: isSetup && s.payment_intent ? `${site}/api/launch?pi=${s.payment_intent}&t=${launchKey(s.payment_intent)}` : '',
    source: m.source || '', biz: m.biz || fileBiz || 'your business', service: m.service || '', town: townWithState(m.town, cd.address),
    tag: direct ? offer + '-paid' : planReady ? 'kickstart-plan-ready' : (m.source === 'kickstart' || light) && offer === 'plan' ? 'kickstart-buyer' : isSetup ? 'na-setup-paid' : isMonthly ? 'na-monthly' : 'booked-solid-buyer', stripe_session: s.id,
  };
  if (process.env.GHL_WEBHOOK_URL) {
    const r = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!r.ok) { console.error('GHL webhook failed', r.status); res.statusCode = 500; return res.end('ghl failed'); } // Stripe retries
  }
  // A cold Kickstart sale (bought on /kickstart, no plan file yet): ring the plan builder so the plan gets researched and built now.
  // Only the slug, first name, business, trade, town, service (for "Something else") and Stripe session id go out. No phone or email.
  let fire = '';
  const builderToken = (process.env.PLAN_BUILDER_TOKEN || '').trim(); // a pasted token can carry a stray space or line break
  if (payload.tag === 'kickstart-buyer' && !light) fire = builderToken ? 'sent' : 'no-token';
  if (payload.tag === 'kickstart-buyer' && !light && builderToken) {
    const fireUrl = process.env.PLAN_BUILDER_URL || 'https://api.anthropic.com/v1/claude_code/routines/trig_01UTRGeVpvjPEPx1ETb9x9NX/fire';
    const ready = readyToken(slug);
    const text = `New Kickstart sale. slug=${slug} | first=${payload.first_name} | biz=${m.biz || ""} | trade=${payload.trade} | town=${payload.town} | session=${s.id} | ready=${ready}` + (payload.service ? ` | service=${payload.service}` : '');
    try {
      const f = await fetch(fireUrl, { method: 'POST', headers: { Authorization: `Bearer ${builderToken}`, 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      fire = String(f.status);
      if (!f.ok) {
        // Show the API's own error type and message (never the token) so a failure is readable in Stripe.
        let why = '';
        try { const j = await f.json(); why = [j && j.error && j.error.type, j && j.error && j.error.message].filter(Boolean).join(': '); } catch (e) { why = ''; }
        if (why) fire += ' ' + why.replace(/sk-ant-[A-Za-z0-9_-]+/g, '[token]').slice(0, 200);
        console.error('plan builder fire failed', fire);
      }
    } catch (e) { fire = 'error'; console.error('plan builder fire error', e.message); }
  }
  // A free score buyer: the score builder researches the full plan into their existing file, then calls /api/ready.
  if (payload.tag === 'kickstart-buyer' && light) {
    const scoreToken = (process.env.SCORE_BUILDER_TOKEN || '').trim();
    fire = scoreToken && process.env.SCORE_BUILDER_URL ? 'sent' : 'no-token';
    if (fire === 'sent') {
      const text = `Free score upgrade. slug=${slug} | session=${s.id} | ready=${readyToken(slug)}`;
      try {
        const f = await fetch(process.env.SCORE_BUILDER_URL, { method: 'POST', headers: { Authorization: `Bearer ${scoreToken}`, 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
        fire = String(f.status);
        if (!f.ok) console.error('score builder upgrade fire failed', fire);
      } catch (e) { fire = 'error'; console.error('score builder upgrade fire error', e.message); }
    }
  }
  console.log('paid', slug || offer);
  // Stripe shows this body on each delivery, so the plan builder result is visible there (status code only, no secrets).
  res.statusCode = 200; res.end(fire ? `ok plan-builder=${fire}` : 'ok');
}
module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
