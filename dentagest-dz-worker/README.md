# DentaGest DZ — Worker `dentagest-dz`

Copie du code déployé sur Cloudflare (dentagest-dz.dentagestdz.workers.dev).

- `server.js` : point d'entrée du Worker (API, synchronisation D1, pages)
- `app-index.html` : l'application (servie sur `/`)
- `installer-android.html` : guide d'installation
- `motion.js`, `motion2.js` : collection **Motion** du Studio (22 modèles)
- `guide.js` : guide photo, avertissement d'alignement, superposition manuelle
- `camera.js` : prise de vue guidée (caméra intégrée) et « Après par IA » (Sourire IA)

Ces fichiers sont déjà inclus dans `app-index.html`.

## Collection Motion
Inclus (abonnement standard) : Contraste, Cercle d'or, Trois temps, Album, Plongée, Duo vivant.
Premium (aperçu libre, export Premium) : Cristal, Détartrage, Polissage, Lumière bleue,
Fraise diamantée, Pinceau, Loupe, Aligneur, Parcours, Ortho, Métamorphose, Portrait vivant,
Analyse IA, Glitch, Rythme, Tuiles.

Les fichiers statiques (polices, icônes, photos de démo) sont dans le binding ASSETS,
non inclus ici. Bindings : ASSETS, DB (D1), PEPPER (secret).
