// Más servicios por dentro: cuartel, residencia, bomberos, gasolinera, mercado, restaurante, supermercado y hotel. Mismas reglas que js/visitas/sitios.js.
import { mat, M } from '../casa-taller.js';
import { rect, CAL } from './obra.js';
import { SITIOS, DAMERO, HIDRA, HIDRA3, TARIMA, LOSA, BARRO, AZUL, AZUL2, CEMENTO, farolito as farol, estanteCon as estante, paint as pintura, repite as veces } from './sitios.js';
import './cosas3.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, BLANCA = mat(0xF1EEE6, 'liso', 0.3), ALU = mat(0xC9CDD2, 'liso', 0.35, 0.4), TERRAZO = mat(0xDAD6CC, 'marmol', 0.35), LUMI = (c, g = 0.8) => mat(c, 'liso', 1, 0, g);
const paso = (a, b, x, z, n, mas = {}) => ({ a, b, x, z, n, ancho: 1.2, alto: 2.35, cerco: M.nogal, ...mas });
const plafon = (k, x, z, y, f = 1.1, w = 1.2) => { k.pon((c) => { c.box(BLANCA, w, 0.05, 0.2, 0, -0.06, 0, { b: 0 }); c.box(LUMI(0xFFF6E0), w - 0.06, 0.012, 0.15, 0, -0.07, 0, { b: 0 }); }, x, z, 0, { y, libre: 1 }); k.luz(x, y - 0.2, z, f); };
const silla = (k, que, x, z, g, y = 0.46, a = {}, mas = {}) => { k.pon(que, x, z, g, a); k.asiento({ x, z, y, giro: g, ...mas }); };
const letrero = (k, txt, x, y, z, g, w = 1.3, a = {}) => k.lam('rotulo', w, 0.22, x, y, z, g, { txt, fondo: 0x7A4A2B, filo: 0xD9AE57, ...a }, { marco: 0, det: 2 });
const alfombra = (k, x, z, w, d, c = 0x8E2A33) => k.pon((t) => { t.box(mat(c, 'tela', 0.95), w, 0.01, d, 0, 0, 0, { b: 0 }); for (const s of [-1, 1]) { t.box(mat(0xD9AE57, 'tela', 0.95), 0.05, 0.016, d - 0.2, s * (w / 2 - 0.13), 0, 0, { b: 0 }); t.box(mat(0xD9AE57, 'tela', 0.95), w - 0.2, 0.016, 0.05, 0, 0, s * (d / 2 - 0.13), { b: 0 }); } }, x, z, 0, { libre: 1 });
// Mesa puesta con sus sillas alrededor: las de los lados (2) o las cuatro
const mesa = (k, x, z, n, que, a = {}) => { k.pon('mesa_puesta', x, z, 0, { n, ...a }); const w = (a.w || 0.85) / 2 + 0.28, d = (a.d || 0.85) / 2 + 0.28; (n === 2 ? [[-w, 0, IZQ], [w, 0, DER]] : [[0, d, ATRAS], [w, 0, DER], [0, -d, 0], [-w, 0, IZQ]]).forEach(([u, v, g]) => silla(k, que, x + u, z + v, g, 0.46, a.silla || {}, { mesa: 1 })); };

