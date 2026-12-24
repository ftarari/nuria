// Catálogo de los personajes: pieles, pelo, telas, prendas y vecinos del pueblo. Sin dibujo.
import { pieza, viste } from './gente-cuerpo.js';

export const TONOS = { palida: [255, 251, 249], clara: [252, 240, 233], trigo: [240, 220, 206], morena: [212, 184, 164], tostada: [172, 138, 114], oscura: [116, 88, 72] };
export const PELOS = { negro: [34, 26, 24], castano: [74, 46, 32], claro: [128, 86, 54], rubio: [186, 152, 108], pelirrojo: [140, 62, 32], gris: [134, 130, 126], blanco: [214, 210, 204] };
export const OJOS = ['castanos', 'miel', 'verdes', 'verdeazules', 'azules', 'grises'];
// Cada peinado: las piezas que lleva y cuánto se pinta el cuero cabelludo por debajo
export const ESTILOS = {
  corto: [['corto'], 1], cepillo: [['cepillo'], 1], raya: [['short04'], 1], entradas: [['entradas'], 0], corona: [['corona'], 0], rapado: [[], 0.8], calvo: [[], 0],
  pixie: [['short03'], 1], permanente: [['permanente'], 1], melena: [['bob02'], 1], recta: [['bob01'], 1], larga: [['long01'], 1], coleta: [['ponytail01'], 1], trenza: [['braid01'], 1], mono: [['recogido', 'bola'], 1],
};
export const DIBUJOS = ['liso', 'rayas', 'milrayas', 'vichy', 'lunares', 'flores', 'lana', 'marinera', 'banda', 'bastones', 'calzon'];
// Prendas que llevan varias piezas. Cada una: [pieza, color, color2, dibujo, brillo], donde 1 y 2 son los colores elegidos y 'd' el dibujo
const CUERDA = 0xC2A56C, CAREY = 0x4A2412;
export const CONJUNTOS = {
  traje_flamenca: [['flamenca_talle', 1, 2, 'd'], ['flamenca', 1, 2, 'd'], ['camiseta_f', 1, 2, 'd'], ['manga_volantes', 1, 2, 'd']],
  mantilla: [['peineta', CAREY, 0, 0, 0.5], ['mantilla', 1]], manton: [['manton', 1, 2, 'd'], ['fleco', 1]],
  cordobes: [['cordobes', 1], ['cinta', 2]], gafas_sol: [['gafas', 1, 0, 0, 0.5], ['cristales', 0x16181C, 0, 0, 0.95]],
  tunica: [['sayo', 1], ['tunica', 1], ['cingulo', CUERDA, 0xA88A52, 'milrayas']],
  habito: [['sayo', 1], ['tunica', 1], ['cingulo', 2]], // el de los nazarenos, con el cíngulo de su color
};
const SOMBREROS = /gorra|boina|fedora|cordobes/, TAPAN = /panuelo|capirote/; // con esto no se ve el pelo
const DENTRO = { blusa_f: 'blusa_dentro' }; // con falda de vuelo, la blusa va por dentro
const abre = (r) => (CONJUNTOS[r[0]] ? CONJUNTOS[r[0]].map((p) => [p[0], p[1] === 1 ? r[1] : p[1] === 2 ? (r[2] == null ? r[1] : r[2]) : p[1], p[2] === 2 ? r[2] : p[2] === 1 ? r[1] : p[2] || null, p[3] === 'd' ? r[3] : p[3], p[4] || r[4]]) : [r]);
const hex = (h) => (Array.isArray(h) ? h : [(h >> 16) & 255, (h >> 8) & 255, h & 255]);
const q4 = (c, a = 255) => { const h = hex(c); return [h[0], h[1], h[2], a]; };

// Láminas de tela y pelo, en el orden que ocupan en la textura (las dos primeras son las máscaras de la cara y un gris liso)
const HOJAS = ['calzado', 'pelo_liso', 'pelo_rizo', 'varios', 'camisa_m', 'camiseta_m', 'chaqueta_m', 'jersey_m', 'vaquero_m', 'traje_chaq', 'traje_pant', 'peto', 'remetida', 'blusa_f', 'camiseta_f', 'vaquero_f', 'falda_tubo', 'falda_corta', 'falda_midi', 'falda_larga', 'pelo_short03', 'pelo_short04', 'pelo_bob01', 'pelo_bob02', 'pelo_long01', 'pelo_ponytail01', 'pelo_braid01', 'volantes', 'encaje'];
export const CAPAS = HOJAS.length + 2, capaDe = (n) => HOJAS.indexOf(n) + 2 || 1;

// ficha: { hombre, edad, peso, musculo, alto, pecho, ovalo, cara, tono, ojos, pelo: [estilo, color], barba, labios, cejas, ropa: [[prenda, color, color2, dibujo, brillo]] }
// Devuelve la malla (js/gente-cuerpo.js) y las láminas que necesita. No toca la gráfica: se puede hacer en segundo plano

