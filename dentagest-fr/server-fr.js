/* DentaGest France — Worker Cloudflare `dentagest-fr`.
   Sert l'application (app-index.html), la page d'installation Android, les fichiers statiques (ASSETS),
   et l'activation des abonnements Lemon Squeezy :
     POST /api/lic/activate {key, device}            -> active la clé pour cet appareil chez Lemon Squeezy
     POST /api/lic/refresh  {key, instance, device}  -> revérifie la clé (abonnement toujours payé ?)
   Réponse : {code, instance, until} ; `code` est signé avec LIC_PRIV (secret du Worker, clé ECDSA P-256 au format JWK),
   l'application le vérifie avec la clé publique LIC_PUB (même format que DentaGest DZ : payload.signature en base64url).
   Aucune donnée patient ne passe par ce serveur.
   Polices, icônes, photos de démonstration et jsPDF sont identiques à DentaGest DZ : ils sont lus sur STATIC_ORIGIN
   (le Worker DZ, via la liaison de service DZ) et mis en cache.
   Variables : STORE_ID (n° de la boutique Lemon Squeezy ; vide = toute boutique acceptée, à remplir avant la vente). */
import APP from "./app-index.html";
import GUIDE from "./installer-android.html";
import SW from "./sw-fr.txt";
import MANIFEST from "./manifest-fr.txt";
const PAGES = { "/": APP, "/index.html": APP, "/installer-android": GUIDE, "/installer-android.html": GUIDE };
const TEXT = { "/sw.js": [SW, "application/javascript; charset=utf-8"], "/manifest.webmanifest": [MANIFEST, "application/manifest+json"] };
const LS = "https://api.lemonsqueezy.com/v1/licenses/";
const DAYS = 35; // durée d'un code ; il est renouvelé en ligne avant la fin
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const day = (d) => d.toISOString().slice(0, 10);

async function lsCall(action, body) {
  const r = await fetch(LS + action, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  return { status: r.status, j };
}
async function sign(env, payload) {
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.LIC_PRIV), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const p = b64u(new TextEncoder().encode(JSON.stringify(payload)));
  const sg = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(p)));
  return p + "." + b64u(sg);
}
const FR_ERR = (m) => /activation limit/i.test(m) ? "Cette clé est déjà activée sur le nombre maximum d’appareils. Désactivez un ancien appareil depuis votre compte Lemon Squeezy, ou contactez-nous."
  : /not found|invalid/i.test(m) ? "Clé de licence introuvable. Copiez-la en entier depuis l’e-mail de Lemon Squeezy."
  : /expired|disabled|inactive/i.test(m) ? "Cet abonnement n’est plus actif. Renouvelez-le pour continuer." : "Activation refusée : " + m;

async function licence(env, action, b) {
  const key = String(b.key || "").trim(), dev = String(b.device || "");
  if (!/^[A-Za-z0-9-]{16,80}$/.test(key) || !/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) return json({ error: "Demande invalide." }, 400);
  const r = action === "refresh" && b.instance ? await lsCall("validate", { license_key: key, instance_id: String(b.instance) })
    : await lsCall("activate", { license_key: key, instance_name: dev });
  const j = r.j || {}, lk = j.license_key || {}, meta = j.meta || {};
  const ok = action === "refresh" ? j.valid : j.activated;
  if (!ok) return json({ error: FR_ERR(j.error || lk.status || "clé refusée") }, 403);
  if (env.STORE_ID && String(meta.store_id) !== String(env.STORE_ID)) return json({ error: "Cette clé ne provient pas de la boutique DentaGest." }, 403);
  if (lk.status && lk.status !== "active") return json({ error: FR_ERR(lk.status) }, 403);
  if (j.instance && j.instance.name && j.instance.name !== dev) return json({ error: "Cette clé est liée à un autre appareil." }, 403);
  let until = new Date(Date.now() + DAYS * 864e5);
  if (lk.expires_at) { const ex = new Date(lk.expires_at); if (ex < until) until = ex; }
  if (until.getTime() < Date.now()) return json({ error: FR_ERR("expired") }, 403);
  const plan = /an|year|annuel/i.test(meta.variant_name || "") ? "y" : "m", e = day(until);
  const code = await sign(env, { d: dev, e, p: plan, pe: e, src: "ls" });
  return json({ code, instance: (j.instance && j.instance.id) || b.instance || "", until: e });
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), path = u.pathname.replace(/\/+$/, "") || "/";
    if (path.startsWith("/api/")) {
      if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
      let b = {}; try { b = await req.json(); } catch (e) {}
      try {
        if (path === "/api/lic/activate") return await licence(env, "activate", b);
        if (path === "/api/lic/refresh") return await licence(env, "refresh", b);
      } catch (e) { console.error(e); return json({ error: "Erreur serveur, réessayez." }, 500); }
      return json({ error: "Inconnu" }, 404);
    }
    const html = PAGES[u.pathname];
    if (html && (req.method === "GET" || req.method === "HEAD"))
      return new Response(req.method === "HEAD" ? null : html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
    const tx = TEXT[u.pathname];
    if (tx && (req.method === "GET" || req.method === "HEAD"))
      return new Response(req.method === "HEAD" ? null : tx[0], { headers: { "content-type": tx[1], "cache-control": "public, max-age=0, must-revalidate" } });
    if ((req.method === "GET" || req.method === "HEAD") && /^\/(fonts|icons|demo|vendor)\/[A-Za-z0-9._-]+$/.test(u.pathname) && env.STATIC_ORIGIN) {
      /* liaison de service vers le Worker DZ (un Worker ne peut pas appeler l'adresse workers.dev d'un autre du même compte) */
      const r = env.DZ ? await env.DZ.fetch(new Request(env.STATIC_ORIGIN + u.pathname, { method: "GET" })) : await fetch(env.STATIC_ORIGIN + u.pathname);
      const h = new Headers(r.headers); h.set("cache-control", "public, max-age=86400");
      return new Response(req.method === "HEAD" ? null : r.body, { status: r.status, headers: h });
    }
    return new Response("Introuvable", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
};
