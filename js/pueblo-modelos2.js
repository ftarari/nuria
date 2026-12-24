// Segunda tanda de modelos (v2.8): servicios, comercios, ocio, campo y piezas pequeñas de una casilla.
// Una casilla mide 0,5; un edificio de w × d casillas ocupa w/2 × d/2, centrado en el origen y con la fachada hacia +Z.
import { dibuja as dibujaCampo } from './temas/estadio.js';
import { MODELS, PAL, rng, house, ZOC, DOOR, SHUT, olive, oak, orange, cypress, bush, pine } from './pueblo-modelos.js';

const PI = Math.PI;
const NO = { noao: true };
const GLASS = { glow: true };
const GRIS = 0xC9C6BD, ASF = 0x6B6B6C, HIERBA = 0x9DB06B, ACERO = 0xB9BDC2;

// ---------- piezas comunes ----------
// Repite fn en los cuatro lados de un cuerpo de w × d centrado en (x, z); fn(ancho, i) dibuja en un muro que mira a +Z
function sides(b, x, z, w, d, fn, which = [0, 1, 2, 3]) {
  for (const i of which) {
    const odd = i % 2;
    b.push(x, 0, z, (i * PI) / 2); b.push(0, 0, odd ? w / 2 : d / 2);
    fn(odd ? d : w, i);
    b.pop(); b.pop();
  }
}
// Fila de n ventanas repartidas en un muro de ancho W
function row(b, W, n, y, ww, wh, o = {}) { const m = o.m ?? 0.12; for (let i = 0; i < n; i++) b.win(-W / 2 + m + ((W - 2 * m) * (i + 0.5)) / n, y, 0, ww, wh, { reja: false, ...o }); }
// Edificio moderno de cubierta plana con pretil
function flat(b, x, z, w, d, h, o = {}) {
  const wall = o.wall ?? PAL.cal, band = o.band;
  b.box(w, h, d, x, 0, z, wall);
  if (o.base) b.box(w + 0.008, 0.07, d + 0.008, x, 0, z, o.base, NO);
  b.box(w + 0.03, 0.05, d + 0.03, x, h, z, band ?? PAL.cal2, NO);
  b.box(w - 0.05, 0.004, d - 0.05, x, h + 0.05, z, o.roof ?? GRIS, NO);
  if (o.floors > 1) for (let i = 1; i < o.floors; i++) b.box(w + 0.012, 0.022, d + 0.012, x, (h * i) / o.floors, z, band ?? PAL.cal2, NO);
}
// Toldo de rayas en un muro que mira a +Z
function awning(b, x, y, z, w, c1, c2 = PAL.toldoB, out = 0.15, drop = 0.07) {
  b.slab([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y - drop, z + out], [x - w / 2, y - drop, z + out]], 0.01, c1, { stripes: Math.max(3, Math.round(w / 0.06)) | 1, col2: c2, noao: true });
}
// Rótulo: tablero con letras
function sign(b, str, x, y, z, w, hh, bg, col) {
  b.cbox(w, hh, 0.02, x, y, z + 0.01, bg, { noao: true, keep: true });
  b.text(str, x, y, z + 0.022, Math.min(hh * 0.62, (w * 0.88 * 5) / (str.length * 4 - 1)), col);
}
function cross(b, x, y, z, s, col) { b.cbox(s, s / 3, 0.02, x, y, z, col, { noao: true, keep: true }); b.cbox(s / 3, s, 0.02, x, y, z, col, { noao: true, keep: true }); }
// Mesa con dos sillas
function table(b, x, z, col = 0x2F5E46, umb) {
  b.cyl(0.055, 0.055, 0.01, 8, x, 0.1, z, PAL.cal, NO); b.cyl(0.007, 0.007, 0.1, 4, x, 0, z, PAL.forja, NO);
  for (const s of [-1, 1]) { b.box(0.036, 0.012, 0.036, x + s * 0.085, 0.055, z, col, NO); b.box(0.008, 0.05, 0.036, x + s * 0.104, 0.055, z, col, NO); }
  if (umb) { b.cyl(0.005, 0.005, 0.26, 4, x, 0.1, z, PAL.cal2, NO); b.cone(0.15, 0.06, 8, x, 0.3, z, umb, NO); }
}
function car(b, x, z, ry, col) {
  b.push(x, 0, z, ry);
  b.box(0.12, 0.045, 0.25, 0, 0.025, 0, col, NO); b.box(0.105, 0.045, 0.13, 0, 0.07, -0.01, 0x46545E, NO); b.box(0.1, 0.01, 0.11, 0, 0.113, -0.01, col, NO);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.024, 0.024, 0.02, 8, sx * 0.055, 0.024, sz * 0.075, 0x2A2A2C, { rz: PI / 2, center: true, noao: true });
  b.pop();
}
function fence(b, x, z, w, d, col, hh = 0.09, gap = 0.1, skip = []) {
  sides(b, x, z, w, d, (W, i) => {
    if (skip.includes(i)) return;
    const n = Math.max(2, Math.round(W / gap));
    if (!b.lite) for (let k = 0; k <= n; k++) b.box(0.01, hh, 0.01, -W / 2 + (W * k) / n, 0, 0, col, NO);
    b.box(W, 0.012, 0.01, 0, hh * 0.8, 0, col, { noao: true, keep: true });
  });
}
function person(b, x, z, shirt, ry = 0) { b.prop('gente', x, 0, z, { a: b.giro(ry), c: shirt }); } // alguien en su sitio: lo dibuja js/gente.js
function clock(b, x, y, z, r, ring = PAL.forja) {
  b.cyl(r, r, 0.012, 14, x, y, z + 0.006, PAL.blanco, { rx: PI / 2, center: true, noao: true }); b.cyl(r * 1.14, r * 1.14, 0.008, 14, x, y, z + 0.002, ring, { rx: PI / 2, center: true, noao: true });
  b.cbox(0.007, r * 0.75, 0.004, x, y + r * 0.35, z + 0.014, PAL.forja, NO); b.cbox(r * 0.55, 0.007, 0.004, x + r * 0.25, y, z + 0.014, PAL.forja, NO);
}
function flag(b, x, z, y0, cols) { b.cyl(0.006, 0.006, 0.28, 4, x, y0, z, PAL.cal2, NO); cols.forEach((c, i) => b.box(0.1, 0.085 / cols.length, 0.006, x + 0.055, y0 + 0.19 + ((cols.length - 1 - i) * 0.085) / cols.length, z, c, NO)); }
const VERDIBLANCA = [PAL.toldoV, PAL.blanco, PAL.toldoV];

// Tienda de pueblo (2 × 2): bajo con escaparate, toldo y rótulo; vivienda arriba
function shop(b, o) {
  const w = 0.78, d = 0.6, h = o.h ?? 0.62, z = -0.12, fz = z + d / 2;
  b.plate(0.96, 0.96, PAL.piedra, { y: 0.01, n: 5, jit: 0.05 });
  house(b, { w, d, h, z, zc: o.zc, door: false, roof: o.roof || 'gable', rh: 0.16, corn: o.corn ?? PAL.cal2, wins: [] });
  if (o.wall) { b.box(w + 0.006, 0.36, d + 0.006, 0, 0, z, o.wall, NO); }
  b.push(0, 0, fz + 0.004);
  b.door(-0.24, 0, 0.14, 0.25, o.door ?? PAL.verde, { frame: o.trim });
  b.cbox(0.4, 0.2, 0.012, 0.12, 0.17, 0.006, 0, GLASS); b.cbox(0.43, 0.02, 0.03, 0.12, 0.06, 0.012, o.trim ?? PAL.madera, NO);
  for (const x of [-0.09, 0.12, 0.33]) b.cbox(0.014, 0.21, 0.02, x, 0.17, 0.01, o.trim ?? PAL.madera, NO);
  if (o.awn) awning(b, 0, 0.335, 0.004, 0.76, o.awn[0], o.awn[1]);
  sign(b, o.text, 0, 0.385, 0, 0.72, 0.085, o.bg, o.fg ?? PAL.blanco);
  if (h > 0.55) for (const x of [-0.24, 0, 0.24]) b.win(x, 0.51, 0, 0.09, 0.12, { reja: false, frame: o.trim, shut: o.shut });
  b.pop();
  sides(b, 0, z, w, d, (W) => row(b, W, 2, h - 0.13, 0.08, 0.1), [1, 3]);
}

