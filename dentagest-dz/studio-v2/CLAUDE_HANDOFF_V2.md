# Claude Integration Brief v2: DentaGest DZ — AI Studio (Beats Dentiphoto)

> **Instructions for Claude:** Read this entire specification plus the 4 bundled TypeScript/JSON files (`dental_templates_v2.json`, `dental_video_agent_v2.ts`, `photo_alignment_and_branding.ts`, `pricing_config.ts`). Inspect my existing DentaGest DZ repository first, then upgrade the **Studio / Video Editor** module to implement all features below cleanly within my existing stack, auth, DB, and monochrome/gold design system.

---

## 1. What Makes DentaGest AI Studio Better Than Dentiphoto

| Capability | Dentiphoto | DentaGest AI Studio v2 (What You Are Building) |
| :--- | :--- | :--- |
| **Photo AI Models** | New Smile, Gingivectomy, Distal Occlusion, Studio Portrait, 3D Mesh | **All 6 included** (`photo_models` in `dental_templates_v2.json`) with VITA shades `BL1–A3` + strict anti-plastic skin/enamel realism |
| **Video Transitions** | Static swaps & cartoonish VFX that often warp teeth | **30 photorealistic live transitions** (Omni 1.2 Flash) with automatic **85mm DSLR realism directive** + **Auto-Mouth Alignment** before rendering |
| **Before/After Alignment** | Manual / none (causes zoom-jump bugs) | **Auto-Mouth Alignment (`detectMouthBox` + `computeAlignedCrop`)** + **30% opacity Ghost-Overlay Align Tool** in the PWA |
| **Branding & End-Cards** | Limited / English-only | **0-DA Local FFmpeg/Canvas Branding** (clinic logo, luxury frames like Dr. Hamane, crisp **FR / EN / Darija** end-cards, IG Reels safe-zone guides) |
| **Failed / Incomplete Renders** | Dentist loses credits | **360p Draft Preview (5 credits)** + **1-Tap Quick-Fix Chips (`previous_interaction_id`)** + **Auto-QC Vision Check** + **Auto-Refund on error** |
| **Template Discovery** | Looping preview cards (`⚡ credits`) | **Identical auto-playing looping preview grid** (IntersectionObserver lazy `<video>` + CSS motion fallback + one-time `$0.09/card` batch preview generator) |
| **Local Relevance** | Dubai / generic | **Algiers / Oran / Dubai / Paris** Drone Logo Shows, **DZD pricing (270 DA/USD)**, **BaridiMob / CCP / Chargily** top-ups |

---

## 2. Included Files in This Package

1. `dental_templates_v2.json` — **36 total models**:
   - **6 Clinical Photo AI Models** (`nano-banana-2.1`)
   - **30 Viral Video Templates** (`gemini-omni-1.2-flash`) across 5 categories:
     - `live_smile_transitions` (10)
     - `ortho_and_intraoral` (4, including multi-stage time-lapse)
     - `clinical_case_breakdowns` (4: Implant Vision, DSD Blueprint, Studio Monitor Wipe, CBCT/X-Ray)
     - `viral_prop_reels` (6: Polaroid, Magazine, MacBook Peel, Laminator, Calendar, TV Remote)
     - `viral_clinic_branding` (6: Clinic Assembly, Room-to-Suite, Inside-Mouth POV, Logo Embroidery, Skyline Drone Show, Street-to-Clinic)
   - **4 1-Tap Quick-Fix Presets** (`quick_fix_presets`) + global `realism_directive`
2. `dental_video_agent_v2.ts` — Full server-side agent (`generateClinicalPhoto`, `generateVideo`, `applyQuickFix`, `upscaleApprovedVideo`, `verifyTransformationComplete`, `generateCatalogPreview`).
3. `photo_alignment_and_branding.ts` — Gemini Flash `box_2d` mouth detector + aligned 9:16 crop calculator + Instagram Reels safe-zone constants (`IG_REELS_SAFE_ZONE_1080X1920`) + 0-DA local FFmpeg branding filter builder.
4. `pricing_config.ts` — Calibrated DZD packs (`1,500 DA` to `11,000 DA` at **1 USD = 270 DA**, 56%–73% gross margin after 1.4× retry buffer).

---

## 3. Critical Engineering Rules (DO NOT SKIP)

### Rule A: Strict 2-Image Rule for Omni 1.2 Flash
- When generating a Before → After video, **ALWAYS** pass **strictly 2 pre-aligned images** (`[beforeAligned, afterAligned]`) to `gemini-omni-1.2-flash` and keep duration **3–10 seconds**.
- **NEVER** pass the clinic logo as a 3rd image into a Before/After transition (it confuses frame order and wastes paid video tokens on static end-cards). Composite the clinic logo, luxury border frame, and FR/EN/Darija end-card **locally via Canvas / FFmpeg** for **0 DA**.

### Rule B: Auto-Align Before & After Photos First
- In the upload step, run `detectMouthBox()` + `computeAlignedCrop()` (or let the dentist fine-tune with a **30% opacity ghost overlay** of the Before photo over the After photo) so both photos have the exact same mouth center and zoom level before hitting Omni 1.2 Flash.

### Rule C: Dentiphoto-Style Live Preview Grid
Build a 2-column (mobile) / 4-column (desktop) vertical 9:16 card grid for templates:
- Each card shows:
  - Auto-playing muted looping `<video src={tpl.preview_video_url} poster={tpl.preview_poster_url} autoPlay loop muted playsInline />` loaded lazily via `IntersectionObserver` (pauses when scrolled offscreen for smooth mobile PWA performance).
  - Top-right credit pill: `⚡ {tpl.credits_720p}`
  - Bottom gradient overlay with French/English title (`tpl.nameFr`) and category badge.
