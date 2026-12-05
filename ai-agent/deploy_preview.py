#!/usr/bin/env python3
"""Déploie la PRÉVERSION de DentaGest IA (jamais la production) :
  1. Worker dentagest-ai-agent-preview  (ai-agent/worker/index.js, vars de [env.preview])
  2. Worker dentagest-dz-preview        (app DZ avec l'assistant, /api/agent/* -> 1.)
La clé Gemini est lue dans la variable d'environnement GEMINI_API_KEY ou dans le fichier passé
avec --key-file, et enregistrée comme SECRET Cloudflare (jamais écrite dans le dépôt).
Authentification Cloudflare : injectée par le proxy de la session.
Usage :  GEMINI_API_KEY=... python3 ai-agent/deploy_preview.py   |   --key-file /chemin/cle
"""
import json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
BASE = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/" % ACC
AGENT, APP = "dentagest-ai-agent-preview", "dentagest-dz-preview"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
VARS = {"GEMINI_MODEL": "gemini-3.6-flash", "REQUIRE_LICENSE": "0",
        "ALLOWED_ORIGINS": "http://localhost:*,http://127.0.0.1:*,https://%s.dentagestdz.workers.dev" % APP}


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


def upload(name, meta, parts):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(meta, f)
    try:
        r = curl(["-X", "PUT", BASE + name, "-F", "metadata=<%s;type=application/json" % f.name] + sum([["-F", p] for p in parts], []))
    finally:
        os.remove(f.name)
    ok(r, "upload " + name)
    ok(curl(["-X", "POST", BASE + name + "/subdomain", "-H", "Content-Type: application/json",
             "--data", json.dumps({"enabled": True, "previews_enabled": False})]), "workers.dev " + name)


def main():
    key = os.environ.get("GEMINI_API_KEY", "")
    if "--key-file" in sys.argv:
        key = open(sys.argv[sys.argv.index("--key-file") + 1]).read().strip()
    if not key:
        sys.exit("GEMINI_API_KEY manquante")
    upload(AGENT, {"main_module": "index.js", "compatibility_date": "2026-11-01", "keep_bindings": ["secret_text"],
                   "bindings": [{"type": "plain_text", "name": k, "text": v} for k, v in VARS.items()]},
           ["index.js=@%s;type=application/javascript+module" % P("ai-agent", "worker", "index.js")])
    fd, kf = tempfile.mkstemp(suffix=".json")
    with os.fdopen(fd, "w") as f:
        json.dump({"name": "GEMINI_API_KEY", "text": key, "type": "secret_text"}, f)
    try:
        ok(curl(["-X", "PUT", BASE + AGENT + "/secrets", "-H", "Content-Type: application/json", "--data", "@" + kf]), "secret GEMINI_API_KEY")
    finally:
        os.remove(kf)
    txt = lambda n, path: "%s=@%s;filename=%s;type=text/plain" % (n, path, n)
    upload(APP, {"main_module": "app-preview.js", "compatibility_date": "2026-11-01",
                 "bindings": [{"type": "service", "name": "AGENT", "service": AGENT, "environment": "production"},
                              {"type": "service", "name": "DZ", "service": "dentagest-dz", "environment": "production"}]},
           ["app-preview.js=@%s;type=application/javascript+module" % P("ai-agent", "preview", "app-preview.js"),
            txt("app-index.html", P("dentagest-dz", "index.html")),
            txt("sw.txt", P("dentagest-dz", "public", "sw.js")),
            txt("ai-widget.txt", P("dentagest-dz", "public", "ai", "dentagest-agent-widget.js")),
            txt("ai-tools.txt", P("dentagest-dz", "public", "ai", "dentagest-agent-tools.js")),
            txt("ai-engine.txt", P("dentagest-dz", "public", "ai", "dentagest-studio-engine.js")),
            txt("ai-css.txt", P("dentagest-dz", "public", "ai", "dentagest-agent-widget.css"))])
    print("Préversion : https://%s.dentagestdz.workers.dev" % APP)


if __name__ == "__main__":
    main()
