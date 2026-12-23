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
