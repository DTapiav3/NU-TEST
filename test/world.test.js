import test from 'node:test';
import assert from 'node:assert/strict';
import { World, IDLE_PASS_MS, SERIES, SERIES_MS } from '../shared/world.js';

function setup() {
  const db = new Map();
  let clock = 1e6;
  const store = {
    load: (t) => structuredClone(db.get(t) ?? null), save: (t, d) => db.set(t, structuredClone(d)),
    byId: (id) => [...db.values()].find((d) => d.id === id) ?? null,
  };
  const world = new World({ store, now: () => clock });
  const run = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; world.tick(); } };
  const join = (name, extra) => {
    const log = [];
    const id = world.connect((m) => log.push(structuredClone(m)), { name, ...extra });
    return { id, log, p: world.players.get(id), last: (t) => log.findLast((m) => m.t === t), do: (m) => world.handle(id, m) };
  };
  const solve = (a) => a.do({ t: 'answer', value: a.p.problem.answer });
  const fail = (a) => { a.do({ t: 'answer', value: -9999 }); if (a.p.tries) a.do({ t: 'answer', value: -9999 }); };
  return { world, run, join, solve, fail };
}

test('una persona sola resuelve tres ecuaciones para subir y luego hace la serie', () => {
  const { world, run, join, solve } = setup();
  const a = join('Ana'); a.do({ t: 'go', room: 'cardio' }); a.do({ t: 'queue', machine: 'trotadora' });
  run(6000);
  assert.equal(a.last('problem').problem.skill, 'ecuaciones');
  for (let i = 0; i < 3; i++) { assert.equal(a.p.act.kind, 'fila'); solve(a); run(600); }
  assert.equal(a.p.act.kind, 'maquina');
  assert.equal(world.machines.trotadora.rider, a.id);
  assert.equal(a.last('problem').problem.skill, 'calculo');
  for (let i = 0; i < SERIES; i++) solve(a);
  assert.equal(a.p.act, null);
  assert.equal(world.machines.trotadora.rider, null);
  assert.deepEqual(a.p.counts, { ecuaciones: 3, calculo: 5 });
  assert.ok(a.p.owned.includes('cintillo') && a.p.owned.includes('jockey'));
  assert.equal(a.last('end').good, SERIES);
});
test('una respuesta equivocada no hace avanzar la fila, y antes de la solución hay una pista', () => {
  const { run, join, fail } = setup();
  const a = join('Ana'); a.do({ t: 'go', room: 'fuerza' }); a.do({ t: 'queue', machine: 'press' }); run(6000);
  a.do({ t: 'answer', value: -9999 });
  assert.equal(a.last('result').final, false); assert.ok(a.last('result').hint);
  a.do({ t: 'answer', value: -9999 }); run(600);
  assert.ok(a.last('result').solution);
  assert.equal(a.p.act.spot, 2); assert.equal(a.p.counts.ecuaciones, undefined);
});
test('la máquina ocupada detiene a la siguiente persona hasta que se libera', () => {
  const { world, run, join, solve } = setup();
  const a = join('Ana'), b = join('Beto');
  for (const x of [a, b]) x.do({ t: 'go', room: 'cardio' });
  a.do({ t: 'queue', machine: 'bicicleta' }); run(6000);
  for (let i = 0; i < 3; i++) { solve(a); run(600); }
  b.do({ t: 'queue', machine: 'bicicleta' }); run(6000);
  for (let i = 0; i < 3; i++) { solve(b); run(600); }
  assert.equal(b.p.act.kind, 'fila'); assert.equal(b.p.act.ready, true);
  a.do({ t: 'quit' }); run(200);
  assert.equal(world.machines.bicicleta.rider, b.id);
});
test('se puede adelantar a quien lleva rato sin responder, pero no antes', () => {
  const { run, join, solve } = setup();
  const a = join('Ana'), b = join('Beto');
  for (const x of [a, b]) x.do({ t: 'go', room: 'cardio' });
  a.do({ t: 'queue', machine: 'trotadora' }); b.do({ t: 'queue', machine: 'trotadora' }); run(6000);
  assert.equal(b.p.act.spot, 3);
  solve(b); run(600);
  assert.equal(b.p.act.spot, 3);
  run(IDLE_PASS_MS);
  assert.equal(b.p.act.spot, 2); assert.equal(a.p.act.spot, 3);
});
test('la fila llena rechaza y desconectarse libera el puesto', () => {
  const { world, run, join } = setup();
  const [a, b, c] = ['Ana', 'Beto', 'Caro'].map((n) => join(n));
  for (const x of [a, b, c]) { x.do({ t: 'go', room: 'cardio' }); x.do({ t: 'queue', machine: 'trotadora' }); }
  assert.equal(c.p.act, null); assert.match(c.last('notice').text, /llena/);
  world.disconnect(a.id); run(100);
  c.do({ t: 'queue', machine: 'trotadora' }); assert.equal(c.p.act.spot, 2);
});
test('el tiempo de la máquina se acaba', () => {
  const { run, join, solve } = setup();
  const a = join('Ana'); a.do({ t: 'go', room: 'cardio' }); a.do({ t: 'queue', machine: 'trotadora' }); run(6000);
  for (let i = 0; i < 3; i++) { solve(a); run(600); }
  run(SERIES_MS); assert.equal(a.p.act, null);
});
test('el nivel sube con cuatro aciertos seguidos y baja con dos fallos', () => {
  const { run, join, solve, fail } = setup();
  const a = join('Ana'); a.do({ t: 'go', room: 'cardio' }); a.do({ t: 'queue', machine: 'trotadora' }); run(6000);
  a.p.streaks.ecuaciones = 3; solve(a); assert.equal(a.p.levels.ecuaciones, 2);
  fail(a); fail(a); assert.equal(a.p.levels.ecuaciones, 1);
});
test('no se puede usar ni colocar lo que no se ha ganado; el perfil persiste', () => {
  const { world, join } = setup();
  const a = join('Ana'); const { token } = a.last('welcome');
  a.do({ t: 'look', look: { ...a.p.look, head: 'corona', skin: 3 } });
  assert.equal(a.p.look.head, null); assert.equal(a.p.look.skin, 3);
  a.do({ t: 'go', room: 'camarin' });
  a.do({ t: 'place', item: 'trofeo', x: 3, y: 3 }); assert.equal(a.p.furni.length, 0);
  a.p.owned.push('trofeo', 'corona');
  a.do({ t: 'place', item: 'trofeo', x: 3, y: 3 }); a.do({ t: 'place', item: 'trofeo', x: 5, y: 5 });
  assert.deepEqual(a.p.furni, [{ item: 'trofeo', x: 5, y: 5 }]);
  const visitor = join('Beto'); visitor.do({ t: 'go', room: `camarin:${a.id}` });
  visitor.do({ t: 'pickup', item: 'trofeo' });
  assert.equal(a.p.furni.length, 1);
  world.disconnect(a.id);
  const back = join('', { token });
  assert.equal(back.id, a.id); assert.equal(back.p.furni.length, 1); assert.equal(back.p.look.skin, 3);
});
test('mensajes malformados no rompen el mundo', () => {
  const { run, join } = setup();
  const a = join('Ana');
  for (const m of [null, 3, {}, { t: 'move', x: 'a' }, { t: 'move', x: -1, y: 999 }, { t: 'go', room: '__proto__' }, { t: 'go', room: 'constructor' },
    { t: 'queue', machine: 'toString' }, { t: 'answer', value: {} }, { t: 'say', i: 'length' }, { t: 'place', item: '__proto__', x: 1, y: 1 }, { t: 'look', look: 7 }]) a.do(m);
  run(500); assert.equal(a.p.room, 'recepcion');
});
test('nadie aparece encima de otra persona', () => {
  const { join } = setup();
  const seats = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => join(n).p).map((p) => `${p.x},${p.y}`);
  assert.equal(new Set(seats).size, 4);
});
