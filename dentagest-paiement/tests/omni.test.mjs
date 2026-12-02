// Tests du moteur Vidéos IA (Gemini Omni) avec une fausse API Google : aucun appel réel, aucun coût.  node dentagest-paiement/tests/omni.test.mjs
import W from '../worker.js';
const KV=new Map(),meta=new Map();
const LICENCES={async get(k,o){const v=KV.get(k);if(v==null)return null;if(o&&o.type==='arrayBuffer')return v instanceof Uint8Array?v.buffer:new TextEncoder().encode(v).buffer;return v instanceof Uint8Array?'[bin]':v},
 async put(k,v,o){KV.set(k,v);if(o&&o.metadata)meta.set(k,o.metadata)},async delete(k){KV.delete(k)},
 async list({prefix}){return {keys:[...KV.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name,metadata:meta.get(name)})),list_complete:true}}};
const calls=[];let mode={create:'ok',poll:'completed',video:'inline'};
const GEM={async fetch(url,init){const u=new URL(url),p=u.pathname.replace('/internal/gemini/','');const body=init&&init.body?JSON.parse(init.body):null;calls.push({p,method:init.method,body,h:init.headers});
 const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
 if(p==='v1beta/interactions'&&init.method==='POST'){if(mode.create==='err')return J({error:{code:400,message:'bad'}},400);return J({id:'v1_'+calls.length+'abcdefgh',status:'in_progress'})}
 if(p.startsWith('v1beta/interactions/')){if(mode.poll==='run')return J({status:'in_progress'});if(mode.poll==='failed')return J({status:'failed',error:{message:'safety'}});if(mode.poll==='empty')return J({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'blocked'}]}]});
  const v=mode.video==='inline'?{type:'video',data:btoa('FAKEMP4DATA'),mime_type:'video/mp4'}:{type:'video',uri:'https://generativelanguage.googleapis.com/download/v1beta/files/abc:download?alt=media',mime_type:'video/mp4'};
  return J({status:'completed',steps:[{type:'user_input'},{type:'model_output',content:[v]}]})}
 if(p.startsWith('download/'))return new Response('URIMP4',{status:200});
 if(p.includes(':generateContent')){if(body.generationConfig.responseModalities)return J({candidates:[{content:{parts:[{inline_data:{mime_type:'image/png',data:'UE5H'}}]}}]});
  return J({candidates:[{content:{parts:[{text:'{"id":"aligner_snap_transform","treatment":"Orthodontie","why":"Gouttières visibles"}'}]}}]})}
 return J({error:'?'},404)}};
