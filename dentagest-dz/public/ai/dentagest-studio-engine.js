/**
 * DentaGest DZ — Studio Auto-Crop & Before/After Video Engine
 * -----------------------------------------------------------
 * Pure client-side HTML5 Canvas + MediaRecorder engine:
 *  1. Converts Gemini normalized box_2d [y0, x0, y1, x1] (0..1000) into
 *     pixel-accurate, aspect-ratio-fitted, rotation-straightened dental crops.
 *  2. Generates smooth Before/After showcase videos (9:16 Reels, 1:1 Square, 4:5)
 *     with slider wipe (Dentiphoto-style), crossfade, or split reveal transitions,
 *     monochrome AVANT / APRÈS pills, and subtle clinic watermark.
 */

export const STUDIO_DIMENSIONS = {
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "16:9": { width: 1920, height: 1080 },
};

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger l'image dans le Studio."));
    img.src = src;
  });
}

export function dataUrlToBase64(dataUrl) {
  const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Format image invalide (data URL base64 attendue).");
  }
  return { mimeType: match[1], base64: match[2] };
}

/**
 * Downscales an image before sending it to the vision auto-crop endpoint
 * so uploads are fast even on mobile 4G in Algeria.
 */
export async function compressForVision(dataUrl, maxSide = 1024) {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const jpegUrl = canvas.toDataURL("image/jpeg", 0.82);
  return dataUrlToBase64(jpegUrl);
}

/**
 * Applies Gemini's [y0, x0, y1, x1] (0..1000) crop box + rotation + subtle
 * exposure tuning to produce a clean Studio image matching the target aspect ratio.
 */
