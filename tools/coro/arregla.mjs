// Escribe js/coro/partituras.js: los villancicos del karaoke puestos a cuatro voces para el coro del pueblo.
//   node tools/coro/arregla.mjs [--mira]
// La soprano lleva la melodía de js/karaoke/canciones.js. A partir de ella y de sus acordes se buscan contralto, tenor y bajo: de todas las
// maneras de repartir cada acorde se queda con la serie que menos cuesta (programación dinámica), con las reglas de siempre: voces que no
// se cruzan, saltos cortos, nada de quintas ni octavas seguidas, la sensible que sube, la séptima que baja y la tercera sin doblar.
// --mira no escribe nada: enseña cada frase y lo que incumple.
import { writeFileSync } from 'node:fs';
import { cancion } from '../../js/karaoke/canciones.js';

// tono: cuánto se sube lo escrito para que le venga bien a un coro. escala: sus notas (do = 0) en el tono escrito.
// alto: 'par', la contralto acompaña a la melodía a la tercera o a la sexta · 'coral', se mueve lo justo
// graves: cada cuántas negras vuelven a dar la nota tenores y bajos, contadas desde el primer tiempo fuerte; 0, con cada sílaba
// orden: en qué orden se cantan las frases, para que cada una empiece cerca de donde acaba la anterior
const COMO = {
  noche: { tono: 0, escala: [0, 2, 4, 5, 7, 9, 11], alto: 'par', graves: 3, orden: 'a b c c d e' },
  campana: { tono: 0, escala: [5, 7, 9, 10, 0, 2, 4], alto: 'par', graves: 1, orden: 'a b a b1 c d d1 e f e1 f1' },
  peces: { tono: 7, escala: [2, 4, 5, 7, 9, 10, 0], alto: 'par', graves: 1, orden: 'a b a b1 c c1 d d1' },
  burra: { tono: 0, escala: [7, 9, 11, 0, 2, 4, 6], alto: 'par', graves: 3, orden: 'a b b1 c d d e' },
  nanita: { tono: 2, escala: [2, 4, 5, 7, 9, 10, 0], alto: 'par', graves: 1.5, orden: 'a a1 b b1 c c1 c c1 d d1 e e1' },
  adeste: { tono: 0, escala: [7, 9, 11, 0, 2, 4, 6], alto: 'coral', graves: 0, orden: 'a b b1 c d d1 e' },
};
// Acordes más ricos que los de la guitarra, donde un coro los pide
const ACORDES = {
  adeste: {
    a: 'G:1 G:2 G:1 G:1 D:2 D:2', b: 'G:1 D:1 G:1 C:1 G:2 D:1', b1: 'Em:1 G:1 Em:1 D:1 A7:1 D:1 G:1 D:1 G:1 D:2 A7:2 D:4',
    c: 'G:2 Am:1 G:1 C:2 G:1 D:1 G:1 Em:1 D7:1 Em:1 B7:1 D7:1', d: 'G:1 G:1 D:1 G:1 D:1 G:2 D:1', d1: 'G:1 G:1 D:1 G:1 C:1 G:2 D:1', e: 'G:1 C:1 G:1 D:1 Em:1 D:2 G:1 C:1 G:2 D7:2 G:3',
  },
  noche: { c: 'F:6 C:6', e: 'C:3 G7:3 C:6' },
};

