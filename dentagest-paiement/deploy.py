#!/usr/bin/env python3
"""Déploie dentagest-paiement/worker.js sur le Worker de PRODUCTION `dentagest-paiement`.
Garde toutes les liaisons existantes (KV LICENCES, AI, variables, secrets) avec keep_bindings.
À lancer UNIQUEMENT avec l'accord du propriétaire.   --check : compare la version en ligne, ne change rien.
Retour arrière : copier worker.live-2026-12-02.js (avant Gemini Omni) sur worker.js puis relancer."""
import json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
API = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/dentagest-paiement" % ACC
HERE = os.path.dirname(os.path.abspath(__file__))


def curl(args):
    out = subprocess.run(["curl", "-s"] + args, capture_output=True, text=True).stdout
    return json.loads(out)


def main():
    src = os.path.join(HERE, "worker.js")
    if "--check" in sys.argv:
        live = subprocess.run(["curl", "-s", API + "/content/v2"], capture_output=True).stdout
        print("en ligne == worker.js" if open(src, "rb").read().strip() in live else "en ligne différent de worker.js")
        return
    # GEM : liaison privée vers dentagest-ai-agent (qui garde la clé Gemini) pour les vidéos/images IA (2 déc. 2026)
    meta = {"main_module": "worker.js", "compatibility_date": "2025-06-01",
            "bindings": [{"type": "service", "name": "GEM", "service": "dentagest-ai-agent"}],
            "keep_bindings": ["ai", "plain_text", "secret_text", "kv_namespace"]}
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(meta, f)
    try:
        r = curl(["-X", "PUT", API, "-F", "metadata=<%s;type=application/json" % f.name,
                  "-F", "worker.js=@%s;type=application/javascript+module" % src])
    finally:
        os.remove(f.name)
    print("ok" if r.get("success") else "ÉCHEC : %s" % json.dumps(r.get("errors"))[:400])


if __name__ == "__main__":
    main()
