// Datos y reglas de la casa propia: planos, catálogo de muebles, colocación, precios, mudanza y guardado.
// No dibuja nada: los modelos están en casa-muebles*.js y la vista 3D en casa3d.js.
// La casa va dentro de cada pueblo (t.hogar), así que usa sus monedas y su dificultad y entra sola en la copia de seguridad.
import { town, saveTown, level, byId as EDIF } from './pueblo-datos.js';
import { MEDIDAS } from './casa-medidas.js';

// ---------------- Planos ----------------
// Medidas en metros; x hacia la derecha y z hacia la calle (la fachada mira a +Z).
// sala: [x0, z0, x1, z1] por dentro. Entre dos salas quedan 16 cm de tabique y por fuera 40 cm de muro.
// puertas: [sala, sala, centro, ancho, alto, tipo] · fuera: [sala, lado, centro, ancho, alto, desde el suelo, tipo]
export const TABIQUE = 0.16, MURO = 0.4, ALTO = 2.9, OJOS = 1.56;
const s = (id, n, q, tipo, e, o = {}) => ({ id, n, q, tipo, e, ...o });
const E1 = { s: 'barro', p: 'cal', z: 'almagra' }, EC = { s: 'hidra2', p: 'cal', z: 'azulejo' }, ED = { s: 'barro', p: 'cal', z: '', c: 'crudo' }, EB = { s: 'damero', p: 'cal', z: 'azulejo' }, EP = { s: 'empedrado', p: 'cal', z: 'anil' }, EH = { s: 'hidra', p: 'cal', z: '' };
export const PLANOS = [
  { id: 'casita', n: 'Casa encalada', d: 'Una sala con su cocina, un dormitorio y un aseo. Para empezar.', cost: 0, ed: ['casa', 'casita'], salas: [
    s('sala', 'Sala y cocina', [0, 0, 5.0, 4.8], 'sala', E1), s('dorm', 'Dormitorio', [5.16, 1.96, 8.6, 4.8], 'dorm', ED), s('aseo', 'Aseo', [5.16, 0, 8.6, 1.8], 'bano', EB)],
    puertas: [['sala', 'dorm', 2.6, 0.9, 2.1, 'puerta'], ['sala', 'aseo', 0.85, 0.8, 2.1, 'puerta']],
    fuera: [['sala', 'S', 1.0, 1.0, 2.15, 0, 'calle'], ['sala', 'S', 3.3, 1.0, 1.25, 0.95, 'ventana'], ['dorm', 'S', 6.9, 1.0, 1.25, 0.95, 'ventana'], ['sala', 'N', 3.6, 0.8, 0.9, 1.25, 'ventana'], ['aseo', 'E', 0.9, 0.6, 0.6, 1.5, 'ventana']] },
  { id: 'corral', n: 'Casa con corral', d: 'Sala, cocina aparte, dormitorio, baño y un corral para las macetas.', cost: 600, ed: ['casa2', 'hilera', 'chalet'], salas: [
    s('sala', 'Sala', [0, 4.2, 5.2, 8.4], 'sala', E1), s('dorm', 'Dormitorio', [5.36, 4.2, 9.2, 8.4], 'dorm', ED), s('cocina', 'Cocina', [0, 0, 5.2, 4.04], 'cocina', EC), s('bano', 'Baño', [5.36, 2.3, 9.2, 4.04], 'bano', EB), s('corral', 'Corral', [5.36, -1.4, 9.2, 2.14], 'patio', EP, { cielo: 1 })],
    puertas: [['sala', 'cocina', 1.2, 1.1, 2.15, 'arco'], ['sala', 'dorm', 5.4, 0.9, 2.1, 'puerta'], ['dorm', 'bano', 8.4, 0.8, 2.1, 'puerta'], ['cocina', 'corral', 1.2, 1.0, 2.1, 'puerta']],
    fuera: [['sala', 'S', 1.0, 1.0, 2.15, 0, 'calle'], ['sala', 'S', 3.4, 1.0, 1.35, 0.9, 'ventana'], ['dorm', 'S', 7.3, 1.0, 1.35, 0.9, 'ventana'], ['cocina', 'N', 2.6, 1.1, 1.0, 1.2, 'ventana'], ['bano', 'E', 3.2, 0.6, 0.6, 1.5, 'ventana']] },
  { id: 'patio', n: 'Casa con patio', d: 'Zaguán, sala, cocina, dos dormitorios, baño y un patio con arcos.', cost: 1500, ed: ['patio', 'pisos', 'casona'], salas: [
    s('sala', 'Sala', [0, 5.0, 5.4, 9.4], 'sala', EH), s('zaguan', 'Zaguán', [5.56, 5.0, 7.6, 9.4], 'paso', { s: 'hidra', p: 'cal', z: 'azulejo' }), s('dorm', 'Dormitorio', [7.76, 5.0, 11.8, 9.4], 'dorm', ED), s('cocina', 'Cocina', [0, 0, 4.4, 4.84], 'cocina', EC), s('patio', 'Patio', [4.56, 0, 8.4, 4.84], 'patio', { s: 'empedrado', p: 'cal', z: 'azulejo' }, { cielo: 1 }), s('bano', 'Baño', [8.56, 0, 11.8, 1.9], 'bano', EB), s('cuarto', 'Cuarto pequeño', [8.56, 2.06, 11.8, 4.84], 'dorm', ED)],
    puertas: [['sala', 'zaguan', 7.6, 1.1, 2.15, 'arco'], ['zaguan', 'dorm', 6.2, 0.9, 2.1, 'puerta'], ['zaguan', 'patio', 6.6, 1.5, 2.3, 'arco'], ['sala', 'cocina', 1.3, 1.0, 2.15, 'arco'], ['cocina', 'patio', 2.6, 1.0, 2.1, 'puerta'], ['patio', 'cuarto', 3.6, 0.9, 2.1, 'puerta'], ['dorm', 'cuarto', 10.9, 0.9, 2.1, 'puerta'], ['cuarto', 'bano', 9.4, 0.8, 2.1, 'puerta']],
    fuera: [['zaguan', 'S', 6.58, 1.2, 2.3, 0, 'calle'], ['sala', 'S', 1.5, 1.0, 1.5, 0.8, 'ventana'], ['sala', 'S', 4.0, 1.0, 1.5, 0.8, 'ventana'], ['dorm', 'S', 9.8, 1.0, 1.5, 0.8, 'ventana'], ['cocina', 'O', 2.3, 1.0, 1.0, 1.2, 'ventana'], ['cuarto', 'E', 3.4, 0.9, 1.1, 1.0, 'ventana'], ['bano', 'E', 0.9, 0.6, 0.6, 1.5, 'ventana']] },
  { id: 'casona', n: 'Casa señorial', d: 'Salón, comedor, biblioteca, dos alcobas y un gran patio en medio.', cost: 3000, alto: 3.3, ed: ['casona'], salas: [
    s('salon', 'Salón', [0, 8.6, 5.84, 13.4], 'sala', { s: 'damero', p: 'papelv', z: 'madera' }), s('zaguan', 'Zaguán', [6.0, 8.6, 9.0, 13.4], 'paso', { s: 'damero', p: 'cal', z: 'azulejo' }), s('comedor', 'Comedor', [9.16, 8.6, 15, 13.4], 'comedor', { s: 'hidra', p: 'papela', z: 'madera' }),
    s('alcoba', 'Alcoba', [0, 3.9, 4.6, 8.44], 'dorm', { s: 'tarima', p: 'papelc', z: '' }), s('patio', 'Patio', [4.76, 3.76, 10.24, 8.44], 'patio', { s: 'empedrado', p: 'cal', z: 'azulejo' }, { cielo: 1 }), s('biblio', 'Biblioteca', [10.4, 2.76, 15, 8.44], 'estudio', { s: 'tarima', p: 'salvia', z: 'madera' }),
    s('dorm2', 'Segunda alcoba', [0, 0, 4.6, 3.74], 'dorm', { s: 'tarima', p: 'rosa', z: '' }), s('cocina', 'Cocina', [4.76, 0, 10.24, 3.6], 'cocina', EC), s('bano', 'Baño', [10.4, 0, 15, 2.6], 'bano', EB)],
    puertas: [['salon', 'zaguan', 11.6, 1.3, 2.4, 'arco'], ['zaguan', 'comedor', 11.6, 1.3, 2.4, 'arco'], ['zaguan', 'patio', 7.5, 1.8, 2.6, 'arco'], ['patio', 'alcoba', 5.6, 0.95, 2.2, 'puerta'], ['patio', 'cocina', 7.5, 1.1, 2.2, 'arco'], ['patio', 'biblio', 6.0, 1.1, 2.3, 'puerta'], ['comedor', 'biblio', 13.4, 1.0, 2.2, 'puerta'], ['alcoba', 'dorm2', 3.4, 0.9, 2.1, 'puerta'], ['biblio', 'bano', 11.2, 0.85, 2.1, 'puerta'], ['salon', 'alcoba', 3.6, 0.95, 2.2, 'puerta']],
    fuera: [['zaguan', 'S', 7.5, 1.5, 2.5, 0, 'calle'], ['salon', 'S', 1.6, 1.1, 1.9, 0.55, 'ventana'], ['salon', 'S', 4.3, 1.1, 1.9, 0.55, 'ventana'], ['comedor', 'S', 10.7, 1.1, 1.9, 0.55, 'ventana'], ['comedor', 'S', 13.4, 1.1, 1.9, 0.55, 'ventana'], ['alcoba', 'O', 6.2, 1.0, 1.6, 0.8, 'ventana'], ['dorm2', 'O', 1.9, 1.0, 1.5, 0.8, 'ventana'], ['cocina', 'N', 7.5, 1.2, 1.0, 1.25, 'ventana'], ['biblio', 'E', 5.6, 1.1, 1.8, 0.7, 'ventana'], ['bano', 'N', 12.8, 0.8, 0.8, 1.5, 'ventana']] },
  { id: 'cortijo', n: 'Cortijo', d: 'Lo más grande: diez estancias, bodega y un patio de labor.', cost: 5000, alto: 3.2, ed: ['cortijo'], salas: [
    s('salon', 'Salón', [0, 10, 7, 15.4], 'sala', { s: 'barro', p: 'cal', z: 'almagra' }), s('zaguan', 'Zaguán', [7.16, 10, 10.4, 15.4], 'paso', { s: 'barro', p: 'cal', z: 'azulejo' }), s('cocina', 'Cocina grande', [10.56, 10, 18, 15.4], 'cocina', { s: 'barro', p: 'cal', z: 'azulejo' }),
    s('alcoba', 'Alcoba', [0, 5.2, 4.84, 9.84], 'dorm', { s: 'barro', p: 'cal', z: 'anil' }), s('patio', 'Patio', [5.0, 4.4, 13.0, 9.84], 'patio', { s: 'empedrado', p: 'cal', z: 'almagra' }, { cielo: 1 }), s('comedor', 'Comedor', [13.16, 5.0, 18, 9.84], 'comedor', { s: 'barro', p: 'albero', z: '' }),
    s('dorm2', 'Cuarto de invitados', [0, 0, 4.84, 5.04], 'dorm', { s: 'barro', p: 'cal', z: '' }), s('dorm3', 'Tercer cuarto', [5.0, 0, 9.0, 4.24], 'dorm', { s: 'barro', p: 'cal', z: '' }), s('bano', 'Baño', [9.16, 0, 13.0, 4.24], 'bano', EB), s('bodega', 'Bodega', [13.16, 0, 18, 4.84], 'bodega', { s: 'barro', p: 'piedra', z: '' })],
    puertas: [['salon', 'zaguan', 13.4, 1.4, 2.4, 'arco'], ['zaguan', 'cocina', 13.4, 1.4, 2.4, 'arco'], ['zaguan', 'patio', 8.78, 2.0, 2.6, 'arco'], ['patio', 'alcoba', 8.0, 0.95, 2.1, 'puerta'], ['patio', 'comedor', 7.4, 1.1, 2.2, 'puerta'], ['patio', 'dorm3', 7.0, 0.95, 2.1, 'puerta'], ['patio', 'bano', 11.0, 0.9, 2.1, 'puerta'], ['alcoba', 'dorm2', 3.6, 0.9, 2.1, 'puerta'], ['comedor', 'bodega', 15.6, 1.1, 2.15, 'arco'], ['cocina', 'comedor', 16.4, 1.1, 2.15, 'arco'], ['salon', 'alcoba', 3.8, 0.95, 2.1, 'puerta']],
    fuera: [['zaguan', 'S', 8.78, 1.7, 2.5, 0, 'calle'], ['salon', 'S', 1.8, 1.1, 1.5, 0.85, 'ventana'], ['salon', 'S', 5.0, 1.1, 1.5, 0.85, 'ventana'], ['salon', 'O', 13.0, 1.1, 1.5, 0.85, 'ventana'], ['cocina', 'S', 12.4, 1.1, 1.4, 0.95, 'ventana'], ['cocina', 'S', 15.9, 1.1, 1.4, 0.95, 'ventana'], ['alcoba', 'O', 7.5, 1.0, 1.4, 0.9, 'ventana'], ['dorm2', 'N', 2.4, 1.0, 1.4, 0.9, 'ventana'], ['dorm3', 'N', 7.0, 1.0, 1.4, 0.9, 'ventana'], ['bano', 'N', 11.0, 0.8, 0.8, 1.5, 'ventana'], ['comedor', 'E', 7.4, 1.1, 1.5, 0.85, 'ventana'], ['bodega', 'E', 2.4, 0.7, 0.6, 1.7, 'ventana']] },
];
export const planoDe = Object.fromEntries(PLANOS.map((p) => [p.id, p]));
export const metros = (p) => Math.round(p.salas.reduce((a, r) => a + (r.q[2] - r.q[0]) * (r.q[3] - r.q[1]), 0));

