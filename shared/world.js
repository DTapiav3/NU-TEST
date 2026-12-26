// Mundo autoritativo del gimnasio. No conoce la red ni el disco: recibe `store` y funciones `send`,
// así que corre igual en el servidor y dentro del navegador (demo).
import { makeProblem, checkAnswer, publicView, SKILLS, MAX_LEVEL } from './problems.js';
import { ITEMS, ITEM, cleanLook, countFor, PHRASES } from './catalog.js';
import { ROOMS, MACHINES, roomDef, blockedTiles, findPath } from './rooms.js';

export const STEP_MS = 260;
export const SERIES = 5;             // ejercicios por serie en una máquina
export const SERIES_MS = 180_000;    // tiempo máximo arriba de la máquina
export const ENTRY_SPOT = 2;         // se entra a la fila a 3 ecuaciones de la máquina
export const IDLE_PASS_MS = 30_000;  // pasado este tiempo sin responder, te pueden adelantar
export const IDLE_KICK_MS = 180_000; // y pasado este, sales de la fila

const newId = () => crypto.randomUUID();
const flat = (id) => !!ITEM[id]?.flat;

export const cleanName = (raw) => String(raw ?? '').normalize('NFC')
  .replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export class World {
  constructor({ store, now = Date.now, random = Math.random }) {
    this.store = store; this.now = now; this.random = random;
    this.players = new Map();
    this.machines = Object.fromEntries(Object.keys(MACHINES).map((id) => [id, { rider: null, queue: [null, null, null, null] }]));
  }

  // ---------- Conexión ----------
  /** Entra una persona. Con `token` conocido recupera su perfil; si no, crea uno. */
  connect(send, { token, name, look, bot = false } = {}) {
    let saved = typeof token === 'string' ? this.store.load(token) : null;
    if (!saved) {
      const clean = cleanName(name);
      if (clean.length < 2) { send({ t: 'needName' }); return null; }
      token = newId();
      saved = { id: newId(), name: clean, look: cleanLook(look), owned: [], counts: {}, levels: {}, streaks: {}, furni: [] };
    }
    for (const other of this.players.values()) {
      if (other.id === saved.id) { other.send({ t: 'replaced' }); this.disconnect(other.id); }
    }
    const p = {
      ...saved, token, send, bot, room: null, x: 0, y: 0, dir: 0, path: [], stepAt: 0,
      onArrive: null, act: null, problem: null, tries: 0,
    };
    this.players.set(p.id, p);
    this.save(p);
    send({ t: 'welcome', token, id: p.id });
    this.sendProfile(p);
    this.enter(p, 'recepcion');
    return p.id;
  }

  disconnect(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.quit(p);
    this.save(p);
    this.players.delete(id);
    this.cast(p.room, { t: 'left', id });
  }

  save(p) {
    if (p.bot) return;
    const { id, name, look, owned, counts, levels, streaks, furni } = p;
    this.store.save(p.token, { id, name, look, owned, counts, levels, streaks, furni });
  }

  // ---------- Mensajes ----------
  handle(id, msg) {
    const p = this.players.get(id);
    if (!p || !msg || typeof msg !== 'object') return;
    switch (msg.t) {
      case 'move': return this.move(p, msg.x, msg.y);
      case 'go': return this.go(p, msg.room);
      case 'queue': return this.joinQueue(p, msg.machine);
      case 'quit': return this.quit(p);
      case 'answer': return this.answer(p, msg.value);
      case 'look':
        p.look = cleanLook(msg.look, p.owned); this.save(p); this.sendProfile(p);
        return this.cast(p.room, { t: 'look', id: p.id, look: p.look });
      case 'say':
        if (PHRASES[msg.i]) this.cast(p.room, { t: 'say', id: p.id, i: msg.i });
        return;
      case 'place': return this.place(p, msg.item, msg.x, msg.y);
      case 'pickup': return this.pickup(p, msg.item);
    }
  }

  cast(room, msg) { for (const p of this.players.values()) if (p.room === room) p.send(msg); }
  view(p) { return { id: p.id, name: p.name, look: p.look, bot: p.bot, x: p.x, y: p.y, dir: p.dir, on: p.act?.kind === 'maquina' ? p.act.machine : null }; }
  sendProfile(p, fresh = []) {
    p.send({ t: 'profile', name: p.name, look: p.look, owned: p.owned, counts: p.counts, levels: p.levels, furni: p.furni, fresh });
  }

  // ---------- Salas y movimiento ----------
  furniOf(room) {
    if (!room.startsWith('camarin:')) return [];
    const owner = room.slice(8);
    return (this.players.get(owner) ?? this.store.byId(owner))?.furni ?? [];
  }
  blocked(room) { return blockedTiles(roomDef(room), this.furniOf(room), flat); }

  enter(p, room, at) {
    const owner = room.startsWith('camarin:') ? (this.players.get(room.slice(8)) ?? this.store.byId(room.slice(8))) : null;
    if (p.room) { const old = p.room; p.room = null; this.cast(old, { t: 'left', id: p.id }); }
    [p.x, p.y] = this.freeTile(room, at ?? roomDef(room).spawn);
    p.path = []; p.onArrive = null; p.dir = 0;
    this.cast(room, { t: 'joined', p: this.view(p) });
    p.room = room;
    p.send({
      t: 'room', id: room, owner: owner && { id: owner.id, name: owner.name }, furni: this.furniOf(room),
      players: [...this.players.values()].filter((q) => q.room === room).map((q) => this.view(q)),
      machines: Object.fromEntries(roomDef(room).machines.map((m) => [m.id, this.machineView(m.id)])),
    });
  }

  /** La baldosa libre más cercana a `from`, para que nadie aparezca encima de otra persona. */
  freeTile(room, from) {
    const def = roomDef(room), blocked = this.blocked(room);
    for (const q of this.players.values()) if (q.room === room) blocked.add(`${q.x},${q.y}`);
    if (!blocked.has(`${from[0]},${from[1]}`)) return from;
    let best = from, near = Infinity;
    for (let x = 0; x < def.w; x++) for (let y = 0; y < def.h; y++) {
      const far = Math.abs(x - from[0]) + Math.abs(y - from[1]);
      if (far < near && !blocked.has(`${x},${y}`) && !def.doors.some((d) => d.x === x && d.y === y)) { best = [x, y]; near = far; }
    }
    return best;
  }

  go(p, room) {
    if (p.act || typeof room !== 'string') return;
    if (room === 'camarin') room = `camarin:${p.id}`;
    const ok = Object.hasOwn(ROOMS, room) || (room.startsWith('camarin:') && (this.players.has(room.slice(8)) || this.store.byId(room.slice(8))));
    if (ok && room !== p.room) this.enter(p, room);
  }

  move(p, x, y) {
    if (p.act || !Number.isInteger(x) || !Number.isInteger(y)) return;
    const def = roomDef(p.room);
    if (x < 0 || y < 0 || x >= def.w || y >= def.h) return;
    const door = def.doors.find((d) => d.x === x && d.y === y);
    const taken = !door && [...this.players.values()].some((q) => q !== p && q.room === p.room && q.x === x && q.y === y);
    if (taken) return;
    this.walk(p, [x, y], door && (() => this.enter(p, door.to === 'camarin' ? `camarin:${p.id}` : door.to, door.at)));
  }

  walk(p, to, onArrive = null) {
    const path = findPath(roomDef(p.room), this.blocked(p.room), [p.x, p.y], to);
    if (!path) return false;
    p.path = path; p.onArrive = onArrive;
    if (!path.length && onArrive) { p.onArrive = null; onArrive(); }
    return true;
  }

  put(p, x, y, dir) {
    p.x = x; p.y = y; p.dir = dir;
    this.cast(p.room, { t: 'pos', id: p.id, x, y, dir });
  }

  // ---------- Fila ----------
  machineView(id) { const m = this.machines[id]; return { rider: m.rider, queue: m.queue }; }
  castMachine(id) { this.cast(MACHINES[id].room, { t: 'machine', id, ...this.machineView(id) }); }

  joinQueue(p, id) {
    if (p.act || !Object.hasOwn(MACHINES, id) || MACHINES[id].room !== p.room) return;
    const m = this.machines[id];
    const spot = m.queue.findIndex((q, i) => i >= ENTRY_SPOT && !q);
    if (spot < 0) return p.send({ t: 'notice', text: 'La fila está llena. Prueba otra máquina mientras avanza.' });
    m.queue[spot] = p.id;
    p.act = { kind: 'fila', machine: id, spot, ready: false, last: this.now(), here: false };
    const arrived = () => {
      if (p.act?.kind !== 'fila') return;
      p.act.here = true; p.act.last = this.now();
      this.put(p, p.x, p.y, 3);
      this.ask(p);
    };
    if (!this.walk(p, MACHINES[id].queue[spot], arrived)) {
      m.queue[spot] = null; p.act = null;
      return p.send({ t: 'notice', text: 'No hay camino libre hasta la fila.' });
    }
    this.castMachine(id);
  }

  /** Hace avanzar la fila: quien ya resolvió su ecuación da un paso cuando hay lugar. */
  advance(id) {
    const m = this.machines[id], def = MACHINES[id];
    const step = (p, spot) => {
      m.queue[spot] = p.id;
      p.act.spot = spot; p.act.ready = false;
      this.walk(p, def.queue[spot], () => this.put(p, p.x, p.y, 3));
      p.send({ t: 'spot', spot, ready: false });
    };
    let changed = false;
    for (let i = 0; i < m.queue.length; i++) {
      const p = this.players.get(m.queue[i]);
      if (!p?.act.ready || p.path.length) continue;
      if (i === 0) {
        if (m.rider) continue;
        m.queue[0] = null; this.mount(p, id);
      } else {
        const ahead = this.players.get(m.queue[i - 1]);
        if (ahead) {
          if (ahead.act.ready || this.now() - ahead.act.last < IDLE_PASS_MS) continue;
          step(ahead, i);
          ahead.send({ t: 'notice', text: `${p.name} te adelantó: llevabas un rato sin responder.` });
        } else m.queue[i] = null;
        step(p, i - 1);
      }
      changed = true;
    }
    if (changed) this.castMachine(id);
  }

  mount(p, id) {
    this.machines[id].rider = p.id;
    p.act = { kind: 'maquina', machine: id, done: 0, good: 0, endsAt: this.now() + SERIES_MS };
    p.path = []; p.onArrive = null;
    const def = MACHINES[id];
    this.put(p, def.x, def.y, 0);
    this.cast(p.room, { t: 'on', id: p.id, machine: id });
    this.ask(p);
  }

  /** Deja la fila o la máquina, en cualquier momento. */
  quit(p) {
    if (!p.act) return;
    const { kind, machine, done, good } = p.act;
    const m = this.machines[machine];
    if (kind === 'maquina') {
      m.rider = null;
      this.put(p, MACHINES[machine].x + 1, MACHINES[machine].y + 1, 1);
      this.cast(p.room, { t: 'on', id: p.id, machine: null });
    } else m.queue[p.act.spot] = null;
    p.act = null; p.problem = null; p.path = []; p.onArrive = null;
    p.send({ t: 'end', kind, machine, done, good });
    this.castMachine(machine);
  }

  // ---------- Ejercicios ----------
  ask(p) {
    const skill = p.act.kind === 'fila' ? 'ecuaciones' : MACHINES[p.act.machine].skill;
    p.problem = makeProblem(skill, p.levels[skill] || 1, this.random);
    p.tries = 0;
    const { kind, machine, spot, ready, done, endsAt } = p.act;
    p.send({
      t: 'problem', problem: publicView(p.problem), kind, machine, spot, ready, done, total: SERIES,
      msLeft: endsAt ? endsAt - this.now() : null,
    });
  }

  answer(p, value) {
    const q = p.problem;
    if (!p.act || !q) return;
    p.act.last = this.now(); p.tries++;
    const ok = checkAnswer(q, value);
    // Alternativas: un intento. Lo demás: dos, con una pista entre medio.
    if (!ok && q.kind !== 'choice' && p.tries < 2) return p.send({ t: 'result', ok: false, final: false, hint: q.hint });

    const { skill } = q;
    p.problem = null;
    const streak = p.streaks[skill] || 0, level = p.levels[skill] || 1;
    p.streaks[skill] = ok ? Math.max(1, streak + 1) : Math.min(-1, streak - 1);
    let levelMove = 0;
    if (p.streaks[skill] >= 4 && level < MAX_LEVEL) levelMove = 1;
    if (p.streaks[skill] <= -2 && level > 1) levelMove = -1;
    if (levelMove) { p.levels[skill] = level + levelMove; p.streaks[skill] = 0; }

    let fresh = [];
    if (ok) {
      p.counts[skill] = (p.counts[skill] || 0) + 1;
      fresh = ITEMS.filter((i) => !p.owned.includes(i.id) && countFor(p.counts, i.need) >= i.count).map((i) => i.id);
      p.owned.push(...fresh);
    }
    p.send({ t: 'result', ok, final: true, solution: q.solution, levelMove, skillName: SKILLS[skill] });
    this.sendProfile(p, fresh);
    this.save(p);

    if (p.act.kind === 'fila') {
      const id = p.act.machine;
      if (ok) p.act.ready = true;
      this.advance(id);
      if (p.act?.kind === 'fila') this.ask(p);
    } else {
      p.act.done++; if (ok) p.act.good++;
      if (p.act.done >= SERIES) this.quit(p); else this.ask(p);
    }
  }

  // ---------- Camarín ----------
  place(p, item, x, y) {
    if (p.room !== `camarin:${p.id}` || !p.owned.includes(item) || ITEM[item]?.type !== 'furni') return;
    const def = roomDef(p.room);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= def.w || y >= def.h) return;
    const others = p.furni.filter((f) => f.item !== item);
    const clash = others.some((f) => f.x === x && f.y === y && flat(f.item) === flat(item))
      || def.doors.some((d) => d.x === x && d.y === y)
      || (!flat(item) && [...this.players.values()].some((q) => q.room === p.room && q.x === x && q.y === y));
    if (clash) return p.send({ t: 'notice', text: 'Esa baldosa está ocupada.' });
    this.setFurni(p, [...others, { item, x, y }]);
  }
  pickup(p, item) {
    if (p.room === `camarin:${p.id}`) this.setFurni(p, p.furni.filter((f) => f.item !== item));
  }
  setFurni(p, furni) {
    p.furni = furni; this.save(p);
    for (const q of this.players.values()) if (q.room === p.room && q.path.length) { q.path = []; q.onArrive = null; }
    this.cast(p.room, { t: 'furni', furni });
  }

  // ---------- Reloj ----------
  tick() {
    const now = this.now();
    for (const p of [...this.players.values()]) {
      if (p.path.length && now >= p.stepAt) {
        const [x, y] = p.path.shift();
        const dir = x > p.x ? 0 : y > p.y ? 1 : x < p.x ? 2 : 3;
        p.stepAt = now + STEP_MS;
        this.put(p, x, y, dir);
      } else if (!p.path.length && p.onArrive && now >= p.stepAt) {
        const done = p.onArrive; p.onArrive = null; done();
      }
      if (p.act?.kind === 'maquina' && now > p.act.endsAt) this.quit(p);
      else if (p.act?.kind === 'fila' && now - p.act.last > IDLE_KICK_MS) this.quit(p);
    }
    for (const id of Object.keys(this.machines)) this.advance(id);
  }
}
