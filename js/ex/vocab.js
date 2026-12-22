// De dónde salen las palabras que proponen los juegos de palabras.
// Lo que se escribe vale siempre que sea una palabra, haya temática o no.
//  · Con una temática elegida, solo las suyas: las corrientes, su jerga, sus nombres propios y las del diccionario relacionadas.
//  · En automático, de todas partes: el diccionario corriente y todas las temáticas, según los gustos de Ajustes (mix).
import { shuffle, uniqBy, weighted } from '../util.js';
import { plain } from '../content.js';

// Cómo se nombra lo que es de cada tema
export const NAME_OF = { guadalcanal: 'de Guadalcanal y su entorno', semanasanta: 'de la Semana Santa', betis: 'del Betis', pintura: 'de la pintura', cine: 'del cine', musica: 'de la música' };
export const THEME_WORD = { guadalcanal: 'del pueblo y la sierra', semanasanta: 'de la Semana Santa', betis: 'del fútbol', pintura: 'de la pintura', cine: 'del cine', musica: 'de la música' };

// Palabras sin tildes que cumplen f, con su definición si la tienen
export const bank = (src, f = () => true) => uniqBy(src.map((o) => ({ w: plain(o.w), shown: o.w, d: o.d || null })).filter((o) => /^[a-zñ]+$/.test(o.w) && f(o)), (o) => o.w);
export function catWords(C, f) {
  // Sin países ni ciudades: son nombres propios
  return bank((C.lang.categories || []).flatMap((c) => c.words.filter((w) => w[0] === w[0].toLowerCase()).map((w) => ({ w, d: c.hint || c.name }))), f);
}
// Las de un tema, en cuatro bolsas: corrientes, jerga, nombres propios y otras del diccionario (sin definición)
export function pools(C, theme, f) {
  const seen = new Set();
  return [C.words(theme), C.terms(theme), C.names(theme), C.related(theme)].map((src, i) => {
    const l = bank(src, (o) => !seen.has(o.w) && f(o));
    l.forEach((o) => { seen.add(o.w); o.proper = i === 2; });
    return l;
  });
}
// n palabras distintas al azar. share: peso de cada bolsa; general: parte del diccionario corriente en automático.
// Cada una lleva en from el tema del que ha salido (null si es corriente)
export function drawWords(C, { theme, mix = [] }, n, f, { share = [4, 4, 1, 4], general = 0.35 } = {}) {
  const cache = new Map(), used = new Set(), out = [];
  const bags = (t) => { if (!cache.has(t)) cache.set(t, (t ? pools(C, t, f) : [catWords(C, f)]).map(shuffle)); return cache.get(t); };
  for (let k = 0; k < n * 15 + 30 && out.length < n; k++) {
    const t = theme || (mix.length && Math.random() >= general ? weighted(mix, ([, w]) => w)[0] : null);
    const ls = bags(t).map((l, i) => [l, t ? share[i] : 1]).filter(([l, w]) => l.length && w > 0);
    if (!ls.length) continue;
    const o = weighted(ls, ([, w]) => w)[0].pop();
    if (!used.has(o.w)) { used.add(o.w); out.push({ ...o, from: t }); }
  }
  return out;
}
