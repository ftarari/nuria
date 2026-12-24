// El campo de fútbol a pie: cómo es la grada con sus butacas, por dónde se anda y dónde se puede sentar quien entra a ver el partido.
// Todo en metros, desde el centro del solar: x a lo largo de la fachada, z hacia la calle. El dibujo lo pide MODELS.futbol (js/pueblo-modelos2.js),
// y lo que se pisa y lo que se toca, js/temas/campo.js.
import { PAL } from '../pueblo-modelos.js';

const PI = Math.PI, NO = { noao: true }, SE = { noao: true, keep: true };
// La grada: seis filas, y la 0 es la de atrás, la más alta. Cada una, con las butacas pegadas a la espalda y paso por delante
export const FILAS = 6, FONDO = 0.9, ATRAS = -12, FRENTE = ATRAS + FILAS * FONDO, PASILLO = 6.6, MITAD = 26, HUECO = 0.55;
export const piso = (i) => 1 + (FILAS - 1 - i) * 0.5, asiento = (i) => ({ y: piso(i) + 0.46, z: ATRAS + i * FONDO + 0.25 });
export const hayButaca = (s) => Math.abs(s) <= MITAD && Math.abs(Math.abs(s) * HUECO - PASILLO) > 0.82;
export const PUERTA = [17, 12]; // el centro de la entrada
const COLOR = (s, i) => (Math.abs(s) < 10 ? PAL.toldoV : ((Math.floor((s + 60) / 2) + (i >> 1)) & 1 ? PAL.blanco : PAL.toldoV));

