// Los cantantes de carne y hueso del teatro: cómo va vestido cada uno (los mismos que en figuras.js) y cómo se mueve mientras canta.
import { OFICIOS } from '../visitas/gente.js';

const B = 0xF6F2E8, N = 0x1C1A1E, ORO = 0xD9AE57, H = 1, F = 0, zap = ['zapato', 0x1C1816], moc = (c = 0x1C1816) => ['mocasin', c], R = (o) => ({ edad: 1, peso: 0, ...o });
const T = {
  chulapo: [H, [['remetida', B], ['chaleco', 0x3A3A42, 0x2A2A30], ['traje_pant', 0x5E5E68, 0x3E3E46, 'lana'], ['gorra', 0x7E828C, 0x55585F, 'lana'], ['bufanda', B, B], zap], R({ pelo: ['corto', 'negro'], barba: 0.15 })],
  chulapo2: [H, [['remetida', B], ['chaleco', 0x5A5048, 0x3A342C], ['traje_pant', 0x4A3A30, 0x6B5A4A, 'milrayas'], ['gorra', 0x5A5048, 0x3A342C, 'lana'], zap], R({ pelo: ['raya', 'castano'], edad: 1.4, barba: 0.5 })],
  chulapa: [F, [['blusa_f', 0xC23A4A, B, 'lunares'], ['falda_larga', 0xC23A4A, B, 'lunares'], ['manton', 0xF4E6C6, 0xC8402F, 'flores'], ['panuelo', B, B], ['aros', ORO], moc()], R({ pelo: ['mono', 'negro'], labios: 0.7 })],
  chulapa2: [F, [['blusa_f', 0x2F6A6A, B, 'lunares'], ['falda_larga', 0x2F6A6A, B, 'lunares'], ['manton', 0xE8B24E, 0x8E2F3B, 'flores'], ['panuelo', B, B], moc()], R({ pelo: ['mono', 'castano'], labios: 0.5, edad: 1.3 })],
  dama: [F, [['blusa_corta', 0xF7F0E4], ['falda_larga', 0xF7F0E4, 0xEADBC4, 'flores'], ['flor', 0xC84A5E], ['collar', 0xF3EEE2], ['perlas', 0xF3EEE2], moc(0xEDE4D2)], R({ pelo: ['mono', 'castano'], labios: 0.7, tono: 'clara' })],
  dama2: [F, [['blusa_corta', 0x5A7FA8], ['falda_larga', 0x5A7FA8, 0xC9D6E2, 'flores'], ['collar', 0xF3EEE2], moc()], R({ pelo: ['mono', 'claro'], labios: 0.5 })],
  dama3: [F, [['blusa_corta', 0xD9A03E], ['falda_larga', 0xD9A03E, 0xF3EBD2, 'flores'], ['collar', 0xF3EEE2], moc()], R({ pelo: ['mono', 'negro'], labios: 0.5, edad: 1.4 })],
  frac: [H, [['traje_chaq', 0x17181C, 0xF7F3EA], ['traje_pant', 0x17181C], zap], R({ pelo: ['raya', 'negro'] })], frac2: [H, [['traje_chaq', 0x26282E, 0xF7F3EA], ['traje_pant', 0x26282E], zap], R({ pelo: ['raya', 'castano'], barba: 0.6, edad: 1.4 })],
  soldado: [H, [['camisa_m', 0x8FA6BE, 0xE4E8EC, 'milrayas'], ['traje_pant', 0x8FA6BE, 0xE4E8EC, 'milrayas'], ['fedora', 0xE9DFC4, 0x2E3A4A], ['mocasin', 0x4A3022]], R({ pelo: ['corto', 'negro'], barba: 0.5 })],
  soldado2: [H, [['chaquetilla', 0x2E4A7A, 0xF2C14E], ['remetida', B], ['traje_pant', 0xB23A34], ['gorra', 0x2E4A7A, 0xB23A34], zap], R({ pelo: ['corto', 'negro'], barba: 0.4 })],
  carmen: [F, [['blusa_corta', B], ['falda_larga', 0xC22A2E, 0x1C1A1E, 'lunares'], ['manton', 0x1C1A1E, 0xC8402F, 'flores'], ['flor', 0xD02A30], ['aros', ORO], moc(0xB3202A)], R({ pelo: ['mono', 'negro'], labios: 0.9, tono: 'morena' })],
  cigarrera: [F, [['blusa_corta', B], ['falda_larga', 0xE0B24A, 0x7A5A1E, 'flores'], ['delantal', 0x3F7A45], ['flor', 0xF2C14E], moc()], R({ pelo: ['trenza', 'negro'], labios: 0.4 })], cigarrera2: [F, [['blusa_corta', B], ['falda_larga', 0x3F7A6A, B, 'lunares'], ['flor', 0xD02A30], ['panuelo', 0xC84A5E, B, 'lunares'], moc()], R({ pelo: ['mono', 'castano'], edad: 1.3 })],
  hebreo: [H, [['tunica', 0xC9B08A], ['capa', 0x8A6A4A], moc(0x4A3022)], R({ pelo: ['larga', 'castano'], barba: 1, edad: 1.5, tono: 'morena' })], hebreo2: [H, [['tunica', 0x9AA6A8], ['capa', 0x5E6E7A], moc(0x4A3022)], R({ pelo: ['corto', 'gris'], barba: 1, edad: 1.8, tono: 'trigo' })],
  hebrea: [F, [['tunica', 0xC98A6A], ['panuelo', 0x7A4A5E, 0x7A4A5E], moc(0x4A3022)], R({ pelo: ['larga', 'negro'], tono: 'morena' })], hebrea2: [F, [['tunica', 0x7AA0A6], ['panuelo', 0xE9DFC4, 0xE9DFC4], moc(0x4A3022)], R({ pelo: ['larga', 'castano'], edad: 1.5 })],
  marinero: [H, [['remetida', B, 0x2E5A7A, 'marinera'], ['traje_pant', 0x24384E], ['chaquetilla', 0x24384E, 0x2E5A7A], ['gorra', 0x24384E, 0xC9A24A], zap], R({ pelo: ['corto', 'castano'], barba: 0.7 })],
  pescadora: [F, [['blusa_f', B], ['falda_midi', 0x2E6A8A, B, 'rayas'], ['delantal', 0xE0B24A], ['panuelo', 0xE0B24A, B, 'lunares'], moc()], R({ pelo: ['trenza', 'claro'] })],
  reina: [F, [['traje_flamenca', 0x1F2A62, 0xF2E3A0, 'lunares'], ['capa', 0x0E1538], ['collar', 0xE8ECF6], moc(0x0E1538)], R({ pelo: ['larga', 'negro'], labios: 0.8, tono: 'clara', edad: 1.25 })],
  egipcia: [F, [['tirantes', 0xF7F0DC], ['falda_larga', 0xF7F0DC, 0x2E8AA0, 'bastones'], ['collar', ORO], ['aros', ORO], moc(ORO)], R({ pelo: ['recta', 'negro'], labios: 0.8, tono: 'morena' })], egipcia2: [F, [['tirantes', 0xF2D9A0], ['falda_larga', 0xF2D9A0, 0xD8493A, 'bastones'], ['collar', ORO], moc(ORO)], R({ pelo: ['recta', 'negro'], labios: 0.6, tono: 'morena' })],
  egipcio: [H, [['tunica', 0xF7F0DC], ['collar', ORO], moc(0x8A5A2E)], R({ pelo: ['rapado', 'negro'], tono: 'morena', barba: 0 })],
  bohemio: [H, [['camisa_m', B], ['chaleco', 0x6A4A3A, 0x4A3A34], ['traje_pant', 0x4A3A34, 0x2E2622, 'lana'], ['bufanda', 0xC23A34, 0x8E2420, 'rayas'], zap], R({ pelo: ['larga', 'castano'], barba: 0.5 })],
  mimi: [F, [['blusa_f', 0x6E7FA0], ['falda_larga', 0x6E7FA0, 0xC9D6E2, 'milrayas'], ['manton', 0xD9CDB6, 0x9C8A6A, 'lana'], moc()], R({ pelo: ['mono', 'claro'], tono: 'clara' })],
  doncella: [F, [['blusa_f', 0xF3EBD2], ['falda_larga', 0x3F6A5A, ORO, 'bastones'], ['rebeca', 0x3F6A5A], ['flor', 0xF3EBD2], moc()], R({ pelo: ['trenza', 'rubio'], tono: 'clara' })],
  figaro: [H, [['remetida', B], ['chaquetilla', 0x2F6A4E, 0xF2C14E], ['traje_pant', 0x2F6A4E, 0xF2C14E, 'banda'], ['faja', 0xC23A34], ['bufanda', 0xC23A34, 0xF2C14E, 'rayas'], zap], R({ pelo: ['coleta', 'negro'] })],
  india: [F, [['blusa_corta', 0xC84A6E], ['falda_larga', 0xE08A2E, 0xF2D27A, 'bastones'], ['manton', 0xC84A6E, 0xF2D27A, 'flores'], ['flor', 0xF6F2E8], ['collar', ORO], ['aros', ORO], moc(ORO)], R({ pelo: ['trenza', 'negro'], tono: 'morena', labios: 0.6 })], india2: [F, [['blusa_corta', 0xE0B24A], ['falda_larga', 0x3F9A8A, 0xF2D27A, 'bastones'], ['manton', 0x3F9A8A, 0xF2D27A, 'flores'], ['flor', 0xD02A30], ['collar', ORO], moc(ORO)], R({ pelo: ['larga', 'negro'], tono: 'morena' })],
  director: [H, [['traje_chaq', 0x141418, 0xF7F3EA], ['traje_pant', 0x141418], zap], R({ pelo: ['melena', 'blanco'], edad: 1.7 })], musico: [H, [['traje_chaq', 0x1E1E24, N], ['traje_pant', 0x1E1E24], zap], R({})], musica: [F, [['blusa_f', N], ['falda_midi', N], moc()], R({})],
  gala: [H, [['traje_chaq', 0x22242C, 0x7A2430], ['traje_pant', 0x22242C], zap], {}], gala_f: [F, [['blusa_corta', 0x7A2430], ['falda_larga', 0x7A2430], ['collar', 0xF3EEE2], ['perlas', 0xF3EEE2], moc()], {}], gala_f2: [F, [['blusa_corta', 0x2F5E46], ['falda_larga', 0x2F5E46], ['manton', N, 0xC8402F, 'flores'], moc()], {}],
};
for (const k in T) OFICIOS[k] = { h: T[k][0], ropa: T[k][1], rasgos: T[k][2] };

