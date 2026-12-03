const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const data = JSON.parse(fs.readFileSync('dados/rodadas-aprovadas/desafio-dpi-70.json', 'utf8'));
const roundsSource = fs.readFileSync('assets/dpi-approved-rounds.js', 'utf8');

test('Detetive plate target covers the full visible osteosynthesis plate', () => {
  const item = data.bank['Detetive da Imagem'].find(question => question.id === 'DET-RX-35');
  assert.ok(item, 'the approved plate-location mission exists');
  const [x, y, width, height] = item.target;
  const center = [x + width / 2, y + height / 2];
  assert.ok(Math.abs(center[0] - 0.455) <= 0.03, `plate center x=${center[0]}`);
  assert.equal(item.question, 'Contorne a placa metálica.');
  assert.ok(y <= 0.35 && y + height >= 0.535, 'target spans both ends of the plate');
});

test('Detetive uses one responsive SVG path for freehand mouse and touch tracing', () => {
  const start = roundsSource.indexOf('function renderHotspot()');
  const end = roundsSource.indexOf('function stagePoint(');
  assert.ok(start >= 0 && end > start, 'the hotspot renderer and pointer helpers exist');
  const renderer = roundsSource.slice(start, end);
  assert.equal((renderer.match(/id="dpi-approved-hotspot-draft"/g) || []).length, 1, 'one draft path is rendered');
  assert.equal((renderer.match(/<circle\b|<ellipse\b|<span[^>]+hotspot-draft/g) || []).length, 0, 'no duplicate circle or ellipse overlay is rendered');
  for (const event of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    assert.ok(renderer.includes(`addEventListener('${event}'`), `pointer ${event} is handled`);
  }
  assert.match(renderer, /touch-action:none/);
  assert.doesNotMatch(renderer, /dpiExploreChallenges|EXPLORAR OUTROS DESAFIOS/);
  assert.match(renderer, /preserveAspectRatio="none"/);
  assert.match(roundsSource, /function scoreFreehandRegion\(points, target\)/);
  assert.match(roundsSource, /function pointInPolygon\(point, points\)/);
  assert.match(roundsSource, /points.length < 4/);
});


test('Tibial fracture hotspot is calibrated and a miss permits retry without revealing the answer', () => {
  const item = data.bank['Detetive da Imagem'].find(question => question.id === 'DET-RX-06');
  assert.ok(item, 'the pelvic-limb tibial fracture mission exists');
  const [x, y, width, height] = item.target;
  const center = [x + width / 2, y + height / 2];
  assert.equal(item.question, 'Contorne o foco da fratura.');
  assert.equal(item.hint, 'A fratura está na tíbia.');
  assert.doesNotMatch(roundsSource.slice(roundsSource.indexOf('function renderHotspot()'), roundsSource.indexOf('function stagePoint(')), /q\.(?:hint|dica)/);
  assert.doesNotMatch(item.question, /antebraço|rádio|ulna/i);
  assert.equal(item.images?.[0]?.path, data.bank['Detetive da Imagem'].find(question => question.id === 'DET-471').images[0].path);
  assert.ok(Math.abs(center[0] - 0.5273) <= 0.03, `fracture focus center x=${center[0]}`);
  assert.ok(Math.abs(center[1] - 0.761) <= 0.04, `fracture focus center y=${center[1]}`);
  assert.match(roundsSource, /if \(lastHotspot\?\.hit \|\|/);
  assert.match(roundsSource, /lastHotspot = hit \? \{/);
  assert.match(roundsSource, /Contorno não reconhecido/);
  assert.match(roundsSource, /A resposta correta não será exibida/);
  assert.match(roundsSource, /: `<b>Contorno não reconhecido/);
  assert.match(roundsSource, /if \(next\) next\.disabled = voiceOn \|\| !hit;/);
  assert.match(roundsSource, /control\.disabled = !lastHotspot\?\.hit;/);
});

test('a tight or generous contour around every annotated focus is accepted and broad guesses are rejected', () => {
  const start = roundsSource.indexOf('  function polygonArea(');
  const end = roundsSource.indexOf('  function evaluateHotspot(', start);
  const score = new Function(roundsSource.slice(start, end) + '; return scoreFreehandRegion;')();
  for (const item of data.bank['Detetive da Imagem']) {
    const [x, y, w, h] = item.target;
    const oval = (factor, offset=0) => Array.from({length:32}, (_, i) => {
      const a = i * Math.PI / 16;
      return { x:x+w/2+offset+factor*w*Math.cos(a)/2, y:y+h/2+factor*h*Math.sin(a)/2 };
    });
    for (const factor of [0.45, 1, 1.8]) assert.equal(score(oval(factor), {x,y,w,h}), true, item.id);
    assert.equal(score(oval(5), {x,y,w,h}), false, item.id);
    assert.equal(score(oval(0.9, w*1.25), {x,y,w,h}), false, item.id);
  }
});

test('an accepted contour shows the explanation and sends that text to the narrator', () => {
  const evaluation = roundsSource.slice(roundsSource.indexOf('function evaluateHotspot('), roundsSource.indexOf('function nextHotspot('));
  assert.match(evaluation, /Entenda o achado/);
  assert.match(evaluation, /speak\?\.\(explanation\)/);
  assert.doesNotMatch(evaluation, /dpiReadQuestion/);
});
