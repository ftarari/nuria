// Los servicios del pueblo por dentro: ayuntamiento, colegio, escuela, centro de salud, biblioteca, estación, cuartel, residencia, bomberos,
// gasolinera, mercado, restaurante, supermercado y hotel. Mismas reglas que js/visitas/sitios.js.
import { mat, madera, M } from '../casa-taller.js';
import { rect, CAL, MARMOL } from './obra.js';
import { COSAS, ACERO } from './cosas.js';
import { SITIOS, DAMERO, HIDRA, HIDRA2, HIDRA3, TARIMA, LOSA, BARRO, AZUL, AZUL2, CEMENTO, farolito as farol, estanteCon as estante, paint as pintura, repite as veces } from './sitios.js';
import './cosas3.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, BLANCA = mat(0xF1EEE6, 'liso', 0.3), ALU = mat(0xC9CDD2, 'liso', 0.35, 0.4), TERRAZO = mat(0xDAD6CC, 'marmol', 0.35), VINILO = mat(0xBFD0CF, 'liso', 0.45);
const paso = (a, b, x, z, n, mas = {}) => ({ a, b, x, z, n, ancho: 1.2, alto: 2.35, cerco: M.nogal, ...mas });
// Lámpara de tubo o plafón, para sitios modernos
const plafon = (k, x, z, y, f = 1.1, w = 1.2) => { k.pon((c) => { c.box(BLANCA, w, 0.05, 0.2, 0, -0.06, 0, { b: 0 }); c.box(mat(0xFFF6E0, 'liso', 1, 0, 0.8), w - 0.06, 0.012, 0.15, 0, -0.07, 0, { b: 0 }); }, x, z, 0, { y, libre: 1 }); k.luz(x, y - 0.2, z, f); };
// Silla en la que se puede sentar cualquiera
const silla = (k, que, x, z, g, y = 0.46, a = {}, mas = {}) => { k.pon(que, x, z, g, a); k.asiento({ x, z, y, giro: g, ...mas }); };
const corro = (k, x, z, n, r, g0, f) => veces(n, (i) => { const g = g0 + (i * 2 * PI) / n; f(x + Math.sin(g) * r, z + Math.cos(g) * r, g + PI, i); });
const letrero = (k, txt, x, y, z, g, w = 1.3, a = {}) => k.lam('rotulo', w, 0.22, x, y, z, g, { txt, fondo: 0x7A4A2B, filo: 0xD9AE57, ...a }, { marco: 0, det: 2 });

