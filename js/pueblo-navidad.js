// La Navidad del pueblo, hecha con piezas como las de los edificios: coronas en las puertas, colgaduras en los balcones,
// luces en los aleros, el árbol y las figuras del belén. Dónde va cada cosa y cómo se enciende está en js/pueblo-fiestas.js.
import * as THREE from './lib/three.min.js';
import { Builder, PAL, orange } from './pueblo-modelos.js';

const PI = Math.PI, NO = { noao: true }, GLASS = { glow: true };
const PINO = 0x2F5538, PINO2 = 0x274A31, ROJO = 0xB3202A, ORO = 0xD9A933, GRANA = 0x8E1F2B, PAJA = 0xD3AE62, PAJA2 = 0xB98F47;
// Un número que sale siempre igual de un sitio, sin gastar el azar del modelo: si no, cambiarían los árboles y las tejas
const suerte = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const deAqui = (b, s = 0) => { const e = b.m.elements; return suerte(e[12] + s, e[13], e[14]); };

const formas = new Map(), forma = (k, hace) => { let g = formas.get(k); if (!g) formas.set(k, (g = hace())); return g.clone(); };
const aro = (b, R, r, y, z, col, fino) => b.geo(forma(`a${R.toFixed(3)}${fino}`, () => new THREE.TorusGeometry(R, r, fino ? 8 : 5, fino ? 22 : 9)), col, new THREE.Matrix4().makeTranslation(0, y, z), { noao: true, jit: 0.16 });

// Edificios que se iluminan por los cuatro lados y los que no llevan luces
const GRANDES = new Set(['iglesia', 'mudejar', 'gotica', 'barroca', 'convento', 'ermita', 'ayuntamiento', 'teatro', 'cine', 'museo', 'casona', 'mercado', 'abastos', 'hotel', 'casino', 'musica', 'pianobar']);
const SIN = new Set(['almazara', 'gallinero', 'cuartel', 'castillo', 'estacion', 'gasolinera', 'colmenas', 'dehesa', 'ovejas', 'deposito', 'torre', 'kiosco', 'huerto', 'vinedo', 'olivar', 'olivargrande', 'trigal', 'solar', 'reciclaje', 'pozo', 'cementerio']);
// Un tramo de luces, de p a q, en el modelo que se está haciendo. comba: cuánto cuelga · k: de qué colores (null: los de su casa)
function tramo(b, p, q, comba = 0, k = null, junto = 0) { const f = (v) => { const w = new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(b.m); return [w.x, w.y, w.z]; }; b.props.push({ t: 'luces', p: f(p), q: f(q), comba, k, junto }); }

