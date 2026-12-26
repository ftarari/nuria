// Quién canta en el coro del pueblo, dónde se pone cada uno y cómo va vestido: de negro y, por Navidad, con bufanda roja y algún adorno.
// En los conciertos que se convocan el resto del año (js/pueblo-actos.js), sin nada navideño: pañuelo ellas y pajarita ellos.
// Las medidas van en unidades del pueblo (0,1 = 1 m) desde el centro de la primera fila, con el frente hacia +Z; a: hacia dónde miran.
import { FIJOS, vecino, ELENA, DIRECTORA } from '../gente-vecinos.js';

const PI = Math.PI, F = 0, ROJO = 0xC01F2C, ROJO2 = 0x8E1520, NEGROS = [0x1B1B20, 0x222228, 0x17171B, 0x26262C];
const PASO = 0.07; // de una voz a la de al lado, en la primera fila
const MIO = 5; // el sitio de Nuria en la primera fila, contando desde la izquierda de quien mira: entre las contraltos

const BUFANDA = ['bufanda', ROJO, ROJO2, 'lana'];
let noel = true; // si es Navidad. Solo hay un coro cada vez
export function ponEpoca(si) { if (si === noel) return; noel = si; hechos = suplentes = null; }
const alCuello = (h) => (noel ? BUFANDA : h > 0.5 ? ['pajarita', 0x7A2430] : ['panuelo_cuello', ROJO2, 0xF1ECE2, 'lunares']), suyos = (k) => (noel ? ADORNO[k] || [] : k === 'flor' || k === 'lazo' ? ADORNO[k] : []);
// Lo que se pone cada uno en la cabeza. Los gorros de Papá Noel y los cuernos de reno se hacen aparte (js/coro/adornos.js) y van con la cabeza
const ADORNO = { noel: [['gorro_noel', ROJO]], reno: [['diadema', 0x5A3A22, 0, 0, 0.2]], corona: [['corona_de_flores', ROJO, 0xE8C15A]], flor: [['ramillete_pelo', ROJO, 0xF1ECE2]], lazo: [['lazo_lado', ROJO, 0, 0, 0.3]] };
const ellas = (i) => [[['jersey_f', NEGROS[i % 4]], ['falda_larga', NEGROS[(i + 1) % 4]], ['botines', 0x17171B]], [['cuello_alto', NEGROS[i % 4]], ['traje_pant', NEGROS[(i + 1) % 4]], ['botines', 0x17171B]], [['manga_larga', NEGROS[i % 4]], ['ancho', NEGROS[(i + 2) % 4]], ['botines', 0x17171B]]][i % 3];
const ellos = (i) => [i % 2 ? ['camisa_m', NEGROS[i % 4]] : ['jersey_m', NEGROS[i % 4]], ['traje_pant', NEGROS[(i + 1) % 4]], ['zapato', 0x17171B]];
// Lo que se pone para cantar el personaje de quien juega, sea como sea
export const deGala = (f) => ({ ...f, ropa: [...(f.hombre > 0.5 ? ellos(0) : ellas(1)), alCuello(f.hombre), ...suyos('noel'), ...f.ropa.filter((r) => /^(gafas|aros|perlas|pen_)/.test(r[0]))] });

const viste = (v, i, adorno, quieta) => ({ ...v, quieta: quieta || 'neutra', f: { ...v.f, cara: { ...v.f.cara, sonrisa: Math.max(0.75, (v.f.cara && v.f.cara.sonrisa) || 0) }, ropa: [...(v.f.hombre > 0.5 ? ellos(i) : ellas(i)), alCuello(v.f.hombre), ...suyos(adorno), ...v.f.ropa.filter((r) => /^gafas/.test(r[0]))] } });
const quien = (nombre) => FIJOS.findIndex((v) => v.nombre === nombre);
// Los primeros números de vecino, desde uno dado, que sean así
const unos = (de, cuantos, cual) => { const L = []; for (let n = de; L.length < cuantos; n++) if (cual(vecino(n).f)) L.push(n); return L; };
let hechos = null;
function todos() {
  if (hechos) return hechos; const señora = unos(2710, 2, (f) => f.hombre < 0.5 && f.edad > 1.1 && f.edad < 1.8), da = (k, n, adorno, quieta) => (i) => ({ k, n, tocado: noel && /noel|reno/.test(adorno) ? adorno : null, v: viste(vecino(n), i, adorno, quieta) });
  return (hechos = {
    // La primera fila, de la izquierda a la derecha de quien mira: sopranos y contraltos. Con menos calidad se quitan las de los extremos
    delante: [da('s1', quien('Lucía'), 'reno'), da('s2', quien('Julia'), 'lazo', 'orgullosa'), da('s3', quien('Rocío'), 'corona', 'neutra'), da('s4', quien('Lola'), 'noel'), da('a1', quien('Encarna'), 'noel'), da('a2', señora[0], 'noel'), da('a3', quien('Mercedes'), 'flor', 'orgullosa'), da('a4', señora[1], 'corona')],
  });
}
// Los de las gradas: un grupo de fichas que se repiten salteadas (js/coro/gradas.js). Tenores y bajos, arriba
let suplentes = null;
export function plantillas() {
  if (suplentes) return suplentes; const M = unos(3310, 9, (f) => f.hombre < 0.5 && f.edad > 0.9 && f.edad < 2), H2 = unos(3510, 7, (f) => f.hombre > 0.5 && f.edad > 0.95 && f.edad < 2);
  const da = (l, A, h) => l.map((n, i) => ({ n, hombre: h, noel: noel && A[i] === 'noel', reno: noel && !A[i], v: viste(vecino(n), i + h, A[i], ['neutra', 'orgullosa', 'atras'][i % (h ? 3 : 2)]) }));
  return (suplentes = [...da(M, ['noel', '', 'corona', 'noel', 'flor', '', 'noel', 'lazo', ''], 0), ...da(H2, ['noel', '', '', 'noel', '', '', 'noel'], 1)]);
}
// Por nivel de calidad de los personajes: cuántos en la primera fila y cuántos en cada grada, de abajo arriba
const CUANTOS = [[4, 5, 6], [6, 7, 8], [6, 8, 9, 8], [8, 9, 10, 9], [8, 9, 10, 9, 10], [8, 9, 10, 9, 10], [8, 10, 11, 10, 11]], OYEN = [0, 0, 1, 2, 4, 5, 6];
export const FONDO = 0.07, ALZA = 0.024; // de una grada a la siguiente, hacia atrás y hacia arriba
const JUNTOS = 0.064, ELLA = [0, 0.15, 0.24], curva = (x) => x * x * 0.22;

