// Graphics for the « patient qui oublie » Reel: renders every overlay frame (1080×1920, transparent PNG).
// node reel_rappels_gfx.cjs <plan.json> <out_dir>
// plan.json is written by make_reel_rappels.py (timeline, words, app screenshots, message text).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [planPath,OUT]=process.argv.slice(2);const plan=JSON.parse(fs.readFileSync(planPath,'utf8'));
const FONTS=path.join(__dirname,'fonts');
const f64=n=>fs.readFileSync(path.join(FONTS,n)).toString('base64');
const img64=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
const html=`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:O;font-weight:600;src:url(data:font/woff2;base64,${f64('Outfit-600-latin.woff2')})}
@font-face{font-family:O;font-weight:800;src:url(data:font/woff2;base64,${f64('Outfit-800-latin.woff2')})}
*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden;font-family:O,sans-serif}
#scene{position:absolute;inset:0}
.cap{position:absolute;left:50px;right:50px;top:250px;text-align:center;font-weight:800;font-size:78px;line-height:1.14;color:#fff;letter-spacing:-1px;word-spacing:14px}
.cap span{display:inline-block;margin:0 4px;-webkit-text-stroke:12px #000;paint-order:stroke fill;text-shadow:0 8px 24px rgba(0,0,0,.55);transition:none}
.cap span.on{color:#FFE14D;transform:scale(1.09)}
.cap span.up{opacity:.0}
.chip{position:absolute;left:50%;transform:translateX(-50%);top:150px;background:#fff;color:#111;font-weight:800;font-size:40px;padding:14px 30px;border-radius:99px;box-shadow:0 10px 30px rgba(0,0,0,.35);white-space:nowrap}
.chip b{color:#E5484D}
.ia{position:absolute;left:36px;bottom:470px;font-weight:600;font-size:26px;color:rgba(255,255,255,.85);background:rgba(0,0,0,.35);padding:8px 16px;border-radius:10px}
.phone{position:absolute;width:640px;height:1385px;left:220px;top:500px;border-radius:84px;background:#0b0b0b;padding:20px;box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 0 3px #2a2a2a}
.phone .scr{position:relative;width:100%;height:100%;border-radius:66px;overflow:hidden;background:#fff}
.phone img{position:absolute;left:0;top:0;width:100%;height:100%}
.tap{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:8px solid #FFE14D;background:rgba(255,225,77,.25)}
.ring{position:absolute;border:7px solid #FFE14D;border-radius:22px;box-shadow:0 0 0 9999px rgba(0,0,0,.35)}
.bub{position:absolute;left:90px;right:90px;background:#DCF8C6;color:#111;border-radius:28px 28px 28px 6px;padding:26px 30px;font-weight:600;font-size:34px;line-height:1.3;box-shadow:0 20px 50px rgba(0,0,0,.4)}
.bub small{display:block;color:#128C7E;font-weight:800;font-size:28px;margin-bottom:6px}
.notif{position:absolute;left:60px;right:60px;background:rgba(250,250,250,.97);color:#111;border-radius:34px;padding:24px 28px;display:flex;gap:22px;align-items:flex-start;box-shadow:0 24px 60px rgba(0,0,0,.45)}
.notif i{flex:none;width:74px;height:74px;border-radius:18px;background:#25D366;display:grid;place-items:center}
.notif b{font-weight:800;font-size:32px;display:block}.notif p{font-weight:600;font-size:29px;line-height:1.28;color:#333;margin-top:4px}
.count{position:absolute;left:150px;right:150px;background:#111;color:#fff;border-radius:36px;padding:30px 34px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5);border:4px solid #FFE14D}
.count small{display:block;font-weight:600;font-size:34px;opacity:.85}.count b{display:block;font-weight:800;font-size:150px;line-height:1;color:#FFE14D}
.end{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 30%,#1d2b2a,#050707 70%);color:#fff;text-align:center}
.end .logo{width:170px;height:170px;border-radius:44px;background:#fff;margin:0 auto;display:grid;place-items:center}
.end h1{font-weight:800;font-size:96px;letter-spacing:-2px;margin-top:34px}.end h2{font-weight:600;font-size:46px;opacity:.9;margin-top:14px}
.end .gift{display:inline-block;margin-top:70px;background:#FFE14D;color:#111;font-weight:800;font-size:56px;padding:22px 44px;border-radius:99px}
.end .url{font-weight:800;font-size:72px;margin-top:40px}
.end .share{font-weight:600;font-size:42px;margin:80px 90px 0;line-height:1.3;opacity:.95}
.bg{position:absolute;inset:0;background-size:cover;background-position:center;filter:blur(26px) brightness(.45);transform:scale(1.15)}
</style></head><body><div id="scene"></div></body></html>`;

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return 1-Math.pow(1-x,3)};
const back=x=>{x=clamp(x,0,1);const c=1.6;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const TOOTH='<svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linejoin="round"><path d="M7.5 3.5c-2.5 0-4 1.8-4 4.3 0 2.4 1 3.6 1.5 6 .5 2.5.7 6.7 2.5 6.7s1.5-4.5 4.5-4.5 2.7 4.5 4.5 4.5 2-4.2 2.5-6.7c.5-2.4 1.5-3.6 1.5-6 0-2.5-1.5-4.3-4-4.3-1.8 0-2.8 1-4.5 1s-2.7-1-4.5-1z"/></svg>';

function frame(t){
 const P=plan,h=[];
 // which segment
 const seg=P.segs.find(s=>t>=s.a&&t<s.b)||P.segs[P.segs.length-1],u=t-seg.a;
 if(seg.kind==='phone'){
  h.push(`<div class="bg" style="background-image:url({{bg}})"></div>`);
  const sw=t<P.phone.swap;const y=500+ (1-ease(u/0.35))*1400;
  const zoom=1+0.04*clamp(u/2.8,0,1);
  let inner=`<img src="{{agenda}}">`;
  if(!sw){const k=ease((t-P.phone.swap)/0.3);inner=`<img src="{{agenda}}"><img src="{{rappels}}" style="transform:translateY(${(1-k)*100}%)">`}
  // tap on Rappels
  const W=600,H=1345;
  if(sw&&t>P.phone.tap1-0.15){const k=clamp((t-P.phone.tap1+0.15)/0.45,0,1);const b=P.btnRappels;inner+=`<div class="tap" style="left:${b.x*W}px;top:${b.y*H}px;transform:scale(${0.5+k});opacity:${1-k*0.7}"></div>`}
  if(!sw&&t>P.phone.swap+0.3){const b=P.btnWa;const bw=b.w*W+20,bh=b.h*H+20;inner+=`<div class="ring" style="left:${b.x*W-bw/2}px;top:${b.y*H-bh/2}px;width:${bw}px;height:${bh}px"></div>`;
   if(t>P.phone.tap2-0.15){const k=clamp((t-P.phone.tap2+0.15)/0.45,0,1);inner+=`<div class="tap" style="left:${b.x*W}px;top:${b.y*H}px;transform:scale(${0.5+k});opacity:${1-k*0.7}"></div>`}}
  h.push(`<div class="phone" style="top:${y}px;transform:scale(${zoom})"><div class="scr">${inner}</div></div>`);
  if(t>P.phone.bubble){const k=back((t-P.phone.bubble)/0.35);h.push(`<div class="bub" style="top:1250px;transform:scale(${0.6+0.4*k});opacity:${clamp(k,0,1)};transform-origin:20% 100%"><small>WhatsApp · déjà écrit ✅</small>${esc(P.msg)}</div>`)}
 }
 if(seg.kind==='end'){
  const k=ease(u/0.45),k2=back((u-0.25)/0.45),k3=ease((u-0.6)/0.4);
  h.push(`<div class="end" style="opacity:${k}"><div style="padding-top:330px;transform:translateY(${(1-k)*60}px)">
   <div class="logo" style="transform:scale(${0.6+0.4*clamp(k2,0,1.2)})">${TOOTH}</div><h1>DentaGest DZ</h1><h2>Les rappels WhatsApp en 1 touche</h2>
   <div class="gift" style="transform:scale(${clamp(k2,0,1.2)})">🎁 7 jours gratuits</div><div class="url">dentagestdz.com</div>
   <div class="share" style="opacity:${k3}">📲 Envoyez-la au confrère<br>dont les patients oublient</div></div></div>`);
 }
 // chips, notification, counter
 for(const c of P.chips){if(t>=c.a&&t<c.b){const k=back((t-c.a)/0.3);h.push(`<div class="chip" style="transform:translateX(-50%) scale(${clamp(k,0,1.2)});top:${c.top||150}px">${c.html}</div>`)}}
 if(P.notif&&t>=P.notif.a&&t<P.notif.b){const k=ease((t-P.notif.a)/0.35),o=1-ease((t-P.notif.b+0.3)/0.3);h.push(`<div class="notif" style="top:${560-(1-k)*260}px;opacity:${Math.min(k,o)}"><i>${TOOTH.replace(/#111/g,'#fff').replace('width="110" height="110"','width="48" height="48"')}</i><div><b>WhatsApp · Cabinet El Amel</b><p>${esc(P.notif.text)}</p></div></div>`)}
 if(P.counter&&t>=P.counter.a&&t<P.counter.b){const k=back((t-P.counter.a)/0.35);const n=t<P.counter.a+0.55?3:t<P.counter.a+0.75?2:t<P.counter.a+0.95?1:0;
  h.push(`<div class="count" style="top:1040px;transform:scale(${clamp(k,0,1.2)})"><small>Rendez-vous oubliés cette semaine</small><b>${n}</b></div>`)}
 // AI label on presenter shots
 if(seg.kind==='clip')h.push(`<div class="ia">Vidéo réalisée avec l’IA</div>`);
 // captions
 const ch=P.chunks.find(c=>t>=c.a&&t<c.b);
 if(ch){const pop=back((t-ch.a)/0.22);h.push(`<div class="cap" style="transform:scale(${0.85+0.15*clamp(pop,0,1.1)})">`+ch.words.map(w=>`<span class="${t>=w.s&&t<w.e+0.05?'on':(w.s>t+0.02&&ch.reveal?'up':'')}">${esc(w.w)}</span>`).join(' ')+'</div>')}
 return h.join('');
}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
 const imgs={bg:plan.bgImg,agenda:plan.agendaImg,rappels:plan.rappelsImg};
 for(const [k,f] of Object.entries(imgs)){const d='data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(f).toString('base64');
  await p.evaluate(async([k,d])=>{window.U=window.U||{};const bl=await (await fetch(d)).blob();window.U[k]=URL.createObjectURL(bl)},[k,d])}
 const N=Math.round(plan.total*plan.fps);
 for(let i=0;i<N;i++){const t=i/plan.fps;await p.evaluate(async h=>{const sc=document.getElementById('scene');sc.innerHTML=h.replace(/\{\{(\w+)\}\}/g,(_,k)=>window.U[k]);await Promise.all([...sc.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})))},frame(t));
  await p.screenshot({path:path.join(OUT,String(i).padStart(5,'0')+'.png'),omitBackground:true})}
 await b.close();console.log('frames',N)})();
