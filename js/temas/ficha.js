// Lo que añaden las temáticas a la ficha de un edificio del pueblo: qué hay hoy en el campo, los cines, el teatro y el museo, verlo y cambiarlo.
// Lo usa js/pueblo.js. Qué toca cada día está en js/temas/programa.js.
import { aTamano } from './cartelera.js';
import { h, tap, toast, ICON } from '../ui.js';
import { esc } from '../util.js';
import { hayPartido, esDomingo, elige, partido, enJuego, historial, deNuevo, hoy, siguiente, QUE } from './programa.js';
import { abreVisor } from './visor.js';
import { EQUIPOS } from './equipos.js';
import { mia, ponMia, quitaMia, eligeMia, dura } from './mia.js';
import * as MUSICA from '../piano/musica.js';

const BALON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 3v5.2M20.6 9.4l-5 1.4M17.3 19.3L14.200 15M6.700 19.300l3.100-4.300M3.400 9.400l5 1.400"/></svg>';
const GRADA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 20V7l5 0v4.300h5v4.300h5V20zM3 20h18"/><path d="M3 3.500h9"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';
const NOTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9.500 17.500V6.500l9-2v11"/><circle cx="7" cy="17.500" r="2.500"/><circle cx="16" cy="15.500" r="2.500"/></svg>';
const MARCO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="1"/><rect x="6.5" y="7.5" width="11" height="9"/><path d="M7 15l3.2-3.4 2.300 2.200 1.600-1.500L17 14.800"/></svg>';

