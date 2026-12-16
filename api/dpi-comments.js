'use strict';
const {randomUUID}=require('node:crypto');
const {enabled,reply,validOrigin,verifyProof,driveToken,privateFolder}=require('../server/dpi-private-drive');
const maxBytes=3*1024*1024;
const maxFiles=5;

function validate(body) {
  if(!body||typeof body.text!=='string'||body.text.length>4000||
    typeof body.stage!=='string'||body.stage.length>150||
    !Array.isArray(body.files)||body.files.length>maxFiles||
    (!body.text.trim()&&!body.files.length)) return null;
  let bytes=0;
  const files=[];
  for(const file of body.files){
    if(!file||typeof file.name!=='string'||!file.name.trim()||file.name.length>150||
      typeof file.data!=='string'||!file.data||file.data.length>maxBytes*4/3||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(file.data)) return null;
    const decoded=Buffer.from(file.data,'base64');
    if(!decoded.length||decoded.toString('base64')!==file.data) return null;
    bytes+=decoded.length;
    if(bytes>maxBytes) return null;
    const name=file.name.replace(/[\\/\p{Cc}\p{Cf}]/gu,'_').trim();
    files.push({name,size:decoded.length,data:file.data});
  }
  return {text:body.text.trim(),stage:body.stage.trim(),files};
}

module.exports=async function handler(req,res){
  const available=enabled();
  if(req.method==='GET') return reply(res,200,{enabled:available,...(available?{siteKey:process.env.DPI_LIBRARY_TURNSTILE_SITE_KEY}:{})});
  if(req.method!=='POST') return reply(res,405,{message:'Método não permitido.'});
  if(!validOrigin(req)) return reply(res,403,{message:'Origem de envio não autorizada.'});
  if(!available) return reply(res,503,{message:'Recebimento de comentários indisponível.'});
  let body;
  try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;}catch{return reply(res,400,{message:'Solicitação inválida.'});}
  const comment=validate(body);
  if(!comment) return reply(res,400,{message:'Revise o comentário e o limite de 5 arquivos, com até 3 MiB no total.'});
  try{
    if(!await verifyProof(body.proof,new URL(req.headers.origin).hostname,'dpi_comment')){
      return reply(res,403,{message:'Validação de segurança inválida ou expirada.'});
    }
    const access=await driveToken(), folder=await privateFolder(access), receipt=randomUUID();
    const metadata={name:'comentario-'+receipt+'.json',parents:[folder],mimeType:'application/json',appProperties:{kind:'dpi-comment',review:'pending',receipt}};
    const boundary='dpi_'+randomUUID();
    // Store a single private record so the text and its attachments arrive together.
    // Keep attachments as inert data. The intake never renders or extracts them.
    let player=null;
    try{const profile=await require('../server/dpi-player-store').lookup(req);if(profile)player={id:profile.id,nickname:profile.name};}catch{}
    const payload=JSON.stringify({...comment,receipt,receivedAt:new Date().toISOString(),...(player?{player}:{})});
    const upload=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,shared,parents',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),
      headers:{Authorization:'Bearer '+access,'Content-Type':'multipart/related; boundary='+boundary},
      body:'--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+
        '\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+payload+'\r\n--'+boundary+'--\r\n'
    });
    const file=upload.ok?await upload.json():null;
    if(!file?.id||file.shared!==false||!file.parents?.includes(folder)) throw Error('Envio não confirmado.');
    return reply(res,201,{receipt});
  }catch{
    return reply(res,503,{message:'O armazenamento privado não confirmou o recebimento.'});
  }
};
