'use strict';
const {adminIdentity}=require('../server/dpi-admin-auth');
const {enabled,reply,validOrigin,driveToken,privateFolder}=require('../server/dpi-private-drive');

const states=new Set(['pending','accepted','rejected']);
function isMaterial(file){return file?.appProperties?.kind!=='dpi-comment'&&states.has(file?.appProperties?.review)&&typeof file?.appProperties?.receipt==='string';}
function isComment(file){return file?.appProperties?.kind==='dpi-comment'&&states.has(file.appProperties.review)&&typeof file.appProperties.receipt==='string'&&file.appProperties.receipt.length>0;}
function createHandler({identity=adminIdentity,storageEnabled=enabled,getToken=driveToken,getFolder=privateFolder,fetcher=fetch}={}){
 return async function handler(req,res){
  const actor=await identity(req);
  if(!actor)return reply(res,401,{message:'Acesso administrativo necessário.'});
  if(!storageEnabled())return reply(res,503,{message:'Armazenamento indisponível.'});
  if(!['GET','POST'].includes(req.method))return reply(res,405,{message:'Método não permitido.'});
  if(req.method==='POST'&&!validOrigin(req))return reply(res,403,{message:'Origem não autorizada.'});
  try{
    const access=await getToken(), folder=await getFolder(access);
    const request=(url,options={})=>fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+access,...options.headers}});
    const files='https://www.googleapis.com/drive/v3/files';
    if(!/^[\w-]+$/.test(folder))throw Error();
    if(req.method==='GET'&&!req.query?.id){
      const query=new URLSearchParams({q:"'"+folder+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,createdTime,size,appProperties,shared)',pageSize:'50',orderBy:'createdTime desc'});
      if(req.query?.cursor)query.set('pageToken',String(req.query.cursor));
      const response=await request(files+'?'+query);
      if(!response.ok)throw Error();
      const page=await response.json();
      return reply(res,200,{files:(page.files||[]).filter(file=>file.shared===false&&(file.appProperties?.kind==='dpi-comment'||isMaterial(file))),cursor:page.nextPageToken||''});
    }
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const id=req.method==='GET'?req.query.id:body?.id;
    if(typeof id!=='string'||!/^[\w-]{1,200}$/.test(id))return reply(res,400,{message:'Arquivo inválido.'});
    const address=files+'/'+id;
    const response=await request(address+'?fields=id,parents,shared,trashed,appProperties');
    const file=response.ok?await response.json():null;
    if(file?.shared!==false||!file.parents?.includes(folder)||file.trashed||!states.has(file.appProperties?.review)){
      return reply(res,404,{message:'Arquivo indisponível.'});
    }
    if(req.method==='POST'){
      const action=body?.action;
      // Comments are private intake records; only the reversible trash action is allowed on them.
      if(!isMaterial(file)&&!(action==='trash'&&isComment(file)))return reply(res,403,{message:'Operação não autorizada para este arquivo.'});
      const timestamp=new Date().toISOString(), properties={...file.appProperties};
      let patch;
      if(action==='trash'){
        patch={trashed:true,appProperties:{...properties,trashedAt:timestamp,trashedBy:actor}};
      }else if(['accept','reject'].includes(action)&&properties.review==='pending'){
        patch={appProperties:{...properties,review:action==='accept'?'accepted':'rejected',reviewedAt:timestamp,reviewedBy:actor}};
      }else return reply(res,409,{message:'Este material já foi avaliado ou a operação é inválida.'});
      const outcome=await request(address+'?fields=trashed,appProperties',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});
      if(!outcome.ok)throw Error();
      const updated=await outcome.json();
      if(action==='trash'){
        if(updated.trashed!==true)throw Error();
        return reply(res,200,{trashed:true});
      }
      if(updated.appProperties?.review!==patch.appProperties.review)throw Error();
      return reply(res,200,{review:updated.appProperties.review,reviewedAt:timestamp});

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
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
