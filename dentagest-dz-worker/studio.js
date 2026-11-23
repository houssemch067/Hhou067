/* ---------- Studio « viral » : accroche, sous-titres, boucle, zones Instagram, carrousel, légende, partage, 3 versions, clips vidéo ---------- */
const RL_AR=s=>/[؀-ۿ]/.test(s||'');
const RL_FONT='Outfit,"Noto Sans Arabic","Noto Naskh Arabic",Tahoma,Arial,sans-serif';
const RL_HOOKS={
 fr:['Elle cachait son sourire depuis des années…','Attendez la fin 😳','Devinez le traitement 👇','Le résultat va vous surprendre','POV : vous retrouvez votre sourire','Note ce sourire de 1 à 10 👇','Avant / après : regardez bien 👀','Ce sourire a changé sa vie ✨'],
 ar:['كانت تخفي ابتسامتها منذ سنوات…','انتظر النهاية 😳','خمّن العلاج 👇','النتيجة ستفاجئك','قيّم هذه الابتسامة من 1 إلى 10 👇','قبل وبعد: ركّز جيدًا 👀'],
 dz:['شوف الفرق 😳','استنى حتى اللخر 👀','قداش تعطيها من 10؟ 👇','كانت تحشم تضحك… شوفو دوك 😍','Chouf el far9 😳','Stenna hatta l\'lekher 👀']};
/* découpe un texte en lignes qui tiennent dans maxW */
function rlWrap(ctx,txt,maxW){const words=String(txt).split(/\s+/),lines=[];let cur='';for(const w of words){const tst=cur?cur+' '+w:w;if(ctx.measureText(tst).width>maxW&&cur){lines.push(cur);cur=w}else cur=tst}if(cur)lines.push(cur);return lines.slice(0,4)}
/* texte « façon Instagram » : lignes sur pastilles arrondies */
function rlPill(ctx,txt,cx,cy,size,al,sc,o){if(al<=0||!txt)return;o=o||{};ctx.save();ctx.globalAlpha=rlC(al);ctx.font='800 '+size+'px '+RL_FONT;ctx.direction=RL_AR(txt)?'rtl':'ltr';ctx.textAlign='center';ctx.textBaseline='middle';
 const lines=rlWrap(ctx,txt,o.maxW||900),lh=size*1.34,h0=lines.length*lh;ctx.translate(cx,cy);ctx.scale(sc||1,sc||1);
 lines.forEach((ln,i)=>{const y=-h0/2+lh*(i+0.5),w=ctx.measureText(ln).width+size*0.9;ctx.fillStyle=o.bg||'rgba(255,255,255,.97)';ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=24;rlRR(ctx,-w/2,y-lh/2+4,w,lh-8,Math.min(26,lh/2-4));ctx.fill();ctx.shadowBlur=0;ctx.fillStyle=o.ink||'#0A0A0A';ctx.fillText(ln,0,y+2)});ctx.restore()}
function rlSubsTimes(tp){const D=RL.loop?Math.max(1,tp.dur-0.6):tp.dur,a=(RL.hook?2.4:0.8),b=Math.max(a+1,D-0.7);return [a,b]}
/* calques ajoutés par-dessus le modèle (en temps vidéo) */
function rlOverlays(ctx,tp,t){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.filter='none';
 const D=RL.loop?Math.max(1,tp.dur-0.6):tp.dur;
 if(RL.hook&&t<2.3){const k=rlO(t/0.28),out=rlC((2.3-t)/0.3);rlPill(ctx,RL.hook,540,620,64,k*out,0.82+0.18*k+0.02*Math.sin(t*8))}
 const subs=(RL.subs||[]).map(s=>String(s||'').trim()).filter(Boolean);
 if(subs.length&&t<D){const [a,b]=rlSubsTimes(tp),w=(b-a)/subs.length;if(t>=a&&t<b){const i=Math.min(subs.length-1,Math.floor((t-a)/w)),lt=t-a-i*w,k=rlO(lt/0.22)*rlC((w-lt)/0.2);rlPill(ctx,subs[i],540,1200,46,k,0.9+0.1*k,{bg:'rgba(10,10,10,.78)',ink:'#fff'})}}
 ctx.restore()}
/* rendu avec boucle parfaite (sans carte de fin, la fin se fond dans le début) */
function rlRender2(tp,ctx,t,o){
 if(RL.loop){const L=Math.max(1,tp.dur-0.6),s=Math.min(tp.dur-0.001,t+0.6),cf=0.5;tp.frame(ctx,RL.R,s,o);
  if(t>L-cf){const a=rlS((t-(L-cf))/cf),b=sgBuf('loopb',1080,1920),bx=b.getContext('2d');bx.setTransform(1,0,0,1,0,0);bx.globalAlpha=1;bx.globalCompositeOperation='source-over';bx.filter='none';tp.frame(bx,RL.R,0.6-cf*(1-a),o);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=a;ctx.globalCompositeOperation='source-over';ctx.filter='none';ctx.drawImage(b,0,0);ctx.restore()}}
 else if(t<tp.dur)tp.frame(ctx,RL.R,t,o);else (tp.sg?sgEndCard:rlEndCard)(ctx,RL.R,t-tp.dur,o);
 rlOverlays(ctx,tp,t);rlFinish(ctx,t)}

