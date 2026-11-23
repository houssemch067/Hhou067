#!/usr/bin/env python3
"""Deploy DentaGest France to the Cloudflare Worker `dentagest-fr`.

What it uploads (one new Worker version), after running build.py:
  - server-fr.js              main module (Lemon Squeezy licence activation + serves the pages)
  - index.html                as `app-index.html`  (the French app)
  - installer-android.html    the Android install page
  - public/sw.js              as `sw-fr.txt`       (offline service worker, served at /sw.js)
  - public/manifest.webmanifest as `manifest-fr.txt` (served at /manifest.webmanifest)
Fonts, icons, demo photos and jsPDF are identical to DentaGest DZ: the Worker fetches them from the DZ Worker
(STATIC_ORIGIN), so no Workers Assets upload is needed (that upload is refused through this environment's proxy).

Bindings: STORE_ID (Lemon Squeezy store id from config.json, plain text), STATIC_ORIGIN (plain text), DZ (service binding
to the dentagest-dz Worker, which serves the shared static files),
LIC_PRIV secret (signing key, kept with keep_bindings; set once with --set-key FILE, never stored in the repo).
No database: patient data never leaves the dentist's device.

Usage:
  python3 dentagest-fr/deploy-fr.py --check          # compare the live page with the built index.html
  python3 dentagest-fr/deploy-fr.py                  # build + deploy (ask the owner first)
  python3 dentagest-fr/deploy-fr.py --set-key FILE   # upload the private signing key (JWK file outside the repo)
"""
import json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
SCRIPT = "dentagest-fr"
API = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/%s" % (ACC, SCRIPT)
LIVE = "https://dentagest-fr.dentagestdz.workers.dev"
STATIC_ORIGIN = "https://dentagest-dz.dentagestdz.workers.dev"
HERE = os.path.dirname(os.path.abspath(__file__))


def curl(args):
    out = subprocess.run(["curl", "-s"] + args, capture_output=True, text=True)
    try:
        return json.loads(out.stdout)
    except ValueError:
        return {"success": False, "errors": [out.stdout[:300]]}


def check():
    local = open(os.path.join(HERE, "index.html"), "rb").read()
    live = subprocess.run(["curl", "-s", LIVE + "/?nocache=%d" % os.getpid()], capture_output=True).stdout
    same = live == local
    print("live page == index.html" if same else "live page differs from index.html")
    return same


def deploy():
    subprocess.run([sys.executable, os.path.join(HERE, "build.py")], check=True)
    store = json.load(open(os.path.join(HERE, "config.json"), encoding="utf-8")).get("store_id", "")
    meta = {"main_module": "server-fr.js", "compatibility_date": "2025-06-01",
            "bindings": [{"type": "plain_text", "name": "STORE_ID", "text": str(store)},
                         {"type": "plain_text", "name": "STATIC_ORIGIN", "text": STATIC_ORIGIN},
                         {"type": "service", "name": "DZ", "service": "dentagest-dz", "environment": "production"}],
            "keep_bindings": ["secret_text"]}
    fd, metaf = tempfile.mkstemp(suffix=".json"); os.write(fd, json.dumps(meta).encode()); os.close(fd)
    P = lambda *a: os.path.join(HERE, *a)
    r = curl(["-X", "PUT", API,
              "-F", "metadata=<%s;type=application/json" % metaf,
              "-F", "server-fr.js=@%s;type=application/javascript+module" % P("server-fr.js"),
              "-F", "app-index.html=@%s;filename=app-index.html;type=text/plain" % P("index.html"),
              "-F", "installer-android.html=@%s;filename=installer-android.html;type=text/plain" % P("installer-android.html"),
              "-F", "sw-fr.txt=@%s;filename=sw-fr.txt;type=text/plain" % P("public", "sw.js"),
              "-F", "manifest-fr.txt=@%s;filename=manifest-fr.txt;type=text/plain" % P("public", "manifest.webmanifest")])
    os.remove(metaf)
    print("deploy:", r.get("success"), r.get("errors"))
    if not r.get("success"):
        sys.exit(1)
    sd = curl(["-X", "POST", API + "/subdomain", "-H", "Content-Type: application/json", "--data", json.dumps({"enabled": True, "previews_enabled": False})])
    print("workers.dev:", sd.get("success"), sd.get("errors"))
    import time; time.sleep(10)
    check()
    for p in ["fonts/fonts.css", "icons/icon-192.png", "sw.js", "manifest.webmanifest", "installer-android", "vendor/jspdf.umd.min.js"]:
        code = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", LIVE + "/" + p], capture_output=True, text=True).stdout
        print(p, code)


def set_key(path):
    val = open(path).read().strip()
    fd, f = tempfile.mkstemp(suffix=".json"); os.write(fd, json.dumps({"name": "LIC_PRIV", "text": val, "type": "secret_text"}).encode()); os.close(fd)
    r = curl(["-X", "PUT", API + "/secrets", "-H", "Content-Type: application/json", "--data", "@" + f]); os.remove(f)
    print("secret LIC_PRIV:", r.get("success"), r.get("errors"))


if __name__ == "__main__":
    if "--set-key" in sys.argv:
        set_key(sys.argv[sys.argv.index("--set-key") + 1])
    elif "--check" in sys.argv:
        check()
    else:
        deploy()
