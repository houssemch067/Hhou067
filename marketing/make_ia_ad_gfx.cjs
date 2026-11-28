// Graphismes de la pub DentaGest IA : fond, cadres Android / iPhone / PC (écran transparent), légendes, carte de fin.
// node make_ia_ad_gfx.cjs <dossier_gfx>
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const OUT=process.argv[2],FONTS=path.join(__dirname,'..','dentagest-dz','public','fonts');
/* polices intégrées en base64 (une page setContent ne peut pas charger file://) */
const F64=f=>'data:font/woff2;base64,'+fs.readFileSync(path.join(FONTS,f)).toString('base64');
const FF=['800','700','600'].map(w=>`@font-face{font-family:Outfit;font-weight:${w};src:url(${F64('Outfit-'+w+'-latin.woff2')})}@font-face{font-family:Outfit;font-weight:${w};src:url(${F64('Outfit-'+w+'-latin-ext.woff2')});unicode-range:U+0100-024F,U+1E00-1EFF}`).join('')+`@font-face{font-family:OS;font-weight:600;src:url(${F64('OpenSans-600-latin.woff2')})}@font-face{font-family:OS;font-weight:600;src:url(${F64('OpenSans-600-latin-ext.woff2')});unicode-range:U+0100-024F}`;
const BASE=`<style>${FF}*{margin:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:Outfit,sans-serif;overflow:hidden}</style>`;
const SHOTS={
 bg:`<div style="position:absolute;inset:0;background:#07070c"></div>
  <div style="position:absolute;left:-300px;top:-200px;width:1100px;height:1100px;border-radius:50%;background:radial-gradient(circle,rgba(124,92,255,.45),transparent 65%)"></div>
  <div style="position:absolute;right:-380px;bottom:-260px;width:1200px;height:1200px;border-radius:50%;background:radial-gradient(circle,rgba(47,213,181,.32),transparent 65%)"></div>
  <div style="position:absolute;left:300px;top:700px;width:700px;height:700px;border-radius:50%;background:radial-gradient(circle,rgba(59,167,255,.18),transparent 70%)"></div>`,
 /* écran : x=195 y=300 690x1495 */
 android:`<div style="position:absolute;left:181px;top:286px;width:718px;height:1523px;border-radius:64px;border:14px solid #0d0d0f;box-shadow:0 0 0 2px #2b2b30,0 40px 120px rgba(0,0,0,.65),0 0 80px rgba(124,92,255,.25)"></div>
  <div style="position:absolute;left:526px;top:318px;width:28px;height:28px;border-radius:50%;background:#050505;box-shadow:0 0 0 3px #111"></div>
  <div style="position:absolute;left:899px;top:560px;width:6px;height:130px;border-radius:3px;background:#2b2b30"></div>`,
 ios:`<div style="position:absolute;left:177px;top:282px;width:726px;height:1531px;border-radius:78px;border:18px solid #050505;box-shadow:0 0 0 5px #b9b2a6,0 0 0 7px #6f6a62,0 40px 120px rgba(0,0,0,.65),0 0 80px rgba(47,213,181,.22)"></div>
  <div style="position:absolute;left:460px;top:318px;width:160px;height:46px;border-radius:23px;background:#000"></div>
  <div style="position:absolute;left:170px;top:560px;width:6px;height:90px;border-radius:3px;background:#8d877d"></div><div style="position:absolute;left:170px;top:680px;width:6px;height:90px;border-radius:3px;background:#8d877d"></div>`,
 /* écran PC : x=40 y=640 1000x625 */
 pc:`<div style="position:absolute;left:26px;top:626px;width:1028px;height:675px;border-radius:30px 30px 8px 8px;border:14px solid #0d0d0f;border-bottom-width:36px;box-shadow:0 0 0 2px #2b2b30,0 30px 100px rgba(0,0,0,.6),0 0 80px rgba(59,167,255,.25)"></div>
  <div style="position:absolute;left:534px;top:631px;width:12px;height:12px;border-radius:50%;background:#1d1d22"></div>
  <div style="position:absolute;left:-20px;top:1301px;width:1120px;height:34px;border-radius:0 0 40px 40px;background:linear-gradient(#d9d9de,#9c9ca6);box-shadow:0 30px 60px rgba(0,0,0,.6)"></div>
  <div style="position:absolute;left:460px;top:1301px;width:160px;height:12px;border-radius:0 0 12px 12px;background:#8a8a94"></div>`
};
const cap=(t,s,hi)=>`<div style="position:absolute;left:60px;right:60px;top:${hi||70}px;text-align:center">
 <div style="display:inline-block;font:800 74px/1.05 Outfit;color:#fff;letter-spacing:-1.5px;text-shadow:0 6px 30px rgba(0,0,0,.6)">${t}</div>
 ${s?`<div style="margin-top:16px;font:600 38px/1.2 Outfit;color:rgba(255,255,255,.82)">${s}</div>`:''}</div>`;
