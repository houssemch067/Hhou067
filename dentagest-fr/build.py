#!/usr/bin/env python3
"""Build DentaGest France (dentagest-fr/) from the Algerian app (dentagest-dz/).

The French app is generated, never edited by hand: every improvement made to DentaGest DZ is carried
over to France by running this script again. Each replacement must match exactly the expected number
of times, so a change in the DZ code that breaks a rule stops the build instead of shipping a half-French app.

France differences:
  - name "DentaGest", prices in euros (29 €/mois, 290 €/an), French fees (indicative) and medicine brands
  - "N° RPPS" instead of "N° d'ordre", French phone numbers (WhatsApp +33), French demo data
  - no Arabic guide toggle, no "Cloud du cabinet" (patient data online needs an HDS-certified host in France),
    no Sourire IA (runs on the Algerian payment server)
  - subscription paid on Polar (card, Apple Pay, Google Pay); the licence key is checked by server-fr.js,
    which returns an activation code signed with the French key (public key LIC_PUB_FR below)

Usage: python3 dentagest-fr/build.py
"""
import json, os, re, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
DZ = os.path.join(HERE, "..", "dentagest-dz")
CFG = json.load(open(os.path.join(HERE, "config.json"), encoding="utf-8"))

s = open(os.path.join(DZ, "index.html"), encoding="utf-8").read()

# ---------- Snina (DZ only: BaridiMob, DA, Arabic, Cloud, DentaGest IA) ----------
_i = s.find("/* SNINA:BEGIN */"); _j = s.find("/* SNINA:END */\n", _i)
if _i < 0 or _j < 0: sys.exit("build-fr: Snina block not found")
s = s[:_i] + s[_j + len("/* SNINA:END */\n"):]

def rep(a, b, n=1):
    global s
    c = s.count(a)
    if (n == "+" and c < 1) or (n != "+" and c != n):
        sys.exit("build-fr: expected %s x %r, found %d" % (n, a[:90], c))
    s = s.replace(a, b)

def rep_block(start, end, new):
    global s
    i = s.find(start); j = s.find(end, i)
    if i < 0 or j < 0: sys.exit("build-fr: block not found: %r" % start[:60])
    s = s[:i] + new + s[j:]

# ---------- name, currency, fees ----------
rep('<b>DentaGest</b><span>DZ</span>', '<b>DentaGest</b>')
rep('DentaGest DZ', 'DentaGest', "+")
rep('Puis 2 000 DA par mois ou 20 000 DA par an.', 'Puis 29 € par mois ou 290 € par an.')
rep("const da=n=>Math.round(Number(n)||0).toLocaleString('fr-FR')", "const da=n=>(Math.round((Number(n)||0)*100)/100).toLocaleString('fr-FR',{maximumFractionDigits:2})")
rep("const fmtDA=n=>Number(n).toLocaleString('fr-FR')", "const fmtDA=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2})")
rep("+' DA';\n", "+' €';\n", 2)
rep('aria-label="Prix en DA"', 'aria-label="Prix en euros"', 2)
rep("da(s.enc).replace(' DA','')+'</b>DA encaissés", "da(s.enc).replace(' €','')+'</b>€ encaissés")
rep('min="0" inputmode="numeric" data-dv="prix"', 'min="0" step="0.01" inputmode="decimal" data-dv="prix"')
rep('min="0" inputmode="numeric" data-tf="p"', 'min="0" step="0.01" inputmode="decimal" data-tf="p"')
i = s.find("const TARIFS_DEF=["); j = s.find("];", i) + 2
s = s[:i] + "const TARIFS_DEF=" + json.dumps(CFG["tarifs"], ensure_ascii=False) + ";" + s[j:]

# ---------- identity of the practice, phone numbers, demo data ----------
rep('N° d’ordre', 'N° RPPS', "+")
rep("'16/1234'", "'10101234567'")
rep("f('tel','Téléphone du cabinet','0555 12 34 56',1,'tel')+f('ville','Ville','Alger',1)+f('adresse','Adresse','N°, rue, commune')",
    "f('tel','Téléphone du cabinet','01 23 45 67 89',1,'tel')+f('ville','Ville','Paris',1)+f('adresse','Adresse','N°, rue, code postal')")