// ---------------- Cuartel ----------------
SITIOS.cuartel = () => ({
  base: 0.3, titulo: 'En el cuartel', foco: [0.8, -4],
  salas: [
    { id: 'cuerpo', P: rect(-1.55, 3.3, -6.32, -0.88), h: 3.15, techo: 'vigas', cada: 0.9, suelo: HIDRA3, pared: CAL, zoc: [mat(0x3E6B4B, 'cal', 0.8), 1.15], filo: M.oscura, claro: 0.4 },
    { id: 'despacho', titulo: 'En el despacho', P: rect(-5.72, -1.75, -6.32, -0.88), h: 3.15, techo: 'moldura', suelo: HIDRA3, pared: pintura(0xE6E8D6), zoc: [mat(0x3E6B4B, 'cal', 0.8), 1.15], filo: M.oscura, claro: 0.4 },
    { id: 'calabozo', titulo: 'En el calabozo', P: rect(3.5, 5.72, -6.32, -0.88), h: 3.15, suelo: CEMENTO, pared: pintura(0xDAD5C6), rodapie: 0, claro: 0.45 },
  ],
  pasos: [paso('cuerpo', 'despacho', -1.65, -2.2, [-1, 0], { cerco: M.oscura }), paso('cuerpo', 'calabozo', 3.4, -2.2, [1, 0], { cerco: M.hierro })],
  monta(k) {
    k.pon('mostrador', 0.85, -4.2, 0, { w: 3.0 }); k.estorba(-0.65, 3.3, -6.32, -4.2); k.pon('telefono', 0.2, -4.2, 0, { y: 0.915, libre: 1 }); k.pon('carpetas', 1.5, -4.2, 0.2, { y: 0.915, n: 5, libre: 1 }); k.pon('radio', 2.0, -4.25, 0, { y: 0.915, libre: 1, s: 0.8 }); k.pon('bandera', 2.95, -5.95, 0, { c: [0xB3262B, 0xE8B82E, 0xB3262B] }); k.pon('bandera', -1.2, -5.95, 0, {}); k.lam('escudo', 0.62, 0.8, 0.95, 2.05, -6.3, 0, { fondo: 0xE6E8D6 }, { det: 2 }); k.pon('archivador', 2.35, -6.0, 0, { libre: 1 });
    k.pon('banco', 2.75, -1.25, ATRAS, { s: 0.8 }); k.asiento({ x: 2.6, z: -1.3, y: 0.42, giro: ATRAS }); letrero(k, 'DESPACHO', -1.53, 2.68, -2.2, IZQ, 1.1, { fondo: 0x3E6B4B }); letrero(k, 'CALABOZO', 3.28, 2.68, -2.2, DER, 1.1, { fondo: 0x3E6B4B }); k.lam('papel', 0.5, 0.64, 3.28, 1.85, -3.4, DER, { txt: ['AVISO', 'Se busca', 'gato pardo'], tinta: 0x7B2430 }, { det: 1.9 }); farol(k, 0.9, -2.2, 3.43, 1.2, { cuelga: 0.7 }); farol(k, 0.9, -5.0, 3.43, 1.1, { cuelga: 0.7 });
    k.gente({ papel: 'guardia', x: 0.75, z: -4.75, giro: 0, hace: 'atiende', dice: 'guardia' }); k.gente({ papel: 'abuela', x: 0.9, z: -3.35, giro: ATRAS, hace: 'compra' });
    k.pon('mesa_of', -3.9, -4.5, 0, { m: M.nogal, w: 1.7 }); k.pon('silla_of', -3.9, -5.15, 0, {}); k.asiento({ x: -3.9, z: -5.15, y: 0.5, giro: 0 }); k.pon('lampara_verde', -4.5, -4.5, 0, { y: 0.765, libre: 1 }); k.pon('carpetas', -3.4, -4.45, 0.3, { y: 0.765, n: 4, k: 3, libre: 1 }); for (const x of [-4.3, -3.4]) silla(k, 'silla_cast', x, -3.55, ATRAS); k.lam('mapamural', 0.76, 0.58, -2.88, 1.85, -6.3, 0, { txt: 'COMARCA' }, { det: 2 }); estante(k, -5.72, -1.7, IZQ, 1.1, { que: 'cajas', h: 2.1, densa: 6, datos: { ny: 1, cols: 6 }, colores: [0xD9B98A, 0xC9A05A, 0x9A6A3E] }); k.pon('kentia', -2.3, -5.7, 0, { s: 0.8 }); farol(k, -3.8, -3.8, 3.43, 1.4, { cuelga: 0.7 });
    k.gente({ papel: 'guardia', sienta: 1, hace: 'sentado', dice: 'guardia' });
    k.pon('reja', 4.61, -3.35, 0, { w: 2.2, h: 3.1, cerr: 0.4 }); k.estorba(3.5, 5.72, -6.32, -3.35); k.pon('camastro', 4.6, -5.85, 0, {}); k.pon('taburete_med', 5.3, -4.2, 0, { s: 0.8, libre: 1 }); k.pon('cubo', 3.8, -4.0, 0, { libre: 1 }); k.pon('silla_enea', 5.3, -1.35, -2.4, {}); k.pon('gato', 4.6, -5.6, 0.4, { y: 0.58, libre: 1 }); farol(k, 4.6, -2.0, 3.43, 0.8, { cuelga: 0.6 });
  },
});

