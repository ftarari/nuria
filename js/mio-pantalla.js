// «Lo mío»: la pantalla donde Nuria añade sus fotos y canciones, les pone nombre, juega con una en concreto o las borra.
import { h, tap, toast, openSheet, hideSheet, iconBtn, ICON } from './ui.js';
import { get, set, settings, saveSettings, THEMES } from './store.js';
import { C, LLENO } from './content.js';
import { esc, enEste } from './util.js';
import { pop } from './anim.js';
import { cerrado } from './candados.js';
import * as S from './sonido.js';
import * as mio from './mio.js';
import { pasan } from './union/avisos.js';
import { anade, para, cola, alCambiar, cuantas } from './mio-entrada.js';

export const MIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M12 16.2c-2.6-1.7-4.1-3.2-4.1-5a2.1 2.1 0 0 1 4.1-.8 2.1 2.1 0 0 1 4.1.8c0 1.8-1.5 3.3-4.1 5z"/></svg>';
const IC = {
  galeria: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 15.5l4.5-4.5 4 4 2.5-2.5 6 6"/><circle cx="15.5" cy="9.5" r="1.5"/></svg>',
  archivos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 17.5V6.5l9-2v11"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="16" cy="15.5" r="2.5"/></svg>',
  carpeta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>',
};
const JUEGOS = [['puzle', 'Puzle'], ['colorear', 'Colorear'], ['deslizante', 'Deslizante']];
const MINIMO = 8; // fotos distintas con las que salen en todos los juegos de imágenes
const peso = (b) => (b < 1.5e6 ? 'Ocupa 1 MB' : `Ocupa ${Math.round(b / 1e6)} MB`);
const min = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const boton = (txt, f, cls = '') => { const b = h('button', { class: 'btn' + cls, type: 'button' }, txt); tap(b, f); return b; };
const cierra = (txt = 'Listo', cls = '') => { const b = h('button', { class: 'btn' + cls, type: 'button', 'data-back': true }, txt); tap(b, hideSheet); return b; };

// ---------- Elegir qué añadir ----------
// Con solo fotos, Android abre la galería; pidiendo también audio abre el selector de archivos, que es donde está Google Drive
function pide({ accept, carpeta }) {
  document.querySelectorAll('input.mio-in').forEach((x) => x.remove());
  const i = h('input', { type: 'file', class: 'mio-in', hidden: true, multiple: true, accept: accept || null });
  if (carpeta) i.webkitdirectory = true;
  i.addEventListener('change', () => { const l = [...i.files]; i.remove(); if (l.length) anade(l); });
  document.body.append(i); i.click();
}
// El navegador del móvil dice que admite carpetas aunque no las abra: vale la versión en la que Chrome empezó a hacerlo de verdad
function admiteCarpetas() {
  if (!('webkitdirectory' in HTMLInputElement.prototype)) return false;
  const ua = navigator.userAgent, v = +((/Chrome\/(\d+)/.exec(ua) || [])[1] || 0);
  return /Android/.test(ua) ? v >= 132 : !/iPhone|iPad|iPod/.test(ua);
}
function hojaAnadir() {
  const fila = (ic, t, s, f) => { const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'lic', html: ic }), h('span', { class: 'ct' }, h('b', {}, t), h('small', {}, s))); tap(b, () => { hideSheet(); f(); }); return b; };
  openSheet(h('div', { class: 'in mio-mas', role: 'dialog', 'aria-label': 'Añadir' }, h('h3', {}, 'Añadir a lo mío'),
    h('p', { class: 'ex' }, 'Puedes elegir muchas de una vez. Si no te deja, mantén pulsada la primera y luego toca las demás.'),
    h('div', { class: 'choices' },
      fila(IC.galeria, 'Fotos de la galería', enEste('Las que tienes en el móvil'), () => pide({ accept: 'image/*' })),
      fila(IC.archivos, 'Canciones y archivos', enEste('Del móvil o de Google Drive, que está en el menú ☰'), () => pide({ accept: 'image/*,audio/*' })),
      admiteCarpetas() ? fila(IC.carpeta, 'Una carpeta entera', 'Todas las fotos y canciones que haya dentro', () => pide({ carpeta: true })) : null),
    cierra('Cancelar', ' ghost mt')));
}

