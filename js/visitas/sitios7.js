// Los siete edificios más nuevos: confitería, estanco, mercería, taller de azulejos, peña, casa de la música y casino.
// Mismas reglas que js/visitas/sitios.js: en metros, en las coordenadas del modelo (js/pueblo-modelos5.js), y las puertas y ventanas las pone el edificio.
import { mat, madera, M } from '../casa-taller.js';
import { DULCES, epoca } from '../dulces.js';
import { rect, CAL } from './obra.js';
import { ORO } from './cosas.js';
import { SITIOS, DAMERO, HIDRA, HIDRA2, HIDRA3, TARIMA, BARRO, AZUL, AZUL2, farolito as farol, estanteCon as estante, paint as pintura, repite as veces } from './sitios.js';
import { VOCES } from './voces.js';
import './cosas2.js';
import './cosas5.js';
import './cosas6.js';
import './laminas2.js';

const PI = Math.PI, IZQ = PI / 2, DER = -PI / 2, ATRAS = PI, BLANCA = mat(0xF1EEE6, 'liso', 0.3);
const luces = (k, L, y, a = {}) => { for (const [x, z] of L) farol(k, x, z, y, 1, { cuelga: 0.65, m: BLANCA, ...a }); };
const silla = (k, que, x, z, g, y = 0.46, a = {}, mas = {}) => { k.pon(que, x, z, g, a); k.asiento({ x, z, y, giro: g, ...mas }); };
// Sillas alrededor de una mesa, mirando hacia ella
const corro = (k, que, x, z, n, a, r, y, q = {}) => veces(n, (i) => { const g = a + (i * 2 * PI) / n; silla(k, que, x + Math.sin(g) * r, z + Math.cos(g) * r, g + PI, y, q, { mesa: 1 }); });
// Una puerta cerrada, la de la trastienda. m: su madera
const trastienda = (k, x, z, g, m = madera(0x6B4228, 0.45)) => k.pon((c) => { c.box(m, 0.98, 2.16, 0.03, 0, 0, 0.012, { b: 0.01 }); c.box(m, 0.84, 2.08, 0.05, 0, 0, 0.02, { b: 0.01 }); for (const y of [0.18, 1.12]) c.box(m, 0.6, 0.78, 0.012, 0, y, 0.05, { b: 0.012 }); c.esf(M.laton, 0.03, 0.32, 1, 0.07, { seg: 8, n: 5 }); }, x, z, g, { libre: 1 });
const sinDetras = (h) => h.tipo === 'puerta' && h.n[1] < -0.5; // la puerta de detrás se queda cerrada: por dentro es la trastienda

Object.assign(VOCES, {
  confiteria: ['¿Se lo pongo para llevar o se lo toma aquí?', 'Recién salido del obrador.', 'Llévese media docena, que mañana no quedan.', 'La receta es la de mi madre.'],
  estanco: ['¿Sellos? De los bonitos, me quedan pocos.', 'Las postales están ahí, en el expositor.', '¿Le echo la carta al buzón, alcaldesa?', 'El periódico de hoy, calentito.'],
  merceria: ['De ese tono, el hilo número veintitrés.', '¿Cuántos metros le corto?', 'Traiga el botón y le busco el hermano.', 'Con esta lana sale una rebeca preciosa.'],
  azulejos: ['Cada pieza se pinta a mano, sin prisa.', 'Esta hornada sale mañana.', 'El azul es de cobalto, como el de toda la vida.', 'Si quiere, le hago el número de su casa.'],
  pena: ['¡Viva el Betis, manque pierda!', '¿Ha visto usted el partido?', 'Aquí se sufre, pero se sufre en compañía.', 'Este domingo ganamos. Me lo da el corazón.'],
  musica: ['Otra vez desde el compás doce.', 'Contraltos, que casi no se las oye. ¡Y son lo mejor!', 'Respiramos todas a la vez, ¿eh?', 'El concierto, en la plaza, si no llueve.'],
  casino: ['¿Le apetece una partidita?', 'Siéntese, que falta uno para el dominó.', 'El café, aquí, siempre en su punto.', 'Don Anselmo lleva una hora pensando esa jugada.'],
});

