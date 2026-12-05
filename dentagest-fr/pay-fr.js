/* ---------- Abonnement (France) : paiement Polar (carte bancaire, Apple Pay, Google Pay), activation par clé de licence ----------
   1. Le dentiste paie sur la page Polar (lien PAY.checkout) ; sa clé de licence est dans l'e-mail de confirmation et son espace client.
   2. Il colle la clé ici : le serveur (/api/lic/activate) la vérifie auprès de Polar et renvoie un code
      d'activation signé pour cet appareil (même format que les codes DZ, vérifié par licVerify).
   3. Tant que l'abonnement est payé, le code est renouvelé tout seul quand l'appareil est en ligne (lsAuto). */
function payOpen(why){
 const dev=licDevice(),st=LIC.status,price=PAY.prix[PAYSEL],url=PAY.checkout[PAYSEL];
 const head=st==='active'?'<div class="pay-st ok">Abonnement actif jusqu’au <b>'+fr(LIC.until)+'</b>. Il est renouvelé automatiquement tant que l’abonnement est payé.</div>':
  st==='trial'?'<div class="pay-st">Essai gratuit : <b>'+LIC.daysLeft+' jour'+(LIC.daysLeft>1?'s':'')+'</b> restant'+(LIC.daysLeft>1?'s':'')+' (jusqu’au '+fr(LIC.until)+').</div>':
  '<div class="pay-st warn">'+(LIC.tamper?'La date de l’appareil semble incorrecte : corrigez-la, ou activez un abonnement.':(why?'Cette action nécessite un abonnement. ':'')+'L’application est en <b>lecture seule</b> : vos patients et ordonnances restent consultables et exportables.')+'</div>';
 const plans='<div class="pay-plans">'+Object.entries(PLANS).map(([k,x])=>'<button data-a="pay-plan" data-k="'+k+'" class="'+(PAYSEL===k?'on':'')+'">'+(x.badge?'<i>'+x.badge+'</i>':'')+'<b>'+x.nom+'</b><span>'+fmtDA(PAY.prix[k])+'</span><small>par '+x.unite+' · TTC</small></button>').join('')+'</div>';
 const inc='<p class="pay-note" style="margin:10px 2px 12px">Tout DentaGest est inclus : agenda, rappels WhatsApp, ordonnances, caisse, devis, statistiques et tous les modèles vidéo du Studio. Sans engagement.</p>';
 const buy=url?'<button class="btn pri pay-card" data-a="pay-ls">'+ic('caisse')+'Payer '+fmtDA(price)+' par carte</button><small class="pay-note">Paiement sécurisé par Polar : carte bancaire, Apple Pay ou Google Pay. Votre clé de licence arrive aussitôt par e-mail.</small>':
  '<button class="btn pay-card" disabled>'+ic('caisse')+'Paiement en ligne bientôt disponible</button>';
 const key='<div class="pay-bm"><p class="lbl">Déjà payé ? Activez avec votre clé de licence</p><div class="pay-code"><input type="text" id="pay_key" placeholder="Clé de licence reçue par e-mail" autocomplete="off" value="'+esc(S.config.lsKey||'')+'"><button class="btn sm pri" data-a="pay-key">Activer</button></div><small class="pay-note">Une clé fonctionne sur '+PAY.limit+' appareils (ordinateur, téléphone, tablette).</small></div>';
 sheet('Abonnement DentaGest',head+plans+inc+buy+key+'<div class="pay-dev">Code de cet appareil : <b>'+dev+'</b></div>');
}
function payLs(){const url=PAY.checkout[PAYSEL];if(!url)return;const u=url+(url.includes('?')?'&':'?')+'reference_id='+encodeURIComponent(licDevice());
 if(window.AndroidBridge&&AndroidBridge.openUrl)AndroidBridge.openUrl(u);else window.open(u,'_blank','noopener')}
function payCard(){payLs()}
async function payCheck(){return false}
/* auto : renouvellement silencieux (aucun message, aucune fenêtre) */
async function payKey(k,auto){
 k=String(k||'').trim();if(!/^[A-Za-z0-9_-]{8,100}$/.test(k)){if(!auto)toast('Clé de licence invalide : copiez-la en entier depuis l’e-mail de confirmation.');return false}
 const btn=auto?null:$('[data-a="pay-key"]');if(btn){btn.disabled=true;btn.textContent='Vérification…'}
 try{const r=await fetch('/api/lic/'+(auto&&S.config.lsInst?'refresh':'activate'),{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:k,device:licDevice(),instance:S.config.lsInst||''})}),j=await r.json().catch(()=>({}));
  if(!r.ok||!j.code){if(!auto)toast(j.error||'Activation impossible. Vérifiez la clé et la connexion internet.');return false}
  S.config.lsKey=k;if(j.instance)S.config.lsInst=j.instance;Store.saveConfig();
  if(auto){if(await licVerify(j.code)){S.config.licence=j.code;Store.saveConfig();licRefresh._ls=1;await licRefresh();licRefresh._ls=0}return true}
  return await payActivate(j.code,false)}
 catch(e){if(!auto)toast('Pas de connexion internet : réessayez dans un instant.');return false}
 finally{if(btn){btn.disabled=false;btn.textContent='Activer'}}
}
function lsAuto(){try{if(licRefresh._ls||!S.config.lsKey||navigator.onLine===false)return;if(LIC.status==='active'&&LIC.daysLeft>8)return;
 const last=Number(lsGet('dg_lsr')||0);if(Date.now()-last<6*3600e3)return;lsSet('dg_lsr',String(Date.now()));setTimeout(()=>payKey(S.config.lsKey,true),1500)}catch(e){}}
async function payActivate(code,auto){
 const o=await licVerify(code);if(!o){if(!auto)toast('Code invalide pour cet appareil.');return false}
 S.config.licence=String(code).trim();Store.saveConfig();await licRefresh();closeSheet();render();
 sheet('Merci !','<div class="pay-ok"><div class="logo"><svg class="i" viewBox="0 0 24 24"><path d="M5 12l4 4 10-10"/></svg></div><h2>Abonnement activé</h2><p>DentaGest est actif sur cet appareil. Il se renouvelle automatiquement tant que votre abonnement est payé.</p></div>','<button class="btn pri" data-a="close">Continuer</button>');return true;
}