/* ---------- éditeur : accroche, sous-titres, publication ---------- */
function rlViralHTML(){const lg=RL.hookLang||'fr',subs=RL.subs||['','',''];
 return '<details class="adv" open><summary>Accroche & sous-titres <small style="font-weight:400;color:var(--muted)">(ce qui fait rester sur la vidéo)</small></summary><div class="form">'+
  '<p style="margin:0;color:var(--muted);font-size:13px">L’accroche s’affiche en grand pendant les 2 premières secondes : c’est là que tout se joue.</p>'+
  '<div class="chips">'+[['fr','Français'],['ar','العربية'],['dz','Darja']].map(([k,n])=>'<button data-a="rl-hlang" data-k="'+k+'" class="'+(lg===k?'on':'')+'">'+n+'</button>').join('')+'</div>'+
  '<div class="chips">'+RL_HOOKS[lg].map((h,i)=>'<button data-a="rl-hook" data-i="'+i+'" class="'+(RL.hook===h?'on':'')+'" dir="auto">'+esc(h)+'</button>').join('')+(RL.hook?'<button data-a="rl-hook" data-i="-1">✕ Sans accroche</button>':'')+'</div>'+
  '<label class="f">Accroche personnalisée<input type="text" id="rl_hook" dir="auto" maxlength="70" placeholder="Ex. : Elle n’osait plus sourire…" value="'+esc(RL.hook||'')+'"></label>'+
  '<p class="lbl" style="margin:4px 0 -4px">Sous-titres <small style="font-weight:400;color:var(--muted)">(beaucoup regardent sans le son)</small></p>'+
  [0,1,2].map(i=>'<input type="text" id="rl_sub'+i+'" dir="auto" maxlength="60" placeholder="'+['Ex. : 6 facettes en céramique','Ex. : 2 séances','Ex. : Résultat naturel ✨'][i]+'" value="'+esc(subs[i]||'')+'">').join('')+
  '</div></details>'+
  '<details class="adv"><summary>Publication Instagram</summary><div class="form">'+
  '<label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="rl_loop"'+(RL.loop?' checked':'')+'> Boucle parfaite (la fin rejoint le début : plus de vues en boucle)</label>'+
  '<label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="rl_sz"'+(RL.sz?' checked':'')+'> Afficher les zones masquées par Instagram</label>'+
  '<p style="margin:0;color:var(--muted);font-size:13px">🎵 Astuce portée : choisissez « Sans musique », puis dans Instagram touchez ♫ et prenez un son marqué ↗ (tendance).</p>'+
  '<button class="btn sm" data-a="rl-3v">🎬 Créer 3 versions à tester</button></div></details>'+
  '<details class="adv"'+(RL.clips&&(RL.clips.proc||RL.clips.react)?' open':'')+'><summary>Clips vidéo <small style="font-weight:400;color:var(--muted)">(soin, réaction du patient)</small></summary><div class="form">'+
  '<p style="margin:0;color:var(--muted);font-size:13px">Les vidéos de réaction sont les plus partagées. Ajoutez un clip du soin (accéléré ×2) et/ou la réaction du patient, puis choisissez le modèle « Réaction ».</p>'+
  '<div class="slots">'+[['proc','Clip du soin'],['react','Réaction']].map(([k,n])=>{const c=RL.clips&&RL.clips[k];return '<label class="slot'+(c?' has':'')+'"'+(c&&c.th?' style="background-image:url('+c.th+')"':'')+'><input type="file" id="rl_clip_'+k+'" accept="video/*"><em>'+n.toUpperCase()+'</em><span class="plus">'+ic('plus')+'</span><span>'+(c?Math.round(c.dur)+' s':n)+'</span></label>'}).join('')+'</div>'+
  (RL.clips&&(RL.clips.proc||RL.clips.react)?'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="rl-open" data-k="mo-clips">Utiliser le modèle Réaction</button><button class="btn sm" data-a="rl-clip-clear">Retirer les clips</button></div><label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="rl_clipsnd"'+(RL.clipSound!==false?' checked':'')+'> Garder le son de la réaction</label>':'')+
  '</div></details>'}
/* aperçu immédiat d'un moment précis (accroche, sous-titres) */
function rlPeek(t){const c=$('#rl_cv');if(!c||!RL.R||RL.busy)return;const tp=rlTpl();rlSafeFrame(tp,c.getContext('2d'),t)}
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;
 if(t.id==='rl_hook'){RL.hook=t.value.trim();rlPeek(0.9);return}
 if(/^rl_sub[0-2]$/.test(t.id)){RL.subs=RL.subs||['','',''];RL.subs[+t.id.slice(6)]=t.value;const tp=rlTpl(),[a,b]=rlSubsTimes(tp),n=RL.subs.filter(s=>String(s||'').trim()).length||1;rlPeek(a+(b-a)/n*(Math.min(+t.id.slice(6),n-1)+0.5));return}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;
 if(t.id==='rl_loop'){RL.loop=t.checked;if(RL.loop)RL.endCard=false;const d=$('#rl_tdur');if(d)d.textContent=Math.round(rlTotal(rlTpl()))+' s';RL.blob=null;rlCheck();return}
 if(t.id==='rl_sz'){RL.sz=t.checked;const z=$('#rl_szo');if(z)z.classList.toggle('on',RL.sz);return}
 if(t.id==='rl_clipsnd'){RL.clipSound=t.checked;RL.mixKey='';return}
 if((t.id==='rl_clip_proc'||t.id==='rl_clip_react')&&t.files&&t.files[0]){const f=t.files[0];t.value='';rlClipLoad(t.id.slice(8),f)}});

