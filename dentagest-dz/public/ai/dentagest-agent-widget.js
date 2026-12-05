/**
 * DentaGest DZ — Floating Monochrome PWA AI Agent Widget (Tap-to-Talk + Full App Control)
 * ---------------------------------------------------------------------------------------
 * Features:
 *  - Tap-to-talk voice notes (MediaRecorder -> base64 inlineData sent natively to Gemini 3.6 Flash)
 *  - Optional free spoken replies via browser Web Speech API (French & Arabic auto-detection)
 *  - Multi-step tool chaining across Accueil, Patients, Agenda, WhatsApp, Ordonnances, Studio & Caisse
 *  - Preserves exact Gemini 3.x `modelContent` (`thoughtSignature` + `functionCall.id`)
 */

import { createDentaGestToolRunner } from "./dentagest-agent-tools.js";

const TOOL_LABELS = {
  navigate_module: "Ouverture du module…",
  get_daily_summary: "Chargement du résumé du jour…",
  search_patients: "Recherche patient…",
  create_or_update_patient: "Mise à jour de la fiche patient…",
  check_agenda_availability: "Vérification de l'agenda…",
  book_appointment: "Création du rendez-vous…",
  cancel_or_reschedule_appointment: "Modification du rendez-vous…",
  prepare_whatsapp_reminder: "Préparation du rappel WhatsApp…",
  generate_ordonnance: "Préparation de l'ordonnance…",
  record_payment: "Enregistrement en Caisse…",
  get_caisse_summary: "Calcul de la Caisse…",
  studio_autocrop_photo: "Auto-crop IA du sourire…",
  studio_create_before_after_video: "Rendu vidéo Avant/Après…",
};

const TOOL_DONE = {
  create_or_update_patient: "Fiche patient mise à jour",
  book_appointment: "Rendez-vous créé",
  cancel_or_reschedule_appointment: "Rendez-vous modifié",
  prepare_whatsapp_reminder: "Rappel WhatsApp préparé",
  generate_ordonnance: "Ordonnance préparée",
  record_payment: "Paiement enregistré en Caisse",
  studio_autocrop_photo: "Photo recadrée (Studio)",
  studio_create_before_after_video: "Vidéo avant/après créée",
};

/* Historique DentaGest IA : gardé sur cet appareil uniquement (300 dernières entrées). */
const LOG_KEY = "dg_ai_log";
const logRead = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch { return []; } };
const logAdd = (k, x) => {
  try { const l = logRead(); l.push({ t: Date.now(), k, x: String(x || "").slice(0, 600) }); localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(-300))); } catch {}
};

const QUICK_PROMPTS = [
  "Résumé de ma journée",
  "Quels créneaux sont libres demain ?",
  "Prépare les rappels WhatsApp de demain",
  "Combien j'ai encaissé aujourd'hui ?",
  "Crée une vidéo Avant/Après 9:16",
];

