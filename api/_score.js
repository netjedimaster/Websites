// Free score page (sales version): turns a person's score research into the locked "fix this now" list,
// the failure risk, the full-time income math and the competitor teaser.
// Runs on the server, so the names of the fixes (which anyone could look up) never reach the browser.
// Only the trigger line, the payoff line and the day that unlocks each fix are sent.

const REPEAT = { cleaning: 1, lawn: 1, pool: 1, pest: 1 };
const WORDS = {
  cleaning: { pro: 'cleaner', job: 'clean', jobs: 'cleans', cust: 'families', busy: 'up to your elbows in a sink', place: 'houses' , yearly: '26 cleans a year' },
  junk: { pro: 'junk hauler', job: 'haul', jobs: 'hauls', cust: 'neighbors', busy: 'carrying a couch down the stairs', place: 'homes' },
  decks: { pro: 'deck pro', job: 'deck job', jobs: 'deck jobs', cust: 'homeowners', busy: 'on a ladder', place: 'homes' },
  lawn: { pro: 'lawn pro', job: 'cut', jobs: 'cuts', cust: 'homeowners', busy: 'behind a mower', place: 'yards' , yearly: '30 cuts a year' },
  pool: { pro: 'pool pro', job: 'visit', jobs: 'visits', cust: 'homeowners', busy: 'elbow deep in a filter', place: 'pools' , yearly: '52 visits a year' },
  pest: { pro: 'pest pro', job: 'service', jobs: 'services', cust: 'homeowners', busy: 'under a house', place: 'homes' , yearly: '4 services a year, every year' },
  'pressure-washing': { pro: 'pressure washer', job: 'job', jobs: 'jobs', cust: 'homeowners', busy: 'holding a wand', place: 'homes' },
  moving: { pro: 'mover', job: 'move', jobs: 'moves', cust: 'families', busy: 'carrying a dresser', place: 'homes' },
  painting: { pro: 'painter', job: 'paint job', jobs: 'paint jobs', cust: 'homeowners', busy: 'up on a ladder', place: 'homes' },
  flooring: { pro: 'flooring pro', job: 'floor job', jobs: 'floor jobs', cust: 'homeowners', busy: 'on your knees laying floor', place: 'homes' },
  handyman: { pro: 'handyman', job: 'job', jobs: 'jobs', cust: 'homeowners', busy: 'on a job', place: 'homes' },
};
// What a full, steady schedule looks like for each trade (how many jobs a month, and how we say it).
const FULL = {
  cleaning: [40, 'regular {town} {place} on an every-2-weeks schedule', 20, 'regular {place}', 'About 2 cleans a day, 5 days a week.'],
  lawn: [160, '{town} yards cut every week', 40, 'weekly yards', 'About 8 yards a day, 5 days a week.'],
  pool: [120, '{town} pools serviced every week', 30, 'weekly pools', 'About 6 pools a day, 5 days a week.'],
  pest: [120, 'service stops a month', 120, 'stops a month', 'About 6 stops a day, 5 days a week.'],
};
// Share of each job that goes to supplies, gas or materials, when the research didn't set one.
const COST = { decks: 0.35, flooring: 0.35, painting: 0.25 };

const { buildWT, naLeaks, VISIT_WORDS } = require('./_wt');
// Going price for a regular job when we know nothing yet (buyers straight from /kickstart). Same as the sample plans.
const TICKET = { cleaning: 220, decks: 1050, flooring: 950, handyman: 190, junk: 350, lawn: 55, moving: 575, other: 280, painting: 450, pest: 125, pool: 45, 'pressure-washing': 325 };

