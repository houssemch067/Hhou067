// DentaGest DZ — site + Cloud du cabinet (synchronisation chiffrée de bout en bout, équipe, multi-praticiens)
import APP from "./app-index.html";
import GUIDE from "./installer-android.html";
import LANDING from "./decouvrir.html";
import SW_JS from "./sw.txt";
import AI_WIDGET from "./ai-widget.txt";
import AI_TOOLS from "./ai-tools.txt";
import AI_ENGINE from "./ai-engine.txt";
import AI_CSS from "./ai-css.txt";
import MANIFEST from "./manifest.txt";
// CAS-BEGIN
import CAS_BF_0 from "./cas-bf-0.bin";
import CAS_BF_1 from "./cas-bf-1.bin";
import CAS_BF_2 from "./cas-bf-2.bin";
import CAS_BF_3 from "./cas-bf-3.bin";
import CAS_BF_4 from "./cas-bf-4.bin";
import CAS_BLANCH_0 from "./cas-blanch-0.bin";
import CAS_BLANCH_1 from "./cas-blanch-1.bin";
import CAS_BLANCH_2 from "./cas-blanch-2.bin";
import CAS_BRIDGE_0 from "./cas-bridge-0.bin";
import CAS_BRIDGE_1 from "./cas-bridge-1.bin";
import CAS_FACE_0 from "./cas-face-0.bin";
import CAS_FACE_1 from "./cas-face-1.bin";
import CAS_IMPLANT_0 from "./cas-implant-0.bin";
import CAS_IMPLANT_1 from "./cas-implant-1.bin";
import CAS_ODF_0 from "./cas-odf-0.bin";
import CAS_ODF_1 from "./cas-odf-1.bin";
import CAS_ODF_2 from "./cas-odf-2.bin";
import CAS_ODF_3 from "./cas-odf-3.bin";
import CAS_ODF_4 from "./cas-odf-4.bin";
// photos d'exemple du Studio IA v2
import V2_AESTHETIC_VENEERS_AFTER from "./v2-aesthetic_veneers_after.bin";
import V2_AESTHETIC_VENEERS_BEFORE from "./v2-aesthetic_veneers_before.bin";
import V2_CARIES_COMPOSITE_AFTER from "./v2-caries_composite_after.bin";
import V2_CARIES_COMPOSITE_BEFORE from "./v2-caries_composite_before.bin";
import V2_CARIES_MID_PREPARED_CAVITY from "./v2-caries_mid_prepared_cavity.bin";
import V2_CLINIC_BOUTIQUE_READY_AFTER from "./v2-clinic_boutique_ready_after.bin";
import V2_CLINIC_EMPTY_ROOM_BEFORE from "./v2-clinic_empty_room_before.bin";
import V2_FLAGSHIP_DSD_FACE_AFTER from "./v2-flagship_dsd_face_after.bin";
import V2_FLAGSHIP_DSD_FACE_BEFORE from "./v2-flagship_dsd_face_before.bin";
import V2_FLAGSHIP_DSD_MOUTH_AFTER from "./v2-flagship_dsd_mouth_after.bin";
import V2_FLAGSHIP_DSD_MOUTH_BEFORE from "./v2-flagship_dsd_mouth_before.bin";
import V2_FULL_ARCH_CROWNS_AFTER from "./v2-full_arch_crowns_after.bin";
import V2_FULL_ARCH_CROWNS_BEFORE from "./v2-full_arch_crowns_before.bin";
import V2_LASER_GINGIVECTOMY_AFTER from "./v2-laser_gingivectomy_after.bin";
import V2_LASER_GINGIVECTOMY_BEFORE from "./v2-laser_gingivectomy_before.bin";
import V2_LED_BLEACHING_AFTER from "./v2-led_bleaching_after.bin";
import V2_LED_BLEACHING_BEFORE from "./v2-led_bleaching_before.bin";
import V2_ODF_BRACKETS_AFTER from "./v2-odf_brackets_after.bin";
import V2_ODF_BRACKETS_BEFORE from "./v2-odf_brackets_before.bin";
import V2_ODF_ENCOMBREMENT_FRONTAL_AFTER from "./v2-odf_encombrement_frontal_after.bin";
import V2_ODF_ENCOMBREMENT_FRONTAL_BEFORE from "./v2-odf_encombrement_frontal_before.bin";
import V2_ORTHO_ARCH_AFTER from "./v2-ortho_arch_after.bin";
import V2_ORTHO_ARCH_BEFORE from "./v2-ortho_arch_before.bin";
import V2_TARTAR_SCALING_AFTER from "./v2-tartar_scaling_after.bin";
import V2_TARTAR_SCALING_BEFORE from "./v2-tartar_scaling_before.bin";
import V2_WHITENING_MID_BARRIER_GEL from "./v2-whitening_mid_barrier_gel.bin";
// CAS-END
/* fichiers servis par le Worker (et non par les assets) : service worker + assistant DentaGest IA */
// CASMAP-BEGIN
/* photos d'exemple des « Vidéos de cas » (modules binaires : le dépôt des fichiers statiques est bloqué depuis la session cloud) */
var CAS = {
  "/demo/cas/bf-0.jpg": CAS_BF_0,
  "/demo/cas/bf-1.jpg": CAS_BF_1,
  "/demo/cas/bf-2.jpg": CAS_BF_2,
  "/demo/cas/bf-3.jpg": CAS_BF_3,
  "/demo/cas/bf-4.jpg": CAS_BF_4,
  "/demo/cas/blanch-0.jpg": CAS_BLANCH_0,
  "/demo/cas/blanch-1.jpg": CAS_BLANCH_1,
  "/demo/cas/blanch-2.jpg": CAS_BLANCH_2,
  "/demo/cas/bridge-0.jpg": CAS_BRIDGE_0,
  "/demo/cas/bridge-1.jpg": CAS_BRIDGE_1,
  "/demo/cas/face-0.jpg": CAS_FACE_0,
  "/demo/cas/face-1.jpg": CAS_FACE_1,
  "/demo/cas/implant-0.jpg": CAS_IMPLANT_0,
  "/demo/cas/implant-1.jpg": CAS_IMPLANT_1,
  "/demo/cas/odf-0.jpg": CAS_ODF_0,
  "/demo/cas/odf-1.jpg": CAS_ODF_1,
  "/demo/cas/odf-2.jpg": CAS_ODF_2,
  "/demo/cas/odf-3.jpg": CAS_ODF_3,
  "/demo/cas/odf-4.jpg": CAS_ODF_4,
  "/demo/v2/aesthetic_veneers_after.jpg": V2_AESTHETIC_VENEERS_AFTER,
  "/demo/v2/aesthetic_veneers_before.jpg": V2_AESTHETIC_VENEERS_BEFORE,
  "/demo/v2/caries_composite_after.jpg": V2_CARIES_COMPOSITE_AFTER,
  "/demo/v2/caries_composite_before.jpg": V2_CARIES_COMPOSITE_BEFORE,
  "/demo/v2/caries_mid_prepared_cavity.jpg": V2_CARIES_MID_PREPARED_CAVITY,
  "/demo/v2/clinic_boutique_ready_after.jpg": V2_CLINIC_BOUTIQUE_READY_AFTER,
  "/demo/v2/clinic_empty_room_before.jpg": V2_CLINIC_EMPTY_ROOM_BEFORE,
  "/demo/v2/flagship_dsd_face_after.jpg": V2_FLAGSHIP_DSD_FACE_AFTER,
  "/demo/v2/flagship_dsd_face_before.jpg": V2_FLAGSHIP_DSD_FACE_BEFORE,
  "/demo/v2/flagship_dsd_mouth_after.jpg": V2_FLAGSHIP_DSD_MOUTH_AFTER,
  "/demo/v2/flagship_dsd_mouth_before.jpg": V2_FLAGSHIP_DSD_MOUTH_BEFORE,
  "/demo/v2/full_arch_crowns_after.jpg": V2_FULL_ARCH_CROWNS_AFTER,
  "/demo/v2/full_arch_crowns_before.jpg": V2_FULL_ARCH_CROWNS_BEFORE,
  "/demo/v2/laser_gingivectomy_after.jpg": V2_LASER_GINGIVECTOMY_AFTER,
  "/demo/v2/laser_gingivectomy_before.jpg": V2_LASER_GINGIVECTOMY_BEFORE,
  "/demo/v2/led_bleaching_after.jpg": V2_LED_BLEACHING_AFTER,
  "/demo/v2/led_bleaching_before.jpg": V2_LED_BLEACHING_BEFORE,
  "/demo/v2/odf_brackets_after.jpg": V2_ODF_BRACKETS_AFTER,
  "/demo/v2/odf_brackets_before.jpg": V2_ODF_BRACKETS_BEFORE,
  "/demo/v2/odf_encombrement_frontal_after.jpg": V2_ODF_ENCOMBREMENT_FRONTAL_AFTER,
  "/demo/v2/odf_encombrement_frontal_before.jpg": V2_ODF_ENCOMBREMENT_FRONTAL_BEFORE,
  "/demo/v2/ortho_arch_after.jpg": V2_ORTHO_ARCH_AFTER,
  "/demo/v2/ortho_arch_before.jpg": V2_ORTHO_ARCH_BEFORE,
  "/demo/v2/tartar_scaling_after.jpg": V2_TARTAR_SCALING_AFTER,
  "/demo/v2/tartar_scaling_before.jpg": V2_TARTAR_SCALING_BEFORE,
  "/demo/v2/whitening_mid_barrier_gel.jpg": V2_WHITENING_MID_BARRIER_GEL
};
// CASMAP-END
var FILES = {
  "/sw.js": [SW_JS, "application/javascript"],
  "/ai/dentagest-agent-widget.js": [AI_WIDGET, "application/javascript"],
  "/ai/dentagest-agent-tools.js": [AI_TOOLS, "application/javascript"],
  "/ai/dentagest-studio-engine.js": [AI_ENGINE, "application/javascript"],
  "/ai/dentagest-agent-widget.css": [AI_CSS, "text/css"],
  "/manifest.webmanifest": [MANIFEST, "application/manifest+json"]
};
var __name = (f) => f;
var WA_ROUTES = {};
var WaError = class extends Error {};
var webhook = async () => new Response("Bientôt disponible", { status: 404 });
var TYPES = { woff2: "font/woff2", png: "image/png", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", webmanifest: "application/manifest+json" };
var PAGES = { "/": APP, "/index.html": APP, "/installer-android": GUIDE, "/installer-android.html": GUIDE, "/decouvrir": LANDING, "/decouvrir.html": LANDING };
var COLS = { patients: "", rdv: "", ordos: "o", certifs: "o", modeles: "o", meds: "o", paiements: "f", devis: "f", labo: "", depenses: "f", radios: "", config: "" };
var PERMS = /^[fopd]*$/;
var SCOPED = ["rdv", "paiements", "devis"];
var own = (u) => u.role !== "owner" && String(u.perms || "").includes("d");
var PRF = (v) => typeof v === "string" && v.length > 0 && v.length <= 100 ? v : null;
var LOGIN = /^[a-z0-9][a-z0-9._-]{2,39}$/;
var B64 = /^[A-Za-z0-9_-]{16,200}$/;
var MAX_REC = 15e5;
var PAGE = 200;
var enc2 = new TextEncoder();
var NOSTORE = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" };
var json = /* @__PURE__ */ __name((o, status = 200) => new Response(JSON.stringify(o), { status, headers: NOSTORE }), "json");
var fail = /* @__PURE__ */ __name((status, error, extra) => json({ error, ...extra }, status), "fail");
var HttpError = class extends Error {
  static {
    __name(this, "HttpError");
  }
  constructor(status, msg, extra) {
    super(msg);
    this.status = status;
    this.extra = extra;
  }
};
var bad = /* @__PURE__ */ __name((msg = "Demande invalide") => {
  throw new HttpError(400, msg);
}, "bad");
var b64u = /* @__PURE__ */ __name((buf) => {
  let s = "";
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}, "b64u");
var rnd = /* @__PURE__ */ __name((n = 16) => b64u(crypto.getRandomValues(new Uint8Array(n))), "rnd");
var hex2 = /* @__PURE__ */ __name((buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join(""), "hex");
var sha = /* @__PURE__ */ __name(async (s) => hex2(await crypto.subtle.digest("SHA-256", enc2.encode(s))), "sha");
async function hmac(secret, s) {
  const k = await crypto.subtle.importKey("raw", enc2.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc2.encode(s)));
}
__name(hmac, "hmac");
function safeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
__name(safeEq, "safeEq");
var pepper = /* @__PURE__ */ __name((env) => env.PEPPER || "dentagest-dev-pepper", "pepper");
var authHash = /* @__PURE__ */ __name((env, auth) => sha(pepper(env) + ":" + auth), "authHash");
var str = /* @__PURE__ */ __name((v, max = 4e3) => typeof v === "string" && v.length <= max ? v : bad(), "str");
var b64f = /* @__PURE__ */ __name((v) => typeof v === "string" && B64.test(v) ? v : bad(), "b64f");
var wrappedF = /* @__PURE__ */ __name((v) => typeof v === "string" && /^[A-Za-z0-9_-]{40,400}$/.test(v) ? v : bad(), "wrappedF");
var loginF = /* @__PURE__ */ __name((v) => {
  const l = String(v || "").trim().toLowerCase();
  if (!LOGIN.test(l)) bad("Identifiant invalide : 3 \xE0 40 caract\xE8res, lettres, chiffres, point, tiret.");
  return l;
}, "loginF");
var deviceF = /* @__PURE__ */ __name((v) => String(v || "Appareil").slice(0, 80), "deviceF");
var can = /* @__PURE__ */ __name((u, col, write) => {
  if (!(col in COLS)) return false;
  if (u.role === "owner") return true;
  const need = col === "config" && write ? "p" : COLS[col];
  return !need || u.perms.includes(need);
}, "can");
async function newSession(env, user, device) {
  const token = rnd(32), now = Date.now();
  await env.DB.prepare("INSERT INTO sessions (id, token_hash, user_id, cabinet_id, device, created_at, last_seen) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)").bind(crypto.randomUUID(), await sha(token), user.id, user.cabinet_id, deviceF(device), now).run();
  return token;
}
__name(newSession, "newSession");
var me = /* @__PURE__ */ __name((u) => ({ id: u.id, login: u.login, name: u.name_enc, role: u.role, perms: u.role === "owner" ? "fop" : u.perms, mustChange: !!u.must_change, cabinet: u.cabinet_id }), "me");
async function authed(req, env, ctx) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Bearer ")) throw new HttpError(401, "session");
  const row2 = await env.DB.prepare(
    "SELECT s.id AS sid, s.revoked, s.last_seen, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?1"
  ).bind(await sha(h.slice(7).trim())).first();
  if (!row2) throw new HttpError(401, "session");
  if (row2.revoked || !row2.active) throw new HttpError(401, "revoked");
  if (Date.now() - row2.last_seen > 12e4)
    ctx.waitUntil(env.DB.prepare("UPDATE sessions SET last_seen = ?1 WHERE id = ?2").bind(Date.now(), row2.sid).run());
  return row2;
}
__name(authed, "authed");
var ownerOnly = /* @__PURE__ */ __name((u) => {
  if (u.role !== "owner") throw new HttpError(403, "R\xE9serv\xE9 au titulaire du cabinet");
}, "ownerOnly");
async function register(env, b) {
  const login2 = loginF(b.login), now = Date.now();
  const cab = crypto.randomUUID(), uid = crypto.randomUUID();
  if (await env.DB.prepare("SELECT 1 FROM users WHERE login = ?1").bind(login2).first()) bad("Cet identifiant est d\xE9j\xE0 utilis\xE9, choisissez-en un autre.");
  const user = { id: uid, cabinet_id: cab, login: login2, name_enc: str(b.name, 2e3), role: "owner", perms: "fop", must_change: 0 };
  await env.DB.batch([
    env.DB.prepare("INSERT INTO cabinets (id, created_at, rec_salt, rec_auth, rec_wrapped) VALUES (?1, ?2, ?3, ?4, ?5)").bind(cab, now, b64f(b.rsalt), await authHash(env, b64f(b.rauth)), wrappedF(b.rwrapped)),
    env.DB.prepare("INSERT INTO users (id, cabinet_id, login, name_enc, role, perms, kdf_salt, auth_hash, wrapped, created_at) VALUES (?1, ?2, ?3, ?4, 'owner', 'fop', ?5, ?6, ?7, ?8)").bind(uid, cab, login2, user.name_enc, b64f(b.salt), await authHash(env, b64f(b.auth)), wrappedF(b.wrapped), now)
  ]);
  return { token: await newSession(env, user, b.device), me: me(user) };
}
__name(register, "register");
async function fakeSalt(env, kind, login2) {
  return b64u((await hmac(pepper(env), kind + ":" + login2)).slice(0, 16));
}
__name(fakeSalt, "fakeSalt");
async function prelogin(env, b) {
  const login2 = String(b.login || "").trim().toLowerCase();
  const u = LOGIN.test(login2) ? await env.DB.prepare("SELECT kdf_salt FROM users WHERE login = ?1").bind(login2).first() : null;
  return { salt: u ? u.kdf_salt : await fakeSalt(env, "k", login2) };
}
__name(prelogin, "prelogin");
async function checkLock(u) {
  if (u.locked_until > Date.now()) {
    const min = Math.ceil((u.locked_until - Date.now()) / 6e4);
    throw new HttpError(429, "Trop d\u2019essais. R\xE9essayez dans " + min + " minute" + (min > 1 ? "s" : "") + ".");
  }
}
__name(checkLock, "checkLock");
async function noteFail(env, u) {
  const f = u.fails + 1, lock = f >= 5 ? Date.now() + Math.min(60, 2 ** (f - 5)) * 6e4 : 0;
  await env.DB.prepare("UPDATE users SET fails = ?1, locked_until = ?2 WHERE id = ?3").bind(f, lock, u.id).run();
}
__name(noteFail, "noteFail");
async function login(env, b) {
  const l = String(b.login || "").trim().toLowerCase();
  const u = LOGIN.test(l) ? await env.DB.prepare("SELECT * FROM users WHERE login = ?1").bind(l).first() : null;
  const wrong = new HttpError(401, "Identifiant ou mot de passe incorrect");
  if (!u) throw wrong;
  await checkLock(u);
  if (!safeEq(await authHash(env, String(b.auth || "")), u.auth_hash)) {
    await noteFail(env, u);
    throw wrong;
  }
  if (!u.active) throw new HttpError(403, "Ce compte a \xE9t\xE9 d\xE9sactiv\xE9 par le titulaire du cabinet.");
  if (u.fails) await env.DB.prepare("UPDATE users SET fails = 0, locked_until = 0 WHERE id = ?1").bind(u.id).run();
  return { token: await newSession(env, u, b.device), me: me(u), wrapped: u.wrapped };
}
__name(login, "login");
async function changePassword(env, u, b) {
  if (!safeEq(await authHash(env, String(b.current || "")), u.auth_hash)) throw new HttpError(403, "Mot de passe actuel incorrect");
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET kdf_salt = ?1, auth_hash = ?2, wrapped = ?3, must_change = 0 WHERE id = ?4").bind(b64f(b.salt), await authHash(env, b64f(b.auth)), wrappedF(b.wrapped), u.id),
    env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE user_id = ?1 AND id != ?2").bind(u.id, u.sid)
  ]);
  return { ok: true };
}
__name(changePassword, "changePassword");
async function ownerByLogin(env, login2) {
  const l = String(login2 || "").trim().toLowerCase();
  if (!LOGIN.test(l)) return null;
  return env.DB.prepare("SELECT u.*, c.rec_salt, c.rec_auth, c.rec_wrapped FROM users u JOIN cabinets c ON c.id = u.cabinet_id WHERE u.login = ?1 AND u.role = 'owner'").bind(l).first();
}
__name(ownerByLogin, "ownerByLogin");
async function recover(env, b, step) {
  const u = await ownerByLogin(env, b.login);
  if (step === "start") return { salt: u ? u.rec_salt : await fakeSalt(env, "r", String(b.login || "")) };
  const wrong = new HttpError(401, "Code de secours incorrect");
  if (!u) throw wrong;
  await checkLock(u);
  if (!safeEq(await authHash(env, String(b.rauth || "")), u.rec_auth)) {
    await noteFail(env, u);
    throw wrong;
  }
  if (step === "key") return { rwrapped: u.rec_wrapped };
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET kdf_salt = ?1, auth_hash = ?2, wrapped = ?3, must_change = 0, fails = 0, locked_until = 0, active = 1 WHERE id = ?4").bind(b64f(b.salt), await authHash(env, b64f(b.auth)), wrappedF(b.wrapped), u.id),
    env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE user_id = ?1").bind(u.id)
  ]);
  return { token: await newSession(env, u, b.device), me: me(u) };
}
__name(recover, "recover");
async function setRecovery(env, u, b) {
  ownerOnly(u);
  if (!safeEq(await authHash(env, String(b.current || "")), u.auth_hash)) throw new HttpError(403, "Mot de passe incorrect");
  await env.DB.prepare("UPDATE cabinets SET rec_salt = ?1, rec_auth = ?2, rec_wrapped = ?3 WHERE id = ?4").bind(b64f(b.rsalt), await authHash(env, b64f(b.rauth)), wrappedF(b.rwrapped), u.cabinet_id).run();
  return { ok: true };
}
__name(setRecovery, "setRecovery");
async function team(env, u) {
  ownerOnly(u);
  const [users, sessions] = await env.DB.batch([
    env.DB.prepare("SELECT id, login, name_enc AS name, role, perms, active, must_change AS mustChange, created_at AS created FROM users WHERE cabinet_id = ?1 ORDER BY created_at").bind(u.cabinet_id),
    env.DB.prepare("SELECT id, user_id AS user, device, created_at AS created, last_seen AS seen FROM sessions WHERE cabinet_id = ?1 AND revoked = 0 ORDER BY last_seen DESC").bind(u.cabinet_id)
  ]);
  return { users: users.results, sessions: sessions.results.map((s) => ({ ...s, current: s.id === u.sid })) };
}
__name(team, "team");
async function teamAdd(env, u, b) {
  ownerOnly(u);
  const login2 = loginF(b.login), perms = String(b.perms || "");
  if (!PERMS.test(perms)) bad();
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE cabinet_id = ?1").bind(u.cabinet_id).first();
  if (n.n >= 25) bad("25 comptes au maximum par cabinet.");
  if (await env.DB.prepare("SELECT 1 FROM users WHERE login = ?1").bind(login2).first()) bad("Cet identifiant est d\xE9j\xE0 utilis\xE9, choisissez-en un autre.");
  await env.DB.prepare("INSERT INTO users (id, cabinet_id, login, name_enc, role, perms, kdf_salt, auth_hash, wrapped, must_change, created_at) VALUES (?1, ?2, ?3, ?4, 'member', ?5, ?6, ?7, ?8, 1, ?9)").bind(crypto.randomUUID(), u.cabinet_id, login2, str(b.name, 2e3), perms, b64f(b.salt), await authHash(env, b64f(b.auth)), wrappedF(b.wrapped), Date.now()).run();
  return { ok: true };
}
__name(teamAdd, "teamAdd");
async function teamUpdate(env, u, b) {
  ownerOnly(u);
  const t = await env.DB.prepare("SELECT * FROM users WHERE id = ?1 AND cabinet_id = ?2").bind(String(b.id || ""), u.cabinet_id).first();
  if (!t) throw new HttpError(404, "Membre introuvable");
  if (t.role === "owner") bad("Le compte du titulaire ne peut pas \xEAtre modifi\xE9 ici.");
  const q = [];
  if (b.perms !== void 0) {
    if (!PERMS.test(String(b.perms))) bad();
    q.push(env.DB.prepare("UPDATE users SET perms = ?1 WHERE id = ?2").bind(String(b.perms), t.id));
  }
  if (b.name !== void 0) q.push(env.DB.prepare("UPDATE users SET name_enc = ?1 WHERE id = ?2").bind(str(b.name, 2e3), t.id));
  if (b.active !== void 0) {
    q.push(env.DB.prepare("UPDATE users SET active = ?1 WHERE id = ?2").bind(b.active ? 1 : 0, t.id));
    if (!b.active) q.push(env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE user_id = ?1").bind(t.id));
  }
  if (b.reset) {
    q.push(env.DB.prepare("UPDATE users SET kdf_salt = ?1, auth_hash = ?2, wrapped = ?3, must_change = 1, fails = 0, locked_until = 0 WHERE id = ?4").bind(b64f(b.reset.salt), await authHash(env, b64f(b.reset.auth)), wrappedF(b.reset.wrapped), t.id));
    q.push(env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE user_id = ?1").bind(t.id));
  }
  if (q.length) await env.DB.batch(q);
  return { ok: true };
}
__name(teamUpdate, "teamUpdate");
async function revokeSession(env, u, b) {
  const s = await env.DB.prepare("SELECT * FROM sessions WHERE id = ?1 AND cabinet_id = ?2").bind(String(b.id || ""), u.cabinet_id).first();
  if (!s || u.role !== "owner" && s.user_id !== u.id) throw new HttpError(404, "Appareil introuvable");
  await env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE id = ?1").bind(s.id).run();
  return { ok: true };
}
__name(revokeSession, "revokeSession");
async function activity(env, u, b) {
  ownerOnly(u);
  const before = Number(b.before) || Date.now() + 1;
  const r = await env.DB.prepare("SELECT col, rid, user_id AS user, action, at FROM audit WHERE cabinet_id = ?1 AND at < ?2 ORDER BY at DESC, seq DESC LIMIT 100").bind(u.cabinet_id, before).all();
  return { items: r.results };
}
__name(activity, "activity");
async function sync(env, u, b) {
  const since = Math.max(0, Number(b.since) || 0);
  const changes = Array.isArray(b.changes) ? b.changes.slice(0, 100) : [];
  const rejected = [], denied = [];
  const ok = [];
  for (const c of changes) {
    if (!c || typeof c.col !== "string" || typeof c.id !== "string" || !c.id || c.id.length > 100) bad();
    if (!can(u, c.col, true)) {
      denied.push({ col: c.col, id: c.id });
      continue;
    }
    const del = !!c.del, data = del ? null : c.data;
    if (!del && (typeof data !== "string" || data.length > MAX_REC)) bad("Fiche trop volumineuse");
    const sc = SCOPED.includes(c.col);
    ok.push({ col: c.col, id: c.id, del, data, pr: sc ? own(u) ? u.id : PRF(c.pr) : null, t: Math.min(Number(c.t) || Date.now(), Date.now() + 864e5) });
  }
  if (ok.length) {
    const exist = /* @__PURE__ */ new Map(), owners = /* @__PURE__ */ new Map();
    for (let i = 0; i < ok.length; i += 30) {
      const part = ok.slice(i, i + 30);
      const r = await env.DB.prepare("SELECT col, id, t, pr FROM records WHERE cabinet_id = ? AND (" + part.map(() => "(col = ? AND id = ?)").join(" OR ") + ")").bind(u.cabinet_id, ...part.flatMap((c) => [c.col, c.id])).all();
      r.results.forEach((x) => { exist.set(x.col + "" + x.id, x.t); if (x.pr) owners.set(x.col + "" + x.id, x.pr); });
    }
    const q = [], now = Date.now(), cab = u.cabinet_id;
    for (const c of ok) {
      const prev = exist.get(c.col + "" + c.id);
      const po = owners.get(c.col + "" + c.id);
      if (own(u) && SCOPED.includes(c.col) && po && po !== u.id) { denied.push({ col: c.col, id: c.id }); continue; }
      if (prev !== void 0 && prev > c.t) continue;
      const action = c.del ? "delete" : prev === void 0 ? "create" : "update";
      q.push(env.DB.prepare("UPDATE cabinets SET seq = seq + 1 WHERE id = ?1").bind(cab));
      q.push(env.DB.prepare(
        "INSERT INTO records (cabinet_id, col, id, seq, data, deleted, t, by_user, pr) VALUES (?1, ?2, ?3, (SELECT seq FROM cabinets WHERE id = ?1), ?4, ?5, ?6, ?7, ?8) ON CONFLICT (cabinet_id, col, id) DO UPDATE SET seq = excluded.seq, data = excluded.data, deleted = excluded.deleted, t = excluded.t, by_user = excluded.by_user, pr = COALESCE(excluded.pr, records.pr) WHERE excluded.t >= records.t"
      ).bind(cab, c.col, c.id, c.data, c.del ? 1 : 0, c.t, u.id, c.pr));
      q.push(env.DB.prepare(
        "INSERT INTO audit (cabinet_id, seq, col, rid, user_id, action, at) SELECT ?1, seq, col, id, ?4, ?5, ?6 FROM records WHERE cabinet_id = ?1 AND col = ?2 AND id = ?3 AND seq = (SELECT seq FROM cabinets WHERE id = ?1)"
      ).bind(cab, c.col, c.id, u.id, action, now));
    }
    if (q.length) await env.DB.batch(q);
    for (let i = 0; i < ok.length; i += 30) {
      const part = ok.slice(i, i + 30);
      const r = await env.DB.prepare("SELECT col, id, seq, data, deleted, t, by_user, pr FROM records WHERE cabinet_id = ? AND (" + part.map(() => "(col = ? AND id = ?)").join(" OR ") + ")").bind(cab, ...part.flatMap((c) => [c.col, c.id])).all();
      const sent = new Map(part.map((c) => [c.col + "" + c.id, c.t]));
      r.results.forEach((x) => {
        if (x.t > sent.get(x.col + "" + x.id)) rejected.push(row(x));
      });
    }
  }
  const readable = Object.keys(COLS).filter((c) => can(u, c, false));
  const [cabRow, recs] = await env.DB.batch([
    env.DB.prepare("SELECT seq FROM cabinets WHERE id = ?1").bind(u.cabinet_id),
    env.DB.prepare("SELECT col, id, seq, data, deleted, t, by_user, pr FROM records WHERE cabinet_id = ?1 AND seq > ?2 AND col IN (" + readable.map((c) => "'" + c + "'").join(",") + ")" + (own(u) ? " AND (col NOT IN ('rdv','paiements','devis') OR pr = ?3)" : "") + " ORDER BY seq LIMIT " + (PAGE + 1)).bind(u.cabinet_id, since, ...own(u) ? [u.id] : [])
  ]);
  const top = cabRow.results[0].seq;
  let list = recs.results.filter((x) => x.seq <= top);
  const more = list.length > PAGE;
  if (more) list = list.slice(0, PAGE);
  return { seq: more ? list[list.length - 1].seq : Math.max(top, since), more, changes: list.map(row), rejected, denied, me: me(u), now: Date.now() };
}
__name(sync, "sync");
var row = /* @__PURE__ */ __name((x) => ({ col: x.col, id: x.id, seq: x.seq, data: x.deleted ? null : x.data, del: !!x.deleted, t: x.t, by: x.by_user, pr: x.pr || null }), "row");
var ROUTES = {
  "/api/register": /* @__PURE__ */ __name((env, b) => register(env, b), "/api/register"),
  "/api/prelogin": /* @__PURE__ */ __name((env, b) => prelogin(env, b), "/api/prelogin"),
  "/api/login": /* @__PURE__ */ __name((env, b) => login(env, b), "/api/login"),
  "/api/recover/start": /* @__PURE__ */ __name((env, b) => recover(env, b, "start"), "/api/recover/start"),
  "/api/recover/key": /* @__PURE__ */ __name((env, b) => recover(env, b, "key"), "/api/recover/key"),
  "/api/recover/finish": /* @__PURE__ */ __name((env, b) => recover(env, b, "finish"), "/api/recover/finish"),
  "/api/lead": /* @__PURE__ */ __name((env, b) => lead(env, b), "/api/lead"),
  "/api/feedback": /* @__PURE__ */ __name((env, b) => feedback(env, b), "/api/feedback"),
  "/api/usage": /* @__PURE__ */ __name((env, b) => usage(env, b), "/api/usage")
};
/* Contact facultatif laissé par un dentiste à l'inscription (WhatsApp) : une ligne par appareil, sans aucune donnée patient. */
var CLEAN = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
async function lead(env, b) {
  const dev = String(b.device || ""), wa = String(b.wa || "").replace(/[^\d+]/g, "").slice(0, 20);
  if (!/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev) || wa.replace(/\D/g, "").length < 9) bad();
  await env.DB.prepare("INSERT INTO leads (device, created_at, wa, praticien, cabinet, ville, src) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(device) DO UPDATE SET wa = excluded.wa, praticien = excluded.praticien, cabinet = excluded.cabinet, ville = excluded.ville")
    .bind(dev, Date.now(), wa, CLEAN(b.praticien, 80), CLEAN(b.cabinet, 80), CLEAN(b.ville, 60), CLEAN(b.src, 20)).run();
  return { ok: true };
}
__name(lead, "lead");
/* Pourquoi un essai ne devient pas un abonnement : une réponse en 1 touche à la fin de l'essai (aucune donnée patient). */
var FB_REASONS = ["prix", "paiement", "temps", "complique", "fonction", "papier", "autre"];
async function feedback(env, b) {
  const dev = String(b.device || ""), reason = String(b.reason || "");
  if (!/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev) || !FB_REASONS.includes(reason)) bad();
  await env.DB.prepare("INSERT INTO feedback (device, created_at, reason, detail, src, days, praticien, ville) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ON CONFLICT(device) DO UPDATE SET created_at = excluded.created_at, reason = excluded.reason, detail = excluded.detail")
    .bind(dev, Date.now(), reason, CLEAN(b.detail, 300), CLEAN(b.src, 20), Math.max(0, Math.min(999, Number(b.days) || 0)), CLEAN(b.praticien, 80), CLEAN(b.ville, 60)).run();
  return { ok: true };
}
__name(feedback, "feedback");
/* Utilisation anonyme pendant l'essai : uniquement des NOMBRES (patients, rendez-vous…), jamais leur contenu. */
async function usage(env, b) {
  const dev = String(b.device || ""), n = b.n || {}, N = (k) => Math.max(0, Math.min(1e6, Math.round(Number(n[k]) || 0)));
  if (!/^DG-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) bad();
  const now = Date.now();
  await env.DB.prepare("INSERT INTO usage (device, first_at, updated_at, src, status, days, opens, patients, rdv, ordos, paiements, devis, certifs, factures) VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13) ON CONFLICT(device) DO UPDATE SET updated_at = excluded.updated_at, status = excluded.status, days = excluded.days, opens = excluded.opens, patients = excluded.patients, rdv = excluded.rdv, ordos = excluded.ordos, paiements = excluded.paiements, devis = excluded.devis, certifs = excluded.certifs, factures = excluded.factures")
    .bind(dev, now, CLEAN(b.src, 20), CLEAN(b.status, 10), Math.max(0, Math.min(999, Number(b.days) || 0)), N("opens"), N("patients"), N("rdv"), N("ordos"), N("paiements"), N("devis"), N("certifs"), N("factures")).run();
  return { ok: true };
}
__name(usage, "usage");
/* Page privée du propriétaire : /suivi?k=<LEADS_KEY> (secret du Worker) — liste des dentistes à rappeler */
var esc2 = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
async function suivi(env, u) {
  const k = u.searchParams.get("k") || "";
  if (!env.LEADS_KEY || k.length < 16 || k !== env.LEADS_KEY) return new Response("Introuvable", { status: 404 });
  const r = await env.DB.prepare("SELECT * FROM leads ORDER BY created_at DESC LIMIT 500").all();
  const fb = await env.DB.prepare("SELECT * FROM feedback ORDER BY created_at DESC LIMIT 500").all().catch(() => ({ results: [] }));
  const us = await env.DB.prepare("SELECT * FROM usage ORDER BY updated_at DESC LIMIT 500").all().catch(() => ({ results: [] }));
  const RL = { prix: "Le prix", paiement: "Le paiement (BaridiMob)", temps: "Pas eu le temps d’essayer", complique: "Trop compliqué", fonction: "Il manque une fonction", papier: "Garde le papier / un autre logiciel", autre: "Autre" };
  const cnt = {}; fb.results.forEach((x) => { cnt[x.reason] = (cnt[x.reason] || 0) + 1; });
  const fbSum = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => "<li><b>" + v + "</b> · " + esc2(RL[k] || k) + "</li>").join("") || "<li>Pas encore de réponse.</li>";
  const fbRows = fb.results.map((x) => "<tr><td>" + new Date(x.created_at).toLocaleDateString("fr-FR", { timeZone: "Africa/Algiers", day: "2-digit", month: "2-digit" }) + "</td><td><b>" + esc2(RL[x.reason] || x.reason) + "</b>" + (x.detail ? "<br>« " + esc2(x.detail) + " »" : "") + "</td><td>" + esc2(x.praticien) + "<br>" + esc2(x.ville) + "</td><td>" + esc2(x.src) + "</td></tr>").join("");
  const usRows = us.results.map((x) => "<tr><td>" + esc2(x.device) + "</td><td>J" + x.days + " · " + esc2(x.status) + "</td><td>" + x.opens + "</td><td>" + x.patients + "</td><td>" + x.rdv + "</td><td>" + x.ordos + "</td><td>" + x.paiements + "</td><td>" + (x.devis + x.certifs + x.factures) + "</td><td>" + esc2(x.src) + "</td></tr>").join("");
  const actifs = us.results.filter((x) => x.patients >= 3 || x.rdv >= 3 || x.ordos >= 2).length;
  const intl = (w) => { let n = w.replace(/\D/g, ""); if (n.startsWith("00")) n = n.slice(2); else if (n.startsWith("0")) n = "213" + n.slice(1); return n; };
  const day = (t) => new Date(t).toLocaleDateString("fr-FR", { timeZone: "Africa/Algiers", day: "2-digit", month: "2-digit" });
  const end = (t) => new Date(t + 7 * 864e5).toLocaleDateString("fr-FR", { timeZone: "Africa/Algiers", day: "2-digit", month: "2-digit" });
  const msg = (x) => encodeURIComponent("Bonjour " + (x.praticien || "Docteur") + ", ici l’équipe DentaGest DZ. Merci d’avoir commencé l’essai ! Je peux vous aider à installer l’application ou répondre à vos questions ?");
  const rows = r.results.map((x) => "<tr><td>" + day(x.created_at) + "</td><td>" + end(x.created_at) + "</td><td><b>" + esc2(x.praticien) + "</b><br>" + esc2(x.cabinet) + "</td><td>" + esc2(x.ville) + "</td><td><a href=\"https://wa.me/" + intl(x.wa) + "?text=" + msg(x) + "\" target=\"_blank\">" + esc2(x.wa) + "</a></td><td>" + esc2(x.src) + "</td></tr>").join("");
  const html = "<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><meta name=robots content=noindex><title>Suivi des essais</title><style>body{font:15px system-ui,sans-serif;margin:16px;color:#111}table{border-collapse:collapse;width:100%}td,th{padding:10px 8px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{font-size:12px;text-transform:uppercase;color:#666}a{color:#128C7E;font-weight:700}</style><h2>Dentistes en essai (" + r.results.length + ")</h2><p>Touchez un numéro : WhatsApp s’ouvre avec un message prêt. Écrivez au jour 1, puis la veille de la fin de l’essai.</p><table><tr><th>Début</th><th>Fin essai</th><th>Praticien</th><th>Ville</th><th>WhatsApp</th><th>Source</th></tr>" + rows + "</table>" + "<h2>Pourquoi ils ne s’abonnent pas (" + fb.results.length + " réponses)</h2><p>Question posée à la fin de l’essai, réponse en 1 touche.</p><ul>" + fbSum + "</ul><table><tr><th>Date</th><th>Raison</th><th>Praticien</th><th>Source</th></tr>" + fbRows + "</table>" + "<h2>Utilisation pendant l’essai (" + us.results.length + " appareils · " + actifs + " vraiment actifs)</h2><p>Nombres seulement (aucune donnée patient), mis à jour une fois par jour. « Vraiment actif » = au moins 3 patients ou 3 rendez-vous ou 2 ordonnances réels (hors démo).</p><table><tr><th>Appareil</th><th>Jour · état</th><th>Ouvertures</th><th>Patients</th><th>RDV</th><th>Ordo.</th><th>Actes</th><th>Devis/certif./fact.</th><th>Source</th></tr>" + usRows + "</table>";
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
__name(suivi, "suivi");
var AUTHED = {
  "/api/sync": sync,
  "/api/me": /* @__PURE__ */ __name(async (env, u) => ({ me: me(u) }), "/api/me"),
  "/api/password": changePassword,
  "/api/recovery": setRecovery,
  "/api/team": team,
  "/api/team/add": teamAdd,
  "/api/team/update": teamUpdate,
  "/api/sessions/revoke": revokeSession,
  "/api/activity": activity,
  "/api/practitioners": async (env, u) => {
    const r = await env.DB.prepare("SELECT id, name_enc AS name, role, perms FROM users WHERE cabinet_id = ?1 AND active = 1 AND (role = 'owner' OR perms LIKE '%d%') ORDER BY role DESC, created_at").bind(u.cabinet_id).all();
    return { items: r.results.map((x) => ({ id: x.id, name: x.name, owner: x.role === "owner" })) };
  },
  "/api/logout": /* @__PURE__ */ __name(async (env, u) => {
    await env.DB.prepare("UPDATE sessions SET revoked = 1 WHERE id = ?1").bind(u.sid).run();
    return { ok: true };
  }, "/api/logout")
};
async function api(req, env, ctx, path3) {
  if (req.method !== "POST") return fail(405, "POST attendu");
  if (!env.DB) return fail(503, "Synchronisation non configur\xE9e");
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 2e7) return fail(413, "Envoi trop volumineux");
  try {
    const b = await req.json().catch(() => bad());
    if (!b || typeof b !== "object") bad();
    if (ROUTES[path3]) return json(await ROUTES[path3](env, b));
    if (AUTHED[path3]) {
      const u = await authed(req, env, ctx);
      return json(await AUTHED[path3](env, u, b));
    }
    if (WA_ROUTES[path3]) {
      const u = await authed(req, env, ctx);
      return json(await WA_ROUTES[path3](env, u, b, req));
    }
    return fail(404, "Inconnu");
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message, e.extra);
    if (e instanceof WaError) return fail(e.status, e.message);
    console.error(e);
    return fail(500, "Erreur serveur, r\xE9essayez.");
  }
}
__name(api, "api");
var worker_default = {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    // Domaine personnalisé : www -> domaine nu (les données de l'app sont rangées par adresse, une seule adresse donc)
    if (u.hostname === "www.dentagestdz.com") return Response.redirect("https://dentagestdz.com" + u.pathname + u.search, 301);
    // Première visite sur dentagestdz.com : d'abord la page /decouvrir. Le cookie dg_app (posé quand l'app est servie)
    // ou un paramètre (?src=lp, ?src=pwa de l'app installée…) ouvre directement l'application.
    if (u.pathname === "/" && !u.search && u.hostname === "dentagestdz.com" && (req.method === "GET" || req.method === "HEAD") && !/(?:^|;\s*)dg_app=1/.test(req.headers.get("Cookie") || ""))
      return new Response(null, { status: 302, headers: { location: "/decouvrir", "cache-control": "no-store" } });
    // Vidéos IA du Studio : relayées au Worker dentagest-paiement (service binding PAY, même origine : la vidéo peut être dessinée dans le canvas)
    if (u.pathname.startsWith("/api/vid/") && env.PAY) {
      const target = new URL(u.pathname.replace("/api/vid/", "/vid/") + u.search, "https://pay.internal");
      return env.PAY.fetch(new Request(target, req));
    }
    // Assistant DentaGest IA : relayé au Worker dentagest-ai-agent (service binding AGENT, même origine)
    if (u.pathname.startsWith("/api/agent/") && env.AGENT) {
      // même origine (workers.dev ou domaine personnalisé) : on retire Origin, l'agent l'accepte alors comme appel interne.
      // Une autre origine reste transmise et donc refusée par l'agent.
      const h = new Headers(req.headers);
      if (h.get("Origin") === u.origin) h.delete("Origin");
      return env.AGENT.fetch(new Request(req, { headers: h }));
    }
    if (u.pathname.startsWith("/api/")) return api(req, env, ctx, u.pathname.replace(/\/+$/, ""));
    if (u.pathname === "/wa/webhook") return webhook(req, env, ctx);
    if (u.pathname === "/suivi") return suivi(env, u);
    if (u.pathname.startsWith("/downloads/")) return Response.redirect(u.origin + "/installer-android", 302);
    const cas = CAS[u.pathname];
    if (cas && (req.method === "GET" || req.method === "HEAD"))
      return new Response(req.method === "HEAD" ? null : cas, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=604800" } });
    const file = FILES[u.pathname];
    if (file && (req.method === "GET" || req.method === "HEAD"))
      return new Response(req.method === "HEAD" ? null : file[0], { headers: { "content-type": file[1] + "; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
    const html = PAGES[u.pathname];
    if (html && (req.method === "GET" || req.method === "HEAD")) {
      const h = { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" };
      if (html === APP) h["set-cookie"] = "dg_app=1; Max-Age=63072000; Path=/; Secure; SameSite=Lax";
      return new Response(req.method === "HEAD" ? null : html, { headers: h });
    }
    return env.ASSETS.fetch(req);
  }
};
export {
  worker_default as default
};

