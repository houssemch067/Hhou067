/* ---------- Collection Motion : instruments animés & effets (4 inclus dans l'abonnement standard, 10 Premium) ----------
   Gros plans paysage : l'arcade est tournée à la verticale pour remplir l'écran. Visages : cadrage automatique.
   Les instruments (détartreur, contre-angle, lampe, pinceau, loupe) sont dessinés en vectoriel. */
function moClamp(R,v){const rot=!!v.ang,cov=rot?Math.max(1920/R.w,1080/R.h):Math.max(1080/R.w,1920/R.h),sc=Math.max(cov,v.sc),hx=(rot?960:540)/sc,hy=(rot?540:960)/sc;
 return {ang:v.ang||0,sc,cx:R.w>2*hx?Math.max(hx,Math.min(R.w-hx,v.cx)):R.w/2,cy:R.h>2*hy?Math.max(hy,Math.min(R.h-hy,v.cy)):R.h/2}}
function moView(R,kind){R.mov=R.mov||{};if(R.mov[kind])return R.mov[kind];let v;
 const land=R.mode!=='portrait'&&!R.face&&R.w>R.h*1.15;
 if(kind==='arch'&&land){const tw=R.noTeeth?R.w*0.7:Math.max(40,R.tb.x1-R.tb.x0),cov=Math.max(1920/R.w,1080/R.h);v=moClamp(R,{ang:-Math.PI/2,cx:R.tcx,cy:R.tcy,sc:Math.min(Math.max(cov*1.05,2.3*(R.HK||1)),1450/tw)})}
 else v={...sgCam(R,kind==='face'?'wide':'mouth'),ang:0};
 return R.mov[kind]=v}
const moZ=(R,v,z,dx,dy)=>moClamp(R,{ang:v.ang,cx:v.cx+(dx||0),cy:v.cy+(dy||0),sc:v.sc*z});
const moMix=(R,a,b,p)=>moClamp(R,{ang:b.ang,cx:rlL(a.cx,b.cx,p),cy:rlL(a.cy,b.cy,p),sc:a.sc*Math.pow(b.sc/a.sc,p)});
function moDraw(ctx,img,R,v,al,flt){if(al!=null&&al<=0)return;ctx.save();if(al!=null)ctx.globalAlpha=rlC(al);if(flt)ctx.filter=flt;ctx.translate(540,960);if(v.ang)ctx.rotate(v.ang);ctx.scale(v.sc,v.sc);ctx.translate(-v.cx,-v.cy);ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,R.w,R.h);ctx.restore()}
function moScr(R,v,x,y){const dx=(x-v.cx)*v.sc,dy=(y-v.cy)*v.sc;return v.ang?[540+dy,960-dx]:[540+dx,960+dy]}
/* photo dans un cadre : le point (cx,cy) de la photo au centre du cadre, à l'échelle sc (couvre toujours le cadre) */
function moBox(ctx,img,R,box,cx,cy,sc,al,flt){if(al!=null&&al<=0)return;sc=Math.max(sc,box.w/R.w,box.h/R.h);const hx=box.w/2/sc,hy=box.h/2/sc;cx=Math.max(hx,Math.min(R.w-hx,cx));cy=Math.max(hy,Math.min(R.h-hy,cy));
 ctx.save();if(al!=null)ctx.globalAlpha=rlC(al);ctx.beginPath();if(box.circle)ctx.arc(box.x+box.w/2,box.y+box.h/2,box.w/2,0,Math.PI*2);else rlRR(ctx,box.x,box.y,box.w,box.h,box.r||0);ctx.clip();if(flt)ctx.filter=flt;
 ctx.translate(box.x+box.w/2,box.y+box.h/2);ctx.scale(sc,sc);ctx.translate(-cx,-cy);ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,R.w,R.h);ctx.restore()}
const moTW=R=>R.noTeeth?R.w*0.45:Math.max(40,R.tb.x1-R.tb.x0);
const moFaceC=R=>{const f=R.face;return f?[(f.x0+f.x1)/2,(f.y0+f.y1)/2,Math.max(40,f.x1-f.x0)]:[R.tcx,R.tcy-moTW(R)*0.6,moTW(R)*2.4]};
/* ligne des dents (repère écran), de la gauche vers la droite de la photo */
function moPts(R,v,n){const b=R.tb,nt=R.noTeeth,x0=nt?R.w*0.3:b.x0+(b.x1-b.x0)*0.04,x1=nt?R.w*0.7:b.x1-(b.x1-b.x0)*0.04,y=nt?R.tcy:(b.y0+b.y1)/2,o=[];for(let i=0;i<=n;i++)o.push(moScr(R,v,rlL(x0,x1,i/n),y));return o}
const moAt=(P,p)=>{const f=rlC(p)*(P.length-1),i=Math.min(P.length-2,Math.floor(f)),k=f-i;return [rlL(P[i][0],P[i+1][0],k),rlL(P[i][1],P[i+1][1],k)]};
const moTH=(R,v)=>Math.max(150,Math.min(520,(R.noTeeth?R.h*0.2:R.tb.y1-R.tb.y0)*v.sc));
/* révélation de la photo après à travers un masque (dessiné en coordonnées écran, adouci) */
function moMask(ctx,R,v,img,drawMask,soft){
 const m=sgBuf('mom',270,480),mx=m.getContext('2d');mx.setTransform(1,0,0,1,0,0);mx.globalCompositeOperation='source-over';mx.filter='none';mx.clearRect(0,0,270,480);mx.setTransform(0.25,0,0,0.25,0,0);mx.fillStyle='#000';mx.strokeStyle='#000';mx.lineCap='round';mx.lineJoin='round';drawMask(mx);
 let mm=m;if(soft){const m2=sgBuf('mom2',270,480),x2=m2.getContext('2d');x2.setTransform(1,0,0,1,0,0);x2.clearRect(0,0,270,480);x2.filter='blur('+soft+'px)';x2.drawImage(m,0,0);x2.filter='none';mm=m2}
 const c=sgBuf('mob',1080,1920),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.filter='none';x.clearRect(0,0,1080,1920);moDraw(x,img,R,v);x.globalCompositeOperation='destination-in';x.drawImage(mm,0,0,1080,1920);x.globalCompositeOperation='source-over';ctx.drawImage(c,0,0)}