// ---------------- Confitería ----------------
SITIOS.confiteria = () => ({
  base: 0.3, titulo: 'En la confitería', foco: [-0.4, -2.6], no: sinDetras,
  salas: [{ id: 'confiteria', P: rect(-3.72, 3.72, -4.42, 2.02), h: 3.35, techo: 'moldura', suelo: DAMERO, pared: pintura(0xF7E9E4), zoc: [mat(0x7DBFB0, 'cal', 0.7), 1.05], filo: M.blanca, claro: 0.38 }],
  monta(k) {
    const e = epoca(), D = DULCES[e], V = mat(0x7DBFB0, 'liso', 0.35), P = ['3,20', '1,80', '2,40', '2,10'];
    // el mostrador de cristal, con los dulces de la época
    k.pon('vitrina_dulces', -2.0, -2.35, 0, { w: 1.9, k: 1, frente: V }); k.pon('vitrina_dulces', -0.05, -2.35, 0, { w: 1.9, k: 3, frente: V }); k.pon('mostrador', 1.75, -2.35, 0, { w: 1.6, m: M.blanca, panel: V, tapa: mat(0xEDE8DE, 'marmol', 0.2) }); k.estorba(-3.0, 3.72, -4.42, -2.45);
    k.pon('registradora', 2.15, -2.4, 0, { y: 0.915, s: 0.85, libre: 1 }); k.pon('rollo_papel', 1.5, -2.45, 0, { y: 0.915, libre: 1 }); k.pon('bombonera', 1.1, -2.3, 0, { y: 0.915, libre: 1 });
    // detrás, tarros, bandejas y cajas
    estante(k, -3.0, -4.42, 0, 1.35, { que: 'tarros', h: 2.45, baldas: 5, densa: 3.6, k: 2, m: M.blanca, fondo: 0xBFD8D0 }); estante(k, 0.2, -4.42, 0, 1.75, { que: 'cajas', h: 2.45, k: 4, m: M.blanca, fondo: 0xBFD8D0, datos: { ny: 2, cols: 8 }, colores: [0xF3DDE0, 0x7DBFB0, 0xF7F3EA, 0xD9A845, 0xE9C9CE, 0xB9D8CF] }); trastienda(k, 1.75, -4.42, 0, M.blanca); estante(k, 3.05, -4.42, 0, 1.2, { que: 'cajas', h: 2.45, k: 9, m: M.blanca, fondo: 0xBFD8D0, datos: { ny: 2, cols: 6 }, colores: [0xF7F3EA, 0x7DBFB0, 0xF3DDE0, 0x2B655C, 0xD9A845] });
    k.lam('rotulo', 1.8, 0.34, 0.2, 2.74, -4.4, 0, { txt: 'CONFITERÍA', fondo: 0x2B655C }, { det: 2 });
    k.lam('pizarra', 0.95, 1.2, -3.7, 1.85, -0.9, IZQ, { titulo: { diario: 'Hoy', semana: 'Cuaresma', santos: 'Los Santos', navidad: 'Navidad' }[e], filas: D.dulces.map((d, i) => [d, P[i % 4]]) }, { det: 2.6 });
    // los escaparates, por dentro
    for (const s of [-1, 1]) { k.pon('mesa_exp', s * 2.45, 1.62, 0, { w: 2.1, d: 0.56, m: M.blanca }); k.pon('tarta', s * 2.45, 1.62, 0, { y: 0.77, c: s < 0 ? 0xF3DDE0 : 0xF7EBCB, pisos: 2, libre: 1 }); k.pon('pasteles', s * 1.8, 1.62, 0, { y: 0.77, k: s + 1, libre: 1 }); k.pon('pasteles', s * 3.12, 1.62, 0, { y: 0.77, k: s + 3, libre: 1 }); }
    // dos mesas para tomarlo allí
    for (const [x, z, a] of [[2.55, 0.05, 0.4], [-2.55, 0.35, -0.5]]) { k.pon('velador_bar', x, z, 0, { puesta: 0 }); k.pon('pasteles', x - 0.05, z, 0.3, { y: 0.73, w: 0.22, d: 0.2, k: 2, libre: 1 }); corro(k, 'silla_bar', x, z, 2, a + IZQ, 0.64, 0.475, { m: mat(0x7DBFB0, 'veta', 0.5) }); }
    k.lam('lienzo', 0.8, 0.6, 3.7, 1.95, -0.4, DER, { k: 3 }, { det: 1.4 }); k.pon('kentia', 3.35, -1.5, 0, { libre: 1 });
    luces(k, [[-1.9, -2.2], [1.6, -2.2], [-2.1, 0.4], [2.1, 0.4]], 3.33, { m: V });
    k.gente({ papel: 'tendera', x: -0.9, z: -3.15, giro: 0, hace: 'atiende', dice: 'confiteria' }); k.gente({ papel: 'vecina', x: -1.4, z: -1.45, giro: ATRAS, hace: 'compra' }); k.gente({ papel: 'mayor', sienta: 0, hace: 'charla', dice: 'dulce' }); k.gente({ papel: 'vecina', sienta: 1, hace: 'charla', dice: 'dulce' }); k.gente({ papel: 'nino', x: 0.35, z: -1.55, giro: ATRAS, hace: 'mira', dice: 'dulce' });
    k.mira({ x: 0.3, z: -1.4, giro: ATRAS }); k.mira({ x: -2.5, z: -0.8, giro: IZQ + PI });
  },
});

