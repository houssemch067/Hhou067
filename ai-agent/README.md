# DentaGest IA — assistant Gemini (DentaGest DZ uniquement)

Pas dans la version française (`dentagest-fr`).

| Élément | Emplacement |
|---|---|
| Worker de l'assistant | `ai-agent/worker/index.js` + `ai-agent/wrangler.toml` |
| Fichiers client (widget, outils, moteur Studio, CSS) | `dentagest-dz/public/ai/` |
| Adaptateur vers les vraies données (S, Store, modèles, Caisse, Studio photo) | fin de `dentagest-dz/index.html` (`window.dgAgentAdapter`) |
| Relais même origine `/api/agent/*` | `dentagest-dz/server.js` (binding `AGENT`, inactif tant qu'il n'existe pas) |
| Préversion | `ai-agent/deploy_preview.py` + `ai-agent/preview/app-preview.js` |

## Sécurité
- `GEMINI_API_KEY` : **secret Cloudflare uniquement**, jamais dans le dépôt.
- CORS strict (`ALLOWED_ORIGINS`, motifs `http://localhost:*`), refus 403 des autres origines.
- Requêtes > 8 Mo refusées.
- `REQUIRE_LICENSE = "1"` en production : licence **Premium** active exigée, quota `AI_MONTHLY_QUOTA` (900 appels/mois) compté dans la D1 `dentagest-ai-usage` (en-tête `X-DG-Licence`, même clé publique que l'app).
- Avis de confidentialité au premier usage (données envoyées à Google Gemini).
- Aucun HTML construit avec les données (pas de XSS) ; ordonnance ouverte dans le vrai aperçu de l'app.

## Préversion
- En ligne : https://dentagest-dz-preview.dentagestdz.workers.dev (les autres `/api/*` y renvoient 503 : aucune donnée de production touchée).
- Redéployer : `GEMINI_API_KEY=... python3 ai-agent/deploy_preview.py`
- Local : `cd ai-agent && npx wrangler secret put GEMINI_API_KEY --env preview` puis `npx wrangler dev --env preview`.

## Passage en production (après accord du propriétaire)
1. `cd ai-agent && npx wrangler secret put GEMINI_API_KEY && npx wrangler deploy`
2. Ajouter au Worker `dentagest-dz` le binding service `AGENT` -> `dentagest-ai-agent` (dans `deploy.py`), puis `python3 dentagest-dz/deploy.py`.
Sans ce binding, `/api/agent/health` ne répond pas et le widget ne s'affiche pas : l'app reste identique.
