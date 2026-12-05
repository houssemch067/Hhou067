# Reels « MAGI-2 » et « Nouveautés » (1 déc. 2026)

- **Vidéos finales** : liens permanents dans `marketing/reels-dec.json` (Higgsfield CloudFront). Légendes : `marketing/magi-reels-captions.md`.
- **Moteur** : `build.py` (configs R01–R12 et N01) + `scenes.tpl.js` + `engine/` (compose.html, motion-kit, polices, thème) du plugin majed-video.
  Cold open 0,7 s (le résultat d'abord) → plan IA avec texte dès la 1re image → vrais écrans de l'appli dans un téléphone avec « tap » → carte de fin, −14 LUFS.
- **Refaire un reel** : `MG=<dossier de travail> SRC=<dossier des 2 vidéos MAGI> python3 build.py R07` (prep + rendu).
  Les 2 vidéos MAGI-2 sources (30 s, 16:9) sont chez le propriétaire (Higgsfield) ; `v014847.mp4` = Snina, `v015151.mp4` = dentiste.
  `shots/` = captures de l'appli (iPhone 13, données démo) refaites avec `cap.js` ; `cap_live.js` + `../news-reel/demo.json` = reel « Nouveautés » filmé sur l'appli en ligne (appels trial/lead/usage bloqués).
- Plugin requis : majed-video (`/root/.claude/plugins/cache/majed-video/...`), ffmpeg, Chromium Playwright, `marketing/music_compose.py` (fluidsynth + FluidR3_GM).
