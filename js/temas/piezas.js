// Piezas que comparten el cine, el teatro y el museo por dentro: telas con pliegues, butacas, cordones, apliques, y láminas que se pintan cuando llega su imagen.
// En metros. Las que reciben un taller (js/casa-taller.js) son muebles: se ponen con k.pon (js/visitas/montaje.js).
import * as THREE from '../lib/three.min.js';
import { mat, madera, M } from '../casa-taller.js';
import { ORO, ORO2 } from '../visitas/cosas.js';
import { hoja } from '../visitas/obra.js';

const PI = Math.PI;
export const IZQ = PI / 2, DER = -PI / 2, ATRAS = PI;
export const GRANA = mat(0x8E1F2C, 'tela', 0.9), GRANA2 = mat(0x6E1622, 'tela', 0.95), CAOBA = madera(0x5E2F1E, 0.38), NEGRO = mat(0x0E0C0D, 'liso', 0.95), HUESO = mat(0xF3EAD6, 'cal', 0.85), LUZ_CALIDA = mat(0xFFE3AE, 'liso', 1, 0, 0.95);
export const quieto = () => document.documentElement.classList.contains('rm');
export const veces = (n, f) => { for (let i = 0; i < n; i++) f(i); };

// Tela colgada, de x = 0 a w y de y = 0 a h, mirando a +z y a −z. p: ancho de cada pliegue · f: cuánto sobresale · recoge: de 0 a 1, cuánto se estrecha a media altura, como si la sujetara un cordón
export function pano(c, m, w, h, x, y, z, { p = 0.26, f = 0.055, recoge = 0, a = 5, ry = 0, filo = null } = {}) {
  const n = Math.max(4, Math.round((w / p) * a)), F = recoge ? 8 : 1, P = [], N = [], U = [], R = (v) => 1 - recoge * Math.exp(-(((v - 0.42) / 0.24) ** 2)), pt = (i, j) => { const u = i / n, v = j / F; return [u * w * R(v), v * h, Math.sin(u * (w / p) * 2 * PI) * f * (0.65 + 0.35 * (1 - v))]; }, nor = (i) => { const d = Math.cos((i / n) * (w / p) * 2 * PI) * f * ((2 * PI) / p), l = Math.hypot(d, 1); return [-d / l, 0, 1 / l]; };
  for (let j = 0; j < F; j++) for (let i = 0; i < n; i++) for (const s of [1, -1]) for (const [q, r] of s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const v = pt(i + q, j + r), k = nor(i + q); P.push(v[0], v[1], v[2] - (s < 0 ? 0.004 : 0)); N.push(k[0] * s, 0, k[2] * s); U.push(v[0] * 6, v[1] * 6); }
  c.push(x, y, z, ry); c.add(m, P, N, U); if (filo) c.box(filo, w * R(0), 0.07, f * 2.2, (w * R(0)) / 2, 0.03, 0, { b: 0 }); c.pop();
}
// Guardamalleta: ondas de tela por arriba, con su galón
export function ondas(c, m, w, h, x, y, z, n = 7, oro = ORO) {
  const a = w / n; veces(n, (i) => { const L = [[-a / 2, 0], [-a / 2, -h * 0.55]]; veces(9, (k) => { const t = (k + 1) / 10; L.push([-a / 2 + a * t, -h * 0.55 - Math.sin(t * PI) * h * 0.45]); }); L.push([a / 2, -h * 0.55], [a / 2, 0]); const X = x - w / 2 + a * (i + 0.5); c.tabla(i % 2 ? m : { ...m, c: new THREE.Color(m.c).multiplyScalar(0.86).getHex() }, L.reverse(), 0.05, X, y, z + (i % 2) * 0.012, { b: 0 }); c.tubo(oro, Array.from({ length: 7 }, (_, k) => [X - a / 2 + (a * k) / 6, y - h * 0.55 - Math.sin((k / 6) * PI) * h * 0.45, z + 0.035]), 0.016, { n: 8, seg: 4 }); c.cil(oro, 0.012, 0.022, 0.12, X - a / 2, y - h * 0.55 - 0.13, z + 0.035, { seg: 6, b: 0 }); });
}
// Butaca de sala, con el asiento bajado · n: su número, para que no todas sean iguales
export function butaca(c, a) {
  const t = a.t || GRANA, m = a.m || CAOBA, w = a.w || 0.5; c.box(m, 0.045, 0.6, 0.46, -w / 2 - 0.022, 0, 0, { b: 0 }); if (a.fin) c.box(m, 0.045, 0.6, 0.46, w / 2 + 0.022, 0, 0, { b: 0 });
  c.box(t, w - 0.01, 0.1, 0.42, 0, 0.36, 0.02, { b: 0.025 }); c.push(0, 0.42, -0.2, 0, 1, -0.17); c.box(t, w - 0.01, 0.52, 0.075, 0, 0, 0, { b: 0.025 }); c.box(m, w, 0.05, 0.05, 0, 0.5, -0.005, { b: 0.012 }); c.box(m, w, 0.5, 0.02, 0, 0, -0.045, { b: 0 }); c.pop();
  for (const s of a.fin ? [-1, 1] : [-1]) c.box(m, 0.07, 0.035, 0.36, s * (w / 2 + 0.022), 0.6, 0.03, { b: 0.01 }); c.box(NEGRO, w, 0.03, 0.05, 0, 0, -0.1, { b: 0 });
}
// Aplique de pared: copa de cristal escalonada que alumbra hacia arriba
export function aplique(c, a = {}) { const s = a.s || 1; c.box(ORO2, 0.16 * s, 0.5 * s, 0.03, 0, -0.32 * s, 0.015, { b: 0.008 }); veces(3, (i) => c.torno(i % 2 ? ORO : LUZ_CALIDA, [[0.02, 0], [(0.09 + i * 0.045) * s, 0.02 * s], [(0.1 + i * 0.045) * s, 0.1 * s], [(0.085 + i * 0.045) * s, 0.1 * s]], 0, (-0.14 + i * 0.1) * s, 0.06, { seg: 14, arc: PI, ry: -PI / 2 })); }
// Postes con cordón, de punto a punto
export function cordon(c, L) { L.forEach(([x, z], i) => { c.torno(ORO, [[0, 0], [0.15, 0], [0.15, 0.02], [0.05, 0.05], [0.022, 0.09], [0.022, 0.9], [0.04, 0.93], [0.045, 0.98], [0, 1.02]], x, 0, z, { seg: 12 }); const q = L[i + 1]; if (q) c.tubo(GRANA, [0, 0.25, 0.5, 0.75, 1].map((t) => [x + (q[0] - x) * t, 0.9 - Math.sin(t * PI) * 0.22, z + (q[1] - z) * t]), 0.02, { n: 14, seg: 6 }); }); }
// Puerta cerrada, con su marco. dos: de dos hojas
export function puerta(c, { w = 0.9, h = 2.1, m = CAOBA, marco = ORO2, cristal = 0, dos = false } = {}) { const n = dos ? 2 : 1; veces(n, (i) => { const s = i ? -1 : 1; c.push(-s * (w / 2), 0, 0.03); if (s < 0) c.m.scale(new THREE.Vector3(-1, 1, 1)); hoja(c, m, w / n - 0.006, h, { cristal, filas: 3 }); c.pop(); }); for (const s of [-1, 1]) c.box(marco, 0.09, h + 0.09, 0.07, s * (w / 2 + 0.045), 0, 0.035, { b: 0.01 }); c.box(marco, w + 0.18, 0.09, 0.07, 0, h, 0.035, { b: 0.01 }); }
// Marco dorado con molduras, alrededor de un hueco de w × h centrado en el origen
export function marco(c, w, h, g = 0.12, m = ORO, m2 = ORO2) { for (const [a, b, d, f] of [[g, 0.05, 0, m2], [g * 0.62, 0.085, g * 0.2, m], [g * 0.2, 0.06, g * 0.02, m]]) { for (const s of [-1, 1]) { c.box(f, w + 2 * (d + a), a, b, 0, s > 0 ? h / 2 + d : -h / 2 - d - a, b / 2, { b: Math.min(0.02, a * 0.3), g: 0 }); c.box(f, a, h + 2 * d, b, s * (w / 2 + d + a / 2), -h / 2 - d, b / 2, { b: Math.min(0.02, a * 0.3), g: 1 }); } } }

