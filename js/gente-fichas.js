// Catálogo de los personajes: pieles, pelo, telas, prendas y vecinos del pueblo. Sin dibujo.
import { pieza, viste } from './gente-cuerpo.js';

export const TONOS = { palida: [255, 251, 249], clara: [252, 240, 233], trigo: [240, 220, 206], morena: [212, 184, 164], tostada: [172, 138, 114], oscura: [116, 88, 72] };
export const PELOS = { negro: [34, 26, 24], castano: [74, 46, 32], claro: [128, 86, 54], rubio: [186, 152, 108], pelirrojo: [140, 62, 32], gris: [134, 130, 126], blanco: [214, 210, 204] };
export const OJOS = ['castanos', 'miel', 'verdes', 'verdeazules', 'azules', 'grises'];
// Cada peinado: las piezas que lleva y cuánto se pinta el cuero cabelludo por debajo
export const ESTILOS = {
  corto: [['corto'], 1], cepillo: [['cepillo'], 1], raya: [['short04'], 1], entradas: [['entradas'], 0], corona: [['corona'], 0], rapado: [[], 0.8], calvo: [[], 0],
  pixie: [['short03'], 1], permanente: [['permanente'], 1], melena: [['bob02'], 1], recta: [['bob01'], 1], larga: [['long01'], 1], coleta: [['ponytail01'], 1], trenza: [['braid01'], 1], mono: [['recogido', 'bola'], 1],
  alta: [['casco_alto', 'cola_alta'], 1], coletas: [['casco_lados', 'colas_lado'], 1], trenzas: [['casco_lados', 'trenzas'], 1], trenzalado: [['casco_raya', 'trenza_lado'], 1], coronatrenza: [['casco_raya', 'corona_trenza'], 1],
  monobajo: [['casco_raya', 'mono_bajo'], 1], monoalto: [['casco_alto', 'mono_alto'], 1], semi: [['semi', 'cola_semi', 'suelta_atras'], 1], rayamedio: [['raya_medio'], 1], ondas: [['ondas'], 1], rayalado: [['lado'], 1], flequillolargo: [['raya_medio', 'flequillo'], 1],
  bobondas: [['bob_ondas'], 1], bobrecto: [['bob_recto'], 1], garcon: [['bob_recto', 'flequillo'], 1], rizos: [['rizos'], 1],
};
export const DIBUJOS = ['liso', 'rayas', 'milrayas', 'vichy', 'lunares', 'flores', 'lana', 'marinera', 'topos', 'florones', 'gallo', 'leopardo', 'banda', 'bastones', 'calzon', 'brocado', 'casulla', 'orla'];
// Prendas que llevan varias piezas. Cada una: [pieza, color, color2, dibujo, brillo], donde 1 y 2 son los colores elegidos, 3 es el segundo si hay dibujo (y, si no, el primero) y 'd' es el dibujo
const CUERDA = 0xC2A56C, CAREY = 0x4A2412, ORO = 0xD9B45A, HOJA = 0x4E6B3A, SUELA = 0x2A1C14, t = (n, b) => [n, 1, 3, 'd', b], u = (n, b) => [n, 1, 0, 0, b], ROCIERA = [t('falda_volantes_talle'), t('falda_volantes')], HOMBROS = [t('cuerpo_hombros'), t('volante_hombros')];
export const CONJUNTOS = {
  traje_flamenca: [['flamenca_talle', 1, 2, 'd'], ['flamenca', 1, 2, 'd'], ['camiseta_f', 1, 2, 'd'], ['manga_volantes', 1, 2, 'd']],
  mantilla: [['peineta', CAREY, 0, 0, 0.5], ['mantilla', 1]], manton: [['manton', 1, 2, 'd'], ['fleco', 1]],
  cordobes: [['cordobes', 1], ['cinta', 2]], gafas_sol: [['gafas', 1, 0, 0, 0.5], ['cristales', 0x16181C, 0, 0, 0.95]],
  tunica: [['sayo', 1], ['tunica', 1], ['cingulo', CUERDA, 0xA88A52, 'milrayas']],
  // Vestidos
  vestido_tirantes: [t('cuerpo_tirantes'), t('falda_vuelo'), t('cinturilla')], vestido_vuelo: [t('cuerpo_ancho'), t('falda_vuelo'), t('cinturilla')], vestido_manga: [t('manga_larga'), t('falda_vuelo'), t('cinturilla')],
  vestido_camisero: [t('blusa_f'), t('falda_vuelo'), ['cinto_fino', 0x5A3A22], ['hebilla_fina', ORO, 0, 0, 0.7]], vestido_plisado: [t('cuerpo_ancho'), t('falda_plisada'), t('cinturilla')], vestido_playa: [t('cuerpo_tirantes'), t('falda_playa'), t('cinturilla')],
  vestido_ajustado: [t('cuerpo_ancho'), t('falda_lapiz')], vestido_punto: [t('cuello_alto'), t('falda_lapiz')], vestido_volantes: [...HOMBROS, ...ROCIERA], vestido_noche: [t('cuerpo_tirantes', 0.6), t('falda_noche', 0.6), t('cinturilla', 0.6)],
  vestido_gala: [t('cuerpo_hombros', 0.6), t('volante_hombros', 0.6), t('falda_noche', 0.6), t('cinturilla', 0.6)], novia: [u('manga_larga', 0.35), u('falda_novia', 0.35), u('cinturilla', 0.35)], novia_hombros: [u('cuerpo_hombros', 0.35), u('volante_hombros', 0.35), u('falda_novia', 0.35), u('cinturilla', 0.35)],
  flamenca_larga: [t('manga_larga'), ...ROCIERA], flamenca_hombros: [...HOMBROS, ...ROCIERA, ['cinturilla', 2]], pichi: [['manga_larga', 2], t('peto_pichi'), t('falda_vuelo'), t('cinturilla')],
  mono_ancho: [t('cuerpo_ancho'), t('ancho'), t('cinturilla')], mono_tirantes: [t('cuerpo_tirantes'), t('ancho'), t('cinturilla')], falda_rociera: ROCIERA, falda_raso: [t('falda_noche', 0.6)],
  // Abrigos
  abrigo_largo: [['abrigo', 1, 2, 'd'], ['abrigo_botones', 2]], gabardina_larga: [u('gabardina'), ['gabardina_botones', 0x4A3A28], ['gabardina_cinto', 1]], americana_f: [['blazer', 1, 2, 'd'], ['blazer_boton', 0x1A1A1E]],
  // Calzado
  bailarinas: [u('bailarina'), ['bailarina_suela', SUELA], ['bailarina_lazo', 2]], hebilla: [u('merceditas', 0.2), ['bailarina_suela', SUELA]], tacones: [u('salon', 0.5), ['salon_suela', 1]], tacon_flamenco: [u('flamenco', 0.4), ['flamenco_suela', SUELA]],
  sandalias: [u('sandalia'), ['sandalia_suela', 0xB98A5A]], sandalias_tacon: [u('sandalia_tacon', 0.6), ['sandalia_tacon_suela', 1]], alpargatas_cuna: [u('alpargata'), ['alpargata_suela', 0xCDB07A]], alpargatas: [u('esparto'), ['esparto_suela', 0xCDB07A]],
  botines: [u('botin', 0.3), ['botin_suela', SUELA]], botas: [u('bota_alta', 0.4), ['bota_alta_suela', SUELA]], camperas: [u('campera'), ['campera_suela', SUELA]],
  // Complementos
  corona_de_flores: [['corona_flores', 1], ['corona_flores2', 2], ['corona_hojas', HOJA]], flor_peinas: [['flor_alta', 1], ['peinecillos', 2, 0, 0, 0.5]], ramillete_pelo: [['ramillete', 1], ['ramillete2', 2], ['ramillete_hojas', HOJA]], tocado: [u('tocado', 0.4), ['tocado_plumas', 2]],
  pamela_cinta: [['pamela', 1, 0xB99F6E, 'milrayas'], ['cinta_lazo', 2]], paja_cinta: [['paja', 1, 0xB9975A, 'milrayas'], ['cinta', 2]], gorro_lana: [['gorro', 1], ['pompon', 2]], gafas_gato: [['gafas_gato', 1, 0, 0, 0.6]], gafas_grandes: [['gafas_grandes', 1, 0, 0, 0.6], ['cristales_grandes', 0x1E1A18, 0, 0, 0.95]],
  mantoncillo_flecos: [['mantoncillo', 1, 2, 'd'], ['mantoncillo_fleco', 1], ['broche', 2]], cinturon_fino: [u('cinto_fino', 0.2), ['hebilla_fina', ORO, 0, 0, 0.7]], cinturon_ancho: [u('cinto_ancho', 0.2), ['hebilla_ancha', ORO, 0, 0, 0.7]],
  reloj_pulsera: [u('reloj_correa', 0.2), ['reloj', 2, 0, 0, 0.7]], bolso_bandolera: [u('bandolera', 0.2), ['bandolera_correa', 1], ['bandolera_cierre', ORO, 0, 0, 0.7]], bolso_mano: [u('de_mano', 0.3), ['de_mano_cierre', ORO, 0, 0, 0.7]], cesta_mimbre: [['cesta', 1, 0x8A6A3A, 'milrayas']], gorro_noel: [], mochila: [['mochila', 1], ['mochila_correas', 2]],
  abanico: [['abanico', 1, 2, 'd'], ['abanico_varillas', CAREY, 0, 0, 0.4]],
  regia: [t('sayo'), t('tunica'), ['cingulo', ORO, 0x9A7420, 'milrayas', 0.4]], // la de los Reyes Magos y su séquito: de tela bordada
  habito: [['sayo', 1], ['tunica', 1], ['cingulo', 2]], // el de los nazarenos, con el cíngulo de su color
};
const SOMBREROS = /gorra|boina|fedora|cordobes|^gorro_|^pamela|^paja/, TAPAN = /^panuelo$|capirote/; // con esto no se ve el pelo
const FALDON = /^falda_/, META = /^(manga_larga|cuello_alto|camisa_m|jersey_f|camiseta_f|cuerpo_ancho)$/; // con falda, lo de arriba va remetido
// Debajo de un abrigo largo no cabe una falda ancha: va una recogida. Con uno abierto (la chaqueta larga de punto o la capa) se ve por delante, así que se cambia menos
const RECOGE = /^falda_(vuelo|plisada|playa)$/; // en casa, donde se sienta, la falda de vuelo va menos abierta: sentada quedaba tiesa
const VUELO = { falda_vuelo: 'falda_lapiz', falda_plisada: 'falda_lapiz', falda_playa: 'falda_larga' }, VOLANTES = { falda_volantes: 'falda_noche', flamenca: 'falda_noche', falda_novia: 'falda_noche', falda_volantes_talle: '', flamenca_talle: '' };
const ESTRECHA = { abrigo_largo: { ...VUELO, ...VOLANTES, falda_corta: 'falda_lapiz' }, capa: { ...VUELO, ...VOLANTES }, punto_largo: { ...VUELO, falda_corta: 'falda_tubo' } }; ESTRECHA.gabardina_larga = ESTRECHA.abrigo_largo;
const DENTRO = { blusa_f: 'blusa_dentro', jersey_f: 'manga_larga' }; // con falda, la blusa y el jersey van por dentro
const abre = (r) => (CONJUNTOS[r[0]] ? CONJUNTOS[r[0]].map((p) => [p[0], p[1] === 1 ? r[1] : p[1] === 2 ? (r[2] == null ? r[1] : r[2]) : p[1], p[2] === 2 || (p[2] === 3 && r[3]) ? r[2] : p[2] === 1 || p[2] === 3 ? r[1] : p[2] || null, p[3] === 'd' ? r[3] : p[3], p[4] || r[4]]) : [r]);
const hex = (h) => (Array.isArray(h) ? h : [(h >> 16) & 255, (h >> 8) & 255, h & 255]);
const q4 = (c, a = 255) => { const h = hex(c); return [h[0], h[1], h[2], a]; };

