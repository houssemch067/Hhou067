// Graphismes des Reels « présentatrice » : rend chaque calque HTML en PNG 1080x1920 (fond transparent possible).
// node presenter_gfx.cjs <spec.json>   spec = [{out, html}]   (appelé par make_presenter_reels.py)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const FONTS=path.join(__dirname,'..','dentagest-dz','public','fonts'),F64=f=>'data:font/woff2;base64,'+fs.readFileSync(path.join(FONTS,f)).toString('base64');
const FF=['800','700','600'].map(w=>`@font-face{font-family:Outfit;font-weight:${w};src:url(${F64('Outfit-'+w+'-latin.woff2')})}@font-face{font-family:Outfit;font-weight:${w};src:url(${F64('Outfit-'+w+'-latin-ext.woff2')});unicode-range:U+0100-024F,U+1E00-1EFF,U+2000-206F}`).join('')
 +`@font-face{font-family:OS;font-weight:600;src:url(${F64('OpenSans-600-latin.woff2')})}@font-face{font-family:OS;font-weight:600;src:url(${F64('OpenSans-600-latin-ext.woff2')});unicode-range:U+0100-024F}`;
const CSS=`<style>${FF}*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;font-family:Outfit,sans-serif;overflow:hidden;color:#fff}
.bg{position:absolute;inset:0;background:#07070A}
.glow{position:absolute;left:50%;top:58%;width:1500px;height:1500px;margin:-750px 0 0 -750px;border-radius:50%;background:radial-gradient(circle,rgba(214,168,74,.30),transparent 62%)}
.glow.ia{background:radial-gradient(circle,rgba(123,108,246,.42),transparent 62%)}
.kick{position:absolute;left:0;right:0;top:210px;text-align:center;font:700 34px Outfit;letter-spacing:.16em;text-transform:uppercase;color:#F2D9A2}
.h{position:absolute;left:80px;right:80px;top:268px;text-align:center;font:800 88px/1.02 Outfit;letter-spacing:-.025em}
.h em{font-style:normal;color:#F2D9A2}.ia .h em,.h em.ia{color:#B8AEFF}
.s{position:absolute;left:90px;right:90px;text-align:center;font:600 40px/1.3 OS;color:#D9D5CC}
.phone{position:absolute;left:50%;width:600px;height:1298px;margin-left:-300px;border-radius:84px;padding:18px;background:linear-gradient(145deg,#2A2A30,#0B0B0E 40%,#1C1C22);box-shadow:0 0 0 3px #34343C inset,0 60px 120px rgba(0,0,0,.8),0 0 200px rgba(214,168,74,.25)}
.phone:before{content:"";position:absolute;top:34px;left:50%;width:150px;height:42px;margin-left:-75px;border-radius:24px;background:#000;z-index:3}
.scr{width:100%;height:100%;border-radius:68px;overflow:hidden;background:#fff}
.scr img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}.scr img.fit{object-fit:contain;background:#fff}
.cap{position:absolute;left:70px;right:70px;text-align:center;font:800 80px/1.08 Outfit;letter-spacing:-.02em;text-shadow:0 4px 0 #000,0 0 24px rgba(0,0,0,.85),0 0 4px #000;-webkit-text-stroke:2px rgba(0,0,0,.55)}
.cap em{font-style:normal;color:#F7C948}
.tag{position:absolute;left:60px;top:150px;font:700 28px Outfit;color:#fff;background:rgba(0,0,0,.45);padding:8px 18px;border-radius:999px;letter-spacing:.04em}
.pill{display:inline-block;font:800 40px Outfit;padding:20px 40px;border-radius:999px;background:linear-gradient(135deg,#F2D9A2,#D6A84A);color:#140F05}
.alert{position:absolute;left:50%;width:720px;margin-left:-360px;background:#fff;color:#B3261E;border:4px solid #D93025;border-left:16px solid #D93025;border-radius:30px;padding:26px 30px;font:700 36px/1.3 OS;box-shadow:0 30px 60px rgba(0,0,0,.5)}
</style>`;
(async()=>{const spec=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 for(const s of spec){await p.setContent(CSS+s.html,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(60);await p.screenshot({path:s.out,omitBackground:true})}
 await b.close();console.log('gfx',spec.length)})();