/* Markdown minimal et sûr (gras + puces) : aucun HTML injecté, uniquement des nœuds texte. */
function renderRich(el, text) {
  el.textContent = "";
  String(text || "").split("\n").forEach((line, i) => {
    if (i) el.appendChild(document.createElement("br"));
    const l = line.replace(/^\s*[*-]\s+/, "• ").replace(/`/g, "");
    l.split(/\*\*(.+?)\*\*/g).forEach((part, j) => {
      if (j % 2) {
        const b = document.createElement("strong");
        b.textContent = part;
        el.appendChild(b);
      } else if (part) el.appendChild(document.createTextNode(part.replace(/\*/g, "")));
    });
  });
}
const plain = (t) => String(t || "").replace(/[*`#_]/g, "");

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Lecture du fichier impossible."));
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const str = String(reader.result || "");
      const idx = str.indexOf(",");
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error("Encodage audio impossible."));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedAudioMime() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

function speakText(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const cleaned = String(text || "")
    .replace(/[*_`#>-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return;
  const utter = new SpeechSynthesisUtterance(cleaned);
  // Auto-detect Arabic script vs French/Latin
  const isArabic = /[\u0600-\u06FF]/.test(cleaned);
  utter.lang = isArabic ? "ar-DZ" : "fr-FR";
  // secours uniquement : la meilleure voix du système (voix « Natural » / Google si présentes)
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith(isArabic ? "ar" : "fr"));
  const best = voices.find((v) => /natural|neural|online/i.test(v.name)) || voices.find((v) => /google/i.test(v.name)) || voices[0];
  if (best) utter.voice = best;
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
}

export function mountDentaGestAgent({
  workerBaseUrl,
  adapter,
  clinicName = "Cabinet DentaGest DZ",
  speakRepliesByDefault = true,
  container = document.body,
} = {}) {
  const runner = createDentaGestToolRunner({ workerBaseUrl, adapter });
  const baseUrl = String(workerBaseUrl || "").replace(/\/$/, "");

  const history = [];
  let isBusy = false;
  let speakReplies = Boolean(speakRepliesByDefault);
  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimer = null;
  let recordSeconds = 0;

  // Build DOM
  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "dg-agent-fab";
  const SPARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z"/></svg>`;
  fab.innerHTML = `${SPARK}<span>DentaGest IA</span>`;

  const panel = document.createElement("section");
  panel.className = "dg-agent-panel";
  panel.setAttribute("aria-label", "Assistant DentaGest IA");
  panel.innerHTML = `
    <header class="dg-agent-header">
      <div class="dg-orb">${SPARK}</div>
      <div class="dg-agent-title">
        <strong>DentaGest IA</strong>
        <span><i class="dg-dot"></i><em class="dg-sub">Prêt · FR · Darja · عربي</em></span>
      </div>
      <div class="dg-header-actions">
        <button type="button" class="dg-icon-btn dg-voice-toggle ${speakReplies ? "is-active" : ""}" title="Lecture vocale des réponses" aria-label="Lecture vocale"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="dg-wave" d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"/></svg></button>
        <button type="button" class="dg-icon-btn dg-hist-btn" title="Historique" aria-label="Historique"><svg viewBox="0 0 24 24"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4v4h4"/><path d="M12 7.5V12l3 2"/></svg></button>
        <button type="button" class="dg-icon-btn dg-agent-close" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
    </header>
    <div class="dg-agent-offline">Hors connexion — l'assistant a besoin d'internet.</div>
    <div class="dg-agent-studio-bar">
      <label class="dg-studio-upload" data-slot="before">
        <input type="file" accept="image/*" />
        <span>＋ Photo avant</span>
      </label>
      <label class="dg-studio-upload" data-slot="after">
        <input type="file" accept="image/*" />
        <span>＋ Photo après</span>
      </label>
    </div>
    <div class="dg-agent-messages"></div>
    <div class="dg-hist" hidden><div class="dg-hist-head"><strong>Historique</strong><button type="button" class="dg-btn-link dg-hist-clear">Effacer</button></div><div class="dg-hist-list"></div></div>
    <div class="dg-quick-chips"></div>
    <form class="dg-agent-form">
      <div class="dg-composer">
        <input class="dg-agent-input" type="text" placeholder="Demandez ou dictez une action…" autocomplete="off" />
        <button type="button" class="dg-mic-btn" title="Appuyer pour parler (FR / Darja / AR)" aria-label="Enregistrer un message vocal"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg></button>
      </div>
      <button class="dg-agent-send" type="submit" aria-label="Envoyer"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
    </form>
  `;

  fab.setAttribute("aria-label", "Ouvrir l'assistant DentaGest IA");
  container.appendChild(fab);
  container.appendChild(panel);

  const closeBtn = panel.querySelector(".dg-agent-close");
  const voiceToggleBtn = panel.querySelector(".dg-voice-toggle");
  const offlineBanner = panel.querySelector(".dg-agent-offline");
  const messagesEl = panel.querySelector(".dg-agent-messages");
  const chipsEl = panel.querySelector(".dg-quick-chips");
  const form = panel.querySelector(".dg-agent-form");
  const micBtn = panel.querySelector(".dg-mic-btn");
  const input = panel.querySelector(".dg-agent-input");
  const sendBtn = panel.querySelector(".dg-agent-send");

  /* Voix naturelle : Gemini TTS via /api/agent/tts ; repli sur la voix du navigateur si indisponible.
     Un seul élément <audio>, « débloqué » au premier geste (iPhone / Android bloquent la lecture différée sinon). */
  const voiceEl = new Audio();
  voiceEl.preload = "auto";
  const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  let audioUnlocked = false, speakSeq = 0, lastVoiceUrl = null;
  const unlockAudio = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try { voiceEl.src = SILENT; voiceEl.play().catch(() => {}); } catch {}
  };
  const stopSpeaking = () => {
    speakSeq += 1;
    try { voiceEl.pause(); } catch {}
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    panel.classList.remove("is-speaking");
  };
  voiceEl.addEventListener("play", () => { if (voiceEl.src !== SILENT) panel.classList.add("is-speaking"); });
  ["pause", "ended", "error"].forEach((ev) => voiceEl.addEventListener(ev, () => panel.classList.remove("is-speaking")));
  async function speak(text) {
    stopSpeaking();
    const my = speakSeq;
    try {
      const r = await fetch(`${baseUrl}/api/agent/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(runner.adapter.requestHeaders?.() || {}) },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("tts");
      const blob = await r.blob();
      if (my !== speakSeq || !speakReplies) return;
      if (lastVoiceUrl) URL.revokeObjectURL(lastVoiceUrl);
      lastVoiceUrl = URL.createObjectURL(blob);
      voiceEl.src = lastVoiceUrl;
      await voiceEl.play();
    } catch {
      if (my === speakSeq && speakReplies) speakText(text);
    }
  }
  const subEl = panel.querySelector(".dg-sub");
  const histEl = panel.querySelector(".dg-hist"), histList = panel.querySelector(".dg-hist-list");
  const histIcon = { u: "🗣️", r: "🤖", a: "✅", e: "⚠️" };
  function renderHist() {
    const l = logRead().slice().reverse();
    histList.textContent = "";
    if (!l.length) { const e = document.createElement("div"); e.className = "dg-hist-empty"; e.textContent = "Rien pour l’instant. Vos demandes et tout ce que DentaGest IA a fait apparaîtront ici."; histList.appendChild(e); return; }
    let day = "";
    l.forEach((it) => {
      const d = new Date(it.t), dk = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
      if (dk !== day) { day = dk; const h = document.createElement("div"); h.className = "dg-hist-day"; h.textContent = dk; histList.appendChild(h); }
      const row = document.createElement("div"); row.className = "dg-hist-row dg-hist-" + it.k;
      const tm = document.createElement("time"); tm.textContent = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      const tx = document.createElement("span"); tx.textContent = (histIcon[it.k] || "") + " " + it.x;
      row.append(tm, tx); histList.appendChild(row);
    });
  }
  panel.querySelector(".dg-hist-btn").addEventListener("click", () => {
    const show = histEl.hidden; histEl.hidden = !show; panel.classList.toggle("is-hist", show);
    if (show) renderHist();
  });
  panel.querySelector(".dg-hist-clear").addEventListener("click", () => {
    if (!confirm("Effacer l’historique de DentaGest IA sur cet appareil ?")) return;
    try { localStorage.removeItem(LOG_KEY); } catch {}
    renderHist();
  });

  // Actions restantes (quota mensuel + packs), affichées sous le titre
  async function refreshQuota() {
    const q = await runner.adapter.getQuota?.();
    if (!q || q.unlimited || typeof q.remaining !== "number") return null;
    const pl = q.remaining > 1 ? "s" : "";
    if (!q.resetsOn) subEl.textContent = `Essai : ${q.remaining} action${pl} offerte${pl} restante${pl}`;
    else { const [y, m, d] = String(q.resetsOn).split("-"); subEl.textContent = `${q.remaining} action${pl} restante${pl} ce mois · renouvelées le ${d}/${m}`; }
    subEl.classList.toggle("is-low", q.remaining <= 20);
    return q;
  }
  const showRecharge = (text) => {
    const card = document.createElement("div");
    card.className = "dg-artifact-card";
    const p = document.createElement("div");
    p.textContent = text;
    const row = document.createElement("div");
    row.className = "dg-artifact-actions";
    const info = document.createElement("span");
    info.textContent = "Packs sans expiration";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dg-btn-link";
    btn.textContent = "Recharger";
    btn.addEventListener("click", () => runner.adapter.buyPack?.());
    row.append(info, btn);
    card.append(p, row);
    messagesEl.appendChild(card);
    scrollToBottom();
  };

  const scrollToBottom = () => {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const appendMessage = (role, text) => {
    const div = document.createElement("div");
    div.className = `dg-msg dg-msg-${role}`;
    if (role === "assistant") {
      div.style.whiteSpace = "normal";
      renderRich(div, text);
    } else div.textContent = text;
    messagesEl.appendChild(div);
    scrollToBottom();
    return div;
  };

  const appendStatus = (text) => {
    const div = document.createElement("div");
    div.className = "dg-msg-status";
    const dots = document.createElement("span");
    dots.className = "dg-typing";
    dots.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
    const label = document.createElement("span");
    label.textContent = text;
    div.append(dots, label);
    messagesEl.appendChild(div);
    scrollToBottom();
    return div;
  };

  const renderArtifact = (artifact) => {
    const card = document.createElement("div");
    card.className = "dg-artifact-card";

    if (artifact.type === "whatsapp_link") {
      const p = document.createElement("div");
      p.style.fontSize = "12.5px";
      p.textContent = artifact.message;
      const row = document.createElement("div");
      row.className = "dg-artifact-actions";
      const st = document.createElement("span");
      st.textContent = artifact.sent ? "Envoyé via API" : "Prêt sur WhatsApp";
      row.appendChild(st);
      const a = document.createElement("a");
      a.className = "dg-btn-link";
      a.href = artifact.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Ouvrir WhatsApp";
      row.appendChild(a);
      card.appendChild(p);
      card.appendChild(row);
    } else if (artifact.type === "ordonnance") {
      const o = artifact.ordonnance;
      const header = document.createElement("strong");
      header.style.fontSize = "13px";
      header.textContent = `Ordonnance${o.num ? ` n° ${o.num}` : ""} — ${o.patient_name} (${o.title})`;
      const ul = document.createElement("ul");
      ul.className = "dg-ordo-list";
      (o.items || []).forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        ul.appendChild(li);
      });
      const row = document.createElement("div");
      row.className = "dg-artifact-actions";
      (o.warnings || []).forEach((wTxt) => {
        const alert = document.createElement("div");
        alert.className = "dg-alert";
        alert.textContent = `⚠ ${wTxt}`;
        card.appendChild(alert);
      });
      const st = document.createElement("span");
      st.textContent = "À valider par le praticien";
      row.appendChild(st);
      const printBtn = document.createElement("button");
      printBtn.type = "button";
      printBtn.className = "dg-btn-link";
      printBtn.textContent = "Ouvrir / imprimer";
      // Ouvre la vraie ordonnance de l'app (en-tête du cabinet, PDF A5/A4) ; pas de HTML construit ici.
      printBtn.addEventListener("click", () => runner.adapter.openOrdonnance?.(o.id));
      row.appendChild(printBtn);
      card.appendChild(header);
      card.appendChild(ul);
      card.appendChild(row);
    } else if (artifact.type === "payment_receipt") {
      const p = artifact.payment;
      const info = document.createElement("div");
      info.style.fontSize = "12.5px";
      const strong = document.createElement("strong");
      strong.textContent = "Reçu Caisse";
      info.append(strong, ` · ${p.patient_name}`, document.createElement("br"), `Acte : ${p.treatment}`, document.createElement("br"),
        `Encaissé : ${p.amount_paid_dzd} DA${p.method ? ` (${p.method})` : ""}${p.remaining_dzd > 0 ? ` · Reste : ${p.remaining_dzd} DA` : ""}`);
      card.appendChild(info);
    } else if (artifact.type === "cropped_image") {
      const img = document.createElement("img");
      img.src = artifact.dataUrl;
      img.alt = `Studio ${artifact.slot}`;
      const row = document.createElement("div");
      row.className = "dg-artifact-actions";
      const note = document.createElement("span");
      note.textContent = `${artifact.slot === "before" ? "Avant" : "Après"} — ${artifact.note || "Recadré"}`;
      const dl = document.createElement("a");
      dl.className = "dg-btn-link";
      dl.href = artifact.dataUrl;
      dl.download = `dentagest-studio-${artifact.slot}.jpg`;
      dl.textContent = "Télécharger";
      row.appendChild(note);
      row.appendChild(dl);
      card.appendChild(img);
      card.appendChild(row);
    } else if (artifact.type === "studio_video") {
      const video = document.createElement("video");
      video.src = artifact.url;
      video.controls = true;
      video.playsInline = true;
      video.loop = true;
      const row = document.createElement("div");
      row.className = "dg-artifact-actions";
      const info = document.createElement("span");
      info.textContent = `Vidéo ${artifact.aspectRatio} (${artifact.durationSeconds}s)`;
      const dl = document.createElement("a");
      dl.className = "dg-btn-link";
      dl.href = artifact.url;
      dl.download = `dentagest-avant-apres.${artifact.extension}`;
      dl.textContent = "Télécharger";
      row.appendChild(info);
      row.appendChild(dl);
      card.appendChild(video);
      card.appendChild(row);
    }

    messagesEl.appendChild(card);
    scrollToBottom();
  };

  // Confidentialité : informer avant le premier envoi (données traitées par Google Gemini)
  const CONSENT_KEY = "dg-ai-consent-v1";
  const hasConsent = () => {
    try { return localStorage.getItem(CONSENT_KEY) === "1"; } catch { return false; }
  };
  const consentBox = document.createElement("div");
  consentBox.className = "dg-agent-consent";
  const consentTxt = document.createElement("p");
  consentTxt.textContent =
    "Vos messages, notes vocales, photos Studio et les informations patients nécessaires à l'action demandée sont envoyés au service d'IA Google Gemini pour être traités. Vérifiez toujours les ordonnances, rendez-vous et montants avant de les utiliser.";
  const consentBtn = document.createElement("button");
  consentBtn.type = "button";
  consentBtn.className = "dg-btn-link";
  consentBtn.textContent = "J'ai compris";
  consentBtn.addEventListener("click", () => {
    try { localStorage.setItem(CONSENT_KEY, "1"); } catch {}
    consentBox.remove();
  });
  consentBox.append(consentTxt, consentBtn);
  if (!hasConsent()) messagesEl.appendChild(consentBox);

  // Welcome message
  appendMessage(
    "assistant",
    "Bonjour ! Touchez le micro et parlez en français, en darja ou en arabe. Je m'occupe de l'agenda, des rappels WhatsApp, des patients, des ordonnances, de la caisse et du Studio."
  );

  // Quick prompt chips
  QUICK_PROMPTS.forEach((prompt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dg-chip";
    btn.textContent = prompt;
    btn.addEventListener("click", () => {
      input.value = prompt;
      form.requestSubmit();
    });
    chipsEl.appendChild(btn);
  });

  // Voice reply toggle
  voiceToggleBtn.addEventListener("click", () => {
    speakReplies = !speakReplies;
    voiceToggleBtn.classList.toggle("is-active", speakReplies);
    if (!speakReplies) stopSpeaking();
    else unlockAudio();
  });

  // Studio photo upload inputs
  panel.querySelectorAll(".dg-studio-upload").forEach((label) => {
    const slot = label.dataset.slot;
    const fileInput = label.querySelector("input");
    const caption = label.querySelector("span");
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await readFileAsDataUrl(file);
        runner.adapter.setStudioPhoto(slot, dataUrl);
        label.classList.add("is-loaded");
        caption.textContent = slot === "before" ? "✓ Avant" : "✓ Après";
      } catch (err) {
        appendMessage("assistant", `Erreur photo : ${err.message}`);
      }
    });
  });

  // Online / offline indicator
  const syncOnlineState = () => {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    offlineBanner.classList.toggle("is-visible", offline);
    sendBtn.disabled = offline || isBusy;
    micBtn.disabled = offline || isBusy;
  };
  window.addEventListener("online", syncOnlineState);
  window.addEventListener("offline", syncOnlineState);
  syncOnlineState();

  fab.addEventListener("click", () => {
    if (runner.adapter.canUse && !runner.adapter.canUse()) {
      runner.adapter.upsell?.();
      return;
    }
    panel.classList.toggle("is-open");
    fab.classList.toggle("is-hidden", panel.classList.contains("is-open"));
    if (panel.classList.contains("is-open")) refreshQuota();
    if (panel.classList.contains("is-open")) input.focus();
  });
  closeBtn.addEventListener("click", () => {
    stopSpeaking();
    panel.classList.remove("is-open");
    fab.classList.remove("is-hidden");
  });

  /* Réseau mobile : délai max 75 s, puis 1 nouvel essai automatique. En cas d'échec, l'incident est signalé
     au serveur (sans données patient) pour diagnostic. */
  let retrying = false;
  const reportFailure = (info) => {
    try {
      const body = JSON.stringify({ ...info, online: navigator.onLine, origin: location.origin, standalone: matchMedia("(display-mode: standalone)").matches, ua: navigator.userAgent.slice(0, 160), conn: navigator.connection?.effectiveType || "" });
      if (!(navigator.sendBeacon && navigator.sendBeacon(`${baseUrl}/api/agent/clientlog`, new Blob([body], { type: "application/json" })))) {
        fetch(`${baseUrl}/api/agent/clientlog`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
      }
    } catch {}
  };
  async function postWithRetry(url, statusNode, step, opts) {
    const t0 = Date.now();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 75000);
      try {
        const r = await fetch(url, { ...opts, signal: ctl.signal });
        clearTimeout(timer);
        return r;
      } catch (e) {
        clearTimeout(timer);
        reportFailure({ stage: "chat", step, attempt, err: String(e && (e.name + ": " + e.message)).slice(0, 200), ms: Date.now() - t0, size: String(opts.body || "").length });
        if (attempt === 0) {
          const label = statusNode?.querySelector("span:last-child");
          if (label) label.textContent = "Connexion instable, je réessaie…";
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        const err = new Error(navigator.onLine === false
          ? "Pas de connexion internet. Votre demande n'a pas été envoyée."
          : "La connexion avec DentaGest IA a été interrompue (réseau). Votre demande n'a pas été perdue.");
        err.network = true;
        throw err;
      }
    }
  }

  async function runAgentTurn({ userText, audioBase64, audioMimeType, audioDurationSec }) {
    const turnArgs = { userText, audioBase64, audioMimeType, audioDurationSec };
    if (!baseUrl) {
      appendMessage(
        "assistant",
        "Configurez `workerBaseUrl` avec l'URL de votre Cloudflare Worker."
      );
      return;
    }

    if (!hasConsent() && consentBox.isConnected) {
      try { localStorage.setItem(CONSENT_KEY, "1"); } catch {}
      consentBox.remove();
    }
    isBusy = true;
    sendBtn.disabled = true;
    micBtn.disabled = true;

    const userParts = [];
    if (audioBase64) {
      if (!retrying) appendMessage("user", `🎙 Note vocale (${audioDurationSec || 1}s)`);
      userParts.push({
        inlineData: {
          mimeType: (audioMimeType || "audio/webm").split(";")[0],
          data: audioBase64,
        },
      });
      userParts.push({
        text: "Écoute cette commande vocale du praticien et exécute directement les actions demandées dans DentaGest DZ.",
      });
      if (!retrying) logAdd("u", "Note vocale");
    } else {
      if (!retrying) { appendMessage("user", userText); logAdd("u", userText); }
      userParts.push({ text: userText });
    }

    retrying = false;
    const turnStart = history.length;
    history.push({ role: "user", parts: userParts });
    chipsEl.style.display = "none";
    // Les anciennes notes vocales ne sont plus utiles : on les remplace par un texte court.
    history.forEach((m, i) => {
      if (i < history.length - 1 && m.role === "user") {
        m.parts = m.parts.map((pt) => (pt.inlineData ? { text: "[note vocale précédente]" } : pt));
      }
    });

    try {
      const maxSteps = 8;
      for (let step = 0; step < maxSteps; step += 1) {
        const photos = runner.adapter.getStudioPhotos();
        const thinking = appendStatus(step ? "Je continue…" : "Je réfléchis…");
        const res = await postWithRetry(`${baseUrl}/api/agent/chat`, thinking, step, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(runner.adapter.requestHeaders?.() || {}) },
          body: JSON.stringify({
            contents: history,
            clinicContext: {
              clinicName,
              today: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })(),
              ...(runner.adapter.getContext?.() || {}),
              activeModule: runner.adapter.getActiveModule?.() || "accueil",
              studioHasBefore: Boolean(photos.beforeDataUrl),
              studioHasAfter: Boolean(photos.afterDataUrl),
            },
          }),
        });

        const data = await res.json().catch(() => ({}));
        thinking.remove();
        if (!res.ok) {
          if (data.code === "premium_required") runner.adapter.upsell?.();
          if (data.code === "quota") {
            history.length = turnStart; // retire toute la demande refusée (y compris des étapes d'outils)
            showRecharge(data.error);
            refreshQuota();
            return;
          }
          throw new Error(data.error || `Erreur serveur (${res.status})`);
        }

        if (data.modelContent) {
          history.push(data.modelContent);
        }

        if (data.type === "tool_calls" && Array.isArray(data.calls) && data.calls.length > 0) {
          const responseParts = [];
          for (const call of data.calls) {
            const statusNode = appendStatus(TOOL_LABELS[call.name] || `Action : ${call.name}…`);
            try {
              const output = await runner.executeTool(call.name, call.args, {
                onArtifact: renderArtifact,
              });
              if (TOOL_DONE[call.name]) {
                const a = call.args || {}, who = a.patient_name || a.name || a.patient || "";
                const ok = !(output && (output.error || output.saved === false || output.booked === false));
                logAdd(ok ? "a" : "e", (ok ? TOOL_DONE[call.name] : "Non fait : " + TOOL_DONE[call.name].toLowerCase()) + (who ? " · " + who : "") + (a.date ? " · " + a.date : "") + (a.time || a.heure ? " " + (a.time || a.heure) : "") + (!ok && output && output.error ? " (" + output.error + ")" : ""));
              }
              responseParts.push({
                functionResponse: {
                  ...(call.id ? { id: call.id } : {}),
                  name: call.name,
                  response: { result: output },
                },
              });
            } catch (toolErr) {
              responseParts.push({
                functionResponse: {
                  ...(call.id ? { id: call.id } : {}),
                  name: call.name,
                  response: { error: toolErr.message || "Erreur outil local." },
                },
              });
            } finally {
              statusNode.remove();
            }
          }

          history.push({ role: "user", parts: responseParts });
          continue;
        }

        const reply = data.text || "Terminé.";
        appendMessage("assistant", reply);
        logAdd("r", plain(reply));
        if (speakReplies) speak(plain(reply));
        break;
      }
    } catch (err) {
      messagesEl.querySelectorAll(".dg-msg-status").forEach((n) => n.remove());
      if (err.network) {
        history.length = turnStart; // la demande sera renvoyée telle quelle
        const card = document.createElement("div");
        card.className = "dg-artifact-card";
        const p = document.createElement("div");
        p.textContent = err.message;
        const row = document.createElement("div");
        row.className = "dg-artifact-actions";
        const info = document.createElement("span");
        info.textContent = "Vérifiez le réseau puis réessayez";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dg-btn-link";
        btn.textContent = "Réessayer";
        btn.addEventListener("click", () => {
          card.remove();
          // le message de l'utilisateur est déjà affiché : on renvoie sans le dupliquer
          retrying = true;
          runAgentTurn(turnArgs);
        });
        row.append(info, btn);
        card.append(p, row);
        messagesEl.appendChild(card);
        scrollToBottom();
      } else {
        appendMessage("assistant", err.message || "DentaGest IA est momentanément indisponible.");
      }
    } finally {
      isBusy = false;
      syncOnlineState();
      refreshQuota();
    }
  }

  // Tap-to-talk recording toggle
  async function toggleRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      appendMessage("assistant", "Le micro n'est pas disponible sur ce navigateur.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedAudioMime();
      audioChunks = [];
      recordSeconds = 0;

      mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        clearInterval(recordTimer);
        micBtn.classList.remove("is-recording");
        micBtn.classList.remove("is-recording");
        input.placeholder = "Demandez ou dictez une action…";
        stream.getTracks().forEach((t) => t.stop());

        const finalMime = mediaRecorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(audioChunks, { type: finalMime });
        if (blob.size < 200) return;

        const audioBase64 = await blobToBase64(blob);
        await runAgentTurn({
          audioBase64,
          audioMimeType: finalMime,
          audioDurationSec: Math.max(1, recordSeconds),
        });
      };

      mediaRecorder.start();
      micBtn.classList.add("is-recording");

      input.placeholder = "Je vous écoute… touchez le micro pour envoyer";
      recordTimer = setInterval(() => {
        recordSeconds += 1;
        input.placeholder = `Je vous écoute… ${recordSeconds}s · touchez le micro pour envoyer`;
        // Cap single voice note at 60s to keep uploads fast and cost minimal
        if (recordSeconds >= 60 && mediaRecorder?.state === "recording") {
          mediaRecorder.stop();
        }
      }, 1000);
    } catch (err) {
      appendMessage("assistant", `Accès micro refusé : ${err.message}`);
    }
  }

  micBtn.addEventListener("click", () => {
    unlockAudio();
    stopSpeaking();
    toggleRecording();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    unlockAudio();
    const text = input.value.trim();
    if (!text || isBusy) return;
    input.value = "";
    runAgentTurn({ userText: text });
  });

  return {
    open: () => {
      panel.classList.add("is-open");
      fab.classList.add("is-hidden");
      refreshQuota();
    },
    close: () => {
      panel.classList.remove("is-open");
      fab.classList.remove("is-hidden");
    },
    send: (text) => runAgentTurn({ userText: text }),
    toggleRecording,
    runner,
  };
}