// ---------- por dónde se anda ----------
const R = 0.24, CAJAS = [ // lo que no deja pasar: [x0, x1, z0, z1]
  [-16.1, 16.1, -4.55, 12.2], [-19.7, PUERTA[0] - 1, 11.85, 12.15], [PUERTA[0] + 1, 19.7, 11.85, 12.15], [19.35, 19.7, -12.3, 12.15], [-19.7, -19.35, -12.3, 12.15], [-19.7, 19.7, -12.4, -11.95],
  [-4.7, -1.5, -5.6, -4.5], [1.5, 4.7, -5.6, -4.5], [18.05, 19.6, 10.5, 12.1], [17.15, 19.6, 1.8, 6.4], [-19.6, -17.35, -2.2, 6.2], [-17.3, -16.8, -0.9, 4.9], [17.7, 18.3, -6.3, -5.7], [-18.3, -17.7, -6.3, -5.7], [18.9, 19.4, 8.6, 9.1], [-19.4, -18.9, 8.6, 9.1], [17.8, 18.4, 7, 7.6],
];
// Alto del suelo, null si no se puede estar ahí, o undefined fuera del solar
export function pisa(x, z) {
  if (Math.abs(x) > 19.9 || Math.abs(z) > 12.45) return undefined; const a = Math.abs(x), e = a - PASILLO;
  if (a < 14.95 && z > ATRAS - 0.3 && z < FRENTE) { // en la grada
    const v = (z - ATRAS) / FONDO, i = Math.floor(v), f = (v - i) * FONDO; if (z < ATRAS + 0.15 || a > 14.5) return null; const y = piso(i); if (Math.abs(e) < 0.72) return z > FRENTE - 0.2 && Math.abs(e) > 0.5 ? null : y + (i && f < 0.44 ? 0.25 : 0); return f < 0.46 || (i === FILAS - 1 && z > FRENTE - 0.2) ? null : y;
  }
  if (z >= FRENTE && z < FRENTE + 0.95 && e > -0.72 && e < 2.05) { if (e < 0.6) return e < -0.5 || z > FRENTE + 0.78 ? null : 1; if (z > FRENTE + 0.8) return null; return 1 - 0.2 * (1 + Math.floor((e - 0.6) / 0.36)); } // el rellano y la escalera, que sube de lado
  if (z < FRENTE + R && a < 14.95 + R) return z > FRENTE - 0.01 ? (z > FRENTE + R ? 0 : null) : null;
  for (const [x0, x1, z0, z1] of CAJAS) if (x > x0 - R && x < x1 + R && z > z0 - R && z < z1 + R) return null; return 0;
}
// Lo que levanta el suelo, también donde hay una butaca
export const altura = (x, z) => { const y = pisa(x, z); return y != null ? y : Math.abs(x) < 14.95 && z > ATRAS && z < FRENTE ? piso(Math.floor((z - ATRAS) / FONDO)) : 0; };
// Por dónde se va de un sitio a otro sin salir de aquí: puntos de paso y rectas libres entre ellos. a, b: [x, z]. Devuelve los puntos, o null
const PASOS = [[17, 12.35], [17, 11], [16.65, 8.4], [16.65, 1.2], [16.65, -3.6], [16.4, -5.1], [-16.4, -5.1], [-16.48, 8], [-17.6, 9.8], [17, -9], [-17, -9], ...[-1, 1].flatMap((s) => [[s * 9.3, -5.15], [s * 8.95, -6.12], [s * PASILLO, FRENTE + 0.45], [s * 5.4, -5.3], [s * 5.15, -6.1], ...[...Array(FILAS)].map((_, i) => [s * PASILLO, ATRAS + i * FONDO + 0.68])])];
const recta = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.08); let y = pisa(...a); if (y == null) return false; for (let i = 1; i <= n; i++) { const q = pisa(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); if (q == null || Math.abs(q - y) > 0.45) return false; y = q; } return true; };
let VECINOS = null;
export function camina(a, b) {
  if (pisa(...a) == null || pisa(...b) == null) return null; if (recta(a, b)) return [b]; if (!VECINOS) VECINOS = PASOS.map((p, i) => PASOS.flatMap((q, j) => (i !== j && recta(p, q) ? [j] : [])));
  const lejos = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), D = PASOS.map((p) => (recta(a, p) ? lejos(a, p) : 1e9)), de = PASOS.map(() => -1), F = PASOS.map((p) => (recta(p, b) ? lejos(p, b) : 1e9)), hecho = new Set();
  for (;;) { let k = -1; for (let i = 0; i < D.length; i++) if (!hecho.has(i) && D[i] < 1e8 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; hecho.add(k); for (const j of VECINOS[k]) { const d = D[k] + lejos(PASOS[k], PASOS[j]); if (d < D[j]) { D[j] = d; de[j] = k; } } }
  let m = -1; for (let i = 0; i < D.length; i++) if (D[i] + F[i] < 1e8 && (m < 0 || D[i] + F[i] < D[m] + F[m])) m = i; if (m < 0) return null; const L = [b]; for (let k = m; k >= 0; k = de[k]) L.unshift(PASOS[k]); return L;
}
// Dentro de la valla
export const dentro = (x, z) => Math.abs(x) < 19.6 && z < 11.9 && z > -12.4;

