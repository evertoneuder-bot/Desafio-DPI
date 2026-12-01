/* Integra as 70 rodadas aprovadas à Arena original usando os controles, placar,
   revisão de respostas, ranking e assistentes de voz já existentes. */
(() => {
  'use strict';

  const DATA_URL = '/dados/rodadas-aprovadas/desafio-dpi-70.json';
  const MODE_META = {
    'Olhar Diagnóstico': { label: 'OLHAR DIAGNÓSTICO', size: 10, icon: '◉', description: 'Interprete as imagens e escolha a conclusão.' },
    'Detetive da Imagem': { label: 'DETETIVE DA IMAGEM', size: 10, icon: '⌖', description: 'Localize o achado na imagem radiográfica.' },
    'DPI Integrado': { label: 'DPI INTEGRADO', size: 50, icon: '✦', description: 'Integre clínica, aquisição e interpretação.' }
  };
  let banksPromise;
  let active = false;
  let activeMode = '';
  let voiceTimer = 0;
  let lastHotspot = null;
  let awaitingFeedbackSpeech = false;
  let feedbackSpeechStarted = false;
  let feedbackFallbackTimer = 0;
  let nativeRenderQ;
  let nativeReadQuestion;
  let nativeChallenges;
  let nativeShell;
  let nativeFinish;
  let nativeQuestionResultFlow;

  function setQuestionReadOwnership(owned) {
    if (owned) window.__dpiQuestionResultFlowInstalled = true;
    else if (nativeQuestionResultFlow === undefined) delete window.__dpiQuestionResultFlowInstalled;
    else window.__dpiQuestionResultFlowInstalled = nativeQuestionResultFlow;
  }

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const banks = () => banksPromise ||= fetch(DATA_URL, { cache: 'force-cache' }).then(r => {
    if (!r.ok) throw new Error('Não foi possível carregar as rodadas aprovadas.');
    return r.json();
  }).then(data => data.bank);

  function toGameQuestion(item, visual) {
    const alternatives = item.alternatives || [];
    const refs = (item.references || []).map(ref => [ref.title, ref.locator].filter(Boolean).join(' — '));
    const correct = alternatives.find(a => a.id === item.correct_id);
    return {
      id: String(item.id),
      pergunta: item.question,
      alternativa_a: alternatives.find(a => a.id === 'A')?.text || '',
      alternativa_b: alternatives.find(a => a.id === 'B')?.text || '',
      alternativa_c: alternatives.find(a => a.id === 'C')?.text || '',
      alternativa_d: alternatives.find(a => a.id === 'D')?.text || '',
      letra_correta: item.correct_id,
      resposta_correta_extenso: correct?.text || '',
      respostas_aceitas_voz: [item.correct_id, `alternativa ${item.correct_id}`, correct?.text].filter(Boolean),
      explicacao: item.rationale || correct?.rationale || '',
      dica: correct?.rationale || '',
      fonte: refs.join('; '),
      referencia: refs.join('; '),
      pontuacao: 10,
      ativo: true,
      imagens: visual ? (item.images || []).map(image => ({ ...image, path: image.path.replace(/^\.\.\//, '/') })) : [],
      target: item.target || null,
      target_only: item.target_only === true,
      wrong_target: item.wrong_target || ''
    };
  }

  function showImageQuestion(q) {
    const question = document.querySelector('#internal .question-text');
    const imagePath = q?.imagens?.[0]?.path;
    if (!question || !imagePath) return;
    const image = document.createElement('img');
    image.className = 'dpi-approved-question-image';
    image.src = imagePath;
    image.alt = q.imagens[0].alt || 'Imagem radiográfica da questão';
    image.loading = 'eager';
    image.decoding = 'async';
    image.style.cssText = 'display:block;width:min(100%,760px);height:auto;max-height:52vh;object-fit:contain;margin:14px auto 18px;border-radius:12px';
    image.addEventListener('error', () => {
      image.alt = 'Imagem indisponível. A questão foi bloqueada para preservar a resposta.';
      document.querySelectorAll('#internal .option').forEach(button => { button.disabled = true; });
      const notice = document.createElement('p');
      notice.className = 'muted';
      notice.setAttribute('role', 'alert');
      notice.textContent = 'Imagem indisponível. Saia desta rodada e tente novamente mais tarde.';
      image.after(notice);
    }, { once: true });
    question.after(image);
  }

  function renderHotspot() {
    const q = state.qs[state.i];
    if (!q) return finish();
    window.ELXAssistentes?.stop?.();
    lastHotspot = null;
    awaitingFeedbackSpeech = false;
    feedbackSpeechStarted = false;
    clearTimeout(feedbackFallbackTimer);
    const imagePath = q.imagens?.[0]?.path || '';
    const body = `<p class="dpi-game-intro">Questão ${state.i + 1} de ${state.n} · Pontuação: ${state.score}</p><h2 class="question-text">${esc(q.pergunta)}</h2><p>Toque ou clique no achado principal da imagem.</p><div id="dpi-approved-hotspot-stage" style="position:relative;width:min(100%,800px);margin:12px auto 18px;line-height:0"><img id="dpi-approved-hotspot-image" src="${esc(imagePath)}" alt="${esc(q.imagens?.[0]?.alt || 'Imagem radiográfica para localização do achado')}" style="display:block;width:100%;height:auto;object-fit:initial;border-radius:12px;touch-action:manipulation"><div id="dpi-approved-hotspot-markers" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none"></div></div><p id="dpi-approved-hotspot-feedback" role="status" aria-live="polite">${esc(q.hint || 'Marque a região que corresponde ao achado descrito.')}</p><p class="muted">Após marcar, confira a justificativa e a referência bibliográfica.</p><div class="navrow"><button type="button" id="dpi-approved-hotspot-next" class="btn" disabled>PRÓXIMA MISSÃO →</button><button type="button" class="btn secondary" onclick="confirmExit()">← VOLTAR / SAIR</button></div>`;
    shell(`DETETIVE DA IMAGEM · ${state.i + 1} / ${state.n}`, body);
    const image = document.getElementById('dpi-approved-hotspot-image');
    const stage = document.getElementById('dpi-approved-hotspot-stage');
    stage?.addEventListener('click', evaluateHotspot);
    document.getElementById('dpi-approved-hotspot-next')?.addEventListener('click', nextHotspot);
    image?.addEventListener('error', () => {
      lastHotspot = { skipped: true };
      const feedback = document.getElementById('dpi-approved-hotspot-feedback');
      if (feedback) feedback.textContent = 'Imagem indisponível; a questão não pode ser respondida nesta tentativa.';
      stage?.removeEventListener('click', evaluateHotspot);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) { next.disabled = false; next.textContent = 'PULAR QUESTÃO →'; }
    }, { once: true });
    window.dpiPrepareNextQuestion?.(state.qs[state.i + 1]?.pergunta);
    window.dpiReadQuestion?.();
  }

  function evaluateHotspot(event) {
    if (lastHotspot) return;
    const q = state.qs[state.i];
    const target = q?.target;
    const image = document.getElementById('dpi-approved-hotspot-image');
    const stage = document.getElementById('dpi-approved-hotspot-stage');
    const rect = stage?.getBoundingClientRect();
    if (!target || !image?.complete || !rect?.width || !rect?.height) return;
    window.ELXAssistentes?.stop?.();
    // The click, red marker, and approved target all use the same stage coordinates.
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const [x, y, w, h] = target;
    const hit = px >= x && px <= x + w && py >= y && py <= y + h;
    lastHotspot = { hit, px, py };
    if (hit) state.score += q.pontuacao || 10;
    const markers = document.getElementById('dpi-approved-hotspot-markers');
    if (markers) {
      const pin = document.createElement('span');
      pin.setAttribute('aria-hidden', 'true');
      pin.style.cssText = `position:absolute;left:${px * 100}%;top:${py * 100}%;width:28px;height:28px;transform:translate(-50%,-50%);border:3px solid ${hit ? '#a8ed4d' : '#ff7180'};border-radius:50%;background:${hit ? '#a8ed4d35' : '#ff718035'};box-shadow:0 0 0 2px #06263d`;
      markers.append(pin);
      const reveal = document.createElement('span');
      reveal.setAttribute('aria-hidden', 'true');
      reveal.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;border:3px solid #a8ed4d;border-radius:50%;background:#a8ed4d22;box-shadow:0 0 0 2px #06263d`;
      markers.append(reveal);
    }
    const feedback = document.getElementById('dpi-approved-hotspot-feedback');
    const references = (q.fonte || q.referencia) ? `<br><br><b>Referência bibliográfica:</b> ${esc(q.fonte || q.referencia)}` : '';
    if (feedback) feedback.innerHTML = `<b>${hit ? 'Achado localizado!' : 'O ponto marcado não corresponde ao alvo.'}</b><br>${esc(q.explicacao || q.dica || 'Confira a região marcada em verde.')}${references}<br><br>Pontuação da rodada: ${state.score}`;
    const next = document.getElementById('dpi-approved-hotspot-next');
    const voiceOn = state.voice && window.ELXAssistentes?.isEnabled?.() !== false;
    awaitingFeedbackSpeech = voiceOn;
    feedbackSpeechStarted = false;
    if (next) next.disabled = voiceOn;
    clearTimeout(feedbackFallbackTimer);
    if (voiceOn) feedbackFallbackTimer = setTimeout(() => {
      awaitingFeedbackSpeech = false;
      const control = document.getElementById('dpi-approved-hotspot-next');
      if (control) control.disabled = false;
    }, 15000);
    else if (next) next.disabled = false;
    window.dpiReadQuestion?.();
    if (state.fx) window.partyFx?.(hit);
  }

  function nextHotspot() {
    if (!lastHotspot) return;
    state.i += 1;
    renderHotspot();
  }

  async function startApprovedRound(mode) {
    try {
      const bank = await banks();
      const items = bank[mode] || [];
      if (items.length !== MODE_META[mode]?.size) throw new Error('A quantidade do banco não corresponde à rodada aprovada.');
      active = true;
      setQuestionReadOwnership(true);
      activeMode = mode;
      state.n = items.length;
      state.i = 0;
      state.score = 0;
      state.qs = items.map(item => toGameQuestion(item, mode !== 'DPI Integrado'));
      if (mode === 'Detetive da Imagem') renderHotspot();
      else window.renderQ();
    } catch (error) {
      active = false;
      setQuestionReadOwnership(false);
      shell('DESAFIOS EM ATUALIZAÇÃO', `<p class="muted">${esc(error.message)}</p><div class="navrow"><button class="btn secondary" onclick="challenges()">← VOLTAR À ARENA</button></div>`);
    }
  }

  function createCard(mode) {
    const meta = MODE_META[mode];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dpi-minigame-card dpi-approved-round-card';
    button.setAttribute('aria-label', `${meta.label}, ${meta.size} questões`);
    button.innerHTML = `<i>${meta.icon}</i><span><b>${meta.label}</b><small>${meta.size} questões · ${esc(meta.description)}</small></span><em>↗</em>`;
    button.addEventListener('click', () => startApprovedRound(mode));
    return button;
  }

  function install() {
    nativeRenderQ = window.renderQ;
    nativeReadQuestion = window.dpiReadQuestion;
    nativeChallenges = window.challenges;
    nativeShell = window.shell;
    nativeFinish = window.finish;
    nativeQuestionResultFlow = window.__dpiQuestionResultFlowInstalled;
    const nativeShowHome = window.showHome;
    window.addEventListener('elx-speech-start', () => {
      if (active && activeMode === 'Detetive da Imagem' && awaitingFeedbackSpeech) feedbackSpeechStarted = true;
    });
    window.addEventListener('elx-speech-end', () => {
      if (!active || activeMode !== 'Detetive da Imagem' || !awaitingFeedbackSpeech || !feedbackSpeechStarted) return;
      awaitingFeedbackSpeech = false;
      clearTimeout(feedbackFallbackTimer);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) next.disabled = false;
    });
    window.addEventListener('elx-voice-unavailable', () => {
      if (!active || activeMode !== 'Detetive da Imagem' || !awaitingFeedbackSpeech) return;
      awaitingFeedbackSpeech = false;
      clearTimeout(feedbackFallbackTimer);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) next.disabled = false;
    });

    window.dpiReadQuestion = function () {
      if (!active) return nativeReadQuestion?.();
      clearTimeout(voiceTimer);
      voiceTimer = setTimeout(() => { if (active) nativeReadQuestion?.(); }, 1000);
    };
    window.shell = function (...args) {
      if (active) clearTimeout(voiceTimer);
      const result = nativeShell.apply(this, args);
      if (active) voiceTimer = setTimeout(() => { if (active) nativeReadQuestion?.(); }, 1000);
      return result;
    };
    window.renderQ = function () {
      nativeRenderQ.apply(this, arguments);
      if (!active || activeMode === 'Detetive da Imagem') return;
      showImageQuestion(state.qs[state.i]);
    };
    window.finish = function () {
      const wasActive = active;
      active = false;
      setQuestionReadOwnership(false);
      clearTimeout(voiceTimer);
      nativeFinish.apply(this, arguments);
      if (wasActive) {
        const panel = document.querySelector('#internal .panel');
        if (panel) {
          const back = document.createElement('button');
          back.type = 'button';
          back.className = 'btn secondary';
          back.textContent = 'VOLTAR À ARENA';
          back.addEventListener('click', () => window.challenges());
          panel.append(back);
        }
      }
    };
    window.challenges = function () {
      active = false;
      setQuestionReadOwnership(false);
      clearTimeout(voiceTimer);
      nativeChallenges.apply(this, arguments);
      const grid = document.querySelector('#internal .dpi-minigame-grid');
      if (!grid) return;
      ['Olhar Diagnóstico', 'Detetive da Imagem', 'DPI Integrado'].forEach(mode => {
        const existing = [...grid.querySelectorAll('.dpi-minigame-card')].find(card =>
          (card.querySelector('b')?.textContent || '').trim().toLocaleLowerCase('pt-BR') === mode.toLocaleLowerCase('pt-BR')
        );
        const card = existing || createCard(mode);
        if (existing) {
          existing.removeAttribute('onclick');
          const detail = existing.querySelector('small');
          if (detail) detail.textContent = `${MODE_META[mode].size} questões · ${MODE_META[mode].description}`;
        } else grid.append(card);
        if (existing) {
          const replacement = existing.cloneNode(true);
          replacement.removeAttribute('onclick');
          existing.replaceWith(replacement);
          replacement.addEventListener('click', () => startApprovedRound(mode));
        }
      });
    };
    window.showHome = function () {
      active = false;
      setQuestionReadOwnership(false);
      clearTimeout(voiceTimer);
      return nativeShowHome.apply(this, arguments);
    };
    if (/^Arena de minijogos$/i.test(String(window._dpiCurrentGameTitle || ''))) window.challenges();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