const g=s=>`<span style="background:linear-gradient(90deg,#9d85ff,#5cc0ff 55%,#3fe0c0);-webkit-background-clip:text;color:transparent">${s}</span>`;
const sub=(who,t)=>`<div style="position:absolute;left:70px;right:70px;bottom:60px;text-align:center"><div style="display:inline-block;padding:16px 26px;border-radius:22px;background:rgba(10,10,14,.78);backdrop-filter:blur(8px);font:600 36px/1.3 OS,sans-serif;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.4)"><b style="font-family:Outfit;color:${who==='IA'?'#7fe3c9':'#b9a8ff'}">${who==='IA'?'🔊 DentaGest IA':'🎙 Dr Hadj'} · </b>${t}</div></div>`;
const CAPS={
 c_cold:cap(`Elle a juste ${g('parlé')}.`,'Le rendez-vous et le rappel WhatsApp se sont faits tout seuls.',60),
 c_hook:cap(`Elle parle ${g('7 secondes')}.`,'Regardez ce que l’IA fait pendant ce temps.',60),
 c_done:cap(`RDV réservé ${g('+ rappel WhatsApp')}`,'en darja, prêt à envoyer ✓',60),
 c_agenda:cap(`Déjà dans ${g('l’agenda')}.`,'Zéro clic.',60),
 c_ordo:cap(`L’ordonnance ${g('en 1 phrase')}`,'vos modèles + alerte allergies',60),
 c_ios:cap(`Sur ${g('iPhone')} aussi`,'',60),
 c_pay:cap(`Encaissé. ${g('Reste à payer')} calculé.`,'',60),
 c_studio:cap(`Avant / après ${g('9:16')}`,'recadré et monté par l’IA, prêt pour Instagram',60),
 c_pc:cap(`Et au cabinet, ${g('sur PC')}`,'votre journée résumée à voix haute',60),
 s1:sub('Dr','« Réserve un détartrage pour Yasmine Benali demain à 10h30, et prépare son rappel WhatsApp en darija. »'),
 s1r:sub('IA','« Le rendez-vous pour un détartrage de Yasmine Benali est réservé pour demain, 10h30. »'),
 s2:sub('Dr','« Fais-lui l’ordonnance après extraction. »'),
 s3:sub('Dr','« Yasmine Benali m’a payé 3 000 DA sur 5 000 pour le détartrage. »'),
 s3r:sub('IA','« Le paiement de 3 000 DA sur 5 000 a bien été enregistré. »'),
 s4:sub('Dr','« Recadre les deux photos en 9:16 et crée la vidéo avant/après. »'),
 s5:sub('Dr','« Résumé de ma journée. »'),
 s5r:sub('IA','« Voici le résumé de votre journée : 4 rendez-vous… »'),
 end:`<div style="position:absolute;inset:0;background:#07070c"></div>
  <div style="position:absolute;left:90px;top:260px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(124,92,255,.5),transparent 65%)"></div>
  <div style="position:absolute;left:0;right:0;top:560px;text-align:center">
   <div style="display:inline-grid;place-items:center;width:190px;height:190px;border-radius:56px;background:linear-gradient(135deg,#7c5cff,#3ba7ff 55%,#2fd5b5);box-shadow:0 30px 90px rgba(92,108,255,.6)"><svg width="110" height="110" viewBox="0 0 24 24"><path fill="#fff" d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path fill="#fff" d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z"/></svg></div>
   <div style="margin-top:60px;font:800 120px/1 Outfit;color:#fff;letter-spacing:-3px">DentaGest ${g('IA')}</div>
   <div style="margin-top:28px;font:600 44px/1.3 Outfit;color:rgba(255,255,255,.85)">Votre assistante vocale de cabinet<br>Français · Darja · عربي</div>
   <div style="margin-top:70px;display:inline-block;padding:26px 46px;border-radius:999px;background:#fff;font:800 48px Outfit;color:#0a0a0a">Essai gratuit 7 jours</div>
   <div style="margin-top:28px;font:600 38px Outfit;color:rgba(255,255,255,.7)">Android · iPhone · PC — lien en bio</div>
   <div style="margin-top:14px;font:600 30px Outfit;color:rgba(255,255,255,.45)">Réservé aux chirurgiens-dentistes</div>
  </div>`
};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(const [k,v] of Object.entries({...SHOTS,...CAPS})){await p.setContent(BASE+v);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
  await p.screenshot({path:path.join(OUT,k+'.png'),omitBackground:!(k==='bg'||k==='end')})}
 await b.close();console.log('ok',Object.keys({...SHOTS,...CAPS}).length)})();
