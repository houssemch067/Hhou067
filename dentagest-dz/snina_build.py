#!/usr/bin/env python3
"""Insère (ou remplace) Snina dans dentagest-dz/index.html, entre les marqueurs SNINA:BEGIN / SNINA:END.
Source : dentagest-dz/snina.src.js. Usage : python3 dentagest-dz/snina_build.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, "index.html")
s = open(P, encoding="utf-8").read()
src = open(os.path.join(HERE, "snina.src.js"), encoding="utf-8").read().rstrip() + "\n"
B, E = "/* SNINA:BEGIN */\n", "/* SNINA:END */\n"
block = B + src + E
if B in s:
    i = s.index(B); j = s.index(E, i) + len(E)
    s = s[:i] + block + s[j:]
else:
    anchor = "async function licStart(){"
    if s.count(anchor) != 1: sys.exit("snina: point d'insertion introuvable")
    s = s.replace(anchor, block + anchor)
if "</script" in src: sys.exit("snina: la source ne doit pas contenir </script")
open(P, "w", encoding="utf-8").write(s)
print("Snina inséré :", len(src), "caractères")
