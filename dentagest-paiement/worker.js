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
  try { await env.LICENCES.put("vlog:" + Date.now() + ":" + d, JSON.stringify({ step, p, status, err: JSON.stringify(j && (j.error || (j.status ? { status: j.status, error: j.error, reason: j.status_reason || j.failure_reason || j.blocked_reason || null, out: (j.steps || []).filter((x) => x.type !== "user_input").slice(-1) } : j))).slice(0, 900) }), { expirationTtl: 60 * 60 * 24 * 30 }); } catch (e) {}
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
    const r = await gem(env, "v1beta/models/" + REC_MODEL(env) + ":generateContent", { method: "POST", signal: AbortSignal.timeout(3e4), body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json" } }) });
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
  if (job.v === 2 && job.st === "done") return json({ status: "done", segments: job.segs.length, durs: job.segs.map((s) => s.dur) });
  if (job.st === "done") return json({ status: "done" });
  if (job.v === 2 && job.st !== "fail") return vidStatus2(env, json, id, d, job);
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
  const seg = Math.max(0, Math.min(9, Number(url.searchParams.get("s") || 0) || 0));
  const buf = await env.LICENCES.get(job.v === 2 ? "vidb:" + id + ":" + seg : "vidb:" + id, { type: "arrayBuffer" });
  if (!buf) return new Response("Expir\xE9e", { status: 410 });
  return new Response(buf, { headers: { "Content-Type": job.mime || "video/mp4", "Cache-Control": "private, max-age=86400", ...cors } });
}
/* historique « Mes vidéos IA » (30 jours) */
async function vidList(env, d) {
  const r = await env.LICENCES.list({ prefix: "vidl:" + d + ":" });
  return r.keys.map((k) => ({ id: k.name.split(":").slice(2).join(":"), p: k.metadata && k.metadata.p, q: k.metadata && k.metadata.q, t: k.metadata && k.metadata.t })).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 40);
}
/* AI Studio v2 (paquet v4.7.1 du propriétaire, 3 déc. 2026) : 42 modèles. Généré depuis dental_templates_v2.json, ne pas modifier à la main. */
var TPL2 = {"flagship_dsd_cinema_transformation":{"m":"flagship_4photo_3segment_dsd","p":"3-segment Flagship Digital Smile Design cinema Reel using 4 real patient photographs (Full Face Before/After + Close-Up Mouth Before/After) with optional 0-DA eye-privacy masking applied prior to generation.","c":75,"cd":20,"d":22,"cf":95,"seg":{"act1_facial_dsd_to_macro":"Use the first image (patient full-face portrait BEFORE) as the exact starting frame and the second image (intraoral close-up teeth BEFORE) as the exact final frame. Vertical 9:16 ultra-cinematic dark-studio dental showcase. Hold cleanly for 1.2 seconds on the exact patient portrait in the first image (preserving any black privacy bar or blur over the eyes completely unchanged if present). A sleek translucent emerald-cyan Digital Smile Design biometric wireframe grid sweeps gracefully down across the face, drawing razor-thin white facial midline, horizontal symmetry axes, and upper/middle/lower facial third guides (clean minimalist geometry—zero gibberish text or random numbers). The camera then performs a silky, continuous macro push-in straight toward the patient's smile, transitioning seamlessly with zero hard cuts into the exact pixel-perfect intraoral teeth close-up of the second image. Deep cinematic bass pulse and subtle holographic scan audio, zero text, zero watermarks.","act2_macro_makeover_golden_ratio":"Use the first image (intraoral close-up BEFORE) as the exact starting frame and the second image (intraoral close-up AFTER) as the exact final frame. Vertical 9:16 locked-camera 85mm f/2.8 extreme macro dental cinematography. Hold briefly for 1 second on the exact real pre-operative teeth in the first image. A dramatic dark studio vignette briefly spotlights the central teeth while crisp white Golden Ratio proportion guides and subtle Fibonacci spiral arcs sketch cleanly over the arch (pure clean white lines, zero gibberish text). With a smooth luminous wave sweep across the arch, the teeth transform seamlessly into the exact restored ceramic/composite contours, natural incisal translucency, and wet enamel micro-texture of the second image. The proportion lines fade cleanly away, holding sharp and steady for two seconds on the exact pixel-perfect post-operative close-up of the second image. Rhythmic cinematic riser and crisp glass chime, zero text, zero watermarks.","act3_full_face_reveal":"Use the first image (patient full-face portrait BEFORE) as the exact starting frame and the second image (patient full-face portrait AFTER) as the exact final frame. Vertical 9:16 dark-studio luxury dental portrait cinema. Hold cleanly for 1.2 seconds on the exact before portrait in the first image (strictly preserving any black eye-privacy bar or eye blur unchanged if present). On a clean cinematic light-sweep beat drop, transition seamlessly into the exact after portrait of the second image, where the patient's newly restored smile comes subtly alive with authentic natural breathing, gentle confident smile micro-movement, and crisp studio rim lighting—holding steady on the exact finished portrait. Confident modern luxury beat drop ending cleanly, zero text, zero watermarks."}},"odf_multivisit_timelapse_1080p":{"m":"local_ffmpeg_1080p_dissolve","p":"Local 0-DA Full HD 1080x1920 (-crf 15) render using crisp 0.18s clinical dissolves across auto-aligned ordered visit photos (2 to 15 visits), wrapped in the DentaGest emerald-and-gold clinic frame with monthly stage badges. If fewer than 4 photos are uploaded, optionally generate 2mm intermediate biomechanical keyframes via nano-banana-2.1 first.","c":25,"cd":0,"d":12,"min":2,"max":15},"viral_5act_case_breakdown":{"m":"local_canvas_ffmpeg_5act","p":"Local 0-DA Full HD 1080x1920 (-crf 15) 5-act motion-graphics case showcase: Act 1 Smartphone Zoom -> Act 2 Dark Studio Amber Embers + Clinical Callout -> Act 3 Animated White DSD Blueprint -> Act 4 Retro 2-1 Countdown -> Act 5 Studio Display Before/After Wipe + Clinic Logo End-Card.","c":20,"cd":0,"d":14},"clinic_empty_to_ready_assembly":{"m":"reverse_empty_room_to_real_clinic","p":"Locked-tripod architectural 24mm DSLR real-time mechanical room-assembly video—zero camera shake, zero hard cuts, 100% realistic gravity, inertia, contact shadows, and surface reflections matching the room's natural window and ceiling light. Starting cleanly on the completely empty bare room in the first image, every real architectural element and piece of equipment visible in the final image physically materializes, slides, unfolds, and locks into place in logical construction order: first, wall finishes, cabinetry, drawers, countertops, and sink units glide out seamlessly along the walls and settle flush with crisp wooden and soft-close clicks; next, the exact dental chair and unit from the final image—preserving its exact brand geometry, upholstery color, base, backrest, delivery tray, articulated operating lamp arm, and handpiece hoses—glides smoothly onto the floor, locks its heavy base solidly with realistic weight and floor shadows, and mechanically unfolds its backrest, armrests, and overhead lamp into its exact final clinical position; finally, all remaining room objects from the final image (stools, wall artwork, plants, equipment carts, and accents) settle crisply into place with subtle natural bounce, landing pixel-accurately on the exact finished dental clinic of the final image. Authentic tactile mechanical assembly foley—soft cabinet slides, cushioned hydraulic chair lock, gentle lamp click—zero people unless present in the final frame, zero text, zero watermarks.","c":35,"cd":10,"d":8,"an":1,"er":"Edit this real dental clinic photograph into a completely empty, bare architectural room ready for renovation: remove the dental chair and entire dental unit, all cabinetry, countertops, sinks, stools, X-ray arms, monitors, wall frames, plants, clutter, and any people. Preserve the EXACT camera lens, perspective, floor material, walls, windows, exterior view, ceiling, and natural lighting direction 100% unchanged so it aligns pixel-for-pixel as the starting frame before the clinic is assembled. Photorealistic architectural photography, zero text, zero watermarks.","wk":" In the final two seconds after the chair and room finish assembling, the smiling dentist wearing clean clinic scrubs walks naturally into frame from the side, stands proudly beside the dental chair, and gives a warm, friendly welcoming wave toward the camera."},"vfx_aurora_ribbon_restore":{"m":"first_last_frame","p":"Use the uploaded pre-operative photograph as the exact first frame and the uploaded post-operative photograph as the exact final frame. Vertical 9:16, fixed locked camera, ultra-photorealistic luxury dental motion graphics with premium cinematic lighting. Maintain identical camera angle, framing, magnification, lighting, tooth position, gingival architecture, and photographic composition throughout—preserve all untreated adjacent teeth, lips, gingiva, facial tissues, and background completely unchanged and motionless. Only animate the clinical transformation of the treated teeth differing between the first and final frames. A soft aurora-like ribbon of luminous teal, cyan, white, and subtle gold light gently emerges and flows gracefully around the treated dental area in smooth sweeps, progressively leaving behind the exact reconstructed enamel, natural shade, translucency, mamelons, incisal halo, and wet surface gloss of the final photograph with each pass of light. As the final aurora wave fades cleanly, hold for two steady seconds on the exact pixel-perfect uploaded post-operative photograph with soft cinematic reflections. Refined ambient chime audio, zero text, zero logos.","c":30,"cd":10,"d":8},"vfx_cad_blueprint_restore":{"m":"first_last_frame","p":"Use the uploaded pre-operative photograph as the exact first frame and the uploaded post-operative photograph as the exact final frame. Vertical 9:16, fixed locked camera, ultra-photorealistic clinical precision. Maintain identical camera angle, framing, magnification, lighting, tooth position, gingival architecture, and composition throughout—preserve all untreated adjacent teeth, lips, gingiva, and background completely unchanged. Only the treated teeth differing between the first and final photographs are overlaid with a crisp architectural engineering graph-paper projection. Fine white construction lines, proportional grids, spline curves, Bézier guides, symmetry axes, and clean geometric anatomical reference points sketch the exact ideal incisal edge, line angles, emergence profile, and contact area of the final photograph with fluid animated strokes. The wireframe blueprint gains realistic depth as a translucent 3D restoration model that builds layer by layer—dentin opacity, enamel thickness, incisal translucency, halo effect, and natural surface micro-texture—before the grid and guide lines fade cleanly away. Finish with a subtle cinematic light sweep across the restored teeth and hold cleanly on the exact pixel-perfect uploaded post-operative photograph. Crisp subtle digital drafting sound design, zero text, zero numbers, zero logos.","c":35,"cd":10,"d":8},"vfx_wireframe_particle_restore":{"m":"first_last_frame","p":"Use the uploaded pre-operative photograph as the exact first frame and the uploaded post-operative photograph as the exact final frame. Vertical 9:16, fixed locked macro camera (zero framing drift, zero tooth movement), extreme macro dental photography. Maintain identical framing, lighting, untreated adjacent teeth, gingiva, and background throughout. Clean luminous cyan-blue optical scanning lines sweep smoothly across the dental arch, followed by minimal geometric visual diagnostic markers highlighting only the treated dental area differing between the first and final frames. The treated zone transitions into a crisp transparent 3D polygonal wireframe mesh; thousands of fine luminous microscopic particles and digital facets smoothly assemble layer by layer to reconstruct the exact natural enamel texture, translucency, mamelons, and incisal halo of the post-operative photograph. The wireframe dissolves seamlessly into the exact pixel-perfect uploaded post-operative clinical photograph, holding cleanly with realistic wet enamel reflections. Refined futuristic optical-scan audio, zero text, zero numbers, zero logos.","c":35,"cd":10,"d":8},"odf_encombrement_timelapse":{"m":"multi_stage_or_first_last","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Vertical 9:16 locked-tripod 85mm f/2.8 DSLR intraoral frontal clinical orthodontic time-lapse inside clear cheek retractors under steady calibrated ring-flash lighting—rock-steady framing with natural living wet saliva highlights and zero camera shake, zero zoom, zero flicker. Hold cleanly for 1.5 seconds on the real initial dental crowding in the first image so the initial misalignment is clearly visible. From second 1.5 to second 7.5, animate a continuous, ultra-fluid biomechanical orthodontic alignment: each crowded, rotated, and overlapping tooth smoothly derotates, levels along the occlusal plane, and translates along natural anatomical paths millimeter-by-millimeter—strictly preserving exact constant tooth count, natural crown morphology, and wet enamel reflections. Where orthodontic brackets and an archwire are already present in the uploaded photographs, keep every bracket rigidly fixed to its exact tooth center and keep the single continuous silver NiTi archwire seated smoothly inside every bracket slot, gently unbending into a clean taut horizontal curve as the teeth align (strictly constant bracket count, zero detaching wire, zero extra loops, zero hands, zero tools). By second 7.5, all upper and lower teeth settle seamlessly into the exact balanced Class I occlusion of the second image and hold rock-steady for two seconds. Subtle calm time-lapse glide audio and refined completion chime, zero text, zero numbers, zero watermarks.","c":30,"cd":5,"d":8,"st":[{"id":"odf_space_opening","fr":"Étape 1 : Ouverture d'espace","nb":"Show the exact same orthodontic patient's dental arch ~35% through alignment with initial space opened for crowded/ectopic teeth, preserving constant tooth count, identical gums, retractors, and lighting. Zero text."},{"id":"odf_finishing_arch","fr":"Étape 2 : Alignement & Finition (75%)","nb":"Show the exact same orthodontic patient's dental arch ~75% aligned with leveled occlusal plane and centered midline approaching final Class I finish, keeping identical gums, retractors, and lighting. Zero text."}]},"work_ortho_active_shift":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Locked-tripod 85mm f/2.8 DSLR intraoral orthodontic macro video inside clear cheek retractors under steady calibrated ring-flash lighting with natural wet saliva highlights. Starting strictly on the real crowded teeth in the first image, each tooth smoothly derotates, levels along the occlusal plane, and translates along realistic anatomical orthodontic paths while preserving constant tooth count and natural crown morphology, settling seamlessly into the exact aligned occlusion of the second image. Calm refined audio.","c":20,"cd":5,"d":6,"st":[{"id":"ortho_mid_alignment","fr":"Étape intermédiaire d'alignement (Mi-traitement)","nb":"Show the exact same patient's dental arch halfway (50%) aligned between the initial crowding of the reference image and a balanced Class I arch—teeth shifted naturally by ~2mm with constant tooth count, identical gingiva, retractors, and ring-flash lighting. Zero text."}],"an":1},"work_prophy_polish_shine":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Raw 85mm f/2.8 DSLR intraoral dental hygiene macro video under steady ring-flash lighting. A real silver-and-white low-speed contra-angle prophylaxis handpiece fitted with a soft ribbed rubber prophy polishing cup carrying a tiny dab of fine mint polishing paste glides smoothly across the stained labial tooth surfaces from left to right, gently rotating against the enamel to buff away extrinsic stains, followed by a brief clean water-air rinse that reveals the exact glossy, spotless enamel of the second image. Soft low-speed rotary hum and light water rinse.","c":20,"cd":5,"d":5,"st":[{"id":"prophy_paste_mid","fr":"Polissage à la cupule en cours","nb":"Show the anterior teeth of the reference image freshly cleaned of dark extrinsic stains with a slight dab of fine white polishing paste on the labial surface before final rinse, keeping exact anatomy and lighting. Zero text."}],"an":1},"work_whitening_gel_uv":{"m":"first_last_frame","p":"Use the first image as the exact starting frame and the second image as the exact final frame. Vertical 9:16 locked-camera 85mm f/2.8 DSLR intraoral dental macro video inside clear cheek retractors under steady calibrated ring-flash lighting with subtle natural patient breathing and glistening wet saliva highlights. Hold cleanly for 1.5 seconds on the natural yellowish-stained teeth of the first image so the initial shade is clearly visible. Next, a neat scalloped opaque bright-blue gingival barrier smoothly forms strictly along the upper and lower gum margins and papillae while a thin, glossy translucent-red whitening gel smoothly coats ONLY the labial enamel of the anterior teeth (strictly keeping gums free of red gel and teeth free of blue resin). Then, a curved clinical whitening lamp just outside frame casts a focused cool-blue activation light across the anterior teeth for two seconds as tiny micro-bubbles shimmer in the red gel, fading cleanly back to neutral ring-flash lighting. Finally, a slim white surgical suction tip held in matte-black nitrile gloves sweeps smoothly across the arches, cleanly vacuuming away the red whitening gel and lifting off the intact blue gingival barrier strip in one uninterrupted pass to reveal and hold cleanly on the exact naturally brightened pearly-white teeth, authentic enamel micro-texture, and healthy pink gingiva of the final image. Quiet clinical suction whoosh and soft LED completion tone, zero text, zero numbers, zero watermarks.","c":20,"cd":5,"d":8,"st":[{"id":"barrier_and_gel","fr":"Digue liquide bleue + Gel blanchissant","nb":"Apply a clinically accurate in-office dental whitening setup to the exact teeth in the reference image: place a neat, smooth, opaque bright-blue liquid gingival barrier resin strictly along the upper and lower gum margins and interdental papillae (zero blue resin on the tooth surfaces), and coat ONLY the labial enamel of the upper and lower anterior teeth with a thin, smooth, glossy translucent-red whitening gel layer with subtle natural micro-bubbles (strictly zero red gel touching the gums). Keep the exact tooth shapes, clear cheek retractors, lips, skin pores, framing, and ring-flash lighting 100% identical. Zero text."}]},"work_laser_gum_contour":{"m":"first_last_frame","p":"Use the first image as the exact starting frame and the second image as the exact final frame. Vertical 9:16 continuous, fluid live-action 85mm f/2.8 clinical macro video with subtle natural patient breathing and glistening wet saliva highlights—zero hard cuts, zero jump-cuts. Hold cleanly for 1 second on the initial gumline and short crowns of the first image. Next, a slender brushed-steel dental diode laser handpiece with a fine thin glass fiber tip held in matte-black nitrile gloves enters cleanly from the lower-right angle with a tiny pinpoint red aiming dot (clean bloodless tissue contouring, zero smoke, zero flame). In one continuous, thorough arch-wide sweep covering EVERY treated upper anterior tooth from right canine across the right lateral, both central incisors, left lateral, all the way to the left canine, the fine laser tip traces each scalloped gingival zenith one by one, visibly elevating and harmonizing the entire pink gumline across the full smile to expose longer, symmetrical tooth crowns matching the second image. As the slender laser handpiece withdraws smoothly out of frame, hold cleanly for two steady seconds on the exact pixel-perfect recontoured smile and calm healthy pink gingiva of the final image. Subtle quiet diode laser hum and soft completion chime, zero text, zero numbers, zero watermarks.","c":20,"cd":5,"d":8,"st":[{"id":"laser_recontour_mid","fr":"Recontourage gingival (mi-parcours)","nb":"Subtly elevate and harmonize the gingival zeniths on the upper central incisors of the reference image halfway toward a symmetrical aesthetic gumline with crisp healthy tissue. Keep all teeth, lips, retractors, and lighting 100% identical. Zero text."}]},"work_turbine_prep_crown":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the final image as the exact real AFTER photo. Continuous 85mm f/2.8 DSLR prosthodontic macro video with subtle natural breathing and wet enamel reflections. A slim brushed-steel miniature high-speed dental turbine held in matte-black nitrile gloves enters cleanly from the anterior-inferior angle with its small head in front of the arch and fine coolant water mist, precisely refining the tooth into a clean chamfer crown preparation. The turbine withdraws and gloved fingertips gently seat the custom ceramic crown flush with the pink gingiva, matching the exact shade, translucency, and morphology of the final image. Quiet clinical water-mist and soft seating click, zero text.","c":20,"cd":5,"d":7,"st":[{"id":"crown_abutment_prep","fr":"Moignon préparé (avant scellement)","nb":"Transform only the target tooth from the reference image into a clean, smooth clinical full-crown chamfer preparation (reduced abutment with crisp supragingival finish line and healthy pink gingiva). Keep all adjacent teeth, lower arch, retractors, and ring-flash lighting 100% identical. Zero text."}],"an":1},"work_composite_sculpt_cure":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the final image as the exact real AFTER photo. Continuous, fluid live-action 85mm f/2.8 DSLR intraoral dental macro video inside clear cheek retractors under calibrated ring-flash lighting with subtle natural patient breathing and glistening wet saliva highlights. Stage 1 (Caries Excavation): Starting strictly on the dark caries or defect in the first image, a slim brushed-steel dental contra-angle handpiece with a tiny miniature head and small round diamond bur held in matte-black nitrile gloves enters from the lower-right angle with a fine coolant water mist, cleanly excavating all dark decay to leave bright, clean, bevelled cavity margins completely free of stain. Stage 2 (Composite Sculpting & Light Cure): As the handpiece withdraws, a slender 1.5mm gold-titanium LM-Arte Solo Anterior composite tip gently packs and sculpts shade-matched nanohybrid composite into the clean prepared cavity, seamlessly matching the exact tooth contours of the final image. Finally, a plain matte-black cordless dental LED curing light with an angled glass tip briefly illuminates the restored tooth with a focused royal-blue beam and withdraws, revealing the live, wet, mirror-polished finished smile of the final image. Quiet clinical handpiece hum, gentle water mist, and soft LED beep, zero text, zero watermarks.","c":20,"cd":5,"d":5,"st":[{"id":"prepared_cavity","fr":"Cavité préparée (carie nettoyée)","nb":"Remove all dark brown-black caries or defect from the affected tooth in the reference image and replace it with a clean, freshly excavated clinical cavity preparation showing healthy light-cream dentin and crisp bevelled translucent enamel margins completely free of stain, ready for composite bonding. Keep every other tooth, gums, frenum, lips, cheek retractors, framing, and lighting 100% identical. Zero text."}],"an":1},"work_veneer_snap_on":{"m":"first_last_frame","p":"Use the first image as the exact starting frame and the second image as the exact final frame. Vertical 9:16 locked-camera 85mm f/2.8 DSLR intraoral dental macro video inside clear cheek retractors under steady calibrated ring-flash lighting with subtle natural patient breathing and glistening wet saliva highlights. Hold cleanly for 1.5 seconds on the natural teeth in the first image so the initial condition is clearly visible. Next, matte-black nitrile-gloved fingertips holding a slender black adhesive micro-applicator stick enter smoothly from the lower-right angle and gently seat ultra-thin, paper-thin translucent porcelain veneers flush onto the treated anterior teeth from the central incisors outward, seating each veneer cleanly along the pink gingival margin with realistic wet luting-cement sheen and zero gaps. Once all veneers are seated seamlessly into the exact proportions of the final image, a plain matte-black cordless dental LED curing light with an angled glass fiber tip briefly sweeps a focused cool-blue tack-cure light beam across the seated veneers (keeping gums natural pink, zero full-screen purple tint) and withdraws smoothly, revealing and holding cleanly for two seconds on the exact pixel-perfect restored smile, natural incisal translucency, and wet ceramic gloss of the final image. Subtle delicate ceramic seating clicks and quiet clinical LED beep, zero text, zero numbers, zero watermarks.","c":20,"cd":5,"d":8,"st":[{"id":"veneer_minimal_prep","fr":"Préparation pelliculaire / Try-in","nb":"Show ultra-conservative smooth minimal-prep labial enamel surfaces on the upper anterior teeth of the reference image ready for porcelain veneer bonding, preserving healthy pink gingiva and exact framing. Zero text."}]},"work_ultrasonic_scaling":{"m":"first_last_frame","p":"Use the first image as the exact starting frame and the second image as the exact final frame. Vertical 9:16 locked-camera 85mm f/2.8 DSLR intraoral dental macro video inside clear cheek retractors under steady calibrated ring-flash lighting with subtle natural patient breathing and glistening wet saliva highlights. Hold cleanly for 1.5 seconds on the calculus and plaque along the gumline in the first image so the initial buildup is clearly visible. Next, a slender brushed-steel piezoelectric ultrasonic scaler handpiece with a fine curved metal scaling tip held in matte-black nitrile gloves enters cleanly from the lower-right angle, emitting a delicate calibrated atomized coolant water spray. The lateral edge of the fine vibrating metal tip stays positioned low and adapted strictly along the gingival sulcus and cervical tooth-gum collar at the base of the teeth (right where the calculus meets the pink gum margin), tracing smoothly along the sulcus and interdental papillae from left to right to visibly flake and detach the yellowish-brown tartar deposits cleanly away into the water mist, progressively revealing smooth clean cervical enamel and open interdental spaces underneath. As the scaler withdraws, a slim white surgical suction tip sweeps smoothly across the arch clearing the fine water mist, revealing and holding cleanly for two seconds on the exact pixel-perfect scaled teeth, clean gingival sulcus, and calm healthy pink gingiva of the final image. Authentic gentle piezoelectric ultrasonic hum, fine water-mist spray, and quiet clinical suction audio, zero text, zero numbers, zero watermarks.","c":20,"cd":5,"d":8,"st":[{"id":"half_scaled_arch","fr":"Détartrage en cours (moitié nettoyée)","nb":"Remove the calculus tartar and stains from the left half of the anterior teeth in the reference image so they look clean and smooth while leaving the right half untouched with its original tartar. Keep exact teeth, gums, retractors, and lighting 100% identical. Zero text."}]},"live_3d_laser_scan":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Live-action clinical close-up with natural subtle breathing and realistic micro-movements of the lips and cheeks—never a static slideshow. Starting strictly on the first image, a razor-sharp glowing {{accent_color|emerald-green and white}} 3D facial wireframe mesh maps the mouth and a thin luminous horizontal laser scan line sweeps smoothly downward across the teeth. As the scan beam passes, 100% of the teeth completely transform into the exact aligned, restored smile from the second image by second 4, then hold clearly on the patient breaking into a natural confident live smile. Clean scanner hum and subtle completion chime.","c":20,"cd":5,"d":6},"live_3d_face_grid_animate":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Live-action dental portrait. Crisp luminous white facial analysis grid lines draw themselves smoothly top-to-bottom and left-to-right across the patient's face like high-end 3D orthodontic diagnostics. As the grid locks onto the mouth, the teeth seamlessly upgrade into the exact restored smile from the second image while the patient breathes and smiles naturally, and the grid fades cleanly away. Minimalist diagnostic beep and warm shimmer.","c":20,"cd":5,"d":6},"live_mirror_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Live-action 85mm f/2.8 clinical close-up with natural patient breathing and glistening enamel. A clinician's matte-black nitrile gloved hand smoothly sweeps a real round #5 stainless-steel dental mouth mirror on a slender metal handle horizontally across the smile; as the mirror passes, the patient's teeth transition seamlessly into the exact finished result of the second image as the patient relaxes into a confident natural smile.","c":20,"cd":5,"d":5},"live_uv_cure_whitening":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Live-action macro dental video with subtle natural breathing. A cool blue clinical LED photo-activation beam glides steadily across the teeth from left to right; as the light passes, extrinsic stains lift and tooth value brightens smoothly into the exact real finished smile of the second image while preserving authentic enamel micro-texture, natural incisal translucency, and realistic lip movement. Soft electronic clinical beep.","c":20,"cd":5,"d":5},"live_cracked_mirror_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Dramatic vertical dental reveal. Starting on the first image reflected on a sleek glass pane, clean geometric fracture lines ripple across the glass and fall cleanly away in slow-motion shards, revealing the live radiant smile from the second image right behind it. Crisp cinematic glass shimmer.","c":20,"cd":5,"d":5},"live_natural_morph":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Ultra-realistic live-action macro transformation with zero artificial props or gimmicks. The patient gently breathes as their teeth organically align, restore, and brighten in real time into the exact finished clinical result from the second image. Preserve authentic gum anatomy and realistic enamel reflections.","c":20,"cd":5,"d":5},"live_animate_smile_talk":{"m":"single_image","p":"Animate this exact patient portrait smoothly and realistically into live video. The patient blinks naturally, tilts their head slightly, and breaks into a warm, genuine confident smile showing off their exact teeth without altering tooth shape, shade, or facial identity. Natural soft clinic ambiance.","c":20,"cd":5,"d":5},"ortho_arch_timelapse":{"m":"multi_stage_or_first_last","p":"Use the first image as the starting frame and the second image as the ending frame. Hyper-satisfying clinical orthodontic time-lapse of an occlusal dental arch. Keep the palate, camera angle, and ring-flash exposure completely locked and stable while the crowded teeth glide smoothly and biomechanically into perfect parabolic alignment, matching the exact finished arch in the second image with zero jitter. Subtle rhythmic click-and-glide sound.","c":30,"cd":5,"d":8},"braces_journey_4stage":{"m":"multi_stage_or_first_last","p":"Use the first image as the starting frame and the second image as the ending frame. Smooth biomechanical orthodontic progression between consecutive clinic visits. Keep lips, gums, and camera framing steady as brackets, archwires, and teeth shift naturally from the first visit photo to the next visit photo. Crisp clinical lighting, soft rhythmic swoosh.","c":45,"cd":15,"d":4},"braces_system_debond":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Raw 85mm f/2.8 DSLR orthodontic macro video under steady ring-flash lighting—strictly NO sci-fi light waves or magic sparkles. Clinician fingers in matte-black nitrile gloves holding real stainless-steel orthodontic bracket-removing pliers (slender curved beaks) gently grip each metal bracket base along the arch from left to right and cleanly pop the brackets and silver archwire off the enamel. A quick smooth air-water rinse clears residual composite, revealing the exact spotless, brace-free aligned smile of the second image as the patient smiles naturally. Crisp authentic metallic debond clicks and quiet clinic ambiance.","c":20,"cd":5,"d":5},"aligner_snap_transform":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Raw 85mm f/2.8 DSLR orthodontic macro video with subtle natural patient breathing. Gloved fingertips gently seat a realistic crystal-clear 0.75mm thermoformed polyurethane clear aligner tray (featuring a subtle scalloped gingival trim line and authentic wet plastic specular highlights) snugly over the real crowded teeth in the first image. Beneath the transparent aligner, the teeth smoothly and biomechanically glide into balanced alignment with constant tooth count, then the gloved fingertips lift the clear tray cleanly off the arch to reveal the exact straight, glossy real smile of the second image. Subtle tactile plastic seating snap and soft chime.","c":20,"cd":5,"d":6},"implant_vision_assembly":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Continuous, fluid live-action 85mm f/2.8 DSLR clinical dental macro video preserving the exact patient anatomy, skin texture, and natural breathing under crisp calibrated ring-flash lighting. Starting cleanly on the edentulous space shown in the first image, matte-black nitrile-gloved fingers enter smoothly holding a custom-shaded porcelain implant crown on a slender micro-applicator stick. With calm clinical precision, the gloved hand seats the porcelain crown cleanly flush with the natural pink gingival emergence contour and withdraws smoothly out of frame, leaving the exact lifelike finished smile, natural incisal translucency, and wet enamel reflections of the second image. Quiet clinic ambiance and soft ceramic seating click.","c":30,"cd":5,"d":7,"st":[{"id":"healing_abutment","fr":"Pilier de cicatrisation / Profil d'émergence","nb":"Place a realistic small cylindrical titanium dental implant abutment emerging cleanly through the pink gingiva in the edentulous space of the reference image, preserving healthy scalloped gum contour and 100% identical adjacent teeth, lips, and lighting. Zero text."}],"an":1},"dsd_blueprint_to_reality":{"m":"first_last_frame","p":"Use the first image as the exact real BEFORE photo and the second image as the exact real AFTER photo. Luxury dark-studio prosthodontic showcase. Starting strictly on the real before teeth in the first image, crisp thin white Digital Smile Design (DSD) clinical reference lines—facial midline, horizontal interpupillary plane, scalloped gingival zenith guide, and ideal incisal curve following the lower lip line (~78% central incisor width-to-length proportion)—draw themselves cleanly over the arch. The traced anatomical contours smoothly materialize into the exact real finished ceramic restorations, natural embrasures, and wet enamel highlights shown in the second image. Subtle drafting sound and refined chime.","c":30,"cd":5,"d":8},"xray_cbct_to_reality":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. High-tech live-action dental transition. Starting on the live patient in the first image, a brief translucent cyan-blue 3D dental CBCT radiograph overlay pulses softly over the jaw as a vertical diagnostic scan sweeps across; as the radiograph fades back into true color, the teeth are 100% transformed into the exact restored smile from the second image. Medical diagnostic hum and chime.","c":20,"cd":5,"d":6},"polaroid_develop_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Stylish dental clinic desk shot. A matte-black instant camera ejects a glossy Polaroid print displaying the first image smile; as it settles under warm studio light, the photo develops smoothly in real time into the exact bright restored smile from the second image. Authentic mechanical shutter click and motor whirr.","c":20,"cd":5,"d":6},"magazine_flip_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Editorial tabletop shot of a luxury monochrome dental magazine lying open to a full-page glossy print of the first image. A hand in a white nitrile glove smoothly turns the page right-to-left, revealing the full-page restored smile from the second image in razor-sharp detail. Crisp natural page-turn sound.","c":20,"cd":5,"d":6},"macbook_peel_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Clean minimalist desk shot of a dark aluminum laptop displaying the first image smile full-screen. A hand gently peels a matte protective film smoothly off the screen from left to right, revealing the razor-sharp restored smile from the second image underneath. Crisp satisfying film-peel audio.","c":20,"cd":5,"d":5},"laminator_smile_upgrade":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Overhead minimalist studio shot on a white surface. A gloved hand feeds a printed photo of the first image smoothly into a sleek sage-green desktop laminator; it glides steadily out the exit slot transformed into the gleaming restored smile from the second image. Soft electric roller hum.","c":20,"cd":5,"d":6},"calendar_page_reveal":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Minimalist wall-mounted studio calendar showing the first image smile. A gloved hand cleanly lifts and flips the perforated page upward, revealing the exact bright restored smile from the second image underneath. Crisp paper tear-and-flip audio.","c":20,"cd":5,"d":5},"tv_remote_transformation":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Moody luxury clinic lounge shot. A hand in the foreground points a minimalist black TV remote at a wall-mounted flatscreen displaying the first image teeth and clicks a button; a crisp glowing horizontal scan bar sweeps across the TV screen, upgrading the smile cleanly into the exact second image. Crisp remote click and sleek synth sweep.","c":20,"cd":5,"d":6},"clinic_assembly_reveal":{"m":"single_image","p":"Cinematic architectural time-lapse inside a sunlit luxury dental clinic room. Starting from clean minimalist walls, sleek matte cabinetry, a modern ergonomic dental chair, overhead surgical lighting, and warm wood accents assemble smoothly piece-by-piece into the finished clinic space shown in the reference image. Crisp architectural whooshes and clean modern ambiance.","c":30,"cd":5,"d":7},"clinic_transformation_glow":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Smooth architectural renovation time-lapse. Warm recessed LED ceiling strips ignite and sweep forward as modern dental chairs, sleek glass partitions, and clinical equipment materialize smoothly from the empty room in the first image into the finished luxury clinic in the second image. Subtle cinematic swell.","c":30,"cd":5,"d":7},"inside_mouth_macro_pov":{"m":"single_image","p":"Creative viral dental Reel filmed from a crisp ultra-wide POV looking outward from inside a clean mouth framed by natural wet teeth. The smiling dentist from the reference image leans into view under clean clinical overhead lighting, gently inspects the arch with a real #5 stainless-steel dental mouth mirror on a slender metal handle, and gives a reassuring nod. Authentic bright clinic soundscape.","c":20,"cd":5,"d":6},"logo_embroidery_scrubs":{"m":"single_image","p":"Macro textile time-lapse on premium tailored dental scrubs. Fine metallic and colored threads rapidly stitch themselves directly onto the chest pocket fabric in real time, forming the exact clinic logo from the reference image in raised 3D embroidery. Camera pulls back smoothly to reveal the crisp branded dental uniform. Satisfying rhythmic sewing thread sound.","c":20,"cd":5,"d":5},"skyline_drone_logo_show":{"m":"single_image","p":"Cinematic night aerial shot over {{city_skyline|Algiers bay and skyline}} with glittering city lights below. Hundreds of luminous golden and cyan synchronized light drones rise smoothly into the night sky and lock together in crisp formation to display the exact clinic logo from the reference image glowing brilliantly over the city. Subtle orchestral swell and airy night ambiance.","c":30,"cd":5,"d":7},"street_to_clinic_hyperlapse":{"m":"first_last_frame","p":"Use the first image as the starting frame and the second image as the ending frame. Dynamic smooth FPV hyperlapse transition starting on the person standing on a sunlit city street in the first image, rushing seamlessly through a sleek motion-blur speed ramp straight into the bright modern dental clinic chair in the second image where the patient smiles warmly with a thumbs-up. Punchy cinematic speed-ramp whoosh.","c":20,"cd":5,"d":6}};
var TPL2_REALISM = "Raw 85mm f/2.8 DSLR clinical dental macro cinematography with calibrated ring-flash lighting and authentic shallow macro depth-of-field (razor-sharp focal plane on anterior labial enamel, natural optical bokeh on posterior molars and foreground gloved fingers). ULTRA-REALISTIC PHYSICS: enforce continuous live-action motion with subtle patient breathing, natural lip micro-movement, and glistening wet saliva highlights; strictly preserve exact patient identity, constant tooth count, and the dentist's real BEFORE and AFTER clinical photography. Zero hard cuts, zero frozen static swaps.";
var TPL2_QUICKFIX = [{"id":"complete_smile_faster","fr":"Compléter le sourire plus vite","c":15,"i":"Complete 100% of the teeth transformation earlier in the clip so every gap is closed and every tooth exactly matches the final restored smile by the halfway mark, then hold clearly on the finished live smile."},{"id":"more_natural_realism","fr":"Rendu plus naturel (anti-IA)","c":15,"i":"Make the skin texture, lips, and tooth enamel look completely photorealistic like raw 85mm DSLR clinic footage. Reduce exaggerated camera motion, remove any glossy plastic sheen, and keep facial micro-expressions subtle and natural."},{"id":"change_scan_cyan","fr":"Scan bleu cyan médical","c":15,"i":"Change the 3D wireframe and laser scan beam color to a sleek minimalist medical cyan-blue while keeping the exact same patient movement and teeth transformation."},{"id":"change_scan_gold","fr":"Scan doré luxe","c":15,"i":"Change the 3D wireframe and laser scan beam color to warm luxury metallic gold while keeping the exact same patient movement and teeth transformation."}];
/* ---------- AI Studio v2 (paquet du propriétaire v4.7.1) ----------
   Omni n'accepte qu'une image de départ et une image de fin par appel (règle des 2 images) :
   un cas avec des étapes devient une suite de plans (avant → étape → après), assemblés ensuite dans l'app.
   Étape intermédiaire absente et modèle « an » : elle est créée à partir de la vraie photo AVANT (Gemini image).
   « Cabinet qui se construit » : la pièce vide est créée à partir de la vraie photo du cabinet. */
