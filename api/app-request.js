// POST /api/app-request  JSON { first, biz, trade, town, phone, email, ad, sms }
// The "Build my app" form in the Marketplace Domination section on phyllenamanagement.com (embed/md.js).
// Hands GHL a contact + the request (same "feedback" lane, so Phyllena gets an email) so we can build the preview app.
// Nothing is stored here.
function send(res, code, body) {
  res.statusCode = code; res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(body);
}
function clean(v, max, re) { return String(v == null ? '' : v).replace(re || /[^A-Za-z0-9 &'.,-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve({}); } }
  return new Promise(ok => { let d = ''; req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { ok({}); } }); req.on('error', () => ok({})); });
}
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.method !== 'POST') return send(res, 405, 'POST only');
  const j = await readBody(req);
  if (j.hp) return send(res, 200, 'ok'); // bots fill the hidden box
  const first = clean(j.first, 40, /[^A-Za-z' -]/g);
  const biz = clean(j.biz, 80), trade = clean(j.trade, 40), town = clean(j.town, 60);
  const phone = String(j.phone || '').replace(/[^0-9+]/g, '').slice(0, 16);
  const email = String(j.email || '').trim().toLowerCase().slice(0, 120);
  const ad = String(j.ad || '').trim().slice(0, 300).replace(/[\s<>"]/g, '');
  if (!first || !trade || !town || phone.replace(/\D/g, '').length < 10 || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) return send(res, 400, 'missing');
  if (!process.env.GHL_WEBHOOK_URL) return send(res, 500, 'no GHL webhook');
  const lines = [`Wants a booking app ($27 Marketplace Domination).`, `Name: ${first}`, biz && `Business: ${biz}`, `Trade: ${trade}`, `Town: ${town}`, `Phone: ${phone}`, email && `Email: ${email}`, `Ad link: ${ad || '(none given)'}`, `Texts OK: ${j.sms ? 'yes' : 'no'}`].filter(Boolean);
  const payload = {
    event: 'booking_app_request', tag: 'booking-app-request', offer: 'feedback', slug: 'app-request',
    name: first, first_name: first, email, phone, biz, trade, town,
    feedback_when: 'New booking app request (website)', feedback_text: lines.join(' | '),
    ok_to_share: 'n/a', video_ok: 'n/a', booked_jobs: 0, booked_amount: 0,
    ad_link: ad, sms_ok: j.sms ? 'yes' : 'no',
  };
  const g = await fetch(process.env.GHL_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!g.ok) return send(res, 502, 'GHL failed');
  return send(res, 200, 'ok');
};
