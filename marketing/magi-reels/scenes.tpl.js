/* DentaGest — Reels MAGI-2 (moteur majed-video) : plan IA en accroche → vraie appli dans un téléphone → carte de fin */
const CFG=/*CFG*/{};
const D=CFG.D, TZ=CFG.TZ||0;
SCENES=[{s:0,e:D,m:R_FULL},{s:D,e:99,m:R_OFF,nocap:true}];
CFG.screens.forEach(s=>{BR_NEED[s.img]=[1,1]});
const OF=(w,s)=>w+' '+s+'px Outfit';
function lt(s,x,y,size,col,al,w,stroke){X.save();X.font=OF(w||800,size);X.textAlign=al||'center';X.textBaseline='middle';X.direction='ltr';
  if(stroke){X.lineJoin='round';X.lineWidth=stroke;X.strokeStyle='#000';X.strokeText(s,x,y);} X.fillStyle=col;X.fillText(s,x,y);X.restore();}
function pill(lines,y,t0,t1,t,opt){ if(t<t0||t>t1) return; opt=opt||{}; const k=back(pr(t,t0,t0+0.25)), o=1-pr(t,t1-0.25,t1), fs=opt.size||56, lh=fs*1.2;
  X.save(); X.font=OF(800,fs); const w=Math.min(1020,Math.max(...lines.map(l=>X.measureText(l).width))+70), h=lines.length*lh+36;
  X.globalAlpha=Math.min(1,k)*o; X.translate(540,y); X.scale(0.85+0.15*k,0.85+0.15*k);
  sh(40,14,0.45); X.fillStyle=opt.bg||'#FFFFFF'; rr(-w/2,-h/2,w,h,28); X.fill(); nsh();
  lines.forEach((l,i)=>lt(l,0,-h/2+18+lh*i+lh/2,fs,opt.ink||'#111','center',800)); X.restore(); }
const _pb=preloadBroll; preloadBroll=function(){ return Promise.all([_pb(),...['600','700','800','900'].map(w=>document.fonts.load(w+' 60px Outfit','POV ÉÀ’ 123'))]); };

/* 1) HOOK sur le plan IA */
function hook(t){ if(t>D) return; if(CFG.hook.length) pill(CFG.hook,260,-1,D-0.05,t);
  if(TZ&&t>=TZ&&t<TZ+0.14){ X.save(); X.globalAlpha=0.85*(1-pr(t,TZ,TZ+0.14)); X.fillStyle='#FFFFFF'; X.fillRect(0,0,1080,1920); X.restore(); } }


/* écran d'ordinateur (portable) pour les captures PC 1440×900 */
const LP={w:1020,x:30,y:640};LP.h=Math.round(LP.w*900/1440);
function laptop(im,yy,z,a,f,k){ const cx=540,cy=yy+LP.h/2; f=f||[.5,.5]; k=k||0; const fx=LP.x+f[0]*LP.w,fy=yy+f[1]*LP.h; X.save(); X.globalAlpha=a; X.translate(cx,cy+60*k); X.scale(z,z); X.translate(-(cx+(fx-cx)*k),-(cy+(fy-cy)*k));
  const b=16,x=LP.x,y=yy,w=LP.w,h=LP.h; sh(70,28,0.5); X.fillStyle='#16181A'; rr(x-b,y-b,w+2*b,h+2*b+10,26); X.fill(); nsh();
  X.save(); rr(x,y,w,h,8); X.clip(); X.fillStyle='#F2F4F3'; X.fillRect(x,y,w,h); if(im) X.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,x,y,w,h); X.restore();
  const g=X.createLinearGradient(0,y+h+b+10,0,y+h+b+52); g.addColorStop(0,'#C9CDD2'); g.addColorStop(1,'#7D848B'); X.fillStyle=g;
  X.beginPath(); X.moveTo(x-b-40,y+h+b+10); X.lineTo(x+w+b+40,y+h+b+10); X.lineTo(x+w+b+10,y+h+b+46); X.lineTo(x-b-10,y+h+b+46); X.closePath(); X.fill();
  X.fillStyle='#5E656C'; rr(cx-90,y+h+b+10,180,12,6); X.fill(); X.restore(); }
