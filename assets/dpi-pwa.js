(() => {
  'use strict';
  if (window.dpiPwaInitialized) return;
  window.dpiPwaInitialized = true;
  const installed = () => window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true || installedDuringVisit;
  let installedDuringVisit = false, deferredPrompt = null, baseline = null, checking = false;
  function link(rel, href) {
    if (document.head.querySelector('link[rel="' + rel + '"]')) return;
    const node = document.createElement('link'); node.rel = rel; node.href = href; document.head.append(node);
  }
  link('manifest', '/manifest.webmanifest');
  link('apple-touch-icon', '/assets/dpi-icon-180.png');
  const ua = navigator.userAgent || '';
  const android = /Android/i.test(ua);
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
    if (android && !arrivedForInstall()) openForInstall();
  }
  // Use the same official/preview origin; never carry authentication or profile data in the URL.
  function installUrl() {
    const url = new URL('/dpi-home', window.location.origin);
    url.searchParams.set('instalar','1');
    return url;
  }
  function arrivedForInstall() {
    try { return new URL(window.location.href).searchParams.get('instalar') === '1'; }
    catch { return false; }
  }
  function openForInstall() {
    const url = installUrl();
    // An Android VIEW intent asks the OS to open the HTTPS page using an available browser.
    // No specific browser/package, and no attempt to bypass an app's navigation policy.
    const intent = 'intent://' + url.host + url.pathname + url.search +
      '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' +
      encodeURIComponent(url.href) + ';end';
    try { window.location.assign(intent); } catch { /* copy link remains available */ }
  }
  function showInstallHelp() {
    if (installed()) return;
    const old = document.getElementById('dpi-install-help');
    if (old) return;
    document.getElementById('dpi-install-offer')?.remove();
    const handoff = arrivedForInstall();
    const message = ios
      ? 'Toque em Compartilhar e em Adicionar à Tela de Início. Se essa opção não aparecer, copie o link e abra-o no navegador do celular.'
      : android
        ? (handoff ? 'Toque em ⋮ e escolha Instalar aplicativo ou Adicionar à tela inicial.' : 'Continuando a instalação. Se nada acontecer, toque em Abrir para instalar.')
        : 'Use a opção Instalar aplicativo ou Adicionar à tela inicial no menu do navegador.';
    const help = notice('dpi-install-help',message,'Instalar agora',() => {
      if (deferredPrompt) { help.box.remove(); return install(); }
      if (android && !handoff) openForInstall();
    });
    if (!help) return;
    help.btn.textContent = deferredPrompt ? 'Instalar agora' : 'Abrir para instalar';
    help.btn.hidden = !deferredPrompt && (!android || handoff);
    if (help.btn.hidden) help.btn.style.display='none';
    const copy = document.createElement('button');
    copy.type='button'; copy.textContent='Copiar link';
    Object.assign(copy.style,{font:'inherit',padding:'8px 12px',borderRadius:'8px',cursor:'pointer',border:'1px solid #73d83d',color:'#fff',background:'transparent'});
    const feedback = document.createElement('p'); feedback.setAttribute('aria-live','polite'); feedback.style.margin='8px 0 0';
    copy.addEventListener('click', async () => {
      const url = installUrl().href;
      try {
        await navigator.clipboard.writeText(url);
        feedback.textContent = 'Link copiado. Cole-o no navegador do celular.';
      } catch {
        if (!help.box.querySelector('[data-dpi-install-link]')) {
          const input = document.createElement('input');
          input.type='text'; input.readOnly=true; input.value=url; input.dataset.dpiInstallLink='true';
          input.setAttribute('aria-label','Link do Desafio DPI');
          Object.assign(input.style,{width:'100%',boxSizing:'border-box',marginTop:'8px'});
          help.box.append(input);input.focus();input.select();
        }
        feedback.textContent = 'Selecione e copie o link abaixo.';
      }
    });
    help.row.append(copy);help.box.append(feedback);
    // Upgrade immediately if the browser subsequently makes the native prompt available.
    help.box.dpiNativeReady = () => {
      help.btn.hidden=false;help.btn.style.display='';help.btn.textContent='Instalar agora';
      help.text.textContent='Tudo pronto! Toque em Instalar agora e confirme.';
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
    button.textContent = 'INSTALAR APLICATIVO'; button.addEventListener('click', install); panel.append(button);
  }
  function offer() {
    if (installed() || document.getElementById('dpi-install-help')) return;
    try {
      if (sessionStorage.getItem('dpiInstallOfferedV1')) return;
      sessionStorage.setItem('dpiInstallOfferedV1','1');
    } catch {}
    notice('dpi-install-offer','Adicione o Desafio DPI à tela inicial para abrir como aplicativo.','Instalar aplicativo',install);
  }
  window.addEventListener('beforeinstallprompt', event => {event.preventDefault(); deferredPrompt = event; syncProfile(); document.getElementById('dpi-install-help')?.dpiNativeReady?.();});
  window.addEventListener('appinstalled', () => {installedDuringVisit = true; deferredPrompt = null; document.getElementById('dpi-install-offer')?.remove(); document.getElementById('dpi-install-help')?.remove(); syncProfile();});
  window.addEventListener('dpi:registration-saved', offer);
  const internal = document.getElementById('internal');
  if (internal) new MutationObserver(syncProfile).observe(internal,{childList:true,subtree:true});
  syncProfile();
  if (arrivedForInstall()) showInstallHelp();
  else if (window.dpiPwaOfferPending) offer();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/dpi-sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{});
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