// Puertas y ventanas con su sitio exacto: { eje, x0, x1, z0, z1, y0, y1, tipo, a, b } (el hueco, con el grueso del muro)
export function huecos(p) {
  if (p._h) return p._h;
  const R = Object.fromEntries(p.salas.map((r) => [r.id, r.q])), L = [];
  for (const [a, b, c, w, h, tipo] of p.puertas) {
    const A = R[a], B = R[b], near = (u, v) => Math.abs(u - v) < 0.3;
    let g = null; if (near(A[2], B[0])) g = ['x', A[2], B[0]]; else if (near(B[2], A[0])) g = ['x', B[2], A[0]]; else if (near(A[3], B[1])) g = ['z', A[3], B[1]]; else g = ['z', B[3], A[1]];
    L.push({ eje: g[0], ...(g[0] === 'x' ? { x0: g[1], x1: g[2], z0: c - w / 2, z1: c + w / 2 } : { x0: c - w / 2, x1: c + w / 2, z0: g[1], z1: g[2] }), y0: 0, y1: h, tipo, a, b });
  }
  for (const [a, lado, c, w, h, y0, tipo] of p.fuera) {
    const A = R[a], q = lado === 'S' ? { eje: 'z', x0: c - w / 2, x1: c + w / 2, z0: A[3], z1: A[3] + MURO } : lado === 'N' ? { eje: 'z', x0: c - w / 2, x1: c + w / 2, z0: A[1] - MURO, z1: A[1] } : lado === 'E' ? { eje: 'x', x0: A[2], x1: A[2] + MURO, z0: c - w / 2, z1: c + w / 2 } : { eje: 'x', x0: A[0] - MURO, x1: A[0], z0: c - w / 2, z1: c + w / 2 };
    L.push({ ...q, y0, y1: y0 + h, tipo, a, b: null, lado });
  }
  Object.defineProperty(p, '_h', { value: L }); return L;
}
export const salaEn = (p, x, z, m = 0) => p.salas.find((r) => x >= r.q[0] - m && x <= r.q[2] + m && z >= r.q[1] - m && z <= r.q[3] + m) || null;

// ---------------- Colores ----------------
export const COLORES = {
  nogal: ['Nogal', '#7A4A2B'], castano: ['Castaño', '#9C683E'], roble: ['Roble', '#B98550'], pino: ['Pino', '#DCB077'], caoba: ['Caoba', '#8A3E26'], oscura: ['Muy oscura', '#4E3122'], vieja: ['Envejecida', '#8E7355'], blanca: ['Blanca', '#F1ECE0'], crema: ['Crema', '#E9DDC2'], verde: ['Verde', '#4A7560'], azul: ['Azul', '#6F95AD'], negra: ['Negra', '#2A2523'], almagra: ['Almagra', '#A5483A'], albero: ['Albero', '#DDA73E'],
  granate: ['Granate', '#9B3F3F'], oliva: ['Oliva', '#7C8C5C'], marino: ['Azul marino', '#4C6484'], mostaza: ['Mostaza', '#D9A646'], crudo: ['Crudo', '#EADFC8'], teja: ['Teja', '#C4714E'], rosa: ['Rosa', '#D9A0A0'], gris: ['Gris', '#A9A69E'], blanco: ['Blanco', '#F8F4EA'],
  flores: ['Flores', 'radial-gradient(circle at 35% 35%,#D98A7E 0 22%,transparent 24%),radial-gradient(circle at 70% 70%,#B8485A 0 20%,transparent 22%),#F1E8D8'], rayas: ['Rayas verdes', 'repeating-linear-gradient(90deg,#DCE3D0 0 5px,#8FA081 5px 9px)'], rayasr: ['Rayas teja', 'repeating-linear-gradient(90deg,#F0D3C4 0 5px,#B9806A 5px 9px)'], vichy: ['Cuadros rojos', 'repeating-conic-gradient(#E8A79B 0 25%,#fff 0 50%) 0 0/10px 10px'], vichyv: ['Cuadros verdes', 'repeating-conic-gradient(#A9C296 0 25%,#fff 0 50%) 0 0/10px 10px'], betis: ['Verdiblanco', 'repeating-linear-gradient(90deg,#0E8A54 0 5px,#fff 5px 10px)'],
  dorado: ['Dorado', '#D8AC52'], piedra: ['Piedra', '#B49C7E'], cal: ['Encalada', '#F6F2E8'], cuero: ['Cuero', '#7C4529'], miel: ['Miel', '#A9672E'], rojo: ['Rojo', '#C9333C'], limon: ['Limonero', '#F2D23C'], naranjo: ['Naranjo', '#EE8A24'], buganvilla: ['Buganvilla', '#C0367E'], jazmin: ['Jazmín', '#FDFBF3'], canela: ['Canela', '#B98550'], naranja: ['Naranja', '#D08A4A'], negro: ['Negro', '#2A2624'],
};
const MA = ['nogal', 'castano', 'pino', 'caoba', 'oscura', 'blanca', 'verde', 'azul'], TE = ['granate', 'oliva', 'marino', 'mostaza', 'teja', 'rosa', 'crudo', 'gris', 'flores', 'rayas', 'rayasr', 'vichy', 'vichyv'], SI = ['verde', 'azul', 'almagra', 'nogal', 'pino', 'negra', 'blanca'], MC = ['dorado', 'nogal', 'negra', 'blanca'];
const con = (a, l) => [a, ...l.filter((x) => x !== a)];

