// Protection contre la copie (2 déc. 2026) : l'appli servie est minifiée et ses noms internes brouillés.
// Le dépôt garde le code lisible ; deploy.py envoie build/index.html.  node tools/protect.js [in] [out]
const fs=require('fs'),path=require('path'),{minify}=require('terser');
const ROOT=path.join(__dirname,'..'),IN=process.argv[2]||path.join(ROOT,'index.html'),OUT=process.argv[3]||path.join(ROOT,'build','index.html');
const NOTE='/*! DentaGest DZ © '+new Date().getFullYear()+' — tous droits réservés. Reproduction, copie ou réutilisation du code interdites. */';
(async()=>{let h=fs.readFileSync(IN,'utf8');const parts=[];let re=/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g,m,last=0,out='',n=0,before=0,after=0;
 while((m=re.exec(h))){const attrs=m[1]||'',code=m[2];out+=h.slice(last,m.index);last=re.lastIndex;
  if(/\bsrc=/.test(attrs)||!code.trim()||/type=["']?(application\/(ld\+)?json|text\/template)/.test(attrs)){out+=m[0];continue}
  const mod=/type=["']?module/.test(attrs);
  const r=await minify(code,{module:mod,compress:{passes:1,drop_debugger:true},mangle:{toplevel:false},format:{comments:false,ascii_only:false},ecma:2020});
  if(r.code==null)throw new Error('terser a échoué sur le script '+n);
  before+=code.length;after+=r.code.length;n++;out+='<script'+attrs+'>'+(n===1?NOTE:'')+r.code+'</script>'}
 out+=h.slice(last);
 out=out.replace(/<!--(?!\[if)[\s\S]*?-->/g,'');                       // commentaires HTML
 out=out.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g,(a,at,css)=>'<style'+at+'>'+css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*\n\s*/g,'').replace(/\s{2,}/g,' ')+'</style>');
 fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,out);
 console.log('protect: '+n+' scripts, JS '+Math.round(before/1024)+' → '+Math.round(after/1024)+' Ko, page '+Math.round(h.length/1024)+' → '+Math.round(out.length/1024)+' Ko →',path.relative(ROOT,OUT))})().catch(e=>{console.error(e);process.exit(1)});
