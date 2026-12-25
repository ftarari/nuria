// Las otras iglesias, la casa de hermandad, el convento, el molino, la bodega, la torre y el castillo por dentro. Mismas reglas que js/visitas/sitios.js.
import { mat, madera, M } from '../casa-taller.js';
import { rect, CAL, plano } from './obra.js';
import { PICO } from './huecos.js';
import { SITIOS, DAMERO, HIDRA3, LOSA, BARRO, AZUL2, farolito as farol, estanteCon as estante, paint as pintura, repite as veces } from './sitios.js';
import { COSAS, ORO, PIEDRA, cruz } from './cosas.js';
import './cosas3.js';
import './cosas4.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, OSCURA = madera(0x5A3822, 0.6), ROBLE = madera(0x6B4228, 0.5), SILLAR = mat(0xE6D6B4, 'cal', 0.9), LADRI = mat(0xFFFFFF, 'ladrillo', 0.9), LUMI = (c, g = 0.8) => mat(c, 'liso', 1, 0, g);
const cara = (o, n) => Math.floor((o.v || 0) / 1000) % n; // qué aspecto tiene de los que hay (como en pueblo-modelos.js)
const silla = (k, que, x, z, g, y = 0.46, a = {}, mas = {}) => { k.pon(que, x, z, g, a); k.asiento({ x, z, y, giro: g, ...mas }); };
const letrero = (k, txt, x, y, z, g, w = 1.3, a = {}) => k.lam('rotulo', w, 0.22, x, y, z, g, { txt, fondo: 0x7A4A2B, filo: 0xD9AE57, ...a }, { marco: 0, det: 2 });
// Dos filas de bancos con el pasillo en medio. cx: el centro; w: largo del banco
const bancos = (k, cx, z, n, cada, w, hueco = 0.72, m) => veces(n, (i) => { const Z = z + i * cada; for (const q of [-1, 1]) { const x = cx + q * (hueco + w / 2); k.pon('banco_iglesia', x, Z, ATRAS, { w, ...(m ? { m } : {}) }); const s = Math.max(2, Math.floor(w / 0.58)); veces(s, (j) => k.asiento({ x: x - w / 2 + (w * (j + 0.5)) / s, z: Z - 0.02, y: 0.465, giro: ATRAS })); } });
const gradas = (k, x, z, w, n = 2, d = 0.34) => veces(n, (i) => k.pon('peldano', x, z - i * (d - 0.02), 0, { w: w - i * 0.02, h: 0.15 * (i + 1), d, libre: 1 }));
const arana = (k, x, z, techo, h, r, f = 2.4) => { k.pon('arana_iglesia', x, z, 0, { alto: techo, h, r, libre: 1 }); k.luz(x, h + 0.2, z, f); };
// Una imagen en su peana, con velas
const imagen = (k, x, z, g, a = {}, y = 1.04) => { const f = [Math.sin(g), Math.cos(g)]; k.pon((c) => { c.box(PIEDRA, 1.1, 0.12, 0.56, 0, y - 0.12, 0.28, { b: 0.02 }); c.box(a.peana || CAL, 0.8, y - 0.12, 0.42, 0, 0, 0.22, { b: 0.01 }); for (const s of [-1, 1]) COSAS.vela(c, { x: s * 0.42, y, z: 0.42, h: 0.24 }); }, x, z, g); k.pon('virgen', x + f[0] * 0.26, z + f[1] * 0.26, g, { y, s: a.s || 1.05, libre: 1, ...a }); k.luz(x + f[0] * 0.8, y + 0.5, z + f[1] * 0.8, 0.35); };

