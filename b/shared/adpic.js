/* Ad photo for people with no job photos of their own: their banner photo + name, price, trust and a book line, 1080x1080.
   adPic({src, logo, biz, kick, price, trust:[...], stars:[4.9,23]|null, of, dark, accent}) -> Promise<dataURL jpeg> */
window.adPic = function (o) {
  const ld = (s) => new Promise((r) => { if (!s) return r(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
  return Promise.all([ld(o.src), ld(o.logo), document.fonts ? document.fonts.ready : 0]).then(([im, lg]) => {
    const S = 1080, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), F = 'Inter, Arial, sans-serif', A = o.accent || '#ffd60a';
    x.fillStyle = o.dark || '#14181f'; x.fillRect(0, 0, S, S);
    if (!im) { const g1 = x.createLinearGradient(0, 0, S, S); g1.addColorStop(0, o.dark || '#14181f'); g1.addColorStop(1, '#000'); x.fillStyle = g1; x.fillRect(0, 0, S, S);
      const g2 = x.createRadialGradient(S, 0, 0, S, 0, S * .9); g2.addColorStop(0, A + 'cc'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, S, S); const g3 = x.createRadialGradient(0, S, 0, 0, S, S * .7); g3.addColorStop(0, A + '55'); g3.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g3; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 3; for (let i = -S; i < S * 2; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + S, S); x.stroke(); } }
    if (im) { const r = Math.max(S / im.width, S / im.height), w = im.width * r, h = im.height * r; x.drawImage(im, (S - w) / 2, (S - h) / 2.6, w, h); }
    let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(.28, 'rgba(0,0,0,0)'); g.addColorStop(.45, 'rgba(0,0,0,.15)'); g.addColorStop(.78, 'rgba(0,0,0,.82)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    const rr = (X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
    // Top: logo card + "BOOK ONLINE" badge
    if (lg) { x.fillStyle = '#fff'; rr(56, 56, 170, 170, 26); x.fill(); const r = Math.min(140 / lg.width, 140 / lg.height); x.drawImage(lg, 141 - lg.width * r / 2, 141 - lg.height * r / 2, lg.width * r, lg.height * r); }
    x.font = '900 34px ' + F; const bt = (o.of ? 'SAVE ' + o.of + '% ONLINE' : 'BOOK ONLINE'), bw = x.measureText(bt).width + 64;
    x.save(); x.translate(S - 60 - bw / 2, 120); x.rotate(.06); x.fillStyle = A; rr(-bw / 2, -38, bw, 76, 38); x.fill(); x.fillStyle = '#14181f'; x.textAlign = 'center'; x.fillText(bt, 0, 12); x.restore();
    // Kicker pill
    let y = 560; x.font = '900 30px ' + F; const kt = (o.kick || '').toUpperCase(), kw = x.measureText(kt).width + 44;
    x.fillStyle = A; rr(60, y, kw, 56, 12); x.fill(); x.fillStyle = '#14181f'; x.fillText(kt, 82, y + 39);
    // Name (shrinks to fit)
    y += 140; let fs = 104; x.font = '900 ' + fs + 'px ' + F; while (x.measureText(o.biz).width > S - 120 && fs > 54) { fs -= 4; x.font = '900 ' + fs + 'px ' + F; }
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 18; x.fillText(o.biz, 60, y); x.shadowBlur = 0;
    // Stars or trust line
    y += 62; x.font = '700 34px ' + F;
    if (o.stars) { x.fillStyle = '#ffc531'; x.fillText('★★★★★'.slice(0, Math.round(o.stars[0])), 60, y); const sw = x.measureText('★★★★★').width; x.fillStyle = '#fff'; x.fillText(o.stars[0].toFixed(1) + (o.stars[1] ? ' · ' + o.stars[1] + ' ratings' : ''), 76 + sw, y); y += 54; }
    x.fillStyle = 'rgba(255,255,255,.92)'; x.fillText((o.trust || []).slice(0, 3).map((t) => '✓ ' + t).join('   '), 60, y);
    // Price block
    y += 96; x.font = '800 40px ' + F; x.fillStyle = '#fff'; const pl = o.price && /\$/.test(o.price) ? 'From' : ''; x.fillText(pl, 60, y);
    const pw = pl ? x.measureText(pl + ' ').width : 0; x.font = '900 92px ' + F; x.fillStyle = A; x.fillText(o.price || 'Free estimate', 60 + pw, y + 6);
    // Bottom bar
    x.fillStyle = A; x.fillRect(0, S - 96, S, 96); x.fillStyle = '#14181f'; x.font = '900 38px ' + F; x.textAlign = 'center'; x.fillText('📱 Pick your time. Book in 20 seconds.', S / 2, S - 34);
    return c.toDataURL('image/jpeg', .9);
  });
};