/* ---------- clips vidéo ---------- */
async function rlClipLoad(k,f){if(f.type&&!/^video\//.test(f.type)){toast('Choisissez une vidéo (MP4, MOV…)');return}
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.crossOrigin='anonymous';const url=URL.createObjectURL(f);v.src=url;
 try{await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=rej;setTimeout(rej,15000)})}catch(e){toast('Vidéo illisible sur cet appareil. Essayez un MP4.');return}
 const dur=isFinite(v.duration)?v.duration:5;try{v.currentTime=Math.min(0.5,dur/2);await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)})}catch(e){}
 const c=document.createElement('canvas'),k2=320/Math.max(1,Math.min(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*k2);c.height=Math.round(v.videoHeight*k2);c.getContext('2d').drawImage(v,0,0,c.width,c.height);
 let audio=null;try{const ab=await f.arrayBuffer(),ac=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,48000,48000);audio=await ac.decodeAudioData(ab)}catch(e){audio=null}
 RL.clips=RL.clips||{};const old=RL.clips[k];if(old&&old.url)URL.revokeObjectURL(old.url);RL.clips[k]={v,url,dur,th:c.toDataURL('image/jpeg',0.8),audio};RL.mixKey='';RL.blob=null;
 if(RL.tpl!=='mo-clips'){RL.tpl='mo-clips';toast('Clip ajouté : modèle « Réaction » sélectionné')}else toast('Clip ajouté');render()}
const RL_CLIP={proc:{max:8,speed:2,start:0},react:{max:5,speed:1,start:0}};
function rlClipSegs(){const c=RL.clips||{},p=c.proc?Math.min(c.proc.dur,RL_CLIP.proc.max)/RL_CLIP.proc.speed:0,r=c.react?Math.min(c.react.dur,RL_CLIP.react.max):0;return {p,ph:4.4,r,dur:p+4.4+r}}
/* position voulue de la vidéo à l'instant t du modèle (null = hors du segment) */
function rlClipWant(k,t){const s=rlClipSegs(),c=RL.clips&&RL.clips[k];if(!c)return null;if(k==='proc'){if(t<0||t>=s.p)return null;return RL_CLIP.proc.start+t*RL_CLIP.proc.speed}
 const a=s.p+s.ph;if(t<a||t>=a+s.r)return null;return RL_CLIP.react.start+(t-a)}
/* aperçu en temps réel : on laisse la vidéo jouer et on la recale si elle dérive */
function rlClipSync(t){if(RL.exporting||!RL.clips)return;const sd=rlClipSegs().dur;for(const k of ['proc','react']){const c=RL.clips[k];if(!c)continue;const w=t>=sd-0.08?null:rlClipWant(k,t);
 if(w==null||!RL.busy){if(!c.v.paused)c.v.pause();if(w!=null&&Math.abs(c.v.currentTime-w)>0.2)c.v.currentTime=w;continue}
 c.v.playbackRate=RL_CLIP[k].speed;if(Math.abs(c.v.currentTime-w)>0.35)c.v.currentTime=w;if(c.v.paused)c.v.play().catch(()=>{})}}
/* export : position exacte image par image */
async function rlClipSeek(t){if(!RL.clips)return;for(const k of ['proc','react']){const c=RL.clips[k];if(!c)continue;const w=rlClipWant(k,t);if(w==null)continue;if(!c.v.paused)c.v.pause();if(Math.abs(c.v.currentTime-w)<0.004)continue;
 await new Promise(res=>{const done=()=>{c.v.removeEventListener('seeked',done);res()};c.v.addEventListener('seeked',done);c.v.currentTime=w;setTimeout(done,600)})}}
/* son de la réaction mélangé à la musique (baissée pendant la réaction) */
async function rlClipMix(tp,buf){if(tp.id!=='mo-clips'||RL.clipSound===false||!RL.clips||!RL.clips.react||!RL.clips.react.audio)return buf;
 const tot=rlTotal(tp),key=(buf?buf.length:0)+'|'+tot+'|'+RL.clips.react.dur;if(RL.mixKey===key&&RL.mixBuf)return RL.mixBuf;
 const N=Math.ceil(tot*48000),out=new AudioBuffer({length:N,numberOfChannels:2,sampleRate:48000}),s=rlClipSegs(),a0=Math.round((s.p+s.ph)*48000),a1=Math.round((s.p+s.ph+s.r)*48000),ra=RL.clips.react.audio;
 for(let ch=0;ch<2;ch++){const o=out.getChannelData(ch),m=buf?buf.getChannelData(Math.min(ch,buf.numberOfChannels-1)):null,r=ra.getChannelData(Math.min(ch,ra.numberOfChannels-1)),st=Math.round(RL_CLIP.react.start*48000);
  for(let i=0;i<N;i++){const duck=i>=a0-9600&&i<a1+9600?0.25:1;let v=m&&i<m.length?m[i]*duck:0;if(i>=a0&&i<a1){const j=st+i-a0;if(j<r.length)v+=r[j]*Math.min(1,(i-a0)/2400,(a1-i)/2400)}o[i]=Math.max(-1,Math.min(1,v))}}
 RL.mixKey=key;RL.mixBuf=out;return out}
