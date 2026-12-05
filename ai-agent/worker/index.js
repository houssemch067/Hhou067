/**
 * DentaGest DZ — Full-App Voice & Action AI Agent (Cloudflare Worker)
 * ------------------------------------------------------------------
 * Zero-dependency Edge Worker powering DentaGest IA across every app module:
 *  - Accueil (navigation & daily overview)
 *  - Patients (search, create/update)
 *  - Agenda & WhatsApp Reminders (availability, book, reschedule/cancel, FR/Darija/AR reminders)
 *  - Ordonnances (drafting from templates or custom prescriptions)
 *  - Studio (Gemini vision box_2d auto-crop + 9:16/1:1/4:5 Before/After video rendering)
 *  - Caisse (log DZD payments & daily revenue/balance summary)
 *
 * Multimodal Tap-to-Talk Audio:
 *  - Accepts native audio clips (`inlineData` with `audio/webm`, `audio/mp4`, etc.) directly
 *    in `/api/agent/chat` so dentists can speak in French, Algerian Darija, Arabic, or English
 *    and trigger any combination of app actions in one command.
 */

const DEFAULT_MODEL = "gemini-3.6-flash";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const SYSTEM_INSTRUCTION = `Tu es DentaGest IA, l'assistant vocal et texte intégré à DentaGest DZ (PWA offline-first pour cabinets dentaires en Algérie).

LANGUES & AUDIO :
- L'utilisateur peut t'écrire ou t'envoyer une note vocale en français, darja algérienne, arabe ou anglais.
- Comprends fidèlement la demande vocale (y compris les noms algériens, montants en dinars DA/DZD, et termes dentaires) et réponds dans la même langue, de façon courte et claire (adaptée à la lecture vocale mains-libres).

PILOTAGE COMPLET DE L'APPLICATION :
Tu peux exécuter tout ce qui est disponible dans DentaGest DZ en enchaînant les outils nécessaires :
1. Accueil & Navigation : naviguer vers n'importe quel module (accueil, patients, agenda, ordonnances, studio, caisse) et donner le résumé du jour.
2. Patients : rechercher un patient, créer une nouvelle fiche ou mettre à jour téléphone/notes/allergies.
3. Agenda & WhatsApp : vérifier les créneaux libres, réserver un RDV sans conflit, déplacer/annuler un RDV, et préparer/envoyer un rappel WhatsApp en français, darja ou arabe.
4. Ordonnances : préparer une ordonnance à partir des modèles du cabinet ou de médicaments dictés. Rappelle toujours brièvement au praticien de vérifier la posologie avant impression.
5. Studio Photo & Vidéo : auto-recadrer les photos dentaires (sourire/arcade) et générer des vidéos Avant/Après (9:16, 1:1, 4:5).
6. Caisse : enregistrer un paiement en DZD (espèces, BaridiMob, virement, crédit/reste à payer) et consulter le total de la caisse ou les soldes dus.

RÈGLES DE FIABILITÉ :
- Si le praticien demande plusieurs actions dans un seul message vocal (ex. réserver un RDV + envoyer le rappel WhatsApp + encaisser), exécute-les toutes dans l'ordre logique.
- Vérifie toujours la disponibilité avant de réserver un créneau.
- N'invente jamais de numéro de téléphone, de montant ou d'heure non mentionnés : demande la précision manquante en une phrase courte.
- Pour une ordonnance, choisis toujours un modèle de la liste du contexte ; si l'outil signale une allergie ou une interaction, préviens le praticien et propose le modèle adapté (ex. allergie aux pénicillines).
- Avant de supprimer ou déplacer un rendez-vous, assure-toi du bon patient et de la bonne date.
- Ne répète pas inutilement les données médicales du patient dans tes réponses.
- Tes réponses sont lues à voix haute : commence par une phrase courte et naturelle qui donne l'essentiel, puis les détails éventuels en liste brève.`;

