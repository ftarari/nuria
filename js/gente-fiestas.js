// Los vecinos en las fiestas: quién hace de qué en el belén y cómo se abriga la gente que pasea. Los del coro están en js/coro/elenco.js.
// Las medidas van en unidades del pueblo (0,1 = 1 m) desde el centro de cada grupo, con el frente hacia +Z; a: hacia dónde miran.
import { FIJOS, vecino, ELENA } from './gente-vecinos.js';

const PI = Math.PI, F = 0, H = 1, quien = (nombre) => FIJOS.findIndex((v) => v.nombre === nombre);
// Un vecino de siempre con otra ropa (y lo que haga falta cambiarle)
const de = (nombre, ropa, mas = {}, quieta = 'neutra') => { const n = quien(nombre), v = FIJOS[n]; return { n, v: { ...v, quieta, f: { ...v.f, ...mas, ropa } } }; };
const otro = (n, ropa, mas = {}, quieta = 'neutra') => { const v = vecino(n); return { n, v: { ...v, quieta, f: { ...v.f, ...mas, ropa } } }; };

const SAYAL = 0x8A7350, LINO = 0xE4D8C0, PARDO = 0x5C4632;

export const ELENCO = {
  belen: [
    { k: 'maria', x: -0.078, z: 0.03, a: 0.95, sienta: 1, postura: 'sentada_a', mira: [0, 0.06, 0.035], n: 210, v: { nombre: 'Rosario', anda: 'normal', quieta: 'neutra', f: { hombre: F, edad: 1, peso: -0.2, tono: 'trigo', ojos: 0, pelo: ['larga', 'castano'], labios: 0.2, cara: { sonrisa: 0.4 }, ropa: [['tunica', 0xE8D9D2], ['capa', 0x2F5F9E], ['panuelo', 0xF1ECE2], ['mocasin', 0x6B4326]] } } },
    { k: 'jose', x: 0.072, z: 0.0, a: -0.75, mira: [0, 0.06, 0.035], ...de('Rafa', [['tunica', 0x7A5230], ['capa', 0x9C7A3E], ['zapato', 0x4A3022]], { barba: 1, pelo: ['larga', 'castano'] }, 'atras') },
    { k: 'pastor', x: 0.215, z: 0.2, a: -2.05, mira: [0, 0.08, 0.035], ...de('Paco', [['camisa_m', LINO], ['chaleco', 0xD9CBAE, 0xB8A680, 'lana'], ['traje_pant', PARDO], ['zapato', 0x3A2A1E], ['boina', 0x3A322A]], { barba: 0.6 }, 'atras') },
    { k: 'zagal', x: -0.165, z: 0.225, a: 2.45, mira: [0, 0.06, 0.035], ...de('Martín', [['camisa_m', LINO], ['chaleco', SAYAL, PARDO, 'lana'], ['traje_pant', PARDO], ['zapato', 0x3A2A1E]]) },
    { k: 'pastora', x: 0.29, z: 0.12, a: -1.75, mira: [0, 0.08, 0.035], n: 233, v: { nombre: 'Concha', anda: 'normal', quieta: 'cruzados', f: { hombre: F, edad: 1.3, peso: 0.1, tono: 'morena', ojos: 0, pelo: ['trenza', 'negro'], cara: { sonrisa: 0.5 }, ropa: [['blusa_f', LINO], ['falda_larga', 0x7A3B2A], ['delantal', 0xD8C9A8], ['manton', 0x6E5B3C, 0x4A3B26, 'lana'], ['panuelo', 0xB98F47], ['zapato', 0x3A2A1E]] } } },
  ],
  castanera: [{ k: 'castanera', x: 0.05, z: -0.055, a: 0, ...de('Pepa', [['jersey_f', 0x5A2F3A], ['falda_midi', 0x33302E], ['delantal', 0xEFE9DB], ['manton', 0x3A3A44, 0x7A7A84, 'lana'], ['panuelo', 0x6B3A2C, 0xF1EEE6, 'lunares'], ['mocasin', 0x2A2220]]) }],
};