// Láminas de tela y pelo, en el orden que ocupan en la textura (las dos primeras son las máscaras de la cara y un gris liso)
const HOJAS = ['calzado', 'pelo_liso', 'pelo_rizo', 'varios', 'camisa_m', 'camiseta_m', 'chaqueta_m', 'jersey_m', 'vaquero_m', 'traje_chaq', 'traje_pant', 'peto', 'remetida', 'blusa_f', 'camiseta_f', 'vaquero_f', 'falda_tubo', 'falda_corta', 'falda_midi', 'falda_larga', 'pelo_short03', 'pelo_short04', 'pelo_bob01', 'pelo_bob02', 'pelo_long01', 'pelo_ponytail01', 'pelo_braid01', 'volantes', 'encaje', 'pelo_mechas', 'plisado'];
export const CAPAS = HOJAS.length + 2, capaDe = (n) => HOJAS.indexOf(n) + 2 || 1;

// ficha: { hombre, edad, peso, musculo, alto, pecho, ovalo, cara, tono, ojos, pelo: [estilo, color], barba, labios, cejas, ropa: [[prenda, color, color2, dibujo, brillo]] }
// Devuelve la malla (js/gente-cuerpo.js) y las láminas que necesita. No toca la gráfica: se puede hacer en segundo plano