// ---------------- Catálogo ----------------
// t: suelo · pared · techo · sobre (encima de otro mueble, o en el suelo) · alfombra
// tapa: [alto, ancho, fondo, z?] superficies donde poner cosas · y: altura a la que se cuelga · aq: estancias donde pega
// as: asientos [x, alto, z, giro] y le: sitios para tumbarse (para los personajes que vengan después) · met: cabe bajo una mesa
export const CATS_CASA = [
  { id: 'asientos', n: 'Sillas y sillones' }, { id: 'mesas', n: 'Mesas' }, { id: 'dormitorio', n: 'Dormitorio' }, { id: 'guardar', n: 'Armarios' }, { id: 'cocina', n: 'Cocina' }, { id: 'bano', n: 'Baño' }, { id: 'luz', n: 'Luces' }, { id: 'pared', n: 'Paredes' }, { id: 'alfombras', n: 'Alfombras' }, { id: 'plantas', n: 'Plantas' }, { id: 'ocio', n: 'Música y ocio' }, { id: 'patio', n: 'Patio' }, { id: 'compania', n: 'Animales' },
];
const D = []; let cat = '';
const m = (id, n, c, d, o = {}) => D.push({ id, cat, n, c, d, t: 'suelo', ...o });
cat = 'asientos';
m('silla_enea', 'Silla de enea', 30, 'Pintada a mano, como las de los patios.', { col: SI, as: [[0, 0.45, 0, 0]], met: 1 });
m('sillon_enea', 'Sillón de enea', 60, 'Con brazos, para la vera de la lumbre.', { col: con('nogal', SI), as: [[0, 0.45, 0, 0]], met: 1 });
m('banqueta', 'Banqueta', 20, 'Pequeña y para todo.', { col: con('pino', SI), as: [[0, 0.46, 0, 0]], met: 1, tapa: [[0.465, 0.3, 0.3]] });
m('mecedora', 'Mecedora', 110, 'De rejilla. Tócala y se mece.', { col: MA, as: [[0, 0.44, 0, 0]] });
m('banco', 'Escaño de madera', 120, 'Banco largo con respaldo.', { col: con('castano', MA), as: [[-0.33, 0.45, 0, 0], [0.33, 0.45, 0, 0]] });
m('orejero', 'Sillón orejero', 160, 'Para leer el artículo del día.', { col: con('oliva', TE), as: [[0, 0.5, 0.05, 0]], aq: 'sala dorm estudio' });
m('sofa', 'Tresillo clásico', 260, 'Tapizado y con la madera tallada.', { col: TE, as: [[-0.5, 0.45, 0.05, 0], [0, 0.45, 0.05, 0], [0.5, 0.45, 0.05, 0]], aq: 'sala' });
m('mimbre', 'Butaca de mimbre', 90, 'Con sus cojines.', { col: ['castano', 'blanca', 'oscura'], as: [[0, 0.46, 0.04, 0]], aq: 'patio sala' });
m('silla_com', 'Silla isabelina', 80, 'De comedor, con patas curvas.', { col: TE, as: [[0, 0.5, 0, 0]], met: 1, aq: 'comedor sala' });
m('puf', 'Puf de cuero', 50, 'Cosido a mano.', { col: ['cuero', 'verde'], as: [[0, 0.36, 0, 0]] });
m('butaca_cine', 'Butaca de cine', 130, 'Rescatada de un cine de verano.', { col: con('granate', TE), as: [[0, 0.5, 0.07, 0]], aq: 'sala' });
m('sofa_mod', 'Sofá moderno', 240, 'Mullido y sencillo.', { col: con('gris', TE), as: [[-0.5, 0.48, 0.08, 0], [0.5, 0.48, 0.08, 0]], aq: 'sala' });
cat = 'mesas';
m('camilla', 'Mesa camilla', 120, 'Con faldas hasta el suelo y tapete de ganchillo.', { col: con('flores', TE), tapa: [[0.755, 0.8, 0.8]], cen: 1, aq: 'sala comedor' });
m('comedor', 'Mesa de comedor', 180, 'Maciza y con patas torneadas. Para seis.', { col: con('castano', MA), tapa: [[0.752, 1.7, 0.76]], hue: 1, aq: 'comedor cocina sala' });
m('redonda', 'Mesa redonda', 140, 'De un solo pie.', { col: con('caoba', MA), tapa: [[0.746, 0.85, 0.85]], hue: 1, aq: 'comedor sala' });
m('mesa_cocina', 'Mesa de cocina', 90, 'Con hule de cuadros y cajón.', { col: con('blanca', MA), tapa: [[0.736, 1.1, 0.68]], hue: 1, aq: 'cocina' });
m('auxiliar', 'Mesita auxiliar', 50, 'Redonda, para una lámpara.', { col: MA, tapa: [[0.578, 0.34, 0.34]] });
m('baja', 'Mesa baja', 80, 'Para delante del sofá.', { col: con('castano', MA), tapa: [[0.41, 1.0, 0.5]], aq: 'sala' });
m('consola', 'Consola', 150, 'De entrada, con tapa de mármol.', { col: con('caoba', MA), tapa: [[0.826, 1.0, 0.32]], aq: 'paso sala' });
m('velador', 'Velador', 100, 'Mármol y pie de forja, como en los cafés.', { tapa: [[0.733, 0.46, 0.46]], hue: 1, aq: 'patio sala' });
m('escritorio', 'Escritorio', 260, 'Con siete cajones y tapa de cuero verde.', { col: con('caoba', MA), tapa: [[0.738, 1.24, 0.6]], hue: 1, aq: 'estudio sala' });
m('buro', 'Buró', 240, 'La tapa se cierra con llave.', { col: MA, tapa: [[1.07, 0.88, 0.24, -0.11]], aq: 'estudio sala' });
cat = 'dormitorio';
m('cama_forja', 'Cama de forja', 260, 'Con bolas doradas y colcha.', { col: con('flores', TE), le: [[-0.35, 0.58, 0], [0.35, 0.58, 0]], aq: 'dorm' });
m('cama_madera', 'Cama de matrimonio', 280, 'Cabecero de madera tallada.', { col: MA, le: [[-0.35, 0.58, 0], [0.35, 0.58, 0]], aq: 'dorm' });
m('cama_dosel', 'Cama con dosel', 520, 'Con cortinas, digna de una casa señorial.', { col: con('crudo', TE), le: [[-0.35, 0.58, 0], [0.35, 0.58, 0]], aq: 'dorm' });
m('cama_ind', 'Cama pequeña', 140, 'De una persona, con barrotes.', { col: con('blanca', MA), le: [[0, 0.58, 0]], aq: 'dorm' });
m('mesilla', 'Mesilla de noche', 70, 'Con tapa de mármol.', { col: MA, tapa: [[0.583, 0.42, 0.34]], aq: 'dorm' });
m('armario', 'Ropero de luna', 320, 'Armario grande con espejo.', { col: con('caoba', MA), aq: 'dorm' });
m('comoda', 'Cómoda', 200, 'Cuatro cajones y tapa de mármol rosa.', { col: MA, tapa: [[0.909, 1.06, 0.44]], aq: 'dorm sala' });
m('tocador', 'Tocador', 220, 'Con espejo ovalado y cajoncitos.', { col: con('blanca', MA), tapa: [[0.755, 0.5, 0.2, 0.08]], aq: 'dorm' });
m('descalzadora', 'Descalzadora', 90, 'Butaquita baja para el dormitorio.', { col: con('rosa', TE), as: [[0, 0.4, 0, 0]], aq: 'dorm' });
m('baul', 'Baúl', 120, 'De los de viaje, con herrajes.', { col: ['vieja', 'nogal', 'castano', 'oscura', 'verde'], aq: 'dorm' });
m('perchero', 'Perchero de pie', 70, 'Con un sombrero olvidado.', { col: MA, aq: 'paso dorm', cj: [-0.24, 0.24, -0.24, 0.24] });
m('cuna', 'Cuna mecedora', 130, 'De barrotes. Tócala y se mece.', { col: con('pino', MA), aq: 'dorm' });
cat = 'guardar';
m('chinero', 'Platero', 280, 'Con la loza a la vista.', { col: con('castano', MA), aq: 'cocina comedor sala' });
m('aparador', 'Aparador', 220, 'Tres puertas y tres cajones.', { col: con('castano', MA), tapa: [[0.886, 1.5, 0.42]], aq: 'comedor sala' });
m('vitrina', 'Vitrina', 300, 'Copas, tazas y recuerdos tras el cristal.', { col: con('caoba', MA), aq: 'comedor sala' });
m('estanteria', 'Estantería con libros', 200, 'Cinco baldas llenas.', { col: MA, aq: 'estudio sala' });
m('arcon', 'Arcón castellano', 180, 'Roble tallado para la ropa blanca.', { col: con('oscura', MA), tapa: [[0.6, 1.1, 0.42]], as: [[0, 0.6, 0, 0]], aq: 'paso sala dorm' });
m('botellero', 'Botellero', 110, 'Vino de la sierra.', { col: con('castano', MA), tapa: [[0.87, 0.64, 0.26]], aq: 'bodega cocina' });
cat = 'cocina';
m('chimenea', 'Chimenea', 420, 'De obra, con su campana. Tócala para encender la lumbre.', { col: ['cal', 'piedra'], aq: 'cocina sala', luz: 1 });
m('cocina_lena', 'Cocina de leña', 360, 'Económica, de hierro y latón.', { aq: 'cocina', luz: 1 });
m('fogon', 'Cocina de gas', 180, 'Esmaltada, con la cafetera puesta.', { col: ['blanca', 'verde', 'azul'], aq: 'cocina' });
m('fregadero', 'Fregadero de piedra', 170, 'Con azulejos y cortinilla.', { col: ['vichy', 'vichyv', 'flores', 'rayas'], aq: 'cocina' });
m('encimera', 'Encimera de obra', 150, 'Azulejo por arriba y cortinilla por abajo.', { col: ['vichyv', 'vichy', 'flores', 'rayas'], tapa: [[0.873, 1.36, 0.5]], aq: 'cocina' });
m('nevera', 'Nevera antigua', 240, 'De las redondeadas.', { col: ['blanca', 'verde', 'azul', 'almagra'], tapa: [[1.52, 0.5, 0.46]], aq: 'cocina' });
m('cantarera', 'Cantarera', 110, 'Tres cántaros de agua fresca.', { col: con('castano', MA), aq: 'cocina patio paso' });
m('tinaja', 'Tinaja', 90, 'Para el aceite o las aceitunas.', { aq: 'bodega patio cocina' });
m('jamon', 'Jamón', 80, 'De bellota, en su jamonero.', { t: 'sobre', aq: 'cocina' });
m('orza', 'Orza', 30, 'Para el lomo en manteca.', { t: 'sobre', col: ['miel', 'verde', 'azul'], aq: 'cocina' });
m('frutero', 'Frutero', 25, 'Naranjas, manzanas y un limón.', { t: 'sobre', aq: 'cocina comedor' });
m('cafetera', 'Café recién hecho', 25, 'Cafetera y dos tazas.', { t: 'sobre', aq: 'cocina sala comedor' });
m('lebrillo', 'Lebrillo', 25, 'De barro vidriado.', { t: 'sobre', aq: 'cocina patio' });
m('sartenes', 'Cazos de cobre', 70, 'Colgados de mayor a menor.', { t: 'pared', y: 1.65, aq: 'cocina' });
m('ristra', 'Ajos y guindillas', 20, 'Dos ristras de la matanza.', { t: 'pared', y: 1.6, aq: 'cocina bodega' });
cat = 'bano';
m('banera', 'Bañera con patas', 300, 'De hierro esmaltado, con grifo de latón.', { col: ['blanca', 'azul', 'verde'], le: [[0, 0.35, 0]], aq: 'bano' });
m('lavabo', 'Lavabo de pie', 130, 'Loza blanca.', { aq: 'bano' });
m('inodoro', 'Inodoro de cadena', 120, 'Con la cisterna en alto.', { aq: 'bano' });
m('palanganero', 'Palanganero', 80, 'Con jarra, jofaina y espejo.', { aq: 'bano dorm' });
m('toallero', 'Toallero de pie', 50, 'Con la toalla puesta.', { col: con('castano', MA), aq: 'bano' });
cat = 'luz';
m('arana', 'Lámpara de araña', 300, 'De latón, con seis velas y cristales.', { t: 'techo', luz: 1, aq: 'sala comedor' });
m('farol_techo', 'Farol granadino', 150, 'Cristales de colores.', { t: 'techo', luz: 1, aq: 'paso sala dorm' });
m('techo', 'Lámpara de tela', 80, 'Con flecos.', { t: 'techo', col: ['crudo', 'rosa', 'mostaza', 'oliva', 'teja'], luz: 1, aq: 'dorm cocina sala' });
m('pie', 'Lámpara de pie', 110, 'Para el rincón de leer.', { col: MA, luz: 1, aq: 'sala dorm estudio' });
m('lampara', 'Lámpara de mesa', 60, 'De cerámica.', { t: 'sobre', col: ['azul', 'verde', 'almagra', 'blanca'], luz: 1 });
m('quinque', 'Quinqué', 50, 'De los de aceite.', { t: 'sobre', luz: 1 });
m('candelabro', 'Candelabro', 80, 'Plateado, de tres velas.', { t: 'sobre', luz: 1, aq: 'comedor sala' });
m('aplique', 'Aplique', 60, 'De latón, con dos pantallas.', { t: 'pared', y: 1.75, luz: 1 });
m('farol_pared', 'Farol de forja', 70, 'Como los de las calles.', { t: 'pared', y: 2.0, luz: 1, aq: 'patio paso' });
cat = 'pared';
m('cuadro_g', 'Cuadro grande', 240, 'Tú eliges la pintura.', { t: 'pared', y: 1.62, col: MC, foto: 1, aq: 'sala comedor' });
m('cuadro_m', 'Cuadro mediano', 140, 'Tú eliges la pintura.', { t: 'pared', y: 1.6, col: MC, foto: 1 });
m('cuadro_p', 'Cuadro pequeño', 70, 'Tú eliges la pintura.', { t: 'pared', y: 1.55, col: MC, foto: 1 });
m('retrato', 'Retrato ovalado', 80, 'Para una pintura o una foto tuya.', { t: 'pared', y: 1.6, foto: 1 });
m('fotos', 'Fotos de la familia', 90, 'Cuatro marcos distintos con tus fotos.', { t: 'pared', y: 1.55, foto: 4 });
m('espejo', 'Espejo con copete', 160, 'Marco dorado.', { t: 'pared', y: 1.6, col: MC, aq: 'paso sala dorm' });
m('reloj_pared', 'Reloj de péndulo', 180, 'Da la hora de verdad.', { t: 'pared', y: 1.65, col: MA, aq: 'sala comedor paso' });
m('reloj_cocina', 'Reloj de cocina', 50, 'Da la hora de verdad.', { t: 'pared', y: 1.85, col: ['verde', 'azul', 'almagra'], aq: 'cocina' });
m('platos', 'Platos de cerámica', 60, 'Cuatro, pintados a mano.', { t: 'pared', y: 1.65 });
m('azulejo', 'Azulejo de bienvenida', 40, 'Para el zaguán.', { t: 'pared', y: 1.65, aq: 'paso patio' });
m('abanico', 'Abanico enmarcado', 70, 'Pintado, con su vitrina.', { t: 'pared', y: 1.65 });
m('estante', 'Vasar', 90, 'Dos baldas con platos y tazas.', { t: 'pared', y: 1.6, col: con('castano', MA), aq: 'cocina' });
m('repisa', 'Repisa', 40, 'Para poner encima lo que quieras.', { t: 'pared', y: 1.35, col: MA, tapa: [[0, 0.74, 0.18, 0.11]] });
m('perchero_pared', 'Perchero', 40, 'Con sombrero de paja y delantal.', { t: 'pared', y: 1.65, col: con('castano', MA), aq: 'paso cocina' });
m('tapiz', 'Tapiz', 170, 'De lana, para abrigar la pared.', { t: 'pared', y: 1.65, col: ['granate', 'marino', 'oliva'] });
m('mapa', 'Mapa antiguo', 60, 'De Andalucía.', { t: 'pared', y: 1.6, col: MA, aq: 'estudio' });
m('calendario', 'Almanaque', 15, 'Con el pueblo en la lámina.', { t: 'pared', y: 1.55, aq: 'cocina' });
m('partitura', 'Partitura enmarcada', 50, 'Para quien canta en un coro.', { t: 'pared', y: 1.6 });
m('bufanda', 'Bufanda verdiblanca', 30, 'De las de toda la vida.', { t: 'pared', y: 1.7 });
m('cartel', 'Cartel de cine', 60, 'Cartel pintado, como los de antes.', { t: 'pared', y: 1.6, col: ['granate', 'marino', 'mostaza'], aq: 'sala' });
m('cruz', 'Crucifijo', 40, 'Con su rosario.', { t: 'pared', y: 1.85, aq: 'dorm' });
m('sartal', 'Banderines', 20, 'De fiesta de pueblo.', { t: 'pared', y: 2.3, aq: 'patio' });
cat = 'alfombras';
m('persa', 'Alfombra persa', 200, 'De lana, tres por dos.', { t: 'alfombra', al: [2.6, 1.8], col: ['granate', 'marino', 'oliva', 'teja'], aq: 'sala comedor dorm estudio' });
m('persa_g', 'Alfombra grande', 340, 'De salón.', { t: 'alfombra', al: [3.6, 2.5], col: ['granate', 'marino', 'oliva', 'teja'], aq: 'sala comedor' });
m('jarapa', 'Jarapa', 60, 'De tiras de colores, de la Alpujarra.', { t: 'alfombra', al: [1.7, 0.75], col: ['teja', 'marino', 'oliva', 'rosa'] });
m('esparto', 'Estera de esparto', 50, 'Fresca en verano.', { t: 'alfombra', al: [1.9, 1.3] });
m('redondal', 'Alfombra redonda', 90, 'De ganchillo.', { t: 'alfombra', al: [1.6, 1.6], col: ['crudo', 'mostaza', 'rosa', 'marino'] });
m('pasillo', 'Alfombra de pasillo', 120, 'Larga y estrecha.', { t: 'alfombra', al: [2.8, 0.8], col: ['granate', 'marino', 'oliva', 'teja'], aq: 'paso' });
cat = 'plantas';
m('geranio', 'Geranio', 20, 'En su maceta de barro.', { t: 'sobre', col: ['rojo', 'rosa', 'blanco'], aq: 'patio' });
m('jarron', 'Jarrón con flores', 35, 'Cortadas esta mañana.', { t: 'sobre', col: ['rojo', 'rosa', 'blanco'] });
m('cactus', 'Cactus', 15, 'Tres, que casi no piden agua.', { t: 'sobre' });
m('aspidistra', 'Pilistra', 50, 'La planta de los zaguanes.', { aq: 'paso patio sala', cj: [-0.22, 0.22, -0.22, 0.22] });
m('helecho', 'Helecho', 60, 'Sobre un macetero de forja.', { aq: 'patio paso bano', cj: [-0.2, 0.2, -0.2, 0.2] });
m('kentia', 'Kentia', 70, 'Una palmera de interior.', { aq: 'sala patio', cj: [-0.24, 0.24, -0.24, 0.24] });
m('limonero', 'Limonero', 90, 'En maceta grande. También hay naranjo.', { col: ['limon', 'naranjo'], aq: 'patio', cj: [-0.32, 0.32, -0.32, 0.32] });
m('macetas_pared', 'Macetas en la pared', 80, 'Seis geranios, como en Córdoba.', { t: 'pared', y: 1.65, aq: 'patio' });
m('buganvilla', 'Buganvilla', 90, 'Trepa por la tapia. También hay jazmín.', { t: 'pared', y: 1.31, fijo: 1, col: ['buganvilla', 'jazmin'], aq: 'patio' });
cat = 'ocio';
m('piano', 'Piano', 600, 'De pared, con su banqueta. Tócalo y suena.', { col: con('negra', MA), as: [[0, 0.5, 0.62, 180]], tapa: [[1.27, 1.3, 0.3, -0.12]], aq: 'sala' });
m('radio', 'Radio antigua', 90, 'De lámparas. Tócala para oír zarzuela y ópera, o tus canciones.', { t: 'sobre', col: ['nogal', 'castano', 'caoba', 'oscura'], suena: 1 });
m('gramofono', 'Gramófono', 180, 'Con su bocina. Tócalo y suena un disco.', { t: 'sobre', col: ['nogal', 'castano', 'caoba', 'oscura'], suena: 1 });
m('tele', 'Televisor antiguo', 160, 'En blanco y negro, con antenas.', { col: ['nogal', 'castano', 'caoba'], luz: 1, aq: 'sala' });
m('guitarra', 'Guitarra', 90, 'Española, en su pie.', { aq: 'sala' });
m('coser', 'Máquina de coser', 200, 'De pedal, de la abuela.', { aq: 'estudio sala dorm' });
m('escribir', 'Máquina de escribir', 90, 'Con una carta a medias.', { t: 'sobre', col: ['negra', 'verde'], aq: 'estudio' });
m('ajedrez', 'Ajedrez', 50, 'Una partida empezada.', { t: 'sobre' });
m('caballete', 'Caballete', 120, 'Con la pintura que tú elijas.', { col: con('pino', MA), foto: 1, aq: 'estudio sala' });
m('libros_pila', 'Libros y gafas', 20, 'La lectura de esta semana.', { t: 'sobre' });
m('costurero', 'Costurero', 30, 'De mimbre, con dos carretes.', { t: 'sobre' });
m('incensario', 'Incensario', 70, 'Plateado. Echa un hilo de humo.', { t: 'sobre' });
m('belen', 'Belén', 90, 'Con pastores, Reyes y ovejas.', { t: 'sobre', luz: 1 });
m('arbol_navidad', 'Árbol de Navidad', 110, 'Con bolas y luces.', { luz: 1, aq: 'sala' });
cat = 'patio';
m('pozo', 'Pozo', 260, 'Con cubo, polea y azulejos.', { aq: 'patio' });
m('fuente', 'Fuente de patio', 340, 'Se oye el agua.', { aq: 'patio' });
m('mesa_mosaico', 'Mesa de azulejo', 110, 'Con pie de forja.', { tapa: [[0.738, 0.6, 0.6]], hue: 1, aq: 'patio' });
m('silla_forja', 'Silla de forja', 60, 'Con cojín.', { col: ['negra', 'blanca', 'verde'], as: [[0, 0.48, 0, 0]], met: 1, aq: 'patio' });
m('hamaca', 'Hamaca', 60, 'De lona, para la siesta.', { col: ['rayas', 'rayasr', 'betis', 'marino'], le: [[0, 0.4, 0]], aq: 'patio' });
m('banco_azulejo', 'Banco de azulejos', 200, 'De obra, como los de la plaza.', { as: [[-0.4, 0.46, 0.03, 0], [0.4, 0.46, 0.03, 0]], aq: 'patio' });
m('lavadero', 'Lavadero', 120, 'De piedra, con su tabla.', { aq: 'patio' });
m('tendedero', 'Tendedero', 50, 'Con la ropa al sol.', { aq: 'patio' });
m('rueda', 'Rueda de carro', 60, 'Apoyada en la pared.', { aq: 'patio bodega' });
cat = 'compania';
m('gato', 'Gato', 80, 'Duerme casi todo el día.', { col: ['naranja', 'gris', 'negro', 'blanco'] });
m('perro', 'Perro', 80, 'Siempre contento de verte.', { col: ['canela', 'negro', 'blanco'] });
m('jaula', 'Canario', 50, 'Canta por las mañanas.', { t: 'pared', y: 1.75, aq: 'patio cocina' });
m('pecera', 'Pecera', 45, 'Con un pez rojo.', { t: 'sobre' });
export const MUEBLE = D;
export const mueble = Object.fromEntries(D.map((x) => [x.id, x]));
// Huella en el suelo sin girar [x0, x1, z0, z1] y alto
export function huella(d) { if (d.al) return [-d.al[0] / 2, d.al[0] / 2, -d.al[1] / 2, d.al[1] / 2]; return d.cj || MEDIDAS[d.id].slice(0, 4); }
export const altoDe = (d) => (d.al ? 0.01 : MEDIDAS[d.id][5]);