// ---------------- Ayuntamiento: el zaguán, el salón de plenos y el despacho de la alcaldesa ----------------
SITIOS.ayuntamiento = () => ({
  base: 0.5, titulo: 'En el ayuntamiento', foco: [0, -4], llega: 2,
  aire: { caja: [-6.6, 6.6, 2.6, 5.45], alto: (x, z) => (Math.abs(x) > 6.6 || z < 2.82 || z > 5.45 || (Math.abs(z - 4.65) < 0.67 && Math.abs(x - Math.round(x / 3) * 3) < 0.67) ? null : z < 5.1 ? 0.5 : 0.3) }, // los soportales, entre los pilares
  salas: [
    { id: 'zaguan', P: rect(-2.3, 2.3, -5.87, 2.27), h: 3.5, techo: 'vigas', cada: 0.9, suelo: DAMERO, pared: CAL, zoc: [AZUL, 1.25], filo: M.nogal, claro: 0.42 },
    { id: 'plenos', titulo: 'En el salón de plenos', P: rect(-6.32, -2.5, -5.87, 2.27), h: 3.5, techo: 'moldura', suelo: TARIMA, pared: pintura(0xB98A86), zoc: [M.nogal, 1.0], filo: M.oscura, claro: 0.42 },
    { id: 'alcaldia', titulo: 'En el despacho de la alcaldesa', P: rect(2.5, 6.32, -5.87, 2.27), h: 3.5, techo: 'moldura', suelo: TARIMA, pared: pintura(0xDCE4D2), zoc: [M.nogal, 1.0], filo: M.oscura, claro: 0.42 },
  ],
  pasos: [paso('zaguan', 'plenos', -2.4, -0.6, [-1, 0], { alto: 2.6 }), paso('zaguan', 'alcaldia', 2.4, -0.6, [1, 0], { alto: 2.6 })],
  monta(k) {
    // zaguán: el registro al fondo
    k.pon('mostrador', 0, -3.9, 0, { w: 3.0 }); k.estorba(-2.3, 2.3, -5.87, -3.9); k.pon('ordenador', 0.8, -3.95, ATRAS, { y: 0.915, libre: 1, s: 0.9 }); k.pon('timbre', -0.2, -3.75, 0, { y: 0.92, libre: 1 }); k.pon('carpetas', -0.95, -3.9, 0.2, { y: 0.92, libre: 1 }); estante(k, -1.1, -5.87, 0, 2.2, { que: 'cajas', h: 2.3, densa: 6, datos: { ny: 1, cols: 12 }, colores: [0xD9B98A, 0xC9A05A, 0x9A6A3E, 0xE7D6B0] }); k.pon('archivador', 0.7, -5.55, 0, { libre: 1 }); k.pon('archivador', 1.2, -5.55, 0, { libre: 1 }); k.pon('archivador', 1.7, -5.55, 0, { libre: 1 });
    letrero(k, 'REGISTRO', 0, 2.75, -5.85, 0, 1.6); k.lam('escudo', 0.8, 1.05, 1.7, 2.35, -5.85, 0, { txt: 'GUADALCANAL' }, { det: 2 }); letrero(k, 'SALÓN DE PLENOS', -2.28, 2.95, -0.6, IZQ, 1.7); letrero(k, 'ALCALDÍA', 2.28, 2.95, -0.6, DER, 1.2);
    k.pon('banco', -1.98, 1.25, IZQ, { s: 0.92 }); k.pon('kentia', 1.8, 1.7, 0, { s: 0.95 }); k.lam('papel', 0.5, 0.66, 2.28, 1.95, 0.9, DER, { txt: ['BANDO', 'Se hace saber', 'que hay verbena'], tinta: 0x7B2430 }, { det: 1.8 }); k.lam('mapamural', 1.2, 0.86, -2.28, 1.95, -2.5, IZQ, { txt: 'TÉRMINO MUNICIPAL' }, { det: 2 }); k.pon('farol_techo', 0, 0.6, 0, { y: 3.35, libre: 1 }); k.luz(0, 2.7, 0.6, 1.3); farol(k, 0, -4.2, 3.4, 1.2, { cuelga: 0.9 });
    k.gente({ papel: 'oficina', x: -0.1, z: -4.45, giro: 0, hace: 'atiende', dice: 'oficina' }); k.gente({ papel: 'vecino', x: 1.05, z: -3.05, giro: ATRAS, hace: 'compra' });
    // salón de plenos
    k.pon('tarima', -4.41, -4.6, 0, { w: 3.7, d: 2.4, m: M.castano, libre: 1 }); k.pon('mesa_pleno', -4.41, -4.15, 0, { y: 0.16, w: 3.0, d: 0.75 }); veces(4, (i) => { const x = -5.55 + i * 0.76; k.pon('sillon_alcaldia', x, -4.95, 0, { y: 0.16, s: 0.92 }); k.pon('carpetas', x, -4.2, 0, { y: 0.94, n: 1, k: i, libre: 1 }); }); k.estorba(-6.32, -2.5, -5.87, -3.35);
    k.pon('bandera', -6.0, -5.5, 0, { y: 0.16 }); k.pon('bandera', -2.85, -5.5, 0, { y: 0.16, c: [0xB3262B, 0xE8B82E, 0xB3262B] }); k.lam('escudo', 0.95, 1.2, -4.41, 2.45, -5.85, 0, {}, { det: 2 }); k.pon('timbre', -4.4, -3.95, 0, { y: 0.94, libre: 1 });
    for (const [j, z] of [[0, -2.0], [1, -1.05], [2, -0.1], [3, 0.85]]) for (const x of [-5.85, -5.25, -4.2, -3.6]) { if (x > -3.8 && Math.abs(z + 0.6) < 0.7) continue; silla(k, 'silla_tapi', x, z, ATRAS, 0.47, { o: j }); } k.lam('lienzo', 1.3, 0.85, -6.3, 2.0, -1.2, IZQ, { k: 2 }, { det: 1.4 }); k.pon('arana', -4.41, -1.2, 0, { y: 3.47, libre: 1 }); k.luz(-4.41, 2.6, -1.2, 2.2); k.luz(-4.41, 2.6, -4, 1);
    k.gente({ papel: 'mayor', sienta: 1, hace: 'sentado' }); k.gente({ papel: 'vecina', sienta: 6, hace: 'sentado', nivel: 1 });
    // el despacho de la alcaldesa
    k.pon('mesa_alcaldia', 4.4, -4.05, 0, { w: 2.0 }); silla(k, 'sillon_alcaldia', 4.4, -4.85, 0, 0.5); k.pon('lampara_verde', 3.72, -3.95, 0, { y: 0.785, libre: 1, s: 1.15 }); k.luz(3.72, 1.2, -3.9, 0.4); k.pon('telefono', 5.1, -4.05, 0.3, { y: 0.785, libre: 1 }); k.pon('carpetas', 4.95, -3.8, 0.4, { y: 0.785, n: 3, libre: 1 }); k.pon((c) => { c.box(M.papel, 0.3, 0.006, 0.21, 0, 0, 0, { b: 0 }); c.cil(M.laton, 0.006, 0.006, 0.15, 0.12, 0.012, 0.02, { rz: PI / 2, ry: 0.5, seg: 6, b: 0, cen: 1 }); }, 4.4, -4.1, 0.05, { y: 0.788, libre: 1 }); k.pon('florero', 3.62, -3.72, 0, { y: 0.785, libre: 1, s: 0.8 });
    k.lam('rotulo', 0.62, 0.1, 4.4, 0.84, -3.62, 0, { txt: 'ALCALDESA', fondo: 0x7A4A2B, filo: 0xD9AE57 }, { marco: 0, det: 3, rx: 0 }); for (const x of [3.95, 4.95]) silla(k, 'silla_tapi', x, -3.0, ATRAS, 0.47); k.pon('bandera', 6.0, -5.5, 0, {}); k.pon('bandera', 2.85, -5.5, 0, { c: [0xB3262B, 0xE8B82E, 0xB3262B] }); k.lam('escudo', 0.9, 1.15, 4.4, 2.35, -5.85, 0, { txt: 'GUADALCANAL' }, { det: 2 });
    estante(k, 6.32, -2.6, DER, 2.4, { que: 'libros', h: 2.3, baldas: 6, k: 5 }); k.pon('orejero', 3.2, 1.45, 2.4, {}); k.asiento({ x: 3.25, z: 1.4, y: 0.46, giro: 2.4 }); k.pon('orejero', 5.6, 1.45, -2.4, {}); k.asiento({ x: 5.55, z: 1.4, y: 0.46, giro: -2.4 }); k.pon('velador', 4.4, 0.75, 0, {}); k.pon('florero', 4.4, 0.75, 0, { y: 0.7, libre: 1, c: [0x7A5A9A, 0xF1EEE6, 0xDB6E92] }); k.pon((c) => c.box(mat(0x8E2A33, 'tela', 0.95), 2.6, 0.012, 2.0, 0, 0.004, 0, { b: 0 }), 4.4, 0.9, 0, { libre: 1 }); k.pon('kentia', 5.75, -0.6, 0, { s: 0.9 }); k.pon('reloj_pared', 6.3, -0.75, DER, { y: 1.7, libre: 1 });
    k.lam('lienzo', 1.1, 0.75, 2.52, 2.05, -3.0, IZQ, { k: 3 }, { det: 1.4 }); k.pon('arana', 4.41, -0.9, 0, { y: 3.47, libre: 1 }); k.luz(4.41, 2.6, -0.9, 2); k.luz(4.41, 2.6, -4, 1.1); k.gente({ papel: 'oficinista', x: 3.0, z: -1.9, giro: 0.6, hace: 'atiende', dice: 'alcaldia' });
  },
});

