(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory();return}
 const api=factory();
 const integration=document.createElement('script');integration.src='/assets/dpi-approved-rounds.js';integration.async=false;document.body.append(integration);
 const form=document.getElementById('register');if(!form)return;
 const pwaScript=document.createElement('script');pwaScript.src='/assets/dpi-pwa.js';pwaScript.async=false;document.body.append(pwaScript);
 function offerPwa(){root.dpiPwaOfferPending=true;root.dispatchEvent(new Event('dpi:registration-saved'));}

 const saveButton=form.querySelector('button[onclick="saveProfile()"]');
 const rememberLabel=document.createElement('label');
 rememberLabel.innerHTML='<input type="checkbox" checked> Salvar meus dados neste navegador';
 const remember=rememberLabel.querySelector('input');
 saveButton?.before(rememberLabel);
 if(saveButton){saveButton.type='button';saveButton.textContent='Salvar cadastro e começar';}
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
 let centralEnabled=false,centralProfile=null,centralPending=false,centralPendingEmail='',otpSent=false,busy=false,centralRecovered=false;
 const otpField=document.createElement('input');
 otpField.id='rcentralotp';otpField.className='field';otpField.inputMode='numeric';otpField.autocomplete='one-time-code';otpField.maxLength=6;otpField.placeholder='Código de 6 dígitos recebido por e-mail';otpField.setAttribute('aria-label','Código de verificação');otpField.hidden=true;otpField.style.display='none';
 saveButton?.before(otpField);
 const resend=document.createElement('button');resend.type='button';resend.className='btn secondary';resend.textContent='Enviar novo código';resend.hidden=true;resend.style.display='none';saveButton?.after(resend);
 const consentInput=document.getElementById('rconsent');
 const feedback=document.getElementById('regerr');
 if(feedback){feedback.setAttribute('aria-live','polite');saveButton?.after(feedback);}
 function centralFeedback(message){
  if(!feedback)return;
  feedback.textContent=message;
  feedback.hidden=!message;
  if(message&&form.classList.contains('on'))feedback.scrollIntoView?.({block:'nearest'});
 }
 function centralBusy(value,label){
  busy=value;
  if(saveButton){saveButton.disabled=value;saveButton.setAttribute('aria-busy',String(value));if(value)saveButton.textContent=label;else centralNotice();}
  resend.disabled=value;
 }
 const readFields=()=>({name:document.getElementById('rn')?.value.trim()||'',cat:document.getElementById('rc')?.value||'',whatsapp:document.getElementById('rwhatsapp')?.value.trim()||'',crmv:document.getElementById('rcrmv')?.value.trim()||'',uf:document.getElementById('ruf')?.value.trim().toUpperCase()||'',privacy:consentInput?.checked===true});
 function centralNotice(){
  if(!centralEnabled)return;
  const notice=document.getElementById('dpi-evaluation-profile-note');
  if(notice)notice.textContent='WhatsApp opcional: informe DDD e número. O +55 é facultativo. Cada e-mail e WhatsApp informado pode pertencer a apenas um perfil.';
  const intro=document.getElementById('dpi-evaluation-profile-intro');
  if(intro)intro.textContent=centralRecovered?'E-mail já cadastrado. Seu perfil original foi recuperado; nenhum novo cadastro foi criado.':centralProfile?'Seu e-mail já foi verificado. Você pode atualizar os dados do perfil.':centralPending?'E-mail verificado. Complete seu cadastro.':'Cadastre-se ou recupere seu perfil com um código enviado ao e-mail.';
  const consent=consentInput?.closest('label');if(consent){consent.hidden=false;consent.style.display='block';consent.removeAttribute('aria-hidden');const text=consent.lastChild;if(text?.nodeType===3)text.textContent=' Estou ciente do uso dos meus dados para cadastro e acesso. No ranking, só meu apelido identifica o perfil.'}
  const label=rememberLabel.lastChild;if(label?.nodeType===3)label.textContent=' Lembrar meu acesso neste navegador';
  const email=document.getElementById('remail');if(email){email.readOnly=!!centralProfile||centralPending;if(centralProfile)email.value=centralProfile.email;if(centralPending)email.value=centralPendingEmail}
  otpField.hidden=!otpSent;otpField.style.display=otpSent?'':'none';resend.hidden=!otpSent;resend.style.display=otpSent?'':'none';
  if(saveButton&&!busy)saveButton.textContent=centralRecovered?'Continuar com meu perfil':centralProfile?'Salvar alterações':centralPending?'Salvar cadastro e começar':otpSent?'Confirmar código':'Enviar código de acesso';
 }
 async function centralApi(body){
  const signal=root.AbortSignal?.timeout?.(18000);
  let response;
  try{response=await fetch('/api/dpi-player',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',...(signal?{signal}:{}),...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}
  catch(e){throw Error(['TimeoutError','AbortError'].includes(e?.name)?'O envio demorou demais. Aguarde e tente novamente.':'Não foi possível conectar ao cadastro. Confira sua conexão e tente novamente.')}
  let data;try{data=await response.json()}catch{throw Error('O servidor não confirmou a solicitação. Atualize a página e tente novamente.')}
  if(!response.ok)throw Error(data?.message||'Não foi possível confirmar o cadastro.');return data;
 }
 function saveCentralProfile(profile){
  centralProfile=profile;centralPending=false;otpSent=false;visitorTest=false;
  try{root.sessionStorage.removeItem(guestSessionKey);root.localStorage.removeItem(draftKey);
   if(remember.checked){root.localStorage.setItem(profileKey,JSON.stringify(profile));root.sessionStorage.removeItem(profileKey)}
   else{root.sessionStorage.setItem(profileKey,JSON.stringify(profile));root.localStorage.removeItem(profileKey)}
  }catch{}
  centralNotice();
 }
 const previousProf=root.prof;
 root.prof=()=>visitorTest?null:centralEnabled?centralProfile:previousProf();
 function restoreVerifiedFields(profile){
  for(const [id,value] of Object.entries({rn:profile.name,rc:profile.cat,remail:profile.email,rwhatsapp:profile.whatsapp,rcrmv:profile.crmv,ruf:profile.uf})){
   const field=document.getElementById(id);if(field)field.value=value||'';
  }
  configureEvaluationForm();
 }
 async function sendCode(){
  if(!consentInput?.checked)throw Error('Confirme o aviso de privacidade antes de enviar o código.');
  const email=document.getElementById('remail')?.value.trim()||'';
  if(!/^\S+@\S+\.\S+$/.test(email))throw Error('Informe um e-mail válido para receber o código.');
  centralFeedback('Enviando código de acesso…');
  const result=await centralApi({action:'send',email});
  if(result?.sent!==true)throw Error('O envio do código não foi confirmado. Tente novamente.');
  otpSent=true;otpField.value='';centralNotice();otpField.focus();
  centralFeedback('Código enviado. Confira seu e-mail e a caixa de spam.');
 }
 resend.onclick=async()=>{if(busy)return;centralBusy(true,'Enviando código…');try{await sendCode()}catch(e){centralFeedback(e.message)}finally{centralBusy(false)}};
 async function centralSave(){
  if(busy)return;centralBusy(true,centralRecovered?'Continuando…':centralProfile||centralPending?'Salvando…':otpSent?'Confirmando código…':'Enviando código…');
  try{
   if(centralRecovered){centralRecovered=false;centralNotice();centralFeedback('');root.continueAsGuest?.();offerPwa();return;}
   if(centralProfile||centralPending){
    const result=await centralApi({action:centralProfile?'update':'complete',profile:readFields(),remember:remember.checked});
    saveCentralProfile(result.profile);centralFeedback('');root.continueAsGuest?.();offerPwa();return;
   }
   if(!otpSent){await sendCode();return;}
   const email=document.getElementById('remail')?.value.trim();
   const result=await centralApi({action:'verify',email,otp:otpField.value.trim(),remember:remember.checked});
   otpField.value='';otpSent=false;
   if(result.profile){saveCentralProfile(result.profile);centralRecovered=true;restoreVerifiedFields(result.profile);centralFeedback('Acesso recuperado com sucesso.');return;}
   centralPending=!!result.needsProfile;centralPendingEmail=result.pendingEmail||'';centralNotice();
   if(centralPending){centralFeedback('E-mail confirmado. Agora confira seus dados e salve o cadastro.');if(readFields().name&&readFields().cat){try{const completed=await centralApi({action:'complete',profile:readFields(),remember:remember.checked});saveCentralProfile(completed.profile);centralFeedback('');root.continueAsGuest?.();offerPwa()}catch(e){centralFeedback(e.message)}}}
  }catch(e){centralFeedback(e.message)}
  finally{centralBusy(false)}
 }
 async function initCentral(){
  try{
   const result=await centralApi();if(!result.enabled)return;
   centralEnabled=true;centralFeedback('');centralPending=!!result.needsProfile&&!visitorTest;centralPendingEmail=result.pendingEmail||'';
   if(result.profile&&!visitorTest){centralProfile=result.profile;try{const previous=savedProfile();if(previous?.email===centralProfile.email&&root.localStorage.getItem(profileKey))root.localStorage.setItem(profileKey,JSON.stringify(centralProfile));else root.sessionStorage.setItem(profileKey,JSON.stringify(centralProfile))}catch{}}
   else if(!result.profile){try{for(const storage of [root.localStorage,root.sessionStorage]){const old=JSON.parse(storage.getItem(profileKey)||'null');if(old?.storageScope==='central')storage.removeItem(profileKey)}}catch{}}
   centralNotice();
   // The route can render the cached profile before the session request finishes.
   if(activeProfilePanel()){
    if(centralProfile){const nickname=activeProfilePanel().querySelector('p b');if(nickname)nickname.textContent=centralProfile.name;trimProfileDetails();syncProfilePanel();}
    else if(!visitorTest)root.profile();
   }
  }catch{} // preserved local mode while central service is not configured
 }
 const states=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
 root.saveProfile=function(){
  if(centralEnabled)return centralSave();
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
  root.continueAsGuest?.();offerPwa();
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
  if(whatsapp){whatsapp.placeholder='WhatsApp com DDD (opcional)';whatsapp.setAttribute('aria-label','WhatsApp com DDD (opcional)');whatsapp.inputMode='tel';whatsapp.autocomplete='tel'}
  const name=document.getElementById('rn');
  if(name){name.placeholder='Apelido';name.setAttribute('aria-label','Apelido');name.required=true;name.autocomplete='nickname'}
  const consent=document.getElementById('rconsent')?.closest('label');
  if(consent&&!centralEnabled){consent.hidden=true;consent.style.display='none';consent.setAttribute('aria-hidden','true')}
  const intro=form.querySelector('p.muted');
  if(intro){intro.id='dpi-evaluation-profile-intro';intro.textContent='Cadastro temporário para avaliação. Preencha e-mail, apelido e perfil. Médicos-veterinários devem informar o CRMV e a UF do registro.'}
  const oldNotice=[...form.querySelectorAll('p.muted')].find(node=>node!==intro&&node.id!=='regerr'&&(node.id==='dpi-evaluation-profile-note'||node.textContent.includes('e-mail')||node.textContent.includes('contatos')));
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
  centralNotice();
 }
 if(saveButton){saveButton.onclick=event=>{event?.preventDefault();return root.saveProfile();};}
 configureEvaluationForm();
 for(const key of ['profile','editProfile']){
  const original=root[key];if(typeof original!=='function')continue;
  root[key]=function(){
   if(key==='editProfile')centralRecovered=false;
   if(key==='profile'&&centralEnabled&&!centralProfile&&savedProfile()&&!visitorTest){root.editProfile();centralNotice();return;}
   const value=original.apply(this,arguments);
   if(form.classList.contains('on')){if(key==='profile'&&!visitorTest)store.restore();configureEvaluationForm()}
   else if(key==='profile'){trimProfileDetails();syncProfilePanel()}
   return value;
  }
 }
 function activeProfilePanel(){
  const panel=document.querySelector('#internal .panel');
  if(!panel)return null;
  const edit=[...panel.querySelectorAll('button')].some(button=>button.textContent.trim()==='EDITAR PERFIL');
  return edit?panel:null;
 }
 function syncProfilePanel(){
  if(!centralProfile||visitorTest)return;
  const panel=activeProfilePanel();if(!panel)return;
  const detail=[...panel.querySelectorAll('p')].find(n=>n.textContent.includes('salvo apenas neste navegador'));
  if(detail)detail.textContent='Cadastro verificado.';
  if(panel.querySelector('[data-dpi-signout]'))return;
  const b=document.createElement('button');b.type='button';b.className='btn secondary';b.dataset.dpiSignout='true';b.textContent='SAIR DO CADASTRO';
  b.onclick=async()=>{
   if(b.disabled)return;
   b.disabled=true;b.textContent='Saindo…';
   try{
    const result=await centralApi({action:'logout'});if(result?.ok!==true)throw Error('Saída não confirmada');
    centralProfile=null;centralPending=false;centralPendingEmail='';centralRecovered=false;otpSent=false;otpField.value='';visitorTest=false;
    for(const storage of [root.localStorage,root.sessionStorage]){
     try{for(const key of [profileKey,draftKey,guestSessionKey])storage.removeItem(key)}catch{}
    }
    for(const id of ['rn','rc','remail','rwhatsapp','rphone','rcrmv','ruf']){const field=document.getElementById(id);if(field)field.value='';}
    if(consentInput)consentInput.checked=false;
    root._dpiMatchedProfile=null;
    centralFeedback('');centralNotice();root.showHome();
   }catch{b.disabled=false;b.textContent='Não foi possível sair. Tente novamente.'}
  };
  panel.append(b);
 }
 // The navigation layer may redraw the panel independently of the original profile function.
 const internal=document.getElementById('internal');
 if(internal&&typeof root.MutationObserver==='function')new root.MutationObserver(syncProfilePanel).observe(internal,{childList:true,subtree:true});
 function trimProfileDetails(){
  const current=centralProfile||savedProfile();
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
 initCentral();
})(typeof window!=='undefined'?window:this,function(){
 'use strict';
 const ids=['rn','rc','remail','rwhatsapp','rphone','rcrmv','ruf','rconsent'],key='dpiProfileDraftV1';
 function createStore(storage,field){return{
  save(){try{const values={};for(const id of ids){const node=field(id);if(node)values[id]=node.type==='checkbox'?!!node.checked:node.value}storage.setItem(key,JSON.stringify(values));return true}catch{return false}},
  restore(){try{const values=JSON.parse(storage.getItem(key)||'null');if(!values||typeof values!=='object')return false;for(const id of ids){const node=field(id);if(!node||!Object.hasOwn(values,id))continue;if(node.type==='checkbox')node.checked=values[id]===true;else if(typeof values[id]==='string')node.value=values[id]}return true}catch{return false}}
 }}
 return{createStore};
});