// ---------------- Residencia de mayores ----------------
SITIOS.residencia = () => ({
  base: 0.3, titulo: 'En la residencia', foco: [-6, -4.2],
  salas: [
    { id: 'salon', P: rect(-11.22, -1.2, -6.52, -1.48), h: 3.2, techo: 'moldura', suelo: TARIMA, pared: pintura(0xF1E3C2), zoc: [mat(0xD9A845, 'cal', 0.8), 1.0], filo: M.castano, claro: 0.36 },
    { id: 'comedor', titulo: 'En el comedor', P: rect(-1.0, 5.2, -6.52, -1.48), h: 3.2, techo: 'moldura', suelo: TERRAZO, pared: pintura(0xE6EDE0), zoc: [mat(0x7E9A84, 'cal', 0.8), 1.0], filo: M.castano, claro: 0.36 },
    { id: 'alcoba', titulo: 'En un dormitorio', P: rect(5.9, 11.32, -6.52, -1.9), h: 3.2, techo: 'moldura', suelo: TARIMA, pared: pintura(0xE3E8EE), rodapie: 1, mRodapie: M.blanca, claro: 0.38 },
    { id: 'taller', titulo: 'En la sala de costura y música', P: rect(5.9, 11.32, -1.7, 3.92), h: 3.2, techo: 'moldura', suelo: TARIMA, pared: pintura(0xF3E6D2), rodapie: 1, mRodapie: M.blanca, claro: 0.38 },
  ],
  pasos: [paso('salon', 'comedor', -1.1, -3.4, [1, 0], { ancho: 1.6, cerco: M.castano }), paso('comedor', 'alcoba', 5.55, -3.6, [1, 0], { cerco: M.castano }), paso('alcoba', 'taller', 7.0, -1.8, [0, 1], { cerco: M.castano })],
  monta(k) {
    k.pon('mostrador', -1.9, -5.6, DER, { w: 1.6 }); k.estorba(-1.9, -1.2, -6.52, -4.7); k.pon('telefono', -1.95, -5.3, DER, { y: 0.915, libre: 1 }); k.pon('florero', -1.95, -6.0, 0, { y: 0.915, libre: 1 });
    k.pon('tele', -10.9, -4.0, IZQ, { libre: 0 }); k.pon('sofa', -8.9, -4.0, DER, {}); veces(2, (i) => k.asiento({ x: -8.95, z: -4.4 + i * 0.8, y: 0.45, giro: DER })); for (const [x, z, g] of [[-9.7, -5.75, -0.6], [-9.7, -2.25, -2.5]]) { k.pon('orejero', x, z, g, {}); k.asiento({ x: x + Math.sin(g) * 0.05, z: z + Math.cos(g) * 0.05, y: 0.46, giro: g }); } k.pon('baja', -10.0, -4.0, IZQ, { s: 0.9 }); alfombra(k, -9.9, -4.0, 2.2, 2.4, 0x3F5A73); k.pon('mecedora', -7.5, -5.7, -0.4, {}); k.asiento({ x: -7.5, z: -5.7, y: 0.44, giro: -0.4 });
    k.pon('mesa_exp', -5.7, -4.6, 0, { w: 0.95, d: 0.95 }); [[0, 0.75, ATRAS], [0.75, 0, DER], [0, -0.75, 0], [-0.75, 0, IZQ]].forEach(([u, v, g]) => silla(k, 'silla_com', -5.7 + u, -4.6 + v, g, 0.46, {}, { mesa: 1 })); k.pon((c) => veces(11, (i) => c.box(BLANCA, 0.05, 0.012, 0.026, -0.2 + (i % 6) * 0.08, 0, Math.floor(i / 6) * 0.06 - 0.03, { b: 0, ry: i % 3 ? 0 : PI / 2 })), -5.7, -4.6, 0.3, { y: 0.77, libre: 1 });
    k.pon('kentia', -10.75, -6.05, 0, { s: 0.8 }); k.pon('kentia', -5.6, -2.05, 0, { s: 0.85 }); k.lam('lienzo', 1.1, 0.7, -5.45, 1.95, -6.5, 0, { k: 5 }, { det: 1.3 }); k.lam('horario', 0.86, 0.62, -5.9 + 0.15, 1.85, -1.5, ATRAS, { titulo: 'HOY', filas: [['11:00', 'Gimnasia', ''], ['17:00', 'Bingo', ''], ['19:00', 'Coro', '']] }, { det: 2 }); k.pon('reloj_pared', -1.22, -2.05, DER, { y: 1.6, libre: 1 }); for (const x of [-9.8, -5.7, -2.6]) farol(k, x, -4, 3.48, 1.3, { cuelga: 0.5, m: BLANCA, r: 0.22 });
    k.gente({ papel: 'bata', x: -1.5, z: -5.6, giro: DER, hace: 'atiende', dice: 'residencia' }); [0, 2, 4, 5, 6, 8].forEach((s, i) => k.gente({ papel: i % 2 ? 'mayor' : 'abuela', sienta: s, hace: 'sentado', dice: 'residencia', nivel: i > 3 ? 1 : 0 }));
    // comedor
    mesa(k, 0.9, -5.2, 4, 'silla_com', { c2: 0x7E9A84, vela: 0 }); mesa(k, 3.4, -5.2, 4, 'silla_com', { c2: 0xD9A845, vela: 0 }); mesa(k, 3.4, -2.4 - 0.1, 2, 'silla_com', { c2: 0x7E9A84, vela: 0 }); k.pon('aparador', 0.55, -1.75, ATRAS, {}); k.pon('florero', 0.4, -1.75, 0, { y: 0.95, libre: 1 }); for (const x of [0.9, 3.4]) farol(k, x, -4.4, 3.48, 1.4, { cuelga: 0.5, m: BLANCA, r: 0.22 }); k.gente({ papel: 'cocinero', x: 2.15, z: -4.2, giro: 0.4, hace: 'atiende', dice: 'residencia' });
    // dormitorio
    k.pon('cama_madera', 8.6, -5.5, 0, {}); k.pon('mesilla', 7.55, -6.25, 0, {}); k.pon('quinque', 7.55, -6.25, 0, { y: 0.62, libre: 1 }); k.luz(7.55, 1.1, -6.1, 0.5); k.pon('armario', 6.6, -6.2, 0, { libre: 0 }); k.pon('comoda', 11.0, -5.5, DER, {}); k.pon('fotos', 11.0, -5.5, DER, { y: 0.95, libre: 1 }); k.pon('mecedora', 10.4, -2.7, -2.4, {}); k.asiento({ x: 10.4, z: -2.7, y: 0.44, giro: -2.4 }); k.pon('andador', 9.9, -4.2, 0.4, {}); alfombra(k, 8.6, -3.4, 1.8, 1.1, 0x7E9A84); farol(k, 8.6, -4, 3.48, 1.2, { cuelga: 0.5, m: BLANCA, r: 0.22 });
    k.gente({ papel: 'abuela', sienta: 20, hace: 'sentado', dice: 'residencia' });
    // costura y música
    k.pon('piano', 10.95, 0.9, DER, {}); k.pon('banqueta', 9.95, 0.9, DER, {}); k.asiento({ x: 9.95, z: 0.9, y: 0.48, giro: IZQ }); k.pon('coser', 6.35, 1.6, IZQ, {}); k.pon('costurero', 6.5, 2.6, 0, {}); k.pon('mesa_exp', 8.4, 1.3, 0, { w: 1.8, d: 0.95 }); for (const u of [-0.45, 0.45]) for (const s of [-1, 1]) silla(k, 'silla_com', 8.4 + u, 1.3 + s * 0.78, s > 0 ? ATRAS : 0, 0.46, {}, { mesa: 1 }); k.pon((c) => { for (const [x, z, C, g] of [[-0.5, 0.1, 0xB8433A, 0.2], [0.1, -0.1, 0x3F6EA8, -0.3], [0.55, 0.15, 0xE0B03C, 0.5]]) c.box(mat(C, 'tela', 0.95), 0.36, 0.02, 0.26, x, 0, z, { b: 0, ry: g }); }, 8.4, 1.3, 0, { y: 0.77, libre: 1 }); k.pon('kentia', 10.7, 3.3, 0, { s: 0.85 }); k.pon('gato', 7.0, 3.4, 2.4, { libre: 1 }); farol(k, 8.4, 1.2, 3.48, 1.6, { cuelga: 0.6, m: BLANCA, r: 0.24 });
    k.gente({ papel: 'abuela', sienta: 22, hace: 'charla', dice: 'residencia' }); k.gente({ papel: 'abuela', sienta: 24, hace: 'charla', dice: 'residencia', nivel: 1 });
  },
});