// Balcones con el rótulo de la tienda justo debajo: solo guirnalda, que la colgadura lo taparía
const ROTULO = new Set(['confiteria', 'estanco']);
export const NAVIDAD = {
  id: 'navidad',
  // Todo esto se llama con el origen en el sitio de la puerta, del balcón o del tejado, mirando a +Z
  puerta(b, w, h) {
    if (b.lite || b.id === 'cementerio') return; const R = Math.min(0.036, w * 0.27), y = h * 0.68, s = deAqui(b, 3);
    aro(b, R, R * 0.33, y, 0.024, s < 0.5 ? PINO : PINO2, b.fino);
    for (const k of [-1, 1]) { b.cbox(R * 0.62, R * 0.4, 0.006, k * R * 0.36, y - R * 1.02, 0.036, ROJO, { ...NO, rz: k * -0.35 }); b.cbox(R * 0.22, R * 0.75, 0.005, k * R * 0.2, y - R * 1.5, 0.034, ROJO, { ...NO, rz: k * 0.3 }); }
    for (let i = 0; i < 5; i++) { const a = 0.5 + i * 1.25; b.ico(R * 0.15, Math.cos(a) * R, y + Math.sin(a) * R, 0.034, i % 2 ? ORO : ROJO, NO); }
    if (s > 0.3) pascua(b, (s > 0.65 ? 1 : -1) * (w / 2 + 0.05), 0.045, 1);
  },
  balcon(b, w) {
    if (deAqui(b, 9) > 0.8) return; const a = Math.min(w * 0.6, 0.19), y1 = 0.126, y0 = -0.03, z = b.lite ? 0.092 : 0.095, q = (x0, x1, a0, a1, c, d) => b.quad([x0, a0, d], [x1, a0, d], [x1, a1, d], [x0, a1, d], c, [0, a0, -1], NO);
    if (!ROTULO.has(b.id)) { q(-a / 2, a / 2, y0, y1, GRANA, z); if (!b.lite) { q(-a / 2, a / 2, y0 - 0.006, y0 + 0.006, ORO, z + 0.001); q(-a / 2, a / 2, y1 - 0.012, y1 - 0.006, ORO, z + 0.001); estrella(b, 0, (y0 + y1) / 2 + 0.004, z + 0.002, 0.03, ORO); } }
    if (b.lite) return;
    // guirnalda de pino por la baranda, en ondas
    const n = Math.max(2, Math.round(w / 0.11)); for (let i = 0; i < n; i++) for (const k of [-1, 1]) b.cyl(0.0085, 0.0085, w / n / 2 + 0.006, 5, -w / 2 + ((i + 0.5 + k * 0.25) * w) / n, 0.118, 0.094, k > 0 ? PINO : PINO2, { ...NO, center: true, rz: PI / 2 + k * 0.42 });
    for (let i = 0; i <= n; i++) b.ico(0.011, -w / 2 + (i * w) / n, 0.13, 0.1, ROJO, NO);
  },
  // ex, ez: hasta dónde llega el alero · y: a qué altura · alto: el caballete, si es a dos aguas (si no, a cuatro)
  alero(b, ex, ez, y, alto = 0) {
    if (SIN.has(b.id) || ex * 2 < 0.36) return; const g = b.giro(), todo = GRANDES.has(b.id), mira = (a) => Math.cos(g + a), z = ez + 0.012, x = ex + 0.012;
    if (!todo && ex * 2 > 1.5 && ez * 2 > 1) return; // naves muy grandes
    const lado = (a, p, q) => { if (todo || mira(a) > 0.7) tramo(b, p, q); };
    lado(0, [-ex, y, z], [ex, y, z]); if (todo) lado(PI, [-ex, y, -z], [ex, y, -z]);
    for (const s of [-1, 1]) if (alto) { if (todo || mira((s * PI) / 2) > 0.7) for (const k of [-1, 1]) tramo(b, [s * x, y, k * ez], [s * x, alto + 0.012, 0]); } else lado((s * PI) / 2, [s * x, y, -ez], [s * x, y, ez]);
  },
  // La plaza en Navidad: el árbol en el centro y sitio delante para el belén y el coro
  plaza(b) {
    b.plate(1, 1, PAL.piedra, { y: 0.02, n: 8, jit: 0.04, col2: 0xC9B893 }); b.box(0.96, 0.006, 0.96, 0, 0.02, 0, 0xC7B48D, NO); b.plate(0.86, 0.86, 0xD9CBAA, { y: 0.03, n: 6, jit: 0.04 });
    const m = b.mini, z = m ? 0 : -0.06; b.cyl(0.165, 0.175, 0.05, 12, 0, 0.03, z, PAL.cal); b.cyl(0.15, 0.15, 0.004, 12, 0, 0.08, z, PAL.huerta, NO); b.push(0, 0.08, z); arbol(b, 0.5); b.pop();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.3; b.push(0, 0.05, z); pascua(b, Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0.62, true); b.pop(); }
    for (const [x, k] of m ? [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]] : [[-0.36, -0.36], [0.36, -0.36]]) { b.box(0.1, 0.012, 0.1, x, 0.03, k, PAL.huerta, NO); b.push(x, 0.03, k); orange(b, 0, 0, 0.8); b.pop(); }
    for (const [x, k, ry] of m ? [[0, 0.3, 0], [0, -0.3, PI], [0.3, 0, PI / 2], [-0.3, 0, -PI / 2]] : [[0, -0.33, PI], [0.3, -0.06, PI / 2], [-0.3, -0.06, -PI / 2]]) { b.push(0, 0.03, 0); b.bench(x, k, ry); b.pop(); }
    for (const [x, k] of m ? [[-0.2, 0.42], [0.2, -0.42], [0.42, 0.2], [-0.42, -0.2]] : [[-0.42, 0.42], [0.42, 0.42], [0.2, -0.42], [-0.42, -0.2]]) { b.push(0, 0.03, 0); b.lamp(x, k, 0.32); b.pop(); }
    if (!m) b.prop('plaza', 0, 0.03, 0);
  },
};

