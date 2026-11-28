#!/usr/bin/env python3
"""Montage de la pub « DentaGest IA » à partir des enregistrements réels (make_ia_ad_rec.mjs) et des graphismes
(make_ia_ad_gfx.cjs). python3 make_ia_ad_build.py <dossier_ad> <sortie.mp4>
- les temps d'attente de l'IA sont accélérés, la voix de la dentiste et la vraie voix Gemini restent à vitesse réelle ;
- Android -> iPhone -> PC (fondus glissés + whoosh), carte de fin ; légendes + sous-titres ; effets Epidemic Sound."""
import json, os, subprocess, sys, bisect

AD, OUTMP4 = sys.argv[1], sys.argv[2]
G = os.path.join(AD, "gfx"); X = os.path.join(AD, "sfx"); TMP = os.path.join(AD, "build"); os.makedirs(TMP, exist_ok=True)
FPS = 30; XF = 0.5  # durée des transitions
VS = 1.15  # voix de la dentiste un peu accélérée (naturelle), image synchronisée
COLD = 1.8; XC = 0.3  # ouverture « résultat d'abord »


def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)


def run(args):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y"] + args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])


# (début, fin, vitesse) en secondes depuis la 1re image de chaque enregistrement
SEG = {
    "android": [(1.5, 10.1, VS), (10.1, 18.0, 6), (18.0, 24.8, 6), (24.8, 28.6, 1), (51.6, 54.4, 1), (55.0, 58.5, VS), (58.5, 62.1, 5), (62.1, 66.5, 2)],
    "ios": [(1.6, 7.7, VS), (7.7, 11.2, 5), (11.2, 15.3, 5), (15.3, 18.0, 1), (34.6, 37.0, 1.5), (37.0, 42.5, VS), (42.5, 58.2, 8), (58.2, 63.6, 6), (83.1, 87.6, 1)],
    "pc": [(2.4, 5.7, VS), (5.7, 9.3, 4), (9.3, 17.9, 5), (17.9, 22.4, 1)],
}
SCREEN = {"android": (690, 1494, 195, 300), "ios": (690, 1494, 195, 300), "pc": (1000, 626, 40, 640)}
TTS_MAX = {"android": [3.8, 0], "ios": [2.7, 0], "pc": [4.5]}  # secondes de voix gardées par réponse (0 = coupée)


def mapper(seg):
    def out(t):
        o = 0.0
        for a, b, s in seg:
            if t < a:
                return None
            if t <= b:
                return o + (t - a) / s
            o += (b - a) / s
        return None
    total = sum((b - a) / s for a, b, s in seg)
    return out, total


devices = {}
for dev in ["android", "ios", "pc"]:
    d = json.load(open(os.path.join(AD, dev, "events.json")))
    fr = d["frames"]; t0 = fr[0]["t"]
    out, total = mapper(SEG[dev])
    # images retimées -> liste concat
    lines = []; last = None
    for i, f in enumerate(fr):
        t = f["t"] - t0; tn = (fr[i + 1]["t"] - t0) if i + 1 < len(fr) else t + 0.1
        # morceau de [t, tn] présent dans chaque segment
        for a, b, s in SEG[dev]:
            lo, hi = max(t, a), min(tn, b)
            if hi > lo:
                lines.append("file '%s'\nduration %.4f" % (os.path.join(AD, dev, "f", f["fn"]), (hi - lo) / s)); last = f["fn"]
    # la 1re image d'un segment doit exister même si la frame a commencé avant : géré par max(t,a) ci-dessus
    lines.append("file '%s'" % os.path.join(AD, dev, "f", last))
    lst = os.path.join(TMP, dev + ".txt"); open(lst, "w").write("\n".join(lines) + "\n")
    w, h, x, y = SCREEN[dev]
    scr = os.path.join(TMP, dev + "_screen.mp4")
    run(["-f", "concat", "-safe", "0", "-i", lst, "-vf", "scale=%d:%d:flags=lanczos,fps=%d,format=yuv420p" % (w, h, FPS),
         "-t", "%.3f" % total, "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", scr])
    # composition : fond + écran + cadre + léger travelling avant (PC : zoom sur l'assistant)
    comp = os.path.join(TMP, dev + "_comp.mp4")
    n = int(total * FPS) + 1
    if dev == "pc":
        zs = out(9.3) or 3.0  # le zoom commence pendant la réflexion de l'IA
        z = "if(lt(on,{a}),1,min(1.75,1+0.75*(on-{a})/{d}))".format(a=int(zs * FPS), d=int(1.2 * FPS))
        zp = "zoompan=z='{z}':x='min(max(0,870-iw/zoom/2),iw-iw/zoom)':y='min(max(0,980-ih/zoom/2),ih-ih/zoom)':d=1:s=1080x1920:fps={f}".format(z=z, f=FPS)
    else:
        zp = "zoompan=z='1+0.035*on/{n}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1080x1920:fps={f}".format(n=n, f=FPS)
    run(["-framerate", str(FPS), "-loop", "1", "-i", os.path.join(G, "bg.png"), "-i", scr, "-framerate", str(FPS), "-loop", "1", "-i", os.path.join(G, dev + ".png"),
         "-filter_complex", "[0:v]scale=1080:1920,format=yuv420p[bg];[bg][1:v]overlay=%d:%d:shortest=1[a];[a][2:v]overlay=0:0:shortest=1,%s,format=yuv420p[v]" % (x, y, zp),
         "-map", "[v]", "-t", "%.3f" % total, "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", comp])
    ev = [dict(e, t=e["t"] - t0) for e in d["events"]]
    devices[dev] = {"out": out, "total": total, "comp": comp, "ev": ev}
    print(dev, "%.1fs" % total, flush=True)

