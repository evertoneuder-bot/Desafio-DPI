'use strict';
const {authorizedKey:authorized,adminIdentity}=require('../server/dpi-admin-auth');
const {reply}=require('../server/dpi-private-drive');
const store=require('../server/dpi-player-store');
function createHandler(db=store,check=req=>adminIdentity(req,db)){
 return async (req,res)=>{
  if(!await check(req))return reply(res,401,{message:'Acesso administrativo necessário.'});
  if(req.method!=='GET')return reply(res,405,{message:'Método não permitido.'});
  if(!db.enabled())return reply(res,503,{message:'Banco de cadastros não configurado.'});
  const value=req.query?.offset??'0';
  if(typeof value!=='string'||!/^\d{1,7}$/.test(value))return reply(res,400,{message:'Página inválida.'});
  try{return reply(res,200,await db.listPlayers(Number(value)))}catch{return reply(res,503,{message:'Consulta de cadastros indisponível.'})}
 }
}
module.exports=createHandler();module.exports.createHandler=createHandler;module.exports.authorized=authorized;
