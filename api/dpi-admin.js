'use strict';
const {timingSafeEqual,createHash}=require('node:crypto');
const {enabled,reply,validOrigin,driveToken,privateFolder}=require('../server/dpi-private-drive');

function authorized(req){
  const key=process.env.DPI_ADMIN_TOKEN;
  const match=/^Bearer ([!-~]{32,256})$/.exec(req.headers.authorization||'');
  if(!key||key.length<32||!match)return false;
  const digest=value=>createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(key),digest(match[1]));
}

module.exports=async function handler(req,res){
  if(!authorized(req))return reply(res,401,{message:'Acesso administrativo necessário.'});
  if(!enabled())return reply(res,503,{message:'Armazenamento indisponível.'});
  if(!['GET','POST'].includes(req.method))return reply(res,405,{message:'Método não permitido.'});
  if(req.method==='POST'&&!validOrigin(req))return reply(res,403,{message:'Origem não autorizada.'});
  try{
    const access=await driveToken(), folder=await privateFolder(access);
    const request=(url,options={})=>fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+access,...options.headers}});
    const files='https://www.googleapis.com/drive/v3/files';
    if(!/^[\w-]+$/.test(folder))throw Error();
    if(req.method==='GET'&&!req.query?.id){
      const query=new URLSearchParams({q:"'"+folder+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,createdTime,size,appProperties,shared)',pageSize:'50',orderBy:'createdTime desc'});
      if(req.query?.cursor)query.set('pageToken',String(req.query.cursor));
      const response=await request(files+'?'+query);
      if(!response.ok)throw Error();
      const page=await response.json();
      return reply(res,200,{files:(page.files||[]).filter(file=>file.shared===false&&(file.appProperties?.kind==='dpi-comment'||file.appProperties?.review==='pending')),cursor:page.nextPageToken||''});
    }
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const id=req.method==='GET'?req.query.id:body?.id;
    if(typeof id!=='string'||!/^[\w-]{1,200}$/.test(id))return reply(res,400,{message:'Arquivo inválido.'});
    const address=files+'/'+id;
    const response=await request(address+'?fields=id,parents,shared,trashed,appProperties');
    const file=response.ok?await response.json():null;
    if(file?.shared!==false||!file.parents?.includes(folder)||file.trashed||file.appProperties?.review!=='pending'){
      return reply(res,404,{message:'Arquivo indisponível.'});
    }
    if(req.method==='POST'){
      if(body?.action!=='trash'||file.appProperties?.kind==='dpi-comment')return reply(res,403,{message:'Operação não autorizada para este arquivo.'});
      const outcome=await request(address+'?fields=trashed',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});
      if(!outcome.ok||(await outcome.json()).trashed!==true)throw Error();
      return reply(res,200,{trashed:true});
    }
    if(file.appProperties?.kind!=='dpi-comment')return reply(res,403,{message:'Consulta indisponível para este material.'});
    const data=await request(address+'?alt=media');
    if(!data.ok)throw Error();
    res.setHeader('X-Content-Type-Options','nosniff');
    return reply(res,200,await data.json());
  }catch{
    return reply(res,503,{message:'Operação administrativa indisponível.'});
  }
};
