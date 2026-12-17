const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../dpi-r18.1/voz-e-mascotes/dpi-profile-draft.js'),'utf8');
function storage(){const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}}
class Elem {
 constructor(text=''){this.textContent=text;this.style={removeProperty(){}};this.value='';this.checked=false;this.id='';this.dataset={};this.lastChild={nodeType:3,textContent:''};this.classList={contains:()=>true};}
 setAttribute(){} removeAttribute(){} before(){} after(){} append(){} focus(){} addEventListener(){} closest(){return this.parent}
}
async function fixture(enabled=true,sendResult={sent:true},options={}){
 const intro=new Elem('Escolha um perfil para salvar seu progresso.');
 const note=new Elem('Os contatos são opcionais e ficam salvos apenas neste navegador; não são enviados a um relatório central.');
 const err=new Elem();err.id='regerr';
 const label=new Elem(),consent=new Elem();consent.parent=label;
 const save=new Elem(),remember=new Elem(),h2=new Elem(),form=new Elem();
 form.querySelector=s=>s==='h2'?h2:s==='p.muted'?intro:save;
 form.querySelectorAll=()=>[intro,note,err];
 const role=new Elem();role.options=[];
 const nodes={register:form,rc:role,remail:new Elem(),rn:new Elem(),rwhatsapp:new Elem(),rphone:new Elem(),rcrmv:new Elem(),ruf:new Elem(),rconsent:consent,regerr:err,contactfields:new Elem(),vetfields:new Elem()};
 const profileNotice=new Elem('Este perfil está salvo apenas neste navegador.');
 const profileDetail=new Elem('E-mail: antigo@example.invalid');const nickname=new Elem('Apelido antigo');
 const edit=new Elem('EDITAR PERFIL');const panel=new Elem(),internal=new Elem();let visible=!!options.openProfile,observer,home=0;
 const appended=[];form.classList.contains=()=>!visible;
 panel.querySelectorAll=s=>s==='button'?[edit,...appended]:s==='p'?[profileDetail,profileNotice]:[];
 panel.querySelector=s=>s==='p b'?nickname:appended.find(b=>b.dataset.dpiSignout);
 panel.append=b=>appended.push(b);
 nodes.internal=internal;
 const document={querySelector:s=>visible&&s==='#internal .panel'?panel:null,querySelectorAll:s=>visible&&s==='#internal .panel p'?[profileDetail,profileNotice]:[],createElement(tag){const el=new Elem();if(tag==='label')el.querySelector=()=>remember;if(tag==='input')nodes.otp=el;return el;},getElementById(id){return nodes[id]||Object.values(nodes).find(n=>n.id===id)||[intro,note,err].find(n=>n.id===id)},body:new Elem()};
 const profile={id:'p1',name:'Apelido Original',cat:'academic',email:'registro@example.invalid',whatsapp:'',crmv:'',uf:'',storageScope:'central'};
 const actions=[];let continued=0;let releaseGet;const waitGet=options.defer?new Promise(resolve=>{releaseGet=resolve}):Promise.resolve();
 const window={location:{search:''},sessionStorage:storage(),localStorage:storage(),prof:()=>({name:'Local não verificado'}),addEventListener(){},profile(){},editProfile(){},continueAsGuest(){continued++},showHome(){home++;visible=false},MutationObserver:class {constructor(callback){observer=callback}observe(){}}};
 const fetch=async(_url,requestOptions)=>{const action=requestOptions.body?JSON.parse(requestOptions.body).action:'get';actions.push(action);if(action==='get')await waitGet;
  return {ok:enabled&&(action!=='send'||sendResult.sent===true)&&(action!=='logout'||!options.logoutFailure),json:async()=>action==='get'?{enabled,profile:options.authenticated?profile:null}:action==='send'?sendResult:action==='logout'?{ok:!options.logoutFailure}:{profile,alreadyRegistered:true}};
 };
 vm.runInNewContext(js,{window,document,URLSearchParams,fetch});
 await new Promise(setImmediate);
 return {window,nodes,save,intro,note,label,err,profile,actions,profileNotice,nickname,appended,releaseGet,redraw(){visible=true;appended.length=0;profileNotice.textContent='Este perfil está salvo apenas neste navegador.';observer()},get home(){return home},get continued(){return continued}};
}
test('avisos distintos no modo central, sem aceitar registro exclusivamente local',async()=>{
 const f=await fixture();
 assert.equal(f.intro.id,'dpi-evaluation-profile-intro');assert.equal(f.note.id,'dpi-evaluation-profile-note');
 assert.match(f.note.textContent,/DDD/);assert.match(f.note.textContent,/apenas um perfil/);assert.doesNotMatch(f.note.textContent,/banco privado/);assert.match(f.label.lastChild.textContent,/cadastro e acesso/);assert.doesNotMatch(f.label.lastChild.textContent,/banco privado/);assert.match(f.nodes.rwhatsapp.placeholder,/com DDD/);
 assert.doesNotMatch(f.note.textContent,/não são enviados/);assert.equal(f.window.prof(),null);
});
test('mesmo e-mail verificado recupera apelido original e prossegue sem editar nem cadastrar',async()=>{
 const f=await fixture();
 f.nodes.remail.value=f.profile.email;f.nodes.rn.value='Outro apelido';f.nodes.rc.value='vet';f.nodes.rconsent.checked=true;
 await f.window.saveProfile();assert.equal(f.save.textContent,'Confirmar código');
 f.nodes.otp.value='123456';await f.window.saveProfile();
 assert.equal(f.nodes.rn.value,f.profile.name);assert.equal(f.nodes.rc.value,f.profile.cat);
 assert.match(f.intro.textContent,/E-mail já cadastrado/);assert.equal(f.save.textContent,'Continuar com meu perfil');
 assert.equal(f.continued,0);
 await f.window.saveProfile();assert.deepEqual(f.actions,['get','send','verify']);assert.equal(f.continued,1);
});
test('modo histórico local permanece distinto quando serviço central não está configurado',async()=>{
 const f=await fixture(false);
 assert.equal(f.intro.id,'dpi-evaluation-profile-intro');assert.equal(f.note.id,'dpi-evaluation-profile-note');
 assert.match(f.note.textContent,/cadastro fica salvo neste navegador/);assert.equal(f.label.hidden,true);
});

