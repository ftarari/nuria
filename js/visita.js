// Visitas guiadas: la de la app, al abrirla, y la del pueblo, la primera vez que se entra. Recorren las pantallas de verdad,
// iluminan cada cosa y la explican en una tarjeta. Qué se enseña y en qué orden está en js/visita-datos.js; aquí, el velo, el
// foco, la tarjeta, los botones y por dónde se iba.
//
// Mientras dura una visita no se puede tocar nada de debajo, y las pantallas no sacan sus avisos de la primera vez: se guardan
// y se dejan como estaban al terminar (VISTOS).
//
// Se guarda en nuria.visita = { general: { cap, n, hechas: { parte: 1 }, no: ya no sale sola }, pueblo: { … } }. Es de cada
// aparato: no va en la copia de seguridad.
import { h, tap, toast, ICON, brandmark } from './ui.js';
import { get, set, del } from './store.js';
import { anim } from './anim.js';
import { VISITAS } from './visita-datos.js';

// Avisos de la primera vez, con el valor que tienen cuando ya se han visto (null: solo se deja como estaba)
const VISTOS = { nivelVisto: 1, marcasVisto: 1, plusVisto: 1, candadoVisto: 1, puebloVisto: 3, puebloOido: 1, puebloGuia: 2, encargosVisto: 1, casaVista: 1, musicaDicho: 1, puebloFiestaVista: null };
const CERRAR = '.pv-tray:not([hidden]) :is(.pv-x[aria-label="Cerrar"],.pj-listo)';
const M = 12, SEP = 16; // margen de la tarjeta con el borde y con lo iluminado

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const est = (id) => get('visita', {})[id] || {};
const nota = (id, x) => { const v = get('visita', {}); v[id] = { ...v[id], ...x }; set('visita', v); };
const con3d = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
const conRaton = () => matchMedia('(hover:hover) and (pointer:fine)').matches;

// ---------- Avisos de la primera vez ----------
function aparta() {
  if (get('visitaGuarda', null)) return; // de una visita que se cortó: lo bueno es lo que ya estaba apartado
  set('visitaGuarda', Object.fromEntries(Object.keys(VISTOS).map((k) => [k, get(k, null)])));
  for (const [k, v] of Object.entries(VISTOS)) if (v != null) set(k, v);
}
function devuelve() {
  const g = get('visitaGuarda', null); if (!g) return;
  for (const [k, v] of Object.entries(g)) if (v == null) del(k); else set(k, v);
  del('visitaGuarda');
}
const aprende = (l) => { const g = get('visitaGuarda', null); if (!g) return; for (const k of l) g[k] = VISTOS[k]; set('visitaGuarda', g); };

// ---------- Encontrar en la pantalla lo que se ilumina ----------
const app = () => document.getElementById('app');
const cargando = () => app().querySelector('.pv-loading');
function pagina() { // la página abierta de las pestañas de arriba
  const b = [...app().querySelectorAll('.segtabs>.segtab')], i = b.findIndex((x) => x.getAttribute('aria-selected') === 'true');
  return i < 0 ? null : app().querySelectorAll('.pager>.page')[i];
}
const seVe = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
function busca(f, todos = false) {
  if (!f) return [];
  if (f.junto) return f.junto.flatMap((x) => busca(x, true));
  const [sel, txt] = Array.isArray(f) ? f : [f], raiz = sel[0] === '@' ? pagina() : app(); if (!raiz) return [];
  const s = sel[0] === '@' ? (sel[1] === '>' ? ':scope' + sel.slice(1) : sel.slice(1)) : sel;
  const l = [...raiz.querySelectorAll(s)].filter((e) => (!txt || e.textContent.includes(txt)) && seVe(e));
  return todos ? l : l.slice(0, 1);
}
// Rectángulo que los abarca, recortado a lo que se ve
function marco(l) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const e of l) {
    const r = e.getBoundingClientRect(), v = e.parentElement && e.parentElement.closest('.page,.view'), q = v ? v.getBoundingClientRect() : null; // lo que queda más abajo, desplazando, no cuenta
    a = Math.min(a, r.left); b = Math.min(b, q ? Math.max(q.top, r.top) : r.top); c = Math.max(c, r.right); d = Math.max(d, q ? Math.min(q.bottom, r.bottom) : r.bottom);
  }
  const p = 6, x0 = Math.max(4, a - p), y0 = Math.max(4, b - p), x1 = Math.min(innerWidth - 4, c + p), y1 = Math.min(innerHeight - 4, d + p);
  return x1 - x0 < 8 || y1 - y0 < 8 ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const igual = (a, b) => (!a || !b ? a === b : ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 1.5));

