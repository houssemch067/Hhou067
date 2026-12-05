// Renders every carousel in carousels2.json → carousels/<date>-<id>/<n>.jpg (1080×1350) + a contact sheet per carousel
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=__dirname,OUT=path.join(root,'carousels2');fs.mkdirSync(OUT,{recursive:true});
const list=JSON.parse(fs.readFileSync(path.join(root,'carousels2.json'),'utf8'));const only=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
 p.on('pageerror',e=>console.log('PAGEERR',e.message));
 await p.route('**/*',rt=>{const u=new URL(rt.request().url());if(u.hostname!=='ad.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));
  if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.woff2':'font/woff2','.png':'image/png'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://ad.test/carousel2.html');
 for(const c of list){if(only&&c.id!==only)continue;const dir=path.join(OUT,c.date+'-'+c.id);fs.mkdirSync(dir,{recursive:true});
  const n=c.slides.length;for(let i=0;i<n;i++){await p.evaluate(([c,i])=>render(c,i),[c,i]);await p.waitForTimeout(120);
   await p.screenshot({path:path.join(dir,(i+1)+'.jpg'),type:'jpeg',quality:90})}
  console.log('done',c.date,c.id)}
 await b.close()})();
