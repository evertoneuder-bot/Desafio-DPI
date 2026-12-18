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
    // User gesture only. Never claim installation succeeded without browser event.
    window.alert(ios
      ? 'No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar. Se estiver em outro navegador, abra o link oficial no Safari.'
      : 'No menu do navegador (⋮), escolha Instalar aplicativo ou Adicionar à tela inicial. Se não aparecer, abra o jogo no Chrome ou Edge.');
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
    if (installed()) return;
    try {
      if (sessionStorage.getItem('dpiInstallOfferedV1')) return;
      sessionStorage.setItem('dpiInstallOfferedV1','1');
    } catch {}
    notice('dpi-install-offer','Adicione o Desafio DPI à tela inicial para abrir como aplicativo.','Instalar aplicativo',install);
  }
  window.addEventListener('beforeinstallprompt', event => {event.preventDefault(); deferredPrompt = event; syncProfile();});
  window.addEventListener('appinstalled', () => {installedDuringVisit = true; deferredPrompt = null; document.getElementById('dpi-install-offer')?.remove(); syncProfile();});
  window.addEventListener('dpi:registration-saved', offer);
  const internal = document.getElementById('internal');
  if (internal) new MutationObserver(syncProfile).observe(internal,{childList:true,subtree:true});
  syncProfile();
  if (window.dpiPwaOfferPending) offer();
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
      else if (baseline !== release && !document.getElementById('dpi-install-offer')) {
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