function estrella(b, x, y, z, r, col, o = NO) { const p = (i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; }; for (let i = 0; i < 10; i++) b.tri([x, y, z], p(i), p(i + 1), col, [x, y, z - 1], o); }
// Una flor de Pascua; con maceta o plantada
function pascua(b, x, z, s, suelta = false) {
  if (b.lite) return; const y = suelta ? 0.018 * s : 0.032 * s; if (!suelta) b.cyl(0.02 * s, 0.015 * s, 0.032 * s, 7, x, 0, z, ORO, NO);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 40; b.cone(0.012 * s, 0.05 * s, 3, x + Math.cos(a) * 0.017 * s, y + 0.006 * s, z + Math.sin(a) * 0.017 * s, 0x3C6B3A, { ...NO, rz: -Math.cos(a) * 1.15, rx: Math.sin(a) * 1.15 }); b.cone(0.013 * s, 0.046 * s, 3, x + Math.cos(a + 0.6) * 0.012 * s, y + 0.02 * s, z + Math.sin(a + 0.6) * 0.012 * s, i % 2 ? 0xC4202E : 0xD8303A, { ...NO, rz: -Math.cos(a + 0.6) * 1.05, rx: Math.sin(a + 0.6) * 1.05 }); }
  b.ico(0.006 * s, x, y + 0.034 * s, z, ORO, NO);
}

// El árbol: un abeto de h de alto, con bolas y espiral de luces, y la estrella en la punta
export function arbol(b, h) {
  const R = h * 0.31, n = 6; b.cyl(h * 0.03, h * 0.04, h * 0.12, 7, 0, 0, 0, PAL.tronco2, NO);
  for (let i = 0; i < n; i++) { const t = i / n, r = R * (1 - t * 0.86), a = h * (0.34 - t * 0.1); b.cone(r, a, 10, 0, h * (0.07 + t * 0.76), 0, i % 2 ? PINO : PINO2, { noao: true, jit: 0.07, wob: r * 0.09, ry: i * 0.5 }); }
  const radio = (t) => R * (1 - t * 0.93) * 0.93; if (b.lite < 2) for (let i = 0; i < (b.lite ? 14 : 34); i++) { const t = 0.04 + (i / (b.lite ? 14 : 34)) * 0.84, a = i * 2.4, r = radio(t); b.ico(h * 0.021 * (b.lite ? 1.3 : 1), Math.cos(a) * r, h * (0.1 + t * 0.86), Math.sin(a) * r, [ROJO, ORO, 0xE9E4DA, 0x3F6FA8, ORO][i % 5], { noao: true, keep: true }); }
  const V = 6, S = 9; for (let i = 0; i < V * S; i++) { const p = (k) => { const t = k / (V * S), a = (k / S) * PI * 2, r = radio(t) + h * 0.018; return [Math.cos(a) * r, h * (0.1 + t * 0.87), Math.sin(a) * r]; }; tramo(b, p(i), p(i + 1), 0.004, i % 18 < 9 ? 0 : 1, 1); }
  for (const g of [0, PI / 2]) { b.push(0, h * 1.02, 0, g); for (const k of [0, PI]) { b.push(0, 0, 0, k); estrella(b, 0, 0, 0.004, h * 0.075, 0xF2C94C); b.pop(); } b.pop(); } b.prop('lamp', 0, h * 1.02, 0, { warm: 1 });
}

