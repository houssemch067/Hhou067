// Reel spécial « nouveautés du Studio photo » : node make_special.js [preview]
// 1. captures réelles de l'app (Studio photo), 2. montage dessiné par special.js dans la page de l'app, 3. musique rlMusic + ffmpeg.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const app=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'reels');fs.mkdirSync(OUT,{recursive:true});
const route=dir=>rt=>{const u=new URL(rt.request().url());if(!/\.test$/.test(u.hostname))return rt.abort();let f=path.join(dir,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!fs.existsSync(f))f=path.join(dir,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
 rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'})};
/* même préparation dans les deux pages : photo de démo + « après » simulé par le Studio, cabinet fictif, Premium actif */
const SETUP=async()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});
 Object.assign(S.config,{praticien:'Dr Amine Benali',cabinet:'Cabinet Dentaire Benali',insta:'',logo:''});LIC.status='active';LIC.premium=true;
 const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='/demo/sourire-3.jpg'});
 RL.ph=null;RL.before=im;RL.after=null;RL.tf={dx:0,dy:0,s:1};RL.titre='';RL.nom='DentaGest DZ';RL.endCard=false;RL.mark=false;RL.tpl='re-soleil';RL.R=rlBuild();
 const cv=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);o.naturalWidth=o.width;o.naturalHeight=o.height;return o};
 PH.before=cv(RL.R.before);PH.after=cv(RL.R.after);PH.fB=phFocus(PH.before);PH.fA=phFocus(PH.after);PH.adj={};
 PH.titre='';PH.soin='Blanchiment et facettes';PH.duree='2 séances';PH.lay='magazine';PH.theme='taupe'};
(async()=>{const b=await chromium.launch();
 /* 1. captures d'écran de l'app (téléphone 390×844) */
 const u=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});await u.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});await u.route('**/*',route(app));await u.goto('https://app.test/');await u.waitForTimeout(1500);
 await u.evaluate(SETUP);await u.evaluate(()=>{location.hash='#photo'});await u.waitForTimeout(1800);
 const shots={},taps={},snap=async k=>{await u.waitForTimeout(900);shots[k]='data:image/png;base64,'+(await u.screenshot()).toString('base64')};
 const into=async(sel,block)=>u.evaluate(([s,bl])=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:bl})},[sel,block]);
 const box=async sel=>u.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}},sel);
 await into('.head','start');await snap('s1');
 await into('.ph-lays','center');await u.waitForTimeout(1200);await snap('s2');taps.pol=await box('[data-a="ph-lay"][data-k="polaroid"]');
 await u.click('[data-a="ph-lay"][data-k="polaroid"]');await u.waitForTimeout(800);await into('.ph-lays','center');await u.waitForTimeout(1200);await snap('s3');
 await into('.head','start');await snap('s4');taps.cv=await box('#ph_cv');
 await u.evaluate(()=>{PH.adj.A={dx:-0.1,dy:0.06,z:1.35};phDraw()});await snap('s5');
 await into('[data-a="ph-carousel"]','center');await snap('s6');taps.car=await box('[data-a="ph-carousel"]');
 /* 2. montage dans une page de l'app en 1080×1920 */
 const m=await b.newPage({viewport:{width:1080,height:1920}});m.on('pageerror',e=>console.log('ERR',e.message));await m.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});await m.route('**/*',route(app));await m.goto('https://app.test/');await m.waitForTimeout(1500);
 await m.evaluate(SETUP);await m.addScriptTag({content:fs.readFileSync(path.join(__dirname,'special.js'),'utf8')});
 const dur=await m.evaluate(([s,t])=>SP.init(s,t),[shots,taps]);
 await m.evaluate(()=>{const c=document.createElement('canvas');c.id='sp';c.width=1080;c.height=1920;document.body.appendChild(c)});
 const grab=(i,j)=>m.evaluate(([i,j])=>{const c=document.getElementById('sp'),x=c.getContext('2d'),o=[];for(let k=i;k<j;k++){x.save();SP.frame(x,k/30);x.restore();o.push(c.toDataURL('image/jpeg',0.9))}return o},[i,j]);
 if(process.argv[2]==='preview'){const ts=[0.3,1.2,2.2,2.6,3.5,5.5,7.4,9.2,10.8,12.4,13.7,15.5,18.6,21.5];for(const t of ts){const [d]=await grab(Math.round(t*30),Math.round(t*30)+1);fs.writeFileSync(path.join(OUT,'sp-'+t+'.jpg'),Buffer.from(d.split(',')[1],'base64'))}await b.close();return}
 /* 3. musique (coupée sur les changements de scène) puis encodage */
 const base=path.join(OUT,'special-nouveautes'),hits=await m.evaluate(()=>SP.hits());
 const wav=await m.evaluate(async([dur,hits])=>{const buf=await rlMusic('energie',dur,{drop:2.4,hits});const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
  const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
  for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u8=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)},[dur+0.2,hits]);
 fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-i',base+'.wav','-filter_complex','[1:a]atrim=0:'+dur+',afade=t=out:st='+(dur-0.8)+':d=0.8,volume=0.9[a]','-map','0:v','-map','[a]','-c:v','libx264','-pix_fmt','yuv420p','-preset','medium','-crf','19','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4']);
 ff.stderr.on('data',d=>process.stderr.write(d));const N=Math.round(dur*30);
 for(let i=0;i<N;i+=15){for(const d of await grab(i,Math.min(N,i+15))){if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(z=>ff.stdin.once('drain',z))}}
 ff.stdin.end();await new Promise(z=>ff.on('close',z));fs.unlinkSync(base+'.wav');console.log('done',(fs.statSync(base+'.mp4').size/1048576).toFixed(1)+' MB');await b.close()})();
