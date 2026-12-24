// Las damas chinas, sin pantalla: de dos a cuatro, cada uno en una punta de la estrella. La pantalla está en damaschinas.js.
//   · Hay que llevar todas las fichas propias a la punta de enfrente. Se mueve una por turno: a un hoyo de al lado, o saltando por encima de
//     una sola ficha, de quien sea, al hoyo de detrás; los saltos se encadenan. No se come nada.
//   · Una ficha que ha llegado a su punta de destino ya no sale de ella. En las puntas de los demás se puede saltar, pero no quedarse.
//   · Gana quien llena antes su destino. Si alguien se queda dentro de su casa para estorbar, cuenta como lleno con esa ficha ahí.
//
// Los hoyos se miden en tres ejes que suman cero (x, y, z), como en un panal: z baja por las filas.
export const HOYO = [];
for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) { const y = -x - z; if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) HOYO.push([x, y, z]); }
const EN = new Map(HOYO.map(([x, y], p) => [x * 32 + y, p])), en = (x, y) => EN.get(x * 32 + y) ?? -1;
const DIR = [[1, -1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const LADO = HOYO.map(([x, y]) => DIR.map(([a, b]) => [en(x + a, y + b), en(x + 2 * a, y + 2 * b)]));
// La punta de cada sitio: abajo a la derecha, arriba a la derecha, arriba a la izquierda y abajo a la izquierda. La de enfrente es la meta
const PICO = [[4, -8, 4], [8, -4, -4], [-4, 8, -4], [-8, 4, 4]];
const lejos = (p, [x, y, z]) => { const [a, b, c] = HOYO[p]; return Math.max(Math.abs(a - x), Math.abs(b - y), Math.abs(c - z)); };
const HASTA = PICO.map((_, i) => HOYO.map((_, p) => lejos(p, PICO[(i + 2) % 4]))); // lo que falta hasta el pico de la meta
// En qué punta está cada hoyo: 0 a 3 la de un sitio, 4 las dos que no usa nadie, -1 el centro
const PUNTA = HOYO.map(([x, y, z], p) => { const i = PICO.findIndex((c) => lejos(p, c) < 4); return i >= 0 ? i : Math.abs(z) > 4 ? 4 : -1; });
const casa = (i, n) => HOYO.flatMap((_, p) => (lejos(p, PICO[i]) < (n === 6 ? 3 : 4) ? [p] : []));
const CASAS = { 6: PICO.map((_, i) => casa(i, 6)), 10: PICO.map((_, i) => casa(i, 10)) };

// Adónde puede ir la ficha de p, con el camino: Map(destino → [paradas])
function destinos(b, p, i) {
  const m = new Map(), meta = (i + 2) % 4, dentro = PUNTA[p] === meta;
  const vale = (q) => (dentro ? PUNTA[q] === meta : PUNTA[q] < 0 || PUNTA[q] === i || PUNTA[q] === meta);
  const via = new Map([[p, []]]), cola = [p]; b[p] = -1;
  for (const q of cola) for (const [a, c] of LADO[q]) if (a >= 0 && c >= 0 && b[a] >= 0 && b[c] < 0 && !via.has(c) && !(dentro && PUNTA[c] !== meta)) { via.set(c, [...via.get(q), c]); cola.push(c); if (vale(c)) m.set(c, via.get(c)); }
  b[p] = i;
  for (const [a] of LADO[p]) if (a >= 0 && b[a] < 0 && vale(a)) m.set(a, [a]);
  m.delete(p); return m;
}
const falta = (b, i) => { let n = 0; for (let p = 0; p < b.length; p++) if (b[p] === i) n += HASTA[i][p]; return n; };
const llena = (b, i, n) => { const m = CASAS[n][(i + 2) % 4]; return m.every((p) => b[p] >= 0) && m.some((p) => b[p] === i) && m.filter((p) => b[p] !== i).every((p) => b[p] === (i + 2) % 4); };
const NIVEL = [null, { ruido: 5 }, { ruido: 1.6 }, { ruido: .5, dos: 8 }, { ruido: .2, dos: 14, otro: .35 }, { ruido: .05, dos: 20, tres: 5, otro: .5 }];

// Lo que se gana con una jugada: avanzar vale, y más si es la ficha que va la última
function lista(b, i) {
  const l = [], H = HASTA[i], F = b.flatMap((v, p) => (v === i ? [p] : [])), max = Math.max(...F.map((p) => H[p])), meta = (i + 2) % 4;
  for (const p of F) for (const [q, via] of destinos(b, p, i)) { let n = H[p] - H[q]; if (n > 0) n += (H[p] >= max - 1 ? .9 : 0) + H[p] * .04; if (PUNTA[q] === meta && PUNTA[p] !== meta) n += .6; l.push({ p, q, via, n }); }
  return l.sort((x, y) => y.n - x.n);
}
const con = (b, j, i, f) => { b[j.p] = -1; b[j.q] = i; const r = f(); b[j.q] = -1; b[j.p] = i; return r; };
function elige(b, i, juegan, { ruido, dos, tres, otro }) {
  let l = lista(b, i); if (!l.length) return null;
  const sigue = (k) => { const m = lista(b, i); if (!m.length) return 0; if (!k) return m[0].n; let r = -Infinity; for (const j of m.slice(0, tres)) r = Math.max(r, j.n + .8 * con(b, j, i, () => sigue(0))); return r; };
  const rivales = juegan.filter((j) => j !== i), mejorDe = () => Math.max(...rivales.map((j) => lista(b, j)[0]?.n || 0));
  if (dos) l = l.slice(0, dos).map((j) => ({ ...j, n: j.n + con(b, j, i, () => .8 * sigue(tres ? 1 : 0) - (otro ? otro * mejorDe() : 0)) }));
  let m = null, mv = -Infinity; for (const j of l) { const v = j.n + (Math.random() - Math.random()) * ruido; if (v > mv) { mv = v; m = j; } }
  return m;
}

export const reglas = {
  id: 'damaschinas', sv: 1,
  // b: de quién es la ficha de cada hoyo, o -1 · turnos: jugadas hechas entre todos
  crea({ opts }) { const n = opts.n === 6 ? 6 : 10, b = Array(HOYO.length).fill(-1); for (const i of opts.juegan) for (const p of CASAS[n][i]) b[p] = i; return { b, n, juegan: opts.juegan, va: opts.primero, turnos: 0, gana: null, pasos: [] }; },
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas(e) { if (e.gana !== null) return []; const b = e.b.slice(); return b.flatMap((v, p) => (v === e.va ? [...destinos(b, p, v).keys()].map((q) => ({ t: 'mueve', p, q })) : [])); },
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'mueve' || e0.b[j.p] !== e0.va) return null;
    const b = e0.b.slice(), via = destinos(b, j.p, e0.va).get(j.q); if (!via) return null;
    b[j.p] = -1; b[j.q] = e0.va; const e = { ...e0, b, turnos: e0.turnos + 1, pasos: [['va', j.p, via]] };
    if (llena(b, e0.va, e.n)) { e.gana = e0.va; return e; }
    let k = e.juegan.indexOf(e0.va); for (let i = 0; i < e.juegan.length; i++) { k = (k + 1) % e.juegan.length; e.va = e.juegan[k]; if (reglas.jugadas(e).length) break; }
    // Si no se acaba nunca, gana quien esté más cerca
    if (e.turnos >= 220 * e.juegan.length) e.gana = e.juegan.slice().sort((x, y) => falta(b, x) - falta(b, y))[0];
    return e;
  },
  llegadas: (e, i) => CASAS[e.n][(i + 2) % 4].filter((p) => e.b[p] === i).length,
  fin(e) {
    if (e.gana === null) return null;
    const l = e.juegan.filter((i) => i !== e.gana).sort((x, y) => falta(e.b, x) - falta(e.b, y)), orden = [[e.gana]];
    for (const i of l) { const u = orden[orden.length - 1][0]; if (u !== e.gana && falta(e.b, u) === falta(e.b, i)) orden[orden.length - 1].push(i); else orden.push([i]); }
    const m = falta(CASAS[e.n][0].reduce((b, p) => { b[p] = 0; return b; }, Array(HOYO.length).fill(-1)), 0);
    return { orden, puntos: Object.fromEntries(e.juegan.map((i) => [i, i === e.gana ? 1 : Math.max(0, .85 * (1 - falta(e.b, i) / m))])), detalle: Object.fromEntries(e.juegan.map((i) => [i, `${i === e.gana ? e.n : reglas.llegadas(e, i)} de ${e.n}`])) };
  },
  piensa(e, lv) { const j = elige(e.b.slice(), e.va, e.juegan, NIVEL[lv]); return { t: 'mueve', p: j.p, q: j.q }; },
};
