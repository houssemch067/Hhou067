// Studio IA en page (#ia), carte d'accueil, entrée « Créer » et barre du bas. node tests/iatest.js → tests/out/ia/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','ia');fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},150000);const b=await chromium.launch();const R={},errs=[];
 for(const [name,opt] of [['phone',{...devices['iPhone 13']}],['pc',{viewport:{width:1366,height:850}}]]){
  const ctx=await b.newContext(opt),p=await ctx.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
  await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
   if(u.pathname==='/api/vid/credits')return rt.fulfill({status:200,body:'{"credits":40,"tier":"free","fhd":false,"ortho":false}',contentType:'application/json'});
   if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
   if(u.hostname!=='app.test')return rt.fulfill({status:404,body:''});let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
   rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();location.hash='#accueil'});await p.waitForTimeout(1200);
  await p.screenshot({path:OUT+'/'+name+'_1_accueil.png'});
  R[name]={card:await p.evaluate(()=>!!document.querySelector('.ia-home')),navIa:await p.evaluate(()=>{const a=document.querySelector('#nav a[href="#ia"]');return a&&getComputedStyle(a).display!=='none'})};
  await p.click('.ia-home');await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/'+name+'_2_page.png'});
  R[name].page=await p.evaluate(()=>({route:route(),cards:document.querySelectorAll('#view .s2-card').length,cred:($('#view .va-cred')||{}).innerText}));
  await p.evaluate(()=>document.querySelector('#view [data-a="s2-all"]').click());await p.waitForTimeout(500);R[name].all=await p.evaluate(()=>({route:route(),tiles:document.querySelectorAll('#view .va-tile').length,sheet:!!document.querySelector('.sheet')}));
  await p.evaluate(()=>document.querySelector('#view [data-a="s2-open"][data-k="aligner_snap_transform"]').click());await p.waitForTimeout(600);await p.screenshot({path:OUT+'/'+name+'_3_tpl.png'});
  await p.click('[data-a="ia-hub"]').catch(()=>{});await p.evaluate(()=>{closeSheet();createSheet()});await p.waitForTimeout(500);R[name].creer=await p.evaluate(()=>document.querySelector('.sheet .list .item b').innerText);await p.screenshot({path:OUT+'/'+name+'_4_creer.png'});
  await ctx.close()}
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