/* Consignes cliniques courtes (5 déc. 2026, retour du propriétaire : les longues consignes « caméra 85 mm, salive… » rendaient les vidéos
   moins réalistes que l'app Gemini). Règle : caméra fixe, même bouche, seul le geste clinique change, fin exacte sur la photo APRÈS. */
var CLEAN_BASE = "Use the first image as the starting frame and the second image as the final frame. Fixed camera, no zoom, no cut: the same patient, the same cheek retractors, lips, gums and lighting from start to end. ";
var CLEAN_END = " Every tooth keeps its own shape, size and number unless the treatment changes it. Hold 1 second on the first image and 2 seconds on the final image. No text, no logo.";
var ORTHO_CLEAN = CLEAN_BASE + "Slow, smooth orthodontic time-lapse in one continuous shot. From 0 to 1.5 seconds the image stays exactly on the first image. From 1.5 to 8 seconds the crowded and rotated teeth glide very slowly and evenly, a little at a time, along natural paths, each tooth moving at the same gentle pace, until they reach exactly the alignment of the final image. From 8 to 10 seconds the image stays exactly on the final image. Only the tooth positions change: same mouth opening, same lips, gums, cheek retractors, brackets and archwire as in the images, same light, no hands, no instruments, no flicker." + " Every tooth keeps its own shape, size, color and number. No text, no logo.";
var TPL2_CLEAN = {
  odf_encombrement_timelapse: ORTHO_CLEAN, work_ortho_active_shift: ORTHO_CLEAN, ortho_arch_timelapse: ORTHO_CLEAN,
  braces_journey_4stage: CLEAN_BASE + "Realistic orthodontic progression between two visits: the teeth move slowly and progressively into the positions of the final image, brackets and archwire stay attached to the teeth as they appear in each image. No hands, no instruments." + CLEAN_END,
  aligner_snap_transform: CLEAN_BASE + "Gloved fingers place a thin clear aligner over the teeth; beneath it the teeth move slowly and progressively into alignment; the aligner is then removed to reveal exactly the final image." + CLEAN_END,
  braces_system_debond: CLEAN_BASE + "Debonding appointment: the dentist removes the brackets one by one with debonding pliers, the archwire is taken out, and the teeth are polished, ending exactly on the final image without brackets." + CLEAN_END,
  work_whitening_gel_uv: CLEAN_BASE + "In-office whitening: a blue gingival barrier is applied along the gum line, whitening gel is spread on the teeth, a whitening lamp lights them, then the gel is suctioned away and the teeth appear exactly as in the final image. Tooth shape does not change, only the shade." + CLEAN_END,
  live_uv_cure_whitening: CLEAN_BASE + "A whitening lamp shines blue light on the teeth, then switches off and the teeth appear exactly as in the final image. Tooth shape does not change, only the shade." + CLEAN_END,
  work_composite_sculpt_cure: CLEAN_BASE + "Composite restoration: the decayed areas are cleaned with a dental handpiece, tooth-colored composite is placed and shaped with a hand instrument, a curing light is applied, and the teeth appear exactly as in the final image." + CLEAN_END,
  work_ultrasonic_scaling: CLEAN_BASE + "Scaling: an ultrasonic scaler tip with a fine water spray removes the tartar along the gum line tooth by tooth, a suction tip clears the water, and the teeth appear exactly as in the final image." + CLEAN_END,
  work_prophy_polish_shine: CLEAN_BASE + "Professional cleaning: a rotating prophylaxis cup with polishing paste and an air-polishing spray clean the stains tooth by tooth, then rinsing, ending exactly on the final image." + CLEAN_END,
  work_veneer_snap_on: CLEAN_BASE + "Veneer placement: thin ceramic veneers are placed one by one on the front teeth and light-cured, ending exactly on the final image." + CLEAN_END,
  work_turbine_prep_crown: CLEAN_BASE + "Crown treatment: the teeth are prepared with a high-speed dental handpiece and water spray, then the final crowns are seated, ending exactly on the final image." + CLEAN_END,
  implant_vision_assembly: CLEAN_BASE + "Implant crown: in the gap, a crown is seated onto the implant abutment with a gloved hand and adjusted, ending exactly on the final image. Neighboring teeth do not move." + CLEAN_END,
  work_laser_gum_contour: CLEAN_BASE + "Laser gingivectomy: a dental diode laser tip with a small red aiming light gently reshapes the gum line around the front teeth, ending exactly on the final image." + CLEAN_END
};
var STAGE_IMG_MODEL = (env) => env.STAGE_IMG_MODEL || env.IMG_MODEL || "gemini-3.1-flash-image";
var SLOW_10S = { odf_encombrement_timelapse: 1, work_ortho_active_shift: 1, ortho_arch_timelapse: 1, aligner_snap_transform: 1 };
var LOCAL_MODES = { local_ffmpeg_1080p_dissolve: 1, local_canvas_ffmpeg_5act: 1 };
var ORBIT = "smooth stabilized handheld clinical macro camera gently arcing, leveling, and adjusting exposure from the starting angle and lighting of the first image into the exact framing and lighting of the second image (zero hard cuts, zero jump-cuts)";
/* photos prises sous des angles différents : la caméra fait le lien au lieu d'être fixe (adaptPromptForCameraAlignment) */
function adaptForAlignment(p, on) {
  if (!on) return p;
  const r = p.replace(/Fixed camera, no zoom, no cut/g, "Smooth stabilized camera that gently adjusts from the angle and lighting of the first image to those of the final image, no cut").replace(/fixed locked macro camera[^.,;]*/gi, ORBIT).replace(/fixed locked camera/gi, ORBIT).replace(/locked-camera/gi, ORBIT).replace(/locked-tripod/gi, ORBIT);
  return r !== p ? r : "Perform a " + ORBIT + ". " + p;
}
async function stageImage(env, prompt, src) { return gemImageModel(env, STAGE_IMG_MODEL(env), prompt + " Preserve the exact camera angle, framing, lighting, lips and face of the photo. Photorealistic clinical photograph, no text, no watermark.", [src]); }
async function gemImageModel(env, model, prompt, dataUrls, aspect) {
  const parts = [{ text: prompt }];
  for (const u of dataUrls) { const b = b64of(u); if (!b) throw new Error("image invalide"); parts.push({ inline_data: b }); }
  const r = await gem(env, "v1beta/models/" + model + ":generateContent", { method: "POST", signal: AbortSignal.timeout(9e4), body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["IMAGE"], ...(aspect ? { imageConfig: { aspectRatio: aspect } } : {}) } }) });
  const j = await r.json().catch(() => ({}));
  const ps = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [];
  const img = ps.map((p) => p.inline_data || p.inlineData).find((x) => x && x.data);
  if (!r.ok || !img) throw new Error("gemini image " + r.status + " " + JSON.stringify(j.error || j.promptFeedback || j).slice(0, 240));
  return "data:" + (img.mime_type || img.mimeType || "image/png") + ";base64," + img.data;
}
/* photos horizontales : on les prolonge en 9:16 (lèvres, peau, écarteurs) sans toucher aux dents, l'APRÈS calé sur l'AVANT,
   sinon l'IA recadre au centre et ne montre que 4 incisives (retour du propriétaire, 5 déc.) */