// Vidrieras: cada ventana, partida en cristales de colores con su plomo, siguiendo su forma. cual(h): qué ventanas
const TINTAS = [0xC8402E, 0x2B62A8, 0xE0B03C, 0x2F7A56, 0x8A3A78, 0xEAD9A0, 0x3F86B8].map((c) => LUMI(c, 0.5)), PLOMO = mat(0x1D1C1E, 'liso', 0.7, 0.2);
const corta = (P, C) => { let R = P; for (let i = 0; i < C.length && R.length > 2; i++) { const a = C[i], b = C[(i + 1) % C.length], f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), S = []; for (let j = 0; j < R.length; j++) { const p = R[j], q = R[(j + 1) % R.length], u = f(p), v = f(q); if (u >= -1e-9) S.push(p); if (u * v < -1e-12) { const t = u / (u - v); S.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } R = S; } return R; };
function vidrieras(k, cual = () => true) {
  for (const [h, w, e] of k.ventanas) {
    if (!cual(h)) continue; let Q = e.Q; { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - b[0] * a[1]; } if (s < 0) Q = Q.slice().reverse(); }
    const g = Math.max(0.05, e.g - 0.15), N = [w.n[0], 0, w.n[1]], p = (q, d) => [w.a[0] + w.d[0] * q[0] - w.n[0] * d, q[1], w.a[1] + w.d[1] * q[0] - w.n[1] * d], uv = (q) => [q[0] + q[2], q[1]], U = Q.map((q) => q[0]), V = Q.map((q) => q[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), pinta = (P, m) => { const C = corta(P, Q); if (C.length > 2) plano(k.te, m, C.map((q) => p(q, g)), N, uv); };
    plano(k.te, PLOMO, Q.map((q) => p(q, g + 0.006)), N, uv);
    if (h.tipo === 'cristal' && Math.abs(u1 - u0 - v1 + v0) < 0.1 && Q.length > 12) { // rosetón
      const c = [(u0 + u1) / 2, (v0 + v1) / 2], R = (u1 - u0) / 2, en = (r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; for (const [r0, r1, n, d] of [[0.02, 0.2, 6, 0], [0.22, 0.45, 12, 2], [0.47, 0.72, 12, 4], [0.74, 0.99, 24, 1]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, m = 0.014 / Math.max(0.15, r0 * R), P = [en(r0 * R, a + m), en(r1 * R, a + m * 0.7), en(r1 * R, b - m * 0.7), en(r0 * R, b - m)]; pinta(P, TINTAS[(i * (n > 12 ? 1 : 2) + d + (i % 3)) % 7]); } continue;
    }
    const nu = Math.max(3, Math.round((u1 - u0) / 0.2)) | 1, nv = Math.round((v1 - v0) / 0.27), a = (u1 - u0) / nu, b = (v1 - v0) / nv, l = 0.009; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const m = Math.abs(i - (nu - 1) / 2), t = m < 0.5 ? (j % 4 === 2 ? 2 : j % 4 === 0 ? 0 : 1) : (Math.floor(m) + j * 3 + Math.abs(Math.round(h.o[2]))) % 7, x = u0 + a * i, y = v0 + b * j; pinta([[x + l, y + l], [x + a - l, y + l], [x + a - l, y + b - l], [x + l, y + b - l]], TINTAS[t]); }
  }
}
// Arco de ladrillo o de piedra que cruza la nave de lado a lado y sostiene el tejado a dos aguas (arco diafragma)
const puntaDe = (w, h, n = 9) => { const A = w * PICO, R = (A * A + (w * w) / 4) / w, an = Math.asin(A / R), P = []; for (let i = 0; i <= n; i++) { const a = (i / n) * an; P.push([w / 2 - R + Math.cos(a) * R, h + Math.sin(a) * R]); } return [...P, ...P.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
const diafragma = (k, m, borde, cx, z, W, alto, sube, luz, arranque, g = 0.5) => { const y = k.base, O = [[-W, 0], [-W, alto], [0, alto + sube], [W, alto], [W, 0], [luz / 2, 0], ...puntaDe(luz, arranque), [-luz / 2, 0]]; k.te.tabla(m, O, g, cx, y, z, { b: 0 }); const A = puntaDe(luz + 0.03, arranque); for (const s of [-1, 1]) for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.te.push(cx + (a[0] + b[0]) / 2, y + (a[1] + b[1]) / 2, z + s * (g / 2 + 0.012), 0, 1, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); k.te.box(borde, l + 0.03, 0.3, 0.03, 0, -0.3, 0, { b: 0 }); k.te.pop(); } for (const s of [-1, 1]) { k.te.box(borde, 0.62, 0.14, g + 0.16, cx + s * (W - 0.22), y + arranque - 0.1, z, { b: 0.02 }); k.estorba(cx + s * W - 0.55, cx + s * W + 0.55, z - g / 2, z + g / 2); } };

// ---------------- Capilla ----------------
SITIOS.ermita = (o) => {
  const v = (o.v || 0) % 3, filo = [0x9C8A66, 0x3E6E9C, 0xD9A845][v];
  return {
    base: 0.3, titulo: 'En la capilla', foco: [0, -4.4], llega: 2,
    salas: [{ id: 'capilla', P: rect(-2.62, 2.62, -5.18, 3.38), h: 5.1, techo: 'par', sube: 2.0, cada: 0.75, suelo: BARRO, pared: CAL, zoc: [mat(filo, 'cal', 0.85), 1.05], filo: ROBLE, claro: 0.45 }],
    monta(k) {
      gradas(k, 0, -3.25, 5.2, 1); k.pon((c) => c.box(BARRO, 5.2, 0.15, 1.62, 0, 0, 0, { b: 0 }), 0, -4.3, 0, { libre: 1 });
      k.pon('retablo', 0, -5.14, 0, { w: 3.5, h: 3.9, y: 0.12 }); k.pon('altar', 0, -4.0, 0, { w: 1.7, y: 0.15 }); k.pon('sagrario', 0, -4.62, 0, { y: 0.15 + 0.62, s: 0.8, libre: 1 });
      k.pon('virgen', 0, -4.86, 0, { y: 1.35, s: 1.05, libre: 1, manto: [0x2F5E46, 0x2B4C86, 0x7A3B22][v], nino: 1 }); const W = (3.5 - 0.28) / 3; for (const s of [-1, 1]) { k.lam('santo', W - 0.34, 1.5, s * W, 1.85, -4.8, 0, { k: s > 0 ? 3 : 1 }, { marco: 0, det: 2 }); k.pon('bancal_flores', s * 1.6, -4.35, 0, { y: 0.15, n: 1, r: 0.22 }); }
      k.lam('santo', 0.85, 0.85, 0, 0.12 + 3.9 * 0.72 + 0.55, -4.76, 0, { k: 0 }, { marco: ORO }); k.pon('estera', 0, 0.1, 0, { w: 1.05, d: 6.2, libre: 1 }); bancos(k, 0, -1.7, 4, 1.02, 1.55, 0.62);
      k.pon('pila', -2.1, 2.85, 0, { s: 0.8 }); k.pon('cepillo', 2.6, 2.6, DER, {}); k.pon('lampadario', -2.25, -2.6, IZQ, { s: 0.75 }); k.luz(-2, 1, -2.6, 0.35); k.pon('estandarte', 2.15, -2.75, -0.5, { c: 0x2B4C86 });
      // exvotos: los cuadritos que deja la gente dando las gracias
      veces(9, (i) => { const y = 2.75 - Math.floor(i / 3) * 0.42, z = 0.35 + (i % 3) * 0.44; k.lam(i % 2 ? 'papel' : 'lienzo', 0.3, 0.26, -2.6, y, z, IZQ, i % 2 ? { txt: ['GRACIAS', 'por el favor', 'recibido'], tinta: 0x4A3A2A } : { k: i }, { det: 1.4, g: 0.02, marco: i % 3 ? M.nogal : ORO }); });
      veces(6, (i) => k.lam('viacrucis', 0.32, 0.38, 2.6, 2.1, -1.8 + i * 0.86, DER, { n: ['I', 'II', 'III', 'IV', 'V', 'VI'][i] }, { marco: ROBLE, g: 0.025 }));
      for (const z of [-3.0, 0.1, 2.6]) k.te.box(OSCURA, 5.2, 0.2, 0.16, 0, k.base + 4.92, z, { b: 0.01 }); k.pon('lucerna', 0, 0.1, 0, { y: 4.95, r: 0.62, baja: 1.7, libre: 1 }); k.luz(0, 3.4, 0.1, 2.2); k.luz(0, 2.6, -3.7, 1.1);
      k.pon('cuerdas', 0.62, 3.2, ATRAS, { h: 4.9, n: 1, libre: 1 });
      k.gente({ papel: 'vecina', sienta: [0.3, 0], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'abuela', x: -1.35, z: -2.6, giro: DER, hace: 'mira', dice: 'iglesia' }); k.mira({ x: 0, y: 2, z: -4.8 });
    },
  };
};

// ---------------- Casa de hermandad ----------------
SITIOS.hermandad = () => ({
  base: 0.3, titulo: 'En la casa de hermandad', foco: [0, -3.4], grueso: 1.2,
  mas: [{ sala: 'salon', x: 0, z: 1.2, w: 3.4, h: 4.9 }], no: (h) => h.tipo === 'cristal' && h.n[1] > 0.5,
  salas: [{ id: 'salon', P: rect(-3.84, 3.84, -6.42, 0.84), h: 7.1, techo: 'vigas', cada: 1.0, suelo: HIDRA3, pared: CAL, zoc: [AZUL2, 1.45], filo: ROBLE, claro: 0.4 }],
  monta(k) {
    k.pon('paso_palio', 0, -3.55, 0, { c: 0x5B1D2A }); k.luz(0, 2.6, -1.1, 1.2); k.pon('estera', 0, -3.55, 0, { w: 3.0, d: 4.6, libre: 1 });
    // a la izquierda, las túnicas y las varas; al fondo, las vitrinas; a la derecha, los estandartes y la mesa
    k.pon('tunicas', -3.82, -2.5, IZQ, { n: 7, w: 2.5 }); k.pon('varas', -3.8, -0.35, IZQ, { n: 7 }); letrero(k, 'NAZARENOS', -3.82, 3.2, -2.5, IZQ, 1.5, { fondo: 0x54161F });
    k.pon('vitrina_enseres', -2.55, -6.4, 0, { w: 1.9 }); k.pon('vitrina_enseres', 2.55, -6.4, 0, { w: 1.9 }); k.pon('varas', 0, -6.38, 0, { n: 8, que: 'faroles' });
    k.pon('estandarte', 3.4, -5.5, DER, {}); k.pon('estandarte', 3.4, -4.6, DER, { c: 0x24406B }); k.pon('cristo', 3.8, -3.2, DER, { y: 1.75, h: 2.3, libre: 1 }); k.pon('bancal_flores', 3.5, -3.2, DER, { n: 2, y: 0 });
    k.pon('mesa_cast', 3.05, -0.75, IZQ, { s: 0.8 }); k.pon((c) => { c.box(mat(0x54161F, 'tela', 0.9), 0.7, 0.03, 0.5, 0, 0, 0, { b: 0.01 }); c.box(ORO, 0.24, 0.01, 0.24, 0, 0.03, 0, { b: 0 }); }, 3.05, -0.75, 0.2, { y: 0.62, libre: 1 }); silla(k, 'silla_com', 3.05, -1.75, 0, 0.46);
    k.lam('santo', 0.9, 1.25, -2.55, 3.45, -6.4, 0, { k: 1 }, { marco: ORO, det: 2 }); k.lam('santo', 0.9, 1.25, 2.55, 3.45, -6.4, 0, { k: 3 }, { marco: ORO, det: 2 }); k.pon('pendon', 0, -6.4, 0, { y: 6.4, c: 0x54161F, w: 1.7, h: 2.7, libre: 1 });
    for (const z of [-5.2, -1.2]) for (const x of [-2.6, 2.6]) farol(k, x, z, 7.4, 1.5, { cuelga: 3.4 });
    k.gente({ papel: 'mayor', x: -2.0, z: -0.7, giro: 0.6, hace: 'charla', dice: 'cofrade' }); k.gente({ papel: 'vecino', x: -1.3, z: -0.1, giro: 0.6 + PI, hace: 'charla', dice: 'cofrade' }); k.gente({ papel: 'vecina', sienta: [0.95, 0], hace: 'sentado', dice: 'cofrade' }); k.gente({ papel: 'nino', x: -2.2, z: -4.2, giro: IZQ, hace: 'mira', dice: 'cofrade' });
    k.mira({ x: 0, y: 2, z: -3 });
  },
});

// ---------------- Iglesia mudéjar ----------------
SITIOS.mudejar = () => {
  const cx = -2, X = 3.9, N = 8, curva = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * PI; return [cx - Math.cos(a) * 2.85, -8.55 - Math.sin(a) * 2.15]; });
  return {
    base: 0.3, grueso: 1.2, titulo: 'En la iglesia mudéjar', foco: [cx, -8.8], no: (h) => h.tipo === 'puerta',
    mas: [{ sala: 'torre', x: cx, z: 10, w: 1.8, h: 2.8, punta: 1, hoja: 1, sale: 0.045, umbral: 0.1, col: 0x7A4A2B }],
    salas: [
      { id: 'torre', titulo: 'Debajo de la torre', P: rect(cx - 2.2, cx + 2.2, 5.45, 9.45), h: 4.7, techo: 'vigas', cada: 0.8, suelo: LOSA, pared: LADRI, claro: 0.5, rodapie: 0 },
      { id: 'nave', P: rect(cx - X, cx + X, -8, 4.95), h: 8, techo: 'par', sube: 2.85, cada: 0.62, suelo: BARRO, pared: CAL, zoc: [LADRI, 1.2], filo: PIEDRA, claro: 0.42 },
      { id: 'abside', P: [[cx - 2.85, -8.35], [cx + 2.85, -8.35], ...curva.slice().reverse()], h: 5.4, techo: 'concha', sube: 2.0, alza: 0.45, suelo: LOSA, pared: CAL, claro: 0.5, rodapie: 0 },
    ],
    pasos: [{ a: 'torre', b: 'nave', x: cx, z: 5.2, n: [0, -1], ancho: 1.9, alto: 3.5, punta: true, mat: LADRI }, { a: 'nave', b: 'abside', x: cx, z: -8.15, n: [0, -1], ancho: 5.0, alto: 7.2, punta: true, mat: LADRI }],
    monta(k) {
      const w0 = cx - X, w1 = cx + X; vidrieras(k, (h) => h.tipo === 'cristal');
      for (const z of [-4.6, -1.3, 2.0]) diafragma(k, CAL, LADRI, cx, z, X, 8.02, 2.8, 6.3, 3.4); // los arcos de ladrillo que llevan el tejado
      gradas(k, cx, -7.35, 5.4); k.pon('retablo_gotico', cx, -10.45, 0, { w: 3.4, h: 3.7, y: 0.02 }); k.pon('altar', cx, -9.1, 0, { w: 1.9 }); k.pon('sagrario', cx, -10.2, 0, { y: 0.72, libre: 1 }); k.pon('virgen', cx, -10.35, 0, { y: 1.45, s: 1.15, libre: 1, manto: 0x2B4C86, nino: 1 });
      for (const s of [-1, 1]) { k.pon('virgen', cx + s * 1.2, -10.35, 0, { y: 0.75, s: 1.05, libre: 1, corona: 0, manto: s > 0 ? 0x6E3B22 : 0x7E2E2A, tunica: 0xC9B08A }); k.pon('bancal_flores', cx + s * 1.5, -9.2, 0, { n: 1, r: 0.24 }); }
      k.pon('ambon', cx + 2.35, -7.45, -0.3, {}); k.pon('estera', cx, -1.3, 0, { w: 1.15, d: 11.2, libre: 1 });
      veces(8, (i) => { const z = -6.0 + i * 1.1; if ([-4.6, -1.3, 2.0].some((q) => Math.abs(q - z) < 0.01)) return; for (const q of [-1, 1]) { k.pon('banco_iglesia', cx + q * 1.75, z, ATRAS, { w: 2.0 }); veces(3, (j) => k.asiento({ x: cx + q * (1.12 + j * 0.62), z: z - 0.02, y: 0.465, giro: ATRAS })); } });
      imagen(k, w1 - 0.02, -3.0, DER, { manto: 0x3C2B4E, tunica: 0x2A2230, peana: LADRI }); imagen(k, w1 - 0.02, 0.35, DER, { manto: 0xF1E7D4, tunica: 0x7FA7C9, peana: LADRI }); k.pon('cristo', w0 + 0.05, -2.95, IZQ, { y: 1.75, h: 2.3, libre: 1 }); k.pon('lampadario', w0 + 0.42, -2.95, IZQ, { s: 0.9 }); k.luz(w0 + 0.7, 1.1, -2.95, 0.4);
      k.pon('baptisterio', w1 - 1.15, 3.7, 0, { s: 0.85 }); k.pon('confesionario', w0 + 0.5, 3.6, IZQ, {}); k.pon('cepillo', w0 + 0.02, 0.35, IZQ, {});
      // tirantes del artesonado, de dos en dos
      for (const z of [-6.6, -2.95, 0.35, 3.7]) for (const d of [-0.16, 0.16]) k.te.box(OSCURA, X * 2, 0.2, 0.15, cx, k.base + 7.86, z + d, { b: 0.01 });
      for (const z of [-6.2, -2.95, 0.35, 3.4]) { k.pon('lucerna', cx, z, 0, { y: 7.8, r: 0.8, baja: 3.9, libre: 1 }); k.luz(cx, 4.1, z, 2.3); } k.luz(cx, 3.6, -8.9, 2.0);
      // debajo de la torre
      k.pon('cuerdas', cx - 1.55, 7.2, 0, { h: 5, n: 2 }); k.pon('banco', cx + 1.75, 7.4, DER, { s: 0.8 }); k.pon('pila', cx + 1.6, 5.85, 0, { s: 0.7 }); k.lam('papel', 0.6, 0.8, cx - 2.18, 1.7, 8.6, IZQ, { txt: ['HORARIO', 'Misa: 12 h', 'Coro: jueves', 'a las 8'], tinta: 0x5A2A22 }, { det: 1.8 }); farol(k, cx, 7.4, 5.0, 1.3, { cuelga: 1.4 });
      k.gente({ papel: 'cura', x: cx - 1.7, z: 8.0, giro: 0.9, hace: 'de pie' }); k.gente({ papel: 'vecina', sienta: [0.3, 0], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'abuela', sienta: [0.6, 1], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'vecino', x: w1 - 1.5, z: 0.35, giro: IZQ, hace: 'mira', dice: 'iglesia' }); k.mira({ x: cx, y: 3, z: -10 });
    },
  };
};

