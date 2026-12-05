/**
 * DentaGest DZ — 0-Credit Client-Side Post-Video Editor (FFmpeg.wasm / Canvas)
 * ----------------------------------------------------------------------------
 * Runs 100% locally in the dentist's browser/PWA AFTER the AI video is generated.
 * Cost to DentaGest DZ: 0 DA | Cost to Dentist: 0 Credits (unlimited re-exports!)
 *
 * Supports:
 * - Timed Subtitles / Kinetic Captions (French, English, Arabic/Darija RTL)
 * - Clinic Logo Watermark (position, size, opacity)
 * - Luxury Top/Bottom Clinic Frame (e.g. Dark Green + Gold or Monochrome)
 * - "Avant / Après" Badge & Clinic Instagram / WhatsApp Handle Sticker
 * - Custom 2.5s Branded End-Card (Logo + Tagline)
 * - Royalty-Free Music Mixer (AI SFX volume vs Music volume)
 * - Trim & Playback Speed (0.75x - 1.5x)
 */

export type SubtitleStyle = "modern_pill" | "luxury_gold" | "minimal_white" | "bold_reels";
export type LogoPosition = "top_center" | "top_left" | "top_right" | "bottom_center";

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  /** Set true for Arabic / Darija script so UI & Canvas render RTL cleanly */
  rtl?: boolean;
}

export interface PostEditorState {
  /** Always 0 credits — never triggers a paid Gemini API call */
  creditCost: 0;
  trimStartSec: number;
  trimEndSec?: number;
  playbackSpeed: number; // e.g. 0.75 | 1 | 1.25
  showIgSafeZones: boolean;

  subtitles: {
    enabled: boolean;
    style: SubtitleStyle;
    fontSizePx: number;
    yPercent: number; // 15..75 (defaults to 68% — safely above IG caption bar)
    cues: SubtitleCue[];
  };

  logo: {
    enabled: boolean;
    assetUrl?: string;
    position: LogoPosition;
    widthPx: number;
    opacity: number; // 0.2..1.0
  };

  frame: {
    enabled: boolean;
    preset: "none" | "luxury_emerald_gold" | "dentagest_monochrome_gold" | "clean_clinical_white";
    headerText?: string;       // e.g. "The Beauty Of Ortho" or "Cas Réel • Facettes"
    footerHandle?: string;     // e.g. "@cabinet_dr_benali • 0550 XX XX XX"
    showBeforeAfterBadge?: boolean;
  };

  endCard: {
    enabled: boolean;
    durationSec: number;       // default 2.5s
    bgHex: string;             // e.g. "#0B0B0D"
    title: string;             // e.g. "Cabinet Dr. Benali"
    subtitle?: string;         // e.g. "Le futur est là • المستقبل راهو هنا"
    includeLogo: boolean;
  };

  audio: {
    aiSfxVolume: number;       // 0..1
    musicTrackId?: string;     // Built-in royalty-free preset or custom MP3 URL
    musicVolume: number;       // 0..1 (recommended 0.25 under AI SFX)
  };
}

export const DEFAULT_POST_EDITOR_STATE: PostEditorState = {
  creditCost: 0,
  trimStartSec: 0,
  playbackSpeed: 1.0,
  showIgSafeZones: true,
  subtitles: {
    enabled: true,
    style: "modern_pill",
    fontSizePx: 44,
    yPercent: 68,
    cues: [
      { id: "cue_1", startSec: 0, endSec: 2.5, text: "Avant le traitement..." },
      { id: "cue_2", startSec: 2.6, endSec: 6.0, text: "Résultat final réel ✨" },
    ],
  },
  logo: {
    enabled: true,
    position: "top_center",
    widthPx: 150,
    opacity: 0.95,
  },
  frame: {
    enabled: false,
    preset: "dentagest_monochrome_gold",
    showBeforeAfterBadge: true,
  },
  endCard: {
    enabled: true,
    durationSec: 2.5,
    bgHex: "#0B0B0D",
    title: "DentaGest IA",
    subtitle: "The future is here • Le futur est là • المستقبل راهو هنا",
    includeLogo: true,
  },
  audio: {
    aiSfxVolume: 0.9,
    musicVolume: 0.25,
  },
};

/**
 * Helper to compute logo overlay (x, y) expression for FFmpeg.wasm inside 1080x1920 IG safe zones.
 */
export function getLogoOverlayCoords(position: LogoPosition): string {
  switch (position) {
    case "top_left":
      return "64:230";
    case "top_right":
      return "W-w-185:230"; // clears Instagram right-side icons
    case "bottom_center":
      return "(W-w)/2:H-h-460"; // clears Instagram caption bar
    case "top_center":
    default:
      return "(W-w)/2:230";
  }
}

