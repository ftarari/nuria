// Las tiendas y los servicios de la calle: farmacia, correos, peluquería, ropa, ferretería, librería, churrería, horno y caja de ahorros.
// Mismas reglas que js/visitas/sitios.js: en metros, en las coordenadas del modelo, y las puertas y ventanas las pone el edificio.
import { mat, madera, M } from '../casa-taller.js';
import { rect, CAL } from './obra.js';
import { COSAS, ORO, ACERO, PIEDRA } from './cosas.js';
import { SITIOS, DAMERO, HIDRA, HIDRA2, HIDRA3, TARIMA, LOSA, BARRO, AZUL, AZUL2, farolito as farol, estanteCon as estante, paint as pintura, repite as veces } from './sitios.js';
import './cosas2.js';
import './laminas2.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, BLANCA = mat(0xF1EEE6, 'liso', 0.3), CHAPA2 = mat(0xB7BCC0, 'liso', 0.4, 0.6);
// Todos los locales del mismo portal: una sala, la puerta a la izquierda y el escaparate a la derecha
const local = (id, f) => () => ({ base: 0.3, ...f, salas: [{ id, P: rect(-3.62, 3.62, -3.92, 1.52), h: 3.05, techo: 'moldura', claro: 0.36, ...f.sala }] });
const luces = (k, L, a = {}) => { for (const [x, z] of L) farol(k, x, z, 3.03, 1, { cuelga: 0.65, m: BLANCA, ...a }); };

// ---------------- Farmacia ----------------
SITIOS.farmacia = local('farmacia', {
  titulo: 'En la farmacia', foco: [0.8, -2.6], sala: { suelo: DAMERO, pared: pintura(0xE4EBDD), zoc: [mat(0x5E8A72, 'cal', 0.8), 1.0], filo: M.nogal },
  monta(k) {
    estante(k, -0.95, -3.92, 0, 2.5, { que: 'tarros', h: 2.45, baldas: 5, densa: 3.6, k: 1 }); estante(k, 1.62, -3.92, 0, 2.5, { que: 'tarros', h: 2.45, baldas: 5, densa: 3.6, k: 4 }); estante(k, 3.62, -2.2, DER, 2.3, { que: 'cajas', h: 2.45, k: 2, datos: { ny: 2, cols: 8 } }); k.pon('vitrina_med', 3.62, -0.2, DER, { w: 1.2 });
    k.pon('mostrador', 0.35, -2.25, 0, { w: 3.9 }); k.estorba(-1.62, 3.62, -3.92, -2.25); k.pon('ordenador', 1.65, -2.3, ATRAS, { y: 0.915, s: 0.85, libre: 1 }); k.pon('balanza', -0.95, -2.3, 0, { y: 0.915, s: 0.8, libre: 1 }); k.pon('revistas', 0.4, -2.2, 0.2, { y: 0.92, n: 3, s: 0.6, libre: 1 });
    k.pon((c) => { const v = mat(0x1F8A5A, 'liso', 0.4, 0, 0.35); c.box(v, 0.5, 0.17, 0.05, 0, -0.085, 0, { b: 0.01 }); c.box(v, 0.17, 0.5, 0.05, 0, -0.25, 0, { b: 0.01 }); }, 0.33, -3.75, 0, { y: 2.74, s: 0.72, libre: 1 });
    k.pon('bascula', -3.25, -2.7, IZQ, {}); k.pon('banco', -3.3, -0.85, IZQ, { s: 0.9 }); k.pon('aspidistra', -3.1, -3.45, 0, {}); k.pon('aspidistra', 3.1, 1.05, 0, { libre: 1 }); k.pon('reloj_pared', -3.6, -1.95, IZQ, { y: 1.7, libre: 1 });
    k.lam('papel', 0.5, 0.7, -3.6, 1.85, -0.85, IZQ, { txt: ['LÁVESE', 'LAS MANOS'], tinta: 0x1F6A48, tinta2: 0x1F6A48, filo: 0x1F8A5A }, { det: 1.8 }); k.lam('papel', 0.46, 0.62, 3.6, 1.75, 0.85, DER, { txt: ['HOY', 'DE GUARDIA'], tinta: 0x7B2430 }, { det: 1.8 });
    luces(k, [[-0.6, -1.9], [1.7, -1.9], [-1.6, 0.1], [1.4, 0.1]]);
    k.gente({ papel: 'bata', x: 0.4, z: -2.9, giro: 0, hace: 'atiende', dice: 'farmacia' }); k.gente({ papel: 'mayor', x: 0.75, z: -1.45, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'vecina', x: -1.1, z: -0.4, giro: -2.4, hace: 'mira' });
  },
});