- **Fallback before preview MP4s are uploaded:** Render an animated CSS/SVG motion preview (moving scan beam, curtain split, peel corner, mirror shine) so the grid looks alive immediately on Day 1.
- Include an admin CLI/script calling `agent.generateCatalogPreview()` to generate all 30 looping 4-second 360p preview MP4s **once** (~$2.75 / ~750 DA total one-time cost!) and upload them to static storage (Cloudflare R2 / Supabase Storage / `public/previews/`).

### Rule D: 360p Draft → 1-Tap Quick-Fix → Upscale Flow
1. Default primary action: **"Aperçu Rapide 360p (5 crédits)"** — costs ~35 DA so the dentist verifies the teeth transformed 100% cleanly.
2. Below the preview player, render the **4 1-Tap Quick-Fix Chips** from `dental_templates_v2.json` (`Compléter le sourire plus vite`, `Rendu plus naturel`, `Scan bleu cyan`, `Scan doré luxe`) calling `POST /api/ai-studio/quick-fix` (`agent.applyQuickFix(job.interactionId, presetId)`).
3. Once approved, click **"Exporter HD 720p / 1080p"** which calls `agent.upscaleApprovedVideo(job.interactionId, targetResolution)` so the exact approved animation is preserved without re-rolling!
4. Run optional `verifyTransformationComplete()` on the final frame; if `passed === false`, surface a 1-tap **"Corriger gratuitement"** or auto-refund credits.

### Rule E: Atomic Credits + Offline-First PWA Guard
- Deduct credits atomically before calling the API; auto-refund on API error/timeout/safety block.
- Check `navigator.onLine` in the PWA: allow browsing cached template previews and aligning photos offline, and show a clean banner (*"Connexion internet requise pour lancer le rendu IA"*) when offline.
- Include the **Recharger / Passer Pro** modal with the 4 DZD packs (`1,500 DA`, `2,500 DA`, `5,500 DA`, `11,000 DA`), BaridiMob/CCP receipt upload + Chargily Pay hook, and an admin endpoint `POST /api/admin/ai-studio/grant-credits`.

---

## 4. UI Tabs & Editor Layout to Implement

Inside **Studio IA** (nav badge `PRO` + live credit counter `⚡ {credits}`):

1. **Tab 1 — AI Reels (30 Video Templates):** Dentiphoto-style looping preview grid with category filter pills (*Tous*, *Transitions Live*, *Orthodontie*, *Clinique & DSD*, *Props Viraux*, *Branding Cabinet*) + **"✨ Recommandation IA"** button.
2. **Tab 2 — Photo AI (6 Clinical Models):** New Smile Mockup (VITA shade selector `BL1–A3` + studio background picker), Gingivectomy Preview, Distal Occlusion Simulation, Studio Portrait Pro, 3D Face Grid, DSD Blueprint. Include a 1-click **"Animer ce résultat en Reel →"** button that sends the generated After photo straight into Tab 1!
3. **Tab 3 — Éditeur & Finition (Local 0-DA):**
   - **Ghost-Overlay Alignment Slider** (pinch/drag After photo over 30% opacity Before mouth)
   - **Instagram Reels Safe-Zone Toggle** (shows translucent red guide lines from `IG_REELS_SAFE_ZONE_1080X1920`)
   - **Clinic Branding Bar** (toggle clinic logo, luxury dark-green/gold or monochrome frame, trilingual end-card text, and background music volume)
4. **Tab 4 — Mes Créations:** Gallery of past generated photos & videos with Download MP4/JPG, Share to Instagram/WhatsApp, and Re-Edit via Quick-Fix chips.

---

## 5. Step-by-Step Checklist for Claude

1. Inspect the existing DentaGest DZ repo (framework, Cloudflare Worker / Node backend, DB/Supabase/Firestore, storage bucket, Tailwind/UI components).
2. Add `dental_templates_v2.json`, `dental_video_agent_v2.ts`, `photo_alignment_and_branding.ts`, and `pricing_config.ts` to the project and install `@google/genai`.
3. Create DB tables/collections (`clinic_ai_wallets`, `ai_credit_transactions`, `ai_studio_jobs`) with atomic credit deduction & failure auto-refund.
4. Wire backend API routes:
   - `GET /api/ai-studio/catalog`
   - `GET /api/ai-studio/wallet`
   - `POST /api/ai-studio/align-photos` (Gemini Flash `box_2d` mouth crop)
   - `POST /api/ai-studio/photo` (6 Photo AI models)
   - `POST /api/ai-studio/video/generate` (360p draft or 720p/1080p)
   - `POST /api/ai-studio/video/quick-fix` (1-tap `previous_interaction_id` edits)
   - `POST /api/ai-studio/video/upscale` (upscale approved draft)
   - `GET /api/ai-studio/jobs` & `GET /api/ai-studio/jobs/:id`
   - `POST /api/admin/ai-studio/grant-credits`
5. Build the 4-tab **AI Studio** UI with Dentiphoto-style looping preview cards, ghost-overlay photo aligner, IG safe-zone toggle, 1-tap Quick-Fix chips, local 0-DA branding/end-card export, and the DZD pricing/top-up modal.
6. Add a one-time script `scripts/generate-previews.ts` using `agent.generateCatalogPreview()` so I can generate all 30 looping template previews in one command.

---

## 6. Default Mode: "Real Case Results Only" (AI Animates the Clinical Work)

