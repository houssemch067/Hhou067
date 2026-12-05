/**
 * DentaGest DZ — AI Studio Agent v2 (Video + Photo AI + Realism Engine)
 * ---------------------------------------------------------------------
 * Powers:
 *  - 6 Clinical Photo AI Models (Nano Banana 2.1: New Smile BL1-A3, Gingivectomy,
 *    Distal Occlusion, Studio Portrait, 3D Face Grid, DSD Blueprint)
 *  - 30 Hyper-Realistic Viral Video Templates (Gemini Omni 1.2 Flash)
 *  - Automatic Realism Directive injection (DSLR 85mm skin pores & enamel texture)
 *  - 360p Draft -> 1-Tap Quick-Fix Chips -> Approved Draft Upscale (720p/1080p)
 *  - Auto-QC Vision Check (detects incomplete Before->After switches before billing)
 *  - One-Time Batch Preview Generator (builds Dentiphoto-style looping card previews at ~$0.09 each)
 *
 * Install: npm install @google/genai
 */

import fs from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

export type Resolution = "360p" | "720p" | "1080p" | "4k";
export type AspectRatio = "9:16" | "16:9";

export interface PhotoModelTemplate {
  id: string;
  name: string;
  nameFr: string;
  category: string;
  credits: number;
  inputs: string[];
  options?: Record<string, string[]>;
  prompt_template: string;
}

export interface IntermediateStageSpec {
  stage_id: string;
  labelFr: string;
  labelEn: string;
  optional_upload_hint_fr: string;
  nanobanana_prompt: string;
  segment_in_prompt: string;
  segment_out_prompt: string;
}

export interface VideoTemplateV2 {
  id: string;
  name: string;
  nameFr: string;
  category:
    | "live_smile_transitions"
    | "ortho_and_intraoral"
    | "clinical_case_breakdowns"
    | "viral_prop_reels"
    | "viral_clinic_branding";
  mode: "first_last_frame" | "multi_stage_or_first_last" | "single_image";
  recommended_cases: string[];
  duration_sec: number;
  aspect_ratio: AspectRatio;
  credits_720p: number;
  credits_360p_draft: number;
  prompt_template: string;
  preview_video_url?: string;
  preview_poster_url?: string;
  supports_optional_intermediate_photos?: boolean;
  auto_nanobanana_if_only_two_photos?: boolean;
  intermediate_stages?: IntermediateStageSpec[];
}

export interface QuickFixPreset {
  id: string;
  labelFr: string;
  labelEn: string;
  credits: number;
  instruction: string;
}

export interface StudioCatalogV2 {
  version: string;
  video_model: string;
  photo_model: string;
  router_model: string;
  realism_directive: string;
  quick_fix_presets: QuickFixPreset[];
  photo_models: PhotoModelTemplate[];
  video_templates: VideoTemplateV2[];
}

export interface VideoRenderResult {
  interactionId: string;
  templateId: string;
  resolution: Resolution;
  durationSec: number;
  estimatedCostUsd: number;
  videoUri?: string;
  videoBase64?: string;
}

export interface QualityCheckResult {
  passed: boolean;
  confidence: number;
  issue?: string;
  suggestedQuickFixId?: string;
}

const RATE_PER_SEC_USD: Record<Resolution, number> = {
  "360p": 0.023,
  "720p": 0.070,
  "1080p": 0.104,
  "4k": 0.209,
};

export class DentalStudioAgentV2 {
  private ai: GoogleGenAI;
  private catalog: StudioCatalogV2;

  constructor(options: { apiKey?: string; catalog: StudioCatalogV2 }) {
    this.ai = new GoogleGenAI({ apiKey: options.apiKey ?? process.env.GEMINI_API_KEY });
    this.catalog = options.catalog;
  }

  static async fromCatalogFile(catalogPath: string, apiKey?: string): Promise<DentalStudioAgentV2> {
    const raw = await fs.readFile(catalogPath, "utf-8");
    return new DentalStudioAgentV2({ apiKey, catalog: JSON.parse(raw) as StudioCatalogV2 });
  }

