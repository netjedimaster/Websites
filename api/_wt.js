// Whole Town Score (Bo 12/3): the full Google scorecard for an owner who is already online.
// Reads the "wt" block of a score file (real searches, map ranks, reviews, site checks) and works out
// the 100-point score, the three money leaks and the map pins. Runs on the server so the math is the same everywhere.
// Rules: every number comes from the research in the file. Never a competitor's price. Money is an estimate, and says so.

// First-year visits from one new customer, by trade (half stay on a schedule for a repeat trade).
const VISITS = { cleaning: 7, lawn: 8, pool: 10, pest: 4, 'pressure-washing': 1.5, junk: 1.2, moving: 1, handyman: 1.5, painting: 1.2, flooring: 1.1, decks: 1.2 };
// Jobs a month for an established crew, when the research has no better number.
const JOBS = { cleaning: 40, lawn: 120, pool: 80, pest: 80, 'pressure-washing': 25, junk: 30, moving: 20, handyman: 30, painting: 10, flooring: 8, decks: 6 };
const VISIT_WORDS = { cleaning: 'Half of new cleaning customers stay on a schedule, so one new customer is worth about 7 cleans in the first year.', lawn: 'Most lawn customers stay for the season, about 8 cuts in the first year on average.', pool: 'Most pool customers stay on weekly service, about 10 visits in the first year on average.', pest: 'Most pest customers stay on quarterly service, about 4 visits in the first year.' };

