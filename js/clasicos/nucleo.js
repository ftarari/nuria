// Juegos de mesa clásicos: lo que es común a todos. Quién se sienta en cada sitio, los turnos, el tiempo, la partida a medias,
// el modo «en la mesa» (la tableta plana en el centro, con lo de cada jugador girado hacia su lado), los carretes y el final.
// Cada juego pone solo sus reglas, su tablero y cómo juegan los rivales. La lista de juegos está en fichas.js.
// En cada sitio, de uno a cuatro, hay una persona o un vecino del pueblo, que lo mueve el móvil. Nada de esto toca las estadísticas ni
// los niveles: se guarda aparte, en «clasicos». Por aquí van también los juegos de siempre cuando se juegan entre varios (js/duelo/).
//
// ---------------- Cómo es un juego ----------------
// Las reglas van aparte, en un archivo sin pantalla y sin azar propio (parchis-reglas.js es el ejemplo). La partida es una lista de
// jugadas: repitiéndolas desde el principio, con la misma semilla, sale el mismo tablero. Eso es lo que se guarda para seguir otro
// día y lo que viajaría para jugar desde distintos aparatos (js/juntos/).
//  reglas  { id, sv,                          sv sube si cambian el estado, las jugadas o lo que hacen: descarta las partidas a medias
//    crea({ n, opts }, azar)                → estado inicial. En opts van también opts.juegan, los sitios ocupados, en orden (en una
//                                             mesa de cuatro puede haber libres), y opts.primero, el que empieza
//    turno(e)                               → sitio al que le toca, o -1 si ha terminado
//    jugadas(e)                             → las que valen ahora. Cortas: { t: 'mueve', f: 2 }
//    aplica(e, jugada, azar)                → estado siguiente, sin tocar e (null si no vale). azar(n): entero de 0 a n-1; azar.baraja(lista)
//    fin(e)                                 → null | { orden: [[sitios], …] del primero al último, puntos: { sitio: 0 a 1 }, detalle: { sitio: 'texto' }, texto }
//    piensa(e, nivel) }                     → la jugada de un rival (1 a 5). Aquí sí vale Math.random
//    El estado son datos sueltos: aguanta JSON.parse(JSON.stringify(e)). Si solo se puede hacer una cosa, aplica la hace en la misma
//    jugada; lo que ha ido pasando puede quedar en e.pasos, para que la pantalla lo cuente.
//  La pantalla es un objeto como el de parchis.js:
//    reglas
//    sitios     { nombres: ['Amarillo', …], colores: [{ c, t }], min, inicio: [0, 2], lado: ['abajo', …], orden: [2, 1, 3, 0] }
//               uno por sitio, en el orden en que se juega (c: color de la ficha, t: texto encima de él) · min: cuántos hacen falta
//               inicio: los que se ocupan la primera vez; el primero es para quien usa la app · lado: 'abajo' o 'arriba', hacia dónde
//               mira en el modo «en la mesa» · orden: cómo se colocan antes de empezar, de dos en dos y de arriba abajo
//    parejas    ({ opts, juegan }) → true si el sitio 0 va con el 2 y el 1 con el 3 (opcional)
//    rival      cinco frases, una por nivel: cómo juega
//    sinNivel   ({ opts }) → true si en esa manera de jugar no se decide nada, y los rivales no tienen nivel (opcional)
//    opciones   [{ key, titulo, def, valores: [[valor, 'Nombre', 'explicación']], si: ({ juegan, varios }) → si se ofrece (opcional) }]
//               varios: si hay más de una persona ante esta pantalla. fila: un dibujo, si va en una línea que abre las opciones, para no alargar la hoja
//    como       ({ opts, juegan, solo }) → lista de textos (con <b>) para «Cómo se juega»
//    segundos   ({ opts, juegan, personas }) → lo que dura una partida, para los carretes
//    tiempo     [corto, normal, largo] en segundos por turno, o nada si no lo admite. Si se agota, el móvil hace la jugada
//    aparte     true si los rivales calculan mucho y tienen que pensar en otro hilo (obrero.js); el id de las reglas es el de su archivo (opcional)
//    cambiaColor true si empieza siempre el sitio 0 (las blancas): en la revancha se cambian los sitios (opcional)
//    tema, prepara, tengo, alAgotar  solo en los juegos entre varios (se explican en js/duelo/juegos.js)
//    monta      (escena, est, g) → dibuja la partida tal como esté y devuelve
//               { pinta(antes, jugada, despues): anima lo que ha pasado (promesa) · activa(i, est): le toca a la persona del sitio i, que
//                 puede tocar; null: a mirar · quita(): al salir (opcional) · espera(): false si ahora no debe correr el tiempo
//                 (opcional) · mira(i, est): le toca a alguien que no juega en esta pantalla (opcional) · agotado(i): la jugada que se hace al acabarse; sin ella, la elige el móvil (opcional) · epilogo(): una
//                 frase para el final (opcional) }
//               La pantalla no cambia el estado: cuando la persona elige llama a g.juega(jugada), y se aplica y se pinta. Es el mismo
//               camino para la jugada propia, la de un rival y la que llegue de otro aparato. Lo lleva js/juntos/partida.js.
//
// ---------------- Lo que recibe la pantalla (g) ----------------
//  g.R (las reglas), g.juegan, g.opts, g.lv (1 a 5), g.mesa (modo «en la mesa»)
//  g.solo           el sitio de la única persona que mira esta pantalla, o null si son varias. A distancia es el suyo, aunque haya más
//                   personas en otros aparatos: sus cartas siempre se ven y no hace falta taparlas entre turnos
//  g.bot(i), g.nombre(i), g.color(i), g.cara(i), g.siguiente(i)
//  g.juega(jugada)  hace una jugada de quien tiene el turno
//  g.tarjeta(i)     la tarjeta del jugador (retrato, nombre y barra del tiempo). Salen solas encima del tablero; si el juego las
//                   quiere en otro sitio, las coloca él en monta(). g.hueco(i): dentro de ella, para lo que quiera poner el juego.
//                   g.nota(i, html): la línea pequeña de debajo del nombre
//  g.voz()          crea la línea donde sale lo que está pasando, para colocarla · g.di(html) escribe en ella
//  g.lejos          true si se juega desde varios aparatos · g.entre: true si hay más de una persona, estén donde estén
//  g.personas, g.lado(i) · g.empieza()  cuenta el tiempo del turno desde ahora: al destapar una mano (js/clasicos/mano.js)
//  g.recuerda(k, v) guarda la opción k para las próximas partidas (quitar los consejos de la partida guiada)
//  g.pausa(ms)      espera; se detiene con una hoja abierta o con la app en segundo plano, y va deprisa si se ha tocado la pantalla
//                   mientras juegan los rivales. g.ritmo(): 1, o menos si hay prisa · g.viva(): false si se ha salido
import { h, tap, toast, openSheet, hideSheet, tapada } from '../ui.js';
import { get, set, settings, saveSettings, recentSet, THEMES } from '../store.js';
import { norm, rnd, esc, listaY, weighted, enEste } from '../util.js';
import { anim, pop, burst, confetti, clearFx, coinRain, still } from '../anim.js';
import { lengthFor, rain, duelWorth, earnDuel, rewardBox, coinsTxt, plusTxt } from '../monedas.js';
import { hastaRetales, premioRetales, cuadroRetales, retalesTxt } from '../retales.js';
import { VECINOS, sitioFoto } from '../encargos-datos.js';
import { CLOCK } from '../reloj.js';
import { semillaNueva, azarDe } from '../juntos/azar.js';
import { partida } from '../juntos/partida.js';
import { hayNube, crea, deja, conoce, conocidos, buzonesDe, como, cajaRevancha, apunta, hojaEspera, hojaSola, cabecera, miNombre, mirando } from '../juntos/pantalla.js';
import { exercise, gameThemes } from '../engine.js';
import { C } from '../content.js';
import { ficha as cosaMia } from '../mio.js';
import { autoTheme as pieTema, buttonsHelp } from '../ayuda.js';
import { CLASICO } from './fichas.js';
import { DUELO } from '../duelo/juegos.js';
import { aparte } from './obrero.js';

