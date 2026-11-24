// Reels courts filmés en direct, avec d'autres exemples que la démo complète : node --no-warnings make_demo_clips.mjs equipe|allergie|devis
// Cloud du cabinet (2e dentiste) → ordonnance personnalisée → patient → rendez-vous → rappel WhatsApp → salle d'attente
// → caisse (reste à payer) → ordonnance depuis un modèle → statistiques → cabinet → Studio photo → Studio vidéo.
// Le vrai serveur tourne en local (local_worker.mjs, base vide en mémoire). Photos : reels/cas/zircone-avant.jpg / -apres.jpg.
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {makeWorker} from './local_worker.mjs';
const CLIP=process.argv[2]||'equipe';const here=path.dirname(fileURLToPath(import.meta.url)),app=path.join(here,'..','dentagest-dz'),OUT=path.join(here,'reels'),TMP=path.join(OUT,'demo-frames');
fs.rmSync(TMP,{recursive:true,force:true});fs.mkdirSync(TMP,{recursive:true});
const BEF=process.env.DEMO_BEFORE||path.join(OUT,'cas','zircone-avant.jpg'),AFT=process.env.DEMO_AFTER||path.join(OUT,'cas','zircone-apres.jpg');
const OVERLAY=(()=>{const s=fs.readFileSync(path.join(here,'make_demo.js'),'utf8'),a=s.indexOf('const OVERLAY='),b=s.indexOf("})()`;",a)+6;return new Function(s.slice(a,b)+';return OVERLAY')()})();
const worker=await makeWorker();
const CT={'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json'};
async function route(rt){const rq=rt.request(),u=new URL(rq.url());if(!/\.test$/.test(u.hostname))return rt.abort();
 if(u.pathname.startsWith('/api/')){const r=await worker(new Request(u.href,{method:rq.method(),headers:rq.headers(),body:['GET','HEAD'].includes(rq.method())?undefined:rq.postDataBuffer()}));const h={};r.headers.forEach((v,k)=>h[k]=v);return rt.fulfill({status:r.status,headers:h,body:Buffer.from(await r.arrayBuffer())})}
 let f=path.join(app,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!fs.existsSync(f))f=path.join(app,'public',decodeURIComponent(u.pathname));
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});rt.fulfill({status:200,body:fs.readFileSync(f),contentType:CT[path.extname(f)]||'application/octet-stream'})}
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:405,height:720},deviceScaleFactor:1080/405,locale:'fr-FR',timezoneId:'Africa/Algiers'});await ctx.route('**/*',route);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('APPERR',e.message));ctx.on('page',pg=>{if(pg!==p)pg.close().catch(()=>{})});
await p.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});
await p.goto('https://app.test/');await p.waitForTimeout(1500);
await p.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Rania Meziane',cabinet:'Cabinet Dentaire Meziane',specialite:'Chirurgien-dentiste',adresse:'Rue Larbi Ben M’hidi, Oran',tel:'041 22 33 44',onboarded:true});Store.saveConfig();LIC.status='active';LIC.premium=true;if(A['demo-load'])A['demo-load']()});
await p.waitForTimeout(800);await p.goto('https://app.test/#accueil');await p.waitForTimeout(1200);
await p.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()})});await p.evaluate(OVERLAY);
/* screencast */
const cdp=await ctx.newCDPSession(p),frames=[];let n=0;
cdp.on('Page.screencastFrame',async f=>{const fn=path.join(TMP,String(n++).padStart(5,'0')+'.jpg');fs.writeFileSync(fn,Buffer.from(f.data,'base64'));frames.push({fn,t:f.metadata.timestamp});try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1080,maxHeight:1920,everyNthFrame:1});
const W=ms=>p.waitForTimeout(ms),cap=(a,s)=>p.evaluate(([a,s])=>DM.cap(a,s),[a,s]),step=s=>p.evaluate(s=>DM.step(s),s);
const tap=async(sel,wait=650)=>{const l=p.locator(sel).first();if(!await l.count()){console.log('missing',sel);return false}await l.scrollIntoViewIfNeeded().catch(()=>{});const bb=await l.boundingBox();if(!bb){console.log('nobox',sel);return false}const x=bb.x+bb.width/2,y=bb.y+bb.height/2;await p.evaluate(([x,y])=>DM.dot(x,y),[x,y]);await W(450);await p.evaluate(([x,y])=>DM.dot(x,y,1),[x,y]);await W(150);await l.click();await W(wait);return true};
const type=async(sel,txt,d=45)=>{if(!await tap(sel,120))return;const l=p.locator(sel).first();await l.fill('');await l.pressSequentially(txt,{delay:d});await W(200)};
const pick=async(sel,val)=>{if(!await tap(sel,120))return;await p.locator(sel).first().selectOption(val);await W(300)};
const go=async h=>{await p.evaluate(h=>{if(window.closeSheet)closeSheet();location.hash=h},h);await W(1100)};
const scrollSheet=async y=>p.evaluate(y=>{const e=document.getElementById('sheet-b');if(e)e.scrollBy({top:y,behavior:'smooth'})},y);
const today=new Date().toISOString().slice(0,10);
const SC={
 equipe:async()=>{
  await cap('Cabinet à plusieurs ? 👥','Toute l’équipe dans la même app, en 30 s');await W(2600);
  await step('CLOUD DU CABINET');await go('#parametres');await tap('[data-a="cl-create"]',800);
  await type('#cl_login','dr.meziane',40);await type('#cl_pw','Oran2026!!',30);await type('#cl_pw2','Oran2026!!',30);
  await cap('1 · J’active le cloud','Données chiffrées de bout en bout');await tap('[data-a="cl-create-go"]',600);
  await p.waitForSelector('#cl_rc_ok',{timeout:30000}).catch(()=>{});await W(900);await tap('#cl_rc_ok',250);await tap('[data-a="cl-rc-done"]',1000);
  await cap('2 · J’ajoute ma secrétaire','Elle gère l’agenda et la caisse');
  await tap('[data-a="cl-team"]',1300);await tap('[data-a="cl-mem-add"]',800);
  await type('#cl_mname','Nadia Bensaid',40);await type('#cl_mlogin','nadia.accueil',40);await pick('#cl_prof','secretaire');await tap('[data-a="cl-mem-add-go"]',600);await W(1800);
  await cap('3 · Et un dentiste associé','Son agenda et sa caisse restent séparés');
  await p.evaluate(()=>closeSheet());await W(500);await tap('[data-a="cl-team"]',1300);await tap('[data-a="cl-mem-add"]',800);
  await type('#cl_mname','Dr Walid Cherif',40);await type('#cl_mlogin','walid.cherif',40);await pick('#cl_prof','dentiste');await tap('[data-a="cl-mem-add-go"]',600);await W(1600);
  await p.evaluate(()=>closeSheet());await W(500);await tap('[data-a="cl-team"]',1500);await cap('Toute l’équipe, avec ses accès','Vous décidez qui voit quoi');await W(2600);
  await go('#cabinet');await cap('Le titulaire suit tout le cabinet','Revenus et patients par dentiste');await W(2600);
 },
 allergie:async()=>{
  await cap('Et si l’app évitait une erreur ? ⚠️','Patiente allergique à la pénicilline');await W(2600);
  await step('SÉCURITÉ PATIENT');await go('#patients');await tap('[data-a="pat-new"]',700);
  await type('#f_nom','Ait Ahmed',40);await type('#f_prenom','Lydia',40);await type('#f_tel','0661 45 78 90',40);
  await cap('Allergie : pénicillines','Cochée une seule fois dans sa fiche');await tap('[data-ck="allergies"][value="penicilline"]',500);
  await tap('[data-a="submit"]',1300);await W(800);
  await cap('Abcès : je prends le modèle « infection »','…qui contient de l’amoxicilline');
  await tap('[data-a="ordo-new"]',900);await pick('#ed_tpl','t-infection');await W(900);
  await cap('⚠️ ALERTE : allergie aux pénicillines','L’app me prévient avant d’imprimer');await p.evaluate(()=>{const a=document.getElementById('ed_alerts');if(a)a.scrollIntoView({block:'center',behavior:'smooth'})});await W(3000);
  await cap('Je prends le modèle adapté','« Infection, allergie aux pénicillines »');await p.evaluate(()=>{const s=document.getElementById('ed_tpl');if(s)s.scrollIntoView({block:'center'})});await W(400);
  await p.evaluate(()=>{D.lignes=[];drawEditor()});await pick('#ed_tpl','t-infection-pen');await W(1200);
  await tap('[data-a="ordo-save"]',1500);await cap('✅ Ordonnance sûre, en PDF','Le bon médicament, sans risque');await W(2400);
  await p.evaluate(()=>{if(window.closeSheet)closeSheet()});await W(400);
  await cap('Rendez-vous de contrôle','Dans 5 jours, 10h30');await tap('[data-a="rdv-new"]',800);
  const d5=new Date(Date.now()+5*864e5).toISOString().slice(0,10);await p.locator('#f_date').fill(d5);await p.locator('#f_heure').fill('10:30');await type('#f_motif','Contrôle après abcès',40);
  await tap('[data-a="submit"]',1300);await cap('La veille : rappel WhatsApp en 1 clic','Le message est déjà écrit');await W(2400);
 },
 devis:async()=>{
  await cap('« Docteur, je paie en plusieurs fois » 💸','Devis → accord → versements, sans calcul');await W(2600);
  await step('DEVIS & CAISSE');await go('#patients');await tap('[data-a="pat-new"]',700);
  await type('#f_nom','Hamidi',40);await type('#f_prenom','Samir',40);await pick('#f_sexe','M');await type('#f_tel','0770 11 22 33',40);await tap('[data-a="submit"]',1300);
  await cap('1 · Le devis de l’implant','Prêt en une minute, à votre en-tête');await tap('[data-a="dv-new"]',1000);
  await type('[data-dv="dent"][data-i="0"]','36',80);await type('[data-dv="acte"][data-i="0"]','Implant + couronne zircone',40);await type('[data-dv="prix"][data-i="0"]','120000',70);
  await tap('[data-a="dv-save"]',1200);await cap('2 · Le patient accepte','Les actes passent dans la Caisse');await tap('[data-a="dv-accept"]',900);await tap('[data-a="confirm"]',1400);
  await p.evaluate(()=>{if(window.closeSheet)closeSheet()});await W(600);
  await cap('3 · 1er versement : 40 000 DA','Reste 80 000 DA, en rouge');await tap('[data-a="pay-edit"]',900);await type('#f_verse','40000',70);await tap('[data-a="submit"]',1400);await W(1600);
  await cap('4 · Un mois plus tard : +40 000 DA','Chaque versement est daté');await tap('[data-a="pay-edit"]',900);await type('#f_verse','80000',70);await tap('[data-a="submit"]',1400);await W(1400);
  await cap('Reste à payer : 40 000 DA','Reçu PDF à chaque versement');await tap('[data-a="pay-edit"]',1200);await W(1800);await p.evaluate(()=>{if(window.closeSheet)closeSheet()});
  await go('#caisse');await cap('La caisse du mois, sans cahier','Encaissé, reste à encaisser, impayés');await W(2800);
 }};
