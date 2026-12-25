// Marcas sobre el pueblo: la calle que se va a trazar, las casas que se van a levantar o a quitar y lo que está elegido.
// Medidas en metros. suelo(x, z): altura del terreno · alto(id): lo que mide una casa ya hecha · cambia(): hay que volver a dibujar
import * as THREE from '../lib/three.min.js';
import earcut from '../lib/earcut.js';
import { eje, dist, mezcla, esPlaza, TIPOS } from './trazado.js';
import { centroDe } from './solares.js';

const E = 0.1, VERDE = 0x3C9C6B, ROJO = 0xD2493A, ORO = 0xF2B632, _c = new THREE.Color();
const infla = (P, g) => { const c = centroDe(P); return P.map((p) => { const l = dist(p, c) || 1; return [p[0] + ((p[0] - c[0]) / l) * g, p[1] + ((p[1] - c[1]) / l) * g]; }); };
// Trocea los tramos largos, para que la marca siga las cuestas
const fino = (P) => { const R = []; P.forEach((q, i) => { if (i) { const p = P[i - 1], n = Math.ceil(dist(p, q) / 4); for (let k = 1; k < n; k++) R.push(mezcla(p, q, k / n)); } R.push(q); }); return R; };

export function crearMarcas({ grupo, alto = () => 6, suelo = () => 0, cambia = () => {} }) {
  const cuerpo = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false }), raya = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false }); let puestas = [];
  function limpia() { for (const m of puestas) { grupo.remove(m); m.geometry.dispose(); } puestas = []; cambia(); }
  function pinta(V, C, mat, orden) { if (!V.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, mat); m.renderOrder = orden; m.frustumCulled = false; grupo.add(m); puestas.push(m); }
  // planta: { poly, mal, y }, lo que ocupa un edificio que se está colocando, a la altura y
  // { calle: { p, t, mal } (o una plaza), dedo: por dónde se va dibujando, casas: [{ poly, mal, alto }], quita: [casas], elegida: casa, via: calle elegida, vias: [por dónde van las elegidas] }
  function pon(o) {
    limpia(); if (!o) return; const V = [], C = [], W = [], D = [];
    const put = (A, B, col, k, ...q) => { _c.set(col).multiplyScalar(k); for (const p of q) { A.push(p[0] * E, p[1] * E, p[2] * E); B.push(_c.r, _c.g, _c.b); } }, cuad = (A, B, col, k, a, b, c, d) => put(A, B, col, k, a, b, c, a, c, d);
    // h: altura sobre el suelo, o absoluta si se da y0
    const cinta = (P0, w, h, col, cerrada = true, y0 = null) => { const P = fino(cerrada ? [...P0, P0[0]] : P0), y = (q) => h + (y0 != null ? y0 : suelo(q[0], q[1])); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = dist(a, b) || 1, x = (-(b[1] - a[1]) / l) * w, z = ((b[0] - a[0]) / l) * w, p = y(a), q = y(b); cuad(W, D, col, 1, [a[0] - x, p, a[1] - z], [b[0] - x, q, b[1] - z], [b[0] + x, q, b[1] + z], [a[0] + x, p, a[1] + z]); } };
    const bloque = (P, h, col) => { const y0 = suelo((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2), t = y0 + h; for (let i = 1; i < P.length - 1; i++) put(V, C, col, 1, [P[0][0], t, P[0][1]], [P[i][0], t, P[i][1]], [P[i + 1][0], t, P[i + 1][1]]); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; cuad(V, C, col, 0.72 + (0.2 * Math.abs(b[0] - a[0])) / (dist(a, b) || 1), [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], t, b[1]], [a[0], t, a[1]]); } cinta(P, 0.12, 0.25, col, true, y0); };
    if (o.calle && esPlaza(o.calle)) { // una plaza: la mancha, a trozos pequeños para que siga las cuestas, y su borde
      const e = eje(o.calle).slice(0, -1), T = earcut(e.flat(), null, 2), y = (q) => [q[0], suelo(q[0], q[1]) + 0.3, q[1]], col = o.calle.mal ? ROJO : 0xF6E7C2;
      const parte = (a, b, c, n) => { const l = [dist(b, c), dist(c, a), dist(a, b)], m = Math.max(...l); if (n > 9 || m < 6) { put(V, C, col, 1, y(a), y(b), y(c)); return; } const k = l.indexOf(m), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], x = mezcla(q, r, 0.5); parte(p, q, x, n + 1); parte(p, x, r, n + 1); };
      for (let i = 0; i < T.length; i += 3) parte(e[T[i]], e[T[i + 1]], e[T[i + 2]], 0); cinta(e, 0.2, 0.34, o.calle.mal ? ROJO : VERDE);
    } else if (o.calle) {
      const col = o.calle.mal ? ROJO : 0xF6E7C2, borde = o.calle.mal ? ROJO : VERDE, e = fino(eje({ p: o.calle.p, t: o.calle.t })), r = TIPOS[o.calle.t].f, A = [], B = [], y = (q, h) => [q[0], suelo(q[0], q[1]) + h, q[1]];
      for (let i = 0; i < e.length; i++) { const a = e[Math.max(0, i - 1)], b = e[Math.min(e.length - 1, i + 1)], l = dist(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; A.push([e[i][0] + n[0] * r, e[i][1] + n[1] * r]); B.push([e[i][0] - n[0] * r, e[i][1] - n[1] * r]); }
      for (let i = 0; i < e.length - 1; i++) cuad(V, C, col, 1, y(A[i], 0.3), y(A[i + 1], 0.3), y(B[i + 1], 0.3), y(B[i], 0.3)); cinta(A, 0.16, 0.32, borde, false); cinta(B, 0.16, 0.32, borde, false);
    }
    for (const h of o.casas || []) bloque(h.poly, h.alto || 6, h.mal ? ROJO : VERDE); for (const c of o.quita || []) bloque(c.poly, alto(c.id) + 0.4, ROJO);
    if (o.elegida) { const P = o.elegida.poly, y0 = o.elegida.y != null ? o.elegida.y : suelo((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); cinta(infla(P, 0.25), 0.2, 0.3, ORO); cinta(infla(P, 0.1), 0.1, (o.elegida.alto || alto(o.elegida.id)) + 0.3, ORO, true, y0); }
    if (o.planta) { const q = o.planta, P = q.poly, y = q.y + 0.35, k = q.mal ? ROJO : VERDE; cuad(V, C, k, 1, [P[0][0], y, P[0][1]], [P[1][0], y, P[1][1]], [P[2][0], y, P[2][1]], [P[3][0], y, P[3][1]]); cinta(P, 0.25, 0.4, ORO, true, q.y); cinta(P.slice(0, 2), 0.45, 0.45, q.mal ? ROJO : 0xFFF3CF, false, q.y); }
    if (o.dedo && o.dedo.length > 1) cinta(o.dedo, 0.22, 0.42, ORO, false);
    if (o.via) cinta(eje(o.via), 0.35, 0.4, ORO, false); for (const e of o.vias || []) cinta(e, 0.35, 0.4, ORO, false);
    pinta(V, C, cuerpo, 5); pinta(W, D, raya, 6); cambia();
  }
  return { pon, limpia, suelta() { limpia(); cuerpo.dispose(); raya.dispose(); } };
}
