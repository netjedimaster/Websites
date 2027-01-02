// System texts from the agency number (704-741-3167) through one HighLevel workflow, "Book Top Pro - system texts":
// inbound webhook {phone, text, kind} -> create/update contact by phone only (no name, so a staff contact keeps its name)
// -> send SMS {{inboundWebhookRequest.text}}. Vercel env: GHL_TEXT_WEBHOOK_URL (the webhook), ALERT_PHONES (staff cells, comma list).
// kind: sale (new sale, to staff), check (after-sale check result, to staff), link (a buyer's own setup link, to the buyer).
async function sendText(phone, text, kind) {
  const hook = process.env.GHL_TEXT_WEBHOOK_URL;
  const d = String(phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!hook || d.length !== 10 || !text) return false;
  try {
    const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: '+1' + d, text: String(text).slice(0, 600), kind: kind || '' }) });
    if (!r.ok) console.error('system text failed', kind, r.status);
    return r.ok;
  } catch (e) { console.error('system text error', kind, e.message); return false; }
}
function staffPhones() { return String(process.env.ALERT_PHONES || '').split(',').map(s => s.trim()).filter(Boolean); }
async function tellStaff(text, kind) {
  const ok = await Promise.all(staffPhones().map(p => sendText(p, text, kind)));
  return ok.length > 0 && ok.every(Boolean);
}
function prettyPhone(p) { const d = String(p || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : 'none given'; }
// The text Bo and Phyllena get the moment money lands. It says who paid so nobody pitches them again.
function saleText(o) {
  const what = o.offer === 'app_kit' ? `$${o.amount} Town Domination Kit` : `$${o.amount} booking app`;
  return `NEW SALE: ${what}. ${o.name || 'No name'}${o.biz ? ', ' + o.biz : ''}. booktoppro.com/${o.slug}/ Cell ${prettyPhone(o.phone)}. They paid: no more pitching, help only.`;
}
module.exports = { sendText, tellStaff, staffPhones, saleText, prettyPhone };
