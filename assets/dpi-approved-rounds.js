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
      dica: item.hint || correct?.rationale || '',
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
    const body = `<p class="dpi-game-intro">Questão ${state.i + 1} de ${state.n} · Pontuação: ${state.score}</p><h2 class="question-text">${esc(q.pergunta)}</h2><p>Toque ou clique e desenhe livremente sobre a região do achado, percorrendo seu contorno.</p><div id="dpi-approved-hotspot-stage" style="position:relative;width:min(100%,800px);margin:12px auto 18px;line-height:0;touch-action:none;user-select:none;cursor:crosshair"><img id="dpi-approved-hotspot-image" src="${esc(imagePath)}" alt="${esc(q.imagens?.[0]?.alt || 'Imagem radiográfica para localização do achado')}" draggable="false" style="display:block;width:100%;height:auto;object-fit:initial;border-radius:12px;touch-action:none;pointer-events:none;user-select:none;-webkit-user-drag:none"><svg id="dpi-approved-hotspot-markers" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none"><path id="dpi-approved-hotspot-draft" d="" fill="#ff718035" stroke="#ff7180" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="display:none"></path></svg></div><p id="dpi-approved-hotspot-feedback" role="status" aria-live="polite">${esc('Desenhe livremente a região do achado com o mouse ou o dedo.')}</p><p class="muted">Após marcar, confira a justificativa e a referência bibliográfica.</p><div class="navrow"><button type="button" id="dpi-approved-hotspot-next" class="btn" disabled>PRÓXIMA MISSÃO →</button></div>`;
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
    const rect = stage?.querySelector('#dpi-approved-hotspot-image')?.getBoundingClientRect();
    if (!rect?.width || !rect?.height) return null;
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    };
  }

  function pathData(points) {
    if (!Array.isArray(points) || !points.length) return '';
    return points.map((point, index) => `${index ? 'L' : 'M'} ${(point.x * 1000).toFixed(1)} ${(point.y * 1000).toFixed(1)}`).join(' ') + (points.length >= 3 ? ' Z' : '');
  }

  function paintHotspotSelection(points, final = false, hit = false) {
    const draft = document.getElementById('dpi-approved-hotspot-draft');
    if (!draft) return;
    draft.setAttribute('d', pathData(points));
    draft.setAttribute('fill', points.length >= 3 ? (final && hit ? '#a8ed4d35' : '#ff718035') : 'none');
    draft.setAttribute('stroke', final && hit ? '#a8ed4d' : '#ff7180');
    draft.style.display = points.length ? 'block' : 'none';
  }

  function startHotspotSelection(event) {
    if (lastHotspot?.hit || hotspotGesture || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const image = document.getElementById('dpi-approved-hotspot-image');
    const stage = document.getElementById('dpi-approved-hotspot-stage');
    if (!state.qs[state.i]?.target || !image?.naturalWidth) return;
    const point = stagePoint(event, stage);
    if (!point) return;
    event.preventDefault();
    hotspotGesture = { pointerId: event.pointerId, points: [point] };
    try { stage.setPointerCapture(event.pointerId); } catch {}
    paintHotspotSelection(hotspotGesture.points);
  }

  function moveHotspotSelection(event) {
    if (!hotspotGesture || hotspotGesture.pointerId !== event.pointerId) return;
    event.preventDefault();
    const stage = event.currentTarget;
    const points = hotspotGesture.points;
    const samples = event.getCoalescedEvents?.() || [];
    for (const sample of samples.length ? samples : [event]) {
      const point = stagePoint(sample, stage);
      const previous = points.at(-1);
      if (point && Math.hypot(point.x - previous.x, point.y - previous.y) >= 0.0015) points.push(point);
    }
    paintHotspotSelection(points);
  }

  function endHotspotSelection(event) {
    if (!hotspotGesture || hotspotGesture.pointerId !== event.pointerId) return;
    event.preventDefault();
    const point = stagePoint(event, document.getElementById('dpi-approved-hotspot-stage'));
    const points = hotspotGesture.points;
    if (point && Math.hypot(point.x - points[points.length - 1].x, point.y - points[points.length - 1].y) >= 0.001) points.push(point);
    hotspotGesture = null;
    if (points.length < 4 || polygonArea(points) < 0.00012) {
      const draft = document.getElementById('dpi-approved-hotspot-draft');
      if (draft) draft.style.display = 'none';
      const feedback = document.getElementById('dpi-approved-hotspot-feedback');
      if (feedback) feedback.textContent = 'Continue o traço para contornar a região do achado antes de soltar.';
      return;
    }
    evaluateHotspot(points);
  }

  function cancelHotspotSelection(event) {
    if (!hotspotGesture || (event && hotspotGesture.pointerId !== event.pointerId)) return;
    hotspotGesture = null;
    const draft = document.getElementById('dpi-approved-hotspot-draft');
    if (draft) draft.style.display = 'none';
  }

  function polygonArea(points) {
    let area = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      area += a.x * b.y - b.x * a.y;
    }
    return Math.abs(area) / 2;
  }

  function pointInPolygon(point, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i], b = points[j];
      if ((a.y > point.y) !== (b.y > point.y) &&
          point.x < (b.x - a.x) * (point.y - a.y) / ((b.y - a.y) || Number.EPSILON) + a.x) inside = !inside;
    }
    return inside;
  }

  function scoreFreehandRegion(points, target) {
    const center = { x: target.x + target.w / 2, y: target.y + target.h / 2 };
    const area = polygonArea(points);
    const targetArea = Math.PI * target.w * target.h / 4;
    const bounds = points.reduce((box, p) => ({
      left: Math.min(box.left, p.x), right: Math.max(box.right, p.x),
      top: Math.min(box.top, p.y), bottom: Math.max(box.bottom, p.y)
    }), { left: 1, right: 0, top: 1, bottom: 0 });
    if (area > targetArea * 6 || bounds.right - bounds.left > target.w * 3 ||
        bounds.bottom - bounds.top > target.h * 3) return false;
    const samples = 24;
    let selected = 0, overlap = 0;
    for (let row = 0; row < samples; row++) {
      for (let col = 0; col < samples; col++) {
        const point = {
          x: bounds.left + (bounds.right - bounds.left) * (col + 0.5) / samples,
          y: bounds.top + (bounds.bottom - bounds.top) * (row + 0.5) / samples
        };
        if (!pointInPolygon(point, points)) continue;
        selected++;
        if (((point.x - center.x) / (target.w / 2)) ** 2 +
            ((point.y - center.y) / (target.h / 2)) ** 2 <= 1) overlap++;
      }
    }
    return selected > 0 && (overlap / selected >= 0.55 ||
      (pointInPolygon(center, points) && overlap / selected >= 0.16));
  }

  function evaluateHotspot(points) {
    if (lastHotspot?.hit) return;
    const q = state.qs[state.i];
    const target = q?.target;
    const image = document.getElementById('dpi-approved-hotspot-image');
    if (!target || !image?.naturalWidth) return;
    window.ELXAssistentes?.stop?.();
    const hit = scoreFreehandRegion(points, { x: target[0], y: target[1], w: target[2], h: target[3] });
    lastHotspot = hit ? { hit, points } : null;
    if (hit) state.score += q.pontuacao || 10;
    paintHotspotSelection(points, true, hit);
    const feedback = document.getElementById('dpi-approved-hotspot-feedback');
    const explanation = q.explicacao || q.dica || 'Confira a justificativa da resposta.';
    const references = (q.fonte || q.referencia) ? `<br><br><b>Referência bibliográfica:</b> ${esc(q.fonte || q.referencia)}` : '';
    if (feedback) feedback.innerHTML = hit
      ? `<b>Região localizada!</b><br><br><b>Entenda o achado</b><br>${esc(explanation)}${references}<br><br>Pontuação da rodada: ${state.score}`
      : `<b>Contorno não reconhecido.</b><br>Tente novamente, contornando a região do achado. A resposta correta não será exibida.<br><br>Pontuação da rodada: ${state.score}`;
    const next = document.getElementById('dpi-approved-hotspot-next');
    const voiceOn = hit && state.voice && window.ELXAssistentes?.isEnabled?.() !== false;
    awaitingFeedbackSpeech = voiceOn;
    feedbackSpeechStarted = false;
    if (next) next.disabled = voiceOn || !hit;
    clearTimeout(feedbackFallbackTimer);
    if (voiceOn) feedbackFallbackTimer = setTimeout(() => {
      awaitingFeedbackSpeech = false;
      const control = document.getElementById('dpi-approved-hotspot-next');
      if (control) control.disabled = !lastHotspot?.hit;
    }, 15000);
    if (hit) {
      clearTimeout(voiceTimer);
      feedback?.scrollIntoView?.({ block: 'nearest' });
      if (voiceOn && !window.ELXAssistentes?.speak?.(explanation)) {
        awaitingFeedbackSpeech = false;
        clearTimeout(feedbackFallbackTimer);
        if (next) next.disabled = false;
      }
    }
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
    const nativeRequestHint = window.dpiRequestHint;
    window.dpiRequestHint = function () {
      if (!active || activeMode !== 'Detetive da Imagem' ||
          !document.getElementById('dpi-approved-hotspot-stage')) return nativeRequestHint?.apply(this, arguments);
      const hint = state.qs[state.i]?.dica || 'Observe toda a imagem e contorne o achado solicitado.';
      window.dpiShowHintDialog(hint);
      if (window.ELXAssistentes?.isEnabled?.()) window.ELXAssistentes.speak(hint);
    };
    window.addEventListener('elx-speech-start', () => {
      if (active && activeMode === 'Detetive da Imagem' && awaitingFeedbackSpeech) feedbackSpeechStarted = true;
    });
    window.addEventListener('elx-speech-end', () => {
      if (!active || activeMode !== 'Detetive da Imagem' || !awaitingFeedbackSpeech || !feedbackSpeechStarted) return;
      awaitingFeedbackSpeech = false;
      clearTimeout(feedbackFallbackTimer);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) next.disabled = !lastHotspot?.hit;
    });
    window.addEventListener('elx-voice-unavailable', () => {
      if (!active || activeMode !== 'Detetive da Imagem' || !awaitingFeedbackSpeech) return;
      awaitingFeedbackSpeech = false;
      clearTimeout(feedbackFallbackTimer);
      const next = document.getElementById('dpi-approved-hotspot-next');
      if (next) next.disabled = !lastHotspot?.hit;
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
    window.dpiApprovedRoundActive = () => active;
    window.challenges = function () {
      clearTimeout(feedbackFallbackTimer);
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