/**
 * NOTE FOR CLAUDE ON ARABIC / DARIJA SUBTITLES:
 * FFmpeg's `drawtext` without HarfBuzz can split Arabic letters in WASM builds.
 * To guarantee 100% crisp Arabic, Darija, French, and Emoji rendering in the PWA:
 * Render the subtitle cues + luxury header/footer + end-card onto an HTML5 `<canvas>`
 * (the browser's native text engine handles Arabic RTL shaping and emojis flawlessly!),
 * export transparent overlay PNGs (or composite via Canvas + WebCodecs / FFmpeg.wasm),
 * and mux with the AI video MP4 at 0 credits!
 */

// ============================================================================
// v3.7.0 — 0-DA FULL HD 1080p ODF DISSOLVE ENGINE (ZERO CANINE GHOSTING)
// ============================================================================

export interface OdfMultiVisitOptions {
  /** Ordered list of auto-aligned clinic visit photo paths (2 to 15+ photos) */
  alignedPhotoPaths: string[];
  outputPath: string;
  /** Seconds each visit holds crisp on screen before 0.18s dissolve (default 1.2s) */
  holdSecondsPerVisit?: number;
  /** Crisp clinical dissolve duration in seconds (default 0.18s — prevents ghosting) */
  dissolveSeconds?: number;
}

/**
 * Builds an FFmpeg Full HD 1080x1920 (-crf 15) command using crisp 0.18s clinical
 * dissolves instead of optical-flow minterpolate, preventing double-exposure canine
 * ghosting while keeping AI video API cost at 0 DA.
 */
export function buildLocalOrtho1080pDissolveArgs(opts: OdfMultiVisitOptions): string[] {
  const hold = opts.holdSecondsPerVisit ?? 1.2;
  const fade = opts.dissolveSeconds ?? 0.18;
  const inputs: string[] = [];
  const filters: string[] = [];

  opts.alignedPhotoPaths.forEach((p, idx) => {
    inputs.push("-loop", "1", "-t", String(hold + fade), "-i", p);
    filters.push(
      `[${idx}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,format=yuv420p[v${idx}]`
    );
  });

  if (opts.alignedPhotoPaths.length === 1) {
    return [
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[v0]",
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "medium",
      "-r",
      "30",
      "-movflags",
      "+faststart",
      opts.outputPath,
    ];
  }

  let prevLabel = "v0";
  let offset = hold;
  for (let i = 1; i < opts.alignedPhotoPaths.length; i += 1) {
    const outLabel = i === opts.alignedPhotoPaths.length - 1 ? "vout" : `xf${i}`;
    filters.push(
      `[${prevLabel}][v${i}]xfade=transition=fade:duration=${fade.toFixed(2)}:offset=${offset.toFixed(2)}[${outLabel}]`
    );
    prevLabel = outLabel;
    offset += hold;
  }

  return [
    "-y",
    ...inputs,
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[vout]",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "medium",
    "-r",
    "30",
    "-movflags",
    "+faststart",
    opts.outputPath,
  ];
}

export interface FiveActCaseBreakdownSpec {
  act1SmartphoneZoomSec: number;
  act2ClinicalCalloutSec: number;
  act3DsdBlueprintSec: number;
  act4CountdownSec: number;
  act5BeforeAfterWipeSec: number;
  resolution: "1080x1920";
  crf: 15;
  aiVideoApiCostDa: 0;
}

export function getFiveActCaseBreakdownSpec(): FiveActCaseBreakdownSpec {
  return {
    act1SmartphoneZoomSec: 2.2,
    act2ClinicalCalloutSec: 3.0,
    act3DsdBlueprintSec: 2.8,
    act4CountdownSec: 1.5,
    act5BeforeAfterWipeSec: 4.5,
    resolution: "1080x1920",
    crf: 15,
    aiVideoApiCostDa: 0,
  };
}

// ============================================================================
// v3.9.0 — CUSTOM DENTIST NAME OVERLAY + BAKED 3-SECOND CLINIC OUTRO (0 DA)
// ============================================================================

export type ClassyFontId =
  | "playfair_display"
  | "cormorant_garamond"
  | "montserrat"
  | "cinzel"
  | "inter";

export type OverlayPlacementPreset =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "custom";

export interface ClassyFontOption {
  id: ClassyFontId;
  label: string;
  styleTagFr: string;
  cssFamily: string;
  ffmpegFontFile: string;
}