// ---------- Casas ----------
MODELS.casita = (b, c) => {
  const v = c.v, two = v % 2, h = two ? 0.6 : 0.4, zc = ZOC[v % ZOC.length], dc = DOOR[v % DOOR.length];
  house(b, { w: 0.44, d: 0.62, h, z: -0.12, zc, dc, dx: two ? 0.08 : -0.08, dh: 0.23, wins: [two ? -0.11 : 0.1], pot: 1, rh: 0.14 });
  if (two) { b.win(0, 0.46, 0.19, 0.09, 0.15, { reja: false }); b.balcony(0, 0.35, 0.19, 0.2); b.pots(0, 0.37, 0.25, 0.16); }
  b.chimney(-0.1, -0.28, h, 0.16);
  b.plate(0.42, 0.24, PAL.piedra, { z: 0.34, y: 0.01, n: 3, m: 2, jit: 0.05 });
  b.pots(two ? -0.12 : 0.12, 0.01, 0.25, 0.12);
};
MODELS.hilera = (b, c) => {
  const v = c.v, H = [0.44, 0.6, 0.5, 0.64];
  for (let i = 0; i < 4; i++) {
    const x = -0.72 + i * 0.48, h = H[(i + v) % 4], k = i + v * 2;
    b.box(0.478, h, 0.6, x, 0, -0.12, PAL.cal); b.box(0.48, 0.075, 0.608, x, 0, -0.12, ZOC[k % ZOC.length], NO);
    b.gable(0.478, 0.6, 0.15, x, h, -0.12, { ovx: 0.004 });
    b.door(x - 0.09, 0.18, 0.11, 0.23, DOOR[k % DOOR.length], {}); b.win(x + 0.1, 0.19, 0.18, 0.1, 0.12, { pot: 1, vol: true });
    if (h > 0.55) { b.win(x, 0.45, 0.18, 0.1, 0.15, { reja: false, shut: k % 3 ? null : PAL.verde }); b.balcony(x, 0.35, 0.18, 0.2); b.pots(x, 0.37, 0.24, 0.16); }
    if (i % 2 === v % 2) b.chimney(x + 0.12, -0.26, h, 0.2, i < 2);
  }
  b.plate(1.92, 0.24, PAL.piedra, { z: 0.36, y: 0.01, n: 9, m: 1, jit: 0.05 });
  for (const x of [-0.5, 0.44]) { b.cyl(0.035, 0.03, 0.06, 6, x, 0.01, 0.28, PAL.ladrillo, NO); b.ico(0.05, x, 0.1, 0.28, PAL.hoja, NO); b.ico(0.02, x + 0.02, 0.135, 0.29, PAL.geranio, NO); }
};
MODELS.chalet = (b, c) => {
  b.plate(1.44, 1.44, HIERBA, { y: 0.01, n: 4, jit: 0.05 });
  const zc = c.v ? PAL.albero : PAL.anil;
  house(b, { w: 0.8, d: 0.5, h: 0.42, x: -0.18, z: -0.36, zc, dc: PAL.madera, dx: 0.1, wins: [-0.2, 0.28], pot: 1, rh: 0.18, side: true, shut: PAL.verde });
  b.box(0.4, 0.34, 0.4, 0.42, 0, -0.34, PAL.cal); b.box(0.408, 0.07, 0.408, 0.42, 0, -0.34, zc, NO); b.gable(0.4, 0.4, 0.13, 0.42, 0.34, -0.34, { ry: PI / 2 }); b.win(0.42, 0.19, -0.14, 0.16, 0.13, { shut: PAL.verde });
  b.chimney(-0.4, -0.46, 0.42, 0.24);
  // porche
  b.box(0.36, 0.02, 0.2, -0.08, 0.31, 0, PAL.madera2, NO); for (const x of [-0.24, 0.08]) b.box(0.025, 0.31, 0.025, x, 0, 0.08, PAL.madera2, NO);
  b.plate(0.5, 0.26, PAL.piedra, { x: -0.08, z: 0.04, y: 0.02, n: 4, m: 2, jit: 0.05 });
  // alberca
  b.box(0.5, 0.04, 0.32, 0.3, 0, 0.34, PAL.cal); b.box(0.44, 0.005, 0.26, 0.3, 0.04, 0.34, PAL.agua, NO); b.prop('water', 0.3, 0.05, 0.34, { r: 0.1 });
  orange(b, -0.5, 0.2, 1.1); orange(b, -0.42, 0.5, 1); bush(b, 0.6, 0.08, 1.4); bush(b, -0.1, 0.55, 1.2, 0x7C9050);
  sides(b, 0, 0, 1.42, 1.42, (W, i) => { if (i === 0) { b.box(W / 2 - 0.1, 0.13, 0.03, -W / 4 - 0.05, 0, 0, PAL.cal); b.box(W / 2 - 0.1, 0.13, 0.03, W / 4 + 0.05, 0, 0, PAL.cal); } else b.box(W, 0.13, 0.03, 0, 0, 0, PAL.cal); });
};
MODELS.patio = (b) => { // casa de vecinos alrededor de un patio con pozo y macetas
  const h = 0.72, W = 1.84, T = 0.42, o = W / 2 - T / 2;
  b.plate(1.9, 1.9, PAL.piedra, { y: 0.01, n: 6, jit: 0.05 });
  b.plate(W - 2 * T, W - 2 * T, 0xD8C6A2, { y: 0.02, n: 7, jit: 0.04, col2: 0xC98F66 });
  for (let i = 0; i < 4; i++) {
    b.push(0, 0, 0, (i * PI) / 2);
    const L = i % 2 ? W - 2 * T : W;
    b.box(L, h, T, 0, 0, o, PAL.cal); b.box(L + 0.008, 0.08, T + 0.008, 0, 0, o, PAL.albero, NO);
    b.gable(L, T, 0.13, 0, h, o, { ov: 0.03 });
    // galería interior
    const n = 5, li = W - 2 * T;
    b.push(0, 0, o - T / 2, PI);
    for (let k = 0; k < n; k++) { const x = -li / 2 + (li * (k + 0.5)) / n; b.box(0.03, 0.3, 0.03, x - li / n / 2 + 0.015, 0.02, 0.1, PAL.piedra, NO); if (k % 2) b.door(x, 0, 0.1, 0.22, PAL.verde); else b.win(x, 0.18, 0, 0.09, 0.11, { reja: false }); b.win(x, 0.53, 0, 0.08, 0.12, { reja: false }); }
    b.box(li, 0.025, 0.13, 0, 0.33, 0.065, PAL.cal2, NO); b.box(li, 0.1, 0.012, 0, 0.36, 0.12, 0x2F5444, NO); if (i % 2) b.pots(0, 0.46, 0.12, li * 0.5);
    b.pop();
    // fachada
    b.push(0, 0, o + T / 2);
    if (i === 0) { b.box(0.3, 0.42, 0.03, 0, 0, 0, PAL.piedra); b.door(0, 0.03, 0.17, 0.28, PAL.madera, { arch: true }); sign(b, 'PATIO', 0, 0.56, 0, 0.26, 0.06, PAL.verde, PAL.cal); }
    for (const x of [-0.7, -0.45, 0.45, 0.7]) { if (i % 2 && Math.abs(x) > 0.5) continue; b.win(x, 0.21, 0, 0.1, 0.13, {}); b.win(x, 0.53, 0, 0.1, 0.14, { reja: false, shut: PAL.verde, pot: i ? 0 : 1 }); }
    b.pop(); b.pop();
  }
  b.cyl(0.08, 0.09, 0.11, 8, 0, 0.02, 0, PAL.cal); b.cyl(0.065, 0.065, 0.005, 8, 0, 0.13, 0, 0x2E3A40, NO);
  for (const s of [-1, 1]) b.box(0.012, 0.18, 0.012, s * 0.08, 0.12, 0, PAL.forja, NO); b.cbox(0.17, 0.012, 0.012, 0, 0.3, 0, PAL.forja, NO);
  orange(b, 0.3, 0.28, 1.2); orange(b, -0.3, -0.28, 1.1);
  b.prop('smoke', 0.6, h + 0.3, -0.6);
};
MODELS.pisos = (b) => {
  b.plate(1.44, 1.44, PAL.piedra, { y: 0.01, n: 5, jit: 0.04 });
  const w = 1.1, d = 0.86, h = 1.08, z = -0.12;
  b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.01, 0.34, d + 0.01, 0, 0, z, 0xD9C9A6, NO);
  b.hip(w, d, 0.2, 0, h, z);
  for (const y of [0.34, 0.71]) b.box(w + 0.02, 0.025, d + 0.02, 0, y, z, PAL.albero, NO);
  sides(b, 0, z, w, d, (W, i) => {
    for (const y of [0.51, 0.88]) {
      if (i % 2) { row(b, W, 3, y, 0.1, 0.14, { shut: PAL.verde }); continue; }
      for (const x of [-0.38, 0, 0.38]) { b.win(x, y, 0, 0.13, 0.19, { reja: false, frame: PAL.albero }); b.balcony(x, y - 0.13, 0, 0.24); if (x && !i) b.pots(x, y - 0.11, 0.06, 0.2); }
    }
    if (i === 0) { b.door(0, 0, 0.17, 0.27, PAL.madera, { frame: PAL.piedra }); for (const x of [-0.36, 0.36]) b.cbox(0.26, 0.17, 0.012, x, 0.17, 0.008, 0, GLASS); awning(b, -0.36, 0.3, 0, 0.32, PAL.granate); awning(b, 0.36, 0.3, 0, 0.32, PAL.toldoV); } else row(b, W, 3, 0.19, 0.1, 0.12);
  });
  b.chimney(0.3, -0.2, h + 0.05, 0.2); b.chimney(-0.32, -0.1, h + 0.05, 0.2, false);
  orange(b, -0.6, 0.56, 1.1); orange(b, 0.6, 0.56, 1.1); b.bench(-0.2, 0.58); b.lamp(0.25, 0.6, 0.32);
};

