// Mi pueblo: un pueblo de la sierra, inspirado en Guadalcanal, que crece con las partidas.
// Se gana plata con cada reto; nunca se pierde nada y no hay que «cuidarlo» a diario.
// La vista 3D (js/pueblo3d.js y three.js) solo se carga al entrar en el pueblo.
import { h, tap, toast, ICON } from './ui.js';
import { get, set, settings } from './store.js';
import { dayKey, esc } from './util.js';

export const N = 10; // el pueblo tiene N × N solares (antes 6 × 8)

// Catálogo: coste en plata, vecinos que aporta, vecinos necesarios para desbloquear, cosecha diaria, máximo
export const CATS = [
  { id: 'casas', name: 'Casas' },
  { id: 'campo', name: 'Campo' },
  { id: 'pueblo', name: 'Pueblo' },
  { id: 'adorno', name: 'Calles y jardines' },
];
export const BUILD = [
  { id: 'casa', cat: 'casas', name: 'Casa encalada', cost: 5, pop: 4, need: 0, desc: 'Paredes blancas, zócalo de color y tejas de barro.' },
  { id: 'casa2', cat: 'casas', name: 'Casa de dos plantas', cost: 9, pop: 6, need: 8, desc: 'Con balcón de forja y macetas en la fachada.' },
  { id: 'casona', cat: 'casas', name: 'Casa señorial', cost: 12, pop: 8, need: 16, desc: 'Portada de piedra, balcones y rejas.' },
  { id: 'cortijo', cat: 'casas', name: 'Cortijo', cost: 18, pop: 6, need: 28, crop: 2, desc: 'Casa de campo con patio, pozo y torre palomar.' },
  { id: 'huerto', cat: 'campo', name: 'Huerto', cost: 4, pop: 0, need: 0, crop: 1, desc: 'Lechugas, tomates y un pozo.' },
  { id: 'olivar', cat: 'campo', name: 'Olivar', cost: 6, pop: 0, need: 4, crop: 2, desc: 'Olivos sobre tierra roja, como los de la campiña.' },
  { id: 'vinedo', cat: 'campo', name: 'Viñedo', cost: 6, pop: 0, need: 8, crop: 2, desc: 'Cepas en hileras para la vendimia.' },
  { id: 'horno', cat: 'campo', name: 'Horno de pan', cost: 10, pop: 2, need: 12, crop: 2, desc: 'Horno de leña. Pan recién hecho cada mañana.' },
  { id: 'almazara', cat: 'campo', name: 'Almazara', cost: 14, pop: 3, need: 20, crop: 3, desc: 'Molino de aceite con sus piedras y su chimenea.' },
  { id: 'bodega', cat: 'campo', name: 'Bodega', cost: 14, pop: 2, need: 24, crop: 3, desc: 'Barricas a la sombra para el vino del pueblo.' },
  { id: 'fuente', cat: 'pueblo', name: 'Fuente', cost: 8, pop: 1, need: 8, desc: 'Agua fresca de la sierra, con su pilón de piedra.' },
  { id: 'plaza', cat: 'pueblo', name: 'Plaza', cost: 12, pop: 2, need: 12, max: 1, desc: 'El corazón del pueblo: árbol, bancos y farolas.' },
  { id: 'ermita', cat: 'pueblo', name: 'Ermita', cost: 18, pop: 2, need: 16, max: 1, desc: 'Pequeña y blanca, con su espadaña y su campana.' },
  { id: 'kiosco', cat: 'pueblo', name: 'Templete de música', cost: 12, pop: 0, need: 20, max: 1, desc: 'Para la banda en las fiestas.' },
  { id: 'iglesia', cat: 'pueblo', name: 'Iglesia', cost: 30, pop: 4, need: 24, max: 1, desc: 'Con su torre de campanas y un nido de cigüeñas.' },
  { id: 'escuela', cat: 'pueblo', name: 'Escuela', cost: 16, pop: 3, need: 28, max: 1, desc: 'Con su reloj y su patio para el recreo.' },
  { id: 'caseta', cat: 'pueblo', name: 'Caseta de feria', cost: 15, pop: 0, need: 32, desc: 'Toldo de rayas y farolillos para la feria.' },
  { id: 'mercado', cat: 'pueblo', name: 'Mercado', cost: 20, pop: 4, need: 36, max: 1, crop: 3, desc: 'Puestos de fruta y verdura bajo los toldos.' },
  { id: 'ayuntamiento', cat: 'pueblo', name: 'Ayuntamiento', cost: 35, pop: 5, need: 40, max: 1, desc: 'Soportales, balcón y reloj en lo alto.' },
  { id: 'torre', cat: 'pueblo', name: 'Torre con cigüeñas', cost: 22, pop: 0, need: 44, max: 1, desc: 'Una torre antigua de piedra. Las cigüeñas vuelven cada año.' },
  { id: 'calle', cat: 'adorno', name: 'Calle empedrada', cost: 1, pop: 0, need: 0, desc: 'Une las casas. Las calles vecinas se juntan solas y los vecinos pasean por ellas.' },
  { id: 'naranjo', cat: 'adorno', name: 'Naranjos', cost: 2, pop: 0, need: 0, desc: 'Dos naranjos con su alcorque y un banco.' },
  { id: 'encina', cat: 'adorno', name: 'Encina', cost: 2, pop: 0, need: 0, desc: 'Sombra y bellotas, como en la dehesa.' },
  { id: 'flores', cat: 'adorno', name: 'Jardín de flores', cost: 3, pop: 0, need: 0, desc: 'Arriates encalados llenos de geranios.' },
  { id: 'farola', cat: 'adorno', name: 'Farola y banco', cost: 3, pop: 0, need: 4, desc: 'Un rincón para sentarse. De noche se enciende.' },
];
const byId = Object.fromEntries(BUILD.map((b) => [b.id, b]));
const FIXED = new Set(['calle']); // no se giran
export const COIN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#C9CDD2"/><circle cx="12" cy="12" r="7" fill="none" stroke="#9AA1A8" stroke-width="1.6"/><path d="M9 12h6M12 9v6" stroke="#8A9096" stroke-width="1.6" stroke-linecap="round"/></svg>';
const rv = () => Math.floor(Math.random() * 1000);
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// ---------------- Datos ----------------
// Pasa un pueblo antiguo (6 × 8) al nuevo (10 × 10) sin perder nada: queda en el centro
function migrate(t) {
  const g = Array(N * N).fill(null);
  t.grid.forEach((c, i) => {
    if (!c || !byId[c.b]) return;
    const x = i % 6, y = Math.floor(i / 6);
    g[(y + 1) * N + (x + 2)] = { ...c, v: c.v != null ? c.v : (i * 37) % 1000, r: c.r || 0 };
  });
  return { ...t, grid: g, v: 2 };
}
export function town() {
  let t = get('pueblo', null);
  if (t && Array.isArray(t.grid)) {
    if (t.grid.length === 48) { t = migrate(t); set('pueblo', t); }
    if (t.grid.length === N * N) {
      t.grid = t.grid.map((c) => (c && byId[c.b] ? c : null));
      if (typeof t.plata !== 'number' || !isFinite(t.plata)) t.plata = 0;
      if (typeof t.total !== 'number') t.total = t.plata;
      return t;
    }
  }
  const g = Array(N * N).fill(null);
  g[4 * N + 4] = { b: 'casa', v: rv(), r: 0 }; g[5 * N + 6] = { b: 'encina', v: rv(), r: 0 };
  const nt = { v: 2, plata: 6, total: 0, grid: g, harvest: '' };
  set('pueblo', nt);
  return nt;
}
const saveTown = (t) => set('pueblo', t);
export const population = (t) => (t && Array.isArray(t.grid) ? t.grid.reduce((a, c) => a + (c && byId[c.b] ? byId[c.b].pop : 0), 0) : 0);
export const townTitle = (p) => (p < 8 ? 'Cortijo' : p < 20 ? 'Aldea' : p < 40 ? 'Villa' : p < 80 ? 'Pueblo' : 'Pueblo con encanto');
const cropOf = (t) => t.grid.reduce((a, c) => a + (c && byId[c.b] ? byId[c.b].crop || 0 : 0), 0);

