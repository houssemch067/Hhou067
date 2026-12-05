const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/feat';fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last','0')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',tel:'0555 12 34 56',ville:'Alger',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();
  Store.save('patients',{id:'p1',nom:'BENALI',prenom:'Yasmine',tel:'0550123456',cree:today()});Store.save('patients',{id:'p2',nom:'HADDAD',prenom:'Karim',tel:'0661223344',cree:today()});
  Store.save('labo',{id:'l0',patientId:'p2',type:'Bridge',dents:'24-26',labo:'Labo Hydra',labTel:'0770 11 22 33',statut:'envoye',date:addDays(today(),-12),envoyeLe:addDays(today(),-11),retour:addDays(today(),-2),prix:9000});
  Store.save('labo',{id:'l1',patientId:'p1',type:'Couronne zircone',dents:'36',labo:'Labo Hydra',labTel:'0770 11 22 33',statut:'essayage',date:addDays(today(),-6),retour:addDays(today(),2),prix:6000});
  Store.save('rdv',{id:'r1',patientId:'p2',date:addDays(today(),1),heure:'10:00',motif:'Pose bridge',statut:'confirme',duree:30})});
 const W=ms=>p.waitForTimeout(ms),R={};
 // (1) Snina message
 R.snina=await p.evaluate(()=>{const m=SN_MSG.find(x=>x.id==='labo');return m&&m.when()?m.fr():null});
 await p.evaluate(()=>{const m=SN_MSG.find(x=>x.id==='labo');m.go()});await W(1500);await p.screenshot({path:OUT+'/lab_late.png'});
 R.relance=await p.evaluate(()=>{const a=[...document.querySelectorAll('#modal a.btn')].find(x=>/Relancer/.test(x.textContent));return a?decodeURIComponent(a.href):null});
 await p.evaluate(()=>closeSheet());
 // (4) agenda warning
 await p.evaluate(()=>{location.hash='#agenda';ui.day=addDays(today(),1);render()});await W(600);R.warn=await p.evaluate(()=>[...document.querySelectorAll('.lb-warn')].map(x=>x.closest('.item').textContent));await p.screenshot({path:OUT+'/lab_agenda.png'});
 // (3) crown received → patient WhatsApp + RDV de pose
 await p.evaluate(()=>{location.hash='#labo';ui.lbf='cours';render()});await W(500);await p.tap('[data-a="lb-edit"][data-id="l1"]');await W(500);await p.tap('[data-a="lb-next"]');await W(1400);
 R.recu=await p.evaluate(()=>({statut:S.labo.find(x=>x.id==='l1').statut,patient:(()=>{const a=[...document.querySelectorAll('#modal a.btn')].find(x=>/Prévenir/.test(x.textContent));return a?decodeURIComponent(a.href):null})(),rdvBtn:!!document.querySelector('[data-a="lb-rdv"]')}));
 await p.screenshot({path:OUT+'/lab_recu.png'});
 await p.tap('[data-a="lb-rdv"]');await W(700);R.rdvForm=await p.evaluate(()=>({title:$('#modal .sheet-h h2').textContent,motif:$('#f_motif')&&$('#f_motif').value,patient:$('#f_patientId')&&$('#f_patientId').value}));
 await p.tap('[data-a="submit"]');await W(500);
 // (2b) auto-fill of the lab phone on a new job
 await p.evaluate(()=>lbForm({patientId:'p1'}));await W(500);await p.fill('#f_labo','Labo Hydra');await W(200);R.autofill=await p.inputValue('#f_labTel');
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
