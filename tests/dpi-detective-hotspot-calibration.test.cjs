const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const data = JSON.parse(fs.readFileSync('dados/rodadas-aprovadas/desafio-dpi-70.json', 'utf8'));

test('Detetive plate hotspot remains centered over the visible osteosynthesis plate', () => {
  const item = data.bank['Detetive da Imagem'].find(question => question.id === 'DET-RX-35');
  assert.ok(item, 'the approved plate-location mission exists');
  const [x, y, width, height] = item.target;
  const center = [x + width / 2, y + height / 2];
  assert.ok(Math.abs(center[0] - 0.455) <= 0.03, `plate center x=${center[0]}`);
  assert.ok(Math.abs(center[1] - 0.34) <= 0.035, `plate center y=${center[1]}`);
});