// Plata ganada con un reto (siempre se gana algo)
export function reward(score, bonus = 0) {
  const t = town();
  const n = (score >= 0.85 ? 3 : score >= 0.6 ? 2 : 1) + bonus;
  t.plata += n; t.total += n;
  saveTown(t);
  return n;
}
export function addPlata(n) { const t = town(); t.plata += n; t.total += n; saveTown(t); }

// ---------------- Tarjeta de la pantalla de inicio ----------------
const SIERRA = '<svg class="sierra" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V38l30-14 22 10 30-24 26 16 24-12 30 20 26-14 34 18 28-12 30 14 20-6v46z" fill="#C9D3C0"/><path d="M0 60V46l40-10 30 8 36-16 30 12 28-8 36 14 30-10 40 12 30-6v18z" fill="#A9B99B"/></svg>';
const MINI = '<svg viewBox="0 0 300 120" aria-hidden="true" preserveAspectRatio="xMidYMax meet"><g fill="#F4F0E7"><path d="M60 70h46v34H60z"/><path d="M118 62h52v42h-52z"/><path d="M182 74h44v30h-44z"/></g><g fill="#B9643F"><path d="M54 72l29-18 29 18z"/><path d="M112 64l32-20 32 20z"/><path d="M176 76l28-16 28 16z"/></g><path d="M196 30h20v74h-20z" fill="#D2C29F"/><path d="M194 30l12-12 12 12z" fill="#5E8E9A"/><g fill="#2F5E46"><rect x="78" y="86" width="10" height="18"/><rect x="138" y="84" width="12" height="20"/></g><g fill="#919E70"><circle cx="34" cy="96" r="12"/><circle cx="258" cy="94" r="13"/></g></svg>';
export function townCard(go) {
  const t = town(); const p = population(t);
  const foto = get('puebloFoto', null);
  const art = foto && typeof foto === 'string' && foto.startsWith('data:image/')
    ? h('img', { class: 'tc-photo', src: foto, alt: '' })
    : h('div', { class: 'tc-art', html: SIERRA + MINI });
  const b = h('button', { class: 'card towncard' + (foto ? ' has-photo' : ''), type: 'button', 'aria-label': `Tu pueblo: ${townTitle(p)}, ${p} vecinos, ${t.plata} monedas de plata` },
    art,
    h('div', { class: 'tc-txt' }, h('h2', {}, 'Tu pueblo'), h('div', { class: 'sub' }, `${townTitle(p)} · ${p} vecinos`), h('div', { class: 'coins', html: `${COIN}<b>${t.plata}</b> monedas de plata` })));
  tap(b, () => go('pueblo'));
  return b;
}