const TOOL_DECLARATIONS = [
  {
    name: "navigate_module",
    description: "Ouvre un module spécifique de l'application DentaGest DZ.",
    parameters: {
      type: "OBJECT",
      properties: {
        module: {
          type: "STRING",
          enum: ["accueil", "patients", "agenda", "ordonnances", "studio", "caisse"],
          description: "Nom du module à ouvrir.",
        },
      },
      required: ["module"],
    },
  },
  {
    name: "get_daily_summary",
    description:
      "Récupère le tableau de bord du jour (nombre de RDV, prochain patient, recettes de la caisse en DZD, restes à payer).",
    parameters: {
      type: "OBJECT",
      properties: {
        date: {
          type: "STRING",
          description: "Date au format YYYY-MM-DD (par défaut aujourd'hui).",
        },
      },
    },
  },
  {
    name: "search_patients",
    description:
      "Recherche un patient dans la base locale DentaGest DZ par nom, prénom ou numéro de téléphone.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: {
          type: "STRING",
          description: "Nom, prénom ou numéro de téléphone.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "create_or_update_patient",
    description:
      "Crée une fiche patient ou met à jour un patient existant (téléphone, allergies, notes médicales).",
    parameters: {
      type: "OBJECT",
      properties: {
        name: { type: "STRING", description: "Nom complet du patient." },
        phone: { type: "STRING", description: "Numéro de téléphone algérien." },
        allergies: { type: "STRING", description: "Allergies ou antécédents importants." },
        notes: { type: "STRING", description: "Notes cliniques ou administratives." },
      },
      required: ["name"],
    },
  },
  {
    name: "check_agenda_availability",
    description:
      "Vérifie les rendez-vous existants et retourne les créneaux libres de l'Agenda pour une date donnée.",
    parameters: {
      type: "OBJECT",
      properties: {
        date: { type: "STRING", description: "Date au format YYYY-MM-DD." },
        duration_minutes: { type: "INTEGER", description: "Durée en minutes (par défaut 30)." },
      },
      required: ["date"],
    },
  },
  {
    name: "book_appointment",
    description:
      "Enregistre un nouveau rendez-vous dans l'Agenda DentaGest DZ après vérification de disponibilité.",
    parameters: {
      type: "OBJECT",
      properties: {
        patient_name: { type: "STRING", description: "Nom complet du patient." },
        patient_phone: { type: "STRING", description: "Téléphone du patient." },
        date: { type: "STRING", description: "Date au format YYYY-MM-DD." },
        time: { type: "STRING", description: "Heure HH:MM (24h)." },
        duration_minutes: { type: "INTEGER", description: "Durée en minutes (par défaut 30)." },
        treatment: { type: "STRING", description: "Acte prévu (ex: Détartrage, Composite, Facettes)." },
        notes: { type: "STRING", description: "Notes optionnelles." },
      },
      required: ["patient_name", "date", "time", "treatment"],
    },
  },
  {
    name: "cancel_or_reschedule_appointment",
    description: "Annule ou déplace un rendez-vous existant dans l'Agenda.",
    parameters: {
      type: "OBJECT",
      properties: {
        action: {
          type: "STRING",
          enum: ["cancel", "reschedule"],
          description: "Action à effectuer : 'cancel' ou 'reschedule'.",
        },
        patient_name: { type: "STRING", description: "Nom du patient concerné." },
        current_date: { type: "STRING", description: "Date actuelle du RDV (YYYY-MM-DD)." },
        new_date: { type: "STRING", description: "Nouvelle date si reschedule (YYYY-MM-DD)." },
        new_time: { type: "STRING", description: "Nouvelle heure si reschedule (HH:MM)." },
      },
      required: ["action", "patient_name"],
    },
  },
  {
    name: "prepare_whatsapp_reminder",
    description:
      "Prépare ou envoie un rappel WhatsApp personnalisé (français, darja ou arabe) pour un patient.",
    parameters: {
      type: "OBJECT",
      properties: {
        patient_name: { type: "STRING", description: "Nom du patient." },
        patient_phone: { type: "STRING", description: "Numéro WhatsApp du patient." },
        date: { type: "STRING", description: "Date du rendez-vous (YYYY-MM-DD)." },
        time: { type: "STRING", description: "Heure du rendez-vous (HH:MM)." },
        language: {
          type: "STRING",
          enum: ["fr", "darija", "ar"],
          description: "Langue du rappel.",
        },
        clinic_name: { type: "STRING", description: "Nom du cabinet (optionnel)." },
        auto_send: { type: "BOOLEAN", description: "Tente un envoi API direct si configuré." },
      },
      required: ["patient_name", "patient_phone", "date", "time"],
    },
  },
  {
    name: "generate_ordonnance",
    description:
      "Prépare une ordonnance prête à valider/imprimer à partir d'un modèle DentaGest DZ ou d'une liste de médicaments dictée.",
    parameters: {
      type: "OBJECT",
      properties: {
        patient_name: { type: "STRING", description: "Nom complet du patient." },
        template_key: {
          type: "STRING",
          description:
            "Identifiant d'un modèle d'ordonnance du cabinet (liste « Modèles d'ordonnance » du contexte, ex. t-extraction), ou 'custom' pour une ordonnance dictée.",
        },
        custom_items: {
          type: "ARRAY",
          items: { type: "STRING" },
          description: "Lignes de prescription si template_key='custom' ou en complément.",
        },
        notes: { type: "STRING", description: "Consignes particulières pour le patient." },
      },
      required: ["patient_name", "template_key"],
    },
  },
  {
    name: "record_payment",
    description: "Enregistre un encaissement ou versement patient dans la Caisse (en DZD).",
    parameters: {
      type: "OBJECT",
      properties: {
        patient_name: { type: "STRING", description: "Nom du patient." },
        treatment: { type: "STRING", description: "Acte facturé." },
        amount_paid_dzd: { type: "NUMBER", description: "Montant encaissé aujourd'hui en DA/DZD." },
        total_price_dzd: {
          type: "NUMBER",
          description: "Montant total de l'acte en DZD (pour calculer le reste à payer, optionnel).",
        },
        method: {
          type: "STRING",
          enum: ["especes", "baridimob", "virement", "cheque"],
          description: "Mode de paiement (par défaut especes).",
        },
        date: { type: "STRING", description: "Date YYYY-MM-DD (par défaut aujourd'hui)." },
      },
      required: ["patient_name", "treatment", "amount_paid_dzd"],
    },
  },
  {
    name: "get_caisse_summary",
    description: "Consulte les recettes de la Caisse en DZD et la liste des soldes restants dus.",
    parameters: {
      type: "OBJECT",
      properties: {
        date: {
          type: "STRING",
          description: "Date YYYY-MM-DD (si omis, retourne le résumé du jour et les impayés globaux).",
        },
      },
    },
  },
  {
    name: "studio_autocrop_photo",
    description:
      "Analyse et recadre automatiquement une photo dentaire du Studio (Avant ou Après) centrée sur le sourire/les dents avec redressement d'angle.",
    parameters: {
      type: "OBJECT",
      properties: {
        slot: {
          type: "STRING",
          enum: ["before", "after", "both"],
          description: "Quelle photo du Studio recadrer : 'before', 'after', ou 'both'.",
        },
        aspect_ratio: {
          type: "STRING",
          enum: ["9:16", "1:1", "4:5", "16:9"],
          description: "Format cible du Studio (9:16 recommandé pour Reels Instagram).",
        },
        focus: {
          type: "STRING",
          enum: ["smile_closeup", "full_smile", "intraoral_arch"],
          description: "Type de cadrage dentaire.",
        },
      },
      required: ["slot"],
    },
  },
  {
    name: "studio_create_before_after_video",
    description:
      "Crée automatiquement une vidéo Avant/Après dans le Studio à partir des photos chargées (recadrage IA inclus).",
    parameters: {
      type: "OBJECT",
      properties: {
        aspect_ratio: {
          type: "STRING",
          enum: ["9:16", "1:1", "4:5"],
          description: "Format vidéo (9:16 pour Reels/TikTok, 1:1 pour carré).",
        },
        transition: {
          type: "STRING",
          enum: ["slider_wipe", "crossfade", "split_reveal"],
          description: "Transition Avant/Après (slider_wipe recommandé).",
        },
        duration_seconds: { type: "NUMBER", description: "Durée entre 3 et 10 secondes." },
        before_label: { type: "STRING", description: "Étiquette Avant (défaut 'AVANT')." },
        after_label: { type: "STRING", description: "Étiquette Après (défaut 'APRÈS')." },
        watermark: { type: "STRING", description: "Signature du cabinet en bas." },
        auto_crop_first: { type: "BOOLEAN", description: "Applique l'auto-crop IA avant le rendu." },
      },
      required: ["transition"],
    },
  },
];