// ---------------- El belén ----------------
// En unidades del pueblo (0,1 = 1 m), con el portal en el origen mirando a +Z. nino: si ya ha nacido
export function belen(nino) {
  const b = new Builder(77, -1); b.ao = 0.05;
  // Suelo de paja y tablas
  b.box(0.58, 0.004, 0.36, 0, 0, 0.02, 0x9C7B4E, { noao: true }); for (let i = 0; i < 90; i++) { const x = (b.rand() - 0.5) * 0.58, z = (b.rand() - 0.42) * 0.42; b.box(0.034, 0.003, 0.004, x, 0.004 + b.rand() * 0.003, z, b.rand() < 0.5 ? PAJA : PAJA2, { noao: true, ry: b.rand() * 3 }); }
  // Pared del fondo de mampostería, desmochada
  for (let i = 0; i < 11; i++) { const x = -0.25 + i * 0.05; b.box(0.052, 0.13 + Math.abs(Math.sin(i * 1.9)) * 0.05, 0.03, x, 0, -0.135, i % 2 ? 0xA7977A : 0x9A8A6E, { noao: true }); } b.box(0.03, 0.12, 0.12, -0.265, 0, -0.08, 0xA7977A, { noao: true });
  // Pies derechos, vigas y techo de paja a un agua
  for (const [x, z, h] of [[-0.25, 0.09, 0.31], [0.25, 0.09, 0.31], [-0.25, -0.12, 0.24], [0.25, -0.12, 0.24]]) b.cyl(0.0095, 0.012, h, 7, x, 0, z, 0x6B4A2E, { noao: true, wob: 0.004 });
  b.cyl(0.0095, 0.0095, 0.58, 7, 0, 0.31, 0.09, 0x6B4A2E, { noao: true, rz: PI / 2, center: true }); b.cyl(0.0095, 0.0095, 0.58, 7, 0, 0.24, -0.12, 0x5C3F28, { noao: true, rz: PI / 2, center: true }); for (const s of [-1, 1]) b.cyl(0.006, 0.006, 0.1, 5, s * 0.22, 0.27, 0.09, 0x5C3F28, { noao: true, rz: s * -0.8, center: true });
  for (let f = 0; f < 5; f++) { const z = 0.135 - f * 0.066, y = 0.345 - f * 0.0215; for (let i = 0; i < 20; i++) b.cbox(0.036, 0.016, 0.09, -0.304 + i * 0.032, y + b.rand() * 0.005, z + (b.rand() - 0.5) * 0.02, [PAJA, PAJA2, 0xC29C50][Math.floor(b.rand() * 3)], { noao: true, rx: -0.28, ry: (b.rand() - 0.5) * 0.12 }); } b.cbox(0.64, 0.012, 0.32, 0, 0.292, -0.01, 0x7A5E34, { noao: true, rx: -0.31 });
  b.cyl(0.004, 0.004, 0.065, 5, 0.02, 0.32, 0.125, 0x5C3F28, NO); // el palo de la estrella
  // Pesebre
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.cbox(0.005, 0.05, 0.005, s * 0.027, 0.02, 0.035 + k * 0.013, 0x5C3F28, { noao: true, rz: k * 0.5, rx: k * 0.5 }); for (const k of [-1, 1]) b.cbox(0.072, 0.026, 0.004, 0, 0.045, 0.035 + k * 0.021, 0x7A5636, { noao: true, rx: k * 0.5 }); b.cbox(0.072, 0.004, 0.03, 0, 0.034, 0.035, 0x5C3F28, NO);
  b.cbox(0.068, 0.012, 0.036, 0, 0.05, 0.035, PAJA, { noao: true }); for (let i = 0; i < 26; i++) b.cbox(0.028, 0.0025, 0.0025, (b.rand() - 0.5) * 0.066, 0.056 + b.rand() * 0.006, 0.035 + (b.rand() - 0.5) * 0.044, b.rand() < 0.5 ? PAJA : 0xE2C27A, { noao: true, ry: b.rand() * 3, rz: (b.rand() - 0.5) * 0.7 });
  // Taburete de la Virgen, cayado, farol y la candela de los pastores
  b.box(0.038, 0.043, 0.034, -0.078, 0, 0.02, 0x6B4A2E, NO); b.box(0.042, 0.004, 0.038, -0.078, 0.043, 0.02, 0x8C6642, NO);
  b.cyl(0.0018, 0.0018, 0.05, 4, 0.15, 0.252, 0.07, PAL.forja, NO); b.box(0.018, 0.026, 0.018, 0.15, 0.226, 0.07, 0, GLASS); b.box(0.022, 0.004, 0.022, 0.15, 0.252, 0.07, PAL.forja, NO); b.prop('lamp', 0, 0.115, -0.03, { s: 0.34 });
  for (let i = 0; i < 5; i++) b.cyl(0.007, 0.008, 0.075, 6, 0.3 + Math.cos(i * 1.26) * 0.012, 0.012, 0.3 + Math.sin(i * 1.26) * 0.012, 0x4A3222, { noao: true, center: true, rz: PI / 2 - 0.28, ry: i * 1.26 }); for (let i = 0; i < 9; i++) b.ico(0.012, 0.3 + Math.cos(i * 0.7) * 0.05, 0.005, 0.3 + Math.sin(i * 0.7) * 0.05, 0x8E8576, { noao: true, sy: 0.7 });
  for (const [x, z, r, h, c] of [[0, 0, 0.017, 0.06, 0xFF8A24], [0.012, 0.006, 0.011, 0.042, 0xFFB63C], [-0.011, -0.004, 0.011, 0.046, 0xFFA02E], [0, 0.009, 0.008, 0.03, 0xFFE08A]]) b.cone(r, h, 6, 0.3 + x, 0.016, 0.3 + z, c, NO); b.prop('lamp', 0.3, 0.055, 0.29, { s: 0.15 });
  if (nino) { b.cbox(0.036, 0.014, 0.02, 0.006, 0.062, 0.035, 0xF2EDE2, { noao: true }); b.sph(0.0095, 12, 8, -0.021, 0.066, 0.035, 0xE9BFA2, NO); b.sph(0.0098, 12, 8, -0.0225, 0.0675, 0.0345, 0x6A4A30, { noao: true, sx: 0.8 }); for (const s of [-1, 1]) b.cbox(0.014, 0.005, 0.005, -0.004, 0.07, 0.035 + s * 0.013, 0xE9BFA2, { noao: true, ry: s * -0.7, rz: 0.3 }); b.prop('lamp', -0.01, 0.066, 0.02, { s: 0.13 }); }
  return b.build();
}