// Versión compacta para la pantalla de inicio (desde v2.7, que tiene aspecto de app)
export function townTile(go) {
  const t = town(); const p = population(t);
  const foto = get('puebloFoto', null);
  const art = foto && typeof foto === 'string' && foto.startsWith('data:image/')
    ? h('img', { class: 'tt-photo', src: foto, alt: '' })
    : h('div', { class: 'tt-art', html: SIERRA + MINI });
  const b = h('button', { class: 'tile tt', type: 'button', 'aria-label': `Tu pueblo: ${townTitle(p)}, ${p} vecinos, ${t.plata} monedas de plata` },
    art,
    h('span', { class: 'tt-txt' }, h('b', {}, 'Tu pueblo'), h('small', {}, `${townTitle(p)} · ${p} vecinos`), h('span', { class: 'coins', html: `${COIN}<b>${t.plata}</b>` })));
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
  basket: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18l-2 9H5z"/><path d="M8 10l3-6M16 10l-3-6"/></svg>',
};
const LIGHT_ORDER = ['auto', 'manana', 'tarde', 'atardecer', 'noche'];
const LIGHT_LABEL = { auto: 'Luz según la hora del día', manana: 'Luz de la mañana', tarde: 'Luz de mediodía', atardecer: 'Luz del atardecer', noche: 'De noche' };

