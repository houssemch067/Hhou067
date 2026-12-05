// Pub « DentaGest IA » : enregistrement RÉEL de l'app (préversion) avec l'assistant Gemini, par appareil.
// node --no-warnings make_ia_ad_rec.mjs <android|ios|pc> <dossier_sortie>
// - les commandes vocales de la dentiste (cmd/c1..c5.wav) sont injectées comme micro (getUserMedia remplacé) ;
// - la vraie réponse vocale Gemini (TTS) est capturée avec son instant de lecture ;
// - sortie : frames JPEG horodatées + events.json (taps, voix, réponses) pour le montage.
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
import fs from 'node:fs';import path from 'node:path';
const DEV=process.argv[2],OUT=process.argv[3],AD=path.dirname(OUT);
const U='https://dentagest-dz-preview.dentagestdz.workers.dev/';
const CAS=path.join(path.dirname(new URL(import.meta.url).pathname),'reels','cas');
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(path.join(OUT,'f'),{recursive:true});
/* l'app tourne dans une iframe à sa vraie taille (mise en page mobile/PC), agrandie par transform :
   la capture d'écran se fait alors en pleine définition (le screencast CDP ignore deviceScaleFactor). */
const VP={android:{w:393,h:852,k:1.9},ios:{w:390,h:844,k:1.9},pc:{w:1440,h:900,k:1}}[DEV];
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:Math.round(VP.w*VP.k),height:Math.round(VP.h*VP.k)},deviceScaleFactor:1,locale:'fr-FR',timezoneId:'Africa/Algiers',colorScheme:'light'});
const p=await ctx.newPage();p.on('pageerror',e=>console.log('APPERR',e.message));ctx.on('page',pg=>{if(pg!==p)pg.close().catch(()=>{})});
const EV=[];const now=()=>Date.now()/1000;const ev=(type,extra={})=>{EV.push({type,t:now(),...extra});};
/* voix de l'assistante : chaque lecture d'un blob audio est capturée (fichier + instant) */
let tn=0;
await p.exposeFunction('__ttsDump',(b64,t)=>{const f=path.join(OUT,'tts'+(++tn)+'.wav');fs.writeFileSync(f,Buffer.from(b64,'base64'));EV.push({type:'tts',t,file:f})});
await p.addInitScript(()=>{
 try{sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg-ai-consent-v1','1')}catch(e){}
 /* copie de la voix de l'assistante dès sa réception (instant = début de lecture, à ~50 ms près) */
 const f0=window.fetch;window.fetch=async function(u,o){const r=await f0.apply(this,arguments);
  if(String(u).includes('/api/agent/tts')&&r.ok){const t=Date.now()/1000;r.clone().arrayBuffer().then(ab=>{let x='';const v=new Uint8Array(ab);for(let i=0;i<v.length;i+=0x8000)x+=String.fromCharCode.apply(null,v.subarray(i,i+0x8000));window.__ttsDump(btoa(x),t)})}
  else if(String(u).includes('/api/agent/tts'))console.log('TTS status '+r.status);
  return r};
 /* micro : la commande vocale préparée (window.__cmd = base64 wav) est jouée dans un MediaStream */
 navigator.mediaDevices.getUserMedia=async()=>{const ac=new AudioContext(),bin=atob(window.__cmd),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const buf=await ac.decodeAudioData(u.buffer),src=ac.createBufferSource(),dst=ac.createMediaStreamDestination();src.buffer=buf;src.connect(dst);setTimeout(()=>src.start(),250);
  const st=dst.stream;const stop=st.getTracks()[0].stop.bind(st.getTracks()[0]);st.getTracks()[0].stop=()=>{try{src.stop()}catch(e){};stop();ac.close()};return st};
});
/* page « scène » servie sur la même origine https (contexte sécurisé : micro, service worker, stockage normal) */
await p.route(U+'__stage',r=>r.fulfill({status:200,contentType:'text/html',body:`<html><body style="margin:0;overflow:hidden;background:#fff"><iframe id="app" name="app" allow="autoplay; microphone" src="${U}" style="border:0;width:${VP.w}px;height:${VP.h}px;transform:scale(${VP.k});transform-origin:0 0"></iframe></body></html>`}));
await p.goto(U+'__stage');
await p.waitForTimeout(4000);
let F=p.frame('app');
const appGo=async h=>{await p.evaluate(u=>{document.getElementById('app').src=u},U+h);await p.waitForTimeout(2500);F=p.frame('app')};
await F.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});
 Object.assign(S.config,{praticien:'Dr Sarah Hadj',cabinet:'Cabinet Dentaire Hadj',specialite:'Chirurgien-dentiste',ville:'Alger',onboarded:true});Store.saveConfig();
 LIC.status='active';LIC.premium=true;LIC.pe='2027-12-31';if(A['demo-load'])A['demo-load']()});
await p.waitForTimeout(800);await appGo('#accueil');
/* point de toucher */
await F.evaluate(()=>{const st=document.createElement('style');st.textContent='.tdot{position:fixed;z-index:99999;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(124,92,255,.35);border:3px solid rgba(255,255,255,.9);box-shadow:0 0 0 6px rgba(124,92,255,.18);pointer-events:none;transition:transform .35s,opacity .35s}';document.head.appendChild(st);
 window.__dot=(x,y)=>{const d=document.createElement('div');d.className='tdot';d.style.left=x+'px';d.style.top=y+'px';document.body.appendChild(d);setTimeout(()=>{d.style.transform='scale(1.6)';d.style.opacity='0'},180);setTimeout(()=>d.remove(),700)}});