// ---------------- La cabalgata ----------------
// c: en qué carroza va, de la primera (la Estrella) a la última · x, y, z: dónde, en ella · pie: va andando, a z de su centro · d: va andando delante o
// detrás de todas, a esa distancia de quien abre · rey: cuál de los tres · tocado, armino, lleva: de js/pueblo-galas.js, con sus colores · min: desde qué calidad sale
const HILO = 0xD9B45A, BOTA = 0x3A2418, MARFIL = 0xF4F1E8, BRAZOS = (a, b, c) => [-1, 1].flatMap((s) => { const l = s > 0 ? '_l' : '_r', k = (v) => [v[0] * s, v[1], v[2]]; return [['upperarm' + l, ...k(a)], ['lowerarm' + l, ...k(b), s * 0.6], ['hand' + l, ...k(c), s]]; });
const OFRECE = [['upperarm_l', 0.3, -0.86, 0.36], ['lowerarm_l', -0.42, 0.14, 0.9, 0.5], ['hand_l', -0.2, 0.05, 1, 1.5]], EMPUJA = BRAZOS([0.1, -0.72, 0.62], [0.02, -0.12, 1], [0, 0.1, 1]), RONZAL = [['upperarm_r', -0.4, -0.8, -0.3], ['lowerarm_r', -0.25, 0.35, 0.2, -0.6], ['hand_r', -0.1, 0.6, -0.3, -0.6]];
const rey = (k, c, nombre, lleva, regalo, f) => ({ k, c, rey: c, x: 0, y: 0.1738, z: -0.1575, a: 0, prima: 1, sienta: 1, postura: c === 2 ? 'sentada_b' : 'sentada_a', n: 700 + c, tocado: [k], armino: 1, lleva, fuerza: OFRECE, callado: regalo, v: { nombre, anda: 'normal', quieta: 'neutra', f: { hombre: H, ojos: 0, cejas: 1, cara: { sonrisa: 0.6 }, ...f } } });
// Los pajes van de brocado, con los colores de su rey: [la tela, el dibujo y el gorro, el adorno, qué gorro]
const PAJES = [[0xE6ECF6, 0x4F78BC, 0xE3C15A, 'gorra'], [0xEFE6D0, 0x2B4C9B, 0xE3C15A, 'gorra'], [0xEFE6D0, 0x1E6B47, 0xE3C15A, 'gorra'], [0xF0D9A8, 0x7E1F45, 0xE08A3A, 'turbante']];
const vestido = (n, c, ropa, nombre = 'Paje') => { const v = vecino(n), [a, b, o] = PAJES[c]; return { ...v, nombre, quieta: 'neutra', f: { ...v.f, pelo: PAJES[c][3] === 'turbante' || v.f.pelo[0] === 'mono' ? ['corto', v.f.pelo[1]] : v.f.pelo, barba: v.f.edad < 0.5 ? 0 : v.f.barba, ropa: ropa(a, b, o) } }; }, tocadoDe = (c) => [PAJES[c][3], PAJES[c][1], PAJES[c][2]];
const paje = (k, c, n, x, z, mas = {}) => ({ k, c, x, z, n, tocado: tocadoDe(c), min: 1, callado: mas.pie ? 'acompaña a los Reyes.' : 'tira caramelos desde la carroza.', v: vestido(n, c, (a, b, o) => (mas.pie ? [['regia', b, o, 'orla'], ['zapato', BOTA]] : [['regia', a, b, 'brocado'], ['zapato', BOTA]])), ...mas });
// Los primeros números de vecino, desde uno dado, que son niños (o que no lo son)
const busca = (de, cuantos, nino) => { const L = []; for (let n = de; L.length < cuantos; n++) if (vecino(n).f.edad < 0.5 === nino) L.push(n); return L; };
const NENES = busca(800, 16, true), GRANDES = busca(900, 26, false), LIBREA = (c) => (a, b, o) => [['jersey_m', c ? b : 0x9A1C28, o, 'brocado'], ['traje_pant', c ? MARFIL : 0x2B2A35], ['botas', BOTA]];
export const SEQUITO = [
  rey('melchor', 1, 'Melchor', 'oro', 'lleva el oro para el Niño.', { edad: 1.9, peso: 0.2, tono: 'clara', ojos: 4, pelo: ['larga', 'blanco'], barba: 1, ropa: [['regia', 0xEADFC4, HILO, 'brocado'], ['capa', 0x2B4C9B, HILO, 'orla'], ['zapato', BOTA]] }),
  rey('gaspar', 2, 'Gaspar', 'incienso', 'lleva el incienso para el Niño.', { edad: 1.35, tono: 'trigo', ojos: 2, pelo: ['larga', 'castano'], barba: 1, ropa: [['regia', 0xE7C56A, 0x8E1F28, 'brocado'], ['capa', 0x1E6B47, HILO, 'orla'], ['zapato', BOTA]] }),
  rey('baltasar', 3, 'Baltasar', 'mirra', 'lleva la mirra para el Niño.', { edad: 1.3, tono: 'oscura', pelo: ['rapado', 'negro'], barba: 0.5, ropa: [['regia', 0xE39A44, 0x7E1F45, 'brocado'], ['capa', 0x7E1F45, HILO, 'orla'], ['zapato', BOTA]] }),
  ...NENES.map((n, i) => { const lado = i % 2 ? 1 : -1, c = (i >> 1) % 4, f = i > 7; return paje(`n${i}`, c, n, lado * (f ? 0.082 : 0.087), f ? 0.152 : 0.06, { y: 0.1055, a: lado * (f ? 1.05 : 1.4), desde: f ? 3 : 0 }); }),
  ...GRANDES.slice(0, 8).map((n, i) => { const lado = i % 2 ? 1 : -1, c = Math.max(0, (i >> 1) - 1); return paje(`a${i}`, c, n, lado * 0.075, i < 2 ? 0.43 : -0.49, { pie: 1 }); }),
];
// Los que van delante de las carrozas y los que las cierran, con lo que ocupa cada tramo. largo: false, cuando la vuelta es corta y no caben los camellos
export const CAMELLOS = [[0xC79A62, 0x2B4C9B], [0xB98550, 0x1E6B47], [0xD9B27C, 0x7E1F45]];
export function cortejo(nivel, largo) {
  const L = [], g = (i) => GRANDES[8 + i], va = (k, d, x, n, c, ropa, mas) => L.push({ k, d, x, n, pie: 1, v: vestido(n, c, ropa, mas.nombre), ...mas }); let d = 0;
  for (let f = 0; f < (nivel > 2 && largo ? 2 : 1); f++) { for (const s of [-1, 1]) va(`h${f}${s}`, d, s * 0.072, g(f * 2 + (s > 0 ? 1 : 0)), 1, LIBREA(f), { nombre: 'Heraldo', tocado: ['gorra', f ? 0x2B4C9B : 0x9A1C28, 0xE3C15A], pies: ['trompeta', f ? 0x9A1C28 : 0x2B4C9B], fuerza: LLEVA.corneta, brazo: 1.5, callado: 'anuncia que llegan los Reyes Magos.' }); d += 0.17; }
  d += 0.17; const cartero = d; L.push({ k: 'cartero', d, x: 0, pie: 1, n: 704, prima: 1, saluda: 1, tocado: ['chambergo', 0x9A1C28, HILO], lleva: 'carta', fuerza: [['upperarm_l', 0.4, -0.7, 0.5], ['lowerarm_l', -0.1, 0.75, 0.6, 0.6], ['hand_l', -0.1, 0.9, 0.3, 1]], callado: 'va recogiendo las últimas cartas.', v: { nombre: 'Cartero Real', anda: 'normal', quieta: 'neutra', f: { hombre: H, edad: 1.6, peso: 0.3, tono: 'clara', ojos: 0, pelo: ['corto', 'blanco'], barba: 0.7, cejas: 1, cara: { sonrisa: 0.7 }, ropa: [['camisa_m', MARFIL], ['traje_pant', 0x2B2A35], ['abrigo_largo', 0x9A1C28, HILO], ['bufanda', MARFIL, 0x17161A, 'topos'], ['botas', 0x2A1C14], ['bandolera', 0x6B4326]] } } });
  d += 0.24; const buzon = d; va('buzon', d, 0, g(4), 1, (a, b, o) => [['regia', b, o, 'orla'], ['zapato', BOTA]], { nombre: 'Paje', tocado: tocadoDe(1), pies: ['buzon'], ruedas: 1, fuerza: EMPUJA, brazo: 0.7, callado: 'lleva el buzón de los Reyes, lleno de cartas.' }); d += 0.3;
  const camellos = []; if (largo) for (let i = 0; i < 3; i++) { va(`g${i}`, d, 0.088, g(5 + i), i + 1, (a, b, o) => [['regia', a, b, 'brocado'], ['zapato', BOTA]], { nombre: 'Camellero', tocado: tocadoDe(i + 1), fuerza: RONZAL, callado: `lleva el camello de ${['Melchor', 'Gaspar', 'Baltasar'][i]}, cargado de regalos.` }); camellos.push(d + 0.21); d += 0.46; }
  return { gente: L, cartero, buzon, camellos, carrozas: d + 0.42 + (largo ? 0 : 0.06) };
}
// La banda que la cierra, a partir de d: los tambores y, detrás, las trompetas
export const cierre = (nivel, d) => { const L = [], f = nivel > 2 ? 4 : 3; for (let j = 0; j < (nivel > 1 ? 2 : 1); j++) for (let k = 0; k < f; k++) { const n = GRANDES[16 + j * 4 + k]; L.push({ k: `t${j}${k}`, d: d + j * 0.125, x: (k - (f - 1) / 2) * 0.066, n, pie: 1, tocado: ['gorra', j ? 0x1E6B47 : 0x7E1F45, 0xE3C15A], pies: [j ? 'corneta' : 'tambor'], fuerza: j ? LLEVA.corneta : LLEVA.tambor, brazo: j ? 1.5 : 0.75, callado: 'toca en la banda de la cabalgata.', v: vestido(n, 1, () => [['jersey_m', j ? 0x1E6B47 : 0x7E1F45, 0xE3C15A, 'brocado'], ['traje_pant', MARFIL], ['botas', BOTA]], 'Músico') }); } return L; };
// Los que salen a la calle a verla: niños y mayores, abrigados
const MIRONES = []; export const publico = (i) => { if (!MIRONES.length) { const a = busca(1000, 11, true), b = busca(1100, 11, false); for (let k = 0; k < 22; k++) MIRONES.push(k % 2 ? a.shift() : b.shift()); } const n = MIRONES[i % 22]; return { n, v: { ...abriga(vecino(n), n), quieta: i % 2 ? 'neutra' : vecino(n).quieta } }; };

