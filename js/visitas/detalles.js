// La última mano a los edificios que se visitan: lo pequeño que hace que un sitio parezca vivido. Lo llama js/visitas/montaje.js en dos momentos:
// detalla(k), con la ficha recién puesta, y remata(k), cuando ya se sabe dónde está cada mueble y se puede buscar un trozo de pared libre.
import { mat, madera, M } from '../casa-taller.js';
import { pega } from './obra.js';
import { ORO } from './cosas.js';
import './cosas5.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, NOGAL = madera(0x6B4228, 0.5), VISILLO = mat(0xF7F3EA, 'tela', 0.95), MES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

// ---------------- Cortinas ----------------
// c: color · visillo: solo la tela blanca, a media ventana · cual(h, s): qué ventanas
function cortinas(k, { c = 0x8A2A30, visillo = 0, cual = () => true } = {}) {
  for (const [h, w, e, s] of k.ventanas) {
    if (!cual(h, s) || e.Q.length > 6) continue; const an = e.u1 - e.u0, V = e.Q.map((q) => q[1]), y0 = Math.min(...V), y1 = Math.max(...V), cu = (e.u0 + e.u1) / 2; if (an < 0.4) continue; const en = (u, d) => [w.a[0] + w.d[0] * u + w.n[0] * d, w.a[1] + w.d[1] * u + w.n[1] * d], g = Math.atan2(w.n[0], w.n[1]), y = s.y;
    if (visillo) { const [x, z] = en(cu, -0.05), H = (y1 - y0) * 0.52; pega(k.te, M.laton, w, e.u0, e.u1, y0 + H, y0 + H + 0.012, -0.07, -0.058); k.pon('pliegues', x, z, g, { w: an, h: H, m: VISILLO, y: y0 - y, libre: 1 }); continue; }
    const b = 0.16 + an * 0.13, top = y1 + 0.2, bajo = Math.max(y + 0.04, y0 - 0.25); pega(k.te, NOGAL, w, e.u0 - b - 0.1, e.u1 + b + 0.1, top, top + 0.035, 0.05, 0.085); for (const q of [-1, 1]) { const [x, z] = en(q < 0 ? e.u0 - b * 0.35 : e.u1 + b * 0.35, 0.075); k.pon('pliegues', x, z, g, { w: b * 1.3, h: top - bajo, c, y: bajo - y, libre: 1 }); const [X, Z] = en(q < 0 ? e.u0 - b - 0.12 : e.u1 + b + 0.12, 0.068); k.te.esf(NOGAL, 0.035, X, top + 0.018, Z, { seg: 8, n: 5 }); }
  }
}
// El interruptor, junto a la puerta
function interruptor(k) { const h = k.puertas[0]; if (!h || !h.w0 || !h.e) return; const w = h.w0, y = k.base; for (const u of [h.e.u1 + 0.3, h.e.u0 - 0.3]) if (u > 0.1 && u < w.l - 0.1) { pega(k.te, mat(0xF4F1E8, 'liso', 0.4), w, u - 0.042, u + 0.042, y + 1.12, y + 1.204, 0, 0.012); pega(k.te, mat(0xE2DED2, 'liso', 0.4), w, u - 0.02, u + 0.02, y + 1.14, y + 1.184, 0.012, 0.019); return; } }

