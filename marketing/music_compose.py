#!/usr/bin/env python3
"""Musique de fond « réelle » pour les Reels : composée en MIDI, jouée avec de vrais instruments échantillonnés
(FluidR3_GM, licence MIT) via fluidsynth, puis mixée/masterisée avec ffmpeg. Libre de droits, utilisable en pub.
python3 music_compose.py <suspense|lofi|quirky> <durée_s> <out.wav> [--drop 8.0] [--seed 1]
  suspense : tension (cordes graves, tic-tac, pulsation qui monte) → impact à --drop → résolution piano + cordes
  lofi     : piano électrique jazzy, basse, batterie swing, craquement vinyle
  quirky   : pizzicato, basson, xylophone — léger et drôle
Prérequis : apt-get install fluidsynth fluid-soundfont-gm ; pip install mido"""
import os, random, subprocess, sys, tempfile
import mido

SF = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
mood, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
DROP, SEED = arg("--drop", 8.0), arg("--seed", 1)
random.seed(SEED)
TPB = 480

class Song:
    def __init__(s, bpm):
        s.bpm = bpm; s.ev = []; s.prog = {}
    def sec(s, beats): return beats * 60.0 / s.bpm
    def beats(s, sec): return sec * s.bpm / 60.0
    def note(s, ch, pitch, start_b, len_b, vel=80):
        s.ev.append((start_b, 1, ch, pitch, max(1, min(127, int(vel)))))
        s.ev.append((start_b + len_b, 0, ch, pitch, 0))
    def chord(s, ch, pitches, start_b, len_b, vel=70, strum=0.0):
        for i, p in enumerate(pitches): s.note(ch, p, start_b + i * strum, len_b, vel)
    def cc(s, ch, ctl, val, at_b): s.ev.append((at_b, 2, ch, ctl, int(val)))
    def program(s, ch, prog): s.prog[ch] = prog
    def save(s, path):
        mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(s.bpm)))
        for ch, p in s.prog.items():
            tr.append(mido.Message("program_change", channel=ch, program=p, time=0))
            tr.append(mido.Message("control_change", channel=ch, control=91, value=50, time=0))  # réverbe
        last = 0
        for b, kind, ch, a, v in sorted(s.ev, key=lambda e: (e[0], e[1])):
            t = int(round(b * TPB)); dt = max(0, t - last); last = max(last, t)
            if kind == 2: tr.append(mido.Message("control_change", channel=ch, control=a, value=v, time=dt))
            elif kind == 1: tr.append(mido.Message("note_on", channel=ch, note=a, velocity=v, time=dt))
            else: tr.append(mido.Message("note_off", channel=ch, note=a, velocity=0, time=dt))
        mid.save(path)

def hum(x=0.03): return random.uniform(-x, x)       # léger décalage humain
def vel(v, x=8): return v + random.randint(-x, x)

def suspense():
    s = Song(96); total = s.beats(dur); drop = s.beats(DROP)
    s.program(0, 48); s.program(1, 0); s.program(2, 45); s.program(3, 47); s.program(4, 48); s.program(5, 32)
    # tension : bourdon de cordes en ré mineur qui enfle, pulsation de piano grave, tic-tac (woodblock)
    s.chord(0, [38, 45, 50], 0, drop, 55)
    for k in range(int(drop * 2)):
        b = k / 2; prog = b / max(drop, 1)
        s.cc(0, 11, 50 + 70 * prog, b)
        if k % 2 == 0: s.note(1, 26 if k % 8 < 6 else 27, b + hum(0.01), 0.45, 55 + 45 * prog)
        s.note(9, 76 if k % 2 == 0 else 77, b + hum(0.005), 0.1, 45 + 40 * prog)          # tic / tac
        if prog > 0.55: s.note(2, [62, 65, 69, 62][k % 4] + (12 if prog > 0.8 else 0), b, 0.25, 50 + 40 * prog)  # pizz qui monte
    for i in range(8):                                                                    # montée de caisse claire juste avant l'impact
        s.note(9, 38, drop - 2 + i * 0.25, 0.1, 40 + i * 9)
    # impact
    s.note(3, 38, drop, 3, 120); s.note(9, 49, drop, 2, 115); s.note(9, 36, drop, 1, 120); s.note(1, 26, drop, 3, 110)
    # résolution : piano + cordes chaleureuses, Bb – F – C – Dm → F majeur, batterie douce
    prog = [[46, 58, 62, 65], [41, 57, 60, 65], [48, 60, 64, 67], [50, 57, 62, 65]]
    b = drop + 1; i = 0
    while b < total:
        c = prog[i % 4]; s.chord(4, [p + 12 for p in c[1:]], b, 4, 72); s.note(5, c[0] - 12, b, 3.9, 90)
        for k in range(4): s.chord(1, [p + 12 for p in c[1:]], b + k + hum(), 0.95, vel(78), 0.012)
        for k in range(8):
            s.note(9, 42, b + k * 0.5 + hum(0.01), 0.1, vel(45 if k % 2 else 60))
            if k in (0, 5): s.note(9, 36, b + k * 0.5, 0.2, vel(80))
            if k in (2, 6): s.note(9, 38, b + k * 0.5, 0.2, vel(62))
        b += 4; i += 1
    return s

