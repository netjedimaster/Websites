// Upgrade page right after a $97 buy, for every trade (Bo 12/3): one-time offer for the done-for-you service while the plan is built.
// D.pending = true while the plan is still being researched (free score buyers). D.sx carries the trade words (api/_score.js).
window.TRADE={v2:true,title:"{{first}}, one more thing",defaults:{},
prepare:function(D){
  var X=D.sx||{},W=X.words||{},esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var pro=esc(W.pro||'pro'),job=esc(W.job||'job');
  D.u_pro=pro;D.u_job=job;D.u_jobs=esc(W.jobs||'jobs');D.u_town=esc(D.town||'your town');D.u_first=esc(D.first||'');
  var K=D.plan_key||'';
  D.u_yes='/api/checkout?b='+encodeURIComponent(D.slug)+'&o=setup';
  D.u_status=D.pending
    ?'<div class="ustat"><b>Payment received.</b> We\'re studying your business, your town and your competition now. Your plan lands by text and email within 1 business day.</div>'
    :'<div class="ustat"><b>Payment received. Your plan is ready.</b> <a href="/p/'+encodeURIComponent(D.slug)+(K?'?k='+K:'')+'">Open my plan</a></div>';
  D.u_seal=D.pending?'While your plan is being built':'Your $97 counts toward setup';
  D.u_next=X.repeat?'offered their next visit':'asked who else needs a '+pro;
  D.u_no=D.pending?'No thanks, I\'ll wait for my plan':'No thanks, open my plan';
  // No thanks: open their plan page (it shows "being built" until the plan lands). Without the private code, show a thank-you here instead.
  D.u_no_url=K?'/p/'+encodeURIComponent(D.slug)+'?k='+K:'#done';
  // What the service is worth to them, from their own going price.
  var F=X.full||{},kept=+String(F.kept||'').replace(/[^\d]/g,'')||0,money=function(n){return '$'+Math.round(n).toLocaleString('en-US')};
  var lines=[];
  if(kept>0){
    if(X.repeat){var per=+(String(W.yearly||'').match(/\d+/)||[26])[0],one=esc(String(W.place||'homes').replace(/s$/,''));
      lines.push('<div class="umrow"><b>'+money(per*kept)+'</b><span>What one new regular '+one+' is worth to you in a year ('+esc(W.yearly||per+' '+W.jobs)+').</span></div>');}
    lines.push('<div class="umrow"><b>'+money(52*kept)+'</b><span>What you lose in a year if just one missed call a week was a '+job+' that went to the next '+pro+'.</span></div>');
    lines.push('<div class="umrow"><b>'+(kept>=297?'1 '+job:Math.ceil(297/kept)+' '+esc(W.jobs||'jobs'))+'</b><span>'+(kept>=297?'One '+job+' pays for more than a whole month of the service.':'That\'s all it takes each month to cover the service. Everything after that is yours.')+'</span></div>');
  }
  D.u_money=lines.length?'<section class="card" style="display:grid;gap:12px"><h2>What it\'s worth to you</h2><p style="margin:0">Using your own price of '+esc(F.mid||'')+' a '+job+', after supplies and gas:</p>'+lines.join('')+'<p style="margin:0"><b>Hiring someone part-time to answer your phone and chase prices: $1,200+ a month.</b> Our system never takes a day off, never forgets a follow-up and costs $297.</p><p style="margin:0;font-size:13px;color:var(--muted,#756b78)">Estimates on typical numbers, not promises. Your real numbers will be different.</p></section>':'';
  var R=X.repeat;
  var V=[
    ['Your own website, built for your business','Not off the shelf. Your web address, your colors, your photos. Yours looks like the established company in '+D.u_town+', not a side hustle.','$3,000'],
    ['Instant price on your site','Neighbors see your price in seconds instead of waiting on a callback. The '+pro+' who answers first usually gets the '+job+'.','$600'],
    ['Online booking, day and night','They book at 10 PM, straight onto your calendar, while every other '+pro+' is asleep.','$600'],
    ['Your business texting number','A local number just for your business. Your personal phone stays personal.','$300'],
    ['Missed-call text back in seconds','You\'re '+esc(W.busy||'on a job')+'. They get a text back before they ever call the next name on the list.','$600'],
    ['Every price followed up on days 2, 7 and 14','Most people take a few days to decide. You stay in front of them until they say yes, without lifting a finger.','$1,200'],
    ['A reminder the day before every '+job,'No locked doors, no no-shows, no wasted gas.','$300'],
    [R?'Rebook text after every '+job:'Referral text after every '+job, R?'The next '+job+' gets booked before you\'re back in your truck, so one '+job+' turns into a regular customer.':'Every happy customer gets asked who else needs a '+pro+', so one '+job+' turns into the next.','$600'],
    ['Rating requests after every '+job,'The ratings that put you ahead of the names neighbors find first.','$600'],
    ['3 Marketplace listings written for you','Title, description, price and photo order, ready to paste, plus a weekly reminder to renew so you stay at the top.','$450'],
    ['Custom door hangers and cards','Designed with your name and best work, printed and shipped to you. Your first batch is on us.','$400'],
    ['A money report every month','Which calls, prices and bookings came from what we set up. You see exactly what it\'s making you.','$300'],
    ['Everything in your Kickstart plan','It stays yours. We take the busy work off your plate.','$2,901'],
    ['Your website, number and customer list stay yours','Once setup is paid, if you ever leave, they go with you. No hostage games.','yours']
  ];
  D.u_value=V.map(function(r){return '<div class="vr"><span>'+r[0]+'<small>'+r[1]+'</small></span><em>'+r[2]+'</em></div>'}).join('')+
    '<div class="vr utot"><span>Total value</span><em>$11,851</em></div>';
},
body:'<style>'+
'.ustat{background:#e7f5ee;color:#1f5a3f;border-radius:14px;padding:12px 14px;font-size:15px}.ustat a{color:#1f8a5b;font-weight:800}'+
'.uloop{display:grid;gap:8px;margin:0;padding:0;list-style:none}.uloop li{background:#fbf4f7;border-radius:12px;padding:10px 12px;font-size:15px}'+
'.ugot{display:grid;gap:0}.ugot .vr{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #efe3e9;padding:10px 0}.ugot .vr small{display:block;color:#756b78;font-size:13px}.ugot .vr em{font-style:normal;font-weight:800;color:#C83266;white-space:nowrap}'+
'.uoffer{border:2px solid #C83266;border-radius:20px;padding:18px;display:grid;gap:10px;text-align:center;background:#fff}'+
'.uoffer .eyebrow{justify-self:center}.uoffer .big{font:800 44px "Plus Jakarta Sans",sans-serif;color:#C83266;line-height:1}'+
'.ubtn{display:block;background:#C83266;color:#fff;text-decoration:none;font:800 17px "Plus Jakarta Sans",sans-serif;padding:16px 20px;border-radius:14px;box-shadow:0 8px 20px rgba(200,50,102,.28)}'+
'.umrow{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;background:#fbf4f7;border-radius:12px;padding:12px 14px}.umrow b{font:800 24px "Plus Jakarta Sans",sans-serif;color:#C83266;white-space:nowrap}.umrow span{font-size:15px}'+
'.ugot .utot{border-top:2px solid #C83266;font-weight:800;font-size:18px}.ugot .utot em{font-size:22px}'+
'.uno{display:block;text-align:center;color:#756b78;font-size:15px;margin-top:6px}'+
'</style>'+
'<header id="top"><img src="/media/pm-mark.png" alt="Phyllena Management"><div class="who"><b>Phyllena Management</b><span>Order confirmed</span></div></header>'+
'{{u_status}}'+
'<section class="hero"><span class="seal"><b>ONE-TIME OFFER</b> {{u_seal}}</span>'+
'<h1>{{u_first}}, you\'re in. Now here\'s what we didn\'t show you.</h1>'+
'<p class="promise">Your plan is the surface.</p>'+
'<p>It\'s what one person can do by hand, a little at a time, between jobs.</p></section>'+
'<section class="card" style="display:grid;gap:14px">'+
'<p>Our done-for-you service takes those same moves and multiplies them with our own system. Every missed call gets a text back in seconds. Every price you send gets followed up. Every one-time customer gets asked to come back. It all runs while you\'re on the job, so you spend less time on your phone, keep more of every dollar, and get to do what you do best.</p>'+
'<p style="font:800 20px \'Plus Jakarta Sans\',sans-serif;color:var(--navy);margin:0">Don\'t believe me? Let me show you.</p>'+
'<video src="/media/how-it-works.mp4" poster="/media/how-it-works-poster.jpg" controls playsinline preload="metadata" style="width:100%;border-radius:14px;background:#000;display:block"></video>'+
'<p class="tip" style="text-align:center;margin:0">Watch how it works (1 minute)</p>'+
'<b style="font-family:var(--display);color:var(--navy);font-size:18px">One system, not a pile of tools</b>'+
'<ul class="uloop">'+
'<li><b>They find you</b> on your own website, a door hanger or a neighbor\'s referral.</li>'+
'<li><b>They call and you miss it?</b> They get a text back in seconds.</li>'+
'<li><b>They ask for a price?</b> It goes out by text and follows up on days 2, 7 and 14.</li>'+
'<li><b>They book</b> on your site, even at 10 PM, straight onto your calendar.</li>'+
'<li><b>The day before,</b> they get a reminder. You never show up to a locked door.</li>'+
'<li><b>After the {{u_job}},</b> they\'re asked for a rating and {{u_next}}.</li>'+
'<li><b>Their rating</b> brings the next neighbor, and the loop starts again.</li></ul>'+
'<p style="margin:0"><b>You do the work. The system books the next one.</b></p></section>'+
'{{u_money}}'+
'<section class="card" style="display:grid;gap:12px"><h2>What we build for you to beat the competition</h2><p style="margin:0">Every piece is built for one job: so when a neighbor needs a {{u_pro}}, they find you, trust you and book you before anyone else gets a chance.</p><div class="ugot">{{u_value}}</div></section>'+
'<section class="card" style="display:grid;gap:14px">'+
'<div class="guar" style="padding:14px 16px;border-radius:14px;border:2px dashed #1f8a5b;text-align:center"><b style="font-size:18px">Our 60-day promise</b><p>If your monthly report doesn\'t show at least one booked job from what we set up in your first 60 days of texting being live, your next month is free.</p></div>'+
'<p class="warn"><b>We only take one {{u_pro}} in each ZIP code for this service.</b> Once your ZIP is taken, the next {{u_pro}} goes on the waiting list.</p>'+
'<div class="uoffer"><span class="eyebrow">One-time offer</span>'+
'<div style="font-weight:700">Total value <s style="color:var(--muted)">$11,851</s></div><div>Setup <s style="color:var(--muted)">$397</s></div><div class="big">$150 today</div>'+
'<div>Your $97 already comes off. The other $150 is due on launch day, with your first $297 month, once your texting number is live. About 3 weeks from now. Not before.</div>'+
'<div style="color:var(--muted);font-size:14px">To turn on texting, the phone carriers need your legal business name and EIN. No EIN? You can register under your own name as the owner. Have it ready on day 1 and we handle the rest.</div>'+
'<div style="color:var(--muted);font-size:14px">Month to month. Cancel anytime. Your $97 only counts toward setup for 14 days. After that, setup is the full $397.</div>'+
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