// ---------------- Suelos y paredes ----------------
// c: precio por metro cuadrado (suelos) o por pared de la estancia (cada 10 m²)
export const SUELOS = [
  { id: 'barro', n: 'Barro cocido', c: 2, l: 'barro' }, { id: 'hidra', n: 'Hidráulico de estrellas', c: 4, l: 'hidra' }, { id: 'hidra2', n: 'Hidráulico de hojas', c: 4, l: 'hidra2' }, { id: 'tarima', n: 'Tarima de roble', c: 4, l: 'tarima', k: 0xC79A66 }, { id: 'tarimao', n: 'Tarima oscura', c: 4, l: 'tarima', k: 0x84553A }, { id: 'damero', n: 'Mármol a cuadros', c: 6, l: 'damero' }, { id: 'marmol', n: 'Mármol blanco', c: 6, l: 'marmol', k: 0xF4F0E8 }, { id: 'empedrado', n: 'Empedrado de chinos', c: 3, l: 'empedrado' }, { id: 'cemento', n: 'Pintado de almagra', c: 1, l: 'cal', k: 0xAD604A },
];
export const PAREDES = [
  { id: 'cal', n: 'Cal blanca', c: 1, l: 'cal', k: 0xFBF8F0 }, { id: 'albero', n: 'Albero', c: 2, l: 'cal', k: 0xEBCB88 }, { id: 'salvia', n: 'Verde salvia', c: 2, l: 'cal', k: 0xBECBB0 }, { id: 'anil', n: 'Añil claro', c: 2, l: 'cal', k: 0xB5CBDA }, { id: 'rosa', n: 'Rosa viejo', c: 2, l: 'cal', k: 0xEACBBF }, { id: 'teja', n: 'Teja', c: 2, l: 'cal', k: 0xD9A07E }, { id: 'papelv', n: 'Papel verde', c: 4, l: 'papel', k: 0xC2D1B4 }, { id: 'papela', n: 'Papel azul', c: 4, l: 'papel', k: 0xBFD0DC }, { id: 'papelc', n: 'Papel crema', c: 4, l: 'papel', k: 0xF3E6C8 }, { id: 'papelr', n: 'Papel granate', c: 4, l: 'papel', k: 0xC98A80 }, { id: 'piedra', n: 'Piedra vista', c: 4, l: 'piedra' },
];
export const ZOCALOS = [
  { id: '', n: 'Sin zócalo', c: 0 }, { id: 'azulejo', n: 'Azulejo sevillano', c: 5, l: 'azulejo', h: 1.05 }, { id: 'almagra', n: 'Almagra', c: 1, l: 'cal', k: 0xB3674F, h: 0.85 }, { id: 'anil', n: 'Añil', c: 1, l: 'cal', k: 0x6F96B5, h: 0.85 }, { id: 'albero', n: 'Albero', c: 1, l: 'cal', k: 0xDDA94A, h: 0.85 }, { id: 'gris', n: 'Gris', c: 1, l: 'cal', k: 0x9A9890, h: 0.85 }, { id: 'verde', n: 'Verde', c: 1, l: 'cal', k: 0x5D8068, h: 0.85 }, { id: 'madera', n: 'Friso de madera', c: 4, l: 'veta', k: 0x9A683F, h: 0.95 }, { id: 'maderab', n: 'Friso blanco', c: 4, l: 'veta', k: 0xF3EEE2, h: 0.95 },
];
export const CORTINAS = [{ id: '', n: 'Sin cortinas', c: 0 }, ...['crudo', 'rosa', 'oliva', 'marino', 'teja', 'granate', 'mostaza', 'gris'].map((k) => ({ id: k, n: COLORES[k][0], c: 30, css: COLORES[k][1] }))];
const porId = (l) => Object.fromEntries(l.map((x) => [x.id, x]));
export const sueloDe = porId(SUELOS), paredDe = porId(PAREDES), zocaloDe = porId(ZOCALOS), cortinaDe = porId(CORTINAS);