// ---------------- Bomberos: se entra por la cochera abierta ----------------
SITIOS.bomberos = () => ({
  base: 0.12, titulo: 'En el parque de bomberos', foco: [-1, -4], mas: [{ x: 2.8, z: 0.7, w: 3.5, h: 3.55, sala: 'cochera' }],
  salas: [{ id: 'cochera', P: rect(-8.22, 6.22, -6.42, 0.42), h: 4.9, techo: 'plano', suelo: CEMENTO, pared: pintura(0xEFEBE0), zoc: [mat(0xB23A2E, 'cal', 0.7), 1.1], filo: mat(0xE0B03C, 'liso', 0.5), mVentana: ALU, claro: 0.4 }],
  monta(k) {
    // las otras dos puertas, bajadas
    for (const x of [-6.0, -1.6]) k.pon((c) => { c.box(mat(0xC9C4B8, 'liso', 0.5, 0.2), 3.5, 3.5, 0.04, 0, 0, 0.02, { b: 0 }); veces(14, (i) => c.box(mat(0xB0AB9F, 'liso', 0.5, 0.2), 3.5, 0.02, 0.015, 0, 0.12 + i * 0.25, 0.045, { b: 0 })); for (const s of [-1, 1]) c.box(M.hierro, 0.07, 3.6, 0.07, s * 1.78, 0, 0.035, { b: 0 }); c.cil(M.hierro, 0.16, 0.16, 3.6, 0, 3.7, 0.18, { rz: PI / 2, seg: 12, cen: 1 }); }, x, 0.42, ATRAS, { libre: 1 });
    k.pon('camion_bomberos', -1.6, -3.0, 0, { s: 0.96 }); k.pon('equipos', -6.4, -6.42, 0, { n: 6 }); k.pon('taquillas', 4.6, -6.42, 0, { n: 6, c: 0xA8453B, c2: 0xB8534A }); for (const z of [-5.4, -4.2]) k.pon('manguera', 6.22, z, DER, { y: 1.75, libre: 1 }); k.pon('barra_bomberos', 2.4, -5.2, 0, { h: 4.9 }); k.pon((c) => { c.cil(mat(0x2A2A2C, 'liso', 0.8), 0.75, 0.75, 0.02, 0, -0.03, 0, { seg: 28 }); c.aro(M.laton, 0.77, 0.03, 0, -0.02, 0, { rx: PI / 2, n: 30 }); }, 2.4, -5.2, 0, { y: 4.9, libre: 1 });
    k.pon('mesa_exp', -6.1, -2.3, 0, { w: 1.3, d: 0.8, m: M.pino }); [[0, 0.72, ATRAS], [0, -0.72, 0], [-0.95, 0, IZQ]].forEach(([u, v, g]) => silla(k, 'silla_enea', -6.1 + u, -2.3 + v, g, 0.45, {}, { mesa: 1 })); k.pon((c) => veces(9, (i) => c.box(M.papel, 0.055, 0.003, 0.085, -0.3 + (i % 3) * 0.14, i * 0.001, -0.12 + Math.floor(i / 3) * 0.12, { b: 0, ry: i * 0.5 })), -6.1, -2.3, 0, { y: 0.77, libre: 1 }); k.pon('extintor', 5.9, -1.2, DER, { libre: 1 }); k.pon('rollo', 5.6, -3.2, 0, { n: 5, m: mat(0xE7DCC0, 'tela', 0.95) }); k.pon('escalera_mano', -8.0, -4.4, IZQ, { h: 3, libre: 1 }); k.pon('perro', 4.6, -4.2, -0.6, { libre: 1 });
    k.lam('rotulo', 2.9, 0.36, 2.0, 2.5, -6.4, 0, { txt: 'PARQUE DE BOMBEROS', fondo: 0xB23A2E, filo: 0xE0B03C }, { det: 1.4 }); k.lam('mapamural', 1.4, 1.0, 6.2, 2.1, -2.2, DER, { txt: 'PLANO DEL PUEBLO' }, { det: 2 }); k.lam('horario', 1.0, 0.62, -8.2, 2.3, -5.3 - 0.4, IZQ, { titulo: 'GUARDIAS', filas: [['L-M', 'Antonio', ''], ['X-J', 'Rafael', ''], ['V-D', 'Carmen', '']] }, { det: 2 }); for (const x of [-6, -1.6, 2.8]) for (const z of [-4.6, -1.4]) plafon(k, x, z, 5.0, 1.3, 1.6);
    k.gente({ papel: 'bombero', x: 3.6, z: -3.2, giro: 0.2, hace: 'atiende', dice: 'bomberos' }); k.gente({ papel: 'bombero', sienta: 0, hace: 'sentado', dice: 'bomberos' }); k.gente({ papel: 'bombero', sienta: 1, hace: 'sentado', dice: 'bomberos' }); k.gente({ papel: 'nino', x: 1.0, z: -2.4, giro: DER, hace: 'mira', dice: 'bomberos', nivel: 1 });
  },
});

