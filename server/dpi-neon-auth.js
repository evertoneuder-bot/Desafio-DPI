'use strict';
// Managed Better Auth REST endpoints; send and verify happen server-side.
function makeProvider(fetcher=fetch,env=process.env){
 async function call(path,body,origin){
  const base=new URL(env.NEON_AUTH_BASE_URL);
  if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw Error('auth config');
  const r=await fetcher(base.href.replace(/\/$/,'')+path,{method:'POST',headers:{'Content-Type':'application/json','Origin':origin},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok){if(path==='/email-otp/send-verification-otp')console.warn('[dpi-auth] OTP send rejected by provider, HTTP '+r.status);return null;}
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
