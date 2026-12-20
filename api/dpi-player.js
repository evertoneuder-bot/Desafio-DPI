'use strict';
const db=require('../server/dpi-player-store');
const {makeProvider}=require('../server/dpi-neon-auth');
const {reply,validOrigin}=require('../server/dpi-private-drive');
function createHandler(store=db,provider=makeProvider()){
 return async (req,res)=>{
  if(!store.enabled())return reply(res,503,{enabled:false,message:'Cadastro central ainda não disponível.'});
  try{
   if(req.method==='GET'){
    const profile=await store.lookup(req);
    const pending=profile?null:await store.pending(req);
    const adminId=process.env.DPI_ADMIN_PLAYER_ID;
    const canOpenAdmin=!!(profile&&adminId&&String(profile.id)===adminId&&profile.emailVerified===true);
    return reply(res,200,{enabled:true,profile,needsProfile:!!pending,pendingEmail:pending?.email||null,canOpenAdmin});
   }
   if(req.method!=='POST')return reply(res,405,{message:'Método não permitido.'});
   if(!validOrigin(req))return reply(res,403,{message:'Origem não autorizada.'});
   let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return reply(res,400,{message:'Solicitação inválida.'})}
   if(!body||typeof body!=='object'||Array.isArray(body))return reply(res,400,{message:'Solicitação inválida.'});
   const email=store.normalizeEmail(body.email),remember=body.remember===true;
   if(body.action==='send'){
    if(!email)return reply(res,400,{message:'Informe um e-mail válido.'});
    if(!await provider.send(email,req.headers.origin))return reply(res,503,{message:'Não foi possível enviar o código. Aguarde e tente novamente.'});
    return reply(res,200,{sent:true});
   }
   if(body.action==='verify'){
    if(!email||typeof body.otp!=='string'||!/^\d{6}$/.test(body.otp))return reply(res,400,{message:'Informe o código de seis dígitos.'});
    const identity=await provider.verify(email,body.otp,req.headers.origin);
    if(!identity)return reply(res,401,{message:'Código inválido ou expirado. Solicite um novo.'});
    const existing=await store.findIdentity(identity.id,identity.email);
    await store.logout(req);
    if(existing){store.setCookie(res,await store.startSession(existing.id,remember),remember);return reply(res,200,{profile:existing,alreadyRegistered:true});}
    store.setCookie(res,await store.newPending(identity.id,identity.email),false);
    return reply(res,200,{needsProfile:true,pendingEmail:identity.email});
   }
   if(body.action==='complete'||body.action==='update'){
    const phone=body.profile?.whatsapp;
    if(phone!==undefined&&phone!==null&&phone!==''&&!store.normalizePhone(phone))return reply(res,400,{message:'Informe o WhatsApp com DDD e número (10 ou 11 dígitos), com ou sem +55, ou deixe o campo vazio.'});
   }
   if(body.action==='complete'){
    const profile=store.validProfile(body.profile);
    if(!profile)return reply(res,400,{message:'Confira apelido, perfil, CRMV/UF e aviso de privacidade.'});
    const result=await store.register(req,profile,remember);
    if(!result)return reply(res,401,{message:'Verifique novamente seu e-mail.'});
    store.setCookie(res,result.token,remember);return reply(res,201,{profile:result.profile});
   }
   if(body.action==='update'){
    const profile=store.validProfile(body.profile);
    if(!profile)return reply(res,400,{message:'Confira os dados do perfil.'});
    const updated=await store.updateProfile(req,profile);
    if(!updated)return reply(res,401,{message:'Verifique novamente seu e-mail.'});
    return reply(res,200,{profile:updated});
   }
   if(body.action==='logout'){
    await store.logout(req);store.setCookie(res,'',false,true);return reply(res,200,{ok:true});
   }
   return reply(res,400,{message:'Ação inválida.'});
  }catch(error){
   if(error?.code==='DPI_PHONE_UNIQUENESS_PENDING')return reply(res,503,{message:'A proteção contra números duplicados ainda está em configuração. Aguarde para cadastrar ou alterar o WhatsApp.'});
   if(error?.code==='23505'){
    if(error.constraint==='dpi_players_whatsapp_unique_idx')return reply(res,409,{message:'Este WhatsApp já está vinculado a outro cadastro. Use outro número ou acesse o perfil existente pelo e-mail.'});
    if(error.constraint==='players_email_key'||error.constraint==='dpi_players_auth_id_idx')return reply(res,409,{message:'Este e-mail já está cadastrado. Recupere o acesso solicitando um novo código.'});
   }
   return reply(res,503,{message:'O cadastro central não confirmou a operação. Tente novamente mais tarde.'});
  }
 }
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
