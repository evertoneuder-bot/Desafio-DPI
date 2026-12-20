(() => {
  'use strict';
  if (window.dpiPwaInitialized) return;
  window.dpiPwaInitialized = true;
  const installed = () => window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true || installedDuringVisit;
  let installedDuringVisit = false, deferredPrompt = null, baseline = null, checking = false;
  let diagnostic = null;
  const diagnostics = {manifest:'Verificando',worker:'Verificando',native:'Ainda não disponibilizada'};
  function report(key,value) {diagnostics[key]=value;if(diagnostic)diagnostic.textContent=Object.entries(diagnostics).map(([k,v])=>k+': '+v).join(' | ');}
  function link(rel, href) {
    if (document.head.querySelector('link[rel="' + rel + '"]')) return;
    const node = document.createElement('link'); node.rel = rel; node.href = href; document.head.append(node);
  }
  link('manifest', '/manifest.webmanifest');
  link('apple-touch-icon', '/assets/dpi-icon-180.png');
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function notice(id, message, actionText, action) {
    if (document.getElementById(id)) return;
    const box = document.createElement('aside'); box.id = id; box.setAttribute('role', 'status');
    Object.assign(box.style, {position:'fixed',bottom:'max(12px, env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',width:'min(420px, calc(100% - 24px))',boxSizing:'border-box',padding:'14px',background:'#031a2c',color:'#fff',border:'1px solid #73d83d',borderRadius:'12px',zIndex:'2147483000',font:'inherit',boxShadow:'0 4px 16px #0007'});
    const text = document.createElement('p'); text.textContent = message; text.style.margin = '0 0 12px';
    const row = document.createElement('div'); Object.assign(row.style,{display:'flex',gap:'8px',flexWrap:'wrap'});
    const btn = document.createElement('button'); btn.type='button'; btn.textContent=actionText;
    const close = document.createElement('button'); close.type='button'; close.textContent='Agora não';
    for (const b of [btn,close]) Object.assign(b.style,{font:'inherit',padding:'8px 12px',borderRadius:'8px',cursor:'pointer',border:'1px solid #73d83d'});
    Object.assign(btn.style,{background:'#73d83d',color:'#031a2c'}); Object.assign(close.style,{background:'transparent',color:'#fff'});
    btn.addEventListener('click', action); close.addEventListener('click', () => box.remove());
    row.append(btn,close); box.append(text,row); document.body.append(box);
    return {box,text,row,btn,close};
  }
  async function install() {
    if (installed()) return;
    if (deferredPrompt) {
      const prompt = deferredPrompt; deferredPrompt = null;
      try { await prompt.prompt(); const choice = await prompt.userChoice;
        if (choice?.outcome === 'accepted') document.getElementById('dpi-install-offer')?.remove();
        return;
      } catch { /* fallback instructions */ }
    }
    showInstallHelp();
  }
  function arrivedForInstall() {
    try { return new URL(window.location.href).searchParams.get('instalar') === '1'; }
    catch { return false; }
  }
  function showInstallHelp() {
    if (installed() || document.getElementById('dpi-install-help')) return;
    document.getElementById('dpi-install-offer')?.remove();
    const android = /Android/i.test(ua);
    const message = ios
      ? 'No Safari, toque em Compartilhar e, se disponível, em Adicionar à Tela de Início.'
      : android
        ? 'A instalação automática ainda não foi disponibilizada. Abra o jogo no Chrome, toque nos três pontos e procure Instalar app ou Adicionar à tela inicial. Se não aparecer, continue jogando normalmente.'
        : 'A instalação automática ainda não foi disponibilizada. No Chrome ou Edge, abra o menu de três pontos e procure Instalar página como app ou Aplicativos. No Windows, também pode criar um atalho para https://desafio.elx-vet.com.br/ na área de trabalho.';
    const help = notice('dpi-install-help',message,'Instalar na tela inicial',() => {
      if (deferredPrompt) {help.box.remove();return install();}
    });
    if (!help) return;
    help.close.textContent='Continuar jogando';
    help.btn.hidden=true;help.btn.style.display='none';
    help.box.dpiNativeReady=()=>{
      help.btn.hidden=false;help.btn.style.display='';
      help.text.textContent='Tudo pronto! Instale o Desafio DPI na tela inicial.';
    };
    if (deferredPrompt) help.box.dpiNativeReady();
  }
  function syncProfile() {
    const panel = document.querySelector('#internal .panel');
    if (!panel) return;
    const existing = panel.querySelector('[data-dpi-pwa-install]');
    if (installed()) { existing?.remove(); return; }
    if (existing || ![...panel.querySelectorAll('button')].some(b => b.textContent.trim() === 'EDITAR PERFIL')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'btn secondary'; button.dataset.dpiPwaInstall = 'true';
    button.textContent = 'INSTALAR NA TELA INICIAL'; button.addEventListener('click', install); panel.append(button);
  }
  function offer() {
    if (installed() || document.getElementById('dpi-install-help')) return;
    try {
      if (sessionStorage.getItem('dpiInstallOfferedV1')) return;
      sessionStorage.setItem('dpiInstallOfferedV1','1');
    } catch {}
    notice('dpi-install-offer','Adicione o Desafio DPI à tela inicial para abrir como aplicativo.','Instalar na tela inicial',install);
  }
  window.addEventListener('beforeinstallprompt', event => {event.preventDefault(); deferredPrompt = event; report('native','Disponível'); syncProfile(); document.getElementById('dpi-install-help')?.dpiNativeReady?.();});
  window.addEventListener('appinstalled', () => {installedDuringVisit = true; deferredPrompt = null; report('native','Instalado'); document.getElementById('dpi-install-offer')?.remove(); document.getElementById('dpi-install-help')?.remove(); syncProfile();});
  window.addEventListener('dpi:registration-saved', offer);
  const internal = document.getElementById('internal');
  if (internal) new MutationObserver(syncProfile).observe(internal,{childList:true,subtree:true});
  syncProfile();
  if (arrivedForInstall()) showInstallHelp();
  else if (window.dpiPwaOfferPending) offer();
  // Explicit diagnostic view, no telemetry and no account data.
  try {
    if (new URL(window.location.href).searchParams.get('diagnostico-instalacao')==='1') {
      diagnostic=document.createElement('aside');diagnostic.id='dpi-install-diagnostic';
      diagnostic.setAttribute('role','status');
      Object.assign(diagnostic.style,{position:'fixed',top:'12px',left:'12px',right:'12px',padding:'12px',color:'#fff',background:'#031a2c',border:'1px solid #73d83d',zIndex:2147483001});
      document.body.append(diagnostic);report('native',deferredPrompt?'Disponível':'Ainda não disponibilizada');
      fetch('/manifest.webmanifest',{cache:'no-store'}).then(async r=>{
        const mime=r.headers.get('content-type')||'';
        if(!r.ok)throw Error('HTTP '+r.status);
        const m=await r.json();
        report('manifest','HTTP '+r.status+' '+mime+' | '+m.display+' | '+m.icons?.length+' ícones');
      }).catch(e=>report('manifest','Falha: '+e.message));
    }
  } catch {}
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/dpi-sw.js',{scope:'/',updateViaCache:'none'}).then(reg=>{
      report('worker','Registrado: '+(reg.active?.state||reg.installing?.state||reg.waiting?.state||'pendente'));
      navigator.serviceWorker.ready?.then(()=>report('worker','Ativo'));
    }).catch(e=>report('worker','Falha: '+e.name));
  } else report('worker','Não disponível');
  // Reload only after an explicit action. No game state, storage or auth is reset by this script.
  async function checkRelease() {
    if (checking || document.visibilityState !== 'visible') return;
    checking = true;
    try {
      const response = await fetch('/api/dpi-release',{cache:'no-store',credentials:'omit'});
      if (!response.ok) return;
      const {release} = await response.json();
      if (!/^[a-f0-9]{40}$/i.test(release || '')) return;
      if (!baseline) baseline = release;
      else if (baseline !== release && !document.getElementById('dpi-install-offer') && !document.getElementById('dpi-install-help')) {
        notice('dpi-update-offer','Nova atualização disponível. Ao terminar sua partida, atualize para acessar a versão mais recente.','Atualizar agora',() => {
          if (window.confirm('Atualizar agora? Uma partida em andamento pode ser interrompida.')) window.location.reload();
        });
      }
    } catch {} finally {checking = false;}
  }
  checkRelease();
  document.addEventListener('visibilitychange', checkRelease);
  window.addEventListener('pageshow',checkRelease);
  window.setInterval(checkRelease, 120000);
})();