// ---------------- Colegio ----------------
SITIOS.colegio = () => ({
  base: 0.3, grueso: 0.9, titulo: 'En el colegio', foco: [0, -7],
  salas: [
    { id: 'hall', P: rect(-2.05, 2.05, -8.72, -2.28), h: 3.3, suelo: TERRAZO, pared: pintura(0xF1EBD6), zoc: [mat(0xB0623E, 'cal', 0.8), 1.1], filo: M.pino, claro: 0.4 },
    { id: 'aula', titulo: 'En clase', P: rect(-10.72, -2.3, -8.72, -3.28), h: 3.3, suelo: TERRAZO, pared: pintura(0xEFE8CF), zoc: [mat(0x6F95AD, 'cal', 0.8), 1.0], filo: M.pino, mVentana: ALU, claro: 0.36 },
    { id: 'peques', titulo: 'Con los pequeños', P: rect(2.3, 10.72, -8.72, -3.28), h: 3.3, suelo: VINILO, pared: pintura(0xF4E3C0), zoc: [mat(0xE0B03C, 'cal', 0.8), 1.0], filo: M.pino, mVentana: ALU, claro: 0.36 },
  ],
  pasos: [paso('hall', 'aula', -2.17, -4.5, [-1, 0], { cerco: M.pino }), paso('hall', 'peques', 2.17, -4.5, [1, 0], { cerco: M.pino })],
  monta(k) {
    letrero(k, 'CUARTO', -2.03, 2.62, -4.5, IZQ, 1.0, { fondo: 0x3F6EA8 }); letrero(k, 'INFANTIL', 2.03, 2.62, -4.5, DER, 1.0, { fondo: 0xC9713A }); k.lam('mural', 2.6, 1.1, 0, 1.95, -8.7, 0, { n: 6, k: 2 }, { det: 1.6 }); k.pon('mochilas', -2.05, -6.7, IZQ, { n: 9 }); k.pon('mochilas', 2.05, -6.7, DER, { n: 9, k: 3 }); k.pon('banco', 0, -8.35, 0, { s: 0.9 }); k.pon('kentia', -1.5, -2.8, 0, { s: 0.8 }); k.lam('mapamural', 1.2, 0.86, -2.03, 2.15, -6.7, IZQ, {}, { det: 2 }); k.lam('horario', 0.9, 0.56, 2.03, 1.95, -3.05, DER, { titulo: 'RECREO', filas: [['9:00', 'Entrada', ''], ['11:30', 'Recreo', ''], ['14:00', 'Salida', '']] }, { det: 2 }); plafon(k, 0, -4, 3.58); plafon(k, 0, -7.2, 3.58);
    // aula de los mayores: el encerado, en la pared del pasillo; las ventanas quedan a los lados
    k.lam('encerado', 2.8, 1.15, -2.32, 1.8, -7.05, DER, { q: 'cuentas' }, { marco: M.pino, g: 0.06, det: 1.6 }); k.pon('mesa_of', -3.7, -8.0, DER, { m: M.pino, w: 1.2 }); k.pon('silla_of', -3.0, -8.0, DER, {}); k.pon('globo', -3.7, -8.35, 0, { y: 0.76, libre: 1 }); k.pon('pilas', -3.7, -7.8, DER, { y: 0.76, n: 2, w: 0.4, libre: 1 });
    for (const [i, x] of [-5.4, -6.9, -8.4, -9.9].entries()) for (const [j, z] of [-7.95, -6.7, -5.45, -4.2].entries()) { if (i === 0 && j === 3) continue; k.pon('pupitre_nuevo', x, z, IZQ, { k: i * 4 + j }); k.asiento({ x: x - 0.36, z, y: 0.41, giro: IZQ, mesa: 1 }); }
    veces(3, (i) => { k.lam('mural', 0.62, 0.85, -4.4 - i * 2, 1.95, -8.7, 0, { n: 1, k: i }, { det: 1.8 }); k.lam('mural', 0.62, 0.85, -4.4 - i * 2, 1.95, -3.3, ATRAS, { n: 1, k: i + 4 }, { det: 1.8 }); }); k.pon('reloj_cocina', -2.32, -5.45, DER, { y: 2.55, libre: 1 }); for (const x of [-8.8, -6.4, -4]) plafon(k, x, -6, 3.58, 1.2);
    k.gente({ papel: 'maestra', x: -3.35, z: -6.4, giro: DER, hace: 'atiende', dice: 'escuela' }); [0, 1, 2, 3, 4, 6, 7, 9, 12].forEach((s, i) => k.gente({ papel: 'nino', sienta: s, hace: 'sentado', dice: 'escuela', nivel: i > 5 ? 1 : 0 }));
    // aula de los pequeños
    for (const [i, [x, z]] of [[4.6, -7.3], [7.0, -7.3], [9.3, -7.0], [8.0, -4.6]].entries()) { k.pon('corro', x, z, i * 0.4, { n: 4, c: [0xF1D27A, 0x9CC7B0, 0xE9A98A, 0x9FC1DA][i] }); if (i < 3) corro(k, x, z, 4, 0.72, i * 0.4, (u, v, g) => k.asiento({ x: u, z: v, y: 0.31, giro: g, mesa: 1 })); }
    k.pon((c) => { c.box(mat(0x3F9A5F, 'tela', 0.95), 2.4, 0.03, 1.5, 0, 0, 0, { b: 0 }); for (const [x, z, w, C] of [[-0.6, 0.2, 0.22, 0xB8433A], [-0.35, 0.25, 0.22, 0xE0B03C], [-0.48, 0.22, 0.2, 0x3A86B8]].slice(0, 2)) c.box(mat(C, 'liso', 0.5), w, w, w, x, 0.03, z, { b: 0.01 }); c.box(mat(0x3A86B8, 'liso', 0.5), 0.2, 0.2, 0.2, -0.48, 0.25, 0.22, { b: 0.01, ry: 0.3 }); c.esf(mat(0xE0583A, 'liso', 0.4), 0.14, 0.5, 0.17, -0.1, { seg: 14, n: 10 }); }, 5.0, -4.3, 0, { libre: 1 });
    estante(k, 10.72, -6.0, DER, 1.6, { que: 'libros', h: 0.9, baldas: 2, k: 12, m: M.pino, fondo: 0xC9A06A }); k.lam('encerado', 2.4, 1.05, 2.32, 1.65, -7.0, IZQ, { q: 'letras' }, { marco: M.pino, g: 0.05, det: 1.6 }); veces(3, (i) => { k.lam('mural', 0.62, 0.85, 4.4 + i * 2, 1.9, -8.7, 0, { n: 1, k: i + 8 }, { det: 1.8 }); k.lam('mural', 0.62, 0.85, 4.4 + i * 2, 1.9, -3.3, ATRAS, { n: 1, k: i + 12 }, { det: 1.8 }); }); for (const x of [4.2, 6.6, 9]) plafon(k, x, -6, 3.58, 1.2);
    k.gente({ papel: 'maestro', x: 8.1, z: -5.75, giro: ATRAS, hace: 'atiende', dice: 'escuela' }); [15, 17, 18, 20, 21, 23, 26].forEach((s, i) => k.gente({ papel: 'nino', sienta: s, hace: 'sentado', dice: 'escuela', nivel: i > 2 ? 1 : 0 }));
  },
});