// ---------- Servicios ----------
MODELS.farmacia = (b) => {
  shop(b, { text: 'FARMACIA', bg: 0x1F8A5A, zc: 0x1F8A5A, door: 0x1F8A5A, trim: 0x2C6E52, awn: [0x1F8A5A, PAL.blanco], roof: 'hip' });
  b.cbox(0.02, 0.02, 0.1, 0.42, 0.46, 0.23, PAL.forja, NO); b.push(0.42, 0.46, 0.33, PI / 2); cross(b, 0, 0, 0, 0.13, 0x27B36B); b.pop();
  b.pots(-0.42, 0.01, 0.3, 0.05);
};
MODELS.salud = (b) => { // 4 × 3
  b.plate(1.96, 1.46, GRIS, { y: 0.01, n: 6, m: 4, jit: 0.03 });
  const B = 0x3F7FA6;
  flat(b, -0.28, -0.24, 1.2, 0.86, 0.72, { floors: 2, band: B, base: B });
  flat(b, 0.6, -0.3, 0.56, 0.74, 0.4, { band: B, base: B });
  sides(b, -0.28, -0.24, 1.2, 0.86, (W, i) => { if (i === 1) return; row(b, W, i ? 3 : 5, 0.54, 0.14, 0.15, { frame: B }); if (i) row(b, W, 3, 0.2, 0.14, 0.14, { frame: B }); });
  sides(b, 0.6, -0.3, 0.56, 0.74, (W, i) => { if (i !== 3) row(b, W, 2, 0.22, 0.16, 0.15, { frame: B }); });
  // entrada acristalada con marquesina
  b.push(-0.28, 0, 0.19);
  b.cbox(0.42, 0.26, 0.012, 0, 0.14, 0.008, 0, GLASS); for (const x of [-0.21, 0, 0.21]) b.cbox(0.014, 0.27, 0.02, x, 0.14, 0.01, 0xE9E7E1, NO);
  b.box(0.62, 0.035, 0.26, 0, 0.3, 0.13, B, NO); for (const x of [-0.28, 0.28]) b.cyl(0.013, 0.013, 0.3, 6, x, 0, 0.24, 0xE9E7E1, NO);
  sign(b, 'CENTRO DE SALUD', 0, 0.385, 0, 0.8, 0.075, PAL.blanco, B);
  b.pop();
  cross(b, 0.6, 0.62, -0.02, 0.2, 0x27A070); b.box(0.02, 0.1, 0.02, 0.6, 0.44, -0.02, 0xE9E7E1, NO);
  // ambulancia
  b.push(0.62, 0, 0.38, PI / 2); b.box(0.15, 0.15, 0.34, 0, 0.03, 0, PAL.blanco, NO); b.box(0.152, 0.03, 0.342, 0, 0.09, 0, 0xE8902E, NO); b.box(0.13, 0.06, 0.02, 0, 0.11, 0.162, 0x46545E, NO); b.box(0.05, 0.02, 0.03, 0, 0.18, 0.08, 0x3F6FD0, NO);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.03, 0.03, 0.02, 8, sx * 0.07, 0.03, sz * 0.1, 0x2A2A2C, { rz: PI / 2, center: true, noao: true }); b.pop();
  orange(b, -0.84, 0.52, 1.1); bush(b, -0.6, 0.58, 1.4); b.bench(0.12, 0.58); b.lamp(-0.4, 0.62, 0.34);
};
MODELS.colegio = (b) => { // 5 × 4
  b.plate(2.46, 1.96, PAL.albero2, { y: 0.01, n: 6, m: 5, jit: 0.03 });
  const w = 2.2, d = 0.6, h = 0.74, z = -0.6;
  b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.01, 0.09, d + 0.01, 0, 0, z, PAL.ladrillo, NO); b.box(w + 0.02, 0.025, d + 0.02, 0, 0.38, z, PAL.ladrillo, NO); b.hip(w, d, 0.18, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { if (i % 2) { row(b, W, 2, 0.22, 0.12, 0.17); row(b, W, 2, 0.56, 0.12, 0.17); } else for (const y of [0.22, 0.56]) for (const x of [-0.94, -0.74, -0.54, -0.34, 0.34, 0.54, 0.74, 0.94]) b.win(x, y, 0, 0.12, 0.17, { reja: false, frame: PAL.ladrillo }); });
  // cuerpo central
  b.box(0.46, 0.9, 0.14, 0, 0, z + d / 2 + 0.03, PAL.cal); b.gable(0.18, 0.46, 0.14, 0, 0.9, z + d / 2 + 0.03, { ry: PI / 2, ov: 0.03 });
  b.push(0, 0, z + d / 2 + 0.1); b.door(0, 0, 0.2, 0.28, PAL.verde, { arch: true, frame: PAL.ladrillo }); sign(b, 'COLEGIO', 0, 0.5, 0, 0.4, 0.09, PAL.ladrillo, PAL.cal); clock(b, 0, 0.74, 0, 0.07, PAL.ladrillo); b.pop();
  // patio con pista
  b.box(1.1, 0.006, 0.8, 0.5, 0.012, 0.42, 0x5E8F6A, NO);
  b.box(1.02, 0.004, 0.012, 0.5, 0.019, 0.05, PAL.blanco, { noao: true, keep: true }); b.box(1.02, 0.004, 0.012, 0.5, 0.019, 0.79, PAL.blanco, { noao: true, keep: true }); for (const x of [-0.01, 0.5, 1.01]) b.box(0.012, 0.004, 0.75, x, 0.019, 0.42, PAL.blanco, NO);
  for (const s of [-1, 1]) { const x = 0.5 + s * 0.5; b.box(0.02, 0.26, 0.02, x, 0, 0.42, PAL.forja, NO); b.box(0.012, 0.09, 0.14, x - s * 0.02, 0.21, 0.42, PAL.blanco, NO); b.cyl(0.03, 0.03, 0.008, 8, x - s * 0.06, 0.225, 0.42, PAL.naranja, NO); }
  oak(b, -0.9, 0.2, 1.25); oak(b, -0.5, 0.62, 1); b.bench(-0.86, 0.6); b.bench(-0.4, 0.25, PI / 2);
  for (const [x, zz, col] of [[0.3, 0.3, 0xC9A05A], [0.62, 0.55, 0x5E7A99], [0.45, 0.6, 0x8A3B3B], [-0.62, 0.36, 0x2F5E46]]) person(b, x, zz, col, x * 7);
  fence(b, 0, 0.32, 2.4, 1.28, 0x2F5E46, 0.13, 0.09, [2]);
  flag(b, -0.36, z + d / 2 + 0.12, 0, VERDIBLANCA);
};
MODELS.correos = (b) => {
  shop(b, { text: 'CORREOS', bg: 0xF0C419, fg: 0x1B2945, zc: 0xE8BE2E, door: 0x1B2945, trim: 0x1B2945, roof: 'hip' });
  b.cyl(0.035, 0.035, 0.13, 8, 0.4, 0.01, 0.32, 0xF0C419, NO); b.sph(0.036, 8, 4, 0.4, 0.14, 0.32, 0xF0C419, { half: true, noao: true }); b.cbox(0.04, 0.008, 0.01, 0.4, 0.115, 0.353, 0x1B2945, NO);
};
MODELS.biblioteca = (b) => { // 3 × 2
  b.plate(1.46, 0.96, PAL.piedra, { y: 0.015, n: 6, m: 4, jit: 0.04 });
  const w = 1.2, d = 0.56, h = 0.58, z = -0.14;
  b.box(w, h, d, 0, 0, z, 0xEBDDBE); b.box(w + 0.01, 0.08, d + 0.01, 0, 0, z, PAL.piedra2, NO); b.box(w + 0.04, 0.03, d + 0.04, 0, h - 0.03, z, PAL.cal, NO); b.hip(w, d, 0.17, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { if (i) row(b, W, i % 2 ? 2 : 5, 0.3, 0.1, 0.26, { frame: PAL.cal }); else for (const x of [-0.46, -0.3, 0.3, 0.46]) b.win(x, 0.3, 0, 0.1, 0.26, { reja: false, frame: PAL.cal }); });
  // pórtico de columnas
  b.push(0, 0, z + d / 2);
  b.box(0.44, 0.03, 0.2, 0, 0, 0.1, PAL.piedra2, NO); b.box(0.42, 0.06, 0.18, 0, 0.44, 0.09, PAL.cal);
  for (const x of [-0.17, -0.06, 0.06, 0.17]) b.cyl(0.02, 0.024, 0.41, 8, x, 0.03, 0.15, PAL.cal, NO);
  b.tri([-0.23, 0.5, 0.18], [0.23, 0.5, 0.18], [0, 0.62, 0.18], PAL.cal, [0, 0.52, 0]); b.slab([[-0.25, 0.5, 0.2], [0, 0.63, 0.2], [0, 0.63, -0.02], [-0.25, 0.5, -0.02]], 0.02, PAL.teja, {}); b.slab([[0.25, 0.5, 0.2], [0, 0.63, 0.2], [0, 0.63, -0.02], [0.25, 0.5, -0.02]], 0.02, PAL.teja2, {});
  b.door(0, 0, 0.14, 0.28, PAL.madera); b.text('BIBLIOTECA', 0, 0.472, 0.183, 0.035, PAL.granate);
  b.pop();
  // libro abierto de piedra
  b.box(0.1, 0.07, 0.08, 0.5, 0.01, 0.34, PAL.piedra2); for (const s of [-1, 1]) b.cbox(0.075, 0.012, 0.09, 0.5 + s * 0.034, 0.1, 0.34, PAL.blanco, { rz: s * 0.3, noao: true });
  b.bench(-0.45, 0.34); cypress(b, 0.66, 0.3, 0.8);
};
MODELS.cuartel = (b) => { // 3 × 3, casa cuartel
  b.plate(1.46, 1.46, GRIS, { y: 0.01, n: 5, jit: 0.03 });
  const V = 0x3E6B4B, w = 1.2, d = 0.6, z = -0.36;
  b.box(w, 0.66, d, 0, 0, z, PAL.cal); b.box(w + 0.01, 0.1, d + 0.01, 0, 0, z, V, NO); b.box(w + 0.02, 0.022, d + 0.02, 0, 0.35, z, V, NO); b.hip(w, d, 0.17, 0, 0.66, z);
  sides(b, 0, z, w, d, (W, i) => { row(b, W, i % 2 ? 2 : 5, 0.5, 0.1, 0.13, { frame: V }); if (i) row(b, W, i % 2 ? 2 : 5, 0.21, 0.1, 0.12, { reja: true }); else for (const x of [-0.44, -0.22, 0.44]) b.win(x, 0.21, 0, 0.1, 0.12, {}); });
  b.push(0.12, 0, z + d / 2); b.door(0, 0, 0.16, 0.27, V, { frame: PAL.piedra, arch: true }); b.pop();
  sign(b, 'CUARTEL', -0.24, 0.355, z + d / 2, 0.36, 0.075, V, PAL.blanco);
  flag(b, 0.12, z + d / 2 + 0.04, 0.42, VERDIBLANCA);
  car(b, -0.34, 0.36, PI / 2, V); car(b, 0.38, 0.4, PI / 2 + 0.1, PAL.blanco); b.lamp(0.62, 0.62, 0.34); bush(b, -0.6, 0.6, 1.4);
};
MODELS.deposito = (b) => { // depósito de agua elevado
  b.plate(0.92, 0.92, HIERBA, { y: 0.01, n: 2, jit: 0.04 });
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; b.cyl(0.022, 0.03, 0.92, 6, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, PAL.cal); }
  for (const y of [0.32, 0.64]) b.cyl(0.215, 0.215, 0.022, 12, 0, y, 0, PAL.cal2, NO);
  b.cyl(0.045, 0.045, 0.92, 8, 0, 0, 0, 0x8FB3C2, NO);
  b.cyl(0.31, 0.22, 0.1, 12, 0, 0.9, 0, PAL.cal); b.cyl(0.31, 0.31, 0.26, 12, 0, 1, 0, PAL.cal); b.cyl(0.318, 0.318, 0.05, 12, 0, 1.08, 0, 0x4F8FB0, NO); b.cone(0.34, 0.12, 12, 0, 1.26, 0, PAL.teja, NO); b.ico(0.02, 0, 1.4, 0, PAL.forja, NO);
  b.box(0.2, 0.18, 0.16, 0.3, 0, 0.32, PAL.cal); b.lean(0.2, 0.16, 0.23, 0.18, 0.3, 0.32); b.door(0.3, 0.4, 0.07, 0.13, 0x4F8FB0);
  bush(b, -0.34, 0.3, 1.4); bush(b, -0.3, -0.34, 1.1);
};
MODELS.bomberos = (b) => { // 4 × 3
  b.plate(1.96, 1.46, GRIS, { y: 0.01, n: 6, m: 4, jit: 0.03 });
  const R = 0xB23A2E;
  flat(b, -0.1, -0.3, 1.5, 0.74, 0.56, { band: R, base: R });
  b.push(-0.1, 0, 0.07);
  for (const x of [-0.5, -0.06, 0.38]) { b.box(0.36, 0.36, 0.016, x, 0, 0.004, x < 0.3 ? 0xD9D4C8 : 0x2F3338, NO); if (x < 0.3) for (let i = 1; i < 5; i++) b.box(0.36, 0.008, 0.02, x, i * 0.072, 0.006, 0xB4AFA3, NO); b.box(0.4, 0.03, 0.03, x, 0.36, 0.01, R, NO); }
  sign(b, 'BOMBEROS', -0.06, 0.48, 0, 0.72, 0.1, R, PAL.blanco); b.pop();
  sides(b, -0.1, -0.3, 1.5, 0.74, (W, i) => row(b, W, i === 2 ? 5 : 3, 0.34, 0.12, 0.14), [2, 3]);
  // torre de prácticas
  b.box(0.3, 1.1, 0.34, 0.78, 0, -0.42, PAL.cal); b.box(0.33, 0.04, 0.37, 0.78, 1.1, -0.42, R, NO); for (const y of [0.3, 0.6, 0.9]) sides(b, 0.78, -0.42, 0.3, 0.34, () => b.win(0, y, 0, 0.1, 0.13, { reja: false, frame: R }), [0, 1]);
  // camión
  b.push(0.24, 0, 0.44, 0); b.box(0.2, 0.17, 0.44, 0, 0.04, -0.02, 0xC8322A, NO); b.box(0.2, 0.13, 0.13, 0, 0.04, 0.26, 0xC8322A, NO); b.box(0.17, 0.06, 0.012, 0, 0.1, 0.326, 0x46545E, NO); b.box(0.06, 0.02, 0.5, 0, 0.23, 0, 0xD9D6CE, NO); b.box(0.204, 0.025, 0.44, 0, 0.09, -0.02, PAL.blanco, NO); b.box(0.12, 0.02, 0.03, 0, 0.17, 0.24, 0x3F6FD0, NO);
  for (const sx of [-1, 1]) for (const sz of [-0.15, 0.2]) b.cyl(0.036, 0.036, 0.025, 8, sx * 0.09, 0.036, sz, 0x2A2A2C, { rz: PI / 2, center: true, noao: true }); b.pop();
  b.lamp(-0.86, 0.6, 0.34); bush(b, -0.8, 0.3, 1.4);
};
MODELS.residencia = (b) => { // 5 × 3, residencia de mayores con jardín
  b.plate(2.46, 1.46, HIERBA, { y: 0.01, n: 5, m: 3, jit: 0.04 });
  const w = 1.7, d = 0.56, h = 0.7, z = -0.4;
  b.box(w, h, d, -0.3, 0, z, PAL.cal); b.box(w + 0.01, 0.09, d + 0.01, -0.3, 0, z, PAL.albero, NO); b.gable(w, d, 0.18, -0.3, h, z);
  b.box(0.6, 0.7, 1.1, 0.86, 0, -0.13, PAL.cal); b.box(0.61, 0.09, 1.11, 0.86, 0, -0.13, PAL.albero, NO); b.gable(1.1, 0.6, 0.19, 0.86, h, -0.13, { ry: PI / 2 });
  const F = (W, n, i) => { for (const y of [0.21, 0.52]) row(b, W, n, y, 0.11, 0.14, { shut: PAL.verde, frame: PAL.albero, pot: i === 0 && y > 0.4 ? 1 : 0 }); };
  sides(b, -0.3, z, w, d, (W, i) => { if (i === 1) return; if (i) return F(W, i % 2 ? 2 : 6, i); for (const y of [0.52]) row(b, W, 6, y, 0.11, 0.14, { shut: PAL.verde, pot: 1 }); for (const x of [-0.7, -0.44, 0.42]) b.win(x, 0.21, 0, 0.11, 0.14, { shut: PAL.verde }); b.door(-0.05, 0, 0.2, 0.27, PAL.madera, { frame: PAL.piedra }); });
  sides(b, 0.86, -0.13, 0.6, 1.1, (W, i) => F(W, i % 2 ? 4 : 2, i), [0, 1]);
  // porche
  b.push(-0.35, 0, z + d / 2); b.box(0.9, 0.02, 0.24, 0, 0.31, 0.12, PAL.madera2, NO); for (const x of [-0.42, -0.14, 0.14, 0.42]) b.box(0.025, 0.31, 0.025, x, 0, 0.22, PAL.madera2, NO); b.plate(0.92, 0.26, PAL.piedra, { z: 0.13, y: 0.02, n: 6, m: 2, jit: 0.05 }); b.bench(-0.28, 0.08); b.bench(0.3, 0.08); b.pop();
  sign(b, 'RESIDENCIA', 0.86, 0.365, 0.42, 0.5, 0.07, PAL.verde, PAL.cal);
  b.plate(0.2, 0.6, PAL.albero2, { x: -0.35, z: 0.42, y: 0.016 }); oak(b, -0.95, 0.42, 1.1); orange(b, 0.1, 0.45, 1.15); b.bench(-0.66, 0.5); b.bench(0.32, 0.55); b.lamp(-0.2, 0.62, 0.32);
  person(b, -0.62, 0.56, 0x5E7A99); person(b, 0.3, 0.62, 0x8A3B3B); b.prop('smoke', -0.9, 1, -0.4);
};
MODELS.bus = (b) => { // 2 × 1, marquesina
  b.plate(0.96, 0.44, GRIS, { y: 0.015, n: 4, m: 2, jit: 0.04 });
  b.box(0.66, 0.02, 0.2, 0, 0.32, -0.05, PAL.verde, NO); for (const x of [-0.31, 0.31]) for (const z of [-0.13, 0.03]) b.box(0.014, 0.31, 0.014, x, 0.015, z, PAL.forja, NO);
  b.cbox(0.6, 0.2, 0.008, 0, 0.19, -0.135, 0xBFD8DF, NO); b.bench(-0.1, -0.08); b.bench(0.1, -0.08);
  b.cyl(0.008, 0.008, 0.34, 5, 0.42, 0.015, 0.1, PAL.forja, NO); b.cbox(0.11, 0.09, 0.012, 0.42, 0.36, 0.1, 0x2F6FA8, NO); b.text('BUS', 0.42, 0.36, 0.108, 0.045, PAL.blanco);
};
MODELS.gasolinera = (b) => { // 4 × 3
  b.plate(1.96, 1.46, 0x8B8A88, { y: 0.01, n: 5, m: 4, jit: 0.03 });
  flat(b, -0.55, -0.44, 0.76, 0.46, 0.4, { band: PAL.toldoV, base: GRIS });
  b.push(-0.55, 0, -0.21); b.cbox(0.4, 0.18, 0.012, -0.1, 0.17, 0.006, 0, GLASS); b.door(0.24, 0, 0.13, 0.25, PAL.toldoV); sign(b, 'TIENDA', 0, 0.335, 0, 0.5, 0.07, PAL.toldoV, PAL.blanco); b.pop();
  b.box(1.1, 0.06, 0.66, 0.32, 0.52, 0.14, PAL.blanco, NO); b.box(1.12, 0.03, 0.68, 0.32, 0.535, 0.14, PAL.toldoV, NO); for (const x of [-0.06, 0.7]) b.box(0.05, 0.52, 0.05, x, 0, 0.14, 0xE9E7E1, NO);
  for (const x of [0.12, 0.5]) { b.box(0.2, 0.03, 0.44, x, 0.01, 0.14, GRIS, NO); b.box(0.09, 0.2, 0.07, x, 0.04, 0.14, PAL.toldoV, NO); b.box(0.07, 0.06, 0.075, x, 0.16, 0.14, 0x2F3338, NO); }
  car(b, 0.32, 0.14, 0, 0xC05A3C); b.prop('lamp', 0.32, 0.5, 0.14, { warm: 1 });
  b.box(0.03, 0.66, 0.03, -0.8, 0, 0.56, PAL.cal2, NO); b.cbox(0.22, 0.2, 0.03, -0.8, 0.74, 0.56, PAL.toldoV, NO); b.text('GAS', -0.8, 0.74, 0.577, 0.08, PAL.blanco);
};
MODELS.solar = (b) => { // placas solares 3 × 3
  b.plate(1.44, 1.44, HIERBA, { y: 0.01, n: 4, jit: 0.05 });
  for (const z of [-0.46, -0.08, 0.3]) for (let i = 0; i < 4; i++) {
    const x = -0.48 + i * 0.31;
    b.slab([[x - 0.14, 0.27, z - 0.12], [x + 0.14, 0.27, z - 0.12], [x + 0.14, 0.1, z + 0.12], [x - 0.14, 0.1, z + 0.12]], 0.014, 0x2C4A78, { stripes: 4, col2: 0x365A90, edge: 0xC9CDD2, noao: true });
    for (const s of [-1, 1]) b.box(0.012, 0.18, 0.012, x + s * 0.09, 0, z, 0xB9BDC2, NO);
  }
  b.box(0.16, 0.2, 0.12, 0.6, 0, 0.56, PAL.cal); b.box(0.18, 0.02, 0.14, 0.6, 0.2, 0.56, PAL.teja2, NO); fence(b, 0, 0, 1.4, 1.4, 0x7F868C, 0.12, 0.14);
};
MODELS.estacion = (b) => { // 7 × 3, estación con vía y tren
  b.plate(3.46, 0.86, PAL.piedra, { y: 0.02, z: -0.3, n: 14, m: 3, jit: 0.05 });
  const w = 1.5, d = 0.5, h = 0.62, x = -0.4, z = -0.42;
  b.box(w, h, d, x, 0, z, 0xE9CF9A); b.box(w + 0.01, 0.1, d + 0.01, x, 0, z, PAL.piedra2, NO); b.box(w + 0.03, 0.03, d + 0.03, x, h - 0.03, z, PAL.cal, NO); b.hip(w, d, 0.18, x, h, z);
  b.box(0.42, 0.86, 0.54, x, 0, z, 0xE9CF9A); b.hip(0.42, 0.54, 0.16, x, 0.86, z);
  sides(b, x, z, w, d, (W, i) => { if (i % 2) return row(b, W, 2, 0.24, 0.1, 0.17, { frame: PAL.cal }); for (const xx of [-0.62, -0.42, 0.42, 0.62]) b.door(xx, 0, 0.11, 0.24, PAL.verde, { arch: true, frame: PAL.cal }); });
  sides(b, x, z, 0.42, 0.54, () => { b.door(0, 0, 0.17, 0.28, PAL.verde, { arch: true, frame: PAL.cal }); clock(b, 0, 0.7, 0, 0.07); sign(b, 'GUADALCANAL', 0, 0.47, 0, 0.4, 0.07, 0x1B2945, PAL.blanco); }, [0, 2]);
  // marquesina del andén
  b.slab([[x - 0.76, 0.44, z + 0.25], [x + 0.76, 0.44, z + 0.25], [x + 0.76, 0.38, z + 0.55], [x - 0.76, 0.38, z + 0.55]], 0.015, 0x4E6F5E, {}); for (const xx of [-0.7, -0.35, 0.35, 0.7]) b.cyl(0.012, 0.014, 0.38, 6, x + xx, 0.02, z + 0.5, PAL.forja, NO);
  b.bench(0.75, -0.1); b.bench(1.15, -0.1); b.lamp(1.5, -0.05, 0.38); b.lamp(-1.5, -0.05, 0.38); orange(b, 1.1, -0.5, 1.15); orange(b, 1.5, -0.5, 1.05); orange(b, -1.45, -0.5, 1.1);
  person(b, 0.95, -0.05, 0x8A3B3B); person(b, -0.5, 0.02, 0x5E7A99); person(b, -1.2, 0, 0xC9A05A);
  // vía
  b.box(3.46, 0.025, 0.46, 0, 0, 0.44, 0x9B8E7C, NO); if (!b.lite) for (let i = 0; i < 28; i++) b.box(0.045, 0.015, 0.36, -1.68 + i * 0.1245, 0.025, 0.44, 0x5E4A38, NO);
  for (const s of [-1, 1]) b.box(3.46, 0.014, 0.014, 0, 0.04, 0.44 + s * 0.11, 0x8F9498, { noao: true, keep: true });
  // tren
  const T = (tx, L, col, loco) => { b.box(L, 0.24, 0.24, tx, 0.07, 0.44, col, NO); b.box(L - 0.02, 0.03, 0.2, tx, 0.31, 0.44, 0xD9D6CE, NO); b.box(L + 0.004, 0.03, 0.244, tx, 0.12, 0.44, PAL.blanco, NO); for (const s of [-1, 1]) { b.push(tx, 0, 0.44, s < 0 ? PI : 0); const n = Math.round(L / 0.13); for (let i = 0; i < n; i++) b.cbox(0.075, 0.075, 0.01, -L / 2 + (L * (i + 0.5)) / n, 0.235, 0.123, 0, GLASS); b.pop(); } for (const xx of [-L / 2 + 0.1, L / 2 - 0.1]) b.box(0.13, 0.05, 0.2, tx + xx, 0.035, 0.44, 0x2F3338, NO); if (loco) b.box(0.03, 0.12, 0.2, tx + L / 2 + 0.01, 0.08, 0.44, 0xE0B03C, NO); };
  T(-1, 0.9, 0x2F6B4F); T(-0.06, 0.9, 0x2F6B4F); T(0.86, 0.84, 0x2F6B4F, true);
};
MODELS.reciclaje = (b) => {
  b.plate(0.46, 0.44, GRIS, { y: 0.012, n: 2, jit: 0.04 });
  [0x2F7D4E, 0x2F6FA8, 0xE0B62E].forEach((c, i) => { const x = -0.14 + i * 0.14; b.box(0.11, 0.13, 0.13, x, 0.02, -0.02, c, NO); b.box(0.12, 0.025, 0.14, x, 0.15, -0.02, c, NO); b.cbox(0.05, 0.025, 0.01, x, 0.115, 0.05, 0x26282A, NO); });
};

