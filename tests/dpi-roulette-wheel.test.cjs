const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('roulette waits for the whole introduction and draws a topic with a second wheel click', () => {
  const timers = new Map();
  const controls = [{ disabled: false, dataset: {} }, { disabled: true, dataset: {} }];
  const heading = { textContent: '' };
  const status = { textContent: '' };
  let done, markup, wheel;
  class Wheel extends EventTarget {
    classList = new Set();
    style = {};
    angle = 0;
    ariaLabel = '';
    setAttribute(name, value) { if (name === 'aria-label') this.ariaLabel = value; }
    click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  }
  const window = new EventTarget();
  window.document = {
    getElementById: id => ({ dpiRouletteWheel: wheel, dpiRouletteStatus: status })[id] || null,
    querySelector: selector => selector.includes('h2') ? heading : null,
    querySelectorAll: selector => selector.includes('intro-lock') ? controls.filter(item => item.dataset.rouletteIntroLock) : controls
  };
  window.DpiRoundEngine = {};
  window.ELXAssistentes = {
    speak(text, persona, scientific, onDone) {
      assert.match(text, /Toque na roleta para girar/);
      done = onDone;
      return true;
    },
    isEnabled: () => false
  };
  window.getComputedStyle = () => ({ transform: 'matrix(0, 1, -1, 0, 0, 0)' });
  const BANK = ['Imagem', 'Anatomia'].map((subtema, i) => ({
    id: String(i + 1), subtema, pergunta: 'Pergunta sobre ' + subtema, letra_correta: 'A'
  }));
  vm.runInNewContext(fs.readFileSync('dpi-r18.1/voz-e-mascotes/dpi-game-rounds.js', 'utf8'), {
    window, BANK, miniNav: () => '<button>DESAFIOS</button>', Math, clearInterval() {}, setInterval() {},
    setTimeout(callback, delay) { timers.set(delay, callback); return delay; },
    clearTimeout: timer => timers.delete(timer),
    shell(title, body) {
      markup = body;
      wheel = /id="dpiRouletteWheel"/.test(body) ? new Wheel() : null;
      if (wheel) {
        wheel.classList.remove = wheel.classList.delete.bind(wheel.classList);
        wheel.disabled = /id="dpiRouletteWheel"[^>]+ disabled /.test(body);
      }
    }
  });
  window.DpiGameRounds.start('target');
  assert.match(markup, /<button[^>]+id="dpiRouletteWheel"/);
  assert.doesNotMatch(markup, /dpiRouletteGenerate|dpiRouletteStop|>DESAFIOS</);
  assert.equal(wheel.disabled, true);
  assert.equal(controls[0].disabled, true);
  wheel.click();
  assert.equal(wheel.classList.has('is-spinning'), false);
  window.dispatchEvent(new Event('elx-speech-start'));
  window.dispatchEvent(new Event('elx-speech-end'));
  assert.equal(wheel.disabled, true);
  done();
  assert.equal(controls[0].disabled, false);
  assert.equal(controls[1].disabled, true);
  const topics = [...markup.matchAll(/class="dpi-roulette-label"[^>]*>([^<]+)/g)].map(match => match[1]);
  wheel.click();
  assert.equal(wheel.classList.has('is-spinning'), true);
  assert.equal(wheel.ariaLabel, 'Parar roleta');
  wheel.click();
  assert.equal(wheel.disabled, true);
  assert.equal(wheel.style.transform, 'rotate(90deg)');
  timers.get(450)();
  assert.equal(window.DpiGameRounds.getSession().questions[0].subtema, topics[1]);
  controls[0] = { disabled: false, dataset: {} };
  controls[1] = { disabled: true, dataset: {} };

  window.DpiGameRounds.start('target');
  window.dispatchEvent(new Event('elx-speech-start'));
  assert.equal(wheel.disabled, true);
  assert.equal(timers.has(10000), false);
  timers.get(20000)();
  assert.equal(wheel.disabled, false);
  assert.equal(controls[0].disabled, false);
  assert.equal(controls[1].disabled, true);
  wheel.click();
  assert.equal(wheel.classList.has('is-spinning'), true);
});