// ---------------- Lo de cada sitio ----------------
const altarMayor = (k, x, z, { d = 2, h = 1.5 } = {}) => { for (const s of [-1, 1]) k.pon('cirial', x + s * d, z, 0, { h }); };
const SITIO = {
  iglesia(k) {
    const P = k.sala('nave').P, x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0])), cx = (x0 + x1) / 2;
    altarMayor(k, cx, -8.35, { d: 1.62 }); k.pon('santisimo', cx - 1.75, -8.7, 0, { y: 5.9, h: 2.5, libre: 1 }); for (const s of [-1, 1]) { k.pon('bancal_flores', cx + s * 0.95, -7.95, 0, { n: 1, r: 0.24, libre: 1 }); k.pon('pendon', s < 0 ? x0 + 0.2 : x1 - 0.2, -1.5, s < 0 ? IZQ : DER, { y: 4.3, c: s < 0 ? 0x54161F : 0x24406B, w: 0.8, h: 1.35, libre: 1 }); }
    k.lam('santo', 1.25, 1.75, x1 - 0.02, 3.6, 1.75 + 1.2, DER, { k: 2 }, { marco: ORO, g: 0.09, det: 1.6 }); k.lam('papel', 0.4, 0.62, x1 - 0.02, 2.1, -4.85, DER, { txt: ['CANTOS', '12', '47', '103'], tinta: 0x3A2A20, filo: 0x7A4A2B }, { marco: NOGAL, det: 1.8 });
  },
  bar(k) {
    k.pon('tragaperras', 3.6, -0.32, DER, { s: 0.86 }); k.pon('paraguero', -1.55, 1.28, 0.4, {}); k.pon('periodico', -0.1, -2.5, 0.3, { y: 1.07, libre: 1 }); k.pon('vasos', -0.4, -3.68, 0, { y: 0.91, n: 5, libre: 1 }); k.pon('pila_platos', 0.62, -3.66, 0, { y: 0.91, libre: 1 }); k.pon('pila_platos', 0.88, -3.66, 0, { y: 0.91, n: 4, libre: 1 }); k.pon('tapa_mesa', 1.05, -2.42, 1.9, { y: 1.07, libre: 1 }); k.pon('tapa_mesa', 2.05, -2.3, 2.7, { y: 1.07, libre: 1 });
    k.pon('caja_botellas', -3.32, -3.72, 0, {}); k.pon('caja_botellas', -3.3, -3.72, 0.1, { y: 0.24, c: 0x5A2E1C, libre: 1 }); k.pon('bufanda', -3.61, -1.45, IZQ, { y: 2.55, libre: 1 }); k.pon('bufanda', -3.6, -1.45, IZQ, { y: 2.34, c: 0x2E5FA8, libre: 1 }); k.pon('ristra', 3.2, -3.4, 0, { y: 1.8, libre: 1 });
  },
  tienda(k) {
    k.pon('gato', 1.72, -2.36, -0.3, { y: 0.915, cojin: 0x7A2F3E, libre: 1 }); k.pon('bacalao', 3.25, -1.35, DER, { y: 2.98, n: 3, libre: 1 }); k.te.box(M.forja, 0.02, 0.02, 0.85, 3.25, k.base + 2.97, -1.35, { b: 0 }); k.pon('latas', -0.75, 1.15, 0, {}); k.pon('quesos', 2.62, -2.36, 0, { y: 1.235, libre: 1 }); k.pon('huevos', 3.2, -2.32, 0, { y: 1.235, libre: 1 }); k.pon('rollo_papel', -1.72, -2.42, 0, { y: 0.915, s: 0.75, libre: 1 }); k.pon('botijo', -3.3, -0.15, 0.6, {}); k.pon('escobas', -3.42, 1.25, IZQ, {}); k.pon('caja_botellas', 0.95, -3.55, 0, { libre: 1 });
  },
  abastos(k) {
    k.pon('carro_compra', 1.32, 0.02, -0.4, {}); k.pon('carro_compra', -5.2, -2.45, 1.3, { c: 0x2F5E46, c2: 0xC9B27A }); for (const s of [-1, 1]) k.pon('cajas_vacias', s * 3.45, -6.3, 0.1 * s, { n: s < 0 ? 4 : 3 }); k.pon('gato', -3.5, -0.9, 0.8, { c: 0xD9A066, c2: 0xB06F38 }); k.pon('escobas', 3.72, 2.95, DER, {}); k.pon('cesta', 0.35, -0.42, 0.5, { asa: 1, libre: 1 });
    // el precio de cada cosa, clavado en su caja
    const E = ['1,20', '1,80', '0,90', '1,50', '1,10', '1,60', '2,00', '0,95']; for (const [z, g, S] of [[-1.12, 0, 1], [-2.45, PI, -1]]) E.forEach((p, i) => { const j = i > 3 ? 1 : 0, x = S * (-1.4 + 0.7 * ((i % 4) + 0.5)); k.lam('papel', 0.17, 0.11, x + S * 0.12, j ? 0.98 : 1.2, z + S * (j ? 0.36 : -0.1), g, { txt: E[(i * 3 + (g ? 1 : 0)) % 8], tinta: 0xB3262E }, { marco: 0, det: 2.4 }); });
  },
  // De las otras iglesias, lo que ninguna deja de tener
  ermita(k) { altarMayor(k, 0, -4.35, { d: 1.15, h: 1.2 }); k.pon('santisimo', -1.35, -3.7, 0, { y: 5.0, h: 2.3, libre: 1 }); },
};