export const CLASSY_VIDEO_FONTS: ClassyFontOption[] = [
  {
    id: "playfair_display",
    label: "Playfair Display",
    styleTagFr: "Éditorial Luxe (Serif)",
    cssFamily: "'Playfair Display', Georgia, serif",
    ffmpegFontFile: "/fonts/PlayfairDisplay-SemiBold.ttf",
  },
  {
    id: "cormorant_garamond",
    label: "Cormorant Garamond",
    styleTagFr: "Haute Clinique (Serif fin)",
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    ffmpegFontFile: "/fonts/CormorantGaramond-SemiBold.ttf",
  },
  {
    id: "cinzel",
    label: "Cinzel",
    styleTagFr: "Signature Prestige (Majuscules)",
    cssFamily: "'Cinzel', Georgia, serif",
    ffmpegFontFile: "/fonts/Cinzel-SemiBold.ttf",
  },
  {
    id: "montserrat",
    label: "Montserrat",
    styleTagFr: "Moderne Géométrique",
    cssFamily: "'Montserrat', sans-serif",
    ffmpegFontFile: "/fonts/Montserrat-SemiBold.ttf",
  },
  {
    id: "inter",
    label: "Inter",
    styleTagFr: "Minimaliste Boutique",
    cssFamily: "'Inter', -apple-system, sans-serif",
    ffmpegFontFile: "/fonts/Inter-SemiBold.ttf",
  },
];

export const CLASSY_COLOR_PRESETS = [
  { id: "pure_white", labelFr: "Blanc Perle", hex: "#FFFFFF" },
  { id: "champagne_gold", labelFr: "Or Champagne", hex: "#D4AF37" },
  { id: "warm_ivory", labelFr: "Ivoire Doux", hex: "#F5F0E6" },
  { id: "obsidian_black", labelFr: "Noir Obsidienne", hex: "#0A0A0A" },
  { id: "rose_gold", labelFr: "Or Rose", hex: "#E0A99B" },
  { id: "clinical_cyan", labelFr: "Bleu Clinique", hex: "#38BDF8" },
] as const;

export interface DentistNameOverlayConfig {
  enabled: boolean;
  /** e.g. "Dr. Amine Benali" or "@cabinet_benali" */
  text: string;
  fontId: ClassyFontId;
  /** Hex color e.g. "#FFFFFF" or "#D4AF37" */
  colorHex: string;
  fontSizePx?: number;
  opacity?: number;
  placement: OverlayPlacementPreset;
  /** Used when placement === "custom" (0..100 normalized %) */
  customXPercent?: number;
  customYPercent?: number;
  softShadow?: boolean;
}

export interface ClinicOutroCardConfig {
  enabled: boolean;
  /** Duration in seconds appended after the AI video (default 3.0s) */
  durationSec?: number;
  /** Optional path to clinic PNG/SVG logo */
  logoPath?: string;
  clinicName: string;
  dentistName?: string;
  cityOrAddress?: string;
  phoneOrWhatsapp?: string;
  instagramHandle?: string;
  ctaLineFr?: string;
  fontId?: ClassyFontId;
  accentColorHex?: string;
  backgroundHex?: string;
}

export interface BrandedVideoExportOptions {
  inputVideoPath: string;
  /** Pre-rendered 1080x1920 PNG of the 3-second clinic outro card (rendered in Canvas/HTML) */
  outroCardImagePath?: string;
  outputPath: string;
  nameOverlay?: DentistNameOverlayConfig;
  outro?: ClinicOutroCardConfig;
  /** Known duration of inputVideoPath in seconds (used for smooth xfade into the 3s outro) */
  inputDurationSec: number;
}

