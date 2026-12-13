'use strict';
const crypto=require('node:crypto');
const CHUNK=2*1024*1024, MAX=100*1024*1024;
const keys=['DPI_LIBRARY_GOOGLE_CLIENT_ID','DPI_LIBRARY_GOOGLE_CLIENT_SECRET','DPI_LIBRARY_GOOGLE_REFRESH_TOKEN','DPI_LIBRARY_DRIVE_FOLDER_ID','DPI_LIBRARY_UPLOAD_SECRET','DPI_LIBRARY_TURNSTILE_SITE_KEY','DPI_LIBRARY_TURNSTILE_SECRET'];
const enabled=()=>keys.every(k=>!!process.env[k])&&process.env.DPI_LIBRARY_UPLOAD_SECRET.length>=32;
const reply=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body);};
function seal(value){
  const iv=crypto.randomBytes(12), key=crypto.createHash('sha256').update(process.env.DPI_LIBRARY_UPLOAD_SECRET).digest();
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv), data=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url');
}
function unseal(token){
  if(typeof token!=='string'||token.length>8192)throw Error('Sessão inválida.');
  const b=Buffer.from(token,'base64url'), key=crypto.createHash('sha256').update(process.env.DPI_LIBRARY_UPLOAD_SECRET).digest();
  const decipher=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12));decipher.setAuthTag(b.subarray(12,28));
  const value=JSON.parse(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString('utf8'));
  const url=new URL(value.url);
  if(value.expires<Date.now()||url.protocol!=='https:'||!['www.googleapis.com','upload.googleapis.com'].includes(url.hostname)||!url.pathname.startsWith('/upload/drive/v3/files')||!url.searchParams.has('upload_id'))throw Error('Sessão expirada ou inválida.');
  return value;
}
function validOrigin(req){
  try{return !!req.headers.origin&&new URL(req.headers.origin).host.toLowerCase()===String(req.headers['x-forwarded-host']||req.headers.host).toLowerCase();}catch{return false;}
}
async function verifyProof(proof){
  if(typeof proof!=='string'||!proof||proof.length>2048)return false;
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.DPI_LIBRARY_TURNSTILE_SECRET,response:proof}),signal:AbortSignal.timeout(10000)});
  return response.ok&&(await response.json()).success===true;
}
async function driveToken(){
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:process.env.DPI_LIBRARY_GOOGLE_CLIENT_ID,client_secret:process.env.DPI_LIBRARY_GOOGLE_CLIENT_SECRET,refresh_token:process.env.DPI_LIBRARY_GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'}),signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Armazenamento indisponível.');
  const token=(await response.json()).access_token;if(!token)throw Error('Armazenamento indisponível.');return token;
}
function signature(bytes,ext){return ext==='pdf'?bytes.subarray(0,5).equals(Buffer.from('%PDF-')):ext==='zip'&&bytes.subarray(0,4).equals(Buffer.from([80,75,3,4]));}
function cleanName(name,ext){
  const stem=String(name||'material').replace(/\.[^.]*$/,'').replace(/[\\/\u0000-\u001f\u007f]/g,'_').trim().slice(0,120)||'material';
  return stem+'.'+ext;
}
module.exports=async function handler(req,res){
  if(req.method==='GET')return reply(res,200,{enabled:enabled(),...(enabled()?{siteKey:process.env.DPI_LIBRARY_TURNSTILE_SITE_KEY}:{})});
  if(req.method!=='POST')return reply(res,405,{message:'Método não permitido.'});
  if(!validOrigin(req))return reply(res,403,{message:'Origem de envio não autorizada.'});
  if(!enabled())return reply(res,503,{message:'Recebimento de materiais ainda não configurado.'});
  let body=req.body;
  try{if(typeof body==='string')body=JSON.parse(body);}catch{return reply(res,400,{message:'Solicitação inválida.'});}
  if(!body||typeof body!=='object')return reply(res,400,{message:'Solicitação inválida.'});
  try{
    if(body.action==='start'){
      const {size,extension,reference,proof}=body;
      if(!Number.isInteger(size)||size<5||size>MAX||!['pdf','zip'].includes(extension)||typeof reference!=='string'||reference.trim().length<12||reference.length>1500)return reply(res,400,{message:'Formato, tamanho ou referência inválidos.'});
      if(!await verifyProof(proof))return reply(res,403,{message:'Validação de segurança inválida ou expirada.'});
      const access=await driveToken(), folder=process.env.DPI_LIBRARY_DRIVE_FOLDER_ID, receipt=crypto.randomUUID();
      // Reject a shared folder instead of accidentally publishing submissions.
      const metadata=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(folder)+'?fields=id,mimeType,shared,trashed',{headers:{Authorization:'Bearer '+access},signal:AbortSignal.timeout(10000)});
      const info=metadata.ok?await metadata.json():null;
      if(!info||info.mimeType!=='application/vnd.google-apps.folder'||info.shared!==false||info.trashed)throw Error('Pasta de revisão privada indisponível.');
      const mime=extension==='pdf'?'application/pdf':'application/zip';
      const response=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,mimeType',{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json','X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(size)},body:JSON.stringify({name:receipt+'_'+cleanName(body.name,extension),mimeType:mime,parents:[folder],description:'CONTRIBUIÇÃO NÃO PUBLICADA — revisão científica e de licença pendente.\nReferência: '+reference.trim(),appProperties:{review:'pending',receipt}}),signal:AbortSignal.timeout(12000),redirect:'manual'});
      if(!response.ok||!response.headers.get('location'))throw Error('Não foi possível iniciar o recebimento.');
      const token=seal({url:response.headers.get('location'),size,extension,mime,receipt,expires:Date.now()+60*60*1000});
      unseal(token);
      return reply(res,200,{token});
    }
    if(body.action==='chunk'){
      let session;try{session=unseal(body.token);}catch{return reply(res,400,{message:'Sessão de envio inválida ou expirada.'});}
      const offset=body.offset, data=body.data;
      if(!Number.isInteger(offset)||offset<0||offset>=session.size||offset%CHUNK!==0||typeof data!=='string'||data.length>Math.ceil(CHUNK/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return reply(res,400,{message:'Bloco inválido.'});
      const bytes=Buffer.from(data,'base64'), end=offset+bytes.length;
      if(bytes.length!==Math.min(CHUNK,session.size-offset)||end>session.size||offset===0&&!signature(bytes,session.extension))return reply(res,400,{message:'Conteúdo ou formato de arquivo inválido.'});
      const response=await fetch(session.url,{method:'PUT',headers:{'Content-Type':session.mime,'Content-Length':String(bytes.length),'Content-Range':'bytes '+offset+'-'+(end-1)+'/'+session.size},body:bytes,redirect:'manual',signal:AbortSignal.timeout(25000)});
      if(response.status===308&&end<session.size&&response.headers.get('range')==='bytes=0-'+(end-1))return reply(res,200,{next:end,done:false});
      if(response.ok&&end===session.size){
        const file=await response.json();
        if(!file.id||Number(file.size)!==session.size||file.mimeType!==session.mime)throw Error('Recebimento não confirmado.');
        return reply(res,200,{next:end,done:true,receipt:session.receipt});
      }
      return reply(res,409,{message:'Armazenamento não confirmou este bloco. Reinicie o envio.'});
    }
    return reply(res,400,{message:'Ação inválida.'});
  }catch{
    // Never expose credentials, provider response bodies or resumable session URLs.
    return reply(res,503,{message:'Não foi possível concluir o recebimento privado. Tente novamente mais tarde.'});
  }
};
