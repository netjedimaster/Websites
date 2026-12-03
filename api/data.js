// GET /api/data?b=<person>&page=score|upgrade|plan[&k=<code>][&s=<$97 receipt>][&preview=1]
// Upgrade page: preview=1 shows the right-after-buying price for the team's own look (checkout still charges the real price).
// Serves a person's data as a script. Score and upgrade pages only get the fields their page shows.
// The plan (person research + plan template) is only sent when the private paid code matches.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { planKey, SLUG_RE } = require('./_plan');
const { resolve } = require('./_short');
const { build: buildScore, upgrade: buildUpgrade } = require('./_score');
const { setupDeal } = require('./_deal');

const DATA = path.join(__dirname, '_data');
const ROOT = path.join(__dirname, '..');
const ALWAYS = ['trade', 'first', 'name', 'biz', 'town', 'score_expires', 'expires', 'sample_note'];

function readBuyer(slug) {
  const t = fs.readFileSync(path.join(DATA, 'b', slug + '.js'), 'utf8').trim();
  return JSON.parse(t.replace(/^window\.BUYER\s*=\s*/, '').replace(/;\s*$/, ''));
}
function tokens(str, out) {
  String(str).replace(/\{\{(\w+)\}\}/g, (_, k) => { out.add(k); return ''; });
  String(str).replace(/\b[BD]\.([a-z_0-9]+)/gi, (_, k) => { out.add(k); return ''; });
  return out;
}
function sendRaw(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(body);
}

function keyOk(slug, k) {
  k = String(k || '').toLowerCase();
  try { return /^[a-f0-9]{16}$/.test(k) && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(planKey(slug))); } catch (e) { return false; }
}

module.exports = async (req, res) => {
  let send = sendRaw;
  const q = req.query || {};
  const asked = String(q.b || '').toLowerCase();
  const page = String(q.page || '');
  if (!SLUG_RE.test(asked) || !['score', 'upgrade', 'plan'].includes(page)) return send(res, 400, '/* bad request */');
  // Short links (/s/<business>, /p/<business>-<code>) point at the real file. The page is told the real slug and key so it carries on as before.
  const r = resolve(asked);
  const slug = r ? r.slug : asked;
  if (r && r.paid) q.k = planKey(slug);
  if (r && (slug !== asked || r.paid)) {
    const canon = 'window.CANON=' + JSON.stringify(r.paid ? { slug, k: q.k } : { slug }) + ';\n';
    const raw = send;
    send = (res2, code, body) => raw(res2, code, code === 200 || code === 403 ? canon + body : body);
  }
  let B;
  try { B = readBuyer(slug); } catch (e) {
    // A Kickstart buyer from the general page: paid, plan still being researched.
    // Right after paying they land on the one-time upgrade offer, worded from what they typed on the Kickstart page (passed along in the link).
    if (/^ks-/.test(slug) && page === 'upgrade') {
      const w = (v, n) => String(v || '').replace(/[^A-Za-z0-9 &'.,-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
      const t = String(q.t || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 30);
      B = { light: true, trade: /^(cleaning|junk|decks|lawn|pool|pest|pressure-washing|moving|painting|flooring|handyman)$/.test(t) ? t : 'other', first: w(q.n, 40) || slug.split('-')[1] || '', town: w(q.w, 60) };
    } else if (/^ks-/.test(slug) && page === 'plan' && keyOk(slug, q.k)) return send(res, 200, 'window.PLAN_PENDING=true;');
    else return send(res, 404, '/* not found */');
  }
  if (!/^[a-z0-9-]+$/.test(B.trade || '')) return send(res, 500, '/* bad file */');
  // A free score file ("light": true) only has the score research. Once they pay, the plan is researched into the same file.
  // The upgrade offer shows right away, even while the plan is still being built.
  if (B.light === true && page === 'plan') return keyOk(slug, q.k) ? send(res, 200, 'window.PLAN_PENDING=true;window.PLAN_PRO=' + JSON.stringify(buildScore(B).words.pro || 'pro') + ';') : send(res, 403, 'window.PLAN_DENIED=true;');

  if (page === 'plan') {
    // A sample plan ("sample": true in its file) opens without a code so the team can demo the real thing.
    if (B.sample !== true && !keyOk(slug, q.k)) return send(res, 403, 'window.PLAN_DENIED=true;');
    let trade;
    try { trade = fs.readFileSync(path.join(DATA, 'trades', B.trade + '.js'), 'utf8'); } catch (e) { return send(res, 500, '/* missing trade */'); }
    return send(res, 200, 'window.BUYER=' + JSON.stringify(B) + ';\n' + trade);
  }

  // Score or upgrade: only the fields that page uses, followed through nested tokens.
  let tpl = '', tplName = B.trade;
  // Score pages: one sales page for every trade (trades/sales-score.js). Delete that file to fall back to the old per-trade pages.
  if (page === 'score' || page === 'upgrade') { try { tpl = fs.readFileSync(path.join(ROOT, 'trades', 'sales-' + page + '.js'), 'utf8'); tplName = 'sales'; } catch (e) { tpl = ''; } }
  if (!tpl) try { tpl = fs.readFileSync(path.join(ROOT, 'trades', B.trade + '-' + page + '.js'), 'utf8'); } catch (e) {
    // Trades without their own score page (free scores for any trade) use the general one, worded from the file's service and pro.
    if (page !== 'score') return send(res, 500, '/* missing page */');
    try { tpl = fs.readFileSync(path.join(ROOT, 'trades', 'any-score.js'), 'utf8'); tplName = 'any'; } catch (e2) { return send(res, 500, '/* missing page */'); }
  }
  const keep = tokens(tpl, new Set(ALWAYS));
  let grew = true;
  while (grew) {
    grew = false;
    for (const k of Array.from(keep)) {
      if (B[k] == null) continue;
      const before = keep.size; tokens(B[k], keep); if (keep.size > before) grew = true;
    }
  }
  const out = {};
  if (tplName !== B.trade) out.page_tpl = tplName;
  for (const k of keep) if (B[k] != null) out[k] = B[k];
  // Score page teaser: who they're up against and why those businesses are ahead. Weak spots and the moves that beat them stay in the paid plan.
  // Sales score page: the fix list, risk and money math are worked out here, so the names of the fixes never reach the browser.
  if (tplName === 'sales') { out.sx = buildScore(B); if (page === 'upgrade') { out.pending = B.light === true; out.up = buildUpgrade(B); out.up.deal = B.sample === true || q.preview === '1' ? { mode: 'once', cents: 15000, until: '' } : await setupDeal(slug, String(q.s || '')); delete out.sx.fixes; delete out.sx.competitors; delete out.sx.wt; } delete out.score_items; delete out.competitors; return send(res, 200, 'window.BUYER=' + JSON.stringify(out) + ';'); }
  if (page === 'score' && tplName !== 'sales' && Array.isArray(B.competitors)) out.competitors = B.competitors.slice(0, 3).map(c => ({ name: c.name, where: c.where, ahead: c.ahead }));
  return send(res, 200, 'window.BUYER=' + JSON.stringify(out) + ';');
};
