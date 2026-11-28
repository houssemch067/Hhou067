/**
 * DentaGest DZ — Full-App Client-Side Tool Executor & Local PWA Adapter
 * ---------------------------------------------------------------------
 * Executes all 13 DentaGest IA tools directly against the clinic's local PWA
 * modules: Accueil, Patients, Agenda, WhatsApp, Ordonnances, Studio, and Caisse.
 */

import {
  applySmartCrop,
  compressForVision,
  renderBeforeAfterVideo,
} from "./dentagest-studio-engine.js";

const REQUIRED_CALLBACKS = [
  "navigateModule",
  "searchPatients",
  "upsertPatient",
  "getAppointmentsByDate",
  "saveAppointment",
  "updateAppointmentStatus",
  "saveOrdonnance",
  "recordPayment",
  "getCaisseSummary",
  "getStudioPhotos",
  "setStudioPhoto",
];

/* Date locale (Algérie) et non UTC : évite de basculer au lendemain avant 1 h du matin. */
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
}

function fromMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function buildReminderText({ patient_name, date, time, language = "fr", clinic_name }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ""));
  if (m) date = `${m[3]}/${m[2]}/${m[1]}`;
  const clinic = clinic_name || "notre cabinet dentaire";
  if (language === "darija") {
    return `Salam ${patient_name}, nfekrouk belli 3andek rendez-vous f ${clinic} nhar ${date} 3la ${time}. Ila kayen ay taghyir, b3athelna message. Marhba bik !`;
  }
  if (language === "ar") {
    return `مرحباً ${patient_name}، نذكركم بموعدكم في ${clinic} يوم ${date} على الساعة ${time}. في حال الرغبة في التعديل يرجى إعلامنا. أهلاً بكم.`;
  }
  return `Bonjour ${patient_name}, nous vous rappelons votre rendez-vous au ${clinic} le ${date} à ${time}. En cas d'empêchement, merci de nous prévenir par message. À bientôt !`;
}

