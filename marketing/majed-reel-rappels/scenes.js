/* DentaGest — « Le patient qui oublie » : scènes (moteur majed-video) */
SCENES=[{s:0,e:2.3,m:R_DOWN,gb:470},{s:2.3,e:3.48,m:R_DOWN,gb:470,nocap:true},{s:3.48,e:6.28,m:R_OFF,nocap:true},
        {s:6.28,e:9.36,m:R_DOWN,gb:470},{s:9.36,e:12.75,m:R_FULL},{s:12.75,e:99,m:R_DOWN,gb:470}];
BR_NEED.agenda=[1,1]; BR_NEED.rappels=[1,1];
const FR=(w,s)=>w+' '+s+'px '+FONT;
function txt(s,x,y,size,col,al,w){X.save();X.font=FR(w||800,size);X.fillStyle=col;X.textAlign=al||'center';X.textBaseline='middle';X.direction='ltr';X.fillText(s,x,y);X.restore();}
function wrap(s,maxw,size,w){X.font=FR(w||600,size);const out=[];let line='';for(const word of s.split(' ')){const tst=line?line+' '+word:word;if(X.measureText(tst).width>maxw&&line){out.push(line);line=word}else line=tst}if(line)out.push(line);return out;}

/* 1) Hook : compteur 0 → 3 qui frappe sur « Troisième », puis tampon « SANS PRÉVENIR » */
function hookScene(t){ if(t>3.75) return; const w0=wordsOf(0)[0].s;
  panelIn(t,0,3.75,()=>{ card(130,278,820,180,36);
    MK.odometer(t,{s:0.0,dur:Math.max(0.3,w0-0.02),val:3,cx:265,cy:420,size:150,color:ACC});
    const s2=wordsOf(1)[0].s, fo=1-pr(t,s2-0.05,s2+0.12);
    X.save(); X.globalAlpha*=fo; txt('absents',360,340,54,INK,'left',800); txt('aujourd’hui 😤',360,398,46,MUT,'left',700); X.restore();
    if(t>=s2) MK.stamp(t,{s:s2,text:'SANS PRÉVENIR',cx:625,cy:368,rot:-6,size:46,color:'#FF5A5F'});
  }); }
SCENE_LIST.push(['hookScene',hookScene]);

/* 2) L'app pour de vrai : iPhone dessiné, tap « Rappels » puis « Envoyer sur WhatsApp », la bulle du message sort */
const SW=1170, SH=2532, PH_H=1120, PH_W=Math.round(PH_H/(SH/SW)), PH={x:Math.round(540-PH_W/2),y:250,w:PH_W,h:PH_H,r:Math.round(PH_W*0.16)};
function phoneShot(k,dt,tap){ const im=brFrame(k,0,1); if(!im) return; const bz=Math.round(PH.w*0.032), R={x:PH.x+bz,y:PH.y+bz,w:PH.w-2*bz,h:PH.h-2*bz,r:PH.r-bz};
  X.save(); sh(70,28,0.45); X.fillStyle='#111'; rr(PH.x,PH.y,PH.w,PH.h,PH.r); X.fill(); nsh();
  X.strokeStyle='rgba(255,255,255,0.35)'; X.lineWidth=3; rr(PH.x+4,PH.y+4,PH.w-8,PH.h-8,PH.r-4); X.stroke();
  X.save(); rr(R.x,R.y,R.w,R.h,R.r); X.clip(); const sc=Math.min(R.w/SW,R.h/SH), dw=SW*sc, dh=SH*sc, dx=R.x+(R.w-dw)/2, dy=R.y+(R.h-dh)/2;
  X.fillStyle='#000'; X.fillRect(R.x,R.y,R.w,R.h); X.drawImage(im,0,0,SW,SH,dx,dy,dw,dh); X.restore();
  X.fillStyle='#111'; rr(540-PH.w*0.17,PH.y+bz+10,PH.w*0.34,PH.w*0.055,PH.w*0.03); X.fill(); X.restore();
  if(tap){ const px=dx+tap[0]*sc, py=dy+tap[1]*sc, ph=dt-tap[2]; if(ph<0||ph>1.2) return;
    X.save(); X.strokeStyle=ACC; X.lineWidth=8; X.globalAlpha=1-pr(ph,0.8,1.2); X.beginPath(); X.arc(px,py,40,0,7); X.stroke();
    X.globalAlpha=0.7*(1-pr(ph,0.2,0.9)); X.lineWidth=5; X.beginPath(); X.arc(px,py,40+ph*100,0,7); X.stroke();
    X.globalAlpha=0.45*(1-pr(ph,0,0.6)); X.fillStyle=ACC; X.beginPath(); X.arc(px,py,28,0,7); X.fill(); X.restore(); } }
