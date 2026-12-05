// Révélation du sourire (gratuit, sans IA) : 10 modèles faits sur le téléphone. node tests/rvtest.js → tests/out/rv/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','rv');fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},240000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 const vid=[];
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname.startsWith('/api/vid/')){vid.push(u.pathname);return rt.fulfill({status:200,body:'{"credits":0}',contentType:'application/json'})}
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina Benali',cabinet:'Golden Smile',tel:'0550 12 34 56',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh()});
 const R={},W=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{location.hash='#reel'});await W(2000);await p.tap('.vs-home [data-a="ia-hub"]');await W(2500);await p.screenshot({path:OUT+'/0_hub.png'});
 R.hubFree=await p.evaluate(()=>[...document.querySelectorAll('.va-tile i')].filter(e=>e.innerText==='Premium').length);
 await p.tap('[data-a="va-open"][data-k="maillage"]');await W(1500);R.title=await p.evaluate(()=>$('.sheet h2,.sheet-h b,.sheet header')?.innerText||document.querySelector('.sheet').innerText.slice(0,40));
 await p.evaluate(()=>{CV.busy=false});await p.setInputFiles('#cv_files',['bf-0','bf-1','bf-2','bf-3','bf-4'].map(n=>path.join(root,'public/demo/cas/'+n+'.jpg')));await W(2500);
 R.photos=await p.evaluate(()=>CV.ph.length);await p.screenshot({path:OUT+'/1_maillage_sheet.png'});
 /* une image par modèle, à plusieurs instants (photo, passage, dernière photo) */
 R.frames=await p.evaluate(async()=>{const out={},c=document.createElement('canvas');c.width=540;c.height=960;const x=c.getContext('2d');CV.busy=true;const save=CV.tpl;
  for(const k of RV_IDS){CV.tpl='rv-'+k;CV.sc=0.5;const L=cvScenes(),s=L[0],seg=s.per;out[k]=[0.35,0.9,1.4].map(m=>{cvDraw(x,Math.min(s.d-0.01,seg*m));return c.toDataURL('image/jpeg',0.8)});out[k+'_end']=(cvDraw(x,cvTotal()-0.5),c.toDataURL('image/jpeg',0.8))}
  CV.tpl=save;CV.sc=1;CV.busy=false;return out});
 for(const [k,arr] of Object.entries(R.frames)){(Array.isArray(arr)?arr:[arr]).forEach((d,i)=>fs.writeFileSync(OUT+'/'+k+'_'+i+'.jpg',Buffer.from(d.split(',')[1],'base64')))}
 delete R.frames;R.lockedNonPremium=await p.evaluate(async()=>{LIC.premium=false;CV.busy=false;document.querySelector('[data-a="vs-dl"]').click();await new Promise(r=>setTimeout(r,600));return !CV.busy&&!!document.querySelector('.sheet')&&!/rv-/.test(location.hash)});
 R.premiumRecords=await p.evaluate(async()=>{LIC.status='active';LIC.premium=true;rvOpen('maillage');await new Promise(r=>setTimeout(r,400));document.querySelector('[data-a="vs-dl"]').click();await new Promise(r=>setTimeout(r,1500));return CV.busy&&CV.rec});R.total=await p.evaluate(()=>Math.round(cvTotal()));R.vidCalls=vid.filter(x=>x!=='/api/vid/credits');
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