function rlClipCover(ctx,v,z,al){if(!v||!v.videoWidth)return false;const s=Math.max(1080/v.videoWidth,1920/v.videoHeight)*(z||1),w=v.videoWidth*s,h=v.videoHeight*s;ctx.save();if(al!=null)ctx.globalAlpha=rlC(al);ctx.drawImage(v,(1080-w)/2,(1920-h)/2,w,h);ctx.restore();return true}

/* ---------- modèles « engagement » et clips ---------- */
const MO_TPL3=[
 /* inclus : « Note ce sourire » (pousse aux commentaires) */
 {id:'mo-note',nom:'Note ce sourire',dur:10,check:3,mo:1,eng:1,cues:{drop:4.6,hits:[0.5,4.6]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,aft=t>=4.6,v=moZ(R,moView(R,'arch'),1.02+0.05*rlS(t/10));
  moDraw(ctx,aft?A:B,R,v);moFlash(ctx,0.9*Math.sin(Math.PI*seg(4.4,4.9)));
  const g=ctx.createLinearGradient(0,180,0,700);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,180,1080,520);
  rlPill(ctx,aft?'Et maintenant ? 😍':'Note ce sourire de 1 à 10 👇',540,300,58,aft?seg(4.8,5.2):seg(0.3,0.7)*(1-seg(4.2,4.5)),1);
  /* barre de notes 1–10 */
  const ba=(RL.hook?seg(2.3,2.7):seg(0.6,1))*(1-seg(9.3,9.7));if(ba>0){const x0=150,x1=880,y=560,val=aft?rlL(3.2,10,rlO(seg(5,6.6))):3+0.6*Math.sin(t*2.2);ctx.save();ctx.globalAlpha=ba;
   for(let i=1;i<=10;i++){const x=rlL(x0,x1,(i-1)/9),on=val>=i-0.5;ctx.fillStyle=on?(aft?'#5dffa6':'#ffd54f'):'rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(x,y,on?26:20,0,7);ctx.fill();ctx.fillStyle=on?'#0A0A0A':'#fff';ctx.font='800 26px Outfit,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i),x,y+1)}
   const cx=rlL(x0,x1,(Math.min(10,val)-1)/9);ctx.font='900 96px '+RL_FONT;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=20;ctx.fillText(aft&&val>9.7?'10/10 🔥':aft?Math.round(val)+'/10':'?/10',540,y+120);ctx.restore()}
  if(aft&&t>6.6){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],320,t,24);moShine(ctx,R,v,seg(6.6,8),1)}
  rlPill(ctx,'Votre note en commentaire 👇',540,1240,40,seg(7,7.5),1,{bg:'rgba(10,10,10,.78)',ink:'#fff'});
  rlChrome(ctx,{...o,titre:''},t,10);rlFade(ctx,t,10)}},
 /* inclus : « POV » façon caméra du téléphone puis moment du miroir */
 {id:'mo-pov',nom:'POV miroir',dur:10,check:6.2,mo:1,eng:1,portrait:1,cues:{drop:4.2,hits:[0.5,4.2]},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,aft=t>=4.2,W=moView(R,'face'),v=moZ(R,W,1+0.05*rlS(t/10),Math.sin(t*1.7)*3/W.sc,Math.cos(t*1.3)*3/W.sc);
  moDraw(ctx,aft?A:B,R,v,1,aft?null:'saturate(.85)');moFlash(ctx,0.95*Math.sin(Math.PI*seg(3.9,4.5)));
  /* interface caméra */
  const ua=1-seg(3.7,4);if(ua>0){ctx.save();ctx.globalAlpha=ua;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5;const c=60;[[90,380],[990,380],[990,1480],[90,1480]].forEach(([x,y],i)=>{const sx=i===1||i===2?-1:1,sy=i>=2?-1:1;ctx.beginPath();ctx.moveTo(x,y+sy*c);ctx.lineTo(x,y);ctx.lineTo(x+sx*c,y);ctx.stroke()});
   ctx.fillStyle='#ff3b30';ctx.beginPath();ctx.arc(112,250,13,0,7);if(Math.floor(t*2)%2===0)ctx.fill();ctx.fillStyle='#fff';ctx.font='700 34px Outfit,Arial';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('REC 00:0'+Math.floor(t),140,252);ctx.restore()}
  rlPill(ctx,'POV : tu découvres ton nouveau sourire',540,520,56,seg(0.4,0.8)*(1-seg(3.6,3.9)),1);
  if(aft){rlPill(ctx,'🥹✨',540,520,80,seg(4.6,5)*(1-seg(8,8.4)),1,{bg:'rgba(0,0,0,0)'});ctx.save();for(let i=0;i<14;i++){const ph=(t-4.2)*0.35+rgRnd(i),y=1700-((ph%1)*1500),x=120+rgRnd(i+3)*840+Math.sin(t*2+i)*30;ctx.globalAlpha=Math.sin(Math.PI*(ph%1))*0.9;ctx.font='64px '+RL_FONT;ctx.textAlign='center';ctx.fillText(['❤️','✨','😍'][i%3],x,y)}ctx.restore();
   const m=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,m[0],m[1],280,t,25);moShine(ctx,R,v,seg(5,6.4),1)}
  rlChrome(ctx,{...o,titre:''},t,10);rlFade(ctx,t,10)}},
 /* Premium : « Avant ou après ? » (quiz, l'après est à gauche pour surprendre) */
 {id:'mo-quiz',nom:'Avant ou après ?',dur:10,check:2.4,mo:1,eng:1,premium:1,cues:{drop:4.5,hits:[1.5,2.5,3.5,4.5]},frame(ctx,R,t,o){
  rlBase(ctx,'#0b0b0d');const seg=(a,b)=>rlC((t-a)/(b-a)),B=R.hb||R.before,A=R.ha||R.after,tw=moTW(R),rev=seg(4.5,5),full=rlS(seg(7,8)),sc=520/(tw*1.15);
  const L={x:20,y:420,w:510,h:960,r:30},Rr={x:550,y:420,w:510,h:960,r:30};
  if(full<1){ctx.save();ctx.globalAlpha=1-full;moBox(ctx,A,R,L,R.tcx,R.tcy,sc);moBox(ctx,B,R,Rr,R.tcx,R.tcy,sc);
   [[L,'A',1],[Rr,'B',0]].forEach(([b,l,isA])=>{const ok=rev>0;ctx.save();ctx.globalAlpha=1-full;if(ok){ctx.strokeStyle=isA?'#5dffa6':'#ff6b6b';ctx.lineWidth=10*rev;rlRR(ctx,b.x,b.y,b.w,b.h,b.r);ctx.stroke()}
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x+b.w/2,b.y+b.h-90,58,0,7);ctx.fill();ctx.fillStyle='#0A0A0A';ctx.font='900 64px Outfit,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ok?(isA?'✓':'✕'):l,b.x+b.w/2,b.y+b.h-86);ctx.restore();
    if(ok)rlLabel(ctx,isA?'APRÈS':'AVANT',b.x+b.w/2,b.y+70,rev,isA)});ctx.restore()}
  if(full>0){const v=moZ(R,moView(R,'arch'),1+0.04*seg(7,10));moDraw(ctx,A,R,v,full);if(t>8){const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,26);moShine(ctx,R,v,seg(8,9.4),1)}}
  rlPill(ctx,rev>0?'C’était le A ! Vous aviez trouvé ? 👇':'Lequel est l’APRÈS ? 🤔',540,280,56,(rev>0?seg(4.6,5):seg(0.3,0.7)*(1-seg(4.3,4.5)))*(1-seg(6.8,7.1)),1);
  if(t>1.5&&t<4.5){const n=3-Math.floor(t-1.5),p=(t-1.5)%1;ctx.save();ctx.globalAlpha=1-p*p;ctx.font='900 '+Math.round(180*(1+0.3*p))+'px Outfit,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=30;ctx.fillText(String(n),540,1500);ctx.restore()}
  rlChrome(ctx,{...o,titre:''},t,10);rlFade(ctx,t,10)}},
 /* Premium : clips vidéo — soin accéléré, avant → après, réaction du patient */
 {id:'mo-clips',nom:'Réaction',get dur(){return Math.max(6,rlClipSegs().dur)},check:3,mo:1,premium:1,clips:1,get cues(){const s=rlClipSegs();return {drop:s.p+1.6,hits:[0.3,s.p,s.p+1.6,s.p+4.4]}},frame(ctx,R,t,o){
  rlBase(ctx,'#000');const seg=(a,b)=>rlC((t-a)/(b-a)),s=rlClipSegs(),D=this.dur,B=R.hb||R.before,A=R.ha||R.after,C=RL.clips||{};rlClipSync(t);
  const p0=s.p,p1=s.p+s.ph;
  if(t<p0){rlClipCover(ctx,C.proc&&C.proc.v,1.04+0.04*seg(0,p0));rlPill(ctx,'LE SOIN · ×2',540,300,44,seg(0.2,0.5)*(1-seg(p0-0.3,p0)),1,{bg:'rgba(10,10,10,.75)',ink:'#fff'});moFlash(ctx,0.8*Math.sin(Math.PI*seg(p0-0.15,p0+0.15)))}
  else if(t<p1){const lt=t-p0,v=moZ(R,moView(R,'arch'),1.02+0.06*rlS(lt/4.4)),aft=lt>=1.6;moDraw(ctx,aft?A:B,R,v);moFlash(ctx,0.9*Math.sin(Math.PI*seg(p0+1.4,p0+1.9)));
   rlTag(ctx,aft?'APRÈS':'AVANT',540,250,aft?seg(p0+1.8,p0+2.2):seg(p0+0.1,p0+0.4),'center',52);if(aft){moShine(ctx,R,v,seg(p0+2,p0+3.4),1);const c=moScr(R,v,R.tcx,R.tcy);rlSparkles(ctx,c[0],c[1],300,t,27)}
   if(C.react)moFlash(ctx,0.7*Math.sin(Math.PI*seg(p1-0.2,p1+0.1)))}
  else if(C.react){rlClipCover(ctx,C.react.v,1.02+0.04*seg(p1,D));rlPill(ctx,'Sa réaction 🥹',540,300,52,seg(p1+0.2,p1+0.6),1);
   ctx.save();for(let i=0;i<10;i++){const ph=(t-p1)*0.4+rgRnd(i+40),y=1600-((ph%1)*1200),x=140+rgRnd(i+44)*800;ctx.globalAlpha=Math.sin(Math.PI*(ph%1))*0.85;ctx.font='60px '+RL_FONT;ctx.textAlign='center';ctx.fillText(['❤️','😍','✨'][i%3],x,y)}ctx.restore()}
  if(!C.proc&&!C.react&&t<1.2){/* vignette sans clip : indication */rlPill(ctx,'🎬 Ajoutez vos clips',540,960,50,1,1,{bg:'rgba(10,10,10,.8)',ink:'#fff'})}
  rlChrome(ctx,{...o,titre:t>p0?o.titre:''},t,D);rlFade(ctx,t,D)}}
];
RL_TPL.splice(SG_TPL.length,0,...MO_TPL3);