// ---------------- Correos ----------------
SITIOS.correos = local('correos', {
  titulo: 'En Correos', foco: [1, -2], sala: { suelo: LOSA, pared: pintura(0xF1E8CF), zoc: [mat(0x33486E, 'cal', 0.8), 1.05], filo: M.nogal },
  monta(k) {
    k.pon('ventanilla', 0.95, -1.95, 0, { w: 5.3, n: 3 }); k.estorba(-1.72, 3.62, -3.92, -1.9); [['CERTIFICADOS', -0.8], ['SELLOS', 0.95], ['PAQUETES', 2.7]].forEach(([t, x]) => k.lam('rotulo', 1.05, 0.15, x, 2.13, -1.9, 0, { txt: t, fondo: 0x7A4A2B, filo: 0xD9AE57 }, { marco: 0, det: 2.2 }));
    k.pon('casillero', 0.1, -3.92, 0, { y: 0.95, w: 3.0, h: 1.5, nx: 13, ny: 6 }); k.pon('mesa_exp', 0.1, -3.55, 0, { w: 3.0, d: 0.6 }); estante(k, 2.65, -3.92, 0, 1.8, { baldas: 4, salta: [0, 1, 2, 3] }); veces(7, (i) => k.pon('paquete', 2.05 + (i % 3) * 0.58, -3.74, (i % 2) * 0.2, { y: [0.1, 0.62, 1.2][Math.floor(i / 3)], w: 0.3 + (i % 3) * 0.05, h: 0.18 + (i % 2) * 0.1, libre: 1 })); k.pon('paquete', 2.5, -1.95, 0.2, { y: 1.07, libre: 1 }); k.pon('balanza', 3.25, -1.98, 0, { y: 1.07, s: 0.7, libre: 1 });
    k.pon('buzon', -3.2, -3.35, 0.5, {}); k.lam('rotulo', 0.8, 0.2, -3.6, 1.72, -3.2, IZQ, { txt: 'BUZÓN', fondo: 0xE8B82E, tinta: 0x1B2945, filo: 0x1B2945 }, { det: 1.8 }); k.lam('mapamural', 1.5, 1.1, -3.6, 1.85, -1.5, IZQ, {}, { det: 2.2 });
    k.pon('mesa_exp', -3.2, -1.5, IZQ, { w: 1.4, d: 0.5 }); k.pon((c) => { c.box(M.papel, 0.24, 0.02, 0.16, 0.1, 0, 0, { b: 0 }); c.cil(M.negra, 0.03, 0.035, 0.05, -0.3, 0, 0, { seg: 10 }); c.cil(M.laton, 0.005, 0.005, 0.16, -0.3, 0.04, 0, { rz: 0.4, seg: 5, b: 0 }); }, -3.2, -1.5, IZQ, { y: 0.77, libre: 1 });
    k.pon('espera', 1.5, 1.15, ATRAS, { n: 4, c: 0x33486E }); veces(4, (i) => k.asiento({ x: 1.5 + (i - 1.5) * 0.54, z: 1.13, y: 0.45, giro: ATRAS })); k.lam('cromos', 0.9, 0.62, 3.6, 1.9, -0.6, DER, { nx: 6, ny: 4 }, { det: 2 }); k.lam('horario', 0.8, 0.5, 3.6, 1.9, 0.55, DER, { titulo: 'RECOGIDAS', filas: [['9:00', 'Lunes a viernes', ''], ['13:00', 'Sábados', '']] }, { det: 2 }); k.pon('reloj_pared', 3.6, -1.4, DER, { y: 1.6, libre: 1 });
    luces(k, [[-0.6, -2.7], [2.2, -2.7], [-1.6, -0.3], [1.2, -0.3]]);
    k.gente({ papel: 'cartero', x: 0.95, z: -2.55, giro: 0, hace: 'atiende', dice: 'correos' }); k.gente({ papel: 'oficina', x: -0.8, z: -2.55, giro: 0, hace: 'atiende', dice: 'correos', nivel: 1 }); k.gente({ papel: 'vecina', x: 0.95, z: -1.1, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'mayor', sienta: 2, hace: 'sentado' });
  },
});

