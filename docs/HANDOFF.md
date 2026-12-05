# DentaGest DZ — hand-off (last updated 2 Dec 2026, end of session)

Everything a new session needs to continue the work: the app, how to deploy it, Instagram, ads,
the content calendar and what is still to do. Secrets (admin code, PEPPER, passwords) are not written
here on purpose: the owner knows them.

## ACCESS — what Claude can reach and do (read this when the owner says « remember »)

**Repository & branch**: `houssemch067/Hhou067`, work branch `ccr-e34aa358-lky015` (commit + push after every change). GitHub via `gh api` only.

**Connected services (credentials injected by the session proxy, nothing to paste):**
- **Cloudflare API** (`api.cloudflare.com`, account `e78b872a8a559dab72f13f4ad15100f5`): deploy Workers, KV, D1, Workers AI.
  - Workers: `dentagest-dz` (app, bindings ASSETS, DB D1 `45d65d60-…`, AGENT, **PAY**, secrets LEADS_KEY/PEPPER), `dentagest-ai-agent` (Gemini), `dentagest-paiement` (licences, packs, `/admin`, AI videos; secrets FAL_KEY, LICENCE_PRIVATE_JWK, STATS_KEY; KV LICENCES `2ebeb173146c492a86a4bd390a57dfc0`).
  - Deploy: `python3 dentagest-dz/deploy.py` (`--check`), `python3 dentagest-paiement/deploy.py` (`--check`), `python3 ai-agent/deploy_production.py`. Always tests first + owner's « go ».
  - **Workers AI image models** (free 10 000 neurons/day, ~10 images): `@cf/black-forest-labs/flux-2-dev` (text-to-image + edit with `input_image_0`), flux-1-schnell, leonardo lucid-origin/phoenix. Script: scratch `gen.sh` pattern (multipart POST to `/ai/run/<model>`). Bad at dental pathology (crowding, gaps).
  - R2 is **not enabled** on the account.
