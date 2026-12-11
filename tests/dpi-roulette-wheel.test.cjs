const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('roulette interrupts its introduction on the first click and draws a topic on the second', () => {
  const timers = new Map();
  const heading = { textContent: '' };
  const status = { textContent: '' };
  let speaking = false, markup, wheel;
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
    querySelectorAll: () => []
  };
  window.DpiRoundEngine = {};
  window.ELXAssistentes = {
    speak(text) {
      assert.match(text, /Toque na roleta para girar/);
      speaking = true;
      return true;
    },
    stop() { speaking = false; },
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
  assert.equal(wheel.disabled, false);
  assert.equal(speaking, true);
  const topics = [...markup.matchAll(/class="dpi-roulette-label"[^>]*>([^<]+)/g)].map(match => match[1]);
  wheel.click();
  assert.equal(speaking, false);
  assert.equal(wheel.classList.has('is-spinning'), true);
  assert.equal(wheel.ariaLabel, 'Parar roleta');
  wheel.click();
  assert.equal(wheel.disabled, true);
  assert.equal(wheel.style.transform, 'rotate(90deg)');
  timers.get(450)();
  assert.equal(window.DpiGameRounds.getSession().questions[0].subtema, topics[1]);
});