const JUEGO = (id) => CLASICO[id] || DUELO[id]; // de mesa y de cartas, o los de siempre entre varios

export const NIVELES = ['Principiante', 'Aficionado', 'Veterano', 'Maestro', 'Leyenda'];
const MESA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="7" width="12" height="10" rx="2"/><path d="M9.500 3.500h5M9.500 20.500h5M2.700 10v4M21.300 10v4"/></svg>';
const LEJOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="7" height="12" rx="1.8"/><rect x="14" y="6" width="7" height="12" rx="1.8"/><path d="M11 10.5h2M11 13.5h2"/></svg>';
const MAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>';

// ---------------- Lo que se guarda ----------------
const todo = () => ({ sitios: {}, nombres: ['Nuria', 'Invitado'], lv: {}, opts: {}, tiempo: {}, mesa: 0, cuenta: {}, primero: {}, save: {}, ...get('clasicos', {}) });
const cambia = (f) => { const x = todo(); f(x); set('clasicos', x); return x; };

// Un sitio: null (libre), { nombre, tipo: 'persona' } o { nombre, tipo: 'movil', v: cuál de los VECINOS, nivel }
const esPersona = (s) => !!s && s.tipo === 'persona', persona = (nombre) => ({ nombre, tipo: 'persona' }), vecino = (v) => ({ nombre: VECINOS[v].n, tipo: 'movil', v });
const personas = (sitios) => sitios.flatMap((s, i) => (esPersona(s) ? [i] : []));
const ocupados = (sitios) => sitios.flatMap((s, i) => (s ? [i] : []));
const V = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Los sitios de la última vez, o los de fábrica: quien usa la app y vecinos enfrente
function sitiosDe(D, id) {
  const x = todo(), n = D.sitios.nombres.length, vale = (g) => Array.isArray(g) && g.length === n && ocupados(g).length >= D.sitios.min && personas(g).length && g.every((s) => !s || esPersona(s) || VECINOS[s.v]);
  // En los juegos entre varios se propone la gente del último que se jugó, sea cual sea
  const g = vale(x.sitios[id]) ? x.sitios[id] : DUELO[id] && vale(x.sitios['*']) ? x.sitios['*'] : null;
  if (g) return g.map((s) => s && { ...s });
  const l = Array(n).fill(null);
  D.sitios.inicio.forEach((s, k) => { l[s] = k ? vecino(k - 1) : persona(x.nombres[0]); });
  return l;
}
function optsDe(D, id, sitios) {
  const x = todo(), g = x.opts[id] || {}, o = {};
  for (const y of D.opciones || []) o[y.key] = y.valores.some(([v]) => v === g[y.key]) ? g[y.key] : y.def;
  // Con dos personas o más, el tiempo por turno viene puesto; si solo hay una, no hace falta meterle prisa
  const varios = personas(sitios).length > 1, t = (x.tiempo[varios ? 'v' : 'u'] || {})[id];
  o.tt = !D.tiempo ? 0 : t === 0 || D.tiempo.includes(t) ? t : varios ? D.tiempo[1] : 0;
  return o;
}
// El nivel que cuenta para los carretes: en lo que es pura suerte, el más bajo
const nivelDe = (D, opts, lv) => (D.sinNivel && D.sinNivel({ opts }) ? 1 : lv);
const alFin = (D, opts) => (D.alAgotar ? D.alAgotar({ opts }) : enEste('Si se acaba, el móvil hace esa jugada por quien tenía el turno.'));
const dura = (s) => { const m = Math.floor(s / 60); return !m ? `${s} segundos` : V(m, 'minuto', 'minutos') + (s % 60 ? ' y medio' : ''); };
const corto = (s) => [s >= 60 && Math.floor(s / 60) + ' min', s % 60 && (s % 60) + ' s'].filter(Boolean).join(' ');
// Con «Lo mío», una foto o una canción que ya no está deja la partida a medias sin poder seguir
const estan = (opts) => (JSON.stringify(opts || {}).match(/mio-[fc]-[a-z0-9]+/g) || []).every((x) => cosaMia(x));
export const aMedias = (id) => { const D = JUEGO(id).juego, s = todo().save[id]; return s && D && s.sv === D.reglas.sv && estan(s.opts) ? s : null; };
const cuentaDe = (id, sitios) => {
  const c = todo().cuenta[id] || {}, l = personas(sitios).map((i) => [sitios[i].nombre, c[norm(sitios[i].nombre)]]).filter(([, r]) => r && r[0]);
  return l.length === 1 ? `${l[0][0]}: ${V(l[0][1][1], 'ganada', 'ganadas')} de ${l[0][1][0]}` : !l.length ? '' : ((x) => x && 'Ganadas: ' + x)(l.filter(([, r]) => l.length < 3 || r[1]).map(([n, r]) => `${n} ${r[1]}`).join(', '));
};
// ¿Cabe el modo «en la mesa»? Hace falta una pantalla de tableta
export const cabeEnMesa = () => Math.min(innerWidth, innerHeight) >= 560;

// ---------------- Lo que se gana ----------------
// Los de mesa y de cartas dan carretes; los de siempre entre varios, monedas, como en solitario
const conMonedas = (id) => !!DUELO[id];
const loQueVale = (id, s, rival) => (conMonedas(id) ? (rival ? `Hasta ${coinsTxt(duelWorth(id, s, rival))}${plusTxt(id)}` : `${coinsTxt(duelWorth(id, s, null))}, gane quien gane${plusTxt(id).replace(' por variar', '')}`)
  : rival ? `Hasta ${retalesTxt(hastaRetales(s, rival))}` : `${retalesTxt(hastaRetales(s, null))}, gane quien gane`);

