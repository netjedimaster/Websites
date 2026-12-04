// Hourly system check, run by GitHub (outside Vercel, so it still works when Vercel is down).
// node check.mjs <previous status.json> <new status.json>
// Looks at the live pages twice, reads /api/health (scores + paid plans), works out green/yellow/red,
// asks /api/health to email Bo once per NEW red problem, and writes status.json for the Operations Desk.
// Exit code 2 = go.phyllenamanagement.com (Vercel) did not answer twice in a row: GitHub then emails a failed-run notice.
import fs from 'node:fs';

const [prevPath, outPath] = process.argv.slice(2);
const API = 'https://go.phyllenamanagement.com/api/health';
const SITES = [
  ['site-home', 'Agency website', 'https://phyllenamanagement.com/', c => c >= 200 && c < 400],
  ['site-kickstart', 'Kickstart sales page', 'https://go.phyllenamanagement.com/kickstart', c => c >= 200 && c < 400],
  ['site-score', 'Score pages', 'https://go.phyllenamanagement.com/s/sample-cleaning', c => c >= 200 && c < 400],
  ['site-api', 'Checkout (api)', 'https://go.phyllenamanagement.com/api/checkout', c => c === 400],
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let prev = {};
try { prev = JSON.parse(fs.readFileSync(prevPath, 'utf8')); } catch (e) { prev = {}; }
const prevFails = prev.fails || {};

async function look(url, good) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (PhyllenaHealthCheck)' }, signal: AbortSignal.timeout(20000) });
      if (good(r.status)) return { ok: true, code: r.status };
      const body = await r.text().catch(() => '');
      if (/Vercel Security Checkpoint/i.test(body)) return { ok: false, blocked: true, code: r.status };
      if (i === 1) return { ok: false, code: r.status };
    } catch (e) { if (i === 1) return { ok: false, code: 0 }; }
    await sleep(10000);
  }
}

const fails = {};
const siteItems = [];
for (const [id, name, url, good] of SITES) {
  const r = await look(url, good);
  if (r.ok) continue;
  if (r.blocked) { siteItems.push({ id, color: 'yellow', what: `${name}: our checker hit Vercel's bot checkpoint (add the /api firewall bypass)` }); continue; }
  fails[id] = (prevFails[id] || 0) + 1; // red after 2 failed checks in a row
  siteItems.push({ id, color: fails[id] >= 2 ? 'red' : 'yellow', what: `${name} ${r.code ? 'answered ' + r.code : 'did not answer'}${fails[id] >= 2 ? ' (2 checks in a row)' : ''}` });
}

let health = null;
const h = await look(API, c => c === 200);
if (h.ok) { try { health = await (await fetch(API, { headers: { 'User-Agent': 'Mozilla/5.0 (PhyllenaHealthCheck)' } })).json(); } catch (e) { health = null; } }
if (!health) {
  fails['api-health'] = (prevFails['api-health'] || 0) + 1;
  siteItems.push({ id: 'api-health', color: fails['api-health'] >= 2 ? 'red' : 'yellow', what: h.blocked ? 'Health check blocked by Vercel bot checkpoint' : 'go.phyllenamanagement.com (Vercel) did not answer the health check' });
}

const color = l => (l.includes('red') ? 'red' : l.includes('yellow') ? 'yellow' : l.includes('gray') ? 'gray' : 'green');
const sites = { id: 'sites', name: 'Site up', color: color(siteItems.map(i => i.color)), summary: siteItems.length ? siteItems.map(i => i.what).join('; ') : 'All 4 pages answered', items: siteItems };
const checks = [...((health && health.checks) || []), sites];

// One email per problem: only ids that just turned red. A problem that clears and comes back emails again.
const reds = checks.flatMap(c => c.items || []).filter(i => i.color === 'red').map(i => i.id);
let alerted = (prev.alerted || []).filter(id => reds.includes(id));
const fresh = reds.filter(id => !alerted.includes(id) && id !== 'api-health');
if (fresh.length && health) {
  try {
    const r = await fetch(`${API}?alert=${encodeURIComponent(fresh.join(','))}`, { method: 'POST', headers: { 'User-Agent': 'Mozilla/5.0 (PhyllenaHealthCheck)' } });
    const j = await r.json();
    alerted = alerted.concat(j.sent || []);
  } catch (e) { console.log('alert call failed', e.message); }
}
if (reds.includes('api-health')) alerted.push('api-health'); // GitHub's failed-run email covers this one

const out = { checked_at: new Date().toISOString(), color: color(checks.map(c => c.color)), checks, alerted, fails };
fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
console.log(out.color.toUpperCase(), checks.map(c => `${c.name}: ${c.color} (${c.summary})`).join(' | '));
// Fail the run only the first time Vercel goes red, so GitHub sends one email, not one an hour.
if (reds.includes('api-health') && !(prev.alerted || []).includes('api-health')) process.exit(2);
