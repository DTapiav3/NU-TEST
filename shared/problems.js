// Generadores de ejercicios. Cada uno devuelve el problema completo (con respuesta);
// el servidor sólo envía al cliente lo que entrega `publicView`.
// Marcadores {c} {s} {t}: círculo, cuadrado y triángulo; el cliente los dibuja.

export const SKILLS = {
  ecuaciones: 'Ecuaciones',
  calculo: 'Cálculo mental',
  secuencias: 'Secuencias',
  barra: 'Descomposición',
  sistemas: 'Sistemas',
  proporciones: 'Proporciones',
  deduccion: 'Deducción',
};
export const MAX_LEVEL = 5;

const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, list) => list[int(r, 0, list.length - 1)];
const shuffle = (r, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const n = (v) => (v < 0 ? `−${-v}` : `${v}`);
const plus = (v) => (v < 0 ? `− ${-v}` : `+ ${v}`);
const cx = (a) => (a === 1 ? 'x' : `${n(a)}x`);
const number = (lines, answer, hint, solution) => ({ kind: 'number', lines, answer, hint, solution });

function ecuaciones(r, level) {
  if (level === 1) {
    const x = int(r, 1, 12), a = int(r, 2, 15);
    return r() < 0.5
      ? number([`x + ${a} = ${x + a}`], x, `Resta ${a} a ambos lados.`, `x = ${x + a} − ${a} = ${x}`)
      : number([`x − ${a} = ${n(x - a)}`], x, `Suma ${a} a ambos lados.`, `x = ${n(x - a)} + ${a} = ${x}`);
  }
  if (level === 2) {
    const x = int(r, 2, 10), a = int(r, 2, 6), b = int(r, 1, 12);
    return number([`${a}x + ${b} = ${a * x + b}`], x, `Primero resta ${b}; después divide por ${a}.`,
      `${a}x = ${a * x}, entonces x = ${a * x} ÷ ${a} = ${x}`);
  }
  if (level === 3) {
    const a = int(r, 2, 8), b = int(r, 2, 15);
    if (r() < 0.5) {
      const q = int(r, 2, 9);
      return number([`x ÷ ${a} + ${b} = ${q + b}`], a * q, `Resta ${b} y luego multiplica por ${a}.`,
        `x ÷ ${a} = ${q}, entonces x = ${q} × ${a} = ${a * q}`);
    }
    const x = int(r, -8, 10) || 3;
    return number([`${a}x − ${b} = ${n(a * x - b)}`], x, `Suma ${b} a ambos lados; el resultado puede ser negativo.`,
      `${a}x = ${n(a * x)}, entonces x = ${n(x)}`);
  }
  const x = int(r, -6, 9) || 4, c = int(r, 1, 4), a = c + int(r, 1, 4);
  if (level === 4) {
    const b = int(r, 1, 12), d = (a - c) * x + b;
    return number([`${cx(a)} + ${b} = ${cx(c)} ${plus(d)}`], x, `Resta ${cx(c)} a ambos lados para juntar las x.`,
      `${cx(a - c)} = ${n(d - b)}, entonces x = ${n(x)}`);
  }
  const b = int(r, -6, 6) || 2, d = a * (x + b) - c * x;
  return number([`${a}(x ${plus(b)}) = ${cx(c)} ${plus(d)}`], x, `Reparte el ${a} dentro del paréntesis.`,
    `${cx(a)} ${plus(a * b)} = ${cx(c)} ${plus(d)}; ${cx(a - c)} = ${n(d - a * b)}, entonces x = ${n(x)}`);
}

function calculo(r, level) {
  if (level === 1) {
    const a = int(r, 11, 60), b = int(r, 5, 39);
    if (r() < 0.5) return number([`${a} + ${b}`], a + b, 'Suma primero las decenas.', `${a} + ${b} = ${a + b}`);
    return number([`${a + b} − ${b}`], a, `Piensa cuánto le falta a ${b} para llegar a ${a + b}.`, `${a + b} − ${b} = ${a}`);
  }
  if (level === 2) {
    const a = int(r, 3, 9), b = int(r, 4, 12);
    return number([`${a} × ${b}`], a * b, `Parte de ${a} × ${b - 1} y suma ${a}.`, `${a} × ${b} = ${a * b}`);
  }
  if (level === 3) {
    const a = int(r, 3, 9), b = int(r, 3, 9), c = int(r, 5, 30);
    return number([`${c} + ${a} × ${b}`], c + a * b, 'La multiplicación va antes que la suma.', `${c} + ${a * b} = ${c + a * b}`);
  }
  if (level === 4) {
    const a = int(r, 12, 39), b = int(r, 3, 9), t = Math.floor(a / 10) * 10;
    return number([`${a} × ${b}`], a * b, `Separa ${a} en ${t} + ${a - t}.`, `${t * b} + ${(a - t) * b} = ${a * b}`);
  }
  const a = int(r, 6, 15), b = int(r, 4, 9), c = int(r, 2, 9), d = int(r, 2, 9);
  return number([`${a} × ${b} − ${c} × ${d}`], a * b - c * d, 'Resuelve las dos multiplicaciones y después resta.',
    `${a * b} − ${c * d} = ${n(a * b - c * d)}`);
}

function secuencias(r, level) {
  let seq, hint, rule;
  if (level === 1) {
    const a = int(r, 1, 12), d = int(r, 2, 9);
    seq = Array.from({ length: 6 }, (_, i) => a + i * d);
    hint = 'Mira cuánto crece de un número al siguiente.'; rule = `Suma ${d} cada vez`;
  } else if (level === 2) {
    const d = int(r, 3, 12), a = int(r, 5, 20) + 5 * d;
    seq = Array.from({ length: 6 }, (_, i) => a - i * d);
    hint = 'Va bajando siempre lo mismo.'; rule = `Resta ${d} cada vez`;
  } else if (level === 3) {
    const a = int(r, 1, 5), q = int(r, 2, 3);
    seq = Array.from({ length: 6 }, (_, i) => a * q ** i);
    hint = 'No suma: multiplica.'; rule = `Multiplica por ${q} cada vez`;
  } else if (level === 4) {
    const a = int(r, 1, 10), d = int(r, 1, 5), k = int(r, 1, 3);
    seq = [a];
    for (let i = 0; i < 5; i++) seq.push(seq[i] + d + i * k);
    hint = 'Anota las diferencias: ellas también siguen una regla.'; rule = `La diferencia crece de ${k} en ${k}`;
  } else {
    seq = [int(r, 1, 5), int(r, 2, 8)];
    while (seq.length < 7) seq.push(seq.at(-1) + seq.at(-2));
    hint = 'Fíjate en los dos números anteriores.'; rule = 'Cada número es la suma de los dos anteriores';
  }
  const answer = seq.pop();
  return number([`${seq.join(', ')}, ?`], answer, hint, `${rule}: sigue ${answer}`);
}

function barra(r, level) {
  const size = Math.min(7, 3 + level), max = 6 + level * 3;
  for (;;) {
    const plates = Array.from({ length: size }, () => int(r, 1, max));
    const chosen = shuffle(r, plates.map((_, i) => i)).slice(0, level < 3 ? 2 : 3);
    const target = chosen.reduce((s, i) => s + plates[i], 0);
    if (plates.includes(target) || plates.reduce((a, b) => a + b) === target) continue;
    let left = `${target} kg`;
    if (level >= 3) {
      const a = int(r, 2, 4), b = Math.floor((target - 1) / a);
      left = `${a} × ${b} + ${target - a * b} kg`;
    }
    return {
      kind: 'plates', lines: ['Equilibra la barra'], left, target, plates, answer: chosen,
      hint: `Necesitas sumar ${target} kg. Empieza por un disco grande.`,
      solution: `${chosen.map((i) => plates[i]).join(' + ')} = ${target}`,
    };
  }
}

function sistemas(r, level) {
  const c = int(r, 2, 6 + level), s = int(r, 1, 6 + level), t = int(r, 2, 6 + level);
  if (level === 1) return number([`{c} + {c} = ${2 * c}`, `{c} + {s} = ${c + s}`, '{s} = ?'], s,
    'La primera línea te dice cuánto vale {c}.', `{c} = ${c}, entonces {s} = ${c + s} − ${c} = ${s}`);
  if (level === 2) return number([`{c} + {c} + {c} = ${3 * c}`, `{c} + {s} + {s} = ${c + 2 * s}`, '{s} = ?'], s,
    'Divide la primera línea en tres partes iguales.', `{c} = ${c}; {s} + {s} = ${2 * s}, entonces {s} = ${s}`);
  if (level === 3) return number([`{c} + {s} = ${c + s}`, `{c} − {s} = ${n(c - s)}`, '{c} = ?'], c,
    'Suma las dos líneas: los {s} se cancelan.', `{c} + {c} = ${2 * c}, entonces {c} = ${c}`);
  if (level === 4) return number([`{c} + {c} + {s} = ${2 * c + s}`, `{c} + {s} + {s} = ${c + 2 * s}`, '{c} + {s} = ?'], c + s,
    'Suma las dos líneas y mira cuántos hay de cada figura.', `Tres {c} y tres {s} suman ${3 * (c + s)}, entonces {c} + {s} = ${c + s}`);
  return number([`{c} + {s} = ${c + s}`, `{s} + {t} = ${s + t}`, `{c} + {t} = ${c + t}`, '{c} = ?'], c,
    'Si sumas las tres líneas, cada figura aparece dos veces.',
    `{c} + {s} + {t} = ${c + s + t}; quita {s} + {t} = ${s + t} y queda {c} = ${c}`);
}

function proporciones(r, level) {
  if (level === 1) {
    const u = int(r, 2, 9), a = int(r, 2, 5), b = a + int(r, 1, 4);
    return number([`${a} pesas iguales suman ${a * u} kg.`, `¿Cuántos kg suman ${b}?`], b * u, 'Calcula primero cuánto pesa una.',
      `Cada una pesa ${u} kg; ${b} × ${u} = ${b * u}`);
  }
  if (level === 2) {
    const p = pick(r, [10, 20, 25, 50]), k = 100 / p, v = int(r, 2, 15);
    return number([`¿Cuánto es el ${p}% de ${k * v}?`], v, `${p}% es una de ${k} partes iguales.`, `${k * v} ÷ ${k} = ${v}`);
  }
  if (level === 3) {
    const [a, b] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [5, 6], [3, 8]]), v = int(r, 2, 12);
    return number([`¿Cuánto es ${a}/${b} de ${b * v}?`], a * v, `Divide en ${b} partes y toma ${a}.`, `${b * v} ÷ ${b} = ${v}; ${v} × ${a} = ${a * v}`);
  }
  if (level === 4) {
    const p = pick(r, [10, 20, 30, 40]), v = int(r, 2, 12) * 10, off = (v * p) / 100;
    return number([`Levantabas ${v} kg y bajas la carga un ${p}%.`, '¿Cuántos kg levantas ahora?'], v - off,
      `Calcula el ${p}% y réstalo.`, `${v} − ${off} = ${v - off}`);
  }
  const [a, b] = pick(r, [[1, 2], [2, 3], [1, 4], [3, 4], [3, 5]]), v = int(r, 2, 9);
  return number([`Por cada ${a} ${a === 1 ? 'minuto' : 'minutos'} de carrera descansas ${b}.`, `La sesión dura ${(a + b) * v} minutos.`, '¿Cuántos minutos corres?'],
    a * v, `Cada ciclo dura ${a + b} minutos.`, `${(a + b) * v} ÷ ${a + b} = ${v} ciclos; ${v} × ${a} = ${a * v}`);
}

