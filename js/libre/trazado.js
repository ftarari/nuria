// Calles sin cuadrícula: rectas en cualquier dirección y en curva. Aquí no se dibuja nada; solo geometría.
// Medidas en metros (una casilla del pueblo mide 5). Un punto es [x, z].
//   calle: { id, t: tipo, p: [[x, z, corte?]…], s?: 1 si es de un solo sentido, el de p, n?, tr?, k?, kr? } · p son los vértices; las esquinas se redondean solas (eje)
//     n: cómo se llama · tr: [[vértice, nombre]…], si desde ese vértice se llama de otra manera (vacío: sin nombre)
//     k: su suelo (firmes.js), si no es el de las de su tipo · kr: lo mismo que tr, con el suelo
//   plaza: una calle más, de tipo 'plaza', pero p es su contorno y se cierra solo (plazas.js)
//   red: lo que sale de juntar todas las calles: a qué distancia queda cada punto y los contornos de la calzada y de las fachadas
export const CASILLA = 5;
// r: media calzada · f: del centro a las fachadas · coches: por ahí circulan
export const TIPOS = {
  camino: { n: 'Camino', r: 1.6, f: 2.5, acera: 0 },
  callejon: { n: 'Callejón', r: 1.6, f: 1.6, acera: 0 },
  calle: { n: 'Calle', r: 1.7, f: 2.5, acera: 1 },
  ancha: { n: 'Calle ancha', r: 3.3, f: 5, acera: 1, coches: 1 },
  avenida: { n: 'Avenida', r: 4.6, f: 7.5, acera: 1, coches: 1 },
  paseo: { n: 'Paseo', r: 2.5, f: 3.4, acera: 1 },
  carretera: { n: 'Carretera', r: 3.1, f: 4, acera: 0, coches: 1 },
  plaza: { n: 'Plaza', r: 0, f: 0, acera: 0, area: 1 },
};
export const esPlaza = (c) => !!TIPOS[c.t].area;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mezcla = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const uni = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
// Lado de las parcelas de quien avanza en la dirección d (la calle queda al otro)
export const haciaDentro = (d) => [d[1], -d[0]];

