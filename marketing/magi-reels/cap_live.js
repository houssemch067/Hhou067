// Captures of the LIVE app for the « Nouveautés » reel. Side-effect calls (trial, lead, usage, feedback, payment) are blocked.
const {chromium,devices}=require('playwright');const fs=require('fs');
const OUT=__dirname+'/shots';fs.mkdirSync(OUT,{recursive:true});
const LIVE='https://dentagest-dz.dentagestdz.workers.dev';
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},240000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_up','2099-01-01')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname==='/api/agent/quota')return rt.fulfill({status:200,body:'{"used":0,"quota":5,"extra":0,"remaining":5,"resetsOn":""}',contentType:'application/json'});
  if(/^\/api\/(lead|usage|feedback|agent)/.test(u.pathname)||/paiement/.test(u.hostname))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  return rt.continue()});
 await p.goto(LIVE+'/?src=demo');await p.waitForTimeout(4000);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',tel:'0555 12 34 56',ville:'Alger',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();A['demo-load']()});
 await p.waitForTimeout(4000);
 await p.evaluate(()=>{const P=S.patients;const a=P[0].id,c=P[2]?P[2].id:P[1].id;window.__a=a;window.__c=c;
  Store.save('labo',{id:'l0',patientId:c,type:'Bridge',dents:'24-26',labo:'Labo Hydra',labTel:'0770 11 22 33',statut:'envoye',date:addDays(today(),-12),envoyeLe:addDays(today(),-11),retour:addDays(today(),-2),prix:9000});
  Store.save('labo',{id:'l1',patientId:a,type:'Couronne zircone',dents:'36',labo:'Labo Hydra',labTel:'0770 11 22 33',statut:'essayage',date:addDays(today(),-6),retour:addDays(today(),2),prix:6000});
  Store.save('labo',{id:'l2',patientId:P[1].id,type:'Prothèse amovible partielle',labo:'Labo Benali',statut:'envoye',date:today(),envoyeLe:today(),retour:addDays(today(),4),prix:12000});
  Store.save('rdv',{id:'rw',patientId:c,date:addDays(today(),1),heure:'10:00',motif:'Pose bridge',statut:'confirme',duree:30});
  [[45000,'Couronne zircone'],[38000,'Traitement endodontique + couronne'],[30000,'Prothèse amovible partielle'],[18000,'Détartrage + 2 composites']].forEach(([m,a],i)=>Store.save('paiements',{id:'pm'+i,patientId:P[i%P.length].id,acte:a,date:today(),montant:m,verse:m,versements:[{date:today(),montant:m}],num:90+i}));Store.save('depenses',{id:'d1',cat:'Loyer',montant:40000,date:today().slice(0,8)+'01',note:'Local cabinet'});Store.save('depenses',{id:'d2',cat:'Fournitures & consommables',montant:8500,date:today(),note:'Composite, gants'});});
 const W=ms=>p.waitForTimeout(ms),BX={},vw=390,vh=664;
 const box=async(n,sel)=>{const r=await p.locator(sel).first().boundingBox();BX[n]=r?[+((r.x+r.width/2)/vw).toFixed(3),+((r.y+r.height/2)/vh).toFixed(3)]:null};
 const shot=async n=>{await W(700);await p.screenshot({path:OUT+'/'+n+'.png'});console.log('shot',n)};
 const reset=async h=>{await p.evaluate(h=>{try{closeSheet()}catch(e){};ui.patient=null;location.hash='#'+h;render();window.scrollTo(0,0);const m=document.querySelector('main');if(m)m.scrollTop=0},h);await W(600)};
 // 1 home with the labo alert
 await reset('accueil');await p.evaluate(()=>{const e=document.querySelector('.lb-home');if(e)e.scrollIntoView({block:'center'})});await box('home','.lb-home');await shot('01_home');
 // 2 labo list
 await reset('labo');await box('list','[data-id="l0"] .pill');await shot('02_labo');
 // 3 late job → relancer
 await p.tap('[data-a="lb-edit"][data-id="l0"]');await W(600);await box('late','.lb-acts a.btn');await shot('03_late');
 // 4 crown received → patient + RDV de pose
 await reset('labo');await p.tap('[data-a="lb-edit"][data-id="l1"]');await W(500);await box('next','[data-a="lb-next"]');await shot('04_next');
 await p.tap('[data-a="lb-next"]');await W(1500);await box('recu','.lb-acts a.btn');await shot('05_recu');
 // 5 agenda warning
 await reset('agenda');await p.evaluate(()=>{ui.day=addDays(today(),1);render()});await W(500);await box('warn','.lb-warn');await shot('06_agenda');
 // 6 radio
 await reset('patients');await p.evaluate(()=>{ui.patient=window.__a;render()});await W(500);await p.locator('.card h2 [data-a="rd-new"]').tap();await W(600);
 await p.setInputFiles('#rd_file','/home/user/Hhou067/dentagest-dz/public/demo/sourire-1.jpg');await W(1500);await p.selectOption('#f_rd_type','Photo intrabuccale');await p.fill('#f_rd_dent','11-21');await box('rdsave','[data-a="rd-save"]');await shot('07_radio');
 await p.tap('[data-a="rd-save"]');await W(900);await p.evaluate(()=>document.querySelector('.rdg').scrollIntoView({block:'center'}));await box('gal','.rdg button');await shot('08_gallery');
 // 7 caisse: expenses + profit
 await reset('caisse');await p.evaluate(()=>{const e=[...document.querySelectorAll('.card h2')].find(h=>/Dépenses/.test(h.textContent));if(e)e.scrollIntoView({block:'start'})});await W(300);await box('profit','.card .kpi.alert, .card .kpis .kpi:nth-child(3)');await shot('09_caisse');
 // 8 AI in the trial
 await reset('accueil');await p.evaluate(()=>{try{localStorage.removeItem('dg_ai_tr')}catch(e){};A['ai-open']()});await W(1500);await shot('10_ai');
 fs.writeFileSync(OUT+'/boxes.json',JSON.stringify(BX,null,1));console.log(JSON.stringify(BX));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