// ---------------- La Semana Santa ----------------
// Hacia dónde llevan los brazos (js/gente-andares.js): el cirio, al cuadril; las varas largas, con las dos manos; el tambor y la corneta
const brazos = (a, b, c = [0.1, 0.25, 1]) => [-1, 1].flatMap((s) => { const l = s > 0 ? '_l' : '_r', k = (v) => [v[0] * s, v[1], v[2]]; return [['upperarm' + l, ...k(a)], ['lowerarm' + l, ...k(b), s * 0.6], ['hand' + l, ...k(c), s]]; });
export const LLEVA = { cirio: [['upperarm_r', -0.3, -0.9, -0.1], ['lowerarm_r', 0, 0.08, 1, -0.6], ['hand_r', 0.1, 0.25, 1, -1]], zurdo: [['upperarm_l', 0.3, -0.9, -0.1], ['lowerarm_l', 0, 0.08, 1, 0.6], ['hand_l', -0.1, 0.25, 1, 1]], vara: brazos([0.22, -0.88, 0.36], [-0.5, 0.2, 0.84]), corneta: brazos([0.45, -0.68, 0.55], [-0.62, 0.7, 0.34], [-0.5, 0.6, 0.6]), tambor: brazos([0.3, -0.92, 0.12], [-0.3, -0.22, 0.92], [-0.3, -0.5, 0.8]) };
const OSCURO = [0x1D1F27, 0x23252E, 0x2A2A30, 0x1B1D28], NEGRA = 0x17161A;
const hace = (n, nombre, f, quieta = 'neutra') => ({ n, v: { nombre, anda: 'normal', quieta, f: { ojos: 0, pelo: ['corto', 'negro'], ...f } } }), suerte = (n, k) => { const x = Math.sin(n * 71.3 + k * 37.9) * 43758.5453; return x - Math.floor(x); };
const cuerpo = (n, nino) => { const h = suerte(n, 1) < 0.55 ? H : F; return { hombre: h, edad: nino ? 0.2 + suerte(n, 2) * 0.2 : 1 + suerte(n, 2) * 0.7, peso: suerte(n, 3) * 0.6 - 0.3, alto: suerte(n, 4) * 1.2 - 0.6, tono: ['clara', 'trigo', 'morena'][Math.floor(suerte(n, 5) * 3)] }; };
const traje = (c, corbata = 0x7A2430) => [['traje_chaq', c, corbata], ['traje_pant', c], ['mocasin', 0x17151A, 0, 0, 0.4]];
// T: el tramo de la hermandad (js/semana-santa.js) · n: número de vecino, para que salga siempre igual
export function nazareno(T, n, nino) {
  const f = cuerpo(n, nino); if (T.traje) { const v = vecino(n), h = v.f.hombre > 0.5; return { n, v: { ...v, quieta: 'neutra', f: { ...v.f, edad: Math.max(1, v.f.edad), ropa: h ? traje(OSCURO[n % 4]) : [['blusa_f', NEGRA], ['falda_midi', NEGRA], ['rebeca', OSCURO[n % 4]], ['mocasin', NEGRA]] } } }; }
  return hace(n, 'Nazareno', { ...f, ropa: [['habito', T.tunica, T.cinto], ['capirote', T.capirote], ...(T.capa == null ? [] : [['capa', T.capa]]), ['zapato', 0x1C1816]] });
}
export const acolito = (n, c) => hace(n, 'Acólito', { ...cuerpo(n), edad: 0.75 + suerte(n, 2) * 0.35, hombre: H, ropa: [['habito', 0xF4F1E8, c], ['zapato', 0x1C1816]] });
export const capataz = (n) => hace(n, 'Capataz', { hombre: H, edad: 1.5, peso: 0.4, tono: 'trigo', pelo: ['corto', 'gris'], cejas: 1, barba: 0.2, ropa: traje(NEGRA, NEGRA) }, 'atras');
export const musico = (n) => hace(n, 'Músico', { ...cuerpo(n), pelo: ['corto', 'negro'], ropa: [['traje_chaq', 0x25315A, 0xC9A24A], ['traje_pant', 0x25315A], ['mocasin', 0x17151A, 0, 0, 0.4], ['gorra', 0x25315A, 0xC9A24A]] });
// Los que la ven pasar. luto: el jueves y el viernes, hay mujeres con mantilla y hombres de oscuro
export function devoto(i, luto) {
  const n = busca(1400, 30, i % 5 === 2)[i], v = vecino(n), h = v.f.hombre > 0.5; if (!luto || v.f.edad < 0.5 || i % 3 === 0) return { n, v: { ...v, quieta: i % 2 ? 'neutra' : v.quieta } };
  return { n, v: { ...v, quieta: i % 2 ? 'neutra' : v.quieta, f: { ...v.f, pelo: h ? v.f.pelo : ['mono', v.f.pelo[1]], ropa: h ? traje(OSCURO[i % 4], NEGRA) : [['blusa_f', NEGRA], [i % 2 ? 'falda_midi' : 'falda_tubo', NEGRA], ['mantilla', 0x141216], ['mocasin', NEGRA, 0, 0, 0.4]] } } };
}