# positions globales
LA, LI, LP = devices["android"]["total"], devices["ios"]["total"], devices["pc"]["total"]
SHIFT = COLD - XC
OFF = {"android": SHIFT, "ios": SHIFT + LA - XF, "pc": SHIFT + LA + LI - 2 * XF}
END_D = 3.6
T_END = SHIFT + LA + LI + LP - 3 * XF  # début de la carte de fin
TOTAL = T_END + END_D


def g(dev, t):
    o = devices[dev]["out"](t)
    return None if o is None else OFF[dev] + o


# vidéo : xfade android -> ios -> pc -> fin
endv = os.path.join(TMP, "end.mp4")
run(["-framerate", str(FPS), "-loop", "1", "-i", os.path.join(G, "end.png"), "-vf", "zoompan=z='1.06-0.06*on/%d':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1080x1920:fps=%d,format=yuv420p" % (int(END_D * FPS), FPS),
     "-t", "%.2f" % END_D, "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", endv])
# ouverture : l'écran du résultat (réponse + carte WhatsApp), zoom rapide
dA = json.load(open(os.path.join(AD, "android", "events.json"))); frA = dA["frames"]; tsA = [f["t"] for f in frA]
ttsA = [e for e in dA["events"] if e["type"] == "tts"][0]["t"]
coldimg = os.path.join(AD, "android", "f", frA[min(len(frA) - 1, bisect.bisect(tsA, ttsA + 2.5))]["fn"])
cold = os.path.join(TMP, "cold.mp4")
run(["-framerate", str(FPS), "-loop", "1", "-i", os.path.join(G, "bg.png"), "-framerate", str(FPS), "-loop", "1", "-i", coldimg, "-framerate", str(FPS), "-loop", "1", "-i", os.path.join(G, "android.png"),
     "-filter_complex", "[1:v]scale=690:1494[s];[0:v][s]overlay=195:300[a];[a][2:v]overlay=0:0,zoompan=z='1.32-0.22*on/%d':x='iw/2-iw/zoom/2':y='ih*0.36-ih/zoom/2':d=1:s=1080x1920:fps=%d,format=yuv420p[v]" % (int(COLD * FPS), FPS),
     "-map", "[v]", "-t", "%.2f" % COLD, "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", cold])
chain = os.path.join(TMP, "chain.mp4")
run(["-i", cold, "-i", devices["android"]["comp"], "-i", devices["ios"]["comp"], "-i", devices["pc"]["comp"], "-i", endv, "-filter_complex",
     "[0][1]xfade=transition=wipeup:duration={xc}:offset={o0}[z];[z][2]xfade=transition=slideleft:duration={x}:offset={o1}[a];[a][3]xfade=transition=slideup:duration={x}:offset={o2}[b];[b][4]xfade=transition=fadeblack:duration={x}:offset={o3},format=yuv420p[v]".format(
         xc=XC, x=XF, o0=COLD - XC, o1=OFF["ios"], o2=OFF["pc"], o3=T_END),
     "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", chain])

# légendes (haut) et sous-titres (bas) : (png, début, fin)
A, I, P = devices["android"], devices["ios"], devices["pc"]
def evs(dev, typ):
    return [e for e in devices[dev]["ev"] if e["type"] == typ]
