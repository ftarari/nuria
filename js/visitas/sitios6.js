// Lo que está al aire libre y tiene algo dentro: la capilla del cementerio, los vestuarios de la piscina, la caseta de feria y la ermita del campo. Mismas reglas que js/visitas/sitios.js.
import { mat, madera, M } from '../casa-taller.js';
import { ERMITA } from '../pueblo-datos.js';
import { conZocalo } from '../pueblo-ermita.js';
import { rect, CAL } from './obra.js';
import { SITIOS, HIDRA3, BARRO, DAMERO, AZUL2, farolito as farol, paint as pintura, repite as veces } from './sitios.js';
import { COSAS, ORO, PIEDRA, cruz } from './cosas.js';
import './cosas3.js';
import './cosas4.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, ROBLE = madera(0x6B4228, 0.5);
const silla = (k, que, x, z, g, y = 0.46, a = {}, mas = {}) => { k.pon(que, x, z, g, a); k.asiento({ x, z, y, giro: g, ...mas }); };

// ---------------- Cementerio: la capilla del fondo ----------------
SITIOS.cementerio = () => ({
  base: 0.12, titulo: 'En la capilla del cementerio', foco: [0, -8.4], llega: 1.2,
  salas: [{ id: 'capilla', P: rect(-1.56, 1.56, -8.56, -5.66), h: 2.95, techo: 'par', sube: 1.1, cada: 0.9, gViga: 0.1, suelo: BARRO, pared: CAL, zoc: [mat(0xD9A845, 'cal', 0.85), 0.95], filo: ROBLE, claro: 0.5 }],
  monta(k) {
    k.pon((c) => { c.box(PIEDRA, 1.5, 0.8, 0.5, 0, 0, 0.27, { b: 0.012 }); c.box(M.sabana, 1.56, 0.012, 0.56, 0, 0.8, 0.28, { b: 0 }); c.box(M.sabana, 1.56, 0.16, 0.01, 0, 0.65, 0.565, { b: 0 }); for (const s of [-1, 1]) for (const [x, h] of [[0.62, 0.2], [0.48, 0.28]]) COSAS.vela(c, { x: s * x, y: 0.812, z: 0.24, h }); }, 0, -8.55, 0);
    k.pon('cristo', 0, -8.55, 0, { y: 1.05, h: 1.75, libre: 1 }); for (const s of [-1, 1]) { k.pon('bancal_flores', s * 1.15, -8.2, 0, { n: 1, r: 0.2 }); k.lam('santo', 0.42, 0.62, s * 1.12, 1.85, -8.54, 0, { k: s > 0 ? 2 : 0 }, { marco: ORO, g: 0.03, det: 1.6 }); }
    k.luz(0, 1.4, -8.0, 0.8); for (const s of [-1, 1]) { k.pon('banco_iglesia', s * 0.98, -6.75, ATRAS, { w: 1.0 }); veces(2, (j) => k.asiento({ x: s * 0.98 + (j - 0.5) * 0.46, z: -6.77, y: 0.465, giro: ATRAS })); }
    k.pon('lampadario', -1.32, -7.65, IZQ, { s: 0.6 }); k.luz(-1.1, 0.9, -7.65, 0.3); k.pon((c) => { c.box(ROBLE, 0.5, 0.04, 0.3, 0, 0.82, 0.16, { b: 0.006 }); for (const x of [-0.2, 0.2]) c.box(ROBLE, 0.04, 0.82, 0.24, x, 0, 0.16, { b: 0 }); c.box(M.sabana, 0.26, 0.02, 0.2, 0, 0.862, 0.16, { b: 0.003 }); }, 1.55, -7.7, DER); // el libro de firmas
    farol(k, 0, -6.5, 3.6, 1.3, { cuelga: 0.75 }); k.lam('papel', 0.34, 0.46, -1.55, 1.75, -6.2, IZQ, { txt: ['ABIERTO', 'de 9 a 2', 'y de 4 a', 'puesta de sol'], tinta: 0x3A3A3A, filo: 1 }, { det: 1.7 });
    k.gente({ papel: 'abuela', sienta: [0.8, 0], hace: 'sentado', dice: 'camposanto' });
  },
});
SITIOS.cementerio.en = [0, -4.6]; // la puerta de la capilla, que no está en la calle

