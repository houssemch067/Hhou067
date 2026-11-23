const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const root=__dirname;
const reels=JSON.parse(fs.readFileSync(path.join(root,'reels.json'),'utf8'));const ids=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('PAGEERR',e.message));
 await p.route('**/*',rt=>{const u=new URL(rt.request().url());if(u.hostname!=='ad.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return rt.fulfill({status:404,body:''});rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})});
 await p.goto('http://ad.test/reel.html');fs.mkdirSync(path.join(root,'reels'),{recursive:true});
 for(const id of ids){const r=reels.find(z=>z.id===id);const T=[0,0.7,2.0,4.5,8.0];
  const url=await p.evaluate(async([r,T])=>{await RR.load(r);const s=document.createElement('canvas'),w=270,h=480;s.width=w*T.length;s.height=h;const g=s.getContext('2d');T.forEach((t,i)=>{RR.frame(t);g.drawImage(document.getElementById('c'),i*w,0,w,h)});return s.toDataURL('image/jpeg',0.85)},[r,T]);
  fs.writeFileSync(path.join(root,'reels','v2-'+id+'.jpg'),Buffer.from(url.split(',')[1],'base64'))}
 await b.close()})();