// ---------------- Tienda de la gasolinera ----------------
SITIOS.gasolinera = () => ({
  base: 0.25, titulo: 'En la gasolinera', foco: [-6, -4.4],
  salas: [{ id: 'tienda', P: rect(-9.02, -1.98, -6.42, -2.38), h: 3.1, suelo: TERRAZO, pared: pintura(0xF1F0EA), zoc: [mat(0x2F7A56, 'cal', 0.7), 0.9], filo: ALU, mVentana: ALU, claro: 0.3 }],
  monta(k) {
    k.pon('mostrador', -2.75, -5.3, DER, { w: 1.9, m: BLANCA, panel: mat(0x2F7A56, 'liso', 0.5) }); k.estorba(-2.7, -1.98, -6.42, -4.3); k.pon('registradora', -2.75, -4.85, DER, { y: 0.915, s: 0.85, libre: 1 }); k.pon('balda', -2.0, -5.3, DER, { y: 1.35, w: 1.7, que: 'lata', libre: 1 }); k.pon('balda', -2.0, -5.3, DER, { y: 1.75, w: 1.7, que: 'tarro', libre: 1 });
    k.pon('frigorifico', -7.7, -6.42, 0, { w: 2.4 }); veces(3, (j) => k.lam('etiquetas', 2.2, 0.42, -7.7, 0.45 + j * 0.5, -6.0, 0, { n: 20, k: j * 3 + 1, fondo: 0xDCE8EE, colores: [0xC23A2C, 0x3A86B8, 0xE0B03C, 0x2F7A56, 0xF1EEE6] }, { marco: 0, det: 1.6, luz: 1 })); k.pon('gondola', -6.1, -4.3, 0, { w: 2.2, h: 1.35, c: 0x2F7A56 }); for (const s of [-1, 1]) veces(3, (j) => k.lam(j === 1 ? 'cajas' : 'etiquetas', 2.08, 0.26, -6.1, 0.27 + j * 0.31, -4.3 + s * (0.33 - j * 0.04), s > 0 ? 0 : ATRAS, { n: 18, k: j * 5 + s + 2, ny: 1, cols: 12, fondo: 0xE6E4DC }, { marco: 0, det: 1.6 }));
    k.pon('revistero', -4.6, -6.25, 0, { w: 1.3 }); k.pon('pintura', -8.7, -3.2, IZQ, { n: 3, k: 2, libre: 1 }); k.pon('cubo', -8.7, -4.0, 0, { m: mat(0x2F7A56, 'liso', 0.4), libre: 1 }); k.pon('escobas', -8.65, -4.7, 0.6, { n: 3 }); k.lam('mapamural', 1.1, 0.8, -4.6, 2.3, -6.4, 0, { txt: 'CARRETERAS' }, { det: 2 }); k.lam('papel', 0.6, 0.76, -9.0, 1.9, -4.2, IZQ, { txt: ['AIRE Y', 'AGUA GRATIS'], tinta: 0x2F7A56 }, { det: 1.8 }); for (const x of [-7.4, -3.8]) plafon(k, x, -4.3, 3.33, 1.3);
    k.gente({ papel: 'mecanico', x: -2.25, z: -5.3, giro: DER, hace: 'atiende', dice: 'taller' }); k.gente({ papel: 'vecino', x: -3.75, z: -5.0, giro: IZQ, hace: 'compra' });
  },
});

// ---------------- Mercado: tres puestos bajo un tejado a dos aguas ----------------
SITIOS.mercado = () => ({
  base: 0.3, titulo: 'En el mercado', foco: [0, -5.6], puerta: (h) => 10 - Math.abs(h.o[0]),
  salas: [{ id: 'mercado', P: rect(-6.32, 6.32, -6.92, -2.08), h: 5.4, techo: 'vigas', cada: 1.05, suelo: LOSA, pared: CAL, zoc: [AZUL, 1.35], filo: M.nogal, claro: 0.42 }],
  monta(k) {
    [['PAN Y DULCES', -4.2, 0x9A6A3E, ['pan', 'dulce', 'pan']], ['FRUTA', 0, 0x1F6B45, null], ['QUESOS Y MIEL', 4.2, 0xB8792E, ['queso', 'tarro', 'queso']]].forEach(([t, x, c, B]) => {
      k.pon('toldo_puesto', x, -5.35, 0, { y: 0, w: 3.0, d: 1.2, c, libre: 1 }); k.lam('rotulo', 2.2, 0.32, x, 3.05, -5.2, 0, { txt: t, fondo: c }, { marco: M.nogal, det: 1.8 });
      if (B) { k.pon('mostrador', x, -5.5, 0, { w: 2.8, m: M.castano }); B.forEach((q, i) => k.pon('cesta', x - 0.95 + i * 0.9, -5.45, 0, { y: 0.915, que: q, libre: 1 })); for (const y of [1.2, 1.7, 2.2]) k.pon('balda', x, -6.92, 0, { y, w: 2.6, que: B[Math.round(y * 2) % 3], libre: 1, k: Math.round(y * 5) }); } else k.pon('puesto_fruta', x, -5.45, 0, { w: 2.8 });
      k.estorba(x - 1.5, x + 1.5, -6.92, -5.4); farol(k, x, -4.0, 5.65, 1.7, { cuelga: 2.2, m: M.verde });
    }); for (const x of [-2.1, 2.1]) { k.pon('saco', x, -6.5, 0, { g: 0xC9A06A }); k.pon('saco', x + 0.05, -5.9, 0.4, { g: 0x8C5A34, pala: 1, s: 0.9 }); }
    k.pon('cubo_flores', -5.95, -2.5, 0, {}); k.pon('cubo_flores', -5.95, -3.0, 0, { c: [0xE0B03C, 0xF1EEE6, 0xDB6E92] }); k.pon('cubo_flores', -5.5, -2.45, 0, { c: [0xC9333C, 0xE8902E] }); k.pon('banco', 2.1, -2.45, ATRAS, { s: 0.8 }); k.pon('romana', 1.2, -5.2, 0, { y: 2.1, libre: 1 });
    k.gente({ papel: 'panadera', x: -4.2, z: -6.1, giro: 0, hace: 'atiende', dice: 'horno' }); k.gente({ papel: 'frutera', x: 0, z: -6.25, giro: 0, hace: 'atiende', dice: 'mercado' }); k.gente({ papel: 'tendera', x: 4.2, z: -6.1, giro: 0, hace: 'atiende', dice: 'tienda' }); k.gente({ papel: 'vecina', x: -4.0, z: -4.4, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'vecino', x: 0.5, z: -4.4, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'abuela', x: 4.0, z: -4.4, giro: ATRAS, hace: 'compra', nivel: 1 });
  },
});

