const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz';
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},280000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(1500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'El Amel',ville:'Alger',onboarded:true});A['demo-load']()});
 await p.waitForTimeout(5000);
 // 1) every guide step: page + target button
 const guides=await p.evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const out=[];
  for(const g of SN_HELP){const res={id:g.id,steps:[]};
   try{closeSheet()}catch(e){}
   for(const st of g.s){
    if(st.h&&route()!==st.h){try{closeSheet()}catch(e){};location.hash='#'+st.h;await sl(350)}
    else if(!st.run&&document.querySelector('#modal').children.length&&!(st.sel||'').startsWith('#modal')){try{closeSheet()}catch(e){}}
    if(st.pre){try{st.pre()}catch(e){res.steps.push('pre-ERR '+e.message)}await sl(120)}
    if(st.run&&A[st.run]){try{A[st.run]({},null,{})}catch(e){res.steps.push('run-ERR '+e.message)}await sl(380)}
    let el=null;for(let i=0;i<10&&!el;i++){el=st.sel?document.querySelector(st.sel):document.body;if(!el)await sl(150)}
    res.steps.push(el?'ok':'MISSING '+st.sel+' @'+(st.h||route()));
   }
   out.push(res)}
  try{closeSheet()}catch(e){};location.hash='#accueil';return out});
 const bad=guides.filter(g=>g.steps.some(s=>s!=='ok'));
 console.log('GUIDES',guides.length,'steps',guides.reduce((n,g)=>n+g.steps.length,0),'problems',bad.length);bad.forEach(g=>console.log('  ',g.id,JSON.stringify(g.steps)));
 // 2) every one-tap task
 const n=await p.evaluate(()=>SN_DO.length);
 for(let i=0;i<n;i++){
  await p.evaluate(()=>{try{closeSheet()}catch(e){};location.hash='#accueil';render()});await p.waitForTimeout(500);
  await p.tap('#sn',{timeout:8000});await p.waitForTimeout(600);
  const lbl=await p.evaluate(i=>SN_DO[i].fr,i);
  await p.locator('[data-sn="do"][data-k="'+i+'"]').tap({timeout:8000});await p.waitForTimeout(1400);
  const r=await p.evaluate(()=>({route:route(),sheet:(document.querySelector('#modal .sheet-h h2')||{}).textContent||'',dl:!!document.querySelector('.toast')}));
  console.log('DO',i,lbl,'->',r.route,'|',r.sheet);
 }
 console.log('ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
