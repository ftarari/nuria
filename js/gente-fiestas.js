// Los vecinos en las fiestas: quién hace de qué en el belén, quién canta en el coro y cómo se abriga la gente que pasea.
// Las medidas van en unidades del pueblo (0,1 = 1 m) desde el centro de cada grupo, con el frente hacia +Z; a: hacia dónde miran.
import { FIJOS, vecino } from './gente-vecinos.js';

const PI = Math.PI, F = 0, H = 1, quien = (nombre) => FIJOS.findIndex((v) => v.nombre === nombre);
// Un vecino de siempre con otra ropa (y lo que haga falta cambiarle)
const de = (nombre, ropa, mas = {}, quieta = 'neutra') => { const n = quien(nombre), v = FIJOS[n]; return { n, v: { ...v, quieta, f: { ...v.f, ...mas, ropa } } }; };
const otro = (n, ropa, mas = {}, quieta = 'neutra') => { const v = vecino(n); return { n, v: { ...v, quieta, f: { ...v.f, ...mas, ropa } } }; };

const SAYAL = 0x8A7350, LINO = 0xE4D8C0, PARDO = 0x5C4632;
// Los del coro, de oscuro y con algo rojo o verde
const canta = (k, c = 0xA3202B) => (k === H ? [['camisa_m', 0xF1EEE6], ['traje_pant', 0x26262C], ['zapato', 0x1C1816], ['bufanda', c, 0xF1EEE6, 'lana']] : [['jersey_f', 0x1F2A24], ['falda_larga', 0x1D1D22], ['mocasin', 0x17171B], ['bufanda', c, 0xF1EEE6, 'lana']]);

export const ELENCO = {
  belen: [
    { k: 'maria', x: -0.078, z: 0.03, a: 0.95, sienta: 1, postura: 'sentada_a', mira: [0, 0.06, 0.035], n: 210, v: { nombre: 'Rosario', anda: 'normal', quieta: 'neutra', f: { hombre: F, edad: 1, peso: -0.2, tono: 'trigo', ojos: 0, pelo: ['larga', 'castano'], labios: 0.2, cara: { sonrisa: 0.4 }, ropa: [['tunica', 0xE8D9D2], ['capa', 0x2F5F9E], ['panuelo', 0xF1ECE2], ['mocasin', 0x6B4326]] } } },
    { k: 'jose', x: 0.072, z: 0.0, a: -0.75, mira: [0, 0.06, 0.035], ...de('Rafa', [['tunica', 0x7A5230], ['capa', 0x9C7A3E], ['zapato', 0x4A3022]], { barba: 1, pelo: ['larga', 'castano'] }, 'atras') },
    { k: 'pastor', x: 0.215, z: 0.2, a: -2.05, mira: [0, 0.08, 0.035], ...de('Paco', [['camisa_m', LINO], ['chaleco', 0xD9CBAE, 0xB8A680, 'lana'], ['traje_pant', PARDO], ['zapato', 0x3A2A1E], ['boina', 0x3A322A]], { barba: 0.6 }, 'atras') },
    { k: 'zagal', x: -0.165, z: 0.225, a: 2.45, mira: [0, 0.06, 0.035], ...de('Martín', [['camisa_m', LINO], ['chaleco', SAYAL, PARDO, 'lana'], ['traje_pant', PARDO], ['zapato', 0x3A2A1E]]) },
    { k: 'pastora', x: 0.29, z: 0.12, a: -1.75, mira: [0, 0.08, 0.035], n: 233, v: { nombre: 'Concha', anda: 'normal', quieta: 'cruzados', f: { hombre: F, edad: 1.3, peso: 0.1, tono: 'morena', ojos: 0, pelo: ['trenza', 'negro'], cara: { sonrisa: 0.5 }, ropa: [['blusa_f', LINO], ['falda_larga', 0x7A3B2A], ['delantal', 0xD8C9A8], ['manton', 0x6E5B3C, 0x4A3B26, 'lana'], ['panuelo', 0xB98F47], ['zapato', 0x3A2A1E]] } } },
  ],
  coro: [
    { k: 'directora', x: 0, z: 0.235, a: PI, mira: [0, 0.15, 0], ...de('Rocío', [['jersey_f', 0x7A1722], ['falda_larga', 0x1D1D22], ['mocasin', 0x17171B]], {}, 'charla_a') },
    { k: 'c1', x: -0.17, z: 0.045, a: 0.5, ...de('Lola', canta(F)) }, { k: 'c2', x: -0.095, z: 0.005, a: 0.28, ...de('Julia', canta(F, 0x2F6B46), {}, 'orgullosa') }, { k: 'c3', x: 0.095, z: 0.005, a: -0.28, ...de('Mercedes', canta(F)) }, { k: 'c4', x: 0.17, z: 0.045, a: -0.5, ...de('Encarna', canta(F, 0x2F6B46), {}, 'cruzados') },
    { k: 'c5', x: -0.055, z: -0.07, a: 0.14, ...de('Curro', canta(H, 0x2F6B46), {}, 'atras') }, { k: 'c6', x: 0.05, z: -0.07, a: -0.14, ...otro(308, canta(H), { hombre: H, edad: 1.4 }, 'neutra') }, { k: 'c7', x: 0, z: 0.055, a: 0, ...de('Lucía', [['jersey_f', 0xA3202B], ['falda_corta', 0x26262C], ['zapatilla', 0xF1EEE6], ['bufanda', 0xF1EEE6, 0xA3202B, 'rayas']]) },
  ],
  castanera: [{ k: 'castanera', x: 0.05, z: -0.055, a: 0, ...de('Pepa', [['jersey_f', 0x5A2F3A], ['falda_midi', 0x33302E], ['delantal', 0xEFE9DB], ['manton', 0x3A3A44, 0x7A7A84, 'lana'], ['panuelo', 0x6B3A2C, 0xF1EEE6, 'lunares'], ['mocasin', 0x2A2220]]) }],
};