// ---------------- Restaurante ----------------
SITIOS.restaurante = () => ({
  base: 0.25, titulo: 'En el restaurante', foco: [0.2, -4],
  salas: [{ id: 'comedor', P: rect(-6.02, 6.02, -6.42, -0.78), h: 3.2, techo: 'vigas', cada: 0.95, suelo: BARRO, pared: pintura(0xF1E2C4), zoc: [AZUL, 1.05], filo: M.nogal, claro: 0.42 }],
  monta(k) {
    // la cocina, a la vista, en el rincón
    k.pon('barra', 4.0, -4.1, 0, { w: 4.0, frente: AZUL2 }); k.pon('pasaplatos', 4.4, -4.1, 0, { y: 1.08, w: 2.2, libre: 1 }); k.estorba(1.95, 6.02, -6.42, -4.1); k.pon('fogones', 4.45, -6.42, 0, { w: 2.4 }); k.pon('fregadero', 2.5, -6.1, 0, { libre: 1 }); k.pon('ristra', 5.9, -4.7, DER, { y: 1.9, libre: 1 }); k.pon('copas', 2.5, -4.05, 0, { y: 1.09, n: 5, libre: 1 });
    mesa(k, -4.5, -1.95, 4, 'silla_com', { c2: 0x7B2430 }); mesa(k, -1.95, -2.1, 2, 'silla_com', { c2: 0x2F5E46 }); mesa(k, -4.4, -5.0, 4, 'silla_com', { c2: 0x2F5E46 }); mesa(k, -1.2, -5.1, 4, 'silla_com', { c2: 0x7B2430 }); mesa(k, 4.35, -1.95, 4, 'silla_com', { c2: 0x7B2430 });
    k.pon('botellero', -5.75, -3.45, IZQ, { libre: 0 }); k.pon('chinero', 0.95, -6.2, 0, {}); k.lam('lienzo', 0.76, 0.5, -3.06, 2.45, -6.4, 0, { k: 6 }, { det: 1.4 }); k.lam('pizarra', 0.7, 0.92, 1.72, 1.9, -0.8, ATRAS, { titulo: 'Hoy', filas: [['Gazpacho', '5'], ['Solomillo', '14'], ['Bacalao', '13'], ['Flan', '4']] }, { det: 2.2 }); k.pon('kentia', -1.45, -1.2, 0, { s: 0.75, libre: 1 }); k.pon('tonel', 1.75, -1.3, 0, {}); k.pon('copas', 1.75, -1.3, 0, { y: 0.92, n: 3, libre: 1 });
    for (const [x, z] of [[-4.5, -1.95], [-1.95, -2.1], [-4.4, -5], [-1.2, -5.1], [4.35, -1.95], [4, -5]]) farol(k, x, z, 3.43, 0.9, { cuelga: 1.0, m: M.cobre, r: 0.16 });
    k.gente({ papel: 'cocinero', x: 4.4, z: -4.75, giro: 0, hace: 'atiende', dice: 'restaurante' }); k.gente({ papel: 'camarero', x: -0.3, z: -3.3, giro: 0.3, hace: 'atiende', dice: 'restaurante' }); k.gente({ papel: 'vecina', sienta: 1, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 3, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 6, hace: 'charla' }); k.gente({ papel: 'vecina', sienta: 8, hace: 'charla' }); k.gente({ papel: 'mayor', sienta: 11, hace: 'sentado', nivel: 1 }); k.gente({ papel: 'vecina', sienta: 15, hace: 'sentado', nivel: 1 });
  },
});

