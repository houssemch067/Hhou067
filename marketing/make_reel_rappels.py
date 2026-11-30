#!/usr/bin/env python3
"""Reel « Le patient qui oublie » (rappels WhatsApp) — montage complet.
python3 make_reel_rappels.py <clips_dir: A1.mp4 A2.mp4 B.mp4 C.mp4> <shots_dir: agenda.png rappels.png meta.json> <out_dir> [A1|A2]
Clips : présentatrice Google Flow (propriétaire). Écrans : vraie app (capture Playwright, données d'exemple).
Sortie : reel-rappels-<hook>.mp4 (1080×1920, 30 i/s, −14 LUFS).
Mots et timings : texte vérifié (transcription Gemini), temps relevés sur l'énergie de la voix de chaque clip."""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CLIPS, SHOTS, OUT = sys.argv[1:4]
HOOK = sys.argv[4] if len(sys.argv) > 4 else "A1"
FPS = 30
os.makedirs(OUT, exist_ok=True)

def run(a):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y"] + a, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-1500:])

# mots (temps dans le clip source)
W = {
 "A1": [("Troisième",2.20,2.55),("patient",2.55,2.85),("qui",2.85,2.98),("ne",2.98,3.06),("vient",3.06,3.22),("pas",3.22,3.36),("aujourd’hui…",3.36,3.82),("sans",4.00,4.25),("prévenir.",4.25,4.90)],
 "A2": [("Il",2.60,2.72),("me",2.72,2.82),("dit :",2.82,3.05),("« Ah",3.10,3.25),("docteur,",3.25,3.60),("c’était",3.62,3.88),("aujourd’hui ? »",3.88,4.35)],
 "B":  [("« Ah",2.45,2.60),("oui,",2.60,2.85),("demain",2.90,3.20),("10 h…",3.20,3.60),("merci. »",3.85,4.03)],
 "C":  [("Depuis",2.95,3.25),("que",3.25,3.38),("DentaGest",3.38,3.85),("les",3.85,3.98),("rappelle",3.98,4.25),("sur",4.25,4.35),("WhatsApp…",4.35,4.70),("plus",4.95,5.15),("personne",5.15,5.45),("n’oublie. 🙌",5.45,5.90)],
}
GROUPS = {"A1": [2, 5, 2], "A2": [3, 4], "B": [4, 1], "C": [3, 4, 3]}
SRC = {"A1": (1.55, 5.03), "A2": (1.35, 5.03), "B": (0.95, 4.03), "C": (1.35, 6.03)}

segs, t = [], 0.0
def add(kind, dur, clip=None):
    global t
    segs.append({"kind": kind, "a": round(t, 3), "b": round(t + dur, 3), "clip": clip}); t += dur
s0, s1 = SRC[HOOK]; add("clip", s1 - s0, HOOK)
add("phone", 2.8)
add("clip", SRC["B"][1] - SRC["B"][0], "B")
add("clip", SRC["C"][1] - SRC["C"][0], "C")
add("end", 2.6)
TOTAL = round(t, 3)
seg_of = {s["clip"]: s for s in segs if s["clip"]}
o = lambda c, x: seg_of[c]["a"] + (x - SRC[c][0])  # temps source -> temps du Reel

chunks = []
for c in (HOOK, "B", "C"):
    words, i = W[c], 0
    groups = GROUPS[c]
    for gi, n in enumerate(groups):
        g = words[i:i + n]; i += n
        a = seg_of[c]["a"] if gi == 0 else o(c, g[0][1]) - 0.05
        chunks.append({"a": a, "words": [{"w": w, "s": o(c, s), "e": o(c, e)} for w, s, e in g]})
# fin de chaque sous-titre : début du suivant, ou fin du segment
for k, ch in enumerate(chunks):
    seg = next(s for s in segs if s["a"] <= ch["a"] + 1e-6 < s["b"])
    nxt = chunks[k + 1]["a"] if k + 1 < len(chunks) else 1e9
    ch["b"] = min(nxt, seg["b"])
ph = next(s for s in segs if s["kind"] == "phone")
key = lambda w, a, b, on=False: {"w": w, "s": a if on else -9, "e": b if on else -9}
chunks.append({"a": ph["a"], "b": ph["a"] + 1.35, "words": [key("La", 0, 0), key("veille,", 0, 0), key("1", ph["a"], ph["a"] + 1.35, True), key("touche :", ph["a"], ph["a"] + 1.35, True), key("« Rappels »", 0, 0)]})
chunks.append({"a": ph["a"] + 1.35, "b": ph["b"], "words": [key("Le", 0, 0), key("message", 0, 0), key("est", 0, 0), key("déjà", ph["a"], ph["b"], True), key("écrit", ph["a"], ph["b"], True), key("✅", 0, 0)]})
chunks.sort(key=lambda c: c["a"])

