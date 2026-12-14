'use strict';
const keys=['DPI_LIBRARY_GOOGLE_CLIENT_ID','DPI_LIBRARY_GOOGLE_CLIENT_SECRET','DPI_LIBRARY_GOOGLE_REFRESH_TOKEN','DPI_LIBRARY_DRIVE_FOLDER_ID','DPI_LIBRARY_UPLOAD_SECRET','DPI_LIBRARY_TURNSTILE_SITE_KEY','DPI_LIBRARY_TURNSTILE_SECRET'];
const enabled=()=>keys.every(k=>!!process.env[k])&&process.env.DPI_LIBRARY_UPLOAD_SECRET.length>=32;
const reply=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body);};
function validOrigin(req){
  try{return !!req.headers.origin&&new URL(req.headers.origin).host.toLowerCase()===String(req.headers['x-forwarded-host']||req.headers.host).toLowerCase();}catch{return false;}
}
const turnstileErrorCodes = new Set([
  'missing-input-secret', 'invalid-input-secret', 'missing-input-response',
  'invalid-input-response', 'bad-request', 'timeout-or-duplicate', 'internal-error'
]);
function logTurnstileFailure(details) {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'fix/dpi-operacional-20261214') {
    console.warn('DPI Turnstile verification failed', JSON.stringify(details));
  }
}
async function verifyProof(proof,hostname,action){
  if(typeof proof!=='string'||!proof||proof.length>2048)return false;
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.DPI_LIBRARY_TURNSTILE_SECRET,response:proof}),signal:AbortSignal.timeout(10000)});
  if (!response.ok) {
    logTurnstileFailure({ httpStatus: response.status });
    return false;
  }
  const result = await response.json();
  const accepted = result.success === true;
  const hostnameMatches = !hostname || result.hostname === hostname;
  const actionMatches = !action || result.action === action;
  if (!accepted) {
    const codes = Array.isArray(result['error-codes']) ? result['error-codes'] : [];
    logTurnstileFailure({ codes: codes.filter(code => turnstileErrorCodes.has(code)) });
  } else if (!hostnameMatches || !actionMatches) {
    logTurnstileFailure({ hostnameMatches, actionMatches });
  }
  return accepted && hostnameMatches && actionMatches;
}
async function driveToken(){
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:process.env.DPI_LIBRARY_GOOGLE_CLIENT_ID,client_secret:process.env.DPI_LIBRARY_GOOGLE_CLIENT_SECRET,refresh_token:process.env.DPI_LIBRARY_GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'}),signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Armazenamento indisponível.');
  const token=(await response.json()).access_token;if(!token)throw Error('Armazenamento indisponível.');return token;
}
async function privateFolder(access) {
  const folder=process.env.DPI_LIBRARY_DRIVE_FOLDER_ID;
  const response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(folder)+'?fields=id,mimeType,shared,trashed',{headers:{Authorization:'Bearer '+access},signal:AbortSignal.timeout(10000)});
  const info=response.ok?await response.json():null;
  if(!info||info.mimeType!=='application/vnd.google-apps.folder'||info.shared!==false||info.trashed)throw Error('Pasta privada indisponível.');
  return folder;
}
module.exports={enabled,reply,validOrigin,verifyProof,driveToken,privateFolder};
