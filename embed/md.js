/* Phyllena Management homepage: Marketplace Domination $27 section. Mount: PMMD.mount(el), or auto-mounts into #pm-md */
(function(){
var B='https://go.phyllenamanagement.com/embed/md/';
var CSS=`.pmmd{color-scheme:light;font-family:Manrope,system-ui,sans-serif;color:#173663;background:linear-gradient(180deg,#f3f4f8,#eef0f6);padding:72px 0 84px;overflow:hidden}
.pmmd *{box-sizing:border-box;margin:0}
.pmmd .w{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center;padding:0 28px}
.pmmd .pill{display:inline-block;background:#C83266;color:#fff;font:800 13px 'Plus Jakarta Sans',sans-serif;letter-spacing:.12em;padding:9px 16px;border-radius:99px}
.pmmd h2{font:800 50px/1.06 'Plus Jakarta Sans',sans-serif;letter-spacing:-.02em;margin:20px 0 18px;color:#173663}
.pmmd h2 span{color:#C83266;background:linear-gradient(transparent 62%,#ffe27a 62%)}
.pmmd .lede{font-size:19px;line-height:1.55;color:#3d4f73;max-width:560px}
.pmmd .lede b{color:#173663}
.pmmd .four{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:28px 0}
.pmmd .t{background:#fff;border-radius:16px;padding:16px 16px 16px 60px;position:relative;box-shadow:0 6px 18px rgba(23,54,99,.07);font:700 16px/1.35 'Plus Jakarta Sans',sans-serif}
.pmmd .t i{position:absolute;left:16px;top:15px;width:32px;height:32px;border-radius:50%;background:#173663;color:#fff;font-style:normal;display:grid;place-items:center;font-size:15px}
.pmmd .t small{display:block;font:500 13.5px Manrope,sans-serif;color:#5c6b88;margin-top:3px}
.pmmd .price{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 16px;margin-bottom:18px}
.pmmd .price b{font:800 44px 'Plus Jakarta Sans',sans-serif}
.pmmd .price s{color:#8b94a8;font-size:17px}
.pmmd .btn{display:inline-flex;align-items:center;gap:10px;background:#C83266;color:#fff;text-decoration:none;font:800 20px 'Plus Jakarta Sans',sans-serif;padding:20px 34px;border-radius:99px;box-shadow:0 12px 28px rgba(200,50,102,.35);transition:transform .15s}
.pmmd .btn:hover{transform:translateY(-2px)}
.pmmd .under{font-size:14.5px;color:#5c6b88;margin-top:12px}
.pmmd .vis{position:relative;height:700px}
.pmmd .photo{position:absolute;right:0;top:60px;width:420px;height:560px;border-radius:28px;overflow:hidden;box-shadow:0 20px 50px rgba(23,54,99,.18);background:#dfe3ea}
.pmmd .photo video{width:100%;height:100%;object-fit:cover;display:block}
.pmmd .phone{position:absolute;left:0;top:70px;width:270px;border-radius:38px;background:#111;padding:10px;box-shadow:0 30px 60px rgba(10,20,40,.35);z-index:2}
.pmmd .phone img{width:100%;border-radius:30px;display:block}
.pmmd .toast{position:absolute;z-index:3;background:#fff;border-radius:16px;padding:12px 16px 12px 52px;box-shadow:0 14px 34px rgba(10,20,40,.22);font:700 15px 'Plus Jakarta Sans',sans-serif;min-width:250px;opacity:0;transform:translateX(40px)}
.pmmd .toast:before{content:'\\01F514';position:absolute;left:14px;top:12px;font-size:22px}
.pmmd .toast small{display:block;font:600 13px Manrope,sans-serif;color:#5c6b88}
.pmmd .toast em{font-style:normal;color:#18a058}
.pmmd .t1{right:-10px;top:250px}.pmmd .t2{right:30px;top:360px}.pmmd .t3{right:-20px;top:470px}
.pmmd .money{position:absolute;z-index:3;right:20px;bottom:10px;background:#173663;color:#fff;border-radius:18px;padding:16px 22px;font:800 24px 'Plus Jakarta Sans',sans-serif;box-shadow:0 16px 36px rgba(23,54,99,.35)}
.pmmd .money small{display:block;font:600 13px Manrope,sans-serif;color:#b9c6e0;letter-spacing:.08em;text-transform:uppercase}
.pmmd .money span{color:#7ee2a8}
.pmmd .cap{position:absolute;left:10px;bottom:0;font-size:12px;color:#8b94a8}
.pmmd.go .toast{animation:pmmdIn 9s infinite}
.pmmd.go .t2{animation-delay:.9s}.pmmd.go .t3{animation-delay:1.8s}
.pmmd.go .money{animation:pmmdPop 9s infinite;animation-delay:2.6s}
@keyframes pmmdIn{0%{opacity:0;transform:translateX(40px)}6%,82%{opacity:1;transform:none}92%,100%{opacity:0;transform:translateX(40px)}}
@keyframes pmmdPop{0%,100%{transform:scale(1)}4%{transform:scale(1.08)}8%{transform:scale(1)}}
.pmmd .chat{position:absolute;z-index:4;left:-14px;top:0;width:290px;background:#fff;border-radius:18px;padding:12px;box-shadow:0 16px 36px rgba(10,20,40,.22);opacity:0;transform:translateY(-14px)}
.pmmd .chat .tag{display:inline-block;background:#e8f7ee;color:#18a058;font:800 10.5px 'Plus Jakarta Sans',sans-serif;letter-spacing:.08em;padding:4px 8px;border-radius:99px;margin-bottom:8px}
.pmmd .chat p{font:600 13.5px/1.35 Manrope,sans-serif;padding:8px 12px;border-radius:16px;max-width:88%}
.pmmd .chat .in{background:#eef0f4;color:#1c2333;border-bottom-left-radius:4px;margin-bottom:6px}
.pmmd .chat .out{background:#0866ff;color:#fff;margin-left:auto;border-bottom-right-radius:4px}
.pmmd .chat u{color:#fff}
.pmmd.go .chat{animation:pmmdDrop 9s infinite;animation-delay:.2s}
@keyframes pmmdDrop{0%{opacity:0;transform:translateY(-14px)}5%,85%{opacity:1;transform:none}93%,100%{opacity:0;transform:translateY(-14px)}}
.pmmd .phone{top:150px}
@media (prefers-reduced-motion:reduce){.pmmd .chat{opacity:1;transform:none;animation:none!important}}
@media (prefers-reduced-motion:reduce){.pmmd .toast{opacity:1;transform:none;animation:none!important}}
@media (max-width:960px){.pmmd{padding:52px 0 60px}.pmmd .w{grid-template-columns:1fr;gap:34px;padding:0 18px}.pmmd h2{font-size:36px}.pmmd .lede{font-size:17px}
.pmmd .four{grid-template-columns:1fr}.pmmd .price b{font-size:38px}.pmmd .btn{width:100%;justify-content:center}
.pmmd .vis{height:600px;max-width:420px;margin:0 auto;width:100%}.pmmd .photo{width:78%;height:440px;top:90px}.pmmd .phone{width:205px;top:140px;border-radius:30px;padding:8px}.pmmd .phone img{border-radius:23px}
.pmmd .toast{min-width:0;width:205px;font-size:13.5px;padding:10px 12px 10px 44px}.pmmd .toast:before{left:11px;font-size:19px}.pmmd .toast small{font-size:12px}
.pmmd .chat{width:260px;left:-4px}.pmmd .t1{right:-4px;top:250px}.pmmd .t2{right:-4px;top:340px}.pmmd .t3{display:none}.pmmd .money{right:6px;bottom:24px;font-size:20px;padding:13px 18px}}`;
var HTML=`<div class="w"><div>
<span class="pill">NEW &middot; SELL ON MARKETPLACE?</span>
<h2>5 guys answered the same ad. <span>The first one got the job.</span></h2>
<p class="lede">Make it you. We turn your Marketplace ad into <b>your own booking app</b>. Customers pick the job, the day and the time, and book you in 20 seconds. <b>Every message gets answered for you, even while you're up a ladder.</b></p>
<div class="four">
<div class="t"><i>1</i>Writes your listing<small>so they stop scrolling</small></div>
<div class="t"><i>2</i>Before + after in one photo<small>proof they can't ignore</small></div>
<div class="t"><i>3</i>A 15-second video ad<small>made from your own jobs</small></div>
<div class="t"><i>4</i>Answers &ldquo;Is this still available?&rdquo; for you<small>automatically, with your booking link</small></div>
</div>
<div class="price"><b>$27 one time</b><s>A developer charges $3,000+</s></div>
<a class="btn" href="mailto:hello@phyllenamanagement.com?subject=Build%20my%20booking%20app&amp;body=Here%20is%20my%20Marketplace%20ad%20link%3A%20">Build my app &rarr;</a>
<p class="under">Send us your ad link. We build it from your ad, and you try it before you pay. No monthly fee.</p>
</div>
<div class="vis" aria-hidden="true">
<div class="photo"><video src="${B}ladder.mp4" poster="${B}ladder.jpg" autoplay muted loop playsinline preload="metadata"></video></div>
<div class="chat"><span class="tag">AUTO-REPLY &middot; ANSWERED IN 1 MIN</span><p class="in">Is this still available?</p><p class="out">Yes! Hole patch from $150, same day. Pick your time and save 5%: <u>booktoppro.com/benjamin</u></p></div>
<div class="phone"><img src="${B}app.jpg" alt="" loading="lazy"></div>
<div class="toast t1">New booking: Hole patch<small>Tue 10 AM &middot; Winter Park &middot; <em>$143</em></small></div>
<div class="toast t2">New booking: Ceiling repair<small>Wed 2 PM &middot; Maitland &middot; <em>$428</em></small></div>
<div class="toast t3">New booking: Wall repair<small>Thu 8 AM &middot; Orlando &middot; <em>$275</em></small></div>
<div class="money"><small>Your week</small><span>$1,250</span> booked</div>
<div class="cap">Sample app</div>
</div></div>`;
function mount(el){if(!el||el.dataset.pmmd)return;el.dataset.pmmd=1;el.classList.add('pmmd');el.innerHTML='<style>'+CSS+'</style>'+HTML;
var go=function(){el.classList.add('go');var v=el.querySelector('video');if(v){v.muted=true;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){})}};
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){go();io.disconnect()}})},{threshold:.25});io.observe(el)}else go();}
window.PMMD={mount:mount};
function auto(){var el=document.getElementById('pm-md');if(el)mount(el)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',auto);else auto();
var tries=0,iv=setInterval(function(){auto();if(++tries>40)clearInterval(iv)},250);
})();
