// El sol que entra por las ventanas y se queda en el suelo. Son unas pocas manchas planas que aclaran lo que tienen debajo, sin ninguna luz de verdad:
// la forma del hueco, con sus cristales, llevada hasta el suelo en la dirección del sol. De noche se apagan.
import * as THREE from '../lib/three.min.js';

const ALZA = 0.008, CAPAS = 3; // a qué altura del suelo van · cuántas se ponen, cada vez más pequeñas, para que el borde quede suave
const material = new THREE.MeshBasicMaterial({ color: 0xFFE2B0, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: 5, blendEquation: 100, blendSrc: 208, blendDst: 201, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 }); // lo de debajo × (1 + color)
const TONO = new THREE.Color(0xFFDDA6);
// Recorta el polígono P con el convexo C, dado en el sentido que sea
function corta(P, C) {
  let s = 0; for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; s += a[0] * b[1] - b[0] * a[1]; } const sg = s > 0 ? 1 : -1; let R = P;
  for (let i = 0; i < C.length && R.length > 2; i++) {
    const a = C[i], b = C[(i + 1) % C.length], f = (p) => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), S = [];
    for (let j = 0; j < R.length; j++) { const p = R[j], q = R[(j + 1) % R.length], u = f(p), v = f(q); if (u >= 0) S.push(p); if (u * v < 0) { const t = u / (u - v); S.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } R = S;
  }
  return R;
}
// bocas: [{ w: pared, Q: contorno en la pared, g: lo que hay de pared por fuera, y: suelo, P: planta de la sala }] · dir: hacia dónde está el sol, en las coordenadas del edificio
export function manchas(bocas, dir) {
  const V = [], alto = Math.max(0.42, dir[1]), l = Math.hypot(dir[0], dir[2]) || 1, k = Math.min(1.5, l / alto), dx = (-dir[0] / l) * k, dz = (-dir[2] / l) * k; // lo que avanza por el suelo cada metro de altura
  for (const { w, Q, g, y, P } of bocas) {
    const entra = (dx * w.n[0] + dz * w.n[1]) / k; if (entra < 0.18) continue; const U = Q.map((q) => q[0]), Y = Q.map((q) => q[1]), u0 = Math.min(...U), u1 = Math.max(...U), y0 = Math.min(...Y), y1 = Math.max(...Y), an = u1 - u0, n = Math.max(an > 0.55 ? 2 : 1, Math.round(an / 1.3)), f = y1 - y0 > 1.1 ? [[y0, y0 + (y1 - y0) * 0.64], [y0 + (y1 - y0) * 0.68, y1]] : [[y0, y1]];
    const corre = g * ((dx * w.d[0] + dz * w.d[1]) / (entra * k)), sube = g / (entra * k); // lo que tapa el grueso de la pared
    for (let i = 0; i < n; i++) for (const [a, b] of f) {
      const c0 = u0 + (an * i) / n + 0.05, c1 = u0 + (an * (i + 1)) / n - 0.05, hueco = corta([[c0, a], [c1, a], [c1, b], [c0, b]], Q); if (hueco.length < 3) continue; const vista = corta(hueco, [[u0 + Math.max(0, corre), y0], [u1 + Math.min(0, corre), y0], [u1 + Math.min(0, corre), y1 - sube], [u0 + Math.max(0, corre), y1 - sube]]); if (vista.length < 3) continue;
      const S = vista.map(([u, v]) => [w.a[0] + w.d[0] * u + dx * (v - y), w.a[1] + w.d[1] * u + dz * (v - y)]), cx = S.reduce((q, p) => q + p[0], 0) / S.length, cz = S.reduce((q, p) => q + p[1], 0) / S.length;
      for (let c = 0; c < CAPAS; c++) { const T = corta(S.map(([x, z]) => { const r = Math.hypot(x - cx, z - cz) || 1, m = (r + 0.05 - c * 0.05) / r; return [cx + (x - cx) * m, cz + (z - cz) * m]; }), P); for (let j = 1; j + 1 < T.length; j++) for (const p of [T[0], T[j], T[j + 1]]) V.push(p[0], y + ALZA, p[1]); }
    }
  }
  if (!V.length) return null; const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const x = new THREE.Mesh(m, material); x.renderOrder = 1; x.onBeforeRender = (r) => material.color.copy(TONO).multiplyScalar((r.getRenderTarget() ? 0.26 : 0.0125) * plena); return x; // con el acabado de los niveles altos, la imagen aún no lleva los tonos de la pantalla
}
// v: 1 a pleno sol, 0 de noche
let plena = 1;
export function fuerza(v) { plena = v; material.visible = v > 0.03; }
