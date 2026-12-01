/* DentaGest — Reel « L'allergie » (moteur majed-video) — style comptes viraux */
const T_B=2.967, T_I=5.467, T_C=8.067, T_D=10.067, HIT=6.02;
SCENES=[{s:0,e:T_I,m:R_FULL},{s:T_I,e:T_C,m:R_OFF,nocap:true},{s:T_C,e:99,m:R_FULL}];
BR_NEED.ordo=[1,1];
const OF=(w,s)=>w+' '+s+'px Outfit';
function lt(s,x,y,size,col,al,w,stroke){X.save();X.font=OF(w||800,size);X.textAlign=al||'center';X.textBaseline='middle';X.direction='ltr';
  if(stroke){X.lineJoin='round';X.lineWidth=stroke;X.strokeStyle='#000';X.strokeText(s,x,y);} X.fillStyle=col;X.fillText(s,x,y);X.restore();}
function pill(lines,y,t0,t1,t,opt){ if(t<t0||t>t1) return; opt=opt||{}; const k=back(pr(t,t0,t0+0.25)), o=1-pr(t,t1-0.25,t1), fs=opt.size||50, lh=fs*1.2;
  X.save(); X.font=OF(800,fs); const w=Math.max(...lines.map(l=>X.measureText(l).width))+70, h=lines.length*lh+34;
  X.globalAlpha=Math.min(1,k)*o; X.translate(540,y); X.scale(0.85+0.15*k,0.85+0.15*k);
  sh(40,14,0.45); X.fillStyle=opt.bg||'#FFFFFF'; rr(-w/2,-h/2,w,h,28); X.fill(); nsh();
  lines.forEach((l,i)=>lt(l,0,-h/2+17+lh*i+lh/2,fs,opt.ink||'#111',  'center',800)); X.restore(); }

/* ── coupe du personnage (masques) pour le texte « derrière la tête » ── */
const CUT=[]; let CUT_N=90; const TOPS=[360, 364, 368, 372, 376, 380, 385, 390, 395, 398, 399, 398, 395, 390, 384, 380, 376, 372, 368, 366, 364, 360, 356, 353, 349, 345, 341, 338, 335, 332, 328, 325, 322, 319, 315, 311, 307, 303, 298, 294, 290, 286, 282, 277, 272, 268, 263, 257, 253, 249, 244, 240, 236, 232, 227, 223, 218, 213, 208, 204, 200, 197, 194, 190, 187, 184, 180, 176, 173, 170, 167, 164, 161, 158, 155, 152, 149, 147, 145, 144, 144, 144, 143, 142, 141, 140, 140, 112, 140, 0];
const _pb=preloadBroll; preloadBroll=function(){ const ps=[_pb(),...['600','700','800','900'].map(w=>document.fonts.load(w+' 60px Outfit','POV ÉÀ’ 123'))];
  for(let i=1;i<=CUT_N;i++){ const im=new Image(); im.src='cut/p_'+String(i).padStart(4,'0')+'.png'; CUT[i]=im; ps.push(new Promise(r=>{im.onload=r;im.onerror=r;})); }
  return Promise.all(ps); };
function person(t){ const i=Math.min(CUT_N,Math.max(1,Math.floor(t*30)+1)), im=CUT[i]; if(im&&im.naturalWidth) X.drawImage(im,0,0,1080,1920); }

/* 1) HOOK : « POV » puis les mots qui claquent DERRIÈRE la tête de la patiente */
function hook(t){ if(t>T_B) return;
  pill(['POV : elle te le dit','APRÈS l’ordonnance 😳'],250,0.03,1.32,t);
  const w=['ALLERGIE ⚠️',1.30,2.12,'#FFFFFF']; if(t>=w[1]&&t<w[2]){
  const k=pr(t,w[1],w[1]+0.16), sc=1.35-0.35*ease(k), sh2=(1-k)*14*Math.sin(t*90);
  const fi=Math.min(TOPS.length-1,Math.max(0,Math.floor(t*30))), yy=Math.max(240,TOPS[fi]-25);   /* suit la tête : le foulard recouvre le bas des lettres */
  X.save(); X.globalAlpha=Math.min(1,k*2); X.translate(540+sh2,yy); X.scale(sc,sc);
  X.font=OF(900,150); let fs=150; while(X.measureText(w[0]).width>960&&fs>90){fs-=6;X.font=OF(900,fs);}
  lt(w[0],0,0,fs,w[3],'center',900,16); X.restore();
  person(t); }  /* la patiente passe DEVANT le texte */
  const k3=pr(t,2.10,2.26); if(k3>0){ const sc3=1.5-0.5*ease(k3); X.save(); X.globalAlpha=Math.min(1,k3*2); X.translate(540,1205); X.scale(sc3,sc3); lt('PÉNICILLINE',0,0,104,'#FFD23F','center',900,14); X.restore(); }
}
SCENE_LIST.push(['hook',hook]);

