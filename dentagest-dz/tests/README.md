# Tests Playwright (iPhone 13 simulé, données démo)

Lancer depuis ce dossier : `node sntest.js` (etc.). Chaque script sert l'appli locale (`dentagest-dz/index.html` + `public/`) sur un faux domaine `app.test`,
bloque ou simule les appels `/api/*`, et affiche un résumé + `ERRORS [...]` (doit être vide). Les captures vont dans un sous-dossier ignoré par git.

| Script | Vérifie |
|---|---|
| `sntest.js` | les 42 guides de Snina (chaque bouton visé existe) et les 16 tâches « Je veux… » |
| `feattest.js` | Prothèses & labo, Dépenses + bénéfice, Radios, persistance, IA pendant l'essai |
| `labtest2.js` | les 4 alertes labo (Snina, relance WhatsApp, patient + RDV de pose, alerte agenda) |
| `fac.js` | facture assurance + PDF |
| `salestest.js`, `insighttest.js` | inscription (WhatsApp pré-rempli), question de fin d'essai, compteurs d'usage |
| `batch3b.js` | 28 modèles d'ordonnance, 30 thèmes Studio, historique DentaGest IA |
| `ostest.js` | 20 designs d'ordonnance + PDF |
| `laytest.js` | 24 mises en page Studio photo (3 formats) |
| `canvatest.js` | éditeur d'ordonnance façon Canva + générateur de logo |
| `iostest.js` | stabilité iPhone (clavier simulé à 420 px, pas de pull-to-refresh) |

Avant chaque mise en ligne : lancer au moins `sntest.js`, `feattest.js` et `iostest.js`.
