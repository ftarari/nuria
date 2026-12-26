// Quién es quién en la coronación de la Virgen de Guaditoca (js/pueblo-coronacion.js): el arzobispo y el clero, la hermandad, las autoridades, el coro,
// la banda y el pueblo. Nadie es el retrato de una persona de verdad.
import { vecino } from './gente-vecinos.js';
import { LLEVA, nazareno, acolito, capataz, musico } from './gente-fiestas.js';

const H = 1, BLANCO = 0xF6F2E8, ORO = 0xD9B45A, AZUL = 0x24488F, NEGRO = 0x17161A, OSCURO = [0x1D1F27, 0x23252E, 0x2A2A30, 0x1B1D28], CERA = 0xF1E4C4;
const suerte = (n, k) => { const x = Math.sin(n * 63.1 + k * 41.7) * 43758.5453; return x - Math.floor(x); };
// Hacia dónde llevan los brazos (js/gente-andares.js), los dos a la vez
const dos = (a, b, c, gira = 1) => [-1, 1].flatMap((s) => { const l = s > 0 ? '_l' : '_r', k = (v) => [v[0] * s, v[1], v[2]]; return [['upperarm' + l, ...k(a)], ['lowerarm' + l, ...k(b), s * 0.6], ['hand' + l, ...k(c), s * gira]]; });
export const BRAZOS = {
  ora: dos([0.72, -0.62, 0.34], [0.3, 0.82, 0.5], [0.12, 0.95, 0.3], 0.4), junta: dos([0.3, -0.88, 0.3], [-0.6, 0.42, 0.68], [-0.12, 0.9, 0.42], 0.25), // rezando, con las manos abiertas o juntas
  lleva: dos([0.24, -0.78, 0.5], [-0.12, 0.22, 0.97], [-0.05, 0.35, 0.94], 1.2), alza: dos([0.3, 0.42, 0.86], [-0.2, 0.72, 0.68], [-0.1, 0.75, 0.66], 1.2), // la corona, por delante del pecho y en alto
  baculo: [['upperarm_l', 0.4, -0.72, 0.5], ['lowerarm_l', 0.05, 0.42, 0.9, 0.5], ['hand_l', 0, 0.35, 0.94, 0.9]], cesta: dos([0.26, -0.92, 0.2], [-0.35, 0.02, 0.94], [-0.2, 0.1, 0.97], 1.4), canta: dos([0.3, -0.85, 0.36], [-0.28, 0.5, 0.82], [-0.1, 0.5, 0.86], 1.2),
  clarinete: dos([0.34, -0.86, 0.34], [-0.52, 0.5, 0.7], [-0.3, 0.5, 0.8], 1.2), incensario: dos([0.24, -0.78, 0.5], [-0.4, 0.3, 0.86], [-0.2, 0.35, 0.9], 1.2),
};
BRAZOS.bendice = [...BRAZOS.baculo, ['upperarm_r', -0.42, -0.2, 0.86], ['lowerarm_r', 0.1, 0.92, 0.38, -0.5], ['hand_r', 0.05, 0.98, 0.18, -0.3]];
// Entre dos posturas de brazos: k, de 0 a 1
export const entre = (A, B, k) => A.map((q, i) => q.map((v, j) => (j ? v + ((B[i][j] || 0) - v) * k : v)));

// Los números de vecino, desde uno dado, que cumplen algo, sin repetir ninguno
const usados = new Set(), uno = (de, cual) => { let n = de; while (usados.has(n) || !cual(vecino(n).f)) n++; usados.add(n); return n; };
const adulto = (f) => f.edad > 0.95 && f.edad < 1.95, ellos = (f) => f.hombre > 0.5 && adulto(f), ellas = (f) => f.hombre < 0.5 && adulto(f), nina = (f) => f.edad < 0.5 && f.hombre < 0.5, nene = (f) => f.edad < 0.5;
const con = (n, ropa, mas = {}, quieta = 'neutra') => { const v = vecino(n); return { ...v, quieta, f: { ...v.f, ...mas, ropa } }; };
const traje = (c, corbata = 0x24488F) => [['traje_chaq', c, corbata], ['traje_pant', c], ['mocasin', 0x17151A, 0, 0, 0.4]];
const casulla = (n, c, mas) => ({ nombre: 'Sacerdote', anda: 'normal', quieta: 'neutra', f: { hombre: H, ojos: 0, edad: 1.2 + suerte(n, 2) * 0.7, peso: suerte(n, 3) * 0.6 - 0.1, alto: suerte(n, 4) - 0.4, tono: ['clara', 'trigo', 'morena'][Math.floor(suerte(n, 5) * 3)], pelo: [suerte(n, 6) < 0.35 ? 'entradas' : 'corto', suerte(n, 7) < 0.5 ? 'gris' : 'castano'], barba: suerte(n, 8) < 0.3 ? 0.5 : 0, cejas: 1, cara: { sonrisa: 0.4 }, ropa: [['tunica', 0xF8F5EC], ['poncho', BLANCO, c, 'casulla'], ['zapato', 0x1C1816]], ...mas } });

