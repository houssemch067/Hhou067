/* DentaGest DZ — Worker de PRÉVERSION de l'app (dentagest-dz-preview).
   - sert la nouvelle index.html, sw.js et les fichiers /ai/* (embarqués) ;
   - /api/agent/* -> Worker dentagest-ai-agent-preview (service binding AGENT, même origine) ;
   - autres /api/* -> 503 : la préversion ne touche jamais aux données de production ;
   - le reste (polices, icônes, jsPDF, photos de démo) est lu sur l'app de production (binding DZ). */
import INDEX from "./app-index.html";
import SW from "./sw.txt";
import W_JS from "./ai-widget.txt";
import T_JS from "./ai-tools.txt";
import E_JS from "./ai-engine.txt";
import CSS from "./ai-css.txt";

const FILES = {
  "/sw.js": [SW, "application/javascript"],
  "/ai/dentagest-agent-widget.js": [W_JS, "application/javascript"],
  "/ai/dentagest-agent-tools.js": [T_JS, "application/javascript"],
  "/ai/dentagest-studio-engine.js": [E_JS, "application/javascript"],
  "/ai/dentagest-agent-widget.css": [CSS, "text/css"],
};
const NOINDEX = { "x-robots-tag": "noindex, nofollow" };

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith("/api/agent/") && true) {
      // même origine (workers.dev ou domaine personnalisé) : on retire Origin, l'agent l'accepte alors comme appel interne.
      // Une autre origine reste transmise et donc refusée par l'agent.
      const h = new Headers(req.headers);
      if (h.get("Origin") === u.origin) h.delete("Origin");
      return env.AGENT.fetch(new Request(req, { headers: h }));
    }
    if (u.pathname.startsWith("/api/"))
      return new Response(JSON.stringify({ error: "Préversion : serveur cloud désactivé." }), { status: 503, headers: { "content-type": "application/json", ...NOINDEX } });
    if (u.pathname === "/" || u.pathname === "/index.html")
      return new Response(INDEX, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...NOINDEX } });
    const f = FILES[u.pathname];
    if (f) return new Response(f[0], { headers: { "content-type": f[1] + "; charset=utf-8", "cache-control": "no-store", ...NOINDEX } });
    const r = await env.DZ.fetch(new Request("https://dentagest-dz.dentagestdz.workers.dev" + u.pathname + u.search, { method: req.method === "HEAD" ? "HEAD" : "GET" }));
    return new Response(r.body, { status: r.status, headers: r.headers });
  },
};
