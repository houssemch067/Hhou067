/**
 * DentaGest DZ — v4.0.0 "Mes Vidéos" Library, Set-Once Clinic Branding & Photo Quality Guard
 * -----------------------------------------------------------------------------------------
 * Designed for effortless, boutique-class UX for busy, non-technical dentists:
 *  - Persistent offline-first "Mes Vidéos" gallery in IndexedDB (never lose a generated video)
 *  - Set-Once Clinic Branding profile (logo, name, classy font, color, placement, 3s outro info)
 *  - Silent local Photo Quality Guard (checks exposure & sharpness BEFORE spending AI credits)
 *  - Patient Anonymous Publication Consent record + 1-tap WhatsApp share helper
 */

import type {
  ClassyFontId,
  ClinicOutroCardConfig,
  DentistNameOverlayConfig,
} from "./post_video_editor";

export type EssentialCategory =
  | "all"
  | "blanchiment"
  | "composite"
  | "detartrage"
  | "orthodontie"
  | "autres"
  | "favoris";

export interface SavedStudioVideo {
  id: string;
  createdAt: string;
  templateId: string;
  templateLabelFr: string;
  category: Exclude<EssentialCategory, "all" | "favoris">;
  patientId?: string;
  patientName?: string;
  /** Anonymous publication consent recorded before export */
  patientConsentSigned: boolean;
  patientConsentDate?: string;
  durationSec: number;
  /** Poster thumbnail (data URL JPEG) for instant grid loading */
  posterDataUrl: string;
  /** Final branded MP4/WebM Blob stored in IndexedDB */
  videoBlob: Blob;
  /** Optional raw unbranded AI video Blob so dentist can re-brand/change outro at 0 DA */
  rawVideoBlob?: Blob;
  /** Pre-generated ready-to-post caption (FR / Darija / Bilingual) */
  captionText?: string;
  hashtags?: string[];
  whatsappReviewMsg?: string;
  isFavorite?: boolean;
}

export interface SavedClinicBrandingProfile {
  nameOverlay: DentistNameOverlayConfig;
  outro: ClinicOutroCardConfig;
  defaultCaptionLanguage: "fr" | "darija" | "bilingual_fr_darija";
  updatedAt: string;
}

const DB_NAME = "dentagest_studio_library_v1";
const STORE_VIDEOS = "videos";
const BRANDING_KEY = "dentagest_clinic_branding_profile_v1";

// ============================================================================
// 1. SET-ONCE CLINIC BRANDING MEMORY (Zero Repeat Typing)
// ============================================================================

