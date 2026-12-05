// Visuel « Programme créateurs » à envoyer aux créateurs de contenu (1080x1350, FR + darja).
// node marketing/creators/make_programme.js  ->  marketing/creators/programme-createurs.png
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const F=path.join(__dirname,'..','..','dentagest-dz','public','fonts'),FA=path.join(__dirname,'..','fonts');
const f64=(d,f)=>'data:font/woff2;base64,'+fs.readFileSync(path.join(d,f)).toString('base64');
const ICON='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'..','..','dentagest-dz','public','icons','icon-192.png')).toString('base64');
const css=`@font-face{font-family:O;font-weight:800;src:url(${f64(F,'Outfit-800-latin.woff2')})}@font-face{font-family:O;font-weight:800;src:url(${f64(F,'Outfit-800-latin-ext.woff2')});unicode-range:U+0100-024F,U+2000-206F}
@font-face{font-family:O;font-weight:600;src:url(${f64(F,'Outfit-600-latin.woff2')})}@font-face{font-family:O;font-weight:600;src:url(${f64(F,'Outfit-600-latin-ext.woff2')});unicode-range:U+0100-024F,U+2000-206F}
@font-face{font-family:S;font-weight:600;src:url(${f64(F,'OpenSans-600-latin.woff2')})}@font-face{font-family:S;font-weight:600;src:url(${f64(F,'OpenSans-600-latin-ext.woff2')});unicode-range:U+0100-024F,U+2000-206F}
@font-face{font-family:C;font-weight:700;src:url(${f64(FA,'cairo-arabic-700-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1350px;overflow:hidden}
body{background:#07070A;color:#F6F3EC;font-family:S,sans-serif;position:relative}
.glow{position:absolute;right:-260px;top:-260px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(214,168,74,.30),transparent 62%)}
.glow2{position:absolute;left:-300px;bottom:-320px;width:800px;height:800px;border-radius:50%;background:radial-gradient(circle,rgba(123,108,246,.22),transparent 62%)}
.w{position:absolute;inset:0;padding:56px 64px}
.top{display:flex;align-items:center;gap:14px;font:800 30px O}.top img{width:52px;height:52px;border-radius:14px}.top span{color:#D6A84A}
.kick{margin-top:34px;font:700 22px O;letter-spacing:.16em;text-transform:uppercase;color:#F2D9A2}
h1{font:800 76px/1 O;letter-spacing:-.03em;margin-top:12px}h1 em{font-style:normal;color:#F2D9A2}
.ar{font:700 30px C;direction:rtl;color:#F2D9A2;margin-top:14px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:30px}
.st{background:#121217;border:1px solid rgba(255,255,255,.09);border-radius:22px;padding:20px}
.st i{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#D6A84A;color:#140F05;font:800 20px O;font-style:normal}
.st b{display:block;font:800 23px/1.15 O;margin:12px 0 6px}.st p{font-size:17px;line-height:1.35;color:#BDB8AE}
.tbl{margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.col{border-radius:24px;padding:20px 22px;background:#121217;border:1px solid rgba(255,255,255,.09)}
.col.p{background:radial-gradient(100% 80% at 100% 0%,rgba(123,108,246,.28),transparent 60%),#100F1A;border-color:rgba(123,108,246,.45)}
.col h3{font:800 26px O;display:flex;justify-content:space-between;align-items:center}.col h3 small{font:700 15px O;color:#140F05;background:#F2D9A2;padding:4px 10px;border-radius:999px}
.col.p h3 small{background:linear-gradient(90deg,#7B6CF6,#2EC4B6);color:#fff}
.r{display:flex;justify-content:space-between;align-items:baseline;padding:11px 0;border-bottom:1px solid rgba(255,255,255,.08);font-size:19px;color:#CFCBC2}.r:last-child{border:0}
.r b{font:800 30px O;color:#fff}.r b.big{color:#F2D9A2}.col.p .r b.big{color:#9FF0E6}
.note{font-size:14.5px;color:#9C988F;margin-top:6px}
.trust{margin-top:18px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.tr{border-radius:18px;padding:16px 18px;background:rgba(214,168,74,.10);border:1px solid rgba(214,168,74,.32);font-size:16.5px;line-height:1.35;color:#E9E3D6}.tr b{display:block;font:800 19px O;color:#F2D9A2;margin-bottom:4px}
.ex{margin-top:18px;border-radius:20px;padding:16px 22px;background:#121217;border:1px dashed rgba(242,217,162,.45);font-size:19px;color:#E4DFD3}.ex b{color:#F2D9A2;font-family:O;font-weight:800}
.foot{position:absolute;left:64px;right:64px;bottom:44px;display:flex;justify-content:space-between;align-items:center;font:800 22px O}
.foot .wa{background:#1FA855;color:#fff;padding:14px 22px;border-radius:999px}.foot small{display:block;font:600 16px S;color:#9C988F}`;
const html=`<style>${css}</style><div class="glow"></div><div class="glow2"></div><div class="w">
<div class="top"><img src="${ICON}">DentaGest <span>DZ</span></div>
<div class="kick">Programme créateurs</div>
<h1>Recommandez DentaGest,<br><em>gagnez sur chaque abonnement.</em></h1>
<div class="ar">شارك <span style="font-family:O;font-weight:800">DentaGest</span> مع زملائك، واربح على كل اشتراك</div>
<div class="steps">
 <div class="st"><i>1</i><b>Votre code + votre lien</b><p>Ex. NOUR · dentagestdz.com/decouvrir?ref=NOUR</p></div>
 <div class="st"><i>2</i><b>Le dentiste économise</b><p><b style="display:inline;font:inherit;color:#F2D9A2;margin:0">−10 %</b> sur Standard, <b style="display:inline;font:inherit;color:#F2D9A2;margin:0">−5 %</b> sur Premium (1er abonnement)</p></div>
 <div class="st"><i>3</i><b>Vous êtes payé</b><p>Une commission fixe sur son 1er abonnement, versée chaque semaine ou chaque mois</p></div>
</div>
<div class="tbl">
 <div class="col"><h3>Standard <small>votre commission</small></h3>
  <div class="r"><span>Mensuel</span><b>400 DA</b></div><div class="r"><span>3 mois</span><b>1 100 DA</b></div><div class="r"><span>Annuel</span><b class="big">4 000 DA</b></div></div>
 <div class="col p"><h3>Premium <small>avec DentaGest IA</small></h3>
  <div class="r"><span>Mensuel</span><b>1 200 DA</b></div><div class="r"><span>3 mois</span><b>3 000 DA</b></div><div class="r"><span>Annuel</span><b class="big">10 000 DA</b></div>
  <div class="note">Annuel : 5 000 DA à la vente + 5 000 DA après 90 jours</div></div>
</div>
<div class="ex">Exemple : <b>3 Standard annuels + 2 Premium annuels</b> = 12 000 + 20 000 = <b>32 000 DA</b></div>
<div class="trust">
 <div class="tr"><b>📊 Votre page privée</b>Essais, ventes, gains et versements, en direct.</div>
 <div class="tr"><b>💸 Hebdo ou mensuel</b>Comme vous préférez, par BaridiMob / CCP. <span style="font-family:C;font-weight:700" dir="rtl">كيما تحب</span></div>
 <div class="tr"><b>🤝 Transparent</b>Partenariat déclaré (#collaboration). Packs IA et renouvellements non comptés.</div>
</div>
<div class="foot"><div>dentagestdz.com<small>Instagram @dentagest_dz</small></div><div class="wa">WhatsApp 0779 95 01 97</div></div>
</div>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});await p.setContent(html,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
 const out=path.join(__dirname,'programme-createurs');await p.screenshot({path:out+'.png'});await p.screenshot({path:out+'.jpg',type:'jpeg',quality:92});await b.close();console.log('ok',out)})();
