'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createHandler,sourceFor}=require('../api/dpi-library');
const {scope}=require('../server/dpi-library-policy');
const catalog=require('../api/dpi-library').catalog;
const {adminIdentity}=require('../server/dpi-admin-auth');
const testEnv={DPI_ADMIN_PLAYER_ID:'ADM-verified',DPI_ADMIN_TOKEN:'k'.repeat(40)};
const id=catalog[0].id, source='https://drive.google.com/file/d/fixture-file-not-real/view';
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(data){this.data=data;return this},end(){return this}});
function fixture(){
 const states=new Map();let writes=0,fail=false;
 const store={list:async()=>{if(fail)throw Error('db unavailable');return [...states.values()]},change:async(id,action)=>{writes++;const row={item_id:id,allowed:action==='allow',archived:action==='archive',updated_at:'2026-12-20'};states.set(id,row);return row}};
 const handler=createHandler({store,resolveSource:()=>source,identity:req=>adminIdentity(req,{enabled:()=>true,lookup:async()=>req.admin?{id:'ADM-verified',emailVerified:true}:{id:'ordinary',name:'ADM',emailVerified:true}},testEnv)});
 async function call({admin=false,method='GET',body,query={},headers={}}={}){
  const res=response();await handler({method,query,body,admin,headers:{origin:'https://preview.example',host:'preview.example',...headers}},res);return res;
 }
 return {call,get writes(){return writes},fail(){fail=true}};
}
test('all 19 library files have stable IDs and original URLs are server-only',()=>{
 assert.equal(catalog.length,19);assert.equal(new Set(catalog.map(r=>r.id)).size,19);
 assert.ok(catalog.every(row=>!('source' in row)));
 assert.equal(sourceFor(id,{DPI_LIBRARY_ORIGIN_MAP:JSON.stringify({[id]:source})}),source);
 assert.equal(sourceFor(id,{DPI_LIBRARY_ORIGIN_MAP:JSON.stringify({[id]:'https://evil.example/'})}),null);
 assert.equal(sourceFor(id,{}),null);
 for(const p of ['dpi-r18.1/ABRA-ESTA-PREVIA.html','dpi-r18.1/dados/banco-dpi-adicional.js','dpi-r18.1/biblioteca/biblioteca-veterinaria/artigos-cientificos-dpi.js','dpi-r18.1/biblioteca/biblioteca-veterinaria/bibliografia-dpi.json','piloto-roleta.html','dados/rodadas-aprovadas/desafio-dpi-70.json']){
  const data=fs.readFileSync(p,'utf8');assert.ok(!/https:\/\/drive\.google\.com\/file\/d\/[\w-]{15,}\/view/.test(data),p+' leaks origin ID');
 }
});
test('public catalogue defaults to all blocked; direct URL and ADM source unavailable',async()=>{
 const f=fixture(),r=await f.call();
 assert.equal(r.code,200);assert.equal(r.data.admin,false);assert.equal(r.data.items.length,19);
 assert.ok(r.data.items.every(i=>!i.allowed&&!i.archived&&!('source'in i)));
 assert.equal((await f.call({query:{action:'open',id}})).code,403);
 assert.equal((await f.call({query:{admin:'1'}})).code,401);
 assert.equal((await f.call({query:{deny:'1'}})).code,404);
});
test('only verified ADM or correct key may change a specific allowlisted file; rejects foreign origins and false attestations',async()=>{
 const f=fixture(),body={id,action:'allow',confirmNonElx:true,confirmRights:true};
 assert.equal((await f.call({method:'POST',body})).code,401);
 assert.equal((await f.call({method:'POST',admin:true,body,headers:{authorization:'Bearer '+'x'.repeat(40)}})).code,401);
 assert.equal((await f.call({method:'POST',admin:true,body,headers:{origin:'https://evil.example'}})).code,403);
 assert.equal((await f.call({method:'POST',admin:true,body:{...body,id:'unknown'}})).code,400);
 assert.equal((await f.call({method:'POST',admin:true,body:{...body,confirmRights:false}})).code,403);
 assert.equal(f.writes,0);
 const allowed=await f.call({method:'POST',body,headers:{authorization:'Bearer '+testEnv.DPI_ADMIN_TOKEN}});
 assert.equal(allowed.code,200);assert.equal(allowed.data.item.allowed,true);
 const access=await f.call({query:{action:'open',id}});
 assert.equal(access.code,302);assert.equal(access.headers.Location,source);assert.match(access.headers['Cache-Control'],/no-store/);
 assert.equal((await f.call({query:{action:'open',id:catalog[1].id}})).code,403);
});
test('archive hides and blocks, restore preserves file but resets authorization, public cannot bypass via stale link',async()=>{
 const f=fixture(),post=(action,more={})=>f.call({admin:true,method:'POST',body:{id,action,...more}});
 await post('allow',{confirmNonElx:true,confirmRights:true});
 assert.equal((await post('archive')).code,200);
 assert.equal((await f.call()).data.items.length,18);
 assert.equal((await f.call({query:{action:'open',id}})).code,403);
 const admin=await f.call({admin:true});assert.equal(admin.data.items.find(x=>x.id===id).source,source);
 assert.equal(admin.data.items.find(x=>x.id===id).archived,true);
 assert.equal((await post('allow',{confirmNonElx:true,confirmRights:true})).code,409);
 const restored=await post('restore');assert.equal(restored.data.item.archived,false);assert.equal(restored.data.item.allowed,false);
 assert.equal((await f.call()).data.items.length,19);
 await post('allow',{confirmNonElx:true,confirmRights:true});
 assert.equal((await post('block')).data.item.allowed,false);
 assert.equal((await f.call({query:{action:'open',id}})).code,403);
});
test('database failure never leaks links; preview and production policy scopes are distinct',async()=>{
 const f=fixture();f.fail();
 assert.equal((await f.call({query:{action:'open',id}})).code,503);
 assert.equal((await f.call()).code,503);
 assert.equal(scope({VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'other'}),null);
 assert.notEqual(scope({VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feature/pwa-instalacao-20261217'}),scope({VERCEL_ENV:'production'}));
});