/* ---------- après l'export : partage, carrousel, légende ---------- */
function rlOutExtra(){try{localStorage.setItem('dg_vid','1')}catch(e){}return '<div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="btn sm" data-a="rl-share">📤 Partager (Instagram…)</button><button class="btn sm" data-a="rl-caption">✍️ Légende + hashtags</button><button class="btn sm" data-a="rl-carousel">🖼️ Carrousel 4:5</button></div>'+
 ((RL.music||'energie')==='aucune'?'<p style="margin:8px 0 0;text-align:center;color:var(--muted);font-size:13px">🎵 Vidéo sans musique : dans Instagram, touchez ♫ et choisissez un son marqué ↗ (tendance).</p>':'<p style="margin:8px 0 0;text-align:center;color:var(--muted);font-size:13px">Astuce : un son tendance d’Instagram donne souvent plus de portée. Choisissez « Sans musique » puis ajoutez-le dans Instagram.</p>')}
async function rlShareFiles(files,text){try{if(text&&navigator.clipboard)await navigator.clipboard.writeText(text)}catch(e){}
 if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files});if(text)toast('Légende copiée : collez-la dans Instagram');return true}catch(e){if(e&&e.name==='AbortError')return true}}
 return false}
async function rlShare(){if(!RL.blob)return toast('Créez d’abord la vidéo');const f=new File([RL.blob],'avant-apres-'+today()+'.'+RL.ext,{type:RL.blob.type||'video/mp4'});
 if(!await rlShareFiles([f],rlCaptionText())){saveFile(f.name,()=>RL.blob);toast('Partage direct indisponible ici : vidéo téléchargée, publiez-la depuis Instagram')}}
