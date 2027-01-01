// Inventa los ejercicios que no se acaban: escalas, melodías cantables y ritmos, con la dificultad que se pida
import { rnd, pick, shuffle, clamp } from '../util.js';
import { puesto, enPuesto, midi, parte } from './pauta.js';
import { armadura, notas } from './grabado.js';
import { frase as delBanco } from './frases.js';

const TON = { M: { '-7': 'Cb', '-6': 'Gb', '-5': 'Db', '-4': 'Ab', '-3': 'Eb', '-2': 'Bb', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#' }, m: { '-7': 'Ab', '-6': 'Eb', '-5': 'Bb', '-4': 'F', '-3': 'C', '-2': 'G', '-1': 'D', 0: 'A', 1: 'E', 2: 'B', 3: 'F#', 4: 'C#', 5: 'G#', 6: 'D#', 7: 'A#' } };
export const tonica = (arm, modo = 'M') => TON[modo][arm];
const NOM = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
export const decir = (l) => NOM[l[0]] + (l[1] === '#' ? '♯' : l[1] === 'b' ? '♭' : '');
export const tono = (arm, modo = 'M') => `${decir(tonica(arm, modo))} ${modo === 'M' ? 'mayor' : 'menor'}`;
// La nota de ese puesto con la armadura puesta
export const conArm = (n, arm) => { const p = enPuesto(n), a = armadura(arm)[p[0]] || ''; return p[0] + a + p.slice(1); };
export const sube = (p) => { const [l, a, o] = parte(p); return a === 'b' ? l + o : a === '#' ? null : l + '#' + o; }; // medio tono, sin cambiar de línea
// El acorde de la tónica: fundamental, tercera y quinta, hacia el centro de la voz
export function triada(arm, modo = 'M', desde = 'A3') {
  const t = tonica(arm, modo); let k = puesto(desde); while (enPuesto(k)[0] !== t[0]) k++;
  return [0, 2, 4].map((d) => conArm(k + d, arm));
}
export const GRADOS = ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º', '7.º'];

// ---- Ritmos: lo que puede llevar cada compás, de menos a más difícil ----
export const CELDAS = {
  '4/4': [['q q q q', 'h h', 'q q h', 'h q q'], ['q q e e q', 'e e q q q', 'h e e q', 'q e e h', 'e e e e h'], ['h. q', 'q. e h', 'q. e q q', 'h q. e', 'q q q. e'], ['q r q q', 'q q q r', 'h q r', 'r:q q h', 'q r h'], ['s s s s q q q', 'q s s s s h', 'e s s q h', 's s e q q q'], ['r:e e q r:e e q', 'q r:e e h', 'r:e e e e h', 'q q r:e e q'], ['e. s q h', 'q e. s q q', 'e. s e. s h', 'h e. s q'], ['e q e h', 'q h q', 'e q e q q', 'q e3 e3 e3 h', 'e3 e3 e3 q q q', 'e q q q e']],
  '3/4': [['q q q', 'h q', 'q h', 'h.'], ['q e e q', 'e e q q', 'q q e e', 'h e e'], ['q. e q', 'h.', 'q q. e'], ['r:q q q', 'q q r', 'h r:q'], ['s s s s q q', 'q e s s q'], ['q r:e e q', 'r:e e q q'], ['e. s q q', 'q e. s q'], ['e q e q', 'e3 e3 e3 q q', 'q e q e']],
  '2/4': [['q q', 'h'], ['e e q', 'q e e', 'e e e e'], ['q. e', 'h'], ['q r', 'r:q q'], ['s s s s q', 'e s s q', 's s e q'], ['r:e e q', 'q r:e e'], ['e. s q', 'q e. s'], ['e q e', 'e3 e3 e3 q']],
  '6/8': [['q. q.', 'h.'], ['e e e q.', 'q. e e e', 'q e q.'], ['q e q e', 'e e e q e'], ['q. q r:e', 'q r:e q.'], ['e. s e q.', 'q e e. s e'], ['r:e e e q.', 'q. r:e e e'], ['e. s e e. s e', 'e e e e. s e'], ['s s s s s s q.', 'q s s e e e']],
  '2/2': [['h h', 'w'], ['q q h', 'h q q', 'q q q q'], ['h. q'], ['h r:h', 'r:h h'], ['q q e e q'], ['q r:q h'], ['q. e h', 'h q. e'], ['q h q', 'h q. e']],
  '3/8': [['q.'], ['e e e', 'q e'], ['q e', 'e q'], ['q r:e', 'r:e e e'], ['e. s e', 's s e e'], ['e s s e'], ['e. s e'], ['s s s s s s']],
  '5/4': [['h. h', 'q q q h'], ['q q q q q', 'q e e q h'], ['q. e q h'], ['h. q r'], ['q q q e e q'], ['h q h'], ['h. q. e'], ['q q q q. e']],
};
export const FINAL = { '4/4': ['w', 'h h', 'q q h', 'h.'], '3/4': ['h.', 'q q q', 'h.'], '2/4': ['h', 'q q'], '6/8': ['h.', 'q. q.'], '2/2': ['w', 'h h'], '3/8': ['q.'], '5/4': ['h. h', 'h h.'] };
// Un compás tras otro: lista de listas de figuras. nivel: el que se practica; los de debajo salen también, menos
export function celdas(compas, nivel, n, final = true) {
  const C = CELDAS[compas.join('/')], out = []; let antes = '';
  for (let i = 0; i < n; i++) {
    if (final && i === n - 1) { out.push(pick(FINAL[compas.join('/')].filter((x) => x !== 'h.' || compas[0] !== 4)).split(' ')); break; }
    let c; do { const k = i === 0 || Math.random() < 0.62 ? nivel : 1 + rnd(nivel); c = pick(C[clamp(k, 1, 8) - 1]); } while (c === antes && C[nivel - 1].length > 1); antes = c; out.push(c.split(' '));
  }
  return out;
}
const fig = (x) => (x[0] === 'r' ? { r: x.split(':')[1] || 'q' } : { p: 'B4', f: x });
export function ritmo({ compas = [4, 4], nivel = 1, compases = 2, final = true }) {
  const l = []; celdas(compas, nivel, compases, final).forEach((c, i) => { if (i) l.push({ barra: '|' }); c.forEach((x) => l.push(fig(x))); }); return l;
}

// ---- Melodías que se pueden cantar ----
// arm y modo: el tono. de y a: de qué nota a qué nota. ritmo: nivel del ritmo. salto: el mayor intervalo (2 = solo pasos).
// quiero: el intervalo que tiene que salir. acorde: los saltos, solo entre notas del acorde de tónica. rep: si puede repetir nota
export function melodia({ arm = 0, modo = 'M', de = 'A3', a = 'C5', compas = [4, 4], compases = 2, ritmo: nr = 1, salto = 2, quiero = 0, acorde = false, rep = true, menor = 'melodica' } = {}) {
  const T = tonica(arm, modo)[0], A = puesto(de), Z = puesto(a), grado = (k) => ((puesto(enPuesto(k)) - puesto(T + '4')) % 7 + 7) % 7;
  let mejor = null;
  for (let v = 0; v < 600; v++) {
    const cs = celdas(compas, nr, compases), n = cs.flat().filter((x) => x[0] !== 'r').length;
    if (n < 3 && v < 500) continue; // con una o dos notas no hay melodía
    const ini = []; for (let k = A; k <= Z; k++) if ([0, 2, 4].includes(grado(k))) ini.push(k);
    let k = pick(ini), l = [k], saltos = 0, antes = 0;
    for (let i = 1; i < n; i++) {
      let d; const w = Math.random();
      if (Math.abs(antes) >= 3) d = -Math.sign(antes) * (w < 0.85 ? 1 : 2);
      else if (salto > 2 && w < 0.34) { d = (1 + rnd(salto - 1)) * (Math.random() < 0.5 ? 1 : -1); if (acorde && Math.abs(d) > 1 && !([0, 2, 4].includes(grado(k)) && [0, 2, 4].includes(grado(k + d)))) d = Math.sign(d); }
      else if (rep && w > 0.93) d = 0; else d = antes && Math.random() < 0.66 ? Math.sign(antes) : Math.random() < 0.5 ? 1 : -1;
      if (k + d < A || k + d > Z) d = -d; if (k + d < A || k + d > Z) d = 0; if (d === 0 && antes === 0) d = k > (A + Z) / 2 ? -1 : 1;
      k += d; antes = d; l.push(k); if (Math.abs(d) >= 2) saltos++;
    }
    const pe = l[n - 2], fin = l[n - 1], malo = (grado(fin) !== 0 ? 5 : 0) + (n > 2 && Math.abs(pe - fin) !== 1 && !(salto >= 4 && grado(pe) === 4) ? 2 : 0) + (Math.max(...l) - Math.min(...l) < Math.min(3, Z - A) ? 2 : 0) + (quiero && !l.some((x, i) => i && Math.abs(x - l[i - 1]) === quiero - 1) ? 4 : 0) + (saltos > Math.ceil(n / 3) ? 2 : 0) + (l.some((x, i) => i > 2 && x === l[i - 2] && l[i - 1] === l[i - 3]) ? 1 : 0);
    // Nada de tritonos ni séptimas a palo seco
    const raro = l.some((x, i) => { if (!i) return false; const s = Math.abs(midi(conArm(x, arm)) - midi(conArm(l[i - 1], arm))); return s === 6 || s === 10 || s === 11; }) ? 3 : 0;
    if (!mejor || malo + raro < mejor[0]) mejor = [malo + raro, l, cs]; if (!mejor[0]) break;
  }
  const [, l, cs] = mejor, ps = l.map((k) => conArm(k, arm));
  if (modo === 'm' && menor !== 'natural') l.forEach((k, i) => { // la sensible: al ir hacia la tónica, el séptimo grado sube medio tono (y el sexto que lleva a él)
    if (grado(k) === 6 && l[i + 1] === k + 1) { const q = sube(ps[i]); if (q) { ps[i] = q; if (menor === 'melodica' && l[i - 1] === k - 1) { const r = sube(ps[i - 1]); if (r) ps[i - 1] = r; } } }
  });
  const out = []; let j = 0; cs.forEach((c, i) => { if (i) out.push({ barra: '|' }); c.forEach((x) => { const o = fig(x); if (o.p) o.p = ps[j++]; out.push(o); }); });
  return out;
}
// Cambia una nota por otra cercana, para el ejercicio de cazar la que no es: devuelve [frase cambiada, cuál]
export function cambia(l0, arm = 0) {
  const l = notas(l0), c = l.map((n, i) => i).filter((i) => l[i].p && !l[i].une && !(l[i - 1] && l[i - 1].une)); c.shift(); const i = pick(c), k = puesto(l[i].p), op = shuffle([-2, -1, 1, 2]).find((d) => { const q = conArm(k + d, arm); return Math.abs(midi(q) - midi(l[i].p)) >= 2 && k + d >= -5 && k + d <= 9; });
  return [l.map((n, j) => (j === i ? { ...n, p: conArm(k + op, arm) } : n)), i];
}

// ---- Intervalos ----
export const NUMERO = ['', 'unísono', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'];
const SEMIS = [0, 0, 2, 4, 5, 7, 9, 11, 12], JUSTOS = [1, 4, 5, 8], CLASE = { m: 'menor', M: 'mayor', J: 'justa', A: 'aumentada', d: 'disminuida' };
const semis = (c) => SEMIS[+c[0]] + { m: -1, M: 0, J: 0, A: 1, d: JUSTOS.includes(+c[0]) ? -1 : -2 }[c[1]];
export const decirIntervalo = (c) => (typeof c === 'number' ? NUMERO[c] : `${NUMERO[+c[0]]} ${CLASE[c[1]]}`);
// De dos notas, el suyo: '3M', '4J'… Y de una nota y un intervalo, la otra (null si haría falta una doble alteración)
export function entre(p, q) { const n = Math.abs(puesto(p) - puesto(q)) + 1, d = Math.abs(midi(p) - midi(q)) - SEMIS[n]; return n + (JUSTOS.includes(n) ? { 0: 'J', 1: 'A', '-1': 'd' }[d] : { 0: 'M', '-1': 'm', 1: 'A', '-2': 'd' }[d]); }
export function aIntervalo(p, c, dir = 1) { const q = enPuesto(puesto(p) + dir * (+c[0] - 1)), d = midi(p) + dir * semis(c) - midi(q); return Math.abs(d) > 1 ? null : q[0] + (d > 0 ? '#' : d < 0 ? 'b' : '') + q.slice(1); }
// Dos notas a esa distancia. cual: un número (con las notas de la clave) o un intervalo exacto. baja: a veces, hacia abajo (2: siempre)
export function salto({ cual, de = 'A3', a = 'C5', arm = 0, baja = false }) {
  const A = puesto(de), Z = puesto(a), n = typeof cual === 'number' ? cual : +cual[0];
  for (let v = 0; v < 300; v++) {
    const dir = baja === 2 || (baja && Math.random() < 0.5) ? -1 : 1, k = A + rnd(Z - A + 1), z = k + dir * (n - 1); if (z < A || z > Z) continue;
    const p = conArm(k, arm), q = typeof cual === 'number' ? conArm(z, arm) : aIntervalo(p, cual, dir); if (!q) continue;
    if (typeof cual === 'number' && /[Ad]$/.test(entre(p, q))) continue; // un tritono, mejor aparte
    if (/^[BE]#|^[CF]b/.test(q)) continue; return [p, q];
  }
  return ['C4', typeof cual === 'number' ? enPuesto(puesto('C4') + n - 1) : aIntervalo('C4', cual)];
}

// ---- Lo que pide un paso: una frase escrita (par), inventada (gen), del banco de corales (banco: su nivel) o dos notas (saltos) ----
// Devuelve { voces: [listas de notas], nom, claves, mia, arm, modo, compas, titulo }
const una = (x) => (Array.isArray(x) ? pick(x) : x);
export function musica(p) {
  const { arm = 0, modo = 'M', compas = [4, 4] } = p.par || {};
  if (p.par) { const vs = p.par.voces || [{ n: p.par.n, clave: p.par.clave, letra: p.par.letra }]; return { voces: vs.map((v) => notas(v.n)), de: vs, mia: p.par.mia || 0, arm, modo, compas }; }
  if (p.saltos) { const [a, b] = salto({ ...p, cual: pick(p.saltos) }); return { voces: [notas(`${a}:h ${b}:h`)], de: [{}], mia: 0, arm: p.arm || 0, modo: 'M', compas: [4, 4], suelto: true }; }
  if (p.banco) { const f = delBanco(una(p.banco), p.vale), q = p.voces || [1]; return { ...f, voces: q.map((i) => notas(f.voces[i])), de: q.map((i) => ({ nom: q.length > 1 ? 'SCTB'[i] : '', clave: ['sol', 'sol', 'sol8', 'fa'][i] })), mia: q.indexOf(1) }; }
  const g = { ...p.gen }; for (const k of ['arm', 'modo', 'compas', 'ritmo', 'quiero']) if (Array.isArray(g[k]) && !(k === 'compas' && typeof g[k][0] === 'number')) g[k] = pick(g[k]);
  return { voces: [melodia(g)], de: [{}], mia: 0, arm: g.arm || 0, modo: g.modo || 'M', compas: g.compas || [4, 4] };
}
// Los datos para dibujarla con partitura()
export const comoPar = (m) => ({ voces: m.voces.map((n, i) => ({ ...m.de[i], n })), mia: m.voces.length > 1 ? m.mia : null, arm: m.arm, compas: m.suelto ? null : m.compas });
