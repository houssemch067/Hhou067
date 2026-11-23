// Rend la vidéo promo de la mise à jour (1080×1920, 30 i/s) dans l'application elle-même, puis assemble avec ffmpeg.
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
const D=__dirname,ORIG='https://dentagest-dz.dentagestdz.workers.dev',HTML=fs.readFileSync(D+'/build/app-index.html','utf8');
const b64=f=>'data:image/png;base64,'+fs.readFileSync(D+'/'+f).toString('base64');
const IMGS={cam:b64('cam-1-live.png'),caro:b64('v-carousel.png'),zones:b64('v-zones.png'),icon:b64('img/icon-512.png')};
const DUR=24,FPS=30,N=DUR*FPS;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:430,height:932}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(u=>{const x=new URL(u);return x.origin===ORIG&&(x.pathname==='/'||x.pathname==='/index.html')},r=>r.fulfill({body:HTML,contentType:'text/html; charset=utf-8'}));
 await p.route('**/sw.js',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 await p.goto(ORIG+'/');await p.waitForFunction(()=>typeof RL!=='undefined'&&RL.demoImgs.filter(Boolean).length>=6,null,{timeout:60000});
 await p.evaluate(async(IM)=>{
  await Promise.all(['800 64px Outfit','700 38px Outfit','600 38px Outfit','600 40px DGSerif','italic 500 40px DGSerif'].map(f=>document.fonts.load(f)));
  const load=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u});window.PI={};for(const k in IM)PI[k]=await load(IM[k]);
  const T=id=>RL_TPL.find(x=>x.id===id),Rc=rlDemoN(rlDemoIdx(0)[0]),Rf=rlDemoN(rlDemoIdx(1)[0]);
  const off=document.createElement('canvas');off.width=1080;off.height=1920;const ox=off.getContext('2d');
  const tpl=(id,tt,R)=>{RL.R=R;const tp=T(id);tp.frame(ox,R,tt,{titre:'',nom:'',sim:false,logo:false});return off};
  RL.R=Rf;RL.before=RL.demoImgs[rlDemoIdx(1)[0]];RL.hook='Avant / Après ✨';await rlCarousel();closeSheet();RL.hook='';PI.slides=await Promise.all(RL.caro.map(bl=>load(URL.createObjectURL(bl))));
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const ctx=cv.getContext('2d');window.PC=cv;
  const seg=(t,a,b)=>rlC((t-a)/(b-a));
  /* téléphone avec capture d'écran de l'application */
  const phone=(img,t,a,crop)=>{const k=rlO(seg(t,a,a+0.5)),s=0.94+0.06*k+0.02*seg(t,a,a+4),w=560*s,h=w*2.05,x=540-w/2,y=340+(1-k)*300;ctx.save();ctx.globalAlpha=k;ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=80;ctx.fillStyle='#0d0d0f';rlRR(ctx,x-22,y-22,w+44,h+44,70);ctx.fill();ctx.shadowBlur=0;ctx.save();rlRR(ctx,x,y,w,h,52);ctx.clip();
   const c=crop||{x:0,y:0,w:img.width,h:img.height},sc=Math.max(w/c.w,h/c.h);ctx.drawImage(img,c.x,c.y,c.w,c.h,x+(w-c.w*sc)/2,y,c.w*sc,c.h*sc);ctx.restore();ctx.fillStyle='#0d0d0f';rlRR(ctx,540-70,y+14,140,30,15);ctx.fill();ctx.restore()};
  const bg=(t,c1,c2)=>{const g=ctx.createLinearGradient(0,0,1080,1920);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fillRect(0,0,1080,1920);ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<30;i++){const x=rgRnd(i)*1080,y=(rgRnd(i+9)*1920-t*60*(0.4+rgRnd(i+3)))%1920;ctx.globalAlpha=0.25*rgRnd(i+5);ctx.fillStyle='#8BEAD6';ctx.beginPath();ctx.arc(x,y<0?y+1920:y,2+4*rgRnd(i+2),0,7);ctx.fill()}ctx.restore()};
  const head=(txt,t,a,y,size)=>rlPill(ctx,txt,540,y||250,size||62,rlO(seg(t,a,a+0.3)),0.85+0.15*rlO(seg(t,a,a+0.3)));
  const sub=(txt,t,a,y)=>rlPill(ctx,txt,540,y||1440,40,rlO(seg(t,a+0.15,a+0.45)),1,{bg:'rgba(10,10,10,.78)',ink:'#fff'});
  const cut=(t,a)=>{const f=1-rlC((t-a)/0.18);if(f>0&&t>=a){ctx.fillStyle='rgba(255,255,255,'+(0.85*f)+')';ctx.fillRect(0,0,1080,1920)}};
  window.PF=t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';
   if(t<2.4){/* accroche sur un modèle Glitch */const z=1.05+0.05*seg(t,0,2.4);ctx.save();ctx.translate(540,960);ctx.scale(z,z);ctx.translate(-540,-960);ctx.drawImage(tpl('mo-glitch',2.6+t*0.75,Rc),0,0);ctx.restore();ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(0,0,1080,1920);
    sgCap(ctx,'NOUVELLE MISE À JOUR',540,360,seg(t,0.1,0.4),'center',{size:30,ls:12,rule:0,ink:'#8BEAD6'});rlPill(ctx,'Dentistes : vos avant/après méritent mieux 😳',540,600,70,rlO(seg(t,0,0.3)),0.82+0.18*rlO(seg(t,0,0.3))+0.015*Math.sin(t*8))}
   else if(t<6.2){bg(t,'#071a17','#0b3b33');phone(PI.cam,t,2.5,{x:0,y:60,w:430,h:872});head('📸 Prise de vue guidée',t,2.4,230);sub('La caméra vous guide… et déclenche toute seule',t,2.6,1400);cut(t,2.4)}
   else if(t<10.6){const ids=['mo-detartrage','mo-lumiere','mo-cristal','mo-metamorphose','mo-cercle','mo-tuiles','mo-plongee','mo-pinceau'],i=Math.min(ids.length-1,Math.floor((t-6.2)/0.55)),lt=(t-6.2)-i*0.55,tp=T(ids[i]),R=tp.portrait?Rf:Rc;
    ctx.drawImage(tpl(ids[i],tp.check-0.3+lt*1.2,R),0,0);cut(t,6.2+i*0.55);head('26 modèles animés 🔥',t,6.25,250,66);
    ctx.save();ctx.font='900 150px Outfit,Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=30;ctx.fillText(String(Math.min(26,Math.round(3+i*3.3+lt*5))),540,1420);ctx.restore();sub(tp.nom,t,6.2+i*0.55,1500)}
   else if(t<13.6){ctx.drawImage(tpl('mo-analyse',0.9+(t-10.6)*1.6,Rc),0,0);cut(t,10.6);head('✨ L’après créé par IA',t,10.65,250,64);sub('Une seule photo suffit',t,10.8,1290)}
   else if(t<17){ctx.drawImage(tpl('mo-pov',3.4+(t-13.6)*1.1,Rf),0,0);cut(t,13.6);head('🎬 Accroches · sous-titres · réactions',t,13.65,250,54);sub('Faits pour Instagram (zones sûres incluses)',t,13.8,1440)}
   else if(t<20.2){bg(t,'#10101a','#2a2240');{const k=rlO(seg(t,17.1,17.6)),w=560,h=w*2.05,x=260,y=340+(1-k)*300;ctx.save();ctx.globalAlpha=k;ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=80;ctx.fillStyle='#0d0d0f';rlRR(ctx,x-22,y-22,w+44,h+44,70);ctx.fill();ctx.shadowBlur=0;ctx.save();rlRR(ctx,x,y,w,h,52);ctx.clip();ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h);ctx.fillStyle='#111';ctx.font='700 34px Outfit,Arial';ctx.textAlign='left';ctx.font='700 28px Outfit,Arial';ctx.drawImage(PI.icon,x+24,y+70,48,48);ctx.fillText('dentagest_dz',x+86,y+104);const sy=y+140,sh=w*1.25,pos=Math.max(0,(t-17.6)/0.62),i=Math.min(4,Math.floor(pos)),fr=Math.min(1,(pos-i)/0.25);ctx.save();ctx.beginPath();ctx.rect(x,sy,w,sh);ctx.clip();const off=i<4?rlS(fr)*w:0;ctx.drawImage(PI.slides[i],x-off,sy,w,sh);if(i<4)ctx.drawImage(PI.slides[i+1],x+w-off,sy,w,sh);ctx.restore();for(let d=0;d<5;d++){ctx.fillStyle=d===Math.min(4,Math.round(pos))?'#0095f6':'#c7c7c7';ctx.beginPath();ctx.arc(540-48+d*24,sy+sh+36,7,0,7);ctx.fill()}ctx.font='26px '+RL_FONT;ctx.fillText('♡  💬  ➤',x+30,sy+sh+46);ctx.restore();ctx.fillStyle='#0d0d0f';rlRR(ctx,540-70,y+14,140,30,15);ctx.fill();ctx.restore()}head('🖼️ Carrousel + légende en 1 clic',t,17,230,56);sub('Hashtags locaux inclus #dentistealger',t,17.3,1400);cut(t,17)}
   else{bg(t,'#050505','#0b3b33');cut(t,20.2);const k=rlO(seg(t,20.3,20.9));ctx.save();ctx.globalAlpha=k;ctx.translate(540,640);ctx.scale(0.8+0.2*k,0.8+0.2*k);ctx.shadowColor='rgba(139,234,214,.5)';ctx.shadowBlur=60;ctx.drawImage(PI.icon,-190,-190,380,380);ctx.restore();
    ctx.save();ctx.textAlign='center';ctx.fillStyle='#fff';ctx.globalAlpha=seg(t,20.6,21);ctx.font='800 96px Outfit,Arial';ctx.fillText('DentaGest DZ',540,960);ctx.font='500 44px Outfit,Arial';ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillText('Le studio vidéo des dentistes',540,1036);ctx.restore();
    rlPill(ctx,'Essai gratuit 7 jours',540,1200,56,rlO(seg(t,21,21.4)),1+0.03*Math.sin(t*6));sub('Lien en bio 👆',t,21.4,1340);
    ctx.save();ctx.globalAlpha=0.6*seg(t,21.5,22);ctx.font='500 26px Outfit,Arial';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('Exemples avec photos de démonstration · résultats simulés',540,1450);ctx.restore()}
   const f=rlC((24-t)/0.35);if(f<1){ctx.fillStyle='rgba(0,0,0,'+(1-f)+')';ctx.fillRect(0,0,1080,1920)}
   rlFinish(ctx,t)};
  const buf=await rlMusic('energie',24,{drop:2.4,hits:[0.1,2.4,6.2,10.6,13.6,17,20.2]});
  const L=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+L*4));
  const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+L*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,48000,true);dv.setUint32(28,192000,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,L*4,true);
  for(let i=0;i<L;i++)for(let c=0;c<2;c++)dv.setInt16(44+i*4+c*2,Math.max(-32768,Math.min(32767,Math.round(ch[c][i]*32767))),true);
  window.WAV=new Uint8Array(dv.buffer)},IMGS);
 const wav=await p.evaluate(()=>{let s='';const u=WAV;for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)});fs.writeFileSync(D+'/promo.wav',Buffer.from(wav,'base64'));
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-i',D+'/promo.wav','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-profile:v','high','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',D+'/promo-mise-a-jour.mp4']);
 ff.stderr.on('data',d=>process.stderr.write(d));
 for(let i=0;i<N;i+=15){const arr=await p.evaluate(([a,n])=>{const o=[];for(let j=a;j<Math.min(a+15,n);j++){PF(j/30);o.push(PC.toDataURL('image/jpeg',0.92).split(',')[1])}return o},[i,N]);for(const s of arr){if(!ff.stdin.write(Buffer.from(s,'base64')))await new Promise(r=>ff.stdin.once('drain',r))}}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('errs',errs);await b.close()})();