- **fal.ai**: only through the payment Worker (its FAL_KEY); fal.ai itself is blocked from the sandbox. Models used: `fal-ai/kling-video/v2.1/pro/image-to-video` ($0.49 / 5 s, `tail_image_url` = end frame), `fal-ai/nano-banana/edit` ($0.039), `fal-ai/flux-general/inpainting` (Sourire IA). **Limit: 10 concurrent requests** on the account. Generate through the live app: `POST https://dentagest-dz.dentagestdz.workers.dev/api/vid/start` with test device `DG-TEST-VID1` (give credits with a KV PUT `vid:DG-TEST-VID1`; KV takes ~1 min to propagate). Spending fal credit needs the owner's OK.
- **Higgsfield MCP** (balance ~0.5 credit left on 1 Dec): image/video generation (GPT Image 2.6 is the best for realistic dental pathology), **media hosting**: `media_upload` → curl PUT with `If-None-Match: *` → `media_confirm` = permanent CloudFront URL (used for reels and the 27 AI reel previews, list in `marketing/reels-ia-previews.json`).
- **Windsor.ai MCP**: Instagram @dentagest_dz + Facebook page — publish posts/reels (`create_video_post`, `create_reel`, comments) and read stats. A publish can time out: check with `get_data` before retrying. Meta Ads read/write (never Advantage+, never raise spend without the owner's amount).
- **Metricool MCP**: scheduling/analytics (IDs in section 3).
- **Scheduled tasks** (claude-code-remote): `trig_01YEtEzuM4F1som1AbxV81ja` (10:05) and `trig_01KUtbLvUUBiFFq4SXURNYxG` (18:05) publish the slots of `marketing/windsor_calendar.json`.
- **Web**: WebSearch works. Many sites are blocked for fetching (fal.ai, dentiphoto.ai/.com, apps.apple.com, wikimedia, pexels, unsplash, `dentagest-paiement.*.workers.dev`, CloudFront from curl). Ask the owner for screenshots/screen recordings instead.
- **Playwright + Chromium** pre-installed (iPhone 13 emulation, tests in `dentagest-dz/tests/`); ffmpeg, Python/PIL available for video/image work.

**The owner can make images for free**: Google Flow (unlimited Nano Banana) and some free Higgsfield generations → when realistic images are needed (dental cases, assets), **give him copy-paste prompts** (same character: make image 1 first, use it as reference for the others).

**Cannot do from the cloud session**: upload new static files to Workers Assets (proxy) → serve them from `server.js` (text modules `WORKER_FILES`, binary modules `BIN_FILES`/`CAS` block), or host on Higgsfield CloudFront; reach the paiement Worker URL directly (use the app relay `/api/vid/*`); test real Safari/iPhone (WebKit download blocked).

**Always ask the owner before**: any live deploy, spending fal/Higgsfield/ads money, publishing something new, deleting anything.

## 0000. NEWEST — 5 Dec 2026 (read this before 000)
- **LIVE 5 Dec (owner: « deploy the site live »), tests passed (sntest, feattest, iostest, s2test, eyetest), live == index.html, SW `dg-premium-6`:**
  - Studio IA v2 (42 templates, menu « Studio IA », 6 essentials + « Tous les modèles »), DSD Cinéma VIP 4 photos → 3 shots, « Importer mes patients » (Excel/CSV, photo OCR, contacts).
  - Server `dentagest-paiement`: `/vid/v2/start`, `/vid/landmarks`, `/vid/ocr`; automatic angle check (`sameAngle`, gemini-3.6-flash) → camera bridge; one free automatic retry when Omni fails without reason (`vidr:` keys, 1 day); refund on 2nd failure. Rollback: `dentagest-paiement/worker.live-2026-12-05.js` (the 2 Dec Omni version). App rollback: git commit 3cb5e18.
  - **Masquer les yeux** for every template with a person (not clinic/logo): Bandeau noir, Flou, Mosaïque, Lunettes noires, Bandeau + nom du cabinet. Eyes found per photo by `/vid/landmarks` (`eyesVisible:false` → photo left untouched). Applied to the photo before upload/local render; original kept (P.img0).
  - « Quoi de neuf ? » sheet shown once per version (`NEWS_V='2026-12-05'`, localStorage `dg_news`), button → `#ia`. For the next update: change NEWS_V and the NEWS list (only real features).
  - `/demo/v2/*.jpg` served as binary modules from server.js (static upload is blocked from the cloud session), like `/demo/cas`.
  - Legal folded block on /decouvrir (points 1–4) is live with this deploy.
- Example previews: 41/42 templates have a video (S2_PREV, CloudFront Higgsfield). Missing: `street_to_clinic_hyperlapse` (needs 2 photos; Higgsfield out of credits).
- Realism rules for Omni: vertical 9:16 photos, images first then the pack prompt + realism text, one shot, ortho 10 s.
- Instagram: publishing triggers still paused (owner: « Dont post anything on Instagram now »). 24 new AI videos sent to the owner (zip) for manual posting; label AI examples as such.
- Waiting for owner: Higgsfield top-up or 2 photos for the street template; pack price conflict (2900/5900/11900 vs live 2500/5500/11000); make GitHub repo private.

## 000. NEWEST — state at the end of 2 Dec 2026 (read this first)

### 2 Dec session in short
- **Gemini Omni replaces fal.ai — LIVE 2 Dec ~10:50 Algiers (owner « Go »: agent, paiement with binding GEM, app; live checks OK, test device DG-TEST-VID1 converted 5 videos → 100 credits)**. Owner's choices: the brief's credit packs; keep both phone-made « Révélation » and the AI versions; remove fal completely; **no test spend** (no real Google call was made).
  - Server `dentagest-paiement/worker.js` (Omni block): `POST v1/interactions` (model `gemini-omni-1.2-flash`, `background:true`, `response_format {type:video, aspect_ratio 9:16, duration "6s"/"10s", resolution 360p/720p/1080p}`, images inline base64, first→last frame by prompt), poll `GET v1/interactions/{id}`, video = last `model_output` step block `type:video` (`data` or `uri`), stored in KV `vidb:<id>` 30 days. Edit = `previous_interaction_id`. Recommendation = `gemini-3.6-flash` generateContent. Portrait + « Nouveau sourire » = Gemini image `IMG_MODEL` (default `gemini-3.1-flash-image`, change with a variable if Google names it differently). REST shape taken from the official `@google/genai` 3.6.1 SDK (docs sites are blocked from the session).
  - The Gemini key stays on `dentagest-ai-agent`: new private route `/internal/gemini/*` (only via service binding, header `X-DG-Internal`, whitelisted paths). `dentagest-paiement/deploy.py` adds the binding `GEM`.
  - Credits: KV `vc:<device>` (old `vid:` videos × 20 converted on first read), ledger `vcl:`, tier `vtier:` (31 days). Costs: 360p 5 · 720p 20 · ortho 10 s 30 · 1080p 35 (Pro/VIP) · edit 15. Packs `vr50` 1 500 DA/50, `vdec` 2 500/100, `vpro` 5 500/260 (+1080p, ortho), `vvip` 11 000/600 — credited from /admin (or Chargily: fixed a bug where a card-paid video pack would have issued a licence). Refund on any failure; errors logged in KV `vlog:` (read them after the first real videos).
  - App: Studio IA hub with tabs, 18 new templates (`live_*`, `ortho_*`, `aligner_*`, `bracket_*`, `dsd_*`, `implant_*`, `studio_*`, `xray_*`, `phone_*`, `polaroid_*`, `magazine_*`, `laminator_*`, `tv_remote_*`) + existing dentist/cabinet/avant-après ones; 360p draft first, 720p/1080p, ortho 3–6 photos, « L’IA choisit », « Modifier avec l’IA », share, offline message, new packs sheet.
  - Tests: `node dentagest-paiement/tests/omni.test.mjs` (24 checks, fake Google API) + `dentagest-dz/tests/vatest.js`. Deploy order: `python3 ai-agent/deploy_production.py` (keeps the key) → `python3 dentagest-paiement/deploy.py` → `python3 dentagest-dz/deploy.py`. Rollback: `ai-agent/worker/index.live-2026-12-02.js`, `dentagest-paiement/worker.live-2026-12-02.js`.
  - **2 Dec ~11:00: first real generations OK.** Fix needed and deployed: the model only exists on **`v1beta`** (`v1/interactions` → 404 « model not found »). 18 preview videos generated with the owner's OK (« use my credit », 18 × 720p 6 s ≈ $7.6 on the Gemini key, test device DG-TEST-VID1, credits topped up by KV) from the example cases in `public/demo/cas`; 2 failed when sent 17 at once (burst) and passed on retry one by one. Hosted on Higgsfield CloudFront, ids in `VA_PREV` (index.html) and `marketing/reels-ia-previews.json`. Output: 720×1280, 6 s, with sound. Script: scratch `prev/gen.py` pattern (POST /api/vid/start with a browser User-Agent: Cloudflare blocks Python's default UA with error 1010).
  - **Studio IA made visible (LIVE 2 Dec ~11:30, owner's request « it's kinda hidden »)**: real page `#ia` in the main menu (bottom bar on phones, sidebar on PC; `vIa()`/`vaHubHTML()`, `iaHub()` re-renders the page when on `#ia`), purple « NOUVEAU · IA » card with 2 live preview videos at the top of Accueil (`.ia-home`), first item « Studio IA NOUVEAU » in « + Créer ». AI categories now come first, the phone-made « Révélation » last. Test: `tests/iatest.js`.
  - Still to do after deploy: first real generation (360p ≈ $0.14) to confirm Google accepts the request; Gemini key needs billing on; `FAL_KEY` secret is unused (delete only with the owner's OK).
- **Repo to be made PRIVATE (owner OK 2 Dec; GitHub refuses visibility changes from the session proxy, so the owner switches it in Settings → Change visibility)** to stop copying. raw.githubusercontent.com links no longer work: carousel JPEGs for upcoming slots were moved to Higgsfield CloudFront (media_upload → PUT → media_confirm). New carousels: host the JPEGs on Higgsfield, never raw GitHub. **LIVE 2 Dec (owner « do both »):** the app is served **minified + obfuscated** (`dentagest-dz/tools/protect.js`, terser: comments removed, local names scrambled, © notice), built automatically by `deploy.py` into `build/index.html` (gitignored); `--check` compares the live page with that build. Readable source stays in `index.html`. Tests run on `index.html`; to test the protected build, copy `build/index.html` over it temporarily (all suites passed on 2 Dec). Not obfuscated: decouvrir.html, sw.js, /ai/* widget.
- **LIVE (owner « Go », 1 Dec ~16:50 Algiers):** the 10 « Révélation du sourire » Studio IA tiles are now made on the phone, **no AI, no fal credit, Premium only** (preview for all, download = Premium). They take ALL case photos (avant, visage, préparations, après). Details below. Owner's rule: **these templates never use fal credits**; paid AI stays only for « dentiste en vedette », « cabinet & logo », « Avant → Après IA ».
- **Reels R01–R12 re-cut with a PC (laptop) screen** + cover at 1.2 s (`thumb_offset`), already in the calendar 4–16 Dec (details below). The owner wants **PC demo in Reels, not only mobile**.
- **Reel comparison « patient qui oublie » (30 Nov):** v2 edit (followers) reach 31, avg watch 6.0 s, skip 72 %; trial Reel hook « téléphone » reach 16, watch 2.3 s, skip 86 %; 0 likes/saves/shares on both. Verdict: keep the v2 style; first 3 s still the problem; don't graduate the trial Reel.
- **Owner's IG retention screenshot (2 Dec):** ~45 % leave in 2–3 s, slow leak to 1/3, then flat ~15 %; 43 % Reels tab, 43 % feed, 4.7 % Explore; cover was the « Essai gratuit » card. Advice given: payoff at 0 s, text frame 0, a new image every 1–2 s, cover = hook frame (changeable in the IG app: ⋯ → Modifier → Modifier la couverture), share/save CTA, trial Reels. Boost only with an amount OK.
- **Publishing:** 1 Dec 18:05 carousel « Standard ou Premium » done (IG `18170669227492836`, FB `1434772993054182_122111904249550829`). Windsor FB `create_multi_photo_post` needs `photos: [{"image_url": …}]`. IG `create_video_post` accepts `cover_url` or `thumb_offset`, and `trial_params`.
- **Network:** the owner **declined** adding `d2ol7oe51mr4n9.cloudfront.net` to the environment → finished Reels can't be downloaded; ask him to upload source files in chat (he did for the 2 MAGI videos). `upload.higgsfield.ai` is allowed, so uploading new media to Higgsfield still works.


### ▶ Start here (when the owner says « read »)
1. Read this whole file (sections 000 → 10), then `CLAUDE.md` rules. Answer in the owner's language (English/French).
2. Live app = `dentagest-dz/index.html` (+ `server.js`, `public/ai/*`); check with `python3 dentagest-dz/deploy.py --check`. **Ask the owner before any deploy.**
3. Before any deploy, run the Playwright suite in `dentagest-dz/tests/` (at least `sntest.js`, `feattest.js`, `iostest.js`; `ERRORS []` expected). See its README.
4. Open decisions waiting for the owner are listed under « Waiting for the owner » below — ask about them first.

### What is LIVE (all deployed on 1 Dec with the owner's « go », checked `live page == index.html`)
- **Facture assurance** (CNAS/CASNOS/mutuelle): invoice N° stored on the acts (`paiements.fact`, `factDate`), insurer on `patients.assur`, optional `config.nif`; PDF with amount in words + « FACTURE ACQUITTÉE ».
- **Ordonnance**: simpler editor with live preview and 1-tap medicine buttons; **28 templates** (10 added 1 Dec: alvéolite, implant, endo, grossesse, enfant, dentition, GUN, ortho, prothèse amovible, communication bucco-sinusienne — the owner should proof-read them as a dentist).
- **Ordonnance personnalisée**: **20 designs** (`OS_STYLES`/`osEls`, rounded blocks `rr`), **Canva-like free editor** (undo/redo `ED.hist`, shapes & circles, colour picker, 3 fonts serif/sans/mono incl. PDF, layers, magnetic centre guide), **logo generator** (12 « Idées pour vous » per clinic name `lgIdeas`, free colours `cc/cc1/cc2`, 16 palettes, 11 symbols).
- **Studio**: 30 colour themes (`RG_TH`), **24 photo layouts** (`PH_LAY`; 10 added: cercles, story, galerie, split, couverture, ticket, bulles, fleche, etapes, neon).
- **Prothèses & labo** (page `#labo`, collection `labo`) + 4 alerts: Snina message, « Relancer le labo » WhatsApp (lab phone remembered), received → « Prévenir le patient » + « RDV de pose », agenda warning ⚠️ when a fitting RDV's prosthesis is not back.
- **Radios** in the patient file (collection `radios`, JPEG 1280 px + thumb), **Dépenses** in the Caisse (collection `depenses`, perm `f`) and real **bénéfice** (encaissé − dépenses − labo) in Caisse + Statistiques. `server.js` `COLS` syncs labo/depenses/radios.
- **Snina**: 16 one-tap tasks, 42 guides (all tested), modern line icons.
- **DentaGest IA**: 5 actions during the free trial (agent accepts `X-DG-Device` if `trial:<device>` < 7 days, cap `TRIAL_AI_ACTIONS`=5, key `ia:<device>:tr`); « Historique » tab (localStorage `dg_ai_log`); counter « renouvelées le JJ/MM ». Premium = 500 actions **per month, reset on the 1st** (the owner thought it was a bug on 1 Dec: it is not; he used 12 in Nov).
- **Trial insights**: end-of-trial question → `/api/feedback` (table `feedback`), daily counts only → `/api/usage` (table `usage`), both on the owner's `/suivi?k=<LEADS_KEY>`; WhatsApp at sign-up pre-filled (« Aide gratuite au démarrage »); « Une question ? WhatsApp » on the payment screen.
- **iPhone stability**: `html.ios`; no pull-to-refresh; sheets + AI panel follow `visualViewport` (`--vvh`/`--vvt`); 100dvh; no View Transitions on iOS; Studio photos 1600 px. **Not tested in real Safari** (WebKit download is blocked in the cloud session) → ask the owner if reloads / keyboard / slowness are fixed.
- **/decouvrir** updated (28 templates, labo/radios/dépenses, 5 AI actions in the trial).

### Vidéos de cas + Vidéos IA par packs (LIVE 1 Dec evening, owner's « Deploy »)
- **Studio → « Vidéos de cas »**: 29 templates (`CVM` in index.html) in 5 families (Timelapse, Cas clinique, Éducation, Visage, Plans IA). Edited on the phone (canvas 1080×1920 + `rlMusic`, MP4 via `rlRecorder`), length 15/20/30 s (`CV.len`, AI clip/title/end fixed), transitions (`CV_TRS`: auto, glissement, zoom, flash, balayage, fondu, flou).
- **Previews = example cases** (`CV_CASES`, files `public/demo/cas/*.jpg`, AI-made, marked « EXEMPLE · photos IA »; export blocked until the dentist adds his own photos). ODF series (odf-0..4, GPT Image via Higgsfield), bridge caries→zircone, implant, whitening, and the owner's Google Flow face case `bf-0..4` (visage avant, bouche avant, préparations, bridge, visage après). Credits: `dentagest-dz/CREDITS-cas.txt`.
- **Visage templates** (`vz-*`): slots `CV_ROLES` (fb, mb, prep, ma, fa; only the 2 faces required); zoom on the smile via `cvFocus` (phFocus, fallback `rlDet`).
- **Example photos are served by `server.js` as binary modules** (`CAS` block, `BIN_FILES` in deploy.py) because static uploads fail from the cloud session. Adding a photo = add the jpg + an import line in server.js.
- **AI shots (paid by packs)**: `/api/vid/*` relayed by the app Worker (binding `PAY`) to `dentagest-paiement` (`/vid/credits|start|status|file`), model `fal-ai/kling-video/v2.1/pro/image-to-video` (5 s, $0.49 ≈ 132 DA), credits in KV `vid:<device>`, refund on failure. Packs: 5 = 2 500 DA, 15 = 6 500 DA, 40 = 15 000 DA (owner OK 1 Dec), credited from `/admin`.
- **/admin « Dépôts IA à prévoir »**: active Premium count, unused pack credits, real Gemini cost per action → $ to deposit on fal.ai and Gemini (adjustable usage %, new subscribers, $ rate) + a reminder after each Premium code, with links. Unit costs overridable by env vars `FAL_SR_USD`, `FAL_VID_USD`, `GEM_ACTION_USD`.
- Rollback: `dentagest-paiement/worker.live-2026-12-01.js`. Test device for the real generation: `DG-TEST-VID1`.

### Studio IA façon Dentiphoto + vidéo de cas en 3 gestes (1 Dec, afternoon)
- Owner's feedback: dentists are not tech people → **no settings**. Studio home now has 2 big cards: **🎬 Vidéo de cas** (choose the treatment → add photos → the « Cinéma » video plays, 1 button Télécharger; 6 styles to switch; old 29-template editor behind « Mode avancé ») and **✨ Studio IA**.
- **« Cinéma » style** (`CVX` scenes in index.html: `phin` phone rising, `cine` rotated close-ups on black + orange embers + hand-drawn arrows/vertical serif captions + per-treatment effect (turbine/implant/ODF arrows/whitening sweep) + crown outlines, `count` film countdown, `monend` logo + monitor slider). Treatments `VS_TRT`, captions `VS_CAP`.
- **Studio IA** (inspired by Dentiphoto's « AI Reels », studied from the owner's screen recordings): tools (Nouveau sourire = Sourire IA, Animer une photo, Avant → Après IA, Portrait studio) + **25 reels** (`VA_REELS` in the app, `REELS` in `dentagest-paiement/worker.js`). Each reel = Nano Banana edit builds the scene from the dentist's photo (`fal-ai/nano-banana/edit`, $0.039) → Kling 2.1 Pro animates 5 s ($0.49), before→after reels pass the after photo as `tail_image_url` (end frame). 1 pack credit per reel. Brands/film characters deliberately left out (copyright).
- **Portrait studio**: `/vid/photo`, Premium only, 20/month (KV `php:<device>:<YYYY-MM>`), returns a data URL.
- Payment server with reels deployed 1 Dec; **app with the new Studio deployed 1 Dec** (owner « Deploy », tests sntest/feattest/iostest/vstest/vatest passed, live == index.html). 27 preview videos were generated with the owner's OK (~$14, test device `DG-TEST-VID1`), to be hosted on Higgsfield CloudFront (R2 is not enabled on the account) and shown on the tiles (`vaPrev()` → URL map).

### « Révélation du sourire » made on the phone, PREMIUM without AI credit (LIVE 1 Dec ~16:50 Algiers, owner « Go », live == index.html)
- Owner: these Studio IA tiles asked for 1 photo only (no transformation) and don't need fal credits. The 10 tiles (magazine, polaroid, rideau, scanner, maillage, miroir, plastifieuse, affiche, fresque, musee) now open the free case-video screen (`rvOpen`, templates `rv-*` in `CVM`, scene `CVX.rv`, effects `rvBox`/`rvReveal`/`rvDeco`): all the case photos in order (avant, visage, préparations, après), slow zoom on the teeth, a per-style reveal between photos, then the « monend » before/after screen. Tiles say « Premium » with a live canvas preview; anyone can preview, the download (`vs-dl`) needs Premium (owner's rule: no AI / no fal credit, Premium only). 0 fal call. Test: `tests/rvtest.js`.
- The paid AI reels stay for « dentiste en vedette », « cabinet & logo » and « Avant → Après » (these need a real AI scene). Worker `REELS` entries for the 10 are now unused (no paiement deploy needed).

