// Muebles, máquinas y salas, armados con cajas isométricas.
import { box, disc, floorPoly, floorDigit, iso, makeCanvas, outline, poly, shade, INK, TW, TH } from './pixels.js';

const W = 260, H = 240, OX = 110, OY = 170; // origen: vértice superior de la baldosa (0,0)
export const SPRITE = { W, H, OX, OY };

const wheel = (c, x, y, z, r, color, hub = '#dfe5f2') => {
  const [sx, sy] = iso(x, y, z);
  disc(c, sx + 2, sy, r * 0.75, r, shade(color, 0.7)); disc(c, sx, sy, r * 0.75, r, color); disc(c, sx, sy, r * 0.25, r * 0.35, hub);
};
const DRAW = {
  planta(c) {
    box(c, .3, .3, 0, .4, .4, 16, '#f26ca7');
    const [x, y] = iso(.5, .5, 16);
    for (const [dx, dy, r] of [[-9, -10, 9], [9, -12, 9], [0, -6, 10], [-5, -25, 9], [7, -28, 8], [0, -38, 7]]) { disc(c, x + dx, y + dy, r, r, '#2f9e83'); disc(c, x + dx - 2, y + dy - 3, r - 4, r - 5, '#54c29b'); }
  },
  banca(c) { box(c, .15, .1, 0, .1, .1, 16, '#2b335c'); box(c, .15, .8, 0, .7, .1, 16, '#2b335c'); box(c, .75, .1, 0, .1, .7, 16, '#2b335c'); box(c, .1, .02, 16, .8, .96, 6, '#ffd23f'); },
  agua(c) { box(c, .25, .25, 0, .5, .5, 44, '#f4f6fb'); box(c, .3, .75, 26, .4, .06, 10, '#2b335c'); const [x, y] = iso(.5, .5, 46); disc(c, x, y - 2, 10, 4, '#5aa9ea'); c.fillStyle = '#7cc4f5'; c.fillRect(x - 10, y - 26, 21, 24); c.fillStyle = '#b9e2ff'; c.fillRect(x - 7, y - 24, 4, 20); disc(c, x, y - 26, 10, 4, '#9bd4fa'); },
  trofeo(c) { box(c, .25, .25, 0, .5, .5, 18, '#7b5cd6'); const [x, y] = iso(.5, .5, 18); c.fillStyle = '#d99a13'; c.fillRect(x - 6, y - 4, 13, 4); c.fillRect(x - 2, y - 14, 5, 11); disc(c, x, y - 24, 11, 12, '#ffd23f'); c.fillRect(x - 16, y - 32, 5, 3); c.fillRect(x + 12, y - 32, 5, 3); c.fillRect(x - 16, y - 32, 3, 10); c.fillRect(x + 14, y - 32, 3, 10); disc(c, x, y - 34, 11, 4, '#fff3c4'); disc(c, x - 5, y - 24, 2, 6, '#fff3c4'); },
  lampara(c) { box(c, .35, .35, 0, .3, .3, 4, '#2b335c'); box(c, .47, .47, 4, .06, .06, 52, '#2b335c'); const [x, y] = iso(.5, .5, 54); poly(c, [[x - 9, y - 22], [x + 9, y - 22], [x + 17, y], [x - 17, y]], '#ffd23f'); poly(c, [[x + 3, y - 22], [x + 9, y - 22], [x + 17, y], [x + 6, y]], '#eab52a'); },
  pizarra(c) { box(c, .1, .42, 0, .06, .1, 64, '#7a4a30'); box(c, .84, .42, 0, .06, .1, 64, '#7a4a30'); box(c, .02, .45, 24, .96, .06, 40, '#a8602c'); const q = (u, v) => iso(.02 + u * .96, .51, 24 + v * 40); poly(c, [q(.05, .08), q(.95, .08), q(.95, .92), q(.05, .92)], '#246b5b'); for (const [u, v, l] of [[.15, .7, .5], [.15, .5, .35], [.15, .3, .6]]) poly(c, [q(u, v), q(u + l, v), q(u + l, v + .06), q(u, v + .06)], '#eaf7ee'); },
  mancuernas(c) { box(c, .08, .2, 0, .08, .6, 34, '#2b335c'); box(c, .84, .2, 0, .08, .6, 34, '#2b335c'); for (const z of [8, 26]) { box(c, .08, .25, z, .84, .5, 3, '#59628f'); for (const [i, k] of ['#f26ca7', '#3d6deb', '#ffd23f'].entries()) { const [x, y] = iso(.26 + i * .25, .55, z + 9); disc(c, x + 6, y - 3, 5, 6, shade(k, .75)); disc(c, x - 5, y + 3, 5, 6, k); } } },
  casillero(c) { box(c, .1, .2, 0, .8, .6, 74, '#3d6deb'); for (const u of [.12, .52]) { const q = (a, v) => iso(u + a * .36, .8, v); poly(c, [q(.05, 4), q(.95, 4), q(.95, 70), q(.05, 70)], '#5a86f5'); for (const v of [56, 60, 64]) poly(c, [q(.25, v), q(.75, v), q(.75, v + 2), q(.25, v + 2)], '#23418f'); poly(c, [q(.75, 30), q(.88, 30), q(.88, 40), q(.75, 40)], '#ffd23f'); } },
  pelota(c) { const [x, y] = iso(.5, .5, 18); disc(c, x, y, 19, 19, '#e05593'); disc(c, x - 2, y - 2, 16, 16, '#f26ca7'); disc(c, x - 7, y - 9, 4, 4, '#ffc2dc'); },
  ajedrez(c) { box(c, .42, .42, 0, .16, .16, 26, '#7a4a30'); box(c, .08, .08, 26, .84, .84, 4, '#a8602c'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) floorPoly(c, .14 + i * .12, .14 + j * .12, .12, .12, (i + j) % 2 ? '#2b335c' : '#f4f6fb', 30); for (const [u, v, k] of [[.3, .3, '#f26ca7'], [.7, .42, '#ffd23f'], [.45, .7, '#f26ca7']]) { const [x, y] = iso(u, v, 31); c.fillStyle = k; c.fillRect(x - 2, y - 9, 5, 9); disc(c, x, y - 10, 3, 3, k); } },
  meson(c) { box(c, 0, .15, 0, 2, .7, 34, '#f26ca7'); box(c, -.05, .1, 34, 2.1, .8, 5, '#f4f6fb'); const q = (u, v) => iso(u, .85, v); for (let i = 0; i < 4; i++) poly(c, [q(.15 + i * .47, 5), q(.4 + i * .47, 5), q(.4 + i * .47, 29), q(.15 + i * .47, 29)], '#ffd23f'); box(c, 1.3, .35, 39, .35, .12, 18, '#2b335c'); box(c, .3, .4, 39, .3, .25, 5, '#3d6deb'); },
  colchoneta(c) { box(c, .05, .1, 0, .9, .8, 4, '#3d6deb'); floorPoly(c, .15, .2, .7, .06, '#9cb8ff', 4); floorPoly(c, .15, .74, .7, .06, '#9cb8ff', 4); },
  alfombra(c) { floorPoly(c, .03, .03, .94, .94, '#ffd23f'); floorPoly(c, .1, .1, .8, .8, '#f26ca7'); for (let i = 0; i < 9; i++) { floorPoly(c, .19 + i * .065, .19 + i * .065, .1, .1, '#fff'); floorPoly(c, .71 - i * .065, .19 + i * .065, .1, .1, '#fff'); } },
};
// Máquinas: 2×1 baldosas. `front` se dibuja por delante de quien la usa; `rider` ubica al avatar.
export const RIDERS = {
  trotadora: { x: .75, y: .5, z: 10, pose: 'run' }, bicicleta: { x: .75, y: .5, z: 22, pose: 'sit' },
  press: { x: 1.25, y: .5, z: 16, pose: 'lift' }, poleas: { x: 1, y: .55, z: 6, pose: 'lift' },
  viga: { x: 1, y: .5, z: 26, pose: 'balance' }, pilates: { x: .9, y: .5, z: 20, pose: 'sit' },
};
const MACHINE = {
  trotadora: {
    back(c) { box(c, .02, .1, 0, 1.96, .8, 8, '#59628f'); floorPoly(c, .1, .2, 1.6, .6, INK, 8); for (let i = 0; i < 5; i++) floorPoly(c, .2 + i * .32, .2, .06, .6, '#444d7d', 8); box(c, 1.75, .12, 8, .08, .08, 48, '#dfe5f2'); },
    front(c) { box(c, 1.75, .8, 8, .08, .08, 48, '#dfe5f2'); box(c, 1.66, .1, 54, .26, .8, 10, '#ffd23f'); floorPoly(c, 1.7, .3, .16, .4, '#d5f2c4', 64); },
  },
  bicicleta: {
    back(c) { box(c, .2, .3, 0, 1.6, .4, 5, '#59628f'); wheel(c, 1.5, .5, 21, 17, '#2b335c', '#ffd23f'); box(c, .7, .45, 5, .12, .1, 38, '#f26ca7'); box(c, .8, .45, 16, .6, .1, 6, '#f26ca7'); box(c, .55, .35, 43, .4, .3, 5, INK); },
    front(c) { box(c, 1.42, .45, 20, .1, .1, 44, '#f26ca7'); box(c, 1.38, .2, 62, .12, .6, 4, '#2b335c'); box(c, 1.44, .36, 66, .06, .28, 9, '#d5f2c4'); },
  },
  press: {
    back(c) { box(c, .3, .3, 0, .1, .4, 18, '#2b335c'); box(c, 1.6, .3, 0, .1, .4, 18, '#2b335c'); box(c, .1, .25, 18, 1.8, .5, 7, '#c93f3a'); box(c, 1.2, -.12, 0, .1, .1, 84, '#dfe5f2'); },
    front(c) {
      box(c, 1.2, 1.05, 0, .1, .1, 84, '#dfe5f2'); box(c, 1.22, -.3, 84, .07, 1.6, 5, '#eef1f8');
      for (const [y, k] of [[-.3, '#3d6deb'], [-.18, '#ffd23f'], [1.12, '#ffd23f'], [1.26, '#3d6deb']]) wheel(c, 1.25, y, 86, k === '#3d6deb' ? 15 : 11, k);
    },
  },
  poleas: {
    back(c) { box(c, .05, .1, 0, .3, .8, 100, '#59628f'); const q = (y, v) => iso(.35, y, v); for (let i = 0; i < 7; i++) poly(c, [q(.25, 8 + i * 8), q(.75, 8 + i * 8), q(.75, 14 + i * 8), q(.25, 14 + i * 8)], i < 4 ? '#ffd23f' : '#2b335c'); box(c, .4, .2, 0, 1.3, .6, 6, '#2b335c'); box(c, 1.7, .1, 0, .12, .1, 100, '#59628f'); },
    front(c) { box(c, 1.7, .8, 0, .12, .1, 100, '#59628f'); box(c, .05, .1, 100, 1.78, .8, 7, '#3d6deb'); const [x, y] = iso(1, .55, 100); c.fillStyle = '#dfe5f2'; c.fillRect(x - 1, y, 2, 20); c.fillStyle = '#f26ca7'; c.fillRect(x - 16, y + 18, 33, 4); },
  },
  viga: {
    back(c) { floorPoly(c, -.05, -.1, 2.1, 1.2, '#3d6deb'); floorPoly(c, .02, -.03, 1.96, 1.06, '#5a86f5'); box(c, .2, .3, 0, .14, .4, 18, '#59628f'); box(c, 1.66, .3, 0, .14, .4, 18, '#59628f'); box(c, 0, .38, 18, 2, .24, 8, '#e8b265'); }, front() {},
  },
  pilates: {
    back(c) { box(c, .02, .05, 0, 1.96, .9, 4, '#7b5cd6'); const [x, y] = iso(.9, .5, 24); disc(c, x, y, 23, 22, '#e8743a'); disc(c, x - 2, y - 2, 20, 19, '#ff8a3d'); disc(c, x - 9, y - 11, 5, 4, '#ffc69e'); }, front() {},
  },
};

