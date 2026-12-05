#!/usr/bin/env python3
"""Build the 12 MAGI-2 reels with the majed-video engine.
python3 build.py R01 [R02 ...] [--stage prep|render|all]"""
import json, os, shutil, subprocess, sys

S = "/tmp/claude-0/-home-user-Hhou067/4ec6d4ea-ec22-5f49-9c9b-dc764aa4081a/scratchpad"
HERE = os.path.dirname(os.path.abspath(__file__))
MG = os.environ.get("MG", S + "/mg"); TPL = os.environ.get("TPL", HERE + "/engine"); SRC = os.environ.get("SRC", S + "/magi2")
P = "/root/.claude/plugins/cache/majed-video/majed-video/6.11.0/video-ad-editor"
MUSIC = "/home/user/Hhou067/marketing/music_compose.py"
G1, G2 = SRC + "/v014847.mp4", SRC + "/v015151.mp4"
OUTRO = 2.6

# tap targets measured on the iPhone 13 screenshots (1170x2532)
TAP = {"sn_panel": [293, 579], "sn_tour": [414, 1181], "facture": [820, 1893], "ordo_empty": [311, 1152],
       "rappels": [340, 1019], "patients": [585, 541], "caisse": [224, 524]}

def scr(img, dur, label, tap=None, tap_at=1.0, sub=None):
    return {"img": img, "dur": dur, "label": label, "sub": sub, "tap": TAP.get(img) if tap else None, "tap_at": tap_at}

# where the camera pushes in on each PC screen (fractions of the 1440×900 shot)
PCF = {"sn_panel": [.09, .45], "rdv_form": [.75, .5], "patient_chart": [.6, .62], "agenda": [.42, .3], "attente": [.36, .35],
       "accueil": [.42, .45], "facture": [.47, .5], "ordo_empty": [.6, .45], "patients_search": [.38, .28], "stats": [.5, .35]}

def pc(img, dur, label, sub="Aussi sur ordinateur 💻"):
    """the same app on a computer (shots_pc/, 1440×900 @2x) shown in a laptop, with a push-in on PCF"""
    return {"img": "pc_" + img, "dur": dur, "label": label, "sub": sub, "tap": None, "tap_at": 1.0, "pc": True, "f": PCF.get(img, [.5, .5])}

