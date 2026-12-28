// El altavoz: un botón en la cabecera de las pantallas, también en mitad de una partida, y entre los del pueblo y los de la casa.
// Abre un panel pequeño para poner y quitar la música y los efectos sin salir de donde se está. Lo demás del sonido (la pieza que
// suena, las fichas aparte, quitarlo todo) sigue en Ajustes → Sonido (js/ajustes-sonido.js), y son los mismos ajustes.
//   ponAltavoz(barra)      lo mete en una cabecera, el primero de los botones de la derecha
//   altavozBtn(clase)      el botón suelto. pueblo: dentro del pueblo, donde en vez de la música están sus propios sonidos
//   cierraAltavoz()        cierra el panel, si está abierto
//   alVolverElSonido(f)    f se llama al cerrar el panel si estaba quitado todo el sonido y ya no: vuelven los juegos de música
// No usa la hoja de ui.js, para no llevarse por delante el resultado de un reto. Mientras está abierto se paran el reloj y los
// turnos, como con una hoja (tapada(), en ui.js).
import { h, tap } from './ui.js';
import { get, set, settings, saveSettings } from './store.js';
import * as musica from './musica-fondo.js';
import { efecto } from './efectos.js';
import { enJuegoDeMusica } from './sonido.js';
import { VOLUMENES as DEL_PUEBLO, volumen, ponVolumen, avisaVolumen } from './ambiente-volumen.js';