const env={LICENCES,GEM};
const IMG='data:image/jpeg;base64,'+'A'.repeat(200),D='DG-TEST-0001';
const post=async(path,b)=>{const r=await W.fetch(new Request('https://pay.test'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}),env,{});return {s:r.status,j:await r.json().catch(()=>null),r}};
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
// 1) conversion des anciens soldes : 2 vidéos -> 40 crédits
KV.set('vid:'+D,'2');let x=await post('/vid/credits',{device:D});ok(x.j.credits===40&&!KV.has('vid:'+D),'ancien solde 2 vidéos -> 40 crédits');
ok(x.j.costs.hd===20&&x.j.tier==='free'&&x.j.fhd===false,'barème et palier gratuit');
// 2) aperçu 360p : 5 crédits, requête Omni correcte
x=await post('/vid/start',{device:D,tpl:'live_natural_morph',images:[IMG,IMG],q:'draft'});ok(x.s===200&&x.j.credits===35,'aperçu 360p débite 5 crédits');
let c=calls.at(-1);ok(c.p==='v1beta/interactions'&&c.body.model==='gemini-omni-1.2-flash'&&c.body.background===true&&c.body.response_format.resolution==='360p'&&c.body.response_format.aspect_ratio==='9:16'&&c.body.response_format.duration==='6s'&&c.body.input.length===3&&c.body.input[1].type==='image'&&c.body.input[1].mime_type==='image/jpeg'&&c.h['X-DG-Internal']==='1','corps de requête Omni (modèle, 9:16, 360p, 6 s, 2 images)');
const id=x.j.id;
// 3) en cours puis terminé (vidéo inline) -> fichier servi
mode.poll='run';x=await post('/vid/status',{device:D,id});ok(x.j.status==='run','statut en cours');
mode.poll='completed';x=await post('/vid/status',{device:D,id});ok(x.j.status==='done','statut terminé');
let r=await W.fetch(new Request('https://pay.test/vid/file?id='+id+'&d='+D),env,{});ok(r.status===200&&await r.text()==='FAKEMP4DATA','vidéo téléchargeable (données inline)');
// 4) vidéo par URI Google (téléchargée via la liaison)
x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG]});const id2=x.j.id;ok(x.j.credits===15,'720p débite 20 crédits');
mode.video='uri';x=await post('/vid/status',{device:D,id:id2});r=await W.fetch(new Request('https://pay.test/vid/file?id='+id2+'&d='+D),env,{});ok(x.j.status==='done'&&await r.text()==='URIMP4','vidéo par URI téléchargée via la liaison');
// 5) crédits insuffisants
x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG]});ok(x.s===402&&x.j.code==='no_credits'&&x.j.need===20,'crédits insuffisants refusés sans débit');
// 6) échec Google -> remboursement
KV.set('vc:'+D,'100');mode.poll='failed';x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG]});const id3=x.j.id;ok(x.j.credits===80,'débit avant appel');
x=await post('/vid/status',{device:D,id:id3});ok(x.j.status==='fail'&&x.j.credits===100,'échec -> 20 crédits rendus');
mode.poll='empty';x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG]});x=await post('/vid/status',{device:D,id:x.j.id});ok(x.j.status==='fail'&&x.j.credits===100,'refus sécurité (pas de vidéo) -> remboursé');
mode.create='err';x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG]});ok(x.s===502&&x.j.credits===100,'demande refusée par Google -> remboursée tout de suite');mode.create='ok';mode.poll='completed';mode.video='inline';
// 7) 1080p et ortho réservés à Pro/VIP
x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG],q:'fhd'});ok(x.s===402&&x.j.code==='tier','1080p refusée sans pack Pro');
x=await post('/vid/start',{device:D,tpl:'ortho_arch_timelapse',images:[IMG,IMG,IMG,IMG]});ok(x.s===402&&x.j.code==='tier','ortho refusé sans pack Pro');
KV.set('vtier:'+D,JSON.stringify({t:'pro',e:'2099-01-01'}));
x=await post('/vid/start',{device:D,tpl:'avap',images:[IMG,IMG],q:'fhd'});ok(x.j.credits===65&&calls.at(-1).body.response_format.resolution==='1080p','1080p avec Pro : 35 crédits');
x=await post('/vid/start',{device:D,tpl:'ortho_arch_timelapse',images:[IMG,IMG,IMG,IMG]});c=calls.at(-1);ok(x.j.credits===35&&c.body.response_format.duration==='10s'&&c.body.input.length===5,'ortho 4 photos : 10 s, 30 crédits');
x=await post('/vid/start',{device:D,tpl:'ortho_arch_timelapse',images:[IMG,IMG]});ok(x.s===400,'ortho exige 3 à 6 photos');
// 8) modifier avec l'IA
x=await post('/vid/refine',{device:D,id,text:'Ralentis la fin'});c=calls.at(-1);ok(x.s===200&&x.j.credits===20&&c.body.previous_interaction_id&&c.body.previous_interaction_id.startsWith('v1_'),'modifier avec l\'IA : 15 crédits + previous_interaction_id');
// 9) recommandation
x=await post('/vid/recommend',{device:D,images:[IMG,IMG]});ok(x.j.id==='aligner_snap_transform'&&x.j.treatment==='Orthodontie','recommandation IA');
// 10) packs (admin) : crédits + palier
const {default:_}=await import('../worker.js');
// 11) portrait (Premium)
KV.set('endp:'+D,'2099-01-01');x=await post('/vid/photo',{device:D,image:IMG,bg:'blanc'});ok(x.s===200&&x.j.image==='data:image/png;base64,UE5H'&&x.j.left===19,'portrait studio via Gemini image');
// 12) historique
x=await post('/vid/list',{device:D});ok(x.j.videos.length>=5,'historique Mes vidéos IA');
// 13) journal des crédits
ok([...KV.keys()].filter(k=>k.startsWith('vcl:'+D)).length>=8,'journal des crédits (débits/remboursements)');
console.log(fails?fails+' ÉCHEC(S)':'TOUT EST OK');process.exit(fails?1:0);
