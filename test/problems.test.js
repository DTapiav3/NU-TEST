import test from 'node:test';
import assert from 'node:assert/strict';
import { makeProblem, checkAnswer, publicView, SKILLS } from '../shared/problems.js';

const each = (skill, fn) => { for (let lv = 1; lv <= 5; lv++) for (let i = 0; i < 400; i++) fn(makeProblem(skill, lv), lv); };
const js = (s) => s.replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/');

test('todas las respuestas propias son aceptadas y no viajan al cliente', () => {
  for (const skill of Object.keys(SKILLS)) each(skill, (p) => {
    assert.ok(checkAnswer(p, p.answer), JSON.stringify(p));
    const v = publicView(p);
    for (const secret of ['answer', 'solution', 'hint', 'target']) assert.ok(!(secret in v));
    assert.doesNotMatch(JSON.stringify(p), /undefined|NaN|--|− −|\+ −/);
  });
});
test('la solución de cada ecuación satisface el enunciado, y es la única', () => {
  each('ecuaciones', (p) => {
    const [l, r] = js(p.lines[0]).replace(/(\d)(?=[x(])/g, '$1*').split('=');
    const diff = (x) => eval(`(${l.replaceAll('x', `(${x})`)})-(${r.replaceAll('x', `(${x})`)})`);
    assert.ok(Math.abs(diff(p.answer)) < 1e-9, p.lines[0]);
    assert.ok(Math.abs(diff(p.answer + 1)) > 1e-9);
  });
});
test('cálculo mental coincide con evaluar la expresión', () => {
  each('calculo', (p) => assert.equal(eval(js(p.lines[0])), p.answer));
});
test('sistemas: la solución es la única que cumple todas las líneas', () => {
  each('sistemas', (p) => {
    const ev = (s, v) => eval(js(s).replace(/\{(\w)\}/g, (_, k) => `(${v[k]})`));
    const rules = p.lines.slice(0, -1).map((l) => l.split('=')), ask = p.lines.at(-1).split('=')[0];
    const usesT = rules.some(([l]) => l.includes('{t}'));
    const answers = new Set();
    for (let c = 0; c < 25; c++) for (let s = 0; s < 25; s++) for (let t = 0; t < (usesT ? 25 : 1); t++) {
      const v = { c, s, t };
      if (rules.every(([l, r]) => ev(l, v) === Number(js(r)))) answers.add(ev(ask, v));
      if (usesT && c + s !== Number(rules[0][1])) break;
    }
    assert.deepEqual([...answers], [p.answer], p.lines.join(' | '));
  });
}, { timeout: 120000 });
test('barra: rechaza discos repetidos, inválidos o suma incorrecta', () => {
  each('barra', (p) => {
    assert.ok(!checkAnswer(p, []));
    assert.ok(!checkAnswer(p, [0, 0]));
    assert.ok(!checkAnswer(p, [99]));
    assert.ok(!checkAnswer(p, p.plates.map((_, i) => i)));
    assert.equal(eval(js(p.left.replace(' kg', ''))), p.target);
  });
});
test('proporciones y secuencias dan enteros positivos', () => {
  for (const s of ['proporciones', 'secuencias']) each(s, (p) => assert.ok(Number.isInteger(p.answer) && p.answer > 0));
});