// Cada uno: { k, papel, v, n, util: lo que lleva (js/pueblo-utiles.js), color, fuerza: los brazos en marcha, reza: los brazos en la misa, tocado, prendas
// (js/pueblo-galas.js), callado }. nivel: el de calidad. Dónde se pone y cuándo sale, en js/pueblo-coronacion.js
export function elenco(nivel) {
  usados.clear(); const L = {}, va = (grupo, q) => { (L[grupo] ||= []).push({ k: `${grupo}${(L[grupo] || []).length}`, papel: grupo, fuerza: null, ...q }); };
  va('arzobispo', { n: 3000, prima: 1, tocado: ['mitra'], pecho: ['palio'], mano: ['baculo'], fuerza: BRAZOS.bendice, reza: BRAZOS.ora, callado: 'preside la coronación de la Virgen de Guaditoca.', v: { nombre: 'El arzobispo de Sevilla', anda: 'normal', quieta: 'neutra', f: { hombre: H, edad: 1.6, peso: 0.15, tono: 'clara', ojos: 0, pelo: ['corto', 'gris'], cejas: 1, cara: { sonrisa: 0.5 }, ropa: [['tunica', 0xF8F5EC], ['poncho', 0xFBF8F0, 0xC9992F, 'casulla'], ['zapato', 0x1C1816]] } } });
  for (let i = 0; i < (nivel > 2 ? 4 : 2); i++) va('cura', { n: 3010 + i, prima: 1, fuerza: BRAZOS.junta, reza: BRAZOS.junta, callado: 'concelebra la misa.', v: casulla(3010 + i * 7, i % 2 ? 0x24488F : 0xC9992F) });
  for (let i = 0; i < 2; i++) va('diacono', { n: 3030 + i, prima: 1, fuerza: BRAZOS.junta, reza: BRAZOS.junta, callado: 'ayuda al arzobispo en la misa.', v: { ...casulla(3033 + i * 5, ORO, { edad: 1 + i * 0.3, pelo: ['corto', 'castano'] }), nombre: 'Diácono' } });
  va('cruz', { n: 3040, util: 'cruz', fuerza: LLEVA.vara, callado: 'abre la procesión con la cruz.', v: acolito(3040, AZUL).v }); for (let i = 0; i < (nivel > 1 ? 6 : 4); i++) va('cirial', { n: 3041 + i, util: 'cirial', fuerza: LLEVA.vara, callado: 'lleva un cirial.', v: acolito(3041 + i, AZUL).v });
  for (let i = 0; i < 2; i++) va('incienso', { n: 3050 + i, util: 'incensario', fuerza: BRAZOS.incensario, callado: 'lleva el incienso delante de la Virgen.', v: acolito(3052 + i, AZUL).v });
  // La hermandad, con su medalla
  va('hermanomayor', { n: 3060, util: 'vara', prima: 1, pecho: ['medalla'], fuerza: LLEVA.vara, callado: '«¡Viva la Virgen de Guaditoca!»', v: { nombre: 'El hermano mayor', anda: 'normal', quieta: 'neutra', f: { hombre: H, edad: 1.45, peso: 0.2, tono: 'trigo', ojos: 1, pelo: ['corto', 'gris'], cejas: 1, cara: { sonrisa: 0.7 }, ropa: traje(NEGRO) } } });
  { const n = uno(3070, ellos); va('estandarte', { n, util: 'estandarte', pecho: ['medalla'], fuerza: LLEVA.vara, callado: 'lleva el estandarte de la hermandad.', v: con(n, traje(OSCURO[0])) }); }
  const T = { traje: true }, pares = [3, 4, 5, 6, 7, 8, 8][nivel]; for (let i = 0; i < pares * 2; i++) { const n = uno(3080, i % 3 === 1 ? ellas : ellos); va('hermano', { n, util: 'cirio', color: CERA, pecho: nivel > 1 ? ['medalla'] : null, callado: 'acompaña a la Virgen con su cirio.', v: { ...nazareno(T, n).v, nombre: vecino(n).nombre } }); }
  // De mantilla, blanca o negra
  for (let i = 0; i < (nivel > 2 ? 6 : 4); i++) { const n = uno(3160, ellas), b = i % 3 === 1; va('mantilla', { n, pecho: ['medalla'], callado: '«¡Viva la Virgen de Guaditoca!»', v: con(n, [['blusa_f', b ? 0x2F4F86 : NEGRO], ['falda_midi', b ? 0x2F4F86 : NEGRO], ['mantilla', b ? 0xF1ECE0 : 0x141216], ['mocasin', NEGRO, 0, 0, 0.4]], { pelo: ['mono', vecino(n).f.pelo[1]], labios: 0.6 }) }); }
  for (let i = 0; i < 2; i++) { const n = uno(3210, i ? ellas : ellos); va('autoridad', { n, callado: 'ha venido a la coronación.', v: i ? con(n, [['blusa_f', BLANCO], ['falda_midi', 0x7A2430], ['americana_f', 0x7A2430], ['mocasin', 0x4A1820]], { labios: 0.5 }) : con(n, traje(0x2B3448, 0x7A2430)) }); }
  // Las niñas de los pétalos
  for (let i = 0; i < (nivel > 1 ? 4 : 2); i++) { const n = uno(3240, nina); va('nina', { n, util: 'cesta', fuerza: BRAZOS.cesta, callado: 'va echando pétalos de flores.', v: con(n, [['vestido_manga', i % 2 ? 0xDCE7F6 : 0xF8F5EC], ['diadema', 0x7FA3D8], ['mocasin', BLANCO]]) }); }
  va('capataz', { n: 3260, callado: 'manda a los costaleros de la Virgen.', v: capataz(3260).v });
  // El coro no va en la procesión
  for (let i = 0; i < [6, 8, 9, 12, 12, 15, 15][nivel]; i++) { const n = uno(3280, i % 5 < 3 ? ellas : ellos), h = vecino(n).f.hombre > 0.5; va('coro', { n, util: 'carpeta', fuerza: BRAZOS.canta, reza: BRAZOS.canta, callado: 'canta en el coro.', v: con(n, h ? [['camisa_m', BLANCO], ['traje_pant', NEGRO], ['chaleco', AZUL], ['zapato', NEGRO]] : [['blusa_f', BLANCO], ['falda_larga', NEGRO], ['panuelo_cuello', AZUL], ['mocasin', NEGRO]], h ? { pelo: vecino(n).f.pelo } : {}) }); }
  const BANDA = ['bombo', 'tambor', 'tuba', 'tuba', 'corneta', 'corneta', 'clarinete', 'clarinete', 'corneta', 'clarinete', 'tuba', 'clarinete', 'corneta', 'clarinete', 'corneta', 'clarinete'], cuantos = [6, 8, 10, 12, 12, 16, 16][nivel];
  for (let i = 0; i < cuantos; i++) { const u = BANDA[i], n = 3360 + i; va('banda', { n, util: u, fuerza: u === 'bombo' ? LLEVA.tambor : u === 'tuba' ? BRAZOS.lleva : u === 'clarinete' ? BRAZOS.clarinete : LLEVA[u], brazo: 0.75, callado: 'toca en la banda de música.', v: musico(n).v }); }
  // El pueblo: los que se quedan en sus sillas
  for (let i = 0; i < [8, 12, 18, 30, 38, 46, 52][nivel]; i++) { const n = uno(3400, i % 6 === 4 ? nene : (f) => f.edad > 0.95), v = vecino(n), h = v.f.hombre > 0.5; va('pueblo', { n, callado: '«¡Viva la Virgen de Guaditoca!»', v: { ...v, f: { ...v.f, ropa: [...v.f.ropa.filter((r) => !/delantal|jersey|bufanda|boina|gorra/.test(r[0])), ...(!h && suerte(n, 9) < 0.35 ? [['flor', 0xF6F2E8]] : [])] } } }); }
  return L;
}