function escapeDrawtext(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function resolvePlacementExpr(overlay: DentistNameOverlayConfig): { x: string; y: string } {
  switch (overlay.placement) {
    case "top-left":
      return { x: "56", y: "110" };
    case "top-center":
      return { x: "(w-text_w)/2", y: "110" };
    case "top-right":
      return { x: "w-text_w-56", y: "110" };
    case "bottom-left":
      return { x: "56", y: "h-text_h-170" };
    case "bottom-right":
      return { x: "w-text_w-56", y: "h-text_h-170" };
    case "custom": {
      const xp = Math.max(5, Math.min(95, overlay.customXPercent ?? 50)) / 100;
      const yp = Math.max(5, Math.min(95, overlay.customYPercent ?? 86)) / 100;
      return { x: `(w*${xp.toFixed(3)})-(text_w/2)`, y: `(h*${yp.toFixed(3)})-(text_h/2)` };
    }
    case "bottom-center":
    default:
      return { x: "(w-text_w)/2", y: "h-text_h-170" };
  }
}

/**
 * Builds an FFmpeg 0-DA post-processing command that:
 *  1. Burns the dentist's custom name/signature onto the AI video using their chosen
 *     classy font, color, and placement (preset or free drag x/y).
 *  2. Appends a smooth 3-second Full HD 1080x1920 clinic info & logo outro card
 *     with a 0.35s fade transition right after the AI video finishes.
 */
export function buildClinicBrandingAndOutroArgs(opts: BrandedVideoExportOptions): string[] {
  const filters: string[] = [];
  let mainLabel = "0:v";

  // Normalize main video to 1080x1920 30fps
  filters.push(`[${mainLabel}]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p[vnorm]`);
  mainLabel = "vnorm";

  // 1. Optional custom dentist name overlay
  if (opts.nameOverlay?.enabled && opts.nameOverlay.text.trim()) {
    const font =
      CLASSY_VIDEO_FONTS.find((f) => f.id === opts.nameOverlay!.fontId) ?? CLASSY_VIDEO_FONTS[0];
    const { x, y } = resolvePlacementExpr(opts.nameOverlay);
    const size = opts.nameOverlay.fontSizePx ?? 38;
    const alpha = Math.max(0.2, Math.min(1, opts.nameOverlay.opacity ?? 0.94)).toFixed(2);
    const color = opts.nameOverlay.colorHex.replace(/^#/, "0x");
    const shadow =
      opts.nameOverlay.softShadow !== false ? ":shadowcolor=black@0.65:shadowx=0:shadowy=3" : "";

    filters.push(
      `[${mainLabel}]drawtext=fontfile='${font.ffmpegFontFile}':text='${escapeDrawtext(
        opts.nameOverlay.text.trim()
      )}':fontsize=${size}:fontcolor=${color}@${alpha}:x=${x}:y=${y}${shadow}[vbranded]`
    );
    mainLabel = "vbranded";
  }

  // 2. Optional baked 3-second clinic info & logo outro card
  const outroEnabled = Boolean(opts.outro?.enabled && opts.outroCardImagePath);
  const outroSec = opts.outro?.durationSec ?? 3.0;
  const fadeSec = 0.35;

  if (outroEnabled && opts.outroCardImagePath) {
    const xfadeOffset = Math.max(0.2, opts.inputDurationSec - fadeSec);
    filters.push(
      `[1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p[voutro]`
    );
    filters.push(
      `[${mainLabel}][voutro]xfade=transition=fade:duration=${fadeSec.toFixed(2)}:offset=${xfadeOffset.toFixed(
        2
      )}[vfinal]`
    );

    return [
      "-y",
      "-i",
      opts.inputVideoPath,
      "-loop",
      "1",
      "-t",
      String(outroSec),
      "-i",
      opts.outroCardImagePath,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[vfinal]",
      "-map",
      "0:a?",
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "medium",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      opts.outputPath,
    ];
  }

  return [
    "-y",
    "-i",
    opts.inputVideoPath,
    "-filter_complex",
    filters.join(";"),
    "-map",
    `[${mainLabel}]`,
    "-map",
    "0:a?",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "medium",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    opts.outputPath,
  ];
}

// ============================================================================
// v4.2.0 — CLINIC VIDEO MODE: EXTRACT FRAME 0 + SEAMLESS MATCH-CUT STITCH (0 DA)
// ============================================================================

export function buildExtractFirstFrameArgs(inputVideoPath: string, outputFrameJpgPath: string): string[] {
  return ["-y", "-i", inputVideoPath, "-frames:v", "1", "-q:v", "2", outputFrameJpgPath];
}

/**
 * Stitches the AI-generated Empty-Room-to-Frame0 assembly clip seamlessly into
 * the dentist's real recorded clinic walkthrough video (0.12s match-cut xfade, 1080p -crf 15).
 */
export function buildSeamlessAssemblyToRealVideoArgs(params: {
  assemblyClipPath: string;
  assemblyDurationSec: number;
  realClinicVideoPath: string;
  outputPath: string;
}): string[] {
  const fade = 0.12;
  const offset = Math.max(0.2, params.assemblyDurationSec - fade);
  const filter = [
    "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p[v0]",
    "[1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p[v1]",
    `[v0][v1]xfade=transition=fade:duration=${fade.toFixed(2)}:offset=${offset.toFixed(2)}[vout]`,
  ].join(";");

  return [
    "-y",
    "-i",
    params.assemblyClipPath,
    "-i",
    params.realClinicVideoPath,
    "-filter_complex",
    filter,
    "-map",
    "[vout]",
    "-map",
    "1:a?",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "medium",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    params.outputPath,
  ];
}
