#!/usr/bin/env python3
"""Déploie le Worker de PRODUCTION `dentagest-ai-agent` (accord du propriétaire requis).
Vars = [vars] de wrangler.toml ; KV LICENCES (quota partagé avec dentagest-paiement) ; secret GEMINI_API_KEY.
Usage :  python3 ai-agent/deploy_production.py --key-file /chemin/cle   (ou GEMINI_API_KEY=... ; sans clé : secret existant gardé)"""
import json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
API = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/dentagest-ai-agent" % ACC
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VARS = {"GEMINI_MODEL": "gemini-3.6-flash", "GEMINI_TTS_MODEL": "gemini-3.8-flash-tts", "GEMINI_TTS_VOICE": "Sulafat",
        "ALLOWED_ORIGINS": "https://dentagest-dz.dentagestdz.workers.dev", "REQUIRE_LICENSE": "1", "AI_MONTHLY_ACTIONS": "500", "TRIAL_AI_ACTIONS": "5"}
KV_ID = "2ebeb173146c492a86a4bd390a57dfc0"


def curl(args):
    out = subprocess.run(["curl", "-s"] + args, capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except ValueError:
        return {"success": False, "raw": out[:300]}


def ok(r, what):
    if not r.get("success"):
        sys.exit("ÉCHEC %s : %s" % (what, json.dumps(r.get("errors") or r)[:400]))
    print("ok :", what)


def main():
    key = os.environ.get("GEMINI_API_KEY", "")
    if "--key-file" in sys.argv:
        key = open(sys.argv[sys.argv.index("--key-file") + 1]).read().strip()
    meta = {"main_module": "index.js", "compatibility_date": "2026-11-01", "keep_bindings": ["secret_text"],
            "bindings": [{"type": "plain_text", "name": k, "text": v} for k, v in VARS.items()]
            + [{"type": "kv_namespace", "name": "LICENCES", "namespace_id": KV_ID}]}
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(meta, f)
    try:
        ok(curl(["-X", "PUT", API, "-F", "metadata=<%s;type=application/json" % f.name,
                 "-F", "index.js=@%s;type=application/javascript+module" % os.path.join(ROOT, "ai-agent", "worker", "index.js")]), "upload dentagest-ai-agent")
    finally:
        os.remove(f.name)
    if key:
        fd, kf = tempfile.mkstemp(suffix=".json")
        with os.fdopen(fd, "w") as f:
            json.dump({"name": "GEMINI_API_KEY", "text": key, "type": "secret_text"}, f)
        try:
            ok(curl(["-X", "PUT", API + "/secrets", "-H", "Content-Type: application/json", "--data", "@" + kf]), "secret GEMINI_API_KEY")
        finally:
            os.remove(kf)
    # pas de workers.dev public : l'agent n'est joignable que par l'app (service binding AGENT)
    ok(curl(["-X", "POST", API + "/subdomain", "-H", "Content-Type: application/json", "--data", json.dumps({"enabled": False})]), "workers.dev désactivé")


if __name__ == "__main__":
    main()