// ---------------- Iglesia de piedra ----------------
SITIOS.gotica = (o) => {
  const lado = cara(o, 2) ? -1 : 1, cx = -1.3 * lado, X = 3.25, TR = [-9, -5.64, -2.28, 1.08, 4.44, 7.8], MED = [-7.32, -3.96, -0.6, 2.76, 6.12], R = 3.1, p = (a) => [cx + Math.sin(a) * R, -10 - Math.cos(a) * R], g = PI / 8, S = mat(0xE2D3B2, 'cal', 0.92), S2 = mat(0xD2BF98, 'cal', 0.9);
  const nave = (s) => { const a = cx + s * 3.95, b = cx + s * 6.25; return rect(Math.min(a, b), Math.max(a, b), -9.2, 7.95); };
  return {
    base: 0.3, grueso: 1.3, titulo: 'En la iglesia de piedra', foco: [cx, -10.6], no: (h) => h.tipo === 'cristal' && h.o[2] > 4.6 && Math.abs(h.n[0]) > 0.5 && h.n[0] * lado > 0,
    mas: [{ sala: 'nave', x: cx, z: 9.2, w: 1.7, h: 2.35, punta: 1, hoja: 1, sale: 0.078, col: 0x7A4A2B }],
    salas: [
      { id: 'nave', P: rect(cx - X, cx + X, -9.5, 8.8), h: 9.9, techo: 'ojival', sube: 2.6, arcos: TR, mArco: S2, suelo: LOSA, pared: S, mTecho: S, claro: 0.45, rodapie: 0, mVentana: PIEDRA },
      ...[-1, 1].map((s) => ({ id: s < 0 ? 'izq' : 'der', P: nave(s), h: 4.2, techo: 'ojival', sube: 1.35, arcos: TR.map((z) => Math.max(-9.1, Math.min(7.85, z))), mArco: S2, gNervio: 0.07, suelo: LOSA, pared: S, mTecho: S, claro: 0.4, rodapie: 0, mVentana: PIEDRA })),
      { id: 'abside', P: [[cx - R * Math.cos(g), -9.85], [cx + R * Math.cos(g), -9.85], p(3 * g), p(g), p(-g), p(-3 * g)], h: 7.5, techo: 'concha', sube: 1.7, alza: 0.45, suelo: mat(0xFFFFFF, 'marmol', 0.3), pared: S, claro: 0.5, rodapie: 0, mVentana: PIEDRA },
    ],
    pasos: [{ a: 'nave', b: 'abside', x: cx, z: -9.65, n: [0, -1], ancho: 5.1, alto: 8.4, punta: true, mat: S2 }, ...[-1, 1].flatMap((s) => MED.map((z) => ({ a: 'nave', b: s < 0 ? 'izq' : 'der', x: cx + s * 3.6, z, n: [s, 0], ancho: 2.45, alto: 4.9, punta: true, mat: S2 })))],
    monta(k) {
      vidrieras(k, (h) => h.tipo === 'cristal');
      // pilares de haz entre arco y arco, y las columnillas que suben hasta la bóveda
      for (const s of [-1, 1]) for (const z of TR.slice(1, 5)) { for (const d of [-0.3, 0, 0.3]) k.te.cil(S2, d ? 0.08 : 0.11, d ? 0.08 : 0.11, 9.8, cx + s * (X - 0.02), k.base, z + d, { seg: 9, b: 0 }); k.te.box(S2, 0.34, 0.3, 0.92, cx + s * (X - 0.1), k.base, z, { b: 0.03 }); k.te.box(S2, 0.3, 0.16, 0.86, cx + s * (X - 0.1), k.base + 9.72, z, { b: 0.03 }); k.te.box(S2, 0.22, 0.14, 0.9, cx + s * (X - 0.06), k.base + 3.1, z, { b: 0.03 }); k.estorba(cx + s * X - 0.25, cx + s * X + 0.25, z - 0.45, z + 0.45); }
      for (const s of [-1, 1]) k.te.box(S2, 0.12, 0.14, 18.2, cx + s * (X - 0.04), k.base + 6.3, -0.35, { b: 0.02 });
      gradas(k, cx, -8.8, 5.6); k.pon('altar', cx, -10.6, 0, { w: 2.2 }); k.pon('retablo_gotico', cx, -12.72, 0, { w: 2.3, h: 3.4 }); k.pon('virgen', cx, -12.55, 0, { y: 0.78, s: 1.1, libre: 1, manto: 0x2B4C86, nino: 1 }); for (const s of [-1, 1]) { k.pon('bancal_flores', cx + s * 1.55, -10.7, 0, { n: 1, r: 0.26 }); k.pon('silleria', cx + s * 2.82, -10.55, s < 0 ? IZQ : DER, { n: 2, s: 0.8 }); }
      k.pon('ambon', cx + 1.95, -8.95, -0.2, {}); k.pon('pulpito', cx - 2.55, -8.05, 0.7, { s: 0.84 });
      k.pon('estera', cx, 0.3, 0, { w: 1.2, d: 16, libre: 1, c: 0x7A2430 }); bancos(k, cx, -6.6, 9, 1.12, 1.9, 0.72);
      // las naves de los lados: altares, una pila de bautizar, un sepulcro y los confesionarios
      const a = (s) => cx + s * 6.23, G = (s) => (s < 0 ? IZQ : DER), n0 = -lado; imagen(k, a(-1), -5.64, IZQ, { manto: 0x3C2B4E, tunica: 0x2A2230, peana: S2 }); imagen(k, a(1), -5.64, DER, { manto: 0x6E3B22, tunica: 0xC9B08A, corona: 0, nino: 1, peana: S2 }); imagen(k, a(n0), 1.08, G(n0), { manto: 0xF1E7D4, tunica: 0x7FA7C9, peana: S2 });
      k.pon((c) => { c.box(S2, 2.2, 0.75, 0.9, 0, 0, 0, { b: 0.03 }); for (let i = 0; i < 4; i++) c.box(S, 0.4, 0.45, 0.02, -0.78 + i * 0.52, 0.15, 0.455, { b: 0.01 }); c.box(S2, 2.35, 0.1, 1.02, 0, 0.75, 0, { b: 0.02 }); const q = mat(0xEDE3CE, 'marmol', 0.45); c.box(q, 0.5, 0.12, 0.6, -0.85, 0.85, 0, { b: 0.05 }); c.esf(q, 0.14, -0.82, 1.05, 0, { seg: 12, n: 8 }); c.torno(q, [[0, 0], [0.2, 0.05], [0.26, 0.5], [0.2, 0.9], [0.22, 1.55], [0, 1.6]], -0.68, 0.98, 0, { rz: -PI / 2, sz: 1, seg: 12 }); c.box(q, 0.12, 0.26, 0.4, 0.92, 0.85, 0, { b: 0.05 }); c.box(q, 0.05, 0.04, 0.05, -0.2, 1.22, 0, { b: 0 }); c.tabla(M.hierro, [[-0.03, 0], [0.03, 0], [0.03, -0.9], [0, -1], [-0.03, -0.9]], 0.02, -0.15, 1.24, 0, { rx: 0, rz: PI / 2 }); }, a(lado) - lado * 0.75, 1.08, G(lado));
      k.pon('baptisterio', a(n0) - n0 * 1.15, 6.1, 0, {}); k.pon('confesionario', a(lado) - lado * 0.5, -2.28, G(lado), {}); k.pon('confesionario', a(n0) - n0 * 0.5, -2.28, G(n0), {}); k.pon('lampadario', a(lado) - lado * 0.45, 4.44, G(lado), {}); k.luz(a(lado) - lado * 0.9, 1, 4.44, 0.4); k.pon('cristo', a(lado) - lado * 0.05, 4.44, G(lado), { y: 1.75, h: 2.4, libre: 1 });
      for (const s of [-1, 1]) k.pon('organo', cx + s * 2.2, 8.15, ATRAS, { y: 5.3, w: 1.75, s: 0.92, libre: 1 }); k.te.box(ROBLE, X * 2, 0.26, 2.0, cx, k.base + 5.04, 7.82, { b: 0.01 }); k.pon('barandilla', cx, 6.86, 0, { y: 5.3, w: X * 2 - 0.1, h: 0.95, m: ROBLE, p: ROBLE, libre: 1 }); for (const s of [-1, 1]) k.pon('columna', cx + s * 2.8, 6.95, 0, { h: 5.04, r: 0.15, m: S2 }); for (const s of [-1, 1]) k.pon('pila', cx + s * 1.7, 8.4, 0, { s: 0.55 });
      for (const z of [-5.64, -0.6, 4.4]) arana(k, cx, z, 12.4, 5.0, 0.85, 3); k.luz(cx, 4.5, -11, 2.4); for (const s of [-1, 1]) for (const z of MED) { if (z > 0 || z < -7) continue; k.pon('lampara_bar', cx + s * 5.1, z, 0, { alto: 5.5, h: 3.2, libre: 1, m: M.hierro }); k.luz(cx + s * 5.1, 3, z, 0.7); }
      k.gente({ papel: 'cura', x: cx + 1.1, z: -9.0, giro: 0, hace: 'de pie' }); k.gente({ papel: 'vecina', sienta: [0.25, 0], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'vecino', sienta: [0.55, 1], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'abuela', x: a(-1) + 1.5, z: -5.64, giro: DER, hace: 'mira', dice: 'iglesia' }); k.gente({ papel: 'vecina', x: cx + 0.4, z: 5.9, giro: ATRAS, hace: 'pasea', dice: 'iglesia' }); k.mira({ x: cx, y: 4, z: -12 }); k.mira({ x: cx, y: 8, z: 8.8 });
    },
  };
};

