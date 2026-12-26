import { ROOMS, MACHINES } from '../shared/rooms.js';
import { SKINS, HAIRS, HAIR_COLORS, COLORS, SLOTS, ITEMS, ITEM, DEFAULT_LOOK, PHRASES, countFor } from '../shared/catalog.js';
import { SKILLS } from '../shared/problems.js';
import { avatarSprite, AW, AH } from './avatar.js';
import { Scene, thumb } from './scene.js';
import { Console } from './console.js';
import { connectSocket, connectLocal, hasProfile } from './net.js';
import { el } from './ui.js';

const $ = (id) => document.getElementById(id);
const LOCAL = !!globalThis.EQUIS_LOCAL || new URLSearchParams(location.search).has('local');
const state = { me: null, room: null, profile: null, panel: null };
let send = () => {};

const scene = new Scene($('scene'), {
  onTile(x, y) {
    if (scene.placing) { send({ t: 'place', item: scene.placing, x, y }); scene.placing = null; if (state.panel) openPanel(state.panel); return; }
    send({ t: 'move', x, y });
  },
  onMachine: (id) => joinQueue(id),
  onPerson(id) { state.person = id; openPanel('persona'); },
  freeRect() {
    const w = innerWidth, h = innerHeight, small = w <= 820;
    const side = !small && state.panel && w > 1000 ? $('panel').getBoundingClientRect().right : 0;
    if (!con.open) return { x: side, y: small ? 40 : 0, w: w - side, h: h - (small ? 100 : 60) };
    const r = $('console').getBoundingClientRect();
    return small ? { x: 0, y: 0, w, h: Math.max(120, r.top) } : { x: 0, y: 0, w: r.left, h: h - 50 };
  },
});
const con = new Console($('console'), (m) => send(m));

function joinQueue(id) {
  if (con.open && con.now) return notice(con.now.kind === 'fila' ? 'Ya estás en una fila.' : 'Termina la serie o bájate primero.');
  closePanel(); $('console').hidden = true;
  send({ t: 'queue', machine: id });
}

// ---------- Mensajes del gimnasio ----------
const on = {
  welcome(m) { state.me = scene.me = m.id; $('welcome').hidden = true; $('hud').hidden = $('bar').hidden = false; },
  needName() { showWelcome(); },
  replaced() { notice('Abriste el gimnasio en otra pestaña. Recarga aquí para volver.', null, 1e9); },
  room(m) {
    state.room = m; scene.placing = null; scene.load(m);
    const own = m.owner?.id === state.me;
    $('room').textContent = m.owner ? (own ? 'Mi camarín' : `Camarín de ${m.owner.name}`) : ROOMS[m.id].name;
    if (state.panel) { if (state.panel === 'decorar' && own) openPanel('decorar'); else closePanel(); }
  },
  joined(m) { scene.join(m.p); },
  left(m) { scene.people.delete(m.id); },
  pos(m) { scene.pos(m.id, m.x, m.y, m.dir); },
  on(m) { const p = scene.people.get(m.id); if (p) p.on = m.machine; },
  look(m) { const p = scene.people.get(m.id); if (p) p.look = m.look; },
  say(m) { scene.say(m.id, PHRASES[m.i]); },
  machine(m) { scene.machines[m.id] = m; if (state.panel === 'mapa') openPanel('mapa'); },
  furni(m) { scene.furni = m.furni; if (state.panel === 'decorar') openPanel('decorar'); },
  profile(m) {
    state.profile = m;
    const total = countFor(m.counts, 'total');
    $('solved').textContent = `${total} ${total === 1 ? 'ejercicio resuelto' : 'ejercicios resueltos'}`;
    for (const id of m.fresh) notice(`Ganaste: ${ITEM[id].name}. ${ITEM[id].type === 'wear' ? 'Está en tu vestidor.' : 'Está en tu camarín.'}`, thumb(ITEM[id], m.look), 6000);
    if (state.panel && state.panel !== 'persona') openPanel(state.panel);
  },
  problem(m) { closePanel(); con.problem(m); },
  result(m) { con.result(m); },
  spot(m) { con.spot(m); },
  end(m) { con.end(m); },
  notice(m) { notice(m.text); },
};
const receive = (m) => on[m.t]?.(m);

function notice(text, picture, ms = 4000) {
  const n = el('div', { class: 'notice' }, picture, el('p', {}, text));
  $('notices').append(n);
  setTimeout(() => n.remove(), ms);
}

