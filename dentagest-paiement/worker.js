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
  /* depuis le 2 déc. 2026 : Gemini image (plus de fal.ai). Le masque n'est plus nécessaire : la consigne protège le reste du visage. */
  const out = await gemImage(env, prompt(body.shade) + " Edit only the teeth of this photo; keep the lips, gums, skin, face, framing and lighting exactly identical. Photorealistic, no text, no watermark.", [body.image]);
  return [out];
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
  const crc = P.aiPack || P.pack || P.vidPack ? null : await crOf(env, dev), amount = crPrice(P, plan, crc);
  let out;
  if (P.vidPack) {
    const extra = await addVidPack(env, dev, P.vidPack, P.vidTier);
    out = { kind: "pack", vid: true, device: dev, plan, label: P.label, amount: P.amount, n: P.vidPack, extra };
  } else if (P.aiPack) {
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
    out = { kind: "licence", device: dev, plan, label: P.label, amount, code, e: payload.e, pe: payload.pe || null };
    if (P.creator) await env.LICENCES.put("iaq:" + dev, String(P.aiCap));
    else {
      await env.LICENCES.delete("iaq:" + dev);
      if (crc) out.creator = await crReward(env, dev, plan, amount);
    }
  }
  await env.LICENCES.put("sale:" + today.toISOString() + ":" + dev, "1", {
    metadata: { d: dev, p: plan, a: amount, e: out.e || "", pe: out.pe || "", x: out.extra || 0, n: cleanNote + (crc ? (cleanNote ? " · " : "") + "Code " + crc : ""), t: iso2(today) }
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
  const ai = await aiCost(env, month);
  let dep = null;
  try { dep = await depositCalc(env, month, ai, sales); } catch (e) { console.error("dep", e); }
  return json2({ sales: sales.slice(0, 60), count: sales.length, monthTotal, month, ai, dep });
}
/* Dépôts à prévoir sur Google Gemini, en $ : vidéos IA (Omni) + images IA (Nouveau sourire, portrait) d'un côté, DentaGest IA de l'autre (fal.ai retiré le 2 déc. 2026).
   Coûts unitaires modifiables sans redéployer : IMG_USD (image), VC_USD (par crédit vidéo), GEM_ACTION_USD (sinon coût réel mesuré), AI_QUOTA_MONTH, SR_QUOTA_MONTH. */
async function depositCalc(env, month, ai, sales) {
  const rate = Number(env.USD_DZD || 270), today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const listAll = async (prefix) => { const out = []; let cursor; do { const r = await env.LICENCES.list({ prefix, cursor }); out.push(...r.keys); cursor = r.list_complete ? null : r.cursor; } while (cursor && out.length < 2000); return out; };
  const premiums = (await listAll("endp:")).filter((k) => String(k.metadata && k.metadata.e || "") >= today).length;
  const sumVals = async (prefix) => { let t = 0; for (const k of (await listAll(prefix)).slice(0, 400)) t += Math.max(0, Number(await env.LICENCES.get(k.name) || 0)); return t; };
  const vidLeft = await sumVals("vc:DG-") + 20 * await sumVals("vid:DG-"), srLeft = await sumVals("qx:DG-"), iaLeft = await sumVals("iax:DG-");
  const srU = Number(env.IMG_USD || 0.04), vidU = Number(env.VC_USD || 0.021);
  const gemU = Number(env.GEM_ACTION_USD) || (ai && ai.perActionDA ? ai.perActionDA / rate : 7 / rate);
  const aiQ = Number(env.AI_QUOTA_MONTH || 500), srQ = Number(env.SR_QUOTA_MONTH || 30);
  const used = premiums ? Math.min(1, (ai && ai.actions || 0) / (premiums * aiQ)) : 0;
  const newPrem = sales.filter((x) => x.at.startsWith(month) && /^p(m|3|y)$/.test(x.p || "")).length;
  return { rate, premiums, newPrem, used: Math.round(used * 100), vidLeft, srLeft, iaLeft, unit: { sr: srU, vid: vidU, gem: Math.round(gemU * 10000) / 10000 }, quota: { ai: aiQ, sr: srQ },
    links: { fal: "https://aistudio.google.com/usage", gemini: "https://aistudio.google.com/usage", geminiBilling: "https://console.cloud.google.com/billing" } };
}
__name(depositCalc, "depositCalc");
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
<button data-p="s3"><span>Standard 3 mois</span><b>5 400 DA</b></button>
<button data-p="y"><span>Standard annuel</span><b>20 000 DA</b></button>
<button data-p="pm"><i>PREMIUM</i><span>Premium mensuel</span><b>7 000 DA</b></button>
<button data-p="p3"><i>PREMIUM</i><span>Premium 3 mois</span><b>19 000 DA</b></button>
<button data-p="py"><i>PREMIUM</i><span>Premium annuel</span><b>70 000 DA</b></button>
<button data-p="cr" style="grid-column:1/-1"><i>CR\xC9ATEUR DE CONTENU \xB7 GRATUIT</i><span>Licence cr\xE9ateur : tout Premium 1 mois, 10 actions IA</span><b>0 DA</b></button>
<button data-p="ia100"><i>DENTAGEST IA</i><span>Pack +100 actions</span><b>1 200 DA</b></button>
<button data-p="ia300"><i>DENTAGEST IA</i><span>Pack +300 actions</span><b>3 000 DA</b></button>
<button data-p="vr50"><i>VID\xC9OS IA</i><span>Recharge 50 cr\xE9dits</span><b>1 500 DA</b></button>
<button data-p="vdec"><i>VID\xC9OS IA \xB7 1 MOIS</i><span>D\xE9couverte 100 cr\xE9dits</span><b>2 500 DA</b></button>
<button data-p="vpro"><i>VID\xC9OS IA \xB7 1 MOIS</i><span>Cabinet Pro 260 cr. + 1080p</span><b>5 500 DA</b></button>
<button data-p="vvip"><i>VID\xC9OS IA \xB7 1 MOIS</i><span>Clinique VIP 600 cr.</span><b>11 000 DA</b></button>
</div>
<p class="m" id="quote" style="margin-top:10px" hidden></p>
<label style="margin-top:12px">Note (facultatif : cabinet, r\xE9f\xE9rence du re\xE7u)<input id="note" maxlength="120" autocomplete="off"></label>
<div class="row" style="margin-top:12px"><button id="issue" disabled>G\xE9n\xE9rer</button></div><p class="err" id="ierr" hidden></p></section>

<section class="c" id="res" hidden><h2 class="okk" id="rtitle">Code cr\xE9\xE9</h2><p class="m" id="rinfo"></p>
<textarea id="code" readonly hidden></textarea>
<div class="row" style="margin-top:10px"><button id="copy">Copier le message</button><a id="wa" target="_blank" rel="noopener"><button class="sec" type="button">Envoyer sur WhatsApp</button></a></div>
<p class="m" style="margin-top:10px">Le client peut aussi l\u2019activer sans copier : Abonnement \u2192 \xAB V\xE9rifier \xBB r\xE9cup\xE8re le code automatiquement.</p></section>

<section class="c" id="aic" hidden><div class="k"><h2>DentaGest IA \u2014 co\xFBt r\xE9el ce mois</h2></div><p class="m" id="aisum"></p><table><tbody id="airows"></tbody></table></section>

<section class="c" id="dep" hidden><div class="k"><h2>D\xE9p\xF4ts IA \xE0 pr\xE9voir (30 jours)</h2></div><p class="m" id="depsum"></p><div class="row" style="gap:10px;flex-wrap:wrap"><label class="m">Taux d\u2019utilisation pr\xE9vu <input id="depu" type="number" min="5" max="100" step="5" style="width:70px"> %</label><label class="m">Nouveaux Premium \xE0 ajouter <input id="depn" type="number" min="0" value="0" style="width:70px"></label><label class="m">1 $ = <input id="depr" type="number" min="100" style="width:80px"> DA</label></div><table><tbody id="deprows"></tbody></table><p class="m" id="deplinks"></p></section>
<section class="c" id="crs" hidden><div class="k"><h2>Cr\xE9ateurs (codes promo)</h2></div>
<p class="m">Remise dentiste : \u221210 % Standard, \u22125 % Premium (1er abonnement, pas les packs). Commission : 400 / 1 100 / 4 000 DA (Standard mois / 3 mois / an), 1 200 / 3 000 / 10 000 DA (Premium ; annuel en 5 000 + 5 000 apr\xE8s 90 jours).</p>
<div class="row" style="margin:10px 0"><input id="crcode" placeholder="CODE (ex. NOUR)" maxlength="16" style="flex:1;min-width:120px;text-transform:uppercase"><input id="crname" placeholder="Nom du cr\xE9ateur" maxlength="60" style="flex:2;min-width:160px"><input id="crcontact" placeholder="WhatsApp / RIP pour le versement" maxlength="120" style="flex:3;min-width:200px"><select id="crfreq" style="font:inherit;padding:12px;border-radius:12px;border:1px solid var(--l);background:#1E1E1E;color:#fff"><option value="m">Versement mensuel</option><option value="s">Versement hebdomadaire</option></select><button id="crsave">Cr\xE9er</button></div><p class="err" id="crerr" hidden></p>
<table><tbody id="crrows"></tbody></table></section>

<section class="c" id="hist" hidden><div class="k"><h2>Ventes manuelles</h2><span><small id="mlabel"></small> <b id="mtotal"></b></span></div>
<table><tbody id="rows"></tbody></table></section>
</main><script>
const $=s=>document.querySelector(s),api=p=>location.origin+p,fmt=n=>Number(n).toLocaleString('fr-FR').replace(/\\u202f|\\u00a0/g,' ')+' DA';
const NAMES={cr:'Licence cr\xE9ateur (10 actions IA)',m:'Standard mensuel',s3:'Standard 3 mois',y:'Standard annuel',pm:'Premium mensuel',p3:'Premium 3 mois',py:'Premium annuel',pk20:'Pack +20 aper\xE7us',ia100:'Pack +100 actions IA',ia300:'Pack +300 actions IA'};
const frd=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
let KEY='',PLAN='';try{KEY=sessionStorage.getItem('dgk')||''}catch(e){}
async function call(p,body){const r=await fetch(api(p),{method:'POST',headers:{'Authorization':'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));if(r.status===403){logout();throw new Error('Mot de passe refus\xE9')}if(!r.ok)throw new Error(j.error||('Erreur '+r.status));return j}
function logout(){KEY='';try{sessionStorage.removeItem('dgk')}catch(e){}$('#login').hidden=false;$('#form').hidden=$('#hist').hidden=$('#res').hidden=$('#aic').hidden=$('#crs').hidden=true}
async function enter(){const e=$('#lerr');e.hidden=true;try{await history();try{sessionStorage.setItem('dgk',KEY)}catch(x){}$('#login').hidden=true;$('#form').hidden=$('#hist').hidden=$('#crs').hidden=false;crs();$('#dev').focus()}catch(err){e.textContent=err.message;e.hidden=false}}
async function history(){const j=await call('/admin/api/history');
 if(j.ai){const a=j.ai;$('#aic').hidden=false;$('#aisum').textContent=a.actions+' actions \xB7 '+a.calls+' appels Gemini \xB7 '+a.cabinets+' cabinet(s) \xB7 co\xFBt \u2248 '+fmt(a.costDA)+(a.perActionDA!=null?' \xB7 '+a.perActionDA+' DA par action':'')+' (1 $ = '+a.rate+' DA)';
  if(j.dep){DEP=j.dep;$('#dep').hidden=false;if(!$('#depu').value)$('#depu').value=Math.max(30,DEP.used);if(!$('#depr').value)$('#depr').value=DEP.rate;depCalc()}
 $('#airows').innerHTML=a.top.map(t=>'<tr><td>'+t.d+'</td><td>'+t.a+' actions<br><small>'+t.n+' appels</small></td><td class="n">'+fmt(t.da)+'</td></tr>').join('')}$('#mlabel').textContent='Ce mois ('+j.month.slice(5)+'/'+j.month.slice(0,4)+') :';$('#mtotal').textContent=fmt(j.monthTotal);
 $('#rows').innerHTML=j.sales.map(s=>'<tr><td>'+frd(s.at.slice(0,10))+'<br><small>'+s.d+'</small></td><td>'+(NAMES[s.p]||s.p)+(s.n?'<br><small>'+s.n.replace(/[<>&]/g,'')+'</small>':'')+'</td><td class="n">'+fmt(s.a)+'<br><small>'+(s.x?'+'+s.x+(/^ia/.test(s.p)?' actions':' aper\xE7us'):'\u2192 '+frd(s.pe||s.e))+'</small></td></tr>').join('')||'<tr><td><small>Aucune vente manuelle pour l\u2019instant.</small></td></tr>'}
function canIssue(){const ok=/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test($('#dev').value.trim().toUpperCase())&&PLAN;$('#issue').disabled=!ok;const q=$('#quote');if(!ok){q.hidden=true;return}
 call('/admin/api/cr-quote',{device:$('#dev').value.trim(),plan:PLAN}).then(j=>{q.hidden=false;q.innerHTML=j.code?'Code cr\xE9ateur <b>'+j.code+'</b> : montant attendu <b>'+fmt(j.amount)+'</b> (au lieu de '+fmt(j.base)+'). La commission est enregistr\xE9e \xE0 la g\xE9n\xE9ration.':'Montant attendu : <b>'+fmt(j.amount)+'</b>'}).catch(()=>{q.hidden=true})}
const esc2=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
async function crs(){const j=await call('/admin/api/cr-list');
 $('#crrows').innerHTML=j.creators.map(c=>{const priv=location.origin+'/createur?c='+c.code+'&k='+c.token,pub='https://dentagestdz.com/decouvrir?ref='+c.code;
  return '<tr><td><b>'+c.code+'</b>'+(c.off?' <small>(d\xE9sactiv\xE9)</small>':'')+'<br><small>'+esc2(c.name)+(c.contact?' \xB7 '+esc2(c.contact):'')+' \xB7 '+(c.freq==='s'?'chaque semaine':'chaque mois')+'</small><br><small>'+c.trials+' essai(s) \xB7 '+c.sales.length+' vente(s)</small></td><td class="n">d\xFB <b>'+fmt(c.owed)+'</b><br><small>gagn\xE9 '+fmt(c.due)+' \xB7 vers\xE9 '+fmt(c.paid)+(c.later?' \xB7 \xE0 venir '+fmt(c.later):'')+'</small><br>'
   +(c.owed>0?'<button class="sec" data-pay="'+c.code+'" data-a="'+c.owed+'" style="padding:6px 10px;margin-top:4px">Marquer '+fmt(c.owed)+' vers\xE9</button> ':'')
   +'<button class="sec" data-copy="'+pub+'" style="padding:6px 10px;margin-top:4px">Lien dentistes</button> <button class="sec" data-copy="'+priv+'" style="padding:6px 10px;margin-top:4px">Lien priv\xE9 cr\xE9ateur</button></td></tr>'}).join('')||'<tr><td><small>Aucun cr\xE9ateur pour l\u2019instant.</small></td></tr>'}
$('#crsave').onclick=async()=>{const e=$('#crerr');e.hidden=true;try{await call('/admin/api/cr-save',{code:$('#crcode').value.trim(),name:$('#crname').value.trim(),contact:$('#crcontact').value.trim(),freq:$('#crfreq').value});$('#crcode').value=$('#crname').value=$('#crcontact').value='';crs()}catch(err){e.textContent=err.message;e.hidden=false}};
$('#crrows').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.copy){try{await navigator.clipboard.writeText(b.dataset.copy);const t=b.textContent;b.textContent='Copi\xE9 \u2713';setTimeout(()=>b.textContent=t,1500)}catch(x){prompt('Copier :',b.dataset.copy)}return}
 if(b.dataset.pay&&confirm('Confirmer le versement de '+fmt(b.dataset.a)+' \xE0 '+b.dataset.pay+' ?')){try{await call('/admin/api/cr-paid',{code:b.dataset.pay,amount:Number(b.dataset.a),note:'Versement'});crs()}catch(err){alert(err.message)}}};
$('#go').onclick=()=>{KEY=$('#key').value.trim();if(KEY)enter()};$('#key').onkeydown=e=>{if(e.key==='Enter')$('#go').click()};
$('#dev').oninput=e=>{let v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(v.startsWith('DG'))v=v.slice(2);v=v.slice(0,8);e.target.value=v?'DG-'+v.slice(0,4)+(v.length>4?'-'+v.slice(4):''):'';canIssue()};
$('#plans').onclick=e=>{const b=e.target.closest('button');if(!b)return;PLAN=b.dataset.p;document.querySelectorAll('#plans button').forEach(x=>x.classList.toggle('on',x===b));canIssue()};
let DEP=null;const usd=n=>'$'+(Math.ceil(n*100)/100).toFixed(2);
/* par abonn\xE9 Premium et par mois : quota DentaGest IA (Gemini) et Sourire IA (Gemini image) \xD7 taux d'utilisation */
function depPer(u){const d=DEP;return {gem:d.quota.ai*d.unit.gem*u,fal:d.quota.sr*d.unit.sr*u}}
function depCalc(){const d=DEP;if(!d)return;const u=Math.min(100,Math.max(5,+$('#depu').value||30))/100,n=Math.max(0,+$('#depn').value||0),rate=+$('#depr').value||d.rate,pp=depPer(u),P=d.premiums+n;
 const gem=P*pp.gem+d.iaLeft*d.unit.gem,fal=P*pp.fal+d.srLeft*d.unit.sr+d.vidLeft*d.unit.vid,worstG=P*depPer(1).gem+d.iaLeft*d.unit.gem,worstF=P*depPer(1).fal+d.srLeft*d.unit.sr+d.vidLeft*d.unit.vid;
 $('#depsum').textContent=d.premiums+' abonn\xE9(s) Premium actif(s) ('+d.newPrem+' nouveau(x) ce mois) \xB7 utilisation r\xE9elle de DentaGest IA ce mois : '+d.used+' % du quota \xB7 non consomm\xE9 : '+d.vidLeft+' cr\xE9dits vid\xE9o IA, '+d.srLeft+' aper\xE7us Sourire IA, '+d.iaLeft+' actions IA de packs.';
 const row=(n,a,b,c)=>'<tr><td>'+n+'</td><td class="n"><b>'+a+'</b></td><td class="n">'+b+'</td><td class="n"><small>'+c+'</small></td></tr>';
 $('#deprows').innerHTML=row('','\xC0 d\xE9poser','\u2248 DA','Pire cas (quota complet)')+row('Gemini m\xE9dias (vid\xE9os + images IA)',usd(fal),fmt(Math.round(fal*rate)),usd(worstF))+row('Gemini (DentaGest IA)',usd(gem),fmt(Math.round(gem*rate)),usd(worstG))+row('Par nouvel abonn\xE9 Premium','fal '+usd(pp.fal)+' \xB7 Gemini '+usd(pp.gem),fmt(Math.round((pp.fal+pp.gem)*rate)),'fal '+usd(depPer(1).fal)+' \xB7 Gemini '+usd(depPer(1).gem));
 $('#deplinks').innerHTML='<a href="'+d.links.fal+'" target="_blank" rel="noopener">Usage Gemini \u2197</a> \xB7 <a href="'+d.links.gemini+'" target="_blank" rel="noopener">Usage Gemini (AI Studio) \u2197</a> \xB7 <a href="'+d.links.geminiBilling+'" target="_blank" rel="noopener">Facturation Google Cloud \u2197</a><br><small>Co\xFBts : cr\xE9dit vid\xE9o IA $'+d.unit.vid+' \xB7 aper\xE7u Sourire IA $'+d.unit.sr+' \xB7 action DentaGest IA $'+d.unit.gem+' (mesur\xE9 ce mois).</small>'}
['depu','depn','depr'].forEach(i=>document.addEventListener('input',e=>{if(e.target&&e.target.id===i)depCalc()}));
/* apr\xE8s un Premium : rappel du d\xE9p\xF4t \xE0 faire pour cet abonn\xE9 */
function depNote(j){if(!DEP||!j||j.kind!=='licence'||!/^p(m|3|y)$/.test(j.plan||''))return;const m={pm:1,p3:3,py:12}[j.plan],u=Math.min(100,Math.max(5,+$('#depu').value||30))/100,pp=depPer(u),rate=+$('#depr').value||DEP.rate;
 const el=document.createElement('p');el.className='m';el.innerHTML='\uD83D\uDCB5 \xC0 d\xE9poser pour cet abonn\xE9 ('+m+' mois, '+Math.round(u*100)+' % d\u2019utilisation) : <b>Gemini m\xE9dias '+usd(pp.fal*m)+'</b> + <b>Gemini '+usd(pp.gem*m)+'</b> (\u2248 '+fmt(Math.round((pp.fal+pp.gem)*m*rate))+'). <a href="'+DEP.links.fal+'" target="_blank" rel="noopener">Usage Gemini \u2197</a> \xB7 <a href="'+DEP.links.geminiBilling+'" target="_blank" rel="noopener">Google Cloud \u2197</a>';$('#rinfo').after(el);setTimeout(()=>{DEP.premiums++;depCalc()},0)}
let MSG='';
$('#issue').onclick=async()=>{const e=$('#ierr');e.hidden=true;const btn=$('#issue');btn.disabled=true;btn.textContent='\u2026';
 try{const j=await call('/admin/api/issue',{device:$('#dev').value.trim(),plan:PLAN,note:$('#note').value.trim()});setTimeout(()=>depNote(j),50);
  if(j.kind==='pack'&&j.vid){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.n+' cr\xE9dits vid\xE9o IA ajout\xE9s (solde : '+j.extra+' cr\xE9dits). Rien \xE0 envoyer : ils apparaissent dans le Studio IA.';$('#code').hidden=true;
   MSG='Bonjour, vos '+j.n+' cr\xE9dits vid\xE9o IA ont \xE9t\xE9 ajout\xE9s \xE0 DentaGest DZ (appareil '+j.device+'). Studio \u2192 Studio IA. Bonne cr\xE9ation !'}
  else if(j.kind==='pack'&&j.ai){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.n+' actions DentaGest IA ajout\xE9es (solde des packs : '+j.extra+'). Rien \xE0 envoyer : elles sont disponibles tout de suite.';$('#code').hidden=true;
   MSG='Bonjour, votre pack de '+j.n+' actions DentaGest IA a \xE9t\xE9 ajout\xE9 \xE0 DentaGest DZ (appareil '+j.device+'). Bonne utilisation !'}
  else if(j.kind==='pack'){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.extra+' aper\xE7us Sourire IA suppl\xE9mentaires. Rien \xE0 envoyer : ils apparaissent dans l\u2019application.';$('#code').hidden=true;
   MSG='Bonjour, votre pack de 20 aper\xE7us Sourire IA a \xE9t\xE9 ajout\xE9 \xE0 DentaGest DZ (appareil '+j.device+'). Bonne utilisation !'}
  else{$('#rtitle').textContent='Code cr\xE9\xE9';$('#rinfo').textContent=j.device+' \xB7 '+j.label+' \xB7 DentaGest actif jusqu\u2019au '+frd(j.e)+(j.pe?' \xB7 Premium jusqu\u2019au '+frd(j.pe):'');$('#code').hidden=false;$('#code').value=j.code;
   MSG=(j.plan==='cr'?'Bonjour, voici votre licence cr\xE9ateur DentaGest DZ : tout Premium jusqu\u2019au '+frd(j.pe||j.e)+', avec 10 actions DentaGest IA pour vos vid\xE9os :':'Bonjour, merci pour votre paiement. Votre code d\u2019activation DentaGest DZ ('+j.label+', jusqu\u2019au '+frd(j.pe||j.e)+') :')+'\\n\\n'+j.code+'\\n\\nDans l\u2019application : Abonnement \u2192 collez le code \u2192 Activer.'}
  $('#wa').href='https://wa.me/?text='+encodeURIComponent(MSG);$('#res').hidden=false;$('#res').scrollIntoView({behavior:'smooth'});history()}
 catch(err){e.textContent=err.message;e.hidden=false}finally{btn.textContent='G\xE9n\xE9rer';canIssue()}};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(MSG);$('#copy').textContent='Copi\xE9 \u2713';setTimeout(()=>$('#copy').textContent='Copier le message',1500)}catch(e){$('#code').hidden=false;$('#code').select()}};
if(KEY)enter();
<\/script></body></html>`;

// src/worker.js
var PRICES = {
  m: { amount: 2e3, months: 1, label: "Mensuel" },
  s3: { amount: 5400, months: 3, label: "Standard 3 mois" },
  y: { amount: 2e4, months: 12, label: "Annuel" },
  pm: { amount: 7e3, months: 1, label: "Premium mensuel", premium: true },
  p3: { amount: 19e3, months: 3, label: "Premium 3 mois", premium: true },
  py: { amount: 7e4, months: 12, label: "Premium annuel", premium: true },
  // licence gratuite pour les créateurs de contenu : tout Premium pendant 1 mois, DentaGest IA limité à 10 actions (iaq:<appareil>, lu par dentagest-ai-agent)
  cr: { amount: 0, months: 1, label: "Licence cr\xE9ateur (Premium 1 mois, 10 actions IA)", premium: true, creator: true, aiCap: 10 },
  // packs DentaGest IA : actions en plus des 300 du mois, sans expiration (compteur iax:<appareil>, lu par dentagest-ai-agent).
  // Coût Gemini max ≈ 7 DA par action (plafond d'appels côté agent).
  ia100: { amount: 1200, aiPack: 100, label: "Pack +100 actions DentaGest IA" },
  ia300: { amount: 3e3, aiPack: 300, label: "Pack +300 actions DentaGest IA" },
  // one-time pack: +20 Sourire IA previews (no licence change). Cost ≈ 20 × 0,04 $ ≈ 216 DA with Gemini image.
  pk20: { amount: 700, pack: 20, label: "Pack +20 aper\xE7us Sourire IA" },
  // crédits Vidéos IA (Gemini Omni, 2 déc. 2026) : compteur vc:<appareil>, sans expiration ; les packs mensuels donnent en plus 31 jours d'avantages (vtier:)
  // coût Google ≈ 0,07 $/s en 720p : 6 s ≈ 0,42 $ ≈ 113 DA pour 20 crédits ; 360p 6 s ≈ 0,14 $ pour 5 crédits ; 1080p 6 s ≈ 0,62 $ pour 35 crédits
  vr50: { amount: 1500, vidPack: 50, label: "Recharge Express \xB7 50 cr\xE9dits vid\xE9o IA" },
  vdec: { amount: 2500, vidPack: 100, vidTier: "decouverte", label: "Pack D\xE9couverte (1 mois) \xB7 100 cr\xE9dits vid\xE9o IA" },
  vpro: { amount: 5500, vidPack: 260, vidTier: "pro", label: "Pack Cabinet Pro (1 mois) \xB7 260 cr\xE9dits + 1080p + ortho" },
  vvip: { amount: 11e3, vidPack: 600, vidTier: "vip", label: "Pack Clinique VIP (1 mois) \xB7 600 cr\xE9dits + 1080p + ortho" }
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
// ---- créateurs de contenu : code promo (remise pour le dentiste) + commission sur son 1er abonnement ----
// Remise : 10 % Standard, 5 % Premium, jamais sur les packs IA. Commission fixe par offre ; Premium annuel en 2 fois (2e part après 90 jours).
var CRC = /^[A-Z][A-Z0-9]{2,15}$/;
var CR_DISC = { std: 0.1, prem: 0.05 };
var CR_COMM = { m: [400], s3: [1100], y: [4e3], pm: [1200], p3: [3e3], py: [5e3, 5e3] };
var CR_LATER_DAYS = 90;
var crPrice = /* @__PURE__ */ __name((P, plan, code) => !code || !CR_COMM[plan] ? P.amount : Math.round(P.amount * (1 - (P.premium ? CR_DISC.prem : CR_DISC.std)) / 10) * 10, "crPrice");
async function crOf(env, device) {
  if (await env.LICENCES.get("crdone:" + device)) return null;
  return await env.LICENCES.get("crby:" + device);
}
__name(crOf, "crOf");
async function crAttach(env, device, code) {
  code = String(code || "").trim().toUpperCase();
  if (!CRC.test(code)) return null;
  const c = JSON.parse(await env.LICENCES.get("cr:" + code) || "null");
  if (!c || c.off || await env.LICENCES.get("crdone:" + device)) return null;
  const prev = await env.LICENCES.get("crby:" + device);
  if (prev && prev !== code) return null;
  if (!prev) {
    await env.LICENCES.put("crby:" + device, code, { metadata: { at: iso(/* @__PURE__ */ new Date()) } });
    await refInc(env, "crn:" + code);
  }
  return { code, name: c.name || "", disc: CR_DISC };
}
__name(crAttach, "crAttach");
async function crReward(env, device, plan, paid) {
  const code = await crOf(env, device), C = CR_COMM[plan];
  if (!code || !C) return null;
  const today = /* @__PURE__ */ new Date();
  await env.LICENCES.put("crdone:" + device, code);
  const meta = { d: device, p: plan, a: Number(paid) || 0, c1: C[0], c2: C[1] || 0, due2: C[1] ? iso(new Date(today.getTime() + CR_LATER_DAYS * 864e5)) : "", t: iso(today) };
  await env.LICENCES.put("crs:" + code + ":" + today.toISOString() + ":" + device, "1", { metadata: meta });
  return { code, ...meta };
}
__name(crReward, "crReward");
var crToken = /* @__PURE__ */ __name(async (env, code) => (await hmacHex(env.STATS_KEY || "dentagest-cr", "createur:" + code)).slice(0, 20), "crToken");
async function crSummary(env, code) {
  const td = iso(/* @__PURE__ */ new Date());
  const sales = (await listAll(env.LICENCES, "crs:" + code + ":")).map((k) => ({ at: k.name.split(":").slice(2, -1).join(":"), ...k.metadata || {} })).sort((a, b) => a.at < b.at ? 1 : -1);
  const pays = (await listAll(env.LICENCES, "crpay:" + code + ":")).map((k) => k.metadata || {});
  let due = 0, later = 0;
  for (const x of sales) {
    due += x.c1 || 0;
    if (x.c2) x.due2 <= td ? due += x.c2 : later += x.c2;
  }
  const paid = pays.reduce((t, x) => t + (Number(x.a) || 0), 0);
  return { trials: parseInt(await env.LICENCES.get("crn:" + code) || "0", 10) || 0, sales, pays, due, later, paid, owed: due - paid };
}
__name(crSummary, "crSummary");
async function crList(env) {
  const out = [];
  for (const k of await listAll(env.LICENCES, "cr:")) {
    const code = k.name.slice(3), c = JSON.parse(await env.LICENCES.get(k.name) || "{}");
    out.push({ code, name: c.name || "", contact: c.contact || "", freq: c.freq || "m", off: !!c.off, created: c.created || "", token: await crToken(env, code), ...await crSummary(env, code) });
  }
  return out.sort((a, b) => b.due - a.due || (a.code < b.code ? -1 : 1));
}
__name(crList, "crList");
var CR_NAMES = { m: "Standard mensuel", s3: "Standard 3 mois", y: "Standard annuel", pm: "Premium mensuel", p3: "Premium 3 mois", py: "Premium annuel" };
var hx = /* @__PURE__ */ __name((t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), "hx");
var fda = /* @__PURE__ */ __name((n) => Number(n || 0).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ") + " DA", "fda");
function creatorPage(code, c, s) {
  const td = iso(/* @__PURE__ */ new Date()), d = (t) => t ? t.slice(8, 10) + "/" + t.slice(5, 7) + "/" + t.slice(0, 4) : "";
  const rows = s.sales.map((x) => "<tr><td>" + d(x.t) + "<br><small>" + (CR_NAMES[x.p] || x.p) + "</small></td><td class=n><small>pay\xE9 par le dentiste</small><br>" + fda(x.a) + "</td><td class=n><b>" + fda(x.c1 + (x.c2 || 0)) + "</b>" + (x.c2 ? "<br><small>" + fda(x.c1) + " + " + fda(x.c2) + (x.due2 <= td ? " (d\xFB)" : " le " + d(x.due2)) + "</small>" : "") + "</td></tr>").join("") || "<tr><td colspan=3><small>Pas encore de vente. Partagez votre lien !</small></td></tr>";
  const pays = s.pays.slice().sort((a, b) => a.t < b.t ? 1 : -1).map((x) => "<tr><td>" + d(x.t) + "</td><td class=n><b>" + fda(x.a) + "</b></td></tr>").join("") || "<tr><td colspan=2><small>Aucun versement pour l\u2019instant.</small></td></tr>";
  const link = "https://dentagestdz.com/decouvrir?ref=" + code;
  return new Response('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>DentaGest DZ \u2014 espace cr\xE9ateur</title><style>body{margin:0;background:#0A0A0A;color:#F3F3F3;font:15px/1.5 system-ui,sans-serif}main{max-width:620px;margin:0 auto;padding:22px 16px 48px;display:grid;gap:14px}h1{font-size:22px;margin:0}h2{font-size:16px;margin:0 0 6px}.c{background:#151515;border:1px solid #2A2A2A;border-radius:16px;padding:16px}.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.g div{background:#1E1E1E;border-radius:12px;padding:12px}.g b{display:block;font-size:22px}.g .hi{background:#1F3B34}small,p.m{color:#9C9C9C}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:8px 4px;border-bottom:1px solid #222;vertical-align:top}td.n{text-align:right}code{display:block;word-break:break-all;background:#1E1E1E;padding:10px;border-radius:10px;margin-top:6px}</style></head><body><main><h1>Bonjour ' + hx(c.name || code) + ' \u{1F44B}</h1><p class="m">Votre code promo : <b>' + code + "</b> (\u221210 % sur Standard, \u22125 % sur Premium pour les dentistes, sur leur 1er abonnement). Cette page se met \xE0 jour toute seule, \xE0 chaque vente et \xE0 chaque versement.</p>" + '<div class="c"><small>Votre lien \xE0 partager</small><code>' + link + "</code></div>" + '<div class="g"><div><small>Essais avec votre code</small><b>' + s.trials + "</b></div><div><small>Abonnements vendus</small><b>" + s.sales.length + "</b></div><div><small>Total gagn\xE9</small><b>" + fda(s.due) + "</b></div><div><small>D\xE9j\xE0 vers\xE9</small><b>" + fda(s.paid) + '</b></div><div class="hi"><small>Reste \xE0 vous verser</small><b>' + fda(s.owed) + "</b></div><div><small>\xC0 venir (Premium annuel)</small><b>" + fda(s.later) + "</b></div></div>" + '<div class="c"><h2>Vos ventes</h2><table>' + rows + '</table></div><div class="c"><h2>Vos versements</h2><table>' + pays + '</table></div><p class="m">Commission par 1er abonnement : Standard mensuel 400 DA \xB7 3 mois 1 100 DA \xB7 annuel 4 000 DA \xB7 Premium mensuel 1 200 DA \xB7 3 mois 3 000 DA \xB7 annuel 10 000 DA (5 000 \xE0 la vente + 5 000 apr\xE8s 90 jours). Versement ' + (c.freq === "s" ? "chaque semaine" : "chaque mois") + ' (au choix : chaque semaine ou chaque mois). Les packs IA et les renouvellements ne comptent pas. Une question ? \xC9crivez \xE0 DentaGest DZ sur WhatsApp.</p></main></body></html>', { headers: { "Content-Type": "text/html; charset=utf-8", ...NOSTORE } });
}
__name(creatorPage, "creatorPage");

/* ---------- Vidéos IA (Studio) : Gemini Omni 1.2 Flash (depuis le 2 déc. 2026, fal.ai retiré) ----------
   La clé Gemini reste dans dentagest-ai-agent : ce Worker l'appelle par la liaison privée GEM (route /internal/gemini/…).
   Crédits par appareil (KV vc:<appareil>), débités AVANT l'appel et rendus automatiquement en cas d'échec.
   Les anciens soldes « vid: » (en vidéos) sont convertis à 1 vidéo = 20 crédits à la première lecture.
   Les prompts sont fixés ici (pas de prompt libre facturé, sauf « Modifier avec l'IA », limité à 300 caractères). */
var OMNI_MODEL = (env) => env.OMNI_MODEL || "gemini-omni-1.2-flash";
var IMG_MODEL = (env) => env.IMG_MODEL || "gemini-3.1-flash-image";
var REC_MODEL = (env) => env.REC_MODEL || "gemini-3.6-flash";
/* coût en crédits (barème du propriétaire, 2 déc.) */
var VC_COST = { draft: 5, hd: 20, ext: 30, fhd: 35, edit: 15 };
var VC_PER_OLD_VIDEO = 20;
/* packs : crédits + avantages 31 jours (1080p, mode ortho multi-étapes) */
var VC_TIERS = { decouverte: { fhd: false, ortho: false }, pro: { fhd: true, ortho: true }, vip: { fhd: true, ortho: true } };
var VID_KEEP = " Keep the teeth, gums, lips and face exactly as in the photos: same shape, same shade, same alignment. Photorealistic, high detail, vertical 9:16, no on-screen text, no logo, no watermark.";
var FL = "Use the first image as the starting frame and the last image as the final frame. ";
/* plans IA de « Vidéos de cas » (1 photo animée) */
var VID_PRESETS = {
  dolly: "Slow cinematic dolly-in on this smile, soft studio key light, shallow depth of field, a subtle light sweep across the teeth.",
  orbit: "Slow parallax orbit around this smile, gentle 3D camera motion, premium beauty commercial look, soft rim light.",
  glint: "Static close-up; a soft specular light glint sweeps slowly across the teeth from left to right, luxury dental commercial.",
  sparkle: "Close-up of this smile; tiny soft sparkles twinkle around the teeth for a moment, elegant beauty-ad mood, slow push-in.",
  golden: "Warm golden-hour light slowly moves across this smile, cinematic color grade, very slow camera drift.",
  luxe: "Dark luxurious background, soft rim light outlining the lips, very slow push-in on the smile, high-end commercial style.",
  focus: "Rack focus from soft blur to perfectly sharp teeth, gentle camera breathing, clinical studio lighting.",
  particles: "Floating golden dust particles drift slowly in front of this smile, soft bokeh, slow cinematic camera movement.",
  handheld: "Gentle handheld documentary camera micro-movement on this smile, natural clinic light, realistic.",
  mist: "A modern dental handpiece enters from the side of the frame with a soft water mist, cinematic macro shot, the teeth stay untouched and in focus.",
  mirror: "A dental mirror slowly passes in front of the smile, reflecting soft light, clean clinical macro shot.",
  shade: "A dental shade guide slides into frame next to the teeth for comparison, slow macro camera move, clinical white light.",
  brush: "A soft toothbrush passes gently along the teeth with light foam, slow motion macro, fresh clean mood.",
  clinic: "Slow cinematic pan across this dental clinic, soft daylight, gentle light flicker on the equipment, calm premium atmosphere.",
  chair: "The dental chair light switches on softly, slow push-in towards the chair, modern clinic, cinematic lighting.",
  logo: "The logo glows softly and the light slowly sweeps across it, subtle 3D depth, elegant brand reveal on a clean background.",
  portrait: "The dentist in the photo smiles confidently and turns the head slightly toward the camera, natural movement, soft clinic light.",
  smile: "The person in the photo relaxes and smiles naturally toward the camera, natural slow movement, soft studio light.",
  reveal: "Soft white light bloom slowly fades in and reveals this smile, clean bright premium look, slow push-in.",
  zoom: "Smooth slow zoom from the whole smile to a detailed macro view of the front teeth, crisp clinical lighting."
};
/* Reels IA. in : ba (avant + après) · ortho (3 à 6 photos dans l'ordre) · smile · face · dentist · clinic · logo
   ba/ortho = interpolation image de départ → image de fin (3 à 10 s) ; les autres = la photo sert de référence. */
var REELS = {
  /* Transitions live sourire & visage */
  live_3d_laser_scan: { in: "ba", p: FL + "A thin glowing green 3D laser scanning line sweeps slowly down over the smile, leaving a fine digital wireframe mesh on the teeth; as the line passes, the teeth become the new smile of the final frame. Clean clinical sci-fi look, slow push-in." },
  live_mirror_reveal: { in: "ba", p: FL + "The patient holds a round hand mirror and looks at the reflection; a soft light glint sweeps across the mirror and the smile in it becomes the new smile of the final frame; natural emotional reaction, soft bathroom light." },
  live_uv_cure_whitening: { in: "ba", p: FL + "A dental blue curing / whitening lamp glows softly in front of the smile, bathing the teeth in blue light; the light fades and reveals the brighter new smile of the final frame. Clinical, satisfying, slow motion." },
  live_peel_off_smile: { in: "ba", p: FL + "A thin glossy film is peeled away from one corner across the smile like a screen protector, revealing the new smile of the final frame underneath; smooth satisfying slow motion, macro." },
  live_curtain_reveal: { in: "ba", p: FL + "Two red velvet theater curtains close over the smile, then open again under a spotlight to reveal the new smile of the final frame; dust particles float in the light beam." },
  live_natural_morph: { in: "ba", p: FL + "A smooth, natural, continuous transformation from the first smile to the final smile, same framing and lighting, no camera shake, subtle soft light." },
  /* Orthodontie */
  ortho_arch_timelapse: { in: "ortho", ext: true, p: "These photos are the stages of an orthodontic treatment, in chronological order. Create a smooth time-lapse where the teeth move gradually from the first photo to the last one, passing through each intermediate stage in order. Use the first image as the starting frame and the last image as the final frame. Fixed framing, clinical light." },
  aligner_snap_transform: { in: "ba", p: FL + "A clear aligner tray is placed onto the teeth with a satisfying snap; the moment it clicks, the teeth become the aligned new smile of the final frame and the tray disappears. Macro, crisp clinical light." },
  bracket_debond_reveal: { in: "ba", p: FL + "Debonding day: the braces and wire come off the teeth in a quick satisfying motion, revealing the straight new smile of the final frame; a soft light sparkle passes over the teeth." },
  /* Cas cliniques */
  dsd_blueprint_sketch: { in: "ba", p: FL + "Digital smile design: thin white blueprint lines, measurements and tooth outlines are drawn over the smile like a technical sketch, then the drawing fills in and becomes the real new smile of the final frame." },
  implant_crown_assembly: { in: "ba", p: FL + "Clean 3D-style animation: a titanium implant, abutment and crown assemble into the gap in the smile, then the result blends into the real new smile of the final frame. Educational, precise, soft studio light." },
  studio_monitor_wipe: { in: "ba", p: FL + "The smile is displayed on a large studio monitor in a modern dental clinic; a vertical light bar wipes across the screen from left to right revealing the new smile of the final frame; slow camera push-in toward the monitor." },
  xray_to_reality_scan: { in: "ba", p: FL + "The smile starts as a glowing dental X-ray style image; a scanning light passes over it and the X-ray turns into the real photo, then into the new smile of the final frame." },
  phone_zoom_case_reveal: { in: "ba", p: FL + "A hand holds a smartphone showing the first smile on screen; the camera zooms into the phone screen, a swipe changes the photo, and the new smile of the final frame fills the whole frame." },
  /* Reels viraux (accessoires) */
  polaroid_develop_reveal: { in: "ba", p: FL + "A polaroid photo of the smile slowly develops; as the image appears, the smile on the print becomes the new smile of the final frame; vintage warm light, gentle dolly-in." },
  magazine_flip_reveal: { in: "ba", p: FL + "A glossy luxury magazine shows the smile on its cover; a hand flips the cover page and the next page shows the new smile of the final frame in full; soft daylight, premium product shot." },
  laminator_smile_upgrade: { in: "ba", p: FL + "A printed photo of the smile is fed into a modern office laminator; it comes out the other side glossy, showing the new smile of the final frame; a gloved hand lifts it toward the camera." },
  tv_remote_transformation: { in: "ba", p: FL + "A hand presses a TV remote; the television shows the smile, flickers with a burst of static and switches channel to the new smile of the final frame; cozy living room, slow push-in." },
  /* Avant → Après (existants) */
  calendrier: { in: "ba", p: FL + "A paper wall calendar whose photo is the smile; a hand tears off the page with a quick motion, revealing the next page with the new smile of the final frame." },
  laptop: { in: "ba", p: FL + "A silver laptop displays the smile full screen; a hand peels a protective film off the screen, revealing the new smile of the final frame underneath; the camera slowly pushes in." },
  sticker: { in: "ba", p: FL + "A large glossy sticker of the smile on a white surface; fingers peel it away from one corner, revealing the new smile of the final frame underneath; smooth slow motion." },
  avap: { in: "ba", p: FL + "A smooth, natural transformation from the first smile to the final smile, same framing, soft light, no camera shake." },
  /* Le dentiste en vedette */
  bullet: { in: "dentist", p: "Bullet-time shot of this dentist (keep the face identical): time is frozen, the camera orbits smoothly around the dentist while dental instruments float suspended in the air." },
  heros: { in: "dentist", p: "This same dentist (keep the face identical) in a modern clinic opens the scrub top in heroic slow motion to reveal a superhero suit with a large white tooth emblem on the chest; a cape flows behind, dramatic light." },
  trophee: { in: "dentist", p: "This same dentist (keep the face identical) on the stage of an elegant awards ceremony raises a golden tooth-shaped trophy and smiles; golden confetti falls, the audience applauds, slow push-in." },
  rue: { in: "dentist", p: "This same dentist (keep the face identical) in scrubs walks confidently toward the camera on a sunny modern city street, then turns and enters a modern dental clinic through glass doors." },
  dentgeante: { in: "dentist", p: "This same dentist (keep the face identical) in a bright studio scrubs a giant white tooth twice their height with a giant toothbrush; foam bubbles fly, sparkles appear on the clean enamel." },
  orbite: { in: "dentist", p: "Dental instruments (mirror, probe, handpiece) float and slowly orbit around this dentist in slow motion (keep the face identical); soft light, the dentist smiles." },
  /* Cabinet & logo */
  vol: { in: "clinic", p: "Smooth FPV drone flight through this dental clinic, gliding past the dental chair and equipment, cinematic and steady." },
  drones: { in: "logo", p: "A night city skyline; in the dark sky above the buildings, hundreds of glowing drones move into formation and draw this exact logo, which lights up brightly; the camera tilts up slowly. Keep the logo exactly identical." },
  broderie: { in: "logo", p: "Macro shot of a white dental scrub: an embroidery needle stitches the last threads of this exact logo on the chest; the fabric moves slightly, soft light. Keep the logo exactly identical." },
  helico: { in: "logo", p: "A helicopter flies over a sunny coastal city towing a large banner printed with this exact logo; the banner waves in the wind, aerial tracking shot. Keep the logo exactly identical." },
  neon: { in: "logo", p: "This exact logo as a neon sign on a dark brick wall at night; it flickers on, the glow pulses and reflects on the wet ground, slow push-in. Keep the logo exactly identical." },
  /* outil « Animer une photo » */
  anime: { in: "face", p: "The person in this photo (keep the face and teeth identical) smiles naturally, blinks and turns the head very slightly; natural subtle movement, soft light." }
};
var REEL_NAMES = Object.keys(REELS);
/* ---- appel à Gemini par la liaison privée (la clé n'est jamais ici) ---- */
async function gem(env, path, init) {
  if (!env.GEM) throw new Error("liaison GEM absente");
  return env.GEM.fetch("https://gem.internal/internal/gemini/" + path.replace(/^\/+/, ""), { ...(init || {}), headers: { "Content-Type": "application/json", "X-DG-Internal": "1", ...((init || {}).headers || {}) } });
}
var b64of = (dataUrl) => { const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl || ""); return m ? { mime_type: m[1], data: m[2] } : null; };
/* image (portrait studio, Nouveau sourire) : Gemini image, renvoie une data URL */
async function gemImage(env, prompt, dataUrls) {
  const parts = [{ text: prompt }];
  for (const u of dataUrls) { const b = b64of(u); if (!b) throw new Error("image invalide"); parts.push({ inline_data: b }); }
  const r = await gem(env, "v1beta/models/" + IMG_MODEL(env) + ":generateContent", { method: "POST", signal: AbortSignal.timeout(9e4),
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["IMAGE"] } }) });
  const j = await r.json().catch(() => ({}));
  const ps = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [];
  const img = ps.map((p) => p.inline_data || p.inlineData).find((x) => x && x.data);
  if (!r.ok || !img) throw new Error("gemini image " + r.status + " " + JSON.stringify(j.error || j.promptFeedback || j).slice(0, 240));
  return "data:" + (img.mime_type || img.mimeType || "image/png") + ";base64," + img.data;
}
__name(gemImage, "gemImage");
/* ---- crédits ---- */
async function vidCredits(env, d) {
  const raw = await env.LICENCES.get("vc:" + d);
  if (raw != null) return Math.max(0, Number(raw) || 0);
  const old = Math.max(0, Number(await env.LICENCES.get("vid:" + d) || 0));
  if (old > 0) { await env.LICENCES.put("vc:" + d, String(old * VC_PER_OLD_VIDEO)); await env.LICENCES.delete("vid:" + d); return old * VC_PER_OLD_VIDEO; }
  return 0;
}
async function vcAdd(env, d, n) { const v = Math.max(0, (await vidCredits(env, d)) + n); await env.LICENCES.put("vc:" + d, String(v)); return v; }
async function vcLog(env, d, delta, reason, job) { try { await env.LICENCES.put("vcl:" + d + ":" + Date.now() + ":" + Math.random().toString(36).slice(2, 6), JSON.stringify({ delta, reason, job: job || null }), { expirationTtl: 60 * 60 * 24 * 400 }); } catch (e) {} }
async function vcTier(env, d) {
  const t = JSON.parse(await env.LICENCES.get("vtier:" + d) || "null"), today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  return t && t.e >= today && VC_TIERS[t.t] ? { t: t.t, e: t.e, ...VC_TIERS[t.t] } : { t: "free", e: null, fhd: false, ortho: false };
}
/* pack acheté : crédits + palier 31 jours (prolongé si déjà actif) */
async function addVidPack(env, device, n, tier) {
  const extra = await vcAdd(env, device, n); await vcLog(env, device, n, "pack_purchase");
  if (tier && VC_TIERS[tier]) {
    const cur = await vcTier(env, device), base = cur.t !== "free" && cur.e ? new Date(cur.e + "T00:00:00Z") : /* @__PURE__ */ new Date();
    base.setUTCDate(base.getUTCDate() + 31);
    const rank = { decouverte: 1, pro: 2, vip: 3 }, t = cur.t !== "free" && rank[cur.t] > rank[tier] ? cur.t : tier;
    await env.LICENCES.put("vtier:" + device, JSON.stringify({ t, e: base.toISOString().slice(0, 10) }));
  }
  return extra;
}
__name(addVidPack, "addVidPack");
/* ---- démarrage d'une vidéo ---- */
var okImg = (x) => /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length < 4e6;
async function vidStart(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), preset = String(b.preset || ""), tpl = String(b.tpl || "");
  let imgs = Array.isArray(b.images) ? b.images.map(String) : [b.image, b.image2].filter(Boolean).map(String);
  const T = tpl ? REELS[tpl] : null;
  if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
  if (tpl ? !T : !VID_PRESETS[preset]) return json({ error: "Style inconnu" }, 400);
  if (!imgs.length || !imgs.every(okImg)) return json({ error: "Photo invalide ou trop lourde" }, 400);
  const tier = await vcTier(env, d), kind = T ? T.in : "one";
  if (kind === "ba" && imgs.length < 2) return json({ error: "Ajoutez la photo apr\xE8s" }, 400);
  if (kind === "ortho") { if (imgs.length < 3 || imgs.length > 6) return json({ error: "Ajoutez 3 \xE0 6 photos du traitement, dans l’ordre" }, 400); if (!tier.ortho) return json({ error: "Le mode ortho multi-\xE9tapes fait partie des packs Cabinet Pro et Clinique VIP.", code: "tier" }, 402); }
  else imgs = imgs.slice(0, kind === "ba" ? 2 : 1);
  let q = String(b.q || "hd"); if (!["draft", "hd", "fhd"].includes(q)) q = "hd";
  if (q === "fhd" && !tier.fhd) return json({ error: "La 1080p fait partie des packs Cabinet Pro et Clinique VIP.", code: "tier" }, 402);
  const ext = !!(T && T.ext) && q !== "draft", cost = q === "draft" ? VC_COST.draft : ext ? VC_COST.ext : q === "fhd" ? VC_COST.fhd : VC_COST.hd;
  const dur = ext ? 10 : 6, res = q === "draft" ? "360p" : q === "fhd" ? "1080p" : "720p";
  if (!navigatorSafe(env)) return json({ error: "Vid\xE9os IA indisponibles pour le moment." }, 503);
  const n = await vidCredits(env, d);
  if (n < cost) return json({ error: "Plus assez de cr\xE9dits : rechargez.", code: "no_credits", credits: n, need: cost }, 402);
  await env.LICENCES.put("vc:" + d, String(n - cost));
  const prompt = (T ? T.p : "Animate this photo. " + VID_PRESETS[preset]) + (kind === "logo" ? " Photorealistic, vertical 9:16, no watermark." : VID_KEEP);
  const input = [{ type: "text", text: prompt }, ...imgs.map((u) => ({ type: "image", ...b64of(u) }))];
  return omniCreate(env, json, d, { model: OMNI_MODEL(env), background: true, store: true, input, response_format: { type: "video", aspect_ratio: "9:16", duration: dur + "s", resolution: res } }, { p: tpl || preset, c: cost, q, n });
}
var navigatorSafe = (env) => !!env.GEM;
async function omniCreate(env, json, d, body, meta) {
  let r, j;
  try { r = await gem(env, "v1beta/interactions", { method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(6e4) }); j = await r.json().catch(() => ({})); } catch (e) { r = { ok: false, status: 0 }; j = { error: String(e) }; }
  const st = String(j.status || "");
  if (!r.ok || !j.id || ["failed", "cancelled", "budget_exceeded"].includes(st)) {
    const left = await vcAdd(env, d, meta.c); await vcLog(env, d, meta.c, "render_refund");
    await vidLogErr(env, "start", d, meta.p, r.status, j);
    return json({ error: "Le service vid\xE9o n’a pas accept\xE9 la demande. Vos cr\xE9dits sont rendus.", credits: left }, 502);
  }
  await vcLog(env, d, -meta.c, "video_render", j.id);
  const id = vidId(j.id), job = { d, p: meta.p, iid: j.id, c: meta.c, q: meta.q, t: Date.now(), st: "run" };
  await env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 30 });
  await env.LICENCES.put("vidl:" + d + ":" + id, String(job.t), { expirationTtl: 60 * 60 * 24 * 30, metadata: { p: meta.p, t: job.t, q: meta.q } });
  return json({ id, credits: meta.n - meta.c });
}
__name(omniCreate, "omniCreate");
var vidId = (iid) => String(iid).replace(/[^\w-]/g, "_").slice(0, 80);
async function vidLogErr(env, step, d, p, status, j) {
  try { await env.LICENCES.put("vlog:" + Date.now() + ":" + d, JSON.stringify({ step, p, status, err: JSON.stringify(j && (j.error || (j.status ? { status: j.status, error: j.error, last: (j.steps || []).slice(-1) } : j))).slice(0, 900) }), { expirationTtl: 60 * 60 * 24 * 30 }); } catch (e) {}
  console.error("omni", step, p, status, JSON.stringify(j).slice(0, 300));
}
/* « Modifier avec l'IA » : une phrase, sur une vidéo déjà réussie (previous_interaction_id) */
async function vidRefine(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), id = String(b.id || ""), text = String(b.text || "").trim().slice(0, 300);
  if (!DEV2.test(d) || !/^[\w-]{8,80}$/.test(id) || text.length < 3) return json({ error: "Demande invalide" }, 400);
  const raw = await env.LICENCES.get("vidj:" + id), job = raw ? JSON.parse(raw) : null;
  if (!job || job.d !== d || job.st !== "done" || !job.iid) return json({ error: "Vid\xE9o introuvable" }, 404);
  const n = await vidCredits(env, d), cost = VC_COST.edit;
  if (n < cost) return json({ error: "Plus assez de cr\xE9dits : rechargez.", code: "no_credits", credits: n, need: cost }, 402);
  await env.LICENCES.put("vc:" + d, String(n - cost));
  const res = job.q === "draft" ? "360p" : job.q === "fhd" ? "1080p" : "720p";
  return omniCreate(env, json, d, { model: OMNI_MODEL(env), background: true, store: true, previous_interaction_id: job.iid,
    input: [{ type: "text", text: "Edit the previous video: " + text + " Keep everything else the same, and keep the teeth and faces exactly identical." }],
    response_format: { type: "video", aspect_ratio: "9:16", resolution: res } }, { p: job.p, c: cost, q: job.q, n });
}
__name(vidRefine, "vidRefine");
/* « Recommandation IA » : choisit le modèle le plus adapté aux photos avant/après (gratuit, 15 par jour) */
async function vidRecommend(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 2).map(String);
  if (!DEV2.test(d) || imgs.length < 2 || !imgs.every(okImg)) return json({ error: "Ajoutez la photo avant et la photo apr\xE8s" }, 400);
  const k = "vrec:" + d + ":" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), used = Number(await env.LICENCES.get(k) || 0);
  if (used >= 15) return json({ error: "Limite du jour atteinte" }, 429);
  await env.LICENCES.put(k, String(used + 1), { expirationTtl: 60 * 60 * 48 });
  const list = REEL_NAMES.filter((x) => REELS[x].in === "ba");
  const parts = [{ text: "You help a dentist pick the best viral Instagram Reel transition for a before/after case. Image 1 is BEFORE, image 2 is AFTER. Identify the treatment (orthodontics/aligners, whitening, veneers/crowns, implant, other) and choose the single best template id from this list: " + list.join(", ") + ". Answer only JSON: {\"id\":\"<template id>\",\"treatment\":\"<treatment in French>\",\"why\":\"<one short sentence in French>\"}" }, ...imgs.map((u) => ({ inline_data: b64of(u) }))];
  try {
    const r = await gem(env, "v1beta/models/" + REC_MODEL(env) + ":generateContent", { method: "POST", signal: AbortSignal.timeout(3e4), body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } }) });
    const j = await r.json().catch(() => ({})), txt = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || []).map((p) => p.text || "").join("");
    const o = JSON.parse(txt.replace(/^```(json)?|```$/g, "").trim());
    if (!list.includes(o.id)) throw new Error("id " + o.id);
    return json({ id: o.id, treatment: String(o.treatment || "").slice(0, 60), why: String(o.why || "").slice(0, 200) });
  } catch (e) { await vidLogErr(env, "recommend", d, "", 0, { error: String(e) }); return json({ id: "live_natural_morph", treatment: "", why: "" }); }
}
__name(vidRecommend, "vidRecommend");
/* sortie vidéo d'une interaction terminée : dernier bloc « video » du dernier pas model_output (ou outputs[]) */
function omniVideo(it) {
  const steps = Array.isArray(it.steps) ? it.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) { const s = steps[i]; if (s.type === "model_output" && Array.isArray(s.content)) for (let j = s.content.length - 1; j >= 0; j--) if (s.content[j].type === "video") return s.content[j]; }
  const outs = Array.isArray(it.outputs) ? it.outputs : [];
  for (let j = outs.length - 1; j >= 0; j--) if (outs[j] && outs[j].type === "video") return outs[j];
  return it.output_video || null;
}
async function vidStatus(req, env, json) {
  const b = await req.json().catch(() => ({})), id = String(b.id || ""), d = String(b.device || "").toUpperCase();
  if (!/^[\w-]{8,80}$/.test(id) || !DEV2.test(d)) return json({ error: "Demande invalide" }, 400);
  const raw = await env.LICENCES.get("vidj:" + id); if (!raw) return json({ error: "Vid\xE9o introuvable" }, 404);
  const job = JSON.parse(raw); if (job.d !== d) return json({ error: "Vid\xE9o introuvable" }, 404);
  if (job.st === "done") return json({ status: "done" });
  if (job.st === "fail") return json({ status: "fail", error: job.e || "\xC9chec de la g\xE9n\xE9ration" });
  const save = () => env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 30 });
  const fail = async (e, detail) => { job.st = "fail"; job.e = e; await save(); const left = await vcAdd(env, d, job.c || VC_COST.hd); await vcLog(env, d, job.c || VC_COST.hd, "render_refund", job.iid); await vidLogErr(env, "status", d, job.p, 0, detail || { error: e }); return json({ status: "fail", error: e + " Vos cr\xE9dits sont rendus.", credits: left }); };
  let it = {};
  try { const r = await gem(env, "v1beta/interactions/" + encodeURIComponent(job.iid), { method: "GET", signal: AbortSignal.timeout(6e4) }); it = await r.json().catch(() => ({})); } catch (e) {}
  const S = String(it.status || "");
  if (S === "completed") {
    const v = omniVideo(it);
    if (!v || !v.data && !v.uri) return fail("L’IA n’a pas pu cr\xE9er cette vid\xE9o (photo refus\xE9e par le filtre de s\xE9curit\xE9 ?).", it);
    let bytes;
    try {
      if (v.data) { const s = atob(v.data); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
      else { const u = new URL(v.uri), r = u.hostname.endsWith("googleapis.com") ? await gem(env, u.pathname.slice(1) + u.search, { method: "GET" }) : await fetch(v.uri); if (!r.ok) throw new Error("download " + r.status); bytes = new Uint8Array(await r.arrayBuffer()); }
    } catch (e) { return fail("La vid\xE9o n’a pas pu \xEAtre r\xE9cup\xE9r\xE9e.", { error: String(e) }); }
    await env.LICENCES.put("vidb:" + id, bytes, { expirationTtl: 60 * 60 * 24 * 30 });
    job.st = "done"; job.mime = v.mime_type || "video/mp4"; await save();
    return json({ status: "done" });
  }
  if (["failed", "cancelled", "budget_exceeded", "incomplete"].includes(S)) return fail("La g\xE9n\xE9ration a \xE9chou\xE9.", it);
  if (Date.now() - job.t > 25 * 60 * 1e3) return fail("La g\xE9n\xE9ration a pris trop de temps.", it);
  return json({ status: "run" });
}
async function vidFile(url, env) {
  const id = url.searchParams.get("id") || "", d = String(url.searchParams.get("d") || "").toUpperCase();
  const raw = /^[\w-]{8,80}$/.test(id) ? await env.LICENCES.get("vidj:" + id) : null, job = raw ? JSON.parse(raw) : null;
  if (!job || job.d !== d || job.st !== "done") return new Response("Introuvable", { status: 404 });
  const buf = await env.LICENCES.get("vidb:" + id, { type: "arrayBuffer" });
  if (!buf) return new Response("Expir\xE9e", { status: 410 });
  return new Response(buf, { headers: { "Content-Type": job.mime || "video/mp4", "Cache-Control": "private, max-age=86400", ...cors } });
}
/* historique « Mes vidéos IA » (30 jours) */
async function vidList(env, d) {
  const r = await env.LICENCES.list({ prefix: "vidl:" + d + ":" });
  return r.keys.map((k) => ({ id: k.name.split(":").slice(2).join(":"), p: k.metadata && k.metadata.p, q: k.metadata && k.metadata.q, t: k.metadata && k.metadata.t })).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 40);
}
/* Portrait studio (photo) : réservé aux abonnés Premium, 20 par mois inclus (Gemini image ≈ 0,04 $ l'image) */
var PORTRAIT_BG = { noir: "seamless matte black", blanc: "seamless pure white", gris: "seamless soft grey" };
async function vidPhoto(req, env, json) {
  if (!env.GEM) return json({ error: "Indisponible pour le moment." }, 503);
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), img = String(b.image || ""), bg = PORTRAIT_BG[b.bg] ? b.bg : "noir";
  if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 4e6) return json({ error: "Photo invalide ou trop lourde" }, 400);
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), pe = await env.LICENCES.get("endp:" + d);
  if (!pe || pe < today) return json({ error: "Le portrait studio fait partie de l’abonnement Premium.", code: "premium" }, 402);
  const k = "php:" + d + ":" + today.slice(0, 7), used = Number(await env.LICENCES.get(k) || 0), cap = Number(env.PORTRAIT_MONTH || 20);
  if (used >= cap) return json({ error: "Vous avez utilis\xE9 vos " + cap + " portraits du mois.", code: "cap" }, 429);
  await env.LICENCES.put(k, String(used + 1), { expirationTtl: 60 * 60 * 24 * 40 });
  try {
    const out = await gemImage(env, "Professional studio portrait of this same person, head and shoulders, " + PORTRAIT_BG[bg] + " background, soft studio key light and rim light, sharp focus, 85mm lens, vertical 4:5. Keep the face identity, expression, smile and teeth exactly identical. No text, no watermark.", [img]);
    return json({ image: out, left: cap - used - 1 });
  } catch (e) {
    await env.LICENCES.put(k, String(used), { expirationTtl: 60 * 60 * 24 * 40 });
    await vidLogErr(env, "portrait", d, "", 0, { error: String(e) });
    return json({ error: "Le portrait n’a pas pu \xEAtre cr\xE9\xE9. R\xE9essayez." }, 502);
  }
}
__name(vidPhoto, "vidPhoto");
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
        if (P.creator) return json({ error: "Demande invalide" }, 400);
        const crc = P.aiPack || P.pack || P.vidPack ? null : await crOf(env, device), amount = crPrice(P, plan, crc);
        const r = await fetch(api(env) + "/checkouts", {
          method: "POST",
          headers: { Authorization: "Bearer " + env.CHARGILY_SECRET, "Content-Type": "application/json" },
          body: JSON.stringify({
            amount,
            currency: "dzd",
            locale: "fr",
            success_url: url.origin + "/ok",
            failure_url: url.origin + "/echec",
            webhook_endpoint: url.origin + "/webhook",
            description: "DentaGest DZ \u2014 " + P.label + " \u2014 " + device + (crc ? " \u2014 code " + crc : ""),
            metadata: { device, plan }
          })
        });
        const co = await r.json().catch(() => ({}));
        if (!r.ok || !co.checkout_url) return json({ error: "Chargily indisponible" }, 502);
        await env.LICENCES.put("co:" + co.id, JSON.stringify({ device, plan, amount, at: Date.now() }), { expirationTtl: 60 * 60 * 24 * 7 });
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
        if (!P || !DEV2.test(meta.device || "") || Number(co.amount) < (Number(meta.amount) || P.amount)) return new Response("ignored");
        if (P.aiPack || P.pack || P.vidPack) {
          if (P.vidPack) await addVidPack(env, meta.device, P.vidPack, P.vidTier);
          else if (P.aiPack) await addAiPack(env, meta.device, P.aiPack);
          else await addPack(env, meta.device, P.pack);
          await env.LICENCES.put("done:" + co.id, iso(/* @__PURE__ */ new Date()));
          return new Response("ok");
        }
        const today = /* @__PURE__ */ new Date(), payload = await nextLicence(env, meta.device, P, meta.plan, today), code = await signLicence(env, payload);
        await env.LICENCES.put("lic:" + meta.device, code);
        await env.LICENCES.put("end:" + meta.device, payload.e, { metadata: { e: payload.e } });
        if (payload.pe) await env.LICENCES.put("endp:" + meta.device, payload.pe, { metadata: { e: payload.pe } });
        await env.LICENCES.put("done:" + co.id, iso(today));
        await env.LICENCES.delete("iaq:" + meta.device);
        try { await refReward(env, meta.device); } catch (e) { console.error("parrainage", e); }
        try { await crReward(env, meta.device, meta.plan, Number(co.amount)); } catch (e) { console.error("createur", e); }
        return new Response("ok");
      }
      if (path === "/ai/smile" && req.method === "POST") {
        const origin = req.headers.get("Origin") || "";
        const allowed = (env.APP_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
        if (allowed.length && origin && !allowed.includes(origin)) return json({ error: "Origine non autoris\xE9e" }, 403);
        return handleSmile(req, env, json);
      }
      if (path === "/ai/quota" && req.method === "POST") return handleQuota(req, env, json);
      if (path === "/vid/credits" && req.method === "POST") { const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(); if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400); const tier = await vcTier(env, d); return json({ credits: await vidCredits(env, d), tier: tier.t, tierEnd: tier.e, fhd: tier.fhd, ortho: tier.ortho, costs: VC_COST, presets: Object.keys(VID_PRESETS), reels: Object.fromEntries(Object.entries(REELS).map(([k, v]) => [k, v.in])) }); }
      if (path === "/vid/start" && req.method === "POST") return vidStart(req, env, json);
      if (path === "/vid/refine" && req.method === "POST") return vidRefine(req, env, json);
      if (path === "/vid/recommend" && req.method === "POST") return vidRecommend(req, env, json);
      if (path === "/vid/list" && req.method === "POST") { const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(); if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400); return json({ videos: await vidList(env, d) }); }
      if (path === "/vid/photo" && req.method === "POST") return vidPhoto(req, env, json);
      if (path === "/vid/status" && req.method === "POST") return vidStatus(req, env, json);
      if (path === "/vid/file" && req.method === "GET") return vidFile(url, env);
      if (path === "/admin" && req.method === "GET") return adminPage();
      if (path === "/admin/api/issue" && req.method === "POST") {
        if (!await adminAuth(req, env, safeEq, hmacHex)) return json({ error: "Non autoris\xE9" }, 403);
        const body = await req.clone().json().catch(() => ({})), res = await adminIssue(req, env, { PRICES, nextLicence, signLicence, addPack, iso, json });
        if (res.status === 200 && PRICES[body.plan] && !PRICES[body.plan].pack && !PRICES[body.plan].aiPack && !PRICES[body.plan].vidPack && !PRICES[body.plan].creator) {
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
      if (path === "/promo" && req.method === "POST") {
        const { device, code } = await req.json().catch(() => ({}));
        if (!DEV2.test(device || "")) return json({ error: "Appareil invalide" }, 400);
        const r = await crAttach(env, device, code);
        return r ? json({ ok: true, ...r }) : json({ error: "Code promo inconnu ou d\xE9j\xE0 utilis\xE9 sur cet appareil" }, 404);
      }
      if (path === "/createur" && req.method === "GET") {
        const code = String(url.searchParams.get("c") || "").toUpperCase(), k = url.searchParams.get("k") || "";
        const c = CRC.test(code) ? JSON.parse(await env.LICENCES.get("cr:" + code) || "null") : null;
        if (!c || !safeEq(k, await crToken(env, code))) return page("Lien invalide", "Demandez votre lien personnel \xE0 DentaGest DZ.");
        return creatorPage(code, c, await crSummary(env, code));
      }
      if (path.startsWith("/admin/api/cr") && req.method === "POST") {
        if (!await adminAuth(req, env, safeEq, hmacHex)) return json({ error: "Non autoris\xE9" }, 403);
        const b = await req.json().catch(() => ({}));
        if (path === "/admin/api/cr-list") return json({ creators: await crList(env) });
        if (path === "/admin/api/cr-quote") {
          const dev = String(b.device || "").trim().toUpperCase(), P = PRICES[b.plan];
          if (!DEV2.test(dev) || !P) return json({ error: "Demande invalide" }, 400);
          const crc = P.aiPack || P.pack ? null : await crOf(env, dev);
          return json({ amount: crPrice(P, b.plan, crc), base: P.amount, code: crc || null });
        }
        const code = String(b.code || "").trim().toUpperCase();
        if (!CRC.test(code)) return json({ error: "Code : 3 \xE0 16 lettres/chiffres, commence par une lettre" }, 400);
        if (path === "/admin/api/cr-save") {
          if (await env.LICENCES.get("refc:" + code)) return json({ error: "Code d\xE9j\xE0 pris par un parrainage" }, 400);
          const old = JSON.parse(await env.LICENCES.get("cr:" + code) || "null");
          const c = { name: String(b.name || "").slice(0, 60), contact: String(b.contact || "").slice(0, 120), freq: b.freq === "s" ? "s" : "m", off: !!b.off, created: old && old.created || iso(/* @__PURE__ */ new Date()) };
          await env.LICENCES.put("cr:" + code, JSON.stringify(c));
          return json({ ok: true, code, token: await crToken(env, code) });
        }
        if (path === "/admin/api/cr-paid") {
          const s2 = await crSummary(env, code), a = Math.round(Number(b.amount) || 0);
          if (a <= 0 || a > s2.owed) return json({ error: "Montant invalide (d\xFB : " + s2.owed + " DA)" }, 400);
          await env.LICENCES.put("crpay:" + code + ":" + (/* @__PURE__ */ new Date()).toISOString(), "1", { metadata: { a, n: String(b.note || "").slice(0, 80), t: iso(/* @__PURE__ */ new Date()) } });
          return json({ ok: true });
        }
        return json({ error: "Inconnu" }, 404);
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
          try { if (!await crAttach(env, device, ref)) await refAttach(env, device, ref); } catch (e) { console.error("parrainage", e); }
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