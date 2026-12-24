// Tercera tanda de modelos (v6.6): plaza de abastos, cementerio, churrería, ferretería y tienda de ropa.
// Las medidas son las de pueblo-modelos2.js: una casilla mide 0,5, el edificio va centrado en el origen y la fachada mira a +Z.
import { MODELS, PAL, cypress, bush, orange } from './pueblo-modelos.js';
import { awning, sign, table, person, clock, shop } from './pueblo-modelos2.js';

const PI = Math.PI, NO = { noao: true }, SE = { noao: true, keep: true }, GLASS = { glow: true };
const MARMOL = 0xE9E6DE, MARMOL2 = 0xD3CFC6, HUECO = 0x8E8A83, HIERBA = 0x9DB06B, ACERO = 0xB9BDC2;

export const cruz = (b, x, y, z, s, col, g = s * 0.16) => { b.cbox(g, s, g, x, y + s / 2, z, col, SE); b.cbox(s * 0.62, g, g, x, y + s * 0.68, z, col, SE); };
const ramo = (b, x, y, z, s = 1, k = 0) => { if (b.lite) return; b.ico(0.017 * s, x, y + 0.008 * s, z, PAL.hoja, NO); for (let i = 0; i < 3; i++) b.ico(0.011 * s, x + Math.cos(i * 2.1 + k) * 0.013 * s, y + 0.02 * s, z + Math.sin(i * 2.1 + k) * 0.013 * s, [PAL.geranio, PAL.blanco, 0xE0B03C, PAL.rosa][(i + k) % 4], NO); };

