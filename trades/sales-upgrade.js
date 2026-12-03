// Upgrade page right after a $97 buy, for every trade (Bo 12/3): one-time offer for the done-for-you service while the plan is built.
// Rebuilt 12/3 as a short Neighborhood Authority sales letter: same money math as the NA score page (D.up from api/_score.js upgrade()),
// rivals' names and what we found missing for buyers who came from a free score, trade averages for buyers straight from /kickstart.
// D.pending = true while the plan is still being researched. D.sx carries the trade words.
window.TRADE={v2:true,title:"{{first}}, one more thing",defaults:{},
prepare:function(D){
  var X=D.sx||{},W=X.words||{},U=D.up||{},esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var pro=esc(W.pro||'pro'),job=esc(W.job||'job'),jobs=esc(W.jobs||'jobs');
  D.u_pro=pro;D.u_job=job;D.u_busy=esc(W.busy||'on a job');D.u_jobs=jobs;D.u_town=esc(D.town||'your town');D.u_first=esc(D.first||'');
  var K=D.plan_key||'';
  D.u_yes='/api/checkout?b='+encodeURIComponent(D.slug)+'&o=setup';
  D.u_status=D.pending
    ?'<div class="ustat"><b>Payment received.</b> We\'re studying your business, your town and your competition now. Your plan lands by text and email within 1 business day.</div>'
    :'<div class="ustat"><b>Payment received. Your plan is ready.</b> <a href="/p/'+encodeURIComponent(D.slug)+(K?'?k='+K:'')+'">Open my plan</a></div>';
  D.u_seal=D.pending?'While your plan is being built':'Your $97 counts toward setup';
  D.u_no=D.pending?'No thanks, I\'ll wait for my plan':'No thanks, open my plan';
  // No thanks: open their plan page (it shows "being built" until the plan lands). Without the private code, show a thank-you here instead.
  D.u_no_url=K?'/p/'+encodeURIComponent(D.slug)+'?k='+K:'#done';

  // ---- The money: what leaks out once their plan fills the schedule. Same formula as the NA score page.
  var R=X.repeat,rv=(U.rivals||[]).map(esc);
  var who=rv.length?(rv.length===1?rv[0]:rv.slice(0,-1).join(', ')+(rv.length>2?',':'')+' and '+rv[rv.length-1]):'';
  D.u_month=esc(U.month||'');
  D.u_where=who
    ?'And it doesn\'t just disappear. It goes to <b>'+who+'</b>.'
    :'And it doesn\'t just disappear. It goes to the next '+pro+' on their list, the one who texts back first.';
  D.u_kept=R?'a month in customers who would have stayed with you all year':'a month in '+jobs+' that went to someone else';
  D.u_sched='about '+esc(U.jobs||'')+' '+jobs+' a month';
  var leak=function(t,amt,how,fix){return '<div class="uleak"><div class="uleakh"><b>'+t+'</b><em>'+amt+'<small>/mo</small></em></div><p>'+how+'</p><div class="ufix"><b>We fix it:</b> '+fix+'</div></div>'};
  D.u_leaks=U.month?
    leak('Calls you miss on the job',esc(U.l1),'About <b>'+U.asks+'</b> people reach out a month for '+U.jobs+' '+jobs+'. You miss about 1 in 4 while you work, and most of them call the next name. A text back in seconds wins back half, and half of those book = <b>'+U.c1+' customers a month</b>. Each is worth about <b>'+esc(U.value)+'</b> in their first year.','a text goes out in seconds from your own business number, before they ever call the next name.')+
    leak('Prices that go quiet',esc(U.l2),'About <b>'+U.quiet+'</b> people a month get your price and go quiet. Nobody follows up, so they book whoever does. A follow-up on every price wins back 1 in 10 = <b>'+U.c2+' customers a month</b> at '+esc(U.value)+'.','every price you send gets followed up on days 2, 7 and 14, without you lifting a finger.')+
    leak('No repeat customer system',esc(U.l3),'About '+U.jobs+' '+jobs+' a month and half say yes to texts = a list of about <b>'+U.list+'</b> in year one. 2 texts a month, 3% book = <b>'+U.c3+' extra '+jobs+' a month</b> at '+esc(U.ticket)+'.',R?'every '+job+' gets a rebook text before you\'re back in your truck, so one '+job+' turns into a regular.':'every happy customer gets asked who else needs a '+pro+', and gets a check-back text when it\'s time again.')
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
    ['Your own website, built for your business','Not off the shelf. Your web address, your colors, your photos. Yours looks like the established company in '+D.u_town+', not a side hustle.','$3,000'],
    ['Instant price on your site','Neighbors see your price in seconds instead of waiting on a callback. The '+pro+' who answers first usually gets the '+job+'.','$600'],
    ['Online booking, day and night','They book at 10 PM, straight onto your calendar, while every other '+pro+' is asleep.','$600'],
    ['Your business texting number','A local number just for your business. Your personal phone stays personal.','$300'],
    ['Missed-call text back in seconds','You\'re '+esc(W.busy||'on a job')+'. They get a text back before they ever call the next name on the list.','$600'],
    ['Every price followed up on days 2, 7 and 14','Most people take a few days to decide. You stay in front of them until they say yes.','$1,200'],
    [R?'Rebook text after every '+job:'Referral text after every '+job,R?'The next '+job+' gets booked before you\'re back in your truck.':'Every happy customer gets asked who else needs a '+pro+'.','$600'],
    ['A money report every month','Which calls, prices and bookings came from what we set up. You see exactly what it\'s making you.','$300'],
    ['Also included','Day-before reminders, rating requests after every '+job+', 3 Marketplace listings written for you, and your first batch of door hangers and cards on us.','$1,750'],
    ['Everything in your Kickstart plan','It stays yours. We take the busy work off your plate.','$2,901'],
    ['Your website, number and customer list stay yours','Once setup is paid, if you ever leave, they go with you. No hostage games.','yours']
  ];
  D.u_value=V.map(function(r){return '<div class="vr"><span>'+r[0]+'<small>'+r[1]+'</small></span><em>'+r[2]+'</em></div>'}).join('')+
    '<div class="vr utot"><span>Total value</span><em>$11,851</em></div>';
},
body:'<style>'+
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
'.uoffer .eyebrow{justify-self:center}.uoffer .big{font:800 44px "Plus Jakarta Sans",sans-serif;color:#C83266;line-height:1}'+
'.ubtn{display:block;background:#C83266;color:#fff;text-decoration:none;font:800 17px "Plus Jakarta Sans",sans-serif;padding:16px 20px;border-radius:14px;box-shadow:0 8px 20px rgba(200,50,102,.28)}'+
'.uno{display:block;text-align:center;color:#756b78;font-size:15px;margin-top:6px}'+
'</style>'+
'<header id="top"><img src="/media/pm-mark.png" alt="Phyllena Management"><div class="who"><b>Phyllena Management</b><span>Order confirmed</span></div></header>'+
'{{u_status}}'+
'<section class="hero"><span class="seal"><b>ONE-TIME OFFER</b> {{u_seal}}</span>'+
'<h1>{{u_first}}, your plan gets you customers. Here\'s what it can\'t do while you\'re {{u_busy}}.</h1>'+
'<p>Your plan is everything one person can do by hand, between {{u_jobs}}. But while you\'re working, nobody is answering your phone, chasing your prices or bringing customers back. That\'s where the money goes.</p></section>'+
'<section class="card" style="display:grid;gap:14px">'+
'<div class="ubig"><small>Once your plan gets you to {{u_sched}}, this is what slips out the door every month</small><div class="n">{{u_month}}</div><small>{{u_kept}}</small></div>'+
'<p style="margin:0;font-size:17px">{{u_where}}</p>'+
'<h2 style="margin:4px 0 0">Where it leaks out</h2>'+
'{{u_leaks}}'+
'{{u_visit}}'+
'<p style="margin:0"><b>Hiring someone part-time to answer your phone and chase prices: $1,200+ a month.</b> Our system never takes a day off, never forgets a follow-up and costs $297.</p>'+
'<p class="unote">Estimates on typical numbers, not promises. Your real numbers will be different.</p></section>'+
'<section class="card" style="display:grid;gap:12px"><h2>Picture this</h2>'+
'<p style="margin:0">You finish a {{u_job}}, climb back in your truck, and the next one is already booked. The call you missed an hour ago got a text back and booked for Thursday. The price you sent last week got followed up and said yes. Your evenings are yours again.</p>'+
'<p style="margin:0;font:800 19px \'Plus Jakarta Sans\',sans-serif;color:var(--navy)">You do the work. The system books the next one.</p>'+
'<video src="/media/how-it-works.mp4" poster="/media/how-it-works-poster.jpg" controls playsinline preload="metadata" style="width:100%;border-radius:14px;background:#000;display:block"></video>'+
'<p class="tip" style="text-align:center;margin:0">Watch how it works (1 minute)</p></section>'+
'{{u_found}}'+
'<section class="card" style="display:grid;gap:12px"><h2>What we build for you to beat the competition</h2><p style="margin:0">Every piece has one job: when a neighbor needs a {{u_pro}}, they find you, trust you and book you before anyone else gets a chance.</p><div class="ugot">{{u_value}}</div></section>'+
'<section class="card" style="display:grid;gap:14px">'+
'{{u_cover}}'+
'{{u_zip}}'+
'<div class="uoffer"><span class="eyebrow">One-time offer</span>'+
'<div style="font-weight:700">Total value <s style="color:var(--muted)">$11,851</s></div><div>Setup <s style="color:var(--muted)">$397</s></div><div class="big">$150 today</div>'+
'<div>Your $97 already comes off. The other $150 is due on launch day, with your first $297 month, once your texting number is live. About 3 weeks from now. Not before.</div>'+
'<div style="color:var(--muted);font-size:14px">To turn on texting, the phone carriers need your legal business name and EIN. No EIN? You can register under your own name as the owner. Have it ready on day 1 and we handle the rest.</div>'+
'<div style="color:var(--muted);font-size:14px">Month to month. Cancel anytime. Your $97 only counts toward setup for 14 days. After that, setup is the full $397.</div>'+
'<div class="guar" style="padding:14px 16px;border-radius:14px;border:2px dashed #1f8a5b;text-align:center"><b style="font-size:18px">Our 60-day promise</b><p style="margin:6px 0 0">If your monthly report doesn\'t show at least one booked job from what we set up in your first 60 days of texting being live, your next month is free.</p></div>'+
'<a class="ubtn" href="{{u_yes}}">Yes, do it for me. Pay $150 today</a></div>'+
'<a class="uno" href="{{u_no_url}}">{{u_no}}</a>'+
'<p class="tip" style="text-align:center;margin:0">Either way, your Kickstart plan is yours to keep.</p></section>',
init:function(o){
  var PRO=(o&&o.B&&o.B.u_pro)||'pro';
  var a=document.querySelector('.uno');if(!a||a.getAttribute('href')!=='#done')return;
  a.addEventListener('click',function(e){e.preventDefault();
    var m=document.querySelector('header#top');var box=document.createElement('section');box.className='card';
    box.innerHTML='<h2>You\'re all set. We\'re doing real work on your business right now.</h2><p>We\'re studying your town, your competitors and your prices. We\'re finding the neighbor groups where people ask for a '+PRO+' every week, and the realtors and property managers who need one. Nothing off the shelf. Your plan lands by text and email within 1 business day.</p><p>Add hello@phyllenamanagement.com to your email contacts so it doesn\'t land in junk.</p>';
    var n=m.nextSibling;while(n){var x=n.nextSibling;n.parentNode.removeChild(n);n=x;}
    m.parentNode.appendChild(box);window.scrollTo(0,0);});
}};