test('clique no botão envia OTP, mostra retorno e permite confirmar',async()=>{
 const f=await fixture();
 f.nodes.remail.value=f.profile.email;f.nodes.rconsent.checked=true;
 await f.save.onclick({preventDefault(){}});
 assert.deepEqual(f.actions,['get','send']);assert.equal(f.save.textContent,'Confirmar código');assert.equal(f.save.disabled,false);assert.match(f.err.textContent,/Código enviado/);assert.equal(f.err.hidden,false);
});
test('falha de envio aparece junto ao botão e permite tentar novamente',async()=>{
 const f=await fixture(true,{message:'Não foi possível enviar o código. Aguarde e tente novamente.'});
 f.nodes.remail.value=f.profile.email;f.nodes.rconsent.checked=true;
 await f.save.onclick({preventDefault(){}});
 assert.equal(f.save.disabled,false);assert.equal(f.save.textContent,'Enviar código de acesso');assert.match(f.err.textContent,/Não foi possível enviar/);assert.equal(f.err.hidden,false);
});
test('e-mail ausente recebe orientação sem disparar envio',async()=>{
 const f=await fixture();f.nodes.rconsent.checked=true;f.nodes.remail.value='';
 await f.save.onclick({preventDefault(){}});assert.deepEqual(f.actions,['get']);assert.match(f.err.textContent,/e-mail válido/);assert.equal(f.save.disabled,false);
});


test('perfil renderizado antes da consulta central é atualizado e recebe saída única',async()=>{
 const f=await fixture(true,{sent:true},{openProfile:true,authenticated:true,defer:true});
 assert.match(f.profileNotice.textContent,/salvo apenas/);assert.equal(f.appended.length,0);
 f.releaseGet();await new Promise(setImmediate);
 assert.equal(f.profileNotice.textContent,'Cadastro verificado.');assert.equal(f.nickname.textContent,f.profile.name);
 assert.equal(f.appended.length,1);assert.equal(f.appended[0].textContent,'SAIR DO CADASTRO');
 f.window.profile();assert.equal(f.appended.length,1);
 f.redraw();assert.equal(f.profileNotice.textContent,'Cadastro verificado.');assert.equal(f.appended.length,1);
});
test('saída confirmada revoga sessão, limpa só os dados locais de acesso e preserva demais dados',async()=>{
 const f=await fixture(true,{sent:true},{openProfile:true,authenticated:true});
 for(const s of [f.window.localStorage,f.window.sessionStorage]){s.setItem('dpiProfileV8',JSON.stringify(f.profile));s.setItem('dpiProfileDraftV1','privado');s.setItem('score','42')}
 f.nodes.remail.value=f.profile.email;await f.appended[0].onclick();
 assert.deepEqual(f.actions,['get','logout']);assert.equal(f.window.prof(),null);assert.equal(f.home,1);assert.equal(f.nodes.remail.value,'');
 for(const s of [f.window.localStorage,f.window.sessionStorage]){assert.equal(s.getItem('dpiProfileV8'),null);assert.equal(s.getItem('dpiProfileDraftV1'),null);assert.equal(s.getItem('score'),'42')}
});
test('falha ao sair mantém a sessão e oferece nova tentativa',async()=>{
 const f=await fixture(true,{sent:true},{openProfile:true,authenticated:true,logoutFailure:true});
 await f.appended[0].onclick();assert.equal(f.home,0);assert.equal(f.window.prof().id,f.profile.id);
 assert.equal(f.appended[0].disabled,false);assert.match(f.appended[0].textContent,/Tente novamente/);
});