// ---------------- Peluquería ----------------
SITIOS.peluqueria = local('peluqueria', {
  titulo: 'En la peluquería', foco: [3, -1.9], sala: { suelo: HIDRA2, pared: pintura(0xF3E6EC), zoc: [mat(0xC9A3C2, 'cal', 0.8), 1.0], filo: BLANCA },
  monta(k) {
    const S = mat(0x7A4B78, 'liso', 0.35); [-3.1, -1.75, -0.4].forEach((z) => { k.pon('tocador_pelu', 3.62, z, DER, { libre: 0 }); k.pon('sillon_pelu', 2.5, z, IZQ, { m: S }); k.asiento({ x: 2.5, z, y: 0.5, giro: IZQ }); });
    for (const x of [-0.7, 0.45]) { k.pon('lavacabezas', x, -3.05, 0, { m: S }); k.asiento({ x, z: -3.05, y: 0.5, giro: 0 }); } for (const z of [-3.2, -2.2]) { k.pon('secador', -3.0, z, IZQ, { m: S }); k.asiento({ x: -3.0, z, y: 0.5, giro: IZQ }); }
    k.lam('corte', 0.6, 0.78, -1.7, 1.8, -3.9, 0, { k: 0 }, { det: 1.8 }); k.lam('corte', 0.6, 0.78, 1.35, 1.8, -3.9, 0, { k: 1, fondo: 0xE3EBE6 }, { det: 1.8 }); k.lam('corte', 1.3, 0.7, -3.6, 1.95, -0.75, IZQ, { n: 3, k: 2, fondo: 0xF3EAD2 }, { det: 1.6 }); k.lam('pizarra', 0.6, 0.8, -0.13, 1.95, -3.9, 0, { titulo: 'Precios', filas: [['Cortar', '9'], ['Lavar y marcar', '14'], ['Tinte', '22'], ['Recogido', '30']] }, { det: 2.2 });
    k.pon('espera', 1.0, 1.15, ATRAS, { n: 3, c: 0x7A4B78 }); veces(3, (i) => k.asiento({ x: 1.0 + (i - 1) * 0.54, z: 1.13, y: 0.45, giro: ATRAS })); k.pon('velador', 2.35, 1.05, 0, { s: 0.8 }); k.pon('revistas', 2.35, 1.05, 0, { y: 0.6, libre: 1 }); k.pon('kentia', 3.1, 0.95, 0, {}); k.pon('perchero', -3.25, 0.1, 0, {});
    luces(k, [[1.9, -3.1], [1.9, -1.75], [1.9, -0.4], [-1.9, -2.6], [-1.2, 0]], { r: 0.15 });
    k.gente({ papel: 'vecina', sienta: 1, hace: 'sentado' }); k.gente({ papel: 'peluquera', x: 1.95, z: -1.5, giro: IZQ, hace: 'atiende', dice: 'peluqueria' }); k.gente({ papel: 'vecina', sienta: 5, hace: 'sentado', nivel: 1 }); k.gente({ papel: 'vecina', sienta: 7, hace: 'sentado' });
  },
});

