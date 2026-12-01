// Vidéo de cas en 3 gestes (style Cinéma) + Studio IA. node tests/vstest.js → captures dans tests/out/vs/
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),OUT=path.join(__dirname,'out','vs');fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},240000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()))}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());
  if(u.pathname==='/api/vid/credits')return rt.fulfill({status:200,body:'{"credits":3}',contentType:'application/json'});
  if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina Benali',cabinet:'Golden Smile',ville:'Alger',adresse:'12 rue Didouche Mourad',tel:'0555 12 34 56',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh()});
 const R={},W=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{location.hash='#reel'});await W(3000);
 await p.evaluate(()=>document.querySelector('.vs-home').scrollIntoView({block:'center'}));await W(800);await p.screenshot({path:OUT+'/1_studio.png'});
 await p.tap('.vs-home [data-a="vs-open"]');await W(800);await p.screenshot({path:OUT+'/2_treatment.png'});
 await p.tap('[data-a="vs-trt"][data-k="prothese"]');await W(3000);await p.screenshot({path:OUT+'/3_simple.png'});
 R.simple=await p.evaluate(()=>({tpl:CV.tpl,demo:cvIsDemo(),n:cvP().length,busy:CV.busy,total:Math.round(cvTotal()),styles:document.querySelectorAll('.vs-sty canvas').length}));
 const frames=[['phin',1.2],['phin',2.6],['s0',4.6],['s1',7.6],['s2a',9.6],['s2b',11.4],['count',14],['end',17.5]];
 for(const [n,t] of frames){const png=await p.evaluate(t=>{CV.busy=false;const c=document.createElement('canvas');c.width=1080;c.height=1920;cvDraw(c.getContext('2d'),t);return c.toDataURL('image/jpeg',0.8)},t);fs.writeFileSync(OUT+'/f_'+n+'.jpg',Buffer.from(png.split(',')[1],'base64'))}
 for(const trt of ['odf','implant','blanch']){const png=await p.evaluate(trt=>{CV.busy=false;CV.trt=trt;const L=cvScenes(),s=L.find(x=>x.k==='cine'),n=cvP().length,c=document.createElement('canvas');c.width=1080;c.height=1920;cvDraw(c.getContext('2d'),s.t0+s.per*(n>2?1.5:0.6));return c.toDataURL('image/jpeg',0.8)},trt);fs.writeFileSync(OUT+'/t_'+trt+'.jpg',Buffer.from(png.split(',')[1],'base64'))}
 await p.evaluate(()=>{CV.trt='prothese';vsDraw()});await W(500);
 R.demoDl=await p.evaluate(()=>!!document.querySelector('[data-a="vs-dl"]'));
 await p.setInputFiles('#cv_files',['bf-1','bf-2','bf-3'].map(n=>path.join(root,'public/demo/cas/'+n+'.jpg')));await W(2500);
 R.own=await p.evaluate(()=>({demo:cvIsDemo(),n:CV.ph.length,dl:!!document.querySelector('[data-a="vs-dl"]')}));
 await p.screenshot({path:OUT+'/4_own.png'});
 await p.tap('[data-a="vs-sty"][data-k="tl-ortho"]');await W(1200);R.sty=await p.evaluate(()=>CV.tpl);
 await p.evaluate(()=>{CV.busy=false;CV.tpl='cine';CV.mood='aucune';window.saveFile=(n)=>{window.__saved=n}});
 const t0=Date.now();await p.evaluate(()=>cvRun(true));R.rec={s:Math.round((Date.now()-t0)/1000),saved:await p.evaluate(()=>window.__saved)};
 await p.evaluate(()=>closeSheet());await p.evaluate(()=>A['ia-hub']());await W(600);await p.screenshot({path:OUT+'/5_hub.png'});
 await p.tap('[data-a="va-open"]');await W(1500);await p.setInputFiles('#va_file',path.join(root,'public/demo/cas/bf-3.jpg'));await W(1500);await p.screenshot({path:OUT+'/6_va.png'});
 R.va=await p.evaluate(()=>({ph:!!VA.ph,credits:VA.credits,go:!document.querySelector('[data-a="va-go"]').disabled}));
 console.log(JSON.stringify(R,null,1));console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
