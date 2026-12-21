'use strict';
const {adminIdentity}=require('../server/dpi-admin-auth');
const {reply,validOrigin}=require('../server/dpi-private-drive');
const policy=require('../server/dpi-library-policy');
const catalog=require('../server/dpi-library-catalog.json');
const items=new Map(catalog.map(r=>[r.id,r]));
const actions=new Set(['allow','block','archive','restore']);
function rowView(item,state,admin){
 const archived=state?.archived===true,allowed=!archived&&state?.allowed===true;
 return {id:item.id,title:item.title,type:item.type,allowed,archived,
  ...(admin?{source:item.source,updatedAt:state?.updated_at||null}:{})};
}
function createHandler({identity=adminIdentity,store=policy}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.query?.deny)return reply(res,404,{message:'Indisponível.'});
  if(!['GET','POST'].includes(req.method))return reply(res,405,{message:'Método não permitido.'});
  if(req.method==='POST'&&!validOrigin(req))return reply(res,403,{message:'Origem não autorizada.'});
  try{
   const actor=await identity(req);
   if(req.method==='POST'){
    if(!actor)return reply(res,401,{message:'Acesso administrativo necessário.'});
    let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return reply(res,400,{message:'Solicitação inválida.'})}
    if(!body||typeof body!=='object'||!items.has(body.id)||!actions.has(body.action))
     return reply(res,400,{message:'Material ou ação inválida.'});
    const item=items.get(body.id);
    // Explicit owner verification is required: unknown or branded materials stay blocked.
    if(body.action==='allow'&&(body.confirmNonElx!==true||body.confirmRights!==true||/\bEL[- ]?X\b/i.test(item.title)))
     return reply(res,403,{message:'Confirme a licença e que o documento não é assinado pela EL-X VET.'});
    const current=(await store.list()).find(r=>r.item_id===body.id);
    if(current?.archived===true&&body.action!=='restore')
     return reply(res,409,{message:'Restaure o material antes de alterar sua liberação.'});
    const state=await store.change(body.id,body.action,actor);
    if(!state)return reply(res,409,{message:'O material foi arquivado. Atualize a biblioteca.'});
    if(state.item_id!==body.id||state.allowed!==(body.action==='allow')||state.archived!==(body.action==='archive'))throw Error('Policy not confirmed');
    return reply(res,200,{item:rowView(item,state,true)});
   }
   // Invalid credentials never grant access to the private catalogue.
   if(req.query?.admin==='1'&&!actor)return reply(res,401,{message:'Acesso administrativo necessário.'});
   const states=new Map((await store.list()).map(r=>[r.item_id,r]));
   if(req.query?.action==='open'){
    const item=items.get(req.query.id);
    if(!item)return reply(res,404,{message:'Material inexistente.'});
    const row=rowView(item,states.get(item.id),!!actor);
    if(!actor&&(row.archived||!row.allowed))return reply(res,403,{message:'Link não liberado pelo administrador.'});
    // Redirect only to a trusted, hard-coded original URL; never transmit the file.
    res.setHeader('Location',item.source);
    return res.status(302).end();
   }
   if(req.query?.action)return reply(res,400,{message:'Ação inválida.'});
   const visible=catalog.map(r=>rowView(r,states.get(r.id),!!actor)).filter(r=>actor||!r.archived);
   return reply(res,200,{admin:!!actor,items:visible});
  }catch{
   return reply(res,503,{message:'Acervo indisponível. Nenhum link foi liberado.'});
  }
 };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