// ---------- Al terminar de añadir ----------
const nombres = (l) => l.slice(0, 4).map(([n, m]) => `${n} (${m})`);
function cuenta(fin) {
  const hay = fin.fotos + fin.canciones, n = (k, una, varias) => (k ? [k === 1 ? una : varias.replace('#', k)] : []);
  const titulo = hay ? `${hay === 1 ? 'Añadida' : 'Añadidas'} ${cuantas(fin.fotos, fin.canciones)}` : 'No hay nada nuevo';
  const leve = [...n(fin.repetidas, 'Una ya estaba', '# ya estaban'), ...(fin.parada ? ['Has parado antes de terminar'] : [])];
  const mal = [...(fin.llena ? [enEste('El móvil no tiene más sitio libre. Lo que ya estaba añadido se conserva')] : []),
    ...(fin.tope ? [fin.tope === 'foto' ? 'Caben mil fotos como mucho, y ya están' : 'Caben 300 canciones como mucho, y ya están'] : []),
    ...n(fin.pequenas, 'Una foto era demasiado pequeña', '# fotos eran demasiado pequeñas'),
    ...n(fin.otros, 'Un archivo no era ni foto ni canción', '# archivos no eran ni fotos ni canciones')];
  return { titulo, leve, mal, malas: fin.malas };
}
let enPantalla = false;
alCambiar((c, fin) => {
  if (!fin) return;
  const { titulo, leve, mal, malas } = cuenta(fin);
  const lista = [...leve, ...mal];
  if (!enPantalla || !(mal.length || malas.length || fin.nuevas.length) || !document.querySelector('#sheet').hidden) {
    const no = malas.length + fin.pequenas + fin.otros;
    toast([titulo, ...leve, ...(no ? [no === 1 ? 'Una no se ha podido añadir' : `${no} no se han podido añadir`] : []), ...(fin.llena ? [enEste('El móvil no tiene más sitio libre')] : [])].join('. ') + '.', 4200);
    return;
  }
  const avisos = lista.length || malas.length ? h('ul', { class: 'howto' }, ...lista.map((t) => h('li', {}, t + '.')),
    malas.length ? h('li', {}, `${malas.length === 1 ? 'Una no se ha podido leer' : `${malas.length} no se han podido leer`}: ${nombres(malas).join(', ')}${malas.length > 4 ? ` y ${malas.length - 4} más` : ''}.`) : null) : null;
  if (fin.nuevas.length) eligeTema(titulo, avisos, fin.nuevas);
  else openSheet(h('div', { class: 'in mio-fin' }, h('h3', {}, titulo), avisos, cierra('Entendido')));
});

