// Primitivas de pixel art: polígonos sin suavizado, cajas isométricas y contorno.
export const TW = 32, TH = 16; // media baldosa
export const INK = '#1b2145';
export const iso = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const cache = new Map();
export function shade(hex, f) { // f<1 oscurece, f>1 aclara
  const key = hex + f;
  if (!cache.has(key)) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      .map((c) => Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1)));
    cache.set(key, `#${v.map((c) => c.toString(16).padStart(2, '0')).join('')}`);
  }
  return cache.get(key);
}

export function poly(ctx, pts, color) {
  ctx.fillStyle = color;
  const ys = pts.map((p) => p[1]);
  const top = Math.floor(Math.min(...ys)), bottom = Math.ceil(Math.max(...ys));
  for (let y = top; y < bottom; y++) {
    const cy = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= cy) !== (y2 <= cy)) xs.push(x1 + ((cy - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
      if (b > a) ctx.fillRect(a, y, b - a, 1);
    }
  }
}

export const floorPoly = (ctx, x, y, w, d, color, z = 0) =>
  poly(ctx, [iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], color);

/** Caja isométrica: x,y,w,d en baldosas; z,h en píxeles. */
export function box(ctx, x, y, z, w, d, h, color, topColor = color) {
  const t = z + h;
  poly(ctx, [iso(x, y + d, t), iso(x + w, y + d, t), iso(x + w, y + d, z), iso(x, y + d, z)], shade(color, 0.86));
  poly(ctx, [iso(x + w, y, t), iso(x + w, y + d, t), iso(x + w, y + d, z), iso(x + w, y, z)], shade(color, 0.68));
  floorPoly(ctx, x, y, w, d, shade(topColor, 1.12), t);
}

export function disc(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

/** Rodea la silueta con un contorno de un píxel. */
export function outline(src, color = INK) {
  const out = makeCanvas(src.width, src.height), o = out.getContext('2d');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.drawImage(src, dx, dy);
  o.globalCompositeOperation = 'source-in';
  o.fillStyle = color; o.fillRect(0, 0, out.width, out.height);
  o.globalCompositeOperation = 'source-over';
  o.drawImage(src, 0, 0);
  return out;
}

const DIGITS = { 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', x: '000101010101000' };
/** Dígito de 3×5 pintado sobre el piso. */
export function floorDigit(ctx, ch, x, y, size, color) {
  [...DIGITS[ch]].forEach((bit, i) => {
    if (bit === '1') floorPoly(ctx, x + (i % 3) * size, y + Math.floor(i / 3) * size, size, size, color);
  });
}
