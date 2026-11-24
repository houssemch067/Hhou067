// Week of 25 Nov – 1 Dec: text Reels (viral.html) + Studio transformation Reels rendered by the app itself.
// node make_viral.js [id]   → reels/viral-<date>-<id>.mp4   (music: the app's rlMusic, cut on the beat)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=__dirname,app=path.join(__dirname,'..','dentagest-dz'),OUT=path.join(__dirname,'reels');fs.mkdirSync(OUT,{recursive:true});
const reels=JSON.parse(fs.readFileSync(path.join(root,'viral.json'),'utf8')),only=process.argv[2];
const route=dir=>rt=>{const u=new URL(rt.request().url());if(!/\.test$/.test(u.hostname))return rt.abort();let f=path.join(dir,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!fs.existsSync(f))f=path.join(dir,'public',decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
 rt.fulfill({status:200,body:fs.readFileSync(f),contentType:{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'})};
const WAV=`async([mood,dur,cues])=>{const buf=await rlMusic(mood,dur,cues);const n=buf.length,ch=[buf.getChannelData(0),buf.numberOfChannels>1?buf.getChannelData(1):buf.getChannelData(0)],dv=new DataView(new ArrayBuffer(44+n*4));
 const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,buf.sampleRate,true);dv.setUint32(28,buf.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
 for(let i=0,o=44;i<n;i++)for(let c=0;c<2;c++,o+=2){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*0x8000:v*0x7fff,true)}const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}`;
async function encode(base,dur,grab){const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-i',base+'.wav','-filter_complex','[1:a]atrim=0:'+dur+',afade=t=out:st='+(dur-0.6)+':d=0.6,volume=0.9[a]','-map','0:v','-map','[a]','-c:v','libx264','-pix_fmt','yuv420p','-preset','medium','-crf','20','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',base+'.mp4']);
 ff.stderr.on('data',d=>process.stderr.write(d));const N=Math.round(dur*30);
 for(let i=0;i<N;i+=15){const urls=await grab(i,Math.min(N,i+15));for(const u of urls){if(!ff.stdin.write(Buffer.from(u.split(',')[1],'base64')))await new Promise(z=>ff.stdin.once('drain',z))}}
 ff.stdin.end();await new Promise(z=>ff.on('close',z));fs.unlinkSync(base+'.wav')}
(async()=>{const b=await chromium.launch();
 const m=await b.newPage({viewport:{width:1080,height:1920}});m.on('pageerror',e=>console.log('APPERR',e.message));await m.addInitScript(()=>{try{sessionStorage.setItem('dg_install_skip','1')}catch(e){}});await m.route('**/*',route(app));await m.goto('https://app.test/');await m.waitForTimeout(1500);
 const v=await b.newPage({viewport:{width:1080,height:1920}});v.on('pageerror',e=>console.log('ERR',e.message));await v.route('**/*',route(root));await v.goto('https://ad.test/viral.html');
 for(const r of reels){if(only&&r.id!==only)continue;const base=path.join(OUT,'viral-'+r.date+'-'+r.id);
  if(r.kind==='studio'){
   const info=await m.evaluate(async r=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src='/'+r.img});
    ['onb','dgi','guide'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});
    Object.assign(S.config,{praticien:'DentaGest DZ',cabinet:'DentaGest DZ',insta:'dentagest_dz',tel:'',logo:''});RL.ph=null;RL.before=im;RL.after=null;RL.tf={dx:0,dy:0,s:1};RL.titre='';RL.nom='DentaGest DZ';RL.endCard=false;RL.mark=false;RL.tpl=r.tpl;RL.R=rlBuild();
    const tp=RL_TPL.find(t=>t.id===r.tpl);let cv=document.getElementById('vc');if(!cv){cv=document.createElement('canvas');cv.id='vc';cv.width=1080;cv.height=1920;document.body.appendChild(cv)}
    const END=2.8;
    /* carte de fin pour les dentistes (pas la carte « prenez rendez-vous » destinée aux patients) */
    const endCard=(x,te)=>{const k=Math.min(1,te/0.4);x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#0A0A0A';x.fillRect(0,0,1080,1920);x.globalAlpha=k;x.textAlign='center';x.textBaseline='middle';
     x.font='600 40px Outfit,sans-serif';x.fillStyle='#D8BD86';x.fillText('DENTISTES',540,700);
     x.font='800 84px Outfit,sans-serif';x.fillStyle='#fff';x.fillText('Créez cette vidéo',540,800);x.fillText('pour vos patients',540,900);
     x.font='600 44px Outfit,sans-serif';x.fillStyle='rgba(255,255,255,.75)';x.fillText('avec vos photos avant/après, en 10 secondes',540,1010);
     const w=620;x.fillStyle='#D8BD86';x.beginPath();x.roundRect(540-w/2,1110,w,120,60);x.fill();x.fillStyle='#0A0A0A';x.font='800 46px Outfit,sans-serif';x.fillText('7 jours gratuits · lien en bio',540,1172);
     x.font='700 40px Outfit,sans-serif';x.fillStyle='rgba(255,255,255,.6)';x.fillText('@dentagest_dz',540,1320);x.restore()};
    window.VFRAME=t=>{const x=cv.getContext('2d');if(t>=tp.dur){endCard(x,t-tp.dur);return}rlSafeFrame(tp,x,t);
     /* accroche en haut pendant les 2,6 premières secondes */
     const a=Math.min(1,t/0.25)*Math.max(0,Math.min(1,(2.6-t)/0.3));if(a>0){x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=a;x.font='800 76px Outfit,"Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';const w=Math.min(1000,x.measureText(r.hook).width+90);x.fillStyle='rgba(0,0,0,.72)';x.beginPath();x.roundRect(540-w/2,250,w,130,65);x.fill();x.fillStyle='#fff';x.fillText(r.hook,540,318,960);x.restore()}
     /* signature en bas pendant la vidéo (avant la carte de fin) */
     if(t>1&&t<tp.dur-0.3){x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=0.9;x.font='700 36px Outfit,sans-serif';x.textAlign='center';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=14;x.fillText('Fait en 10 secondes avec DentaGest DZ',540,1690);x.restore()}};
    const T=tp.dur+END,cu=rlCues(tp);return {dur:T,cues:{drop:cu.drop,hits:cu.hits||[]}}},r);
   const wav=await m.evaluate(eval(WAV),[r.mood,info.dur+0.2,info.cues]);fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
   await encode(base,info.dur,(i,j)=>m.evaluate(([i,j])=>{const o=[];for(let k=i;k<j;k++){VFRAME(k/30);o.push(document.getElementById('vc').toDataURL('image/jpeg',0.92))}return o},[i,j]));
  }else{
   const dur=await v.evaluate(r=>RR.load(r),r),hits=await v.evaluate(()=>RR.hits());
   const wav=await m.evaluate(eval(WAV),[r.mood,dur+0.2,{drop:hits[0],hits}]);fs.writeFileSync(base+'.wav',Buffer.from(wav,'base64'));
   await encode(base,dur,(i,j)=>v.evaluate(([i,j])=>{const o=[];for(let k=i;k<j;k++){RR.frame(k/30);o.push(document.getElementById('c').toDataURL('image/jpeg',0.92))}return o},[i,j]));
  }
  console.log('done',r.date,r.id,(fs.statSync(base+'.mp4').size/1048576).toFixed(1)+' MB')}
 await b.close()})();
