/* DentaGest — Reel « Qui me doit encore ? » (moteur majed-video) — style comptes viraux */
const T_B=2.967, T_I=4.967, T_C=7.567, T_D=10.1, SWP=6.1, HIT=7.15;
SCENES=[{s:0,e:T_I,m:R_FULL},{s:T_I,e:T_C,m:R_OFF,nocap:true},{s:T_C,e:99,m:R_FULL}];
BR_NEED.caisse=[1,1]; BR_NEED.impayes=[1,1];
const OF=(w,s)=>w+' '+s+'px Outfit';
function lt(s,x,y,size,col,al,w,stroke){X.save();X.font=OF(w||800,size);X.textAlign=al||'center';X.textBaseline='middle';X.direction='ltr';
  if(stroke){X.lineJoin='round';X.lineWidth=stroke;X.strokeStyle='#000';X.strokeText(s,x,y);} X.fillStyle=col;X.fillText(s,x,y);X.restore();}
function pill(lines,y,t0,t1,t,opt){ if(t<t0||t>t1) return; opt=opt||{}; const k=back(pr(t,t0,t0+0.25)), o=1-pr(t,t1-0.25,t1), fs=opt.size||50, lh=fs*1.2;
  X.save(); X.font=OF(800,fs); const w=Math.max(...lines.map(l=>X.measureText(l).width))+70, h=lines.length*lh+34;
  X.globalAlpha=Math.min(1,k)*o; X.translate(540,y); X.scale(0.85+0.15*k,0.85+0.15*k);
  sh(40,14,0.45); X.fillStyle=opt.bg||'#FFFFFF'; rr(-w/2,-h/2,w,h,28); X.fill(); nsh();
  lines.forEach((l,i)=>lt(l,0,-h/2+17+lh*i+lh/2,fs,opt.ink||'#111',  'center',800)); X.restore(); }


const CUT=[], CUT_N=77;
const _pb=preloadBroll; preloadBroll=function(){ const ps=[_pb(),...['600','700','800','900'].map(w=>document.fonts.load(w+' 60px Outfit','POV ÉÀ’ 123'))];
  for(let i=1;i<=CUT_N;i++){ const im=new Image(); im.src='cut/c_'+String(i).padStart(4,'0')+'.png'; CUT[i]=im; ps.push(new Promise(r=>{im.onload=r;im.onerror=r;})); }
  return Promise.all(ps); };
function person(t){ const i=Math.min(CUT_N,Math.max(1,Math.floor((t-T_C)*30)+1)), im=CUT[i]; if(im&&im.naturalWidth) X.drawImage(im,0,0,1080,1920); }

/* 1) HOOK : POV */
function hook(t){ if(t>T_B) return; pill(['POV : ton système','d’impayés en 2026 📓'],250,0.03,T_B,t); }
SCENE_LIST.push(['hook',hook]);

/* 2) Plan B : « ??? DA » qui glitche */
function shotB(t){ if(t<T_B||t>T_I) return; pill(['Qui me doit combien ?'],250,T_B+0.05,T_I,t);
  const k=pr(t,3.1,3.3); if(k<=0) return; const g=Math.floor(t*24)%3, j=(t<3.6||g===0)?12:3;
  X.save(); X.globalAlpha=Math.min(1,k*2); X.globalCompositeOperation='lighter';
  lt('??? DA',540-j,900,190,'rgba(255,0,60,0.85)','center',900); lt('??? DA',540+j,904,190,'rgba(0,200,255,0.85)','center',900); X.restore();
  lt('??? DA',540,902,190,'#FFFFFF','center',900,14); }
SCENE_LIST.push(['shotB',shotB]);