// ---------------- La feria ----------------
const FLAMENCAS = [[0xB3202A, 0xF6F2E8], [0x0D6E48, 0xF6F2E8], [0x2B5C9B, 0xF6F2E8], [0x17161A, 0xD9364A], [0xF1EEE6, 0xB3202A], [0xD9788A, 0xF6F2E8], [0xE0A92F, 0xB3202A], [0x7A4FA0, 0xF6F2E8], [0xF1EEE6, 0x2B5C9B], [0x8E1F28, 0x17161A]], CORTO = [[0x2E2A30, 0x4A4A50, 0x7A7A80], [0x3A3A40, 0x3A3A40, 0x6A6A70], [0x5B4636, 0x6B5A48, 0x8C7A64], [0x2B3448, 0x4A5264, 0x7C8496]];
// Vestida de flamenca, con su flor y sus aros; de corto, como los caballistas. s: suerte de cada uno
export const flamenca = (v, n) => {
  const [a, b] = FLAMENCAS[Math.floor(suerte(n, 21) * FLAMENCAS.length)], nina = v.f.edad < 0.5, k = nina ? 0 : suerte(n, 28), t = suerte(n, 22), alta = !nina && suerte(n, 29) < 0.4, oro = suerte(n, 31) < 0.5, manton = !nina && k < 0.78 && suerte(n, 30) < 0.4;
  return { ...v, f: { ...v.f, pelo: nina ? v.f.pelo : [alta || suerte(n, 32) < 0.6 ? 'monobajo' : 'mono', v.f.pelo[1]], labios: nina ? 0 : 0.7, ropa: [[k < 0.55 ? 'traje_flamenca' : k < 0.78 ? 'flamenca_larga' : 'flamenca_hombros', a, b, t < 0.58 ? 'lunares' : t < 0.84 ? 'topos' : 'flores'], nina ? ['mocasin', a] : ['tacon_flamenco', a], [alta ? 'flor_peinas' : 'flor', suerte(n, 23) < 0.7 ? 0xD02A30 : b, 0x4A2412],
    nina ? ['aros', 0xD9B45A] : oro ? ['aros_grandes', 0xD9B45A, 0, 0, 0.8] : ['pen_flamenca', b === 0x17171B ? 0xD02A30 : b, 0, 0, 0.4], ...(manton ? [['mantoncillo_flecos', b, a, null]] : [])] } };
};
export const deCorto = (v, n, sombrero = true) => { const [a, b, c] = CORTO[Math.floor(suerte(n, 24) * CORTO.length)]; return { ...v, f: { ...v.f, ropa: [['remetida', 0xF1EEE6], ['traje_pant', b, c, 'milrayas'], ['chaquetilla', a, 0x7A2430], ['faja', 0x8E1F28], ...(sombrero ? [['cordobes', suerte(n, 25) < 0.6 ? 0x26221F : 0xA9A399, 0x121010]] : []), ['zapato', 0x2A1C14]] } }; };
// Cómo va a la feria el vecino v: más de la mitad de ellas, de flamenca; ellos, de camisa clara y algunos de corto
export function deFeria(v, n) {
  const h = v.f.hombre > 0.5, nino = v.f.edad < 0.5, k = suerte(n, 26); if (!h) return k < (nino ? 0.75 : 0.55) ? flamenca(v, n) : { ...v, f: { ...v.f, ropa: [...v.f.ropa.filter((r) => r[0] !== 'delantal' && r[0] !== 'rebeca'), ...(suerte(n, 27) < 0.5 ? [['flor', 0xD02A30]] : [])] } };
  if (k < (nino ? 0.3 : 0.16)) return deCorto(v, n, !nino); return { ...v, f: { ...v.f, ropa: v.f.ropa.filter((r) => !/jersey|chaqueta|bufanda/.test(r[0])) } };
}
const gentio = (n) => deFeria(vecino(n), n), moza = (f) => f.hombre < 0.5 && f.edad >= 0.9 && f.edad < 1.6, mozo = (f) => f.hombre > 0.5 && f.edad >= 0.9 && f.edad < 1.8;
const MONTA = () => [['upperarm_l', 0.24, -0.95, 0.16], ['lowerarm_l', -0.3, 0.02, 0.95, 0.5], ['hand_l', -0.3, 0, 1, 0.8], ['upperarm_r', -0.3, -0.92, 0.12], ['lowerarm_r', 0.05, -0.5, 0.82, -0.3], ['hand_r', 0.1, -0.4, 1, -0.6], ['thigh_l', 0.44, -0.52, 0.72], ['calf_l', 0.1, -0.99, -0.12], ['thigh_r', -0.44, -0.52, 0.72], ['calf_r', -0.1, -0.99, -0.12]];
export const PALMA = () => [['upperarm_l', 0.32, -0.86, 0.36], ['lowerarm_l', -0.45, 0.42, 0.78], ['hand_l', -0.3, 0.7, 0.6, 1.4], ['upperarm_r', -0.32, -0.86, 0.36], ['lowerarm_r', 0.45, 0.42, 0.78], ['hand_r', 0.3, 0.7, 0.6, -1.4]], BAILE = () => [['upperarm_l', 0.6, 0.7, 0.2], ['lowerarm_l', -0.4, 0.9, 0.2], ['hand_l', -0.6, 0.7, 0.3, 0], ['upperarm_r', -0.6, -0.7, 0.3], ['lowerarm_r', 0.6, 0, 0.8], ['hand_r', 0.6, 0.2, 0.6, 0]], TOCA = [['upperarm_l', 0.62, -0.74, 0.28], ['lowerarm_l', -0.05, 0.62, 0.78], ['hand_l', -0.5, 0.5, 0.5, 0.6], ['upperarm_r', -0.6, -0.72, 0.3], ['lowerarm_r', 0.62, -0.1, 0.72], ['hand_r', 0.7, -0.5, 0.4, -0.8]];
// Quién hay en el ferial. en: respecto a qué se coloca · c: en cuál · va: cómo se mueve (js/pueblo-ferial.js).
// o: { nivel, casetas, jinetes, paseo, tablao, tiovivo, puestos, atado, cuerda }: lo que haya montado y cuánta gente cabe
export function feriantes(o) {
  const L = [], va = (k, n, v, mas) => L.push({ k, n, v: { ...v, quieta: mas.quieta || v.quieta }, ...mas }), rico = o.nivel > 2, usados = new Set(), uno = (de, cual = () => true) => { let n = de; while (usados.has(n) || !cual(vecino(n).f)) n++; usados.add(n); return n; }, unos = (de, k, cual) => Array.from({ length: k }, () => uno(de, cual)), nene = (f) => f.edad < 0.5, grande = (f) => f.edad > 0.9; // uno: el primer vecino, desde un número, que sea así y no esté ya
 
  { const H1 = unos(1500, o.jinetes, mozo), M1 = unos(1540, 2, moza); for (let i = 0; i < o.jinetes; i++) { va(`j${i}`, H1[i], deCorto(vecino(H1[i]), H1[i]), { va: 'monta', c: i, alza: 1, fuerza: MONTA(), brazo: 0.6, baja: 0.2, quieta: 'neutra', callado: 'va a caballo y no puede pararse.' }); if (rico && i % 3 === 1) va(`g${i}`, M1[i >> 2], flamenca(vecino(M1[i >> 2]), M1[i >> 2]), { va: 'monta', c: i, grupa: 1, sienta: 1, postura: 'sentada_a', callado: 'va a caballo y no puede pararse.' }); } }
  if (o.tablao) {
    const g = uno(1610, mozo); [moza, moza, moza, mozo].slice(0, o.nivel > 1 ? 4 : 2).forEach((cual, i) => { const n = uno(1560, cual); const solo = o.nivel < 2; va(`b${i}`, n, i === 3 ? deCorto(vecino(n), n, false) : flamenca(vecino(n), n), { en: 'tablao', va: 'baila', c: i >> 1, e: i % 2, x: solo ? 0 : i < 2 ? -0.19 : 0.19, z: 0.055, g0: i < 2 ? PI / 2 : PI / 2 + 0.5, fuerza: BAILE(), brazo: 2.7, quieta: 'orgullosa', callado: 'está bailando sevillanas.' }); });
    va('gu', g, deCorto(vecino(g), g, false), { en: 'tablao', va: 'toca', x: 0, z: -0.16, a: 0, sienta: 1, postura: 'sentada_b', fuerza: TOCA.map((q) => [...q]), brazo: 0.7, callado: 'está tocando la guitarra.' }); [-1, 1].forEach((l, i) => { const m = uno(1590, i ? mozo : moza); va(`pa${i}`, m, i ? { ...vecino(m), f: { ...vecino(m).f, ropa: [['camisa_m', 0xF1EEE6], ['traje_pant', 0x26262C], ['zapato', 0x1C1816]] } } : flamenca(vecino(m), m), { en: 'tablao', va: 'palmas', x: l * 0.115, z: -0.155, a: -l * 0.3, f: i * 0.5, fuerza: PALMA(), quieta: 'neutra', callado: 'está tocando las palmas.' }); });
    for (let i = 0; i < (rico ? 6 : 4); i++) { const n = uno(1700 + i * 3); va(`mi${i}`, n, gentio(n), { en: 'tablao', x: -0.33 + i * (rico ? 0.13 : 0.21) + (suerte(n, 1) - 0.5) * 0.03, z: 0.36 + (i % 2) * 0.05, y: 0, a: PI + (suerte(n, 2) - 0.5) * 0.3, mira: [0, 0.17, 0] }); }
  }
  // En las casetas: sentados a las mesas, tras el mostrador y de pie
  for (let c = 0; c < o.casetas; c++) {
    const h = c % 2 ? 1 : -1, g = ((c * 7.3) % 1) * 0.6 - 0.3; for (const [m, x, z] of [[0, -h * 0.155, 0.14], [1, h * 0.1116, 0.02]]) for (const l of [-1, 1]) { if (suerte(c * 9 + m * 2 + l, 5) > (rico ? 0.72 : 0.42)) continue; const n = uno(1750 + c * 9, grande); va(`s${c}${m}${l}`, n, gentio(n), { en: 'caseta', c, x: x + l * 0.092 * Math.cos(g), z: z - l * 0.092 * Math.sin(g), a: g - (l * PI) / 2, sienta: 1, postura: ['sentada_a', 'sentada_b', 'sentada_c', 'sentada_d'][n % 4] }); }
    if (c % 2 === 0 || rico) { const n = uno(1830 + c * 5, mozo), v = vecino(n); va(`c${c}`, n, { ...v, f: { ...v.f, ropa: [['camisa_m', 0xF6F2E8], ['traje_pant', 0x26262C], ['chaleco', 0x26262C], ['zapato', 0x1C1816]] } }, { en: 'caseta', c, x: -h * 0.06, z: -0.225, a: 0 }); } if (rico && c % 3 !== 1) { const n = uno(1880 + c, grande); va(`p${c}`, n, gentio(n), { en: 'caseta', c, x: h * 0.235, z: 0.36, a: -h * 2.6 }); }
  }
  if (o.puestos.includes('churros')) { const n = uno(1900, (f) => f.hombre < 0.5 && f.edad > 1.5), v = vecino(n); va('ch', n, { ...v, f: { ...v.f, ropa: [['blusa_f', 0xF6F2E8], ['falda_midi', 0x33384A], ['delantal', 0xF6F2E8], ['panuelo', 0xF6F2E8], ['mocasin', 0x2A2220]] } }, { en: 'puesto', c: 'churros', x: 0.03, z: -0.03, a: 0 }); for (let i = 0; i < 3; i++) { const n = uno(1915 + i); va(`ch${i}`, n, gentio(n), { en: 'puesto', c: 'churros', x: -0.05 + i * 0.045, z: 0.2 + i * 0.075, a: PI + 0.2 - i * 0.25 }); } }
  if (o.puestos.includes('turron')) { const n = uno(1920, mozo), c = uno(1934, grande), v = vecino(n); va('tu', n, { ...v, f: { ...v.f, ropa: [['camisa_m', 0xF6F2E8], ['traje_pant', 0x4A4438], ['delantal', 0x8E1F28], ['zapato', 0x2A1C14]] } }, { en: 'puesto', c: 'turron', x: 0.06, z: -0.03, a: 0 }); va('tu0', c, gentio(c), { en: 'puesto', c: 'turron', x: -0.04, z: 0.21, a: PI }); }
  if (o.puestos.includes('globos')) { const n = uno(1940, mozo), m = uno(1945, nene); va('gl', n, deCorto(vecino(n), n), { en: 'puesto', c: 'globos', x: -0.042, z: -0.004, a: 0.1, fuerza: [['upperarm_l', 0.62, -0.62, 0.35], ['lowerarm_l', 0.35, 0.75, 0.3], ['hand_l', 0.2, 0.9, 0.2]], brazo: 0.9 }); va('gl0', m, gentio(m), { en: 'puesto', c: 'globos', x: 0.03, z: 0.12, a: PI + 0.2}); }
  if (o.tiovivo) { for (let i = 0; i < o.tiovivo; i++) { if (i % 4 === 3 || (!rico && i % 2)) continue; const n = uno(1960, nene); va(`t${i}`, n, gentio(n), { va: 'gira', c: i, pierna: 0.045, fuerza: MONTA().map((q) => (q[0] === 'lowerarm_r' ? ['lowerarm_r', 0.3, 0.02, 0.95, -0.5] : q[0] === 'hand_r' ? ['hand_r', 0.3, 0, 1, -0.8] : q)), brazo: 0.8, quieta: 'neutra', callado: 'está montando en el tiovivo.' }); } [0.35, -0.5, 1.1].slice(0, rico ? 3 : 2).forEach((g, i) => { const n = uno(1990 + i, grande); va(`e${i}`, n, gentio(n), { en: 'espera', g }); }); if (rico) [[0.9, 0.4, PI * 0.8], [0, 0.42, PI], [-0.12, 0.44, PI * 1.1]].forEach(([x, z, a], i) => { const n = uno(2000 + i, i ? undefined : grande); va(`no${i}`, n, gentio(n), { en: 'noria', x, z, a }); }); }
  if (o.atado) { const n = uno(2010, mozo); va('mo', n, deCorto(vecino(n), n), { en: 'recinto', x: o.atado[0] + 0.02, z: o.atado[1] + 0.125, a: -PI / 2, quieta: 'jarras' }); }
  if (o.cuerda && o.jinetes) [0, 1].slice(0, rico ? 2 : 1).forEach((i) => { const n = uno(2020 + i); va(`cu${i}`, n, gentio(n), { en: 'recinto', x: o.cuerda[0] + 0.24, z: o.cuerda[1] - 0.34 + i * 0.09, a: -PI / 2 + 0.6 }); });
  // Los que pasean: solos, en pareja o con un niño
  for (let i = 0, s = 0, g = 0; i < o.paseo && s < 0.97; g++) { const cu = [2, 2, 3, 1, 2][g % 5], M = Array.from({ length: cu }, (_, k) => uno(2100 + i * 4, k === 2 ? nene : grande)); M.forEach((n, k) => { va(`w${i}`, n, gentio(n), { va: 'pasea', s: s + (suerte(n, 6) - 0.5) * 0.006, lado: cu === 1 ? 0.02 : (k - (cu - 1) / 2) * 0.058 }); i++; }); s += (cu / o.paseo) * 0.97; }
  return L;
}