// ---------------- Precios ----------------
export const precio = (d, t = town()) => Math.max(1, Math.round((d.c * level(t).price) / 5) * 5);
export const precioCasa = (p, t = town()) => Math.round((p.cost * level(t).price) / 10) * 10;
export function precioObra(sala, que, id, t = town(), p = null) { if (que === 'c') { const n = p ? p.fuera.filter((f) => f[0] === sala.id && f[6] === 'ventana').length : 1; return Math.round((cortinaDe[id].c * n * level(t).price) / 5) * 5; } const q = sala.q, m2 = (q[2] - q[0]) * (q[3] - q[1]), d = (que === 's' ? sueloDe : que === 'p' ? paredDe : zocaloDe)[id]; return d ? Math.round((d.c * m2 * level(t).price) / 5) * 5 : 0; }

// ---------------- Guardado ----------------
// t.hogar = { v:1, c: plano, ed: [x, y] edificio del pueblo donde se vive, pag: lo pagado por la casa,
//   m: [muebles colocados], g: [guardados en el trastero], e: { plano: { sala: { s, p, z } } }, u: último número usado }
// mueble: { u, i: id, k: color, x, z, y (pared y sobre), a: giro en grados, c: lo que costó, f: fotos o pinturas, n: 1 si está encendido, en: número del mueble que tiene debajo }
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const r2 = (x) => Math.round(x * 100) / 100;
export function hogar(t = town()) {
  let h = t.hogar;
  if (!h || typeof h !== 'object' || !planoDe[h.c]) { h = t.hogar = nueva(); return h; }
  h.pag = num(h.pag); h.u = num(h.u); if (!h.e || typeof h.e !== 'object') h.e = {};
  const ok = (o) => o && mueble[o.i]; h.m = (Array.isArray(h.m) ? h.m : []).filter((o) => ok(o) && [o.x, o.z].every((v) => typeof v === 'number' && isFinite(v))); h.g = (Array.isArray(h.g) ? h.g : []).filter(ok);
  for (const o of [...h.m, ...h.g]) { o.u = num(o.u) || ++h.u; h.u = Math.max(h.u, o.u); }
  return h;
}
export const plano = (h) => planoDe[h.c];
export const estilo = (h, sala) => ({ ...sala.e, ...((h.e[h.c] || {})[sala.id] || {}) });
export function ponEstilo(h, sala, que, id) { const e = h.e[h.c] || (h.e[h.c] = {}); e[sala.id] = { ...(e[sala.id] || {}), [que]: id }; }