// ---------- Plaza de abastos (4 × 3): nave alta con dos laterales más bajas y puestos a la calle ----------
MODELS.abastos = (b) => {
  const L = PAL.ladrillo, z = -0.17, d = 1.06, fz = z + d / 2, W = 0.84, H = 0.7;
  b.plate(1.96, 1.46, PAL.piedra, { y: 0.015, n: 8, m: 6, jit: 0.05 });
  // nave central, con el caballete hacia la calle y un lucernario encima
  b.box(W, H, d, 0, 0, z, PAL.cal); b.box(W + 0.012, 0.09, d + 0.012, 0, 0, z, L, NO); b.box(W + 0.03, 0.03, d + 0.03, 0, H - 0.03, z, L, NO);
  b.gable(d, W, 0.24, 0, H, z, { ry: PI / 2 });
  b.box(0.2, 0.12, 0.6, 0, H + 0.17, z, PAL.cal); for (const s of [-1, 1]) for (const k of [-0.18, 0, 0.18]) b.win(s * 0.1, H + 0.25, z + k, 0.12, 0.05, { ry: (s * PI) / 2, reja: false }); b.gable(0.6, 0.2, 0.07, 0, H + 0.29, z, { ry: PI / 2, ov: 0.03 });
  // naves laterales
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.24); b.box(0.48, 0.4, d, x, 0, z, PAL.cal); b.box(0.488, 0.09, d + 0.01, x, 0, z, L, NO); b.lean(d, 0.48, 0.52, 0.4, x, z, { ry: (s * PI) / 2 });
    b.push(s * (W / 2), 0, z, (s * PI) / 2); for (const k of [-0.36, -0.12, 0.12, 0.36]) b.win(k, 0.61, 0, 0.11, 0.08, { reja: false, frame: L }); b.pop(); // las de arriba, por donde entra la luz
    b.push(s * (W / 2 + 0.48), 0, z, (s * PI) / 2); for (const k of [-0.36, -0.12, 0.12, 0.36]) { b.win(k, 0.23, 0, 0.11, 0.16, { reja: false, frame: L }); b.box(0.035, 0.38, 0.02, k + 0.12, 0, 0, L, NO); } b.pop();
  }
  b.push(0, 0, z - d / 2, PI); for (const x of [-0.66, -0.26, 0.26, 0.66]) b.win(x, 0.24, 0, 0.12, 0.15, { frame: L }); b.door(0, 0, 0.2, 0.28, PAL.verde, { frame: L }); b.pop();
  // fachada: puerta grande con arco, reloj y rótulo de azulejo
  b.push(0, 0, fz);
  for (const x of [-0.39, 0.39]) b.box(0.06, H - 0.03, 0.03, x, 0, 0.006, L, NO);
  b.door(0, 0.004, 0.27, 0.27, PAL.verde, { arch: true, frame: L }); b.cbox(0.01, 0.25, 0.02, 0, 0.14, 0.012, 0x1F4A35, NO);
  sign(b, 'PLAZA DE ABASTOS', 0, 0.515, 0.004, 0.7, 0.085, 0x2C5B8A, PAL.blanco); b.cbox(0.73, 0.012, 0.022, 0, 0.565, 0.014, PAL.albero, NO); b.cbox(0.73, 0.012, 0.022, 0, 0.465, 0.014, PAL.albero, NO);
  clock(b, 0, 0.77, 0.002, 0.062, L);
  // un puesto a cada lado: la fruta y el pescado
  for (const s of [-1, 1]) {
    const x = s * 0.67; b.box(0.36, 0.28, 0.012, x, 0.02, 0.002, 0x4A3F36, NO); b.cbox(0.4, 0.025, 0.03, x, 0.305, 0.01, L, NO); for (const k of [-0.19, 0.19]) b.box(0.025, 0.3, 0.02, x + k, 0, 0.008, L, NO);
    b.box(0.36, 0.095, 0.11, x, 0.015, 0.09, s < 0 ? PAL.madera2 : MARMOL); awning(b, x, 0.3, 0.012, 0.42, s < 0 ? PAL.toldoV : 0x2F6FA8, PAL.toldoB, 0.2, 0.075);
    if (s < 0) for (let k = 0; k < 4; k++) { const c = [PAL.naranja, 0xC8402E, 0x7FA04E, 0xE0B03C][k], X = x - 0.132 + k * 0.088; b.cbox(0.082, 0.02, 0.105, X, 0.118, 0.092, PAL.madera2, { rx: 0.22, noao: true }); if (b.lite) { b.cbox(0.07, 0.025, 0.09, X, 0.13, 0.092, c, SE); continue; } for (let i = 0; i < 6; i++) b.ico(0.0165, X - 0.02 + (i % 2) * 0.04, 0.147 - Math.floor(i / 2) * 0.0075, 0.062 + Math.floor(i / 2) * 0.031, c, NO); }
    else { b.cbox(0.35, 0.012, 0.1, x, 0.117, 0.092, 0xE4EEF2, { rx: 0.1, noao: true, keep: true }); for (let i = 0; i < 7; i++) b.ico(0.017, x - 0.144 + i * 0.048, 0.131, 0.09 + (i % 2 ? 0.014 : -0.014), i % 3 === 2 ? 0xD98C7A : 0x8FA3B0, { sz: 2.1, sy: 0.55, ry: 0.25, noao: true }); }
    person(b, x + s * 0.06, 0.028, s < 0 ? 0x2F5E46 : PAL.blanco);
  }
  b.pop();
  // cajas, farolas y quien va a la compra
  for (const [x, y, zz, c] of [[-0.86, 0.015, 0.62, 0xC8402E], [-0.86, 0.075, 0.62, PAL.naranja], [-0.75, 0.015, 0.64, 0x7FA04E], [0.36, 0.015, 0.5, 0xE0B03C]]) { b.box(0.095, 0.055, 0.075, x, y, zz, PAL.madera2, NO); b.box(0.08, 0.012, 0.06, x, y + 0.05, zz, c, NO); }
  person(b, -0.6, 0.6, 0x8A3B3B, PI); person(b, 0.6, 0.61, 0x5E7A99, PI); person(b, 0.13, 0.56, 0xC9A05A, 0.6);
  b.lamp(-0.3, 0.62, 0.34); b.lamp(0.88, 0.64, 0.34); orange(b, 0.3, 0.63, 0.9);
};