// ---------------- Estanco ----------------
const angosta = (id, f) => () => ({ base: 0.3, no: sinDetras, ...f, salas: [{ id, P: rect(-2.2, 2.2, -4.52, 1.12), h: 3.2, techo: 'moldura', claro: 0.38, ...f.sala }] });
SITIOS.estanco = angosta('estanco', {
  titulo: 'En el estanco', foco: [0.6, -2.7], sala: { suelo: HIDRA, pared: pintura(0xEFE2C6), zoc: [mat(0x6E2A2E, 'cal', 0.7), 1.0], filo: M.nogal },
  monta(k) {
    k.pon('mostrador', 0.75, -2.25, 0, { w: 2.75 }); k.estorba(-0.65, 2.2, -4.52, -2.35); k.pon('registradora', 1.55, -2.3, 0, { y: 0.915, s: 0.85, libre: 1 }); k.pon('balanza', 0.1, -2.35, 0, { y: 0.915, s: 0.75, libre: 1 }); k.pon('caja_puros', 0.75, -2.3, 0.1, { y: 0.915, libre: 1 }); k.pon('caja_puros', 1.05, -2.2, -0.2, { y: 0.915, libre: 1 });
    k.pon('cajetillas', -0.35, -4.52, 0, { w: 1.7, h: 1.45, y: 0.95, libre: 1 }); k.pon((c) => { c.box(M.nogal, 4.3, 0.9, 0.42, 0, 0, 0.21, { b: 0.008 }); veces(7, (i) => { c.box(M.castano, 0.54, 0.72, 0.012, -1.83 + i * 0.61, 0.1, 0.426, { b: 0.006 }); c.esf(M.laton, 0.016, -1.62 + i * 0.61, 0.5, 0.445, { seg: 7, n: 5 }); }); }, 0, -4.52, 0, {});
    k.pon('cajas_vacias', 1.8, -4.3, 0, { y: 0.9, s: 0.55, libre: 1 }); k.lam('rotulo', 2.1, 0.34, -0.3, 2.68, -4.5, 0, { txt: 'TABACOS Y SELLOS', fondo: 0x6E2A2E }, { det: 2 });
    // sellos, postales, prensa y lotería
    k.lam('cromos', 0.92, 0.7, 2.18, 1.75, -1.45, DER, { nx: 6, ny: 5, k: 11, fondo: 0xF7F1E0 }, { marco: M.nogal, det: 2.4 }); k.lam('rotulo', 0.92, 0.16, 2.18, 2.24, -1.45, DER, { txt: 'SELLOS PARA COLECCIÓN', fondo: 0xF7F1E0, tinta: 0x6E2A2E, filo: 0x6E2A2E }, { marco: 0, det: 2 });
    k.lam('papel', 0.5, 0.66, -2.18, 1.8, -3.35, IZQ, { txt: ['LOTERÍA', 'DE', 'NAVIDAD'], tinta: 0x6E2A2E, filo: 0xD9A845 }, { det: 1.8 }); k.pon('postales', 1.75, -0.45, 0.3, { r: 0.24 }); k.pon('revistero', -2.2, -1.5, IZQ, { w: 1.5 }); k.lam('mapamural', 0.92, 0.7, -2.18, 2.3, -1.5, IZQ, { txt: 'ESPAÑA' }, { det: 1.8 });
    k.pon('mesa_exp', 0.85, 0.78, 0, { w: 1.9, d: 0.46 }); veces(4, (i) => k.pon('periodico', 0.2 + i * 0.42, 0.78, 0.1 - (i % 3) * 0.1, { y: 0.775 + 0.001 * i, libre: 1 })); k.pon('revistas', 1.65, 0.78, 0.2, { y: 0.775, n: 3, s: 0.6, libre: 1 });
    luces(k, [[0.6, -2.3], [0, -0.3]], 3.18, { m: M.laton });
    k.gente({ papel: 'oficina', x: 0.5, z: -3.1, giro: 0, hace: 'atiende', dice: 'estanco' }); k.gente({ papel: 'mayor', x: 0.95, z: -1.45, giro: ATRAS, hace: 'compra', dice: 'estanco' }); k.mira({ x: 1.3, z: -1.2, giro: DER + PI }); k.mira({ x: -1.4, z: -1.4, giro: IZQ + PI });
  },
});