// ---------- Los brazos ----------
// Cada gesto, para el brazo izquierdo: hacia dónde van el brazo, el antebrazo y la mano (el derecho, en espejo)
const G = {
  cae: [0.24, -0.96, 0.06, 0.12, -0.94, 0.3, 0.04, -0.95, 0.3], abre: [0.66, -0.62, 0.42, 0.74, 0.02, 0.66, 0.74, 0.16, 0.64], alza: [0.62, 0.02, 0.6, 0.5, 0.7, 0.5, 0.45, 0.8, 0.4], ofrece: [0.34, -0.72, 0.6, 0.26, 0.05, 0.96, 0.2, 0.16, 0.96], pecho: [0.36, -0.88, 0.3, -0.72, 0.28, 0.62, -0.86, 0.14, 0.44], jarra: [0.72, -0.68, -0.12, -0.5, -0.62, 0.42, -0.6, -0.7, 0.2],
};
const PAREJAS = [['cae', 'abre'], ['abre', 'cae'], ['abre', 'abre'], ['pecho', 'ofrece'], ['ofrece', 'pecho'], ['ofrece', 'ofrece'], ['cae', 'alza'], ['pecho', 'cae'], ['jarra', 'abre'], ['pecho', 'pecho'], ['cae', 'cae']], HUESOS = ['upperarm_', 'lowerarm_', 'hand_'];
const mezcla = (a, i, d, f) => { for (let k = 0; k < 9; k++) a[i + k] += (d[k] - a[i + k]) * f; };
// mueve: de 0 a 1 · canta: si es de los que cantan · x, z: su sitio · copa: lleva algo en la mano derecha · fn(): cómo va la función
export function guiaDe({ mueve, canta, x, z, copa, fn, n }) {
  const A = new Float32Array(18); for (let k = 0; k < 9; k++) A[k] = A[k + 9] = G.cae[k]; let de = G.cae, iz = G.cae, reloj = 0.4 + n * 0.7, anda = 3 + n * 1.3, t = n * 2; const F = HUESOS.flatMap((h, i) => [[h + 'l', 0, -1, 0], [h + 'r', 0, -1, 0]].map((q, l) => { q.i = i * 3 + (l ? 9 : 0); q.l = l; return q; }));
  return (p, dt) => {
    const f = fn(); t += dt; p.para = 50; p.atento = 0; if (p.mirada !== f.fase) { p.mirada = f.fase; reloj = 0.2 + (n % 3) * 0.3; } if ((reloj -= dt) < 0) {
      reloj = 2.2 + Math.random() * 3.2; if (f.fase === 'aplauso') { iz = G.cae; de = G.pecho; reloj = 9; } else if (f.canta && canta) { const q = PAREJAS[Math.floor(Math.random() * PAREJAS.length)]; iz = G[q[0]]; de = G[copa ? (Math.random() < 0.6 ? 'alza' : 'ofrece') : q[1]]; } else { iz = Math.random() < 0.3 ? G.jarra : G.cae; de = copa ? G.ofrece : G.cae; }
    }
    const s = 1 - Math.exp(-dt * 2.2); mezcla(A, 0, iz, s); mezcla(A, 9, de, s); const o = Math.sin(t * 1.7 + n) * 0.05 * mueve; for (const q of F) { q[1] = A[q.i] * (q.l ? -1 : 1); q[2] = A[q.i + 1] + o; q[3] = A[q.i + 2]; } p.fuerza = F;
    p.chepa += ((f.fase === 'aplauso' && f.t > 0.8 && f.t < 3.4 ? 0.85 : 0) - p.chepa) * (1 - Math.exp(-dt * 3)); p.quiere = f.canta && canta ? Math.sin(t * 0.37 + n * 2) * 0.35 * mueve : 0; p.ve = null;
    if (!p.pts && (anda -= dt) < 0) { anda = 5 + Math.random() * 6; if (mueve > 0.7 && f.canta) { p.pts = [[x + (Math.random() - 0.5) * 1.3, z + (Math.random() - 0.5) * 0.5]]; p.fin = 0; } else if (Math.hypot(p.x - x, p.z - z) > 0.4) { p.pts = [[x, z]]; p.fin = 0; } }
  };
}
// El director: marca el compás mientras suena la música
export const guiaDirector = (fn) => { let t = 0, k = 0; return (p, dt) => { const f = fn(); p.para = 50; k += ((f.canta ? 1 : 0) - k) * (1 - Math.exp(-dt * 2)); t += dt * 2 * Math.PI * 0.8; const a = Math.sin(t) * 0.42 * k, b = Math.sin(t * 2 + 0.6) * 0.32 * k, u = -0.1 + 0.45 * k; p.fuerza = [['upperarm_l', 0.5, -0.8 + u * 0.7, 0.45], ['lowerarm_l', 0.25 - a * 0.7, u + b * 0.6, 0.85], ['hand_l', 0.1 - a, u + b, 0.9], ['upperarm_r', -0.5, -0.8 + u * 0.8, 0.45], ['lowerarm_r', -0.25 + a, u + b, 0.85], ['hand_r', -0.1 + a, u + b * 1.3, 0.9]]; }; };
// Un violín: el brazo izquierdo lo sujeta y el derecho lleva el arco
export const guiaViolin = (fn, n) => { let t = n, k = 0; return (p, dt) => { const f = fn(); p.para = 50; k += ((f.canta ? 1 : 0) - k) * (1 - Math.exp(-dt * 2)); t += dt * (3.4 + (n % 2) * 0.05); const a = Math.sin(t) * 0.32 * k; p.fuerza = [['upperarm_l', 0.42, -0.62 + 0.2 * k, 0.66], ['lowerarm_l', 0.02, 0.1 + 0.42 * k, 0.8], ['hand_l', -0.25, 0.3 + 0.3 * k, 0.7], ['upperarm_r', -0.5, -0.8 + 0.3 * k, 0.4], ['lowerarm_r', 0.1 - a, -0.05 + 0.3 * k + a * 0.3, 0.86], ['hand_r', 0.3 - a * 1.2, 0.1 + 0.15 * k, 0.8]]; }; };
// El público, que aplaude al acabar
export const guiaPublico = (fn, n) => { let t = n * 1.7, k = 0; return (p, dt) => { const f = fn(), si = f.fase === 'aplauso' && f.t > 0.2 + (n % 5) * 0.12 && f.t < 6.2 - (n % 4) * 0.5; k = Math.max(0, Math.min(1, k + (si ? 3 : -3) * dt)); if (!k) { p.fuerza = null; return; } t += dt * (20 + (n % 4) * 1.5); const c = 0.36 + Math.max(0, Math.sin(t)) * 0.26; p.fuerza = [['upperarm_l', 0.32, -0.86, 0.36], ['lowerarm_l', -0.45 + c - 0.36, 0.3, 0.78], ['hand_l', -0.3, 0.6, 0.6, 1.4], ['upperarm_r', -0.32, -0.86, 0.36], ['lowerarm_r', 0.45 - c + 0.36, 0.3, 0.78], ['hand_r', 0.3, 0.6, 0.6, -1.4]]; }; };
