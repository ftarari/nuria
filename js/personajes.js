// Personajes: la pantalla para crear el de Nuria y los que ella quiera, y cambiarles el cuerpo, la cara, el pelo, la ropa y la forma de andar.
// Lo que se puede elegir y cómo se guarda está en js/personajes-datos.js, y la figura en 3D, en js/personajes3d.js.
import { h as el, tap, toast, ICON, hideSheet } from './ui.js';
import * as D from './personajes-datos.js';
import { RETAL, retales, retalesTxt } from './retales.js';

const svg = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  cambia: svg('<path d="M4 20l1-4.200L15.800 5a2.200 2.200 0 0 1 3.200 0 2.200 2.200 0 0 1 0 3.200L8.200 19z"/><path d="M13.800 7l3.200 3.200"/>'), mas: svg('<path d="M12 5v14M5 12h14"/>', 2.6), puntos: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  dado: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500v.01M15.500 8.500v.01M12 12v.01M8.500 15.500v.01M15.500 15.500v.01" stroke-width="2.800"/>'), atras: svg('<path d="M8.500 5L4 9.500 8.500 14"/><path d="M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>'),
  ojo: svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'), cara: svg('<circle cx="12" cy="12" r="8.500"/><path d="M9 10v.01M15 10v.01" stroke-width="2.800"/><path d="M8.500 14.500c1 1.200 2.100 1.700 3.500 1.700s2.500-.5 3.500-1.700"/>'), cuerpo: svg('<circle cx="12" cy="5" r="2.500"/><path d="M8 21v-6l-1.500-1V10.500a1.500 1.500 0 0 1 1.500-1.500h8a1.500 1.500 0 0 1 1.500 1.500V14L16 15v6M12 16v5"/>'),
  rotL: svg('<path d="M4 12a8 8 0 1 0 2.400-5.700"/><path d="M4 4v4.500h4.500"/>'), rotR: svg('<path d="M20 12a8 8 0 1 1-2.400-5.700"/><path d="M20 4v4.500h-4.500"/>'), copia: svg('<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>'), borra: svg('<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13"/>'),
};
const css = (n) => '#' + n.toString(16).padStart(6, '0'), nombre = (p) => p.n || (p.yo ? 'Tu personaje' : 'Sin nombre'), copia = (x) => JSON.parse(JSON.stringify(x)), uno = (l) => l[Math.floor(Math.random() * l.length)];
const PESTANAS = [['cuerpo', 'Cuerpo'], ['cara', 'Cara'], ['pelo', 'Pelo'], ['ropa', 'Ropa'], ['adornos', 'Complementos'], ['andar', 'Andares']];
const DE_YO = [['casa', 'Contigo', 'Se ve por el pueblo y en tu casa.'], ['no', 'Descansando', 'No sale; queda aquí guardado.']];

