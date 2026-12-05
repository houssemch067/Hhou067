// Generates the background music with the app's own (royalty-free) generator, as a WAV file.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','dentagest-dz');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 await p.route('**/*',rt=>{const u=new URL(rt.request().url());if(u.hostname!=='app.test')return rt.abort();const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});rt.fulfill({status:200,body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/octet-stream'})});
 await p.goto('http://app.test/index.html');await p.waitForTimeout(1000);
 const b64=await p.evaluate(async()=>{const P1=6.1,T=41.2;const hits=[0,2.6,7.4,12.2,16.4,20.6,25.6,30,32].map(a=>P1+a);
  const buf=await rlMusic('energie',T,{drop:P1,hits});
  const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
  const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
  for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}
  const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)});
 fs.writeFileSync(path.join(__dirname,'music.wav'),Buffer.from(b64,'base64'));console.log('music.wav written');await b.close()})();