// ---------------- Del dedo a la calle ----------------
export function simplifica(p, tol) { // Douglas-Peucker
  if (p.length < 3) return p.slice(); const a = p[0], b = p[p.length - 1], [ux, uz] = uni(b[0] - a[0], b[1] - a[1]), L = dist(a, b); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const x = p[i][0] - a[0], z = p[i][1] - a[1], t = clamp(x * ux + z * uz, 0, L), d = Math.hypot(x - ux * t, z - uz * t); if (d > m) { m = d; k = i; } }
  return m <= tol ? [a, b] : [...simplifica(p.slice(0, k + 1), tol).slice(0, -1), ...simplifica(p.slice(k), tol)];
}
const centro = (t) => (t === 'ancha' ? 0 : CASILLA / 2); // la calle ancha va sobre la raya y ocupa dos casillas
export const aRejilla = (q, t) => q.map((v) => Math.round((v - centro(t)) / CASILLA) * CASILLA + centro(t));
// dedo: puntos por los que ha pasado. Devuelve los vértices de la calle, o null si es muy corta
export function trazo(dedo, { t = 'calle', rejilla = false } = {}) {
  if (dedo.length < 2) return null; let p;
  if (rejilla) { // de casilla en casilla, sin diagonales
    p = [aRejilla(dedo[0], t)];
    for (const d of dedo) { const q = aRejilla(d, t), u = p[p.length - 1]; let [x, z] = u; const antes = p[p.length - 2], seguido = antes ? antes[1] === z : Math.abs(q[0] - x) >= Math.abs(q[1] - z); const paso = (i) => { const v = q[i]; if (v === (i ? z : x)) return; if (i) z = v; else x = v; p.push([x, z]); }; if (seguido) { paso(0); paso(1); } else { paso(1); paso(0); } }
    for (let i = p.length - 2; i > 0; i--) { const a = p[i - 1], b = p[i], c = p[i + 1]; if (!b || !c) continue; if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) p.splice(i, 1); }
    p = p.filter((q, i) => !i || dist(q, p[i - 1]) > 0.01);
  } else {
    const L = dedo.reduce((s, q, i) => s + (i ? dist(q, dedo[i - 1]) : 0), 0); p = simplifica(dedo, clamp(L * 0.022, 0.9, 1.9));
    for (let i = p.length - 2; i > 0; i--) if (dist(p[i], p[i - 1]) < 3 || dist(p[i], p[i + 1]) < 3) p.splice(i, 1); // sin quiebros de nada en las puntas
  }
  const l = p.reduce((s, q, i) => s + (i ? dist(q, p[i - 1]) : 0), 0); return p.length < 2 || l < 6 ? null : p.map((q) => q.slice(0, 2));
}
const CORTE = 15; // cuánto se come, como mucho, la curva de una esquina
// La vuelta entera a una plaza (acaba donde empieza). Las curvas dibujadas a mano salen suaves y las esquinas, en esquina
const vueltas = new WeakMap();
function contorno({ p }) {
  let R = vueltas.get(p); if (R) return R; R = []; const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n], la = dist(a, b), ld = dist(b, d), giro = Math.acos(clamp(((b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1])) / (la * ld || 1), -1, 1)), m = Math.min(la * 0.5, ld * 0.5, b[2] != null ? b[2] : giro > 1.05 ? 0.7 : CORTE);
    if (m < 0.2 || giro < 0.02) { R.push([b[0], b[1]]); continue; } const s = mezcla(b, a, m / la), e = mezcla(b, d, m / ld), k = Math.max(2, Math.ceil(giro / 0.12)); for (let j = 0; j <= k; j++) { const t = j / k; R.push(mezcla(mezcla(s, b, t), mezcla(b, e, t), t)); }
  }
  R = R.filter((q, i) => !i || dist(q, R[i - 1]) > 0.02); if (dist(R[0], R[R.length - 1]) > 0.02) R.push(R[0].slice()); vueltas.set(p, R); return R;
}
// Metros de un punto a un contorno cerrado, negativos si está dentro
export function aContorno(e, x, z) {
  let m = 1e18, d = false; for (let i = 0; i < e.length - 1; i++) { const a = e[i], b = e[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1e-9), 0, 1), u = x - a[0] - dx * t, v = z - a[1] - dz * t, l = u * u + v * v; if (l < m) m = l; if (a[1] > z !== b[1] > z && x < (dx * (z - a[1])) / dz + a[0]) d = !d; }
  return d ? -Math.sqrt(m) : Math.sqrt(m);
}
// Centro de la calle, punto a punto: tramos rectos y esquinas redondeadas. De una plaza, su contorno
export function eje(c) {
  if (c.t && TIPOS[c.t].area) return contorno(c);
  const p = c.p, R = [p[0].slice(0, 2)];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], b = p[i], d = p[i + 1], la = dist(a, b), ld = dist(b, d), giro = Math.acos(clamp(((b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1])) / (la * ld || 1), -1, 1));
    const recta = (v, w) => v[0] === w[0] || v[1] === w[1], k = b[2] != null ? b[2] : giro > 1.4 && recta(a, b) && recta(b, d) ? 0 : CORTE, m = Math.min(la * (i === 1 ? 0.92 : 0.5), ld * (i === p.length - 2 ? 0.92 : 0.5), k);
    if (m < 0.4) { R.push(b.slice(0, 2)); continue; }
    const s = mezcla(b, a, m / la), e = mezcla(b, d, m / ld), n = Math.max(2, Math.ceil(giro / 0.075)); for (let j = 0; j <= n; j++) { const t = j / n; R.push(mezcla(mezcla(s, b, t), mezcla(b, e, t), t)); }
  }
  R.push(p[p.length - 1].slice(0, 2)); return R.filter((q, i) => !i || dist(q, R[i - 1]) > 0.02);
}
// Los nombres de una calle, uno por cada trozo entre dos vértices; y al revés, la calle con esos nombres
const porTrozos = (c, a, b) => { const L = Array(Math.max(1, c.p.length - 1)).fill(c[a] || ''); for (const [i, v] of c[b] || []) L.fill(v, i); return L; }, conTrozos = (c, L, a, b) => { const { [a]: _a, [b]: _b, ...q } = c, T = []; for (let i = 1; i < L.length; i++) if (L[i] !== L[i - 1]) T.push([i, L[i]]); return { ...q, ...(L[0] ? { [a]: L[0] } : {}), ...(T.length ? { [b]: T } : {}) }; };
export const nombresDe = (c) => porTrozos(c, 'n', 'tr'), conNombres = (c, L) => conTrozos(c, L, 'n', 'tr');
// Y lo mismo con el suelo: vacío, el que llevan las de su tipo
export const suelosDe = (c) => porTrozos(c, 'k', 'kr'), conSuelos = (c, L) => conTrozos(c, L, 'k', 'kr');
// La calle partida por donde cambia de suelo: [{ k, e: por dónde va }]
export function porSuelos(c) {
  const L = suelosDe(c), e = eje(c), R = []; let a = 0, k0 = 0; for (let i = 1; i <= L.length; i++) { if (i < L.length && L[i] === L[a]) continue; let k1 = e.length - 1; if (i < L.length) { let m = 1e9; for (let k = k0 + 1; k < e.length - 1; k++) { const d = dist(e[k], c.p[i]); if (d < m) { m = d; k1 = k; } } } R.push({ k: L[a], e: e.slice(k0, k1 + 1) }); a = i; k0 = k1; }
  return R.filter((q) => q.e.length > 1);
}
// La misma, recorrida al revés: lo que cambia
export function alReves(c) { const r = conSuelos(conNombres({ ...c, p: c.p.slice().reverse() }, nombresDe(c).reverse()), suelosDe(c).reverse()); return { p: r.p, n: r.n, tr: r.tr, k: r.k, kr: r.kr }; }
// ¿Hay esquina en b, viniendo de a y yendo a c? A partir de 50 grados, lo que sigue ya es otra calle
export const quiebra = (a, b, c) => (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0.64 * dist(a, b) * dist(b, c);
export const largo = (p) => p.reduce((s, q, i) => s + (i ? dist(q, p[i - 1]) : 0), 0);
// Punto más cercano de una línea: { d, q: punto, i, t, s: metros desde el principio }
export function cercaDe(p, x, z) { let m = { d: 1e9 }, s = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, l = Math.sqrt(l2), t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(x - qx, z - qz); if (d < m.d) m = { d, q: [qx, qz], i, t, s: s + l * t }; s += l; } return m; }