// Todos los que cantan y quien dirige. nivel: el de los personajes · cabe: 2 si caben todas las gradas, 1 si caben dos y 0 si solo una y más corta · falta: si el personaje de Nuria ocupa su sitio
// Devuelve { gente: [{ k, n, v, x, y, z, a, mira, tocado }], gradas: [{ t: qué plantilla, o: qué lleva en la cabeza, x, y, z, a, s: tamaño }], filas: cuántas gradas, hueco: { x, z, a, mira } del sitio de Nuria, ancho }
export function coro({ nivel = 3, cabe = 2, falta = true } = {}) {
  let [d, ...g] = CUANTOS[nivel]; g = g.slice(0, [1, 2, 4][cabe]); if (!cabe) { d = Math.min(d, 6); g = g.map((n) => Math.min(n, 6)); } const T = todos(), P = plantillas(), G = [], gradas = [], q = (8 - d) >> 1; let hueco = null, ancho = d * PASO;
  for (let i = q; i < 8 - q; i++) { const x = (i - 3.5) * PASO, p = { x, y: 0, z: curva(x), a: -x * 0.9, mira: ELLA }; if (i === MIO) { hueco = p; if (falta) continue; } G.push({ ...T.delante[i](i), ...p }); }
  const M = P.map((p, t) => t).filter((t) => !P[t].hombre), H3 = P.map((p, t) => t).filter((t) => P[t].hombre); let m = 0, h = 0, r = 5; const azar = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.forEach((n, j) => { ancho = Math.max(ancho, n * JUNTOS); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * JUNTOS + (azar() - 0.5) * 0.008, de = j >= g.length / 2 ? H3 : M, t = de === M ? M[(m++ * 2 + j * 4) % M.length] : H3[(h++ * 3 + j * 2) % H3.length]; gradas.push({ t, o: P[t].noel ? 'noel' : P[t].reno && azar() < 0.34 ? 'reno' : null, x, y: ALZA * (j + 1), z: -FONDO * (j + 1) + curva(x) * 0.5, a: -x * 0.8 + (azar() - 0.5) * 0.12, s: 0.97 + azar() * 0.06 }); } });
  G.push({ k: 'directora', n: ELENA, x: 0, y: 0, z: 0.225, a: PI, mira: [0, 0.18, 0], v: { ...DIRECTORA, f: { ...DIRECTORA.f, ropa: [['jersey_f', 0x1B1B20], ['traje_pant', 0x222228], ['botines', 0x17171B], alCuello(0), ...ADORNO.flor] } } });
  return { gente: G, gradas, filas: g.length, hueco, ancho };
}
// Los que se paran a escuchar, a los lados para no tapar
let oyentes = null;
export function publico(nivel, viste) {
  if (!oyentes) oyentes = unos(2810, 6, (f) => f.edad < 0.35 || f.edad > 0.95); const S = [[-0.36, 0.24], [0.35, 0.26], [-0.31, 0.32], [0.4, 0.17], [0.31, 0.35], [-0.41, 0.15]];
  return oyentes.slice(0, OYEN[nivel]).map((n, i) => { const v = vecino(n), [x, z] = S[i]; return { k: `o${i}`, n, v: viste(v, n), x, y: 0, z, a: Math.atan2(-x, -z), mira: [0, 0.15, 0.05], oye: 1 }; });
}
