const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'shots');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 await p.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});
 await p.route('**/*',async rt=>{const u=new URL(rt.request().url());if(u.hostname!=='app.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(3000);
 await p.evaluate(()=>{const o=document.getElementById('onb');if(o)o.remove();localStorage.setItem('dg_guide_lang','ar');guideOpen(0)});await p.waitForTimeout(700);
 await p.screenshot({path:path.join(OUT,'guide.png')});await b.close()})();