function fmt(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

// Each row: [match on the score item's label (or null = a plan move that's always offered), priority, trigger, payoff, unlocks]
// c = critical, h = high, m = medium. "Done" = built for them in the full service.
function catalog(w, town, repeat) {
  return [
    [/marketplace/i, 'c', 'Do this to dominate Facebook Marketplace:', 'Do this and your listing is the one neighbors message first, before they ever scroll to the next ' + w.pro + '.', 'Day 4'],
    [null, 'c', 'Sign up for the other free Marketplace most ' + w.pro + 's never use:', 'Do this and the neighbors who never open Facebook find you, then recommend you to the whole street.', 'Day 5'],
    [/showing up|where .* look/i, 'c', 'Do this immediately:', 'Do this and ' + town + ' ' + w.cust + ' start finding you first, and your phone starts ringing.', 'Day 3 + Day 4'],
    [/business number|text customers/i, 'c', 'The 30-second fix most ' + w.pro + 's miss:', 'Do this so you never lose another job because you were ' + w.busy + '.', 'Day 1'],
    [/follow.?up/i, 'c', 'The money already in your phone:', 'Do this and the people who already asked your price book you this week.', 'Day 2'],
    [/^asking|regular|weekly|one-time|referral|past.customer|repeat|route|quarterly/i, 'c', 'Little-known way to fill your calendar:',
      repeat ? 'Do this so one ' + w.job + ' turns into ' + (w.yearly || '26 ' + w.jobs + ' a year') + ' from the same house.' : 'Do this and past customers send you their friends, their neighbors and their next job.', repeat ? 'Day 2' : 'Day 2 + Day 7'],
    [/price/i, 'c', 'Do this before you post again:', 'Do this and ' + w.cust + ' say yes before they ever call anyone else.', 'Day 1'],
    [/booking/i, 'c', 'What the busiest ' + w.pro + 's have that you don\'t:', 'Do this and you wake up to jobs that booked themselves overnight.', 'Done'],
    [/rating|review|star/i, 'c', 'The trust signal that picks the winner:', 'Do this and you\'re the one ' + w.cust + ' pick when they compare three names.', 'Day 7'],
    [null, 'c', 'Where ' + town + ' neighbors ask for a ' + w.pro + ' every week:', 'Do this and you\'re the first name they see every time someone asks.', 'Day 4'],
    [/photo/i, 'h', 'The proof ' + w.cust + ' look for first:', 'Do this so ' + w.cust + ' see you\'re worth it before you ever quote a price.', 'Day 3'],
    [/website/i, 'h', 'Fix this before anyone checks you out:', 'Do this so ' + w.cust + ' trust you before you ever ring the doorbell.', 'Done'],
    [/domain|email/i, 'h', 'Stop looking like a side hustle:', 'Do this and you look like the established company in town overnight.', 'Day 3'],
    [/business name/i, 'h', 'The name test most ' + w.pro + 's fail:', 'Do this so neighbors remember you, find you and call you, not the ' + w.pro + ' they half remember.', 'Day 3'],
    [/logo/i, 'h', 'The 5-minute trust fix:', 'Do this so you look like you\'ve been working ' + town + ' for years.', 'Day 3'],
    [null, 'h', 'The pros who need a ' + w.pro + ' every single week:', 'Do this and they send you move-out and turnover jobs all year.', 'Day 6'],
    [null, 'h', 'Stop guessing what to charge:', 'Do this so every job pays you what you\'re worth, not what you\'re scared to ask.', 'Day 1'],
    [null, 'h', 'Launch the right way, once:', 'Do this and the people who already know you send you your first jobs this week.', 'Day 3'],
    [null, 'm', 'Never lose track of a lead again:', 'Do this so every call, quote and job is in one place on your phone.', 'Day 7'],
    [/door hanger|neighbor/i, 'm', 'Little-known neighbor trick:', 'Do this and every ' + w.job + ' gets the neighbors calling you next.', 'Day 5'],
  ];
}

// Competitor notes are written from public listings. The page never says where they came from.
const SOURCES = /\s*\b(?:on|from|in|at) (?:the )?(?:BBB|Better Business Bureau|Thumbtack|Google(?: Maps)?|Yelp|Angi|Angie's List|HomeAdvisor|Nextdoor|Facebook|Bark|Porch|Houzz)\b/gi;
function clean(s) { return String(s || '').replace(SOURCES, '').replace(/\s+,/g, ',').replace(/,\s*([.;]|$)/g, '$1').replace(/\s{2,}/g, ' ').trim(); }
function factOf(c) {
  if (c.fact) return clean(c.fact);
  const a = String(c.ahead || '');
  let m = a.match(/(\d(?:\.\d)?)\s*(?:star|rating)[^.,]*?(\d[\d,]*)\s+reviews?/i);
  if (m) return m[1] + ' stars, ' + m[2] + ' reviews';
  m = a.match(/\b(A\+|A|B\+)\s+rating/i);
  if (m) return m[1] + ' rated';
  m = a.match(/(\d[\d,]*)\s+reviews?/i);
  if (m) return m[1] + ' reviews';
  return 'Listed';
}

function build(B) {
  const trade = B.trade || 'other';
  const w = Object.assign({}, WORDS[trade] || { pro: B.pro || 'pro', job: 'job', jobs: 'jobs', cust: 'neighbors', busy: 'on a job', place: 'homes' });
  if (!WORDS[trade] && B.pro) w.pro = B.pro;
  const town = B.town || 'your town';
  const repeat = !!REPEAT[trade];
  const items = Array.isArray(B.score_items) ? B.score_items : [];
  let score = 0;
  items.forEach(x => { score += +x[2] || 0; });
  score = Math.max(0, Math.min(100, Math.round(score)));

  const rows = [], good = [], used = new Set();
  const cat = catalog(w, town, repeat);
  const fullItem = re => items.some(x => re.test(x[0]) && (+x[2] || 0) >= (+x[3] || 1) * 0.8);
  items.forEach(x => {
    const [label, , p, mx] = x;
    if ((+p || 0) >= (+mx || 1) * 0.8) { good.push(label); return; }
    const i = cat.findIndex((r, k) => r[0] && !used.has(k) && r[0].test(label));
    if (i < 0) { rows.push(['h', 'Fix this before it costs you another job:', 'Do this and you stop handing jobs to the ' + w.pro + ' down the street.', 'Day 3']); return; }
    used.add(i); rows.push(cat[i].slice(1));
  });
  // Plan moves that aren't score items: always offered, unless a matching score item shows they already do it.
  cat.forEach((r, k) => {
    if (used.has(k)) return;
    if (r[0] === null || (r[0] === cat[0][0] && !fullItem(r[0]))) rows.push(r.slice(1));
  });
  // Marketplace first (Bo: it's where most customers come from), then critical, high, medium.
  // Marketplace first, the other free marketplace second (Bo: that's where most customers come from), then critical, high, medium.
  const ord = { c: 0, h: 1, m: 2 }, top = t => t === cat[0][2] ? 0 : t === cat[1][2] ? 1 : 2;
  rows.sort((a, b) => top(a[1]) - top(b[1]) || ord[a[0]] - ord[b[0]]);

  // A full-time schedule, in their trade, at the middle of the going price.
  const mid = +B.price_mid || 0;
  const cost = B.cost_guess != null ? +B.cost_guess : Math.round(mid * (COST[trade] || 0.15) / 5) * 5;
  const kept = Math.max(0, mid - cost);
  let f = FULL[trade];
  if (!f) {
    if (mid < 400) f = [40, '', 40, w.jobs + ' a month', 'About 2 jobs a day, 5 days a week.'];
    else if (mid < 1500) f = [20, '', 20, w.jobs + ' a month', 'About 1 job a day, 5 days a week.'];
    else f = [8, '', 8, w.jobs + ' a month', 'About 2 jobs a week.'];
  }
  const sub = s => s.replace(/\{town\}/g, town).replace(/\{place\}/g, w.place);
  const month = f[0] * kept;

  const comp = (Array.isArray(B.competitors) ? B.competitors : []).filter(c => c && c.name).slice(0, 3).map(c => ({
    name: c.name, where: clean(c.where), why: clean(c.why || c.ahead), fact: factOf(c), you: clean(c.you || ''),
  }));

  const out = {
    score, risk: 100 - score,
    risk_level: score <= 30 ? 'CRITICAL' : score <= 55 ? 'HIGH' : 'RISING',
    fixes: rows, good,
    found_up: fullItem(/showing up|where .* look/i), found_rated: fullItem(/rating|review|star/i),
    words: w, repeat,
    // Desk tag: 'na' = real business not online, 'wt' = already online. Those pages sell done-for-you, never the $97.
    tier: B.tier === 'na' || B.tier === 'wt' ? B.tier : '',
    full: {
      jobs: f[0], count: f[2], count_label: sub(f[3]), how: sub(f[4]), long: sub(f[1]),
      kept: fmt(kept), month: fmt(month), year: fmt(month * 12), mid: fmt(mid),
      low: fmt(+B.price_low || 0), high: fmt(+B.price_high || 0),
    },
    competitors: comp,
  };
  // Whole Town Score: an owner who is already online gets the full Google scorecard (map, searches, three money leaks).
  if ((out.tier === 'wt' || out.tier === 'na') && B.wt) {
    const T = buildWT(B);
    out.wt = T; out.score = T.score; out.risk = T.risk;
    out.risk_level = T.score < 40 ? 'CRITICAL' : T.score < 60 ? 'HIGH' : 'RISING';
    out.fixes = T.fixes; out.good = T.good || [];
    out.competitors = T.rivals.map(r => ({ name: r.n, where: r.best ? '#' + r.best.k + ' in ' + r.best.s : '', why: (r.rt ? r.rt + ' stars, ' : '') + r.rv + ' reviews' + (r.r90 ? ', ' + r.r90 + ' new in the last 3 months' : '') + '.', fact: r.rv + ' reviews' })).slice(0, 3);
  }
  return out;
}

// Upgrade page after a $97 buy (Bo 12/3): the Neighborhood Authority money from the same formula as the NA score page,
// at the schedule their plan is built to get them to. Score buyers also get their rivals' names and what we found missing.
const UP_ITEMS = /website|price|book|text|number|follow|repeat|one-time|turning|rating|review/i;
function upgrade(B) {
  const trade = B.trade || 'other';
  const W = B.wt || {};
  const ticket = +W.ticket || +B.price_mid || TICKET[trade] || TICKET.other;
  const L = naLeaks(trade, ticket, W.jobs_month, W.visits);
  const names = (Array.isArray(W.biz) && W.biz.length ? W.biz.filter(b => b && b.n && !b.you).sort((a, b) => (+b.rv || 0) - (+a.rv || 0)).map(b => b.n) : (Array.isArray(B.competitors) ? B.competitors.map(c => c && c.name) : []))
    .filter(Boolean).slice(0, 3);
  const items = Array.isArray(B.score_items) ? B.score_items : [];
  const missing = items.filter(x => UP_ITEMS.test(x[0]) && (+x[2] || 0) < (+x[3] || 1) * 0.8).map(x => String(x[0])).slice(0, 5);
  const zip = String(B.zip || (W.you && W.you.zip) || (W.zip && W.zip.code) || '').replace(/[^0-9]/g, '').slice(0, 5);
  return {
    month: fmt(L.month), l1: fmt(L.l1), l2: fmt(L.l2), l3: fmt(L.l3), ticket: fmt(ticket), value: fmt(L.value),
    jobs: L.nJobs, asks: L.asks, missed: Math.round(L.asks * 0.25), c1: L.n1.toFixed(1), quiet: Math.round(L.asks * 0.5), c2: L.n2.toFixed(1),
    list: L.nList, c3: L.n3.toFixed(1), break_even: L.break_even, visit_words: VISIT_WORDS[trade] || '',
    rivals: names, missing, zip, researched: !!(names.length || missing.length), scored: items.length > 0 || !!B.wt,
  };
}

module.exports = { build, upgrade };