// ---------- Comercio ----------
MODELS.tienda = (b) => {
  shop(b, { text: 'ULTRAMARINOS', bg: PAL.verde, zc: PAL.ocre, door: PAL.verde, trim: PAL.madera, awn: [PAL.toldoV] });
  for (let k = 0; k < 3; k++) { const x = -0.02 + k * 0.15; b.box(0.13, 0.07, 0.1, x, 0.01, 0.31, PAL.madera2, NO); for (let i = 0; i < 4; i++) b.ico(0.02, x - 0.035 + (i % 2) * 0.07, 0.09, 0.285 + Math.floor(i / 2) * 0.05, [PAL.naranja, 0xC8402E, 0x7FA04E][k], NO); }
};
MODELS.bar = (b) => {
  shop(b, { text: 'BAR', bg: PAL.granate, zc: PAL.albero, door: PAL.madera, trim: PAL.madera, h: 0.5, awn: [PAL.granate, 0xF0E2C0] });
  table(b, -0.28, 0.38, PAL.granate); table(b, 0.04, 0.41, PAL.granate); table(b, 0.34, 0.37, PAL.granate);
  person(b, -0.17, 0.4, 0x5E7A99, 1.6); person(b, 0.24, 0.41, 0x2F5E46, 1.6);
  b.cyl(0.05, 0.05, 0.13, 8, -0.42, 0.01, 0.24, 0x7A4E2C, NO); b.chimney(0.24, -0.22, 0.5, 0.2);
};
MODELS.quiosco = (b) => { // helados y prensa, 1 × 1
  b.cyl(0.21, 0.22, 0.02, 8, 0, 0, 0, PAL.piedra2, NO); b.cyl(0.145, 0.145, 0.12, 8, 0, 0.02, 0, 0x5FA08A, NO); b.cyl(0.13, 0.13, 0.13, 8, 0, 0.14, 0, 0, GLASS);
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 8; b.cyl(0.01, 0.01, 0.13, 4, Math.cos(a) * 0.137, 0.14, Math.sin(a) * 0.137, PAL.cal, NO); }
  b.cone(0.24, 0.1, 8, 0, 0.27, 0, 0xE58FA6, NO); b.cyl(0.235, 0.235, 0.02, 8, 0, 0.262, 0, PAL.blanco, NO);
  b.cone(0.03, 0.08, 6, 0, 0.36, 0, 0xD9A860, { rx: PI, noao: true }); b.ico(0.036, 0, 0.45, 0, 0xF6D9E0, { noao: true, det: 1 });
};
MODELS.restaurante = (b) => { // 3 × 3
  b.plate(1.46, 1.46, PAL.piedra, { y: 0.01, n: 7, jit: 0.05 });
  const w = 1.26, d = 0.62, z = -0.36, fz = z + d / 2;
  house(b, { w, d, h: 0.68, z, zc: PAL.ladrillo, door: false, roof: 'hip', rh: 0.19, corn: PAL.albero, pil: PAL.albero, wins: [] });
  sides(b, 0, z, w, d, (W, i) => { row(b, W, i % 2 ? 2 : 5, 0.52, 0.1, 0.15, { frame: PAL.albero, pot: i ? 0 : 1 }); if (i) row(b, W, i % 2 ? 2 : 5, 0.2, 0.1, 0.13); });
  b.push(0, 0, fz); for (const x of [-0.42, 0.42]) { b.cbox(0.3, 0.2, 0.012, x, 0.16, 0.007, 0, GLASS); awning(b, x, 0.31, 0, 0.36, PAL.verde); } b.door(0, 0, 0.18, 0.27, PAL.madera, { arch: true, frame: PAL.piedra }); sign(b, 'RESTAURANTE', 0, 0.39, 0, 0.66, 0.075, PAL.madera, 0xF4E3B4); b.pop();
  for (const [x, zz] of [[-0.48, 0.3], [-0.1, 0.28], [0.34, 0.3], [-0.32, 0.56], [0.12, 0.56], [0.52, 0.56]]) table(b, x, zz, PAL.madera2, 0xEFE6D2);
  person(b, -0.37, 0.3, 0x8A3B3B, 1.6); person(b, 0.02, 0.56, 0x5E7A99, 1.6); person(b, 0.22, 0.18, PAL.blanco);
  b.chimney(-0.4, -0.5, 0.7, 0.22); b.lamp(-0.66, 0.66, 0.34); b.lamp(0.66, 0.22, 0.34);
};
MODELS.super = (b) => { // supermercado 4 × 3 con aparcamiento
  b.plate(1.96, 1.46, ASF, { y: 0.01, n: 5, m: 4, jit: 0.03 });
  const V = 0x2E8B57;
  flat(b, 0, -0.34, 1.8, 0.7, 0.48, { band: V, base: 0xD9D4C8 });
  b.box(0.9, 0.16, 0.05, 0, 0.42, 0.02, V, NO); b.text('SUPERMERCADO', 0, 0.505, 0.048, 0.085, PAL.blanco);
  b.push(0, 0, 0.01); b.cbox(1.2, 0.27, 0.012, 0, 0.17, 0.006, 0, GLASS); for (const x of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) b.cbox(0.016, 0.29, 0.024, x, 0.165, 0.01, 0xE9E7E1, NO); b.box(1.3, 0.03, 0.2, 0, 0.325, 0.1, 0xE9E7E1, NO); b.pop();
  sides(b, 0, -0.34, 1.8, 0.7, (W, i) => row(b, W, i === 2 ? 5 : 2, 0.34, 0.2, 0.07), [1, 2, 3]);
  for (let i = 0; i < 3; i++) b.box(0.2, 0.09, 0.16, -0.5 + i * 0.5, 0.53, -0.4, 0xB9BDC2, NO);
  for (let i = 0; i <= 6; i++) b.box(0.012, 0.004, 0.32, -0.84 + i * 0.24, 0.012, 0.52, PAL.blanco, NO);
  car(b, -0.72, 0.5, 0, 0xB23A2E); car(b, -0.24, 0.52, PI, 0xDDD9CF); car(b, 0.24, 0.5, 0, 0x4A6C94);
  for (let i = 0; i < 4; i++) b.box(0.05, 0.055, 0.06, 0.76, 0.03, 0.14 + i * 0.045, 0xB9BDC2, NO);
  b.lamp(0.88, 0.62, 0.4);
};
MODELS.peluqueria = (b) => {
  shop(b, { text: 'PELUQUERÍA', bg: 0x7A4B78, zc: 0xB28BB0, door: 0x7A4B78, trim: 0x5E3A5C, awn: [0xB28BB0, PAL.blanco], h: 0.62 });
  for (let i = 0; i < 6; i++) b.cyl(0.022, 0.022, 0.03, 8, 0.43, 0.14 + i * 0.03, 0.2, [0xC8323A, PAL.blanco, 0x2F6FA8][i % 3], NO);
};
MODELS.libreria = (b) => {
  shop(b, { text: 'LIBRERÍA', bg: 0x2C4A6E, zc: PAL.anil, door: 0x2C4A6E, trim: 0x2C4A6E, awn: [0x2C4A6E, 0xE9DFC8], shut: 0x3E5F7C });
  b.box(0.26, 0.08, 0.12, 0.2, 0.01, 0.32, PAL.madera2, NO); for (let i = 0; i < 9; i++) b.box(0.018, 0.055, 0.08, 0.1 + i * 0.024, 0.09, 0.32, [0xB23A2E, 0xE0B03C, 0x2F6B4F, 0x4A6C94, PAL.cal][i % 5], NO);
};
MODELS.caja = (b) => { // caja de ahorros
  b.plate(0.96, 0.96, PAL.piedra, { y: 0.01, n: 5, jit: 0.05 });
  const w = 0.8, d = 0.6, z = -0.12; b.box(w, 0.66, d, 0, 0, z, 0xE6D6B4); b.box(w + 0.01, 0.12, d + 0.01, 0, 0, z, PAL.piedra3, NO); b.box(w + 0.04, 0.035, d + 0.04, 0, 0.62, z, PAL.cal, NO); b.hip(w, d, 0.15, 0, 0.66, z);
  b.push(0, 0, z + d / 2); for (const x of [-0.34, -0.13, 0.13, 0.34]) b.box(0.05, 0.6, 0.03, x, 0, 0.012, PAL.piedra); b.door(0, 0, 0.15, 0.29, PAL.madera, { arch: true }); for (const x of [-0.235, 0.235]) { b.win(x, 0.24, 0, 0.1, 0.2, {}); b.win(x, 0.5, 0, 0.1, 0.12, { reja: false }); } sign(b, 'CAJA', 0, 0.455, 0.01, 0.24, 0.08, PAL.verde, PAL.oro); b.pop();
  sides(b, 0, z, w, d, (W) => { row(b, W, 2, 0.24, 0.1, 0.18, { reja: true }); row(b, W, 2, 0.5, 0.1, 0.12); }, [1, 2, 3]); b.bench(0.28, 0.36); b.lamp(-0.38, 0.38, 0.34);
};
MODELS.hotel = (b) => { // hospedería 4 × 3
  b.plate(1.96, 1.46, PAL.piedra, { y: 0.01, n: 7, m: 5, jit: 0.05 });
  const w = 1.6, d = 0.76, h = 1.0, z = -0.28; b.box(w, h, d, 0, 0, z, 0xF2E6CC); b.box(w + 0.01, 0.1, d + 0.01, 0, 0, z, PAL.granate, NO); for (const y of [0.35, 0.68]) b.box(w + 0.02, 0.022, d + 0.02, 0, y, z, PAL.granate, NO); b.box(w + 0.04, 0.03, d + 0.04, 0, h - 0.03, z, PAL.cal, NO); b.hip(w, d, 0.22, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { for (const y of [0.52, 0.84]) { if (i % 2) row(b, W, 3, y, 0.1, 0.16, { shut: PAL.granate }); else for (const x of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) { b.win(x, y, 0, 0.1, 0.16, { reja: false, shut: PAL.granate }); if (!i && y < 0.6) b.balcony(x, y - 0.11, 0, 0.18); } } if (i) return row(b, W, i % 2 ? 3 : 6, 0.21, 0.1, 0.14); for (const x of [-0.6, -0.38, 0.38, 0.6]) b.door(x, 0, 0.12, 0.23, 0x46545E, { arch: true, frame: PAL.granate }); b.door(0, 0, 0.22, 0.28, PAL.madera, { frame: PAL.piedra }); b.box(0.44, 0.03, 0.2, 0, 0.32, 0.1, PAL.granate, NO); for (const x of [-0.19, 0.19]) b.cyl(0.012, 0.012, 0.31, 6, x, 0.01, 0.18, PAL.oro, NO); });
  b.box(0.52, 0.17, 0.03, 0, h + 0.03, z + d / 2 - 0.01, PAL.granate, NO); b.text('HOTEL', 0, h + 0.115, z + d / 2 + 0.008, 0.11, 0xF4E3B4);
  for (const x of [-0.8, 0.8]) cypress(b, x, 0.24, 1.2); orange(b, -0.6, 0.5, 1.1); orange(b, 0.6, 0.5, 1.1); b.box(0.24, 0.006, 0.6, 0, 0.012, 0.4, PAL.granate, NO); b.lamp(-0.3, 0.6, 0.34); b.lamp(0.3, 0.6, 0.34);
};