const moStroke=(mx,P,p,lw)=>{if(p<=0)return;const f=rlC(p)*(P.length-1),n=Math.floor(f);mx.lineWidth=lw;mx.beginPath();mx.moveTo(P[0][0],P[0][1]);for(let i=1;i<=n;i++)mx.lineTo(P[i][0],P[i][1]);const q=moAt(P,p);mx.lineTo(q[0]+0.01,q[1]);mx.stroke()};
/* reflet sur les dents, compatible avec l'arcade tournée */
function moShine(ctx,R,v,p,al){if(p<=0||p>=1||!R.tmk||R.noTeeth||R.approx)return;const b=R.tb,bw=Math.max(30,b.x1-b.x0),c=sgBuf('msh',R.w,R.h),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,R.w,R.h);
 const cx=rlL(b.x0-bw*0.4,b.x1+bw*0.4,p),g=x.createLinearGradient(cx-bw*0.09,b.y0,cx+bw*0.09,b.y1);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.5,'rgba(255,253,246,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,R.w,R.h);x.globalCompositeOperation='destination-in';x.drawImage(R.tmk,0,0,R.w,R.h);
 ctx.save();ctx.translate(540,960);if(v.ang)ctx.rotate(v.ang);ctx.scale(v.sc,v.sc);ctx.translate(-v.cx,-v.cy);ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=rlC(al)*0.45;ctx.drawImage(c,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=rlC(al)*0.1;ctx.drawImage(c,0,0);ctx.restore()}
/* particules déterministes émises par la pointe d'un instrument (brume, gouttes, étincelles) */
function moFx(ctx,tipAt,t,o){ctx.save();ctx.globalCompositeOperation=o.op||'lighter';ctx.lineCap='round';
 for(let i=0;i<o.n;i++){const s=i+(o.seed||0),ph=(rgRnd(s)*o.life+t)%o.life,tb=t-ph;if(tb<o.t0||tb>o.t1)continue;const q=tipAt(tb);if(!q)continue;
  const a=o.dir+(rgRnd(s*3.1+1)-0.5)*o.spread,sp=o.spd*(0.45+rgRnd(s*7.3+2)),k=ph/o.life,x=q[0]+Math.cos(a)*sp*ph,y=q[1]+Math.sin(a)*sp*ph+(o.g||0)*ph*ph;
  ctx.globalAlpha=(1-k)*(o.al||0.8);ctx.fillStyle=ctx.strokeStyle=o.col[i%o.col.length];
  if(o.streak){ctx.lineWidth=o.size*(1-k)+1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*sp*0.06,y-Math.sin(a)*sp*0.06-(o.g||0)*ph*0.1);ctx.stroke()}
  else{ctx.beginPath();ctx.arc(x,y,o.size*(0.35+0.9*rgRnd(s*1.7+3))*(1+(o.grow||0)*k),0,7);ctx.fill()}}ctx.restore()}
/* instruments vectoriels : la pointe est à l'origine, le corps part vers +x */
const moMetal=(ctx,y0,y1,dark)=>{const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,dark?'#8d939b':'#fbfcfd');g.addColorStop(0.35,dark?'#5b6067':'#c9ced4');g.addColorStop(0.55,dark?'#2c2f33':'#8e959d');g.addColorStop(1,dark?'#141518':'#e3e6ea');return g};
function moScaler(ctx,x,y,ang,s){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=46;ctx.shadowOffsetY=22;
 ctx.fillStyle=moMetal(ctx,-24,24);ctx.beginPath();ctx.moveTo(110,-8);ctx.lineTo(214,-24);ctx.lineTo(214,24);ctx.lineTo(110,8);ctx.closePath();ctx.fill();
 const g=ctx.createLinearGradient(0,-36,0,36);g.addColorStop(0,'#5d6168');g.addColorStop(0.28,'#2b2d31');g.addColorStop(1,'#08090a');ctx.fillStyle=g;rlRR(ctx,210,-36,820,72,36);ctx.fill();ctx.shadowColor='transparent';
 ctx.lineCap='round';ctx.strokeStyle='#c9ced4';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(38,-38,116,-4);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(5,-5);ctx.quadraticCurveTo(40,-40,114,-8);ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.16)';rlRR(ctx,236,-29,760,11,5);ctx.fill();ctx.fillStyle=moMetal(ctx,-36,36,1);ctx.fillRect(210,-36,18,72);
 ctx.shadowColor='#36ff8a';ctx.shadowBlur=16;ctx.fillStyle='#62ffaa';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(310+i*34,2,5.5,0,7);ctx.fill()}ctx.restore()}
function moHandpiece(ctx,x,y,ang,s,tool){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=44;ctx.shadowOffsetY=20;
 ctx.save();ctx.translate(0,-92);ctx.rotate(-0.22);ctx.fillStyle=moMetal(ctx,-17,17);rlRR(ctx,10,-17,190,34,14);ctx.fill();ctx.fillStyle=moMetal(ctx,-31,31);ctx.beginPath();ctx.moveTo(190,-19);ctx.lineTo(260,-31);ctx.lineTo(980,-34);ctx.lineTo(980,34);ctx.lineTo(260,31);ctx.lineTo(190,19);ctx.closePath();ctx.fill();ctx.shadowColor='transparent';
 ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=3;for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(330+i*16,-32);ctx.lineTo(330+i*16,32);ctx.stroke()}ctx.fillStyle='rgba(255,255,255,.5)';rlRR(ctx,270,-24,680,7,3);ctx.fill();ctx.restore();
 ctx.fillStyle=moMetal(ctx,-120,-62);rlRR(ctx,-36,-122,74,62,22);ctx.fill();ctx.shadowColor='transparent';ctx.fillStyle='rgba(255,255,255,.6)';rlRR(ctx,-26,-116,54,8,4);ctx.fill();
 if(tool==='bur'){ctx.fillStyle=moMetal(ctx,-62,-24);ctx.fillRect(-5,-62,10,34);const g=ctx.createLinearGradient(-7,0,7,0);g.addColorStop(0,'#8c7a4a');g.addColorStop(0.5,'#f5e7b8');g.addColorStop(1,'#6d5d34');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-7,-30);ctx.lineTo(7,-30);ctx.lineTo(3,0);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<6;i++){ctx.fillRect(-4+((i*5)%8),-27+i*4.4,1.6,1.6)}}
 else{ctx.fillStyle=moMetal(ctx,-62,-36);ctx.fillRect(-5,-62,10,24);const g=ctx.createLinearGradient(-26,0,26,0);g.addColorStop(0,'#c9c6bd');g.addColorStop(0.5,'#fbfaf5');g.addColorStop(1,'#a9a69c');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-13,-40);ctx.lineTo(13,-40);ctx.lineTo(25,0);ctx.lineTo(-25,0);ctx.closePath();ctx.fill();ctx.fillStyle='#6f6c64';ctx.beginPath();ctx.ellipse(0,0,25,6,0,0,7);ctx.fill();ctx.fillStyle='#e9a06a';ctx.beginPath();ctx.ellipse(0,0,14,3.4,0,0,7);ctx.fill()}
 ctx.restore()}
