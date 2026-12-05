// Vidéos de cas : galerie avec aperçus (cas d'exemple), éditeur, photos du dentiste, export bloqué sur l'exemple, packs IA.
// node tests/cvtest.js  → captures dans tests/out/cv/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','cv');fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},240000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 const calls=[];
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname==='/api/vid/credits'){calls.push('credits');return rt.fulfill({status:200,body:'{"credits":0}',contentType:'application/json'})}
  if(u.pathname==='/api/vid/start'){calls.push('start');return rt.fulfill({status:402,body:'{"code":"no_credits","error":"Plus de vidéos IA"}',contentType:'application/json'})}
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina Benali',cabinet:'Golden Smile',ville:'Alger',adresse:'12 rue Didouche Mourad',tel:'0555 12 34 56',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh()});
 const R={},W=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{location.hash='#reel'});await W(2500);
 R.homeCards=await p.evaluate(()=>document.querySelectorAll('canvas[data-cv]').length);
 await p.evaluate(()=>document.querySelector('canvas[data-cv]').scrollIntoView({block:'start'}));await W(1500);
 await p.screenshot({path:OUT+'/studio_home.png'});
 await p.tap('[data-a="rl-cat"][data-k="cas"]');await W(2500);
 R.galleryCards=await p.evaluate(()=>document.querySelectorAll('canvas[data-cv]').length);
 R.blankThumbs=await p.evaluate(()=>[...document.querySelectorAll('canvas[data-cv]')].filter(c=>{const d=c.getContext('2d').getImageData(0,0,360,640).data;let n=0;for(let i=0;i<d.length;i+=4*97)if(d[i]+d[i+1]+d[i+2]>30)n++;return n<20}).map(c=>c.dataset.cv));
 await p.screenshot({path:OUT+'/gallery.png',fullPage:true});
 // open the ODF timelapse: plays the demo case
 await p.tap('[data-a="cv-open"][data-k="tl-ortho"]');await W(1800);
 R.demo=await p.evaluate(()=>({demo:cvIsDemo(),n:cvP().length,busy:CV.busy,total:Math.round(cvTotal())}));
 await p.screenshot({path:OUT+'/editor_odf.png'});
 for(const [id,t] of [['tl-ortho',3.2],['tl-ortho',6.5],['cs-annote',4],['tl-implant',4],['tl-blanch',3],['cs-ecran',4],['ia-cine',2],['ed-etapes',4],['vz-bridge',2],['vz-bridge',6],['vz-bridge',9],['vz-bridge',12],['vz-bridge',15],['vz-ia',11],['cs-annote',4.25]]){
  await p.evaluate(([id,t])=>{CV.busy=false;CV.tpl=id;cvDrawUI();CV.busy=false;cvPreview(t)},[id,t]);await W(500);
  const png=await p.evaluate(()=>$('#cv_cv').toDataURL('image/jpeg',0.8));fs.writeFileSync(OUT+'/frame_'+id+'_'+t+'.jpg',Buffer.from(png.split(',')[1],'base64'))}
 // export refused on the demo
 await p.evaluate(()=>{CV.busy=false;CV.tpl='tl-ortho';cvDrawUI();CV.busy=false});
 await p.tap('[data-a="cv-rec"]');await W(600);R.demoExportToast=await p.evaluate(()=>($('#toast')||{}).textContent||document.body.innerText.match(/cas d’exemple ne s’exporte pas/)?.[0]||'');
 // add the dentist's own photos
 const files=['odf-0','odf-2','odf-4'].map(n=>path.join(root,'public/demo/cas/'+n+'.jpg'));
 await p.setInputFiles('#cv_files',files);await W(2500);
 R.totals=await p.evaluate(()=>{const o={};for(const L of [15,20,30,0]){CV.len=L;o[L]=CVM.map(m=>{CV.tpl=m.id;return Math.round(cvTotal())})}CV.len=20;CV.tpl='tl-ortho';return o});
 // face slots: face before + preps only
 await p.evaluate(()=>{CV.busy=false;CV.tpl='vz-bridge';cvDrawUI();CV.busy=false});
 await p.setInputFiles('#cv_slot_fb',path.join(root,'public/demo/cas/bf-0.jpg'));await W(1500);
 await p.setInputFiles('#cv_slot_prep',path.join(root,'public/demo/cas/bf-2.jpg'));await W(1500);
 await p.setInputFiles('#cv_slot_fa',path.join(root,'public/demo/cas/bf-4.jpg'));await W(1500);
 R.slots=await p.evaluate(()=>({roles:cvP().map(o=>o.role),filled:document.querySelectorAll('.cvslot.has').length,total:Math.round(cvTotal())}));
 await p.screenshot({path:OUT+'/slots.png'});
 await p.evaluate(()=>{CV.busy=false;CV.ph=[];CV.tpl='tl-ortho';cvDrawUI();CV.busy=false});await W(500);
 await p.setInputFiles('#cv_files',files);await W(2500);
 R.own=await p.evaluate(()=>({demo:cvIsDemo(),n:CV.ph.length,thumbs:document.querySelectorAll('.cvph img').length}));
 // AI shot without credits → pack sheet
 await p.tap('[data-a="cv-ai-go"]');await W(1200);
 R.packSheet=await p.evaluate(()=>!!document.querySelector('[data-a="cv-pack-sel"]'));
 await p.screenshot({path:OUT+'/packs.png'});
 await p.tap('[data-a="cv-back"]');await W(800);
 // record a short export with real photos (aperçu enregistré)
 await p.evaluate(()=>{CV.tpl='cs-ecran';CV.mood='aucune';cvDrawUI();CV.busy=false;window.__saved=null;window.saveFile=(n,f)=>{window.__saved=n}});
 const t0=Date.now();await p.evaluate(()=>cvRun(true));R.recSeconds=Math.round((Date.now()-t0)/1000);
 R.saved=await p.evaluate(()=>window.__saved||($('#cv_st')||{}).textContent);
 R.calls=calls;
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