// ---------------- Pantalla del pueblo ----------------
// Devuelve una función de limpieza (se llama al salir de la pantalla)
export function townScreen(app, back) {
  const today = dayKey();
  const root = h('div', { class: 'pv' });
  const stage = h('div', { class: 'pv-stage' });
  const loading = h('div', { class: 'pv-loading' }, h('div', { class: 'pv-spin' }), h('span', {}, 'Preparando tu pueblo…'));
  stage.append(loading);
  // cabecera
  const titleSub = h('div', { class: 'pv-sub' });
  const coins = h('div', { class: 'pv-coins', html: '' });
  const top = h('div', { class: 'pv-top' }, back, h('div', { class: 'pv-title' }, h('h1', {}, 'Tu pueblo'), titleSub), coins);
  // herramientas
  const tool = (icon, label, fn) => { const b = h('button', { class: 'pv-tool', type: 'button', 'aria-label': label, title: label, html: icon }); tap(b, fn, 200); return b; };
  const lightBtn = tool(I.sun, 'Cambiar la luz', () => cycleLight());
  const tools = h('div', { class: 'pv-tools' },
    tool(I.plus, 'Acercar', () => view && view.zoom(0.72)),
    tool(I.minus, 'Alejar', () => view && view.zoom(1.38)),
    h('i', { class: 'pv-sep' }),
    tool(I.rotL, 'Girar a la izquierda', () => view && view.rotate(-1)),
    tool(I.rotR, 'Girar a la derecha', () => view && view.rotate(1)),
    tool(I.home, 'Ver todo el pueblo', () => view && view.home()),
    h('i', { class: 'pv-sep' }),
    lightBtn,
    tool(I.help, 'Cómo funciona', () => openHelp()));
  // parte de abajo
  const bottom = h('div', { class: 'pv-bottom' });
  const hint = h('div', { class: 'pv-hint', hidden: true });
  const harvestBtn = h('button', { class: 'pv-harvest', type: 'button', hidden: true });
  const tray = h('div', { class: 'pv-tray', hidden: true, role: 'dialog' });
  bottom.append(hint, harvestBtn, tray);
  root.append(stage, top, tools, bottom);
  app.append(root);
  document.documentElement.classList.add('pv-open');
  const noGesture = (e) => e.preventDefault();
  root.addEventListener('gesturestart', noGesture);

  let view = null, closed = false, mode = null, selI = -1, moveFrom = -1, lastCat = get('puebloCat', 'casas'), pick = null, pickV = rv(), confirmRm = false;
  let lightMode = get('puebloLuz', 'auto'), flatDraw = null;
  if (!LIGHT_ORDER.includes(lightMode)) lightMode = 'auto';

  function refreshHead(pulse) {
    const t = town(), p = population(t);
    titleSub.innerHTML = `${esc(townTitle(p))} · ${I.people}<b>${p}</b> vecinos`;
    coins.innerHTML = `${COIN}<b>${t.plata}</b>`;
    coins.setAttribute('aria-label', `${t.plata} monedas de plata`);
    if (pulse) { coins.classList.remove('pv-pulse'); void coins.offsetWidth; coins.classList.add('pv-pulse'); }
    const crop = cropOf(t);
    if (crop && t.harvest !== today) { harvestBtn.hidden = false; harvestBtn.innerHTML = `${I.basket}<span>Recoger la cosecha de hoy</span><b>+${crop}</b>${COIN}`; }
    else harvestBtn.hidden = true;
  }
  tap(harvestBtn, () => {
    const x = town(), crop = cropOf(x);
    if (!crop || x.harvest === today) return;
    x.plata += crop; x.total += crop; x.harvest = today; saveTown(x);
    if (view) view.harvestFx();
    refreshHead(true);
    toast(`+${crop} ${crop === 1 ? 'moneda' : 'monedas'} de plata de la cosecha. Mañana habrá más.`);
  });

  // ---------- bandeja inferior ----------
  const trayRO = new ResizeObserver(() => { if (view) view.setInset(tray.hidden ? 0 : tray.offsetHeight + 12); });
  trayRO.observe(tray);
  function closeTray() {
    mode = null; selI = -1; moveFrom = -1; pick = null; confirmRm = false;
    tray.hidden = true; tray.innerHTML = '';
    if (view) { view.select(-1); view.select(-1, 'src'); view.preview(-1); view.setInset(0); }
    if (flatDraw) flatDraw();
    harvestVisible();
  }
  function harvestVisible() { refreshHead(); if (mode) harvestBtn.hidden = true; }
  function openTray(content) {
    tray.innerHTML = ''; tray.append(...content); tray.hidden = false;
    harvestBtn.hidden = true; hint.hidden = true;
    if (view) view.setInset(tray.offsetHeight + 12);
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
  const closeX = () => { const b = h('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(b, closeTray); return b; };
  const autoRot = (i, t) => {
    const x = i % N, y = Math.floor(i / N), st = (j) => t.grid[j] && (t.grid[j].b === 'calle' || t.grid[j].b === 'plaza');
    if (y < N - 1 && st(i + N)) return 0; if (x < N - 1 && st(i + 1)) return 1; if (x > 0 && st(i - 1)) return 3; if (y > 0 && st(i - N)) return 2; return 0;
  };
  const status = (b, t) => {
    const pop = population(t), have = t.grid.filter((c) => c && c.b === b.id).length;
    if (pop < b.need) return { ok: false, why: `Con ${b.need} vecinos`, long: `Se desbloquea cuando el pueblo tenga ${b.need} vecinos (ahora tiene ${pop}).`, lock: true };
    if (b.max && have >= b.max) return { ok: false, why: 'Ya tienes una', long: 'Solo puede haber una en el pueblo.' };
    if (t.plata < b.cost) return { ok: false, why: `${b.cost}`, long: `Te faltan ${b.cost - t.plata} monedas. Juega un poco más y vuelve.`, poor: true };
    return { ok: true };
  };
  const facts = (b) => [b.pop ? `${b.pop} vecinos` : '', b.crop ? `cosecha de ${b.crop} al día` : ''].filter(Boolean).join(' · ');

  function openBuild(i) {
    mode = 'build'; selI = i; pick = null; confirmRm = false;
    if (view) { view.select(i); view.preview(-1); view.focus(i); }
    const t = town();
    const tabs = h('div', { class: 'pv-tabs', role: 'tablist' });
    const cards = h('div', { class: 'pv-cards' });
    const foot = h('div', { class: 'pv-foot' });
    const renderFoot = () => {
      foot.innerHTML = '';
      if (!pick) { foot.append(h('p', { class: 'pv-foot-hint' }, 'Elige un edificio para verlo en su sitio.')); return; }
      const b = byId[pick], x = town(), st = status(b, x);
      const txt = h('div', { class: 'pv-foot-txt' }, h('b', {}, b.name), h('small', {}, st.ok ? [b.desc, facts(b)].filter(Boolean).join(' ') : st.long));
      const btn = h('button', { class: 'btn pv-buildbtn', type: 'button', disabled: !st.ok, html: `Construir <span class="pv-cost">${COIN}${b.cost}</span>` });
      tap(btn, () => build(i, b.id));
      foot.append(txt, btn);
    };
    const renderCards = (cat) => {
      lastCat = cat; set('puebloCat', cat);
      [...tabs.children].forEach((tb) => { const on = tb.dataset.cat === cat; tb.classList.toggle('on', on); tb.setAttribute('aria-selected', on ? 'true' : 'false'); });
      cards.innerHTML = '';
      const x = town();
      for (const b of BUILD.filter((bb) => bb.cat === cat)) {
        const st = status(b, x);
        const im = h('img', { alt: '', width: 72, height: 72, src: BLANK });
        lazyThumb(im, b.id);
        const card = h('button', { class: 'pv-card' + (st.ok ? '' : ' off') + (pick === b.id ? ' sel' : ''), type: 'button', 'data-id': b.id, 'aria-label': `${b.name}, ${b.cost} monedas${st.ok ? '' : '. ' + st.long}` },
          im, h('b', {}, b.name),
          st.lock ? h('span', { class: 'pv-lock', html: `${I.lock}${esc(st.why)}` }) : h('span', { class: 'pv-cost' + (st.poor ? ' poor' : ''), html: `${COIN}${b.cost}` }));
        tap(card, () => {
          pick = b.id; pickV = rv();
          [...cards.children].forEach((c) => c.classList.toggle('sel', c.dataset.id === b.id));
          if (view) view.preview(i, { b: b.id, v: pickV, r: FIXED.has(b.id) ? 0 : autoRot(i, town()) });
          renderFoot();
        }, 120);
        cards.append(card);
      }
    };
    for (const c of CATS) { const tb = h('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-cat': c.id }, c.name); tap(tb, () => renderCards(c.id), 120); tabs.append(tb); }
    openTray([h('div', { class: 'pv-head' }, h('div', { class: 'pv-head-txt' }, h('h3', {}, 'Solar libre'), h('p', { html: `¿Qué construimos aquí? Tienes ${COIN}<b>${t.plata}</b>` })), closeX()), tabs, cards, foot]);
    renderCards(CATS.some((c) => c.id === lastCat) ? lastCat : 'casas');
    renderFoot();
  }
  function build(i, id) {
    const x = town(), b = byId[id], st = status(b, x);
    if (!st.ok) { toast(st.long); return; }
    if (x.grid[i]) { toast('Este solar ya está ocupado.'); return; }
    const before = population(x);
    x.plata -= b.cost;
    x.grid[i] = { b: id, d: dayKey(), v: pickV, r: FIXED.has(id) ? 0 : autoRot(i, x) };
    saveTown(x);
    if (view) { view.preview(-1); view.setTown(x.grid, { build: [i] }); }
    closeTray(); refreshHead(true); snapSoon();
    toast(`${b.name}: ¡construida!`);
    const after = population(x);
    const unlocked = BUILD.filter((bb) => bb.need > before && bb.need <= after).map((bb) => bb.name);
    if (unlocked.length) setTimeout(() => { if (!closed) toast(`¡${after} vecinos! Ya puedes construir: ${unlocked.join(', ')}.`, 4200); }, 2700);
  }
  function openInfo(i) {
    const t = town(), c = t.grid[i]; if (!c) return;
    const b = byId[c.b];
    mode = 'info'; selI = i; confirmRm = false;
    if (view) { view.select(i); view.preview(-1); view.focus(i, false); }
    const act = (icon, label, fn, cls = '') => { const bt = h('button', { class: 'btn sec small pv-act ' + cls, type: 'button', html: `${icon}<span>${label}</span>` }); tap(bt, fn); return bt; };
    const rm = act(I.remove, 'Quitar', () => {
      if (!confirmRm) { confirmRm = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${b.cost})`; return; }
      const y = town(); if (!y.grid[i]) return;
      y.grid[i] = null; y.plata += b.cost; saveTown(y);
      if (view) view.setTown(y.grid, { remove: [i] });
      closeTray(); refreshHead(true); snapSoon();
      toast(`Quitado. Te devuelvo ${b.cost} ${b.cost === 1 ? 'moneda' : 'monedas'}.`);
    }, 'pv-rm');
    const acts = [];
    if (!FIXED.has(c.b)) acts.push(act(I.turn, 'Girar', () => {
      const y = town(); if (!y.grid[i]) return;
      y.grid[i].r = ((y.grid[i].r || 0) + 1) % 4; saveTown(y);
      if (view) view.setTown(y.grid, { rotate: [i] });
      snapSoon();
    }));
    acts.push(act(I.move, 'Mover', () => openMove(i)), rm);
    const since = c.d ? fechaCorta(c.d) : '';
    openTray([
      h('div', { class: 'pv-head' }, h('img', { class: 'pv-thumb', alt: '', src: view ? view.thumb(c.b) : 'data:,' }), h('div', { class: 'pv-head-txt' }, h('h3', {}, b.name), h('p', {}, facts(b) || 'Adorna el pueblo')), closeX()),
      h('p', { class: 'pv-desc' }, b.desc + (since ? ` Construida el ${since}.` : '')),
      h('div', { class: 'pv-acts' }, ...acts),
      h('p', { class: 'pv-small' }, `Si la quitas te devuelvo las ${b.cost} monedas. Aquí nada se pierde.`),
    ]);
  }
  function openMove(i) {
    const t = town(), c = t.grid[i]; if (!c) return;
    mode = 'move'; moveFrom = i; selI = -1;
    if (view) { view.select(-1); view.select(i, 'src'); view.preview(-1); }
    const cancel = h('button', { class: 'btn ghost small', type: 'button' }, 'Cancelar'); tap(cancel, closeTray);
    openTray([h('div', { class: 'pv-head' }, h('div', { class: 'pv-head-txt' }, h('h3', {}, `Mover: ${byId[c.b].name}`), h('p', {}, 'Toca un solar libre para llevarla allí, o toca otro edificio para cambiarlos de sitio.')), closeX()), cancel]);
  }
  function doMove(j) {
    const x = town(), i = moveFrom, c = x.grid[i];
    if (!c || j === i) { closeTray(); return; }
    const other = x.grid[j];
    x.grid[j] = c; x.grid[i] = other || null;
    saveTown(x);
    if (view) view.setTown(x.grid, { build: other ? [j, i] : [j], remove: other ? [] : [i] });
    closeTray(); snapSoon();
    toast(other ? 'Cambiados de sitio.' : 'Ya está en su nuevo sitio.');
  }
  function onTap(i) {
    if (mode === 'move') { if (i >= 0) doMove(i); else closeTray(); return; }
    if (i < 0) { closeTray(); return; }
    if (i === selI && mode) { closeTray(); return; }
    const t = town();
    if (t.grid[i]) openInfo(i); else openBuild(i);
  }
  function openHelp() {
    if (view) { view.select(-1); view.preview(-1); }
    mode = 'help';
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Entendido'); tap(ok, closeTray);
    openTray([
      h('div', { class: 'pv-head' }, h('div', { class: 'pv-head-txt' }, h('h3', {}, 'Cómo funciona tu pueblo')), closeX()),
      h('div', { class: 'pv-help' },
        h('p', {}, h('b', {}, 'Mirar: '), 'arrastra con un dedo para girar el pueblo. Con dos dedos, pellizca para acercar o alejar y desliza para moverte. También puedes usar los botones de la derecha.'),
        h('p', {}, h('b', {}, 'Construir: '), 'toca un solar libre y elige qué poner. Toca un edificio para girarlo, moverlo o quitarlo.'),
        h('p', { html: `<b>Monedas: </b>cada reto da ${COIN} plata: 3 si sale muy bien, 2 si sale bien y 1 siempre. La misión completa da 5 más. Huertos, olivares y otros edificios dan una cosecha cada día.` }),
        h('p', {}, h('b', {}, 'Tranquila: '), 'si quitas algo te devuelvo todas las monedas. Aquí nada se estropea ni se pierde, y no hay que cuidarlo a diario.'),
        h('p', {}, h('b', {}, 'Luz: '), 'cambia con la hora del día. Con el botón del sol puedes ver el pueblo de mañana, a mediodía, al atardecer o de noche.')),
      ok,
    ]);
  }
  function cycleLight() {
    lightMode = LIGHT_ORDER[(LIGHT_ORDER.indexOf(lightMode) + 1) % LIGHT_ORDER.length];
    set('puebloLuz', lightMode);
    if (view) view.setLight(lightMode);
    lightBtn.innerHTML = lightMode === 'noche' || lightMode === 'atardecer' ? I.moon : I.sun;
    toast(LIGHT_LABEL[lightMode], 1800);
  }
  lightBtn.innerHTML = lightMode === 'noche' || lightMode === 'atardecer' ? I.moon : I.sun;

  // ---------- foto del pueblo para la pantalla de inicio ----------
  let snapT = 0;
  function snapNow() { clearTimeout(snapT); snapT = 0; if (!view) return; try { const u = view.snapshot(); if (u && u.length < 400000) set('puebloFoto', u); } catch (e) { /* sin foto, se usa el dibujo */ } }
  function snapSoon() { clearTimeout(snapT); snapT = setTimeout(snapNow, 1800); }
  const onHide = () => { if (document.hidden && snapT) snapNow(); };
  document.addEventListener('visibilitychange', onHide);

  // ---------- primera vez ----------
  function showHint() {
    if (get('puebloVisto', false)) return;
    hint.innerHTML = 'Arrastra para girar · Pellizca para acercar<br><b>Toca un solar libre para construir</b>';
    hint.hidden = false;
  }

  refreshHead();
  const reduce = !!settings().reduceMotion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  import('./pueblo3d.js').then((m) => {
    if (closed) return;
    if (!m.webglOK()) throw new Error('sin WebGL');
    view = m.createView(stage, {
      reduceMotion: reduce, light: lightMode,
      population: () => population(town()),
      onTap,
      onInteract: () => { if (!hint.hidden) { hint.hidden = true; set('puebloVisto', true); } },
    });
    view.setTown(town().grid);
    window.__pv = view;
    loading.remove();
    showHint();
    if (!get('puebloFoto', null)) snapSoon();
  }).catch((e) => {
    if (closed) return;
    loading.remove();
    root.classList.add('pv-flatmode');
    flatDraw = fallback2D(stage, onTap);
    console.warn('Pueblo sin 3D:', e && e.message);
  });

  return () => {
    closed = true;
    document.removeEventListener('visibilitychange', onHide);
    if (snapT) snapNow();
    trayRO.disconnect();
    if (thumbRaf) cancelAnimationFrame(thumbRaf);
    root.removeEventListener('gesturestart', noGesture);
    if (view) { view.destroy(); view = null; window.__pv = null; }
    root.remove();
    document.documentElement.classList.remove('pv-open');
  };
}

function fechaCorta(k) {
  const M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [y, m, d] = String(k).split('-').map(Number);
  return d && m ? `${d} de ${M[m - 1]}` + (y !== new Date().getFullYear() ? ` de ${y}` : '') : '';
}

// Si el móvil no puede mostrar 3D: plano sencillo con los mismos solares
function fallback2D(stage, onTap) {
  const wrap = h('div', { class: 'pv-flat' });
  const draw = () => {
    wrap.innerHTML = '';
    const t = town();
    t.grid.forEach((c, i) => {
      const b = c && byId[c.b];
      const cell = h('button', { class: 'pv-fcell' + (b ? ' on c-' + b.cat : ''), type: 'button', 'aria-label': b ? b.name : 'Solar libre' }, b ? b.name.split(' ')[0] : '');
      tap(cell, () => onTap(i), 150);
      wrap.append(cell);
    });
  };
  draw();
  stage.append(h('p', { class: 'pv-flat-note' }, 'Este móvil no puede mostrar el pueblo en 3D. Aquí lo tienes en plano.'), wrap);
  return draw;
}