// Simple per-isolate rate limiter
const rateBuckets = new Map();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQ = 45;

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  rateBuckets.set(ip, entry);
  return entry.count <= RATE_LIMIT_MAX_REQ;
}

function originAllowed(origin, env) {
  if (!origin) return true; // appels serveur à serveur (service binding de l'app)
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return allowed.some((a) => {
    if (a === origin) return true;
    if (a.endsWith(":*")) return origin.startsWith(a.slice(0, -1)) && /^\d+$/.test(origin.slice(a.length - 1));
    return false;
  });
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-DG-Licence, X-DG-Device",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && originAllowed(origin, env)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

/* Licence DentaGest (même clé publique que l'app) : empêche l'usage de la clé Gemini par n'importe qui.
   Activée avec REQUIRE_LICENSE = "1" ; le code est envoyé par l'app dans l'en-tête X-DG-Licence. */
const LIC_PUB = { kty: "EC", crv: "P-256", x: "Pl0qnwdo2PmZfBRamaqjwgAqTcRP4Kjkg2vnYYVtx0w", y: "hWfg0GanEeVLa7y87Uy7Kakxggamx6YtGioXk8eIXSE" };
const b64uDec = (s) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const b = atob(s), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
};
/* Renvoie la licence décodée si elle est valide ET Premium active (champ « pe »), sinon null. */
async function licenceOk(code) {
  try {
    const [p, sg] = String(code || "").trim().split(".");
    if (!p || !sg) return false;
    const key = await crypto.subtle.importKey("jwk", LIC_PUB, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64uDec(sg), new TextEncoder().encode(p)))) return false;
    const o = JSON.parse(new TextDecoder().decode(b64uDec(p)));
    const live = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && new Date(d + "T23:59:59Z").getTime() > Date.now();
    return o && live(o.e) && live(o.pe) ? o : null;
  } catch {
    return null;
  }
}
const MAX_BODY_BYTES = 8 * 1024 * 1024; // note vocale de 60 s + photo compressée

