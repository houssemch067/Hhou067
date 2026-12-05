const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/sales';fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const leads=[];
 const mk=async(init)=>{const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.addInitScript(init);
  await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
   if(u.pathname==='/api/lead'){leads.push(JSON.parse(rt.request().postData()));return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'})}
   if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
   rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://app.test/index.html?src=ad');await p.waitForTimeout(2500);return p};
 // A) new sign-up
 const a=await mk(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1')}catch(e){}});
 await a.evaluate(()=>{const o=document.getElementById('dgi');if(o)o.remove()});await a.waitForTimeout(3000);
 await a.fill('#ob_praticien','Karim Test');await a.fill('#ob_cabinet','Cabinet Test');await a.fill('#ob_tel','0661 22 33 44');await a.fill('#ob_ville','Oran');
 const wa=await a.inputValue('#ob_wa');await a.evaluate(()=>document.getElementById('ob_wa').scrollIntoView({block:'center'}));await a.screenshot({path:OUT+'/signup.png'});
 await a.click('[data-a="onb-go"]');await a.waitForTimeout(1500);
 console.log('A prefilled WA =',JSON.stringify(wa),'| leads so far',JSON.stringify(leads),'| errors',JSON.stringify(a.errs));
 // B) trial expired 10 days ago
 const old=new Date(Date.now()-10*864e5).toISOString();
 const c=await mk(new Function("try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_t0','"+old+"');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}"));
 await c.evaluate(old=>{['onb','dgi'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Salim',cabinet:'Cabinet B',tel:'0550 11 22 33',ville:'Sétif',onboarded:true,trialStart:old});Store.saveConfig()},old);
 await c.evaluate(()=>licRefresh());await c.waitForTimeout(500);
 const st1=await c.evaluate(()=>LIC.status);
 await c.evaluate(()=>payOpen());await c.waitForTimeout(800);await c.screenshot({path:OUT+'/expired.png'});
 const hasExt=await c.evaluate(()=>!!document.querySelector('.pay-ext')),hasAsk=await c.evaluate(()=>!!document.querySelector('.pay-ask'));
 await c.click('[data-a="trial-ext"]');await c.waitForTimeout(1200);
 const st2=await c.evaluate(()=>({status:LIC.status,until:LIC.until,days:LIC.daysLeft}));
 await c.evaluate(()=>payOpen());await c.waitForTimeout(600);const extAgain=await c.evaluate(()=>!!document.querySelector('.pay-ext'));
 console.log('B before',st1,'| ext box',hasExt,'| WA button',hasAsk,'| after',JSON.stringify(st2),'| offer shown again',extAgain,'| leads',JSON.stringify(leads.slice(1)),'| errors',JSON.stringify(c.errs));
 await b.close();process.exit(0)})();