// ---------------- Tienda de ropa ----------------
SITIOS.ropa = local('ropa', {
  titulo: 'En la tienda de ropa', foco: [0.6, -2.6], sala: { suelo: TARIMA, pared: pintura(0xF2E4DF), rodapie: 1, mRodapie: M.blanca },
  monta(k) {
    k.pon('mostrador', 0.1, -2.75, 0, { w: 2.2, m: M.crema, panel: M.blanca }); k.estorba(-1.0, 1.55, -3.92, -2.75); estante(k, 0.1, -3.92, 0, 2.6, { que: 'cajas', h: 2.35, k: 3, m: M.crema, fondo: 0xBFA98A, datos: { ny: 2, cols: 10 }, colores: [0xB8433A, 0xE7E1D4, 0x3A4A6B, 0xDB9FAC, 0x7E9A84, 0xC9A05A, 0x5E7A99] }); k.pon('registradora', 0.75, -2.8, 0, { y: 0.915, s: 0.85, libre: 1 }); k.pon('doblada', -0.5, -2.75, 0.1, { y: 0.915, n: 3, libre: 1 });
    k.pon('perchero_ropa', -3.15, -2.6, IZQ, { w: 2.2, k: 1 }); k.pon('perchero_ropa', 3.15, -1.15, DER, { w: 2.0, k: 3 }); k.pon('probador', 2.75, -3.9, 0, { w: 1.1, abierta: 1 }); k.pon('espejo_pie', -1.75, -3.45, 0.3, {});
    k.pon('mesa_exp', 0.55, -0.75, 0, { w: 1.7, d: 0.8, m: M.crema }); veces(6, (i) => k.pon('doblada', -0.02 + (i % 3) * 0.56, -0.93 + Math.floor(i / 3) * 0.36, 0, { y: 0.77, k: i * 2, n: 3 + (i % 3), libre: 1 }));
    [[-0.25, 0xC8503C, { larga: 1, panuelo: 0xF1E3B8 }], [0.95, 0x33486E, { t: 0xF1EEE6, sombrero: 0x33486E }], [2.15, 0x2F5E46, { t: 0xE0C07A, falda: 0 }]].forEach(([x, c, a]) => k.pon('maniqui', x, 1.02, x < 0 ? -0.2 : 0.1, { c, ...a }));
    veces(4, (i) => k.pon('sombrero', -3.45, -3.3 + i * 0.46, 0, { y: 1.93, c: [0x3A2F28, 0xE3D3B0, 0x7B2430, 0x33486E][i], libre: 1 })); k.pon((c) => c.box(M.crema, 1.95, 0.03, 0.32, 0, 0, 0.16, { b: 0.004 }), -3.62, -2.6, IZQ, { y: 1.9, libre: 1 });
    veces(4, (i) => k.pon('zapatos', -3.4, -0.95 + i * 0.32, IZQ, { y: 0.42, c: [0x4A2E20, 0x7B2430, 0x1E1A18, 0xC9A05A][i], libre: 1 })); k.pon((c) => c.box(M.crema, 1.4, 0.42, 0.34, 0, 0, 0.17, { b: 0.008 }), -3.62, -0.5, IZQ, {}); k.lam('rotulo', 1.6, 0.3, 0.1, 2.62, -3.88, 0, { txt: 'MODAS', fondo: 0x9C4A63, filo: 0xF3E3E6 }, { det: 1.8 }); k.lam('corte', 1.2, 0.66, -3.6, 2.0, -0.5, IZQ, { n: 3, k: 1, fondo: 0xF3E3E6 }, { det: 1.6 }); k.lam('papel', 0.44, 0.56, 3.6, 1.85, 0.55, DER, { txt: ['REBAJAS', 'EN ENERO'], tinta: 0x9C4A63 }, { det: 1.8 });
    luces(k, [[-0.9, -1.7], [1.5, -1.7], [-1.6, 0.4], [1.4, 0.4]], { m: mat(0x9C4A63, 'liso', 0.3) });
    k.gente({ papel: 'oficina', x: 0.05, z: -3.3, giro: 0, hace: 'atiende', dice: 'ropa' }); k.gente({ papel: 'vecina', x: 2.35, z: -1.4, giro: IZQ, hace: 'mira' }); k.gente({ papel: 'vecina', x: 0.5, z: -1.75, giro: ATRAS, hace: 'compra' }); k.mira({ x: 2.4, z: -0.8, giro: IZQ }); k.mira({ x: -2.4, z: -2.5, giro: DER });
  },
});

