# Reel « Le patient qui oublie » — version plugin majed-video (v2)

Monté avec le plugin `majed-video` (moteur `compose.html` + motion-kit + bank de sons), installé dans le projet.
Fichiers de travail ici : scènes (`scenes.js`), thème, sons, coupes, transcription vérifiée (`a.json`), couverture.

Refaire :
1. Dossier de travail : `src.mov` (A1 1,55–5,03 + 2,8 s muette + B 0,95–4,03 + C 1,35–6,03, 1080×1920 30 i/s), copier ces fichiers,
   `broll/agenda_0001.jpg` et `broll/rappels_0001.jpg` (captures de l'app), `motion-kit.js`, `fonts/Outfit-*.woff2`.
2. Copier `scripts/compose.REFERENCE.html` du plugin en `compose.html`, puis 2 retouches :
   - style « chunk » en gauche → droite (français) : `textAlign='left'`, `x=540-total/2`, `x+=i.ww+gap` ;
   - `@font-face` Outfit locale + `<script src="motion-kit.js"></script><script src="scenes.js"></script>` avant `</body>`.
3. `02_captions.py` → `03_cut_zoom.py` → `04_render_frames.js all` → `05_sfx.py` → `06_encode.sh` → `06b_master.sh` (musique `bg-audio.mp3`)
   → `08_safe_check.js` → `19_seam_check.py final`. Couverture faite à part (celle du plugin écrit de droite à gauche).
Whisper est bloqué ici (huggingface.co) : la transcription vient de Gemini, vérifiée, avec timings mesurés sur la voix.
