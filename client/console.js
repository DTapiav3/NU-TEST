// Consola de la máquina: muestra el ejercicio, recibe la respuesta y explica el resultado.
import { MACHINES } from '../shared/rooms.js';
import { MAX_LEVEL } from '../shared/problems.js';
import { el, rich } from './ui.js';

const PLATE_COLORS = ['#ffd23f', '#f7a6cb', '#9cb8ff', '#8fdcc4', '#ffb585', '#c8b8ff', '#e6eaf6'];

export class Console {
  constructor(root, send) {
    this.root = root; this.send = send; this.now = null; this.next = null;
    addEventListener('keydown', (e) => this.key(e));
    setInterval(() => this.clock(), 500);
  }
  get open() { return !this.root.hidden; }

  // Un problema nuevo espera a que se termine de leer el resultado anterior.
  problem(m) {
    m.endsAt = m.msLeft == null ? null : Date.now() + m.msLeft;
    if (this.showing) this.next = m; else this.start(m);
  }
  start(m) {
    if (m.kind !== this.now?.kind || m.machine !== this.now?.machine) this.marks = [];
    this.now = m; this.next = null; this.showing = false; this.value = ''; this.picked = []; this.busy = false; this.message = null;
    this.root.hidden = false; this.render();
  }
  spot(m) { const q = this.next ?? this.now; if (q?.kind === 'fila') { q.spot = m.spot; q.ready = m.ready; if (this.now.kind === 'fila') { this.now.spot = m.spot; this.now.ready = m.ready; } this.render(); } }

  result(m) {
    this.busy = false;
    if (!m.final) { this.value = ''; this.message = ['Todavía no. Pista: ', ...rich(m.hint)]; return this.render(); }
    this.showing = true; this.marks.push(m.ok);
    const extra = m.levelMove > 0 ? ' Subes de nivel.' : m.levelMove < 0 ? ' Bajamos un poco la carga.' : '';
    this.message = [m.ok ? '¡Correcto! ' : 'Se resolvía así: ', ...rich(m.solution), extra && ` ${extra.trim()}`].filter(Boolean);
    this.render();
    clearTimeout(this.timer);
    if (m.ok) this.timer = setTimeout(() => this.proceed(), 1500);
  }
  proceed() {
    clearTimeout(this.timer);
    if (!this.showing) return;
    this.showing = false;
    if (this.next) this.start(this.next); else if (this.ended) this.finish(this.ended);
  }
  end(m) { if (this.showing && m.kind === 'maquina') this.ended = m; else this.finish(m); }
  finish(m) {
    clearTimeout(this.timer);
    this.ended = this.next = this.now = null; this.showing = false;
    if (m.kind !== 'maquina' || !m.done) { this.root.hidden = true; return; }
    this.root.replaceChildren(
      el('header', {}, el('h2', {}, 'Serie terminada')),
      el('div', { class: 'lcd' }, el('p', { class: 'line' }, `${m.good} de ${m.done}`), el('p', {}, m.good === m.done ? 'Serie perfecta.' : 'Cada intento también entrena.')),
      el('footer', { class: 'options' },
        el('button', { class: 'main', onclick: () => { this.root.hidden = true; this.send({ t: 'queue', machine: m.machine }); } }, 'Volver a la fila'),
        el('button', { onclick: () => { this.root.hidden = true; } }, 'Seguir recorriendo')));
    this.root.querySelector('button').focus({ preventScroll: true });
  }