- Make **Real Case Mode (`real_results_only: true`)** the **default primary workspace** in DentaGest AI Studio: the dentist uploads their **real Before photo** and **real After photo**, and `gemini-omni-1.2-flash` animates the actual clinical procedure in between (`real_case_procedure_work` category: Ultrasonic Scaling, Veneer Click-In, Composite Sculpt & LED Cure, Turbine Prep + Crowns, Diode Laser Gum Contouring, Whitening Gel + UV Lamp, Air-Flow Polishing, Active Ortho Alignment, Implant Placement, DSD Blueprint) — ending strictly on the dentist's **100% real clinical outcome** (never hallucinated fake teeth).
- Keep the **6 Predictive Photo AI Models** (New Smile BL1-A3, Gingivectomy, etc.) in a separate optional **"Simulation Consultation"** tab so real marketing cases and predictive consult previews are never mixed.

---

## 7. 0-Credit Post-Video Editor (Runs 100% Locally After AI Generation)

After any Omni 1.2 Flash video completes, open it directly in the **0-Credit Post-Video Editor** (`post_video_editor.ts`) so dentists can customize and re-export unlimited times for **0 credits** (and **0 DA** server/API cost):

- **Timed Subtitles & Captions (FR / EN / Arabic & Darija RTL):** Add/edit timed caption cues with 4 presets (`modern_pill`, `luxury_gold`, `minimal_white`, `bold_reels`). **Important:** Render text overlays via HTML5 `<canvas>` (so Arabic/Darija RTL shaping and emojis render 100% crisply) before muxing with **FFmpeg.wasm** or **WebCodecs**.
- **Clinic Logo & Watermark:** Auto-loaded from Clinic Settings; adjustable corner/top-center placement, size, and opacity—always respecting `IG_REELS_SAFE_ZONE_1080X1920`.
- **Luxury Clinic Frames & Stickers:** 1-tap toggle for Dr. Hamane-style emerald/gold or DentaGest monochrome/gold header+footer frames, `Avant / Après` badges, and clinic Instagram/WhatsApp handles.
- **2.5s Branded End-Card Builder:** Appends the clinic's logo + name + trilingual tagline at the end of the Reel locally (0 AI video tokens spent).
- **Audio & Trim Controls:** Mix royalty-free clinic music under Omni's native SFX with separate volume sliders, trim start/end, adjust speed (`0.75x–1.5x`), and export 9:16 MP4 cleanly for **0 credits**.

---

## 8. UX & Visual Design Mandate: "3-Tap Boutique Clinic Simplicity"

**Target user:** Busy established dental clinic owners (often non-technical, 35–60+) who pay happily for tools that look **niche, calm, and ultra-premium**—and immediately abandon cluttered CapCut-style editors.

- **Aesthetic:** Luxury Swiss-clinic minimalism matching DentaGest DZ's **matte obsidian, crisp off-white, and champagne-gold (`#D4AF37`)** identity. Generous whitespace, large readable typography (`>= 15px` body), subtle hairline borders, zero neon/gamer AI gradients.
- **Zero Tech Jargon:** Never display words like `360p`, `720p`, `Omni Flash`, `Prompt`, `FFmpeg`, `Seed`, or `Timeline`. Translate everything into calm clinical French:
  - `360p Draft` → **"Aperçu Rapide (5 crédits)"**
  - `720p Final` → **"Qualité Studio (20 crédits)"**
  - `1080p HD` → **"Haute Définition (35 crédits)"**
  - `Quick-Fix` → **"Retouche en 1 clic"**
- **Strict 3-Tap Primary Flow:**
  1. **Importer:** Two large, clean cards (**Photo Avant** + **Photo Après**). Auto-alignment runs silently behind the scenes (only show the Ghost Overlay if they tap *"Ajuster le cadrage"*).
  2. **Choisir le style:** Spacious 2-column (mobile) / 3-column (desktop) gallery of auto-playing muted previews with one prominent **"✨ Choisir le meilleur style pour moi"** button.
  3. **Signer & Partager (0 crédit):** Replace complex video timelines with **3 simple switches** right under the finished video:
     - `[✓] Logo & Nom du Cabinet` (auto-filled from clinic profile)
     - `[✓] Légende Avant / Après` (just 2 simple text boxes—no timestamps!)
     - `[✓] Musique d'ambiance` (4 clean pills: *Luxe*, *Doux*, *Moderne*, *Silence*)
     - One primary champagne-gold CTA: **"Télécharger la Vidéo"** + secondary **"Partager WhatsApp / Instagram"**.
- **Progressive Disclosure:** Hide power-user tools (custom trim, playback speed, custom subtitle timestamps, IG safe-zone lines, multi-stage ortho timeline) inside a discreet collapsed **"Options avancées ▾"** drawer so the main screen stays effortless and serene.

---

## 9. Paid AI Exclusivity Rule (No Basic 2D Wipes)

- **Zero basic 2D wipes/curtains/fades in Paid AI Studio:** Those belong in DentaGest's existing free/0-credit Studio.
- Every template in `dental_templates_v2.json` (v2.2) is strictly **AI-only**: real live patient breathing & smiling motion, 3D clinical procedure animations (ultrasonic scaling, veneer click-in, turbine prep, implant threading, diode laser, biomechanical ortho arch movement), and 3D physical prop/clinic scenes (Polaroid camera, laminator, magazine flip, scrubs embroidery, drone sky logo) that are impossible without `gemini-omni-1.2-flash`.

---

## 10. Automated Nano Banana Preview Library (Privacy-Safe Realistic Card Previews)

