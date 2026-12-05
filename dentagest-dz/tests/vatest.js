// Studio IA : outils, 25 reels, création (serveur simulé), historique, portrait studio. node tests/vatest.js → tests/out/va/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','va');fs.mkdirSync(OUT,{recursive:true});
const PREV=JSON.parse(fs.readFileSync(path.join(root,'..','marketing','reels-ia-previews.json'))),SMALL=process.env.DG_PREV_DIR||'';
const MP4=path.join(root,'..','marketing','tests-ia','plan-ia-glint-test.mp4');
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 const sent=[];
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname==='/api/vid/credits')return rt.fulfill({status:200,body:'{"credits":100,"tier":"pro","tierEnd":"2026-12-31","fhd":true,"ortho":true}',contentType:'application/json'});
  if(u.pathname==='/api/vid/recommend')return rt.fulfill({status:200,body:'{"id":"aligner_snap_transform","treatment":"Orthodontie","why":"Gouttières"}',contentType:'application/json'});
  if(u.pathname==='/api/vid/refine'){const j=JSON.parse(rt.request().postData());sent.push({refine:j.id,text:j.text});return rt.fulfill({status:200,body:'{"id":"test-job-refine1","credits":45}',contentType:'application/json'})}
  if(u.pathname==='/api/vid/start'){const j=JSON.parse(rt.request().postData());sent.push({tpl:j.tpl,q:j.q,n:(j.images||[]).length});return rt.fulfill({status:200,body:'{"id":"test-job-'+(sent.length+12345677)+'","credits":80}',contentType:'application/json'})}
  if(u.pathname==='/api/vid/status')return rt.fulfill({status:200,body:'{"status":"done"}',contentType:'application/json'});
  if(u.pathname==='/api/vid/file')return rt.fulfill({status:200,body:fs.existsSync(MP4)?fs.readFileSync(MP4):Buffer.from(''),contentType:'video/mp4'});
  if(u.pathname==='/api/vid/photo')return rt.fulfill({status:200,body:JSON.stringify({image:'data:image/jpeg;base64,'+fs.readFileSync(path.join(root,'public/demo/cas/bf-4.jpg')).toString('base64'),left:19}),contentType:'application/json'});
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname.endsWith('cloudfront.net')){const k=Object.entries(PREV).find(([n,v])=>v.endsWith(u.pathname.split('/').pop()));const f=k&&path.join(SMALL,k[0]+'.mp4');return f&&fs.existsSync(f)?rt.fulfill({status:200,body:fs.readFileSync(f),contentType:'video/mp4'}):rt.fulfill({status:404,body:''})}
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina Benali',cabinet:'Golden Smile',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh()});
 const R={},W=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{location.hash='#reel'});await W(2500);
 await p.tap('.vs-home [data-a="ia-hub"]');await W(1500);
 R.hub=await p.evaluate(()=>({tiles:document.querySelectorAll('.va-tile').length,tools:document.querySelectorAll('.va-tools button').length,cred:$('.va-cred').innerText}));
 await p.screenshot({path:OUT+'/1_hub.png'});await p.evaluate(()=>$('.sheet-b').scrollTop=900);await W(400);await p.screenshot({path:OUT+'/2_hub_scroll.png'});
 await p.tap('[data-a="va-open"][data-k="anime"]');await W(800);await p.screenshot({path:OUT+'/3_tpl.png'});
 await p.setInputFiles('#va_file0',path.join(root,'public/demo/cas/bf-3.jpg'));await W(1200);
 await p.tap('[data-a="va-go"][data-q="draft"]');await W(3500);R.after=await p.evaluate(()=>({v:!!document.querySelector('video.va-out'),hist:vaHist().length}));await p.screenshot({path:OUT+'/4_done.png'});
 await p.evaluate(()=>iaHub());await W(600);await p.tap('[data-a="va-open"][data-k="calendrier"]');await W(600);
 R.ba=await p.evaluate(()=>document.querySelectorAll('.va-slots .va-photo').length);
 await p.setInputFiles('#va_file0',path.join(root,'public/demo/cas/bf-1.jpg'));await W(800);await p.setInputFiles('#va_file1',path.join(root,'public/demo/cas/bf-3.jpg'));await W(800);
 await p.screenshot({path:OUT+'/5_ba.png'});await p.evaluate(()=>{const c=document.querySelector('[data-a="va-fhd"]');c.click()});await W(300);await p.tap('[data-a="va-go"][data-q="fhd"]');await W(3000);
 R.refineUI=await p.evaluate(()=>!!document.querySelector('#va_edit'));await p.fill('#va_edit','Ralentis la fin');await p.tap('[data-a="va-refine"]');await W(3000);await p.screenshot({path:OUT+'/5c_result.png'});
 /* recommandation IA */
 await p.evaluate(()=>iaHub());await W(500);await p.tap('[data-a="va-rec"]');await W(400);await p.setInputFiles('#va_rec0',path.join(root,'public/demo/cas/bf-1.jpg'));await W(700);await p.setInputFiles('#va_rec1',path.join(root,'public/demo/cas/bf-3.jpg'));await W(700);
 await p.tap('[data-a="va-rec-go"]');await W(1500);R.rec=await p.evaluate(()=>({tpl:VA.tpl,photos:VA.ph.length,title:document.querySelector('.sheet').innerText.slice(0,30)}));await p.screenshot({path:OUT+'/5d_rec.png'});
 /* ortho multi-étapes : 4 photos */
 await p.evaluate(()=>{VA.ph=[];vaOpen('ortho_arch_timelapse')});await W(400);for(let i=0;i<4;i++){await p.setInputFiles('#va_file'+i,path.join(root,'public/demo/cas/odf-'+i+'.jpg'));await W(600)}
 R.ortho=await p.evaluate(()=>({slots:document.querySelectorAll('.va-slots .va-photo').length,cost:document.querySelector('[data-a="va-go"][data-q="hd"]').innerText}));await p.screenshot({path:OUT+'/5e_ortho.png'});await p.tap('[data-a="va-go"][data-q="hd"]');await W(2500);
 /* hors connexion */
 await ctx.setOffline(true);await p.evaluate(()=>{VA.job=null;VA.v=null;vaOpen('live_3d_laser_scan')});await W(400);R.offline=await p.evaluate(()=>document.querySelector('.va').innerText.includes('Connexion internet requise'));await ctx.setOffline(false);
 /* packs */
 await p.evaluate(()=>{CVBACK=iaHub;cvPacks()});await W(400);R.packs=await p.evaluate(()=>[...document.querySelectorAll('.pay-plans button b')].map(b=>b.innerText));await p.screenshot({path:OUT+'/5f_packs.png'});
 /* onglets */
 await p.evaluate(()=>iaHub());await W(400);await p.tap('[data-a="va-cat"][data-k="ortho"]');await W(400);R.tabOrtho=await p.evaluate(()=>document.querySelectorAll('.va-tile').length);await p.evaluate(()=>{VA.cat=''});
 await p.evaluate(()=>{iaHub()});await W(600);await p.tap('[data-a="va-open"][data-k="drones"]');await W(500);await p.screenshot({path:OUT+'/6_logo.png'});
 await p.evaluate(()=>{LIC.status='active';LIC.premium=true;ptOpen()});await W(400);await p.setInputFiles('#pt_file',path.join(root,'public/demo/cas/bf-4.jpg'));await W(800);await p.tap('[data-a="pt-bg"][data-k="blanc"]');await W(300);await p.tap('[data-a="pt-go"]');await W(1500);
 R.pt=await p.evaluate(()=>!!(VA.pt&&VA.pt.out));await p.screenshot({path:OUT+'/7_portrait.png'});
 R.sent=sent;console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
