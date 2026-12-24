// Mi pueblo: un pueblo de la sierra, inspirado en Guadalcanal, que crece con las partidas.
// Se gana plata con cada reto; nunca se pierde nada y no hay que «cuidarlo» a diario.
// Aquí está la pantalla (bandejas y botones). Las reglas y los datos están en pueblo-datos.js y la vista 3D,
// que solo se carga al entrar, en pueblo3d.js.
import { h, tap, toast, ICON } from './ui.js';
import { get, set, settings } from './store.js';
import { dayKey, esc } from './util.js';
import { N, CATS, BUILD, STREETS, LEVELS, byId, dims, objDims, canGrow, level, price, NEEDS, growth, town, saveTown, population, capacity, townTitle, harvestOf, paid, cells, frontage, canPlace, findSpot, farSpot, statusOf, addObj, removeObj, nuevaV, iglesiaMayor, ponMayor, IGLESIAS, line, planStreet, setStreets, towns, freeName, newTown, openTown, renameTown, removeTown, setDif, NAME_MAX, SITIO_MAX, llamado, ponNombre, terrain, parcelOf, parcelXY, PS, FIELDS, fieldOf, setField, ampliables, tieneErmita, enErmita, sitioErmita, recinto, ERMITA, K_ERMITA, linked, landPrice, landLeft, buyLand, shape, tilted } from './pueblo-datos.js';
import { hogar, edificio, plano, siSeMueve } from './casa-datos.js';
import { panelGraficos, enBreve } from './graficos.js';
import { pasear, saludo } from './paseo.js';
import { VOLUMENES, volumen, ponVolumen, fuerza } from './ambiente-volumen.js';
import { calla as callaMusica } from './musica-fondo.js';
import { efecto } from './efectos.js';
import { enLaCalle, invita, invitado } from './personajes-datos.js';
import { crearTarjeta, LAPIZ } from './gente-tarjeta.js';
import { crearDespacho, resumen } from './encargos-pantalla.js';
import { avisos } from './encargos.js';
import { VECINOS } from './encargos-datos.js';
import { FIESTAS, elegida, elige, deHoy, verDe, explica, novedad, falta, pendiente, saleSiempre, eligeHermandad, LAS_HERMANDADES, romeriaElegida, eligeRomeria, LAS_ROMERIAS } from './fiestas.js';
import { COIN, num, coinsTxt } from './monedas.js';
import { baremo } from './baremo.js';

export { population, townTitle };
const rv = () => Math.floor(Math.random() * 1000);
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const streetCost = (b) => `${coinsTxt(b.cost)} por casilla.`;

// ---------------- Tarjeta de la pantalla de inicio ----------------
const SIERRA = '<svg class="sierra" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V38l30-14 22 10 30-24 26 16 24-12 30 20 26-14 34 18 28-12 30 14 20-6v46z" fill="#C9D3C0"/><path d="M0 60V46l40-10 30 8 36-16 30 12 28-8 36 14 30-10 40 12 30-6v18z" fill="#A9B99B"/></svg>';
const MINI = '<svg viewBox="0 0 300 120" aria-hidden="true" preserveAspectRatio="xMidYMax meet"><g fill="#F4F0E7"><path d="M60 70h46v34H60z"/><path d="M118 62h52v42h-52z"/><path d="M182 74h44v30h-44z"/></g><g fill="#B9643F"><path d="M54 72l29-18 29 18z"/><path d="M112 64l32-20 32 20z"/><path d="M176 76l28-16 28 16z"/></g><path d="M196 30h20v74h-20z" fill="#D2C29F"/><path d="M194 30l12-12 12 12z" fill="#5E8E9A"/><g fill="#2F5E46"><rect x="78" y="86" width="10" height="18"/><rect x="138" y="84" width="12" height="20"/></g><g fill="#919E70"><circle cx="34" cy="96" r="12"/><circle cx="258" cy="94" r="13"/></g></svg>';
// Foto del pueblo abierto (o la pequeña de la lista, mientras no se haga otra)
const isPhoto = (u) => typeof u === 'string' && u.startsWith('data:image/');
const smallPhoto = (id) => { const u = (get('pueblosFotos', {}) || {})[id]; return isPhoto(u) ? u : null; };
export function townTile(go) {
  const t = town(), p = population(t), big = get('puebloFoto', null), foto = isPhoto(big) ? big : smallPhoto(t.id);
  // Con varios pueblos se ve cuál está abierto
  const name = towns().length > 1 ? t.name : 'Tu pueblo';
  const art = foto ? h('img', { class: 'tt-photo', src: foto, alt: '' }) : h('div', { class: 'tt-art', html: SIERRA + MINI });
  const piden = resumen(t);
  const b = h('button', { class: 'tile tt', type: 'button', 'aria-label': `${name}: ${townTitle(p)}, ${p} vecinos, ${coinsTxt(t.plata)} de plata${piden ? `. ${piden}` : ''}` },
    art, piden ? h('span', { class: 'tt-en' }, piden) : null,
    h('span', { class: 'tt-txt' }, h('b', {}, name), h('small', {}, `${townTitle(p)} · ${p} vecinos`), h('span', { class: 'coins', html: `${COIN}<b>${num(t.plata)}</b>` })));
  tap(b, () => go('pueblo'));
  return b;
}

// ---------------- Iconos de la pantalla ----------------
const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  rotL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
  rotR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/><circle cx="12" cy="12" r="2.6"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 9a3 3 0 0 1 5.8 1c0 2-3 2.6-3 4.5"/><path d="M12 18h.01"/></svg>',
  turn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/></svg>',
  move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  remove: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  people: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 3-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.4 0 4.2 1.5 4.6 4.3"/></svg>',
  build: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/><path d="M12 12v5M9.5 14.5h5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></svg>',
  erase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14.5 13.5 6l5 5L10 19.5H7z"/><path d="M10 19.5h9M9 10.5l5 5"/></svg>',
  draw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-7 5-3 6-8s5-6 8-6"/><circle cx="5" cy="19" r="1.4"/><circle cx="19" cy="5" r="1.4"/></svg>',
  grow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>',
  land: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="8" height="8" rx="1"/><path d="M12 5V2.5M12 21.5V19M5 12H2.5M21.5 12H19M10.5 3.7 12 2.2l1.5 1.5M10.5 20.3l1.5 1.5 1.5-1.5M3.7 10.5 2.2 12l1.5 1.5M20.3 10.5l1.5 1.5-1.5 1.5"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 20c4 0 5-7 9.5-7s5.5 7 9.5 7"/><path d="M12 9.5V3M9 5.7 12 2.8l3 2.9"/></svg>',
  dig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 14c4 0 5 6.500 9.500 6.500s5.500-6.500 9.500-6.500"/><path d="M12 3v8.500M9 8.800l3 2.900 3-2.900"/></svg>',
  flat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 18h19"/><path d="M4 14c2.500 0 3-5 5.500-5s3 5 5.500 5" stroke-dasharray="1.500 3"/><path d="M18.500 5v7.500M16 10.200l2.500 2.500 2.500-2.500"/></svg>',
  river: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 7.500c3.200-2.600 6.300 2.600 9.500 0s6.300 2.600 9.500 0M2.500 12.500c3.200-2.600 6.300 2.600 9.500 0s6.300 2.600 9.500 0M2.500 17.500c3.200-2.600 6.300 2.600 9.500 0s6.300 2.600 9.500 0"/></svg>',
  wide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1.500"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/></svg>',
  flag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4M6 5h11l-2.5 3.5L17 12H6"/></svg>',
  basket: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18l-2 9H5z"/><path d="M8 10l3-6M16 10l-3-6"/></svg>',
};
Object.assign(I, {
  walk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-5.500L10 12l1-4 3 2 3 1M11 8l-3 2-1 3M11.500 15.500 15 21"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 3.500l1.700 3.700 4 .5-3 2.700.8 4-3.500-2-3.500 2 .8-4-3-2.700 4-.5z"/><path d="M9.300 14.200 3.500 20M7.300 11.200 3 14.300M12.700 16.300 9.500 20.500"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/></svg>',
});
const LIGHTS = [['auto', 'Según la hora'], ['manana', 'Mañana'], ['tarde', 'Mediodía'], ['atardecer', 'Atardecer'], ['noche', 'Noche']];

