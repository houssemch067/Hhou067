// AI Studio v2 côté serveur, avec une fausse API Google (aucun appel réel).  node dentagest-paiement/tests/v2.test.mjs
import W from '../worker.js';
const KV=new Map(),meta=new Map();
const LICENCES={async get(k,o){const v=KV.get(k);if(v==null)return null;if(o&&o.type==='arrayBuffer')return v instanceof Uint8Array?v.buffer:new TextEncoder().encode(v).buffer;return v instanceof Uint8Array?'[bin]':v},async put(k,v,o){KV.set(k,v);if(o&&o.metadata)meta.set(k,o.metadata)},async delete(k){KV.delete(k)},async list({prefix}){return {keys:[...KV.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name,metadata:meta.get(name)})),list_complete:true}}};
const calls=[];let n=0;const FAILS=new Set();
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
const GEM={async fetch(url,init){const p=new URL(url).pathname.replace('/internal/gemini/','');const body=init.body?JSON.parse(init.body):null;calls.push({p,body});
 if(p==='v1beta/interactions')return J({id:'v1_seg'+(++n)+'abcdefgh',status:'in_progress'});
 if(p.startsWith('v1beta/interactions/')&&FAILS.has(p.split('/').pop()))return J({status:'failed',steps:[]});
 if(p.startsWith('v1beta/interactions/'))return J({status:'completed',steps:[{type:'model_output',content:[{type:'video',data:btoa('MP4-'+p.split('/').pop()),mime_type:'video/mp4'}]}]});
 if(p.includes(':generateContent')){if(body.generationConfig.responseModalities)return J({candidates:[{content:{parts:[{inline_data:{mime_type:'image/png',data:'U1RBR0U='}}]}}]});
  const t=body.contents[0].parts[0].text;if(t.includes('photogrammetry'))return J({candidates:[{content:{parts:[{text:'{"leftPupil":{"x":400,"y":370},"rightPupil":{"x":600,"y":372},"eyePrivacyBox":{"yMin":330,"xMin":320,"yMax":410,"xMax":680}}'}]}}]});
  if(t.includes('Were they taken from the same camera angle'))return J({candidates:[{content:{parts:[{text:body.contents[0].parts.length===3&&body.contents[0].parts[2].inline_data.data.includes('B')?'{"same": false}':'{"same": true}'}]}}]});
  if(t.includes('fiche papier'))return J({candidates:[{content:{parts:[{text:'{"patients":[{"fullName":"Benali Yasmine","phone":"0550123456","birthDate":"","allergies":"Pénicilline","notes":"","remainingBalanceDzd":2000}]}'}]}}]});}
 return J({},404)}};
