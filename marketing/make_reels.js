// Renders every Reel in reels.json: video frames (reel.html) + music from the app's generator → reels/<date>-<id>.mp4
// node make_reels.js preview   → contact sheet of key frames for all reels
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
const root=__dirname,app=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'reels');fs.mkdirSync(OUT,{recursive:true});
const reels=JSON.parse(fs.readFileSync(path.join(root,'reels.json'),'utf8'));
const route=dir=>rt=>{const u=new URL(rt.request().url());if(!/\.test$/.test(u.hostname))return rt.abort();const f=path.join(dir,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
 rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'})};
(async()=>{const mode=process.argv[2]||'video',only=process.argv[3];const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('PAGEERR',e.message));await p.route('**/*',route(root));await p.goto('http://ad.test/reel.html');
 if(mode==='preview'){const T=[0.7,3.0,5.5,8.0,10.0];const sheets=[];
  for(const r of reels){const url=await p.evaluate(async([r,T])=>{await RR.load(r);const s=document.createElement('canvas'),w=180,h=320;s.width=w*T.length;s.height=h;const g=s.getContext('2d');T.forEach((t,i)=>{RR.frame(t);g.drawImage(document.getElementById('c'),i*w,0,w,h)});return s.toDataURL('image/jpeg',0.8)},[r,T]);
   fs.writeFileSync(path.join(OUT,'prev-'+r.id+'.jpg'),Buffer.from(url.split(',')[1],'base64'))}
  await b.close();return}
 /* music page: the app's own generator */
 const m=await b.newPage();await m.route('**/*',route(app));await m.goto('http://app.test/index.html');await m.waitForTimeout(1200);
 for(const r of reels){if(only&&r.id!==only)continue;const base=path.join(OUT,r.date+'-'+r.id);
  const wav=await m.evaluate(async(mood)=>{const buf=await rlMusic(mood,11.2,{drop:2.1,hits:[2.1,4.4,6.6,9]});const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
   const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
   for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},r.mood);
  fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
  const dur=await p.evaluate(r=>RR.load(r),r),fps=30,N=Math.round(dur*fps);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-i',base+'.wav','-filter_complex','[1:a]atrim=0:'+dur+',afade=t=out:st='+(dur-0.6)+':d=0.6,volume=0.9[a]','-map','0:v','-map','[a]','-c:v','libx264','-preset','slow','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4']);
  ff.stderr.on('data',d=>process.stderr.write(d));
  for(let i=0;i<N;i+=15){const urls=await p.evaluate(([i,n])=>{const o=[];for(let k=i;k<Math.min(n,i+15);k++){RR.frame(k/30);o.push(document.getElementById('c').toDataURL('image/jpeg',0.93))}return o},[i,N]);
   for(const u of urls){if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(z=>ff.stdin.once('drain',z))}}
  ff.stdin.end();await new Promise(z=>ff.on('close',z));fs.unlinkSync(base+'.wav');console.log('done',r.date,r.id,(fs.statSync(base+'.mp4').size/1048576).toFixed(1)+' MB')}
 await b.close()})();
