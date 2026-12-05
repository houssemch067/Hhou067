#!/usr/bin/env python3
"""Reels « présentatrice » (clips IA fournis par le propriétaire) + vrais écrans de l'app + carte de fin dentagestdz.com.
python3 make_presenter_reels.py <dossier_clips> <dossier_sortie> [id ...]
- clips : les vidéos du propriétaire (fff00127-…, 61166316-…, bc2ac8e2-…, 7eee43d1-…) ;
- écrans : marketing/shots/landing/*.png (shot_landing.js, shot_alert.js, images de la pub IA) ;
- musique : générateur de l'app (music_bed.js), baissée automatiquement sous la voix ;
- sous-titres incrustés (timings de la transcription), mention « Vidéo réalisée avec l'IA » sur les plans de la présentatrice."""
import base64, glob, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CLIPS, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
ONLY = sys.argv[3:]
SH = os.path.join(HERE, "shots", "landing")
ICON = os.path.join(HERE, "..", "dentagest-dz", "public", "icons", "icon-512.png")
FPS = 30
os.makedirs(OUT, exist_ok=True)


def run(args):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y"] + args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-3000:])


def gain_db(c, target=-18.0):
    """gain pour amener la voix d'un clip à un niveau moyen commun (mesuré une fois)"""
    if c not in GAIN:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src(c), "-af", "volumedetect", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
        mean = float(r.split("mean_volume:")[1].split("dB")[0])
        GAIN[c] = max(-6.0, min(14.0, target - mean))
    return GAIN[c]


GAIN = {}


def src(prefix):
    return glob.glob(os.path.join(CLIPS, prefix + "-*.mp4"))[0]


def img(name):
    return "data:image/png;base64," + base64.b64encode(open(os.path.join(SH, name + ".png"), "rb").read()).decode()


def cap(text, y=1180):
    return '<div class="cap" style="top:%dpx">%s</div>' % (y, text)


AI_TAG = '<div class="tag">✦ Vidéo réalisée avec l’IA</div>'


def scene(kick, h, phone, sub="", ia=False, fit=False, extra=""):
    top = 600 if sub else 560
    s = '<div class="s" style="top:%dpx">%s</div>' % (top - 10, sub) if sub else ""
    ph = '<div class="phone" style="top:%dpx"><div class="scr"><img %ssrc="%s"></div></div>' % (top + (90 if sub else 30), 'class="fit" ' if fit else "", img(phone))
    return '<div class="bg"></div><div class="glow%s"></div><div class="%s"><div class="kick">%s</div><div class="h">%s</div></div>%s%s%s' % (
        " ia" if ia else "", "ia" if ia else "", kick, h, s, ph, extra)


def card(h, sub=""):
    return '<div class="bg"></div><div class="glow"></div><div class="h" style="top:700px;font-size:110px">%s</div>%s' % (
        h, '<div class="s" style="top:1000px">%s</div>' % sub if sub else "")


END = ('<div class="bg"></div><div class="glow"></div>'
       '<img src="data:image/png;base64,%s" style="position:absolute;left:50%%;top:430px;width:200px;margin-left:-100px;border-radius:48px">'
       '<div class="h" style="top:680px;font-size:64px">DentaGest <em>DZ</em></div>'
       '<div class="h" style="top:800px;font-size:118px">Essai gratuit<br><em>7 jours</em></div>'
       '<div style="position:absolute;left:0;right:0;top:1150px;text-align:center"><span class="pill">dentagestdz.com</span></div>'
       '<div class="s" style="top:1290px">Android · iPhone · PC<br>Sans carte · sans engagement</div>') % base64.b64encode(open(ICON, "rb").read()).decode()

