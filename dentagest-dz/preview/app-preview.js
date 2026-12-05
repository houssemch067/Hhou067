/* DentaGest DZ — Worker de PRÉVERSION (dentagest-dz-preview), AI Studio v2.
   - sert la nouvelle index.html (protégée), sw.js et les photos d'exemple /demo/v2/* (embarquées) ;
   - /api/vid/* -> Worker dentagest-paiement-preview (liaison PAY) : vidéos IA v2, repères, lecture de fiches ;
   - /api/agent/* -> DentaGest IA de production (liaison AGENT, même origine) ;
   - autres /api/* -> 503 (la préversion ne touche pas aux données cloud du cabinet) ;
   - le reste (polices, icônes, jsPDF, /ai/*, /demo/cas) est lu sur l'app de production (liaison DZ). */
import INDEX from "./app-index.html";
import SW from "./sw.txt";
import EX from "./ex-manifest.js";
const NOINDEX = { "x-robots-tag": "noindex, nofollow" };
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (p.startsWith("/api/vid/")) { const h = new Headers(req.headers); return env.PAY.fetch(new Request("https://pay.internal" + p.slice(4) + u.search, { method: req.method, headers: h, body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body })); }
    if (p.startsWith("/api/agent/")) { const h = new Headers(req.headers); if (h.get("Origin") === u.origin) h.delete("Origin"); return env.AGENT.fetch(new Request(req, { headers: h })); }
    if (p.startsWith("/api/")) return new Response(JSON.stringify({ error: "Préversion : serveur cloud désactivé." }), { status: 503, headers: { "content-type": "application/json", ...NOINDEX } });
    if (p === "/" || p === "/index.html") return new Response(INDEX, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...NOINDEX } });
    if (p === "/sw.js") return new Response(SW, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store", ...NOINDEX } });
    if (EX[p]) return new Response(EX[p], { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400", ...NOINDEX } });
    const r = await env.DZ.fetch(new Request("https://dentagest-dz.dentagestdz.workers.dev" + p + u.search, { method: req.method === "HEAD" ? "HEAD" : "GET" }));
    return new Response(r.body, { status: r.status, headers: r.headers });
  },
};
