/* ---------- Prise de vue guidée : caméra intégrée, cible, conseils en direct, déclenchement automatique ----------
   Photo avant : la bouche doit remplir la cible au centre. Photo après : on vise la même position et la même taille
   de dents que sur la photo avant, avec la photo avant en transparence. */
const CAM={k:null,stream:null,facing:'environment',raf:0,timer:0,good:0,ref:null,auto:true,msg:'',shot:null};
function camStop(){cancelAnimationFrame(CAM.raf);clearInterval(CAM.timer);CAM.timer=0;if(CAM.stream){CAM.stream.getTracks().forEach(tr=>tr.stop());CAM.stream=null}}
function camClose(){camStop();const el=document.getElementById('dgcam');if(el)el.remove();document.body.style.overflow=''}
/* repère des dents (positions normalisées 0–1) sur une image ou une vidéo réduite */
function camDetect(src,sw,sh){const W=320,H=Math.max(120,Math.round(W*sh/sw)),c=sgBuf('camd',W,H),x=c.getContext('2d',{willReadFrequently:true});x.setTransform(1,0,0,1,0,0);x.drawImage(src,0,0,W,H);const d=x.getImageData(0,0,W,H).data;
 let lum=0;for(let p=0;p<d.length;p+=64)lum+=0.3*d[p]+0.59*d[p+1]+0.11*d[p+2];lum/=d.length/64;
 let r=null;for(const sv of [55,45,70]){try{const s=rlSeg(d,W,H,RV.detect(d,W,H,{sens:sv}));if(s.ok){r=s;break}}catch(e){}}
 return {lum,ok:!!r,cx:r?r.cx/W:0.5,cy:r?r.cy/H:0.5,w:r?r.width/W:0,ang:r&&r.angle||0,b:r?{x0:r.b.x0/W,x1:r.b.x1/W,y0:r.b.y0/H,y1:r.b.y1/H}:null}}
