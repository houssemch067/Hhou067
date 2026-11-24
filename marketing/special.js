/* Reel spécial « nouveautés » (1080×1920), dessiné dans la page de l'app pour utiliser ses vrais modèles.
   Règles de rétention : accroche = le résultat en 0 s, gros texte, un changement à l'écran toutes les 0,3–1,6 s,
   démo en direct dans un téléphone, appel à l'action précis (envoyer à un confrère). */
window.SP=(()=>{
const W=1080,H=1920,E=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3),C=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const SC=[ // début de chaque scène
 ['hook',0],['tpl',2.4],['demo',5.0],['caro',11.6],['video',14.4],['feat',17.8],['cta',19.6]],END=24;
let S={};
function rr(x,X,y,w,h,r){x.beginPath();x.roundRect(X,y,w,h,r)}
function cap(x,txt,y,sz,o){o=o||{};x.save();x.font=(o.w||800)+' '+sz+'px Outfit,"Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';
 const tw=Math.min(o.mw||1000,x.measureText(txt).width),pad=sz*0.45;if(o.box!==false){x.fillStyle=o.bg||'rgba(0,0,0,.78)';rr(x,W/2-tw/2-pad,y-sz*0.72,tw+pad*2,sz*1.44,sz*0.35);x.fill()}
 x.fillStyle=o.c||'#fff';if(o.box===false){x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=18}x.fillText(txt,W/2,y+2,o.mw||1000);x.restore()}
function pop(t,a){return 0.86+0.14*E(C(a,a+0.22,t))}
function bg(x,c1,c2){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,W,H)}
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function lay(l,th,fmt){const [,w,h]=PH_FMT[fmt||'45'],c=mk(w,h);const o=PH.theme;PH.theme=th;phBA(c.getContext('2d'),w,h,l,false);PH.theme=o;return c}
async function init(shots,taps){
 S.shots={};for(const [k,u] of Object.entries(shots))S.shots[k]=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u});S.taps=taps;
 S.tpl=[['magazine','taupe'],['polaroid','noir'],['arche','ivoire'],['film','noir'],['fiche','clinique'],['curseur','noir'],['minimal','ivoire'],['detail','noir'],['quiz','or']].map(([l,t])=>lay(l,t));
 S.caro=[lay('soloB','noir'),lay('soloA','noir'),lay('magazine','taupe')];
 {const l=PH.labels,n=PH.nom;PH.labels=false;PH.nom='';S.full=[lay('soloB','noir','916'),lay('soloA','noir','916')];PH.labels=l;PH.nom=n}
 S.vid=mk(W,H);S.tp=RL_TPL.find(t=>t.id===RL.tpl);
 return END}
/* téléphone avec capture d'écran réelle de l'app */
function phone(x,img,cx,y,w,o){o=o||{};const sh=w*844/390,b=18;x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=60;x.fillStyle='#0b0b0b';rr(x,cx-w/2-b,y-b,w+2*b,sh+2*b,70);x.fill();x.restore();
 x.save();rr(x,cx-w/2,y,w,sh,54);x.clip();x.drawImage(img,cx-w/2,y,w,sh);if(o.fade){x.globalAlpha=o.fade;x.drawImage(o.next,cx-w/2,y,w,sh)}x.restore();
 x.fillStyle='#0b0b0b';rr(x,cx-50,y+8,100,24,12);x.fill();return {k:w/390,x0:cx-w/2,y0:y}}