/* légende */
function rlCaptionText(lang){lang=lang||RL.capLang||'fr';const c=S.config,t=String(RL.titre||'').trim(),low=t.toLowerCase(),city=String(c.ville||'').trim(),cityTag=city?city.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,''):'';
 const tags=['#avantapres','#sourire','#dentiste','#smilemakeover','#dentisterieesthetique'];
 if(/facette|veneer/.test(low))tags.push('#facettesdentaires','#veneers');if(/blanch|white/.test(low))tags.push('#blanchimentdentaire','#teethwhitening');if(/ortho|align|bague/.test(low))tags.push('#orthodontie','#aligneurs');if(/implant/.test(low))tags.push('#implantdentaire');if(/couronne|zircon|cérami|cerami/.test(low))tags.push('#couronne','#zircone');
 tags.push('#dentistedz','#algerie');if(cityTag)tags.push('#dentiste'+cityTag,'#'+cityTag);
 const sim=RL.R&&(RL.R.sim||RL.aiSim),ig=c.insta?'@'+String(c.insta).replace(/^@/,''):'',tel=c.tel||'';
 const L=lang==='ar'?[RL.hook&&RL_AR(RL.hook)?RL.hook:'ابتسامة جديدة ✨',t?('العلاج: '+t):'','📍 '+(c.cabinet||c.praticien||'')+(city?' – '+city:''),tel?('📞 للحجز: '+tel):'',sim?'⚠️ صورة توضيحية (محاكاة)، النتيجة تختلف من شخص لآخر.':'','✅ نُشرت بموافقة المريض.']
  :[RL.hook&&!RL_AR(RL.hook)?RL.hook:'Un nouveau sourire ✨',t?('Traitement : '+t):'','📍 '+(c.cabinet||c.praticien||'')+(city?' – '+city:''),tel?('📞 Rendez-vous : '+tel):'',ig?('📲 '+ig):'',sim?'⚠️ Résultat simulé : chaque cas est différent.':'','✅ Publié avec l’accord du patient.','💬 Votre note de 1 à 10 en commentaire 👇'];
 return L.filter(Boolean).join('\n')+'\n\n'+[...new Set(tags)].slice(0,15).join(' ')}