await SC[CLIP]();
/* fin */
await step('');await p.evaluate(()=>DM.end());await W(3500);
await cdp.send('Page.stopScreencast');await W(300);
/* assemblage */
const T0=frames[0].t,dur=frames[frames.length-1].t-T0+0.5;let list='';for(let i=0;i<frames.length;i++){const d=i<frames.length-1?frames[i+1].t-frames[i].t:0.5;list+="file '"+frames[i].fn+"'\nduration "+Math.max(0.001,d).toFixed(3)+"\n"}list+="file '"+frames[frames.length-1].fn+"'\n";
fs.writeFileSync(path.join(TMP,'list.txt'),list);
const wav=await p.evaluate(async dur=>{const buf=await rlMusic('elegant',dur,{drop:3,hits:[3]});const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
 const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
 for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u8=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)},dur+0.5);
const base=path.join(OUT,'clip-'+CLIP);fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',path.join(TMP,'list.txt'),'-i',base+'.wav','-filter_complex','[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v];[1:a]atrim=0:'+dur.toFixed(2)+',afade=t=out:st='+(dur-1.2).toFixed(2)+':d=1.2,volume=0.55[a]','-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','19','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4'],{stdio:'inherit'});
fs.unlinkSync(base+'.wav');console.log('done',frames.length,'frames',dur.toFixed(1)+'s');await b.close();
