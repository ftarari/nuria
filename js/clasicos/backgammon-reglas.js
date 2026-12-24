// El backgammon, sin pantalla: las reglas y el rival. La pantalla está en backgammon.js.
//   · Cada uno cuenta las casillas desde su lado: de la 24, la más lejana, a la 1. La q de uno es la 25 − q del otro. La 25 es la barra y
//     la 0, las fichas ya sacadas. Su casa son las seis últimas.
//   · Se tiran dos dados y cada uno se juega por separado; con dobles, cuatro veces el mismo. No se puede caer donde el otro tenga dos o más
//     fichas; si solo tiene una, se come y va a la barra, y su dueño tiene que meterla antes de mover otra.
//   · Hay que usar todos los dados que se pueda; si solo cabe uno de los dos, el mayor.
//   · Con todas en casa se van sacando: con el número justo o, si no queda ninguna más atrás, con uno mayor. Gana quien saca antes todas.
import { gana } from './backgammon-red.js';
const SALIDA = { 15: { 24: 2, 13: 5, 8: 3, 6: 5 }, 3: { 24: 1, 23: 1, 22: 1 } };
const nueva = (n) => Array.from({ length: 26 }, (_, q) => SALIDA[n][q] || 0);

const enCasa = (a) => { for (let q = 7; q < 26; q++) if (a[q]) return false; return true; };
// ¿Puede ir la ficha de p con el dado d? a: las fichas de quien mueve; b: las del otro
function puede(a, b, p, d) {
  if (!a[p] || (a[25] && p !== 25)) return false;
  const q = p - d; if (q > 0) return b[25 - q] < 2;
  if (!enCasa(a)) return false; if (q < 0) for (let r = p + 1; r < 7; r++) if (a[r]) return false;
  return true;
}
function mueve(a, b, p, d) { const q = Math.max(0, p - d), come = q > 0 && b[25 - q] === 1; a[p]--; a[q]++; if (come) { b[25 - q] = 0; b[25]++; } return come; }
function vuelve(a, b, p, d, come) { const q = Math.max(0, p - d); a[p]++; a[q]--; if (come) { b[25 - q] = 1; b[25]--; } }

// Cuántos dados se pueden jugar, como mucho. Con dobles, cada ficha después de las de más atrás: el orden da igual
function caben(a, b, l, tope = 25) {
  let m = 0; const doble = l.length > 1 && l[0] === l[1];
  for (let k = 0; k < (doble ? 1 : l.length); k++) for (let p = doble ? tope : 25; p > 0; p--) if (puede(a, b, p, l[k])) {
    const c = mueve(a, b, p, l[k]), n = 1 + (l.length > 1 ? caben(a, b, l.filter((_, x) => x !== k), p) : 0); vuelve(a, b, p, l[k], c);
    if (n > m) m = n; if (m === l.length) return m;
  }
  return m;
}
// Las jugadas de un solo dado que se pueden hacer ahora: [{ p, d }]
function sueltas(f, i, l) {
  const a = f[i].slice(), b = f[1 - i].slice(), max = l.length ? caben(a, b, l) : 0, r = []; if (!max) return r;
  for (const d of new Set(l)) for (let p = 25; p > 0; p--) if (puede(a, b, p, d)) {
    const resto = l.slice(); resto.splice(resto.indexOf(d), 1);
    const c = mueve(a, b, p, d), n = 1 + (resto.length ? caben(a, b, resto) : 0); vuelve(a, b, p, d, c); if (n === max) r.push({ p, d });
  }
  const mayor = Math.max(...r.map((j) => j.d)); return max === 1 && l.length > 1 ? r.filter((j) => j.d === mayor) : r;
}

// ---- El rival ----
// Todo lo que se puede hacer con una tirada: las posiciones finales, con sus jugadas
export function finales(f, i, l) {
  const max = caben(f[i].slice(), f[1 - i].slice(), l), m = new Map(); if (!max) return [{ a: f[i], b: f[1 - i], j: [] }];
  const a = f[i].slice(), b = f[1 - i].slice(), hay = [], doble = l.length > 1 && l[0] === l[1];
  const ve = (resto, tope) => {
    if (hay.length === max) { const k = a.join() + '|' + b.join(), v = m.get(k); if (!v || (max === 1 && v.j[0].d < hay[0].d)) m.set(k, { a: a.slice(), b: b.slice(), j: hay.slice() }); return; }
    for (let k = 0; k < (doble ? 1 : resto.length); k++) for (let p = doble ? tope : 25; p > 0; p--) if (puede(a, b, p, resto[k])) { const c = mueve(a, b, p, resto[k]); hay.push({ p, d: resto[k] }); ve(resto.filter((_, x) => x !== k), p); hay.pop(); vuelve(a, b, p, resto[k], c); }
  };
  ve(l, 25); const r = [...m.values()], mayor = Math.max(...l);
  return max === 1 && l.length > 1 && r.some((x) => x.j[0].d === mayor) ? r.filter((x) => x.j[0].d === mayor) : r;
}
const suma = (a) => { let n = 0; for (let q = 1; q < 26; q++) n += a[q] * q; return n; };
const TIROS = []; for (let x = 1; x < 7; x++) for (let y = x; y < 7; y++) TIROS.push([x, y, x === y ? 1 : 2]);
// Los niveles: cuánto se despista al valorar cada jugada (0,1: un 10 % de probabilidad de ganar) y si piensa también en la respuesta del otro
const NIVEL = [null, { ruido: .55 }, { ruido: .2 }, { ruido: .09 }, { ruido: .025 }, { ruido: 0, dos: 6 }];
function elige(f, i, l, { ruido, dos }) {
  const acaba = (x) => !x.a.some((n, q) => q && n), nota = (x) => (acaba(x) ? 2 : gana(x.a, x.b));
  let r = finales(f, i, l).map((x) => ({ ...x, v: nota(x) + (Math.random() - Math.random()) * ruido })).sort((x, y) => y.v - x.v);
  if (dos && r.length > 1 && r[0].v < 2) // la mejor respuesta del otro a cada tirada
    r = r.slice(0, dos).map((x) => { let t = 0; for (const [p, q, n] of TIROS) { let m = 0; for (const y of finales([x.b, x.a], 0, p === q ? [p, p, p, p] : [p, q])) m = Math.max(m, Math.min(1, nota(y))); t += n * (1 - m); } return { ...x, v: t / 36 }; }).sort((x, y) => y.v - x.v);
  return r[0].j[0];
}

