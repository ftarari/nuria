// MODO DE PRUEBAS: para ver la app con el pueblo lleno, sin monedas ni requisitos. No es para Nuria: es de quitar y poner.
// Se entra tocando siete veces la versión en Ajustes > Acerca de NurIA, y se sale solo al cerrar la app.
// Mientras dura, el progreso, los pueblos y las monedas se leen y se guardan aparte (nuria.pruebas.…, en js/store.js): los de verdad no se tocan.
//
// Para quitarlo del todo: borrar este archivo y js/pruebas-pueblo.js, sus nombres en FILES (sw.js), su bloque de css/app.css y las líneas marcadas
// con PRUEBAS en js/pueblo-datos.js, js/main.js y js/store.js (ahí, get, set y del vuelven a usar P + k). Quedaría en el aparato lo guardado aparte, que no estorba.
import { h, tap, toast } from './ui.js';
import { dayKey } from './util.js';
import { enPruebas, olvidaPruebas } from './store.js';
import { N, NP, BUILD, STREETS, town, saveTown, newTown, removeTown, towns, normalize, setField, cells, canPlace, frontage, dims, capacity, population, sitioErmita } from './pueblo-datos.js';
import { NOMBRES, general } from './calidad.js';

const SESION = 'nuria.pruebas';
export const TAMANOS = [['Un pueblo grande', 8, 500], ['Un pueblo enorme', 14, 1500], ['Todo el terreno ocupado', 24, 4500]]; // parcelas por lado · edificios que salen, más o menos
// Los de sin cuadrícula (js/pruebas-pueblo.js). k: edificios que salen, más o menos · anillos: a cuántos metros del centro va cada ronda de calles · sem: con qué semilla sale todo
//   borde: parcelas de campo que se añaden alrededor · campo: huertas, olivares y demás · x: cuánto se corre el centro hacia el este, para que quepa el río
export const SIERRA = [
  { n: 'Un pueblo de la sierra', k: 650, anillos: [60, 103, 146], sem: 7, borde: 2, campo: 90, x: 20 },
  { n: 'Un pueblo grande de la sierra', k: 1450, anillos: [60, 102, 144, 186, 228], sem: 7, borde: 1, campo: 110, x: 22 },
];
const NOMBRE = 'Pueblo de pruebas';
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');

// ---- Entrar y salir. Se vuelve a cargar la app para que no quede en memoria nada del otro lado ----
export function entra() { try { if (!localStorage.getItem(SESION + '.personajes')) { const p = localStorage.getItem('nuria.personajes'); if (p) localStorage.setItem(SESION + '.personajes', p); } sessionStorage.setItem(SESION, '1'); } catch (e) { toast('Este navegador no deja guardar datos, así que no se puede.'); return; } location.reload(); }
export function sale(borra = false) { if (borra) olvidaPruebas(); try { sessionStorage.removeItem(SESION); } catch (e) {} history.replaceState(null, '', '#inicio'); location.reload(); }
// Siete toques seguidos en un sitio que no parece un botón
export function escondido(el, f) { let n = 0, t = 0; el.addEventListener('click', () => { const a = Date.now(); n = a - t < 900 ? n + 1 : 1; t = a; if (n >= 7) { n = 0; f(); } }); }

// ---- Un pueblo lleno de golpe: calles en cuadrícula, uno de cada edificio único, casas a la calle y campo y jardines por dentro ----
export function llena(lado, nombre) {
  const viejos = towns(); if (!newTown(nombre, 'normal', 'todo')) return 0; for (const v of viejos) removeTown(v.id);
  const p0 = Math.floor((NP - lado) / 2), land = {}; for (let y = p0; y < p0 + lado; y++) for (let x = p0; x < p0 + lado; x++) land[y * NP + x] = 0;
  const t = town(); Object.assign(t, { objs: [], st: {}, agua: [], via: [], rel: '', land }); normalize(t); setField(t, 'todo');
  const a = p0 * 6, e = a + lado * 6 - 1, c = N / 2, st = Object.fromEntries(STREETS.map((k) => [k, []])), clase = (k) => STREETS[k % STREETS.length], pon = (i, k) => { if (!puesta.has(i)) { puesta.add(i); st[k].push(i); } }, puesta = new Set();
  for (let y = c; y <= e; y += 9) for (const q of y === c ? [y] : [y, 2 * c - y]) if (q >= a) for (let x = a; x <= e; x++) pon(q * N + x, q === c ? 'carretera' : clase(Math.abs(q - c) / 9));
  for (let x = c; x <= e; x += 12) for (const q of x === c ? [x] : [x, 2 * c - x]) if (q >= a) for (let y = a; y <= e; y++) pon(y * N + q, clase(Math.abs(q - c) / 12));
  t.st = st; const m = cells(t);
  const prueba = (b, x, y) => { // la fachada, a la calle
    for (let k = 0, r0 = Math.floor(Math.random() * 4); k < 4; k++) { const r = (r0 + k) % 4; if (!canPlace(t, m, b, x, y, r, { street: true }).ok) continue; const [w, d] = dims(b, r); if (!b.free && b.id !== 'plaza' && !frontage(t, m, x, y, w, d)[r]) continue;
      t.objs.push({ b: b.id, x, y, r, v: Math.floor(Math.random() * 1000), d: dayKey(), c: 0 }); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) m[(y + j) * N + x + i] = t.objs.length; return true; } return false;
  };
  // Primero los que solo pueden ser uno o unos pocos, de mayor a menor y desde el centro
  const cerca = []; for (let y = a; y <= e; y++) for (let x = a; x <= e; x++) cerca.push([Math.hypot(x - c, y - c), x, y]); cerca.sort((p, q) => p[0] - q[0]);
  for (const b of BUILD.filter((k) => !k.street && !k.campo && (k.max || k.caras)).sort((p, q) => q.w * q.d - p.w * p.d)) for (const [, x, y] of cerca) if (prueba(b, x, y)) break;
  const de = (f) => BUILD.filter((b) => !b.street && !b.max && !b.caras && !b.libre && f(b)), casas = de((b) => b.cat === 'casas'), campo = de((b) => b.cat === 'campo'), jardin = de((b) => b.cat === 'jardin'), otros = de((b) => !['casas', 'campo', 'jardin'].includes(b.cat)), una = (l) => l[Math.floor(Math.random() * l.length)];
  for (let y = a; y <= e; y++) for (let x = a; x <= e; x++) {
    if (m[y * N + x]) continue;
    for (let k = 0; k < 7; k++) { const z = Math.random(); if (prueba(k > 4 ? una(jardin) : z < 0.62 ? una(casas) : z < 0.78 ? una(otros) : z < 0.9 ? una(campo) : una(jardin), x, y)) break; }
  }
  const s = sitioErmita(t); if (s) t.ermita = { ...s, d: dayKey(), c: 0 }; // si queda campo
  t.peak = capacity(t); saveTown(t); return t.objs.length;
}

