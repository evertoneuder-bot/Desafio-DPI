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
  let hotspotGesture = null;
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
    hotspotGesture = null;
    awaitingFeedbackSpeech = false;
    feedbackSpeechStarted = false;
    clearTimeout(feedbackFallbackTimer);
    const imagePath = q.imagens?.[0]?.path || '';
    const body = `<p class="dpi-game-intro">Questão ${state.i + 1} de ${state.n} · Pontuação: ${state.score}</p><h2 class="question-text">${esc(q.pergunta)}</h2><p>Toque ou clique e arraste para circundar a região do achado.</p><div id="dpi-approved-hotspot-stage" style="position:relative;width:min(100%,800px);margin:12px auto 18px;line-height:0;touch-action:none;user-select:none;cursor:crosshair"><img id="dpi-approved-hotspot-image" src="${esc(imagePath)}" alt="${esc(q.imagens?.[0]?.alt || 'Imagem radiográfica para localização do achado')}" draggable="false" style="display:block;width:100%;height:auto;object-fit:initial;border-radius:12px;touch-action:none;pointer-events:none;user-select:none;-webkit-user-drag:none"><div id="dpi-approved-hotspot-markers" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none"><span id="dpi-approved-hotspot-draft" style="display:none;position:absolute;border:3px solid #ff7180;border-radius:50%;background:#ff718035;box-shadow:0 0 0 2px #06263d"></span></div></div><p id="dpi-approved-hotspot-feedback" role="status" aria-live="polite">${esc(q.hint || 'Arraste sobre a imagem para desenhar um círculo ao redor do achado.')}</p><p class="muted">Após marcar, confira a justificativa e a referência bibliográfica.</p><div class="navrow"><button type="button" id="dpi-approved-hotspot-next" class="btn" disabled>PRÓXIMA MISSÃO →</button><button type="button" class="btn secondary" onclick="confirmExit()">← VOLTAR / SAIR</button></div>`;
    shell(`DETETIVE DA IMAGEM · ${state.i + 1} / ${state.n}`, body);
    const image = document.getElementById('dpi-approved-hotspot-image');
    const stage = document.getElementById('dpi-approved-hotspot-stage');
    stage?.addEventListener('pointerdown', startHotspotSelection);
    stage?.addEventListener('pointermove', moveHotspotSelection);
    stage?.addEventListener('pointerup', endHotspotSelection);
    stage?.addEventListener('pointercancel', cancelHotspotSelection);
    document.getElementById('dpi-approved-hotspot-next')?.addEventListener('click', nextHotspot);
    image?.addEventListener('error', () => {
      lastHotspot = { skipped: true };
      const feedback = document.getElementById('dpi-approved-hotspot-feedback');
      if (feedback) feedback.textContent = 'Imagem indisponível; a questão não pode ser respondida nesta tentativa.';
      stage?.removeEventListener('pointerdown', startHotspotSelection);
      stage?.removeEventListener('pointermove', moveHotspotSelection);
      stage?.removeEventListener('pointerup', endHotspotSelection);
      stage?.removeEventListener('pointercancel', cancelHotspotSelection);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) { next.disabled = false; next.textContent = 'PULAR QUESTÃO →'; }
    }, { once: true });
    window.dpiPrepareNextQuestion?.(state.qs[state.i + 1]?.pergunta);
    window.dpiReadQuestion?.();
  }

  function stagePoint(event, stage) {
    const rect = stage?.getBoundingClientRect();
    if (!rect?.width || !rect?.height) return null;
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    };
  }

  function selectionBetween(start, end) {
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      w: Math.abs(end.x - start.x),
      h: Math.abs(end.y - start.y)
    };
  }

  function paintHotspotSelection(selection, final = false, hit = false) {
    const draft = document.getElementById('dpi-approved-hotspot-draft');
    if (!draft) return;
    draft.style.cssText = `display:block;position:absolute;left:${selection.x * 100}%;top:${selection.y * 100}%;width:${selection.w * 100}%;height:${selection.h * 100}%;box-sizing:border-box;border:3px solid ${final && hit ? '#a8ed4d' : '#ff7180'};border-radius:50%;background:${final && hit ? '#a8ed4d35' : '#ff718035'};box-shadow:0 0 0 2px #06263d;pointer-events:none`;
  }

  function startHotspotSelection(event) {
    if (lastHotspot || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const image = document.getElementById('dpi-approved-hotspot-image');
    const stage = document.getElementById('dpi-approved-hotspot-stage');
    if (!state.qs[state.i]?.target || !image?.complete) return;
    const start = stagePoint(event, stage);
    if (!start) return;
    event.preventDefault();
    hotspotGesture = { pointerId: event.pointerId, start, end: start };
    try { stage.setPointerCapture(event.pointerId); } catch {}
    paintHotspotSelection(selectionBetween(start, start));
  }

  function moveHotspotSelection(event) {
    if (!hotspotGesture || hotspotGesture.pointerId !== event.pointerId) return;
    event.preventDefault();
    const point = stagePoint(event, document.getElementById('dpi-approved-hotspot-stage'));
    if (!point) return;
    hotspotGesture.end = point;
    paintHotspotSelection(selectionBetween(hotspotGesture.start, point));
  }

  function endHotspotSelection(event) {
    if (!hotspotGesture || hotspotGesture.pointerId !== event.pointerId) return;
    event.preventDefault();
    const point = stagePoint(event, document.getElementById('dpi-approved-hotspot-stage')) || hotspotGesture.end;
    const selection = selectionBetween(hotspotGesture.start, point);
    hotspotGesture = null;
    if (selection.w < 0.025 || selection.h < 0.025) {
      const draft = document.getElementById('dpi-approved-hotspot-draft');
      if (draft) draft.style.display = 'none';
      const feedback = document.getElementById('dpi-approved-hotspot-feedback');
      if (feedback) feedback.textContent = 'Arraste o dedo ou o mouse para desenhar um círculo ao redor da região.';
      return;
    }
    evaluateHotspot(selection);
  }

  function cancelHotspotSelection(event) {
    if (!hotspotGesture || (event && hotspotGesture.pointerId !== event.pointerId)) return;
    hotspotGesture = null;
    const draft = document.getElementById('dpi-approved-hotspot-draft');
    if (draft) draft.style.display = 'none';
  }

  function ellipseCoverage(source, other) {
    if (!source.w || !source.h || !other.w || !other.h) return 0;
    const samples = 31;
    let insideSource = 0;
    let insideBoth = 0;
    const sourceCx = source.x + source.w / 2, sourceCy = source.y + source.h / 2;
    const sourceRx = source.w / 2, sourceRy = source.h / 2;
    const otherCx = other.x + other.w / 2, otherCy = other.y + other.h / 2;
    const otherRx = other.w / 2, otherRy = other.h / 2;
    for (let row = 0; row < samples; row++) {
      const y = source.y + (row + 0.5) / samples * source.h;
      for (let col = 0; col < samples; col++) {
        const x = source.x + (col + 0.5) / samples * source.w;
        const inSource = ((x - sourceCx) / sourceRx) ** 2 + ((y - sourceCy) / sourceRy) ** 2 <= 1;
        if (!inSource) continue;
        insideSource++;
        if (((x - otherCx) / otherRx) ** 2 + ((y - otherCy) / otherRy) ** 2 <= 1) insideBoth++;
      }
    }
    return insideSource ? insideBoth / insideSource : 0;
  }

  function evaluateHotspot(selection) {
    if (lastHotspot) return;
    const q = state.qs[state.i];
    const target = q?.target;
    const image = document.getElementById('dpi-approved-hotspot-image');
    if (!target || !image?.complete) return;
    window.ELXAssistentes?.stop?.();
    const [x, y, w, h] = target;
    const correctRegion = { x, y, w, h };
    const selectedCoverage = ellipseCoverage(selection, correctRegion);
    const targetCoverage = ellipseCoverage(correctRegion, selection);
    const hit = selectedCoverage >= 0.52 && targetCoverage >= 0.22;
    lastHotspot = { hit, selection, selectedCoverage, targetCoverage };
    if (hit) state.score += q.pontuacao || 10;
    paintHotspotSelection(selection, true, hit);
    const markers = document.getElementById('dpi-approved-hotspot-markers');
    if (markers) {
      const reveal = document.createElement('span');
      reveal.setAttribute('aria-hidden', 'true');
      reveal.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;border:3px solid #a8ed4d;border-radius:50%;background:#a8ed4d22;box-shadow:0 0 0 2px #06263d`;
      markers.append(reveal);
    }
    const feedback = document.getElementById('dpi-approved-hotspot-feedback');
    const references = (q.fonte || q.referencia) ? `<br><br><b>Referência bibliográfica:</b> ${esc(q.fonte || q.referencia)}` : '';
    if (feedback) feedback.innerHTML = `<b>${hit ? 'Região localizada!' : 'A região circulada não corresponde ao alvo.'}</b><br>${esc(q.explicacao || q.dica || 'Confira a região marcada em verde.')}${references}<br><br>Pontuação da rodada: ${state.score}`;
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