// ---------------- Iglesia barroca ----------------
SITIOS.barroca = (o) => {
  const C = [0xD9A845, 0x9A4632][cara(o, 2)], c1 = mat(C, 'cal', 0.85), crema = mat(0xF6ECD6, 'cal', 0.95), Y = 8.1, zc = -3.8, MAR = mat(0xFFFFFF, 'marmol', 0.25);
  return {
    base: 0.52, grueso: 1.3, titulo: 'En la iglesia barroca', foco: [0, -8.6], no: (h) => h.n && h.n[1] < -0.5,
    aire: { caja: [-7.1, 7.1, 7.6, 11.1], alto: (x, z) => (Math.abs(x) > 7.1 || z < 7.6 || z > 11.1 || (z < 8.25 && Math.abs(x) > 1.1) ? null : z < 10 ? 0.59 : z < 10.8 ? 0.37 : 0.15) }, // las gradas
    salas: [
      { id: 'nave', P: rect(-4.15, 4.15, 0.1, 6.5), h: Y, techo: 'canon', sube: 2.7, arcos: [0.4, 3.3, 6.2], mArco: c1, anchoArco: 0.5, suelo: DAMERO, pared: crema, zoc: [mat(0x9C5A42, 'marmol', 0.35), 1.2], filo: ORO, claro: 0.42 },
      { id: 'crucero', P: rect(-3.6, 3.6, zc - 3.6, zc + 3.6), h: 7.2, techo: 'cupula', r: 3.05, tambor: 3.7, domo: 2.9, costillas: 8, mArco: c1, mDomo: mat(0xF3E3BC, 'cal', 0.9), suelo: DAMERO, pared: crema, claro: 0.5, rodapie: 0 },
      ...[-1, 1].map((s) => ({ id: s < 0 ? 'brazoi' : 'brazod', P: rect(s < 0 ? -7.7 : 3.95, s < 0 ? -3.95 : 7.7, zc - 3.25, zc + 3.25), h: Y, techo: 'canon', eje: 'x', sube: 2.3, suelo: DAMERO, pared: crema, zoc: [mat(0x9C5A42, 'marmol', 0.35), 1.2], filo: ORO, claro: 0.42 })),
      { id: 'cabecera', P: rect(-4.0, 4.0, -9.85, -7.72), h: Y, techo: 'canon', sube: 2.6, alza: 0.45, suelo: MAR, pared: crema, claro: 0.5, rodapie: 0 },
      ...[-1, 1].map((s) => ({ id: s < 0 ? 'capillai' : 'capillad', titulo: 'En una capilla', P: rect(s < 0 ? -6.85 : 4.95, s < 0 ? -4.95 : 6.85, 0.05, 3.75), h: 3.85, suelo: BARRO, pared: crema, zoc: [AZUL2, 1.2], filo: ORO, claro: 0.45 })),
    ],
    pasos: [{ a: 'nave', b: 'crucero', x: 0, z: -0.05, n: [0, -1], ancho: 6.1, alto: 10.2, arco: 3.05, mat: c1 }, { a: 'crucero', b: 'cabecera', x: 0, z: -7.56, n: [0, -1], ancho: 6.1, alto: 10.2, arco: 3.05, mat: c1 }, ...[-1, 1].flatMap((s) => [{ a: 'crucero', b: s < 0 ? 'brazoi' : 'brazod', x: s * 3.77, z: zc, n: [s, 0], ancho: 6.0, alto: 10.1, arco: 3.0, mat: c1 }, { a: 'nave', b: s < 0 ? 'capillai' : 'capillad', x: s * 4.55, z: 1.9, n: [s, 0], ancho: 2.4, alto: 3.55, arco: true, mat: c1 }])],
    monta(k) {
      gradas(k, 0, -7.0, 6.0); k.pon('retablo', 0, -9.82, 0, { w: 6.4, h: 8.3 }); k.pon('altar', 0, -8.15, 0, {}); k.pon('sagrario', 0, -9.3, 0, { libre: 1 }); const W = (6.4 - 0.28) / 3; for (let i = 0; i < 3; i++) { const x = -3.2 + 0.14 + W * (i + 0.5), y = 8.3 * 0.16 + 0.16; if (i === 1) k.pon('virgen', x, -9.45, 0, { y: y + 0.12, s: 1.9, libre: 1, manto: 0x2B4C86, nino: 1 }); else { k.pon('virgen', x, -9.45, 0, { y: y + 0.12, s: 1.5, libre: 1, corona: 0, manto: i ? 0x6E3B22 : 0x7E2E2A, tunica: 0xC9B08A }); } } k.lam('santo', 1.9, 1.7, 0, 8.3 * 0.72 + 1.15, -9.52, 0, { k: 0 }, { marco: ORO });
      for (const s of [-1, 1]) { k.pon('silleria', s * 3.95, -8.75, s < 0 ? IZQ : DER, { n: 2, s: 0.85 }); k.pon('columna', s * 2.35, -7.85, 0, { h: 1.15, r: 0.12, libre: 1 }); k.pon('bancal_flores', s * 2.35, -7.85, 0, { y: 1.15, n: 1, r: 0.24, libre: 1 }); }
      // pilastras y cornisa dorada
      for (const z of [0.4, 3.3, 6.2]) for (const s of [-1, 1]) k.pon('pilastra', s * 4.15, z, s < 0 ? IZQ : DER, { h: Y, w: 0.52, p: 0.18, m: c1, libre: 1 }); for (const s of [-1, 1]) { k.te.box(crema, 0.34, 0.24, 6.4, s * 4.0, k.base + Y - 0.24, 3.3, { b: 0.05 }); k.te.box(ORO, 0.36, 0.06, 6.4, s * 4.0, k.base + Y - 0.32, 3.3, { b: 0.01 }); for (const z of [zc - 3.2, zc + 3.2]) { k.te.box(crema, 3.7, 0.22, 0.26, s * 5.83, k.base + Y - 0.22, z, { b: 0.04 }); k.te.box(ORO, 3.7, 0.05, 0.28, s * 5.83, k.base + Y - 0.29, z, { b: 0.01 }); } }
      // la luz del tambor: ocho ventanas, y un medallón en cada pechina
      const yt = k.base + 7.2 + 4.08; for (let i = 0; i < 8; i++) { const g = (i / 8) * 2 * PI; k.te.push(Math.sin(g) * 3.0, yt + 1.0, zc + Math.cos(g) * 3.0, g + PI); k.te.box(c1, 1.24, 2.1, 0.05, 0, -0.1, 0, { b: 0 }); k.te.box(LUMI(0xFFF4DA, 0.75), 0.86, 1.7, 0.03, 0, 0.1, 0.03, { b: 0 }); for (const x of [-0.14, 0.14]) k.te.box(M.nogal, 0.035, 1.7, 0.02, x, 0.1, 0.05, { b: 0 }); for (const y of [0.55, 1.1]) k.te.box(M.nogal, 0.86, 0.035, 0.02, 0, y, 0.05, { b: 0 }); k.te.pop(); }
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.te.push(a * 2.72, k.base + 9.5, zc + b * 2.72, Math.atan2(-a, -b), 1, 0.42); k.te.torno(ORO, [[0.62, 0], [0.7, 0.03], [0.62, 0.07], [0.56, 0.03]], 0, 0, 0, { rx: PI / 2, seg: 24 }); k.te.torno(mat(0x7E4A3A, 'cal', 0.9), [[0, 0.02], [0.58, 0.02]], 0, 0, 0, { rx: PI / 2, seg: 24 }); cruz(k.te, ORO, 0, -0.3, 0.05, 0.6); k.te.pop(); } k.luz(0, 7.5, zc, 3.2);
      // altares de los brazos, uno a cada lado, y las capillas pequeñas
      for (const s of [-1, 1]) { const g = s < 0 ? IZQ : DER; k.pon('retablo', s * 7.66, zc, g, { w: 3.4, h: 4.6, calles: 1 }); k.pon((c) => { c.box(MAR, 2.2, 0.95, 0.7, 0, 0, 0, { b: 0.02 }); for (const q of [-1, 1]) COSAS.vela(c, { x: q * 0.85, y: 0.95, z: 0.1, h: 0.35 }); }, s * 6.95, zc, g); k.pon('virgen', s * 7.3, zc, g, { y: 1.1, s: 1.65, libre: 1, manto: s < 0 ? 0x1F1C26 : 0xF1E7D4, tunica: s < 0 ? 0x2A2230 : 0x7FA7C9 }); k.luz(s * 5.9, 3, zc, 1.1); for (const z of [-5.0, -2.6]) { k.pon('banco_iglesia', s * 5.5, z, s < 0 ? DER : IZQ, { w: 1.7 }); veces(3, (j) => k.asiento({ x: s * 5.5, z: z - 0.55 + j * 0.55, y: 0.465, giro: s < 0 ? DER : IZQ })); } arana(k, s * 5.6, zc, 10.4, 5.2, 0.55, 1.4); }
      imagen(k, 5.9, 0.08, 0, { manto: 0x6E3B22, tunica: 0xC9B08A, corona: 0, nino: 1 }); k.pon('baptisterio', -5.9, 1.3, 0, { s: 0.85 }); k.pon('lampadario', 5.9, 3.45, ATRAS, { s: 0.8 }); for (const s of [-1, 1]) { k.pon('reja', s * 4.62, 0.85, s < 0 ? IZQ : DER, { w: 0.32, h: 2.2, libre: 1 }); farol(k, s * 5.9, 1.9, 4.37, 0.9, { cuelga: 1.0 }); }
      k.pon('pulpito', 3.05, -0.75, -0.7, { s: 0.95 }); k.pon('estera', 0, -0.4, 0, { w: 1.2, d: 12.6, libre: 1 }); bancos(k, 0, 0.75, 5, 1.02, 2.5, 0.75); for (const q of [-1, 1]) for (const z of [-4.4, -3.35]) { k.pon('banco_iglesia', q * 1.85, z, ATRAS, { w: 2.0 }); veces(3, (j) => k.asiento({ x: q * (1.2 + j * 0.62), z: z - 0.02, y: 0.465, giro: ATRAS })); }
      for (const s of [-1, 1]) k.pon('pila', s * 1.75, 6.2, 0, { s: 0.55 }); k.pon('cepillo', -4.13, 5.4, IZQ, {}); arana(k, 0, zc, 17.5, 5.6, 1.15, 3.4); arana(k, 0, 3.3, 11.2, 4.7, 0.85, 2.6); k.luz(0, 4, -8.6, 2.2);
      k.gente({ papel: 'cura', x: 0.9, z: -6.35, giro: 0, hace: 'de pie' }); k.gente({ papel: 'vecina', sienta: [0.2, 2], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'vecino', sienta: [0.4, 1], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'abuela', sienta: [0.7, 2], hace: 'sentado', dice: 'iglesia' }); k.gente({ papel: 'vecina', x: 0.3, z: -1.6, giro: ATRAS, hace: 'pasea', dice: 'iglesia' }); k.mira({ x: 0, y: 4, z: -9.6 }); k.mira({ x: 0, y: 14, z: zc });
    },
  };
};