// El buey, la mula y las ovejas, lisos. Miran a +Z y van a su tamaño
export function bestias() {
  const b = new Builder(78, -1); b.liso = true; b.ao = 0.01;
  const res = (x, z, ry, c, o, buey) => { // echados, con las patas recogidas
    b.push(x, 0, z, ry); const E = (r, a, y, d, col, sx, sy, sz, m = {}) => b.sph(r, 14, 10, a, y, d, col, { noao: true, sx, sy, sz, ...m });
    E(0.034, 0, 0.034, 0, c, 1.05, 0.95, 1.7); E(0.03, 0, 0.036, -0.036, c, 1.15, 1, 1.1); E(0.028, 0, 0.044, 0.04, c, 1, 1.1, 1); if (buey) E(0.02, 0, 0.066, 0.03, c, 1, 0.8, 1.6);
    for (const s of [-1, 1]) { b.cyl(0.007, 0.006, 0.05, 7, s * 0.02, 0.008, 0.066, o, { noao: true, rx: PI / 2, center: true }); E(0.017, s * 0.03, 0.017, -0.036, c, 0.8, 0.9, 1.5); b.cyl(0.0065, 0.0055, 0.04, 7, s * 0.034, 0.007, -0.006, o, { noao: true, rx: PI / 2, center: true }); }
    b.cyl(0.013, 0.021, buey ? 0.045 : 0.066, 9, 0, buey ? 0.058 : 0.06, 0.055, c, { noao: true, rx: 0.62 });
    const y = buey ? 0.098 : 0.122, z2 = buey ? 0.09 : 0.092; E(0.0165, 0, y, z2, c, 0.95, 0.95, 1.15); b.cyl(0.0085, 0.0135, 0.034, 9, 0, y - 0.022, z2 + 0.013, c, { noao: true, rx: 2.55 }); E(0.0105, 0, y - 0.022, z2 + 0.028, buey ? 0xD9C3A6 : 0xCFC4B2, 1, 0.85, 0.9);
    for (const s of [-1, 1]) { E(0.0024, s * 0.013, y + 0.004, z2 + 0.012, 0x15110E, 1, 1, 1); if (buey) { E(0.008, s * 0.021, y + 0.003, z2 - 0.004, c, 1.5, 0.55, 0.8, { rz: s * -0.3 }); b.cone(0.004, 0.03, 7, s * 0.02, y + 0.012, z2 - 0.002, 0xE8DEC6, { noao: true, rz: s * -0.75 }); } else E(0.0075, s * 0.0095, y + 0.027, z2 - 0.008, c, 0.55, 2.4, 0.6, { rz: s * -0.2 }); }
    if (!buey) for (let i = 0; i < 6; i++) b.cbox(0.004, 0.014, 0.011, 0, 0.074 + i * 0.0105, 0.045 + i * 0.0062, o, { noao: true, rx: 0.62 }); b.cyl(0.0025, 0.004, 0.05, 5, 0.02, 0.004, -0.068, o, { noao: true, rx: PI / 2 - 0.1, rz: 0.4, center: true }); b.pop();
  };
  res(-0.2, -0.07, 0.7, 0x8A5A36, 0x5E3D26, true); res(0.175, -0.07, -0.95, 0x6E6259, 0x3E352E, false);
  for (const [x, z, ry, s] of [[-0.3, 0.25, 0.9, 1], [-0.23, 0.33, 0.4, 0.92], [-0.36, 0.17, 1.5, 1.05], [0.2, 0.36, -2.4, 0.9], [-0.12, 0.37, 2.6, 0.62]]) oveja(b, x, z, ry, s);
  return b.build();
}
function oveja(b, x, z, ry, s) {
  b.push(x, 0, z, ry, s); const L = 0xEFE8D8, C = 0x4A3E36; for (const [a, y, d, r] of [[0, 0.052, 0, 0.027], [0.004, 0.052, -0.02, 0.026], [-0.004, 0.055, 0.02, 0.025], [0, 0.063, -0.004, 0.024]]) b.ico(r, a, y, d, L, { noao: true, wob: 0.007 });
  b.sph(0.0125, 10, 8, 0, 0.074, 0.046, C, { noao: true, sz: 1.35, sy: 1.05, rx: 0.4 }); b.ico(0.013, 0, 0.083, 0.038, L, { noao: true, wob: 0.004 }); for (const k of [-1, 1]) { b.sph(0.006, 8, 6, k * 0.014, 0.076, 0.039, C, { noao: true, sx: 1.6, sy: 0.55, rz: k * -0.3 }); for (const d of [-1, 1]) b.cyl(0.0036, 0.003, 0.034, 6, k * 0.012, 0, d * 0.021, C, NO); } b.pop();
}