// ---------------- La red ----------------
const Q = 12, MARGEN = 13; // casillas del índice y hasta dónde sirve
// viejas: las calles por casillas, si las hay (casillas.js): cuentan para las fachadas · todas: las del pueblo entero, si aquí solo van algunas
export function crearRed(calles, viejas = null, todas = calles) {
  const C = calles.map((c) => ({ ...c, e: eje(c), T: TIPOS[c.t] })), idx = new Map(), puntas = (todas === calles ? C : todas.map((c) => ({ id: c.id, t: c.t, e: [c.p[0], c.p[c.p.length - 1]] }))).filter((c) => !esPlaza(c));
  // Un extremo es una junta si ahí acaba también otra calle: entonces se redondea para que no quede hueco
  C.forEach((c) => { c.junta = [c.e[0], c.e[c.e.length - 1]].map((q) => puntas.some((o) => o.id !== c.id && (dist(o.e[0], q) < 0.3 || dist(o.e[o.e.length - 1], q) < 0.3))); });
  C.forEach((c, k) => { if (c.T.area) { c.junta = [false, false]; const X = c.e.map((q) => q[0]), Z = c.e.map((q) => q[1]), v = (n) => Math.floor(n / Q); for (let x = v(Math.min(...X) - MARGEN); x <= v(Math.max(...X) + MARGEN); x++) for (let z = v(Math.min(...Z) - MARGEN); z <= v(Math.max(...Z) + MARGEN); z++) { const key = x * 4096 + z, L = idx.get(key); if (L) L.push(k, -1); else idx.set(key, [k, -1]); } return; } for (let i = 0; i < c.e.length - 1; i++) { const a = c.e[i], b = c.e[i + 1], g = c.T.f + MARGEN; for (let x = Math.floor((Math.min(a[0], b[0]) - g) / Q); x <= Math.floor((Math.max(a[0], b[0]) + g) / Q); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - g) / Q); z <= Math.floor((Math.max(a[1], b[1]) + g) / Q); z++) { const key = x * 4096 + z, L = idx.get(key); if (L) L.push(k, i); else idx.set(key, [k, i]); } } });
  // Distancia de un punto al borde de la calle más cercana (negativa si está dentro). w: 'r' calzada, 'f' fachadas · menos: calle que no se mira · tope: solo las que van antes de esa
  function borde(x, z, w = 'f', menos = -1, tope = 1e9) {
    const L = idx.get(Math.floor(x / Q) * 4096 + Math.floor(z / Q)); let m = viejas && w === 'f' && tope > 1e8 ? Math.min(MARGEN, viejas.borde(x, z)) : MARGEN; if (!L) return m;
    for (let j = 0; j < L.length; j += 2) {
      const k = L[j]; if (k === menos || k >= tope) continue; const c = C[k], i = L[j + 1]; if (i < 0) { const d = aContorno(c.e, x, z); if (d < m) m = d; continue; } const a = c.e[i], b = c.e[i + 1], h = c.T[w], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l); let d;
      if ((t < 0 && i === 0 && !c.junta[0]) || (t > 1 && i === c.e.length - 2 && !c.junta[1])) { const s = t < 0 ? -t * l : (t - 1) * l, y = Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l; d = Math.hypot(s, Math.max(0, y - h)); }
      else { const u = clamp(t, 0, 1); d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) - h; }
      if (d < m) m = d;
    }
    return m;
  }
  // La calle que pasa por ahí, o -1
  // La calle que hay en un punto, o null
  function calleEn(x, z, w = 'f', mas = 0) { let m = mas, r = null; for (const c of C) { const d = c.T.area ? aContorno(c.e, x, z) : cercaDe(c.e, x, z).d - c.T[w]; if (d < m) { m = d; r = c; } } return r; }
  return { C, borde, calleEn, viejas, contornos: (w) => contornos(C, borde, w, viejas && w === 'f' ? viejas.anillos : []) };
}

