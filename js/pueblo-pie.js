// El pueblo a pie: por dónde se puede andar y dónde está la puerta de cada edificio. Lo usa js/pueblo3d.js.
// Las medidas son las del pueblo: una casilla son 0,5 unidades, y 0,1 unidades vienen a ser un metro.
import { CELL, N, byId, dims, plantaDe } from './pueblo-datos.js';
import { HALF, toCell } from './pueblo-terreno.js';

export const METRO = 0.1, OJOS = 0.152;
const R = 0.026, Q = 0.02, Y0 = 0.045, Y1 = 0.15; // radio de quien anda, grano de la huella y alturas en las que un cuerpo tropieza

// Huella de un modelo: lo que hay entre las rodillas y la cabeza. Así se puede entrar en patios, plazas, jardines y soportales
const HUELLAS = new Map();
function huella(id, geo, w, d) {
  let h = HUELLAS.get(id); if (h) return h;
  const nx = Math.ceil(w / Q) + 2, nz = Math.ceil(d / Q) + 2, M = new Uint8Array(nx * nz), P = geo.attributes.position.array;
  for (let i = 0; i < P.length; i += 9) {
    let T = [[P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]]]; const lo = Math.min(T[0][1], T[1][1], T[2][1]), hi = Math.max(T[0][1], T[1][1], T[2][1]); if (lo > Y1) continue; const bajo = hi < Y0; // 1: no se pasa · 2: hay pavimento o tierra labrada, así que no sale hierba
    if (!bajo) for (const [y, s] of [[Y0, 1], [Y1, -1]]) { const S = []; for (let a = 0; a < T.length; a++) { const p = T[a], q = T[(a + 1) % T.length], dp = (p[1] - y) * s, dq = (q[1] - y) * s; if (dp >= 0) S.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); S.push([p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]); } } T = S; }
    for (let a = 1; a + 1 < T.length; a++) { const A = T[0], B = T[a], C = T[a + 1], n = Math.min(160, Math.max(1, Math.ceil(Math.max(Math.hypot(B[0] - A[0], B[2] - A[2]), Math.hypot(C[0] - A[0], C[2] - A[2]), Math.hypot(C[0] - B[0], C[2] - B[2])) / (Q * 0.8)))); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const x = A[0] + ((B[0] - A[0]) * u + (C[0] - A[0]) * v) / n, z = A[2] + ((B[2] - A[2]) * u + (C[2] - A[2]) * v) / n, i1 = Math.floor((x + w / 2) / Q) + 1, j1 = Math.floor((z + d / 2) / Q) + 1; if (i1 >= 0 && j1 >= 0 && i1 < nx && j1 < nz) { const q = j1 * nx + i1; if (!bajo) M[q] = 1; else if (!M[q]) M[q] = 2; } } }
  }
  h = { M, nx, nz, w, d }; HUELLAS.set(id, h); return h;
}

