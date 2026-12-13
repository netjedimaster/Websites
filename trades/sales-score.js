// Free score page, sales version (Bo 12/3). One page for every trade.
// The server (api/_score.js) sends D.sx: failure risk, the locked fix rows (trigger + payoff + unlock day, never the fix itself),
// the full-time income math and the competitor teaser. This file only lays it out.
window.TRADE={v2:true,title:"{{first}}'s Neighborhood Score",defaults:{"checkout_url":"/api/checkout?b={{slug}}"},
prepare:function(D){
  var X=D.sx||{},W=X.words||{},F=X.full||{},esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var town=esc(D.town||'your town'),biz=esc(D.score_biz||D.biz||'your business'),pro=esc(W.pro||'pro'),pros=/man$/.test(W.pro||'')?pro.replace(/man$/,'men'):pro+'s',cust=esc(W.cust||'neighbors');
  var L='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
  var C=X.competitors||[],fx=X.fixes||[];
  D.q_zipline='';
  var SAMPLES={cleaning:1,junk:1,decks:1,lawn:1,'pressure-washing':1,handyman:1,moving:1,flooring:1,painting:1,pest:1,pool:1};
  D.q_sample='/p/sample-'+(SAMPLES[D.trade]?D.trade:'other')+(D.slug?'?from='+encodeURIComponent(D.slug):'');  // Bo 12/8: sample shows a way back to this score
  // Bo 12/4: the dial shows their score (higher is better), red FAILING on the left to green SAFE on the right. q_risk now holds the score.
  D.q_risk=X.risk==null?20:100-X.risk;D.q_level=({HIGH:'HIGH RISK',RISING:'AT RISK'})[X.risk_level||'HIGH']||X.risk_level;D.q_needle=(-90+D.q_risk*1.8).toFixed(1);D.q_ticks='<line x1="60.0" y1="168.0" x2="48.0" y2="168.0" class="gtk M"/><line x1="56.3" y1="151.6" x2="50.4" y2="150.6" class="gtk"/><line x1="60.1" y1="135.6" x2="54.4" y2="133.7" class="gtk"/><line x1="66.4" y1="120.3" x2="61.1" y2="117.6" class="gtk"/><line x1="75.1" y1="106.3" x2="70.2" y2="102.8" class="gtk"/><line x1="89.3" y1="97.3" x2="80.8" y2="88.8" class="gtk M"/><text x="97.8" y="109.8" text-anchor="middle" class="gtl">25</text><line x1="98.3" y1="83.1" x2="94.8" y2="78.2" class="gtk"/><line x1="112.3" y1="74.4" x2="109.6" y2="69.1" class="gtk"/><line x1="127.6" y1="68.1" x2="125.7" y2="62.4" class="gtk"/><line x1="143.6" y1="64.3" x2="142.6" y2="58.4" class="gtk"/><line x1="160.0" y1="68.0" x2="160.0" y2="56.0" class="gtk M"/><text x="160.0" y="84.0" text-anchor="middle" class="gtl">50</text><line x1="176.4" y1="64.3" x2="177.4" y2="58.4" class="gtk"/><line x1="192.4" y1="68.1" x2="194.3" y2="62.4" class="gtk"/><line x1="207.7" y1="74.4" x2="210.4" y2="69.1" class="gtk"/><line x1="221.7" y1="83.1" x2="225.2" y2="78.2" class="gtk"/><line x1="230.7" y1="97.3" x2="239.2" y2="88.8" class="gtk M"/><text x="222.2" y="109.8" text-anchor="middle" class="gtl">75</text><line x1="244.9" y1="106.3" x2="249.8" y2="102.8" class="gtk"/><line x1="253.6" y1="120.3" x2="258.9" y2="117.6" class="gtk"/><line x1="259.9" y1="135.6" x2="265.6" y2="133.7" class="gtk"/><line x1="263.7" y1="151.6" x2="269.6" y2="150.6" class="gtk"/><line x1="260.0" y1="168.0" x2="272.0" y2="168.0" class="gtk M"/>';
  var crit=fx.filter(function(f){return f[0]==='c'}).length;
  D.q_gsub='We found '+fx.length+' problems, and '+crit+' of them are critical.';
  D.q_head=(X.score<=30?esc(D.first)+', right now '+town+' can\'t find '+biz+'.':esc(D.first)+', '+town+' is picking other '+pros+' over '+biz+'.');
  var names=C.map(function(c){return esc(c.name)});
  var nm=names.length>2?names.slice(0,-1).join(', ')+' or '+names[names.length-1]:names.join(' or ');
  D.q_lead=nm?'When '+town+' '+cust+' need a '+pro+' today, they call '+nm+'. Not you. Every week this stays the same, they keep the '+esc(W.jobs||'jobs')+' you should be doing.':'When '+town+' '+cust+' need a '+pro+' today, they call someone else. Every week this stays the same, they keep the '+esc(W.jobs||'jobs')+' you should be doing.';
  var who=names[0]||'the '+pro+' down the street';
  D.q_bleed='<div class="qbig">'+F.month+' a month</div><small>is a full schedule: '+(F.long?F.count+' '+esc(F.long)+'. ':esc(F.how)+' ')+'That\'s <b>'+F.year+' a year</b> in your pocket. Right now that money is going to '+who+'.</small>';
  D.q_rivals=C.map(function(c){return '<div class="qrv"><h3>'+esc(c.name)+'</h3>'+(c.where?'<div class="qwhere">'+esc(c.where)+'</div>':'')+(c.why?'<div class="qtag them">Why they get the call: '+esc(c.why)+'</div>':'')+'<div class="qtag you">'+(c.you?'You: '+esc(c.you):biz+': nowhere to be found')+'</div><div class="qlock">'+L+'<span>Their weak spot and how you take their customers</span></div></div>'}).join('');
  var yn=function(v){return '<td class="'+(v?'y':'n')+'">'+(v===true?'Yes':v||'No')+'</td>'};
  D.q_vs=C.length?'<div class="qvs"><table><thead><tr><th>When a neighbor looks</th><th>Shows up</th><th>Rated and reviewed</th></tr></thead><tbody>'+C.map(function(c){return '<tr><td>'+esc(c.name)+'</td>'+yn(true)+yn(esc(c.fact||'Listed'))+'</tr>'}).join('')+'<tr class="me"><td><b>'+biz+' (you)</b></td>'+yn(!!X.found_up)+yn(X.found_rated?'Yes':'')+'</tr></tbody></table></div>':'';
  D.q_lk1=L+'<span>Also locked: the '+town+' groups where neighbors ask for a '+pro+' every week, the agents and property managers who need one, and your prices for '+town+'.</span>';
  var P={c:'CRITICAL',h:'HIGH',m:'MEDIUM'},cnt=function(k){return fx.filter(function(f){return f[0]===k}).length};
  D.q_tally='<div><b style="color:var(--rose)">'+cnt('c')+'</b>critical</div><div><b style="color:var(--plum)">'+cnt('h')+'</b>high</div><div><b style="color:var(--muted)">'+cnt('m')+'</b>medium</div><div><b style="color:var(--good)">'+(X.good||[]).length+'</b>good</div>';
  D.q_fixes=fx.map(function(f){return '<li class="qfx"><span class="qpri '+f[0]+'">'+P[f[0]]+'</span><div class="qtl"><b>'+esc(f[1])+'</b><span class="qblur" aria-label="Locked"><i></i><i></i></span></div><span class="qwin">'+esc(f[2])+'</span><div class="qlock">'+L+'<span>'+(f[3]==='Done'?'Done for you in our full service':'Unlocks the second you pay')+'</span></div></li>'}).join('')+(X.good||[]).map(function(g){return '<li class="qfx"><span class="qpri g">GOOD</span><b>'+esc(g)+'</b><span>You already have this one. Keep it.</span></li>'}).join('');
  var money=[];
  if(F.long&&F.count!==F.jobs)money.push([F.count,esc(F.count_label),esc(F.long.charAt(0).toUpperCase()+F.long.slice(1))+'. '+esc(F.how)]);
  money.push([F.jobs,esc(W.jobs||'jobs')+' a month',(F.long?'':esc(F.how)+' ')+'Each one keeps about '+F.kept+' after supplies and gas.']);
  money.push([F.month,'a month, full time',F.year+' a year. Win your first '+esc(W.job||'job')+' and the $97 plan has paid for itself.']);
  D.q_money='<div class="qmoney">'+money.map(function(m,i){return '<div class="'+(i===money.length-1?'qlk t':'qlk')+'"><div class="qbig">'+m[0]+'</div><b>'+m[1]+'</b><p>'+m[2]+'</p></div>'}).join('')+'</div>';
  // Slider: how many customers (or jobs a month) they could have. Past one person's full schedule, it's time to hire.
  var kept=+String(F.kept||'').replace(/[^\d]/g,'')||0,cap=+F.count||0,per=cap?(+F.jobs||cap)/cap:1;
  var unit=String(F.count_label||(W.jobs||'jobs')+' a month');
  D.q_slider=kept&&cap?'<div class="qsl" data-kept="'+kept+'" data-cap="'+cap+'" data-per="'+per+'">'+
    '<div class="qdtop"><span class="qdeye">Your income dashboard</span><div class="qsm">'+F.month+'</div><div class="qdper">a month</div><div class="qdyr"><b class="qsy">'+F.year+'</b> a year</div><div class="qdream"></div></div>'+
    '<div class="qdtiles"'+(per===1?' style="grid-template-columns:repeat(2,minmax(0,1fr))"':'')+'><div><b class="qsn">'+cap+'</b><span>'+esc(unit)+'</span></div>'+(per===1?'':'<div><b class="qsj">'+(+F.jobs||cap)+'</b><span>'+esc(W.jobs||'jobs')+' a month</span></div>')+'<div><b class="qsc">Just you</b><span>your crew</span></div></div>'+
    '<label for="qslr">Slide it. How many '+esc(unit.replace(/ a month$/,''))+' could you have?</label>'+
    '<input type="range" id="qslr" min="1" max="'+(cap*3)+'" step="1" value="'+cap+'">'+
    '<div class="qhire" hidden></div><p class="qslnote">You can handle about '+cap+' '+esc(unit)+' on your own. After that, you\'d pay a helper about half of each '+esc(W.job||'job')+', and these numbers already take that out.</p></div>':'';
  D.q_moneylede='A standard '+town+' '+esc(W.job||'job')+' pays '+F.low+' to '+F.high+'. Here\'s the math at '+F.mid+', the middle of that range'+(D.q_slider?', and you keep about '+F.kept+' of each after supplies and gas':'')+'. How to fill that schedule is in your plan.';
  if(D.q_slider)D.q_money='';
  var dc=function(n){var k=fx.filter(function(f){return f[3].indexOf('Day '+n)>-1}),c=k.filter(function(f){return f[0]==='c'}).length;return k.length?'Fixes '+k.length+(k.length===1?' item':' items')+(c?', '+c+' critical':''):'Builds on the days before'};
  var done=fx.filter(function(f){return f[3]==='Done'}).length;
  var days=[['STEP 1','Never miss another call'],['STEP 2','The money already in your phone'],['STEP 3','Look like a real business by tonight'],['STEP 4','Be the first answer in your town'],['STEP 5','Turn one '+esc(W.job||'job')+' into the whole street'],['STEP 6','The jobs your competitors never ask for'],['STEP 7','Turn every '+esc(W.job||'job')+' into the next one']];
  D.q_days=days.map(function(d,i){return '<div class="qdy"><div class="d">'+d[0]+'</div><h3>'+d[1]+'</h3><div class="fixed">'+dc(i+1)+'</div></div>'}).join('')+(done?'<div class="qdy na"><div class="d">NEXT</div><h3>Want it done for you?</h3><div class="fixed">The '+done+' item'+(done===1?'':'s')+' we build for you in our full service</div></div>':'');
  var B='<span class="qblur in"><i></i></span>';
  var val=[['We study '+biz+', '+town+' and your competition','$297'],['Where each competitor is weak, and the move that takes their customers','incl.'],['Your price-your-work calculator','$197'],['The Marketplace Domination play','$197'],['Your '+B+' pages, written word for word','$194'],['The '+B+' Mining play','$197'],['The '+B+' who need a '+pro+', already looked up','$197'],[X.repeat?'The '+B+' trick that turns one '+esc(W.job||'job')+' into '+esc(W.yearly||'a regular'):'The '+B+' trick that turns one job into three','$97'],['Launch Day, plus 3 setup plays: '+B,'$338'],['18 print-ready templates with your name and number','$396'],['My Jobs app + daily reminders','$294'],['BONUS: The Secret Vault, 17 offline plays','$497'],['What it would cost to hire it all out','$2,901']];
  D.q_val=val.map(function(v,i){return '<tr class="'+(i===val.length-1?'tot':'')+'"><td>'+v[0]+'</td><td>'+v[1]+'</td></tr>'}).join('');
  D.q_hold=esc(D.score_expires||'');D.q_hold_short=esc(String(D.score_expires||'').replace(/,\s*\d{4}$/,''));
  D.q_pro=pro;D.q_town=town;D.q_biz=biz;
  D.q_scorename='Neighborhood Score';D.q_wt='';D.q_holdline='Your score is held until <b>'+D.q_hold+'</b>.';
  D.q_moneycard='<div class="qcard"><h2>What a full schedule pays you</h2><p class="qlede">{{q_moneylede}}</p>{{q_money}}{{q_slider}}</div>';
  D.q_fixlede='This is everything missing from '+biz+', worst first. Each one is a job going to someone else right now. The fixes stay blurred until you unlock your plan.';
  // Kickstart ($97) by default. Desk tag 'na' or 'wt' = a named business: sell done-for-you instead, never the $97.
  D.q_herotext0='<h1>{{q_head}}</h1><p>{{q_lead}}</p><div class="qbleed">{{q_bleed}}</div><div class="qhold">{{q_holdline}}</div><a class="qbtn w" href="#qfix">Show me how to fix it</a>';
  D.q_moneycard0=D.q_moneycard;D.q_valblock0='<h2 style="margin-bottom:14px">{{q_valhead}}</h2><table class="qval"><tbody>{{q_val}}</tbody></table>';
  var T=X.tier,job=esc(W.job||'job');
  // Bo 12/8: Kickstart video above the score card (all trades). Removed for NA/WT below.
  D.q_guar='<div class="qgx"><a class="qgtop" href="#qguar"><svg class="qgseal" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3l7 5 8.6-.6 3.3 8 7.6 4.1-1.4 8.5L62 35l-5.3 6.8.2 8.6-8.2 2.6-4.6 7.3-8.4-1.8L32 61l-3.9-2.5-8.4 1.8-4.6-7.3-8.2-2.6.2-8.6L2 35l4.9-7-1.4-8.5 7.6-4.1 3.3-8L25 8z" fill="#C83266"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/><path d="M23 32.5l6 6 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>GUARANTEED</b><i>Tap to see how it works</i></span></a><ul><li><b>Made for you.</b> Built around '+biz+' and '+town+'. Not a course.</li><li><b>Little known.</b> Moves the '+pros+' down the street don\'t use.</li></ul></div>';
  D.q_video='<div class="qcard qvid">'+D.q_guar+'<h2>'+esc(D.first||'Hey')+', watch this before you scroll</h2><p class="qlede">We studied '+biz+' and the busy '+pros+' around '+town+'. In 80 seconds, here\'s how to beat them.</p><video src="/media/kickstart-score.mp4?v=3" poster="/media/kickstart-score-poster.jpg?v=3" controls playsinline preload="metadata"></video><a class="qbtn" href="#qbuy">See everything you get for $97</a></div>';
  D.q_why='<div class="qwhy" id="qguar"><b>Why is some of this blurred?</b> Because these moves only work while the '+pro+' down the street doesn\'t know them. We only share them with owners in our Kickstart community. Want to see exactly what you get first? <a href="'+D.q_sample+'">Open a sample plan</a>. And if you do all 7 days and don\'t get a single new call in 30 days, you get your $97 back.</div>';
  D.q_cta='<div class="qcta"><h2>Give your business a chance. Dominate the competition.</h2><p>Your Kickstart plan fixes this whole list, built for '+biz+' in '+town+'. Your prices, your streets, and the exact words to copy.</p><a class="qbtn" href="#qbuy">Fix my business. $97</a><div class="small">One time. Less than one job. 30-day money-back guarantee.</div></div>';
  D.q_steps='<div class="qcard"><h2>Your 7 steps, and what each one fixes</h2><p class="qlede">No ads. Go at your own pace. Do it all in a weekend or one step a day. Every step knocks items off the list above, and everything unlocks the second you pay.</p><div class="qdays">'+D.q_days+'</div></div>';
  D.q_valhead='Everything you get today';
  D.q_price='<div class="qprice"><div style="font-weight:700">Your price today</div><div class="qbig">$97</div><div><s>$2,901</s> if you hired it all out</div><a class="qbtn" href="{{checkout_url}}" style="display:block">Yes, fix my business. $97</a><p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p><div class="qguar"><a href="'+D.q_sample+'">See a sample plan first</a><br><b>30-day guarantee.</b> Do all 7 days. If you don\'t get a single new call or message in 30 days, I refund your $97.</div>';
  D.q_small='<p style="font-size:13px;color:var(--muted);margin:14px 0 0">One-time $97. Not a subscription. Card, debit, Apple Pay, Google Pay and more, through a secure checkout. Rather ask first? <a href="mailto:hello@phyllenamanagement.com?subject=KICKSTART%20question" style="color:inherit;font-weight:700">Email Phyllena</a> and she\'ll answer.</p>';
  D.q_sticky='<div class="qsticky" id="qsticky" hidden><div><b>Unlock my fixes</b><span>Held until '+D.q_hold_short+'</span></div><a class="qbtn" href="#qbuy">$97</a></div>';
  // Bo 12/12 mockup: the first screen does the whole job in 30 seconds. Score, the one rival beating them and why, the $97 plan, the button.
  // Video + its $97 button move right under it. Problem boxes stay open. The long sales copy folds into tap-to-open sections.
  var r0=C[0],fold=function(id,t,sub,inner){return '<details class="qfold"'+(id?' id="'+id+'"':'')+'><summary><span><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><i aria-hidden="true"></i></summary><div class="qfoldin">'+inner+'</div></details>'};
  D.q_herotext='<h1>'+D.q_head+'</h1>'+
    '<div class="qone"><div class="qbig">'+F.month+'<small> a month</small></div><p>a full schedule of '+esc(W.service||D.service||pro+' work')+' in '+town+'.'+(r0?' Going to <b>'+esc(r0.name)+'</b> right now.':'')+'</p></div>'+
    '<div class="qoffer"><b>Your 7-day plan to take it back. $97.</b><ul>'+
    '<li><em>&#10003;</em>You posted an ad, so you can do this. It\'s copy, paste, post.</li>'+
    '<li><em>$</em>Win one '+F.mid+' '+esc(W.job||'job')+' and it paid for itself.</li>'+
    '<li><em>&#9201;</em>Done in a weekend. Money-back guarantee.</li></ul></div>'+
    '<a class="qbtn" href="{{checkout_url}}" style="display:block">Get my plan. $97</a><a class="qwatch" href="#qvid"><em>&#9654;</em>Hate reading? Watch it. 80 sec</a>';
  D.q_video2='<div class="qcard qvid" id="qvid"><h2>'+esc(D.first||'Hey')+', here\'s how to beat them in 80 seconds</h2><p class="qlede">We studied '+biz+' and the busy '+pros+' around '+town+'. No reading. Just watch.</p><video src="/media/kickstart-score.mp4?v=3" poster="/media/kickstart-score-poster.jpg?v=3" controls playsinline preload="metadata"></video><a class="qbtn" href="#qbuy">See everything you get for $97</a><div style="margin-top:18px">'+D.q_guar.replace('margin:0 0 22px','margin:0')+'</div></div>';D.q_video='';D.q_herocls=' q30';
  D.q_moneycard=fold('','What a full schedule pays you','Slide it and see your month','<p class="qlede">{{q_moneylede}}</p>{{q_money}}{{q_slider}}');
  D.q_steps=fold('','Your 7 steps, and what each one fixes','No ads. Your pace. One step a day or all in a weekend.','<div class="qdays">'+D.q_days+'</div>');
  D.q_valblock=fold('','Everything you get for $97','$2,901 if you hired it all out','<table class="qval"><tbody>{{q_val}}</tbody></table>');
  if(T==='na'||T==='wt'){
    D.q_video='';D.q_video2='';D.q_herocls='';D.q_herotext=D.q_herotext0;D.q_moneycard0&&(D.q_moneycard=D.q_moneycard0);D.q_valblock=D.q_valblock0;
    var NA=T==='na',plan=NA?'Neighborhood Authority':'Whole Town',setup=NA?'$397':'$697',mo=NA?'$297':'$497',tot=NA?'$11,851':'$21,701';
    var R=X.repeat,call='sms:+17047413167?&body='+encodeURIComponent('CALL '+(D.score_biz||D.biz||'')+' '+(D.first||''));
    D.q_money=D.q_money.replace('Win your first '+job+' and the $97 plan has paid for itself.','One booked '+job+' a week more than covers your monthly.');
    D.q_fixes=D.q_fixes.replace(/Unlocks the second you pay|Done for you in our full service/g,'We fix this for you');
    D.q_why='<div class="qwhy"><b>Why is some of this blurred?</b> Because these moves only work while the '+pro+' down the street doesn\'t know them. With '+plan+', you don\'t get a to-do list. We build it and run it for you, and we only take one '+pro+' per ZIP code.</div>';
    D.q_cta='<div class="qcta"><h2>'+(NA?'Never lose another job to a competitor.':'Become the name your whole town calls first.')+'</h2><p>'+plan+' fixes this whole list for '+biz+' in '+town+'. We build it, we run it, and you get back to work.</p><a class="qbtn" href="#qbuy">Lock my ZIP code</a><div class="small">One '+pro+' per ZIP code. A booked '+job+' in 60 days, or your next month is free.</div></div>';
    var how=[['THIS WEEK','Lock your ZIP','Pay your setup and the spot is yours. A quick kickoff call with Phyllena the same week.'],['WEEKS 1 TO 3','We build it','Your website'+(NA?', business number and follow-up':', business number, follow-up and town pages')+'. Your number gets approved for texting, usually in 1 to 3 weeks.'],['LAUNCH DAY','It goes live','Your number goes live and your '+mo+' a month starts. Not a day before.'],['60 DAYS LATER','The guarantee','No booked '+job+' traced to what we set up? Your next month is free.']];
    D.q_steps='<div class="qcard"><h2>What happens after you lock your ZIP</h2><p class="qlede">You keep working. We do the building.</p><div class="qdays">'+how.map(function(h){return '<div class="qdy"><div class="d">'+h[0]+'</div><h3>'+h[1]+'</h3><div class="fixed">'+h[2]+'</div></div>'}).join('')+'</div></div>';
    var V=[['Your own website, built for your business','$3,000'],['Instant price on your site','$600'],['Online booking, day and night','$600'],['Your business texting number','$300'],['Missed-call text back in seconds','$600'],['Every price followed up until they book or say no','$1,200'],['A reminder the day before every '+job,'$300'],['Rating requests after every '+job,'$600'],['Custom door hangers and cards, plus a tap-to-review card for every truck, first batch on us','$400'],['A money report every month','$300']];
    if(NA)V=V.concat([[R?'Rebook text after every '+job:'Referral text after every '+job,'$600'],['3 Marketplace listings written for you','$450'],['Everything in the Kickstart plan, included','$2,901']]);
    else V=[['Built to put you in the top 3 when your town searches','$2,000'],['A page for each town you serve','$1,500'],['50+ directory listings','$500'],['Referral program','$750'],['Rebook text after every '+job,'$500'],['Win-back texts to past customers','$500'],['Calendar Fill: specials that send themselves','$750'],['Realtor and property manager intros','$1,500'],['3 Marketplace listings + weekly reminder','$300'],['Crew Playbook','$750'],['Monthly competitor map','$500'],['Every review answered in your voice','$300'],['Everything in Neighborhood Authority, included','$8,950'],['Everything in the Kickstart plan, included','$2,901']];
    // Bo 12/4: Whole Town buyers should see the welcome gift (first door hangers, cards, truck tap cards). Free, so totals don't change.
    if(!NA)V.push(['<span class="gtag">\uD83C\uDF81 Welcome gift</span>Your first door hangers and cards, plus a tap-to-review card for every truck','Free','gift']);
    V.push(['Total value',tot]);
    D.q_val=V.map(function(v,i){return '<tr class="'+(i===V.length-1?'tot':(v[2]||''))+'"><td>'+v[0]+'</td><td>'+v[1]+'</td></tr>'}).join('');
    D.q_valhead='What we build for you';
    D.q_price='<div class="qprice"><div style="font-weight:700">'+plan+'</div><div class="qbig">'+mo+'<small style="font-size:.45em">/month</small></div><div>+ '+setup+' one-time setup</div><div><s>'+tot+'</s> value</div>'+
      '<form action="/api/checkout" method="get" class="qzip"><input type="hidden" name="o" value="'+T+'"><input type="hidden" name="b" value="'+esc(D.slug||'')+'"><label for="qz">Your ZIP code</label><input id="qz" name="zip" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required placeholder="28027"><button class="qbtn" type="submit" style="display:block;width:100%">Lock my ZIP. '+setup+' setup</button><p class="usec"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:5px"><path d="M12 1a5 5 0 0 0-5 5v4H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1h-2V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 0 1 6 0v4H9z"/></svg>Secure checkout by Stripe. Apple Pay, Google Pay, Cash App or card.</p></form>'+
      '<div class="qguar"><a href="'+call+'">Rather talk first? Text Phyllena for a 10-minute call</a><br><b>60-day guarantee.</b> No booked '+job+' from what we set up within 60 days of launch, and your next month is free.</div>'+
      // Not ready for done-for-you (Bo 12/3)? The $97 plan instead of leaving. Right after it they see the done-for-you offer again at $150.
      '<a class="qdown" href="/api/checkout?b='+encodeURIComponent(D.slug||'')+'">Not ready for done-for-you? Start with the $97 plan and do it yourself.</a>';
    D.q_holdline='One '+pro+' per ZIP. <b>First come, first served.</b>';
    D.q_small='<p style="font-size:13px;color:var(--muted);margin:14px 0 0">'+setup+' setup today. Your '+mo+' a month starts on launch day, when your business number is live, about 3 weeks from now. If someone already has your ZIP, you\'re told before you pay.</p><p style="font-size:13px;color:var(--muted);margin:8px 0 0">To turn on texting, the phone carriers need your legal business name and EIN. No EIN? You can register under your own name as the owner. Have it ready on day 1 and we handle the rest.</p>';
    D.q_sticky='<div class="qsticky" id="qsticky" hidden><div><b>Lock your ZIP</b><span>First come, first served</span></div><a class="qbtn" href="#qbuy">'+setup+'</a></div>';
  }
  // Whole Town Score (Bo 12/3): an owner who is already online gets the full Google scorecard. Map, real searches,
  // the 100-point score and the three money leaks, all worked out on the server (api/_wt.js).
  if((T==='wt'||T==='na')&&X.wt){
    var jobs=esc(W.jobs||'jobs'),Z=X.wt,K=Z.leaks,NA=T==='na',N=Z.na||{},onG=!NA||N.on_google!==false,st=function(v){return v==='y'?'&#10003;':v==='p'?'!':'&#10005;'},lead=K.lead?esc(K.lead):'the leader';
    var stars=function(v){return v?(+v).toFixed(1)+' stars, ':''};
    D.q_scorename=NA?'Neighborhood Score':'Whole Town Score';
    D.q_gsub='Your '+D.q_scorename+' is <b>'+Z.score+' of 100</b> ('+esc(Z.band)+'). We checked '+Z.spots.length+' spots around '+town+' and compared you with the '+(Z.rivals.length)+' '+pros+' closest to you.';
    // Neighborhood Authority money (Bo 12/3): their own calls and prices leaking. Google searches are the Whole Town step.
    if(NA){K=JSON.parse(JSON.stringify(K));K.l1=N.l1;K.l2=N.l2;K.l3=N.l3;K.c1=N.c1;K.c2=N.c2;K.c3=N.c3;K.list=N.list;K.break_even=N.break_even;K.extra=N.extra;
      var nm_=function(v){return +String(v).replace(/[^\d.]/g,'')||0},tot_=nm_(N.l1)+nm_(N.l2)+nm_(N.l3);K.month='$'+tot_.toLocaleString('en-US');K.year='$'+(tot_*12).toLocaleString('en-US');}
    var rv=Z.rivals,top=rv[0]?esc(rv[0].n):'the competition';
    D.q_head=esc(D.first)+', '+town+' is calling '+top+' before '+biz+'.';
    D.q_bleed='<div class="qbig">'+K.month+' a month</div><small>in first-year customer value walks to your competitors. That\'s <b>'+K.year+' a year</b>. '+(NA?'Calls you miss on the job '+K.l1+' + prices that go quiet '+K.l2+' + no repeat system '+K.l3:'Searches you\'re missing '+K.l1+' + no review system '+K.l2+' + no repeat system '+K.l3)+'. <a href="#qleaks" style="color:var(--rose);font-weight:700">See the math</a></small>';
    if(NA&&!onG)D.q_head=esc(D.first)+', '+town+' is calling '+top+'. They can\'t find '+biz+'.';
    // Map: where you show up, spot by spot.
    var pins=(Z.pins||[]).filter(function(p){return p.x!=null&&p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100}).map(function(p){return '<span class="wpin'+(p.you?' me':'')+'" style="left:'+p.x+'%;top:'+p.y+'%"><i></i><b>'+(p.you?'You':esc(p.n))+'</b></span>'}).join('');
    var sp=(Z.spot_pins||[]).filter(function(p){return p.x!=null}).map(function(p){return '<span class="wspot" style="left:'+p.x+'%;top:'+p.y+'%">'+esc(p.name)+'</span>'}).join('');
    var zp=Z.zip?'<svg class="wzip" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="'+esc(Z.zip.pts)+'" vector-effect="non-scaling-stroke"/></svg>':'';
    var map=Z.map?'<div class="wmap" style="padding-top:'+Z.map.ratio+'%"><img src="'+esc(Z.map.img)+'" alt="Map of '+town+'" loading="lazy">'+zp+sp+pins+'</div>'+(Z.zip?'<div class="wziplbl"><i></i><span><b>Your ZIP '+esc(Z.zip.code)+'.</b> Only one '+pro+' gets it.</span></div>':''):'';
    var rows=Z.spots.map(function(s){var k=s.you;return '<li><b>'+esc(s.name)+'</b><span class="'+(k>=1&&k<=3?'y':k?'p':'n')+'">'+(k?'You\'re #'+k:onG?'Not in the top 10':'Not on the map')+'</span>'+(s.first?'<small>#1 is '+esc(s.first)+'</small>':'')+'</li>'}).join('');
    var card1='<div class="qcard"><h2>'+(onG?'Where '+town+' finds you':'Who '+town+' finds instead of you')+'</h2><p class="qlede">We searched "'+esc(Z.keyword)+'" from '+Z.spots.length+' spots around '+town+' on '+esc(Z.checked)+'. Most calls go to the top 3 on the map. '+(onG?'Here\'s where you landed.':'You\'re not on it yet. These are the names that get the calls.')+(Z.zip?' The shaded area is your ZIP, '+esc(Z.zip.code)+'. We only take one '+pro+' there, first come, first served.':'')+'</p>'+map+'<ul class="wspots">'+rows+'</ul></div>';
    var terms=Z.searches.map(function(t){return '<li><span>"'+esc(t[0])+'"</span><b>'+(+t[1]).toLocaleString('en-US')+'</b></li>'}).join('');
    var card2='<div class="qcard"><h2>'+Z.total.toLocaleString('en-US')+' people a month search for a '+pro+' in '+esc(Z.area)+'</h2><p class="qlede">Real monthly searches from the last 12 months. These are '+cust+' ready to book this week.'+(NA&&!onG?' Right now none of them can find you. Your website and texting come first. Getting you on the map for these is the Whole Town step.':'')+'</p><ul class="wterms">'+terms+'</ul>'+(Z.cpc?'<div class="qlockcard" style="color:var(--navy);background:#eaf0fb">'+pro.charAt(0).toUpperCase()+pro.slice(1)+'s pay Google up to '+Z.cpc+' for one click on these searches. The top 3 on the map get those calls for free.</div>':'')+'</div>';
    var pil=Z.pillars.map(function(p){return '<div class="wpil"><div class="wph"><b>'+p.name+'</b><span>'+p.got+' / '+p.max+'</span></div><div class="wbar"><i style="width:'+Math.round(p.got/p.max*100)+'%"></i></div><ul>'+p.rows.map(function(r){return '<li class="'+r.st+'"><em>'+st(r.st)+'</em><div><b>'+esc(r.label)+'</b><span>'+esc(r.note)+'</span></div><small>'+r.got+'/'+r.max+'</small></li>'}).join('')+'</ul></div>'}).join('');
    var card3='<div class="qcard"><h2>Your '+D.q_scorename+': '+Z.score+' of 100</h2><p class="qlede">Be Seen + Be Trusted + Be Chosen = booked jobs. 80 and up is the name a town calls first. You\'re at '+Z.score+': <b>'+esc(Z.band)+'</b>.</p><div class="wpils">'+pil+'</div></div>';
    // Website check (Bo 12/3): 17 things a customer does on their site from a phone. Hard lines, only what we saw.
    var S=Z.site_check,svc=esc(D.service||'local'),cardS='';
    if(S){
      var srow=function(r){return r.ok?'<li class="ok"><em>&#10003;</em><span>'+esc(r.t)+'</span></li>':'<li><span class="qpri '+r.p+'">'+P[r.p]+'</span><span>'+esc(r.t)+'</span></li>'};
      var stat=[];
      if(S.link_rival)stat.push('<div><b>'+(+S.links).toLocaleString('en-US')+'</b><span>sites point to yours. '+esc(S.link_rival.n)+' has '+(+S.link_rival.links).toLocaleString('en-US')+'.</span></div>');
      if(S.kw_rival&&S.kw_top10!=null)stat.push('<div><b>'+S.kw_top10+'</b><span>searches where your site is on page 1 of Google. '+esc(S.kw_rival.n)+': '+S.kw_rival.kw+'.</span></div>');
      cardS='<div class="qcard wsite"><h2>Your website was built to look good. It wasn\'t built to book '+jobs+'.</h2><p class="qlede">Your developer understood websites. We understand '+svc+' businesses. We opened '+esc(S.url)+' on a phone, the way a customer does, and checked '+S.total+' things that turn a visit into a booked '+job+'. It missed <b>'+S.missed+'</b>.</p>'+
        (stat.length?'<div class="wstats">'+stat.join('')+'</div>':'')+
        '<ul>'+S.rows.map(srow).join('')+'</ul><p class="wclose">We don\'t build pretty websites. We build the thing that books your '+jobs+'.</p></div>';
    }
    var free='<div class="wfree">Before you paid us a dollar, we mapped '+town+', counted your searches and '+(onG?esc(Z.free_part||'checked your listing like a customer would'):'found the '+pros+' taking your calls')+'. <b>That\'s the free part.</b></div>';
    D.q_wt='{{q_wsl}}'+card1+card2+card3+cardS+free;
    if(!NA)D.q_zipline='<b>We don\'t sell websites. We sell your ZIP code, and only one '+pro+' gets it.</b> ';
    D.q_cta=D.q_cta.replace('Become the name your whole town calls first.','You don\'t hire us to do marketing. You hire us to take '+town+'.');
    D.q_rivals=rv.slice(0,3).map(function(c){return '<div class="qrv"><h3>'+esc(c.n)+'</h3>'+(c.best?'<div class="qwhere">#'+c.best.k+' in '+esc(c.best.s)+'</div>':'')+'<div class="qtag them">'+stars(c.rt)+c.rv+' reviews, '+c.r90+' new in 3 months</div><div class="qtag you">'+biz+': '+stars(Z.me.rt)+Z.me.rv+' reviews, '+Z.me.r90+' new</div><div class="qlock">'+L+'<span>Their weak spot and how we take their customers</span></div></div>'}).join('');
    D.q_vs='';
    D.q_lk1=L+'<span>Also locked: where each one is weak and the exact moves that take their customers. With Whole Town, we run those moves for you.</span>';
    D.q_fixlede='Everything holding '+biz+' back, worst first. With Whole Town you don\'t get a to-do list. We fix every one of these for you.';
    // Slider (Bo 12/3): how many new customers a month do you want? Starts at the leak total, crew pop past one crew's load.
    var n0=(+K.c1||0)+(+K.c2||0),num=function(v){return +String(v).replace(/[^\d.]/g,'')||0},per0=n0?(num(K.l1)+num(K.l2))/n0:0,fl=Math.round((n0-Math.floor(n0))*10)/10||1;
    var wsl=n0&&per0?'<div class="qsl wsl" data-per="'+per0.toFixed(2)+'" data-rep="'+num(K.l3)+'" data-tk="'+num(K.ticket)+'" data-cap="'+num(K.jobs)+'" data-jl="'+jobs+'">'+
      '<div class="qdtop"><span class="qdeye">What winning '+town+' pays you</span><div class="qsm">'+K.month+'</div><div class="qdper">a month, in first-year value</div><div class="qdyr"><b class="qsy">'+K.year+'</b> a year</div><div class="wseq">'+K.l1+' + '+K.l2+' + '+K.l3+'</div><div class="qdream"></div></div>'+
      '<div class="qdtiles"><div><b class="qsn">'+Math.round(n0)+'</b><span>new customers</span></div><div><b class="qsj">0</b><span>extra '+jobs+'</span></div><div><b class="qsc">Your crew</b><span>on the job</span></div></div>'+
      '<label for="qslr">Slide it. How many new customers a month do you want from '+town+'?</label>'+
      '<input type="range" id="qslr" min="'+fl+'" max="'+Math.max(6,Math.ceil(n0*3))+'" step="1" value="'+n0.toFixed(1)+'">'+
      '<div class="qhire" hidden></div><p class="qslnote">Each new customer counts at their first-year value, about '+K.value+' ('+K.visits+' '+(K.visits===1?job:jobs)+' at '+K.ticket+'). Before supplies and crew pay. One crew handles about '+K.jobs+' '+jobs+' a month, so past that it\'s time to add one. Estimates on typical numbers, not promises.</p></div>'
      :'<div class="wsum">'+K.l1+' + '+K.l2+' + '+K.l3+' = <b>'+K.month+' a month</b>, or <b>'+K.year+' a year</b></div>';
    D.q_wsl=wsl;
    var lk=function(n,t,amt,lines){return '<div class="wleak"><div class="wlh"><span>LEAK #'+n+'</span><b>'+t+'</b><em>'+amt+'<small>/mo</small></em></div><p>'+lines+'</p></div>'};
    if(NA)D.q_moneycard='<div class="qcard" id="qleaks"><h2>The three money leaks</h2><p class="qlede">Where '+biz+' loses money every month, worked out for a '+pro+' doing about '+N.jobs+' '+jobs+' a month in '+town+'. New customers count at their first-year value. Estimates on typical numbers, not promises.</p>'+
      lk(1,'Calls you miss on the job',K.l1,'About <b>'+N.asks+'</b> people reach out a month for '+N.jobs+' '+jobs+'. You miss about 1 in 4 while you work, and most of them call the next name. A text back in seconds wins back half, and half of those book = <b>'+K.c1+' customers a month</b>. Each is worth about <b>'+K.value+'</b> in the first year.')+
      lk(2,'Prices that go quiet',K.l2,'About <b>'+N.quiet+'</b> people a month get your price and go quiet. Nobody follows up, so they book whoever does. A follow-up on every price wins back 1 in 10 = <b>'+K.c2+' customers a month</b> at '+K.value+'.')+
      lk(3,'No repeat customer system',K.l3,'About '+N.jobs+' '+jobs+' a month and half say yes to texts = a list of about <b>'+K.list+'</b> in year one. 2 texts a month, 3% book = <b>'+K.c3+' extra '+jobs+' a month</b> at '+K.ticket+'.')+
      '<div class="wsum">'+K.l1+' + '+K.l2+' + '+K.l3+' = <b>'+K.month+' a month</b>, or <b>'+K.year+' a year</b></div>'+
      '<p class="wnote">'+esc(K.visit_words)+' Average '+job+' '+K.ticket+'. Your real numbers will change this, and we use them on your kickoff call. Google searches aren\'t in this number. That\'s the Whole Town step.</p></div>';
    else D.q_moneycard='<div class="qcard" id="qleaks"><h2>The three money leaks</h2><p class="qlede">Where '+biz+' loses money every month, worked out from your own searches and reviews. New customers count at their first-year value. Estimates on typical numbers, not promises.</p>'+
      lk(1,'Searches you\'re missing',K.l1,'You\'re not in the top 3 for about <b>'+K.missed+'</b> searches a month. Top 3 gets about 10% of those, 30% call, 50% book'+(K.capped?'. That\'s more than one crew can take, so we only count what you could actually do: <b>'+K.c1+' '+jobs+' a month</b>':' = <b>'+K.c1+' customers a month</b>')+'. Each is worth about <b>'+K.value+'</b> in the first year.')+
      lk(2,'No automated review system',K.l2,'You got <b>'+K.reviews_now+'</b> new reviews in 3 months. '+lead+' has <b>'+K.lead_rv+'</b>. A text after every '+job+' gets you about <b>'+K.reviews_could+' a month</b>. In the <b>'+K.shown+'</b> searches where you already show, 5% more picking you = <b>'+K.c2+' customers a month</b> at '+K.value+'.')+
      lk(3,'No repeat customer system',K.l3,'About '+K.jobs+' '+jobs+' a month and half say yes to texts = a list of about <b>'+K.list+'</b> in year one. 2 texts a month, 3% book = <b>'+K.c3+' extra '+jobs+' a month</b> at '+K.ticket+'.')+
      '<div class="wsum">'+K.l1+' + '+K.l2+' + '+K.l3+' = <b>'+K.month+' a month</b>, or <b>'+K.year+' a year</b></div>'+
      '<p class="wnote">'+esc(K.visit_words)+' Average '+job+' '+K.ticket+'. Your real numbers will change this, and we use them on your kickoff call.</p></div>';
    D.q_price=D.q_price.replace('<form ','<div class="wroi">Break even at <b>'+K.break_even+' '+(K.break_even===1?job:jobs)+' a month</b>. Leaks #2 and #3 alone are about <b>'+K.extra+' extra customers a month</b>.</div><form ');
  }
},
body:'<style>'+
':root{--ink:#2b2530;--muted:#756b78;--line:#efe3e9;--qsoft:#fbf4f7;--rose:#C83266;--roseb:#fbe6ee;--navy:#173663;--plum:#8a3a7a;--plumb:#f3e7f1;--good:#1f8a5b;--goodb:#e7f5ee;--grad:linear-gradient(135deg,#173663 0%,#2f4a86 40%,#8a3a7a 72%,#c83266 100%);--qshadow:0 1px 2px rgba(120,40,70,.05),0 12px 32px rgba(160,50,90,.08)}'+
'body{background:linear-gradient(180deg,#f7eef2 0%,#eaeff8 100%);background-attachment:fixed;color:var(--ink);overflow-x:clip}'+
'.q{display:grid;gap:18px;min-width:0}.q *{min-width:0}'+
'.q h1,.q h2,.q h3,.q .qbig{font-family:"Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-.02em;line-height:1.1;margin:0}'+
'.q h2{font-size:clamp(24px,3.6vw,32px);color:var(--navy)}.q h3{color:var(--ink)}'+
'.qgx{background:linear-gradient(135deg,#173663,#2a1f55);color:#fff;border-radius:20px;padding:18px 20px 16px;margin:0 0 22px;text-align:left}.qgtop{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;color:#fff;text-decoration:none}.qgseal{width:62px;height:62px;flex:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.35))}.qgtop b{display:block;font:800 clamp(28px,8.6vw,42px)/1 "Plus Jakarta Sans",sans-serif;letter-spacing:.03em}.qgtop i{display:block;font-style:normal;font-size:13px;opacity:.8;margin-top:5px;text-decoration:underline}.qgx ul{list-style:none;margin:14px 0 0;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.18)}.qgx li{font-size:15px;line-height:1.45;margin:6px 0;padding-left:26px;position:relative;color:#e9e6f3}.qgx li:before{content:"\\2713";position:absolute;left:0;top:0;color:#ff7aa6;font-weight:800}.qgx li b{color:#fff}.qvid{text-align:center}.qvid video{width:100%;max-width:360px;aspect-ratio:9/16;border-radius:18px;background:#000;display:block;margin:14px auto 0}.qvid .qbtn{display:inline-block;margin-top:16px}'+
'.qcard{background:#fff;border-radius:26px;box-shadow:var(--qshadow);padding:clamp(20px,3.4vw,34px)}'+
'.qhero{background:var(--grad);color:#fff;border-radius:26px;box-shadow:0 18px 40px rgba(40,50,110,.25);padding:clamp(22px,3.6vw,36px);display:grid;gap:26px}'+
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
'.qhero h1{font-size:clamp(30px,5.2vw,44px);color:#fff}'+
'.qhero p{font-size:17px;margin:14px 0 0;color:#f1edf6}'+
'.qbleed{margin-top:18px;background:#fff;color:var(--ink);border-radius:16px;padding:14px 18px}'+
'.qbleed .qbig{font-size:clamp(30px,6vw,42px);color:var(--rose);white-space:nowrap}'+
'.qbleed small{display:block;font-size:15px}'+
'.qbtn{display:inline-block;background:var(--rose);color:#fff;font:800 17px "Plus Jakarta Sans",sans-serif;text-decoration:none;padding:16px 26px;border-radius:14px;margin-top:18px;box-shadow:0 8px 20px rgba(200,50,102,.28);text-align:center}'+
'.qbtn.w{background:#fff;color:var(--rose)}.qbtn:hover{filter:brightness(1.06)}.qbtn:focus-visible{outline:3px solid var(--navy);outline-offset:3px}'+
'.qhold{margin-top:10px;font-size:14px;color:#f1edf6}'+
'.qlede{font-size:17px;color:var(--muted);margin:8px 0 20px;max-width:62ch}'+
'.qrivals{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}'+
'.qrv{border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px;background:var(--qsoft)}'+
'.qrv h3{font-size:18px}.qwhere{font-size:14px;color:var(--muted)}'+
'.qtag{font-size:14px;font-weight:700;padding:8px 12px;border-radius:12px}.qtag.them{background:var(--goodb);color:var(--good)}.qtag.you{background:var(--roseb);color:var(--rose)}'+
'.qvs{margin-top:16px;overflow-x:auto}.q table{border-collapse:collapse;width:100%;font-size:15px}'+
'.qvs th,.qvs td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:center}.qvs th:first-child,.qvs td:first-child{text-align:left}'+
'.qvs th{font-size:13px;color:var(--muted);font-weight:700}.qvs td.y{color:var(--good);font-weight:800}.qvs td.n{color:var(--rose);font-weight:800}.qvs tr.me td{background:var(--roseb)}'+
'.qfixes{list-style:none;margin:0;padding:0;display:grid;gap:10px}'+
'.qfx{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;border:1px solid var(--line);border-radius:16px;padding:14px 16px;align-items:start}'+
'.qfx .qpri{grid-row:span 3;font:800 12px "Plus Jakarta Sans",sans-serif;padding:5px 9px;border-radius:999px;white-space:nowrap;margin-top:2px}'+
'.qpri.c{background:var(--rose);color:#fff}.qpri.h{background:var(--plumb);color:var(--plum)}.qpri.m{background:var(--qsoft);color:var(--muted)}.qpri.g{background:var(--goodb);color:var(--good)}'+
'.qfx b{font-size:17px}.qfx span{font-size:15px;color:var(--muted)}.qfx .qwin{color:var(--ink);font-weight:600}'+
'.qtally{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:16px}'+
'.qtally div{background:var(--qsoft);border-radius:14px;padding:10px;font-size:13px;color:var(--muted);line-height:1.3}.qtally b{font:800 24px "Plus Jakarta Sans",sans-serif;display:block}'+
'.qmoney{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}'+
'.qsl{margin-top:18px;background:var(--grad);color:#fff;border-radius:22px;padding:22px 18px;display:grid;gap:16px;box-shadow:0 18px 40px rgba(40,50,110,.25)}'+
'.qdtop{text-align:center}.qdeye{font:800 12px "Plus Jakarta Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.85}'+
'.qsl .qsm{font:800 clamp(52px,15vw,84px) "Plus Jakarta Sans",sans-serif;line-height:1;margin-top:6px;color:#fff;font-variant-numeric:tabular-nums}.qdper{font-size:16px;opacity:.9}.qdyr{margin-top:6px;font-size:16px}.qdyr b{font:800 22px "Plus Jakarta Sans",sans-serif}'+
'.qdream{margin-top:12px;font:700 17px/1.35 "Plus Jakarta Sans",sans-serif;background:rgba(255,255,255,.16);border-radius:12px;padding:10px 12px;animation:qpop .35s ease-out}'+
'.qdtiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center}.qdtiles div{background:rgba(255,255,255,.14);border-radius:14px;padding:10px 6px}.qdtiles b{display:block;font:800 clamp(18px,5vw,24px) "Plus Jakarta Sans",sans-serif}.qdtiles span{font-size:12px;opacity:.85}'+
'.qsl label{font:800 17px "Plus Jakarta Sans",sans-serif;color:#fff;text-align:center}.qsl input{width:100%;accent-color:#fff;height:34px}'+
'.qhire{background:#fff;color:#C83266;border-radius:14px;padding:12px 14px;font-weight:800;text-align:center;animation:qpop .35s ease-out}.qhire small{display:block;font-weight:600;opacity:.9;margin-top:2px}.qslnote{margin:0;font-size:13px;color:#fff;opacity:.8;text-align:center}'+
'@keyframes qpop{0%{transform:scale(.85);opacity:0}70%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}'+
'.qlk{background:var(--qsoft);border-radius:16px;padding:16px}.qlk.t{background:var(--roseb)}.qlk .qbig{font-size:28px;color:var(--rose)}.qlk p{margin:6px 0 0;font-size:15px;color:var(--muted)}'+
'.qcta{background:var(--grad);color:#fff;text-align:center;border-radius:26px;box-shadow:0 18px 40px rgba(40,50,110,.25);padding:clamp(28px,5vw,52px) clamp(20px,4vw,40px)}'+
'.qzip{display:grid;gap:8px;margin-top:6px}.qzip label{font-weight:700;font-size:14px}.qzip input[name=zip]{font:18px inherit;padding:12px 14px;border:1.5px solid var(--line);border-radius:14px;width:100%}'+
'.qcta h2{font-size:clamp(30px,5.6vw,46px);color:#fff;max-width:16ch;margin:0 auto}.qcta p{font-size:18px;max-width:52ch;margin:16px auto 0;color:#f1edf6}.qcta .small{font-size:14px;color:#e9e4f2;margin-top:12px}'+
'.qdays{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}'+
'.qdy{border:1px solid var(--line);border-radius:16px;padding:16px}.qdy .d{font:800 13px "Plus Jakarta Sans",sans-serif;color:var(--rose)}.qdy h3{font-size:18px;margin:4px 0 8px}.qdy .fixed{font-size:14px;color:var(--good);font-weight:700}'+
'.qdy.na{background:var(--plumb);border-color:transparent}.qdy.na .d,.qdy.na .fixed{color:var(--plum)}'+
'.qstack{display:grid;gap:22px;align-items:start}'+
'.qval tr.gift td{background:linear-gradient(90deg,#fff4e0,#ffe4ee);border-bottom:0;padding:14px 12px}.qval tr.gift td:first-child{border-radius:12px 0 0 12px;font-weight:700;color:var(--ink)}.qval tr.gift td:last-child{background:#ffe4ee;border-radius:0 12px 12px 0;color:#1f7a5a;font-weight:800;font-size:16px}.qval .gtag{display:block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#c83266;font-weight:800;margin-bottom:3px}'+
'.qval{width:100%;font-size:15px}.qval td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left}.qval td:last-child{text-align:right;white-space:nowrap;color:var(--muted)}.qval tr.tot td{font-weight:800;color:var(--ink);font-size:17px;border-bottom:0}'+
'.qprice{background:var(--qsoft);border:2px solid var(--rose);border-radius:22px;padding:22px;text-align:center;container-type:inline-size}.qprice .qbig{font-size:52px;font-size:min(64px,23cqw);color:var(--rose);white-space:nowrap}.qprice s{color:var(--muted)}'+
'.qguar{background:var(--goodb);border-radius:14px;padding:14px;font-size:15px;margin-top:16px;text-align:left}.qguar a{color:var(--rose);font-weight:700}'+
'.qspot{background:var(--roseb);color:var(--rose);border-radius:14px;padding:14px;font-weight:700;margin-top:12px;text-align:left}'+
'.usec{margin:8px 0 0;text-align:center;font-size:13px;line-height:1.4;opacity:.75}'+
'.qdown{display:block;text-align:center;margin-top:12px;font-size:14px;color:var(--muted);text-decoration:underline}'+
'.qme{display:flex;gap:14px;align-items:center;margin-top:18px;text-align:left;font-size:14px;color:var(--muted)}.qme img{width:52px;height:52px;border-radius:50%;border:1px solid var(--line);flex:none;object-fit:cover;object-position:top}'+
'.qlock{display:flex;align-items:center;gap:10px;margin-top:4px;font-size:14px;font-weight:700;color:var(--plum)}.qlock svg{flex:none}.qfx .qlock{grid-column:2}.qfx .qlock span{color:var(--plum)}'+
'.qlockcard{margin-top:16px;background:var(--plumb);border-radius:16px;padding:16px;display:flex;gap:12px;align-items:center;font-weight:700;color:var(--plum)}.qlockcard svg{flex:none}'+
'.qtl{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}'+
'.qblur{display:inline-flex;gap:6px;flex:1 1 120px}.qblur i{display:block;height:14px;border-radius:8px;background:linear-gradient(90deg,#e7d3de,#f3e8ee);filter:blur(2px)}.qblur i:first-child{flex:3}.qblur i:last-child{flex:2}'+
'.qblur.in{display:inline-flex;vertical-align:middle;width:84px;flex:none}.qblur.in i{flex:1}'+
'.qwhy{background:var(--qsoft);border:1px dashed #e2c7d4;border-radius:16px;padding:14px 16px;font-size:15px;margin-bottom:16px}.qwhy a{color:var(--rose);font-weight:700}'+
'.qsticky{position:fixed;left:0;right:0;bottom:0;z-index:9;background:#fff;box-shadow:0 -8px 24px rgba(120,40,70,.14);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px max(4vw,16px) calc(10px + env(safe-area-inset-bottom,0px))}'+
'.qsticky[hidden]{display:none}.qsticky b{display:block;font:800 16px "Plus Jakarta Sans",sans-serif;color:var(--ink)}.qsticky span{font-size:13px;color:var(--rose)}.qsticky .qbtn{margin:0;padding:12px 22px}'+
'.wmap{position:relative;border-radius:18px;overflow:hidden;background:#eef1f6}.wmap img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'+
'.wpin{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none}.wpin i{width:14px;height:14px;border-radius:50%;background:var(--navy);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);order:2}.wpin b{font:700 11px Manrope,sans-serif;background:#fff;color:var(--navy);padding:2px 6px;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.18);white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis}'+
'.wpin.me i{background:var(--rose);width:18px;height:18px}.wpin.me b{background:var(--rose);color:#fff}'+
'.wspot{position:absolute;transform:translate(-50%,-50%);font:800 11px "Plus Jakarta Sans",sans-serif;color:var(--plum);background:rgba(255,255,255,.85);border:1.5px dashed var(--plum);border-radius:999px;padding:3px 8px;white-space:nowrap}'+
'.wspots,.wterms{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}.wspots li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.wspots small{grid-column:1/-1;color:var(--muted);font-size:13px}'+
'.wspots span{font-weight:800;white-space:nowrap}.wspots .y{color:var(--good)}.wspots .p{color:var(--plum)}.wspots .n{color:var(--rose)}'+
'.wterms li{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding:8px 2px;font-size:15px}.wterms b{font:800 17px "Plus Jakarta Sans",sans-serif;color:var(--navy)}'+
'.wpils{display:grid;gap:14px}.wpil{border:1px solid var(--line);border-radius:18px;padding:16px}.wph{display:flex;justify-content:space-between;font:800 18px "Plus Jakarta Sans",sans-serif}.wph span{color:var(--navy)}'+
'.wbar{height:8px;border-radius:8px;background:var(--qsoft);margin:10px 0 6px;overflow:hidden}.wbar i{display:block;height:100%;background:var(--grad)}'+
'.wpil ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.wpil li{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:start;font-size:15px}.wpil li em{font-style:normal;font-weight:800;text-align:center;border-radius:50%;width:22px;height:22px;line-height:22px;font-size:13px}'+
'.wpil li.y em{background:var(--goodb);color:var(--good)}.wpil li.p em{background:var(--plumb);color:var(--plum)}.wpil li.n em{background:var(--roseb);color:var(--rose)}.wpil li span{display:block;color:var(--muted);font-size:14px}.wpil li small{color:var(--muted);font-weight:700}'+
'.wleak{border:1px solid var(--line);border-radius:18px;padding:16px;margin-top:12px}.wlh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center}.wlh span{font:800 12px "Plus Jakarta Sans",sans-serif;color:var(--rose);letter-spacing:.08em}.wlh b{grid-column:1;font:800 18px "Plus Jakarta Sans",sans-serif}.wlh em{grid-column:2;grid-row:1/3;font:800 26px "Plus Jakarta Sans",sans-serif;color:var(--rose);font-style:normal;white-space:nowrap}.wlh em small{font-size:14px}'+
'.wleak p{margin:8px 0 0;font-size:15px;color:var(--muted)}.wleak p b{color:var(--ink)}'+
'.wpin.me{background:none;box-shadow:none;padding:0;border-radius:0;display:flex}'+
'.wzip{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none}.wzip polygon{fill:rgba(200,50,102,.2);stroke:#C83266;stroke-width:2.5;stroke-dasharray:6 4}'+
'.wziplbl{display:flex;gap:10px;align-items:center;margin-top:10px;font-size:15px;color:var(--ink)}.wziplbl i{flex:none;width:22px;height:16px;border-radius:4px;background:rgba(200,50,102,.2);border:2px dashed #C83266}.wziplbl b{color:var(--rose)}'+
'.wsite ul{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}.wsite li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:start;padding:12px 14px;border:1px solid var(--line);border-radius:14px;font-size:15px;line-height:1.45}'+
'.wsite li.ok{background:var(--goodb);border-color:transparent;padding:9px 14px;font-size:14px;color:var(--ink)}.wsite li.ok em{font-style:normal;font-weight:800;color:var(--good)}'+
'.wstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:14px}.wstats div{background:var(--roseb);border-radius:14px;padding:12px 14px}.wstats b{display:block;font:800 30px "Plus Jakarta Sans",sans-serif;color:var(--rose);line-height:1.1}.wstats span{font-size:14px;color:var(--ink)}'+
'.wclose{margin:16px 0 0;text-align:center;font:800 18px "Plus Jakarta Sans",sans-serif;color:var(--navy)}'+
'.wfree{background:var(--navy);color:#fff;border-radius:20px;padding:18px 20px;font-size:16px;line-height:1.5;text-align:center}.wfree b{color:#fff}'+
'.wsl{margin-top:0}.wseq{margin-top:6px;font-size:14px;opacity:.85}'+
'.wsum{margin-top:16px;background:var(--grad);color:#fff;border-radius:16px;padding:16px;text-align:center;font-size:16px}.wsum b{font:800 20px "Plus Jakarta Sans",sans-serif}.wnote{font-size:13px;color:var(--muted);margin:12px 0 0}'+
'.wroi{background:#fff;border-radius:14px;padding:12px;margin:14px 0 4px;font-size:15px}'+
'@media(max-width:520px){.wpin b{display:none}.wpin.me b{display:block}.wspot{font-size:10px;padding:2px 6px}}'+
'.q30{gap:10px;padding:14px 16px 16px}.q30 .qbtn{margin-top:10px!important}.q30 .qwatch{margin-top:8px;padding:9px}.q30 .qgauge{padding:6px 10px 6px;display:grid;grid-template-columns:120px minmax(0,1fr);align-items:center;gap:4px 12px;text-align:left}.q30 .qgauge svg{max-width:120px;grid-row:span 3}.q30 .qgauge .lbl{font-size:14px;align-self:end}.q30 .qgauge .lvl{justify-self:start;font-size:13px;padding:4px 10px;margin:0}.q30 .qgauge .sub{margin:0;font-size:13px;align-self:start;line-height:1.35}.q30 h1{font-size:clamp(22px,5.6vw,40px)}.q30 .qone{margin-top:10px;padding:10px 14px}.q30 .qone b{font-size:17px}.q30.qhero .qone p{font-size:14px;line-height:1.35}.q30 .qoffer{margin-top:8px}.q30 .qoffer li{font-size:14px}.q30 .qoffer b{font-size:17px}.q30 .qoffer span{font-size:14px}.q30 .qbtn{margin-top:12px;padding:15px 20px}'+
'.qone{margin-top:14px;background:#fff;color:var(--ink);border-radius:16px;padding:12px 16px}.qone span{display:block;font:800 11.5px "Plus Jakarta Sans",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--rose)}.qone b{font:800 19px "Plus Jakarta Sans",sans-serif}.qhero .qone p{margin:2px 0 0;font-size:15px;color:var(--muted)}'+
'.qoffer{margin-top:12px;font-size:17px;line-height:1.35}.qoffer b{display:block;font:800 19px/1.25 "Plus Jakarta Sans",sans-serif}.qoffer span{display:block;margin-top:4px;color:#f1edf6;font-size:15px}.q30 .qbtn{margin-top:14px;font-size:19px}'+
'.q30 .qone p{line-height:1.3}.q30 .qoffer ul{gap:3px}.q30 .qoffer li{line-height:1.25}.q30 h1{line-height:1.05}'+
'.qone .qbig{font-size:clamp(34px,10vw,46px);color:var(--rose);line-height:1}.qone .qbig small{font-size:.45em;color:var(--ink);letter-spacing:0}.qone p b{color:var(--ink);font-weight:800}.q30 .qone p{margin-top:4px}'+
'.qoffer ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:5px}.qoffer li{display:flex;gap:9px;align-items:flex-start;font-size:15px;line-height:1.3;color:#f1edf6}.qoffer li em{flex:none;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.2);font:800 12px/22px "Plus Jakarta Sans",sans-serif;font-style:normal;text-align:center;color:#fff}'+
'.qwatch{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;color:#fff;font:800 16px "Plus Jakarta Sans",sans-serif;text-decoration:none;border:2px solid rgba(255,255,255,.55);border-radius:14px;padding:12px}.qwatch em{font-style:normal;width:28px;height:28px;border-radius:50%;background:#fff;color:var(--rose);font-size:12px;line-height:28px;text-align:center}'+
'.qmore{display:block;text-align:center;margin-top:10px;color:#fff;font-size:14px;opacity:.85}'+
'.qfold{background:#fff;border-radius:22px;box-shadow:var(--qshadow)}.qfold summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:18px 20px}.qfold summary::-webkit-details-marker{display:none}'+
'.qfold summary b{display:block;font:800 19px "Plus Jakarta Sans",sans-serif;color:var(--navy)}.qfold summary small{display:block;font-size:14px;color:var(--muted);margin-top:2px}'+
'.qfold summary i{flex:none;width:34px;height:34px;border-radius:50%;background:var(--roseb);position:relative}.qfold summary i:before,.qfold summary i:after{content:"";position:absolute;left:10px;right:10px;top:16px;height:2.5px;border-radius:2px;background:var(--rose)}.qfold summary i:after{transform:rotate(90deg);transition:transform .2s}'+
'.qfold[open] summary i:after{transform:rotate(0)}.qfoldin{padding:0 20px 20px}.qstack .qfold{box-shadow:none;border:1px solid var(--line)}'+
'.qfoot{padding:4px 4px 90px;font-size:13px;color:var(--muted);text-align:center}'+
'@media(min-width:700px){.qstack{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}'+
'@media(max-width:520px){.qfx{grid-template-columns:minmax(0,1fr)}.qfx .qpri{grid-row:auto;justify-self:start}.qfx .qlock{grid-column:1}}'+
'</style>'+
'<header><img src="/media/pm-mark.png" alt="Phyllena Management"><div class="who"><b>Phyllena Management</b><span>{{q_scorename}} for {{first}} · {{town}}, {{st}} · {{score_date}}</span></div></header>'+
'<div class="q">'+
'{{q_video}}'+
'<div class="qhero{{q_herocls}}" id="qhero"><div class="qgauge" id="qgz" data-risk="{{q_risk}}"><svg viewBox="0 0 320 246" role="img" aria-label="Your score {{q_risk}} out of 100"><defs>'+
'<linearGradient id="qg" gradientUnits="userSpaceOnUse" x1="32" y1="0" x2="288" y2="0"><stop offset="0" stop-color="#ff3d7f"/><stop offset=".22" stop-color="#ff7a7a"/><stop offset=".5" stop-color="#ffc35c"/><stop offset="1" stop-color="#5fe0a6"/></linearGradient>'+
'<radialGradient id="qgp"><stop offset="0" stop-color="#ff7aa6"/><stop offset="1" stop-color="#c83266"/></radialGradient>'+
'<filter id="qgl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>'+
'<path d="M32 168 A128 128 0 0 1 288 168" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" opacity=".22"/>'+
'<path class="gar gglow" d="M32 168 A128 128 0 0 1 288 168" pathLength="100" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{q_risk}} 100" filter="url(#qgl)" opacity=".55"/>'+
'<path class="gar" d="M32 168 A128 128 0 0 1 288 168" pathLength="100" fill="none" stroke="url(#qg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{q_risk}} 100"/>'+
'{{q_ticks}}'+
'<g class="gnd" transform="rotate({{q_needle}} 160 168)"><path d="M160 66 L166.5 168 L160 175 L153.5 168 Z" fill="#fff"/><path d="M160 66 L160 175 L153.5 168 Z" fill="rgba(23,54,99,.18)"/></g>'+
'<circle cx="160" cy="168" r="14" fill="#fff"/><circle cx="160" cy="168" r="6.5" fill="url(#qgp)"/>'+
'<text x="32" y="196" text-anchor="middle" class="gend">FAILING</text><text x="288" y="196" text-anchor="middle" class="gend">SAFE</text>'+
'<text x="160" y="240" text-anchor="middle" class="gnum"><tspan class="gn">{{q_risk}}</tspan><tspan class="gof" dx="4">/100</tspan></text></svg>'+
'<div class="lbl">Your Score</div><span class="lvl">{{q_level}}</span><div class="sub">{{q_gsub}}</div></div>'+
'<div>{{q_herotext}}</div></div>'+
'{{q_video2}}'+
'{{q_wt}}'+
'<div class="qcard"><h2>Who\'s taking your jobs</h2><p class="qlede">These are the names {{q_town}} neighbors find before they ever hear of you.</p><div class="qrivals">{{q_rivals}}</div>{{q_vs}}<div class="qlockcard">{{q_lk1}}</div></div>'+
'<div class="qcard" id="qfix"><h2>Fix these now, or keep losing jobs</h2><p class="qlede">{{q_fixlede}}</p>'+
'<div class="qtally">{{q_tally}}</div>'+
'{{q_why}}'+
'<ul class="qfixes">{{q_fixes}}</ul></div>'+
'{{q_moneycard}}'+
'{{q_cta}}'+
'{{q_steps}}'+
'<div class="qcard qstack" id="qbuy"><div>{{q_valblock}}</div>'+
'{{q_price}}'+'<div class="qspot">{{q_zipline}}We only take one {{q_pro}} per ZIP code for our done-for-you service. First come, first served. Once a {{q_pro}} in your ZIP signs up, it\'s taken, and everyone else goes on the waiting list.</div>'+
'<div class="qme"><img src="/media/phyllena-face.jpg" alt="Phyllena Parker"><div><b style="color:var(--ink)">Phyllena Parker, MBA</b><br>I\'ve done over a million dollars in sales online. My team and I studied your business, your town and your competition.</div></div>'+
'{{q_small}}</div></div>'+
'<div class="qfoot">Numbers come from our own local research, checked by hand for {{q_town}}. Money math is an estimate on typical numbers, not a promise.</div>'+
'</div>'+
'{{q_sticky}}',
init:function(A){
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
  if(sl&&sl.classList.contains('wsl')){var r=sl.querySelector('input'),per=+sl.dataset.per,rep=+sl.dataset.rep,tk=+sl.dataset.tk||1,cap=+sl.dataset.cap||40,h=sl.querySelector('.qhire'),last=-1,first=true,
    m=function(n){return '$'+Math.round(n).toLocaleString('en-US')},ORD=['','a','a second','a third','a fourth','a fifth','a sixth','a seventh','an eighth'];
    var wcalc=function(){var n=+r.value,mo=n*per+rep,jb=Math.round(mo/tk),cr=Math.floor(jb/cap);
      if(!first){sl.querySelector('.qsm').textContent=m(mo);sl.querySelector('.qsy').textContent=m(mo*12);sl.querySelector('.wseq').textContent=m(n*per)+' from new customers + '+m(rep)+' from repeat '+sl.dataset.jl;}
      first=false;
      sl.querySelector('.qsn').textContent=Math.round(n);sl.querySelector('.qsj').textContent=jb;sl.querySelector('.qsc').textContent=cr?'You + '+cr+(cr===1?' crew':' crews'):'Your crew';
      var DR=[[1500,'That\'s a truck payment covered, every month.'],[3000,'That\'s a new full-time hire paid for.'],[5000,'That\'s a second truck on the road.'],[8334,'That\'s a six-figure year on top of what you make now.'],[12000,'That\'s the biggest name in town, and it\'s yours.'],[1e12,'Trucks with your name on them, all over town. Nobody else gets a look.']],dr='';
      for(var i=0;i<DR.length;i++){if(mo<DR[i][0]){dr=DR[i][1];break;}}
      var de=sl.querySelector('.qdream');if(de.textContent!==dr){de.textContent=dr;de.style.animation='none';void de.offsetWidth;de.style.animation='';}
      if(cr!==last){last=cr;h.hidden=!cr;if(cr){h.innerHTML='Time to add '+(ORD[cr]||cr+'th')+' crew.<small>That\'s about '+jb+' extra '+sl.dataset.jl+' a month. Our rebook and Calendar Fill texts keep every crew busy.</small>';h.style.animation='none';void h.offsetWidth;h.style.animation='';}}
    };
    r.addEventListener('input',wcalc);wcalc();}
  else if(sl){var r=sl.querySelector('input'),k=+sl.dataset.kept,cap=+sl.dataset.cap,per=+sl.dataset.per,h=sl.querySelector('.qhire'),last=0,
    m=function(n){return '$'+Math.round(n).toLocaleString('en-US')},
    HIRE=['','Time to hire your first helper.','Time to hire your second helper. You\'re running a crew now.'],
    calc=function(){var n=+r.value,solo=Math.min(n,cap),extra=Math.max(0,n-cap),mo=(solo*per*k)+(extra*per*k*0.5);
      sl.querySelector('.qsn').textContent=n;var qj=sl.querySelector('.qsj');if(qj)qj.textContent=Math.round(n*per);sl.querySelector('.qsm').textContent=m(mo);sl.querySelector('.qsy').textContent=m(mo*12);
      sl.querySelector('.qsc').textContent=n>cap*2?'You + 2':n>cap?'You + 1':'Just you';
      var DR=[[1500,'That\'s your truck payment and groceries covered, every month.'],[3000,'That\'s enough to quit the side job and do this full time.'],[5000,'A full-time income on your own schedule. No boss but you.'],[8334,'Real vacations with the family, paid in cash, every year.'],[12000,'A six-figure year. Money in savings, bills never a worry.'],[1e12,'You\'re not a one-person shop anymore. Trucks with your name on them, all over town.']],dr='';
      for(var i=0;i<DR.length;i++){if(mo<DR[i][0]){dr=DR[i][1];break;}}
      var de=sl.querySelector('.qdream');if(de.textContent!==dr){de.textContent=dr;de.style.animation='none';void de.offsetWidth;de.style.animation='';}
      var lvl=n>cap*2?2:n>cap?1:0;
      if(lvl!==last){last=lvl;h.hidden=!lvl;if(lvl){h.innerHTML=HIRE[lvl]+'<small>Your plan shows you how to keep the calendar this full.</small>';h.style.animation='none';void h.offsetWidth;h.style.animation='';}}
    };
    r.addEventListener('input',calc);calc();}
  var st=document.getElementById('qsticky'),hero=document.getElementById('qhero'),buy=document.getElementById('qbuy');
  if(!st||!hero||!buy||!window.IntersectionObserver)return;
  var past=false,at=false,upd=function(){st.hidden=!(past&&!at)};
  new IntersectionObserver(function(e){past=!e[0].isIntersecting;upd()}).observe(hero);
  new IntersectionObserver(function(e){at=e[0].isIntersecting;upd()}).observe(buy);
}};
