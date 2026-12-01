/* ========== SNINA — la petite dent qui aide (aide guidée + messages automatiques) ==========
   Sans IA, sans serveur, sans coût : tout tourne dans l'application, même hors connexion.
   Source : dentagest-dz/snina.src.js — inséré dans index.html entre les marqueurs SNINA:BEGIN / SNINA:END
   par dentagest-dz/snina_build.py (ne pas modifier le bloc à la main dans index.html). */
const SN={x:0,y:0,lang:'fr',busy:false,tour:null,open:false,sleep:false,idleT:0,lastAct:Date.now(),hidden:false};
const SN_T={
 fr:{hi:'Salam ! Je suis Snina 🦷',ask:'Qu’est-ce que vous cherchez ?',search:'Ex. : ordonnance, rappel, impayé…',none:'Je n’ai pas trouvé. Écrivez-nous, on vous répond sur WhatsApp.',
  next:'Suivant',done:'Terminé',quit:'Quitter',show:'Montre-moi',later:'Plus tard',team:'Écrire à l’équipe (WhatsApp)',hide:'Masquer Snina',back:'Retour',
  bye:'Voilà ! Touchez-moi si vous avez besoin 👍',want:'Je veux…',doit:'Fais-le pour moi',other:'Où trouver… ? (toutes les questions)',miss:'Je ne trouve pas ce bouton sur cet écran. ',step:'Étape',all:'Toutes les questions',wake:'Je suis là !'},
 ar:{hi:'السلام عليكم! أنا سنينة 🦷',ask:'عن ماذا تبحث؟',search:'مثال: وصفة، تذكير، دفع…',none:'لم أجد الجواب. راسلنا وسنرد عليك عبر واتساب.',
  next:'التالي',done:'تمّ',quit:'خروج',show:'أرِني',later:'لاحقًا',team:'راسل الفريق (واتساب)',hide:'إخفاء سنينة',back:'رجوع',
  bye:'ها هو! المسني إذا احتجت مساعدة 👍',want:'أريد…',doit:'افعلها عني',other:'أين أجد… ؟ (كل الأسئلة)',miss:'لا أجد هذا الزر في هذه الشاشة. ',step:'الخطوة',all:'كل الأسئلة',wake:'أنا هنا!'}};
/* Rubriques et questions. Étape : h = écran, pre = préparation, sel = élément à montrer, fr/ar = ce que dit Snina.
   k = mots-clés de recherche (français, darija, arabe). */
