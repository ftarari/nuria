// Los encargos en pantalla: el botón «Agenda» y lo que hay detrás (lo siguiente, la misión de hoy del pueblo, los encargos y los vecinos), la
// tarjeta de cada vecino al encontrarlo y al pedir, y las gracias.
// Las reglas y lo que se guarda están en encargos.js y mision.js; las señales sobre los vecinos las pone gente-tarjeta.js.
import { h, tap, toast, ICON } from './ui.js';
import { get, set, settings } from './store.js';
import { esc, dayKey } from './util.js';
import { town, byId, population, cola } from './pueblo-datos.js';
import { COIN, num, coinsTxt } from './monedas.js';
import { mueble } from './casa-datos.js';
import { SENAL } from './gente-tarjeta.js';
import { coinRain, pop } from './anim.js';
import { efecto } from './efectos.js';
import { exercise } from './engine.js';
import { VECINOS, sitioFoto } from './encargos-datos.js';
import { GAME_ICONS } from './iconos.js';
import { guardian, leQuedan } from './candados.js';
import { SITIO, RUMOR, deQuien } from './mision-datos.js';
import { conoce, conocidos, dondeEsta, alAire, porVer, tarea, cuando, el, al, PACO } from './mision.js';
import * as E from './encargos.js';
import * as Coro from './coro/encargo.js';
import { crearAgenda, loDeHoy, ICONOS as ICONO_ACTO } from './agenda-pantalla.js';
import { CLASES } from './actos.js';
import { PELIS_DE } from './temas/programa.js';