R = {
 "R01": dict(tz=[3.4, .49], name="snina-salam", v=G1, t0=0.9, t1=4.68, cx=[[0, .49]], hook=["Je vous présente Snina 🦷"],
   caps=[[("سلام!", 0.95, 1.5), ("أنا", 1.82, 2.08), ("سنينة!", 2.08, 2.7)]],
   screens=[scr("sn_panel", 2.7, "Je veux… 1 touche 👆", True, 1.3), pc("sn_panel", 2.5, "Snina aussi sur PC 💻", sub="Même appli, mêmes données")],
   tag="Snina, votre aide dans l’appli", share=["📲 Envoyez-la au confrère", "qui déteste les applis 😅"], mood="quirky", seed=11),
 "R02": dict(tz=[8.6, .5], name="snina-aide", v=G1, t0=4.8, t1=9.7, cx=[[0, .5]], hook=["POV : l’appli te paraît", "compliquée 😩"],
   screens=[scr("sn_tour", 2.7, "Snina montre où toucher", True, 1.4), pc("rdv_form", 2.5, "…ou le fait pour vous ✅")],
   tag="Aucune formation nécessaire", share=["📲 Envoyez-la au confrère", "qui « n’a pas le temps » 😅"], mood="quirky", seed=12),
 "R03": dict(tz=[12.4, .46], name="papier", v=G1, t0=10.6, t1=14.82, cx=[[0, .46]], hook=["Ton cabinet en 2026 :", "📚📚📚📚"],
   screens=[scr("patient", 2.6, "Tout le dossier, 1 écran"), pc("patient_chart", 2.6, "Même le schéma dentaire 🦷")],
   tag="Le dossier patient, sans papier", share=["📲 Envoyez-la au confrère", "qui a encore des classeurs 📚"], mood="lofi", seed=13),
 "R04": dict(tz=[18.6, .43], name="rappels", v=G1, t0=14.94, t1=19.86, cx=[[0, .33], [4.9, .43]], hook=["Rappeler 20 patients", "demain ? 📞"],
   screens=[scr("rappels", 2.8, "1 touche = WhatsApp prêt", True, 1.3), pc("agenda", 2.4, "Tout le monde est prévenu ✅")],
   tag="Les rappels WhatsApp en 1 touche", share=["📲 Envoyez-la au confrère", "qui appelle encore un par un 📞"], mood="lofi", seed=14),
 "R05": dict(tz="app", name="attente", v=G1, t0=19.98, t1=24.58, cx=[[0, .52]], hook=["« C’est mon tour ? » 🙄", "×50 par jour"],
   screens=[scr("attente", 2.8, "La salle d’attente en direct"), pc("attente", 2.3, "Sur l’écran de l’accueil ✅")],
   tag="Une salle d’attente enfin calme", share=["📲 Envoyez-la au confrère", "à la salle d’attente pleine 😅"], mood="quirky", seed=15),
 "R06": dict(tz=[26.2, .5], name="snina-fete", v=G1, t0=24.7, t1=30.0, cx=[[0, .5]], hook=["Snina vous attend 🎉"],
   screens=[pc("accueil", 2.6, "Tout votre cabinet…"), scr("sn_panel", 2.6, "…et une aide qui guide 🦷")],
   tag="Essayez-la 7 jours, gratuitement", share=["📲 Envoyez-la au confrère", "qui cherche une appli simple"], mood="quirky", seed=16),
 "R07": dict(tz="app", name="facture", v=G2, t0=0.32, t1=4.74, cx=[[0, .42]], hook=["Elle veut une facture", "pour l’assurance 🧾"],
   caps=[[("دكتور،", 0.2, 0.67), ("اعطيني", 0.74, 1.22), ("فاكتورة", 1.24, 1.72)], [("باش", 1.72, 1.92), ("نخلّص", 1.92, 2.24), ("من", 2.24, 2.36), ("لاسورانس", 2.36, 2.82)]],
   screens=[pc("facture", 2.7, "Cochez les actes 👆", "CNAS, CASNOS, mutuelle"), scr("facture_pdf", 2.7, "La facture PDF ✅", sub="Somme en lettres · Acquittée")],
   tag="Nouveau : la facture assurance", share=["📲 Envoyez-la au confrère", "dont les patients demandent des factures"], mood="lofi", seed=17),
 "R08": dict(tz="app", name="ordonnance", v=G2, t0=5.3, t1=9.78, cx=[[0, .42]], hook=["21 h… encore des", "ordonnances à la main ✍️"],
   screens=[pc("ordo_empty", 2.6, "1 clic = 1 médicament"), scr("ordo_filled", 2.6, "Aperçu en direct ✅")],
   tag="L’ordonnance en 1 touche", share=["📲 Envoyez-la au confrère", "qui finit encore à 21 h 😮‍💨"], mood="suspense", seed=18, drop=4.95),
 "R09": dict(tz="app", name="rdv-manque", v=G2, t0=10.6, t1=14.98, cx=[[0, .62]], mute=[[0, 4.5]], hook=["Encore un fauteuil", "vide… 😤"],
   screens=[scr("rappels", 2.7, "La veille : un WhatsApp", True, 1.3), pc("agenda", 2.5, "Des RDV confirmés ✅")],
   tag="Moins de rendez-vous manqués", share=["📲 Envoyez-la au confrère", "qui attend encore ses patients 😤"], mood="suspense", seed=19, drop=5.1),
 "R10": dict(tz="app", name="dossier", v=G2, t0=15.9, t1=19.94, cx=[[0, .56], [2.06, .56], [2.1, .74]], hook=["Le dossier", "introuvable 😩"],
   caps=[[("وين", 2.16, 2.4), ("راح", 2.4, 2.55)], [("الدوسي", 2.7, 2.95), ("تاعها؟", 2.95, 3.2)]],
   screens=[scr("patients", 2.4, "Tapez 3 lettres…", True, 1.0), pc("patients_search", 2.6, "…trouvé ✅")],
   tag="Un patient retrouvé en 2 secondes", share=["📲 Envoyez-la au confrère", "qui cherche encore dans les tiroirs"], mood="lofi", seed=20),
 "R11": dict(tz="app", name="caisse", v=G2, t0=20.06, t1=24.98, cx=[[0, .3], [4.9, .4]], hook=["Fin du mois :", "j’ai encaissé combien ? 🧮"],
   screens=[pc("stats", 2.7, "Vos chiffres en direct 📊"), scr("impayes", 2.6, "…et le reste à encaisser")],
   tag="La caisse, sans calculatrice", share=["📲 Envoyez-la au confrère", "qui compte encore à la main 🧮"], mood="lofi", seed=21),
 "R12": dict(tz=[27.0, .5], name="fin-heureuse", v=G2, t0=25.1, t1=30.0, wide=True, hook=["Le cabinet après", "DentaGest 😌"],
   screens=[pc("accueil", 2.6, "Agenda, patients, caisse…"), scr("facture_pdf", 2.6, "…ordonnances & factures ✅")],
   tag="Tout votre cabinet, 1 seule appli", share=["📲 Envoyez-la à votre équipe", "😌"], mood="lofi", seed=22),
 "N01": dict(tz=[11.0, .5], name="nouveautes-labo-radios-depenses", v=S + "/news/demo_a.mp4", t0=0.0, t1=20.9, full=True, hook=[],
   screens=[], tag="Nouveau : labo, radios, dépenses", share=["📲 Envoyez-la au confrère", "qui attend encore son labo 😅"], mood="lofi", seed=31),
}

