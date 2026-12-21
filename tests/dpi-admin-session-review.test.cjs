'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {adminIdentity,isAdminProfile}=require('../server/dpi-admin-auth');
const {createHandler}=require('../api/dpi-admin');
const players=require('../api/dpi-player-admin');
const env={DPI_ADMIN_PLAYER_ID:'verified-admin',DPI_ADMIN_TOKEN:'s'.repeat(40)};
const profile={id:'verified-admin',emailVerified:true,name:'Any nickname'};
const db=p=>({enabled:()=>true,lookup:async()=>p,listPlayers:async()=>({players:[],next:null})});
const req=(body,headers={},query={})=>({method:body?'POST':'GET',headers:{origin:'https://preview.example',host:'preview.example',...headers},body,query});
const res=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(data){this.data=data;return this}});
test('administration identity must be configured, verified and match server session, not nickname or request body',async()=>{
 assert.equal(isAdminProfile(profile,env),true);
 assert.equal(isAdminProfile({...profile,id:'other',name:'ADM'},env),false);
 assert.equal(isAdminProfile({...profile,emailVerified:false},env),false);
 assert.equal(isAdminProfile(profile,{}),false);
 assert.equal(await adminIdentity(req(null),db(profile),env),'verified-player');
 assert.equal(await adminIdentity(req({id:'verified-admin'}),db(null),env),null);
 assert.equal(await adminIdentity(req(null),db({...profile,id:'other',name:'ADM'}),env),null);
 assert.equal(await adminIdentity(req(null,{authorization:'Bearer '+'x'.repeat(40)}),db(profile),env),null);
 assert.equal(await adminIdentity(req(null,{authorization:'Bearer '+env.DPI_ADMIN_TOKEN}),db(null),env),'key');
 assert.equal(await adminIdentity(req(null),{...db(profile),lookup:async()=>{throw Error('unavailable')}},env),null);
});
test('registered admin session can read player list, ordinary session denied before private query',async()=>{
 let calls=0;
 const fixture={...db(profile),listPlayers:async()=>{calls++;return {players:[],next:null}}};
 const handler=players.createHandler(fixture,r=>adminIdentity(r,fixture,env));
 const a=res();await handler(req(null),a);assert.equal(a.code,200);assert.equal(calls,1);
 fixture.lookup=async()=>({...profile,id:'other',name:'ADM'});
 const b=res();await handler(req(null),b);assert.equal(b.code,401);assert.equal(calls,1);
});
function driveFixture(overrides={},actor='verified-player'){
 let metadata={id:'sample',parents:['private_folder'],shared:false,trashed:false,appProperties:{receipt:'test-receipt',review:'pending'},...overrides};
 const patches=[];
 let calls=0;
 const handler=createHandler({identity:async()=>actor,storageEnabled:()=>true,getToken:async()=>'mock-token',getFolder:async()=>'private_folder',fetcher:async(url,opts)=>{
  calls++;
  if(opts.method==='PATCH'){const patch=JSON.parse(opts.body);patches.push(patch);metadata={...metadata,...patch};return {ok:true,json:async()=>metadata};}
  if(new URL(url).searchParams.has('q'))return {ok:true,json:async()=>({files:[metadata,{shared:true,appProperties:{receipt:'public',review:'pending'}}]})};
  return {ok:true,json:async()=>metadata};
 }});
 return {handler,patches,get calls(){return calls}};
}
test('accept and reject change private review status, preserve receipt, record timestamp and actor; repeat decision denied',async()=>{
 for(const [action,expected] of [['accept','accepted'],['reject','rejected']]){
  const f=driveFixture(), a=res();await f.handler(req({id:'sample',action}),a);
  assert.equal(a.code,200);assert.equal(a.data.review,expected);
  const patch=f.patches[0];assert.deepEqual(Object.keys(patch),['appProperties']);assert.equal(patch.appProperties.review,expected);
  assert.equal(patch.appProperties.receipt,'test-receipt');assert.equal(patch.appProperties.reviewedBy,'verified-player');assert.ok(Date.parse(patch.appProperties.reviewedAt));
  const repeat=res();await f.handler(req({id:'sample',action}),repeat);assert.equal(repeat.code,409);assert.equal(f.patches.length,1);
  const listed=res();await f.handler(req(null),listed);assert.equal(listed.data.files.length,1);assert.equal(listed.data.files[0].appProperties.review,expected);
  const trash=res();await f.handler(req({id:'sample',action:'trash'}),trash);assert.equal(trash.code,200);assert.equal(f.patches[1].trashed,true);
  assert.equal(f.patches[1].appProperties.review,expected);assert.ok(f.patches[1].appProperties.trashedAt);
 }
});
test('nonadmin, external origin, shared/outside folder, unknown material and comments cannot accept or reject files',async()=>{
 const action={id:'sample',action:'accept'};
 for(const [f,r,status] of [
  [driveFixture({},null),req(action),401],
  [driveFixture(),req(action,{origin:'https://another.example'}),403],
  [driveFixture({shared:true}),req(action),404],
  [driveFixture({parents:['another_folder']}),req(action),404],
  [driveFixture({appProperties:{review:'pending'}}),req(action),403],
  [driveFixture({appProperties:{receipt:'test',review:'pending',kind:'dpi-comment'}}),req(action),403]
 ]){const out=res();await f.handler(r,out);assert.equal(out.code,status);assert.equal(f.patches.length,0);}
});

test('administrator can trash a private received comment without changing its receipt or review',async()=>{
 const props={kind:'dpi-comment',review:'pending',receipt:'comment-receipt'};
 const f=driveFixture({appProperties:props});
 const a=res();await f.handler(req({id:'sample',action:'trash'}),a);
 assert.equal(a.code,200);assert.deepEqual(a.data,{trashed:true});
 assert.equal(f.patches.length,1);
 const patch=f.patches[0];assert.equal(patch.trashed,true);
 for(const [key,value] of Object.entries(props))assert.equal(patch.appProperties[key],value);
 assert.equal(patch.appProperties.trashedBy,'verified-player');assert.ok(Date.parse(patch.appProperties.trashedAt));
 const again=res();await f.handler(req({id:'sample',action:'trash'}),again);assert.equal(again.code,404);
 const read=res();await f.handler(req(null,{}, {id:'sample'}),read);assert.equal(read.code,404);
 assert.equal(f.patches.length,1);
});
test('comment trash requires admin, same origin, private intake folder and original comment receipt',async()=>{
 const props={kind:'dpi-comment',review:'pending',receipt:'comment-receipt'};
 const action={id:'sample',action:'trash'};
 for(const [f,r,status] of [
  [driveFixture({appProperties:props},null),req(action),401],
  [driveFixture({appProperties:props}),req(action,{origin:'https://another.example'}),403],
  [driveFixture({appProperties:props,shared:true}),req(action),404],
  [driveFixture({appProperties:props,parents:['other_folder']}),req(action),404],
  [driveFixture({appProperties:{kind:'dpi-comment',review:'pending'}}),req(action),403],
  [driveFixture({appProperties:props}),req({id:'sample',action:'reject'}),403]
 ]){const out=res();await f.handler(r,out);assert.equal(out.code,status);assert.equal(f.patches.length,0);}
});