function camOpen(k){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('La caméra n’est pas disponible sur ce navigateur : utilisez « Ajouter une photo ».');return}
 camClose();CAM.k=k;CAM.good=0;CAM.shot=null;CAM.ref=null;
 if(k==='after'&&RL.before){const im=RL.before;CAM.ref=camDetect(im,im.naturalWidth,im.naturalHeight);CAM.ref.ar=im.naturalWidth/im.naturalHeight}
 const el=document.createElement('div');el.id='dgcam';el.setAttribute('role','dialog');el.setAttribute('aria-label','Prise de vue guidée');
 el.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;color:#fff;display:flex;flex-direction:column;font-family:Outfit,Arial,sans-serif';
 el.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:max(12px,env(safe-area-inset-top)) 14px 10px"><button data-cam="close" aria-label="Fermer" style="background:rgba(255,255,255,.12);border:0;color:#fff;width:42px;height:42px;border-radius:50%;font-size:20px">✕</button><b style="flex:1;font-size:17px">'+(k==='before'?'Photo avant guidée':'Photo après guidée')+'</b><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-cam="auto"'+(CAM.auto?' checked':'')+'> Auto</label></div>'+
  '<div style="position:relative;flex:1;min-height:0"><video playsinline muted autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000"></video><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>'+
  '<div data-cam="msg" style="position:absolute;left:12px;right:12px;bottom:14px;text-align:center;font-weight:700;font-size:18px;padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.6)">Ouverture de la caméra…</div></div>'+
  '<div style="display:flex;align-items:center;justify-content:space-around;padding:16px 14px max(16px,env(safe-area-inset-bottom))"><button data-cam="tips" style="background:rgba(255,255,255,.12);border:0;color:#fff;padding:10px 14px;border-radius:99px;font-weight:700">Conseils</button><button data-cam="shoot" aria-label="Prendre la photo" style="width:78px;height:78px;border-radius:50%;border:5px solid #fff;background:rgba(255,255,255,.25)"></button><button data-cam="flip" style="background:rgba(255,255,255,.12);border:0;color:#fff;padding:10px 14px;border-radius:99px;font-weight:700">↺ Caméra</button></div>';
 document.body.appendChild(el);document.body.style.overflow='hidden';
 el.addEventListener('click',e=>{const b=e.target.closest('[data-cam]');if(!b)return;const a=b.dataset.cam;
  if(a==='close')camClose();else if(a==='shoot')camShoot();else if(a==='flip'){CAM.facing=CAM.facing==='environment'?'user':'environment';camStart()}else if(a==='tips'){camClose();rlGuide()}
  else if(a==='use')camUse();else if(a==='retake'){CAM.shot=null;camUI();camStart()}});
 el.addEventListener('change',e=>{if(e.target.dataset.cam==='auto'){CAM.auto=e.target.checked;CAM.good=0}});
 camStart();
}
async function camStart(){camStop();const el=document.getElementById('dgcam');if(!el)return;const vid=el.querySelector('video');
 try{CAM.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:CAM.facing},width:{ideal:1920},height:{ideal:1440}},audio:false})}
 catch(e){camMsg('Accès à la caméra refusé. Autorisez la caméra pour ce site, ou utilisez « Ajouter une photo ».','#ff8a80');return}
 vid.srcObject=CAM.stream;try{await vid.play()}catch(e){}
 const loop=()=>{camDraw();CAM.raf=requestAnimationFrame(loop)};loop();CAM.timer=setInterval(camAnalyse,380);
}
function camMsg(t,col){const m=document.querySelector('#dgcam [data-cam=msg]');if(m){m.textContent=t;m.style.color=col||'#fff'}CAM.msg=t}
/* rectangle de la vidéo affichée (object-fit: contain) dans le calque */
function camRect(cv,vid){const W=cv.width,H=cv.height,vw=vid.videoWidth||16,vh=vid.videoHeight||9,s=Math.min(W/vw,H/vh);return {x:(W-vw*s)/2,y:(H-vh*s)/2,w:vw*s,h:vh*s}}
/* cible : position et largeur des dents attendues (normalisées dans l'image vidéo) */
function camTarget(vid){const r=CAM.ref;if(r&&r.ok){/* la photo avant est recadrée « cover » dans le cadre de la vidéo */const va=(vid.videoWidth||4)/(vid.videoHeight||3),ar=r.ar;let sx=1,sy=1;if(ar>va)sx=va/ar;else sy=ar/va;return {cx:0.5+(r.cx-0.5)*sx,cy:0.5+(r.cy-0.5)*sy,w:r.w*sx,ang:r.ang,ref:1}}
 return {cx:0.5,cy:0.5,w:0.62,ang:0,ref:0}}