def sh(cmd, **kw):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, **kw)
    if r.returncode: print(r.stdout[-1500:], r.stderr[-2500:]); raise SystemExit("FAILED: " + cmd[:200])
    return r.stdout

def xexpr(cx, D):
    """piecewise-linear crop centre → ffmpeg x expression (input 1920 wide, crop 608)"""
    pts = cx if len(cx) > 1 else [[0, cx[0][1]], [D, cx[0][1]]]
    e = "%f" % pts[-1][1]
    for (ta, va), (tb, vb) in reversed(list(zip(pts, pts[1:]))):
        seg = "(%f+(%f)*(t-%f)/%f)" % (va, vb - va, ta, max(1e-3, tb - ta))
        e = "if(lt(t,%f),%s,%s)" % (tb, seg, e)
    return "max(0,min(1312,(%s)*1920-304))" % e

def prep(k):
    c = R[k]; W = MG + "/" + k; os.makedirs(W, exist_ok=True)
    for f in ("compose.html", "motion-kit.js", "moves.js", "moves-compose.js", "styles.js"):
        if os.path.exists(TPL + "/" + f): shutil.copy(TPL + "/" + f, W)
    for d in ("fonts",):
        if os.path.exists(W + "/" + d): shutil.rmtree(W + "/" + d)
        shutil.copytree(TPL + "/" + d, W + "/" + d)
    os.makedirs(W + "/broll", exist_ok=True); os.makedirs(W + "/cut", exist_ok=True)
    TZ = 0.7; tz = c.get("tz", "app")              # cold open: 0.7 s of the payoff before the story
    Sh = round(c["t1"] - c["t0"], 3); D = round(TZ + Sh, 3)
    A = round(sum(s["dur"] for s in c["screens"]), 3); TOT = round(D + A, 3)
    def frame(t0, t1, cx, punch, out):
        n = round((t1 - t0) * 30)
        if c.get("full"):
            vf = "[0:v]trim=%f:%f,setpts=PTS-STARTPTS,fps=30,scale=1080:1920:flags=lanczos,format=yuv420p[v]" % (t0, t1)
        elif c.get("wide"):
            vf = ("[0:v]trim=%f:%f,setpts=PTS-STARTPTS,fps=30,split[a][b];"
                  "[a]scale=-2:1920,crop=1080:1920,boxblur=30:3,eq=brightness=-0.18[bg];"
                  "[b]scale=1080:-2:flags=lanczos,unsharp=5:5:0.6[fg];[bg][fg]overlay=0:(H-h)/2-40,format=yuv420p[v]") % (t0, t1)
        else:
            z = ("if(lt(on,8),1.14-0.11*on/8,1.03+0.04*(on-8)/%d)" % max(1, n - 8)) if punch else ("1.12-0.06*on/%d" % n)
            vf = ("[0:v]trim=%f:%f,setpts=PTS-STARTPTS,fps=30,crop=608:1080:x='%s':y=0,scale=1080:1920:flags=lanczos,"
                  "zoompan=z='%s':x='iw/2-iw/zoom/2':y='ih*0.45-ih/zoom*0.45':d=1:s=1080x1920:fps=30,unsharp=5:5:0.6,format=yuv420p[v]") % (t0, t1, xexpr(cx, t1 - t0), z)
        sh("ffmpeg -v error -y -i %s -filter_complex \"%s\" -map '[v]' -frames:v %d -c:v libx264 -crf 14 %s" % (c["v"], vf, n, out))
    if tz == "app":
        sh("ffmpeg -v error -y -f lavfi -i color=c=black:s=1080x1920:r=30 -t %f -c:v libx264 -crf 14 -pix_fmt yuv420p %s/v_tz.mov" % (TZ, W))
        atz = "anullsrc=r=48000:cl=stereo,atrim=0:%f[z]" % TZ
    else:
        frame(tz[0], tz[0] + TZ, [[0, tz[1]]], False, W + "/v_tz.mov")
        atz = "[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=%f:%f,asetpts=N/SR/TB,afade=t=out:st=%f:d=0.08[z]" % (tz[0], tz[0] + TZ, TZ - 0.08)
    frame(c["t0"], c["t1"], c.get("cx", [[0, .5]]), True, W + "/v_shot.mov")
    if A > 0:
        sh("ffmpeg -v error -y -f lavfi -i color=c=black:s=1080x1920:r=30 -t %f -c:v libx264 -crf 14 -pix_fmt yuv420p %s/v_app.mov" % (A, W))
        sh("ffmpeg -v error -y -i %s/v_tz.mov -i %s/v_shot.mov -i %s/v_app.mov -filter_complex '[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]' -map '[v]' -c:v libx264 -crf 14 %s/vid.mov" % (W, W, W, W))
    else:
        sh("ffmpeg -v error -y -i %s/v_tz.mov -i %s/v_shot.mov -filter_complex '[0:v][1:v]concat=n=2:v=1:a=0[v]' -map '[v]' -c:v libx264 -crf 14 %s/vid.mov" % (W, W, W))
    vol = "1"
    for a_, b_ in c.get("mute", []): vol = "if(between(t,%f,%f),0.0,%s)" % (a_, b_, vol)
    sh(("ffmpeg -v error -y -i %s -filter_complex \"%s;[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=%f:%f,asetpts=N/SR/TB,"
        "volume='%s':eval=frame,afade=t=out:st=%f:d=0.25[a1];anullsrc=r=48000:cl=stereo,atrim=0:%f[s];[z][a1][s]concat=n=3:v=0:a=1[a]\" "
        "-map '[a]' -c:a pcm_s16le %s/aud.wav") % (c["v"], atz, c["t0"], c["t1"], vol, Sh - 0.25, max(A, 0.001), W))
    sh("ffmpeg -v error -y -i %s/vid.mov -i %s/aud.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest %s/src.mov" % (W, W, W))
    # --- screens
    for s in c["screens"]:
        src = "%s/shots_pc/%s.png" % (HERE, s["img"][3:]) if s.get("pc") else "%s/shots/%s.png" % (HERE, s["img"])
        sh("ffmpeg -v error -y -i %s -q:v 1 %s/broll/%s_0001.jpg" % (src, W, s["img"]))
    # --- captions
    segs = [{"start": L[0][1] + TZ, "end": L[-1][2] + TZ, "text": " ".join(w for w, _, _ in L),
             "words": [{"word": " " + w, "start": a + TZ, "end": b + TZ} for w, a, b in L]} for L in c.get("caps", [])]
    json.dump({"language": "ar", "segments": segs}, open(W + "/a.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"keep": [[0, TOT]], "tail": 0, "zooms": {"0.00": 1.0}}, open(W + "/cut.json", "w"))
    json.dump({"fix": [[w for w, _, _ in L] for L in c.get("caps", [])], "hot": [L[-1][0] for L in c.get("caps", [])]},
              open(W + "/fixes.json", "w"), ensure_ascii=False)
    shutil.copy(TPL + "/theme.json", W + "/theme.json")
    # --- sfx
    taps, pops, t = [], [], D
    for s in c["screens"]:
        pops.append(round(t + 0.15, 3))
        if s["tap"]: taps.append(round(t + s["tap_at"], 3))
        t += s["dur"]
    json.dump({"outro": OUTRO, "thud": [0.02], "whoosh_up": [TZ, D], "whoosh_down": [TOT], "tap": taps, "pop": pops + [TOT + 0.1, TOT + 0.95],
               "shimmer": [TOT + 0.4]}, open(W + "/sfx.json", "w"))
    # --- music
    extra = " --drop %s" % c["drop"] if c.get("drop") else ""
    sh("python3 %s %s %f %s/bg-audio.wav --seed %d%s && ffmpeg -v error -y -i %s/bg-audio.wav -b:a 192k %s/bg-audio.mp3"
       % (MUSIC, c["mood"], TOT + OUTRO, W, c["seed"], extra, W, W))
    # --- scenes.js
    cfg = {"TZ": TZ, "tzApp": tz == "app", "D": D, "screens": c["screens"], "hook": c["hook"], "tag": c["tag"], "share": c["share"]}
    js = open(HERE + "/scenes.tpl.js").read().replace("/*CFG*/{}", json.dumps(cfg, ensure_ascii=False))
    open(W + "/scenes.js", "w").write(js)
    sh("node -e \"new Function(require('fs').readFileSync('%s/scenes.js','utf8'))\"" % W)
    print(k, "prep ok · cold open %.1fs · shot %.2fs · app %.2fs · total %.2fs (+%.1f outro)" % (TZ, Sh, A, TOT, OUTRO))

def render(k):
    W = MG + "/" + k; c = R[k]
    sh("cd %s && python3 scripts/02_captions.py %s --lead 0.22" % (P, W))
    sh("cd %s && timeout 900 python3 scripts/03_cut_zoom.py %s" % (P, W))
    sh("cd %s && timeout 2400 node scripts/04_render_frames.js %s all --force" % (P, W))
    sh("cd %s && python3 scripts/05_sfx.py %s" % (P, W))
    sh("cd %s && bash scripts/06_encode.sh %s %s/ad-final.mp4" % (P, W, W))
    sh("cd %s && bash scripts/06b_master.sh %s %s/ad-final.mp4 %s/ad-master.mp4" % (P, W, W, W))
    f = W + "/ad-master.mp4"
    r = subprocess.run(["ffmpeg", "-i", f, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    flt = "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true" % (
        j["input_i"], j["input_tp"], j["input_lra"], j["input_thresh"], j["target_offset"])
    out = "%s/out-%s-%s.mp4" % (MG, k, c["name"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-c:v", "copy", "-af", flt, "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", out], check=True)
    lu = subprocess.run(["ffmpeg", "-i", out, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary:")[-1]
    print(k, "rendered", out, "|", " ".join(lu.split("Integrated loudness:")[-1].split()[:3]))

if __name__ == "__main__":
    ks = [a for a in sys.argv[1:] if a in R] or sorted(R)
    st = sys.argv[sys.argv.index("--stage") + 1] if "--stage" in sys.argv else "all"
    for k in ks:
        if st in ("prep", "all"): prep(k)
        if st in ("render", "all"): render(k)
