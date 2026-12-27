// Datos y reglas de la casa propia: planos, catálogo de muebles, colocación, precios, mudanza y guardado.
// No dibuja nada: los modelos están en casa-muebles*.js y la vista 3D en casa3d.js.
// La casa va dentro de cada pueblo (t.hogar), así que usa sus monedas y su dificultad y entra sola en la copia de seguridad.
import { town, saveTown, level, byId as EDIF } from './pueblo-datos.js';
import { MEDIDAS } from './casa-medidas.js';

// ---------------- Planos ----------------
// Medidas en metros; x hacia la derecha y z hacia la calle (la fachada mira a +Z).
// sala: [x0, z0, x1, z1] por dentro. Entre dos salas quedan 16 cm de tabique y por fuera 40 cm de muro.
// puertas: [sala, sala, centro, ancho, alto, tipo, desde el suelo] · fuera: [sala, lado, centro, ancho, alto, desde el suelo, tipo]
// Con dos plantas (pl: 2), las habitaciones de arriba (k: 1) se dibujan al lado de las de abajo, corridas `paso` metros en x, como en el
// papel de un arquitecto: así cada punto del plano es de una sola habitación. esc: la escalera, que sube de z0 a z1 y sale en las dos plantas
// (abajo y arriba); de, a: las estancias a las que da. entre: va entre medianeras, sin huecos a los lados
export const TABIQUE = 0.16, MURO = 0.4, ALTO = 2.9, OJOS = 1.56, PLANTA = 3.15; // PLANTA: de suelo a suelo (PISO en libre/planos.js)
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
  { id: 'vecina', n: 'Casa de dos plantas', d: 'Va pegada a las de al lado. Abajo, sala, cocina, despacho y patio; arriba, dos dormitorios, el baño y balcones a la calle.', cost: 2200, ed: [], pl: 2, entre: 1, paso: 9, esc: { q: [0, 3.8, 0.95, 10], z0: 9.05, z1: 4.73, de: 'zaguan', a: 'paso' }, salas: [
    s('sala', 'Sala', [3.16, 4.9, 7.2, 10], 'sala', EH), s('zaguan', 'Zaguán', [1.11, 3.8, 3.0, 10], 'paso', { s: 'hidra', p: 'cal', z: 'azulejo' }), s('cocina', 'Cocina', [3.16, 0, 7.2, 4.74], 'cocina', EC), s('despacho', 'Despacho', [0, 0, 3.0, 3.64], 'estudio', { s: 'hidra', p: 'cal', z: '' }), s('patio', 'Patio', [0, -4.4, 7.2, -0.4], 'patio', { s: 'empedrado', p: 'cal', z: 'azulejo' }, { cielo: 1 }),
    s('paso', 'Pasillo de arriba', [10.11, 3.8, 12.0, 5.14], 'paso', { s: 'barro', p: 'cal', z: '' }, { k: 1 }), s('alcoba', 'Alcoba', [10.11, 5.3, 16.2, 10], 'dorm', { s: 'tarima', p: 'cal', z: '', c: 'crudo' }, { k: 1 }), s('dorm2', 'Segundo dormitorio', [12.16, 0, 16.2, 5.14], 'dorm', ED, { k: 1 }), s('bano', 'Baño', [9, 0, 12.0, 3.64], 'bano', EB, { k: 1 })],
    puertas: [['sala', 'zaguan', 7.3, 1.2, 2.2, 'arco'], ['zaguan', 'esc', 9.52, 0.85, 2.15, 'arco'], ['zaguan', 'cocina', 4.27, 0.8, 2.1, 'puerta'], ['zaguan', 'despacho', 2.0, 0.85, 2.1, 'puerta'], ['sala', 'cocina', 5.6, 1.2, 2.2, 'arco'], ['cocina', 'patio', 4.3, 1.0, 2.15, 'puerta'], ['cocina', 'patio', 6.0, 1.0, 1.05, 'ventana', 1.15], ['despacho', 'patio', 1.5, 1.0, 1.25, 'ventana', 0.95], ['paso', 'esc2', 4.27, 0.85, 2.15, 'arco'], ['paso', 'alcoba', 11.2, 0.85, 2.1, 'puerta'], ['paso', 'dorm2', 4.47, 0.85, 2.1, 'puerta'], ['paso', 'bano', 11.1, 0.8, 2.1, 'puerta']],
    fuera: [['zaguan', 'S', 2.05, 1.15, 2.3, 0, 'calle'], ['sala', 'S', 5.2, 1.1, 1.5, 0.8, 'ventana'], ['alcoba', 'S', 11.05, 1.0, 2.25, 0, 'balcon'], ['alcoba', 'S', 14.2, 1.0, 2.25, 0, 'balcon'], ['dorm2', 'N', 14.2, 1.0, 1.35, 0.9, 'ventana'], ['bano', 'N', 10.5, 0.7, 0.8, 1.4, 'ventana'], ['esc2', 'S', 9.475, 0.45, 0.8, 1.25, 'ventana']] },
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
for (const p of PLANOS) if (p.esc) { const e = p.esc, q = e.q, n = 'Escalera', o = { n, tipo: 'paso', e: {} }; e.abajo = { id: 'esc', q, ...o }; e.arriba = { id: 'esc2', k: 1, q: [q[0] + p.paso, q[1], q[2] + p.paso, q[3]], ...o }; }
export const planoDe = Object.fromEntries(PLANOS.map((p) => [p.id, p]));
// Todo lo que se pisa: las estancias y, si la hay, la escalera (que no se amuebla ni sale en las listas)
export const todas = (p) => (p.esc ? [...p.salas, p.esc.abajo, p.esc.arriba] : p.salas);
// El plano con los balcones que tiene la fachada (bal, como en libre/fachadas.js). Donde no hay balcón queda una ventana
const CON = new Map();
export function conBalcones(p, bal = 'sueltos') {
  if (!p.fuera.some((f) => f[6] === 'balcon')) return p; const c = `${p.id}|${bal}`; if (CON.has(c)) return CON.get(c); let i = 0;
  const v = { ...p, fuera: p.fuera.map((f) => (f[6] !== 'balcon' ? f : bal === 'no' || (i++ && (bal === 'uno' || bal === 'cierro')) ? [f[0], f[1], f[2], f[3], 1.35, 0.9, 'ventana'] : [...f.slice(0, 6), bal === 'cierro' ? 'cierro' : 'balcon'])) }; CON.set(c, v); return v;
}
// Lo que sube la escalera en cada punto, desde el suelo de abajo
export const subida = (p, z) => { const e = p.esc; return PLANTA * Math.max(0, Math.min(1, (e.z0 - z) / (e.z0 - e.z1))); };
export const metros = (p) => Math.round(p.salas.reduce((a, r) => a + (r.q[2] - r.q[0]) * (r.q[3] - r.q[1]), 0));

