const test = require('node:test');
const assert = require('node:assert/strict');
const spokenText = require('../dpi-r18.1/voz-e-mascotes/dpi-spoken-text.js');

test('Arena is pronounced in Brazilian syllables while the displayed title stays intact', () => {
  assert.equal(spokenText.expand('Arena de minijogos'), 'a-re-na de minijogos');
});
