# DentaGest DZ — Worker `dentagest-dz`

Copie du code déployé sur Cloudflare (dentagest-dz.dentagestdz.workers.dev).

- `server.js` : point d'entrée du Worker (API, synchronisation D1, pages)
- `app-index.html` : l'application (servie sur `/`)
- `installer-android.html` : guide d'installation
- `motion.js` : collection **Motion** du Studio (14 modèles vidéo avant/après), déjà incluse dans `app-index.html`

## Collection Motion
Inclus (abonnement standard) : Contraste, Cercle d'or, Trois temps, Album.
Premium (aperçu libre, export Premium) : Cristal, Détartrage, Polissage, Lumière bleue,
Fraise diamantée, Pinceau, Loupe, Aligneur, Parcours, Ortho.

Les fichiers statiques (polices, icônes, photos de démo) sont dans le binding ASSETS,
non inclus ici. Bindings : ASSETS, DB (D1), PEPPER (secret).
