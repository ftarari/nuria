// Cómo va en la Sala de música: la pestaña «Música» de Progreso y «Cómo vas», dentro de la Sala. Son la misma página. Qué se ha hecho y con qué
// acierto, en qué lección o nivel se está y por qué, lo que mejor sale y lo que más cuesta. Las cuentas las lleva cuenta.js
import { h, tap, ICON } from '../ui.js';
import { get } from '../store.js';
import { LECCIONES } from './lecciones.js';
import { lo } from './almacen.js';
import { AREAS, llevado, claveDe, nombreDe } from './practica.js';
import { alcance } from './alcance.js';
import { antesDe, pide } from './medida.js';
import { HABILES, marcha } from './cuenta.js';
import { toca, ruta, numero, dominadas, estado, flojas, pendientes, repaso, basta, ejercicios, total } from './camino.js';
import { porque, tablaNiveles } from '../porque.js';

const sec = (t) => h('h3', { class: 'section' }, t), kpi = (v, l) => h('div', { class: 'kpi' }, h('b', {}, String(v)), h('span', {}, l));
const pct = (b, q) => (q ? `${Math.round(100 * b / q)} %` : '—'), barra = (v) => h('span', { class: 'pg-m' }, h('i', { style: { width: `${Math.round(100 * v)}%` } }));
const plural = (n, a, b) => `${n.toLocaleString('es-ES')} ${n === 1 ? a : b}`, minus = (t) => (/^Bach/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const rato = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`; };
const cuando = (ms) => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');

// Todo lo de los días, junto: { clave: { n, b, q, t, hb, lv } }
function juntaDias() {
  const T = {}; for (const D of Object.values(get('dias', {}) || {})) for (const [k, x] of Object.entries((D && D.mu) || {})) {
    const t = T[k] ||= { n: 0, b: 0, q: 0, t: 0, hb: {}, lv: {} }; for (const y of ['n', 'b', 'q', 't']) t[y] += x[y] || 0;
    for (const y of ['hb', 'lv']) for (const [z, v] of Object.entries(x[y] || {})) { const o = t[y][z] ||= v.map(() => 0); v.forEach((w, i) => { o[i] += w; }); }
  }
  return T;
}
// Una línea que se despliega
const plega = (cab, hace, abierta = false) => { const d = h('details', { class: 'sol-pl' }, h('summary', {}, cab, h('span', { class: 'chev', html: ICON.chev }))), pon = () => { if (!d.dataset.ya) { d.dataset.ya = 1; d.append(h('div', { class: 'sol-pl-d' }, ...[].concat(hace()).filter(Boolean))); } }; if (abierta) { d.open = true; pon(); } d.addEventListener('toggle', () => { if (d.open) pon(); }); return d; };

export function musica(pg, { go }) {
  const s = lo(), T = juntaDias(), cuentan = Object.entries(T).filter(([k]) => k !== 'leccion'), B = cuentan.reduce((a, [, x]) => a + x.b, 0), Q = cuentan.reduce((a, [, x]) => a + x.q, 0), ms = Object.values(T).reduce((a, x) => a + x.t, 0), sig = toca(s), hechas = dominadas(s), ir = (r) => () => go(r);
  const boton = (t, r, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), ir(r), 300);
  if (!Object.keys(T).length && !hechas.length) { pg.append(h('div', { class: 'card' }, h('b', {}, 'Todavía no hay nada que contar'), h('p', { class: 'muted', style: { margin: '4px 0 14px' } }, 'Aquí verás qué lecciones dominas, en qué nivel estás en cada ejercicio y por qué, y lo que mejor se te da.'), boton('Ir a la primera lección', ruta(sig)))); return; }
  pg.append(h('div', { class: 'kpis small sol-k' }, kpi(`${hechas.length} de ${LECCIONES.length}`, 'lecciones dominadas'), kpi(Q.toLocaleString('es-ES'), Q === 1 ? 'ejercicio' : 'ejercicios'), kpi(pct(B, Q), 'de acierto'), kpi(rato(ms), 'de música')));

  // Dónde está en el curso, y por qué ahí
  pg.append(sec('Dónde estás'));
  if (!sig) pg.append(h('div', { class: 'card' }, h('b', {}, 'Curso terminado'), h('p', { class: 'note' }, 'Dominas las 69 lecciones. Los repasos y la práctica siguen ahí.')));
  else {
    const van = (s.his || []).filter((x) => x[1] === sig.id).slice(-6), hacen = sig.repaso ? [basta(12), 12] : ((n) => [basta(n), n])(total(ejercicios(sig).pasos)), visto = sig.repaso || (s.vis || {})[sig.id];
    pg.append(h('div', { class: 'card' }, h('b', {}, sig.repaso ? sig.n : `Lección ${numero(sig)}: ${minus(sig.n)}`),
      h('p', { class: 'note' }, !visto ? 'Falta ver la explicación y hacer sus ejercicios.' : van.length ? `Para pasar hacen falta ${hacen[0]} de ${hacen[1]} bien. ${van.length === 1 ? 'El intento que llevas' : `Los ${van.length} últimos intentos`}:` : `${sig.repaso ? 'Falta hacer el repaso' : 'Faltan los ejercicios'}: con ${hacen[0]} de ${hacen[1]} bien, pasas.`),
      van.length ? h('ol', { class: 'sol-int' }, ...van.map(([t, , a]) => h('li', {}, h('span', {}, cuando(t)), barra(a / 100), h('b', {}, `${a} %`)))) : null, boton(sig.repaso ? 'Hacer el repaso' : visto ? 'Hacer los ejercicios' : 'Ir a la lección', ruta(sig, s), 'sec mt')));
  }

  // Lo que mejor sale: de más a menos
  const hb = {}; for (const [, x] of cuentan) for (const [k, [b, q]] of Object.entries(x.hb)) { const o = hb[k] ||= [0, 0]; o[0] += b; o[1] += q; }
  const hs = Object.entries(hb).filter(([k, [, q]]) => HABILES[k] && q >= 3).sort(([, x], [, y]) => marcha(y) - marcha(x));
  if (hs.length > 1) pg.append(sec('Qué se te da mejor'), h('div', { class: 'card' }, h('div', { class: 'pg-tab sol-h' }, ...hs.flatMap(([k, [b, q]]) => [h('span', {}, HABILES[k]), barra(b / q), h('b', { class: 'r' }, pct(b, q)), h('span', { class: 'r muted' }, plural(q, 'vez', 'veces'))]))), h('p', { class: 'note pg-note' }, 'De lo que mejor te sale a lo que más te cuesta. En los repasos sale un poco más lo que peor va últimamente.'));

  // La práctica: el nivel de cada clase y de dónde sale
  const areas = AREAS.filter((a) => llevado(a.id).h.length || T[claveDe(a.id)]);
  if (areas.length) pg.append(sec('Tus niveles en «Practicar»'), h('div', { class: 'list' }, ...areas.map((a) => {
    const e = llevado(a.id), x = T[claveDe(a.id)] || { n: 0, b: 0, q: 0, t: 0, lv: {} }, tope = Math.max(1, alcance(claveDe(a.id)));
    return plega(h('span', { class: 'pg-mid' }, h('span', { class: 'pg-h' }, h('b', {}, a.n), h('span', { class: 'pg-v' }, `Nivel ${e.n}`)), barra(e.n / 50), h('small', {}, `${plural(x.n, 'tanda', 'tandas')} · ${pct(x.b, x.q)} de acierto`)), () => [
      porque(e, { tope, extra: h('p', {}, `En este nivel: ${minus(nombreDe(a, e.n))}.${e.n >= tope && e.n < 50 && pide(claveDe(a.id), e.n + 1) ? ` Has llegado hasta donde llegan tus lecciones: para el ${e.n + 1}, ${antesDe(claveDe(a.id), e.n + 1)}.` : ''}`) }),
      ...(Object.keys(x.lv).length ? [h('h4', {}, 'Nivel a nivel'), tablaNiveles(x.lv, 'Tandas')] : []), boton('Practicar', 'solfeo/practica/' + a.id, 'sec small mt')]);
  })));

  // Las lecciones: primero las que se resisten o hace mucho que no se ven
  const his = s.his || [], de = (id) => his.filter((x) => x[1] === id), malas = flojas(s), toca1 = pendientes(s).filter((l) => !malas.includes(l) && estado(l.id, s).dias != null), fila = (l) => {
    const n = de(l.id).length, e = estado(l.id, s); return tap(h('button', { class: 'pg-row', type: 'button' }, h('span', { class: 'sol-num' }, String(numero(l))), h('span', { class: 'pg-mid' }, h('span', { class: 'pg-h' }, h('b', {}, l.n), h('span', { class: 'pg-v' }, `${s.lec[l.id]} %`)), h('small', {}, [n > 1 ? `a la ${['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta'][Math.min(5, primera(l.id))] || 'primera'}` : n ? 'a la primera' : '', malas.includes(l) ? 'se resiste en los repasos' : e.dias == null ? '' : e.dias ? `vista hace ${plural(e.dias, 'día', 'días')}` : 'vista hoy'].filter(Boolean).join(' · ')))), ir(`solfeo/leccion/${l.id}`));
  }, primera = (id) => { const i = de(id).findIndex((x) => x[3]); return i < 0 ? 1 : i + 1; };
  if (hechas.length) {
    pg.append(sec('Lecciones que dominas')); if (malas.length) pg.append(h('p', { class: 'sol-sub' }, 'Conviene repasarlas'), h('div', { class: 'list' }, ...malas.slice(0, 4).map(fila)));
    const resto = hechas.filter((l) => !malas.slice(0, 4).includes(l)).reverse(); if (resto.length) pg.append(h('div', { class: 'list' + (malas.length ? ' mt' : '') }, ...resto.slice(0, 3).map(fila), ...(resto.length > 3 ? [plega(h('span', { class: 'pg-mid' }, h('b', {}, `Las otras ${resto.length - 3}`)), () => resto.slice(3).map(fila))] : [])));
  }

  // Los repasos: los hechos, y por dónde iría el próximo
  const rep = his.filter((x) => x[1] === 'repaso' || repaso(x[1]));
  if (rep.length || hechas.length >= 3) {
    const insiste = malas.slice(0, 2), t = T.repaso;
    pg.append(sec('Repasos'), h('div', { class: 'card' }, h('p', { class: 'note', style: { margin: 0 } }, rep.length ? `${plural(t ? t.n : rep.length, 'hecho', 'hechos')}${t ? `, con un ${pct(t.b, t.q)} de acierto` : ''}.` : 'Todavía no has hecho ninguno.', ` El próximo ${insiste.length ? `insistirá en ${insiste.map((l) => `«${l.n}»`).join(' y ')}, que es lo que más se resiste` : toca1.length ? `traerá sobre todo lo que hace más tiempo que no ves, como «${toca1[0].n}»` : 'traerá un poco de todo lo que dominas'}.`), hechas.length >= 3 ? boton('Hacer un repaso', 'solfeo/repaso', 'sec small mt') : null));
  }
}
