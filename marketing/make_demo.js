// Démo « en direct » de l'app, filmée écran par écran (screencast Chrome) : node make_demo.js
// Patient → paiement (reste à payer) → ordonnance depuis un modèle → Studio photo → Studio vidéo.
// Photos : DEMO_BEFORE / DEMO_AFTER (chemins locaux) pour un vrai cas ; sinon photo de démo + « après » simulé.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
const app=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'reels'),TMP=path.join(OUT,'demo-frames');
fs.rmSync(TMP,{recursive:true,force:true});fs.mkdirSync(TMP,{recursive:true});
const route=dir=>rt=>{const u=new URL(rt.request().url());if(!/\.test$/.test(u.hostname))return rt.abort();let f=path.join(dir,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!fs.existsSync(f))f=path.join(dir,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
 rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'})};
/* calque de démo : légende en haut + point de toucher */
const OVERLAY=`(()=>{const st=document.createElement('style');st.textContent=\`
#dm-cap{position:fixed;left:10px;right:10px;top:10px;z-index:2147483647;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;transition:opacity .25s}
#dm-cap b{background:#FFD84D;color:#111;font:800 21px/1.15 Outfit,system-ui,sans-serif;padding:9px 14px;border-radius:14px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#dm-cap i{font-style:normal;background:rgba(10,10,10,.86);color:#fff;font:700 15px/1.25 Outfit,system-ui,sans-serif;padding:7px 12px;border-radius:12px;text-align:center}
#dm-step{position:fixed;left:10px;bottom:86px;z-index:2147483647;pointer-events:none;background:#E8463A;color:#fff;font:800 13px Outfit,system-ui;padding:6px 10px;border-radius:999px;letter-spacing:.04em}
#dm-dot{position:fixed;z-index:2147483647;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:rgba(30,30,30,.28);border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.35);pointer-events:none;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1),opacity .2s;opacity:0}
#dm-dot.p{animation:dmp .45s ease-out}@keyframes dmp{0%{transform:scale(1)}40%{transform:scale(.7)}100%{transform:scale(1)}}
#dm-end{position:fixed;inset:0;z-index:2147483647;background:#0A0A0A;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:30px;font-family:Outfit,system-ui}
#dm-end h1{font:800 38px/1.08 Outfit;margin:0}#dm-end .b{background:#FFD84D;color:#111;font:800 22px Outfit;padding:14px 22px;border-radius:999px}#dm-end p{font:600 17px Outfit;color:rgba(255,255,255,.7);margin:0}\`;
document.head.appendChild(st);['dm-cap','dm-step','dm-dot','dm-end'].forEach(id=>{const e=document.createElement('div');e.id=id;document.body.appendChild(e)});document.getElementById('dm-step').style.display='none';
window.DM={cap(a,b){const c=document.getElementById('dm-cap');c.innerHTML=(a?'<b>'+a+'</b>':'')+(b?'<i>'+b+'</i>':'');c.style.opacity=a||b?1:0},
 step(s){const e=document.getElementById('dm-step');e.style.display=s?'block':'none';e.textContent=s||''},
 dot(x,y,press){const d=document.getElementById('dm-dot');d.style.opacity=1;d.style.left=x+'px';d.style.top=y+'px';if(press){d.classList.remove('p');void d.offsetWidth;d.classList.add('p')}},
 hide(){document.getElementById('dm-dot').style.opacity=0},
 end(){const e=document.getElementById('dm-end');e.innerHTML='<p>DentaGest DZ</p><h1>Tout votre cabinet<br>dans 1 seule app</h1><div class="b">7 jours gratuits · lien en bio</div><p>Puis 2 000 DA / mois · sans engagement</p><p style="font-size:15px">@dentagest_dz</p>';e.style.display='flex';DM.cap('','')}};})()`;
(async()=>{
 const b=await chromium.launch();
 /* photos : vrai cas si fourni, sinon démo + après simulé par le Studio */
 let BEF=process.env.DEMO_BEFORE,AFT=process.env.DEMO_AFTER,SIM=false;
 const ctx=await b.newContext({viewport:{width:405,height:720},deviceScaleFactor:1080/405,hasTouch:false});
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('APPERR',e.message));
 await p.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});await p.route('**/*',route(app));
 await p.goto('https://app.test/');await p.waitForTimeout(1500);
 await p.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amine Benali',cabinet:'Cabinet Dentaire Benali',specialite:'Chirurgien-dentiste',onboarded:true});Store.saveConfig();LIC.status='active';LIC.premium=true;if(A['demo-load'])A['demo-load']()});
 await p.waitForTimeout(800);
 if(!BEF||!AFT){SIM=true;const d=await p.evaluate(async()=>{const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='/demo/sourire-3.jpg'});RL.ph=null;RL.before=im;RL.after=null;RL.tf={dx:0,dy:0,s:1};const R=rlBuild();RL.before=null;RL.R=null;return [R.before.toDataURL('image/jpeg',.92),R.after.toDataURL('image/jpeg',.92)]});
  BEF=path.join(TMP,'..','demo-avant.jpg');AFT=path.join(TMP,'..','demo-apres.jpg');fs.writeFileSync(BEF,Buffer.from(d[0].split(',')[1],'base64'));fs.writeFileSync(AFT,Buffer.from(d[1].split(',')[1],'base64'))}
 await p.goto('https://app.test/#accueil');await p.waitForTimeout(1200);
 await p.evaluate(()=>{['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()})});
 await p.evaluate(OVERLAY);
 /* screencast */
 const cdp=await ctx.newCDPSession(p);const frames=[];let n=0;
 cdp.on('Page.screencastFrame',async f=>{const fn=path.join(TMP,String(n++).padStart(5,'0')+'.jpg');fs.writeFileSync(fn,Buffer.from(f.data,'base64'));frames.push({fn,t:f.metadata.timestamp});try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1080,maxHeight:1920,everyNthFrame:1});
 const W=ms=>p.waitForTimeout(ms),cap=(a,s)=>p.evaluate(([a,s])=>DM.cap(a,s),[a,s]),step=s=>p.evaluate(s=>DM.step(s),s);
 const box=async sel=>{const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded();return l.boundingBox()};
 const tap=async(sel,wait=650)=>{const bb=await box(sel);if(!bb){console.log('missing',sel);return}const x=bb.x+bb.width/2,y=bb.y+bb.height/2;await p.evaluate(([x,y])=>DM.dot(x,y),[x,y]);await W(480);await p.evaluate(([x,y])=>DM.dot(x,y,1),[x,y]);await W(160);await p.locator(sel).first().click();await W(wait)};
 const type=async(sel,txt)=>{await tap(sel,150);await p.locator(sel).first().fill('');await p.locator(sel).first().pressSequentially(txt,{delay:55});await W(250)};
 const pick=async(sel,val)=>{await tap(sel,150);await p.locator(sel).first().selectOption(val);await W(350)};
 /* 0. accroche */
 await cap('Ma vraie app, en direct 📱','Patient → paiement → ordonnance → Studio, en 1 minute');await W(2600);
 /* 1. nouveau patient */
 await step('1 · PATIENT');await cap('Nouveau patient en 20 secondes','');
 await tap('#nav a[href="#patients"]',900);await tap('[data-a="pat-new"]',700);
 await type('#f_nom','Mansouri');await type('#f_prenom','Karim');await pick('#f_sexe','M');
 await type('#f_tel','0550 12 34 56');
 await cap('Questionnaire médical','Diabète coché → alerte automatique');
 await tap('[data-ck="medical"][value="diabete"]',500);
 await tap('[data-a="submit"]',1400);
 await cap('⚠️ L’alerte s’affiche sur la fiche','Antécédents, schéma dentaire, soins… tout est là');await W(2400);
 /* 2. paiement : acte + versement → reste à payer */
 await step('2 · CAISSE');await cap('Il a versé combien ? Il reste combien ?','');
 await tap('[data-a="pay-new"]',800);
 await type('#f_acte','Bridge zircone 3 éléments');await type('#f_montant','90000');await type('#f_verse','30000');
 await tap('[data-a="submit"]',1300);
 await cap('Reste à payer : 60 000 DA, en rouge','Chaque versement est daté. Reçu PDF en 1 clic.');await p.mouse.wheel(0,260);await W(2600);await p.mouse.wheel(0,-260);await W(400);
 /* 3. ordonnance depuis un modèle */
 await step('3 · ORDONNANCE');await cap('Ordonnance : je choisis un modèle','18 modèles prêts, modifiables');
 await tap('[data-a="ordo-new"]',900);
 await pick('#ed_tpl','t-sensibilite');await W(900);
 await cap('Médicaments et posologie déjà remplis','Alertes allergies et interactions');await p.locator('#sheet-b, .sheet-b').first().evaluate(e=>e.scrollBy({top:260,behavior:'smooth'})).catch(()=>{});await W(1800);
 await tap('[data-a="ordo-save"]',1600);
 await cap('Ordonnance en PDF, à votre en-tête','Prête à imprimer ou à envoyer');await W(2600);
 await p.evaluate(()=>{if(window.closeSheet)closeSheet()});await W(500);
 /* 4. Studio photo */
 await step('4 · STUDIO PHOTO');await cap('Studio photo : votre avant/après','Cas : bridge en zircone');
 await p.evaluate(()=>{location.hash='#photo'});await W(1200);
 await p.setInputFiles('#ph_before',BEF);await W(900);await p.setInputFiles('#ph_after',AFT);await W(1600);
 await p.evaluate(()=>{PH.titre='Sourire sublimé';PH.soin='Bridge en zircone';phDraw();phThumbs()});await W(1200);
 await cap('Modèle « Élégant »','Sourires alignés automatiquement');await W(1800);
 for(const [k,t] of [['curseur','Modèle « Curseur »'],['polaroid','Modèle « Polaroïd »'],['fiche','Modèle « Fiche de cas »']]){await cap(t,'14 modèles · carrousel Instagram en 1 clic');await tap('[data-a="ph-lay"][data-k="'+k+'"]',250);await p.evaluate(()=>document.querySelector('#ph_cv').scrollIntoView({block:'start',behavior:'smooth'}));await W(1900)}
 /* 5. Studio vidéo */
 await step('5 · STUDIO VIDÉO');await cap('Studio vidéo : 142 modèles','Avec musique, prêt pour Instagram');
 await p.evaluate(()=>{RL.view='gallery';location.hash='#reel'});await W(1400);
 await tap('[data-a="rl-open"][data-k="re-soleil"]',1400);
 await p.setInputFiles('#rl_before',BEF);await W(1200);
 if(await p.locator('#rl_after').count())await p.setInputFiles('#rl_after',AFT);
 await p.waitForFunction(()=>RL.R&&RL.R.after&&!/Analyse/.test((document.getElementById('rl_status')||{}).textContent||''),null,{timeout:60000}).catch(()=>console.log('analyse lente'));await W(600);
 await p.evaluate(()=>{const c=document.getElementById('rl_cv');if(c)c.scrollIntoView({block:'center'})});await W(500);
 await cap('Aperçu en direct ▶︎','Votre nom et votre cabinet à la fin');await tap('[data-a="rl-play"]',300);await p.evaluate(()=>DM.hide());await W(9000);
 /* fin */
 await step('');await p.evaluate(()=>DM.end());await W(3200);
 await cdp.send('Page.stopScreencast');await W(300);
 /* assemblage : chaque image garde sa vraie durée, puis musique de l'app */
 const T0=frames[0].t,dur=frames[frames.length-1].t-T0+0.5;let list='';for(let i=0;i<frames.length;i++){const d=i<frames.length-1?frames[i+1].t-frames[i].t:0.5;list+="file '"+frames[i].fn+"'\nduration "+Math.max(0.001,d).toFixed(3)+"\n"}list+="file '"+frames[frames.length-1].fn+"'\n";
 fs.writeFileSync(path.join(TMP,'list.txt'),list);
 const wav=await p.evaluate(async dur=>{const buf=await rlMusic('elegant',dur,{drop:2.6,hits:[2.6]});const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
  const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
  for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u8=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)},dur+0.5);
 const base=path.join(OUT,'demo-app-complete');fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
 execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',path.join(TMP,'list.txt'),'-i',base+'.wav','-filter_complex','[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v];[1:a]atrim=0:'+dur.toFixed(2)+',afade=t=out:st='+(dur-1.2).toFixed(2)+':d=1.2,volume=0.55[a]','-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','19','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4'],{stdio:'inherit'});
 fs.unlinkSync(base+'.wav');console.log('done',frames.length,'frames',dur.toFixed(1)+'s',SIM?'(après simulé)':'(vrai cas)');await b.close()})();
