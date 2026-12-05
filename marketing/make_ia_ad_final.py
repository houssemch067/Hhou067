#!/usr/bin/env python3
"""Pub finale DentaGest IA = 4 clips présentatrice (Omni Flash) + démo réelle (make_ia_ad_build.py).
python3 make_ia_ad_final.py <demo.mp4> <clip1_hook> <clip2_commande> <clip3_pc> <clip4_cta> <sortie.mp4>
Ordre : clip1 (accroche) → ouverture résultat → clip2 (elle dicte, sous-titre) → démo Android (après la dictée)
→ iPhone → clip3 → PC → clip4 (appel à l'action) → carte de fin. Fondus courts, son des clips gardé (voix réelle)."""
import json, os, subprocess, sys

DEMO, C1, C2, C3, C4, OUT = sys.argv[1:7]
TL = json.load(open(os.path.splitext(DEMO)[0] + ".timeline.json"))
GFX = os.path.join(os.path.dirname(DEMO), "gfx")
TMP = os.path.join(os.path.dirname(OUT), "final_build"); os.makedirs(TMP, exist_ok=True)
FPS, XF = 30, 0.2


def run(a):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y"] + a, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-2500:])


def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)


NORM = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=%d,format=yuv420p,setsar=1" % FPS
AUD = "aresample=48000,aformat=channel_layouts=stereo"


def part(name, src, a=None, b=None, sub=None, hold=0.0):
    """découpe/normalise un morceau (1080x1920, 30 i/s, stéréo 48 kHz) ; sous-titre PNG optionnel."""
    out = os.path.join(TMP, name + ".mp4")
    args = []
    if a is not None:
        args += ["-ss", "%.3f" % a]
    if b is not None:
        args += ["-to", "%.3f" % b]
    args += ["-i", src]
    has_audio = bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip())
    if not has_audio:
        args += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    # hold : la dernière image est prolongée (et le son complété de silence) pour que la fin de phrase
    # ne soit pas mangée par le fondu suivant
    fc = "[0:v]%s%s[v0]" % (NORM, ",tpad=stop_mode=clone:stop_duration=%.2f" % hold if hold else "")
    if sub:
        args += ["-loop", "1", "-framerate", str(FPS), "-i", os.path.join(GFX, sub + ".png")]
        si = 2 if not has_audio else 1
        fc += ";[%d:v]format=rgba,fade=t=in:st=0.3:d=0.2:alpha=1[s];[v0][s]overlay=0:0:shortest=1[v]" % si
    else:
        fc += ";[v0]copy[v]"
    fc += ";[%s]%s%s,loudnorm=I=-14:TP=-1.5[a]" % ("0:a" if has_audio else "1:a", AUD, ",apad=pad_dur=%.2f" % hold if hold else "")
    run(args + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-shortest", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-c:a", "aac", "-b:a", "192k", out])
    return out


parts = [
    part("p1_hook", C1, hold=0.35),
    part("p2_cold", DEMO, 0, TL["SHIFT"]),
    part("p3_cmd", C2, 0, 6.3, sub="s1"),  # la phrase finit à 5,3 s ; on garde son sourire puis on coupe
    part("p4_demo_phones", DEMO, TL["after_voice_android"] - 0.2, TL["pc"]),
    part("p5_to_pc", C3, hold=0.35),
    part("p6_pc", DEMO, TL["pc"], TL["end"]),
    part("p7_cta", C4, hold=0.35),
    part("p8_end", DEMO, TL["end"] + 0.3, TL["total"]),
]
# chaîne de fondus vidéo + audio
ds = [dur(p) for p in parts]
args = sum([["-i", p] for p in parts], [])
fc, v, a, off = [], "0:v", "0:a", ds[0]
for i in range(1, len(parts)):
    off -= XF
    fc.append("[%s][%d:v]xfade=transition=fade:duration=%.2f:offset=%.3f[v%d]" % (v, i, XF, off, i))
    fc.append("[%s][%d:a]acrossfade=d=%.2f[a%d]" % (a, i, XF, i))
    v, a = "v%d" % i, "a%d" % i
    off += ds[i]
run(args + ["-filter_complex", ";".join(fc), "-map", "[%s]" % v, "-map", "[%s]" % a, "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT])
print("OK", OUT, "%.1fs" % dur(OUT))