const permutations = (list) => (list.length < 2 ? [list]
  : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p])));

function deduccion(r, level) {
  const size = level < 3 ? 3 : level < 5 ? 4 : 5;
  const names = shuffle(r, ['Ana', 'Beto', 'Caro', 'Dani', 'Elsa', 'Fito', 'Gabi']).slice(0, size);
  const order = shuffle(r, names);
  const clues = [];
  for (const a of names) {
    const i = order.indexOf(a);
    if (i > 0) clues.push({ text: `${a} no llegó en primer lugar.`, ok: (o) => o[0] !== a });
    if (i < size - 1) clues.push({ text: `${a} no llegó en último lugar.`, ok: (o) => o.at(-1) !== a });
    for (const b of names) {
      const j = order.indexOf(b);
      if (i < j) clues.push({ text: `${a} llegó antes que ${b}.`, ok: (o) => o.indexOf(a) < o.indexOf(b) });
      if (level > 1 && i === j + 1) clues.push({ text: `${a} llegó justo después de ${b}.`, ok: (o) => o.indexOf(a) === o.indexOf(b) + 1 });
    }
  }
  const all = permutations(names);
  const unique = (set) => all.filter((o) => set.every((c) => c.ok(o))).length === 1;
  let used = shuffle(r, clues);
  for (const clue of [...used]) { // quita toda pista que no haga falta
    const rest = used.filter((c) => c !== clue);
    if (unique(rest)) used = rest;
  }
  const at = pick(r, [0, size - 1, 1]);
  const place = at === 0 ? 'en primer lugar' : at === size - 1 ? 'en último lugar' : 'en segundo lugar';
  return {
    kind: 'choice', lines: [...used.map((c) => c.text), `¿Quién llegó ${place}?`], options: names,
    answer: names.indexOf(order[at]), solution: `El orden fue ${order.join(', ')}.`,
  };
}

const GENERATORS = { ecuaciones, calculo, secuencias, barra, sistemas, proporciones, deduccion };

export function makeProblem(skill, level, random = Math.random) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  return { skill, level: lv, ...GENERATORS[skill](random, lv) };
}

export function checkAnswer(p, value) {
  if (p.kind === 'plates') {
    if (!Array.isArray(value) || value.length > p.plates.length || new Set(value).size !== value.length) return false;
    if (!value.every((i) => Number.isInteger(i) && i >= 0 && i < p.plates.length)) return false;
    return value.reduce((s, i) => s + p.plates[i], 0) === p.target;
  }
  return Number.isInteger(value) && value === p.answer;
}

export function publicView(p) {
  const { skill, level, kind, lines, options, plates, left } = p;
  return { skill, level, kind, lines, options, plates, left };
}
