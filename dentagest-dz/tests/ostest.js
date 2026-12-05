const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const root='/home/user/Hhou067/dentagest-dz',OUT=__dirname+'/os';fs.mkdirSync(OUT,{recursive:true});
(async()=>{setTimeout(()=>{console.log('global timeout');process.exit(1)},200000);
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:900},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('dg_install_skip','1');sessionStorage.setItem('dg_install_skip','1');localStorage.setItem('dg_guide_seen','1');localStorage.setItem('dg_sn_last',String(Date.now()));localStorage.setItem('dg_news','2026-12-05')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.pathname.startsWith('/api/'))return rt.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'});
  if(u.hostname!=='app.test')return rt.abort();let f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))f=path.join(root,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{['onb','dgi','splash'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});Object.assign(S.config,{praticien:'Dr Amina Benali',cabinet:'Cabinet El Amel',specialite:'Chirurgien-dentiste',mentions:'Esthétique · Implants · Orthodontie',ordre:'16/1234',adresse:'12 rue Didouche Mourad, Alger',tel:'0555 12 34 56',ville:'Alger',onboarded:true,trialStart:new Date().toISOString()});
  const c=lgRender({icon:'dent',shape:'cercle',pal:0,font:'sans',lay:'cote',name:'El Amel',sub:'Cabinet dentaire'});S.config.logo=c.toDataURL('image/png');S.config.logoR=c.width/c.height;Store.saveConfig();licRefresh();A['demo-load']()});
 await p.waitForTimeout(3500);
 await p.evaluate(()=>osOpen());await p.waitForTimeout(1500);
 await p.evaluate(()=>document.getElementById('os_styles').scrollIntoView({block:'start'}));await p.waitForTimeout(300);
 const el=await p.$('#os_styles');await el.screenshot({path:OUT+'/styles.png'});
 // PDF of two new designs
 for(const st of ['luxe','monogramme','carte']){
  const b64=await p.evaluate(st=>{OS.style=st;OS.col=st==='luxe'?'#B4861C':'#1F3A6E';A['os-save']();const o=S.ordos[0];ui.fmt='a5';const ab=ordoPDFfree(o);let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));osOpen();return btoa(s)},st);
  fs.writeFileSync(OUT+'/'+st+'.pdf',Buffer.from(b64,'base64'));}
 const n=await p.evaluate(()=>Object.keys(OS_STYLES).length);
 console.log('styles',n,'ERRORS',JSON.stringify(errs));await b.close();process.exit(0)})();