// ---------- Las fotos en los temas de la app ----------
const DE = { guadalcanal: 'de Guadalcanal', semanasanta: 'de la Semana Santa', betis: 'del Betis', pintura: 'de pintura', cine: 'de cine', musica: 'de música' };
const TEMAS = Object.keys(THEMES).filter((t) => t !== 'mio');
const yLos = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`);
const cambiaMias = (f) => { const s = settings(); f(s.mias); saveSettings(s); };
const soloMias = (t) => !!settings().mias[t];
const nFotos = (n) => (n === 1 ? 'una foto' : `${n} fotos`);
let refresca = () => {}; // lo pone la pantalla
const opcion = (t, s, f, on = false) => { const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': on ? 'true' : null }, h('span', { class: 'ct' }, h('b', {}, t), s ? h('small', {}, s) : null), on ? h('span', { class: 'ck', html: ICON.check }) : null); tap(b, () => { hideSheet(); f(); }, 150); return b; };
// Las primeras fotos suyas de un tema: si sustituyen a las de la app o se juntan con ellas
function preguntaMezcla(t, luego) {
  const pon = (v) => () => { cambiaMias((m) => { if (v) m[t] = 1; else delete m[t]; }); refresca(); luego(); };
  openSheet(h('div', { class: 'in mio-fin' }, h('h3', {}, `Las fotos ${DE[t]}`), h('p', { class: 'ex' }, '¿Cuáles quieres que salgan en los juegos con ese tema?'),
    h('div', { class: 'choices' }, opcion('Solo las mías', 'Las de la app dejan de salir. No se borran', pon(1)), opcion('Las mías y las de la app', 'Mezcladas', pon(0))),
    h('p', { class: 'note' }, 'Se puede cambiar cuando quieras en «Sustituir las de la app».')));
}
// Un tema para las fotos: el mismo para todas
function eligeTema(titulo, avisos, ids, luego = () => {}) {
  const l = ids.map((id) => mio.ficha(id)).filter(Boolean), cual = l.length && l.every((f) => (f.tema || '') === (l[0].tema || '')) ? l[0].tema || '' : null;
  const pon = (t) => async () => {
    const primeras = t && !soloMias(t) && !mio.porTema()[t] && C.imgDeCasa(t).length;
    try { await mio.ponTema(ids, t); } catch (e) { toast('No se ha podido guardar. Prueba otra vez.'); return; }
    refresca();
    if (primeras) { preguntaMezcla(t, luego); return; }
    toast(t ? `Sale${ids.length === 1 ? '' : 'n'} en los juegos con fotos ${DE[t]}.` : 'Sin tema: al elegir «Lo mío».', 2600); luego();
  };
  openSheet(h('div', { class: 'in mio-fin' }, h('h3', {}, titulo), avisos, h('p', { class: 'ex' }, ids.length === 1 ? '¿De qué es esta foto? Saldrá con las de ese tema.' : '¿De qué son? Saldrán con las de ese tema.'),
    h('div', { class: 'choices mio-temas' }, opcion('Son mías, sin tema', 'Salen al elegir «Lo mío»', pon(''), cual === ''), ...TEMAS.map((t) => opcion(THEMES[t].short, null, pon(t), cual === t))), cierra('Dejarlo así', ' ghost mt')));
}
// «Sustituir las de la app»: en qué temas salen solo las suyas
function hojaTemas(lrow) {
  const hay = mio.porTema(), l = TEMAS.filter((t) => hay[t]), caja = h('div', { class: 'in mio-sus' });
  const como = (t) => { const n = hay[t], x = C.img(t), otras = x.filter((y) => !y.suya).length; return !soloMias(t) ? `${n} tuya${n === 1 ? '' : 's'} y ${otras} de la app` : otras ? `${n} tuya${n === 1 ? '' : 's'}, y ${otras} de la app para llegar a ${LLENO}` : `Solo ${n === 1 ? 'la tuya' : `las ${n} tuyas`}`; };
  const pinta = () => {
    const todas = l.length && l.every(soloMias), resto = TEMAS.filter((t) => !hay[t] && C.img(t).length).map((t) => THEMES[t].short);
    const uno = boton(todas ? 'Volver a mezclarlas todas' : 'Sustituir todas las de la app', () => { cambiaMias((m) => TEMAS.forEach((t) => { if (todas) delete m[t]; else m[t] = 1; })); pinta(); refresca(); }, todas ? ' ghost' : '');
    caja.replaceChildren(...[h('h3', {}, 'Sustituir las de la app'),
      h('p', { class: 'ex' }, l.length ? 'En los temas que marques solo salen tus fotos. Las de la app no se borran: vuelven en cuanto lo quites.' : 'Primero di de qué son tus fotos: ábrelas y toca «Tema», o usa «Elegir» para hacerlo con muchas a la vez.'),
      l.length ? uno : null,
      l.length ? h('div', { class: 'list' }, ...l.map((t) => lrow({ title: THEMES[t].name, sub: como(t), toggle: { on: soloMias(t), change: (v) => { cambiaMias((m) => { if (v) m[t] = 1; else delete m[t]; }); setTimeout(() => { if (caja.isConnected) pinta(); refresca(); }, 220); } } }))) : null,
      l.length ? h('p', { class: 'note' }, `${resto.length ? `De ${yLos(resto)} no tienes fotos: siguen las de la app. ` : ''}«Las diferencias» necesita imágenes preparadas y no cambia.`) : null,
      cierra('Listo', l.length ? ' ghost' : ' mt')].filter(Boolean));
  };
  pinta(); openSheet(caja);
}

// ---------- Borrar ----------
function borra(ids, fotos, luego) {
  const n = ids.length, que = fotos ? (n === 1 ? 'esta foto' : `${n} fotos`) : (n === 1 ? 'esta canción' : `${n} canciones`);
  const si = boton('Borrar', async () => {
    try { await mio.quita(ids); } catch (e) { hideSheet(); toast('No se ha podido borrar. Prueba otra vez.'); return; }
    hideSheet(); toast(n === 1 ? 'Borrada.' : 'Borradas.', 1800); luego();
  }, ' danger');
  openSheet(h('div', { class: 'in' }, h('h3', {}, `¿Borrar ${que}?`), h('p', { class: 'ex' }, enEste(`Se ${n === 1 ? 'quita' : 'quitan'} de NurIA${pasan() ? ', también en tus otros dispositivos' : ''}. En ${fotos ? 'la galería' : 'el resto'} del móvil no se toca nada.`)), si, cierra('Cancelar', ' ghost mt')));
}

// ---------- La pantalla ----------
export function mioScreen({ layout, appbar, pager, lrow, go, back, icon }) {
  const mas = h('button', { class: 'pillbtn mio-add', type: 'button', html: IC.mas + '<span>Añadir</span>' });
  tap(mas, () => (mio.disponible() ? hojaAnadir() : toast('Este navegador no deja guardar fotos ni canciones. Prueba con la app instalada.', 4500)));
  const w = layout({ bar: appbar({ title: 'Lo mío', sub: pasan() ? 'En todos tus dispositivos' : 'Solo en este dispositivo', back, right: mas }), tab: 'juegos', cls: 'fill settings mio' });
  // Lo que se está añadiendo
  const txt = h('span', {}), raya = h('i'), parar = h('button', { class: 'mio-parar', type: 'button' }, 'Parar');
  const aviso = h('div', { class: 'prep mio-prep', hidden: true }, txt, parar, h('div', { class: 'track' }, raya));
  tap(parar, para);
  w.append(aviso);

  let elegidas = null; // con las fotos: null, o las marcadas para borrar
  let pf = null, pc = null;
  const nums = () => [mio.lasFotos().length, mio.lasCanciones().length];
  const p = pager(w, [['Fotos', (x) => { pf = x; }, ' '], ['Canciones', (x) => { pc = x; }, ' ']], 'mio');
  const chapas = w.querySelectorAll('.segtab small');
  const pie = () => { const b = h('button', { class: 'mio-copia', type: 'button' }, 'Guardar una copia'); tap(b, () => go('ajustes/copia')); return h('p', { class: 'note lnote mio-pie' }, `${peso(mio.pesa())}. `, b); };
  const vacio = (ic, t, s, nota) => h('div', { class: 'card mio-vacio' }, h('span', { class: 'mio-gran', html: ic }), h('h2', {}, t), h('p', {}, s), h('p', { class: 'note' }, nota), boton('Añadir', () => mas.click()));

  // ---- Fotos ----
  const casillas = new Map();
  let rej = null, cab = null, tema = null; // tema: solo las de uno ('' las que no son de ninguno), o null, todas
  const lasDe = () => mio.lasFotos().filter((f) => tema === null || (f.tema || '') === tema).reverse(); // las últimas, primero
  function casilla(f) {
    const b = h('button', { class: 'mio-foto', type: 'button' }, h('img', { src: mio.miniatura(f), alt: '', loading: 'lazy', decoding: 'async' }), h('span', { class: 'mio-nom' }), h('span', { class: 'mio-ck', html: ICON.check }));
    const di = () => { b.querySelector('.mio-nom').textContent = f.nombre; b.setAttribute('aria-label', f.nombre || 'Foto sin nombre'); };
    di(); b.di = di;
    let t = 0, largo = false;
    b.addEventListener('pointerdown', () => { largo = false; clearTimeout(t); t = setTimeout(() => { if (elegidas) return; largo = true; elegidas = new Set([f.id]); pintaCab(); marca(); pop(b, { to: 1.05 }); }, 480); });
    for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => clearTimeout(t));
    tap(b, () => {
      if (largo) { largo = false; return; }
      if (!elegidas) { verFoto(f.id); return; }
      if (!elegidas.delete(f.id)) elegidas.add(f.id);
      pintaCab(); marca();
    }, 60);
    casillas.set(f.id, b); return b;
  }
  const marca = () => { rej.classList.toggle('elige', !!elegidas); for (const [id, b] of casillas) { const on = !!elegidas && elegidas.has(id); b.classList.toggle('on', on); if (elegidas) b.setAttribute('aria-pressed', String(on)); else b.removeAttribute('aria-pressed'); } };
  const corto = (t, f, cls = '') => { const b = h('button', { class: 'mio-corto' + cls, type: 'button' }, t); tap(b, f, 120); return b; };
  function pintaCab() {
    const de = lasDe(), con = de.filter((f) => f.nombre).length;
    if (elegidas) {
      const n = elegidas.size, l = lasDe(), off = n ? '' : ' off', todas = n === l.length;
      cab.replaceChildren(h('b', { 'aria-live': 'polite' }, n ? `${n} ${n === 1 ? 'elegida' : 'elegidas'}` : 'Elige'),
        corto(todas ? 'Ninguna' : 'Todas', () => { elegidas = new Set(todas ? [] : l.map((f) => f.id)); pintaCab(); marca(); }), corto('Tema', () => { if (elegidas.size) { const ids = [...elegidas]; eligeTema(ids.length === 1 ? 'Tema de la foto' : `Tema de ${ids.length} fotos`, null, ids, () => { elegidas = null; todo(); }); } }, off),
        corto('Borrar', () => { if (elegidas.size) borra([...elegidas], true, () => { elegidas = null; todo(); }); }, ' mal' + off), corto('', () => { elegidas = null; pintaCab(); marca(); }, ' mio-x'));
      const x = cab.lastChild; x.innerHTML = ICON.close; x.setAttribute('aria-label', 'Dejar de elegir');
    } else cab.replaceChildren(h('span', {}, con ? `${con === de.length ? 'Todas' : con} con nombre` : 'Toca una para ponerle nombre'), corto('Elegir', () => { elegidas = new Set(); pintaCab(); marca(); }));
  }
  function fotos() {
    const hay = mio.porTema(), temas = TEMAS.filter((t) => hay[t]), nada = !mio.lasFotos().length; if (tema !== null && !(tema ? hay[tema] : temas.length && mio.sueltas().length)) tema = null;
    const l = lasDe();
    casillas.clear();
    if (nada) {
      elegidas = null; rej = null;
      pf.replaceChildren(vacio(IC.galeria, 'Juega con tus fotos', 'Añade las que quieras y saldrán en Parejas, Puzle, Colorear por números y los demás juegos de imágenes.', pasan() ? 'Llegarán, cifradas, a tus otros dispositivos. Nadie más puede verlas.' : 'Se quedan en este dispositivo: no se suben a ningún sitio.'));
      return;
    }
    const suel = mio.sueltas().length, faltan = suel && !tema ? MINIMO - mio.nDistintas(MINIMO) : 0;
    const filtro = temas.length ? h('div', { class: 'mio-fil', role: 'group', 'aria-label': 'Qué fotos se ven' }, ...[[null, 'Todas'], ...(suel ? [['', 'Sin tema']] : []), ...temas.map((t) => [t, THEMES[t].short])].map(([t, n]) => { const b = h('button', { type: 'button', 'aria-pressed': String(t === tema) }, n); tap(b, () => { tema = t; elegidas = null; fotos(); }, 120); return b; })) : null;
    const son = temas.filter(soloMias), sus = h('div', { class: 'list mio-sust' }, lrow({ title: 'Sustituir las de la app', sub: !temas.length ? 'Con tus fotos, en los temas que quieras' : son.length ? `Solo salen las tuyas en ${yLos(son.map((t) => THEMES[t].short))}` : 'Ahora salen mezcladas con las tuyas', value: son.length ? 'Sí' : 'No', onTap: () => hojaTemas(lrow) }));
    cab = h('div', { class: 'mio-cab' }); rej = h('div', { class: 'mio-rej' }, ...l.map(casilla));
    pf.replaceChildren(...[sus, filtro, cab, faltan > 0 ? h('p', { class: 'mio-nota' }, `Ya puedes jugar con ${suel === 1 ? 'ella' : 'ellas'} en Puzle, Colorear y Cuadro deslizante. Con ${faltan === 1 ? 'una foto' : faltan + ' fotos'} más, distintas entre sí, saldrán en todos los juegos de imágenes.`) : null, rej, pie()].filter(Boolean));
    pintaCab(); marca();
  }
  // Una foto: verla, ponerle nombre, jugar con ella o borrarla. Con las flechas se pasa a la siguiente sin cerrar
  function verFoto(id) {
    const l = lasDe(); let k = l.findIndex((f) => f.id === id); if (k < 0) return;
    const im = h('img', { alt: '' }), num = h('span', { class: 'mio-num' });
    const inp = h('input', { class: 'mio-inp', type: 'text', maxlength: '40', placeholder: 'Ponle un nombre', 'aria-label': 'Nombre de la foto', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'next' });
    const guarda = () => { const f = l[k], v = inp.value.trim(); if (v === f.nombre) return; mio.nombra(f.id, { nombre: v }).catch(() => toast('No se ha podido guardar el nombre.')); const c = casillas.get(f.id); if (c) c.di(); if (!elegidas) pintaCab(); };
    const pinta = () => { const f = l[k], it = mio.item(f.id); im.src = it ? it.img : mio.miniatura(f); inp.value = f.nombre; num.textContent = `${k + 1} de ${l.length}`; ant.disabled = k === 0; sig.disabled = k === l.length - 1; elTema.lastChild.textContent = f.tema ? THEMES[f.tema].short : 'Ninguno'; };
    const pasa = (d) => { guarda(); const q = k + d; if (q < 0 || q >= l.length) return; k = q; pinta(); };
    const ant = iconBtn(ICON.back, 'Anterior', () => pasa(-1)), sig = iconBtn(ICON.chev, 'Siguiente', () => pasa(1));
    ant.classList.add('mio-ant'); sig.classList.add('mio-sig');
    const elTema = h('button', { class: 'mio-tema', type: 'button' }, h('small', {}, 'Tema'), h('b', {}));
    tap(elTema, () => { guarda(); const f = l[k]; eligeTema('Tema de la foto', null, [f.id], () => { todo(); verFoto(f.id); }); }, 120);
    inp.addEventListener('input', () => { clearTimeout(inp.t); inp.t = setTimeout(guarda, 500); });
    inp.addEventListener('blur', guarda);
    inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (k < l.length - 1) pasa(1); else { guarda(); inp.blur(); } });
    const jug = h('div', { class: 'mio-jug' }, ...JUEGOS.filter(([g]) => !cerrado(g)).map(([g, t]) => { const b = h('button', { type: 'button' }, h('span', { class: 'gic', html: icon(g) }), t); tap(b, () => { guarda(); hideSheet(); mio.elige(l[k].id); go('juego/' + g); }); return b; }));
    const listo = cierra(); listo.addEventListener('click', guarda, true);
    openSheet(h('div', { class: 'in mio-ver', role: 'dialog', 'aria-label': 'Foto' }, h('div', { class: 'mio-marco' }, im, ant, sig, num), h('div', { class: 'mio-nt' }, inp, elTema),
      h('p', { class: 'mio-con' }, 'Jugar con esta foto'), jug,
      h('div', { class: 'mio-dos' }, boton('Borrar', () => borra([l[k].id], true, todo), ' ghost'), listo)));
    pinta();
  }

  // ---- Canciones ----
  let suena = null;
  const calla = () => { S.stopAll(); if (suena) { suena.classList.remove('on'); suena.querySelector('.ic').innerHTML = IC.play; suena = null; } };
  async function oye(b, clip) {
    if (suena === b) { calla(); return; }
    calla(); S.begin(); suena = b; b.classList.add('on'); b.querySelector('.ic').innerHTML = IC.stop;
    const mal = await S.prepareClips([clip]);
    if (suena !== b) return;
    if (mal.length) { calla(); toast('No se ha podido abrir este trozo.'); return; }
    if (await S.clip(clip) && suena === b) calla();
  }
  const oir = (clip, lab) => { const b = h('button', { class: 'mio-oir', type: 'button', 'aria-label': lab }, h('span', { class: 'ic', html: IC.play })); tap(b, (e) => { e.stopPropagation(); oye(b, clip); }, 150); return b; };
  const trozos = (f) => (f.frag.length === 1 ? 'Un trozo' : `${f.frag.length} trozos`);
  function canciones() {
    calla();
    const l = mio.lasCanciones().slice().reverse();
    if (!l.length) {
      pc.replaceChildren(vacio(IC.archivos, 'Juega con tu música', 'De cada canción se guardan tres trozos cortos, que salen en «Parejas», con sonidos.', 'Tienen que ser archivos de audio, como los mp3. Las de Spotify o YouTube no se pueden añadir.'));
      return;
    }
    const n = mio.nTrozos();
    pc.replaceChildren(h('p', { class: 'mio-nota' }, n < 3 ? 'Salen en «Parejas», con sonidos, mezcladas con la ópera y la zarzuela. Con tres canciones podrás jugar solo con las tuyas.' : 'Salen en «Parejas», con sonidos, mezcladas con la ópera y la zarzuela. Para jugar solo con las tuyas, elige allí «Lo mío».'),
      h('div', { class: 'list mio-lista' }, ...l.map((f) => {
        const r = h('div', { class: 'lrow' }, oir(f.id + '-0', `Escuchar ${f.nombre}`), h('button', { class: 'mio-can', type: 'button' }, h('span', { class: 'lt' }, h('b', {}, f.nombre), h('small', {}, [f.autor, trozos(f)].filter(Boolean).join(' · '))), h('span', { class: 'chev', html: ICON.chev })));
        tap(r.lastChild, () => verCancion(f)); return r;
      })), pie());
  }
  function verCancion(f) {
    calla();
    const campo = (k, ph, lab) => { const i = h('input', { class: 'mio-inp', type: 'text', value: f[k] || '', maxlength: '60', placeholder: ph, 'aria-label': lab, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done' }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); }); return i; };
    const t = campo('nombre', 'Título', 'Título de la canción'), a = campo('autor', 'Quién canta o toca', 'Quién canta o toca');
    const guarda = () => { const v = { nombre: t.value.trim() || f.nombre, autor: a.value.trim() }; if (v.nombre !== f.nombre || v.autor !== (f.autor || '')) mio.nombra(f.id, v).then(canciones).catch(() => toast('No se ha podido guardar.')); };
    t.addEventListener('blur', guarda); a.addEventListener('blur', guarda);
    const listo = cierra(); listo.addEventListener('click', () => { guarda(); calla(); }, true);
    openSheet(h('div', { class: 'in mio-ver', role: 'dialog', 'aria-label': 'Canción' }, h('h3', {}, 'Esta canción'), t, a,
      h('p', { class: 'mio-con' }, f.frag.length === 1 ? 'El trozo que suena en el juego' : 'Los trozos que suenan en el juego'),
      h('div', { class: 'mio-trozos' }, ...f.frag.map((s, i) => { const b = oir(`${f.id}-${i}`, `Escuchar el trozo del minuto ${min(s)}`); b.append(h('span', {}, 'Minuto ' + min(s))); return b; })),
      h('div', { class: 'mio-dos' }, boton('Borrar', () => { calla(); borra([f.id], false, todo); }, ' ghost'), listo)));
  }

  // ---- Al día ----
  let vistas = [-1, -1];
  function todo() {
    const [a, b] = nums(); vistas = [a, b];
    chapas[0].textContent = String(a); chapas[1].textContent = String(b);
    const y = [pf.scrollTop, pc.scrollTop];
    fotos(); canciones(); progreso();
    pf.scrollTop = y[0]; pc.scrollTop = y[1];
  }
  function progreso() {
    aviso.hidden = !cola.activa;
    if (!cola.activa) return;
    txt.textContent = `Preparando ${Math.min(cola.hechas + 1, cola.total)} de ${cola.total}. Puedes seguir usando la app, sin cerrarla.`;
    raya.style.width = (100 * cola.hechas) / Math.max(1, cola.total) + '%';
  }
  // Mientras se añaden, las nuevas van apareciendo sin rehacer la pantalla entera
  const deja = alCambiar((c, fin) => {
    if (!w.isConnected) { deja(); return; }
    progreso();
    const [a, b] = nums();
    if (fin) { todo(); if (fin.canciones && !fin.fotos) p.show(1, true); else if (fin.fotos && !fin.canciones) p.show(0, true); return; }
    if (a === vistas[0] && b === vistas[1]) return;
    if (a !== vistas[0]) { if (rej && !tema) { for (const f of mio.lasFotos().slice(vistas[0])) rej.prepend(casilla(f)); if (elegidas) marca(); } else fotos(); }
    if (b !== vistas[1] && !suena) canciones();
    vistas = [a, b]; chapas[0].textContent = String(a); chapas[1].textContent = String(b);
  });
  // Si llegan o se quitan desde otro dispositivo, también, cuando no se esté mirando, eligiendo ni escuchando ninguna
  let luego = 0; const rehaz = () => { luego = 0; if (!w.isConnected) return; if (elegidas || suena || cola.activa || !document.querySelector('#sheet').hidden) luego = setTimeout(rehaz, 1200); else todo(); };
  const dejaMio = mio.alCambiar(() => { if (!luego) luego = setTimeout(rehaz, 700); });
  refresca = () => { if (w.isConnected) todo(); };
  todo();
  if (!mio.lasFotos().length && mio.lasCanciones().length) p.show(1, false);
  enPantalla = true;
  return () => { enPantalla = false; refresca = () => {}; deja(); dejaMio(); clearTimeout(luego); calla(); };
}