const MSG='Bonjour Karim, le cabinet El Amel vous rappelle votre rendez-vous du mardi 1 décembre 2026 à 10:00. Merci de confirmer votre présence…';
function phoneScene(t){ const s=3.48,e=6.28,sw=4.75; if(t<s||t>e) return; const a=ease(pr(t,s,s+0.25))*(1-pr(t,e-0.12,e));
  X.save(); X.globalAlpha=a;
  if(t<sw){ phoneShot('agenda',t-s,[831,513,0.55]); txt('La veille : 1 touche sur « Rappels »',540,190,50,INK,'center',800); }
  else { phoneShot('rappels',t-sw,[339,1062,0.45]); txt('Le message est déjà écrit ✅',540,190,50,INK,'center',800);
    const b0=5.42; if(t>=b0){ const k=back(pr(t,b0,b0+0.3)); const L=wrap(MSG,700,34,600), bw=780, bh=74+L.length*44, bx=150, by=1010;
      X.save(); X.globalAlpha*=cl(k*1.5,0,1); X.translate(bx+60,by+bh); X.scale(0.85+0.15*k,0.85+0.15*k); X.translate(-(bx+60),-(by+bh));
      sh(50,18,0.5); X.fillStyle='#DCF8C6'; rr(bx,by,bw,bh,30); X.fill(); nsh();
      txt('WhatsApp',bx+34,by+38,30,'#128C7E','left',800); L.forEach((l,i)=>txt(l,bx+34,by+84+i*44,34,'#111','left',600)); X.restore(); } }
  X.restore(); }
SCENE_LIST.push(['phoneScene',phoneScene]);

/* 3) Le patient : la notification WhatsApp tombe pile sur le « ping » */
function notifScene(t){ const s=6.62,e=9.8; if(t<6.28||t>e) return;
  panelIn(t,6.28,e,()=>{ if(t<s) return; const k=back(pr(t,s,s+0.32)), y0=278+(1-k)*-60;
    X.save(); X.globalAlpha*=cl(k*1.4,0,1); sh(40,14,0.3); X.fillStyle='rgba(250,250,250,0.98)'; rr(130,y0,820,180,40); X.fill(); nsh();
    X.fillStyle='#25D366'; rr(160,y0+30,110,110,28); X.fill();
    X.strokeStyle='#fff'; X.lineWidth=7; X.beginPath(); X.arc(215,y0+82,30,0.75*Math.PI,2.6*Math.PI); X.stroke(); X.beginPath(); X.moveTo(193,y0+104); X.lineTo(185,y0+120); X.lineTo(203,y0+111); X.stroke();
    txt('WhatsApp · Cabinet El Amel',300,y0+52,34,'#111','left',800); txt('maintenant',920,y0+52,26,'#888','right',600);
    txt('Bonjour Karim, rappel de votre',300,y0+100,32,'#333','left',600); txt('rendez-vous demain à 10:00…',300,y0+140,32,'#333','left',600);
    X.restore(); }); }
SCENE_LIST.push(['notifScene',notifScene]);

/* 4) Le lendemain : étiquette, puis barres Avant / Avec DentaGest qui frappent sur « n’oublie » */
function lendemain(t){ const s=9.4,e=10.9; if(t<s||t>e) return; const a=ease(pr(t,s,s+0.25))*(1-pr(t,e-0.3,e));
  X.save(); X.globalAlpha=a; X.font=FR(800,42); const w=X.measureText('☀️ Le lendemain matin').width+60; sh(30,10,0.3); X.fillStyle=cBG(0.92); rr(540-w/2,170,w,78,39); X.fill(); nsh();
  txt('☀️ Le lendemain matin',540,210,42,INK,'center',800); X.restore(); }
SCENE_LIST.push(['lendemain',lendemain]);
function barsScene(t){ const s=12.75; if(t<s) return; const hit=(wordsOf(4)[2]||wordsOf(4)[0]).s;
  panelIn(t,s,99,()=>{ card(130,278,820,180,36);
    const row=(y,label,val,max,c,at,unit)=>{ const k=ease(pr(t,at,at+0.45)); txt(label,170,y,34,MUT,'left',700);
      const bx=420,bw=290,w=Math.max(10,bw*(val/max))*k; X.fillStyle=c; rr(bx,y-18,w,36,18); X.fill();
      txt((k>0.6?String(val):'')+' '+unit,bx+w+16,y,36,c,'left',900); };
    row(335,'Avant',3,3,INK,s+0.1,'absents'); row(405,'DentaGest',0,3,ACC,hit-0.05,'oubli ✓'); }); }
SCENE_LIST.push(['barsScene',barsScene]);

/* Mention IA sur les plans de la présentatrice et du patient */
function iaTag(t){ if((t>=3.48&&t<6.28)||t>=VEND) return; txt('Vidéo réalisée avec l’IA',60,1470,24,'rgba(255,255,255,0.75)','left',600); }
// mention IA retirée : le profil Instagram affiche déjà « Profil généré par l'IA »