// ---------------- Contornos ----------------
// Vuelta entera a una calle, a h de su centro, con la calle siempre al mismo lado
function anillo(c, h) {
  if (c.T.area) { const L = []; let a = 0; for (let i = 0; i < c.e.length - 1; i++) { const p = c.e[i], q = c.e[i + 1], n = Math.max(1, Math.ceil(dist(p, q) / 1.1)); a += p[0] * q[1] - q[0] * p[1]; for (let k = 0; k < n; k++) L.push(mezcla(p, q, k / n)); } return a > 0 ? L : L.reverse(); }
  const R = [], e = c.e, n = e.length, dir = (i) => uni(e[i + 1][0] - e[i][0], e[i + 1][1] - e[i][1]);
  const lado = (sg) => { // sg 1: de ida, por un lado · -1: de vuelta, por el otro
    for (let q = 0; q < n - 1; q++) {
      const i = sg > 0 ? q : n - 2 - q, d = dir(i), N = haciaDentro([d[0] * sg, d[1] * sg]), a = e[sg > 0 ? i : i + 1], b = e[sg > 0 ? i + 1 : i], l = dist(a, b), m = Math.max(1, Math.ceil(l / 1.1));
      if (q > 0) { // esquina con la vuelta anterior: por fuera del giro, a inglete; por dentro sobra y se quita luego
        const j = sg > 0 ? i - 1 : i + 1, o = dir(j), D = [o[0] * sg, o[1] * sg], M = haciaDentro(D), giro = Math.acos(clamp(M[0] * N[0] + M[1] * N[1], -1, 1)), fuera = N[0] * D[0] + N[1] * D[1] > 0;
        if (giro > 0.3 && fuera) { if (giro < 1.75) { const [bx, bz] = uni(M[0] + N[0], M[1] + N[1]), k = h / Math.cos(giro / 2); R.push([a[0] + bx * k, a[1] + bz * k]); } else for (let k = 1; k < 8; k++) { const t = k / 8, [bx, bz] = uni(lerp(M[0], N[0], t), lerp(M[1], N[1], t)); R.push([a[0] + bx * h, a[1] + bz * h]); } }
      }
      for (let k = 0; k <= m; k++) { const t = k / m; if (k === 0 && q > 0 && R.length && dist(R[R.length - 1], [a[0] + N[0] * h, a[1] + N[1] * h]) < 0.02) continue; R.push([lerp(a[0], b[0], t) + N[0] * h, lerp(a[1], b[1], t) + N[1] * h]); }
    }
  };
  const punta = (k, junta) => { // final de la calle: recto, o redondo si sigue otra
    if (!junta) { R.push([...R.pop(), 1]); return; } const q = k ? e[n - 1] : e[0], d = k ? dir(n - 2) : dir(0).map((v) => -v), N = haciaDentro(d); for (let j = 1; j < 12; j++) { const a = (j / 12) * Math.PI, s = Math.cos(a), u = Math.sin(a); R.push([q[0] + (N[0] * s + d[0] * u) * h, q[1] + (N[1] * s + d[1] * u) * h]); }
  };
  lado(1); punta(1, c.junta[1]); lado(-1); punta(0, c.junta[0]); return R; // la marca 1 en un punto: el tramo que sigue es la punta de la calle
}
function contornos(C, borde, w, mas) {
  const trozos = [], cerrados = [];
  for (const [k, R] of [...C.map((c) => anillo(c, c.T[w])), ...mas].entries()) {
    const dentro = (q) => borde(q[0], q[1], w) < -0.004 || (k > 0 && k < C.length && borde(q[0], q[1], w, -1, k) < 0.02), n = R.length; // donde dos calles comparten el borde (al doblar), vale el de la primera
    const ok = R.map((q) => !dentro(q));
    if (ok.every(Boolean)) { cerrados.push(R); continue; } if (!ok.some(Boolean)) continue;
    const corte = (a, b) => { let s = 0, e = 1; for (let i = 0; i < 26; i++) { const m = (s + e) / 2; if (dentro(mezcla(a, b, m))) e = m; else s = m; } return mezcla(a, b, s); }; // de fuera (a) a dentro (b)
    let i0 = 0; while (ok[i0]) i0++;
    let T = null; for (let k = 1; k <= n; k++) { const a = R[(i0 + k - 1) % n], b = R[(i0 + k) % n], A = ok[(i0 + k - 1) % n], B = ok[(i0 + k) % n]; if (!A && B) { const q = corte(b, a); T = [a[2] ? [...q, 1] : q, b]; } else if (A && B) T.push(b); else if (A && !B) { T.push(corte(a, b)); trozos.push(T); T = null; } }
  }
  // se cosen los trozos: donde acaba uno empieza otro
  const lib = new Set(trozos); while (lib.size) {
    let T = lib.values().next().value; lib.delete(T); const L = T.slice(); for (let g = 0; g < 4000; g++) {
      const f = L[L.length - 1]; let m = dist(f, L[0]), s = null; if (L.length < 3) m = 9; for (const o of lib) { const d = dist(f, o[0]); if (d < m) { m = d; s = o; } } if (!s) break; lib.delete(s); if (f[2] && !s[0][2]) s[0] = [...s[0], 1]; if (dist(f, s[0]) < 0.25) L.pop(); L.push(...s);
    }
    if (L.length > 3) cerrados.push(L);
  }
  return cerrados.map(hazLazo).filter(Boolean);
}
// Un contorno cerrado, con lo que hace falta para poner casas a lo largo
//   p: puntos · s: metros hasta cada uno · L: vuelta entera · esq: [{ s, a: ángulo del solar, k: 'esq' esquina | 'rin' rincón | 'pun' punta }] · tapa: [[s0, s1]] sin fachada
function hazLazo(R) {
  let p = []; for (const q of R) { const u = p[p.length - 1]; if (u && dist(u, q) < 0.05) { if (q[2]) u[2] = 1; continue; } p.push(q.slice()); } while (p.length > 2 && dist(p[0], p[p.length - 1]) < 0.05) { const u = p.pop(); if (u[2]) p[0][2] = 1; }
  // fuera los puntos que sobran en las rectas
  for (let v = 0; v < 2; v++) p = p.filter((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; if (b[2] || a[2]) return true; const l = dist(a, c); if (l < 1e-6) return false; const h = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l; return h > 0.004 || (v === 0 && i % 2 === 0); });
  const n = p.length; if (n < 3) return null; const s = [0]; for (let i = 1; i <= n; i++) s.push(s[i - 1] + dist(p[i - 1], p[i % n])); const L = s.pop(); let area = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += (a[0] * b[1] - b[0] * a[1]) / 2; } if (Math.abs(area) < 0.3) return null;
  const esq = [], tapa = [], d = (i) => { const a = p[(i + n) % n], b = p[(i + 1) % n]; return uni(b[0] - a[0], b[1] - a[1]); };
  for (let i = 0; i < n; i++) {
    const a = d(i - 1), b = d(i), g = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)); if (p[i][2]) tapa.push([s[i], i + 1 < n ? s[i + 1] : L]);
    if (g < 0.36) continue; const N = haciaDentro(a), cierra = b[0] * N[0] + b[1] * N[1] > 0, punta = p[i][2] || p[(i + n - 1) % n][2]; esq.push({ s: s[i], a: cierra ? Math.PI - g : Math.PI + g, k: punta ? 'pun' : cierra ? 'esq' : 'rin' });
  }
  return { p, s, L, area, esq, tapa };
}
const vuelta = (l, s) => { const v = s % l.L; return v < 0 ? v + l.L : v; };
function tramo(l, s) { let a = 0, b = l.s.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (l.s[m] <= s) a = m; else b = m - 1; } return a; }
export function puntoEn(l, s) { s = vuelta(l, s); const i = tramo(l, s), a = l.p[i], b = l.p[(i + 1) % l.p.length], e = i + 1 < l.s.length ? l.s[i + 1] : l.L; return mezcla(a, b, (s - l.s[i]) / (e - l.s[i] || 1)); }
export function dirEn(l, s) { const i = tramo(l, vuelta(l, s)), a = l.p[i], b = l.p[(i + 1) % l.p.length]; return uni(b[0] - a[0], b[1] - a[1]); }
export const enTapaDe = (l, s) => { s = vuelta(l, s); return l.tapa.some(([a, b]) => s > a - 0.01 && s < b + 0.01); };
// Hacia dónde tira la medianera en s: la perpendicular a la calle, suavizada en las curvas y en los rincones pero no en las esquinas
export function normalEn(l, s, ancho = 2.6) {
  { const e = l.esq.find((e) => e.k === 'pun' && Math.min(vuelta(l, e.s - s), vuelta(l, s - e.s)) < 1e-3); if (e) return haciaDentro(dirEn(l, enTapaDe(l, e.s + 0.05) ? e.s - 0.05 : e.s + 0.05)); } // en la punta de una calle, la de la fachada
  let x = 0, z = 0; const topa = (sg) => { let m = ancho; for (const e of l.esq) { if (e.k === 'rin') continue; let d = vuelta(l, (e.s - s) * sg); if (d < 1e-6) d = 0; if (l.L - d < 1e-6) d = 0; if (d < m) m = d; } return m; }, a = topa(-1), b = topa(1), m = Math.min(a, b) < 0.05 ? Math.max(a, b) : Math.min(a, b), n = 8;
  const de = a < 0.05 ? 0 : -m, hasta = b < 0.05 ? 0 : m; if (hasta - de < 0.02) return haciaDentro(dirEn(l, s)); for (let i = 0; i < n; i++) { const d = dirEn(l, s + lerp(de, hasta, (i + 0.5) / n)); x += d[0]; z += d[1]; } return haciaDentro(uni(x, z));
}
// El contorno dado la vuelta entera y lo que abarca: con muchas casas se pregunta por él miles de veces, y así los que quedan lejos no se recorren
const vueltaDe = new WeakMap();
function cerrado(l) { let v = vueltaDe.get(l.p); if (!v) { const X = l.p.map((q) => q[0]), Z = l.p.map((q) => q[1]); v = { p: [...l.p, l.p[0]], caja: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; vueltaDe.set(l.p, v); } return v; }
// Sitio de un contorno más cercano a un punto: { l, s, d, q }
export function enLazo(lazos, x, z, tope = 1e9) { let m = null; for (const l of lazos) { const v = cerrado(l), [x0, z0, x1, z1] = v.caja; if (x < x0 - tope || x > x1 + tope || z < z0 - tope || z > z1 + tope) continue; const c = cercaDe(v.p, x, z); if (c.d < tope) { tope = c.d; m = { l, s: vuelta(l, c.s), d: c.d, q: c.q }; } } return m; }
// Avance de a a b en el sentido del contorno
export const avance = (l, a, b) => vuelta(l, b - a);

// ---------------- Añadir una calle a las que hay ----------------
// Una calle que empieza o acaba dentro de una plaza se queda en su borde, metida un paso. null: no sale de ella
function hastaBorde(p, e) {
  for (let v = 0; v < 2; v++) {
    p = p.slice().reverse(); if (aContorno(e, p[0][0], p[0][1]) >= 0) continue; let fuera = null, s = 0; const Q = []; // Q: por dónde va, cada cuarto de metro
    for (let i = 0; i < p.length - 1 && fuera == null; i++) { const n = Math.max(1, Math.ceil(dist(p[i], p[i + 1]) / 0.25)); for (let k = 0; k < n; k++) { const q = mezcla(p[i], p[i + 1], k / n); if (aContorno(e, q[0], q[1]) >= 0) { fuera = i; break; } Q.push([q, i]); s++; } }
    if (fuera == null) { if (aContorno(e, ...p[p.length - 1].slice(0, 2)) < 0) return null; fuera = p.length - 2; } const [q, i] = Q[Math.max(0, s - 4)]; p = [q, ...p.slice(i + 1)];
  }
  return p;
}
// Engancha las puntas a lo que tengan cerca, y si sigue a otra del mismo tipo, son la misma calle. Devuelve { calles, nueva } o { mal: motivo }
// suelo: el que lleva la nueva, si no es el de su tipo. Al seguir a otra, cada parte se queda con el suyo
export function anade(calles, p, t, { rejilla = false, id, sentido = 0, suelo = '', dura = () => false, viejas = null } = {}) {
  p = p.map((q) => q.slice()); const red = calles.filter((c) => !esPlaza(c)).map((c) => ({ c, e: eje(c) })), plazas = calles.filter(esPlaza).map((c) => ({ c, e: eje(c) })), iman = rejilla ? 2.6 : 5.5; let sigue = null;
  for (const { e } of plazas) if (!(p = hastaBorde(p, e))) return { mal: 'plaza' };
  const engancha = (k) => { // k: 0 primera punta, 1 la última
    const i = k ? p.length - 1 : 0, q = p[i]; let m = null;
    for (const { c, e } of red) { for (const f of [0, 1]) { const o = f ? e[e.length - 1] : e[0], d = dist(o, q); if (d < iman && (!m || m.k !== 'punta' || d < m.d)) m = { k: 'punta', d, q: o, c, f }; } }
    if (!m) for (const { c, e } of red) { const o = cercaDe(e, q[0], q[1]); if (o.d < Math.max(iman, TIPOS[c.t].f + (rejilla ? 0 : 3)) && (!m || o.d < m.d)) m = { k: 'medio', d: o.d, q: o.q, c }; }
    for (const { c, e } of plazas) { const o = cercaDe(e, q[0], q[1]); if (o.d < iman && o.d > 0.1 && aContorno(e, q[0], q[1]) > 0 && (!m || (m.k !== 'punta' && o.d < m.d))) m = { k: 'medio', d: o.d, q: mezcla(q, o.q, (o.d + 0.8) / o.d), c }; }
    if (viejas) { const v = viejas.iman(q[0], q[1], rejilla ? 2.6 : 5); if (v && (!m || v.d < m.d)) m = { k: 'vieja', d: v.d, q: v.q }; }
    if (!m) return null; if (rejilla && m.k === 'medio' && p.length > 1) { const o = p[k ? i - 1 : 1]; if (o[0] !== q[0] && o[1] !== q[1]) return m; if (o[0] === q[0]) p[i] = [q[0], m.q[1]]; else p[i] = [m.q[0], q[1]]; return m; } p[i] = m.q.slice(0, 2); return m;
  };
  const a = engancha(0), b = engancha(1); if (largo(p) < 6) return { mal: 'corta' };
  if (viejas) { const e = eje({ p }); let n = 0; for (let i = 0; i < e.length - 1; i++) { const l = dist(e[i], e[i + 1]), k = Math.ceil(l); for (let j = 0; j < k; j++) if (viejas.borde(...mezcla(e[i], e[i + 1], j / k)) < -0.4) n += l / k; } if (n > 14) return { mal: 'encima' }; }
  const e = eje({ p }); let monta = 0; for (let i = 0; i < e.length - 1; i++) { const n = Math.ceil(dist(e[i], e[i + 1])); for (let k = 0; k < n; k++) { const q = mezcla(e[i], e[i + 1], k / n), d = uni(e[i + 1][0] - e[i][0], e[i + 1][1] - e[i][1]); for (const r of red) { const o = cercaDe(r.e, q[0], q[1]); if (o.d > TIPOS[r.c.t].f + TIPOS[t].f - 0.4) continue; const g = uni(r.e[o.i + 1][0] - r.e[o.i][0], r.e[o.i + 1][1] - r.e[o.i][1]); if (Math.abs(g[0] * d[0] + g[1] * d[1]) > 0.94) { monta++; break; } } } }
  const junta = (a && a.k === 'punta' ? 5 : 0) + (b && b.k === 'punta' ? 5 : 0); if (monta > 9 + junta) return { mal: 'encima' };
  let out = calles.slice(), nueva = { id, t, p, ...(sentido ? { s: 1 } : {}) }, L = Array(p.length - 1).fill(''), G = L.map(() => suelo); const n0 = L.length; // L: cómo se llama cada trozo · G: qué suelo tiene
  for (const [k, m] of [[0, a], [1, b]]) { // sigue a otra del mismo tipo
    if (!m || m.k !== 'punta' || m.c.t !== t || sentido || m.c.s || m.c === sigue || !out.includes(m.c)) continue; const q = nueva.p, o = m.c.p.map((v) => v.slice()), tope = dura(m.q) ? 1.5 : 9, F = nombresDe(m.c), J = suelosDe(m.c), vuelta = k === 0 ? !m.f : !!m.f; if (vuelta) { o.reverse(); F.reverse(); J.reverse(); } G = k ? [...G, ...J] : [...J, ...G];
    // Mientras vaya recta se llama igual que la que alarga; al doblar una esquina, ya no
    if (k === 0) { const j = o[o.length - 1]; for (let i = 0; i < n0 && !quiebra(i ? q[i - 1] : o[o.length - 2], q[i], q[i + 1]); i++) L[i] = F[F.length - 1]; L = [...F, ...L]; nueva = { ...nueva, p: [...o.slice(0, -1), [j[0], j[1], tope], ...q.slice(1)] }; }
    else { const j = o[0], u = L.length; for (let i = 0; i < n0 && !L[u - 1 - i] && !quiebra(i ? q[u - i + 1] : o[1], q[u - i], q[u - i - 1]); i++) L[u - 1 - i] = F[0]; L = [...L, ...F]; nueva = { ...nueva, p: [...q.slice(0, -1), [j[0], j[1], tope], ...o.slice(1)] }; }
    out = out.filter((c) => c !== m.c); sigue = m.c;
  }
  const L1 = L, G1 = G; L = []; G = []; nueva.p = nueva.p.filter((q, i, P) => { const si = !i || dist(q, P[i - 1]) > 0.3; if (si && i) { L.push(L1[i - 1]); G.push(G1[i - 1]); } return si; }); nueva = conSuelos(conNombres(nueva, L), G); out.push(nueva); return { calles: out, nueva };
}