// Puertas y ventanas con su sitio exacto: { eje, x0, x1, z0, z1, y0, y1, tipo, a, b } (el hueco, con el grueso del muro)
export function huecos(p) {
  if (p._h) return p._h;
  const R = Object.fromEntries(todas(p).map((r) => [r.id, r.q])), L = [];
  for (const [a, b, c, w, h, tipo, y0 = 0] of p.puertas) {
    const A = R[a], B = R[b], near = (u, v) => Math.abs(u - v) < 0.45;
    let g = null; if (near(A[2], B[0])) g = ['x', A[2], B[0]]; else if (near(B[2], A[0])) g = ['x', B[2], A[0]]; else if (near(A[3], B[1])) g = ['z', A[3], B[1]]; else g = ['z', B[3], A[1]];
    L.push({ eje: g[0], ...(g[0] === 'x' ? { x0: g[1], x1: g[2], z0: c - w / 2, z1: c + w / 2 } : { x0: c - w / 2, x1: c + w / 2, z0: g[1], z1: g[2] }), y0, y1: y0 + h, tipo, a, b, ...(tipo === 'ventana' ? { lado: g[0] === 'x' ? (g[1] === A[2] ? 'E' : 'O') : g[1] === A[3] ? 'S' : 'N' } : {}) });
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
  cerezo: ['Cerezo', '#A95F38'], lavada: ['Lavada', '#B9B0A0'], burdeos: ['Burdeos', '#6A2A2B'], celeste: ['Celeste', '#A9C3D3'], lila: ['Lila', '#B9A7C2'], choco: ['Chocolate', '#74503C'], rayasa: ['Rayas azules', 'repeating-linear-gradient(90deg,#DCE6F0 0 5px,#8FA3B8 5px 9px)'], vichya: ['Cuadros azules', 'repeating-conic-gradient(#A3BCDB 0 25%,#fff 0 50%) 0 0/12px 12px'],
  dorado: ['Dorado', '#D8AC52'], piedra: ['Piedra', '#B49C7E'], cal: ['Encalada', '#F6F2E8'], cuero: ['Cuero', '#7C4529'], miel: ['Miel', '#A9672E'], rojo: ['Rojo', '#C9333C'], limon: ['Limonero', '#F2D23C'], naranjo: ['Naranjo', '#EE8A24'], buganvilla: ['Buganvilla', '#C0367E'], jazmin: ['Jazmín', '#FDFBF3'], canela: ['Canela', '#B98550'], naranja: ['Naranja', '#D08A4A'], negro: ['Negro', '#2A2624'],
  torero: ['Torero', 'radial-gradient(circle at 62% 58%,#CC2F2A 0 24%,transparent 26%),radial-gradient(circle at 44% 46%,#2A2220 0 22%,transparent 24%),radial-gradient(circle,#E9B95A 0 58%,#2A2523 60%)'], flamenca: ['Flamenca', 'radial-gradient(circle at 50% 66%,#D4402C 0 32%,transparent 34%),radial-gradient(circle at 50% 34%,#2A1A16 0 14%,transparent 16%),radial-gradient(circle,#E9B95A 0 58%,#2A2523 60%)'],
};
const MA = ['nogal', 'castano', 'roble', 'pino', 'cerezo', 'caoba', 'oscura', 'vieja', 'lavada', 'blanca', 'crema', 'verde', 'azul', 'negra'], TE = ['granate', 'teja', 'rosa', 'mostaza', 'crudo', 'blanco', 'oliva', 'celeste', 'marino', 'lila', 'choco', 'gris', 'flores', 'rayas', 'rayasr', 'rayasa', 'vichy', 'vichyv', 'vichya'], SI = ['verde', 'azul', 'almagra', 'albero', 'nogal', 'castano', 'pino', 'oscura', 'negra', 'blanca', 'crema'], MC = ['dorado', 'nogal', 'negra', 'blanca'];
const PI2 = ['azul', 'verde', 'almagra', 'albero', 'crema', 'blanca', 'negra'], HI = ['negra', 'blanca', 'verde', 'azul'], CU = ['cuero', 'miel', 'burdeos', 'verde', 'negro']; // pintados con flores, hierro y cuero
const con = (a, l) => [a, ...l.filter((x) => x !== a)];

// ---------------- Catálogo ----------------
// t: suelo · pared · techo · sobre (encima de otro mueble, o en el suelo) · alfombra
// tapa: [alto, ancho, fondo, z?] superficies donde poner cosas · y: altura a la que se cuelga · aq: estancias donde pega
// as: asientos [x, alto, z, giro] y le: sitios para tumbarse [x, alto, z, giro], con la cabeza hacia -z si no hay giro (para los personajes que vengan después)
// met: cabe bajo una mesa · hue: mesa con sitio debajo · mur: mesa que va arrimada a la pared · mes: mesilla, va junto a la cama
// col: colores · col2: segundo color (madera o tela) · l1, l2: cómo se llama cada uno
// tb: otra lista en la que también sale, al final
export const CATS_CASA = [
  { id: 'sillas', n: 'Sillas' }, { id: 'sillones', n: 'Sillones y sofás' }, { id: 'mesas', n: 'Mesas' }, { id: 'camas', n: 'Camas' }, { id: 'armarios', n: 'Armarios' }, { id: 'dormitorio', n: 'Dormitorio' }, { id: 'guardar', n: 'Aparadores y vitrinas' }, { id: 'cocina', n: 'Cocina' }, { id: 'bano', n: 'Baño' }, { id: 'luz', n: 'Luces' }, { id: 'pared', n: 'Paredes' }, { id: 'alfombras', n: 'Alfombras' }, { id: 'plantas', n: 'Plantas' }, { id: 'ocio', n: 'Música y ocio' }, { id: 'patio', n: 'Patio' }, { id: 'compania', n: 'Animales' }, { id: 'solera', n: 'Con solera' },
];
const D = []; let cat = '';
const m = (id, n, c, d, o = {}) => D.push({ id, cat, n, c, d, t: 'suelo', ...o });
cat = 'sillas';
const S1 = [[0, 0.45, 0, 0]], MAD = { l2: 'Madera', col2: MA }, mad = (k, ...o) => ({ l1: 'Tapizado', l2: 'Madera', col2: con(k, [...o, ...MA]) }), ropaC = (k) => ({ l1: 'Madera', l2: 'Colcha', col2: con(k, TE) });
m('silla_enea', 'Silla de enea', 30, 'Pintada a mano, como las de los patios.', { col: SI, as: S1, met: 1 });
m('silla_sev', 'Silla de feria', 45, 'Torneada, de enea y con flores pintadas.', { col: con('almagra', SI), as: S1, met: 1 });
m('silla_rust', 'Silla de campo', 35, 'De tabla, con un corazón calado.', { col: con('pino', MA), as: S1, met: 1 });
m('silla_pal', 'Silla de palillos', 50, 'Con el respaldo en arco.', { col: con('castano', MA), as: [[0, 0.46, 0, 0]], met: 1 });
m('silla_thonet', 'Silla de café', 60, 'De madera curvada y rejilla.', { col: con('negra', MA), as: S1, met: 1 });
m('silla_rej', 'Silla de rejilla', 75, 'De respaldo ovalado.', { col: MA, as: S1, met: 1, aq: 'comedor sala dorm' });
m('silla_com', 'Silla isabelina', 80, 'De comedor, con patas curvas.', { col: TE, ...mad('caoba', 'dorado'), as: [[0, 0.5, 0, 0]], met: 1, aq: 'comedor sala' });
m('silla_tapi', 'Silla tapizada', 85, 'Entera de tela, con clavos dorados.', { col: con('oliva', TE), ...mad('nogal'), as: [[0, 0.49, 0, 0]], met: 1, aq: 'comedor sala' });
m('silla_cast', 'Silla castellana', 90, 'De cuero, con clavos y chambrana tallada.', { col: CU, ...mad('oscura'), l1: 'Cuero', as: [[0, 0.5, 0, 0]], met: 1, aq: 'comedor sala estudio' });
m('silla_torn', 'Silla salomónica', 100, 'De respaldo alto y columnas retorcidas.', { col: TE, ...mad('oscura'), as: [[0, 0.5, 0, 0]], met: 1, aq: 'comedor sala' });
m('silla_tij', 'Silla de tijera', 25, 'De listones, se pliega.', { col: con('verde', [...SI, 'pino']), as: [[0, 0.46, 0, 0]], met: 1, aq: 'patio cocina' });
m('banqueta', 'Banqueta', 20, 'Pequeña y para todo.', { col: con('pino', SI), as: [[0, 0.46, 0, 0]], met: 1, tapa: [[0.465, 0.3, 0.3]] });
m('taburete', 'Taburete alto', 40, 'De enea, para la mesa tocinera.', { col: con('castano', SI), as: [[0, 0.68, 0, 0]], aq: 'cocina bodega' });
cat = 'sillones';
m('sillon_enea', 'Sillón de enea', 60, 'Con brazos, para la vera de la lumbre.', { col: con('nogal', SI), as: S1, met: 1 });
m('mecedora', 'Mecedora', 110, 'De asiento de enea. Tócala y se mece.', { col: MA, as: [[0, 0.44, 0, 0]] });
m('mec_curva', 'Mecedora de Viena', 140, 'De madera curvada y rejilla. Tócala y se mece.', { col: con('negra', MA), as: [[0, 0.43, 0, 0]] });
m('mec_tap', 'Mecedora tapizada', 130, 'Mullida, para la siesta. Tócala y se mece.', { col: con('oliva', TE), ...mad('nogal'), as: [[0, 0.52, 0, 0]] });
m('orejero', 'Sillón orejero', 160, 'Para leer el artículo del día.', { col: con('oliva', TE), ...mad('nogal'), as: [[0, 0.5, 0.05, 0]], aq: 'sala dorm estudio' });
m('butacon', 'Butacón', 150, 'De brazos redondos y faldón.', { col: con('rayas', TE), as: [[0, 0.5, 0.08, 0]], aq: 'sala dorm' });
m('isabelino', 'Sillón isabelino', 190, 'De medallón, con la madera tallada.', { col: TE, ...mad('caoba', 'dorado'), as: [[0, 0.5, 0, 0]], aq: 'sala dorm' });
m('frailero', 'Sillón frailero', 170, 'Castellano, de cuero o de terciopelo.', { col: [...CU, 'granate', 'oliva', 'marino', 'mostaza'], ...mad('oscura'), as: [[0, 0.5, 0, 0]], aq: 'sala estudio' });
m('capitone', 'Sillón de cuero', 200, 'Abotonado, de club inglés.', { col: CU, as: [[0, 0.47, 0.1, 0]], aq: 'sala estudio' });
m('mimbre', 'Butaca de mimbre', 90, 'Con sus cojines.', { col: ['castano', 'blanca', 'oscura'], as: [[0, 0.46, 0.04, 0]], aq: 'patio sala' });
m('butaca_cine', 'Butaca de cine', 130, 'Rescatada de un cine de verano.', { col: con('granate', TE), as: [[0, 0.5, 0.07, 0]], aq: 'sala' });
m('descalzadora', 'Descalzadora', 90, 'Butaquita baja para el dormitorio.', { col: con('rosa', TE), ...mad('nogal'), as: [[0, 0.4, 0, 0]], aq: 'dorm' });
m('puf', 'Puf de cuero', 50, 'Cosido a mano.', { col: ['cuero', 'verde'], as: [[0, 0.36, 0, 0]] });
m('sofa', 'Tresillo clásico', 260, 'Tapizado y con la madera tallada.', { col: TE, ...mad('nogal', 'dorado'), as: [[-0.5, 0.45, 0.05, 0], [0, 0.45, 0.05, 0], [0.5, 0.45, 0.05, 0]], aq: 'sala' });
m('sofa_faldon', 'Sofá de faldón', 250, 'De brazos redondos y con dos cojines.', { col: con('flores', TE), l1: 'Tapizado', l2: 'Cojines', col2: con('rosa', TE), as: [[-0.34, 0.5, 0.09, 0], [0.34, 0.5, 0.09, 0]], aq: 'sala' });
m('chester', 'Sofá de cuero', 360, 'Abotonado, de tres plazas.', { col: CU, as: [[-0.52, 0.47, 0.1, 0], [0, 0.47, 0.1, 0], [0.52, 0.47, 0.1, 0]], aq: 'sala estudio' });
m('canape', 'Canapé de rejilla', 230, 'De madera y rejilla, con dos rulos.', { col: con('crudo', TE), ...mad('nogal'), as: [[-0.5, 0.52, 0.03, 0], [0, 0.52, 0.03, 0], [0.5, 0.52, 0.03, 0]], aq: 'sala paso' });
m('sofa_rayas', 'Sofá de patas altas', 220, 'De los años cincuenta.', { col: con('rayasa', TE), ...mad('castano'), as: [[-0.42, 0.46, 0.05, 0], [0.42, 0.46, 0.05, 0]], aq: 'sala' });
m('sofa_mod', 'Sofá moderno', 240, 'Mullido y sencillo.', { col: con('gris', TE), as: [[-0.5, 0.48, 0.08, 0], [0.5, 0.48, 0.08, 0]], aq: 'sala' });
m('sofa_mim', 'Sofá de mimbre', 170, 'De dos plazas, para el patio.', { col: ['castano', 'blanca', 'oscura'], l1: 'Mimbre', l2: 'Cojines', col2: con('vichyv', TE), as: [[-0.32, 0.52, 0.06, 0], [0.32, 0.52, 0.06, 0]], aq: 'patio sala' });
m('divan', 'Diván', 240, 'Para tumbarse a leer.', { col: con('marino', TE), ...mad('nogal'), as: [[0.3, 0.46, 0.05, 0]], le: [[0, 0.46, 0.03, 90]], aq: 'sala dorm' });
m('poyo', 'Poyo con cojines', 130, 'De obra, encalado, con su azulejo.', { col: con('rayasr', TE), as: [[-0.5, 0.52, 0.03, 0], [0, 0.52, 0.03, 0], [0.5, 0.52, 0.03, 0]], aq: 'patio cocina paso' });
m('banco', 'Escaño de madera', 120, 'Banco largo con respaldo.', { col: con('castano', MA), as: [[-0.33, 0.45, 0, 0], [0.33, 0.45, 0, 0]] });
cat = 'mesas';
m('camilla', 'Mesa camilla', 120, 'Con faldas hasta el suelo y tapete de ganchillo.', { col: con('flores', TE), tapa: [[0.755, 0.8, 0.8]], cen: 1, aq: 'sala comedor' });
m('comedor', 'Mesa de comedor', 180, 'Maciza y con patas torneadas. Para seis.', { col: con('castano', MA), tapa: [[0.752, 1.7, 0.76]], hue: 1, aq: 'comedor cocina sala' });
m('mesa_cast', 'Mesa castellana', 240, 'De patas de lira y fiadores de hierro.', { col: con('oscura', MA), tapa: [[0, 1.7, 0.76]], hue: 1, aq: 'comedor sala' });
m('mesa_larga', 'Mesa de cortijo', 280, 'Larguísima, para diez.', { col: con('vieja', MA), tapa: [[0, 2.4, 0.84]], hue: 1, aq: 'comedor cocina' });
m('mesa_oval', 'Mesa ovalada', 230, 'De dos pies, elegante.', { col: con('caoba', MA), tapa: [[0, 1.3, 0.7]], hue: 1, aq: 'comedor sala' });
m('redonda', 'Mesa redonda', 140, 'De un solo pie.', { col: con('caoba', MA), tapa: [[0.746, 0.85, 0.85]], hue: 1, aq: 'comedor sala' });
m('mesa_alas', 'Mesa de alas', 160, 'Las alas se abren cuando viene gente.', { col: con('castano', MA), tapa: [[0, 0.95, 0.6]], hue: 1, aq: 'comedor sala cocina' });
m('mesa_cuad', 'Mesa cuadrada', 90, 'Para cuatro, con cajón.', { col: con('verde', MA), tapa: [[0, 0.76, 0.76]], hue: 1, aq: 'cocina comedor' });
m('mesa_cocina', 'Mesa de cocina', 90, 'Con hule de cuadros y cajón.', { col: con('blanca', MA), tapa: [[0.736, 1.1, 0.68]], hue: 1, aq: 'cocina' });
m('tocinera', 'Mesa tocinera', 210, 'Alta, de mármol, para guisar.', { col: con('castano', MA), tapa: [[0, 1.28, 0.6]], aq: 'cocina', cen: 1 });
m('mesa_juego', 'Mesa de juego', 170, 'De tapete verde, con la partida a medias.', { col: con('caoba', MA), hue: 1, aq: 'sala estudio' });
m('velador', 'Velador', 100, 'Mármol y pie de forja, como en los cafés.', { tapa: [[0.733, 0.46, 0.46]], hue: 1, aq: 'patio sala' });
m('baja', 'Mesa baja', 80, 'Para delante del sofá.', { col: con('castano', MA), tapa: [[0.41, 1.0, 0.5]], aq: 'sala', cen: 1 });
m('baja_red', 'Mesa baja redonda', 95, 'Con balda de rejilla.', { col: MA, tapa: [[0, 0.6, 0.6]], aq: 'sala', cen: 1 });
m('baja_marm', 'Mesa baja de mármol', 150, 'De patas curvas y doradas.', { col: ['dorado', ...MA], tapa: [[0, 0.96, 0.48]], aq: 'sala', cen: 1 });
m('auxiliar', 'Mesita auxiliar', 50, 'Redonda, para una lámpara.', { col: MA, tapa: [[0.578, 0.34, 0.34]] });
m('nido', 'Mesas nido', 90, 'Tres, una dentro de otra.', { col: con('caoba', MA), tapa: [[0, 0.5, 0.32, -0.1]], aq: 'sala dorm' });
m('consola', 'Consola', 150, 'De entrada, con tapa de mármol.', { col: con('caoba', MA), tapa: [[0.826, 1.0, 0.32]], aq: 'paso sala' });
m('cons_forja', 'Consola de forja', 120, 'De hierro, con la tapa de madera.', { col: con('castano', MA), tapa: [[0, 1.08, 0.3]], aq: 'paso sala patio' });
m('mesa_est', 'Mesa de estudio', 110, 'Con dos cajones.', { col: con('pino', MA), tapa: [[0.741, 1.0, 0.48, 0.02]], hue: 1, mur: 1, aq: 'estudio dorm sala' });
m('escritorio', 'Escritorio', 260, 'Con siete cajones y tapa de cuero verde.', { col: con('caoba', MA), tapa: [[0.738, 1.24, 0.6]], hue: 1, mur: 1, aq: 'estudio sala' });
m('secreter', 'Secreter', 280, 'Con la tapa abierta y una carta a medias.', { col: MA, tapa: [[0, 0.7, 0.3]], aq: 'estudio sala dorm' });
m('buro', 'Buró', 240, 'La tapa se cierra con llave.', { col: MA, tapa: [[1.07, 0.88, 0.24, -0.11]], aq: 'estudio sala' });
cat = 'camas';
const L2 = [[-0.35, 0.58, 0], [0.35, 0.58, 0]], hierro = { l1: 'Colcha', l2: 'Hierro', col2: HI };
m('cama_forja', 'Cama de forja', 260, 'Con bolas doradas y colcha.', { col: con('flores', TE), ...hierro, le: L2, aq: 'dorm' });
m('cama_isab', 'Cama isabelina', 330, 'De hierro, con el medallón pintado.', { col: con('crudo', TE), ...hierro, le: L2, aq: 'dorm' });
m('cama_laton', 'Cama de latón', 340, 'Con bolitas de porcelana.', { col: con('celeste', TE), l1: 'Colcha', le: L2, aq: 'dorm' });
m('cama_madera', 'Cama de matrimonio', 280, 'Cabecero de madera tallada.', { col: MA, ...ropaC('crudo'), le: L2, aq: 'dorm' });
m('cama_salom', 'Cama salomónica', 380, 'De columnas retorcidas, como las de antes.', { col: con('oscura', MA), ...ropaC('granate'), le: L2, aq: 'dorm' });
m('cama_barco', 'Cama de góndola', 350, 'De caoba, con los dos testeros curvos.', { col: con('caoba', MA), ...ropaC('crudo'), le: L2, aq: 'dorm' });
m('cama_pint', 'Cama pintada', 300, 'Con flores en el cabecero.', { col: PI2, ...ropaC('flores'), le: L2, aq: 'dorm' });
m('cama_campo', 'Cama de tablas', 230, 'Rústica y recia.', { col: con('vieja', MA), ...ropaC('rayasa'), le: L2, aq: 'dorm' });
m('cama_rej', 'Cama de rejilla', 270, 'Ligera, de madera y rejilla.', { col: con('castano', MA), ...ropaC('crudo'), le: L2, aq: 'dorm' });
m('cama_tapi', 'Cama tapizada', 320, 'De cabecero abotonado.', { col: con('gris', TE), l1: 'Tapizado', l2: 'Colcha', col2: con('crudo', TE), le: L2, aq: 'dorm' });
m('cama_dosel', 'Cama con dosel', 520, 'Con cortinas, digna de una casa señorial.', { col: con('crudo', TE), l1: 'Telas', ...MAD, le: L2, aq: 'dorm' });
m('cama_ind', 'Cama pequeña', 140, 'De una persona, con barrotes.', { col: con('blanca', MA), ...ropaC('vichyv'), le: [[0, 0.58, 0]], aq: 'dorm' });
m('cama_hierro', 'Cama pequeña de hierro', 130, 'De una persona, pintada.', { col: con('blanca', [...HI, 'almagra', 'crema']), l1: 'Hierro', l2: 'Colcha', col2: con('rayasr', TE), le: [[0, 0.58, 0]], aq: 'dorm' });
m('cama_gem', 'Camas gemelas', 300, 'Dos, con la mesilla en medio.', { col: MA, ...ropaC('vichya'), le: [[-0.76, 0.58, 0], [0.76, 0.58, 0]], aq: 'dorm' });
m('litera', 'Litera', 260, 'Para cuando vienen los nietos.', { col: con('pino', MA), ...ropaC('rayasa'), le: [[0, 0.54, 0]], aq: 'dorm' });
m('cama_turca', 'Cama turca', 210, 'De día, sofá; de noche, cama.', { col: con('rayasr', TE), ...mad('blanca'), as: [[-0.5, 0.52, 0.1, 0], [0.5, 0.52, 0.1, 0]], le: [[0, 0.52, 0.06, 90]], aq: 'dorm sala estudio' });
m('cuna', 'Cuna mecedora', 130, 'De barrotes. Tócala y se mece.', { col: con('pino', MA), aq: 'dorm' });
m('moises', 'Moisés', 100, 'De mimbre, con su capota.', { col: con('blanco', TE), aq: 'dorm' });
cat = 'armarios';
m('armario', 'Ropero de luna', 320, 'Armario grande con espejo.', { col: con('caoba', MA), aq: 'dorm' });
m('arm_dos', 'Armario de dos puertas', 260, 'De cuarterones, con un cajón abajo.', { col: con('castano', MA), aq: 'dorm paso' });
m('arm_tres', 'Armario de tres cuerpos', 460, 'Con dos lunas y la madera tallada.', { col: MA, aq: 'dorm' });
m('arm_est', 'Armario estrecho', 210, 'De una puerta, con su espejo.', { col: con('caoba', MA), aq: 'dorm paso' });
m('arm_cast', 'Armario castellano', 380, 'De cuarterones en punta de diamante.', { col: con('oscura', MA), aq: 'dorm sala paso' });
m('arm_pint', 'Armario pintado', 330, 'Con ramos de flores en las puertas.', { col: PI2, aq: 'dorm' });
m('arm_rust', 'Armario de tablas', 220, 'De campo, con herrajes de hierro.', { col: con('vieja', MA), aq: 'dorm cocina bodega' });
m('arm_pers', 'Armario de persianas', 280, 'De lamas, fresco para la ropa.', { col: con('verde', MA), aq: 'dorm bano' });
m('arm_prov', 'Armario de arco', 340, 'Con tela fruncida tras la malla.', { col: con('crema', MA), l1: 'Madera', l2: 'Tela', col2: con('vichyv', TE), aq: 'dorm cocina' });
m('arm_deco', 'Armario redondeado', 300, 'De los años treinta, con luna redonda.', { col: con('cerezo', MA), aq: 'dorm' });
m('fresquera', 'Alacena de tela metálica', 190, 'La fresquera de la cocina.', { col: con('blanca', MA), aq: 'cocina' });
m('alacena', 'Alacena de obra', 260, 'Con arco, baldas y la loza a la vista.', { col: con('verde', MA), aq: 'cocina comedor' });
m('rinconera', 'Rinconera', 200, 'Para el rincón. Gírala si va en el otro.', { col: con('castano', MA), aq: 'comedor sala cocina' });
cat = 'dormitorio';
m('mesilla', 'Mesilla de noche', 70, 'Con tapa de mármol.', { col: MA, tapa: [[0.583, 0.42, 0.34]], aq: 'dorm', mes: 1 });
m('mesilla_alta', 'Mesilla antigua', 90, 'Alta, con puerta y copete.', { col: con('caoba', MA), tapa: [[0.733, 0.36, 0.28, 0.03]], aq: 'dorm', mes: 1 });
m('mesilla_red', 'Mesilla redonda', 80, 'Con cajón y pañito.', { col: MA, tapa: [[0, 0.28, 0.28]], aq: 'dorm sala', mes: 1 });
m('mesilla_rust', 'Mesilla de campo', 55, 'Con cajón y una balda para los libros.', { col: con('pino', MA), tapa: [[0, 0.42, 0.36]], aq: 'dorm', mes: 1 });
m('mesilla_pint', 'Mesilla pintada', 75, 'Con flores, a juego con la cama.', { col: PI2, tapa: [[0, 0.4, 0.34]], aq: 'dorm', mes: 1 });
m('comoda', 'Cómoda', 200, 'Cuatro cajones y tapa de mármol rosa.', { col: MA, tapa: [[0.909, 1.06, 0.44]], aq: 'dorm sala' });
m('com_bombe', 'Cómoda panzuda', 320, 'De frente curvo y herrajes dorados.', { col: con('cerezo', MA), tapa: [[0, 1.08, 0.44]], aq: 'dorm sala' });
m('com_cast', 'Cómoda castellana', 230, 'Seis cajones y tiradores de hierro.', { col: con('oscura', MA), tapa: [[0, 1.16, 0.44]], aq: 'dorm sala paso' });
m('com_pint', 'Cómoda pintada', 210, 'Con flores y tiradores de loza.', { col: con('crema', PI2), tapa: [[0, 0.94, 0.4]], aq: 'dorm' });
m('chifonier', 'Chifonier', 190, 'Alto y estrecho, de seis cajones.', { col: MA, tapa: [[0, 0.58, 0.36]], aq: 'dorm' });
m('tocador', 'Tocador', 220, 'Con espejo ovalado y cajoncitos.', { col: con('blanca', MA), tapa: [[0.755, 0.5, 0.2, 0.08]], aq: 'dorm' });
m('toc_fald', 'Tocador de faldas', 170, 'Con espejo de tres hojas.', { col: con('flores', TE), aq: 'dorm' });
m('espejo_pie', 'Espejo de pie', 150, 'De cuerpo entero.', { col: con('caoba', MA), aq: 'dorm paso' });
m('banco_cama', 'Banqueta larga', 100, 'Para los pies de la cama.', { col: con('celeste', TE), ...mad('nogal', 'dorado'), as: [[-0.3, 0.5, 0, 0], [0.3, 0.5, 0, 0]], aq: 'dorm paso', cen: 1 });
m('baul', 'Baúl', 120, 'De los de viaje, con herrajes.', { col: con('vieja', MA), aq: 'dorm' });
m('arcon', 'Arcón castellano', 180, 'Roble tallado para la ropa blanca.', { col: con('oscura', MA), tapa: [[0.6, 1.1, 0.42]], as: [[0, 0.6, 0, 0]], aq: 'paso sala dorm' });
m('biombo', 'Biombo', 110, 'De tres hojas, de madera y tela.', { col: con('flores', TE), l1: 'Tela', l2: 'Madera', col2: con('negra', MA), aq: 'dorm' });
m('galan', 'Galán de noche', 70, 'Con la chaqueta y los zapatos.', { col: con('castano', MA), aq: 'dorm' });
m('perchero', 'Perchero de pie', 70, 'Con un sombrero olvidado.', { col: MA, aq: 'paso dorm', cj: [-0.24, 0.24, -0.24, 0.24] });
m('tabla_planchar', 'Tabla de planchar', 70, 'Con la ropa blanca a medio planchar.', { col: con('marino', TE), tapa: [[0.858, 0.3, 0.3]], aq: 'dorm cocina' });
cat = 'guardar';
m('aparador', 'Aparador', 220, 'Tres puertas y tres cajones.', { col: con('castano', MA), tapa: [[0.886, 1.5, 0.42]], aq: 'comedor sala' });
m('ap_cast', 'Aparador castellano', 300, 'De puntas de diamante.', { col: con('oscura', MA), tapa: [[0, 1.7, 0.44]], aq: 'comedor sala' });
m('trinchero', 'Trinchero', 340, 'Con mármol, espejo y copete tallado.', { col: MA, tapa: [[0.911, 1.3, 0.26, 0.1]], aq: 'comedor sala' });
m('taquillon', 'Taquillón', 160, 'Estrecho, para la entrada.', { col: con('castano', MA), tapa: [[0, 1.1, 0.32]], aq: 'paso sala' });
m('chinero', 'Platero', 280, 'Con la loza a la vista.', { col: con('castano', MA), aq: 'cocina comedor sala' });
m('vitrina', 'Vitrina', 300, 'Copas, tazas y recuerdos tras el cristal.', { col: con('caoba', MA), aq: 'comedor sala' });
m('vit_red', 'Vitrina redonda', 260, 'De cristal curvo.', { col: con('caoba', MA), aq: 'comedor sala' });
m('estanteria', 'Estantería con libros', 200, 'Cinco baldas llenas.', { col: MA, aq: 'estudio sala' });
m('libreria', 'Librería grande', 420, 'De pared, con puertas abajo.', { col: MA, aq: 'estudio sala' });
m('bib_crist', 'Librería con cristales', 340, 'Para los libros buenos.', { col: con('caoba', MA), aq: 'estudio sala' });
m('bargueno', 'Bargueño', 400, 'Catorce cajoncitos dorados.', { col: con('oscura', MA), tapa: [[0, 0.94, 0.36]], aq: 'sala estudio paso' });
m('entrada', 'Perchero de entrada', 240, 'Con espejo, mármol y paragüero.', { col: MA, aq: 'paso sala' });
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
m('escoba', 'Escoba y recogedor', 25, 'De palma, apoyada en la pared. Para barrer.', { aq: 'cocina paso patio' });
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
cat = 'solera'; // lo más trabajado de la casa, y lo más caro. Salen en su apartado y también (tb) los últimos de la lista que les toca
m('cama_aros', 'Cama de aros', 1500, 'De nogal torneado, con siete aros en cada testero y el copete tallado. Trae la colcha y los almohadones.', { tb: 'camas', col: MA, l1: 'Madera', l2: 'Colcha', col2: ['granate', 'marino', 'oliva'], le: L2, aq: 'dorm' });
m('armario_lunas', 'Armario de dos lunas', 1300, 'De caoba, con espejos biselados y columnas torneadas.', { tb: 'armarios', col: con('caoba', MA), aq: 'dorm' });
m('mesilla_copete', 'Mesilla de copete', 450, 'Alta, de caoba, con mármol y respaldo de pináculos.', { tb: 'dormitorio', col: con('caoba', MA), tapa: [[0.833, 0.42, 0.25, 0.03]], aq: 'dorm', mes: 1 });
m('baul_viaje', 'Baúl mundo', 420, 'De chapa y listones, con cerradura y tachuelas.', { tb: 'dormitorio', col: con('cerezo', MA), tapa: [[0.504, 0.86, 0.44]], aq: 'dorm paso' });
m('mecedora_laca', 'Mecedora de laca', 800, 'Negra, con flores y medallón pintados a mano y cojín bordado. Tócala y se mece.', { tb: 'sillones', col: ['flamenca', 'torero'], l1: 'Medallón', as: [[0, 0.44, 0.02, 0]], aq: 'sala dorm paso' });
m('silla_laca', 'Silla de laca', 480, 'De enea y cuentas torneadas, pintada a mano.', { tb: 'sillas', col: ['torero', 'flamenca'], l1: 'Medallón', as: [[0, 0.47, 0, 0]], met: 1, aq: 'comedor sala paso' });
m('columna_pano', 'Columna con paño', 200, 'Para lucir un jarrón en un rincón. Con paño de red.', { tb: 'mesas', col: con('oscura', MA), tapa: [[0.934, 0.2, 0.2]], aq: 'sala paso comedor' });
m('jarron_paisaje', 'Jarrón de mimosas', 260, 'De porcelana, con un paisaje azul alrededor.', { tb: 'plantas', t: 'sobre' });
m('lampara_tulipa', 'Lámpara de tulipa', 180, 'De bronce, con la tulipa de cristal.', { tb: 'luz', t: 'sobre', luz: 1 });
m('cuadro_noche', 'Noche de luna', 500, 'Estampa ovalada, con marco de carey y calado de oro.', { tb: 'pared', t: 'pared', y: 1.75, aq: 'dorm sala' });
m('greca', 'Alfombra de grecas', 240, 'De lana, tejida a dos colores.', { tb: 'alfombras', t: 'alfombra', al: [1.9, 1.25], col: ['choco', 'granate', 'gris'] });
cat = 'recuerdos'; // los da el pueblo a su alcaldesa (js/encargos.js); no salen en el catálogo ni se pueden quitar, solo guardar
m('p_baston', 'Bastón de mando', 0, 'Recuerdo del pueblo a su alcaldesa.', { t: 'pared', y: 1.6, fiel: 1 });
m('p_llave', 'Llave del pueblo', 0, 'Recuerdo del pueblo a su alcaldesa.', { t: 'pared', y: 1.6, fiel: 1 });
m('p_medalla', 'Medalla del pueblo', 0, 'Recuerdo del pueblo a su alcaldesa.', { t: 'pared', y: 1.6, fiel: 1 });
for (const d of D) if (d.tapa && MEDIDAS[d.id]) for (const q of d.tapa) if (!q[0] && d.t === 'suelo') q[0] = Math.round((MEDIDAS[d.id][5] + 0.001) * 1000) / 1000; // alto 0: el del mueble
export const MUEBLE = D;
// Lo que sale en cada lista del catálogo: lo suyo y, al final, lo que está también en otra
export const enLista = (c) => [...MUEBLE.filter((d) => d.cat === c), ...MUEBLE.filter((d) => d.tb === c)];
export const mueble = Object.fromEntries(D.map((x) => [x.id, x]));
// Huella en el suelo sin girar [x0, x1, z0, z1] y alto
export function huella(d) { if (d.al) return [-d.al[0] / 2, d.al[0] / 2, -d.al[1] / 2, d.al[1] / 2]; return d.cj || MEDIDAS[d.id].slice(0, 4); }
export const altoDe = (d) => (d.al ? 0.01 : MEDIDAS[d.id][5]);

// ---------------- Reformas: suelos, paredes, techos, zócalos, cortinas y carpintería ----------------
// c: precio por metro cuadrado (por ventana en las cortinas y por hueco en la carpintería) · l: textura · k: tinte · g: grupo dentro de su pestaña
const liso = (g, l, c, L) => L.map(([id, n, k]) => ({ id, n, c, l, k, g }));
export const SUELOS = [
  { id: 'barro', n: 'Barro cocido', c: 2, l: 'barro' }, { id: 'ladrillo', n: 'Ladrillo de canto', c: 2, l: 'ladrillo' }, { id: 'empedrado', n: 'Empedrado de chinos', c: 3, l: 'empedrado' },
  { id: 'hidra', n: 'Hidráulico de estrellas', c: 4, l: 'hidra' }, { id: 'hidra2', n: 'Hidráulico de hojas', c: 4, l: 'hidra2' }, { id: 'hidra3', n: 'Hidráulico de cubos', c: 4, l: 'hidra3' },
  { id: 'tarima', n: 'Tarima de roble', c: 4, l: 'tarima', k: 0xC79A66 }, { id: 'tarimao', n: 'Tarima oscura', c: 4, l: 'tarima', k: 0x84553A }, { id: 'tarimar', n: 'Tarima rojiza', c: 4, l: 'tarima', k: 0xA9603E }, { id: 'tarimac', n: 'Tarima lavada', c: 4, l: 'tarima', k: 0xD8CDB8 }, { id: 'tarimag', n: 'Tarima gris', c: 4, l: 'tarima', k: 0xA39C90 },
  { id: 'espiga', n: 'Roble en espiga', c: 5, l: 'espiga', k: 0xCFA26C }, { id: 'espigao', n: 'Nogal en espiga', c: 5, l: 'espiga', k: 0x8F5F40 },
  { id: 'damero', n: 'Mármol a cuadros', c: 6, l: 'damero' }, { id: 'marmol', n: 'Mármol blanco', c: 6, l: 'marmol', k: 0xF4F0E8 }, { id: 'marmolc', n: 'Mármol crema', c: 6, l: 'marmol', k: 0xEAD6B4 }, { id: 'marmolr', n: 'Mármol rosa', c: 6, l: 'marmol', k: 0xDDB0A0 }, { id: 'marmolv', n: 'Mármol verde', c: 6, l: 'marmol', k: 0x7F9C88 }, { id: 'marmoln', n: 'Mármol negro', c: 6, l: 'marmol', k: 0x4A4848 },
  { id: 'losab', n: 'Baldosa blanca', c: 2, l: 'losa', k: 0xF1EDE2 }, { id: 'losag', n: 'Baldosa gris', c: 2, l: 'losa', k: 0xA8A69E }, { id: 'losaz', n: 'Pizarra', c: 3, l: 'losa', k: 0x59605F }, { id: 'losav', n: 'Baldosa verde', c: 2, l: 'losa', k: 0x86A08A },
  { id: 'cemento', n: 'Pintado de almagra', c: 1, l: 'cal', k: 0xAD604A }, { id: 'cementog', n: 'Cemento pulido', c: 1, l: 'estuco', k: 0xAFABA1 },
  { id: 'rosetas', n: 'Hidráulico de rosetas', c: 25, l: 'losa', k: 0xCDBD95, d: 'rosetas', fin: 1 }, { id: 'lazos', n: 'Hidráulico de lazos', c: 25, l: 'losa', k: 0xC9B78F, d: 'lazos', fin: 1 }, // d: dibujo propio (casa-solera.js) · fin: va al final de la lista, detrás incluso de «Otro color»
];
export const PAREDES = [
  ...liso('Colores', 'cal', 2, [['cal', 'Cal blanca', 0xFBF8F0], ['marfil', 'Marfil', 0xF4EAD2], ['vainilla', 'Vainilla', 0xF3DFA9], ['albero', 'Albero', 0xEBCB88], ['ocre', 'Ocre', 0xD9A652], ['melocoton', 'Melocotón', 0xF2C9A4], ['rosa', 'Rosa viejo', 0xEACBBF], ['rosap', 'Rosa palo', 0xF0D6D2], ['salmon', 'Salmón', 0xE3A48F], ['teja', 'Teja', 0xD9A07E], ['terracota', 'Terracota', 0xC27A5A], ['almagra', 'Almagra', 0xA85545], ['vino', 'Vino', 0x84414A], ['lila', 'Lila', 0xD3C6DC], ['malva', 'Malva', 0xA88DA6], ['cielo', 'Azul cielo', 0xD3E2EA], ['anil', 'Añil claro', 0xB5CBDA], ['anilf', 'Añil', 0x6E95B8], ['noche', 'Azul noche', 0x3F526B], ['agua', 'Verde agua', 0xC4DDD3], ['salvia', 'Verde salvia', 0xBECBB0], ['oliva', 'Verde oliva', 0x98A074], ['botella', 'Verde botella', 0x456B57], ['perla', 'Gris perla', 0xDDDAD2], ['topo', 'Topo', 0xBCAE9C], ['plomo', 'Gris plomo', 0x85878A]]),
  ...liso('Estucos', 'estuco', 3, [['estucoc', 'Estuco crema', 0xF3E6C9], ['estucoo', 'Estuco ocre', 0xE0B26A], ['estucor', 'Estuco rosado', 0xE6BBA8], ['estucot', 'Estuco rojo', 0xB5614A], ['estucov', 'Estuco verde', 0xAFC0A0], ['estucoa', 'Estuco azul', 0xA9C1D0], ['estucog', 'Estuco gris', 0xC6C2B8]]),
  ...liso('Papeles', 'papel', 4, [['papelc', 'Damasco crema', 0xF3E6C8], ['papelv', 'Damasco verde', 0xC2D1B4], ['papela', 'Damasco azul', 0xBFD0DC], ['papelr', 'Damasco granate', 0xC98A80], ['papelg', 'Damasco gris', 0xD6D2C8]]),
  ...liso('Papeles', 'papel2', 4, [['ramac', 'Ramas crema', 0xF7ECD2], ['ramav', 'Ramas verde', 0xC4D8BC], ['ramaa', 'Ramas azul', 0xBCD2E2], ['ramar', 'Ramas rosa', 0xF0CFC8], ['ramam', 'Ramas mostaza', 0xEBCB84]]),
  { id: 'florecillas', n: 'Florecillas', c: 4, l: 'flores', g: 'Papeles' }, ...[['rayasg', 'Rayas crema', 0xF6ECD6], ['rayasv', 'Rayas verdes', 0xC6D6B6], ['rayasz', 'Rayas azules', 0xBCD0E2], ['rayasr', 'Rayas rosas', 0xF0CDC2]].map(([id, n, k]) => ({ id, n, c: 4, l: 'rayas', k, e: 2.4, g: 'Papeles' })),
  { id: 'piedra', n: 'Piedra vista', c: 4, l: 'piedra', g: 'De obra' }, { id: 'ladrillo', n: 'Ladrillo visto', c: 4, l: 'ladrillo', g: 'De obra' },
  { id: 'azul_alto', n: 'Azulejo sevillano', c: 6, l: 'azulejo', g: 'De obra' }, { id: 'azul2_alto', n: 'Azulejo azul', c: 6, l: 'azulejo2', g: 'De obra' }, ...liso('De obra', 'losa', 4, [['losab', 'Azulejo blanco', 0xF7F5EE], ['losav', 'Azulejo verde', 0x9DB8A4], ['losaa', 'Azulejo celeste', 0xAFCBD8]]),
  { id: 'tabla', n: 'Tablas de madera', c: 5, l: 'tarima', k: 0xB07E50, g: 'De obra' }, { id: 'tablab', n: 'Tablas lavadas', c: 5, l: 'tarima', k: 0xF3EEE2, g: 'De obra' },
];
PAREDES[0].c = 1;
// f: cómo se construye (casa-reformas.js)
export const TECHOS = [
  { id: 'vigas', n: 'Vigas oscuras', c: 3, f: 'vigas', k: 0x5C3C28 }, { id: 'vigasc', n: 'Vigas de castaño', c: 3, f: 'vigas', k: 0xA8744A }, { id: 'vigasb', n: 'Vigas blancas', c: 3, f: 'vigas', k: 0xF3EEE2 },
  { id: 'bovedilla', n: 'Bovedillas', c: 4, f: 'bovedilla', k: 0x5C3C28 }, { id: 'bovedillal', n: 'Bovedillas de ladrillo', c: 5, f: 'bovedilla', k: 0x5C3C28, l: 'ladrillo' },
  { id: 'tablas', n: 'Tablas de madera', c: 4, f: 'tablas', k: 0xB9845A, v: 0x7E5233 }, { id: 'tablasb', n: 'Tablas blancas', c: 4, f: 'tablas', k: 0xF3EEE2, v: 0xF3EEE2 }, { id: 'canizo', n: 'Cañizo y palos', c: 2, f: 'canizo' },
  { id: 'artesonado', n: 'Artesonado', c: 8, f: 'artesonado', k: 0x7A4C2E }, { id: 'alfarje', n: 'Alfarje pintado', c: 8, f: 'alfarje' }, { id: 'boveda', n: 'Bóveda', c: 7, f: 'boveda' },
  { id: 'moldura', n: 'Moldura de escayola', c: 3, f: 'moldura' }, { id: 'floron', n: 'Escayola con florón', c: 5, f: 'floron' }, { id: 'casetones', n: 'Casetones blancos', c: 6, f: 'artesonado', k: 0xFBF8F0, l: 'cal' },
  { id: 'liso', n: 'Liso, encalado', c: 1, f: 'liso' }, ...[['lisoc', 'Liso, crema', 0xF3E3BC], ['lisoa', 'Liso, celeste', 0xC9DDE8], ['lisov', 'Liso, verde agua', 0xC8DDD0], ['lisor', 'Liso, rosado', 0xF0D3CA], ['lisot', 'Liso, teja', 0xD9A07E]].map(([id, n, k]) => ({ id, n, c: 2, f: 'liso', k })),
];
export const ZOCALOS = [
  { id: '', n: 'Sin zócalo', c: 0 }, { id: 'azulejo', n: 'Azulejo sevillano', c: 5, l: 'azulejo', h: 1.05 }, { id: 'azulejo2', n: 'Azulejo azul', c: 5, l: 'azulejo2', h: 1.05 }, { id: 'losab', n: 'Azulejo blanco', c: 3, l: 'losa', k: 0xF7F5EE, h: 1.2 }, { id: 'losav', n: 'Azulejo verde', c: 3, l: 'losa', k: 0x86A890, h: 1.2 },
  ...[['madera', 'Friso de madera', 0x9A683F, 1], ['maderao', 'Friso oscuro', 0x5E3B26, 1], ['maderab', 'Friso blanco', 0xF3EEE2], ['maderav', 'Friso verde', 0x7E9C86], ['maderaa', 'Friso azul', 0x8AA6BA]].map(([id, n, k, v]) => ({ id, n, c: 4, l: v ? 'veta' : 'liso', k, h: 0.95, fr: 1 })), // fr: friso de tablero, con junquillos
  ...[['almagra', 'Almagra', 0xB3674F], ['anil', 'Añil', 0x6F96B5], ['albero', 'Albero', 0xDDA94A], ['gris', 'Gris', 0x9A9890], ['verde', 'Verde', 0x5D8068], ['vino', 'Vino', 0x84414A], ['negro', 'Negro', 0x4B4A4C]].map(([id, n, k]) => ({ id, n, c: 1, l: 'cal', k, h: 0.85 })), { id: 'piedra', n: 'Piedra', c: 3, l: 'piedra', h: 0.9 },
  { id: 'rodapie', n: 'Rodapié de mármol granate', c: 6, l: 'marmol', k: 0x5C2A2C, h: 0.15, ro: 1, fin: 1 }, { id: 'arista', n: 'Azulejo de lacería', c: 45, l: 'azulejo', h: 1.4, d: 'arista', fin: 1 }, // ro: rodapié, solo una tira baja
];
export const CORTINAS = [{ id: '', n: 'Sin cortinas', c: 0 }, ...['crudo', 'blanco', 'rosa', 'oliva', 'celeste', 'marino', 'teja', 'granate', 'mostaza', 'lila', 'choco', 'gris'].map((k) => ({ id: k, n: COLORES[k][0], c: 30, css: COLORES[k][1] }))];
// Puertas y ventanas van a juego en toda la casa. p: puertas, v: ventanas, r: puerta de la calle; b: pintadas
export const CARPINTERIA = [
  { id: '', n: 'Nogal y verde', c: 12, p: 0x7E5233, v: 0x3F6A55, r: 0x5E3B26, css: 'linear-gradient(90deg,#7E5233 60%,#3F6A55 60%)' }, ...[['castano', 'Castaño', 0xA0703F], ['oscura', 'Madera oscura', 0x4E3222], ['pino', 'Pino', 0xD2A56C]].map(([id, n, k]) => ({ id, n, c: 12, p: k, v: k, r: k })),
  ...[['blanca', 'Blanco', 0xF3EEE2], ['crema', 'Crema', 0xEADBB8], ['verde', 'Verde carruaje', 0x3F6A55], ['salvia', 'Verde salvia', 0x9DB196], ['azul', 'Azul', 0x4F7898], ['almagra', 'Almagra', 0x9C4B3A], ['gris', 'Gris', 0x8B8D8A]].map(([id, n, k]) => ({ id, n, c: 12, p: k, v: k, r: k, b: 1 })),
];
for (const d of CARPINTERIA) if (!d.css) d.css = '#' + d.p.toString(16).padStart(6, '0');
const porId = (l) => Object.fromEntries(l.map((x) => [x.id, x]));
export const OBRAS = [{ id: 's', n: 'Suelo', L: SUELOS }, { id: 'p', n: 'Paredes', L: PAREDES, libre: 1 }, { id: 't', n: 'Techo', L: TECHOS, libre: 1 }, { id: 'z', n: 'Zócalo', L: ZOCALOS, libre: 1 }, { id: 'c', n: 'Cortinas', L: CORTINAS }, { id: 'm', n: 'Puertas y ventanas', L: CARPINTERIA }];
const DE = Object.fromEntries(OBRAS.map((o) => [o.id, porId(o.L)])), PROPIO = { p: { c: 2, l: 'cal' }, t: { c: 2, f: 'liso' }, z: { c: 1, l: 'cal', h: 0.85 } }, BASE = { s: 'barro', p: 'cal', t: 'vigas', z: '', c: '', m: '' };
// Lo que hay detrás de un nombre guardado. Los colores a su gusto se guardan como «#rrggbb»
export const deObra = (que, id) => DE[que][id || ''] || (PROPIO[que] && /^#[0-9a-f]{6}$/i.test(id || '') ? { id, n: 'A tu gusto', ...PROPIO[que], k: parseInt(id.slice(1), 16) } : DE[que][BASE[que]]);

// ---------------- Precios ----------------
export const precio = (d, t = town()) => Math.max(1, Math.round((d.c * level(t).price) / 5) * 5);
export const precioCasa = (p, t = town()) => Math.round((p.cost * level(t).price) / 10) * 10;
export function precioObra(sala, que, id, t = town(), p = null) {
  const d = deObra(que, id), q = sala.q, n = que === 'c' ? (p ? p.fuera.filter((f) => f[0] === sala.id && conCortina(f[6])).length + p.puertas.filter((f) => f[0] === sala.id && f[5] === 'ventana').length : 1) : que === 'm' ? (p ? p.fuera.length + p.puertas.filter((f) => f[5] === 'puerta').length : 1) : (q[2] - q[0]) * (q[3] - q[1]);
  return Math.round((d.c * n * level(t).price) / 5) * 5;
}
// Qué se puede reformar en una estancia: los patios no tienen techo, y sin ventanas no hay cortinas
export const reformable = (p, sala, que) => (que === 't' ? !sala.cielo : que === 'c' ? !sala.cielo && (p.fuera.some((f) => f[0] === sala.id && conCortina(f[6])) || p.puertas.some((f) => f[0] === sala.id && f[5] === 'ventana')) : true);

// ---------------- Guardado ----------------
// t.hogar = { v:1, c: plano, ed: [x, y] edificio del pueblo donde se vive, pag: lo pagado por la casa,
//   m: [muebles colocados], g: [guardados en el trastero], e: { plano: { sala: { s, p, t, z, c }, '*': { m } } } (reformas), u: último número usado }
// mueble: { u, i: id, k: color, q: segundo color, x, z, y (pared y sobre), a: giro en grados, c: lo que costó, f: fotos o pinturas, n: 1 si está encendido, en: número del mueble que tiene debajo }
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const r2 = (x) => Math.round(x * 100) / 100;
export function hogar(t = town()) {
  let h = t.hogar;
  if (!h || typeof h !== 'object' || !planoDe[h.c]) { h = t.hogar = nueva(); return h; }
  h.pag = num(h.pag); h.u = num(h.u); if (!h.e || typeof h.e !== 'object') h.e = {};
  const ok = (o) => o && mueble[o.i]; h.m = (Array.isArray(h.m) ? h.m : []).filter((o) => ok(o) && [o.x, o.z].every((v) => typeof v === 'number' && isFinite(v))); h.g = (Array.isArray(h.g) ? h.g : []).filter(ok);
  for (const o of [...h.m, ...h.g]) { o.u = num(o.u) || ++h.u; h.u = Math.max(h.u, o.u); }
  const mia = t.objs && t.objs[miCasa(t)]; if (mia && mia.L.bal) h.bal = mia.L.bal; else delete h.bal; // los balcones, como en la fachada del pueblo
  return h;
}
export const plano = (h) => conBalcones(planoDe[h.c], h.bal);
const techoDe = (p, sala) => (sala.tipo === 'bano' || (p.alto || ALTO) > 3.25 ? 'moldura' : 'vigas'); // el que trae la casa
export const estilo = (h, sala) => { const e = h.e[h.c] || {}; return { t: techoDe(plano(h), sala), ...sala.e, ...(e[sala.id] || {}), m: (e['*'] || {}).m || '' }; };
export function ponEstilo(h, sala, que, id) { const e = h.e[h.c] || (h.e[h.c] = {}), k = que === 'm' ? '*' : sala.id; e[k] = { ...(e[k] || {}), [que]: id }; }

// ---------------- Colocación ----------------
const RAD = Math.PI / 180;
// Esquinas de la huella de un mueble en el plano
export function esquinas(o, d = mueble[o.i], m2 = 0) { const [a, b, c, e] = huella(d), s1 = Math.sin((o.a || 0) * RAD), c1 = Math.cos((o.a || 0) * RAD); return [[a - m2, c - m2], [b + m2, c - m2], [b + m2, e + m2], [a - m2, e + m2]].map(([x, z]) => [o.x + x * c1 + z * s1, o.z - x * s1 + z * c1]); }
function separados(A, B) { // ejes separadores entre dos rectángulos girados
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * nx + p[1] * nz; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of B) { const v = p[0] * nx + p[1] * nz; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } const l = Math.hypot(nx, nz) || 1; if ((Math.min(a1, b1) - Math.max(a0, b0)) / l < 0.02) return true; }
  return false;
}
const dentro = (q, P, m2 = 0) => P.every(([x, z]) => x >= q[0] - m2 && x <= q[2] + m2 && z >= q[1] - m2 && z <= q[3] + m2);
const conCortina = (tipo) => tipo === 'ventana' || tipo === 'balcon' || tipo === 'cierro';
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
    for (const q of huecos(p)) { if (q.eje !== w.eje || (q.a !== w.sala.id && q.b !== w.sala.id)) continue; const pos = q.eje === 'x' ? [q.x0, q.x1] : [q.z0, q.z1]; if (Math.min(...pos.map((v) => Math.abs(v - w.en))) > 0.05) continue; const [q0, q1] = q.eje === 'x' ? [q.z0, q.z1] : [q.x0, q.x1]; const vt = conCortina(q.tipo), mg = vt && !w.sala.cielo && estilo(h, w.sala).c ? 0.3 : vt ? 0.05 : 0.09; if (a < q1 + mg && b > q0 - mg && y0 < q.y1 + 0.06 && y1 > q.y0 - 0.06) return no(q.tipo === 'ventana' ? 'Ahí está la ventana.' : q.tipo === 'balcon' || q.tipo === 'cierro' ? 'Ahí está el balcón.' : 'Ahí está la puerta.'); }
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
export function busca(h, o, salaId = null, cerca = null, ven = null) { // ven: ángulos de las paredes que se están viendo, que van antes
  const p = plano(h), d = mueble[o.i], aq = d.aq ? d.aq.split(' ') : null, lleno = (s1) => h.m.reduce((n, v) => { const e = mueble[v.i]; if (e.t !== d.t || salaEn(p, v.x, v.z) !== s1) return n; const b = d.t === 'suelo' ? huella(e) : 0; return n + (b ? ((b[1] - b[0]) * (b[3] - b[2])) / ((s1.q[2] - s1.q[0]) * (s1.q[3] - s1.q[1])) : 0.12); }, 0), pega = (s1) => { const k = aq ? aq.indexOf(s1.tipo) : 0, l = lleno(s1); return (k < 0 ? 5 : k * 0.25) + l * 2 + (l > 0.42 ? 6 : 0); }, nota = new Map(p.salas.map((s1) => [s1, pega(s1)])), L = p.salas.filter((s1) => !salaId || s1.id === salaId).sort((a, b) => nota.get(a) - nota.get(b)), hit = (q) => { const t1 = { ...o, ...q }; return cabe(h, t1).ok ? t1 : null; };
  for (const encima of d.t === 'sobre' ? [1, 0] : [0]) for (const s1 of L) { // lo pequeño, antes encima de un mueble que en el suelo
    const q = s1.q, cx = cerca ? cerca[0] : (q[0] + q[2]) / 2, cz = cerca ? cerca[1] : (q[1] + q[3]) / 2, C = [];
    if (d.t === 'techo') { const X = (q[0] + q[2]) / 2, Z = (q[1] + q[3]) / 2; for (const [x, z] of [[cx, cz], [X, Z], [X - 0.9, Z], [X + 0.9, Z], [X, Z - 0.9], [X, Z + 0.9]]) { const r = hit({ x: r2(x), z: r2(z), a: 0 }); if (r) return r; } continue; }
    if (encima) { for (const v of h.m) if (salaEn(p, v.x, v.z) === s1) for (const tp of tapas(v)) for (const [fu, fv] of [[0, 0], [-0.3, 0], [0.3, 0], [-0.42, 0], [0.42, 0], [0, 0.25], [0, -0.25]]) { const s2 = Math.sin(tp.a * RAD), c2 = Math.cos(tp.a * RAD), u = fu * tp.w, w = fv * tp.f; C.push({ x: r2(tp.x + u * c2 + w * s2), z: r2(tp.z - u * s2 + w * c2), y: tp.y, a: tp.a, en: v.u }); } }
    if (d.t === 'pared') for (const [l] of LADOS) { const w = muro(s1, l); for (let u = w.d0 + 0.2; u < w.d1; u += 0.15) C.push(w.eje === 'x' ? { x: w.en, z: r2(u), a: w.a, y: d.y } : { x: r2(u), z: w.en, a: w.a, y: d.y }); const le = (c) => Math.hypot(c.x - cx, c.z - cz) + (ven && !ven.includes(c.a) ? 99 : 0); C.sort((a, b) => le(a) - le(b)); }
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
export const miCasa = (t) => t.objs.findIndex((o) => o.L && o.L.hog); // la casa propia, si está en el pueblo tal como es por dentro
export function edificio(t, h = hogar(t)) { const mia = miCasa(t); if (mia >= 0) return mia; const p = plano(h), en = h.ed && t.objs.findIndex((o) => o.x === h.ed[0] && o.y === h.ed[1] && p.ed.includes(o.b)); if (en != null && en >= 0) return en; for (const b of p.ed) { const k = t.objs.findIndex((o) => o.b === b); if (k >= 0) return k; } return t.objs.findIndex((o) => EDIF[o.b] && EDIF[o.b].cat === 'casas'); }
// Si se mueve en el pueblo el edificio donde se vive, la casa va con él. Hay que llamarla antes de cambiarlo de sitio
export function siSeMueve(t, o, x, y) { const h = t.hogar; if (h && !o.L && t.objs[edificio(t, h)] === o) h.ed = [x, y]; }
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
  for (const o of L) { let r = null; const d = mueble[o.i]; if (d.met) r = juntoAMesa(h, o); else if (d.mes) r = juntoACama(h, o); r = r || busca(h, { ...o }); if (!r) continue; h.g.splice(h.g.indexOf(o), 1); h.m.push(limpia(r)); n++; }
  return n;
}
// La mesilla, al lado de la cabecera
function juntoACama(h, o) { const M2 = huella(mueble[o.i]); for (const v of h.m) { const d = mueble[v.i]; if (!d.le) continue; const B = huella(d), s1 = Math.sin(v.a * RAD), c1 = Math.cos(v.a * RAD), z = B[2] - M2[2]; for (const x of [B[1] - M2[0] + 0.04, B[0] - M2[1] - 0.04]) { const r = { ...o, x: r2(v.x + x * c1 + z * s1), z: r2(v.z - x * s1 + z * c1), a: v.a }; if (cabe(h, r).ok) return r; } } return null; }
const enMedio = (d) => d.cen || (d.hue && !d.mur); // mesas que van en medio, con sillas alrededor
function juntoAMesa(h, o) { for (const v of h.m) { const d = mueble[v.i]; if ((!d.hue && !d.cen) || d.mur && h.m.some((q) => q.mesa === v.u)) continue; const B = huella(d), L = [[0, B[3], 180], [0, B[2], 0], [B[1], 0, 270], [B[0], 0, 90]]; if (B[1] > 0.8) L.unshift([-0.45, B[3], 180], [0.45, B[3], 180], [-0.45, B[2], 0], [0.45, B[2], 0]); for (const k of d.cen ? [0.26, 0.34, 0.44] : [0.12, 0.24]) for (const [x, z, a] of L) { const s1 = Math.sin(v.a * RAD), c1 = Math.cos(v.a * RAD), X = x + Math.sign(x && !z ? x : 0) * k, Z = z + Math.sign(z) * k, r = { ...o, x: r2(v.x + X * c1 + Z * s1), z: r2(v.z - X * s1 + Z * c1), a: (a + v.a) % 360 }; if (cabe(h, r).ok) return r; } } return null; }

// La primera casa viene con lo justo, ya colocado
const DE_SERIE = [['cama_forja', 'flores', 7.55, 3.95, 270], ['mesilla', 'nogal', 8.38, 2.9, 270], ['quinque', null, 8.4, 2.9, 270, 0.583, 1], ['camilla', 'flores', 2.6, 2.75, 0], ['silla_enea', 'verde', 2.6, 3.6, 180], ['silla_enea', 'verde', 1.72, 2.75, 90], ['silla_enea', 'verde', 3.5, 2.75, 270], ['cocina_lena', null, 1.3, 0.35, 0], ['fregadero', 'vichy', 2.4, 0.305, 0], ['cantarera', 'castano', 0.18, 1.6, 90], ['techo', 'crudo', 2.6, 2.75, 0], ['techo', 'crudo', 6.9, 3.4, 0], ['lavabo', null, 6.7, 0.25, 0], ['inodoro', null, 7.8, 0.29, 0], ['jarron', 'rojo', 2.6, 2.75, 0, 0.755, 3], ['calendario', null, 0, 3.0, 90, 1.55]];
export function nueva() {
  const h = { v: 1, c: 'casita', pag: 0, m: [], g: [], e: {}, u: 0 };
  for (const [i, k, x, z, a, y, en] of DE_SERIE) h.m.push(limpia({ u: ++h.u, i, k: k || undefined, x, z, a, y, en: en == null ? undefined : en + 1, c: 0 }));
  return h;
}