// ---------- cómo es ----------
// b: el constructor de los modelos del pueblo, donde 0,1 es un metro
export function dibuja(b) {
  const caja = (c, w, h, d, x, y, z, o = NO) => b.box(w / 10, h / 10, d / 10, x / 10, y / 10, z / 10, c, o), centro = (c, w, h, d, x, y, z, o = NO) => b.cbox(w / 10, h / 10, d / 10, x / 10, y / 10, z / 10, c, o), palo = (c, r, h, x, y, z, o = {}) => b.cyl(r / 10, r / 10, h / 10, 6, x / 10, y / 10, z / 10, c, { noao: true, ...o });
  const losa = (P, t, c, o = {}) => b.slab(P.map((p) => p.map((v) => v / 10)), t / 10, c, { noao: true, ...o }), HORM = 0xC9C5BB, HORM2 = 0xB4AFA3, TUBO = 0xF4F2EC, det = !b.lite;
  // La grada
  for (let i = 0; i < FILAS; i++) {
    const z = ATRAS + i * FONDO, y = piso(i); caja(i % 2 ? HORM : HORM2, 29.6, y, FONDO, 0, 0, z + FONDO / 2, SE);
    if (!det) { caja(i % 2 ? PAL.blanco : PAL.toldoV, 29, 0.4, 0.42, 0, y, z + 0.24, SE); continue; }
    for (let s = -MITAD; s <= MITAD; s++) if (hayButaca(s)) { const c = COLOR(s, i), x = s * HUECO; caja(c, 0.46, 0.06, 0.4, x, y + 0.4, z + 0.25); centro(c, 0.46, 0.4, 0.05, x, y + 0.64, z + 0.055, { noao: true, rx: -0.12 }); caja(0x6F6C66, 0.3, 0.4, 0.05, x, y, z + 0.16); }
    for (const p of [-PASILLO, PASILLO]) { if (i) caja(HORM, 1.46, 0.25, 0.42, p, y, z + 0.21); caja(0xE8C63A, 1.46, 0.012, 0.05, p, y, z + FONDO - 0.03); if (i) caja(0xE8C63A, 1.46, 0.012, 0.05, p, y + 0.25, z + 0.39); }
  }
  // Barandillas de tubo blanco: delante, a los lados y en los pasillos
  const tramo = (x0, z0, x1, z1, y0, y1 = y0, alto = 0.95) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)), g = Math.atan2(x1 - x0, z1 - z0), t = Math.atan2(y1 - y0, l), L = Math.hypot(l, y1 - y0); for (let i = 0; i <= n; i++) palo(TUBO, 0.024, alto, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, z0 + ((z1 - z0) * i) / n); for (const h of [alto, alto * 0.52]) { b.push((x0 + x1) / 20, (y0 + y1) / 20 + h / 10, (z0 + z1) / 20, g); b.cbox(0.0045, 0.0045, L / 10, 0, 0, 0, TUBO, { noao: true, rx: -t }); b.pop(); } };
  if (det) {
    const F = FRENTE - 0.08; tramo(-14.7, F, -PASILLO - 0.7, F, 1); tramo(-PASILLO + 0.7, F, PASILLO - 0.7, F, 1); tramo(PASILLO + 0.7, F, 14.7, F, 1); for (const s of [-1, 1]) tramo(s * 14.72, F, s * 14.72, ATRAS + 0.4, 1, piso(0));
    for (const s of [-1, 1]) { const x = s * PASILLO, z = FRENTE + 0.86; tramo(x - s * 0.62, FRENTE, x - s * 0.62, z, 1); tramo(x - s * 0.62, z, x + s * 0.62, z, 1); tramo(x + s * 0.62, z, x + s * 2.05, z, 1, 0.2); }
  }
  for (const s of [-1, 1]) { const x = s * PASILLO; caja(HORM, 1.24, 1, 0.92, x, 0, FRENTE + 0.46, SE); for (let i = 0; i < 4; i++) caja(i % 2 ? HORM : HORM2, 0.36, 0.8 - i * 0.2, 0.92, x + s * (0.8 + i * 0.36), 0, FRENTE + 0.46); }
  // Pared de atrás, tejado con sus cerchas y focos
  caja(PAL.cal, 30, 5, 0.16, 0, 0, ATRAS - 0.1, SE); caja(PAL.toldoV, 30, 0.7, 0.2, 0, 4.4, ATRAS - 0.1, SE); if (det) for (let i = 0; i < 9; i++) caja(PAL.cal2, 0.24, 4.4, 0.24, -14.4 + i * 3.6, 0, ATRAS - 0.22);
  losa([[-15.2, 8.6, -12.2], [15.2, 8.6, -12.2], [15.2, 7.8, -7], [-15.2, 7.8, -7]], 0.14, PAL.toldoV, { stripes: 15, col2: PAL.blanco, wide: true, under: 0xDAD6CB }); caja(PAL.toldoV, 30.4, 0.34, 0.08, 0, 7.52, -7);
  for (let i = 0; i < 6; i++) { const x = -14.5 + i * 5.8; palo(0xE9E7E1, 0.11, 8.4, x, 0, -11.9); if (det) { centro(0xE9E7E1, 0.1, 0.14, 5.1, x, 8.06, -9.6, { noao: true, rx: Math.atan2(0.8, 5.2) }); centro(0xE9E7E1, 0.08, 0.08, 3.1, x, 7.3, -10.6, { noao: true, rx: -0.55 }); } }
  // Los banquillos: medio metidos en el suelo, con la espalda verde
  for (const s of [-1, 1]) { const x = s * 3.1; caja(HORM, 3.1, 0.14, 1, x, 0, -5.1); caja(PAL.toldoV, 3.1, 0.95, 0.07, x, 0.1, -5.54, SE); losa([[x - 1.55, 1.3, -5.58], [x + 1.55, 1.3, -5.58], [x + 1.55, 1.42, -4.82], [x - 1.55, 1.42, -4.82]], 0.05, 0xBFD3D6, { edge: PAL.toldoV, stripes: 5, col2: 0xCFDFE1 }); caja(0xBFD3D6, 3.1, 0.32, 0.03, x, 1.0, -5.55); if (det) { for (const q of [-1, 1]) caja(PAL.toldoV, 0.05, 1.3, 0.8, x + q * 1.53, 0.1, -5.15); for (let i = 0; i < 5; i++) { const u = x + (i - 2) * 0.56; caja(s < 0 ? 0xB3202A : 0x0B7A3E, 0.44, 0.06, 0.38, u, 0.44, -5.26); caja(s < 0 ? 0xB3202A : 0x0B7A3E, 0.44, 0.36, 0.05, u, 0.55, -5.46); } } }
  // La barandilla del campo, que se abre delante de los banquillos
  if (det) { for (const [x0, x1] of [[-15.8, -4.75], [-1.45, -0.9], [0.9, 1.45], [4.75, 15.8]]) tramo(x0, -4.55, x1, -4.55, 0.1); for (const s of [-1, 1]) tramo(s * 15.8, -4.55, s * 15.8, -1.5, 0.1); }
  // Las traseras de las vallas de anuncios (la cara pintada la pone js/temas/campo.js)
  caja(0xDCD8CC, 29.4, 0.92, 0.06, 0, 0.1, 11.62, SE); for (const s of [-1, 1]) caja(0xDCD8CC, 0.06, 0.92, 11.4, s * 16.02, 0.1, 4.2, SE);
  // La entrada: dos pilares encalados con su letrero, la taquilla y las hojas de hierro abiertas
  for (const s of [-1, 1]) { caja(PAL.cal, 0.5, 2.9, 0.5, PUERTA[0] + s * 1.25, 0, 12, SE); caja(PAL.albero, 0.52, 0.5, 0.52, PUERTA[0] + s * 1.25, 0, 12, SE); caja(PAL.teja, 0.66, 0.12, 0.66, PUERTA[0] + s * 1.25, 2.9, 12); if (det) for (let i = 0; i < 7; i++) palo(PAL.toldoV, 0.02, 1.7, PUERTA[0] + s * 0.98, 0.15, 11.75 - i * 0.14); caja(PAL.toldoV, 0.04, 0.05, 0.95, PUERTA[0] + s * 0.98, 1.8, 11.3); }
  caja(PAL.cal, 3.3, 0.78, 0.2, PUERTA[0], 3.02, 12, SE); caja(PAL.teja, 3.5, 0.08, 0.36, PUERTA[0], 3.8, 12);
  caja(PAL.cal, 1.4, 2.4, 1.5, 18.82, 0, 11.3, SE); caja(PAL.albero, 1.42, 0.5, 1.52, 18.82, 0, 11.3, SE); losa([[17.98, 2.52, 10.4], [19.66, 2.52, 10.4], [19.66, 2.3, 12.2], [17.98, 2.3, 12.2]], 0.1, PAL.teja, { stripes: 5, col2: PAL.teja2 }); b.win(1.882, 0.14, 1.205, 0.07, 0.07, { reja: false }); caja(PAL.madera, 0.9, 0.05, 0.22, 18.82, 1.02, 12.12); if (det) b.win(1.812, 0.14, 1.12, 0.055, 0.07, { ry: -PI / 2, reja: false });
  // El ambigú: barra, estantes con botellas y toldo
  { const x0 = 17.6, z = 4.1; caja(PAL.cal, 0.14, 2.7, 4.2, 19.3, 0, z, SE); for (const s of [-1, 1]) caja(PAL.cal, 1.8, 2.7, 0.14, 18.45, 0, z + s * 2.05, SE); caja(PAL.toldoV, 0.16, 1.02, 4.2, x0, 0, z, SE); caja(PAL.madera2, 0.46, 0.06, 4.3, x0 - 0.06, 1.02, z); losa([[17.4, 2.72, z - 2.2], [19.5, 2.9, z - 2.2], [19.5, 2.9, z + 2.2], [17.4, 2.72, z + 2.2]], 0.1, PAL.teja, { stripes: 7, col2: PAL.teja2 }); losa([[16.25, 2.12, z - 2.1], [16.25, 2.12, z + 2.1], [17.45, 2.62, z + 2.1], [17.45, 2.62, z - 2.1]], 0.03, PAL.toldoV, { stripes: 11, col2: PAL.blanco, wide: true });
    if (det) { for (const h of [1.35, 1.85]) { caja(PAL.madera2, 0.26, 0.04, 3.8, 19.1, h, z); for (let i = 0; i < 16; i++) { const c = [0x3E6B3C, 0x8A4B22, 0xC9333C, 0xE8902E, 0x5C7E44, 0xF1EAD8][(i * 5 + (h > 1.5 ? 2 : 0)) % 6]; palo(c, 0.045, 0.22, 19.08, h + 0.04, z - 1.75 + i * 0.233); palo(c, 0.018, 0.08, 19.08, h + 0.26, z - 1.75 + i * 0.233); } } caja(0xB9C2C6, 0.5, 0.95, 0.9, 19.0, 0, z + 1.35); caja(0xD9DEE0, 0.3, 0.42, 0.44, x0 - 0.02, 1.08, z - 1.3); palo(0xC9A227, 0.03, 0.34, x0 - 0.02, 1.08, z + 0.5); for (let i = 0; i < 5; i++) palo(0xDFF0F2, 0.035, 0.11, x0 - 0.12, 1.08, z - 0.6 + i * 0.13); for (const [i, c] of [[0, 0xB3202A], [1, 0x3E6B3C]]) { caja(c, 0.42, 0.28, 0.34, 17.15, i * 0.3, z + 2.45); } } }
  // Los vestuarios, con un banco a la puerta
  caja(PAL.cal, 1.8, 2.6, 8, -18.4, 0, 2, SE); caja(PAL.toldoV, 1.84, 0.5, 8.04, -18.4, 0, 2, SE); losa([[-19.6, 3.05, -2.2], [-17.2, 2.6, -2.2], [-17.2, 2.6, 6.2], [-19.6, 3.05, 6.2]], 0.12, PAL.teja, { stripes: 1, under: PAL.cal2 }); if (det) for (let i = 0; i < 28; i++) { b.push(-1.84, 0.289, -0.205 + i * 0.03); b.cbox(0.246, 0.012, 0.014, 0, 0, 0, i % 2 ? PAL.teja : PAL.cumbrera, { noao: true, rz: -Math.atan2(0.45, 2.4) }); b.pop(); }
  for (const [z, c] of [[0, 0xB3202A], [4, 0x0B7A3E]]) b.door(-1.75, z / 10, 0.1, 0.2, c, { ry: PI / 2 }); for (const z of [-1.4, 2, 5.4]) b.win(-1.75, 0.17, z / 10, 0.06, 0.05, { ry: PI / 2 }); caja(PAL.madera2, 0.36, 0.05, 1.7, -17.05, 0.44, 2); if (det) for (const z of [1.3, 2.7]) caja(PAL.forja, 0.3, 0.44, 0.06, -17.05, 0, z);
  // Papelera, y un banderín en cada esquina del campo
  if (det) { palo(PAL.toldoV, 0.2, 0.7, 18.1, 0, 7.3); for (const sx of [-1, 1]) for (const z of [-3.5, 10.3]) { palo(0xE8C63A, 0.02, 1.4, sx * 13.9, 0.2, z); caja(PAL.granate, 0.3, 0.22, 0.02, sx * 13.9 - sx * 0.15, 1.36, z); } }
}