function camDraw(){const el=document.getElementById('dgcam');if(!el)return;const vid=el.querySelector('video'),cv=el.querySelector('canvas'),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 const x=cv.getContext('2d');x.clearRect(0,0,W,H);if(!vid.videoWidth)return;const R=camRect(cv,vid),T=camTarget(vid);
 /* photo avant en transparence pour la photo après */
 if(CAM.k==='after'&&RL.before){const im=RL.before,s=Math.max(R.w/im.naturalWidth,R.h/im.naturalHeight);x.save();x.beginPath();x.rect(R.x,R.y,R.w,R.h);x.clip();x.globalAlpha=0.35;if(CAM.facing==='user'){x.translate(R.x*2+R.w,0);x.scale(-1,1)}x.drawImage(im,R.x+(R.w-im.naturalWidth*s)/2,R.y+(R.h-im.naturalHeight*s)/2,im.naturalWidth*s,im.naturalHeight*s);x.restore()}
 /* voile autour de la cible */
 const tw=T.w*R.w,th=tw*0.34,tx=R.x+T.cx*R.w,ty=R.y+T.cy*R.h,ok=CAM.good>0;
 x.save();x.fillStyle='rgba(0,0,0,'+(CAM.k==='after'?0.18:0.42)+')';x.beginPath();x.rect(0,0,W,H);x.ellipse(tx,ty,tw*0.62,th*0.95,T.ang,0,Math.PI*2);x.fill('evenodd');
 x.strokeStyle=ok?'#5dffa6':'#ffffff';x.lineWidth=4*dpr;x.setLineDash(ok?[]:[14*dpr,10*dpr]);x.beginPath();x.ellipse(tx,ty,tw*0.62,th*0.95,T.ang,0,Math.PI*2);x.stroke();x.setLineDash([]);
 /* repère horizontal */x.globalAlpha=0.5;x.lineWidth=2*dpr;x.beginPath();x.moveTo(tx-tw*0.7,ty);x.lineTo(tx-tw*0.5,ty);x.moveTo(tx+tw*0.5,ty);x.lineTo(tx+tw*0.7,ty);x.stroke();x.restore();
 /* dents détectées */
 const d=CAM.last;if(d&&d.ok&&d.b){x.save();x.strokeStyle=ok?'#5dffa6':'#ffb74d';x.lineWidth=3*dpr;x.shadowColor=x.strokeStyle;x.shadowBlur=10;const fx=v=>CAM.facing==='user'?1-v:v,X0=R.x+Math.min(fx(d.b.x0),fx(d.b.x1))*R.w,X1=R.x+Math.max(fx(d.b.x0),fx(d.b.x1))*R.w;x.strokeRect(X0,R.y+d.b.y0*R.h,X1-X0,(d.b.y1-d.b.y0)*R.h);x.restore()}
 /* compte à rebours */
 if(CAM.auto&&CAM.good>0){x.save();x.fillStyle='#5dffa6';x.font='800 '+(64*dpr)+'px Outfit,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=12;x.fillText(String(Math.max(1,4-CAM.good)),W/2,R.y+70*dpr);x.restore()}
}
function camAnalyse(){const el=document.getElementById('dgcam');if(!el||CAM.shot)return;const vid=el.querySelector('video');if(!vid.videoWidth)return;
 const d=camDetect(vid,vid.videoWidth,vid.videoHeight);if(CAM.facing==='user'&&d.ok){d.cx=1-d.cx;d.ang=-d.ang}CAM.last=d;const T=camTarget(vid);let m='',good=false;
 if(d.lum<60)m='💡 Plus de lumière : rapprochez-vous d’une fenêtre ou activez l’éclairage';
 else if(!d.ok)m='😁 Montrez les dents : grand sourire ou écarteurs, bouche dans l’ovale';
 else if(d.w<T.w*0.8)m='➕ Rapprochez-vous';
 else if(d.w>T.w*1.25)m='➖ Reculez un peu';
 else if(Math.abs(d.cx-T.cx)>0.07)m=(d.cx<T.cx?'⬅️ Déplacez le téléphone vers la gauche':'➡️ Déplacez le téléphone vers la droite');
 else if(Math.abs(d.cy-T.cy)>0.07)m=(d.cy<T.cy?'⬆️ Visez un peu plus haut':'⬇️ Visez un peu plus bas');
 else if(Math.abs(d.ang-T.ang)>0.07)m='↔️ Redressez le téléphone (dents bien horizontales)';
 else {good=true;m=CAM.auto?'✓ Parfait, ne bougez plus…':'✓ Parfait : prenez la photo'}
 CAM.good=good?CAM.good+1:0;camMsg(m,good?'#5dffa6':'#fff');
 if(good&&CAM.auto&&CAM.good>=4)camShoot();
}
function camShoot(){const el=document.getElementById('dgcam');if(!el)return;const vid=el.querySelector('video');if(!vid.videoWidth){toast('La caméra n’est pas prête');return}
 const c=document.createElement('canvas');c.width=vid.videoWidth;c.height=vid.videoHeight;const x=c.getContext('2d');if(CAM.facing==='user'){x.translate(c.width,0);x.scale(-1,1)}x.drawImage(vid,0,0);
 CAM.shot=c.toDataURL('image/jpeg',0.93);camStop();try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}camUI()}
function camUI(){const el=document.getElementById('dgcam');if(!el)return;const box=el.querySelector('video').parentNode,bar=el.lastElementChild;
 if(CAM.shot){box.insertAdjacentHTML('beforeend','<img data-cam="prev" src="'+CAM.shot+'" alt="Photo prise" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000">');camMsg('Photo prise. Les dents sont nettes et bien éclairées ?','#fff');
  bar.innerHTML='<button data-cam="retake" style="flex:1;margin:0 6px;background:rgba(255,255,255,.14);border:0;color:#fff;padding:14px;border-radius:99px;font-weight:800">Reprendre</button><button data-cam="use" style="flex:1;margin:0 6px;background:#fff;border:0;color:#000;padding:14px;border-radius:99px;font-weight:800">Utiliser la photo</button>'}
 else{const p=box.querySelector('[data-cam=prev]');if(p)p.remove();bar.innerHTML='<button data-cam="tips" style="background:rgba(255,255,255,.12);border:0;color:#fff;padding:10px 14px;border-radius:99px;font-weight:700">Conseils</button><button data-cam="shoot" aria-label="Prendre la photo" style="width:78px;height:78px;border-radius:50%;border:5px solid #fff;background:rgba(255,255,255,.25)"></button><button data-cam="flip" style="background:rgba(255,255,255,.12);border:0;color:#fff;padding:10px 14px;border-radius:99px;font-weight:700">↺ Caméra</button>'}}