// ---------------- La escuela antigua ----------------
SITIOS.escuela = () => ({
  base: 0.3, grueso: 1.7, titulo: 'En la escuela', foco: [-3, -5], llega: 1.8,
  salas: [{ id: 'escuela', P: rect(-6.02, 6.02, -6.62, -1.18), h: 4.9, techo: 'vigas', cada: 1.0, suelo: TARIMA, pared: CAL, zoc: [mat(0x2F5E46, 'cal', 0.8), 1.15], filo: M.nogal, claro: 0.4 }],
  monta(k) {
    k.pon('tarima', -5.1, -3.9, 0, { w: 1.8, d: 4.4, libre: 1 }); k.lam('encerado', 2.8, 1.25, -6.0, 2.05, -3.9, IZQ, { q: 'letras' }, { marco: M.nogal, g: 0.07, det: 1.7 }); k.pon('mesa_of', -4.95, -2.55, IZQ, { y: 0.16, m: M.nogal, w: 1.3 }); k.estorba(-6.02, -4.6, -3.3, -1.18); k.pon('silla_cast', -5.65, -2.55, IZQ, { y: 0.16 }); k.pon('globo', -4.95, -2.95, 0, { y: 0.92, libre: 1 }); k.pon('pilas', -4.9, -2.2, IZQ, { y: 0.92, n: 2, w: 0.4, libre: 1 });
    k.lam('mapamural', 1.6, 1.15, -4.3, 2.5, -6.6, 0, {}, { det: 2 }); k.pon('reloj_pared', -6.0, -5.9, IZQ, { y: 1.9, libre: 1 });
    let n = 0; for (const x of [-2.7, -1.35, 1.5, 2.85, 4.2]) for (const z of [-5.75, -4.35]) { if (Math.abs(x) < 1.2) continue; k.pon('pupitre', x, z, DER, { k: n++ }); for (const s of [-0.27, 0.27]) k.asiento({ x: x + 0.44, z: z + s, y: 0.42, giro: DER, mesa: 1 }); } for (const x of [2.85, 4.2]) { k.pon('pupitre', x, -2.9, DER, { k: n++ }); for (const s of [-0.27, 0.27]) k.asiento({ x: x + 0.44, z: -2.9 + s, y: 0.42, giro: DER, mesa: 1 }); }
    k.pon((c) => { c.cil(M.forja, 0.24, 0.24, 0.8, 0, 0.12, 0, { seg: 18 }); for (const g of [0, 2.1, 4.2]) c.cil(M.forja, 0.025, 0.02, 0.13, Math.cos(g) * 0.17, 0, Math.sin(g) * 0.17, { seg: 6, b: 0 }); c.cil(M.forja, 0.27, 0.27, 0.03, 0, 0.92, 0, { seg: 18 }); c.cil(M.forja, 0.07, 0.07, 3.95, 0, 0.95, 0, { seg: 12, b: 0 }); c.box(M.ascua, 0.16, 0.1, 0.01, 0, 0.35, 0.24, { b: 0 }); }, 0.05, -6.1, 0, {}); k.luz(0.05, 0.6, -5.7, 0.4);
    k.pon('arm_rust', 5.65, -5.3, DER, { libre: 0 }); k.lam('mural', 2.2, 1.0, 6.0, 2.3, -3.2, DER, { n: 5, k: 3 }, { det: 1.6 }); k.pon('mochilas', 6.02, -2.4, DER, { n: 6 }); k.lam('papel', 0.6, 0.8, 2.0, 2.3, -6.6, 0, { txt: ['ABECEDARIO', 'A B C D E', 'F G H I J'], tinta: 0x2F5E46 }, { det: 1.8 }); k.lam('viacrucis', 0.44, 0.56, 4.0, 2.4, -6.6, 0, { n: 0 }, { det: 1 });
    for (const x of [-3.5, 0, 3.5]) farol(k, x, -3.9, 5.15, 1.6, { cuelga: 1.9, m: mat(0x2F5E46, 'liso', 0.3) });
    k.gente({ papel: 'maestra', x: -4.0, z: -4.4, giro: 1.2, hace: 'atiende', dice: 'escuela' }); [0, 1, 2, 4, 6, 7, 9, 11, 13, 15, 18, 21].forEach((s, i) => k.gente({ papel: 'nino', sienta: s, hace: 'sentado', dice: 'escuela', nivel: i > 7 ? 1 : 0 }));
  },
});

