// Lo que llevan en la cabeza los del coro por Navidad y no es de tela pegada al cuerpo: el gorro de Papá Noel, con su borde de pelo blanco y su
// borla, y los cuernos de reno. A su tamaño (0,1 = 1 m) y con el origen en lo alto de la cabeza, en su centro.
import * as THREE from '../lib/three.min.js';
import { Builder } from '../pueblo-modelos.js';
import { huesoDe } from '../gente-andares.js';

const PI2 = Math.PI * 2, UNO = new THREE.Matrix4(), ROJO = 0xC01F2C, BLANCO = 0xF6F2EA, CUERNO = 0x7A5232, OREJA = 0x8A6240, LISO = { noao: true, sua: 1 };
// Un tubo que va cambiando de grueso: P, los puntos por los que pasa, [x, y, z, radio]
function tubo(b, P, seg, col, o = LISO) {
  const A = P.map((p, i) => { const q = P[Math.max(0, i - 1)], r = P[Math.min(P.length - 1, i + 1)], t = new THREE.Vector3(r[0] - q[0], r[1] - q[1], r[2] - q[2]).normalize(), u = new THREE.Vector3(0, 0, 1).cross(t); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const w = new THREE.Vector3().crossVectors(t, u); return Array.from({ length: seg }, (_, k) => { const a = (k / seg) * PI2, c = Math.cos(a) * p[3], s = Math.sin(a) * p[3]; return [p[0] + u.x * c + w.x * s, p[1] + u.y * c + w.y * s, p[2] + u.z * c + w.z * s]; }); }), V = [];
  for (let i = 0; i + 1 < A.length; i++) for (let k = 0; k < seg; k++) { const m = (k + 1) % seg; for (const q of [A[i][k], A[i][m], A[i + 1][m], A[i][k], A[i + 1][m], A[i + 1][k]]) V.push(...q); } b.geo(V, col, UNO, o);
}
// Lo que mide la cabeza de una figura (lo que devuelve malla(), en gente-taller.js) por donde va el gorro, en metros: { w: medio ancho, l: medio largo, z: el
// centro }. El pelo suelto no cuenta: un gorro se ajusta a la cabeza
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), MUNECO = { w: 0.088, l: 0.106, z: 0.012 };
export function cabeza(g) {
  let w = 0, z1 = -9, z0 = 9; const P = g.pos, y1 = g.alto - 0.045, y0 = g.alto - 0.075; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > y0 && P[i + 1] < y1) { w = Math.max(w, Math.abs(P[i])); z1 = Math.max(z1, P[i + 2]); z0 = Math.min(z0, P[i + 2]); }
  w = lim(w, 0.072, 0.086); const l = lim((z1 - z0) / 2, 0.092, 0.104); return { w, l, z: z1 - l };
}
// Dónde va, en metros: con el hueso de la cabeza si p tiene cuerpo, y si no, encima del muñeco. cab: lo que mide esa cabeza
const K = new THREE.Matrix4(), V = new THREE.Vector3(); let CAB = -1;
export function ponTocado(m, p, cab) {
  const q = cab || MUNECO; K.makeScale((10 * q.w) / 0.08, 10, (10 * q.l) / 0.1).setPosition(0, p.alto, q.z); if (cab) { if (CAB < 0) CAB = huesoDe('head'); return m.fromArray(p.esq.m, CAB * 16).multiply(K); }
  return m.makeRotationY(p.rumbo).setPosition(p.x, p.y, p.z).multiply(K);
}
// Hechos para una cabeza de 16 cm de ancho y 20 de largo. lado: hacia qué hombro cae la punta, 1 o -1
export function gorroNoel(lado = 1) {
  const b = new Builder(41 + lado, -1), s = lado, L = 1.22; b.liso = true;
  tubo(b, [[0, -0.0062, 0, 0.0082], [0, -0.0036, 0, 0.0083], [0, -0.0008, 0, 0.0076], [s * 0.0003, 0.0013, -0.0002, 0.0064], [s * 0.0011, 0.003, -0.0004, 0.005], [s * 0.0029, 0.0043, -0.0008, 0.0038], [s * 0.0054, 0.0045, -0.0013, 0.0029], [s * 0.0077, 0.003, -0.0017, 0.0022], [s * 0.0091, 0.0006, -0.002, 0.0016], [s * 0.0097, -0.002, -0.0021, 0.001]], 18, ROJO);
  const g = new THREE.TorusGeometry(0.0083, 0.00095, 9, 28); g.rotateX(Math.PI / 2); g.scale(1, 1.55, 1); b.geo(g, BLANCO, new THREE.Matrix4().makeTranslation(0, -0.0058, 0), { ...LISO, jit: 0.05 });
  b.sph(0.002, 12, 9, s * 0.0099, -0.0034, -0.0021, BLANCO, { ...LISO, jit: 0.05, sz: 1 / L }); const q = b.build().geo; q.scale(1, 1, L); q.translate(0, 0.0058, 0); q.rotateX(-0.16); q.translate(0, -0.0052, 0); return q; // un poco echado hacia atrás
}
export function cuernosReno() {
  const b = new Builder(47, -1); b.liso = true;
  for (const s of [-1, 1]) {
    tubo(b, [[s * 0.0052, -0.0024, 0.0006, 0.0013], [s * 0.0068, 0.0026, 0.0004, 0.0012], [s * 0.0098, 0.0072, 0, 0.0011], [s * 0.0104, 0.0122, 0.0002, 0.0009], [s * 0.0092, 0.0162, 0.0006, 0.0005]], 7, CUERNO);
    tubo(b, [[s * 0.0082, 0.005, 0.0002, 0.001], [s * 0.0128, 0.0082, 0.0008, 0.0008], [s * 0.0146, 0.0116, 0.0012, 0.0004]], 6, CUERNO); tubo(b, [[s * 0.0102, 0.0098, 0, 0.0009], [s * 0.0068, 0.0134, 0.0006, 0.0004]], 6, CUERNO);
    b.sph(0.0026, 9, 7, s * 0.0092, -0.0036, 0.0002, OREJA, { ...LISO, sx: 1.5, sy: 0.75, sz: 0.5, rz: s * 0.35 }); b.sph(0.0012, 8, 6, s * 0.0052, -0.0012, 0.0022, 0xE0B23C, LISO);
  }
  return b.build().geo;
}