// ---------------- Mercería ----------------
SITIOS.merceria = angosta('merceria', {
  titulo: 'En la mercería', foco: [0.6, -2.7], sala: { suelo: TARIMA, pared: pintura(0xECE6F2), rodapie: 1, mRodapie: M.blanca },
  monta(k) {
    k.pon('mostrador', 0.75, -2.2, 0, { w: 2.75, tapa: M.roble }); k.estorba(-0.65, 2.2, -4.52, -2.3); k.pon('metro_tijeras', 0.35, -2.25, 0, { y: 0.915, libre: 1 }); k.pon('hilos', 1.65, -2.3, 0, { y: 0.915, w: 0.6, libre: 1 }); k.pon('doblada', -0.25, -2.25, 0.2, { y: 0.915, n: 3, k: 2, libre: 1 });
    k.pon('botonera', -1.25, -4.52, 0, { w: 1.6, h: 1.0 }); k.pon('madejas', -1.25, -4.52, 0, { w: 1.7, ny: 5, y: 1.1, libre: 1 }); k.pon('botonera', 1.1, -4.52, 0, { w: 1.9, h: 0.85, m: M.nogal }); k.pon('maniqui', 1.75, -3.95, -0.4, { c: 0x6B5D92, panuelo: 0xF1E3B8 });
    k.pon('rollos_tela', 2.2, -0.75, DER, { w: 1.9, filas: 3 }); k.pon('cintas', -2.2, -1.75, IZQ, { w: 1.5, filas: 4, y: 2.2, libre: 1 }); k.pon((c) => { c.box(M.nogal, 1.6, 0.8, 0.34, 0, 0, 0.17, { b: 0.008 }); veces(6, (i) => { c.box(M.castano, 0.48, 0.34, 0.012, -0.52 + (i % 3) * 0.52, 0.05 + Math.floor(i / 3) * 0.38, 0.346, { b: 0.006 }); c.esf(M.laton, 0.015, -0.52 + (i % 3) * 0.52, 0.22 + Math.floor(i / 3) * 0.38, 0.362, { seg: 7, n: 5 }); }); }, -2.2, -1.75, IZQ, {});
    k.lam('rotulo', 1.6, 0.3, 0.75, 2.78, -4.5, 0, { txt: 'HILOS Y LANAS', fondo: 0x6B5D92, tinta: 0xFBF3E0 }, { det: 2 }); k.lam('corte', 0.9, 0.6, 2.18, 2.4, -2.9, DER, { n: 2, k: 1, fondo: 0xF1ECF6 }, { det: 1.6 });
    // la máquina, junto al escaparate
    k.pon('coser', 0.75, 0.62, ATRAS, {}); silla(k, 'silla_cast', 0.75, -0.02, 0, 0.46); k.pon('costurero', 1.65, 0.75, -0.4, {});
    luces(k, [[0.5, -2.2], [-0.2, -0.3]], 3.18, { m: mat(0x6B5D92, 'liso', 0.35) });
    k.gente({ papel: 'tendera', x: 0.6, z: -3.0, giro: 0, hace: 'atiende', dice: 'merceria' }); k.gente({ papel: 'vecina', x: 0.05, z: -1.45, giro: ATRAS, hace: 'compra', dice: 'merceria' }); k.gente({ papel: 'vecina', sienta: 0, hace: 'sentado', dice: 'merceria' }); k.mira({ x: -1.3, z: -3.6, giro: ATRAS }); k.mira({ x: -1.35, z: -1.75, giro: IZQ + PI });
  },
});

