/* ---------- Guide photo avant / après (Studio) ---------- */
function rlShotSVG(k){
 const mouth=(cx,cy,s)=>'<g transform="translate('+cx+' '+cy+') scale('+s+')"><path d="M-46 0 Q0 -26 46 0 Q0 34 -46 0Z" fill="#B85B62"/><path d="M-36 -2 Q0 -18 36 -2 L34 6 Q0 -6 -34 6Z" fill="#fff"/><path d="M-32 8 Q0 -2 32 8 L30 13 Q0 6 -30 13Z" fill="#F4F1EA"/>'+[-24,-12,0,12,24].map(x=>'<line x1="'+x+'" y1="-12" x2="'+x+'" y2="5" stroke="#d9d4ca" stroke-width="1.2"/>').join('')+'</g>';
 let inner;
 if(k==='nose')inner='<path d="M50 34 Q60 64 48 74 Q60 80 72 74 Q60 64 70 34" fill="none" stroke="#9a7a66" stroke-width="3" stroke-linecap="round"/>'+mouth(60,118,0.7);
 else if(k==='tilt')inner='<g transform="rotate(-16 60 80)">'+mouth(60,80,1)+'</g>';
 else if(k==='far')inner='<circle cx="60" cy="70" r="30" fill="#E7C3A8"/>'+mouth(60,84,0.32);
 else if(k==='dark')inner=mouth(60,80,1)+'<rect x="8" y="8" width="104" height="144" rx="10" fill="#000" opacity=".55"/>';
 else inner=mouth(60,80,1);
 return '<svg viewBox="0 0 120 160" width="96" height="128" aria-hidden="true"><rect x="2" y="2" width="116" height="156" rx="14" fill="#1b1b1d"/><rect x="8" y="8" width="104" height="144" rx="10" fill="#EBC9AE"/>'+inner+'</svg>';
}
function rlShotCard(a,b,ok,cap){return '<div style="border-radius:14px;padding:10px;background:'+(ok?'rgba(11,122,106,.10)':'rgba(200,40,50,.08)')+';border:1px solid '+(ok?'rgba(11,122,106,.35)':'rgba(200,40,50,.3)')+'"><div style="display:flex;gap:8px;justify-content:center;align-items:center">'+rlShotSVG(a)+'<span style="font-weight:800;font-size:20px;color:var(--muted)">→</span>'+rlShotSVG(b)+'</div><p style="margin:8px 0 0;text-align:center;font-weight:700;color:'+(ok?'#0B7A6A':'#B4232F')+'">'+(ok?'✓ ':'✗ ')+cap+'</p></div>'}
function rlGuide(){
 const step=(n,t,d)=>'<div style="display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start"><b style="display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ink,#0A0A0A);color:var(--bg,#fff);font-size:14px">'+n+'</b><div><b>'+t+'</b><div style="color:var(--muted);font-size:13.5px;margin-top:2px">'+d+'</div></div></div>';
 sheet('Guide photo avant / après','<div style="display:grid;gap:14px">'+
  '<p style="margin:0;color:var(--muted)">Les vidéos superposent la photo avant et la photo après. Plus les deux photos se ressemblent (cadrage, angle, lumière), plus la transformation est nette.</p>'+
  '<button class="btn primary" data-a="rl-cam" data-k="before" style="width:100%">📸 Utiliser la prise de vue guidée</button><p style="margin:-6px 0 0;color:var(--muted);font-size:13px">La caméra intégrée vous guide en direct (distance, centrage, inclinaison, lumière) et déclenche toute seule. Pour la photo après, elle reprend le cadrage de la photo avant.</p>'+rlShotCard('ok','ok',1,'Même cadrage, même distance')+
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+rlShotCard('ok','nose',0,'Cadrage différent').replace(/width="96" height="128"/g,'width="56" height="75"')+rlShotCard('ok','tilt',0,'Tête ou téléphone penché').replace(/width="96" height="128"/g,'width="56" height="75"')+rlShotCard('ok','far',0,'Trop loin').replace(/width="96" height="128"/g,'width="56" height="75"')+rlShotCard('ok','dark',0,'Lumière différente').replace(/width="96" height="128"/g,'width="56" height="75"')+'</div>'+
  step(1,'Gardez exactement le même cadrage','Même distance et même zoom pour l’avant et l’après. Les dents doivent occuper environ les 2/3 de la largeur de la photo. Ne mettez pas le nez sur une photo et pas sur l’autre.')+
  step(2,'Téléphone dans le même sens','À l’horizontale pour un gros plan du sourire, à la verticale pour un visage entier. Utilisez le même sens pour les deux photos.')+
  step(3,'De face, tête droite','Téléphone à la hauteur de la bouche, parallèle au visage. Le patient regarde l’objectif, sans pencher la tête.')+
  step(4,'Dents bien visibles','Grand sourire ou écarteurs, lèvres dégagées. Touchez l’écran sur les incisives pour faire la mise au point.')+
  step(5,'Même lumière','Même pièce, même éclairage (flash ou lumière du jour), jamais à contre-jour.')+
  step(6,'Astuce : reprenez la photo avant comme modèle','Avant de prendre la photo après, ouvrez la photo avant et reproduisez son cadrage. Si besoin, recadrez les deux photos de la même façon dans la galerie avant de les importer.')+
  '<div style="border-radius:14px;padding:12px;background:var(--soft,rgba(127,127,127,.1))"><b>Les photos ne se superposent pas ?</b><div style="color:var(--muted);font-size:13.5px;margin-top:4px">Ouvrez « Texte et réglages » puis déplacez « Photo après : décalage » et « zoom » : l’aperçu montre les deux photos superposées, faites coïncider les dents.</div></div>'+
  '</div>','<button class="btn primary" data-a="close" style="width:100%">J’ai compris</button>');
}
/* avertissement sous les photos quand l'alignement automatique échoue */
function rlWarnHTML(){const R=RL.R;if(!R||!RL.before)return '';let m='';
 if(R.noTeeth)m='Les dents ne sont pas bien détectées sur la photo avant : prenez un gros plan du sourire, de face et bien éclairé.';
 else if(RL.after&&RL.alignFail)m='Les deux photos n’ont pas pu être superposées automatiquement (cadrages trop différents).';
 if(!m)return '';
 return '<div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(214,140,20,.12);border:1px solid rgba(214,140,20,.4);font-size:13.5px"><b>⚠ '+m+'</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" data-a="rl-guide">Guide photo</button>'+(RL.after&&!R.noTeeth?'<button class="btn sm" data-a="rl-adjust">Ajuster à la main</button>':'')+'</div></div>'}
/* superposition des deux photos pendant les réglages manuels */
function rlGhost(){const c=$('#rl_cv'),R=RL.R;if(!c||!R||!RL.after||!RL.ghost||Date.now()-RL.ghost>20000)return;const x=c.getContext('2d');
 rlBase(x,'#000');const sc=Math.min(1080/R.w,1500/R.h),w=R.w*sc,h=R.h*sc,X=(1080-w)/2,Y=(1920-h)/2;x.drawImage(R.before,X,Y,w,h);x.globalAlpha=0.5;x.drawImage(R.after,X,Y,w,h);x.globalAlpha=1;
 x.font='700 40px Outfit,Arial,sans-serif';x.textAlign='center';x.fillStyle='#fff';x.fillText('Superposition avant / après',540,Y-70>80?Y-70:120);x.font='500 32px Outfit,Arial,sans-serif';x.fillStyle='rgba(255,255,255,.8)';x.fillText('Faites coïncider les dents, puis lancez l’aperçu',540,Math.min(1860,Y+h+80));
 const s=$('#rl_status');if(s)s.textContent='Mode superposition : ajustez le décalage et le zoom de la photo après.'}
