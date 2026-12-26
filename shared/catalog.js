// Apariencia libre y premios. Los premios se ganan resolviendo: `need` es la habilidad
// ('total' = todas) y `count` cuántos ejercicios resueltos hacen falta.
export const SKINS = ['#ffdbb8', '#f0bd8f', '#d3956a', '#a86b45', '#7a4a30', '#543224'];
export const HAIR_COLORS = ['#2a1d2e', '#5b3522', '#a8602c', '#e8b84a', '#c93f3a', '#8d93a6', '#3d6deb', '#f26ca7'];
export const HAIRS = ['Corto', 'Largo', 'Afro', 'Moño', 'Rapado', 'Melena'];
export const COLORS = ['#f26ca7', '#3d6deb', '#ffd23f', '#2f9e83', '#f4f6fb', '#7b5cd6', '#ff8a3d', '#2b335c'];

export const SLOTS = { head: 'Cabeza', face: 'Cara', top: 'Polera', pants: 'Pantalón', shoes: 'Zapatillas', extra: 'Accesorio' };

const wear = (id, name, slot, need, count) => ({ id, name, slot, need, count, type: 'wear' });
const furni = (id, name, need, count, flat = false) => ({ id, name, need, count, flat, type: 'furni' });

export const ITEMS = [
  wear('cintillo', 'Cintillo', 'head', 'ecuaciones', 3),
  furni('colchoneta', 'Colchoneta', 'ecuaciones', 6, true),
  wear('polera-x', 'Polera Equis', 'top', 'ecuaciones', 10),
  furni('alfombra', 'Alfombra Equis', 'ecuaciones', 20, true),
  wear('jockey', 'Jockey', 'head', 'calculo', 5),
  furni('lampara', 'Lámpara', 'calculo', 10),
  wear('zapatillas-neon', 'Zapatillas neón', 'shoes', 'calculo', 15),
  wear('calzas-rayo', 'Calzas rayo', 'pants', 'calculo', 30),
  wear('audifonos', 'Audífonos', 'head', 'secuencias', 5),
  furni('pizarra', 'Pizarra', 'secuencias', 10),
  wear('polera-rayas', 'Polera a rayas', 'top', 'secuencias', 15),
  wear('cinturon', 'Cinturón de fuerza', 'extra', 'barra', 5),
  furni('mancuernas', 'Rack de mancuernas', 'barra', 10),
  wear('musculosa', 'Musculosa', 'top', 'barra', 15),
  wear('lentes', 'Lentes', 'face', 'sistemas', 5),
  furni('casillero', 'Casillero', 'sistemas', 10),
  wear('capa', 'Capa', 'extra', 'sistemas', 15),
  wear('munequeras', 'Muñequeras', 'extra', 'proporciones', 5),
  furni('pelota', 'Pelota de pilates', 'proporciones', 10),
  wear('buzo-dorado', 'Buzo dorado', 'pants', 'proporciones', 15),
  wear('gorro-detective', 'Gorro de detective', 'head', 'deduccion', 5),
  furni('ajedrez', 'Mesa de ajedrez', 'deduccion', 10),
  wear('antifaz', 'Antifaz', 'face', 'deduccion', 15),
  furni('planta', 'Planta', 'total', 12),
  furni('banca', 'Banca', 'total', 25),
  furni('agua', 'Dispensador de agua', 'total', 40),
  wear('medalla', 'Medalla', 'extra', 'total', 60),
  furni('trofeo', 'Trofeo', 'total', 100),
  wear('corona', 'Corona', 'head', 'total', 150),
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const DEFAULT_LOOK = {
  skin: 1, hair: 0, hairColor: 0, topColor: 0, pantsColor: 7, shoesColor: 4,
  head: null, face: null, top: null, pants: null, shoes: null, extra: null,
};
const RANGES = { skin: SKINS, hair: HAIRS, hairColor: HAIR_COLORS, topColor: COLORS, pantsColor: COLORS, shoesColor: COLORS };

/** Devuelve una apariencia válida: descarta valores fuera de rango y prendas no ganadas. */
export function cleanLook(look, owned = []) {
  const out = { ...DEFAULT_LOOK };
  if (!look || typeof look !== 'object') return out;
  for (const [key, list] of Object.entries(RANGES)) {
    if (Number.isInteger(look[key]) && look[key] >= 0 && look[key] < list.length) out[key] = look[key];
  }
  for (const slot of Object.keys(SLOTS)) {
    const id = look[slot];
    if (typeof id === 'string' && owned.includes(id) && ITEM[id]?.slot === slot) out[slot] = id;
  }
  return out;
}

export const countFor = (counts, need) => (need === 'total'
  ? Object.values(counts).reduce((a, b) => a + b, 0) : counts[need] || 0);

export const PHRASES = ['¡Hola!', '¡Buena serie!', '¡Casi!', '¡Vamos que se puede!', '¿Cómo la resolviste?',
  '¿Vamos a otra sala?', 'Necesito agua', '¡Nos vemos!'];
