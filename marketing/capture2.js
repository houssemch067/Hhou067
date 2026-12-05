// Extra app screens for the daily Reels (demo data, owner view).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'shots');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.hostname!=='app.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(1500);
 const clean=()=>p.evaluate(()=>{['onb','dgi'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});if(!document.getElementById('hidetoast')){const s=document.createElement('style');s.id='hidetoast';s.textContent='#toast,.toast{visibility:hidden!important}';document.head.appendChild(s)}});
 const shot=async(n,full)=>{await p.waitForTimeout(800);await clean();await p.screenshot({path:path.join(OUT,n+'.png'),fullPage:!!full})};
 await p.evaluate(()=>{Object.assign(S.config,{praticien:'Dr Houssem Ch',cabinet:'Cabinet Ch',tel:'0555 12 34 56',ville:'Alger',specialite:'Chirurgien-dentiste'})});await clean();
 await p.evaluate(()=>A['demo-load']&&A['demo-load']());await p.waitForTimeout(800);
 // tomorrow's appointments for the reminders sheet
 await p.evaluate(()=>{const t=addDays(today(),1);S.patients.slice(0,4).forEach((x,i)=>Store.save('rdv',{id:'rm'+i,patientId:x.id,date:t,heure:['09:00','10:30','14:00','16:30'][i],motif:['Contrôle','Détartrage','Composite','Extraction'][i],statut:'confirme',duree:30}))});
 await p.evaluate(()=>{location.hash='agenda';render();setTimeout(()=>rappels(addDays(today(),1)),300)});await shot('rappels');
 await p.evaluate(()=>{closeSheet();location.hash='ordonnances';render();setTimeout(()=>{ordoEdit(null);const tp=TEMPLATES[3];D.patientId=S.patients[0].id;D.lignes=clone(tp.lignes);D.conseils=tp.conseils;drawEditor()},300)});await shot('ordonnance');
 await p.evaluate(()=>{closeSheet();location.hash='caisse';render()});await shot('caisse');
 await p.evaluate(()=>{location.hash='stats';render()});await shot('stats');
 await p.evaluate(()=>{location.hash='attente';render()});await shot('attente');
 await p.evaluate(()=>{location.hash='patients';ui.patient=S.patients[1].id;render()});await shot('patient');
 await p.evaluate(()=>{location.hash='caisse';render();setTimeout(()=>{const d=S.devis[0];if(d)devisOpen(d.id);else devisOpen(null,S.patients[0].id)},300)});await shot('devis');
 await p.evaluate(()=>{closeSheet();location.hash='sourire';render()});await p.waitForTimeout(1500);await shot('sourire');
 await p.evaluate(()=>{location.hash='parametres';render()});await shot('params');
 console.log('errors:',errs.length?errs.join(' | '):'none');await b.close();
})();