// ---------------- Centro de salud ----------------
SITIOS.salud = () => ({
  base: 0.3, titulo: 'En el centro de salud', foco: [0.6, -0.6], acceso: (h) => (h.w > 3 ? { u: 0, w: 1.9, h: 2.45 } : null),
  salas: [
    { id: 'espera', P: rect(-8.52, 2.95, -2.5, 1.62), h: 3.25, suelo: TERRAZO, pared: pintura(0xF1F3EE), zoc: [mat(0x9CC3D6, 'cal', 0.7), 1.0], filo: ALU, mVentana: ALU, claro: 0.34 },
    { id: 'consulta', titulo: 'En la consulta', P: rect(-8.52, -3.1, -6.42, -2.7), h: 3.25, suelo: TERRAZO, pared: pintura(0xEEF3F0), zoc: [mat(0xBFD8CF, 'cal', 0.7), 1.0], filo: ALU, mVentana: ALU, claro: 0.36 },
    { id: 'curas', titulo: 'En la sala de curas', P: rect(-2.9, 2.95, -6.42, -2.7), h: 3.25, suelo: TERRAZO, pared: pintura(0xEEF3F0), zoc: [mat(0xBFD8CF, 'cal', 0.7), 1.0], filo: ALU, mVentana: ALU, claro: 0.36 },
    { id: 'rehab', titulo: 'En rehabilitación', P: rect(3.4, 8.52, -6.42, 0.42), h: 3.2, suelo: VINILO, pared: pintura(0xF3EFE2), zoc: [mat(0x9CC3D6, 'cal', 0.7), 1.0], filo: ALU, mVentana: ALU, claro: 0.36 },
  ],
  pasos: [paso('espera', 'consulta', -5.2, -2.6, [0, -1], { cerco: BLANCA }), paso('espera', 'curas', -1.2, -2.6, [0, -1], { cerco: BLANCA }), paso('espera', 'rehab', 3.18, -1.2, [1, 0], { cerco: BLANCA })],
  monta(k) {
    k.pon('mostrador', 1.0, -1.3, 0, { w: 2.2, m: BLANCA, panel: mat(0x9CC3D6, 'liso', 0.5) }); k.estorba(-0.15, 2.1, -2.5, -1.3); k.pon('ordenador', 1.35, -1.35, ATRAS, { y: 0.915, libre: 1, s: 0.9 }); k.pon('telefono', 0.35, -1.3, 0, { y: 0.915, libre: 1, m: BLANCA }); letrero(k, 'CITAS', 1.0, 2.6, -2.48, 0, 1.1, { fondo: 0x3F7FA6 }); letrero(k, 'CONSULTA', -5.2, 2.66, -2.48, 0, 1.3, { fondo: 0x3F7FA6 }); letrero(k, 'CURAS', -1.2, 2.66, -2.48, 0, 1.0, { fondo: 0x3F7FA6 }); letrero(k, 'REHABILITACIÓN', 2.93, 2.66, -1.2, DER, 1.6, { fondo: 0x3F7FA6 });
    k.pon('espera', -7.0, -2.2, 0, { n: 4, c: 0x3F7FA6 }); veces(4, (i) => k.asiento({ x: -7.0 + (i - 1.5) * 0.54, z: -2.18, y: 0.45, giro: 0 })); k.pon('espera', -7.0, 1.28, ATRAS, { n: 5, c: 0x3F7FA6 }); veces(5, (i) => k.asiento({ x: -7.0 + (i - 2) * 0.54, z: 1.26, y: 0.45, giro: ATRAS })); k.pon('revistas', -8.1, -0.4, 0, { y: 0.46, libre: 1 }); k.pon('baja', -8.1, -0.4, IZQ, { s: 0.8 }); k.pon('kentia', 2.35, 1.0, 0, {}); k.lam('papel', 0.6, 0.8, 1.9, 1.95, 1.6, ATRAS, { txt: ['BEBA', 'AGUA'], tinta: 0x3F7FA6 }, { det: 1.8 }); k.lam('papel', 0.6, 0.8, -3.4, 1.8, -2.48, 0, { txt: ['CAMINE', 'cada día'], tinta: 0x27A070 }, { det: 1.8 }); for (const x of [-7, -3, 0.8]) plafon(k, x, -0.4, 3.53);
    k.gente({ papel: 'oficina', x: 0.95, z: -1.95, giro: 0, hace: 'atiende', dice: 'salud' }); k.gente({ papel: 'abuela', sienta: 1, hace: 'sentado', dice: 'salud' }); k.gente({ papel: 'vecino', sienta: 6, hace: 'sentado' }); k.gente({ papel: 'vecina', x: 0.6, z: -0.5, giro: ATRAS, hace: 'compra' });
    // consulta
    k.pon('mesa_of', -7.3, -4.7, IZQ, { m: BLANCA, w: 1.5 }); k.pon('ordenador', -7.35, -5.1, DER, { y: 0.76, libre: 1 }); k.pon('silla_of', -8.05, -4.7, IZQ, {}); k.asiento({ x: -8.05, z: -4.7, y: 0.5, giro: IZQ }); for (const z of [-5.05, -4.35]) silla(k, 'silla_cast', -6.35, z, DER); k.pon('camilla_med', -4.15, -5.95, 0, {}); k.lam('optotipo', 0.6, 0.9, -3.12, 1.85, -4.4, DER, {}, { det: 2 }); k.pon('biombo_med', -4.2, -4.95, 0, { libre: 1 }); k.pon('lavabo_med', -8.5, -3.1, IZQ, {}); k.pon('vitrina_med', -3.12, -3.2, DER, { w: 0.8, libre: 1 }); plafon(k, -5.8, -4.6, 3.53, 1.3);
    k.gente({ papel: 'medica', sienta: 9, hace: 'sentado', dice: 'salud' }); k.gente({ papel: 'mayor', sienta: 10, hace: 'charla' });
    // curas
    k.pon('camilla_med', 1.4, -5.95, 0, {}); k.pon('gotero', 2.55, -5.6, 0, {}); k.pon('taburete_med', 0.6, -4.9, 0, {}); k.pon('vitrina_med', 2.95, -4.2, DER, { w: 1.4 }); k.pon('lavabo_med', -2.88, -3.6, IZQ, {}); k.pon('silla_ruedas', -2.2, -5.5, 0.6, {}); k.pon('bascula', -1.2, -6.1, 0, {}); k.lam('papel', 0.7, 0.9, -0.9 - 0.3, 1.95, -6.4, 0, { txt: ['LÁVESE', 'LAS MANOS'], tinta: 0x3F7FA6 }, { det: 1.8 }); plafon(k, 0, -4.6, 3.53, 1.3); k.gente({ papel: 'bata', x: 0.1, z: -4.6, giro: 0.4, hace: 'atiende', dice: 'salud' });
    // rehabilitación
    k.pon('barras_rehab', 6.6, -4.9, 0, { libre: 0 }); k.pon('camilla_med', 4.6, -0.6 + 0.5, 0, {}); k.pon('andador', 7.6, -2.6, -0.6, {}); k.pon('silla_ruedas', 8.0, -0.3, -2, {}); veces(3, (i) => k.pon((c) => c.esf(mat([0x3A86B8, 0xD9622B, 0x3F9A5F][i], 'liso', 0.35), [0.32, 0.26, 0.2][i], 0, [0.32, 0.26, 0.2][i], 0, { seg: 18, n: 12 }), 3.85, -4.3 - i * 0.62, 0, {})); k.pon('espejo_pie', 3.42 + 0.3, -2.6, IZQ, { libre: 1 }); for (const z of [-4.6, -1.4]) plafon(k, 6, z, 3.48, 1.2); k.gente({ papel: 'bata', x: 5.7, z: -2.7, giro: 0.5, hace: 'atiende', dice: 'salud' }); k.gente({ papel: 'mayor', x: 6.6, z: -3.9, giro: 0.2, hace: 'mira', dice: 'salud' });
  },
});