function moCuring(ctx,x,y,ang,s,on){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=44;ctx.shadowOffsetY=20;
 const gw=ctx.createLinearGradient(0,-17,0,17);gw.addColorStop(0,'rgba(255,170,60,.95)');gw.addColorStop(0.5,'rgba(255,214,140,.98)');gw.addColorStop(1,'rgba(150,80,10,.95)');ctx.fillStyle=gw;ctx.beginPath();ctx.moveTo(0,-15);ctx.quadraticCurveTo(120,-24,220,-17);ctx.lineTo(220,17);ctx.quadraticCurveTo(120,10,0,15);ctx.closePath();ctx.fill();
 ctx.fillStyle=moMetal(ctx,-26,26);rlRR(ctx,214,-26,40,52,8);ctx.fill();
 const g=ctx.createLinearGradient(0,-40,0,40);g.addColorStop(0,'#ffffff');g.addColorStop(0.45,'#e7e9ec');g.addColorStop(1,'#9ca1a8');ctx.fillStyle=g;rlRR(ctx,250,-40,760,80,40);ctx.fill();ctx.shadowColor='transparent';
 ctx.fillStyle='#1f6fe0';rlRR(ctx,420,-46,70,18,9);ctx.fill();ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(560,-40,4,80);
 if(on){ctx.globalCompositeOperation='lighter';const r=ctx.createRadialGradient(0,0,0,0,0,140);r.addColorStop(0,'rgba(235,220,255,1)');r.addColorStop(0.25,'rgba(170,90,255,.8)');r.addColorStop(1,'rgba(120,40,255,0)');ctx.globalAlpha=on;ctx.fillStyle=r;ctx.beginPath();ctx.arc(0,0,140,0,7);ctx.fill()}
 ctx.restore()}
function moBrush(ctx,x,y,ang,s){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=40;ctx.shadowOffsetY=18;
 const gb=ctx.createLinearGradient(0,0,120,0);gb.addColorStop(0,'#f7f3ea');gb.addColorStop(0.35,'#e6dccb');gb.addColorStop(1,'#7a5a3c');ctx.fillStyle=gb;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(40,-20,118,-17);ctx.lineTo(118,17);ctx.quadraticCurveTo(40,20,0,0);ctx.closePath();ctx.fill();
 ctx.fillStyle=moMetal(ctx,-19,19);ctx.beginPath();ctx.moveTo(114,-19);ctx.lineTo(214,-16);ctx.lineTo(214,16);ctx.lineTo(114,19);ctx.closePath();ctx.fill();
 const g=ctx.createLinearGradient(0,-17,0,17);g.addColorStop(0,'#ff6b6b');g.addColorStop(0.4,'#d01e2a');g.addColorStop(1,'#6e0b12');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(210,-17);ctx.quadraticCurveTo(600,-14,1000,-9);ctx.quadraticCurveTo(1016,0,1000,9);ctx.quadraticCurveTo(600,14,210,17);ctx.closePath();ctx.fill();ctx.shadowColor='transparent';
 ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.moveTo(230,-11);ctx.quadraticCurveTo(600,-10,960,-6);ctx.lineTo(960,-3);ctx.quadraticCurveTo(600,-6,230,-6);ctx.closePath();ctx.fill();ctx.restore()}
function moLoupe(ctx,cx,cy,r,al,hand){if(al<=0)return;ctx.save();ctx.globalAlpha=rlC(al);ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=40;ctx.shadowOffsetY=16;
 if(hand!==0){ctx.save();ctx.globalAlpha=rlC(al)*(hand==null?1:hand);ctx.translate(cx,cy);ctx.rotate(Math.PI/4);const g=ctx.createLinearGradient(0,-26,0,26);g.addColorStop(0,'#5a3a1e');g.addColorStop(0.4,'#9a6a3a');g.addColorStop(1,'#2e1a0b');ctx.fillStyle=moMetal(ctx,-20,20);ctx.fillRect(r+8,-20,60,40);ctx.fillStyle=g;rlRR(ctx,r+64,-26,300,52,26);ctx.fill();ctx.restore()}
 const gg=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);gg.addColorStop(0,'#fff2c4');gg.addColorStop(0.3,'#d9b45a');gg.addColorStop(0.6,'#8a6420');gg.addColorStop(1,'#f0d58a');ctx.strokeStyle=gg;ctx.lineWidth=24;ctx.beginPath();ctx.arc(cx,cy,r+12,0,Math.PI*2);ctx.stroke();ctx.shadowColor='transparent';
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=rlC(al)*0.22;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(cx-r*0.35,cy-r*0.45,r*0.38,r*0.14,-0.7,0,7);ctx.fill();ctx.restore()}
const moGold=(ctx,x0,y0,x1,y1)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#fff0c2');g.addColorStop(0.35,'#d8b25c');g.addColorStop(0.65,'#9b7228');g.addColorStop(1,'#f3d999');return g};
const moFlash=(ctx,a)=>{if(a>0){ctx.save();ctx.globalAlpha=rlC(a);ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,1920);ctx.restore()}};
/* modèle à instrument : entrée, passage le long de l'arcade (révèle l'après), sortie */
function moTool(ctx,R,t,o,dur,cfg){
 rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),A=R.ha||R.after,B=R.hb||R.before,z=1+0.05*rlS(t/dur),v=moZ(R,moView(R,'arch'),z);
 let P=moPts(R,v,40);if(cfg.rev)P=P.slice().reverse();const th=moTH(R,v),T0=cfg.t0||1.3,T1=cfg.t1||5.6;
 const pAt=tt=>rlS(rlC((tt-T0)/(T1-T0))),jit=tt=>cfg.jit?[Math.sin(tt*31)*cfg.jit,Math.cos(tt*27)*cfg.jit]:[0,0];
 const tipAt=tt=>{if(tt<T0-0.9||tt>T1+0.9)return null;const q=moAt(P,pAt(tt)),j=jit(tt),e=rlO((tt-(T0-0.9))/0.9),x=rlS((tt-T1)/0.9),off=(1-e)+x;return [q[0]+j[0]+cfg.out[0]*off,q[1]+j[1]+cfg.out[1]*off]};
 moDraw(ctx,B,R,v);
 const p=pAt(t),full=seg(T1-0.2,T1+0.9);
 if(p>0&&full<1)moMask(ctx,R,v,A,mx=>moStroke(mx,P,p,th*(cfg.w||1.15)),5);
 if(full>0)moDraw(ctx,A,R,v,rlS(full));
 if(cfg.under)cfg.under(ctx,R,v,t,tipAt,p);
 const q=tipAt(t);if(q){if(cfg.fx)cfg.fx.forEach(f=>moFx(ctx,tipAt,t,{...f,t0:T0-0.2,t1:T1+0.2}));cfg.draw(ctx,q[0],q[1],t,p)}
 moShine(ctx,R,v,seg(T1+1,T1+2.4),1);
 if(t>T1+1.2){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],Math.min(380,th*1.6),t,cfg.seed||4,cfg.spark||'#ffffff')}
 rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(T0+0.4,T0+0.9)),'center',46);
 if(cfg.word)sgCap(ctx,cfg.word,540,330,seg(T0,T0+0.6)*(1-seg(T1-0.4,T1)),'center',{size:26,ls:10,rule:0,ink:cfg.ink||'#ffffff'});
 rlTag(ctx,'APRÈS',540,250,seg(T1+0.5,T1+1.1),'center',48);
 rlChrome(ctx,o,t,dur);rlFade(ctx,t,dur)}

