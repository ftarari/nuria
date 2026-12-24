// Cómo es cada edificio por dentro. Una ficha por edificio, en metros y en las coordenadas de su modelo: x a lo largo de la fachada, z hacia la calle.
// Las puertas y ventanas no se dicen aquí: son las que tiene por fuera (huecos.js). Qué se puede poner en una ficha: montaje.js
import { mat, madera, M } from '../casa-taller.js';
import { rect, CAL } from './obra.js';
import { COSAS, ORO, ACERO, PIEDRA, GENERO, cruz } from './cosas.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI; // hacia dónde mira algo: IZQ = pegado a la pared izquierda mirando a la derecha…
export const BARRO = mat(0xF3D3BC, 'barro', 0.6), HIDRA = mat(0xFFFFFF, 'hidra', 0.4), HIDRA2 = mat(0xFFFFFF, 'hidra2', 0.4), HIDRA3 = mat(0xFFFFFF, 'hidra3', 0.4), TARIMA = mat(0xD9A36A, 'tarima', 0.5), LOSA = mat(0xD6C8AC, 'losa', 0.45), DAMERO = mat(0xFFFFFF, 'damero', 0.35), AZUL = mat(0xFFFFFF, 'azulejo', 0.2), AZUL2 = mat(0xFFFFFF, 'azulejo2', 0.2), CEMENTO = mat(0xC9C3B6, 'cal', 0.8);
const pintura = (c) => mat(c, 'cal', 0.95), veces = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const farol = (k, x, z, alto, f = 1, a = {}) => { k.pon('lampara_bar', x, z, 0, { alto, h: alto - (a.cuelga || 0.7), libre: 1, ...a }); k.luz(x, alto - (a.cuelga || 0.7) - 0.1, z, f); };

export const SITIOS = {};