cA, sA, rA, tA = evs("android", "cmd"), evs("android", "send"), evs("android", "reply"), evs("android", "tts")
cI, sI, rI, tI = evs("ios", "cmd"), evs("ios", "send"), evs("ios", "reply"), evs("ios", "tts")
cP, sP, tP = evs("pc", "cmd"), evs("pc", "send"), evs("pc", "tts")
CAP = [
    ("c_cold", 0.0, COLD - XC), ("c_hook", SHIFT, g("android", 10.1)), ("c_done", g("android", 18.0), g("android", 28.6)), ("c_agenda", g("android", 51.6), g("android", 54.4)),
    ("c_ordo", g("android", 55.0), OFF["ios"]),
    ("c_ios", OFF["ios"] + XF, g("ios", 7.0)), ("c_pay", g("ios", 11.2), g("ios", 18.0)), ("c_studio", g("ios", 34.6), OFF["pc"]),
    ("c_pc", OFF["pc"] + XF, T_END),
    ("s1", g("android", cA[0]["t"] + 0.2), g("android", sA[0]["t"])), ("s1r", g("android", tA[0]["t"]), g("android", 28.6)),
    ("s2", g("android", cA[1]["t"] + 0.2), g("android", sA[1]["t"])),
    ("s3", g("ios", cI[0]["t"] + 0.2), g("ios", sI[0]["t"])), ("s3r", g("ios", tI[0]["t"]), g("ios", 18.0)),
    ("s4", g("ios", cI[1]["t"] + 0.2), g("ios", sI[1]["t"])),
    ("s5", g("pc", cP[0]["t"] + 0.2), g("pc", sP[0]["t"])), ("s5r", g("pc", tP[0]["t"]), T_END),
]
inputs = ["-i", chain]; fc = []; prev = "0:v"; idx = 0
for k, a, b in CAP:
    if a is None or b is None or b <= a:
        continue
    idx += 1; d_ = b - a
    inputs += ["-framerate", str(FPS), "-loop", "1", "-t", "%.3f" % (d_ + 0.05), "-i", os.path.join(G, k + ".png")]
    fd = min(0.18, d_ / 4)
    fc.append("[%d:v]format=rgba,fade=t=in:st=0:d=%.2f:alpha=1,fade=t=out:st=%.3f:d=%.2f:alpha=1,setpts=PTS+%.3f/TB[c%d]" % (idx, fd, max(0, d_ - fd), fd, a, idx))
    fc.append("[%s][c%d]overlay=0:0:eof_action=pass[o%d]" % (prev, idx, idx)); prev = "o%d" % idx
video = os.path.join(TMP, "video.mp4")
run(inputs + ["-filter_complex", ";".join(fc) + ";[%s]format=yuv420p[v]" % prev, "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-t", "%.3f" % TOTAL, video])

# audio : (fichier, début global, gain dB, durée max, fondu de fin)
AU = []
def add(f, t, gain=0.0, mx=None, fo=0.0, tempo=1.0):
    if t is not None:
        AU.append((f, t, gain, mx, fo, tempo))
sfx = lambda n: os.path.join(X, n + ".mp3")
add(sfx("boom"), 0.0, -2); add(sfx("whoosh"), COLD - XC - 0.45, -6)
for dev in ["android", "ios", "pc"]:
    ev = devices[dev]["ev"]; ti = 0
    for e in ev:
        if e["type"] == "tap":
            add(sfx("tap"), g(dev, e["t"]), -9, 0.5)
        elif e["type"] == "cmd":
            add(e["file"], g(dev, e["t"] + 0.25), 1.5, tempo=VS)
        elif e["type"] == "reply":
            add(sfx("notif"), g(dev, e["t"]), -7)
        elif e["type"] == "shutter":
            add(sfx("shutter"), g(dev, e["t"]), -6, 0.8)
        elif e["type"] == "tts":
            mx = TTS_MAX[dev][ti] if ti < len(TTS_MAX[dev]) else 0; ti += 1
            if mx:
                add(e["file"], g(dev, e["t"]), 0.5, mx, 0.4)
add(sfx("cash"), g("ios", rI[0]["t"] + 0.2), -5)
add(sfx("riser"), OFF["ios"] - 1.6, -8); add(sfx("whoosh"), OFF["ios"] - 0.5, -4)
add(sfx("riser"), OFF["pc"] - 1.6, -8); add(sfx("whoosh"), OFF["pc"] - 0.5, -4)
add(sfx("boom"), T_END, -1)
ain = []; af = []; k = 0
for f, t, gain, mx, fo, tempo in AU:
    if t is None or t >= TOTAL:
        continue
    ain += ["-i", f]; flt = "[%d:a]aresample=48000,aformat=channel_layouts=stereo" % k + (",atempo=%.3f" % tempo if tempo != 1 else "")
    if mx:
        flt += ",atrim=0:%.2f" % mx
        if fo:
            flt += ",afade=t=out:st=%.2f:d=%.2f" % (max(0, mx - fo), fo)
    flt += ",volume=%.1fdB,adelay=%d|%d[a%d]" % (gain, int(t * 1000), int(t * 1000), k)
    af.append(flt); k += 1
mix = os.path.join(TMP, "mix.wav")
run(ain + ["-filter_complex", ";".join(af) + ";" + "".join("[a%d]" % i for i in range(k)) + "amix=inputs=%d:normalize=0:dropout_transition=0,atrim=0:%.3f,alimiter=limit=0.95[m]" % (k, TOTAL),
           "-map", "[m]", "-ar", "48000", mix])
run(["-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-shortest", "-movflags", "+faststart", OUTMP4])
json.dump({"SHIFT": SHIFT, "after_voice_android": g("android", 10.1), "ios": OFF["ios"], "pc": OFF["pc"], "end": T_END, "total": TOTAL},
          open(os.path.splitext(OUTMP4)[0] + ".timeline.json", "w"))
print("OK", OUTMP4, "%.1fs" % TOTAL, "| android %.1f ios %.1f pc %.1f" % (LA, LI, LP))