// ---------- Cultura y fiestas ----------
MODELS.hermandad = (b) => { // casa de hermandad 2 × 3, con el paso asomando
  b.plate(0.96, 1.46, PAL.piedra, { y: 0.01, n: 5, m: 7, jit: 0.05 });
  const w = 0.84, d = 0.8, h = 0.78, z = -0.28; house(b, { w, d, h, z, zc: PAL.granate, door: false, roof: 'gableZ', rh: 0.2, corn: PAL.albero, pil: PAL.albero, wins: [] });
  sides(b, 0, z, w, d, (W) => row(b, W, 3, 0.5, 0.08, 0.17, { frame: PAL.albero }), [1, 3]);
  b.push(0, 0, z + d / 2); b.box(0.44, 0.6, 0.02, 0, 0, 0, PAL.albero); b.box(0.36, 0.5, 0.03, 0, 0, 0, 0x2B2220, NO); for (const s of [-1, 1]) b.box(0.17, 0.5, 0.014, s * 0.305, 0, 0.012, PAL.madera, NO); b.cbox(0.14, 0.1, 0.02, 0, 0.68, 0.01, PAL.granate, NO); b.cbox(0.02, 0.07, 0.025, 0, 0.68, 0.015, PAL.oro, NO); b.cbox(0.05, 0.02, 0.025, 0, 0.69, 0.015, PAL.oro, NO); b.pop();
  // paso con candelería y flores
  b.push(0, 0, 0.5); b.box(0.32, 0.14, 0.42, 0, 0.03, 0, PAL.oro); b.box(0.34, 0.02, 0.44, 0, 0.17, 0, 0xE0BE50, NO); b.box(0.28, 0.03, 0.38, 0, 0.19, 0, PAL.geranio, NO); b.box(0.33, 0.03, 0.43, 0, 0.005, 0, PAL.granate, NO);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl(0.006, 0.006, 0.22, 4, sx * 0.13, 0.19, sz * 0.18, PAL.oro, NO); b.box(0.034, 0.05, 0.034, sx * 0.13, 0.4, sz * 0.18, 0, GLASS); b.cone(0.028, 0.03, 4, sx * 0.13, 0.45, sz * 0.18, PAL.oro, NO); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) b.cyl(0.005, 0.005, 0.07 + k * 0.03, 4, -0.08 + i * 0.04, 0.21, 0.13 - k * 0.05, PAL.blanco, NO);
  b.pop(); b.prop('lamp', 0, 0.42, 0.5, {});
};
MODELS.cineverano = (b) => { // cine de verano 4 × 4
  b.plate(1.92, 1.92, PAL.albero2, { y: 0.01, n: 5, jit: 0.04 });
  sides(b, 0, 0, 1.86, 1.86, (W, i) => { if (i === 0) { for (const s of [-1, 1]) b.box(0.62, 0.34, 0.04, s * 0.62, 0, 0, PAL.cal); return; } b.box(W, i === 2 ? 0.3 : 0.34, 0.04, 0, 0, 0, PAL.cal); b.box(W, 0.025, 0.06, 0, 0.34, 0, PAL.teja2, NO); });
  // pantalla
  b.box(1.36, 0.9, 0.05, 0, 0.14, -0.86, PAL.cal); b.box(1.44, 0.05, 0.08, 0, 1.03, -0.86, PAL.verde, NO); b.cbox(1.22, 0.72, 0.012, 0, 0.6, -0.828, 0, GLASS); b.box(1.3, 0.14, 0.04, 0, 0, -0.82, 0x2B2C2E, NO);
  // entrada con taquilla
  b.box(0.62, 0.1, 0.1, 0, 0.42, 0.93, PAL.verde); for (const s of [-1, 1]) b.box(0.06, 0.44, 0.08, s * 0.29, 0, 0.93, PAL.verde); b.text('CINE', 0, 0.47, 0.985, 0.075, 0xF4E3B4); b.box(0.24, 0.28, 0.22, 0.5, 0, 0.72, PAL.cal); b.box(0.28, 0.03, 0.26, 0.5, 0.28, 0.72, PAL.verde, NO); b.win(0.5, 0.17, 0.83, 0.12, 0.1, { reja: false });
  for (let r = 0; r < 5; r++) { const z = -0.42 + r * 0.2; if (b.lite) { b.box(1.3, 0.07, 0.05, 0, 0, z, PAL.verde, NO); continue; } for (let k = 0; k < 10; k++) { const x = -0.63 + k * 0.14 + (k > 4 ? 0.04 : -0.04); b.box(0.08, 0.012, 0.07, x, 0.05, z, PAL.verde, NO); b.box(0.08, 0.07, 0.01, x, 0.055, z + 0.035, PAL.verde, NO); if ((r * 7 + k * 3) % 5 === 0) { b.box(0.036, 0.05, 0.026, x, 0.06, z, [0x8A3B3B, 0x5E7A99, 0xC9A05A][(r + k) % 3], NO); b.ico(0.017, x, 0.128, z, 0x6A4A30, NO); } } }
  for (const x of [-0.84, 0.84]) { b.push(x, 0, -0.3); b.ico(0.1, 0, 0.36, 0, 0xB0407A, { sx: 0.6, wob: 0.03, noao: true }); b.ico(0.08, 0, 0.32, 0.12, PAL.hoja, { sx: 0.6, noao: true }); b.pop(); }
  b.prop('lamp', 0, 0.36, 1.0, { warm: 1 });
};
MODELS.teatro = (b) => { // 3 × 4
  b.plate(1.46, 1.96, PAL.piedra, { y: 0.015, n: 6, m: 8, jit: 0.04 });
  const w = 1.24, d = 1.3, h = 0.86, z = -0.24; b.box(w, h, d, 0, 0, z, 0xE8D3A6); b.box(w + 0.01, 0.1, d + 0.01, 0, 0, z, PAL.piedra2, NO); b.box(w + 0.05, 0.05, d + 0.05, 0, h - 0.05, z, PAL.cal, NO); b.gable(d, w, 0.24, 0, h, z, { ry: PI / 2 }); b.box(0.9, 0.36, 0.5, 0, h, z - 0.36, 0xE8D3A6); b.hip(0.9, 0.5, 0.12, 0, h + 0.36, z - 0.36);
  sides(b, 0, z, w, d, (W) => { row(b, W, 5, 0.22, 0.1, 0.2, { frame: PAL.cal }); row(b, W, 5, 0.58, 0.1, 0.2, { frame: PAL.cal }); }, [1, 3]);
  b.push(0, 0, z + d / 2);
  b.box(1.1, 0.04, 0.3, 0, 0, 0.15, PAL.piedra2, NO); b.box(1.04, 0.05, 0.22, 0, 0.44, 0.11, PAL.cal); for (let i = 0; i < 6; i++) b.cyl(0.026, 0.03, 0.4, 8, -0.46 + i * 0.184, 0.04, 0.18, PAL.cal, NO);
  for (const x of [-0.37, 0, 0.37]) { b.door(x, 0, 0.15, 0.3, PAL.granate, { arch: true, frame: PAL.cal }); b.win(x, 0.65, 0, 0.15, 0.22, { reja: false, frame: PAL.cal }); } b.balcony(0, 0.48, 0.12, 1); sign(b, 'TEATRO', 0, 0.83, 0.03, 0.5, 0.1, PAL.granate, 0xF4E3B4);
  for (const x of [-0.185, 0.185]) b.box(0.09, 0.24, 0.012, x, 0.52, 0.006, PAL.granate, NO); b.pop();
  b.lamp(-0.5, 0.84, 0.36); b.lamp(0.5, 0.84, 0.36); b.bench(0, 0.86);
};
MODELS.museo = (b) => { // museo de pintura 4 × 3
  b.plate(1.96, 1.46, PAL.piedra, { y: 0.015, n: 8, m: 6, jit: 0.04 });
  const w = 1.7, d = 0.8, h = 0.62, z = -0.26; b.box(w, h, d, 0, 0, z, 0xD98E6A); b.box(w + 0.01, 0.1, d + 0.01, 0, 0, z, PAL.piedra, NO); b.box(w + 0.05, 0.045, d + 0.05, 0, h - 0.045, z, PAL.piedra, NO); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.07, h - 0.05, 0.07, sx * (w / 2 - 0.02), 0, z + sz * (d / 2 - 0.02), PAL.piedra, NO); b.hip(w, d, 0.18, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { if (i) return row(b, W, i % 2 ? 3 : 6, 0.32, 0.13, 0.26, { frame: PAL.piedra, reja: true }); for (const x of [-0.68, -0.44, 0.44, 0.68]) b.win(x, 0.32, 0, 0.13, 0.26, { frame: PAL.piedra }); });
  b.push(0, 0, z + d / 2); b.box(0.5, 0.78, 0.06, 0, 0, 0.02, PAL.piedra); b.box(0.54, 0.05, 0.1, 0, 0.78, 0.02, PAL.piedra2, NO); for (const s of [-1, 1]) b.box(0.06, 0.74, 0.04, s * 0.19, 0, 0.06, PAL.piedra2, NO); b.door(0, 0.05, 0.18, 0.32, PAL.madera, { arch: true }); sign(b, 'MUSEO', 0, 0.6, 0.05, 0.3, 0.085, PAL.verde, 0xF4E3B4); b.pop();
  // carteles con cuadros; el de cada exposición lo pone js/temas/fachadas.js
  for (const [x, c1] of [[-0.56, 0x3E5F7C], [0.56, 0x7B3A30]]) { b.box(0.02, 0.34, 0.02, x, 0, 0.42, PAL.forja, NO); b.box(0.2, 0.26, 0.016, x, 0.12, 0.42, PAL.oro, NO); b.box(0.16, 0.22, 0.02, x, 0.14, 0.421, c1, NO); }
  cypress(b, -0.86, 0.5, 1.15); cypress(b, 0.86, 0.5, 1.15); b.bench(-0.2, 0.58); b.bench(0.2, 0.58); b.lamp(-0.36, 0.62, 0.34);
};
MODELS.piscina = (b) => { // 5 × 4: vaso, césped, vestuarios y verja con su puerta
  const AZ = 0x4F8FB0, CX = 0.22, CZ = 0.12, W = 1.34, D = 0.7; b.plate(2.44, 1.94, HIERBA, { y: 0.01, n: 5, m: 4, jit: 0.05 }); b.plate(1.7, 1.06, 0xE3D8BF, { y: 0.018, x: CX, z: CZ, n: 9, m: 6, jit: 0.04 });
  b.box(0.2, 0.008, 0.86, -0.62, 0.01, 0.5, 0xE3D8BF, NO); b.box(1.22, 0.008, 0.2, 0.0, 0.01, -0.49, 0xE3D8BF, NO); // el camino desde la puerta y el de los vestuarios
  // el vaso: el bordillo queda bajo, para poder meterse (js/visitas/sitios6.js)
  for (const s of [-1, 1]) { b.box(W + 0.08, 0.014, 0.04, CX, 0.017, CZ + s * (D / 2 + 0.02), PAL.cal, NO); b.box(0.04, 0.014, D, CX + s * (W / 2 + 0.02), 0.017, CZ, PAL.cal, NO); if (!b.lite) { b.box(W, 0.003, 0.014, CX, 0.0225, CZ + s * (D / 2 - 0.007), 0x2F7FA8, NO); } }
  b.plate(W, D, 0x58B4D0, { y: 0.0225, x: CX, z: CZ, n: 8, m: 5, jit: 0.03 }); for (let i = 1; i < 4; i++) { if (b.lite) b.box(1.3, 0.003, 0.012, CX, 0.023, -0.23 + i * 0.175, 0xDFF2F6, { noao: true, keep: true }); else for (let k = 0; k < 13; k++) b.box(0.085, 0.005, 0.01, CX - 0.6 + k * 0.1, 0.022, -0.23 + i * 0.175, k % 2 ? 0xF1EEE6 : 0xC8402E, NO); } b.prop('water', 0.5, 0.032, 0.2, { r: 0.12 }); b.prop('water', -0.1, 0.032, 0, { r: 0.1 });
  // escaleras de mano, trampolín, silla del socorrista y ducha
  if (!b.lite) for (const [x, z, s] of [[-0.36, -0.23, -1], [0.8, 0.47, 1]]) for (const k of [-1, 1]) { b.cbox(0.006, 0.075, 0.006, x + k * 0.022, 0.05, z + s * 0.018, ACERO, NO); b.cbox(0.006, 0.006, 0.06, x + k * 0.022, 0.088, z - s * 0.008, ACERO, NO); b.cbox(0.006, 0.07, 0.006, x + k * 0.022, 0.055, z - s * 0.034, ACERO, NO); }
  b.box(0.06, 0.055, 0.075, 0.985, 0.018, 0.12, PAL.cal, NO); b.box(0.24, 0.008, 0.05, 0.93, 0.073, 0.12, AZ, NO);
  b.push(-0.6, 0.018, -0.16, PI / 2); for (const u of [-1, 1]) for (const v of [-1, 1]) b.box(0.007, 0.13, 0.007, u * 0.028, 0, v * 0.026, PAL.blanco, NO); b.box(0.068, 0.008, 0.062, 0, 0.13, 0, 0xC8402E, NO); b.box(0.068, 0.06, 0.007, 0, 0.138, -0.028, 0xC8402E, NO); if (!b.lite) for (const y of [0.035, 0.075]) b.box(0.056, 0.006, 0.006, 0, y, 0.028, PAL.blanco, NO); b.cyl(0.004, 0.004, 0.2, 4, 0.04, 0.09, -0.03, PAL.blanco, NO); b.cone(0.085, 0.035, 8, 0.03, 0.28, -0.01, PAL.blanco, NO); b.pop();
  b.box(0.1, 0.006, 0.1, -0.6, 0.018, 0.2, AZ, NO); b.cyl(0.006, 0.006, 0.215, 6, -0.635, 0.018, 0.2, ACERO, NO); b.cbox(0.04, 0.006, 0.006, -0.618, 0.232, 0.2, ACERO, NO); b.cyl(0.013, 0.008, 0.01, 8, -0.598, 0.222, 0.2, ACERO, NO);
  // vestuarios
  b.box(0.9, 0.34, 0.34, 0.3, 0, -0.74, PAL.cal); b.box(0.91, 0.07, 0.35, 0.3, 0, -0.74, AZ, NO); b.gable(0.9, 0.34, 0.1, 0.3, 0.34, -0.74); for (const s of [-1, 1]) b.win(0.3 + s * 0.45, 0.255, -0.74, 0.12, 0.05, { ry: (s * PI) / 2, reja: false });
  b.push(0.3, 0, -0.57); b.door(-0.3, 0, 0.11, 0.22, AZ); b.door(0.3, 0, 0.11, 0.22, AZ); sign(b, 'VESTUARIOS', 0, 0.255, 0, 0.4, 0.06, AZ, PAL.blanco); if (!b.lite) { for (const [x, c] of [[-0.19, 0xD9788A], [0.19, 0x2F5E8A]]) b.cbox(0.045, 0.045, 0.006, x, 0.15, 0.005, c, NO); b.cyl(0.03, 0.03, 0.01, 12, 0, 0.13, 0.008, 0xF4F1EA, { rx: PI / 2, center: true, noao: true }); b.cyl(0.016, 0.016, 0.012, 10, 0, 0.13, 0.009, PAL.cal, { rx: PI / 2, center: true, noao: true }); } b.pop();
  // sombrillas y tumbonas; en ellas se puede sentar quien pasea
  const cols = [0xE0B03C, 0xC8402E, AZ]; [[-0.9, -0.5], [-0.95, 0.1], [-0.88, 0.62], [0.02, 0.76], [0.6, 0.76]].forEach(([x, z], i) => { b.cyl(0.006, 0.006, 0.3, 4, x, 0, z, PAL.blanco, NO); b.cone(0.18, 0.07, 8, x, 0.28, z, cols[i % 3], NO); for (const s of [-1, 1]) { const c = s > 0 ? PAL.blanco : cols[(i + 1) % 3]; if (b.lite) { b.box(0.06, 0.03, 0.18, x + s * 0.11, 0.02, z, c, NO); continue; } b.push(x + s * 0.11, 0.01, z); b.box(0.06, 0.006, 0.12, 0, 0.026, 0.03, c, NO); b.cbox(0.06, 0.006, 0.075, 0, 0.05, -0.058, c, { rx: 0.75, noao: true }); for (const u of [-1, 1]) for (const v of [-0.02, 0.08]) b.box(0.005, 0.027, 0.005, u * 0.026, 0, v, PAL.blanco, NO); b.pop(); } });
  for (const [x, z] of [[0.5, -0.05], [0.7, 0.3]]) { b.ico(0.017, x, 0.036, z, 0x6A4A30, NO); b.ico(0.02, x + 0.03, 0.028, z, 0xE2B791, NO); }
  oak(b, 1.02, -0.66, 1.1); pine(b, -1.0, -0.8, 1.05); bush(b, 1, 0.8, 1.5); bush(b, 0.95, -0.4, 1.3); if (!b.lite) for (let i = 0; i < 7; i++) bush(b, -0.8 + i * 0.12, -0.88, 1.1, i % 3 ? 0x5E7A45 : 0x7C9050); person(b, -0.32, 0.82, 0x8FB3C8, PI);
  // la verja, con su puerta
  const V = 0x2F5E46, F = 0.95; fence(b, 0, 0, 2.4, 1.9, V, 0.13, 0.12, [0]); for (const [x0, x1] of [[-1.2, -0.73], [-0.51, 1.2]]) { const n = Math.round((x1 - x0) / 0.12); if (!b.lite) for (let k = 0; k <= n; k++) b.box(0.01, 0.13, 0.01, x0 + ((x1 - x0) * k) / n, 0, F, V, NO); b.box(x1 - x0, 0.012, 0.01, (x0 + x1) / 2, 0.104, F, V, { noao: true, keep: true }); }
  for (const s of [-1, 1]) { b.box(0.045, 0.27, 0.045, -0.62 + s * 0.125, 0, F, PAL.cal, NO); if (!b.lite) { b.box(0.047, 0.05, 0.047, -0.62 + s * 0.125, 0, F, AZ, NO); b.push(-0.62 + s * 0.1, 0, F - 0.02, -s * 0.25); for (let i = 0; i < 4; i++) b.box(0.006, 0.17, 0.006, 0, 0.01, -0.012 - i * 0.024, V, NO); for (const y of [0.03, 0.16]) b.box(0.007, 0.008, 0.09, 0, y, -0.048, V, NO); b.pop(); } } b.box(0.36, 0.06, 0.03, -0.62, 0.262, F, AZ, NO); b.text('PISCINA', -0.62, 0.292, F + 0.0165, 0.036, PAL.blanco);
};
MODELS.futbol = (b) => { // campo de fútbol 8 × 5, blanco y verde. Los jugadores, el balón, las redes, el marcador y el público los pone js/temas/campo.js
  b.plate(3.96, 2.46, 0xB9B5A9, { y: 0.01, n: 8, m: 5, jit: 0.03 });
  const L = 2.9, A = 1.5, z = 0.34; for (let i = 0; i < 10; i++) b.box(L / 10, 0.008, A, -L / 2 + (L / 10) * (i + 0.5), 0.012, z, i % 2 ? 0x5F9E4B : 0x6DAA55, { noao: true, keep: true });
  const ln = (x, zz, w, d) => b.box(w, 0.003, d, x, 0.021, z + zz, PAL.blanco, { noao: true, keep: true });
  ln(0, -A / 2 + 0.06, L - 0.12, 0.014); ln(0, A / 2 - 0.06, L - 0.12, 0.014); for (const x of [-L / 2 + 0.06, 0, L / 2 - 0.06]) ln(x, 0, 0.014, A - 0.12);
  for (const s of [-1, 1]) { ln(s * (L / 2 - 0.38), 0, 0.012, 0.8); ln(s * (L / 2 - 0.22), 0.4, 0.33, 0.012); ln(s * (L / 2 - 0.22), -0.4, 0.33, 0.012); const x = s * (L / 2 - 0.05); for (const t of [-1, 1]) b.box(0.014, 0.16, 0.014, x, 0.01, z + t * 0.16, PAL.blanco, NO); b.box(0.014, 0.014, 0.33, x, 0.16, z, PAL.blanco, { noao: true, keep: true }); }
  if (!b.lite) for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, a2 = ((i + 1) / 16) * PI * 2, r = 0.2; b.quad([Math.cos(a) * r, 0.024, z + Math.sin(a) * r], [Math.cos(a2) * r, 0.024, z + Math.sin(a2) * r], [Math.cos(a2) * (r - 0.014), 0.024, z + Math.sin(a2) * (r - 0.014)], [Math.cos(a) * (r - 0.014), 0.024, z + Math.sin(a) * (r - 0.014)], PAL.blanco, [0, -1, z], NO); }
  // grada, entrada, banquillos, ambigú y vestuarios: por dónde se anda y qué hay en cada sitio, en js/temas/estadio.js
  dibujaCampo(b);
  for (const sx of [-1, 1]) for (const [x, zz] of [[1.8, -0.6], [1.915, 0.885]]) { b.cyl(0.016, 0.022, 1.0, 6, sx * x, 0, zz, 0xC9CDD2, NO); b.cbox(0.2, 0.1, 0.03, sx * x, 1.02, zz, 0, GLASS); b.prop('lamp', sx * x, 1.02, zz, { warm: 1 }); }
  flag(b, -1.72, -1.0, 0.2, VERDIBLANCA); fence(b, 0, 0, 3.9, 2.4, PAL.toldoV, 0.12, 0.16, [0, 2]);
  for (const [x0, x1] of [[-1.95, 1.575], [1.825, 1.95]]) { const n = Math.max(1, Math.round((x1 - x0) / 0.16)); if (!b.lite) for (let k = 0; k <= n; k++) b.box(0.01, 0.12, 0.01, x0 + ((x1 - x0) * k) / n, 0, 1.2, PAL.toldoV, NO); b.box(x1 - x0, 0.012, 0.01, (x0 + x1) / 2, 0.096, 1.2, PAL.toldoV, { noao: true, keep: true }); }
};
MODELS.noria = (b) => { // 3 × 3; la rueda la mueve la vista 3D
  b.plate(1.44, 1.44, PAL.albero2, { y: 0.01, n: 5, jit: 0.04 }); b.box(1, 0.05, 0.6, 0, 0.01, 0, PAL.madera2);
  for (const sz of [-1, 1]) { for (const s of [-1, 1]) b.cbox(0.04, 1.02, 0.04, s * 0.24, 0.52, sz * 0.17, PAL.toldoV, { rz: s * 0.45, noao: true }); b.cyl(0.05, 0.05, 0.05, 10, 0, 0.96, sz * 0.17, PAL.blanco, { rx: PI / 2, center: true, noao: true }); }
  b.box(0.22, 0.26, 0.2, 0.52, 0.01, 0.5, PAL.granate); b.cone(0.2, 0.12, 4, 0.52, 0.27, 0.5, PAL.toldoB, { ry: PI / 4, noao: true }); b.win(0.52, 0.17, 0.6, 0.12, 0.09, { reja: false }); fence(b, 0, 0, 1.3, 1.3, PAL.toldoV, 0.1, 0.13, [0]);
  for (let i = 0; i < 9; i++) b.ico(0.022, -0.6 + i * 0.15, 0.4 - Math.sin((i / 8) * PI) * 0.05, 0.64, [0xC8323A, 0xF2E9D8, 0x0D6E48, 0xE0B03C][i % 4], NO); for (const x of [-0.62, 0.62]) b.box(0.014, 0.42, 0.014, x, 0, 0.64, PAL.cal, NO);
  b.prop('wheel', 0, 0.96, 0); b.prop('lamp', 0, 0.96, 0.24, { warm: 1 });
};
// Rueda de la noria (centro en el origen, gira alrededor de Z). La usa pueblo3d.js
export function wheel(b) {
  const n = 12, R = 0.74;
  for (const z of [-0.09, 0.09]) for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, m = ((i + 0.5) / n) * PI * 2; b.cbox(R, 0.014, 0.012, Math.cos(a) * R / 2, Math.sin(a) * R / 2, z, PAL.blanco, { rz: a, noao: true }); b.cbox(2 * R * Math.sin(PI / n) * 1.02, 0.024, 0.016, Math.cos(m) * R * 0.97, Math.sin(m) * R * 0.97, z, i % 2 ? PAL.toldoV : PAL.blanco, { rz: m + PI / 2, noao: true }); b.cbox(0.02, 0.02, 0.02, Math.cos(a) * R, Math.sin(a) * R, z * 1.12, 0, GLASS); }
  b.cyl(0.05, 0.05, 0.3, 10, 0, 0, 0, PAL.granate, { rx: PI / 2, center: true, noao: true });
}
export function cabin(b, col) { b.cbox(0.13, 0.06, 0.12, 0, -0.1, 0, col, NO); b.cbox(0.14, 0.012, 0.13, 0, -0.01, 0, PAL.blanco, NO); for (const s of [-1, 1]) b.cbox(0.008, 0.09, 0.008, s * 0.055, -0.045, 0, PAL.forja, NO); }
MODELS.castillo = (b) => { // 6 × 6, castillo de la sierra
  const P1 = 0xC9B78F, P2 = PAL.piedra2, P3 = PAL.piedra3, S = 2.3;
  b.plate(2.9, 2.9, 0x9DA66E, { y: 0.01, n: 5, jit: 0.06 }); b.plate(S, S, PAL.albero2, { y: 0.02, n: 6, jit: 0.05 });
  const merlon = (W, y, z, dd) => { const n = Math.max(2, Math.round(W / 0.15)); for (let i = 0; i < n; i++) if (i % 2 === 0) b.box(W / n, 0.08, dd, -W / 2 + (W * (i + 0.5)) / n, y, z, P2, { noao: true, keep: true }); };
  sides(b, 0, 0, S, S, (W, i) => { if (i === 0) { for (const s of [-1, 1]) b.box(0.75, 0.56, 0.12, s * 0.7, 0, 0, P1, { jit: 0.04 }); b.box(0.66, 0.24, 0.12, 0, 0.4, 0, P1); b.box(0.04, 0.4, 0.12, -0.31, 0, 0, P1); b.box(0.04, 0.4, 0.12, 0.31, 0, 0, P1); } else b.box(W, 0.56, 0.12, 0, 0, 0, P1, { jit: 0.04 }); if (i) merlon(W - 0.3, 0.56, 0.03, 0.06); else { merlon(0.62, 0.64, 0.03, 0.06); for (const s of [-1, 1]) { b.push(s * 0.73, 0, 0); merlon(0.54, 0.56, 0.03, 0.06); b.pop(); } } if (!b.lite) for (let k = 0; k < 9; k++) { const x = -W / 2 + 0.2 + ((k * 0.61) % (W - 0.4)); if (i || Math.abs(x) > 0.5) b.box(0.12, 0.04, 0.01, x, 0.08 + ((k * 0.17) % 0.4), 0.062, k % 2 ? P2 : P3, NO); } });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = (sx * S) / 2, z = (sz * S) / 2; b.cyl(0.2, 0.23, 0.8, 10, x, 0, z, P1, { jit: 0.05 }); b.cyl(0.23, 0.21, 0.06, 10, x, 0.8, z, P2, NO); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.box(0.07, 0.08, 0.07, x + Math.cos(a) * 0.18, 0.86, z + Math.sin(a) * 0.18, P2, { ry: -a, noao: true, keep: true }); } }
  // portada
  b.push(0, 0, S / 2); for (const s of [-1, 1]) { b.box(0.2, 0.84, 0.26, s * 0.36, 0, 0.02, P1, { jit: 0.04 }); b.push(s * 0.36, 0, 0.02); merlon(0.24, 0.84, 0.1, 0.05); merlon(0.24, 0.84, -0.1, 0.05); b.pop(); } for (const s of [-1, 1]) { b.box(0.022, 0.38, 0.25, s * 0.262, 0.012, -0.175, PAL.madera, NO); if (!b.lite) for (const y of [0.09, 0.29]) b.box(0.004, 0.018, 0.23, s * 0.249, y, -0.175, PAL.forja, NO); } b.pop(); // el portón, abierto: a pie se puede entrar
  // torre del homenaje
  b.box(0.76, 1.36, 0.76, -0.45, 0, -0.5, P1, { jit: 0.04 }); b.box(0.82, 0.05, 0.82, -0.45, 1.36, -0.5, P2, NO); b.push(-0.45, 0, -0.5); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, (i * PI) / 2); merlon(0.82, 1.41, 0.38, 0.06); b.win(0, 0.98, 0.38, 0.08, 0.16, { reja: false, frame: P2 }); b.win(-0.2, 0.55, 0.38, 0.05, 0.12, { reja: false }); b.pop(); } b.door(0.1, 0.38, 0.14, 0.26, PAL.madera, { arch: true, frame: P2 }); b.pop();
  flag(b, -0.45, -0.5, 1.4, VERDIBLANCA);
  house(b, { w: 0.8, d: 0.4, h: 0.34, x: 0.6, z: -0.72, zc: PAL.piedra2, dc: PAL.madera, dx: 0, wins: [-0.22, 0.22], rh: 0.14 });
  b.cyl(0.09, 0.1, 0.12, 8, 0.3, 0.02, 0.2, P2); b.cyl(0.07, 0.07, 0.005, 8, 0.3, 0.14, 0.2, 0x2E3A40, NO); for (const s of [-1, 1]) b.box(0.014, 0.18, 0.014, 0.3 + s * 0.09, 0.12, 0.2, PAL.madera, NO); b.cbox(0.2, 0.014, 0.014, 0.3, 0.3, 0.2, PAL.madera, NO);
  oak(b, 0.75, 0.4, 1.2); cypress(b, -0.8, 0.6, 1.2); cypress(b, -0.55, 0.7, 1); b.prop('lamp', 0, 0.5, S / 2 + 0.16, { warm: 1 });
  const r = rng(9); for (let i = 0; i < 10; i++) { const a = r() * PI * 2; b.ico(0.05 + r() * 0.03, Math.max(-1.42, Math.min(1.42, Math.cos(a) * 1.9)), 0.03, Math.max(-1.42, Math.min(1.42, Math.sin(a) * 1.9)), P3, { sy: 0.6, jit: 0.1 }); }
};