// ---------------- Colocación ----------------
const RAD = Math.PI / 180;
// Esquinas de la huella de un mueble en el plano
export function esquinas(o, d = mueble[o.i], m2 = 0) { const [a, b, c, e] = huella(d), s1 = Math.sin((o.a || 0) * RAD), c1 = Math.cos((o.a || 0) * RAD); return [[a - m2, c - m2], [b + m2, c - m2], [b + m2, e + m2], [a - m2, e + m2]].map(([x, z]) => [o.x + x * c1 + z * s1, o.z - x * s1 + z * c1]); }
function separados(A, B) { // ejes separadores entre dos rectángulos girados
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * nx + p[1] * nz; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of B) { const v = p[0] * nx + p[1] * nz; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } const l = Math.hypot(nx, nz) || 1; if ((Math.min(a1, b1) - Math.max(a0, b0)) / l < 0.02) return true; }
  return false;
}
const dentro = (q, P, m2 = 0) => P.every(([x, z]) => x >= q[0] - m2 && x <= q[2] + m2 && z >= q[1] - m2 && z <= q[3] + m2);
// Hueco de paso delante de cada puerta: no se puede tapar
const pasos = (p) => huecos(p).filter((h) => h.tipo !== 'ventana').map((h) => { const k = 0.32; return h.eje === 'x' ? [[h.x0 - k, h.z0 + 0.06], [h.x1 + k, h.z0 + 0.06], [h.x1 + k, h.z1 - 0.06], [h.x0 - k, h.z1 - 0.06]] : [[h.x0 + 0.06, h.z0 - k], [h.x1 - 0.06, h.z0 - k], [h.x1 - 0.06, h.z1 + k], [h.x0 + 0.06, h.z1 + k]]; });
// ¿Se puede dejar ahí? Devuelve { ok, why, sala }
export function cabe(h, o) {
  const p = plano(h), d = mueble[o.i], no = (why) => ({ ok: false, why });
  if (d.t === 'pared') {
    const w = pared(p, o.x, o.z, o.a); if (!w) return no('Tiene que ir en una pared.');
    const M2 = medidaPared(d, o), y0 = o.y + M2[2], y1 = o.y + M2[3], u = w.eje === 'x' ? o.z : o.x, s1 = w.eje === 'x' ? -w.n : w.n, a = u + (s1 > 0 ? M2[0] : -M2[1]), b = u + (s1 > 0 ? M2[1] : -M2[0]);
    if (a < w.d0 - 0.01 || b > w.d1 + 0.01) return no('No cabe en esta pared.');
    if ((!d.fijo && y0 < 0.02) || y1 > (p.alto || ALTO) - (w.sala.cielo ? 0 : 0.02) + (w.sala.cielo ? 0.4 : 0)) return no('Queda demasiado alto o demasiado bajo.');
    for (const q of huecos(p)) { if (q.eje !== w.eje || (q.a !== w.sala.id && q.b !== w.sala.id)) continue; const pos = q.eje === 'x' ? [q.x0, q.x1] : [q.z0, q.z1]; if (Math.min(...pos.map((v) => Math.abs(v - w.en))) > 0.05) continue; const [q0, q1] = q.eje === 'x' ? [q.z0, q.z1] : [q.x0, q.x1]; const mg = q.tipo === 'ventana' && !w.sala.cielo && estilo(h, w.sala).c ? 0.3 : q.tipo === 'ventana' ? 0.05 : 0.09; if (a < q1 + mg && b > q0 - mg && y0 < q.y1 + 0.06 && y1 > q.y0 - 0.06) return no(q.tipo === 'ventana' ? 'Ahí está la ventana.' : 'Ahí está la puerta.'); }
    for (const v of h.m) { if (v.u === o.u) continue; const e = mueble[v.i]; if (e.t !== 'pared') continue; const w2 = pared(p, v.x, v.z, v.a); if (!w2 || w2.sala !== w.sala || w2.lado !== w.lado) continue; const m3 = medidaPared(e, v), u2 = w.eje === 'x' ? v.z : v.x, a2 = u2 + (s1 > 0 ? m3[0] : -m3[1]), b2 = u2 + (s1 > 0 ? m3[1] : -m3[0]); if (a < b2 - 0.01 && b > a2 + 0.01 && y0 < v.y + m3[3] - 0.01 && y1 > v.y + m3[2] + 0.01) return no(`Choca con: ${e.n.toLowerCase()}.`); }
    return { ok: true, sala: w.sala };
  }
  if (d.t === 'techo') { const s1 = salaEn(p, o.x, o.z, -0.3); return !s1 ? no('Tiene que ir dentro de una estancia.') : s1.cielo ? no('En el patio no hay techo donde colgarla.') : h.m.some((v) => v.u !== o.u && mueble[v.i].t === 'techo' && Math.hypot(v.x - o.x, v.z - o.z) < 0.55) ? no('Ahí ya cuelga otra lámpara.') : { ok: true, sala: s1 }; }
  const P = esquinas(o, d), s0 = salaEn(p, o.x, o.z);
  if (!s0 || !dentro(s0.q, P, 0.012)) return no('No cabe entre las paredes.');
  if (d.t === 'alfombra') return { ok: true, sala: s0 };
  if (o.en) { const v = h.m.find((q) => q.u === o.en); if (!v) return no('Ya no está el mueble de debajo.'); for (const q of h.m) if (q.u !== o.u && q.en === o.en && !separados(P, esquinas(q))) return no(`Choca con: ${mueble[q.i].n.toLowerCase()}.`); return { ok: true, sala: s0 }; }
  for (const q of pasos(p)) if (!separados(P, q)) return no('Taparía una puerta.');
  for (const v of h.m) {
    if (v.u === o.u || v.en) continue; const e = mueble[v.i]; if (e.t === 'pared' || e.t === 'techo' || e.t === 'alfombra') continue; const Q = esquinas(v, e); if (separados(P, Q)) continue;
    const bajo = (a, b, B) => a.met && b.hue && !dentroGiro(B, a === d ? o : v); if (bajo(d, e, Q) || bajo(e, d, P)) continue; // las sillas se meten bajo la mesa
    return no(`Choca con: ${e.n.toLowerCase()}.`);
  }
  return { ok: true, sala: s0 };
}
function dentroGiro(P, o) { let ok = true; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; if ((b[0] - a[0]) * (o.z - a[1]) - (b[1] - a[1]) * (o.x - a[0]) < 0) ok = false; } return ok; }
// Pared en la que está un punto, mirando hacia la sala con el giro a: { sala, lado, eje, en, n, d0, d1 }
const LADOS = [['N', 0], ['O', 90], ['S', 180], ['E', 270]];
function pared(p, x, z, a) { const l = LADOS.find((q) => q[1] === (((a || 0) % 360) + 360) % 360); if (!l) return null; for (const s1 of p.salas) { const q = s1.q, w = muro(s1, l[0]), u = w.eje === 'x' ? z : x, v = w.eje === 'x' ? x : z; if (Math.abs(v - w.en) < 0.03 && u >= w.d0 && u <= w.d1) return w; void q; } return null; }
export function muro(s1, lado) { const q = s1.q; return lado === 'N' ? { sala: s1, lado, eje: 'z', en: q[1], n: 1, d0: q[0], d1: q[2], a: 0 } : lado === 'S' ? { sala: s1, lado, eje: 'z', en: q[3], n: -1, d0: q[0], d1: q[2], a: 180 } : lado === 'O' ? { sala: s1, lado, eje: 'x', en: q[0], n: 1, d0: q[1], d1: q[3], a: 90 } : { sala: s1, lado, eje: 'x', en: q[2], n: -1, d0: q[1], d1: q[3], a: 270 }; }
// [x0, x1, y0, y1] de lo que va en la pared (los cuadros dependen de la pintura)
const LADO_CUADRO = { cuadro_g: [1.08, 0.09], cuadro_m: [0.72, 0.065], cuadro_p: [0.4, 0.04] };
export function medidaPared(d, o) { const c = LADO_CUADRO[d.id]; if (c) { const a = Math.max(0.5, Math.min(2.1, (o && o.ar) || 1.3)), w = c[0] * Math.sqrt(a) / 2 + c[1] * 1.1, hh = c[0] / Math.sqrt(a) / 2 + c[1] * 1.1; return [-w, w, -hh, hh]; } if (d.id === 'tapiz') return [-0.7, 0.7, -0.52, 0.56]; const m2 = MEDIDAS[d.id]; return [m2[0], m2[1], m2[4], m2[5]]; }

