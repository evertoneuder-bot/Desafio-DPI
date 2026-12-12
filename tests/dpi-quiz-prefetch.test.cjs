const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname, '../dpi-r18.1/voz-e-mascotes');
const router = fs.readFileSync(path.join(dir, 'dpi-launch-router.js'), 'utf8');
const duo = require(path.join(dir, 'dpi-duo-speech.js'));

function fixture() {
  const question = {pergunta:'Qual projeção?', alternativa_a:'VD', alternativa_b:'LLD'};
  const state = {i:0, qs:[{}, question]};
  const prepared = [];
  const root = {dpiPrepareNextQuestion: text => prepared.push(duo.peek(text)[0])};
  const context = vm.createContext({root, state});
  const start = router.indexOf('let queuedQuizSpeech');
  const end = router.indexOf('const presentationFeature', start);
  assert.ok(start >= 0 && end > start);
  vm.runInContext(router.slice(start, end), context);
  root.dpiPrepareNextQuestion(question.pergunta);
  return {context, state, prepared};
}

test('a voz preparada acompanha o rodízio após a explicação', () => {
  const leads = new Set();
  for (let i = 0; i < 6; i++) {
    const {context, prepared} = fixture();
    assert.equal(prepared.length, 0);
    duo.next('Explicação da resposta.');
    context.prepareAfterFeedback();
    context.prepareAfterFeedback();
    const actual = duo.next('Qual projeção? Alternativa A: VD Alternativa B: LLD')[0];
    assert.deepEqual(prepared, [actual]);
    leads.add(actual.persona);
    duo.next('Dica adicional.');
  }
  assert.equal(leads.size, 2);
});

test('descarta preparo de outra rodada, questão ou posição', () => {
  for (const change of [s => s.i++, s => s.qs = s.qs.slice(), s => s.qs[1] = {}]) {
    const {context, state, prepared} = fixture();
    change(state);
    context.prepareAfterFeedback();
    assert.equal(prepared.length, 0);
  }
});