// ---------------- Ferretería ----------------
SITIOS.ferreteria = local('ferreteria', {
  titulo: 'En la ferretería', foco: [0.6, -2.6], sala: { suelo: BARRO, pared: pintura(0xE9E2D0), zoc: [mat(0x8A9A94, 'cal', 0.8), 0.95], filo: M.hierro },
  monta(k) {
    k.pon('cajonera', -0.6, -3.92, 0, { w: 3.3, h: 1.5, nx: 16, ny: 8 }); estante(k, 2.3, -3.92, 0, 2.4, { que: 'cajas', k: 5, baldas: 5, h: 2.4, datos: { ny: 1, cols: 8 }, colores: [0xC23A2C, 0x3A6B9C, 0xE0B03C, 0xE9DDC2, 0x2F7A56] }); k.lam('herramientas', 3.2, 1.0, -0.6, 2.1, -3.88, 0, {}, { marco: 0, det: 2 }); k.lam('herramientas', 2.6, 1.15, -3.6, 1.75, -2.2, IZQ, {}, { marco: 0, det: 2 });
    k.pon('mostrador', 0.3, -2.3, 0, { w: 4.0, tapa: M.roble, m: M.castano }); k.estorba(-1.75, 3.62, -3.92, -2.3); k.pon('registradora', -1.2, -2.35, 0, { y: 0.915, libre: 1 }); k.pon('romana', 1.7, -2.3, 0, { y: 0.915, s: 0.8, libre: 1 }); k.pon((c) => veces(4, (i) => c.box(M.pino, 0.2, 0.08, 0.16, -0.36 + i * 0.24, 0, 0, { b: 0.004 })), 0.4, -2.2, 0, { y: 0.915, libre: 1 });
    estante(k, 3.62, -0.85, DER, 2.2, { baldas: 4, h: 2.0, salta: [0, 1, 2, 3], m: M.hierro }); veces(10, (i) => k.pon('pintura', 3.45, -1.7 + (i % 5) * 0.42, DER, { y: [0.07, 0.51][Math.floor(i / 5)], n: 2, k: i, libre: 1 })); veces(8, (i) => k.pon('cubo', 3.44, -1.65 + (i % 4) * 0.52, 0, { y: [1.01, 1.51][Math.floor(i / 4)], s: 0.8, m: [CHAPA2, mat(0x3A6B9C, 'liso', 0.4), mat(0xC23A2C, 'liso', 0.4), CHAPA2][i % 4], libre: 1 }));
    k.pon('escobas', -3.35, -3.55, 0.5, { n: 5 }); k.pon('escalera_mano', -3.42, -0.75, IZQ, { h: 2.2, libre: 1 }); k.pon('rollo', -3.2, -2.75, 0, { n: 5 }); k.pon('rollo', -3.2, -2.2, 0, { n: 3, m: mat(0x2F6B4A, 'liso', 0.4) }); k.pon('rollo', -3.2, -1.65, 0, { n: 4, m: M.hierro }); k.pon('carretilla', 1.0, 0.75, 1.9, {}); k.pon('yunque', 2.3, 0.95, 0.4, {}); k.pon('saco', 3.05, 1.0, 0, { g: 0xB9B4A8, h: 0.55 }); k.pon('cubo', 0.1, 1.1, 0.3, {}); k.pon('cubo', -0.2, 0.95, 1.3, { s: 0.8 });
    k.lam('rotulo', 1.7, 0.3, 2.3, 2.6, -3.88, 0, { txt: 'FERRETERÍA', fondo: 0x41505A }, { det: 1.8 }); k.lam('papel', 0.5, 0.62, 3.6, 2.3, 0.9, DER, { txt: ['SE HACEN', 'LLAVES'], tinta: 0x41505A }, { det: 1.8 });
    luces(k, [[-0.9, -1.8], [1.6, -1.8], [-1.5, 0.2], [1.3, 0.2]], { m: M.verde });
    k.gente({ papel: 'tendero', x: 0.3, z: -2.95, giro: 0, hace: 'atiende', dice: 'ferreteria' }); k.gente({ papel: 'mecanico', x: 0.7, z: -1.5, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'mayor', x: 2.6, z: -0.6, giro: IZQ, hace: 'mira' }); k.mira({ x: 2.6, z: -1.2, giro: IZQ });
  },
});