export function createDentaGestToolRunner({ workerBaseUrl, adapter } = {}) {
  // Aucune donnée de démonstration : l'app doit fournir toutes les fonctions (vraies données du cabinet).
  const missing = REQUIRED_CALLBACKS.filter((k) => typeof adapter?.[k] !== "function");
  if (missing.length) throw new Error(`Adaptateur DentaGest incomplet : ${missing.join(", ")}`);
  const store = adapter;
  const authHeaders = () => ({ "Content-Type": "application/json", ...(store.requestHeaders?.() || {}) });
  const baseUrl = String(workerBaseUrl || "").replace(/\/$/, "");

  async function autoCropSingle(dataUrl, { aspect_ratio = "9:16", focus = "full_smile" }) {
    const compressed = await compressForVision(dataUrl, 1024);
    const res = await fetch(`${baseUrl}/api/agent/studio/autocrop`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        focus,
        aspectRatio: aspect_ratio,
      }),
    });
    const cropMeta = await res.json();
    if (!res.ok) {
      throw new Error(cropMeta.error || "Échec de l'analyse vision auto-crop.");
    }
    const cropped = await applySmartCrop(dataUrl, cropMeta, aspect_ratio);
    return { cropMeta, cropped };
  }

  return {
    adapter: store,

    async executeTool(name, args = {}, { onArtifact } = {}) {
      switch (name) {
        case "navigate_module": {
          return store.navigateModule(args.module);
        }

        case "get_daily_summary": {
          const date = args.date || todayISO();
          const [appts, caisse] = await Promise.all([
            store.getAppointmentsByDate(date),
            store.getCaisseSummary(date),
          ]);
          const sorted = [...appts].sort((a, b) => String(a.time).localeCompare(String(b.time)));
          return {
            date,
            appointments_count: sorted.length,
            next_appointments: sorted.slice(0, 5),
            caisse_day_total_dzd: caisse.day_total_dzd,
            unpaid_total_dzd: caisse.unpaid_total_dzd,
          };
        }

        case "search_patients": {
          const matches = await store.searchPatients(args.query);
          return { found: matches.length, patients: matches.slice(0, 10) };
        }

        case "create_or_update_patient": {
          return await store.upsertPatient(args);
        }

        case "check_agenda_availability": {
          const duration = Number(args.duration_minutes) || 30;
          const existing = await store.getAppointmentsByDate(args.date);
          const workStart = toMinutes(store.workHours?.start || "09:00");
          const workEnd = toMinutes(store.workHours?.end || "17:30");
          const step = store.workHours?.slotMinutes || 30;

          const busy = existing.map((a) => ({
            start: toMinutes(a.time),
            end: toMinutes(a.time) + (Number(a.duration_minutes) || 30),
          }));

          const freeSlots = [];
          for (let t = workStart; t + duration <= workEnd; t += step) {
            const overlaps = busy.some((b) => t < b.end && t + duration > b.start);
            if (!overlaps) freeSlots.push(fromMinutes(t));
          }

          return {
            date: args.date,
            duration_minutes: duration,
            booked_count: existing.length,
            booked: existing.map((a) => ({
              time: a.time,
              duration_minutes: a.duration_minutes || 30,
              patient_name: a.patient_name,
              treatment: a.treatment,
            })),
            free_slots: freeSlots,
          };
        }

        case "book_appointment": {
          const duration = Number(args.duration_minutes) || 30;
          const existing = await store.getAppointmentsByDate(args.date);
          const reqStart = toMinutes(args.time);
          const reqEnd = reqStart + duration;

          const conflict = existing.find((a) => {
            const s = toMinutes(a.time);
            const e = s + (Number(a.duration_minutes) || 30);
            return reqStart < e && reqEnd > s;
          });

          if (conflict) {
            return {
              booked: false,
              conflict: true,
              message: `Créneau déjà occupé à ${conflict.time} (${conflict.patient_name} - ${conflict.treatment}).`,
            };
          }

          const saved = await store.saveAppointment({
            patient_name: args.patient_name,
            patient_phone: args.patient_phone || "",
            date: args.date,
            time: args.time,
            duration_minutes: duration,
            treatment: args.treatment,
            notes: args.notes || "",
          });

          return { booked: true, appointment: saved };
        }

        case "cancel_or_reschedule_appointment": {
          return await store.updateAppointmentStatus(args);
        }

        case "prepare_whatsapp_reminder": {
          const phone = args.patient_phone || store.findPhone?.(args.patient_name) || "";
          if (!phone) {
            return { sent: false, error: `Aucun numéro de téléphone enregistré pour ${args.patient_name}. Demandez-le au praticien.` };
          }
          const message = buildReminderText({
            patient_name: args.patient_name,
            date: args.date,
            time: args.time,
            language: args.language || "fr",
            clinic_name: args.clinic_name || store.clinicName,
          });

          const res = await fetch(`${baseUrl}/api/agent/reminders/send`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
              phone,
              message,
              autoSend: Boolean(args.auto_send),
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Échec de préparation du rappel.");
          store.markReminder?.({ patient_name: args.patient_name, date: args.date });

          if (typeof onArtifact === "function" && data.waMeUrl) {
            onArtifact({
              type: "whatsapp_link",
              label: `Envoyer rappel WhatsApp à ${args.patient_name}`,
              url: data.waMeUrl,
              message,
              sent: Boolean(data.sent),
            });
          }

          return {
            sent: Boolean(data.sent),
            mode: data.mode || "wa_me_fallback",
            waMeUrl: data.waMeUrl,
            message,
          };
        }

        case "generate_ordonnance": {
          // Les modèles et les alertes allergies viennent de l'app (Modèles d'ordonnance du cabinet).
          const saved = await store.saveOrdonnance({
            patient_name: args.patient_name,
            template_key: args.template_key,
            custom_items: Array.isArray(args.custom_items) ? args.custom_items : [],
            notes: args.notes || "",
          });
          if (saved && saved.created !== false && typeof onArtifact === "function") {
            onArtifact({ type: "ordonnance", ordonnance: saved });
          }
          return saved && saved.created === false ? saved : { created: true, ordonnance: saved, validation_required: true };
        }

        case "record_payment": {
          const saved = await store.recordPayment(args);
          if (saved && saved.recorded === false) return saved;
          if (typeof onArtifact === "function") {
            onArtifact({
              type: "payment_receipt",
              payment: saved,
            });
          }
          return { recorded: true, payment: saved };
        }

        case "get_caisse_summary": {
          return await store.getCaisseSummary(args.date || todayISO());
        }

        case "studio_autocrop_photo": {
          const photos = store.getStudioPhotos();
          const aspect_ratio = args.aspect_ratio || "9:16";
          const focus = args.focus || "full_smile";
          const slots = args.slot === "both" ? ["before", "after"] : [args.slot];
          const results = {};

          for (const slot of slots) {
            const src = slot === "before" ? photos.beforeDataUrl : photos.afterDataUrl;
            if (!src) {
              results[slot] = { error: `Aucune photo '${slot}' chargée dans le Studio.` };
              continue;
            }
            const { cropMeta, cropped } = await autoCropSingle(src, { aspect_ratio, focus });
            store.setStudioPhoto(slot, cropped.dataUrl);
            results[slot] = {
              cropped: true,
              aspect_ratio,
              rotation_deg: cropMeta.rotation_deg,
              quality_note_fr: cropMeta.quality_note_fr,
            };
            if (typeof onArtifact === "function") {
              onArtifact({
                type: "cropped_image",
                slot,
                dataUrl: cropped.dataUrl,
                note: cropMeta.quality_note_fr,
              });
            }
          }

          return { results };
        }

        case "studio_create_before_after_video": {
          let photos = store.getStudioPhotos();
          if (!photos.beforeDataUrl || !photos.afterDataUrl) {
            return {
              created: false,
              error:
                "Veuillez charger les deux photos (Avant et Après) dans le Studio avant de créer la vidéo.",
            };
          }

          const aspectRatio = args.aspect_ratio || "9:16";
          if (args.auto_crop_first !== false) {
            const [bRes, aRes] = await Promise.all([
              autoCropSingle(photos.beforeDataUrl, {
                aspect_ratio: aspectRatio,
                focus: "full_smile",
              }),
              autoCropSingle(photos.afterDataUrl, {
                aspect_ratio: aspectRatio,
                focus: "full_smile",
              }),
            ]);
            store.setStudioPhoto("before", bRes.cropped.dataUrl);
            store.setStudioPhoto("after", aRes.cropped.dataUrl);
            photos = store.getStudioPhotos();
          }

          const video = await renderBeforeAfterVideo({
            beforeDataUrl: photos.beforeDataUrl,
            afterDataUrl: photos.afterDataUrl,
            aspectRatio,
            transition: args.transition || "slider_wipe",
            durationSeconds: Number(args.duration_seconds) || 5,
            beforeLabel: args.before_label || "AVANT",
            afterLabel: args.after_label || "APRÈS",
            watermark: args.watermark || store.clinicName || "DentaGest DZ",
          });

          if (typeof onArtifact === "function") {
            onArtifact({
              type: "studio_video",
              url: video.url,
              extension: video.extension,
              aspectRatio,
              transition: args.transition || "slider_wipe",
              durationSeconds: video.durationSeconds,
            });
          }

          return {
            created: true,
            aspectRatio,
            transition: args.transition || "slider_wipe",
            durationSeconds: video.durationSeconds,
            format: video.extension,
          };
        }

        default:
          return { error: `Outil inconnu : ${name}` };
      }
    },
  };
}