/* Quota : AI_MONTHLY_ACTIONS actions par mois (une action = une demande du praticien, ~2-3 appels Gemini),
   plus les actions des packs (iax:<appareil>, sans expiration). Plafond d'appels Gemini = CALLS_PER_ACTION
   x (actions du mois + packs) pour que le coût reste borné même si une action enchaîne beaucoup d'outils. */
const CALLS_PER_ACTION = 3.5;
const monthKey = () => new Date().toISOString().slice(0, 7);
async function quotaState(env, device, trial) {
  if (trial) {
    const cap = Math.max(0, Number(env.TRIAL_AI_ACTIONS || 5)), usedKey = `ia:${device}:tr`, callsKey = `iac:${device}:tr`;
    const [used, calls] = await Promise.all([env.LICENCES.get(usedKey), env.LICENCES.get(callsKey)]);
    return { used: Number(used || 0), quota: cap, extra: 0, calls: Number(calls || 0), callCap: Math.ceil(CALLS_PER_ACTION * cap), usedKey, callsKey, resetsOn: "", trial: true };
  }
  // iaq:<appareil> = quota propre à l'appareil (licence créateur : 10 actions au total, compteur sans remise à zéro mensuelle), posé par dentagest-paiement
  const cap = await env.LICENCES.get("iaq:" + device), fixed = cap != null && cap !== "";
  const m = fixed ? "cr" : monthKey(), usedKey = `ia:${device}:${m}`, callsKey = `iac:${device}:${m}`;
  const [used, calls, extra] = await Promise.all([env.LICENCES.get(usedKey), env.LICENCES.get(callsKey), env.LICENCES.get("iax:" + device)]);
  const quota = fixed ? Math.max(0, Number(cap) || 0) : Number(env.AI_MONTHLY_ACTIONS || 500);
  const ex = Math.max(0, Number(extra || 0));
  const d = new Date();
  return {
    used: Number(used || 0), quota, extra: ex, calls: Number(calls || 0),
    callCap: Math.ceil(CALLS_PER_ACTION * (quota + ex)), usedKey, callsKey,
    resetsOn: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10),
  };
}
const publicQuota = (q) => ({ used: q.used, quota: q.quota, extra: q.extra, remaining: Math.max(0, q.quota - q.used) + q.extra, resetsOn: q.resetsOn });

function jsonResponse(data, status = 200, corsHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
    },
  });
}