// ---------------- Convento ----------------
SITIOS.convento = (o) => {
  const C = [0xD9A845, 0x9A4632][cara(o, 2)], c1 = mat(C, 'cal', 0.85), cx = -8, zc = -10.4;
  return {
    base: 0.3, grueso: 1.2, titulo: 'En la iglesia del convento', foco: [cx, -12.4], sueltas: 1, no: (h) => h.tipo === 'puerta' && h.o[2] < 0,
    salas: [
      { id: 'nave', P: rect(cx - 3.4, cx + 3.4, -7.0, 8.2), h: 7.2, techo: 'canon', sube: 2.5, arcos: [-6.7, -2.7, 1.3, 5.3], mArco: c1, anchoArco: 0.42, suelo: BARRO, pared: CAL, zoc: [AZUL2, 1.3], filo: ROBLE, claro: 0.42 },
      { id: 'altar', P: rect(cx - 3, cx + 3, zc - 3, zc + 3), h: 5.4, techo: 'cupula', r: 2.6, tambor: 0.5, domo: 1.9, costillas: 8, mArco: c1, suelo: DAMERO, pared: CAL, claro: 0.5, rodapie: 0 },
      { id: 'torno', titulo: 'En el torno del convento', P: rect(-0.9, 5.2, -0.86, 1.86), h: 2.72, techo: 'vigas', cada: 0.7, suelo: BARRO, pared: CAL, zoc: [mat(C, 'cal', 0.85), 1.0], filo: ROBLE, claro: 0.45 },
      { id: 'locutorio', titulo: 'En el locutorio', P: rect(5.45, 11.6, -0.86, 1.86), h: 2.72, techo: 'vigas', cada: 0.7, suelo: BARRO, pared: CAL, zoc: [mat(C, 'cal', 0.85), 1.0], filo: ROBLE, claro: 0.45 },
    ],
    pasos: [{ a: 'nave', b: 'altar', x: cx, z: -7.2, n: [0, -1], ancho: 5.2, alto: 8.0, arco: 2.6, mat: c1 }, { a: 'torno', b: 'locutorio', x: 5.32, z: 1.0, n: [1, 0], ancho: 1.0, alto: 2.1, arco: true, cerco: null, mat: CAL }],
    monta(k) {
      gradas(k, cx, -7.9, 5.2, 1); k.pon('retablo', cx, -13.36, 0, { w: 4.4, h: 5.4 }); k.pon('altar', cx, -11.6, 0, {}); k.pon('sagrario', cx, -12.85, 0, { libre: 1 }); const W = (4.4 - 0.28) / 3; for (let i = 0; i < 3; i++) { const x = cx - 2.2 + 0.14 + W * (i + 0.5), y = 5.4 * 0.16 + 0.16; if (i === 1) k.pon('virgen', x, -13.02, 0, { y: y + 0.1, s: 1.3, libre: 1, manto: 0x2B4C86 }); else k.lam('santo', W - 0.38, 2.5, x, y + 1.3, -13.16, 0, { k: i ? 3 : 1 }, { marco: 0, det: 1.6 }); } k.lam('santo', 1.2, 1.1, cx, 5.4 * 0.72 + 0.75, -13.1, 0, { k: 0 }, { marco: ORO });
      for (const s of [-1, 1]) k.pon('bancal_flores', cx + s * 1.75, -11.7, 0, { n: 1, r: 0.24 }); k.pon('ambon', cx - 2.0, -9.4, 0.3, {});
      // el coro bajo: las monjas oyen misa al otro lado de la reja
      k.pon((c) => { c.box(M.negro, 3.3, 2.5, 0.02, 0, 0.5, 0.01, { b: 0 }); for (const s of [-1, 1]) c.box(PIEDRA, 0.24, 2.7, 0.2, s * 1.7, 0.4, 0.1, { b: 0.012 }); c.box(PIEDRA, 3.7, 0.24, 0.24, 0, 3.0, 0.12, { b: 0.012 }); c.box(PIEDRA, 3.7, 0.4, 0.24, 0, 0, 0.12, { b: 0.012 }); c.push(0, 0.4, 0.16); COSAS.reja_coro(c, { w: 3.2, h: 2.56 }); c.pop(); }, cx + 3.38, -4.6, DER); letrero(k, 'CORO', cx + 3.36, 3.6, -4.6, DER, 0.9, { fondo: 0x4E3122 });
      for (const z of [-2.7, 1.3, 5.3]) for (const s of [-1, 1]) k.pon('pilastra', cx + s * 3.4, z, s < 0 ? IZQ : DER, { h: 7.2, w: 0.44, p: 0.14, m: c1, libre: 1 }); for (const s of [-1, 1]) k.te.box(c1, 0.22, 0.2, 15.1, cx + s * 3.3, k.base + 7.0, 0.6, { b: 0.03 });
      k.pon('estera', cx, 0.3, 0, { w: 1.1, d: 14.6, libre: 1 }); bancos(k, cx, -5.6, 8, 1.14, 1.95, 0.7); imagen(k, cx - 3.38, -0.7, IZQ, { manto: 0x5A3A26, tunica: 0xF1EEE6, corona: 0 }); imagen(k, cx + 3.38, 3.3, DER, { manto: 0x24406B, tunica: 0xF1E7D4, nino: 1 }); k.pon('confesionario', cx - 2.9, 4.6, IZQ, {}); k.pon('pila', cx + 2.7, 7.3, 0, { s: 0.8 });
      // coro alto a los pies, con su celosía
      k.te.box(ROBLE, 6.8, 0.22, 2.1, cx, k.base + 4.2, 7.15, { b: 0.01 }); veces(8, (i) => k.te.box(OSCURA, 0.12, 0.18, 2.0, cx - 3.1 + i * 0.885, k.base + 4.03, 7.15, { b: 0 })); k.pon('reja_coro', cx, 6.15, 0, { y: 4.42, w: 6.6, h: 1.9, libre: 1 });
      arana(k, cx, -2.7, 9.6, 4.6, 0.75, 2.3); arana(k, cx, 2.9, 9.6, 4.6, 0.75, 2.3); arana(k, cx, zc, 11.2, 5.0, 0.7, 2.3); k.luz(cx, 3, -12, 1.4);
      // la sala del torno
      k.pon('torno_monjas', 3.9, -0.85, 0, {}); k.lam('papel', 0.95, 0.7, 1.95, 1.75, -0.84, 0, { txt: ['DULCES', 'Yemas · Pestiños', 'Magdalenas', 'Llame y espere'], tinta: 0x5A2A22, filo: 1 }, { det: 1.9 }); k.pon('mesa_cast', 0.1, -0.42, 0, { s: 0.75 }); k.pon('cajas_dulces', -0.25, -0.45, 0, { y: 0.585, n: 5, libre: 1 }); k.pon('bandeja_dulces', 0.35, -0.42, 0, { y: 0.585, k: 0, libre: 1 });
      k.pon('banco', -0.55, 1.2, IZQ, { s: 0.7 }); k.lam('santo', 0.5, 0.7, -0.88, 1.8, 0.5, IZQ, { k: 1 }, { marco: ORO, det: 2 }); k.lam('rotulo', 1.6, 0.26, 3.9, 2.52, -0.6, 0, { txt: 'AVE MARÍA PURÍSIMA', fondo: 0x2C5B8A, filo: 0xF1EEE6 }, { marco: 0, det: 1.6 }); farol(k, 2.1, 0.5, 3.0, 1.1, { cuelga: 0.6 }); k.pon('kentia', 4.8, 1.45, 0, { s: 0.6 });
      // el locutorio: la reja y, detrás, una monja
      const xr = 9.5; k.pon((c) => { c.box(CAL, 2.7, 0.9, 0.24, 0, 0, 0, { b: 0 }); c.box(CAL, 2.7, 0.42, 0.24, 0, 2.3, 0, { b: 0 }); }, xr, 0.5, DER); k.pon((c) => { c.box(PIEDRA, 2.72, 0.06, 0.34, 0, 0.88, 0, { b: 0.01 }); COSAS.reja_coro(c.push(0, 0.94, 0) || c, { w: 2.7, h: 1.36, paso: 0.34 }); c.pop(); }, xr, 0.5, DER, { libre: 1 }); silla(k, 'silla_com', 8.7, 0.1, IZQ); silla(k, 'silla_com', 8.7, 0.95, IZQ); k.lam('santo', 0.6, 0.8, 7.0, 1.75, -0.84, 0, { k: 3 }, { marco: ORO, det: 2 }); k.pon('banco', 6.6, -0.5, 0, { s: 0.7 }); farol(k, 7.4, 0.5, 3.0, 1, { cuelga: 0.6 }); farol(k, 10.6, 0.5, 3.0, 0.8, { cuelga: 0.6 });
      k.gente({ papel: 'monja', x: 10.3, z: 0.4, giro: DER, hace: 'atiende', dice: 'convento' }); k.gente({ papel: 'vecina', x: 2.9, z: 0.35, giro: 2.4, hace: 'compra', dice: 'dentro' }); k.gente({ papel: 'monja', sienta: [0.15, 0], hace: 'sentado', dice: 'convento' }); k.gente({ papel: 'vecina', sienta: [0.45, 1], hace: 'sentado', dice: 'iglesia' }); k.mira({ x: cx, y: 3, z: -13 });
    },
  };
};

