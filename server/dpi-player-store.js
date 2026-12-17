'use strict';
const {randomBytes,createHash}=require('node:crypto');
const COOKIE='__Host-dpi_player';
const PRIVACY='2026-12-16-v1';
const enabled=()=>!!process.env.DATABASE_URL&&!!process.env.NEON_AUTH_BASE_URL;
const normalizeEmail=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?v.trim().toLowerCase():null;
// Brazilian phone numbers supplied with or without +55 share one canonical value.
const ddds=new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));
function normalizePhone(value){
 if(typeof value!=='string'||value.length>40||!/^[\d\s()+.-]+$/.test(value))return null;
 const digits=value.replace(/\D/g,'');
 const canonical=/^\d{10,11}$/.test(digits)?'55'+digits:/^55\d{10,11}$/.test(digits)?digits:null;
 return canonical&&ddds.has(canonical.slice(2,4))?canonical:null;
}
const PHONE_INDEX='dpi_players_whatsapp_unique_idx';
async function requirePhoneUniqueness(q,whatsapp){
 if(!whatsapp)return;
 const rows=await q.query("SELECT 1 FROM pg_index WHERE indexrelid=to_regclass('dpi_private."+PHONE_INDEX+"') AND indrelid='dpi_private.players'::regclass AND indisunique AND indisvalid",[]);
 if(!rows.length){const e=Error('phone uniqueness migration required');e.code='DPI_PHONE_UNIQUENESS_PENDING';throw e}
}
const states=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
function validProfile(b){
 if(!b||typeof b!=='object'||b.privacy!==true)return null;
 const name=typeof b.name==='string'?b.name.trim():'',cat=b.cat;
 if(!name||name.length>80||/[\p{Cc}\p{Cf}]/u.test(name)||!['academic','vet','dpi'].includes(cat))return null;
 let whatsapp=null,crmv=null,uf=null;
 if(b.whatsapp!==undefined&&b.whatsapp!==null&&b.whatsapp!==''){
  whatsapp=normalizePhone(b.whatsapp);
  if(!whatsapp)return null;
 }
 if(cat!=='academic'){
  crmv=typeof b.crmv==='string'?b.crmv.trim():'';
  uf=typeof b.uf==='string'?b.uf.trim().toUpperCase():'';
  if(!/^\d{1,20}$/.test(crmv)||!states.has(uf))return null;
 }
 return {name,cat,whatsapp,crmv,uf};
}
function cookieToken(req){
 const matches=String(req.headers.cookie||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(COOKIE+'='));
 if(matches.length!==1)return null;
 const t=matches[0].slice(COOKIE.length+1);
 return /^[A-Za-z0-9_-]{43}$/.test(t)?t:null;
}
const hash=t=>createHash('sha256').update(t).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
function setCookie(res,t,remember,clear=false){
 res.setHeader('Set-Cookie',COOKIE+'='+t+'; Path=/; Secure; HttpOnly; SameSite=Lax'+(clear?'; Max-Age=0':remember?'; Max-Age=2592000':''));
}
function publicProfile(row){
 return {id:row.id,name:row.nickname,cat:row.role,email:row.email,whatsapp:row.whatsapp||'',crmv:row.crmv||'',uf:row.uf||'',storageScope:'central',emailVerified:true,updatedAt:row.updated_at};
}
let sql;
async function db(){
 if(!sql){const {neon}=await import('@neondatabase/serverless');sql=neon(process.env.DATABASE_URL)}
 return sql;
}
const columns='p.id,p.nickname,p.role,p.email,p.whatsapp,p.crmv,p.uf,p.updated_at';
async function lookup(req){
 const t=cookieToken(req);if(!t||!enabled())return null;
 const q=await db();
 const rows=await q.query('UPDATE dpi_private.players p SET last_seen_at=now() FROM dpi_private.player_sessions s, neon_auth."user" u WHERE p.id=s.player_id AND u.id::text=p.auth_user_id AND lower(u.email)=p.email AND s.token_hash=decode($1,\'hex\') AND s.expires_at>now() AND s.revoked_at IS NULL AND u."emailVerified" IS TRUE AND COALESCE(u.banned,false)=false RETURNING '+columns,[hash(t)]);
 return rows[0]?publicProfile(rows[0]):null;
}
async function findIdentity(id,email){
 const q=await db(),rows=await q.query('SELECT '+columns+' FROM dpi_private.players p WHERE p.auth_user_id=$1 AND p.email=$2',[id,email]);
 return rows[0]?publicProfile(rows[0]):null;
}
async function startSession(id,remember){
 const q=await db(),t=token();
 const rows=await q.query('WITH p AS (UPDATE dpi_private.players SET last_seen_at=now() WHERE id=$1 RETURNING id), ins AS (INSERT INTO dpi_private.player_sessions(token_hash,player_id,expires_at) SELECT decode($2,\'hex\'),id,now()+($3::int*interval \'1 second\') FROM p RETURNING player_id) SELECT player_id FROM ins',[id,hash(t),remember?2592000:43200]);
 if(!rows.length)throw Error('session');
 return t;
}
async function newPending(id,email){
 const q=await db(),t=token();
 await q.query('INSERT INTO dpi_private.pending_player_sessions(token_hash,auth_user_id,email,expires_at) VALUES(decode($1,\'hex\'),$2,$3,now()+interval \'15 minutes\')',[hash(t),id,email]);
 return t;
}
async function pending(req){
 const t=cookieToken(req);if(!t)return null;
 const q=await db(),rows=await q.query('SELECT email FROM dpi_private.pending_player_sessions WHERE token_hash=decode($1,\'hex\') AND expires_at>now()',[hash(t)]);
 return rows[0]||null;
}
async function register(req,b,remember){
 const t=cookieToken(req);if(!t)return null;
 const q=await db(),newToken=token();
 await requirePhoneUniqueness(q,b.whatsapp);
 const rows=await q.query(`WITH identity AS (
  DELETE FROM dpi_private.pending_player_sessions p WHERE token_hash=decode($1,'hex') AND expires_at>now() AND EXISTS (SELECT 1 FROM neon_auth."user" u WHERE u.id::text=p.auth_user_id AND lower(u.email)=p.email AND u."emailVerified" IS TRUE AND COALESCE(u.banned,false)=false) RETURNING auth_user_id,email
 ), registered AS (
  INSERT INTO dpi_private.players(auth_user_id,email,nickname,role,whatsapp,crmv,uf,email_verified_at,privacy_version,last_seen_at)
  SELECT auth_user_id,email,$2,$3,$4,$5,$6,now(),$7,now() FROM identity
  ON CONFLICT(auth_user_id) DO UPDATE SET last_seen_at=now() WHERE dpi_private.players.email=EXCLUDED.email
  RETURNING id,nickname,role,email,whatsapp,crmv,uf,updated_at
 ), s AS (
  INSERT INTO dpi_private.player_sessions(token_hash,player_id,expires_at)
  SELECT decode($8,'hex'),id,now()+($9::int*interval '1 second') FROM registered RETURNING player_id
 )
 SELECT registered.* FROM registered JOIN s ON s.player_id=registered.id`,[hash(t),b.name,b.cat,b.whatsapp,b.crmv,b.uf,PRIVACY,hash(newToken),remember?2592000:43200]);
 return rows[0]?{profile:publicProfile(rows[0]),token:newToken}:null;
}
async function updateProfile(req,b){
 const p=await lookup(req);if(!p)return null;
 const q=await db();await requirePhoneUniqueness(q,b.whatsapp);
 const rows=await q.query('UPDATE dpi_private.players SET nickname=$2,role=$3,whatsapp=$4,crmv=$5,uf=$6,updated_at=now(),last_seen_at=now() WHERE id=$1 RETURNING id,nickname,role,email,whatsapp,crmv,uf,updated_at',[p.id,b.name,b.cat,b.whatsapp,b.crmv,b.uf]);
 return rows[0]?publicProfile(rows[0]):null;
}
async function logout(req){
 const t=cookieToken(req);if(!t)return;
 const q=await db();await q.query('WITH a AS (UPDATE dpi_private.player_sessions SET revoked_at=now() WHERE token_hash=decode($1,\'hex\') RETURNING player_id) DELETE FROM dpi_private.pending_player_sessions WHERE token_hash=decode($1,\'hex\')',[hash(t)]);
}
async function listPlayers(offset=0){
 const q=await db(),rows=await q.query('SELECT id,nickname,role,email,whatsapp,crmv,uf,created_at,last_seen_at,email_verified_at FROM dpi_private.players ORDER BY created_at DESC,id LIMIT 51 OFFSET $1',[offset]);
 return {players:rows.slice(0,50),next:rows.length>50?offset+50:null};
}
module.exports={enabled,normalizeEmail,normalizePhone,requirePhoneUniqueness,validProfile,cookieToken,setCookie,lookup,findIdentity,startSession,newPending,pending,register,updateProfile,logout,listPlayers};
