// El suelo de las calles libres: calzada, acera y bordillo, con el borde que dan los contornos de la red (trazado.js).
import * as THREE from '../lib/three.min.js';
import earcut from '../lib/earcut.js';
import { Soup } from '../pueblo-paisaje.js';
import { CAPA, girada, retal } from '../pueblo-cerca.js';
import { crearRed, eje, cercaDe, aContorno, esPlaza, dist, mezcla, largo, porSuelos, TIPOS } from './trazado.js';
import { FIRMES, SUYO } from './firmes.js';
import { cajaDe } from './casillas.js';
import { areaDe, dentroDe } from './solares.js';
import { ACERA } from './malla.js';
import { mide } from './plazas.js';

const E = 0.1, _c = new THREE.Color();
export const CALZADA = 0.05; // altura de un camino, en metros
const PINTA = { camino: { capa: CAPA.tierra, c: 0xD5C298 }, callejon: { capa: CAPA.empedrado, c: 0xCABB99 }, calle: { capa: CAPA.empedrado, c: 0xC4B595 }, ancha: { capa: CAPA.empedrado, c: 0xBDB09A }, avenida: { capa: CAPA.empedrado, c: 0xB7AC9A }, paseo: { capa: CAPA.paseo, c: 0xE6D3A8 }, carretera: { capa: CAPA.asfalto, c: 0x66676A } };
// Los que se pueden elegir (firmes.js), de los que quedan debajo a los que van encima donde se juntan dos. gira: va por hileras, atravesado a la calle
const FIRME = { tierra: { capa: CAPA.tierra, c: 0xD5C298 }, losas: { capa: CAPA.paseo, c: 0xE6D3A8 }, empedrado: { capa: CAPA.empedrado, c: 0xC4B595 }, tostado: { capa: CAPA.adoquin, c: 0xB9A083, gira: 1 }, adoquin: { capa: CAPA.adoquin, c: 0xA3A29E, gira: 1 }, espiga: { capa: CAPA.espiga, c: 0xB07F69, gira: 1 }, gastado: { capa: CAPA.remiendos, c: 0x92908B }, alquitran: { capa: CAPA.asfalto, c: 0x66676A } };
export const muestraDe = (k) => retal(FIRME[k].capa, FIRME[k].c);
const ORDEN = Object.keys(FIRME), PASO = 0.006; // lo que sube cada capa sobre la de abajo, en metros
const BLANCO = 0xEDE9DF;
const BORDILLO = 0xE4DDCF, BALDOSA = 0xDCCDB0;

