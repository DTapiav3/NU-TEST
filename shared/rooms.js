// Coordenadas: x avanza hacia abajo-derecha, y hacia abajo-izquierda. Las paredes van en x=0 e y=0.
const machine = (id, name, skill, x, y, blurb) => ({
  id, name, skill, x, y, blurb,
  tiles: [[x, y], [x + 1, y]],
  queue: [1, 2, 3, 4].map((k) => [x, y + k]), // el puesto 0 es el siguiente en subir
});
const decor = (type, x, y) => ({ type, x, y });

export const ROOMS = {
  recepcion: {
    name: 'Recepción', w: 10, h: 10, theme: 'cancha', spawn: [5, 7],
    doors: [
      { x: 0, y: 2, to: 'cardio', at: [0, 5] }, { x: 0, y: 6, to: 'fuerza', at: [0, 5] },
      { x: 3, y: 0, to: 'equilibrio', at: [0, 5] }, { x: 7, y: 0, to: 'camarin', at: [0, 4] },
    ],
    machines: [],
    decor: [decor('meson', 4, 3), decor('planta', 0, 0), decor('planta', 9, 0), decor('banca', 9, 4),
      decor('agua', 5, 0), decor('planta', 0, 9), decor('trofeo', 0, 4)],
  },
  cardio: {
    name: 'Cardio', w: 11, h: 9, theme: 'cardio', spawn: [1, 5],
    doors: [{ x: 0, y: 5, to: 'recepcion', at: [0, 2] }],
    machines: [
      machine('trotadora', 'Trotadora', 'calculo', 3, 2, 'Cálculo mental a buen ritmo.'),
      machine('bicicleta', 'Bicicleta', 'secuencias', 7, 2, 'Descubre qué número sigue.'),
    ],
    decor: [decor('agua', 0, 1), decor('planta', 10, 0), decor('banca', 10, 5)],
  },
  fuerza: {
    name: 'Fuerza', w: 11, h: 9, theme: 'fuerza', spawn: [1, 5],
    doors: [{ x: 0, y: 5, to: 'recepcion', at: [0, 6] }],
    machines: [
      machine('press', 'Press de banca', 'barra', 3, 2, 'Combina discos hasta equilibrar la barra.'),
      machine('poleas', 'Poleas', 'sistemas', 7, 2, 'Averigua cuánto vale cada figura.'),
    ],
    decor: [decor('mancuernas', 1, 0), decor('mancuernas', 5, 0), decor('agua', 10, 0), decor('banca', 10, 5)],
  },
  equilibrio: {
    name: 'Equilibrio', w: 11, h: 9, theme: 'madera', spawn: [1, 5],
    doors: [{ x: 0, y: 5, to: 'recepcion', at: [3, 0] }],
    machines: [
      machine('viga', 'Viga', 'deduccion', 3, 2, 'Ordena las pistas sin perder el hilo.'),
      machine('pilates', 'Pelota', 'proporciones', 7, 2, 'Razones, fracciones y porcentajes.'),
    ],
    decor: [decor('planta', 0, 0), decor('planta', 10, 0), decor('pizarra', 5, 0), decor('banca', 10, 5)],
  },
};

const CAMARIN = {
  name: 'Camarín', w: 8, h: 8, theme: 'camarin', spawn: [1, 4],
  doors: [{ x: 0, y: 4, to: 'recepcion', at: [7, 0] }], machines: [], decor: [],
};
export const roomDef = (id) => (id.startsWith('camarin:') ? CAMARIN : ROOMS[id]);
export const MACHINES = Object.fromEntries(Object.entries(ROOMS)
  .flatMap(([room, def]) => def.machines.map((m) => [m.id, { ...m, room }])));

/** Conjunto de baldosas por las que no se puede caminar. `items`: muebles de un camarín. */
export function blockedTiles(def, items = [], isFlat = () => false) {
  const set = new Set();
  for (const m of def.machines) for (const [x, y] of m.tiles) set.add(`${x},${y}`);
  for (const d of def.decor) {
    set.add(`${d.x},${d.y}`);
    if (d.type === 'meson') set.add(`${d.x + 1},${d.y}`);
  }
  for (const it of items) if (!isFlat(it.item)) set.add(`${it.x},${it.y}`);
  return set;
}

const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Camino más corto (sin incluir el origen), o null si no se puede llegar. */
export function findPath(def, blocked, from, to) {
  const key = ([x, y]) => `${x},${y}`;
  if (key(from) === key(to)) return [];
  if (blocked.has(key(to))) return null;
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  for (const cur of queue) {
    for (const [dx, dy] of STEPS) {
      const next = [cur[0] + dx, cur[1] + dy], k = key(next);
      if (next[0] < 0 || next[1] < 0 || next[0] >= def.w || next[1] >= def.h || prev.has(k) || blocked.has(k)) continue;
      prev.set(k, cur);
      if (k === key(to)) {
        const path = [];
        for (let p = next; key(p) !== key(from); p = prev.get(key(p))) path.unshift(p);
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}