await F.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()})});
/* screencast */
const cdp=await ctx.newCDPSession(p);const frames=[];let n=0;
cdp.on('Page.screencastFrame',async f=>{const fn=path.join(OUT,'f',String(n++).padStart(5,'0')+'.jpg');fs.writeFileSync(fn,Buffer.from(f.data,'base64'));frames.push({fn,t:f.metadata.timestamp});try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:Math.round(VP.w*VP.k),maxHeight:Math.round(VP.h*VP.k),everyNthFrame:1});
const W=ms=>p.waitForTimeout(ms);
/* boundingBox est en pixels de la page (agrandie) : on reconvertit en pixels de l'app pour le point */
const dotAt=async l=>{const bb=await l.boundingBox();await F.evaluate(([x,y])=>window.__dot(x,y),[(bb.x+bb.width/2)/VP.k,(bb.y+bb.height/2)/VP.k])};
const tap=async(sel,wait=500)=>{const l=F.locator(sel).first();await l.waitFor({state:'visible',timeout:8000});await dotAt(l);ev('tap');await W(160);await l.click();await W(wait)};
const nAssist=()=>F.locator('.dg-msg-assistant').count();
/* une commande vocale complète : micro → voix → réponse → voix de l'assistante */
async function say(i){
 const wav=path.join(AD,'cmd','c'+i+'.wav');
 await F.evaluate(b64=>{window.__cmd=b64},fs.readFileSync(wav).toString('base64'));
 const a0=await nAssist(),t0=EV.filter(e=>e.type==='tts').length;
 await tap('.dg-mic-btn',0);ev('cmd',{file:wav,delay:0.25});
 const sec=JSON.parse(fs.readFileSync(path.join(AD,'cmd','dur.json')))['c'+i];
 await W(Math.round((sec+0.6)*1000));await tap('.dg-mic-btn',0);ev('send');
 await F.waitForFunction(n=>document.querySelectorAll('.dg-msg-assistant').length>n,a0,{timeout:90000});ev('reply');
 const until=Date.now()+30000;while(Date.now()<until&&EV.filter(e=>e.type==='tts').length===t0)await W(250);
 const tts=EV.filter(e=>e.type==='tts').slice(-1)[0];
 if(tts&&EV.filter(e=>e.type==='tts').length>t0){await W(400);await waitTts(tts.file)}else console.log('pas de voix pour c'+i);
}
async function waitTts(file){const {execFileSync}=await import('node:child_process');const d=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file]).toString());await W(Math.round(d*1000)+500)}
const openPanel=async()=>{await tap('.dg-agent-fab',700)};
const closePanel=async()=>{await tap('.dg-agent-close',500)};

if(DEV==='android'){
 ev('shot',{name:'a1'});await W(900);await openPanel();await say(1);
 await W(600);await closePanel();
 await F.evaluate(()=>{ui.day=addDays(today(),1);ui.week=null;location.hash='agenda'});await W(1800);ev('proof',{name:'agenda'});
 const r=F.locator('#view .item:has-text("BENALI")').first();if(await r.count()){await r.scrollIntoViewIfNeeded();await dotAt(r)}
 await W(2200);
 ev('shot',{name:'a2'});await openPanel();await say(2);await W(500);
 const pr=F.locator('.dg-artifact-card .dg-btn-link:has-text("Ouvrir")').last();if(await pr.count()){await tap('.dg-artifact-card .dg-btn-link:has-text("Ouvrir")',1800);ev('proof',{name:'ordo'});await W(2500)}
}
if(DEV==='ios'){
 ev('shot',{name:'i1'});await W(900);await openPanel();await say(3);await W(1200);await closePanel();
 await F.evaluate(()=>{location.hash='caisse'});await W(2200);ev('proof',{name:'caisse'});await W(1800);
 ev('shot',{name:'i2'});await openPanel();
 for(const [slot,f] of [['before','zircone-avant.jpg'],['after','zircone-apres.jpg']]){const l=F.locator(`.dg-studio-upload[data-slot="${slot}"]`);await dotAt(l);ev('shutter');await l.locator('input').setInputFiles(path.join(CAS,f));await W(900)}
 await say(4);await W(800);
 const v=F.locator('.dg-artifact-card video').last();if(await v.count()){await v.scrollIntoViewIfNeeded();await v.evaluate(x=>{x.muted=true;x.currentTime=0;x.play()});ev('video');await W(6000)}
}
if(DEV==='pc'){
 ev('shot',{name:'p1'});await F.evaluate(()=>{location.hash='agenda'});await W(2000);await openPanel();await say(5);await W(800);
}
await cdp.send('Page.stopScreencast');await W(300);
fs.writeFileSync(path.join(OUT,'events.json'),JSON.stringify({frames:frames.map(f=>({fn:path.basename(f.fn),t:f.t})),events:EV,vp:VP},null,0));
console.log(DEV,'frames',frames.length,'events',EV.map(e=>e.type).join(','));
await b.close();
