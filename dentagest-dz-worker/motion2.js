/* ---------- Collection Motion · vague 2 : mouvements de caméra, morphing, portrait vivant, analyse, glitch, rythme, tuiles ---------- */
/* image plein cadre dans un tampon (pour découper, onduler ou retourner sans redessiner la photo à chaque bande) */
function moFrameBuf(key,img,R,v,flt){const c=sgBuf(key,1080,1920),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.filter='none';x.fillStyle='#000';x.fillRect(0,0,1080,1920);moDraw(x,img,R,v,1,flt);return c}
/* ondulation horizontale par bandes (effet « liquide ») */
function moWave(ctx,buf,amp,t,al){if(al<=0)return;ctx.save();ctx.globalAlpha=rlC(al);if(amp<0.5){ctx.drawImage(buf,0,0);ctx.restore();return}const st=12;for(let y=0;y<1920;y+=st){const dx=amp*Math.sin(y/70+t*7)+amp*0.4*Math.sin(y/23-t*4);ctx.drawImage(buf,0,y,1080,st,dx,y,1080,st)}ctx.restore()}
/* points de contour pour le maillage « analyse » (calculés une fois par paire de photos) */
function moLandmarks(R){if(R.moLm)return R.moLm;const E=rlExtras(R),c=E.edge,x=c.getContext('2d'),W=c.width,H=c.height,d=x.getImageData(0,0,W,H).data,k=R.w/W,b=R.tb,pad=(b.x1-b.x0)*0.25,pts=[];
 const x0=Math.max(0,(b.x0-pad)/k|0),x1=Math.min(W-1,(b.x1+pad)/k|0),y0=Math.max(0,(b.y0-pad*1.4)/k|0),y1=Math.min(H-1,(b.y1+pad*1.2)/k|0);
 for(let i=0;i<4000&&pts.length<70;i++){const px=x0+Math.floor(rgRnd(i*1.7)*(x1-x0)),py=y0+Math.floor(rgRnd(i*2.3+5)*(y1-y0));if(d[(py*W+px)*4+3]>150&&pts.every(q=>Math.hypot(q[0]-px*k,q[1]-py*k)>(b.x1-b.x0)*0.06))pts.push([px*k,py*k])}
 const lines=[];pts.forEach((p,i)=>{const n=pts.map((q,j)=>[j,Math.hypot(q[0]-p[0],q[1]-p[1])]).filter(z=>z[0]!==i).sort((a,b)=>a[1]-b[1]).slice(0,2);n.forEach(([j])=>{if(j>i)lines.push([i,j])})});
 return R.moLm={pts,lines}}