async function callGemini(env, payload, modelOverride) {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY secret is not configured on this Cloudflare Worker.");
  }
  const model = modelOverride || env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `Gemini API HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data;
    throw err;
  }
  if (typeof env.__track === "function") env.__track(data.usageMetadata);
  return data;
}

/* Suivi du coût réel : jetons Gemini par mois (global « iau:<mois> » et par appareil « iau:<appareil>:<mois> »).
   i = entrée texte/image non mise en cache, au = entrée audio, c = entrée en cache, o = sortie + réflexion,
   n = appels, a = actions. Le coût en DA est calculé dans /admin (Worker dentagest-paiement). */
async function recordUsage(env, device, list, isNewAction) {
  const add = { i: 0, au: 0, c: 0, o: 0, ao: 0, n: 0, a: isNewAction ? 1 : 0 };
  for (const u of list) {
    if (!u) continue;
    const audio = (u.promptTokensDetails || []).filter((d) => d.modality === "AUDIO").reduce((t, d) => t + (d.tokenCount || 0), 0);
    const cached = u.cachedContentTokenCount || 0;
    add.au += audio;
    add.c += cached;
    add.i += Math.max(0, (u.promptTokenCount || 0) - cached - audio);
    const audioOut = (u.candidatesTokensDetails || []).filter((d) => d.modality === "AUDIO").reduce((t, d) => t + (d.tokenCount || 0), 0);
    add.ao += audioOut;
    add.o += Math.max(0, (u.candidatesTokenCount || 0) - audioOut) + (u.thoughtsTokenCount || 0);
    add.n += 1;
  }
  if (!add.n && !add.a) return;
  const m = monthKey();
  for (const key of [`iau:${m}`, `iau:${device}:${m}`]) {
    const cur = JSON.parse((await env.LICENCES.get(key)) || "{}");
    for (const k of Object.keys(add)) cur[k] = (cur[k] || 0) + add[k];
    await env.LICENCES.put(key, JSON.stringify(cur), key.split(":").length > 2 ? { expirationTtl: 60 * 60 * 24 * 400 } : undefined);
  }
}

/* POST /api/agent/tts : voix naturelle (Gemini TTS) pour lire les réponses. Renvoie un audio/wav. */
async function handleTts(request, env, corsHeaders) {
  const body = await request.json().catch(() => ({}));
  let text = String(body.text || "").replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
  if (!text) return jsonResponse({ error: "Texte vide." }, 400, corsHeaders);
  if (text.length > 600) {
    const cut = text.slice(0, 600);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    text = end > 200 ? cut.slice(0, end + 1) : cut;
  }
  const data = await callGemini(
    env,
    {
      // texte seul : toute consigne de ton (même courte, même en anglais) est LUE à voix haute par le modèle TTS ;
      // le ton vient du choix de la voix.
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: ["Sulafat", "Kore", "Aoede", "Leda", "Achernar", "Charon"].includes(body.voice) ? body.voice : env.GEMINI_TTS_VOICE || "Sulafat" } } },
      },
    },
    env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts"
  );
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) return jsonResponse({ error: "Voix indisponible." }, 502, corsHeaders);
  const bin = atob(part.inlineData.data), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "Content-Type": part.inlineData.mimeType || "audio/wav", "Cache-Control": "no-store", ...corsHeaders } });
}

/* incidents (KV « log:<date>:<aléa> », 14 jours) : lus avec l'API Cloudflare pour diagnostiquer */
async function logIncident(env, info) {
  if (!env.LICENCES) return;
  const k = `log:${new Date().toISOString()}:${Math.random().toString(36).slice(2, 7)}`;
  await env.LICENCES.put(k, JSON.stringify(info).slice(0, 2000), { expirationTtl: 60 * 60 * 24 * 14 });
}

/**
 * POST /api/agent/chat
 * Supports text, inlineData audio (tap-to-talk), and images in `contents`.
 */
async function handleChat(request, env, corsHeaders) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.contents) || body.contents.length === 0) {
    return jsonResponse({ error: "Missing or invalid 'contents' array." }, 400, corsHeaders);
  }

  const lastTurn = body.contents[body.contents.length - 1];
  if (lastTurn?.role !== "user") {
    return jsonResponse(
      { error: "The last message in 'contents' must have role 'user'." },
      400,
      corsHeaders
    );
  }

  const ctx = body.clinicContext || {};
  const dynamicContext = [
    ctx.clinicName ? `Nom du cabinet : ${ctx.clinicName}` : null,
    ctx.today ? `Date locale actuelle : ${ctx.today}` : null,
    ctx.activeModule ? `Module actuellement ouvert : ${ctx.activeModule}` : null,
    typeof ctx.studioHasBefore === "boolean"
      ? `Photo Studio Avant chargée : ${ctx.studioHasBefore ? "oui" : "non"}`
      : null,
    typeof ctx.studioHasAfter === "boolean"
      ? `Photo Studio Après chargée : ${ctx.studioHasAfter ? "oui" : "non"}`
      : null,
    ctx.workHours ? `Horaires du cabinet : ${String(ctx.workHours).slice(0, 60)}` : null,
    Array.isArray(ctx.templates) && ctx.templates.length
      ? `Modèles d'ordonnance (id : nom) :\n${ctx.templates.slice(0, 60).map((t) => `- ${String(t.id).slice(0, 40)} : ${String(t.nom).slice(0, 80)}`).join("\n")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const systemText = dynamicContext
    ? `${SYSTEM_INSTRUCTION}\n\nCONTEXTE ACTUEL DE LA SESSION :\n${dynamicContext}`
    : SYSTEM_INSTRUCTION;

  const payload = {
    systemInstruction: {
      parts: [{ text: systemText }],
    },
    contents: body.contents,
    tools: [
      {
        functionDeclarations: TOOL_DECLARATIONS,
      },
    ],
    generationConfig: {
      maxOutputTokens: 2048,
      thinkingConfig: {
        thinkingLevel: "low", // routage d'outils simple : plus rapide et ~3x moins de jetons de réflexion
      },
    },
  };

  const result = await callGemini(env, payload);
  const candidate = result?.candidates?.[0];
  const modelContent = candidate?.content;
  const parts = Array.isArray(modelContent?.parts) ? modelContent.parts : [];

  const functionCalls = parts
    .filter((p) => p.functionCall)
    .map((p) => ({
      id: p.functionCall.id || null,
      name: p.functionCall.name,
      args: p.functionCall.args || {},
    }));

  const text = parts
    .filter((p) => typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("\n")
    .trim();

  if (functionCalls.length > 0) {
    return jsonResponse(
      {
        type: "tool_calls",
        calls: functionCalls,
        text,
        modelContent,
        usage: result.usageMetadata || null,
      },
      200,
      corsHeaders
    );
  }

  return jsonResponse(
    {
      type: "reply",
      text: text || "Je n'ai pas pu générer de réponse. Pouvez-vous répéter ?",
      modelContent,
      usage: result.usageMetadata || null,
    },
    200,
    corsHeaders
  );
}