// ---------------- Iglesia ----------------
SITIOS.iglesia = (o) => {
  const s = Math.floor((o.v || 0) / 1000) % 3 === 1 ? -1 : 1, cx = -2 * s, X = 3.95, z1 = 7.2, z0 = -7.1, R = 3.05, zc = -7.85, N = 10, curva = []; for (let i = 0; i <= N; i++) { const a = (i / N) * PI; curva.push([cx - Math.cos(a) * R, zc - Math.sin(a) * R]); }
  const piedra = PIEDRA, dorado = [0xF4EAD2, 0xF6EFDD, 0xF3E6CF][s < 0 ? 1 : 0];
  return {
    base: 0.44, grueso: 1.5, foco: [cx, -8.5], no: (h) => h.tipo === 'cristal' && Math.abs(h.n[0]) > 0.5,
    salas: [
      { id: 'nave', P: rect(cx - X, cx + X, z0, z1), h: 8.35, techo: 'canon', sube: 3, arcos: [-4.9, -1.5, 1.9], mArco: mat(dorado, 'cal', 0.95), anchoArco: 0.5, suelo: DAMERO, pared: CAL, zoc: [AZUL2, 1.3], claro: 0.42 },
      { id: 'altar', P: [[cx - R, zc + 0.35], [cx + R, zc + 0.35], ...curva.slice().reverse()], h: 6.1, techo: 'concha', sube: 2.5, alza: 0.45, suelo: mat(0xFFFFFF, 'marmol', 0.25), pared: mat(dorado, 'cal', 0.95), claro: 0.5, rodapie: 0 },
    ],
    pasos: [{ a: 'nave', b: 'altar', x: cx, z: z0 - 0.1, n: [0, -1], ancho: 5.5, alto: 8.1, arco: 2.75, mat: mat(dorado, 'cal', 0.95) }],
    monta(k) {
      const w0 = cx - X, w1 = cx + X;
      // gradas del altar
      veces(2, (i) => k.pon('peldano', cx, z0 + 0.62 - i * 0.32, 0, { w: 5.4 - i * 0.02, h: 0.15 * (i + 1), d: 0.34, libre: 1 }));
      k.pon('retablo', cx, -9.95, 0, { w: 4.1, h: 6.1 }); k.pon('altar', cx, -8.35, 0, {}); k.pon('sagrario', cx, -9.42, 0, { libre: 1 });
      const W = (4.1 - 0.28) / 3; for (let i = 0; i < 3; i++) { const x = cx - 2.05 + 0.14 + W * (i + 0.5), y = 6.1 * 0.16 + 0.16 + 1.42; if (i === 1) k.pon('virgen', x, -9.62, 0, { y: 6.1 * 0.16 + 0.3, s: 1.42, libre: 1, manto: 0x2B4C86, nino: 1 }); else k.lam('santo', W - 0.36, 2.9, x, y, -9.75, 0, { k: i ? 3 : 1 }, { marco: 0, det: 1.6 }); } k.lam('santo', 1.3, 1.3, cx, 6.1 * 0.72 + 0.85, -9.66, 0, { k: 0 }, { marco: ORO });
      for (const q of [-1, 1]) { k.pon('columna', cx + q * 2.55, -7.95, 0, { h: 1.15, r: 0.12, libre: 1 }); k.pon('jarron', cx + q * 2.55, -7.95, 0, { y: 1.15, s: 1.5, o: 'blanco', libre: 1 }); }
      k.pon('ambon', cx + 1.75, -7.35, 0, {}); k.pon('estera', cx, -7.1, 0, { w: 1.6, d: 1.2, libre: 1 }); k.pon('estera', cx, 0.1, 0, { w: 1.15, d: 12.4, libre: 1 });
      // pilastras y arcos
      for (const z of [-4.9, -1.5, 1.9]) for (const [x, g] of [[w0, IZQ], [w1, DER]]) k.pon('pilastra', x, z, g, { h: 8.35, w: 0.5, p: 0.2, m: mat(dorado, 'cal', 0.95), libre: 1 });
      k.te; for (const x of [w0 + 0.12, w1 - 0.12]) k.te.box(mat(dorado, 'cal', 0.95), 0.26, 0.26, z1 - z0, x, k.base + 8.24, (z0 + z1) / 2, { b: 0.04 });
      // bancos
      veces(8, (i) => { const z = -4.5 + i * 0.98; for (const q of [-1, 1]) { k.pon('banco_iglesia', cx + q * 1.93, z, ATRAS, { w: 2.4 }); veces(4, (j) => k.asiento({ x: cx + q * (1.07 + j * 0.57), z: z - 0.02, y: 0.465, giro: ATRAS })); } });
      // altares de los lados
      const lado = [[w0 + 0.02, -3.2, IZQ, { manto: 0x3C2B4E, tunica: 0x2A2230 }], [w1 - 0.02, -3.2, DER, { manto: 0x6E3B22, tunica: 0xC9B08A, corona: 0, nino: 1 }], [w1 - 0.02, 0.2, DER, { manto: 0xF1E7D4, tunica: 0x7FA7C9 }]];
      for (const [x, z, g, a] of lado) { const f = Math.sin(g); k.pon((c) => { c.box(piedra, 1.5, 0.14, 0.6, 0, 0.9, 0.3, { b: 0.02 }); c.box(CAL, 1.3, 0.9, 0.46, 0, 0, 0.24, { b: 0.01 }); c.box(ORO, 0.09, 2.1, 0.08, -0.62, 1.04, 0.05, { b: 0.02 }); c.box(ORO, 0.09, 2.1, 0.08, 0.62, 1.04, 0.05, { b: 0.02 }); c.tubo(ORO, Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * PI) * 0.62, 3.12 + Math.sin((i / 8) * PI) * 0.5, 0.05]), 0.05, { n: 20, seg: 7 }); c.torno(mat(0x7A3B22, 'liso', 0.45), [[0, 0], [0.6, 0], [0.6, 0.02], [0, 0.02]], 0, 3.14, 0.012, { rx: PI / 2, seg: 24 }); cruz(c, ORO, 0, 3.62, 0.05, 0.3); c.box(mat(0x7A3B22, 'liso', 0.45), 1.16, 2.1, 0.02, 0, 1.04, 0.02, { b: 0 }); COSAS.vela(c, { x: -0.5, y: 1.04, z: 0.42, h: 0.26 }); COSAS.vela(c, { x: 0.5, y: 1.04, z: 0.42, h: 0.26 }); }, x, z, g, {}); k.pon('virgen', x + f * 0.26, z, g, { y: 1.04, s: 1.05, libre: 1, ...a }); k.luz(x + f * 0.8, 1.6, z, 0.35); }
      k.pon('cristo', w0 + 0.06, 0.2, IZQ, { y: 1.7, h: 2.3, libre: 1 }); k.pon('lampadario', w0 + 0.45, 0.2, IZQ, {}); k.luz(w0 + 0.7, 1, 0.2, 0.4);
      k.pon('confesionario', w0 + 0.5, 3.75, IZQ, {}); k.pon('pila', w1 - 0.75, 5.6, 0, {}); k.pon('cepillo', w1 - 0.02, 3.4, DER, {});
      for (const q of [-1, 1]) k.pon('pila', cx + q * 1.75, z1 - 0.28, 0, { s: 0.55 });
      // vía crucis
      veces(12, (i) => { const izq = i < 6, z = izq ? 4.9 - i * 1.72 : -4.0 + (i - 6) * 1.72; if (izq && (Math.abs(z - 0.2) < 0.8 || Math.abs(z + 3.2) < 0.8)) return; if (!izq && (Math.abs(z - 0.2) < 0.9 || Math.abs(z + 3.2) < 0.9)) return; k.lam('viacrucis', 0.42, 0.5, izq ? w0 + 0.02 : w1 - 0.02, 2.2, z, izq ? IZQ : DER, { n: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i] }, { marco: madera(0x6B4228, 0.5) }); });
      // coro, encima de la entrada
      const yc = 5.75; k.te.box(madera(0x6B4228, 0.6), X * 2, 0.24, 2.5, cx, k.base + yc - 0.24, z1 - 1.25, { b: 0.01 }); veces(9, (i) => k.te.box(madera(0x5A3822, 0.6), 0.14, 0.2, 2.4, cx - X + 0.4 + i * (X * 2 - 0.8) / 8, k.base + yc - 0.42, z1 - 1.25, { b: 0 }));
      k.pon('barandilla', cx, z1 - 2.42, 0, { y: yc, w: X * 2 - 0.1, h: 0.95, m: madera(0x6B4228, 0.5), p: madera(0x6B4228, 0.5), libre: 1 }); for (const q of [-1, 1]) k.pon('columna', cx + q * 2.7, z1 - 2.3, 0, { h: yc - 0.42, r: 0.15 });
      k.pon('organo', cx + 2.55 * s, z1 - 0.6, ATRAS, { y: yc, w: 2.2, s: 0.86, libre: 1 });
      // luz: arañas y focos
      for (const z of [-3.2, 0.2, 3.6]) { k.pon('arana_iglesia', cx, z, 0, { alto: 11.2, h: 4.2, r: 0.75, libre: 1 }); k.luz(cx, 4.4, z, 2.6); } k.luz(cx, 3.6, -8.2, 2.2);
      // quién hay
      k.gente({ papel: 'cura', x: cx + 0.55, z: -7.55, giro: 0, hace: 'de pie' }); k.gente({ papel: 'vecina', sienta: [0.2, 3], hace: 'sentado' }); k.gente({ papel: 'vecina', sienta: [0.6, 3], hace: 'sentado' }); k.gente({ papel: 'vecino', sienta: [0.35, 4], hace: 'sentado' }); k.gente({ papel: 'vecina', x: w0 + 1.25, z: 0.2, giro: DER, hace: 'mira' });
      k.mira({ x: cx, y: 3, z: -9.6 });
    },
  };
};