// ---------------- Biblioteca ----------------
SITIOS.biblioteca = () => ({
  base: 0.3, titulo: 'En la biblioteca', foco: [0, -2.6],
  salas: [{ id: 'biblioteca', P: rect(-5.72, 5.72, -3.92, 1.12), h: 4.9, techo: 'vigas', cada: 1.1, suelo: TARIMA, pared: pintura(0xEBDFC0), zoc: [M.nogal, 0.9], filo: M.oscura, claro: 0.4 }],
  monta(k) {
    for (const x of [-4.8, -2.88, -0.96, 0.96, 2.88, 4.8]) estante(k, x, -3.92, 0, 0.88, { que: 'libros', h: 3.2, baldas: 8, k: Math.round(x * 3) + 20 }); for (const s of [-1, 1]) { estante(k, s * 5.72, -3.3, s < 0 ? IZQ : DER, 1.05, { que: 'libros', h: 3.2, baldas: 8, k: 50 + s }); }
    // estanterías bajas en medio, por las dos caras
    for (const x of [-3.9, 3.9]) for (const s of [-1, 1]) estante(k, x + s * 0.001, -1.55, s > 0 ? IZQ : DER, 2.2, { que: 'libros', h: 1.35, baldas: 4, k: 60 + x * 2 + s });
    k.pon('mesa_lectura', -1.35, -1.6, 0, { w: 2.0, n: 2 }); k.pon('mesa_lectura', 1.35, -1.6, 0, { w: 2.0, n: 2, k: 4 }); for (const x of [-1.35, 1.35]) { k.luz(x, 1.25, -1.6, 0.7); for (const u of [-0.5, 0.5]) for (const s of [-1, 1]) silla(k, 'silla_cast', x + u, -1.6 + s * 0.78, s > 0 ? ATRAS : 0, 0.46, {}, { mesa: 1 }); }
    k.pon('mostrador', 3.6, 0.35, ATRAS, { w: 1.8 }); k.estorba(2.6, 5.72, 0.35, 1.12); k.pon('ordenador', 3.3, 0.35, 0, { y: 0.915, libre: 1, s: 0.85 }); k.pon('pilas', 4.0, 0.3, ATRAS, { y: 0.92, n: 3, w: 0.6, libre: 1 }); k.pon('carro_libros', 5.3, -0.6, IZQ, {}); k.pon('revistero', -5.72, -0.6, IZQ, { w: 1.4 }); k.pon('orejero', -4.4, 0.42, 2.6, {}); k.asiento({ x: -4.35, z: 0.37, y: 0.46, giro: 2.6 }); k.pon('globo', -2.0, 0.75, 0, { y: 0.78, libre: 1, s: 1.2 }); k.pon('mesilla_red', -2.0, 0.75, 0, {}); k.pon('escalera_mano', 1.92, -3.5, 0, { h: 2.6, libre: 1 }); k.lam('papel', 0.6, 0.36, 2.1, 1.75, 1.1, ATRAS, { txt: ['SILENCIO'], tinta: 0x7A4A2B }, { det: 2 });
    for (const x of [-3.2, 0, 3.2]) farol(k, x, -1.4, 5.15, 1.5, { cuelga: 1.8, m: M.laton });
    k.gente({ papel: 'maestra', x: 3.6, z: 0.8, giro: ATRAS, hace: 'atiende', dice: 'biblioteca' }); k.gente({ papel: 'mayor', sienta: 0, hace: 'sentado', dice: 'biblioteca' }); k.gente({ papel: 'vecina', sienta: 5, hace: 'sentado', dice: 'biblioteca' }); k.gente({ papel: 'nino', sienta: 7, hace: 'sentado', dice: 'biblioteca' }); k.gente({ papel: 'vecino', x: -2.0, z: -3.2, giro: ATRAS, hace: 'mira', dice: 'biblioteca', nivel: 1 }); k.mira({ x: 2.0, z: -3.1, giro: ATRAS });
  },
});