// ---------------- Librería ----------------
SITIOS.libreria = local('libreria', {
  titulo: 'En la librería', foco: [1, -3], sala: { suelo: TARIMA, pared: pintura(0xEDE3CC), rodapie: 1, mRodapie: M.nogal, techo: 'vigas', cada: 1.0 },
  monta(k) {
    estante(k, -1.0, -3.92, 0, 3.2, { que: 'libros', h: 2.6, baldas: 7, k: 1 }); estante(k, 2.1, -3.92, 0, 2.9, { que: 'libros', h: 2.6, baldas: 7, k: 9 }); estante(k, 3.62, -1.75, DER, 3.0, { que: 'libros', h: 2.6, baldas: 7, k: 17 }); estante(k, -3.62, -2.75, IZQ, 1.7, { que: 'libros', h: 2.2, baldas: 6, k: 25 });
    k.pon('mostrador', -2.05, -1.4, IZQ, { w: 1.7, tapa: M.roble }); k.estorba(-3.62, -2.1, -2.2, -0.55); k.pon('registradora', -2.1, -1.95, IZQ, { y: 0.915, s: 0.85, libre: 1 }); k.pon('pilas', -2.05, -1.15, IZQ, { y: 0.915, n: 3, w: 0.7, k: 4, libre: 1 });
    k.pon('mesa_exp', 0.75, -1.2, 0, { w: 1.9, d: 0.9 }); k.pon('pilas', 0.75, -1.2, 0, { y: 0.77, n: 7, w: 1.8, d: 0.22, libre: 1 }); k.pon('pilas', 0.75, -1.2, 0, { y: 0.77, n: 7, w: 1.8, d: -0.2, k: 7, libre: 1 }); k.pon('escalera_mano', 1.1, -3.45, 0, { h: 2.5, libre: 1 });
    k.pon('orejero', 2.95, 0.75, -2.3, {}); k.asiento({ x: 2.9, z: 0.7, y: 0.46, giro: -2.3 }); k.pon('pie', 3.3, 0.05, 0, { libre: 1 }); k.luz(3.3, 1.5, 0.05, 0.5); k.pon('mesa_exp', 0.7, 1.1, 0, { w: 2.0, d: 0.5 }); k.pon('pilas', 0.7, 1.1, 0, { y: 0.77, n: 8, w: 1.9, k: 2, libre: 1 }); k.lam('cromos', 0.8, 1.05, -3.6, 1.75, -0.95, IZQ, { nx: 5, ny: 6, k: 3 }, { det: 2 }); k.lam('mapamural', 1.0, 0.74, -3.6, 1.95, 0.55, IZQ, { txt: 'ATLAS' }, { det: 2 });
    luces(k, [[-0.8, -2.3], [1.6, -2.3], [-1.2, 0.1], [1.0, 0.1]], { m: M.laton });
    k.gente({ papel: 'oficina', x: -2.8, z: -1.35, giro: IZQ, hace: 'atiende', dice: 'libreria' }); k.gente({ papel: 'vecino', x: 2.6, z: -2.2, giro: IZQ, hace: 'mira' }); k.gente({ papel: 'mayor', sienta: 0, hace: 'sentado' }); k.mira({ x: 2.2, z: -3.0, giro: ATRAS }); k.mira({ x: -0.6, z: -3.0, giro: ATRAS }); k.mira({ x: 0.7, z: -0.3, giro: ATRAS });
  },
});

// ---------------- Churrería ----------------
SITIOS.churreria = local('churreria', {
  titulo: 'En la churrería', foco: [0.8, -2.6], sala: { suelo: DAMERO, pared: pintura(0xF3EFE2), zoc: [AZUL2, 1.5], filo: mat(0x2C5B8A, 'liso', 0.4), h: 3.3 },
  monta(k) {
    k.pon('barra', 0.95, -2.2, 0, { w: 5.0, frente: AZUL2 }); k.estorba(-1.62, 3.62, -3.92, -2.2); k.pon('perol', 0.4, -3.5, 0, { w: 1.6 }); k.pon((c) => { c.box(ACERO, 1.8, 0.3, 0.7, 0, 0, 0.36, { b: 0.01, t2: 0.7 }); c.box(ACERO, 0.4, 1.0, 0.36, 0, 0.3, 0.2, { b: 0 }); }, 0.4, -3.92, 0, { y: 2.05, libre: 1 }); k.pon('botellero_bar', 2.5, -3.9, 0, { w: 1.9 }); k.pon('fregadero', -0.95, -3.62, 0, { libre: 1 });
    k.pon('cafetera_bar', 2.5, -2.25, ATRAS, { y: 1.08, libre: 1 }); for (const x of [-0.9, 0.2, 1.1]) k.pon('churros', x, -2.1, 0, { y: 1.08, s: 1.15, libre: 1 }); for (const x of [-0.5, 0.62]) k.pon('chocolate', x, -2.1, 0, { y: 1.08, libre: 1 }); k.pon((c) => COSAS.rueda(c, { r: 0.26, y: 0.03 }), 1.65, -2.15, 0, { y: 1.09, libre: 1 });
    const mesa = (x, z, n, a) => { k.pon('velador_bar', x, z, 0, { puesta: 0 }); k.pon('churros', x + 0.08, z, a, { y: 0.73, libre: 1 }); veces(n, (i) => { const g = a + (i * 2 * PI) / n, u = x + Math.sin(g) * 0.62, v = z + Math.cos(g) * 0.62; k.pon('silla_bar', u, v, g + PI, { m: mat(0x2C5B8A, 'veta', 0.5) }); k.pon('chocolate', x + Math.sin(g) * 0.24, z + Math.cos(g) * 0.24, 0, { y: 0.73, libre: 1 }); k.asiento({ x: u, z: v, y: 0.475, giro: g + PI, mesa: 1 }); }); };
    mesa(0.5, 0.35, 2, IZQ); mesa(2.6, 0.4, 2, IZQ); mesa(-3.0, -1.6, 1, IZQ); k.lam('pizarra', 0.95, 1.05, -3.6, 1.85 + 0.15, -1.6, IZQ, { titulo: 'Desayunos', filas: [['Churros', '1,50'], ['Porras', '1,80'], ['Chocolate', '2,00'], ['Café', '1,30'], ['Zumo', '2,20']] }, { det: 2.2 }); k.lam('rotulo', 1.8, 0.32, 0.4, 2.95, -3.5, 0, { txt: 'RECIÉN HECHOS', fondo: 0x2C5B8A }, { marco: 0, det: 1.8 }); k.pon('reloj_cocina', 3.6, -1.2, DER, { y: 2.1, libre: 1 }); k.lam('lienzo', 0.8, 0.55, 3.6, 2.0, 0.4, DER, { k: 1 }, {});
    for (const [x, z] of [[-0.8, -2.0], [1.2, -2.0], [2.9, -2.0], [-1.4, 0.3], [1.5, 0.3]]) farol(k, x, z, 3.28, 0.9, { cuelga: 0.8, m: mat(0x2C5B8A, 'liso', 0.3) });
    k.gente({ papel: 'churrero', x: 0.35, z: -2.85, giro: 0, hace: 'atiende', dice: 'horno' }); k.gente({ papel: 'vecina', sienta: 0, hace: 'charla' }); k.gente({ papel: 'vecino', sienta: 1, hace: 'charla' }); k.gente({ papel: 'vecina', x: 1.0, z: -1.35, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'mayor', sienta: 4, hace: 'sentado', nivel: 1 });
  },
});

