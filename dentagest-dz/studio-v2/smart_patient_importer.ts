/**
 * DentaGest DZ — v4.5.0 Smart 1-Tap Patient Importer (Boomer-Proof & Loi 18-07 Privacy-First)
 * -------------------------------------------------------------------------------------------
 * Lets any Algerian dentist import their existing patients in 1 tap from:
 *  1. Excel / CSV exports from old software (DentaGo, CabinetDZ, Almawarid, Gdent4, Excel)
 *     -> Parsed 100% LOCALLY in the browser (patient rows never leave the device).
 *  2. Phone Contacts (Android Contact Picker API or iPhone/Android .vcf export).
 *  3. Paper Patient Cards / Notebooks / Old PC Screen Photo (Gemini Vision OCR -> auto-fills form).
 *  4. Concierge WhatsApp Fallback ("Envoyez-nous votre fichier, on l'importe gratuitement").
 */

export interface ImportedPatientRecord {
  fullName: string;
  phone: string;
  whatsappNormalized?: string;
  birthDate?: string;
  allergies?: string;
  notes?: string;
  remainingBalanceDzd?: number;
  source: "csv_excel" | "phone_contacts" | "camera_ocr";
}

export interface ImportPreviewSummary {
  totalFound: number;
  newPatients: ImportedPatientRecord[];
  duplicatesSkipped: number;
  invalidRowsSkipped: number;
  detectedColumns: Record<string, string>;
}

// ============================================================================
// 1. ALGERIAN PHONE NORMALIZER (05 / 06 / 07 / +213)
// ============================================================================

export function normalizeAlgerianPhone(raw: string): { display: string; whatsapp: string } {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return { display: "", whatsapp: "" };

  let local = digits;
  if (local.startsWith("00213")) local = "0" + local.slice(5);
  else if (local.startsWith("213")) local = "0" + local.slice(3);
  else if (local.length === 9 && /^[567]/.test(local)) local = "0" + local;

  const whatsapp =
    local.startsWith("0") && local.length === 10 ? "213" + local.slice(1) : digits;

  // Format cleanly as 0550 12 34 56 for readability
  const display =
    local.length === 10
      ? `${local.slice(0, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`
      : local;

  return { display, whatsapp };
}

// ============================================================================
// 2. ZERO-CONFIG LOCAL CSV / EXCEL ROW MAPPER (FRENCH + ARABIC + ENGLISH)
// ============================================================================

const HEADER_PATTERNS: Record<string, RegExp> = {
  fullName: /^(nom\s*(et\s*)?pr[ée]nom|patient|full\s*name|nom\s*complet|الاسم\s*الكامل|المريض)$/i,
  lastName: /^(nom|nom\s*de\s*famille|last\s*name|family|اللقب)$/i,
  firstName: /^(pr[ée]nom|first\s*name|الاسم)$/i,
  phone: /^(t[ée]l[ée]?phone?|t[ée]l|mobile|gsm|whatsapp|phone|num[ée]ro|الهاتف|رقم\s*الهاتف)$/i,
  birthDate: /^(date\s*de\s*naissance|naissance|dob|birth|ddn|[âa]ge|تاريخ\s*الميلاد)$/i,
  allergies: /^(allergie?s?|ant[ée]c[ée]dents?|m[ée]dical|حساسية|سوابق)$/i,
  notes: /^(notes?|remarques?|observations?|acte|traitement|ملاحظات)$/i,
  remainingBalanceDzd: /^(reste|solde|cr[ée]dit|impay[ée]|dette|balance|الباقي)$/i,
};