/* 2) Plan B : « …et l'amoxicilline est déjà écrite » + cercle rouge qui se dessine autour du mot */
function shotB(t){ if(t<T_B||t>T_I) return;
  pill(['…et l’amoxicilline','est déjà écrite ✍️'],250,T_B+0.05,T_I,t);
  const k=pr(t,4.95,5.3); if(k<=0) return;
  X.save(); X.translate(460,1070); X.rotate(-22*Math.PI/180); X.strokeStyle='#FF3B30'; X.lineWidth=12; X.lineCap='round';
  X.beginPath(); X.ellipse(0,0,340,125,0,-Math.PI/2,-Math.PI/2+Math.PI*2*ease(k)*1.04); X.stroke(); X.restore();
  if(k>=1){ const q=back(pr(t,5.3,5.45)); X.save(); X.translate(820,880); X.scale(q,q); X.font='110px "Noto Color Emoji",sans-serif'; X.textAlign='center'; X.textBaseline='middle'; X.fillText('⚠️',0,0); X.restore(); }
}
SCENE_LIST.push(['shotB',shotB]);

/* 3) La vraie app : ordonnance + alerte allergie rouge, impact sur le temps fort */
const SW=1170,SH=2532,PH_H=1180,PH_W=Math.round(PH_H/(SH/SW)),PH={x:Math.round(540-PH_W/2),y:420,w:PH_W,h:PH_H,r:Math.round(PH_W*0.16)};
function appScene(t){ if(t<T_I||t>T_C) return; const im=brFrame('ordo',0,1); if(!im) return;
  const a=ease(pr(t,T_I,T_I+0.3))*(1-pr(t,T_C-0.15,T_C)); const shk=t>=HIT&&t<HIT+0.35?(1-pr(t,HIT,HIT+0.35))*22:0;
  X.save(); X.globalAlpha=a; X.translate(Math.sin(t*95)*shk,Math.cos(t*80)*shk*0.6);
  const yy=PH.y+(1-ease(pr(t,T_I,T_I+0.35)))*500; const bz=Math.round(PH.w*0.032), R={x:PH.x+bz,y:yy+bz,w:PH.w-2*bz,h:PH.h-2*bz,r:PH.r-bz};
  sh(70,28,0.5); X.fillStyle='#111'; rr(PH.x,yy,PH.w,PH.h,PH.r); X.fill(); nsh();
  X.save(); rr(R.x,R.y,R.w,R.h,R.r); X.clip(); const sc=Math.min(R.w/SW,R.h/SH),dw=SW*sc,dh=SH*sc,dx=R.x+(R.w-dw)/2,dy=R.y+(R.h-dh)/2; X.drawImage(im,0,0,SW,SH,dx,dy,dw,dh);
  if(t>=HIT-0.1){ const p=0.5+0.5*Math.sin((t-HIT)*12); X.strokeStyle='rgba(255,59,48,'+(0.55+0.45*p)+')'; X.lineWidth=9; rr(dx+40*sc,dy+1146*sc,1080*sc,190*sc,18); X.stroke(); }
  X.restore(); X.fillStyle='#111'; rr(540-PH.w*0.17,yy+bz+10,PH.w*0.34,PH.w*0.055,PH.w*0.03); X.fill();
  X.restore();
  /* titre qui claque */
  const k1=pr(t,T_I+0.1,T_I+0.3); if(k1>0){ X.save(); X.globalAlpha=Math.min(1,k1*2)*a; lt('DentaGest t’arrête',540,215,64,'#FFFFFF','center',900,10); X.restore(); }
  const k2=pr(t,HIT,HIT+0.18); if(k2>0){ const sc2=1.4-0.4*ease(k2); X.save(); X.globalAlpha=Math.min(1,k2*2)*a; X.translate(540,310); X.scale(sc2,sc2); lt('AVANT d’imprimer ⚠️',0,0,70,'#FF3B30','center',900,10); X.restore(); }
  /* flash rouge sur les bords à l'impact */
  if(t>=HIT&&t<HIT+0.5){ const f=1-pr(t,HIT,HIT+0.5); const g=X.createRadialGradient(540,960,500,540,960,1150); g.addColorStop(0,'rgba(255,40,40,0)'); g.addColorStop(1,'rgba(255,40,40,'+(0.55*f)+')'); X.fillStyle=g; X.fillRect(0,0,1080,1920); }
}
SCENE_LIST.push(['appScene',appScene]);