export async function applySmartCrop(dataUrl, cropMeta, aspectRatio = "9:16") {
  const img = await loadImage(dataUrl);
  const target = STUDIO_DIMENSIONS[aspectRatio] || STUDIO_DIMENSIONS["9:16"];
  const [y0n, x0n, y1n, x1n] = cropMeta.box_2d || [150, 150, 850, 850];

  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;

  // Convert normalized 0..1000 coordinates to source pixels
  const boxX = (x0n / 1000) * srcW;
  const boxY = (y0n / 1000) * srcH;
  const boxW = Math.max(20, ((x1n - x0n) / 1000) * srcW);
  const boxH = Math.max(20, ((y1n - y0n) / 1000) * srcH);

  // Add comfortable aesthetic padding (~14%) around the detected smile/arch
  const padFactor = 1.14;
  let cropW = boxW * padFactor;
  let cropH = boxH * padFactor;

  // Expand crop box to match target aspect ratio without stretching
  const targetRatio = target.width / target.height;
  if (cropW / cropH > targetRatio) {
    cropH = cropW / targetRatio;
  } else {
    cropW = cropH * targetRatio;
  }

  // Clamp to image bounds while keeping center aligned on the smile
  const centerX = boxX + boxW / 2;
  const centerY = boxY + boxH / 2;

  if (cropW > srcW) {
    cropW = srcW;
    cropH = cropW / targetRatio;
  }
  if (cropH > srcH) {
    cropH = srcH;
    cropW = cropH * targetRatio;
  }

  const sx = Math.max(0, Math.min(srcW - cropW, centerX - cropW / 2));
  const sy = Math.max(0, Math.min(srcH - cropH, centerY - cropH / 2));

  const canvas = document.createElement("canvas");
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext("2d");

  const brightness = cropMeta.brightness_adjust || 1.0;
  const contrast = cropMeta.contrast_adjust || 1.0;
  const rotationRad = ((cropMeta.rotation_deg || 0) * Math.PI) / 180;

  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, target.width, target.height);

  ctx.save();
  ctx.filter = `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)})`;
  ctx.translate(target.width / 2, target.height / 2);
  if (Math.abs(rotationRad) > 0.002) {
    // Slight zoom compensation (~1.06) so rotated edges never show black triangles
    ctx.rotate(rotationRad);
    ctx.scale(1.06, 1.06);
  }
  ctx.drawImage(
    img,
    sx,
    sy,
    cropW,
    cropH,
    -target.width / 2,
    -target.height / 2,
    target.width,
    target.height
  );
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    width: target.width,
    height: target.height,
    pixelBox: {
      x: Math.round(sx),
      y: Math.round(sy),
      width: Math.round(cropW),
      height: Math.round(cropH),
    },
  };
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function drawCover(ctx, img, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > canvasRatio) {
    sw = img.naturalHeight * canvasRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / canvasRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function drawPill(ctx, text, x, y, align = "left", inverted = false) {
  ctx.save();
  ctx.font = "600 30px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  const metrics = ctx.measureText(text);
  const padX = 24;
  const pillW = metrics.width + padX * 2;
  const pillH = 54;
  const drawX = align === "right" ? x - pillW : align === "center" ? x - pillW / 2 : x;

  ctx.fillStyle = inverted ? "rgba(255,255,255,0.92)" : "rgba(10,10,10,0.78)";
  ctx.beginPath();
  ctx.roundRect(drawX, y, pillW, pillH, 999);
  ctx.fill();

  ctx.fillStyle = inverted ? "#0a0a0a" : "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(text, drawX + pillW / 2, y + pillH / 2 + 1);
  ctx.restore();
}

function drawWatermark(ctx, text, w, h) {
  if (!text) return;
  ctx.save();
  ctx.font = "500 26px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 8;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(text, w / 2, h - 42);
  ctx.restore();
}

function pickSupportedVideoMime() {
  const candidates = [
    "video/mp4;codecs=avc1.42E01E",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

/**
 * Renders a Before/After showcase video completely client-side via Canvas + MediaRecorder.
 * Returns { blob, url, mimeType, extension, width, height, durationSeconds }.
 */
export async function renderBeforeAfterVideo({
  beforeDataUrl,
  afterDataUrl,
  aspectRatio = "9:16",
  transition = "slider_wipe",
  durationSeconds = 5,
  beforeLabel = "AVANT",
  afterLabel = "APRÈS",
  watermark = "DentaGest DZ",
  fps = 30,
  onProgress,
}) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Ce navigateur ne prend pas en charge l'export vidéo MediaRecorder.");
  }

  const [beforeImg, afterImg] = await Promise.all([
    loadImage(beforeDataUrl),
    loadImage(afterDataUrl),
  ]);

  // Use 720p-equivalent scaling for smooth mobile recording performance
  const full = STUDIO_DIMENSIONS[aspectRatio] || STUDIO_DIMENSIONS["9:16"];
  const scale = full.width > 720 ? 720 / full.width : 1;
  const width = Math.round(full.width * scale);
  const height = Math.round(full.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const mimeType = pickSupportedVideoMime();
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : { videoBitsPerSecond: 4_500_000 }
  );

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const totalMs = Math.max(3000, Math.min(10000, durationSeconds * 1000));

  const renderFrame = (progress) => {
    ctx.clearRect(0, 0, width, height);

    if (transition === "crossfade") {
      // Hold Before (0..0.28), smooth crossfade (0.28..0.68), hold After (0.68..1.0)
      drawCover(ctx, beforeImg, width, height);
      let alpha = 0;
      if (progress > 0.28) {
        alpha = progress >= 0.68 ? 1 : easeInOutCubic((progress - 0.28) / 0.4);
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      drawCover(ctx, afterImg, width, height);
      ctx.restore();

      const activeLabel = alpha < 0.5 ? beforeLabel : afterLabel;
      drawPill(ctx, activeLabel, width / 2, 48, "center", alpha >= 0.5);
    } else if (transition === "split_reveal") {
      // Top half Before, Bottom half After expanding smoothly
      const splitY = Math.round(height * 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, splitY);
      ctx.clip();
      drawCover(ctx, beforeImg, width, height);
      ctx.restore();

      const reveal = easeInOutCubic(Math.min(1, progress / 0.65));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, splitY, width, Math.round((height - splitY) * reveal));
      ctx.clip();
      drawCover(ctx, afterImg, width, height);
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, splitY - 2, width, 4);
      drawPill(ctx, beforeLabel, 32, 36, "left", false);
      if (reveal > 0.25) {
        drawPill(ctx, afterLabel, 32, splitY + 24, "left", true);
      }
    } else {
      // Default: Dentiphoto-style smooth slider_wipe (Left -> Right -> slight pause on After)
      // 0..0.15 hold Before, 0.15..0.75 wipe reveal After, 0.75..1.0 hold After
      let wipe = 0;
      if (progress > 0.15) {
        wipe = progress >= 0.75 ? 1 : easeInOutCubic((progress - 0.15) / 0.6);
      }
      const dividerX = Math.round(width * wipe);

      // Base: Before photo
      drawCover(ctx, beforeImg, width, height);

      // Clipped overlay: After photo revealed from left to right
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, dividerX, height);
      ctx.clip();
      drawCover(ctx, afterImg, width, height);
      ctx.restore();

      // Crisp monochrome slider line + handle
      if (wipe > 0.01 && wipe < 0.99) {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 10;
        ctx.fillRect(dividerX - 2, 0, 4, height);

        ctx.beginPath();
        ctx.arc(dividerX, height / 2, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0a0a0a";
        ctx.font = "700 22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("↔", dividerX, height / 2 + 1);
        ctx.restore();
      }

      if (wipe < 0.85) drawPill(ctx, beforeLabel, width - 32, 42, "right", false);
      if (wipe > 0.15) drawPill(ctx, afterLabel, 32, 42, "left", true);
    }

    drawWatermark(ctx, watermark, width, height);
  };

  return new Promise((resolve, reject) => {
    recorder.onerror = (e) => reject(e.error || new Error("Erreur MediaRecorder."));
    recorder.onstop = () => {
      const finalMime = recorder.mimeType || mimeType || "video/webm";
      const blob = new Blob(chunks, { type: finalMime });
      const url = URL.createObjectURL(blob);
      const extension = finalMime.includes("mp4") ? "mp4" : "webm";
      resolve({
        blob,
        url,
        mimeType: finalMime,
        extension,
        width,
        height,
        durationSeconds: totalMs / 1000,
      });
    };

    recorder.start(100);
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalMs);
      renderFrame(progress);
      if (typeof onProgress === "function") onProgress(progress);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => recorder.stop(), 120);
      }
    };

    requestAnimationFrame(tick);
  });
}