const sprites = new Map();
function render(key, fn) {
  if (!sprites.has(key)) {
    const cv = makeCanvas(W, H), c = cv.getContext('2d');
    c.translate(OX, OY); fn(c);
    sprites.set(key, outline(cv));
  }
  return sprites.get(key);
}
export const furniSprite = (type) => render(type, DRAW[type]);
export const machineSprite = (id, part) => render(`${id}/${part}`, MACHINE[id][part]);

// ---------- Salas ----------
export const WALL = 118;
const THEMES = {
  cancha: { sky: '#ffc9de', wall: ['#fff6e0', '#2b9d86'], floor: ['#3fae95', '#3aa58d'] },
  cardio: { sky: '#bfe6ff', wall: ['#eaf4ff', '#ff8a3d'], floor: ['#4a76e8', '#456fdd'] },
  fuerza: { sky: '#ffe08a', wall: ['#ffeef5', '#7b5cd6'], floor: ['#5c6592', '#565f8a'] },
  madera: { sky: '#c5efdc', wall: ['#f2fbf4', '#f26ca7'], floor: ['#e8b265', '#dfa758'] },
  camarin: { sky: '#d9ccff', wall: ['#fdf7ff', '#3d6deb'], floor: ['#ffffff', '#ffd6e6'] },
};
export const skyOf = (def) => THEMES[def.theme].sky;