  getCatalog(): StudioCatalogV2 {
    return this.catalog;
  }

  getQuickFixPresets(): QuickFixPreset[] {
    return this.catalog.quick_fix_presets;
  }

  estimateVideoCostUsd(durationSec: number, resolution: Resolution, segmentCount = 1): number {
    const clamped = Math.min(10, Math.max(3, Math.round(durationSec)));
    return Number((clamped * RATE_PER_SEC_USD[resolution] * segmentCount + 0.004 * segmentCount).toFixed(3));
  }

  /** Build final prompt with variable substitution + global photorealism directive */
  buildPrompt(templatePrompt: string, variables: Record<string, string> = {}, injectRealism = true): string {
    const filled = templatePrompt.replace(/\{\{(\w+)\|([^}]+)\}\}/g, (_, key: string, fallback: string) => {
      return variables[key]?.trim() || fallback;
    });
    return injectRealism ? `${filled} ${this.catalog.realism_directive}` : filled;
  }

  // ---------------------------------------------------------------------------
  // 1. CLINICAL PHOTO AI MODELS (New Smile BL1-A3, Gingivectomy, Occlusion...)
  // ---------------------------------------------------------------------------
  async generateClinicalPhoto(params: {
    photoModelId: string;
    imagePath: string;
    variables?: Record<string, string>;
  }): Promise<{ imageBase64: string; mimeType: string; photoModelId: string }> {
    const modelTpl = this.catalog.photo_models.find((m) => m.id === params.photoModelId);
    if (!modelTpl) throw new Error(`Unknown photoModelId "${params.photoModelId}"`);

    const img = await this.readImageAsBase64(params.imagePath);
    const prompt = this.buildPrompt(modelTpl.prompt_template, params.variables, true);

    const response = await this.ai.models.generateContent({
      model: this.catalog.photo_model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: img.data, mimeType: img.mimeType } },
            { text: prompt },
          ],
        },
      ],
      config: { responseModalities: ["IMAGE"] },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imgPart = parts.find((p: any) => p.inlineData?.data);
    if (!imgPart?.inlineData?.data) {
      throw new Error(`No image returned by ${this.catalog.photo_model} for ${params.photoModelId}`);
    }

    return {
      imageBase64: imgPart.inlineData.data,
      mimeType: imgPart.inlineData.mimeType ?? "image/png",
      photoModelId: modelTpl.id,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. VIDEO GENERATION (Strict 2-Image Before->After OR Single-Image)
  // ---------------------------------------------------------------------------
  async generateVideo(params: {
    templateId: string;
    /** Pass pre-aligned [beforePath, afterPath] for transitions, or [singlePath] for single-image Reels */
    imagePaths: string[];
    resolution?: Resolution;
    durationSec?: number;
    draftMode?: boolean;
    variables?: Record<string, string>;
    seed?: number;
  }): Promise<VideoRenderResult> {
    const tpl = this.catalog.video_templates.find((t) => t.id === params.templateId);
    if (!tpl) throw new Error(`Unknown templateId "${params.templateId}"`);

    const isTwoFrame = tpl.mode !== "single_image";
    if (isTwoFrame && params.imagePaths.length < 2) {
      throw new Error(`Template "${tpl.id}" requires 2 images (Before and After).`);
    }

    const resolution: Resolution = params.draftMode ? "360p" : (params.resolution ?? "720p");
    const maxAllowed = isTwoFrame ? 10 : 15;
    const durationSec = Math.min(maxAllowed, Math.max(3, Math.round(params.durationSec ?? tpl.duration_sec)));
    const prompt = this.buildPrompt(tpl.prompt_template, params.variables, true);

    const selectedPaths = isTwoFrame
      ? [params.imagePaths[0], params.imagePaths[params.imagePaths.length - 1]]
      : [params.imagePaths[0]];

    const encodedImages = await Promise.all(selectedPaths.map((p) => this.readImageAsBase64(p)));

    const inputPayload = [
      ...encodedImages.map((img) => ({ type: "image", data: img.data, mime_type: img.mimeType })),
      { type: "text", text: prompt },
    ];

    const interaction = await (this.ai as any).interactions.create({
      model: this.catalog.video_model,
      input: inputPayload,
      response_format: {
        type: "video",
        delivery: "uri",
        duration: `${durationSec}s`,
        resolution,
        aspect_ratio: tpl.aspect_ratio,
      },
      generation_config: params.seed !== undefined ? { seed: params.seed } : undefined,
      background: true,
      store: true,
    });

    const completed = await this.pollInteraction(interaction.id);
    const out = this.extractVideoOutput(completed);

    return {
      interactionId: interaction.id,
      templateId: tpl.id,
      resolution,
      durationSec,
      estimatedCostUsd: this.estimateVideoCostUsd(durationSec, resolution),
      videoUri: out.uri,
      videoBase64: out.data,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. 1-TAP QUICK-FIX CHIPS & APPROVED DRAFT UPSCALE (via previous_interaction_id)
  // ---------------------------------------------------------------------------
  async applyQuickFix(params: {
    previousInteractionId: string;
    quickFixIdOrCustomText: string;
    resolution?: Resolution;
    durationSec?: number;
  }): Promise<VideoRenderResult> {
    const preset = this.catalog.quick_fix_presets.find((q) => q.id === params.quickFixIdOrCustomText);
    const instruction = preset ? preset.instruction : params.quickFixIdOrCustomText;
    const resolution: Resolution = params.resolution ?? "720p";
    const durationSec = Math.min(10, Math.max(3, Math.round(params.durationSec ?? 6)));

    const interaction = await (this.ai as any).interactions.create({
      model: this.catalog.video_model,
      previous_interaction_id: params.previousInteractionId,
      input: `${instruction} ${this.catalog.realism_directive}`,
      response_format: {
        type: "video",
        delivery: "uri",
        duration: `${durationSec}s`,
        resolution,
      },
      background: true,
      store: true,
    });

    const completed = await this.pollInteraction(interaction.id);
    const out = this.extractVideoOutput(completed);

    return {
      interactionId: interaction.id,
      templateId: preset ? `quickfix:${preset.id}` : "quickfix:custom",
      resolution,
      durationSec,
      estimatedCostUsd: this.estimateVideoCostUsd(durationSec, resolution),
      videoUri: out.uri,
      videoBase64: out.data,
    };
  }

  /**
   * Upscale an approved 360p/720p interaction to 720p or 1080p while keeping
   * the exact approved animation intact (avoids re-rolling from scratch).
   */
  async upscaleApprovedVideo(
    previousInteractionId: string,
    targetResolution: "720p" | "1080p" | "4k" = "1080p",
    durationSec = 6
  ): Promise<VideoRenderResult> {
    const interaction = await (this.ai as any).interactions.create({
      model: this.catalog.video_model,
      previous_interaction_id: previousInteractionId,
      input: `Upscale this exact video to ${targetResolution} preserving all motion, tooth anatomy, and natural skin texture.`,
      response_format: {
        type: "video",
        delivery: "uri",
        duration: `${Math.min(10, Math.max(3, durationSec))}s`,
        resolution: targetResolution,
      },
      background: true,
      store: true,
    });

    const completed = await this.pollInteraction(interaction.id);
    const out = this.extractVideoOutput(completed);

    return {
      interactionId: interaction.id,
      templateId: "upscale",
      resolution: targetResolution,
      durationSec,
      estimatedCostUsd: this.estimateVideoCostUsd(durationSec, targetResolution),
      videoUri: out.uri,
      videoBase64: out.data,
    };
  }

  // ---------------------------------------------------------------------------
  // 4. AUTO-QC VISION CHECK (Catch incomplete smile swaps before billing!)
  // ---------------------------------------------------------------------------
  async verifyTransformationComplete(params: {
    targetAfterImagePath: string;
    extractedLastFramePath: string;
  }): Promise<QualityCheckResult> {
    const [afterImg, lastFrame] = await Promise.all([
      this.readImageAsBase64(params.targetAfterImagePath),
      this.readImageAsBase64(params.extractedLastFramePath),
    ]);

    const res = await this.ai.models.generateContent({
      model: this.catalog.router_model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: afterImg.data, mimeType: afterImg.mimeType } },
            { inlineData: { data: lastFrame.data, mimeType: lastFrame.mimeType } },
            {
              text: [
                "Compare Image 1 (the real target After dental photo) with Image 2 (the final frame of an AI-generated transition video).",
                "Did the video completely transform the teeth to match Image 1 without leftover gaps, discoloration, or severe facial warping?",
                'Return strict JSON: { "passed": boolean, "confidence": number, "issue": string | null, "suggestedQuickFixId": "complete_smile_faster" | "more_natural_realism" | null }',
              ].join("\n"),
            },
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });

    return JSON.parse(res.text ?? '{"passed":true,"confidence":0.5}') as QualityCheckResult;
  }

  // ---------------------------------------------------------------------------
  // 5. ONE-TIME CATALOG PREVIEW GENERATOR (Dentiphoto-style looping cards!)
  // ---------------------------------------------------------------------------
  /**
   * Run ONCE during setup using sample clinic photos to generate 4-second 360p
   * looping preview clips for every template (~$0.09 / ~25 DA per template!).
   * Upload the resulting MP4s to Cloudflare R2 / Supabase Storage and store URLs
   * in `preview_video_url` so dentists browse live previews at 0 DA ongoing cost.
   */
  async generateCatalogPreview(params: {
    templateId: string;
    sampleBeforePath: string;
    sampleAfterPath: string;
  }): Promise<VideoRenderResult> {
    return this.generateVideo({
      templateId: params.templateId,
      imagePaths: [params.sampleBeforePath, params.sampleAfterPath],
      draftMode: true,
      durationSec: 4, // ~$0.092 USD (~25 DA) one-time preview clip!
    });
  }

  private async pollInteraction(interactionId: string, timeoutMs = 240_000): Promise<any> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const state = await (this.ai as any).interactions.get(interactionId);
      if (state.status === "completed") return state;
      if (state.status === "failed" || state.status === "cancelled") {
        throw new Error(`Omni job ${interactionId} ${state.status}: ${JSON.stringify(state.error ?? state)}`);
      }
      await new Promise((r) => setTimeout(r, 5_000));
    }
    throw new Error(`Timed out waiting for interaction ${interactionId}`);
  }

  private extractVideoOutput(interaction: any): { uri?: string; data?: string } {
    const outputs: any[] = interaction.outputs ?? [];
    const videoPart = outputs.find((o) => o.type === "video");
    if (!videoPart) throw new Error(`No video output in interaction ${interaction.id}`);
    return { uri: videoPart.uri, data: videoPart.data };
  }

  private async readImageAsBase64(filePath: string): Promise<{ data: string; mimeType: string }> {
    const buf = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
    };
    return { data: buf.toString("base64"), mimeType: mimeMap[ext] ?? "image/jpeg" };
  }

  // ---------------------------------------------------------------------------
  // 6. 1-CLICK INSTAGRAM / FACEBOOK CAPTION GENERATOR (FR / DARIJA / BILINGUAL)
  // ---------------------------------------------------------------------------
  async generateCaseCaption(params: {
    caseType: string;
    clinicName: string;
    city?: string;
    language: "fr" | "darija" | "bilingual_fr_darija";
    whatsappOrPhone?: string;
  }): Promise<{ hook: string; caption: string; hashtags: string[]; whatsappReviewMsg: string }> {
    const res = await this.ai.models.generateContent({
      model: this.catalog.router_model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "You are a luxury dental clinic social media copywriter in Algeria.",
                `Write a short, tasteful, high-converting Instagram/Facebook Reel caption for a REAL dental case (${params.caseType}) by ${params.clinicName} in ${params.city ?? "Algérie"}.`,
                `Language mode: ${params.language}. Tone: calm, trustworthy medical authority (never salesy spam).`,
                `Include a soft booking CTA (DM or WhatsApp ${params.whatsappOrPhone ?? ""}) and 6 relevant local hashtags.`,
                "Also write a polite 2-sentence WhatsApp message the clinic can send to this patient along with their transformation video to ask for a 5-star Google Maps review.",
                'Return strict JSON: { "hook": string, "caption": string, "hashtags": string[], "whatsappReviewMsg": string }',
              ].join("\n"),
            },
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });

    return JSON.parse(res.text ?? "{}") as {
      hook: string;
      caption: string;
      hashtags: string[];
      whatsappReviewMsg: string;
    };
  }


  // ---------------------------------------------------------------------------
  // 7. v3.8.0 REAL CLINICAL PROTOCOL ENGINE (2-PHOTO AUTO-NANOBANANA OR 3+ REAL PHOTOS)
  // ---------------------------------------------------------------------------
  /**
   * Resolves the ordered clinical keyframes for ANY template:
   *  - If the dentist uploads only 2 photos (Before + After) and the template defines
   *    `intermediate_stages`, automatically generates realistic pixel-locked intermediate
   *    clinical photos using `nano-banana-2.1` (~10 DA/frame) anchored to the real Before photo.
   *  - If the dentist uploads their own real intermediate clinical photos (e.g., prepared cavity,
   *    blue gingival barrier, try-in, or monthly ortho visits), uses them directly at 0 DA extra cost.
   */
  async resolveProtocolKeyframes(params: {
    templateId: string;
    beforeImagePath: string;
    afterImagePath: string;
    /** Optional dentist-uploaded intermediate photos keyed by stage_id (or ordered extra paths) */
    uploadedStages?: Record<string, string>;
    /** Extra ordered real clinic photos when dentist uploads 3..15 photos freely */
    extraOrderedPhotoPaths?: string[];
    /** When true (default), auto-generates missing intermediate clinical stages via Nano Banana */
    autoGenerateMissingStages?: boolean;
    outputDir?: string;
  }): Promise<{
    orderedFramePaths: string[];
    generatedStageIds: string[];
    segmentPrompts: string[];
    nanobananaFramesGenerated: number;
  }> {
    const tpl = this.catalog.video_templates.find((t) => t.id === params.templateId);
    if (!tpl) throw new Error(`Unknown templateId "${params.templateId}"`);

    const orderedFramePaths: string[] = [params.beforeImagePath];
    const generatedStageIds: string[] = [];
    const segmentPrompts: string[] = [];
    const autoGen = params.autoGenerateMissingStages !== false;
    const stages = tpl.intermediate_stages ?? [];

    // Case A: Dentist uploaded arbitrary ordered extra clinic photos (e.g. 3..15 progress photos)
    if (params.extraOrderedPhotoPaths && params.extraOrderedPhotoPaths.length > 0) {
      orderedFramePaths.push(...params.extraOrderedPhotoPaths, params.afterImagePath);
      for (let i = 0; i < orderedFramePaths.length - 1; i += 1) {
        segmentPrompts.push(tpl.prompt_template);
      }
      return { orderedFramePaths, generatedStageIds, segmentPrompts, nanobananaFramesGenerated: 0 };
    }

    // Case B: Template has structured clinical protocol intermediate_stages
    if (stages.length > 0) {
      const outDir = params.outputDir ?? path.dirname(params.beforeImagePath);
      let prevPath = params.beforeImagePath;

      for (const stage of stages) {
        const dentistProvided = params.uploadedStages?.[stage.stage_id];
        if (dentistProvided) {
          orderedFramePaths.push(dentistProvided);
          segmentPrompts.push(stage.segment_in_prompt);
          prevPath = dentistProvided;
        } else if (autoGen && tpl.auto_nanobanana_if_only_two_photos !== false) {
          const ref = await this.readImageAsBase64(prevPath);
          const response = await this.ai.models.generateContent({
            model: this.catalog.photo_model,
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType: ref.mimeType, data: ref.data } },
                  { text: stage.nanobanana_prompt },
                ],
              },
            ],
            config: { responseModalities: ["IMAGE"] },
          });

          const imgPart = response.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
          if (!imgPart?.inlineData?.data) {
            throw new Error(`Nano Banana failed to generate intermediate stage "${stage.stage_id}"`);
          }

          const stagePath = path.join(outDir, `${params.templateId}_${stage.stage_id}_${Date.now()}.jpg`);
          await fs.writeFile(stagePath, Buffer.from(imgPart.inlineData.data, "base64"));
          orderedFramePaths.push(stagePath);
          generatedStageIds.push(stage.stage_id);
          segmentPrompts.push(stage.segment_in_prompt);
          prevPath = stagePath;
        }
      }

      orderedFramePaths.push(params.afterImagePath);
      const lastStage = stages[stages.length - 1];
      segmentPrompts.push(lastStage ? lastStage.segment_out_prompt : tpl.prompt_template);

      return {
        orderedFramePaths,
        generatedStageIds,
        segmentPrompts,
        nanobananaFramesGenerated: generatedStageIds.length,
      };
    }

    // Fallback: Direct 2-photo Before -> After
    orderedFramePaths.push(params.afterImagePath);
    segmentPrompts.push(tpl.prompt_template);
    return { orderedFramePaths, generatedStageIds, segmentPrompts, nanobananaFramesGenerated: 0 };
  }


  // ---------------------------------------------------------------------------
  // 8. v4.1.0 EMPTY ROOM -> REAL CLINIC ASSEMBLY (1-PHOTO AUTO EMPTY ROOM)
  // ---------------------------------------------------------------------------
  /**
   * Takes a single real photo of ANY dentist's finished clinic (any chair brand/model,
   * any cabinets/decor) and uses `nano-banana-2.1` to generate a pixel-locked Empty Room
   * starting frame, returning both frame paths + the brand-agnostic realistic-physics
   * assembly prompt ready for Omni 1.2 Flash (firstFrame -> lastFrame).
   */
  async prepareClinicAssemblyFrames(params: {
    realClinicPhotoPath: string;
    includeDentistWalkIn?: boolean;
    outputDir?: string;
  }): Promise<{
    firstFrameEmptyRoomPath: string;
    lastFrameRealClinicPath: string;
    assemblyPrompt: string;
  }> {
    const tpl = this.catalog.video_templates.find(
      (t) => t.id === "clinic_empty_to_ready_assembly"
    ) as any;
    if (!tpl) throw new Error('Template "clinic_empty_to_ready_assembly" not found in catalog');

    const ref = await this.readImageAsBase64(params.realClinicPhotoPath);
    const response = await this.ai.models.generateContent({
      model: this.catalog.photo_model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: ref.mimeType, data: ref.data } },
            { text: tpl.empty_room_nanobanana_prompt },
          ],
        },
      ],
      config: { responseModalities: ["IMAGE"] },
    });

    const imgPart = response.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
    if (!imgPart?.inlineData?.data) {
      throw new Error("Failed to generate pixel-locked empty room starting frame.");
    }

    const outDir = params.outputDir ?? path.dirname(params.realClinicPhotoPath);
    const emptyPath = path.join(outDir, `clinic_empty_room_${Date.now()}.jpg`);
    await fs.writeFile(emptyPath, Buffer.from(imgPart.inlineData.data, "base64"));

    const prompt = params.includeDentistWalkIn
      ? `${tpl.prompt_template}${tpl.optional_dentist_walkin_suffix ?? ""}`
      : tpl.prompt_template;

    return {
      firstFrameEmptyRoomPath: emptyPath,
      lastFrameRealClinicPath: params.realClinicPhotoPath,
      assemblyPrompt: prompt,
    };
  }


  /**
   * v4.2.0 — Supports BOTH 1 clinic photo OR a recorded clinic walkthrough video:
   *  - Photo input: Empty Room -> Real Clinic Photo.
   *  - Video input: Pass the extracted first frame (`extractedFirstFramePath`) of the
   *    dentist's recorded clinic video so the room assembles seamlessly into Frame 0,
   *    then `buildSeamlessAssemblyToRealVideoArgs()` stitches straight into their live video.
   *  - `includeDentistWalkIn` defaults strictly to `false` (100% optional).
   */
  async prepareClinicAssemblyFromMedia(params: {
    inputType: "photo" | "video";
    /** For "photo": the clinic photo path. For "video": the extracted Frame 0 JPEG path of the dentist's video. */
    targetClinicFramePath: string;
    /** Only when inputType === "video": original recorded clinic video path to stitch after assembly. */
    originalClinicVideoPath?: string;
    includeDentistWalkIn?: boolean;
    outputDir?: string;
  }): Promise<{
    inputType: "photo" | "video";
    firstFrameEmptyRoomPath: string;
    lastFrameTargetPath: string;
    assemblyPrompt: string;
    stitchAfterWithVideoPath?: string;
  }> {
    const prepared = await this.prepareClinicAssemblyFrames({
      realClinicPhotoPath: params.targetClinicFramePath,
      includeDentistWalkIn: Boolean(params.includeDentistWalkIn),
      outputDir: params.outputDir,
    });
    return {
      inputType: params.inputType,
      firstFrameEmptyRoomPath: prepared.firstFrameEmptyRoomPath,
      lastFrameTargetPath: prepared.lastFrameRealClinicPath,
      assemblyPrompt: prepared.assemblyPrompt,
      stitchAfterWithVideoPath:
        params.inputType === "video" ? params.originalClinicVideoPath : undefined,
    };
  }


  // ---------------------------------------------------------------------------
  // 9. v4.6.0 FLAGSHIP DSD CINEMA PLAN (4 PHOTOS + OPTIONAL EYE PRIVACY MASK)
  // ---------------------------------------------------------------------------
  /**
   * Builds the 3-segment execution plan for `flagship_dsd_cinema_transformation`
   * (75 credits @ 720p / 95 credits @ 1080p) using:
   *  - fullFaceBefore + fullFaceAfter (pre-masked via `buildEyePrivacyMaskArgs` if hidePatientEyes !== "none")
   *  - mouthCloseupBefore + mouthCloseupAfter
   */
  prepareFlagshipDsdCinemaPlan(params: {
    fullFaceBeforePath: string;
    fullFaceAfterPath: string;
    mouthCloseupBeforePath: string;
    mouthCloseupAfterPath: string;
    hidePatientEyes?: "none" | "obsidian_bar" | "frosted_blur";
    resolution?: "720p" | "1080p";
  }): {
    templateId: "flagship_dsd_cinema_transformation";
    creditsRequired: number;
    eyePrivacyMode: "none" | "obsidian_bar" | "frosted_blur";
    segments: Array<{
      act: string;
      firstFramePath: string;
      lastFramePath: string;
      durationSec: number;
      prompt: string;
    }>;
  } {
    const tpl = this.catalog.video_templates.find(
      (t) => t.id === "flagship_dsd_cinema_transformation"
    ) as any;
    if (!tpl) throw new Error('Template "flagship_dsd_cinema_transformation" not found');

    const res = params.resolution ?? "720p";
    const eyeMode = params.hidePatientEyes ?? "none";
    const eyeDirective =
      eyeMode !== "none"
        ? " Strictly keep the patient's masked/blurred eye privacy band 100% intact and opaque across every single frame."
        : "";

    return {
      templateId: "flagship_dsd_cinema_transformation",
      creditsRequired: res === "1080p" ? 95 : 75,
      eyePrivacyMode: eyeMode,
      segments: [
        {
          act: "act1_facial_dsd_to_macro",
          firstFramePath: params.fullFaceBeforePath,
          lastFramePath: params.mouthCloseupBeforePath,
          durationSec: 6,
          prompt: `${tpl.segment_prompts.act1_facial_dsd_to_macro}${eyeDirective}`,
        },
        {
          act: "act2_macro_makeover_golden_ratio",
          firstFramePath: params.mouthCloseupBeforePath,
          lastFramePath: params.mouthCloseupAfterPath,
          durationSec: 8,
          prompt: tpl.segment_prompts.act2_macro_makeover_golden_ratio,
        },
        {
          act: "act3_full_face_reveal",
          firstFramePath: params.fullFaceBeforePath,
          lastFramePath: params.fullFaceAfterPath,
          durationSec: 6,
          prompt: `${tpl.segment_prompts.act3_full_face_reveal}${eyeDirective}`,
        },
      ],
    };
  }

}
