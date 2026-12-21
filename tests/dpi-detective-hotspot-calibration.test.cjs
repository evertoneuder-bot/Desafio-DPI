const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const missions = JSON.parse(fs.readFileSync('dados/rodadas-aprovadas/desafio-dpi-70.json', 'utf8')).bank['Detetive da Imagem'];
const source = fs.readFileSync('assets/dpi-approved-rounds.js', 'utf8');
const render = source.slice(source.indexOf('function renderHotspot('), source.indexOf('function pointInHotspot('));
const rules = source.slice(source.indexOf('function pointInHotspot('), source.indexOf('function markHotspot('));
const contains = new Function(rules + ';return pointInHotspot;')();

test('all ten missions accept the center and both ends of the target and reject unrelated marks', () => {
  assert.equal(missions.length, 10);
  for (const m of missions) {
    const [x, y, w, h] = m.target;
    assert.match(m.question, /marque um X/i);
    assert.equal(contains({x:x+w/2,y:y+h/2},m.target), true, m.id);
    assert.equal(contains({x:x+w*.02,y:y+h*.98},m.target), true, m.id);
    assert.equal(contains({x:x+w*.98,y:y+h*.02},m.target), true, m.id);
    assert.equal(contains({x:0,y:0},m.target), false, m.id);
  }
  const plate = missions.find(m => m.id === 'DET-RX-35');
  assert.ok(plate.target[1] <= .35 && plate.target[1]+plate.target[3] >= .535);
});

test('one click places a single X, with the hint kept out of the question screen', () => {
  assert.equal((render.match(/id="dpi-approved-hotspot-draft"/g) || []).length, 1);
  assert.match(render, /addEventListener\('click', markHotspot\)/);
  assert.doesNotMatch(render, /pointermove|q\.(?:hint|dica)|EXPLORAR OUTROS DESAFIOS/);
  const fracture = missions.find(m => m.id === 'DET-RX-06');
  assert.equal(fracture.question, 'Marque um X na região da fratura.');
  assert.equal(fracture.hint, 'A fratura está na tíbia.');
});

test('a miss allows retry, and a hit shows and narrates the explanation', () => {
  const mark = source.slice(source.indexOf('function markHotspot('), source.indexOf('function nextHotspot('));
  assert.match(mark, /lastHotspot = hit \? \{ hit \} : null/);
  // fb551ea permits moving on during narration, so only a miss disables Next.
  assert.match(mark, /next\.disabled = !hit/);
  assert.doesNotMatch(mark, /next\.disabled = voiceOn/);
  assert.match(mark, /Entenda o achado/);
  assert.match(mark, /speak\?\.\(explanation\)/);
  assert.doesNotMatch(mark, /dpiReadQuestion/);
});

test('the two projections of the same limb accept the carpal region independently', () => {
  const mission = missions.find(m => m.id === 'DET-RX-42');
  assert.match(mission.question, /dorsopalmar e mediolateral do mesmo membro torácico/);
  const views = [mission.target, ...mission.alternate_targets];
  assert.equal(views.length, 2);
  for (const point of [{x:.785,y:.439},{x:.217,y:.728}]) {
    assert.equal(views.filter(view => contains(point, view)).length, 1);
  }
  assert.equal(views.some(view => contains({x:.51,y:.56},view)), false);
  assert.match(source, /!q\.requiresAllTargets \|\| hotspotMarks\.size === targets\.length/);
});

test('thoracic mission marks the expected apex and reserves projection laterality for feedback', () => {
  const m = missions.find(item => item.id === 'DET-TORAX');
  assert.match(m.question, /região esperada do ápice cardíaco/);
  assert.doesNotMatch(m.question, /direita|LLD/i);
  assert.equal(contains({x:.246,y:.674},m.target), true);
  assert.equal(contains({x:.218,y:.567},m.target), false);
  assert.match(m.rationale, /marcador R/);
});

test('the tibial fracture accepts marks along the shaft and rejects nearby unrelated anatomy', () => {
  const containsTibialFracture = new Function(rules + ';return pointOnTibialFracture;')();
  for (const point of [{x:.39,y:.77},{x:.474,y:.702},{x:.56,y:.61},{x:.62,y:.55}]) {
    assert.equal(containsTibialFracture(point), true);
  }
  for (const point of [{x:.49,y:.38},{x:.65,y:.45},{x:.58,y:.74},{x:.28,y:.83}]) {
    assert.equal(containsTibialFracture(point), false);
  }
});
