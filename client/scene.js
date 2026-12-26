// Escena: cámara, orden de dibujo, animación, etiquetas y clics.
import { roomDef, MACHINES } from '../shared/rooms.js';
import { ITEM } from '../shared/catalog.js';
import { STEP_MS } from '../shared/world.js';
import { avatarSprite, AW, FOOT } from './avatar.js';
import { iso, floorPoly, makeCanvas } from './pixels.js';
import { furniSprite, machineSprite, renderRoom, skyOf, RIDERS, SPRITE, WALL } from './furniture.js';

const LABEL = { recepcion: 'Recepción', cardio: 'Cardio', fuerza: 'Fuerza', equilibrio: 'Equilibrio', camarin: 'Mi camarín' };

export class Scene {
  constructor(canvas, { onTile, onMachine, onPerson, freeRect }) {
    Object.assign(this, { canvas, ctx: canvas.getContext('2d'), onTile, onMachine, onPerson, freeRect });
    this.people = new Map(); this.machines = {}; this.furni = []; this.def = null; this.hover = null; this.placing = null; this.cam = null;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    canvas.addEventListener('pointermove', (e) => { this.hover = this.pick(e); canvas.style.cursor = this.hover?.kind ? 'pointer' : 'default'; });
    canvas.addEventListener('pointerleave', () => { this.hover = null; });
    canvas.addEventListener('click', (e) => {
      const h = this.pick(e);
      if (!h) return;
      if (h.kind === 'machine') onMachine(h.id); else if (h.kind === 'person') onPerson(h.id); else onTile(h.x, h.y);
    });
    const loop = (t) => { this.draw(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  load(room) {
    this.def = roomDef(room.id); this.room = renderRoom(this.def); this.sky = skyOf(this.def);
    this.furni = room.furni ?? []; this.machines = room.machines ?? {}; this.cam = null;
    this.people = new Map((room.players ?? []).map((p) => [p.id, this.person(p)]));
    document.documentElement.style.setProperty('--sky', this.sky);
  }
  person(p) { return { ...p, fx: p.x, fy: p.y, at: -1e9, bubble: null }; }
  join(p) { this.people.set(p.id, this.person(p)); }
  pos(id, x, y, dir) {
    const p = this.people.get(id);
    if (!p) return;
    const [cx, cy] = this.where(p, performance.now());
    if (x !== p.x || y !== p.y) { p.fx = cx; p.fy = cy; p.at = performance.now(); }
    p.x = x; p.y = y; p.dir = dir;
  }
  say(id, text) { const p = this.people.get(id); if (p) p.bubble = { text, until: performance.now() + 4500 }; }
  where(p, t) {
    const k = Math.min(1, (t - p.at) / (STEP_MS * 1.05));
    return [p.fx + (p.x - p.fx) * k, p.fy + (p.y - p.fy) * k, k < 1];
  }

  pick(e) {
    if (!this.def || !this.view) return null;
    const r = this.canvas.getBoundingClientRect(), { s, x: vx, y: vy } = this.view;
    const px = ((e.clientX - r.left) * devicePixelRatio - vx) / s, py = ((e.clientY - r.top) * devicePixelRatio - vy) / s;
    if (!this.placing) {
      for (const p of [...this.people.values()].reverse()) {
        if (p.id === this.me) continue;
        const [sx, sy] = this.feet(p, performance.now());
        if (Math.abs(px - sx) < 13 && py > sy - 80 && py < sy) return { kind: 'person', id: p.id };
      }
      for (const m of [...this.def.machines].reverse()) {
        const [mx, my] = iso(m.x, m.y);
        const hit = ['back', 'front'].some((part) => {
          const ix = Math.floor(px - mx + SPRITE.OX), iy = Math.floor(py - my + SPRITE.OY);
          return ix >= 0 && iy >= 0 && ix < SPRITE.W && iy < SPRITE.H
            && machineSprite(m.id, part).getContext('2d', { willReadFrequently: true }).getImageData(ix, iy, 1, 1).data[3] > 0;
        });
        if (hit) return { kind: 'machine', id: m.id };
      }
    }
    const x = Math.floor(px / 64 + py / 32), y = Math.floor(py / 32 - px / 64);
    return x >= 0 && y >= 0 && x < this.def.w && y < this.def.h ? { x, y } : null;
  }

  feet(p, t) {
    if (p.on) { const m = MACHINES[p.on], r = RIDERS[p.on]; return iso(m.x + r.x, m.y + r.y, r.z); }
    const [x, y] = this.where(p, t);
    return iso(x + .5, y + .5);
  }

  draw(t) {
    const { canvas, ctx, def } = this;
    const W = Math.round(canvas.clientWidth * devicePixelRatio), H = Math.round(canvas.clientHeight * devicePixelRatio);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (!def || !W) return;
    ctx.imageSmoothingEnabled = false;

    // Cámara: centra la sala en el espacio libre; si no cabe, sigue al propio avatar.
    const f = this.freeRect(), d = devicePixelRatio;
    const rw = (def.w + def.h) * 32 + 30, rh = (def.w + def.h) * 16 + WALL + 60;
    const s = Math.max(1, Math.min(Math.round(1.6 * d) || 1, Math.max(Math.floor((f.w * d) / rw * 2) / 2, d >= 2 ? 0.75 * d : 1)));
    const me = this.people.get(this.me);
    const mid = [((def.w - def.h) * 32) / 2, ((def.w + def.h) * 16 - WALL) / 2];
    const [mx, my] = me ? this.feet(me, t) : mid;
    const axis = (free, size, c, m) => { const slack = Math.max(0, (size - free / s) / 2); return Math.max(c - slack, Math.min(c + slack, m)); };
    const goal = [axis(f.w * d, rw, mid[0], mx), axis(f.h * d, rh, mid[1], my - 30)];
    this.cam = !this.cam || this.still.matches ? goal : this.cam.map((v, i) => v + (goal[i] - v) * 0.12);
    const vx = Math.round((f.x + f.w / 2) * d - this.cam[0] * s), vy = Math.round((f.y + f.h / 2) * d - this.cam[1] * s);
    this.view = { s, x: vx, y: vy };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.sky; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, vx, vy);
    ctx.drawImage(this.room.canvas, -this.room.ox, -this.room.oy);
    const flats = this.furni.filter((i) => ITEM[i.item].flat);
    for (const i of flats) this.sprite(furniSprite(i.item), i.x, i.y);
    const h = this.hover;
    if (h && !h.kind) floorPoly(ctx, h.x + .04, h.y + .04, .92, .92, this.placing ? 'rgba(255,210,63,.85)' : 'rgba(255,255,255,.4)');
    if (this.placing && h && !h.kind) { ctx.globalAlpha = .75; this.sprite(furniSprite(this.placing), h.x, h.y); ctx.globalAlpha = 1; }

    // Orden de profundidad
    const list = [];
    for (const o of def.decor) list.push([o.x + o.y + (o.type === 'meson' ? 1.5 : 1), () => this.sprite(furniSprite(o.type), o.x, o.y)]);
    for (const i of this.furni) if (!ITEM[i.item].flat) list.push([i.x + i.y + 1, () => this.sprite(furniSprite(i.item), i.x, i.y)]);
    for (const m of def.machines) {
      const hot = h?.kind === 'machine' && h.id === m.id;
      list.push([m.x + m.y + 1.4, () => {
        if (hot) ctx.filter = 'brightness(1.12)';
        this.sprite(machineSprite(m.id, 'back'), m.x, m.y);
        const rider = [...this.people.values()].find((p) => p.on === m.id);
        if (rider) this.avatar(rider, t);
        this.sprite(machineSprite(m.id, 'front'), m.x, m.y);
        ctx.filter = 'none';
      }]);
    }
    for (const p of this.people.values()) if (!p.on) { const [x, y] = this.where(p, t); list.push([x + y + 1.05, () => this.avatar(p, t)]); }
    for (const [, fn] of list.sort((a, b) => a[0] - b[0])) fn();

    // Textos en alta resolución
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const at = (x, y) => [vx + x * s, vy + y * s];
    for (const o of def.doors) { const [x, y] = o.x === 0 ? iso(0, o.y + .5, 96) : iso(o.x + .5, 0, 96); this.tag(LABEL[o.to], ...at(x, y), { bg: '#1b2145', fg: '#fff', size: 14 }); }
    for (const m of def.machines) { const [x, y] = iso(m.x + 1, m.y + .5, 124); this.tag(m.name, ...at(x, y), { bg: '#fff', fg: '#1b2145', size: 14 }); }
    const heads = [...this.people.values()].map((p) => ({ p, at: this.feet(p, t) })).sort((a, b) => a.at[1] - b.at[1]);
    for (const { p, at: [x, y] } of heads) {
      this.tag(p.bot ? `${p.name} (bot)` : p.name, ...at(x, y + 10), { bg: p.id === this.me ? '#ffd23f' : 'rgba(255,255,255,.85)', fg: '#1b2145', size: 12 });
      if (p.bubble?.until > t) this.tag(p.bubble.text, ...at(x, y - 100), { bg: '#fff', fg: '#1b2145', size: 15, border: true });
    }
  }

  sprite(img, x, y) { const [sx, sy] = iso(x, y); this.ctx.drawImage(img, sx - SPRITE.OX, sy - SPRITE.OY); }

  avatar(p, t) {
    const moving = this.where(p, t)[2] && !p.on, calm = this.still.matches;
    let pose = 'stand', dy = 0, dir = p.dir;
    const beat = Math.floor(t / 110) % 4;
    if (moving) pose = `walk${beat}`;
    if (p.on) {
      dir = 0; pose = RIDERS[p.on].pose;
      if (pose === 'run') pose = calm ? 'walk1' : `walk${beat}`;
      if (pose === 'balance') pose = calm || Math.floor(t / 900) % 2 ? 'lift' : 'stand';
      if (pose === 'sit' && !calm) dy = Math.floor(t / 220) % 2 * 2;
      if (pose === 'lift' && !calm && p.on !== 'viga') dy = Math.floor(t / 500) % 2 * 2;
    }
    if (pose === 'walk0' || pose === 'walk2') pose = 'stand';
    const [x, y] = this.feet(p, t), c = this.ctx;
    if (!p.on) { c.fillStyle = 'rgba(27,33,69,.22)'; c.fillRect(Math.round(x) - 12, Math.round(y) - 3, 24, 6); c.fillRect(Math.round(x) - 9, Math.round(y) - 5, 18, 10); }
    c.drawImage(avatarSprite(p.look, dir, pose), Math.round(x) - AW / 2, Math.round(y) - FOOT - dy + 2);
  }

  tag(text, x, y, { bg, fg, size, border }) {
    const c = this.ctx, d = devicePixelRatio, px = size * d;
    c.font = `700 ${px}px "Atkinson Hyperlegible Next", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + px * .9, h = px * 1.5;
    x = Math.max(w / 2 + 4, Math.min(this.canvas.width - w / 2 - 4, x));
    if (border) { c.fillStyle = '#1b2145'; c.fillRect(x - w / 2 - 2 * d, y - h / 2 - 2 * d, w + 4 * d, h + 4 * d); c.fillRect(x - 4 * d, y + h / 2, 8 * d, 7 * d); }
    c.fillStyle = bg; c.fillRect(x - w / 2, y - h / 2, w, h);
    if (border) c.fillRect(x - 2 * d, y + h / 2 - d, 4 * d, 6 * d);
    c.fillStyle = fg; c.fillText(text, x, y + d);
  }
}

/** Miniatura recortada de un mueble o prenda para los paneles. */
export function thumb(item, look) {
  const cv = makeCanvas(72, 72), c = cv.getContext('2d');
  if (item.type === 'furni') {
    const size = item.flat ? 72 : 100; // los muebles altos se ven enteros
    c.drawImage(furniSprite(item.id), SPRITE.OX - size / 2, SPRITE.OY + 36 - size + (item.flat ? 14 : 0), size, size, 0, 0, 72, 72);
  }
  else {
    const y = { head: 4, face: 14, top: 34, pants: 52, shoes: 58, extra: 34 }[item.slot];
    c.imageSmoothingEnabled = false;
    c.drawImage(avatarSprite({ ...look, head: null, face: null, extra: null, [item.slot]: item.id }, item.id === 'capa' ? 2 : 0), AW / 2 - 23, y, 46, 46, 0, 0, 72, 72);
  }
  return cv;
}
