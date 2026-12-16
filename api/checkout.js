// GET /api/checkout?b=<person-link>          ->  $97 Neighborhood Kickstart checkout. After paying: upgrade offer.
// GET /api/checkout?b=<person-link>&o=setup[&s=<$97 receipt>][&zip=][&trade=]  ->  Neighborhood Authority setup for a $97 buyer (api/_deal.js):
//                                               right after buying (receipt under 3 hours old) $150 now + $150 on launch day; later in the
//                                               credit window $300 up front; after it $397. Stops before payment if their trade+ZIP is taken.
//                                               The card is saved so Phyllena can charge launch day with one tap (api/launch.js).
// GET /api/checkout?b=<person-link>&o=monthly ->  $297 a month subscription. Phyllena texts this link on launch day. If they paid the
//                                               $150 first half, this checkout also charges the other $150 today. Their site, number and
//                                               door hangers go live only after this is paid.
// Direct links for owners who skip the $97 plan (Phyllena sends these after the sales call, no person-link needed):
// GET /api/checkout?o=na          ->  $397 Neighborhood Authority setup     GET /api/checkout?o=na-monthly ->  $297 a month
// GET /api/checkout?o=wt          ->  $697 Whole Town setup                 GET /api/checkout?o=wt-monthly ->  $497 a month
// Add &trade=<trade>&zip=<zip> to o=na or o=wt (public Compare page): stops before payment if that trade+ZIP is taken.
// GET /api/checkout?o=ks&first=&biz=&trade=&town=  ->  $197 Neighborhood Kickstart from the general /kickstart page (no score page first).
//                                               Makes a new person-link ks-<name>-<random>. The plan is researched after payment and goes
//                                               up at /p/<link> once api/_data/b/<link>.js is added; until then that link says it is being built.
// No payment_method_types are set, so every method turned on in the Stripe dashboard shows (card, Apple Pay, Cash App, Afterpay...).
const { planKey, siteUrl, SLUG_RE, buyerFirst } = require('./_plan');
const { setupDeal } = require('./_deal');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