// ---------------- Piscina: vestuarios, tumbonas y el agua ----------------
const AZUL = 0x4F8FB0, VASO = [-4.5, 8.9, -2.3, 4.7]; // x y z del agua
SITIOS.piscina = () => ({
  base: 0.2, titulo: 'En los vestuarios', foco: null, llega: 1.4, sueltas: 1, puerta: (h) => -h.o[0],
  salas: [[-1.3, 2.88, 'chicas', 0xD9788A, 'En el vestuario de mujeres'], [3.12, 7.3, 'chicos', 0x2F5E8A, 'En el vestuario de hombres']].map(([a, b, id, c, titulo]) => ({ id, titulo, P: rect(a, b, -8.88, -5.92), h: 2.95, suelo: mat(0xD8D3C6, 'gres', 0.5), pared: CAL, zoc: [mat(0xDCE8EE, 'azulejo2', 0.28), 2.05], filo: mat(c, 'liso', 0.4), claro: 0.55 })),
  // Dentro del agua se pisa el fondo: baja desde el bordillo hasta donde cubre por el pecho
  aire: { caja: [-5, 9.4, -2.8, 5.2], alto: (x, z) => { const d = Math.min(x - VASO[0], VASO[1] - x, z - VASO[2], VASO[3] - z); return d < 0 ? null : 0.2 - Math.min(0.82, 0.2 + d * 0.75); } },
  monta(k) {
    for (const [x0, s, c, c2] of [[0.79, 1, 0xE7A9B4, 0xF0C4CC], [5.21, 1, 0x7FA9C8, 0x9CC0DA]]) {
      k.pon('taquillas', x0 - 1.15 * s, -8.87, 0, { n: 5, c, c2 }); k.pon('ducha', x0 + 0.64, -8.87, 0, {}); k.pon('ducha', x0 + 1.58, -8.87, 0, {}); k.pon('banco_vestuario', x0 - 2.08, -7.05, IZQ, { w: 1.7 }); veces(3, (i) => k.asiento({ x: x0 - 1.86, z: -7.6 + i * 0.55, y: 0.47, giro: IZQ }));
      k.pon('lavabo_med', x0 + 2.08, -7.0, DER, {}); k.pon((q) => { q.box(M.aluminio || M.plata, 0.62, 0.72, 0.015, 0, 0, 0.012, { b: 0.004 }); q.box(mat(0xDCE9EC, 'liso', 0.05, 0.6), 0.58, 0.68, 0.006, 0, 0.02, 0.02, { b: 0 }); }, x0 + 2.08, -7.0, DER, { y: 1.3, libre: 1 });
      k.luz(x0, 2.6, -7.4, 1.8); k.te.box(mat(0xFFFFFF, 'liso', 0.4, 0, 0.8), 1.2, 0.05, 0.14, x0, k.base + 2.88, -7.4, { b: 0.01 });
    }
    k.pon('flotadores', 2.42, -6.32, 0, { s: 0.8 }); k.pon('flotadores', 4.45, -6.35, 0.4, { s: 0.8 }); k.lam('papel', 0.44, 0.6, 1.95, 1.75, -5.93, ATRAS, { txt: ['NORMAS', 'Ducha antes', 'de bañarse', 'No correr', 'No tirar', 'papeles'], tinta: 0x24507F, filo: 1 }, { det: 1.8 }); k.lam('papel', 0.44, 0.6, 4.2, 1.75, -5.93, ATRAS, { txt: ['HORARIO', 'De 12 a 9', 'Socorrista', 'todo el día'], tinta: 0x24507F, filo: 1 }, { det: 1.8 });
    k.pon((q) => { for (const z of [0, 0.62]) q.torno(mat([0xE0B03C, 0x3A86B8][z ? 1 : 0], 'tela', 0.95), [[0, 0], [0.16, 0], [0.18, 0.1], [0.14, 0.26], [0, 0.24]], 0, 0, z, { seg: 9 }); }, -0.98, -7.55, 0, { y: 0.46, libre: 1 });
    // tumbonas de fuera: en ellas se sienta quien pasea (las dibuja MODELS.piscina)
    for (const [x, z] of [[-9.0, -5.0], [-9.5, 1.0], [-8.8, 6.2], [0.2, 7.6], [6.0, 7.6]]) for (const s of [-1, 1]) k.asiento({ x: x + s * 1.1, z: z + 0.1, y: 0.3, giro: 0 });
    k.gente({ papel: 'vecina', sienta: 2, hace: 'sentado', dice: 'piscina' }); k.gente({ papel: 'nadadora', x: 1.2, z: 3.4, giro: 1.2, hace: 'charla', dice: 'piscina' }); k.gente({ papel: 'banistas', x: 2.2, z: 3.8, giro: -1.9, hace: 'charla', dice: 'piscina' }); k.gente({ papel: 'banista', x: -3.4, z: 0.4, giro: IZQ, hace: 'mira', fijo: 1, dice: 'piscina' }); k.gente({ papel: 'socorrista', x: -6.9, z: -2.9, giro: IZQ, hace: 'atiende', dice: 'socorrista' });
  },
});
SITIOS.piscina.en = [-2.5, -1.0];