// ---------------- Taller de azulejos ----------------
SITIOS.azulejos = () => ({
  base: 0.3, titulo: 'En el taller de azulejos', foco: [-4, -3.4],
  salas: [{ id: 'taller', P: rect(-6.92, 0.92, -6.22, -0.18), h: 3.6, techo: 'vigas', cada: 1.0, suelo: BARRO, pared: CAL, zoc: [AZUL, 1.15], filo: AZUL2, claro: 0.4 }],
  monta(k) {
    // el horno y el torno, al fondo a la izquierda
    k.pon('horno_ceramica', -6.1, -6.22, 0, {}); k.pon('torno_alfarero', -5.9, -2.05, IZQ, {}); silla(k, 'taburete_bar', -5.15, -2.05, IZQ + PI, 0.62, { s: 0.82 }); k.pon('pella', -6.55, -3.35, 0.2, {}); k.pon('pella', -6.5, -0.65, 1.2, {}); k.pon('macetas_barro', -4.3, -5.95, 0, { n: 3 });
    // la mesa de pintar
    k.pon('mesa_pintor', -3.6, -3.5, 0, { w: 1.9 }); silla(k, 'silla_cast', -3.95, -4.15, 0, 0.46, {}, { mesa: 1 }); silla(k, 'silla_cast', -3.2, -2.85, ATRAS, 0.46, {}, { mesa: 1 }); farol(k, -3.6, -3.5, 3.4, 1, { cuelga: 1.15, m: mat(0x2F4A6B, 'liso', 0.35) });
    // estanterías con lo ya cocido
    for (const y of [0.35, 0.78]) k.pon('balda_loza', -1.9, -6.22, 0, { y, w: 3.4, libre: y > 0.5 ? 1 : 0 }); estante(k, 0.35, -6.22, 0, 1.0, { que: 'tarros', h: 2.3, baldas: 5, densa: 3.6, k: 6 });
    veces(3, (i) => k.pon('loza_pintada', -6.9, -1.05 + i * 0.36, IZQ, { q: 'plato', k: i, y: 1.55, libre: 1 }));
    // los paños de muestra, a los lados de la puerta, y el mostrador
    [[-6.2, AZUL], [-5.2, HIDRA2], [-4.2, AZUL2]].forEach(([x, m]) => k.pon('muestra', x, -0.18, ATRAS, { y: 2.55, w: 0.78, h: 0.78, m, libre: 1 })); [[-5.7, HIDRA3], [-4.7, HIDRA]].forEach(([x, m]) => k.pon('muestra', x, -0.18, ATRAS, { y: 1.55, w: 0.5, h: 0.5, m, libre: 1 }));
    k.pon('mostrador', -0.3, -1.95, DER, { w: 1.7, tapa: M.roble }); k.estorba(-0.3, 0.92, -2.8, -1.1); k.pon('loza_pintada', -0.25, -1.45, DER, { y: 0.915, k: 1, libre: 1 }); k.pon('loza_pintada', -0.25, -1.75, DER, { y: 0.915, k: 3, q: 'plato', libre: 1 }); k.pon('carpetas', -0.25, -2.35, DER, { y: 0.915, n: 2, libre: 1 });
    k.pon('mesa_exp', -0.35, -0.5, 0, { w: 1.7, d: 0.46 }); veces(4, (i) => k.pon('loza_pintada', -0.95 + i * 0.4, -0.5, 0, { y: 0.77, k: i, q: i % 2 ? 'plato' : null, libre: 1 }));
    k.lam('rotulo', 1.5, 0.3, 0.9, 2.75, -2.6, DER, { txt: 'PINTADO A MANO', fondo: 0xF7F4EA, tinta: 0x2F63A8, filo: 0x2F63A8 }, { det: 1.8 }); k.lam('papel', 0.5, 0.66, -6.9, 2.35, -3.2, IZQ, { txt: ['HORNADA', 'LOS', 'JUEVES'], tinta: 0x2F63A8 }, { det: 1.8 });
    luces(k, [[-5.7, -2.4], [-1.4, -4.6], [-1.6, -1.6]], 3.4, { m: mat(0x2F4A6B, 'liso', 0.35) });
    k.gente({ papel: 'vecino', sienta: 0, hace: 'sentado', dice: 'azulejos' }); k.gente({ papel: 'maestra', sienta: 1, hace: 'sentado', dice: 'azulejos' }); k.gente({ papel: 'tendera', x: 0.35, z: -1.95, giro: DER, hace: 'atiende', dice: 'azulejos' }); k.gente({ papel: 'vecina', x: -1.6, z: -5.3, giro: ATRAS, hace: 'mira' });
    k.mira({ x: -5.0, z: -1.2, giro: 0 }); k.mira({ x: -5.6, z: -4.4, giro: ATRAS });
  },
});

