// Démo complète de l'app filmée en direct : node --no-warnings make_demo_full.mjs
// Cloud du cabinet (2e dentiste) → ordonnance personnalisée → patient → rendez-vous → rappel WhatsApp → salle d'attente
// → caisse (reste à payer) → ordonnance depuis un modèle → statistiques → cabinet → Studio photo → Studio vidéo.
// Le vrai serveur tourne en local (local_worker.mjs, base vide en mémoire). Photos : reels/cas/zircone-avant.jpg / -apres.jpg.
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {makeWorker} from './local_worker.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),app=path.join(here,'..','dentagest-dz'),OUT=path.join(here,'reels'),TMP=path.join(OUT,'demo-frames');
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
await p.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amine Benali',cabinet:'Cabinet Dentaire Benali',specialite:'Chirurgien-dentiste',adresse:'Cité 120 logements, Sétif',tel:'036 12 34 56',onboarded:true});Store.saveConfig();LIC.status='active';LIC.premium=true;if(A['demo-load'])A['demo-load']()});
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
/* 0. accroche */
await cap('TOUT mon logiciel, en direct 📱','Cabinet à 2 dentistes, patient, RDV, rappel, caisse, ordonnance, Studio');await W(3000);
/* 1. Cloud du cabinet + 2e dentiste */
await step('1 · CLOUD DU CABINET');await cap('Cabinet à plusieurs dentistes ?','J’active le Cloud du cabinet');
await go('#parametres');await W(400);
await tap('[data-a="cl-create"]',900);
await type('#cl_login','dr.benali');await type('#cl_pw','Cabinet2026!',35);await type('#cl_pw2','Cabinet2026!',35);
await cap('Données chiffrées','Le mot de passe n’est jamais envoyé');await tap('[data-a="cl-create-go"]',600);
await p.waitForSelector('#cl_rc_ok',{timeout:30000}).catch(()=>console.log('pas de code de secours'));await W(1200);
await tap('#cl_rc_ok',300);await tap('[data-a="cl-rc-done"]',1200);
await cap('J’ajoute un 2e dentiste','Chacun son agenda, sa caisse, ses devis');
await tap('[data-a="cl-team"]',1500);await tap('[data-a="cl-mem-add"]',900);
await type('#cl_mname','Dr Sara Kaci');await type('#cl_mlogin','sara.kaci');await pick('#cl_prof','dentiste');
await tap('[data-a="cl-mem-add-go"]',600);await W(2200);
await cap('✅ Dr Sara Kaci ajoutée','Elle se connecte avec son identifiant');await W(2200);
/* 2. ordonnance personnalisée */
await step('2 · ORDONNANCE PERSO');await cap('Mon ordonnance, à mon style','10 modèles d’en-tête, couleurs et logo');
await p.evaluate(()=>{closeSheet();A['pers-open']()});await W(1400);
await tap('[data-a="os"][data-k="style"][data-v="prestige"]',1200);await cap('Style « Prestige »','');await W(1200);
await tap('[data-a="os-save"]',1200);
/* 3. patient */
await step('3 · PATIENT');await cap('Nouveau patient','Questionnaire médical inclus');
await go('#patients');await tap('[data-a="pat-new"]',700);
await type('#f_nom','Boudiaf');await type('#f_prenom','Yacine');await pick('#f_sexe','M');await type('#f_tel','0550 12 34 56');
await tap('[data-ck="medical"][value="diabete"]',400);await tap('[data-a="submit"]',1400);
await cap('⚠️ Alerte diabète sur sa fiche','Visible par toute l’équipe');await W(2200);
/* 4. rendez-vous */
await step('4 · RENDEZ-VOUS');await cap('Je lui donne un rendez-vous','');
await tap('[data-a="rdv-new"]',800);
if(await p.locator('#f_pr').count())await pick('#f_pr',await p.evaluate(()=>{const o=[...document.querySelectorAll('#f_pr option')].find(o=>/Sara/.test(o.textContent));return o?o.value:document.querySelector('#f_pr').value}));
await p.locator('#f_date').fill(today);await tap('#f_heure',150);await p.locator('#f_heure').fill('16:30').catch(()=>{});await W(300);
await type('#f_motif','Bridge zircone : essayage');await tap('[data-a="submit"]',1300);
await go('#agenda');await cap('Il apparaît dans l’agenda','Agenda par dentiste, la semaine en un coup d’œil');await W(2200);
/* 5. rappel WhatsApp */
await step('5 · RAPPEL');await cap('Rappel WhatsApp en 1 clic','Le message est déjà rédigé');
await tap('[data-a="rappels"]',1300);
await tap('.rap:has-text("Boudiaf") [data-a="rap-wa"]',1400);await cap('✅ Patient rappelé','Moins d’oublis, moins de fauteuils vides');await W(2000);
/* 6. salle d'attente */
await step('6 · SALLE D’ATTENTE');await cap('Il arrive au cabinet','Salle d’attente en direct');
await go('#attente');
await tap('.item:has-text("Boudiaf") [data-a="att"][data-s="salle"]',1200);await cap('En salle d’attente → au fauteuil','L’assistante et vous voyez la même chose');
await tap('.item:has-text("Boudiaf") [data-a="att"][data-s="fauteuil"]',1500);await W(800);
/* 7. caisse */
await step('7 · CAISSE');await cap('Bridge zircone : 90 000 DA','Il verse 30 000 DA aujourd’hui');
await go('#patients');await tap('.item:has-text("Boudiaf")',1000);
await tap('[data-a="pay-new"]',800);await type('#f_acte','Bridge zircone 3 éléments');await type('#f_montant','90000',70);await type('#f_verse','30000',70);
await tap('[data-a="submit"]',1300);await cap('Reste à payer : 60 000 DA','En rouge sur sa fiche, reçu PDF en 1 clic');await W(2600);
/* 8. ordonnance depuis un modèle */
await step('8 · ORDONNANCE');await cap('Ordonnance : je choisis un modèle','18 modèles prêts, modifiables');
await tap('[data-a="ordo-new"]',900);await pick('#ed_tpl','t-sensibilite');await W(800);
await cap('Médicaments et posologie remplis','Alertes allergies et interactions');await scrollSheet(240);await W(1500);
await tap('[data-a="ordo-save"]',1600);await cap('PDF au style « Prestige »','Prête à imprimer ou à envoyer');await W(2600);
/* 9. statistiques + cabinet */
await step('9 · STATISTIQUES');await go('#stats');await cap('Mes chiffres du mois','Encaissé, facturé, reste à encaisser');await W(2400);
await go('#cabinet');await cap('Onglet Cabinet','Activité par dentiste : Dr Benali, Dr Kaci');await W(2600);
/* 10. Studio photo */
await step('10 · STUDIO PHOTO');await cap('Studio photo : un vrai cas','Bridge en zircone');
await go('#photo');await p.setInputFiles('#ph_before',BEF);await W(900);await p.setInputFiles('#ph_after',AFT);await W(1500);
await p.evaluate(()=>{PH.lay='magazine';PH.theme='taupe';PH.titre='Sourire sublimé';PH.soin='Bridge et couronnes en zircone';PH.duree='3 séances';render()});await W(1400);
await cap('Modèle « Élégant »','Sourires alignés automatiquement');await W(2000);
for(const [k,t] of [['curseur','Modèle « Curseur »'],['fiche','Modèle « Fiche de cas »'],['polaroid','Modèle « Polaroïd »']]){await cap(t,'14 modèles · carrousel Instagram en 1 clic');await tap('[data-a="ph-lay"][data-k="'+k+'"]',250);await p.evaluate(()=>document.querySelector('#ph_cv').scrollIntoView({block:'start',behavior:'smooth'}));await W(2000)}
/* 11. Studio vidéo */
await step('11 · STUDIO VIDÉO');await cap('Studio vidéo : 142 modèles','Le même cas, en Reel avec musique');
await p.evaluate(()=>{RL.view='gallery';location.hash='#reel'});await W(1400);
await tap('[data-a="rl-open"][data-k="re-soleil"]',1400);
await p.setInputFiles('#rl_before',BEF);await W(900);if(await p.locator('#rl_after').count())await p.setInputFiles('#rl_after',AFT);
await p.waitForFunction(()=>RL.R&&RL.R.after&&!/Analyse/.test((document.getElementById('rl_status')||{}).textContent||''),null,{timeout:60000}).catch(()=>console.log('analyse lente'));await W(600);
await p.evaluate(()=>{const c=document.getElementById('rl_cv');if(c)c.scrollIntoView({block:'center'})});await W(400);
await cap('Aperçu en direct ▶︎','Votre nom et votre cabinet à la fin');await tap('[data-a="rl-play"]',300);await p.evaluate(()=>DM.hide());await W(10000);
/* fin */
await step('');await p.evaluate(()=>DM.end());await W(3500);
await cdp.send('Page.stopScreencast');await W(300);
/* assemblage */
const T0=frames[0].t,dur=frames[frames.length-1].t-T0+0.5;let list='';for(let i=0;i<frames.length;i++){const d=i<frames.length-1?frames[i+1].t-frames[i].t:0.5;list+="file '"+frames[i].fn+"'\nduration "+Math.max(0.001,d).toFixed(3)+"\n"}list+="file '"+frames[frames.length-1].fn+"'\n";
fs.writeFileSync(path.join(TMP,'list.txt'),list);
const wav=await p.evaluate(async dur=>{const buf=await rlMusic('elegant',dur,{drop:3,hits:[3]});const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
 const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
 for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u8=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)},dur+0.5);
const base=path.join(OUT,'demo-app-complete-v2');fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',path.join(TMP,'list.txt'),'-i',base+'.wav','-filter_complex','[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v];[1:a]atrim=0:'+dur.toFixed(2)+',afade=t=out:st='+(dur-1.2).toFixed(2)+':d=1.2,volume=0.55[a]','-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','19','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4'],{stdio:'inherit'});
fs.unlinkSync(base+'.wav');console.log('done',frames.length,'frames',dur.toFixed(1)+'s');await b.close();