const MO_TPL2=[
 /* inclus : plongée continue du visage vers les dents, flash, retour sur le visage après */
 {id:'mo-plongee',nom:'Plongée',dur:10,check:4.4,mo:1,portrait:1,cues:{drop:3.7,hits:[0.5,7.4]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,W=moView(R,'face'),M=moZ(R,moView(R,'mouth'),1.5);
  const v=t<1?moZ(R,W,1+0.02*t):t<3.7?moMix(R,moZ(R,W,1.02),M,rlS(seg(1,3.7))):t<5?moZ(R,M,1+0.03*seg(3.7,5)):t<7.4?moMix(R,moZ(R,M,1.03),W,rlS(seg(5,7.4))):moZ(R,W,1+0.04*seg(7.4,10));
  const dive=t>1&&t<3.7?Math.sin(Math.PI*seg(1,3.7)):t>5&&t<7.4?Math.sin(Math.PI*seg(5,7.4)):0;
  moDraw(ctx,t<3.85?B:A,R,v,1,dive>0.15?'blur('+(dive*6).toFixed(1)+'px)':null);
  moFlash(ctx,0.95*Math.sin(Math.PI*seg(3.6,4.15)));
  if(t>4&&t<5.2)moShine(ctx,R,v,seg(4.1,5.1),1);
  if(t>7.4){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,16)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(2.8,3.3)),'center',46);rlTag(ctx,'APRÈS',540,250,seg(4.2,4.8),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* inclus : écran partagé vivant, les deux moitiés glissent en sens opposé puis l'après prend tout l'écran */
 {id:'mo-duo',nom:'Duo vivant',dur:10,check:3.4,mo:1,cues:{drop:6.2,hits:[0.4,6.2]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,tw=moTW(R),sc=1080/(tw*1.15),pan=tw*0.12*Math.sin(t*0.8),m=rlS(seg(6.2,7.4)),sx=rlL(540,0,m),a1=rlO(seg(0,0.8));
  ctx.save();ctx.translate(0,-(1-a1)*400);moBox(ctx,B,R,{x:0,y:0,w:Math.max(1,sx-4),h:1920},R.tcx-tw*0.22,R.tcy-pan,sc,1,'saturate(.75)');ctx.restore();
  ctx.save();ctx.translate(0,(1-a1)*400);moBox(ctx,A,R,{x:sx+4*(1-m),y:0,w:1080-sx-4*(1-m),h:1920},m>0.5?R.tcx:R.tcx+tw*0.22*(1-m),R.tcy+pan*(1-m),sc*(1+0.04*m));ctx.restore();
  if(m<1){ctx.fillStyle='#fff';ctx.fillRect(sx-4,0,8,1920)}
  rlLabel(ctx,'AVANT',sx/2,1380,a1*(1-m*2));rlLabel(ctx,'APRÈS',sx+(1080-sx)/2,1380,a1,1);
  if(t>7.4){const c=[540,960];rlSparkles(ctx,c[0],c[1],320,t,17)}
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},

 /* Premium : métamorphose « liquide » de l'avant vers l'après */
 {id:'mo-metamorphose',nom:'Métamorphose',dur:10,check:4.3,mo:1,premium:1,cues:{drop:2.6,hits:[0.4,6]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'arch'),1.03+0.07*rlS(t/10)),p=rlS(seg(2.6,6)),amp=Math.sin(Math.PI*p)*26;
  const bB=moFrameBuf('mw1',B,R,v);moWave(ctx,bB,amp,t,1);if(p>0){const bA=moFrameBuf('mw2',A,R,v);moWave(ctx,bA,amp,t+0.5,p)}
  const c=moScr(R,v,R.tcx,R.tcy),g=Math.sin(Math.PI*p);if(g>0.01){ctx.save();ctx.globalCompositeOperation='lighter';const r=rlL(120,900,p),gr=ctx.createRadialGradient(c[0],c[1],r*0.6,c[0],c[1],r);gr.addColorStop(0,'rgba(160,230,255,0)');gr.addColorStop(0.8,'rgba(160,230,255,'+(0.35*g)+')');gr.addColorStop(1,'rgba(160,230,255,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,1080,1920);ctx.restore()}
  moShine(ctx,R,v,seg(6.2,7.6),1);if(t>6)rlSparkles(ctx,c[0],c[1],320,t,18,'#e8fbff');
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(2.4,2.9)),'center',46);sgCap(ctx,'MÉTAMORPHOSE',540,250,seg(2.8,3.4)*(1-seg(5.4,5.9)),'center',{size:30,ls:14,rule:0,ink:'#bfefff'});rlTag(ctx,'APRÈS',540,250,seg(6,6.6),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* Premium : portrait vivant en 2,5D (arrière-plan flou qui bouge plus que le visage) */
 {id:'mo-vivant',nom:'Portrait vivant',dur:10,check:6.6,mo:1,premium:1,portrait:1,cues:{drop:4.6,hits:[0.5,4.6]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),E=rlExtras(R),B=R.hb||R.before,A=R.ha||R.after,aft=t>=4.6,W=moView(R,'face'),fc=moFaceC(R);
  const ox=Math.sin(t*0.7)*1,oy=Math.cos(t*0.55)*1,z=1+0.06*rlS(t/10);
  /* arrière-plan : grande amplitude */
  moDraw(ctx,aft?E.blurA:E.blurB,R,moZ(R,W,z*1.18,ox*fc[2]*0.06,oy*fc[2]*0.04),1,'brightness(.8)');
  /* visage net, masque adouci, petite amplitude */
  const v=moZ(R,W,z*1.04,-ox*fc[2]*0.015,-oy*fc[2]*0.01),f=moScr(R,v,fc[0],fc[1]),rad=Math.max(330,fc[2]*v.sc*0.95);
  const c=sgBuf('mv',1080,1920),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.clearRect(0,0,1080,1920);moDraw(x,aft?A:B,R,v);x.globalCompositeOperation='destination-in';
  const g=x.createRadialGradient(f[0],f[1]+rad*0.1,rad*0.55,f[0],f[1]+rad*0.1,rad*1.25);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,1080,1920);x.globalCompositeOperation='source-over';
  ctx.save();ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=60;ctx.drawImage(c,0,0);ctx.restore();
  /* reflet de lumière qui traverse au changement */
  if(t>3.8&&t<5.6){const sp=seg(3.8,5.6),xx=rlL(-500,1600,sp);ctx.save();ctx.globalCompositeOperation='lighter';const gg=ctx.createLinearGradient(xx-260,0,xx+260,0);gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(0.5,'rgba(255,255,255,.6)');gg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gg;ctx.translate(540,960);ctx.rotate(0.35);ctx.translate(-540,-960);ctx.fillRect(xx-260,-400,520,2800);ctx.restore()}
  moFlash(ctx,0.6*Math.sin(Math.PI*seg(4.4,4.9)));
  if(aft){moShine(ctx,R,v,seg(5.2,6.6),1);const m=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,m[0],m[1],260,t,19)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(3.8,4.3)),'center',46);rlTag(ctx,'APRÈS',540,250,seg(4.9,5.5),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}},
 /* Premium : analyse façon IA (maillage de points, barres de progression), puis révélation */
 {id:'mo-analyse',nom:'Analyse IA',dur:11,check:3.4,mo:1,premium:1,cues:{drop:6,hits:[0.4,2,6]},frame(ctx,R,t,o){
  rlBase(ctx,'#02060c');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'arch'),1.02+0.06*rlS(t/11)),L=moLandmarks(R),sp=rlS(seg(6,7.6)),by=rlL(-20,1940,sp);
  moDraw(ctx,B,R,v,1,t<6?'brightness(.55) saturate(.6)':null);
  if(by>0){ctx.save();ctx.beginPath();ctx.rect(0,0,1080,by);ctx.clip();moDraw(ctx,A,R,v);ctx.restore();if(sp<1)rlGlowLine(ctx,0,by,1080,by,'#6cf0ff',5,1)}
  const ma=seg(1,1.6)*(1-seg(6.6,7.4));
  if(ma>0&&!R.noTeeth){const P=L.pts.map(q=>moScr(R,v,q[0],q[1])),np=Math.ceil(P.length*seg(1.2,3.6));ctx.save();ctx.globalAlpha=ma;ctx.strokeStyle='rgba(108,240,255,.45)';ctx.lineWidth=1.6;
   L.lines.forEach(([i,j])=>{if(i<np&&j<np){ctx.beginPath();ctx.moveTo(P[i][0],P[i][1]);ctx.lineTo(P[j][0],P[j][1]);ctx.stroke()}});
   ctx.fillStyle='#bff8ff';ctx.shadowColor='#6cf0ff';ctx.shadowBlur=10;P.slice(0,np).forEach((q,i)=>{ctx.beginPath();ctx.arc(q[0],q[1],3.5+1.5*Math.sin(t*6+i),0,7);ctx.fill()});ctx.restore();
   const c=moScr(R,v,R.tcx,R.tcy),bw=Math.max(300,moTW(R)*v.sc*(v.ang?0.5:1.1)),bh=Math.max(220,moTH(R,v)*(v.ang?2.6:1.5)),k=rlO(seg(1.4,2));ctx.save();ctx.globalAlpha=ma*k;ctx.strokeStyle='#6cf0ff';ctx.lineWidth=4;ctx.shadowColor='#6cf0ff';ctx.shadowBlur=14;
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{const x=c[0]+sx*bw/2,y=c[1]+sy*bh/2;ctx.beginPath();ctx.moveTo(x,y-sy*44);ctx.lineTo(x,y);ctx.lineTo(x-sx*44,y);ctx.stroke()});ctx.restore()}
  if(t<6.6){const txt='ANALYSE DU SOURIRE · IA',n=Math.ceil(txt.length*seg(0.4,1.5)),al=1-seg(6.2,6.6);rlTag(ctx,txt.slice(0,n)+(Math.floor(t*4)%2?'_':''),70,230,al,'left',34);
   const rows=[['Forme des dents',2,3.4],['Alignement',2.6,4.2],['Teinte',3.2,4.8],['Simulation du résultat',3.8,5.8]];
   ctx.save();ctx.globalAlpha=al;rows.forEach(([lab,a,b],i)=>{const y=1440+i*86,q=rlS(seg(a,b)),k=seg(a-0.3,a);if(k<=0)return;ctx.globalAlpha=al*k;ctx.font='600 30px Outfit,Arial,sans-serif';ctx.fillStyle='#e8fbff';ctx.textAlign='left';ctx.fillText(lab,80,y);ctx.textAlign='right';ctx.fillText(q>=1?'✓':Math.round(q*100)+' %',1000,y);
    ctx.fillStyle='rgba(108,240,255,.18)';rlRR(ctx,80,y+16,920,8,4);ctx.fill();ctx.fillStyle='#6cf0ff';ctx.shadowColor='#6cf0ff';ctx.shadowBlur=12;rlRR(ctx,80,y+16,Math.max(8,920*q),8,4);ctx.fill();ctx.shadowBlur=0});ctx.restore()}
  if(t>7.6){moShine(ctx,R,v,seg(7.6,9),1);const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,20,'#e8fbff');rlTag(ctx,'RÉSULTAT',540,250,seg(7.6,8.2),'center',48)}
  rlChrome(ctx,{...o,titre:t>7.6?o.titre:'',nom:t>7?o.nom:''},t,11);rlFade(ctx,t,11)}},
 /* Premium : glitch numérique qui « casse » l'avant et fait apparaître l'après */
 {id:'mo-glitch',nom:'Glitch',dur:9,check:4.1,mo:1,premium:1,cues:{drop:4,hits:[1.2,2.6,4]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'arch'),1.03+0.05*rlS(t/9)),f=Math.floor(t*14);
  const burst=[[1.1,1.35],[2.5,2.8],[3.6,4.35],[5.2,5.4]].reduce((m,[a,b])=>Math.max(m,t>=a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0),0),aft=t>=4||(t>=3.6&&rgRnd(f*3)>0.5);
  const buf=moFrameBuf('mg',aft?A:B,R,v,aft?null:'saturate(.8)');ctx.drawImage(buf,0,0);
  if(burst>0){const n=6+Math.round(14*burst);for(let i=0;i<n;i++){const y=Math.floor(rgRnd(f*7+i)*1900),h=8+Math.floor(rgRnd(f*11+i)*120*burst),dx=(rgRnd(f*13+i)-0.5)*240*burst;ctx.drawImage(buf,0,y,1080,h,dx,y,1080,h)}
   ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=0.55*burst;ctx.drawImage(buf,14*burst,0);ctx.fillStyle='rgba(255,0,90,.5)';ctx.globalCompositeOperation='multiply';ctx.fillRect(0,0,1080,1920);ctx.restore();
   ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<4;i++){ctx.globalAlpha=0.25*burst;ctx.fillStyle=i%2?'#00f0ff':'#ff2bd6';ctx.fillRect(0,rgRnd(f*5+i)*1920,1080,4+rgRnd(f+i)*18)}ctx.restore()}
  ctx.save();ctx.globalAlpha=0.08;ctx.fillStyle='#000';for(let y=(t*60)%6;y<1920;y+=6)ctx.fillRect(0,y,1080,2);ctx.restore();
  if(t>5.6){const c=moScr(R,v,R.tcx,R.tcy);moShine(ctx,R,v,seg(5.6,7),1);rlSparkles(ctx,c[0],c[1],300,t,21)}
  const lab=aft?'APRÈS':'AVANT',la=aft?seg(4.4,4.8):seg(0.2,0.6)*(1-seg(3.5,3.7));if(la>0){const jx=burst>0?(rgRnd(f)-0.5)*30:0;ctx.save();ctx.globalCompositeOperation='lighter';rlTag(ctx,lab,540+jx+4,250,la*0.6,'center',52);ctx.restore();rlTag(ctx,lab,540-jx,250,la,'center',52)}
  rlChrome(ctx,o,t,9);rlFade(ctx,t,9)}},
 /* Premium : coupes rythmées qui accélèrent, avant / après en alternance, puis pause sur l'après */
 {id:'mo-rythme',nom:'Rythme',dur:9,check:5.6,mo:1,premium:1,cues:{drop:4.3,hits:[1,1.8,2.45,2.95,3.35,3.65,3.9,4.1]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,cuts=[1,1.8,2.45,2.95,3.35,3.65,3.9,4.1,4.3];let n=0,lc=0;for(const c of cuts)if(t>=c){n++;lc=c}
  const aft=n%2===1||t>=4.3,punch=n?1+0.12*(1-rlO((t-lc)/0.3)):1,views=['arch','face','mouth'],V=moView(R,t>=4.3?'arch':views[n%3]),v=moZ(R,V,punch*(t>=4.3?1+0.06*seg(4.3,9):1)*(1+0.03*n));
  moDraw(ctx,aft?A:B,R,v);if(n&&t<4.5)moFlash(ctx,0.5*(1-rlC((t-lc)/0.12)));
  if(t<4.3){rlTag(ctx,aft?'APRÈS':'AVANT',540,250,1,'center',56)}else{rlTag(ctx,'APRÈS',540,250,seg(4.4,4.9),'center',48);moShine(ctx,R,v,seg(4.8,6.2),1);const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,22)}
  rlChrome(ctx,o,t,9);rlFade(ctx,t,9)}},
 /* Premium : mosaïque de tuiles qui se retournent une à une */
 {id:'mo-tuiles',nom:'Tuiles',dur:10,check:4.3,mo:1,premium:1,cues:{drop:2.6,hits:[0.4,6]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,v=moZ(R,moView(R,'arch'),1.03+0.05*rlS(t/10)),bB=moFrameBuf('mt1',B,R,v),bA=moFrameBuf('mt2',A,R,v),nx=4,ny=7,tw=1080/nx,th=1920/ny,gap=rlL(0,8,Math.sin(Math.PI*seg(2.4,6.2)));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const d=(i+j)/(nx+ny-2),p=rlS(seg(2.6+d*2.4,3.4+d*2.4)),s=Math.abs(Math.cos(Math.PI*p)),img=p<0.5?bB:bA,x=i*tw,y=j*th;
   ctx.save();ctx.translate(x+tw/2,y+th/2);ctx.scale(Math.max(0.01,s)*(1-gap/tw),1-gap/th);ctx.drawImage(img,x,y,tw,th,-tw/2,-th/2,tw,th);if(p>0&&p<1){ctx.fillStyle='rgba(255,255,255,'+(0.35*(1-s))+')';ctx.fillRect(-tw/2,-th/2,tw,th)}ctx.restore()}
  if(t>6.2){moShine(ctx,R,v,seg(6.2,7.6),1);const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,23)}
  rlTag(ctx,'AVANT',540,250,seg(0.3,0.9)*(1-seg(2.4,2.9)),'center',46);rlTag(ctx,'APRÈS',540,250,seg(6,6.6),'center',48);
  rlChrome(ctx,o,t,10);rlFade(ctx,t,10)}}
];
RL_TPL.splice(SG_TPL.length+MO_TPL.length,0,...MO_TPL2);