// ---------------- Pantalla del pueblo ----------------
// Devuelve una función de limpieza (se llama al salir de la pantalla)
// juega(id): abrir un juego que ha pedido un vecino
// casa(entrada): ir a la pantalla de la casa ('andar' para entrar andando) · aPie: empezar paseando, a la puerta de casa
export function townScreen(app, back, { casa: irACasa = null, personajes: irAGente = null, aPie = false, sigue = null, juega = null, visita = null } = {}) {
  const today = dayKey();
  const root = h('div', { class: 'pv' });
  const stage = h('div', { class: 'pv-stage' });
  const loading = h('div', { class: 'pv-loading' }, h('div', { class: 'pv-spin' }), h('span', {}, 'Preparando tu pueblo…'));
  stage.append(loading);
  // cabecera
  const title = h('b', { class: 'pv-tname' }), titleSub = h('span', { class: 'pv-sub' }), coins = h('button', { class: 'pv-coins', type: 'button' });
  const top = h('div', { class: 'pv-top' }, back, h('button', { class: 'pv-title', type: 'button' }, title, titleSub, h('span', { class: 'pv-more', html: I.down })), coins);
  tap(top.querySelector('.pv-title'), () => (mode === 'towns' ? closeTray() : openTowns()), 160);
  tap(coins, () => (mode === 'coins' ? closeTray() : openCoins()), 160);
  const goal = h('button', { class: 'pv-goal', type: 'button', hidden: true });
  // herramientas
  const tool = (icon, label, fn) => { const b = h('button', { class: 'pv-tool', type: 'button', 'aria-label': label, title: label, html: icon }); tap(b, fn, 160); return b; };
  const bFiesta = tool(I.star, 'Ver la fiesta', () => { if (view && view.verFiesta && view.verFiesta()) hint.hidden = true; }); bFiesta.hidden = true;
  const tools = h('div', { class: 'pv-tools pv-dos' },
    tool(I.plus, 'Acercar', () => view && view.zoom(0.66)),
    tool(I.minus, 'Alejar', () => view && view.zoom(1.5)),
    h('i', { class: 'pv-sep' }),
    tool(I.rotL, 'Girar a la izquierda', () => view && view.rotate(-1)),
    tool(I.rotR, 'Girar a la derecha', () => view && view.rotate(1)),
    tool(I.home, 'Ver todo el pueblo', () => view && view.home()), bFiesta,
    h('i', { class: 'pv-sep' }),
    tool(I.gear, 'Ajustes y ayuda', () => openOptions()));
  // parte de abajo
  const bottom = h('div', { class: 'pv-bottom' });
  const hint = h('div', { class: 'pv-hint', hidden: true });
  const buildBtn = h('button', { class: 'pv-build', type: 'button', html: `${I.build}<span>Construir</span>` });
  const harvestBtn = h('button', { class: 'pv-harvest', type: 'button', hidden: true });
  const bar = h('div', { class: 'pv-bar' }, buildBtn, harvestBtn);
  const tray = h('div', { class: 'pv-tray', hidden: true, role: 'dialog' });
  const bPaseo = h('button', { type: 'button', html: `${I.walk}<span>Pasear</span>` }), bCasa = h('button', { type: 'button', html: `${I.key}<span>Mi casa</span>` }), bGente = irAGente ? h('button', { type: 'button', html: `${I.people}<span>Personajes</span>` }) : null, ir = h('div', { class: 'pv-ir', hidden: !irACasa }, bPaseo, bCasa, bGente);
  tap(bPaseo, () => startWalk(), 300); tap(bCasa, () => irACasa(), 300); if (bGente) tap(bGente, () => irAGente(), 300); const tarjeta = crearTarjeta(root);
  bottom.append(hint, ir, bar, tray);
  root.append(stage, top, goal, tools, bottom);
  app.append(root);
  document.documentElement.classList.add('pv-open');
  const noGesture = (e) => e.preventDefault();
  root.addEventListener('gesturestart', noGesture);

  const gente = irAGente ? enLaCalle() : []; // los personajes creados que andan por la calle
  let view = null, suena = null, closed = false, mode = null, lastCat = get('puebloCat', 'casas'), confirmRm = false;
  let place = null;   // edificio que se está colocando: { id, x, y, r, v, m?, move?, turned }
  let pen = null;     // trazado de calles: { kind, erase, undo }
  let dig = null;     // terreno: { tool, wide, dry, undo, sel: [parcelas elegidas], path }
  let spot = null;    // casilla elegida para construir
  // Los encargos de los vecinos (encargos-pantalla.js)
  const desp = crearDespacho({
    root, tarjeta, abre: (m, c) => { clearMarks(); openTray(m, c); }, cierra: () => closeTray(), cabeza: (a, b) => head(a, b), cabecera: (p) => refreshHead(p), vista: () => view, modo: () => mode, juega: (id) => juega && juega(id),
    coloca: (id, s) => startPlace(id, -1, false, s), calles: (k) => startPaint(k), terreno: () => startLand('ampliar'), catalogo: (c) => { lastCat = c; openCatalog(null); }, pasea: (en) => startWalk(null, en), deja: () => { if (walk) walk.fuera(); },
    aPie: () => { if (!walk || !view.pie) return null; const e = view.pie.paseo.e; return { x: e.x, z: e.z, giro: e.giro }; },
  });
  let lightMode = get('puebloLuz', 'auto');
  if (!LIGHTS.some((l) => l[0] === lightMode)) lightMode = 'auto';

  // ---------- cabecera ----------
  function refreshHead(pulse) {
    const t = town(), p = population(t), c = capacity(t);
    title.textContent = t.name;
    if (!walk) titleSub.innerHTML = `${I.people}<span><b>${p}</b>${c > p ? ` de ${c}` : ''} · ${townTitle(p)}</span>`;
    top.querySelector('.pv-title').setAttribute('aria-label', `${t.name}, ${townTitle(p)}, ${p} vecinos. Ver todos tus pueblos`);
    coins.innerHTML = `${COIN}<b>${num(t.plata)}</b>`;
    coins.setAttribute('aria-label', `${coinsTxt(t.plata)} de plata. Ver de dónde salen`);
    if (pulse) { coins.classList.remove('pv-pulse'); void coins.offsetWidth; coins.classList.add('pv-pulse'); }
    const crop = harvestOf(t);
    harvestBtn.hidden = !crop.get || crop.done;
    harvestBtn.classList.toggle('wait', crop.left > 0);
    harvestBtn.innerHTML = `${I.basket}<span>Cosecha</span><b>+${num(crop.get)}</b>`;
    harvestBtn.setAttribute('aria-label', crop.left ? `La cosecha de hoy, ${coinsTxt(crop.get)}, se recoge después de jugar` : `Recoger la cosecha de hoy: ${coinsTxt(crop.get)}`);
    const g = growth(t);
    goal.hidden = !g.miss || !!mode;
    if (g.miss) {
      const full = c >= g.cap;
      goal.classList.toggle('full', full);
      goal.innerHTML = `${I.flag}<span>${full ? 'Para que vengan más vecinos hace falta' : `Para pasar de ${g.cap} vecinos hará falta`} <b>${esc((g.miss.more ? 'otro servicio: ' : '') + g.miss.txt)}</b></span>`;
    }
  }
  tap(goal, () => {
    const t = town(), g = growth(t); if (!g.miss) return;
    construye(g.miss.any.find((k) => !statusOf(byId[k], t).lock) || g.miss.any[0]);
  });
  // A construir ese; si todavía no se puede, el catálogo dice por qué
  function construye(id) { spot = null; if (statusOf(byId[id], town()).ok) startPlace(id); else { lastCat = byId[id].cat; openCatalog(null, id); } }
  tap(harvestBtn, () => {
    const x = town(), crop = harvestOf(x);
    if (!crop.get || crop.done) return;
    if (crop.left) { toast(`Gana ${coinsTxt(crop.left)}${crop.left < level(x).work ? ' más' : ''} jugando y podrás recoger la cosecha de hoy.`); return; }
    x.plata += crop.get; x.total += crop.get; x.harvest = today; saveTown(x);
    if (view) view.harvestFx();
    refreshHead(true);
    toast(`+${coinsTxt(crop.get)} de plata de la cosecha.${crop.all > crop.get ? ' Con más vecinos se podría recoger más.' : ' Mañana habrá más.'}`);
  });
  tap(buildBtn, () => openCatalog(null));

  // ---------- bandeja inferior ----------
  const insetNow = () => (tray.hidden ? 0 : tray.offsetHeight + 12);
  const trayRO = new ResizeObserver(() => { if (view) view.setInset(insetNow()); });
  trayRO.observe(tray);
  function clearMarks() { if (!view) return; view.select(null); view.preview(null); view.mark([]); view.plots(null); }
  function closeTray() {
    root.classList.remove('pv-afina'); mode = null; place = null; pen = null; dig = null; spot = null; confirmRm = false;
    tray.hidden = true; tray.innerHTML = ''; bar.hidden = false; ir.hidden = !irACasa || !!(view && !view.andar);
    if (view) { clearMarks(); view.showGrid(false); view.setInset(0); }
    refreshHead(); hayFiesta(); porSiCelebra(); if (walk) titleSub.textContent = 'A pie';
    desp.refresca(); desp.siguiente();
  }
  function openTray(m, content) {
    mode = m; confirmRm = false; tarjeta.cierra();
    tray.className = 'pv-tray m-' + m;
    tray.innerHTML = ''; tray.append(...content.filter(Boolean)); tray.hidden = false;
    bar.hidden = ir.hidden = true; hint.hidden = true; goal.hidden = true; desp.refresca();
    if (view) { view.showGrid(['catalog', 'place', 'paint', 'land'].includes(m)); view.setInset(insetNow()); }
  }
  // las miniaturas se dibujan poco a poco para que la bandeja se abra al momento
  const thumbQ = []; let thumbRaf = 0;
  function lazyThumb(img, id) {
    thumbQ.push([img, id]);
    if (!thumbRaf) thumbRaf = requestAnimationFrame(function run() {
      thumbRaf = 0;
      if (!view || closed) return;
      for (let k = 0; k < 2 && thumbQ.length; k++) { const [im, tid] = thumbQ.shift(); if (im.isConnected) { try { im.src = view.thumb(tid); } catch (e) { /* sin miniatura */ } } }
      if (thumbQ.length) thumbRaf = requestAnimationFrame(run);
    });
  }
  const thumbNow = (id, mini, v = 0) => { try { return view ? view.thumb(id, v, mini) : BLANK; } catch (e) { return BLANK; } };
  const closeX = () => { const b = h('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(b, closeTray); return b; };
  const head = (tit, sub, img, onBack) => {
    const kids = [];
    if (onBack) { const b = h('button', { class: 'pv-x pv-back', type: 'button', 'aria-label': 'Volver', html: ICON.back }); tap(b, onBack); kids.push(b); }
    if (img) kids.push(h('img', { class: 'pv-thumb', alt: '', src: img }));
    return h('div', { class: 'pv-head' }, ...kids, h('div', { class: 'pv-head-txt' }, h('h3', {}, tit), sub ? h('p', { html: sub }) : null), closeX());
  };
  const act = (icon, label, fn, cls = '') => { const b = h('button', { class: 'btn sec small pv-act ' + cls, type: 'button', html: `${icon}<span>${label}</span>` }); tap(b, fn, 160); return b; };
  const sizeTxt = (b, mini) => { const [w, d] = dims(b, 0, mini); return `${w} × ${d} casillas`; };
  function facts(b, t) {
    const L = level(t), n = growthNeed(b.id), f = [];
    if (b.pop) f.push(`caben ${b.pop} vecinos`);
    if (b.crop) f.push(`cosecha de ${b.crop} al día`);
    if (n && L.need) f.push(L.serves ? `atiende a ${Math.round((n * L.serves) / 10) * 10} vecinos` : 'servicio necesario para crecer');
    return f.join(' · ');
  }

  // ---------- catálogo ----------
  function openCatalog(cell, showId) {
    clearMarks(); place = null; pen = null; spot = cell;
    const t = town(), miss = growth(t).miss;
    let pick = showId || null;
    const tabs = h('div', { class: 'pv-tabs', role: 'tablist' }), cards = h('div', { class: 'pv-cards' }), foot = h('div', { class: 'pv-foot', hidden: true });
    const renderFoot = () => {
      foot.innerHTML = ''; foot.hidden = !pick; if (!pick) return;
      const b = byId[pick], st = statusOf(b, town());
      foot.append(h('div', { class: 'pv-foot-txt' }, h('b', {}, b.name), h('small', {}, `${b.desc} ${st.long || ''}`)));
    };
    const renderCards = (cat) => {
      lastCat = cat; set('puebloCat', cat);
      [...tabs.children].forEach((tb) => { const on = tb.dataset.cat === cat; tb.classList.toggle('on', on); tb.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) tabs.scrollTo({ left: tb.offsetLeft - 60, behavior: 'auto' }); });
      cards.innerHTML = ''; cards.scrollTop = 0;
      const x = town();
      for (const b of BUILD.filter((bb) => bb.cat === cat)) {
        const st = statusOf(b, x), im = h('img', { alt: '', width: 72, height: 72, src: BLANK }), want = miss && miss.any.includes(b.id);
        lazyThumb(im, b.id);
        const card = h('button', { class: 'pv-card' + (st.ok ? '' : ' off') + (pick === b.id ? ' sel' : ''), type: 'button', 'data-id': b.id, 'aria-label': `${b.name}, ${sizeTxt(b)}, ${coinsTxt(price(b, x))}${st.ok ? '' : '. ' + st.long}` },
          want ? h('i', { class: 'pv-want' }, 'Hace falta') : null, im, h('b', {}, b.name),
          st.lock ? h('span', { class: 'pv-lock', html: `${I.lock}${esc(st.why)}` }) : st.full ? h('span', { class: 'pv-lock' }, st.why) : h('span', { class: 'pv-cost' + (st.poor ? ' poor' : ''), html: `${COIN}${num(price(b, x))}` }),
          h('span', { class: 'pv-size' }, `${b.w} × ${b.d}`));
        tap(card, () => {
          if (st.ok) { startPlace(b.id); return; }
          pick = b.id; [...cards.children].forEach((c) => c.classList.toggle('sel', c.dataset.id === b.id)); renderFoot();
        }, 120);
        cards.append(card);
      }
      const ve = cards.querySelector('.sel'); if (ve) cards.scrollTop = ve.getBoundingClientRect().top - cards.getBoundingClientRect().top - 8; // la que se busca, a la vista
    };
    for (const c of CATS) { const tb = h('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-cat': c.id }, c.name); tap(tb, () => { if (c.id === 'calles') { startPaint(); return; } if (c.id === 'terreno') { startLand(); return; } pick = null; renderCards(c.id); renderFoot(); }, 120); tabs.append(tb); }
    openTray('catalog', [head('¿Qué construimos?', `Tienes ${COIN}<b>${num(t.plata)}</b>`), tabs, cards, foot]);
    renderCards(CATS.some((c) => c.id === lastCat && c.id !== 'calles' && c.id !== 'terreno') ? lastCat : 'casas'); renderFoot();
    if (cell && view) { view.select({ x: cell[0], y: cell[1], w: 1, d: 1 }); view.focus({ x: cell[0], y: cell[1] }, 20); }
  }

  // ---------- los personajes propios ----------
  // Al tocarlos: qué dicen y qué se puede hacer. p: { id, nombre, yo, casa, edad… } · dice: lo que contesta · pie: se le ha encontrado paseando
  function tocaMio(p, dice) {
    const cambia = irAGente && [LAPIZ, 'Cambiar', () => irAGente(p.id)]; if (p.yo) { tarjeta.abre({ nombre: p.nombre || 'Tu personaje', texto: 'Eres tú, dando una vuelta.', acciones: [[I.walk, 'Pasear', () => startWalk(), 1], cambia] }); return; }
    const a = [cambia]; if (!dice) a.unshift([I.walk, 'Acompañar', () => { if (view && view.sigue) view.sigue(p.id); }, 1]); if (irACasa && !p.casa) a.unshift(invitado(p.id) ? null : [I.key, 'Invitar a casa', () => { invita(p.id); toast(`${p.nombre || 'Tu invitado'} se pasará hoy por tu casa.`, 3200); }, !!dice]);
    tarjeta.abre({ nombre: p.nombre || 'Sin nombre', texto: dice || (p.casa ? 'Ha salido un rato de casa.' : 'Paseando por el pueblo.'), acciones: a });
  }

  // ---------- pasear a pie y la casa propia ----------
  let walk = null;
  back.antes = () => { if (!walk) return false; walk.fuera(); return true; };
  const homeOf = (t) => edificio(t, hogar(t));
  function startWalk(desde, en = null) {
    if (!view || !view.andar || walk) return; if (mode) closeTray(); hint.hidden = true;
    const t = town(); walk = pasear({ root, view, t, casa: homeOf(t), desde, en, pide: (n) => desp.toca(n), titulo: (x) => { titleSub.textContent = x; }, alEntrar: () => irACasa('andar'), afina: () => openGraficos(), alAcabar: () => { if (mode) closeTray(); walk = null; tarjeta.cierra(); refreshHead(); }, mio: tocaMio, suyo: (gente.find((p) => p.yo) || {}).nombre || '', habla: (p, claves) => { if (suena) suena.habla(p, claves); } }); if (walk) tarjeta.cierra();
  }

  // ---------- colocar un edificio (nuevo o que se mueve) ----------
  let pUI = null;
  function startPlace(id, moving = -1, grow = false, sitio = null) {
    const t = town(), b = byId[id], o = moving >= 0 ? t.objs[moving] : moving === K_ERMITA ? t.ermita : null, mini = !!(o && o.m && !grow);
    const c = o ? [o.x, o.y] : spot || (view ? view.center() : [N / 2, N / 2]), m = cells(t);
    place = { id, n: '', v: o ? o.v || 0 : nuevaV(t, id), m: mini ? 1 : 0, move: moving, turned: false, x: c[0], y: c[1], r: o ? o.r : 0 };
    if (b.campo && !o) sitio = sitioErmita(t); // el mejor sitio del campo, para empezar
    if (sitio) Object.assign(place, { x: sitio.x, y: sitio.y, r: sitio.r });
    else if (!b.campo && (!o || grow)) {
      const s = findSpot(t, m, b, c[0], c[1], { mini, skip: moving, max: 14 }) || findSpot(t, m, b, c[0], c[1], { mini, skip: moving, street: false, max: 14 }) || (o ? null : farSpot(t, m, b, c[0], c[1]));
      if (s) Object.assign(place, { x: s.x, y: s.y, r: s.r });
    }
    const status = h('p', { class: 'pv-status' });
    const go = h('button', { class: 'btn pv-buildbtn', type: 'button' }); tap(go, commitPlace);
    const nombre = b.nom && !o ? sitioBox('', b, (v) => { if (place) place.n = v; }) : null;
    pUI = { status, go, nombre };
    clearMarks();
    openTray('place', [
      head(o ? `${grow ? 'Ampliar' : 'Mover'}: ${llamado(o)}` : b.name, [sizeTxt(b, mini), esc(facts(b, t))].filter(Boolean).join(' · '), thumbNow(id, mini, b.caras ? place.v : 0), o ? null : () => openCatalog(spot)),
      status, nombre,
      h('div', { class: 'pv-place' }, act(I.turn, 'Girar', turnPlace), go),
    ]);
    updatePlace();
    const [w, d] = dims(b, place.r, mini);
    if (view) for (let i = sitio ? 2 : 1; i > 0; i--) view.focus({ x: place.x, y: place.y, w, d }, Math.max(12, Math.max(w, d) * 2.6), Math.max(4, Math.max(w, d) * 1.7)); // al sitio que pide un vecino, del todo
  }
  function updatePlace() {
    if (!place) return;
    const t = town(), b = byId[place.id], res = canPlace(t, cells(t), b, place.x, place.y, place.r, { mini: !!place.m, skip: place.move });
    const cost = place.move !== -1 ? 0 : price(b, t), poor = cost > t.plata;
    if (view) view.preview({ b: place.id, x: place.x, y: place.y, r: place.r, v: place.v, m: place.m, ok: res.ok, hide: place.move });
    pUI.status.className = 'pv-status ' + (res.ok && !poor ? 'ok' : 'no');
    pUI.status.textContent = poor ? `Te faltan ${coinsTxt(cost - t.plata)}.` : res.ok ? (b.campo ? 'Va fuera del pueblo, en medio del campo. Arrástrala adonde más te guste.' : 'Arrástralo, o toca otro sitio para cambiarlo.') : res.code === 'street' ? 'Tiene que dar a una calle: acércalo a una.' : res.code === 'out' ? 'Se sale de tu terreno.' : res.code === 'steep' ? 'Hay demasiada cuesta: busca un sitio más llano.' : res.why;
    const op = res.ok && !poor && !b.campo && desp.opina(place.move >= 0 ? { ...t, objs: t.objs.filter((_, k) => k !== place.move) } : t, { b: place.id, x: place.x, y: place.y, r: place.r, m: place.m }); if (op) { pUI.status.className = 'pv-status ' + op[0]; pUI.status.textContent = op[1]; }
    pUI.go.disabled = !res.ok || poor;
    pUI.go.innerHTML = place.move !== -1 ? 'Dejar aquí' : `Construir <span class="pv-cost">${COIN}${cost}</span>`;
  }
  // La fachada se vuelve sola hacia la calle mientras no se gire a mano
  function faceStreet() {
    if (place.turned) return;
    const t = town(), b = byId[place.id], [w, d] = dims(b, place.r, !!place.m), f = frontage(t, cells(t), place.x, place.y, w, d);
    if (f[place.r]) return;
    let best = place.r; for (let r = 0; r < 4; r++) if ((w === d || r % 2 === place.r % 2) && f[r] > (f[best] || 0)) best = r;
    place.r = best;
  }
  function movePlace(x, y, magnet) {
    const t = town(), b = byId[place.id], [w, d] = dims(b, place.r, !!place.m), lim = (v, s) => Math.max(0, Math.min(N - s, v));
    x = lim(x, w); y = lim(y, d);
    if (magnet) {
      const m = cells(t), o = { mini: !!place.m, skip: place.move };
      if (!canPlace(t, m, b, x, y, place.r, o).ok) { const s = findSpot(t, m, b, x + ((w - 1) >> 1), y + ((d - 1) >> 1), { ...o, max: 2, ...(place.turned ? { r: place.r } : {}) }); if (s) { x = s.x; y = s.y; place.r = s.r; } }
    }
    if (x === place.x && y === place.y && !magnet) return;
    place.x = x; place.y = y; faceStreet(); updatePlace();
  }
  function turnPlace() {
    const b = byId[place.id], [w0, d0] = dims(b, place.r, !!place.m);
    place.r = (place.r + 1) % 4; place.turned = true;
    const [w, d] = dims(b, place.r, !!place.m), lim = (v, s) => Math.max(0, Math.min(N - s, v));
    place.x = lim(place.x + Math.round((w0 - w) / 2), w); place.y = lim(place.y + Math.round((d0 - d) / 2), d);
    updatePlace();
  }
  function commitPlace() {
    const t = town(), b = byId[place.id], res = canPlace(t, cells(t), b, place.x, place.y, place.r, { mini: !!place.m, skip: place.move });
    if (!res.ok) { toast(res.why); return; }
    if (place.move >= 0) {
      const o = t.objs[place.move], grew = o.m && !place.m; siSeMueve(t, o, place.x, place.y); o.x = place.x; o.y = place.y; o.r = place.r; if (!place.m) delete o.m;
      saveTown(t); desp.mira(); if (view) { view.preview(null); view.setTown(t, { anim: true }); }
      closeTray(); snapSoon(); toast(grew ? `${b.name}: ¡ampliada!` : 'Ya está en su nuevo sitio.'); return;
    }
    if (place.move === K_ERMITA) { Object.assign(t.ermita, { x: place.x, y: place.y, r: place.r }); saveTown(t); if (view) { view.preview(null); view.setTown(t); } closeTray(); snapSoon(); toast('La ermita ya está en su nuevo sitio.'); return; }
    const st = statusOf(b, t); if (!st.ok) { toast(st.long); return; }
    const pop0 = population(t), open0 = new Set(t.open);
    const suyo = addObj(t, b, place.x, place.y, place.r, place.v, place.n).n; efecto('obra');
    if (view) { view.preview(null); view.setTown(t, { anim: true }); }
    const para = desp.mira(), last = place; let again = !para && (b.cat === 'casas' || b.cat === 'jardin') && b.w <= 2 && statusOf(b, t).ok;
    if (again) { // para poner varias seguidas: se propone el hueco de al lado
      const m = cells(t), [w, d] = dims(b, last.r), s = findSpot(t, m, b, last.x + (last.r % 2 ? (w - 1) >> 1 : w), last.y + (last.r % 2 ? d : (d - 1) >> 1), { max: 6, ...(last.turned ? { r: last.r } : {}) });
      if (s) { place = { ...last, n: '', x: s.x, y: s.y, r: s.r, v: rv() }; if (pUI.nombre) pUI.nombre.value = ''; updatePlace(); if (view) view.focus({ x: s.x, y: s.y, w, d }); refreshHead(true); goal.hidden = true; } else again = false;
    }
    if (!again) { closeTray(); refreshHead(true); }
    snapSoon();
    if (suyo) toast(`«${suyo}» ya está en el pueblo.`); else toast(`${b.name}: ¡construido!${again ? ' Puedes poner otro.' : ''}`.replace(/construido!/, FEM.has(b.id) ? 'construida!' : 'construido!').replace(/otro\./, FEM.has(b.id) ? 'otra.' : 'otro.'));
    const pop1 = population(t), news = t.open.filter((id) => !open0.has(id)).map((id) => byId[id].name);
    if (news.length) setTimeout(() => { if (!closed) toast(`¡${pop1} vecinos! Ya puedes construir: ${news.join(', ')}.`, 4200); }, 2500);
    else if (growthNeed(b.id) && pop1 > pop0) setTimeout(() => { if (!closed) toast(`Llegan vecinos nuevos: ya son ${pop1}.`, 3000); }, 2500);
  }

  // ---------- calles ----------
  let sUI = null, lastStreet = 'calle';
  function startPaint(kind = lastStreet) {
    clearMarks(); place = null; lastStreet = kind; pen = { kind, erase: false, undo: pen ? pen.undo : [] };
    const kinds = h('div', { class: 'pv-kinds' });
    const status = h('p', { class: 'pv-status' });
    const eraseB = act(I.erase, 'Borrar', () => { pen.erase = !pen.erase; draw(); });
    const undoB = act(I.undo, 'Deshacer', () => { const u = pen.undo.pop(); if (!u) return; const t = town(); setStreets(t, u); if (view) view.setTown(t); refreshHead(true); goal.hidden = true; draw(); snapSoon(); });
    const ok = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Listo'); tap(ok, closeTray);
    const draw = () => {
      const t = town();
      kinds.innerHTML = '';
      for (const id of STREETS) {
        const b = byId[id], st = statusOf(b, t);
        const k = h('button', { class: 'pv-kind' + (pen.kind === id && !pen.erase ? ' on' : '') + (st.ok ? '' : ' off'), type: 'button', 'aria-pressed': pen.kind === id ? 'true' : 'false' }, h('img', { alt: '', src: thumbNow(id) }), h('span', {}, b.name.split(' ')[0]));
        tap(k, () => { if (!st.ok) { toast(st.long); return; } pen.kind = lastStreet = id; pen.erase = false; draw(); }, 120); kinds.append(k);
      }
      eraseB.classList.toggle('on', pen.erase); undoB.disabled = !pen.undo.length;
      status.className = 'pv-status ok'; status.textContent = pen.erase ? 'Pasa el dedo por lo que quieras quitar.' : `Traza la calle con el dedo. ${streetCost(byId[pen.kind])}`;
    };
    sUI = { status, draw };
    openTray('paint', [head('Trazar calles', 'Con dos dedos te mueves', null, () => openCatalog(spot)), kinds, status, h('div', { class: 'pv-place three' }, eraseB, undoB, ok)]);
    draw();
    if (view) { const c = spot || view.center(); view.focus({ x: c[0], y: c[1] }, 16); }
  }
  const plan = (a, b) => { const t = town(); return [t, planStreet(t, cells(t), line(a, b), pen.kind, pen.erase)]; };
  // El dedo traza calles o da forma al terreno, según la bandeja que esté abierta
  const paint = {
    on: () => mode === 'paint' || mode === 'land',
    move(a, b) {
      if (mode === 'land') { landMove(a, b); return; }
      const [, p] = plan(a, b); if (!view) return;
      view.mark([...p.good.map((i) => [i, pen.erase ? 'erase' : 'ok']), ...p.bad.map((i) => [i, 'bad'])]);
      sUI.status.className = 'pv-status ' + (p.good.length ? 'ok' : 'no');
      sUI.status.textContent = pen.erase ? `Quitar ${many(p.good.length, 'casilla', 'casillas')}` : `${many(p.good.length, 'casilla', 'casillas')} · ${p.cost < 0 ? `te devuelvo ${num(-p.cost)}` : coinsTxt(p.cost)}${p.bad.length ? ' · lo rojo no se puede' : ''}`;
    },
    end(a, b) {
      if (mode === 'land') { landMove(a, b); landEnd(); return; }
      const [t, p] = plan(a, b); if (view) view.mark([]);
      if (!p.good.length) { if (p.bad.length) toast(!pen.erase && t.plata < byId[pen.kind].cost ? 'No te quedan monedas para esta calle.' : p.bad.every((i) => !terrain(t).mine(i % N, Math.floor(i / N))) ? 'Eso está fuera de tu terreno.' : 'Ahí hay algo construido.'); sUI.draw(); return; }
      pen.undo.push(t.st); if (pen.undo.length > 30) pen.undo.shift();
      setStreets(t, p.st); if (view) view.setTown(t); refreshHead(true); goal.hidden = true; sUI.draw(); snapSoon(); const para = desp.mira(); if (para) toast(`Con esto, ${para} ya tiene lo que pedía. Pulsa «Listo» cuando acabes.`, 4000);
    },
    cancel() { if (mode === 'land') { landCancel(); return; } if (view) view.mark([]); if (mode === 'paint') sUI.draw(); },
  };

  // ---------- terreno: ampliar, subir, bajar, allanar y ríos ----------
  const TOOLS = [
    { id: 'ampliar', name: 'Ampliar', icon: I.land },
    { id: 'subir', name: 'Subir', icon: I.up, tip: 'Pasa el dedo por donde quieras un cerro. Se puede repetir.' },
    { id: 'bajar', name: 'Bajar', icon: I.dig, tip: 'Pasa el dedo por donde quieras bajar el suelo.' },
    { id: 'allanar', name: 'Allanar', icon: I.flat, tip: 'Todo queda a la altura del punto donde empieces.' },
    { id: 'rio', name: 'Río', icon: I.river, tip: 'Traza el río con el dedo. Las calles lo cruzan con un puente.' },
  ];
  let lUI = null, lastTool = 'ampliar', stroke = null, strokeRaf = 0;
  function startLand(tool = lastTool, parcel = -1) {
    clearMarks(); place = null; pen = null; lastTool = tool; dig = { tool, wide: false, dry: false, undo: [], sel: [] };
    const kinds = h('div', { class: 'pv-kinds n5' }), status = h('p', { class: 'pv-status' }), row = h('div', { class: 'pv-place' });
    const draw = (msg) => {
      const t = town(), amp = dig.tool === 'ampliar';
      kinds.innerHTML = '';
      for (const k of TOOLS) {
        const b = h('button', { class: 'pv-kind' + (dig.tool === k.id ? ' on' : ''), type: 'button', 'aria-pressed': dig.tool === k.id ? 'true' : 'false', html: `${k.icon}<span>${k.name}</span>` });
        tap(b, () => { dig.tool = lastTool = k.id; dig.dry = false; dig.sel = []; draw(); }, 120); kinds.append(b);
      }
      const undo = act(I.undo, 'Deshacer', landUndo); undo.disabled = !dig.undo.length;
      row.innerHTML = ''; row.className = 'pv-place' + (amp ? '' : ' three');
      if (amp) {
        const n = dig.sel.length, cost = landPrice(t, n), left = cost - t.plata, go = h('button', { class: 'btn pv-buildbtn', type: 'button', html: n ? `Ampliar <span class="pv-cost">${COIN}${num(cost)}</span>` : 'Ampliar' });
        go.disabled = !n || left > 0; tap(go, landBuy); row.append(undo, go);
        status.className = 'pv-status ' + (n && left > 0 ? 'no' : 'ok');
        status.textContent = !landLeft(t) ? 'Ya tienes todo el terreno que hay.' : n && left > 0 ? `${many(n, 'parcela', 'parcelas')}: te faltan ${coinsTxt(left)}.` : n ? `${many(n, 'parcela elegida', 'parcelas elegidas')}. Toca otra vez una para quitarla.` : `Toca las parcelas que quieras añadir, hacia donde quieras. La próxima cuesta ${coinsTxt(landPrice(t))}.`;
        if (view) view.plots([...[...ampliables(t, dig.sel)].map((p) => [p, 'free']), ...dig.sel.map((p) => [p, 'sel'])]);
      } else {
        const rio = dig.tool === 'rio', opt = rio ? act(I.erase, 'Quitar', () => { dig.dry = !dig.dry; draw(); }) : act(I.wide, 'Ancho', () => { dig.wide = !dig.wide; draw(); });
        opt.classList.toggle('on', rio ? dig.dry : dig.wide); opt.setAttribute('aria-pressed', (rio ? dig.dry : dig.wide) ? 'true' : 'false');
        const ok = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Listo'); tap(ok, closeTray); row.append(opt, undo, ok);
        status.className = 'pv-status ' + (msg ? 'no' : 'ok'); status.textContent = msg || (rio && dig.dry ? 'Pasa el dedo por el agua que quieras quitar.' : TOOLS.find((k) => k.id === dig.tool).tip);
        if (view) view.plots(null);
      }
    };
    lUI = { status, draw };
    openTray('land', [head('Terreno', 'Con dos dedos te mueves', null, () => openCatalog(null)), kinds, status, row]);
    if (parcel >= 0) toggleParcel(parcel);
    draw();
    if (view) { const c = parcel >= 0 ? parcelXY(parcel) : view.center(); view.focus({ x: c[0], y: c[1], w: parcel >= 0 ? PS : 1, d: parcel >= 0 ? PS : 1 }, tool === 'ampliar' ? 34 : 18); }
  }
  // Elige o deja una parcela; si al dejarla quedan otras sueltas, se dejan también. add: true, solo elegir; false, solo dejar
  function toggleParcel(p, add) {
    const own = terrain(town()).own; if (own[p]) return null;
    if (dig.sel.includes(p)) { if (add === true) return true; dig.sel = linked(own, dig.sel.filter((q) => q !== p)); return false; }
    if (add === false || !ampliables(town(), dig.sel).has(p)) return null;
    dig.sel.push(p); return true;
  }
  function landMove(a, b) {
    if (!stroke) stroke = { path: [], last: a, seen: new Set(), add: undefined, best: null, t: town(), m: null, msg: '', sel: [...dig.sel] };
    const s = stroke, more = line(s.last, b); s.last = b;
    if (dig.tool === 'ampliar') {
      let any = false;
      for (const i of more) { const p = parcelOf(i); if (s.seen.has(p)) continue; const r = toggleParcel(p, s.add); if (r == null) { if (!s.aviso && tieneErmita(s.t, p)) { s.aviso = true; toast('Ahí está la ermita, que va en medio del campo. Para ampliar por ese lado, muévela antes.', 4200); } continue; } s.seen.add(p); if (s.add === undefined) s.add = r; any = true; }
      if (any) lUI.draw(); return;
    }
    for (const i of more) if (!s.path.includes(i)) s.path.push(i);
    if (!strokeRaf) strokeRaf = requestAnimationFrame(() => { strokeRaf = 0; landShape(); });
  }
  // Calcula el trazo entero desde el terreno que había al empezar y lo enseña sin guardarlo
  function landShape() {
    const s = stroke; if (!s || !s.path.length || s.done === s.path.length) return; s.done = s.path.length; if (!s.m) s.m = cells(s.t);
    const how = dig.tool === 'rio' && dig.dry ? 'seco' : dig.tool, r = shape(s.t, s.m, how, s.path, dig.tool === 'rio' ? !dig.dry : dig.wide);
    if (r.list.length && tilted(s.t, r.H).length) { s.msg = 'Los edificios de al lado se quedarían torcidos. Apártate un poco.'; lUI.status.className = 'pv-status no'; lUI.status.textContent = s.msg; return; }
    if (!r.list.length) { if (!s.best) s.msg = !s.path.some((i) => terrain(s.t).mine(i % N, Math.floor(i / N))) ? 'Eso está fuera de tu terreno. Primero amplíalo.' : ''; return; }
    s.msg = ''; s.best = r; if (view) { view.draft({ ...s.t, rel: r.rel, agua: r.agua }); view.mark(r.list.filter((i) => terrain(s.t).mine(i % N, Math.floor(i / N))).map((i) => [i, how === 'rio' ? 'agua' : how === 'seco' ? 'erase' : 'ok'])); }
  }
  const landState = (t) => ({ land: t.land, via: t.via, rel: t.rel, agua: t.agua, camino: t.st.camino });
  function landEnd() {
    if (strokeRaf) { cancelAnimationFrame(strokeRaf); strokeRaf = 0; } if (dig.tool !== 'ampliar') landShape();
    const s = stroke; stroke = null; if (view) view.mark([]); if (!s || dig.tool === 'ampliar') return;
    if (!s.best) { lUI.draw(s.msg); return; }
    const t = town(); keepLand(t, 0); t.rel = s.best.rel; t.agua = s.best.agua; saveTown(t); if (view) view.setTown(t); lUI.draw(s.msg); snapSoon();
  }
  function landCancel() { if (strokeRaf) { cancelAnimationFrame(strokeRaf); strokeRaf = 0; } const s = stroke; stroke = null; if (s && dig.tool === 'ampliar') dig.sel = s.sel; if (view) { view.mark([]); if (s && s.best) view.setTown(town()); } lUI.draw(); }
  function keepLand(t, paidN) { dig.undo.push({ ...landState(t), back: paidN }); if (dig.undo.length > 30) dig.undo.shift(); }
  function landUndo() { const u = dig.undo.pop(); if (!u) return; const t = town(); Object.assign(t, { land: u.land, via: u.via, rel: u.rel, agua: u.agua }); t.st.camino = u.camino; t.plata += u.back; saveTown(t); dig.sel = []; if (view) view.setTown(t); refreshHead(true); goal.hidden = true; lUI.draw(); snapSoon(); }
  function landBuy() {
    const t = town(), n = dig.sel.length, before = landState(t), cost = buyLand(t, dig.sel); if (!cost) return;
    dig.undo.push({ ...before, back: cost }); dig.sel = []; if (view) view.setTown(t);
    refreshHead(true); goal.hidden = true; lUI.draw(); snapSoon(); const para = desp.mira(); toast(`${n === 1 ? 'Una parcela más' : `${n} parcelas más`}. ${para ? `Es lo que pedía ${para}.` : 'Ya puedes construir ahí.'}`);
  }

  function openStreet(x, y) {
    const t = town(), i = y * N + x, kind = STREETS.find((k) => (t.st[k] || []).includes(i)); if (!kind) return;
    clearMarks(); if (view) view.select({ x, y, w: 1, d: 1 });
    spot = [x, y];
    openTray('info', [head(terrain(t).wet[i] ? 'Puente' : byId[kind].name, kind === 'carretera' ? 'Por aquí circulan los coches' : 'Por aquí pasean los vecinos', thumbNow(kind)),
      h('div', { class: 'pv-acts' }, act(I.draw, 'Trazar más', () => startPaint(kind)), act(I.erase, 'Borrar calles', () => { startPaint(kind); pen.erase = true; sUI.draw(); }), act(I.build, 'Construir al lado', () => openCatalog([x, y])))]);
  }

  // ---------- la ermita, en el campo ----------
  function openErmita() {
    const t = town(), e = t.ermita; if (!e) return; const b = byId[ERMITA], q = recinto(e), back = paid(e); clearMarks(); if (view) { view.select(q); view.focus(q, 16); }
    const rm = act(I.remove, 'Quitar', () => {
      if (!confirmRm) { confirmRm = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${back})`; return; }
      const y = town(); if (!y.ermita) return; const c = removeObj(y, K_ERMITA); if (view) view.setTown(y); closeTray(); refreshHead(true); snapSoon(); toast(`Quitada. Te devuelvo ${coinsTxt(c)}.`);
    }, 'pv-rm');
    openTray('info', [head(llamado(e), esc(`${e.n ? `${b.name} · ` : ''}De aquí sale la romería · ${sizeTxt(b)}`), thumbNow(ERMITA)), h('p', { class: 'pv-desc' }, `${b.desc}${e.d ? ` Está aquí desde el ${fechaCorta(e.d)}.` : ''}`), h('div', { class: 'pv-acts' }, act(I.move, 'Mover', () => startPlace(ERMITA, K_ERMITA)), act(I.pen, 'Nombre', () => openNombre(K_ERMITA)), rm)]);
  }

  // ---------- ponerle nombre a un edificio ----------
  const sitioBox = (v, b, alEscribir) => h('input', { class: 'pv-name pv-sitio', type: 'text', value: v, maxlength: SITIO_MAX, placeholder: `Nombre, si quieres. Ej.: ${b.nom}`, 'aria-label': `Nombre para ${FEM.has(b.id) ? 'la' : 'el'} ${b.name.toLowerCase()}, si quieres`, autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', oninput: (e) => { if (alEscribir) alEscribir(e.target.value); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  function openNombre(k) {
    const t = town(), o = k === K_ERMITA ? t.ermita : t.objs[k]; if (!o) return; const b = byId[k === K_ERMITA ? ERMITA : o.b], ficha = () => (k === K_ERMITA ? openErmita() : openInfo(k)), caja = sitioBox(o.n || '', b);
    const pon = (n) => { const y = town(), antes = (k === K_ERMITA ? y.ermita : y.objs[k]) || {}; if ((antes.n || '') !== n.trim()) { ponNombre(y, k, n); if (view) view.setTown(y); } ficha(); };
    const ok = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Guardar'); tap(ok, () => pon(caja.value)); const fuera = o.n ? act(I.remove, 'Sin nombre', () => pon('')) : null;
    openTray('info', [head(`Nombre: ${b.name.toLowerCase()}`, 'Se verá encima cuando mires de cerca o pasees', null, ficha), caja, fuera ? h('div', { class: 'pv-place pv-dejar' }, fuera, ok) : ok]);
  }

  // ---------- edificio ya construido ----------
  function openInfo(k) {
    const t = town(), o = t.objs[k]; if (!o) return;
    const b = byId[o.b], [w, d] = objDims(o), back = paid(o);
    clearMarks(); if (view) { view.select({ x: o.x, y: o.y, w, d }); view.focus({ x: o.x, y: o.y, w, d }); }
    const acts = [], suya = irACasa && homeOf(t) === k, vale = irACasa && !suya && plano(hogar(t)).ed.includes(o.b);
    if (suya) acts.push(act(I.key, 'Entrar', () => irACasa(), 'pv-grow'));
    if (o.b === 'ayuntamiento' && !t.pruebas) acts.push(act(I.flag, 'Despacho', () => desp.abre(), 'pv-grow'));
    if (canGrow(o)) acts.push(act(I.grow, 'Ampliar', () => startPlace(o.b, k, true), 'pv-grow'));
    acts.push(act(I.turn, 'Girar', () => {
      const y = town(), q = y.objs[k]; if (!q) return;
      const m = cells(y);
      for (const s of [1, 2, 3]) { // si de lado no cabe, da media vuelta
        const r = (q.r + s) % 4, [w0, d0] = objDims(q), [w1, d1] = dims(b, r, !!q.m), nx = Math.max(0, Math.min(N - w1, q.x + Math.round((w0 - w1) / 2))), ny = Math.max(0, Math.min(N - d1, q.y + Math.round((d0 - d1) / 2)));
        if (!canPlace(y, m, b, nx, ny, r, { mini: !!q.m, skip: k, street: false }).ok) continue;
        siSeMueve(y, q, nx, ny); q.r = r; q.x = nx; q.y = ny; saveTown(y);
        if (view) { view.setTown(y, { anim: true, turned: s === 1 ? k : -1 }); view.select({ x: nx, y: ny, w: w1, d: d1 }); }
        snapSoon(); return;
      }
      toast('Aquí no cabe girado. Muévelo a un sitio más ancho.');
    }), act(I.move, 'Mover', () => startPlace(o.b, k)));
    if (b.nom) acts.push(act(I.pen, 'Nombre', () => openNombre(k)));
    const mayor = iglesiaMayor(t) === o; // de esta salen las procesiones
    const rm = act(I.remove, 'Quitar', () => {
      if (!confirmRm) { confirmRm = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${back})`; return; }
      const y = town(); if (!y.objs[k] || y.objs[k].b !== o.b) return;
      const c = removeObj(y, k); if (view) view.setTown(y, { anim: true });
      closeTray(); refreshHead(true); snapSoon(); toast(`Quitado. Te devuelvo ${coinsTxt(c)}.`);
    }, 'pv-rm');
    acts.push(rm);
    const since = o.d ? fechaCorta(o.d) : '';
    openTray('info', [
      head(suya ? `${llamado(o)}, tu casa` : llamado(o), esc([o.n ? b.name : '', facts(b, t) || (o.n ? '' : 'Adorna el pueblo'), sizeTxt(b, !!o.m)].filter(Boolean).join(' · ')), thumbNow(o.b, !!o.m, b.caras ? o.v : 0)),
      h('p', { class: 'pv-desc' }, b.desc + (mayor ? ' De aquí salen las procesiones de Semana Santa.' : '') + (since ? ` Está aquí desde el ${since}.` : '') + (VECINOS[o.q] ? ` Lo pidió ${VECINOS[o.q].n}.` : '')),
      canGrow(o) ? h('p', { class: 'pv-small' }, `Ahora puede ser más grande (${b.w} × ${b.d} casillas). Ampliar es gratis.`) : null,
      IGLESIAS.includes(o.b) && !mayor ? (() => { const v = h('button', { class: 'btn sec small', type: 'button' }, 'Que las procesiones salgan de aquí'); tap(v, () => { const y = town(); if (!y.objs[k] || y.objs[k].b !== o.b) return; ponMayor(y, k); if (view) view.setTown(y); openInfo(k); toast('En Semana Santa, las procesiones saldrán de aquí.'); }); return v; })() : null,
      vale ? (() => { const v = h('button', { class: 'btn sec small', type: 'button' }, 'Vivir en esta'); tap(v, () => { const y = town(); hogar(y).ed = [o.x, o.y]; saveTown(y); toast('Ahora vives aquí. La casa por dentro es la misma.'); openInfo(k); }); return v; })() : null,
      h('div', { class: 'pv-acts' }, ...acts),
    ]);
  }

  // ---------- fiestas ----------
  // Cambia lo que celebra el pueblo: la vista se hace de nuevo, con la cámara donde estaba
  function celebra() {
    const f = deHoy(); if (!tresD || !view || !view.andar || f === opts.fiesta) return; opts.fiesta = f; opts.light = lightMode;
    const c = view.camara(); tarjeta.cierra(); view.destroy(); view = tresD.createView(stage, opts); window.__pv = view; view.setTown(town()); view.camara(c); view.setInset(insetNow()); hayFiesta(); snapSoon();
  }
  // Al construir o quitar la iglesia o la ermita empieza o se acaba lo que depende de ellas, después de ver la obra
  let fiestaT = 0; function porSiCelebra() { clearTimeout(fiestaT); if (view && view.andar && deHoy() !== opts.fiesta) fiestaT = setTimeout(() => { if (closed || mode || walk) return; celebra(); if (opts.fiesta) avisaFiesta(true); }, 1700); }
  const hayFiesta = () => { bFiesta.hidden = !(view && view.fiestas && (view.fiestas.sitio || (view.fiestas.desfile && view.fiestas.desfile.hay))); if (!bFiesta.hidden) { bFiesta.title = verDe(view.fiestas.desfile && !view.fiestas.desfile.hay ? 'navidad' : opts.fiesta); /* sin calles no hay cabalgata, pero sí belén */ bFiesta.setAttribute('aria-label', bFiesta.title); } };

  // ---------- dificultad, luz y ayuda ----------
  const levelBtn = (L, on) => h('button', { class: 'pv-level' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false' }, h('i', { html: on ? ICON.check : '' }), h('span', {}, h('b', {}, L.name), h('small', {}, L.desc)));
  function openOptions() {
    clearMarks();
    const t = town(), list = h('div', { class: 'pv-levels', role: 'radiogroup', 'aria-label': 'Dificultad del pueblo' }), lights = h('div', { class: 'pv-lights' }), fields = h('div', { class: 'pv-lights' }), sonidos = h('div', { class: 'pv-lights' }), fies = h('div', { class: 'pv-lights' }), sale = h('div', { class: 'pv-lights' }), fiesTxt = h('p', { class: 'pv-small pv-intro' }), obra = h('div', { class: 'pv-obra' });
    const draw = () => {
      const cur = level(town()).id; list.innerHTML = ''; lights.innerHTML = ''; fields.innerHTML = ''; sonidos.innerHTML = ''; fies.innerHTML = ''; sale.innerHTML = ''; fiesTxt.textContent = explica(); const pide = pendiente(); obra.innerHTML = ''; if (pide) { const b = h('button', { class: 'btn small', type: 'button' }, `Construir ${pide === ERMITA ? 'la ermita' : 'una iglesia'}`); tap(b, () => { if (pide === ERMITA) construye(pide); else { spot = null; lastCat = 'iglesias'; openCatalog(null); } }, 300); obra.append(b); }
      for (const [id, name] of [['auto', 'Según el calendario'], ...FIESTAS.map((f) => [f.id, f.nombre]), ['no', 'Ninguna']]) { const no = falta(id), b = h('button', { class: 'pv-tab' + (id === elegida() ? ' on' : '') + (no ? ' falta' : ''), type: 'button', 'aria-label': no ? `${name}: falta ${FIESTAS.find((f) => f.id === id).pide === ERMITA ? 'la ermita' : 'una iglesia'}` : name }, name); tap(b, () => { elige(id); draw(); celebra(); }, 300); fies.append(b); }
      if (elegida() === 'romeria' && !falta('romeria')) for (const [id, name] of LAS_ROMERIAS) { const b = h('button', { class: 'pv-tab' + (id === romeriaElegida() ? ' on' : ''), type: 'button' }, name); tap(b, () => { eligeRomeria(id); draw(); celebra(); }, 300); sale.append(b); } // hacia dónde va
      if (elegida() === 'semana' && !falta('semana')) for (const [id, name] of [['auto', 'Cada día una'], ...LAS_HERMANDADES]) { const b = h('button', { class: 'pv-tab' + (id === saleSiempre() ? ' on' : ''), type: 'button' }, name); tap(b, () => { eligeHermandad(id); draw(); celebra(); }, 300); sale.append(b); } // qué hermandad sale
      for (const [id, name] of VOLUMENES) { const b = h('button', { class: 'pv-tab' + (id === volumen() ? ' on' : ''), type: 'button' }, name); tap(b, () => { ponVolumen(id); if (suena) suena.cambia(); draw(); }, 120); sonidos.append(b); }
      for (const f of FIELDS) { const b = h('button', { class: 'pv-tab' + (f.id === fieldOf(town()).id ? ' on' : ''), type: 'button' }, f.name); tap(b, () => { const x = town(); setField(x, f.id); if (view) view.setTown(x); draw(); snapSoon(); }, 300); fields.append(b); }
      for (const L of LEVELS) {
        const b = levelBtn(L, L.id === cur);
        tap(b, () => { if (!setDif(L.id)) return; draw(); refreshHead(); goal.hidden = true; toast(`Dificultad: ${L.name}. Lo que ya tienes no cambia.`); }, 120); list.append(b);
      }
      for (const [id, name] of LIGHTS) { const b = h('button', { class: 'pv-tab' + (id === lightMode ? ' on' : ''), type: 'button' }, name); tap(b, () => { lightMode = id; set('puebloLuz', id); if (view) view.setLight(id); draw(); }, 120); lights.append(b); }
    };
    draw();
    const oye = settings().sound !== false, sonTxt = h('p', { class: 'pv-small pv-intro' }, oye ? 'El río, los pájaros y la vida del pueblo, según lo que se ve. Al pasear, también se oye hablar a los vecinos.' : 'Ahora no suena nada, porque has quitado «Sonido» en los ajustes de la app.');
    const help = h('button', { class: 'btn sec small', type: 'button' }, 'Cómo funciona'), money = h('button', { class: 'btn sec small', type: 'button' }, 'Las monedas'); tap(help, openHelp); tap(money, openCoins);
    openTray('opts', [head('Ajustes del pueblo'), h('div', { class: 'pv-scroll' }, h('h4', {}, 'Fiestas'), fiesTxt, obra, fies, sale, h('h4', {}, 'Dificultad'), h('p', { class: 'pv-small pv-intro' }, `Solo cambia ${towns().length > 1 ? `«${t.name}»` : 'este pueblo'}: los precios, lo que pide para crecer y las monedas que da cada resultado.`), list, h('h4', {}, 'Luz'), lights, ...(view && view.oye ? [h('h4', {}, 'Sonido'), sonTxt, oye ? sonidos : null] : []), ...grafBloque(), h('h4', {}, 'Campo de alrededor'), h('p', { class: 'pv-small pv-intro' }, 'Solo cambia lo que todavía no es del pueblo. Toca otra vez el mismo para ver otro distinto.'), fields), h('div', { class: 'pv-place' }, help, money)]);
  }
  // Gráficos: aquí, a qué nivel van; al tocar, el nivel de cada parte. Sin 3D no hay nada que elegir
  function grafBloque() {
    if (!view || !view.reg) return []; const b = h('button', { class: 'btn sec small gr-ir', type: 'button' }, 'Elegir la calidad'); tap(b, openGraficos);
    return [h('h4', {}, 'Gráficos'), h('p', { class: 'pv-small pv-intro' }, enBreve(view.reg)), b];
  }
  function openGraficos() { // también en pleno paseo, que es donde más se nota
    clearMarks(); root.classList.toggle('pv-afina', !!walk); openTray('graf', [head('Gráficos', 'Lo verás según lo cambias', null, walk ? null : openOptions), h('div', { class: 'pv-scroll' }, panelGraficos({ reg: () => view && view.reg, alCambiar: () => { if (view && view.calidad) view.calidad(); } }))]);
  }
  function openHelp() {
    clearMarks();
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Entendido'); tap(ok, closeTray);
    const ver = visita && !walk ? h('button', { class: 'btn sec small', type: 'button' }, 'Ver la visita guiada') : null; if (ver) tap(ver, () => { closeTray(); visita(); });
    openTray('help', [
      head('Cómo funciona tu pueblo'), ver,
      h('div', { class: 'pv-help' },
        h('p', {}, h('b', {}, 'Mirar: '), 'arrastra con un dedo para mover el terreno. Con dos dedos, sepáralos para acercar, gíralos para girar el pueblo y súbelos o bájalos juntos para inclinarlo.'),
        h('p', {}, h('b', {}, 'Construir: '), 'toca «Construir» o un sitio libre, elige y arrastra el edificio hasta donde lo quieras. Toca uno ya hecho para girarlo, moverlo o quitarlo. A las iglesias, la ermita, las plazas, las tiendas y muchos más puedes ponerles nombre, al construirlos o después.'),
        h('p', {}, h('b', {}, 'Calles: '), 'elige un tipo y traza la calle con el dedo. Los vecinos pasean por ellas.'),
        h('p', {}, h('b', {}, 'Terreno: '), 'toca el campo de alrededor para ampliar el pueblo hacia donde quieras. En «Construir», «Terreno», también puedes hacer cerros y ríos. Las calles cruzan el agua con puentes.'),
        h('p', {}, h('b', {}, 'Pasear: '), 'bajas a la calle y ves el pueblo como una vecina más. Arrastra para mirar, y toca el suelo o usa la palanca para andar.'),
        h('p', {}, h('b', {}, 'Encargos: '), 'eres la alcaldesa, y los vecinos te piden cosas. Quien quiere algo lleva una señal dorada encima: tócalo y te lo cuenta. Unos encargos son de construir y otros de jugar. Al cumplirlos te dan las gracias con monedas o con un detalle para tu casa. No caducan, y si uno no te apetece puedes cambiarlo en «Encargos», arriba a la izquierda.'),
        h('p', {}, h('b', {}, 'Sonido: '), 'desde arriba se oyen el río, los pájaros, las campanas y lo que has construido, según la hora y lo que tengas a la vista. Al pasear, acércate a un corrillo y oirás de qué hablan. El volumen está en los ajustes del pueblo.'),
        h('p', {}, h('b', {}, 'Mi casa: '), 'entras en tu casa para amueblarla a tu gusto o mudarte a otra mayor. Si en el pueblo hay varias como la tuya, toca la que prefieras y elige «Vivir en esta».'),
        h('p', {}, h('b', {}, 'Personajes: '), 'haz el tuyo y todos los que quieras: su cara, su peinado, su ropa y su forma de andar. Pasean por el pueblo con su nombre encima. Tócalos para que te saluden, acompañarlos o invitarlos a casa.'),
        h('p', {}, h('b', {}, 'Fiestas: '), 'el pueblo celebra las de verdad en sus fechas. Si te apetece otra, o ninguna, elígela en los ajustes del pueblo. Para la Semana Santa hace falta una iglesia (si hay varias, en la ficha de cada una puedes hacer que las procesiones salgan de ella), y para la romería, la ermita, que va en medio del campo. La estrella te lleva a lo que hay que ver.'),
        h('p', {}, h('b', {}, 'Monedas: '), 'sirven para el pueblo y para tu casa. Se ganan jugando y leyendo el artículo del día. En «Las monedas» está de dónde sale cada una.'),
        h('p', {}, h('b', {}, 'Cosecha: '), `el campo da monedas una vez al día, después de ganar ${coinsTxt(level(town()).work)} jugando.`),
        h('p', {}, h('b', {}, 'Varios pueblos: '), 'toca el nombre de arriba para empezar otro o cambiar de uno a otro. Cada uno guarda sus monedas y su dificultad.'),
        h('p', {}, h('b', {}, 'Crecer: '), 'salvo en Fácil, el pueblo va pidiendo servicios (agua, tienda, farmacia, centro de salud…) para que vengan más vecinos.'),
        h('p', {}, h('b', {}, 'Tranquila: '), 'si quitas algo te devuelvo lo que costó. Los vecinos que ya están no se van, y no hay que cuidar el pueblo a diario.')),
      ok,
    ]);
  }

  // De dónde salen las monedas, con los números de la dificultad de este pueblo. Lo mismo está en Juegos → Monedas
  function openCoins() {
    clearMarks();
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Entendido'); tap(ok, closeTray);
    openTray('coins', [head('De dónde salen las monedas'), h('div', { class: 'pv-help' }, baremo()), ok]);
  }

  // ---------- tus pueblos ----------
  function openTowns() {
    clearMarks();
    const list = h('div', { class: 'pv-towns' }), all = towns(), big = get('puebloFoto', null);
    for (const x of all) {
      const foto = smallPhoto(x.id) || (x.active && isPhoto(big) ? big : null);
      const go = h('button', { class: 'pv-town' + (x.active ? ' on' : ''), type: 'button', 'aria-label': `${x.name}, ${x.pop} vecinos${x.active ? ', abierto ahora' : '. Abrir'}` },
        foto ? h('img', { alt: '', src: foto }) : h('span', { class: 'pv-noimg', html: MINI }),
        h('span', {}, h('b', {}, x.name), h('small', {}, `${townTitle(x.pop)} · ${x.pop} vecinos`), h('small', { class: 'pv-pay', html: `${COIN}<span><b>${num(x.plata)}</b> · ${level(x).name}</span>` })),
        x.active ? h('i', { html: ICON.check }) : null);
      tap(go, () => { if (x.active) closeTray(); else change(() => openTown(x.id)); }, 200);
      const edit = h('button', { class: 'pv-x', type: 'button', 'aria-label': `Cambiar el nombre${x.active ? '' : ' o borrar'}: ${x.name}`, html: I.pen }); tap(edit, () => editTown(x), 160);
      list.append(h('div', { class: 'pv-townrow' }, go, edit));
    }
    const add = h('button', { class: 'btn small', type: 'button' }, 'Empezar otro pueblo'); tap(add, startTown);
    openTray('towns', [head('Tus pueblos', 'Lo que ganas jugando va al que está abierto'), h('div', { class: 'pv-scroll' }, list), add]);
  }
  // Cambia de pueblo sin salir de la pantalla
  function change(fn) {
    if (snapT) snapNow();
    if (!fn()) { toast('No queda sitio en el móvil para otro pueblo.'); return; }
    const t = town(); closeTray();
    clearTimeout(fiestaT); if (view) { celebra(); view.setTown(t); view.home(); hayFiesta(); snapSoon(); } desp.refresca(true); // cada pueblo tiene, o no, lo que pide la fiesta
    toast(`Ahora estás en ${t.name}.`);
  }
  const nameBox = (v) => h('input', { class: 'pv-name', type: 'text', value: v, maxlength: NAME_MAX, 'aria-label': 'Nombre del pueblo', autocomplete: 'off', enterkeyhint: 'done', onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  function startTown() {
    let dif = level(town()).id, kind = FIELDS[0].id;
    const name = nameBox(freeName()), fields = h('div', { class: 'pv-lights' }), about = h('p', { class: 'pv-small pv-intro' }), list = h('div', { class: 'pv-levels', role: 'radiogroup', 'aria-label': 'Dificultad del pueblo' });
    const draw = () => {
      list.innerHTML = ''; fields.innerHTML = '';
      for (const f of FIELDS) { const b = h('button', { class: 'pv-tab' + (f.id === kind ? ' on' : ''), type: 'button', 'aria-pressed': f.id === kind ? 'true' : 'false' }, f.name); tap(b, () => { kind = f.id; draw(); }, 120); fields.append(b); if (f.id === kind) about.textContent = f.desc; }
      for (const L of LEVELS) { const b = levelBtn(L, L.id === dif); tap(b, () => { dif = L.id; draw(); }, 120); list.append(b); }
    };
    draw();
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Empezar'); tap(ok, () => change(() => newTown(name.value, dif, kind)), 400);
    openTray('towns', [head('Un pueblo nuevo', `${esc(town().name)} se queda guardado tal como está`, null, openTowns), h('div', { class: 'pv-scroll' }, h('h4', {}, 'Nombre'), name, h('h4', {}, 'Terreno'), fields, about, h('h4', {}, 'Dificultad'), list), ok]);
  }
  function editTown(x) {
    const name = nameBox(x.name), ok = h('button', { class: 'btn small', type: 'button' }, 'Guardar el nombre');
    tap(ok, () => { renameTown(x.id, name.value); refreshHead(); openTowns(); });
    let sure = false;
    const del = x.active ? null : h('button', { class: 'btn ghost small', type: 'button' }, 'Borrar este pueblo');
    if (del) tap(del, () => { if (!sure) { sure = true; del.textContent = 'Sí, borrarlo para siempre'; del.classList.add('pv-danger'); return; } removeTown(x.id); const f = get('pueblosFotos', {}); delete f[x.id]; set('pueblosFotos', f); toast(`${x.name} se ha borrado.`); openTowns(); }, 400);
    openTray('towns', [head(x.name, `${townTitle(x.pop)} · ${x.pop} vecinos`, null, openTowns), name, ok, del || h('p', { class: 'pv-small' }, 'Para borrarlo, abre antes otro pueblo.')]);
  }

  // ---------- toques en el mapa ----------
  function onTap({ k, x, y }) {
    if (mode === 'place') { if (x < 0) return; const [w, d] = dims(byId[place.id], place.r, !!place.m); movePlace(x - ((w - 1) >> 1), y - ((d - 1) >> 1), true); return; }
    const mine = x >= 0 && terrain(town()).mine(x, y);
    if (mode === 'catalog') { if (x < 0 || (!mine && k < 0 && k !== K_ERMITA)) { closeTray(); return; } if (k < 0 && k !== K_ERMITA) { spot = [x, y]; if (view) view.select({ x, y, w: 1, d: 1 }); return; } }
    if (['opts', 'graf', 'help', 'coins', 'towns', 'despacho'].includes(mode)) { closeTray(); return; }
    if (k >= 0) { openInfo(k); return; } if (k === K_ERMITA) { openErmita(); return; }
    if (x < 0) { closeTray(); return; }
    if (cells(town())[y * N + x] < 0) { openStreet(x, y); return; }
    if (mode === 'info') { closeTray(); return; }
    if (!mine) { const p = parcelOf(y * N + x); startLand('ampliar', ampliables(town()).has(p) ? p : -1); return; }
    openCatalog([x, y]);
  }

  // ---------- foto del pueblo para la pantalla de inicio ----------
  let snapT = 0, tresD = null;
  function snapNow() { clearTimeout(snapT); snapT = 0; if (!view) return; try { const u = view.snapshot(); if (u && u.length < 400000) { set('puebloFoto', u); keepSmall(town().id, u); } } catch (e) { /* sin foto, se usa el dibujo */ } }
  function snapSoon() { clearTimeout(snapT); snapT = setTimeout(() => { if (mode === 'place' || mode === 'paint' || mode === 'land') snapSoon(); else snapNow(); }, 2500); }
  const onHide = () => { if (document.hidden && snapT) snapNow(); if (!document.hidden && !mode && !walk) celebra(); }; // y al volver, por si ya es otra fiesta
  document.addEventListener('visibilitychange', onHide);

  // Qué fiesta es hoy y dónde está lo que hay que ver, o qué hay que construir para celebrarla. ya: acaba de empezar porque se ha construido
  function avisaFiesta(ya) {
    const f = novedad(), ir = `Toca la estrella de la derecha para ${bFiesta.title.replace('Ver', 'ver')}`; if (f && f.falta) { hint.innerHTML = `<b>${f.aviso}</b><br>${f.sin}`; hint.hidden = false; f.visto(); return; }
    if (bFiesta.hidden || (!f && !ya)) return; hint.innerHTML = f ? `<b>${f.aviso}</b><br>${ir}` : ir; hint.hidden = false; if (f) f.visto();
  }

  // ---------- primera vez ----------
  function showHint() {
    const seen = get('puebloVisto', 0); if (seen === 3) { avisaFiesta(); return; }
    hint.innerHTML = seen === 2 ? '<b>El pueblo ya puede crecer</b><br>Toca el campo de alrededor para ampliarlo hacia donde quieras' : 'Un dedo mueve el terreno · Dos dedos acercan y giran<br><b>Toca «Construir» para empezar</b>';
    hint.hidden = false;
  }

  refreshHead();
  const reduce = document.documentElement.classList.contains('rm');
  const opts = {
    reduceMotion: reduce, light: lightMode, fiesta: deHoy(),
    population: () => population(town()), onTap, propios: () => gente, avisos: () => avisos(town()), onVecino: (n) => desp.toca(n), casa: () => homeOf(town()), onGente: (p) => { if (mode === 'info') closeTray(); if (!mode) tocaMio(p); }, onGhost: (x, y) => { if (place) movePlace(x, y, false); }, paint,
    onInteract: () => { if (!hint.hidden) { hint.hidden = true; set('puebloVisto', 3); desp.bienvenida(1500); } },
  };
  import('./pueblo3d.js').then((m) => {
    if (closed) return;
    if (!m.webglOK()) throw new Error('sin WebGL');
    tresD = m; view = m.createView(stage, opts);
    window.__pv = view; if (view.caida) toast('La última vez, la app se cerró con la calidad que habías elegido. La he puesto en automático.', 6000);
    // El sonido va por su cuenta: si no se puede, el pueblo sigue igual, en silencio
    import('./ambiente.js').then((a) => { if (closed || !view) return; suena = window.__am = a.crearAmbiente({ vista: () => view && view.oye(), saludo }); if (fuerza() && !get('puebloOido', 0)) setTimeout(() => { if (closed) return; set('puebloOido', 1); toast('El pueblo ya tiene sonido. El volumen está en los ajustes del pueblo.', 5000); }, 2500); }).catch((e) => console.warn('Pueblo sin sonido:', e && e.message));
  }).catch((e) => {
    if (closed) return;
    root.classList.add('pv-flatmode');
    view = flatView(stage, opts);
    console.warn('Pueblo sin 3D:', e && e.message);
  }).then(() => {
    if (closed) return;
    view.setTown(town()); view.setInset(insetNow()); hayFiesta();
    loading.remove(); if (view.andar && aPie) { ir.hidden = false; desp.refresca(true); startWalk('casa'); } else if (!desp.entra()) { showHint(); if (sigue && view.sigue) view.sigue(sigue); else if (hint.hidden) desp.bienvenida(); } if (!view.andar) bPaseo.hidden = true;
    if (!get('puebloFoto', null) || get('puebloFotoV', 0) !== 4) { set('puebloFotoV', 4); snapSoon(); }
  });

  callaMusica('pueblo', true); // aquí suenan el río, los pájaros y los vecinos
  return () => {
    closed = true; desp.suelta(); callaMusica('pueblo', false);
    document.removeEventListener('visibilitychange', onHide);
    if (walk) { walk.cierra(); walk = null; } else if (snapT) snapNow();
    trayRO.disconnect();
    if (thumbRaf) cancelAnimationFrame(thumbRaf);
    root.removeEventListener('gesturestart', noGesture);
    if (suena) { suena.suelta(); suena = null; window.__am = null; }
    if (view) { view.destroy(); view = null; window.__pv = null; }
    root.remove();
    document.documentElement.classList.remove('pv-open');
  };
}
const FEM = new Set(['casita', 'casa', 'casa2', 'casona', 'patio', 'escuela', 'farmacia', 'bus', 'biblioteca', 'gasolinera', 'residencia', 'estacion', 'peluqueria', 'libreria', 'caja', 'fuente', 'plaza', 'ermita', ERMITA, ...IGLESIAS, 'caseta', 'torre', 'hermandad', 'noria', 'piscina', 'abastos', 'churreria', 'ferreteria', 'ropa', 'bodega', 'dehesa', 'encina', 'farolita', 'estatua']);
const growthNeed = (id) => Math.max(0, ...NEEDS.filter((n) => n.any.includes(id)).map((n) => n.per));

function fechaCorta(k) {
  const M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [y, m, d] = String(k).split('-').map(Number);
  return d && m ? `${d} de ${M[m - 1]}` + (y !== new Date().getFullYear() ? ` de ${y}` : '') : '';
}

// Foto pequeña de cada pueblo para la lista
function keepSmall(id, u) {
  const im = new Image();
  im.onload = () => {
    const c = h('canvas', { width: 240, height: 143 }); c.getContext('2d').drawImage(im, 0, 0, 240, 143);
    const f = get('pueblosFotos', {}) || {}; f[id] = c.toDataURL('image/jpeg', 0.8); set('pueblosFotos', f);
  };
  im.src = u;
}

// Si el móvil no puede mostrar 3D: plano sencillo con las mismas casillas y las mismas funciones que la vista 3D
function flatView(stage, opts) {
  const S = 14, cv = h('canvas', { width: N * S, height: N * S, class: 'pv-plan' }), wrap = h('div', { class: 'pv-flat' }, cv), g = cv.getContext('2d');
  const COL = { casas: '#F4F0E7', servicios: '#C9DCE6', comercio: '#EBCFA8', ocio: '#F1E3C2', iglesias: '#E6D3DC', campo: '#D8C59C', jardin: '#A9C48E' }, SC = { camino: '#D9C79F', calle: '#C1B191', paseo: '#E3D8C2', carretera: '#77787B' };
  let t = null, sel = null, ghost = null, marks = [], lots = [];
  const rectOf = (o, m) => { const [w, d] = dims(byId[o.b], o.r, !!m); return [o.x * S, o.y * S, w * S, d * S]; };
  function draw() {
    if (!t) return; const T = terrain(t), K = N / 2 + 1;
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) { const own = T.mine(x, y), k = T.H[(y / 2) * K + x / 2]; g.fillStyle = own ? `hsl(${68 - k} 34% ${64 + Math.min(20, k)}%)` : `hsl(${60 - k} 18% ${50 + Math.min(20, k)}%)`; g.fillRect(x * S, y * S, 2 * S, 2 * S); }
    g.fillStyle = '#B9AC8A'; for (const i of t.via || []) g.fillRect((i % N) * S, Math.floor(i / N) * S, S, S);
    g.fillStyle = '#6CA3B8'; for (const i of t.agua || []) g.fillRect((i % N) * S, Math.floor(i / N) * S, S, S);
    for (const k of STREETS) { g.fillStyle = SC[k]; for (const i of t.st[k] || []) g.fillRect((i % N) * S, Math.floor(i / N) * S, S, S); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 9px sans-serif';
    t.objs.forEach((o, k) => { if (ghost && ghost.hide === k) return; const [x, y, w, d] = rectOf(o, o.m); g.fillStyle = COL[byId[o.b].cat]; g.fillRect(x + 1, y + 1, w - 2, d - 2); g.fillStyle = '#333'; g.fillText(o.n || byId[o.b].name.split(' ')[0], x + w / 2, y + d / 2, w - 4); });
    if (t.ermita && !(ghost && ghost.hide === K_ERMITA)) { const q = recinto(t.ermita); g.fillStyle = COL.ocio; g.fillRect(q.x * S + 1, q.y * S + 1, q.w * S - 2, q.d * S - 2); g.fillStyle = '#333'; g.fillText(t.ermita.n || 'Ermita', (q.x + q.w / 2) * S, (q.y + q.d / 2) * S, q.w * S - 4); }
    for (const [p, c] of lots) { const [x, y] = parcelXY(p); g.fillStyle = c === 'sel' ? 'rgba(79,185,124,.75)' : 'rgba(255,255,255,.35)'; g.fillRect(x * S + 2, y * S + 2, PS * S - 4, PS * S - 4); }
    for (const [i, c] of marks) { g.fillStyle = c === 'ok' ? 'rgba(63,166,107,.6)' : c === 'agua' ? 'rgba(63,143,196,.7)' : 'rgba(210,73,58,.6)'; g.fillRect((i % N) * S, Math.floor(i / N) * S, S, S); }
    if (ghost) { const [x, y, w, d] = rectOf(ghost, ghost.m); g.fillStyle = ghost.ok ? 'rgba(63,166,107,.7)' : 'rgba(210,73,58,.7)'; g.fillRect(x, y, w, d); }
    if (sel) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(sel.x * S, sel.y * S, sel.w * S, sel.d * S); }
  }
  tap(cv, (e) => { const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N); if (opts.paint.on()) { opts.paint.end([x, y], [x, y]); return; } opts.onTap({ x, y, k: enErmita(t, x, y) ? K_ERMITA : cells(t)[y * N + x] - 1 }); }, 120);
  stage.append(h('p', { class: 'pv-flat-note' }, 'Este móvil no puede mostrar el pueblo en 3D. Aquí lo tienes en plano.'), wrap);
  const none = () => {};
  const focus = (q) => { wrap.scrollLeft = q.x * S - wrap.clientWidth / 2; wrap.scrollTop = q.y * S - wrap.clientHeight / 3; };
  const inside = (x, y) => { if (terrain(t).mine(x, y)) return [x, y]; const [p] = Object.keys(t.land).map(Number).sort((a, b) => { const d = (q) => { const [c, e] = parcelXY(q); return Math.hypot(c + PS / 2 - x, e + PS / 2 - y); }; return d(a) - d(b); }); const [c, e] = parcelXY(p); return [c + PS / 2, e + PS / 2]; };
  return {
    setTown(x) { const first = !t; t = x; draw(); if (first) focus({ x: N / 2, y: N / 2 }); }, draft(x) { t = x; draw(); }, select(q) { sel = q; draw(); }, preview(q) { ghost = q; draw(); }, mark(l) { marks = l || []; draw(); }, plots(l) { lots = l || []; draw(); }, focus,
    center: () => inside(Math.floor((wrap.scrollLeft + wrap.clientWidth / 2) / S), Math.floor((wrap.scrollTop + wrap.clientHeight / 3) / S)),
    harvestFx: none, thumb: () => BLANK, snapshot: () => null, showGrid: none, setInset(px) { wrap.style.bottom = px + 'px'; }, zoom: none, rotate: none, home: none, setLight: none, destroy: none,
  };
}
