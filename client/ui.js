// Utilidades de DOM. Todo texto entra como nodo de texto, nunca como HTML.
export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat().filter((x) => x != null && x !== false));
  return node;
}

const SHAPES = {
  c: ['círculo', 'circle', { cx: 10, cy: 10, r: 9, fill: '#e0428a' }],
  s: ['cuadrado', 'rect', { x: 1.5, y: 1.5, width: 17, height: 17, fill: '#2f5ad8' }],
  t: ['triángulo', 'path', { d: 'M10 1 19 18.5H1z', fill: '#e07a1c' }],
};
const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
/** Texto con {c} {s} {t} convertidos en figuras. */
export function rich(text) {
  return text.split(/(\{[cst]\})/).filter(Boolean).map((part) => {
    const s = /^\{[cst]\}$/.test(part) && SHAPES[part[1]];
    if (!s) return part;
    const root = svg('svg', { viewBox: '0 0 20 20', role: 'img', 'aria-label': s[0] });
    root.append(svg(s[1], s[2]));
    return root;
  });
}
