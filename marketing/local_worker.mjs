// Le vrai Worker (dentagest-dz/server.js) exécuté en local pour les démos filmées :
// base D1 simulée avec node:sqlite en mémoire (vide, jamais la base de production).
import fs from 'node:fs';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),app=path.join(here,'..','dentagest-dz');
const SCHEMA=`CREATE TABLE cabinets (id TEXT PRIMARY KEY, seq INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, rec_salt TEXT, rec_auth TEXT, rec_wrapped TEXT);
CREATE TABLE users (id TEXT PRIMARY KEY, cabinet_id TEXT NOT NULL, login TEXT NOT NULL UNIQUE, name_enc TEXT, role TEXT NOT NULL, perms TEXT NOT NULL DEFAULT '', kdf_salt TEXT NOT NULL, auth_hash TEXT NOT NULL, wrapped TEXT NOT NULL, must_change INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE sessions (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL, cabinet_id TEXT NOT NULL, device TEXT, created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
CREATE TABLE records (cabinet_id TEXT NOT NULL, col TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL, data TEXT, deleted INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, by_user TEXT, pr TEXT, PRIMARY KEY (cabinet_id, col, id));
CREATE TABLE audit (cabinet_id TEXT NOT NULL, seq INTEGER NOT NULL, col TEXT NOT NULL, rid TEXT NOT NULL, user_id TEXT, action TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE wa_config (cabinet_id TEXT PRIMARY KEY, phone_number_id TEXT UNIQUE, display_phone TEXT, token TEXT, enabled INTEGER NOT NULL DEFAULT 0, quota INTEGER NOT NULL DEFAULT 500, profile TEXT, pubkey TEXT, updated_at INTEGER);
CREATE TABLE wa_convos (cabinet_id TEXT NOT NULL, wa_id TEXT NOT NULL, name TEXT, history TEXT, updated_at INTEGER NOT NULL, PRIMARY KEY (cabinet_id, wa_id));
CREATE TABLE wa_requests (id TEXT PRIMARY KEY, cabinet_id TEXT NOT NULL, data TEXT NOT NULL, kind TEXT, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL);
CREATE TABLE wa_usage (cabinet_id TEXT NOT NULL, month TEXT NOT NULL, convos INTEGER NOT NULL DEFAULT 0, msgs_in INTEGER NOT NULL DEFAULT 0, msgs_out INTEGER NOT NULL DEFAULT 0, tokens_in INTEGER NOT NULL DEFAULT 0, tokens_out INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cabinet_id, month));
CREATE TABLE wa_seen (msg_id TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE leads (device TEXT PRIMARY KEY, created_at INTEGER NOT NULL, wa TEXT NOT NULL, praticien TEXT, cabinet TEXT, ville TEXT, src TEXT);`;
function d1(){const db=new DatabaseSync(':memory:');db.exec(SCHEMA);
 const norm=v=>v===undefined?null:typeof v==='boolean'?(v?1:0):v;
 class St{constructor(sql,args){this.sql=sql;this.args=args||[]}
  bind(...a){return new St(this.sql,a.map(norm))}
  _s(){return db.prepare(this.sql)}
  async first(col){const r=this._s().get(...this.args);if(!r)return null;const o={...r};return col?o[col]:o}
  async all(){return {results:this._s().all(...this.args).map(r=>({...r})),success:true,meta:{}}}
  async raw(){return this._s().all(...this.args).map(r=>Object.values(r))}
  async run(){const i=this._s().run(...this.args);return {results:[],success:true,meta:{changes:Number(i.changes),last_row_id:Number(i.lastInsertRowid)}}}}
 return {prepare:sql=>new St(sql),async batch(list){db.exec('BEGIN');try{const out=[];for(const s of list)out.push(/^\s*(SELECT|WITH)/i.test(s.sql)||/RETURNING/i.test(s.sql)?await s.all():await s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}},async exec(sql){db.exec(sql)}};
}
export async function makeWorker(){
 let src=fs.readFileSync(path.join(app,'server.js'),'utf8');
 src=src.replace(/^import (\w+) from "\.\/([^"]+)";$/gm,(m,v,f)=>'const '+v+'='+JSON.stringify(fs.existsSync(path.join(app,f))?fs.readFileSync(path.join(app,f),'utf8'):(f==='app-index.html'?fs.readFileSync(path.join(app,'index.html'),'utf8'):''))+';');
 const tmp=path.join(here,'reels','.local-worker.mjs');fs.mkdirSync(path.dirname(tmp),{recursive:true});fs.writeFileSync(tmp,src);
 const mod=await import(pathToFileURL(tmp).href+'?'+Date.now());
 const env={DB:d1(),PEPPER:'demo-local-pepper',LEADS_KEY:'demo',ASSETS:{fetch:()=>new Response('',{status:404})}};
 const ctx={waitUntil(p){p&&p.catch&&p.catch(()=>{})},passThroughOnException(){}};
 return req=>mod.default.fetch(req,env,ctx);
}