export function loadClinicBrandingProfile(): SavedClinicBrandingProfile {
  const fallback: SavedClinicBrandingProfile = {
    nameOverlay: {
      enabled: true,
      text: "",
      fontId: "playfair_display",
      colorHex: "#FFFFFF",
      fontSizePx: 38,
      opacity: 0.94,
      placement: "bottom-center",
      softShadow: true,
    },
    outro: {
      enabled: true,
      durationSec: 3.0,
      clinicName: "",
      dentistName: "",
      cityOrAddress: "",
      phoneOrWhatsapp: "",
      instagramHandle: "",
      ctaLineFr: "Prenez rendez-vous par message ou WhatsApp",
      fontId: "playfair_display",
      accentColorHex: "#D4AF37",
      backgroundHex: "#0A0A0C",
    },
    defaultCaptionLanguage: "bilingual_fr_darija",
    updatedAt: new Date().toISOString(),
  };

  try {
    const raw = localStorage.getItem(BRANDING_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedClinicBrandingProfile>;
    return {
      ...fallback,
      ...parsed,
      nameOverlay: { ...fallback.nameOverlay, ...(parsed.nameOverlay ?? {}) },
      outro: { ...fallback.outro, ...(parsed.outro ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export function saveClinicBrandingProfile(profile: SavedClinicBrandingProfile): void {
  const payload: SavedClinicBrandingProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(BRANDING_KEY, JSON.stringify(payload));
}

// ============================================================================
// 2. "MES VIDÉOS" PERSISTENT GALLERY (IndexedDB — Always Reachable Offline)
// ============================================================================

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        const store = db.createObjectStore(STORE_VIDEOS, { keyPath: "id" });
        store.createIndex("by_createdAt", "createdAt", { unique: false });
        store.createIndex("by_category", "category", { unique: false });
        store.createIndex("by_patientId", "patientId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVideoToLibrary(item: SavedStudioVideo): Promise<void> {
  const db = await openLibraryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, "readwrite");
    tx.objectStore(STORE_VIDEOS).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listLibraryVideos(filter?: {
  category?: EssentialCategory;
  patientId?: string;
}): Promise<SavedStudioVideo[]> {
  const db = await openLibraryDb();
  const all: SavedStudioVideo[] = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, "readonly");
    const req = tx.objectStore(STORE_VIDEOS).getAll();
    req.onsuccess = () => resolve(req.result as SavedStudioVideo[]);
    req.onerror = () => reject(req.error);
  });

  return all
    .filter((v) => {
      if (filter?.patientId && v.patientId !== filter.patientId) return false;
      if (!filter?.category || filter.category === "all") return true;
      if (filter.category === "favoris") return Boolean(v.isFavorite);
      return v.category === filter.category;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function toggleFavoriteVideo(id: string): Promise<boolean> {
  const db = await openLibraryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, "readwrite");
    const store = tx.objectStore(STORE_VIDEOS);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const rec = getReq.result as SavedStudioVideo | undefined;
      if (!rec) return resolve(false);
      rec.isFavorite = !rec.isFavorite;
      store.put(rec);
      tx.oncomplete = () => resolve(Boolean(rec.isFavorite));
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function deleteLibraryVideo(id: string): Promise<void> {
  const db = await openLibraryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, "readwrite");
    tx.objectStore(STORE_VIDEOS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ============================================================================
// 3. SILENT PHOTO QUALITY GUARD (Pre-Check Exposure & Sharpness at 0 DA)
// ============================================================================

export interface PhotoQualityResult {
  status: "ready" | "needs_brightness" | "blurry";
  labelFr: string;
  avgBrightness: number;
  sharpnessScore: number;
  suggestedBrightnessMultiplier: number;
}

/**
 * Runs in <40ms on HTML5 Canvas before spending any AI credits.
 * Protects non-technical dentists from wasting credits on dark or blurry photos.
 */
export function evaluatePhotoQuality(img: HTMLImageElement): PhotoQualityResult {
  const w = 240;
  const h = Math.max(120, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      status: "ready",
      labelFr: "Photo prête",
      avgBrightness: 128,
      sharpnessScore: 100,
      suggestedBrightnessMultiplier: 1.0,
    };
  }
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Luminance & simple Laplacian edge variance
  const gray = new Float32Array(w * h);
  let sumLum = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[p] = lum;
    sumLum += lum;
  }
  const avgBrightness = sumLum / (w * h);

  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] + gray[idx + w] + gray[idx - 1] + gray[idx + 1] - 4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      count += 1;
    }
  }
  const meanLap = lapSum / Math.max(1, count);
  const sharpnessScore = lapSqSum / Math.max(1, count) - meanLap * meanLap;

  if (avgBrightness < 68) {
    return {
      status: "needs_brightness",
      labelFr: "Photo un peu sombre — éclaircir en 1 clic ?",
      avgBrightness: Math.round(avgBrightness),
      sharpnessScore: Math.round(sharpnessScore),
      suggestedBrightnessMultiplier: 1.22,
    };
  }
  if (sharpnessScore < 42) {
    return {
      status: "blurry",
      labelFr: "Photo légèrement floue — utilisez une photo plus nette si possible",
      avgBrightness: Math.round(avgBrightness),
      sharpnessScore: Math.round(sharpnessScore),
      suggestedBrightnessMultiplier: 1.0,
    };
  }
  return {
    status: "ready",
    labelFr: "Photo nette · prête pour le Studio",
    avgBrightness: Math.round(avgBrightness),
    sharpnessScore: Math.round(sharpnessScore),
    suggestedBrightnessMultiplier: 1.0,
  };
}

// ============================================================================
// 4. 1-TAP WHATSAPP PATIENT SHARE LINK
// ============================================================================

export function buildPatientWhatsAppShareUrl(params: {
  patientPhone: string;
  patientName: string;
  clinicName: string;
  googleMapsReviewUrl?: string;
}): string {
  const digits = String(params.patientPhone || "").replace(/\D/g, "");
  const normalized = digits.startsWith("213")
    ? digits
    : digits.startsWith("0") && digits.length === 10
      ? "213" + digits.slice(1)
      : digits;

  const lines = [
    `Bonjour ${params.patientName}, voici votre résultat Avant/Après réalisé au ${params.clinicName} ✨`,
    params.googleMapsReviewUrl
      ? `Si vous êtes satisfait(e) de votre prise en charge, un avis rapide sur Google nous aiderait beaucoup : ${params.googleMapsReviewUrl}`
      : `Merci pour votre confiance !`,
  ];
  return `https://wa.me/${normalized}?text=${encodeURIComponent(lines.join("\n\n"))}`;
}

// ============================================================================
// 5. ESSENTIAL MODE ("MODE ESSENTIEL") 4-CARD DEFAULT MAPPING
// ============================================================================

export const ESSENTIAL_MODE_CARDS = [
  {
    category: "blanchiment" as const,
    titleFr: "Blanchiment",
    subtitleFr: "Avant / Après lumineux",
    defaultTemplateId: "work_whitening_gel_uv",
  },
  {
    category: "composite" as const,
    titleFr: "Composite & Carie",
    subtitleFr: "Soin & restauration naturelle",
    defaultTemplateId: "work_composite_sculpt_cure",
  },
  {
    category: "detartrage" as const,
    titleFr: "Détartrage",
    subtitleFr: "Nettoyage & éclat gingival",
    defaultTemplateId: "work_ultrasonic_scaling",
  },
  {
    category: "orthodontie" as const,
    titleFr: "Orthodontie (ODF)",
    subtitleFr: "Évolution & alignement",
    defaultTemplateId: "odf_multivisit_timelapse_1080p",
  },
  {
    category: "autres" as const,
    titleFr: "Présenter mon cabinet",
    subtitleFr: "1 photo ou vidéo → le cabinet se construit",
    defaultTemplateId: "clinic_empty_to_ready_assembly",
  },
] as const;

export const HUMAN_PROGRESS_MESSAGES_FR = [
  "Préparation de vos photos…",
  "Création de votre vidéo clinique…",
  "Ajout de votre signature et carte cabinet…",
  "Enregistrement dans Mes Vidéos…",
] as const;

export type _UnusedFontImportCheck = ClassyFontId;