### Reels R01–R12 re-cut with a PC screen (2 Dec, owner « apply the new ones, use PC demo »)
- Owner's IG retention screenshot: ~45 % leave in the first 2–3 s, slow leak to 1/3, cover = « Essai gratuit » card. Rules kept: 0.7 s cold open, text from frame 0, cut slow starts.
- Each MAGI Reel now has one app screen on a **laptop** (`pc()` in `marketing/magi-reels/build.py`, captures `shots_pc/` via `cap_pc.js`, push-in on the useful zone `PCF`). New links in `marketing/reels-dec.json` (old ones kept as `url_v1`) and in the calendar slots `magi-r01…r12`, which also carry `thumb_offset: 1200` (cover = AI scene + hook text, not the first frame). N01 unchanged (its source recording isn't in the repo).
- Sources: the owner's 2 MAGI videos (`v014847` Snina, `v015151` dentist) — ask him to re-upload them in a new session.

### Sales situation (1 Dec)
27 trials, **0 real sales** (the 3–4 « sales » are the owner's own devices), only 1 contact left before the fix. The owner **refused giving extra trial days** — don't propose it again. Next step: read `/suivi` (reasons + usage) after a few days and fix the top reason. Ideas not yet proposed in detail: Click-to-WhatsApp ads (needs budget OK), direct outreach to dentists, referral.

### Reels ready (not yet published)
- **12 MAGI-2 reels** (R01–R12: Snina ×6, dentist character ×6) + **news reel** N01 (labo/radios/dépenses, filmed on the live app). Links: `marketing/reels-dec.json` (Higgsfield CloudFront, usable as `video_url` for Windsor). Captions: `marketing/magi-reels-captions.md`. Engine and how to rebuild: `marketing/magi-reels/README.md`.
- Hook rules learned (Virality Predictor on the allergy/impayés reels: hook 26–32/100, sustain 97–100): **0.7 s cold open with the payoff, text from frame 0, zoom punch, cut slow starts.** Apply to every new reel.
- MAGI-2 / Genjutsu: the owner's free generations only work on higgsfield.ai or via the ChatGPT connector (from here: 75 credits per 30 s, 120 for Genjutsu; balance 2.5). The dentist character photo is the owner's; prompts in `marketing/magi2-prompts.md`.

### Waiting for the owner
1. ~~Schedule the 13 reels~~ **DONE 1 Dec (owner asked)**: `marketing/windsor_calendar.json`, 10:05 from 4 to 16 Dec (ids `magi-…`: R07 facture, N01 nouveautés, R01, R08, R04, R10, R02, R11, R03, R09, R05, R12, R06). The 12 older `mc-…` videos moved to 10:05 17–28 Dec. Published automatically by the daily 10:05 scheduled task (no end date; it disables itself when the calendar is empty).
2. **Genjutsu « dentist pointing » ad**: the owner generates it on higgsfield.ai (driving clip = Flow clip C `drive-C.mp4`, photo = his dentist character); then edit with text bubbles + end card. Never launch or raise ad spend without his OK on the amount.
3. Feedback on the iPhone fix (real device).
4. Proof-read the 10 new prescription templates and the Darija/Arabic lines.

## 00. 29 Nov 2026 session summary (then section 0)

**Live since 29 Nov (all with the owner's OK):**
- **dentagestdz.com** (+ www → bare domain). `/` sends first-time visitors to `/decouvrir` (cookie `dg_app` skips it). New cinematic `/decouvrir` page. Details: section 0, « 29 Nov — custom domain ».
- **Prices:** Standard 2 000 / 5 400 (3 mois, new) / 20 000 DA; Premium 7 000 / 19 000 / 70 000 DA.
- **Creator program:** promo codes (−10 % Standard, −5 % Premium, 1st subscription only), commissions 400/1 100/4 000 and 1 200/3 000/10 000 DA (Premium yearly 5 000 + 5 000 after 90 days), payout weekly or monthly (creator's choice), private creator page, « Licence créateur » (free Premium month, 10 AI actions in total). All managed in `dentagest-paiement` /admin → « Créateurs ». Details: `dentagest-paiement/README.md`. Visual to send creators: `marketing/creators/programme-createurs.jpg`.
- **iPhone fixes:** 16 px fields on touch screens (no Safari zoom), patient tags under the name, safe-area padding.
- **Publishing through Windsor** (Metricool is blocked by its plan limit): `marketing/windsor_calendar.json`, scheduled tasks at 10:05 / 18:05 (+ 3 Dec 13:05). 29 Nov 10:05 and 18:05 slots are done. 4 new presenter Reels and 5 new carousels made this session.

- **Snina (LIVE since 30 Nov, owner's OK):** animated tooth mascot in the DZ app. Tap → help menu (34 questions, FR/AR, Darija search); she flies to the button, spotlights it and explains; multi-step tours. Local automated messages (trial end, expired, renew, rappels for tomorrow after 15:00, unpaid weekly, backup 14 days, first patient/RDV, Premium teaser), max one per 4 h. No AI, no server, 0 DA. Source `dentagest-dz/snina.src.js` → `python3 dentagest-dz/snina_build.py` inserts it into index.html between `SNINA:BEGIN/END`; the FR build strips it. Tested on iPhone 13 emulation (Chromium, CPU ×4): 60 fps idle/flight. Arabic texts need a native read.
- **FR build is broken** (pre-existing): `dentagest-fr/build.py` still expects the removed Sourire IA card.

- **30 Nov ~16:10 — Reel « Le patient qui oublie » (owner's OK):** v2 (plugin majed-video edit, files `marketing/majed-reel-rappels/`) on IG `18177408544397384` + FB `1434772993054182_122111330253550829`; **trial Reel** (non-followers only, MANUAL) v1 edit hook A2 « téléphone » IG `18163469941459101`. Comparison scheduled 1 Dec 16:30 Algiers (`trig_01K9qG3h3VC1EmX3MQSFgTgh`). Plugins in project settings: remotion, it-reelsmaker, social-media-skills, majed-video (GitHub, reviewed 30 Nov).

**Waiting on the owner (ask at the start of the next chat):**
1. Weekly review (29 Nov): the human/humour Reels reach 3–5× more than generated screen Reels; carousels are weakest; too many posts/day (incl. Buzzfy duplicates). **Proposed, not applied:** move the 30 Nov–3 Dec Reels from 10:05 to 20:30, and replace about half of the 18:05 carousels after 4 Dec with Reels. Needs the owner's yes.
2. iPhone: the owner said the interface « looks like shit ». Fixes above are live; ask for a **screenshot** of anything still wrong.
3. Creators: no names yet. Researched leads (academies, student platforms, dentist-creators) are in the 29 Nov chat; best first targets: LB Dental Academy (@lb_stomatology), DentoXcellence, DentaQuiz, ResiDentaire, @mounirk.98, Dr Ladjali. Offer: write the contact message per group (FR + darja).
4. The DentaGest IA ad campaign (`120249249645650018`) was found paused (not by Claude); the only active ad was an IG-app boost. Ask whether to restart (needs an amount OK).
5. Old tasks: still rotate the Gemini key; Chargily live key; giveaway draw 7 Dec.

**Scheduled tasks fire into session `session_01PWNvVHu2s1hKEEHdCGNfKD`** (this chat). If the owner clears it, those reminders still arrive there, not in a new chat. Active: 10:05 publish `trig_01YEtEzuM4F1som1AbxV81ja`, 18:05 publish `trig_01KUtbLvUUBiFFq4SXURNYxG`, 3 Dec 13:05 giveaway reminder `trig_01MofRdvJbUP33Ly2S9wATws`, 2 Dec 10:30 old « Sourire IA boost » `trig_013DaytYu67F1CwTGgt8en1J` (obsolete: Sourire IA was removed, ignore or delete), 7 Dec 10:00 giveaway draw `trig_01FFsdLqm4WWZ6Q2ZrhninSP`. A new session can list them with list_triggers.

**Deploy blocks:** live deploys are blocked by the session's safety check until the owner switches the permission mode and says « go ». Static assets can't be uploaded from the cloud session; `sw.js`, `/ai/*` and the manifest are served by `server.js`.

## 0. START HERE — state on 28 Nov 2026 evening (newer than sections 1–10 below)

**Live app (dentagest-dz.dentagestdz.workers.dev), all deployed with the owner's OK on 28 Nov:**
- **Sourire IA removed.** The Premium feature is now **DentaGest IA**: a voice/text assistant (Gemini) that books appointments, prepares WhatsApp reminders (FR/Darja/AR), writes prescriptions from the clinic's templates (allergy alerts), records payments, crops Studio photos to 9:16 and makes before/after videos. Real data only (adapter `window.dgAgentAdapter` at the end of `index.html`). Details: section "DentaGest IA" at the bottom and `ai-agent/README.md`.
- **Prices:** Standard 2 000 DA/month, 20 000 DA/year; **Premium 6 000 DA/month, 16 000 DA/3 months, 55 000 DA/year**. Premium = 500 AI actions/month + packs (+100 = 1 200 DA, +300 = 3 000 DA, credited from `/admin` of Worker `dentagest-paiement`, or automatically by card when Chargily is on). Real AI cost per action is shown in `/admin` ("DentaGest IA — coût réel"). After 2–3 weeks, if it's ~3–4 DA/action, raise the 500 limit (`AI_MONTHLY_ACTIONS` in `ai-agent/deploy_production.py`).
- **Voice:** Gemini TTS `gemini-3.8-flash-tts`, voice "Sulafat", plain text only (any style instruction gets read aloud). Browser voice as fallback.
- **Reliability:** network timeout + one automatic retry, then a "Réessayer" card; failures are logged in KV `LICENCES` under `log:` (read with the Cloudflare KV API) — use them if the owner reports "Failed to fetch" again.
- **Back button** behaves like an app (closes overlays, then previous tab). Service worker `dg-premium-4`, `/ai/*` network-first.
- **Workers:** `dentagest-dz` (app, binding AGENT), `dentagest-ai-agent` (no public URL, secret GEMINI_API_KEY), `dentagest-paiement` (source now in `dentagest-paiement/`, rollback copy included). Preview: `dentagest-dz-preview` + `dentagest-ai-agent-preview` (`python3 ai-agent/deploy_preview.py --key-file …`). Static files can't be uploaded from the cloud session (proxy), so `sw.js` and `/ai/*` are served by `server.js` (see `WORKER_FILES` in `dentagest-dz/deploy.py`).
- **French version (`dentagest-fr`) untouched** — the owner wants the AI only in DZ.

**Marketing on 28 Nov:**
- Ad video "DentaGest IA" (72 s, 4 presenter clips made by the owner in Google Flow + real Android/iPhone/PC demo): `marketing/reels/dentagest-ia-pub-finale.mp4` (not in git), public copy on Higgsfield CloudFront (see "Pub DentaGest IA" below). Rebuild: `make_ia_ad_rec.mjs` → `make_ia_ad_gfx.cjs` → `make_ia_ad_build.py` → `make_ia_ad_final.py`.
- Published as a Reel on **Instagram** (media `18103626599543312`) and **Facebook** (post `1434772993054182_122110574949550829`) **through Windsor**.
- **Meta ad running: $5/day, 28 Nov 20:15 → 1 Dec 20:15 ($15 total, approved)**, ad set `120249305380040018` in campaign `120249249645650018`, dentists only (Advantage+ off). The old ad set `120249249646600018` was paused.
- **Retention rules** from the owner (hook in the first 3 s, precise share CTA, real dentist problems, tight edits): see the bottom of this file. Apply them to every post.

**29 Nov — custom domain and new sales page:**
- Owner's domain: **dentagestdz.com** (Cloudflare zone `0d9fef40206def6a96ea6efb1c34b520`, active, attached as a Workers custom domain to `dentagest-dz`). Sales page: **https://dentagestdz.com/decouvrir**. `www.dentagestdz.com` redirects to the bare domain. Use the bare domain in ads and in the bio.
- `/decouvrir` redesigned: dark, cinematic, scroll story. Sections: hero with a muted 6 s loop from the IA ad, the 4 problems lighting up, then 13 chapters with one simple sentence + 3 steps + a short Darija line each (accueil, agenda, rappels, attente, dossier, ordonnances, caisse/devis, stats, Studio, cabinet, hors connexion, guide, DentaGest IA). Then the 72 s ad (loaded on click), devices, Standard/Premium prices, FAQ. On desktop one sticky phone changes screen with each chapter.
- Facts checked in `index.html`: Studio 142 templates (11 in Standard, rest Premium), 18 prescription templates, the trial covers Standard only, Premium = 500 AI actions/month + packs.
- Screens: `node marketing/shot_landing.js` (local, demo data) + frames of the IA ad (`ia-*.webp`). Videos on Higgsfield CloudFront (ids in `build_landing.py`). Build: `python3 dentagest-dz/landing/build_landing.py`, then deploy (owner's OK).
- The Darija lines and the Arabic CTA need a native read.
- **Redirect (owner's request):** on `dentagestdz.com`, a plain `/` goes to `/decouvrir` (302) unless the visitor has the cookie `dg_app=1`. The Worker sets that cookie whenever it serves the app, so anyone who has opened the app once goes straight to it. Any query (`/?src=lp`, `/?src=ad`, `/?src=login`) opens the app. `www.dentagestdz.com` → 301 to the bare domain (app data is stored per address). workers.dev is unchanged. Code: top of `fetch` in `server.js`.
- Installed app: manifest now has `"id": "./"` (same identity as before) and `start_url` `./?src=pwa`, so it never hits the redirect. The manifest is served by `server.js` (module `manifest.txt` in `WORKER_FILES`), because static assets can't be uploaded from the cloud session.
- The landing header has "Déjà inscrit ? Ouvrir l’app" ("Connexion" on phones), and the footer has a link too.
- **LIVE since 29 Nov (owner's OK):** new /decouvrir + redirect deployed; `www.dentagestdz.com` attached as a Workers custom domain (DNS record created by Cloudflare). Checked from workers.dev: live page == build, app sets `dg_app`, manifest/sw/prelogin OK. dentagestdz.com itself and CloudFront can't be reached from the cloud session (proxy), so the owner checks those on a phone.

**29 Nov — publishing moved to Windsor (Metricool blocked by its plan limit):**
- Calendar: `marketing/windsor_calendar.json` (Algiers time, 10:05 Reel / 18:05 carousel; 3 Dec 13:05 giveaway reminder, Instagram only). 29 Nov–3 Dec = new content; from 4 Dec = the old Metricool posts.
- Scheduled tasks fire into this session at 10:05 (`trig_01YEtEzuM4F1som1AbxV81ja`), 18:05 (`trig_01KUtbLvUUBiFFq4SXURNYxG`) and 3 Dec 13:05 (`trig_01MofRdvJbUP33Ly2S9wATws`); the daily ones disable themselves after 16 Dec. **Publication via Windsor**, per slot:
  1. Find today's slot at this time with `status` todo.
  2. `source: metricool`: read the post (getScheduledPosts, its date). If a provider is already PUBLISHED, set `status: skipped`. Otherwise use its text, media and firstCommentText.
  3. Instagram (account 17841430174265201): video → `create_video_post` (share_to_feed true; pass `thumb_offset` from the slot when present = cover frame in ms); carousel → `create_carousel_post` (image_urls); image → `create_image_post`. Then `create_comment` on the new media_id with the first comment.
  4. Facebook (Page 1434772993054182): video → `create_reel` (description); carousel → `create_multi_photo_post`; image → `create_photo_post`. In the text, replace « lien dans la bio » with « 👉 dentagestdz.com ».
  5. Write the media ids and `status: done` (or the error) into the slot, then commit and push.
- New Reels (4, owner's AI presenter clips + real app screens + dentagestdz.com end card, caption says « Vidéo réalisée avec l’IA »): `marketing/make_presenter_reels.py` (+ `presenter_gfx.cjs`, `music_bed.js`), files on Higgsfield CloudFront. New carousels (5) in `carousels2.json` (series windsor-dec); public JPEGs in `marketing/publish/` served by raw.githubusercontent.com (the repo is public).
- Metricool: the 10 replaced posts of 29 Nov–3 Dec (incl. the outdated Sourire IA Reel) were set to **draft**, not deleted.
- Ads: page-promotion ad `120249214367230018` now links to dentagestdz.com/decouvrir?src=ad. The 2 paused IG-post ads (`120249228448000018`, `120249235885590018`) can't be edited by API (no object_story_spec); the old workers.dev link still works. On 29 Nov the only active ad was an IG-app boost (`120249306149620018`, "Elle a juste parlé…"); the DentaGest IA ad campaign was paused (not by Claude).

**29 Nov — new prices + creator promo codes (LIVE since 29 Nov, owner's OK; both Workers deployed and checked):**
- Standard 2 000 / **5 400 (3 mois, new)** / 20 000 DA. Premium **7 000 / 19 000 / 70 000 DA** (was 6 000 / 16 000 / 55 000). Packs unchanged.
- Creator codes: dentist gets −10 % Standard / −5 % Premium on the 1st subscription; creator commission 400 / 1 100 / 4 000 (Standard) and 1 200 / 3 000 / 10 000 DA (Premium, yearly paid 5 000 + 5 000 after 90 days). Details: `dentagest-paiement/README.md`. App: `PROMO`, `promoApply`, `promoPrice` in index.html; landing passes `?ref=` to the app.
- Math behind it (owner's request, 1 $ = 270 DA, AI ≈ 8.4 DA/action measured on 6 test actions): every plan stays profitable with a creator, even a heavy AI user (500 actions/month).
- Creator page `/createur?c=CODE&k=…` (link from /admin → Créateurs → « Lien privé créateur »): trials, sales with the amount the dentist paid, total earned, paid, still owed, due later, and every payment. The paiement Worker can't be reached from the cloud session (proxy), so test it from a browser.
- Deploy order: `python3 dentagest-paiement/deploy.py` first (the app calls `/promo`), then `python3 dentagest-dz/deploy.py`. Rollback: `worker.live-2026-11-29.js`.

- **Licence créateur** (owner's request, 29 Nov; LIVE, agent + paiement deployed and checked): /admin → « Licence créateur », 0 DA, all Premium for 1 month, DentaGest IA capped at 10 actions in total (`iaq:` in KV, read by the agent). Removed automatically when the device pays a real plan. Creator payouts weekly or monthly (`freq` on the creator code).

**Open problems / next steps:**
1. **Metricool hit its plan limit** ("You have reached your Metricool account limit"): scheduled posts from 29 Nov to 16 Dec will likely fail. Either the owner upgrades Metricool, or publish them through Windsor (`instagram` create_video_post / create_carousel_post, `facebook_organic` create_reel / create_multi_photo_post) — ask the owner which.
2. **Check the ad's audience** around 30 Nov (spend by age, followers, trials); keep the money on dentists, not 55+.
3. **Rotate the Gemini API key** (it was pasted in chat): owner creates a new key in Google AI Studio, then `python3 ai-agent/deploy_production.py --key-file <file>` (and the preview script).
4. **GitHub push was refused (403) from 28 Nov** — the owner must reconnect GitHub at claude.ai/connect-github; local commits on branch `ccr-e34aa358-lky015` must then be pushed.
5. The owner's new custom domain is still unknown (its QR code goes through scanned.page). Ask for the domain; the AI already works on any domain.
6. Optional: a ~45 s version of the ad without the PC part; regenerate presenter clip 3 (green scrubs) if the owner wants.

## 1. The product

DentaGest DZ is a dental practice app for Algerian dentists (French UI). It's a single-file web app
(`dentagest-dz/index.html`, about 650 KB) served by a Cloudflare Worker, installable as an app on
Android, iPhone and PC, and it works offline (data on the device).

Features:
- agenda
- WhatsApp reminders
- patient file with dental chart and alerts
- prescriptions (18 templates) and certificates
- cash register, receipts and quotes
- statistics
- waiting room
- Studio vidéo (120 before/after reel templates), Studio photo, Sourire IA (Premium)
- Cloud du cabinet: multi-dentist practice
  - the owner sees everything, including the Cabinet tab with a per-dentist report
  - dentists see their own agenda and cash
  - assistants have adjustable rights
- Studio vidéo, added and deployed 23 Nov:
  - **Photo framing:** "Recadrer" button on each photo, a two-step crop screen (avant, then après with the avant in transparency), "Cadrage des photos" row (Auto / Photo entière / À la main). Auto centres the smile and gives the after photo the same tooth size and place. Code: search `rlApplyFr` / `rlcSheet` (originals in `RL.ph`; `RL.src` is the audio source, don't reuse it).
  - **18 "Motion · Nouveau" templates** (Premium, shown first): Flash, Rideau, Mosaïque, Attendez la fin, POV, Contour, Deux visages, Diagonale, Fenêtre, Proportions, Viseur, Loupe, Pixels, Étincelles, Galerie 3D, Portfolio, Bilan, Écran. Code: `MO_TPL`. Studio now has 138 templates.
- 13-step **usage guide in French and Arabic** (added 22 Nov):
  - opens after the clinic setup
  - Home card until it has been seen
  - Paramètres → Guide d’utilisation
  - code: search `GUIDE` / `guideOpen` in `index.html`

Price: 7-day free trial, then 2 000 DA/month or 20 000 DA/year.
The "WhatsApp AI assistant" stays marked "coming soon".

## 2. Code and deploy

| Item | Value |
|---|---|
| Repo / branch | `houssemch067/Hhou067`, branch `ccr-e34aa358-lky015` |
| App page | `dentagest-dz/index.html` (deployed as module `app-index.html`) |
| Worker code | `dentagest-dz/server.js` (API `/api/*` + serves the page) |
| Android install page | `dentagest-dz/installer-android.html` |
| Static files | `dentagest-dz/public/` (fonts, icons, vendor/jspdf, demo photos, sw.js, manifest) |
| DB migration | `dentagest-dz/schema-migration.sql` |
| Live URL | https://dentagest-dz.dentagestdz.workers.dev |
| Cloudflare account | `e78b872a8a559dab72f13f4ad15100f5`, Worker `dentagest-dz` |
| Bindings | ASSETS (static), DB = D1 `dentagest-prod` (`45d65d60-25b3-48d1-a3bf-a57ead7b1f62`), PEPPER (secret) |
| Payments / admin | separate Worker `dentagest-paiement` (`/admin`, code known by the owner) |

**Deploy:**
1. Run `python3 dentagest-dz/deploy.py --check`. It's read-only and says whether live == `index.html`.
2. Then run `python3 dentagest-dz/deploy.py`. It uploads only the page module and keeps the DB, assets and secrets.

Always ask the owner before deploying live. After a deploy, verify:
- the live page matches
- `/api/prelogin` still answers for the owner's account
- static files return 200

Cloudflare API calls are authenticated by the session proxy (no token in the repo).
The preview and test Workers were deleted on the owner's request.

**Testing:** Playwright + Chromium are pre-installed. Serve `dentagest-dz/` through `page.route` on a
fake host, as in `marketing/capture2.js`.
- To skip the install pop-up, set `sessionStorage.dg_install_skip='1'`.
- Never complete the clinic setup against the *live* site: it registers a trial.

## 3. Instagram and content

| Item | Value |
|---|---|
| Account | @dentagest_dz (IG id `17841430174265201`), about 244 followers on 22 Nov |
| Facebook Page | DentaGest Dz (`1434772993054182`) |
| Bio | "🦷 Logiciel pour dentistes 🇩🇿 / 📅 Agenda · Rappels WhatsApp · Ordonnances · Caisse / 👥 Multi-dentistes · Hors connexion / 🎁 7 jours gratuits ↓", plus a link to the site |
| Scheduler | Metricool, blogId `8277996`, timezone `Africa/Algiers` |
| Analytics | Windsor.ai: connectors `instagram` and `facebook` (trial, 30 days, no `force_refresh`) |
| Media hosting | Higgsfield `media_upload` → PUT → `media_confirm` gives public CloudFront URLs, which Metricool accepts |

**Rules learned:**
- Captions in French, Darija for the giveaway, and hashtags aimed at dentists, never patients.
- Post at 10:00 and 18:00. The audit found the best slots are Wed–Fri at 10:00.
- Every scheduled post has a `firstCommentText`:
  - a question on Reels
  - a "➕ Bonus" tip on carousels
- A published caption can't be edited through the API. Post a first comment instead (Windsor `instagram` `create_comment`).

**Calendar, 22 Nov – 6 Dec (Metricool, auto-publish):**
- **10:00:** a feature Reel each day (11 s; generator `marketing/make_reels.js` + `reels.json`).
  - 22 Nov: accueil (home screen)
  - 23 Nov: rappels (reminders)
  - 24 Nov: ordonnance (prescriptions)
  - 25 Nov: agenda
  - 26 Nov: caisse (cash register)
  - 27 Nov: cabinet ★ boost
  - 28 Nov: patient file
  - 29 Nov: studio
  - 30 Nov: attente (waiting room)
  - 1 Dec: devis (quotes)
  - 2 Dec: sourire IA ★ boost
  - 3 Dec: stats
  - 4 Dec: offline
  - 5 Dec: assistante
  - 6 Dec: prix (price)
- **18:00:** a tips carousel each day (6 slides; `marketing/make_carousels.js` + `carousels.json`).
  - 22 Nov at 18:00 is the per-dentist report Reel instead.
  - On 6 Dec, the **guide Reel** ("Le guide existe aussi en arabe") replaces the FAQ carousel.
- **Giveaway:**
  - Posted 22 Nov at 11:51 (IG media `18320228818304947`, https://www.instagram.com/p/DgCoZfiisbF/).
  - Reminder post on 3 Dec at 13:00.
  - The big update Reel went out on 22 Nov at 02:40 (IG media `18085843973717848`).

**23 Nov update.**
- **Reel opening (v2):** the 22 Nov Reels lost 80–86% of viewers in the first 3 s, with an average watch time of 2–3 s.
  - The cause was the old opening: 2.1 s of white text on black. That version is kept as `marketing/reel-v1.html`.
  - `marketing/reel.html` now shows the app on the phone from frame 0 (with a slight zoom) and the hook as captions above it.
  - All 14 Reels from 24 Nov to 6 Dec were re-rendered and swapped in Metricool. Captions, times and first comments are unchanged.
  - On 29 Nov, compare the skip rate with the 22 Nov Reels.
- **A post this session did not create:** Fri 27 Nov at 12:00, a Reel "🚀 Nouvelle mise à jour… 26 modèles vidéo animés…".
  - It was added in Metricool on 23 Nov at 01:57 with a $10 Metricool boost.
  - It uses patient-oriented hashtags (#sourire #smilemakeover) and is marked AI-generated.
  - Check with the owner before changing it. Its boost doesn't use the Dentistes & cabinets audience.
- **Facebook connected in Metricool (23 Nov).** Before this, posts were Instagram-only, so the Page published nothing.
  - The owner connected the Page **DentaGest Dz** (`1434772993054182`, the same Page the ads use).
  - All 27 pending posts (24 Nov – 6 Dec) now go to Instagram **and** Facebook: `providers` = instagram + facebook, `facebookData.type` REEL or POST. Times, captions, media and first comments are unchanged.
  - Exceptions, left Instagram-only: the 3 Dec giveaway reminder (the rules say share on Instagram) and the unknown 27 Nov 12:00 post above.
  - New posts must include both providers.
  - Captions say "lien dans la bio", which only makes sense on Instagram. Put the site link on the Page (button and About section).

## 4. Giveaway: 1-year subscription (worth 20 000 DA)

- **Rules (French + Darija):**
  1. follow @dentagest_dz
  2. share the post in Story, tagging @dentagest_dz
  3. tag 3 dentist colleagues in the comments
- **Conditions:** open to dental surgeons practising in Algeria; one winner; "not organised or sponsored by Instagram".
- **Dates:** ends Sun 6 Dec at 23:59. Draw Mon 7 Dec, with the result announced in Story.
- **Draw method:**
  1. Read the post's comments.
  2. Keep accounts that tagged 3 or more people.
  3. Remove duplicates and @dentagest_dz itself.
  4. Draw at random, and show the owner the full eligible list and the seed.
  5. The owner checks the winner's Story share; only they can see Story mentions.
  6. The owner gives the winner a 1-year licence from the admin page.
- **To prepare:** a winner Story (French + Darija) and a DM. Nothing gets posted without the owner's OK.

## 5. Meta ads (account `691091091354423`, USD)

**Running now:**
- Campaign "Boost Reels – Dentistes DZ" `120249198804100018`.
- Ad set "Dentistes & cabinets DZ · Instagram · 25-55" `120249198804810018`:
  - $3/day
  - ends 6 Dec at 23:59
  - optimisation POST_ENGAGEMENT, ON_POST
  - Advantage+ audience OFF
- Ads:
  - `120249198820920018`: the update Reel
  - `120249201905340018`: the giveaway post
- Ads are created from an IG post with creative
  `{source_instagram_media_id, object_id: 1434772993054182, instagram_user_id: 17841430174265201}`.

**Audience since 23 Nov (about 23 500–27 600 people), ad set renamed "Dentistes & cabinets DZ · FB+IG · 25-60":**
- Why it changed: the 22 Nov audience (job titles AND industry, Instagram only) was about 1 000 people in reality. Few Algerian dentists fill in their job on Facebook. It spent only $0.49 on day one.
- Algeria, ages 25–60, **Facebook + Instagram** (FB feed, story, reels; IG stream, reels, explore, story). `video_feeds` is refused by the API (deprecated).
- `flexible_spec` with 2 layers (AND):
- **Layer 1, dental signal (any):** interest Dental school `6003382042002`; job titles Dentist `108768179146852`, Dentist/Orthodontist `117785311602404`, Orthodontist `783786835008288`; studies Dentistry `108158462546495`, BDS Dentistry `200504049960954`
- **Layer 2, runs a practice (any):** behaviours "Administrateurs de Pages Santé et beauté" `6020568271383`, "Administrateurs de Page professionnelle" `6020530281783`; or the same job titles or studies
- Same audience applied on 23 Nov to the owner's Facebook Page promotion "[23/11/2026] Promotion de www.fb.com/61596524886587" (ad set `120249214367240018`, ends 26 Nov; it had Advantage+ on, now off).
- On 23 Nov the boost campaign `120249159405490018` ("Chères confrères") was found **active again** with no targeting (everyone 18–65). Meta refuses to edit Instagram-app boosts through the API, so it was paused again.
- Estimates tested: layer 1 alone ≈ 390–450k (too broad, includes patients and students); layer 2 with health page admins only ≈ 10–12k; adding small business owners `6002714898572` and all page admins `6015683810783` ≈ 175–205k.

**Paused (keep paused):**
- 6 old Instagram-app boosts with no targeting. They brought in young and off-target followers.
  - Campaigns `120249110363770018`, `120249123639280018`, `120249125984210018`, `120249148488370018`, `120249159405490018`, `120249197121220018`.
  - Pause at **campaign** level; Meta refuses ad-set level for these.
- The 2 "Promotion du site web" campaigns: ad sets `120249148832740018` and `120249149024940018`.

**Lessons:**
- Never use Advantage+ audience for this niche.
- Meta removed most dental interests. Windsor `search_targeting` hides result IDs, so look up IDs with Higgsfield `meta_ads_read` → card `meta_targeting`.
  - That connection is bound to another ad account, `act_2128344177799262`. It's used only for searches and reach estimates.
- Ads never reach under-18s. Young followers come from organic Explore reach (the humour Reels).
- Starting an ad or raising a budget returns a confirmation token. Always get the owner's explicit OK on the amount first.

**Audience review on 24 Nov (the owner said "do whatever you see fits"):**
- The broad boosts of 19–21 Nov (no targeting, about $85) brought **231 followers** and about 22 trials. About half their spend went to people aged 55–65+ (cheap engagement and accidental clicks, not dentists).
- Followers: 75 % aged 25–54, spread over about 45 Algerian cities, which looks like professionals.
- The narrow two-layer audience (22–24 Nov) could not spend: $4.47 in 2 days, 4 followers.
- Decision: **"Dentaire large" = Algeria, 25–54, FB+IG, layer 1 only** (Dental school interest, dentist/orthodontist job titles, dentistry studies), Advantage+ **off**. Advantage+ was rejected because it forces age_max 65 and drifts to 55+.
- Applied to the Reels boost ad set `120249198804810018` (renamed "Dentaire large DZ · FB+IG · 25-54", still $3/day) and to the special boost ad set `120249235784200018`.
- The website ad `120249228379010018` keeps the narrow 2-layer audience as a comparison point; compare cost per trial on Friday 28 Nov.

**All ads now lead to /decouvrir (24 Nov, owner's request):**
- Facebook page promotion `120249214367230018` (ends 26 Nov): link changed to /decouvrir?src=ad.
- Boost Reels campaign `120249198804100018` ($3/day, ON_POST engagement, can't carry a link): **paused**. Its giveaway post now runs as ad `120249235885590018` ("Giveaway 1 an → /decouvrir") in the website ad set `120249228379010018`, which stays at $5/day and holds both the update Reel and the giveaway.
- The special boost was moved into the traffic campaign "Site – Essai gratuit": ad set `120249235881250018` ("Spécial nouveautés → /decouvrir · Dentaire large DZ · 25-54", $5/day, ends 29 Nov 07:20). The engagement campaign `120249235782490018` was archived. The 25 Nov 07:10 scheduled task creates the ad with a LEARN_MORE button to /decouvrir?src=ad and enables the ad set.
- Old "Promotion du site web" ads (18 Nov) pointing to the app home page stay paused.
- Spend from 25 to 29 Nov: about $10/day (website ad $5 + special $5).

**Special Reel boost, first version, replaced by the traffic ad set above (approved by the owner on 24 Nov: $5/day for 4 days, $20 in total):**
- Campaign "Boost Spécial Nouveautés – Dentistes DZ (25–29 nov)" `120249235782490018` (OUTCOME_ENGAGEMENT)
- Ad set `120249235784200018`, a copy of the dentist ad set (same targeting, Advantage+ off), $5/day, ends 29 Nov 07:20
- Created paused. On 25 Nov at 07:10, a scheduled task creates the ad from the IG post (Reel "Ce post a pris 10 secondes", Metricool 440251458) and enables it.

**Upcoming boosts:**
- On **27 Nov** (Cabinet Reel) and **2 Dec** (Sourire IA Reel), after it publishes at 10:00:
  1. Find its IG media ID (Windsor `instagram`, field `media_id`).
  2. Create an ad in ad set `120249198804810018`.
  3. Ask the owner whether to raise the budget or keep $3/day.

**Instagram follower boost (25 Nov, the owner's goal: "more dentists"):**
- Campaign "Abonnés dentistes – Boost Reels Instagram" `120249249645650018`, objective OUTCOME_ENGAGEMENT.
- Ad set `120249249646600018`: $5/day (the special Reel budget the owner approved), ends 29 Nov 07:20, Dentaire large DZ 25-54, IG+FB, Advantage+ off.
- Ad `120249249675820018`: the special Reel. **Live since 25 Nov ≈ 11:10.**
- Meta now refuses Instagram-Reel imports (`create_ad_video` with source_instagram_media_id gives "(#222) Video not visible") and can't fetch CloudFront images. **Working method:**
  1. `create_ad_video` with the CloudFront **video_url** (that works).
  2. `create_ad` with video_id, page_id, instagram_user_id and the thumbnail `https://dentagest-dz.dentagestdz.workers.dev/demo/sourire-3.jpg`.
- The 27 Nov full-demo boost ($10/day × 3, approved) was moved to this method and this campaign. Scheduled task at 18:15.
- The traffic ad set `120249235881250018` (special → /decouvrir) stays paused, with no ad.

### Diagnosis of 25 Nov: "the accounts are doing badly"
- **Instagram account reach:** 16 000–24 000/day on 19–21 Nov, then 460–1 400/day from 22 Nov.
  - About 95 % of the earlier reach came from the broad paid boosts of Instagram posts (≈ $88 over 17–21 Nov). They were paused on 22 Nov; since then the ads are traffic ads (website and Facebook page), which don't add reach or followers to the Instagram account.
  - Organic reach per post was always small: 75–160.
- **Organic reach per post fell** from ≈ 100 to 3–50 after 22 Nov, when posting went to 4–6 posts a day. Each post cut into the others' distribution.
- **Watch time:** the owner's own Reels (real person, Darija, POV humour) lose 55–65 % of viewers in the first 3 s and are watched 5–12 s. The generated Reels (screens and text) lose 80–90 % and are watched about 2.5 s.
- **Fix applied:** at most about 2 posts a day (07:00 Reel, 15:10 carousel, 20:30 clip on some days). Sixteen posts (10:00 feature Reels and 18:00 tips carousels) moved, not deleted, to 7–16 Dec at 10:00 and 18:00. The owner refused to move the 29 Nov 07:00 Reel ("Le même sourire…"), so it stays.
- **Next:** organic content filmed by the owner (selfie, Darija) works better than generated screens. To grow followers, part of the budget must go back to boosting Instagram posts (engagement or profile visits) with the "Dentaire large 25-54" audience. The owner must OK any change of budget or objective.

### State at the end of the session (28 Nov 2026, ~15:00 Algiers)
- **Running ads:**
  - "Abonnés dentistes" follower boost (ad `120249249675820018`, $5/day, ends 29 Nov 07:20). Its text now starts with "🦷 Réservé aux chirurgiens-dentistes et cabinets dentaires en Algérie".
  - Website ad "Site – Essai gratuit" (ad set `120249228379010018`, $5/day): update Reel + giveaway, button to /decouvrir.
- **Full-demo boost ($10/day × 3, approved on 25 Nov): NOT launched.** The scheduled task fired late (28 Nov). On 28 Nov the owner **refused** the creation calls (`create_ad_video`, `create_adset`) and asked to stop. Don't relaunch without a new explicit OK. If he says yes: method in "Instagram follower boost" above (video_url → ad set in campaign `120249249645650018` → video_id ad + workers.dev thumbnail).
- **Obsolete scheduled task:** "Prepare boost: Cabinet Reel (27 Nov)" fired late. The Cabinet Reel moved to 9 Dec and the "Boost Reels" campaign is paused, so nothing was done.
- **Open with the owner:**
  - Lead form with qualifying questions ("Réservé aux professionnels dentaires": profile, city, number of practitioners, WhatsApp). Suggested by the owner's other assistant; not built, needs budget and objective OK.
  - Realistic AI videos: Higgsfield has 2.5 credits (not enough). OpenArt is not connected. OpenAI Sora is possible via API key (request_credential form) + a budget.
  - Owner-filmed selfie Reels in Darija perform best (see the 25 Nov diagnosis).
- **Content plan:** scheduled in Metricool until 16 Dec, about 2 posts a day (07:00 Reel, 15:10 carousel, some 20:30 demo clips; moved items at 10:00 and 18:00 on 7–16 Dec).
- **Scheduled tasks still pending.** They send into the OLD session `session_01PWNvVHu2s1hKEEHdCGNfKD`; a new session doesn't get them. Recreate them there if needed.
  - **29 Nov 20:00 — weekly Instagram review** (`trig_01QrB4wDPJn3KHFAsppfoxkW`).
  - **2 Dec 10:30 — prepare the Sourire IA Reel boost** (`trig_013DaytYu67F1CwTGgt8en1J`). Outdated: it targets the paused ad set `120249198804810018` and the import method, which no longer works. Use the follower-boost method and get the owner's OK on the amount.
  - **7 Dec 10:00 — giveaway draw** (`trig_01FFsdLqm4WWZ6Q2ZrhninSP`).
  - Hourly "Hot leads to HubSpot" routine (`trig_01P9HMv5pgFyVAhrGBVk5ckV`, separate sessions): last run failed with "usage limit reached".
- **Still waiting on the owner:** Chargily live key (auto-entrepreneur card), Polar org id + checkout links (France), Meta advertiser verification, Facebook Page link to /decouvrir (button + About section).

## 6. Reports and check-ins

- Performance report (Claude Docs): https://claude.ai/artifact/PFNhxLkEGYANimWFQuPiLY
  - $85.70 spent on the old untargeted ads, 274k impressions.
  - The Reels' average skip rate was 61%.
- **Check-ins scheduled from the old session.** They fire into *that* session, not a new one:
  - 27 Nov at 10:30: Cabinet boost (`trig_015biedohHPC3T5uVAUfofZM`)
  - 29 Nov at 20:00: weekly review (`trig_01QrB4wDPJn3KHFAsppfoxkW`)
  - 2 Dec at 10:30: Sourire IA boost (`trig_013DaytYu67F1CwTGgt8en1J`)
  - 7 Dec at 10:00: giveaway draw (`trig_01FFsdLqm4WWZ6Q2ZrhninSP`)
  - If you work from a new session, do these tasks there on those dates (or recreate the reminders).

## 7. Owner's open to-dos

- [ ] Pin the giveaway post to the profile.
- [ ] Remove the young / off-target followers by hand.
- [ ] Have a native Arabic speaker read the 13 Arabic guide steps.
- [ ] Reply to comments within the first hour after each post. Share posts to Story.
- [ ] 7 Dec: check the winner's Story share and give them the 1-year licence.

## 8. Marketing tools (`marketing/`)

| File | What it does |
|---|---|
| `reel.html` + `make_reels.js` + `reels.json` | 11 s vertical Reels: hook → phone with app screenshot → CTA. Music comes from the app's own generator (`rlMusic`). `node make_reels.js video <id>`; `node make_reels.js preview` for a contact sheet. |
| `carousel.html` + `make_carousels.js` + `carousels.json` | 6-slide tips carousels (1080×1350), black and gold |
| `viral.html` + `make_viral.js` + `viral.json` | "viral format" Reels, posted at **07:00** (25 Nov – 1 Dec, Metricool ids 440032287, 440034005/152/340/588/789, 440035031). Text reels (phrases, quiz, POV, VS) plus Studio before/after demos with a hook and an end card. `node make_viral.js <id>` |
| `carousel2.html` + `make_carousels2.js` + `carousels2.json` | new "inspiring + selling" carousels (cover, statement, big number, before/after columns, phone with a real app screenshot, list, quote, CTA; 7 themes). 8 posted daily at **15:10**, 24 Nov – 1 Dec (Metricool 440332980, 440336365, 440336771, 440337112, 440339791, 440340468, 440340762, 440341079). `node make_carousels2.js [id]` |
| `make_demo_full.mjs` + `make_demo_clips.mjs` + `local_worker.mjs` | live screen-recorded demos (Chrome screencast). The real Worker runs locally on an in-memory database, so the Cloud du cabinet works without touching production. Full demo (2 min 30) scheduled **27 Nov 18:00** (Metricool 441048481); boost approved on 25 Nov: **$10/day for 3 days ($30)**, created and enabled by the 18:15 scheduled task (new ad set copied from `120249235881250018`, LEARN_MORE button to /decouvrir). Clips with different examples at **20:30**: team 28 Nov (441048552), allergy 29 Nov (441048593), quote and instalments 30 Nov (441048642). The 27 Nov 18:00 assistant carousel moved to 20:30. Case photos in `reels/cas/` (git-ignored). |
| `gw.html` + `make_gw.js` | giveaway slides in French + Darija (Cairo Arabic font in `fonts/`) |
| `capture2.js`, `shot_guide.js` | app screenshots in `shots/` (390×844 @3x, demo data) |

Outputs (`reels/`, `carousels/`, `giveaway/`, wav, mp4) are git-ignored.
To publish: upload to Higgsfield, then `createScheduledPost` or `updateScheduledPost` in Metricool.

## 9. DentaGest France (`dentagest-fr/`, live since 23 Nov)

- **URL:** https://dentagest-fr.dentagestdz.workers.dev (Worker `dentagest-fr`, same Cloudflare account). A custom domain is still to choose.
- **Generated, never edited by hand:** `python3 dentagest-fr/build.py` builds `dentagest-fr/index.html` from `dentagest-dz/index.html`.
  - Every rule must match exactly, so a DZ change that breaks a rule stops the build.
  - Settings live in `dentagest-fr/config.json`: fees, medicine brands, Lemon Squeezy links, store id, public key.
  - Differences from DZ:
    - "DentaGest", prices in € (29 €/mois, 290 €/an), French fees (indicative) and medicine brands (Advil, Nurofen, Dafalgan, Lamaline, Izalgi…)
    - "N° RPPS", +33 numbers, French demo data
    - no Arabic guide
    - **no Cloud du cabinet** (patient data online needs an HDS-certified host in France)
    - **no Sourire IA** (it runs on the Algerian payment server)
- **Deploy:** `python3 dentagest-fr/deploy-fr.py` (it rebuilds first; ask the owner). `--check` compares live with the build.
  - No Workers Assets: fonts, icons, demo photos and jsPDF come from the DZ Worker through the service binding `DZ`.
  - The asset upload is refused through this environment's proxy, which replaces the upload token.
- **Payments: Polar** (polar.sh). Lemon Squeezy closed to new sign-ups on 23 Nov 2026 and shuts down in March 2027.
  - Polar is the merchant of record and handles EU VAT. Customers pay by card, Apple Pay or Google Pay; PayPal is not offered.
  - Payouts go through Stripe Connect Express, and Algeria is on Polar's payout list.
  - Flow:
    1. The dentist pays on the Polar checkout. The link carries `reference_id` = device code.
    2. The licence key is in the confirmation e-mail and in the Polar customer portal.
    3. `server-fr.js` `/api/lic/activate` calls Polar's public customer-portal licence API, limited to `ORG_ID`, and returns an activation code. The code is signed with the French key, valid 35 days, and has the same format as DZ (`licVerify`).
    4. The app renews it silently while the subscription is active (`lsAuto`, `/api/lic/refresh` = Polar validate with the activation id).
  - The private key is the Worker secret `LIC_PRIV`. It is not in the repo; to rotate it, generate a new pair, `--set-key`, put the public key in config.json, then rebuild and deploy.
- **To finish (owner):**
  1. Create a Polar account and organization, connect the payout account (Stripe Connect Express), and do identity checks.
  2. Create 2 subscription products: 29 €/month and 290 €/year.
  3. Add the benefit "License keys" to both, with an activation limit of 3.
  4. Send the organization id and the 2 checkout links. They go into `config.json` (`org_id`, `checkout`), then deploy.
  - Until then the app shows "Paiement en ligne bientôt disponible", activation answers "pas encore ouvert", and the 7-day trial works.
- **Medicine list:** have a French dentist check it before selling.

## 10. Sales funnel (live since 24 Nov)

- **Sales page:** https://dentagest-dz.dentagestdz.workers.dev/decouvrir
  - Source is `dentagest-dz/landing/decouvrir.src.html`; build it with `python3 dentagest-dz/landing/build_landing.py`, which inlines the screenshots.
  - Every "Essayer" button opens the app with `?src=lp` (the ad uses `?src=ad`).
  - The Instagram bio links to this page (done by the owner on 24 Nov).
- **Optional WhatsApp at sign-up:** the app sends `/api/lead` (no patient data), stored in the D1 table `leads`.
  - The owner's private follow-up page is `/suivi?k=<LEADS_KEY>`. LEADS_KEY is a Worker secret, set with `deploy.py --set-secret`; the owner has the link.
- **Subscription screen:** BaridiMob is the main method while Chargily is off. Card payment returns automatically when `CHARGILY_SECRET` is set on the `dentagest-paiement` Worker and `CHARGILY_MODE=live`.
  - The owner is getting a carte auto-entrepreneur on anae.dz (020000, digital services).
- **Ad "Site – Essai gratuit – Dentistes DZ":**
  - campaign `120249228378570018`, ad set `120249228379010018`, ad `120249228448000018`
  - OUTCOME_TRAFFIC, LINK_CLICKS, **$5/day** (approved by the owner on 24 Nov)
  - same dentist audience as section 5 (FB+IG, 25–60, Advantage+ off)
  - creative: the update Reel with a LEARN_MORE button to /decouvrir?src=ad
  - Meta can't fetch images from the Higgsfield CloudFront host (`create_ad` image_url fails), and the Windsor upload host is blocked by the proxy, so ads use IG posts as creative.
- **Trial data:** the `LICENCES` KV of `dentagest-paiement` has `trial:<device>` = start date. There were 22 trials by 24 Nov, 12 of them on 21 Nov. Sales are `sale:*`; the only one is the owner's own device.

## DentaGest IA (assistant Gemini), état au 28 nov. 2026
- **DZ uniquement** (pas dans dentagest-fr, à la demande du propriétaire). Détails : `ai-agent/README.md`.
- Préversion en ligne : https://dentagest-dz-preview.dentagestdz.workers.dev (Workers `dentagest-dz-preview` + `dentagest-ai-agent-preview`, secret GEMINI_API_KEY posé). Testée : RDV, rappel WhatsApp darja, ordonnance (alerte allergie), Caisse, recadrage 9:16, vidéo avant/après, annulation.
- **Production NON déployée.** À faire après accord : déployer `dentagest-ai-agent` (REQUIRE_LICENSE=1) puis ajouter le binding `AGENT` dans `deploy.py` et déployer l'app.
- Le propriétaire doit **régénérer la clé Gemini** (elle a été collée dans le chat).
- Nouveau domaine : inconnu (le QR passe par scanned.page, bloqué ici) ; à demander au propriétaire.

### Tarifs Premium et quota IA (en ligne depuis le 28 nov.)
- Premium : 6 000 DA/mois, 16 000 DA/3 mois (`p3`), 55 000 DA/an. Standard inchangé (2 000 / 20 000).
- Sourire IA retiré de l'app ; DentaGest IA = l'avantage Premium.
- Quota : 500 actions/mois par licence Premium + packs `ia100` (+100, 1 200 DA) et `ia300` (+300, 3 000 DA), sans expiration.
  Plafond caché : 3,5 appels Gemini par action (coût max ≈ 3 500 DA/mois par cabinet au tarif haut ; coût réel visible dans /admin (compteurs `iau:`)).
- Compteurs dans le KV `LICENCES` (partagé) : `ia:`, `iac:`, `iax:`. Packs crédités depuis /admin du Worker `dentagest-paiement`.
- Source du Worker de paiement maintenant dans `dentagest-paiement/` (+ copie de la version en ligne pour retour arrière).
- Mise en ligne (avec accord) : 1) `python3 dentagest-paiement/deploy.py` 2) agent `dentagest-ai-agent` (wrangler deploy + secret) 3) binding AGENT dans `dentagest-dz/deploy.py` puis déploiement de l'app.

### EN PRODUCTION depuis le 28 nov. 2026 (accord du propriétaire)
- Workers déployés : `dentagest-ai-agent` (sans workers.dev, joignable seulement via l'app), `dentagest-paiement` (prix + packs + panneau coût), `dentagest-dz` (binding AGENT).
- Voix : Gemini TTS `gemini-3.8-flash-tts`, voix « Sulafat » (variables GEMINI_TTS_MODEL / GEMINI_TTS_VOICE), repli voix du navigateur. ≈ 1,5 DA par réponse lue, ne consomme pas d'action (plafond 2 lectures par action).
- `sw.js` et `/ai/*` sont servis par server.js (modules texte) : le proxy de la session bloque l'upload d'assets Cloudflare. Voir WORKER_FILES dans `dentagest-dz/deploy.py`.
- Les requêtes /api/agent/* de même origine (y compris un domaine personnalisé) passent : server.js retire l'en-tête Origin.
- À faire : le propriétaire régénère la clé Gemini puis `python3 ai-agent/deploy_production.py --key-file ...` ; lire « DA par action » dans /admin après 2-3 semaines.

### Pub « DentaGest IA » (28 nov. 2026, ~20:15 Algiers)
- Vidéo finale 72 s (4 clips présentatrice Google Flow + vraie démo Android/iPhone/PC) : `marketing/reels/dentagest-ia-pub-finale.mp4` (non versionné), hébergée sur CloudFront Higgsfield (media `b685c53d-…`). Scripts : `make_ia_ad_rec.mjs`, `make_ia_ad_gfx.cjs`, `make_ia_ad_build.py`, `make_ia_ad_final.py`.
- Publiée en Reel IG + FB via Metricool (post `445727777`, 28 nov 20:12), légende FR + darja, « DentaGest IA inclus dans Premium », 1er commentaire question.
- **Pub Meta approuvée : 5 $/jour × 3 jours (15 $)** : campagne « Abonnés dentistes » `120249249645650018`, nouvel ad set `120249305380040018` (28 nov 20:15 → 1 déc 20:15, Dentaire large DZ 25-54, FB+IG, Advantage+ off, POST_ENGAGEMENT), vidéo Meta `2385527172265924`, ad `120249305380680018`.

### Règles de rétention (conseil gardé par le propriétaire, 28 nov.)
1. Accroche : ouvrir sur le résultat, une affirmation forte ou l'inattendu ; la courbe ne doit pas chuter dans les 3 premières secondes.
2. Appel à l'action précis pour partager/enregistrer : « Envoyez ça à un confrère qui… ».
3. Sujet : un vrai problème des dentistes (agenda, retards, ordonnances, impayés), pas ce qu'on a envie de dire.
4. Contenu serré : couper les temps morts, changer quelque chose à l'écran toutes les 2-3 s.
5. Objectif : petite baisse au début puis courbe presque plate → Instagram continue de pousser.
- Audience : toujours dentistes et cabinets (jamais Advantage+), vérifier dans les stats que les 55+ et non-dentistes ne prennent pas le budget.
- **Metricool a refusé la publication (28 nov 20:12) : « You have reached your Metricool account limit »** (limite du forfait). Tous les posts programmés jusqu'au 16 déc. risquent d'échouer de la même façon tant que le forfait n'est pas changé.
- Reel publié à la place **directement sur Instagram via Windsor** (media `18103626599543312`, 1er commentaire `18137090758852678`). Facebook : Page connectée dans Windsor (`facebook_organic`, 28 nov.) puis Reel publié (post `1434772993054182_122110574949550829`). Windsor peut désormais publier sur IG et FB si Metricool reste bloqué.
- Campagne « Abonnés dentistes » réactivée pour la pub ; l'ancien ad set `120249249646600018` a été mis en pause d'abord (seul le nouvel ad set à 5 $/j dépense).