// ---------------- El reparto de los juegos entre varios ----------------
// Las palabras, las letras o las cartas de una partida las prepara D.prepara() y van en opts.s, con la temática que haya salido en opts.th.
// opts.tema es la elegida (nada: va cambiando sola). A distancia no sale «Lo mío»: esas fotos y canciones solo están en un aparato
const gustos = (l) => { const s = settings(), si = l.filter((t) => s.themes[t] > 0); return (si.length ? si : l).map((t) => [t, s.themes[t] || 1]); };
function sale(id, lejos) {
  const ex = exercise(id); if (ex.themed === 'elegida' || !ex.themed) return null;
  const l = gustos(gameThemes(id).filter((t) => !lejos || t !== 'mio')); return l.length ? weighted(l, ([, w]) => w)[0] : null;
}
function conReparto(id, { lv, sitios, opts }, lejos = false) {
  const D = JUEGO(id).juego; if (!D.prepara) return opts;
  const { s: _s, th: _t, ...o } = opts, juegan = ocupados(sitios), tema = lejos && o.tema === 'mio' ? null : o.tema;
  for (let k = 0; k < 14; k++) {
    const th = tema || sale(id, lejos);
    try { const s = D.prepara({ C, opts: o, juegan, lv, theme: th, mix: gustos(C.themes()), recent: recentSet(), last: k > 9, lejos }); if (s) return { ...o, th, s }; } catch (e) { console.warn('reparto', id, e); }
  }
  return null;
}

// ---------------- Dibujos comunes ----------------
// Retrato de un vecino (los mismos de los encargos) o la inicial de la persona, en el color de su sitio
export function cara(s, cls = '') {
  if (s && s.tipo === 'movil') { const f = h('span', { class: 'en-foto me-cara ' + cls, 'aria-hidden': 'true' }); f.setAttribute('style', sitioFoto(s.v)); return f; }
  return h('span', { class: 'me-cara me-letra ' + cls, 'aria-hidden': 'true' }, s ? (s.nombre.trim()[0] || '?').toUpperCase() : '');
}
const tinta = (el, D, i) => { el.style.setProperty('--pc', D.sitios.colores[i].c); el.style.setProperty('--pt', D.sitios.colores[i].t || '#fff'); return el; };

// ---------------- Las reglas ----------------
// Salen solas antes de la primera partida hasta que se pulsa «Ocultar en adelante», y después quedan en «?»
const clave = (id) => (DUELO[id] ? 'duo:' : 'mesa:') + id;
export const MESA_HELP = [...Object.keys(DUELO), ...Object.keys(CLASICO)].map(clave);
const ocultas = (id) => !!settings().noHelp[clave(id)];
const oculta = (id, v) => { const s = settings(); if (v) s.noHelp[clave(id)] = 1; else delete s.noHelp[clave(id)]; saveSettings(s); };
// Las reglas tal como están las opciones ahora, en una lista de frases (para la hoja de un juego cerrado: js/candados-pantalla.js)
export function comoMesa(id) { const D = JUEGO(id).juego, sitios = sitiosDe(D, id); return D.como({ opts: optsDe(D, id, sitios), juegan: ocupados(sitios), solo: true }); }
export function reglasMesa(ui, id, { opts, sitios }, luego = null) {
  const D = JUEGO(id).juego, P = personas(sitios), juegan = ocupados(sitios);
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, luego ? 'Empezar' : 'Entendido');
  tap(ok, () => { hideSheet(); if (luego) luego(); });
  const off = luego ? h('button', { class: 'pillbtn', type: 'button' }, 'Ocultar en adelante') : null;
  if (off) tap(off, () => { oculta(id, true); toast('Las instrucciones de este juego siguen en el botón «?».', 3200); hideSheet(); luego(); });
  const l = D.como({ opts, juegan, solo: P.length === 1 });
  if (opts.tt) l.push(`Hay <b>${dura(opts.tt)}</b> por turno: la barra bajo el nombre dice lo que queda. ${alFin(D, opts)}`);
  if (juegan.length > P.length) l.push('Mientras juegan los vecinos, toca la pantalla si quieres que vayan más deprisa.');
  openSheet(h('div', { class: 'in du-rules me-reglas', role: 'dialog', 'aria-label': 'Cómo se juega' }, h('div', { class: 'howhead' }, h('h3', {}, luego ? 'Cómo se juega' : JUEGO(id).name), off),
    h('ul', { class: 'howto' }, ...l.map((t) => h('li', { html: t }))), luego || !DUELO[id] ? null : buttonsHelp(id, true),
    luego ? null : h('div', { class: 'list' }, ui.lrow({ title: 'Mostrar al empezar', toggle: { on: !ocultas(id), change: (v) => oculta(id, !v) } })), ok));
}