// ---- Pantalla: Ajustes > Acerca de NurIA > siete toques en la versión ----
export function pantallaPruebas(w, { go, group, lrow }) {
  const nota = (t) => h('p', { class: 'note lnote' }, t), boton = (t, f, cls = 'btn') => { const b = h('button', { class: cls, type: 'button' }, t); tap(b, f, 400); return b; };
  if (!enPruebas) {
    w.append(h('div', { class: 'card' }, h('p', {}, 'Abre un pueblo aparte donde se puede construir de todo, sin gastar monedas ni esperar a tener vecinos. También puedes llenarlo de golpe, para ver cómo va la app con el pueblo grande.'), h('p', {}, 'Tus pueblos, tus monedas y tu progreso no se tocan. Al salir, o al cerrar la app, todo vuelve a estar como estaba.')), boton('Entrar en el modo de pruebas', entra)); return;
  }
  const t = town(), n = t.objs.length;
  const hace = (f) => { toast('Construyendo…', 9000); setTimeout(async () => { let k = 0; try { k = await f(); } catch (e) { toast('No se ha podido hacer.'); return; } toast(k ? `Hecho: ${num(k)} edificios.` : 'No queda sitio en este aparato.'); if (k) go('pueblo'); }, 120); };
  const llenar = ([titulo, lado, k]) => lrow({ title: titulo, sub: `Unos ${num(k)} edificios`, onTap: () => hace(() => llena(lado, NOMBRE)) });
  const delCampo = (q) => lrow({ title: q.n, sub: `Unos ${num(q.k)} edificios`, onTap: () => hace(() => import('./pruebas-pueblo.js').then((m) => m.puebla(q, NOMBRE))) });
  w.append(...group(null, lrow({ icon: 'pueblo', title: 'Ir al pueblo de pruebas', sub: `${num(n)} ${n === 1 ? 'edificio' : 'edificios'} y ${num(population(t))} vecinos`, onTap: () => go('pueblo') })),
    ...group('Sin cuadrícula, con casas a medida', ...SIERRA.map(delCampo)), ...group('En cuadrícula', ...TAMANOS.map(llenar)),
    ...group(null, lrow({ title: 'Empezar de cero', sub: 'Solo la primera casa', onTap: () => { const v = towns(); if (newTown(NOMBRE, 'normal', 'todo')) { for (const x of v) removeTown(x.id); go('pueblo'); } } })),
    nota('Al hacer uno se quita el que hubiera. Los de sin cuadrícula salen siempre iguales, así que sirven para comparar un aparato con otro. La franja de arriba dice con qué calidad se dibuja y cuántas imágenes por segundo da.'),
    boton('Salir del modo de pruebas', () => sale(), 'btn mt'), boton('Borrar el pueblo de pruebas y salir', () => sale(true), 'btn ghost mt'));
}

// ---- Franja de arriba: que se note siempre en qué lado se está, con la calidad y la fluidez de lo que se ve ----
export function cintaPruebas(go) {
  if (!enPruebas) return; const c = h('button', { class: 'pr-cinta', type: 'button' }); document.documentElement.classList.add('en-pruebas'); document.body.append(c); tap(c, () => go('ajustes/pruebas'), 400);
  let n = 0, t0 = performance.now(), img = 0; const cuenta = (t) => { n++; if (t - t0 > 1000) { img = Math.round((n * 1000) / (t - t0)); n = 0; t0 = t; pinta(); } requestAnimationFrame(cuenta); }; requestAnimationFrame(cuenta);
  function pinta() {
    const V = window.__cs || window.__pv, R = V && V.reg, ms = R && R.medido[R.n];
    c.textContent = R ? `Pruebas · ${general() == null ? 'por partes' : `${NOMBRES[R.n]}, ${R.n + 1} de ${NOMBRES.length}`} · ${img} img/s${ms ? ` · ${String(ms).replace('.', ',')} ms` : ''}` : 'Modo de pruebas · toca para salir';
  }
  pinta();
}