const DIRECT = {
  'na': { cents: 39700, tier: 'na', offer: 'na-setup', name: 'Neighborhood Authority setup', desc: 'Website with instant price and booking, business texting number, door hangers and cards. $297 a month starts the day you launch.' },
  'na-monthly': { cents: 29700, tier: 'na', offer: 'na-monthly', name: 'Neighborhood Authority monthly', monthly: true },
  'wt': { cents: 69700, tier: 'wt', offer: 'wt-setup', name: 'Whole Town setup', desc: 'Website, business texting number, Google profile and listings, door hangers and cards. $497 a month starts the day you launch.' },
  'wt-monthly': { cents: 49700, tier: 'wt', offer: 'wt-monthly', name: 'Whole Town monthly', monthly: true },
};

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.b) || '').toLowerCase();
  const site = siteUrl(req);
  const back = (msg) => { res.statusCode = 400; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(msg + ' Email Phyllena at hello@phyllenamanagement.com with KICKSTART in the subject and she will send a fresh link.'); };
  const direct = DIRECT[String((req.query && req.query.o) || '')];
  if (direct) {
    // One business per trade per ZIP. A buyer coming from their plan page gives a ZIP; if that trade is taken there, stop before payment.
    const zip = String((req.query && req.query.zip) || '').replace(/\D/g, '').slice(0, 5);
    // From the public Compare page the owner picks a trade instead of having a person-link.
    const tq = String((req.query && req.query.trade) || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 30);
    if (zip && !direct.monthly && (SLUG_RE.test(slug) || tq)) {
      const t = spotTaken(slug, zip, tq);
      if (t) return takenPage(zip, t);
    }
    return directCheckout(direct, zip, tq);
  }
  if (String((req.query && req.query.o) || '') === 'ks') return kickstartCheckout();
  if (!SLUG_RE.test(slug)) return back('This checkout link is missing your name code.');
  try {
    // Only people with a page can check out.
    // A buyer from the general Kickstart page has no file until the plan is built: setup is open to them once Stripe shows their $97.
    const offer = String((req.query && req.query.o) || '');
    const setup = offer === 'setup';
    const monthly = offer === 'monthly';
    const hasFile = require('fs').existsSync(require('path').join(__dirname, '_data', 'b', slug + '.js'));
    if (!hasFile && !(/^ks-/.test(slug) && setup)) return back('We could not find your plan.');
    const sid = String((req.query && req.query.s) || '');
    const deal = setup ? await setupDeal(slug, sid) : null;
    // A /kickstart buyer has no file yet: setup opens once Stripe shows their $97. Just paid and Stripe hasn't caught up? Try again, never a dead end.
    if (setup && !hasFile && deal.mode === 'none') return retryPage();
    const f = new URLSearchParams();
    if (setup) {
      const zip = String((req.query && req.query.zip) || '').replace(/\D/g, '').slice(0, 5);
      const tq = String((req.query && req.query.trade) || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 30);
      if (zip) {
        const t = spotTaken(hasFile ? slug : '', zip, tq);
        if (t) return takenPage(zip, t);
        f.set('metadata[zip]', zip); f.set('payment_intent_data[metadata][zip]', zip);
      }
      if (tq && !hasFile) { f.set('metadata[trade]', tq); f.set('payment_intent_data[metadata][trade]', tq); }
    }
    const key = planKey(slug);
    if (monthly) {
      f.set('mode', 'subscription');
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', '29700');
      f.set('line_items[0][price_data][recurring][interval]', 'month');
      f.set('line_items[0][price_data][product_data][name]', 'Neighborhood Authority monthly');
      f.set('line_items[0][quantity]', '1');
      // Paid only the first $150 of setup? The second half rides on the first monthly payment.
      if (await paidFirstHalf(slug)) {
        f.set('line_items[1][price_data][currency]', 'usd');
        f.set('line_items[1][price_data][unit_amount]', '15000');
        f.set('line_items[1][price_data][product_data][name]', 'Neighborhood Authority setup, second half');
        f.set('line_items[1][quantity]', '1');
        f.set('metadata[setup_second_half]', '1');
      }
      f.set('client_reference_id', slug);
      f.set('metadata[slug]', slug);
      f.set('metadata[offer]', 'monthly');
      f.set('subscription_data[metadata][slug]', slug);
      f.set('subscription_data[metadata][offer]', 'monthly');
      f.set('phone_number_collection[enabled]', 'true');
      f.set('custom_text[submit][message]', '$297 a month, month to month. Cancel anytime. Your site, number and door hangers go live once this is paid. By paying, you agree to our [service terms](https://go.phyllenamanagement.com/terms/) and to get texts and emails from Phyllena Management about your account. Reply STOP to opt out.');
      f.set('success_url', `${site}/welcome/live.html?n=${encodeURIComponent(buyerFirst(slug))}`);
      f.set('cancel_url', `${site}/welcome/live.html?n=${encodeURIComponent(buyerFirst(slug))}&c=1`);
      return go(f);
    }
    f.set('mode', 'payment');
    let half = false;
    if (!setup && process.env.STRIPE_PRICE_ID) {
      f.set('line_items[0][price]', process.env.STRIPE_PRICE_ID);
    } else {
      f.set('line_items[0][price_data][currency]', 'usd');
      const cents = setup ? deal.cents : 9700;
      half = setup && cents === 15000;
      f.set('line_items[0][price_data][product_data][name]', !setup ? 'Neighborhood Kickstart (7-day plan)' : cents === 15000 ? 'Neighborhood Authority setup, first half' : 'Neighborhood Authority setup');
      f.set('line_items[0][price_data][unit_amount]', String(cents));
      if (setup) f.set('line_items[0][price_data][product_data][description]', cents === 15000
        ? 'Website with booking built in, business texting number, door hangers. The other $150 and your first $297 month are charged to this card the day you launch.'
        : 'Website with booking built in, business texting number, door hangers. $297 a month starts the day you launch, charged to this card.');
    }
    f.set('line_items[0][quantity]', '1');
    f.set('client_reference_id', slug);
    f.set('metadata[slug]', slug);
    f.set('metadata[offer]', setup ? 'setup' : 'plan');
    f.set('payment_intent_data[metadata][slug]', slug);
    f.set('payment_intent_data[metadata][offer]', setup ? 'setup' : 'plan');
    f.set('phone_number_collection[enabled]', 'true');
    f.set('customer_creation', 'always');
    // Setup: keep the card so launch day is one tap for Phyllena, not a link the buyer has to find and pay.
    if (setup) f.set('payment_intent_data[setup_future_usage]', 'off_session');
    // Consent for the plan texts and emails (and the launch-day charge), shown above the Pay button.
    f.set('custom_text[submit][message]', (setup ? (half
      ? 'We keep this card on file and charge the other $150 plus your first $297 month on launch day, when your texting number is live. We text you before we charge it. '
      : 'We keep this card on file and start your $297 a month on launch day, when your texting number is live. We text you before we charge it. ') : '')
      + 'By paying, you agree to our [service terms](https://go.phyllenamanagement.com/terms/) and to get texts and emails from Phyllena Management about your plan and setup. Message and data rates may apply. Reply STOP to opt out.');
    if (setup) {
      // Thank-you page: "Payment received", what happens next, and the kickoff call calendar.
      f.set('success_url', `${site}/welcome/?n=${encodeURIComponent(buyerFirst(slug))}${half ? '&h=1' : ''}`);
      f.set('cancel_url', `${site}/u/${slug}?k=${key}`);
    } else {
      f.set('success_url', `${site}/u/${slug}?k=${key}&paid=1&s={CHECKOUT_SESSION_ID}`);
      f.set('cancel_url', `${site}/s/${slug}`);
    }
    return go(f);
  } catch (e) { console.error(e); back('Checkout is not working right now.'); }

  // Direct sale after a call: setup as a one-time payment, or the monthly plan as a subscription.
  // api/_data/taken.json lists claimed spots: [{"trade":"cleaning","zips":["28027"],"status":"Taken"}]. Synced from Phyllena's desk (Taken + On hold).
  function spotTaken(s, zip, tq) {
    try {
      let trade = '';
      if (SLUG_RE.test(s)) {
        const file = require('fs').readFileSync(require('path').join(__dirname, '_data', 'b', s + '.js'), 'utf8');
        const m = file.match(/"trade"\s*:\s*"([a-z-]+)"/);
        if (m) trade = m[1];
      }
      if (!trade) trade = tq || '';
      if (!trade) return '';
      const list = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '_data', 'taken.json'), 'utf8'));
      return list.some((x) => x.trade === trade && [].concat(x.zips || x.zip || []).map(String).includes(zip)) ? trade : '';
    } catch (e) { return ''; }
  }
  function takenPage(zip, trade) {
    res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const body = encodeURIComponent(`WAITING LIST ${trade} ${zip}`);
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Spot taken</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;line-height:1.6;color:#2b2530;background:#fff"><h1 style="color:#173663">That spot is taken right now.</h1><p>We only work with one ${trade.replace(/-/g, ' ')} business in ZIP code ${zip}, and someone already has it. You were not charged.</p><p>Want first dibs if it opens up, or a spot in a ZIP next door?</p><p><a href="sms:+17047413167?&body=${body}" style="display:inline-block;background:#c83266;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px">Put me on the waiting list</a></p></body></html>`);
  }
  function directCheckout(d, zip, tq) {
    const f = new URLSearchParams();
    if (zip) { f.set('metadata[zip]', zip); if (!d.monthly) f.set('payment_intent_data[metadata][zip]', zip); }
    if (tq) { f.set('metadata[trade]', tq); if (!d.monthly) f.set('payment_intent_data[metadata][trade]', tq); }
    f.set('mode', d.monthly ? 'subscription' : 'payment');
    f.set('line_items[0][price_data][currency]', 'usd');
    f.set('line_items[0][price_data][unit_amount]', String(d.cents));
    if (d.monthly) f.set('line_items[0][price_data][recurring][interval]', 'month');
    f.set('line_items[0][price_data][product_data][name]', d.name);
    if (d.desc) f.set('line_items[0][price_data][product_data][description]', d.desc);
    f.set('line_items[0][quantity]', '1');
    f.set('metadata[offer]', d.offer);
    // From a buyer's plan page (?b=<person-link>): tag the sale so Phyllena knows which Kickstart buyer upgraded.
    const from = SLUG_RE.test(slug) && require('fs').existsSync(require('path').join(__dirname, '_data', 'b', slug + '.js')) ? slug : '';
    if (from) { f.set('client_reference_id', from); f.set('metadata[slug]', from); f.set(d.monthly ? 'subscription_data[metadata][slug]' : 'payment_intent_data[metadata][slug]', from); }
    if (d.monthly) f.set('subscription_data[metadata][offer]', d.offer);
    else { f.set('payment_intent_data[metadata][offer]', d.offer); f.set('customer_creation', 'always'); f.set('payment_intent_data[setup_future_usage]', 'off_session'); }
    f.set('phone_number_collection[enabled]', 'true');
    f.set('custom_text[submit][message]', d.monthly
      ? `$${d.cents / 100} a month, month to month. Cancel anytime. By paying, you agree to our [service terms](https://go.phyllenamanagement.com/terms/) and to get texts and emails from Phyllena Management about your account. Reply STOP to opt out.`
      : `We only take one business per trade in each ZIP code. We confirm yours is open within 1 business day, or refund you in full. We keep this card on file and start your $${d.tier === 'wt' ? 497 : 297} a month on launch day, when your texting number is live. We text you before we charge it. By paying, you agree to our [service terms](https://go.phyllenamanagement.com/terms/) and to get texts and emails from Phyllena Management about your setup. Message and data rates may apply. Reply STOP to opt out.`);
    f.set('success_url', d.monthly ? `${site}/welcome/live.html?t=${d.tier}` : `${site}/welcome/?t=${d.tier}`);
    f.set('cancel_url', d.monthly ? `${site}/welcome/live.html?t=${d.tier}&c=1` : from ? `${site}/p/${from}?k=${planKey(from)}` : 'https://phyllenamanagement.com/');
    return go(f);
  }

  // General Kickstart sale: the buyer tells us who they are on the page, we make their person-link here.
  function kickstartCheckout() {
    const q = req.query || {};
    const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
    const first = clean(q.first, 40), biz = clean(q.biz, 80), town = clean(q.town, 60);
    const trade = String(q.trade || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 30);
    const service = trade === 'other' ? clean(q.service, 40).replace(/[^A-Za-z0-9 &'-]/g, '').trim() : '';
    if (!first || !town || !trade || (trade === 'other' && !service)) { res.statusCode = 303; res.setHeader('Location', `${site}/kickstart/?missing=1`); return res.end(); }
    const nm = first.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').slice(0, 16) || 'owner';
    const s = `ks-${nm}-${require('crypto').randomBytes(4).toString('hex').slice(0, 6)}`;
    const f = new URLSearchParams();
    f.set('mode', 'payment');
    // $197 since the booking app joined Kickstart (the old STRIPE_PRICE_ID is the $97 price, so it isn't used here).
    f.set('line_items[0][price_data][currency]', 'usd');
    f.set('line_items[0][price_data][unit_amount]', '19700');
    f.set('line_items[0][price_data][product_data][name]', 'Neighborhood Kickstart (booking app + 7-day plan)');
    f.set('line_items[0][quantity]', '1');
    f.set('client_reference_id', s);
    const meta = { slug: s, offer: 'plan', source: 'kickstart', first, biz, trade, town };
    if (service) meta.service = service;
    for (const [k, v] of Object.entries(meta)) { f.set(`metadata[${k}]`, v); f.set(`payment_intent_data[metadata][${k}]`, v); }
    f.set('phone_number_collection[enabled]', 'true');
    f.set('customer_creation', 'always');
    f.set('custom_text[submit][message]', 'By paying, you agree to our [service terms](https://go.phyllenamanagement.com/terms/) and to get texts and emails from Phyllena Management about your plan and setup. Message and data rates may apply. Reply STOP to opt out.');
    // Straight to the one-time done-for-you offer, like every other $97 buyer. Its 'No thanks' opens their plan page ("being built" until it lands).
    f.set('success_url', `${site}/u/${s}?k=${planKey(s)}&paid=1&s={CHECKOUT_SESSION_ID}&t=${encodeURIComponent(trade)}&w=${encodeURIComponent(town)}&n=${encodeURIComponent(first)}`);
    f.set('cancel_url', `${site}/kickstart/`);
    return go(f);
  }

  // Just paid and Stripe hasn't shown the $97 yet (it can lag a minute). A friendly page that tries again by itself.
  function retryPage() {
    res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="8"><title>One moment</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;line-height:1.6;color:#2b2530;background:#fff"><h1 style="color:#173663">One moment, we're confirming your $97.</h1><p>Your payment went through. The bank takes a few seconds to tell us. This page tries again by itself.</p><p><a href="" style="display:inline-block;background:#c83266;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px">Try again now</a></p></body></html>`);
  }

  // True when this buyer paid the $150 first half of setup (so launch day owes the other $150).
  async function paidFirstHalf(s) {
    try {
      const q = encodeURIComponent(`metadata['slug']:'${s}' AND metadata['offer']:'setup' AND status:'succeeded'`);
      const r = await fetch(`${STRIPE}/v1/payment_intents/search?query=${q}&limit=10`, { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` } });
      const j = await r.json();
      return r.ok && Array.isArray(j.data) && j.data.some((p) => p.amount === 15000);
    } catch (e) { console.error(e); return false; }
  }

  async function go(f) {
   try {
    const r = await fetch(`${STRIPE}/v1/checkout/sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: f.toString(),
    });
    const s = await r.json();
    if (!r.ok || !s.url) { console.error('stripe error', s && s.error); return back('Checkout is not working right now.'); }
    res.statusCode = 303; res.setHeader('Location', s.url); res.setHeader('Cache-Control', 'no-store'); res.end();
   } catch (e) { console.error(e); back('Checkout is not working right now.'); }
  }
};