function camUse(){const k=CAM.k,u=CAM.shot;camClose();if(!u)return;const img=new Image();img.onload=()=>rlSetPhoto(k,img);img.src=u}
/* même traitement qu'un fichier importé */
function rlSetPhoto(k,img,ai){if(k==='after')RL.aiSim=!!ai;RL[k]=img;RL[k+'Th']=rlMini(img);RL.R=null;RL.err='';if(k==='after')RL.tf={dx:0,dy:0,s:1};RL.sensManual=false;RL.blob=null;RL.ghost=0;render();toast(k==='before'?'Photo avant ajoutée':'Photo après ajoutée')}

/* ---------- Après généré par Sourire IA à partir de la seule photo avant ---------- */
function rlAiSheet(){if(!RL.before)return toast('Ajoutez d’abord la photo avant');if(!isPremium()){PAYSEL='pm';payOpen();toast('Sourire IA fait partie de l’abonnement Premium');return}
 sheet('Créer l’après avec Sourire IA','<p style="margin:0 0 10px;color:var(--muted)">L’IA crée une simulation du nouveau sourire à partir de la photo avant. La vidéo indiquera « Résultat simulé ».</p>'+
  '<p class="lbl">Teinte</p><div class="chips">'+['BL1','BL2','BL3','A1'].map(s=>'<button data-a="rl-ai-shade" data-k="'+s+'" class="'+((RL.aiShade||'BL2')===s?'on':'')+'">'+s+'</button>').join('')+'</div>'+
  '<label style="display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-weight:600"><input type="checkbox" id="rl_ai_ok"> J’ai le consentement du patient pour traiter sa photo par IA et publier la simulation.</label>'+
  (SR.quota!=null?'<p style="margin:10px 0 0;color:var(--muted);font-size:13px">Utilisé ce mois : '+SR.used+' / '+SR.quota+'</p>':''),
  '<button class="btn primary" data-a="rl-ai-run" style="width:100%">✨ Créer l’après</button>')}
async function rlAiRun(){const ok=$('#rl_ai_ok');if(ok&&!ok.checked){toast('Cochez le consentement du patient');return}closeSheet();
 if(navigator.onLine===false){toast('Sourire IA a besoin d’une connexion internet');return}
 let P;try{P=srPrep(RL.before)}catch(e){P=null}if(!P||!P.ok){toast('Les dents ne sont pas assez visibles sur la photo avant');return}
 const shade=RL.aiShade||'BL2';RL.aiBusy=true;const s=$('#rl_status');if(s)s.textContent='✨ Sourire IA crée l’après… (10 à 30 s)';toast('Sourire IA crée l’après…');
 try{const r=await fetch(PAY.api.replace(/\/$/,'')+'/ai/smile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({licence:S.config.licence,shade,n:1,...srCrop(P)})}),j=await r.json().catch(()=>({}));
  if(r.status===429)throw new Error('Quota Sourire IA atteint ce mois-ci.');if(!r.ok||!Array.isArray(j.images)||!j.images.length)throw new Error(j.error||'Service indisponible, réessayez dans un instant.');
  SR.used=j.used;SR.quota=j.quota;
  const ai=await new Promise((res,rej)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=j.images[0]});
  const u=srCompose(P,ai,shade).toDataURL('image/jpeg',0.93),img=new Image();await new Promise(res=>{img.onload=res;img.src=u});rlSetPhoto('after',img,1);
 }catch(e){console.warn(e);toast(e&&e.message?e.message:'Sourire IA indisponible')}RL.aiBusy=false}

window.addEventListener('hashchange',()=>{if(document.getElementById('dgcam'))camClose()});