// ---------------- Molino ----------------
SITIOS.almazara = () => ({
  base: 0.3, titulo: 'En el molino', foco: [-2.9, -2.6], llega: 1.9,
  salas: [{ id: 'molino', P: rect(-4.26, 1.06, -4.16, -0.64), h: 3.45, techo: 'vigas', cada: 0.7, suelo: LOSA, pared: CAL, zoc: [mat(0xB98A4A, 'cal', 0.9), 1.1], filo: ROBLE, claro: 0.42 }],
  monta(k) {
    k.pon('empiedro', -2.95, -2.85, 0, { r: 0.86 }); k.pon('prensa', -0.75, -3.65, 0, { s: 0.92 }); k.pon('capachos', -1.62, -3.8, 0, { n: 9, s: 0.85 }); k.pon('tinaja_aceite', 0.62, -3.75, 0, { s: 0.85 }); k.pon('tinaja_aceite', 0.62, -2.85, 0, { s: 0.75 });
    k.pon((c) => { c.box(ROBLE, 1.3, 0.05, 0.42, 0, 0.8, 0, { b: 0.008 }); for (const s of [-1, 1]) c.box(ROBLE, 0.06, 0.8, 0.38, s * 0.58, 0, 0, { b: 0 }); c.box(ROBLE, 1.2, 0.03, 0.36, 0, 0.3, 0, { b: 0 }); c.push(0, 0.85, 0); COSAS.garrafas(c, { n: 4 }); c.pop(); c.push(0, 0.33, 0); COSAS.garrafas(c, { n: 4 }); c.pop(); }, 0.82, -1.35, DER); k.lam('papel', 0.6, 0.72, 1.04, 1.95, -1.35, DER, { txt: ['ACEITE', 'de la sierra', '5 L · 38 €', '1 L · 9 €'], tinta: 0x3E5A2A, filo: 1 }, { det: 1.9 });
    k.pon('capacha_oliva', -2.05, -1.02, 0, {}); k.pon('capacha_oliva', -2.72, -1.02, 0.7, {}); k.pon('sacos_aceituna', -3.55, -1.0, 0, { n: 2, s: 0.8 }); farol(k, -2.4, -2.2, 3.75, 1.5, { cuelga: 0.9 }); farol(k, 0.2, -2.2, 3.75, 1.2, { cuelga: 0.9 }); k.pon((c) => { for (let i = 0; i < 3; i++) { c.cil(M.pino, 0.014, 0.014, 1.7, i * 0.12 - 0.12, 0, 0.06 + i * 0.01, { seg: 6, b: 0, rz: 0.03 * i }); } }, -4.1, -2.2, IZQ, {});
    k.gente({ papel: 'molinero', x: -1.7, z: -2.3, giro: 0.2, hace: 'atiende', dice: 'molino' }); k.gente({ papel: 'vecina', x: -0.1, z: -1.5, giro: IZQ, hace: 'mira', dice: 'molino' });
  },
});

