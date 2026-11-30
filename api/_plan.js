// Shared helpers for the checkout and webhook functions (files starting with _ are not public endpoints).
const crypto = require('crypto');
const SLUG_RE = /^[a-z0-9-]{3,60}$/;
// The private plan code for a person. Same math as tools/links.js, so printed links always match.
function planKey(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update(slug).digest('hex').slice(0, 16);
}
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}
// First name from the person's page data (api/_data/b/<slug>.js), used when the payment has no name (Cash App, Afterpay).
function buyerFirst(slug) {
  try {
    const t = require('fs').readFileSync(require('path').join(__dirname, '_data', 'b', slug + '.js'), 'utf8');
    const m = t.match(/"first":\s*"([^"]{1,40})"/);
    return m ? m[1] : '';
  } catch (e) { return ''; }
}
// One-time code the plan builder uses to say "this plan is live, text the buyer". Same secret, different label, so it can't open the plan.
function readyToken(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update('ready:' + slug).digest('hex').slice(0, 16);
}
module.exports = { planKey, siteUrl, SLUG_RE, buyerFirst, readyToken };