// El puesto de castañas: un anafe con su chimenea, el cajón y los cucuruchos
export function castanas() {
  const b = new Builder(79, -1); b.ao = 0.03;
  b.cyl(0.032, 0.026, 0.07, 14, 0, 0, 0, 0x3A3A3C, NO); b.cyl(0.036, 0.036, 0.006, 14, 0, 0.07, 0, 0x55565A, NO); b.cyl(0.033, 0.024, 0.014, 14, 0, 0.076, 0, 0x2B2C2E, NO); b.box(0.016, 0.02, 0.004, 0, 0.018, 0.028, 0, GLASS); b.cyl(0.007, 0.007, 0.1, 8, 0.028, 0.07, -0.022, 0x3A3A3C, NO); b.prop('smoke', 0.028, 0.18, -0.022); b.prop('lamp', 0, 0.035, 0.032, { s: 0.14 });
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i / 22); b.ico(0.0052, Math.cos(a) * r, 0.092, Math.sin(a) * r, i % 3 ? 0x5A2E1A : 0x7A4224, { noao: true, sy: 0.75 }); }
  b.box(0.1, 0.055, 0.05, 0.1, 0, 0, 0x8C6642, NO); b.box(0.108, 0.005, 0.058, 0.1, 0.055, 0, 0x6E4B2F, NO); for (let i = 0; i < 6; i++) b.cone(0.0075, 0.03, 8, 0.065 + (i % 3) * 0.024, 0.06, -0.01 + (i > 2 ? 0.022 : 0), 0xE6DAC0, { noao: true, rx: PI }); b.cyl(0.016, 0.013, 0.02, 10, 0.136, 0.06, 0, 0x9C7B4E, NO); b.sph(0.014, 10, 6, 0.136, 0.078, 0, 0x5A2E1A, { noao: true, sy: 0.5 });
  return b.build();
}