meta = json.load(open(os.path.join(SHOTS, "meta.json")))
VW, VH = 390, 844
btn = lambda b: {"x": (b["x"] + b["width"] / 2) / VW, "y": (b["y"] + b["height"] / 2) / VH, "w": b["width"] / VW, "h": b["height"] / VH}
bg = os.path.join(OUT, "bg.jpg")
run(["-ss", "3.0", "-i", os.path.join(CLIPS, "C.mp4"), "-frames:v", "1", "-vf", "scale=540:-1", bg])
B, C = seg_of["B"], seg_of["C"]
hook_chip = {"A1": "😤 <b>3<sup>e</sup></b> absent aujourd’hui", "A2": "📞 Le patient au téléphone…"}[HOOK]
plan = {
 "fps": FPS, "total": TOTAL, "segs": segs, "chunks": chunks,
 "bgImg": bg, "agendaImg": os.path.join(SHOTS, "agenda.png"), "rappelsImg": os.path.join(SHOTS, "rappels.png"),
 "btnRappels": btn(meta["rappelsBtn"]), "btnWa": btn(meta["waBtn"]), "msg": meta["msg"],
 "phone": {"tap1": ph["a"] + 0.95, "swap": ph["a"] + 1.35, "tap2": ph["a"] + 1.9, "bubble": ph["a"] + 2.1},
 "notif": {"a": o("B", 1.25), "b": o("B", 3.9), "text": meta["msg"][:96] + "…"},
 "counter": {"a": o("C", 4.95), "b": C["b"]},
 "chips": [{"a": 0, "b": segs[0]["b"], "html": hook_chip}, {"a": C["a"], "b": C["a"] + 1.5, "html": "☀️ Le lendemain matin"}],
}
pj = os.path.join(OUT, "plan.json"); json.dump(plan, open(pj, "w"), ensure_ascii=False, indent=1)
frames = os.path.join(OUT, "frames")
subprocess.run(["rm", "-rf", frames]); subprocess.run(["node", os.path.join(HERE, "reel_rappels_gfx.cjs"), pj, frames], check=True)

# vidéo de base : clips (zoom d'attaque + lente poussée), noir sous le téléphone et la carte de fin
parts = []
for i, s in enumerate(segs):
    d = s["b"] - s["a"]; p = os.path.join(OUT, "seg%d.mp4" % i); n = int(round(s["b"] * FPS)) - int(round(s["a"] * FPS))
    if s["kind"] == "clip":
        a0, _ = SRC[s["clip"]]
        z = "if(lt(on,8),1.14-0.14*on/8,1+0.035*(on-8)/%d)" % max(1, n - 8)
        run(["-ss", "%.3f" % a0, "-t", "%.3f" % d, "-i", os.path.join(CLIPS, s["clip"] + ".mp4"), "-an",
             "-vf", "fps=%d,scale=1080:1920:flags=lanczos,zoompan=z='%s':x='iw/2-iw/zoom/2':y='ih*0.42-ih/zoom*0.42':d=1:s=1080x1920:fps=%d,unsharp=5:5:0.6,format=yuv420p" % (FPS, z, FPS),
             "-frames:v", str(n), "-c:v", "libx264", "-crf", "16", "-preset", "medium", p])
    else:
        run(["-f", "lavfi", "-i", "color=c=black:s=1080x1920:r=%d" % FPS, "-frames:v", str(n), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", p])
    parts.append(p)
lst = os.path.join(OUT, "parts.txt"); open(lst, "w").write("".join("file '%s'\n" % p for p in parts))
base = os.path.join(OUT, "base.mp4"); run(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", base])
video = os.path.join(OUT, "video.mp4")
run(["-i", base, "-framerate", str(FPS), "-i", os.path.join(frames, "%05d.png"), "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]", "-map", "[v]", "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-r", str(FPS), video])

# son : voix des clips + musique de l'app (baissée sous la voix) + whoosh aux coupes
mus = os.path.join(OUT, "music.wav")
subprocess.run(["node", os.path.join(HERE, "music_bed.js"), "energie", "%.2f" % (TOTAL + 0.3), "%.2f" % ph["a"], mus], check=True, capture_output=True)
ins, flt, vo = ["-i", mus], [], []
k = 1
for s in segs:
    if s["kind"] != "clip": continue
    a0, _ = SRC[s["clip"]]
    ins += ["-ss", "%.3f" % a0, "-t", "%.3f" % (s["b"] - s["a"]), "-i", os.path.join(CLIPS, s["clip"] + ".mp4")]
    flt.append("[%d:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.03,afade=t=out:st=%.3f:d=0.05,adelay=%d|%d[v%d]" % (k, s["b"] - s["a"] - 0.05, s["a"] * 1000, s["a"] * 1000, k))
    vo.append("[v%d]" % k); k += 1
cuts = [s["a"] for s in segs[1:]]
for c in cuts:
    ins += ["-f", "lavfi", "-t", "0.45", "-i", "anoisesrc=c=pink:r=48000:a=0.5"]
    flt.append("[%d:a]highpass=f=900,lowpass=f=6000,afade=t=in:d=0.25,afade=t=out:st=0.25:d=0.2,volume=0.28,aformat=channel_layouts=stereo,adelay=%d|%d[w%d]" % (k, max(0, (c - 0.25) * 1000), max(0, (c - 0.25) * 1000), k))
    vo.append("[w%d]" % k); k += 1
flt.append("%samix=inputs=%d:normalize=0:dropout_transition=0,apad=whole_dur=%.3f[voice]" % ("".join(vo), len(vo), TOTAL))
flt.append("[voice]asplit=2[vx][sc]")
flt.append("[0:a]aresample=48000,volume=0.5[m0];[m0][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[mduck]")
flt.append("[vx][mduck]amix=inputs=2:normalize=0,atrim=0:%.3f,alimiter=limit=0.95[mix]" % TOTAL)
mix = os.path.join(OUT, "mix.wav")
run(ins + ["-filter_complex", ";".join(flt), "-map", "[mix]", mix])
final = os.path.join(OUT, "reel-rappels-%s.mp4" % HOOK)
run(["-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-shortest", "-movflags", "+faststart", final])
print(final, "%.2f s" % TOTAL)
