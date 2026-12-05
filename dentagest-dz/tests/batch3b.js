const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/b3';fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},220000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 let chatN=0;
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05');localStorage.setItem('dg-ai-consent-v1','1')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname==='/api/agent/quota')return rt.fulfill({status:200,body:JSON.stringify({used:12,quota:500,extra:0,remaining:488,resetsOn:'2027-01-01'}),contentType:'application/json'});
  if(u.pathname==='/api/agent/chat'){chatN++;const body=chatN===1?{type:'tool_calls',calls:[{name:'book_appointment',args:{patient_name:'BENALI Yasmine',date:'2026-12-03',time:'10:00',reason:'Contrôle'}}],modelContent:{role:'model',parts:[{functionCall:{name:'book_appointment',args:{}}}]}}:{type:'text',text:'C’est fait : rendez-vous de **BENALI Yasmine** le 3 décembre à 10 h.',modelContent:{role:'model',parts:[{text:'ok'}]}};return rt.fulfill({status:200,body:JSON.stringify(body),contentType:'application/json'})}
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.mjs':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'El Amel',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();A['demo-load']()});
 await p.waitForTimeout(4000);const R={};
 // templates
 R.tpl=await p.evaluate(()=>({n:TEMPLATES.length,bad:TEMPLATES.filter(t=>t.lignes.some(l=>!l.med)).map(t=>t.nom),last:TEMPLATES.slice(-10).map(t=>t.nom)}));
 // themes
 await p.evaluate(()=>{location.hash='#photo';render()});await p.waitForTimeout(800);
 R.themes=await p.evaluate(()=>({n:Object.keys(RG_TH).length,chips:document.querySelectorAll('[data-a="ph-theme"]').length}));
 for(const k of ['sauge','minuit','aurore']){await p.evaluate(k=>{PH.theme=k;render()},k);await p.waitForTimeout(500);const el=await p.$('#ph_cv');if(el)await el.screenshot({path:OUT+'/theme_'+k+'.png'})}
 // AI: premium-like (licence check bypassed) → quota wording, chat with an action, history
 await p.evaluate(()=>{location.hash='#accueil';render()});await p.waitForTimeout(500);
 await p.evaluate(()=>{window.isPremium=()=>true});await p.waitForFunction(()=>!!window.dgAgent,{timeout:15000});
 await p.evaluate(()=>A['ai-open']());await p.waitForTimeout(1500);
 R.sub=await p.evaluate(()=>(document.querySelector('.dg-sub')||{}).textContent);
 await p.fill('.dg-agent-input','RDV pour Yasmine le 3 décembre à 10 h');await p.click('.dg-agent-send');await p.waitForTimeout(3500);
 await p.click('.dg-hist-btn');await p.waitForTimeout(600);await p.screenshot({path:OUT+'/history.png'});
 R.hist=await p.evaluate(()=>[...document.querySelectorAll('.dg-hist-row')].map(r=>r.textContent));
 R.rdv=await p.evaluate(()=>S.rdv.filter(r=>r.date==='2026-12-03'&&r.heure==='10:00').length);
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
