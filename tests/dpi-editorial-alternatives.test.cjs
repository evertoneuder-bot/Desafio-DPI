const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'dpi-r18.1');
const html = fs.readFileSync(path.join(root, 'ABRA-ESTA-PREVIA.html'), 'utf8');
const base = JSON.parse(html.match(/const DPI_BANCO_BASE\s*=\s*(\[.*?\]);\s*const DPI_BANCO_EXPANDIDO/s)[1]);
const context = vm.createContext({ window: {}, URL });
for (const name of ['dados/banco-dpi-adicional.js', 'voz-e-mascotes/dpi-bank-extension.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, name), 'utf8'), context);
}
const additions = context.window.DPI_QUESTOES_ADICIONAIS;
const original = [...base, ...additions];
const merged = context.window.DPIBankExtension.merge(base, additions);
assert.equal(base.length, 300);
assert.equal(additions.length, 25);
assert.equal(merged.accepted, 25);
assert.equal(merged.rejected, 0);
assert.equal(merged.duplicates, 0);
assert.equal(merged.bank.length, 325);
const fields = ['id','tema','subtema','dificuldade','tipo','letra_correta','fonte','referencia','url_fonte','pontuacao','ativo'];
const letters = ['a','b','c','d'];
const permittedStems = new Set(['DPI-VET-153','DPI-VET-173','DPI-VET-308']);
function audit(bank) {
  let longest = 0, tiedLongest = 0, shortest = 0, ratio = 0;
  for (const q of bank) {
    const options = letters.map(l => q['alternativa_'+l].trim().length);
    const index = letters.indexOf(q.letra_correta.toLowerCase());
    const correct = options[index], wrong = options.filter((_, i) => i !== index);
    longest += Number(correct > Math.max(...wrong));
    tiedLongest += Number(correct === Math.max(...wrong));
    shortest += Number(correct < Math.min(...wrong));
    ratio += correct / (wrong.reduce((a,b) => a+b,0)/3);
  }
  return {longest, tiedLongest, shortest, ratio:ratio/bank.length};
}
for (let i=0;i<original.length;i++) {
  const old = original[i], q = merged.bank[i];
  for (const field of fields) assert.equal(q[field],old[field],old.id+' '+field);
  if (!permittedStems.has(old.id)) assert.equal(q.pergunta,old.pergunta,old.id);
  else assert.notEqual(q.pergunta,old.pergunta,old.id);
  for (const f of ['explicacao','dica','limitacao_clinica']) {
    const expected = typeof old[f]==='string' && i<base.length ? old[f].replaceAll('repetida seriamente','repetida em série').replaceAll('avaliada seriamente','avaliada em exames seriados') : old[f];
    assert.equal(q[f],expected,old.id+' '+f);
  }
  const opts = letters.map(l => q['alternativa_'+l]);
  assert.equal(new Set(opts).size,4,old.id);
  assert.ok(opts.every(x=>typeof x==='string'&&x.trim().length>0),old.id);
  assert.equal(q.resposta_correta_extenso,q['alternativa_'+q.letra_correta.toLowerCase()],old.id);
  for (const alias of old.respostas_aceitas_voz) assert.ok(q.respostas_aceitas_voz.includes(alias),old.id);
  assert.ok(q.respostas_aceitas_voz.includes(q.resposta_correta_extenso),old.id);
  assert.ok(letters.some(l=>q['alternativa_'+l]!==old['alternativa_'+l]),old.id);
}
assert.equal(new Set(merged.bank.map(q=>q.id)).size,325);
const prev = audit(original), now = audit(merged.bank);
assert.ok(prev.longest>=310);
assert.ok(now.longest/325>=0.15 && now.longest/325<=0.35);
assert.ok(now.shortest/325>=0.15 && now.shortest/325<=0.35);
assert.ok(now.ratio>=0.90 && now.ratio<=1.10);
console.log(JSON.stringify({total:merged.bank.length,before:prev,after:now},null,2));
