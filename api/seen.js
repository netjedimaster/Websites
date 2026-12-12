// POST /api/seen?b=<fs-slug>
// A score page was opened. The page calls this once per browser (it remembers), and skips our own previews (?team=1).
// We hand HighLevel an offer=score_opened event so Phyllena hears "Liam just opened his page" while he's still looking.
// No contact data: score files never hold a phone or email. Nothing is stored here.
const fs = require('fs');
const path = require('path');
const { siteUrl, SLUG_RE } = require('./_plan');

function send(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(body); }
const BOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|headless|lighthouse/i;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const slug = String((req.query || {}).b || '').toLowerCase();
  if (!SLUG_RE.test(slug) || !/^fs-/.test(slug)) return send(res, 400, 'bad request');
  if (BOT.test(String(req.headers['user-agent'] || ''))) return send(res, 204, '');
  let file = '';
  try { file = fs.readFileSync(path.join(__dirname, '_data', 'b', slug + '.js'), 'utf8'); } catch (e) { return send(res, 404, 'no such page'); }
  const get = k => (file.match(new RegExp('"' + k + '":\\s*"([^"]{1,80})"')) || [])[1] || '';
  const tier = get('tier');
  const payload = {
    event: 'score_opened', offer: 'score_opened', tag: 'score-opened', slug,
    first_name: get('first') || 'Someone', biz: get('biz'), trade: get('trade'), town: get('town'), st: get('st'),
    page: tier === 'wt' ? 'Whole Town' : tier === 'na' ? 'Neighborhood Authority' : 'Kickstart',
    score_url: `${siteUrl(req)}/s/${slug}`, opened_at: new Date().toISOString(),
  };
  if (!process.env.GHL_WEBHOOK_URL) return send(res, 500, 'no GHL webhook');
  try {
    const g = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return send(res, g.ok ? 200 : 502, g.ok ? 'ok' : 'GHL failed');
  } catch (e) { return send(res, 502, 'GHL failed'); }
};
