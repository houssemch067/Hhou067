const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/ios';fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05');localStorage.setItem('dg-ai-consent-v1','1')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.pathname==='/api/agent/quota')return rt.fulfill({status:200,body:'{"used":0,"quota":5,"extra":0,"remaining":5,"resetsOn":""}',contentType:'application/json'});if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'El Amel',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();A['demo-load']()});
 await p.waitForTimeout(3500);const R={};
 R.ios=await p.evaluate(()=>document.documentElement.classList.contains('ios'));
 R.overscroll=await p.evaluate(()=>getComputedStyle(document.body).overscrollBehaviorY);
 // navigation without view transitions
 for(const h of ['agenda','patients','caisse','labo','accueil']){await p.evaluate(h=>{location.hash='#'+h},h);await p.waitForTimeout(400)}
 R.route=await p.evaluate(()=>route());
 // keyboard open: visible area 420 px → the panel and its buttons must fit
 await p.evaluate(()=>A['pay-new']());await p.waitForTimeout(600);
 await p.evaluate(()=>{const R=document.documentElement.style;R.setProperty('--vvh','420px');R.setProperty('--vvt','0px')});await p.waitForTimeout(300);
 R.sheet=await p.evaluate(()=>{const o=document.querySelector('.overlay').getBoundingClientRect(),f=document.querySelector('.sheet-f').getBoundingClientRect();return {overlayH:Math.round(o.height),footerBottom:Math.round(f.bottom),fits:f.bottom<=420.5}});
 await p.screenshot({path:OUT+'/sheet_kb.png'});await p.evaluate(()=>closeSheet());
 // AI panel with keyboard open
 await p.evaluate(()=>A['ai-open']());await p.waitForTimeout(1200);
 R.ai=await p.evaluate(()=>{const f=document.querySelector('.dg-agent-form').getBoundingClientRect(),pn=document.querySelector('.dg-agent-panel').getBoundingClientRect();return {panelTop:Math.round(pn.top),panelBottom:Math.round(pn.bottom),inputBottom:Math.round(f.bottom),fits:f.bottom<=420.5}});
 await p.screenshot({path:OUT+'/ai_kb.png'});
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