To give dentists jaw-dropping, realistic looping previews on every template card without using real patient photos:
1. Run a one-time setup script using `nanobanana_preview_case_packs` in `dental_templates_v2.json`:
   - Call `nano-banana-2.1` to generate each fictional **Before** DSLR clinical photo (~10 DA each).
   - Pass that exact Before photo back into `nano-banana-2.1` with `after_edit_prompt` to produce a pixel-aligned **After** photo (~10 DA each — same skin pores, lips, framing, lighting!).
2. Feed each Nano Banana Before/After pair into `agent.generateCatalogPreview()` (`gemini-omni-1.2-flash`, 4s @ 360p = ~25 DA/card) to build all 34 looping MP4 preview cards (~900 DA total one-time setup!).
3. Host the resulting MP4s on Cloudflare R2 / Supabase Storage and wire `preview_video_url` into the template gallery so every card auto-plays real AI motion at **0 DA ongoing cost**.

---

## 11. The 99% Realism Pipeline (Engineering > Prompting Alone)

To make finished Reels virtually indistinguishable from real DSLR clinic footage, implement this 4-step pipeline around `gemini-omni-1.2-flash`:

1. **Pre-Flight Readiness + White-Balance Match (0 DA):** Run `checkPhotoPairReadiness()` + `detectMouthBox()` + Sharp/Canvas color-temperature & exposure matching so the Before photo matches the After photo's framing and white balance *before* Omni sees it.
2. **Tight 5s–6s Pure AI Transition:** Shorter Omni clips stay dramatically sharper with zero skin/tooth drift. Every clinical prompt in `dental_templates_v2.json` (v2.5) now includes strict negative anatomical constraints (constant tooth count, unchanged beard/moles, zero opaque white teeth).
3. **Real-Photo Bookend Sandwich (`buildRealEndFrameSandwichArgs`, 0 DA):** Prepend `0.7s` of the untouched real Before photo and append `1.8s` of the untouched real After photo locally via FFmpeg so the viewer opens and closes on 100% genuine DSLR photography—eliminating AI wobble during static holds.
4. **Silent Auto-QC Retry:** Run `verifyTransformationComplete()` on the final AI frame; if `confidence < 0.85`, auto-trigger 1 silent `applyQuickFix("more_natural_realism")` before showing the result to the dentist.

---

## 12. 20x PMS Superpowers & Viral Growth Engine (~0 DA Extra Cost)

Build these 7 high-leverage features directly into the DentaGest DZ Studio workflow so no standalone app (like Dentiphoto) can ever compete:

1. **1-Click Instagram Caption & Hashtag Writer (`agent.generateCaseCaption`, ~0.10 DA):** Right next to **Télécharger**, offer a 1-tap switcher (`Français` | `الدارجة` | `FR + Darija`) that generates a luxury clinical caption + local hashtags + soft DM/WhatsApp CTA ready to copy-paste.
2. **1-Click "Full Marketing Kit" from 1 Case (0 DA local Canvas):** Automatically export alongside the 9:16 Reel:
   - A crisp **4:5 Instagram Carousel Cover** (Before/After split card with clinic logo)
   - A **9:16 WhatsApp Status / IG Story Card** ready to post.
3. **1-Tap Patient Consent & Mouth-Only Privacy Lock (0 DA):** In Step 1, include a **"Mode Confidentialité (Bouche seule)"** toggle (auto-crops below the nose so patient eyes/identity stay hidden) and a **"Consentement photo patient validé"** checkbox logged with timestamp into the patient's DentaGest chart.
4. **1-Tap "Envoyer au Patient + Avis Google" (0 DA):** Post-export button that opens WhatsApp with the finished video + the polite pre-written Google Maps review request (`whatsappReviewMsg`)—turning every case into both Instagram reach and 5-star local SEO.
5. **Free Trial Growth Watermark (0 DA):** Give every new DentaGest trial clinic **15 free credits** (`GROWTH_INCENTIVES.FREE_TRIAL_CREDITS`). Stamp a subtle, tasteful *"Créé avec DentaGest IA"* badge on free-trial exports; upgrading to **Studio Pro (5,900 DA/mois)** removes it automatically.
6. **Colleague Referral Loop (+50 Credits):** Add a discreet **"Inviter un confrère (+50 crédits offerts)"** button inside the credit wallet modal linked to the clinic's referral code—turning every happy dentist into a zero-CAC sales channel.
7. **Calm Clinic Impact Strip (Retention Moat):** Display a subtle summary bar at the top of Studio (*"12 cas publiés · Dossiers patients archivés · +14h économisées"*) linked to the patient charts so clinics see their growing portfolio inside DentaGest DZ.

---

## 13. Preserve Main App UI + Classy Motion Layer + DentaGest IA Copilot

1. **Keep Existing DentaGest DZ Main UI 100% Intact:**
   - Do **NOT** overwrite or redesign the existing DentaGest DZ navigation, colors, or layout. Inherit the app's existing monochrome design tokens and add only subtle champagne-gold (`#D4AF37`) accents inside the **AI Studio** module.
2. **Classy, Subtle Modern Transitions (Apple / Boutique Clinic Feel):**
   - Add smooth, lightweight page-to-page transitions (`180–240ms cubic-bezier(0.22, 1, 0.36, 1)` fade + slight 6px vertical lift via View Transitions API / CSS / Framer Motion—respecting `prefers-reduced-motion`).
   - Add silky step transitions between Step 1 → Step 2 → Step 3 inside AI Studio.
   - **Luxury Video Generation State:** Replace generic spinners with a calm 9:16 card featuring a subtle champagne-gold shimmer border and reassuring clinical progress steps (*"1. Alignement du cadrage…"* → *"2. Animation clinique en cours…"* → *"3. Vérification qualité…"* → *"4. Signature du cabinet…"*).