// ---------------- Bar ----------------
const TAPAS = [['Solomillo al whisky', '3,50'], ['Carrillada en salsa', '3,80'], ['Migas con torreznos', '3,00'], ['Tortilla de patatas', '2,50'], ['Chacinas de la sierra', '6,00'], ['Aceitunas aliñadas', '1,20'], ['Café', '1,30']];
SITIOS.bar = () => ({
  base: 0.3, foco: [1.2, -2.9],
  salas: [{ id: 'bar', P: rect(-3.62, 3.62, -3.92, 1.52), h: 2.92, techo: 'vigas', eje: 'z', suelo: HIDRA2, pared: pintura(0xF3E3C2), zoc: [AZUL, 1.25], claro: 0.34 }],
  monta(k) {
    // la barra, con sus botellas detrás
    k.pon('barra', 0.95, -2.55, 0, { w: 4.7 }); k.pon('barra', -1.35 + 0.02, -3.28, IZQ + PI, { w: 1.2 }); k.pon('botellero_bar', 1.35, -3.9, 0, { w: 4.2 }); k.estorba(-1.2, 3.62, -3.92, -2.6);
    k.pon('cafetera_bar', 0.1, -3.68, 0, { y: 0.91, libre: 1 }); k.pon('grifo', 1.5, -2.6, 0, { y: 1.07, libre: 1 }); k.pon('vitrina_tapas', 2.55, -2.62, 0, { y: 1.07, w: 1.2, libre: 1 }); k.pon('copas', 0.75, -2.7, 0, { y: 1.07, libre: 1 }); k.pon('servilletero', -0.4, -2.45, 0, { y: 1.07, libre: 1 }); k.pon('servilletero', 1.85, -2.42, 0, { y: 1.07, libre: 1 }); k.pon('tapa_mesa', 0.35, -2.42, 0.6, { y: 1.07, libre: 1 });
    k.pon('jamones', 1.4, -2.75, 0, { y: 2.72, w: 3.2, libre: 1 }); k.pon('ristra', -1.15, -2.35, 0, { y: 1.75, libre: 1 });
    for (const x of [-0.35, 0.6, 1.9, 2.85]) { k.pon('taburete_bar', x, -1.92, 0, {}); k.asiento({ x, z: -1.92, y: 0.8, giro: ATRAS, alto: 1 }); }
    // mesas
    const mesa = (x, z, n, a, q) => { k.pon('velador_bar', x, z, 0, { k: a, puesta: q }); veces(n, (i) => { const g = a + (i * 2 * PI) / n, u = x + Math.sin(g) * 0.62, v = z + Math.cos(g) * 0.62; k.pon('silla_bar', u, v, g + PI, {}); k.asiento({ x: u, z: v, y: 0.475, giro: g + PI, mesa: 1 }); }); };
    mesa(0.35, 0.55, 2, IZQ, 1); mesa(2.55, 0.55, 3, 0.5, 1); mesa(-2.75, -1.35, 2, 0, 1);
    k.pon('tonel', 3.2, -1.0, 0, { r: 0.28, h: 0.95, puesta: 2 });
    // paredes
    k.lam('pizarra', 0.95, 1.25, -3.6, 1.95, -0.1, IZQ, { titulo: 'Tapas', filas: TAPAS }, { det: 2.6 }); k.lam('carteltoros', 0.5, 0.75, 3.6, 1.9, -0.2, DER, {}, { det: 2 }); k.lam('rotulo', 0.95, 0.24, 3.6, 2.5, -1.35, DER, { txt: 'HOY NO SE FÍA', fondo: 0x7B2430 }, {}); k.lam('lienzo', 0.7, 0.5, -3.6, 1.95, -2.7, IZQ, { k: 1 }); k.pon('reloj_pared', 3.58, 0.75, DER, { y: 1.6, libre: 1 });
    k.pon('tele_bar', -3.0, -3.84, 0.28, { y: 2.55, libre: 1 }); k.lam('partido', 0.94, 0.54, -2.985, 2.55, -3.79, 0.28, {}, { marco: 0, luz: 1, det: 2 }); k.luz(-2.9, 2.3, -3.4, 0.25);
    k.pon((c) => { c.box(madera(0x5E3822, 0.5), 0.84, 2.1, 0.05, 0, 0, 0.02, { b: 0.01 }); c.box(madera(0x6B4228, 0.45), 0.98, 2.18, 0.03, 0, 0, 0.012, { b: 0.01 }); c.esf(M.laton, 0.03, 0.32, 1, 0.07, { seg: 8, n: 5 }); }, -2.2, -3.92, 0, { libre: 1 }); k.lam('rotulo', 0.5, 0.14, -2.2, 2.32, -3.89, 0, { txt: 'ASEOS', fondo: 0xF7F3EA, tinta: 0x2F5E46, filo: 0x2F5E46 }, { marco: 0, det: 2 });
    k.pon('aspidistra', 3.2, 1.15, 0, { libre: 1 }); k.pon('ventilador', 1.2, -0.7, 0, { y: 2.9, libre: 1 });
    for (const x of [-0.2, 1.2, 2.6]) farol(k, x, -2.5, 2.9, 0.75, { cuelga: 0.72 }); farol(k, 0.35, 0.5, 2.9, 0.7, { cuelga: 0.95 }); farol(k, 2.55, 0.5, 2.9, 0.7, { cuelga: 0.95 }); farol(k, -2.75, -1.35, 2.9, 0.7, { cuelga: 0.95 });
    k.gente({ papel: 'camarero', x: 0.75, z: -3.14, giro: 0, hace: 'atiende', dice: 'bar' }); k.gente({ papel: 'vecino', sienta: 3, hace: 'sentado' }); k.gente({ papel: 'vecino', x: 1.25, z: -1.95, giro: 2.9, hace: 'barra' }); k.gente({ papel: 'vecina', sienta: 6, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 7, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 9, hace: 'sentado' });
  },
});