// ---------------- Buscar pared ----------------
// Un trozo de pared libre, de an × al y con el centro a la altura y, en la sala que se diga (o en cualquiera). Lo más centrado que se pueda en el hueco más ancho
function libre(k, { an, al, y, sala = null, hasta = 0 }) {
  let mejor = null, mv = 0; for (const s of k.salas) {
    if ((sala && s.id !== sala) || y + al / 2 > s.h - 0.15) continue; for (const w of k.W.get(s.id)) {
      if (w.l < an + 0.4) continue; const T = [[-9, 0.12], [w.l - 0.12, w.l + 9]], pon = (u0, u1) => T.push([u0 - 0.07, u1 + 0.07]), en = (x, z) => [(x - w.a[0]) * w.d[0] + (z - w.a[1]) * w.d[1], (x - w.a[0]) * w.n[0] + (z - w.a[1]) * w.n[1]];
      for (const h of k.H.huecos) { if (Math.abs(h.n[0] * w.n[0] + h.n[1] * w.n[1]) < 0.9) continue; const [u, d] = en(h.o[0], h.o[2]); if (Math.abs(d) < 2 && h.o[1] - h.h / 2 < s.y + y + al / 2 + 0.15) pon(u - h.w / 2 - 0.2, u + h.w / 2 + 0.2); }
      for (const p of k.pasos) if (p.a === s.id || p.b === s.id) { const [u, d] = en(p.x, p.z); if (Math.abs(d) < 1.2 && Math.abs(p.n[0] * w.n[0] + p.n[1] * w.n[1]) > 0.9) pon(u - p.ancho / 2 - 0.12, u + p.ancho / 2 + 0.12); }
      for (const l of k.laminas) { const [u, d] = en(l.x, l.z); if (Math.abs(d) < 0.6 && Math.abs(l.y - s.y - y) < (l.h + al) / 2 + 0.08) pon(u - l.w / 2 - 0.04, u + l.w / 2 + 0.04); }
      for (const c of k.cosas) { let u0 = 1e9, u1 = -1e9, d0 = 1e9; for (const p of c.P) { const [u, d] = en(p[0], p[1]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); d0 = Math.min(d0, d); } if (d0 < (hasta || 0.5) && (hasta || c.alto === undefined || c.alto > y - al / 2 - 0.05)) pon(u0, u1); }
      T.sort((a, b) => a[0] - b[0]); let f = T[0][1]; for (const [a, b] of T) { if (a - f >= an && a - f > mv) { mv = a - f; const u = (f + a) / 2; mejor = { x: w.a[0] + w.d[0] * u + w.n[0] * 0.005, z: w.a[1] + w.d[1] * u + w.n[1] * 0.005, giro: Math.atan2(w.n[0], w.n[1]), ancho: a - f }; } f = Math.max(f, b); }
    }
  }
  return mejor;
}
const almanaque = (k, a = {}) => { const q = libre(k, { an: 0.42, al: 0.56, y: 1.62, ...a }); if (!q) return; const d = new Date(); k.lam('papel', 0.34, 0.5, q.x, 1.62, q.z, q.giro, { txt: [MES[d.getMonth()], String(d.getDate()), String(d.getFullYear())], tinta: 0x9A2B2E, filo: 0xC9B27A }, { marco: 0, det: 2 }); };
const cuadros = (k, n, a = {}, w = 0.62, h = 0.46) => { for (let i = 0; i < n; i++) { const q = libre(k, { an: w + 0.2, al: h + 0.1, y: 1.8, ...a }); if (!q) return; k.lam('lienzo', w, h, q.x, a.y || 1.8, q.z, q.giro, { k: i + (a.k || 0) }, { marco: i % 2 ? ORO : NOGAL, det: 1.4 }); } };
const arrima = (k, que, an, a = {}, p = {}) => { const q = libre(k, { an, al: 1.7, y: 0.9, hasta: 0.75, ...p }); if (q) k.pon(que, q.x + Math.sin(q.giro) * (p.d || 0), q.z + Math.cos(q.giro) * (p.d || 0), q.giro, a); };
const perchas = (k, a = {}, p = {}) => { const n = a.n || 4, q = libre(k, { an: n * 0.24 + 0.1, al: 1.0, y: 1.3, ...p }); if (q) k.pon('perchas', q.x, q.z, q.giro, { ...a, libre: 1 }); };

