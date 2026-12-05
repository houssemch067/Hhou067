# Prompts Arena AI — Reels DentaGest (générateur différent à chaque fois)

Arena change de modèle à chaque génération : le même visage ne revient pas. Donc :
- **la dentiste n'apparaît jamais de face** (mains, de dos, flou) ;
- chaque personne n'apparaît que dans **un seul clip** (ou est décrite exactement pareil) ;
- l'histoire passe par les **sous-titres, les vrais écrans de l'app et la musique** (ajoutés au montage).
Chaque prompt commence par « Vertical 9:16 » ; si le clip sort en 16:9, je recadre (sujet toujours au centre).
Musique : composée par Claude avec de vrais instruments (`marketing/music_compose.py`), libre de droits.

## Reel 1 — « L'allergie » · A déjà reçu (la patiente)
**B — la main s'arrête (4 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Extreme close-up of a dentist's hand in a navy-blue scrub sleeve writing on a white paper prescription pad on a clinic desk. The pen writes the word "Amoxicilline" in French handwriting, then stops abruptly and lifts off the paper. Shallow depth of field, soft daylight, slow push-in. Real sound: pen scratching on paper, then sudden silence. No face, no music, no subtitles, no logos.
```
**C — l'ordonnance papier à la poubelle (3 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Close-up of two hands in navy-blue scrub sleeves crumpling a handwritten paper prescription into a ball and dropping it into a small white trash bin next to a dental clinic desk. Quick, decisive movement. Real sound: paper crumpling, soft thud in the bin. No face, no music, no subtitles, no logos.
```
**D — fin rassurante (4 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Over-the-shoulder shot from behind a dentist in navy-blue scrubs (face never visible) handing a neatly printed prescription to an older North African woman wearing a light beige headscarf, sitting in a modern dental chair. She reads it, smiles with relief and says in French: "Merci docteur." Warm daylight, slow push-in. Real sound: soft clinic room tone, her voice. No music, no subtitles, no logos.
```
Montage : A (patiente) → B → **vrai écran : ordonnance + alerte allergie rouge** → C → D → carte de fin. Musique « suspense » (impact sur l'alerte).

## Reel 2 — « Qui me doit encore ? » (Caisse, filtre Impayés)
**A — le cahier (4 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Top-down close-up of hands flipping fast through an old paper notebook full of handwritten names and amounts in Algerian dinars, many crossed out, loose receipts sliding off the desk. A coffee cup on the side. Real sound: pages flipping, paper rustle, a frustrated sigh. No face, no music, no subtitles, no logos.
```
**B — le stylo qui tape (3 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Close-up of a hand tapping a pen nervously on a messy reception desk covered with receipts, in a dental clinic. Shallow depth of field. Real sound: pen tapping, clinic ambience. No face, no music, no subtitles, no logos.
```
**C — le cahier au tiroir (3 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. Close-up of hands calmly placing an old paper notebook into a desk drawer and closing it, then the desk is tidy and clean. Soft daylight, satisfying slow motion. Real sound: drawer sliding shut. No face, no music, no subtitles, no logos.
```
Montage : A → B → **vrais écrans : Caisse → « Impayés » → liste + total** → C → carte de fin. Musique « lofi ».

## Reel 3 — « C'est mon tour ? » (salle d'attente + grand écran)
**A — HOOK (4 s)**
```
Vertical 9:16 portrait video, realistic, comedic, centered subject. In the waiting room of a dental clinic in Algiers, an Algerian man in his 60s with a grey moustache and a beige jacket leans toward the reception desk and asks in French with an Algerian accent, a bit impatient: "C'est mon tour, là ?" Other patients behind him exchange looks. Handheld, natural light. Real sound: waiting-room murmur, his voice. No music, no subtitles, no logos.
```
**B — l'écran (3 s)**
```
Vertical 9:16 portrait video, realistic, centered subject. A flat TV on the wall of a modern dental waiting room, its screen glowing but out of focus and unreadable. In the foreground, several seated patients look up at it and nod calmly. Slow push-in. Real sound: soft murmur quieting down. No dialogue, no music, no subtitles, no logos.
```
**C — PAYOFF (4 s)**
```
Vertical 9:16 portrait video, realistic, comedic, centered subject. In a calm dental waiting room, an Algerian man in his 60s with a grey moustache and a beige jacket sits back in his chair, relaxed, looks at a wall screen out of frame, smiles and gives a thumbs-up. Static medium shot, natural light. Real sound: quiet room tone. No dialogue, no music, no subtitles, no logos.
```
Montage : A → B → **vrai écran : salle d'attente « Grand écran »** → C → carte de fin. Musique « quirky ».