// ---------------- Bodega ----------------
SITIOS.bodega = () => ({
  base: 0.3, titulo: 'En la bodega', foco: [0, -3],
  salas: [{ id: 'bodega', P: rect(-3.86, 3.86, -4.06, 0.06), h: 3.65, techo: 'vigas', cada: 0.8, suelo: mat(0xD9A34A, 'cal', 1), pared: CAL, zoc: [LADRI, 0.9], filo: PIEDRA, claro: 0.38 }],
  monta(k) {
    k.pon('andana', -2.2, -4.04, 0, { n: 4, pisos: 3 }); k.pon('andana', 1.55, -4.04, 0, { n: 3, pisos: 2 }); k.pon('andana', 3.84, -1.5, DER, { n: 2, pisos: 2, s: 0.9 }); k.pon('tinaja', 3.25, -3.45, 0, { libre: 0 });
    k.lam('rotulo', 1.5, 0.34, 1.55, 2.6, -4.04, 0, { txt: 'AÑADA DE LA SIERRA', fondo: 0x4E2A20, filo: 0xD9AE57 }, { marco: 0, det: 1.5 }); k.pon('venencia', -3.84, -1.6, IZQ, { y: 1.35, n: 3, libre: 1 }); k.lam('papel', 0.5, 0.66, -3.84, 1.9, -0.75, IZQ, { txt: ['CATA', 'Blanco joven', 'Tinto', 'Mistela'], tinta: 0x6A1F2C, filo: 1 }, { det: 1.9 });
    k.pon('mesa_cata', -1.55, -1.75, 0, { w: 1.8 }); for (const x of [-2.1, -1.1]) silla(k, 'taburete_bar', x, -1.05, ATRAS, 0.74, { s: 0.98 }, { alto: 1 }); k.pon('prensa_uva', 1.75, -0.75, 0, { s: 0.82 }); k.pon('tonel', -3.35, -0.45, 0, { s: 0.85 });
    for (const [x, z] of [[-2.2, -2.2], [1.6, -2.2]]) farol(k, x, z, 3.95, 1.5, { cuelga: 1.1 });
    k.gente({ papel: 'bodeguero', x: -1.5, z: -2.45, giro: 0, hace: 'atiende', dice: 'bodega' }); k.gente({ papel: 'vecino', sienta: 0, hace: 'sentado', dice: 'bodega' }); k.gente({ papel: 'vecina', x: 0.9, z: -2.3, giro: ATRAS + 0.4, hace: 'mira', dice: 'bodega' });
  },
});

// ---------------- Torre de las cigüeñas ----------------
SITIOS.torre = () => ({
  base: 0.12, titulo: 'En la torre', foco: [0, -0.5], grueso: 1.25, llega: 1,
  salas: [{ id: 'torre', P: rect(-1.04, 1.04, -1.04, 1.04), h: 9.4, techo: 'vigas', cada: 0.5, suelo: mat(0xB79A6A, 'cal', 1), pared: mat(0xE0CFA8, 'piedra', 0.95), claro: 0.5, rodapie: 0 }],
  monta(k) {
    k.pon('escalera_torre', 0, 0, 0, { w: 2.06, h: 9.2, m: PIEDRA, libre: 1 }); k.estorba(-1.04, 1.04, -1.04, -0.55); k.estorba(0.55, 1.04, -1.04, 0.3); k.pon('paja', -0.62, -0.72, 0.15, { s: 0.7, libre: 1 }); k.pon('cuerdas', -0.1, 0.05, 0, { n: 1, h: 9.2, libre: 1 }); k.pon('gato', -0.6, -0.7, 0.8, { y: 0.32, libre: 1 }); k.pon('nido', 0.25, -0.8, 0, { y: 9.0, libre: 1 }); k.pon('antorcha', -1.03, 0.1, IZQ, { y: 1.45, libre: 1 }); k.luz(-0.7, 1.8, 0.1, 0.8); k.luz(0, 7.5, 0, 0.9);
  },
});

