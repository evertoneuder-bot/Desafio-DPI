(() => {
  'use strict';
  if (document.getElementById('dpi-comments')) return;
  const style=document.createElement('style');
  style.textContent=`
  .dpi-comment-row{display:flex;justify-content:center;clear:both;margin:5px 0 4px;position:relative;z-index:2}
  .dpi-comment-row .dpi-comment-trigger{display:inline-flex;align-items:center;justify-content:center;gap:7px;width:auto;min-height:36px;padding:5px 16px;background:#04273d;border:1px solid #25879a;border-radius:20px;color:#bdeef4;line-height:1.3;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .dpi-comment-trigger:hover,.dpi-comment-trigger:focus-visible{color:white;border-color:#5be4eb;background:#065265}
  #dpi-comments{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(460px,94vw);max-height:90dvh;overflow:auto;border:1px solid #2791a4;border-radius:18px;background:#052439;color:#f1fbff;padding:22px;text-align:left;font:15px/1.5 system-ui,sans-serif;box-shadow:0 18px 60px #0006}
  #dpi-comments:not([open]){display:none}
  #dpi-comments::backdrop{background:#001422c9}
  #dpi-comments h2{font:700 20px/1.3 system-ui;margin:0 0 14px;color:white;text-align:left}
  #dpi-comments p{font:inherit;color:#d7edf5;margin:10px 0}
  #dpi-comments small{display:block;color:#b7d5df;font:13px/1.45 system-ui;margin:10px 0}
  #dpi-comments a,#dpi-comments button{display:block;box-sizing:border-box;text-align:center;width:100%;min-height:42px;padding:10px;margin:10px 0 0;background:#087574;color:white;border:1px solid #47cfc6;border-radius:10px;text-decoration:none;cursor:pointer;font:600 14px/1.4 system-ui}
  #dpi-comments a+a{background:#083650;border-style:dashed}
  #dpi-comments button{background:transparent;color:#bcdee8;border:0}
  #dpi-comments :focus-visible{outline:2px solid white;outline-offset:2px}
  @media(pointer:coarse){.dpi-comment-row .dpi-comment-trigger{min-height:44px}}
  `;
  document.head.append(style);
  const dialog=document.createElement('dialog');
  dialog.id='dpi-comments';
  dialog.setAttribute('aria-labelledby','dpi-comment-title');
  dialog.innerHTML=`<h2 id="dpi-comment-title">Ajude a aprimorar o Desafio DPI!</h2>
  <p><strong>Faça parte da construção deste projeto!</strong> Seu conhecimento, sua experiência e seu aprendizado podem contribuir para identificar possíveis erros e aprimorar o jogo. Conte em qual etapa você estava, o que aconteceu, o que esperava que acontecesse e, se possível, apresente sua sugestão de melhoria.</p>
  <p>Compartilhe referências científicas, links ou documentos em PDF, quando aplicável. Não inclua dados pessoais, de tutores ou de pacientes.</p><p>Nosso objetivo é construir, de forma colaborativa, uma ferramenta de aprendizado e disseminação do conhecimento, disponibilizada gratuitamente a todos nesta fase do projeto.</p>
  <p><strong>Importante:</strong> este é um canal exclusivamente colaborativo. As contribuições serão destinadas à análise, à correção e ao desenvolvimento do jogo, sem respostas individuais ou atendimento personalizado.</p><p>Aprenda, compartilhe e participe dessa construção com a gente!</p><small>As contribuições são destinadas ao responsável pelo projeto. Escolha como colaborar. O formulário abre em outra aba.</small>
  <a href="https://docs.google.com/forms/d/e/1FAIpQLSfclx3_U0IZd9tDclW6gM7L1C2sylG2O0vrkS7AMYBhLD0b_Q/viewform" target="_blank" rel="noopener noreferrer">Comentar com texto ou links</a>
  <a href="https://docs.google.com/forms/d/e/1FAIpQLSfdtkwxymtF-yoTCx6RYC6OdhYBEQ7GFio-6EhFhjyP9px1dA/viewform" target="_blank" rel="noopener noreferrer" aria-describedby="dpi-pdf-info">Comentar e anexar PDF</a>
  <small id="dpi-pdf-info">Um PDF de até 10 MB. O anexo exige login no Google e pode identificar sua conta. Envie apenas arquivos que você pode compartilhar.</small>
  <button type="button">Voltar ao jogo</button>`;
  document.body.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  const selector='.dpi-play-footer,.dpi-wordgame-footer,#home .dpi-copy .dpi-actions,.dpi-start-section';
  const align=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const row=target.parentElement?.nextElementSibling;
      if(!row?.classList.contains('dpi-comment-row'))continue;
      const b=target.getBoundingClientRect(), r=row.getBoundingClientRect();
      const shift=b.left+b.width/2-r.left-r.width/2;
      const bound=Math.max(0,(r.width-row.firstElementChild.offsetWidth)/2);
      row.firstElementChild.style.transform='translateX('+Math.max(-bound,Math.min(bound,shift))+'px)';
    }
  });
  let observed;
  function attach(){
    if(observed&&!observed.isConnected){align.unobserve(observed);observed=null;}
    for(const footer of document.querySelectorAll(selector)){
      if(footer.nextElementSibling?.classList.contains('dpi-comment-row'))continue;
      const row=document.createElement('div');
      row.className='dpi-comment-row';
      row.innerHTML=`<button class="dpi-comment-trigger" type="button" aria-haspopup="dialog" aria-controls="dpi-comments"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 2h10a3 3 0 013 3v7a3 3 0 01-3 3H9l-5 3v-3a3 3 0 01-2-3V5a3 3 0 013-3Z"/><path d="M6 7h8M6 10h5"/></svg>Colabore com o Desafio DPI</button>`;
      row.firstElementChild.onclick=()=>dialog.showModal();
      footer.after(row);
      if(footer.matches('.dpi-play-footer,.dpi-wordgame-footer')){
        observed=footer.querySelector('button');
        if(observed)align.observe(observed);
      }
    }
  }
  attach();
  const root=document.getElementById('internal');
  if(root)new MutationObserver(attach).observe(root,{childList:true});
})();