const MO_TPL=[
 /* ---------- inclus (standard) ---------- */
 /* Contraste : avant désaturé à gauche, après en couleur, ligne lumineuse qui balaie */
 {id:'mo-contraste',nom:'Contraste',dur:10,check:4.4,mo:1,cues:{drop:2,hits:[0.4,6.3]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),v=moZ(R,moView(R,'arch'),1.02+0.06*rlS(t/10)),B=R.hb||R.before,A=R.ha||R.after;
  const sx=t<2?1120:t<3.2?rlL(1120,540,rlS(seg(2,3.2))):t<6.2?540+16*Math.sin((t-3.2)*1.7):rlL(540,-40,rlS(seg(6.2,7.4)));
  moDraw(ctx,B,R,v,1,'grayscale(.9) brightness(.8) contrast(1.1)');
  ctx.save();ctx.beginPath();ctx.rect(sx,0,1200,1920);ctx.clip();moDraw(ctx,A,R,v);ctx.restore();
  if(sx>-30&&sx<1110){rlGlowLine(ctx,sx,0,sx,1920,'#ffffff',4,1);const al=seg(2.7,3.3)*(1-seg(6,6.3));
   if(al>0){ctx.save();ctx.globalAlpha=al;ctx.translate(sx,960);ctx.rotate(-Math.PI/2);ctx.font='800 56px Outfit,Arial,sans-serif';ctx.letterSpacing='24px';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=18;
    ctx.fillText('AVANT',420,-58);ctx.fillText('APRÈS',-420,64);ctx.letterSpacing='0px';ctx.restore()}}
  moShine(ctx,R,v,seg(7.6,9),1);if(t>7.4){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,2)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(2.3,2.7)),'center',46);rlTag(ctx,'APRÈS',540,250,seg(7.5,8),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* Cercle d'or : visage en noir et blanc, anneau doré sur le sourire, puis couleur partout */
 {id:'mo-cercle',nom:'Cercle d’or',dur:10,check:4.6,mo:1,portrait:1,cues:{drop:3.6,hits:[0.6,6.2]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),E=rlExtras(R),v=moZ(R,moView(R,'face'),1+0.05*rlS(t/10)),B=R.hb||R.before,A=R.ha||R.after;
  const m=moScr(R,v,R.tcx,R.tcy),r0=Math.max(170,Math.min(380,moTW(R)*v.sc*0.72)),ex=rlS(seg(6,7.6)),r=rlL(r0,1500,ex),aft=t>=3.6;
  moDraw(ctx,E.bw,R,v,1,'brightness(.9)');moDraw(ctx,A,R,v,ex>0?1:0,'grayscale(1) brightness(.9)');
  const k=rlO(seg(0.5,1.5));if(k>0){ctx.save();ctx.beginPath();ctx.arc(m[0],m[1],r*(0.6+0.4*k),0,Math.PI*2);ctx.clip();moDraw(ctx,aft?A:B,R,v);ctx.restore()}
  const ra=Math.max(0,1-ex*1.6)*k;
  if(ra>0){ctx.save();ctx.globalAlpha=ra;ctx.shadowColor='rgba(255,210,120,.7)';ctx.shadowBlur=30;ctx.strokeStyle=moGold(ctx,m[0]-r,m[1]-r,m[0]+r,m[1]+r);ctx.lineWidth=16;ctx.beginPath();ctx.arc(m[0],m[1],r*(0.6+0.4*k),-Math.PI/2,-Math.PI/2+Math.PI*2*rlO(seg(0.5,1.8)));ctx.stroke();
   ctx.shadowBlur=0;ctx.lineWidth=3;ctx.beginPath();ctx.arc(m[0],m[1],r+30,0,Math.PI*2);ctx.stroke();ctx.lineWidth=4;for(let i=0;i<60;i++){const a=i/60*Math.PI*2+t*0.25,l=i%5?10:22;ctx.beginPath();ctx.moveTo(m[0]+Math.cos(a)*(r+40),m[1]+Math.sin(a)*(r+40));ctx.lineTo(m[0]+Math.cos(a)*(r+40+l),m[1]+Math.sin(a)*(r+40+l));ctx.stroke()}ctx.restore()}
  if(t>3.4&&t<4.1){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.sin(Math.PI*seg(3.4,4.1))*0.85;const g=ctx.createRadialGradient(m[0],m[1],0,m[0],m[1],r);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,230,170,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(m[0],m[1],r,0,7);ctx.fill();ctx.restore()}
  const ly=Math.min(1700,m[1]+r0+130);sgCap(ctx,'AVANT',540,ly,seg(1.2,1.8)*(1-seg(3.3,3.6)),'center',{size:30,ls:12,rule:0,ink:'#F3DFA2'});sgCap(ctx,'APRÈS',540,ly,seg(3.8,4.4)*(1-seg(5.8,6.1)),'center',{size:30,ls:12,rule:0,ink:'#F3DFA2'});
  if(t>7.4){rlSparkles(ctx,m[0],m[1],r0*1.2,t,8,'#ffe9a8');sgSerif(ctx,'Nouveau sourire',540,330,76,seg(7.6,8.4),{it:1})}
  rlChrome(ctx,{...o,titre:t<7.3?o.titre:''},t,10);rlFade(ctx,t,10)}},
 /* Trois temps : fenêtre sur le sourire, étapes 1 · 2 · 3 (avant, analyse, après) */
 {id:'mo-trois',nom:'Trois temps',dur:11,check:7.6,mo:1,portrait:1,cues:{drop:6.6,hits:[0.6,3.6,8.8]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),E=rlExtras(R),B=R.hb||R.before,A=R.ha||R.after,W=moView(R,'face'),v=moZ(R,W,1+0.04*rlS(t/11)),tw=moTW(R);
  const m=moScr(R,v,R.tcx,R.tcy),wy=Math.max(700,Math.min(1250,m[1])),win={x:70,y:wy-270,w:940,h:540,r:56},ex=rlS(seg(8.6,10)),box={x:rlL(win.x,0,ex),y:rlL(win.y,0,ex),w:rlL(win.w,1080,ex),h:rlL(win.h,1920,ex),r:rlL(56,0,ex)};
  moDraw(ctx,E.bw,R,v);ctx.fillStyle='rgba(0,0,0,'+(0.5*rlO(seg(0.2,1)))+')';ctx.fillRect(0,0,1080,1920);
  const k=rlO(seg(0.6,1.4)),step=t<3.6?0:t<6.6?1:2,sc=rlL(820/tw,v.sc,ex),cx=rlL(R.tcx,v.cx,ex),cy=rlL(R.tcy,v.cy,ex);
  if(k>0){ctx.save();ctx.globalAlpha=k;ctx.translate(540,wy);ctx.scale(0.9+0.1*k,0.9+0.1*k);ctx.translate(-540,-wy);ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=60;ctx.fillStyle='#000';rlRR(ctx,box.x,box.y,box.w,box.h,box.r);ctx.fill();ctx.restore();
   const wp=rlS(seg(6.6,7.6));moBox(ctx,B,R,box,cx,cy,sc,k);
   if(step===1){ctx.save();rlRR(ctx,box.x,box.y,box.w,box.h,box.r);ctx.clip();ctx.translate(box.x+box.w/2,box.y+box.h/2);ctx.scale(Math.max(sc,box.w/R.w),Math.max(sc,box.w/R.w));ctx.translate(-cx,-cy);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.3+0.2*Math.sin(t*6);ctx.drawImage(R.bblue,0,0,R.w,R.h);ctx.restore();
    const sy=box.y+box.h*((t-3.6)/1.5%1);rlGlowLine(ctx,box.x+20,sy,box.x+box.w-20,sy,'#7fe3ff',3,0.9)}
   if(wp>0){ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w*wp,box.h);ctx.clip();moBox(ctx,A,R,box,cx,cy,sc);ctx.restore();if(wp<1)rlGlowLine(ctx,box.x+box.w*wp,box.y,box.x+box.w*wp,box.y+box.h,'#ffffff',4,1)}
   ctx.save();ctx.globalAlpha=k*(1-ex);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;rlRR(ctx,box.x,box.y,box.w,box.h,box.r);ctx.stroke();ctx.restore()}
  const sa=k*(1-seg(8.4,8.9));if(sa>0){ctx.save();ctx.globalAlpha=sa;const xs=[340,540,740];ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(xs[0],250);ctx.lineTo(xs[2],250);ctx.stroke();
   ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(xs[0],250);ctx.lineTo(rlL(xs[0],xs[2],rlC((t-1)/7)),250);ctx.stroke();
   xs.forEach((x,i)=>{const on=i<=step,cur=i===step;ctx.save();if(cur){ctx.shadowColor='#fff';ctx.shadowBlur=26}ctx.fillStyle=on?'#fff':'#2a2a2a';ctx.beginPath();ctx.arc(x,250,cur?50+4*Math.sin(t*5):42,0,7);ctx.fill();ctx.restore();ctx.font='800 44px Outfit,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=on?'#0A0A0A':'#888';ctx.fillText(String(i+1),x,252)});ctx.restore();
   const names=['AVANT','ANALYSE','APRÈS'],ly=Math.min(1760,win.y+win.h+90);rlTag(ctx,names[step],540,ly,rlC((t-[0.8,3.6,6.6][step])*3),'center',44)}
  if(t>9.6){rlSparkles(ctx,m[0],m[1],300,t,6);rlTag(ctx,'APRÈS',540,250,seg(9.6,10.1),'center',48)}
  rlChrome(ctx,{...o,titre:t>1&&t<9.5?'':o.titre},t,11);rlFade(ctx,t,11)}},
 /* Album : trois photos instantanées qui tombent, puis zoom sur le portrait après */
 {id:'mo-album',nom:'Album',dur:10,check:6.6,mo:1,portrait:1,cues:{drop:3.4,hits:[0.8,2.1,3.4]},frame(ctx,R,t,o){
  const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,tw=moTW(R),fc=moFaceC(R),cam=1+0.35*rlS(seg(6.6,10));
  rlBase(ctx,'#EEE8DF','#D8CFC2');ctx.save();ctx.globalAlpha=0.06;ctx.fillStyle='#000';for(let i=0;i<40;i++){ctx.fillRect(0,i*48,1080,1)}ctx.restore();
  ctx.save();ctx.translate(540,1010);ctx.scale(cam,cam);ctx.translate(-540,-1010);
  const card=(img,cx,cy,rot,sc,cap,ic,in0,isFace)=>{const p=rlO(seg(in0,in0+0.9));if(p<=0)return;const fl=Math.sin(t*1.3+in0)*6;ctx.save();ctx.translate(cx+(1-p)*500,cy-(1-p)*1500+fl);ctx.rotate((rot+(1-p)*25)*Math.PI/180);ctx.scale(sc,sc);
   ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=50;ctx.shadowOffsetY=24;ctx.fillStyle='#FDFCF8';ctx.fillRect(-330,-380,660,780);ctx.shadowColor='transparent';
   const bx={x:-290,y:-340,w:580,h:580};if(isFace)moBox(ctx,img,R,bx,fc[0],fc[1],580/(fc[2]*1.5));else moBox(ctx,img,R,bx,R.tcx,R.tcy,580/(tw*1.25));
   const dv=rlC((t-in0-0.6)/0.8);ctx.fillStyle='rgba(255,255,255,'+(0.85*(1-dv))+')';ctx.fillRect(bx.x,bx.y,bx.w,bx.h);
   ctx.fillStyle='#2A2622';ctx.font='italic 500 76px '+SG_F;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(cap,0,335,560);ctx.restore()};
  card(B,330,720,-9,0.8,'Avant','',0.5);card(A,760,840,7,0.8,'Après','',1.8);card(A,540,1330,-2,0.98,String(o.nom||'').trim()||'Nouveau sourire','',3.1,1);
  ctx.restore();
  if(t>4.4){const sp=seg(4.4,5.6);ctx.save();ctx.globalCompositeOperation='lighter';const x=rlL(-300,1400,sp),g=ctx.createLinearGradient(x-200,0,x+200,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.translate(540,960);ctx.rotate(0.3);ctx.translate(-540,-960);ctx.fillRect(x-200,-300,400,2600);ctx.restore()}
  if(o.titre){const g=ctx.createLinearGradient(0,0,0,320);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,1080,320)}
  rlChrome(ctx,{...o,nom:''},t,10);rlFade(ctx,t,10)}},

 /* ---------- Premium ---------- */
 /* Cristal : l'avant façon radiographie, une ligne de scan révèle l'après */
 {id:'mo-cristal',nom:'Cristal',dur:10,check:3.6,mo:1,premium:1,cues:{drop:1.6,hits:[0.4,5.2]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),E=rlExtras(R),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'arch'),1.04+0.05*rlS(t/10));
  if(!R.moX){const c=document.createElement('canvas');c.width=B.width||R.w;c.height=B.height||R.h;const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.9) brightness(.72)';x.drawImage(B,0,0,c.width,c.height);x.filter='none';x.globalCompositeOperation='overlay';x.fillStyle='#2a7dc0';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';R.moX=c}
  const by=t<1.6?-10:rlL(-10,1940,rlS(seg(1.6,5.2)));
  moDraw(ctx,R.moX,R,v,rlO(seg(0,0.8)));
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(0.45+0.25*Math.sin(t*5))*(1-seg(5,5.6));moDraw(ctx,E.edge,R,v);ctx.restore();
  if(t<5.6){ctx.save();ctx.strokeStyle='rgba(110,215,255,.13)';ctx.lineWidth=1.5;for(let y=(t*90)%90;y<1920;y+=90){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke()}for(let x=(t*40)%90;x<1080;x+=90){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke()}ctx.restore()}
  if(by>0){ctx.save();ctx.beginPath();ctx.rect(0,0,1080,by);ctx.clip();moDraw(ctx,A,R,v);ctx.restore();
   if(by<1920){const g=ctx.createLinearGradient(0,by-160,0,by);g.addColorStop(0,'rgba(95,225,255,0)');g.addColorStop(1,'rgba(95,225,255,.35)');ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(0,by-160,1080,160);ctx.restore();rlGlowLine(ctx,0,by,1080,by,'#7fe9ff',5,1)}}
  if(t<5){const txt='SCAN DU SOURIRE',n=Math.ceil(txt.length*seg(0.4,1.4));rlTag(ctx,txt.slice(0,n)+(Math.floor(t*4)%2?'_':''),80,250,1-seg(4.6,5),'left',36);
   ctx.save();ctx.font='600 26px Outfit,Arial,sans-serif';ctx.fillStyle='rgba(127,233,255,.85)';ctx.textAlign='right';ctx.globalAlpha=seg(1,1.6)*(1-seg(4.6,5));ctx.fillText(Math.round(100*seg(1.6,5.2))+' %',1000,252);ctx.restore()}
  moShine(ctx,R,v,seg(5.8,7.2),1);if(t>5.6){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,9,'#e8fbff');rlTag(ctx,'NOUVEAU SOURIRE',540,250,seg(5.8,6.4),'center',44)}
  rlChrome(ctx,{...o,titre:t>5.6?o.titre:''},t,10);rlFade(ctx,t,10)}},
 /* Détartrage : l'insert ultrasonique glisse le long des dents, brume d'eau */
 {id:'mo-detartrage',nom:'Détartrage',dur:10,check:3.8,mo:1,premium:1,cues:{drop:1.3,hits:[5.6,7]},frame(ctx,R,t,o){
  moTool(ctx,R,t,o,10,{rev:1,jit:5,out:[900,-500],word:'DÉTARTRAGE',seed:3,draw:(c,x,y)=>moScaler(c,x,y,-0.5,0.95),
   fx:[{n:46,life:0.7,dir:-2.4,spread:1.8,spd:260,size:9,grow:2,col:['#dff6ff','#ffffff','#b6e7ff'],al:0.55,seed:11}]})}},
 /* Polissage : contre-angle et cupule, gouttelettes, éclat final */
 {id:'mo-polissage',nom:'Polissage',dur:10,check:4,mo:1,premium:1,cues:{drop:1.3,hits:[5.6,7]},frame(ctx,R,t,o){
  moTool(ctx,R,t,o,10,{jit:9,out:[900,300],word:'POLISSAGE',seed:5,w:1.25,draw:(c,x,y,tt)=>moHandpiece(c,x,y,Math.PI/2-0.55+0.04*Math.sin(tt*20),1),
   fx:[{n:40,life:0.55,dir:-Math.PI/2,spread:3.2,spd:520,size:6,g:900,col:['#ffffff','#d8f0ff'],al:0.75,seed:21},{n:18,life:0.9,dir:0,spread:6.2,spd:120,size:14,grow:2.5,col:['#ffffff'],al:0.25,seed:31}]})}},
 /* Lumière bleue : lampe à photopolymériser, halo violet qui « fixe » le nouveau sourire */
 {id:'mo-lumiere',nom:'Lumière bleue',dur:10,check:4,mo:1,premium:1,cues:{drop:1.3,hits:[5.6,7]},frame(ctx,R,t,o){
  moTool(ctx,R,t,o,10,{rev:1,out:[-900,-400],word:'PHOTOPOLYMÉRISATION',ink:'#d7b8ff',seed:7,spark:'#e6d4ff',w:1.2,
   under:(c,R,v,tt,tipAt)=>{const q=tipAt(tt);if(!q)return;const on=rlC((tt-1)/0.4)*rlC((6.3-tt)/0.4);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=on*(0.75+0.25*Math.sin(tt*40));const g=c.createRadialGradient(q[0],q[1],0,q[0],q[1],420);g.addColorStop(0,'rgba(220,190,255,.9)');g.addColorStop(0.3,'rgba(150,70,255,.45)');g.addColorStop(1,'rgba(90,20,255,0)');c.fillStyle=g;c.fillRect(q[0]-420,q[1]-420,840,840);c.restore()},
   draw:(c,x,y,tt)=>moCuring(c,x,y,Math.PI+0.45,0.95,rlC((tt-1)/0.4)*rlC((6.3-tt)/0.4)),
   fx:[{n:24,life:0.8,dir:0,spread:6.2,spd:160,size:5,col:['#e9dcff','#b58cff'],al:0.7,seed:41}]})}},
 /* Fraise diamantée : contre-angle, étincelles et spray */
 {id:'mo-fraise',nom:'Fraise diamantée',dur:10,check:4.2,mo:1,premium:1,cues:{drop:1.3,hits:[5.6,7]},frame(ctx,R,t,o){
  moTool(ctx,R,t,o,10,{out:[-900,400],jit:4,word:'PRÉPARATION',ink:'#F3DFA2',seed:9,spark:'#fff1c9',draw:(c,x,y,tt)=>moHandpiece(c,x,y,-Math.PI/2+0.55+0.03*Math.sin(tt*24),1,'bur'),
   fx:[{n:44,life:0.38,dir:Math.PI/2,spread:2.6,spd:900,size:3,g:1400,streak:1,col:['#fff4d0','#ffd27a','#ffffff'],al:0.9,seed:51},{n:20,life:0.7,dir:-Math.PI/2,spread:2.4,spd:300,size:8,grow:2,col:['#e8f6ff'],al:0.35,seed:61}]})}},
 /* Pinceau : le nouveau sourire est « peint » par touches */
 {id:'mo-pinceau',nom:'Pinceau',dur:10,check:4.4,mo:1,premium:1,cues:{drop:1.3,hits:[6,7.2]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),A=R.ha||R.after,B=R.hb||R.before,v=moZ(R,moView(R,'arch'),1+0.05*rlS(t/10)),P=moPts(R,v,40),th=moTH(R,v);
  const n=9,Z=[];for(let i=0;i<=n;i++){const q=moAt(P,i/n),q2=moAt(P,Math.min(1,i/n+0.02)),dx=q2[0]-q[0],dy=q2[1]-q[1],l=Math.hypot(dx,dy)||1,s=(i%2?1:-1)*th*0.55;Z.push([q[0]-dy/l*s,q[1]+dx/l*s])}
  const Zs=[];for(let i=0;i<n;i++)for(let k=0;k<8;k++){const u=k/8;Zs.push([rlL(Z[i][0],Z[i+1][0],u)+Math.sin((i*8+k)*1.3)*8,rlL(Z[i][1],Z[i+1][1],u)])}Zs.push(Z[n]);
  const T0=1.3,T1=6,pAt=tt=>rlS(rlC((tt-T0)/(T1-T0))),p=pAt(t),full=seg(T1-0.2,T1+0.9);
  const tipAt=tt=>{if(tt<T0-0.9||tt>T1+0.9)return null;const q=moAt(Zs,pAt(tt)),e=rlO((tt-(T0-0.9))/0.9),x=rlS((tt-T1)/0.9),off=(1-e)+x;return [q[0]+700*off,q[1]-700*off]};
  moDraw(ctx,B,R,v);if(p>0&&full<1)moMask(ctx,R,v,A,mx=>{moStroke(mx,Zs,p,th*0.62);mx.globalAlpha=0.5;moStroke(mx,P,p*0.95,th*0.9)},3);if(full>0)moDraw(ctx,A,R,v,rlS(full));
  const q=tipAt(t);if(q){moFx(ctx,tipAt,t,{n:16,life:0.6,dir:Math.PI/2,spread:2,spd:120,size:4,g:300,col:['#ffffff','#f3ede2'],al:0.6,op:'source-over',seed:71,t0:T0,t1:T1});moBrush(ctx,q[0],q[1],-0.8+0.08*Math.sin(t*9),1)}
  moShine(ctx,R,v,seg(7.1,8.5),1);if(t>7.1){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],320,t,11)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(1.7,2.2)),'center',46);sgSerif(ctx,'L’art du sourire',540,300,74,seg(1.6,2.3)*(1-seg(5.4,6)),{it:1});rlTag(ctx,'APRÈS',540,250,seg(6.5,7.1),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* Loupe : une loupe dorée parcourt le visage et montre l'après, puis s'agrandit */
 {id:'mo-loupe',nom:'Loupe',dur:10,check:4.4,mo:1,premium:1,portrait:1,cues:{drop:5.6,hits:[1,4.4]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'face'),1+0.04*rlS(t/10)),m=moScr(R,v,R.tcx,R.tcy);
  const r0=Math.max(190,Math.min(300,moTW(R)*v.sc*0.75)),pa=rlS(seg(0.6,4.4)),ex=rlS(seg(5.6,7)),ang=rlL(2.6,0,pa),orb=rlL(560,0,pa),lx=m[0]+Math.cos(ang)*orb*0.8,ly=m[1]+Math.sin(ang)*orb,r=rlL(r0,1600,ex),zm=rlL(1.45,1,ex);
  moDraw(ctx,B,R,v);
  if(t>0.4){ctx.save();ctx.beginPath();ctx.arc(lx,ly,r,0,Math.PI*2);ctx.clip();ctx.translate(lx,ly);ctx.scale(zm,zm);ctx.translate(-lx,-ly);moDraw(ctx,A,R,v);ctx.restore();
   moLoupe(ctx,lx,ly,r,rlO(seg(0.4,1))*(1-rlS(seg(5.8,6.6))),1-ex)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(3.6,4.2)),'center',46);sgCap(ctx,'APRÈS',540,Math.min(1700,ly+r0+120),seg(4.2,4.8)*(1-seg(5.4,5.8)),'center',{size:30,ls:12,rule:0,ink:'#F3DFA2'});
  if(t>7){moShine(ctx,R,v,seg(7,8.4),1);rlSparkles(ctx,m[0],m[1],r0*1.3,t,12,'#ffe9a8');rlTag(ctx,'APRÈS',540,250,seg(7,7.6),'center',48)}
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* Aligneur : une gouttière lumineuse flotte en 3D puis se pose sur le sourire */
 {id:'mo-aligneur',nom:'Aligneur',dur:11,check:2.6,mo:1,premium:1,cues:{drop:6,hits:[0.6,4.6]},frame(ctx,R,t,o){
  rlBase(ctx,'#02060c');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,tw=moTW(R),v=moZ(R,moView(R,'arch'),1+0.04*rlS(t/11)),mv=rlS(seg(4.4,6)),aft=t>=6;
  const bg=rlL(0.22,1,mv);moDraw(ctx,aft?A:B,R,v,1,bg<1?'brightness('+bg.toFixed(2)+') saturate('+bg.toFixed(2)+')':null);
  if(!aft){ctx.save();ctx.globalAlpha=0.5*(1-mv);const g=ctx.createRadialGradient(540,860,50,540,860,900);g.addColorStop(0,'rgba(40,120,200,.35)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,0,1080,1920);ctx.restore()}
  const tgt=moScr(R,v,R.tcx,R.tcy),sx=rlL(540,tgt[0],mv),sy=rlL(860,tgt[1],mv),an=rlL(0.08*Math.sin(t*1.2),v.ang,mv),sc=rlL(900/tw,v.sc,mv),sq=rlL(0.82+0.12*Math.sin(t*1.5),1,mv),al=rlO(seg(0.4,1.4))*(1-rlS(seg(6,7)));
  if(al>0&&!R.noTeeth){const dw=(img,a)=>{ctx.save();ctx.globalAlpha=a;ctx.translate(sx,sy);ctx.rotate(an);ctx.scale(sc,sc*sq);ctx.translate(-R.tcx,-R.tcy);ctx.drawImage(img,0,0,R.w,R.h);ctx.restore()};
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.filter='blur(10px)';dw(R.blue,al*0.9);ctx.filter='none';dw(R.blue,al*0.8);dw(R.white,al);ctx.restore()}
  if(!aft){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const x=rgRnd(i)*1080,y=(rgRnd(i+50)*1920-t*40*(0.5+rgRnd(i+9)))%1920,yy=y<0?y+1920:y;ctx.globalAlpha=(0.25+0.5*rgRnd(i+3))*(1-mv);ctx.fillStyle='#8fd3ff';ctx.beginPath();ctx.arc(x,yy,1.5+3*rgRnd(i+7),0,7);ctx.fill()}ctx.restore()}
  const ta=seg(0.9,1.7)*(1-seg(4,4.5));sgCap(ctx,'ORTHODONTIE INVISIBLE',540,1260,ta,'center',{size:30,ls:12,rule:0,ink:'#bfe6ff'});const nm=String(o.nom||'').trim();if(nm)sgSerif(ctx,nm,540,1360,64,seg(1.3,2.1)*(1-seg(4,4.5)),{it:1});
  moFlash(ctx,0.9*Math.sin(Math.PI*seg(5.8,6.5)));
  if(aft){moShine(ctx,R,v,seg(6.8,8.2),1);const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,13,'#e6f6ff');rlTag(ctx,'APRÈS',540,250,seg(6.4,7),'center',48)}
  rlChrome(ctx,{...o,titre:aft?o.titre:'',nom:aft?o.nom:''},t,11);rlFade(ctx,t,11)}},
 /* Parcours : avant en haut, barre de progression du traitement, après en bas, puis plein écran */
 {id:'mo-parcours',nom:'Parcours',dur:11,check:6.4,mo:1,premium:1,cues:{drop:4,hits:[0.5,8]},frame(ctx,R,t,o){
  rlBase(ctx,'#0b0b0d','#1d1f24');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,tw=moTW(R),z=1+0.05*rlS(t/11),ex=rlS(seg(8,9.4));
  const top={x:50,y:250,w:980,h:640,r:44},bot0={x:50,y:1060,w:980,h:640,r:44},bot={x:rlL(50,0,ex),y:rlL(1060,0,ex),w:rlL(980,1080,ex),h:rlL(640,1920,ex),r:rlL(44,0,ex)};
  const a1=rlO(seg(0.2,1)),sc=980/(tw*1.2)*z;
  if(a1>0&&ex<1){ctx.save();ctx.globalAlpha=a1*(1-ex);ctx.translate(-(1-a1)*300,0);ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=50;ctx.fillStyle='#000';rlRR(ctx,top.x,top.y,top.w,top.h,top.r);ctx.fill();ctx.restore();ctx.save();ctx.translate(-(1-a1)*300,0);moBox(ctx,B,R,top,R.tcx,R.tcy,sc,a1*(1-ex));ctx.restore();rlLabel(ctx,'AVANT',210,top.y+70,a1*(1-ex))}
  const pb=seg(1.2,4),ba=rlO(seg(0.9,1.4))*(1-seg(7.8,8.2));
  if(ba>0){ctx.save();ctx.globalAlpha=ba;ctx.fillStyle='rgba(255,255,255,.15)';rlRR(ctx,120,965,840,14,7);ctx.fill();const g=ctx.createLinearGradient(120,0,960,0);g.addColorStop(0,'#8BEAD6');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;ctx.shadowColor='#8BEAD6';ctx.shadowBlur=20;rlRR(ctx,120,965,Math.max(14,840*rlS(pb)),14,7);ctx.fill();ctx.shadowBlur=0;
   for(let i=0;i<5;i++){const x=120+840*i/4,on=rlS(pb)>=i/4-0.001;ctx.fillStyle=on?'#fff':'#444';ctx.beginPath();ctx.arc(x,972,on?13:10,0,7);ctx.fill()}
   ctx.font='700 30px Outfit,Arial,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='left';ctx.letterSpacing='6px';ctx.fillText('TRAITEMENT',120,935);ctx.textAlign='right';ctx.fillText(Math.round(100*rlS(pb))+' %',960,935);ctx.letterSpacing='0px';ctx.restore()}
  const rv=rlS(seg(4,5.2));
  if(rv>0){ctx.save();ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=50;ctx.fillStyle='#000';rlRR(ctx,bot.x,bot.y,bot.w,bot.h,bot.r);ctx.fill();ctx.restore();
   const bsc=rlL(sc,1080/(tw*1.2),ex);moBox(ctx,B,R,bot,R.tcx,R.tcy,rlL(sc,1080/(tw*1.2),ex),1,'brightness(.35) grayscale(.6)');ctx.save();ctx.beginPath();ctx.rect(bot.x,bot.y,bot.w*rv,bot.h);ctx.clip();moBox(ctx,A,R,bot,R.tcx,R.tcy,bsc);ctx.restore();if(rv<1)rlGlowLine(ctx,bot.x+bot.w*rv,bot.y,bot.x+bot.w*rv,bot.y+bot.h,'#ffffff',4,1);
   rlLabel(ctx,'APRÈS',rlL(870,540,ex),rlL(bot0.y+70,250,ex),rlO(seg(5,5.5)),1)}
  else if(ba>0){ctx.save();ctx.globalAlpha=ba*0.6;ctx.strokeStyle='rgba(255,255,255,.35)';ctx.setLineDash([14,12]);ctx.lineWidth=3;rlRR(ctx,bot0.x,bot0.y,bot0.w,bot0.h,bot0.r);ctx.stroke();ctx.restore();sgCap(ctx,'RÉSULTAT',540,bot0.y+bot0.h/2,ba*0.7*(0.6+0.4*Math.sin(t*4)),'center',{size:30,ls:12,rule:0})}
  if(t>9.4){const c=[540,960];rlSparkles(ctx,c[0],c[1],320,t,14)}
  rlChrome(ctx,{...o,titre:t>9?o.titre:''},t,11);rlFade(ctx,t,11)}},
 /* Ortho : portrait avant, balayage lumineux, portrait après, puis double portrait côte à côte */
 {id:'mo-ortho',nom:'Ortho',dur:10,check:7.6,mo:1,premium:1,portrait:1,cues:{drop:3.4,hits:[0.4,6.6]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'face'),1.02+0.05*rlS(t/6.6)),m=moScr(R,v,R.tcx,R.tcy),fc=moFaceC(R);
  if(t<6.6){moDraw(ctx,t<3.6?B:A,R,v);
   if(t>2.8&&t<4.4){const sp=seg(2.8,4.4),x=rlL(-500,1600,sp);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(x-260,0,x+260,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.5,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.translate(540,960);ctx.rotate(0.4);ctx.translate(-540,-960);ctx.fillRect(x-260,-400,520,2800);ctx.restore()}
   moFlash(ctx,0.85*Math.sin(Math.PI*seg(3.35,3.9)));
   sgCap(ctx,'TRAITEMENT ORTHODONTIQUE',540,330,seg(0.6,1.2)*(1-seg(2.6,3)),'center',{size:26,ls:10,rule:0});rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(2.8,3.3)),'center',46);
   if(t>3.9){rlSparkles(ctx,m[0],m[1],280,t,15);rlTag(ctx,'APRÈS',540,250,seg(4,4.6)*(1-seg(6.2,6.6)),'center',48)}}
  else{const p=rlO(seg(6.6,7.4)),w=532,sc=w/(fc[2]*1.35),z=1+0.05*rlS(seg(6.6,10));
   ctx.save();ctx.translate(-(1-p)*600,0);moBox(ctx,B,R,{x:0,y:0,w,h:1920},fc[0],fc[1],sc*z);ctx.restore();ctx.save();ctx.translate((1-p)*600,0);moBox(ctx,A,R,{x:548,y:0,w,h:1920},fc[0],fc[1],sc*z);ctx.restore();
   ctx.fillStyle='#0A0A0A';ctx.fillRect(532,0,16,1920);ctx.fillStyle='#fff';ctx.fillRect(538,0,4,1920*p);rlLabel(ctx,'AVANT',266,1380,seg(7.2,7.7));rlLabel(ctx,'APRÈS',814,1380,seg(7.4,7.9),1)}
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}}
];
RL_TPL.splice(SG_TPL.length,0,...MO_TPL);