// ---------------- Supermercado ----------------
SITIOS.super = () => ({
  base: 0.25, titulo: 'En el supermercado', foco: [-1, -5], acceso: (h) => (h.w > 8 ? { u: 0, w: 2.2, h: 2.7 } : null),
  salas: [{ id: 'super', P: rect(-8.72, 8.72, -6.62, -0.18), h: 4.1, suelo: TERRAZO, pared: pintura(0xF1F3EC), zoc: [mat(0xCFE3D3, 'cal', 0.7), 1.0], filo: ALU, mVentana: ALU, claro: 0.3 }],
  monta(k) {
    const V = 0x2E8B57; for (const [i, x] of [2.6, 5.4].entries()) { k.pon('caja_super', x, -1.35, IZQ, { c: V }); k.estorba(x - 1.0, x - 0.3, -2.3, -0.4); letrero(k, 'CAJA ' + (i + 1), x, 2.55, -1.35, 0, 0.9, { fondo: V, filo: 0xF1EEE6 }); k.pon((c) => { for (const s of [-1, 1]) c.cil(M.hierro, 0.008, 0.008, 1.68, s * 0.38, 2.66, 0, { seg: 5, b: 0 }); }, x, -1.37, 0, { libre: 1 }); }
    [-5.2, -2.2, 0.8].forEach((x, i) => { k.pon('gondola', x, -3.9, IZQ, { w: 3.0, h: 1.55, c: V }); for (const s of [-1, 1]) veces(4, (j) => k.lam(j % 2 ? 'cajas' : 'etiquetas', 2.88, j === 3 ? 0.32 : 0.31, x + s * (j === 0 ? 0.37 : 0.38 - j * 0.05), 0.28 + j * 0.35, -3.9, s > 0 ? IZQ : DER, { n: 24, k: i * 7 + j * 3 + (s > 0 ? 1 : 0), ny: 1, cols: 16, fondo: 0xE6E4DC, colores: j % 2 ? [0xE0B03C, 0xF1EEE6, 0xC23A2C, 0x3A86B8, 0xD9622B] : undefined }, { marco: 0, det: 1.3 })); veces(2, (e) => { const zz = e ? -2.375 : -5.425; k.lam('papel', 0.5, 0.42, x, 1.35, zz, e ? 0 : ATRAS, { txt: [['CONSERVAS', 'PASTAS', 'LIMPIEZA'][i]], tinta: V }, { marco: 0, det: 1.6 }); veces(3, (j) => k.lam(j % 2 ? 'etiquetas' : 'cajas', 0.56, 0.3, x, 0.3 + j * 0.34, zz, e ? 0 : ATRAS, { n: 6, k: i * 5 + j + e * 2, ny: 1, cols: 4, fondo: 0xE6E4DC }, { marco: 0, det: 1.4 })); }); });
    for (const x of [-6.6, -3.9, -1.2]) { k.pon('frigorifico', x, -6.62, 0, { w: 2.6, h: 2.0 }); veces(3, (j) => k.lam('etiquetas', 2.4, 0.42, x, 0.44 + j * 0.48, -6.2, 0, { n: 22, k: j * 3 + Math.round(x + 9), fondo: 0xDCE8EE, colores: [0xF1EEE6, 0x9FC1DA, 0xE9C9C4, 0xE0B03C, 0x2F7A56] }, { marco: 0, det: 1.2, luz: 1 })); }
    k.pon('puesto_fruta', 4.4, -5.6, 0, { w: 3.2, m: M.pino }); k.estorba(2.7, 6.1, -6.62, -5.6); letrero(k, 'FRUTERÍA', 4.4, 2.5, -6.6, 0, 1.8, { fondo: V, filo: 0xF1EEE6 }); k.pon('vitrina_frio', 8.2, -4.4, DER, { w: 2.4, que: 'queso' }); k.estorba(8.0, 8.72, -5.7, -3.1); letrero(k, 'CHARCUTERÍA', 8.7, 2.5, -4.4, DER, 1.8, { fondo: 0x9A2E2E, filo: 0xF1EEE6 }); veces(3, (i) => k.pon('carrito', -7.9, -0.95 - i * 0.42, IZQ, { libre: i ? 1 : 0 })); k.estorba(-8.4, -7.4, -2.1, -0.5); k.pon('carrito', -3.7, -3.4, 0.2, {});
    for (const x of [-6, -2, 2, 6]) for (const z of [-4.8, -1.8]) plafon(k, x, z, 4.33, 1.2, 1.8); k.lam('papel', 0.9, 1.1, -8.7, 2.2, -4.0 + 0.6, IZQ, { txt: ['OFERTA', '3 x 2', 'en aceite'], tinta: 0xC23A2C }, { det: 1.4 });
    for (const [i, x] of [2.6, 5.4].entries()) k.gente({ papel: i ? 'tendero' : 'tendera', x: x - 0.55, z: -1.5, giro: IZQ, hace: 'atiende', dice: 'tienda', nivel: i }); k.gente({ papel: 'vecina', x: -3.7, z: -2.6, giro: ATRAS, hace: 'mira' }); k.gente({ papel: 'vecino', x: 3.45, z: -1.7, giro: DER, hace: 'compra' }); k.gente({ papel: 'abuela', x: 4.2, z: -4.6, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'vecina', x: -0.7, z: -4.4, giro: IZQ, hace: 'mira', nivel: 1 }); k.mira({ x: -5.2, z: -5.75, giro: ATRAS }); k.mira({ x: -1.5, z: -5.75, giro: ATRAS }); k.mira({ x: 1.7, z: -4.2, giro: DER });
  },
});

