// El curso por fuera: la pestaña «Aprender», con sus seis etapas; la pestaña «Practicar»; y lo que se dice al acabar una lección
import { h, tap, openSheet, hideSheet, ICON } from '../ui.js';
import { LECCIONES, ETAPAS, deEtapa, leccion } from './lecciones.js';
import { AREAS, area, nivelDe, ponNivel, tanda, valora, repaso } from './practica.js';
import { clase } from './clase.js';
import { lo, pon } from './almacen.js';
import { alcance, dePractica } from './alcance.js';
import { marca, aviso, pide, antesDe } from './medida.js';
import { confetti } from '../anim.js';

const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 300);
const minus = (t) => (/^Bach/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const etapaDe = (l) => ETAPAS.findIndex((e) => e.bloques.some(([b]) => b === l.b));
let abierta = null; // la etapa desplegada, mientras no se cierre la app

// La lección que toca: la primera sin hacer
const toca = (hechas) => LECCIONES.find((l) => !hechas[l.id]);
export function aprender(pg, { go, partituras }) {
  const hechas = lo().lec, sig = toca(hechas), n = LECCIONES.filter((l) => hechas[l.id]).length, rep = repaso(hechas), e = sig ? etapaDe(sig) : ETAPAS.length - 1, suyas = deEtapa(e);
  const donde = `Etapa ${e + 1} de ${ETAPAS.length} · ${ETAPAS[e].n}`;
  pg.append(h('section', { class: 'sol-hero' }, h('p', { class: 'sol-donde' }, donde), h('h2', {}, !sig ? 'Curso terminado' : n ? sig.n : 'Empezar desde cero'), h('p', {}, !sig ? 'Ya lees sola. Practica cuando quieras, o abre una partitura.' : n ? `${sig.d}.` : `${sig.n}: ${minus(sig.d)}.`),
    h('div', { class: 'dots', role: 'img', 'aria-label': `${suyas.filter((l) => hechas[l.id]).length} de ${suyas.length} lecciones de esta etapa` }, ...suyas.map((l) => h('i', { class: hechas[l.id] ? 'on' : '' }))),
    h('div', { class: 'row' }, boton(sig ? (n ? 'Seguir' : 'Empezar') : 'Ir a las partituras', () => (sig ? go('solfeo/leccion/' + sig.id) : partituras())), rep ? boton('Repasar notas', () => go('solfeo/leccion/repaso'), 'claro') : null)));
  const caja = h('div', { class: 'sol-etapas' }); if (abierta == null) abierta = e;
  const pinta = () => caja.replaceChildren(...ETAPAS.map((et, i) => {
    const l = deEtapa(i), k = l.filter((x) => hechas[x.id]).length, si = i === abierta, todo = k === l.length;
    const cab = tap(h('button', { class: 'sol-etapa' + (todo ? ' ok' : ''), type: 'button', 'aria-expanded': String(si) }, h('span', { class: 'sol-num', html: todo ? ICON.check : String(i + 1) }), h('span', { class: 'lt' }, h('b', {}, et.n), h('small', {}, si ? et.d : `${k ? `${k} de ${l.length}` : `${l.length} lecciones`} · ${minus(et.d)}`)), h('span', { class: 'chev', html: ICON.chev })), () => { abierta = si ? -1 : i; pinta(); if (!si) caja.children[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    return h('section', { class: 'sol-tramo' + (si ? ' ab' : '') }, cab, si ? h('div', { class: 'sol-dentro' }, ...et.bloques.flatMap(([b, nom]) => [h('h3', { class: 'lhead' }, nom), h('div', { class: 'list' }, ...l.filter((x) => x.b === b).map((x) => fila(x)))])) : null);
  }));
  const fila = (x) => { const ok = !!hechas[x.id]; return tap(h('button', { class: 'lrow nav sol-lec' + (ok ? ' ok' : x === sig ? ' sig' : ''), type: 'button' }, h('span', { class: 'sol-num', html: ok ? ICON.check : String(LECCIONES.indexOf(x) + 1) }), h('span', { class: 'lt' }, h('b', {}, x.n), h('small', {}, x.d)), ok ? h('span', { class: 'sr' }, 'Hecha') : null, h('span', { class: 'chev', html: ICON.chev })), () => go('solfeo/leccion/' + x.id)); };
  pinta(); pg.append(caja);
}

// ---------------- Practicar ----------------
const dib = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONOS = {
  notas: dib('<path d="M3 7h18M3 12h18M3 17h18" opacity=".45"/><ellipse cx="9" cy="14.5" rx="2.7" ry="2" fill="currentColor"/><path d="M11.7 14.2V5"/>'),
  cantar: dib('<rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
  ritmo: dib('<path d="M8.5 4h7l3 16h-13z"/><path d="M12 15l5-9M7.5 15h9"/>'),
  oido: dib('<path d="M7 9.5a5.2 5.2 0 1 1 10 2c-.8 1.7-2.6 2.3-3 4.3-.4 2.2-1.6 4.2-3.8 4.2A3 3 0 0 1 7.4 17"/><path d="M10 10a2.2 2.2 0 1 1 3.8 1.5c-.6.6-1.3.9-1.5 1.9"/>'),
  dictado: dib('<path d="M4 20h16"/><path d="M14.5 5.5l3.5 3.5L9.5 17.5 5 18.5l1-4.5z"/>'),
  seguir: dib('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>'),
};
const COLOR = { notas: '', cantar: 'gold', ritmo: 'night', oido: 'plum', dictado: '', seguir: 'gold' };
export function practicar(pg, { go }) {
  const filas = h('div', { class: 'list' }, ...AREAS.map((a) => tap(h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'lic ' + COLOR[a.id], html: ICONOS[a.id] }), h('span', { class: 'lt' }, h('span', { class: 'sol-tit' }, h('b', {}, a.n), marca(dePractica(a.id), nivelDe(a.id))), h('small', {}, `Nivel ${nivelDe(a.id)} · ${minus(a.niveles[nivelDe(a.id) - 1][0])}`)), h('span', { class: 'chev', html: ICON.chev })), () => elige(a, go))));
  // Sin nada a la medida todavía, se dice con qué lección empieza a haberlo
  const hay = AREAS.some((a) => alcance(dePractica(a.id))), primera = Math.min(...AREAS.map((a) => pide(dePractica(a.id), 1)));
  pg.append(h('section', { class: 'card sol-sube' }, h('b', {}, 'Un poco cada día'), h('p', {}, hay ? 'Ejercicios nuevos cada vez, con melodías recién inventadas y frases de los corales de Bach. El nivel sube solo si va saliendo bien, hasta donde llegan tus lecciones.' : `Ejercicios nuevos cada vez, para afianzar lo que se ve en «Aprender». Lo mejor es empezar por ahí: con la lección ${primera} ya habrá alguno a tu medida.`), boton('Un poco de todo', () => go('solfeo/practica/mezcla'))),
    h('h3', { class: 'lhead' }, 'O lo que más te apetezca'), filas);
}
function elige(a, go) {
  let n = nivelDe(a.id); const clave = dePractica(a.id), num = h('b'), que = h('p', { class: 'ex' }), dice = h('div', { class: 'sol-medc', 'aria-live': 'polite' }), puntos = h('div', { class: 'sol-niv', 'aria-hidden': 'true' }, ...a.niveles.map((x, i) => h('i', { class: i < alcance(clave) ? '' : 'mas' })));
  const ir = (r) => { hideSheet(); go(r); }, empieza = boton('Empezar', () => { ponNivel(a.id, n); hideSheet(); go('solfeo/practica/' + a.id); });
  const menos = tap(h('button', { class: 'btn sec', type: 'button', 'aria-label': 'Bajar de nivel' }, '−'), () => pon1(n - 1), 60), mas = tap(h('button', { class: 'btn sec', type: 'button', 'aria-label': 'Subir de nivel' }, '+'), () => pon1(n + 1), 60);
  const pon1 = (x) => { n = Math.max(1, Math.min(a.niveles.length, x)); num.textContent = `Nivel ${n}`; que.textContent = `${a.niveles[n - 1][0]}.`; [...puntos.children].forEach((p, i) => p.classList.toggle('on', i < n)); menos.disabled = n === 1; mas.disabled = n === a.niveles.length; dice.replaceChildren(aviso(clave, n, ir)); empieza.textContent = pide(clave, n) ? 'Empezar igualmente' : 'Empezar'; };
  pon1(n);
  openSheet(h('div', { class: 'in sol-elige' }, h('h3', {}, a.n), h('p', { class: 'at-con' }, `${a.d}.`), h('div', { class: 'sol-selec' }, menos, h('div', { 'aria-live': 'polite' }, num, puntos), mas), que, dice, empieza, tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Ahora no'), hideSheet)));
}

// ---------------- Una lección, un repaso o una tanda de práctica ----------------
export const suelta = (que, id) => (que === 'practica' ? tanda(id) : id === 'repaso' ? repaso(lo().lec) : leccion(id));
export function deClase(l, ctx) {
  const { go } = ctx, volver = () => go('solfeo'), sello = (t, x) => h('div', { class: 'sol-fin' }, h('span', { class: 'sol-sello', html: ICON.check }), h('h2', {}, t), h('p', { class: 'sol-x' }, x));
  return clase(ctx, l, { salir: volver, fin: (r, pinta, { boton: b, pie }) => {
    const van = r.de ? `Has acertado ${r.bien} de ${r.de} a la primera. ` : '', aire = h('div', { class: 'grow' });
    if (l.id === 'repaso') { pinta(sello('Repaso hecho', van), aire, pie(b('Terminar', volver))); return; }
    if (l.id === 'practica') {
      const v = l.area === 'mezcla' ? 0 : valora(l, r), c = v === 'espera' ? 0 : v, a = area(l.area), n = l.nivel + c;
      const x = v === 'espera' ? `Este nivel ya te sale. Para el ${n + 1} (${minus(a.niveles[n][0])}), ${antesDe(dePractica(a.id), n + 1)}.` : c > 0 ? `Pasas al nivel ${n}: ${minus(a.niveles[n - 1][0])}.${pide(dePractica(a.id), n) ? ' Va por delante de tus lecciones.' : ''}` : c < 0 ? `La próxima, un nivel menos, para coger confianza: ${minus(a.niveles[n - 1][0])}.` : a && l.nivel === a.niveles.length && r.bien >= r.de * 0.85 ? 'Es el nivel más alto.' : '';
      pinta(sello(c > 0 ? 'Subes de nivel' : 'Práctica hecha', van + x), aire, pie(b('Otra tanda', () => go(`solfeo/practica/${l.area}`)), b('Dejarlo por hoy', volver, 'ghost'))); if (c > 0) confetti(24); return;
    }
    const nueva = !lo().lec[l.id]; pon({ lec: { ...lo().lec, [l.id]: Math.max(1, lo().lec[l.id] || 0, Math.round(100 * r.bien / Math.max(1, r.de))) } });
    const hechas = lo().lec, i = LECCIONES.indexOf(l), sig = LECCIONES.slice(i + 1).find((x) => !hechas[x.id]) || LECCIONES[i + 1] || toca(hechas), e = etapaDe(l), fin = nueva && deEtapa(e).every((x) => hechas[x.id]), todo = !toca(hechas); abierta = null;
    pinta(sello(todo ? 'Has terminado el curso' : fin ? `Etapa ${e + 1}, terminada` : 'Lección hecha', `${van}${fin && !todo ? `«${ETAPAS[e].n}» ya es tuya. ` : ''}${l.obra ? 'Ahora, esa misma obra entera, con las cuatro voces.' : todo ? 'Ya lees sola.' : sig ? `La siguiente es «${sig.n}».` : ''}`), aire,
      pie(l.obra ? b('Abrir la partitura', () => go('solfeo/obra/' + l.obra)) : null, sig && !(todo && fin) ? b('Siguiente lección', () => go('solfeo/leccion/' + sig.id), l.obra ? 'sec' : '') : null, b('Dejarlo por hoy', volver, 'ghost')));
    if (nueva) confetti(fin ? 60 : 30);
  } });
}