// Lleva algo de pared a la pared más cercana a (x, z) de la sala
export function aPared(p, x, z, sala = null) {
  let best = null, bd = 1e9; for (const s1 of sala ? [sala] : p.salas) for (const [l] of LADOS) { const w = muro(s1, l), u = w.eje === 'x' ? z : x, v = w.eje === 'x' ? x : z, uu = Math.max(w.d0, Math.min(w.d1, u)), di = Math.hypot(u - uu, v - w.en); if (di < bd) { bd = di; best = { x: r2(w.eje === 'x' ? w.en : uu), z: r2(w.eje === 'x' ? uu : w.en), a: w.a, w }; } }
  return best;
}
// Pega al muro lo que se suelta cerca de él y lo pone de espaldas a la pared
export function arrima(h, o, girado) {
  const p = plano(h), d = mueble[o.i], s1 = salaEn(p, o.x, o.z, 0.4); if (!s1 || d.t === 'techo') return o;
  const q = s1.q, B = huella(d), at = (a) => { const s2 = Math.round(Math.sin(a * RAD)), c2 = Math.round(Math.cos(a * RAD)); const X = [], Z = []; for (const x of [B[0], B[1]]) for (const z of [B[2], B[3]]) { X.push(x * c2 + z * s2); Z.push(-x * s2 + z * c2); } return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; };
  if (!girado && d.t !== 'alfombra' && !enMedio(d) && !o.en) { const di = [[o.z + B[2] - q[1], 0], [o.x + B[2] - q[0], 90], [q[3] - o.z + B[2], 180], [q[2] - o.x + B[2], 270]].sort((a, b) => a[0] - b[0])[0]; if (di[0] < 0.35 && d.t === 'suelo') o.a = di[1]; }
  if (o.a % 90 === 0 && !o.en) { const e = at(o.a), g = 0.015, near = 0.2; if (o.x + e[0] < q[0] + near) o.x = q[0] - e[0] + g; else if (o.x + e[1] > q[2] - near) o.x = q[2] - e[1] - g; if (o.z + e[2] < q[1] + near) o.z = q[1] - e[2] + g; else if (o.z + e[3] > q[3] - near) o.z = q[3] - e[3] - g; }
  else if (!o.en) { const P = esquinas(o, d); let dx = 0, dz = 0; for (const [x, z] of P) { if (x < q[0]) dx = Math.max(dx, q[0] - x); if (x > q[2]) dx = Math.min(dx, q[2] - x); if (z < q[1]) dz = Math.max(dz, q[1] - z); if (z > q[3]) dz = Math.min(dz, q[3] - z); } o.x += dx; o.z += dz; }
  o.x = r2(o.x); o.z = r2(o.z); return o;
}
// Superficies de un mueble colocado, en el plano: { u, y, q: esquinas }
export function tapas(o) { const d = mueble[o.i]; return (d.tapa || []).map(([y, w, f, z0 = 0]) => { const s1 = Math.sin((o.a || 0) * RAD), c1 = Math.cos((o.a || 0) * RAD); return { u: o.u, y: r2(y + (d.t === 'pared' ? o.y : 0)), w, f, x: o.x + z0 * s1, z: o.z + z0 * c1, a: o.a || 0 }; }); }
export const enTapa = (tp, x, z, m2 = 0) => { const s1 = Math.sin(tp.a * RAD), c1 = Math.cos(tp.a * RAD), dx = x - tp.x, dz = z - tp.z, u = dx * c1 - dz * s1, v = dx * s1 + dz * c1; return Math.abs(u) <= tp.w / 2 + m2 && Math.abs(v) <= tp.f / 2 + m2; };
// Sitio libre para algo: en la sala que se mira y, si no, en la que mejor le va
export function busca(h, o, salaId = null, cerca = null) {
  const p = plano(h), d = mueble[o.i], aq = d.aq ? d.aq.split(' ') : null, lleno = (s1) => h.m.reduce((n, v) => { const e = mueble[v.i]; if (e.t !== d.t || salaEn(p, v.x, v.z) !== s1) return n; const b = d.t === 'suelo' ? huella(e) : 0; return n + (b ? ((b[1] - b[0]) * (b[3] - b[2])) / ((s1.q[2] - s1.q[0]) * (s1.q[3] - s1.q[1])) : 0.12); }, 0), pega = (s1) => { const k = aq ? aq.indexOf(s1.tipo) : 0, l = lleno(s1); return (k < 0 ? 5 : k * 0.25) + l * 2 + (l > 0.42 ? 6 : 0); }, nota = new Map(p.salas.map((s1) => [s1, pega(s1)])), L = p.salas.filter((s1) => !salaId || s1.id === salaId).sort((a, b) => nota.get(a) - nota.get(b)), hit = (q) => { const t1 = { ...o, ...q }; return cabe(h, t1).ok ? t1 : null; };
  for (const encima of d.t === 'sobre' ? [1, 0] : [0]) for (const s1 of L) { // lo pequeño, antes encima de un mueble que en el suelo
    const q = s1.q, cx = cerca ? cerca[0] : (q[0] + q[2]) / 2, cz = cerca ? cerca[1] : (q[1] + q[3]) / 2, C = [];
    if (d.t === 'techo') { const X = (q[0] + q[2]) / 2, Z = (q[1] + q[3]) / 2; for (const [x, z] of [[cx, cz], [X, Z], [X - 0.9, Z], [X + 0.9, Z], [X, Z - 0.9], [X, Z + 0.9]]) { const r = hit({ x: r2(x), z: r2(z), a: 0 }); if (r) return r; } continue; }
    if (encima) { for (const v of h.m) if (salaEn(p, v.x, v.z) === s1) for (const tp of tapas(v)) for (const [fu, fv] of [[0, 0], [-0.3, 0], [0.3, 0], [-0.42, 0], [0.42, 0], [0, 0.25], [0, -0.25]]) { const s2 = Math.sin(tp.a * RAD), c2 = Math.cos(tp.a * RAD), u = fu * tp.w, w = fv * tp.f; C.push({ x: r2(tp.x + u * c2 + w * s2), z: r2(tp.z - u * s2 + w * c2), y: tp.y, a: tp.a, en: v.u }); } }
    if (d.t === 'pared') for (const [l] of LADOS) { const w = muro(s1, l); for (let u = w.d0 + 0.2; u < w.d1; u += 0.15) C.push(w.eje === 'x' ? { x: w.en, z: r2(u), a: w.a, y: d.y } : { x: r2(u), z: w.en, a: w.a, y: d.y }); C.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)); }
    else if (!encima) {
      const B = huella(d), centro = d.t === 'alfombra' || enMedio(d) || d.met;
      if (!centro) for (const [l] of LADOS) { const w = muro(s1, l); for (let u = w.d0; u <= w.d1; u += 0.12) { const v = w.en + w.n * (-B[2] + 0.015); C.push(w.eje === 'x' ? { x: r2(v), z: r2(u), a: w.a } : { x: r2(u), z: r2(v), a: w.a }); } }
      if (!centro) C.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
      const G = []; for (let x = q[0] + 0.2; x < q[2]; x += 0.2) for (let z = q[1] + 0.2; z < q[3]; z += 0.2) for (const a of [0, 90]) G.push({ x: r2(x), z: r2(z), a }); G.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz) + (a.a - b.a) / 4000); C.push(...G);
    }
    for (const c of C) { const r = hit(c.en ? c : { ...c, en: undefined }); if (r) return r; }
  }
  return null;
}
// ---------------- Comprar, guardar y mudarse ----------------
export const guarda = (t) => saveTown(t);
export const hijos = (h, u) => h.m.filter((o) => o.en === u);
export const limpia = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null) delete o[k]; return o; };
// Al trastero, con lo que tenga encima
export function alTrastero(h, u) { const L = [u, ...hijos(h, u).map((o) => o.u)]; for (const v of L) { const i = h.m.findIndex((o) => o.u === v); if (i < 0) continue; const [o] = h.m.splice(i, 1); for (const k of ['x', 'z', 'y', 'a', 'en']) delete o[k]; h.g.push(o); } return L.length; }
export function vende(t, h, u) { let n = 0; for (const v of [...hijos(h, u).map((o) => o.u)]) alTrastero(h, v); for (const L of [h.m, h.g]) { const i = L.findIndex((o) => o.u === u); if (i >= 0) { n = num(L[i].c); L.splice(i, 1); } } t.plata += n; return n; }
// Edificio del pueblo donde se vive: el elegido o, si ya no está, otro del mismo tipo
export function edificio(t, h = hogar(t)) { const p = plano(h), en = h.ed && t.objs.findIndex((o) => o.x === h.ed[0] && o.y === h.ed[1] && p.ed.includes(o.b)); if (en != null && en >= 0) return en; for (const b of p.ed) { const k = t.objs.findIndex((o) => o.b === b); if (k >= 0) return k; } return t.objs.findIndex((o) => EDIF[o.b] && EDIF[o.b].cat === 'casas'); }
// Si se mueve en el pueblo el edificio donde se vive, la casa va con él. Hay que llamarla antes de cambiarlo de sitio
export function siSeMueve(t, o, x, y) { const h = t.hogar; if (h && t.objs[edificio(t, h)] === o) h.ed = [x, y]; }
export const hayPara = (t, p) => t.objs.some((o) => p.ed.includes(o.b));
// Lo que cuesta mudarse, descontando lo pagado por la casa de ahora
export const mudanza = (t, h, p) => precioCasa(p, t) - num(h.pag);
export function muda(t, h, id) {
  const p = planoDe[id], c = mudanza(t, h, p); if (!p || t.plata < c) return false;
  t.plata -= c; h.pag = precioCasa(p, t); h.c = id; delete h.ed; for (const o of h.m) { for (const k of ['x', 'z', 'y', 'a', 'en']) delete o[k]; h.g.push(o); } h.m = [];
  return true;
}
// Coloca solo todo lo guardado que quepa, primero lo grande
export function coloca(h) {
  const orden = { alfombra: 0, suelo: 1, techo: 2, pared: 3, sobre: 4 }, tam = (o) => { const b = mueble[o.i].t === 'pared' ? [0, 1, 0, 1] : huella(mueble[o.i]); return (b[1] - b[0]) * (b[3] - b[2]); }, L = [...h.g].sort((a, b) => orden[mueble[a.i].t] - orden[mueble[b.i].t] || (mueble[a.i].met || 0) - (mueble[b.i].met || 0) || tam(b) - tam(a)); let n = 0;
  for (const o of L) { let r = null; const d = mueble[o.i]; if (d.met) r = juntoAMesa(h, o); else if (d.id === 'mesilla') r = juntoACama(h, o); r = r || busca(h, { ...o }); if (!r) continue; h.g.splice(h.g.indexOf(o), 1); h.m.push(limpia(r)); n++; }
  return n;
}
// La mesilla, al lado de la cabecera
function juntoACama(h, o) { const M2 = huella(mueble[o.i]); for (const v of h.m) { const d = mueble[v.i]; if (!d.le) continue; const B = huella(d), s1 = Math.sin(v.a * RAD), c1 = Math.cos(v.a * RAD), z = B[2] - M2[2]; for (const x of [B[1] - M2[0] + 0.04, B[0] - M2[1] - 0.04]) { const r = { ...o, x: r2(v.x + x * c1 + z * s1), z: r2(v.z - x * s1 + z * c1), a: v.a }; if (cabe(h, r).ok) return r; } } return null; }
const enMedio = (d) => d.cen || (d.hue && d.id !== 'escritorio'); // mesas que van en medio, con sillas alrededor
function juntoAMesa(h, o) { for (const v of h.m) { const d = mueble[v.i]; if ((!d.hue && !d.cen) || d.id === 'escritorio' && h.m.some((q) => q.mesa === v.u)) continue; const B = huella(d), L = [[0, B[3], 180], [0, B[2], 0], [B[1], 0, 270], [B[0], 0, 90]]; if (B[1] > 0.8) L.unshift([-0.45, B[3], 180], [0.45, B[3], 180], [-0.45, B[2], 0], [0.45, B[2], 0]); for (const k of d.cen ? [0.26, 0.34, 0.44] : [0.12, 0.24]) for (const [x, z, a] of L) { const s1 = Math.sin(v.a * RAD), c1 = Math.cos(v.a * RAD), X = x + Math.sign(x && !z ? x : 0) * k, Z = z + Math.sign(z) * k, r = { ...o, x: r2(v.x + X * c1 + Z * s1), z: r2(v.z - X * s1 + Z * c1), a: (a + v.a) % 360 }; if (cabe(h, r).ok) return r; } } return null; }