const SN_CAT=[['patients','Patients','المرضى'],['agenda','Agenda','المواعيد'],['ordonnances','Ordonnances','الوصفات'],['caisse','Caisse & devis','الصندوق'],['reel','Studio','الاستوديو'],['cabinet','Cabinet','العيادة'],['parametres','Données & réglages','البيانات'],['abonnement','Abonnement','الاشتراك']];
const snFirstPat=()=>{const p=S.patients.find(x=>!x.ex)||S.patients[0];if(p){ui.patient=p.id;render()}};
const snNoPat=()=>{if(ui.patient){ui.patient=null;render()}};
const SN_HELP=[
 {id:'pat-add',c:'patients',fr:'Ajouter un patient',ar:'إضافة مريض',k:'patient nouveau fiche creer ajouter mrid mrida مريض ملف',
  s:[{h:'patients',pre:snNoPat,sel:'[data-a="pat-new"]',fr:'Touchez « Patient » : nom, téléphone, antécédents et allergies. Le dossier est prêt en 30 secondes.',ar:'المس «Patient»: الاسم، الهاتف، السوابق والحساسية. الملف جاهز في 30 ثانية.'}]},
 {id:'pat-find',c:'patients',fr:'Retrouver un patient',ar:'البحث عن مريض',k:'chercher trouver recherche nom telephone n9alab بحث',
  s:[{h:'patients',pre:snNoPat,sel:'#pq',fr:'Tapez le nom ou le numéro de téléphone ici, la liste se filtre tout de suite.',ar:'اكتب الاسم أو رقم الهاتف هنا، وتظهر النتيجة فورًا.'}]},
 {id:'chart',c:'patients',fr:'Noter un soin sur le schéma dentaire',ar:'تسجيل علاج على مخطط الأسنان',k:'schema dentaire dent carie soin couronne extraction constat sna snan سن أسنان مخطط',
  s:[{h:'patients',pre:snFirstPat,sel:'[data-a="tooth"]',fr:'Dans le dossier du patient, touchez une dent : carie, soin, couronne, extraction… Choisissez les faces, c’est enregistré.',ar:'في ملف المريض، المس سنًّا: تسوّس، علاج، تاج، قلع… اختر الأوجه ويُحفظ مباشرة.'}]},
 {id:'allergy',c:'patients',fr:'Ajouter une allergie ou un antécédent',ar:'إضافة حساسية أو سوابق',k:'allergie antecedent diabete penicilline alerte medical حساسية',
  s:[{h:'patients',pre:snFirstPat,sel:'[data-a="pat-edit"]',fr:'Touchez « Modifier » : cochez les allergies et écrivez les antécédents. Une alerte s’affichera sur les ordonnances.',ar:'المس «Modifier»: حدّد الحساسية واكتب السوابق. سيظهر تنبيه في الوصفات.'}]},
 {id:'note',c:'patients',fr:'Écrire une note clinique',ar:'كتابة ملاحظة سريرية',k:'note clinique observation compte rendu dictee ملاحظة',
  s:[{h:'patients',pre:snFirstPat,sel:'[data-a="note"]',fr:'« Note clinique » rassemble le dossier en un texte prêt à copier.',ar:'«Note clinique» يجمع الملف في نص جاهز للنسخ.'}]},
 {id:'import',c:'patients',fr:'Importer mes patients d’un autre logiciel',ar:'استيراد مرضاي من برنامج آخر',k:'importer excel csv ancien logiciel liste fichier استيراد',
  s:[{h:'patients',pre:snNoPat,sel:'[data-a="imp-open"]',fr:'« Importer » accepte un fichier Excel ou CSV de votre ancien logiciel.',ar:'«Importer» يقبل ملف Excel أو CSV من برنامجك القديم.'}]},
 {id:'rdv-add',c:'agenda',fr:'Prendre un rendez-vous',ar:'إضافة موعد',k:'rendez-vous rdv agenda planifier maw3id موعد',
  s:[{h:'agenda',sel:'[data-a="rdv-new"]',fr:'Touchez « Rendez-vous » : patient, date, heure et motif.',ar:'المس «Rendez-vous»: المريض، التاريخ، الساعة والسبب.'}]},
 {id:'rdv-week',c:'agenda',fr:'Voir un autre jour ou une autre semaine',ar:'عرض يوم أو أسبوع آخر',k:'semaine jour demain calendrier أسبوع غدا',
  s:[{h:'agenda',sel:'[data-a="day"]',fr:'Touchez un jour pour voir ses rendez-vous. Les flèches changent de semaine.',ar:'المس يومًا لترى مواعيده. الأسهم تغيّر الأسبوع.'}]},
 {id:'rdv-status',c:'agenda',fr:'Marquer un patient arrivé, au fauteuil, terminé',ar:'تغيير حالة الموعد',k:'statut arrive fauteuil termine absent confirme حالة',
  s:[{h:'agenda',sel:'[data-a="rdv-cycle"]',fr:'Touchez l’étiquette du rendez-vous pour passer à l’étape suivante : confirmé, en salle, au fauteuil, terminé.',ar:'المس حالة الموعد للانتقال إلى المرحلة التالية: مؤكَّد، في القاعة، على الكرسي، انتهى.'}]},
 {id:'rappels',c:'agenda',fr:'Envoyer les rappels WhatsApp',ar:'إرسال تذكير واتساب',k:'rappel whatsapp sms message patient oubli tadkir fakar تذكير واتساب',
  s:[{h:'agenda',sel:'[data-a="rappels"]',fr:'Touchez « Rappels ». Pour chaque patient, « Envoyer sur WhatsApp » ouvre la conversation avec le message déjà écrit : il reste à appuyer sur Envoyer.',ar:'المس «Rappels». لكل مريض، «Envoyer sur WhatsApp» يفتح المحادثة والرسالة مكتوبة: اضغط فقط على إرسال.'}]},
 {id:'rdv-edit',c:'agenda',fr:'Changer ou annuler un rendez-vous',ar:'تغيير أو إلغاء موعد',k:'modifier deplacer annuler supprimer rendez-vous rdv heure date تغيير إلغاء موعد',
  s:[{h:'agenda',sel:'[data-a="rdv-edit"]',fr:'Touchez le rendez-vous : changez la date, l’heure ou le motif, puis « Enregistrer ». « Supprimer » pour l’annuler.',ar:'المس الموعد: غيّر التاريخ أو الساعة أو السبب ثم «Enregistrer». «Supprimer» لإلغائه.'}]},
 {id:'labo',c:'patients',fr:'Suivre une prothèse chez le labo',ar:'متابعة تركيبة عند المخبر',k:'labo laboratoire prothese couronne bridge empreinte prothesiste retour مخبر تركيبة تاج',
  s:[{h:'labo',sel:'[data-a="lb-new"]',fr:'« Travail labo » : le patient, la prothèse, le laboratoire et la date de retour. Ensuite, touchez le travail pour passer à l’étape suivante : envoyé, reçu, posé. Les retards s’affichent en rouge.',ar:'«Travail labo»: المريض، التركيبة، المخبر وتاريخ العودة. ثم المس العمل للانتقال للمرحلة التالية: أُرسل، استُلم، رُكِّب. التأخير يظهر بالأحمر.'}]},
 {id:'radios',c:'patients',fr:'Garder une radio dans le dossier',ar:'حفظ صورة أشعة في الملف',k:'radio radiographie panoramique retro photo image capteur أشعة راديو صورة',
  s:[{h:'patients',pre:()=>{if(!ui.patient&&S.patients.length){ui.patient=S.patients[0].id;render()}},sel:'[data-a="rd-new"]',fr:'Dans le dossier du patient, « Radio » : prenez en photo la radio ou l’écran du capteur. Elle reste avec le patient (type, dent, date).',ar:'في ملف المريض، «Radio»: صوّر الأشعة أو شاشة الجهاز. تبقى مع المريض (النوع، السن، التاريخ).'}]},
 {id:'depenses',c:'caisse',fr:'Noter mes dépenses et voir mon bénéfice',ar:'تسجيل المصاريف ومعرفة الربح',k:'depense charge loyer salaire fourniture benefice frais مصاريف كراء أجور ربح',
  s:[{h:'caisse',sel:'[data-a="dp-new"]',fr:'« Dépense » : loyer, salaires, fournitures… La Caisse et les Statistiques affichent alors votre vrai bénéfice (le labo est compté automatiquement).',ar:'«Dépense»: الكراء، الأجور، المستلزمات… فيظهر ربحك الحقيقي في الصندوق والإحصائيات (المخبر يُحسب تلقائيًا).'}]},
 {id:'attente',c:'agenda',fr:'Gérer la salle d’attente',ar:'تسيير قاعة الانتظار',k:'salle attente arrive file ecran tv قاعة انتظار',
  s:[{h:'attente',sel:'[data-a="att-walkin"]',fr:'Ajoutez un patient sans rendez-vous ici. Les arrivées du jour s’affichent dans l’ordre.',ar:'أضف مريضًا بدون موعد من هنا. الوافدون اليوم يظهرون بالترتيب.'},
     {h:'attente',sel:'[data-a="att-tv"]',fr:'« Grand écran » affiche la file sur une télé dans la salle d’attente.',ar:'«Grand écran» يعرض الدور على تلفاز في قاعة الانتظار.'}]},
 {id:'ordo-new',c:'ordonnances',fr:'Faire une ordonnance',ar:'كتابة وصفة',k:'ordonnance prescription medicament wasfa وصفة دواء',
  s:[{h:'ordonnances',sel:'[data-a="ordo-new"]',fr:'Touchez « Ordonnance », choisissez le patient puis un modèle ou vos médicaments. Imprimez ou envoyez en PDF.',ar:'المس «Ordonnance»، اختر المريض ثم نموذجًا أو أدويتك. اطبع أو أرسل PDF.'}]},
 {id:'ordo-tpl',c:'ordonnances',fr:'Utiliser un modèle d’ordonnance',ar:'استعمال نموذج وصفة',k:'modele ordonnance pret type traitement نموذج',
  s:[{h:'modeles',sel:'[data-a="tpl-use"]',fr:'18 modèles sont prêts (douleur, infection, extraction…). « Utiliser » remplit l’ordonnance en un geste.',ar:'18 نموذجًا جاهزًا (ألم، التهاب، قلع…). «Utiliser» يملأ الوصفة بلمسة.'}]},
 {id:'ordo-mine',c:'ordonnances',fr:'Créer mon propre modèle',ar:'إنشاء نموذجي الخاص',k:'mon modele personnalise habitude نموذج خاص',
  s:[{h:'modeles',sel:'[data-a="md-new"]',fr:'« Nouveau modèle » : enregistrez vos traitements habituels pour les réutiliser.',ar:'«Nouveau modèle»: احفظ علاجاتك المعتادة لإعادة استعمالها.'}]},
 {id:'med-add',c:'ordonnances',fr:'Ajouter un médicament',ar:'إضافة دواء',k:'medicament ajouter liste dawa دواء',
  s:[{h:'medicaments',sel:'[data-a="med-new"]',fr:'Ajoutez un médicament avec sa posologie : il sera proposé dans vos ordonnances.',ar:'أضف دواءً مع جرعته: سيُقترح في وصفاتك.'}]},
 {id:'ordo-perso',c:'ordonnances',fr:'Mettre mon logo et mes infos sur l’ordonnance',ar:'وضع شعاري ومعلوماتي على الوصفة',k:'logo entete en-tete personnaliser style couleur شعار',
  s:[{h:'ordonnances',sel:'[data-a="pers-open"]',fr:'« Personnaliser » : style, couleurs, logo et informations du cabinet.',ar:'«Personnaliser»: الشكل، الألوان، الشعار ومعلومات العيادة.'},
     {h:'ordonnances',sel:'[data-a="lg-open"]',fr:'Pas encore de logo ? « Créer un logo » en fait un en une minute.',ar:'ليس لديك شعار؟ «Créer un logo» يصنعه في دقيقة.'}]},
 {id:'ordo-scan',c:'ordonnances',fr:'Garder mon ordonnance papier',ar:'استعمال وصفتي الورقية',k:'papier scanner photo ordonnance ancienne ورقية',
  s:[{h:'ordonnances',sel:'[data-a="sc-open"]',fr:'Prenez en photo votre ordonnance papier : elle devient le fond de vos ordonnances.',ar:'صوّر وصفتك الورقية: تصبح خلفية وصفاتك.'}]},
 {id:'ordo-print',c:'ordonnances',fr:'Imprimer ou envoyer une ordonnance',ar:'طباعة أو إرسال وصفة',k:'imprimer envoyer partager whatsapp pdf ordonnance طباعة إرسال وصفة',
  s:[{h:'ordonnances',sel:'[data-a="ordo-open"]',fr:'Touchez l’ordonnance, puis « PDF » : imprimez-la ou partagez-la (WhatsApp, e-mail…).',ar:'المس الوصفة ثم «PDF»: اطبعها أو شاركها (واتساب، بريد…).'}]},
 {id:'cert',c:'ordonnances',fr:'Faire un certificat',ar:'تحرير شهادة',k:'certificat arret travail presence soins chahada شهادة',
  s:[{run:'create',sel:'#modal [data-a="cert-new"]',fr:'Le bouton « Créer » propose « Certificat » : arrêt de travail, présence, soins.',ar:'زر «Créer» يقترح «Certificat»: توقف عن العمل، حضور، علاج.'}]},
 {id:'pay',c:'caisse',fr:'Encaisser un paiement',ar:'تسجيل دفع',k:'paiement encaisser payer acte argent flous drahem recu دفع مال',
  s:[{h:'caisse',sel:'[data-a="pay-new"]',fr:'« Acte » : choisissez le patient, l’acte et le montant versé. Le reçu se fait tout seul.',ar:'«Acte»: اختر المريض والعمل والمبلغ المدفوع. الوصل يُنشأ تلقائيًا.'}]},
 {id:'impayes',c:'caisse',fr:'Voir les impayés',ar:'عرض المبالغ غير المدفوعة',k:'impaye reste dette credit ba9i باقي دين',
  s:[{h:'caisse',sel:'[data-a="caisse"][data-f="impayes"]',fr:'Le filtre « Impayés » montre qui vous doit encore, et combien.',ar:'فلتر «Impayés» يُظهر من بقي عليه مبلغ وكم.'}]},
 {id:'versement',c:'caisse',fr:'Paiement en plusieurs fois et reçu',ar:'الدفع على أقساط والوصل',k:'versement tranche acompte reste payer recu plusieurs fois قسط دفعة وصل',
  s:[{h:'caisse',sel:'[data-a="pay-edit"]',fr:'Touchez l’acte du patient et augmentez le « Montant versé » : le versement est daté d’aujourd’hui et le reste se met à jour. « Reçu PDF » pour le reçu.',ar:'المس عمل المريض وزد «Montant versé»: الدفعة تُؤرَّخ اليوم ويتحدّث الباقي. «Reçu PDF» للوصل.'}]},
 {id:'tarifs',c:'caisse',fr:'Changer mes prix (tarifs)',ar:'تغيير أسعاري',k:'tarif prix cout acte modifier changer سعر أسعار تسعيرة',
  s:[{h:'parametres',sel:'[data-a="tarif-open"]',fr:'« Modifier » : mettez le prix de chaque acte. Vos devis, la Caisse et les factures se remplissent avec ces prix.',ar:'«Modifier»: ضع سعر كل عمل. التقديرات والصندوق والفواتير تُملأ بهذه الأسعار.'}]},
 {id:'facture',c:'caisse',fr:'Faire une facture pour l’assurance',ar:'إعداد فاتورة للتأمين',k:'facture assurance cnas casnos mutuelle remboursement فاتورة تأمين تعويض',
  s:[{h:'caisse',sel:'[data-a="fac-new"]',fr:'« Facture » : cochez les actes du patient. Le PDF porte l’organisme, le N° d’assuré et la somme en lettres.',ar:'«Facture»: اختر أعمال المريض. الـPDF يحمل الهيئة ورقم المؤمَّن والمبلغ بالحروف.'}]},
 {id:'devis',c:'caisse',fr:'Faire un devis',ar:'إعداد تقدير التكاليف',k:'devis plan traitement prix tarif pdf تقدير سعر',
  s:[{h:'caisse',sel:'[data-a="dv-new"]',fr:'« Devis » : un plan de traitement chiffré, en PDF. Il peut partir du schéma dentaire du patient.',ar:'«Devis»: خطة علاج بالأسعار في PDF، ويمكن إنشاؤها من مخطط أسنان المريض.'}]},
 {id:'stats',c:'caisse',fr:'Voir mes statistiques',ar:'عرض الإحصائيات',k:'statistique chiffre recette mois annee bilan إحصائيات',
  s:[{h:'stats',sel:'[data-a="stp"]',fr:'Choisissez la période : ce mois, 12 mois ou l’année. Recettes et activité du cabinet.',ar:'اختر الفترة: هذا الشهر، 12 شهرًا أو السنة. المداخيل ونشاط العيادة.'}]},
 {id:'video',c:'reel',fr:'Faire une vidéo avant/après',ar:'صنع فيديو قبل/بعد',k:'video avant apres reel instagram sourire studio فيديو',
  s:[{h:'reel',sel:'[data-a="rl-open"]',fr:'Choisissez un modèle, ajoutez la photo avant et la photo après, puis enregistrez la vidéo pour Instagram.',ar:'اختر نموذجًا، أضف صورة قبل وصورة بعد، ثم سجّل الفيديو لإنستغرام.'}]},
 {id:'photo',c:'reel',fr:'Faire une image avant/après ou un filigrane',ar:'صورة قبل/بعد أو علامة مائية',k:'photo image filigrane logo carrousel صورة',
  s:[{h:'photo',sel:'[data-a="ph-tool"]',fr:'Studio photo : avant/après en image, ou votre logo en filigrane sur vos photos.',ar:'استوديو الصور: قبل/بعد في صورة، أو شعارك كعلامة مائية.'}]},
 {id:'cloud',c:'cabinet',fr:'Travailler à plusieurs dentistes',ar:'العمل بعدة أطباء',k:'cabinet cloud plusieurs dentiste associe assistante equipe synchroniser عيادة فريق',
  s:[{h:'parametres',sel:'[data-a="cl-create"],[data-a="cl-team"]',fr:'Le Cloud du cabinet : le titulaire voit tout, chaque dentiste voit son agenda et sa caisse, les assistantes ont des droits réglables.',ar:'Cloud du cabinet: صاحب العيادة يرى كل شيء، كل طبيب يرى مواعيده وصندوقه، وللمساعدات صلاحيات قابلة للضبط.'}]},
 {id:'cloud-join',c:'cabinet',fr:'Rejoindre le cabinet d’un confrère',ar:'الانضمام إلى عيادة زميل',k:'rejoindre identifiant confrere invitation انضمام',
  s:[{h:'parametres',sel:'[data-a="cl-login"]',fr:'Le titulaire vous donne un identifiant : entrez-le ici.',ar:'صاحب العيادة يعطيك معرّفًا: أدخله هنا.'}]},
 {id:'cabinet-info',c:'parametres',fr:'Remplir les infos du cabinet',ar:'معلومات العيادة',k:'nom adresse telephone cabinet info entete parametres معلومات',
  s:[{h:'parametres',sel:'[data-a="cfg-save"]',fr:'Nom, adresse, téléphone : remplissez au-dessus puis « Enregistrer ». Ils apparaissent sur vos documents.',ar:'الاسم، العنوان، الهاتف: املأها ثم «Enregistrer». تظهر في وثائقك.'}]},
 {id:'backup',c:'parametres',fr:'Sauvegarder mes données',ar:'حفظ نسخة من بياناتي',k:'sauvegarde backup exporter securite perdre نسخة حفظ',
  s:[{h:'parametres',sel:'[data-a="backup"]',fr:'« Exporter une sauvegarde » crée un fichier avec tous vos patients. Gardez-en une copie de temps en temps.',ar:'«Exporter une sauvegarde» ينشئ ملفًا فيه كل مرضاك. احتفظ بنسخة من حين لآخر.'}]},
 {id:'phone',c:'parametres',fr:'Changer de téléphone sans rien perdre',ar:'تغيير الهاتف دون فقدان شيء',k:'nouveau telephone changer transferer perdu portable hatf هاتف جديد',
  s:[{h:'parametres',sel:'[data-a="backup"]',fr:'Sur l’ancien téléphone : « Exporter une sauvegarde ».',ar:'في الهاتف القديم: «Exporter une sauvegarde».'},
     {h:'patients',pre:snNoPat,sel:'[data-a="imp-open"]',fr:'Sur le nouveau : Patients › « Importer », puis choisissez le fichier de sauvegarde.',ar:'في الهاتف الجديد: Patients › «Importer»، ثم اختر ملف النسخة.'}]},
 {id:'look',c:'parametres',fr:'Mode sombre ou autre couleur',ar:'الوضع الداكن أو لون آخر',k:'sombre nuit couleur theme apparence لون داكن',
  s:[{h:'parametres',sel:'[data-a="look-mode"]',fr:'Clair, sombre ou automatique, et la couleur de votre choix juste en dessous.',ar:'فاتح، داكن أو تلقائي، واللون الذي تريده تحته مباشرة.'}]},
 {id:'guide',c:'parametres',fr:'Revoir le guide (français ou arabe)',ar:'إعادة مشاهدة الدليل',k:'guide tutoriel aide arabe دليل',
  s:[{h:'parametres',sel:'[data-a="guide-open"]',fr:'Le guide en 13 étapes, en français ou en arabe.',ar:'الدليل في 13 خطوة، بالفرنسية أو العربية.'}]},
 {id:'sub',c:'abonnement',fr:'M’abonner et payer',ar:'الاشتراك والدفع',k:'abonnement payer baridimob prix tarif essai licence khlas اشتراك دفع سعر',
  s:[{h:'parametres',sel:'[data-a="pay"]',fr:'« S’abonner » : choisissez l’offre et payez par virement BaridiMob. Activation en moins d’une heure.',ar:'«S’abonner»: اختر العرض وادفع بتحويل BaridiMob. التفعيل في أقل من ساعة.'}]},
 {id:'premium',c:'abonnement',fr:'C’est quoi Premium et DentaGest IA ?',ar:'ما هو Premium و DentaGest IA؟',k:'premium ia intelligence artificielle assistant vocal ذكاء',
  s:[{h:'reel',sel:'[data-a="ai-open"]',fr:'Premium ajoute DentaGest IA : vous parlez, il prend les RDV, prépare les rappels, rédige les ordonnances avec alerte allergie, enregistre les paiements et fait vos vidéos. Et tous les modèles du Studio.',ar:'Premium يضيف DentaGest IA: تتكلم فيأخذ المواعيد، يحضّر التذكيرات، يكتب الوصفات مع تنبيه الحساسية، يسجّل المدفوعات ويصنع فيديوهاتك. وكل نماذج الاستوديو.'}]},
 {id:'create',c:'abonnement',fr:'Où trouver tout le reste ?',ar:'أين أجد باقي الأشياء؟',k:'creer plus menu tout bouton ajouter caisse statistiques',
  s:[{sel:'#nav [data-a="create"]',fr:'Le bouton « Créer » au milieu ouvre tout : rendez-vous, patient, ordonnance, paiement, devis, certificat, caisse, statistiques, paramètres.',ar:'زر «Créer» في الوسط يفتح كل شيء: موعد، مريض، وصفة، دفع، تقدير، شهادة، صندوق، إحصائيات، إعدادات.'}]}
];
/* Tâches « 1 touche » (pour ceux qui trouvent l'appli compliquée) : Snina ouvre directement le bon écran */
const SN_DO=[
 {ic:'calplus',fr:'Rendez-vous',ar:'موعد جديد',a:'rdv-new'},
 {ic:'userplus',fr:'Nouveau patient',ar:'مريض جديد',a:'pat-new'},
 {ic:'ordonnances',fr:'Ordonnance',ar:'وصفة',a:'ordo-new'},
 {ic:'caisse',fr:'Encaisser',ar:'تسجيل دفع',a:'pay-new'},
 {ic:'wa',fr:'Rappels de demain',ar:'تذكير مرضى الغد',fn:()=>{location.hash='#agenda';setTimeout(()=>rappels(addDays(today(),1)),380)}},
 {ic:'attente',fr:'Salle d’attente',ar:'قاعة الانتظار',fn:()=>{location.hash='#attente'}},
 {ic:'due',fr:'Qui me doit ?',ar:'من لم يدفع؟',fn:()=>{location.hash='#caisse';setTimeout(()=>{try{A.caisse({f:'impayes'})}catch(e){}},380)}},
 {ic:'cert',fr:'Certificat',ar:'شهادة',a:'cert-new'},
 {ic:'devis',fr:'Devis',ar:'تقدير التكاليف',a:'dv-new'},
 {ic:'facture',fr:'Facture (assurance)',ar:'فاتورة للتأمين',a:'fac-new'},
 {ic:'labo',fr:'Travail labo',ar:'عمل للمخبر',a:'lb-new'},
 {ic:'radio',fr:'Ajouter une radio',ar:'إضافة أشعة',a:'rd-new'},
 {ic:'depense',fr:'Dépense',ar:'مصروف',a:'dp-new'},
 {ic:'plus',fr:'Patient sans RDV',ar:'مريض بدون موعد',a:'att-walkin'},
 {ic:'parametres',fr:'Mes tarifs',ar:'أسعاري',a:'tarif-open'},
 {ic:'dl',fr:'Sauvegarder',ar:'حفظ نسخة',a:'backup'}
];
function snDo(i){const d=SN_DO[i];if(!d)return;snCloseBub();snReflow();
 try{ if(d.a){ if(typeof licLocked==='function'&&licLocked()&&LIC_WRITE.has(d.a)){payOpen(true);return} A[d.a]({},null,{}) } else d.fn() }catch(e){console.warn(e)}
 snMood('happy',1500);}