export function arma(f) {
  const L = [], hojas = new Set(), pon = (n, tipo, c, c2, dib, brillo, extra) => {
    const p = pieza(n); if (!p) return; let gira = 0; if (dib === 'marinera') { dib = 'rayas'; gira = 1; } if (p.tipo !== 3 && p.tex) hojas.add(p.tex);
    L.push({ p, tipo: p.tipo, capa: p.tipo === 3 ? pielDe(f) : capaDe(p.tex), color: q4(c), color2: q4(c2 == null ? c : c2), dib: Math.max(0, typeof dib === 'string' ? DIBUJOS.indexOf(dib) : dib || 0), brillo: Math.round((brillo || 0) * 255), gira, ...extra });
  };
  const col = colorPelo(f), tono = tonoDe(f);
  const falda = f.ropa.some((r) => /^falda_[^t]/.test(r[0])); for (const q of f.ropa) for (const r of abre(q)) pon((falda && DENTRO[r[0]]) || r[0], 1, r[1], r[2], r[3], r[4]);
  const es = f.ropa.some((r) => TAPAN.test(r[0])) ? [[], 1] : ESTILOS[f.pelo[0]] || ESTILOS.calvo; const gorro = f.ropa.find((r) => SOMBREROS.test(r[0])); for (const x of es[0]) pon('pelo_' + x, 2, col, null, 0, 0, gorro ? { aplasta: /cordobes|fedora/.test(gorro[0]) ? 7.7 : 7.92 } : null);
  const ce = col.map((x) => Math.round(x * 0.7 + 8)), nc = f.cejas || 0, pie = [228, 186, 164].map((x, i) => Math.round((x * tono[i]) / 255));
  pon('cejas', 4, ce, pie, 0, 0, { uv: cuadrante(pieza('cejas'), nc) }); if (f.hombre < 0.5) pon('pestanas', 2, [44, 32, 28], null, 0, 0, { uv: cuadrante(pieza('pestanas'), 3) });
  const no = f.ojos || 0; pon('ojos', 3, [255, 255, 255], null, 0, 0, { uv: ojo(pieza('ojos'), no) });
  const g = viste(f, L, { capa: pielDe(f), tono: q4(tono), pelo: q4(es[1] === 1 ? col.map((x) => x * 0.5) : col, Math.round(es[1] * 255)), barba: Math.round((f.barba || 0) * 255), labios: Math.round((f.labios || 0) * 255) });
  return { ...g, piel: pielDe(f), hojas: [...hojas] };
}
const colorPelo = (f) => hex(typeof f.pelo[1] === 'string' ? PELOS[f.pelo[1]] : f.pelo[1]), tonoDe = (f) => TONOS[f.tono || 'clara'] || f.tono;
// Los colores con los que se ve de lejos: piel, pelo, lo de arriba, lo de abajo y el calzado; y si lleva falda y cuánto pelo
const MEZCLA = [0, 0.5, 0.38, 0.5, 0.18, 0.16, 0.45, 0.5, 0.25, 0.5, 0], FUERA = /chaque|traje_chaq|rebeca|jersey|manton|^capa$/, ARRIBA = /blusa|camis|remetida|chaleco|tirantes|flamenca|tunica|habito|peto/, FALDA = /falda|flamenca|tunica|habito/, ABAJO = /vaquero|traje_pant|corto_|calzon|falda|flamenca|tunica|habito|peto/, GORRO = /gorra|boina|fedora|cordobes|panuelo|capirote|mantilla/;
export function deLejos(f) {
  const c = (r) => { if (!r) return [150, 146, 138]; const a = hex(r[1]), b = r[2] == null ? a : hex(r[2]), k = r[3] ? MEZCLA[Math.max(0, DIBUJOS.indexOf(r[3] === 'marinera' ? 'rayas' : r[3]))] : 0; return a.map((x, i) => Math.round(x + (b[i] - x) * k)); };
  const de = (re) => f.ropa.filter((r) => re.test(r[0])), medias = de(/^medias$/)[0], arr = de(FUERA)[0] || de(ARRIBA)[0], aba = de(ABAJO)[0], piel = [244, 208, 186].map((x, i) => Math.round((x * tonoDe(f)[i]) / 255));
  return { piel, pelo: /calvo/.test(f.pelo[0]) ? piel : colorPelo(f), arriba: arr && (arr[3] === 'banda' || arr[3] === 'bastones') ? hex(arr[1]) : c(arr), camiseta: arr ? (arr[3] === 'bastones' ? 1 : arr[3] === 'banda' ? 2 : 0) : 0, medias: medias ? hex(medias[1]) : null, abajo: c(aba), pies: c(de(/zapat|mocasin/)[0]), falda: de(FALDA).length ? 1 : 0, larga: de(/tunica|habito|falda_larga/).length ? 1 : 0, melena: /melena|recta|larga|trenza|coleta/.test(f.pelo[0]) ? 1 : 0, gorro: de(GORRO)[0] ? c(de(GORRO)[0]) : null, capirote: de(/capirote/).length > 0, capa: de(/^capa$/).length > 0 };
}
const pielDe = (f) => (f.hombre > 0.5 ? 3 : 0) + ((f.edad == null ? 1 : f.edad) < 1.3 ? 0 : f.edad < 1.72 ? 1 : 2);
const memo = {};
function cuadrante(p, n) { const k = 'c' + n + p.uv.length; if (memo[k]) return memo[k]; const o = new Uint16Array(p.uv.length); for (let i = 0; i < o.length; i += 2) { o[i] = p.uv[i] / 2 + (n % 2) * 32767; o[i + 1] = p.uv[i + 1] / 2 + Math.floor(n / 2) * 32767; } return (memo[k] = o); }
function ojo(p, n) { const k = 'o' + n; if (memo[k]) return memo[k]; const o = new Uint16Array(p.uv.length); for (let i = 0; i < o.length; i += 2) { o[i] = ((646 + (n % 3) * 126 + (p.uv[i] / 65535) * 126) / 1024) * 65535; o[i + 1] = ((618 + Math.floor(n / 3) * 126 + (p.uv[i + 1] / 65535) * 126) / 1024) * 65535; } return (memo[k] = o); }