3. **Connect Existing DentaGest IA Assistant to AI Studio (Voice & Chat Copilot):**
   - Register AI Studio tool calls inside the existing **DentaGest IA** (Gemini 3.6 Flash voice/chat agent) so dentists can speak or type in **French, Arabic, or Algerian Darija** (e.g. *"Aide-moi à créer un Reel"*, *"Dirli vidéo facettes l'had le patient"*, *"Ajoute mon logo et une légende en darija"*):
     - `open_ai_studio({ patientId?, mode?: "real_cases" | "simulations" })`
     - `suggest_studio_template({ caseDescription, beforePhotoId?, afterPhotoId? })`
     - `start_studio_render({ templateId, draftMode: true })`
     - `apply_zero_credit_branding({ addLogo: true, captionBefore?, captionAfter?, musicMood? })`
   - Include a discreet **"Besoin d'aide ? Demander à DentaGest IA"** button inside Studio that walks non-technical dentists through their first Reel step-by-step in calm French or Darija.


---

## 14. v3.3.0 Clinical Prompt Audit Fixes (Applied in `dental_templates_v2.json`)
All clinical prompts in `dental_templates_v2.json` are now upgraded to **v3.7.0**:
- **Real dental instruments only:** Anterior composite uses a **1.5mm gold-titanium LM-Arte Solo Anterior** tapered tip; crown prep uses a **compact NSK-style miniature turbine** entering from the anterior-inferior angle; mirror/POV reels use a **#5 stainless-steel mouth mirror on a slender metal handle**; whitening uses a single continuous pass (**blue gingival barrier + glossy red gel → curved LED lamp → suction sweep**).
- **Zero frozen picture swaps:** Single continuous real-time action with subtle patient breathing, natural lip micro-movement, and glistening wet saliva highlights.
- **100% patient-agnostic & zero negative-trigger words:** Removed hardcoded gender/shade traits (e.g., beard stubble, VITA BL3) and removed "pink elephant" negative words (`NOT a butter-knife`, `NO hammer`, etc.) so video models never hallucinate forbidden objects.

## 15. v3.5.0–v3.7.0 Hybrid Multi-Visit ODF Time-Lapse Engine (Full HD 1080p, 0 DA)
- **Use `buildLocalOrtho1080pDissolveArgs()` in `post_video_editor.ts`:** Do **NOT** use optical-flow `minterpolate` (causes double-exposure canine ghosting) and do **NOT** use default low-bitrate intermediate JPEG compression (causes 360p softness).
- Render at **Full HD `1080×1920` (`-crf 15`, 30fps)** with crisp **0.18s clinical dissolves (`xfade=transition=fade:duration=0.18`)** across 2–15 ordered monthly visit photos wrapped in the emerald-and-gold clinic frame.
- **Dynamic Duration & Credits:** Let dentists select 10s–60s (prompting for more visit photos if they choose 15s+ with fewer than 4 photos, or optionally generating 2mm intermediate keyframes via `nano-banana-2.1` when they only have 2 photos).

## 16. v3.6.0 — 0-DA 5-Act Viral Case Breakdown Template (`viral_5act_case_breakdown`)
Implement the local Canvas/FFmpeg **1080×1920 (`-crf 15`)** 5-act template (0 DA AI video cost, pure profit margin):
1. **Act 1 (2.2s):** Smartphone Zoom into the real Before photo.
2. **Act 2 (3.0s):** Dark Studio Amber Embers + Clinical Diagnosis Callout.
3. **Act 3 (2.8s):** Animated White DSD Blueprint overlay.
4. **Act 4 (1.5s):** Retro `2 → 1` Countdown.
5. **Act 5 (4.5s):** Studio Display Before/After Wipe + Clinic Logo End-Card (`Créé avec DentaGest IA`).