/**
 * POST /api/agent/studio/autocrop
 */
async function handleStudioAutoCrop(request, env, corsHeaders) {
  const body = await request.json().catch(() => null);
  if (!body?.imageBase64) {
    return jsonResponse({ error: "Missing 'imageBase64'." }, 400, corsHeaders);
  }

  const mimeType = body.mimeType || "image/jpeg";
  const focus = body.focus || "full_smile";
  const aspectRatio = body.aspectRatio || "9:16";

  const focusGuide =
    {
      smile_closeup:
        "tight crop centered tightly on the visible teeth and immediate lips border",
      full_smile:
        "balanced aesthetic dental crop centered on the mouth/smile with comfortable margin including lower nose tip and chin",
      intraoral_arch:
        "tight crop around the dental arch and retractors/teeth only, excluding background clutter",
    }[focus] || "balanced aesthetic dental crop centered on the mouth/smile";

  const prompt = `You are a dental photography art director for Before/After clinical showcases.
Analyze this dental photo and return the optimal crop region for a ${focusGuide} (target output aspect ratio: ${aspectRatio}).
Return JSON strictly matching the schema:
- box_2d: [y_min, x_min, y_max, x_max] with integer coordinates normalized from 0 to 1000 tightly enclosing the dental subject.
- rotation_deg: small straightening angle in degrees between -12 and 12 to make the occlusal plane / lip line horizontal (0 if already level).
- brightness_adjust: suggested brightness multiplier between 0.85 and 1.20 (1.0 if exposure is good).
- contrast_adjust: suggested contrast multiplier between 0.90 and 1.20 (1.0 if contrast is good).
- quality_note_fr: short 1-sentence French note on framing/lighting quality.`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: body.imageBase64 } },
          { text: prompt },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          box_2d: { type: "ARRAY", items: { type: "INTEGER" } },
          rotation_deg: { type: "NUMBER" },
          brightness_adjust: { type: "NUMBER" },
          contrast_adjust: { type: "NUMBER" },
          quality_note_fr: { type: "STRING" },
        },
        required: [
          "box_2d",
          "rotation_deg",
          "brightness_adjust",
          "contrast_adjust",
          "quality_note_fr",
        ],
      },
      thinkingConfig: { thinkingLevel: "low" },
    },
  };

  const result = await callGemini(env, payload);
  const rawText = result?.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
  if (!rawText) {
    return jsonResponse({ error: "No crop data returned by Gemini." }, 502, corsHeaders);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: "Invalid JSON returned by vision model." }, 502, corsHeaders);
  }

  const rawBox =
    Array.isArray(parsed.box_2d) && parsed.box_2d.length === 4
      ? parsed.box_2d
      : [150, 150, 850, 850];
  const y0 = Math.max(0, Math.min(990, Math.round(rawBox[0])));
  const x0 = Math.max(0, Math.min(990, Math.round(rawBox[1])));
  const y1 = Math.max(y0 + 10, Math.min(1000, Math.round(rawBox[2])));
  const x1 = Math.max(x0 + 10, Math.min(1000, Math.round(rawBox[3])));

  return jsonResponse(
    {
      box_2d: [y0, x0, y1, x1],
      rotation_deg: Math.max(-15, Math.min(15, Number(parsed.rotation_deg) || 0)),
      brightness_adjust: Math.max(0.85, Math.min(1.2, Number(parsed.brightness_adjust) || 1.0)),
      contrast_adjust: Math.max(0.9, Math.min(1.2, Number(parsed.contrast_adjust) || 1.0)),
      quality_note_fr: String(parsed.quality_note_fr || "Cadrage dentaire optimisé."),
    },
    200,
    corsHeaders
  );
}

/**
 * POST /api/agent/reminders/send
 */
async function handleSendWhatsApp(request, env, corsHeaders) {
  const body = await request.json().catch(() => null);
  if (!body?.phone || !body?.message) {
    return jsonResponse({ error: "Missing 'phone' or 'message'." }, 400, corsHeaders);
  }

  const normalizedPhone = normalizeAlgerianPhone(body.phone);
  const waMeUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(body.message)}`;

  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) {
    return jsonResponse(
      {
        sent: false,
        mode: "wa_me_fallback",
        waMeUrl,
        phone: normalizedPhone,
        note: "WhatsApp Cloud API non configurée : utilisez le lien wa.me généré.",
      },
      200,
      corsHeaders
    );
  }

  const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(env.WHATSAPP_PHONE_ID)}/messages`;
  const res = await fetch(graphUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: normalizedPhone,
      type: "text",
      text: { body: body.message },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return jsonResponse(
      {
        sent: false,
        mode: "wa_me_fallback",
        waMeUrl,
        error: data?.error?.message || `WhatsApp API HTTP ${res.status}`,
      },
      200,
      corsHeaders
    );
  }

  return jsonResponse(
    {
      sent: true,
      mode: "whatsapp_cloud_api",
      messageId: data?.messages?.[0]?.id || null,
      waMeUrl,
    },
    200,
    corsHeaders
  );
}

function normalizeAlgerianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("00213")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) return "213" + digits.slice(1);
  return digits;
}

export default {
  async fetch(request, env, ctx) {
    // Relais privé vers l'API Gemini pour dentagest-paiement (vidéos Omni + images), via la liaison de service GEM.
    // Ce Worker n'a pas d'URL publique et l'app ne relaie que /api/agent/* : cette route n'est joignable que par liaison.
    // La clé reste ici ; seuls quelques chemins sont permis.
    {
      const u = new URL(request.url);
      if (u.pathname.startsWith("/internal/gemini/")) {
        const rest = u.pathname.slice("/internal/gemini/".length);
        const okPath = /^(v1|v1beta)\/interactions(\/[\w.-]+)?$/.test(rest) || /^v1beta\/models\/[\w.-]+:generateContent$/.test(rest) || /^(v1|v1beta)\/files\/[\w.-]+(:download)?$/.test(rest) || /^download\/(v1|v1beta)\/files\/[\w.-]+(:download)?$/.test(rest);
        if (request.headers.get("X-DG-Internal") !== "1" || !okPath || !["GET", "POST"].includes(request.method)) return new Response("Not found", { status: 404 });
        if (!env.GEMINI_API_KEY) return new Response(JSON.stringify({ error: "GEMINI_API_KEY manquant" }), { status: 503, headers: { "Content-Type": "application/json" } });
        const target = "https://generativelanguage.googleapis.com/" + rest + u.search;
        return fetch(target, { method: request.method, headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body: request.method === "POST" ? request.body : undefined });
      }
    }
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // diagnostic : échecs réseau signalés par l'app (sans données patient, sans licence requise, 1,5 Ko max)
    if (request.method === "POST" && new URL(request.url).pathname === "/api/agent/clientlog") {
      const txt = (await request.text()).slice(0, 1500);
      let info = {};
      try { info = JSON.parse(txt); } catch {}
      ctx && ctx.waitUntil && ctx.waitUntil(logIncident(env, { ...info, cf: { colo: request.cf?.colo, country: request.cf?.country, asn: request.cf?.asOrganization } }));
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const origin = request.headers.get("Origin") || "";
    if (!originAllowed(origin, env)) {
      return jsonResponse({ error: "Origine non autorisée." }, 403, corsHeaders);
    }
    if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Requête trop volumineuse." }, 413, corsHeaders);
    }
    let usageDevice = null, usageNewAction = false;
    const tracked = [];
    if (request.method === "POST" && env.REQUIRE_LICENSE === "1") {
      let lic = await licenceOk(request.headers.get("X-DG-Licence"));
      // Essai gratuit : 5 actions DentaGest IA au total, si l'essai de cet appareil (trial:<appareil>, posé par dentagest-paiement) a moins de 7 jours
      if (!lic && env.LICENCES) {
        const dev = String(request.headers.get("X-DG-Device") || "");
        if (/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) {
          const t0 = await env.LICENCES.get("trial:" + dev), ms = t0 ? new Date(String(t0).slice(0, 10) + "T00:00:00Z").getTime() : 0;
          if (ms && Date.now() - ms < 8 * 864e5) lic = { d: dev, trial: true };
        }
      }
      if (!lic) {
        return jsonResponse({ error: "DentaGest IA fait partie de l'abonnement Premium.", code: "premium_required" }, 402, corsHeaders);
      }
      // Quota mensuel (KV LICENCES partagé avec dentagest-paiement, qui crédite les packs « iax: »)
      if (env.LICENCES) {
        const path = new URL(request.url).pathname;
        if (path === "/api/agent/quota") {
          return jsonResponse(publicQuota(await quotaState(env, lic.d, lic.trial)), 200, corsHeaders);
        }
        if (path === "/api/agent/tts") {
          // la voix ne consomme pas d'action ; plafond séparé : 2 lectures par action disponible
          const q = await quotaState(env, lic.d, lic.trial), k = `iat:${lic.d}:${monthKey()}`, n = Number((await env.LICENCES.get(k)) || 0);
          if (n >= 2 * (q.quota + q.extra)) return jsonResponse({ error: "Limite de lecture vocale atteinte ce mois." }, 429, corsHeaders);
          await env.LICENCES.put(k, String(n + 1), { expirationTtl: 60 * 60 * 24 * 40 });
          usageDevice = lic.d;
        } else if (path !== "/api/agent/reminders/send") {
          const q = await quotaState(env, lic.d, lic.trial);
          const body = path === "/api/agent/chat" ? await request.clone().json().catch(() => ({})) : {};
          const last = Array.isArray(body.contents) ? body.contents[body.contents.length - 1] : null;
          // nouvelle action = message du praticien (texte ou voix), pas une réponse d'outil
          const isNewAction = Boolean(last && last.role === "user" && (last.parts || []).some((pt) => pt && (pt.text || pt.inlineData)) && !(last.parts || []).some((pt) => pt && pt.functionResponse));
          if (isNewAction && q.used >= q.quota && q.extra <= 0 && q.trial) {
            return jsonResponse({ error: "Vos " + q.quota + " actions DentaGest IA offertes pendant l'essai sont utilisées. Passez à Premium pour continuer avec DentaGest IA.", code: "premium_required", ...publicQuota(q) }, 402, corsHeaders);
          }
          if (isNewAction && q.used >= q.quota && q.extra <= 0) {
            return jsonResponse({ error: "Vous avez utilisé vos actions DentaGest IA de ce mois. Rechargez avec un pack ou attendez le 1er du mois.", code: "quota", ...publicQuota(q) }, 429, corsHeaders);
          }
          if (q.calls >= q.callCap) {
            return jsonResponse({ error: "Limite d'utilisation de DentaGest IA atteinte pour ce mois. Rechargez avec un pack.", code: "quota", ...publicQuota(q) }, 429, corsHeaders);
          }
          const ttl = { expirationTtl: 60 * 60 * 24 * 40 };
          await env.LICENCES.put(q.callsKey, String(q.calls + 1), ttl);
          usageDevice = lic.d;
          usageNewAction = isNewAction;
          if (isNewAction) {
            if (q.trial) await env.LICENCES.put(q.usedKey, String(q.used + 1), { expirationTtl: 60 * 60 * 24 * 60 });
            else if (q.used < q.quota) await env.LICENCES.put(q.usedKey, String(q.used + 1), ttl);
            else await env.LICENCES.put("iax:" + lic.d, String(q.extra - 1));
          }
        }
      }
    }

    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (!checkRateLimit(ip)) {
      return jsonResponse(
        { error: "Trop de requêtes. Réessayez dans une minute." },
        429,
        corsHeaders
      );
    }

    const url = new URL(request.url);
    try {
      if (request.method === "GET" && url.pathname === "/api/agent/health") {
        return jsonResponse(
          {
            ok: true,
            service: "dentagest-ai-agent",
            model: env.GEMINI_MODEL || DEFAULT_MODEL,
            toolsCount: TOOL_DECLARATIONS.length,
            audioInputSupported: true,
            whatsappCloudConfigured: Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID),
          },
          200,
          corsHeaders
        );
      }

      if (request.method === "POST" && url.pathname === "/api/agent/quota") {
        // sans contrôle de licence (préversion) : pas de quota
        return jsonResponse({ unlimited: true }, 200, corsHeaders);
      }
      if (usageDevice && env.LICENCES) {
        // env enrichi d'un traceur : callGemini y dépose usageMetadata, enregistré après la réponse
        env = { ...env, __track: (u) => tracked.push(u) };
        const done = () => ctx && ctx.waitUntil && ctx.waitUntil(recordUsage(env, usageDevice, tracked, usageNewAction).catch((e) => console.error("usage", e)));
        if (request.method === "POST" && url.pathname === "/api/agent/chat") {
          const r = await handleChat(request, env, corsHeaders);
          done();
          return r;
        }
        if (request.method === "POST" && url.pathname === "/api/agent/studio/autocrop") {
          const r = await handleStudioAutoCrop(request, env, corsHeaders);
          done();
          return r;
        }
        if (request.method === "POST" && url.pathname === "/api/agent/tts") {
          const r = await handleTts(request, env, corsHeaders);
          done();
          return r;
        }
      }
      if (request.method === "POST" && url.pathname === "/api/agent/tts") {
        return await handleTts(request, env, corsHeaders);
      }
      if (request.method === "POST" && url.pathname === "/api/agent/chat") {
        return await handleChat(request, env, corsHeaders);
      }

      if (request.method === "POST" && url.pathname === "/api/agent/studio/autocrop") {
        return await handleStudioAutoCrop(request, env, corsHeaders);
      }

      if (request.method === "POST" && url.pathname === "/api/agent/reminders/send") {
        return await handleSendWhatsApp(request, env, corsHeaders);
      }

      return jsonResponse({ error: "Route not found." }, 404, corsHeaders);
    } catch (err) {
      ctx && ctx.waitUntil && ctx.waitUntil(logIncident(env, { stage: "server", path: new URL(request.url).pathname, err: String(err && err.message).slice(0, 300), status: err.status || 500 }));
      return jsonResponse(
        {
          error: err.message || "Internal agent error",
          status: err.status || 500,
        },
        err.status && err.status >= 400 && err.status < 600 ? err.status : 500,
        corsHeaders
      );
    }
  },
};