// go(ruta), ruta(): la de ahora · cambio(): al abrir y al cerrar, para el gesto «Atrás»
export function creaVisitas({ go, ruta, cambio = () => {} }) {
  let id = null, V = null, P = [], L = [], k = 0, panel = null; // visita, sus partes, sus paradas en fila, por cuál va, y si en vez de una parada hay una pregunta
  let root = null, foco = null, carta = null, turno = 0, reloj = 0, rect = null, puesta = null, pestanas = null, sola = false;
  let voy = null, hastaCuando = 0; // la pantalla a la que lleva la visita, mientras no se haya llegado (en el iPhone, el historial tarda un poco)
  const activa = () => !!id, yendo = () => voy && Date.now() < hastaCuando;

  // ---------- Abrir y cerrar ----------
  function abre(cual, { ofrecida = false } = {}) {
    if (id) return; id = cual; V = VISITAS[id]; sola = ofrecida;
    const sin = !con3d(), vale = (x) => !(sin && x.tresD); P = V.partes.filter(vale); L = P.flatMap((p) => p.paradas.filter(vale).map((x) => ({ ...x, parte: p })));
    const e = est(id), i = L.findIndex((x) => x.parte.id === e.cap); k = i < 0 ? 0 : Math.min(i + (e.n || 0), i + L[i].parte.paradas.length - 1);
    aparta(); pestanas = Object.entries(sessionStorage).filter(([x]) => x.startsWith('nuria.tab.'));
    foco = h('div', { class: 'vs-foco' }); carta = h('div', { class: 'vs-carta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vs-t', tabindex: '-1' });
    root = h('div', { class: 'vs' }, foco, carta); document.body.append(root);
    app().inert = true; document.documentElement.classList.add('vs-on');
    root.addEventListener('click', (ev) => { if (panel || !rect || ev.composedPath().includes(carta)) return; const { x, y, w, h: a } = rect; if (ev.clientX >= x && ev.clientX <= x + w && ev.clientY >= y && ev.clientY <= y + a) siguiente(); }); // tocar lo iluminado es seguir
    root.addEventListener('touchmove', (ev) => { if (!ev.target.closest('.vs-carta')) ev.preventDefault(); }, { passive: false });
    document.addEventListener('keydown', tecla, true); addEventListener('resize', ajusta); reloj = setInterval(vigila, 200);
    cambio(); portada();
  }
  function cierra() {
    if (!id) return; turno++; clearInterval(reloj); cierraBandeja();
    document.removeEventListener('keydown', tecla, true); removeEventListener('resize', ajusta);
    root.remove(); root = foco = carta = rect = puesta = panel = null; id = null; app().inert = false; document.documentElement.classList.remove('vs-on');
    try { for (const x of Object.keys(sessionStorage)) if (x.startsWith('nuria.tab.')) sessionStorage.removeItem(x); for (const [a, b] of pestanas) sessionStorage.setItem(a, b); } catch (e) { /* sin memoria de pestañas */ }
    devuelve(); cambio();
  }
  function tecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && document.activeElement === carta) { e.preventDefault(); const b = carta.querySelector('.btn:not(.ghost)'); if (b) b.click(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); atrasGesto(true); } else if (!panel && e.key === 'ArrowRight') { e.preventDefault(); siguiente(); } else if (!panel && e.key === 'ArrowLeft') { e.preventDefault(); anterior(); } else if (e.key === 'Tab') {
      const f = [...carta.querySelectorAll('button:not([disabled])')]; if (!f.length) return; const i = f.indexOf(document.activeElement); // el foco del teclado no se sale de la tarjeta
      if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[i < 0 || !e.shiftKey ? 0 : f.length - 1].focus(); }
    }
  }
  // El gesto «Atrás» del móvil vuelve a la parada anterior; en la primera, o con Escape, pregunta si se deja
  function atrasGesto(esc = false) {
    if (panel === 'portada') { luego(); return; } if (panel === 'fin') { termina(); return; }
    if (panel) { sigue(); return; } if (esc || k === 0) dejar(); else anterior();
  }

  // ---------- Paneles: portada, partes, dejarla y final ----------
  const boton = (txt, fn, cls = '', sub = '') => { const b = h('button', { class: ('btn ' + cls).trim(), type: 'button' }, sub ? h('span', {}, txt, h('small', {}, sub)) : txt); tap(b, fn, 250); return b; };
  const interruptor = () => { const b = h('button', { class: 'vs-sola', type: 'button', role: 'switch', 'aria-checked': String(!est(id).no) }, h('span', {}, V.avisa), h('span', { class: 'switch' }, h('i'))); tap(b, () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); nota(id, { no: v ? 0 : 1 }); }, 200); return b; };
  function enPanel(cual, ...cosas) { panel = cual; turno++; ilumina(null); root.classList.remove('claro'); carta.className = 'vs-carta vs-panel vs-' + cual; pinta(cosas); }
  function pinta(cosas) {
    carta.replaceChildren(...cosas.filter(Boolean)); carta.scrollTop = 0; ajusta();
    anim(carta, [{ opacity: .35 }, { opacity: 1 }], { duration: 200 });
    carta.focus({ preventScroll: true }); // la tarjeta entera, para que se lea; con Intro se pulsa el botón principal
  }
  const titulo = (t) => h('h2', { id: 'vs-t' }, t);
  const empezada = () => !!est(id).cap;
  function portada() {
    const p = L[k].parte, si = empezada();
    enPanel('portada', brandmark(60), titulo(si ? '¿Seguimos con la visita?' : V.portada[0]), h('p', {}, si ? `Ibas por «${p.n}».` : V.portada[1]),
      boton(si ? 'Seguir' : 'Empezar la visita', sigue), boton('Elegir qué ver', () => partes(portada), 'sec'), !sola && V.otraAqui ? boton(VISITAS[V.otra].n, laOtra, 'sec') : null, boton(sola ? 'Ahora no' : 'Cerrar', luego, 'ghost'), interruptor());
  }
  function laOtra() { const x = V.otra; cierra(); abre(x); }
  function partes(volver) {
    const hechas = est(id).hechas || {}, otra = VISITAS[V.otra];
    const fila = (ic, t, s, si, fn) => { const b = h('button', { class: 'vs-parte' + (si ? ' ya' : ''), type: 'button', 'aria-label': `${t}${si ? '. Ya vista' : ''}` }, h('span', { class: 'lic', html: ic }), h('span', { class: 'lt' }, h('b', {}, t), s ? h('small', {}, s) : null), h('span', { class: 'chev', html: si ? ICON.check : ICON.chev })); tap(b, fn, 250); return b; };
    enPanel('partes', titulo('¿Qué quieres ver?'),
      h('div', { class: 'vs-lista' }, ...P.map((p) => fila(p.i, p.n, '', hechas[p.id], () => { k = L.findIndex((x) => x.parte === p); sigue(); })), fila(otra.partes[0].i, otra.n, 'Es otra visita', false, laOtra)),
      boton('Volver', volver, 'ghost'));
  }
  function dejar() {
    enPanel('dejar', titulo('¿Dejamos la visita?'), h('p', {}, 'Se queda guardado por dónde ibas, para seguir otro día.'),
      boton('Seguir con la visita', sigue), boton('Dejarla por ahora', () => { nota(id, sitio()); cierra(); }, 'sec'), interruptor());
  }
  function luego() { const x = V.de, s = sola; if (empezada()) nota(id, sitio()); cierra(); if (s) toast(`Cuando quieras, ${x} está en Ajustes.`, 3500); }
  const sitio = () => { const p = L[k].parte; return { cap: p.id, n: k - L.findIndex((x) => x.parte === p) }; };
  // Al final. Si se ha saltado alguna parte, se ofrece antes
  function final() {
    const e = est(id), faltan = P.filter((p) => !(e.hechas || {})[p.id]);
    if (faltan.length) { enPanel('fin', brandmark(60), titulo('Has llegado al final'), h('p', {}, `Te has saltado ${faltan.map((p) => `«${p.n}»`).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`), boton('Ver lo que falta', () => { k = L.findIndex((x) => x.parte === faltan[0]); sigue(); }), boton('Terminar', () => { nota(id, { hechas: Object.fromEntries(P.map((p) => [p.id, 1])) }); final(); }, 'sec')); return; }
    enPanel('fin', brandmark(60), titulo(V.fin[0]), h('p', {}, V.fin[1]), ...(V.boton ? [boton(V.boton, termina)] : [boton('No hace falta', termina), boton('Sí, que salga otra vez', () => termina(false), 'sec')]));
  }
  function termina(no = true) { nota(id, { cap: null, n: 0, hechas: {}, no: no === false ? 0 : 1 }); const r = V.final || 'inicio'; cierra(); go(r); }

  // ---------- Paradas ----------
  const pestana = (t) => [...app().querySelectorAll('.segtabs>.segtab')].find((x) => x.querySelector('span').textContent === t);
  const antes = (p) => { const b = p.antes && busca(p.antes)[0]; if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }; // lo que tiene que estar puesto, si no lo está
  const viva = (p) => { if (ruta() === p.ruta && !cargando()) antes(p); return ruta() !== p.ruta || ((!p.pestana || pestana(p.pestana)) && (cargando() || ((!p.opcional || busca(p.foco).length) && (!p.bandeja || app().querySelector(p.bandeja[1]) || busca(p.bandeja[0]).length)))); }; // un grupo de juegos sin ninguno puesto no tiene pestaña; sin 3D, faltan botones
  // La parada que toca hacia delante (d = 1) o hacia atrás (-1), sin las que ahora no se pueden ver. Una bandeja que se cierra tarda un poco en dejar ver lo de detrás
  async function laQueToca(d) {
    let j = k + d; const mi = ++turno, hay = cierraSiSobra(L[j]); if (hay && L[j] && L[j].opcional) for (let t = 0; t < 600 && !viva(L[j]); t += 60) await espera(60);
    while (L[j] && !viva(L[j])) j += d; return mi === turno && id ? j : null;
  }
  async function siguiente() {
    const p = L[k]; if (p.sabe) aprende(p.sabe);
    const j = await laQueToca(1); if (j == null) return;
    if (!L[j] || L[j].parte !== p.parte) nota(id, { hechas: { ...est(id).hechas, [p.parte.id]: 1 } });
    if (!L[j]) { final(); return; } k = j; sigue();
  }
  async function anterior() { const j = await laQueToca(-1); if (j == null) return; if (!L[j]) { portada(); return; } k = j; sigue(); }
  function sigue() { panel = null; nota(id, sitio()); parada(); }
  function cierraBandeja() { const x = app().querySelector(CERRAR); if (x) x.click(); return !!x; }
  const cierraSiSobra = (p) => !(p && p.ruta === ruta() && p.bandeja && app().querySelector(p.bandeja[1])) && cierraBandeja();

  function parada() {
    const p = L[k], mi = ++turno, prim = !L[k - 1], sig = L[k + 1];
    root.classList.toggle('claro', !!p.claro); carta.className = 'vs-carta'; if (p.ruta !== ruta() || !p.foco) ilumina(null);
    const ch = h('button', { class: 'vs-cap', type: 'button', 'aria-label': `${p.parte.n}. Elegir otra parte` }, h('span', { class: 'lic', html: p.parte.i }), h('span', {}, p.parte.n), h('i', { html: ICON.chev })), x = h('button', { class: 'iconbtn vs-x', type: 'button', 'aria-label': 'Dejar la visita', html: ICON.close });
    tap(ch, () => partes(sigue), 250); tap(x, dejar, 250);
    const barra = h('div', { class: 'vs-barra', role: 'progressbar', 'aria-label': 'Por dónde va la visita', 'aria-valuemin': '0', 'aria-valuemax': String(L.length), 'aria-valuenow': String(k + 1) }, ...P.map((q) => { const l = L.filter((y) => y.parte === q), i = L.indexOf(l[0]); return h('i', { style: { flexGrow: String(l.length), '--v': Math.min(1, Math.max(0, (k + 1 - i) / l.length)) } }); }));
    const ant = boton('Atrás', anterior, 'ghost'), seg = boton(sig ? 'Siguiente' : 'Terminar', siguiente, '', sig && sig.parte !== p.parte ? sig.parte.n : ''); if (prim) ant.hidden = true;
    pinta([h('div', { class: 'vs-arriba' }, ch, x), h('div', { class: 'vs-txt', 'aria-live': 'polite' }, titulo(p.t), h('p', {}, p.xr && conRaton() ? p.xr : p.x)), barra, h('div', { class: 'vs-pie' }, ant, seg)]);
    prepara(p, mi).then((l) => { if (mi !== turno) return; puesta = l; ilumina(l.length ? marco(l) : null); }).catch((e) => console.warn('Visita:', e));
  }
  // Lleva la app a la parada: la pantalla, su pestaña y su bandeja. Devuelve lo que hay que iluminar
  async function prepara(p, mi) {
    puesta = null; const sigo = () => mi === turno;
    const hasta = async (f, ms) => { for (let t = 0; sigo(); t += 60) { const r = f(); if (r || t >= ms) return r; await espera(60); } return null; };
    await hasta(() => !yendo(), 1500); if (!sigo()) return [];
    if (ruta() !== p.ruta) { voy = p.ruta; hastaCuando = Date.now() + 1500; go(p.ruta); }
    await hasta(() => app().dataset.ruta === p.ruta, 3000); if (!sigo()) return [];
    cierraSiSobra(p);
    if (p.pestana) { const b = pestana(p.pestana); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }
    if (p.antes) { await hasta(() => !cargando(), 15000); if (!sigo()) return []; antes(p); }
    if (p.bandeja) {
      await hasta(() => !cargando(), 15000); if (!sigo()) return [];
      if (!app().querySelector(p.bandeja[1])) { const b = busca(p.bandeja[0])[0]; if (b) b.click(); await hasta(() => app().querySelector(p.bandeja[1]), 1500); if (!sigo()) return []; }
      if (p.pulsa) { const b = busca(p.pulsa)[0]; if (b) b.click(); }
      if (p.asoma) { const b = await hasta(() => busca(p.asoma)[0], 600); if (!sigo()) return []; if (b) b.scrollIntoView({ block: 'center', behavior: 'instant' }); }
    }
    if (!p.foco) return [];
    let l = await hasta(() => { const x = busca(p.foco); return x.length ? x : null; }, cargando() ? 15000 : 1500);
    if (!l || !sigo()) return [];
    if (!p.bandeja && l.length === 1 && l[0].closest('.view,.page')) l[0].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    // Espera a que esté quieto: las pestañas y las bandejas entran deslizándose
    let a = null; await hasta(() => { l = busca(p.foco); const b = l.length ? marco(l) : null, q = b && igual(a, b); a = b; return q; }, 1200);
    return l;
  }

  // ---------- Foco y sitio de la tarjeta ----------
  function vigila() { if (panel || !puesta || !puesta.length) return; if (!puesta.every((e) => e.isConnected)) { puesta = busca(L[k].foco); if (!puesta.length) return; } const r = marco(puesta); if (!igual(r, rect)) ilumina(r); }
  function ilumina(r) {
    rect = r; const nuevo = r && foco.classList.contains('no'); foco.classList.toggle('no', !r); foco.classList.toggle('nuevo', !!nuevo); // si no había nada iluminado, aparece en su sitio en vez de venir de lejos
    if (r) { const uno = puesta && puesta.length === 1 ? parseFloat(getComputedStyle(puesta[0]).borderTopLeftRadius) || 0 : 0; Object.assign(foco.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: Math.min(r.h / 2, Math.max(14, uno + 6)) + 'px' }); if (nuevo) { foco.getBoundingClientRect(); foco.classList.remove('nuevo'); } }
    ajusta();
  }
  // Debajo de lo iluminado; si no cabe, encima; si no, a un lado; y si no cabe en ningún sitio, abajo del todo, que lo de arriba es lo que más dice, salvo que arriba casi quepa
  function ajusta() {
    if (!root) return; const st = getComputedStyle(document.documentElement), arriba = M + (parseFloat(st.getPropertyValue('--safe-t')) || 0), abajo = innerHeight - M - (parseFloat(st.getPropertyValue('--safe-b')) || 0);
    const w = carta.offsetWidth, a = carta.offsetHeight, en = (v, x, y) => Math.max(x, Math.min(y, v)), derecha = innerWidth - M - w; let x = (innerWidth - w) / 2, y;
    if (panel) y = Math.max(arriba, (innerHeight - a) / 2);
    else if (!rect) y = abajo - a;
    else {
      const r = rect, cx = en(r.x + r.w / 2 - w / 2, M, derecha), cy = en(r.y + r.h / 2 - a / 2, arriba, Math.max(arriba, abajo - a));
      if (r.y + r.h + SEP + a <= abajo) [x, y] = [cx, r.y + r.h + SEP];
      else if (r.y - SEP - a >= arriba) [x, y] = [cx, r.y - SEP - a];
      else if (r.x + r.w + SEP + w <= innerWidth - M) [x, y] = [r.x + r.w + SEP, cy];
      else if (r.x - SEP - w >= M) [x, y] = [r.x - SEP - w, cy];
      else { const suelo = abajo - a; x = innerWidth > 900 ? derecha : cx; y = suelo - r.y < 90 || arriba + a - r.y < .3 * (r.y + r.h - suelo) ? arriba : suelo; }
    }
    carta.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    if (!root.classList.contains('lista')) requestAnimationFrame(() => root && root.classList.add('lista')); // la primera vez, sin deslizarse desde la esquina
  }

  // ---------- Cuándo sale sola ----------
  const ya = (cual) => { try { return sessionStorage.getItem('nuria.visita.' + cual); } catch (e) { return null; } };
  function ofrece(cual) {
    if (id || est(cual).no || ya(cual)) return false;
    try { sessionStorage.setItem('nuria.visita.' + cual, '1'); } catch (e) { /* saldrá otra vez en esta sesión */ }
    abre(cual, { ofrecida: true }); return true;
  }
  devuelve(); // por si la app se cerró en mitad de una visita
  return {
    activa, abre, ofrece, atras: () => atrasGesto(),
    // La app ha pasado a la pantalla r. Si no ha sido la visita (el botón de volver del navegador), se deja, y otro día sigue
    llega(r) {
      if (!id) { if (r === 'pueblo') setTimeout(() => { if (ruta() === 'pueblo') ofrece('pueblo'); }, 700); return; }
      if (yendo()) { if (r === voy) voy = null; return; }
      if (!panel && r !== L[k].ruta) { const x = V.de; cierra(); toast(`Dejamos aquí ${x}. Puedes seguirla en Ajustes.`, 3500); }
    },
  };
}