const dibujo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${d}</svg>`;
const SUENA = dibujo('<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'), CALLA = dibujo('<path d="M16 9.6l4.8 4.8M20.8 9.6L16 14.4"/>');

let abierto = null, vuelve = () => {};
export const alVolverElSonido = (f) => { vuelve = f; };
export const cierraAltavoz = () => { if (abierto) abierto.cierra(); };

// Lo que está puesto ahora. «Efectos» son los de los aciertos y los golpecitos de las fichas, que en Ajustes van por separado
const hay = () => { const s = settings(), on = s.sound !== false; return { musica: on && s.musica, efectos: on && (s.efectos || s.fichas), pueblo: on && volumen() > 0 }; };
// Quitar los efectos recuerda si solo estaba uno de los dos, para volver a ponerlos igual
const sinEfectos = (s) => { if (s.efectos === s.fichas) delete s.unEfecto; else s.unEfecto = s.efectos ? 'efectos' : 'fichas'; s.efectos = s.fichas = false; };
function pon(que, si) {
  const s = settings();
  if (s.sound === false) { s.sound = true; s.musica = false; sinEfectos(s); } // estaba todo quitado: vuelve solo lo que se ha tocado
  if (que === 'musica') s.musica = si;
  else if (que === 'efectos') { if (si) { s.efectos = s.unEfecto !== 'fichas'; s.fichas = s.unEfecto !== 'efectos'; } else sinEfectos(s); }
  saveSettings(s);
  if (que === 'pueblo') { if (!si) set('puebloSonidoAntes', volumen()); ponVolumen(si ? get('puebloSonidoAntes', 0) || 2 : 0); } else avisaVolumen();
  musica.ajusta(); if (que === 'efectos' && si) efecto('bien');
}

// ---------- El botón ----------
const pinta = (b) => { const q = hay(), si = (b.dataset.en === 'pueblo' ? q.pueblo : q.musica) || q.efectos; b.innerHTML = si ? SUENA : CALLA; b.classList.toggle('mudo', !si); };
export function altavozBtn(cls = 'iconbtn', pueblo = false) {
  const b = h('button', { class: cls + ' sonbtn', type: 'button', 'aria-label': pueblo ? 'Sonido' : 'Música y efectos', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-en': pueblo ? 'pueblo' : null });
  pinta(b); tap(b, () => (abierto ? cierraAltavoz() : abre(b, pueblo)), 200);
  return b;
}
export function ponAltavoz(bar) { const t = bar.querySelector('.bt,.grow'); if (t) t.after(altavozBtn()); }

// ---------- El panel ----------
function abre(boton, pueblo) {
  const callado = settings().sound === false, panel = h('div', { class: 'son-panel', role: 'dialog', 'aria-label': pueblo ? 'Sonido' : 'Música y efectos' }), velo = h('div', { class: 'son-velo' }, panel);
  const fila = (que, titulo, sub, si) => {
    const r = h('button', { class: 'lrow', type: 'button', role: 'switch', 'aria-checked': String(!!si), 'data-que': que }, h('span', { class: 'lt' }, h('b', {}, titulo), h('small', {}, sub)), h('span', { class: 'switch' }, h('i')));
    tap(r, () => { pon(que, !si); dibuja(que); }, 200); return r;
  };
  const volumenes = (l, va, f) => h('div', { class: 'seg son-seg', role: 'group', 'aria-label': 'Volumen' }, ...l.map(([v, n]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === va) }, n); tap(b, () => { f(v); dibuja('volumen'); }, 80); return b; }));
  const deMusica = () => {
    const q = musica.queSuena();
    return q.motivo || enJuegoDeMusica() ? 'Ahora calla, para que se oiga lo demás' : q.suena ? `Suena ${q.pieza.titulo}` : q.sinRed && hay().musica ? 'Sonará cuando haya conexión' : 'Tranquila, de fondo';
  };
  function dibuja(foco) {
    const s = settings(), q = hay();
    panel.replaceChildren(...[h('div', { class: 'list' }, ...(pueblo
      ? [fila('pueblo', 'Sonidos del pueblo', 'El río, los pájaros y los vecinos', q.pueblo), q.pueblo ? volumenes(DEL_PUEBLO.slice(1), volumen(), ponVolumen) : null]
      : [fila('musica', 'Música', deMusica(), q.musica), q.musica ? volumenes(musica.VOLUMENES, s.musicaVol, (v) => { const x = settings(); x.musicaVol = v; saveSettings(x); musica.ajusta(); }) : null]),
    fila('efectos', 'Efectos', enJuegoDeMusica() ? 'Callan mientras dura este juego' : pueblo ? 'Al construir y al ganar monedas' : 'Al acertar, al mover ficha y al acabar', q.efectos)), pueblo ? h('p', { class: 'note' }, 'La música de fondo calla en el pueblo.') : null].filter(Boolean));
    document.querySelectorAll('.sonbtn').forEach(pinta); coloca();
    panel.querySelector(foco === 'volumen' ? '.son-seg [aria-pressed=true]' : foco ? `[data-que=${foco}]` : '.lrow').focus({ preventScroll: true });
  }
  // Debajo del botón; en el pueblo y en la casa, a su izquierda, porque ahí los botones van en columna
  function coloca() {
    const r = boton.getBoundingClientRect(), W = innerWidth, H = innerHeight, lado = !!boton.closest('.pv'), der = lado ? W - r.left + 8 : Math.max(10, W - r.right - 6);
    const ancho = Math.min(326, W - 20, lado ? W - der - 10 : W);
    panel.style.width = ancho + 'px'; panel.style.right = Math.min(der, W - ancho - 10) + 'px'; panel.style.top = Math.max(8, Math.min(lado ? r.top : r.bottom + 8, H - panel.offsetHeight - 10)) + 'px';
  }
  let gesto = null;
  const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(); } };
  const deja = musica.alCambiar(() => { const m = panel.querySelector('[data-que=musica] small'); if (m) m.textContent = deMusica(); });
  function cierra() {
    if (!abierto) return; abierto = null; const dentro = velo.contains(document.activeElement);
    deja(); velo.remove(); removeEventListener('resize', coloca); document.removeEventListener('keydown', tecla, true); if (gesto) { const g = gesto; gesto = null; g.destroy(); }
    boton.setAttribute('aria-expanded', 'false'); if (dentro && boton.isConnected) boton.focus({ preventScroll: true });
    if (callado && settings().sound !== false) vuelve();
  }
  velo.addEventListener('click', (e) => { if (e.target === velo) cierra(); });
  set('musicaDicho', 1); abierto = { cierra }; document.body.append(velo); dibuja(); boton.setAttribute('aria-expanded', 'true');
  addEventListener('resize', coloca); document.addEventListener('keydown', tecla, true);
  if (window.CloseWatcher) try { gesto = new CloseWatcher(); gesto.onclose = () => { gesto = null; cierra(); }; } catch (e) { gesto = null; } // «Atrás» cierra el panel y nada más
}