// ---------------- Castillo ----------------
SITIOS.castillo = () => ({
  base: 0.3, titulo: 'En la torre del homenaje', foco: [-4.5, -6], grueso: 1.1, sueltas: 1,
  salas: [
    { id: 'salon', P: rect(-7.92, -1.08, -8.42, -1.58), h: 6.35, techo: 'vigas', cada: 0.95, suelo: LOSA, pared: mat(0xE0CFA8, 'piedra', 0.95), claro: 0.5, rodapie: 0 },
    { id: 'guarda', titulo: 'En la casa del guarda', P: rect(2.36, 9.64, -8.84, -5.56), h: 2.95, techo: 'vigas', cada: 0.8, suelo: BARRO, pared: CAL, zoc: [mat(0xB98A4A, 'cal', 0.9), 1.0], filo: ROBLE, claro: 0.42 },
  ],
  monta(k) {
    const cx = -4.5; k.pon('hogar_castillo', cx, -8.4, 0, {}); k.luz(cx, 1.0, -7.4, 1.6, { calida: 1 }); for (const s of [-1, 1]) { k.pon('armadura', cx + s * 1.9, -7.9, 0, {}); k.pon('pendon', cx + s * 2.6, -8.38, 0, { y: 5.4, c: s < 0 ? 0x8E2A33 : 0x2F5E46, w: 1.1, h: 2.7, libre: 1 }); k.pon('antorcha', cx + s * 1.62, -8.4, 0, { y: 2.0, libre: 1 }); k.luz(cx + s * 1.62, 2.4, -8.0, 0.5); }
    k.pon((c) => { c.box(ROBLE, 1.9, 0.18, 2.2, 0, 0, 0, { b: 0.01 }); }, -7.0, -5.0, IZQ, { libre: 1 }); k.pon('trono', -7.4, -5.0, IZQ, { y: 0.18 }); k.asiento({ x: -7.36, z: -5.0, y: 0.7, giro: IZQ, alza: 0.18 }); k.pon('escudo_armas', -7.9, -5.0, IZQ, { y: 3.5, s: 1.7, espadas: 1, libre: 1 }); k.pon('estera', -5.3, -5.0, IZQ, { w: 1.1, d: 2.6, libre: 1 });
    k.pon((c) => { c.box(ROBLE, 1.0, 0.09, 3.1, 0, 0.7, 0, { b: 0.012 }); for (const z of [-1.2, 1.2]) { c.box(ROBLE, 0.8, 0.7, 0.12, 0, 0, z, { b: 0.012 }); } c.box(ROBLE, 0.1, 0.1, 2.4, 0, 0.2, 0, { b: 0 }); for (const z of [-0.95, 0, 0.95]) { c.push(0, 0.79, z); COSAS.vela(c, { h: 0.3 }); c.pop(); } for (const [x, z] of [[-0.28, -0.5], [0.28, -0.5], [-0.28, 0.5], [0.28, 0.5]]) { c.torno(M.plata, [[0, 0], [0.04, 0], [0.012, 0.03], [0.012, 0.07], [0.045, 0.1], [0.05, 0.17], [0, 0.15]], x, 0.79, z + 0.2, { seg: 10 }); c.torno(M.plata, [[0, 0], [0.12, 0], [0.13, 0.012], [0, 0.008]], x, 0.79, z, { seg: 14 }); } c.esf(mat(0xC23A2C, 'liso', 0.4), 0.04, 0.05, 0.83, 0.25); c.esf(mat(0xE98B2A, 'liso', 0.5), 0.045, -0.04, 0.83, 0.3); }, -2.6, -5.0, 0); for (const s of [-1, 1]) { k.pon((c) => { c.box(ROBLE, 0.3, 0.05, 2.8, 0, 0.42, 0, { b: 0.01 }); for (const z of [-1.1, 1.1]) c.box(ROBLE, 0.24, 0.42, 0.08, 0, 0, z, { b: 0 }); }, -2.6 + s * 0.82, -5.0, 0); veces(3, (i) => k.asiento({ x: -2.6 + s * 0.82, z: -5.8 + i * 0.8, y: 0.47, giro: s < 0 ? IZQ : DER, mesa: 1 })); }
    k.pon('escudo_armas', -1.1, -5.0, DER, { y: 3.5, s: 1.5, c: [0x2F5E46, 0xF1EEE6], libre: 1 }); k.pon('arcon', -6.15, -2.0, ATRAS, {}); k.pon('baul', -7.4, -2.1, ATRAS, {}); k.pon('bancal_flores', -6.15, -2.0, 0, { y: 0.62, n: 1, r: 0.14, libre: 1 }); for (const z of [-6.6, -3.2]) { k.pon('lucerna', cx, z, 0, { y: 6.2, r: 0.85, baja: 2.7, libre: 1 }); k.luz(cx, 3.7, z, 2.1); } for (const x of [-5.6, -1.9]) { k.pon('antorcha', x, -1.6, ATRAS, { y: 2.0, libre: 1 }); k.luz(x, 2.4, -2.0, 0.4); }
    // la casa del guarda: la maqueta del castillo y lo que ha salido al excavar
    k.pon('maqueta', 4.1, -7.5, 0, { w: 1.5 }); k.pon((c) => { c.box(ROBLE, 1.7, 0.75, 0.5, 0, 0, 0.25, { b: 0.01 }); c.box(mat(0xF1EADA, 'tela', 0.9), 1.6, 0.02, 0.42, 0, 0.75, 0.25, { b: 0 }); [[-0.6, 0.13, 0.2], [-0.25, 0.1, 0.26], [0.1, 0.09, 0.14]].forEach(([x, r, h]) => c.torno(M.barroO, [[0, 0], [r * 0.5, 0], [r, h * 0.45], [r * 0.6, h * 0.85], [r * 0.7, h], [r * 0.6, h], [0, h * 0.8]], x, 0.77, 0.25, { seg: 12 })); c.box(M.hierro, 0.3, 0.015, 0.04, 0.5, 0.77, 0.2, { b: 0, ry: 0.3 }); for (let i = 0; i < 5; i++) c.cil(M.laton, 0.02, 0.02, 0.005, 0.4 + (i % 3) * 0.07, 0.77, 0.33 + Math.floor(i / 3) * 0.06, { seg: 8 }); }, 8.4, -8.82, 0); k.lam('mapamural', 1.1, 0.8, 8.4, 1.85, -8.82, 0, { txt: 'EL CASTILLO' }, { det: 1.8 }); k.lam('lienzo', 1.0, 0.7, 5.9, 1.85, -8.82, 0, { k: 2 }, { det: 1.6, marco: ORO }); k.lam('papel', 0.7, 0.9, 2.38, 1.7, -7.2, IZQ, { txt: ['CASTILLO', 'Abierto', 'de 10 a 2', 'y de 5 a 8'], tinta: 0x5A2A22, filo: 1 }, { det: 1.7 });
    k.pon('mesa_of', 8.7, -6.6, DER, { m: M.nogal, w: 1.2 }); k.pon('silla_enea', 9.25, -6.6, DER, {}); k.pon('carpetas', 8.7, -6.3, 0.3, { y: 0.765, n: 4, libre: 1 }); k.pon('banco', 2.75, -6.6, IZQ, { s: 0.7 }); farol(k, 4.1, -7.2, 3.25, 1.3, { cuelga: 0.7 }); farol(k, 7.8, -7.2, 3.25, 1.3, { cuelga: 0.7 });
    k.gente({ papel: 'vecino', sienta: [0.8, 0], hace: 'sentado', dice: 'castillo' }); k.gente({ papel: 'nino', x: -5.6, z: -7.2, giro: ATRAS, hace: 'mira', dice: 'castillo' }); k.gente({ papel: 'oficinista', x: 7.4, z: -6.8, giro: DER, hace: 'atiende', dice: 'castillo' }); k.gente({ papel: 'vecina', x: 4.1, z: -6.4, giro: ATRAS, hace: 'mira', dice: 'castillo' }); k.mira({ x: cx, y: 1.4, z: -8 });
  },
});
void estante; void pintura; void SILLAR;