# Chaque Reel : liste de plans. ("pres", clip, a, b, [(t0, t1, html)]) = la présentatrice (temps du clip source) ;
# ("scene", html, durée, audio) = écran plein, audio = (clip, a, b) pour garder la voix (plan de coupe) ou None.
REELS = {
    "ordonnance": [
        ("pres", "fff00127", 1.65, 7.45, [(1.65, 2.2, "<em>STOP.</em>"), (2.2, 3.1, "Si tu écris encore"), (3.1, 4.0, "tes <em>ordonnances</em><br>à la main"),
                                          (4.0, 4.75, "au cabinet,"), (4.75, 5.9, "donne-moi<br><em>10 secondes</em>,"), (5.9, 6.7, "je te montre"), (6.7, 7.45, "ce qui m’a <em>sauvé</em><br>la vie.")]),
        ("scene", scene("1 · Choisissez un modèle", "<em>18 modèles</em><br>prêts", "ordonnance", "Abcès, extraction, dent de sagesse, enfant…"), 2.6, None),
        ("scene", scene("2 · DentaGest vérifie", "Patient allergique ?<br><em>Alerte</em> avant d’imprimer", "ordo-alerte", "",
                        extra='<div class="alert" style="top:1240px">⚠️ Allergie déclarée aux pénicillines : Amoxicilline 1 g (Clamoxyl)</div>'), 2.9, None),
        ("scene", scene("3 · Ou dites-le simplement", "« Fais-lui l’ordonnance<br><em>après extraction</em> »", "ia-ordo", "DentaGest IA · Premium", ia=True, fit=True), 2.9, None),
        ("scene", END, 2.7, None),
    ],
    "etudes": [
        ("pres", "61166316", 0.85, 3.55, [(0.85, 1.9, "Vous avez étudié<br><em>des années</em>"), (1.9, 3.55, "pour soigner<br>des <em>sourires</em>.")]),
        ("scene", card("Pas pour remplir<br><em>des cahiers.</em>"), 1.9, None),
        ("scene", scene("Agenda", "Vos rendez-vous,<br><em>clairs</em>", "agenda"), 1.9, None),
        ("scene", scene("Rappels", "WhatsApp<br><em>en 1 clic</em>", "rappels"), 1.9, None),
        ("scene", scene("Ordonnances", "Prêtes<br><em>en 3 touches</em>", "ordonnance"), 1.9, None),
        ("scene", scene("Caisse", "Chaque <em>dinar</em><br>suivi", "caisse"), 1.9, None),
        ("scene", END, 2.7, None),
    ],
    "rush": [
        ("pres", "bc2ac8e2", 0.0, 3.3, [(0.0, 3.3, "<em>12h00.</em><br>Salle d’attente pleine.")]),
        ("pres", "bc2ac8e2", 6.0, 10.4, [(6.0, 10.4, "Le dossier de Mme B. ?<br><em>Introuvable.</em>")]),
        ("pres", "bc2ac8e2", 11.0, 14.2, [(11.0, 14.2, "Même journée.<br><em>Avec DentaGest.</em>")]),
        ("scene", scene("Salle d’attente", "Qui attend ?<br><em>En direct.</em>", "attente"), 2.3, None),
        ("scene", scene("Dossier patient", "Chaque dossier<br><em>en 2 secondes</em>", "patient"), 2.3, None),
        ("scene", scene("Rappels", "Moins d’oublis,<br><em>1 clic</em> la veille", "rappels"), 2.3, None),
        ("scene", END, 2.7, None),
    ],
    "confreres": [
        ("pres", "7eee43d1", 0.25, 7.7, [(0.25, 1.0, "Les confrères,"), (1.0, 2.05, "arrêtez tout<br><em>2 secondes</em>."), (2.05, 3.5, "Si vous gérez encore<br>votre cabinet"),
                                         (3.5, 4.4, "sur <em>papier</em>"), (4.4, 6.35, "ou avec un logiciel qui <em>bug</em><br>dès que la connexion coupe,"), (6.35, 7.7, "regardez ce que j’utilise<br><em>maintenant</em>.")]),
        ("scene", scene("Hors connexion", "Tout le cabinet,<br><em>même sans internet</em>", "accueil",
                        extra='<div class="tag" style="left:50%;top:640px;margin-left:-150px;width:300px;text-align:center;background:#111">✈️ Hors connexion</div>'), 2.05, ("7eee43d1", 7.7, 9.75)),
        ("pres", "7eee43d1", 15.0, 15.9, [(15.0, 15.9, "Franchement,")]),
        ("scene", scene("Rappels", "Les rappels WhatsApp<br><em>en 1 clic</em>", "rappels"), 1.45, ("7eee43d1", 15.9, 17.35)),
        ("pres", "7eee43d1", 21.0, 22.2, [(21.0, 22.2, "j’ai gagné<br><em>des heures</em>.")]),
        ("scene", END, 2.7, None),
    ],
}


MUSIC_FROM_START = {"rush"}


