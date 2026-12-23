// Mi casa: la pantalla para decorarla, pasear por ella y mudarse. Las reglas y los datos están en casa-datos.js y la vista, en casa3d.js.
import { h as el, tap, toast, ICON, hideSheet } from './ui.js';
import { get, set } from './store.js';
import { esc } from './util.js';
import { town, saveTown, byId } from './pueblo-datos.js';
import { COIN, num, coinsTxt } from './monedas.js';
import { C } from './content.js';
import * as mio from './mio.js';
import * as D from './casa-datos.js';
import { ponPalo } from './andar.js';

const svg = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  calle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4H6v16h7"/><path d="M10 12h10M16.500 8.500 20 12l-3.500 3.500"/></svg>',
  sofa: svg('<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12.500a2 2 0 0 1 4 0V15h10v-2.500a2 2 0 0 1 4 0V18H3z"/><path d="M5.500 18v2M18.500 18v2"/>'), anda: svg('<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-5.500L10 12l1-4 3 2 3 1M11 8l-3 2-1 3M11.500 15.500 15 21"/>'), plano: svg('<path d="M4 4h16v16H4z"/><path d="M4 12h7M11 4v5M11 15v5M15 12h5"/>'), brocha: svg('<path d="M4 4h13v5H4zM17 6.500h3v5h-8v3"/><path d="M10.500 14.500h3V21h-3z"/>'),
  rotL: svg('<path d="M4 12a8 8 0 1 0 2.400-5.700"/><path d="M4 4v4.500h4.500"/>'), rotR: svg('<path d="M20 12a8 8 0 1 1-2.400-5.700"/><path d="M20 4v4.500h-4.500"/>'), gear: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'), caja: svg('<path d="M4 8h16v11H4zM3 5h18v3H3zM10 12h4"/>'), venta: svg('<path d="M4 7h16M9 7V4.500h6V7M6.500 7l1 13h9l1-13"/>'),
  cuadro: svg('<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><path d="M6.500 16l4-5 3 3.500 2-2 2.500 3.500"/><circle cx="15.500" cy="9" r="1.200"/>'), luz: svg('<path d="M9 17h6M10 20h4"/><path d="M12 3.500a5.500 5.500 0 0 0-3.300 9.900c.6.500.8 1.100.8 1.600h5c0-.5.2-1.100.8-1.600A5.500 5.500 0 0 0 12 3.500z"/>'), llave: svg('<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2.500-2.500"/>'), abajo: svg('<path d="M6 9.500l6 6 6-6"/>', 2.4), nota: svg('<path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/>'),
};
const LUCES = [['auto', 'Según la hora'], ['manana', 'Mañana'], ['tarde', 'Mediodía'], ['atardecer', 'Atardecer'], ['noche', 'Noche']];
const LOCAL = ['pirna', 'sanmarcos', 'danza', 'zenobio'].map((x) => `content/img/${x}.webp`);
const uno = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// volver: botón de la cabecera · alPueblo: salir a la calle desde la puerta · entrada: 'andar' para empezar paseando
export function houseScreen(app, volver, { alPueblo = null, entrada = null } = {}) {
  let t = town(), hg = D.hogar(t), p = D.plano(hg); if (!hg.ed) { const k = D.edificio(t, hg); if (k >= 0) hg.ed = [t.objs[k].x, t.objs[k].y]; } saveTown(t);
  const root = el('div', { class: 'pv cs' }), stage = el('div', { class: 'pv-stage' }), loading = el('div', { class: 'pv-loading' }, el('div', { class: 'pv-spin' }), el('span', {}, 'Abriendo la puerta…')); stage.append(loading);
  const title = el('b', { class: 'pv-tname' }), sub = el('span', { class: 'pv-sub' }), coins = el('div', { class: 'pv-coins' }), tbtn = el('button', { class: 'pv-title', type: 'button' }, title, sub, el('span', { class: 'pv-more', html: I.abajo })), top = el('div', { class: 'pv-top' }, volver, tbtn, coins);
  const tool = (ic, label, fn) => { const b = el('button', { class: 'pv-tool', type: 'button', 'aria-label': label, title: label, html: ic }); tap(b, fn, 160); return b; };
  const tPlano = tool(I.plano, 'Ver toda la casa', () => irA(null)), tools = el('div', { class: 'pv-tools' }, tPlano, el('i', { class: 'pv-sep' }), tool(I.rotL, 'Girar a la izquierda', () => gira(-1)), tool(I.rotR, 'Girar a la derecha', () => gira(1)), el('i', { class: 'pv-sep' }), tool(I.brocha, 'Suelos, paredes y cortinas', () => abreObra()), tool(I.gear, 'Luz, mudanza y ayuda', () => abreAjustes()));
  const salas = el('div', { class: 'cs-salas', role: 'tablist', 'aria-label': 'Estancias' }), bAm = el('button', { class: 'pv-build', type: 'button', html: `${I.sofa}<span>Amueblar</span>` }), bAn = el('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${I.anda}<span>Pasear</span>` }), bar = el('div', { class: 'pv-bar' }, bAm, bAn), hint = el('div', { class: 'pv-hint', hidden: true }), tray = el('div', { class: 'pv-tray', hidden: true, role: 'dialog' }), bottom = el('div', { class: 'pv-bottom' }, hint, salas, bar, tray);
  // en primera persona
  const palo = el('div', { class: 'cs-palo', 'aria-hidden': 'true' }, el('i', {})), bDec = el('button', { class: 'pv-build', type: 'button', html: `${I.sofa}<span>Decorar</span>` }), bLev = el('button', { class: 'pv-harvest', type: 'button', hidden: true }, 'Levantarse'), bSal = el('button', { class: 'pv-harvest', type: 'button', hidden: true, html: `${I.calle}<span>Salir a la calle</span>` }), hud = el('div', { class: 'cs-hud', hidden: true }, palo, el('div', { class: 'cs-hudr' }, bLev, bSal, bDec));
  root.append(stage, top, tools, bottom, hud); app.append(root); document.documentElement.classList.add('pv-open'); const noGesto = (e) => e.preventDefault(); root.addEventListener('gesturestart', noGesto);

  let view = null, cerrada = false, modo = null, nuevo = null, sel = null, obra = null, seguro = false, cat = get('casaCat', 'asientos'), luz = get('puebloLuz', 'auto'), prevSala = p.salas[0].id; if (!LUCES.some((l) => l[0] === luz)) luz = 'auto';
  const guarda = () => { saveTown(t); }, sala = () => (view && view.modo !== 'casa' ? view.sala : null);

  // ---------- cabecera ----------
  function cabeza(pulso) {
    const s = sala(); title.textContent = s ? s.n : p.n; sub.textContent = s ? p.n : `${p.salas.length} estancias · ${D.metros(p)} m²`; tbtn.setAttribute('aria-label', `${title.textContent}. Ver las casas`); coins.innerHTML = `${COIN}<b>${num(t.plata)}</b>`; coins.setAttribute('aria-label', coinsTxt(t.plata)); if (pulso) { coins.classList.remove('pv-pulse'); void coins.offsetWidth; coins.classList.add('pv-pulse'); }
    const id = s ? s.id : ''; [...salas.children].forEach((b) => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) salas.scrollTo({ left: b.offsetLeft - 80, behavior: 'smooth' }); }); tPlano.classList.toggle('on', !s);
  }
  function chips() { salas.innerHTML = ''; for (const s of [{ id: '', n: 'Toda la casa' }, ...p.salas]) { const b = el('button', { class: 'cs-sala', type: 'button', role: 'tab', 'data-id': s.id }, s.n); tap(b, () => irA(s.id || null), 120); salas.append(b); } }
  tap(tbtn, () => (modo === 'casas' ? cierraBandeja() : abreCasas()), 160);
  function irA(id) { if (!view) return; if (view.modo === 'andar') return; if (nuevo || obra) return; cierraBandeja(); if (id == null) view.verCasa(); else { view.verSala(id); prevSala = id; } ajusta(); cabeza(); }
  function gira(s) { if (!view) return; const a = view.orb.th, q = Math.PI / 2, base = 0.42; view.gira(s > 0 ? (Math.floor((a - base) / q + 0.02) + 1) * q + base : (Math.ceil((a - base) / q - 0.02) - 1) * q + base); }

  // ---------- bandeja ----------
  const ajusta = () => { if (view) view.margen(70, tray.hidden ? (view.modo === 'andar' ? 0 : 132) : tray.offsetHeight + 10, view.modo === 'andar' || innerWidth > 700 ? 0 : 44); }, RO = new ResizeObserver(ajusta); RO.observe(tray);
  function cierraBandeja() { if (nuevo) descarta(); if (obra) deshaceObra(); modo = null; sel = null; seguro = false; tray.hidden = true; tray.innerHTML = ''; bar.hidden = salas.hidden = false; if (view) view.elige(null); ajusta(); cabeza(); }
  function bandeja(m, cosas) { modo = m; seguro = false; tray.className = 'pv-tray m-' + m; tray.innerHTML = ''; tray.append(...cosas.filter(Boolean)); tray.hidden = false; bar.hidden = salas.hidden = hint.hidden = true; ajusta(); }
  const equis = (fn) => { const b = el('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(b, fn || cierraBandeja); return b; };
  const mini = (id, k, lado = 64) => { const c = el('canvas', { class: 'cs-mini', width: 176, height: 176, 'aria-hidden': 'true', style: { width: lado + 'px', height: lado + 'px' } }); colaMini.push([c, id, k]); if (!rafMini) rafMini = requestAnimationFrame(pintaMinis); return c; };
  const colaMini = []; let rafMini = 0; function pintaMinis() { rafMini = 0; if (!view || cerrada) return; const t0 = performance.now(); while (colaMini.length && performance.now() - t0 < 22) { const [c, id, k] = colaMini.shift(); if (!c.isConnected) continue; const m = view.miniatura(id, k); if (m) c.getContext('2d').drawImage(m, 0, 0); } if (colaMini.length) rafMini = requestAnimationFrame(pintaMinis); }
  const cab = (tit, s, m, atras, cierra) => { const k = []; if (atras) { const b = el('button', { class: 'pv-x pv-back', type: 'button', 'aria-label': 'Volver', html: ICON.back }); tap(b, atras); k.push(b); } if (m) k.push(m); return el('div', { class: 'pv-head' }, ...k, el('div', { class: 'pv-head-txt' }, el('h3', {}, tit), s ? el('p', { html: s }) : null), equis(cierra)); };
  const acto = (ic, label, fn, cls = '') => { const b = el('button', { class: 'btn sec small pv-act ' + cls, type: 'button', html: `${ic}<span>${label}</span>` }); tap(b, fn, 160); return b; };
  const muestra = (k, on, fn) => { const b = el('button', { class: 'cs-color' + (on ? ' on' : ''), type: 'button', 'aria-label': D.COLORES[k][0], title: D.COLORES[k][0], 'aria-pressed': on ? 'true' : 'false' }, el('i', { style: { background: D.COLORES[k][1] } })); tap(b, fn, 100); return b; };
  const colores = (o, cambia) => { const d = D.mueble[o.i]; if (!d.col || d.col.length < 2) return null; const f = el('div', { class: 'cs-colores', role: 'group', 'aria-label': 'Color' }), pinta = () => { f.innerHTML = ''; for (const k of d.col) f.append(muestra(k, o.k === k, () => { if (o.k === k) return; o.k = k; cambia(); pinta(); })); }; pinta(); return f; };

  // ---------- catálogo ----------
  tap(bAm, () => catalogo());
  function catalogo(ver) {
    if (nuevo) descarta(); if (!view) return; view.elige(null); if (ver) cat = ver; const tabs = el('div', { class: 'pv-tabs', role: 'tablist' }), cards = el('div', { class: 'pv-cards' }), pie = el('div', { class: 'cs-pie', hidden: true });
    const pon = (c) => {
      cat = c; if (c !== 'trastero') set('casaCat', c); [...tabs.children].forEach((b) => { const on = b.dataset.c === c; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) tabs.scrollTo({ left: b.offsetLeft - 60 }); }); cards.innerHTML = ''; cards.scrollTop = 0; colaMini.length = 0; pie.hidden = c !== 'trastero' || !hg.g.length; pie.innerHTML = '';
      if (c === 'trastero') { for (const o of [...hg.g].reverse()) { const d = D.mueble[o.i], b = el('button', { class: 'pv-card', type: 'button', 'aria-label': `${d.n}, del trastero. Colocar` }, mini(o.i, o.k, 72), el('b', {}, d.n), el('span', { class: 'pv-lock' }, 'Ya es tuyo')); tap(b, () => saca(o), 120); cards.append(b); } const todo = el('button', { class: 'btn small', type: 'button' }, 'Colocarlo todo por mí'); tap(todo, () => { const n = D.coloca(hg); view.todo(); guarda(); cierraBandeja(); toast(n ? `${uno(n, 'cosa colocada', 'cosas colocadas')}${hg.g.length ? `. ${uno(hg.g.length, 'no cabe y sigue', 'no caben y siguen')} en el trastero` : ''}.` : 'No queda sitio en esta casa para lo que hay guardado.'); }); pie.append(todo); return; }
      for (const d of D.MUEBLE.filter((x) => x.cat === c)) { const c1 = D.precio(d, t), caro = c1 > t.plata, b = el('button', { class: 'pv-card' + (caro ? ' off' : ''), type: 'button', 'data-id': d.id, 'aria-label': `${d.n}, ${coinsTxt(c1)}${caro ? '. No te llega todavía' : ''}` }, mini(d.id, (d.col || [])[0], 72), el('b', {}, d.n), el('span', { class: 'pv-cost' + (caro ? ' poor' : ''), html: `${COIN}${num(c1)}` })); tap(b, () => empieza(d), 120); cards.append(b); }
    };
    if (hg.g.length) { const b = el('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-c': 'trastero' }, `Trastero (${hg.g.length})`); tap(b, () => pon('trastero'), 120); tabs.append(b); } for (const c of D.CATS_CASA) { const b = el('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-c': c.id }, c.n); tap(b, () => pon(c.id), 120); tabs.append(b); }
    bandeja('catalog', [cab('¿Qué ponemos?', `Tienes ${COIN}<b>${num(t.plata)}</b>`), tabs, cards, pie]); pon(cat === 'trastero' && !hg.g.length ? 'asientos' : cat);
  }

  // ---------- poner algo nuevo (o sacarlo del trastero) ----------
  const aLaVista = (o) => { const s = D.salaEn(p, o.x, o.z, 0.05); if (s && (view.modo !== 'sala' || view.sala !== s)) { view.verSala(s.id); prevSala = s.id; cabeza(); } };
  function sitioPara(o) { const s = sala(), d = D.mueble[o.i], cerca = null; let r = s && D.busca(hg, { ...o, y: d.y }, s.id, cerca); const otro = !r; if (!r) r = D.busca(hg, { ...o, y: d.y }); return r ? { r: D.limpia(r), otro: otro && !!s } : null; }
  function empieza(d, k) {
    const o = D.limpia({ u: hg.u + 1, i: d.id, k: k || (d.col || [])[0], c: 0 }), s = sitioPara(o); if (!s) { toast('No queda sitio para esto. Quita algo antes, o guárdalo en el trastero.', 3600); return; }
    hg.u++; nuevo = { o: s.r, compra: true }; hg.m.push(nuevo.o); view.pon(nuevo.o); aLaVista(nuevo.o); view.elige(nuevo.o.u); if (s.otro) toast(`En esta estancia no cabe. Te lo enseño en: ${D.salaEn(p, nuevo.o.x, nuevo.o.z).n.toLowerCase()}.`, 3400); bandejaNuevo();
  }
  function saca(o) { const s = sitioPara(o); if (!s) { toast('Ahora mismo no cabe en ninguna estancia.'); return; } hg.g.splice(hg.g.indexOf(o), 1); nuevo = { o: s.r, compra: false }; hg.m.push(nuevo.o); view.pon(nuevo.o); aLaVista(nuevo.o); view.elige(nuevo.o.u); bandejaNuevo(); }
  let uiN = null;
  function bandejaNuevo() {
    const { o, compra } = nuevo, d = D.mueble[o.i], est = el('p', { class: 'pv-status' }), go = el('button', { class: 'btn pv-buildbtn', type: 'button' }); tap(go, acepta); uiN = { est, go };
    bandeja('place', [cab(d.n, esc(d.d), mini(o.i, o.k), () => { const c = d.cat; descarta(); catalogo(compra ? c : 'trastero'); }), colores(o, () => { view.pon(o); view.elige(o.u); }), est, el('div', { class: 'pv-place' + (d.t === 'pared' || d.t === 'techo' ? ' solo' : '') }, d.t === 'pared' || d.t === 'techo' ? null : acto(I.rotR, 'Girar', () => vuelta(o)), go)].filter(Boolean)); estado();
  }
  function estado(r) { if (!nuevo) return; const { o, compra } = nuevo; r = r || D.cabe(hg, o); const c = compra ? D.precio(D.mueble[o.i], t) : 0, falta = c - t.plata; uiN.est.className = 'pv-status ' + (r.ok && falta <= 0 ? 'ok' : 'no'); uiN.est.textContent = !r.ok ? r.why : falta > 0 ? `Te faltan ${coinsTxt(falta)}. Se ganan jugando.` : 'Arrástralo hasta donde lo quieras.'; uiN.go.disabled = !r.ok || falta > 0; uiN.go.innerHTML = compra ? `Comprar <span class="pv-cost">${COIN}${num(c)}</span>` : 'Dejar aquí'; }
  function acepta() {
    const { o, compra } = nuevo, d = D.mueble[o.i], r = D.cabe(hg, o); if (!r.ok) { toast(r.why); return; } if (compra) { const c = D.precio(d, t); if (c > t.plata) return; t.plata -= c; o.c = c; } nuevo = null; guarda(); const s = sala(); cierraBandeja(); cabeza(compra); toast(compra ? `${d.n}: ya es ${/^(Silla|Banqueta|Mecedora|Butaca|Mesa|Mesita|Consola|Cama|Mesilla|Cómoda|Descalzadora|Cuna|Vitrina|Estantería|Chimenea|Cocina|Encimera|Nevera|Cantarera|Tinaja|Orza|Bañera|Lámpara|Alfombra|Jarapa|Estera|Pilistra|Kentia|Buganvilla|Radio|Guitarra|Máquina|Fuente|Hamaca|Rueda|Pecera|Repisa|Partitura|Bufanda)/.test(d.n) ? 'tuya' : 'tuyo'}.` : 'Colocado.'); if (d.foto && compra) abre(o); void s;
  }
  function descarta() { const { o, compra } = nuevo; nuevo = null; view.quita(o.u); for (const c of D.hijos(hg, o.u)) delete c.en; hg.m.splice(hg.m.indexOf(o), 1); if (!compra) { for (const k of ['x', 'z', 'y', 'a', 'en']) delete o[k]; hg.g.push(o); } view.elige(null); }
  function vuelta(o) { // 45° cada vez; si no cabe, prueba el siguiente
    const a0 = o.a || 0, x0 = o.x, z0 = o.z, hijos = D.hijos(hg, o.u).map((c) => ({ c, dx: c.x - o.x, dz: c.z - o.z, a: c.a || 0 }));
    for (let i = 1; i < 8; i++) { const a = (a0 + i * 45) % 360, q = { ...o, a, x: x0, z: z0 }; if (!o.en) { const v = D.arrima(hg, q, true); q.x = v.x; q.z = v.z; } if (!D.cabe(hg, q).ok) continue; o.a = a; o.x = q.x; o.z = q.z; const g = ((a - a0) * Math.PI) / 180, s = Math.sin(g), c = Math.cos(g); for (const j of hijos) { j.c.x = Math.round((o.x + j.dx * c + j.dz * s) * 100) / 100; j.c.z = Math.round((o.z - j.dx * s + j.dz * c) * 100) / 100; j.c.a = (j.a + a - a0 + 720) % 360; view.mueve(j.c); } view.mueve(o); if (nuevo) estado(); else guarda(); return; }
    toast('Aquí no cabe girado. Muévelo a un sitio más ancho.');
  }

  // ---------- algo ya colocado ----------
  function abre(o) {
    sel = o; view.elige(o.u); const d = D.mueble[o.i], acts = []; if (d.t !== 'pared' && d.t !== 'techo') acts.push(acto(I.rotR, 'Girar', () => vuelta(o))); if (d.foto) acts.push(acto(I.cuadro, d.foto > 1 ? 'Fotos' : 'Imagen', () => imagenes(o), 'cs-dest')); if (d.luz) acts.push(acto(I.luz, 'Luz', () => { conmuta(o); })); if (d.suena) acts.push(acto(I.nota, 'Sonar', () => suena(o)));
    acts.push(acto(I.caja, 'Guardar', () => { const n = D.alTrastero(hg, o.u); view.todoMenos(); guarda(); cierraBandeja(); toast(n > 1 ? `Al trastero, con lo que tenía encima.` : 'Guardado en el trastero.'); }));
    const v = acto(I.venta, o.c ? 'Vender' : 'Quitar', () => { if (!seguro) { seguro = true; v.classList.add('pv-confirm'); v.querySelector('span').textContent = o.c ? `Sí, +${num(o.c)}` : 'Sí, quitar'; return; } const n = D.vende(t, hg, o.u); view.todoMenos(); guarda(); cierraBandeja(); cabeza(true); toast(n ? `Vendido. Te devuelvo ${coinsTxt(n)}.` : 'Quitado.'); }, 'pv-rm'); acts.push(v);
    bandeja('info', [cab(d.n, esc(d.d), mini(o.i, o.k)), colores(o, () => { view.pon(o); view.elige(o.u); guarda(); }), el('p', { class: 'pv-status' }, d.t === 'pared' ? 'Arrástralo por la pared para cambiarlo de sitio.' : 'Arrástralo para cambiarlo de sitio.'), el('div', { class: 'pv-acts' }, ...acts)]);
  }
  const oscuro = () => ['noche', 'atardecer'].includes(view.hora); const encendida = (o) => o.n === 1 || (o.n !== 0 && oscuro());
  function conmuta(o) { o.n = encendida(o) ? 0 : 1; view.enciende(o); guarda(); }

  // ---------- cuadros y fotos ----------
  const fotosMias = () => { try { return mio.items(); } catch (e) { return []; } };
  async function foto(o, i) { // imagen que va en un marco
    const { carga } = await import('./laminas.js'), id = o.f && o.f[i], it = id && C.byId(id); if (it) { try { return await carga([it.img, it.orig]); } catch (e) { /* sin conexión: va la de reserva */ } } const m = fotosMias(), mias = (o.i === 'fotos' || o.i === 'retrato') && m.length; return carga([mias ? m[(o.u + i) % m.length].img : LOCAL[(o.u + i) % LOCAL.length]]);
  }
  function imagenes(o, hueco = 0, lista = null) {
    const d = D.mueble[o.i], m = fotosMias(), cual = lista || (o.i === 'fotos' && m.length ? 'mio' : 'pintura'), tabs = el('div', { class: 'pv-tabs', role: 'tablist' }), g = el('div', { class: 'cs-fotos' });
    for (const [id, n] of [['pintura', 'Pinturas'], ['mio', 'Mis fotos']]) { const b = el('button', { class: 'pv-tab' + (id === cual ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': id === cual ? 'true' : 'false' }, n); tap(b, () => imagenes(o, hueco, id), 120); tabs.append(b); }
    const l = cual === 'mio' ? m : C.img('pintura'); if (!l.length) g.append(el('p', { class: 'pv-small' }, cual === 'mio' ? 'Aquí saldrán las fotos que añadas en «Lo mío», en la pestaña Juegos. No salen de este móvil.' : 'Las pinturas todavía no se han podido cargar.'));
    for (const it of l) { const on = o.f && o.f[hueco] === it.id, b = el('button', { class: 'cs-foto' + (on ? ' on' : ''), type: 'button', 'aria-label': it.label }, el('img', { alt: '', loading: 'lazy', decoding: 'async', crossorigin: /^https?:/.test(it.img) ? 'anonymous' : null, referrerpolicy: 'no-referrer', src: it.img }), el('span', {}, it.sinNombre ? '' : it.label)); b.querySelector('img').addEventListener('error', () => b.classList.add('mal')); tap(b, () => elige(it), 160); g.append(b); }
    const huecos = d.foto > 1 ? el('div', { class: 'cs-huecos' }, ...Array.from({ length: d.foto }, (_, i) => { const b = el('button', { class: 'pv-tab' + (i === hueco ? ' on' : ''), type: 'button' }, `Marco ${i + 1}`); tap(b, () => imagenes(o, i, cual), 120); return b; })) : null;
    async function elige(it) { const { carga } = await import('./laminas.js'); let im; try { im = await carga([it.img, it.orig]); } catch (e) { toast('Esa imagen no se puede cargar ahora. Prueba con otra.'); return; } if (cerrada || sel !== o) return; const f = [...(o.f || [])]; f[hueco] = it.id; for (let i = 0; i < f.length; i++) if (f[i] === undefined) f[i] = null; o.f = f; if (/^cuadro_/.test(o.i)) { const v = o.ar, ar = Math.round(Math.max(0.5, Math.min(2.1, im.naturalWidth / im.naturalHeight)) * 100) / 100; o.ar = ar; if (!D.cabe(hg, o).ok) { if (v) o.ar = v; else delete o.ar; } } view.pon(o); view.elige(o.u); guarda(); if (d.foto > 1 && hueco < d.foto - 1) imagenes(o, hueco + 1, cual); else [...g.children].forEach((b, i) => b.classList.toggle('on', l[i] === it)); }
    bandeja('fotos', [cab(d.foto > 1 ? 'Elige las fotos' : 'Elige la imagen', null, null, () => abre(o)), huecos, tabs, g]);
  }

  // ---------- suelos, paredes, zócalos y cortinas ----------
  const OBRA = [['s', 'Suelo', D.SUELOS], ['p', 'Paredes', D.PAREDES], ['z', 'Zócalo', D.ZOCALOS], ['c', 'Cortinas', D.CORTINAS]]; let ultObra = 's';
  function abreObra() { if (!view || view.modo === 'andar') return; if (view.modo === 'casa') irA(prevSala); if (nuevo) descarta(); if (obra) deshaceObra(); const s = view.sala; view.elige(null); obra = { s, antes: { ...((hg.e[hg.c] || {})[s.id] || {}) }, era: D.estilo(hg, s), pon: {} }; pintaObra(ultObra); }
  function deshaceObra() { const { s, antes, pon } = obra; obra = null; (hg.e[hg.c] || (hg.e[hg.c] = {}))[s.id] = antes; if (!Object.keys(antes).length) delete hg.e[hg.c][s.id]; if (Object.keys(pon).length) view.reviste(s.id); }
  const costeObra = () => Object.entries(obra.pon).reduce((n, [k, v]) => n + (v === (obra.era[k] || '') ? 0 : D.precioObra(obra.s, k, v, t, p)), 0);
  function pintaObra(q) {
    ultObra = q; const s = obra.s, tabs = el('div', { class: 'pv-tabs', role: 'tablist' }), g = el('div', { class: 'cs-obra' }), pie = el('div', { class: 'pv-place solo' }), go = el('button', { class: 'btn pv-buildbtn', type: 'button' }), est = el('p', { class: 'pv-status' });
    const L = OBRA.filter(([k]) => !(s.cielo && k === 'c') && !(k === 'c' && !p.fuera.some((f) => f[0] === s.id && f[6] === 'ventana'))); if (!L.some((x) => x[0] === q)) q = 's'; for (const [k, n] of L) { const b = el('button', { class: 'pv-tab' + (k === q ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': k === q ? 'true' : 'false' }, n); tap(b, () => pintaObra(k), 120); tabs.append(b); }
    const ahora = () => D.estilo(hg, s)[q] || '', pie1 = () => { const c = costeObra(), falta = c - t.plata, hay = Object.entries(obra.pon).some(([k, v]) => v !== (obra.era[k] || '')); go.disabled = !hay || falta > 0; go.innerHTML = c ? `Hacer la obra <span class="pv-cost">${COIN}${num(c)}</span>` : 'Hacer la obra'; est.className = 'pv-status ' + (falta > 0 ? 'no' : 'ok'); est.textContent = falta > 0 ? `Te faltan ${coinsTxt(falta)}.` : hay ? 'Así quedaría.' : 'Toca una muestra para ver cómo queda.'; [...g.children].forEach((b) => b.classList.toggle('on', b.dataset.id === ahora())); };
    for (const d of OBRA.find((x) => x[0] === q)[2]) { const c = D.precioObra(s, q, d.id, t, p), b = el('button', { class: 'cs-muestra', type: 'button', 'data-id': d.id, 'aria-label': `${d.n}, ${c ? coinsTxt(c) : 'gratis'}` }, d.css ? el('i', { style: { background: d.css } }) : d.l ? muestraObra(d) : el('i', { class: 'nada' }), el('b', {}, d.n), el('span', { class: 'pv-cost', html: d.id === (obra.era[q] || '') ? 'Lo que hay' : c ? `${COIN}${num(c)}` : 'Gratis' })); tap(b, () => { if (ahora() === d.id) return; obra.pon[q] = d.id; D.ponEstilo(hg, s, q, d.id); view.reviste(s.id); pie1(); }, 100); g.append(b); }
    tap(go, () => { const c = costeObra(); if (c > t.plata) return; t.plata -= c; obra = null; guarda(); cierraBandeja(); cabeza(c > 0); toast('Obra terminada.'); }); pie.append(go); bandeja('obra', [cab(s.n, 'Suelos, paredes y cortinas'), tabs, g, est, pie]); pie1();
  }
  function muestraObra(d) { const c = el('canvas', { width: 96, height: 64 }); import('./casa-texturas.js').then((m) => { const x = c.getContext('2d'), im = m.capa(d.l, 192), k = d.k; x.imageSmoothingQuality = 'high'; const e = 0.9 / m.LADO[m.CAPA[d.l]]; x.drawImage(im, 0, 0, Math.min(192, 192 * e), Math.min(192, 192 * e) * 0.667, 0, 0, 96, 64); if (k) { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#' + k.toString(16).padStart(6, '0'); x.fillRect(0, 0, 96, 64); } }).catch(() => {}); return c; }

  // ---------- casas y mudanza ----------
  function abreCasas(id) {
    if (!view || view.modo === 'andar') return; if (nuevo) descarta(); if (obra) deshaceObra(); view.elige(null); const l = el('div', { class: 'cs-casas' });
    D.PLANOS.forEach((c, i) => { const aqui = c.id === hg.c, n = D.mudanza(t, hg, c), hay = D.hayPara(t, c), b = el('button', { class: 'cs-casa' + (aqui ? ' on' : ''), type: 'button' }, planito(c), el('span', {}, el('b', {}, c.n), el('small', {}, `${c.salas.length} estancias · ${D.metros(c)} m²`), el('small', { class: 'pv-pay', html: aqui ? 'Vives aquí' : !hay ? `${COIN}<b>${num(Math.max(0, n))}</b> · Construye antes ${esc(nombreEd(c))}` : n > 0 ? `${COIN}<b>${num(n)}</b>` : n < 0 ? `Te devuelvo ${COIN}<b>${num(-n)}</b>` : 'Sin coste' })), aqui ? el('i', { html: ICON.check }) : null); tap(b, () => (aqui ? cierraBandeja() : ficha(c)), 160); l.append(b); void i; }); void id;
    bandeja('casas', [cab('Tu casa', 'Al mudarte recuperas lo que pagaste por la de ahora'), el('div', { class: 'pv-scroll' }, l)]);
  }
  const nombreEd = (c) => { const l = c.ed.map((k) => `«${byId[k].name}»`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} o ${l.at(-1)}` : l[0]; }; // edificios del pueblo en los que cabe esta casa
  function planito(c) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const s of c.salas) { x0 = Math.min(x0, s.q[0]); z0 = Math.min(z0, s.q[1]); x1 = Math.max(x1, s.q[2]); z1 = Math.max(z1, s.q[3]); } const m = 0.4, r = c.salas.map((s) => `<rect x="${s.q[0]}" y="${s.q[1]}" width="${s.q[2] - s.q[0]}" height="${s.q[3] - s.q[1]}" class="${s.cielo ? 'p' : s.tipo}"/>`).join('') + D.huecos(c).map((q) => `<rect x="${q.x0}" y="${q.z0}" width="${q.x1 - q.x0}" height="${q.z1 - q.z0}" class="${q.tipo === 'ventana' ? 'v' : 'h'}"/>`).join(''), W = x1 - x0 + 2 * m, H = z1 - z0 + 2 * m, k = Math.max(W, H * 1.15); return el('span', { class: 'cs-plano', html: `<svg viewBox="${x0 - m - (k - W) / 2} ${z0 - m - (k / 1.15 - H) / 2} ${k} ${k / 1.15}">${c.salas.map((s) => `<rect x="${s.q[0] - m}" y="${s.q[1] - m}" width="${s.q[2] - s.q[0] + 2 * m}" height="${s.q[3] - s.q[1] + 2 * m}" class="m"/>`).join('')}${r}</svg>` }); }
  function ficha(c) {
    const n = D.mudanza(t, hg, c), hay = D.hayPara(t, c), falta = n - t.plata, b = el('button', { class: 'btn', type: 'button', html: n > 0 ? `Mudarme <span class="pv-cost">${COIN}${num(n)}</span>` : 'Mudarme' }); b.disabled = !hay || falta > 0; const est = el('p', { class: 'pv-status ' + (!hay || falta > 0 ? 'no' : 'ok') }, !hay ? `Antes construye en tu pueblo ${nombreEd(c)}.` : falta > 0 ? `Te faltan ${coinsTxt(falta)}. Se ganan jugando.` : 'Tus muebles van al trastero y los colocas cuando quieras. También puedo colocarlos yo.');
    tap(b, () => { if (!D.muda(t, hg, c.id)) return; p = D.plano(hg); const k = D.edificio(t, hg); if (k >= 0) hg.ed = [t.objs[k].x, t.objs[k].y]; prevSala = p.salas[0].id; chips(); view.todo(); guarda(); tray.hidden = true; modo = null; view.verCasa(); cabeza(true); llegada(c); }, 500);
    bandeja('ficha', [cab(c.n, esc(c.d), null, () => abreCasas()), el('div', { class: 'cs-ficha' }, planito(c), el('ul', {}, ...c.salas.map((s) => el('li', {}, el('span', {}, s.n), el('b', {}, `${Math.round((s.q[2] - s.q[0]) * (s.q[3] - s.q[1]))} m²`))))), est, b]);
  }
  function llegada(c) { const si = el('button', { class: 'btn', type: 'button' }, 'Colócalos por mí'), no = el('button', { class: 'btn sec', type: 'button' }, 'Los coloco yo'); tap(si, () => { const n = D.coloca(hg); view.todo(); guarda(); cierraBandeja(); irA(null); toast(`${uno(n, 'cosa colocada', 'cosas colocadas')}. Puedes cambiarlas de sitio cuando quieras.`, 3600); }); tap(no, () => { cierraBandeja(); irA(p.salas[0].id); }); bandeja('llegada', [cab(`¡Bienvenida a tu ${c.n.toLowerCase()}!`, `Tienes ${uno(hg.g.length, 'cosa', 'cosas')} en el trastero`), el('div', { class: 'pv-place two' }, no, si)]); }

  // ---------- ajustes y ayuda ----------
  function abreAjustes() {
    if (!view) return; if (nuevo) descarta(); if (obra) deshaceObra(); view.elige(null); const lz = el('div', { class: 'pv-lights' }), pinta = () => { lz.innerHTML = ''; for (const [id, n] of LUCES) { const b = el('button', { class: 'pv-tab' + (id === luz ? ' on' : ''), type: 'button' }, n); tap(b, () => { luz = id; set('puebloLuz', id); view.luz(id); pinta(); }, 120); lz.append(b); } }; pinta(); const mu = el('button', { class: 'btn sec small', type: 'button' }, 'Mudarme de casa'), ay = el('button', { class: 'btn sec small', type: 'button' }, 'Cómo funciona'); tap(mu, () => abreCasas()); tap(ay, ayuda); bandeja('opts', [cab('Tu casa'), el('div', { class: 'pv-scroll' }, el('h4', {}, 'Luz'), lz), el('div', { class: 'pv-place two' }, ay, mu)]);
  }
  function ayuda() { const ok = el('button', { class: 'btn small', type: 'button' }, 'Entendido'), P = (a, b) => el('p', {}, el('b', {}, a + ': '), b); tap(ok, cierraBandeja); bandeja('help', [cab('Cómo funciona tu casa'), el('div', { class: 'pv-help' }, P('Mirar', 'arrastra con un dedo para girar la estancia. Con dos dedos, acerca, gira y desplaza.'), P('Amueblar', 'toca «Amueblar», elige algo y arrástralo a su sitio. Lo que pones cerca de una pared se arrima solo. Las sillas se meten debajo de las mesas, y las cosas pequeñas se pueden dejar encima de los muebles.'), P('Cambiar', 'toca un mueble para moverlo, girarlo, cambiarle el color, guardarlo o venderlo. Al venderlo recuperas lo que costó.'), P('Cuadros', 'tú eliges la pintura o una foto tuya de «Lo mío».'), P('Paredes y suelos', 'con el rodillo de la derecha.'), P('Pasear', 'recorres la casa como si estuvieras dentro. Toca el suelo para ir allí, una puerta para pasar, una lámpara o la chimenea para encenderla, la radio para oír música y una silla para sentarte. Por la puerta de la calle sales al pueblo.'), P('Mudarse', 'toca el nombre de la casa. Se descuenta lo que pagaste por la de ahora, y tus muebles se van contigo.'), P('Monedas', 'son las mismas del pueblo.')), ok]); }

  // ---------- música ----------
  let musica = null;
  async function suena(o) {
    if (musica && musica.o === o) { calla(); toast('Apagada.'); return; } calla(); const S = await import('./sonido.js'); if (!S.soundOn()) { toast('El sonido está quitado en Ajustes.'); return; } S.begin(); const yo = (musica = { o, S }); o.sonando = true; view.pide();
    try { const { GRABACIONES } = await import('./grabaciones.js'), mias = mio.lasCanciones().flatMap((f) => mio.trozosDe(f).map((id) => ({ id, titulo: f.nombre || 'Una canción tuya' }))), todas = [...mias, ...GRABACIONES].sort(() => Math.random() - 0.5); let fallos = 0; for (let i = 0; musica === yo && fallos < 3; i = (i + 1) % todas.length) { const g = todas[i], mal = await S.prepareClips([g.id]); if (musica !== yo) return; if (mal.length) { fallos++; continue; } fallos = 0; toast(`♪ ${g.titulo}${g.obra ? `, de ${g.obra}` : ''}`, 3200); const fin = await S.clip(g.id, { vel: 0.8 }); if (!fin) break; await new Promise((ok) => setTimeout(ok, 900)); } if (musica === yo && fallos >= 3) toast('Para oír música por primera vez hace falta conexión.'); } catch (e) { /* sin sonido */ } if (musica === yo) { musica = null; delete o.sonando; }
  }
  function calla() { if (!musica) return; const m = musica; musica = null; delete m.o.sonando; try { m.S.stopAll(); } catch (e) { /* ya parado */ } }
  async function piano() { const S = await import('./sonido.js'); if (!S.soundOn()) { toast('El sonido está quitado en Ajustes.'); return; } calla(); S.begin(); const M = await import('./melodias.js'), m = M.MELODIAS[Math.floor(Math.random() * M.MELODIAS.length)]; let ts = 0; const ev = []; try { for (const x of M.parse(m)) { const d = (x.d || x.dur || 1) * 0.46; if (x.m != null) ev.push({ inst: 'piano', m: x.m, t: ts, d }); ts += d; if (ts > 14) break; } S.stopAll(); S.seq(ev); toast(`♪ ${m.title || m.titulo || m.name || ''}`); } catch (e) { /* sin melodía */ } }

  // ---------- pasear ----------
  tap(bAn, () => pasea()); tap(bDec, () => decora()); const aLaCalle = () => { if (alPueblo) alPueblo(); else decora(); }; tap(bSal, aLaCalle); tap(bLev, () => { view.paseo.levanta(); bLev.hidden = true; });
  volver.antes = () => { if (hud.hidden || !view) return false; if (entrada === 'andar') aLaCalle(); else decora(); return true; };
  function pasea(de) { cierraBandeja(); view.andar(de); bottom.hidden = tools.hidden = true; hud.hidden = false; root.classList.add('cs-dentro'); bLev.hidden = true; ajusta(); title.textContent = view.sala.n; if (!get('casaPaseo', 0)) { set('casaPaseo', 1); toast('Arrastra para mirar. Toca el suelo para ir allí, y las cosas para usarlas.', 5200); } }
  function decora() { const s = D.salaEn(p, view.cam.position.x, view.cam.position.z, 0.3) || p.salas[0]; bottom.hidden = tools.hidden = false; hud.hidden = true; root.classList.remove('cs-dentro'); view.verSala(s.id); prevSala = s.id; ajusta(); cabeza(); }
  function usa(o, d, r) { // tocar algo paseando
    if (d.id === 'piano') { piano(); return true; } if (r.suena) { suena(o); return true; } if (r.luces || r.tele) { conmuta(o); return true; }
    if (d.id === 'gato' || d.id === 'perro') { toast(d.id === 'gato' ? 'Ronronea.' : 'Mueve el rabo.'); return true; } if (r.mece && !d.as) { view.balancea(o); return true; } if (d.as) { view.sienta(o); if (r.mece) view.balancea(o); bLev.hidden = false; return true; }
    if (d.foto) { const it = o.f && o.f[0] && C.byId(o.f[0]); if (it) toast([it.sinNombre ? '' : it.label, it.attrs && it.attrs.autor].filter(Boolean).join(' · ') || 'Una foto tuya'); return !!it; } return false;
  }
  ponPalo(palo, () => view && view.paseo, () => { bLev.hidden = true; });

  chips(); cabeza();
  import('./casa3d.js').then((m) => m.creaCasa(stage, {
    h: hg, luz, calidad: get('casaCalidad', get('puebloCalidad', 0)), quieto: document.documentElement.classList.contains('rm'), foto,
    alElegir: (o) => { if (nuevo) { if (o && o.u !== nuevo.o.u) return; return; } if (obra) return; if (['catalog', 'opts', 'help', 'casas', 'ficha'].includes(modo)) { cierraBandeja(); return; } if (!o) { if (modo) cierraBandeja(); return; } abre(o); },
    alCambiarSala: (id) => irA(id), alMover: (o, r) => { if (nuevo) estado(r); else { const s = tray.querySelector('.pv-status'); if (s) { s.className = 'pv-status ' + (r.ok ? '' : 'no'); s.textContent = r.ok ? 'Suéltalo donde lo quieras.' : r.why; } } },
    alSoltar: (o, ok, why) => { if (nuevo) estado(); else { guarda(); const s = tray.querySelector('.pv-status'); if (s) { s.className = 'pv-status'; s.textContent = ok ? 'Arrástralo para cambiarlo de sitio.' : why; } } },
    alTocar: usa, alEntrar: (s) => { title.textContent = s.n; }, alSalir: aLaCalle, cuadro: () => { if (hud.hidden || !view) return; const f = !alPueblo || view.salida() > 1.7; if (bSal.hidden !== f) bSal.hidden = f; },
    alCalidad: (q) => set('casaCalidad', q), parado: () => false,
  })).then((v) => { if (cerrada) { v.cierra(); return; } view = v; window.__cs = v; loading.remove(); if (entrada === 'andar') pasea('puerta'); else { v.verSala(prevSala); ajusta(); cabeza(); } if (!get('casaVista', 0)) { set('casaVista', 1); hint.innerHTML = 'Un dedo gira la estancia · Dos dedos acercan<br><b>Toca un mueble para cambiarlo, o «Amueblar» para añadir</b>'; hint.hidden = false; const q = () => { hint.hidden = true; stage.removeEventListener('pointerdown', q); }; stage.addEventListener('pointerdown', q); } })
    .catch((e) => { console.warn('Casa sin 3D:', e && e.message); if (cerrada) return; loading.innerHTML = ''; loading.append(el('p', { class: 'pv-flat-note' }, 'Este móvil no puede mostrar la casa en 3D.')); tools.hidden = bottom.hidden = true; });
  return () => { cerrada = true; calla(); if (view) { if (nuevo) descarta(); if (obra) deshaceObra(); view.cierra(); view = null; window.__cs = null; } RO.disconnect(); if (rafMini) cancelAnimationFrame(rafMini); root.removeEventListener('gesturestart', noGesto); root.remove(); document.documentElement.classList.remove('pv-open'); hideSheet(); };
}