  submit(value) { if (this.busy || this.showing || !this.now) return; this.busy = true; this.send({ t: 'answer', value }); }
  submitNumber() { if (/^−?\d+$/.test(this.value)) this.submit(Number(this.value.replace('−', '-'))); }
  type(k) {
    if (this.showing || this.now?.problem.kind !== 'number') return;
    if (k === '⌫') this.value = this.value.slice(0, -1);
    else if (k === '−') this.value = this.value.startsWith('−') ? this.value.slice(1) : `−${this.value}`;
    else if (this.value.length < 6) this.value += k;
    this.root.querySelector('.reply').textContent = this.value;
    this.root.querySelector('#send').disabled = !/\d/.test(this.value);
  }
  key(e) {
    if (!this.open || !this.now || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return;
    if (e.key === 'Enter') {
      if (e.target.matches?.('button') && !e.target.matches('.keys button')) return;
      e.preventDefault(); if (this.showing) this.proceed(); else if (this.now.problem.kind === 'number') this.submitNumber();
    } else if (/^\d$/.test(e.key)) this.type(e.key);
    else if (e.key === '-') this.type('−');
    else if (e.key === 'Backspace') { e.preventDefault(); this.type('⌫'); }
  }

  clock() {
    const t = this.root.querySelector('#clock');
    if (!t || !this.now?.endsAt) return;
    const s = Math.max(0, Math.round((this.now.endsAt - Date.now()) / 1000));
    t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  render() {
    const { now: m, message, showing } = this;
    if (!m) return;
    const p = m.problem, machine = MACHINES[m.machine], line = m.kind === 'fila';
    const text = p.kind === 'choice' || p.skill === 'proporciones';
    const left = m.spot + 1;
    const status = line
      ? m.ready ? 'Paso ganado. Avanzas apenas se libere el puesto; mientras tanto, sigue sumando.'
        : left === 1 ? 'Estás primero. Una ecuación más y subes.' : `Te faltan ${left} ecuaciones para subir.`
      : machine.blurb;
    const track = line ? Array.from({ length: 4 }, (_, i) => el('i', { class: i < 4 - left ? 'on' : null }))
      : Array.from({ length: m.total }, (_, i) => el('i', { class: this.marks[i] == null ? null : this.marks[i] ? 'on' : 'miss' }));

    const lcd = el('div', { class: `lcd${text ? ' text' : ''}` });
    if (p.kind === 'plates') {
      const sum = this.picked.reduce((a, i) => a + p.plates[i], 0);
      lcd.append(el('p', {}, p.lines[0]), el('div', { class: 'barbell' }, el('span', {}, p.left), el('b'), el('span', {}, `${sum} kg`)));
    } else lcd.append(...p.lines.map((l) => el('p', { class: 'line' }, rich(l))));
    if (p.kind === 'number') lcd.append(el('output', { class: 'reply', 'aria-label': 'Tu respuesta' }, this.value));

    let controls;
    if (showing) controls = el('div', { class: 'options' }, el('button', { class: 'main', id: 'send', onclick: () => this.proceed() }, 'Continuar'));
    else if (p.kind === 'choice') controls = el('div', { class: 'options' }, p.options.map((o, i) => el('button', { onclick: () => this.submit(i) }, o)));
    else if (p.kind === 'plates') controls = el('div', {},
      el('div', { class: 'plates' }, p.plates.map((v, i) => el('button', {
        style: `--c:${PLATE_COLORS[i]}`, 'aria-pressed': String(this.picked.includes(i)), 'aria-label': `Disco de ${v} kg`,
        onclick: () => { this.picked = this.picked.includes(i) ? this.picked.filter((x) => x !== i) : [...this.picked, i]; this.render(); this.root.querySelectorAll('.plates button')[i].focus(); },
      }, `${v}`))),
      el('div', { class: 'options' }, el('button', { class: 'main', id: 'send', disabled: !this.picked.length, onclick: () => this.submit(this.picked) }, 'Levantar')));
    else controls = el('div', { class: 'keys' },
      ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'].map((k) => el('button', { 'aria-label': k === '⌫' ? 'Borrar' : k === '−' ? 'Signo menos' : null, onclick: () => this.type(k) }, k)),
      el('button', { class: 'main wide', id: 'send', disabled: !/\d/.test(this.value), onclick: () => this.submitNumber() }, 'Responder'));

    this.root.replaceChildren(
      el('header', {}, el('h2', {}, line ? `Fila: ${machine.name}` : machine.name), el('span', {}, line ? `Nivel ${p.level} de ${MAX_LEVEL}` : ['Nivel ', `${p.level}, `, el('span', { id: 'clock' })])),
      el('div', { class: 'track', 'aria-hidden': 'true' }, track), lcd,
      el('p', { class: 'msg', 'aria-live': 'polite' }, message ?? status), controls,
      el('footer', {}, el('button', { onclick: () => { this.showing = false; this.send({ t: 'quit' }); } }, line ? 'Salir de la fila' : 'Bajarse')));
    this.clock();
  }
}