// ---------- Campo ----------
MODELS.trigal = (b) => { // 4 × 3
  b.plate(1.92, 1.42, 0xC9A760, { y: 0.012, n: 6, m: 4, jit: 0.05 });
  const rows = 11; for (let i = 0; i < rows; i++) { const z = -0.62 + i * 0.124; for (let k = 0; k < (b.lite ? 1 : 6); k++) { const n = b.lite ? 1 : 6, L = 1.84 / n; b.box(L - 0.01, 0.1 + ((i * 3 + k * 5) % 4) * 0.012, 0.062, -0.92 + L * (k + 0.5), 0, z, (i + k) % 3 ? 0xE0BF62 : 0xD6B254, { noao: true, jit: 0.04 }); } }
  b.push(0.3, 0, 0.1, 0.3); b.box(0.02, 0.36, 0.02, 0, 0, 0, PAL.madera, NO); b.box(0.24, 0.02, 0.02, 0, 0.26, 0, PAL.madera, NO); b.box(0.12, 0.12, 0.05, 0, 0.18, 0, 0x5E7A99, NO); b.ico(0.04, 0, 0.36, 0, 0xE8CFA0, NO); b.cone(0.07, 0.06, 8, 0, 0.38, 0, 0xB9893F, NO); b.pop();
  b.prop('crop', 0, 0.3, 0);
};
MODELS.olivargrande = (b) => { // 4 × 4
  b.plate(1.94, 1.94, PAL.tierra, { y: 0.012, n: 6, jit: 0.05 }); const r = rng(21);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = -0.72 + i * 0.48 + (r() - 0.5) * 0.05, z = -0.72 + k * 0.48 + (r() - 0.5) * 0.05; if (i === 3 && k === 3) continue; if (!b.lite) b.cyl(0.09, 0.095, 0.006, 8, x, 0.012, z, PAL.tierra2, NO); olive(b, x, z, 1.25, r); }
  b.push(0.7, 0, 0.7, 0.5); b.box(0.14, 0.1, 0.2, 0, 0.06, 0, 0xB23A2E, NO); b.box(0.12, 0.09, 0.09, 0, 0.16, -0.05, 0x46545E, NO); b.box(0.13, 0.012, 0.11, 0, 0.25, -0.05, 0xB23A2E, NO); for (const s of [-1, 1]) { b.cyl(0.055, 0.055, 0.03, 10, s * 0.08, 0.055, -0.07, 0x2A2A2C, { rz: PI / 2, center: true, noao: true }); b.cyl(0.032, 0.032, 0.025, 8, s * 0.075, 0.032, 0.09, 0x2A2A2C, { rz: PI / 2, center: true, noao: true }); } b.pop();
  b.prop('crop', -0.3, 0.35, 0); b.prop('crop', 0.4, 0.35, -0.3);
};
function sheep(b, x, z, ry) { b.push(x, 0, z, ry); b.ico(0.055, 0, 0.075, 0, 0xF1ECDF, { sz: 1.35, det: 1, wob: 0.012, noao: true }); b.ico(0.026, 0, 0.1, 0.08, 0x4A4038, NO); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.01, 0.045, 0.01, sx * 0.025, 0, sz * 0.035, 0x4A4038, NO); b.pop(); }
function pig(b, x, z, ry) { b.push(x, 0, z, ry); b.ico(0.05, 0, 0.065, 0, 0x3B3331, { sz: 1.6, sy: 0.85, noao: true }); b.ico(0.028, 0, 0.065, 0.085, 0x3B3331, { sz: 1.3, noao: true }); b.cbox(0.02, 0.016, 0.015, 0, 0.058, 0.122, 0x8A6A60, NO); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.012, 0.04, 0.012, sx * 0.025, 0, sz * 0.045, 0x2B2523, NO); b.pop(); }
MODELS.ovejas = (b) => { // 3 × 3
  b.plate(1.42, 1.42, HIERBA, { y: 0.01, n: 4, jit: 0.06 }); fence(b, 0, 0, 1.36, 1.36, PAL.madera2, 0.13, 0.17);
  b.box(0.5, 0.26, 0.34, -0.38, 0, -0.44, PAL.piedra3, { jit: 0.05 }); b.lean(0.5, 0.34, 0.34, 0.24, -0.38, -0.44); b.box(0.2, 0.18, 0.02, -0.38, 0, -0.268, 0x2B2220, NO);
  for (const [x, z, r] of [[0.1, -0.1, 0.4], [0.42, 0.15, 2], [-0.2, 0.24, -1], [0.2, 0.42, 1.2], [0.45, -0.4, 3], [-0.45, 0.45, 0.2], [0.05, 0.12, 4]]) sheep(b, x, z, r);
  b.box(0.24, 0.04, 0.07, 0.4, 0.01, -0.12, PAL.madera, NO); b.box(0.21, 0.006, 0.05, 0.4, 0.05, -0.12, PAL.agua, NO); oak(b, 0.5, 0.48, 0.8); b.prop('crop', 0, 0.3, 0);
};
MODELS.gallinero = (b) => { // 2 × 1
  b.plate(0.94, 0.44, PAL.albero2, { y: 0.01, n: 3, m: 1, jit: 0.05 }); b.box(0.28, 0.17, 0.26, -0.28, 0.05, -0.04, PAL.madera2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.02, 0.05, 0.02, -0.28 + sx * 0.12, 0, -0.04 + sz * 0.11, PAL.madera, NO); b.gable(0.28, 0.26, 0.09, -0.28, 0.22, -0.04, { wall: PAL.madera2, ov: 0.03 }); b.box(0.07, 0.09, 0.012, -0.28, 0.06, 0.09, 0x2B2220, NO); b.cbox(0.06, 0.008, 0.12, -0.28, 0.035, 0.14, PAL.madera, { rx: 0.45, noao: true });
  for (const [x, z, c, r] of [[0, 0.05, 0xF1ECDF, 0.5], [0.16, -0.08, 0xB0623E, 2], [0.28, 0.1, 0xF1ECDF, 4], [0.36, -0.06, 0x8A5A32, 1], [0.1, 0.13, 0xB0623E, 5]]) { b.push(x, 0, z, r); b.ico(0.026, 0, 0.04, 0, c, { sz: 1.3, noao: true }); b.ico(0.014, 0, 0.07, 0.026, c, NO); b.ico(0.007, 0, 0.085, 0.026, 0xC8323A, NO); b.pop(); } fence(b, 0, 0, 0.92, 0.42, 0xA9ADA8, 0.12, 0.1); b.prop('crop', 0, 0.2, 0);
};
MODELS.colmenas = (b) => {
  for (const [x, z, c] of [[-0.12, -0.08, 0xEBD9A8], [0.1, -0.1, 0xB9D0C2], [0, 0.1, 0xE3C2A0]]) { b.box(0.1, 0.03, 0.09, x, 0, z, PAL.madera, NO); b.box(0.1, 0.1, 0.09, x, 0.03, z, c, NO); b.box(0.12, 0.018, 0.11, x, 0.13, z, 0x8F979E, NO); b.box(0.05, 0.01, 0.012, x, 0.04, z + 0.045, 0x2B2220, NO); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3; b.ico(0.028, Math.cos(a) * 0.19, 0.025, Math.sin(a) * 0.19, PAL.hoja, NO); b.ico(0.015, Math.cos(a) * 0.19, 0.055, Math.sin(a) * 0.19, i % 2 ? 0x9A6FB0 : 0xE0B03C, NO); } b.prop('crop', 0, 0.2, 0);
};
MODELS.dehesa = (b) => { // 5 × 4, encinas y cerdos ibéricos
  b.plate(2.44, 1.94, 0xB3B97A, { y: 0.01, n: 6, m: 5, jit: 0.06 }); const r = rng(33);
  for (const [x, z, s] of [[-0.8, -0.5, 1.6], [0.2, -0.55, 1.4], [0.85, -0.1, 1.7], [-0.35, 0.25, 1.5], [0.6, 0.6, 1.3], [-0.9, 0.62, 1.25]]) oak(b, x, z, s, r);
  for (const [x, z, a] of [[-0.55, -0.2, 1], [-0.1, -0.2, 2.5], [0.3, 0.05, 4], [0.05, 0.6, 0.6], [0.5, 0.25, 5.4], [-0.5, 0.6, 3], [0.6, -0.55, 1.8]]) pig(b, x, z, a);
  b.box(0.4, 0.2, 0.26, 0.95, 0, -0.72, PAL.cal); b.lean(0.4, 0.26, 0.27, 0.19, 0.95, -0.72); fence(b, 0, 0, 2.4, 1.9, PAL.piedra3, 0.09, 0.3); b.prop('crop', 0, 0.4, 0); b.prop('crop', 0.7, 0.4, 0.3);
};