// ---------------- Ultramarinos ----------------
const ROJOS = [0xB8433A, 0xE0B03C, 0x2F5E46, 0xF1EEE6, 0x3A4A6B, 0xC9713A, 0x7A2F3E, 0x5E8AA0];
// Estantería con los botes y paquetes pintados delante de cada balda
const estante = (k, x, z, g, w, a = {}) => { const h = a.h || 2.3, n = a.baldas || 5, p = a.p || 0.3; k.pon('estanteria', x, z, g, { w, h, baldas: n, p, m: a.m }); veces(n, (i) => { if (a.salta && a.salta.includes(i)) return; const y = (h * i) / n + (i ? 0 : 0.086), f = p - 0.03, H = h / n - 0.07 - (i ? 0 : 0.06); k.lam(a.que || 'etiquetas', w - 0.1, H * 0.92, x + Math.sin(g) * f, y + (H * 0.92) / 2, z + Math.cos(g) * f, g, { n: Math.round((w * (a.densa || 8)) / Math.max(1, Math.round(w / 1.1))) * Math.max(1, Math.round(w / 1.1)), k: i * 2 + (a.k || 0), fondo: a.fondo ?? 0x3E2A1B, colores: a.colores || (a.que ? null : ROJOS), ...a.datos }, { marco: 0, det: 1.7 }); }); };
SITIOS.tienda = () => ({
  base: 0.3, foco: [0.7, -2.6],
  salas: [{ id: 'tienda', P: rect(-3.62, 3.62, -3.92, 1.52), h: 3.05, techo: 'moldura', suelo: HIDRA, pared: pintura(0xEFE6CF), claro: 0.36, zoc: [pintura(0x7E9A84), 1.05], filo: M.verde }],
  monta(k) {
    estante(k, -0.55, -3.92, 0, 3.3, { k: 1 }); estante(k, 2.35, -3.92, 0, 2.3, { k: 4, salta: [3] }); k.pon('balda', 2.35, -3.74, 0, { y: 1.38, w: 2.1, que: 'loza', p: 0.05, libre: 1 }); estante(k, 3.62, -1.7, DER, 2.6, { k: 7, baldas: 5 });
    k.pon('mostrador', 0.1, -2.35, 0, { w: 4.0 }); k.pon('vitrina_frio', 2.95, -2.35 + 0.05, 0, { w: 1.3, que: 'queso' }); k.estorba(-1.9, 3.62, -3.92, -2.35);
    k.pon('registradora', -1.35, -2.4, 0, { y: 0.915, libre: 1 }); k.pon('balanza', 0.95, -2.4, 0, { y: 0.915, libre: 1 }); for (let i = 0; i < 4; i++) k.pon((c) => { const m = mat(0xDCE8E6, 'liso', 0.06); c.torno(m, [[0, 0], [0.085, 0], [0.09, 0.02], [0.09, 0.17], [0.06, 0.2], [0, 0.2]], 0, 0, 0, { seg: 12 }); c.cil(mat([0xC8402E, 0xE9B53A, 0x7FA84E, 0xE07A8E][i], 'cal', 0.6), 0.092, 0.092, 0.12, 0, 0.01, 0, { seg: 12, b: 0 }); c.torno(M.laton, [[0.066, 0], [0.066, 0.03], [0, 0.04]], 0, 0.2, 0, { seg: 12 }); }, -0.7 + i * 0.26, -2.22, 0, { y: 0.915, libre: 1 }); k.pon('cesta', 0.45, -2.4, 0.4, { y: 0.915, que: 'pan', s: 0.85, libre: 1 });
    k.pon('jamones', -2.55, -3.1, 0, { y: 2.9, w: 1.5, libre: 1 }); k.pon('embutido', 1.3, -3.1, 0, { y: 2.9, w: 1.4, libre: 1 });
    // género en el suelo
    const g = [[0xE8DCC0, 'Garbanzos'], [0x8A5A3A, 'Lentejas'], [0xF1ECE0, 'Arroz'], [0xB5553F, 'Alubias']]; g.forEach(([c, n], i) => { const x = -3.28, z = -3.45 + i * 0.6; k.pon('saco', x, z, 0, { g: c, pala: i % 2 === 0, h: 0.52 }); k.lam('papel', 0.26, 0.13, x + 0.26, 0.5, z, IZQ, { txt: n, tinta: 0x33302C }, { marco: 0, det: 2.2 }); });
    k.pon('tinaja', -3.2, -0.75, 0, { s: 0.75 }); k.pon('caja_fruta', 1.75, 0.95, 0, { y: 0.42, f: 'naranja', w: 0.52, libre: 1 }); k.pon('caja_fruta', 2.35, 0.95, 0, { y: 0.42, f: 'limon', r: 0.034, libre: 1 }); k.pon('caja_fruta', 2.95, 0.95, 0, { y: 0.42, f: 'tomate', libre: 1 }); k.pon((c) => c.box(M.pino, 1.9, 0.42, 0.42, 0, 0, 0, { b: 0.01 }), 2.35, 0.95, 0, {});
    k.pon('cesta', 0.35, 1.05, 0, { asa: 1, que: 'pan' }); k.pon('cesta', 0.85, 1.12, 0.5, { asa: 1 }); k.pon('escalera_mano', 1.35, -3.45, 0, { h: 2.4, libre: 1 });
    k.lam('rotulo', 2.2, 0.36, -0.55, 2.62, -3.6, 0, { txt: 'ULTRAMARINOS FINOS', fondo: 0x2F5E46 }, { det: 1.8 }); k.lam('pizarra', 0.7, 0.95, -3.6, 1.95, 0.55, IZQ, { titulo: 'Del día', filas: [['Queso de cabra', '11,90'], ['Chorizo', '9,50'], ['Miel de la sierra', '7,00'], ['Aceite', '8,20'], ['Pan', '1,10']] }, { det: 2.4 }); k.lam('papel', 0.44, 0.6, 3.6, 1.95, 0.45, DER, { txt: ['SE HACEN', 'CESTAS', 'DE REGALO'], tinta: 0x2F5E46 }, { det: 1.8 }); k.pon('reloj_pared', -3.6, -2.3, IZQ, { y: 1.75, libre: 1 });
    farol(k, -0.8, -2.2, 3.03, 1, { cuelga: 0.75, m: mat(0xF1EEE6, 'liso', 0.3) }); farol(k, 1.4, -2.2, 3.03, 1, { cuelga: 0.75, m: mat(0xF1EEE6, 'liso', 0.3) }); farol(k, -0.2, 0.2, 3.03, 1, { cuelga: 0.6, m: mat(0xF1EEE6, 'liso', 0.3) });
    k.gente({ papel: 'tendera', x: 0.1, z: -2.98, giro: 0, hace: 'atiende', dice: 'tienda' }); k.gente({ papel: 'vecina', x: -0.35, z: -1.55, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'vecino', x: 1.75, z: 0.2, giro: 0.2, hace: 'mira' });
  },
});

