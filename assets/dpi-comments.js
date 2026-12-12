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
  #dpi-comments .dpi-collab-duo{display:flex;justify-content:center;gap:12px;height:106px;overflow:hidden}
  #dpi-comments .dpi-collab-actor{width:88px;min-width:0;height:106px;overflow:hidden;text-align:center;position:relative}
  #dpi-comments .dpi-collab-actor canvas{width:100%!important;height:86px!important;left:0!important;position:relative!important}
  #dpi-comments .dpi-collab-actor span{font-size:12px;color:#bdeef4}
  #dpi-comments .dpi-collab-control{background:#083650;border:1px solid #25879a;color:white}
  #dpi-comments .dpi-collab-record{border:1px solid #25879a;border-radius:10px;padding:10px;margin-top:12px}
  #dpi-comments audio{width:100%;margin-top:8px}
  #dpi-comments [hidden]{display:none!important}
  #dpi-comments :focus-visible{outline:2px solid white;outline-offset:2px}
  @media(pointer:coarse){.dpi-comment-row .dpi-comment-trigger{min-height:44px}}
  `;
  document.head.append(style);
  const dialog=document.createElement('dialog');
  dialog.id='dpi-comments';
  dialog.setAttribute('aria-labelledby','dpi-comment-title');
  dialog.innerHTML=`<h2 id="dpi-comment-title">Faça parte da evolução do Desafio DPI!</h2>
  <div class="dpi-collab-duo" aria-hidden="true"><div class="dpi-collab-actor"><canvas class="dpi-acting-canvas" data-persona="male" width="800" height="960"></canvas><span>Tom</span></div><div class="dpi-collab-actor"><canvas class="dpi-acting-canvas" data-persona="female" width="800" height="960"></canvas><span>Fernanda</span></div></div>
  <button class="dpi-collab-control" type="button" data-collab-listen>Ouvir Tom e Fernanda</button><small data-collab-voice role="status"></small>
  <p>O Desafio DPI foi desenvolvido com fundamentação científica, referências bibliográficas e conhecimentos técnicos da medicina veterinária, com o propósito de transformar o treinamento em diagnóstico por imagem em uma experiência interativa, educativa e divertida.</p>
  <p>As referências científicas utilizadas na elaboração das questões e respostas estão disponíveis para consulta de todos no Banco Bibliográfico, acessível pela página principal do Desafio DPI.</p>
  <p>A medicina é uma ciência em constante evolução, na qual diferentes interpretações, abordagens diagnósticas, protocolos e perspectivas científicas podem coexistir e se complementar.</p>
  <p>Como o projeto está em fase de testes e aprimoramento, sua participação é muito importante!</p>
  <p>Convidamos você a contribuir com seus conhecimentos, experiências, sugestões, questionamentos, interpretações alternativas e identificação de possíveis inconsistências científicas, didáticas ou operacionais.</p>
  <p>Todas as contribuições serão apreciadas. As questões de natureza científica serão avaliadas com base nas evidências e referências disponíveis, podendo resultar em correções, atualizações, complementações ou na apresentação de diferentes perspectivas científicas.</p>
  <p>Você poderá contribuir por meio de textos, áudios, vídeos, documentos e links de referências.</p>
  <p>As contribuições serão destinadas exclusivamente ao desenvolvimento e aprimoramento do projeto, sem respostas individuais ou compromisso de incorporação automática ao conteúdo.</p>
  <p><strong>Nosso objetivo é transformar o aprendizado em diversão, sem abrir mão do rigor científico, da qualidade técnica e da responsabilidade educacional.</strong></p>
  <p>Participe dessa construção e ajude a ampliar o acesso gratuito ao conhecimento!</p>
  <small>As contribuições são destinadas ao responsável pelo projeto. Escolha como colaborar. O formulário abre em outra aba.</small>
  <a href="https://docs.google.com/forms/d/e/1FAIpQLSfclx3_U0IZd9tDclW6gM7L1C2sylG2O0vrkS7AMYBhLD0b_Q/viewform" target="_blank" rel="noopener noreferrer">Comentar com texto ou links</a>
  <a href="https://docs.google.com/forms/d/e/1FAIpQLSfdtkwxymtF-yoTCx6RYC6OdhYBEQ7GFio-6EhFhjyP9px1dA/viewform" target="_blank" rel="noopener noreferrer" aria-describedby="dpi-pdf-info">Comentar e anexar PDF</a>
  <small id="dpi-pdf-info">Um PDF de até 10 MB. O anexo exige login no Google e pode identificar sua conta. Envie apenas arquivos que você pode compartilhar.</small>
  <section class="dpi-collab-record" aria-label="Comentário em áudio"><strong>Colaborar por áudio</strong>
  <p>Grave até 90 segundos ou escolha um áudio do aparelho. Você poderá ouvir antes de enviar.</p>
  <button class="dpi-collab-control" type="button" data-collab-record>Gravar comentário</button>
  <label>Ou selecionar áudio <input type="file" accept="audio/*" data-collab-file></label>
  <audio controls hidden data-collab-preview></audio>
  <a hidden data-collab-download>Salvar áudio no aparelho</a>
  <a hidden data-collab-email>Abrir e-mail para enviar áudio</a>
  <small data-collab-status role="status">O envio por e-mail exige anexar o arquivo salvo e confirmar o envio. Não há resposta individual.</small>
  <button hidden class="dpi-collab-control" type="button" data-collab-clear>Descartar áudio</button></section>
  <button type="button" data-collab-close>Voltar ao jogo</button>`;
  document.body.append(dialog);
  const get=key=>dialog.querySelector('[data-collab-'+key+']');
  const voiceStatus=get('voice'), listen=get('listen'), record=get('record'), preview=get('preview'), fileInput=get('file'), download=get('download'), email=get('email'), status=get('status'), clear=get('clear');
  const intro=[
  {
    "persona": "male",
    "text": "Faça parte da evolução do Desafio DPI!"
  },
  {
    "persona": "female",
    "text": "O Desafio DPI foi desenvolvido com fundamentação científica, referências bibliográficas e conhecimentos técnicos da medicina veterinária, com o propósito de transformar o treinamento em diagnóstico por imagem em uma experiência interativa, educativa e divertida."
  },
  {
    "persona": "male",
    "text": "As referências científicas utilizadas na elaboração das questões e respostas estão disponíveis para consulta de todos no Banco Bibliográfico, acessível pela página principal do Desafio DPI. A medicina é uma ciência em constante evolução, na qual diferentes interpretações, abordagens diagnósticas, protocolos e perspectivas científicas podem coexistir e se complementar."
  },
  {
    "persona": "female",
    "text": "Como o projeto está em fase de testes e aprimoramento, sua participação é muito importante! Convidamos você a contribuir com seus conhecimentos, experiências, sugestões, questionamentos, interpretações alternativas e identificação de possíveis inconsistências científicas, didáticas ou operacionais. Todas as contribuições serão apreciadas. As questões de natureza científica serão avaliadas com base nas evidências e referências disponíveis, podendo resultar em correções, atualizações, complementações ou na apresentação de diferentes perspectivas científicas."
  },
  {
    "persona": "male",
    "text": "Você poderá contribuir por meio de textos, áudios, vídeos, documentos e links de referências. As contribuições serão destinadas exclusivamente ao desenvolvimento e aprimoramento do projeto, sem respostas individuais ou compromisso de incorporação automática ao conteúdo."
  },
  {
    "persona": "female",
    "text": "Nosso objetivo é transformar o aprendizado em diversão, sem abrir mão do rigor científico, da qualidade técnica e da responsabilidade educacional. Participe dessa construção e ajude a ampliar o acesso gratuito ao conhecimento!"
  }
];
  let voiceRun=0,voiceController=null,voiceAudio=null,voiceURL=null,voiceActive=false,stream=null,recorder=null,recordTimer=null,recordingRequest=0,clipURL=null,clipFile=null;
  const notify=(name,detail={})=>window.dispatchEvent(new CustomEvent(name,{detail}));
  function stopIntro(){
    voiceRun++;voiceController?.abort();voiceController=null;
    if(voiceAudio){voiceAudio.pause();voiceAudio.removeAttribute('src');voiceAudio.load();voiceAudio=null;}
    if(voiceURL){URL.revokeObjectURL(voiceURL);voiceURL=null;}
    if(voiceActive){window.ELXAssistentes?.stop?.();notify('elx-speech-end');}
    voiceActive=false;listen.textContent='Ouvir Tom e Fernanda';
  }
  function voiceAllowed(){
    if(window.ELXAssistentes)return window.ELXAssistentes.isEnabled?.()===true;
    try{return localStorage.getItem('dpi-casual-audio')!=='0'&&JSON.parse(localStorage.getItem('dpiSettingsV8')||'{}').voice!==false;}catch{return true;}
  }
  async function speakIntro(){
    stopIntro();
    if(!voiceAllowed()){voiceStatus.textContent='A voz está desativada nas configurações do jogo.';return;}
    if(recorder?.state==='recording'||stream){voiceStatus.textContent='Finalize a gravação antes de ouvir.';return;}
    preview.pause();const run=voiceRun;voiceActive=true;listen.textContent='Parar narração';voiceStatus.textContent='Preparando as vozes de Tom e Fernanda…';
    const assistant=window.ELXAssistentes;
    if(assistant?.speak){
      assistant.stop?.();
      // Prepare the existing media output synchronously during the opening click.
      window.ELXVoicePlayback?.activate?.()?.catch?.(()=>{});
      const done=()=>{if(run!==voiceRun)return;voiceActive=false;listen.textContent='Ouvir Tom e Fernanda';voiceStatus.textContent='';};
      const accepted=assistant.speak(intro.map(t=>(t.persona==='male'?'Tom: ':'Fernanda: ')+t.text).join('\n'),'male',true,done);
      if(accepted===false){stopIntro();voiceStatus.textContent='Narração indisponível. Tente novamente.';}
      return;
    }
    voiceController=new AbortController();
    const signal=voiceController.signal;
    // Unlock a single reusable audio element during the trusted click, before fetching.
    const player=new Audio();voiceAudio=player;player.setAttribute('playsinline','');player.preload='auto';
    player.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
    const activation=player.play().catch(()=>{});
    try{
      for(const turn of intro){
        const response=await fetch('/api/tts',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:turn.text,gender:turn.persona}),signal});
        if(!response.ok)throw Error('voice-unavailable');
        const blob=await response.blob();
        await activation;
        if(run!==voiceRun||!dialog.open)return;
        voiceURL=URL.createObjectURL(blob);player.src=voiceURL;
        player.onplaying=()=>{if(run===voiceRun){voiceStatus.textContent=turn.persona==='male'?'Tom está falando…':'Fernanda está falando…';notify('elx-speech-start',{persona:turn.persona,audio:player,text:turn.text});}};
        await new Promise((resolve,reject)=>{const cancel=()=>finish(Error('cancelled'));const finish=error=>{signal.removeEventListener('abort',cancel);player.onended=null;player.onerror=null;error?reject(error):resolve();};player.onended=()=>finish();player.onerror=()=>finish(Error('playback'));signal.addEventListener('abort',cancel,{once:true});player.play().catch(finish);});
        if(run!==voiceRun)return;notify('elx-speech-end');URL.revokeObjectURL(voiceURL);voiceURL=null;
      }
      if(run===voiceRun){stopIntro();voiceStatus.textContent='';}
    }catch{if(run===voiceRun){stopIntro();voiceStatus.textContent='Não foi possível iniciar a voz neural. Toque em Ouvir para tentar novamente.';}}
  }
  window.addEventListener('elx-speech-start',e=>{if(dialog.open&&voiceActive&&window.ELXAssistentes)voiceStatus.textContent=e.detail?.persona==='female'?'Fernanda está falando…':'Tom está falando…';});
  window.addEventListener('elx-voice-unavailable',()=>{if(dialog.open&&voiceActive){stopIntro();voiceStatus.textContent='Voz neural indisponível. Tente novamente.';}});
  listen.onclick=()=>{if(voiceActive)stopIntro();else speakIntro();};
  function releaseStream(){if(recordTimer)clearTimeout(recordTimer);recordTimer=null;stream?.getTracks().forEach(t=>t.stop());stream=null;}
  function resetClip(){preview.pause();preview.removeAttribute('src');preview.load();if(clipURL)URL.revokeObjectURL(clipURL);clipURL=null;clipFile=null;for(const element of [preview,download,email,clear])element.hidden=true;fileInput.value='';}
  function displayClip(blob,name){
    resetClip();
    if(!blob.size||blob.size>10*1024*1024){status.textContent='O áudio precisa ter até 10 MB e não pode estar vazio.';return;}
    clipFile=blob;clipURL=URL.createObjectURL(blob);preview.src=clipURL;download.href=clipURL;download.download=name;
    const subject='Colaboração Desafio DPI — áudio';
    const stage=(document.querySelector('#internal h2,#internal h1')?.textContent||document.title||'Capa').trim().slice(0,150);
    email.href='mailto:everton.euder@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent('Etapa: '+stage+'\n\nAnexe o áudio salvo a esta mensagem. Não inclua dados pessoais de tutores ou pacientes.');
    for(const element of [preview,download,email,clear])element.hidden=false;
    status.textContent='Áudio pronto para revisão. Salve o arquivo, abra o e-mail e anexe-o antes de enviar. O jogo não envia automaticamente.';
  }
  function stopRecording(){if(recorder?.state==='recording')recorder.stop();else releaseStream();}
  record.onclick=async()=>{
    if(recorder?.state==='recording'){stopRecording();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder!=='function'){status.textContent='Gravação não disponível neste navegador. Selecione um arquivo de áudio do aparelho.';return;}
    stopIntro();window.ELXAssistentes?.stop?.();window.ELXConversation?.stopListening?.();preview.pause();const request=++recordingRequest;
    record.disabled=true;status.textContent='Aguardando autorização do microfone…';
    try{
      const inputStream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(request!==recordingRequest||!dialog.open){inputStream.getTracks().forEach(t=>t.stop());return;}
      stream=inputStream;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported?.(t));
      const active=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);recorder=active;const chunks=[];
      active.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      active.onstop=()=>{releaseStream();recorder=null;record.textContent='Gravar comentário';if(request!==recordingRequest||!dialog.open)return;const type=active.mimeType||chunks[0]?.type||'audio/webm',ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';displayClip(new Blob(chunks,{type}),'colaboracao-dpi-'+Date.now()+'.'+ext);};
      active.onerror=()=>{recordingRequest++;releaseStream();recorder=null;record.textContent='Gravar comentário';status.textContent='Falha na gravação. Tente novamente.';};
      active.start();record.textContent='Parar gravação';status.textContent='Gravando… máximo de 90 segundos.';recordTimer=setTimeout(stopRecording,90000);
    }catch{releaseStream();status.textContent='Microfone não autorizado ou indisponível. Você também pode selecionar um áudio.';}
    finally{record.disabled=false;}
  };
  fileInput.onchange=()=>{const f=fileInput.files?.[0];if(!f)return;stopIntro();if(recorder?.state==='recording'){recordingRequest++;stopRecording();}if(f.type&&!f.type.startsWith('audio/')){status.textContent='Selecione um arquivo de áudio válido.';return;}displayClip(f,f.name);};
  preview.onplay=()=>{stopIntro();window.ELXAssistentes?.stop?.();};
  clear.onclick=()=>{resetClip();status.textContent='Áudio descartado. Você pode gravar novamente.';};
  dialog.addEventListener('close',()=>{stopIntro();recordingRequest++;stopRecording();resetClip();record.textContent='Gravar comentário';status.textContent='O envio por e-mail exige anexar o arquivo salvo e confirmar o envio. Não há resposta individual.';});
  get('close').onclick=()=>dialog.close();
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
      row.firstElementChild.onclick=()=>{dialog.showModal();speakIntro();};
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