// Contornos sueltos → manchas con sus huecos. Un contorno lleva la calle a la derecha: por el signo se sabe si es el de fuera o el de una manzana
export function manchas(L) {
  const P = L.map((l) => ({ p: l.p, a: areaDe(l.p) })), fuera = P.filter((q) => q.a > 0).map((q) => ({ p: q.p, a: q.a, h: [] })), dentro = P.filter((q) => q.a < 0);
  for (const d of dentro) { let m = null; for (const f of fuera) if (f.a > -d.a && dentroDe(f.p, d.p[0][0], d.p[0][1]) && (!m || f.a < m.a)) m = f; if (m) m.h.push(d.p); }
  return fuera;
}
function rellena(S, f, y, col) { // a trozos, con un punto de color distinto en cada uno para que no quede una lámina
  const v = [], hs = []; for (const p of f.p) v.push(p[0], p[1]); for (const h of f.h) { hs.push(v.length / 2); for (const p of h) v.push(p[0], p[1]); }
  const T = earcut(v, hs, 2), q = (i) => [v[i * 2] * E, y * E, v[i * 2 + 1] * E]; for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2], s = (v[b * 2] - v[a * 2]) * (v[c * 2 + 1] - v[a * 2 + 1]) - (v[b * 2 + 1] - v[a * 2 + 1]) * (v[c * 2] - v[a * 2]); if (s > 0) S.tri(q(a), q(c), q(b), col); else S.tri(q(a), q(b), q(c), col); }
}
// Lo pintado en el suelo: la raya del centro en la carretera y la avenida, y las flechas de las de un solo sentido. No se pinta en los cruces
// La avenida la lleva también con su empedrado de siempre; con lo demás, solo si es alquitrán y cabe
const conRaya = (t, k) => ((k || SUYO[t]) === SUYO[t] ? t === 'carretera' || t === 'avenida' : !!FIRMES[k].raya && ['carretera', 'avenida', 'ancha'].includes(t));
function rayas(S, c, calles, y) {
  const Z = porSuelos(c), raya = !c.s && Z.some((q) => conRaya(c.t, q.k)); if (!raya && !c.s) return; let l0 = 0; for (const q of Z) { q.a = l0; q.b = l0 += largo(q.e); q.r = conRaya(c.t, q.k); } const pinta = (a, b) => Z.some((q) => q.r && a > q.a - 0.01 && b < q.b + 0.01), e = eje(c), otras = calles.filter((o) => o !== c && !esPlaza(o)).map((o) => ({ e: eje(o), f: TIPOS[o.t].r + 1 })), col = new THREE.Color(BLANCO); S.capa = 0;
  const L = []; let s = 0; for (let i = 1; i < e.length; i++) { const l = dist(e[i - 1], e[i]); L.push([s, l, e[i - 1], e[i]]); s += l; } const en = (d) => { const q = L.find((k) => d <= k[0] + k[1]) || L[L.length - 1], t = (d - q[0]) / (q[1] || 1), u = [(q[3][0] - q[2][0]) / q[1], (q[3][1] - q[2][1]) / q[1]]; return { q: mezcla(q[2], q[3], t), u }; };
  const libre = (q) => otras.every((o) => { for (let i = 1; i < o.e.length; i++) { const a = o.e[i - 1], b = o.e[i], x = b[0] - a[0], z = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * z) / (x * x + z * z || 1))); if (Math.hypot(q[0] - a[0] - x * t, q[1] - a[1] - z * t) < o.f) return false; } return true; });
  const p = (k, a, b) => [(k.q[0] + k.u[0] * a - k.u[1] * b) * E, y * E, (k.q[1] + k.u[1] * a + k.u[0] * b) * E], tri = (a, b, d) => { const w = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]); if (w > 0) S.tri(a, d, b, col); else S.tri(a, b, d, col); };
  if (raya) for (let d = 2; d < s - 3; d += 6) { if (!pinta(d, d + 2.6)) continue; const a = en(d), b = en(d + 2.6); if (!libre(a.q) || !libre(b.q)) continue; const v = [p(a, 0, -0.1), p(a, 0, 0.1), p(b, 0, 0.1), p(b, 0, -0.1)]; tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]); }
  if (c.s) { const n = Math.max(1, Math.round(s / 26)); for (let i = 0; i < n; i++) { const k = en(((i + 0.5) * s) / n); if (!libre(k.q)) continue; const g = Math.min(1, TIPOS[c.t].r / 2.4); tri(p(k, 1.9 * g, 0), p(k, 0.3 * g, -0.75 * g), p(k, 0.3 * g, 0.75 * g)); const v = [p(k, 0.35 * g, -0.2 * g), p(k, 0.35 * g, 0.2 * g), p(k, -1.7 * g, 0.2 * g), p(k, -1.7 * g, -0.2 * g)]; tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]); } }
}
// Las calzadas de un tipo de calle cuando alguna lleva otro suelo. Donde se juntan, cada una va un paso por encima de la de debajo: primero por el
// suelo que lleven (ORDEN) y, entre dos de adoquín, manda la que sigue de largo. Devuelve cuántos pasos ha hecho falta subir
function firmes(S, t, L, calles, y0) {
  const r = TIPOS[t].r, T = L.flatMap((c) => porSuelos(c).map((q, i) => ({ id: `${c.id}/${i}`, c, t, k: q.k || SUYO[t], e: q.e, p: q.e.map((v) => [v[0], v[1], 0]), L: largo(q.e) }))), todas = [...calles.filter((c) => c.t !== t), ...T], N = [];
  const puntas = todas.filter((c) => !esPlaza(c)).flatMap((c) => [[c, c.p[0], 0], [c, c.p[c.p.length - 1], 1]]), n = (o) => ORDEN.indexOf(o.k), acabaEn = (a, b) => [a.e[0], a.e[a.e.length - 1]].some((q) => cercaDe(b.e, q[0], q[1]).d < r - 0.1);
  const bajo = (a, b) => { if (a.k !== b.k) return n(a) < n(b); const u = acabaEn(a, b), v = acabaEn(b, a); return u !== v ? u : Math.abs(a.L - b.L) > 0.01 ? a.L < b.L : a.id < b.id; };
  // Cómo acaba: redonda si se junta con otras; recta si no hay ninguna, o si solo sigue otra igual de ancha y queda debajo. raja: ahí cambia el suelo
  for (const o of T) { o.junta = [0, 1].map((f) => { const q = f ? o.p[o.p.length - 1] : o.p[0], V = puntas.filter(([c, p]) => c !== o && dist(p, q) < 0.3); return V.length === 1 && V[0][0].t === t && (V[0][0].k !== o.k || FIRME[o.k].gira) && bajo(V[0][0], o) ? (V[0][0].k !== o.k ? 2 : 0) : V.length ? 1 : 0; }); }
  for (const k of ORDEN) {
    const P = T.filter((o) => o.k === k); if (!P.length) continue; if (!FIRME[k].gira) { N.push({ k, P: P.map((o) => ({ o, e: o.e, b: cajaDe(o.e) })) }); continue; }
    for (const o of P) for (const q of cinta(o, r)) N.push({ k, ...q, P: [{ o, e: q.e, b: cajaDe(q.e) }] });
  }
  // Quién toca a quién, y a qué altura va cada uno
  const roza = (a, b) => a.P.some((p) => b.P.some((q) => p.o !== q.o && p.b[0] - 2 * r < q.b[2] && q.b[0] - 2 * r < p.b[2] && p.b[1] - 2 * r < q.b[3] && q.b[1] - 2 * r < p.b[3] && cerca2(p.e, q.e) < 2 * r - 0.05));
  const debajo = N.map((a, i) => N.filter((b, j) => i !== j && (a.k !== b.k ? n(b) < n(a) : bajo(b.P[0].o, a.P[0].o)) && roza(a, b))), alto = new Map(), sube = (a) => { if (alto.has(a)) return alto.get(a); alto.set(a, 0); let m = 0; for (const b of debajo[N.indexOf(a)]) m = Math.max(m, sube(b) + 1); alto.set(a, m); return m; }; let tope = 0;
  for (const a of N) {
    const f = FIRME[a.k], y = y0 + sube(a) * PASO, col = new THREE.Color(PINTA[t].capa === f.capa ? PINTA[t].c : f.c); tope = Math.max(tope, sube(a)); S.capa = f.gira ? girada(f.capa, a.d[0], a.d[1]) : f.capa;
    if (f.gira) { for (const [p, q, s] of a.T) llano(S, p, q, s, y, col); continue; } const red = crearRed(a.P.map((p) => p.o), null, todas); red.C.forEach((c, i) => { c.junta = a.P[i].o.junta.map((j) => j === 1); }); for (const m of manchas(red.contornos('r'))) rellena(S, m, y, col);
  }
  // Donde una calle cambia de suelo, una hilera de piedra que la cruza
  S.capa = CAPA.losa; const pie = new THREE.Color(BORDILLO); for (const o of T) o.junta.forEach((j, f) => { if (j !== 2) return; const e = o.e, m = e.length, q = f ? e[m - 1] : e[0], v = f ? e[m - 2] : e[1], l = dist(q, v), u = [((q[0] - v[0]) / l) * 0.13, ((q[1] - v[1]) / l) * 0.13], w = [(-u[1] / 0.13) * r, (u[0] / 0.13) * r], x = (a, b) => [q[0] + u[0] * a + w[0] * b, q[1] + u[1] * a + w[1] * b], h = y0 + (tope + 1) * PASO; llano(S, x(-1, -1), x(1, -1), x(1, 1), h, pie); llano(S, x(-1, -1), x(1, 1), x(-1, 1), h, pie); });
  return T.some((o) => o.junta.includes(2)) ? tope + 1 : tope;
}
const cerca2 = (a, b) => { let m = 1e9; for (const [p, q] of [[a, b], [b, a]]) for (const v of p) m = Math.min(m, cercaDe(q, v[0], v[1]).d); if (m > 0.5) for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) { const p = a[i - 1], q = a[i], u = b[j - 1], v = b[j], x = q[0] - p[0], z = q[1] - p[1], g = v[0] - u[0], h = v[1] - u[1], D = x * h - z * g; if (Math.abs(D) < 1e-9) continue; const s = ((u[0] - p[0]) * h - (u[1] - p[1]) * g) / D, k = ((u[0] - p[0]) * z - (u[1] - p[1]) * x) / D; if (s >= 0 && s <= 1 && k >= 0 && k <= 1) return 0; } return m; };
const llano = (S, a, b, c, y, col) => { const P = (q) => [q[0] * E, y * E, q[1] * E], w = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(w) < 1e-7) return; if (w > 0) S.tri(P(a), P(c), P(b), col); else S.tri(P(a), P(b), P(c), col); };
// Una calle de adoquines, a trozos: en las curvas, cada doce grados las hileras vuelven a ponerse derechas, como al empedrar de verdad.
// Devuelve [{ e: por dónde va el trozo, d: hacia dónde, T: sus triángulos }]
function cinta(o, r) {
  const e = o.e, n = e.length, D = []; for (let i = 0; i < n - 1; i++) { const l = dist(e[i], e[i + 1]) || 1; D.push([(e[i + 1][0] - e[i][0]) / l, (e[i + 1][1] - e[i][1]) / l]); }
  const lado = e.map((q, i) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(n - 2, i)], x = -(a[1] + b[1]), z = a[0] + b[0], l = Math.hypot(x, z) || 1, k = r / Math.max(0.4, l / 2); return [(x / l) * k, (z / l) * k]; }), en = (i, s) => [e[i][0] + lado[i][0] * s, e[i][1] + lado[i][1] * s], R = [];
  for (let a = 0, b = 1; b < n; b++) if (b === n - 1 || D[a][0] * D[b][0] + D[a][1] * D[b][1] < 0.978) { const l = dist(e[a], e[b]) || 1, q = { e: e.slice(a, b + 1), d: [(e[b][0] - e[a][0]) / l, (e[b][1] - e[a][1]) / l], T: [] }; for (let i = a; i < b; i++) q.T.push([en(i, -1), en(i + 1, -1), en(i + 1, 1)], [en(i, -1), en(i + 1, 1), en(i, 1)]); R.push(q); a = b; }
  o.junta.forEach((j, f) => { if (j !== 1) return; const q = f ? e[n - 1] : e[0], d = f ? D[n - 2] : D[0].map((v) => -v), at = (k) => { const g = (k / 10) * Math.PI, c = Math.cos(g) * r, s = Math.sin(g) * r; return [q[0] - d[1] * c + d[0] * s, q[1] + d[0] * c + d[1] * s]; }, t = f ? R[R.length - 1] : R[0]; for (let k = 0; k < 10; k++) t.T.push([q, at(k), at(k + 1)]); }); return R;
}
// Plazas: el suelo, la cenefa del borde, las tiras que lo cuadriculan y el redondel de lo que va en medio
const SUELO = { losa: { capa: CAPA.losa, c: 0xE3D8BF, d: 0xC9B78E, cada: 5 }, empedrado: { capa: CAPA.empedrado, c: 0xCDC0A2, d: 0xE9E1CF, cada: 5 }, albero: { capa: CAPA.tierra, c: 0xDFB568, d: 0xE9DFC8, cada: 0 }, ladrillo: { capa: CAPA.paseo, c: 0xC07A57, d: 0xE6D9BE, cada: 3.8 }, adoquin: { capa: CAPA.adoquin, gira: 1, c: 0xA3A29E, d: 0xDDD6C6, cada: 5 }, tostado: { capa: CAPA.adoquin, gira: 1, c: 0xB9A083, d: 0xE6DCC8, cada: 5 }, espiga: { capa: CAPA.espiga, gira: 1, c: 0xB07F69, d: 0xE6D9BE, cada: 0 } };
const RUEDO = { fuente: 5.2, templete: 5, arbol: 3.9 };
function plazas(S, L, calles, y) {
  for (const k of Object.keys(SUELO)) { const M = L.filter((c) => (SUELO[c.k] ? c.k : 'losa') === k); if (!M.length) continue; const s = SUELO[k]; S.capa = s.capa; const col = new THREE.Color(s.c); for (const f of manchas(crearRed(M, null, calles).contornos('r'))) { if (s.gira) { const m = M.find((c) => aContorno(eje(c), ...f.p[0]) < 1) || M[0], g = mide(m).a; S.capa = girada(s.capa, Math.cos(g), Math.sin(g)); } rellena(S, f, y, col); } }
  const otras = calles.filter((c) => !esPlaza(c)).map((c) => ({ e: eje(c), f: TIPOS[c.t].f }));
  for (const c of L) {
    const s = SUELO[c.k] || SUELO.losa, e = eje(c), n = e.length - 1, { a, c: O, hondo } = mide(c), col = new THREE.Color(s.d), y1 = y + 0.012, area = areaDe(e.slice(0, -1)) > 0 ? 1 : -1, P = (q, h) => [q[0] * E, h * E, q[1] * E]; S.capa = CAPA.losa;
    const cuad = (A, B, C, D, h, k = col) => { for (const [p, q, r] of [[A, B, C], [A, C, D]]) { if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) S.tri(P(p, h), P(r, h), P(q, h), k); else S.tri(P(p, h), P(q, h), P(r, h), k); } };
    const tapado = (x, z) => otras.some((o) => cercaDe(o.e, x, z).d < o.f - 0.1) || L.some((o) => o !== c && aContorno(eje(o), x, z) < 0.05);
    // la cenefa, donde no se entra por una calle ni sigue otra plaza
    const N = e.slice(0, -1).map((q, i) => { const p = e[(i + n - 1) % n], r = e[i + 1], u = dist(p, q) || 1, v = dist(q, r) || 1, A = [(-(q[1] - p[1]) / u) * area, ((q[0] - p[0]) / u) * area], B = [(-(r[1] - q[1]) / v) * area, ((r[0] - q[0]) / v) * area], x = A[0] + B[0], z = A[1] + B[1], l = Math.hypot(x, z) || 1, m = 1 / Math.max(0.5, l / 2); return [(x / l) * m, (z / l) * m]; }), en = (i, d) => [e[i][0] + N[i % n][0] * d, e[i][1] + N[i % n][1] * d];
    for (let i = 0; i < n; i++) { const p = e[i], q = e[i + 1], k = Math.max(1, Math.ceil(dist(p, q) / 1.5)), A = en(i, 0.25), B = [q[0] + N[(i + 1) % n][0] * 0.25, q[1] + N[(i + 1) % n][1] * 0.25], C = [q[0] + N[(i + 1) % n][0] * 0.95, q[1] + N[(i + 1) % n][1] * 0.95], D = en(i, 0.95); for (let j = 0; j < k; j++) { const u = j / k, v = (j + 1) / k, m = mezcla(p, q, (u + v) / 2); if (!tapado(...m)) cuad(mezcla(A, B, u), mezcla(A, B, v), mezcla(D, C, v), mezcla(D, C, u), y1); } }
    // las tiras, en las dos direcciones, siguiendo su lado más largo
    const r = hondo > 3 ? RUEDO[c.f || 'arbol'] * Math.min(1, (hondo - 1.4) / 4.9) || 0 : 0;
    if (s.cada) for (const g of [a, a + Math.PI / 2]) {
      const ux = Math.cos(g), uz = Math.sin(g), D = e.map((q) => (q[0] - O[0]) * -uz + (q[1] - O[1]) * ux), lo = Math.ceil(Math.min(...D) / s.cada), hi = Math.floor(Math.max(...D) / s.cada);
      for (let k = lo; k <= hi; k++) { const d = k * s.cada, X = []; for (let i = 0; i < n; i++) if (D[i] > d !== D[i + 1] > d) { const q = mezcla(e[i], e[i + 1], (d - D[i]) / (D[i + 1] - D[i])); X.push((q[0] - O[0]) * ux + (q[1] - O[1]) * uz); } X.sort((p, q) => p - q);
        for (let i = 0; i + 1 < X.length; i += 2) { const T = [[X[i] + 0.9, X[i + 1] - 0.9]], w = r > Math.abs(d) ? Math.sqrt(r * r - d * d) : 0; if (w && T[0][0] < -w && T[0][1] > w) T.splice(0, 1, [T[0][0], -w], [w, T[0][1]]); for (const [p, q] of T) if (q - p > 0.5) { const at = (v, b) => [O[0] + ux * v - uz * (d + b), O[1] + uz * v + ux * (d + b)]; cuad(at(p, -0.13), at(q, -0.13), at(q, 0.13), at(p, 0.13), y1); } } }
    }
    if (r > 1.5) { const m = 28, at = (i, k) => [O[0] + Math.cos((i / m) * Math.PI * 2) * k, O[1] + Math.sin((i / m) * Math.PI * 2) * k]; for (let i = 0; i < m; i++) cuad(at(i, r), at(i + 1, r), at(i + 1, r - 0.4), at(i, r - 0.4), y1 + 0.004); }
  }
}
// calles: las del pueblo · red, F: su red y los contornos de fachada, si ya están hechos. Devuelve { geo, R }
// sopa: dónde se echan los triángulos (para tenderlos sobre las cuestas) · viejas: calles de antes, por casillas
export function sueloCalles(calles, red, F, mat, { sopa = new Soup(), viejas = null } = {}) {
  const S = sopa, con = (f) => calles.filter(f);
  // Aceras: todo lo que hay entre la calzada y las fachadas, donde la calle la lleva
  const A = con((c) => TIPOS[c.t].acera), Fa = A.length === calles.length ? F : A.length ? crearRed(A, viejas, calles).contornos('f') : [], R = red.contornos('r');
  S.capa = CAPA.paseo; _c.set(BALDOSA); const cb = _c.clone(); for (const f of manchas(Fa)) rellena(S, f, ACERA, cb);
  // Calzadas, de la más humilde a la principal: cada una encima de la anterior
  let y = ACERA + 0.012; const orden = ['camino', 'paseo', 'callejon', 'calle', 'plaza', 'ancha', 'avenida', 'carretera'], alto = {};
  for (const t of orden) { const L = con((c) => c.t === t); if (!L.length) continue; if (t === 'plaza') { plazas(S, L, calles, y); alto.plaza = y; y += 0.022; continue; } if (L.some((c) => c.k || c.kr)) { const n = firmes(S, t, L, calles, t === 'camino' ? CALZADA : y); alto[t] = (t === 'camino' ? CALZADA : y) + n * PASO; y += PASO * (n + 1); continue; } const s = PINTA[t]; S.capa = s.capa; const col = new THREE.Color(s.c), r = L.length === calles.length ? R : crearRed(L, null, calles).contornos('r'); for (const f of manchas(r)) rellena(S, f, t === 'camino' ? CALZADA : y, col); alto[t] = t === 'camino' ? CALZADA : y; y += PASO; }
  for (const c of calles) if (!esPlaza(c)) rayas(S, c, calles, alto[c.t] + 0.03);
  // Bordillo: una cinta clara a ras, entre calzada y acera
  // (se corta donde la cruza una carretera, que no lleva acera y va por encima)
  if (A.length) { S.capa = CAPA.losa; const col = new THREE.Color(BORDILLO), corta = con((c) => c.t === 'carretera').map((c) => { const e = eje(c); return { e, r: TIPOS[c.t].r - 0.05, b: cajaDe(e) }; }), Z = con(esPlaza).map(eje), ruedan = con((c) => TIPOS[c.t].coches).map((c) => ({ e: eje(c), r: TIPOS[c.t].r + 0.3 })), tapada = (x, z) => (Z.some((e) => aContorno(e, x, z) < 0) && !ruedan.some((q) => cercaDe(q.e, x, z).d < q.r)) || corta.some((q) => x > q.b[0] - q.r && z > q.b[1] - q.r && x < q.b[2] + q.r && z < q.b[3] + q.r && cercaDe(q.e, x, z).d < q.r); for (const l of A.length === calles.length ? R : crearRed(A, null, calles).contornos('r')) { const n = l.p.length, g = 0.24, N = l.p.map((p, i) => { const a = l.p[(i + n - 1) % n], b = l.p[(i + 1) % n], x = b[0] - a[0], z = b[1] - a[1], k = Math.hypot(x, z) || 1; return [z / k, -x / k]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = l.p[i], b = l.p[j], h = (ACERA + 0.05) * E, w = (p, m, d, y) => [(p[0] + m[0] * d) * E, y, (p[1] + m[1] * d) * E], k = corta.length || Z.length ? Math.ceil(dist(a, b) / 0.5) : 1; let de = 0; for (let u = 0; u < k; u++) { const m = mezcla(a, b, (u + 0.5) / k), no = (corta.length || Z.length) && tapada(m[0], m[1]); if (no || u === k - 1) { const t0 = de / k, t1 = (no ? u : k) / k; if (t1 > t0) { const p = mezcla(a, b, t0), q = mezcla(a, b, t1), P = mezcla(N[i], N[j], t0), Q = mezcla(N[i], N[j], t1); S.quad(w(p, P, 0, h), w(q, Q, 0, h), w(q, Q, g, h), w(p, P, g, h), col); } de = u + 1; } } } } }
  return { malla: S.mesh(mat), R };
}