## 17. Preview-First Deployment & Gemini 3.6 Flash (`AQ.` Key)
- Authenticate all server-side calls from Cloudflare Workers using `x-goog-api-key: env.GEMINI_API_KEY` (compatible with Google AI Studio's `AQ.` Authorization Keys; never expose the key in frontend code).
- Keep `router_model` set to `gemini-3.6-flash` (GA), preserve exact `modelContent` parts (including `thoughtSignature` and `functionCall.id`) across multi-turn tool calls, and do **not** send deprecated `temperature`/`topP`/`topK` parameters.
- **Preview before production:** Always deploy to a Wrangler `preview` environment first so the dentist can test Studio renders, ODF 1080p dissolves, and AI Copilot actions before pushing to live.


## 18. v3.8.0 — Universal Real Clinical Protocol Engine (2 Photos Auto-NanoBanana OR 3+ Detailed Clinic Photos)
Every clinical procedure template in `dental_templates_v2.json` now supports **both** workflows seamlessly:
1. **Fast Mode (2 photos only — `Before` + `After`):**
   - If the dentist only uploads `Before` and `After`, call `agent.resolveProtocolKeyframes({ templateId, beforeImagePath, afterImagePath, autoGenerateMissingStages: true })`.
   - `nano-banana-2.1` automatically generates pixel-locked intermediate clinical stage photo(s) from the dentist's real `Before` photo (e.g., **Clean Excavated Class III Cavity** for composite, **Prepared Crown Abutment** for crown prep, **Blue Gingival Barrier + Red Gel** for whitening, **Half-Scaled Arch** for ultrasonic scaling, **Titanium Healing Abutment** for implant seating, **Mid-Treatment Alignment** for ODF).
   - Chaining `Before → Mid` and `Mid → After` forces the video model to physically remove the caries / prep the tooth / apply the barrier before finishing—eliminating fake cuts and untouched caries.
2. **Pro / Detailed Mode (3+ photos — Dentist's own real intermediate photos):**
   - In the Studio upload UI, show an optional collapsible row under Before/After: **`+ Ajouter des photos d'étapes cliniques (optionnel — ex: cavité préparée, digue, essayage)`** pre-labeled with `template.intermediate_stages[].labelFr`.
   - Whenever the dentist uploads their own real intermediate photo(s), pass them in `uploadedStages` (or `extraOrderedPhotoPaths`) to skip Nano Banana (0 DA extra cost) and keep 100% real clinic photography.
3. **Zero Text-Printing Prompt Bug:** Removed all literal `"450nm"` text from every template prompt so curing lights never hallucinate printed `"450nm"` labels on the barrel.


## 19. v3.9.0 — Custom Dentist Name Overlay & Baked 3-Second Clinic Outro Card (0 DA)
Right after any AI video (or 0-DA template) finishes generating, present the **Boutique Branding & Outro** panel inside the 0-credit post-video editor (implemented in `post_video_editor.ts` via `buildClinicBrandingAndOutroArgs()`):
1. **Custom Dentist / Clinic Name on Video:**
   - Text input pre-filled from clinic settings (e.g. `Dr. Amine Benali` or `@cabinet_benali_alger`).
   - **Free Placement:** 6 quick-tap positions (`top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, `bottom-right`) **plus free drag-and-drop** directly on the 9:16 video preview (`placement: "custom"`, `customXPercent`, `customYPercent`).
   - **Classy Fonts (`CLASSY_VIDEO_FONTS`):** Let the dentist pick from 5 curated luxury polices (`Playfair Display`, `Cormorant Garamond`, `Cinzel`, `Montserrat`, `Inter`).
   - **Luxury Colors (`CLASSY_COLOR_PRESETS` + custom color picker):** Blanc Perle (`#FFFFFF`), Or Champagne (`#D4AF37`), Ivoire Doux (`#F5F0E6`), Noir Obsidienne (`#0A0A0A`), Or Rose (`#E0A99B`), Bleu Clinique (`#38BDF8`), with opacity slider & soft shadow toggle.
2. **Baked 3-Second Clinic Info & Logo Outro Card (`ClinicOutroCardConfig`):**
   - Automatically appended after the AI video ends with a smooth **0.35s fade transition** (`durationSec: 3.0`, Full HD `1080×1920`, `-crf 15`, **0 DA AI cost**).
   - Displays the clinic's uploaded **logo**, **clinic name / dentist name**, **city/address**, **phone/WhatsApp**, **Instagram handle**, and a clean booking CTA (auto-populated from DentaGest DZ clinic settings so the dentist sets it once and every future video gets branded automatically).


## 20. v4.0.0 — "Mode Essentiel" Luxury UX for Busy Dentists + Reachable "Mes Vidéos" Gallery (`studio_library_and_ux.ts`)
Built specifically so non-technical / senior dentists can use Studio effortlessly in DentaGest DZ's classy monochrome theme:

1. **Always-Reachable "Mes Vidéos" Section (IndexedDB Persistent Gallery):**
   - Place a prominent top-level Studio tab: **`Créer une vidéo` | `Mes Vidéos (N)`** (and also link directly from each Patient's profile card via `listLibraryVideos({ patientId })`).
   - Every finished video is auto-saved offline in IndexedDB (`saveVideoToLibrary()`), along with its poster thumbnail, optional raw unbranded clip (so the dentist can change their name/outro later at **0 DA**), and ready-to-post caption.
   - Display a clean monochrome grid with category filter pills (`Toutes`, `Blanchiment`, `Composite`, `Détartrage`, `Orthodontie`, `Favoris ★`) and **4 large readable buttons (`min-height: 48px`)** on every card: **`Lire`**, **`Télécharger`**, **`WhatsApp`**, **`Copier la légende`** (plus **`Modifier signature`** at 0 DA).
2. **"Mode Essentiel" by Default (Zero Tech Jargon):**
   - Never expose words like `Nano Banana`, `360p`, `keyframes`, or `crf` in the UI.
   - Open Studio on the 4 large monochrome cards from `ESSENTIAL_MODE_CARDS` (*Blanchiment*, *Composite & Carie*, *Détartrage*, *Orthodontie* + subtle *"Tous les modèles"* toggle) and 1 primary button: **`Créer ma vidéo`**.
   - Use calm, human loading messages from `HUMAN_PROGRESS_MESSAGES_FR`.
3. **Set-Once Clinic Branding Memory (`loadClinicBrandingProfile` / `saveClinicBrandingProfile`):**
   - Save the dentist's logo, name, chosen classy font, color, placement, city, phone/WhatsApp, and Instagram handle once so every future video overlay and 3-second outro card applies automatically.
4. **Silent 1-Tap Photo Quality Guard (`evaluatePhotoQuality`):**
   - Runs locally in <40ms before spending any AI credits, displaying a calm green/amber badge (*"Photo nette · prête pour le Studio"* or *"Photo un peu sombre — éclaircir en 1 clic ?"*).
5. **1-Tap Patient Consent & WhatsApp Share (`buildPatientWhatsAppShareUrl`):**
   - Clean French/Arabic anonymous publication consent checkbox logged on the saved video/patient record, plus a 1-tap WhatsApp button sharing the result and optional Google Maps review link.


## 21. v4.1.0 — 1-Photo "Mon Cabinet qui se Construit" Mechanical Assembly (`clinic_empty_to_ready_assembly`)
Viral clinic-intro Reel where the dentist uploads **just 1 real photo of their clinic** (works on **any** dental chair brand/model and **any** room furniture/objects):
1. Call `agent.prepareClinicAssemblyFrames({ realClinicPhotoPath, includeDentistWalkIn })` in `dental_video_agent_v2.ts`.
2. Behind the scenes, `nano-banana-2.1` creates a pixel-locked **Empty Room** starting frame preserving the exact walls, floor, window, lighting, and camera perspective.
3. Omni 1.2 Flash animates **First Frame (`Empty Room`) → Last Frame (`Dentist's Real Clinic Photo`)** with realistic gravity, mechanical sliding cabinets, unfolding chair/unit & overhead lamp, and optional welcoming dentist walk-in—followed automatically by the dentist's saved custom name overlay & baked 3-second Clinic Info & Logo Outro Card.


### v4.2.0 Upgrade — Photo OR Recorded Walkthrough Video + Dentist Waving Optional (OFF by Default)
- **Single upload dropzone accepts `image/*` OR `video/*`:**
  - **If the dentist uploads a Photo:** `prepareClinicAssemblyFromMedia({ inputType: "photo", targetClinicFramePath, includeDentistWalkIn: false })` builds the room straight into their real clinic photo.
  - **If the dentist uploads a recorded Clinic Video:** First extract Frame 0 with `buildExtractFirstFrameArgs()`, run `prepareClinicAssemblyFromMedia({ inputType: "video", targetClinicFramePath: frame0, originalClinicVideoPath })` to animate **Empty Room → Frame 0**, then seamlessly match-cut into their real live walkthrough video with `buildSeamlessAssemblyToRealVideoArgs()`.
- **No forced dentist waving:** Keep `includeDentistWalkIn` **unchecked (`false`) by default**, exposed only as an optional toggle (*"Ajouter le dentiste qui arrive et salue (optionnel)"*).


## 22. v4.3.0 — 3 Audited Pixel-Locked Viral Omni VFX Templates
Added 3 verified, **case-agnostic, pixel-locked** Before→After motion-graphics templates to `dental_templates_v2.json` (fixed from hardcoded single-tooth prompts so they work accurately on fractures, composites, veneers, crowns, diastemas, and whitening while preserving the dentist's exact real post-op photo):
1. **`vfx_aurora_ribbon_restore`** (*Ruban de Lumière Aurore*): Luminous teal/cyan/white/gold aurora ribbon sweeps over only the treated teeth, revealing exact post-op enamel and holding 2s on the real post-op photo.
2. **`vfx_cad_blueprint_restore`** (*Blueprint DSD & Stratification 3D*): Engineering graph-paper grid, Bézier spline guides, and translucent 3D layering (dentin → enamel → incisal halo) fading cleanly into the exact post-op photo (zero hallucinated text/numbers).
3. **`vfx_wireframe_particle_restore`** (*Scan 3D Wireframe & Particules*): Locked-camera blue optical scan lines → 3D wireframe mesh → microscopic luminous particles assembling layer-by-layer into the exact post-op photo (fixed camera drift so final frame is 100% pixel-locked).


## 23. v4.4.0 — Automatic Mismatched-Angle Phone Photo Bridge (`adaptPromptForCameraAlignment`) + Proven Single-Shot Clinical Prompts
- **Amateur Phone Photo Protection (`photo_alignment_and_branding.ts`):** When a dentist uploads Before & After phone photos taken from slightly different angles, tilt, zoom, or warm/cool lighting, run `adaptPromptForCameraAlignment(prompt, { isMismatchedAngleOrLighting: true })` before calling Omni 1.2 Flash. It replaces rigid `"locked-camera"` wording with a smooth stabilized handheld camera orbit that bridges the angle & lighting change with zero jump-cuts (proven live on oblique-to-frontal smartphone photos).
- **4 Battle-Tested Single-Shot Clinical Templates (1 API call each, lower cost, zero Nano Banana overhead needed when 2 photos are uploaded):**
  - `work_whitening_gel_uv` (proven: 1.5s Before hold → scalloped blue barrier + red gel → clean cool-blue LED lamp + fizzing micro-bubbles → white suction peel → exact After).
  - `work_ultrasonic_scaling` (proven: 1.5s Before hold → brushed-steel piezo tip low on the gingival sulcus/cervical collar + water mist → left-to-right tartar detachment → white suction → exact After).
  - `work_veneer_snap_on` (proven: 1.5s Before hold → paper-thin translucent porcelain veneers on slender black applicator stick seating tooth-by-tooth → plain matte-black cordless LED tack-cure → exact After).
  - `work_laser_gum_contour` (upgraded: full arch-wide canine-to-canine diode laser sweep with pinpoint red aiming dot covering every treated upper tooth, not just 2 teeth).


## 24. v4.5.0 — 1-Tap "Importer mes patients" Wizard + In-App Boomer Tutorial (`smart_patient_importer.ts` & `TUTORIEL_IMPORT_PATIENTS_DENTISTES.md`)
Eliminate switching friction from old Algerian dental software, Excel, paper cards, or phone contacts with a prominent **`Importer mes patients`** button at the top of the **Patients** view (monochrome boutique theme, `min-height: 48px` buttons, zero tech jargon):
1. **3 Big Simple Cards in the Import Modal:**
   - **Depuis un fichier Excel / ancien logiciel:** Accepts `.xlsx` (via SheetJS) or `.csv`, runs `parseCsvText()` + `mapTableRowsToPatients()` **100% locally in the browser** (Loi 18-07 privacy: patient rows never leave the device), auto-detects French/Arabic headers, normalizes Algerian `05/06/07` numbers, skips duplicates automatically, shows a 3-row preview, and imports in 1 tap.
   - **Prendre en photo une fiche papier / écran PC:** Opens camera/gallery and sends the photo to `gemini-3.6-flash` with `CAMERA_PATIENT_OCR_PROMPT` (`responseMimeType: "application/json"`) to auto-fill the patient form (Name, Phone, Birthdate, Allergies, Notes, Balance Due in DA) so the dentist just checks and clicks **Enregistrer**.
   - **Depuis mes Contacts téléphone:** Calls `pickPhoneContactsNative()` on Android Chrome (or `parseVcfContacts()` for `.vcf` files on iPhone/Android).
2. **Built-In "Comment faire ?" Guide + Free WhatsApp Concierge Button:**
   - Embed the 4 plain-French steps from `TUTORIEL_IMPORT_PATIENTS_DENTISTES.md` in an accordion/drawer titled **`Comment importer en 2 minutes ?`** right inside the import modal.
   - Place a reassuring button at the bottom using `buildMigrationHelpWhatsAppUrl()`: **`Besoin d'aide ? Envoyez-nous votre fichier sur WhatsApp (Gratuit)`**.


## 25. v4.6.0 — Flagship VIP "Transformation DSD Cinéma" (4 Photos • Higher Credit Tier + Eye Privacy Option)
Premium ~22-second cinema Reel (`flagship_dsd_cinema_transformation`) priced at **75 credits (720p)** / **95 credits (1080p)** in `pricing_config.ts`:
1. **4 Required Upload Slots (Clear Guided Labels):**
   - `Visage complet — AVANT` (`fullFaceBefore`)
   - `Visage complet — APRÈS` (`fullFaceAfter`)
   - `Gros plan dents — AVANT` (`mouthCloseupBefore`)
   - `Gros plan dents — APRÈS` (`mouthCloseupAfter`)
2. **1-Tap "Masquer les yeux du patient" Privacy Toggle (`buildEyePrivacyMaskArgs` in `photo_alignment_and_branding.ts`):**
   - Offers 3 clear choices: **`Visible` (`none`)**, **`Bandeau noir chic` (`obsidian_bar`)**, or **`Flou doux` (`frosted_blur`)**.
   - Applied **locally at 0 DA** onto `fullFaceBefore` and `fullFaceAfter` (with draggable vertical adjustment on the preview) *before* sending to Omni 1.2 Flash so patient identity stays protected in every frame.
3. **3-Segment Chained Execution (`prepareFlagshipDsdCinemaPlan`):**
   - **Act 1 (6s):** Full Face Before + Holographic DSD Facial Grid → Seamless Macro Push-In into Mouth Close-Up Before.
   - **Act 2 (8s):** Mouth Close-Up Before → Golden-Ratio (`1.618`) Proportion Arcs + Makeover Sweep → Exact Mouth Close-Up After.
   - **Act 3 (6s):** Full Face Before → Beat-Drop Studio Reveal → Exact Full Face After (+ saved dentist name overlay + baked 3-second Clinic Info & Logo Outro).


## 26. v4.7.0 — Anatomy-Locked Smart DSD Vector HUD (`dsd_smart_hud_compositor.ts`)
Never draw static hardcoded facial or dental HUD lines—use `dsd_smart_hud_compositor.ts` so every line locks pixel-accurately onto EACH individual patient's real face and teeth:
1. **Facial Landmarks (`FACIAL_DSD_LANDMARKS_PROMPT` → `gemini-3.6-flash` Vision):**
   - Extracts exact `0..1000` positions of `leftPupil`, `rightPupil`, `facialMidlineX`, `hairlineY`, `eyebrowGlabellaY`, `subnasaleNoseY`, `mentonChinY`, `smileIncisalY`, and `eyePrivacyBox`.
   - `computeFacialMetrics()` calculates **real patient Facial Thirds %**, **real Bi-Pupillary tilt angle**, and **Symmetry %**, drawing the emerald/white DSD HUD lines dead-center through the patient's real eyes, nose bridge, and smile during Act 1 (`0.4s–3.4s`) before fading out cleanly as the macro push-in hits the retractors.
   - Automatically feeds `eyePrivacyBox` directly into `buildEyePrivacyMaskArgs()` whenever *"Masquer les yeux du patient"* is enabled so the obsidian bar or frosted blur lands perfectly over the patient's eyes with zero manual adjusting.
2. **Tooth-Locked Golden Ratio & Fibonacci Calipers (`DENTAL_ARCH_LANDMARKS_PROMPT` → `gemini-3.6-flash` Vision):**
   - Extracts exact `0..1000` boundaries of teeth `13, 12, 11, 21, 22, 23`, `dentalMidlineX`, `cervicalZenithY`, and `incisalPlaneY` from `mouthCloseupAfter`.
   - `computeDentalProportions()` draws pixel-locked **Golden Ratio (`0.618 / 1.0 / 1.618`)**, **tooth-width `%` calipers**, and a crisp vector **Fibonacci Spiral** directly onto the patient's real restored teeth during Act 2, followed by the 3-pulse **Before/After beat-drop flash strobe** (`strobeFlashTimestampsSec`) into Act 3's Full-Face Reveal + saved dentist name overlay + 3-second Clinic Info & Logo Outro Card!