// ---------------- Caseta de feria ----------------
SITIOS.caseta = (o) => ({
  base: 0.12, titulo: 'En la caseta', foco: [-1.6, -2.6], llega: 1.2, grueso: 1.0, mas: [{ x: 0, z: 2.8, w: 7.5, h: 2.9, sala: 'caseta' }],
  salas: [{ id: 'caseta', P: rect(-3.9, 3.9, -3.7, 2.72), h: 2.98, techo: 'par', eje: 'x', sube: 1.5, vigas: false, mTecho: mat(0xF6F0E2, 'tela', 0.95), suelo: madera(0xB98A5A, 0.7), pared: mat(0xF6F0E2, 'tela', 0.95), claro: 0.7, rodapie: 0 }],
  monta(k) {
    // lonas a rayas verdes y blancas, por las paredes y por el techo
    const V = mat(0x1F7A4E, 'tela', 0.95), y = k.base, L = Math.hypot(3.21, 1.5), an = Math.atan2(1.5, 3.21); veces(10, (i) => { const x = -3.7 + i * 0.82; k.te.box(V, 0.41, 3.0, 0.01, x, y, -3.69, { b: 0 }); for (const s of [-1, 1]) { k.te.push(x, y + 2.98 + 0.75 - 0.012, -0.49 + s * 1.605, 0, 1, s * an); k.te.box(V, 0.41, 0.008, L, 0, -0.004, 0, { b: 0 }); k.te.pop(); } }); veces(8, (i) => { for (const s of [-1, 1]) k.te.box(V, 0.01, 3.0, 0.4, s * 3.89, y, -3.45 + i * 0.8, { b: 0 }); });
    const T = madera(0x8A5A34, 0.6); k.te.box(T, 7.8, 0.09, 0.09, 0, y + 4.36, -0.49, { b: 0.01 }); for (const x of [-2.6, 2.6]) { k.te.box(T, 0.08, 0.08, 6.4, x, y + 2.96, -0.49, { b: 0.01 }); k.te.box(T, 0.08, 1.4, 0.08, x, y + 3.0, -0.49, { b: 0.01 }); }
    // la tapa del faldón, con sus picos
    veces(12, (i) => { const x = -3.58 + i * 0.65; k.te.push(x, y + 2.9, 2.6); k.te.tabla(i % 2 ? V : mat(0xF6F0E2, 'tela', 0.95), [[-0.325, 0], [0, -0.34], [0.325, 0]], 0.01, 0, 0, 0, { b: 0 }); k.te.pop(); });
    // el tablao, con quien baila, la guitarra y las palmas
    k.pon('tablao', -1.95, -2.35, 0, { w: 3.6, d: 2.3 }); k.lam('rotulo', 2.5, 0.42, -1.95, 2.35, -3.66, 0, { txt: (o.n || 'Los de siempre').toUpperCase(), fondo: 0x8E1F28, filo: 0xE8C86A }, { marco: 0, det: 1.6 }); for (const s of [-1, 1]) k.pon((c) => { c.torno(mat(s > 0 ? 0xB3202A : 0xE0A92F, 'tela', 0.9), [[0, 0], [0.3, 0.0], [0.2, 0.05], [0.02, 0.08], [0, 0.08]], 0, 0, 0, { rx: PI / 2, seg: 14 }); }, -1.95 + s * 1.65, -3.64, 0, { y: 2.32, libre: 1 });
    k.gente({ papel: 'flamenca', x: -2.85, z: -2.2, c: 0, e: 0, g0: IZQ, hace: 'baila', sube: 0.17 }); k.gente({ papel: 'flamenca', x: -2.85, z: -2.2, c: 0, e: 1, g0: IZQ, hace: 'baila', sube: 0.17 }); k.gente({ papel: 'flamenca', x: -1.1, z: -2.1, c: 1, e: 0, g0: 0.6, hace: 'baila', sube: 0.17 }); k.gente({ papel: 'corto', x: -1.1, z: -2.1, c: 1, e: 1, g0: 0.6, hace: 'baila', sube: 0.17 });
    silla(k, 'silla_feria', 0.42, -3.15, -0.35, 0.47); k.pon('guitarra', 0.33, -2.86, -0.35, { y: 0.86, libre: 1, s: 0.95 }); k.gente({ papel: 'corto', sienta: 0, hace: 'guitarra' }); k.gente({ papel: 'feriante', x: 0.3, z: -1.75, giro: -1.35, hace: 'palmas', f: 0.4 });
    // la barra
    k.pon('barra', 2.65, -2.05, 0, { w: 2.3, frente: mat(0xFFFFFF, 'azulejo', 0.35) }); k.estorba(1.45, 3.9, -3.7, -2.2); k.pon((c) => { c.box(T, 2.2, 0.9, 0.4, 0, 0, 0.21, { b: 0.01 }); c.box(M.marmol, 2.24, 0.04, 0.44, 0, 0.9, 0.22, { b: 0.006 }); for (const h of [1.35, 1.75]) c.box(T, 2.2, 0.03, 0.2, 0, h, 0.12, { b: 0.004 }); }, 2.65, -3.68, 0); k.pon('copas', 2.1, -2.1, 0, { y: 1.07, libre: 1 }); k.pon('vitrina_tapas', 2.95, -2.08, 0, { y: 1.07, w: 1.1, libre: 1 }); k.pon('tapa_mesa', 1.75, -1.95, 0.5, { y: 1.07, libre: 1, k: 1 }); k.pon('jamones', 2.65, -2.3, 0, { y: 2.6, w: 2.0, libre: 1 });
    k.pon((c) => { veces(9, (i) => c.torno(mat([0x2F5E3A, 0xD9B94A, 0x7B2430][i % 3], 'liso', 0.15), [[0, 0], [0.036, 0], [0.038, 0.17], [0.014, 0.23], [0.014, 0.29], [0, 0.29]], -0.95 + i * 0.235, 1.38, 0.12, { seg: 9 })); veces(8, (i) => c.torno(mat([0xE8CF7A, 0xF1EEE6][i % 2], 'liso', 0.1), [[0, 0], [0.045, 0], [0.05, 0.14], [0, 0.14]], -0.9 + i * 0.255, 1.78, 0.12, { seg: 9 })); veces(3, (i) => { c.torno(mat(0xDCEBEA, 'liso', 0.08), [[0, 0], [0.09, 0], [0.11, 0.12], [0.075, 0.24], [0.08, 0.28], [0, 0.26]], -0.7 + i * 0.36, 0.94, 0.2, { seg: 12 }); c.esf(mat(0x7FA04E, 'liso', 0.6), 0.035, -0.7 + i * 0.36, 1.2, 0.2, { seg: 6, n: 4 }); }); }, 2.65, -3.68, 0, { libre: 1 }); k.pon('grifo', 3.5, -2.1, 0, { y: 1.07, libre: 1 });
    k.lam('pizarra', 0.8, 1.05, 3.86, 1.85, -1.1, DER, { titulo: 'Caseta', filas: [['Rebujito', '6'], ['Fino', '2'], ['Tortilla', '4'], ['Jamón', '9'], ['Pescaíto', '7'], ['Caldito', '1,5']] }, { det: 2.2 }); k.gente({ papel: 'camarero', x: 2.4, z: -2.72, giro: 0, hace: 'atiende', dice: 'caseta' });
    // mesas con su manzanilla
    let n = 1; const quien = [], mesa = (x, z, g, c, L) => { k.pon('mesa_feria', x, z, 0, { c, g, k: n % 3 }); for (const [a, p] of L) { silla(k, 'silla_feria', x + Math.sin(a) * 0.68, z + Math.cos(a) * 0.68, a + PI, 0.47, { c }, { mesa: 1 }); if (p) quien.push([n, p]); n++; } }; mesa(-2.75, 0.85, 0.3, 0x2F7A56, [[0, null], [IZQ, 'feriante'], [ATRAS, 'feriantes'], [DER, 'feriante']]); mesa(2.7, 0.7, 1.2, 0xB3323A, [[IZQ, 'feriantes'], [DER, 'feriante'], [0, null]]); for (const [i, p] of quien) k.gente({ papel: p, sienta: i, hace: 'charla', dice: 'caseta' });
    k.pon('tonel', 0.15, 0.35, 0, { r: 0.28, h: 0.98, puesta: 2 }); k.gente({ papel: 'feriante', x: 0.75, z: 0.5, giro: -1.7, hace: 'charla', dice: 'caseta' }); k.gente({ papel: 'feriantes', x: -0.45, z: 0.15, giro: 1.3, hace: 'charla', dice: 'caseta' });
    // farolillos, bombillas y macetas
    veces(5, (i) => k.pon('farolillos', 0, -3.0 + i * 1.3, 0, { w: 7.6, y: 2.95, cae: 0.28, k: i, libre: 1 })); for (const [x, z] of [[-2, -1.8], [2, -2.2], [-2.4, 0.8], [2.4, 0.8], [0, -0.4]]) k.luz(x, 2.7, z, 1.0); k.pon('bancal_flores', -3.55, 2.25, 0, { n: 1, r: 0.24 }); k.pon('bancal_flores', 3.55, 2.25, 0, { n: 1, r: 0.24 }); k.mira({ x: -1.9, y: 1.2, z: -0.7, giro: ATRAS });
  },
});
void HIDRA3; void farol; void pintura;

