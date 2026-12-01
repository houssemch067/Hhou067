# Reel « L'allergie » — plugin majed-video, style comptes viraux

Source : 1 vidéo Arena (4 plans, darija) + écran réel de l'app (ordonnance + alerte allergie, données d'exemple).
Effets : POV en ouverture, « ALLERGIE ⚠️ » derrière la tête (détourage rembg u2net_human_seg, 90 images, le texte suit la tête),
« PÉNICILLINE » qui claque, cercle rouge autour du mot écrit, écran de l'app avec impact (secousse + flash rouge),
tampon « ORDONNANCE PAPIER », sous-titres darija en arabe (style « chunk » du plugin), carte de fin, couverture.
Musique : `music_compose.py suspense 15.4 --drop 6.02` (vrais instruments, impact sur l'alerte). −14,5 LUFS.
Montage : zooms cuits dans `src.mov` (4 plans + 2,6 s pour l'écran de l'app), puis 02_captions (--lead 0.22) → 03 → 04 → 05 → 06 → 06b → loudnorm 2 passes.
