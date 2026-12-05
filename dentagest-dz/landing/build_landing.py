#!/usr/bin/env python3
"""Build dentagest-dz/decouvrir.html (the sales page served at /decouvrir) from landing/decouvrir.src.html.
Screenshots are inlined as base64 WebP, so the page needs no new static files.
Screens: node marketing/shot_landing.js (app) + frames of the DentaGest IA ad (ia-*.webp)."""
import base64, os, re
H = os.path.dirname(os.path.abspath(__file__))
WA = "https://wa.me/213779950197?text=" + "Bonjour%2C%20j%E2%80%99ai%20une%20question%20sur%20DentaGest%20DZ."
# Pub DentaGest IA (72 s) and a 6 s muted loop for the hero background, both on Higgsfield CloudFront
VIDEO = "https://d2ol7oe51mr4n9.cloudfront.net/user_3LteGqdssgZU4GDMNEpJfB7GQBZ/81cf1782-b3c8-4993-bc68-528c9483d43c.mp4"
HERO = "https://d2ol7oe51mr4n9.cloudfront.net/user_3LteGqdssgZU4GDMNEpJfB7GQBZ/e9710b7d-3bbe-42a7-b650-38bd5dd10780.mp4"
s = open(os.path.join(H, "decouvrir.src.html"), encoding="utf-8").read()
s = re.sub(r"\{\{IMG:([\w-]+)\}\}", lambda m: "data:image/webp;base64," + base64.b64encode(open(os.path.join(H, m.group(1) + ".webp"), "rb").read()).decode(), s)
s = s.replace("{{WA}}", WA).replace("{{VIDEO}}", VIDEO).replace("{{HERO}}", HERO)
assert "{{" not in s, "unreplaced placeholder"
out = os.path.join(H, "..", "decouvrir.html")
open(out, "w", encoding="utf-8").write(s)
print("built", out, len(s), "bytes")
