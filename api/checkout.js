// GET /api/checkout?b=<person-link>          ->  $97 Booked Solid Plan checkout. After paying: upgrade offer.
// GET /api/checkout?b=<person-link>&o=setup  ->  $400 Neighborhood Authority setup. After paying: onboarding call calendar.
// GET /api/checkout?b=<person-link>&o=monthly ->  $297 a month subscription. Phyllena texts this link on launch day.
// No payment_method_types are set, so every method turned on in the Stripe dashboard shows (card, Apple Pay, Cash App, Afterpay...).
const { planKey, siteUrl, SLUG_RE, buyerFirst } = require('./_plan');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.b) || '').toLowerCase();
  const site = siteUrl(req);
  const back = (msg) => { res.statusCode = 400; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(msg + ' Text Phyllena at (704) 741-3167 and she will send a fresh link.'); };
  if (!SLUG_RE.test(slug)) return back('This checkout link is missing your name code.');
  try {
    // Only people with a page can check out.
    if (!require('fs').existsSync(require('path').join(__dirname, '_data', 'b', slug + '.js'))) return back('We could not find your plan.');
    const key = planKey(slug);
    const offer = String((req.query && req.query.o) || '');
    const setup = offer === 'setup';
    const monthly = offer === 'monthly';
    const f = new URLSearchParams();
    if (monthly) {
      f.set('mode', 'subscription');
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', '29700');
      f.set('line_items[0][price_data][recurring][interval]', 'month');
      f.set('line_items[0][price_data][product_data][name]', 'Neighborhood Authority monthly');
      f.set('line_items[0][quantity]', '1');
      f.set('client_reference_id', slug);
      f.set('metadata[slug]', slug);
      f.set('metadata[offer]', 'monthly');
      f.set('subscription_data[metadata][slug]', slug);
      f.set('subscription_data[metadata][offer]', 'monthly');
      f.set('phone_number_collection[enabled]', 'true');
      f.set('custom_text[submit][message]', '$297 a month, month to month. Cancel anytime. By paying, you agree to get texts and emails from Phyllena Management about your account. Reply STOP to opt out.');
      f.set('success_url', `${site}/welcome/live.html?n=${encodeURIComponent(buyerFirst(slug))}`);
      f.set('cancel_url', `${site}/welcome/live.html?n=${encodeURIComponent(buyerFirst(slug))}&c=1`);
      return go(f);
    }
    f.set('mode', 'payment');
    if (!setup && process.env.STRIPE_PRICE_ID) {
      f.set('line_items[0][price]', process.env.STRIPE_PRICE_ID);
    } else {
      f.set('line_items[0][price_data][currency]', 'usd');
      f.set('line_items[0][price_data][unit_amount]', setup ? '40000' : '9700');
      f.set('line_items[0][price_data][product_data][name]', setup ? 'Neighborhood Authority setup' : '7-Day Booked Solid Plan');
      if (setup) f.set('line_items[0][price_data][product_data][description]', 'Website with instant price and booking, business texting number, door hangers. $297 a month starts the day you launch.');
    }
    f.set('line_items[0][quantity]', '1');
    f.set('client_reference_id', slug);
    f.set('metadata[slug]', slug);
    f.set('metadata[offer]', setup ? 'setup' : 'plan');
    f.set('payment_intent_data[metadata][slug]', slug);
    f.set('payment_intent_data[metadata][offer]', setup ? 'setup' : 'plan');
    f.set('phone_number_collection[enabled]', 'true');
    f.set('customer_creation', 'always');
    // Consent for the plan texts and emails, shown above the Pay button.
    f.set('custom_text[submit][message]', 'By paying, you agree to get texts and emails from Phyllena Management about your plan and setup. Message and data rates may apply. Reply STOP to opt out.');
    if (setup) {
      // Thank-you page: "Payment received", what happens next, and the kickoff call calendar.
      f.set('success_url', `${site}/welcome/?n=${encodeURIComponent(buyerFirst(slug))}`);
      f.set('cancel_url', `${site}/u/${slug}?k=${key}`);
    } else {
      f.set('success_url', `${site}/u/${slug}?k=${key}&paid=1`);
      f.set('cancel_url', `${site}/s/${slug}`);
    }
    return go(f);
  } catch (e) { console.error(e); back('Checkout is not working right now.'); }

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