var OUT1 = "Extend this intraoral dental photograph into a vertical 9:16 portrait image. Keep the original photo exactly unchanged in the center (same teeth, gums, cheek retractors, lips and lighting) and naturally continue the lips, cheek retractors and surrounding skin above and below it. Photorealistic clinical photo, no text, no border.";
var OUT2 = "Image 1 is an intraoral dental photograph. Image 2 is the same patient already extended into a vertical 9:16 frame. Produce image 1 extended into exactly the same vertical 9:16 framing as image 2: identical lips, cheek retractors, skin and position as image 2, with the teeth and gums of image 1 kept exactly unchanged. Photorealistic, no text, no border.";
async function outpaintPair(env, frames) {
  const first = await gemImageModel(env, STAGE_IMG_MODEL(env), OUT1, [frames[0]], "9:16"), out = [first];
  for (let i = 1; i < frames.length; i++) out.push(await gemImageModel(env, STAGE_IMG_MODEL(env), OUT2, [frames[i], first], "9:16"));
  return out;
}
/* les deux photos sont-elles prises du même angle ? sinon la caméra de l'IA fait le lien (automatique, invisible pour le dentiste) */
var ANGLE_PROMPT = "Image 1 is a BEFORE dental photo and image 2 is an AFTER dental photo of the same patient. Were they taken from the same camera angle, distance, framing and orientation, close enough that a fixed camera could start on image 1 and end on image 2 without moving? Return STRICT JSON: {\"same\": true} or {\"same\": false}.";
async function sameAngle(env, a, z) { try { const o = await gemVisionJson(env, ANGLE_PROMPT, [a, z]); return o && o.same === false ? false : true; } catch (e) { return null; } }
async function vidStart2(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), tpl = String(b.tpl || ""), T = TPL2[tpl];
  if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
  if (!T || LOCAL_MODES[T.m]) return json({ error: "Mod\xE8le inconnu" }, 400);
  if (!env.GEM) return json({ error: "Vid\xE9os IA indisponibles pour le moment." }, 503);
  const photos = (Array.isArray(b.photos) ? b.photos : []).map(String), stages = (Array.isArray(b.stages) ? b.stages : []).map(String).slice(0, 4);
  if (!photos.length || !photos.concat(stages).every(okImg)) return json({ error: "Photo invalide ou trop lourde" }, 400);
  const tier = await vcTier(env, d);
  let q = String(b.q || "hd"); if (!["draft", "hd", "fhd"].includes(q)) q = "hd";
  if (q === "fhd" && !tier.fhd) return json({ error: "La Full HD fait partie des packs Cabinet Pro et Clinique VIP.", code: "tier" }, 402);
  const need = T.m === "flagship_4photo_3segment_dsd" ? 4 : T.m === "single_image" || T.m === "reverse_empty_room_to_real_clinic" ? 1 : 2;
  if (photos.length < need) return json({ error: need === 4 ? "Ajoutez les 4 photos du cas" : need === 2 ? "Ajoutez la photo avant et la photo apr\xE8s" : "Ajoutez la photo" }, 400);
  const cost = q === "draft" ? T.cd || VC_COST.draft : q === "fhd" ? T.cf || (T.c || VC_COST.hd) + 15 : T.c || VC_COST.hd;
  const res = q === "draft" ? "360p" : q === "fhd" ? "1080p" : "720p";
  const n = await vidCredits(env, d);
  if (n < cost) return json({ error: "Plus assez de cr\xE9dits : rechargez.", code: "no_credits", credits: n, need: cost }, 402);
  await env.LICENCES.put("vc:" + d, String(n - cost));
  const refund = async (msg, detail, status) => { const left = await vcAdd(env, d, cost); await vcLog(env, d, cost, "render_refund"); await vidLogErr(env, "start2", d, tpl, status || 0, detail || { error: msg }); return json({ error: msg + " Vos cr\xE9dits sont rendus.", credits: left }, 502); };
  let mis = !!b.mismatched;
  if (!mis && photos.length >= 2 && T.m !== "flagship_4photo_3segment_dsd" && T.m !== "single_image" && T.m !== "reverse_empty_room_to_real_clinic") mis = await sameAngle(env, photos[0], photos[photos.length - 1]) === false;
  const P = (p) => adaptForAlignment(p, mis), segs = [], TP = (env.CLEAN_PROMPTS === "1" && TPL2_CLEAN[tpl] || T.p) + " " + TPL2_REALISM;
  try {
    if (T.m === "flagship_4photo_3segment_dsd") {
      const [fb, fa, mb, ma] = photos, s = T.seg || {}, k = Object.keys(s);
      segs.push({ p: s[k[0]], a: fb, z: mb, dur: 6 }, { p: P(s[k[1]]), a: mb, z: ma, dur: 8 }, { p: s[k[2]], a: fb, z: fa, dur: 6 });
    } else if (T.m === "reverse_empty_room_to_real_clinic") {
      const empty = await stageImage(env, T.er, photos[0]);
      segs.push({ p: T.p + (b.walkin && T.wk ? T.wk : ""), a: empty, z: photos[0], dur: Math.min(10, T.d || 8) });
    } else if (T.m === "single_image") {
      segs.push({ p: TP, a: photos[0], dur: Math.min(10, T.d || 5) });
    } else {
      let frames = T.m === "multi_stage_or_first_last" ? photos.slice(0, 6) : [photos[0], ...stages, photos[photos.length - 1]];
      if (env.STAGE_AUTO === "1" && T.m === "first_last_frame" && !stages.length && T.an && T.st && T.st.length && q !== "draft") frames = [photos[0], await stageImage(env, T.st[0].nb, photos[0]), photos[photos.length - 1]];
      const per = frames.length === 2 ? (SLOW_10S[tpl] ? 10 : Math.min(10, Math.max(3, Math.round(T.d || 8)))) : frames.length > 2 ? Math.max(4, Math.min(8, Math.round((T.d || 8) / (frames.length - 1)) + 1)) : Math.min(10, Math.max(3, T.d || 8));
      for (let i = 0; i < frames.length - 1; i++) segs.push({ p: P(TP), a: frames[i], z: frames[i + 1], dur: per });
    }
  } catch (e) { return refund("La pr\xE9paration des photos a \xE9chou\xE9.", { error: String(e) }); }
  const make = (s) => ({ model: OMNI_MODEL(env), background: true, store: true, input: [{ type: "image", ...b64of(s.a) }, ...(s.z ? [{ type: "image", ...b64of(s.z) }] : []), { type: "text", text: s.p }], response_format: { type: "video", delivery: "uri", aspect_ratio: "9:16", duration: s.dur + "s", resolution: res } });
  const out = [], bodies = [];
  for (const s of segs) {
    let r, j; const body = JSON.stringify(make(s)); bodies.push(body);
    try { r = await gem(env, "v1beta/interactions", { method: "POST", body, signal: AbortSignal.timeout(6e4) }); j = await r.json().catch(() => ({})); } catch (e) { r = { ok: false, status: 0 }; j = { error: String(e) }; }
    if (!r.ok || !j.id || ["failed", "cancelled", "budget_exceeded"].includes(String(j.status || ""))) return refund("Le service vid\xE9o n’a pas accept\xE9 la demande.", j, r.status);
    out.push({ iid: j.id, st: "run", dur: s.dur });
  }
  await vcLog(env, d, -cost, "video_render", out[0].iid);
  const id = vidId(out[0].iid), job = { v: 2, d, p: tpl, c: cost, q, t: Date.now(), st: "run", iid: out.length === 1 ? out[0].iid : null, segs: out };
  await env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 30 });
  /* demande gardée 1 jour : si Google échoue sans raison, le serveur relance une fois, sans frais */
  for (let i = 0; i < bodies.length; i++) await env.LICENCES.put("vidr:" + id + ":" + i, bodies[i], { expirationTtl: 60 * 60 * 24 });
  await env.LICENCES.put("vidl:" + d + ":" + id, String(job.t), { expirationTtl: 60 * 60 * 24 * 30, metadata: { p: tpl, t: job.t, q, n: out.length } });
  return json({ id, credits: n - cost, segments: out.length });
}
__name(vidStart2, "vidStart2");
/* suivi d'une vidéo à plusieurs plans : terminée quand tous les plans sont prêts ; un plan raté = tout est remboursé */
async function vidStatus2(env, json, id, d, job) {
  const save = () => env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 30 });
  const fail = async (e, detail) => { job.st = "fail"; job.e = e; await save(); const left = await vcAdd(env, d, job.c); await vcLog(env, d, job.c, "render_refund", job.segs[0].iid); await vidLogErr(env, "status2", d, job.p, 0, detail || { error: e }); return json({ status: "fail", error: e + " Vos cr\xE9dits sont rendus.", credits: left }); };
  for (let i = 0; i < job.segs.length; i++) {
    const s = job.segs[i]; if (s.st === "done") continue;
    let it = {};
    try { const r = await gem(env, "v1beta/interactions/" + encodeURIComponent(s.iid), { method: "GET", signal: AbortSignal.timeout(6e4) }); it = await r.json().catch(() => ({})); } catch (e) {}
    const S = String(it.status || "");
    if (S === "completed") {
      const v = omniVideo(it);
      if (!v || !v.data && !v.uri) return fail("L’IA n’a pas pu cr\xE9er cette vid\xE9o (photo refus\xE9e par le filtre de s\xE9curit\xE9 ?).", it);
      let bytes;
      try {
        if (v.data) { const x = atob(v.data); bytes = new Uint8Array(x.length); for (let k = 0; k < x.length; k++) bytes[k] = x.charCodeAt(k); }
        else { const u = new URL(v.uri), r = u.hostname.endsWith("googleapis.com") ? await gem(env, u.pathname.slice(1) + u.search, { method: "GET" }) : await fetch(v.uri); if (!r.ok) throw new Error("download " + r.status); bytes = new Uint8Array(await r.arrayBuffer()); }
      } catch (e) { return fail("La vid\xE9o n’a pas pu \xEAtre r\xE9cup\xE9r\xE9e.", { error: String(e) }); }
      await env.LICENCES.put("vidb:" + id + ":" + i, bytes, { expirationTtl: 60 * 60 * 24 * 30 });
      s.st = "done"; s.mime = v.mime_type || "video/mp4"; await save();
    } else if (["failed", "incomplete"].includes(S) && !s.rt) {
      /* échec passager côté Google : une seule relance automatique, sans frais */
      s.rt = 1; let ok = false;
      try { const body = await env.LICENCES.get("vidr:" + id + ":" + i); if (body) { const r = await gem(env, "v1beta/interactions", { method: "POST", body, signal: AbortSignal.timeout(6e4) }), j = await r.json().catch(() => ({})); if (r.ok && j.id) { await vidLogErr(env, "retry2", d, job.p, 0, { error: { status: S, old: s.iid, new: j.id } }); s.iid = j.id; ok = true; } } } catch (e) {}
      if (!ok) return fail("La g\xE9n\xE9ration a \xE9chou\xE9.", it);
      await save();
    } else if (["failed", "cancelled", "budget_exceeded", "incomplete"].includes(S)) return fail("La g\xE9n\xE9ration a \xE9chou\xE9.", it);
  }
  if (job.segs.every((s) => s.st === "done")) { job.st = "done"; job.mime = job.segs[0].mime; await save(); return json({ status: "done", segments: job.segs.length, durs: job.segs.map((s) => s.dur) }); }
  if (Date.now() - job.t > 30 * 60 * 1e3) return fail("La g\xE9n\xE9ration a pris trop de temps.");
  return json({ status: "run", ready: job.segs.filter((s) => s.st === "done").length, segments: job.segs.length });
}
__name(vidStatus2, "vidStatus2");
/* Lecture par l'IA (gemini-3.6-flash, gratuit pour le dentiste, plafonné par jour) */
var FACE_LM_PROMPT = "You are a clinical Digital Smile Design (DSD) facial photogrammetry system.\nDetect exact anatomical landmarks on this patient's full-face portrait using integer coordinates normalized from 0 to 1000 (top-left [0,0], bottom-right [1000,1000]).\nReturn STRICT JSON:\n{\"hairlineY\":160,\"eyebrowGlabellaY\":340,\"subnasaleNoseY\":500,\"mentonChinY\":670,\"leftPupil\":{\"x\":415,\"y\":370},\"rightPupil\":{\"x\":585,\"y\":370},\"facialMidlineX\":500,\"smileIncisalY\":555,\"mouthLeftX\":395,\"mouthRightX\":605,\"eyePrivacyBox\":{\"yMin\":330,\"xMin\":320,\"yMax\":410,\"xMax\":680}}\nMeasure the exact visible positions on THIS specific patient's face, never guess generic defaults.\nAlso return \"eyesVisible\": true when at least one human eye is visible. If no human eye is visible at all (for example an intraoral or lips-only close-up), return only {\"eyesVisible\":false}.";
var TEETH_LM_PROMPT = "You are a clinical Digital Smile Design (DSD) dental proportion analyzer.\nDetect the exact normalized (0..1000) boundaries of the 6 upper anterior teeth (FDI 13, 12, 11, 21, 22, 23 from left to right on the photograph), the exact dental midline between 11 and 21, the central incisal plane Y, and the central gingival zenith Y.\nReturn STRICT JSON:\n{\"dentalMidlineX\":500,\"incisalPlaneY\":520,\"cervicalZenithY\":360,\"teeth\":[{\"fdi\":\"13\",\"xLeft\":220,\"xRight\":295,\"yTop\":365,\"yBottom\":515},{\"fdi\":\"12\",\"xLeft\":295,\"xRight\":385,\"yTop\":375,\"yBottom\":510},{\"fdi\":\"11\",\"xLeft\":385,\"xRight\":500,\"yTop\":360,\"yBottom\":520},{\"fdi\":\"21\",\"xLeft\":500,\"xRight\":615,\"yTop\":360,\"yBottom\":520},{\"fdi\":\"22\",\"xLeft\":615,\"xRight\":705,\"yTop\":375,\"yBottom\":510},{\"fdi\":\"23\",\"xLeft\":705,\"xRight\":780,\"yTop\":365,\"yBottom\":515}]}\nLock strictly to the exact teeth visible in THIS photograph.";
var OCR_PROMPT = "Tu es un assistant m\xE9dical pour un cabinet dentaire en Alg\xE9rie (DentaGest DZ).\nExtrais proprement les informations patient visibles sur cette photo (fiche papier manuscrite ou imprim\xE9e en fran\xE7ais/arabe, page de cahier, ou photo d'\xE9cran d'un ancien logiciel dentaire).\nRetourne STRICTEMENT un JSON valide au format :\n{\"patients\":[{\"fullName\":\"Nom et Pr\xE9nom\",\"phone\":\"Num\xE9ro de t\xE9l\xE9phone alg\xE9rien si visible sinon cha\xEEne vide\",\"birthDate\":\"Date de naissance ou \xE2ge si visible sinon cha\xEEne vide\",\"allergies\":\"Allergies ou ant\xE9c\xE9dents m\xE9dicaux si visibles sinon cha\xEEne vide\",\"notes\":\"Dernier soin ou remarque clinique si visible sinon cha\xEEne vide\",\"remainingBalanceDzd\":0}]}\nN'invente jamais de num\xE9ro de t\xE9l\xE9phone ou de montant illisible.";
async function gemVisionJson(env, prompt, dataUrl) {
  const imgs = Array.isArray(dataUrl) ? dataUrl : [dataUrl];
  const r = await gem(env, "v1beta/models/" + REC_MODEL(env) + ":generateContent", { method: "POST", signal: AbortSignal.timeout(45e3), body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, ...imgs.map((u) => ({ inline_data: b64of(u) }))] }], generationConfig: { responseMimeType: "application/json" } }) });
  const j = await r.json().catch(() => ({})), txt = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || []).map((p) => p.text || "").join("");
  if (!r.ok) throw new Error("gemini " + r.status + " " + JSON.stringify(j.error || j).slice(0, 200));
  return JSON.parse(txt.replace(/^```(json)?|```$/g, "").trim());
}
async function dayCap(env, key, cap) { const k = key + ":" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), used = Number(await env.LICENCES.get(k) || 0); if (used >= cap) return false; await env.LICENCES.put(k, String(used + 1), { expirationTtl: 60 * 60 * 48 }); return true; }
async function vidLandmarks(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), img = String(b.image || ""), kind = b.kind === "teeth" ? "teeth" : "face";
  if (!DEV2.test(d) || !okImg(img)) return json({ error: "Demande invalide" }, 400);
  if (!await dayCap(env, "vlm:" + d, 60)) return json({ error: "Limite du jour atteinte" }, 429);
  try { return json({ kind, lm: await gemVisionJson(env, kind === "teeth" ? TEETH_LM_PROMPT : FACE_LM_PROMPT, img) }); }
  catch (e) { await vidLogErr(env, "landmarks", d, kind, 0, { error: String(e) }); return json({ error: "Analyse impossible pour le moment" }, 502); }
}
__name(vidLandmarks, "vidLandmarks");
async function ocrPatients(req, env, json) {
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), img = String(b.image || "");
  if (!DEV2.test(d) || !okImg(img)) return json({ error: "Photo invalide ou trop lourde" }, 400);
  if (!await dayCap(env, "ocr:" + d, 40)) return json({ error: "Limite du jour atteinte (40 photos). R\xE9essayez demain." }, 429);
  try { const o = await gemVisionJson(env, OCR_PROMPT, img); return json({ patients: Array.isArray(o.patients) ? o.patients.slice(0, 60) : [] }); }
  catch (e) { await vidLogErr(env, "ocr", d, "", 0, { error: String(e) }); return json({ error: "Lecture impossible pour le moment. R\xE9essayez avec une photo plus nette." }, 502); }
}
__name(ocrPatients, "ocrPatients");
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
      if (path === "/vid/v2/start" && req.method === "POST") return vidStart2(req, env, json);
      if (path === "/vid/landmarks" && req.method === "POST") return vidLandmarks(req, env, json);
      if (path === "/vid/ocr" && req.method === "POST") return ocrPatients(req, env, json);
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