const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=__dirname;fs.mkdirSync(path.join(root,'giveaway'),{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.route('**/*',rt=>{const u=new URL(rt.request().url());if(u.hostname!=='ad.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://ad.test/gw.html');
 for(const [k,n] of [['cover','1'],['fr','2'],['ar','3'],['rem','rappel']]){await p.evaluate(k=>show(k),k);await p.waitForTimeout(150);await p.screenshot({path:path.join(root,'giveaway',n+'.jpg'),type:'jpeg',quality:90})}
 await b.close()})();
