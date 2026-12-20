'use strict';
const {createHash}=require('node:crypto');
const knownCodes=new Set(['INVALID_ORIGIN','INVALID_CALLBACK_URL','INVALID_REDIRECT_URL','FORBIDDEN','ORIGIN_NOT_ALLOWED','EMAIL_NOT_VERIFIED','RATE_LIMITED','TOO_MANY_REQUESTS','EMAIL_OTP_DISABLED','INVALID_EMAIL','FAILED_TO_SEND_EMAIL']);
function fingerprint(value){return createHash('sha256').update(value).digest('hex').slice(0,12)}
async function logSendRejection(response,base,origin){
 let code='UNCLASSIFIED';
 try{
  const data=await response.json();
  const provided=data?.code||data?.error?.code;
  if(knownCodes.has(provided))code=provided;
  else if(/^(?:invalid origin|origin not allowed|untrusted origin)\.?$/i.test(String(data?.message||data?.error?.message||'')))code='INVALID_ORIGIN';
 }catch{}
 console.warn('[dpi-auth] OTP send rejected by provider, HTTP '+response.status+' code='+code+' endpoint='+fingerprint(base.href.replace(/\/$/,''))+' origin='+fingerprint(String(origin||'')));
}
// Managed Better Auth REST endpoints; send and verify happen server-side.
function makeProvider(fetcher=fetch,env=process.env){
 async function call(path,body,origin){
  const base=new URL(env.VERCEL_ENV==='preview' && env.DPI_PREVIEW_AUTH_BASE_URL ? env.DPI_PREVIEW_AUTH_BASE_URL : env.NEON_AUTH_BASE_URL);
  if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw Error('auth config');
  const r=await fetcher(base.href.replace(/\/$/,'')+path,{method:'POST',headers:{'Content-Type':'application/json','Origin':origin},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok){if(path==='/email-otp/send-verification-otp')await logSendRejection(r,base,origin);return null;}
  return r.json();
 }
 return {
  async send(email,origin){return !!await call('/email-otp/send-verification-otp',{email,type:'sign-in'},origin)},
  async verify(email,otp,origin){
   const result=await call('/sign-in/email-otp',{email,otp},origin);
   const user=result?.user||result?.data?.user;
   if(!user||user.emailVerified!==true||user.banned===true||typeof user.id!=='string'||!user.id||user.id.length>200||String(user.email).trim().toLowerCase()!==email)return null;
   return {id:user.id,email};
  }
 };
}
module.exports={makeProvider};
