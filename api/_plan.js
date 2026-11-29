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
module.exports = { planKey, siteUrl, SLUG_RE };
