/* ---------- Croissance : parrainage et accompagnement de l'essai ---------- */
const GROW_URL='https://dentagest-dz.dentagestdz.workers.dev/decouvrir';
/* lien d'invitation reçu (…?ref=CODE) : gardé jusqu'à l'enregistrement de l'essai */
try{const r=new URLSearchParams(location.search).get('ref');if(r&&/^[0-9A-Fa-f]{6}$/.test(r))localStorage.setItem('dg_ref',r.toUpperCase())}catch(e){}
const growLs=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
async function refFetch(){if(!PAY.api||navigator.onLine===false)return null;try{const r=await fetch(PAY.api.replace(/\/$/,'')+'/ref',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:licDevice()})});if(!r.ok)return null;const j=await r.json();if(j&&j.code){growLs('dg_refcode',j.code);return j}}catch(e){}return null}
function refLink(code){return GROW_URL+'?ref='+code}
function refMsg(code){return 'Salut ! J’utilise DentaGest DZ pour mon cabinet : agenda, ordonnances, caisse et vidéos avant/après pour Instagram. Essai gratuit 7 jours ici : '+refLink(code)}
async function refSheet(){sheet('Parrainez un confrère','<p style="margin:0;color:var(--muted)">Chargement…</p>');const j=await refFetch();
 if(!j){sheet('Parrainez un confrère','<p style="margin:0">Connectez-vous à internet pour obtenir votre lien d’invitation.</p>');return}
 refRewardCheck(j);
 sheet('Parrainez un confrère','<div style="display:grid;gap:12px"><div style="font-size:40px;text-align:center">🎁</div><p style="margin:0;text-align:center"><b>1 mois offert pour vous</b> chaque fois qu’un confrère s’abonne avec votre lien. Il est ajouté automatiquement à votre abonnement.</p>'+
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center"><div class="kpi"><span>Confrères invités</span><b class="num">'+j.invited+'</b></div><div class="kpi"><span>Mois gagnés</span><b class="num">'+j.rewarded+'</b></div></div>'+
  '<label class="f">Votre lien<input type="text" id="ref_link" readonly value="'+esc(refLink(j.code))+'"></label><p style="margin:-6px 0 0;color:var(--muted);font-size:12.5px">Le confrère doit ouvrir ce lien et démarrer son essai depuis cette page.</p></div>',
  '<div style="display:grid;gap:8px;width:100%"><a class="btn pri" style="justify-content:center" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(refMsg(j.code))+'">Envoyer sur WhatsApp</a><div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="ref-copy">Copier le lien</button><button class="btn" style="flex:1" data-a="ref-share">Partager…</button></div></div>')}
/* un confrère s'est abonné : on récupère la licence prolongée */
function refRewardCheck(j){const seen=parseInt(growLs('dg_refr')||'0',10)||0;if(j&&j.rewarded>seen){growLs('dg_refr',String(j.rewarded));if(typeof payCheck==='function')payCheck(true).then(()=>toast('🎁 Un confrère s’est abonné : 1 mois offert !'))}}
setTimeout(()=>{if(growLs('dg_refcode')&&growLs('dg_refday')!==today()){growLs('dg_refday',today());refFetch().then(refRewardCheck)}},4000);
/* étapes de l'essai : une carte sur l'accueil, adaptée au jour d'essai */
function growTrialDay(){const t0=[S.config.trialStart,growLs('dg_t0')].filter(Boolean).map(x=>new Date(x).getTime()).filter(x=>x>0);if(!t0.length)return 0;return Math.floor((Date.now()-Math.min(...t0))/864e5)+1}
function growNudge(){if(typeof LIC==='undefined'||LIC.status!=='trial')return '';const d=growTrialDay(),left=LIC.daysLeft||Math.max(1,PAY.essai-d+1);let k,html;
 const wa='https://wa.me/'+PAY.whatsapp+'?text='+encodeURIComponent('Bonjour, je suis en essai sur DentaGest DZ ('+(S.config.cabinet||S.config.praticien||'')+'). Je voudrais en savoir plus sur l’offre fondateurs.');
 if(d<=2&&!growLs('dg_vid')){k='n1';html='<b>Étape 1 : votre première vidéo avant/après</b><small>2 minutes avec la prise de vue guidée, prête pour Instagram.</small><div class="row" style="margin-top:8px"><a class="btn pri sm" href="#reel">Créer ma vidéo</a></div>'}
 else if(d>=3&&d<=5){k='n3';html='<b>Astuce du jour '+d+'</b><small>Envoyez l’ordonnance en PDF au patient par WhatsApp, et ajoutez vos rendez-vous de la semaine : le rappel de la veille se fait en un clic.</small><div class="row" style="margin-top:8px"><button class="btn pri sm" data-a="ordo-new">Faire une ordonnance</button><button class="btn sm" data-a="rdv-new">Ajouter un RDV</button></div>'}
 else if(d>=6){k='n6';html='<b>Votre essai se termine '+(left<=1?'demain':'dans '+left+' jours')+'</b><small>Gardez vos patients, ordonnances et vidéos sans interruption. 30 premiers cabinets : offre fondateurs sur WhatsApp.</small><div class="row" style="margin-top:8px"><button class="btn pri sm" data-a="pay">Choisir mon abonnement</button><a class="btn sm" target="_blank" rel="noopener" href="'+wa+'">Offre fondateurs</a></div>'}
 if(!k||growLs('dg_nudge_'+k+'_'+today()))return '';
 return '<div class="card" style="display:flex;gap:12px;align-items:flex-start;border:2px solid var(--line)"><div style="font-size:28px">'+(k==='n6'?'⏳':k==='n1'?'🎬':'💡')+'</div><div class="grow" style="display:grid;gap:2px">'+html+'</div><button class="iconbtn" data-a="grow-hide" data-k="'+k+'" aria-label="Masquer">'+ic('x')+'</button></div>'}
function growHome(){return growNudge()+(growLs('dg_refhide')?'':'<a class="card attlink" href="#" data-a="ref-open"><span><b>🎁 Parrainez un confrère</b><small>1 mois offert pour vous à chaque abonnement</small></span>'+ic('next')+'</a>')}