// ---------------- Peña bética ----------------
SITIOS.pena = () => ({
  base: 0.3, titulo: 'En la peña', foco: [1.6, -5], no: sinDetras,
  salas: [{ id: 'pena', P: rect(-4.42, 4.42, -6.82, 0.82), h: 3.5, techo: 'vigas', cada: 1.1, suelo: HIDRA2, pared: pintura(0xF3F0E2), zoc: [mat(0x1F7A4A, 'cal', 0.7), 1.2], filo: M.blanca, claro: 0.38 }],
  monta(k) {
    const V = 0x1F7A4A;
    k.pon('barra', 2.2, -5.15, 0, { w: 4.2 }); k.pon('barra', 0.12, -5.98, DER, { w: 1.4 }); k.pon('botellero_bar', 2.35, -6.8, 0, { w: 3.9 }); k.estorba(0.0, 4.42, -6.82, -5.2); k.pon('cafetera_bar', 1.0, -6.58, 0, { y: 0.91, libre: 1 }); k.pon('grifo', 2.0, -5.2, 0, { y: 1.07, libre: 1 }); k.pon('vitrina_tapas', 3.4, -5.22, 0, { y: 1.07, w: 1.2, libre: 1 }); k.pon('copas', 1.2, -5.3, 0, { y: 1.07, libre: 1 }); k.pon('servilletero', 0.6, -5.05, 0, { y: 1.07, libre: 1 }); k.pon('tapa_mesa', 1.55, -5.02, 0.6, { y: 1.07, libre: 1 });
    for (const x of [0.6, 1.5, 2.4, 3.3]) { k.pon('taburete_bar', x, -4.52, 0, {}); k.asiento({ x, z: -4.52, y: 0.8, giro: ATRAS, alto: 1 }); }
    const mesa = (x, z, n, a, q) => { k.pon('velador_bar', x, z, 0, { k: a, puesta: q }); corro(k, 'silla_bar', x, z, n, a, 0.62, 0.475); }; mesa(0.6, -0.75, 3, 0.3, 1); mesa(2.9, -0.7, 3, 0.9, 1); mesa(0.7, -2.75, 3, 1.4, 1); mesa(2.9, -2.8, 2, 0, 1);
    k.pon('futbolin', -2.75, -5.1, 0, {}); farol(k, -2.75, -5.1, 3.3, 1, { cuelga: 1.1, m: mat(V, 'liso', 0.35) });
    // las copas, las camisetas y las bufandas
    k.pon('vitrina_copas', -4.42, -1.8, IZQ, { w: 1.15, c: V }); k.pon('vitrina_copas', -4.42, -4.2, IZQ, { w: 1.15, c: V }); k.pon('balon', -4.1, 0.35, 0, { y: 0, libre: 1 });
    k.pon('camiseta', -1.4, -6.82, 0, { y: 2.75, c: V, libre: 1 }); k.pon('camiseta', -3.85, -6.82, 0, { y: 2.75, c: V, libre: 1 });
    for (const [x, z, g] of [[-4.42, -1.8, IZQ], [-4.42, -4.2, IZQ], [4.42, -4.2, DER], [0, -6.82, 0], [-2.8, -6.82, 0]]) k.pon('bufanda', x, z, g, { y: 3.22, c: V, libre: 1 }); veces(4, (i) => k.pon('banderin', 4.42, -4.65 + i * 0.3, DER, { y: 2.6, c: V, libre: 1 }));
    // la tele grande, con el partido
    k.pon((c) => { c.box(M.negra, 1.16, 0.7, 0.05, 0, 0, 0.09, { b: 0.012 }); c.box(M.negra, 0.3, 0.3, 0.09, 0, 0.2, 0, { b: 0 }); }, 4.42, -1.8, DER, { y: 1.75, libre: 1 }); k.lam('partido', 1.09, 0.62, 4.297, 2.1, -1.8, DER, {}, { marco: 0, luz: 1, det: 1.8 }); k.luz(3.9, 2.4, -1.8, 0.35);
    k.lam('rotulo', 1.5, 0.32, 2.35, 3.1, -6.8, 0, { txt: 'PEÑA BÉTICA', fondo: V, tinta: 0xF7F5EE, filo: 0xF7F5EE }, { det: 2 }); k.lam('papel', 0.5, 0.66, -4.4, 1.9, 0.35, IZQ, { txt: ['DOMINGO', 'PARTIDO', '18:30'], tinta: V, filo: V }, { det: 1.8 });
    for (const [x, z] of [[1.0, -5.2], [2.9, -5.2], [0.65, -0.75], [2.9, -0.75], [0.7, -2.75], [2.9, -2.8]]) farol(k, x, z, 3.3, 0.8, { cuelga: 0.95, m: mat(V, 'liso', 0.35) });
    k.gente({ papel: 'camarero', x: 1.7, z: -5.85, giro: 0, hace: 'atiende', dice: 'pena' }); k.gente({ papel: 'vecino', sienta: 1, hace: 'sentado', dice: 'pena' }); k.gente({ papel: 'vecino', sienta: 5, hace: 'charla', dice: 'pena' }); k.gente({ papel: 'mayor', sienta: 6, hace: 'charla', dice: 'pena' }); k.gente({ papel: 'vecina', sienta: 10, hace: 'sentado', dice: 'pena' }); k.gente({ papel: 'vecino', sienta: 12, hace: 'sentado', dice: 'pena' });
    k.gente({ papel: 'corto', x: -2.75, z: -4.35, giro: ATRAS, hace: 'mira' }); k.gente({ papel: 'nino', x: -2.6, z: -5.85, giro: 0, hace: 'mira' }); k.mira({ x: -3.2, z: -1.8, giro: IZQ + PI }); k.mira({ x: 3.0, z: -1.8, giro: DER + PI });
  },
});

