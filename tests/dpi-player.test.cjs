const test=require('node:test');
const assert=require('node:assert/strict');
const {createHandler}=require('../api/dpi-player');
const admin=require('../api/dpi-player-admin');
const store=require('../server/dpi-player-store');
const {makeProvider}=require('../server/dpi-neon-auth');
const valid={name:'Teste',cat:'vet',crmv:'123',uf:'ce',whatsapp:'(85) 99999-9999',privacy:true};
function request(body,headers={}){
 return {method:body?'POST':'GET',headers:{origin:'https://preview.example',host:'preview.example',...headers},body,query:{}};
}
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(v){this.code=v;return this},json(v){this.data=v;return this}}}
const p={id:'internal-player',email:'player@example.invalid',name:'Teste'};
function mocked(overrides={}){let writes=0;return {enabled:()=>true,normalizeEmail:store.normalizeEmail,validProfile:store.validProfile,lookup:async()=>null,pending:async()=>null,findIdentity:async()=>p,logout:async()=>{},startSession:async()=>{writes++;return 'token'},newPending:async()=>{writes++;return 'pending'},setCookie:(res,t)=>res.setHeader('Set-Cookie',t),register:async()=>({profile:p,token:'token'}),updateProfile:async()=>p,listPlayers:async()=>({players:[],next:null}),get writes(){return writes},...overrides}}
test('validacao e normalizacao, minimizacao de dados',()=>{
 assert.equal(store.normalizeEmail(' Player@Example.invalid '),'player@example.invalid');
 assert.equal(store.normalizeEmail('a@b'),null);
 assert.deepEqual(store.validProfile(valid),{name:'Teste',cat:'vet',crmv:'123',uf:'CE',whatsapp:'85999999999'});
 assert.equal(store.validProfile({...valid,privacy:false}),null);
 assert.equal(store.validProfile({...valid,crmv:''}),null);
 assert.equal(store.validProfile({...valid,uf:'XX'}),null);
 assert.equal(store.validProfile({...valid,cat:'academic'}).crmv,null);
});
test('cookie com atributos de seguranca e sem segredo no JavaScript',()=>{
 const res=response();store.setCookie(res,'abcd',true);
 assert.match(res.headers['Set-Cookie'],/__Host-dpi_player=abcd; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000/);
 store.setCookie(res,'abcd',false);assert.doesNotMatch(res.headers['Set-Cookie'],/Max-Age/);
 assert.equal(store.cookieToken({headers:{cookie:'__Host-dpi_player=bad'}}),null);
 assert.equal(store.cookieToken({headers:{cookie:'__Host-dpi_player='+ 'a'.repeat(43)}}),'a'.repeat(43));
});
test('bloqueia origem externa antes de chamar provedor',async()=>{
 let called=false;const handler=createHandler(mocked(),{send:async()=>{called=true;return true}});
 const res=response();await handler(request({action:'send',email:p.email},{origin:'https://other.example'}),res);
 assert.equal(res.code,403);assert.equal(called,false);
});
test('OTP errado não cria sessão',async()=>{
 const db=mocked(),res=response();
 await createHandler(db,{verify:async()=>null})(request({action:'verify',email:p.email,otp:'123456'}),res);
 assert.equal(res.code,401);assert.equal(db.writes,0);
});
test('usuário verificado existente recupera o perfil sem recadastro',async()=>{
 const db=mocked(),res=response();
 await createHandler(db,{verify:async()=>({id:'auth-id',email:p.email})})(request({action:'verify',email:p.email,otp:'123456',remember:true}),res);
 assert.equal(res.code,200);assert.deepEqual(res.data.profile,p);assert.equal(db.writes,1);
});
test('usuário novo recebe sessão pendente antes de completar cadastro',async()=>{
 const db=mocked({findIdentity:async()=>null}),res=response();
 await createHandler(db,{verify:async()=>({id:'auth-id',email:p.email})})(request({action:'verify',email:p.email,otp:'123456'}),res);
 assert.equal(res.code,200);assert.equal(res.data.needsProfile,true);assert.equal(res.headers['Set-Cookie'],'pending');
});
test('cadastro sem consentimento não é escrito',async()=>{
 let called=false;const db=mocked({register:async()=>{called=true}}),res=response();
 await createHandler(db,{})(request({action:'complete',profile:{...valid,privacy:false}}),res);
 assert.equal(res.code,400);assert.equal(called,false);
});
test('cadastro completo exige sessão pendente válida',async()=>{
 let called=false;const db=mocked({register:async()=>{called=true;return null}}),res=response();
 await createHandler(db,{})(request({action:'complete',profile:valid}),res);assert.equal(called,true);assert.equal(res.code,401);
});
test('provider só considera e-mail verificado e identidade correspondente',async()=>{
 let user={id:'auth-id',email:p.email,emailVerified:false};
 const provider=makeProvider(async ()=>({ok:true,json:async()=>({user})}),{NEON_AUTH_BASE_URL:'https://auth.example/neondb/auth'});
 assert.equal(await provider.verify(p.email,'123456','https://preview.example'),null);
 user={...user,emailVerified:true};assert.deepEqual(await provider.verify(p.email,'123456','https://preview.example'),{id:'auth-id',email:p.email});
 user.email='other@example.invalid';assert.equal(await provider.verify(p.email,'123456','https://preview.example'),null);
});
test('admin bloqueia pedido sem credencial antes de acessar dados',async()=>{
 let called=false;const db=mocked({listPlayers:async()=>{called=true}}),res=response();
 await admin.createHandler(db,()=>false)(request(null),res);
 assert.equal(res.code,401);assert.equal(called,false);
 assert.equal(admin.authorized({headers:{authorization:'Bearer '+'a'.repeat(32)}},'a'.repeat(32)),true);
 assert.equal(admin.authorized({headers:{authorization:'Bearer '+'b'.repeat(32)}},'a'.repeat(32)),false);
});
test('admin consulta paginada autenticada',async()=>{
 const res=response();await admin.createHandler(mocked(),()=>true)(request(null),res);assert.equal(res.code,200);assert.deepEqual(res.data,{players:[],next:null});
});