// ---------------- La romería ----------------
// Los que llevan a la Virgen a hombros agarran el varal con la mano de dentro. l: a qué lado les queda, 1 el izquierdo
const PORTA = (l) => { const s = l > 0 ? 'l' : 'r'; return [[`upperarm_${s}`, l * 0.5, -0.28, 0.72], [`lowerarm_${s}`, l * -0.3, 0.94, -0.1, l * 0.4], [`hand_${s}`, l * -0.35, 0.8, -0.3, l * 0.6]]; };
const ALZADO = [['upperarm_l', 0.18, -0.55, 0.75], ['lowerarm_l', -0.3, 0.5, 0.75, 0.6], ['hand_l', -0.4, 0.5, 0.7, 1], ['upperarm_r', -0.18, -0.85, 0.45], ['lowerarm_r', 0.3, 0.1, 0.9, -0.6], ['hand_r', 0.4, 0.2, 0.9, -1]];
const VIVA = '«¡Viva la Virgen de Guaditoca!»', DEL_CAMPO = (v, n, sombrero) => { const c = [0xF6F2E8, 0xF1EEE6, 0xDCE6EE, 0xF3E6D2][Math.floor(suerte(n, 31) * 4)], q = [0x33384A, 0x4A4438, 0x26262C, 0x6B5A48][Math.floor(suerte(n, 32) * 4)]; return { ...v, f: { ...v.f, ropa: [['camisa_m', c], ['traje_pant', q, 0x7A7A80, 'milrayas'], ...(suerte(n, 33) < 0.45 ? [['chaleco', q]] : [['faja', 0x8E1F28]]), ...(sombrero ? [['cordobes', suerte(n, 34) < 0.5 ? 0xA9A399 : 0x5B4636, 0x121010]] : []), ['zapato', 0x3A2818]] } }; };
// L: [{ k, que, … }]. A cada uno, su vecino y su ropa, sin repetir ninguno
export function romeros(L) {
  const usados = new Set(), adulto = (f) => f.edad > 0.9, uno = (de, cual) => { let n = de; while (usados.has(n) || !cual(vecino(n).f)) n++; usados.add(n); return n; }, DE = { jinete: [2400, mozo], grupa: [2440, moza], porta: [2480, mozo], boyero: [2560, (f) => f.hombre > 0.5 && f.edad > 1.4], ella: [2600, (f) => f.hombre < 0.5 && adulto(f)], el: [2700, (f) => f.hombre > 0.5 && adulto(f)], nene: [2800, (f) => f.edad < 0.5], guion: [2850, mozo] };
  return L.map((q) => {
    const n = uno(...DE[q.que]), v = vecino(n), va = (w, mas) => ({ ...q, n, v: { ...w, quieta: mas.quieta || w.quieta }, ...mas });
    if (q.que === 'jinete') return va(deCorto(v, n), { fuerza: MONTA(), brazo: 0.6, baja: 0.2, quieta: 'neutra', callado: 'va a caballo y no puede pararse.' }); if (q.que === 'grupa') return va(flamenca(v, n), { sienta: 1, postura: 'sentada_a', callado: 'va a caballo y no puede pararse.' });
    if (q.que === 'porta') return va(DEL_CAMPO(v, n, false), { fuerza: PORTA(q.l), quieta: 'neutra', callado: 'lleva a la Virgen a hombros.' }); if (q.que === 'guion') return va(deCorto(v, n, false), { fuerza: ALZADO, brazo: 0.7, quieta: 'neutra', callado: VIVA }); if (q.que === 'boyero') return va(DEL_CAMPO(v, n, true), { callado: 'lleva la carreta y no puede pararse.' });
    const w = q.que === 'el' ? DEL_CAMPO(v, n, suerte(n, 35) < 0.4) : q.que === 'nene' ? deFeria(v, n) : suerte(n, 36) < 0.7 ? flamenca(v, n) : deFeria(v, n); return va(w, q.dentro ? { sienta: 1, postura: ['sentada_a', 'sentada_b', 'sentada_c', 'sentada_d'][n % 4], callado: VIVA } : { palma: PALMA(), baile: q.pareja != null ? BAILE() : null, callado: VIVA });
  });
}