/* 2) La vraie appli dans un téléphone, écran par écran, avec le « tap » */
const SW=1170,SH=1992,PH_H=1360,PH_W=Math.round(PH_H/(SH/SW)),PH={x:Math.round(540-PH_W/2),y:450,w:PH_W,h:PH_H,r:Math.round(PH_W*0.16)};
const SEG=[];{let t=D;CFG.screens.forEach(s=>{SEG.push({...s,s:t,e:t+s.dur});t+=s.dur;});}
function appBg(t){ const tz=CFG.tzApp&&t<TZ; if(t<D&&!tz) return; const a=tz?1:ease(pr(t,D,D+0.25)); X.save(); X.globalAlpha=a;
  const g=X.createRadialGradient(540,900,100,540,900,1300); g.addColorStop(0,'#1d2a27'); g.addColorStop(1,BG); X.fillStyle=g; X.fillRect(0,0,1080,1920);
  X.globalAlpha=a*0.07; X.fillStyle='#FFD23F'; for(let i=0;i<14;i++){const x=(i*173+t*22)%1180-50,y=(i*331)%1900; X.beginPath(); X.arc(x,y,3+(i%4),0,7); X.fill();} X.restore(); }
SCENE_LIST.push(['appBg',appBg]);
function appScene(t){ const sg=SEG.find(s=>t>=s.s&&t<s.e)||(t>=D&&t<VEND?SEG[SEG.length-1]:null); if(!sg||t<D||t>=VEND) return;
  const im=brFrame(sg.img,0,1); if(!im) return; const first=sg===SEG[0], last=sg===SEG[SEG.length-1];
  const a=(first?ease(pr(t,D,D+0.3)):1)*(last?1-pr(t,VEND-0.15,VEND):1);
  if(sg.pc){ const yy=LP.y+(first?(1-ease(pr(t,D,D+0.38)))*560:0), sw=first?1:ease(pr(t,sg.s,sg.s+0.3)), k=ease(pr(t,sg.s+0.45,sg.s+1.5)), z=1+0.95*k+0.05*pr(t,sg.s+1.5,sg.e);
    laptop(im,yy+(1-sw)*120,z,a*sw,sg.f,k);
  } else {
  const yy=PH.y+(first?(1-ease(pr(t,D,D+0.38)))*560:0), bz=Math.round(PH.w*0.032), Rr={x:PH.x+bz,y:yy+bz,w:PH.w-2*bz,h:PH.h-2*bz,r:PH.r-bz};
  X.save(); X.globalAlpha=a; sh(70,28,0.5); X.fillStyle='#111'; rr(PH.x,yy,PH.w,PH.h,PH.r); X.fill(); nsh();
  X.save(); rr(Rr.x,Rr.y,Rr.w,Rr.h,Rr.r); X.clip(); const iw=im.naturalWidth,ih=im.naturalHeight,sc=Rr.w/iw,dw=iw*sc,dh=ih*sc,dx=Rr.x,dy=Rr.y;
  const sw=first?1:ease(pr(t,sg.s,sg.s+0.3)); X.fillStyle='#F2F4F3'; X.fillRect(Rr.x,Rr.y,Rr.w,Rr.h); X.drawImage(im,0,0,iw,ih,dx+(1-sw)*dw*0.25,dy,dw,dh);
  if(sw<1){ X.globalAlpha=a*(1-sw); X.fillStyle='#000'; X.fillRect(dx,dy,dw,dh); X.globalAlpha=a; }
  if(sg.tap){ const ph=t-(sg.s+sg.tap_at); const px=dx+sg.tap[0]*sc,py=dy+sg.tap[1]*sc;
    if(ph>-0.45&&ph<0){ const k=ease(pr(ph,-0.45,0)); X.save(); X.globalAlpha=a*0.9; X.fillStyle='rgba(255,255,255,0.85)'; X.strokeStyle='#111'; X.lineWidth=3; X.beginPath(); X.arc(px+(1-k)*90,py+(1-k)*120,24,0,7); X.fill(); X.stroke(); X.restore(); }
    if(ph>=0&&ph<0.9){ X.strokeStyle=ACC; X.lineWidth=7; X.globalAlpha=a*(1-pr(ph,0.5,0.9)); X.beginPath(); X.arc(px,py,26+ph*80,0,7); X.stroke(); X.fillStyle=ACC; X.globalAlpha=a*0.55*(1-pr(ph,0,0.5)); X.beginPath(); X.arc(px,py,24,0,7); X.fill(); } }
  X.restore(); X.fillStyle='#111'; rr(540-PH.w*0.17,yy+bz+10,PH.w*0.34,PH.w*0.055,PH.w*0.03); X.fill(); X.restore(); }
  /* titre de l'écran */
  const k=back(pr(t,sg.s+0.08,sg.s+0.38)); X.save(); X.globalAlpha=Math.min(1,k)*a; X.translate(540,250); X.scale(0.9+0.1*k,0.9+0.1*k);
  X.font=OF(900,66); let fs=66; while(X.measureText(sg.label).width>1000&&fs>40){fs-=2;X.font=OF(900,fs);} lt(sg.label,0,0,fs,'#FFFFFF','center',900,12);
  if(sg.sub) lt(sg.sub,0,82,40,ACC,'center',800,8); X.restore(); }
