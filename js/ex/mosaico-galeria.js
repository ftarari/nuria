// Los dibujos del Mosaico escondido, para elegir cuál se hace: tres grupos, de más a menos fáciles, y dentro de cada uno todos los
// dibujos una vez, también de más a menos fácil. Los resueltos se ven con su nombre; los demás, no: solo su número.
// Se guardan en «mosaicos»: { 'f:betis:3': 1 } es que en los fáciles se ha resuelto el dibujo betis:3
import { h, tap, openSheet, hideSheet } from '../ui.js';
import { get, set } from '../store.js';
import { escalera, peldano } from '../niveles.js';
import { motivoSvg } from '../motivos.js';
import { dibujo, hayDibujos } from './mosaico-banco.js';
import { numeros } from './mosaico-lineas.js';

// n: casillas de lado · q: de los dibujos de ese tamaño, puestos de más a menos fácil, por dónde se busca (0, los primeros; 100, los últimos)
export const NIVELES = escalera({ n: 8, q: 0 }, `
  q+12 q+12 q+12 q+12 q+12         q+12 q+12 q+16 n=9,q=0 q+20          q+20 q+20 q+20 q+20 n=10,q=0         q+14 q+14 q+14 q+14 q+14     q+14 q+16 n=11,q=0 q+20 q+20
  q+20 q+20 q+20 n=12,q=0 q+20     q+20 q+20 q+20 q+20 n=13,q=0         q+25 q+25 q+25 q+25 n=14,q=0         q+25 q+25 q+25 q+25 n=15,q=0 q+25 q+25 q+25 q+25`);
export const ladoMos = (lv) => peldano(lv, NIVELES).n;
// El nivel que le toca a un dibujo elegido en la galería, para sus monedas: el de en medio de los de su tamaño
const nivelDe = (n) => { const l = NIVELES.flatMap((e, i) => (e.n === n ? [i + 1] : [])); return l[Math.floor(l.length / 2)]; };
// Clave, nombre, uno solo y tamaños. Los fáciles son los mismos que en el resto de la app: hasta el nivel 25 (esFacil, en js/util.js)
const GRUPOS = [['f', 'Fáciles', 'fácil', [8, 9, 10]], ['m', 'Medios', 'medio', [11, 12]], ['d', 'Difíciles', 'difícil', [13, 14, 15]]];
const grupoDe = (n) => GRUPOS.findIndex((g) => g[3].includes(n));
export const dificultad = (lv) => GRUPOS[grupoDe(ladoMos(lv))][2];

// Los dibujos de un grupo. Cada uno sale en un solo tamaño: los más sencillos, en el más pequeño, y los que más dan que pensar, en el mayor
const listas = [];
function lista(g) {
  if (listas[g]) return listas[g];
  const lados = GRUPOS[g][3], de = new Map();
  lados.forEach((n) => { for (let i = 0; i < hayDibujos(n); i++) { const d = dibujo(n, i); if (!de.has(d.id)) de.set(d.id, {}); de.get(d.id)[n] = { n, i, id: d.id, nom: d.nom, reto: numeros(d).reto }; } });
  const todos = [...de.values()].sort((a, b) => Object.values(a)[0].reto - Object.values(b)[0].reto), parte = todos.length / lados.length;
  return (listas[g] = todos.map((x, k) => x[lados[Math.floor(k / parte)]] || Object.values(x)[0]).sort((a, b) => a.n - b.n || a.reto - b.reto));
}
const corto = (t) => { const x = t.replace(/^(una?|un[oa]s|el|la) /, ''); return x[0].toUpperCase() + x.slice(1); }; // «una oveja», debajo de su dibujo, es «Oveja»
const ya = () => get('mosaicos', {});
const clave = (g, id) => `${GRUPOS[g][0]}:${id}`;
const van = (g, l = ya()) => Object.keys(l).filter((k) => k.startsWith(GRUPOS[g][0] + ':')).length;
const cuantos = GRUPOS.map(([, , , lados]) => new Set(lados.flatMap((n) => Array.from({ length: hayDibujos(n) }, (_, i) => dibujo(n, i).id))).size); // en cada grupo
// ¿Se ha resuelto ya este dibujo, en este tamaño o en otro de su grupo?
export const resuelto = (n, id) => !!ya()[clave(grupoDe(n), id)];
// Apunta un dibujo resuelto y devuelve cómo va su grupo
export function apunta(n, id) {
  const g = grupoDe(n), l = ya(), k = clave(g, id); if (!l[k]) set('mosaicos', { ...l, [k]: 1 });
  return { nuevo: !l[k], van: van(g), de: cuantos[g], grupo: GRUPOS[g][1].toLowerCase() };
}
const elegido = (d) => ({ n: d.n, i: d.i, lv: nivelDe(d.n) });
// El siguiente sin resolver después de este, en su grupo. null: están todos
export function siguiente(n, id) {
  const g = grupoDe(n), l = lista(g), j = l.findIndex((d) => d.id === id), s = ya(), d = [...l.slice(j + 1), ...l.slice(0, j + 1)].find((x) => !s[clave(g, x.id)]);
  return d ? elegido(d) : null;
}
export const total = () => ({ van: Object.keys(ya()).length, de: cuantos.reduce((a, b) => a + b) });

// La pantalla. pager: las pestañas de js/main.js. monedas(lv): lo que se puede ganar. empieza({ n, i, lv }): a jugar
export function pinta(w, { pager, monedas, empieza }) {
  const s = ya();
  pager(w, GRUPOS.map(([, nombre, , lados], g) => [nombre, (pag) => {
    lados.forEach((n) => {
      const l = lista(g).filter((d) => d.n === n); if (!l.length) return;
      pag.append(h('h3', { class: 'mg-lado' }, `${n} × ${n}`, h('small', {}, monedas(nivelDe(n)))), h('div', { class: 'mg-dibs' }, ...l.map((d) => {
        const hecho = !!s[clave(g, d.id)], num = lista(g).indexOf(d) + 1, b = h('button', { class: 'mg-dib' + (hecho ? ' hecho' : ''), type: 'button', 'aria-label': hecho ? `${num}, ${d.nom}, resuelto` : `Dibujo ${num}, sin resolver`, html: hecho ? motivoSvg(d.id) : '' }, h('span', {}, hecho ? corto(d.nom) : String(num)));
        tap(b, () => (hecho ? enGrande(d, empieza) : empieza(elegido(d))), 100); return b;
      })));
    });
  }, `${van(g, s)}/${cuantos[g]}`]), 'mosaico');
}
// Uno ya resuelto se puede ver en grande y volver a hacer
function enGrande(d, empieza) {
  const otra = h('button', { class: 'btn', type: 'button' }, 'Hacerlo otra vez'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cerrar');
  tap(otra, () => { hideSheet(); empieza(elegido(d)); }); tap(no, hideSheet);
  openSheet(h('div', { class: 'in mg-ver' }, h('h3', {}, corto(d.nom)), h('div', { class: 'mg-gran', html: motivoSvg(d.id) }), otra, no));
}