// ---------------- Horno de pan ----------------
SITIOS.horno = () => ({
  base: 0.3, grueso: 1.1, titulo: 'En el horno', foco: [0.6, -1.6], llega: 1.7,
  salas: [{ id: 'horno', P: rect(-3.82, 0.62, -2.92, 0.92), h: 2.75, techo: 'vigas', cada: 0.8, suelo: BARRO, pared: CAL, claro: 0.4, zoc: [AZUL, 1.05], filo: M.nogal }],
  monta(k) {
    k.pon('horno_lena', 0.62, -1.55, DER, { w: 2.3, h: 2.45 }); k.luz(-0.2, 1.1, -1.55, 1.3); k.pon('mostrador', -2.35, -1.55, IZQ, { w: 2.3, tapa: M.marmol }); k.estorba(-3.82, -2.4, -2.8, -0.35); for (const [i, y] of [[0, 0.95], [1, 1.45], [2, 1.95]]) k.pon('balda', -3.65, -1.55, IZQ, { y, w: 2.4, que: i === 2 ? 'dulce' : 'pan', k: i * 3, libre: 1 });
    k.pon((c) => c.box(M.pino, 2.4, 0.86, 0.34, 0, 0, 0, { b: 0.006 }), -3.62, -1.55, IZQ, { libre: 1 }); k.pon('cesta', -2.32, -2.35, 0, { y: 0.915, que: 'pan', libre: 1 }); k.pon('cesta', -2.32, -1.15, 0.6, { y: 0.915, que: 'dulce', s: 0.8, libre: 1 }); k.pon('balanza', -2.38, -1.7, IZQ, { y: 0.915, s: 0.85, libre: 1 });
    k.pon('artesa', -1.05, -2.55, 0, { w: 1.4, s: 0.95 }); k.pon('pala_horno', 0.45, -2.75, 0.2, { libre: 1 }); k.pon('pala_horno', 0.25, -2.8, -0.2, { libre: 1, s: 0.92 }); k.pon('saco', 0.25, 0.55, 0, { g: 0xF6F1E2 }); k.pon('saco', 0.3, 0.0, 0, { g: 0xEBDDB8, pala: 1, s: 0.9 });
    k.lam('pizarra', 0.62, 0.8, -1.95, 1.95, -2.9, 0, { titulo: 'Hoy', filas: [['Hogaza', '2,10'], ['Mollete', '0,60'], ['Rosquillas', '3,00'], ['Magdalenas', '2,50']] }, { det: 2.2 }); k.lam('rotulo', 1.5, 0.28, -0.4, 2.35, -2.9, 0, { txt: 'PAN DE LEÑA', fondo: 0x7A4A2B }, { det: 1.8 }); k.pon('ristra', -0.05, -2.86, 0, { y: 1.3, libre: 1 });
    farol(k, -2.3, -1.4, 2.72, 1, { cuelga: 0.6 }); farol(k, -0.7, -0.6, 2.72, 1, { cuelga: 0.6 });
    k.gente({ papel: 'panadera', x: -2.98, z: -1.5, giro: IZQ, hace: 'atiende', dice: 'horno' }); k.gente({ papel: 'vecina', x: -1.55, z: -1.2, giro: DER, hace: 'compra' }); k.gente({ papel: 'panadero', x: -0.55, z: -1.9, giro: IZQ, hace: 'barra', dice: 'horno', nivel: 1 });
  },
});