const DOOR_COLORS = { cardio: '#ff8a3d', fuerza: '#7b5cd6', equilibrio: '#f26ca7', camarin: '#3d6deb', recepcion: '#ffd23f' };

/** Dibuja piso y paredes una sola vez. Devuelve el lienzo y la posición del origen. */
export function renderRoom(def) {
  const { w, h } = def, th = THEMES[def.theme], M = 24;
  const ox = h * TW + M, oy = WALL + M;
  const cv = makeCanvas((w + h) * TW + 2 * M, (w + h) * TH + WALL + 2 * M + 12), c = cv.getContext('2d');
  c.translate(ox, oy);

  // Losa y paredes
  box(c, 0, 0, -10, w, h, 10, shade(th.floor[0], 0.7));
  const wx = (y, z) => iso(0, y, z), wy = (x, z) => iso(x, 0, z);
  const band = (q, len, a, b, col) => poly(c, [q(0, a), q(len, a), q(len, b), q(0, b)], col);
  for (const [q, len, f] of [[wx, h, 0.93], [wy, w, 1]]) {
    band(q, len, 0, WALL, shade(th.wall[0], f)); band(q, len, 0, 46, shade(th.wall[1], f)); band(q, len, 46, 49, shade('#ffffff', f)); band(q, len, 0, 5, shade(th.wall[1], 0.65 * f));
  }
  // Canto superior del muro
  poly(c, [iso(0, 0, WALL), iso(0, h, WALL), iso(-.2, h, WALL), iso(-.2, -.2, WALL), iso(w, -.2, WALL), iso(w, 0, WALL)], shade(th.wall[1], 0.8));
  // La equis gigante: el emblema del gimnasio, sobre la esquina
  const mural = def.theme === 'camarin' ? null : shade(th.wall[1], 1.45);
  const onDoor = (axis, a, b) => def.doors.some((d) => (axis === 'x' ? d.x === 0 && d.y + 1 > a && d.y < b : d.y === 0 && d.x + 1 > a && d.x < b));
  if (mural) for (const [q, len, axis] of [[wx, h, 'x'], [wy, w, 'y']]) {
    for (let s = 1.1; s + 1.6 < len; s += 1) if (!onDoor(axis, s, s + 1.6)) {
      poly(c, [q(s, 60), q(s + .4, 60), q(s + 1.6, 106), q(s + 1.2, 106)], mural);
      poly(c, [q(s + 1.2, 60), q(s + 1.6, 60), q(s + .4, 106), q(s, 106)], mural); s += 2;
    }
  }

  // Piso
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    floorPoly(c, x, y, 1, 1, th.floor[(x + y) % 2]);
    if (def.theme === 'madera') for (const k of [.33, .66, .97]) floorPoly(c, x, y + k, 1, .03, '#c98f43');
    if (def.theme === 'cardio' || def.theme === 'fuerza') for (let i = 0; i < 5; i++) floorPoly(c, x + ((x * 7 + i * 13 + y * 3) % 10) / 10, y + ((y * 5 + i * 7 + x) % 10) / 10, .05, .05, shade(th.floor[0], 1.25));
  }
  if (def.theme === 'cancha') {
    const L = (x, y, a, b, k = '#fff6e0') => floorPoly(c, x, y, a, b, k);
    L(.9, .9, w - 1.8, .1); L(.9, h - 1, w - 1.8, .1); L(.9, .9, .1, h - 1.8); L(w - 1, .9, .1, h - 1.8); L(.9, h / 2, w - 1.8, .1);
    for (let a = 0; a < 6.283; a += .035) L(w / 2 + Math.cos(a) * 1.7, h / 2 + Math.sin(a) * 1.7, .09, .09, '#ffd23f');
  }
  // Carriles de fila: el número dice cuántas ecuaciones faltan
  for (const m of def.machines) m.queue.forEach(([x, y], i) => {
    floorPoly(c, x + .04, y + .04, .92, .92, i === 0 ? '#ffd23f' : '#fff6e0');
    floorPoly(c, x + .1, y + .1, .8, .8, shade(th.floor[0], .8));
    floorDigit(c, i + 1, x + .275, y + .125, .15, i === 0 ? '#ffd23f' : '#fff6e0');
  });
  // Puertas
  for (const d of def.doors) {
    const col = DOOR_COLORS[d.to], q = d.x === 0 ? wx : wy, s = d.x === 0 ? d.y : d.x;
    poly(c, [q(s + .02, 0), q(s + .98, 0), q(s + .98, 88), q(s + .02, 88)], shade(col, .75));
    poly(c, [q(s + .12, 0), q(s + .88, 0), q(s + .88, 81), q(s + .12, 81)], '#2b335c');
    poly(c, [q(s + .12, 0), q(s + .5, 0), q(s + .5, 81), q(s + .12, 81)], '#39437a');
    floorPoly(c, d.x + .06, d.y + .06, .88, .88, col); floorPoly(c, d.x + .16, d.y + .16, .68, .68, shade(col, 1.3));
  }
  return { canvas: cv, ox, oy };
}