export function autoMapColumns(headers: string[]): Record<string, number> {
  const mapped: Record<string, number> = {};
  headers.forEach((raw, idx) => {
    const clean = String(raw || "").trim().replace(/^["']|["']$/g, "");
    for (const [field, regex] of Object.entries(HEADER_PATTERNS)) {
      if (mapped[field] === undefined && regex.test(clean)) {
        mapped[field] = idx;
      }
    }
  });

  // Fallback loose substring matching if headers have prefixes like "Pat_Nom" or "Num_Tel_1"
  headers.forEach((raw, idx) => {
    const lower = String(raw || "").toLowerCase();
    if (mapped.phone === undefined && /(tel|gsm|mob|phone|whats|هاتف)/.test(lower)) mapped.phone = idx;
    if (mapped.firstName === undefined && /(prenom|prénom|first)/.test(lower)) mapped.firstName = idx;
    if (mapped.lastName === undefined && /(^nom|nom$|last|famille|لقب)/.test(lower) && mapped.fullName === undefined) {
      mapped.lastName = idx;
    }
    if (mapped.fullName === undefined && /(patient|client|اسم)/.test(lower)) mapped.fullName = idx;
    if (mapped.allergies === undefined && /(allerg|anteced|antécéd)/.test(lower)) mapped.allergies = idx;
    if (mapped.remainingBalanceDzd === undefined && /(reste|solde|credit|impay|باقي)/.test(lower)) {
      mapped.remainingBalanceDzd = idx;
    }
  });

  return mapped;
}

/**
 * Parses CSV or semicolon-delimited French Excel CSV completely locally in the browser.
 * (For .xlsx files, pass rows from SheetJS `XLSX.utils.sheet_to_json(sheet, { header: 1 })`
 * directly into `mapTableRowsToPatients()`).
 */
export function parseCsvText(csvText: string): string[][] {
  const clean = csvText.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const firstLine = clean.split(/\r?\n/)[0] || "";
  // French Excel in Algeria commonly exports with `;` delimiter
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";

  return clean.split(/\r?\n/).map((line) => {
    const cols: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === delimiter && !inQuotes) {
        cols.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  });
}

export function mapTableRowsToPatients(
  rows: string[][],
  existingPatients: Array<{ name: string; phone?: string }> = []
): ImportPreviewSummary {
  if (rows.length < 2) {
    return {
      totalFound: 0,
      newPatients: [],
      duplicatesSkipped: 0,
      invalidRowsSkipped: 0,
      detectedColumns: {},
    };
  }

  const headers = rows[0].map((h) => String(h ?? "").trim());
  const colMap = autoMapColumns(headers);
  const detectedColumns: Record<string, string> = {};
  for (const [k, idx] of Object.entries(colMap)) {
    detectedColumns[k] = headers[idx];
  }

  const existingPhones = new Set(
    existingPatients
      .map((p) => normalizeAlgerianPhone(p.phone || "").whatsapp)
      .filter((p) => p.length >= 9)
  );
  const existingNames = new Set(
    existingPatients.map((p) => String(p.name || "").trim().toLowerCase()).filter(Boolean)
  );

  const newPatients: ImportedPatientRecord[] = [];
  let duplicatesSkipped = 0;
  let invalidRowsSkipped = 0;

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    if (!r || r.every((cell) => !String(cell ?? "").trim())) continue;

    let fullName = "";
    if (colMap.fullName !== undefined) {
      fullName = String(r[colMap.fullName] ?? "").trim();
    } else {
      const first = colMap.firstName !== undefined ? String(r[colMap.firstName] ?? "").trim() : "";
      const last = colMap.lastName !== undefined ? String(r[colMap.lastName] ?? "").trim() : "";
      fullName = [first, last].filter(Boolean).join(" ").trim();
    }

    if (!fullName) {
      invalidRowsSkipped += 1;
      continue;
    }

    const rawPhone = colMap.phone !== undefined ? String(r[colMap.phone] ?? "").trim() : "";
    const { display, whatsapp } = normalizeAlgerianPhone(rawPhone);

    const nameKey = fullName.toLowerCase();
    const isDup =
      (whatsapp.length >= 9 && existingPhones.has(whatsapp)) || existingNames.has(nameKey);

    if (isDup) {
      duplicatesSkipped += 1;
      continue;
    }

    if (whatsapp.length >= 9) existingPhones.add(whatsapp);
    existingNames.add(nameKey);

    const rawBalance =
      colMap.remainingBalanceDzd !== undefined
        ? Number(String(r[colMap.remainingBalanceDzd] ?? "").replace(/[^\d.-]/g, "")) || 0
        : 0;

    newPatients.push({
      fullName,
      phone: display,
      whatsappNormalized: whatsapp || undefined,
      birthDate: colMap.birthDate !== undefined ? String(r[colMap.birthDate] ?? "").trim() || undefined : undefined,
      allergies: colMap.allergies !== undefined ? String(r[colMap.allergies] ?? "").trim() || undefined : undefined,
      notes: colMap.notes !== undefined ? String(r[colMap.notes] ?? "").trim() || undefined : undefined,
      remainingBalanceDzd: rawBalance > 0 ? rawBalance : undefined,
      source: "csv_excel",
    });
  }

  return {
    totalFound: newPatients.length + duplicatesSkipped,
    newPatients,
    duplicatesSkipped,
    invalidRowsSkipped,
    detectedColumns,
  };
}

// ============================================================================
// 3. PHONE CONTACTS IMPORTER (.VCF EXPORT + ANDROID CONTACT PICKER API)
// ============================================================================

export function parseVcfContacts(
  vcfText: string,
  existingPatients: Array<{ name: string; phone?: string }> = []
): ImportPreviewSummary {
  const cards = vcfText.split(/BEGIN:VCARD/i).slice(1);
  const rows: string[][] = [["Nom Complet", "Téléphone"]];

  for (const card of cards) {
    const fnMatch = card.match(/^FN[^:]*:(.+)$/im);
    const telMatch = card.match(/^TEL[^:]*:(.+)$/im);
    const name = fnMatch ? fnMatch[1].trim() : "";
    const tel = telMatch ? telMatch[1].trim() : "";
    if (name || tel) {
      rows.push([name || tel, tel]);
    }
  }

  const res = mapTableRowsToPatients(rows, existingPatients);
  res.newPatients = res.newPatients.map((p) => ({ ...p, source: "phone_contacts" }));
  return res;
}

export async function pickPhoneContactsNative(): Promise<ImportedPatientRecord[]> {
  const nav = navigator as any;
  if (!nav?.contacts?.select) {
    throw new Error("Sélecteur direct non disponible sur ce navigateur — utilisez un fichier .vcf.");
  }
  const selected = await nav.contacts.select(["name", "tel"], { multiple: true });
  return (selected || [])
    .map((c: any) => {
      const name = Array.isArray(c.name) ? c.name[0] : String(c.name || "");
      const rawTel = Array.isArray(c.tel) ? c.tel[0] : String(c.tel || "");
      const { display, whatsapp } = normalizeAlgerianPhone(rawTel);
      return {
        fullName: name.trim(),
        phone: display,
        whatsappNormalized: whatsapp || undefined,
        source: "phone_contacts" as const,
      };
    })
    .filter((p: ImportedPatientRecord) => Boolean(p.fullName));
}

// ============================================================================
// 4. CAMERA PAPER-CARD / OLD-SCREEN OCR PROMPT (GEMINI 3.6 FLASH VISION)
// ============================================================================

/**
 * Send this prompt alongside a camera photo of a handwritten paper patient card,
 * appointment notebook page, or old software screen to `gemini-3.6-flash`
 * (`responseMimeType: "application/json"`).
 */
export const CAMERA_PATIENT_OCR_PROMPT = `Tu es un assistant médical pour un cabinet dentaire en Algérie (DentaGest DZ).
Extrais proprement les informations patient visibles sur cette photo (fiche papier manuscrite ou imprimée en français/arabe, page de cahier, ou photo d'écran d'un ancien logiciel dentaire).
Retourne STRICTEMENT un JSON valide au format :
{
  "patients": [
    {
      "fullName": "Nom et Prénom",
      "phone": "Numéro de téléphone algérien si visible sinon chaîne vide",
      "birthDate": "Date de naissance ou âge si visible sinon chaîne vide",
      "allergies": "Allergies ou antécédents médicaux si visibles sinon chaîne vide",
      "notes": "Dernier soin ou remarque clinique si visible sinon chaîne vide",
      "remainingBalanceDzd": 0
    }
  ]
}
N'invente jamais de numéro de téléphone ou de montant illisible.`;

// ============================================================================
// 5. CONCIERGE WHATSAPP MIGRATION FALLBACK
// ============================================================================

export function buildMigrationHelpWhatsAppUrl(supportWhatsappNumber: string, clinicName?: string): string {
  const { whatsapp } = normalizeAlgerianPhone(supportWhatsappNumber);
  const msg = `Bonjour l'équipe DentaGest DZ, je souhaite de l'aide pour importer ma liste de patients${
    clinicName ? ` (${clinicName})` : ""
  }. Voici mon fichier :`;
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`;
}