/* Messages automatiques : conditions locales, au plus un toutes les 4 heures, chacun à sa période (jours). */
const snReal=()=>S.patients.filter(p=>!p.ex);
const snTomorrow=()=>{try{return aRappeler(addDays(today(),1)).filter(r=>!r.rappel)}catch(e){return []}};
const snUnpaid=()=>{try{return S.paiements.filter(x=>!x.ex&&reste(x)>0)}catch(e){return []}};
const SN_MSG=[
 {id:'expired',every:1,when:()=>LIC.status==='expired'&&!LIC.tamper,fr:()=>'Votre '+(LIC.was==='licence'?'abonnement':'essai')+' est terminé. Vos patients restent consultables ; abonnez-vous pour continuer à travailler.',ar:()=>'انتهت '+(LIC.was==='licence'?'مدة اشتراكك':'الفترة التجريبية')+'. مرضاك يبقون ظاهرين؛ اشترك لتواصل العمل.',btn:['S’abonner','اشترك'],go:()=>payOpen()},
 {id:'trial-end',every:1,when:()=>LIC.status==='trial'&&LIC.daysLeft<=2,fr:()=>'Plus que '+LIC.daysLeft+' jour'+(LIC.daysLeft>1?'s':'')+' d’essai. Pour ne rien perdre, choisissez votre offre : BaridiMob, activé en moins d’une heure.',ar:()=>'بقي '+LIC.daysLeft+' يوم من الفترة التجريبية. اختر عرضك: BaridiMob، التفعيل في أقل من ساعة.',btn:['Voir les offres','العروض'],go:()=>payOpen()},
 {id:'renew',every:1,when:()=>LIC.status==='active'&&LIC.daysLeft<=5,fr:()=>'Votre abonnement se termine le '+fr(LIC.until)+'. Pensez à le renouveler pour continuer sans interruption.',ar:()=>'ينتهي اشتراكك يوم '+fr(LIC.until)+'. جدّده لتواصل دون انقطاع.',btn:['Renouveler','تجديد'],go:()=>payOpen()},
 {id:'hello',every:9999,when:()=>true,fr:()=>'Salam ! Moi c’est Snina 🦷. Je connais DentaGest par cœur : touchez-moi et je vous emmène là où il faut.',ar:()=>'السلام عليكم! أنا سنينة 🦷. أعرف DentaGest جيدًا: المسني وسآخذك إلى المكان المناسب.',btn:['Voir ce que je sais','ماذا أعرف؟'],go:()=>snPanel(true)},
 {id:'first-pat',every:1,when:()=>!snReal().length,fr:()=>'On commence ? Ajoutez votre premier patient, je vous montre où.',ar:()=>'نبدأ؟ أضف مريضك الأول، سأريك أين.',btn:['Montre-moi','أرِني'],go:()=>snTour('pat-add')},
 {id:'first-rdv',every:2,when:()=>snReal().length&&!S.rdv.filter(r=>!r.ex).length,fr:()=>'Vos patients sont là. Prochaine étape : votre premier rendez-vous dans l’agenda.',ar:()=>'مرضاك هنا. الخطوة التالية: موعدك الأول في الأجندة.',btn:['Montre-moi','أرِني'],go:()=>snTour('rdv-add')},
 {id:'rappels',every:1,when:()=>new Date().getHours()>=15&&snTomorrow().length>0,fr:()=>{const n=snTomorrow().length;return n+' patient'+(n>1?'s':'')+' à rappeler pour demain. Un message WhatsApp suffit, il est déjà écrit.'},ar:()=>snTomorrow().length+' مريض للتذكير غدًا. رسالة واتساب تكفي، وهي مكتوبة مسبقًا.',btn:['Envoyer les rappels','إرسال التذكيرات'],go:()=>snTour('rappels')},
 {id:'labo',every:1,when:()=>typeof lbLate==='function'&&(S.labo.some(lbLate)||S.labo.some(x=>x.statut==='recu')),
  fr:()=>{const l=S.labo.filter(lbLate),r=S.labo.filter(x=>x.statut==='recu');if(l.length){const x=l[0];return 'Labo : '+x.type.toLowerCase()+' de '+pname(pat(x.patientId))+' aurait dû revenir le '+fr(x.retour)+(l.length>1?' (et '+(l.length-1)+' autre'+(l.length>2?'s':'')+')':'')+'. Je vous aide à relancer le labo ?'}return r.length+' prothèse'+(r.length>1?'s':'')+' reçue'+(r.length>1?'s':'')+' du labo, à poser. On prévient le patient ?'},
  ar:()=>{const l=S.labo.filter(lbLate),r=S.labo.filter(x=>x.statut==='recu');if(l.length){const x=l[0];return 'المخبر: تركيبة '+pname(pat(x.patientId))+' كان يجب أن تعود يوم '+fr(x.retour)+'. نُذكّر المخبر؟'}return r.length+' تركيبة وصلت من المخبر وتنتظر التركيب. نُعلم المريض؟'},
  btn:['Voir','عرض'],go:()=>{const l=S.labo.filter(lbLate),r=S.labo.filter(x=>x.statut==='recu'),x=l[0]||r[0];ui.lbf=l.length?'retard':'poser';location.hash='#labo';setTimeout(()=>{if(x)lbForm(x)},450)}},
 {id:'impayes',every:7,when:()=>snUnpaid().length>0,fr:()=>{const l=snUnpaid();return l.length+' paiement'+(l.length>1?'s':'')+' pas encore réglé'+(l.length>1?'s':'')+' : '+da(l.reduce((s,x)=>s+reste(x),0))+' au total.'},ar:()=>{const l=snUnpaid();return l.length+' دفعة غير مسدّدة: '+da(l.reduce((s,x)=>s+reste(x),0))+' في المجموع.'},btn:['Voir les impayés','عرضها'],go:()=>snTour('impayes')},
 {id:'backup',every:7,when:()=>Store.mode!=='cloud'&&snReal().length>=5&&Date.now()-Number(lsGet('dg_sn_bk')||0)>14*864e5,fr:()=>'Vos données sont sur ce téléphone. Une sauvegarde de temps en temps, et rien ne se perd.',ar:()=>'بياناتك موجودة على هذا الهاتف. احفظ نسخة من حين لآخر حتى لا تضيع.',btn:['Sauvegarder','حفظ نسخة'],go:()=>snTour('backup')},
 {id:'tip-rappel',every:9999,when:()=>LIC.status==='trial'&&LIC.daysLeft<=5&&snReal().length>0,fr:()=>'Astuce : les rappels WhatsApp réduisent les rendez-vous oubliés. Je vous montre ?',ar:()=>'نصيحة: تذكيرات واتساب تقلّل المواعيد المنسية. أريك؟',btn:['Montre-moi','أرِني'],go:()=>snTour('rappels')},
 {id:'premium',every:14,when:()=>LIC.status==='active'&&!LIC.premium,fr:()=>'Vous saviez ? Avec Premium, vous dites « rendez-vous pour Karim demain à 10 h » et DentaGest IA s’en occupe.',ar:()=>'هل تعلم؟ مع Premium تقول «موعد لكريم غدًا على العاشرة» وDentaGest IA يتكفّل بالباقي.',btn:['Découvrir','اكتشف'],go:()=>snTour('premium')}
];
const SN_SVG='<svg class="sn-svg" viewBox="0 0 100 112" aria-hidden="true"><defs><linearGradient id="snG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#DCE9F2"/></linearGradient></defs>'+
 '<g class="sn-arm sn-armL"><path d="M17 60C7 62 1 56-1 47"/><circle cx="-1.5" cy="44" r="4"/></g><g class="sn-arm sn-armR"><path d="M83 60C93 62 99 56 101 47"/><circle cx="101.5" cy="44" r="4"/></g>'+
 '<path class="sn-body" d="M50 15C38 6 17 8 13 27c-4 18 6 30 10 44 3 12 4 32 13 32s7-21 14-21 5 21 14 21 10-20 13-32c4-14 14-26 10-44C83 8 62 6 50 15z"/>'+
 '<path class="sn-shine" d="M25 25c2-6 7-9 13-9"/>'+
 '<g class="sn-eyes"><ellipse class="sn-eye" cx="38" cy="42" rx="7" ry="8.5"/><ellipse class="sn-eye" cx="62" cy="42" rx="7" ry="8.5"/><g class="sn-pup"><circle cx="38" cy="43" r="3.8"/><circle cx="62" cy="43" r="3.8"/><circle class="sn-glint" cx="39.6" cy="41" r="1.3"/><circle class="sn-glint" cx="63.6" cy="41" r="1.3"/></g></g>'+
 '<path class="sn-closed" d="M31 43q7 5 14 0M55 43q7 5 14 0"/>'+
 '<ellipse class="sn-cheek" cx="28" cy="56" rx="5" ry="3"/><ellipse class="sn-cheek" cx="72" cy="56" rx="5" ry="3"/>'+
 '<path class="sn-mouth sn-m1" d="M42 57q8 8 16 0"/><path class="sn-mouth sn-m2" d="M40 55q10 13 20 0z"/><path class="sn-mouth sn-m3" d="M45 59q5 2 10 0"/></svg>';