rep(" if(n.startsWith('00213'))n='0'+n.slice(5);else if(n.startsWith('213')&&n.length===12)n='0'+n.slice(3);\n if(n.length===9&&/^[567]/.test(n))n='0'+n;\n if(n.length===10&&n[0]==='0')return {txt:/^0[567]/.test(n)?n.slice(0,4)+' '+n.slice(4,6)+' '+n.slice(6,8)+' '+n.slice(8):n.slice(0,3)+' '+n.slice(3,5)+' '+n.slice(5,7)+' '+n.slice(7),key:n};",
    " if(n.startsWith('0033'))n='0'+n.slice(4);else if(n.startsWith('33')&&n.length===11)n='0'+n.slice(2);\n if(n.length===9&&/^[1-9]/.test(n))n='0'+n;\n if(n.length===10&&n[0]==='0')return {txt:n.replace(/(\\d{2})(?=\\d)/g,'$1 '),key:n};")
rep("else if(n.startsWith('0'))n='213'+n.slice(1)", "else if(n.startsWith('0'))n='33'+n.slice(1)")
rep("'0550 12 34 56'", "'06 12 34 56 78'", "+")
rep("'0555 44 55 66'", "'06 44 55 66 77'", "+")
rep("'Baraki, Alger'", "'Lyon 3e'")
rep("'Bab Ezzouar, Alger'", "'Villeurbanne'")
rep("situés hors d’Algérie", "situés hors de France")
for a, b in [("'BENALI'", "'MARTIN'"), ("'Yasmine'", "'Camille'"), ("'MANSOURI'", "'DUBOIS'"), ("'Karim'", "'Thomas'"), ("'HADDAD'", "'LEROY'"), ("'Lina'", "'Léa'"), ("'ZERROUKI'", "'MOREAU'"), ("'Mohamed'", "'Jean'"), ("'0661 22 33 44'", "'06 22 33 44 55'"), ("'0770 98 76 54'", "'07 98 76 54 32'")]:
    rep(a, b, "+")
rep("[[a,'Obturation composite',6000,6000,t],[b,'Couronne céramo-métallique',25000,10000,addDays(t,-6)],[d,'Détartrage',4000,0,addDays(t,-2)]]",
    "[[a,'Obturation composite 2 faces',60,60,t],[b,'Couronne céramo-métallique',500,200,addDays(t,-6)],[d,'Détartrage',43.38,0,addDays(t,-2)]]")


# ---------- medicines: French brands ----------
for a, b in CFG["med_renames"]:
    rep(a, b)
rep(" ['Tramadol LP 100 mg, comprimé','1 comprimé matin et soir',J3]\n],",
    " ['Tramadol LP 100 mg, comprimé','1 comprimé matin et soir',J3],\n" + "".join(" " + json.dumps(m, ensure_ascii=False) + ",\n" for m in CFG["meds_ant"])[:-2] + "\n],")
rep(" ['Piroxicam 20 mg, gélule (Feldène)','1 gélule par jour au milieu du repas',J3]\n],",
    " ['Piroxicam 20 mg, gélule (Feldène)','1 gélule par jour au milieu du repas',J3],\n" + "".join(" " + json.dumps(m, ensure_ascii=False) + ",\n" for m in CFG["meds_ains"])[:-2] + "\n],")
rep("ains:/ibuprof|", "ains:/ibuprof|advil|nurofen|antaren|spedifen|")
rep("paracetamol:/paracetamol|doliprane|efferalgan|", "paracetamol:/paracetamol|doliprane|efferalgan|dafalgan|lamaline|izalgi|", "+")
rep("opioide:/codein|tramadol|", "opioide:/codein|tramadol|lamaline|izalgi|opium|", "+")