// ---------------- Plaza de abastos ----------------
SITIOS.abastos = () => {
  const blanco = mat(0xF4F1E8, 'azulejo2', 0.3), rejo = mat(0xB0623E, 'liso', 0.5), Z = [-5.05, -1.7, 1.65], arco = (a, b, x, n) => Z.map((z) => ({ a, b, x, z, n, ancho: 2.5, alto: 3.25, arco: 1.25, mat: CAL }));
  return {
    base: 0.3, grueso: 1.2, foco: [-0.8, -2.4], llega: 1.5,
    salas: [
      { id: 'nave', P: rect(-3.9, 3.9, -6.72, 3.32), h: 6.6, techo: 'par', sube: 2.1, cada: 3.3, mTecho: mat(0xE9D9BC, 'tarima', 0.7), suelo: LOSA, pared: CAL, zoc: [mat(0xE8C98A, 'cal', 0.8), 1.2], filo: rejo, claro: 0.5 },
      { id: 'izq', P: rect(-8.72, -4.35, -6.72, 3.32), h: 3.6, techo: 'vigas', eje: 'x', cada: 1.1, suelo: LOSA, pared: CAL, claro: 0.42, zoc: [blanco, 1.9], filo: rejo },
      { id: 'der', P: rect(4.35, 8.72, -6.72, 3.32), h: 3.6, techo: 'vigas', eje: 'x', cada: 1.1, suelo: LOSA, pared: CAL, claro: 0.42, zoc: [blanco, 1.9], filo: rejo },
    ],
    pasos: [...arco('nave', 'izq', -4.12, [-1, 0]), ...arco('nave', 'der', 4.12, [1, 0])],
    monta(k) {
      // puestos de los lados: mostrador hacia la nave, con quien atiende detrás
      const P = [['izq', 0, 'CARNICERÍA', 0x7B2430, 'carne'], ['izq', 1, 'CHACINAS DE LA SIERRA', 0x8A4B2A, 'queso'], ['izq', 2, 'PANADERÍA', 0x9C683E, 'pan'], ['der', 0, 'PESCADERÍA', 0x2B5C86, 'pescado'], ['der', 1, 'ACEITUNAS Y ENCURTIDOS', 0x55703A, 'tarro'], ['der', 2, 'DULCES', 0xA04A68, 'dulce']];
      for (const [sala, i, txt, c, que] of P) { const q = sala === 'izq' ? -1 : 1, x = q * 6.75, z = Z[i], g = -q * PI / 2, atr = q * 8.7; k.pon('vitrina_frio', x, z, g, { w: 2.5, que }); k.estorba(Math.min(x, atr), Math.max(x, atr), z - 1.5, z + 1.5); k.pon('toldo_puesto', q * 7.1, z, g, { y: 2.62, w: 2.8, d: 0.85, c, libre: 1 }); k.lam('rotulo', 2.5, 0.34, q * 7.02, 2.85, z, g, { txt, fondo: c }, { marco: 0, det: 1.8 }); k.pon((T) => { T.box(M.nogal, 2.6, 0.36, 0.03, 0, 2.67, 0, { b: 0 }); for (const s of [-1, 1]) T.box(M.forja, 0.05, 2.7, 0.05, s * 1.42, 0, 0.0, { b: 0 }); }, q * 7.05, z, g, { libre: 1 });
        k.pon('balanza', x + q * 0.05, z + 0.95, g, { y: 1.235, libre: 1, s: 0.85 }); if (que === 'carne') { k.pon('tajo', q * 8.3, z + 1.1, g, {}); k.pon((T) => { T.box(ACERO, 2.6, 0.04, 0.04, 0, 2.35, 0.12, { b: 0 }); }, atr, z, g, { libre: 1 }); veces(4, (j) => k.pon('canal', atr - q * 0.14, z - 1.05 + j * 0.62, g, { y: 2.34, libre: 1 })); } else if (que === 'queso') { k.pon('jamones', atr - q * 0.2, z, g, { y: 2.45, w: 2.5, libre: 1 }); k.pon('embutido', q * 7.25, z, g, { y: 2.6, w: 2.3, libre: 1 }); } else if (que === 'pan' || que === 'dulce' || que === 'tarro') veces(2, (j) => k.pon('balda', atr - q * 0.16, z, g, { y: 1.15 + j * 0.55, w: 2.3, que, k: j * 3, libre: 1 })); else k.lam('pizarra', 1.0, 0.8, atr, 1.6, z, g, { titulo: 'Fresco de Huelva', filas: [['Boquerones', '6,90'], ['Chocos', '9,80'], ['Pijotas', '8,50']] }, { det: 2 });
        k.luz(q * 7.4, 2.5, z, 1); k.pon((T) => { T.torno(mat(0xF1EEE6, 'liso', 0.3), [[0.02, 0], [0.12, -0.06], [0.16, -0.13], [0.155, -0.13], [0.1, -0.06]], 0, 0, 0, { seg: 14 }); T.esf(M.bombilla, 0.05, 0, -0.1, 0, { n: 5, seg: 8 }); T.cil(M.negra, 0.005, 0.005, 0.85, 0, 0, 0, { seg: 4, b: 0 }); }, q * 6.6, z, 0, { y: 2.75, libre: 1 });
        k.gente({ papel: ['carnicero', 'chacinera', 'panadera', 'pescadero', 'aceitunera', 'dulcera'][P.findIndex((p) => p[2] === txt)], x: q * 7.55, z: z - 0.15, giro: g, hace: 'atiende', dice: 'mercado', nivel: i === 1 ? 0 : 1 }); }
      // frutas y flores en medio
      k.pon('puesto_fruta', 0, -1.12, 0, { w: 2.8, f: ['tomate', 'pimiento', 'patata', 'berenjena', 'naranja', 'limon', 'manzana', 'cebolla'] }); k.pon('puesto_fruta', 0, -2.45, ATRAS, { w: 2.8, f: ['calabacin', 'ajo', 'cebolla', 'tomate', 'granada', 'pera', 'uva', 'naranja'] }); k.estorba(-1.4, 1.4, -2.1, -1.45);
      k.pon((T) => { for (const x of [-1.42, 1.42]) T.cil(M.forja, 0.025, 0.025, 2.5, x, 0, 0, { seg: 8, b: 0 }); T.box(M.forja, 2.9, 0.04, 0.04, 0, 2.48, 0, { b: 0 }); }, 0, -1.78, 0, { libre: 1 }); for (const [z, g] of [[-1.78, 0], [-1.78, ATRAS]]) { k.pon('toldo_puesto', 0, z, g, { y: 2.5, w: 2.9, d: 1.2, c: 0x1F6B45, libre: 1 }); k.lam('rotulo', 2.4, 0.3, 0, 2.68, z + Math.cos(g) * 0.03, g, { txt: 'FRUTAS DE LA HUERTA', fondo: 0x1F6B45 }, { marco: 0, det: 1.8 }); }
      veces(6, (i) => k.pon('cubo_flores', -3.3 + (i % 3) * 0.42, 2.85 - Math.floor(i / 3) * 0.45, i, { c: [[0xC9333C, 0xE8A0B0], [0xF1EEE6, 0xE0B03C], [0xDB6E92, 0x8A5AA0]][i % 3] })); k.lam('rotulo', 1.2, 0.26, -2.9, 1.75, 3.31, ATRAS, { txt: 'FLORES', fondo: 0xA04A68 }, { det: 1.8 });
      k.pon('puesto_fruta', 0, -5.35, 0, { w: 2.4, f: ['patata', 'cebolla', 'ajo', 'pimiento', 'tomate', 'limon'], m: M.pino }); k.pon('saco', -1.6, -5.4, 0, { g: 0x8A5A3A }); k.pon('saco', 1.65, -5.35, 0, { g: 0xE8DCC0, pala: 1 });
      // la nave
      k.pon('reloj_pared', 0, 3.3, ATRAS, { y: 4.4, s: 1.5, libre: 1 }); k.lam('rotulo', 2.6, 0.42, 0, 5.3, -6.7, 0, { txt: 'PLAZA DE ABASTOS', fondo: 0xB0623E }, {}); for (const z of [-4.9, -1.78, 1.6]) { k.pon('lampara_bar', 0, z, 0, { alto: 6.6, h: 4.0, r: 0.3, b: 0.08, m: mat(0x2F5E46, 'liso', 0.3, 0.2), libre: 1 }); k.luz(0, 3.9, z, 2.2); }
      for (const [x, z, g] of [[-3.45, -3.4, IZQ], [3.45, -3.4, DER], [3.45, 0, DER]]) { k.pon('banco', x, z, g, { libre: 0 }); }
      k.gente({ papel: 'frutera', x: 1.9, z: -1.7, giro: 0.9, hace: 'atiende', dice: 'mercado' }); k.gente({ papel: 'vecina', x: 0.75, z: -0.1, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'vecino', x: -5.75, z: -1.9, giro: DER, hace: 'compra' }); k.gente({ papel: 'vecina', x: 5.75, z: -4.7, giro: IZQ, hace: 'compra' }); k.gente({ papel: 'vecina', x: -2.45, z: 1.6, giro: -0.6, hace: 'mira' });
    },
  };
};
void GENERO; void TARIMA; void HIDRA3; void CEMENTO; void BARRO;
export const farolito = farol, estanteCon = estante, paint = pintura, repite = veces;
