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
async function addVidPack(env, device, n) {
  const cur = Math.max(0, Number(await env.LICENCES.get("vid:" + device) || 0));
  await env.LICENCES.put("vid:" + device, String(cur + n));
  return cur + n;
}
__name(addVidPack, "addVidPack");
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
    const extra = await addVidPack(env, dev, P.vidPack);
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
/* Dépôts à prévoir sur fal.ai (Sourire IA + vidéos IA) et Gemini (DentaGest IA), en $.
   Coûts unitaires modifiables sans redéployer : FAL_SR_USD, FAL_VID_USD, GEM_ACTION_USD (sinon coût réel mesuré), AI_QUOTA_MONTH, SR_QUOTA_MONTH. */
async function depositCalc(env, month, ai, sales) {
  const rate = Number(env.USD_DZD || 270), today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const listAll = async (prefix) => { const out = []; let cursor; do { const r = await env.LICENCES.list({ prefix, cursor }); out.push(...r.keys); cursor = r.list_complete ? null : r.cursor; } while (cursor && out.length < 2000); return out; };
  const premiums = (await listAll("endp:")).filter((k) => String(k.metadata && k.metadata.e || "") >= today).length;
  const sumVals = async (prefix) => { let t = 0; for (const k of (await listAll(prefix)).slice(0, 400)) t += Math.max(0, Number(await env.LICENCES.get(k.name) || 0)); return t; };
  const vidLeft = await sumVals("vid:DG-"), srLeft = await sumVals("qx:DG-"), iaLeft = await sumVals("iax:DG-");
  const srU = Number(env.FAL_SR_USD || 0.075), vidU = Number(env.FAL_VID_USD || 0.49);
  const gemU = Number(env.GEM_ACTION_USD) || (ai && ai.perActionDA ? ai.perActionDA / rate : 7 / rate);
  const aiQ = Number(env.AI_QUOTA_MONTH || 500), srQ = Number(env.SR_QUOTA_MONTH || 30);
  const used = premiums ? Math.min(1, (ai && ai.actions || 0) / (premiums * aiQ)) : 0;
  const newPrem = sales.filter((x) => x.at.startsWith(month) && /^p(m|3|y)$/.test(x.p || "")).length;
  return { rate, premiums, newPrem, used: Math.round(used * 100), vidLeft, srLeft, iaLeft, unit: { sr: srU, vid: vidU, gem: Math.round(gemU * 10000) / 10000 }, quota: { ai: aiQ, sr: srQ },
    links: { fal: "https://fal.ai/dashboard/billing", gemini: "https://aistudio.google.com/usage", geminiBilling: "https://console.cloud.google.com/billing" } };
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
<button data-p="vid5"><i>VID\xC9OS IA</i><span>Pack 5 vid\xE9os</span><b>2 500 DA</b></button>
<button data-p="vid15"><i>VID\xC9OS IA</i><span>Pack 15 vid\xE9os</span><b>6 500 DA</b></button>
<button data-p="vid40"><i>VID\xC9OS IA</i><span>Pack 40 vid\xE9os</span><b>15 000 DA</b></button>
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
/* par abonn\xE9 Premium et par mois : quota DentaGest IA (Gemini) et Sourire IA (fal) \xD7 taux d'utilisation */
function depPer(u){const d=DEP;return {gem:d.quota.ai*d.unit.gem*u,fal:d.quota.sr*d.unit.sr*u}}
function depCalc(){const d=DEP;if(!d)return;const u=Math.min(100,Math.max(5,+$('#depu').value||30))/100,n=Math.max(0,+$('#depn').value||0),rate=+$('#depr').value||d.rate,pp=depPer(u),P=d.premiums+n;
 const gem=P*pp.gem+d.iaLeft*d.unit.gem,fal=P*pp.fal+d.srLeft*d.unit.sr+d.vidLeft*d.unit.vid,worstG=P*depPer(1).gem+d.iaLeft*d.unit.gem,worstF=P*depPer(1).fal+d.srLeft*d.unit.sr+d.vidLeft*d.unit.vid;
 $('#depsum').textContent=d.premiums+' abonn\xE9(s) Premium actif(s) ('+d.newPrem+' nouveau(x) ce mois) \xB7 utilisation r\xE9elle de DentaGest IA ce mois : '+d.used+' % du quota \xB7 non consomm\xE9 : '+d.vidLeft+' vid\xE9os IA, '+d.srLeft+' aper\xE7us Sourire IA, '+d.iaLeft+' actions IA de packs.';
 const row=(n,a,b,c)=>'<tr><td>'+n+'</td><td class="n"><b>'+a+'</b></td><td class="n">'+b+'</td><td class="n"><small>'+c+'</small></td></tr>';
 $('#deprows').innerHTML=row('','\xC0 d\xE9poser','\u2248 DA','Pire cas (quota complet)')+row('fal.ai (Sourire IA + vid\xE9os IA)',usd(fal),fmt(Math.round(fal*rate)),usd(worstF))+row('Gemini (DentaGest IA)',usd(gem),fmt(Math.round(gem*rate)),usd(worstG))+row('Par nouvel abonn\xE9 Premium','fal '+usd(pp.fal)+' \xB7 Gemini '+usd(pp.gem),fmt(Math.round((pp.fal+pp.gem)*rate)),'fal '+usd(depPer(1).fal)+' \xB7 Gemini '+usd(depPer(1).gem));
 $('#deplinks').innerHTML='<a href="'+d.links.fal+'" target="_blank" rel="noopener">Recharger fal.ai \u2197</a> \xB7 <a href="'+d.links.gemini+'" target="_blank" rel="noopener">Usage Gemini (AI Studio) \u2197</a> \xB7 <a href="'+d.links.geminiBilling+'" target="_blank" rel="noopener">Facturation Google Cloud \u2197</a><br><small>Co\xFBts : vid\xE9o IA $'+d.unit.vid+' \xB7 aper\xE7u Sourire IA $'+d.unit.sr+' \xB7 action DentaGest IA $'+d.unit.gem+' (mesur\xE9 ce mois).</small>'}
['depu','depn','depr'].forEach(i=>document.addEventListener('input',e=>{if(e.target&&e.target.id===i)depCalc()}));
/* apr\xE8s un Premium : rappel du d\xE9p\xF4t \xE0 faire pour cet abonn\xE9 */
function depNote(j){if(!DEP||!j||j.kind!=='licence'||!/^p(m|3|y)$/.test(j.plan||''))return;const m={pm:1,p3:3,py:12}[j.plan],u=Math.min(100,Math.max(5,+$('#depu').value||30))/100,pp=depPer(u),rate=+$('#depr').value||DEP.rate;
 const el=document.createElement('p');el.className='m';el.innerHTML='\uD83D\uDCB5 \xC0 d\xE9poser pour cet abonn\xE9 ('+m+' mois, '+Math.round(u*100)+' % d\u2019utilisation) : <b>fal.ai '+usd(pp.fal*m)+'</b> + <b>Gemini '+usd(pp.gem*m)+'</b> (\u2248 '+fmt(Math.round((pp.fal+pp.gem)*m*rate))+'). <a href="'+DEP.links.fal+'" target="_blank" rel="noopener">fal.ai \u2197</a> \xB7 <a href="'+DEP.links.geminiBilling+'" target="_blank" rel="noopener">Google Cloud \u2197</a>';$('#rinfo').after(el);setTimeout(()=>{DEP.premiums++;depCalc()},0)}
let MSG='';
$('#issue').onclick=async()=>{const e=$('#ierr');e.hidden=true;const btn=$('#issue');btn.disabled=true;btn.textContent='\u2026';
 try{const j=await call('/admin/api/issue',{device:$('#dev').value.trim(),plan:PLAN,note:$('#note').value.trim()});setTimeout(()=>depNote(j),50);
  if(j.kind==='pack'&&j.vid){$('#rtitle').textContent='Pack cr\xE9dit\xE9';$('#rinfo').textContent=j.device+' : '+j.n+' vid\xE9os IA ajout\xE9es (solde : '+j.extra+'). Rien \xE0 envoyer : elles apparaissent dans le Studio.';$('#code').hidden=true;
   MSG='Bonjour, votre pack de '+j.n+' vid\xE9os IA a \xE9t\xE9 ajout\xE9 \xE0 DentaGest DZ (appareil '+j.device+'). Studio \u2192 Vid\xE9os de cas \u2192 Plan IA. Bonne cr\xE9ation !'}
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
  // one-time pack: +20 Sourire IA previews (no licence change). Cost ≈ 405 DA at fal prices.
  pk20: { amount: 700, pack: 20, label: "Pack +20 aper\xE7us Sourire IA" },
  // packs Vidéos IA (Studio) : plans cinématiques image→vidéo via fal (compteur vid:<appareil>, sans expiration). Coût fal : 0,49 $ le plan de 5 s (≈ 132 DA à 270 DA/$).
  vid5: { amount: 2500, vidPack: 5, label: "Pack 5 vid\xE9os IA" },
  vid15: { amount: 6500, vidPack: 15, label: "Pack 15 vid\xE9os IA" },
  vid40: { amount: 15e3, vidPack: 40, label: "Pack 40 vid\xE9os IA" }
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

/* ---------- Vidéos IA (Studio) : image → vidéo via fal, crédits par pack ----------
   L'IA anime la photo du dentiste (mouvement de caméra, lumière, instrument) ; elle ne doit jamais modifier les dents :
   le résultat clinique vient toujours des vraies photos. Prompts fixés ici (pas de prompt libre sur le crédit fal). */
var VID_KEEP = " Keep the teeth, gums and lips exactly as in the photo: same shape, same shade, same alignment. Photorealistic, high detail, no text, no logo, no watermark.";
var VID_NEG = "changing teeth shape, changing teeth color, extra teeth, missing teeth, deformed teeth, deformed lips, blur, low quality, text, watermark, cartoon";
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
var VID_MODEL = (env) => env.VID_MODEL || "fal-ai/kling-video/v2.1/pro/image-to-video";

/* Reels IA (inspirés des « AI Reels » de Dentiphoto) : 1) Nano Banana compose la scène à partir de la photo du dentiste,
   2) Kling anime la scène (5 s), avec une image de fin pour les révélations avant → après.
   in : smile (photo du sourire) · ba (avant + après) · face (visage) · dentist (photo du dentiste) · clinic (cabinet) · logo */
var REEL_KEEPS = "Keep the person's face, teeth, gums and lips exactly identical to the photo (same shape, same shade). Photorealistic, vertical 9:16, no extra text except what is asked, no watermark.";
var REEL_SWAP = "Image 1 is a finished scene. Replace only the smile/teeth photo that appears inside the scene with the smile from image 2, keeping the same position, framing, perspective and lighting. Everything else stays pixel-identical.";
var REELS = {
  magazine: { in: "smile", scene: "Turn this smile photo into the full-page cover photo of a glossy luxury dental magazine titled SMILE, lying on a white marble table, soft daylight, product photography.", move: "Slow cinematic push-in toward the glossy magazine, a hand gently lifts and turns the cover page, soft light reflections slide over the paper." },
  polaroid: { in: "smile", scene: "A vintage white instant camera on a light wooden table ejecting a polaroid print; the photo on the polaroid is this smile, studio lighting.", move: "The polaroid print slides out of the camera and the image develops from white to full color, gentle camera dolly-in." },
  rideau: { in: "smile", scene: "A classic theater stage, heavy red velvet curtains slightly open, a large framed print of this smile standing on stage under a spotlight.", move: "The red velvet curtains slowly open, the spotlight brightens on the framed smile, dust particles float in the light beam." },
  scanner: { in: "face", scene: "Same photo of this person, with a glowing green 3D face-scan wireframe grid projected over the face.", move: "A green laser scanning grid sweeps down the face, then fades away to reveal the bright natural smile; the person smiles slightly and blinks." },
  calendrier: { in: "ba", scene: "A paper wall calendar hanging on a clean white wall; the calendar photo is this smile.", tail: REEL_SWAP, move: "A hand tears off the calendar page with a quick motion, revealing the next page with the new smile." },
  laptop: { in: "ba", scene: "A silver laptop on a minimal desk; the laptop screen displays this smile photo full screen, soft office light.", tail: REEL_SWAP, move: "A hand peels a protective film off the laptop screen, revealing the new smile underneath, the camera slowly pushes in." },
  sticker: { in: "ba", scene: "A large glossy printed sticker of this smile stuck on a clean white surface, studio light.", tail: REEL_SWAP, move: "Fingers peel the sticker away from one corner, revealing the new smile underneath, smooth slow motion." },
  plastifieuse: { in: "smile", scene: "A gloved hand feeding a printed photo of this smile into a modern green office laminator machine on a white desk.", move: "The photo glides into the laminator and comes out glossy, the gloved hand lifts it toward the camera." },
  affiche: { in: "smile", scene: "A huge illuminated city billboard at dusk displaying this smile, modern city street below.", move: "Slow drone shot rising toward the billboard, city traffic and headlights moving below, lights turning on." },
  fresque: { in: "smile", scene: "A giant mural painted on the side of a building showing this smile, sunny street, people on the sidewalk.", move: "The camera tracks along the sunny street toward the giant smile mural while people walk past." },
  musee: { in: "smile", scene: "An elegant museum gallery; this smile is a large framed painting on the wall, a visitor seen from behind looking at it, warm gallery lights.", move: "The visitor steps closer while the camera glides smoothly toward the framed smile, warm light." },
  tele: { in: "ba", scene: "A cozy living room with a retro television; the TV screen shows this smile.", tail: REEL_SWAP, move: "The television flickers with a quick burst of static and switches to the new smile, the camera slowly pushes in." },
  miroir: { in: "smile", scene: "A hand holding a round vintage hand mirror; the mirror reflects this smile, soft bathroom light.", move: "The hand mirror tilts toward the camera, a light glint sweeps across the reflected smile." },
  maillage: { in: "smile", scene: "This same smile photo with thin glowing white 3D wireframe mesh lines drawn over the teeth.", move: "The white 3D wireframe mesh glows and dissolves into the real teeth, a soft light sweep passes across the smile." },
  bullet: { in: "dentist", scene: null, move: "Bullet-time shot: time is frozen, the camera orbits smoothly around the dentist while dental instruments float suspended in the air." },
  heros: { in: "dentist", scene: "The same dentist in a heroic pose in a modern clinic, opening the scrub top to reveal a superhero suit with a large white tooth emblem on the chest, keep the face identical.", move: "Heroic slow motion: the dentist opens the scrub top revealing the tooth emblem, a cape flows behind, dramatic light." },
  trophee: { in: "dentist", scene: "The same dentist on the stage of an elegant awards ceremony, holding a golden tooth-shaped trophy, spotlights, audience in the background, keep the face identical.", move: "Golden confetti falls, the audience applauds, the dentist raises the golden tooth trophy and smiles, slow push-in." },
  rue: { in: "dentist", scene: "The same dentist in scrubs walking on a sunny modern city street toward the camera, a modern dental clinic with glass doors behind, keep the face identical.", move: "The dentist walks confidently toward the camera, then turns and enters the dental clinic through the glass doors." },
  dentgeante: { in: "dentist", scene: "The same dentist in a bright studio cleaning a giant white tooth twice their height with a giant toothbrush, keep the face identical.", move: "The dentist scrubs the giant tooth with the giant toothbrush, foam bubbles fly, sparkles appear on the clean enamel." },
  orbite: { in: "dentist", scene: null, move: "Dental instruments (mirror, probe, handpiece) float and slowly orbit around the dentist in slow motion, soft light, the dentist smiles." },
  vol: { in: "clinic", scene: null, move: "Smooth FPV drone flight through this dental clinic, gliding past the dental chair and equipment, cinematic, steady." },
  drones: { in: "logo", scene: "Create a photo of a night city skyline. In the dark sky above the buildings, this exact logo is drawn with hundreds of small glowing white light dots, like a drone light show.", move: "The glowing drones move into formation and the logo lights up brightly in the night sky, the camera tilts up slowly." },
  broderie: { in: "logo", scene: "Macro shot of a white dental scrub with this exact logo embroidered on the chest in colored thread.", move: "Macro: an embroidery needle stitches the last threads of the logo, the fabric moves slightly, soft light." },
  helico: { in: "logo", scene: "A helicopter flying over a sunny coastal city towing a large banner printed with this exact logo.", move: "The helicopter flies across the sky, the banner with the logo waves in the wind, aerial tracking shot." },
  neon: { in: "logo", scene: "This exact logo as a glowing neon sign on a dark brick wall at night.", move: "The neon sign flickers on, the glow pulses and reflects on the wet ground, slow push-in." },
  anime: { in: "face", scene: null, move: "The person smiles naturally, blinks and turns the head very slightly, natural subtle movement." },
  avap: { in: "ba", scene: null, tail: "raw", move: "A smooth, natural transformation from the first smile to the second smile, same framing, soft light, no camera shake." }
};
async function falEdit(env, prompt, urls) {
  const r = await fetch("https://fal.run/fal-ai/nano-banana/edit", { method: "POST", signal: AbortSignal.timeout(9e4), headers: { Authorization: "Key " + env.FAL_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ prompt, image_urls: urls, num_images: 1, output_format: "jpeg" }) });
  const j = await r.json().catch(() => ({}));
  const u = j && j.images && j.images[0] && j.images[0].url;
  if (!r.ok || !u) throw new Error("edit " + r.status + " " + JSON.stringify(j).slice(0, 200));
  return u;
}
__name(falEdit, "falEdit");
/* Portrait studio (photo) : réservé aux abonnés Premium, 20 par mois inclus (coût fal ≈ 0,039 $ l'image) */
var PORTRAIT_BG = { noir: "seamless matte black", blanc: "seamless pure white", gris: "seamless soft grey" };
async function vidPhoto(req, env, json) {
  if (!env.FAL_KEY) return json({ error: "Indisponible pour le moment." }, 503);
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), img = String(b.image || ""), bg = PORTRAIT_BG[b.bg] ? b.bg : "noir";
  if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 4e6) return json({ error: "Photo invalide ou trop lourde" }, 400);
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), pe = await env.LICENCES.get("endp:" + d);
  if (!pe || pe < today) return json({ error: "Le portrait studio fait partie de l\u2019abonnement Premium.", code: "premium" }, 402);
  const k = "php:" + d + ":" + today.slice(0, 7), used = Number(await env.LICENCES.get(k) || 0), cap = Number(env.PORTRAIT_MONTH || 20);
  if (used >= cap) return json({ error: "Vous avez utilis\xE9 vos " + cap + " portraits du mois.", code: "cap" }, 429);
  await env.LICENCES.put(k, String(used + 1), { expirationTtl: 60 * 60 * 24 * 40 });
  try {
    const u = await falEdit(env, "Professional studio portrait of this same person, head and shoulders, " + PORTRAIT_BG[bg] + " background, soft studio key light and rim light, sharp focus, 85mm lens, vertical 4:5. Keep the face identity, expression, smile and teeth exactly identical. No text, no watermark.", [img]);
    const r = await fetch(u), buf = await r.arrayBuffer();
    let bin = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) bin += String.fromCharCode.apply(null, a.subarray(i, i + 32768));
    return json({ image: "data:image/jpeg;base64," + btoa(bin), left: cap - used - 1 });
  } catch (e) {
    await env.LICENCES.put(k, String(used), { expirationTtl: 60 * 60 * 24 * 40 });
    console.error("portrait", String(e).slice(0, 300));
    return json({ error: "Le portrait n\u2019a pas pu \xEAtre cr\xE9\xE9. R\xE9essayez." }, 502);
  }
}
__name(vidPhoto, "vidPhoto");
async function vidCredits(env, d) { return Math.max(0, Number(await env.LICENCES.get("vid:" + d) || 0)); }
async function vidStart(req, env, json) {
  if (!env.FAL_KEY) return json({ error: "Vid\xE9os IA indisponibles pour le moment." }, 503);
  const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(), preset = String(b.preset || ""), tpl = String(b.tpl || ""), img = String(b.image || ""), img2 = String(b.image2 || "");
  const T = tpl ? REELS[tpl] : null, okImg = (x) => /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length < 4e6;
  if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400);
  if (tpl ? !T : !VID_PRESETS[preset]) return json({ error: "Style inconnu" }, 400);
  if (!okImg(img)) return json({ error: "Photo invalide ou trop lourde" }, 400);
  if (T && T.in === "ba" && !okImg(img2)) return json({ error: "Ajoutez la photo apr\xE8s" }, 400);
  const n = await vidCredits(env, d);
  if (n < 1) return json({ error: "Plus de vid\xE9os IA : achetez un pack.", code: "no_credits", credits: 0 }, 402);
  await env.LICENCES.put("vid:" + d, String(n - 1));
  let body;
  if (T) {
    /* étape 1 : la scène (et l'image de fin) ; en cas d'échec, le crédit est rendu */
    let first = img, tail = null;
    try {
      if (T.scene) first = await falEdit(env, T.scene + " " + REEL_KEEPS, [img]);
      if (T.tail === "raw") tail = img2;
      else if (T.tail) tail = await falEdit(env, T.tail + " " + REEL_KEEPS, [first, img2]);
    } catch (e) {
      console.error("reel edit", tpl, String(e).slice(0, 300));
      await env.LICENCES.put("vid:" + d, String(await vidCredits(env, d) + 1));
      return json({ error: "La pr\xE9paration de la sc\xE8ne a \xE9chou\xE9. Votre cr\xE9dit est rendu.", credits: n, detail: String(e).slice(0, 240) }, 502);
    }
    body = { prompt: T.move + " " + (T.in === "logo" ? "Keep the logo exactly identical." : "Keep the face and teeth natural and identical."), image_url: first, duration: "5", negative_prompt: VID_NEG, cfg_scale: 0.5 };
    if (tail) body.tail_image_url = tail;
  } else body = { prompt: VID_PRESETS[preset] + VID_KEEP, image_url: img, duration: "5", negative_prompt: VID_NEG, cfg_scale: 0.5 };
  let r, j;
  try {
    r = await fetch("https://queue.fal.run/" + VID_MODEL(env), { method: "POST", headers: { Authorization: "Key " + env.FAL_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    j = await r.json().catch(() => ({}));
  } catch (e) { j = {}; r = { ok: false, status: 0 }; }
  if (!r.ok || !j.request_id) {
    await env.LICENCES.put("vid:" + d, String(await vidCredits(env, d) + 1));
    console.error("vid start", r.status, JSON.stringify(j).slice(0, 300));
    return json({ error: "Le service vid\xE9o n’a pas accept\xE9 la demande. Votre cr\xE9dit est rendu.", credits: n }, 502);
  }
  const job = { d, p: tpl || preset, s: j.status_url || "", r: j.response_url || "", t: Date.now(), st: "run" };
  await env.LICENCES.put("vidj:" + j.request_id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 3 });
  await env.LICENCES.put("vidl:" + d + ":" + j.request_id, String(job.t), { expirationTtl: 60 * 60 * 24 * 30, metadata: { p: tpl || preset, t: job.t } });
  return json({ id: j.request_id, credits: n - 1 });
}
async function vidStatus(req, env, json) {
  const b = await req.json().catch(() => ({})), id = String(b.id || ""), d = String(b.device || "").toUpperCase();
  if (!/^[\w-]{8,80}$/.test(id) || !DEV2.test(d)) return json({ error: "Demande invalide" }, 400);
  const raw = await env.LICENCES.get("vidj:" + id); if (!raw) return json({ error: "Vid\xE9o introuvable" }, 404);
  const job = JSON.parse(raw); if (job.d !== d) return json({ error: "Vid\xE9o introuvable" }, 404);
  if (job.st === "done") return json({ status: "done" });
  if (job.st === "fail") return json({ status: "fail", error: job.e || "\xC9chec de la g\xE9n\xE9ration" });
  const H = { Authorization: "Key " + env.FAL_KEY };
  const fail = async (e) => { job.st = "fail"; job.e = e; await env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 3 }); await env.LICENCES.put("vid:" + d, String(await vidCredits(env, d) + 1)); return json({ status: "fail", error: e + " Votre cr\xE9dit est rendu." }); };
  let st = {};
  try { st = await (await fetch(job.s || ("https://queue.fal.run/" + VID_MODEL(env) + "/requests/" + id + "/status"), { headers: H })).json(); } catch (e) {}
  const S = String(st.status || "").toUpperCase();
  if (S === "COMPLETED") {
    let out = {};
    try { out = await (await fetch(job.r || ("https://queue.fal.run/" + VID_MODEL(env) + "/requests/" + id), { headers: H })).json(); } catch (e) {}
    const u = out && out.video && out.video.url;
    if (!u) return fail("La vid\xE9o n’a pas pu \xEAtre r\xE9cup\xE9r\xE9e.");
    job.st = "done"; job.u = u; await env.LICENCES.put("vidj:" + id, JSON.stringify(job), { expirationTtl: 60 * 60 * 24 * 3 });
    return json({ status: "done" });
  }
  if (S === "FAILED" || S === "ERROR" || st.error) return fail("La g\xE9n\xE9ration a \xE9chou\xE9.");
  if (Date.now() - job.t > 20 * 60 * 1e3) return fail("La g\xE9n\xE9ration a pris trop de temps.");
  return json({ status: "run", queue: st.queue_position ?? null });
}
async function vidFile(url, env) {
  const id = url.searchParams.get("id") || "", d = String(url.searchParams.get("d") || "").toUpperCase();
  const raw = /^[\w-]{8,80}$/.test(id) ? await env.LICENCES.get("vidj:" + id) : null, job = raw ? JSON.parse(raw) : null;
  if (!job || job.d !== d || job.st !== "done" || !job.u) return new Response("Introuvable", { status: 404 });
  const r = await fetch(job.u);
  if (!r.ok) return new Response("Indisponible", { status: 502 });
  return new Response(r.body, { headers: { "Content-Type": "video/mp4", "Cache-Control": "private, max-age=86400", ...cors } });
}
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
        const crc = P.aiPack || P.pack ? null : await crOf(env, device), amount = crPrice(P, plan, crc);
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
      if (path === "/vid/credits" && req.method === "POST") { const b = await req.json().catch(() => ({})), d = String(b.device || "").toUpperCase(); if (!DEV2.test(d)) return json({ error: "Appareil invalide" }, 400); return json({ credits: await vidCredits(env, d), presets: Object.keys(VID_PRESETS), reels: Object.fromEntries(Object.entries(REELS).map(([k, v]) => [k, v.in])) }); }
      if (path === "/vid/start" && req.method === "POST") return vidStart(req, env, json);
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