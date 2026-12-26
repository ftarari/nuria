// Lo que se cuelga en los balcones. En Semana Santa, colgaduras de damasco con su fleco y palmas atadas a la baranda; en la feria,
// mantones bordados y tiras de farolillos; en la coronación, paños azules y blancos con la M de María.
// Como la Navidad (js/pueblo-navidad.js), son piezas que se añaden al modelo de cada edificio.
import { PAL, orange } from './pueblo-modelos.js';
const NO = { noao: true }, ORO = 0xC99A3A, TELAS = [0x7E1626, 0x7E1626, 0x8E2430, 0x4B2573, 0x1F5A3A], PALMA = [0xE2D088, 0xCDB765];
const suerte = (b, s) => { const e = b.m.elements, k = Math.sin((e[12] + s) * 127.1 + e[13] * 311.7 + e[14] * 74.7) * 43758.5453; return k - Math.floor(k); }; // siempre la misma en el mismo sitio, sin gastar el azar del modelo

export const SEMANA = {
  id: 'semana',
  // Con el origen en el centro del balcón, mirando a +Z. w: ancho
  balcon(b, w) {
    const s = suerte(b, 9); if (s > 0.86) return; const palma = s > 0.42 && s < 0.7, a = Math.min(w * 0.82, 0.3), y1 = 0.128, y0 = -0.045, z = b.lite ? 0.092 : 0.095, c = TELAS[Math.floor(suerte(b, 3) * TELAS.length)];
    const q = (x0, x1, a0, a1, col, d) => b.quad([x0, a0, d], [x1, a0, d], [x1, a1, d], [x0, a1, d], col, [0, a0, -1], NO);
    if (!palma || b.lite) q(-a / 2, a / 2, y0, y1, c, z); if (b.lite) return;
    if (!palma) { // el fleco, los galones y un paño más claro en medio
      q(-a / 2, a / 2, y0 - 0.01, y0 + 0.004, ORO, z + 0.001); q(-a / 2, a / 2, y1 - 0.014, y1 - 0.007, ORO, z + 0.001); for (const k of [-1, 1]) q(k * (a / 2 - 0.013) - 0.003, k * (a / 2 - 0.013) + 0.003, y0 + 0.004, y1 - 0.014, ORO, z + 0.001);
      const x = 0, y = (y0 + y1) / 2 - 0.002, r = 0.03; b.quad([x, y - r * 1.2, z + 0.002], [x + r, y, z + 0.002], [x, y + r * 1.2, z + 0.002], [x - r, y, z + 0.002], ORO, [0, y, -1], NO); b.quad([x, y - r * 0.8, z + 0.003], [x + r * 0.66, y, z + 0.003], [x, y + r * 0.8, z + 0.003], [x - r * 0.66, y, z + 0.003], c, [0, y, -1], NO); return;
    }
    // Una palma larga, tumbada en la baranda, con su lazo
    const l = Math.min(w * 0.96, 0.42), g = suerte(b, 5) < 0.5 ? -1 : 1, N = 9; b.cyl(0.0032, 0.0045, l, 5, 0, 0.07, 0.1, PALMA[1], { ...NO, center: true, rz: g * (Math.PI / 2 - 0.24) });
    for (let i = 0; i < N; i++) { const t = i / (N - 1) - 0.42, x = -g * t * l * 0.95, y = 0.07 + t * l * 0.23; for (const k of [-1, 1]) b.cbox(0.062 * (1 - Math.max(0, t) * 0.9), 0.0055, 0.003, x - g * 0.024, y + k * 0.013 + 0.005, 0.101 + (i % 2) * 0.002, PALMA[i % 2], { ...NO, rz: -g * (0.24 + k * 0.5) }); }
    b.cbox(0.02, 0.026, 0.008, g * l * 0.3, 0.052, 0.104, 0x7E1626, NO); for (const k of [-1, 1]) b.cbox(0.009, 0.04, 0.004, g * l * 0.3 + k * 0.007, 0.024, 0.104, 0x7E1626, { ...NO, rz: k * 0.2 });
  },
};