# ---------- no Arabic guide, no Cloud, no Sourire IA ----------
rep('<div class="seg gd-lang"><button data-a="guide-lang" data-k="fr" class="\'+(L===\'fr\'?\'on\':\'\')+\'" lang="fr">Français</button><button data-a="guide-lang" data-k="ar" class="\'+(L===\'ar\'?\'on\':\'\')+\'" lang="ar">العربية</button></div>', '<div></div>')
rep('<span lang="ar" style="font-weight:600;color:var(--muted)">· دليل الاستخدام</span>', '')
rep('<p lang="ar" dir="rtl">دليل الاستخدام متوفّر أيضًا بالعربية</p>', '<p>Agenda, rappels, ordonnances, caisse, Studio : tout en 12 étapes.</p>')
rep('<button class="btn" data-a="guide-open" data-k="ar" lang="ar">بالعربية</button>', '')
rep('<button class="btn" data-a="guide-open" data-k="ar" lang="ar">فتح بالعربية</button>', '')
rep("const GD={i:0,lang:'fr'};", "const GD={i:0,lang:'fr'};GUIDE.splice(GUIDE.findIndex(g=>g.fr&&g.fr.t==='Travailler à plusieurs'),1);")
rep("  if(!on())return '<div class=\"card cl-card\"><h2>Cloud du cabinet", "  return '';if(!on())return '<div class=\"card cl-card\"><h2>Cloud du cabinet")
rep("if(f)f.insertAdjacentHTML('afterend','<button class=\"btn ob-join\"", "if(0&&f)f.insertAdjacentHTML('afterend','<button class=\"btn ob-join\"")
rep("'<a class=\"card attlink\" href=\"#sourire\"><span><b>Sourire IA <span class=\"sr-prem\">PREMIUM</span></b><small>Montrez au patient son futur sourire à partir d’une photo</small></span>'+ic('next')+'</a>'+", "")
rep("+t('data-a=\"go\" data-h=\"sourire\"','sourire','Sourire IA <span class=\"sr-prem\">PREMIUM</span>','Aperçu du futur sourire du patient')", "")

# ---------- subscription: Polar ----------
i = s.find("const PAY={api:"); j = s.find("\n", i)
s = s[:i] + "const PAY={api:'',checkout:" + json.dumps(CFG["checkout"]) + ",prix:{m:29,y:290},essai:7,limit:3};" + s[j:]
i = s.find("const LIC_PUB={"); j = s.find("\n", i)
s = s[:i] + "const LIC_PUB=" + json.dumps(CFG["lic_pub"]) + ";" + s[j:]
i = s.find("const PLANS={"); j = s.find("\n", i)
s = s[:i] + "const PLANS={m:{nom:'Mensuel',duree:'1 mois',unite:'mois'},y:{nom:'Annuel',duree:'12 mois',unite:'an',badge:'2 mois offerts'}};" + s[j:]
rep(" licBar();\n}\nconst licLocked=", " licBar();lsAuto();\n}\nconst licLocked=")
rep_block("/* ---------- Abonnement : carte (Chargily) ou virement BaridiMob ---------- */", "/* ---------- Actions ---------- */",
        open(os.path.join(HERE, "pay-fr.js"), encoding="utf-8").read())
rep(" 'pay-card'(){payCard()", " 'pay-ls'(){payLs()},\n 'pay-key'(){payKey(($('#pay_key')||{}).value)},\n 'pay-card'(){payCard()")

# ---------- leftovers check ----------
for w in ["DentaGest DZ", "Prix en DA", "'213'"]:
    if w in s: sys.exit("build-fr: leftover %r" % w)

out = os.path.join(HERE, "index.html")
open(out, "w", encoding="utf-8").write(s)

# ---------- static files and pages ----------
pub = os.path.join(HERE, "public")
if os.path.isdir(pub): shutil.rmtree(pub)
shutil.copytree(os.path.join(DZ, "public"), pub, ignore=shutil.ignore_patterns("_*"))
shutil.copy(out, os.path.join(pub, "index.html"))
m = json.load(open(os.path.join(pub, "manifest.webmanifest"), encoding="utf-8")); m["name"] = "DentaGest"
json.dump(m, open(os.path.join(pub, "manifest.webmanifest"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
sw = open(os.path.join(pub, "sw.js"), encoding="utf-8").read().replace("DentaGest DZ", "DentaGest France").replace("const V='dg-", "const V='dgfr-")
open(os.path.join(pub, "sw.js"), "w", encoding="utf-8").write(sw)
inst = open(os.path.join(DZ, "installer-android.html"), encoding="utf-8").read().replace("DentaGest DZ", "DentaGest").replace("dentagest-dz.dentagestdz.workers.dev", CFG["host"])
open(os.path.join(HERE, "installer-android.html"), "w", encoding="utf-8").write(inst)
print("built", out, len(s), "bytes")