const REMATE = {
  bar: (k) => almanaque(k), tienda: (k) => almanaque(k),
  farmacia: (k) => { almanaque(k); }, correos: (k) => { almanaque(k); arrima(k, 'paraguero', 0.4, {}, { d: 0.18 }); }, peluqueria: (k) => { perchas(k, { n: 3, k: 1 }); almanaque(k); }, ropa: (k) => cuadros(k, 1), ferreteria: (k) => almanaque(k), libreria: (k) => { arrima(k, 'paraguero', 0.4, {}, { d: 0.18 }); almanaque(k); }, churreria: (k) => almanaque(k), horno: (k) => almanaque(k), caja: (k) => { almanaque(k); arrima(k, 'paraguero', 0.4, {}, { d: 0.18 }); },
  ayuntamiento: (k) => { almanaque(k, { sala: 'alcaldia' }); cuadros(k, 2, { sala: 'plenos', k: 1 }, 0.9, 0.66); cuadros(k, 1, { sala: 'zaguan', k: 2 }, 0.9, 0.66); perchas(k, { n: 3 }, { sala: 'alcaldia' }); }, colegio: (k) => perchas(k, { n: 5, k: 1 }, { sala: 'hall' }), escuela: (k) => { perchas(k, { n: 4 }); almanaque(k); }, salud: (k) => almanaque(k, { sala: 'espera' }), biblioteca: (k) => { arrima(k, 'paraguero', 0.4, {}, { d: 0.18 }); perchas(k, { n: 3 }); }, estacion: (k) => { almanaque(k, { sala: 'cantina' }); cuadros(k, 1, { sala: 'vestibulo' }, 0.8, 0.6); },
  cuartel: (k) => { almanaque(k, { sala: 'cuerpo' }); perchas(k, { n: 3 }, { sala: 'despacho' }); }, residencia: (k) => { cuadros(k, 2, { sala: 'salon' }); cuadros(k, 1, { sala: 'comedor', k: 2 }, 0.8, 0.6); almanaque(k, { sala: 'comedor' }); }, bomberos: (k) => almanaque(k), gasolinera: (k) => almanaque(k), restaurante: (k) => { cuadros(k, 2, {}, 0.8, 0.58); arrima(k, 'paraguero', 0.4, {}, { d: 0.18 }); perchas(k, { n: 3 }); }, hotel: (k) => { cuadros(k, 1, { sala: 'recepcion' }, 0.8, 0.6); cuadros(k, 2, { sala: 'salon', k: 1 }, 0.8, 0.6); cuadros(k, 1, { sala: 'cuarto', k: 3 }); arrima(k, 'paraguero', 0.4, {}, { d: 0.18, sala: 'recepcion' }); },
  hermandad: (k) => almanaque(k), almazara: (k) => almanaque(k), bodega: (k) => { cuadros(k, 1); almanaque(k); arrima(k, 'caja_botellas', 0.6, {}, { d: 0.22 }); }, super: (k) => arrima(k, 'cajas_vacias', 0.7, { n: 4 }, { d: 0.25 }), mercado: (k) => { almanaque(k); arrima(k, 'cajas_vacias', 0.7, { n: 3 }, { d: 0.25 }); },
};
const TELAS = { pianobar: { c: 0x7A2330, cual: (h) => h.n[1] > 0.5 && h.o[1] < 2.6 }, casino: { c: 0x6E1F28, cual: (h) => h.o[1] < 4 }, residencia: { c: 0xB98A4A }, hotel: { c: 0x7A2F3E }, restaurante: { c: 0x8A3A30 }, ayuntamiento: { c: 0x7B2430, cual: (h, s) => s.id !== 'zaguan' } };

export function detalla(k) { const id = k.o.b; interruptor(k); if (TELAS[id]) cortinas(k, TELAS[id]); if (SITIO[id]) SITIO[id](k); }
export function remata(k) { const f = REMATE[k.o.b]; if (f) f(k); }
