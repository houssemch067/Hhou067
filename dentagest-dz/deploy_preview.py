#!/usr/bin/env python3
"""PRÉVERSION de l'AI Studio v2 (jamais la production) :
  1. Worker dentagest-paiement-preview : dentagest-paiement/worker.js (KV LICENCES partagé = mêmes crédits ;
     liaison GEM -> dentagest-ai-agent, qui garde la clé Gemini) ;
  2. Worker dentagest-dz-preview : index.html protégée + /demo/v2 embarqués, /api/vid/* -> 1.
Usage : python3 dentagest-dz/deploy_preview.py      (affiche l'adresse à tester)"""
import json, os, subprocess, sys, tempfile, glob
ACC = "e78b872a8a559dab72f13f4ad15100f5"
BASE = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/" % ACC
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PAY, APP = "dentagest-paiement-preview", "dentagest-dz-preview"
KV = "2ebeb173146c492a86a4bd390a57dfc0"
PUB_JWK = '{"kty":"EC","crv":"P-256","x":"Pl0qnwdo2PmZfBRamaqjwgAqTcRP4Kjkg2vnYYVtx0w","y":"hWfg0GanEeVLa7y87Uy7Kakxggamx6YtGioXk8eIXSE"}'
def curl(a):
    o = subprocess.run(["curl", "-s"] + a, capture_output=True, text=True).stdout
    try: return json.loads(o)
    except ValueError: return {"success": False, "raw": o[:300]}
def ok(r, what):
    if not r.get("success"): sys.exit("ÉCHEC %s : %s" % (what, json.dumps(r.get("errors") or r)[:500]))
    print("ok :", what)
def upload(name, meta, parts):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f: json.dump(meta, f)
    try: r = curl(["-X", "PUT", BASE + name, "-F", "metadata=<%s;type=application/json" % f.name] + sum([["-F", p] for p in parts], []))
    finally: os.remove(f.name)
    ok(r, "upload " + name)
    ok(curl(["-X", "POST", BASE + name + "/subdomain", "-H", "Content-Type: application/json", "--data", json.dumps({"enabled": True, "previews_enabled": False})]), "workers.dev " + name)
def main():
    sys.path.insert(0, HERE); import deploy as D
    idx = D.protected()
    upload(PAY, {"main_module": "worker.js", "compatibility_date": "2025-06-01", "bindings": [
        {"type": "kv_namespace", "name": "LICENCES", "namespace_id": KV}, {"type": "service", "name": "GEM", "service": "dentagest-ai-agent"}, {"type": "ai", "name": "AI"},
        {"type": "plain_text", "name": "AI_PROVIDER", "text": "external"}, {"type": "plain_text", "name": "AI_QUOTA", "text": "30"},
        {"type": "plain_text", "name": "LICENCE_PUBLIC_JWK", "text": PUB_JWK}, {"type": "plain_text", "name": "APP_ORIGINS", "text": "https://%s.dentagestdz.workers.dev" % APP}]},
        ["worker.js=@%s;type=application/javascript+module" % os.path.join(ROOT, "dentagest-paiement", "worker.js")])
    ex = sorted(glob.glob(os.path.join(HERE, "public", "demo", "v2", "*.jpg")))
    man = os.path.join(tempfile.gettempdir(), "ex-manifest.js")
    with open(man, "w") as f:
        f.write("".join('import i%d from "./ex%d.bin";\n' % (i, i) for i in range(len(ex))))
        f.write("export default {" + ",".join('"/demo/v2/%s": i%d' % (os.path.basename(p), i) for i, p in enumerate(ex)) + "};\n")
    txt = lambda n, path: "%s=@%s;filename=%s;type=text/plain" % (n, path, n)
    upload(APP, {"main_module": "app-preview.js", "compatibility_date": "2026-11-01", "bindings": [
        {"type": "service", "name": "PAY", "service": PAY}, {"type": "service", "name": "AGENT", "service": "dentagest-ai-agent"}, {"type": "service", "name": "DZ", "service": "dentagest-dz"}]},
        ["app-preview.js=@%s;type=application/javascript+module" % os.path.join(HERE, "preview", "app-preview.js"),
         "ex-manifest.js=@%s;type=application/javascript+module" % man, txt("app-index.html", idx), txt("sw.txt", os.path.join(HERE, "public", "sw.js"))]
        + ["ex%d.bin=@%s;filename=ex%d.bin;type=application/octet-stream" % (i, p, i) for i, p in enumerate(ex)])
    print("Préversion : https://%s.dentagestdz.workers.dev" % APP)
if __name__ == "__main__": main()
