'use strict';
const {adminIdentity}=require('../server/dpi-admin-auth');
const {reply,validOrigin}=require('../server/dpi-private-drive');
const policy=require('../server/dpi-library-policy');
// This mapping is compiled into the API function, never a standalone static asset.
const catalog=[
  {
    "id": "acervo-01",
    "title": "POP TRAUMA.pptx",
    "type": "Apresentação de protocolo/trauma",
    "source": "https://drive.google.com/file/d/1bt7NSlqzTE1Zec5yn_KfZutPOrUM_x5G/view"
  },
  {
    "id": "acervo-02",
    "title": "Instruções raio-x.pptx",
    "type": "Apresentação de instruções radiográficas",
    "source": "https://drive.google.com/file/d/1m9AMWygLYZO0icEkTmaUJDl3LaJ6nwgW/view"
  },
  {
    "id": "acervo-03",
    "title": "POP de Radiologia Veterinária — Daniel dos Santos Baptista",
    "type": "Manual PDF; inclui bibliografia na p. 84",
    "source": "https://drive.google.com/file/d/15CBAzZyxKUkEdt8SKt88qiR8xYNf3Trx/view"
  },
  {
    "id": "acervo-04",
    "title": "Posicionamentos radiográficos.pptx",
    "type": "Apresentação de posicionamentos",
    "source": "https://drive.google.com/file/d/1BWU8K0LXKusCzz0b4Dg1eMqF1LGlSFbT/view"
  },
  {
    "id": "acervo-05",
    "title": "Padrão Solicitações..pdf",
    "type": "Documento de solicitações",
    "source": "https://drive.google.com/file/d/14O2aDEFmn3fLtWpPCm9fJgJIBRgjmIS2/view"
  },
  {
    "id": "acervo-06",
    "title": "diagnostico-de-radiologia-veterinario-donald-e-thrall-dvm-phd_compress.pdf",
    "type": "Livro PDF no Drive; direitos/licença a confirmar antes de republicação",
    "source": "https://drive.google.com/file/d/1djs62fxBu-qG-r5c7M55ZTYGuf0fhmx6/view"
  },
  {
    "id": "acervo-07",
    "title": "Identificação das imagens radiográficas.pptx",
    "type": "Apresentação de identificação das imagens",
    "source": "https://drive.google.com/file/d/1fBo3iNKf81BSnFRwv_kcT-D2dXOPgCmx/view"
  },
  {
    "id": "acervo-08",
    "title": "EBOOK - 200 Descrições de Alterações Radiográficas.pdf",
    "type": "E-book; direitos/licença a confirmar antes de republicação",
    "source": "https://drive.google.com/file/d/18hEIL89clnlpxpp2iHV0vaKfK2BilQig/view"
  },
  {
    "id": "acervo-09",
    "title": "Identificação das imagens radiográficas.pdf",
    "type": "Material de estudo em PDF",
    "source": "https://drive.google.com/file/d/1qNF-bCdgiWPlXdykZriENFkTg3xejMDG/view"
  },
  {
    "id": "acervo-10",
    "title": "EBOOK_200_Descrições_de_Alterações_Ultrassonográficas (atalho)",
    "type": "Atalho para material de ultrassonografia; requer abrir no Drive",
    "source": "https://drive.google.com/file/d/13CS94mfD_6UMMYQR9p9N6PJyUKAfo22y/view"
  },
  {
    "id": "acervo-11",
    "title": "Protocolos DPI-CMA.pptx",
    "type": "Apresentação de protocolos DPI",
    "source": "https://drive.google.com/file/d/1iiAGTFmul5PzdhbodTknhT4GJcDNfImA/view"
  },
  {
    "id": "acervo-12",
    "title": "Protocolos DPI.pptx",
    "type": "Apresentação de protocolos DPI",
    "source": "https://drive.google.com/file/d/19bmO4rbEHOqqQU2OUoqPJ1oh3NaLpu_X/view"
  },
  {
    "id": "acervo-13",
    "title": "Preparo ultrassonografico-CMA.pptx",
    "type": "Apresentação de preparo para ultrassonografia",
    "source": "https://drive.google.com/file/d/1ELOLtBbdeuDKecz-n30pMs9lY_QKw24u/view"
  },
  {
    "id": "acervo-14",
    "title": "Preparo ultrassonografico.pptx",
    "type": "Apresentação de preparo para ultrassonografia",
    "source": "https://drive.google.com/file/d/1mmjQrqvxZ2vb2FJSbJark3y1f98krLsH/view"
  },
  {
    "id": "acervo-15",
    "title": "Prazo para entrega de RX e US-CMA.pptx",
    "type": "Apresentação de prazos/fluxo",
    "source": "https://drive.google.com/file/d/1za9TK_C2SsJWaIi4NSlsNyIe4vQL20Yu/view"
  },
  {
    "id": "acervo-16",
    "title": "Prazo para entrega de RX e US.pptx",
    "type": "Apresentação de prazos/fluxo",
    "source": "https://drive.google.com/file/d/1oKSIugZN67LTQVWo1Nc7E8JDw2jVuGPB/view"
  },
  {
    "id": "acervo-17",
    "title": "Instruções para realização de exame radiográfico — Meireles.mp4",
    "type": "Vídeo de instruções radiográficas",
    "source": "https://drive.google.com/file/d/1O8YE7NT8O7d_dzahVL1Otlv6bcXRXRAW/view"
  },
  {
    "id": "acervo-18",
    "title": "CR. Meireles e Messejana.zip",
    "type": "Arquivo de apoio de radiologia digital",
    "source": "https://drive.google.com/file/d/1TdcP6VM1rQySN5xHsz5lN2aER3wZQ2dr/view"
  },
  {
    "id": "acervo-19",
    "title": "CR. Meireles e Messejana.mp4",
    "type": "Vídeo de apoio de radiologia digital",
    "source": "https://drive.google.com/file/d/1hmzffZ5jETnEDwHwS8brLmzmd2Wp8rB4/view"
  }
];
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
module.exports.catalog=catalog;