def lofi():
    s = Song(82); total = s.beats(dur)
    s.program(0, 4); s.program(1, 33); s.program(2, 11)
    chords = [[50, 53, 57, 60, 64], [43, 53, 55, 59, 62], [48, 52, 55, 59, 62], [45, 52, 55, 60, 64]]  # Dm9 G13 Cmaj9 Am7
    b = 0; i = 0
    while b < total:
        c = chords[i % 4]
        s.chord(0, c[1:], b + hum(0.04), 1.8, vel(58), 0.03); s.chord(0, c[1:], b + 2.5 + hum(0.04), 1.42, vel(50), 0.03)
        s.note(1, c[0] - 12, b, 1.5, vel(82)); s.note(1, c[0] - 12 + 7, b + 1.75, 0.5, vel(66)); s.note(1, c[0] - 12, b + 2.5, 1.42, vel(76))
        for k in range(8):
            sw = 0.08 if k % 2 else 0                                                      # swing
            s.note(9, 42, b + k * 0.5 + sw + hum(0.015), 0.1, vel(38 if k % 2 else 52))
        for kb in (0, 1.75, 2.5): s.note(9, 36, b + kb + hum(0.01), 0.2, vel(86))
        for kb in (1, 3): s.note(9, 38, b + kb + hum(0.02), 0.2, vel(60))
        if i % 2 == 1: s.note(2, random.choice([72, 74, 76, 79]), b + 3.5, 0.5, vel(40))  # petite cloche
        b += 4; i += 1
    return s

def quirky():
    s = Song(118); total = s.beats(dur)
    s.program(0, 45); s.program(1, 70); s.program(2, 13); s.program(3, 45)
    mel = [67, 0, 69, 71, 72, 0, 71, 69, 67, 0, 64, 0, 65, 67, 0, 0, 67, 0, 69, 71, 72, 74, 76, 0, 74, 72, 71, 69, 67, 0, 0, 0]
    bass = [43, 50, 47, 50, 48, 55, 52, 55, 45, 52, 48, 52, 50, 57, 54, 57]
    b = 0; i = 0
    while b < total:
        for k in range(16):
            n = mel[(i * 16 + k) % len(mel)]
            if n: s.note(0, n, b + k * 0.5 + hum(0.01), 0.3, vel(78))
        for k in range(8): s.note(1, bass[(i * 8 + k) % 16] - 12, b + k * 1.0, 0.45, vel(70))
        for k in (0, 2, 4, 6): s.chord(3, [55, 59, 62], b + k + 0.5, 0.3, vel(52))
        if i % 2 == 1: s.note(2, 84, b + 7.5, 0.4, vel(70)); s.note(2, 88, b + 7.75, 0.4, vel(70))
        for k in range(8): s.note(9, 75 if k % 2 else 76, b + k + hum(0.01), 0.1, vel(45))   # claves / woodblock
        b += 8; i += 1
    return s

song = {"suspense": suspense, "lofi": lofi, "quirky": quirky}[mood]()
with tempfile.TemporaryDirectory() as td:
    mid, raw = os.path.join(td, "m.mid"), os.path.join(td, "raw.wav")
    song.save(mid)
    subprocess.run(["fluidsynth", "-ni", "-g", "0.9", "-r", "48000", "-F", raw, SF, mid], check=True, capture_output=True)
    post = {
     "suspense": "highpass=f=30,equalizer=f=250:t=q:w=1:g=-2,aecho=0.8:0.7:40|70:0.18|0.12",
     "lofi": "lowpass=f=5200,highpass=f=40,acrusher=bits=12:mix=0.15,aecho=0.8:0.6:60:0.15",
     "quirky": "highpass=f=40,aecho=0.8:0.5:35:0.12",
    }[mood]
    args = ["ffmpeg", "-v", "error", "-y", "-i", raw]
    flt = "[0:a]%s,atrim=0:%.3f,afade=t=in:d=0.25,afade=t=out:st=%.3f:d=1.2" % (post, dur, max(0, dur - 1.2))
    if mood == "lofi":   # craquement vinyle discret
        args += ["-f", "lavfi", "-t", "%.3f" % dur, "-i", "anoisesrc=c=brown:r=48000:a=0.02"]
        flt += "[m];[1:a]highpass=f=900,lowpass=f=4000,volume=0.6[n];[m][n]amix=inputs=2:normalize=0"
    flt += ",loudnorm=I=-16:TP=-1.5:LRA=9"
    subprocess.run(args + ["-filter_complex", flt, "-ar", "48000", "-ac", "2", out], check=True)
print(out)