const SN_CSS=`
#sn{position:fixed;left:0;top:0;width:66px;height:74px;z-index:16;transform:translate(-200px,-200px);touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;will-change:transform}
#sn.tour,#sn.msg{z-index:32}
#sn .sn-in{width:100%;height:100%;animation:snBob 2.6s ease-in-out infinite;transform-origin:50% 90%;will-change:transform}
#sn .sn-face{width:100%;height:100%;transition:transform .35s}
#sn.left .sn-face{transform:scaleX(-1)}
#sn .sn-svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 6px 10px rgba(10,40,60,.28))}
#sn .sn-body{fill:url(#snG);stroke:#1F3340;stroke-width:3.2;stroke-linejoin:round}
#sn .sn-shine{fill:none;stroke:#fff;stroke-width:4;stroke-linecap:round;opacity:.9}
#sn .sn-eye{fill:#fff;stroke:#1F3340;stroke-width:2.2}
#sn .sn-pup circle{fill:#1F3340}#sn .sn-pup .sn-glint{fill:#fff}
#sn .sn-pup{transition:transform .18s ease-out}
#sn .sn-eyes{transform-origin:50% 42%;transition:transform .08s}
#sn.blink .sn-eyes{transform:scaleY(.08)}
#sn .sn-closed{fill:none;stroke:#1F3340;stroke-width:2.6;stroke-linecap:round;opacity:0}
#sn.sleep .sn-eyes{opacity:0}#sn.sleep .sn-closed{opacity:1}
#sn .sn-cheek{fill:#FF8FA3;opacity:.55}
#sn .sn-mouth{fill:none;stroke:#1F3340;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
#sn .sn-m2{fill:#7A2E3B;opacity:0}#sn .sn-m3{opacity:0}
#sn.happy .sn-m1{opacity:0}#sn.happy .sn-m2{opacity:1}
#sn.sleep .sn-m1,#sn.sleep .sn-m2{opacity:0}#sn.sleep .sn-m3{opacity:1}
#sn .sn-arm path{fill:none;stroke:#1F3340;stroke-width:4;stroke-linecap:round}#sn .sn-arm circle{fill:#fff;stroke:#1F3340;stroke-width:2.4}
#sn .sn-armR{transform-origin:83px 60px;transition:transform .3s}#sn .sn-armL{transform-origin:17px 60px}
#sn.wave .sn-armR{animation:snWave .45s ease-in-out 3}
#sn.point .sn-armR{transform:rotate(var(--arm,0deg))}
#sn.fly .sn-in{animation:none;transform:rotate(var(--tilt,0deg))}
#sn.fly .sn-armL{transform:rotate(-25deg)}#sn.fly .sn-armR{transform:rotate(25deg)}
#sn.hop .sn-in{animation:snHop .55s ease-out}
#sn.spin .sn-in{animation:snSpin .8s ease-in-out}
#sn.tuck{opacity:.6}#sn.tuck .sn-in{animation:none;transform:translateX(-28px) rotate(-14deg);transition:transform .25s}
@media (max-width:899px){body.sn-on main .wrap{padding-bottom:104px}}
#sn.peek{opacity:.85}#sn.peek .sn-in{animation:none;transform:translateX(-34px) rotate(18deg)}
#sn .sn-z{position:absolute;right:-4px;top:-8px;font:800 13px var(--f-display,system-ui);color:var(--muted,#888);opacity:0;pointer-events:none}
#sn.sleep .sn-z{animation:snZ 2.4s ease-in-out infinite}
#sn .sn-dot{position:absolute;right:2px;top:4px;width:12px;height:12px;border-radius:50%;background:#E5484D;border:2px solid var(--surface,#fff);display:none}
#sn.has-msg .sn-dot{display:block}
.sn-trail{position:fixed;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle,#fff,#9FD3FF 60%,transparent 70%);pointer-events:none;z-index:31;animation:snTrail .7s ease-out forwards}
#sn-spot{position:fixed;z-index:30;border-radius:14px;pointer-events:none;box-shadow:0 0 0 4px var(--accent,#0B7A6A),0 0 0 9999px rgba(6,14,20,.5);transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1)}
#sn-spot::after{content:'';position:absolute;inset:-4px;border-radius:17px;border:3px solid var(--accent,#0B7A6A);animation:snRing 1.4s ease-in-out infinite;will-change:transform,opacity}
#sn-bub{position:fixed;z-index:33;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;max-width:min(320px,calc(100vw - 24px));background:var(--surface,#fff);color:var(--ink,#111);border-radius:18px;padding:14px 14px 12px;box-shadow:0 14px 40px rgba(0,0,0,.28);font-size:15px;line-height:1.45;border:1px solid var(--line,#e5e5e5);animation:snPop .28s cubic-bezier(.2,1.4,.4,1)}
#sn-bub[dir=rtl]{font-family:Cairo,var(--f-body,system-ui),sans-serif}
#sn-bub .sn-h{font:800 15px var(--f-display,system-ui);margin:0 0 6px;display:flex;align-items:center;gap:8px;justify-content:space-between}
#sn-bub .sn-x{border:0;background:var(--surface2,#f3f3f3);width:30px;height:30px;border-radius:50%;font-size:16px;line-height:1;flex:none;color:inherit}
#sn-bub p{margin:0 0 10px}
#sn-bub .sn-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;align-items:center}
#sn-bub .sn-row small{margin-inline-end:auto;color:var(--muted,#777)}
#sn-bub input{width:100%;margin:4px 0 10px;font-size:16px}
#sn-bub .sn-sec{display:block;font:800 16px var(--f-display,system-ui);margin:2px 0 8px}
#sn-bub .sn-do{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px}
#sn-bub .sn-do button{min-height:64px;border:1px solid var(--line,#ddd);background:var(--surface,#fff);box-shadow:0 1px 2px rgba(0,0,0,.05);color:inherit;border-radius:16px;padding:8px;display:flex;align-items:center;gap:8px;text-align:start;font:700 15px/1.2 var(--f-body,system-ui)}
#sn-bub .sn-do button i{font-style:normal;flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--accent-soft,#eee);color:var(--accent,#111)}
#sn-bub .sn-do button i .i{width:20px;height:20px}
#sn-bub .sn-do button span{min-width:0;overflow-wrap:anywhere;hyphens:auto}
#sn-bub .sn-do button:active{transform:scale(.97)}
#sn-bub details.sn-more{margin-bottom:8px}#sn-bub details.sn-more summary{cursor:pointer;font-weight:700;padding:8px 2px;color:var(--accent,#0B7A6A)}
#sn-bub .sn-doit{font-size:15.5px}
#sn-bub .sn-cats{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
#sn-bub .sn-cats button{border:1px solid var(--line,#ddd);background:var(--surface,#fff);color:inherit;border-radius:99px;padding:5px 10px;font-size:13px;font-weight:700}
#sn-bub .sn-cats button.on{background:var(--accent,#0B7A6A);border-color:var(--accent,#0B7A6A);color:var(--accent-ink,#fff)}
#sn-bub .sn-list{flex:1 1 auto;min-height:90px;overflow:auto;display:grid;gap:4px;margin:0 -4px 8px;padding:0 4px}
#sn-bub .sn-list button{text-align:start;border:0;background:var(--surface2,#f4f4f4);color:inherit;border-radius:12px;padding:10px 12px;font-size:14.5px;font-weight:600;display:flex;gap:8px;align-items:center}
#sn-bub .sn-list button::after{content:"›";margin-inline-start:auto;opacity:.5;font-size:18px}
#sn-bub[dir=rtl] .sn-list button::after{content:"‹"}
#sn-bub .sn-foot{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;border-top:1px solid var(--line,#eee);padding-top:8px;font-size:13px}
#sn-bub .sn-foot a,#sn-bub .sn-foot button{border:0;background:none;color:var(--accent,#0B7A6A);font-weight:700;padding:4px 0;font-size:13px;text-decoration:none}
#sn-bub .sn-lang{display:flex;gap:4px}#sn-bub .sn-lang button{border:0;background:none;font-weight:700;color:var(--muted,#888);padding:2px 4px;font-size:13px}#sn-bub .sn-lang button.on{color:var(--ink,#111);text-decoration:underline}
#sn-bub .gd-ui{font-weight:700}
@keyframes snBob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-7px) rotate(2deg)}}
@keyframes snWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-38deg)}}
@keyframes snHop{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(2px) scale(1.12,.86)}55%{transform:translateY(-22px) scale(.92,1.1)}80%{transform:translateY(0) scale(1.06,.94)}100%{transform:none}}
@keyframes snSpin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
@keyframes snZ{0%{opacity:0;transform:translate(0,0) scale(.7)}30%{opacity:1}100%{opacity:0;transform:translate(10px,-18px) scale(1.1)}}
@keyframes snTrail{to{opacity:0;transform:scale(.2)}}
@keyframes snRing{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.06);opacity:.35}}
@keyframes snPop{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#sn .sn-in{animation:none}#sn-spot::after{animation:none}}
@media print{#sn,#sn-bub,#sn-spot{display:none!important}}`;
const snSleep=ms=>new Promise(r=>setTimeout(r,ms));
const snL=()=>SN.lang;
const snTx=k=>SN_T[snL()][k];
const snFill=s=>{let h=esc(s);if(snL()==='ar')h=h.replace(/«([^»]*)»/g,(_,x)=>'<bdi class="gd-ui" dir="ltr">'+x+'</bdi>');return h};
const snEl=()=>document.getElementById('sn');
function snHome(){
 const n=$('#nav'),r=n?n.getBoundingClientRect():{top:innerHeight,right:0},w=innerWidth;
 if(w>=900)return {x:Math.round(r.right+16),y:innerHeight-74-18};
 return {x:12,y:Math.round((r.top||innerHeight)-74-10)};
}
function snPlace(x,y){const e=snEl();SN.x=x;SN.y=y;e.style.transform='translate('+x+'px,'+y+'px)'}
function snMood(c,ms){const e=snEl();if(!e)return;e.classList.remove(c);void e.offsetWidth;e.classList.add(c);if(ms)setTimeout(()=>e.classList.remove(c),ms)}
/* Vol en arc, avec une petite traînée d'étincelles */
async function snFly(x,y){
 const e=snEl();x=Math.round(Math.max(6,Math.min(innerWidth-68,x)));y=Math.round(Math.max(6,Math.min(innerHeight-76,y)));
 const x0=SN.x,y0=SN.y,d=Math.hypot(x-x0,y-y0);if(d<4){snPlace(x,y);return}
 e.classList.toggle('left',x<x0);
 if(reduceMotion()){snPlace(x,y);return}
 const dur=Math.min(1200,Math.max(520,d*1.4)),lift=Math.min(140,40+d*.25),mx=(x0+x)/2,my=Math.min(y0,y)-lift;
 e.style.setProperty('--tilt',(x>x0?14:-14)+'deg');e.classList.add('fly');
 const tr=setInterval(()=>{const b=e.getBoundingClientRect(),t=document.createElement('i');t.className='sn-trail';t.style.left=(b.left+b.width/2-4+(Math.random()*10-5))+'px';t.style.top=(b.top+b.height*.75)+'px';document.body.appendChild(t);setTimeout(()=>t.remove(),720)},70);
 const k=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t;k.push({transform:'translate('+(u*u*x0+2*u*t*mx+t*t*x)+'px,'+(u*u*y0+2*u*t*my+t*t*y)+'px)'})}
 try{await e.animate(k,{duration:dur,easing:'cubic-bezier(.45,.05,.35,1)'}).finished}catch(err){}
 clearInterval(tr);snPlace(x,y);e.classList.remove('fly');snMood('hop',560);
}
function snSpot(r){let s=$('#sn-spot');if(!r){if(s)s.remove();return}if(!s){s=document.createElement('div');s.id='sn-spot';document.body.appendChild(s)}
 const p=6;Object.assign(s.style,{left:(r.left-p)+'px',top:(r.top-p)+'px',width:(r.width+2*p)+'px',height:(r.height+2*p)+'px'})}
