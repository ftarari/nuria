// Personajes: la pantalla para crear el de Nuria y los que ella quiera, y cambiarles el cuerpo, la cara, el pelo, la ropa y la forma de andar.
// Lo que se puede elegir y cómo se guarda está en js/personajes-datos.js, y la figura en 3D, en js/personajes3d.js.
import { h as el, tap, toast, ICON, hideSheet } from './ui.js';
import * as D from './personajes-datos.js';
import { RETAL, retales, retalesTxt } from './retales.js';
import * as K from './parentesco.js';
import * as F from './familias.js';
import { crearNombres } from './gente-tarjeta.js';
import { altavozBtn } from './boton-sonido.js';

const svg = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  cambia: svg('<path d="M4 20l1-4.200L15.800 5a2.200 2.200 0 0 1 3.200 0 2.200 2.200 0 0 1 0 3.200L8.200 19z"/><path d="M13.800 7l3.200 3.200"/>'), mas: svg('<path d="M12 5v14M5 12h14"/>', 2.6), puntos: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  dado: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500v.01M15.500 8.500v.01M12 12v.01M8.500 15.500v.01M15.500 15.500v.01" stroke-width="2.800"/>'), atras: svg('<path d="M8.500 5L4 9.500 8.500 14"/><path d="M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>'),
  ojo: svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'), cara: svg('<circle cx="12" cy="12" r="8.500"/><path d="M9 10v.01M15 10v.01" stroke-width="2.800"/><path d="M8.500 14.500c1 1.200 2.100 1.700 3.500 1.700s2.500-.5 3.500-1.700"/>'), cuerpo: svg('<circle cx="12" cy="5" r="2.500"/><path d="M8 21v-6l-1.500-1V10.500a1.500 1.500 0 0 1 1.500-1.500h8a1.500 1.500 0 0 1 1.500 1.500V14L16 15v6M12 16v5"/>'),
  familia: svg('<circle cx="7.500" cy="6.500" r="2.800"/><circle cx="16.500" cy="6.500" r="2.800"/><path d="M2.500 19v-2.500a4.500 4.500 0 0 1 5-4.500M21.500 19v-2.500a4.500 4.500 0 0 0-5-4.500"/><circle cx="12" cy="14" r="2.200"/><path d="M8.500 21a3.500 3.500 0 0 1 7 0"/>'), sale: svg('<path d="M10 4.500H6.500A2.500 2.500 0 0 0 4 7v10a2.500 2.500 0 0 0 2.500 2.500H10M15 8l4.500 4-4.500 4M19 12H9.500"/>'),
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
  const tVista = tool(I.cara, 'Ver la cara', () => { const c = view && view.encuadre !== 'cara'; if (view) view.enfoca(c ? 'cara' : 'cuerpo', true); vista(); }), tAtras = tool(I.atras, 'Deshacer', () => deshaz()), tDado = tool(I.dado, 'Al azar', () => azar()), tools = el('div', { class: 'pv-tools' }, tVista, tool(I.rotL, 'Girar a la izquierda', () => view && view.gira(-Math.PI / 4)), tool(I.rotR, 'Girar a la derecha', () => view && view.gira(Math.PI / 4)), el('i', { class: 'pv-sep pj-solo' }), tDado, tAtras, el('i', { class: 'pv-sep' }), altavozBtn('pv-tool')); tDado.classList.add('pj-solo'); tAtras.classList.add('pj-solo');
  const fila = el('div', { class: 'pj-lista', role: 'tablist', 'aria-label': 'Personajes' }), bCam = el('button', { class: 'pv-build', type: 'button', html: `${I.cambia}<span>Cambiar</span>` }), bFam = el('button', { class: 'pv-harvest', type: 'button', html: `${I.familia}<span>Familia</span>` }), bMas = el('button', { class: 'pv-harvest', type: 'button', html: `${I.puntos}<span>Nombre y más</span>` }), bar = el('div', { class: 'pv-bar cs-bar' }, bCam, bFam, bMas), tray = el('div', { class: 'pv-tray', hidden: true, role: 'dialog' }), bottom = el('div', { class: 'pv-bottom' }, fila, bar, tray);
  bottom.addEventListener('wheel', (e) => { const f = e.target.closest('.pv-tabs,.pj-lista,.cs-colores,.cs-grupos'); if (!f || f.scrollWidth <= f.clientWidth + 1 || e.deltaX || e.ctrlKey) return; f.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
  root.append(stage, top, tools, bottom); app.append(root); document.documentElement.classList.add('pv-open'); const noGesto = (e) => e.preventDefault(); root.addEventListener('gesturestart', noGesto);

  let view = null, cerrada = false, modo = null, p = lista.find((x) => x.id === quien) || lista[0], pest = 'ropa', sub2 = {}, pila = [], ultimo = '', cuando = 0, tg = 0, seguro = false, tanda = 0, probando = null, arbol = D.arbol(lista);
  const quieto = document.documentElement.classList.contains('rm');

  // ---------- guardar y deshacer ----------
  const guarda = () => { clearTimeout(tg); tg = 0; arbol = K.sanea(arbol, lista); D.guarda(lista, arbol); }, luego = () => { clearTimeout(tg); tg = setTimeout(guarda, 500); };
  // Antes de cada cambio se apunta cómo estaba. Mover la misma barra varias veces seguidas cuenta como un solo cambio
  function apunta(k) { deja(); const t = performance.now(); if (k && k === ultimo && t - cuando < 1500) { cuando = t; return; } ultimo = k || ''; cuando = t; pila.push(JSON.stringify(p)); if (pila.length > 60) pila.shift(); tAtras.disabled = false; }
  function pon(q) { const i = lista.findIndex((x) => x.id === q.id); lista[i] = p = q; }
  function deshaz() { if (probando) { deja(); repinta(); return; } if (!pila.length) return; pon(JSON.parse(pila.pop())); ultimo = ''; tAtras.disabled = !pila.length; cambia(); repinta(); }
  function cambia() { if (view) view.viste(p); luego(); }

  // ---------- probarse lo que cuesta carretes ----------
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
    title.textContent = nombre(p); const f = p.f, d = D.DONDE.find((x) => x[0] === p.donde); sub.textContent = p.yo ? 'Eres tú' : `${K.presenta(arbol, lista, p, (lista.find((x) => x.yo) || {}).id) || D.edadTxt(f.edad, !f.hombre)} · ${d[1]}`; tbtn.setAttribute('aria-label', `${title.textContent}. Cambiar el nombre y otras cosas`);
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
  function cierra() { deja(); if (tg) guarda(); if (view) { view.anda(false); if (view.juntos) { junta(null); view.viste(p); } view.enfoca('cuerpo', true); } modo = null; seguro = false; tanda++; root.classList.remove('pj-edita'); tray.hidden = true; tray.innerHTML = ''; bar.hidden = fila.hidden = false; vista(); cabeza(); retratos(); ajusta(); }
  function bandeja(m, cosas) { modo = m; seguro = false; root.classList.toggle('pj-edita', m === 'edita'); tray.className = 'pv-tray m-' + m; tray.innerHTML = ''; tray.append(...cosas.filter(Boolean)); tray.hidden = false; bar.hidden = fila.hidden = true; ajusta(); }
  const equis = (fn) => { const b = el('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(b, fn || cierra); return b; };
  const cab = (tit, s) => el('div', { class: 'pv-head' }, el('div', { class: 'pv-head-txt' }, el('h3', {}, tit), s ? el('p', {}, s) : null), equis());
  volver.antes = () => { if (!modo) return false; cierra(); return true; };

  // ---------- crear ----------
  function crear() {
    if (!view) return; tanda++; const tipos = [['mujer', 'Mujer'], ['hombre', 'Hombre'], ['nina', 'Niña'], ['nino', 'Niño']], g = el('div', { class: 'pj-tipos' });
    for (const [t, n] of tipos) { const q = D.nuevo(t), b = el('button', { class: 'pv-card', type: 'button' }, muestra(q, 'cuerpo', 'alta'), el('b', {}, n)); tap(b, () => nace(q, true), 300); g.append(b); }
    const d = el('button', { class: 'btn sec', type: 'button', html: `${I.dado}<span>Sorpréndeme</span>` }); tap(d, () => nace(D.alAzar(), false), 300); const fa = lista.length + 2 > D.TOPE ? null : el('button', { class: 'btn sec', type: 'button', html: `${I.familia}<span>Una familia</span>` }); if (fa) tap(fa, () => nuevaFamilia(), 300); bandeja('crear', [cab('Un personaje nuevo', 'Elige por dónde empezar. Luego podrás cambiarlo todo.'), g, el('div', { class: 'cs-pie pj-pie' }, fa, d)]);
  }
  function nace(q, edita) { lista = [...lista, q]; guarda(); cierra(); elige(q); retratos(); if (edita) editar('ropa'); }

  // ---------- la familia ----------
  // El retrato: todos juntos en la losa, cada uno con su nombre encima
  const nombres = crearNombres(stage, quieto, 'pj-nombres'), junta = (l, A = arbol) => { root.classList.toggle('pj-juntos', !!l); if (view) view.reune(l && F.retrato(l, A)); };
  const cuadro = (l) => l.filter((x, i) => x && l.indexOf(x) === i).slice(0, 12), boton = (cls, ic, t, fn, ms = 200) => { const b = el('button', { class: 'btn small ' + cls, type: 'button', html: `${ic}<span>${t}</span>` }); tap(b, fn, ms); return b; };
  const chapa = (t, fn, on) => { const b = el('button', { class: 'pv-tab' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on == null ? null : on ? 'true' : 'false' }, t); tap(b, fn, 160); return b; }, May = (t) => t[0].toUpperCase() + t.slice(1);
  tap(bFam, () => familia());
  function familia() {
    if (!view) return; tanda++; const L = K.lee(arbol, lista), P = L.de(p.id), yo = p.yo, solo = !P.length, suyo = nombre(p), f = el('div', { class: 'pj-lista pj-parientes' });
    if (solo) { if (view.juntos) { junta(null); view.viste(p); } } else junta(cuadro([p, ...P.map((x) => x.p)]));
    for (const { p: q, es } of solo ? [] : [{ p, es: yo ? 'eres tú' : '' }, ...P]) { const b = el('button', { class: 'pj-quien' + (q === p ? ' on' : ''), type: 'button', 'aria-pressed': q === p ? 'true' : 'false' }, muestra(q, 'pelo'), el('span', {}, nombre(q)), el('small', {}, q === p && !yo ? D.edadTxt(q.f.edad, !q.f.hombre) : May(es))); tap(b, () => mira(q), 120); f.append(b); }
    const A = el('div', { class: 'pj-chapas' }); for (const [rel, m, h] of K.RELACIONES) for (const [s, t] of rel === 'pareja' ? [[null, m]] : [[0, m], [1, h]]) if (K.cabe(arbol, lista, p, rel, s)) A.append(chapa(t, () => quien(rel, s, t)));
    const otros = P.map((x) => x.p).filter((q) => !q.yo), todos = yo ? otros : [p, ...otros], donde = (k) => todos.every((q) => q.donde === k), W = el('div', { class: 'pj-chapas' }); for (const [k, n] of D.DONDE) W.append(chapa(n, () => { for (const q of todos) q.donde = k; guarda(); familia(); }, donde(k)));
    // Los botones, siempre a la vista debajo de lo que se desplaza; borrarlos a todos, al final de la lista
    const C = el('div', { class: 'pj-dos' }), B = el('div', { class: 'pj-dos pj-abajo' }, boton('sec', I.cambia, yo ? 'Tu aspecto' : 'Su aspecto', () => { cierra(); editar(); }), solo || yo ? null : boton('sec', I.sale, 'Sacar de la familia', () => { arbol = K.suelta(arbol, lista, p.id); guarda(); toast(`${suyo} ya no es de esa familia.`); familia(); }));
    if (!solo && !yo && !P.some((x) => x.p.yo)) { const n = todos.length, b = el('button', { class: 'btn sec small pj-borra', type: 'button', html: `${I.borra}<span>Borrar la familia</span>` }); tap(b, () => { if (!seguro) { seguro = true; b.classList.add('pv-confirm'); b.querySelector('span').textContent = `Sí, borrar a l${todos.some((q) => q.f.hombre) ? 'o' : 'a'}s ${n === 2 ? 'dos' : n}`; return; } lista = lista.filter((q) => !todos.includes(q)); p = { id: '' }; const q = lista[0]; guarda(); junta(null); elige(q); cierra(); toast('Se ha borrado la familia.'); }, 260); C.append(b); }
    bandeja('fam', [cab(yo ? 'Tu familia' : `La familia de ${suyo}`, solo ? (yo ? 'Añade a alguien: se parecerá a ti.' : `Añade a alguien: se parecerá a ${suyo}.`) : null), el('div', { class: 'pv-scroll' }, solo ? null : f, h4(solo ? '¿Quién es?' : yo ? 'Añadir a alguien tuyo' : `Añadir a alguien de ${suyo}`), A, solo ? null : h4('Dónde están'), solo ? null : W, C), B]);
    const on = f.querySelector('.on'); if (on) f.scrollLeft = 0; if (lista.length >= D.TOPE) A.replaceChildren(el('p', { class: 'pj-nota' }, `Caben ${D.TOPE} personajes y ya están todos.`));
  }
  // Se pasa a mirar la familia desde otro de ellos
  function mira(q) { if (q === p) { if (view) view.saluda(q.id); return; } deja(); p = q; pila = []; ultimo = ''; tAtras.disabled = true; cabeza(); familia(); if (view) { view.viste(p); view.saluda(q.id); } }
  // ¿Alguien nuevo o alguno de los que ya hay? Si no hay a quién elegir, nuevo directamente
  function quien(rel, h, t) {
    const S = h == null ? [0, 1] : [h], C = S.flatMap((s) => F.candidatos(p, rel, s, lista, arbol)); if (h != null && !C.length) { nacePariente(rel, h); return; } if (h == null && !p.f.hombre) S.reverse();
    const g = el('div', { class: 'pj-cartas' }); for (const s of S) { const b = el('button', { class: 'pv-card', type: 'button' }, el('i', { class: 'pj-nada pj-otro', html: I.mas }), el('b', {}, h == null ? (s ? 'Un hombre nuevo' : 'Una mujer nueva') : s ? 'Uno nuevo' : 'Una nueva')); tap(b, () => nacePariente(rel, s), 200); g.append(b); }
    for (const q of C) { const b = el('button', { class: 'pv-card', type: 'button' }, muestra(q, 'pelo'), el('b', {}, nombre(q))); tap(b, () => { const A = K.une(arbol, lista, p, rel, q); if (!A) return; arbol = A; guarda(); familia(); if (view) view.saluda(q.id); toast(`${nombre(q)} ya es ${p.yo ? 'tu' : 'su'} ${K.lee(arbol, lista).es(p.id, q.id)}.`); }, 200); g.append(b); }
    bandeja('quien', [cab(t, p.yo ? '¿Quién es?' : `¿Quién es, de ${nombre(p)}?`), el('div', { class: 'pv-scroll' }, g)]);
  }
  // Alguien nuevo que se les parece. Sale con los suyos al lado, para compararlos; si no convence, otro
  function nacePariente(rel, h) {
    if (lista.length >= D.TOPE) { toast(`Caben ${D.TOPE} personajes como mucho.`); return; } const l0 = lista, a0 = arbol, L0 = K.lee(arbol, lista); let q = null, puesto = '';
    const junto = () => { const L = K.lee(arbol, lista), de = (id, re) => L.de(id).filter((x) => re.test(x.r)).map((x) => x.p), l = rel === 'hijo' ? [p, ...de(p.id, /^c$/), q] : rel === 'abuelo' ? [p, ...lista.filter((x) => L.baja(q.id).includes(x.id)), q, ...de(q.id, /^c$/)] : rel === 'padre' ? [p, q, ...de(q.id, /^c$/)] : [p, q]; junta(cuadro(l)); };
    const otro = () => { const n = F.pariente(p, rel, h, l0, a0); if (puesto) n.n = puesto; const F0 = L0.todos(p.id), i = l0.reduce((k, x, j) => (F0.has(x.id) ? j : k), l0.indexOf(p)); lista = [...l0.slice(0, i + 1), n, ...l0.slice(i + 1)]; const A = K.une(a0, lista, p, rel, n); if (!A) { lista = l0; return false; } q = n; arbol = A; guarda(); junto(); return true; };
    if (!otro()) { toast('Ahora mismo no se puede añadir.'); return; } const es = K.lee(arbol, lista).es(p.id, q.id), inp = el('input', { class: 'pv-name', type: 'text', maxlength: D.LARGO, value: q.n, 'aria-label': 'Nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' }); inp.addEventListener('input', () => { puesto = q.n = inp.value.replace(/\s+/g, ' ').trimStart().slice(0, D.LARGO); luego(); }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    const mas = boton('sec', I.dado, h ? 'Otro distinto' : 'Otra distinta', () => { if (otro() && !puesto) inp.value = q.n; }, 350), cam = boton('sec', I.cambia, 'Su aspecto', () => { guarda(); const x = q; cierra(); elige(x); retratos(); editar('cara'); }), si = boton('', '', 'Listo', () => { guarda(); familia(); });
    bandeja('recien', [cab(`${p.yo ? 'Tu' : 'Su'} ${es}`, rel === 'pareja' ? null : `${h ? 'Ha salido parecido' : 'Ha salido parecida'} a los suyos.`), el('div', { class: 'pv-scroll' }, el('h4', {}, 'Nombre'), inp, el('div', { class: 'pj-dos' }, mas, cam, si))]); tray.querySelector('.pv-x').replaceWith(equis(() => { guarda(); familia(); }));
  }
  // Una familia entera de una vez: se va viendo según se eligen los que son
  function nuevaFamilia() {
    if (!view) return; const T = { ...F.PLAN }, cabe = Math.min(10, D.TOPE - lista.length); if (cabe < 2) { toast(`Caben ${D.TOPE} personajes como mucho.`); return; } while (F.cuantos(T) > cabe) { if (T.hijos) T.hijos--; else T.padres = 'madre'; } let X = null, donde = 'pueblo';
    const pinta = () => { junta(X.lista, X.arbol); pie.querySelector('.btn:not(.sec) span').textContent = `Crear a l${X.lista.some((q) => q.f.hombre) ? 'o' : 'a'}s ${X.lista.length}`; }, haz = (de) => { X = F.familia(T, lista, de); pinta(); }, n = (t, k, tope) => {
      const v = el('b', {}, String(T[k])), menos = el('button', { type: 'button', 'aria-label': `Menos: ${t}` }, '−'), mas = el('button', { type: 'button', 'aria-label': `Más: ${t}` }, '+'), pon = (d) => { const x = T[k] + d; if (x < 0 || x > tope || F.cuantos(T) + d > cabe || F.cuantos(T) + d < 2) return; T[k] = x; v.textContent = x; haz(X); estados(); }; tap(menos, () => pon(-1), 60); tap(mas, () => pon(1), 60);
      pasos.push(() => { menos.disabled = T[k] <= 0 || F.cuantos(T) <= 2; mas.disabled = T[k] >= tope || F.cuantos(T) >= cabe; }); return el('div', { class: 'pj-cuenta' }, el('span', {}, t), menos, v, mas);
    }, pasos = [], estados = () => pasos.forEach((x) => x()), op = (l, v, fn) => { const f = el('div', { class: 'pj-chapas' }); for (const [k, t] of l) { const b = chapa(t, () => { if (!fn(k)) return; [...f.children].forEach((y) => { const on = y === b; y.classList.toggle('on', on); y.setAttribute('aria-pressed', on ? 'true' : 'false'); }); estados(); }, k === v); f.append(b); } return f; };
    const pie = el('div', { class: 'cs-pie pj-pie' }, boton('sec', I.dado, 'Otra distinta', () => haz(null), 400), boton('', '', 'Crear', () => { for (const q of X.lista) q.donde = donde; lista = [...lista, ...X.lista]; arbol = { ...arbol, ...X.arbol }; p = X.lista[0]; pila = []; guarda(); cabeza(); view.viste(p); familia(); toast('Ya están aquí. Toca a cualquiera para verlo o cambiarle el nombre y el aspecto.', 4200); }, 400));
    const S = el('div', { class: 'pv-scroll' }, op([['dos', 'Madre y padre'], ['madre', 'Solo madre'], ['padre', 'Solo padre']], T.padres, (k) => { const a = { ...T, padres: k }; if (F.cuantos(a) > cabe || F.cuantos(a) < 2) return false; T.padres = k; haz(X); return true; }), el('div', { class: 'pj-cuentas' }, n('Hijas', 'hijas', 4), n('Hijos', 'hijos', 4), n('Abuelos', 'abuelos', 4)),
      h4('Edad de los hijos'), op([['peques', 'Pequeños'], ['jovenes', 'Jóvenes'], ['mayores', 'Mayores']], T.edad, (k) => { T.edad = k; haz(null); return true; }), h4('Dónde viven'), op(D.DONDE.slice(0, 2), donde, (k) => { donde = k; return true; }));
    bandeja('nueva', [cab('Una familia nueva'), S, pie]); estados(); haz(null);
  }

  // ---------- nombre, dónde vive, copiar y borrar ----------
  tap(bMas, () => masCosas()); tap(bCam, () => editar());
  function masCosas() {
    const inp = el('input', { class: 'pv-name', type: 'text', maxlength: D.LARGO, value: p.n, placeholder: 'Escribe un nombre', 'aria-label': 'Nombre', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' }); inp.addEventListener('input', () => { p.n = inp.value.replace(/\s+/g, ' ').trimStart().slice(0, D.LARGO); cabeza(); luego(); }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    const caja = el('div', { class: 'pv-levels', role: 'radiogroup' }), pinta = () => { caja.innerHTML = ''; for (const [k, n, t] of p.yo ? DE_YO : D.DONDE) { const on = p.yo ? (p.donde === 'no') === (k === 'no') : p.donde === k, b = el('button', { class: 'pv-level' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false' }, el('i', { html: on ? ICON.check || svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 3) : '' }), el('span', {}, el('b', {}, n), el('small', {}, t))); tap(b, () => { p.donde = k; luego(); pinta(); cabeza(); }, 100); caja.append(b); } }; pinta();
    const bCop = el('button', { class: 'btn sec small', type: 'button', html: `${I.copia}<span>Hacer una copia</span>` }), bBor = p.yo ? null : el('button', { class: 'btn sec small pj-borra', type: 'button', html: `${I.borra}<span>Borrar</span>` });
    const bVer = verlo && p.donde !== 'no' ? el('button', { class: 'btn sec small', type: 'button', html: `${I.ojo}<span>Verlo en el pueblo</span>` }) : null; if (bVer) tap(bVer, () => { guarda(); verlo(p.id); }, 300);
    tap(bCop, () => { if (lista.length >= D.TOPE) { toast(`Caben ${D.TOPE} personajes como mucho.`); return; } const q = D.limpia({ ...copia(p), id: null, yo: 0, n: p.n ? `${p.n.slice(0, D.LARGO - 2)} 2` : '', donde: p.yo ? 'pueblo' : p.donde }); nace(q, false); toast('Copia hecha. Cámbiala a tu gusto.'); });
    if (bBor) tap(bBor, () => { if (!seguro) { seguro = true; bBor.classList.add('pv-confirm'); bBor.querySelector('span').textContent = 'Sí, borrar'; return; } const i = lista.indexOf(p), n = nombre(p); lista = lista.filter((x) => x !== p); guarda(); const q = lista[Math.max(0, i - 1)]; p = { id: '' }; elige(q); cierra(); toast(`${n} se ha borrado.`); }, 260);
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
  function colores(l, v, fn, { rotulo = 'Color', libre = true, k = 'color', antes = apunta, luego: tras = cambia } = {}) {
    const f = el('div', { class: 'cs-colores', role: 'group', 'aria-label': rotulo }); let hay = false; const pinta = (n) => { [...f.children].forEach((b) => b.classList.toggle('on', b.dataset.v === String(n))); };
    for (const [n, c] of l) { const w = typeof c === 'number' ? c : null, id = String(w == null ? n : w), b = el('button', { class: 'cs-color', type: 'button', 'aria-label': n, title: n, 'data-v': id }, el('i', { style: { background: w == null ? c : css(w) } })); if (id === String(v)) { b.classList.add('on'); hay = true; } tap(b, () => { antes(); fn(w == null ? n : w); pinta(id); tras(); }, 60); f.append(b); }
    if (libre) { const i = el('input', { type: 'color', value: css(v), 'aria-label': 'Otro color' }), b = el('label', { class: 'cs-color cs-libre' + (hay ? '' : ' on'), title: 'Otro color', 'data-v': 'libre' }, el('i', hay ? {} : { style: { background: css(v) } }), i); i.addEventListener('input', () => { antes(k); fn(parseInt(i.value.slice(1), 16)); b.firstChild.style.background = i.value; pinta('libre'); tras(); }); f.append(b); } setTimeout(() => { const b = f.querySelector('.on'); if (b && f.scrollWidth > f.clientWidth) f.scrollLeft = b.offsetLeft - f.offsetLeft - 120; }); return f;
  }
  const h4 = (t) => el('h4', {}, t), conRotulo = (t, f) => el('div', { class: 'cs-tinte' }, el('span', {}, t), f);
  // Cartas con la prenda o el peinado puestos en este mismo personaje
  // l: [clave, nombre, el personaje con ello puesto, precio en carretes y las prendas que hay que conseguir]
  function cartas(l, v, e, fn) { // e: cómo se enseña, igual para todas o según cuál
    const g = el('div', { class: 'pj-cartas' });
    for (const [k, n, q, precio, ids] of l) {
      const se = !!probando && probando.k === k, on = probando ? se : k === v, b = el('button', { class: 'pv-card' + (on ? ' sel' : '') + (precio ? ' cerrada' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false' }, q ? muestra(q, typeof e === 'function' ? e(k) : e) : el('i', { class: 'pj-nada' }), el('b', {}, n), precio ? el('em', { class: 'pj-precio', 'aria-label': retalesTxt(precio), html: `${RETAL}${precio}` }) : null);
      tap(b, () => { if (precio) { if (!se) pruebate({ k, n, ids, q, pone: () => fn(k, q) }); return; } if (k === v) { if (probando) { deja(); repinta(); } return; } apunta(); fn(k); cambia(); repinta(); }, 100); g.append(b);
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
    const c = cartas(l, suya && !tapa ? x[0] : '', (id) => DE_MUESTRA[id] || (s !== 'flor' && DE_MUESTRA[s]) || (alta ? 'cuerpo' : DE_SITIO[s]), (id, q) => { D.pon(p, s, id); if (id) D.destapa(p, g); if (q) p.r[s] = q.r[s].slice(); }); if (alta) c.classList.add('altas'); const poco = probando ? '' : s === 'medias' ? D.tapaPiernas(p) : s === 'pendientes' ? D.tapaOrejas(p) : '', cos = [hayPrecio ? nota() : null, poco ? el('p', { class: 'pj-nota' }, poco) : null, c];
    if (tapa) return [el('p', { class: 'pj-nota' }, tapa), ...cos]; const q = probando ? probando.q : p; if (!probando && !suya) return cos;
    return [tinte(q.r[s][0], D.coloresTraje(q, ['', 0, { [s]: q.r[s].map((c, i) => (i === 1 || i === 2 ? null : c)) }], true), q, () => [...c.children][l.findIndex((y) => y[0] === q.r[s][0])], (z) => muestra(z, (DE_MUESTRA[q.r[s][0]] || (s !== 'flor' && DE_MUESTRA[s]) || (alta ? 'cuerpo' : DE_SITIO[s])), 'ya'), D.PRENDAS[q.r[s][0]][5].dib ? s : ''), ...cos];
  }
  // La barra de colores de lo que lleva puesto, sea una prenda o un traje entero. Se queda arriba al bajar por las cartas, y sirve también mientras se prueba algo que aún no se tiene
  // de: qué se está coloreando · G: sus colores (coloresTraje) · q: quien lo lleva · carta(): la suya, que cambia con él · foto(q): su muestra · tela: en una prenda suelta, su sitio si se le puede cambiar la tela
  let parte = 0, parteDe = '', tc = 0;
  function tinte(de, G, q, carta, foto, tela) {
    const prestado = q !== p, F = el('div', { class: 'pj-tinte pj-fijo' }), n = G.length + (tela ? 1 : 0); if (parteDe !== de) { parteDe = de; parte = 0; } parte = Math.min(parte, n - 1);
    const refoto = () => { clearTimeout(tc); tc = setTimeout(() => { const b = carta(), c = b && b.querySelector('canvas'); if (c) c.replaceWith(foto(q)); }, 450); }, antes = prestado ? () => {} : apunta, tras = () => { if (prestado) { if (view) view.viste(q); } else cambia(); refoto(); pinta(); };
    const chapa = (i, t, c) => { const on = i === parte, b = el('button', { class: 'pv-tab pj-parte' + (on ? ' on' : '') + (c == null ? ' sola' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false' }, c == null ? null : el('i', { style: { background: css(c) } }), t); tap(b, () => { if (i === parte) return; parte = i; pinta(true); }, 80); return b; };
    const pinta = (todo) => {
      const f = el('div', { class: 'pj-chapas', role: 'radiogroup', 'aria-label': 'Qué se cambia' }, ...G.map((g, i) => chapa(i, g.n, q.r[g.de[0][0]][g.de[0][1]]))); if (tela) f.append(chapa(G.length, 'Tela'));
      if (tela == null && G.some((g) => g.de.some(([s, k]) => q.r[s][k] !== g.c)) && n > 1) { const b = el('button', { class: 'pv-tab pj-parte', type: 'button', html: `${I.atras}<span>Como estaba</span>` }); tap(b, () => { antes(); for (const g of G) for (const [s, k] of g.de) q.r[s][k] = g.c; tras(); pinta(true); }, 120); f.append(b); }
      const x = F.firstChild ? F.firstChild.scrollLeft : 0, g = G[parte]; f.hidden = n < 2;
      if (!todo) F.firstChild.replaceWith(f); else F.replaceChildren(f, g ? colores(D.TELAS, q.r[g.de[0][0]][g.de[0][1]], (c) => { for (const [s, k] of g.de) q.r[s][k] = c; }, { rotulo: `Color: ${g.n}`, k: de + parte, antes, luego: tras }) : telas());
      f.scrollLeft = x; const on = f.children[parte]; requestAnimationFrame(() => { const a = on.offsetLeft - f.offsetLeft; if (a < f.scrollLeft || a + on.offsetWidth > f.scrollLeft + f.clientWidth) f.scrollLeft = a - 40; });
    };
    const telas = () => { const x = q.r[tela], v = x[3] || 'liso', f = el('div', { class: 'pj-chapas', role: 'radiogroup', 'aria-label': 'Tela' }); for (const [k, t] of D.ESTAMPADOS) { const b = el('button', { class: 'pv-tab' + (k === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': k === v ? 'true' : 'false' }, t); tap(b, () => { if (k === v) return; antes(); x[3] = k === 'liso' ? null : k; if (prestado) { if (view) view.viste(q); } else cambia(); parte = 99; repinta(); }, 80); f.append(b); } setTimeout(() => { const b = f.querySelector('.on'); if (b && f.scrollWidth > f.clientWidth) f.scrollLeft = b.offsetLeft - f.offsetLeft - 100; }); return f; };
    pinta(true); return F;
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
      const L = D.trajesDe(p.f), v = D.trajePuesto(p, L), T = L.map((t, i) => [i, t[0], i === v ? p : probando && probando.k === i ? probando.q : prueba((z) => D.ponTraje(z, t)), i === v ? 0 : D.precioTraje(t), Object.values(t[2]).map((x) => x[0]).filter((id) => D.precio(id))]);
      const c = cartas(T, v, 'cuerpo', (i, q) => { if (q) p.r = copia(q.r); else D.ponTraje(p, L[i]); }); c.classList.add('altas'); const i = probando ? probando.k : v;
      return [[fil, L[i] ? tinte(L[i][0], D.coloresTraje(probando ? probando.q : p, L[i]), probando ? probando.q : p, () => c.children[i], (q) => muestra(q, 'cuerpo', 'ya')) : null, T.some((t) => t[3]) ? nota() : null, c], 'cuerpo'];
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
  import('./personajes3d.js').then((m) => m.crearEscena(stage, { quieto, alFallar: (e) => { console.warn('Personaje sin cuerpo:', e && e.message); toast('No se ha podido dibujar. Comprueba la conexión: la primera vez hay que descargar los personajes.', 5000); }, alPerder: () => falla('La imagen en 3D se ha parado. Sal y vuelve a entrar.'), rotula: (l) => nombres.pon(l.map((q) => ({ ...q, id: `${q.id}·${q.nombre}` }))), alTocar: (id) => { const q = modo === 'fam' && lista.find((x) => x.id === id); if (q) mira(q); } }))
    .then(async (v) => { if (cerrada) { v.suelta(); return; } view = v; window.__pj = v; ajusta(); await v.viste(p); if (cerrada) return; loading.remove(); tools.classList.remove('pj-espera'); bottom.classList.remove('pj-espera'); ajusta(); if (!modo) { retratos(); ajusta(); } v.saluda(); })
    .catch((e) => { console.warn('Personajes sin 3D:', e && e.message); tools.hidden = bottom.hidden = true; falla('Este dispositivo no puede mostrar los personajes en 3D.'); });
  return () => { cerrada = true; if (tg) guarda(); tanda++; RO.disconnect(); nombres.suelta(); if (view) { view.suelta(); view = null; window.__pj = null; } root.removeEventListener('gesturestart', noGesto); root.remove(); document.documentElement.classList.remove('pv-open'); hideSheet(); };
}
