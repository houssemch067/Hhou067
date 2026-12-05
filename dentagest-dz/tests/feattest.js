const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/feat';fs.mkdirSync(OUT,{recursive:true});
const IMG='/home/user/Hhou067/dentagest-dz/public/demo/sourire-1.jpg';
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},280000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const agentHdr=[];
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname.startsWith('/api/agent/')){agentHdr.push(rt.request().headers()['x-dg-device']||null);return rt.fulfill({status:200,body:'{"used":0,"quota":5,"extra":0,"remaining":5}',contentType:'application/json'})}
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 const boot=async()=>{await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()})})};
 await boot();
 await p.evaluate(()=>{Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'El Amel',ville:'Alger',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();
  Store.save('patients',{id:'p1',nom:'BENALI',prenom:'Yasmine',tel:'0550123456',cree:today()});Store.save('patients',{id:'p2',nom:'HADDAD',prenom:'Karim',tel:'0661223344',cree:today()});
  Store.save('paiements',{id:'pa1',patientId:'p1',acte:'Couronne zircone',date:today(),montant:30000,verse:30000,versements:[],num:1});
  Store.save('labo',{id:'l0',patientId:'p2',type:'Bridge',dents:'24-26',labo:'Labo Dentaire Hydra',statut:'envoye',date:addDays(today(),-12),retour:addDays(today(),-2),prix:9000})});
 const W=ms=>p.waitForTimeout(ms),R={};
 // home alert
 await p.evaluate(()=>{location.hash='#accueil';render()});await W(600);R.homeAlert=await p.evaluate(()=>(document.querySelector('.lb-home')||{}).textContent||null);await p.screenshot({path:OUT+'/home.png'});
 // labo: new job via form
 await p.evaluate(()=>{location.hash='#labo';render()});await W(500);await p.tap('[data-a="lb-new"]');await W(600);
 await p.selectOption('#f_patientId','p1');await p.fill('#f_type','Couronne zircone');await p.fill('#f_dents','36');await p.fill('#f_labo','Labo Dentaire Hydra');await p.fill('#f_prix','6000');
 await p.screenshot({path:OUT+'/labo_form.png'});await p.tap('[data-a="submit"]');await W(600);
 const id=await p.evaluate(()=>S.labo.find(x=>x.patientId==='p1').id);await p.tap('[data-a="lb-edit"][data-id="'+id+'"]');await W(500);await p.tap('[data-a="lb-next"]');await W(500);
 R.labo=await p.evaluate(id=>{const x=S.labo.find(y=>y.id===id);return {statut:x.statut,envoyeLe:x.envoyeLe,n:S.labo.length}},id);await p.screenshot({path:OUT+'/labo.png'});
 // expense
 await p.evaluate(()=>{location.hash='#caisse';render()});await W(500);await p.tap('[data-a="dp-new"]');await W(500);await p.selectOption('#f_cat','Loyer');await p.fill('#f_montant','40000');await p.tap('[data-a="submit"]');await W(600);
 await p.evaluate(()=>document.querySelector('[data-a="dp-new"]').scrollIntoView({block:'start'}));await W(300);await p.screenshot({path:OUT+'/caisse.png'});
 R.caisse=await p.evaluate(()=>[...document.querySelectorAll('.card .kpi')].map(k=>k.textContent).filter(t=>/Dépenses|labo|Bénéfice/.test(t)));
 await p.evaluate(()=>{location.hash='#stats';ui.stp='mois';render()});await W(500);R.stats=await p.evaluate(()=>[...document.querySelectorAll('.kpi')].map(k=>k.textContent).filter(t=>/Dépenses|Bénéfice/.test(t)));
 // radio
 await p.evaluate(()=>{location.hash='#patients';ui.patient='p1';render()});await W(500);
 await p.locator('.card h2 [data-a="rd-new"]').tap();await W(600);await p.setInputFiles('#rd_file',IMG);await W(1500);await p.fill('#f_rd_dent','36');await p.screenshot({path:OUT+'/radio_form.png'});
 await p.tap('[data-a="rd-save"]');await W(800);R.radio=await p.evaluate(()=>{const x=S.radios[0];return x?{type:x.type,dent:x.dent,imgKB:Math.round(x.img.length*0.75/1024),thKB:Math.round(x.th.length*0.75/1024)}:null});
 await p.evaluate(()=>document.querySelector('.rdg').scrollIntoView({block:'center'}));await W(300);await p.screenshot({path:OUT+'/patient.png'});
 await p.tap('.rdg [data-a="rd-open"]');await W(700);await p.screenshot({path:OUT+'/radio_view.png'});await p.evaluate(()=>closeSheet());
 // persistence
 await W(800);await boot();R.afterReload=await p.evaluate(()=>({labo:S.labo.length,depenses:S.depenses.length,radios:S.radios.length}));
 // AI in trial
 await p.evaluate(()=>licRefresh());await W(300);R.ai=await p.evaluate(()=>({status:LIC.status,canUse:dgAgentAdapter.canUse(),hdr:dgAgentAdapter.requestHeaders()}));
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