// ---------------- Ropa de abrigo ----------------
const LANAS = [[0xA3202B, 0xF1EEE6], [0x2F5E46, 0xE7DCC4], [0x7A2430, 0xC9A05A], [0x33506E, 0xE7DCC4], [0xE7DCC4, 0x7A2430], [0x4A4A52, 0xC9CCCE], [0xB98F47, 0x5A3A22]], ABRIGOS = [0x55604E, 0x3A4A5E, 0x6B4A38, 0x7A2430, 0x2B3448, 0x4A4438, 0x5A2F3A, 0x3E4148];
const FUERA = /chaq|rebeca|manton|capa|americana|punto_largo|torera/, GORRO = /gorra|boina|fedora|panuelo/;
// Lo de verano, por algo que abrigue: [lo que lleva, lo que se pone]
const POR = { blusa_corta: 'blusa_f', falda_corta: 'falda_midi', vestido_vuelo: 'vestido_manga', vestido_tirantes: 'vestido_manga', vestido_playa: 'vestido_punto', cuerpo_ancho: 'cuello_alto', tirantes: 'manga_larga', bermudas: 'vaquero_f', sandalias: 'botines', alpargatas: 'botines' }, SOLO = /^(vestido_|pichi|mono_)/;
// El vecino v, con lo que se pone para salir en invierno. n: su número, para que siempre se vista igual
export function abriga(v, n) {
  if (n === ELENA) return v; // su jersey ya es de invierno
  const s = (k) => { const x = Math.sin(n * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); }, una = (l, k) => l[Math.floor(s(k) * l.length)], h = v.f.hombre > 0.5, nino = v.f.edad < 0.5, l = una(LANAS, 1), falda = v.f.ropa.some((q) => /^falda/.test(q[0]));
  let ropa = v.f.ropa.filter((r) => !/^(delantal|diadema|chaleco)$/.test(r[0])).map((r) => (r[0] === 'blusa_corta' && !falda ? r : POR[r[0]] ? [POR[r[0]], POR[r[0]] === 'botines' ? una([0x2A2220, 0x4A3426, 0x6B4326], 10) : r[1], r[2], r[3] === 'florones' ? null : r[3], r[4]] : r));
  if (!ropa.some((r) => FUERA.test(r[0]))) {
    const k = s(2), c = una(ABRIGOS, 3), largo = ropa.some((r) => SOLO.test(r[0])) || falda;
    if (h || nino) ropa.push(k < (nino ? 0.45 : 0.18) ? ['plumas', c] : !nino && k < 0.42 ? ['abrigo_largo', c, 0x2A2220, k < 0.26 ? 'lana' : null] : !nino && k < 0.5 ? ['gabardina_larga', 0xC9B08A] : ['chaqueta_m', c]);
    else ropa.push(k < (largo ? 0.55 : 0.3) ? ['abrigo_largo', una([0x7A2430, 0xB08A5A, 0x2B3448, 0x2F5E46, 0x4A4A52, 0x5A2F3A], 8), 0x2A2220, null] : k < 0.68 ? ['plumas', c] : k < 0.76 ? ['poncho', l[0], l[1], 'rayas'] : k < 0.88 && !largo ? ['chaqueta_m', c] : ['rebeca', c]);
  }
  if (s(4) < 0.68 && !ropa.some((r) => r[0] === 'poncho')) ropa.push(['bufanda', l[0], l[1], una(['lana', 'rayas', null], 5)]);
  if (!ropa.some((r) => GORRO.test(r[0]))) { const k = s(6); if (k < (nino ? 0.45 : h ? 0.12 : 0.18)) ropa.push(['gorro_lana', l[0], l[1]]); else if (!nino && k < (h ? 0.4 : 0.32)) ropa.push(['boina', h ? una([0x24242A, 0x3E3A36, 0x33384A], 7) : una([0xA3202B, 0xE7DCC4, 0x2F5E46, 0x33384A], 7)]); }
  if (!h && ropa.some((r) => /^falda|^vestido|^pichi/.test(r[0])) && !ropa.some((r) => r[0] === 'calcetines' || r[0] === 'medias') && s(9) < 0.7) ropa.push(['medias', 0x33302E]);
  return { ...v, f: { ...v.f, ropa } };
}