// Lo que se puede hacer con una ficha: los dados sueltos y, seguidos, varios de una vez. [{ p, d: [dados], q }]
function opciones(e) {
  const r = [];
  const sigue = (f, l, p0, p, ds) => { for (const { p: x, d } of sueltas(f, e.va, l)) if (p == null || x === p) {
    const g = f.map((y) => y.slice()), q = Math.max(0, x - d); mueve(g[e.va], g[1 - e.va], x, d); const resto = l.slice(); resto.splice(resto.indexOf(d), 1);
    const de = p0 ?? x, dd = [...ds, d]; if (!r.some((o) => o.p === de && o.q === q && o.d.length <= dd.length)) r.push({ t: 'mueve', p: de, d: dd, q });
    if (q && resto.length) sigue(g, resto, de, q, dd);
  } };
  sigue(e.f, e.quedan, null, null, []); return r;
}
const pasa = (e) => { e.va = 1 - e.va; e.fase = 'tira'; e.quedan = []; };

export const reglas = {
  id: 'backgammon', sv: 1,
  // f: las fichas de cada uno por casilla, contadas desde su lado · quedan: los dados por jugar · pasos: ['dados', i, [a, b]], ['va', i, p, q], ['come', i, q], ['nada', i]
  crea({ opts }) { const n = opts.n === 3 ? 3 : 15; return { f: [nueva(n), nueva(n)], n, va: opts.primero, fase: 'tira', dados: null, quedan: [], tiradas: 0, gana: null, pasos: [] }; },
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana !== null ? [] : e.fase === 'tira' ? [{ t: 'tira' }] : opciones(e).map(({ t, p, d }) => ({ t, p, d }))),
  opciones,
  aplica(e0, j, azar) {
    if (e0.gana !== null || !j) return null;
    const e = { ...e0, f: e0.f.map((x) => x.slice()), quedan: e0.quedan.slice(), pasos: [] }, i = e.va;
    if (j.t === 'tira' && e.fase === 'tira') {
      const a = 1 + azar(6); let b = 1 + azar(6); while (!e.tiradas && b === a) b = 1 + azar(6); // la primera tirada nunca es doble
      e.tiradas++; e.dados = [a, b]; e.quedan = a === b ? [a, a, a, a] : [a, b]; e.fase = 'mueve'; e.pasos.push(['dados', i, [a, b]]);
      if (!sueltas(e.f, i, e.quedan).length) { e.pasos.push(['nada', i]); pasa(e); }
      return e;
    }
    if (j.t !== 'mueve' || e.fase !== 'mueve' || !Array.isArray(j.d) || !j.d.length || j.d.length > 4) return null;
    let p = j.p;
    for (const d of j.d) {
      if (!sueltas(e.f, i, e.quedan).some((o) => o.p === p && o.d === d)) return null;
      const q = Math.max(0, p - d), come = mueve(e.f[i], e.f[1 - i], p, d); e.quedan.splice(e.quedan.indexOf(d), 1);
      e.pasos.push(['va', i, p, q]); if (come) e.pasos.push(['come', 1 - i, 25 - q]); p = q;
    }
    if (e.f[i][0] === e.n) { e.gana = i; return e; }
    if (!e.quedan.length) pasa(e); else if (!sueltas(e.f, i, e.quedan).length) { e.pasos.push(['nada', i]); pasa(e); }
    return e;
  },
  pasosDe: (e, i) => suma(e.f[i]),
  fin(e) {
    if (e.gana === null) return null;
    const g = e.gana, o = 1 - g, m = suma(nueva(e.n));
    return { orden: [[g], [o]], puntos: { [g]: 1, [o]: Math.max(0, .85 * (1 - suma(e.f[o]) / m)) }, detalle: { [g]: `${e.n} de ${e.n}`, [o]: `${e.f[o][0]} de ${e.n}` } };
  },
  piensa(e, lv) { if (e.fase === 'tira') return { t: 'tira' }; const { p, d } = elige(e.f, e.va, e.quedan, NIVEL[lv]); return { t: 'mueve', p, d: [d] }; },
};