// ---------------- La cabalgata ----------------
// c: en qué carroza va, de la primera (la Estrella) a la última · x, y, z: dónde, en ella · pie: va andando, a z de su centro ·
// rey: cuál de los tres. Los pajes van con túnica y capa del color de su rey
const rey = (k, c, nombre, f) => ({ k, c, rey: c, x: 0, y: 0.113, z: -0.146, a: 0, sienta: 1, postura: c === 2 ? 'sentada_b' : 'sentada_a', n: 700 + c, v: { nombre, anda: 'normal', quieta: 'neutra', f: { hombre: H, ojos: 0, cejas: 1, cara: { sonrisa: 0.5 }, ...f } } });
const PAJES = [[0xE6ECF6, 0x5F86C4], [0xE8DDC2, 0x2B4C9B], [0xE8DDC2, 0x1E6B47], [0xF0D9A8, 0x7E1F45]], paje = (k, c, n, x, z, mas) => { const v = vecino(n), [a, b] = PAJES[c]; return { k, c, x, z, n, v: { ...v, quieta: 'neutra', f: { ...v.f, barba: v.f.edad < 0.5 ? 0 : v.f.barba, ropa: [['tunica', a], ['capa', b], ['zapato', 0x4A3022]] } }, ...mas }; };
// Los primeros números de vecino, desde uno dado, que son niños (o que no lo son)
const busca = (de, cuantos, nino) => { const L = []; for (let n = de; L.length < cuantos; n++) if (vecino(n).f.edad < 0.5 === nino) L.push(n); return L; };
const NENES = busca(800, 8, true), GRANDES = busca(900, 8, false);
export const SEQUITO = [
  rey('melchor', 1, 'Melchor', { edad: 1.9, peso: 0.2, tono: 'clara', pelo: ['larga', 'blanco'], barba: 1, ropa: [['tunica', 0xEADFC4], ['capa', 0x2B4C9B], ['zapato', 0x4A3022]] }),
  rey('gaspar', 2, 'Gaspar', { edad: 1.35, tono: 'trigo', pelo: ['larga', 'castano'], barba: 1, ropa: [['tunica', 0xDDB95E], ['capa', 0x1E6B47], ['zapato', 0x4A3022]] }),
  rey('baltasar', 3, 'Baltasar', { edad: 1.3, tono: 'oscura', pelo: ['rapado', 'negro'], barba: 0.5, ropa: [['tunica', 0xE39A44], ['capa', 0x7E1F45], ['zapato', 0x4A3022]] }),
  ...NENES.map((n, i) => { const lado = i % 2 ? 1 : -1; return paje(`n${i}`, i >> 1, n, lado * 0.076, i % 2 ? 0.19 : 0.02, { y: 0.084, a: lado * 1.25 }); }),
  ...GRANDES.map((n, i) => { const lado = i % 2 ? 1 : -1, c = Math.max(0, (i >> 1) - 1); return paje(`a${i}`, c, n, lado * 0.075, i < 2 ? 0.43 : -0.49, { pie: 1 }); }),
];
// Los que salen a la calle a verla: niños y mayores, abrigados
const MIRONES = []; export const publico = (i) => { if (!MIRONES.length) { const a = busca(1000, 6, true), b = busca(1100, 9, false); for (let k = 0; k < 15; k++) MIRONES.push(k % 5 === 1 || k % 5 === 3 ? a.shift() : b.shift()); } const n = MIRONES[i % 15]; return { n, v: { ...abriga(vecino(n), n), quieta: i % 2 ? 'neutra' : vecino(n).quieta } }; };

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

