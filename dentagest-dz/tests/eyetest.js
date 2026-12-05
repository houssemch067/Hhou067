// AI Studio v2 (préversion) + « Importer mes patients », serveur simulé. node tests/s2test.js → tests/out/s2/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','s2');fs.mkdirSync(OUT,{recursive:true});
const MP4=path.join(root,'..','marketing','tests-ia','plan-ia-glint-test.mp4');
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},280000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()))}catch(e){}});
 const sent=[];let EYELESS=0;
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url()),J=(o,s=200)=>rt.fulfill({status:s,body:JSON.stringify(o),contentType:'application/json'});
  if(u.pathname==='/api/vid/credits')return J({credits:300,tier:'pro',tierEnd:'2026-12-31',fhd:true,ortho:true});
  if(u.pathname==='/api/vid/v2/start'){const j=JSON.parse(rt.request().postData());sent.push({tpl:j.tpl,q:j.q,n:j.photos.length,st:j.stages.length,walk:j.walkin,mis:j.mismatched});const segs=j.tpl==='flagship_dsd_cinema_transformation'?3:1;return J({id:'job-'+sent.length+'-abcdefgh',credits:250,segments:segs})}
  if(u.pathname==='/api/vid/status'){const id=JSON.parse(rt.request().postData()).id,n=/job-(\d+)/.exec(id),segs=n&&sent[+n[1]-1]&&sent[+n[1]-1].tpl==='flagship_dsd_cinema_transformation'?3:1;return J({status:'done',segments:segs,durs:Array(segs).fill(2)})}
  if(u.pathname==='/api/vid/file')return rt.fulfill({status:200,body:fs.readFileSync(MP4),contentType:'video/mp4'});
  if(u.pathname==='/api/vid/landmarks'){const j=JSON.parse(rt.request().postData());if(j.image.length<EYELESS)return J({lm:{eyesVisible:false}});sent.push({lm:j.kind});return J(j.kind==='face'?{lm:{hairlineY:150,eyebrowGlabellaY:330,subnasaleNoseY:500,mentonChinY:680,leftPupil:{x:400,y:370},rightPupil:{x:600,y:372},facialMidlineX:500,mouthLeftX:400,mouthRightX:600,eyePrivacyBox:{yMin:300,xMin:330,yMax:362,xMax:720}}}:{lm:{dentalMidlineX:500,incisalPlaneY:520,cervicalZenithY:360,teeth:[['13',220,295],['12',295,385],['11',385,500],['21',500,615],['22',615,705],['23',705,780]].map(([f,a,c])=>({fdi:f,xLeft:a,xRight:c,yTop:370,yBottom:520}))}})}
  if(u.pathname==='/api/vid/ocr'){sent.push({ocr:1});return J({patients:[{fullName:'Benali Yasmine',phone:'0550123456',birthDate:'12/03/1994',allergies:'Pénicilline',notes:'',remainingBalanceDzd:2000}]})}
  if(u.pathname.startsWith('/api/'))return J({ok:true});
  if(u.hostname!=='app.test')return rt.fulfill({status:404,body:''});let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',onboarded:true});Store.saveConfig();LIC.status='active';LIC.premium=true});
 await p.evaluate(()=>{location.hash='#ia'});await p.waitForTimeout(800);
 await p.evaluate(()=>s2Open('live_animate_smile_talk'));await p.waitForTimeout(500);
 const R={};
 await p.evaluate(async()=>{await s2TryEx()});await p.waitForTimeout(800);
 R.chips=await p.evaluate(()=>[...document.querySelectorAll('[data-a="s2-eye"]')].map(b=>b.innerText));
 console.log('CHIPS',JSON.stringify(R.chips),await p.evaluate(()=>(document.querySelector('.sheet')||{}).innerText?.slice(0,300)));
 for(const k of ['obsidian_bar','frosted_blur','pixel','shades','named']){await p.$eval('[data-a="s2-eye"][data-k="'+k+'"]',e=>e.click());await p.waitForTimeout(900);const el=await p.$('#s2_eyecv');await el.screenshot({path:OUT+'/eye_'+k+'.png'})}
 R.msg=await p.evaluate(()=>document.querySelector('#s2_eyemsg').textContent);
 await p.evaluate(async()=>{await s2Go('hd')});await p.waitForTimeout(800);
 R.sentMasked=await p.evaluate(()=>V2.ph[0].img!==V2.ph[0].img0);
 // retour à visibles
 await p.evaluate(()=>{V2.res=null;V2.job=null;try{localStorage.removeItem('dg_v2_job')}catch(e){}closeSheet();s2Open('work_whitening_gel_uv')});await p.waitForTimeout(300);
 await p.evaluate(()=>s2Open('live_animate_smile_talk'));await p.evaluate(async()=>{await s2TryEx()});await p.waitForTimeout(500);
 await p.$eval('[data-a="s2-eye"][data-k="obsidian_bar"]',e=>e.click());await p.waitForTimeout(800);await p.$eval('[data-a="s2-eye"][data-k="none"]',e=>e.click());await p.waitForTimeout(800);
 R.restored=await p.evaluate(()=>V2.ph[0].img===V2.ph[0].img0);
 // gros plan des dents : rien n'est masqué
 EYELESS=1e9;await p.evaluate(()=>s2Open('work_whitening_gel_uv'));await p.evaluate(async()=>{await s2TryEx()});await p.waitForTimeout(500);
 await p.$eval('[data-a="s2-eye"][data-k="obsidian_bar"]',e=>e.click());await p.waitForTimeout(1000);R.teeth=await p.evaluate(()=>({msg:document.querySelector('#s2_eyemsg').textContent,same:V2.ph.every(P=>P.img===P.img0)}));
 R.clinicHidden=await p.evaluate(()=>{s2Open('clinic_transformation_glow');return !document.querySelector('[data-a="s2-eye"]')});
 await p.evaluate(()=>{closeSheet();localStorage.removeItem('dg_news');newsShow()});await p.waitForTimeout(600);await p.screenshot({path:OUT+'/news.png'});R.news=await p.evaluate(()=>document.querySelectorAll('.news-i').length);
 await p.evaluate(()=>A['news-go']());await p.waitForTimeout(500);R.newsGo=await p.evaluate(()=>location.hash);
 await p.evaluate(()=>newsShow());R.newsOnce=await p.evaluate(()=>!document.querySelector('.news'));
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(errs.length?1:0)})();
