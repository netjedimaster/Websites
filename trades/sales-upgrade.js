// Upgrade page right after a $97 buy, for every trade (Bo 12/3): one-time offer for the done-for-you service while the plan is built.
// Rebuilt 12/3 as a short Neighborhood Authority sales letter: same money math as the NA score page (D.up from api/_score.js upgrade()),
// rivals' names and what we found missing for buyers who came from a free score, trade averages for buyers straight from /kickstart.
// D.pending = true while the plan is still being researched. D.sx carries the trade words.
var UDIAL='<div class="qgauge" id="qgz" data-risk="{{u_risk}}"><svg viewBox="0 0 320 246" role="img" aria-label="Your score {{u_risk}} out of 100"><defs>'+
'<linearGradient id="qg" gradientUnits="userSpaceOnUse" x1="32" y1="0" x2="288" y2="0"><stop offset="0" stop-color="#ff3d7f"/><stop offset=".22" stop-color="#ff7a7a"/><stop offset=".5" stop-color="#ffc35c"/><stop offset="1" stop-color="#5fe0a6"/></linearGradient>'+
'<radialGradient id="qgp"><stop offset="0" stop-color="#ff7aa6"/><stop offset="1" stop-color="#c83266"/></radialGradient>'+
'<filter id="qgl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>'+
'<path d="M32 168 A128 128 0 0 1 288 168" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" opacity=".22"/>'+
'<path class="gar gglow" d="M32 168 A128 128 0 0 1 288 168" pathLength="100" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{u_risk}} 100" filter="url(#qgl)" opacity=".55"/>'+
'<path class="gar" d="M32 168 A128 128 0 0 1 288 168" pathLength="100" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{u_risk}} 100"/>'+
'{{u_ticks}}'+
'<g class="gnd" transform="rotate({{u_needle}} 160 168)"><path d="M160 66 L166.5 168 L160 175 L153.5 168 Z" fill="#fff"/><path d="M160 66 L160 175 L153.5 168 Z" fill="rgba(23,54,99,.18)"/></g>'+
'<circle cx="160" cy="168" r="14" fill="#fff"/><circle cx="160" cy="168" r="6.5" fill="url(#qgp)"/>'+
'<text x="32" y="196" text-anchor="middle" class="gend">FAILING</text><text x="288" y="196" text-anchor="middle" class="gend">SAFE</text>'+
'<text x="160" y="240" text-anchor="middle" class="gnum"><tspan class="gn">{{u_risk}}</tspan><tspan class="gof" dx="4">/100</tspan></text></svg>'+
'<div class="lbl">Your Score</div><span class="lvl">{{u_level}}</span><div class="sub">{{u_dialsub}}</div></div>';
window.TRADE={v2:true,title:"{{first}}, one more thing",defaults:{},
prepare:function(D){
  var X=D.sx||{},W=X.words||{},U=D.up||{},esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var pro=esc(W.pro||'pro'),job=esc(W.job||'job'),jobs=esc(W.jobs||'jobs');
  D.u_rebook=X.repeat?'rebook texts':'referral texts';D.u_rebook_cap=X.repeat?'Rebook texts':'Referral texts';D.u_next=X.repeat?'offered their next visit':'asked who else needs a '+pro;D.u_pro=pro;D.u_job=job;D.u_busy=esc(W.busy||'on a job');D.u_jobs=jobs;D.u_town=esc(D.town||'your town');D.u_first=esc(D.first||'');
  var K=D.plan_key||'';
  D.u_yes='/api/checkout?b='+encodeURIComponent(D.slug)+'&o=setup';
  D.u_status=D.pending
    ?'<div class="ustat"><b>Payment received.</b> We\'re studying your business, your town and your competition now. Your plan lands by text and email within 1 business day.</div>'
    :'<div class="ustat"><b>Payment received. Your plan is ready.</b> <a href="/p/'+encodeURIComponent(D.slug)+(K?'?k='+K:'')+'">Open my plan</a></div>';
  D.u_seal=D.pending?'While your plan is being built':'Your $97 counts toward setup';D.u_seal_lc=D.pending?'just for you while your plan is being built':'just for Kickstart buyers';
  D.u_no='No thanks. I\'ll answer every call and chase every price myself.';
  // No thanks: open their plan page (it shows "being built" until the plan lands). Without the private code, show a thank-you here instead.
  // The end-of-the-day moment in "Picture this", in their trade's own words (Bo 12/3: not everyone drives a truck).
  D.u_moment=({cleaning:'You lock up the last house',lawn:'You load the mower back on the trailer',junk:'You drop the last load at the dump',moving:'You hand over the keys','pressure-washing':'You coil up the hose',pool:'You close the gate on the last pool',pest:'You finish the last yard',painting:'You wash out the brushes',flooring:'You pack up your tools',decks:'You pack up your tools',handyman:'You pack up your tools'})[D.trade]||'You wrap up the last job';
  D.u_no_url=K?'/p/'+encodeURIComponent(D.slug)+'?k='+K:'#done';

  // ---- The real price (api/_deal.js, Bo 12/3: the one-time offer is really one-time).
  // once = this page right after buying: $150 now + $150 on launch day. credit = a later visit in the 14 days: $300 up front. full = $397.
  var DL=U.deal||{mode:'once'},DM=DL.mode==='once'?'once':DL.mode==='credit'?'credit':'full',until=esc(DL.until||'');
  var sid=(new URLSearchParams(location.search).get('s')||'').replace(/[^A-Za-z0-9_]/g,'');
  D.u_yes+=(sid?'&s='+sid:'')+(U.zip?'&zip='+encodeURIComponent(U.zip):'')+(/^ks-/.test(D.slug||'')?'&trade='+encodeURIComponent(D.trade||''):'');
  D.u_p=DM==='once'?'$150':DM==='credit'?'$300':'$397';
  D.u_strike=DM==='full'?'':'<s>$397</s> ';
  D.u_ottk=DM==='once'?'One-time offer':DM==='credit'?'Your Kickstart credit':'Done-for-you setup';
  D.u_otts=DM==='once'?'$11,851 of done-for-you work, '+D.u_seal_lc+'. Your $97 already comes off.':DM==='credit'?'$11,851 of done-for-you work. Your $97 comes off'+(until?' until '+until:'')+'.':'$11,851 of done-for-you work.';
  D.u_offban=DM==='once'?'ONE-TIME OFFER':DM==='credit'?'YOUR $97 CREDIT'+(until?' ENDS '+until.toUpperCase():''):'DONE-FOR-YOU SETUP';
  D.u_setupline=DM==='full'?'':'<div>Setup <s style="color:var(--muted)">$397</s></div>';
  D.u_terms1=(DM==='once'?'Your $97 already comes off. The other $150 is due on launch day, with your first $297 month, once your texting number is live. About 3 weeks from now. Not before.':DM==='credit'?'Your $97 already comes off. Your $297 a month starts on launch day, once your texting number is live. About 3 weeks from now. Not before.':'Your $297 a month starts on launch day, once your texting number is live. About 3 weeks from now. Not before.')+' We keep your card on file for that day and text you before we charge it.';
  D.u_terms2='Month to month. Cancel anytime.'+(DM==='once'?' This $150 start is only on this page. Leave it, and setup is $300 paid up front for 14 days, then the full $397.':DM==='credit'?' Your $97 counts toward setup'+(until?' until '+until:' for 14 days')+'. After that, setup is the full $397.':'');
  D.u_stickyk=DM==='once'?'One-time offer':DM==='credit'?'Kickstart credit':'Done-for-you setup';
  // One per ZIP: no ZIP on file (buyers straight from /kickstart), so the buy buttons ask for it first and checkout checks it's open.
  D.u_zipsheet=U.zip?'':'<div class="uzip" id="uzip" hidden><form><b>What ZIP code do you work in most?</b><span>We only take one '+pro+' per ZIP code. We check yours is open before you pay.</span><input id="uzipi" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" placeholder="ZIP code" required><button type="submit">Continue to checkout</button><a href="#" id="uzipx">Not now</a></form></div>';

  // ---- Dial (Bo 12/3): free score buyers see the same Failure Risk dial as their score page. Buyers straight from /kickstart have no score yet.
  // Bo 12/4: dial shows the score (higher is better), FAILING left to SAFE right. u_risk now holds the score.
  D.u_risk=X.risk==null?0:100-X.risk;D.u_level=esc(({HIGH:'HIGH RISK',RISING:'AT RISK'})[X.risk_level||'HIGH']||X.risk_level);D.u_needle=(-90+D.u_risk*1.8).toFixed(1);
  D.u_ticks='<line x1="60.0" y1="168.0" x2="48.0" y2="168.0" class="gtk M"/><line x1="56.3" y1="151.6" x2="50.4" y2="150.6" class="gtk"/><line x1="60.1" y1="135.6" x2="54.4" y2="133.7" class="gtk"/><line x1="66.4" y1="120.3" x2="61.1" y2="117.6" class="gtk"/><line x1="75.1" y1="106.3" x2="70.2" y2="102.8" class="gtk"/><line x1="89.3" y1="97.3" x2="80.8" y2="88.8" class="gtk M"/><text x="97.8" y="109.8" text-anchor="middle" class="gtl">25</text><line x1="98.3" y1="83.1" x2="94.8" y2="78.2" class="gtk"/><line x1="112.3" y1="74.4" x2="109.6" y2="69.1" class="gtk"/><line x1="127.6" y1="68.1" x2="125.7" y2="62.4" class="gtk"/><line x1="143.6" y1="64.3" x2="142.6" y2="58.4" class="gtk"/><line x1="160.0" y1="68.0" x2="160.0" y2="56.0" class="gtk M"/><text x="160.0" y="84.0" text-anchor="middle" class="gtl">50</text><line x1="176.4" y1="64.3" x2="177.4" y2="58.4" class="gtk"/><line x1="192.4" y1="68.1" x2="194.3" y2="62.4" class="gtk"/><line x1="207.7" y1="74.4" x2="210.4" y2="69.1" class="gtk"/><line x1="221.7" y1="83.1" x2="225.2" y2="78.2" class="gtk"/><line x1="230.7" y1="97.3" x2="239.2" y2="88.8" class="gtk M"/><text x="222.2" y="109.8" text-anchor="middle" class="gtl">75</text><line x1="244.9" y1="106.3" x2="249.8" y2="102.8" class="gtk"/><line x1="253.6" y1="120.3" x2="258.9" y2="117.6" class="gtk"/><line x1="259.9" y1="135.6" x2="265.6" y2="133.7" class="gtk"/><line x1="263.7" y1="151.6" x2="269.6" y2="150.6" class="gtk"/><line x1="260.0" y1="168.0" x2="272.0" y2="168.0" class="gtk M"/>';
  D.u_dialsub='Your score: <b>'+(X.score||0)+' of 100</b>. Every point you\'re missing is a customer who picked someone else.';
  D.u_dial=U.scored?'<div class="uhero2">'+UDIAL+'<p class="udialtxt">This is where '+esc(D.biz||'your business')+' stands today. Your plan starts moving the needle. The system below keeps it moving while you work.</p></div>':'';

  // ---- The money: what leaks out once their plan fills the schedule. Same formula as the NA score page.
  var R=X.repeat,rv=(U.rivals||[]).map(esc);
  var who=rv.length?(rv.length===1?rv[0]:rv.slice(0,-1).join(', ')+(rv.length>2?',':'')+' and '+rv[rv.length-1]):'';
  D.u_month=esc(U.month||'');
  D.u_where=who
    ?'And it doesn\'t just disappear. It goes to <b>'+who+'</b>.'
    :'And it doesn\'t just disappear. It goes to the next '+pro+' on their list, the one who texts back first.';
  D.u_kept=R?'a month in customers who would have stayed with you all year':'a month in '+jobs+' that went to someone else';
  D.u_sched='about '+esc(U.jobs||'')+' '+jobs+' a month';
  // Slider (Bo 12/3): they pick the schedule they're going for, and the big number and all 3 leaks move with it.
  var nm=function(v){return +String(v||'').replace(/[^\d.]/g,'')||0},nj=+U.jobs||0;
  D.u_slider=nj&&U.month?'<div class="qsl" data-jobs="'+nj+'" data-l1="'+nm(U.l1)+'" data-l2="'+nm(U.l2)+'" data-l3="'+nm(U.l3)+'" data-won="'+((+U.c1||0)+(+U.c2||0)).toFixed(2)+'" data-rep="'+(+U.c3||0)+'" data-jl="'+jobs+'">'+
    '<div class="qdtop"><span class="qdeye">What slips out the door every month</span><div class="qsm">'+esc(U.month)+'</div><div class="qdper">'+D.u_kept+'</div><div class="qdyr"><b class="qsy"></b> a year</div><div class="qdream"></div></div>'+
    '<div class="qdtiles"><div><b class="qsn">'+nj+'</b><span>'+jobs+' a month</span></div><div><b class="qsw"></b><span>customers lost a month</span></div><div><b class="qsr"></b><span>repeat '+jobs+' missed</span></div></div>'+
    '<label for="qslr">Slide it. How many '+jobs+' a month are you going for?</label>'+
    '<input type="range" id="qslr" min="2" max="'+(nj*3)+'" step="1" value="'+nj+'">'+
    '<div class="qhire" hidden></div><p class="qslnote">One person can handle about '+(nj*2)+' '+jobs+' a month. Lost customers count at their first-year value. Estimates on typical numbers, not promises.</p></div>':'';
  var li=0,leak=function(t,amt,how,fix){li++;return '<div class="uleak"><div class="uleakh"><b>'+t+'</b><em><span class="ul'+li+'">'+amt+'</span>'+'<small>/mo</small></em></div><p>'+how+'</p><div class="ufix"><b>We fix it:</b> '+fix+'</div></div>'};
  D.u_leaks=U.month?
    leak('Calls you miss on the job',esc(U.l1),'About <b>'+U.asks+'</b> people reach out a month for '+U.jobs+' '+jobs+'. You miss about 1 in 4 while you work, and most of them call the next name. A text back in seconds wins back half, and half of those book = <b>'+U.c1+' customers a month</b>. Each is worth about <b>'+esc(U.value)+'</b> in their first year.','a text goes out in seconds from your own business number, before they ever call the next name.')+
    leak('Prices that go quiet',esc(U.l2),'About <b>'+U.quiet+'</b> people a month get your price and go quiet. Nobody follows up, so they book whoever does. A follow-up on every price wins back 1 in 10 = <b>'+U.c2+' customers a month</b> at '+esc(U.value)+'.','every price you send gets followed up on days 2, 7 and 14, without you lifting a finger.')+
    leak('No repeat customer system',esc(U.l3),'About '+U.jobs+' '+jobs+' a month and half say yes to texts = a list of about <b>'+U.list+'</b> in year one. 2 texts a month, 3% book = <b>'+U.c3+' extra '+jobs+' a month</b> at '+esc(U.ticket)+'.',R?'every '+job+' gets a rebook text before you\'ve left the driveway, so one '+job+' turns into a regular.':'every happy customer gets asked who else needs a '+pro+', and gets a check-back text when it\'s time again.')
    :'';
  D.u_visit=U.visit_words?'<p class="unote">'+esc(U.visit_words)+'</p>':'';

  // ---- What we found when we studied them (free score buyers only).
  var miss=U.missing||[];
  D.u_found=miss.length?'<section class="card" style="display:grid;gap:10px"><h2>What we found when we studied you</h2>'+
    miss.map(function(m){return '<div class="umiss"><span>✕</span>'+esc(m)+'</div>'}).join('')+
    '<p style="margin:0">Every one of these is a door a customer walks out of. We close all of them.</p></section>':'';

  // ---- One per ZIP (done-for-you only). First come, first served.
  D.u_zip=U.zip
    ?'<p class="warn"><b>Your ZIP, '+esc(U.zip)+'.</b> We only take one '+pro+' there for this service. First come, first served. Once it\'s taken, the next '+pro+' goes on the waiting list.</p>'
    :'<p class="warn"><b>We only take one '+pro+' in each ZIP code for this service.</b> First come, first served. We check your ZIP the moment you say yes. Once it\'s taken, the next '+pro+' goes on the waiting list.</p>';
  var be=+U.break_even||0;
  D.u_cover=be?'<p class="ucover">'+(be===1?'<b>One '+job+' a month covers it.</b>':'<b>'+be+' '+jobs+' a month cover it.</b>')+' Everything after that is yours.</p>':'';

  // ---- What we build. Rows add up to the same $11,851 shown everywhere else.
  var V=[
    ['Your own website, built for your business','Not a template you have to figure out. We set up your web address, host it and keep it running. Your colors, your photos. Yours looks like the established company in '+D.u_town+', not a side hustle.','$3,000'],
    ['Instant price on your site','Neighbors see your price in seconds instead of waiting on a callback. The '+pro+' who answers first usually gets the '+job+'.','$600'],
    ['Online booking, day and night','They book at 10 PM, straight onto your calendar, while every other '+pro+' is asleep.','$600'],
    ['Your business texting number','A local number just for your business. Your personal phone stays personal.','$300'],
    ['Missed-call text back in seconds','You\'re '+esc(W.busy||'on a job')+'. They get a text back before they ever call the next name on the list.','$600'],
    ['Every price followed up on days 2, 7 and 14','Most people take a few days to decide. You stay in front of them until they say yes.','$1,200'],
    [R?'Rebook text after every '+job:'Referral text after every '+job,R?'The next '+job+' gets booked before you\'ve left the driveway.':'Every happy customer gets asked who else needs a '+pro+'.','$600'],
    ['A money report every month','Which calls, prices and bookings came from what we set up. You see exactly what it\'s making you.','$300'],
    ['Also included','Day-before reminders, rating requests after every '+job+', 3 Marketplace listings written for you, your first batch of door hangers and cards, and a tap-to-review card for every truck, all on us.','$1,750'],
    ['Everything in your Kickstart plan','It stays yours. We take the busy work off your plate.','$2,901'],
    ['Your website, number and customer list stay yours','Once setup is paid, if you ever leave, they go with you. No hostage games.','yours']
  ];
  D.u_value=V.map(function(r){return '<div class="vr"><span>'+r[0]+'<small>'+r[1]+'</small></span><em>'+r[2]+'</em></div>'}).join('')+
    '<div class="vr utot"><span>Total value</span><em>$11,851</em></div>';
},
body:'<style>'+
'.uwrap,body{--grad:linear-gradient(135deg,#173663 0%,#2f4a86 40%,#8a3a7a 72%,#c83266 100%);--rose:#C83266}'+
'.ustat{background:#e7f5ee;color:#1f5a3f;border-radius:14px;padding:12px 14px;font-size:15px}.ustat a{color:#1f8a5b;font-weight:800}'+
'.ubig{background:#fff;border:2px solid #C83266;border-radius:18px;padding:16px;text-align:center;display:grid;gap:6px}.ubig .n{font:800 46px "Plus Jakarta Sans",sans-serif;color:#C83266;line-height:1}.ubig small{color:#756b78;font-size:14px}'+
'.uleak{background:#fbf4f7;border-radius:14px;padding:14px;display:grid;gap:8px}.uleak p{margin:0;font-size:15px}'+
'.uleakh{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.uleakh b{font:800 17px "Plus Jakarta Sans",sans-serif;color:var(--navy)}.uleakh em{font:800 24px "Plus Jakarta Sans",sans-serif;font-style:normal;color:#C83266;white-space:nowrap}.uleakh small{font-size:13px;color:#756b78}'+
'.ufix{background:#e7f5ee;color:#1f5a3f;border-radius:10px;padding:9px 11px;font-size:14px}'+
'.unote{margin:0;font-size:13px;color:#756b78}'+
'.umiss{display:flex;gap:10px;align-items:center;background:#fbf4f7;border-radius:12px;padding:10px 12px;font-weight:700;font-size:15px}.umiss span{color:#C83266;font-weight:800}'+
'.ugot{display:grid;gap:0}.ugot .vr{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #efe3e9;padding:10px 0}.ugot .vr small{display:block;color:#756b78;font-size:13px}.ugot .vr em{font-style:normal;font-weight:800;color:#C83266;white-space:nowrap}'+
'.ugot .utot{border-top:2px solid #C83266;font-weight:800;font-size:18px}.ugot .utot em{font-size:22px}'+
'.ucover{margin:0;text-align:center;font-size:17px}'+
'.uoffer{border:2px solid #C83266;border-radius:20px;padding:18px;display:grid;gap:10px;text-align:center;background:#fff}'+
'.uoffer .eyebrow{justify-self:center}.uoffer .big{font:800 60px "Plus Jakarta Sans",sans-serif;color:#C83266;line-height:1}'+
'.ubtn{display:block;background:#C83266;color:#fff;text-decoration:none;font:800 17px "Plus Jakarta Sans",sans-serif;padding:16px 20px;border-radius:14px;box-shadow:0 8px 20px rgba(200,50,102,.28)}'+
'.uno{display:block;text-align:center;color:#756b78;font-size:15px;margin-top:6px}'+
'.qgauge{background:radial-gradient(120% 90% at 50% 100%,rgba(255,255,255,.16),rgba(255,255,255,.05) 60%);border:1px solid rgba(255,255,255,.22);border-radius:22px;padding:22px 16px 18px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 10px 30px rgba(10,20,60,.18)}'+
'.qgauge svg{width:100%;max-width:360px;height:auto;display:block;margin:0 auto;overflow:visible}'+
'.qgauge .gtk{stroke:rgba(255,255,255,.35);stroke-width:1.5;stroke-linecap:round}.qgauge .gtk.M{stroke:rgba(255,255,255,.75);stroke-width:2.5}'+
'.qgauge .gtl{font:700 11px "Plus Jakarta Sans",sans-serif;fill:rgba(255,255,255,.6)}.qgauge .gend{font:800 10.5px "Plus Jakarta Sans",sans-serif;letter-spacing:.12em;fill:rgba(255,255,255,.7)}'+
'.qgauge .gnum{font-family:"Plus Jakarta Sans",sans-serif;fill:#fff}.qgauge .gn{font-size:54px;font-weight:800;letter-spacing:-.03em}.qgauge .gof{font-size:18px;font-weight:700;fill:rgba(255,255,255,.6)}'+
'.qgauge .gnd{filter:drop-shadow(0 2px 6px rgba(0,0,0,.25))}.qgauge .lvl.on{animation:qpop .45s ease-out,qpulse 2.4s ease-in-out .5s infinite}'+
'@keyframes qpulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.35)}50%{box-shadow:0 0 0 7px rgba(255,255,255,0)}}'+
'.qgauge .lbl{font:800 18px "Plus Jakarta Sans",sans-serif}'+
'.qgauge .lvl{display:inline-block;background:#fff;color:var(--rose);font:800 15px "Plus Jakarta Sans",sans-serif;padding:6px 14px;border-radius:999px;margin-top:6px}'+
'.qgauge .sub{font-size:14px;color:#e9e4f2;margin-top:10px}'+
'@keyframes qpop{0%{transform:scale(.85);opacity:0}70%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}'+
'.qsl{margin-top:18px;background:var(--grad);color:#fff;border-radius:22px;padding:22px 18px;display:grid;gap:16px;box-shadow:0 18px 40px rgba(40,50,110,.25)}'+
'.qdtop{text-align:center}.qdeye{font:800 12px "Plus Jakarta Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.85}'+
'.qsl .qsm{font:800 clamp(52px,15vw,84px) "Plus Jakarta Sans",sans-serif;line-height:1;margin-top:6px;color:#fff;font-variant-numeric:tabular-nums}.qdper{font-size:16px;opacity:.9}.qdyr{margin-top:6px;font-size:16px}.qdyr b{font:800 22px "Plus Jakarta Sans",sans-serif}'+
'.qdream{margin-top:12px;font:700 17px/1.35 "Plus Jakarta Sans",sans-serif;background:rgba(255,255,255,.16);border-radius:12px;padding:10px 12px;animation:qpop .35s ease-out}'+
'.qdtiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center}.qdtiles div{background:rgba(255,255,255,.14);border-radius:14px;padding:10px 6px}.qdtiles b{display:block;font:800 clamp(18px,5vw,24px) "Plus Jakarta Sans",sans-serif}.qdtiles span{font-size:12px;opacity:.85}'+
'.qsl label{font:800 17px "Plus Jakarta Sans",sans-serif;color:#fff;text-align:center}.qsl input{width:100%;accent-color:#fff;height:34px}'+
'.qhire{background:#fff;color:#C83266;border-radius:14px;padding:12px 14px;font-weight:800;text-align:center;animation:qpop .35s ease-out}.qhire small{display:block;font-weight:600;opacity:.9;margin-top:2px}.qslnote{margin:0;font-size:13px;color:#fff;opacity:.8;text-align:center}'+
'.uott{background:#fff;color:#C83266;border-radius:18px;padding:14px 12px;text-align:center;display:grid;gap:4px;box-shadow:0 10px 26px rgba(10,20,60,.25);animation:qpop .45s ease-out}'+
'.uottk{font:800 clamp(26px,8vw,38px) "Plus Jakarta Sans",sans-serif;letter-spacing:.04em;text-transform:uppercase;line-height:1}'+
'.uottp{font:800 clamp(34px,11vw,52px) "Plus Jakarta Sans",sans-serif;color:#173663;line-height:1.05}.uottp s{color:#9a8f9d;font-size:.55em;font-weight:700;margin-right:6px}.uottp small{font-size:.4em;color:#756b78}'+
'.uotts{font-size:14px;color:#2b2530}'+
'.uoffban{background:#C83266;color:#fff;font:800 clamp(26px,8vw,36px) "Plus Jakarta Sans",sans-serif;letter-spacing:.04em;margin:-18px -18px 4px;padding:14px 10px;border-radius:18px 18px 0 0}'+
'.ustep{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ustep div{border-radius:12px;padding:8px 10px;font:800 14px "Plus Jakarta Sans",sans-serif;text-align:center}.ustep small{display:block;font-weight:600;font-size:12px}.ustep .on{background:#e7f5ee;color:#1f5a3f}.ustep .now{background:#C83266;color:#fff;animation:qpulse 2.4s ease-in-out infinite}'+
'.uottz{font-size:13px;font-weight:800;color:#C83266}'+
'.urr{margin:0;text-align:center;font-size:13px;color:#756b78}'+
'.urecap{font-size:14px;font-weight:700;color:#173663;background:#fbf4f7;border-radius:12px;padding:10px 12px}'+
'.ubig2{font-size:19px;padding:18px 20px}'+
'#app{padding-bottom:84px}.usticky{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border-top:2px solid #C83266;padding:10px 16px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(40,50,110,.18)}.usticky[hidden]{display:none}.usticky b{display:block;color:#C83266;font:800 15px "Plus Jakarta Sans",sans-serif;text-transform:uppercase}.usticky span{font-weight:800;color:#173663}.usticky s{color:#9a8f9d;margin-right:4px}.usticky a{background:#C83266;color:#fff;text-decoration:none;font:800 16px "Plus Jakarta Sans",sans-serif;padding:12px 16px;border-radius:12px;white-space:nowrap}'+
'.ustack{margin:0;padding:0;list-style:none;display:grid;gap:6px}.ustack li{background:rgba(255,255,255,.14);border-radius:12px;padding:9px 12px;font-size:15px;display:flex;justify-content:space-between;gap:10px;align-items:baseline}.ustack li span:before{content:"✓ ";font-weight:800;color:#5fe0a6}.ustack em{font-style:normal;font-weight:800;white-space:nowrap}.ustack .usub{display:block;font-size:13px;color:#d9f5e8;margin-top:4px;font-weight:600}.ustack .ustot{background:#fff;color:#173663;font-weight:800;font-size:16px}.ustack .ustot span:before{content:""}.ustack .ustot s{color:#9a8f9d;font-weight:700;margin-right:4px}.ustack .ustot em{color:#C83266}'+
'.uhint{margin:0;text-align:center;font-size:14px;opacity:.85}'+
'.uloop{display:grid;gap:8px;margin:0;padding:0;list-style:none}.uloop li{background:#fbf4f7;border-radius:12px;padding:10px 12px;font-size:15px}'+
'.uhero2{--rose:#C83266;background:var(--grad,linear-gradient(135deg,#173663 0%,#2f4a86 40%,#8a3a7a 72%,#c83266 100%));color:#fff;border-radius:22px;padding:18px;display:grid;gap:12px}.udialtxt{margin:0;text-align:center;font-size:15px;color:#e9e4f2}.qsl{margin-top:0}'+
'.ume{display:flex;gap:12px;align-items:center;text-align:left;font-size:14px;color:#756b78}.ume img{width:56px;height:56px;border-radius:50%;object-fit:cover;flex:none}.ume b{color:#2b2530}'+
'.uproof{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.14);border-radius:14px;padding:10px 12px;font-size:14px;color:#fff;line-height:1.4}.uproof img{width:44px;height:44px;border-radius:50%;object-fit:cover;object-position:top;flex:none;border:2px solid rgba(255,255,255,.6)}'+
'.uzip{position:fixed;inset:0;z-index:60;background:rgba(23,54,99,.55);display:grid;place-items:end center;padding:16px}.uzip[hidden]{display:none}.uzip form{background:#fff;border-radius:20px;padding:20px;display:grid;gap:10px;width:100%;max-width:440px;color:#2b2530}.uzip b{font:800 19px "Plus Jakarta Sans",sans-serif;color:#173663}.uzip span{font-size:14px;color:#756b78}.uzip input{font:700 22px Manrope,sans-serif;letter-spacing:.12em;text-align:center;border:2px solid #efe3e9;border-radius:12px;padding:12px}.uzip button{cursor:pointer;font:800 17px "Plus Jakarta Sans",sans-serif;background:#C83266;color:#fff;border:0;border-radius:14px;padding:15px}.uzip a{cursor:pointer;text-align:center;color:#756b78;font-size:14px}'+
'.usec{margin:8px 0 0;text-align:center;font-size:13px;line-height:1.4;opacity:.75}'+'</style>'+
'<header id="top"><img src="/media/pm-mark.png" alt="Phyllena Management"><div class="who"><b>Phyllena Management</b><span>Order confirmed</span></div></header>'+
'<div class="ustep"><div class="on">✓ Step 1<small>Kickstart plan</small></div><div class="now">Step 2<small>Done-for-you system</small></div></div>'+
'{{u_status}}'+
'<section class="hero"><div class="uott"><span class="uottk">{{u_ottk}}</span><div class="uottp">{{u_strike}}{{u_p}} <small>today</small></div><span class="uotts">{{u_otts}}</span><span class="uottz">Only one {{u_pro}} per ZIP code gets it. First come, first served.</span></div>'+
'<h1>{{u_first}}, you\'re in. Now here\'s what we didn\'t show you.</h1>'+
'<p class="promise">Your plan is the surface.</p>'+
'<p>It\'s what one person can do by hand, a little at a time, between {{u_jobs}}. The done-for-you system goes way past it. We build you things your plan can\'t:</p>'+
'<ul class="ustack">'+
'<li><span><b>A custom website with our booking system built right in</b>, hosted and run by us. Customers pick a time and book themselves. We handle the domain, setup and updates. You never touch the tech.<small class="usub">Your domain is yours. If you ever leave, it goes with you.</small></span><em>$4,200</em></li>'+
'<li><span><b>Your own business texting number</b></span><em>$300</em></li>'+
'<li><span><b>Missed-call text back</b> and <b>price follow-ups</b> that run by themselves</span><em>$1,800</em></li>'+
'<li><span><b>{{u_rebook_cap}}, reminders and rating requests</b> after every {{u_job}}</span><em>$1,500</em></li>'+
'<li><span><b>Door hangers, cards and a tap-to-review card for every truck</b>, first batch on us</span><em>$400</em></li>'+
'<li><span><b>A money report every month</b> showing what it made you</span><em>$300</em></li>'+
'<li><span><b>3 Marketplace listings</b> written for you</span><em>$450</em></li>'+
'<li><span><b>Everything in your Kickstart plan</b>, still yours</span><em>$2,901</em></li>'+
'<li class="ustot"><span>Total value</span><em><s>$11,851</s> {{u_p}} today</em></li></ul>'+
'<p>Then we wire it all together into one system that runs while you\'re {{u_busy}}.</p>'+
'<p><b>That\'s the difference between a {{u_pro}} with a phone and a real business that grows without you working more hours.</b> Customers find you, book you and come back on their own, so you can hire help, add a crew and keep growing.</p>'+
'<div class="uproof"><img src="/media/phyllena-face.jpg" alt="Phyllena Parker"><span><b>Phyllena Parker, MBA.</b> Over a million dollars in sales online. Now I build this system for local pros like you.</span></div>'+
'<a class="ubtn" href="{{u_yes}}">Yes, build my system. {{u_p}} today</a>'+'<p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p>'+
'<p class="uhint">Nothing else is charged until your texting is live. Backed by our 60-day promise.</p></section>'+
'{{u_dial}}'+
'<section class="card" style="display:grid;gap:14px">'+
'<h2 style="margin:0">One system, not a pile of tools</h2>'+
'<p style="margin:0">Every piece hands off to the next, so nobody slips through the cracks:</p>'+
'<ul class="uloop">'+
'<li><b>They find you</b> on your own website, a door hanger or a neighbor\'s referral.</li>'+
'<li><b>They call and you miss it?</b> They get a text back in seconds.</li>'+
'<li><b>They ask for a price?</b> It goes out by text and follows up on days 2, 7 and 14.</li>'+
'<li><b>They book</b> on your site, even at 10 PM, straight onto your calendar.</li>'+
'<li><b>The day before,</b> they get a reminder. You never show up to a locked door.</li>'+
'<li><b>After the {{u_job}},</b> they\'re asked for a rating and {{u_next}}.</li>'+
'<li><b>Their rating</b> brings the next neighbor, and the loop starts again.</li></ul>'+
'<p style="margin:0;font:800 19px \'Plus Jakarta Sans\',sans-serif;color:var(--navy)">You do the work. The system books the next one.</p>'+
'<p style="font:800 18px \'Plus Jakarta Sans\',sans-serif;color:var(--navy);margin:0">Don\'t believe me? Let me show you.</p>'+
'<video src="/media/how-it-works.mp4" poster="/media/how-it-works-poster.jpg" controls playsinline preload="metadata" style="width:100%;border-radius:14px;background:#000;display:block"></video>'+
'<p class="tip" style="text-align:center;margin:0">Watch how it works (1 minute)</p>'+
'<a class="ubtn" href="{{u_yes}}">Yes, do it for me. {{u_p}} today</a>'+'<p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p>'+'<p class="urr">Nothing else is charged until your texting is live. Backed by our 60-day promise.</p>'+'</section>'+
'<section class="card" style="display:grid;gap:14px">'+
'<h2 style="margin:0">What running without it costs you</h2>'+
'{{u_slider}}'+
'<p style="margin:0;font-size:17px">{{u_where}}</p>'+
'<h2 style="margin:4px 0 0">Where it leaks out</h2><p class="unote">Worked out at {{u_sched}}. Move the slider and these move with it.</p>'+
'{{u_leaks}}'+
'{{u_visit}}'+
'<p style="margin:0"><b>Hiring someone part-time to answer your phone and chase prices: $1,200+ a month.</b> Our system never takes a day off, never forgets a follow-up and costs $297.</p>'+
'<p class="unote">Estimates on typical numbers, not promises. Your real numbers will be different.</p>'+
'<a class="ubtn" href="{{u_yes}}">Stop the leaks. {{u_p}} today</a>'+'<p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p>'+'<p class="urr">Nothing else is charged until your texting is live. Backed by our 60-day promise.</p>'+'</section>'+
'<section class="card" style="display:grid;gap:12px"><h2>Picture this</h2>'+
'<p style="margin:0">{{u_moment}}, and the next one is already booked. The call you missed an hour ago got a text back and booked for Thursday. The price you sent last week got followed up and said yes. Your evenings are yours again.</p>'+
'</section>'+
'{{u_found}}'+
'<section class="card" style="display:grid;gap:12px"><h2>What we build for you to beat the competition</h2><p style="margin:0">Every piece has one job: when a neighbor needs a {{u_pro}}, they find you, trust you and book you before anyone else gets a chance.</p><div class="ugot">{{u_value}}</div></section>'+
'<section class="card" style="display:grid;gap:14px">'+
'{{u_cover}}'+
'{{u_zip}}'+
'<div class="uoffer" id="ubuy"><div class="uoffban">{{u_offban}}</div>'+
'<div class="urecap">Your website + business texting number + missed-call text back + price follow-ups + online booking + reminders + {{u_rebook}} + rating requests + monthly money report</div>'+
'<div style="font-weight:700">Total value <s style="color:var(--muted)">$11,851</s></div>{{u_setupline}}<div class="big">{{u_p}} today</div>'+
'<div>{{u_terms1}}</div>'+
'<div style="color:var(--muted);font-size:14px">To turn on texting, the phone carriers need your legal business name and EIN. No EIN? You can register under your own name as the owner. Have it ready on day 1 and we handle the rest.</div>'+
'<div style="color:var(--muted);font-size:14px">{{u_terms2}}</div>'+
'<div class="guar" style="padding:14px 16px;border-radius:14px;border:2px dashed #1f8a5b;text-align:center"><b style="font-size:18px">Our 60-day promise</b><p style="margin:6px 0 0">If your monthly report doesn\'t show at least one booked job from what we set up in your first 60 days of texting being live, your next month is free.</p></div>'+
'<a class="ubtn ubig2" href="{{u_yes}}">Yes! Build my system. Pay {{u_p}} today</a><p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p></div>'+
'<div class="ume"><img src="/media/phyllena-face.jpg" alt="Phyllena Parker"><div><b>Phyllena Parker, MBA</b><br>I\'ve done over a million dollars in sales online. Questions before you say yes? Text me at (704) 741-3167.</div></div>'+
'<a class="uno" href="{{u_no_url}}">{{u_no}}</a>'+
'<p class="tip" style="text-align:center;margin:0">Either way, your Kickstart plan is yours to keep.</p></section>'+
'{{u_zipsheet}}'+
'<div class="usticky" id="usticky" hidden><div><b>{{u_stickyk}}</b><span>{{u_strike}}{{u_p}} today</span></div><a href="{{u_yes}}">Yes, build it</a></div>',
init:function(o){
  var gz=document.getElementById('qgz');
  if(gz){var risk=+gz.dataset.risk||0,nd=gz.querySelector('.gnd'),ars=gz.querySelectorAll('.gar'),gn=gz.querySelector('.gn'),lv=gz.querySelector('.lvl'),
    setG=function(v,n){v=Math.min(v,101);nd.setAttribute('transform','rotate('+(-90+v*1.8).toFixed(2)+' 160 168)');var a=Math.max(0,Math.min(100,n))+' 100';for(var i=0;i<ars.length;i++)ars[i].setAttribute('stroke-dasharray',a);gn.textContent=Math.round(Math.max(0,n))};
    var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!still&&window.requestAnimationFrame){setG(0,0);if(lv)lv.style.opacity=0;var t0=0,UP=1100,HOLD=300,DN=1500,
      // Bo 12/4: needle sweeps all the way to 100 first, holds, then drops back to their real score.
      out=function(t){return 1-Math.pow(1-t,3)},io=function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},
      step=function(ts){if(!t0)t0=ts;var e=ts-t0,v;
        if(e<UP)v=100*out(e/UP);else if(e<UP+HOLD)v=100;else{var t=Math.min(1,(e-UP-HOLD)/DN);v=100-(100-risk)*io(t)}
        setG(v,v);if(e<UP+HOLD+DN)requestAnimationFrame(step);else{setG(risk,risk);if(lv){lv.style.opacity='';lv.classList.add('on')}}};
      setTimeout(function(){requestAnimationFrame(step)},350);}
    else if(lv)lv.classList.add('on');}
  var sl=document.querySelector('.qsl');
  if(sl){var r=sl.querySelector('input'),J=+sl.dataset.jobs,L1=+sl.dataset.l1,L2=+sl.dataset.l2,L3=+sl.dataset.l3,WON=+sl.dataset.won,REP=+sl.dataset.rep,h=sl.querySelector('.qhire'),last=0,first=true,
    m=function(n){return '$'+Math.round(n).toLocaleString('en-US')},set=function(c,v){var e=document.querySelector(c);if(e)e.textContent=v};
    var ucalc=function(){var n=+r.value,k=n/J,mo=(L1+L2+L3)*k;
      if(!first){set('.qsl .qsm',m(mo));set('.ul1',m(L1*k));set('.ul2',m(L2*k));set('.ul3',m(L3*k));}
      first=false;set('.qsy',m(mo*12));set('.qsn',n);set('.qsw',(WON*k).toFixed(1));set('.qsr',(REP*k).toFixed(1));
      var DR=[[1500,'That\'s a truck payment walking out the door, every month.'],[3000,'That\'s the money that lets you quit the side job.'],[5000,'That\'s a full-time income going to someone else.'],[8334,'That\'s a six-figure year handed to your competition.'],[1e12,'That\'s a whole crew\'s worth of work going to the next name.']],dr='';
      for(var i=0;i<DR.length;i++){if(mo<DR[i][0]){dr=DR[i][1];break;}}
      var de=sl.querySelector('.qdream');if(de.textContent!==dr){de.textContent=dr;de.style.animation='none';void de.offsetWidth;de.style.animation='';}
      var lvl=n>J*4?2:n>J*2?1:0;
      if(lvl!==last){last=lvl;h.hidden=!lvl;if(lvl){h.innerHTML=(lvl===2?'Time to hire your second helper.':'Time to hire your first helper.')+'<small>More '+sl.dataset.jl+' means more calls you can\'t answer. That\'s exactly when the system pays for itself.</small>';h.style.animation='none';void h.offsetWidth;h.style.animation='';}}
    };
    r.addEventListener('input',ucalc);ucalc();}
  var us=document.getElementById('usticky'),uh=document.querySelector('section.hero'),ub=document.getElementById('ubuy');
  if(us&&uh&&ub&&window.IntersectionObserver){var past=false,at=false,up=function(){us.hidden=!(past&&!at)};
    new IntersectionObserver(function(e){past=!e[0].isIntersecting;up()}).observe(uh);
    new IntersectionObserver(function(e){at=e[0].isIntersecting;up()}).observe(ub);}
  // ZIP first for buyers we have no ZIP for: any buy button opens the ZIP box, then checkout checks the spot is open.
  var zs=document.getElementById('uzip');
  if(zs){var zi=document.getElementById('uzipi'),zgo='';
    [].forEach.call(document.querySelectorAll('a[href*="o=setup"]'),function(a){a.addEventListener('click',function(e){e.preventDefault();zgo=a.getAttribute('href');zs.hidden=false;setTimeout(function(){zi.focus()},50);});});
    zs.querySelector('form').addEventListener('submit',function(e){e.preventDefault();var z=(zi.value||'').replace(/\D/g,'');if(z.length!==5){zi.focus();return;}location.href=zgo+'&zip='+z;});
    document.getElementById('uzipx').addEventListener('click',function(e){e.preventDefault();zs.hidden=true;});}
  var PRO=(o&&o.B&&o.B.u_pro)||'pro';
  var a=document.querySelector('.uno');if(!a||a.getAttribute('href')!=='#done')return;
  a.addEventListener('click',function(e){e.preventDefault();
    var m=document.querySelector('header#top');var box=document.createElement('section');box.className='card';
    box.innerHTML='<h2>You\'re all set. We\'re doing real work on your business right now.</h2><p>We\'re studying your town, your competitors and your prices. We\'re finding the neighbor groups where people ask for a '+PRO+' every week, and the realtors and property managers who need one. Nothing off the shelf. Your plan lands by text and email within 1 business day.</p><p>Add hello@phyllenamanagement.com to your email contacts so it doesn\'t land in junk.</p>';
    var n=m.nextSibling;while(n){var x=n.nextSibling;n.parentNode.removeChild(n);n=x;}
    m.parentNode.appendChild(box);window.scrollTo(0,0);});
}};