// ---------------- Estación ----------------
SITIOS.estacion = () => ({
  base: 0.3, titulo: 'En la estación', foco: [-4, -5], puerta: (h) => h.o[2] + h.w * 3,
  salas: [
    { id: 'vestibulo', P: rect(-5.82, -2.18, -6.62, -1.78), h: 4.3, techo: 'vigas', cada: 0.9, suelo: HIDRA3, pared: pintura(0xF1E3BF), zoc: [AZUL, 1.3], filo: M.verde, claro: 0.4 },
    { id: 'salita', titulo: 'En la sala de espera', P: rect(-11.22, -6.38, -6.42, -1.98), h: 4.0, techo: 'moldura', suelo: HIDRA3, pared: pintura(0xE9E3CC), zoc: [mat(0x2F5E46, 'cal', 0.8), 1.1], filo: M.verde, claro: 0.4 },
    { id: 'cantina', titulo: 'En la cantina', P: rect(-1.62, 3.22, -6.42, -1.98), h: 4.0, techo: 'moldura', suelo: DAMERO, pared: pintura(0xF1E3BF), zoc: [AZUL2, 1.2], filo: M.verde, claro: 0.4 },
  ],
  pasos: [paso('vestibulo', 'salita', -6.1, -4.2, [-1, 0], { arco: true, alto: 2.7, ancho: 1.5, cerco: null }), paso('vestibulo', 'cantina', -1.9, -4.2, [1, 0], { arco: true, alto: 2.7, ancho: 1.5, cerco: null })],
  monta(k) {
    // vestíbulo: taquilla en un rincón, entre las dos puertas
    k.pon('ventanilla', -5.08, -5.8, IZQ, { w: 1.55, n: 1 }); k.estorba(-5.82, -5.0, -6.62, -5.02); letrero(k, 'BILLETES', -5.8, 2.6, -5.75, IZQ, 1.2, { fondo: 0x2F5E46 }); k.lam('horario', 1.5, 0.95, -5.8, 2.65, -2.7, IZQ, {}, { det: 2 }); k.pon('reloj_estacion', -2.2, -2.75, DER, { y: 2.7, libre: 1 }); k.pon('maletas', -2.65, -5.95, DER, {}); k.lam('carteltoros', 0.6, 0.85, -2.2, 1.9, -5.6, DER, {}, { det: 1.6 }); k.pon('farol_techo', -4, -4.2, 0, { y: 4.15, libre: 1, s: 1.2 }); k.luz(-4, 3.2, -4.2, 1.8);
    k.gente({ papel: 'ferroviario', x: -5.56, z: -5.8, giro: IZQ, hace: 'atiende', dice: 'estacion' }); k.gente({ papel: 'vecina', x: -4.2, z: -5.75, giro: DER, hace: 'compra' });
    // sala de espera
    for (const [x, z, g] of [[-9.0, -3.95, 0], [-9.0, -4.45, ATRAS]]) { k.pon('banco_estacion', x, z, g, { w: 2.2 }); veces(3, (i) => k.asiento({ x: x + (i - 1) * 0.65, z: z + (g ? -0.02 : 0.02), y: 0.45, giro: g })); } k.lam('mapamural', 0.86, 0.64, -9.2, 1.9, -6.4, 0, { txt: 'FERROCARRILES' }, { det: 2 }); k.lam('lienzo', 0.8, 0.56, -9.2, 1.9, -2.0, ATRAS, { k: 4 }, { det: 1.4 }); k.pon('maletas', -7.45, -4.95, 0.4, { n: 2 }); k.pon('kentia', -10.75, -4.2, 0, { s: 0.75 }); farol(k, -9.2, -3.4, 4.28, 1.5, { cuelga: 1.3, m: mat(0x2F5E46, 'liso', 0.3) }); farol(k, -8.9, -5.6, 4.28, 1, { cuelga: 1.3, m: mat(0x2F5E46, 'liso', 0.3) });
    k.gente({ papel: 'mayor', sienta: 1, hace: 'sentado', dice: 'estacion' }); k.gente({ papel: 'vecina', sienta: 3, hace: 'sentado' });
    // cantina
    k.pon('barra', 2.35, -4.2, DER, { w: 2.9, frente: AZUL2 }); k.estorba(2.3, 3.22, -5.65, -2.75); k.pon('cafetera_bar', 2.4, -3.3, IZQ, { y: 1.08, libre: 1 }); k.pon('tapa_mesa', 2.25, -4.6, 0, { y: 1.09, libre: 1 }); k.pon('copas', 2.25, -5.05, IZQ, { y: 1.09, n: 3, libre: 1 }); k.pon('balda', 3.2, -4.2, DER, { y: 1.15, w: 0.5, que: 'lata', libre: 1 }); for (const z of [-4.8, -3.7]) { k.pon('taburete_bar', 1.75, z, 0, {}); k.asiento({ x: 1.75, z, y: 0.77, giro: IZQ, alto: 1 }); }
    k.pon('velador_bar', -0.75, -2.75, 0, {}); for (const s of [-1, 1]) silla(k, 'silla_bar', -0.75 + s * 0.62, -2.75, s > 0 ? DER : IZQ, 0.475, { m: madera(0x2F5E46, 0.5) }, { mesa: 1 }); k.lam('pizarra', 0.7, 0.9, 1.2, 1.95, -6.4, 0, { titulo: 'Cantina', filas: [['Café', '1,20'], ['Bocadillo', '3,50'], ['Refresco', '1,80']] }, { det: 2.2 }); farol(k, 0.6, -3.2, 4.28, 1.4, { cuelga: 1.3, m: mat(0x2F5E46, 'liso', 0.3) }); farol(k, 2.3, -4.8, 4.28, 1.2, { cuelga: 1.3, m: mat(0x2F5E46, 'liso', 0.3) });
    k.gente({ papel: 'camarera', x: 2.85, z: -4.3, giro: DER, hace: 'atiende', dice: 'bar' }); k.gente({ papel: 'vecino', sienta: 7, hace: 'sentado', nivel: 1 });
  },
});
void HIDRA; void HIDRA2; void LOSA; void BARRO; void CEMENTO; void MARMOL; void ACERO;
