// Avatares por capas. Se dibujan mirando hacia abajo-derecha (frente) o arriba-izquierda (espalda)
// y se reflejan para las otras dos direcciones. dir: 0 ↘, 1 ↙, 2 ↖, 3 ↗.
import { SKINS, HAIR_COLORS, COLORS } from '../shared/catalog.js';
import { makeCanvas, outline, shade, INK } from './pixels.js';

export const AW = 56, AH = 104, FOOT = 96;
const cache = new Map();

export function avatarSprite(look, dir = 0, pose = 'stand') {
  const key = JSON.stringify(look) + dir + pose;
  let s = cache.get(key);
  if (!s) {
    if (cache.size > 600) cache.clear();
    s = draw(look, dir, pose);
    cache.set(key, s);
  }
  return s;
}

function draw(look, dir, pose) {
  const back = dir >= 2, flip = dir === 1 || dir === 3;
  const raw = makeCanvas(AW, AH), ctx = raw.getContext('2d');
  // La espalda natural mira a ↖; el frente, a ↘. Reflejar da ↗ y ↙.
  if (flip) { ctx.translate(AW, 0); ctx.scale(-1, 1); }
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(AW / 2 + x, FOOT + y, w, h); };
  /** Bloque con volumen: sombra a la derecha y esquinas recortadas. */
  const b = (x, y, w, h, c, sh = 3) => { r(x, y, w, h, c); r(x + w - sh, y, sh, h, shade(c, 0.82)); };

  const skin = SKINS[look.skin], hair = HAIR_COLORS[look.hairColor];
  const topC = { 'polera-x': '#f4f6fb', 'polera-rayas': '#f4f6fb', musculosa: '#ff8a3d' }[look.top] ?? COLORS[look.topColor];
  const pantsC = { 'calzas-rayo': '#2b335c', 'buzo-dorado': '#f2b91d' }[look.pants] ?? COLORS[look.pantsColor];
  const shoeC = look.shoes === 'zapatillas-neon' ? '#c8ff3d' : COLORS[look.shoesColor];
  const sit = pose === 'sit', lift = pose === 'lift';
  const step = pose === 'walk1' ? 1 : pose === 'walk3' ? -1 : 0;
  const bob = step ? 1 : 0;

  // Capa por detrás del cuerpo (visto de frente)
  if (look.extra === 'capa' && !back) { b(-13, -48 + bob, 26, 34, '#c93f3a', 5); }

  // Piernas
  const leg = (x, lift2, fwd) => {
    if (sit) {
      const k = back ? -1 : 1;
      b(x, -28, 8, 9, pantsC); b(x + 5 * k, -22, 8, 14, pantsC); r(x + 5 * k, -9, back ? 8 : 11, 5, shoeC);
      return;
    }
    b(x + fwd, -27, 8, 23 - lift2, pantsC);
    if (look.pants === 'calzas-rayo') { r(x + 4 + fwd, -23, 2, 6, '#ffd23f'); r(x + 2 + fwd, -18, 3, 2, '#ffd23f'); r(x + 2 + fwd, -16, 2, 6, '#ffd23f'); }
    if (look.pants === 'buzo-dorado') r(x + 1 + fwd, -27, 1, 22 - lift2, '#fff3c4');
    r(x + fwd - (back ? 2 : 0), -5 - lift2, 10, 5, shoeC); r(x + fwd - (back ? 2 : 0), -1 - lift2, 10, 1, shade(shoeC, 0.6));
  };
  leg(1, step < 0 ? 4 : 0, step < 0 ? 3 : step > 0 ? -2 : 0);
  leg(-9, step > 0 ? 4 : 0, step > 0 ? 3 : step < 0 ? -2 : 0);

  // Brazo lejano, torso, brazo cercano
  const sleeve = look.top === 'musculosa' ? skin : topC;
  const arm = (x, swing, near) => {
    const c = near ? skin : shade(skin, 0.88), s = near ? sleeve : shade(sleeve, 0.85);
    if (lift) { b(x, -70, 6, 25, c, 2); b(x, -54, 6, 8, s, 2); if (look.extra === 'munequeras') r(x, -67, 6, 4, '#f26ca7'); return; }
    if (sit) { const k = back ? -1 : 1; b(x, -47, 6, 11, s, 2); r(x + (k > 0 ? 0 : -8), -37, 14, 5, c); if (look.extra === 'munequeras') r(x + (k > 0 ? 8 : -5), -37, 4, 5, '#f26ca7'); return; }
    b(x + swing, -47 + bob, 6, 21, c, 2); b(x + (swing >> 1), -48 + bob, 6, 10, s, 2);
    if (look.extra === 'munequeras') r(x + swing, -32 + bob, 6, 4, '#f26ca7');
  };
  arm(9, step * -3, false);
  b(-10, -49 + bob, 20, 23, topC, 5);
  if (look.top === 'musculosa') { r(-10, -49, 4, 7, skin); r(7, -49, 3, 7, shade(skin, 0.82)); }
  if (look.top === 'polera-rayas') for (let y = -46; y < -27; y += 6) { r(-10, y + bob, 20, 3, '#3d6deb'); }
  if (look.top === 'polera-x') for (let i = 0; i < 10; i++) { r(-5 + i, -44 + i + bob, 3, 1, '#f26ca7'); r(4 - i, -44 + i + bob, 3, 1, '#f26ca7'); }
  if (look.extra === 'cinturon') { r(-10, -31 + bob, 20, 6, '#7a4a30'); if (!back) r(-1, -31 + bob, 6, 6, '#ffd23f'); }
  if (look.extra === 'medalla' && !back) { r(-4, -48 + bob, 2, 9, '#3d6deb'); r(4, -48 + bob, 2, 9, '#3d6deb'); r(-2, -40 + bob, 6, 6, '#ffd23f'); r(0, -38 + bob, 2, 2, '#fff3c4'); }
  arm(-14, step * 3, true);

  // Cabeza
  const hy = bob;
  r(-3, -52 + hy, 6, 4, shade(skin, 0.75));
  const head = (g, c) => { r(-12 - g, -73 - g + hy, 24 + 2 * g, 20 + 2 * g, c); r(-10 - g, -75 - g + hy, 20 + 2 * g, 24 + 2 * g, c); };
  if (look.hair === 2) { r(-17, -82 + hy, 34, 24, hair); r(-14, -86 + hy, 28, 32, hair); r(12, -80 + hy, 5, 20, shade(hair, 0.8)); }
  if (look.hair === 1) b(-14, -72 + hy, 28, 32, hair, 4);
  if (look.hair === 5) { b(-15, -74 + hy, 30, 24, hair, 4); }
  if (look.hair === 3) { r(-6, -88 + hy, 12, 12, hair); r(3, -88 + hy, 3, 12, shade(hair, 0.8)); }
  head(0, skin); r(9, -73 + hy, 3, 20, shade(skin, 0.86));
  if (!back) {
    r(-1, -66 + hy, 3, 5, INK); r(7, -66 + hy, 3, 5, INK); r(-1, -66 + hy, 1, 2, '#fff'); r(7, -66 + hy, 1, 2, '#fff');
    r(1, -59 + hy, 1, 1, shade(skin, 0.5)); r(2, -58 + hy, 5, 2, shade(skin, 0.5)); r(7, -59 + hy, 1, 1, shade(skin, 0.5)); r(-5, -60 + hy, 3, 2, shade(skin, 0.9));
    if (look.face === 'lentes') { for (const x of [-4, 5]) { r(x, -68 + hy, 8, 8, '#d8f3ff'); r(x, -68 + hy, 8, 1, INK); r(x, -61 + hy, 8, 1, INK); r(x, -68 + hy, 1, 8, INK); r(x + 7, -68 + hy, 1, 8, INK); r(x + 3, -65 + hy, 2, 3, INK); } r(-12, -66 + hy, 8, 1, INK); }
    if (look.face === 'antifaz') { r(-12, -68 + hy, 24, 8, '#7b5cd6'); r(-2, -66 + hy, 4, 4, '#fff'); r(6, -66 + hy, 4, 4, '#fff'); r(0, -65 + hy, 2, 3, INK); r(8, -65 + hy, 2, 3, INK); }
  } else if (look.face) r(-12, -66 + hy, 24, look.face === 'antifaz' ? 4 : 1, look.face === 'antifaz' ? '#7b5cd6' : INK);

  // Pelo por delante
  const shaved = look.hair === 4;
  if (back) {
    r(-12, -75 + hy, 24, shaved ? 12 : 21, shaved ? shade(hair, 1.2) : hair);
    if (!shaved) r(8, -73 + hy, 4, 19, shade(hair, 0.8));
    if (look.hair === 1) b(-13, -72 + hy, 26, 32, hair, 4);
    if (look.hair === 2) { r(-16, -82 + hy, 32, 25, hair); r(11, -80 + hy, 5, 21, shade(hair, 0.8)); }
    if (look.hair === 5) b(-14, -74 + hy, 28, 24, hair, 4);
  } else if (shaved) r(-11, -76 + hy, 22, 4, shade(hair, 1.2));
  else {
    r(-12, -78 + hy, 24, 7, hair); r(-13, -75 + hy, 6, look.hair === 0 ? 10 : 15, hair); r(-7, -72 + hy, 8, 3, hair);
    r(-6, -76 + hy, 12, 1, shade(hair, 1.25));
    if (look.hair === 5) { r(-15, -76 + hy, 8, 26, hair); r(2, -72 + hy, 10, 3, hair); }
  }

  // Accesorios de cabeza
  if (look.head === 'cintillo') { r(-13, -72 + hy, 26, 5, '#f26ca7'); r(-13, -70 + hy, 26, 1, '#fff'); }
  if (look.head === 'jockey') { r(-13, -82 + hy, 26, 11, '#3d6deb'); r(-10, -85 + hy, 20, 4, '#3d6deb'); r(8, -82 + hy, 5, 11, '#2c50b4'); if (!back) { r(0, -73 + hy, 20, 3, '#2c50b4'); r(1, -80 + hy, 5, 5, '#ffd23f'); } }
  if (look.head === 'audifonos') { r(-11, -81 + hy, 22, 3, '#2b335c'); r(-15, -78 + hy, 4, 10, '#2b335c'); r(11, -78 + hy, 4, 10, '#2b335c'); r(-17, -70 + hy, 7, 11, '#ff8a3d'); r(11, -70 + hy, 5, 11, '#d96c24'); }
  if (look.head === 'gorro-detective') { r(-13, -84 + hy, 26, 13, '#a8794a'); r(-9, -87 + hy, 18, 4, '#a8794a'); for (let i = -12; i < 12; i += 6) r(i, -84 + hy, 2, 13, '#7d5633'); r(-13, -78 + hy, 26, 1, '#7d5633'); r(-19, -73 + hy, 8, 3, '#7d5633'); r(10, -73 + hy, 10, 3, '#7d5633'); r(-2, -90 + hy, 4, 3, '#7d5633'); }
  if (look.head === 'corona') { r(-12, -83 + hy, 24, 9, '#ffd23f'); for (const x of [-12, -2, 8]) { r(x, -89 + hy, 4, 7, '#ffd23f'); r(x + 1, -90 + hy, 2, 2, '#f26ca7'); } r(-12, -76 + hy, 24, 2, '#d99a13'); }

  if (look.extra === 'capa') {
    if (back) { b(-13, -49 + bob, 26, 36, '#c93f3a', 5); r(-3, -49 + bob, 6, 3, '#ffd23f'); }
    else r(-10, -50 + bob, 20, 3, '#c93f3a');
  }
  return outline(raw);
}