function rlCaptionSheet(){const lg=RL.capLang||'fr';sheet('Légende Instagram','<div class="chips" style="margin-bottom:8px">'+[['fr','Français'],['ar','العربية']].map(([k,n])=>'<button data-a="rl-caplang" data-k="'+k+'" class="'+(lg===k?'on':'')+'">'+n+'</button>').join('')+'</div><textarea id="rl_cap" dir="auto" rows="12" style="width:100%;font:inherit;padding:10px;border-radius:12px">'+esc(rlCaptionText(lg))+'</textarea><p style="margin:6px 0 0;color:var(--muted);font-size:12.5px">Modifiez librement. Publiez seulement avec l’accord écrit du patient, sans promettre de résultat.</p>','<button class="btn primary" data-a="rl-capcopy" style="width:100%">Copier la légende</button>')}
/* carrousel 4:5 : accroche, avant, après, comparaison, contact */
async function rlCarousel(){const R=RL.R;if(!R)return toast('Ajoutez d’abord vos photos');toast('Création du carrousel…');
 const B=R.hb||R.before,A=R.ha||R.after,face=R.mode==='portrait'||R.face,fc=moFaceC(R),tw=moTW(R),sim=R.sim||RL.aiSim,c=S.config,mk=()=>{const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;return [cv,cv.getContext('2d')]};
 const fit=(x,img,box)=>face?moBox(x,img,R,box,fc[0],fc[1],box.w/(fc[2]*1.5)):moBox(x,img,R,box,R.tcx,R.tcy,box.w/(tw*1.25));
 const lab=(x,t2,y,dark)=>{x.save();x.font='800 40px Outfit,Arial';x.letterSpacing='8px';const w=x.measureText(t2).width+70;x.fillStyle=dark?'#fff':'rgba(10,10,10,.7)';rlRR(x,540-w/2,y-38,w,76,38);x.fill();x.fillStyle=dark?'#0A0A0A':'#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(t2,544,y+2);x.restore()};
 const simTag=x=>{if(sim){x.save();x.font='600 26px Outfit,Arial';x.fillStyle='#fff';x.textAlign='center';x.shadowColor='#000';x.shadowBlur=8;x.fillText('Résultat simulé',540,1310);x.restore()}};
 const out=[];
 {const [cv,x]=mk();const E=rlExtras(R);x.drawImage(E.bdA,0,-285,1080,1920);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,0,1080,1350);fit(x,A,{x:190,y:330,w:700,h:700,r:350,circle:1});x.save();x.strokeStyle='#fff';x.lineWidth=10;x.beginPath();x.arc(540,680,352,0,7);x.stroke();x.restore();
  rlPill(x,RL.hook||String(RL.titre||'').trim()||'Avant / Après ✨',540,180,60,1,1);rlPill(x,'Glissez →',540,1160,44,1,1,{bg:'rgba(10,10,10,.75)',ink:'#fff'});out.push(cv)}
 {const [cv,x]=mk();fit(x,B,{x:0,y:0,w:1080,h:1350});lab(x,'AVANT',110);out.push(cv)}
 {const [cv,x]=mk();fit(x,A,{x:0,y:0,w:1080,h:1350});lab(x,'APRÈS',110,1);simTag(x);out.push(cv)}
 {const [cv,x]=mk();x.fillStyle='#0b0b0d';x.fillRect(0,0,1080,1350);fit(x,B,{x:0,y:0,w:1080,h:671});fit(x,A,{x:0,y:679,w:1080,h:671});x.fillStyle='#fff';x.fillRect(0,671,1080,8);lab(x,'AVANT',80);lab(x,'APRÈS',1270,1);out.push(cv)}
 {const [cv,x]=mk();const g=x.createLinearGradient(0,0,0,1350);g.addColorStop(0,'#101014');g.addColorStop(1,'#26262c');x.fillStyle=g;x.fillRect(0,0,1080,1350);let y=380;const L=c.logo?await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=c.logo}):null;
  if(L){const h=170,w=Math.min(640,h*L.naturalWidth/L.naturalHeight);x.fillStyle='#fff';rlRR(x,540-w/2-34,y-h/2-28,w+68,h+56,28);x.fill();x.drawImage(L,540-w/2,y-h/2,w,h);y+=230}else y=470;
  x.textAlign='center';x.fillStyle='#fff';x.font='800 66px Outfit,Arial';x.fillText(c.praticien||c.cabinet||'',540,y,980);x.font='500 40px Outfit,Arial';x.fillStyle='rgba(255,255,255,.75)';if(c.cabinet&&c.cabinet!==c.praticien)x.fillText(c.cabinet,540,y+64,980);
  x.font='600 44px Outfit,Arial';x.fillStyle='#fff';let yy=y+180;if(c.tel){x.fillText('📞 '+c.tel,540,yy);yy+=76}if(c.insta){x.fillText('@'+String(c.insta).replace(/^@/,''),540,yy);yy+=76}if(c.ville){x.fillText('📍 '+c.ville,540,yy);yy+=76}
  rlPill(x,'Prenez rendez-vous',540,Math.min(1230,yy+60),48,1,1);out.push(cv)}
 const blobs=await Promise.all(out.map(cv=>new Promise(r=>cv.toBlob(r,'image/jpeg',0.92))));RL.caro=blobs;
 sheet('Carrousel Instagram (4:5)','<p style="margin:0 0 10px;color:var(--muted)">5 images à publier ensemble (Instagram › + › Publication › sélection multiple). Les carrousels sont beaucoup enregistrés.</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+out.map((cv,i)=>'<img src="'+cv.toDataURL('image/jpeg',0.6)+'" alt="Image '+(i+1)+'" style="width:100%;border-radius:10px">').join('')+'</div>',
  '<div style="display:flex;gap:8px;width:100%"><button class="btn" data-a="rl-caro-dl" style="flex:1">Télécharger</button><button class="btn primary" data-a="rl-caro-share" style="flex:1">📤 Partager</button></div>')}