// ---------- Cementerio (4 × 4): el de San Francisco, con sus tres patios. Se puede entrar andando ----------
// El de verdad está donde estuvo el convento de San Francisco, y se reparte en tres patios: San Francisco, San José y, al fondo, San Pedro.
// En las lápidas no hay nombres.
MODELS.cementerio = (b) => {
  const R = 0.95, h = 0.2, T = 0.05, F = -0.28, GRAVA = 0xD8CBAE, LOSA = 0xC9BEA6, SETO = 0x5E7A45; // F: la tapia que separa los dos patios de delante del de San Pedro
  b.plate(1.96, 1.96, GRAVA, { y: 0.01, n: 7, jit: 0.035 }); b.box(0.25, 0.007, 1.92, 0, 0.01, 0.01, LOSA, NO); for (const [z, w] of [[0.56, 1.56], [0.235, 1.56], [-0.075, 1.56], [-0.37, 1.7]]) b.box(w, 0.006, 0.1, 0, 0.01, z, LOSA, NO);
  const tapia = (w, d, x, z, a = h) => { b.box(w, a, d, x, 0, z, PAL.cal); b.box(w + (w > d ? 0 : 0.035), 0.022, d + (w > d ? 0.035 : 0), x, a, z, PAL.teja, SE); };
  tapia(1.9 + T, T, 0, -R); for (const s of [-1, 1]) { tapia(T, 1.9, s * R, 0); tapia(0.72, T, s * 0.59, R); if (!b.lite) b.box(0.72, 0.045, 0.006, s * 0.59, 0, R + T / 2 + 0.002, PAL.albero, NO); }
  // la portada: dos machones, el arco, el frontón y la cruz, con la cancela abierta
  b.push(0, 0, R);
  for (const s of [-1, 1]) { b.box(0.13, 0.34, 0.09, s * 0.17, 0, 0, PAL.cal); b.box(0.14, 0.05, 0.1, s * 0.17, 0, 0, PAL.albero, NO); b.box(0.155, 0.022, 0.115, s * 0.17, 0.262, 0, PAL.albero, NO); b.lamp(s * 0.36, 0.1, 0.24); }
  b.box(0.47, 0.1, 0.1, 0, 0.29, 0, PAL.cal); b.box(0.5, 0.02, 0.12, 0, 0.39, 0, PAL.albero, NO);
  for (const k of [-1, 1]) b.tri([-0.2, 0.41, k * 0.035], [0.2, 0.41, k * 0.035], [0, 0.53, k * 0.035], PAL.cal, [0, 0.45, 0]); for (const s of [-1, 1]) b.slab([[s * 0.225, 0.41, 0.055], [0, 0.545, 0.055], [0, 0.545, -0.055], [s * 0.225, 0.41, -0.055]], 0.02, PAL.teja, {});
  b.text('CEMENTERIO', 0, 0.342, 0.052, 0.034, PAL.granate); cruz(b, 0, 0.53, 0, 0.13, PAL.forja, 0.013); if (!b.lite) b.cyl(0.026, 0.026, 0.012, 10, 0, 0.452, 0.037, 0x2F6FA8, { rx: PI / 2, center: true, noao: true });
  for (const s of [-1, 1]) { b.push(s * 0.1, 0, -0.045, s * 0.12); if (!b.lite) for (let i = 0; i < 5; i++) b.box(0.005, 0.24 - i * 0.008, 0.005, 0, 0.01, -0.008 - i * 0.02, PAL.forja, NO); for (const y of [0.04, 0.17]) b.box(0.006, 0.008, 0.09, 0, y, -0.048, PAL.forja, NO); b.pop(); }
  b.pop();
  // el arco por el que se pasa al patio de San Pedro
  b.push(0, 0, F); for (const s of [-1, 1]) { b.box(0.07, 0.31, 0.08, s * 0.165, 0, 0, PAL.cal); b.box(0.085, 0.018, 0.095, s * 0.165, 0.205, 0, PAL.albero, NO); b.box(0.08, 0.05, 0.09, s * 0.165, 0, 0, PAL.albero, NO); }
  b.box(0.4, 0.09, 0.08, 0, 0.25, 0, PAL.cal); b.gable(0.4, 0.1, 0.04, 0, 0.34, 0, { ov: 0.012 }); if (!b.lite) for (const k of [1, -1]) for (const s of [-1, 1]) b.tri([s * 0.13, 0.25, k * 0.038], [s * 0.13, 0.2, k * 0.038], [s * 0.075, 0.25, k * 0.038], PAL.cal, [0, 0.2, 0], NO); cruz(b, 0, 0.375, 0, 0.075, PAL.forja, 0.009);
  b.pop();
  // la capilla, al fondo
  b.push(0, 0, -0.71); b.box(0.36, 0.32, 0.34, 0, 0, 0, PAL.cal); b.box(0.37, 0.05, 0.35, 0, 0, 0, PAL.albero, NO); b.gable(0.34, 0.36, 0.14, 0, 0.32, 0, { ry: PI / 2, ov: 0.035 });
  b.push(0, 0, 0.17); b.door(0, 0, 0.11, 0.17, PAL.madera, { arch: true, frame: PAL.piedra }); b.cyl(0.024, 0.024, 0.012, 10, 0, 0.32, 0.004, 0, { rx: PI / 2, center: true, glow: true }); if (!b.lite) for (const s of [-1, 1]) b.box(0.022, 0.29, 0.012, s * 0.169, 0, 0.002, PAL.albero, NO); b.pop();
  // la espadaña, con su campana
  b.push(0, 0.44, 0.135); for (const s of [-1, 1]) b.box(0.028, 0.1, 0.04, s * 0.045, 0, 0, PAL.cal, NO); b.box(0.13, 0.022, 0.05, 0, 0.1, 0, PAL.albero, NO); if (!b.lite) { b.cone(0.018, 0.026, 8, 0, 0.062, 0, PAL.bronce, NO); b.cyl(0.019, 0.019, 0.006, 8, 0, 0.056, 0, PAL.bronce, NO); } cruz(b, 0, 0.12, 0, 0.07, PAL.forja, 0.009); b.pop();
  for (const s of [-1, 1]) b.win(s * 0.18, 0.2, 0, 0.045, 0.09, { ry: (s * PI) / 2, reja: false }); b.pop();

  const flor = [PAL.geranio, PAL.blanco, 0xE0B03C, PAL.rosa, 0x9A6BB0];
  // un ramo pequeño, el del búcaro de un nicho
  const ramito = (x, y, z, k) => { b.cyl(0.004, 0.003, 0.012, 4, x, y, z, PAL.bronce, NO); b.cone(0.008, 0.014, 4, x, y + 0.01, z, PAL.hoja, { rx: PI, center: true, noao: true }); b.cyl(0.009, 0.006, 0.008, 5, x, y + 0.014, z, flor[k % 5], NO); };
  // nichos: cuatro alturas, cada uno con su lápida; unos con flores, otros con su cruz y alguno vacío
  const nichos = (w, x, z, ry, k0) => {
    const D = 0.13, A = 0.31, n = Math.round(w / 0.092), a = w / n, f = 0.066; b.push(x, 0, z, ry); b.box(w, A, D, 0, 0, 0, PAL.cal); b.lean(w, D, A + 0.055, A, 0, 0, { ov: 0.025 });
    if (b.lite) for (let j = 0; j < 4; j++) b.quad([-w / 2 + 0.02, 0.022 + j * 0.072, f], [w / 2 - 0.02, 0.022 + j * 0.072, f], [w / 2 - 0.02, 0.074 + j * 0.072, f], [-w / 2 + 0.02, 0.074 + j * 0.072, f], MARMOL2, [0, 0.1, -1], NO);
    else for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      const X = -w / 2 + a * (i + 0.5), Y = 0.048 + j * 0.072, q = (m, c, zz, o) => b.quad([X - a / 2 + m, Y - 0.031 + m, zz], [X + a / 2 - m, Y - 0.031 + m, zz], [X + a / 2 - m, Y + 0.031 - m, zz], [X - a / 2 + m, Y + 0.031 - m, zz], c, [X, Y, -1], o), k = (i * 5 + j * 3 + k0) % 9;
      q(0.006, k === 7 ? 0xB98A5E : HUECO, f, NO); if (k === 7) continue; // sin ocupar: el tabique de ladrillo
      const c = k === 3 ? 0x5B5A5C : k === 5 ? 0xB9B4AA : k % 2 ? MARMOL : MARMOL2; q(0.011, c, f + 0.0015, NO); if (k === 1 || k === 4) ramito(X + a * 0.27, Y - 0.026, f + 0.01, i + j + k0);
      if (k === 6 || k === 3 || k === 1) { const o = k === 3 ? 0xD8B46A : PAL.bronce; for (const [u, v, y] of [[0.00175, 0.012, 0.004], [0.0065, 0.00175, 0.009]]) b.quad([X - a * 0.24 - u, Y + y - v, f + 0.003], [X - a * 0.24 + u, Y + y - v, f + 0.003], [X - a * 0.24 + u, Y + y + v, f + 0.003], [X - a * 0.24 - u, Y + y + v, f + 0.003], o, [X, Y, -1], NO); }
      if (b.fino) { // de cerca, los renglones y las letras de siempre
        const t = k === 3 ? 0xD8B46A : 0x6E6A62; b.text('D.E.P.', X + (k === 6 || k === 3 || k === 1 ? 0.006 : 0), Y + 0.01, f + 0.0028, 0.007, t); for (const y of [-0.002, -0.009]) b.quad([X - 0.012, Y + y, f + 0.0028], [X + 0.02, Y + y, f + 0.0028], [X + 0.02, Y + y + 0.0014, f + 0.0028], [X - 0.012, Y + y + 0.0014, f + 0.0028], t, [X, Y, -1], NO);
      }
    }
    b.pop();
  };
  const P = R - 0.09;
  for (const s of [-1, 1]) {
    nichos(1.0, s * P, 0.32, (-s * PI) / 2, s + 2); nichos(0.58, s * 0.6, F + 0.075, 0, s + 4); // patios de delante
    nichos(0.42, s * P, -0.56, (-s * PI) / 2, s + 1); nichos(0.56, s * 0.57, -P, 0, s + 6); // patio de San Pedro
    tapia(0.1, T, s * 0.88, F); b.box(0.66, 0.31, 0.03, s * 0.53, 0, F - 0.005, PAL.cal);
  }
  // sepulturas en tierra: la losa sobre su bordillo y, a la cabecera, la lápida o la cruz
  const tumba = (x, z, k, g = 1) => {
    const c = [MARMOL, MARMOL2, 0x55555A, MARMOL, 0xB9B4AA][k % 5], cab = (k * 3) % 4; b.push(x, 0.01, z, g > 0 ? 0 : PI); if (b.lite) { b.box(0.1, 0.046, 0.21, 0, 0, 0, c, NO); if (cab < 2) b.box(0.084, 0.07, 0.018, 0, 0.046, -0.095, c, NO); b.pop(); return; } b.box(0.1, 0.034, 0.21, 0, 0, 0, k % 3 ? PAL.piedra2 : PAL.cal2, NO); b.box(0.084, 0.014, 0.19, 0, 0.034, 0, c, SE);
    if (cab < 2) { b.box(0.084, cab ? 0.085 : 0.066, 0.018, 0, 0.034, -0.095, c, SE); if (cab && !b.lite) cruz(b, 0, 0.119, -0.095, 0.045, c, 0.01); } else if (cab === 2) cruz(b, 0, 0.034, -0.095, 0.12, PAL.forja, 0.009); else cruz(b, 0, 0.034, -0.095, 0.1, c, 0.014);
    if (k % 7 !== 3) { const x = k % 2 ? 0.02 : -0.02, z = k % 3 ? 0.055 : -0.06; if (b.fino) ramo(b, x, 0.048, z, 0.95, k); else { b.cone(0.017, 0.014, 5, x, 0.048, z, PAL.hoja, NO); b.cyl(0.014, 0.01, 0.01, 5, x, 0.058, z, flor[k % 5], NO); } } if (k % 4 === 1) for (const s of [-1, 1]) b.cyl(0.008, 0.006, 0.02, 6, s * 0.032, 0.048, -0.075, PAL.bronce, NO); if (b.fino && cab < 2) b.text('D.E.P.', 0, 0.034 + (cab ? 0.055 : 0.042), -0.0855, 0.012, k % 5 === 2 ? 0xD8B46A : 0x6E6A62);
    b.pop();
  };
  // panteón de familia: una capillita de piedra con su verja
  const panteon = (x, z, k) => {
    const c = k ? 0xD9D3C4 : 0xCFC6B2; b.push(x, 0.01, z); b.box(0.25, 0.03, 0.25, 0, 0, 0, PAL.piedra2, NO); b.box(0.2, 0.2, 0.18, 0, 0.03, -0.02, c); b.box(0.23, 0.02, 0.22, 0, 0.23, -0.01, c, NO); b.gable(0.21, 0.21, 0.06, 0, 0.25, -0.015, { ry: PI / 2, ov: 0.012 });
    for (const s of [-1, 1]) if (!b.lite) { b.cyl(0.011, 0.012, 0.2, 8, s * 0.08, 0.03, 0.086, c, NO); b.box(0.03, 0.012, 0.03, s * 0.08, 0.218, 0.086, c, NO); }
    b.box(0.08, 0.15, 0.006, 0, 0.03, 0.071, 0x33383A, NO); if (!b.lite) { for (let i = 0; i < 5; i++) b.box(0.004, 0.15, 0.004, -0.032 + i * 0.016, 0.03, 0.076, PAL.forja, NO); b.box(0.08, 0.004, 0.004, 0, 0.11, 0.077, PAL.forja, NO); b.text('FAMILIA', 0, 0.241, 0.1015, 0.012, 0x6E6A62); ramo(b, -0.06, 0.03, 0.11, 0.9, k); ramo(b, 0.06, 0.03, 0.11, 0.9, k + 2); } cruz(b, 0, 0.305, 0.08, 0.075, c, 0.012); b.pop();
  };
  const X = [0.31, 0.465, 0.62], Z = [0.72, 0.395, 0.07];
  for (const s of [-1, 1]) { panteon(s * 0.55, s > 0 ? 0.71 : 0.385, s > 0 ? 1 : 0); Z.forEach((z, j) => X.forEach((x, i) => { if (i && j === (s > 0 ? 0 : 1)) return; tumba(s * x, z, i * 2 + j * 5 + (s > 0 ? 3 : 0)); })); X.forEach((x, i) => tumba(s * (x + 0.01), -0.55, i * 3 + (s > 0 ? 6 : 1))); }
  // cipreses y setos a los dos lados del paseo, con un hueco delante de cada calle
  for (const s of [-1, 1]) {
    for (const [z, k] of [[0.83, 1.15], [0.645, 1.35], [0.47, 1.25], [0.32, 1.4], [0.155, 1.22], [-0.01, 1.36]]) if (!b.lite || z > 0.6 || z < 0.2 && z > 0.1 || z > 0.4 && z < 0.5) cypress(b, s * 0.185, z, k); for (const [z, d] of [[0.738, 0.13], [0.395, 0.1], [0.072, 0.11]]) b.box(0.045, 0.05, d, s * 0.185, 0.01, z, SETO, { noao: true, keep: true });
    cypress(b, s * 0.235, -0.5, 1.5); cypress(b, s * 0.235, -0.67, 1.42); b.bench(s * 0.205, -0.375, (-s * PI) / 2);
  }
  // el azulejo de cada patio, y la fuente con los cubos para las flores
  if (!b.lite) {
    const azul = (t1, x, y, z, ry) => { b.push(x, y, z, ry); if (y > 0.3) { b.box(0.21, 0.085, 0.02, 0, -0.012, -0.012, PAL.cal, NO); b.box(0.23, 0.012, 0.03, 0, 0.073, -0.012, PAL.albero, NO); } b.box(0.17, 0.062, 0.006, 0, 0, 0, 0x2F6FA8, NO); b.box(0.16, 0.052, 0.008, 0, 0.005, 0, 0xF4EFE0, NO); b.text('PATIO DE', 0, 0.044, 0.0085, 0.011, 0x24507F); b.text(t1, 0, 0.022, 0.0085, 0.016, 0x24507F); b.pop(); };
    for (const s of [-1, 1]) { b.push(s * 0.262, 0, F + 0.055); b.box(0.05, 0.31, 0.11, 0, 0, 0, PAL.cal, NO); b.pop(); azul(s > 0 ? 'S.FRANCISCO' : 'S.JOSÉ', s * 0.62, 0.323, F + 0.143, 0); }
    azul('S.PEDRO', 0, 0.256, F + 0.042, 0);
    b.push(0.74, 0, F - 0.02, PI); b.box(0.12, 0.07, 0.07, 0, 0.01, 0.035, PAL.piedra2, NO); b.box(0.1, 0.004, 0.05, 0, 0.076, 0.036, 0x6FA9BC, NO); b.box(0.09, 0.16, 0.012, 0, 0.01, 0.006, 0x2F6FA8, NO); b.cbox(0.008, 0.008, 0.03, 0, 0.13, 0.02, PAL.bronce, NO); for (const [x, c] of [[0.09, 0xC8402E], [0.12, 0x2F6FA8]]) b.cyl(0.018, 0.013, 0.03, 8, x, 0.01, 0.04, c, NO); b.pop();
  }
  person(b, 0.4, 0.545, 0x3A4454, 2.6); person(b, -0.76, 0.24, 0x4A3A44, -PI / 2); person(b, -0.42, -0.4, 0x8A7A66, 2.8);
};

