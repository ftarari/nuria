// Los encargos en pantalla: el botón «Encargos», la tarjeta de cada vecino, las gracias y el despacho de la alcaldesa.
// Las reglas y lo que se guarda están en encargos.js; las señales sobre los vecinos las pone gente-tarjeta.js.
import { h, tap, toast, ICON } from './ui.js';
import { get, set } from './store.js';
import { esc } from './util.js';
import { town, byId, population } from './pueblo-datos.js';
import { COIN, num, coinsTxt } from './monedas.js';
import { mueble } from './casa-datos.js';
import { SENAL } from './gente-tarjeta.js';
import { coinRain, pop } from './anim.js';
import { efecto } from './efectos.js';
import { exercise } from './engine.js';
import { VECINOS } from './encargos-datos.js';
import * as E from './encargos.js';

const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  baston: trazo('<path d="M7 21 15.600 6.200"/><circle cx="16.700" cy="4.500" r="2"/><path d="M13.600 9.600c2 .5 3.200 1.800 3 3.900M16.600 13.500v3"/>'),
  jugar: trazo('<path d="M8 5.500v13l10.500-6.500z"/>'), obra: trazo('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M12 12v5M9.500 14.500h5"/>'),
  otro: trazo('<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>'), casa: trazo('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/>'),
  medalla: trazo('<path d="M8.500 3 12 9.500 15.500 3"/><circle cx="12" cy="15" r="5.500"/><path d="m12 12.200.9 1.800 2 .3-1.500 1.400.4 2-1.800-1-1.800 1 .4-2-1.500-1.400 2-.3z"/>'),
};
// Retrato de un vecino: un trozo de icons/vecinos.webp, con cinco por fila
const sitioFoto = (q) => `background-position:${(q % 5) * 25}% ${Math.floor(q / 5) * 50}%`;
export const foto = (q, cls = '', ...dentro) => { const f = h('span', { class: 'en-foto' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, ...dentro); f.setAttribute('style', sitioFoto(q)); return f; };
const premio = (e, mas = '') => h('p', { class: 'en-premio' }, h('span', { html: `${COIN}<b>${mas}${coinsTxt(e.m)}</b>` }), e.r && mueble[e.r[0]] ? h('span', { html: `${I.casa}<b>${esc(mueble[e.r[0]].n)}</b>` }) : null);
const uno = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// ---------------- Al jugar ----------------
// Desde dónde se ha ido a jugar un encargo, para volver al mismo sitio: { i, pie: { x, z, giro } o null }
let vuelta = null;
export const olvidaVuelta = () => { vuelta = null; };
const banda = (q, tit, sub) => h('div', { class: 'en-banda' }, foto(q), h('span', {}, h('b', {}, tit), h('small', {}, sub)));
// Antes de empezar un juego que ha pedido alguien
export function bandaJuego(id) { const e = E.pedido(id); return e ? banda(E.deQue(e).q, `Encargo de ${E.vecinoDe(e).n}`, E.texto(e, 't')) : null; }
// En el resultado: si con esta partida se ha cumplido, o si todavía no. Devuelve { hecho, html } o null
export function resultadoJuego(id, gana) {
  const e = gana ? E.jugado(id) : E.pedido(id); if (!e) return null; const n = E.vecinoDe(e).n;
  return { hecho: gana, html: banda(E.deQue(e).q, gana ? `Encargo de ${n}: ¡hecho!` : `El encargo de ${n} sigue en pie`, gana ? 'Te espera en el pueblo para darte las gracias.' : 'No hay prisa. Prueba otra vez cuando quieras.').outerHTML };
}
// Para la tarjeta del pueblo en Inicio
export function resumen(t) { const s = t.encargos, l = s && Array.isArray(s.l) ? s.l : [], g = l.filter((e) => e.e === 2).length, n = l.length - g; return g ? '¡Gracias, alcaldesa!' : n ? uno(n, 'encargo', 'encargos') : ''; }

// ---------------- En el pueblo ----------------
// pv: lo que presta la pantalla del pueblo: { root, tarjeta, abre: openTray, cierra: closeTray, cabeza: head, boton: act, coloca(id, sitio), calles(tipo), terreno(), catalogo(cat), pasea(en), deja(): deja el paseo,
//   cabecera(pulso), juega(id), vista(), modo(), fondo(): lo que tapan por abajo los botones del pueblo, aPie(): { x, z, giro } o null }
export function crearDespacho(pv) {
  const { root, tarjeta } = pv, chip = h('button', { class: 'en-chip', type: 'button', hidden: true }); root.append(chip); tap(chip, () => abreDespacho(), 200);
  let cerrado = false, espera = 0, sube = null, dibujado = '';
  const ve = (fn) => { const v = pv.vista(); return v && fn(v); }, suelta = (q) => ve((v) => v.retiene && v.retiene(q, 0));
  // Una tarjeta abajo, con quien habla. Desde arriba, la vista sube para que no lo tape
  const alto = (px) => { if (!pv.aPie() && !pv.modo()) ve((v) => v.setInset(px || pv.fondo())); };
  function muestra({ fin = () => {}, acciones, ...o }) {
    tarjeta.abre({ ...o, seg: 0, cls: 'en-t' + (o.cls ? ' ' + o.cls : ''), fin: () => { alto(0); fin(); }, acciones: acciones.map(([a, b, f, c]) => [a, b, () => { alto(0); f(); }, c]) });
    const e = root.querySelector('.en-t'); if (e) alto(e.offsetHeight + 12);
  }
  const luego = (fn, ms) => { clearTimeout(espera); espera = setTimeout(() => { if (!cerrado) fn(); }, ms); };

  // El botón de arriba y las señales sobre los vecinos, según lo que haya ahora
  function refresca(fuerza = false) {
    const t = E.alDia(), l = E.estado(t).l, clave = t.id + l.map((e) => e.i + e.e).join(); chip.hidden = !!pv.modo() || !E.llegados(t); root.classList.toggle('con-en', !chip.hidden);
    if (clave !== dibujado || fuerza) {
      const nuevo = dibujado && l.some((e) => e.e === 0 && !dibujado.includes(e.i)); dibujado = clave;
      chip.replaceChildren(l.length ? h('span', { class: 'en-caras' }, ...[...l].sort((a, b) => (b.e === 2) - (a.e === 2)).slice(0, 4).map((e) => foto(E.deQue(e).q, '', h('i', { class: ['nuevo', 'sigue', 'gracias'][e.e], html: SENAL[['nuevo', 'sigue', 'gracias'][e.e]] })))) : h('i', { class: 'en-ic', html: I.baston }), h('b', {}, l.length ? 'Encargos' : 'Despacho'));
      chip.setAttribute('aria-label', `Despacho de la alcaldesa. ${l.length ? uno(l.length, 'encargo', 'encargos') : 'Sin encargos ahora'}`);
      ve((v) => v.avisos && v.avisos(E.avisos(t))); if (nuevo && !chip.hidden) pop(chip, { to: 1.08, ms: 380 });
    }
    return t;
  }

  // ---------- la tarjeta de un encargo ----------
  // Lo que cuesta, o a qué se juega, en una línea pequeña
  function detalle(t, e) {
    const x = E.deQue(e); if (x.juega) return `Juego: ${exercise(x.juega).name}`;
    const p = E.progreso(t, e), c = E.coste(t, x); return [p.hay ? `Llevas ${p.hay} de ${p.de}` : '', isFinite(c) ? `Cuesta ${!x.pon ? 'unas ' : x.pon.length > 1 ? 'desde ' : ''}${coinsTxt(c)}` : '', c > t.plata ? `te faltan ${num(c - t.plata)}` : ''].filter(Boolean).join(' · ');
  }
  function abre(e) {
    if (e.e === 2) { gracias(e); return; }
    const x = E.deQue(e), v = VECINOS[x.q]; E.lee(e.i); const t = refresca(); ve((w) => w.retiene && w.retiene(x.q, 600));
    muestra({ nombre: `${v.n} · ${v.de}`, texto: E.texto(e, 'p'), foto: foto(x.q, 'g'), mas: h('div', {}, premio(e), h('small', {}, detalle(t, e))), fin: () => suelta(x.q),
      acciones: [[x.juega ? I.jugar : I.obra, x.juega ? 'Jugar' : 'Lo hago ahora', () => { suelta(x.q); hazlo(e); }, 1], ['', 'Más tarde', () => suelta(x.q)]] });
  }
  function hazlo(e) {
    const x = E.deQue(e); if (x.juega) { vuelta = { i: e.i, pie: pv.aPie() }; pv.juega(x.juega); return; }
    pv.deja(); ve((v) => v.aparta && v.aparta(8)); if (x.tierra) { pv.terreno(); return; }
    const t = town(), p = x.calle ? x.calle.map((k) => byId[k]).find((b) => b.need <= population(t) || t.open.includes(b.id)) : E.propuesta(t, e); if (!p) { toast('Ahora mismo no se puede construir.'); return; }
    if (x.calle) pv.calles(p.id); else if (x.pon.includes('casa')) pv.catalogo('casas'); else pv.coloca(p.b, p.x == null ? null : p);
  }
  // Lo da el vecino en el momento: aquí es cuando se cobra
  function gracias(e) {
    const x = E.deQue(e), v = VECINOS[x.q], txt = E.texto(e, 'g'), c = E.cobra(e.i); if (!c) return; if (c.sube) sube = c.sube;
    pv.cabecera(true); refresca(); ve((w) => w.retiene && w.retiene(x.q, 600)); const p = premio(e, '+');
    const sigue = () => { suelta(x.q); siguiente(450); };
    muestra({ nombre: `Gracias de ${v.n}`, texto: txt, foto: foto(x.q, 'g'), cls: 'gracias', mas: h('div', {}, p, e.r ? h('small', {}, 'Lo tienes en el trastero de tu casa.') : null), fin: sigue, acciones: [[SENAL.gracias, '¡De nada!', sigue, 1]] });
    coinRain(p, 3); efecto('bien');
  }
  function asciende(r) {
    sube = null; const d = r.don && mueble[r.don]; efecto('final');
    muestra({ nombre: r.name, texto: `Con ${r.desde} encargos atendidos, así te llaman ya en el pueblo.`, foto: h('span', { class: 'en-foto g en-med', html: I.medalla }), cls: 'gracias', mas: d ? h('div', {}, h('p', { class: 'en-premio' }, h('span', { html: `${I.casa}<b>${esc(d.n)}</b>` })), h('small', {}, 'Un regalo de todos. Lo tienes en el trastero de tu casa, para colgarlo donde quieras.')) : null, fin: () => siguiente(450), acciones: [[I.medalla, '¡Qué honor!', () => siguiente(450), 1]] });
  }
  // Lo que esté pendiente: un nombramiento, u otro vecino que quiera dar las gracias. Espera a que no haya nada abierto
  function siguiente(ms = 500) { luego(() => { if (pv.modo() || tarjeta.abierta) return; if (sube) { asciende(sube); return; } const e = E.cumplidos(town())[0]; if (e) gracias(e); }, ms); }

  // ---------- el despacho ----------
  function fila(t, e) {
    const x = E.deQue(e), v = VECINOS[x.q], b = h('button', { class: 'en-fila' + (e.e === 2 ? ' lista' : ''), type: 'button' }, foto(x.q, '', h('i', { class: ['nuevo', 'sigue', 'gracias'][e.e], html: SENAL[['nuevo', 'sigue', 'gracias'][e.e]] })), h('span', {}, h('b', {}, E.texto(e, 't')), h('small', {}, `${v.n} · ${e.e === 2 ? 'quiere darte las gracias' : detalle(t, e)}`), premio(e)));
    tap(b, () => { pv.cierra(); visita(e); }, 250); if (e.e === 2 || !E.quedanHoy(t)) return h('div', { class: 'en-row' }, b);
    const c = h('button', { class: 'pv-x', type: 'button', 'aria-label': `Cambiar el encargo de ${v.n} por otro`, title: 'Cambiar por otro', html: I.otro }); tap(c, () => { const n = E.cambia(e.i); if (!n) { toast('Ahora mismo no hay otro encargo por el que cambiarlo.'); return; } abreDespacho(); }, 300);
    return h('div', { class: 'en-row' }, b, c);
  }
  // Busca al vecino en el pueblo y, ya a su lado, abre su tarjeta
  function visita(e) { const q = E.deQue(e).q; ve((v) => { if (v.retiene) v.retiene(q, 30); if (v.sigue) v.sigue('#' + q); }); luego(() => { const f = E.delVecino(town(), q); if (f && !pv.modo()) abre(f); }, 550); }
  function abreDespacho() {
    const t = E.alDia(), s = E.estado(t), r = E.rango(s.hechos), cuantos = E.llegados(t), quien = h('p', { class: 'en-quien', 'aria-live': 'polite' }, 'Toca a un vecino para saber quién es.'), caras = h('div', { class: 'en-vecinos' });
    VECINOS.forEach((v, q) => {
      const n = s.por[q] || 0, aqui = q < cuantos, b = h('button', { type: 'button', class: !aqui ? 'falta' : n ? '' : 'sin', 'aria-label': aqui ? `${v.n}, ${v.de}` : 'Un vecino que aún no ha llegado' }, foto(q, '', n ? h('em', {}, String(n)) : null), h('span', {}, aqui ? v.n : ''));
      tap(b, () => { for (const o of caras.children) o.classList.toggle('on', o === b); quien.replaceChildren(...(aqui ? [h('b', {}, `${v.n}, ${v.de.toLowerCase()}. `), v.s + (n ? ` Le has ayudado ${uno(n, 'vez', 'veces')}.` : '')] : ['Aún no ha llegado. Vendrá cuando el pueblo tenga más vecinos.'])); }, 80); caras.append(b);
    });
    pv.abre('despacho', [pv.cabeza('Despacho de la alcaldesa', esc(r.name)), h('div', { class: 'pv-scroll' },
      h('div', { class: 'en-rango' }, h('i', { html: I.medalla }), h('span', {}, h('b', {}, `${uno(s.hechos, 'encargo atendido', 'encargos atendidos')}`), h('span', { class: 'en-barra' }, h('i', { style: { width: `${r.hasta ? Math.round(((s.hechos - r.desde) / (r.hasta - r.desde)) * 100) : 100}%` } })), r.faltan ? h('small', {}, `Con ${r.faltan} más: «${r.sig}»`) : null)),
      h('h4', {}, 'Encargos'), ...(s.l.length ? s.l.map((e) => fila(t, e)) : [h('p', { class: 'pv-small' }, E.quedanHoy(t) ? 'Ahora mismo nadie necesita nada.' : 'Por hoy está todo atendido. Mañana habrá más encargos.')]),
      s.l.length ? h('p', { class: 'pv-small' }, 'No hay prisa: los encargos esperan lo que haga falta.') : null, h('h4', {}, 'Tus vecinos'), caras, quien)]);
  }

  // ---------- la primera vez ----------
  function bienvenida() {
    if (get('encargosVisto', 0) || pv.modo() || tarjeta.abierta || !E.llegados(town())) return; set('encargosVisto', 1); const v = VECINOS[0];
    muestra({ nombre: `${v.n} · ${v.de}`, texto: 'Lo hemos hablado entre los vecinos y queremos que seas tú la alcaldesa. Cuando alguien necesite algo, verás esta señal sobre su cabeza:', foto: foto(0, 'g'), mas: h('div', {}, h('span', { class: 'en-senal', html: SENAL.nuevo }), h('small', {}, 'Tócalo y te lo cuenta. Sin prisa: lo que no se haga hoy, se hace otro día.')), acciones: [[I.baston, 'Acepto el cargo', () => { const e = E.abiertos(town()).find((x) => x.e === 0); refresca(true); if (e) visita(e); }, 1]] });
  }

  return {
    refresca, abre: abreDespacho, siguiente,
    // Han tocado a ese vecino. true si tenía algo que decir
    toca(q) { const e = E.delVecino(town(), q); if (!e) return false; if (pv.modo()) pv.cierra(); luego(() => abre(E.delVecino(town(), q) || e), 0); return true; },
    // Se ha construido algo: ¿alguien tiene ya lo que pedía?
    mira() { const antes = E.cumplidos(town()).length, t = refresca(), l = E.cumplidos(t); return l.length > antes ? E.vecinoDe(l[l.length - 1]).n : ''; },
    // Al entrar en la pantalla: si se vuelve de jugar, al mismo sitio y con quien lo pidió delante
    entra() {
      const t = refresca(true), v = vuelta; vuelta = null; const e = E.cumplidos(t)[0], q = v && E.deQue(v).q;
      if (v && v.pie) { pv.pasea(v.pie); luego(() => { ve((w) => w.trae && w.trae(q)); luego(() => { const f = E.delVecino(town(), q); if (f && f.e === 2) gracias(f); }, 500); }, 500); return true; }
      if (e) { const p = v ? E.cumplidos(t).find((x) => x.i === v.i) || e : e; ve((w) => w.sigue && w.sigue('#' + E.deQue(p).q)); luego(() => { if (!pv.modo()) gracias(p); }, 900); return true; }
      return false;
    },
    bienvenida: (ms = 900) => luego(bienvenida, ms),
    suelta() { cerrado = true; clearTimeout(espera); },
    // Lo que diría quien lo ha pedido del sitio donde se está colocando algo: ['ok' o 'no', texto], o null si nadie lo pide
    opina(t, o) {
      const l = E.abiertos(t).filter((e) => e.e === 1 && (E.deQue(e).pon || []).includes(o.b)); if (!l.length) return null;
      const e = l.find((x) => E.sirve(t, x, o)) || l[0], n = E.vecinoDe(e).n, p = E.progreso(t, e);
      return E.sirve(t, e, o) ? ['ok', p.de > 1 ? `Para ${n}: ${p.hay + 1} de ${p.de}.` : e.j ? `Justo donde lo quiere ${n}.` : `Es lo que pide ${n}.`] : ['no', `${n} lo quiere ${E.alLado(e)}.`];
    },
  };
}