// ---------- Paneles ----------
function closePanel() {
  $('panel').hidden = true; state.panel = null; scene.placing = null;
  for (const b of $('bar').children) b.setAttribute('aria-expanded', 'false');
}
function openPanel(name) {
  const root = $('panel'), scroll = state.panel === name ? root.scrollTop : 0;
  const focus = root.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  state.panel = name;
  const [title, ...body] = PANELS[name]();
  root.replaceChildren(el('header', {}, el('h2', {}, title), el('button', { onclick: closePanel }, 'Cerrar')), ...body);
  root.hidden = false; root.scrollTop = scroll;
  if (focus) root.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  for (const b of $('bar').children) b.setAttribute('aria-expanded', String(b.dataset.open === name));
}
const go = (room) => { send({ t: 'go', room }); };

function lookEditor(look, change) {
  const swatches = (key, list, name) => el('div', {}, el('h3', {}, name), el('div', { class: 'chips' },
    list.map((c, i) => el('button', { type: 'button', class: 'swatch', 'data-k': key + i, style: `--c:${c}`, 'aria-pressed': String(look[key] === i), 'aria-label': `${name} ${i + 1}`, onclick: () => change({ [key]: i }) }))));
  return [
    swatches('skin', SKINS, 'Piel'),
    el('div', {}, el('h3', {}, 'Pelo'), el('div', { class: 'chips' }, HAIRS.map((h, i) => el('button', { type: 'button', 'data-k': `h${i}`, 'aria-pressed': String(look.hair === i), onclick: () => change({ hair: i }) }, h)))),
    swatches('hairColor', HAIR_COLORS, 'Color de pelo'), swatches('topColor', COLORS, 'Color de polera'),
    swatches('pantsColor', COLORS, 'Color de pantalón'), swatches('shoesColor', COLORS, 'Color de zapatillas'),
  ];
}
function preview(look) {
  const cv = el('canvas', { class: 'preview', width: AW, height: AH, role: 'img', 'aria-label': 'Tu avatar' });
  cv.getContext('2d').drawImage(avatarSprite(look, 0), 0, 0);
  return cv;
}

const PANELS = {
  mapa: () => ['Mapa', el('div', { class: 'rows' },
    [...Object.entries(ROOMS), ['camarin', { name: 'Mi camarín', machines: [] }]].map(([id, r]) => {
      const here = state.room.id === id || (id === 'camarin' && state.room.owner?.id === state.me);
      return el('div', { class: 'row' }, el('strong', {}, r.name), el('button', { 'data-k': id, disabled: here, onclick: () => go(id) }, here ? 'Estás aquí' : 'Ir'),
        r.machines.flatMap((m) => {
          const q = scene.machines[m.id], n = q && q.queue.filter(Boolean).length;
          return [el('small', {}, `${m.name}: ${SKILLS[m.skill].toLowerCase()}`, here ? (n ? `. ${n} en la fila` : '. Fila libre') : ''),
            here ? el('button', { 'data-k': m.id, onclick: () => joinQueue(m.id) }, 'Hacer la fila') : el('span')];
        }));
    }))],
  vestidor() {
    const { look, owned } = state.profile;
    const change = (part) => { send({ t: 'look', look: { ...look, ...part } }); };
    const wear = Object.entries(SLOTS).map(([slot, name]) => {
      const items = ITEMS.filter((i) => i.slot === slot && owned.includes(i.id));
      return items.length > 0 && el('div', {}, el('h3', {}, name), el('div', { class: 'thumbs' }, items.map((i) => el('button', {
        'data-k': i.id, 'aria-pressed': String(look[slot] === i.id), onclick: () => change({ [slot]: look[slot] === i.id ? null : i.id }),
      }, thumb(i, look), i.name))));
    });
    return ['Vestidor', el('div', { style: 'background:var(--yellow);text-align:center' }, preview(look)),
      wear.some(Boolean) ? wear.filter(Boolean) : el('p', { style: 'margin-top:12px' }, 'Aún no tienes prendas. Resuelve 3 ecuaciones en cualquier fila y ganas la primera.'),
      ...lookEditor(look, change)].flat();
  },
  premios() {
    const { owned, counts, look } = state.profile;
    const list = ITEMS.map((i) => ({ i, have: Math.min(i.count, countFor(counts, i.need)) })).sort((a, b) => owned.includes(a.i.id) - owned.includes(b.i.id) || b.have / b.i.count - a.have / a.i.count);
    return ['Premios', el('p', { style: 'margin-bottom:12px' }, `Tienes ${owned.length} de ${ITEMS.length}. Cada ejercicio resuelto te acerca al siguiente.`),
      el('div', { class: 'thumbs' }, list.map(({ i, have }) => {
        const got = owned.includes(i.id);
        return el('div', { class: got ? null : 'locked' }, thumb(i, look), el('strong', {}, i.name),
          got ? 'Ganado' : [el('span', {}, `${have} de ${i.count}, ${i.need === 'total' ? 'cualquier ejercicio' : SKILLS[i.need].toLowerCase()}`), el('div', { class: 'meter' }, el('i', { style: `width:${(100 * have) / i.count}%` }))]);
      }))];
  },
  decorar() {
    if (state.room.owner?.id !== state.me) return ['Camarín', el('p', { style: 'margin-bottom:12px' }, 'Es tu sala propia: ahí pones los objetos que ganas, y otras personas pueden visitarla.'), el('button', { class: 'main', onclick: () => go('camarin') }, 'Ir a mi camarín')];
    const items = ITEMS.filter((i) => i.type === 'furni' && state.profile.owned.includes(i.id));
    if (!items.length) return ['Camarín', el('p', {}, 'Todavía está vacío. Con 6 ecuaciones resueltas ganas la colchoneta.')];
    return ['Camarín', el('p', { style: 'margin-bottom:12px' }, scene.placing ? `Elige una baldosa para: ${ITEM[scene.placing].name}.` : 'Elige un objeto y después una baldosa.'),
      el('div', { class: 'thumbs' }, items.map((i) => {
        const placed = scene.furni.some((f) => f.item === i.id);
        return el('div', {}, thumb(i), el('strong', {}, i.name),
          el('button', { 'data-k': i.id, 'aria-pressed': String(scene.placing === i.id), onclick: () => { scene.placing = scene.placing === i.id ? null : i.id; openPanel('decorar'); } }, placed ? 'Mover' : 'Poner'),
          placed && el('button', { 'data-k': `${i.id}-g`, onclick: () => send({ t: 'pickup', item: i.id }) }, 'Guardar'));
      }))];
  },
  decir: () => ['Decir', el('div', { class: 'chips' }, PHRASES.map((p, i) => el('button', { onclick: () => { send({ t: 'say', i }); closePanel(); } }, p)))],
  persona() {
    const p = scene.people.get(state.person);
    if (!p) return ['Ya no está en la sala'];
    return [p.name, el('div', { style: 'background:var(--yellow);text-align:center;margin-bottom:12px' }, preview(p.look)),
      p.bot ? el('p', {}, 'Es un bot: entrena con las mismas reglas que tú.') : el('button', { class: 'main', onclick: () => go(`camarin:${p.id}`) }, 'Visitar su camarín')];
  },
};
for (const b of $('bar').children) b.addEventListener('click', () => (state.panel === b.dataset.open ? closePanel() : openPanel(b.dataset.open)));

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return closePanel();
  const d = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] }[e.key];
  const p = scene.people.get(state.me);
  if (!d || !p || con.now || e.target.matches?.('input') || (state.panel && $('panel').contains(e.target))) return;
  e.preventDefault(); send({ t: 'move', x: p.x + d[0], y: p.y + d[1] });
});

