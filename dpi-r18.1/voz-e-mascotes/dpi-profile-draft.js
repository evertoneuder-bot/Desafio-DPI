(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory();return}
 const api=factory();
 const integration=document.createElement('script');integration.src='/assets/dpi-approved-rounds.js';integration.async=false;document.body.append(integration);
 const form=document.getElementById('register');if(!form)return;
 const store=api.createStore({getItem:key=>root.localStorage.getItem(key),setItem:(key,value)=>root.localStorage.setItem(key,value)},id=>document.getElementById(id));
 form.addEventListener('input',()=>store.save());form.addEventListener('change',()=>{store.save();configureEvaluationForm()});
 const originalSave=root.saveProfile;
 root.saveProfile=function(){
  const name=document.getElementById('rn')?.value.trim()||'';
  const cat=document.getElementById('rc')?.value||'';
  const error=document.getElementById('regerr');
  if(!name){if(error)error.textContent='Informe um apelido para continuar.';return}
  if(!['dpi','academic'].includes(cat)){if(error)error.textContent='Escolha Médico-veterinário — Diagnóstico por Imagem ou Acadêmico de Medicina Veterinária.';return}
  let crmv='',uf='';
  if(cat==='dpi'){
   const parsed=parseCrmv(document.getElementById('rcrmv')?.value||'');
   if(!parsed){if(error)error.textContent='Informe o CRMV com a UF, por exemplo: CRMV-CE 12345.';return}
   ({number:crmv,state:uf}=parsed)
  }
  const profile={name,cat,email:'',whatsapp:'',phone:'',crmv,uf,updatedAt:new Date().toISOString(),storageScope:'local-browser-only',temporaryEvaluationProfile:true};
  try{root.localStorage.setItem('dpiProfileV8',JSON.stringify(profile));root._dpiMatchedProfile=null;store.save()}catch{if(error)error.textContent='Não foi possível salvar o perfil neste navegador.';return}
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
  const role=document.getElementById('rc');
  if(role)for(const option of role.options){if(option.value==='client'||option.value==='vet'){option.hidden=true;option.disabled=true}}
  const email=document.getElementById('remail');
  if(email){email.value='';email.required=false;email.hidden=true;email.style.display='none';email.setAttribute('aria-hidden','true')}
  const contacts=document.getElementById('contactfields');
  if(contacts){contacts.hidden=true;contacts.setAttribute('aria-hidden','true')}
  const phone=document.getElementById('rphone'),whatsapp=document.getElementById('rwhatsapp');
  if(phone)phone.value='';if(whatsapp)whatsapp.value='';
  const name=document.getElementById('rn');
  if(name){name.placeholder='Apelido';name.setAttribute('aria-label','Apelido');name.required=true;name.autocomplete='nickname'}
  const consent=document.getElementById('rconsent')?.closest('label');
  if(consent){consent.hidden=true;consent.style.display='none';consent.setAttribute('aria-hidden','true')}
  const intro=form.querySelector('p.muted');
  if(intro){intro.id='dpi-evaluation-profile-intro';intro.textContent='Cadastro temporário para avaliação. Preencha apelido e perfil; o CRMV aparece para médico-veterinários do DPI.'}
  const oldNotice=[...form.querySelectorAll('p.muted')].find(node=>node.textContent.includes('e-mail')||node.textContent.includes('contatos'));
  if(oldNotice){oldNotice.id='dpi-evaluation-profile-note';oldNotice.textContent='Apelido, perfil e CRMV (quando aplicável) ficam salvos somente neste navegador.'}
  const vetFields=document.getElementById('vetfields'),crmv=document.getElementById('rcrmv'),uf=document.getElementById('ruf');
  const isDpi=role?.value==='dpi';
  if(vetFields)vetFields.style.display=isDpi?'block':'none';
  if(crmv){crmv.hidden=!isDpi;crmv.required=isDpi;crmv.placeholder='CRMV-UF e número (ex.: CRMV-CE 12345)';crmv.setAttribute('aria-label','CRMV-UF e número')}
  if(uf){uf.value='';uf.required=false;uf.hidden=true;uf.setAttribute('aria-hidden','true')}
 }
 configureEvaluationForm();
 for(const key of ['profile','editProfile']){
  const original=root[key];if(typeof original!=='function')continue;
  root[key]=function(){const value=original.apply(this,arguments);if(form.classList.contains('on')){store.restore();configureEvaluationForm()}else if(key==='profile')trimProfileDetails();return value}
 }
 function trimProfileDetails(){
  const current=(()=>{try{return JSON.parse(root.localStorage.getItem('dpiProfileV8')||'null')}catch{return null}})();
  if(!current)return;
  const detail=[...document.querySelectorAll('#internal .panel p')].find(node=>node.textContent.includes('E-mail:'));
  if(!detail)return;
  const label=current.cat==='dpi'?'Médico-veterinário — Diagnóstico por Imagem':'Acadêmico de Medicina Veterinária';
  detail.textContent=label+(current.crmv?' · CRMV '+current.uf+' '+current.crmv:'')
 }
 root.addEventListener('pagehide',()=>{if(form.classList.contains('on'))store.save()});
 if(form.classList.contains('on')){store.restore();configureEvaluationForm()}
})(typeof window!=='undefined'?window:this,function(){
 'use strict';
 const ids=['rn','rc','remail','rwhatsapp','rphone','rcrmv','ruf','rconsent'],key='dpiProfileDraftV1';
 function createStore(storage,field){return{
  save(){try{const values={};for(const id of ids){const node=field(id);if(node)values[id]=node.type==='checkbox'?!!node.checked:node.value}storage.setItem(key,JSON.stringify(values));return true}catch{return false}},
  restore(){try{const values=JSON.parse(storage.getItem(key)||'null');if(!values||typeof values!=='object')return false;for(const id of ids){const node=field(id);if(!node||!Object.hasOwn(values,id))continue;if(node.type==='checkbox')node.checked=values[id]===true;else if(typeof values[id]==='string')node.value=values[id]}return true}catch{return false}}
 }}
 return{createStore};
});