// ---------------- Casa de la música ----------------
SITIOS.musica = () => ({
  base: 0.3, titulo: 'En la casa de la música', foco: [0, -4.6], no: sinDetras,
  salas: [{ id: 'ensayo', titulo: 'En la sala de ensayo', P: rect(-5.92, 5.92, -6.82, 0.82), h: 5.1, techo: 'vigas', cada: 1.2, suelo: TARIMA, pared: pintura(0xF1E6C9), zoc: [M.castano, 1.1], filo: M.oscura, claro: 0.36 }],
  monta(k) {
    // la grada del coro, con tres escalones
    k.pon((c) => { veces(3, (i) => { c.box(M.roble, 5.6, 0.24 * (i + 1) - 0.04, 0.72, 0, 0, 1.84 - i * 0.72, { b: 0 }); c.box(M.castano, 5.64, 0.04, 0.74, 0, 0.24 * (i + 1) - 0.04, 1.84 - i * 0.72, { b: 0.006 }); }); }, 0, -6.62, 0, { libre: 1 }); k.estorba(-2.82, 2.82, -6.82, -4.38);
    const F = [['vecina', 'maestra', 'mayor', 'vecina', 'oficina'], ['vecina', 'tendera', 'vecina', 'maestra'], ['vecino', 'mayor', 'vecino', 'oficina', 'vecino']]; F.forEach((f, j) => f.forEach((p, i) => k.gente({ papel: p, x: (i - (f.length - 1) / 2) * 0.98, z: -4.78 - j * 0.72, giro: ((f.length - 1) / 2 - i) * 0.09, hace: 'atiende', dice: 'musica', sube: 0.24 * (j + 1), solo: 1 })));
    // la directora, el piano y los atriles
    k.pon('atril_musica', 0, -3.35, ATRAS, {}); k.gente({ papel: 'maestra', x: 0, z: -2.72, giro: ATRAS, hace: 'atiende', dice: 'musica' }); k.pon('piano', 4.35, -4.6, -0.9, {}); silla(k, 'banqueta', 3.72, -4.1, -0.9 + PI, 0.48); k.pon('metronomo', 4.75, -4.75, -0.9, { y: 1.27, libre: 1 });
    // la banda, a la izquierda, con sus instrumentos
    [[-4.6, -4.7, 0.95], [-4.75, -3.55, 1.15], [-4.75, -2.4, 1.4], [-3.7, -2.9, 1.2]].forEach(([x, z, g]) => { silla(k, 'silla_apilable', x, z, g, 0.45); k.pon('atril_musica', x + Math.sin(g) * 0.72, z + Math.cos(g) * 0.72, g + PI, {}); }); k.pon('bombo', -5.35, -5.55, 0.9, {}); k.pon('caja_tambor', -4.3, -5.9, 0.6, {}); k.pon('platillos', -3.45, -6.2, 0.4, {}); k.pon('tuba', -5.45, -1.35, 1.2, {});
    k.pon('contrabajo', 5.45, -6.3, -0.7, {}); k.pon('pano_vientos', 5.92, -1.8, DER, { w: 1.1, libre: 1 }); k.pon('guitarra', 5.6, -2.9, DER, {});
    // el pentagrama de la pared, el mismo de la fachada
    k.lam('pentagrama', 2.5, 0.74, 0, 3.55, -6.8, 0, {}, { marco: M.nogal, det: 1.6 }); k.lam('papel', 0.6, 0.8, 2.15, 2.1, 0.8, ATRAS, { txt: ['CORO', 'MARTES', 'Y JUEVES'], tinta: 0x2F4A6B, filo: 0xD9A845 }, { det: 1.8 });
    estante(k, 4.15, 0.82, ATRAS, 1.0, { que: 'libros', h: 0.85, baldas: 2, k: 40 }); k.pon('gramofono', 4.15, 0.6, ATRAS, { y: 0.86, libre: 1 }); veces(6, (i) => silla(k, 'silla_apilable', -4.6 + (i % 3) * 0.72, -0.65 + Math.floor(i / 3) * 0.75, ATRAS, 0.45)); veces(3, (i) => silla(k, 'silla_apilable', 2.0 + i * 0.72, -0.75, ATRAS, 0.45));
    for (const [x, z] of [[-3.4, -4.2], [0, -4.2], [3.4, -4.2], [-3.4, -0.9], [3.4, -0.9]]) farol(k, x, z, 4.9, 1.35, { cuelga: 1.35, m: M.laton }); k.pon('aspidistra', 5.4, 0.35, 0, { libre: 1 });
    k.gente({ papel: 'vecino', sienta: 1, hace: 'sentado', dice: 'musica' }); k.gente({ papel: 'corto', sienta: 2, hace: 'sentado', dice: 'musica' }); k.gente({ papel: 'mayor', sienta: 6, hace: 'sentado', dice: 'musica' }); k.gente({ papel: 'vecina', sienta: 0, hace: 'sentado', dice: 'musica' }); k.mira({ x: 0, z: -1.4, giro: ATRAS });
  },
});