const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  baston: trazo('<path d="M7 21 15.600 6.200"/><circle cx="16.700" cy="4.500" r="2"/><path d="M13.600 9.600c2 .5 3.200 1.800 3 3.900M16.600 13.500v3"/>'),
  nota: trazo('<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>'), lapiz: trazo('<path d="M4 20l1-4.200L15.800 5a2.200 2.200 0 0 1 3.200 3.200L8.200 19z"/>'),
  jugar: trazo('<path d="M8 5.500v13l10.500-6.500z"/>'), obra: trazo('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M12 12v5M9.500 14.500h5"/>'),
  ir: trazo('<path d="M12 21s-6.500-5.600-6.500-11a6.500 6.500 0 0 1 13 0c0 5.400-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.400"/>'), hecho: trazo('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), agenda: trazo('<path d="M6 4h11a1.500 1.500 0 0 1 1.500 1.500v13A1.500 1.500 0 0 1 17 20H6z"/><path d="M6 4v16M4 8h3M4 12h3M4 16h3M10 9h5M10 13h3"/>'),
  otro: trazo('<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>'), casa: trazo('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/>'),
  medalla: trazo('<path d="M8.500 3 12 9.500 15.500 3"/><circle cx="12" cy="15" r="5.500"/><path d="m12 12.200.9 1.800 2 .3-1.500 1.400.4 2-1.800-1-1.800 1 .4-2-1.500-1.400 2-.3z"/>'),
};
const SOMBRA = '<svg viewBox="0 0 44 44" fill="currentColor"><circle cx="22" cy="17" r="8.500"/><path d="M5.500 42c0-9.500 7-15 16.500-15s16.500 5.500 16.500 15z"/></svg>';
// Retrato de un vecino, y la silueta de quien aún no se conoce
export const nadie = (cls = '', ...dentro) => h('span', { class: 'en-foto en-nadie' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, h('span', { html: SOMBRA }), ...dentro);
export const foto = (q, cls = '', ...dentro) => { const f = h('span', { class: 'en-foto' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, ...dentro); if (q === Coro.ELENA) f.classList.add('en-elena'); else f.setAttribute('style', sitioFoto(q)); return f; };
// Lo que da: monedas, a veces un detalle para la casa y, si a quien lo pide le queda alguno, un juego que se abre
const abreUno = (id) => (id ? h('span', { class: 'en-abre' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), h('b', {}, `Abre «${exercise(id).name}»`)) : null);
const premio = (e, mas = '', id = E.ensena(e)) => h('p', { class: 'en-premio' }, h('span', { html: `${COIN}<b>${mas}${coinsTxt(e.m)}</b>` }), e.r && mueble[e.r[0]] ? h('span', { html: `${I.casa}<b>${esc(mueble[e.r[0]].n)}</b>` }) : null, abreUno(id));
const uno = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// ---------------- Al jugar ----------------
// Desde dónde se ha ido a jugar un encargo, para volver al mismo sitio: { i, pie: { x, z, giro } o null }
let vuelta = null;
// Lo que se ha ido a ver desde la hoja de un juego cerrado: { i }, un encargo, o { q }, un vecino al que hay que encontrar. Se va a ello al entrar en el pueblo
let cita = null;
export const citaCon = (c) => { cita = c; };
export const olvidaVuelta = () => { vuelta = null; cita = null; };
const banda = (q, tit, sub) => h('div', { class: 'en-banda' }, foto(q), h('span', {}, h('b', {}, tit), h('small', {}, sub)));
// Antes de empezar un juego que ha pedido alguien
export function bandaJuego(id) { const e = E.pedido(id); return e ? banda(E.deQue(e).q, `Encargo de ${E.vecinoDe(e).n}`, E.texto(e, 't')) : null; }
// En el resultado: si con esta partida se ha cumplido el encargo de alguien o si todavía no, y cómo va la misión del pueblo. gana: si ha dado monedas.
// Devuelve { hecho, html } o null. Si algo de los encargos falla, el resultado del juego sale igual, sin esto
export function resultadoJuego(id, gana) { try { return deEncargos(id, gana); } catch (e) { console.error('Encargos:', e); return null; } }
function deEncargos(id, gana) {
  const r = gana ? E.jugado(id) : { e: E.pedido(id) }, e = r.e, m = E.estado(town()).mis, L = [];
  if (e) { const n = E.vecinoDe(e).n, nuevo = E.ensena(e); L.push(banda(E.deQue(e).q, gana ? `Encargo de ${n}: ¡hecho!` : `El encargo de ${n} sigue en pie`, gana ? (nuevo ? `Te espera en el pueblo para abrirte «${exercise(nuevo).name}».` : 'Te espera en el pueblo para darte las gracias.') : 'No hay prisa. Prueba otra vez cuando quieras.')); }
  if (r.hecha || r.mision) L.push(h('div', { class: 'en-banda' }, h('span', { class: 'en-foto en-med', html: r.hecha ? I.hecho : I.agenda }), h('span', {}, h('b', {}, r.hecha ? 'Misión de hoy del pueblo: ¡cumplida!' : `Misión de hoy del pueblo: ${r.mision.v} de ${r.mision.n} juegos`), h('small', {}, r.hecha ? (m.abre ? `Ya puedes construir ${el(m.abre)}.` : 'Mañana saldrá otra.') : r.mision.ok ? 'Los juegos ya están. Mira en la Agenda lo que falta.' : 'Otro juego distinto y esta parte está hecha.'))));
  return L.length ? { hecho: (gana && !!e) || !!r.hecha, html: L.map((x) => x.outerHTML).join('') } : null;
}
// Para la tarjeta del pueblo en Inicio
export function resumen(t) {
  const s = t.encargos || {}, l = Array.isArray(s.l) ? s.l : [], m = s.mis, f = Coro.fase(t); if (l.some((e) => e.e === 2) || f === 'gracias') return '¡Gracias, alcaldesa!'; if (f === 'busca') return 'Ha llegado una visita'; const hoy = loDeHoy(t); if (hoy) return hoy;
  return !m || !m.h || m.h < dayKey() ? 'Misión de hoy' : l.length ? uno(l.length, 'encargo', 'encargos') : '';
}

// Lo que se dice al empezar un acto convocado por ella
const AVISO = { verbena: () => 'Los farolillos ya están encendidos, y los vecinos van para la plaza.', concierto: () => 'El coro está en la plaza, y los vecinos ya cogen sitio.', partido: () => 'Los equipos saltan al campo, y la grada se está llenando.', peli: (a) => { const p = PELIS_DE(a.q); return `Apagan las luces${p ? ` para «${p.titulo}»` : ''}. Te han guardado un buen sitio.`; } };

// ---------------- En el pueblo ----------------
// pv: lo que presta la pantalla del pueblo: { root, tarjeta, abre: openTray, cierra: closeTray, cabeza: head, boton: act, coloca(id, sitio), calles(tipo), terreno(), catalogo(cat), pasea(en), deja(): deja el paseo,
//   cabecera(pulso), concierto(): empieza el del coro en la plaza, nombreCoro(): para cambiárselo, juega(id), juegos(): a la lista de juegos, ir(q): que el personaje vaya a un sitio, entrar(k): si se puede entrar ahí, mini(id): la foto de un edificio, vista(), modo(), fondo(): lo que tapan por abajo los botones del pueblo, aPie(): { x, z, giro } o null,
//   y para la Agenda (agenda-pantalla.js): va(q): que la lleve a algo de lo que hay hoy, construye(id): a poner ese edificio, avisa(): ha cambiado lo que hay convocado }
export function crearDespacho(pv) {
  const { root, tarjeta } = pv, agenda = crearAgenda(pv), chip = h('button', { class: 'en-chip', type: 'button', hidden: true }), sig = h('button', { class: 'en-sig', type: 'button', hidden: true }); root.append(chip, sig); tap(chip, () => abreDespacho('hoy'), 200); tap(sig, () => { const p = E.siguiente(E.alDia()); if (p.k === 'manana') abreDespacho('hoy'); else hace(p); }, 300);
  let cerrado = false, espera = 0, sube = null, estreno = null, dibujado = '', faseCoro = null;
  const ve = (fn) => { const v = pv.vista(); return v && fn(v); }, suelta = (q) => ve((v) => v.retiene && v.retiene(q, 0));
  // Una tarjeta abajo, con quien habla. Desde arriba, la vista sube para que no lo tape
  // A pie, si ocupa todo el ancho, se baja la vista para que se le vea la cara por encima
  const alto = (px, q = null) => { if (pv.aPie()) ve((v) => { if (!v.encara) return; if (!px) v.encara(); else if (q != null) v.encara(q, px); }); else if (!pv.modo()) ve((v) => v.setInset(px || pv.fondo())); };
  function muestra({ fin = () => {}, acciones, quien = null, ...o }) {
    tarjeta.abre({ ...o, seg: 0, cls: 'en-t' + (o.cls ? ' ' + o.cls : ''), fin: () => { alto(0); fin(); }, acciones: acciones.map(([a, b, f, c]) => [a, b, () => { alto(0); f(); }, c]) });
    const e = root.querySelector('.en-t'); if (e) alto(e.offsetHeight + 12, e.offsetWidth > root.offsetWidth * 0.6 ? quien : null);
  }
  const luego = (fn, ms) => { clearTimeout(espera); espera = setTimeout(() => { if (!cerrado) fn(); }, ms); };

  // El botón de arriba y las señales sobre los vecinos, según lo que haya ahora
  function refresca(fuerza = false) {
    const t = E.alDia(), l = E.estado(t).l, p = pasos(t, E.siguiente(t)), clave = t.id + l.map((e) => e.i + e.e).join() + p.tit + p.sub + porVer(t).join() + (faseCoro = Coro.fase(t)); chip.hidden = sig.hidden = !!pv.modo(); root.classList.toggle('con-en', !chip.hidden);
    if (clave !== dibujado || fuerza) {
      const nuevo = dibujado && l.some((e) => e.e === 0 && !dibujado.includes(e.i)); dibujado = clave;
      chip.replaceChildren(l.length ? h('span', { class: 'en-caras' }, ...[...l].sort((a, b) => (b.e === 2) - (a.e === 2)).slice(0, 4).map((e) => foto(E.deQue(e).q, '', h('i', { class: ['nuevo', 'sigue', 'gracias'][e.e], html: SENAL[['nuevo', 'sigue', 'gracias'][e.e]] })))) : h('i', { class: 'en-ic', html: I.agenda }), h('b', {}, 'Agenda'));
      chip.setAttribute('aria-label', `Agenda de la alcaldesa. ${l.length ? uno(l.length, 'encargo', 'encargos') : 'Sin encargos ahora'}`);
      sig.replaceChildren(h('small', {}, p.k === 'manana' ? 'Hasta mañana' : 'Lo siguiente'), h('b', {}, p.tit)); sig.setAttribute('aria-label', `Lo siguiente: ${p.tit}. ${p.sub}`);
      ve((v) => v.avisos && v.avisos(E.avisos(t))); if (nuevo && !chip.hidden) pop(chip, { to: 1.08, ms: 380 });
    }
    return t;
  }

  // ---------- la guía ----------
  const min = (x) => x[0].toLowerCase() + x.slice(1), aQuien = (q) => min(SITIO[q].u); // «una panadera»
  const sitioDe = (t, q) => { const k = dondeEsta(t, q); return k < 0 ? SITIO[q].en[0] : t.objs[k].b; };
  // Lo que se pide en la misión de hoy, en una frase
  const pideTarea = (t, x) => (x.k === 'busca' ? `Encuentra a ${aQuien(x.q)}` : x.k === 'gana' ? 'Gana monedas en dos juegos distintos' : x.k === 'encargo' ? 'Haz un encargo a un vecino' : x.k === 'planta' ? 'Pon dos adornos de «Jardines»' : x.k === 'casa' ? 'Construye una casa' : `Pásate por ${el(sitioDe(t, x.q))} a ver a ${VECINOS[x.q].n}`);
  // Un paso de la guía, con palabras: qué hay que hacer, por qué, y lo que dice el botón
  function pasos(t, p) {
    const de = (tit, sub, boton, cara) => ({ ...p, tit, sub, boton, cara });
    if (p.k === 'gracias') { const v = E.vecinoDe(p.e), j = E.ensena(p.e); return de(`${v.n} te espera`, j ? `Te va a abrir «${exercise(j).name}»` : 'Quiere darte las gracias', 'Ir', () => foto(E.deQue(p.e).q)); }
    if (p.k === 'coro') { const cara = () => (p.f === 'busca' ? nadie('', h('i', { class: 'busca', html: SENAL.busca })) : foto(Coro.ELENA)); return p.f === 'busca' ? de(Coro.canta(t) ? 'Acércate a la plaza' : 'Alguien te busca por las calles', `Ha llegado ${Coro.QUIEN}`, 'Ir', cara) : p.f === 'gracias' ? de('Elena te espera en la plaza', 'Quiere darte las gracias', 'Ir', cara) : de('Construye una plaza para el coro', p.falta ? `Te faltan ${coinsTxt(p.falta)}. Se ganan jugando` : 'Es donde Elena quiere dar el concierto', p.falta ? 'Ir a los juegos' : 'Elegir el sitio', cara); }
    if (p.k === 'pon') return de(`Construye ${el(p.id)}`, p.faltan ? `Te faltan ${coinsTxt(p.faltan)}. Se ganan jugando` : 'Ya se puede construir, y tienes las monedas', p.faltan ? 'Ir a los juegos' : 'Elegir el sitio', () => pv.mini(p.id));
    if (p.k === 'busca') { const k = dondeEsta(t, p.q), a = alAire(t, p.q); return de(k < 0 ? 'Busca a un pastor por las calles' : a ? `Acércate ${al(t.objs[k].b)}` : `Entra en ${el(t.objs[k].b)}`, `Hay ${aQuien(p.q)} a quien no conoces`, 'Ir', () => nadie('', h('i', { class: 'busca', html: SENAL.busca }))); }
    if (p.k === 'encargo') { const v = E.vecinoDe(p.e), j = E.ensena(p.e); return de(`Haz el encargo de ${v.n}`, `«${E.texto(p.e, 't')}»${j ? `. Te abrirá «${exercise(j).name}»` : ''}`, 'Ver el encargo', () => foto(E.deQue(p.e).q)); }
    if (p.k === 'mision') { const w = tarea(t, p.x); return de(pideTarea(t, p.x), `Es de la misión de hoy${w.n > 1 && w.v ? `. Llevas ${w.v} de ${w.n}` : ''}`, p.x.k === 'gana' ? 'Ir a los juegos' : p.x.k === 'visita' ? 'Ir' : 'Elegir', null); }
    return de('Por hoy está todo', p.id ? `Con la misión de mañana se abre ${el(p.id)}` : 'Mañana habrá otra misión', '', null);
  }
  function hace(p) {
    if (pv.modo()) pv.cierra();
    if (p.k === 'gracias' || p.k === 'encargo') visita(p.e); else if (p.k === 'busca') vaA(p.q); else if (p.k === 'coro') { if (p.f !== 'sigue') vaAElena(); else if (p.falta) pv.juegos(); else ponPlaza(); }
    else if (p.k === 'pon') { if (p.faltan) pv.juegos(); else { pv.deja(); pv.coloca(p.id); } }
    else if (p.k === 'mision') { const x = p.x; if (x.k === 'gana') pv.juegos(); else if (x.k === 'visita') vaA(x.q); else if (x.k === 'busca') vaA(x.q); else { pv.deja(); pv.catalogo(x.k === 'casa' ? 'casas' : 'jardin'); } }
  }
  // Hasta donde está un vecino. Si es dentro de un edificio, su personaje va andando y allí se entra; al aire libre, la cámara lo enseña y hay que tocarlo
  function vaA(q) {
    const t = town(), k = dondeEsta(t, q);
    if (alAire(t, q) || k < 0) { const ahi = ve((v) => v.sigue && v.sigue('#' + q)); if (ahi === false || ve((v) => !v.andar)) luego(() => presenta(q), 300); else toast('Es quien lleva la señal. Tócalo para hablar.', 3200); return; }
    if (pv.entrar(k)) pv.ir({ k }); else luego(() => llega(k), 300);
  }
  // Se ha dado con alguien: se presenta y, de paso, dice lo que necesita
  function presenta(q) {
    if (!get('encargosVisto', 0)) { bienvenida(q); return true; } // sin la visita guiada, lo primero que se toca suele ser a quien espera: antes se le ofrece el cargo
    const r = E.encuentra(q); if (!r) return false; const v = VECINOS[q], sigue = () => { suelta(q); siguiente(450); }; efecto('bien'); pv.cabecera(false); refresca(true); ve((w) => w.retiene && w.retiene(q, 600));
    const j = r.e && E.ensena(r.e), n = conocidos(town()).size;
    muestra({ quien: q, nombre: `${v.n} · ${v.de}`, texto: SITIO[q].hola, foto: foto(q, 'g'), mas: h('div', {}, j ? h('p', { class: 'en-premio' }, h('span', { class: 'en-abre' }, h('span', { class: 'gic', html: GAME_ICONS[j] || '' }), h('b', {}, `Guarda «${exercise(j).name}»`))) : null, h('small', {}, `Ya conoces a ${uno(n, 'vecino', 'vecinos')} de ${VECINOS.length}.`)), fin: sigue,
      acciones: r.e ? [[I.baston, '¿Qué necesitas?', () => { const e = E.delVecino(town(), q); if (e) abre(e); else sigue(); }, 1], ['', 'Luego hablamos', sigue]] : [[I.baston, '¡Encantada!', sigue, 1]] });
    return true;
  }
  // ---------- Elena, la directora del coro (coro/encargo.js) ----------
  const ELENA = Coro.ELENA, nombreElena = `Elena · ${Coro.DE}`, quieta = () => ve((w) => w.retiene && w.retiene(ELENA, 600));
  const alLado = () => (Coro.canta(town()) && ve((v) => v.verCoro && v.verCoro())) || ve((v) => v.sigue && v.sigue('#' + ELENA)); // si el coro está en la plaza, allí dirige
  function vaAElena() { if (alLado() && Coro.fase(town()) === 'busca') toast('Es quien lleva la señal. Tócala para hablar.', 3200); else luego(hablaElena, 550); }
  const pagaElena = (mas = '') => h('p', { class: 'en-premio' }, h('span', { html: `${COIN}<b>${mas}${coinsTxt(Coro.MONEDAS)}</b>` }));
  const ponPlaza = () => { pv.deja(); ve((v) => v.aparta && v.aparta(8)); pv.coloca('plaza'); };
  // Lo que diga según en qué punto esté su encargo
  function hablaElena() {
    const f = Coro.fase(town()), sigue = () => { suelta(ELENA); siguiente(450); }; if (!f || pv.modo()) return;
    if (f === 'busca') {
      if (!get('encargosVisto', 0)) { bienvenida(ELENA); return; } const t = town(), texto = Coro.TXT.hola(t); Coro.conoce(t); efecto('bien'); pv.cabecera(false); refresca(true); quieta(); const ya = Coro.fase(town()) === 'gracias';
      muestra({ quien: ELENA, nombre: nombreElena, texto, foto: foto(ELENA, 'g'), mas: ya ? null : h('div', {}, pagaElena()), fin: sigue, acciones: ya ? [[I.baston, '¡Encantada!', () => luego(hablaElena, 250), 1]] : [[I.obra, 'Vamos a verlo', () => luego(hablaElena, 250), 1], ['', 'Más tarde', sigue]] });
    } else if (f === 'sigue') {
      const t = town(), c = Coro.falta(t), plano = root.classList.contains('pv-flatmode'); quieta();
      muestra({ quien: ELENA, nombre: nombreElena, texto: Coro.TXT.pide(t), foto: foto(ELENA, 'g'), mas: h('div', {}, pagaElena(), h('small', {}, c ? `La plaza del catálogo cuesta ${coinsTxt(E.precio(t, 'plaza'))}: te faltan ${num(c)}, y se ganan jugando. No hay prisa.` : `La del catálogo cuesta ${coinsTxt(E.precio(t, 'plaza'))}.${plano ? '' : ' Dibujándola tú, según lo grande que sea.'}`)), fin: () => suelta(ELENA),
        acciones: [c ? [I.jugar, 'Ir a los juegos', () => { suelta(ELENA); pv.juegos(); }, 1] : [I.obra, 'Elegir el sitio', () => { suelta(ELENA); ponPlaza(); }, 1], plano ? null : [I.lapiz, 'Dibujarla', () => { suelta(ELENA); pv.deja(); ve((v) => v.aparta && v.aparta(8)); pv.calles('plaza'); }], ['', 'Más tarde', () => suelta(ELENA)]].filter(Boolean) });
    } else if (f === 'gracias') {
      if (!Coro.cobra()) return; pv.cabecera(true); refresca(true); alLado(); quieta(); const p = pagaElena('+');
      muestra({ quien: ELENA, nombre: 'Gracias de Elena', texto: Coro.TXT.gracias(), foto: foto(ELENA, 'g'), cls: 'gracias', mas: h('div', {}, p), fin: sigue, acciones: deConcierto(sigue, '¡De nada!') }); coinRain(p, 3); efecto('final');
    } else if (Coro.canta(town())) hablaCoro();
    else { quieta(); muestra({ quien: ELENA, nombre: nombreElena, texto: Coro.TXT.luego(), foto: foto(ELENA, 'g'), fin: () => suelta(ELENA), acciones: deConcierto(() => suelta(ELENA), 'Hasta luego') }); }
  }
  // A qué horas canta hoy, con la que toca destacada
  const lasHoras = () => h('p', { class: 'co-horas' }, ...Coro.horario().horas.map((x) => h('span', { class: x.es }, x.t)));
  // Han tocado al coro, en la plaza: si Elena tiene algo que decir, habla ella; si no, sus horas y empezar el concierto
  function hablaCoro() {
    if (/^(busca|gracias)$/.test(Coro.fase(town()) || '')) { hablaElena(); return; } if (pv.modo()) return; quieta(); ve((v) => v.verCoro && v.verCoro()); const fin = () => suelta(ELENA);
    muestra({ quien: ELENA, nombre: Coro.nombre(), texto: Coro.TXT.coro(), mas: lasHoras(), foto: foto(ELENA, 'g'), fin, acciones: deConcierto(fin, 'Hasta luego') });
  }
  const alConcierto = () => (Coro.mudo() ? 'Elegir qué canta el coro' : Coro.enHora() ? 'Ir al concierto' : 'Empezar ahora el concierto');
  const deConcierto = (cierra, adios) => (Coro.canta(town()) ? [[I.nota, alConcierto(), () => { suelta(ELENA); pv.concierto(); }, 1], ['', 'Luego', cierra]] : [[SENAL.gracias, adios, cierra, 1]]);
  // En la agenda: su encargo y, si ya está hecho o canta en la plaza, el coro con su nombre
  const hayCoro = (t) => Coro.fase(t) === 'hecho' || (Coro.canta(t) && Coro.fase(t) !== 'gracias');
  function filaElena(t) {
    const f = Coro.fase(t), ya = hayCoro(t); if (!ya && (!f || f === 'busca')) return null; const c = Coro.falta(t);
    if (!ya) { const b = h('button', { class: 'en-fila' + (f === 'gracias' ? ' lista' : ''), type: 'button' }, foto(ELENA, '', h('i', { class: f, html: SENAL[f] })), h('span', {}, h('b', {}, Coro.TITULO), h('small', {}, `Elena · ${f === 'gracias' ? 'quiere darte las gracias' : `Cuesta ${coinsTxt(E.precio(t, 'plaza'))}${c ? ` · te faltan ${num(c)}` : ''}`}`), pagaElena())); tap(b, () => { pv.cierra(); alLado(); luego(hablaElena, 550); }, 250); return h('div', { class: 'en-row' }, b); }
    const ir = (ic, txt, fn, si) => { const b = h('button', { class: si ? 'btn small' : 'btn sec small', type: 'button', html: `${ic}<span>${txt}</span>` }); tap(b, () => { pv.cierra(); fn(); }, 250); return b; }, ir2 = (ic, txt, fn) => { const b = h('button', { class: 'btn small', type: 'button', html: `${ic}<span>${txt}</span>` }); tap(b, fn, 250); return b; };
    return h('div', { class: 'en-coro' }, foto(ELENA), h('span', {}, h('b', {}, Coro.nombre(t)), h('small', {}, Coro.canta(t) ? Coro.horario().dice : 'Vuelve a la plaza por Navidad, o cuando lo convoques'), Coro.canta(t) ? lasHoras() : null), h('div', { class: 'gt-acc' }, Coro.canta(t) ? ir(I.nota, alConcierto(), () => pv.concierto(), 1) : ir2(I.nota, 'Convocar un concierto', () => agenda.convoca({ k: 'concierto' })), ir(I.lapiz, 'Cambiarle el nombre', () => pv.nombreCoro())));
  }

  // Se ha entrado en un edificio (o, sin 3D, se ha llamado a su puerta)
  function llega(k) { const q = E.entra(k); if (q < 0) return; if (!conoce(town(), q)) luego(() => presenta(q), 700); else { refresca(); siguiente(900); } }
  // La misión de hoy, cumplida: qué se abre
  function cumple() {
    const m = E.celebra(); if (!m) return false; const t = town(), id = m.abre, c = id ? Math.max(0, E.precio(t, id) - t.plata) : 0, sigue = () => siguiente(450); efecto('final'); pv.cabecera(true); refresca(true);
    const p = h('p', { class: 'en-premio' }, h('span', { html: `${COIN}<b>+${coinsTxt(m.m)}</b>` }));
    muestra({ nombre: 'Misión de hoy, cumplida', texto: id ? `Ya puedes construir ${el(id)}.` : 'El pueblo entero te da las gracias.', foto: id ? h('span', { class: 'en-foto g en-edi' }, pv.mini(id)) : h('span', { class: 'en-foto g en-med', html: I.medalla }), cls: 'gracias',
      mas: h('div', {}, p, h('small', {}, !id ? 'Mañana saldrá otra.' : c ? `Cuesta ${coinsTxt(E.precio(t, id))}: te faltan ${num(c)}, y se ganan jugando. No hay prisa.` : 'Mañana saldrá otra misión, y se abrirá algo más.')), fin: sigue,
      acciones: id && !c ? [[I.obra, 'Elegir el sitio', () => { pv.deja(); pv.coloca(id); }, 1], ['', 'Más tarde', sigue]] : [[I.hecho, '¡Bien!', sigue, 1]] });
    coinRain(p, 3); return true;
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
    muestra({ quien: x.q, nombre: `${v.n} · ${v.de}`, texto: E.texto(e, 'p'), foto: foto(x.q, 'g'), mas: h('div', {}, premio(e), h('small', {}, detalle(t, e))), fin: () => suelta(x.q),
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
    const x = E.deQue(e), v = VECINOS[x.q], txt = E.texto(e, 'g'), c = E.cobra(e.i); if (!c) return; if (c.sube) sube = c.sube; if (c.juego) estreno = c.juego;
    pv.cabecera(true); refresca(); ve((w) => w.retiene && w.retiene(x.q, 600)); const p = premio(e, '+', null);
    const sigue = () => { suelta(x.q); siguiente(450); };
    muestra({ quien: x.q, nombre: `Gracias de ${v.n}`, texto: txt, foto: foto(x.q, 'g'), cls: 'gracias', mas: h('div', {}, p, e.r ? h('small', {}, 'Lo tienes en el trastero de tu casa.') : null), fin: sigue, acciones: [[SENAL.gracias, '¡De nada!', sigue, 1]] });
    coinRain(p, 3); efecto('bien');
  }
  // Con las gracias, el juego que guardaba: ya se puede jugar
  function estrena(id) {
    estreno = null; const { q, frase } = guardian(id), v = VECINOS[q], x = exercise(id), sigue = () => { suelta(q); siguiente(450); }; efecto('final'); ve((w) => w.retiene && w.retiene(q, 600));
    const dib = h('span', { class: 'gic', html: GAME_ICONS[id] || '' });
    muestra({ quien: q, nombre: `${v.n} te abre un juego`, texto: frase, foto: foto(q, 'g'), cls: 'gracias', mas: h('div', { class: 'en-juego' }, dib, h('span', {}, h('b', {}, x.name), h('small', {}, 'Ya está abierto en Juegos.'))), fin: sigue,
      acciones: [[I.jugar, 'Jugar ahora', () => { suelta(q); vuelta = { pie: pv.aPie() }; pv.juega(id); }, 1], ['', 'Más tarde', sigue]] });
    pop(dib, { to: 1.2, ms: 420 });
  }
  function asciende(r) {
    sube = null; const d = r.don && mueble[r.don]; efecto('final');
    muestra({ nombre: r.name, texto: `Con ${r.desde} encargos atendidos, así te llaman ya en el pueblo.`, foto: h('span', { class: 'en-foto g en-med', html: I.medalla }), cls: 'gracias', mas: d ? h('div', {}, h('p', { class: 'en-premio' }, h('span', { html: `${I.casa}<b>${esc(d.n)}</b>` })), h('small', {}, 'Un regalo de todos. Lo tienes en el trastero de tu casa, para colgarlo donde quieras.')) : null, fin: () => siguiente(450), acciones: [[I.medalla, '¡Qué honor!', () => siguiente(450), 1]] });
  }
  // Lo que esté pendiente: un juego que se abre, un nombramiento u otro vecino que quiera dar las gracias. Espera a que no haya nada abierto
  function siguiente(ms = 500) { luego(() => { if (pv.modo() || tarjeta.abierta) return; if (estreno) { estrena(estreno); return; } if (sube) { asciende(sube); return; } const e = E.cumplidos(town())[0]; if (e) { gracias(e); return; } if (Coro.fase(town()) === 'gracias') { hablaElena(); return; } if (!cumple() && !root.querySelector('.pv-hint:not([hidden])')) bienvenida(); }, ms); }

  // ---------- el despacho ----------
  // El juego que guarda un vecino, para decirlo
  const guarda = (q) => { const l = settings().todos ? [] : leQuedan(q).map((id) => `«${exercise(id).name}»`); return l.length ? ` Te abrirá ${l[0]} cuando le hagas un encargo.` : ''; };
  function fila(t, e) {
    const x = E.deQue(e), v = VECINOS[x.q], b = h('button', { class: 'en-fila' + (e.e === 2 ? ' lista' : ''), type: 'button' }, foto(x.q, '', h('i', { class: ['nuevo', 'sigue', 'gracias'][e.e], html: SENAL[['nuevo', 'sigue', 'gracias'][e.e]] })), h('span', {}, h('b', {}, E.texto(e, 't')), h('small', {}, `${v.n} · ${e.e === 2 ? 'quiere darte las gracias' : detalle(t, e)}`), premio(e)));
    tap(b, () => { pv.cierra(); visita(e); }, 250); if (e.e === 2 || !E.quedanHoy(t)) return h('div', { class: 'en-row' }, b);
    const c = h('button', { class: 'pv-x', type: 'button', 'aria-label': `Cambiar el encargo de ${v.n} por otro`, title: 'Cambiar por otro', html: I.otro }); tap(c, () => { const n = E.cambia(e.i); if (!n) { toast('Ahora mismo no hay otro encargo por el que cambiarlo.'); return; } abreDespacho(); }, 300);
    return h('div', { class: 'en-row' }, b, c);
  }
  // Busca al vecino en el pueblo y, ya a su lado, abre su tarjeta
  function visita(e) { const q = E.deQue(e).q; ve((v) => { if (v.retiene) v.retiene(q, 30); if (v.sigue) v.sigue('#' + q); }); luego(() => { const f = E.delVecino(town(), q); if (f && !pv.modo()) abre(f); }, 550); }
  // Si se viene de la hoja de un juego cerrado, la tarjeta de quien lo guarda. Espera a que acabe la visita guiada del pueblo, y la primera vez se presentan antes
  function aLaCita() {
    if (cita == null) return; if (pv.modo()) { cita = null; return; } if (tarjeta.abierta || document.documentElement.classList.contains('vs-on')) { luego(aLaCita, 600); return; }
    if (!get('encargosVisto', 0)) { bienvenida(); return; } acude();
  }
  const acude = () => { const c = cita; cita = null; if (!c) return false; if (c.q != null) { vaA(c.q); return true; } const e = E.estado(town()).l.find((x) => x.i === c.i); if (e) visita(e); return !!e; };
  // en: la pestaña ('hoy', 'mes' o 'vecinos'); sin nada, la que ya esté abierta
  function abreDespacho(en = null) {
    const t = E.alDia(), s = E.estado(t), r = E.rango(s.hechos), m = s.mis, p = pasos(t, E.siguiente(t)), van = conocidos(t), ver = new Set(porVer(t)), quien = h('div', { class: 'en-quien', 'aria-live': 'polite' }, h('p', {}, 'Toca a uno para saber de él.')), caras = h('div', { class: 'en-vecinos' });
    const ir = (txt, fn) => { const b = h('button', { class: 'btn sec small', type: 'button' }, txt); tap(b, () => { pv.cierra(); fn(); }, 250); return b; };
    // De cada vecino: quién es y qué quiere, si se le conoce; dónde está, si ya ha llegado; y si no, lo que se cuenta de él
    const cuenta = (q) => {
      const v = VECINOS[q], S = SITIO[q], n = s.por[q] || 0, e = E.delVecino(t, q), k = dondeEsta(t, q), lugar = k < 0 ? '' : alAire(t, q) ? `Está junto ${al(t.objs[k].b)}.` : `Está en ${el(t.objs[k].b)}.`;
      if (van.has(q)) return [h('p', {}, h('b', {}, `${v.n}, ${min(v.de)}. `), v.s + (lugar ? ' ' + lugar : '') + (n ? ` Le has ayudado ${uno(n, 'vez', 'veces')}.` : '') + (e ? '' : guarda(q))), e ? ir(e.e === 2 ? 'Quiere darte las gracias' : 'Ver su encargo', () => visita(e)) : null];
      if (ver.has(q)) return [h('p', {}, h('b', {}, `${S.u}. `), `${lugar || 'Anda por las calles.'} Todavía no os conocéis.`), ir('Ir a conocerse', () => vaA(q))];
      const f = cola(t).indexOf(S.en[0]); return [h('p', {}, h('b', {}, `${S.u}. `), S.pista, h('small', {}, f < 0 ? `Vendrá cuando construyas ${el(S.en[0])}.` : f ? `Vendrá con ${el(S.en[0])}, ${cuando(f)}.` : `Vendrá con ${el(S.en[0])}, que se abre con la próxima misión.`))];
    };
    VECINOS.forEach((v, q) => {
      const n = s.por[q] || 0, si = van.has(q), b = h('button', { type: 'button', class: si ? '' : ver.has(q) ? 'cerca' : 'falta', 'aria-label': si ? `${v.n}, ${v.de}` : SITIO[q].u }, si ? foto(q, '', n ? h('em', {}, String(n)) : null) : nadie('', ver.has(q) ? h('i', { class: 'busca', html: SENAL.busca }) : null), h('span', {}, si ? v.n : ''));
      tap(b, () => { for (const o of caras.children) o.classList.toggle('on', o === b); quien.replaceChildren(...cuenta(q).filter(Boolean)); }, 80); caras.append(b);
    });
    const sigue = h('div', { class: 'en-ya' }, p.cara ? p.cara() : h('span', { class: 'en-foto en-med', html: p.k === 'manana' ? I.hecho : I.agenda }), h('span', {}, h('small', {}, p.k === 'manana' ? 'Hasta mañana' : 'Lo siguiente'), h('b', {}, p.tit), h('span', {}, p.sub))); if (p.boton) { const b = h('button', { class: 'btn', type: 'button' }, p.boton); tap(b, () => hace(p), 250); sigue.append(b); }
    const abre1 = m.abre && h('div', { class: 'en-abrira' }, pv.mini(m.abre), h('span', {}, h('b', {}, m.h ? `Se ha abierto ${el(m.abre)}` : `Al cumplirla se abre ${el(m.abre)}`), h('small', {}, m.h ? 'Mañana saldrá otra misión.' : deQuien(m.abre) >= 0 ? SITIO[deQuien(m.abre)].pista : RUMOR[m.abre] || '')));
    const mision = [h('h4', {}, 'Misión de hoy del pueblo'), h('ul', { class: 'en-mis' }, ...m.l.map((x) => { const w = m.h ? { ok: true, n: 1 } : tarea(t, x); return h('li', { class: w.ok ? 'ok' : '' }, h('i', { html: w.ok ? I.hecho : '' }), h('span', {}, pideTarea(t, x)), w.n > 1 && !w.ok ? h('small', {}, `${w.v} de ${w.n}`) : null); })), abre1 || h('p', { class: 'pv-small' }, m.h ? 'Cumplida. Mañana saldrá otra.' : `Al cumplirla, ${coinsTxt(m.m)}.`)];
    const vecinos = () => [h('h4', {}, 'Encargos'), hayCoro(t) ? null : filaElena(t), ...(s.l.length ? s.l.map((e) => fila(t, e)) : [h('p', { class: 'pv-small' }, !van.size ? 'Aún no conoces a nadie que te pida nada.' : E.quedanHoy(t) ? 'Ahora mismo nadie necesita nada.' : 'Por hoy está todo atendido. Mañana habrá más encargos.')]),
      ...(hayCoro(t) ? [h('h4', {}, 'El coro'), filaElena(t)] : []),
      h('h4', {}, `Tus vecinos: conoces a ${van.size} de ${VECINOS.length}`), h('div', {}, caras, quien),
      h('div', { class: 'en-rango' }, h('i', { html: I.medalla }), h('span', {}, h('b', {}, `${uno(s.hechos, 'encargo atendido', 'encargos atendidos')}`), h('span', { class: 'en-barra' }, h('i', { style: { width: `${r.hasta ? Math.round(((s.hechos - r.desde) / (r.hasta - r.desde)) * 100) : 100}%` } })), r.faltan ? h('small', {}, `Con ${r.faltan} más: «${r.sig}»`) : null))];
    agenda.abre({ rango: esc(r.name), sigue, mision, vecinos, cuantos: s.l.length }, en);
  }

  // ---------- la primera vez ----------
  // q: el vecino al que se acaba de tocar sin haberla visto. Sale entonces al momento y, al aceptar, él se presenta
  function bienvenida(q = null) {
    if (get('encargosVisto', 0)) return;
    // El primer toque suele abrir otra cosa (adónde va su personaje, el catálogo…): espera a que se cierre
    if (q == null && (pv.modo() || pv.aPie() || tarjeta.abierta || document.documentElement.classList.contains('vs-on'))) { luego(bienvenida, 1200); return; }
    set('encargosVisto', 1); const t = town(), nadieAun = q == null && !conocidos(t).size;
    muestra({ nombre: 'El pueblo busca alcaldesa', texto: `Y todos están de acuerdo en que seas tú.${nadieAun && dondeEsta(t, PACO) >= 0 ? ` Para empezar, alguien te espera junto ${al(t.objs[dondeEsta(t, PACO)].b)}.` : ''}`, foto: h('span', { class: 'en-foto g en-med', html: I.medalla }), mas: h('div', {}, h('span', { class: 'en-senal busca', html: SENAL.busca }), h('small', {}, 'Es la señal de quien aún no conoces. Y si alguna vez no sabes qué hacer, míralo en «Agenda», arriba a la izquierda.')),
      acciones: [[I.baston, 'Acepto el cargo', () => { refresca(true); if (q === ELENA) { luego(hablaElena, 200); return; } if (q != null) { presenta(q); return; } if (!acude()) { const p = E.siguiente(E.alDia()); if (p.k === 'busca') vaA(p.q); } }, 1]] });
  }

  return {
    refresca, abre: () => abreDespacho('hoy'), siguiente, llega, porConocer: (k) => { const t = town(), q = E.quien(t, k); return q >= 0 && !conoce(t, q); },
    // Han tocado a ese vecino. true si tenía algo que decir
    toca(q) {
      if (q === ELENA) { if (!Coro.fase(town())) return false; if (pv.modo()) pv.cierra(); luego(hablaElena, 0); return true; }
      if (!VECINOS[q]) return false; const t = town(), e = E.delVecino(t, q); if (!conoce(t, q)) { const r = ve((v) => v.casa && v.casa.visita); if (!alAire(t, q) && !(r && r.k === dondeEsta(t, q))) return false; if (pv.modo()) pv.cierra(); luego(() => presenta(q), 0); return true; }
      if (!e) return false; if (pv.modo()) pv.cierra(); luego(() => abre(E.delVecino(town(), q) || e), 0); return true;
    },
    // Han tocado al coro
    coro() { if (!Coro.canta(town())) return false; if (pv.modo()) pv.cierra(); luego(hablaCoro, 0); return true; },
    // Empieza uno de los actos que ha convocado (actos.js)
    empieza(a) { const c = CLASES[a.k], fin = () => {}; efecto('bien'); muestra({ nombre: c.empieza, texto: AVISO[a.k](a), foto: h('span', { class: 'en-foto g en-med', html: ICONO_ACTO[a.k] }), fin, acciones: [[I.ir, 'Ir', () => pv.va({ acto: a }), 1], ['', 'Luego', fin]] }); },
    // Empieza lo grande de una fiesta (fiestas.js): la cabalgata, la coronación
    gran(g) { const fin = () => {}; efecto('bien'); muestra({ nombre: g.sale, texto: g.dice, foto: h('span', { class: 'en-foto g en-med', html: ICONO_ACTO[g.ic] }), fin, acciones: [[I.ir, g.verla, () => pv.va({ fiesta: 1 }), 1], ['', 'Luego', fin]] }); },
    // Se ha construido algo: ¿alguien tiene ya lo que pedía?
    mira() { const antes = E.cumplidos(town()).length, f = faseCoro, t = refresca(), l = E.cumplidos(t); if (f === 'sigue' && faseCoro === 'gracias') return 'Elena'; return l.length > antes ? E.vecinoDe(l[l.length - 1]).n : ''; },
    // Al entrar en la pantalla: si se vuelve de jugar, al mismo sitio y con quien lo pidió delante
    entra() {
      const t = refresca(true), v = vuelta; vuelta = null; const e = E.cumplidos(t)[0], q = v && v.i ? E.deQue(v).q : null;
      if (cita != null) { luego(aLaCita, 1100); return true; } // más de lo que tarda en ofrecerse la visita guiada (visita.js)
      if (v && v.pie) { pv.pasea(v.pie); if (q == null) { siguiente(1500); return true; } luego(() => { ve((w) => w.trae && w.trae(q)); luego(() => { const f = E.delVecino(town(), q); if (f && f.e === 2) gracias(f); }, 500); }, 500); return true; }
      if (!e && ((E.estado(t).mis.h && !E.estado(t).mis.v) || Coro.fase(t) === 'gracias')) { siguiente(900); return true; }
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
