'use strict';
const byId=id=>document.getElementById(id);
const status=byId('status'), inbox=byId('inbox'), items=byId('items'), details=byId('details');
const more=byId('more'), logout=byId('logout');
let key='', cursor='', session=0;
const playersSection=byId('players-section'),playersList=byId('players-list'),playersStatus=byId('players-status'),playersMore=byId('players-more');
let playerOffset=0;

async function api(query='',body){
  const response=await fetch('/api/dpi-admin'+query,{
    method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',
    headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  const data=await response.json();
  if(!response.ok)throw Error(data.message||'A operação não foi confirmada.');
  return data;
}

function action(parent,label,run){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.onclick=async()=>{
    const current=session;
    button.disabled=true;
    try{await run(current);}catch(error){if(current===session)status.textContent=error.message;}
    finally{button.disabled=false;}
  };
  parent.append(button);
}

async function openComment(id,current){
  const data=await api('?id='+encodeURIComponent(id));
  if(current!==session)return;
  const heading=document.createElement('h3'), text=document.createElement('pre');
  heading.textContent=(data.stage||'Comentário')+(data.player?.nickname?' · '+data.player.nickname:'');text.textContent=data.text;
  details.replaceChildren(heading,text);
  for(const file of data.files){
    action(details,'Baixar '+file.name,()=>{
      const bytes=Uint8Array.from(atob(file.data),char=>char.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      const download=document.createElement('a');
      download.href=url;
      download.download=file.name+'.download';
      download.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }
}

function openPrivatePdf(id,download=false){
  if(typeof id!=='string'||!/^[\w-]{1,200}$/.test(id))throw Error('Arquivo inválido.');
  // Google Drive enforces the original private file permissions. Never attach the ADM key.
  const link=document.createElement('a');
  link.href=download?'https://drive.google.com/uc?export=download&id='+encodeURIComponent(id):
    'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
  link.target='_blank';link.rel='noopener noreferrer';
  document.body.append(link);link.click();link.remove();
}

async function load(current,append=false){
  const page=await api(append?'?cursor='+encodeURIComponent(cursor):'');
  if(current!==session)return;
  if(!append){items.replaceChildren();details.replaceChildren();}
  for(const file of page.files){
    const row=document.createElement('li');
    row.textContent=file.name+' ';
    if(file.appProperties.kind==='dpi-comment'){
      action(row,'Abrir comentário',active=>openComment(file.id,active));
    }else{
      if(/\.pdf$/i.test(file.name||'')){
        action(row,'Visualizar PDF',()=>openPrivatePdf(file.id));
        action(row,'Baixar PDF',()=>openPrivatePdf(file.id,true));
      }
      action(row,'Mover para a lixeira',async active=>{
        if(!confirm('Mover este material recebido para a lixeira do Drive?'))return;
        await api('',{id:file.id,action:'trash'});
        if(active===session){row.remove();status.textContent='Material movido para a lixeira.';}
      });
    }
    items.append(row);
  }
  cursor=page.cursor;more.hidden=!cursor;inbox.hidden=false;logout.hidden=false;
  status.textContent=items.children.length?'':'Nenhum item recebido.';
}

async function loadPlayers(current,append=false){
 if(!playersSection)return;
 try{
  const response=await fetch('/api/dpi-player-admin?offset='+String(append?playerOffset:0),{credentials:'same-origin',cache:'no-store',headers:{Authorization:'Bearer '+key}});const data=await response.json();
  if(current!==session)return;
  if(!response.ok)throw Error(data.message||'Consulta indisponível.');
  if(!append)playersList.replaceChildren();
  for(const p of data.players){const li=document.createElement('li');const name=document.createElement('strong');name.textContent=p.nickname;li.append(name,document.createElement('br'),[p.role,p.email,p.whatsapp,p.crmv&&'CRMV-'+p.uf+' '+p.crmv].filter(Boolean).join(' · '),document.createElement('br'),'Cadastro: '+new Date(p.created_at).toLocaleString('pt-BR')+(p.last_seen_at?' · Último acesso: '+new Date(p.last_seen_at).toLocaleString('pt-BR'):'') );playersList.append(li)}
  playersStatus.textContent=playersList.children.length?'':'Nenhum cadastro central recebido.';playerOffset=data.next??0;playersMore.hidden=data.next===null;playersSection.hidden=false;return true;
 }catch(e){if(current===session){playersSection.hidden=false;playersStatus.textContent=e.message;playersMore.hidden=true}return false}
}
if(playersMore)playersMore.onclick=()=>loadPlayers(session,true);
function lock(){if(playersSection){playersSection.hidden=true;playersList.replaceChildren();playersStatus.textContent='';playersMore.hidden=true;playerOffset=0;}
  session++;key='';cursor='';inbox.hidden=true;logout.hidden=true;items.replaceChildren();details.replaceChildren();status.textContent='';
}
logout.onclick=lock;
more.onclick=async()=>{
  const current=session;
  more.disabled=true;
  try{await load(current,true);}catch(error){if(current===session)status.textContent=error.message;}
  finally{more.disabled=false;}
};
document.querySelector('form').onsubmit=async event=>{
  event.preventDefault();
  const token=byId('token');
  lock();key=token.value;token.value='';
  const current=session;
  let inboxOK=false,inboxError='';
  try{await load(current);inboxOK=true;}catch(error){inboxError=error.message;}
  if(current!==session)return;
  const playersOK=await loadPlayers(current);
  if(current!==session)return;
  if(!inboxOK&&!playersOK){const message=playersStatus.textContent||inboxError;lock();status.textContent=message;return;}
  logout.hidden=false;
  if(!inboxOK){inbox.hidden=true;status.textContent='Comentários e materiais: '+inboxError;}
};
