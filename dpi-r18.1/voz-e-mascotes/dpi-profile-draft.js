(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory();return}
 const api=factory();
 const integration=document.createElement('script');integration.src='/assets/dpi-approved-rounds.js';integration.async=false;document.body.append(integration);
 const form=document.getElementById('register');if(!form)return;
 const saveButton=form.querySelector('button[onclick="saveProfile()"]');
 const rememberLabel=document.createElement('label');
 rememberLabel.innerHTML='<input type="checkbox" checked> Salvar meus dados neste navegador';
 const remember=rememberLabel.querySelector('input');
 saveButton?.before(rememberLabel);
 if(saveButton)saveButton.textContent='Salvar cadastro e começar';
 const profileKey='dpiProfileV8',draftKey='dpiProfileDraftV1';
 function sessionProfile(){
  try{return JSON.parse(root.sessionStorage.getItem(profileKey)||'null')}catch{return null}
 }
 remember.checked=!sessionProfile();
 const draftStorage={
  getItem:key=>root.sessionStorage.getItem(key)??root.localStorage.getItem(key),
  setItem:(key,value)=>root.sessionStorage.setItem(key,value)
 };
 const store=api.createStore(draftStorage,id=>document.getElementById(id));
 form.addEventListener('input',()=>store.save());form.addEventListener('change',()=>{store.save();configureEvaluationForm()});
 const roles={academic:'Acadêmico(a) de Medicina Veterinária',dpi:'Médico(a)-veterinário(a) — Diagnóstico por Imagem',vet:'Médico(a)-veterinário(a) — Clínica e demais áreas'};
 const guestSessionKey='dpiVisitorTestV1';
 const query=new URLSearchParams(root.location.search);
 let visitorTest=query.get('visitante')==='1';
 if(visitorTest){
  try{root.sessionStorage.setItem(guestSessionKey,'1')}catch{}
  try{query.delete('visitante');root.history.replaceState(null,'',root.location.pathname+'?'+query.toString()+root.location.hash)}catch{}
 }
 else{try{visitorTest=root.sessionStorage.getItem(guestSessionKey)==='1'}catch{}}
 const localProfile=root.prof;
 const savedProfile=()=>sessionProfile()||localProfile.call(root);
 root.prof=()=>visitorTest?null:savedProfile();
 root.dpiIsVisitorTest=()=>visitorTest;
 const guestLimit=3;
 const isGuest=()=>!root.prof?.();
 root.dpiGuestRoundSize=size=>isGuest()?Math.min(size,guestLimit):size;
 root.dpiGuestLimitReached=()=>{
  if(!isGuest())return false;
  root.shell('Fim da demonstração', `<p>Você chegou ao limite de 3 questões ou termos como visitante neste modo. Faça seu cadastro para continuar jogando.</p><button class="btn" onclick="profile()">FAZER CADASTRO</button><button class="btn secondary" onclick="route('modeMenu')">VOLTAR AO MENU</button>`);
  return true
 };
 const startQuiz=root.startQuiz;
 root.startQuiz=function(size){return startQuiz.call(this,isGuest()?root.dpiGuestRoundSize(Number(size)||10):size)};
 const caseRender=root.caseRender;
 root.caseRender=function(){
  if(isGuest()&&root._caseDeck?.length>guestLimit)root._caseDeck=root._caseDeck.slice(0,guestLimit);
  return caseRender.apply(this,arguments)
 };
 const caseFinish=root.caseFinish;
 root.caseFinish=function(){
  if(root._caseIndex>=guestLimit&&root.dpiGuestLimitReached())return;
  return caseFinish.apply(this,arguments)
 };
 const wordSearch=root.miniWordSearch;
 root.miniWordSearch=function(level){
  if(level>1&&root.dpiGuestLimitReached())return;
  return wordSearch.apply(this,arguments)
 };
 const crosswordBuild=root.crosswordBuild;
 root.crosswordBuild=function(words,size,targetCount){return crosswordBuild.call(this,words,size,root.dpiGuestRoundSize(targetCount))};
 const checkCrossword=root.cwCheck;
 root.cwCheck=function(){
  checkCrossword.apply(this,arguments);
  const feedback=document.getElementById('cwFeedback');
  if(!feedback||!root._cw?.locked||!isGuest()||feedback.querySelector('[data-dpi-guest-signup]'))return;
  const signup=document.createElement('button');
  signup.type='button';signup.className='btn';signup.dataset.dpiGuestSignup='true';
  signup.textContent='FAÇA SEU CADASTRO PARA CONTINUAR';
  signup.addEventListener('click',()=>root.profile());
  feedback.append(signup)
 };
 const states=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
 root.saveProfile=function(){
  const name=document.getElementById('rn')?.value.trim()||'';
  const cat=document.getElementById('rc')?.value||'';
  const error=document.getElementById('regerr');
  if(!name){if(error)error.textContent='Informe um apelido para continuar.';return}
  if(!Object.hasOwn(roles,cat)){if(error)error.textContent='Escolha seu perfil para continuar.';return}
  let crmv='',uf='';
  if(cat!=='academic'){
   crmv=document.getElementById('rcrmv')?.value.trim()||'';
   uf=document.getElementById('ruf')?.value.trim().toUpperCase()||'';
   if(!/^\d+$/.test(crmv)||!states.has(uf)){
    if(error)error.textContent='Informe o número do CRMV e a UF do registro, por exemplo: CRMV-CE 12345.';
    return
   }
  }
  const emailField=document.getElementById('remail');
  const email=emailField?.value.trim()||'';
  if(!email||!emailField.validity.valid||!/^\S+@\S+\.\S+$/.test(email)){
   if(error)error.textContent='Informe um e-mail válido para continuar.';
   emailField?.focus();
   return
  }
  const whatsapp=document.getElementById('rwhatsapp')?.value.trim()||'';
  if(whatsapp&&!root.validContactNumber(whatsapp)){
   if(error)error.textContent='Confira o WhatsApp informado e inclua o DDD.';
   return
  }
  const phone=savedProfile()?.phone||'';
  const profile={name,cat,email,whatsapp,phone,crmv,uf,updatedAt:new Date().toISOString(),storageScope:remember.checked?'local-browser-only':'session-only',temporaryEvaluationProfile:true};
  try{
   if(remember.checked){
    root.localStorage.setItem(profileKey,JSON.stringify(profile));
    root.sessionStorage.removeItem(profileKey);
   }else{
    root.sessionStorage.setItem(profileKey,JSON.stringify(profile));
    root.localStorage.removeItem(profileKey);
   }
   root.localStorage.removeItem(draftKey);
   visitorTest=false;
   root.sessionStorage.removeItem(guestSessionKey);
   root._dpiMatchedProfile=null;
   store.save();
  }catch{if(error)error.textContent='Não foi possível salvar o perfil neste navegador.';return}
  if(error)error.textContent='';
  root.continueAsGuest?.();
 };
 function parseCrmv(raw){
  const value=String(raw||'').trim().toUpperCase().replace(/^CRMV\s*/,'');
  let match=value.match(/^[- ]?([A-Z]{2})\s*[- /]?\s*(\d[\d./-]*)$/);
  if(match)return {state:match[1],number:match[2].replace(/[./-]+$/,'')};
  match=value.match(/^(\d[\d./-]*)\s*[- /]?\s*([A-Z]{2})$/);
  if(match)return {number:match[1].replace(/[./-]+$/,''),state:match[2]};
  return null
 }
 function configureEvaluationForm(){
  const title=form.querySelector('h2');
  if(title)title.textContent='Cadastro';
  const role=document.getElementById('rc');
  if(role)for(const option of role.options){
   if(option.value==='client'){option.hidden=true;option.disabled=true}
   if(Object.hasOwn(roles,option.value)){option.hidden=false;option.disabled=false;option.textContent=roles[option.value]}
  }
  const email=document.getElementById('remail');
  if(email){
   email.required=true;email.hidden=false;email.style.removeProperty('display');
   email.removeAttribute('aria-hidden');email.removeAttribute('onblur');
   email.placeholder='E-mail (obrigatório)';email.setAttribute('aria-label','E-mail (obrigatório)')
  }
  const contacts=document.getElementById('contactfields');
  if(contacts){contacts.hidden=false;contacts.style.display='block';contacts.removeAttribute('aria-hidden')}
  const phone=document.getElementById('rphone'),whatsapp=document.getElementById('rwhatsapp');
  if(phone){phone.hidden=true;phone.disabled=true;phone.style.display='none';phone.setAttribute('aria-hidden','true')}
  if(whatsapp){whatsapp.setAttribute('aria-label','WhatsApp (opcional)');whatsapp.autocomplete='tel'}
  const name=document.getElementById('rn');
  if(name){name.placeholder='Apelido';name.setAttribute('aria-label','Apelido');name.required=true;name.autocomplete='nickname'}
  const consent=document.getElementById('rconsent')?.closest('label');
  if(consent){consent.hidden=true;consent.style.display='none';consent.setAttribute('aria-hidden','true')}
  const intro=form.querySelector('p.muted');
  if(intro){intro.id='dpi-evaluation-profile-intro';intro.textContent='Cadastro temporário para avaliação. Preencha e-mail, apelido e perfil. Médicos-veterinários devem informar o CRMV e a UF do registro.'}
  const oldNotice=[...form.querySelectorAll('p.muted')].find(node=>node.id==='dpi-evaluation-profile-note'||node.textContent.includes('e-mail')||node.textContent.includes('contatos'));
  if(oldNotice){oldNotice.id='dpi-evaluation-profile-note';oldNotice.textContent='Se marcar a caixa, o cadastro fica salvo neste navegador para este endereço. Sem marcar, vale só para esta sessão.'}
  const vetFields=document.getElementById('vetfields'),crmv=document.getElementById('rcrmv'),uf=document.getElementById('ruf');
  const isVet=role?.value==='dpi'||role?.value==='vet';
  if(vetFields)vetFields.style.display=isVet?'block':'none';
  if(crmv){
   const previous=parseCrmv(crmv.value);
   if(previous&&uf&&!uf.value){crmv.value=previous.number;uf.value=previous.state}
   crmv.hidden=!isVet;crmv.required=isVet;crmv.placeholder='Número do CRMV';
   crmv.inputMode='numeric';crmv.removeAttribute('maxlength');
   crmv.setAttribute('aria-label','Número do CRMV');
  }
  if(uf){
   uf.required=isVet;uf.hidden=!isVet;uf.placeholder='UF do registro (ex.: CE)';
   uf.setAttribute('aria-label','UF do registro');uf.setAttribute('aria-hidden',String(!isVet));
  }
 }
 configureEvaluationForm();
 for(const key of ['profile','editProfile']){
  const original=root[key];if(typeof original!=='function')continue;
  root[key]=function(){const value=original.apply(this,arguments);if(form.classList.contains('on')){if(key==='profile'&&!visitorTest)store.restore();configureEvaluationForm()}else if(key==='profile')trimProfileDetails();return value}
 }
 function trimProfileDetails(){
  const current=savedProfile();
  if(!current)return;
  const detail=[...document.querySelectorAll('#internal .panel p')].find(node=>node.textContent.includes('E-mail:'));
  if(!detail)return;
  const label=roles[current.cat]||current.cat;
  detail.textContent=label+(current.crmv?' · CRMV-'+current.uf+' '+current.crmv:'');
  for(const [label,value] of [['E-mail',current.email],['WhatsApp',current.whatsapp]]){
   if(value)detail.append(document.createElement('br'),label+': '+value)
  }
 }
 root.addEventListener('pagehide',()=>{if(form.classList.contains('on'))store.save()});
 if(form.classList.contains('on')){if(!visitorTest)store.restore();configureEvaluationForm()}
})(typeof window!=='undefined'?window:this,function(){
 'use strict';
 const ids=['rn','rc','remail','rwhatsapp','rphone','rcrmv','ruf','rconsent'],key='dpiProfileDraftV1';
 function createStore(storage,field){return{
  save(){try{const values={};for(const id of ids){const node=field(id);if(node)values[id]=node.type==='checkbox'?!!node.checked:node.value}storage.setItem(key,JSON.stringify(values));return true}catch{return false}},
  restore(){try{const values=JSON.parse(storage.getItem(key)||'null');if(!values||typeof values!=='object')return false;for(const id of ids){const node=field(id);if(!node||!Object.hasOwn(values,id))continue;if(node.type==='checkbox')node.checked=values[id]===true;else if(typeof values[id]==='string')node.value=values[id]}return true}catch{return false}}
 }}
 return{createStore};
});
