// POST /api/score-ready?b=<fs-slug>&t=<ready code>&c=<sealed contact>
// The score builder calls this once a free score page is live. We check the code, check the score file is really deployed,
// open the sealed contact details, and hand HighLevel a "score ready" event so it texts and emails the link.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { siteUrl, SLUG_RE, scoreReadyToken, unseal } = require('./_plan');
const { shortFor } = require('./_short');

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(body); }
function same(a, b) { a = String(a || ''); b = String(b || ''); return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); }

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const q = req.query || {};
  const slug = String(q.b || '').toLowerCase(), t = String(q.t || '').toLowerCase();
  if (!SLUG_RE.test(slug) || !/^fs-/.test(slug)) return send(res, 400, 'bad request');
  if (!same(t, scoreReadyToken(slug))) return send(res, 403, 'bad code');
  const who = unseal(q.c);
  if (!who || !who.e) return send(res, 400, 'bad contact');
  let file = '';
  try { file = fs.readFileSync(path.join(__dirname, '_data', 'b', slug + '.js'), 'utf8'); } catch (e) { return send(res, 409, 'score not deployed yet'); }
  const get = k => (file.match(new RegExp('"' + k + '":\\s*"([^"]{1,80})"')) || [])[1] || '';
  const first = get('first') || String(who.n || 'there').trim().split(' ')[0];
  const payload = {
    event: who.s ? 'free_score_ready_sms' : 'free_score_ready', offer: 'score_ready', tag: 'free-score-ready', slug,
    name: who.n || first, first_name: first, email: who.e, phone: who.p || '', sms_ok: who.s ? 'yes' : 'no', contact_id: who.id || '',
    biz: get('biz') || 'your business', trade: get('trade'), town: get('town'),
    score_url: `${siteUrl(req)}/s/${shortFor(slug) || slug}`, score_expires: get('score_expires'),
  };
  if (!process.env.GHL_WEBHOOK_URL) return send(res, 500, 'no GHL webhook');
  const g = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!g.ok) return send(res, 502, 'GHL failed');
  return send(res, 200, 'ok');
};
