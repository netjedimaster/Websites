// Short, readable links: /s/<business> for a free score, /p/<business>-<code> for a paid plan.
// The short name comes from the business name in the person's file, so no extra file is needed.
// If two people share a name, the earlier one keeps it and the later one gets the town added.
// Old long links (/s/<slug>, /p/<slug>?k=<key>) keep working.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = path.join(__dirname, '_data', 'b');
const SUFFIX = /\b(llc|l l c|inc|incorporated|co|company|corp|corporation|ltd|pllc)\.?$/i;

function words(s) {
  return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}
function bizName(B) {
  let n = String(B.biz || B.biz_short || B.first || '').trim();
  for (let i = 0; i < 2; i++) n = n.replace(/[\s,]+$/, '').replace(SUFFIX, '').trim();
  return words(n);
}
function when(B) {
  const t = Date.parse(B.score_date || B.built || '');
  return isNaN(t) ? Infinity : t;
}
// The 4-character code that goes on a paid plan's short link. Same secret as the long key, different label.
function shortCode(slug) {
  const secret = process.env.PLAN_SECRET;
  if (!secret) throw new Error('PLAN_SECRET is not set');
  const h = crypto.createHmac('sha256', secret).update('short:' + slug).digest('hex');
  return parseInt(h.slice(0, 8), 16).toString(36).padStart(4, '0').slice(-4);
}

let cache = null;
function index() {
  if (cache) return cache;
  const files = [];
  let names = [];
  try { names = fs.readdirSync(DIR).filter(f => f.endsWith('.js')); } catch (e) {}
  const slugs = new Set(names.map(f => f.slice(0, -3)));
  for (const f of names) {
    const slug = f.slice(0, -3);
    if (/^sample-/.test(slug)) continue;
    let B;
    try { B = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8').trim().replace(/^window\.BUYER\s*=\s*/, '').replace(/;\s*$/, '')); } catch (e) { continue; }
    files.push({ slug, B });
  }
  files.sort((a, b) => (when(a.B) - when(b.B)) || (a.slug < b.slug ? -1 : 1));
  const byShort = new Map(), bySlug = new Map();
  const taken = s => !s || s.length < 3 || byShort.has(s) || slugs.has(s) || /^(fs|ks|sample)-/.test(s);
  for (const { slug, B } of files) {
    let s = words(B.short) || bizName(B);
    if (taken(s)) s = [bizName(B) || words(B.first), words(B.town)].filter(Boolean).join('-');
    let n = 2, base = s;
    while (taken(s)) s = base + '-' + n++;
    byShort.set(s, slug); bySlug.set(slug, s);
  }
  cache = { byShort, bySlug };
  return cache;
}

// Short name for a slug, or '' if the file isn't there.
function shortFor(slug) { return index().bySlug.get(slug) || ''; }

// Turn whatever is in the link into the real slug. Returns { slug, paid } where paid means the link carried a valid plan code.
function resolve(id) {
  id = String(id || '').toLowerCase();
  if (fs.existsSync(path.join(DIR, id + '.js'))) return { slug: id, paid: false };
  const ix = index();
  if (ix.byShort.has(id)) return { slug: ix.byShort.get(id), paid: false };
  const m = id.match(/^(.+)-([a-z0-9]{4})$/);
  if (m && ix.byShort.has(m[1])) {
    const slug = ix.byShort.get(m[1]);
    const code = shortCode(slug);
    if (m[2].length === code.length && crypto.timingSafeEqual(Buffer.from(m[2]), Buffer.from(code))) return { slug, paid: true };
  }
  return null;
}

module.exports = { shortFor, shortCode, resolve };
