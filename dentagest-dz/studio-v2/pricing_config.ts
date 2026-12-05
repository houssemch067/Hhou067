/**
 * DentaGest DZ — AI Reels Premium Pack Pricing & Credit Ledger Config
 * -------------------------------------------------------------------
 * Exchange rate baseline: 1 USD = 270 DZD (parallel market rate)
 * Target gross margin: 56% - 68% AFTER 1.4x retry safety buffer
 */

import type { Resolution } from "./dental_video_agent";

export const FX_RATE_DZD_PER_USD = 270;
export const RETRY_BUFFER_MULTIPLIER = 1.4;

export const OMNI_API_USD_PER_SEC: Record<Resolution, number> = {
  "360p": 0.023,
  "720p": 0.070,
  "1080p": 0.104,
  "4k": 0.209,
};

/** Credits charged to the clinic per video job */
export const CREDIT_COSTS = {
  DRAFT_360P_PREVIEW: 5,       // 5-8s 360p draft (~35-50 DA raw cost)
  STANDARD_720P_REEL: 20,      // 5-6s 720p Reel (~95-115 DA raw cost)
  EXTENDED_720P_REEL: 30,      // 7-10s 720p Reel (~135-190 DA raw cost)
  HD_1080P_REEL: 35,           // 5-6s 1080p HD Reel (~140-170 DA raw cost)
  MULTI_STAGE_ORTHO_3SEG: 45,  // 3 chained 4s 720p segments (~230 DA raw cost)
  CONVERSATIONAL_EDIT: 15,     // Multi-turn refineVideo @ 720p
  FLAGSHIP_DSD_CINEMA_720P: 75,  // 3-segment 22s 4-photo Full-Face + Macro DSD Cinema (~420 DA raw cost)
  FLAGSHIP_DSD_CINEMA_1080P: 95, // 3-segment 22s Full HD 1080p DSD Cinema (~600 DA raw cost)
} as const;

export interface PremiumPack {
  id: "topup_express" | "pack_decouverte" | "pack_cabinet_pro" | "pack_clinique_vip";
  nameFr: string;
  nameEn: string;
  nameAr: string;
  billing: "one_time" | "monthly";
  priceDzd: number;
  credits: number;
  approxStandardReels: number;
  popular?: boolean;
  featuresFr: string[];
  allow1080p: boolean;
  allowCustomBranding: boolean;
  allowMultiStageOrtho: boolean;
}

export const DENTAGEST_AI_REELS_PACKS: PremiumPack[] = [
  {
    id: "topup_express",
    nameFr: "Recharge Express",
    nameEn: "Express Top-Up",
    nameAr: "تعبئة سريعة",
    billing: "one_time",
    priceDzd: 1500,
    credits: 50,
    approxStandardReels: 2,
    featuresFr: [
      "50 crédits IA (valables sans expiration)",
      "2 à 3 Reels viraux 720p + aperçus 360p",
      "Accès aux 18 templates dentaires",
    ],
    allow1080p: false,
    allowCustomBranding: false,
    allowMultiStageOrtho: false,
  },
  {
    id: "pack_decouverte",
    nameFr: "Pack Découverte",
    nameEn: "Starter Pack",
    nameAr: "باقة البداية",
    billing: "monthly",
    priceDzd: 2900,
    credits: 100,
    approxStandardReels: 5,
    featuresFr: [
      "100 crédits / mois (~5 Reels 720p)",
      "Recommandation IA du meilleur template",
      "Aperçus brouillon 360p à 5 crédits",
      "Accès aux 18 templates viraux",
    ],
    allow1080p: false,
    allowCustomBranding: true,
    allowMultiStageOrtho: false,
  },
  {
    id: "pack_cabinet_pro",
    nameFr: "Pack Cabinet Pro",
    nameEn: "Clinic Pro Pack",
    nameAr: "باقة العيادة برو",
    billing: "monthly",
    priceDzd: 5900,
    credits: 260,
    approxStandardReels: 13,
    popular: true,
    featuresFr: [
      "260 crédits / mois (~13 Reels 720p)",
      "Export HD 1080p inclus",
      "Logo & cadre personnalisé du cabinet",
      "Time-lapse Orthodontie multi-étapes",
      "Retouches IA conversationnelles",
    ],
    allow1080p: true,
    allowCustomBranding: true,
    allowMultiStageOrtho: true,
  },
  {
    id: "pack_clinique_vip",
    nameFr: "Pack Clinique VIP",
    nameEn: "VIP Clinic Pack",
    nameAr: "باقة العيادة VIP",
    billing: "monthly",
    priceDzd: 11900,
    credits: 600,
    approxStandardReels: 30,
    featuresFr: [
      "600 crédits / mois (~30 Reels — 1/jour)",
      "Export HD 1080p & priorité de rendu",
      "Branding complet multi-praticiens",
      "Tous les templates + Time-lapse Ortho",
      "Support prioritaire WhatsApp",
    ],
    allow1080p: true,
    allowCustomBranding: true,
    allowMultiStageOrtho: true,
  },
];

/** Calculate exact credit cost for a job */
export function calculateJobCredits(params: {
  resolution: Resolution;
  durationSec: number;
  isDraft?: boolean;
  segmentCount?: number;
}): number {
  if (params.isDraft || params.resolution === "360p") {
    return CREDIT_COSTS.DRAFT_360P_PREVIEW * (params.segmentCount ?? 1);
  }
  if ((params.segmentCount ?? 1) > 1) {
    return 15 * (params.segmentCount ?? 1); // 45 credits for 3-segment ortho
  }
  if (params.resolution === "1080p") {
    return CREDIT_COSTS.HD_1080P_REEL;
  }
  return params.durationSec <= 6
    ? CREDIT_COSTS.STANDARD_720P_REEL
    : CREDIT_COSTS.EXTENDED_720P_REEL;
}

/** Internal admin helper: compute true DZD COGS at 270 DA/USD */
export function estimateCogsDzd(
  durationSec: number,
  resolution: Resolution,
  includeRetryBuffer = true
): number {
  const clamped = Math.min(10, Math.max(3, Math.round(durationSec)));
  const usd = clamped * OMNI_API_USD_PER_SEC[resolution] + 0.004;
  const dzd = usd * FX_RATE_DZD_PER_USD;
  return Math.round(includeRetryBuffer ? dzd * RETRY_BUFFER_MULTIPLIER : dzd);
}

/** Growth & retention credit incentives (near-zero acquisition cost) */
export const GROWTH_INCENTIVES = {
  FREE_TRIAL_CREDITS: 15,         // 1 Photo + 1 Aperçu Rapide (~45 DA cost) with subtle DentaGest watermark
  REFERRAL_BONUS_CREDITS: 50,     // Awarded when a referred colleague activates Studio Pro (~400 DA cost for 5,900 DA/mo MRR)
  STUDIO_PRO_ANNUAL_DZD: 59000,   // 2 months free upfront cash-flow tier
} as const;
