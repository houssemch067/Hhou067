#!/usr/bin/env python3
"""Deploy DentaGest DZ to the live Cloudflare Worker `dentagest-dz`.

What it uploads (one new Worker version):
  - server.js               main module (API + serves the app page)
  - index.html              sent as the module `app-index.html` (the app itself)
  - installer-android.html  the Android install page
  - decouvrir.html          the sales page at /decouvrir (built by landing/build_landing.py)
Static files in public/ (fonts, icons, vendor/jspdf, demo photos, sw.js, manifest) are registered
through an assets upload session; Cloudflare only asks for files it does not already have.

Bindings kept: ASSETS (static files), DB (D1 `dentagest-prod`), AGENT (service dentagest-ai-agent), and the secrets (keep_bindings).
Authentication: the Cloudflare API calls are authenticated by the session's proxy (no token here).

Usage:
  python3 dentagest-dz/deploy.py --check   # compare the live page with index.html, change nothing
  python3 dentagest-dz/deploy.py           # deploy (ask the owner first: this is the live app)
"""
import base64, hashlib, json, os, subprocess, sys, tempfile

ACC = "e78b872a8a559dab72f13f4ad15100f5"
SCRIPT = "dentagest-dz"
D1_ID = "45d65d60-25b3-48d1-a3bf-a57ead7b1f62"   # dentagest-prod
API = "https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/%s" % (ACC, SCRIPT)
LIVE = "https://dentagest-dz.dentagestdz.workers.dev"
HERE = os.path.dirname(os.path.abspath(__file__))
# public/ files embedded as text modules in server.js (see FILES there) : published name -> module name
WORKER_FILES = {"/sw.js": "sw.txt", "/ai/dentagest-agent-widget.js": "ai-widget.txt", "/ai/dentagest-agent-tools.js": "ai-tools.txt",
                "/ai/dentagest-studio-engine.js": "ai-engine.txt", "/ai/dentagest-agent-widget.css": "ai-css.txt",
                "/manifest.webmanifest": "manifest.txt"}
# example photos of the « Vidéos de cas », embedded as binary modules (imports listed in server.js, CAS block)
BIN_FILES = {"/demo/cas/" + f: "cas-" + f[:-4] + ".bin" for f in sorted(os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "demo", "cas"))) if f.endswith(".jpg")}
# example photos of the AI Studio v2 (same reason: static upload blocked from the cloud session)
BIN_FILES.update({"/demo/v2/" + f: "v2-" + f[:-4] + ".bin" for f in sorted(os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "demo", "v2"))) if f.endswith(".jpg")})
PUBLIC = os.path.join(HERE, "public")


def curl(args):
    out = subprocess.run(["curl", "-s"] + args, capture_output=True, text=True)
    return json.loads(out.stdout)


def live_page():
    return subprocess.run(["curl", "-s", LIVE + "/?nocache=%d" % os.getpid()], capture_output=True).stdout


def protected():
    """anti-copy (2 Dec 2026): the live app is the minified/obfuscated build of index.html (tools/protect.js)"""
    if not os.path.isdir(os.path.join(HERE, "tools", "node_modules", "terser")):
        subprocess.run(["npm", "install", "--no-audit", "--no-fund"], cwd=os.path.join(HERE, "tools"), check=True, capture_output=True)
    subprocess.run(["node", os.path.join(HERE, "tools", "protect.js")], check=True)
    return os.path.join(HERE, "build", "index.html")


def check():
    local = open(protected(), "rb").read()
    same = live_page() == local
    print("live page == index.html (protected build)" if same else "live page differs from index.html (protected build)")
    return same


def deploy():
    # 1) asset manifest: hash = sha256(base64(content) + extension)[:32], as Cloudflare expects
    files = {}
    for d, _, fs in os.walk(PUBLIC):
        for f in fs:
            p = os.path.join(d, f)
            rel = "/" + os.path.relpath(p, PUBLIC).replace(os.sep, "/")
            if rel in WORKER_FILES or rel in BIN_FILES:  # servis par server.js (modules texte), pas par les assets
                continue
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
    meta = {"main_module": "server.js", "compatibility_date": "2025-06-01",
            "bindings": [{"type": "assets", "name": "ASSETS"}, {"type": "d1", "name": "DB", "id": D1_ID},
                         # DentaGest IA : /api/agent/* relayé au Worker dentagest-ai-agent (même origine)
                         {"type": "service", "name": "AGENT", "service": "dentagest-ai-agent", "environment": "production"},
                         {"type": "service", "name": "PAY", "service": "dentagest-paiement", "environment": "production"}],
            "keep_bindings": ["secret_text"],
            "assets": {"jwt": jwt, "config": {"html_handling": "auto-trailing-slash", "not_found_handling": "none",
                       "run_worker_first": ["/", "/index.html", "/installer-android", "/installer-android.html", "/decouvrir", "/decouvrir.html", "/suivi", "/api/*", "/sw.js", "/ai/*", "/manifest.webmanifest", "/demo/cas/*", "/demo/v2/*"]}}}
    fd, metaf = tempfile.mkstemp(suffix=".json"); os.write(fd, json.dumps(meta).encode()); os.close(fd)
    r = curl(["-X", "PUT", API,
              "-F", "metadata=<%s;type=application/json" % metaf,
              "-F", "server.js=@%s;type=application/javascript+module" % os.path.join(HERE, "server.js"),
              "-F", "app-index.html=@%s;filename=app-index.html;type=text/plain" % protected(),
              "-F", "installer-android.html=@%s;filename=installer-android.html;type=text/plain" % os.path.join(HERE, "installer-android.html"),
              "-F", "decouvrir.html=@%s;filename=decouvrir.html;type=text/plain" % os.path.join(HERE, "decouvrir.html")]
             + sum([["-F", "%s=@%s;filename=%s;type=text/plain" % (m, os.path.join(PUBLIC, *k.strip("/").split("/")), m)] for k, m in WORKER_FILES.items()], [])
             + sum([["-F", "%s=@%s;filename=%s;type=application/octet-stream" % (m, os.path.join(PUBLIC, *k.strip("/").split("/")), m)] for k, m in BIN_FILES.items()], []))
    os.remove(metaf)
    print("deploy:", r.get("success"), r.get("errors"))
    if not r.get("success"):
        sys.exit(1)

    # 3) verify
    import time; time.sleep(8)
    check()
    for p in ["demo/cas/bf-0.jpg", "demo/sourire-1.jpg", "fonts/fonts.css", "icons/icon-192.png", "installer-android"]:
        code = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", LIVE + "/" + p], capture_output=True, text=True).stdout
        print(p, code)
    s = curl([API + "/settings"])
    print("bindings:", [b["name"] + ":" + b["type"] for b in s["result"]["bindings"]])


def set_secret(name, path):
    # upload a Worker secret read from a file outside the repo (never printed)
    val = open(path).read().strip()
    fd, f = tempfile.mkstemp(suffix=".json"); os.write(fd, json.dumps({"name": name, "text": val, "type": "secret_text"}).encode()); os.close(fd)
    r = curl(["-X", "PUT", API + "/secrets", "-H", "Content-Type: application/json", "--data", "@" + f]); os.remove(f)
    print("secret", name, r.get("success"), r.get("errors"))


if __name__ == "__main__":
    if "--set-secret" in sys.argv:
        i = sys.argv.index("--set-secret"); set_secret(sys.argv[i + 1], sys.argv[i + 2])
    elif "--check" in sys.argv:
        check()
    else:
        deploy()
