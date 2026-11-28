# dentagest-paiement (Worker de paiement et licences)

- `worker.js` : source actuelle (avec panneau « coût réel » DentaGest IA, Premium 6 000 / 16 000 (3 mois) / 55 000 DA et packs DentaGest IA).
- `worker.live-2026-11-28.js` : copie de la version en ligne au 28/11/2026, avant ces changements (retour arrière).
- Secrets sur Cloudflare uniquement : `LICENCE_PRIVATE_JWK`, `STATS_KEY`, `FAL_KEY`, `CHARGILY_SECRET`. Rien dans le dépôt.
- KV `LICENCES` partagé avec `dentagest-ai-agent` : `ia:<appareil>:<mois>` actions, `iac:` appels Gemini, `iax:<appareil>` actions des packs.
- Déploiement : `python3 dentagest-paiement/deploy.py` (uniquement avec l'accord du propriétaire : c'est le Worker de production).
