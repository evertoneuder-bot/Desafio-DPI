(function(root){
 'use strict';
 const endpoint='/api/dpi-library';
 const mountIds=new WeakMap();
 function element(tag,text,className){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(className)node.className=className;
  return node;
 }
 function link(label,href){
  const a=element('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
 }
 async function mount(container,{headers=()=>({}),requireAdmin=false}={}){
  if(!container)return false;
  const generation={};mountIds.set(container,generation);
  const active=()=>container.isConnected&&mountIds.get(container)===generation;
  const status=element('p','Consultando o acervo...');status.setAttribute('role','status');
  const list=element('ul','','dpi-library-linklist');container.replaceChildren(status,list);
  const request=async body=>{
   const response=await fetch(endpoint+(requireAdmin?'?admin=1':''),{
    method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',
    headers:{...headers(),...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
   });
   const data=await response.json();
   if(!response.ok)throw Error(data.message||'Operação não confirmada.');
   return data;
  };
  let data;
  function render(){
   if(!active())return;
   list.replaceChildren();
   const archived=data.items.filter(r=>r.archived);
   for(const item of data.items.filter(r=>!r.archived))list.append(renderRow(item));
   if(data.admin&&archived.length){
    const section=element('details','','dpi-library-archive-tools');
    section.append(element('summary','Materiais na lixeira ('+archived.length+')'));
    const trash=element('ul','','dpi-library-linklist');
    for(const item of archived)trash.append(renderRow(item));
    section.append(trash);list.append(section);
   }
   if(!list.children.length)list.append(element('li','Nenhum material disponível.'));
  }
  function renderRow(item){
   const li=element('li','','dpi-library-linkrow'),description=element('span');
   description.append(element('b',item.title),element('small',item.type));
   if(item.allowed&&!item.archived){
    description.append(link('Abrir fonte original ↗',endpoint+'?action=open&id='+encodeURIComponent(item.id)));
    description.append(element('small','Acesso e download sujeitos às permissões do site de origem.'));
   }else description.append(element('small',item.archived?'Na lixeira · acesso do jogador bloqueado':'Download bloqueado pelo administrador.'));
   li.append(description);
   if(data.admin){
    const controls=element('span','','dpi-library-management');
    li.style.flexWrap='wrap';controls.style.display='flex';controls.style.flexWrap='wrap';controls.style.alignItems='center';controls.style.gap='6px';
    // The administrative key is never placed in a URL; only the authenticated list
    // contains the original link, so the ADM can review the document itself.
    if(item.source)controls.append(link('Conferir original ↗',item.source));
    const button=(label,action)=> {
     const b=element('button',label,'dpi-library-question-count');b.type='button';
     b.addEventListener('click',async()=>{
      const body={id:item.id,action};
      if(action==='allow'){
       if(!confirm('Você confirma que este material NÃO é assinado pela EL-X VET e que a licença autoriza disponibilizar o link aos jogadores?'))return;
       body.confirmNonElx=true;body.confirmRights=true;
      }
      if(action==='archive'&&!confirm('Mover este material para a lixeira da biblioteca? O arquivo original será preservado.'))return;
      if(!active())return;
      for(const el of container.querySelectorAll('button'))el.disabled=true;
      try{
       const updated=await request(body);
       if(!active())return;
       data.items=data.items.map(r=>r.id===updated.item.id?updated.item:r);render();
       status.textContent='Alteração salva no servidor.';
      }catch(e){if(active())status.textContent=e.message;}
      finally{if(active())for(const el of container.querySelectorAll('button'))el.disabled=false;}
     });
     controls.append(b);
    };
    if(item.archived)button('RESTAURAR','restore');
    else{
     button(item.allowed?'BLOQUEAR DOWNLOAD':'LIBERAR DOWNLOAD',item.allowed?'block':'allow');
     button('MOVER PARA LIXEIRA','archive');
    }
    li.append(controls);
   }
   return li;
  }
  try{
   data=await request();
   if(!active())return false;
   status.textContent=data.admin?'Somente o ADM pode liberar, bloquear ou arquivar materiais. A liberação não modifica as permissões no site de origem.':'';
   render();return true;
  }catch(e){if(active())status.textContent=e.message||'Não foi possível consultar o acervo.';return false;}
 }
 function clear(container){if(container){mountIds.delete(container);container.replaceChildren();}}
 root.DPILibraryCatalog={mount,clear};
})(window);
