// Imágenes para los juegos que se miran despacio: las diferencias, el puzle y colorear por números.
// Salen de tres sitios:
//   · escenas dibujadas para NurIA (js/escenas/), que no necesitan conexión ni pesan;
//   · cuadros retocados (paquete «cuadros», tools/retoques.py), que van con la aplicación;
//   · las fotos y cuadros de los temas, pero solo los vistosos: una lista elegida y, al cargarlos, se mira además que no
//     sean oscuros ni grises.
import ESCENAS from './escenas/indice.js';
import { C, soloSuyas } from './content.js';
import { get, set } from './store.js';
import { shuffle } from './util.js';
import * as mio from './mio.js';

// Cuadros y fotos con luz y color. Los demás de cada tema no salen en el puzle ni para colorear.
const VISTOSAS = {
  guadalcanal: ['gua-f-(?!06|11|12|15|29|30|39|41|42|43|44)'],
  semanasanta: ['ss-t-', 'ss-i-(00|01|02|03|04|05|13|14|15|16|18)'],
  betis: ['bet-l-'],
  pintura: ['pin-Q(1133420|3825327|2735507|3035829|6065609|58336269|58371092|6043567|16549709|4892369|151047|549847|2293953|488825|2551625|1217187|2426058|2378567|3531531|61588|15008032|1115613|1759759|19660427|3902309|5977784|965822|1796098|2632688|930137|1720631|2715353|1206860|794077|2528177|185255|951105|2344505|2360329|254923|2030685|328079|1473546|2274267|6119366|2016193)$'],
  cine: ['cin-(?!fg-|a-(?!chaplin))'], // ni los fotogramas en blanco y negro ni las fotos de artistas
  musica: ['mus-c-(02|03|06|07|08|16|17|19|22|23|28|31|32|35|36)-', 'mus-l-'],
};
// También valen las que el propio paquete marca (vistosa): están miradas una a una, así que al cargarlas no se mide la luz
const vistosa = (it) => !!it.vistosa || (VISTOSAS[it.theme] || []).some((r) => new RegExp('^' + r).test(it.id));

const deEscena = (e) => ({ id: 'esc-' + e.id, theme: e.theme, label: e.label, esc: e });
const deCuadro = (c) => ({ id: 'cua-' + c.id, theme: c.theme, label: c.label, caption: c.caption, img: c.img, cua: c });
const cuadros = () => { const p = C.db.packs.cuadros; return (p && p.cuadros) || []; };
// Las que van con la aplicación: escenas y cuadros retocados (theme vacío: de todos los temas)
export const propias = (theme) => [...ESCENAS.map(deEscena), ...cuadros().map(deCuadro)].filter((x) => !theme || x.theme === theme);
export const lamina = (id) => propias().find((x) => x.id === id) || C.byId(id);

// Láminas de un tema por las que ir probando, en orden: primero las no vistas hace poco. propia: probabilidad de que la
// primera sea de las nuestras. La última siempre es una escena, que se puede pintar sin conexión.
export function candidatas(theme, recent, { propia = .35, n = 5 } = {}) {
  if (mio.elegida()) return [mio.elegida()]; // la foto con la que ha dicho que quiere jugar
  if (theme === 'mio') return deLoMio(recent, n);
  const luz = get('luz', {}), nuevas = (l) => { const f = l.filter((x) => !recent.has(x.id)); return shuffle(f.length ? f : l); };
  const suyas = C.img(theme, (x) => x.suya), solo = soloSuyas(theme);
  const b = nuevas([...conLuz(suyas), ...C.img(theme, (x) => !x.suya && vistosa(x) && luz[x.id] !== 0)]), a = solo && b.length ? [] : nuevas(propias(theme));
  const out = a.length && (Math.random() < propia || !b.length) ? [a[0], ...b.slice(0, n - 1)] : [...b.slice(0, n), a[0]];
  const esc = nuevas(ESCENAS.filter((e) => !theme || e.theme === theme).map(deEscena))[0] || deEscena(ESCENAS[0]);
  return [...new Set([...out.filter(Boolean), esc].map((x) => x.id))];
}

// De las fotos de Nuria, mejor las que tienen luz y color, mientras haya unas cuantas
const conLuz = (l) => { const a = l.filter((x) => x.luz); return a.length >= 4 ? a : l; };
function deLoMio(recent, n) {
  const b = conLuz(C.img('mio')), f = b.filter((x) => !recent.has(x.id));
  return shuffle(f.length ? f : b).slice(0, n).map((x) => x.id);
}
// ¿Se puede seguir la partida a medias g? No, si ahora se ha pedido otra temática u otra foto, o si su foto ya no está
export const sePuedeSeguir = (g, pinned) => (!pinned || g.theme === pinned) && (!mio.elegida() || g.pic === mio.elegida()) && (!String(g.pic).startsWith('mio-') || !!C.byId(g.pic));