// ---------- Tiendas (2 × 2) ----------
MODELS.churreria = (b) => {
  const A = 0x2C5B8A; shop(b, { text: 'CHURRERÍA', bg: A, zc: A, door: A, trim: 0x274E74, awn: [A, 0xF6EBCB], h: 0.5 });
  // el perol, con su rueda y su humo
  b.push(0.27, 0.01, 0.35); b.box(0.2, 0.085, 0.15, 0, 0, 0, ACERO); b.box(0.21, 0.01, 0.16, 0, 0.085, 0, 0xD9DCDF, NO); b.cyl(0.076, 0.055, 0.035, 12, 0, 0.09, 0, 0x3A3A3C, NO); b.cyl(0.069, 0.069, 0.004, 12, 0, 0.1235, 0, 0xB9822B, SE);
  for (const [r, y, c] of [[0.058, 0.128, 0xE0A648], [0.046, 0.1305, 0xB9822B], [0.036, 0.133, 0xE0A648], [0.024, 0.1355, 0xB9822B], [0.014, 0.138, 0xE0A648]]) b.cyl(r, r, 0.004, 12, 0, y, 0, c, r > 0.05 ? SE : NO); b.prop('smoke', 0, 0.19, 0); b.pop();
  person(b, 0.27, 0.245, PAL.blanco); person(b, 0.12, 0.42, 0x8A3B3B, 1.3);
  for (const [x, z] of [[-0.3, 0.4], [-0.04, 0.4]]) { table(b, x, z, A); for (const s of [-1, 1]) { b.cyl(0.011, 0.009, 0.016, 8, x + s * 0.025, 0.11, z - 0.012, PAL.blanco, NO); b.cyl(0.0095, 0.0095, 0.002, 8, x + s * 0.025, 0.1255, z - 0.012, 0x4A2A18, NO); } for (let i = 0; i < 4; i++) b.cbox(0.05, 0.008, 0.008, x, 0.115, z + 0.012 + i * 0.008, 0xD99A3E, { ry: 0.3 - i * 0.2, noao: true }); }
  person(b, -0.19, 0.4, 0x5E7A99, -1.5);
  // en la esquina, una taza de chocolate con dos churros
  b.box(0.012, 0.012, 0.13, 0.42, 0.5, 0.24, PAL.forja, NO); b.push(0.42, 0.42, 0.3); b.cyl(0.056, 0.04, 0.075, 12, 0, 0, 0, PAL.blanco, SE); b.cyl(0.049, 0.049, 0.004, 12, 0, 0.0745, 0, 0x4A2A18, SE); b.cbox(0.012, 0.04, 0.03, 0.062, 0.042, 0, PAL.blanco, NO);
  for (const s of [-1, 1]) b.cyl(0.0125, 0.0125, 0.12, 6, s * 0.018, 0.05, s * 0.012, 0xD99A3E, { rz: -s * 0.32, noao: true, keep: true }); b.pop();
};
MODELS.ferreteria = (b) => {
  const G = 0x41505A, Y = 0xF0C419; shop(b, { text: 'FERRETERÍA', bg: G, fg: Y, zc: PAL.gris, door: G, trim: G, roof: 'hip', awn: [G, 0xE6C65A] });
  // escalera de mano, apoyada en la esquina
  b.push(-0.41, 0.01, 0.27); for (const s of [-1, 1]) b.cbox(0.012, 0.46, 0.014, s * 0.034, 0.225, -0.032, PAL.madera2, { rx: -0.17, noao: true, keep: true }); for (let i = 0; i < 6; i++) b.cbox(0.068, 0.008, 0.01, 0, 0.05 + i * 0.068, -0.002 - i * 0.0118, PAL.madera2, NO); b.pop();
  // bombonas, cubos, palas y escobas, manguera y carretilla
  for (const [x, z] of [[0.4, 0.27], [0.4, 0.34], [0.33, 0.29]]) { b.cyl(0.028, 0.028, 0.062, 10, x, 0.01, z, 0xE8762E, SE); b.cyl(0.012, 0.026, 0.014, 10, x, 0.072, z, 0xE8762E, NO); b.cyl(0.016, 0.016, 0.014, 8, x, 0.086, z, 0xE4DDCF, NO); }
  for (let i = 0; i < 3; i++) b.cyl(0.034 - i * 0.001, 0.026, 0.035, 10, 0.2, 0.01 + i * 0.022, 0.3, i % 2 ? 0x9CA7AD : PAL.zinc, NO); b.cyl(0.03, 0.023, 0.045, 10, 0.12, 0.01, 0.31, 0x2F6FA8, NO); b.cyl(0.026, 0.026, 0.003, 10, 0.12, 0.0535, 0.31, 0x24292D, NO);
  b.cyl(0.04, 0.036, 0.085, 10, 0, 0.01, 0.29, 0x7A4E2C, NO); for (const [k, c] of [[-0.5, PAL.zinc], [0.1, 0xC8402E], [0.6, 0x2F7D4E]]) { b.cbox(0.007, 0.13, 0.007, k * 0.05, 0.135, 0.285, PAL.madera2, { rz: -k * 0.3, noao: true }); b.cbox(0.034, 0.036, 0.01, k * 0.076, 0.208, 0.285, c, { rz: -k * 0.3, noao: true }); }
  for (const [r, c] of [[0.05, 0x2F7D4E], [0.036, 0x24532F], [0.027, 0x2F7D4E], [0.014, 0x24532F]]) b.cyl(r, r, 0.022 + (0.05 - r) * 0.12, 12, 0.12, 0.01, 0.41, c, NO);
  b.push(-0.2, 0.01, 0.4, 1.15); b.slab([[-0.05, 0.085, 0.07], [0.05, 0.085, 0.07], [0.04, 0.075, -0.06], [-0.04, 0.075, -0.06]], 0.035, 0x2F7D4E, SE); b.cyl(0.024, 0.024, 0.014, 10, 0, 0.024, 0.085, 0x2A2A2C, { rz: PI / 2, center: true, noao: true }); for (const s of [-1, 1]) { b.cbox(0.008, 0.008, 0.25, s * 0.038, 0.058, -0.035, PAL.madera2, { rx: 0.14, noao: true }); b.box(0.008, 0.05, 0.008, s * 0.036, 0, -0.05, PAL.forja, NO); } b.pop();
  person(b, 0.27, 0.41, 0x2F4A66, 0.4);
};
MODELS.ropa = (b) => {
  const C = 0x9C4A63; shop(b, { text: 'MODAS', bg: C, zc: 0xC99AA8, door: C, trim: 0x7A364C, awn: [C, 0xF8ECEC], shut: C });
  // maniquíes delante del escaparate; el del centro, de flamenca
  const talla = (x, z, c, c2) => {
    b.push(x, 0.01, z); b.cyl(0.026, 0.03, 0.008, 10, 0, 0, 0, PAL.forja, NO); b.cyl(0.004, 0.004, 0.06, 5, 0, 0.008, 0, PAL.forja, NO);
    if (c2) { b.cone(0.044, 0.115, 10, 0, 0.034, 0, c, SE); for (const [r, y] of [[0.052, 0.03], [0.044, 0.052], [0.035, 0.073]]) { b.cyl(r * 0.72, r, 0.016, 12, 0, y, 0, c, NO); b.cyl(r + 0.002, r + 0.002, 0.004, 12, 0, y - 0.002, 0, c2, NO); } } else b.cone(0.036, 0.1, 10, 0, 0.045, 0, c, SE);
    b.cbox(0.036, 0.05, 0.024, 0, 0.14, 0, c, SE); for (const s of [-1, 1]) b.cbox(0.012, 0.04, 0.014, s * 0.024, 0.143, 0, c, { rz: s * 0.25, noao: true }); b.cyl(0.006, 0.008, 0.014, 6, 0, 0.164, 0, 0xE6D3BE, NO); b.ico(0.007, 0, 0.181, 0, PAL.madera, NO); b.pop();
  };
  talla(-0.02, 0.24, 0x2F5E8C); talla(0.13, 0.25, 0xC2283A, PAL.blanco); talla(0.28, 0.24, 0xE0B24C);
  // percha con ruedas
  b.push(0.27, 0.01, 0.39); for (const s of [-1, 1]) { b.box(0.007, 0.155, 0.007, s * 0.13, 0, 0, ACERO, NO); b.box(0.008, 0.008, 0.07, s * 0.13, 0.004, 0, ACERO, NO); } b.cbox(0.267, 0.007, 0.007, 0, 0.155, 0, ACERO, NO);
  [0x2F6B4F, 0xE9DFC8, 0xB23A2E, 0x4A6C94, 0xE0B03C, 0x7A4B78, 0xF4F0E7, 0xD98CA0].forEach((c, i) => b.cbox(0.017, i % 3 ? 0.1 : 0.078, 0.062, -0.105 + i * 0.03, 0.15 - (i % 3 ? 0.05 : 0.039), 0, c, SE)); b.pop();
  person(b, 0.05, 0.42, 0xC9A05A, 1.4); b.pots(-0.42, 0.01, 0.3, 0.05); b.pots(-0.04, 0.01, 0.45, 0.05);
};
