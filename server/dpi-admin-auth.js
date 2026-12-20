'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const store=require('./dpi-player-store');
function authorizedKey(req,key=process.env.DPI_ADMIN_TOKEN){
 const match=/^Bearer ([!-~]{32,256})$/.exec(req.headers.authorization||'');
 if(typeof key!=='string'||key.length<32||!match)return false;
 const hash=v=>createHash('sha256').update(v).digest();
 return timingSafeEqual(hash(match[1]),hash(key));
}
function isAdminProfile(profile,env=process.env){
 const id=env.DPI_ADMIN_PLAYER_ID;
 return !!(profile&&typeof id==='string'&&id.length>0&&String(profile.id)===id&&profile.emailVerified===true);
}
async function adminIdentity(req,db=store,env=process.env){
 // An explicitly supplied credential must be valid; never downgrade an invalid bearer.
 if(req.headers.authorization!==undefined)return authorizedKey(req,env.DPI_ADMIN_TOKEN)?'key':null;
 if(!env.DPI_ADMIN_PLAYER_ID||!db.enabled())return null;
 // The session lookup checks expiry, revocation, verified identity and banned status.
 try{return isAdminProfile(await db.lookup(req),env)?'verified-player':null}catch{return null}
}
module.exports={authorizedKey,isAdminProfile,adminIdentity};
