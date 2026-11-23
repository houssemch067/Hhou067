# Worker `dentagest-paiement`

Copie du code déployé : licences, paiement Chargily (carte), activation manuelle (BaridiMob, page /admin), Sourire IA, statistiques.

## Parrainage
- `POST /ref {device}` : code de parrainage de l'appareil (6 caractères) et compteurs (invités, mois gagnés).
- `POST /trial {device, date, ref}` : un nouvel essai ouvert depuis un lien `…/decouvrir?ref=CODE` est rattaché au parrain.
- Quand le cabinet invité paie (carte ou activation manuelle), le parrain reçoit automatiquement 1 mois
  (Premium s'il est Premium), une seule fois par cabinet invité. La vente apparaît dans l'historique avec le montant 0 et la note « Parrainage ».

Test local : `node test-parrainage.mjs` (KV simulé, clé de signature de test).