// quien: con quién se empieza · verlo(id): ir a verlo por el pueblo
export function peopleScreen(app, volver, { quien = null, verlo = null } = {}) {
  let lista = D.personajes(); if (!lista.some((p) => p.yo)) { lista.unshift({ ...D.nuevo('mujer', true), donde: 'casa' }); D.guarda(lista); }
  const root = el('div', { class: 'pv cs pj' }), stage = el('div', { class: 'pv-stage' }), loading = el('div', { class: 'pv-loading' }, el('div', { class: 'pv-spin' }), el('span', {}, 'Abriendo el probador…')); stage.append(loading);
  const title = el('b', { class: 'pv-tname' }), sub = el('span', { class: 'pv-sub' }), tbtn = el('button', { class: 'pv-title pj-titulo', type: 'button' }, title, sub), top = el('div', { class: 'pv-top' }, volver, tbtn);
  const tool = (ic, label, fn) => { const b = el('button', { class: 'pv-tool', type: 'button', 'aria-label': label, title: label, html: ic }); tap(b, fn, 120); return b; };
  const tVista = tool(I.cara, 'Ver la cara', () => { const c = view && view.encuadre !== 'cara'; if (view) view.enfoca(c ? 'cara' : 'cuerpo', true); vista(); }), tAtras = tool(I.atras, 'Deshacer', () => deshaz()), tDado = tool(I.dado, 'Al azar', () => azar()), tools = el('div', { class: 'pv-tools' }, tVista, tool(I.rotL, 'Girar a la izquierda', () => view && view.gira(-Math.PI / 4)), tool(I.rotR, 'Girar a la derecha', () => view && view.gira(Math.PI / 4)), el('i', { class: 'pv-sep pj-solo' }), tDado, tAtras); tDado.classList.add('pj-solo'); tAtras.classList.add('pj-solo');
  const fila = el('div', { class: 'pj-lista', role: 'tablist', 'aria-label': 'Personajes' }), bCam = el('button', { class: 'pv-build', type: 'button', html: `${I.cambia}<span>Cambiar</span>` }), bMas = el('button', { class: 'pv-harvest', type: 'button', html: `${I.puntos}<span>Nombre y más</span>` }), bar = el('div', { class: 'pv-bar cs-bar' }, bCam, bMas), tray = el('div', { class: 'pv-tray', hidden: true, role: 'dialog' }), bottom = el('div', { class: 'pv-bottom' }, fila, bar, tray);
  bottom.addEventListener('wheel', (e) => { const f = e.target.closest('.pv-tabs,.pj-lista,.cs-colores,.cs-grupos'); if (!f || f.scrollWidth <= f.clientWidth + 1 || e.deltaX || e.ctrlKey) return; f.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
  root.append(stage, top, tools, bottom); app.append(root); document.documentElement.classList.add('pv-open'); const noGesto = (e) => e.preventDefault(); root.addEventListener('gesturestart', noGesto);

  let view = null, cerrada = false, modo = null, p = lista.find((x) => x.id === quien) || lista[0], pest = 'ropa', sub2 = {}, pila = [], ultimo = '', cuando = 0, tg = 0, seguro = false, tanda = 0, probando = null;
  const quieto = document.documentElement.classList.contains('rm');

  // ---------- guardar y deshacer ----------
  const guarda = () => { clearTimeout(tg); tg = 0; D.guarda(lista); }, luego = () => { clearTimeout(tg); tg = setTimeout(guarda, 500); };
  // Antes de cada cambio se apunta cómo estaba. Mover la misma barra varias veces seguidas cuenta como un solo cambio
  function apunta(k) { deja(); const t = performance.now(); if (k && k === ultimo && t - cuando < 1500) { cuando = t; return; } ultimo = k || ''; cuando = t; pila.push(JSON.stringify(p)); if (pila.length > 60) pila.shift(); tAtras.disabled = false; }
  function pon(q) { const i = lista.findIndex((x) => x.id === q.id); lista[i] = p = q; }
  function deshaz() { if (probando) { deja(); repinta(); return; } if (!pila.length) return; pon(JSON.parse(pila.pop())); ultimo = ''; tAtras.disabled = !pila.length; cambia(); repinta(); }
  function cambia() { if (view) view.viste(p); luego(); }

  // ---------- probarse lo que cuesta retales ----------
  // Se ve puesto antes de decidirse; hasta que no se consigue, el personaje sigue vestido como estaba. que: { k, n, ids, q, pone }
  function pruebate(que) { deja(); probando = que; if (view) view.viste(que.q); tAtras.disabled = false; repinta(); }
  function deja() { if (!probando) return; probando = null; prob.hidden = true; prob.innerHTML = ''; tAtras.disabled = !pila.length; if (view) view.viste(p); }
  function pintaPrueba() {
    prob.innerHTML = ''; prob.hidden = !probando; if (!probando) return; const { n, ids, pone } = probando, c = ids.reduce((a, id) => a + D.precio(id), 0), hay = retales(), falta = c - hay;
    const no = el('button', { class: 'pv-x', type: 'button', 'aria-label': 'Quitárselo', html: ICON.close }); tap(no, () => { deja(); repinta(); }, 80);
    const si = falta > 0 ? null : el('button', { class: 'btn small', type: 'button' }, 'Conseguir'); if (si) tap(si, () => { if (!D.consigue(ids)) return; apunta(); pone(); cambia(); repinta(); toast(ids.length > 1 ? 'Conseguido. Todo esto ya es de todos tus personajes.' : 'Conseguido. Ya es de todos tus personajes.'); }, 300);
    prob.append(el('i', { html: RETAL }), el('p', {}, el('b', {}, n), falta > 0 ? `Cuesta ${retalesTxt(c)}. Te faltan ${falta}, que se ganan en los juegos de mesa y de cartas.` : `Cuesta ${retalesTxt(c)} y tienes ${hay}.`), ...[si, no].filter(Boolean));
  }

  // ---------- cabecera y lista ----------
  function cabeza() {
    title.textContent = nombre(p); const f = p.f, d = D.DONDE.find((x) => x[0] === p.donde); sub.textContent = p.yo ? 'Eres tú' : `${D.edadTxt(f.edad, !f.hombre)} · ${d[1]}`; tbtn.setAttribute('aria-label', `${title.textContent}. Cambiar el nombre y otras cosas`);
  }
  tap(tbtn, () => (modo === 'mas' ? cierra() : masCosas()), 160);
  const vista = () => { const c = !!view && view.encuadre === 'cara'; tVista.innerHTML = c ? I.cuerpo : I.cara; tVista.setAttribute('aria-label', c ? 'Ver de cuerpo entero' : 'Ver la cara'); tVista.title = tVista.getAttribute('aria-label'); };
  const muestra = (q, e, cls = '') => { const c = el('canvas', { class: 'cs-mini pj-mini ' + cls, width: 208, height: 208, 'aria-hidden': 'true' }), n = tanda; if (view) view.muestra(q, e, () => n !== tanda).then((k) => { if (k && c.isConnected) { c.getContext('2d').drawImage(k, 0, 0); c.classList.add('ya'); } }); return c; };
  function retratos() {
    fila.innerHTML = ''; for (const q of lista) { const b = el('button', { class: 'pj-quien' + (q.id === p.id ? ' on' : '') + (q.donde === 'no' ? ' no' : ''), type: 'button', role: 'tab', 'aria-selected': q.id === p.id ? 'true' : 'false' }, muestra(q, 'pelo'), el('span', {}, q.yo && !q.n ? 'Tú' : nombre(q))); tap(b, () => elige(q), 120); fila.append(b); }
    if (lista.length < D.TOPE) { const b = el('button', { class: 'pj-quien nuevo', type: 'button', 'aria-label': 'Crear otro personaje' }, el('i', { html: I.mas }), el('span', {}, 'Nuevo')); tap(b, () => crear(), 160); fila.append(b); }
    const on = fila.querySelector('.on'); if (on) fila.scrollTo({ left: on.offsetLeft - fila.clientWidth / 2 + 40 });
  }
  function elige(q) { deja(); if (q.id === p.id && view) { view.saluda(); return; } p = q; pila = []; ultimo = ''; tAtras.disabled = true; if (view) { view.enfoca('cuerpo', true); view.viste(p).then(() => view && view.saluda()); } [...fila.children].forEach((b, i) => { const on = lista[i] === p; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); vista(); cabeza(); }

  // ---------- bandeja ----------
  const alLado = () => innerWidth >= 1000 && innerHeight >= 560;
  const ajusta = () => { root.classList.toggle('cs-abierta', !tray.hidden); if (!view) return; if (!tray.hidden && alLado()) view.margen(76, 26, tray.offsetWidth + 34); else view.margen(76, (tray.hidden ? bottom.offsetHeight : tray.offsetHeight + 10) + 8, 0); }, RO = new ResizeObserver(ajusta); RO.observe(tray); RO.observe(fila);
  function cierra() { deja(); if (tg) guarda(); if (view) { view.anda(false); view.enfoca('cuerpo', true); } modo = null; seguro = false; tanda++; root.classList.remove('pj-edita'); tray.hidden = true; tray.innerHTML = ''; bar.hidden = fila.hidden = false; vista(); cabeza(); retratos(); ajusta(); }
  function bandeja(m, cosas) { modo = m; seguro = false; root.classList.toggle('pj-edita', m === 'edita'); tray.className = 'pv-tray m-' + m; tray.innerHTML = ''; tray.append(...cosas.filter(Boolean)); tray.hidden = false; bar.hidden = fila.hidden = true; ajusta(); }
  const equis = (fn) => { const b = el('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(b, fn || cierra); return b; };
  const cab = (tit, s) => el('div', { class: 'pv-head' }, el('div', { class: 'pv-head-txt' }, el('h3', {}, tit), s ? el('p', {}, s) : null), equis());
  volver.antes = () => { if (!modo) return false; cierra(); return true; };

  // ---------- crear ----------
  function crear() {
    if (!view) return; tanda++; const tipos = [['mujer', 'Mujer'], ['hombre', 'Hombre'], ['nina', 'Niña'], ['nino', 'Niño']], g = el('div', { class: 'pj-tipos' });
    for (const [t, n] of tipos) { const q = D.nuevo(t), b = el('button', { class: 'pv-card', type: 'button' }, muestra(q, 'cuerpo', 'alta'), el('b', {}, n)); tap(b, () => nace(q, true), 300); g.append(b); }
    const d = el('button', { class: 'btn sec', type: 'button', html: `${I.dado}<span>Sorpréndeme</span>` }); tap(d, () => nace(D.alAzar(), false), 300); bandeja('crear', [cab('Un personaje nuevo', 'Elige por dónde empezar. Luego podrás cambiarlo todo.'), g, el('div', { class: 'cs-pie' }, d)]);
  }
  function nace(q, edita) { lista.push(q); guarda(); cierra(); elige(q); retratos(); if (edita) editar('ropa'); }

  // ---------- nombre, dónde vive, copiar y borrar ----------
  tap(bMas, () => masCosas()); tap(bCam, () => editar());
  function masCosas() {
    const inp = el('input', { class: 'pv-name', type: 'text', maxlength: D.LARGO, value: p.n, placeholder: 'Escribe un nombre', 'aria-label': 'Nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' }); inp.addEventListener('input', () => { p.n = inp.value.replace(/\s+/g, ' ').trimStart().slice(0, D.LARGO); cabeza(); luego(); }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    const caja = el('div', { class: 'pv-levels', role: 'radiogroup' }), pinta = () => { caja.innerHTML = ''; for (const [k, n, t] of p.yo ? DE_YO : D.DONDE) { const on = p.yo ? (p.donde === 'no') === (k === 'no') : p.donde === k, b = el('button', { class: 'pv-level' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false' }, el('i', { html: on ? ICON.check || svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 3) : '' }), el('span', {}, el('b', {}, n), el('small', {}, t))); tap(b, () => { p.donde = k; luego(); pinta(); cabeza(); }, 100); caja.append(b); } }; pinta();
    const bCop = el('button', { class: 'btn sec small', type: 'button', html: `${I.copia}<span>Hacer una copia</span>` }), bBor = p.yo ? null : el('button', { class: 'btn sec small pj-borra', type: 'button', html: `${I.borra}<span>Borrar</span>` });
    const bVer = verlo && p.donde !== 'no' ? el('button', { class: 'btn sec small', type: 'button', html: `${I.ojo}<span>Verlo en el pueblo</span>` }) : null; if (bVer) tap(bVer, () => { guarda(); verlo(p.id); }, 300);
    tap(bCop, () => { if (lista.length >= D.TOPE) { toast(`Caben ${D.TOPE} personajes como mucho.`); return; } const q = D.limpia({ ...copia(p), id: null, yo: 0, n: p.n ? `${p.n.slice(0, D.LARGO - 2)} 2` : '', donde: p.yo ? 'pueblo' : p.donde }); nace(q, false); toast('Copia hecha. Cámbiala a tu gusto.'); });
    if (bBor) tap(bBor, () => { if (!seguro) { seguro = true; bBor.classList.add('pv-confirm'); bBor.querySelector('span').textContent = 'Sí, borrar'; return; } const i = lista.indexOf(p), n = nombre(p); lista.splice(i, 1); guarda(); const q = lista[Math.max(0, i - 1)]; p = { id: '' }; elige(q); cierra(); toast(`${n} se ha borrado.`); }, 260);
    bandeja('mas', [cab(p.yo ? 'Tu personaje' : 'Nombre y más'), el('div', { class: 'pv-scroll' }, el('h4', {}, 'Nombre'), inp, el('h4', {}, 'Dónde está'), caja, el('div', { class: 'pj-dos' }, bVer, bCop, bBor))]);
  }

  // ---------- cambiar ----------
  let cuerpo = null, tabs = null; const prob = el('div', { class: 'pj-probar', hidden: true, 'aria-live': 'polite' });
  function editar(de) {
    if (de) pest = de; tabs = el('div', { class: 'pv-tabs', role: 'tablist' }); for (const [k, n] of PESTANAS) { const b = el('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-k': k }, n); tap(b, () => { if (pest === k) return; pest = k; repinta(true); }, 80); tabs.append(b); }
    const listo = el('button', { class: 'btn small pj-listo', type: 'button' }, 'Listo'); tap(listo, () => { cierra(); if (view) view.saluda(); }); cuerpo = el('div', { class: 'pj-cuerpo' }); tAtras.disabled = !pila.length;
    bandeja('edita', [el('div', { class: 'pj-arriba' }, tabs, listo), prob, cuerpo]); repinta(true);
  }
  function repinta(enfoca) {
    if (enfoca) deja(); if (modo !== 'edita') { cabeza(); retratos(); return; } pintaPrueba(); tanda++; if (view) view.olvida(); cabeza(); [...tabs.children].forEach((b) => { const on = b.dataset.k === pest; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) tabs.scrollTo({ left: b.offsetLeft - tabs.offsetLeft - 60, behavior: enfoca ? 'smooth' : 'auto' }); });
    const alto = cuerpo.scrollTop; cuerpo.innerHTML = ''; const [cosas, encuadre] = PAGINA[pest](); cuerpo.append(...cosas.filter(Boolean)); cuerpo.scrollTop = enfoca ? 0 : alto; if (view) { if (enfoca) { view.enfoca(encuadre, encuadre !== view.encuadre && encuadre !== 'cuerpo'); vista(); } if (pest !== 'andar') view.anda(false); }
  }
  // Grupos dentro de una pestaña
  function grupos(l) { const act = l.some((x) => x[0] === sub2[pest]) ? sub2[pest] : l[0][0], f = el('div', { class: 'cs-grupos', role: 'tablist' }); for (const [k, n] of l) { const b = el('button', { type: 'button', role: 'tab', class: k === act ? 'on' : '', 'aria-selected': k === act ? 'true' : 'false' }, n); tap(b, () => { if (sub2[pest] === k) return; sub2[pest] = k; repinta(true); }, 80); f.append(b); } setTimeout(() => { const b = f.querySelector('.on'); if (b) f.scrollLeft = b.offsetLeft - f.offsetLeft - 50; }); return [act, f]; }
  // Barra para ajustar un rasgo. En el centro se queda enganchada, para poder volver a lo de antes
  function barra({ n, a, b, v, min = -1, max = 1, k, fn, txt }) {
    const i = el('input', { type: 'range', min: Math.round(min * 100), max: Math.round(max * 100), step: 1, value: Math.round(v * 100), 'aria-label': n }), val = txt ? el('em', {}, txt(v)) : null, dos = min < 0, llena = () => { const x = (i.value - i.min) / (i.max - i.min) * 100, c = dos ? 50 : 0; i.style.setProperty('--a', Math.min(x, c) + '%'); i.style.setProperty('--b', Math.max(x, c) + '%'); }; llena();
    i.addEventListener('input', () => { let x = +i.value / 100; if (dos && Math.abs(x) < 0.07) { x = 0; i.value = 0; } llena(); apunta(k); fn(x); if (val) val.textContent = txt(x); cambia(); }); return el('label', { class: 'pj-barra' }, el('span', {}, n, val), i, a ? el('div', {}, el('small', {}, a), el('small', {}, b)) : null);
  }
  const chapas = (l, v, fn, rotulo) => { const f = el('div', { class: 'pj-chapas', role: 'radiogroup', 'aria-label': rotulo }); for (const [k, n] of l) { const b = el('button', { class: 'pv-tab' + (k === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': k === v ? 'true' : 'false' }, n); tap(b, () => { if (k === v) return; apunta(); fn(k); cambia(); repinta(); }, 80); f.append(b); } return f; };
  function colores(l, v, fn, { rotulo = 'Color', libre = true, k = 'color' } = {}) {
    const f = el('div', { class: 'cs-colores', role: 'group', 'aria-label': rotulo }); let hay = false; const pinta = (n) => { [...f.children].forEach((b) => b.classList.toggle('on', b.dataset.v === String(n))); };
    for (const [n, c] of l) { const w = typeof c === 'number' ? c : null, id = String(w == null ? n : w), b = el('button', { class: 'cs-color', type: 'button', 'aria-label': n, title: n, 'data-v': id }, el('i', { style: { background: w == null ? c : css(w) } })); if (id === String(v)) { b.classList.add('on'); hay = true; } tap(b, () => { apunta(); fn(w == null ? n : w); pinta(id); cambia(); }, 60); f.append(b); }
    if (libre) { const i = el('input', { type: 'color', value: css(v), 'aria-label': 'Otro color' }), b = el('label', { class: 'cs-color cs-libre' + (hay ? '' : ' on'), title: 'Otro color', 'data-v': 'libre' }, el('i', hay ? {} : { style: { background: css(v) } }), i); i.addEventListener('input', () => { apunta(k); fn(parseInt(i.value.slice(1), 16)); b.firstChild.style.background = i.value; pinta('libre'); cambia(); }); f.append(b); } setTimeout(() => { const b = f.querySelector('.on'); if (b && f.scrollWidth > f.clientWidth) f.scrollLeft = b.offsetLeft - f.offsetLeft - 120; }); return f;
  }
  const h4 = (t) => el('h4', {}, t), conRotulo = (t, f) => el('div', { class: 'cs-tinte' }, el('span', {}, t), f);
  // Cartas con la prenda o el peinado puestos en este mismo personaje
  // l: [clave, nombre, el personaje con ello puesto, precio en retales y las prendas que hay que conseguir]
  function cartas(l, v, e, fn) { // e: cómo se enseña, igual para todas o según cuál
    const g = el('div', { class: 'pj-cartas' });
    for (const [k, n, q, precio, ids] of l) {
      const se = !!probando && probando.k === k, on = probando ? se : k === v, b = el('button', { class: 'pv-card' + (on ? ' sel' : '') + (precio ? ' cerrada' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false' }, q ? muestra(q, typeof e === 'function' ? e(k) : e) : el('i', { class: 'pj-nada' }), el('b', {}, n), precio ? el('em', { class: 'pj-precio', 'aria-label': retalesTxt(precio), html: `${RETAL}${precio}` }) : null);
      tap(b, () => { if (precio) { if (!se) pruebate({ k, n, ids, q, pone: () => fn(k) }); return; } if (k === v) { if (probando) { deja(); repinta(); } return; } apunta(); fn(k); cambia(); repinta(); }, 100); g.append(b);
    }
    return g;
  }
  const nota = () => el('p', { class: 'pj-nota re-nota' }, el('i', { html: RETAL }), el('span', {}, 'Tienes ', el('b', {}, retalesTxt(retales())), retales() < 40 ? '. Se ganan en los juegos de mesa y de cartas.' : '.'));
  const prueba = (fn) => { const q = copia(p); fn(q); return q; };

  const DE_SITIO = { arriba: 'torso', abajo: 'piernas', encima: 'torso', pies: 'pies', medias: 'medias', cabeza: 'cabeza', gafas: 'cara', pendientes: 'cara', collar: 'torso', flor: 'cabeza', cuello: 'torso', cintura: 'torso', muneca: 'manos', mano: 'cuerpo' };
  const DE_MUESTRA = { pendientes: 'oreja', collar: 'escote', cuello: 'escote', reloj: 'muneca', pulseras: 'munecad', flor: 'sien', ramillete: 'sien', lazo_lado: 'sien', flor_peinas: 'cabeza', lazo: 'nuca', velo: 'velo', mochila: 'espalda' }; // las muestras de lo pequeño y de lo que va por detrás
  // Todo lo de un apartado (vestidos, calzado, gafas…): qué se pone y de qué color y tela
  function sitio(g) {
    const s = D.sitioDe(g), S = D.SITIOS[s], x = p.r[s], ids = D.prendasDe(g, p.f), suya = !!x && ids.includes(x[0]), tapa = D.tapado(p, g), alta = g === 'vestidos' || g === 'mano';
    const l = ids.map((id) => [id, D.PRENDAS[id][1], prueba((q) => { if (!q.r[s] || q.r[s][0] !== id || tapa) D.pon(q, s, id); D.destapa(q, g); if (s === 'medias') D.piernas(q); if (s === 'pendientes' && D.tapaOrejas(q)) q.f.pelo[0] = 'mono'; }), x && x[0] === id ? 0 : D.precio(id), [id]]), hayPrecio = l.some((y) => y[3]); if (!S.pide) l.unshift(['', 'Nada', null]);
    const c = cartas(l, suya && !tapa ? x[0] : '', (id) => DE_MUESTRA[id] || (s !== 'flor' && DE_MUESTRA[s]) || (alta ? 'cuerpo' : DE_SITIO[s]), (id) => { D.pon(p, s, id); if (id) D.destapa(p, g); }); if (alta) c.classList.add('altas'); const poco = probando ? '' : s === 'medias' ? D.tapaPiernas(p) : s === 'pendientes' ? D.tapaOrejas(p) : '', cos = [hayPrecio ? nota() : null, poco ? el('p', { class: 'pj-nota' }, poco) : null, c];
    if (tapa) return [el('p', { class: 'pj-nota' }, tapa), ...cos]; if (!suya || probando) return cos; const d = D.PRENDAS[x[0]], o = d[5], dos = o.dos || (x[3] ? 'Dibujo' : ''), F = [];
    if (o.dib) F.push(h4('Tela'), chapas(D.ESTAMPADOS, x[3] || 'liso', (k) => { x[3] = k === 'liso' ? null : k; }, 'Tela')); F.push(dos ? conRotulo(o.dos ? 'Tela' : 'Fondo', colores(D.TELAS, x[1], (c) => { x[1] = c; }, { k: s + 1 })) : colores(D.TELAS, x[1], (c) => { x[1] = c; }, { k: s + 1 })); if (dos) F.push(conRotulo(dos, colores(D.TELAS, x[2], (c) => { x[2] = c; }, { k: s + 2 })));
    return [el('div', { class: 'pj-tinte' }, ...F), ...cos];
  }
  const PAGINA = {
    cuerpo() {
      const f = p.f, nino = f.edad < 0.35; return [[chapas(nino ? [[0, 'Niña'], [1, 'Niño']] : [[0, 'Mujer'], [1, 'Hombre']], f.hombre, (k) => { f.hombre = k; if (!k) f.cejas = 0; else f.labios = 0; D.arregla(p); }, 'Mujer u hombre'),
        ...D.CUERPO.filter(([k, , , , q]) => (!q || (q === 1 && !f.hombre && f.edad > 0.7))).map(([k, n, a, b]) => barra({ n, a, b, k, v: f[k], min: k === 'edad' ? 0 : -1, max: k === 'edad' ? 2 : 1, txt: k === 'edad' ? (v) => D.edadTxt(v, !f.hombre) : null, fn: (v) => { f[k] = v; } })), h4('Tono de piel'), colores(D.PIELES.map(([n, c]) => [n, `rgb(${[232, 194, 170].map((x, i) => Math.round((x * c[i]) / 255)).join()})`]), D.PIELES[f.piel][0], (n) => { f.piel = D.PIELES.findIndex((x) => x[0] === n); }, { libre: false, rotulo: 'Tono de piel' })], 'cuerpo'];
    },
    cara() {
      const f = p.f, [g, fil] = grupos(Object.keys(D.CARA).map((k) => [k, D.CARA[k][0]])), L = D.CARA[g][1].map(([k, n, a, b]) => barra({ n, a, b, k, v: f.cara[k] || 0, min: D.soloMas(k) ? 0 : -1, fn: (v) => { if (v) f.cara[k] = v; else delete f.cara[k]; } })), A = [];
      if (g === 'forma') A.push(chapas(D.CARAS.map((n, i) => [i, n]), f.ovalo, (k) => { f.ovalo = k; }, 'Forma de la cara'));
      if (g === 'ojos') A.push(colores(D.OJOS, D.OJOS[f.ojos][0], (n) => { f.ojos = D.OJOS.findIndex((x) => x[0] === n); }, { libre: false, rotulo: 'Color de los ojos' }), conRotulo('Cejas', chapas(D.CEJAS.map((n, i) => [i, n]), f.cejas, (k) => { f.cejas = k; }, 'Cejas')));
      if (g === 'boca') L.push(barra({ n: 'Carmín', a: 'Sin', b: 'Intenso', k: 'labios1', v: f.labios, min: 0, fn: (v) => { f.labios = v; } }));
      if (g === 'piel') { A.push(colores(D.PIELES.map(([n, c]) => [n, `rgb(${[232, 194, 170].map((x, i) => Math.round((x * c[i]) / 255)).join()})`]), D.PIELES[f.piel][0], (n) => { f.piel = D.PIELES.findIndex((x) => x[0] === n); }, { libre: false, rotulo: 'Tono de piel' })); if (f.hombre && f.edad > 0.7) L.push(barra({ n: 'Barba', a: 'Afeitada', b: 'Cerrada', k: 'barba', v: f.barba, min: 0, fn: (v) => { f.barba = v; } })); }
      return [[fil, ...A, ...L], 'cara'];
    },
    pelo() { const f = p.f, q = f.hombre ? 2 : 1, tapa = p.r.cabeza && /panuelo|capirote/.test(p.r.cabeza[0]); return [[tapa ? el('p', { class: 'pj-nota' }, 'Lo que lleva en la cabeza le tapa el pelo.') : null, f.pelo[0] === 'calvo' ? null : colores(D.TINTES, f.pelo[1], (c) => { f.pelo[1] = c; }, { rotulo: 'Color del pelo', k: 'tinte' }), cartas(D.PEINADOS.filter((x) => x[2] & q).map(([k, n]) => [k, n, prueba((z) => { z.f.pelo[0] = k; delete z.r.cabeza; })]), f.pelo[0], 'pelo', (k) => { f.pelo[0] = k; })], 'pelo']; },
    ropa() {
      const [g, fil] = grupos([['trajes', 'Trajes hechos'], ...D.DE_ROPA.filter((s) => D.prendasDe(s, p.f).length).map((s) => [s, D.nombreDe(s)])]); if (g !== 'trajes') return [[fil, ...sitio(g)], g === 'pies' || g === 'medias' ? g : g === 'abajo' ? 'piernas' : 'cuerpo'];
      const ya = JSON.stringify(p.r), T = D.trajesDe(p.f).map((t, i) => { const q = prueba((z) => D.ponTraje(z, t)); return [i, t[0], q, D.precioTraje(t), Object.values(t[2]).map((x) => x[0]).filter((id) => D.precio(id))]; }), v = (T.find((t) => JSON.stringify(t[2].r) === ya) || [-1])[0], c = cartas(T, v, 'cuerpo', (i) => { D.ponTraje(p, D.trajesDe(p.f)[i]); }); c.classList.add('altas'); if (v >= 0) T[v][3] = 0; return [[fil, T.some((t) => t[3]) ? nota() : null, c], 'cuerpo'];
    },
    adornos() { const l = D.DE_ADORNO.filter((s) => D.prendasDe(s, p.f).length), [g, fil] = grupos(l.map((s) => [s, D.nombreDe(s)])); return [[fil, ...sitio(g)], DE_SITIO[g] === 'torso' ? 'cuerpo' : DE_SITIO[g]]; },
    andar() {
      const [g, fil] = grupos([['anda', 'Al andar'], ['quieta', 'Al pararse']]), q = p.f.hombre ? 2 : 1; if (view) view.anda(g === 'anda');
      return [[fil, g === 'anda' ? chapas(D.ANDARES.filter((x) => x[2] & q), p.anda, (k) => { p.anda = k; }, 'Forma de andar') : chapas(D.POSTURAS, p.quieta, (k) => { p.quieta = k; }, 'Postura'), el('p', { class: 'pj-nota' }, 'Los movimientos están tomados de personas reales.')], 'cuerpo'];
    },
  };
  // El dado cambia solo lo de la pestaña que se está viendo
  const mas = (a) => Math.round((Math.random() + Math.random() - 1) * a * 100) / 100;
  function azar() {
    if (modo !== 'edita') return; apunta(); const f = p.f, z = D.alAzar({ hombre: f.hombre, nino: f.edad < 0.5 });
    if (pest === 'cuerpo') { f.alto = mas(1); f.peso = mas(1); f.musculo = mas(0.8); f.piel = Math.floor(Math.random() * D.PIELES.length); }
    else if (pest === 'cara') { f.ovalo = Math.floor(Math.random() * 6); f.ojos = Math.floor(Math.random() * 6); f.cara = {}; for (const g in D.CARA) if (g !== 'piel') for (const [k] of D.CARA[g][1]) { let v = mas(0.9); if (D.soloMas(k)) v = Math.max(0, v - 0.2); if (/papada|cabeza|ojeras/.test(k)) v *= 0.4; if (Math.abs(v) > 0.08) f.cara[k] = v; } f.cara.sonrisa = Math.round((0.2 + Math.random() * 0.6) * 100) / 100; f.labios = f.hombre ? 0 : Math.round(Math.random() * 70) / 100; }
    else if (pest === 'pelo') { const q = f.hombre ? 2 : 1; f.pelo = [uno(D.PEINADOS.filter((x) => x[2] & q && !/calvo|rapado/.test(x[0])))[0], uno(f.edad > 1.6 ? D.TINTES : D.TINTES.slice(0, 8))[1]]; }
    else if (pest === 'ropa') { if (Math.random() < 0.45) D.ponTraje(p, uno(D.trajesDe(f).filter((t) => !D.precioTraje(t)))); else { const g = p.r; p.r = z.r; for (const s of D.DE_ADORNO) if (g[s] && !p.r[s] && s !== 'cintura') p.r[s] = g[s]; D.arregla(p); } }
    else if (pest === 'adornos') { for (const s of D.DE_ADORNO) { const l = D.prendasDe(s, f).filter((id) => !D.precio(id)); delete p.r[s]; if (l.length && Math.random() < 0.34) { D.pon(p, s, uno(l)); if (!/gafas|pendientes|collar|muneca/.test(s)) p.r[s][1] = uno(D.TELAS)[1]; } } }
    else { const q = f.hombre ? 2 : 1; p.anda = uno(D.ANDARES.filter((x) => x[2] & q))[0]; p.quieta = uno(D.POSTURAS)[0]; }
    pon(D.limpia(p)); cambia(); repinta();
  }

  cabeza(); tAtras.disabled = true; tools.classList.add('pj-espera'); bottom.classList.add('pj-espera'); const falla = (t) => { if (cerrada) return; loading.innerHTML = ''; loading.append(el('p', { class: 'pv-flat-note' }, t)); if (!loading.isConnected) stage.append(loading); };
  import('./personajes3d.js').then((m) => m.crearEscena(stage, { quieto, alFallar: (e) => { console.warn('Personaje sin cuerpo:', e && e.message); toast('No se ha podido dibujar. Comprueba la conexión: la primera vez hay que descargar los personajes.', 5000); }, alPerder: () => falla('La imagen en 3D se ha parado. Sal y vuelve a entrar.') }))
    .then(async (v) => { if (cerrada) { v.suelta(); return; } view = v; window.__pj = v; ajusta(); await v.viste(p); if (cerrada) return; loading.remove(); tools.classList.remove('pj-espera'); bottom.classList.remove('pj-espera'); ajusta(); if (!modo) { retratos(); ajusta(); } v.saluda(); })
    .catch((e) => { console.warn('Personajes sin 3D:', e && e.message); tools.hidden = bottom.hidden = true; falla('Este aparato no puede mostrar los personajes en 3D.'); });
  return () => { cerrada = true; if (tg) guarda(); tanda++; RO.disconnect(); if (view) { view.suelta(); view = null; window.__pj = null; } root.removeEventListener('gesturestart', noGesto); root.remove(); document.documentElement.classList.remove('pv-open'); hideSheet(); };
}
