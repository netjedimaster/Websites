// Pages for apps people build themselves on booktoppro.com/build/ (no files in b/<slug>/).
// Same templates as tools/bookapp/build.py (copied into api/_live/tpl by tools/bookapp/sync_live.sh), filled here on each request
// from the app's settings, which live on his paid $27 (Stripe payment metadata c0..c29). See api/_live/serve.js.
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const TRADES = JSON.parse(fs.readFileSync(path.join(HERE, 'trades.json'), 'utf8'));
const PLURALS = JSON.parse(fs.readFileSync(path.join(HERE, 'plurals.json'), 'utf8'));
const PRICES = JSON.parse(fs.readFileSync(path.join(HERE, 'prices.json'), 'utf8'));
const tpl = {};
function T(p) { return tpl[p] || (tpl[p] = fs.readFileSync(path.join(HERE, 'tpl', p, 'index.html'), 'utf8')); }

const E = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const IMG = /^https:\/\/files\.stripe\.com\/links\/[A-Za-z0-9_-]{10,300}$/;
const COLOR = /^#[0-9a-f]{6}$/i;

function fill(text, d) {
  for (const [k, v] of Object.entries(d)) text = text.split('{{' + k + '}}').join(v);
  const left = text.match(/\{\{[A-Z0-9]+\}\}/g);
  if (left) throw new Error('unfilled: ' + left.join(','));
  return text;
}

