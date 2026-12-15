(function (root) {
  'use strict';
  const params = new URLSearchParams(root.location.search);
  const mode = params.get('mode');
  const actions = {
    quiz: 'quizMenu',
    challenges: 'challenges',
    plantao: 'launchPlantao',
    profile: 'profile',
    settings: 'profile',
    ranking: 'ranking',
    bank: 'bankView',
    achievements: 'achievements',
    start: 'startFromPresentation',
    feature: 'openPresentationFeature'
  };
  const returningToDpiCover = params.get('return') === 'dpi';

  const contact = root.document?.querySelector('footer a[href="https://wa.me/5585981016167"]');
  if (contact) contact.href = "https://wa.me/5585981016167?text=Ol%C3%A1!%20Vim%20pelo%20Desafio%20DPI%20da%20EL-X%20VET%20e%20gostaria%20de%20falar%20com%20voc%C3%AAs.";

  // The previous browser-only archive let visitors hide catalog entries.
  // Administrative moderation now lives behind the server endpoint.
  if (typeof root.dpiLibraryManageRows === 'function') root.dpiLibraryManageRows = () => {};

  if (typeof root.ranking === 'function' && typeof root.scores === 'function') {
    const ranking = root.ranking;
    const safeNickname = value => {
      const nickname = String(value || '').trim().slice(0, 60);
      if (!nickname || nickname.includes('@') || /\b(?:CPF|CRMV)\b/i.test(nickname)
          || /\d{6}/.test(nickname.replace(/\D/g, ''))) return 'Jogador';
      const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
      return nickname.replace(/[&<>"']/g, char => entities[char]);
    };
    root.ranking = function () {
      const scores = root.scores;
      // Match the legacy ranking renderer without exposing raw profile fields.
      root.scores = () => scores().map(item => ({
        name: safeNickname(item.name), cat: item.cat, score: Number(item.score) || 0
      }));
      try { return ranking.apply(this, arguments); }
      finally { root.scores = scores; }
    };
  }

  // Prefetch the same first speech segment that the quiz reader will speak,
  // including the alternatives. The earlier caller passed only the prompt,
  // so every later question missed the prepared audio cache.
  let queuedQuizSpeech = null;
  function prepareAfterFeedback() {
    const queued = queuedQuizSpeech;
    queuedQuizSpeech = null;
    if (!queued || typeof state === 'undefined' || state.qs !== queued.round ||
        state.i !== queued.index || state.qs[state.i + 1] !== queued.question) return;
    prepareQuestionSpeech(queued.text);
  }
  const prepareQuestionSpeech = root.dpiPrepareNextQuestion;
  if (typeof prepareQuestionSpeech === 'function') {
    root.dpiPrepareNextQuestion = function (prompt) {
      let text = String(prompt || '').trim();
      try {
        const question = typeof state !== 'undefined' && Array.isArray(state.qs)
          ? state.qs.find(item => item?.pergunta === text) : null;
        if (question) {
          const options = [question.alternativa_a, question.alternativa_b, question.alternativa_c, question.alternativa_d]
            .map((value, index) => ({ value: String(value || '').trim(), letter: String.fromCharCode(65 + index) }))
            .filter(item => item.value);
          text += options.map(item => ' Alternativa ' + item.letter + ': ' + item.value).join('');
        }
      } catch (_) { /* Keep the original question-only prefetch if unavailable. */ }
      queuedQuizSpeech = null;
      // The explanation consumes the current lead. Wait for its first
      // playback event before peeking at the voice for the next question.
      if (typeof state !== 'undefined' && Array.isArray(state.qs) && Number.isInteger(state.i)) {
        const question = state.qs[state.i + 1];
        if (question && question.pergunta === prompt) {
          queuedQuizSpeech = {round:state.qs, index:state.i, question, text};
          return;
        }
      }
      return prepareQuestionSpeech(text);
    };
  }
  const presentationFeature = params.get('feature');

  // Keep the question narrator's shared helpers in the global scope. The
  // inline voice engine calls both functions while rendering each game step.
  root.dpiGameKey = root.dpiGameKey || function (node = root.document.getElementById('internal')) {
    if (!node) return '';
    if (node.querySelector('.dpi-case-question')) return 'plantao';
    if (node.querySelector('.dpi-round-session')) return 'round:' + String(node.querySelector('.dpi-play-content h2')?.textContent || 'rodada').trim();
    if (node.querySelector('.dpi-ws-grid')) return 'wordsearch';
    if (node.querySelector('.dpi-crossword-board')) return 'crossword';
    if (node.querySelector('.dpi-hg-game')) return 'hangman';
    if (node.querySelector('.dpi-word-modes')) return 'wordhub';
    if (node.querySelector('.dpi-game-panel .option') && /^QUESTÃO/i.test(node.querySelector('.dpi-game-panel h2')?.textContent || '')) return 'quiz';
    return '';
  };
  root.dpiGuideControls = root.dpiGuideControls || function () {
    const group = root.document.querySelector('#internal .dpi-help-actions');
    if (!group) return;
    const targets = [...group.querySelectorAll('button')];
    targets.forEach(element => element.classList.add('dpi-help-guide-target'));
    root.setTimeout(() => targets.forEach(element => element.isConnected && element.classList.remove('dpi-help-guide-target')), 2600);
    root.ELXMascotDirector?.react?.('guide-right');
  };

  function keepVoiceActive() {
    const voice = root.ELXAssistentes;
    if (!voice) return;

    voice.setEnabled(true);
    voice.setEnabled = () => true;
    root.dpiToggleCasual = voice.setEnabled;
    root.dpiSetVoiceVolume?.(100);

    const doc = root.document;
    const conversation = doc.getElementById('elx-conversation');
    conversation?.querySelector('[data-elx-voice-toggle]')?.remove();
    // Keep the controls attached for the conversation panel's state sync.
    const audioControls = conversation?.querySelector('.elx-conversation-controls');
    audioControls?.style.setProperty('display', 'none', 'important');

    const originalSetOpt = root.setOpt;
    root.setOpt = function (key, ...args) {
      if (key !== 'voice') return originalSetOpt?.call(this, key, ...args);
    };

    root.settings = (...args) => root.profile?.(...args);
    const artwork = root.DPI2DArtwork;
    if (artwork?.getMotion() === 'off') artwork.setMotion('auto');

    root.dpiVoiceSettings = () => {
      if (conversation) conversation.open = true;
    };
  }
  keepVoiceActive();

  // The cover already ships the approved welcome recordings. Use them on
  // the existing mascot buttons without spending synthesis credits.
  const cover = root.document.getElementById('home');
  function playCoverGreeting(event) {
    const actor = event.target.closest?.('.elx-mascot-hotspot[data-persona]');
    if (!actor || !cover?.classList.contains('on')) return;

    const isTom = actor.dataset.persona === 'male';
    const play = isTom ? root.dpiApprovedTom : root.dpiApprovedFernanda;
    if (typeof play !== 'function') return;

    if (event.type === 'keydown') {
      // Let the native button synthesize a click for Enter and Space.
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
      return;
    }

    event.stopPropagation();
    play();
    const recording = root.document.getElementById(isTom ? 'voiceEverton' : 'voiceFernanda');
    if (recording) recording.volume = isTom ? 1 : 0.88;
  }
  root.document.addEventListener('click', playCoverGreeting, true);
  root.document.addEventListener('keydown', playCoverGreeting, true);

  // Keep the approved bibliography label visible in the legacy game shell
  // while the main cover and game are being converged on the shared design.
  const horizontalBrand = '/assets/marca-elx-vet-horizontal.svg';
  function syncInGameBrand(doc) {
    const headerLogo = doc.querySelector?.('.brandbar .headerbrand');
    if (headerLogo) {
      if (headerLogo.getAttribute('src') !== horizontalBrand) headerLogo.src = horizontalBrand;
      headerLogo.classList.add('dpi-game-horizontal-logo');
      doc.querySelector('.brandbar .dpi-internal-tag')?.remove();
    }
    for (const header of doc.querySelectorAll?.('.dpi-wordgame-brand,.dpi-play-brand') || []) {
      if (header.querySelector('.dpi-game-horizontal-logo')) continue;
      const image = doc.createElement('img');
      image.className = 'dpi-game-horizontal-logo';
      image.src = horizontalBrand;
      image.alt = 'EL-X VET — Telerradiologia Veterinária';
      header.replaceChildren(image);
    }
  }

  function applyApprovedMobileShell() {
    const doc = root.document;
    const libraryButton = typeof doc.querySelector === 'function'
      ? doc.querySelector('.utility button[onclick*="bankView"]')
      : null;
    if (libraryButton) {
      for (const node of libraryButton.childNodes) {
        if (node.nodeType === 3 && /BANCO/i.test(node.nodeValue || '')) node.nodeValue = 'BANCO BIBLIOGRÁFICO';
      }
    }
    const rankingButton = doc.querySelector?.('.utility button[onclick="ranking()"]');
    if (rankingButton && !doc.getElementById('dpi-utility-achievements')) {
      const button = doc.createElement('button');
      button.id = 'dpi-utility-achievements';
      button.type = 'button';
      button.innerHTML = '<b aria-hidden="true">✦</b>MINHAS CONQUISTAS';
      button.addEventListener('click', () => root.achievements?.());
      rankingButton.after(button);
      rankingButton.parentElement.classList.add('dpi-utility-four');
    }
    if (typeof doc.getElementById === 'function' && typeof doc.createElement === 'function' && doc.head?.append && !doc.getElementById('dpi-approved-mobile-shell')) {
      const style = doc.createElement('style');
      style.id = 'dpi-approved-mobile-shell';
      style.textContent = `
        @media(max-width:640px){.utility{grid-template-columns:repeat(2,minmax(0,1fr))!important;height:auto!important}.utility button{min-height:46px!important;font-size:10px!important;padding:5px 3px!important}.utility b{display:inline-block!important;margin:0 5px 0 0!important;vertical-align:middle!important;font-size:16px!important}}
        .dpi-game-horizontal-logo{display:block;width:clamp(112px,27vw,164px);height:auto;max-width:100%;object-fit:contain}
        .brandbar .headerbrand.dpi-game-horizontal-logo{width:clamp(112px,27vw,164px)!important;max-width:50%!important}
        .utility.dpi-utility-four{grid-template-columns:repeat(4,minmax(0,1fr))!important}
        @media(max-width:640px){.utility.dpi-utility-four button{line-height:1.15}.utility.dpi-utility-four b{display:block!important;margin:0 0 3px!important}}
        .dpi-play-app:has(.dpi-case-hud) .dpi-play-heading{display:none!important}
        .dpi-play-app:has(.dpi-case-hud) .dpi-play-topbar{grid-template-columns:minmax(0,1fr) auto!important;gap:8px!important}
        .dpi-play-app:has(.dpi-case-hud) .dpi-play-brand{grid-column:1!important;grid-row:1!important}
        .dpi-play-app:has(.dpi-case-hud) .dpi-play-controls{grid-column:2!important;grid-row:1!important}
        .dpi-case-phase{max-height:220px;overflow:hidden;animation:elx-phase-brief 7s ease-in forwards}
        .dpi-case-phase small{display:none!important}
        @keyframes elx-phase-brief{0%,78%{opacity:1;max-height:220px;margin:.7rem 0 1rem;padding:.7rem 1rem;border-left-width:4px}100%{opacity:0;max-height:0;margin:0;padding-block:0;border-left-width:0;visibility:hidden}}
        body.dpi-voice-off .dpi-play-coach,body.dpi-voice-off .dpi-wordgame-coach{display:none!important}
        body.dpi-voice-off .dpi-play-layout,body.dpi-voice-off .dpi-wordgame-layout{grid-template-columns:minmax(0,1fr)!important;gap:0!important;padding-top:8px!important}
        body.dpi-voice-off .dpi-play-content,body.dpi-voice-off .dpi-wordgame-main{grid-column:1/-1!important;width:100%!important;max-width:none!important}
        body.dpi-voice-off .dpi-silent-mission{display:none!important}
        .dpi-play-speech:not(.is-speaking){display:none!important}
        .dpi-play-speech.is-speaking{display:block!important}
        @media(max-width:620px){
          #internal .dpi-play-coach.is-speaking{min-height:200px!important;height:auto!important}
          #internal .dpi-play-coach:not(.is-speaking){min-height:120px!important;height:auto!important}
        }
      `;
      doc.head.append(style);
    }

    if (root.__dpiTransientVoiceUiInstalled || typeof doc.querySelector !== 'function') return;
    root.__dpiTransientVoiceUiInstalled = true;
    const syncBrand = () => syncInGameBrand(doc);
    syncBrand();
    if (typeof root.MutationObserver === 'function') {
      const brandingObserver = new root.MutationObserver(syncBrand);
      for (const headerRoot of [doc.getElementById('internal'), doc.querySelector('.brandbar')]) {
        if (headerRoot) brandingObserver.observe(headerRoot, { childList: true, subtree: true });
      }
    }


    // The visible Conversar control is the user's microphone gesture: start
    // hands-free on tap, and stop on the next tap. Keep the panel open.
    const conversation = doc.querySelector('#elx-conversation');
    const summary = conversation?.querySelector?.('summary');
    summary?.addEventListener?.('click', event => {
      const assistant = root.ELXAssistentes;
      const voice = root.ELXConversation;
      if (!assistant?.isEnabled?.() || !voice) return;
      event.preventDefault();
      if (voice.isHandsFreeActive?.()) voice.stopListening?.();
      else voice.open?.({ voice: true });
    });

    let captionTimer = 0;
    let captionHideTimer = 0;
    let captionPersona = null;
    let requestedCaption = null;
    let replacingSpeech = false;
    const assistant = root.ELXAssistentes;
    const originalSpeak = assistant?.speak;
    if (typeof originalSpeak === 'function') {
      assistant.speak = function (text, persona, ...options) {
        requestedCaption = assistant.isEnabled() && text ? { text, persona: persona || assistant.getPersona() } : null;
        replacingSpeech = true;
        try {
          return originalSpeak.call(this, text, persona, ...options);
        } finally {
          replacingSpeech = false;
        }
      };
    }
    const showCaption = detail => {
      const bubble = doc.querySelector('#internal .dpi-play-speech');
      if (!bubble) return;
      root.clearInterval(captionTimer);
      root.clearTimeout(captionHideTimer);
      captionPersona = detail?.persona || null;
      const name = captionPersona === 'female' ? 'Fernanda' : 'Tom';
      const text = String(detail?.text || '').trim();
      const speaker = doc.createElement('b');
      const caption = doc.createElement('p');
      speaker.textContent = name;
      caption.setAttribute('aria-live', 'polite');
      bubble.replaceChildren(speaker, caption);
      bubble.classList.add('is-speaking');
      caption.textContent = text;
    };
    root.addEventListener('elx-speech-start', event => showCaption(event.detail));
    const closeCaption = event => {
      const endedPersona = event?.detail?.persona;
      if (endedPersona && captionPersona && endedPersona !== captionPersona) return;
      root.clearInterval(captionTimer);
      root.clearTimeout(captionHideTimer);
      captionHideTimer = root.setTimeout(() => {
        doc.querySelectorAll?.('#internal .dpi-play-speech.is-speaking').forEach(node => node.classList.remove('is-speaking'));
      }, 700);
    };
    root.addEventListener('elx-speech-end', event => {
      if (!replacingSpeech) requestedCaption = null;
      closeCaption(event);
    });
    root.addEventListener('elx-voice-unavailable', event => {
      const caption = requestedCaption;
      requestedCaption = null;
      if (caption) showCaption(caption);
      else closeCaption(event);
    });

    // Reveal the complete workflow only in the explicit instruction dialog.
    const originalInstructions = root.dpiRequestInstructions;
    if (typeof originalInstructions === 'function' && typeof root.dpiGameInstructions === 'function' && typeof root.dpiShowInstructionsDialog === 'function') {
      root.dpiRequestInstructions = function () {
        if (!doc.querySelector('#internal .dpi-case-question')) return originalInstructions.apply(this, arguments);
        const workflow = 'Fluxo do plantão: avaliação inicial, histórico e triagem, estabilização e segurança, pergunta clínica, plano de imagem, modalidade e projeções, aquisição e posicionamento, qualidade técnica, interpretação, integração dos achados, reavaliação e próxima conduta, registro e comunicação.';
        const text = root.dpiGameInstructions() + ' ' + workflow;
        root.dpiShowInstructionsDialog(text);
        if (root.ELXAssistentes?.isEnabled?.()) {
          root._coachLine = text + ' Você também pode me interromper e perguntar.';
          root.ELXAssistentes.speak(root._coachLine);
        }
      };
    }
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', applyApprovedMobileShell, { once: true });
  else applyApprovedMobileShell();


  // Read each newly rendered prompt, accept spoken A-D answers when the
  // browser speech-recognition API is available, and make answer feedback
  // dismissible without leaving the old result over the next question.
  function installQuestionAndResultFlow() {
    const doc = root.document;
    if (!doc?.body || root.__dpiQuestionResultFlowInstalled) return;
    root.__dpiQuestionResultFlowInstalled = true;
    const resultSelector = '#internal .feedback.ok,#internal .feedback.no,#internal .dpi-case-feedback.is-correct,#internal .dpi-case-feedback.is-wrong,#internal .dpi-round-result.is-correct,#internal .dpi-round-result.is-wrong';
    let scanTimer = 0;
    // Read-only, in-memory timings. No spoken content, IDs, credentials or UI changes.
    const diagnostics = root.__dpiAudioDiagnostics ||= { questions: [], requests: [], speechStarts: [], mediaStarts: [] };
    diagnostics.mediaStarts ||= [];
    diagnostics.narrationCalls ||= [];
    diagnostics.publicReads ||= [];
    diagnostics.explanationStarts ||= [];
    const keep = (collection, entry) => {
      collection.push(entry);
      if (collection.length > 30) collection.shift();
    };
    const now = () => root.performance?.now?.() ?? Date.now();
    // The inline game sometimes calls its own public reader while rendering.
    // Track that invocation so this observer does not stop and restart the
    // same speech 180 ms later. The wrapper preserves the original return.
    let lastPublicRead = null;
    let lastPublicReadAt = null;
    let observedPublicReader = null;
    const ensurePublicReaderTracked = () => {
      const reader = root.dpiReadQuestion;
      if (typeof reader !== 'function' || reader === observedPublicReader) return;
      const wrapped = function () {
        const current = doc.querySelector('#internal .dpi-round-question,#internal .dpi-case-question,#internal .question-text');
        // renderQ runs inside the result button handler, before the dialog
        // is removed. A blocked read must not suppress the observer's retry.
        if (current?.matches?.('.question-text') && doc.querySelector('.dpi-answer-dialog[role="dialog"]')) return '';
        const invokedAt = now();
        lastPublicRead = {
          question: current,
          prompt: current?.textContent?.replace(/\s+/g, ' ').trim() || '',
          at: invokedAt
        };
        lastPublicReadAt = invokedAt;
        keep(diagnostics.publicReads, {
          at: Math.round(invokedAt),
          kind: current?.matches?.('.dpi-case-question') ? 'plantao' : 'question',
          staticCatalogPending: typeof root.DPIStaticVoice?.settled === 'boolean' ? !root.DPIStaticVoice.settled : null,
          persona: root.ELXAssistentes?.getPersona?.() === 'female' ? 'female' : 'male'
        });
        const internal = doc.getElementById('internal');
        const plantaoText = current?.matches?.('.dpi-case-question') && internal
          ? caseNarration(internal, current) : '';
        // One voice invocation for the entire phase, including the question
        // and choices. Preserve the legacy reader for all other situations.
        if (plantaoText && assistant()?.isEnabled?.() &&
            !internal.querySelector(resultSelector) && !doc.querySelector('.dpi-answer-dialog')) {
          speak(plantaoText);
          return plantaoText;
        }
        return reader.apply(this, arguments);
      };
      observedPublicReader = wrapped;
      root.dpiReadQuestion = wrapped;
    };
    ensurePublicReaderTracked();
    let latestQuestionAt = 0;
    root.addEventListener('elx-speech-start', () => {
      const at = now();
      keep(diagnostics.speechStarts, {
        msAfterQuestionDetected: latestQuestionAt ? Math.round(at - latestQuestionAt) : null,
        msAfterPublicRead: lastPublicReadAt !== null ? Math.round(at - lastPublicReadAt) : null,
        at: Math.round(at)
      });
    });
    // 'playing' is the browser's media playback event, not merely a TTS request.
    // It can also include sound effects or music; do not label it neural speech.
    doc.addEventListener('playing', event => {
      if (event.target?.tagName !== 'AUDIO') return;
      const at = now();
      keep(diagnostics.mediaStarts, {
        msAfterQuestionDetected: latestQuestionAt ? Math.round(at - latestQuestionAt) : null,
        msAfterPublicRead: lastPublicReadAt !== null ? Math.round(at - lastPublicReadAt) : null,
        at: Math.round(at)
      });
    }, true);
    if (typeof root.PerformanceObserver === 'function') {
      try {
        const observeTts = new root.PerformanceObserver(list => {
          list.getEntries().forEach(entry => {
            if (!/\/api\/tts(?:\?|$)/.test(entry.name)) return;
            keep(diagnostics.requests, {
              startedAt: Math.round(entry.startTime),
              totalMs: Math.round(entry.duration),
              // These resource timestamps distinguish waiting for initial headers
              // from receiving the response body; no URLs or audio content stored.
              msUntilFirstByte: Number.isFinite(entry.responseStart) && entry.responseStart > 0 &&
                entry.responseStart >= entry.startTime
                ? Math.round(entry.responseStart - entry.startTime) : null,
              msReceivingBody: Number.isFinite(entry.responseEnd) && Number.isFinite(entry.responseStart) &&
                entry.responseEnd >= entry.responseStart && entry.responseStart > 0
                ? Math.round(entry.responseEnd - entry.responseStart) : null,
              serverTimings: (entry.serverTiming || []).map(item => ({
                name: item.name,
                durationMs: Math.round(item.duration)
              }))
            });
          });
        });
        observeTts.observe({ type: 'resource', buffered: true });
      } catch (_) { /* PerformanceObserver is optional. */ }
    }
    const assistant = () => root.ELXAssistentes;
    const speak = (text, done) => {
      const voice = assistant();
      if (voice?.isEnabled?.() && text) return voice.speak(text, voice.getPersona?.() || 'male', true, done);
    };
    // Plantão phases use the existing label as their source of truth. Explain
    // the learning objective, not a clinical diagnosis or a prescribed action.
    const phaseGuidance = {
      'AVALIAÇÃO INICIAL': 'Observe o estado geral e identifique prioridades.',
      'HISTÓRICO E TRIAGEM': 'Relacione o histórico aos sinais e à urgência.',
      'ESTABILIZAÇÃO E SEGURANÇA': 'Considere a estabilidade e a segurança antes da imagem.',
      'PERGUNTA CLÍNICA': 'Defina qual dúvida o exame deve esclarecer.',
      'PLANO DE IMAGEM': 'Escolha o método de imagem conforme o objetivo clínico.',
      'MODALIDADE E PROJEÇÕES': 'Avalie quais projeções respondem à pergunta clínica.',
      'AQUISIÇÃO E POSICIONAMENTO': 'Considere posicionamento e técnica para obter imagens adequadas.',
      'QUALIDADE TÉCNICA': 'Confira se as imagens permitem uma avaliação confiável.',
      'INTERPRETAÇÃO': 'Analise os achados e suas limitações.',
      'INTEGRAÇÃO DOS ACHADOS': 'Relacione os achados à apresentação clínica.',
      'REAVALIAÇÃO E PRÓXIMA CONDUTA': 'Reavalie a evolução e a necessidade de novas medidas.',
      'REGISTRO E COMUNICAÇÃO': 'Organize as informações e comunique as conclusões.'
    };
    const caseNarration = (internal, question) => {
      const phase = internal.querySelector('.dpi-case-phase b')?.textContent?.replace(/\s+/g, ' ').trim().toUpperCase();
      if (!phase || !Object.prototype.hasOwnProperty.call(phaseGuidance, phase)) return '';
      const prompt = question?.textContent?.replace(/\s+/g, ' ').trim() || '';
      if (!prompt) return '';
      const options = [...internal.querySelectorAll('.dpi-case-option')].slice(0, 4)
        .map((button, index) => {
          const label = String.fromCharCode(65 + index);
          const answer = String(button.querySelector?.('span')?.textContent || button.textContent || '')
            .replace(/\s+/g, ' ').replace(/^[A-D]\s*[.:)–-]\s*/i, '').trim();
          return answer ? 'Alternativa ' + label + ': ' + answer : '';
        }).filter(Boolean);
      return ['Etapa do plantão: ' + phase + '.', phaseGuidance[phase], prompt, ...options].join(' ');
    };
    const openResult = node => {
      if (!node?.isConnected || node.dataset.dpiDialogOpen || !node.matches(resultSelector)) return;
      node.dataset.dpiDialogOpen = 'true';
      const overlay = doc.createElement('div');
      overlay.className = 'dpi-answer-dialog';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Resultado da resposta');
      Object.assign(overlay.style, { position:'fixed', inset:'0', zIndex:'10060', display:'grid', placeItems:'center', padding:'16px', background:'#001522cc', overflowY:'auto' });
      const card = doc.createElement('section');
      Object.assign(card.style, { position:'relative', width:'min(100%,620px)', maxHeight:'min(84dvh,760px)', overflowY:'auto', padding:'22px 18px 18px', border:'1px solid #64cedd', borderRadius:'20px', background:'linear-gradient(145deg,#f7fcfd,#eaf5f7)', boxShadow:'0 24px 70px #00101dcc', color:'#17364d' });
      const close = doc.createElement('button');
      close.type = 'button';
      close.className = 'dpi-answer-dialog__close';
      close.setAttribute('aria-label', 'Fechar resultado e continuar');
      close.title = 'Fechar resultado';
      close.textContent = '×';
      Object.assign(close.style, { position:'sticky', float:'right', top:'0', zIndex:'2', width:'42px', height:'42px', margin:'-10px -8px 6px 10px', border:'1px solid #8cb8c5', borderRadius:'50%', background:'#fff', color:'#17364d', font:'700 26px/1 Arial,sans-serif', cursor:'pointer' });
      const isHotspot = node.hasAttribute('data-dpi-hotspot-result');
      const next = node.querySelector('#dpi-approved-hotspot-next,button[onclick*="nextQuestion"],button[onclick*="caseRender"],button[onclick*="DpiGameRounds.next"],button[onclick*="nextAssociation"]');
      let stopExplanation = () => {};
      const removeResult = () => {
        stopExplanation();
        overlay.remove();
        if (node.isConnected) node.remove();
      };
      next?.addEventListener('click', () => stopExplanation(), { capture:true, once:true });
      next?.addEventListener('click', removeResult, { once:true });
      let exit = [...node.querySelectorAll('button')].find(button => /\bSAIR\b/i.test(button.textContent));
      if (!isHotspot && !exit && next && typeof root.showHome === 'function') {
        exit = doc.createElement('button');
        exit.type = 'button';
        exit.className = 'btn secondary';
        exit.textContent = '← SAIR';
        exit.addEventListener('click', () => root.showHome());
        next.insertAdjacentElement('afterend', exit);
      }
      exit?.addEventListener('click', () => stopExplanation(), { capture:true, once:true });
      exit?.addEventListener('click', removeResult, { once:true });
      const dismiss = () => {
        try { if (next && !next.disabled) next.click(); }
        finally { removeResult(); }
      };
      if (isHotspot) {
        close.hidden = Boolean(next);
        node.querySelector('[data-dpi-retry]')?.addEventListener('click', dismiss);
      }
      close.addEventListener('click', dismiss);
      overlay.addEventListener('keydown', event => { if (event.key === 'Escape' && !close.hidden && !close.disabled) dismiss(); });
      card.append(close, node);
      overlay.append(card);
      doc.body.append(overlay);
      const openedAt = now();
      if (isHotspot && next) {
        card.tabIndex = -1;
        card.focus({ preventScroll:true });
      } else {
        close.focus({ preventScroll:true });
      }
      if (isHotspot) return;
      const paragraphs = [...node.querySelectorAll('p')]
        .map(paragraph => paragraph.textContent.replace(/\s+/g, ' ').trim())
        .filter(text => text && !/^(Sua escolha|Resposta|Fonte|Pontuação)\b/i.test(text))
        .map(text => text.replace(/^Por que:\s*/i, ''));
      const explanation = [...new Set(paragraphs)].join(' ');
      lastPublicReadAt = null;
      latestQuestionAt = 0;
      const voice = assistant();
      if (!voice?.isEnabled?.() || !explanation) return;

      const status = doc.createElement('p');
      status.setAttribute('role', 'status');
      card.append(status);
      const background = [...doc.body.children].filter(element => element !== overlay && !element.inert);
      background.forEach(element => { element.inert = true; });
      let unlocked = false;
      const voiceTimeout = root.setTimeout(() => {
        unavailable();
        voice.stop();
      }, 120000);
      function unlock(message) {
        if (unlocked) return;
        unlocked = true;
        root.clearTimeout(voiceTimeout);
        root.removeEventListener('elx-voice-unavailable', unavailable);
        root.removeEventListener('elx-speech-start', recordExplanationStart);
        background.forEach(element => { element.inert = false; });
        status.textContent = message;
      }
      stopExplanation = () => {
        if (unlocked) return;
        unlock('');
        voice.stop();
      };
      function unavailable() {
        unlock('Áudio indisponível. Leia a explicação na tela para continuar.');
      }
      function recordExplanationStart() {
        if (next?.getAttribute('onclick')?.includes('nextQuestion')) {
          try { prepareAfterFeedback(); } catch (_) { /* Normal playback remains available. */ }
        }
        const at = now();
        keep(diagnostics.explanationStarts, {
          at: Math.round(at),
          msAfterDialogOpened: Math.round(at - openedAt),
          msAfterPlaybackRequested: Math.round(at - playbackRequestedAt)
        });
      }
      let playbackRequestedAt;
      voice.stop();
      root.addEventListener('elx-voice-unavailable', unavailable);
      // Prepare the first clip while the result is being presented. The
      // voice engine emits the caption event when audio actually starts.
      try { prepareQuestionSpeech?.(explanation); } catch (_) { /* Playback can prepare it on demand. */ }
      root.setTimeout(() => {
        if (unlocked || !overlay.isConnected || !node.isConnected || !voice.isEnabled()) {
          unavailable();
          return;
        }
        try {
          playbackRequestedAt = now();
          root.addEventListener('elx-speech-start', recordExplanationStart, { once:true });
          if (!speak(explanation, () => unlock('Leitura concluída.'))) unavailable();
        } catch {
          unavailable();
        }
      }, Math.max(0, 1000 - (now() - openedAt)));
    };
    let lastSpokenPrompt = '';
    let lastSpokenQuestion = null;
    let narrationGeneration = 0;
    const scan = () => {
      scanTimer = 0;
      // The large inline bundle may install or replace its reader after this
      // module initializes; track the currently active function, not just the
      // one available at DOMContentLoaded.
      ensurePublicReaderTracked();
      const internal = doc.getElementById('internal');
      if (!internal) return;
      // Answer feedback takes precedence: never queue a question while its
      // explanation is opening or being narrated.
      const result = internal.querySelector(resultSelector);
      if (result) {
        ++narrationGeneration;
        // Feedback separates questions even if the inline game reuses the
        // same DOM node and wording for the following round.
        lastSpokenQuestion = null;
        lastSpokenPrompt = '';
        lastPublicRead = null;
        lastPublicReadAt = null;
        openResult(result);
        return;
      }
      if (doc.querySelector('.dpi-answer-dialog')) return;
      const question = internal.querySelector('.dpi-round-question,.dpi-case-question,.question-text');
      const prompt = question?.textContent?.replace(/\s+/g, ' ').trim() || '';
      // An emptied/removed question ends the current presentation. Re-rendering
      // identical wording later is still a new question and must be readable.
      if (!prompt) {
        if (lastSpokenQuestion) ++narrationGeneration;
        lastSpokenQuestion = null;
        lastSpokenPrompt = '';
        lastPublicRead = null;
        lastPublicReadAt = null;
        latestQuestionAt = 0;
        return;
      }
      // A different rendered question must be narrated even when its wording repeats.
      if (prompt && (question !== lastSpokenQuestion || prompt !== lastSpokenPrompt)) {
        if (lastPublicRead?.question !== question || lastPublicRead.prompt !== prompt) lastPublicReadAt = null;
        lastSpokenQuestion = question;
        lastSpokenPrompt = prompt;
        latestQuestionAt = now();
        const detectedAt = latestQuestionAt;
        const generation = ++narrationGeneration;
        keep(diagnostics.questions, {
          detectedAt: Math.round(latestQuestionAt),
          browserVoiceSpeaking: Boolean(root.speechSynthesis?.speaking),
          browserVoicePending: Boolean(root.speechSynthesis?.pending),
          neuralAssistantEnabled: Boolean(assistant()?.isEnabled?.())
        });
        root.setTimeout(() => {
          if (generation !== narrationGeneration || !question.isConnected || !internal.contains(question) ||
              internal.querySelector(resultSelector) || doc.querySelector('.dpi-answer-dialog') ||
              question.textContent.replace(/\s+/g, ' ').trim() !== prompt) return;
          // The original reader may run before this observer notices the
          // question. Suppress its fallback by rendered question identity
          // rather than clock proximity: heavy main-thread work can delay
          // DOM observation well beyond any fixed time window.
          if (lastPublicRead?.question === question &&
              lastPublicRead.prompt === prompt) return;
          ensurePublicReaderTracked();
          const viaReader = typeof root.dpiReadQuestion === 'function';
          keep(diagnostics.narrationCalls, {
            at: Math.round(now()),
            msAfterQuestionDetected: Math.round(now() - detectedAt),
            path: viaReader ? 'public-question-reader' : 'assistant-fallback',
            browserVoiceSpeaking: Boolean(root.speechSynthesis?.speaking),
            browserVoicePending: Boolean(root.speechSynthesis?.pending),
            staticCatalogPending: typeof root.DPIStaticVoice?.settled === 'boolean' ? !root.DPIStaticVoice.settled : null
          });
          const plantaoText = question.matches?.('.dpi-case-question') ? caseNarration(internal, question) : '';
          if (plantaoText && assistant()?.isEnabled?.()) speak(plantaoText);
          else if (viaReader) root.dpiReadQuestion();
          else speak(prompt);
        }, 180);
      }
    };
    // Coalesce frequent DOM changes without postponing narration indefinitely.
    // Preserve the existing 180 ms stability check before reading the prompt.
    const schedule = () => {
      if (scanTimer) return;
      scanTimer = root.setTimeout(scan, 32);
    };
    const internal = doc.getElementById('internal');
    if (internal && typeof root.MutationObserver === 'function') {
      new root.MutationObserver(schedule).observe(internal, { childList:true, subtree:true, characterData:true });
      schedule();
    }

    // The legacy inline handler points at a function scoped inside its script.
    // Route the visible case/question button through the public question reader.
    doc.addEventListener('click', event => {
      const answer = event.target?.closest?.('#internal button.option, #internal button.dpi-case-option, #internal button.dpi-round-option, #dpi-approved-hotspot-stage');
      if (!answer || answer.disabled) return;
      ++narrationGeneration;
      assistant()?.stop?.();
    }, true);
    doc.addEventListener('click', event => {
      const trigger = event.target?.closest?.('#internal .dpi-case-trigger');
      if (!trigger) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const question = doc.querySelector('#internal .dpi-case-question,#internal .question-text,#internal .dpi-round-question,#internal .miniStage > p');
      if (question && typeof root.dpiReadQuestion === 'function') {
        root.dpiReadQuestion();
        return;
      }
      const voice = assistant();
      const title = doc.querySelector('#internal .dpi-play-content h2')?.textContent?.trim() || 'Desafio DPI';
      const prompt = question?.textContent?.replace(/\s+/g, ' ').trim() || '';
      const options = [...doc.querySelectorAll('#internal .option:not(:disabled),#internal .dpi-case-option:not(:disabled),#internal .dpi-round-option:not(:disabled)')]
        .slice(0, 4).map((button, index) => String.fromCharCode(65 + index) + ': ' + button.innerText.trim());
      const text = [title, prompt, ...options].filter(Boolean).join('. ');
      if (voice?.isEnabled?.() && text) voice.speak(text, voice.getPersona?.() || 'male', true);
    }, true);

    const voicePanel = doc.getElementById('elx-conversation');
    const nativeRecognition = root.SpeechRecognition || root.webkitSpeechRecognition;
    if (typeof voicePanel?.querySelectorAll === 'function' && typeof voicePanel.addEventListener === 'function') {
      const panel = voicePanel.querySelector('.elx-conversation-panel');
      const intro = panel?.querySelector(':scope > p');
      const microphone = voicePanel.querySelector('#elx-listen');
      const instructions = 'Para jogar sem usar as mãos, ative o microfone e permita o acesso no navegador. Depois da pergunta, diga a resposta por extenso ou diga, por exemplo, alternativa B. Você pode dizer confirmar, próxima pergunta, voltar ou explorar outros desafios. Para abrir um jogo, diga o nome dele. Por exemplo, Quiz diagnóstico, Plantão ou Caça-palavras.';
      for (const field of voicePanel.querySelectorAll('label[for="elx-question"],#elx-question,button[type="submit"]')) {
        field.style.display = 'none';
      }
      if (microphone) microphone.textContent = '🎙️ Ativar ou parar o microfone';
      if (intro) {
        const title = doc.createElement('h2');
        title.textContent = 'Como jogar com as mãos livres';
        intro.before(title);
      }
      if (intro) intro.textContent = typeof nativeRecognition === 'function'
        ? instructions
        : 'O reconhecimento de voz está indisponível neste navegador. Você pode jogar pelos botões.';
      voicePanel.addEventListener('toggle', () => {
        if (voicePanel.open && assistant()?.isEnabled?.()) assistant().speak(intro?.textContent || instructions);
      });
    }
    if (typeof nativeRecognition !== 'function') return;

    const normalize = value => String(value || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const optionSelectors = ['.option','.dpi-case-option','.dpi-round-option','.dpi-target-dot'];
    const available = selector => [...doc.querySelectorAll(selector)].filter(button =>
      !button.disabled && !button.hidden && button.getAttribute('aria-hidden') !== 'true');
    const click = button => () => { if (button.isConnected && !button.disabled) button.click(); };
    const challengeNames = new Set([
      'relampago','alvo','roleta tematica','eliminacao','associacao','caca palavras',
      'forca','forca clinica','palavras cruzadas','feche o diagnostico','olhar diagnostico',
      'detetive da imagem','dpi integrado','qual exame','qual projecao'
    ]);
    const challengeAliases = { 'roleta dpi':'roleta tematica', 'forca clinica':'forca' };
    const findChallenge = name => available('#internal .dpi-minigame-card').find(card =>
      normalize(card.querySelector('b')?.textContent) === name);
    function voiceAction(transcript) {
      const text = normalize(transcript);
      const confirmation = doc.querySelector('#dpi-round-confirmation, #dpi-answer-confirmation');
      if (confirmation) {
        const accept = /^(sim|confirmar|confirmo|confirmar resposta|pode confirmar|desistir e explorar)$/.test(text);
        const cancel = /^(nao|cancelar|rever|rever alternativas|continuar jogando)$/.test(text);
        const button = (accept || cancel) && confirmation.querySelector(accept
          ? '.dpi-answer-confirm-actions .btn:not(.secondary)'
          : '.dpi-answer-confirm-actions .secondary');
        return button ? click(button) : null;
      }
      if (/^(voltar|voltar a arena|voltar aos minijogos|ir para outros desafios|explorar outros desafios|outros desafios)$/.test(text)) {
        const back = available('#internal .dpi-play-footer button, #internal .dpi-wordgame-footer button')
          .find(button => button.getAttribute('onclick') === 'dpiExploreChallenges()');
        if (back) return click(back);
      }
      const spokenName = text.replace(/^(?:(?:abrir|abra|iniciar|inicie|comecar|comece|jogar|jogue|ir para|quero jogar) )(?:(?:o|a) )?/, '');
      if (/^(plantao(?: dpi| veterinario)?|comecar|iniciar)$/.test(spokenName)) {
        const start = available('#internal .dpi-case-start')[0];
        if (start) return click(start);
      }
      const mainMode = /^(quiz(?: diagnostico| dpi)?)$/.test(spokenName) ? 'quiz'
        : /^plantao(?: dpi| veterinario)?$/.test(spokenName) ? 'plantao' : '';
      if (mainMode) {
        const entry = available('#internal button[onclick="route(\'' + mainMode + '\')"]')[0];
        if (entry) return click(entry);
      }
      const quizSize = spokenName.match(/^(?:(?:quiz de|rodada de) )?(10|25|50|dez|vinte e cinco|cinquenta)(?: questoes| perguntas)?$/)?.[1];
      if (quizSize) {
        const number = ({ dez:'10', 'vinte e cinco':'25', cinquenta:'50' })[quizSize] || quizSize;
        const round = available('#internal button[data-quiz-size="' + number + '"]')[0];
        if (round) return click(round);
      }
      const name = challengeAliases[spokenName] || spokenName;
      if (name === 'feche o diagnostico' && root.DpiGameRounds?.isModeAvailable?.('diagnosis') === false) return null;
      if (challengeNames.has(name) && typeof root.dpiExploreChallenges === 'function') {
        return async () => {
          const current = findChallenge(name);
          if (current) { click(current)();return; }
          await root.dpiExploreChallenges();
          const card = findChallenge(name);
          if (card) click(card)();
        };
      }
      const spokenLetter = text.match(/^(?:alternativa|opcao|letra|resposta)(?: (?:e|eh|seria))?(?: a)? ([abcd]|be|ce|de)$/)?.[1];
      const letter = spokenLetter?.[0] || text.match(/^[abcd]$/)?.[0];
      const answerText = text.replace(/^(?:a )?resposta (?:e|eh|seria) /, '');
      for (const selector of optionSelectors) {
        const options = [...doc.querySelectorAll('#internal ' + selector)];
        if (!options.length) continue;
        const matches = letter ? [options[letter.charCodeAt(0)-97]] : options.filter(button => {
          const label = normalize(button.querySelector('span')?.textContent || button.textContent);
          return answerText === label || answerText === label.replace(/^[abcd] /, '');
        });
        const button = matches.length === 1 && matches[0];
        if (button && !button.disabled && !button.hidden && button.getAttribute('aria-hidden') !== 'true') return click(button);
      }
      return null;
    }
    let narration = '', narrationEndedAt = 0, narrationActive = false;
    root.addEventListener('elx-speech-start', event => {
      narration = normalize(event.detail?.text);
      narrationActive = true;
    });
    for (const event of ['elx-speech-end','elx-speech-paused','elx-voice-unavailable']) {
      root.addEventListener(event, () => { narrationActive = false;narrationEndedAt = Date.now(); });
    }
    const NativeRecognition = nativeRecognition;
    function VoiceRecognition() {
      const instance = new NativeRecognition();
      let handler = null;
      let attached = false;
      Object.defineProperty(instance, 'onresult', {
        configurable:true,
        get:() => handler,
        set:value => {
          handler = typeof value === 'function' ? value : null;
          if (!handler || attached || typeof instance.addEventListener !== 'function') return;
          attached = true;
          instance.addEventListener('result', event => {
            if (!handler) return;
            const deferred = [];
            const results = Array.from(event.results || [], (item, index) => {
              const transcript = String(item?.[0]?.transcript || '').trim();
              const action = item?.isFinal && index >= (event.resultIndex || 0) ? voiceAction(transcript) : null;
              const heard = normalize(transcript);
              const echo = (narrationActive || Date.now() - narrationEndedAt < 900)
                && heard && (' ' + narration + ' ').includes(' ' + heard + ' ');
              if (action && !echo) deferred.push(action);
              return { 0:{ transcript:echo ? '' : transcript }, isFinal:!!item?.isFinal && !action && !echo };
            });
            handler.call(instance, { resultIndex:Number(event.resultIndex)||0, results });
            if (deferred.length) root.setTimeout(() => deferred.forEach(action => { Promise.resolve().then(action).catch(() => {}); }), 0);
          });
        }
      });
      return instance;
    }
    VoiceRecognition.prototype = NativeRecognition.prototype;
    try {
      Object.setPrototypeOf(VoiceRecognition, NativeRecognition);
      root.SpeechRecognition = VoiceRecognition;
      if (root.webkitSpeechRecognition === NativeRecognition) root.webkitSpeechRecognition = VoiceRecognition;
    } catch (error) { root.console?.warn?.('Respostas por voz indisponíveis neste navegador.', error); }
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', installQuestionAndResultFlow, { once:true });
  else installQuestionAndResultFlow();

  // Windows' cover launch can run inside a browser configuration that blocks
  // new tabs from a loopback address. Library references therefore navigate
  // the current tab in that route; Back returns to the same game screen.
  if (returningToDpiCover && typeof root.document.addEventListener === 'function') {
    root.document.addEventListener('click', event => {
      const link = event.target?.closest?.('.dpi-library-page a[href^="http"]');
      if (!link) return;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }, true);
  }

  function extendMenu(action, insertBefore, extraMarkup) {
    const original = root[action];
    if (typeof original !== 'function' || typeof root.shell !== 'function') return;
    root[action] = function () {
      const shell = root.shell;
      root.shell = function (title, body, ...args) {
        return shell.call(this, title, body.replace(insertBefore, extraMarkup + insertBefore), ...args);
      };
      try { return original.apply(this, arguments); }
      finally { root.shell = shell; }
    };
  }

  extendMenu('quizMenu', '<div class="navrow">', `
    <button class="btn secondary" onclick="location.assign('/expansao-dpi?secao=quiz')">MÓDULOS DO QUIZ</button>`);

  if (!mode || !Object.prototype.hasOwnProperty.call(actions, mode)) return;
  root.document.documentElement.classList.add('dpi-route-pending');

  function showDpiModeMenu() {
    if (typeof root.shell !== 'function') return false;
    const gridStart = '<div class="dpi-minigame-grid">';
    const mainModes = `<button type="button" class="dpi-minigame-card" onclick="route('quiz')"><i>▤</i><span><b>Quiz diagnóstico</b><small>Escolha uma rodada de 10, 25 ou 50 questões.</small></span><em>↗</em></button>
      <button type="button" class="dpi-minigame-card" onclick="route('plantao')"><i>🚨</i><span><b>Plantão DPI</b><small>Conduza casos e decisões clínicas.</small></span><em>↗</em></button>`;
    if (typeof root.challenges !== 'function') {
      root.shell('Escolha como quer jogar', gridStart + mainModes + '</div>');
      return true;
    }
    const shell = root.shell;
    root.shell = function (title, body, ...args) {
      const grid = String(body).indexOf(gridStart);
      if (grid < 0) return shell.call(this, title, body, ...args);
      return shell.call(this, 'Escolha como quer jogar', gridStart
        + mainModes + body.slice(grid + gridStart.length), ...args);
    };
    try { root.challenges(); }
    finally { root.shell = shell; }
    root.document.querySelector('#internal .dpi-play-footer button[onclick="dpiExploreChallenges()"]')?.remove();
    return true;
  }
  root.dpiModeMenu = showDpiModeMenu;
  // The game keeps afterReg in a lexical let, so setting window.afterReg cannot
  // redirect the original guest/profile callbacks. Show the mode menu after
  // either identity path closes successfully.
  const showMenuAfterIdentity = () => {
    if (mode === 'start' && !root.document.querySelector('#register.on')) showDpiModeMenu();
  };
  const originalShowHome = root.showHome;
  const runIdentityAction = (action, receiver, args) => {
    const routedShowHome = root.showHome;
    if (returningToDpiCover && typeof originalShowHome === 'function') root.showHome = originalShowHome;
    try { return action.apply(receiver, args); }
    finally { if (returningToDpiCover && routedShowHome) root.showHome = routedShowHome; }
  };
  const originalContinueAsGuest = root.continueAsGuest;
  if (typeof originalContinueAsGuest === 'function') {
    root.continueAsGuest = function () {
      const result = runIdentityAction(originalContinueAsGuest, this, arguments);
      showMenuAfterIdentity();
      return result;
    };
  }
  const originalSaveProfile = root.saveProfile;
  if (typeof originalSaveProfile === 'function') {
    root.saveProfile = function () {
      const result = runIdentityAction(originalSaveProfile, this, arguments);
      if (typeof root.prof === 'function' && root.prof()) showMenuAfterIdentity();
      return result;
    };
  }
  const exploreChallenges = root.dpiExploreChallenges;
  if (typeof exploreChallenges === 'function') {
    root.dpiExploreChallenges = async function () {
      if (root._dpiCurrentGameTitle !== 'Arena de minijogos') {
        await exploreChallenges.apply(this, arguments);
      }
      if (root._dpiCurrentGameTitle !== 'Arena de minijogos') return;
      showDpiModeMenu();

      const heading = root.document.querySelector('#internal .dpi-play-content h2');
      if (!heading || heading.textContent.trim() !== 'Escolha como quer jogar') return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    };
  }

  const originalRoute = root.route;
  if (typeof originalRoute === 'function') {
    root.route = function (destination) {
      if (destination === 'modeMenu') return showDpiModeMenu();
      return originalRoute.apply(this, arguments);
    };
  }

  function startFromPresentation() {
    if (root.dpiIsVisitorTest?.()) return showDpiModeMenu();
    if (typeof root.prof !== 'function' || typeof root.profile !== 'function') return false;
    if (root.prof()) { return root.route ? root.route('modeMenu') : showDpiModeMenu(); }
    root.profile();
    if (root.document.querySelector('#register.on')) root.afterReg = 'modeMenu';
    return true;
  }
  function openPresentationFeature() {
    if (!['study', 'practice', 'evolve'].includes(presentationFeature)) {
      root.location.assign('/dpi-home.html');
      return true;
    }
    root.dpiFeatureDialog(presentationFeature);
    return true;
  }
  root.startFromPresentation = startFromPresentation;
  root.openPresentationFeature = openPresentationFeature;
  const originalCloseFeature = root.dpiCloseFeatureDialog;
  if (mode === 'feature' && returningToDpiCover && typeof originalCloseFeature === 'function') {
    root.dpiCloseFeatureDialog = function () {
      originalCloseFeature.apply(this, arguments);
      root.location.assign('/dpi-home.html');
    };
  }
  if (returningToDpiCover && typeof originalShowHome === 'function') {
    root.showHome = function () { root.location.assign('/dpi-home.html'); };
  }

  function ensurePlantaoScreen() {
    if (mode !== 'plantao' || typeof root.document.getElementById !== 'function') return false;
    const internal = root.document.getElementById('internal');
    if (internal?.classList.contains('on')) return true;
    if (typeof root.caseView !== 'function') return false;
    root.caseView();
    return Boolean(root.document.getElementById('internal')?.classList.contains('on'));
  }

  function dispatch(attempt) {
    const action = root[actions[mode]];
    if (typeof action === 'function') {
      try {
        action();
        ensurePlantaoScreen();
        root.document.documentElement.classList.remove('dpi-route-pending');
        return;
      } catch (error) {
        try { ensurePlantaoScreen(); } catch (fallbackError) { root.console.error('Falha ao abrir a tela do Plantão.', fallbackError); }
        root.document.documentElement.classList.remove('dpi-route-pending');
        root.console.error('Não foi possível abrir o modo DPI solicitado.', error);
        return;
      }
    }
    if (attempt < 80) return root.setTimeout(() => dispatch(attempt + 1), 50);
    try { if (ensurePlantaoScreen()) { root.document.documentElement.classList.remove('dpi-route-pending'); return; } } catch (error) { root.console.error('Falha ao abrir a tela do Plantão.', error); }
    root.document.documentElement.classList.remove('dpi-route-pending');
    root.console.error('A ação DPI não está disponível:', actions[mode]);
  }

  const start = () => root.setTimeout(() => dispatch(0), 0);
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window);
if (document.currentScript?.src) import("../../assets/dpi-comments.js");
if (document.currentScript?.src) import("../../assets/dpi-library-contributions.js");