/* 3) La vraie app : Caisse → tap « Impayés » → liste ; le total claque */
const SW=1170,SH=2532,PH_H=1100,PH_W=Math.round(PH_H/(SH/SW)),PH={x:Math.round(540-PH_W/2),y:430,w:PH_W,h:PH_H,r:Math.round(PH_W*0.16)};
function appScene(t){ if(t<T_I||t>T_C) return; const im=brFrame(t<SWP?'caisse':'impayes',0,1); if(!im) return;
  const a=ease(pr(t,T_I,T_I+0.3))*(1-pr(t,T_C-0.15,T_C)); const shk=t>=HIT&&t<HIT+0.3?(1-pr(t,HIT,HIT+0.3))*16:0;
  X.save(); X.globalAlpha=a; X.translate(Math.sin(t*95)*shk,Math.cos(t*80)*shk*0.6);
  const yy=PH.y+(1-ease(pr(t,T_I,T_I+0.35)))*500; const bz=Math.round(PH.w*0.032), R={x:PH.x+bz,y:yy+bz,w:PH.w-2*bz,h:PH.h-2*bz,r:PH.r-bz};
  sh(70,28,0.5); X.fillStyle='#111'; rr(PH.x,yy,PH.w,PH.h,PH.r); X.fill(); nsh();
  X.save(); rr(R.x,R.y,R.w,R.h,R.r); X.clip(); const sc=Math.min(R.w/SW,R.h/SH),dw=SW*sc,dh=SH*sc,dx=R.x+(R.w-dw)/2,dy=R.y+(R.h-dh)/2; X.drawImage(im,0,0,SW,SH,dx,dy,dw,dh);
  if(t<SWP){ const ph=t-5.55; if(ph>=0&&ph<0.9){ const px=dx+348*sc,py=dy+1749*sc; X.strokeStyle=ACC; X.lineWidth=7; X.globalAlpha=a*(1-pr(ph,0.5,0.9)); X.beginPath(); X.arc(px,py,26+ph*70,0,7); X.stroke(); X.fillStyle=ACC; X.globalAlpha=a*0.5*(1-pr(ph,0,0.5)); X.beginPath(); X.arc(px,py,22,0,7); X.fill(); } }
  X.restore(); X.fillStyle='#111'; rr(540-PH.w*0.17,yy+bz+10,PH.w*0.34,PH.w*0.055,PH.w*0.03); X.fill(); X.restore();
  X.save(); X.globalAlpha=a;
  if(t<SWP) lt('1 filtre : « Impayés »',540,250,62,'#FFFFFF','center',900,10);
  else { lt('Reste à encaisser',540,205,46,MUT,'center',800,8); { const kk=pr(t,SWP+0.05,HIT), v=Math.round(31500*(1-Math.pow(2,-10*kk))/ (1-Math.pow(2,-10))), sl=pr(t,HIT,HIT+0.3), zs=sl>0&&sl<1?1+0.14*Math.sin(sl*Math.PI):1;
    X.save(); X.translate(540,320); X.scale(zs,zs); lt(v.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ')+' DA',0,0,100,'#FF5A5F','center',900,10); X.restore(); if(t>=HIT) MK.burst(t,{s:HIT,cx:540,cy:300,spread:160}); } }
  X.restore(); }
SCENE_LIST.push(['appScene',appScene]);

/* 4) Plan C (de dos) : « FINI LE CAHIER » derrière elle */
function shotC(t){ if(t<T_C||t>T_D) return; const k=pr(t,T_C+0.15,T_C+0.35), sc=1.3-0.3*ease(k);
  if(k>0){ X.save(); X.globalAlpha=Math.min(1,k*2)*(1-pr(t,T_D-0.2,T_D)); X.translate(675,560); X.scale(sc,sc);
    lt('FINI LE',0,-78,140,'#FFFFFF','center',900,16); lt('CAHIER 📓',0,80,140,'#FFD23F','center',900,16); X.restore(); }
  person(t); }
SCENE_LIST.push(['shotC',shotC]);

/* 5) Plan D : bureau rangé */
function shotD(t){ if(t<T_D||t>VEND) return; pill(['1 filtre,','tout est clair ✅'],250,T_D+0.1,VEND,t,{bg:'#FFD23F'}); }
SCENE_LIST.push(['shotD',shotD]);

/* Carte de fin DentaGest */
function toothLogo(cx,cy,s){ X.save(); sh(40,14,0.35); X.fillStyle='#FFFFFF'; rr(cx-s/2,cy-s/2,s,s,s*0.26); X.fill(); nsh();
  X.translate(cx-s*0.3,cy-s*0.3); X.scale(s*0.6/24,s*0.6/24); X.strokeStyle='#111'; X.lineWidth=2; X.lineJoin='round';
  X.stroke(new Path2D('M7.5 3.5c-2.5 0-4 1.8-4 4.3 0 2.4 1 3.6 1.5 6 .5 2.5.7 6.7 2.5 6.7s1.5-4.5 4.5-4.5 2.7 4.5 4.5 4.5 2-4.2 2.5-6.7c.5-2.4 1.5-3.6 1.5-6 0-2.5-1.5-4.3-4-4.3-1.8 0-2.8 1-4.5 1s-2.7-1-4.5-1z')); X.restore(); }
function outro(t){ const s=VEND; if(t<s) return; const u=t-s, A=(a,d)=>ease(pr(u,a,a+(d||0.35)));
  X.save(); X.fillStyle=BG; X.globalAlpha=ease(pr(u,0,0.25)); X.fillRect(0,0,1080,1920); X.globalAlpha=1; const lift=k=>(1-k)*40;
  let k=A(0.05); X.save(); X.globalAlpha=k; toothLogo(540,430+lift(k),170); X.restore();
  k=A(0.2); X.save(); X.globalAlpha=k; lt('DentaGest DZ',540,610+lift(k),92,INK,'center',800); X.restore();
  k=A(0.35); X.save(); X.globalAlpha=k; lt('Les impayés en 1 filtre',540,700+lift(k),38,MUT,'center',600); X.restore();
  k=back(pr(u,0.6,0.95)); if(k>0){ X.save(); X.globalAlpha=cl(k*1.5,0,1); X.translate(540,840); X.scale(0.9+0.1*k,0.9+0.1*k);
    X.font=OF(800,56); const w=X.measureText('🎁 7 jours gratuits').width+90; X.fillStyle=ACC; rr(-w/2,-50,w,100,50); X.fill(); lt('🎁 7 jours gratuits',0,2,56,'#0F1513','center',800); X.restore(); }
  k=A(0.8); X.save(); X.globalAlpha=k; lt('dentagestdz.com',540,985+lift(k),76,INK,'center',800); X.restore();
  k=A(1.15,0.45); X.save(); X.globalAlpha=k; lt('📲 Envoyez-la au confrère',540,1150+lift(k),44,INK,'center',700); lt('qui a encore un cahier 📓',540,1208+lift(k),44,INK,'center',700); X.restore();
  X.restore(); }