// La primera casa viene con lo justo, ya colocado
const DE_SERIE = [['cama_forja', 'flores', 7.55, 3.95, 270], ['mesilla', 'nogal', 8.38, 2.9, 270], ['quinque', null, 8.4, 2.9, 270, 0.583, 1], ['camilla', 'flores', 2.6, 2.75, 0], ['silla_enea', 'verde', 2.6, 3.6, 180], ['silla_enea', 'verde', 1.72, 2.75, 90], ['silla_enea', 'verde', 3.5, 2.75, 270], ['cocina_lena', null, 1.3, 0.35, 0], ['fregadero', 'vichy', 2.4, 0.305, 0], ['cantarera', 'castano', 0.18, 1.6, 90], ['techo', 'crudo', 2.6, 2.75, 0], ['techo', 'crudo', 6.9, 3.4, 0], ['lavabo', null, 6.7, 0.25, 0], ['inodoro', null, 7.8, 0.29, 0], ['jarron', 'rojo', 2.6, 2.75, 0, 0.755, 3], ['calendario', null, 0, 3.0, 90, 1.55]];
export function nueva() {
  const h = { v: 1, c: 'casita', pag: 0, m: [], g: [], e: {}, u: 0 };
  for (const [i, k, x, z, a, y, en] of DE_SERIE) h.m.push(limpia({ u: ++h.u, i, k: k || undefined, x, z, a, y, en: en == null ? undefined : en + 1, c: 0 }));
  return h;
}