function finger(x,px,py,s,press){x.save();x.globalAlpha=0.9;x.fillStyle='rgba(40,40,40,.35)';x.beginPath();x.arc(px,py,46*s,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=12;x.stroke();x.strokeStyle='#fff';x.lineWidth=5;x.stroke();
 if(press>0){x.globalAlpha=(1-press)*0.8;x.strokeStyle='#FFD84D';x.lineWidth=8;x.beginPath();x.arc(px,py,46+press*70,0,7);x.stroke()}x.restore()}
function hook(x,t){const B=S.full[0],A=S.full[1];x.drawImage(A,0,0);
 const p=t<1.8?0.92-0.84*E(C(0.25,1.7,t)):0.08+0.42*E(C(1.8,2.35,t)),sx=W*p;
 x.save();x.beginPath();x.rect(0,0,sx,H);x.clip();x.drawImage(B,0,0);x.restore();
 x.save();x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=20;x.fillRect(sx-4,0,8,H);x.beginPath();x.arc(sx,H*0.56,54,0,7);x.fill();x.restore();
 if(sx>230)rlLabel(x,'AVANT',sx/2,640,1);if(W-sx>230)rlLabel(x,'APRÈS',sx+(W-sx)/2,640,1,1);
 x.fillStyle='#111';[[-1,-14],[1,14]].forEach(([d,o])=>{x.beginPath();x.moveTo(sx+o+d*16,H*0.56);x.lineTo(sx+o,H*0.56-14);x.lineTo(sx+o,H*0.56+14);x.closePath();x.fill()});
 const k=pop(t,0);x.save();x.translate(W/2,330);x.scale(k,k);x.translate(-W/2,-330);cap(x,'Ce post a pris',270,92);cap(x,'10 secondes 😳',400,116,{bg:'#FFD84D',c:'#111'});x.restore();
 x.save();x.font='600 30px Outfit,sans-serif';x.fillStyle='rgba(255,255,255,.8)';x.textAlign='left';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=10;x.fillText('Simulation · photo de démonstration',40,H-60);x.restore()}
function tpl(x,t){const i=Math.min(S.tpl.length-1,Math.floor(t/0.29)),lt=t-i*0.29,c=S.tpl[i],z=1.07-0.07*E(lt/0.29),w=960*z,h=w*c.height/c.width;
 bg(x,'#111','#000');x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=50;x.drawImage(c,W/2-w/2,1060-h/2,w,h);x.restore();
 cap(x,'NOUVEAU',190,44,{bg:'#E8463A'});cap(x,'14 modèles photo',300,96,{box:false});cap(x,(i+5)+' / 14',1820,46,{bg:'rgba(255,255,255,.14)'})}
const STEPS=[['1 · Ajoutez avant + après','s1'],['2 · Choisissez un modèle','s2'],['3 · Glissez pour cadrer','s4'],['4 · Carrousel ou image','s6']];
function demo(x,t){bg(x,'#1a1a1a','#050505');const st=Math.min(3,Math.floor(t/1.65)),lt=t-st*1.65;
 const zoom=1+0.05*E(lt/1.65),w=640*zoom,y=340-(zoom-1)*400;let img=S.shots[STEPS[st][1]],o={};
 if(st===1&&lt>0.95){img=S.shots.s3}
 if(st===2){const f=E(C(0.3,1.3,lt));o={fade:f,next:S.shots.s5}}
 const P=phone(x,img,W/2,y,w,o);
 if(st===1){const b=S.taps.pol;finger(x,P.x0+(b.x+b.w/2)*P.k,P.y0+(b.y+b.h/2)*P.k,1,C(0.75,1.2,lt))}
 if(st===2){const b=S.taps.cv,f=E(C(0.3,1.3,lt)),px=P.x0+(b.x+b.w*0.55-b.w*0.18*f)*P.k,py=P.y0+(b.y+b.h*0.45+b.h*0.08*f)*P.k;finger(x,px,py,1,0)}
 if(st===3){const b=S.taps.car;finger(x,P.x0+(b.x+b.w/2)*P.k,P.y0+(b.y+b.h/2)*P.k,1,C(0.5,0.95,lt))}
 x.save();const blink=Math.floor(t*2.5)%2;cap(x,'      DÉMO EN DIRECT',150,46,{bg:'#E8463A'});x.fillStyle=blink?'#fff':'rgba(255,255,255,.35)';x.beginPath();x.arc(W/2-178,152,13,0,7);x.fill();x.restore();
 const k=pop(lt,0);x.save();x.translate(W/2,262);x.scale(k,k);x.translate(-W/2,-262);cap(x,STEPS[st][0],262,64,{bg:'#FFD84D',c:'#111'});x.restore()}
function caro(x,t){bg(x,'#F3EEE7','#DCD2C4');const w=780,h=w*1350/1080,gap=60,pos=E(C(0.5,1.1,t))+E(C(1.6,2.2,t)),y=470;
 x.save();x.beginPath();x.rect(0,0,W,H);x.clip();S.caro.forEach((c,i)=>{const cx=W/2+(i-pos)*(w+gap);x.save();x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=40;x.drawImage(c,cx-w/2,y,w,h);x.restore()});x.restore();
 for(let i=0;i<3;i++){x.fillStyle=Math.round(pos)===i?'#111':'rgba(0,0,0,.25)';x.beginPath();x.arc(W/2+(i-1)*44,y+h+60,12,0,7);x.fill()}
 cap(x,'Carrousel Instagram',220,84,{bg:'#111'});cap(x,'en 1 clic 📲',340,84,{bg:'#FFD84D',c:'#111'});cap(x,'Avant  →  Après  →  Comparaison',y+h+150,44,{box:false,c:'#2a2a2a'})}
function video(x,t){const tp=S.tp,vt=0.4+t*1.15;rlSafeFrame(tp,S.vid.getContext('2d'),Math.min(tp.dur-0.1,vt));bg(x,'#000','#000');
 const w=820,h=w*H/W,y=420;x.save();rr(x,W/2-w/2,y,w,h,44);x.clip();x.drawImage(S.vid,W/2-w/2,y,w,h);x.restore();
 cap(x,'+ 142 modèles VIDÉO 🎬',190,74,{bg:'#FFD84D',c:'#111'});cap(x,'vos avant/après en Reels, avec musique',300,46,{box:false})}
const FEAT=['🗓️ Agenda + rappels WhatsApp','🦷 Dossier patient complet','📝 Ordonnances & devis PDF','💰 Caisse & impayés','👥 Cloud du cabinet'];
function feat(x,t){bg(x,'#0B7A6A','#06302B');cap(x,'Et tout votre cabinet',230,80,{box:false});cap(x,'dans 1 seule app',340,80,{bg:'#fff',c:'#0B7A6A'});
 FEAT.forEach((f,i)=>{const a=0.12+i*0.24,k=E(C(a,a+0.25,t));if(k<=0)return;x.save();x.globalAlpha=k;x.translate(0,(1-k)*60);cap(x,f,560+i*190,56,{bg:'rgba(255,255,255,.12)'});x.restore()})}
function cta(x,t){bg(x,'#0A0A0A','#1c1c1c');const k=pop(t,0);x.save();x.translate(W/2,520);x.scale(k,k);x.translate(-W/2,-520);
 cap(x,'Envoie cette vidéo',430,92,{box:false});cap(x,'à un confrère 📲',560,92,{bg:'#FFD84D',c:'#111'});x.restore();
 const a=E(C(0.5,0.9,t));x.save();x.globalAlpha=a;cap(x,'qui poste encore ses avant/après',730,48,{box:false,c:'rgba(255,255,255,.8)'});cap(x,'en simple photo 📸',800,48,{box:false,c:'rgba(255,255,255,.8)'});x.restore();
 const b=E(C(1.1,1.5,t));x.save();x.globalAlpha=b;x.fillStyle='#D8BD86';rr(x,W/2-360,1000,720,130,65);x.fill();x.fillStyle='#0A0A0A';x.font='800 50px Outfit,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('7 jours gratuits · lien en bio',W/2,1067);x.restore();
 const c=E(C(1.7,2.1,t));x.save();x.globalAlpha=c;cap(x,'Écris « STUDIO » en commentaire 👇',1260,54,{bg:'rgba(255,255,255,.14)'});cap(x,'@dentagest_dz',1420,40,{box:false,c:'rgba(255,255,255,.6)'});x.restore()}
const FN={hook,tpl,demo,caro,video,feat,cta};
function frame(x,t){let i=SC.length-1;while(i>0&&t<SC[i][1])i--;const [n,a]=SC[i];FN[n](x,t-a);
 const ft=t-a;if(i>0&&ft<0.12){x.fillStyle='rgba(255,255,255,'+(0.5*(1-ft/0.12))+')';x.fillRect(0,0,W,H)}
 x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,0,W,10);x.fillStyle='#FFD84D';x.fillRect(0,0,W*t/END,10)}
return {init,frame,hits:()=>SC.slice(1).map(s=>s[1]).concat([2.69,2.98,3.27,3.56,3.85,4.14,4.43,4.72,6.65,8.3,9.95]).sort((a,b)=>a-b),END};
})();