/* 4) Plan C : l'ordonnance papier part à la poubelle → tampon */
function shotC(t){ if(t<T_C||t>T_D) return; if(t>=8.35) MK.stamp(t,{s:8.35,e:T_D,text:'ORDONNANCE PAPIER',cx:540,cy:560,rot:-8,size:74,color:'#FF3B30'}); }
SCENE_LIST.push(['shotC',shotC]);

/* 5) Plan D : patiente rassurée */
function shotD(t){ if(t<T_D||t>VEND) return; pill(['Alerte allergie','automatique ✅'],250,T_D+0.12,VEND,t,{bg:'#FFD23F'}); }
SCENE_LIST.push(['shotD',shotD]);

/* Carte de fin DentaGest */
function toothLogo(cx,cy,s){ X.save(); sh(40,14,0.35); X.fillStyle='#FFFFFF'; rr(cx-s/2,cy-s/2,s,s,s*0.26); X.fill(); nsh();
  X.translate(cx-s*0.3,cy-s*0.3); X.scale(s*0.6/24,s*0.6/24); X.strokeStyle='#111'; X.lineWidth=2; X.lineJoin='round';
  X.stroke(new Path2D('M7.5 3.5c-2.5 0-4 1.8-4 4.3 0 2.4 1 3.6 1.5 6 .5 2.5.7 6.7 2.5 6.7s1.5-4.5 4.5-4.5 2.7 4.5 4.5 4.5 2-4.2 2.5-6.7c.5-2.4 1.5-3.6 1.5-6 0-2.5-1.5-4.3-4-4.3-1.8 0-2.8 1-4.5 1s-2.7-1-4.5-1z')); X.restore(); }
function outro(t){ const s=VEND; if(t<s) return; const u=t-s, A=(a,d)=>ease(pr(u,a,a+(d||0.35)));
  X.save(); X.fillStyle=BG; X.globalAlpha=ease(pr(u,0,0.25)); X.fillRect(0,0,1080,1920); X.globalAlpha=1; const lift=k=>(1-k)*40;
  let k=A(0.05); X.save(); X.globalAlpha=k; toothLogo(540,430+lift(k),170); X.restore();
  k=A(0.2); X.save(); X.globalAlpha=k; lt('DentaGest DZ',540,610+lift(k),92,INK,'center',800); X.restore();
  k=A(0.35); X.save(); X.globalAlpha=k; lt('L’alerte allergie sur chaque ordonnance',540,700+lift(k),38,MUT,'center',600); X.restore();
  k=back(pr(u,0.6,0.95)); if(k>0){ X.save(); X.globalAlpha=cl(k*1.5,0,1); X.translate(540,840); X.scale(0.9+0.1*k,0.9+0.1*k);
    X.font=OF(800,56); const w=X.measureText('🎁 7 jours gratuits').width+90; X.fillStyle=ACC; rr(-w/2,-50,w,100,50); X.fill(); lt('🎁 7 jours gratuits',0,2,56,'#0F1513','center',800); X.restore(); }
  k=A(0.8); X.save(); X.globalAlpha=k; lt('dentagestdz.com',540,985+lift(k),76,INK,'center',800); X.restore();
  k=A(1.15,0.45); X.save(); X.globalAlpha=k; lt('📲 Envoyez-la au confrère',540,1150+lift(k),44,INK,'center',700); lt('qui prescrit en fin de journée 😅',540,1208+lift(k),44,INK,'center',700); X.restore();
  X.restore(); }