SCENE_LIST.push(['appScene',appScene]);
function coldOpen(t){ if(!CFG.tzApp||t>=TZ) return; const sg=SEG[SEG.length-1], im=brFrame(sg.img,0,1); if(!im) return;
  if(sg.pc){ laptop(im,LP.y,1.95-0.05*ease(pr(t,0,TZ)),1,sg.f,1); return; }
  const z=1.22-0.1*ease(pr(t,0,TZ)), cy=PH.y+PH.h/2+40; X.save(); X.translate(540,cy); X.scale(z,z); X.translate(-540,-cy);
  const bz=Math.round(PH.w*0.032), Rr={x:PH.x+bz,y:PH.y+bz,w:PH.w-2*bz,h:PH.h-2*bz,r:PH.r-bz};
  sh(70,28,0.5); X.fillStyle='#111'; rr(PH.x,PH.y,PH.w,PH.h,PH.r); X.fill(); nsh();
  X.save(); rr(Rr.x,Rr.y,Rr.w,Rr.h,Rr.r); X.clip(); X.fillStyle='#F2F4F3'; X.fillRect(Rr.x,Rr.y,Rr.w,Rr.h); const sc=Rr.w/im.naturalWidth; X.drawImage(im,Rr.x,Rr.y,Rr.w,im.naturalHeight*sc); X.restore();
  X.fillStyle='#111'; rr(540-PH.w*0.17,PH.y+bz+10,PH.w*0.34,PH.w*0.055,PH.w*0.03); X.fill(); X.restore(); }
SCENE_LIST.push(['coldOpen',coldOpen]);

SCENE_LIST.push(['hook',hook]);

/* Carte de fin DentaGest */
function toothLogo(cx,cy,s){ X.save(); sh(40,14,0.35); X.fillStyle='#FFFFFF'; rr(cx-s/2,cy-s/2,s,s,s*0.26); X.fill(); nsh();
  X.translate(cx-s*0.3,cy-s*0.3); X.scale(s*0.6/24,s*0.6/24); X.strokeStyle='#111'; X.lineWidth=2; X.lineJoin='round';
  X.stroke(new Path2D('M7.5 3.5c-2.5 0-4 1.8-4 4.3 0 2.4 1 3.6 1.5 6 .5 2.5.7 6.7 2.5 6.7s1.5-4.5 4.5-4.5 2.7 4.5 4.5 4.5 2-4.2 2.5-6.7c.5-2.4 1.5-3.6 1.5-6 0-2.5-1.5-4.3-4-4.3-1.8 0-2.8 1-4.5 1s-2.7-1-4.5-1z')); X.restore(); }
function outro(t){ const s=VEND; if(t<s) return; const u=t-s, A=(a,d)=>ease(pr(u,a,a+(d||0.35)));
  X.save(); X.fillStyle=BG; X.globalAlpha=ease(pr(u,0,0.25)); X.fillRect(0,0,1080,1920); X.globalAlpha=1; const lift=k=>(1-k)*40;
  let k=A(0.05); X.save(); X.globalAlpha=k; toothLogo(540,430+lift(k),170); X.restore();
  k=A(0.2); X.save(); X.globalAlpha=k; lt('DentaGest DZ',540,610+lift(k),92,INK,'center',800); X.restore();
  k=A(0.35); X.save(); X.globalAlpha=k; X.font=OF(600,40); let fs=40; while(X.measureText(CFG.tag).width>980&&fs>28){fs-=2;X.font=OF(600,fs);} lt(CFG.tag,540,700+lift(k),fs,MUT,'center',600); X.restore();
  k=back(pr(u,0.6,0.95)); if(k>0){ X.save(); X.globalAlpha=cl(k*1.5,0,1); X.translate(540,840); X.scale(0.9+0.1*k,0.9+0.1*k);
    X.font=OF(800,56); const w=X.measureText('🎁 7 jours gratuits').width+90; X.fillStyle=ACC; rr(-w/2,-50,w,100,50); X.fill(); lt('🎁 7 jours gratuits',0,2,56,'#0F1513','center',800); X.restore(); }
  k=A(0.8); X.save(); X.globalAlpha=k; lt('dentagestdz.com',540,985+lift(k),76,INK,'center',800); X.restore();
  k=A(1.15,0.45); X.save(); X.globalAlpha=k; CFG.share.forEach((l,i)=>{X.font=OF(700,44);let f=44;while(X.measureText(l).width>1000&&f>30){f-=2;X.font=OF(700,f);} lt(l,540,1150+i*58+lift(k),f,INK,'center',700)}); X.restore();
  X.restore(); }
