const test = require('node:test');
const assert = require('node:assert/strict');
const spokenText = require('../dpi-r18.1/voz-e-mascotes/dpi-spoken-text.js');

test('Arena is sent as a natural Portuguese word while technical acronyms expand', () => {
  // The later approved narration fix f1f7f08 removed artificial syllable separators.
  assert.equal(spokenText.expand('Arena de minijogos'), 'Arena de minijogos');
  assert.equal(spokenText.expand('Arena de RX e US'), 'Arena de radiografia e ultrassonografia');
});