function fmt(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
function num(n) { return Math.round(n).toLocaleString('en-US'); }
function merc(lat) { const r = lat * Math.PI / 180; return Math.log(Math.tan(r) + 1 / Math.cos(r)); }
const sum = a => a.reduce((s, x) => s + (+x || 0), 0);

// Neighborhood Authority money (Bo 12/3): their own leads leaking, not Google searches (Google is Whole Town).
// About 2 people reach out for every job booked. 1 in 4 calls is missed on a job and most of those call the next name:
// text-back wins back half, and half of those book. Half of all prices given go quiet; a follow-up wins back 1 in 10.
// Shared by the NA score page and the upgrade page after a $97 buy, so both always show the same numbers.
function naLeaks(trade, ticket, jobsMonth, visits) {
  ticket = +ticket || 0;
  visits = +visits || VISITS[trade] || 1.5;
  const value = ticket * visits;
  const nJobs = +jobsMonth || Math.round((JOBS[trade] || 30) / 2);
  const asks = nJobs * 2;
  const n1 = asks * 0.25 * 0.5 * 0.5, n2 = asks * 0.5 * 0.1;
  const nList = Math.round(nJobs * 0.5 * 12 / 2), n3 = nList * 2 * 0.03;
  const l1 = Math.round(n1 * value), l2 = Math.round(n2 * value), l3 = Math.round(n3 * ticket);
  return { ticket, value, visits, nJobs, asks, n1, n2, nList, n3, l1, l2, l3, month: l1 + l2 + l3, break_even: ticket ? Math.ceil(297 / ticket) : 0 };
}

function buildWT(B) {
  const W = B.wt || {}, trade = B.trade || 'other';
  const NA = B.tier === 'na';
  const spots = Array.isArray(W.spots) ? W.spots : [];
  const biz = (Array.isArray(W.biz) ? W.biz : []).filter(b => b && b.n);
  const me = biz.find(b => b.you) || { n: B.biz, r: {}, m: [] };
  const rivals = biz.filter(b => !b.you);
  const Y = W.you || {};
  const onG = Y.google !== false; // false = not on the Google map at all (most Neighborhood Authority leads)
  const r90 = b => sum((b.m || []).slice(-3));
  const rank = (b, id) => +((b.r || {})[id]) || 0;

  // ---- Score (100). Be Seen 40, Be Trusted 35, Be Chosen 25. Only things we checked.
  const row = (label, got, max, note) => ({ label, got: Math.max(0, Math.min(max, Math.round(got))), max, note, st: got >= max * 0.8 ? 'y' : got > 0 ? 'p' : 'n' });
  const spotPts = sum(spots.map(s => { const k = rank(me, s.id); return k >= 1 && k <= 3 ? 5 : k ? 2 : 0; }));
  const top3 = spots.filter(s => { const k = rank(me, s.id); return k >= 1 && k <= 3; }).length;
  const shows = spots.filter(s => rank(me, s.id) > 0).length;
  const site = !!Y.site;
  const LST = { facebook: 'Facebook', yelp: 'Yelp', angi: 'Angi', nextdoor: 'the neighbor app' };
  const L = Y.listings || {}, lOn = Object.keys(LST).filter(k => L[k]), lOff = Object.keys(LST).filter(k => L[k] === false);
  const linkR = rivals.filter(b => +b.links > 0).sort((a, b) => b.links - a.links)[0];
  const links = +Y.links || 0;
  const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
  const seen = [
    row('Top 3 on the map when ' + (B.town || 'your town') + ' searches', spotPts * 18 / Math.max(20, spots.length * 5), 18, top3 ? 'Top 3 in ' + top3 + ' of ' + spots.length + ' spots we checked.' : shows ? 'You show up in ' + shows + ' of ' + spots.length + ' spots, but never in the top 3, where the calls go.' : !onG ? 'You\'re not on the Google map at all.' : 'Not in the top 10 anywhere we checked.'),
    row('Website linked on your Google listing', Y.site ? 6 : 0, 6, Y.site ? 'Linked.' : !onG ? 'No website and no Google listing.' : 'No website on your listing, so Google has less reason to show you.'),
    row('The right category', !onG || Y.category_ok === false ? 0 : 4, 4, !onG ? 'Not on Google yet, so no category.' : Y.category_ok === false ? 'Your main category doesn\'t match what people search.' : 'Listed as ' + (Y.category || 'the right category') + '.'),
    row('Hours listed', Y.hours ? 4 : 0, 4, Y.hours ? 'Listed.' : !onG ? 'Not on Google, so no hours for "open now" searches.' : 'No hours, so you drop out of "open now" searches.'),
    row('Other sites that point to yours', !site ? 0 : linkR ? Math.min(1, links / linkR.links) * 4 : (links ? 4 : 0), 4, !site ? 'No website, so nothing can point to you.' : num(links) + ' sites point to yours.' + (linkR ? ' ' + linkR.n + ' has ' + num(linkR.links) + '. Google counts each one as a vote.' : '')),
    row('Listed where neighbors check', lOn.length, 4, (lOn.length ? 'Found on ' + lOn.map(k => LST[k]).join(', ') + '.' : 'Not found on the sites neighbors check.') + (lOff.length && lOn.length ? ' Not on ' + andList(lOff.map(k => LST[k])) + '.' : '')),
  ];
  const topR = rivals.slice().sort((a, b) => (+b.rv || 0) - (+a.rv || 0)).slice(0, 3);
  const avgTop = topR.length ? sum(topR.map(b => b.rv)) / topR.length : 0;
  const bestRecent = rivals.reduce((m, b) => Math.max(m, r90(b)), 0);
  const rt = +me.rt || 0, rv = +me.rv || 0, mine90 = r90(me);
  const reply = Math.max(0, Math.min(1, +Y.replies || 0));
  const replyR = rivals.filter(b => b.reply != null && +b.reply > reply).sort((a, b) => b.reply - a.reply)[0];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const lastRev = /^\d{4}-\d{2}$/.test(Y.last_review || '') ? MON[+Y.last_review.slice(5) - 1] + (Y.last_review.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + Y.last_review.slice(0, 4) : '') : '';
  const trusted = [
    row('Reviews compared to the top 3', avgTop ? Math.min(1, rv / avgTop) * 10 : 10, 10, num(rv) + ' reviews. The top 3 average ' + num(avgTop) + '.'),
    row('Star rating', rt >= 4.8 ? 9 : rt >= 4.5 ? 6 : rt >= 4 ? 3 : 0, 9, rt ? rt.toFixed(1) + ' stars.' : 'No Google rating yet. The ' + (B.pro || 'pro') + 's above you have ' + (topR[0] ? (+topR[0].rt).toFixed(1) + ' stars and up' : 'theirs') + '.'),
    row('New reviews in the last 3 months', bestRecent ? Math.min(1, mine90 / bestRecent) * 11 : (mine90 ? 11 : 0), 11, mine90 + ' new in 3 months. ' + (lastRev && !mine90 ? 'Your last one was in ' + lastRev + '. ' : '') + (bestRecent ? 'The busiest competitor got ' + bestRecent + '.' : '')),
    row('Answering your reviews', rv ? reply * 5 : 0, 5, rv ? 'You answered ' + Math.round(reply * 100) + '% of your reviews.' + (replyR ? ' ' + replyR.n + ' answers ' + Math.round(replyR.reply * 100) + '% of theirs.' : '') : 'No reviews to answer yet.'),
  ];
  const chosen = [
    row('Tap to call from your website', !site ? 0 : Y.tap ? 6 : Y.tel_any ? 3 : 0, 6, !site ? 'No website, so people who find you can\'t check you out.' : Y.tap ? 'One tap at the top of the page.' : Y.tel_any ? 'They have to scroll to find it.' : 'Your number is there, but they can\'t tap it.'),
    row('Prices or an instant quote', Y.prices ? 5 : 0, 5, Y.prices ? 'Shown.' : 'No prices, so people call the one that shows them.'),
    row('Book or text online', Y.book ? 6 : Y.text ? 3 : 0, 6, Y.book ? 'Yes.' : Y.text ? 'They can message you, but they can\'t book.' : 'No way to book or text, day or night.'),
    row('Reviews shown on your site', Y.site_reviews ? (Y.stars_top ? 3 : 2) : 0, 3, Y.site_reviews ? (Y.stars_top ? 'Shown up top.' : 'Shown, but buried near the bottom.') : 'Your best proof is hidden.'),
    row('A page for each town you serve', Y.town_pages ? 3 : 0, 3, Y.town_pages ? 'Yes.' : 'No town pages, so nearby towns never see you.'),
    row('Insured, with real photos', (Y.insured ? 1 : 0) + (site && !Y.stock ? 1 : 0), 2, !site ? 'No website to show it.' : (Y.insured ? 'Says you\'re insured. ' : 'Never says you\'re insured. ') + (Y.stock ? 'Uses stock photos.' : 'Real photos.')),
  ];
  const pts = a => sum(a.map(x => x.got));
  const score = Math.round(pts(seen) + pts(trusted) + pts(chosen));
  const band = score >= 80 ? 'Local Authority' : score >= 60 ? 'Competitive' : score >= 40 ? 'Overlooked' : 'Invisible';

  // ---- Searches (real monthly numbers for their area).
  const searches = (Array.isArray(W.searches) ? W.searches : []).filter(s => s && s[0] && +s[1] > 0).sort((a, b) => b[1] - a[1]);
  const total = sum(searches.map(s => s[1]));
  const cpc = +W.cpc_top || 0;

  // ---- The three money leaks (locked scorecard formulas, Nov 5), with a first-year customer value.
  const ticket = +W.ticket || +B.price_mid || 0;
  const visits = +W.visits || VISITS[trade] || 1.5;
  const value = ticket * visits;
  const jobs = +W.jobs_month || JOBS[trade] || 30;
  const missedShare = spots.length ? (spots.length - top3) / spots.length : 1;
  const showShare = spots.length ? shows / spots.length : 0;
  const missed = total * missedShare;
  let c1 = missed * 0.1 * 0.3 * 0.5;
  const shown = total * showShare;
  let c2 = shown * 0.05 * 0.3 * 0.5;
  // Big-ticket trades (Bo 12/4): never count more new jobs than their crew can take in a month.
  const capped = ticket >= 2000 && c1 + c2 > jobs;
  if (capped) { const k = jobs / (c1 + c2); c1 *= k; c2 *= k; }
  const l1 = Math.round(c1 * value);
  const l2 = Math.round(c2 * value);
  const list = Math.round(jobs * 0.5 * 12 / 2);
  const c3 = list * 2 * 0.03;
  const l3 = Math.round(c3 * ticket);
  // Neighborhood Authority: their own leads leaking (see naLeaks).
  const NL = naLeaks(trade, ticket, W.jobs_month, visits);
  const { nJobs, asks, n1, n2, nList, n3 } = NL;
  const N = NA ? { l1: NL.l1, l2: NL.l2, l3: NL.l3 } : null;
  const month = NA ? N.l1 + N.l2 + N.l3 : l1 + l2 + l3;
  const perMonthReviews = Math.round(jobs * 0.1);
  const lead = topR[0];
  const monthsToPass = lead && perMonthReviews ? Math.max(1, Math.ceil(((+lead.rv || 0) - rv + 1) / Math.max(1, perMonthReviews - r90(lead) / 3))) : 0;
  const breakEven = ticket ? Math.ceil(497 / ticket) : 0;

  // ---- Map pins as % of the image, so the page can place them without any math.
  const M = W.map || {};
  const P = p => (M.W != null && p.lat != null) ? { x: +((p.lng - M.W) / (M.E - M.W) * 100).toFixed(2), y: +((merc(M.N) - merc(p.lat)) / (merc(M.N) - merc(M.S)) * 100).toFixed(2) } : null;
  const pins = biz.filter(b => b.lat != null).map(b => Object.assign({ n: b.n, you: !!b.you }, P(b)));
  const spotPins = spots.map(s => Object.assign({ name: s.name }, P(s)));
  // Their ZIP, shaded (Bo 12/3): the real Census boundary of the ZIP they would lock.
  const Zp = W.zip && Array.isArray(W.zip.poly) && M.W != null ? W.zip.poly.map(c => P({ lng: c[0], lat: c[1] })).filter(Boolean) : [];
  const zip = Zp.length > 2 ? { code: String(W.zip.code), pts: Zp.map(q => q.x + ',' + q.y).join(' '),
    cx: +Math.max(20, Math.min(80, Zp.reduce((t, q) => t + Math.max(0, Math.min(100, q.x)), 0) / Zp.length)).toFixed(2), cy: +Math.min(90, Math.max(...Zp.map(q => q.y)) + 3).toFixed(2) } : null;
  const where = spots.map(s => {
    const k = rank(me, s.id);
    const first = biz.filter(b => rank(b, s.id) === 1)[0];
    return { name: s.name, you: k, first: first && !first.you ? first.n : '' };
  });

  // ---- What's broken, worst first. The how stays locked: we do it for them.
  const fix = [];
  const add = (p, t, pay) => fix.push([p, t, pay, 'Done']);
  if (top3 < spots.length) add('c', 'Get into the top 3 when ' + (B.town || 'your town') + ' searches:', 'Do this and the ' + num(total) + ' people searching every month start calling you, not ' + (lead ? lead.n : 'the competition') + '.');
  if (mine90 < bestRecent) add('c', 'The review engine the busy ones run:', 'Do this and you pass ' + (lead ? lead.n : 'the leader') + '\'s review count instead of falling further behind every month.');
  if (!site) add('c', 'The website your Google listing is missing:', 'Do this so the people who find you can check you out, see your price and book on the spot.');
  if (!Y.book) add('c', 'Book or text, day or night:', 'Do this and you wake up to jobs that booked themselves overnight.');
  if (!Y.prices) add('h', 'Show your price before they call:', 'Do this and people pick you before they ever call anyone else.');
  if (!Y.town_pages) add('h', 'One page for every town you serve:', 'Do this so the next town over finds you, not just your street.');
  if (!Y.hours) add('h', 'The listing fix that takes 2 minutes:', 'Do this so you show up when people search "open now".');
  if (site && Y.mobile === false) add('c', 'Your website on a phone:', 'Do this so the people who tap your site from Google can actually book, not bounce to the next ' + (B.pro || 'pro') + '.');
  if (Y.category_ok === false) add('c', 'The Google setting that hides you:', 'Do this and you start showing up for the searches your neighbors actually type.');
  add('c', 'Text back every missed call in seconds:', 'Do this and the caller who hits your voicemail gets a text from you before they call the next name.');
  add('c', 'Turn past customers into this month\'s jobs:', 'Do this and the people who already paid you book again, without a single ad.');
  add('h', 'Get referrals on autopilot:', 'Do this so every happy customer sends you the next one.');
  add('h', 'The realtors and property managers who need you every week:', 'Do this and they send you move-out and turnover jobs all year.');
  if (rt && rt < 4.8) add('h', 'Your star rating:', 'Do this and you climb into the 4.8 and up that people filter for.');
  const firstRival = spots.map(sp => biz.filter(x => rank(x, sp.id) === 1)[0]).filter(x => x && !x.you)[0];
  if (firstRival) add('h', 'Take #1 from ' + firstRival.n + ':', 'Do this and the calls they get today start coming to you.');
  if (site && !Y.site_reviews) add('h', 'Put your reviews where people decide:', 'Do this and your site closes the deal your reviews already earned.');
  add('h', 'Follow up on every price you give:', 'Do this and the people who said "let me think about it" book with you, not someone else.');
  add('m', 'Win back customers who stopped booking:', 'Do this and the ones who drifted away come back without a single ad.');
  add('m', 'Fill your slow weeks before they happen:', 'Do this and open spots on your calendar fill themselves with specials your customers asked for.');
  add('m', 'Fresh photos and posts on Google every week:', 'Do this so Google sees you as the busy, active ' + (B.pro || 'pro') + ' in town.');
  if (!(rv && reply < 0.5)) add('m', 'Answer every review within a day:', 'Do this so the next person reading sees an owner who cares.');
  add('m', 'Your Crew Playbook:', 'Do this so every job looks like you did it yourself, even when you are not there.');
  add('m', 'Your monthly map of who is winning ' + (B.town || 'your town') + ':', 'Do this so you see every month who moved up, who moved down, and what we do next.');

  // ---- Deeper checks (Bo 12/3): links, Google rankings, review replies, listings, the website itself.
  if (site && linkR && links < linkR.links / 2) add('h', 'Get ' + (B.town || 'local') + ' sites pointing to yours:', 'Do this and Google sees you as the real local ' + (B.pro || 'pro') + '. Right now ' + num(links) + ' sites point to you and ' + num(linkR.links) + ' point to ' + linkR.n + '.');
  const kwR = rivals.filter(b => +b.kw_top10 > 0).sort((a, b) => b.kw_top10 - a.kw_top10)[0];
  if (site && Y.kw_top10 != null && kwR && +Y.kw_top10 < kwR.kw_top10) add('h', 'Get your website on page 1 of Google:', 'Your site is on page 1 for ' + num(+Y.kw_top10) + ' searches. ' + kwR.n + (/s$/i.test(kwR.n) ? '\'' : '\'s') + ' is on page 1 for ' + num(kwR.kw_top10) + '. Do this and the people who skip the map find you too.');
  if (rv && reply < 0.5) add('h', 'Answer every review within a day:', 'You answered ' + Math.round(reply * rv) + ' of your ' + num(rv) + ' reviews.' + (replyR ? ' ' + replyR.n + ' answers ' + Math.round(replyR.reply * 100) + '% of theirs.' : '') + ' Do this so the next person reading sees an owner who cares.');
  if (lOff.length >= 2) add('h', 'Get listed where neighbors check before they hire:', 'Do this and the people who look you up on ' + andList(lOff.map(k => LST[k])) + ' find you, not just your competition.');
  if (Y.phone_mismatch) add('c', 'One phone number everywhere:', 'Other sites list a different number than Google does. Do this so Google trusts you and nobody calls a dead line.');
  if (Y.dead_site) add('c', 'Fix the dead link people still find:', 'Sites that list you still send people to a website that no longer loads. Do this so nobody gives up on you before they call.');
  // The 17-point phone check, worst first. Lines only claim what we saw on their site.
  const work = trade === 'cleaning' ? 'clean' : 'work';
  const tapR = rivals.filter(b => b.tap).sort((a, b) => sum(spots.map(s => rank(a, s.id) || 99)) - sum(spots.map(s => rank(b, s.id) || 99)))[0];
  const yr = new Date().getFullYear(), T = B.town || 'your town';
  const C = site ? [
    ['c', !!Y.tap, 'Tap to call at the top of the page.', 'Someone on their phone wants you right now. They can\'t tap to call you, so they tap ' + (tapR ? tapR.n : 'the next name on Google') + '.'],
    ['c', !!Y.text, 'People can message you from the page.', 'Most people won\'t call a stranger. They\'ll text one. Your site doesn\'t let them.'],
    ['c', !!Y.prices, 'Prices on the page.', 'No price means they call three companies. The one with a price on the page wins before you pick up.'],
    ['c', !!Y.book, 'Online booking, day or night.', 'At 10 PM they\'re ready to book. Your site makes them wait for a call back.'],
    ['c', Y.phone_match !== false, 'Same number as your Google listing.', 'Your website and your Google listing show two different numbers. Google notices. So do customers.'],
    ['c', Y.town_title !== false, T + ' is in the headline Google shows for your site.', 'The headline Google shows for your site never says ' + T + '. So Google sends ' + T + ' to someone else.'],
    ['c', Y.https !== false, 'Secure, no warning in the browser.', 'Chrome puts "Not secure" next to your name. Nobody lets "Not secure" into their house.'],
    ['h', !!(Y.site_reviews && Y.stars_top), 'Your reviews show near the top.', Y.site_reviews ? 'You earned ' + num(rv) + (rt >= 4.8 ? ' five-star' : '') + ' reviews. Your site buries them where nobody scrolls.' : 'You earned ' + num(rv) + ' reviews. Your website hides every one of them.'],
    ['h', !!Y.town_pages, 'A page for each town you serve.', 'You ' + work + ' all over the ' + (B.metro || T) + ' area. Your website lives in one town.'],
    ['h', !!Y.schema, 'Google\'s hidden business card is filled in.', 'Google reads a hidden card on every site to learn who you are. Yours is blank.'],
    ['h', !!Y.insured, 'Says you\'re insured.', 'They\'re letting a stranger into their home. Your site never says you\'re insured.'],
    ['h', !Y.stock, 'Real photos, not stock.', 'Those are stock photos, not your crew, and people can tell. Real faces book jobs.'],
    ['h', Y.cta_top !== false, 'A clear button on the first screen.', 'They have to scroll to figure out how to hire you. Most won\'t.'],
    ['m', !(+Y.copyright && +Y.copyright < yr), 'Looks up to date.', 'Your site says \u00a9 ' + Y.copyright + '. To a customer, that reads "out of business."'],
    ['m', !!Y.hours_site, 'Your hours are on the page.', '"Are they open Saturday?" Your site doesn\'t say.'],
    ['m', !!Y.faq, 'Answers the questions people ask.', 'Every question your site doesn\'t answer is a call you have to take, or a job you lose.'],
    ['m', !!Y.meta && !(+Y.meta_len > 170), 'A clean blurb under your name on Google.', Y.meta ? 'The blurb under your name on Google gets cut off mid-sentence.' : 'Google writes the blurb under your name, and it picked the worst sentence on your site.'],
  ] : [];
  const siteCheck = C.length ? { url: String(Y.site).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), missed: C.filter(x => !x[1]).length, total: C.length,
    rows: C.filter(x => !x[1]).sort((a, b) => ({ c: 0, h: 1, m: 2 })[a[0]] - ({ c: 0, h: 1, m: 2 })[b[0]]).map(x => ({ p: x[0], ok: false, t: x[3] })).concat(C.filter(x => x[1]).map(x => ({ p: x[0], ok: true, t: x[2] }))),
    links, link_rival: linkR ? { n: linkR.n, links: linkR.links } : null, kw_top10: Y.kw_top10 != null ? +Y.kw_top10 : null, kw_rival: kwR ? { n: kwR.n, kw: kwR.kw_top10 } : null } : null;
  if (site && siteCheck.missed >= 3) add('c', 'A website built to book ' + (trade === 'cleaning' ? 'cleans' : 'jobs') + ', not just look good:', 'Your site missed ' + siteCheck.missed + ' of the ' + siteCheck.total + ' things a customer checks on a phone. Do this and the people who find you book you.');
  if (NA) {
    fix.length = 0;
    const T2 = B.town || 'your town', R = (B.pro || 'pro');
    add('c', 'A website built to book ' + (trade === 'cleaning' ? 'cleans' : 'jobs') + ', not just look good:', 'Do this so the people who hear your name can check you out, see your price and book on the spot.');
    add('c', 'Text back every missed call in seconds:', 'Do this and the caller who hits your voicemail gets a text from you before they call the next name.');
    add('c', 'Follow up on every price you give:', 'Do this and the people who said "let me think about it" book with you, not someone else.');
    add('c', 'Book or text, day or night:', 'Do this and you wake up to jobs that booked themselves overnight.');
    add('c', 'A business number that texts:', 'Do this so customers can text you like they text everyone else, and your personal number stays yours.');
    if (!Y.prices) add('h', 'Show your price before they call:', 'Do this and people pick you before they ever call anyone else.');
    add('h', 'Ratings after every ' + (trade === 'cleaning' ? 'clean' : 'job') + ':', 'Do this so the next person who looks you up sees proof, not silence.' + (topR[0] ? ' ' + topR[0].n + ' has ' + num(topR[0].rv) + '.' : ''));
    add('h', 'Turn every customer into a regular:', 'Do this and the people who already paid you book again, without a single ad.');
    if (lOff.length >= 2) add('h', 'Get listed where neighbors check before they hire:', 'Do this and the people who look you up on ' + andList(lOff.map(k => LST[k])) + ' find you, not just your competition.');
    add('h', 'A reminder the day before every ' + (trade === 'cleaning' ? 'clean' : 'job') + ':', 'Do this and no-shows and "I forgot" stop eating your week.');
    add('m', 'Door hangers and cards with your new number:', 'Do this so the street you just worked on knows exactly who to call next.');
    add('m', 'A money report every month:', 'Do this so you see which jobs came from what, in plain numbers.');
    add('m', 'Marketplace listings that work for you:', 'Do this and your posts bring in buyers, not just likes.');
  }
  const ORD = { c: 0, h: 1, m: 2 };
  fix.sort((a, b) => ORD[a[0]] - ORD[b[0]]);
  // What they already do well, only from what we checked.
  const good = [];
  if (rt >= 4.8) good.push(rt.toFixed(1) + ' stars on Google. People trust that.');
  if (top3) good.push('Top 3 on the map in ' + top3 + ' of ' + spots.length + ' spots we checked.');
  else if (shows) good.push('You show up in the top 10 in ' + shows + ' of ' + spots.length + ' spots we checked.');
  if (avgTop && rv >= avgTop) good.push('More reviews than the top 3 average.');
  if (Y.hours) good.push('Your hours are on Google, so you show up for "open now".');
  if (onG && Y.category_ok !== false && Y.category) good.push('Listed in the right category: ' + Y.category + '.');
  if (site) good.push('Website linked on your Google listing.');
  if (site && Y.mobile !== false) good.push('Your website works on a phone.');
  if (Y.prices) good.push('Prices shown up front.');
  if (Y.book) good.push('People can book online.');
  else if (Y.text) good.push('People can message you from your website.');
  if (rv && reply >= 0.8) good.push('You answer ' + Math.round(reply * 100) + '% of your reviews. Owners who answer get picked.');
  if (lOn.length >= 3) good.push('Listed on ' + lOn.map(k => LST[k]).join(', ') + '.');
  else if (L.facebook) good.push('You have a Facebook page people can check.');
  if (site && Y.tap) good.push('One tap to call you from your website.');
  if (site && Y.https !== false) good.push('Your website is secure, no browser warning.');
  if (site && Y.town_title === false && Y.h1_town) good.push('Your page says ' + T + ' right at the top.');
  if (site && Y.cta_top !== false) good.push('A clear button on the first screen of your site.');
  return {
    score, risk: 100 - score, band, good,
    pillars: [['Be Seen', seen], ['Be Trusted', trusted], ['Be Chosen', chosen]].map(([name, rows]) => ({ name, got: Math.round(pts(rows)), max: sum(rows.map(r => r.max)), rows })),
    searches: searches.slice(0, 6), total, cpc: cpc ? fmt(cpc) : '', area: W.search_area || B.town || '',
    keyword: W.keyword || '', checked: W.checked || B.score_date || '',
    spots: where, pins, spot_pins: spotPins, zip, map: M.img ? { img: M.img, ratio: M.w && M.h ? +(M.h / M.w * 100).toFixed(2) : 75 } : null,
    rivals: rivals.slice().sort((a, b) => sum(spots.map(s => rank(a, s.id) || 99)) - sum(spots.map(s => rank(b, s.id) || 99))).slice(0, 4).map(b => ({ n: b.n, rt: b.rt, rv: b.rv, r90: r90(b), best: spots.reduce((m, s) => { const k = rank(b, s.id); return k && (!m || k < m.k) ? { k, s: s.name } : m; }, null) })),
    me: { rt, rv, r90: mine90 },
    leaks: {
      l1: fmt(l1), l2: fmt(l2), l3: fmt(l3), month: fmt(month), year: fmt(month * 12),
      missed: num(missed), c1: c1.toFixed(1), shown: num(shown), c2: c2.toFixed(1), list: num(list), c3: c3.toFixed(1),
      ticket: fmt(ticket), value: fmt(value), visits, visit_words: VISIT_WORDS[trade] || '', jobs: num(jobs),
      reviews_now: mine90, reviews_could: perMonthReviews, months_to_pass: monthsToPass, lead: lead ? lead.n : '', lead_rv: lead ? lead.rv : 0,
      break_even: breakEven, extra: (c2 + c3).toFixed(0), capped,
    },
    na: NA ? { l1: fmt(N.l1), l2: fmt(N.l2), l3: fmt(N.l3), jobs: num(nJobs), asks: num(asks), missed: (asks * 0.25).toFixed(0), c1: n1.toFixed(1),
      quiet: (asks * 0.5).toFixed(0), c2: n2.toFixed(1), list: num(nList), c3: n3.toFixed(1), extra: (n2 + n3).toFixed(0),
      break_even: ticket ? Math.ceil(297 / ticket) : 0, on_google: onG } : null,
    fixes: fix, site_check: siteCheck, free_part: site ? 'checked your site like a customer would' : 'checked your Google listing like a customer would',
  };
}

module.exports = { buildWT, naLeaks, VISIT_WORDS };