// ---------------- La ermita del campo: la nave, la capilla mayor con su cúpula y el camarín de la Virgen ----------------
const VERDE = mat(0x2F5E46, 'cal', 0.85), CREMA = mat(0xF6ECD6, 'cal', 0.95), CELESTE = mat(0xA9C4D8, 'cal', 0.9), LUMI = (c, g) => mat(c, 'liso', 1, 0, g);
// El retablo, con el hueco por el que se ve a la Virgen en su camarín. De ancho w y con el hueco de a × h desde y
function retabloAbierto(c, { w = 5, a = 2, y = 2.35, h = 2.7 } = {}) {
  const f = mat(0x2F5E46, 'liso', 0.45), n = 14, r = a / 2, L = (w - a) / 2, top = y + h + 0.25; c.box(ORO, w + 0.1, 0.95, 0.5, 0, 0, 0.25, { b: 0.02 }); veces(3, (i) => c.box(f, w / 3 - 0.36, 0.55, 0.03, (i - 1) * (w / 3), 0.2, 0.505, { b: 0.01 })); c.box(ORO, w + 0.24, 0.1, 0.6, 0, 0.95, 0.3, { b: 0.02 }); c.box(f, a + 0.02, y - 1.05, 0.14, 0, 1.05, 0.09, { b: 0 }); c.box(ORO, a + 0.2, 0.09, 0.42, 0, y - 0.09, 0.21, { b: 0.015 });
  for (const s of [-1, 1]) { c.box(f, L, top - 1.05, 0.14, s * (r + L / 2), 1.05, 0.09, { b: 0 }); for (const [x, k] of [[r + 0.17, 0.1], [w / 2 - 0.17, 0.1]]) { c.box(ORO, 0.32, 0.22, 0.32, s * x, 1.05, 0.26, { b: 0.01 }); c.torno(ORO, [[k, 0], [k * 1.15, 0.05], [k * 0.9, 0.12], [k * 1.12, 0.5], [k * 0.8, 1.0], [k * 1.1, 1.6], [k * 0.78, 2.3], [k * 0.95, top - 1.75], [k * 1.5, top - 1.6], [k * 1.6, top - 1.5]], s * x, 1.27, 0.26, { seg: 14 }); veces(7, (i) => { const g = i * 1.25; c.torno(ORO, [[0, -0.05], [0.04, 0], [0, 0.05]], s * x + Math.sin(g) * k * 1.05, 1.5 + i * 0.36, 0.26 + Math.cos(g) * k * 1.05, { seg: 6 }); }); } }
  // el arco del hueco, con su moldura
  const A = Array.from({ length: n + 1 }, (_, i) => { const g = PI - (i / n) * PI; return [Math.cos(g) * r, y + h - r + Math.sin(g) * r]; }); c.tabla(f, [[-r, top], ...A, [r, top]], 0.14, 0, 0, 0.09); c.tubo(ORO, [[-r, y, 0.18], ...A.map(([u, v]) => [u, v, 0.18]), [r, y, 0.18]], 0.055, { n: 40, seg: 7 });
  c.box(ORO, w + 0.2, 0.12, 0.56, 0, top, 0.28, { b: 0.02 }); c.box(ORO, w + 0.36, 0.09, 0.66, 0, top + 0.12, 0.33, { b: 0.02 }); const Y = top + 0.21; c.box(ORO, 1.7, 1.35, 0.2, 0, Y, 0.12, { b: 0.02 }); c.tabla(ORO, [[-0.95, 0], [0.95, 0], [0, 0.42]], 0.24, 0, Y + 1.35, 0.13); cruz(c, ORO, 0, Y + 1.72, 0.13, 0.4);
  for (const s of [-1, 1]) { const V = [[0, 0], [1.35, 0], [1.1, 0.16], [0.6, 0.34], [0.3, 0.75], [0, 1.0]].map(([u, v]) => [s * u, v]); c.tabla(ORO, s > 0 ? V : V.reverse(), 0.12, s * 0.85, Y, 0.1); c.torno(ORO, [[0.05, 0], [0.12, 0.1], [0.05, 0.24], [0.09, 0.32], [0, 0.42]], s * (w / 2 - 0.12), Y, 0.28, { seg: 10 }); }
}
SITIOS[ERMITA] = () => ({
  base: 0.18, grueso: 1.75, titulo: 'En la ermita', foco: [0, -14], llega: 2.4, modelo: conZocalo, aire: { caja: [-2, 2, 3.75, 4.75], alto: (x, z) => (Math.abs(x) > 1.9 || z < 3.75 || z > 4.75 ? null : 0.18) },
  salas: [
    { id: 'nave', P: rect(-4.28, 4.28, -7.05, 3.1), h: 4.35, techo: 'canon', sube: 1.4, arcos: [-5.3, -1.3, 2.4], mArco: VERDE, anchoArco: 0.34, suelo: BARRO, pared: CAL, zoc: [AZUL2, 1.2], filo: ROBLE, claro: 0.45 },
    { id: 'mayor', P: rect(-3.5, 3.5, -14.4, -7.4), h: 3.7, techo: 'cupula', r: 2.7, tambor: 1.5, domo: 2.3, costillas: 8, mArco: VERDE, mDomo: CELESTE, suelo: DAMERO, pared: CREMA, zoc: [AZUL2, 1.2], filo: ORO, claro: 0.5 },
    { id: 'camarin', P: rect(-2.42, 2.42, -18.85, -14.75), h: 3.0, alza: 2.35, suelo: HIDRA3, pared: CELESTE, claro: 0.6, rodapie: 0 },
  ],
  pasos: [{ a: 'nave', b: 'mayor', x: 0, z: -7.225, n: [0, -1], ancho: 5.0, alto: 5.1, arco: 2.5, mat: VERDE }, { a: 'mayor', b: 'camarin', x: 0, z: -14.575, n: [0, -1], ancho: 1.96, alto: 2.68, arco: 0.98, mat: ORO, tapado: 1 }],
  monta(k) {
    // el altar y la Virgen, en alto, detrás del retablo
    k.pon((c) => retabloAbierto(c, { w: 5.2, a: 2.0, y: 2.33, h: 2.72 }), 0, -14.38, 0); k.lam('santo', 1.3, 1.02, 0, 6.05, -14.14, 0, { k: 2 }, { marco: 0, det: 2 }); k.pon('altar', 0, -12.95, 0, { w: 2.2 }); k.pon('sagrario', 0, -14.0, 0, { y: 1.05, s: 0.95, libre: 1 }); for (const s of [-1, 1]) { k.pon('bancal_flores', s * 0.98, -14.05, 0, { y: 1.05, n: 1, r: 0.2, libre: 1 }); k.pon('bancal_flores', s * 1.75, -13.1, 0, { n: 2, r: 0.26 }); k.lam('santo', 0.95, 1.7, s * 1.8, 3.35, -14.21, 0, { k: s > 0 ? 3 : 1 }, { marco: ORO, det: 2 }); }
    k.pon((c) => { c.torno(ORO, [[0.55, 0], [0.62, 0.05], [0.5, 0.12], [0.42, 0.3], [0.5, 0.42], [0.46, 0.5], [0, 0.5]], 0, 0, 0, { seg: 22 }); for (const s of [-1, 1]) { COSAS.vela(c, { x: s * 0.78, y: 0, z: 0.35, h: 0.55 }); COSAS.vela(c, { x: s * 0.98, y: 0, z: 0.1, h: 0.75 }); } }, 0, -15.75, 0, { libre: 1 }); k.pon('virgen', 0, -15.75, 0, { y: 0.5, s: 1.6, manto: 0x2F5E46, tunica: 0xF3EAD8, nino: 1, libre: 1 }); k.luz(0, 4.6, -15.3, 1.6); k.luz(0, 3.6, -17.4, 1.2);
    // bajo la cúpula
    const yt = k.base + 3.7 + Math.sqrt(2 * 12.25 - 2.7 * 2.7); veces(8, (i) => { const g = (i / 8) * 2 * PI; k.te.push(Math.sin(g) * 2.66, yt + 0.2, -10.9 + Math.cos(g) * 2.66, g + PI); k.te.box(ORO, 0.86, 1.16, 0.05, 0, -0.06, 0, { b: 0 }); k.te.box(LUMI(0xFFF4DA, 0.75), 0.68, 0.98, 0.03, 0, 0.03, 0.03, { b: 0 }); k.te.box(M.nogal, 0.03, 0.98, 0.02, 0, 0.03, 0.05, { b: 0 }); k.te.box(M.nogal, 0.68, 0.03, 0.02, 0, 0.5, 0.05, { b: 0 }); k.te.pop(); });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.te.push(a * 2.72, k.base + 5.95, -10.9 + b * 2.72, Math.atan2(-a, -b), 1, 0.42); k.te.torno(ORO, [[0.52, 0], [0.6, 0.03], [0.52, 0.07], [0.46, 0.03]], 0, 0, 0, { rx: PI / 2, seg: 22 }); k.te.torno(CELESTE, [[0, 0.02], [0.48, 0.02]], 0, 0, 0, { rx: PI / 2, seg: 22 }); cruz(k.te, ORO, 0, -0.24, 0.05, 0.48); k.te.pop(); }
    k.pon('arana_iglesia', 0, -10.9, 0, { alto: 11.6, h: 4.7, r: 0.8, libre: 1 }); k.luz(0, 4.6, -10.9, 2.6); k.pon('estandarte', -2.7, -13.6, 0.5, { c: 0x2F5E46 }); k.pon('estandarte', 2.7, -13.6, -0.5, { c: 0x7A2E2A }); k.pon('lampadario', -3.0, -9.6, IZQ, { s: 0.85 }); k.luz(-2.6, 1, -9.6, 0.4); k.pon('cepillo', 3.46, -9.4, DER, {}); k.pon('varas', 3.42, -11.0, DER, { n: 6 });
    // la nave: bancos, exvotos y viacrucis
    veces(6, (i) => { const z = -5.9 + i * 1.08; for (const q of [-1, 1]) { k.pon('banco_iglesia', q * 2.05, z, ATRAS, { w: 2.6 }); veces(4, (j) => k.asiento({ x: q * 2.05 - 1.3 + (2.6 * (j + 0.5)) / 4, z: z - 0.02, y: 0.465, giro: ATRAS })); } }); k.pon('estera', 0, -2.4, 0, { w: 1.1, d: 9.4, libre: 1 });
    veces(12, (i) => { const y = 2.55 - Math.floor(i / 4) * 0.42, z = -2.05 + (i % 4) * 0.46; k.lam(i % 3 === 1 ? 'papel' : 'lienzo', 0.32, 0.28, -4.26, y, z - 0.35, IZQ, i % 3 === 1 ? { txt: ['GRACIAS', 'por el favor', 'recibido'], tinta: 0x4A3A2A } : { k: i }, { det: 1.4, g: 0.02, marco: i % 4 ? M.nogal : ORO }); });
    veces(7, (i) => k.lam('viacrucis', 0.34, 0.42, 4.26, 2.05, -6.2 + i * 1.25, DER, { n: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i] }, { marco: ROBLE, g: 0.025 }));
    k.pon('pila', -1.55, 2.45, 0, { s: 0.8 }); k.pon('cuerdas', 1.35, 2.92, ATRAS, { h: 4.6, n: 1, libre: 1 }); k.pon('mesa_cast', 3.45, 2.2, DER, { s: 0.75 }); k.pon((c) => { veces(5, (i) => c.box(mat([0xF4EEDC, 0xC9DCE8, 0xF1D9B0][i % 3], 'liso', 0.7), 0.11, 0.004, 0.16, -0.3 + i * 0.15, 0, (i % 2) * 0.06, { b: 0 })); COSAS.vela(c, { x: 0.42, y: 0, z: 0, h: 0.2 }); }, 3.45, 2.2, DER, { y: 0.6, libre: 1 }); k.lam('papel', 0.5, 0.62, 4.26, 1.75, 2.2, DER, { txt: ['ROMERÍA', 'Salida', 'al amanecer', 'desde la', 'iglesia'], tinta: 0x2F5E46, filo: 1 }, { det: 1.8 });
    for (const z of [-3.6, 1.2]) farol(k, 0, z, 5.7, 1.5, { cuelga: 2.3 }); k.pon('pendon', -4.26, -4.2, IZQ, { y: 3.6, c: 0x2F5E46, w: 0.95, h: 1.5, libre: 1 }); k.pon('pendon', 4.26, -4.9, DER, { y: 3.9, c: 0x7A2E2A, w: 0.95, h: 1.4, libre: 1 });
    k.gente({ papel: 'abuela', sienta: [0.3, 1], hace: 'sentado', dice: 'romeria' }); k.gente({ papel: 'vecino', sienta: [0.55, 2], hace: 'sentado', dice: 'romeria' }); k.gente({ papel: 'vecina', x: -2.1, z: -9.4, giro: DER, hace: 'mira', dice: 'romeria' }); k.gente({ papel: 'nino', x: 0.9, z: -8.6, giro: ATRAS, hace: 'mira', dice: 'romeria' }); k.mira({ x: 0, y: 3.6, z: -14.6 });
  },
});
