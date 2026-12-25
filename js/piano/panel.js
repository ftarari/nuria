// El panel de la música del piano bar: qué suena, las canciones de la casa, las de Nuria y sus listas de reproducción.
// Se abre al tocar el piano y desde la ficha del edificio; funciona también sin 3D. Va en la hoja de siempre (#sheet), y el gesto de volver
// del móvil sale primero de donde se esté (una lista, los nombres) y después del panel.
import { h, tap, toast, ICON, openSheet, hideSheet } from '../ui.js';
import { calla as callaMusica } from '../musica-fondo.js';
import { dejaOir, seOye } from '../ambiente-volumen.js';
import { CASA } from './casa.js';
import { pasan } from '../union/avisos.js';
import * as A from './almacen.js';
import * as M from './musica.js';

const I = (d, mas = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${mas}>${d}</svg>`, LLENO = 'fill="currentColor"';
const G = {
  play: I('<path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/>', LLENO), sig: I('<path d="M5 5.6v12.8a.9.9 0 0 0 1.400.75L16 12.700v5.300h2.600V6H16v5.300L6.400 4.850A.9.900 0 0 0 5 5.600z"/>', LLENO), ant: I('<path d="M19 5.6v12.800a.9.900 0 0 1-1.400.750L8 12.700v5.300H5.400V6H8v5.300l9.600-6.450a.9.900 0 0 1 1.400.750z"/>', LLENO),
  azar: I('<path d="M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.700 0 2.900-1.200 3.900-2.800M13.600 9.800C14.600 8.200 15.800 7 17.500 7H21M18.500 4.500L21 7l-2.500 2.500M18.500 14.500L21 17l-2.500 2.500"/>'), una: I('<path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17.500 3.500L20 6l-2.500 2.500M20 13v1.500a3.500 3.500 0 0 1-3.500 3.500H4M6.500 20.500L4 18l2.500-2.500M11 10.700l1.300-.900v4.700"/>'),
  mas: I('<path d="M12 5v14M5 12h14"/>', 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"'), puntos: I('<circle cx="5.500" cy="12" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="18.500" cy="12" r="1.900"/>', LLENO), lista: I('<path d="M4 6.500h11M4 12h11M4 17.500h6M18 17V9l3 1.500"/><circle cx="16.200" cy="17" r="1.900"/>'), sube: I('<path d="M6 14l6-6 6 6"/>'), baja: I('<path d="M6 10l6 6 6-6"/>'), nota: I('<path d="M9.500 17.500V6.500l9-2v11"/><circle cx="7" cy="17.500" r="2.500"/><circle cx="16" cy="15.500" r="2.500"/>'),
};
const min = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, largo = (s) => { const m = Math.max(1, Math.round(s / 60)), q = Math.floor(m / 60); return q ? `${q} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const cuantas = (n) => (n === 1 ? 'una canción' : `${n} canciones`), Mayus = (s) => s[0].toUpperCase() + s.slice(1), suman = (ids) => ids.reduce((s, id) => s + ((M.pieza(id) || {}).dur || 0), 0);
let PESTANA = ''; // la última que se ha visto

export function abreMusica({ alCerrar = () => {} } = {}) {
  let vivo = true, vista = null, sucia = 0; const camino = []; // camino: las vistas de detrás
  const boton = (clase, et, html, fn, gap = 180) => { const b = h('button', { class: clase, type: 'button', 'aria-label': et, title: et, html }); tap(b, fn, gap); return b; }, texto = (clase, t, fn, ic = '') => { const b = h('button', { class: clase, type: 'button' }, ic ? h('i', { html: ic }) : null, h('span', {}, t)); tap(b, fn, 250); return b; };
  const titulo = h('h2', { class: 'pb-t' }), atras = boton('pb-redondo pb-atras', 'Volver', ICON.back, () => vuelve()), x = boton('pb-redondo pb-cierra', 'Cerrar', ICON.close, () => cierra()), cuerpo = h('div', { class: 'pb-cuerpo' });
  // ---------- lo que suena ----------
  const nTit = h('b', { class: 'pb-nt' }), nSub = h('span', { class: 'pb-ns' }), barra = h('input', { class: 'pb-barra', type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Por dónde va la canción' }), va = h('span', {}), falta = h('span', {}), avisa = h('p', { class: 'pb-aviso', role: 'status', hidden: true });
  const bPlay = boton('pb-mando pb-grande', 'Poner la música', G.play, () => M.alterna()), bAzar = boton('pb-mando pb-op', 'Al azar', G.azar, () => { M.azar(); toast(M.estado().azar ? 'Al azar' : 'En orden', 1300); }), bUna = boton('pb-mando pb-op', 'Repetir esta canción', G.una, () => { M.repite(); toast(M.estado().una ? 'Se repite esta canción' : 'Sigue con las demás', 1300); });
  const teclas = h('div', { class: 'pb-teclas', 'aria-hidden': 'true' }, ...Array.from({ length: 14 }, (_, i) => h('i', { class: [1, 2, 4, 5, 6, 8, 9, 11, 12, 13].includes(i) ? 'n' : '' })));
  let arrastra = false; barra.addEventListener('input', () => { arrastra = true; va.textContent = min(+barra.value); pintaBarra(); }); barra.addEventListener('change', () => { arrastra = false; M.salta(+barra.value); });
  const pintaBarra = () => barra.style.setProperty('--p', `${(100 * barra.value) / (barra.max || 1)}%`);
  const suena = h('div', { class: 'pb-suena' }, teclas, h('div', { class: 'pb-que', 'aria-live': 'polite' }, nTit, nSub), avisa, h('div', { class: 'pb-tiempo' }, va, barra, falta), h('div', { class: 'pb-mandos' }, bAzar, boton('pb-mando', 'Anterior', G.ant, () => M.anterior()), bPlay, boton('pb-mando', 'Siguiente', G.sig, () => M.siguiente()), bUna));
  function pinta() {
    const s = M.estado(), p = s.pieza; nTit.textContent = p ? p.titulo : 'Nada'; nSub.textContent = s.espera ? 'Preparando…' : [p && p.autor, M.nombreDe(s.de)].filter(Boolean).join(' · ');
    bPlay.innerHTML = s.quiere ? ICON.pause : G.play; const et = s.quiere ? 'Parar la música' : 'Poner la música'; bPlay.setAttribute('aria-label', et); bPlay.title = et; caja.classList.toggle('pb-toca', s.suena);
    for (const [b, si] of [[bAzar, s.azar], [bUna, s.una]]) { b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); }
    const no = s.aviso || (M.callada() ? 'El sonido está apagado: se enciende en Ajustes, o en el volumen del pueblo.' : ''); avisa.textContent = no; avisa.hidden = !no; tiempo(s);
    for (const f of cuerpo.querySelectorAll('[data-id]')) { const si = f.dataset.id === s.id && (!f.dataset.de || f.dataset.de === s.de); f.classList.toggle('on', si); if (si) f.setAttribute('aria-current', 'true'); else f.removeAttribute('aria-current'); }
    for (const f of cuerpo.querySelectorAll('[data-lista]')) f.classList.toggle('on', f.dataset.lista === s.de);
  }
  function tiempo(s = M.estado()) { const d = Math.round(s.dur) || 1; if (!arrastra) { barra.max = d; barra.value = Math.round(s.t); va.textContent = min(s.t); pintaBarra(); } falta.textContent = min(d); }

  // ---------- las vistas ----------
  // v: { t: título, n(caja): la rellena, raiz: es una de las tres pestañas }
  const ve = (v) => { if (vista) { vista.y = cuerpo.scrollTop; camino.push(vista); } muestra(v); }, vuelve = () => { const v = camino.pop(); if (v) muestra(v); else cierra(); };
  function muestra(v = vista) {
    const igual = v === vista, y = igual ? cuerpo.scrollTop : v.y || 0; vista = v; titulo.textContent = v.raiz ? 'Piano bar' : typeof v.t === 'function' ? v.t() : v.t; caja.classList.toggle('pb-dentro', !v.raiz); atras.hidden = !!v.raiz; x.toggleAttribute('data-back', !!v.raiz); atras.toggleAttribute('data-back', !v.raiz);
    pestanas.hidden = !v.raiz; pestanas.querySelectorAll('button').forEach((b) => { const si = b.dataset.p === v.raiz; b.classList.toggle('on', si); b.setAttribute('aria-selected', si); }); cuerpo.replaceChildren(); v.n(cuerpo); cuerpo.scrollTop = y; pinta();
  }
  const rehaz = () => { cancelAnimationFrame(sucia); sucia = requestAnimationFrame(() => { if (vivo && !(cuerpo.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) muestra(); }); };
  const fila = (p, de, ...mas) => { const b = h('button', { class: 'pb-poner', type: 'button' }, h('i', { class: 'pb-ic', html: `${G.play}<span class="pb-eq"><i></i><i></i><i></i></span>` }), h('span', { class: 'pb-ct' }, h('b', {}, p.titulo), h('small', {}, [p.autor, p.dur ? min(p.dur) : ''].filter(Boolean).join(' · ')))); tap(b, () => { const s = M.estado(); if (s.id === p.id && s.de === de && s.quiere) M.alterna(); else M.ponla(p.id, de); }, 250); return h('div', { class: 'pb-fila', role: 'listitem', 'data-id': p.id, 'data-de': de }, b, ...mas); };
  const puntos = (p, de) => boton('pb-redondo pb-mas', `Más de «${p.titulo}»`, G.puntos, () => opciones(p, de));
  const lista = (...l) => h('div', { class: 'pb-lista', role: 'list' }, ...l), nota = (t) => h('p', { class: 'pb-nota' }, t), quieres = (t, si, fn) => ve({ t, n: (c) => c.append(nota(si), h('div', { class: 'pb-botones' }, texto('pb-b pb-mal', 'Sí, quitar', fn), texto('pb-b', 'No, dejarla', vuelve))) });

  // La casa
  const deLaCasa = { raiz: 'casa', n: (c) => c.append(lista(...CASA.map((p) => fila(p, 'casa', puntos(p, 'casa')))), nota('Es música libre, que sus autores dejan usar. Cada pieza se descarga la primera vez que suena y se queda guardada.')) };

  // Las suyas
  let acaba = ''; // lo que se cuenta después de añadir
  async function anade() {
    const r = await A.elige(); if (!r || !vivo) return; const n = r.nuevas.length, y = r.repetidas.length, mal = r.malas;
    acaba = [n ? `${Mayus(n === 1 ? 'una canción añadida' : `${n} canciones añadidas`)}.` : 'No hay ninguna nueva.', y ? (y === 1 ? 'Una ya estaba.' : `${y} ya estaban.`) : '', mal.length ? `${mal.length === 1 ? 'Una no se ha podido añadir' : `${mal.length} no se han podido añadir`}: ${mal.slice(0, 3).map(([q, por]) => `${q} (${por})`).join(', ')}${mal.length > 3 ? '…' : ''}.` : '', r.llena ? 'En este dispositivo no queda sitio para más.' : ''].filter(Boolean).join(' ');
    if (vista !== mias) toast(acaba, 4200); else muestra(); return r.nuevas;
  }
  const progreso = () => (A.cola.activa ? h('p', { class: 'pb-cargando', role: 'status' }, `Guardando ${Math.min(A.cola.hechas + 1, A.cola.total)} de ${A.cola.total}…`, h('i', { style: { '--p': `${(100 * A.cola.hechas) / (A.cola.total || 1)}%` } })) : null);
  const mias = { raiz: 'mias', n: (c) => {
    const l = A.canciones(), b = texto('pb-b pb-oro', 'Añadir canciones', anade, G.mas); b.disabled = A.cola.activa;
    if (!A.disponible()) { c.append(nota('Este dispositivo no deja guardar canciones. Suele pasar en las ventanas privadas del navegador.')); return; }
    c.append(...[h('div', { class: 'pb-botones' }, b, l.length > 1 ? texto('pb-b', 'Ponerlas todas', () => M.ponEntera('mias'), G.play) : null), progreso(), acaba && !A.cola.activa ? h('p', { class: 'pb-nota pb-hecho', role: 'status' }, acaba) : null].filter(Boolean));
    if (l.length) c.append(lista(...l.map((p) => fila(p, 'mias', puntos(p, 'mias')))), nota(`${Mayus(cuantas(l.length))}, ${largo(suman(l.map((p) => p.id)))}. Ocupan ${Math.max(1, Math.round(A.pesa() / 1e6))} MB. ${pasan() ? 'Pasan a tus otros dispositivos, cifradas; en la copia de seguridad no van.' : 'Se quedan en este dispositivo: no se mandan a ningún sitio, y tampoco van en la copia de seguridad.'}`));
    else c.append(h('div', { class: 'pb-vacio' }, h('i', { html: G.nota }), h('p', {}, 'Aquí van las canciones que quieras oír en el piano bar.'), nota('Elige las que tengas en el dispositivo o en Google Drive; se pueden marcar varias a la vez. ' + (pasan() ? 'Pasarán también a tus otros dispositivos, cifradas.' : 'Se quedan guardadas aquí y no se mandan a ningún sitio.'))));
  } };

  // Las listas
  const listas = { raiz: 'listas', n: (c) => {
    const l = A.listas(); c.append(h('div', { class: 'pb-botones' }, texto('pb-b pb-oro', 'Hacer una lista', () => escoge(null), G.mas)));
    if (!l.length) c.append(h('div', { class: 'pb-vacio' }, h('i', { html: G.lista }), h('p', {}, 'Con una lista suenan seguidas las canciones que tú digas, en el orden que quieras.'), nota('Puedes juntar las tuyas con las de la casa.')));
    else c.append(lista(...l.map((q) => { const ids = M.idsDe(q.id), b = h('button', { class: 'pb-poner', type: 'button' }, h('i', { class: 'pb-ic', html: `${G.lista}<span class="pb-eq"><i></i><i></i><i></i></span>` }), h('span', { class: 'pb-ct' }, h('b', {}, q.nombre), h('small', {}, ids.length ? `${Mayus(cuantas(ids.length))} · ${largo(suman(ids))}` : 'Está vacía'))); tap(b, () => ve(unaLista(q.id)), 250); return h('div', { class: 'pb-fila', role: 'listitem', 'data-lista': q.id }, b, ids.length ? boton('pb-redondo pb-mas', `Poner «${q.nombre}»`, G.play, () => M.ponEntera(q.id)) : null); })));
  } };
  function unaLista(id) {
    let ordena = false; const guarda = (ids) => A.guardaLista({ id, ids }).catch(no), mueve = (i, d) => { const ids = M.idsDe(id), j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; guarda(ids); };
    const v = { t: () => (A.lista(id) || {}).nombre || 'Lista', n: (c) => {
      if (!A.lista(id)) return void requestAnimationFrame(vuelve); const ids = M.idsDe(id);
      c.append(h('div', { class: 'pb-botones' }, ids.length && !ordena ? texto('pb-b pb-oro', 'Poner la lista', () => M.ponEntera(id), G.play) : null, ordena ? texto('pb-b pb-oro', 'Ya está', () => { ordena = false; muestra(); }) : texto('pb-b', ids.length ? 'Cambiar canciones' : 'Elegir canciones', () => escoge(id))));
      c.append(lista(...ids.map((k, i) => fila(M.pieza(k), id, ...(ordena ? [boton('pb-redondo pb-mas', 'Subirla', G.sube, () => mueve(i, -1), 60), boton('pb-redondo pb-mas', 'Bajarla', G.baja, () => mueve(i, 1), 60)] : [puntos(M.pieza(k), id)])))));
      if (!ordena) c.append(h('div', { class: 'pb-pie' }, ids.length > 1 ? texto('pb-enlace', 'Cambiar el orden', () => { ordena = true; muestra(); }) : null, texto('pb-enlace', 'Cambiar el nombre', () => nombra(A.lista(id).nombre, 'Nombre de la lista', (n) => A.guardaLista({ id, nombre: n }))), texto('pb-enlace', 'Quitar la lista', () => quieres('Quitar la lista', `Se quita «${A.lista(id).nombre}». Las canciones no se borran.`, () => { camino.pop(); A.quitaLista(id).then(vuelve, no); }))));
    } }; return v;
  }
  const no = () => toast('No se ha podido guardar en este dispositivo.', 3200);
  // Marcar canciones para una lista nueva (id: null) o para una que ya está. dentro: las que vienen marcadas
  function escoge(id, dentro = []) {
    const hay = new Set(id ? M.idsDe(id) : dentro), cuenta = h('span', {}), ok = texto('pb-b pb-oro', 'Guardar la lista', async () => { if (!hay.size) return void toast('Marca al menos una canción.'); try { if (id) { await A.guardaLista({ id, ids: [...hay] }); vuelve(); } else nombra(`Lista ${A.listas().length + 1}`, 'Nombre de la lista', async (n) => { const k = await A.guardaLista({ nombre: n, ids: [...hay] }); camino.length = 0; vista = null; muestra(listas); ve(unaLista(k)); return true; }); } catch (e) { no(); } });
    const pon = () => { cuenta.textContent = hay.size ? `${Mayus(cuantas(hay.size))} · ${largo(suman([...hay]))}` : 'Marca las que quieras'; }, marca = (p) => { const b = h('button', { class: 'pb-poner pb-marca' + (hay.has(p.id) ? ' on' : ''), type: 'button', role: 'checkbox', 'aria-checked': hay.has(p.id) }, h('i', { class: 'pb-caja', html: ICON.check }), h('span', { class: 'pb-ct' }, h('b', {}, p.titulo), h('small', {}, [p.autor, p.dur ? min(p.dur) : ''].filter(Boolean).join(' · ')))); tap(b, () => { if (!hay.delete(p.id)) hay.add(p.id); b.classList.toggle('on', hay.has(p.id)); b.setAttribute('aria-checked', hay.has(p.id)); pon(); }, 80); return h('div', { class: 'pb-fila' }, b); };
    const nuevas = async () => { const l = await anade(); if (l && l.length) { l.forEach((k) => hay.add(k)); muestra(); } };
    ve({ t: id ? 'Cambiar canciones' : 'Lista nueva', n: (c) => { const l = A.canciones(); c.append(...[h('h3', { class: 'pb-h' }, 'Tus canciones'), progreso(), l.length ? h('div', { class: 'pb-lista' }, ...l.map(marca)) : nota('Todavía no has añadido ninguna.'), texto('pb-enlace', 'Añadir canciones', nuevas, G.mas), h('h3', { class: 'pb-h' }, 'De la casa'), h('div', { class: 'pb-lista' }, ...CASA.map(marca)), h('div', { class: 'pb-fijo' }, cuenta, ok)].filter(Boolean)); pon(); } });
  }
  // Escribir un nombre. fn puede devolver true si ya se ha ido a otro sitio
  function nombra(antes, et, fn, mas = null) {
    const caja1 = h('input', { class: 'pb-escribe', type: 'text', value: antes, maxlength: 60, 'aria-label': et, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done' }), caja2 = mas ? h('input', { class: 'pb-escribe', type: 'text', value: mas.antes, maxlength: 60, 'aria-label': mas.et, autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' }) : null;
    const ya = async () => { if (!caja1.value.trim()) return void caja1.focus(); try { if (await fn(caja1.value, caja2 && caja2.value) !== true) vuelve(); } catch (e) { no(); } }; for (const q of [caja1, caja2]) if (q) q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ya(); } });
    ve({ t: mas ? 'Cambiar el nombre' : et, n: (c) => { c.append(...[h('label', { class: 'pb-et' }, et, caja1), caja2 ? h('label', { class: 'pb-et' }, mas.et, caja2) : null, h('div', { class: 'pb-botones' }, texto('pb-b pb-oro', 'Guardar', ya))].filter(Boolean)); if (matchMedia('(hover:hover)').matches) { caja1.focus(); caja1.select(); } } });
  }
  // Lo que se puede hacer con una canción
  function opciones(p, de) {
    const l = A.listas().filter((q) => !q.ids.includes(p.id) && q.id !== de), mia = !p.casa, enLista = de !== 'casa' && de !== 'mias', op = (t, sub, ic, fn) => { const b = h('button', { class: 'pb-poner', type: 'button' }, h('i', { class: 'pb-ic', html: ic }), h('span', { class: 'pb-ct' }, h('b', {}, t), sub ? h('small', {}, sub) : null)); tap(b, fn, 250); return h('div', { class: 'pb-fila' }, b); };
    ve({ t: p.titulo, n: (c) => c.append(...[p.casa ? nota(`${[p.autor && `De ${p.autor}`, p.toca && `grabada por ${p.toca}`].filter(Boolean).join(', ')}. ${p.lic === 'CC0' ? 'Dominio público (CC0)' : `Licencia ${p.lic}`}, en archive.org.`) : null, h('div', { class: 'pb-lista' }, ...[
      ...l.map((q) => op(`Añadir a «${q.nombre}»`, Mayus(cuantas(q.ids.length)), G.lista, async () => { try { await A.guardaLista({ id: q.id, ids: [...q.ids, p.id] }); toast(`Ya está en «${q.nombre}».`); vuelve(); } catch (e) { no(); } })), op('Hacer una lista con esta', '', G.mas, () => escoge(null, [p.id])),
      enLista ? op('Quitar de la lista', 'La canción no se borra', ICON.close, async () => { try { await A.guardaLista({ id: de, ids: M.idsDe(de).filter((k) => k !== p.id) }); vuelve(); } catch (e) { no(); } }) : null,
      mia ? op('Cambiar el nombre', p.autor ? `De ${p.autor}` : 'Y poner de quién es', G.nota, () => nombra(p.titulo, 'Nombre de la canción', async (n, au) => { await A.nombra(p.id, { titulo: n, autor: au }); camino.pop(); }, { et: 'De quién es, si quieres', antes: p.autor || '' })) : null,
      mia ? op('Borrar esta canción', 'Solo del piano bar: el archivo sigue donde lo tengas', ICON.close, () => quieres('Borrar la canción', `Se borra «${p.titulo}» del piano bar y de las listas en las que esté${pasan() ? ', también en tus otros dispositivos' : ''}.`, () => { camino.pop(); A.quita([p.id]).then(vuelve, no); })) : null].filter(Boolean))].filter(Boolean)) });
  }

  // ---------- el panel ----------
  const RAIZ = { casa: deLaCasa, mias, listas }, pestanas = h('div', { class: 'pb-pestanas', role: 'tablist' }, ...[['casa', 'De la casa'], ['mias', 'Tuyas'], ['listas', 'Listas']].map(([k, t]) => { const b = h('button', { type: 'button', role: 'tab', 'data-p': k }, t); tap(b, () => { PESTANA = k; acaba = ''; vista = null; muestra(RAIZ[k]); }, 120); return b; }));
  const caja = h('div', { class: 'pb-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'La música del piano bar' }, h('header', { class: 'pb-cab' }, atras, titulo, x), h('div', { class: 'pb-dos' }, h('section', { class: 'pb-elige' }, pestanas, cuerpo), suena));
  const antes = seOye(), sh = openSheet(caja, { modal: true }), mira = new MutationObserver(() => { if (!caja.isConnected) fuera(); }), esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); vuelve(); } }, late = setInterval(() => { if (!document.hidden) tiempo(); }, 500);
  const dejaA = A.alCambiar((q) => { if (q.cola ? vista === mias || cuerpo.querySelector('.pb-cargando') || q.cola.activa : true) rehaz(); }), dejaM = M.alCambiar(() => { if (vivo) pinta(); });
  function fuera() { if (!vivo) return; vivo = false; clearInterval(late); cancelAnimationFrame(sucia); mira.disconnect(); dejaA(); dejaM(); document.removeEventListener('keydown', esc, true); M.acaba('panel'); dejaOir(antes); callaMusica('piano', false); alCerrar(); }
  function cierra() { if (!vivo) return; hideSheet(); fuera(); }
  mira.observe(sh, { childList: true }); document.addEventListener('keydown', esc, true); dejaOir(Math.min(antes, 0.25)); callaMusica('piano', true);
  const s = M.estado(); muestra(RAIZ[PESTANA || (s.de === 'casa' ? 'casa' : s.de === 'mias' ? 'mias' : 'listas')]); A.carga().then(() => { if (vivo) muestra(); }); M.empieza('panel'); x.focus({ preventScroll: true });
  return { cierra };
}