export function arma(f) {
  const L = [], hojas = new Set(), pon = (n, tipo, c, c2, dib, brillo, extra) => {
    const p = pieza(n); if (!p) return; let gira = 0; if (dib === 'marinera') { dib = 'rayas'; gira = 1; } if (p.tipo !== 3 && p.tex) hojas.add(p.tex);
    L.push({ p, tipo: p.tipo, capa: p.tipo === 3 || p.tipo === 0 ? pielDe(f) : capaDe(p.tex), color: q4(c), color2: q4(c2 == null ? c : c2), dib: Math.max(0, typeof dib === 'string' ? DIBUJOS.indexOf(dib) : dib || 0), brillo: Math.round((brillo || 0) * 255), gira, ...extra });
  };
  const col = colorPelo(f), tono = tonoDe(f);
  const largo = f.ropa.map((r) => r[0]).find((r) => ESTRECHA[r]), cambia = ESTRECHA[largo] || {}, cerrado = /^(abrigo|gabardina)_/.test(largo || ''); // y bajo uno cerrado, tampoco la hebilla del cinturón
  const falda = f.ropa.some((r) => FALDON.test(r[0]) || (CONJUNTOS[r[0]] || []).some((p) => FALDON.test(p[0]))); for (const q of f.ropa) for (const r of abre(q)) if (cambia[r[0]] !== '' && !(cerrado && /^(cinto|hebilla)_/.test(r[0]))) pon((falda && DENTRO[r[0]]) || cambia[r[0]] || r[0], 1, r[1], r[2], r[3], r[4], falda && META.test(DENTRO[r[0]] || r[0]) ? { corta: 1.95 } : /^mono_/.test(q[0]) && /^cuerpo_/.test(r[0]) ? { corta: 0.7 } : f.casa && RECOGE.test(r[0]) ? { holgura: 0.6 } : null);
  const es = f.ropa.some((r) => TAPAN.test(r[0])) ? [[], 1] : ESTILOS[f.pelo[0]] || ESTILOS.calvo; const gorro = f.ropa.find((r) => SOMBREROS.test(r[0])); for (const x of es[0]) pon('pelo_' + x, 2, col, null, 0, 0, gorro ? { aplasta: /cordobes|fedora|noel/.test(gorro[0]) ? 7.7 : 7.92 } : null);
  const ce = col.map((x) => Math.round(x * 0.7 + 8)), nc = f.cejas || 0, pie = [228, 186, 164].map((x, i) => Math.round((x * tono[i]) / 255));
  pon('cejas', 4, ce, pie, 0, 0, { uv: cuadrante(pieza('cejas'), nc) }); if (f.hombre < 0.5) pon('pestanas', 2, [44, 32, 28], null, 0, 0, { uv: cuadrante(pieza('pestanas'), 3) });
  const no = f.ojos || 0; pon('ojos', 3, [255, 255, 255], null, 0, 0, { uv: ojo(pieza('ojos'), no) });
  if (L.some((q) => q.p.pie)) pon('pie', 0, tono, [0, 0, 0]); // el calzado abierto deja ver el pie
  const g = viste({ ...f, tacon: L.reduce((a, q) => Math.max(a, q.p.tac || 0), 0) }, L, { capa: pielDe(f), tono: q4(tono), pelo: q4(es[1] === 1 ? col.map((x) => x * 0.5) : col, Math.round(es[1] * 255)), barba: Math.round((f.barba || 0) * 255), labios: Math.round((f.labios || 0) * 255) });
  return { ...g, agarra: L.reduce((a, q) => q.p.mano || a, ''), piel: pielDe(f), hojas: [...hojas] };
}
const colorPelo = (f) => hex(typeof f.pelo[1] === 'string' ? PELOS[f.pelo[1]] : f.pelo[1]), tonoDe = (f) => TONOS[f.tono || 'clara'] || f.tono;
// Los colores con los que se ve de lejos: piel, pelo, lo de arriba, lo de abajo y el calzado; y si lleva falda y cuánto pelo
const MEZCLA = [0, 0.5, 0.38, 0.5, 0.18, 0.16, 0.45, 0.5, 0.26, 0.34, 0.5, 0.3, 0.25, 0.5, 0, 0.34, 0.24, 0.2], FUERA = /chaque|traje_chaq|rebeca|jersey|manton$|^capa$|abrigo|gabardina|americana_f|punto_largo|torera|plumas$|poncho/, ENTERO = /vestido|^flamenca|traje_flamenca|tunica|regia|habito|^novia|pichi/, ARRIBA = /blusa|camis|remetida|chaleco|tirantes|peto|cuerpo_|manga_larga|cuello_alto|^mono_/, ABAJO = /vaquero|traje_pant|corto_|calzon|falda|peto|^mono_|^ancho$|acampanado|pirata|mallas|bermudas/, GORRO = /gorra|boina|fedora|cordobes|panuelo$|capirote|mantilla|^pamela|^paja|^gorro_|^velo$/, CALZADO = /zapat|mocasin|bailarinas|hebilla|tacon|sandalias|alpargatas|botines|botas|camperas/, LARGA = /tunica|regia|habito|falda_(larga|rociera|raso)|vestido_(volantes|noche|gala|playa)|^novia|^flamenca|traje_flamenca/;
export function deLejos(f) {
  const c = (r) => { if (!r) return [150, 146, 138]; const a = hex(r[1]), b = r[2] == null ? a : hex(r[2]), k = r[3] ? MEZCLA[Math.max(0, DIBUJOS.indexOf(r[3] === 'marinera' ? 'rayas' : r[3]))] : 0; return a.map((x, i) => Math.round(x + (b[i] - x) * k)); };
  const de = (re) => f.ropa.filter((r) => re.test(r[0])), medias = de(/^medias$/)[0], en = de(ENTERO)[0], arr = de(FUERA)[0] || en || de(ARRIBA)[0], aba = en || de(ABAJO)[0], piel = [244, 208, 186].map((x, i) => Math.round((x * tonoDe(f)[i]) / 255));
  return { piel, pelo: /calvo/.test(f.pelo[0]) ? piel : colorPelo(f), arriba: arr && (arr[3] === 'banda' || arr[3] === 'bastones') ? hex(arr[1]) : c(arr), camiseta: arr ? (arr[3] === 'bastones' ? 1 : arr[3] === 'banda' ? 2 : 0) : 0, medias: medias ? hex(medias[1]) : null, abajo: c(aba), pies: c(de(CALZADO)[0]), falda: en || de(/falda/).length ? 1 : 0, larga: de(LARGA).length ? 1 : 0, melena: /melena|recta|larga|trenza|coleta|alta|semi|rayamedio|rayalado|ondas|bob|rizos/.test(f.pelo[0]) ? 1 : 0, gorro: de(GORRO)[0] ? c(de(GORRO)[0]) : null, capirote: de(/capirote/).length > 0, capa: de(/^capa$/).length > 0 };
}
const pielDe = (f) => (f.hombre > 0.5 ? 3 : 0) + ((f.edad == null ? 1 : f.edad) < 1.3 ? 0 : f.edad < 1.72 ? 1 : 2);
const memo = {};
function cuadrante(p, n) { const k = 'c' + n + p.uv.length; if (memo[k]) return memo[k]; const o = new Uint16Array(p.uv.length); for (let i = 0; i < o.length; i += 2) { o[i] = p.uv[i] / 2 + (n % 2) * 32767; o[i + 1] = p.uv[i + 1] / 2 + Math.floor(n / 2) * 32767; } return (memo[k] = o); }
function ojo(p, n) { const k = 'o' + n; if (memo[k]) return memo[k]; const o = new Uint16Array(p.uv.length); for (let i = 0; i < o.length; i += 2) { o[i] = ((646 + (n % 3) * 126 + (p.uv[i] / 65535) * 126) / 1024) * 65535; o[i + 1] = ((618 + Math.floor(n / 3) * 126 + (p.uv[i + 1] / 65535) * 126) / 1024) * 65535; } return (memo[k] = o); }
