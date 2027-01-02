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
// The buyer's name for texts, emails and the plan: the first name they typed on our form wins over the name on the card
// (a spouse's or business card would otherwise greet them by the wrong name). The card name is only used when we have nothing else.
function buyerName(cd, m, slug) {
  const card = ((cd && cd.name) || '').trim(), cardFirst = card.split(/\s+/)[0] || '';
  const form = ((m && m.first) || (slug && buyerFirst(slug)) || '').trim().split(/\s+/)[0] || '';
  const cap = w => w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  const first = cap(form) || cardFirst || 'there';
  const name = !form ? card : (cardFirst.toLowerCase() === form.toLowerCase() ? card : cap(form));
  return { first, name };
}
// One-time code the plan builder uses to say "this plan is live, text the buyer". Same secret, different label, so it can't open the plan.
function readyToken(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update('ready:' + slug).digest('hex').slice(0, 16);
}
// Private edit link for a booking app (booktoppro.com/<slug>/edit/?k=...). Same secret, its own label.
function editKey(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update('edit:' + slug).digest('hex').slice(0, 16);
}
// Short setup link for a paid booking app: booktoppro.com/<slug>/setup-<code> (Bo 1/1: the receipt number made it too long).
// 8 characters, because it opens his edit tools (a 4-character code would be guessable). Same secret, its own label.
function setupCode(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  const h = crypto.createHmac('sha256', secret).update('setup:' + slug).digest();
  return BigInt('0x' + h.slice(0, 8).toString('hex')).toString(36).padStart(8, '0').slice(-8);
}
function setupUrl(slug) { return `https://booktoppro.com/${slug}/setup-${setupCode(slug)}`; }
// Launch-day charge link for Phyllena (api/launch.js), keyed to the setup payment. Same secret, its own label.
function launchKey(pi) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update('launch:' + pi).digest('hex').slice(0, 16);
}
// Free scores: the "score is live" code, and the lead's contact details sealed so the score builder carries them without reading them.
function scoreReadyToken(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHmac('sha256', secret).update('score-ready:' + slug).digest('hex').slice(0, 16);
}
function sealKey() {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  return crypto.createHash('sha256').update('contact-seal:' + secret).digest();
}
function seal(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', sealKey(), iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url');
}
function unseal(str) {
  try {
    const b = Buffer.from(String(str || ''), 'base64url');
    if (b.length < 29) return null;
    const d = crypto.createDecipheriv('aes-256-gcm', sealKey(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch (e) { return null; }
}
module.exports = { setupCode, setupUrl, editKey, launchKey, planKey, siteUrl, SLUG_RE, buyerFirst, buyerName, readyToken, scoreReadyToken, seal, unseal };