const env={LICENCES,GEM};const IMG='data:image/jpeg;base64,'+'A'.repeat(200),D='DG-TEST-0002';
const post=async(path,b)=>{const r=await W.fetch(new Request('https://pay.test'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}),env,{});return {s:r.status,j:await r.json().catch(()=>null)}};
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
KV.set('vc:'+D,'300');
const since=()=>{const k=calls.length;return ()=>calls.slice(k)};
// 1. blanchiment (2 photos, pas d'étape auto) : 1 plan, 20 crédits
let c=since(),x=await post('/vid/v2/start',{device:D,tpl:'work_whitening_gel_uv',photos:[IMG,IMG]});
ok(x.s===200&&x.j.segments===1&&x.j.credits===280,'blanchiment : 1 plan, 20 crédits');ok(c().filter(z=>z.p==='v1beta/interactions').length===1&&c().find(z=>z.p==='v1beta/interactions').body.response_format.duration==='8s','durée 8 s, 1 appel Omni');
const id1=x.j.id;
// 2. composite (étape auto) : image d'étape + 2 plans
c=since();x=await post('/vid/v2/start',{device:D,tpl:'work_composite_sculpt_cure',photos:[IMG,IMG]});
const cc=c();ok(x.j.segments===1&&!cc.some(z=>z.p.includes(':generateContent')&&z.body.generationConfig.responseModalities),'composite : plus d’étape inventée (1 plan direct)');
{const b0=cc.filter(z=>z.p==='v1beta/interactions')[0].body;ok(b0.input.length===3&&b0.input[0].type==='image'&&b0.input[1].type==='image'&&b0.input[2].type==='text'&&b0.input[2].text.includes('Raw 85mm'),'ordre du paquet : image départ, image fin, puis consigne du paquet + réalisme')}
// 3. étapes fournies par le dentiste : pas d'image générée
c=since();x=await post('/vid/v2/start',{device:D,tpl:'work_composite_sculpt_cure',photos:[IMG,IMG],stages:[IMG]});ok(x.j.segments===2&&!c().some(z=>z.p.includes(':generateContent')&&z.body.generationConfig.responseModalities),'étape du dentiste : aucune image générée');
// 4. aperçu : pas d'étape générée
c=since();x=await post('/vid/v2/start',{device:D,tpl:'work_composite_sculpt_cure',photos:[IMG,IMG],q:'draft'});ok(x.j.segments===1&&!c().some(z=>z.p.includes(':generateContent')&&z.body.generationConfig.responseModalities)&&c().find(z=>z.p==='v1beta/interactions').body.response_format.resolution==='360p','aperçu : 1 plan 360p, sans étape');
// 5. DSD Cinéma : 4 photos, 3 plans 6/8/6 s, 75 crédits
KV.set('vc:'+D,'300');c=since();x=await post('/vid/v2/start',{device:D,tpl:'flagship_dsd_cinema_transformation',photos:[IMG,IMG,IMG,IMG]});
ok(x.j.segments===3&&x.j.credits===225&&c().map(z=>z.body.response_format.duration).join()==='6s,8s,6s','DSD Cinéma : 3 plans 6/8/6 s, 75 crédits');const idF=x.j.id;
x=await post('/vid/v2/start',{device:D,tpl:'flagship_dsd_cinema_transformation',photos:[IMG,IMG]});ok(x.s===400,'DSD Cinéma exige 4 photos');
x=await post('/vid/v2/start',{device:D,tpl:'flagship_dsd_cinema_transformation',photos:[IMG,IMG,IMG,IMG],q:'fhd'});ok(x.s===402&&x.j.code==='tier','Full HD réservée Pro/VIP');
// 6. cabinet : pièce vide créée + arrivée du dentiste en option
c=since();x=await post('/vid/v2/start',{device:D,tpl:'clinic_empty_to_ready_assembly',photos:[IMG]});let ci=c().find(z=>z.p==='v1beta/interactions');
ok(x.s===200&&c().some(z=>z.p.includes(':generateContent')&&z.body.generationConfig.responseModalities)&&!ci.body.input[ci.body.input.length-1].text.includes('waving')&&!ci.body.input[ci.body.input.length-1].text.includes('wave toward'),'cabinet : pièce vide, sans dentiste par défaut');
c=since();x=await post('/vid/v2/start',{device:D,tpl:'clinic_empty_to_ready_assembly',photos:[IMG],walkin:true});ci=c().find(z=>z.p==='v1beta/interactions');ok(ci.body.input[ci.body.input.length-1].text.includes('wave'),'cabinet : dentiste qui salue si demandé');
// 7. photo seule
x=await post('/vid/v2/start',{device:D,tpl:'live_animate_smile_talk',photos:[IMG]});ok(x.s===200&&x.j.segments===1,'animer une photo : 1 plan');
// 8. modèles faits sur le téléphone refusés côté serveur
x=await post('/vid/v2/start',{device:D,tpl:'viral_5act_case_breakdown',photos:[IMG,IMG]});ok(x.s===400,'modèle sur téléphone : pas d\'appel serveur');
// 9. angles différents : caméra qui fait le lien
c=since();await post('/vid/v2/start',{device:D,tpl:'work_whitening_gel_uv',photos:[IMG,IMG],mismatched:true});ok(/smooth stabilized/i.test(c().find(z=>z.p==='v1beta/interactions').body.input[2].text),'angles différents : prompt adapté');
// 10. suivi multi-plans + fichiers par plan
x=await post('/vid/status',{device:D,id:idF});ok(x.j.status==='done'&&x.j.segments===3&&x.j.durs.join()==='6,8,6','DSD Cinéma : 3 plans prêts');
let r=await W.fetch(new Request('https://pay.test/vid/file?id='+idF+'&d='+D+'&s=1'),env,{});ok((await r.text()).startsWith('MP4-v1_seg'),'fichier du plan 2');
x=await post('/vid/status',{device:D,id:id1});ok(x.j.status==='done','1 plan prêt');
// 11. modifier avec l'IA sur une vidéo v2 à 1 plan
x=await post('/vid/refine',{device:D,id:id1,text:'Plus naturel'});ok(x.s===200,'modifier avec l\'IA (v2, 1 plan)');
// 12. repères du visage + lecture de fiche
x=await post('/vid/landmarks',{device:D,image:IMG,kind:'face'});ok(x.j.lm&&x.j.lm.eyePrivacyBox.xMin===320,'repères du visage (yeux)');
x=await post('/vid/ocr',{device:D,image:IMG});ok(x.j.patients&&x.j.patients[0].fullName==='Benali Yasmine','lecture d\'une fiche papier');
ok(!calls.some(z=>z.body&&z.body.generationConfig&&'temperature' in z.body.generationConfig),'aucun paramètre temperature envoyé');
const IMG2='data:image/jpeg;base64,'+'B'.repeat(200);c=since();await post('/vid/v2/start',{device:D,tpl:'work_laser_gum_contour',photos:[IMG,IMG2]});ok(/smooth stabilized/i.test(c().find(z=>z.p==='v1beta/interactions').body.input[2].text),'angles différents détectés automatiquement');
c=since();await post('/vid/v2/start',{device:D,tpl:'work_laser_gum_contour',photos:[IMG,IMG]});ok(!/smooth stabilized/i.test(c().find(z=>z.p==='v1beta/interactions').body.input[2].text),'même angle : caméra fixe');
// échec passager de Google : 1 relance automatique sans frais, puis remboursement si ça échoue encore
{let cr0=(await post('/vid/v2/start',{device:D,tpl:'work_laser_gum_contour',photos:[IMG,IMG]})).j;const iid0='v1_seg'+n+'abcdefgh';FAILS.add(iid0);
 let c=since();let x=await post('/vid/status',{device:D,id:cr0.id});ok(x.j.status==='run'&&c().filter(z=>z.p==='v1beta/interactions').length===1,'échec sans raison : relancé automatiquement');
 x=await post('/vid/status',{device:D,id:cr0.id});ok(x.j.status==='done','la relance donne la vidéo');
 let cr1=(await post('/vid/v2/start',{device:D,tpl:'work_laser_gum_contour',photos:[IMG,IMG]})).j;FAILS.add('v1_seg'+n+'abcdefgh');FAILS.add('v1_seg'+(n+1)+'abcdefgh');
 await post('/vid/status',{device:D,id:cr1.id});x=await post('/vid/status',{device:D,id:cr1.id});ok(x.j.status==='fail'&&x.j.credits===cr1.credits+20,'2e échec : crédits rendus, pas de 2e relance')}
console.log(fails?fails+' ÉCHEC(S)':'TOUT EST OK');process.exit(fails?1:0);