// ---------- Jardines y detalles ----------
MODELS.arbol = (b, c) => { b.box(0.2, 0.025, 0.2, 0, 0, 0, PAL.piedra, NO); b.box(0.15, 0.028, 0.15, 0, 0, 0, PAL.huerta, NO); orange(b, 0, 0, 1.35, rng(c.v + 3)); };
MODELS.cipres = (b) => { cypress(b, 0, 0, 1.7); for (let i = 0; i < 4; i++) { const a = i * 1.7; bush(b, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.6, 0x7C9050); } };
MODELS.macetas = (b, c) => { for (const [x, z, s] of [[-0.11, -0.06, 1.1], [0.1, -0.08, 1.25], [0, 0.1, 1]]) { b.cyl(0.05 * s, 0.038 * s, 0.08 * s, 8, x, 0, z, c.v ? 0x4A6C94 : PAL.ladrillo, NO); b.ico(0.065 * s, x, 0.115 * s, z, PAL.hoja, NO); for (let i = 0; i < 4; i++) b.ico(0.02 * s, x + Math.cos(i * 1.6) * 0.045, 0.15 * s, z + Math.sin(i * 1.6) * 0.045, [PAL.geranio, PAL.rosa][(i + (x > 0 ? 1 : 0)) % 2], NO); } };
MODELS.banco = (b) => { b.plate(0.42, 0.34, PAL.piedra, { y: 0.012, n: 3, m: 2, jit: 0.05 }); b.push(0, 0.012, -0.02, 0, 1.2); b.bench(0, 0); b.pop(); };
MODELS.farolita = (b) => { b.lamp(0, 0, 0.46); b.box(0.07, 0.03, 0.07, 0, 0, 0, PAL.piedra2, NO); };
MODELS.pozo = (b) => {
  b.cyl(0.2, 0.21, 0.015, 10, 0, 0, 0, PAL.piedra, NO); b.cyl(0.12, 0.13, 0.13, 10, 0, 0.01, 0, PAL.cal); b.cyl(0.1, 0.1, 0.004, 10, 0, 0.14, 0, 0x3B6E80, NO); for (const s of [-1, 1]) b.box(0.018, 0.24, 0.018, s * 0.12, 0.12, 0, PAL.madera, NO); b.gable(0.28, 0.2, 0.07, 0, 0.35, 0, { ov: 0.02, wall: PAL.madera }); b.cyl(0.012, 0.012, 0.24, 6, 0, 0.31, 0, PAL.madera2, { rz: PI / 2, center: true, noao: true }); b.cyl(0.024, 0.02, 0.04, 6, 0.03, 0.18, 0, PAL.zinc, NO);
};
MODELS.estatua = (b) => {
  b.box(0.34, 0.03, 0.34, 0, 0, 0, PAL.piedra2, NO); b.box(0.2, 0.2, 0.2, 0, 0.03, 0, PAL.piedra); b.box(0.24, 0.025, 0.24, 0, 0.23, 0, PAL.piedra2, NO); const B = 0x6F8577; b.cone(0.07, 0.17, 8, 0, 0.25, 0, B, NO); b.cbox(0.075, 0.09, 0.05, 0, 0.4, 0, B, NO); b.ico(0.032, 0, 0.475, 0, B, { det: 1, noao: true }); b.cbox(0.018, 0.1, 0.018, 0.055, 0.44, 0.02, B, { rz: -0.9, noao: true }); b.cbox(0.018, 0.09, 0.018, -0.05, 0.38, 0.02, B, { rz: 0.25, noao: true }); b.cbox(0.07, 0.05, 0.012, 0.1, 0.48, 0.02, B, NO);
};
MODELS.infantil = (b) => { // parque infantil 3 × 3
  b.plate(1.44, 1.44, HIERBA, { y: 0.01, n: 4, jit: 0.05 }); b.plate(1.1, 1.1, 0xE2C489, { y: 0.02, n: 4, jit: 0.04 });
  // columpios
  for (const x of [-0.42, 0.04]) for (const s of [-1, 1]) b.cbox(0.02, 0.4, 0.02, x, 0.2, -0.34 + s * 0.08, 0xC8402E, { rx: -s * 0.35, noao: true }); b.cbox(0.5, 0.02, 0.02, -0.19, 0.38, -0.34, 0xC8402E, NO); for (const x of [-0.3, -0.08]) { for (const s of [-1, 1]) b.cbox(0.004, 0.26, 0.004, x + s * 0.03, 0.25, -0.34, PAL.forja, NO); b.box(0.08, 0.012, 0.04, x, 0.11, -0.34, 0x2F6FA8, NO); }
  // tobogán
  b.box(0.16, 0.02, 0.16, 0.36, 0.28, -0.1, 0xE0B03C, NO); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.018, 0.28, 0.018, 0.36 + sx * 0.07, 0, -0.1 + sz * 0.07, 0x2F6FA8, NO); b.cbox(0.13, 0.014, 0.42, 0.36, 0.16, 0.16, 0xC8402E, { rx: 0.62, noao: true }); b.cone(0.15, 0.12, 4, 0.36, 0.42, -0.1, 0x2F7D4E, { ry: PI / 4, noao: true }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.012, 0.13, 0.012, 0.36 + sx * 0.07, 0.3, -0.1 + sz * 0.07, 0x2F6FA8, NO);
  // balancín y arenero
  b.cbox(0.44, 0.016, 0.05, -0.3, 0.09, 0.12, 0x2F7D4E, { rz: 0.2, noao: true }); b.cone(0.04, 0.09, 4, -0.3, 0, 0.12, 0xE0B03C, NO); b.cyl(0.17, 0.17, 0.04, 8, 0.08, 0.02, 0.38, PAL.madera2, NO); b.cyl(0.15, 0.15, 0.005, 8, 0.08, 0.06, 0.38, 0xEBD9A8, NO);
  person(b, 0.12, 0.36, 0xC8402E, 1); person(b, -0.5, 0.18, 0x2F6FA8, 2); person(b, -0.2, -0.2, 0xE0B03C); b.bench(-0.5, 0.62, PI); b.bench(0.45, 0.62, PI); oak(b, -0.58, -0.55, 0.8); fence(b, 0, 0, 1.4, 1.4, 0xE0B03C, 0.1, 0.1, [0]);
};
MODELS.parque = (b) => { // 4 × 4, con estanque y paseos
  b.plate(1.96, 1.96, 0x94AC62, { y: 0.01, n: 6, jit: 0.05 }); b.box(0.24, 0.012, 1.94, 0, 0.006, 0, PAL.albero2, NO); b.box(1.94, 0.012, 0.24, 0, 0.006, 0, PAL.albero2, NO);
  b.cyl(0.46, 0.47, 0.014, 12, 0, 0.008, 0, PAL.albero2, NO); b.cyl(0.33, 0.34, 0.05, 12, 0, 0.01, 0, PAL.piedra); b.cyl(0.29, 0.29, 0.005, 12, 0, 0.06, 0, PAL.agua, NO); b.cyl(0.03, 0.045, 0.16, 8, 0, 0.05, 0, PAL.piedra); b.cyl(0.08, 0.03, 0.03, 8, 0, 0.2, 0, PAL.piedra, NO); b.prop('water', 0, 0.07, 0, { r: 0.26 }); for (const [x, z] of [[0.17, 0.1], [-0.15, 0.12]]) { b.ico(0.024, x, 0.075, z, PAL.blanco, { sz: 1.4, noao: true }); b.ico(0.012, x, 0.1, z + 0.02, PAL.blanco, NO); }
  oak(b, -0.65, -0.65, 1.6); oak(b, 0.68, 0.62, 1.45); orange(b, 0.62, -0.42, 1.2); orange(b, 0.4, -0.72, 1.2); orange(b, -0.42, 0.72, 1.2); cypress(b, -0.8, 0.36, 1.2); cypress(b, -0.8, 0.62, 1.3); cypress(b, -0.62, 0.84, 1.1); cypress(b, 0.84, -0.72, 1.2);
  for (const [x, z, w, d] of [[0.3, 0.34, 0.2, 0.2], [-0.3, -0.34, 0.2, 0.2]]) { b.box(w, 0.05, d, x, 0, z, PAL.cal, NO); b.box(w - 0.03, 0.03, d - 0.03, x, 0.05, z, PAL.hoja, NO); for (let i = 0; i < 9; i++) b.ico(0.02, x - 0.06 + (i % 3) * 0.06, 0.09, z - 0.06 + Math.floor(i / 3) * 0.06, [PAL.geranio, PAL.rosa, PAL.blanco][i % 3], { noao: true, keep: i % 4 === 0 }); }
  for (const [x, z, r] of [[0.18, 0.62, PI / 2], [-0.18, -0.62, -PI / 2], [0.62, 0.18, 0], [-0.62, -0.18, PI]]) b.bench(x, z, r); for (const [x, z] of [[0.18, 0.88], [-0.18, -0.88], [0.88, 0.18], [-0.88, -0.18]]) b.lamp(x, z, 0.34);
};

export { sides, row, awning, sign, table, person, clock, shop, flag }; // para js/pueblo-modelos3.js y las tandas siguientes
