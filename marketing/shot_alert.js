// Ordonnance with the allergy alert (demo data, local) -> shots/landing/ordo-alerte.png
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'shots','landing');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'fr-FR'});
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});const s=document.createElement('style');s.textContent='#toast,.toast{visibility:hidden!important}';document.head.appendChild(s);
  Object.assign(S.config,{praticien:'Dr Yasmine Hadj',cabinet:'Cabinet Dentaire Hadj'});A['demo-load']&&A['demo-load']()});
 await p.waitForTimeout(900);
 const info=await p.evaluate(()=>{const pt=S.patients[0];pt.allergies=['penicilline'];Store.save('patients',pt);location.hash='ordonnances';render();
  ordoEdit(null);const tp=TEMPLATES.find(t=>/abc/i.test(t.nom))||TEMPLATES[0];D.patientId=pt.id;D.lignes=clone(tp.lignes);D.conseils=tp.conseils;drawEditor();
  return {tpl:tp.nom,meds:tp.lignes.map(l=>l.med)}});
 await p.waitForTimeout(900);
 const box=await p.evaluate(()=>{const a=document.querySelector('#ed_alerts');if(!a)return null;a.scrollIntoView({block:'center'});return a.innerText});
 await p.waitForTimeout(500);console.log(info,box);await p.screenshot({path:path.join(OUT,'ordo-alerte.png')});await b.close()})();