// raiz: la pantalla del pueblo · vista(): la vista 3D, o null · cierra(): cierra la ficha · abre(k): la vuelve a abrir
// pasea(en): empezar a andar en ese sitio
export function crearFichas({ raiz, vista, cierra, abre, pasea = null }) {
  let tira = null, reloj = 0;
  const boton = (icono, texto, fn, mas = '') => { const b = h('button', { class: `btn ct-boton ${mas}`.trim(), type: 'button', html: `${icono}<span>${texto}</span>` }); tap(b, fn); return b; };
  const linea = (texto, fn) => { const b = h('button', { class: 'btn sec small', type: 'button' }, texto); tap(b, fn); return b; };
  const caja = (sobre, titulo, texto, ...mas) => h('div', { class: 'ct-hoy' }, h('span', { class: 'ct-sobre' }, sobre), h('b', { class: 'ct-titulo' }, titulo), texto ? h('p', {}, texto) : null, ...mas);

  // ---------- el partido ----------
  function acaba() { clearInterval(reloj); reloj = 0; if (tira) tira.remove(); tira = null; raiz.classList.remove('ct-viendo'); }
  // La tira de arriba, con el resultado, mientras la cámara sigue el partido
  function sigueTira() {
    const v = vista(), P = enJuego(); if (!v || v.siguiendo !== 'partido' || !P) return acaba(); const [a, b] = EQUIPOS;
    const min = P.fase === 'descanso' ? 'Descanso' : P.fase === 'final' ? 'Final' : P.amistoso ? 'Pachanga' : `${P.minuto()}′`, k = [min, ...P.goles].join(); if (tira.dataset.k === k) return; tira.dataset.k = k;
    tira.querySelector('.ct-m').innerHTML = P.amistoso ? 'Los chavales del pueblo, un rato de fútbol' : `<i style="background:${a.tinte}"></i>${esc(a.nombre)} <b>${P.goles[0]}</b><em>${min}</em><b>${P.goles[1]}</b> ${esc(b.nombre)}<i style="background:${b.tinte}"></i>`;
  }
  function verPartido() {
    const v = vista(); if (!v || !v.verPartido) return; cierra(); if (!v.verPartido()) return void toast('El partido no se ve desde aquí.'); acaba();
    const x = h('button', { class: 'ct-x', type: 'button', 'aria-label': 'Dejar de seguir el partido', html: ICON.close }); tap(x, () => { acaba(); v.home(); });
    tira = h('div', { class: 'ct-tira', role: 'status' }, h('span', { class: 'ct-m' }), x); raiz.append(tira); raiz.classList.add('ct-viendo'); sigueTira(); reloj = setInterval(sigueTira, 400);
  }
  // A pie y ya sentada, en una butaca de las buenas
  function grada() { const v = vista(), q = v && v.grada(); if (!q) return void toast('No queda sitio en la grada.'); acaba(); cierra(); pasea({ x: q.x, z: q.z, giro: q.giro }); v.sienta(q.sitio); }
  function campo(k) {
    const hay = hayPartido(), v = vista(), P = v && v.andar ? enJuego() || partido() : null, H = historial(), n = H.g + H.e + H.p;
    const van = !P || P.amistoso !== !hay ? '' : P.fase === 'final' ? `Ha terminado ${P.goles[0]} a ${P.goles[1]}. Dentro de un momento empieza otro.` : P.fase === 'descanso' ? `Están en el descanso: ${P.goles[0]} a ${P.goles[1]}.` : `Van ${P.goles[0]} a ${P.goles[1]}, minuto ${P.minuto()}.`;
    const cuenta = n ? `De ${n === 1 ? 'un partido' : `${n} partidos`}, el Guadalcanal ha ganado ${H.g}, ha empatado ${H.e} y ha perdido ${H.p}.` : '';
    const cambia = (si) => { elige('partido', si === esDomingo() ? null : si); deNuevo(); if (v && v.rehazTemas) v.rehazTemas(); abre(k); };
    return [hay ? caja('Hoy, partido', 'Guadalcanal - Betis', [van, cuenta].filter(Boolean).join(' ')) : caja('Hoy no hay partido', 'Juegan los chavales del pueblo', `Los domingos, Guadalcanal - Betis. ${cuenta}`.trim()),
      h('div', { class: 'ct-filas' }, v && v.verPartido ? boton(BALON, hay ? 'Ver el partido' : 'Ver cómo juegan', verPartido) : null, v && v.grada && pasea ? boton(GRADA, 'Ir a la grada', grada) : null, hay ? linea('Hoy, sin partido', () => cambia(false)) : linea('Que haya partido hoy', () => cambia(true)))];
  }

  // ---------- los cines, el teatro y el museo ----------
  const cambiado = () => { const v = vista(); if (v && v.rehazTemas) v.rehazTemas(); };
  const mira = (que, mas) => abreVisor({ que: que === 'verano' ? 'peli' : que, alElegir: (id) => { const m = mia(); if (m && m.id === id) ponMia(que); else elige(que, id); cambiado(); }, ...mas });
  // Una película de este aparato (mia.js)
  let mal = ''; const propia = (que, k, texto) => linea(texto, async () => { const r = await eligeMia(); if (!r) return; mal = r.mal || ''; if (r.peli) { ponMia(que); cambiado(); } abre(k); });
  function sitio(k, o) {
    const que = QUE[o.b], x = hoy(que), otra = (texto) => linea(texto, () => { elige(que, siguiente(que).id); cambiado(); abre(k); }), ve = (mas) => () => mira(que, { alCerrar: () => abre(k), ...mas });
    if (que === 'expo') return [caja('En las salas', x.titulo, `${x.texto} ${aTamano(x)}`), h('div', { class: 'ct-filas' }, boton(MARCO, 'Ver los cuadros', ve({ expo: x })), otra('Otra exposición'))];
    if (que === 'funcion') return [caja(`Hoy se representa · ${x.gen}`, x.titulo, `De ${x.de}. ${x.texto}`), h('div', { class: 'ct-filas' }, boton(PLAY, 'Ver la función', ve({ id: x.id })), otra('Otra obra'))];
    const no = mal ? h('p', { class: 'ct-mal', role: 'alert' }, mal) : null; mal = '';
    if (x.propia) return [caja('Sesión especial', x.titulo, `${x.dur ? `Dura ${dura(x.dur)}. ` : ''}Se abre desde este dispositivo y no sale de él. ${que === 'verano' ? 'De noche se ve también en la pantalla grande.' : vista() ? 'Se ve aquí, o en la pantalla grande si entras.' : ''}`.trim(), no), h('div', { class: 'ct-filas' }, boton(PLAY, x.t > 30 ? 'Seguir viéndola' : 'Ver la película', ve({ id: x.id })), propia(que, k, 'Elegir otra mía'), linea('Volver a la cartelera', () => { quitaMia(que); cambiado(); abre(k); }))];
    return [caja(que === 'verano' ? 'Esta noche, al aire libre' : 'Hoy echan', `${x.titulo} (${x.anyo})`, `De ${x.de}. ${x.texto}`, no), h('div', { class: 'ct-filas' }, boton(PLAY, 'Ver la película', ve({ id: x.id })), otra('Otra película'), propia(que, k, 'Poner una mía'))];
  }

  // ---------- el piano bar ----------
  function pianobar(k) {
    const { pieza, suena } = MUSICA.estado(), elige = async () => { const { abreMusica } = await import('../piano/panel.js'); abreMusica({ alCerrar: () => abre(k) }); };
    return [caja(suena ? 'Está sonando' : 'Al piano', pieza ? pieza.titulo : 'La música que tú quieras', `${pieza && pieza.autor ? `${/^(de|del) /i.test(pieza.autor) ? '' : 'De '}${pieza.autor}. ` : ''}Elige una canción o una lista: las de la casa o las tuyas.`), h('div', { class: 'ct-filas' }, boton(NOTA, 'Elegir la música', elige))];
  }

  const DE = { pianobar, futbol: campo, cine: sitio, cineverano: sitio, teatro: sitio, museo: sitio };
  return {
    // o: el edificio · k: cuál es. Devuelve lo que se pone en su ficha, o nada
    de(o, k) { return DE[o.b] ? DE[o.b](k, o) : []; },
    grada, suelta: acaba,
  };
}