const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, LETRAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const midi = (s) => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1); };
const nombre = (n, bemol) => (bemol ? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] : LETRAS)[n % 12] + (Math.floor(n / 12) - 1);
const num = (s) => (s.includes('/') ? s.split('/').reduce((a, b) => a / b) : +s);
const lee = (txt) => { let d = 1; return txt.trim().split(/\s+/).map((x) => { const [n, l] = x.split(':'); if (l) d = num(l); return { n, d }; }); };
const TIPO = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10] };
const acorde = (s) => { const m = /^([A-G][#b]?)(m7|m|7)?$/.exec(s), r = midi(m[1] + '4') % 12, c = TIPO[m[2] || '']; return { s, raiz: r, clase: c.map((x) => (x + r) % 12), septima: c.length > 3 ? (r + 10) % 12 : null, tercera: (r + c[1]) % 12, quinta: (r + 7) % 12, mayor: c[1] === 4 }; };
const cerca = (a, b) => ((a - b) % 12 + 12) % 12;

const RANGO = { A: [55, 71], T: [48, 66], B: [41, 60] }, COMODO = { A: [58, 68], T: [52, 63], B: [44, 56] };
const fuera = (v, n) => { const [a, b] = COMODO[v]; return n < a ? a - n : n > b ? n - b : 0; };
const PRIMO = { 0: 1, 3: 0, 4: 0, 8: 0, 9: 0 };

// Los momentos de una frase: cada nota de la melodía, con su acorde y si ahí pueden moverse tenores y bajos
function momentos(c, k, f) {
  const [mel, ac] = c.frases[f], A = [], L = []; let t = 0; const comp = c.compas, g = k.graves;
  for (const x of lee((ACORDES[c.id] || {})[f] || ac)) { A.push({ ...acorde(x.n), t, d: x.d }); t += x.d; }
  // Dónde cae el primer tiempo fuerte de la frase: el karaoke las corta por donde respira la letra
  const ini = k.ini[f]; t = 0;
  for (const x of lee(mel)) {
    if (x.n === 'r') { if (L.length) L[L.length - 1].calla = x.d; t += x.d; continue; }
    const a = A.filter((y) => y.t <= t + 1e-6).pop(), en = ini + t, paso = g ? Math.abs(en / g - Math.round(en / g)) < 1e-6 : true, antes = L[L.length - 1];
    // Un acorde que cambia mientras la melodía aguanta se queda para la nota siguiente
    L.push({ t, d: x.d, s: midi(x.n) + k.tono, a: { ...a, raiz: (a.raiz + k.tono) % 12, clase: a.clase.map((y) => (y + k.tono) % 12), septima: a.septima == null ? null : (a.septima + k.tono) % 12, tercera: (a.tercera + k.tono) % 12, quinta: (a.quinta + k.tono) % 12 }, mueve: !antes || paso || antes.a.s !== a.s, fuerte: Math.abs(en / comp - Math.round(en / comp)) < 1e-6, f });
    t += x.d;
  }
  return L;
}
const escalaDe = (k, a) => { const e = new Set(k.escala.map((x) => (x + k.tono) % 12)); for (const p of a.clase) if (!e.has(p)) { e.delete((p + 1) % 12); if (!a.clase.includes((p + 11) % 12) && !e.has((p + 1) % 12)) e.delete((p + 11) % 12); e.add(p); } for (const p of a.clase) e.add(p); return e; };

// Las maneras de cantar un momento: [contralto, tenor, bajo] y lo que cuesta cada una por sí sola
function maneras(m, k) {
  const pc = m.s % 12, suena = m.a.clase.includes(pc), E = escalaDe(k, m.a), R = [], O = { A: [], T: [], B: [] };
  for (const v of ['A', 'T', 'B']) for (let n = RANGO[v][0]; n <= RANGO[v][1]; n++) if (m.a.clase.includes(n % 12)) O[v].push(n);
  const paso = new Set(); // la contralto también puede ir en notas de paso, a la tercera o a la sexta de una melodía de paso
  if (!suena) for (const d of [3, 4, 8, 9]) { const n = m.s - d; if (E.has(((n % 12) + 12) % 12) && n >= RANGO.A[0] && n <= RANGO.A[1]) { paso.add(n); if (!O.A.includes(n)) O.A.push(n); } }
  for (const a of O.A) {
    if (a > m.s || m.s - a > 12) continue; const da = m.s - a;
    for (const t of O.T) {
      if (t > a || a - t > 12) continue;
      for (const b of O.B) {
        if (b > t || t - b > 19) continue; const pcs = [pc, a % 12, t % 12, b % 12], cu = (x) => pcs.filter((y) => y === x).length;
        let q = fuera('A', a) * 1.1 + fuera('T', t) * 0.9 + fuera('B', b) * 0.8;
        if (!cu(m.a.tercera)) q += 9; if (cu(m.a.tercera) > 1) q += m.a.mayor ? (cu(m.a.tercera) - 1) * 3.2 : 0.8; if (!cu(m.a.raiz)) q += 6; if (!cu(m.a.quinta) && !(cu(m.a.raiz) > 1)) q += 1; if (!cu(m.a.quinta)) q += 0.4;
        if (m.a.septima != null) { if (cu(m.a.septima) > 1) q += 8; else if (!cu(m.a.septima)) q += 0.7; }
        if (b % 12 === m.a.raiz) q += 0; else if (b % 12 === m.a.tercera) q += m.fuerte ? 1.6 : 0.8; else if (b % 12 === m.a.quinta) q += m.fuerte ? 5.5 : 3; else q += 4;
        if (da === 0) q += 2.6; if ((da === 1 || da === 2) && m.d >= 1) q += 5; if (a === t) q += 1.3; if (t === b) q += 1.8; if (t - b < 5 && b < 50) q += 1.5;
        if (k.alto === 'par') q += [3, 4].includes(da) ? 0 : [8, 9].includes(da) ? 0.5 : da === 5 ? 1.3 : da < 3 ? 4 : da === 6 ? 1.6 : 1.9; else if (da > 9) q += 0.8;
        if (paso.has(a) && !m.a.clase.includes(a % 12)) q += 0.6;
        R.push({ a, t, b, q });
      }
    }
  }
  R.sort((x, y) => x.q - y.q); return R.slice(0, 260);
}
// Lo que cuesta ir de una a la siguiente
function salto(m, p, n, x, k, corta) {
  let q = 0, seguidas = 0; const V = [[m.s, n.s], [p.a, x.a], [p.t, x.t], [p.b, x.b]], igual = m.a.s === n.a.s;
  if (!n.mueve && (p.t !== x.t || p.b !== x.b)) return Infinity;
  const pesa = corta ? 0.45 : 1;
  const d = V.map(([u, v]) => Math.abs(v - u));
  q += (d[1] > 2 ? (d[1] - 2) * 0.55 : 0) + (d[1] > 7 ? 5 : 0) + (d[2] > 2 ? (d[2] - 2) * 0.75 : 0) + (d[2] > 5 ? 3 : 0) + (d[3] > 5 ? (d[3] - 5) * 0.6 : d[3] * 0.06) + (d[3] === 6 || d[3] > 7 && d[3] !== 12 ? 3.5 : 0);
  if (igual && n.mueve && !n.fuerte && (d[2] || d[3])) q += 0.9;
  if (k.alto === 'par' && d[0] && !d[1] && n.s % 12 !== m.s % 12) q += 0.7; if (!d[0] && d[1]) q += 0.9;
  // Quintas y octavas seguidas, y las que llegan de un salto entre las voces de fuera
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const de = V[i][0] - V[j][0], a = V[i][1] - V[j][1]; if (!d[i] || !d[j]) continue; const mov = Math.sign(V[i][1] - V[i][0]) === Math.sign(V[j][1] - V[j][0]); if (cerca(de, 0) === cerca(a, 0) && [0, 7].includes(cerca(a, 0))) seguidas += 14; else if (mov && !i && j === 3 && d[0] > 2 && [0, 7].includes(cerca(a, 0))) q += 2.2; }
  // Que ninguna voz pase por encima de donde estaba la otra
  for (let i = 0; i < 3; i++) if (V[i + 1][1] > V[i][0] + (i ? 0 : 2)) q += 1.2;
  if (!igual && m.a.mayor && cerca(n.a.raiz, m.a.raiz) === 5) { // de dominante a tónica: la sensible sube y la séptima baja
    for (let i = 1; i < 4; i++) { if (V[i][0] % 12 === m.a.tercera && V[i][1] - V[i][0] !== 1) q += i === 3 ? 4 : V[i][1] - V[i][0] === -4 ? 1.6 : 3.4; if (m.a.septima != null && V[i][0] % 12 === m.a.septima && ![-1, -2].includes(V[i][1] - V[i][0])) q += 3; }
  }
  return q * pesa + seguidas;
}
function busca(L, k, cierra) {
  let antes = null; const filas = L.map((m) => maneras(m, k));
  if (cierra) for (const [i, x] of cierra) filas[i] = filas[i].filter((y) => y.a === x.a && y.t === x.t && y.b === x.b);
  const camino = [];
  for (let i = 0; i < L.length; i++) {
    const fila = filas[i], C = new Float64Array(fila.length), D = new Int32Array(fila.length);
    fila.forEach((x, j) => {
      if (!i) { C[j] = x.q; return; } let mejor = Infinity, de = -1;
      for (let u = 0; u < filas[i - 1].length; u++) { const base = antes[u]; if (base >= mejor) continue; const s = base + salto(L[i - 1], filas[i - 1][u], L[i], x, k, L[i].f !== L[i - 1].f || L[i - 1].calla); if (s < mejor) { mejor = s; de = u; } }
      C[j] = mejor + x.q * (L[i].d < 0.4 ? 0.6 : 1); D[j] = de;
    });
    camino.push(D); antes = C;
  }
  let j = antes.indexOf(Math.min(...antes)); const total = antes[j], R = []; for (let i = L.length - 1; i >= 0; i--) { R.unshift(filas[i][j]); j = camino[i][j]; } return { R, total };
}
function repasa(L, R) { // lo que un maestro de coro señalaría
  const M = []; for (let i = 0; i < L.length; i++) {
    const x = R[i], m = L[i]; if (!(m.s >= x.a && x.a >= x.t && x.t >= x.b)) M.push(`cruce en ${m.f} ${m.t}`); if (!i) continue; const p = R[i - 1], n = L[i - 1];
    const V = [[n.s, m.s], [p.a, x.a], [p.t, x.t], [p.b, x.b]], N = 'SATB'; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const de = cerca(V[a][0] - V[b][0], 0), en = cerca(V[a][1] - V[b][1], 0); if (de === en && [0, 7].includes(en) && V[a][0] !== V[a][1] && V[b][0] !== V[b][1]) M.push(`${en ? 'quintas' : 'octavas'} ${N[a]}${N[b]} en ${m.f} ${m.t}`); }
    V.forEach(([u, v], q) => { if (q && Math.abs(v - u) > (q === 3 ? 12 : 7)) M.push(`salto de ${Math.abs(v - u)} en ${N[q]}, ${m.f} ${m.t}`); });
  }
  return M;
}
// De las notas de cada momento a la voz escrita: las que se repiten sin que toque darlas otra vez van atadas
function escribe(L, R, v, ata, bemol) {
  const S = []; L.forEach((m, i) => { const n = R[i][v], p = S[S.length - 1]; if (p && p.n === n && !p.calla && ata(m, L[i - 1])) p.d += m.d; else S.push({ n, d: m.d }); if (m.calla) { S[S.length - 1].calla = 1; S.push({ r: 1, d: m.calla }); } });
  let d = null; return S.map((x) => { const q = `${x.r ? 'r' : nombre(x.n, bemol)}${x.d === d ? '' : ':' + String(+x.d.toFixed(4)).replace(/^0/, '')}`; d = x.d; return q; }).join(' ');
}
const suma = (txt) => lee(txt).reduce((s, x) => s + x.d, 0);

const mira = process.argv.includes('--mira'), SAL = [];
for (const [id, k] of Object.entries(COMO)) {
  const c = cancion(id); let t = 0; k.ini = {}; // dónde cae cada frase dentro del compás, la primera vez que sale
  for (const l of c.letra.trim().split('\n')) { const m = /^@?(\w+)/.exec(l.trim()); if (!m) continue; if (k.ini[m[1]] == null) k.ini[m[1]] = ((t - (c.entra || 0)) % c.compas + c.compas) % c.compas; t += suma(c.frases[m[1]][0]); }
  const orden = k.orden.split(' '), hechas = {}, L = [], donde = {}; orden.forEach((f) => { const M = momentos(c, k, f); (donde[f] = donde[f] || []).push([L.length, M.length]); L.push(...M); });
  // Primero todo seguido; las frases que salen más de una vez se quedan con la primera, y se vuelve a buscar lo demás alrededor
  let { R } = busca(L, k); const fijo = new Map(); for (const f in donde) for (const [de, n] of donde[f].slice(1)) for (let i = 0; i < n; i++) { fijo.set(donde[f][0][0] + i, R[donde[f][0][0] + i]); fijo.set(de + i, R[donde[f][0][0] + i]); }
  if (fijo.size) R = busca(L, k, fijo).R;
  const bemol = [1, 3, 5, 6, 8, 10].includes((k.escala[0] + k.tono) % 12), fallos = repasa(L, R); const V = {};
  for (const f in donde) {
    const [de, n] = donde[f][0], l = L.slice(de, de + n), r = R.slice(de, de + n), otra = (m) => m.fuerte || !k.graves || m.mueve && Math.abs((k.ini[f] + m.t) / (k.graves * (k.graves < 3 && c.compas === 2 ? 2 : 1)) % 1) < 1e-6;
    V[f] = [escribe(l, r, 'a', () => false, bemol), escribe(l, r, 't', (m) => !otra(m), bemol), escribe(l, r, 'b', (m) => !otra(m), bemol)];
    for (const x of V[f]) if (Math.abs(suma(x) - suma(c.frases[f][0])) > 1e-6) throw new Error(`${id} ${f}: no cuadra`);
    if (mira) { console.log(`\n${id} ${f}  ${c.frases[f][1]}`); console.log('  S', l.map((m) => nombre(m.s, bemol)).join(' ')); ['A', 'T', 'B'].forEach((v, i) => console.log('  ' + v, V[f][i])); }
  }
  console.log(id, fallos.length ? fallos.join(' · ') : 'sin fallos', Object.entries({ S: L.map((m) => m.s), A: R.map((x) => x.a), T: R.map((x) => x.t), B: R.map((x) => x.b) }).map(([v, l]) => `${v} ${nombre(Math.min(...l))}-${nombre(Math.max(...l))}`).join(' '));
  SAL.push(`  ${id}: { tono: ${k.tono}, voces: {\n${Object.entries(V).map(([f, v]) => `    ${f}: [${v.map((x) => `'${x}'`).join(', ')}],`).join('\n')}\n  } },`);
}
if (!mira) writeFileSync(new URL('../../js/coro/partituras.js', import.meta.url), `// Los villancicos del coro del pueblo a cuatro voces. Lo escribe tools/coro/arregla.mjs: no se toca a mano.
// La soprano es la melodía de js/karaoke/canciones.js, subida «tono» semitonos. De cada frase, lo que cantan contraltos, tenores y bajos,
// ya en el tono en que suena, con la misma forma de escribir las notas. Los arreglos son nuestros; las melodías, de dominio público.
export const VOCES = {\n${SAL.join('\n')}\n};\n`);