// ---------------- Antes de empezar ----------------
// Dibuja en «caja» la preparación y devuelve una función que da lo elegido. ui.worth(texto) recibe lo que se puede ganar
export function preparaMesa(caja, id, ui, empieza) {
  const D = JUEGO(id).juego, S = D.sitios;
  const sitios = sitiosDe(D, id), rotulo = (i) => (S.rotulos ? S.rotulos[i] : `Sitio ${S.nombres[i].toLowerCase()}`);
  let tema = null; // la temática elegida (null: va cambiando sola)
  let lv = todo().lv[id] || todo().lv['*'] || 2, opts = optsDe(D, id, sitios), mesa = !!todo().mesa;
  // A distancia: cada persona en su aparato. yo: el nombre de quien está en este
  let lejos = hayNube() && !!todo().lejos, yo = miNombre() || todo().nombres[0];
  const aLejos = (v) => { lejos = v; cambia((x) => { x.lejos = v ? 1 : 0; }); }, miSitio = () => { const P = personas(sitios); return P.find((i) => norm(sitios[i].nombre) === norm(yo)) ?? P[0]; };
  const guardaSitios = () => cambia((x) => { x.sitios[id] = sitios; if (DUELO[id]) x.sitios['*'] = sitios; });

  const pinta = () => {
    const P = personas(sitios), J = ocupados(sitios), bots = J.length - P.length;
    opts = optsDe(D, id, sitios);
    const fuera = lejos && P.length > 1;
    caja.innerHTML = '';
    const sv = aMedias(id);
    if (sv) {
      const b = h('button', { class: 'du-resume', type: 'button' }, h('span', { class: 'lt' }, h('b', {}, 'Seguir la partida a medias'), h('small', {}, listaY(ocupados(sv.sitios).map((i) => sv.sitios[i].nombre)))), h('span', { class: 'chev', html: CHEV }));
      tap(b, () => empieza({ resume: true }));
      caja.append(b);
    }
    const vale = () => ui.worth(loQueVale(id, D.segundos({ opts, juegan: J, personas: P.length }), P.length === 1 ? nivelDe(D, opts, lv) : null));
    const elige = (cls, lista, cur, alElegir) => {
      const g = h('div', { class: cls, role: 'group', style: { '--n': lista.length } });
      for (const [v, lab, sub] of lista) {
        const b = h('button', { type: 'button', 'aria-pressed': String(v === cur) }, h('b', {}, lab), sub ? h('small', {}, sub) : null);
        tap(b, () => { for (const x of g.children) x.setAttribute('aria-pressed', String(x === b)); alElegir(v); vale(); }, 60);
        g.append(b);
      }
      return g;
    };
    // Dónde: todos aquí, o cada uno en su dispositivo. Con quien ya se ha jugado así, la invitación le llega sola; si no, hace falta un código
    if (hayNube()) {
      const otros = P.filter((i) => i !== miSitio()).map((i) => sitios[i].nombre), si = otros.filter((n) => buzonesDe(n).length), no = otros.filter((n) => !buzonesDe(n).length);
      const alguien = () => hojaSitio(J.length === 2 || !sitios.includes(null) ? J.find((i) => !esPersona(sitios[i])) : (S.orden || S.nombres.map((_, k) => k)).find((i) => !sitios[i]), true);
      caja.append(h('section', { class: 'me-parte' }, h('h3', { class: 'section' }, 'Dónde se juega'),
        elige('du-opt me-donde', [[false, 'Aquí', 'Todos en este dispositivo'], [true, 'A distancia', 'Cada uno en el suyo']], fuera, (v) => { if (v === fuera) return; if (v && P.length < 2) { pinta(); alguien(); return; } aLejos(v); pinta(); }),
        fuera ? h('p', { class: 'du-about' }, [si.length ? `A ${listaY(si)} le${si.length > 1 ? 's' : ''} llegará la invitación.` : '', no.length ? `Para ${listaY(no)}, saldrá un código al empezar.` : '', 'Se juega por turnos, sin tener que coincidir.'].filter(Boolean).join(' ')) : null));
    }
    // Los sitios, colocados como en el tablero
    const grid = h('div', { class: 'me-sitios' });
    for (const i of S.orden || S.nombres.map((_, k) => k)) {
      const s = sitios[i];
      const b = h('button', { class: 'me-sitio' + (s ? '' : ' libre'), type: 'button', 'aria-label': `${rotulo(i)}: ${s ? s.nombre + (esPersona(s) ? '' : ', un vecino') : 'libre'}. Cambiar` },
        s ? cara(s) : h('span', { class: 'me-cara me-mas', html: MAS }),
        h('span', { class: 'lt' }, h('b', {}, s ? s.nombre : 'Libre'), h('small', {}, s ? (!esPersona(s) ? enEste('Juega el móvil') : !fuera ? 'Persona' : i === miSitio() ? 'En este dispositivo' : 'En el suyo') : 'Añadir')));
      tap(tinta(b, D, i), () => hojaSitio(i));
      grid.append(b);
    }
    // Cada apartado va en su caja: en pantalla ancha se reparten en dos columnas y ninguno se parte
    const parte = (titulo, ...l) => caja.append(h('section', { class: 'me-parte' }, h('h3', { class: 'section' }, titulo), ...l));
    parte('Quién juega', grid);
    if (bots && !(D.sinNivel && D.sinNivel({ opts }))) {
      const que = h('p', { class: 'du-about' }), di = () => { que.innerHTML = `<b>${NIVELES[lv - 1]}.</b> ${esc(D.rival[lv - 1])}`; };
      parte(bots > 1 ? 'Dificultad de los vecinos' : `Dificultad de ${sitios[J.find((i) => !esPersona(sitios[i]))].nombre}`,
        elige('du-lv', [1, 2, 3, 4, 5].map((n) => [n, String(n)]), lv, (v) => { lv = v; cambia((x) => { x.lv[id] = v; x.lv['*'] = v; }); di(); pop(que, { from: .97, ms: 200 }); }), que);
      di();
    }
    for (const o of D.opciones || []) if (!o.fila && (!o.si || o.si({ juegan: J, varios: P.length > 1 && !fuera }))) parte(o.titulo, elige('du-opt', o.valores, opts[o.key], (v) => { opts[o.key] = v; cambia((x) => { x.opts[id] = { ...(x.opts[id] || {}), [o.key]: v }; }); if (D.sinNivel) pinta(); }));
    const filas = [];
    if (fuera) filas.push(ui.lrow({ svg: LEJOS, tone: 'green', title: 'Tú eres', value: sitios[miSitio()].nombre, onTap: () => ui.choiceSheet('Tú eres', 'En este dispositivo solo se mueve lo tuyo.', P.map((i) => [i, sitios[i].nombre, rotulo(i)]), miSitio(), (i) => { yo = sitios[i].nombre; pinta(); }) }));
    if (D.tiempo && !fuera) {
      const lab = () => (opts.tt ? corto(opts.tt) : 'Sin límite');
      const r = ui.lrow({ svg: CLOCK, tone: 'night', title: 'Tiempo por turno', value: lab(), onTap: () => ui.choiceSheet('Tiempo por turno', alFin(D, opts), [...D.tiempo.map((t, i) => [t, dura(t), ['Para ir ligeros', 'Lo normal', 'Con calma'][i]]), [0, 'Sin límite', 'Cada turno, lo que haga falta']], opts.tt, (t) => { opts.tt = t; const k = P.length > 1 ? 'v' : 'u'; cambia((x) => { x.tiempo[k] = { ...(x.tiempo[k] || {}), [id]: t }; }); r.querySelector('.lv').textContent = lab(); }) });
      filas.push(r);
    }
    for (const o of D.opciones || []) if (o.fila) {
      const lab = () => o.valores.find(([v]) => v === opts[o.key])[1];
      const r = ui.lrow({ svg: o.fila, tone: 'plum', title: o.titulo, value: lab(), onTap: () => ui.choiceSheet(o.titulo, null, o.valores, opts[o.key], (v) => { opts[o.key] = v; cambia((x) => { x.opts[id] = { ...(x.opts[id] || {}), [o.key]: v }; }); r.querySelector('.lv').textContent = lab(); }) });
      filas.push(r);
    }
    const temas = D.tema ? gameThemes(id).filter((t) => !fuera || t !== 'mio') : [];
    if (!temas.includes(tema)) tema = null;
    if (temas.length) {
      const lab = () => (tema ? THEMES[tema].short : 'Automática');
      const r = ui.lrow({ icon: 'temas', tone: 'gold', title: 'Temática', value: lab(), onTap: () => ui.choiceSheet('Temática', null, [[null, 'Automática', pieTema(id, exercise(id).themed === 'elegida')], ...[...temas].sort((a, b) => (b === 'mio') - (a === 'mio')).map((t) => [t, THEMES[t].name])], tema, (t) => { tema = t; r.querySelector('.lv').textContent = lab(); }) });
      filas.push(r);
    }
    if (P.length > 1 && !fuera && !DUELO[id] && cabeEnMesa()) filas.push(ui.lrow({ svg: MESA, tone: 'gold', title: 'La pantalla en el centro de la mesa', sub: 'Lo de cada jugador, girado hacia su lado', toggle: { on: mesa, change: (v) => { mesa = v; cambia((x) => { x.mesa = v ? 1 : 0; }); } } }));
    if (filas.length) caja.append(h('div', { class: 'list mt' }, ...filas));
    const c = cuentaDe(id, sitios); if (c) caja.append(h('p', { class: 'du-hist' }, c));
    vale();
  };

  // Quién se sienta en el sitio i: una persona, un vecino o nadie. deLejos: se busca con quién jugar en otro aparato
  function hojaSitio(i, deLejos = false) {
    const s = sitios[i], lejano = deLejos || (lejos && personas(sitios).length > 1 && i !== miSitio()), otros = sitios.filter((_, k) => k !== i), ultima = esPersona(s) && !otros.some(esPersona);
    const cierra = (nuevo) => { if (deLejos) aLejos(true); sitios[i] = nuevo; guardaSitios(); hideSheet(); pinta(); };
    const x = todo(), libre = (n) => !otros.some((o) => esPersona(o) && norm(o.nombre) === norm(n));
    const campo = h('input', { type: 'text', maxlength: '12', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', placeholder: lejano ? 'Escribe su nombre' : 'Escribe el nombre', 'aria-label': 'Nombre', value: esPersona(s) ? s.nombre : '' });
    const pon = () => { const n = campo.value.trim(); if (!n) { campo.focus(); return; } if (!libre(n)) { toast('Ese nombre ya está en otro sitio.'); return; } cambia((y) => { y.nombres = [...y.nombres.filter((z) => norm(z) !== norm(n)), n].slice(-6); if (norm(n) === 'nuria') y.nombres = [n, ...y.nombres.filter((z) => norm(z) !== 'nuria')]; }); cierra(persona(n)); };
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') pon(); });
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Sentar'); tap(ok, pon);
    // Con quien ya se ha jugado a distancia, basta tocar su nombre
    const amigos = lejano ? conocidos().filter((n) => libre(n) && norm(n) !== norm(yo)).slice(0, 6) : [];
    const elegir = amigos.map((n) => { const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': String(esPersona(s) && norm(s.nombre) === norm(n)) }, cara(persona(n)), h('span', { class: 'ct' }, h('b', {}, n), h('small', {}, 'Le llega la invitación a su NurIA'))); tap(b, () => cierra(persona(n))); return b; });
    const rapidos = x.nombres.filter((n) => libre(n) && !amigos.some((a) => norm(a) === norm(n)) && !(esPersona(s) && s.nombre === n)).map((n) => { const b = h('button', { class: 'pillbtn', type: 'button' }, n); tap(b, () => cierra(persona(n))); return b; });
    const vec = h('div', { class: 'me-vecinos' }, ...VECINOS.map((v, q) => {
      const ya = otros.some((o) => o && o.v === q), b = h('button', { type: 'button', disabled: ya, 'aria-pressed': String(!!s && s.v === q) }, cara(vecino(q)), h('span', {}, v.n));
      if (!ya) tap(b, () => cierra(vecino(q))); return b;
    }));
    const quita = s && !ultima && !deLejos && ocupados(sitios).length > S.min ? h('button', { class: 'btn sec mt', type: 'button' }, 'Dejar el sitio libre') : null;
    if (quita) tap(quita, () => cierra(null));
    const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, hideSheet);
    openSheet(tinta(h('div', { class: 'in me-quien' }, h('h3', {}, deLejos ? '¿Con quién vas a jugar?' : rotulo(i)),
      lejano && amigos.length ? h('div', { class: 'choices me-amigos' }, ...elegir) : null, deLejos && !amigos.length ? h('p', { class: 'ex' }, 'Jugará desde su dispositivo. La primera vez, con un código que saldrá al empezar; después, le llegará la invitación.') : h('h4', {}, amigos.length ? 'Otra persona, con un código la primera vez' : 'Una persona'), h('div', { class: 'me-nombre' }, campo, ok), rapidos.length ? h('div', { class: 'me-rapidos' }, ...rapidos) : null,
      ...(deLejos ? [] : ultima ? [h('p', { class: 'du-note' }, 'Tiene que jugar al menos una persona.')] : [h('h4', {}, enEste('Un vecino, que lo mueve el móvil')), vec]), quita, no), D, i));
  }
  pinta();
  return () => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); guardaSitios(); const fuera = lejos && personas(sitios).length > 1; return { lv, sitios: sitios.map((s) => s && (esPersona(s) ? { ...s } : { ...s, nivel: lv })), opts: { ...opts, ...(tema ? { tema } : {}), ...(fuera ? { tt: 0 } : {}) }, mesa: mesa && !fuera && !DUELO[id] && personas(sitios).length > 1 && cabeEnMesa(), yo: fuera ? miSitio() : null }; };
}

// Lo más que da ahora un juego, con los sitios y las opciones de la última vez, para la pantalla «Las monedas»
export function valeMesa(id) {
  const D = CLASICO[id].juego, sitios = sitiosDe(D, id), P = personas(sitios), lv = todo().lv[id] || todo().lv['*'] || 2;
  const opts = optsDe(D, id, sitios), s = D.segundos({ opts, juegan: ocupados(sitios), personas: P.length }), solo = P.length === 1, suerte = D.sinNivel && D.sinNivel({ opts });
  return { n: hastaRetales(s, solo ? nivelDe(D, opts, lv) : null), sub: `${lengthFor(s).name}, ${solo ? (suerte ? 'pura suerte' : 'rival ' + NIVELES[lv - 1].toLowerCase()) : 'entre ' + P.length}` };
}

// ---------------- La partida ----------------
const MARGEN = 2500, GESTO = 5000; // lo que tarda en empezar a correr, y lo que se espera a que levante el dedo quien está jugando
// ---- A distancia (js/juntos/pantalla.js) ----
// Lo que se manda a la nube al crear una partida. Con eso y las jugadas, cada aparato la reconstruye entera
function paraNube(id, { lv, sitios, opts: elegidas, primero }) {
  const D = JUEGO(id).juego, opts = conReparto(id, { lv, sitios, opts: elegidas }, true); if (!opts) throw Object.assign(new Error('sin reparto'), { que: 'reparto' });
  const juegan = ocupados(sitios), semilla = semillaNueva(), o = { ...opts, tt: 0, juegan, primero: D.cambiaColor ? 0 : juegan.includes(primero) ? primero : empiezaCon(id, juegan) };
  return { juego: id, nombre: JUEGO(id).name, el: JUEGO(id).el || JUEGO(id).name, sv: D.reglas.sv, lv, opts: o, puestos: sitios, semilla, t: D.reglas.turno(D.reglas.crea({ n: sitios.length, opts: o }, azarDe(semilla, -1))) };
}
export const creaLejos = async (id, conf) => ({ ...await crea(paraNube(id, conf), conf.yo), nueva: true }); // con «avisados»: a quién le ha llegado la invitación
// ¿Puede esta versión de la app seguir una partida que viene de otro aparato? true, o por qué no
// opts: las de la partida, para ver si está aquí todo lo que usa (sus palabras, sus imágenes)
export function sabeMesa(id, sv, opts = {}) {
  const x = JUEGO(id), aqui = x && x.juego.reglas.sv;
  if (!x || aqui < sv) return 'Para esta partida hace falta la última versión de NurIA. Actualízala en «Ajustes», «Acerca de NurIA».';
  if (aqui !== sv) return 'Esa partida se creó con una versión anterior de NurIA. Hay que actualizarla en el otro dispositivo y empezar otra.';
  return x.juego.tengo ? x.juego.tengo(opts, C) : true;
}


// conf: lo que da preparaMesa(), { resume: true } para seguir la que está a medias, o { sala, ficha } para una a distancia
// ui: { app, layout, closeBtn, lrow, go, back, pueblo, setBack, options, encargo }
export function abreMesa(ui, id, conf0) {
  let quita = () => {}, dicho = false;
  const pon = (conf) => { quita(); quita = mesaDe(ui, id, { ...conf, dicho }, pon); dicho = true; };
  pon(conf0);
  return () => quita();
}

function mesaDe(ui, id, conf, otra) {
  const D = JUEGO(id).juego, R = D.aparte ? aparte(D.reglas) : D.reglas, S = D.sitios, sv = conf.resume ? aMedias(id) : null;
  const sala = conf.sala || null, ficha = conf.ficha, cab = sala && sala.cab;
  const { lv, sitios, opts: puestas } = sala ? { lv: cab.lv, opts: cab.opts, sitios: cab.puestos } : sv || conf, opts = sala || sv ? puestas : conReparto(id, conf), mesa = sala ? false : sv ? !!todo().mesa && personas(sitios).length > 1 && cabeEnMesa() : conf.mesa;
  if (!opts) { toast('Este juego no se puede preparar ahora mismo. Prueba con otra temática.', 3600); setTimeout(ui.options, 0); return () => {}; }
  const juegan = ocupados(sitios), P = personas(sitios), solo = P.length === 1 ? P[0] : null;
  const mios = sala ? ficha.mios : P, mio = (i) => mios.includes(i); // los sitios que se juegan en este aparato
  let muerta = false, fin = false, cortada = false, prisa = false, premio = null, enc = null, rev = null, esperan = null; // rev: la caja de la revancha; esperan: pone al día la hoja de espera
  const suerte = !!D.sinNivel && D.sinNivel({ opts }), parejas = !!D.parejas && D.parejas({ opts, juegan });
  const primero = sala ? opts.primero : sv ? sv.primero : D.cambiaColor ? 0 : juegan.includes(conf.primero) ? conf.primero : empiezaCon(id, juegan);
  let turno = primero, T0 = -1, P0 = null; // P0: la partida (js/juntos/partida.js), con sus reglas y sus jugadas
  // A distancia, la app juega en lugar de quien ha dejado la partida, y de quien ha dicho que no puede, salvo que lo hayan dicho todos
  const falta = (i) => (sala && esPersona(sitios[i]) && !mio(i) ? sala.ausente(i) : ''), suple = (i) => falta(i) === 'sale' || (falta(i) === 'no' && P.some((q) => !mio(q) && falta(q) !== 'no'));

  const salir = () => {
    if (fin) { hideSheet(); ui.back(); return; }
    if (sala) { // no se pierde nada: está en la nube y en la lista de partidas
      if (P0.enRed) { ui.back(); return; }
      const aqui = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Esperar aquí'), fuera = h('button', { class: 'btn sec mt', type: 'button' }, 'Salir'); tap(aqui, hideSheet); tap(fuera, () => { hideSheet(); ui.back(); });
      openSheet(h('div', { class: 'in' }, h('h3', {}, 'Tu jugada no ha salido todavía'), h('p', { class: 'ex' }, 'No hay conexión. Si sales, se mandará cuando abras NurIA con conexión, si nadie ha movido antes.'), aqui, fuera));
      return;
    }
    const sigue = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando'), luego = h('button', { class: 'btn sec mt', type: 'button' }, 'Salir y seguirla otro día'), ya = h('button', { class: 'btn ghost mt', type: 'button' }, 'Terminar ahora');
    tap(sigue, hideSheet); tap(luego, () => { hideSheet(); ui.back(); });
    tap(ya, () => { hideSheet(); fin = cortada = true; cambia((x) => { delete x.save[id]; }); ui.back(); });
    openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Quieres salir?'), h('p', { class: 'ex' }, 'Al salir, la partida queda guardada tal como está. Si la terminas ahora, se pierde y no cuenta ni da ' + (conMonedas(id) ? 'monedas.' : 'carretes.')), sigue, luego, ya));
  };
  const ayuda = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?');
  tap(ayuda, () => reglasMesa(ui, id, { opts, sitios }));
  ui.app.innerHTML = '';
  hideSheet(); clearFx();
  const linea = sala ? cabecera(ficha) : null; // a quién se espera
  const w = ui.layout({ bar: h('header', { class: 'appbar play' }, ui.closeBtn('Salir de la partida', salir), h('div', { class: 'bt' }, h('h1', {}, JUEGO(id).name), h('div', { class: 'bs' }, linea ? linea.texto : juegan.length > P.length && !suerte ? `Rivales: ${NIVELES[lv - 1].toLowerCase()}` : V(juegan.length, 'jugador', 'jugadores'))), linea ? linea.boton : null, ayuda), cls: DUELO[id] ? 'play duel' : 'play clasico' + (mesa ? ' en-mesa' : '') });
  ui.setBack(salir);

  // ---- Tarjetas de los jugadores ----
  const tarjetas = {};
  for (const i of juegan) {
    const barra = opts.tt && esPersona(sitios[i]) ? h('i') : null, hueco = h('span', { class: 'me-hueco' });
    const el = tinta(h('div', { class: `me-j s${i} ${S.lado[i]}` }, cara(sitios[i]), h('span', { class: 'me-quien' }, h('b', {}, sitios[i].nombre), h('small')), hueco, barra ? h('span', { class: 'du-time', 'aria-hidden': 'true' }, barra) : null), D, i);
    tarjetas[i] = { el, hueco, barra, nota: el.querySelector('small') };
  }
  const escena = h('div', { class: DUELO[id] ? `stage duel du-${id} n${juegan.length}` : `stage mesa-clasica me-${id} n${juegan.length}` }), voces = [];
  const voz = (cls = '') => { const e = h('div', { class: 'me-di ' + cls, 'aria-live': cls ? 'off' : 'polite' }); voces.push(e); return e; };
  w.append(escena);

  // ---- Tiempo del turno: solo corre mientras se espera a una persona ----
  const T = opts.tt * 1000 || 0, aviso = Math.min(15000, Math.max(5000, T / 5));
  let queda = 0, corre = false, antes = 0, dedo = 0, tocado = false, quietos = 0, api = null;
  const pintaT = () => { const t = tarjetas[turno]; if (!t.barra) return; t.barra.style.transform = `scaleX(${Math.max(0, Math.min(1, queda / T)).toFixed(4)})`; t.el.classList.toggle('fin', queda < aviso); };
  function pausada() {
    quietos = 0; queda = T; pintaT();
    const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando'); tap(ok, hideSheet);
    openSheet(h('div', { class: 'in' }, h('h3', {}, 'Partida en pausa'), h('p', { class: 'ex' }, `Hace un rato que nadie toca la pantalla. Al seguir, ${sitios[turno].nombre} tiene otra vez todo el tiempo.`), ok));
  }
  function tic() {
    const t = performance.now(), dt = Math.min(t - antes, 1000); antes = t;
    if (!corre || P0.toca == null || muerta || fin || tapada() || document.hidden || (api.espera && !api.espera())) return;
    if (queda > 0) { queda -= dt; pintaT(); }
    if (queda > 0 || (dedo && t - dedo < GESTO)) return;
    if (tocado) quietos = 0; else if (++quietos > 1) { pausada(); return; }
    agotado();
  }
  const baja = () => { dedo = performance.now(); tocado = true; if (!mio(turno) && !fin) prisa = true; }, sube = () => { dedo = 0; };
  escena.addEventListener('pointerdown', baja, true);
  for (const e of ['pointerup', 'pointercancel']) window.addEventListener(e, sube, true);
  const reloj = T ? setInterval(tic, 200) : 0;

  const pinta = () => { for (const i of juegan) { const t = tarjetas[i].el; t.classList.toggle('on', i === turno && !fin); t.classList.toggle('fin', false); } escena.style.setProperty('--pc', S.colores[turno].c); escena.style.setProperty('--pt', S.colores[turno].t || '#fff'); };
  // A distancia no se guarda la partida, que está en la nube: se apunta en la lista cómo va, hasta dónde se ha visto y lo que falte por mandar
  const gano = (e) => { const f = R.fin(e); return !f ? '' : f.orden.length === 1 ? 'Habéis empatado' : `${f.orden[0].length > 1 ? 'Ganaron' : 'Ganó'} ${listaY(f.orden[0].map((i) => sitios[i].nombre))}`; };
  const alDia = () => { const cola = P0.pendientes; if (muerta) { apunta(ficha, { cola }); return; } apunta(ficha, { t: P0.turno, d: gano(P0.estado), visto: P0.hechas, cola, rev: false, ...como(sala, ficha) }); };
  // Quién ha entrado, quién ha dicho que no y quién lo ha dejado, desde la última vez que se miró
  const quita2 = () => { deja(ficha.codigo); ui.back(); };
  let sabido = null;
  function gente() {
    const v = P.filter((i) => !mio(i)).map((i) => [i, falta(i) || (sala.sitios[i] ? 'si' : '')]), nuevo = sabido ? v.filter(([, q], k) => q !== sabido[k][1]) : []; sabido = v; conoce(sala, mios);
    if (muerta || fin || (esperan && esperan()) || !v.length) return;
    if (v.every(([, q]) => q === 'no')) { if (nuevo.length) { hideSheet(); hojaSola(ficha, listaY(v.map(([i]) => sitios[i].nombre)), v.length, quita2); } return; }
    for (const [i, q] of nuevo) toast(q === 'si' ? `${sitios[i].nombre} ya está en la partida.` : `${sitios[i].nombre} ${q === 'no' ? 'ahora no puede' : 'ha dejado la partida'}. La app juega en su lugar.`, 3600);
  }
  const espera = () => { if (!muerta) linea.pon({ turno: P0.turno, mio: mio(P0.turno), bot: P0.turno >= 0 && g.bot(P0.turno), enRed: P0.enRed, sala }); };
  const guarda = () => { if (sala) { alDia(); return; } if (!fin && !muerta) cambia((x) => { x.save[id] = { sv: R.sv, lv, primero, ...P0.guarda(), t: Date.now() }; }); };
  const g = {
    id, R, juegan, opts, lv, mesa, lejos: !!sala, entre: P.length > 1, solo: sala ? mios[0] : solo, primero, escena, personas: mios, lado: (i) => S.lado[i],
    bot: (i) => !esPersona(sitios[i]) || suple(i), nombre: (i) => sitios[i].nombre, color: (i) => S.colores[i], cara: (i, cls) => cara(sitios[i], cls),
    tarjeta: (i) => tarjetas[i].el, hueco: (i) => tarjetas[i].hueco, nota: (i, html) => { tarjetas[i].nota.innerHTML = html; }, voz,
    get est() { return P0.estado; },
    viva: () => !muerta && !fin,
    ritmo: () => (prisa ? .3 : 1),
    siguiente: (i) => juegan[(juegan.indexOf(i) + 1) % juegan.length],
    pausa: (ms) => new Promise((ok) => { const paso = () => { if (muerta || cortada) return; if (tapada() || document.hidden) { setTimeout(paso, 200); return; } ok(); }; setTimeout(paso, ms * g.ritmo()); }),
    di(html, cls = '') { for (const v of voces) { v.innerHTML = html; v.classList.toggle('aviso', cls === 'aviso'); v.classList.remove('guia'); if (html) pop(v, { from: .98, ms: 160 }); } },
    empieza() { if (T) { queda = T + MARGEN; antes = performance.now(); pintaT(); } }, // el turno se cuenta desde ahora: para lo que hay que destapar
    recuerda: (k, v) => cambia((x) => { x.opts[id] = { ...(x.opts[id] || {}), [k]: v }; }), // cambia una opción para las próximas partidas
    juega: (j) => { if (!fin && !muerta) { api.activa(null, P0.estado); P0.juega(j); } },
  };
  // Ha cambiado algo: el turno, o si ya puede jugar quien lo tiene
  function sigue() {
    if (sala) { alDia(); espera(); gente(); if (rev) rev.mira(); }
    if (muerta || fin) return;
    const f = R.fin(P0.estado);
    if (f) { acaba(f); return; }
    const i = P0.turno;
    if (mio(i)) prisa = false;
    if (i !== T0) { T0 = turno = i; pinta(); if (T) { queda = T + MARGEN; tocado = false; corre = esPersona(sitios[i]); pintaT(); } }
    if (P0.toca != null) api.activa(P0.toca, P0.estado);
    else if (api.mira && !mio(i)) api.mira(i, P0.estado);
    else if (sala && !mio(i) && esPersona(sitios[i]) && !voces.some((v) => v.innerHTML)) g.di(`Le toca a <b>${esc(g.nombre(i))}</b>.`);
  }
  // Se acabó el tiempo: el móvil hace una jugada corriente, y el tiempo vuelve a empezar si sigue siendo su turno
  async function agotado() {
    queda = T; g.di(`Se acabó el tiempo de <b>${esc(g.nombre(turno))}</b>.`, 'aviso');
    const k = P0.hechas, j = api.agotado ? api.agotado(turno) : await R.piensa(P0.estado, 3); if (!muerta && P0.hechas === k) g.juega(j);
  }
  function acaba({ orden, puntos = {}, detalle = {}, texto = '' }) {
    fin = true; pinta();
    const L = orden, ganan = L[0], de = (i) => puntos[i] ?? (ganan.includes(i) ? 1 : 0);
    if (sala) { if (ficha.cobrada) { g.pausa(500).then(() => final(L, detalle, texto)); return; } apunta(ficha, { cobrada: 1 }); } // ya se contó: solo se vuelve a ver cómo quedó
    cambia((x) => {
      if (!sala) delete x.save[id];
      x.primero[id] = primero;
      const c = x.cuenta[id] || (x.cuenta[id] = {});
      for (const i of P) if (!falta(i)) { const r = c[norm(sitios[i].nombre)] || (c[norm(sitios[i].nombre)] = [0, 0]); r[0]++; if (L.length > 1 && ganan.includes(i)) r[1]++; }
    });
    // Carretes: contra los vecinos, según lo cerca que se haya quedado del mejor de ellos; con más personas, gane quien gane
    const rivales = juegan.filter((i) => i !== solo && !(parejas && (i + solo) % 2 === 0));
    const gana = solo != null && L.length > 1 && ganan.includes(solo), empata = solo != null && (L.length === 1 || ganan.some((i) => rivales.includes(i))) && ganan.includes(solo);
    const otro = solo == null ? 0 : Math.max(.001, ...rivales.map(de)), yo = solo == null ? 0 : empata ? otro : gana ? otro + .01 : Math.min(de(solo), otro * .99);
    const cuenta = { id, secs: D.segundos({ opts, juegan, personas: P.length }), rival: solo == null ? null : nivelDe(D, opts, lv), name: rivales.length > 1 ? 'los vecinos' : solo == null ? '' : g.nombre(rivales[0]), mine: solo == null ? 1 : Math.round(yo * 1000), other: solo == null ? 1 : Math.round(otro * 1000) };
    // Las monedas, como en solitario: si nadie ha hecho nada, no las hay
    if (conMonedas(id) && (solo == null ? !juegan.some(de) : !de(solo))) cuenta.mine = cuenta.other = 0;
    premio = conMonedas(id) ? earnDuel(cuenta) : premioRetales(cuenta);
    enc = ui.encargo ? ui.encargo(id, (premio.base ?? premio.n) > 0) : null;
    g.pausa(900).then(() => final(L, detalle, texto));
  }

  function final(L, detalle, texto) {
    ui.setBack(salir);
    const ganan = L[0], nombres = listaY(ganan.map(g.nombre)), bien = ganan.some((i) => esPersona(sitios[i]));
    const tit = L.length === 1 ? '¡Empate!' : solo != null && ganan.includes(solo) ? '¡Has ganado!' : ganan.length > 1 ? `Ganan ${nombres}` : `${bien ? '¡Gana ' + nombres + '!' : 'Esta vez gana ' + nombres}`;
    const op = h('button', { class: 'btn ghost small', type: 'button' }, 'Opciones'), out = h('button', { class: 'btn ghost small', type: 'button', 'data-back': true }, ui.pueblo ? 'Volver al pueblo' : 'Otros juegos');
    const t0 = Date.now(), pulsa = (b, f) => tap(b, () => { if (Date.now() - t0 > 500) f(); });
    let re, mide = () => {};
    if (!sala) { re = h('button', { class: 'btn', type: 'button' }, 'Revancha'); pulsa(re, () => { hideSheet(); otra(D.cambiaColor ? { lv, opts, sitios: [sitios[1], sitios[0]], mesa } : { lv, opts, sitios, mesa, primero: g.siguiente(primero) }); }); } else {
      // A distancia se pide, y los demás dicen si quieren. Juegan los mismos, menos quien haya dejado la partida, que ya no está para contestar
      const van = sitios.map((s, i) => (falta(i) ? null : s)), otros = van.some((s, i) => esPersona(s) && !mio(i));
      if (rev) rev.quita();
      rev = !otros ? null : cajaRevancha(ficha, sala, { nueva: () => paraNube(id, { lv, sitios: D.cambiaColor ? [sitios[1], sitios[0]] : ocupados(van).length >= S.min ? van : sitios, opts, primero: g.siguiente(primero) }), alEntrar: (x) => { hideSheet(); otra(x); }, sabe: sabeMesa, alCambiar: () => mide() });
      re = rev && rev.el;
    }
    pulsa(op, () => { hideSheet(); ui.options(); });
    pulsa(out, () => { hideSheet(); if (ui.pueblo) ui.back(); else ui.go('juegos'); });
    let puesto = 0;
    const lista = h('ol', { class: 'me-orden' }, ...L.flatMap((l) => { puesto++; const n = puesto; puesto += l.length - 1; return l.map((i) => tinta(h('li', { class: n === 1 ? 'uno' : '' }, h('i', {}, String(n)), cara(sitios[i]), h('b', {}, g.nombre(i)), h('span', { html: detalle[i] || '' })), D, i)); }));
    const c = cuentaDe(id, sitios);
    const box = h('div', { class: 'in du-end me-final' + (bien ? '' : ' bad'), role: 'dialog', 'aria-live': 'assertive' }, h('h3', {}, tit), lista, (texto = (api.epilogo && api.epilogo()) || texto) ? h('div', { class: 'ex', html: texto }) : null, c ? h('p', { class: 'du-hist' }, c) : null,
      premio && (premio.n || solo != null) ? h('div', { html: conMonedas(id) ? rewardBox(premio) : cuadroRetales(premio) }) : null, enc ? h('div', { html: enc.html }) : null, re, h('div', { class: 'gbar' }, op, out));
    const vista = escena.closest('.view');
    escena.style.flex = `0 0 ${escena.offsetHeight}px`;
    openSheet(box, { modal: false });
    mide = () => { if (vista && box.isConnected) { vista.style.setProperty('--sheet', box.offsetHeight + 'px'); vista.classList.add('has-sheet'); } }; mide();
    if (premio && premio.n) coinRain(box.querySelector('.reward'), rain(premio), conMonedas(id));
    if (bien) { confetti(); burst(lista.children[0], { n: 18, spread: 90, delay: 200 }); }
  }

  window.__mesa = { id, g, R, get P() { return P0; }, get est() { return P0.estado; }, get api() { return api; }, get queda() { return queda; }, set queda(ms) { queda = ms; } }; // para las pruebas automáticas
  // Las tarjetas y la frase salen encima del tablero, si el juego no las coloca en otro sitio
  function coloca(e) {
    const arriba = h('div', { class: 'me-arriba' });
    escena.append(arriba);
    api = D.monta(escena, e, g);
    for (const i of juegan) if (!tarjetas[i].el.isConnected) arriba.append(tarjetas[i].el);
    if (!voces.length) arriba.after(voz());
    if (!arriba.children.length) arriba.remove();
  }
  P0 = partida(R, sala ? { semilla: cab.semilla, opts, sitios } : sv ? { semilla: sv.semilla, opts: sv.opts, sitios, jugadas: sv.jugadas } : { semilla: semillaNueva(), opts: { ...opts, juegan, primero }, sitios, jugadas: [] }, {
    mios, sala, suple, muchas: DUELO[id] ? 10 : 40, cambia: sigue, desde: sala ? ficha.visto || 0 : null, cola: sala ? ficha.cola || [] : [],
    ...(sala ? { cuenta: (antes, j, e) => gano(e), falla: () => { toast('Esta partida no se puede seguir aquí. Mira si hay una versión nueva de NurIA.', 5000); ui.back(); } } : {}),
    piensa: () => g.pausa((still() ? 300 : 380 + rnd(320)) * (D.calma || 1)),
    async pinta(antes, j, e) { if (muerta) return; guarda(); api.activa(null, antes); await api.pinta(antes, j, e); },
    rehecha: (e) => { if (muerta) return; if (api.quita) api.quita(); escena.innerHTML = ''; voces.length = 0; for (const i of juegan) tarjetas[i].hueco.replaceChildren(); T0 = -1; coloca(e); },
  });
  coloca(P0.estado);
  turno = Math.max(0, P0.turno); pinta();
  if (sala) { mirando.add(ficha.codigo); alDia(); espera(); gente(); }
  const ya = () => { if (muerta) return; if (conf.nueva && !conf.dicho) esperan = hojaEspera(ficha, sala, conf.avisados, () => { if (!muerta) P0.empieza(); }, quita2); else P0.empieza(); };
  if (sv || conf.dicho || ocultas(id) || (sala && P0.hechas)) ya(); else reglasMesa(ui, id, { opts, sitios }, ya);
  return () => { muerta = true; P0.cierra(); if (rev) rev.quita(); if (sala) mirando.delete(ficha.codigo); clearInterval(reloj); for (const e of ['pointerup', 'pointercancel']) window.removeEventListener(e, sube, true); if (api && api.quita) api.quita(); clearFx(); };
}

// Quién empieza: la primera vez, a suertes; después, el siguiente al que empezó la partida anterior
function empiezaCon(id, juegan) { const u = todo().primero[id], k = juegan.indexOf(u); return u == null ? juegan[rnd(juegan.length)] : k < 0 ? juegan[0] : juegan[(k + 1) % juegan.length]; }