async function rlCaroShare(){const b=RL.caro;if(!b)return;const files=b.map((x,i)=>new File([x],'carrousel-'+(i+1)+'.jpg',{type:'image/jpeg'}));if(!await rlShareFiles(files,rlCaptionText()))rlCaroDl()}
async function rlCaroDl(){const b=RL.caro;if(!b)return;for(let i=0;i<b.length;i++){await saveFile('carrousel-'+today()+'-'+(i+1)+'.jpg',()=>b[i]);await new Promise(r=>setTimeout(r,450))}}
/* 3 versions : même cas, 3 modèles et 3 accroches différents, pour voir ce qui marche le mieux */
async function rlThreeVersions(){if(!RL.R||RL.busy)return toast('Ajoutez d’abord vos photos');if(!window.VideoEncoder){toast('Ce navigateur ne sait pas créer plusieurs vidéos d’un coup : utilisez Chrome récent.');return}
 const cur=rlTpl(),R=RL.R,fit=x=>x.clips?-9:x.sg?2:((R.mode==='portrait')===!!x.portrait?1:0)+(x.mo?0.5:0);
 const ok=x=>!x.premium||isPremium(),pool=RL_TPL.filter(x=>x.id!==cur.id&&ok(x)&&!x.clips).sort((a,b)=>fit(b)-fit(a)||(rgRnd(a.id.length*7+a.nom.length)-rgRnd(b.id.length*7+b.nom.length)));
 const tps=[cur,pool[0],pool[3]||pool[1]].filter(Boolean),lg=RL.hookLang||'fr',hk=RL_HOOKS[lg],hooks=[RL.hook||hk[0],hk[1],hk[2]];
 const save={tpl:RL.tpl,hook:RL.hook,blob:RL.blob,url:RL.url};const res=[];
 try{for(let i=0;i<tps.length;i++){RL.tpl=tps[i].id;RL.hook=hooks[i];RL.blob=null;toast('Version '+(i+1)+' / '+tps.length+'…');await rlExport();if(RL.blob)res.push({blob:RL.blob,nom:tps[i].nom,hook:hooks[i],url:URL.createObjectURL(RL.blob)})}}
 finally{RL.tpl=save.tpl;RL.hook=save.hook}
 RL.vers=res;const o=$('#rl_out');if(o&&res.length)o.innerHTML='<p style="margin:0;font-weight:700;text-align:center">3 versions à publier à quelques jours d’écart : gardez le style qui fait le plus de vues.</p><div style="display:grid;grid-template-columns:repeat('+res.length+',1fr);gap:8px">'+res.map((r,i)=>'<div style="display:grid;gap:6px"><video src="'+r.url+'" controls playsinline loop style="width:100%;border-radius:10px;background:#000"></video><small style="text-align:center"><b>'+esc(r.nom)+'</b><br>'+esc(r.hook)+'</small><button class="btn sm" data-a="rl-v-dl" data-i="'+i+'">Télécharger</button><button class="btn sm" data-a="rl-v-share" data-i="'+i+'">📤 Partager</button></div>').join('')+'</div>'}
/* zones masquées par Instagram (aperçu seulement, jamais dans la vidéo) */
const RL_SZ_CSS='<style>#rl_szo{position:absolute;inset:0;pointer-events:none;display:none;z-index:2}#rl_szo.on{display:block}#rl_szo i{position:absolute;background:repeating-linear-gradient(135deg,rgba(255,60,60,.32) 0 8px,rgba(255,60,60,.16) 8px 16px);border:1px dashed rgba(255,120,120,.9)}#rl_szo b{position:absolute;left:0;right:0;text-align:center;font:700 10px/1.2 Outfit,Arial;color:#fff;text-shadow:0 1px 2px #000}</style>';
const rlSzHTML=()=>RL_SZ_CSS+'<div id="rl_szo" class="'+(RL.sz?'on':'')+'"><i style="left:0;right:0;top:0;height:9%"></i><b style="top:3%">En-tête Instagram</b><i style="left:0;right:0;bottom:0;height:21%"></i><b style="bottom:9%">Légende, nom du compte, son</b><i style="right:0;width:12%;top:45%;height:34%"></i></div>';