// ---------------- Lo que no es mueble ----------------
// Lámina con su propio dibujo: se pinta y se repinta cuando se quiera. El centro, en (x, y, z) desde el cero del edificio
export function lienzo(k, { w, h, px = 256, x, y, z, giro = 0, brillo = 0.9, mip = true }) {
  const c = document.createElement('canvas'); c.width = Math.round(px); c.height = Math.round((px * h) / w); const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; if (!mip) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; }
  const mt = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); mt.color.setScalar(brillo); const m = k.malla(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt)); m.position.set(x, y, z); m.rotation.y = giro; m.userData.suelta = () => { m.geometry.dispose(); mt.dispose(); tex.dispose(); };
  return { m, c, g, tex, mt, sitio: { x, y, z, giro, w, h }, pinta(f) { g.setTransform(1, 0, 0, 1, 0, 0); f(g, c.width, c.height); tex.needsUpdate = true; } };
}
// A qué distancia corta un rayo a una lámina vista de frente, o null
export function corta(o, d, q) { const nx = Math.sin(q.giro), nz = Math.cos(q.giro), b = d.x * nx + d.z * nz; if (b > -1e-4) return null; const t = ((q.x - o.x) * nx + (q.z - o.z) * nz) / b; if (t < 0.2) return null; const px = o.x + d.x * t - q.x, py = o.y + d.y * t - q.y, pz = o.z + d.z * t - q.z; return Math.abs(px * nz - pz * nx) < q.w / 2 && Math.abs(py) < q.h / 2 ? t : null; }
// El más cercano de una lista de { sitio, hace } o { sitio, asiento(): dónde sentarse, o null }
export const toca = (L, tope = 30) => (o, d) => { let m = null; for (const l of L) { const t = corta(o, d, l.sitio); if (t == null || t >= (m ? m.d : tope)) continue; if (!l.asiento) m = { d: t, hace: l.hace }; else { const s = l.asiento(); if (s) m = { d: t, asiento: s }; } } return m; };
// Luz que se suma: una malla con la claridad en cada punto. L: [[P (cuatro puntos), claridad en cada uno]…]
export function resplandor(k, L, n = 6) {
  const P = [], C = []; for (const [Q, K] of L) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const u = (i + a) / n, v = (j + b) / n, m = (A, f) => f(A[0]) * (1 - u) * (1 - v) + f(A[1]) * u * (1 - v) + f(A[2]) * u * v + f(A[3]) * (1 - u) * v; for (let e = 0; e < 3; e++) P.push(m(Q, (q) => q[e])); const c = m(K, (q) => q) ** 1.6; C.push(c, c, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const mt = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), m = k.malla(new THREE.Mesh(g, mt)); m.renderOrder = 4; m.userData.suelta = () => { g.dispose(); mt.dispose(); }; return m;
}
