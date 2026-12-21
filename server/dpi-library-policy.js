'use strict';
// The same database may be connected to more than one Vercel environment.
// Each policy is isolated by deployment target and preview branch.
const TABLE='dpi_private.library_catalog_policy';
const EDITABLE_PREVIEW='feature/pwa-instalacao-20261217';
function scope(env=process.env){
 if(env.VERCEL_ENV==='production')return 'production';
 if(env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF===EDITABLE_PREVIEW)return 'preview:'+EDITABLE_PREVIEW;
 return null;
}
let sql;
async function database(){
 if(!process.env.DATABASE_URL||!scope())throw Error('Library database unavailable');
 if(!sql){const {neon}=await import('@neondatabase/serverless');sql=neon(process.env.DATABASE_URL)}
 return sql;
}
const createTable=`CREATE TABLE IF NOT EXISTS ${TABLE} (
 scope text NOT NULL,
 item_id text NOT NULL CHECK (item_id ~ '^acervo-[0-9]{2}$'),
 allowed boolean NOT NULL DEFAULT false,
 archived boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by text NOT NULL,
 PRIMARY KEY (scope,item_id),
 CHECK (NOT (allowed AND archived))
)`;
async function list(){
 const q=await database();
 // A missing table means no approvals. Other failures are never treated as approval.
 try{return await q.query('SELECT item_id,allowed,archived,updated_at FROM '+TABLE+' WHERE scope=$1',[scope()])}
 catch(e){if(e.code==='42P01')return [];throw e}
}
async function change(id,action,actor){
 const q=await database();
 // Additive setup only after an authenticated, deliberate ADM action.
 // Create + security settings + row update commit together. No other project data is modified.
 const allowed=action==='allow',archived=action==='archive';
 const result=await q.transaction([
  q.query("SELECT pg_advisory_xact_lock(681204726)"),
  q.query(createTable),
  q.query('ALTER TABLE '+TABLE+' ENABLE ROW LEVEL SECURITY'),
  q.query('REVOKE ALL ON '+TABLE+' FROM PUBLIC'),
  q.query(`INSERT INTO ${TABLE} AS existing (scope,item_id,allowed,archived,updated_by)
    VALUES ($1,$2,$3,$4,$5)
    ON CONFLICT (scope,item_id) DO UPDATE SET
    allowed=EXCLUDED.allowed,archived=EXCLUDED.archived,updated_at=now(),updated_by=EXCLUDED.updated_by
    WHERE NOT existing.archived OR $6='restore'
    RETURNING item_id,allowed,archived,updated_at`,[scope(),id,allowed,archived,actor,action])
 ]);
 return result[4][0];
}
module.exports={scope,list,change};