function snBubble(html,opt){
 opt=opt||{};let b=$('#sn-bub');if(!b){b=document.createElement('div');b.id='sn-bub';b.setAttribute('role','dialog');document.body.appendChild(b)}
 b.setAttribute('dir',snL()==='ar'?'rtl':'ltr');b.setAttribute('lang',snL());b.innerHTML=html;b.style.visibility='hidden';b.style.left='0px';b.style.top='0px';
 b.style.maxHeight=opt.near?'':Math.max(260,SN.y-20)+'px';
 const bw=b.offsetWidth,bh=b.offsetHeight,W=innerWidth,H=innerHeight;
 /* zone à ne pas couvrir : Snina, et le bouton montré */
 const U={left:SN.x,top:SN.y,right:SN.x+66,bottom:SN.y+74},a=opt.avoid;
 if(a){U.left=Math.min(U.left,a.left);U.top=Math.min(U.top,a.top);U.right=Math.max(U.right,a.right);U.bottom=Math.max(U.bottom,a.bottom)}
 let top;
 if(!opt.near)top=Math.max(8,SN.y-bh-12);
 else{const up=U.top-10-bh,down=U.bottom+10,fitUp=up>=8,fitDown=down+bh<=H-8;
  top=a?(fitDown?down:fitUp?up:(U.top>H-U.bottom?Math.max(8,up):Math.min(H-bh-8,down))):(fitUp?up:fitDown?down:Math.max(8,H-bh-8))}
 let left=Math.max(12,Math.min(W-bw-12,(a?(U.left+U.right)/2:SN.x+33)-bw/2));
 Object.assign(b.style,{left:left+'px',top:top+'px',visibility:''});return b;
}
function snCloseBub(){const b=$('#sn-bub');if(b)b.remove();SN.open=false}
/* ---------- Menu d'aide ---------- */
function snItems(cat,q){
 const L=snL(),words=norm(q).split(/\s+/).filter(w=>w.length>1);
 const items=SN_HELP.filter(h=>(!cat||h.c===cat)&&(!words.length||words.every(w=>norm(h.fr+' '+h.ar+' '+h.k).includes(w))));
 return items.map(h=>'<button data-sn="go" data-k="'+h.id+'">'+esc(h[L])+'</button>').join('')||'<p>'+esc(snTx('none'))+'</p>';
}
function snPanel(fromMsg,cat,q){
 SN.open=true;snWake();const T=SN_T[snL()],L=snL();cat=cat||'';q=q||'';
 const list=snItems(cat,q);
 const wa='https://wa.me/'+PAY.whatsapp+'?text='+encodeURIComponent('Bonjour DentaGest, j’ai une question : '+(q||''));
 snBubble('<div class="sn-h"><span>'+esc(T.hi)+'</span><span class="sn-lang"><button data-sn="lang" data-k="fr" class="'+(L==='fr'?'on':'')+'">FR</button><button data-sn="lang" data-k="ar" class="'+(L==='ar'?'on':'')+'">ع</button></span><button class="sn-x" data-sn="close" aria-label="'+esc(T.quit)+'">×</button></div>'+
  '<b class="sn-sec">'+esc(T.want)+'</b><div class="sn-do">'+SN_DO.map((d,i)=>'<button data-sn="do" data-k="'+i+'"><i>'+ic(d.ic)+'</i><span>'+esc(d[L])+'</span></button>').join('')+'</div>'+
  '<details class="sn-more"'+(q||cat?' open':'')+'><summary>'+esc(T.other)+'</summary>'+
  '<input type="search" id="sn-q" placeholder="'+esc(T.search)+'" value="'+esc(q)+'" aria-label="'+esc(T.ask)+'">'+
  '<div class="sn-cats"><button data-sn="cat" data-k="" class="'+(cat?'':'on')+'">'+esc(T.all)+'</button>'+SN_CAT.map(c=>'<button data-sn="cat" data-k="'+c[0]+'" class="'+(cat===c[0]?'on':'')+'">'+esc(L==='ar'?c[2]:c[1])+'</button>').join('')+'</div>'+
  '<div class="sn-list">'+list+'</div></details><div class="sn-foot"><a href="'+wa+'" target="_blank" rel="noopener">'+esc(T.team)+'</a><button data-sn="hide">'+esc(T.hide)+'</button></div>');
 SN.cat=cat;const i=$('#sn-q');if(i){i.addEventListener('input',()=>{const l=$('#sn-bub .sn-list');if(l)l.innerHTML=snItems(SN.cat,i.value)});if(q)i.focus()}
}
/* ---------- Visite guidée : Snina vole jusqu'au bouton ---------- */
async function snWait(sel,ms){const t0=Date.now();while(Date.now()-t0<ms){const l=[...document.querySelectorAll(sel)].filter(e=>e.offsetParent||e.getClientRects().length);if(l.length)return l[0];await snSleep(90)}return null}
/* attend que le défilement soit fini : position stable sur 3 mesures */
async function snSettle(el){let last=null,same=0;const t0=Date.now();while(Date.now()-t0<1600){await snSleep(70);const r=el.getBoundingClientRect();if(last&&Math.abs(r.top-last.top)<1&&Math.abs(r.left-last.left)<1){if(++same>=3)return r}else same=0;last=r}return el.getBoundingClientRect()}
async function snTour(id){
 const h=SN_HELP.find(x=>x.id===id);if(!h)return;snCloseBub();const run={id,i:0};SN.tour=run;snEl().classList.add('tour');snEl().classList.remove('has-msg','msg');
 for(;run.i<h.s.length;){
  if(SN.tour!==run)return;const st=h.s[run.i],L=snL(),T=SN_T[L];
  if(st.h&&route()!==st.h){if($('#modal').children.length)closeSheet();location.hash='#'+st.h;await snSleep(380)}
  else if(!st.run&&$('#modal').children.length&&!st.sel.startsWith('#modal'))closeSheet();
  if(st.pre){try{st.pre()}catch(e){}await snSleep(120)}
  if(st.run&&A[st.run]){try{A[st.run]({},null,{})}catch(e){}await snSleep(380)}
  const el=await snWait(st.sel,2600);if(SN.tour!==run)return;
  let r=null;
  if(el){el.scrollIntoView({block:'center',behavior:reduceMotion()?'auto':'smooth'});r=await snSettle(el);snSpot(r);
   const W=innerWidth,cy=r.top+r.height/2-35;let x,y=cy,side;
   if(r.right+74<W){x=r.right+8;side='r'}else if(r.left-74>0){x=r.left-70;side='l'}else{x=Math.min(W-70,r.left+r.width/2-31);y=r.bottom+10>innerHeight-90?r.top-80:r.bottom+10;side='b'}
   await snFly(x,y);r=el.getBoundingClientRect();snSpot(r);const e=snEl();const ang=Math.atan2((r.top+r.height/2)-(SN.y+30),(r.left+r.width/2)-(SN.x+31))*180/Math.PI;
   const mir=side==='r'||(side==='b'&&r.left+r.width/2<SN.x+33);e.classList.toggle('left',mir);e.style.setProperty('--arm',((mir?180-ang:ang)+38)+'deg');e.classList.add('point');
   const once=()=>{el.removeEventListener('click',once);if(SN.tour===run){setTimeout(()=>{if(SN.tour===run){run.i++;snStepGo(h,run)}},650)}};el.addEventListener('click',once);run.el=el;run.once=once;
  }
  const last=run.i===h.s.length-1;
  snBubble('<div class="sn-h"><span>'+esc(h[L])+'</span><button class="sn-x" data-sn="quit" aria-label="'+esc(T.quit)+'">×</button></div><p>'+(el?'':esc(T.miss))+snFill(st[L])+'</p>'+
   '<div class="sn-row">'+(h.s.length>1?'<small>'+esc(T.step)+' '+(run.i+1)+' / '+h.s.length+'</small>':'')+(el?'<button class="btn pri sn-doit" data-sn="doit">'+esc(T.doit)+'</button>':'')+'<button class="btn" data-sn="'+(last?'quit':'next')+'">'+esc(last?T.done:T.next)+'</button></div>',{near:1,avoid:r});
  if(r)run.off={dx:SN.x-r.left,dy:SN.y-r.top};else run.off=null;
  await new Promise(res=>{run.res=res});
  if(run.el&&run.once)run.el.removeEventListener('click',run.once);
  if(SN.tour!==run)return;run.el=null;
 }
 snEnd(run);
}
function snStepGo(h,run){if(run.res){const r=run.res;run.res=null;r()}}
function snNext(){const t=SN.tour;if(!t)return;t.i++;snStepGo(null,t)}
async function snEnd(run){
 const t=run||SN.tour;if(!t||t.ended)return;t.ended=1;if(t.el&&t.once)t.el.removeEventListener('click',t.once);SN.tour=null;t.i=1e9;if(t.res)t.res();
 snSpot(null);snCloseBub();const e=snEl();e.classList.remove('point');
 const hm=snHome();await snFly(hm.x,hm.y);e.classList.remove('tour');snMood('happy',1800);snMood('wave',1400);
 if($('#modal').children.length)return;snBubble('<p style="margin:0">'+esc(snTx('bye'))+'</p>',{near:1});setTimeout(()=>{if(!SN.tour&&!SN.open){const b=$('#sn-bub');if(b&&!b.querySelector('button'))b.remove()}},2200);
}
/* ---------- Messages automatiques ---------- */
function snSeen(){try{return JSON.parse(lsGet('dg_sn_seen')||'{}')}catch(e){return {}}}
function snPick(){
 if(SN.tour||SN.open||SN.hidden)return null;if($('#onb')||$('#guide')||$('#dgi.on')||($('#modal')&&$('#modal').children.length))return null;
 if(!S.config.onboarded)return null;const last=Number(lsGet('dg_sn_last')||0);if(Date.now()-last<4*3600e3)return null;
 const seen=snSeen(),now=Date.now();
 for(const m of SN_MSG){if(seen[m.id]&&now-seen[m.id]<m.every*864e5)continue;let ok=false;try{ok=!!m.when()}catch(e){}if(ok)return m}
 return null;
}
async function snMessage(){
 const m=snPick();if(!m)return;const seen=snSeen();seen[m.id]=Date.now();lsSet('dg_sn_seen',JSON.stringify(seen));lsSet('dg_sn_last',String(Date.now()));
 const e=snEl(),L=snL();e.classList.add('msg');snWake();
 const hm=snHome();await snFly(hm.x+(innerWidth<900?Math.min(90,innerWidth/4):40),hm.y-40);snMood('wave',1400);snMood('happy',2600);
 snBubble('<div class="sn-h"><span>'+(L==='ar'?'سنينة':'Snina')+' 🦷</span><button class="sn-x" data-sn="msg-close" aria-label="'+esc(snTx('quit'))+'">×</button></div><p>'+snFill(m[L]())+'</p>'+
  '<div class="sn-row"><button class="btn" data-sn="msg-close">'+esc(snTx('later'))+'</button><button class="btn pri" data-sn="msg-go" data-k="'+m.id+'">'+esc(m.btn[L==='ar'?1:0])+'</button></div>',{near:1});
 SN.open=true;
}
async function snMsgClose(go){snCloseBub();const e=snEl();e.classList.remove('msg');const hm=snHome();if(!go)await snFly(hm.x,hm.y);else snPlace(SN.x,SN.y)}
/* ---------- Vie : clignement, regard, sommeil, petites animations ---------- */
function snWake(){SN.lastAct=Date.now();if(SN.sleep){SN.sleep=false;const e=snEl();if(e){e.classList.remove('sleep');snMood('hop',560)}}}
function snLife(){
 const e=snEl();if(!e)return;
 const blink=()=>{if(!SN.sleep){e.classList.add('blink');setTimeout(()=>e.classList.remove('blink'),130)}setTimeout(blink,2600+Math.random()*3400)};setTimeout(blink,1800);
 setInterval(()=>{if(SN.tour||SN.open||SN.hidden)return;const idle=Date.now()-SN.lastAct;
  if(idle>90e3&&!SN.sleep){SN.sleep=true;e.classList.add('sleep');return}if(SN.sleep)return;
  const r=Math.random();if(r<.25)snMood('wave',1400);else if(r<.38)snMood('spin',820);else if(r<.6)snMood('hop',560);else if(r<.75){const p=e.querySelector('.sn-pup');p.style.transform='translate('+(Math.random()*6-3)+'px,'+(Math.random()*4-2)+'px)';setTimeout(()=>p.style.transform='',900)}
 },14000);
 document.addEventListener('pointermove',ev=>{if(SN.sleep||SN.hidden)return;const p=e.querySelector('.sn-pup');if(!p)return;const dx=ev.clientX-(SN.x+31),dy=ev.clientY-(SN.y+30),d=Math.hypot(dx,dy)||1,k=Math.min(1,d/220),f=e.classList.contains('left')?-1:1;p.style.transform='translate('+(dx/d*3*k*f)+'px,'+(dy/d*2.4*k)+'px)'},{passive:true});
 document.addEventListener('pointerdown',()=>{if(SN.sleep)snWake();SN.lastAct=Date.now()},{passive:true,capture:true});
 addEventListener('hashchange',()=>{if(!SN.tour&&!SN.hidden){snMood('hop',560);if(SN.open&&!$('#sn-q'))snMsgClose()}});
}
function snReflow(){if(SN.hidden){const h=snHome();snPlace(-6,h.y);return}if(SN.tour){const t=SN.tour;if(t.el){const r=t.el.getBoundingClientRect();snSpot(r)}return}if(!SN.open){const h=snHome();snPlace(h.x,h.y)}}
function snSetHidden(v){SN.hidden=v;lsSet('dg_sn_hide',v?'1':'');document.body.classList.toggle('sn-on',!v);const e=snEl();e.classList.toggle('peek',v);snCloseBub();snReflow()}
function snClick(ev){
 const t=ev.target.closest('[data-sn]');if(!t)return;ev.preventDefault();ev.stopPropagation();const a=t.dataset.sn,k=t.dataset.k;
 if(a==='do'){snDo(+k)}else if(a==='doit'){const t=SN.tour;if(t&&t.el){const el=t.el;snEnd();setTimeout(()=>el.click(),60)}}else if(a==='go'){snTour(k)}else if(a==='cat'){snPanel(0,k,($('#sn-q')||{}).value||'')}else if(a==='lang'){SN.lang=k;lsSet('dg_sn_lang',k);snPanel(0,SN.cat||'',($('#sn-q')||{}).value||'')}
 else if(a==='close'){snCloseBub();snReflow()}else if(a==='hide'){snSetHidden(true)}else if(a==='next'){snNext()}else if(a==='quit'){snEnd()}
 else if(a==='msg-close'){snMsgClose()}else if(a==='msg-go'){const m=SN_MSG.find(x=>x.id===k);snMsgClose(true).then(()=>{snEl().classList.remove('msg');if(m)m.go();if(!SN.tour){const hm=snHome();snFly(hm.x,hm.y)}})}
}
function snBoot(){
 if(snEl())return;if(!S.config.onboarded||$('#onb')){setTimeout(snBoot,3000);return}
 const st=document.createElement('style');st.id='sn-css';st.textContent=SN_CSS;document.head.appendChild(st);
 SN.lang=lsGet('dg_sn_lang')||lsGet('dg_guide_lang')||'fr';
 const e=document.createElement('div');e.id='sn';e.setAttribute('role','button');e.setAttribute('tabindex','0');e.setAttribute('aria-label','Snina, aide DentaGest');
 e.innerHTML='<div class="sn-in"><div class="sn-face">'+SN_SVG+'</div></div><span class="sn-z">z</span><span class="sn-dot"></span>';document.body.appendChild(e);
 const h=snHome();snPlace(-80,h.y);
 const tap=ev=>{ev.preventDefault();snWake();if(SN.hidden){snSetHidden(false);snMood('happy',1500);return}if(SN.tour){snEnd();return}if(SN.open){snCloseBub();if(e.classList.contains('msg'))snMsgClose();return}snMood('hop',560);snPanel()};
 e.addEventListener('click',tap);e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')tap(ev)});
 document.addEventListener('click',snClick,true);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&(SN.tour||SN.open)){if(SN.tour)snEnd();else{snCloseBub();snReflow()}}});
 document.addEventListener('pointerdown',ev=>{if(SN.open&&!SN.tour&&!ev.target.closest('#sn-bub,#sn')){snCloseBub();if(e.classList.contains('msg'))snMsgClose()}},true);
 addEventListener('resize',()=>setTimeout(snReflow,120));const mn=$('main');if(mn)mn.addEventListener('scroll',()=>{if(!SN.tour&&!SN.open&&!SN.hidden){e.classList.add('tuck');clearTimeout(SN.tk);SN.tk=setTimeout(()=>e.classList.remove('tuck'),900)}},{passive:true});
 if(mn)mn.addEventListener('scroll',()=>{const t=SN.tour;if(t&&t.el){const r=t.el.getBoundingClientRect();snSpot(r);if(t.off&&!snEl().classList.contains('fly'))snPlace(r.left+t.off.dx,r.top+t.off.dy)}},{passive:true});
 if(A.backup){const ob=A.backup;A.backup=function(){lsSet('dg_sn_bk',String(Date.now()));return ob.apply(this,arguments)}}
 snLife();
 document.body.classList.add('sn-on');if(lsGet('dg_sn_hide')){SN.hidden=true;document.body.classList.remove('sn-on');e.classList.add('peek');snReflow()}else setTimeout(()=>snFly(h.x,h.y).then(()=>snMood('wave',1400)),400);
 setTimeout(snMessage,3500);setInterval(snMessage,60e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(snMessage,2500)});
}
/* démarrage : quand les données sont chargées */
setTimeout(function snWaitReady(){if(typeof ui!=='undefined'&&ui.ready)snBoot();else setTimeout(snWaitReady,1000)},2500);
