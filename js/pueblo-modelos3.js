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

// ---------- Cementerio (4 × 4): tapia encalada, cipreses, nichos y capilla. Se puede entrar andando ----------
MODELS.cementerio = (b) => {
  const R = 0.95, h = 0.2, T = 0.05;
  b.plate(1.96, 1.96, HIERBA, { y: 0.01, n: 5, jit: 0.05 }); b.box(0.24, 0.006, 1.66, 0, 0.01, 0.13, PAL.albero2, NO); b.box(1.5, 0.006, 0.18, 0, 0.0095, -0.36, PAL.albero2, NO);
  const tapia = (w, d, x, z) => { b.box(w, h, d, x, 0, z, PAL.cal); b.box(w + (w > d ? 0 : 0.035), 0.022, d + (w > d ? 0.035 : 0), x, h, z, PAL.teja, SE); };
  tapia(1.9 + T, T, 0, -R); for (const s of [-1, 1]) { tapia(T, 1.9, s * R, 0); tapia(0.72, T, s * 0.59, R); }
  // la portada: dos machones, el arco y la cruz, con la cancela abierta
  b.push(0, 0, R);
  for (const s of [-1, 1]) { b.box(0.13, 0.34, 0.09, s * 0.17, 0, 0, PAL.cal); b.box(0.14, 0.05, 0.1, s * 0.17, 0, 0, PAL.ocre, NO); b.box(0.155, 0.022, 0.115, s * 0.17, 0.262, 0, PAL.albero, NO); b.lamp(s * 0.36, 0.1, 0.24); }
  b.box(0.47, 0.1, 0.1, 0, 0.29, 0, PAL.cal); b.box(0.5, 0.02, 0.12, 0, 0.39, 0, PAL.albero, NO);
  for (const k of [-1, 1]) b.tri([-0.2, 0.41, k * 0.035], [0.2, 0.41, k * 0.035], [0, 0.53, k * 0.035], PAL.cal, [0, 0.45, 0]); for (const s of [-1, 1]) b.slab([[s * 0.225, 0.41, 0.055], [0, 0.545, 0.055], [0, 0.545, -0.055], [s * 0.225, 0.41, -0.055]], 0.02, PAL.teja, {});
  b.text('CEMENTERIO', 0, 0.342, 0.052, 0.034, PAL.granate); cruz(b, 0, 0.53, 0, 0.13, PAL.forja, 0.013);
  for (const s of [-1, 1]) { b.push(s * 0.1, 0, -0.045, s * 0.12); if (!b.lite) for (let i = 0; i < 5; i++) b.box(0.005, 0.24 - i * 0.008, 0.005, 0, 0.01, -0.008 - i * 0.02, PAL.forja, NO); for (const y of [0.04, 0.17]) b.box(0.006, 0.008, 0.09, 0, y, -0.048, PAL.forja, NO); b.pop(); }
  b.pop();
  // la capilla, al fondo
  b.push(0, 0, -0.71); b.box(0.36, 0.32, 0.34, 0, 0, 0, PAL.cal); b.box(0.37, 0.05, 0.35, 0, 0, 0, PAL.ocre, NO); b.gable(0.34, 0.36, 0.14, 0, 0.32, 0, { ry: PI / 2, ov: 0.035 });
  b.push(0, 0, 0.17); b.door(0, 0, 0.11, 0.17, PAL.madera, { arch: true, frame: PAL.piedra }); b.cyl(0.024, 0.024, 0.012, 10, 0, 0.32, 0.004, 0, { rx: PI / 2, center: true, glow: true }); b.pop();
  cruz(b, 0, 0.47, 0.15, 0.1, PAL.forja, 0.011); for (const s of [-1, 1]) b.win(s * 0.18, 0.2, 0, 0.045, 0.09, { ry: (s * PI) / 2, reja: false }); b.pop();
  // nichos en los costados y a los lados de la capilla: cuatro alturas, con su lápida y sus flores
  const nichos = (w, x, z, ry, k0) => {
    const D = 0.13, A = 0.31, n = Math.round(w / 0.092), a = w / n, f = 0.066; b.push(x, 0, z, ry); b.box(w, A, D, 0, 0, 0, PAL.cal); b.lean(w, D, A + 0.055, A, 0, 0, { ov: 0.025 });
    if (b.lite) for (let j = 0; j < 4; j++) b.quad([-w / 2 + 0.02, 0.022 + j * 0.072, f], [w / 2 - 0.02, 0.022 + j * 0.072, f], [w / 2 - 0.02, 0.074 + j * 0.072, f], [-w / 2 + 0.02, 0.074 + j * 0.072, f], MARMOL2, [0, 0.1, -1], NO);
    else for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      const X = -w / 2 + a * (i + 0.5), Y = 0.048 + j * 0.072, q = (m, c, zz, o) => b.quad([X - a / 2 + m, Y - 0.031 + m, zz], [X + a / 2 - m, Y - 0.031 + m, zz], [X + a / 2 - m, Y + 0.031 - m, zz], [X - a / 2 + m, Y + 0.031 - m, zz], c, [X, Y, -1], o), k = (i * 5 + j * 3 + k0) % 7;
      q(0.006, HUECO, f, NO); q(0.012, k === 3 ? 0xB9B4AA : k % 2 ? MARMOL : MARMOL2, f + 0.0015, NO); if (k === 1 || k === 4) ramo(b, X + 0.018, Y - 0.028, f + 0.012, 0.72, k);
      else if (k === 6) { b.cbox(0.004, 0.024, 0.002, X, Y + 0.004, f + 0.003, PAL.bronce, NO); b.cbox(0.014, 0.004, 0.002, X, Y + 0.008, f + 0.003, PAL.bronce, NO); }
    }
    b.pop();
  };
  for (const s of [-1, 1]) { nichos(1.28, s * (R - 0.09), 0.13, (-s * PI) / 2, s + 2); nichos(0.56, s * 0.57, -(R - 0.09), 0, s + 4); }
  // sepulturas en tierra
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * 0.5, z = 0.62 - i * 0.24, c = i % 2 ? MARMOL2 : MARMOL; b.box(0.24, 0.03, 0.11, x, 0.01, z, PAL.piedra2, NO); b.box(0.215, 0.018, 0.088, x, 0.04, z, c, SE);
    if ((i + (s > 0)) % 2) { b.box(0.018, 0.085, 0.1, x + s * 0.115, 0.03, z, c, SE); } else cruz(b, x + s * 0.112, 0.04, z, 0.1, i ? PAL.forja : MARMOL, 0.012);
    ramo(b, x - s * 0.06, 0.058, z, 1.1, i + s + 1);
  }
  // cipreses a los dos lados del paseo
  for (const s of [-1, 1]) { for (const [z, k] of [[0.72, 1.25], [0.42, 1.35], [0.12, 1.2], [-0.18, 1.32]]) cypress(b, s * 0.2, z, k); cypress(b, s * 0.26, -0.56, 1.5); b.bench(s * 0.3, -0.3, (-s * PI) / 2); bush(b, s * 0.82, 0.86, 0.9); bush(b, s * 0.45, 0.86, 1.1, 0x7C9050); }
  person(b, 0.33, 0.3, 0x3A4454, PI / 2);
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
