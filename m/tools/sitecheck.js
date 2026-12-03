// 17-point website check on a phone screen (Whole Town score, step W8). Usage: NODE_PATH=$(npm root -g) node m/tools/sitecheck.js <url> <town> <googlePhoneDigits> [shot.png]
const { chromium, devices } = require('playwright');
(async () => {
  const [url, town, gphone, shot] = process.argv.slice(2);
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  let finalUrl = url, err = null;
  try { const r = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); finalUrl = p.url(); await p.waitForTimeout(2500); } catch (e) { err = String(e).slice(0, 120); }
  if (shot) await p.screenshot({ path: shot });
  const R = await p.evaluate((town) => {
    const H = innerHeight, txt = document.body ? document.body.innerText : '';
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const top = el => { const r = el.getBoundingClientRect(); return r.top + scrollY < H && vis(el); };
    const A = [...document.querySelectorAll('a,button,input[type=submit]')];
    const tel = A.filter(a => /^tel:/i.test(a.getAttribute('href') || ''));
    const sms = A.filter(a => /^sms:|wa\.me\/|api\.whatsapp/i.test(a.getAttribute('href') || ''));
    const label = a => ((a.innerText || a.value || a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('href') || '')).toLowerCase();
    const bookRx = /\bbook\b|book now|book online|schedule|appointment|calendly|housecallpro|jobber|launch27|bookingkoala|square\.site|acuity/;
    const book = A.filter(a => !/facebook/.test(label(a)) && bookRx.test(label(a)) && (a.innerText||'').length < 40);
    const ctaRx = /call|book|quote|estimate|schedule|get started|text/;
    const town_l = (town || '').toLowerCase();
    const title = (document.title || '').toLowerCase(), h1 = [...document.querySelectorAll('h1')].map(h => h.innerText.toLowerCase()).join(' ');
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent).join(' ');
    const schema = /"@type"\s*:\s*\[?\s*"(LocalBusiness|HouseCleaning|ProfessionalService|HomeAndConstructionBusiness|CleaningService|Plumber|Electrician|RoofingContractor|GeneralContractor|HousePainter|MovingCompany|LandscapingBusiness|PestControl)/i.test(ld) || !!document.querySelector('[itemtype*="LocalBusiness"]');
    const imgs = [...document.images].map(i => (i.currentSrc || i.src || '') + ' ' + (i.alt || ''));
    const stock = imgs.filter(s => /shutterstock|istockphoto|istock|adobestock|gettyimages|depositphotos|pexels|unsplash|freepik|dreamstime|123rf|stock[-_ ]?photo/i.test(s)).length;
    const yrs = [...txt.matchAll(/(?:©|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map(m => +m[1]);
    const hrefs = A.map(a => (a.getAttribute('href') || '').toLowerCase());
    const townPages = hrefs.filter(h => /service-area|areas-we-serve|locations?\/|\/cleaning-[a-z-]+-(fl|nc|ga|tx|sc|az|oh|mo|ks)|-fl\/?$|-nc\/?$/.test(h)).length;
    const meta = (document.querySelector('meta[name="description"]') || {}).content || '';
    const vp = !!document.querySelector('meta[name="viewport"]');
    const over = document.documentElement.scrollWidth > innerWidth + 5;
    const phones = [...new Set((txt.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g) || []).concat(tel.map(a => a.getAttribute('href'))).map(s => s.replace(/\D/g, '').slice(-10)))];
    const reviewsRx = /★|⭐|testimonial|reviews?\b|what (our )?(clients|customers) say/i;
    const topText = [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && top(e)).map(e => e.innerText || '').join(' ');
    const top2 = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return e.children.length === 0 && r.top + scrollY < H * 2 && vis(e); }).map(e => e.innerText || '').join(' ');
    return {
      tap: tel.some(top), tel_any: tel.length > 0, text: sms.length > 0,
      prices: /\$\s?\d{2,4}/.test(txt) || /instant (quote|price)|get (your|a|an) (instant )?price|price calculator/i.test(txt),
      book: book.length > 0 || /book (now|online)|schedule (now|online)/i.test(txt),
      town_title: !!town_l && title.includes(town_l), h1_town: !!town_l && h1.includes(town_l), title: document.title, h1: h1.slice(0, 120),
      https: location.protocol === 'https:',
      site_reviews: reviewsRx.test(txt) || /elfsight|trustindex|google-reviews|grw|widget.*review/i.test(document.body.innerHTML),
      stars_top: reviewsRx.test(top2),
      town_pages: townPages >= 2, town_links: townPages,
      schema, stock, stock_imgs: imgs.length,
      insured: /insured|bonded|guarantee|satisfaction guaranteed|licensed/i.test(txt),
      cta_top: A.some(a => top(a) && ctaRx.test(label(a))),
      copyright: yrs.length ? Math.max(...yrs) : null,
      hours_site: /(mon|monday)[^\n]{0,40}\d{1,2}(:\d\d)?\s*(am|pm)|open\s+(24|7 days)|hours/i.test(txt),
      faq: /faq|frequently asked/i.test(txt),
      meta: meta.length >= 50, meta_len: meta.length,
      mobile: vp && !over, overflow: over, phones,
    };
  }, town).catch(e => ({ err: String(e).slice(0, 200) }));
  R.final = finalUrl; R.err = err;
  R.phone_match = gphone ? (R.phones || []).includes(gphone) : null; R.phones_n = (R.phones || []).length; delete R.phones;
  console.log(JSON.stringify(R));
  await b.close();
})();
