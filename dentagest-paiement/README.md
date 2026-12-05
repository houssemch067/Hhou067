# dentagest-paiement (Worker de paiement et licences)

- `worker.js` : source actuelle. Prix : Standard 2 000 / 5 400 (3 mois) / 20 000 DA, Premium 7 000 / 19 000 (3 mois) / 70 000 DA, packs DentaGest IA. Codes promo créateurs (voir plus bas).
- `worker.live-2026-11-29.js` : copie de la version en ligne avant les nouveaux prix et les codes créateurs (retour arrière).
- `worker.live-2026-11-28.js` : copie de la version en ligne au 28/11/2026, avant ces changements (retour arrière).
- Secrets sur Cloudflare uniquement : `LICENCE_PRIVATE_JWK`, `STATS_KEY`, `FAL_KEY`, `CHARGILY_SECRET`. Rien dans le dépôt.
- KV `LICENCES` partagé avec `dentagest-ai-agent` : `ia:<appareil>:<mois>` actions, `iac:` appels Gemini, `iax:<appareil>` actions des packs.
- Déploiement : `python3 dentagest-paiement/deploy.py` (uniquement avec l'accord du propriétaire : c'est le Worker de production).

## Codes promo créateurs (29 nov. 2026)
- Le créateur partage `https://dentagestdz.com/decouvrir?ref=CODE` (ou son CODE, à taper dans Abonnement → « Code promo »).
- Remise pour le dentiste sur son 1er abonnement : −10 % Standard, −5 % Premium, jamais sur les packs IA (`CR_DISC`).
- Commission (`CR_COMM`) : Standard 400 / 1 100 / 4 000 DA (mois / 3 mois / an), Premium 1 200 / 3 000 / 10 000 DA ; Premium annuel versé 5 000 à la vente + 5 000 après 90 jours.
- KV : `cr:CODE` (nom, contact), `crby:<appareil>` (code utilisé), `crn:CODE` (essais), `crs:CODE:<date>:<appareil>` (ventes), `crdone:<appareil>`, `crpay:CODE:<date>` (versements).
- Versement au choix du créateur : chaque semaine ou chaque mois (champ `freq` : « s » / « m », choisi à la création du code).
- /admin → section « Créateurs » : créer un code, voir dû / versé / à venir, « Marquer … versé », copier le lien dentistes et le lien privé du créateur (`/createur?c=CODE&k=…`).
- Paiement BaridiMob : /admin affiche le « montant attendu » (remise comprise) quand on choisit l’appareil et l’offre ; la commission est enregistrée à la génération du code.

## Licence créateur (essai gratuit pour les créateurs de contenu)
- /admin → offre « Licence créateur » (0 DA) : tout Premium pendant 1 mois (Studio, modèles Premium, toutes les fonctions), DentaGest IA limité à **10 actions au total**.
- Le Worker pose `iaq:<appareil>` = 10 ; `dentagest-ai-agent` l'utilise comme quota (compteur `ia:<appareil>:cr`, sans remise à zéro mensuelle). Pas de commission, pas de récompense de parrainage, pas de paiement par carte possible.
- Si le créateur paie ensuite une vraie offre (admin ou carte), `iaq:` est supprimé : il retrouve les 500 actions par mois.
