// GET /api/check?b=<person-link>&k=<code>  ->  {ok:true} when the private plan code is right.
const crypto = require('crypto');
const { planKey, SLUG_RE } = require('./_plan');
module.exports = (req, res) => {
  const slug = String((req.query && req.query.b) || '').toLowerCase();
  const k = String((req.query && req.query.k) || '').toLowerCase();
  let ok = false;
  if (SLUG_RE.test(slug) && /^[a-f0-9]{16}$/.test(k)) {
    const want = planKey(slug);
    ok = crypto.timingSafeEqual(Buffer.from(k), Buffer.from(want));
  }
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  res.statusCode = ok ? 200 : 403; res.end(JSON.stringify({ ok }));
};
