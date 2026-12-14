(() => {
  'use strict';
  const root=document.getElementById('internal');
  if(!root||document.getElementById('dpi-comments'))return;
  const style=document.createElement('style');
  style.textContent=`
  .dpi-comment-row{display:flex;flex-direction:column;align-items:center;gap:5px;clear:both;margin:5px 0 4px;position:relative;z-index:2}
  .dpi-comment-row .dpi-comment-trigger{display:inline-flex;align-items:center;justify-content:center;gap:7px;width:auto;min-height:36px;padding:5px 16px;background:#04273d;border:1px solid #25879a;border-radius:20px;color:#bdeef4;line-height:1.3;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .dpi-comment-note{max-width:42ch;margin:0 12px 4px;color:#bdeef4;font:inherit;font-size:13px;line-height:1.4;text-align:center}
  .dpi-comment-trigger:hover,.dpi-comment-trigger:focus-visible{color:white;border-color:#5be4eb;background:#065265}
  #dpi-comments{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(460px,94vw);max-height:90dvh;overflow:auto;border:1px solid #2791a4;border-radius:18px;background:#052439;color:#f1fbff;padding:22px;text-align:left;font:15px/1.5 system-ui,sans-serif;box-shadow:0 18px 60px #0006}
  #dpi-comments:not([open]){display:none}
  #dpi-comments::backdrop{background:#001422c9}
  #dpi-comments h2{font:700 20px/1.3 system-ui;margin:0 0 14px;color:white;text-align:left}
  #dpi-comments p{font:inherit;color:#d7edf5;margin:10px 0}
  #dpi-comments small{display:block;color:#b7d5df;font:13px/1.45 system-ui;margin:10px 0}
  #dpi-comments a,#dpi-comments button{display:block;box-sizing:border-box;text-align:center;width:100%;min-height:42px;padding:10px;margin:10px 0 0;background:#087574;color:white;border:1px solid #47cfc6;border-radius:10px;text-decoration:none;cursor:pointer;font:600 14px/1.4 system-ui}
  #dpi-comments textarea{box-sizing:border-box;width:100%;font:inherit;resize:vertical}
  #dpi-comments [data-collab-submit]:disabled{opacity:.55;cursor:not-allowed}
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
  <div class="dpi-collab-duo" aria-hidden="true"><div class="dpi-collab-actor"><canvas class="dpi-collab-canvas" data-persona="male" width="800" height="960"></canvas><span>Tom</span></div><div class="dpi-collab-actor"><canvas class="dpi-collab-canvas" data-persona="female" width="800" height="960"></canvas><span>Fernanda</span></div></div>
  <button class="dpi-collab-control" type="button" data-collab-listen>Ouvir as instruções</button><small data-collab-voice role="status"></small>
  <section data-collab-instructions>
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
  </section>
  <form data-collab-form>
  <label for="dpi-comment-text">Seu comentário</label>
  <textarea id="dpi-comment-text" rows="4" maxlength="4000" data-collab-text></textarea>
  <button class="dpi-collab-control" type="button" data-collab-attach>Anexar arquivos</button>
  <input type="file" multiple hidden data-collab-file>
  <small data-collab-files>Até 5 arquivos e 3 MiB no total, incluindo a gravação. Evite dados de pacientes e tutores.</small>
  <section class="dpi-collab-record" aria-label="Comentário em áudio"><strong>Colaborar por áudio</strong>
  <p>Grave até 90 segundos. Você poderá ouvir antes de enviar.</p>
  <button class="dpi-collab-control" type="button" data-collab-record>Gravar comentário</button>
  <audio controls hidden data-collab-preview></audio>
  <small data-collab-status role="status"></small>
  <button hidden class="dpi-collab-control" type="button" data-collab-clear>Descartar áudio</button></section>
  <div data-collab-captcha></div>
  <button class="dpi-collab-control" type="submit" data-collab-submit disabled>Enviar comentário</button>
  <small data-collab-result role="status"></small>
  </form>
  <label><input type="checkbox" data-collab-skip-intro> Não mostrar esta mensagem novamente</label>
  <button type="button" data-collab-close>Voltar ao jogo</button>`;
  document.body.append(dialog);
  const get=key=>dialog.querySelector('[data-collab-'+key+']');
  const voiceStatus=get('voice'), listen=get('listen'), record=get('record'), preview=get('preview'), fileInput=get('file'), status=get('status'), clear=get('clear');
  const skipIntro=get('skip-intro'),instructions=get('instructions');
  const introPreference='dpi-collab-skip-intro-v1';
  try{skipIntro.checked=localStorage.getItem(introPreference)==='1';}catch{}
  skipIntro.onchange=()=>{
    try{localStorage.setItem(introPreference,skipIntro.checked?'1':'0');}catch{}
    instructions.hidden=skipIntro.checked;
    if(skipIntro.checked){stopIntro();voiceStatus.textContent='';}
  };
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

  // Collaboration uses its own player and stops game speech when its introduction begins.
  let voiceRun=0,voiceController=null,voiceAudio=null,voiceURL=null,voiceActive=false,activePersona=null;
  let stream=null,recorder=null,recordTimer=null,recordingRequest=0,clipURL=null,clipFile=null;
  const maxBytes=3*1024*1024, maxFiles=5;
  let widget, captchaReady, proof="", sending=false;
  const submit=get("submit"), result=get("result"), text=get("text"), attachFiles=get("attach");
  const updateSubmit=()=>{submit.disabled=sending||!proof||recorder?.state==="recording"||record.disabled;};
  const voiceCache=new Map();
  const silence='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  const assetBase=new URL('/assets/fsm/',location.origin);
  let actorsPromise=null,frameId=0;
  function animateCollab(){
    if(!actorsPromise)actorsPromise=Promise.all([
      import(new URL('sprite-renderer.js',assetBase).href),
      import(new URL('acting-clips.js',assetBase).href),
      import(new URL('acting-mouths.js',assetBase).href)
    ]).then(async ([{SpriteRenderer},{actingClips},{mouths}])=>{
      return Promise.all([...dialog.querySelectorAll('.dpi-collab-canvas')].map(async canvas=>{
        const name=canvas.dataset.persona==='female'?'Fernanda':'Tom';
        const renderer=new SpriteRenderer(canvas,actingClips(name)),mouth=new Image(),m=mouths[name];
        mouth.src=m.src;await renderer.load();
        return {canvas,renderer,mouth,m};
      }));
    }).catch(()=>{actorsPromise=null;return [];});
    actorsPromise.then(actors=>{
      if(!dialog.open||frameId||!actors.length)return;
      const begin=performance.now();
      function frame(now){
        frameId=0;if(!dialog.open)return;
        const elapsed=(now-begin)/1000;
        for(const {canvas,renderer,mouth,m} of actors){
          const speaking=activePersona===canvas.dataset.persona&&voiceAudio&&!voiceAudio.paused&&!voiceAudio.ended;
          const time=speaking?voiceAudio.currentTime:elapsed;
          const blink=!speaking&&elapsed%4.3>4.15;
          renderer.render({state:speaking?'TALK':'IDLE_QUIZ',time,weight:1,previous:null,blink});
          if(speaking&&mouth.complete&&mouth.naturalWidth){
            const ctx=renderer.context,base=Math.min(canvas.width/400,canvas.height/480),scale=base*renderer.characterScale;
            ctx.globalAlpha=.18+.78*Math.sin(time*15)**2;
            ctx.drawImage(mouth,canvas.width/2+(m.x-200)*scale,canvas.height-4*base+(m.y-465)*scale,m.w*scale,m.h*scale);
            ctx.globalAlpha=1;
          }
        }
        frameId=requestAnimationFrame(frame);
      }
      frameId=requestAnimationFrame(frame);
    });
  }
  function stopIntro(){
    voiceRun++;voiceController?.abort();voiceController=null;
    if(voiceAudio){voiceAudio.pause();voiceAudio.removeAttribute('src');voiceAudio.load();voiceAudio=null;}
    if(voiceURL){URL.revokeObjectURL(voiceURL);voiceURL=null;}
    voiceActive=false;activePersona=null;listen.textContent='Ouvir as instruções';
  }
  function voiceAllowed(){
    try{return localStorage.getItem('dpi-casual-audio')!=='0'&&JSON.parse(localStorage.getItem('dpiSettingsV8')||'{}').voice!==false;}catch{return true;}
  }
  function waitForPlayback(player,signal){
    return new Promise((resolve,reject)=>{
      const finish=error=>{signal.removeEventListener('abort',cancel);player.onended=null;player.onerror=null;error?reject(error):resolve();};
      const cancel=()=>finish(Error('cancelled'));
      if(signal.aborted){cancel();return;}
      signal.addEventListener('abort',cancel,{once:true});
      player.onended=()=>finish();player.onerror=()=>finish(Error('playback'));
      player.play().catch(finish);
    });
  }
  async function speakIntro(){
    stopIntro();
    if(!dialog.open)return;
    if(!voiceAllowed()){voiceStatus.textContent='A voz está desativada nas configurações do jogo.';return;}
    if(recorder?.state==='recording'||stream){voiceStatus.textContent='Finalize a gravação antes de ouvir.';return;}
    window.ELXAssistentes?.stop?.();
    preview.pause();
    const run=voiceRun;voiceActive=true;listen.textContent='Parar narração';voiceStatus.textContent='Preparando as vozes de Tom e Fernanda…';
    voiceController=new AbortController();const signal=voiceController.signal;
    const player=new Audio();voiceAudio=player;player.setAttribute('playsinline','');player.preload='auto';
    player.src=silence;
    const activation=player.play().catch(()=>{});
    try{
      await activation;
      for(const [index,turn] of intro.entries()){
        if(signal.aborted||run!==voiceRun||!dialog.open)return;
        let blob=voiceCache.get(index);
        if(!blob){
          const response=await fetch('/api/tts',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:turn.text,gender:turn.persona}),signal});
          if(!response.ok)throw Error('HTTP '+response.status);
          if(!/^audio\//i.test(response.headers.get('content-type')||''))throw Error('formato inválido');
          blob=await response.blob();
          if(!blob.size||blob.size>6*1024*1024)throw Error('áudio inválido');
          if(signal.aborted||run!==voiceRun||!dialog.open)return;
          voiceCache.set(index,blob);
        }
        if(signal.aborted||run!==voiceRun||!dialog.open)return;
        voiceURL=URL.createObjectURL(blob);player.src=voiceURL;
        player.volume=turn.persona==='male'?1:.82;
        player.onplaying=()=>{if(run===voiceRun){activePersona=turn.persona;voiceStatus.textContent=turn.persona==='male'?'Tom está falando…':'Fernanda está falando…';}};
        await waitForPlayback(player,signal);
        if(run!==voiceRun)return;
        activePersona=null;player.onplaying=null;URL.revokeObjectURL(voiceURL);voiceURL=null;
      }
      if(run===voiceRun){stopIntro();voiceStatus.textContent='';}
    }catch(error){
      if(run===voiceRun){
        stopIntro();
        const detail=/^HTTP \d{3}$/.test(error.message)?' ('+error.message+')':'';
        voiceStatus.textContent='Não foi possível iniciar a voz neural'+detail+'. Toque em Ouvir para tentar novamente.';
      }
    }
  }
  window.addEventListener('elx-speech-start',()=>{
    if(!dialog.open||!voiceActive)return;
    queueMicrotask(()=>{
      if(dialog.open&&voiceActive)window.ELXAssistentes?.stop?.();
    });
  });
  listen.onclick=()=>{if(voiceActive)stopIntro();else speakIntro();};
  function releaseStream(){if(recordTimer)clearTimeout(recordTimer);recordTimer=null;stream?.getTracks().forEach(t=>t.stop());stream=null;}
  function resetClip(){
    preview.pause();preview.removeAttribute('src');preview.load();
    if(clipURL)URL.revokeObjectURL(clipURL);
    clipURL=null;clipFile=null;preview.hidden=true;clear.hidden=true;
  }
  function displayClip(blob,name){
    if(!blob.size||blob.size>maxBytes){status.textContent='Grave um áudio menor para respeitar o limite de 3 MiB.';return;}
    resetClip();
    clipFile=new File([blob],name,{type:blob.type});
    clipURL=URL.createObjectURL(blob);preview.src=clipURL;preview.hidden=false;clear.hidden=false;
    status.textContent='Áudio pronto para ouvir e enviar junto com o comentário.';
  }
  function stopRecording(){if(recorder?.state==='recording')recorder.stop();else releaseStream();}
  record.onclick=async()=>{
    if(recorder?.state==='recording'){stopRecording();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder!=='function'){status.textContent='Gravação não disponível neste navegador. Selecione um arquivo de áudio do aparelho.';return;}
    stopIntro();preview.pause();const request=++recordingRequest;
    record.disabled=true;updateSubmit();status.textContent='Aguardando autorização do microfone…';
    try{
      const inputStream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(request!==recordingRequest||!dialog.open){inputStream.getTracks().forEach(t=>t.stop());return;}
      stream=inputStream;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported?.(t));
      const active=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);recorder=active;const chunks=[];
      active.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      active.onstop=()=>{releaseStream();recorder=null;record.textContent='Gravar comentário';if(request!==recordingRequest||!dialog.open)return;const type=active.mimeType||chunks[0]?.type||'audio/webm',ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';displayClip(new Blob(chunks,{type}),'comentario.'+ext);updateSubmit();};
      active.onerror=()=>{recordingRequest++;releaseStream();recorder=null;record.textContent='Gravar comentário';status.textContent='Falha na gravação. Tente novamente.';updateSubmit();};
      active.start();record.textContent='Parar gravação';status.textContent='Gravando… máximo de 90 segundos.';recordTimer=setTimeout(stopRecording,90000);
    }catch{releaseStream();status.textContent='Microfone não autorizado ou indisponível. Você também pode selecionar um áudio.';}
    finally{record.disabled=false;updateSubmit();}
  };
  async function prepareCaptcha(){
    if(widget!==undefined)return;
    try{
      const response=await fetch('/api/dpi-comments',{cache:'no-store'});
      const config=await response.json();
      if(!response.ok||!config.enabled)throw Error();
      if(!window.turnstile){
        captchaReady ||= new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.onload=resolve;script.onerror=()=>{script.remove();reject(Error());};
          document.head.append(script);
        }).catch(error=>{captchaReady=null;throw error;});
        await captchaReady;
      }
      if(widget!==undefined||!dialog.open)return;
      const invalidate=()=>{proof='';updateSubmit();};
      widget=window.turnstile.render(get('captcha'),{
        sitekey:config.siteKey,action:'dpi_comment',
        callback:token=>{proof=token;updateSubmit();},
        'expired-callback':invalidate,'error-callback':invalidate
      });
    }catch{result.textContent='Envio temporariamente indisponível. Nenhum comentário foi enviado.';}
  }
  async function encodeFile(file){
    const bytes=new Uint8Array(await file.arrayBuffer());
    let raw='';
    for(let offset=0;offset<bytes.length;offset+=8192)raw+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
    return {name:file.name.slice(0,150),data:btoa(raw)};
  }
  attachFiles.onclick=()=>fileInput.click();
  fileInput.onchange=()=>{get('files').textContent=[...fileInput.files].map(file=>file.name).join(', ')||'Até 5 arquivos e 3 MiB no total, incluindo a gravação.';};
  get('form').onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    const files=[...fileInput.files];
    if(clipFile)files.push(clipFile);
    if(!text.value.trim()&&!files.length){result.textContent='Escreva um comentário, grave um áudio ou anexe arquivos.';return;}
    if(files.length>maxFiles||files.some(file=>!file.size)||files.reduce((sum,file)=>sum+file.size,0)>maxBytes){
      result.textContent='Selecione até 5 arquivos não vazios, com até 3 MiB no total, incluindo o áudio.';return;
    }
    sending=true;updateSubmit();
    for(const control of [text,attachFiles,record,clear,get('close')])control.disabled=true;
    result.textContent='Enviando comentário…';
    try{
      const stage=(document.querySelector('#internal h2,#internal h1')?.textContent||document.title).trim().slice(0,150);
      const response=await fetch('/api/dpi-comments',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text.value,stage,proof,files:await Promise.all(files.map(encodeFile))})});
      const data=await response.json();
      if(!response.ok||!data.receipt)throw Error(data.message||'O recebimento não foi confirmado.');
      get('form').reset();fileInput.onchange();resetClip();status.textContent='';
      result.textContent='Comentário recebido. Protocolo: '+data.receipt;
    }catch(error){result.textContent=error.message||'O recebimento não foi confirmado.';}
    finally{
      sending=false;proof='';
      for(const control of [text,attachFiles,record,clear,get('close')])control.disabled=false;
      updateSubmit();if(widget!==undefined)window.turnstile.reset(widget);
    }
  };
  preview.onplay=()=>stopIntro();
  clear.onclick=()=>{resetClip();status.textContent='Áudio descartado. Você pode gravar novamente.';};
  dialog.addEventListener('cancel',event=>{if(sending)event.preventDefault();});
  dialog.addEventListener('close',()=>{stopIntro();if(frameId)cancelAnimationFrame(frameId);frameId=0;voiceStatus.textContent='';recordingRequest++;stopRecording();record.textContent='Gravar comentário';});
  get('close').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  const activePlay='.question-text,.dpi-round-question,.dpi-case-question,.dpi-hg-game,.dpi-ws-cell,.cwcell,.miniStage > p';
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
    const footer=root.querySelector('.dpi-play-footer,.dpi-wordgame-footer');
    if(!footer)return;
    const currentRow=footer.nextElementSibling;
    if(!root.querySelector(activePlay)){
      if(currentRow?.classList.contains('dpi-comment-row'))currentRow.remove();
      if(observed){align.unobserve(observed);observed=null;}
      return;
    }
    if(currentRow?.classList.contains('dpi-comment-row'))return;
    const row=document.createElement('div');
    row.className='dpi-comment-row';
    row.innerHTML=`<button class="dpi-comment-trigger" type="button" aria-haspopup="dialog" aria-controls="dpi-comments"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 2h10a3 3 0 013 3v7a3 3 0 01-3 3H9l-5 3v-3a3 3 0 01-2-3V5a3 3 0 013-3Z"/><path d="M6 7h8M6 10h5"/></svg>Enviar avaliação</button><p class="dpi-comment-note">Envie uma mensagem de avaliação e ajude a aprimorar o Desafio DPI.</p>`;
    row.firstElementChild.onclick=()=>{instructions.hidden=skipIntro.checked;dialog.showModal();prepareCaptcha();if(!skipIntro.checked)speakIntro();animateCollab();};
    footer.after(row);
    observed=footer.querySelector('button');
    if(observed)align.observe(observed);
  }
  attach();
  new MutationObserver(attach).observe(root,{childList:true,subtree:true});
})();
