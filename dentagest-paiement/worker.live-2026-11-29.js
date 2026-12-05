var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/ai.js
var QUOTA_DEFAULT = 30;
var MAX_BODY = 4 * 1024 * 1024;
var SHADES = {
  BL1: "extremely bright bleached white (shade BL1)",
  BL2: "very bright bleached white (shade BL2)",
  BL3: "bright natural white (shade BL3)",
  A1: "natural light ivory white (shade A1)",
  A2: "natural ivory (shade A2)",
  A3: "natural warm ivory (shade A3)"
};
var DATA_URI = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;
var b64uDec = /* @__PURE__ */ __name((s) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const b = atob(s), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}, "b64uDec");
async function verifyLicence(env, code) {
  try {
    const [p, sg] = String(code || "").trim().split(".");
    if (!p || !sg || !env.LICENCE_PUBLIC_JWK) return null;
    const key = await crypto.subtle.importKey("jwk", JSON.parse(env.LICENCE_PUBLIC_JWK), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64uDec(sg), new TextEncoder().encode(p));
    if (!ok) return null;
    const o = JSON.parse(new TextDecoder().decode(b64uDec(p)));
    return o && /^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(o.d) && /^\d{4}-\d{2}-\d{2}$/.test(o.e) ? o : null;
  } catch (e) {
    return null;
  }
}
__name(verifyLicence, "verifyLicence");
var prompt = /* @__PURE__ */ __name((shade) => "Dental smile makeover on this photo of a mouth: replace the teeth with natural, healthy, well-aligned teeth, " + (SHADES[shade] || SHADES.BL3) + ", realistic enamel texture and translucency, correct proportions, photorealistic dental photography. Keep lips, gums, skin, lighting and framing exactly the same.", "prompt");
function monthKey(d) {
  return d.toISOString().slice(0, 7);
}
__name(monthKey, "monthKey");
function nextMonthStart(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
}
__name(nextMonthStart, "nextMonthStart");
async function runMock(body) {
  return Array.from({ length: body.n }, () => body.image);
}
__name(runMock, "runMock");
async function runWorkersAI(env, body) {
  if (!env.AI) throw new Error("AI binding missing");
  const model = env.WORKERS_AI_MODEL || "@cf/black-forest-labs/flux-2-klein-4b";
  const bytes = Uint8Array.from(atob(body.image.split(",")[1]), (c) => c.charCodeAt(0));
  const out = [];
  for (let i = 0; i < body.n; i++) {
    const form = new FormData();
    form.append("prompt", prompt(body.shade));
    form.append("input_image_0", new Blob([bytes], { type: body.image.slice(5, body.image.indexOf(";")) }));
    form.append("seed", String(Math.floor(Math.random() * 1e9)));
    const fr = new Response(form);
    const r = await env.AI.run(model, { multipart: { body: fr.body, contentType: fr.headers.get("content-type") } });
    if (!r || !r.image) throw new Error("empty AI response");
    out.push("data:image/png;base64," + r.image);
  }
  return out;
}
__name(runWorkersAI, "runWorkersAI");
async function runExternal(env, body) {
  if (!env.FAL_KEY) throw new Error("FAL_KEY missing");
  if (!body.mask) throw new Error("mask required");
  const r = await fetch("https://fal.run/fal-ai/flux-general/inpainting", {
    // never leave the dentist waiting: after 60 s, give up and let the fallback answer.
    // (fal varied from 17 s to 72 s in tests; an aborted request may still be billed by fal)
    signal: AbortSignal.timeout(Number(env.AI_TIMEOUT_MS) || 6e4),
    method: "POST",
    headers: {
      Authorization: "Key " + env.FAL_KEY,
      "Content-Type": "application/json",
      "X-Fal-Store-IO": "0",
      "X-Fal-Object-Lifecycle-Preference": JSON.stringify({ expiration_duration_seconds: 600 })
    },
    body: JSON.stringify({
      prompt: prompt(body.shade),
      image_url: body.image,
      mask_url: body.mask,
      num_images: 1,
      // 1000×1000 = 1 MP: fal bills per megapixel rounded up, 1024×1024 could count as 2 MP
      image_size: { width: 1e3, height: 1e3 },
      strength: 0.85,
      output_format: "jpeg",
      sync_mode: true,
      enable_safety_checker: false
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(j.images) || !j.images.length) {
    const detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail || j.error || j).slice(0, 300);
    throw new Error("external provider error " + r.status + ": " + detail);
  }
  return j.images.map((x) => x.url);
}
__name(runExternal, "runExternal");
async function handleSmile(req, env, json2) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY) return json2({ error: "Photo trop lourde" }, 413);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json2({ error: "Photo trop lourde" }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch (e) {
    return json2({ error: "Demande invalide" }, 400);
  }
  const lic = await verifyLicence(env, body.licence);
  const today = /* @__PURE__ */ new Date(), td = today.toISOString().slice(0, 10);
  if (!lic) return json2({ error: "Licence invalide" }, 401);
  if (!lic.pe || lic.pe < td) return json2({ error: "Fonction r\xE9serv\xE9e \xE0 l\u2019abonnement Premium", premium: false }, 402);
  if (!DATA_URI.test(body.image || "")) return json2({ error: "Photo invalide" }, 400);
  if (body.mask && !DATA_URI.test(body.mask)) return json2({ error: "Masque invalide" }, 400);
  body.n = 1;
  body.shade = SHADES[body.shade] ? body.shade : "BL3";
  const q = await quotaState(env, lic.d, today);
  const pub = /* @__PURE__ */ __name(({ key, ...rest }) => rest, "pub");
  if (q.used >= q.quota && q.extra <= 0) return json2({ error: "Quota mensuel atteint", ...pub(q) }, 429);
  let provider = env.AI_PROVIDER || "mock";
  const forced = new URL(req.url).searchParams.get("provider"), auth = req.headers.get("Authorization") || "";
  if (forced && env.STATS_KEY && auth === "Bearer " + env.STATS_KEY) provider = forced;
  const run = /* @__PURE__ */ __name((p) => p === "workers-ai" ? runWorkersAI(env, body) : p === "external" ? runExternal(env, body) : runMock(body), "run");
  let images;
  try {
    images = await run(provider);
  } catch (e) {
    console.error("AI provider failed", provider, String(e && e.message).slice(0, 400));
    if (provider === "external" && env.AI) {
      try {
        images = await run("workers-ai");
        provider = "workers-ai";
      } catch (e2) {
        console.error("AI fallback failed", String(e2 && e2.message).slice(0, 400));
      }
    }
    if (!images) return json2({ error: "Service IA indisponible, r\xE9essayez plus tard", provider }, 502);
  }
  if (q.used < q.quota) await env.LICENCES.put(q.key, String(q.used + 1), { expirationTtl: 60 * 60 * 24 * 40 });
  else await env.LICENCES.put("qx:" + lic.d, String(q.extra - 1));
  const after = await quotaState(env, lic.d, today);
  return json2({ images, provider, ...pub(after) });
}
__name(handleSmile, "handleSmile");
async function quotaState(env, device, today) {
  const quota = Number(env.AI_QUOTA) || QUOTA_DEFAULT, key = "q:" + device + ":" + monthKey(today), used = Number(await env.LICENCES.get(key) || 0), extra = Math.max(0, Number(await env.LICENCES.get("qx:" + device) || 0));
  return { used, quota, extra, resetsOn: nextMonthStart(today), key };
}
__name(quotaState, "quotaState");
async function handleQuota(req, env, json2) {
  const body = await req.json().catch(() => ({}));
  const lic = await verifyLicence(env, body.licence);
  if (!lic) return json2({ error: "Licence invalide" }, 401);
  const { key, ...q } = await quotaState(env, lic.d, /* @__PURE__ */ new Date());
  return json2({ ...q, premium: !!(lic.pe && lic.pe >= (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) });
}
__name(handleQuota, "handleQuota");
async function addPack(env, device, n) {
  const cur = Math.max(0, Number(await env.LICENCES.get("qx:" + device) || 0));
  await env.LICENCES.put("qx:" + device, String(cur + n));
  return cur + n;
}
__name(addPack, "addPack");
async function addAiPack(env, device, n) {
  const cur = Math.max(0, Number(await env.LICENCES.get("iax:" + device) || 0));
  await env.LICENCES.put("iax:" + device, String(cur + n));
  return cur + n;
}
__name(addAiPack, "addAiPack");

// src/admin.js
var DEV = /^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
var NOSTORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
async function adminAuth(req, env, safeEq2, hmacHex2) {
  const auth = req.headers.get("Authorization") || "";
  if (!env.STATS_KEY || !auth.startsWith("Bearer ")) return false;
  const ok = safeEq2(await hmacHex2("k", auth.slice(7).trim()), await hmacHex2("k", env.STATS_KEY));
  if (!ok) await new Promise((r) => setTimeout(r, 600));
  return ok;
}
__name(adminAuth, "adminAuth");
async function adminIssue(req, env, h) {
  const { PRICES: PRICES2, nextLicence: nextLicence2, signLicence: signLicence2, addPack: addPack2, iso: iso2, json: json2 } = h;
  const { device, plan, note } = await req.json().catch(() => ({}));
  const dev = String(device || "").trim().toUpperCase();
  const P = PRICES2[plan];
  if (!DEV.test(dev)) return json2({ error: "Code appareil invalide (format DG-XXXX-XXXX)" }, 400);
  if (!P) return json2({ error: "Offre inconnue" }, 400);
  const today = /* @__PURE__ */ new Date(), cleanNote = String(note || "").slice(0, 120);
  let out;
  if (P.aiPack) {
    const extra = await addAiPack(env, dev, P.aiPack);
    out = { kind: "pack", ai: true, device: dev, plan, label: P.label, amount: P.amount, n: P.aiPack, extra };
  } else if (P.pack) {
    const extra = await addPack2(env, dev, P.pack);
    out = { kind: "pack", device: dev, plan, label: P.label, amount: P.amount, extra };
  } else {
    const payload = await nextLicence2(env, dev, P, plan, today), code = await signLicence2(env, payload);
    await env.LICENCES.put("lic:" + dev, code);
    await env.LICENCES.put("end:" + dev, payload.e, { metadata: { e: payload.e } });
    if (payload.pe) await env.LICENCES.put("endp:" + dev, payload.pe, { metadata: { e: payload.pe } });
    out = { kind: "licence", device: dev, plan, label: P.label, amount: P.amount, code, e: payload.e, pe: payload.pe || null };
  }
  await env.LICENCES.put("sale:" + today.toISOString() + ":" + dev, "1", {
    metadata: { d: dev, p: plan, a: P.amount, e: out.e || "", pe: out.pe || "", x: out.extra || 0, n: cleanNote, t: iso2(today) }
  });
  return json2(out);
}
__name(adminIssue, "adminIssue");
async function adminHistory(env, json2) {
  const keys = [];
  let cursor;
  do {
    const r = await env.LICENCES.list({ prefix: "sale:", cursor });
    keys.push(...r.keys);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  const sales = keys.map((k) => ({ at: k.name.slice(5, 29), ...k.metadata || {} })).sort((a, b) => a.at < b.at ? 1 : -1);
  const month = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  const monthTotal = sales.filter((s) => s.at.startsWith(month)).reduce((t, s) => t + (Number(s.a) || 0), 0);
  return json2({ sales: sales.slice(0, 60), count: sales.length, monthTotal, month, ai: await aiCost(env, month) });
}
/* Coût réel de DentaGest IA (compteurs « iau: » écrits par dentagest-ai-agent). Tarifs en $ par million de jetons,
   modifiables sans redéployer via les variables AI_PRICE_IN / AI_PRICE_AUDIO / AI_PRICE_CACHED / AI_PRICE_OUT / USD_DZD. */
async function aiCost(env, month) {
  const P = { i: Number(env.AI_PRICE_IN || 1.5), au: Number(env.AI_PRICE_AUDIO || 3), c: Number(env.AI_PRICE_CACHED || 0.15), o: Number(env.AI_PRICE_OUT || 7.5), ao: Number(env.AI_PRICE_AUDIO_OUT || 20) };
  const rate = Number(env.USD_DZD || 270);
  const da = (u) => Math.round(((u.i || 0) * P.i + (u.au || 0) * P.au + (u.c || 0) * P.c + (u.o || 0) * P.o + (u.ao || 0) * P.ao) / 1e6 * rate);
  const tot = JSON.parse(await env.LICENCES.get("iau:" + month) || "{}");
  const keys = (await env.LICENCES.list({ prefix: "iau:DG-" })).keys.filter((k) => k.name.endsWith(":" + month));
  const per = [];
  for (const k of keys.slice(0, 200)) {
    const u = JSON.parse(await env.LICENCES.get(k.name) || "{}");
    per.push({ d: k.name.split(":")[1], a: u.a || 0, n: u.n || 0, da: da(u) });
  }
  per.sort((x, y) => y.da - x.da);
  const cost = da(tot), actions = tot.a || 0;
  return { actions, calls: tot.n || 0, costDA: cost, perActionDA: actions ? Math.round(cost / actions * 10) / 10 : null, cabinets: per.length, top: per.slice(0, 10), prices: P, rate };
}
__name(aiCost, "aiCost");
__name(adminHistory, "adminHistory");
function adminPage() {
  return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8", ...NOSTORE } });
}
__name(adminPage, "adminPage");
var PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0A0A0A"><title>DentaGest DZ \u2014 codes</title>
<style>
:root{--bg:#0A0A0A;--s:#151515;--l:#2A2A2A;--t:#F3F3F3;--m:#9C9C9C;--ok:#3DBFA8;--bad:#F0786D}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--t);font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:640px;margin:0 auto;padding:20px 16px 48px;display:grid;gap:16px}h1{font-size:22px;margin:0}h2{font-size:16px;margin:0 0 10px}
.c{background:var(--s);border:1px solid var(--l);border-radius:16px;padding:16px}p.m,small{color:var(--m)}p.m{margin:0;font-size:13px}
label{display:grid;gap:6px;font-size:13px;color:var(--m)}input,textarea{font:inherit;padding:12px 14px;border-radius:12px;border:1px solid var(--l);background:#1E1E1E;color:#fff;width:100%}
input#dev{font:600 20px ui-monospace,Consolas,monospace;letter-spacing:2px;text-transform:uppercase}
button{font:inherit;font-weight:700;padding:12px 16px;border-radius:12px;border:0;cursor:pointer;background:#fff;color:#0A0A0A}button.sec{background:#1E1E1E;color:#fff;border:1px solid var(--l)}
button:disabled{opacity:.45;cursor:not-allowed}.plans{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.plans button{background:#1E1E1E;color:#fff;border:2px solid var(--l);display:grid;gap:2px;text-align:left;font-weight:600}.plans button b{font-size:17px}.plans button.on{border-color:#fff;background:#262626}
.plans button i{font-style:normal;font-size:11px;color:var(--ok);font-weight:700;letter-spacing:.04em}
.row{display:flex;gap:8px;flex-wrap:wrap}.err{color:var(--bad);margin:8px 0 0}.okk{color:var(--ok)}
textarea{font:13px ui-monospace,Consolas,monospace;min-height:84px;word-break:break-all}
table{width:100%;border-collapse:collapse;font-size:13px}td{padding:7px 4px;border-bottom:1px solid #222;vertical-align:top}td.n{text-align:right;white-space:nowrap}
.k{display:flex;justify-content:space-between;align-items:baseline}.k b{font-size:22px}[hidden]{display:none!important}
</style></head><body><main>
<h1>Codes d\u2019activation</h1>
<p class="m">Paiement BaridiMob re\xE7u \u2192 code appareil du client \u2192 offre \u2192 code \xE0 lui renvoyer. Le paiement par carte (Chargily) reste \xAB bient\xF4t disponible \xBB dans l\u2019application.</p>

<section class="c" id="login"><h2>Connexion</h2>
<label>Mot de passe (cl\xE9 STATS_KEY)<input type="password" id="key" autocomplete="current-password"></label>
<div class="row" style="margin-top:10px"><button id="go">Entrer</button></div><p class="err" id="lerr" hidden></p></section>

<section class="c" id="form" hidden><h2>Nouveau code</h2>
<label>Code appareil (dans l\u2019application : Abonnement \u2192 \xAB Code de cet appareil \xBB)<input id="dev" placeholder="DG-XXXX-XXXX" maxlength="12" autocomplete="off" inputmode="text"></label>
<p class="m" style="margin:12px 0 6px">Offre pay\xE9e</p>
<div class="plans" id="plans">
<button data-p="m"><span>Standard mensuel</span><b>2 000 DA</b></button>
<button data-p="y"><span>Standard annuel</span><b>20 000 DA</b></button>
<button data-p="pm"><i>PREMIUM</i><span>Premium mensuel</span><b>6 000 DA</b></button>
<button data-p="p3"><i>PREMIUM</i><span>Premium 3 mois</span><b>16 000 DA</b></button>
<button data-p="py"><i>PREMIUM</i><span>Premium annuel</span><b>55 000 DA</b></button>
<button data-p="ia100"><i>DENTAGEST IA</i><span>Pack +100 actions</span><b>1 200 DA</b></button>
<button data-p="ia300"><i>DENTAGEST IA</i><span>Pack +300 actions</span><b>3 000 DA</b></button>
</div>
<label style="margin-top:12px">Note (facultatif : cabinet, r\xE9f\xE9rence du re\xE7u)<input id="note" maxlength="120" autocomplete="off"></label>
<div class="row" style="margin-top:12px"><button id="issue" disabled>G\xE9n\xE9rer</button></div><p class="err" id="ierr" hidden></p></section>

<section class="c" id="res" hidden><h2 class="okk" id="rtitle">Code cr\xE9\xE9</h2><p class="m" id="rinfo"></p>
<textarea id="code" readonly hidden></textarea>
<div class="row" style="margin-top:10px"><button id="copy">Copier le message</button><a id="wa" target="_blank" rel="noopener"><button class="sec" type="button">Envoyer sur WhatsApp</button></a></div>
<p class="m" style="margin-top:10px">Le client peut aussi l\u2019activer sans copier : Abonnement \u2192 \xAB V\xE9rifier \xBB r\xE9cup\xE8re le code automatiquement.</p></section>

<section class="c" id="aic" hidden><div class="k"><h2>DentaGest IA \u2014 co\xFBt r\xE9el ce mois</h2></div><p class="m" id="aisum"></p><table><tbody id="airows"></tbody></table></section>

<section class="c" id="hist" hidden><div class="k"><h2>Ventes manuelles</h2><span><small id="mlabel"></small> <b id="mtotal"></b></span></div>
<table><tbody id="rows"></tbody></table></section>
</main><script>
const $=s=>document.querySelector(s),api=p=>location.origin+p,fmt=n=>Number(n).toLocaleString('fr-FR').replace(/\\u202f|\\u00a0/g,' ')+' DA';
const NAMES={m:'Standard mensuel',y:'Standard annuel',pm:'Premium mensuel',p3:'Premium 3 mois',py:'Premium annuel',pk20:'Pack +20 aper\xE7us',ia100:'Pack +100 actions IA',ia300:'Pack +300 actions IA'};
const frd=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
let KEY='',PLAN='';try{KEY=sessionStorage.getItem('dgk')||''}catch(e){}
async function call(p,body){const r=await fetch(api(p),{method:'POST',headers:{'Authorization':'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));if(r.status===403){logout();throw new Error('Mot de passe refus\xE9')}if(!r.ok)throw new Error(j.error||('Erreur '+r.status));return j}
function logout(){KEY='';try{sessionStorage.removeItem('dgk')}catch(e){}$('#login').hidden=false;$('#form').hidden=$('#hist').hidden=$('#res').hidden=$('#aic').hidden=true}
async function enter(){const e=$('#lerr');e.hidden=true;try{await history();try{sessionStorage.setItem('dgk',KEY)}catch(x){}$('#login').hidden=true;$('#form').hidden=$('#hist').hidden=false;$('#dev').focus()}catch(err){e.textContent=err.message;e.hidden=false}}
async function history(){const j=await call('/admin/api/history');
 if(j.ai){const a=j.ai;$('#aic').hidden=false;$('#aisum').textContent=a.actions+' actions \xB7 '+a.calls+' appels Gemini \xB7 '+a.cabinets+' cabinet(s) \xB7 co\xFBt \u2248 '+fmt(a.costDA)+(a.perActionDA!=null?' \xB7 '+a.perActionDA+' DA par action':'')+' (1 $ = '+a.rate+' DA)';
  $('#airows').innerHTML=a.top.map(t=>'<tr><td>'+t.d+'</td><td>'+t.a+' actions<br><small>'+t.n+' appels</small></td><td class="n">'+fmt(t.da)+'</td></tr>').join('')}$('#mlabel').textContent='Ce mois ('+j.month.slice(5)+'/'+j.month.slice(0,4)+') :';$('#mtotal').textContent=fmt(j.monthTotal);
 $('#rows').innerHTML=j.sales.map(s=>'<tr><td>'+frd(s.at.slice(0,10))+'<br><small>'+s.d+'</small></td><td>'+(NAMES[s.p]||s.p)+(s.n?'<br><small>'+s.n.replace(/[<>&]/g,'')+'</small>':'')+'</td><td class="n">'+fmt(s.a)+'<br><small>'+(s.x?'+'+s.x+(/^ia/.test(s.p)?' actions':' aper\xE7us'):'\u2192 '+frd(s.pe||s.e))+'</small></td></tr>').join('')||'<tr><td><small>Aucune vente manuelle pour l\u2019instant.</small></td></tr>'}
function canIssue(){$('#issue').disabled=!(/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test($('#dev').value.trim().toUpperCase())&&PLAN)}
$('#go').onclick=()=>{KEY=$('#key').value.trim();if(KEY)enter()};$('#key').onkeydown=e=>{if(e.key==='Enter')$('#go').click()};
$('#dev').oninput=e=>{let v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(v.startsWith('DG'))v=v.slice(2);v=v.slice(0,8);e.target.value=v?'DG-'+v.slice(0,4)+(v.length>4?'-'+v.slice(4):''):'';canIssue()};
$('#plans').onclick=e=>{const b=e.target.closest('button');if(!b)return;PLAN=b.dataset.p;document.querySelectorAll('#plans button').forEach(x=>x.classList.toggle('on',x===b));canIssue()};
let MSG='';
$('#issue').onclick=async()=>{const e=$('#ierr');e.hidden=true;const btn=$('#issue');btn.disabled=true;btn.textContent='\u2026';
 try{const j=await call('/admin/api/issue',{device:$('#dev').value.trim(),plan:PLAN,note:$('#note').value.trim()});
  if(j.kind==='pack'&&j.ai){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.n+' actions DentaGest IA ajout\xE9es (solde des packs : '+j.extra+'). Rien \xE0 envoyer : elles sont disponibles tout de suite.';$('#code').hidden=true;
   MSG='Bonjour, votre pack de '+j.n+' actions DentaGest IA a \xE9t\xE9 ajout\xE9 \xE0 DentaGest DZ (appareil '+j.device+'). Bonne utilisation !'}
  else if(j.kind==='pack'){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.extra+' aper\xE7us Sourire IA suppl\xE9mentaires. Rien \xE0 envoyer : ils apparaissent dans l\u2019application.';$('#code').hidden=true;
   MSG='Bonjour, votre pack de 20 aper\xE7us Sourire IA a \xE9t\xE9 ajout\xE9 \xE0 DentaGest DZ (appareil '+j.device+'). Bonne utilisation !'}
  else{$('#rtitle').textContent='Code cr\xE9\xE9';$('#rinfo').textContent=j.device+' \xB7 '+j.label+' \xB7 DentaGest actif jusqu\u2019au '+frd(j.e)+(j.pe?' \xB7 Premium jusqu\u2019au '+frd(j.pe):'');$('#code').hidden=false;$('#code').value=j.code;
   MSG='Bonjour, merci pour votre paiement. Votre code d\u2019activation DentaGest DZ ('+j.label+', jusqu\u2019au '+frd(j.pe||j.e)+') :\\n\\n'+j.code+'\\n\\nDans l\u2019application : Abonnement \u2192 collez le code \u2192 Activer.'}
  $('#wa').href='https://wa.me/?text='+encodeURIComponent(MSG);$('#res').hidden=false;$('#res').scrollIntoView({behavior:'smooth'});history()}
 catch(err){e.textContent=err.message;e.hidden=false}finally{btn.textContent='G\xE9n\xE9rer';canIssue()}};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(MSG);$('#copy').textContent='Copi\xE9 \u2713';setTimeout(()=>$('#copy').textContent='Copier le message',1500)}catch(e){$('#code').hidden=false;$('#code').select()}};
if(KEY)enter();
<\/script></body></html>`;

// src/worker.js
var PRICES = {
  m: { amount: 2e3, months: 1, label: "Mensuel" },
  y: { amount: 2e4, months: 12, label: "Annuel" },
  pm: { amount: 6e3, months: 1, label: "Premium mensuel", premium: true },
  p3: { amount: 16e3, months: 3, label: "Premium 3 mois", premium: true },
  py: { amount: 55e3, months: 12, label: "Premium annuel", premium: true },
  // packs DentaGest IA : actions en plus des 300 du mois, sans expiration (compteur iax:<appareil>, lu par dentagest-ai-agent).
  // Coût Gemini max ≈ 7 DA par action (plafond d'appels côté agent).
  ia100: { amount: 1200, aiPack: 100, label: "Pack +100 actions DentaGest IA" },
  ia300: { amount: 3e3, aiPack: 300, label: "Pack +300 actions DentaGest IA" },
  // one-time pack: +20 Sourire IA previews (no licence change). Cost ≈ 405 DA at fal prices.
  pk20: { amount: 700, pack: 20, label: "Pack +20 aper\xE7us Sourire IA" }
};
var DEV2 = /^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
var cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
var json = /* @__PURE__ */ __name((o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } }), "json");
var page = /* @__PURE__ */ __name((t, m) => new Response(
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0A0A0A;color:#fff;font:16px system-ui;text-align:center;padding:24px"><div><h1 style="font-size:24px">' + t + '</h1><p style="color:#bbb">' + m + "</p></div>",
  { headers: { "Content-Type": "text/html; charset=utf-8" } }
), "page");
var b64u = /* @__PURE__ */ __name((b) => {
  let s = "";
  const u = new Uint8Array(b);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}, "b64u");
var iso = /* @__PURE__ */ __name((d) => d.toISOString().slice(0, 10), "iso");
function addMonths(d, n) {
  const x = new Date(d);
  const day = x.getUTCDate();
  x.setUTCMonth(x.getUTCMonth() + n);
  if (x.getUTCDate() < day) x.setUTCDate(0);
  return x;
}
__name(addMonths, "addMonths");
async function hmacHex(secret, body) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(hmacHex, "hmacHex");
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
__name(safeEq, "safeEq");
async function signLicence(env, payload) {
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.LICENCE_PRIVATE_JWK), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const data = b64u(new TextEncoder().encode(JSON.stringify(payload)));
  return data + "." + b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(data)));
}
__name(signLicence, "signLicence");
var dayStart = /* @__PURE__ */ __name((s) => /* @__PURE__ */ new Date(s + "T12:00:00Z"), "dayStart");
async function nextLicence(env, device, P, plan, today) {
  const prevEnd = await env.LICENCES.get("end:" + device), prevPrem = await env.LICENCES.get("endp:" + device), from = /* @__PURE__ */ __name((d) => d && dayStart(d) > today ? dayStart(d) : today, "from");
  let e, pe;
  if (P.premium) {
    pe = iso(addMonths(from(prevPrem), P.months));
    e = prevEnd && prevEnd > pe ? prevEnd : pe;
  } else {
    e = iso(addMonths(from(prevEnd), P.months));
    if (prevPrem && dayStart(prevPrem) >= today) pe = prevPrem;
  }
  const payload = { d: device, e, p: plan, i: iso(today) };
  if (pe) payload.pe = pe;
  return payload;
}
__name(nextLicence, "nextLicence");
async function listAll(kv, prefix) {
  const out = [];
  let cursor;
  do {
    const r = await kv.list({ prefix, cursor });
    out.push(...r.keys);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}
__name(listAll, "listAll");
var TRIAL_DAYS = 7;
async function stats(env) {
  const today = /* @__PURE__ */ new Date(), td = iso(today), since = /* @__PURE__ */ __name((d) => Math.floor((Date.parse(td + "T00:00:00Z") - Date.parse(d + "T00:00:00Z")) / 864e5), "since");
  const [trials, lics, ends] = await Promise.all([listAll(env.LICENCES, "trial:"), listAll(env.LICENCES, "lic:"), listAll(env.LICENCES, "end:")]);
  const paying = new Set(lics.map((k) => k.name.slice(4)));
  const endOf = /* @__PURE__ */ __name(async (k) => k.metadata && k.metadata.e || await env.LICENCES.get(k.name), "endOf");
  const endDates = await Promise.all(ends.map(endOf));
  const activeSubs = endDates.filter((e) => e && e >= td).length;
  const perDay = {};
  let active = 0;
  for (const k of trials) {
    const d = k.metadata && k.metadata.d || "?";
    perDay[d] = (perDay[d] || 0) + 1;
    const dev = k.name.slice(6);
    if (d !== "?" && since(d) < TRIAL_DAYS && !paying.has(dev)) active++;
  }
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = iso(new Date(today.getTime() - i * 864e5));
    days.push({ date: d, trials: perDay[d] || 0 });
  }
  const convertedTrials = trials.filter((k) => paying.has(k.name.slice(6))).length;
  return {
    date: td,
    totalTrials: trials.length,
    activeTrials: active,
    payingDevices: paying.size,
    activeSubscriptions: activeSubs,
    conversion: trials.length ? Math.round(convertedTrials / trials.length * 1e3) / 10 : 0,
    last30Days: days
  };
}
__name(stats, "stats");
var esc = /* @__PURE__ */ __name((s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), "esc");
var NOSTORE2 = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
var statsShell = /* @__PURE__ */ __name((body) => new Response(
  '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>DentaGest DZ \u2014 statistiques</title><style>body{margin:0;background:#0A0A0A;color:#F3F3F3;font:15px/1.45 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:24px 16px;display:grid;gap:16px}h1{font-size:22px;margin:0}.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.c{background:#151515;border:1px solid #2A2A2A;border-radius:14px;padding:14px}.c span{color:#9C9C9C;font-size:12.5px}.c b{display:block;font-size:26px;margin-top:2px}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:4px 6px;border-bottom:1px solid #222}td.n{text-align:right;width:40px}.bar{height:10px;background:#3DBFA8;border-radius:4px}input,button{font:inherit;padding:11px 14px;border-radius:10px;border:1px solid #2A2A2A;background:#1E1E1E;color:#fff}button{background:#fff;color:#0A0A0A;font-weight:700;border:0;cursor:pointer}form{display:flex;gap:8px;flex-wrap:wrap}input{flex:1;min-width:200px}p.m{color:#9C9C9C;margin:0;font-size:13px}</style><main>' + body + "</main></html>",
  { headers: { "Content-Type": "text/html; charset=utf-8", ...NOSTORE2 } }
), "statsShell");
var statsForm = /* @__PURE__ */ __name((err) => statsShell(
  "<h1>Statistiques DentaGest DZ</h1>" + (err ? '<p style="color:#F0786D">' + err + "</p>" : "") + '<form method="post" action="/stats"><input type="password" name="key" placeholder="Cl\xE9 d\u2019acc\xE8s" autocomplete="current-password" required autofocus><button>Voir</button></form>'
), "statsForm");
function statsPage(s) {
  const max = Math.max(1, ...s.last30Days.map((d) => d.trials));
  const card = /* @__PURE__ */ __name((l, v) => '<div class="c"><span>' + l + "</span><b>" + esc(v) + "</b></div>", "card");
  return statsShell(
    '<h1>Statistiques DentaGest DZ</h1><p class="m">Au ' + esc(s.date) + ' \u2014 donn\xE9es anonymes (code appareil uniquement).</p><div class="k">' + card("Essais au total", s.totalTrials) + card("Essais en cours (" + TRIAL_DAYS + " j)", s.activeTrials) + card("Appareils payants", s.payingDevices) + card("Abonnements actifs", s.activeSubscriptions) + card("Conversion essai \u2192 payant", s.conversion + " %") + '</div><div class="c"><span>Nouveaux essais par jour (30 derniers jours)</span><table>' + s.last30Days.slice().reverse().map((d) => "<tr><td>" + esc(d.date) + '</td><td><div class="bar" style="width:' + (d.trials / max * 100).toFixed(1) + '%"></div></td><td class="n">' + d.trials + "</td></tr>").join("") + '</table></div><p class="m">\xAB Appareils payants \xBB compte les paiements par carte (Chargily) et les codes cr\xE9\xE9s avec le g\xE9n\xE9rateur <a href="/admin" style="color:#fff">/admin</a>. Les codes faits avec l\u2019ancien g\xE9n\xE9rateur hors ligne ne sont pas compt\xE9s.</p>'
  );
}
__name(statsPage, "statsPage");

// ---- parrainage : 1 mois offert au parrain quand le cabinet invité paie ----
var REFC = /^[0-9A-F]{6}$/;
async function refCode(env, device) {
  const have = await env.LICENCES.get("refd:" + device);
  if (have) return have;
  for (let i = 0; i < 8; i++) {
    const c = (await hmacHex(env.STATS_KEY || "dentagest-ref", "ref:" + i + ":" + device)).slice(0, 6).toUpperCase();
    const owner = await env.LICENCES.get("refc:" + c);
    if (!owner || owner === device) {
      await env.LICENCES.put("refc:" + c, device);
      await env.LICENCES.put("refd:" + device, c);
      return c;
    }
  }
  throw new Error("ref collision");
}
__name(refCode, "refCode");
var refInc = /* @__PURE__ */ __name(async (env, k) => {
  const n = (parseInt(await env.LICENCES.get(k) || "0", 10) || 0) + 1;
  await env.LICENCES.put(k, String(n));
  return n;
}, "refInc");
async function refAttach(env, device, code) {
  code = String(code || "").trim().toUpperCase();
  if (!REFC.test(code)) return false;
  const owner = await env.LICENCES.get("refc:" + code);
  if (!owner || owner === device || await env.LICENCES.get("refby:" + device)) return false;
  await env.LICENCES.put("refby:" + device, owner, { metadata: { c: code, at: iso(/* @__PURE__ */ new Date()) } });
  await refInc(env, "refn:" + owner);
  return true;
}
__name(refAttach, "refAttach");
async function refReward(env, device) {
  const owner = await env.LICENCES.get("refby:" + device);
  if (!owner || await env.LICENCES.get("refdone:" + device)) return null;
  await env.LICENCES.put("refdone:" + device, iso(/* @__PURE__ */ new Date()));
  const today = /* @__PURE__ */ new Date(), prem = await env.LICENCES.get("endp:" + owner), plan = prem && dayStart(prem) >= today ? "pm" : "m", P = PRICES[plan];
  const payload = await nextLicence(env, owner, P, plan, today), code = await signLicence(env, payload);
  await env.LICENCES.put("lic:" + owner, code);
  await env.LICENCES.put("end:" + owner, payload.e, { metadata: { e: payload.e } });
  if (payload.pe) await env.LICENCES.put("endp:" + owner, payload.pe, { metadata: { e: payload.pe } });
  await refInc(env, "refr:" + owner);
  await env.LICENCES.put("sale:" + today.toISOString() + ":" + owner, "1", {
    metadata: { d: owner, p: plan, a: 0, e: payload.e, pe: payload.pe || "", x: 0, n: "Parrainage : " + device, t: iso(today) }
  });
  return payload;
}
__name(refReward, "refReward");
var api = /* @__PURE__ */ __name((env) => env.CHARGILY_MODE === "live" ? "https://pay.chargily.net/api/v2" : "https://pay.chargily.net/test/api/v2", "api");
var worker_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try {
      if (path === "/checkout" && req.method === "POST") {
        if (!env.CHARGILY_SECRET) return json({ error: "Paiement par carte pas encore activ\xE9" }, 503);
        const { device, plan } = await req.json().catch(() => ({}));
        const P = PRICES[plan];
        if (!DEV2.test(device || "") || !P) return json({ error: "Demande invalide" }, 400);
        const r = await fetch(api(env) + "/checkouts", {
          method: "POST",
          headers: { Authorization: "Bearer " + env.CHARGILY_SECRET, "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: P.amount,
            currency: "dzd",
            locale: "fr",
            success_url: url.origin + "/ok",
            failure_url: url.origin + "/echec",
            webhook_endpoint: url.origin + "/webhook",
            description: "DentaGest DZ \u2014 " + P.label + " \u2014 " + device,
            metadata: { device, plan }
          })
        });
        const co = await r.json().catch(() => ({}));
        if (!r.ok || !co.checkout_url) return json({ error: "Chargily indisponible" }, 502);
        await env.LICENCES.put("co:" + co.id, JSON.stringify({ device, plan, at: Date.now() }), { expirationTtl: 60 * 60 * 24 * 7 });
        return json({ url: co.checkout_url });
      }
      if (path === "/webhook" && req.method === "POST") {
        if (!env.CHARGILY_SECRET) return new Response("not configured", { status: 503 });
        const raw = await req.text(), sig = req.headers.get("signature");
        if (!sig) return new Response("missing signature", { status: 400 });
        if (!safeEq(await hmacHex(env.CHARGILY_SECRET, raw), sig)) return new Response("bad signature", { status: 403 });
        const ev = JSON.parse(raw);
        if (ev.type !== "checkout.paid") return new Response("ok");
        const co = ev.data || {};
        if (await env.LICENCES.get("done:" + co.id)) return new Response("ok");
        const meta = JSON.parse(await env.LICENCES.get("co:" + co.id) || "null") || co.metadata || {};
        const P = PRICES[meta.plan];
        if (!P || !DEV2.test(meta.device || "") || Number(co.amount) < P.amount) return new Response("ignored");
        if (P.aiPack || P.pack) {
          if (P.aiPack) await addAiPack(env, meta.device, P.aiPack);
          else await addPack(env, meta.device, P.pack);
          await env.LICENCES.put("done:" + co.id, iso(/* @__PURE__ */ new Date()));
          return new Response("ok");
        }
        const today = /* @__PURE__ */ new Date(), payload = await nextLicence(env, meta.device, P, meta.plan, today), code = await signLicence(env, payload);
        await env.LICENCES.put("lic:" + meta.device, code);
        await env.LICENCES.put("end:" + meta.device, payload.e, { metadata: { e: payload.e } });
        if (payload.pe) await env.LICENCES.put("endp:" + meta.device, payload.pe, { metadata: { e: payload.pe } });
        await env.LICENCES.put("done:" + co.id, iso(today));
        try { await refReward(env, meta.device); } catch (e) { console.error("parrainage", e); }
        return new Response("ok");
      }
      if (path === "/ai/smile" && req.method === "POST") {
        const origin = req.headers.get("Origin") || "";
        const allowed = (env.APP_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
        if (allowed.length && origin && !allowed.includes(origin)) return json({ error: "Origine non autoris\xE9e" }, 403);
        return handleSmile(req, env, json);
      }
      if (path === "/ai/quota" && req.method === "POST") return handleQuota(req, env, json);
      if (path === "/admin" && req.method === "GET") return adminPage();
      if (path === "/admin/api/issue" && req.method === "POST") {
        if (!await adminAuth(req, env, safeEq, hmacHex)) return json({ error: "Non autoris\xE9" }, 403);
        const body = await req.clone().json().catch(() => ({})), res = await adminIssue(req, env, { PRICES, nextLicence, signLicence, addPack, iso, json });
        if (res.status === 200 && PRICES[body.plan] && !PRICES[body.plan].pack && !PRICES[body.plan].aiPack) {
          try { await refReward(env, String(body.device || "").trim().toUpperCase()); } catch (e) { console.error("parrainage", e); }
        }
        return res;
      }
      if (path === "/admin/api/history" && req.method === "POST") {
        if (!await adminAuth(req, env, safeEq, hmacHex)) return json({ error: "Non autoris\xE9" }, 403);
        return adminHistory(env, json);
      }
      if (path === "/admin/pack" && req.method === "POST") {
        const auth = req.headers.get("Authorization") || "";
        if (!env.STATS_KEY || !auth.startsWith("Bearer ") || !safeEq(await hmacHex("k", auth.slice(7).trim()), await hmacHex("k", env.STATS_KEY)))
          return json({ error: "Non autoris\xE9" }, 403);
        const { device, n } = await req.json().catch(() => ({}));
        const k = Number(n) || 20;
        if (!DEV2.test(device || "") || k < 1 || k > 200) return json({ error: "Demande invalide" }, 400);
        return json({ ok: true, device, extra: await addPack(env, device, k) });
      }
      if (path === "/licence" && req.method === "GET") {
        const d = url.searchParams.get("device") || "";
        if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
        const code = await env.LICENCES.get("lic:" + d);
        return code ? json({ code }) : json({ pending: true }, 404);
      }
      if (path === "/ref" && req.method === "POST") {
        const { device } = await req.json().catch(() => ({}));
        if (!DEV2.test(device || "")) return json({ error: "Appareil invalide" }, 400);
        const code = await refCode(env, device), n = await env.LICENCES.get("refn:" + device), rw = await env.LICENCES.get("refr:" + device);
        return json({ code, invited: parseInt(n || "0", 10) || 0, rewarded: parseInt(rw || "0", 10) || 0 });
      }
      if (path === "/trial" && req.method === "POST") {
        const { device, date, ref } = await req.json().catch(() => ({}));
        if (!DEV2.test(device || "")) return json({ error: "Appareil invalide" }, 400);
        const k = "trial:" + device;
        if (await env.LICENCES.get(k)) return json({ ok: true, known: true });
        if (ref) {
          try { await refAttach(env, device, ref); } catch (e) { console.error("parrainage", e); }
        }
        const d = iso(/* @__PURE__ */ new Date()), c = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? date : "";
        await env.LICENCES.put(k, d, { metadata: { d, c } });
        return json({ ok: true });
      }
      if (path === "/stats") {
        if (!env.STATS_KEY) return new Response("Statistiques non configur\xE9es", { status: 503, headers: NOSTORE2 });
        let key = "";
        const auth = req.headers.get("Authorization") || "";
        if (auth.startsWith("Bearer ")) key = auth.slice(7).trim();
        else if (req.method === "POST") {
          const f = await req.formData().catch(() => null);
          key = f ? String(f.get("key") || "").trim() : "";
        }
        if (!key) return req.method === "GET" && !auth ? statsForm("") : statsForm("Cl\xE9 manquante.");
        if (!safeEq(await hmacHex("k", key), await hmacHex("k", env.STATS_KEY)))
          return auth ? new Response(JSON.stringify({ error: "Cl\xE9 invalide" }), { status: 403, headers: { "Content-Type": "application/json", ...NOSTORE2 } }) : statsForm("Cl\xE9 invalide.");
        const s = await stats(env);
        return auth ? new Response(JSON.stringify(s), { headers: { "Content-Type": "application/json", ...NOSTORE2 } }) : statsPage(s);
      }
      if (path === "/ok") return page("Paiement re\xE7u \u2713", "Retournez dans l\u2019application DentaGest DZ : votre abonnement s\u2019active automatiquement.");
      if (path === "/echec")
        return page("Paiement non abouti", "Aucun montant n\u2019a \xE9t\xE9 pr\xE9lev\xE9. Retournez dans l\u2019application pour r\xE9essayer ou payer par BaridiMob.");
      return json({ service: "DentaGest DZ paiement", ok: true, cards: !!env.CHARGILY_SECRET, mode: env.CHARGILY_MODE || "test" });
    } catch (e) {
      return json({ error: "Erreur serveur" }, 500);
    }
  }
};
export {
  worker_default as default
};