// recs: edificios que dibuja la vista · suelo(x, z) · agua(i) · area: lo que ocupa el terreno propio · tronco(x, z, r): hay un árbol ahí
// suelto: lo que va sin cuadrícula (js/pueblo-suelto.js), que se mira por su planta y no por casillas
// casa: la que está abierta para entrar (js/libre/interior.js)
// recinto: un sitio al aire libre con su propio suelo, el campo de fútbol (js/temas/campo.js). pisa(x, z): alto, null si no se pasa, o undefined fuera de él
export function calzada({ recs, map, suelo, agua, area, tronco, modelo, suelto, casa, recinto = null }) {
  const M = 9; // hasta dónde se puede salir al campo
  const X0 = Math.max(-HALF + 0.3, area.x0 - M), X1 = Math.min(HALF - 0.3, area.x1 + M), Z0 = Math.max(-HALF + 0.3, area.z0 - M), Z1 = Math.min(HALF - 0.3, area.z1 + M);
  // Lo que ocupa un edificio en un punto de su solar: 0 nada, 1 estorba, 2 pavimento
  const ocupa = (c, x, z) => {
    const r = recs[c - 1]; if (!r) return 0; if (!r.pie) { const [w, d] = dims(byId[r.o.b], 0, !!r.o.m); r.pie = huella(r.id, modelo(r), w * CELL, d * CELL); } const h = r.pie, s = Math.sin(r.a), k = Math.cos(r.a), dx = x - r.x, dz = z - r.z, u = dx * k - dz * s, v = dx * s + dz * k;
    return h.M[(Math.floor((v + h.d / 2) / Q) + 1) * h.nx + Math.floor((u + h.w / 2) / Q) + 1];
  };
  // Qué hay en un punto: 0 campo, -1 calle, 1 estorba, 2 pavimento
  const hay = (x, z) => {
    const c = map[toCell(z) * N + toCell(x)], g = suelto.giradoEn(x, z); if (g) return ocupa(g.k + 1, x, z); if (suelto.hay && suelto.casaEn(x, z)) return 1;
    return c > 0 ? (plantaDe(recs[c - 1].o) ? 0 : ocupa(c, x, z)) : c < 0 ? -1 : 0;
  };
  const punto = (x, z) => { if (x < X0 || x > X1 || z < Z0 || z > Z1) return false; const i = toCell(z) * N + toCell(x), c = map[i], q = hay(x, z); return q !== 1 && (c !== 0 || !agua(i)); };
  const libre = (x, z) => {
    const d = casa.libre(x, z); if (d != null) return d; const p = recinto ? recinto.pisa(x, z) : undefined; if (p !== undefined) return p !== null; if (!punto(x, z)) return false; const u = casa.umbral(x, z); // delante de una puerta abierta, la casa no estorba
    for (let g = 0; g < 8; g++) { const a = x + Math.sin((g * Math.PI) / 4) * R, b = z + Math.cos((g * Math.PI) / 4) * R; if (!punto(a, b) && !(u && casa.es(a, b))) return false; } return !tronco(x, z, R);
  };
  // Delante de la fachada (o, si no se puede, lo más cerca posible), mirando hacia ella
  const puerta = (r) => { if (recinto && recinto.rec === r) return recinto.calle(); if (r.libre || r.fuera) { const [x, z] = r.puerta || r.frente; for (const m of [0, 0.03, 0.06, 0.1, 0.16]) { const X = x + Math.sin(r.a) * m, Z = z + Math.cos(r.a) * m; if (libre(X, Z)) return { x: X, z: Z, giro: r.a }; } return null; } const s = Math.sin(r.a), k = Math.cos(r.a), [, d] = dims(byId[r.o.b], 0, !!r.o.m), f = (d * CELL) / 2; for (const [u, v] of [[0, 0.09], [0, 0.05], [0, 0.14], [0.1, 0.08], [-0.1, 0.08], [0, 0.2], [0.2, 0.1], [-0.2, 0.1], [0, -0.06], [0, -0.15], [0.35, 0.12], [-0.35, 0.12]]) { const x = r.x + u * k + (f + v) * s, z = r.z - u * s + (f + v) * k; if (libre(x, z)) return { x, z, giro: r.a }; } return null; };
  let aqui = [0, 0]; const den = () => casa.es(...aqui), junto = () => casa.cerca(...aqui, 5);
  return {
    mundo: { libre, suelo: (x, z) => casa.suelo(x, z) ?? suelo(x, z) + 0.012 + ((recinto && recinto.pisa(x, z, true)) || 0), ojos: OJOS, get paso() { return den() ? 0.018 : junto() ? 0.022 : 0.05; }, get vel() { return den() ? 0.21 : 0.34; }, escala: METRO, salto: 0.045, tope: (x, z) => (casa.umbral(x, z) && casa.pies < 0.1 ? 0.3 : casa.es(x, z) ? 0.062 : 0.045), coste: (x, z) => (map[toCell(z) * N + toCell(x)] < 0 ? 1 : 1.5) },
    esta(x, z) { aqui = [x, z]; casa.pisa(x, z); }, puerta, limpio: (x, z) => !hay(x, z) && !casa.es(x, z),
  };
}