// ---------------- Ropa de abrigo ----------------
const LANAS = [[0xA3202B, 0xF1EEE6], [0x2F5E46, 0xE7DCC4], [0x7A2430, 0xC9A05A], [0x33506E, 0xE7DCC4], [0xE7DCC4, 0x7A2430], [0x4A4A52, 0xC9CCCE], [0xB98F47, 0x5A3A22]], ABRIGOS = [0x55604E, 0x3A4A5E, 0x6B4A38, 0x7A2430, 0x2B3448, 0x4A4438, 0x5A2F3A, 0x3E4148];
const FUERA = /chaq|rebeca|manton|capa/, GORRO = /gorra|boina|fedora|panuelo/;
// El vecino v, con lo que se pone para salir en invierno. n: su número, para que siempre se vista igual
export function abriga(v, n) {
  const s = (k) => { const x = Math.sin(n * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); }, una = (l, k) => l[Math.floor(s(k) * l.length)], h = v.f.hombre > 0.5, nino = v.f.edad < 0.5, ropa = v.f.ropa.filter((r) => r[0] !== 'delantal').map((r) => (r[0] === 'blusa_corta' && v.f.ropa.some((q) => q[0].startsWith('falda')) ? ['blusa_f', ...r.slice(1)] : r[0] === 'falda_corta' ? ['falda_midi', ...r.slice(1)] : r)), l = una(LANAS, 1);
  if (!ropa.some((r) => FUERA.test(r[0]))) ropa.push(s(2) < 0.62 || h ? ['chaqueta_m', una(ABRIGOS, 3)] : ['rebeca', una(ABRIGOS, 3)]);
  if (s(4) < 0.68) ropa.push(['bufanda', l[0], l[1], una(['lana', 'rayas', null], 5)]);
  if (!nino && !ropa.some((r) => GORRO.test(r[0])) && s(6) < (h ? 0.34 : 0.2)) ropa.push(['boina', h ? una([0x24242A, 0x3E3A36, 0x33384A], 7) : una([0xA3202B, 0xE7DCC4, 0x2F5E46, 0x33384A], 7)]);
  return { ...v, f: { ...v.f, ropa } };
}