const MANTONES = [[0xF4F0E4, 0xB3202A], [0x17161A, 0xD03A4A], [0xB3202A, 0xF4F0E4], [0xE0A92F, 0x8E1F28], [0x0D6E48, 0xF4F0E4]], PAPEL = [0xB3202A, 0xF4F0E4, 0x0D6E48, 0xE0A92F];
export const FERIA = {
  id: 'feria',
  balcon(b, w) {
    const s = suerte(b, 9); if (s > 0.9) return; const z = b.lite ? 0.092 : 0.095, [c, f] = MANTONES[Math.floor(suerte(b, 3) * MANTONES.length)], a = Math.min(w * 0.8, 0.32), q = (P, col, d) => { for (let i = 1; i < P.length - 1; i++) b.tri([...P[0], d], [...P[i], d], [...P[i + 1], d], col, [0, P[0][1], -1], NO); };
    if (s < 0.6) { // un mantón de pico, con su fleco y sus flores
      const y1 = 0.13, y0 = -0.07; q([[-a / 2, y1], [-a / 2, 0.075], [0, y0], [a / 2, 0.075], [a / 2, y1]], c, z); if (b.lite) return;
      for (const l of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 9, x = l * (a / 2) * (1 - u), y = 0.075 + (y0 - 0.075) * u; b.cbox(0.0045, 0.034, 0.002, x, y - 0.015, z + 0.001, c, NO); }
      for (const [x, y, r] of [[0, 0.045, 0.021], [-a * 0.24, 0.085, 0.014], [a * 0.24, 0.085, 0.014], [0, 0.1, 0.01], [-a * 0.1, 0.01, 0.01], [a * 0.1, 0.01, 0.01]]) { for (let i = 0; i < 4; i++) b.cbox(r * 1.1, r * 0.55, 0.002, x, y, z + 0.0015 + i * 0.0003, i % 2 ? f : 0x2F6B46, { ...NO, rz: i * 0.785 }); b.cbox(r * 0.4, r * 0.4, 0.002, x, y, z + 0.004, 0xE0A92F, NO); } return;
    }
    const n = b.lite ? 3 : 6; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = (u - 0.5) * w * 0.94, y = 0.105 - 0.05 * 4 * u * (1 - u); b.sph(0.0165, b.lite ? 5 : 8, b.lite ? 4 : 6, x, y, z + 0.018, PAPEL[(i + Math.floor(s * 40)) % 4], { ...NO, sy: 0.92 }); }
  },
};
// Y en la romería, solo los mantones en algunos balcones
export const ROMERIA = { id: 'romeria', balcon(b, w) { if (suerte(b, 9) < 0.6) FERIA.balcon(b, w); } };

// En la coronación, un paño azul o blanco en cada balcón, y la plaza despejada, que es donde se monta el altar (js/pueblo-coronacion.js)
const PANYO = [[0x2B55A0, 0xF4F0E6], [0xF4F0E6, 0x2B55A0], [0x2B55A0, 0xE6C25E]];
export const CORONACION = {
  id: 'coronacion',
  balcon(b, w) {
    const s = suerte(b, 9); if (s > 0.92) return; const [c, m] = PANYO[Math.floor(suerte(b, 3) * PANYO.length)], a = Math.min(w * 0.84, 0.32), y1 = 0.128, y0 = -0.05, z = b.lite ? 0.092 : 0.095, q = (x0, x1, a0, a1, col, d) => b.quad([x0, a0, d], [x1, a0, d], [x1, a1, d], [x0, a1, d], col, [0, a0, -1], NO);
    q(-a / 2, a / 2, y0, y1, c, z); if (b.lite) return; q(-a / 2, a / 2, y0 - 0.011, y0 + 0.004, ORO, z + 0.001); q(-a / 2, a / 2, y1 - 0.012, y1 - 0.007, ORO, z + 0.001); for (const k of [-1, 1]) q(k * a * 0.43 - a * 0.045, k * a * 0.43 + a * 0.045, y0 + 0.004, y1 - 0.012, m, z + 0.0008); // las franjas de los lados
    const y = 0.032, o = m === 0xE6C25E || c === 0xF4F0E6 ? (c === 0xF4F0E6 ? 0x2B55A0 : ORO) : 0xE6C25E; for (const [x, rz, l] of [[-0.021, 0, 0.044], [0.021, 0, 0.044], [-0.0105, 0.44, 0.048], [0.0105, -0.44, 0.048]]) b.cbox(0.006, l, 0.002, x, y, z + 0.002, o, { ...NO, rz }); // la M
    b.cbox(0.036, 0.005, 0.002, 0, y + 0.034, z + 0.002, ORO, NO); for (let k = -2; k <= 2; k++) b.cbox(0.0035, 0.014 - Math.abs(k) * 0.002, 0.002, k * 0.008, y + 0.043, z + 0.002, ORO, { ...NO, rz: -k * 0.12 }); // y su corona
  },
  plaza(b) {
    b.plate(1, 1, PAL.piedra, { y: 0.02, n: 8, jit: 0.04, col2: 0xC9B893 }); b.box(0.96, 0.006, 0.96, 0, 0.02, 0, 0xC7B48D, NO); b.plate(0.86, 0.86, 0xD9CBAA, { y: 0.03, n: 6, jit: 0.04 });
    for (const x of [-0.43, 0.43]) for (const k of [-0.43, 0.43]) { b.box(0.09, 0.012, 0.09, x, 0.03, k, PAL.huerta, NO); b.push(x, 0.03, k); orange(b, 0, 0, 0.72); b.pop(); } for (const [x, k] of [[0, 0.455], [0, -0.455], [0.455, 0], [-0.455, 0]]) { b.push(0, 0.03, 0); b.lamp(x, k, 0.32); b.pop(); }
  },
};