// ---------------- Casino ----------------
// Las mesas de juego: al tocar un tablero se abre su partida (la pantalla del pueblo escucha 'pueblo:juego' y vuelve aquí al terminar)
const MESAS = [['ajedrez', 1.9, -0.35], ['domino', 4.45, -0.35], ['cartas', 1.9, -2.75], ['damas', 4.45, -2.75], ['parchis', -1.55, -4.9]], JUEGO = { cartas: 'escoba' };
SITIOS.casino = () => ({
  base: 0.3, titulo: 'En el casino', foco: [1.8, -3], no: sinDetras,
  salas: [{ id: 'salon', titulo: 'En el salón del casino', P: rect(-6.12, 6.12, -6.92, 1.52), h: 3.85, techo: 'moldura', suelo: DAMERO, pared: pintura(0xEAD9B6), zoc: [M.caoba, 1.05], filo: ORO, claro: 0.36 }],
  monta(k) {
    const G = 0x6E1F28;
    for (const [j, x, z] of MESAS) { k.pon('mesa_tablero', x, z, 0, { j }); corro(k, 'silla_casino', x, z, j === 'ajedrez' || j === 'damas' ? 2 : 4, j === 'ajedrez' || j === 'damas' ? 0 : IZQ, 0.78, 0.46, { c: G }); farol(k, x, z, 3.83, 0.9, { cuelga: 1.35, m: mat(0x1F6B4A, 'liso', 0.3) }); }
    // el billar, con su lámpara y los tacos
    k.pon('billar', -4.1, -5.0, IZQ, {}); k.pon('lampara_billar', -4.1, -5.0, IZQ, { y: 3.8, h: 1.7, libre: 1 }); k.luz(-4.1, 1.9, -5.0, 1.3); k.pon('tacos', -6.12, -4.05, IZQ, { libre: 1 });
    // el rincón de leer, junto a la chimenea
    k.pon('chimenea', -5.78, -1.35, IZQ, {}); k.luz(-5.2, 0.6, -1.35, 0.5); k.pon('estera', -3.6, -0.55, 0, { w: 3.0, d: 2.2, libre: 1, c: 0x7B2430 }); silla(k, 'butacon', -4.15, -2.0, 0.55, 0.45); silla(k, 'orejero', -4.2, 0.45, 2.6, 0.46); k.pon('chester', -2.75, 0.95, ATRAS, {}); veces(2, (i) => k.asiento({ x: -3.15 + i * 0.8, z: 0.9, y: 0.45, giro: ATRAS })); k.pon('velador', -3.3, -0.55, 0, { s: 0.8 }); k.pon('periodico', -3.3, -0.55, 0.3, { y: 0.6, libre: 1 }); k.pon('prensa_mesa', -1.35, 1.52, ATRAS, { libre: 1 });
    // la barra del café
    k.pon('barra', 4.0, -5.3, 0, { w: 4.0 }); k.pon('barra', 2.05, -6.1, DER, { w: 1.4 }); k.pon('botellero_bar', 3.38, -6.9, 0, { w: 1.1 }); k.pon('botellero_bar', 5.58, -6.9, 0, { w: 1.0 }); k.estorba(1.95, 6.12, -6.92, -5.35); k.pon('cafetera_bar', 3.1, -5.4, 0, { y: 1.07, libre: 1 }); k.pon('copas', 4.5, -5.4, 0, { y: 1.07, libre: 1 }); k.pon('servilletero', 5.4, -5.2, 0, { y: 1.07, libre: 1 }); for (const x of [3.0, 4.0, 5.0]) { k.pon('taburete_bar', x, -4.65, 0, {}); k.asiento({ x, z: -4.65, y: 0.8, giro: ATRAS, alto: 1 }); }
    k.pon('arana', 0, -2.2, 0, { y: 3.83, libre: 1 }); k.luz(0, 2.9, -2.2, 2); k.pon('kentia', 5.7, 1.1, 0, { libre: 1 }); k.pon('kentia', -5.7, 1.1, 0, { libre: 1 }); k.pon('aspidistra', 1.35, -6.5, 0, { libre: 1 });
    k.lam('lienzo', 1.2, 0.85, 6.1, 2.15, -1.35, DER, { k: 4 }, { marco: ORO, det: 1.4 }); k.lam('lienzo', 1.0, 0.75, 6.1, 2.15, -4.05, DER, { k: 2 }, { marco: ORO, det: 1.4 }); k.lam('rotulo', 0.62, 0.3, -1.35, 2.75, 1.5, ATRAS, { txt: 'PRENSA', fondo: 0x3A5A4A }, { det: 1.8 }); k.pon('reloj_pared', 1.35, 1.5, ATRAS, { y: 1.7, libre: 1 }); k.lam('papel', 0.5, 0.66, 1.12, 1.85, -6.9, 0, { txt: ['CAMPEONATO', 'DE', 'DOMINÓ'], tinta: G, filo: 0xD9A845 }, { det: 1.8 });
    k.gente({ papel: 'camarero', x: 3.8, z: -6.0, giro: 0, hace: 'atiende', dice: 'casino' }); [[0, 'mayor'], [2, 'mayor'], [3, 'vecino'], [4, 'mayor'], [6, 'oficina'], [8, 'vecina'], [10, 'vecino'], [18, 'mayor']].forEach(([s, p]) => k.gente({ papel: p, sienta: s, hace: 'sentado', dice: 'casino' })); k.gente({ papel: 'vecino', x: -2.85, z: -5.6, giro: IZQ + PI, hace: 'mira', dice: 'casino' });
    k.mira({ x: 3.2, z: -1.55, giro: 0 }); k.mira({ x: -2.6, z: -4.2, giro: IZQ + PI });
    // o: de dónde se mira · w: hacia dónde, en metros del edificio
    const Y = k.base + 0.78; return { toca(o, w) { let m = null; if (w.y > -0.02) return m; const t = (Y - o.y) / w.y; if (t < 0.2 || t > 5) return m; const x = o.x + w.x * t, z = o.z + w.z * t; for (const [j, a, b] of MESAS) if (Math.abs(x - a) < 0.44 && Math.abs(z - b) < 0.44) m = { d: t, hace: () => document.dispatchEvent(new CustomEvent('pueblo:juego', { detail: JUEGO[j] || j })) }; return m; } };
  },
});