def build(rid, shots):
    tmp = os.path.join(OUT, "_" + rid); os.makedirs(tmp, exist_ok=True)
    spec, parts, voice, t = [], [], [], 0.0
    for i, sh in enumerate(shots):
        if sh[0] == "pres":
            _, c, a, b, caps = sh
            for j, (c0, c1, html) in enumerate(caps):
                spec.append({"out": os.path.join(tmp, "p%d_%d.png" % (i, j)), "html": AI_TAG + cap(html, 300 if rid == "rush" else 1180)})
        else:
            spec.append({"out": os.path.join(tmp, "s%d.png" % i), "html": sh[1]})
    sp = os.path.join(tmp, "spec.json"); json.dump(spec, open(sp, "w"))
    subprocess.run(["node", os.path.join(HERE, "presenter_gfx.cjs"), sp], check=True, capture_output=True)
    for i, sh in enumerate(shots):
        v = os.path.join(tmp, "v%d.mp4" % i)
        if sh[0] == "pres":
            _, c, a, b, caps = sh
            ins = ["-ss", str(a), "-t", str(b - a), "-i", src(c)]
            flt = "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=%d,setsar=1[b0]" % FPS
            last = "b0"
            for j, (c0, c1, _) in enumerate(caps):
                ins += ["-i", os.path.join(tmp, "p%d_%d.png" % (i, j))]
                flt += ";[%s][%d:v]overlay=0:0:enable='between(t,%.3f,%.3f)'[b%d]" % (last, j + 1, c0 - a, c1 - a - 0.001, j + 1)
                last = "b%d" % (j + 1)
            run(ins + ["-filter_complex", flt, "-map", "[" + last + "]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", v])
            voice.append((c, a, b, t)); d = b - a
        else:
            _, html, d, aud = sh
            n = int(round(d * FPS))
            # léger zoom continu (vivant, sans à-coups) : agrandi 2x puis réduit
            run(["-loop", "1", "-framerate", str(FPS), "-t", str(d), "-i", os.path.join(tmp, "s%d.png" % i), "-vf",
                 "scale=2160:3840,zoompan=z='1+0.045*on/%d':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=%d,setsar=1" % (n, FPS),
                 "-frames:v", str(n), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", v])
            if aud:
                voice.append((aud[0], aud[1], aud[2], t))
        parts.append(v); t += d
    total = t
    lst = os.path.join(tmp, "list.txt"); open(lst, "w").write("".join("file '%s'\n" % p for p in parts))
    vid = os.path.join(tmp, "video.mp4"); run(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", vid])
    # musique : départ (drop) au premier écran de l'app
    first_scene = next((sum((s[3] - s[2]) if s[0] == "pres" else s[2] for s in shots[:k]) for k, s in enumerate(shots) if s[0] == "scene"), 0)
    if rid in MUSIC_FROM_START:  # pas de voix au début : musique pleine dès la 1re image
        first_scene = 0.3
    mus = os.path.join(tmp, "music.wav")
    subprocess.run(["node", os.path.join(HERE, "music_bed.js"), "energie", "%.2f" % (total + 0.3), "%.2f" % max(first_scene, 0.5), mus], check=True, capture_output=True)
    ins, flt, labs = ["-i", vid, "-i", mus], "", []
    for k, (c, a, b, at) in enumerate(voice):
        ins += ["-ss", str(a), "-t", str(b - a), "-i", src(c)]
        flt += "[%d:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.03,afade=t=out:st=%.3f:d=0.05,adelay=%d|%d,volume=%.1fdB[a%d];" % (k + 2, b - a - 0.05, at * 1000, at * 1000, -60 if rid in MUSIC_FROM_START else gain_db(c), k)
        labs.append("[a%d]" % k)
    flt += "%samix=inputs=%d:normalize=0,apad[vo];[vo]asplit[vo1][vo2];" % ("".join(labs), len(labs))
    flt += "[1:a]volume=0.5,afade=t=out:st=%.2f:d=0.8[mu];[mu][vo1]sidechaincompress=threshold=0.015:ratio=14:attack=15:release=400:makeup=1[duck];" % (total - 0.8)
    flt += "[duck][vo2]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:%.3f[aout]" % total
    out = os.path.join(OUT, "reel-%s.mp4" % rid)
    run(ins + ["-filter_complex", flt, "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", out])
    print(rid, "%.1fs" % total, out)


for rid, shots in REELS.items():
    if not ONLY or rid in ONLY:
        build(rid, shots)