// ---- Dibujo de las escenas ----
const mods = {};
export async function trazo(e) {
  const m = await (mods[e.file] || (mods[e.file] = import(`./escenas/${e.file}.js`)));
  return m.default.find((x) => x.id === e.id);
}
// d: la escena; o: las piezas que cambian; lado: letra que distingue los degradados de dos dibujos en la misma página
export function svgDe(d, o = {}, lado = '') {
  let s = d.draw((k, v) => (k in o ? o[k] : v));
  if (lado) s = s.replace(/(\bid=")([\w-]+)"/g, `$1$2-${lado}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${lado})`).replace(/(href="#)([\w-]+)"/g, `$1$2-${lado}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.W} ${d.H}" width="100%" height="100%" aria-hidden="true">${s}</svg>`;
}

// ---- Cargar ----
export function carga(urls, ms = 9000) {
  return new Promise((ok, mal) => {
    const l = [].concat(urls).filter(Boolean); let k = 0, t = 0;
    const fin = (f, x) => { clearTimeout(t); f(x); };
    const otra = () => {
      if (k >= l.length) { fin(mal, new Error('sin imagen')); return; }
      const im = new Image(), u = l[k++];
      if (/^https?:/.test(u)) { im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer'; }
      im.onload = () => fin(ok, im); im.onerror = otra; im.src = u;
    };
    t = setTimeout(() => { k = l.length; mal(new Error('tiempo')); }, ms);
    otra();
  });
}
// ¿Es luminosa y tiene color? Se mira en pequeño: claridad media, parte casi negra, viveza y si hay colores distintos
// (muchos cuadros antiguos son claros pero enteros de un solo tono pardo)
export function clara(im) {
  const c = document.createElement('canvas'); c.width = c.height = 40;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 40, 40);
  const d = x.getImageData(0, 0, 40, 40).data, n = d.length / 4, S = [0, 0, 0, 0]; let L = 0, neg = 0, viv = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], l = .3 * r + .59 * g + .11 * b, u = r - g, v = (r + g) / 2 - b;
    L += l; if (l < 48) neg++; viv += Math.max(r, g, b) - Math.min(r, g, b); S[0] += u; S[1] += v; S[2] += u * u; S[3] += v * v;
  }
  const tonos = Math.sqrt((S[2] + S[3]) / n - (S[0] / n) ** 2 - (S[1] / n) ** 2);
  return L / n > 90 && neg / n < .27 && viv / n > 22 && tonos > 18;
}
// Lámina lista para usar: { it, im, W, H }. im se puede dibujar en un lienzo y leer.
export async function abre(id) {
  const it = lamina(id);
  if (it.esc) {
    const d = await trazo(it.esc), k = 1.5;
    const u = URL.createObjectURL(new Blob([svgDe(d).replace('width="100%" height="100%"', `width="${d.W * k}" height="${d.H * k}"`)], { type: 'image/svg+xml' }));
    try { const im = await carga(u); await (im.decode ? im.decode().catch(() => {}) : 0); return { it, im, W: d.W, H: d.H, url: u }; }
    catch (e) { URL.revokeObjectURL(u); throw e; }
  }
  const im = await carga([it.img, it.orig]);
  const suya = !!it.suya; // las suyas valen todas, y sin recortar el borde
  if (!it.cua && !suya && !it.vistosa) {
    const ok = clara(im), luz = get('luz', {}); // falla si la imagen no se deja leer: se prueba otra
    if (luz[it.id] !== +ok) { luz[it.id] = +ok; set('luz', luz); }
    if (!ok) throw new Error('demasiado oscura');
  }
  return { it, im, W: im.naturalWidth, H: im.naturalHeight, url: im.src, m: it.cua || suya ? 0 : .022 };
}
// Pinta la lámina L llenando w × h desde el centro. A las fotos se les quita un borde mínimo (m), donde suele asomar el marco.
export function cubre(x, L, w, h) {
  const m = L.m || 0, W = L.im.naturalWidth || L.W, H = L.im.naturalHeight || L.H, k = Math.min(W * (1 - 2 * m) / w, H * (1 - 2 * m) / h);
  x.imageSmoothingQuality = 'high'; x.drawImage(L.im, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k, 0, 0, w, h);
}
// La primera que se pueda abrir
export async function primera(ids) {
  for (const id of ids) { try { return await abre(id); } catch (e) { /* la siguiente */ } }
  return abre('esc-' + ESCENAS[0].id);
}
// Al acabar, un cuadro o una foto se enseñan con su nombre; una escena ya se ha visto entera
export const ficha = (it) => (it.esc ? null : it);