/* Carte de fin DentaGest (remplace celle du moteur : texte français, tout dans la zone sûre) */
const SN_IMG=new Image();
SN_IMG.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 0 116 112"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#DCE9F2"/></linearGradient></defs><g fill="none" stroke="#1F3340" stroke-width="4" stroke-linecap="round"><path d="M17 60C7 62 1 56-1 47"/><path d="M83 60C93 54 99 44 101 33"/></g><circle cx="-1.5" cy="44" r="4" fill="#fff" stroke="#1F3340" stroke-width="2.4"/><circle cx="101.5" cy="30" r="4" fill="#fff" stroke="#1F3340" stroke-width="2.4"/><path d="M50 15C38 6 17 8 13 27c-4 18 6 30 10 44 3 12 4 32 13 32s7-21 14-21 5 21 14 21 10-20 13-32c4-14 14-26 10-44C83 8 62 6 50 15z" fill="url(#g)" stroke="#1F3340" stroke-width="3.2" stroke-linejoin="round"/><ellipse cx="38" cy="42" rx="7" ry="8.5" fill="#fff" stroke="#1F3340" stroke-width="2.2"/><ellipse cx="62" cy="42" rx="7" ry="8.5" fill="#fff" stroke="#1F3340" stroke-width="2.2"/><circle cx="39" cy="43" r="3.8" fill="#1F3340"/><circle cx="63" cy="43" r="3.8" fill="#1F3340"/><ellipse cx="28" cy="56" rx="5" ry="3" fill="#FF8FA3" opacity=".55"/><ellipse cx="72" cy="56" rx="5" ry="3" fill="#FF8FA3" opacity=".55"/><path d="M40 55q10 13 20 0z" fill="#7A2E3B" stroke="#1F3340" stroke-width="2.6" stroke-linejoin="round"/></svg>');
function toothLogo(cx,cy,s){ X.save(); sh(40,14,0.35); X.fillStyle='#FFFFFF'; rr(cx-s/2,cy-s/2,s,s,s*0.26); X.fill(); nsh();
  X.translate(cx-s*0.3,cy-s*0.3); X.scale(s*0.6/24,s*0.6/24); X.strokeStyle='#111'; X.lineWidth=2; X.lineJoin='round';
  X.stroke(new Path2D('M7.5 3.5c-2.5 0-4 1.8-4 4.3 0 2.4 1 3.6 1.5 6 .5 2.5.7 6.7 2.5 6.7s1.5-4.5 4.5-4.5 2.7 4.5 4.5 4.5 2-4.2 2.5-6.7c.5-2.4 1.5-3.6 1.5-6 0-2.5-1.5-4.3-4-4.3-1.8 0-2.8 1-4.5 1s-2.7-1-4.5-1z')); X.restore(); }
function outro(t){ const s=VEND; if(t<s) return; const u=t-s, A=(a,d)=>ease(pr(u,a,a+(d||0.35)));
  X.save(); X.fillStyle=BG; X.globalAlpha=ease(pr(u,0,0.25)); X.fillRect(0,0,1080,1920); X.globalAlpha=1;
  const lift=(k)=> (1-k)*40;
  let k=A(0.05); X.save(); X.globalAlpha=k; toothLogo(540,420+lift(k),170); X.restore();
  k=A(0.2); X.save(); X.globalAlpha=k; txt('DentaGest DZ',540,600+lift(k),92,INK,'center',800); X.restore();
  k=A(0.35); X.save(); X.globalAlpha=k; txt('Les rappels WhatsApp en 1 touche',540,690+lift(k),42,MUT,'center',600); X.restore();
  k=back(pr(u,0.6,0.95)); if(k>0){ X.save(); X.globalAlpha=cl(k*1.5,0,1); X.translate(540,830); X.scale(0.9+0.1*k,0.9+0.1*k);
    X.font=FR(800,56); const w=X.measureText('🎁 7 jours gratuits').width+90; X.fillStyle=ACC; rr(-w/2,-50,w,100,50); X.fill(); txt('🎁 7 jours gratuits',0,2,56,onACC(),'center',800); X.restore(); }
  k=A(0.8); X.save(); X.globalAlpha=k; txt('dentagestdz.com',540,975+lift(k),76,INK,'center',800); X.restore();
  k=A(1.15,0.45); X.save(); X.globalAlpha=k; txt('📲 Envoyez-la au confrère',540,1140+lift(k),44,INK,'center',700); txt('dont les patients oublient',540,1198+lift(k),44,INK,'center',700); X.restore();
  k=back(pr(u,0.9,1.3)); if(k>0&&SN_IMG.complete){ const bob=Math.sin(u*4)*8; X.save(); X.globalAlpha=cl(k,0,1); X.translate(830,1370+bob); X.rotate(Math.sin(u*3)*0.06); X.drawImage(SN_IMG,-80*k,-80*k,160*k,154*k); X.restore(); }
  X.restore(); }
