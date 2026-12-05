const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/lay';fs.mkdirSync(OUT,{recursive:true});
const LAYS=['cercles','story','galerie','split','couverture','ticket','bulles','fleche','etapes','neon'];
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina B.',cabinet:'Cabinet El Amel',onboarded:true,trialStart:new Date().toISOString()});Store.saveConfig();licRefresh();location.hash='#photo';render()});
 await p.waitForTimeout(800);
 await p.evaluate(async()=>{const ld=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u});const a=await ld('demo/sourire-1.jpg'),b2=await ld('demo/sourire-3.jpg');
  PH.before=phPrep(a);PH.fB=phFocus(PH.before);PH.after=phPrep(b2);PH.fA=phFocus(PH.after);PH.adj=PH.adj||{};PH.tool='ba';PH.labels=true;PH.soin='Facettes céramique + blanchiment';render()});
 await p.waitForTimeout(800);
 const out=await p.evaluate(LAYS=>{const res={};for(const fmt of ['916','45','11'])for(const L of LAYS){const [,W,H]=PH_FMT[fmt],c=document.createElement('canvas');c.width=W;c.height=H;try{phBA(c.getContext('2d'),W,H,L,false);res[fmt+'_'+L]=c.toDataURL('image/jpeg',0.7)}catch(e){res[fmt+'_'+L]='ERR '+e.message}}return res},LAYS);
 let bad=[];for(const [k,v] of Object.entries(out)){if(v.startsWith('ERR')){bad.push(k+': '+v);continue}fs.writeFileSync(OUT+'/'+k+'.jpg',Buffer.from(v.split(',')[1],'base64'))}
 const n=await p.evaluate(()=>Object.keys(PH_LAY).length);
 console.log('layouts',n,'rendered',Object.keys(out).length-bad.length,'errors',JSON.stringify(bad),JSON.stringify(errs));await b.close();process.exit(0)})();