// Going rate in his state (else nationwide) from real Marketplace ads we've seen, same rule as build.py local_rates.
function localJobs(tk, state) {
  const tr = TRADES[tk];
  const jobs = tr.jobs.map(j => [j[0], j[1], j[2]]);
  const ps = (PRICES[tk + '|' + String(state || '').toUpperCase()] || []).length >= 3 ? PRICES[tk + '|' + String(state).toUpperCase()] : (PRICES[tk + '|*'] || []);
  if (!ps.length) return jobs;
  const base = jobs.map(j => j[2]), hits = {};
  for (const p of ps) {
    let i = 0;
    for (let k = 1; k < base.length; k++) if (Math.abs(Math.log(p / base[k])) < Math.abs(Math.log(p / base[i]))) i = k;
    if (p / base[i] >= 0.4 && p / base[i] <= 2.5) (hits[i] = hits[i] || []).push(p);
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const all = Object.entries(hits).flatMap(([i, vs]) => vs.map(v => v / base[i]));
  if (!all.length) return jobs;
  const ratio = Math.min(1.6, Math.max(0.6, med(all)));
  const r5 = (x) => Math.max(5, Math.round(x / 5) * 5);
  return jobs.map((j, i) => [j[0], j[1], hits[i] ? r5(med(hits[i])) : r5(base[i] * ratio)]);
}

// Clean what the builder sent. Returns the stored settings or throws a short reason.
function clean(b) {
  const t = (v, n) => String(v == null ? '' : v).replace(/[<>"\\\n\r\t|{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const tk = TRADES[b.k] ? b.k : '';
  if (!tk) throw new Error('trade');
  const first = t(b.f, 24).replace(/^./, c => c.toUpperCase());
  if (!first) throw new Error('first');
  const town = t(b.t, 40);
  if (!/,\s*[A-Za-z]{2}$/.test(town)) throw new Error('town');
  const dg = String(b.ph || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (dg.length !== 10) throw new Error('phone');
  const jobs = (Array.isArray(b.j) ? b.j : []).slice(0, 6).map(x => Array.isArray(x) ? [t(x[0], 30), t(x[1], 50), Math.max(0, Math.min(99999, Math.round(Number(x[2]) || 0)))] : null).filter(x => x && x[0]);
  if (!jobs.length) throw new Error('jobs');
  const h2 = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || lo));
  const wf = h2(b.wh && b.wh[0], 6, 20), wt = h2(b.wh && b.wh[1], 7, 21), ef = h2(b.wh && b.wh[2], 6, 20), et = h2(b.wh && b.wh[3], 7, 21), len = h2(b.wh && b.wh[4], 0, 4);
  const img = (u) => IMG.test(String(u || '')) ? String(u) : '';
  return {
    v: 1, k: tk, f: first, b: t(b.b, 40), t: town, ph: '+1' + dg, j: jobs,
    d: COLOR.test(b.d || '') ? b.d : TRADES[tk].dark, a: COLOR.test(b.a || '') ? b.a : TRADES[tk].accent,
    h: img(b.h), l: img(b.l), bf: img(b.bf), af: img(b.af), g: (Array.isArray(b.g) ? b.g : []).map(img).filter(Boolean).slice(0, 3),
    wh: `${wf}-${Math.max(wt, wf + 1)},${ef}-${Math.max(et, ef + 1)},${len}`,
    // Extra options from the builder's "More options" (same as the edit page): work days, online discount, rating, trust lines.
    hb: [0, 1, 2, 3, 4, 5, 9].includes(Number(b.hb)) ? Number(b.hb) : 1,
    dy: [...new Set(String(b.dy == null ? '0123456' : b.dy).replace(/[^0-6]/g, ''))].sort().join('') || '0123456',
    of: [0, 5, 10, 15, 20].includes(Number(b.of)) ? Number(b.of) : 5,
    st: Array.isArray(b.st) && +b.st[0] >= 1 && +b.st[0] <= 5 ? [Math.round(+b.st[0] * 10) / 10, Math.max(0, Math.min(99999, Math.round(+b.st[1]) || 0))] : null,
    tr: (Array.isArray(b.tr) ? b.tr : []).map(x => t(x, 28)).filter(Boolean).slice(0, 3),
    // Extra service areas (Bo 12/24): up to 2 more towns he works in, besides his main one in t.
    // His own slogan under his name (Bo 12/24). Empty = the trade's slogan.
    sl: t(b.sl, 60),
    ar: (Array.isArray(b.ar) ? b.ar : []).map(x => t(x, 30).replace(/,\s*$/, '').replace(/\b\w/g, m => m.toUpperCase())).filter(Boolean).slice(0, 2),
  };
}

// Service areas: 'Apex · Waxhaw · Cary' on the app, 'Apex, Waxhaw and Cary, NC' in ad words. One area = the town as typed.
function areaTag(c) { return c.ar && c.ar.length ? [c.t.split(',')[0], ...c.ar].join(' · ') : c.t; }
function serving(c) {
  if (!c.ar || !c.ar.length) return c.t;
  const a = [c.t.split(',')[0].trim(), ...c.ar], st = (c.t.match(/,\s*([A-Za-z]{2})$/) || [])[1];
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] + (st ? ', ' + st.toUpperCase() : '');
}

// The builder's choices as edit-page settings, used until he saves his own on the edit page.
function edDefaults(c) {
  if (!c) return {};
  const d = { ed_wh: c.wh };
  if (c.dy) d.ed_d = c.dy;
  if (c.of !== undefined) d.ed_of = String(c.of);
  if (c.st) d.ed_st = c.st.join(',');
  if (c.tr && c.tr.length) d.ed_tr = c.tr.join('|');
  return d;
}

function biz(c) { return c.b || `${c.f}'s ${TRADES[c.k].label}`; }

function gallery(c) {
  const ba = c.bf && c.af ? `<div class="ba"><img src="${E(c.bf)}" alt="Before" loading="lazy"><div class="ba1"><img src="${E(c.af)}" alt="After" loading="lazy"></div><i class="bal"></i><em>Before</em><em class="af">After</em></div>` : '';
  const g = c.g.length ? `<div class="gal">${c.g.map(u => `<img src="${E(u)}" alt="" loading="lazy">`).join('')}</div>` : '';
  if (!ba && !g) return '';
  const z = (ba || g) ? `<p class="galh">${ba ? 'Drag the line to compare. ' : ''}Tap a photo to see it bigger.</p><script>${LBJS}</script>` : '';
  return `<div class="work"><div class="step"><b>✓</b>Recent work</div>${ba}${g}${z}</div>`;
}
// Tap a work photo to see it full screen (Bo 12/24: for people who can't see small photos).
const LBJS = "(function(){function op(L){var o=document.createElement('div');o.className='lbx';L.forEach(function(x){var f=document.createElement('figure');var i=document.createElement('img');i.src=x[0];i.alt=x[1]||'';f.appendChild(i);if(x[1]){var c=document.createElement('figcaption');c.textContent=x[1];f.appendChild(c)}o.appendChild(f)});var b=document.createElement('b');b.textContent='\u2715';o.appendChild(b);o.onclick=function(){o.remove()};document.body.appendChild(o)}\ndocument.addEventListener('click',function(e){var t=e.target;if(t.tagName==='IMG'&&t.closest&&t.closest('.gal'))op([[t.src,'']])});\ndocument.querySelectorAll('.ba').forEach(function(B){var P=50,x0=0,p0=0,dn=0,mv=0;function set(v){P=Math.max(0,Math.min(100,v));B.querySelector('.ba1').style.clipPath='inset(0 0 0 '+P+'%)';B.querySelector('.bal').style.left=P+'%'}\nB.addEventListener('pointerdown',function(e){dn=1;mv=0;x0=e.clientX;p0=P});\nB.addEventListener('pointermove',function(e){if(!dn)return;var dx=e.clientX-x0;if(!mv&&Math.abs(dx)>6){mv=1;try{B.setPointerCapture(e.pointerId)}catch(_){}}if(mv)set(p0+dx/B.clientWidth*100)});\nB.addEventListener('pointerup',function(){dn=0});B.addEventListener('click',function(){if(mv){mv=0;return}var im=B.querySelectorAll('img');op([[im[0].src,'Before'],[im[1].src,'After']])});\nB.addEventListener('pointercancel',function(){dn=0})})})()";
const WORKCSS = '.gal img{cursor:zoom-in}.lbx{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:16px}.lbx img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;aspect-ratio:auto!important;width:auto!important;height:auto!important}.lbx b{position:absolute;top:12px;right:16px;color:#fff;font:700 30px system-ui,sans-serif;line-height:1}.galh{font-size:12.5px;color:#6b7280;margin:6px 2px 0}.ba{touch-action:pan-y;cursor:ew-resize}.lbx{flex-direction:column;gap:10px;overflow:auto}.lbx figure{position:relative;margin:0;max-height:46vh;display:flex;justify-content:center}.lbx figure img{max-height:46vh}.lbx figure:only-of-type,.lbx figure:only-of-type img{max-height:100%}.lbx figcaption{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.7);color:#fff;font:800 13px system-ui,sans-serif;padding:4px 9px;border-radius:6px}.work{padding:4px 18px 120px;max-width:480px;margin:0 auto}.work .ba{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;margin-bottom:8px;user-select:none}.ba img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ba .ba1{position:absolute;inset:0;clip-path:inset(0 0 0 50%)}.ba .bal{position:absolute;top:0;bottom:0;left:50%;width:3px;background:#fff;transform:translateX(-50%);box-shadow:0 0 8px rgba(0,0,0,.4)}.ba .bal:after{content:"\\21C6";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:900;color:#14181f;font-style:normal}.ba em{position:absolute;bottom:10px;left:10px;font-style:normal;font-size:12px;font-weight:900;color:#fff;background:rgba(0,0,0,.6);padding:4px 8px;border-radius:6px}.ba em.af{left:auto;right:10px}.ba input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}.work figure{position:relative;margin:0}.work figure img,.work .gal img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;display:block}.work figcaption{position:absolute;left:8px;top:8px;background:#c0392b;color:#fff;font:800 12px system-ui,sans-serif;padding:4px 8px;border-radius:6px}.work figcaption.af{background:#1e8e3e}.work .gal{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.work .gal img{aspect-ratio:1}';

function app(c, slug) {
  const tr0 = TRADES[c.k], name = biz(c), short = `${c.f}'s`, dark = c.d, accent = c.a;
  let herobg, heroicon = '';
  // hb = his banner pick in the builder: 1-3 our premium trade photos, 0 his own work photo. Older saves: own photo if any.
  const own = (c.h && c.h !== c.af && c.h !== c.bf) ? c.h : (c.g && c.g[0]) || '';
  const top = (c.hb === undefined || c.hb === 0) ? own : '';
  if (top) herobg = `url(${top}) center/cover`;
  else if (c.hb === 9) herobg = `radial-gradient(90% 80% at 100% 0%,${accent}b3 0%,transparent 60%),radial-gradient(70% 60% at 0% 100%,${accent}4d 0%,transparent 70%),repeating-linear-gradient(135deg,rgba(255,255,255,.06) 0 2px,transparent 2px 16px),linear-gradient(160deg,color-mix(in srgb,${dark} 75%,#fff) 0%,${dark} 45%,#000 120%)`;
  else herobg = `${dark} url(../shared/prem/${c.k}${c.hb > 1 ? '-' + c.hb : ''}.jpg) center 40%/cover`;
  if (c.l) heroicon = `<div class="lg"><img src="${E(c.l)}" alt=""></div>`;
  const css = '.hi{position:absolute;right:18px;top:14px;font-size:84px;opacity:.9;z-index:2}'
    + '.lg{position:absolute;left:14px;top:14px;z-index:2;background:#fff;border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px rgba(0,0,0,.35);max-width:62%}.lg img{display:block;width:100%;max-height:96px;object-fit:contain}'
    + `.pvgo{display:block;margin-top:24px;background:${accent};color:${dark};font-weight:900;font-size:19px;border-radius:14px;padding:16px 22px;text-decoration:none}` + WORKCSS;
  const rgb = [1, 3, 5].map(i => parseInt(dark.slice(i, i + 2), 16));
  let html = T('index').split('#0f1c2e').join(dark).split('#f5b301').join(accent).split('rgba(15,28,46,').join(`rgba(${rgb.join(',')},`);
  const bk = Object.assign({}, tr0.booking || {});
  delete bk.size; // his own prices, so no size multiplier
  bk.flags = c.j.map(j => j[2] ? '' : 'e');
  html = fill(html, {
    BIZ: E(name), SHORT: E(short), DARK: dark, CSSVARS: css, HEROBG: herobg, STRIP: '', HEROICON: heroicon,
    TOWNS: E(areaTag(c)), TAGLINE: E(c.sl || tr0.tagline), TRUST: ((c.tr && c.tr.length) ? c.tr : tr0.trust).map(t => `<span>${E(t)}</span>`).join(''), ASK: E(tr0.ask),
    FIRST: E(c.f), SLUGJS: J(slug), PHONEJS: J(c.ph), FIRSTJS: J(c.f), JOBSJS: J(c.j), TRADEJS: J(bk), PREVIEWSHEET: '',
  });
  // Edit page reads these to offer the same 3 premium photos (Bo 12/23); app JS swaps by ed.hm '1'-'3'.
  html = html.replace('<div class="hero">', `<div class="hero" data-tk="${E(c.k)}" data-hb="${top ? 0 : c.hb}"${top ? ` data-top="${E(top)}"` : ''}>`);
  return html.replace('<div class="bar">', gallery(c) + '<div class="bar">');
}

function yes(c) {
  const tr0 = TRADES[c.k], p0 = c.j[0][2] || 100;
  const jobword = 'One ' + tr0.label.toLowerCase().replace('&', 'or') + ' job';
  return fill(T('yes'), { AGUY: E(tr0.guy), TOWN: E(c.t), ASKPOST: E(tr0.post), COVERS: E(p0 >= 77 ? `${jobword} covers it.` : 'A couple of jobs cover it.') });
}

function done(c, slug) {
  const tr0 = TRADES[c.k], name = biz(c), link = 'booktoppro.com/' + slug, j = c.j, p0 = j[0][2];
  const price = (x) => x[2] ? usd(x[2]) : 'a free estimate';
  const ready = c.bf && c.af
    ? `<h4>First, save your photos</h4><p class="why">These are the photos for your Marketplace ad. Tap and hold each one below to save it to your phone, then add them to your listing in a minute.</p><div class="thumbs"><img src="${E(c.bf)}"><img src="${E(c.af)}"></div>`
    : `<h4>First, save your ad photo</h4><p class="why">We made your Marketplace ad photo from your app. Tap and hold it to save it to your phone, then add it to your listing in a minute.</p><img id="adimg" alt="Your ad photo" style="width:100%;aspect-ratio:1;border-radius:12px;display:block;background:#e5e7eb;margin:10px 0"><script src="/shared/adpic.js"></script><script>adPic(${J({src: c.hb === 9 ? '' : `/shared/prem/${c.k}${c.hb > 1 ? '-' + c.hb : ''}.jpg`, logo: '', biz: name, kick: `${tr0.label} · ${c.t.split(',')[0]}`, price: (() => { const ps = j.map(x => x[2]).filter(Boolean); return ps.length ? usd(Math.min(...ps)) : ''; })(), trust: (c.tr && c.tr.length) ? c.tr : tr0.trust, stars: c.st || null, of: c.of === undefined ? 5 : c.of, dark: c.d, accent: c.a})}).then(function(u){document.getElementById('adimg').src=u});</script><p class="why">Later, take 2 photos of a job, one before and one after. Add them to your listing too.</p>`;
  const of = c.of === undefined ? 5 : c.of;
  const desc = `${c.sl || tr0.tagline} ${(c.tr && c.tr[0]) || tr0.trust[0]}. Price before I start.\n${j[0][0]} from ${price(j[0])}.${j[1] ? ` ${j[1][0]} from ${price(j[1])}.` : ''}\nServing ${serving(c)}.\nMessage me to book.${of ? ` Book online and save ${of}%.` : ' Book online in 20 seconds.'}`;
  const town = c.t.split(',')[0], hk = tr0.hook || [tr0.tagline, '', 'Book Online'];
  const trusts = (c.tr && c.tr.length ? c.tr : tr0.trust.slice(0, 1)).slice(0, 2).filter(x => !/price before/i.test(x));
  const trustLine = trusts.length ? trusts.join('. ') + '.' : '';
  const jl = j.slice(0, 3).map(x => `• ${x[0]}: ${x[2] ? 'from ' + usd(x[2]) : 'free estimate'}`).join('\n');
  const ask = `Message me and I'll send my booking link.${of ? ` Book online and save ${of}%.` : ''}`;
  const ads = [
    { n: 'Fix their problem', t: `${tr0.label} · ${town} · ${hk[2]}`, d: `${hk[0]} ${hk[1]}\n\n${jl}\n\n${trustLine ? trustLine + ' ' : ''}Price before I start.\nServing ${serving(c)}.\n${ask}` },
    { n: 'Price up front', t: p0 ? `${tr0.label} from ${usd(p0)} · ${town}` : `${tr0.label} · ${town} · Free Estimates`, d: `Straight prices. No surprises.\n${jl}\n\nYou get the price before I start. ${trustLine}\nServing ${serving(c)}.\n${ask}` },
    { n: 'Easy booking', t: `${tr0.label} · ${town} · ${of ? `Save ${of}% Online` : 'Book Online'}`, d: desc },
  ];
  const maker = { slug, biz: name, town: c.t, price: p0 ? 'From ' + usd(p0) : 'Free estimate', kicker: `${tr0.label} · ${c.t.split(',')[0]}`.toUpperCase(), dark: c.d, accent: c.a, ex: c.k };
  return fill(T('done'), {
    MAKERJS: J(maker), FIRST: E(c.f), SLUG: slug, READY: ready, AGUY: E(tr0.guy),
    LTITLE: E(ads[0].t), LDESC: E(ads[0].d), ADSJSON: E(JSON.stringify(ads)),
    AUTO: E(`Yes! ${j[0][0]} from ${price(j[0])}. Pick your time here${of ? ` and save ${of}%` : ''}: ${link}`),
    BIO: E(`${tr0.label}, ${c.t.split(',')[0]}. Book here: ${link}`),
  });
}

function manifest(c) {
  return JSON.stringify({ name: biz(c), short_name: `${c.f}'s`, start_url: './', display: 'standalone', background_color: '#f4f1ea', theme_color: c.d,
    icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: '../shared/app-icon-180.png', sizes: '180x180', type: 'image/png' }] });
}
function icon(c) {
  const L = E((biz(c)[0] || 'B').toUpperCase());
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${c.d}"/><text x="256" y="350" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="320" text-anchor="middle" fill="${c.a}">${L}</text></svg>`;
}

// Settings <-> Stripe metadata (30 keys of 490 chars: plenty for 6 jobs and 7 photo links).
function toMeta(c) { const s = JSON.stringify(c), m = {}; if (s.length > 30 * 490) throw new Error('too big'); for (let i = 0; i * 490 < s.length; i++) m['c' + i] = s.slice(i * 490, (i + 1) * 490); return m; }
function fromMeta(m) { let s = ''; for (let i = 0; i < 30 && m['c' + i]; i++) s += m['c' + i]; try { const c = JSON.parse(s); return c && c.v === 1 && TRADES[c.k] ? c : null; } catch (e) { return null; } }

module.exports = { edDefaults, TRADES, PLURALS, localJobs, clean, biz, app, yes, done, manifest, icon, toMeta, fromMeta, E };
