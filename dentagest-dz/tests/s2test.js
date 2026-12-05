// AI Studio v2 (préversion) + « Importer mes patients », serveur simulé. node tests/s2test.js → tests/out/s2/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','s2');fs.mkdirSync(OUT,{recursive:true});
const MP4=path.join(root,'..','marketing','tests-ia','plan-ia-glint-test.mp4');
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},280000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 const sent=[];
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url()),J=(o,s=200)=>rt.fulfill({status:s,body:JSON.stringify(o),contentType:'application/json'});
  if(u.pathname==='/api/vid/credits')return J({credits:300,tier:'pro',tierEnd:'2026-12-31',fhd:true,ortho:true});
  if(u.pathname==='/api/vid/v2/start'){const j=JSON.parse(rt.request().postData());sent.push({tpl:j.tpl,q:j.q,n:j.photos.length,st:j.stages.length,walk:j.walkin,mis:j.mismatched});const segs=j.tpl==='flagship_dsd_cinema_transformation'?3:1;return J({id:'job-'+sent.length+'-abcdefgh',credits:250,segments:segs})}
  if(u.pathname==='/api/vid/status'){const id=JSON.parse(rt.request().postData()).id,n=/job-(\d+)/.exec(id),segs=n&&sent[+n[1]-1]&&sent[+n[1]-1].tpl==='flagship_dsd_cinema_transformation'?3:1;return J({status:'done',segments:segs,durs:Array(segs).fill(2)})}
  if(u.pathname==='/api/vid/file')return rt.fulfill({status:200,body:fs.readFileSync(MP4),contentType:'video/mp4'});
  if(u.pathname==='/api/vid/landmarks'){const j=JSON.parse(rt.request().postData());sent.push({lm:j.kind});return J(j.kind==='face'?{lm:{hairlineY:150,eyebrowGlabellaY:330,subnasaleNoseY:500,mentonChinY:680,leftPupil:{x:400,y:370},rightPupil:{x:600,y:372},facialMidlineX:500,mouthLeftX:400,mouthRightX:600,eyePrivacyBox:{yMin:330,xMin:300,yMax:410,xMax:700}}}:{lm:{dentalMidlineX:500,incisalPlaneY:520,cervicalZenithY:360,teeth:[['13',220,295],['12',295,385],['11',385,500],['21',500,615],['22',615,705],['23',705,780]].map(([f,a,c])=>({fdi:f,xLeft:a,xRight:c,yTop:370,yBottom:520}))}})}
  if(u.pathname==='/api/vid/ocr'){sent.push({ocr:1});return J({patients:[{fullName:'Benali Yasmine',phone:'0550123456',birthDate:'12/03/1994',allergies:'Pénicilline',notes:'',remainingBalanceDzd:2000}]})}
  if(u.pathname.startsWith('/api/'))return J({ok:true});
  if(u.hostname!=='app.test')return rt.fulfill({status:404,body:''});let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',tel:'0555 12 34 56',ville:'Alger',onboarded:true});Store.saveConfig();LIC.status='active';LIC.premium=true;A['demo-load']()});await p.waitForTimeout(3000);
 const R={},W=ms=>p.waitForTimeout(ms),C=sel=>p.evaluate(s=>document.querySelector(s).click(),sel),cas=n=>path.join(root,'public/demo/cas/'+n+'.jpg');
 await p.evaluate(()=>{location.hash='#ia'});await W(1500);await p.screenshot({path:OUT+'/1_studio.png'});
 R.home=await p.evaluate(()=>({tabs:document.querySelectorAll('.s2-tabs button').length,ess:document.querySelectorAll('.s2-card').length,jargon:/360p|720p|keyframe|crf|Nano/i.test(document.querySelector('#view').innerText)}));
 await C('[data-a="s2-all"]');await W(600);R.all=await p.evaluate(()=>document.querySelectorAll('#view .va-tile').length);await C('[data-a="s2-all"]');await W(300);
 /* signature */
 await C('[data-a="vb-open"]');await W(500);await p.fill('#vb_insta','@cabinet_elamel');await C('[data-a="vb-font"][data-k="cinzel"]');await C('[data-a="vb-color"][data-k="#D4AF37"]');await p.screenshot({path:OUT+'/2_signature.png'});await C('[data-a="vb-save"]');await W(400);R.brand=await p.evaluate(()=>S.config.vbrand);
 /* blanchiment : 2 photos + étape facultative + patient + consentement, vidéo assemblée et rangée */
 await C('[data-a="s2-open"][data-k="work_whitening_gel_uv"]');await W(500);await p.setInputFiles('#s2_f0',cas('blanch-0'));await W(800);await p.setInputFiles('#s2_f1',cas('blanch-2'));await W(800);
 R.quality=await p.evaluate(()=>[...document.querySelectorAll('.s2-q')].map(e=>e.innerText));
 await p.evaluate(()=>{const s=document.querySelector('#s2_pat');s.value=S.patients[0].id;s.dispatchEvent(new Event('change',{bubbles:true}));const c=document.querySelector('#s2_consent');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))});
 await p.screenshot({path:OUT+'/3_editor.png'});R.edJargon=await p.evaluate(()=>/360p|720p|1080p|keyframe|Nano/i.test(document.querySelector('.sheet').innerText));
 await C('[data-a="s2-go"][data-q="hd"]');await W(16000);await p.screenshot({path:OUT+'/4_result.png'});
 R.result=await p.evaluate(()=>({video:!!document.querySelector('.s2-res video'),qf:document.querySelectorAll('[data-a="s2-qf"]').length}));
 /* DSD Cinéma : 4 photos, bandeau sur les yeux, repères */
 await p.evaluate(()=>{closeSheet();s2Open('flagship_dsd_cinema_transformation')});await W(500);for(const [i,n] of [[0,'bf-0'],[1,'bf-4'],[2,'bf-1'],[3,'bf-3']]){await p.setInputFiles('#s2_f'+i,cas(n));await W(700)}
 await C('[data-a="s2-eye"][data-k="obsidian_bar"]');await W(1500);await p.screenshot({path:OUT+'/5_dsd.png'});R.dsdCost=await p.evaluate(()=>document.querySelector('[data-a="s2-go"][data-q="hd"]').innerText);
 await C('[data-a="s2-go"][data-q="hd"]');await W(24000);await p.screenshot({path:OUT+'/6_dsd_result.png'});R.dsdDone=await p.evaluate(()=>!!document.querySelector('.s2-res video'));
 /* ODF sur le téléphone (0 crédit) */
 await p.evaluate(()=>{closeSheet();s2Open('odf_multivisit_timelapse_1080p')});await W(400);for(let i=0;i<4;i++){await p.setInputFiles('#s2_f'+i,cas('odf-'+i));await W(600)}await C('[data-a="s2-dur"][data-k="10"]');await W(300);await C('[data-a="s2-go"][data-q="local"]');await W(13500);R.odf=await p.evaluate(()=>!!document.querySelector('.s2-res video'));
 /* cabinet */
 await p.evaluate(()=>{closeSheet();s2Open('clinic_empty_to_ready_assembly')});await W(400);await p.setInputFiles('#s2_f0',cas('bf-0'));await W(700);await p.evaluate(()=>{const c=document.querySelector('[data-a="s2-walk"]');c.click()});await C('[data-a="s2-go"][data-q="draft"]');await W(9000);
 /* Mes Vidéos */
 await p.evaluate(()=>{closeSheet();V2.tab='mes';render()});await W(1500);await p.screenshot({path:OUT+'/7_mes.png'});R.mes=await p.evaluate(()=>({cards:document.querySelectorAll('.s2-vid').length,tab:document.querySelector('[data-a="s2-tab"][data-k="mes"]').innerText}));
 await C('[data-a="s2-filt"][data-k="blanch"]');await W(400);R.filtBlanch=await p.evaluate(()=>document.querySelectorAll('.s2-vid').length);
 /* fiche patient → ses vidéos */
 await p.evaluate(()=>{ui.patient=S.patients[0].id;location.hash='#patients';render()});await W(800);await C('[data-a="s2-patvids"]');await W(1500);R.patVids=await p.evaluate(()=>({route:route(),cards:document.querySelectorAll('.s2-vid').length}));
 /* import */
 await p.evaluate(()=>{V2.patFilt='';ui.patient=null;location.hash='#patients';render()});await W(600);R.impBtn=await p.evaluate(()=>document.querySelector('[data-a="imp-open"]').innerText);await C('[data-a="imp-open"]');await W(500);await p.screenshot({path:OUT+'/8_import.png'});
 R.impCards=await p.evaluate(()=>document.querySelectorAll('.imp-card').length);
 await p.setInputFiles('#imp_photo',cas('bf-0'));await W(1500);R.ocr=await p.evaluate(()=>({sheet:document.querySelector('.sheet h2,.sheet-h')?.innerText||'',nom:(document.querySelector('[name="nom"],#f_nom')||{}).value,tel:(document.querySelector('[name="tel"],#f_tel')||{}).value}));await p.screenshot({path:OUT+'/9_ocr.png'});
 await p.evaluate(()=>closeSheet());const vcf='BEGIN:VCARD\nVERSION:3.0\nN:HADDAD;Lina;;;\nFN:Lina Haddad\nTEL;TYPE=CELL:+213 661 22 33 44\nEND:VCARD\nBEGIN:VCARD\nFN:Karim Mansouri\nTEL:0770112233\nEND:VCARD';fs.writeFileSync(OUT+'/c.vcf',vcf);
 await p.evaluate(()=>impOpen());await W(300);const n0=await p.evaluate(()=>S.patients.length);await p.setInputFiles('#imp_vcf',OUT+'/c.vcf');await W(600);await p.screenshot({path:OUT+'/10_vcf.png'});await C('[data-a="imp2-all"]');await W(600);R.vcf=await p.evaluate(n=>({added:S.patients.length-n,tel:S.patients.find(x=>x.nom==='HADDAD')?.tel}),n0);
 R.sent=sent;console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