// ---------- Entrada ----------
function showWelcome() {
  let look = { ...DEFAULT_LOOK };
  scene.load({ id: 'recepcion' });
  const root = $('welcome'), stage = el('div', { class: 'stage' }), editor = el('div'), name = el('input', { id: 'name', maxlength: 16, minlength: 2, required: true, autocomplete: 'off' });
  const paint = () => {
    const k = document.activeElement?.dataset?.k;
    stage.replaceChildren(preview(look)); editor.replaceChildren(...lookEditor(look, (part) => { look = { ...look, ...part }; paint(); }).slice(0, 4));
    if (k) editor.querySelector(`[data-k="${k}"]`)?.focus();
  };
  paint();
  root.replaceChildren(el('form', { onsubmit: (e) => { e.preventDefault(); start({ name: name.value, look }); } }, stage,
    el('div', { class: 'body' }, el('h1', {}, 'Gimnasio Equis'),
      el('p', {}, 'Aquí se entrena el pensamiento. Haz la fila resolviendo ecuaciones, súbete a las máquinas y gana ropa y objetos.'),
      el('label', {}, 'Tu nombre en el gimnasio', name), editor, el('button', { class: 'main' }, 'Entrar al gimnasio'))));
  root.hidden = false;
}
async function start(hello) {
  if (LOCAL) send = (await connectLocal(hello, receive));
  else {
    let lost = null;
    send = connectSocket(hello, receive, (ok) => {
      if (!ok && !lost) { lost = el('div', { class: 'notice' }, el('p', {}, 'Se cortó la conexión. Reconectando…')); $('notices').append(lost); con.root.hidden = true; con.now = con.next = null; con.showing = false; }
      if (ok) { lost?.remove(); lost = null; }
    });
  }
}
globalThis.equis = { scene, state }; // para depurar desde la consola
if (hasProfile(LOCAL)) start({}); else showWelcome();
