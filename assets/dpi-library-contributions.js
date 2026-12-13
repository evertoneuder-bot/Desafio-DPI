(() => {
  'use strict';
  const doc=document, root=window;
  const instructions='Consulte os materiais do acervo, os artigos científicos e as referências vinculadas às questões. Os links abrem em novas abas, mantendo o jogo nesta tela. Em “questões · ver”, você encontra as perguntas associadas à referência. A disponibilidade de cada material respeita as permissões e licenças da fonte. Você também pode contribuir com novos materiais na caixa de colaboração científica.';
  const hint='Prefira artigos revisados por pares, consensos de sociedades científicas e livros técnicos de referência. Compare fontes, observe o ano de publicação, a edição e os limites de cada estudo. Use o DOI ou PMID, quando disponível, para localizar a publicação original.';
  const limit=100*1024*1024, chunkSize=2*1024*1024;
  const library=()=>doc.querySelector('#internal.on .dpi-library-page');
  function showHelp(kind){
    if(!library())return false;
    const message=kind==='instructions'?instructions:hint;
    root.ELXAssistentes?.stop?.();
    if(kind==='instructions'){
      root.dpiShowInstructionsDialog?.(message);
      const title=doc.getElementById('dpi-instructions-title');
      if(title)title.textContent='ⓘ Como usar a biblioteca';
    }else{
      root.dpiShowHintDialog?.(message);
      const title=doc.getElementById('dpi-hint-title');
      if(title)title.textContent='💡 Dica de pesquisa bibliográfica';
    }
    if(root.ELXAssistentes?.isEnabled?.()){
      root._coachLine=message;
      root.ELXAssistentes.speak(message);
    }
    return true;
  }
  for(const [name,kind] of [['dpiRequestInstructions','instructions'],['dpiRequestHint','hint']]){
    const original=root[name];
    if(typeof original==='function')root[name]=function(...args){
      if(!showHelp(kind))return original.apply(this,args);
    };
  }
  doc.addEventListener('click',event=>{
    if(!library())return;
    const button=event.target?.closest?.('#internal .dpi-help-actions button');
    if(!button)return;
    const action=button.getAttribute('onclick')||'';
    const kind=action.includes('dpiRequestInstructions')?'instructions':action.includes('dpiRequestHint')?'hint':'';
    if(kind){event.preventDefault();event.stopImmediatePropagation();showHelp(kind);}
  },true);
  async function json(body){
    const response=await fetch('/api/dpi-library-upload',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.message||'Não foi possível enviar o material.');
    return data;
  }
  function base64(bytes){
    let result='';
    for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(result);
  }
  async function checkFile(file){
    if(!file||!file.size||file.size>limit)throw Error('Selecione um PDF ou ZIP não vazio, com até 100 MB.');
    const ext=file.name.toLowerCase().split('.').pop(), b=new Uint8Array(await file.slice(0,5).arrayBuffer());
    const pdf=ext==='pdf'&&b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45;
    const zip=ext==='zip'&&b[0]===80&&b[1]===75&&b[2]===3&&b[3]===4;
    if(!pdf&&!zip)throw Error('Formato inválido. Envie um PDF ou ZIP de documentos científicos.');
    return ext;
  }
  let captchaScript;
  function loadCaptcha(){
    if(root.turnstile)return Promise.resolve();
    return captchaScript ||= new Promise((resolve,reject)=>{
      const script=doc.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;script.defer=true;script.onload=resolve;script.onerror=reject;doc.head.append(script);
    }).catch(error=>{captchaScript=null;throw error;});
  }
  function mount(){
    const page=library();
    if(!page)return;
    const help=doc.querySelector('#internal .dpi-help-actions');
    help?.querySelector('[onclick*="dpiRequestInstructions"]')?.setAttribute('aria-label','Instruções de uso da biblioteca');
    help?.querySelector('[onclick*="dpiRequestHint"]')?.setAttribute('aria-label','Dica de pesquisa bibliográfica');
    const counters=page.querySelector('.dpi-library-count');
    if(!counters||page.querySelector('[data-dpi-library-contribution]'))return;
    const card=doc.createElement('section');
    card.className='dpi-library-card';
    card.setAttribute('data-dpi-library-contribution','');
    card.innerHTML='<h3>Ajude a aprimorar o Desafio DPI!</h3><p>Cada contribuição científica poderá ajudar na elaboração de novas questões e na ampliação do nosso material de estudo. Envie artigos científicos publicados em periódicos reconhecidos, consensos e diretrizes de instituições científicas ou livros técnicos de referência em Medicina Veterinária e áreas relacionadas.</p><p><small>Formatos: PDF ou ZIP (até 100 MB por envio). Para arquivos ZIP, inclua apenas documentos em PDF e suas referências. Identifique autores, título, ano, edição e DOI ou PMID, quando disponível. Envie somente materiais cujo compartilhamento seja autorizado, sem dados pessoais ou de pacientes. Os arquivos passarão por avaliação científica e de licença antes de qualquer incorporação ao acervo.</small></p><form data-library-form><label for="dpi-library-file">Selecionar arquivo científico</label><input id="dpi-library-file" type="file" accept=".pdf,.zip,application/pdf,application/zip" required><label for="dpi-library-reference">Referência bibliográfica</label><textarea id="dpi-library-reference" rows="3" maxlength="1500" required placeholder="Autor(es), título, ano, edição e DOI/PMID ou link oficial, quando disponível. Em ZIP, identifique cada obra ou o arquivo de referências."></textarea><label class="dpi-library-consent"><input type="checkbox" required> Confirmo que posso compartilhar este material para avaliação privada e que ele não contém dados pessoais de pacientes ou tutores.</label><div data-library-captcha></div><button type="submit" class="btn secondary" disabled>ENVIAR CONTRIBUIÇÃO</button><p role="status" aria-live="polite" data-library-status>Verificando disponibilidade do envio…</p></form>';
    counters.after(card);
    const form=card.querySelector('form'), input=card.querySelector('input[type=file]'), ref=card.querySelector('textarea'), button=card.querySelector('button'), status=card.querySelector('[data-library-status]'), captcha=card.querySelector('[data-library-captcha]');
    let widget=null, proof='', configured=false, busy=false;
    const update=()=>{button.disabled=busy||!configured||!proof;};
    fetch('/api/dpi-library-upload',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(async cfg=>{
      if(!cfg.enabled){status.textContent='Recebimento de arquivos temporariamente indisponível. A área está em preparação; nenhum arquivo será enviado ou armazenado neste momento.';return;}
      await loadCaptcha();
      if(!card.isConnected)return;
      widget=root.turnstile.render(captcha,{sitekey:cfg.siteKey,callback:token=>{proof=token;update();},'expired-callback':()=>{proof='';update();},'error-callback':()=>{proof='';update();status.textContent='Não foi possível validar a proteção do envio. Tente novamente.';}});
      configured=true;status.textContent='Selecione o arquivo e informe sua referência. O envio é reservado à equipe de revisão.';update();
    }).catch(()=>{if(card.isConnected)status.textContent='Recebimento de arquivos temporariamente indisponível. Nenhum arquivo foi enviado.';});
    input.addEventListener('change',async()=>{try{await checkFile(input.files?.[0]);status.textContent=configured?'Arquivo selecionado. Complete a referência bibliográfica.':'Arquivo selecionado, mas o recebimento ainda não está disponível. Nenhum arquivo foi enviado.';}catch(error){input.value='';status.textContent=error.message;}});
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy||!configured||!proof||!form.reportValidity())return;
      const file=input.files?.[0], reference=ref.value.trim();
      if(reference.length<12){status.textContent='Informe uma referência bibliográfica identificável.';return;}
      busy=true;update();input.disabled=true;ref.disabled=true;
      try{
        const ext=await checkFile(file);
        const start=await json({action:'start',name:file.name,size:file.size,extension:ext,reference,proof});
        let offset=0, receipt='';
        while(offset<file.size){
          const bytes=new Uint8Array(await file.slice(offset,Math.min(offset+chunkSize,file.size)).arrayBuffer());
          const answer=await json({action:'chunk',token:start.token,offset,data:base64(bytes)});
          const next=offset+bytes.length;
          if(answer.next!==next||answer.done!==(next===file.size))throw Error('O armazenamento não confirmou a etapa de envio.');
          offset=next;receipt=answer.receipt||receipt;
          status.textContent='Enviando arquivo… '+Math.floor(offset/file.size*100)+'%';
        }
        if(!receipt)throw Error('O armazenamento não confirmou o recebimento.');
        form.reset();status.textContent='Material recebido para avaliação científica. Protocolo: '+receipt+'. Obrigado por contribuir!';
      }catch(error){status.textContent=error.message+' O envio não foi confirmado.';}
      finally{busy=false;input.disabled=false;ref.disabled=false;proof='';if(widget!==null&&captcha.isConnected)root.turnstile?.reset(widget);update();}
    });
  }
  const style=doc.createElement('style');
  style.textContent='[data-dpi-library-contribution] form{display:grid;gap:10px;margin-top:14px}[data-dpi-library-contribution] label{font:inherit;font-weight:650}[data-dpi-library-contribution] input[type=file],[data-dpi-library-contribution] textarea{box-sizing:border-box;width:100%;max-width:100%;border:1px solid #a8c5ce;border-radius:9px;padding:10px;background:#fff;color:#17374b;font:inherit}[data-dpi-library-contribution] .dpi-library-consent{display:flex;align-items:flex-start;gap:8px;font-size:.86em;font-weight:400;line-height:1.5}[data-dpi-library-contribution] button{justify-self:start;max-width:100%}[data-dpi-library-contribution] button:disabled{opacity:.55;cursor:not-allowed}[data-dpi-library-contribution] [role=status]{margin:0;overflow-wrap:anywhere}';
  doc.head.append(style);
  const internal=doc.getElementById('internal');
  if(internal){new MutationObserver(mount).observe(internal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});mount();}
})();