// ---------------- Caja de ahorros ----------------
SITIOS.caja = () => ({
  base: 0.3, titulo: 'En la caja de ahorros', foco: [-0.6, -2.4],
  salas: [{ id: 'caja', P: rect(-3.72, 3.72, -3.92, 1.52), h: 3.75, techo: 'moldura', suelo: DAMERO, pared: pintura(0xEFE3C6), zoc: [mat(0xC7B48E, 'marmol', 0.4), 1.2], filo: M.nogal, claro: 0.34 }],
  monta(k) {
    k.pon('ventanilla', -1.25, -2.15, 0, { w: 4.8, n: 3 }); k.estorba(-3.72, 1.2, -3.92, -2.1); [['INGRESOS', -2.85], ['PAGOS', -1.25], ['LIBRETAS', 0.35]].forEach(([t, x]) => k.lam('rotulo', 1.0, 0.15, x, 2.13, -2.1, 0, { txt: t, fondo: 0x7A4A2B, filo: 0xD9AE57 }, { marco: 0, det: 2.2 })); k.pon('caja_fuerte', -1.1, -3.92, 0, { y: 0.02, libre: 1, s: 1.05 }); k.pon('archivador', -3.35, -3.6, 0, { libre: 1 }); k.pon('archivador', -2.85, -3.6, 0, { libre: 1 }); k.pon('archivador', 0.5, -3.6, 0, { libre: 1 });
    k.pon('mesa_of', 2.6, -2.55, 0, { w: 1.5 }); k.pon('silla_of', 2.6, -3.3, 0, {}); k.pon('ordenador', 2.95, -2.6, ATRAS, { y: 0.76, libre: 1 }); for (const x of [2.25, 2.95]) { k.pon('silla_cast', x, -1.75, ATRAS, {}); k.asiento({ x, z: -1.75, y: 0.46, giro: ATRAS }); } k.asiento({ x: 2.6, z: -3.3, y: 0.5, giro: 0 });
    k.pon('espera', -2.5, 1.15, ATRAS, { n: 3, c: 0x7B2430 }); veces(3, (i) => k.asiento({ x: -2.5 + (i - 1) * 0.54, z: 1.13, y: 0.45, giro: ATRAS })); k.pon('kentia', 3.1, 0.85, 0, {}); k.pon('kentia', 1.75, -3.4, 0, { s: 0.85 }); k.pon('kentia', -3.2, -1.2, 0, { s: 0.85 });
    k.lam('rotulo', 3.0, 0.36, 0, 3.0, -3.9, 0, { txt: 'CAJA DE AHORROS', fondo: 0x2F5E46 }, { det: 1.6 }); k.pon('reloj_pared', 1.95, -3.9, 0, { y: 1.9, s: 1.1, libre: 1 }); k.lam('papel', 0.6, 0.8, 3.7, 1.9, -1.2, DER, { txt: ['QUIEN', 'GUARDA', 'HALLA'], tinta: 0x2F5E46 }, { det: 1.8 }); k.pon('arana', 0.2, -0.4, 0, { y: 3.72, libre: 1 }); k.luz(0.2, 2.9, -0.4, 2); farol(k, -2.4, -2.8, 3.73, 1, { cuelga: 1.2 }); farol(k, 0, -2.8, 3.73, 1, { cuelga: 1.2 }); farol(k, 2.6, -2.5, 3.73, 1, { cuelga: 1.3 });
    k.gente({ papel: 'oficinista', x: -1.25, z: -2.75, giro: 0, hace: 'atiende', dice: 'oficina' }); k.gente({ papel: 'oficina', sienta: 2, hace: 'sentado', dice: 'oficina' }); k.gente({ papel: 'vecino', x: -1.2, z: -1.3, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'mayor', sienta: 4, hace: 'sentado' });
  },
});
void PIEDRA; void ORO; void HIDRA; void HIDRA3; void madera;