// ---------------- Hotel ----------------
SITIOS.hotel = () => ({
  base: 0.3, titulo: 'En el hotel', foco: [0, -4], puerta: (h) => 20 - Math.abs(h.o[0]),
  salas: [
    { id: 'recepcion', P: rect(-2.4, 2.4, -6.32, 0.72), h: 3.2, techo: 'moldura', suelo: DAMERO, pared: pintura(0xEBD9BE), zoc: [M.nogal, 1.1], filo: M.oscura, claro: 0.4 },
    { id: 'cafe', titulo: 'En la cafetería del hotel', P: rect(-7.72, -2.6, -6.32, 0.72), h: 3.2, techo: 'vigas', cada: 0.95, suelo: HIDRA, pared: pintura(0xF1E7CE), zoc: [AZUL2, 1.1], filo: M.oscura, claro: 0.4 },
    { id: 'salon', titulo: 'En el salón del hotel', P: rect(2.6, 7.72, -2.6, 0.72), h: 3.2, techo: 'moldura', suelo: TARIMA, pared: pintura(0x9FB0A0), zoc: [M.nogal, 0.9], filo: M.oscura, claro: 0.4 },
    { id: 'cuarto', titulo: 'En la habitación cinco', P: rect(2.6, 7.72, -6.32, -2.8), h: 3.2, techo: 'moldura', suelo: TARIMA, pared: pintura(0xE9DCC9), rodapie: 1, mRodapie: M.nogal, claro: 0.4 },
  ],
  pasos: [paso('recepcion', 'cafe', -2.5, -1.7, [-1, 0], { ancho: 1.5, arco: true, alto: 2.6, cerco: null }), paso('recepcion', 'salon', 2.5, -1.0, [1, 0], { ancho: 1.5, arco: true, alto: 2.6, cerco: null }), paso('recepcion', 'cuarto', 2.5, -3.5, [1, 0], { ancho: 1.0 })],
  monta(k) {
    k.pon('mostrador', -0.3, -4.7, 0, { w: 2.6, tapa: M.marmol }); k.estorba(-2.4, 1.05, -6.32, -4.7); k.pon('timbre', 0.3, -4.6, 0, { y: 0.92, libre: 1 }); k.pon('ordenador', -0.9, -4.75, ATRAS, { y: 0.915, s: 0.85, libre: 1 }); k.pon('florero', 0.75, -4.7, 0, { y: 0.92, libre: 1 }); k.pon('llavero', 0, -6.3, 0, { y: 1.35, libre: 1, nx: 7, ny: 3 }); letrero(k, 'RECEPCIÓN', 0, 2.62, -4.9, 0, 1.5); k.pon((c) => { for (const s of [-1, 1]) c.cil(M.laton, 0.008, 0.008, 0.75, s * 0.6, 2.42, 0, { seg: 5, b: 0 }); c.box(M.nogal, 1.54, 0.25, 0.02, 0, 2.495, 0, { b: 0 }); }, 0, -4.92, 0, { libre: 1 }); letrero(k, 'CAFETERÍA', -2.38, 2.85, -1.7, IZQ, 1.2); letrero(k, 'SALÓN', 2.38, 2.85, -1.0, DER, 0.9); letrero(k, 'N.º 5', 2.38, 2.62, -3.5, DER, 0.6); alfombra(k, 0, -1.7, 1.8, 4.2, 0x7B3A30); k.pon('maletas', 1.95, -5.9, -0.3, {}); k.pon('kentia', -1.95, -3.3, 0, { s: 0.85 }); k.pon('arana', 0, -2, 0, { y: 3.47, libre: 1 }); k.luz(0, 2.6, -2, 2); k.luz(0, 2.6, -5.2, 1);
    k.gente({ papel: 'oficinista', x: -0.1, z: -5.3, giro: 0, hace: 'atiende', dice: 'hotel' }); k.gente({ papel: 'vecina', x: 0.1, z: -3.85, giro: ATRAS, hace: 'compra' });
    // cafetería
    k.pon('barra', -5.2, -4.55, 0, { w: 4.2, frente: AZUL2 }); k.estorba(-7.72, -3.1, -6.32, -4.55); k.pon('cafetera_bar', -5.6, -4.6, ATRAS, { y: 1.08, libre: 1 }); k.pon('vitrina_tapas', -4.1, -4.5, 0, { y: 1.08, libre: 1, w: 0.9 }); k.pon('copas', -6.7, -4.5, 0, { y: 1.09, n: 4, libre: 1 }); for (const x of [-6.4, -5.2, -4.4]) { k.pon('taburete_bar', x, -3.95, 0, {}); k.asiento({ x, z: -3.95, y: 0.8, giro: ATRAS, alto: 1 }); }
    for (const [x, z] of [[-7.0, -1.9], [-4.9, -2.3], [-4.9, -0.6]]) { k.pon('velador_bar', x, z, 0, {}); for (const s of [-1, 1]) { const g = s > 0 ? DER : IZQ; if (x < -6.5) silla(k, 'silla_bar', x, z + s * 0.62, s > 0 ? ATRAS : 0, 0.475, {}, { mesa: 1 }); else silla(k, 'silla_bar', x + s * 0.62, z, g, 0.475, {}, { mesa: 1 }); } } k.lam('pizarra', 0.62, 0.82, -2.62, 1.95, -3.4, DER, { titulo: 'Café', filas: [['Solo', '1,30'], ['Con leche', '1,50'], ['Tostada', '2,00']] }, { det: 2.2 }); farol(k, -5.2, -4.2, 3.48, 1.2, { cuelga: 0.7 }); farol(k, -5.6, -1.4, 3.48, 1.4, { cuelga: 0.7 });
    k.gente({ papel: 'camarera', x: -5.0, z: -5.2, giro: 0, hace: 'atiende', dice: 'bar' }); k.gente({ papel: 'vecino', sienta: 3, hace: 'charla' }); k.gente({ papel: 'vecina', sienta: 4, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 1, hace: 'sentado', nivel: 1 });
    // salón
    k.pon('chester', 5.1, -2.05, 0, {}); veces(2, (i) => k.asiento({ x: 4.7 + i * 0.8, z: -2.0, y: 0.44, giro: 0 })); k.pon('baja_red', 5.1, -0.95, 0, { s: 0.9 }); k.pon('orejero', 7.1, -0.9, DER, {}); k.asiento({ x: 7.05, z: -0.9, y: 0.46, giro: DER }); alfombra(k, 5.1, -0.95, 2.6, 1.7, 0x3F5A48); k.pon('pie', 7.2, -2.1, 0, { libre: 1 }); k.luz(7.2, 1.5, -2.0, 0.6); k.lam('lienzo', 1.3, 0.8, 5.1, 2.05, -2.58, 0, { k: 7 }, { det: 1.4 }); k.pon('ajedrez', 5.1, -0.95, 0, { y: 0.44, libre: 1, s: 0.8 }); k.luz(5.1, 2.6, -0.9, 1.4); k.pon('farol_techo', 5.1, -0.9, 0, { y: 3.4, libre: 1 }); k.gente({ papel: 'mayor', sienta: 9, hace: 'sentado', dice: 'hotel' });
    // habitación
    k.pon('cama_laton', 5.6, -5.25, 0, {}); for (const x of [4.45, 6.75]) { k.pon('mesilla', x, -6.05, 0, {}); k.pon('lampara', x, -6.05, 0, { y: 0.62, libre: 1 }); k.luz(x, 1.1, -5.95, 0.5); } k.pon('arm_deco', 7.4, -3.55, DER, { libre: 0 }); k.pon('butacon', 3.35, -5.75, 0.5, {}); k.asiento({ x: 3.4, z: -5.7, y: 0.45, giro: 0.5 }); k.pon('escritorio', 5.2, -3.3, ATRAS, {}); k.luz(5.4, 2.5, -4.2, 1); k.pon('techo', 5.4, -4.2, 0, { y: 3.47, libre: 1 });
  },
});
