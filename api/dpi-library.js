'use strict';
const {adminIdentity}=require('../server/dpi-admin-auth');
const {reply,validOrigin}=require('../server/dpi-private-drive');
const policy=require('../server/dpi-library-policy');
// Only bibliographic metadata is versioned. Original URLs are supplied via a branch-scoped server secret.
const catalog=[
  {
    "id": "acervo-01",
    "title": "POP TRAUMA.pptx",
    "type": "Apresentação de protocolo/trauma"
  },
  {
    "id": "acervo-02",
    "title": "Instruções raio-x.pptx",
    "type": "Apresentação de instruções radiográficas"
  },
  {
    "id": "acervo-03",
    "title": "POP de Radiologia Veterinária — Daniel dos Santos Baptista",
    "type": "Manual PDF; inclui bibliografia na p. 84"
  },
  {
    "id": "acervo-04",
    "title": "Posicionamentos radiográficos.pptx",
    "type": "Apresentação de posicionamentos"
  },
  {
    "id": "acervo-05",
    "title": "Padrão Solicitações..pdf",
    "type": "Documento de solicitações"
  },
  {
    "id": "acervo-06",
    "title": "diagnostico-de-radiologia-veterinario-donald-e-thrall-dvm-phd_compress.pdf",
    "type": "Livro PDF no Drive; direitos/licença a confirmar antes de republicação"
  },
  {
    "id": "acervo-07",
    "title": "Identificação das imagens radiográficas.pptx",
    "type": "Apresentação de identificação das imagens"
  },
  {
    "id": "acervo-08",
    "title": "EBOOK - 200 Descrições de Alterações Radiográficas.pdf",
    "type": "E-book; direitos/licença a confirmar antes de republicação"
  },
  {
    "id": "acervo-09",
    "title": "Identificação das imagens radiográficas.pdf",
    "type": "Material de estudo em PDF"
  },
  {
    "id": "acervo-10",
    "title": "EBOOK_200_Descrições_de_Alterações_Ultrassonográficas (atalho)",
    "type": "Atalho para material de ultrassonografia; requer abrir no Drive"
  },
  {
    "id": "acervo-11",
    "title": "Protocolos DPI-CMA.pptx",
    "type": "Apresentação de protocolos DPI"
  },
  {
    "id": "acervo-12",
    "title": "Protocolos DPI.pptx",
    "type": "Apresentação de protocolos DPI"
  },
  {
    "id": "acervo-13",
    "title": "Preparo ultrassonografico-CMA.pptx",
    "type": "Apresentação de preparo para ultrassonografia"
  },
  {
    "id": "acervo-14",
    "title": "Preparo ultrassonografico.pptx",
    "type": "Apresentação de preparo para ultrassonografia"
  },
  {
    "id": "acervo-15",
    "title": "Prazo para entrega de RX e US-CMA.pptx",
    "type": "Apresentação de prazos/fluxo"
  },
  {
    "id": "acervo-16",
    "title": "Prazo para entrega de RX e US.pptx",
    "type": "Apresentação de prazos/fluxo"
  },
  {
    "id": "acervo-17",
    "title": "Instruções para realização de exame radiográfico — Meireles.mp4",
    "type": "Vídeo de instruções radiográficas"
  },
  {
    "id": "acervo-18",
    "title": "CR. Meireles e Messejana.zip",
    "type": "Arquivo de apoio de radiologia digital"
  },
  {
    "id": "acervo-19",
    "title": "CR. Meireles e Messejana.mp4",
    "type": "Vídeo de apoio de radiologia digital"
  }
];
function sourceFor(id,env=process.env){
 try{const value=JSON.parse(env.DPI_LIBRARY_ORIGIN_MAP||'{}')[id];return typeof value==='string'&&/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/.test(value)?value:null}catch{return null}
}
const items=new Map(catalog.map(r=>[r.id,r]));
const actions=new Set(['allow','block','archive','restore']);
function rowView(item,state,admin,source){
 const archived=state?.archived===true,allowed=!archived&&state?.allowed===true&&!!source;
 return {id:item.id,title:item.title,type:item.type,allowed,archived,
  ...(admin?{source,updatedAt:state?.updated_at||null}:{})};
}
function createHandler({identity=adminIdentity,store=policy,resolveSource=sourceFor}={}){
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
    if(body.action==='allow'&&!resolveSource(item.id))return reply(res,503,{message:'Origem não configurada.'});
    if(body.action==='allow'&&(body.confirmNonElx!==true||body.confirmRights!==true||/\bEL[- ]?X\b/i.test(item.title)))
     return reply(res,403,{message:'Confirme a licença e que o documento não é assinado pela EL-X VET.'});
    const current=(await store.list()).find(r=>r.item_id===body.id);
    if(current?.archived===true&&body.action!=='restore')
     return reply(res,409,{message:'Restaure o material antes de alterar sua liberação.'});
    const state=await store.change(body.id,body.action,actor);
    if(!state)return reply(res,409,{message:'O material foi arquivado. Atualize a biblioteca.'});
    if(state.item_id!==body.id||state.allowed!==(body.action==='allow')||state.archived!==(body.action==='archive'))throw Error('Policy not confirmed');
    return reply(res,200,{item:rowView(item,state,true,resolveSource(item.id))});
   }
   // Invalid credentials never grant access to the private catalogue.
   if(req.query?.admin==='1'&&!actor)return reply(res,401,{message:'Acesso administrativo necessário.'});
   const states=new Map((await store.list()).map(r=>[r.item_id,r]));
   if(req.query?.action==='open'){
    const item=items.get(req.query.id);
    if(!item)return reply(res,404,{message:'Material inexistente.'});
    const row=rowView(item,states.get(item.id),!!actor,resolveSource(item.id));
    if(!actor&&(row.archived||!row.allowed))return reply(res,403,{message:'Link não liberado pelo administrador.'});
    // Redirect only to a trusted, hard-coded original URL; never transmit the file.
    const source=resolveSource(item.id);if(!source)return reply(res,503,{message:'Origem não configurada.'});
    res.setHeader('Location',source);
    return res.status(302).end();
   }
   if(req.query?.action)return reply(res,400,{message:'Ação inválida.'});
   const visible=catalog.map(r=>rowView(r,states.get(r.id),!!actor,resolveSource(r.id))).filter(r=>actor||!r.archived);
   return reply(res,200,{admin:!!actor,items:visible});
  }catch{
   return reply(res,503,{message:'Acervo indisponível. Nenhum link foi liberado.'});
  }
 };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
module.exports.catalog=catalog;
module.exports.sourceFor=sourceFor;
