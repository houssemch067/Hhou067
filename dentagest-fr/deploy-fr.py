#!/usr/bin/env python3
"""Deploy DentaGest France to the Cloudflare Worker `dentagest-fr` (run build.py first).

What it uploads (one new Worker version):
  - server-fr.js            main module (Lemon Squeezy licence activation + serves the app page)
  - index.html              sent as the module `app-index.html` (the app itself)
  - installer-android.html  the Android install page
Static files in public/ (fonts, icons, vendor/jspdf, demo photos, sw.js, manifest) are registered
through an assets upload session; Cloudflare only asks for files it does not already have.

Bindings: ASSETS (static files), STORE_ID (Lemon Squeezy store, plain text), LIC_PRIV secret (signing key, kept with keep_bindings;
set once with --set-key FILE, never stored in the repo). No database: patient data never leaves the dentist's device.
Authentication: the Cloudflare API calls are authenticated by the session's proxy (no token here).

Usage:
  python3 dentagest-fr/deploy-fr.py --check   # compare the live page with index.html, change nothing
  python3 dentagest-fr/deploy-fr.py        # deploy (ask the owner first: this is the live app)
"""
import base64, hashlib, json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
SCRIPT = "dentagest-fr"
API = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/%s" % (ACC, SCRIPT)
LIVE = "https://dentagest-fr.dentagestdz.workers.dev"
HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "public")


def curl(args):
    out = subprocess.run(["curl", "-s"] + args, capture_output=True, text=True)
    return json.loads(out.stdout)


def live_page():
    return subprocess.run(["curl", "-s", LIVE + "/?nocache=%d" % os.getpid()], capture_output=True).stdout


def check():
    local = open(os.path.join(HERE, "index.html"), "rb").read()
    same = live_page() == local
    print("live page == index.html" if same else "live page differs from index.html")
    return same


def deploy():
    # the French app is generated from DentaGest DZ: always rebuild first
    subprocess.run([sys.executable, os.path.join(HERE, "build.py")], check=True)
    # 1) asset manifest: hash = sha256(base64(content) + extension)[:32], as Cloudflare expects
    files = {}
    for d, _, fs in os.walk(PUBLIC):
        for f in fs:
            p = os.path.join(d, f)
            rel = "/" + os.path.relpath(p, PUBLIC).replace(os.sep, "/")
            data = open(p, "rb").read()
            b64 = base64.b64encode(data).decode()
            h = hashlib.sha256((b64 + os.path.splitext(f)[1].lstrip(".")).encode()).hexdigest()[:32]
            files[rel] = {"hash": h, "size": len(data), "b64": b64}
    manifest = {k: {"hash": v["hash"], "size": v["size"]} for k, v in files.items()}
    r = curl(["-X", "POST", API + "/assets-upload-session", "-H", "Content-Type: application/json",
              "--data", json.dumps({"manifest": manifest})])
    if not r.get("success"):
        sys.exit("asset session failed: %s" % r.get("errors"))
    jwt = r["result"]["jwt"]
    buckets = r["result"].get("buckets") or []
    if buckets:
        # New or changed static files: upload them with the session token.
        by_hash = {v["hash"]: v for v in files.values()}
        for b in buckets:
            args = ["-X", "POST", "https://api.cloudflare.com/client/v4/accounts/%s/workers/assets/upload?base64=true" % ACC,
                    "-H", "Authorization: Bearer " + jwt]
            tmp = []
            for h in b:
                fd, fn = tempfile.mkstemp()
                os.write(fd, by_hash[h]["b64"].encode()); os.close(fd); tmp.append(fn)
                args += ["-F", "%s=@%s;type=application/null" % (h, fn)]
            r2 = curl(args)
            for fn in tmp:
                os.remove(fn)
            if not r2.get("success"):
                sys.exit("asset upload failed: %s (if this keeps failing, see docs/HANDOFF.md, Deploy)" % r2.get("errors"))
            if (r2.get("result") or {}).get("jwt"):
                jwt = r2["result"]["jwt"]
        print("uploaded static files in %d batch(es)" % len(buckets))
    else:
        print("static files unchanged")

    # 2) new Worker version
    meta = {"main_module": "server-fr.js", "compatibility_date": "2025-06-01",
            "bindings": [{"type": "assets", "name": "ASSETS"}, {"type": "plain_text", "name": "STORE_ID", "text": json.load(open(os.path.join(HERE, "config.json"))).get("store_id", "")}],
            "keep_bindings": ["secret_text"],
            "assets": {"jwt": jwt, "config": {"html_handling": "auto-trailing-slash", "not_found_handling": "none",
                       "run_worker_first": ["/", "/index.html", "/installer-android", "/installer-android.html", "/api/*"]}}}
    fd, metaf = tempfile.mkstemp(suffix=".json"); os.write(fd, json.dumps(meta).encode()); os.close(fd)
    r = curl(["-X", "PUT", API,
              "-F", "metadata=<%s;type=application/json" % metaf,
              "-F", "server-fr.js=@%s;type=application/javascript+module" % os.path.join(HERE, "server-fr.js"),
              "-F", "app-index.html=@%s;filename=app-index.html;type=text/plain" % os.path.join(HERE, "index.html"),
              "-F", "installer-android.html=@%s;filename=installer-android.html;type=text/plain" % os.path.join(HERE, "installer-android.html")])
    os.remove(metaf)
    print("deploy:", r.get("success"), r.get("errors"))
    sd = curl(["-X", "POST", API + "/subdomain", "-H", "Content-Type: application/json", "--data", json.dumps({"enabled": True, "previews_enabled": False})])
    print("workers.dev:", sd.get("success"), sd.get("errors"))
    if not r.get("success"):
        sys.exit(1)

    # 3) verify
    import time; time.sleep(8)
    check()
    for p in ["fonts/fonts.css", "icons/icon-192.png", "installer-android"]:
        code = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", LIVE + "/" + p], capture_output=True, text=True).stdout
        print(p, code)
    s = curl([API + "/settings"])
    print("bindings:", [b["name"] + ":" + b["type"] for b in s["result"]["bindings"]])


def set_key(path):
    # upload the private signing key as the LIC_PRIV secret (read from a file outside the repo, never printed)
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
