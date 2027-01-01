// El curso por fuera: la pestaña «Aprender», con sus seis etapas; la pestaña «Practicar»; y cómo se pasa de una cosa a otra.
// Una lección son dos partes: la explicación, con la app llevando de la mano, y sus ejercicios, que son los que dicen si se domina. Sin eso no
// se abre lo siguiente. Qué toca, qué está abierto y qué entra en los repasos lo dice camino.js; las cuentas, cuenta.js
import { h, tap, openSheet, hideSheet, ICON } from '../ui.js';
import { LECCIONES, ETAPAS, deEtapa, leccion } from './lecciones.js';
import { AREAS, area, nivelDe, tanda, valora, nombreDe, claveDe } from './practica.js';
import { clase } from './clase.js';
import { lo } from './almacen.js';
import { alcance } from './alcance.js';
import { marca, aviso, pide, antesDe } from './medida.js';
import { apunta, apuntaLecciones, apuntaIntento, intentos, HABILES } from './cuenta.js';
import { CAMINO, toca, abierto, hecho, ruta, numero, vista, domina, ejercicios, total, basta, pasa, repaso, deCamino, suelto, dominadas, pendientes, flojas } from './camino.js';
import { nombre } from './pauta.js';
import { tras } from '../porque.js';
import { confetti } from '../anim.js';

const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 300);
const minus = (t) => (/^Bach/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const lista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
const comillas = (l) => lista(l.map((x) => `«${x.n}»`));
const etapaDe = (x) => { const l = x.repaso ? leccion(x.tras) : x; return ETAPAS.findIndex((e) => e.bloques.some(([b]) => b === l.b)); };
const CANDADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
const VUELTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.5 3.5v4h-4"/></svg>';
let abierta = null; // la etapa desplegada, mientras no se cierre la app

export function aprender(pg, { go, partituras }) {
  const s = lo(), sig = toca(s), n = dominadas(s).length, e = sig ? etapaDe(sig) : ETAPAS.length - 1, suyas = deEtapa(e), mal = flojas(s), visto = sig && !sig.repaso && (s.vis || {})[sig.id];
  // Lo que toca ahora: una lección, sus ejercicios si ya se ha visto, o un repaso
  const que = !sig ? 'Ya lees sola. Practica cuando quieras, o abre una partitura.' : visto ? 'Ya has visto la explicación. Con los ejercicios bien, pasas a lo siguiente.' : sig.repaso ? `Antes de seguir, doce ejercicios de lo que llevas visto${mal.length ? `. Insiste en ${comillas(mal.slice(0, 2))}` : ''}.` : n ? `${sig.d}.` : `${sig.n}: ${minus(sig.d)}.`;
  pg.append(h('section', { class: 'sol-hero' }, h('p', { class: 'sol-donde' }, `Etapa ${e + 1} de ${ETAPAS.length} · ${ETAPAS[e].n}`), h('h2', {}, !sig ? 'Curso terminado' : n || visto ? sig.n : 'Empezar desde cero'), h('p', {}, que),
    h('div', { class: 'dots', role: 'img', 'aria-label': `${suyas.filter((l) => s.lec[l.id]).length} de ${suyas.length} lecciones de esta etapa` }, ...suyas.map((l) => h('i', { class: s.lec[l.id] ? 'on' : '' }))),
    h('div', { class: 'row' }, boton(!sig ? 'Ir a las partituras' : visto ? 'A los ejercicios' : sig.repaso ? 'Hacer el repaso' : n ? 'Seguir' : 'Empezar', () => (sig ? go(ruta(sig)) : partituras())), visto ? boton('Ver la lección', () => go('solfeo/leccion/' + sig.id), 'claro') : null)));
  // El repaso suelto y las cuentas
  const aparte = [], debe = pendientes(s).length;
  if (n >= 3) aparte.push(tap(h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'lic gold', html: VUELTA }), h('span', { class: 'lt' }, h('span', { class: 'sol-tit' }, h('b', {}, 'Repasar'), debe >= 4 || mal.length ? h('span', { class: 'sol-mar' }, 'Conviene') : null), h('small', {}, mal.length ? `Insiste en ${comillas(mal.slice(0, 2))}` : debe >= 4 ? 'Lo que hace más tiempo que no ves' : 'Diez ejercicios de lo que llevas visto')), h('span', { class: 'chev', html: ICON.chev })), () => go('solfeo/repaso')));
  if ((s.his || []).length || Object.keys(s.prac || {}).length) aparte.push(tap(h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'lic', html: ICON.chart }), h('span', { class: 'lt' }, h('b', {}, 'Cómo vas'), h('small', {}, 'Lo que mejor se te da y lo que más te cuesta')), h('span', { class: 'chev', html: ICON.chev })), () => go('solfeo/progreso')));
  if (aparte.length) pg.append(h('div', { class: 'list sol-aparte' }, ...aparte));
  const caja = h('div', { class: 'sol-etapas' }); if (abierta == null) abierta = e;
  const pinta = () => caja.replaceChildren(...ETAPAS.map((et, i) => {
    const l = deEtapa(i), k = l.filter((x) => s.lec[x.id]).length, si = i === abierta, todo = CAMINO.every((x) => etapaDe(x) !== i || hecho(x, s)), cerrada = i > e && !k;
    const cab = tap(h('button', { class: 'sol-etapa' + (todo ? ' ok' : cerrada ? ' cerrada' : ''), type: 'button', 'aria-expanded': String(si) }, h('span', { class: 'sol-num', html: todo ? ICON.check : String(i + 1) }), h('span', { class: 'lt' }, h('b', {}, et.n), h('small', {}, si ? et.d : `${k ? `${k} de ${l.length}` : `${l.length} lecciones`} · ${minus(et.d)}`)), h('span', { class: 'chev', html: ICON.chev })), () => { abierta = si ? -1 : i; pinta(); if (!si) caja.children[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    return h('section', { class: 'sol-tramo' + (si ? ' ab' : '') }, cab, si ? h('div', { class: 'sol-dentro' }, ...et.bloques.flatMap(([b, nom]) => [h('h3', { class: 'lhead' }, nom), h('div', { class: 'list' }, ...CAMINO.filter((x) => (x.repaso ? leccion(x.tras) : x).b === b).map(fila))])) : null);
  }));
  const fila = (x) => {
    const ok = hecho(x, s), va = x === sig, no = !abierto(x, s), v = !ok && !x.repaso && (s.vis || {})[x.id], flojea = ok && !x.repaso && mal.includes(x);
    return tap(h('button', { class: 'lrow nav sol-lec' + (x.repaso ? ' rep' : '') + (ok ? ' ok' : va ? ' sig' : no ? ' no' : ''), type: 'button' }, h('span', { class: 'sol-num', html: ok ? ICON.check : x.repaso ? VUELTA : String(numero(x)) }),
      h('span', { class: 'lt' }, h('span', { class: 'sol-tit' }, h('b', {}, x.n), flojea ? h('span', { class: 'sol-mar' }, 'Conviene repasarla') : null), h('small', {}, v ? 'Vista. Faltan los ejercicios' : x.d)), ok || no ? h('span', { class: 'sr' }, ok ? (x.repaso ? 'Hecho' : 'Dominada') : 'Cerrada todavía') : null, h('span', { class: 'chev' + (no ? ' can' : ''), html: no ? CANDADO : ICON.chev })), () => abre(x, go));
  };
  pinta(); pg.append(caja);
}
// Al tocar una fila: lo que toca se abre sin más; lo cerrado dice qué falta; y de lo hecho o lo ya visto se elige qué parte
function abre(x, go) {
  const s = lo(); if (!abierto(x, s)) { cerrada(x, go); return; }
  if (x.repaso || (!s.lec[x.id] && !(s.vis || {})[x.id])) { go(ruta(x, s)); return; }
  const ok = s.lec[x.id], va = (r) => () => { hideSheet(); go(r); }, ver = `solfeo/leccion/${x.id}`, ej = ver + '/ejercicios', l = leccion(x.id);
  openSheet(h('div', { class: 'in' }, h('h3', {}, x.n), h('p', { class: 'ex' }, ok ? `La dominas, con un ${ok} % de acierto en los ejercicios. Puedes repetirla cuando quieras.` : 'Ya has visto la explicación. Faltan los ejercicios para pasar a lo siguiente.'),
    ...(ok ? [boton('Ver la lección', va(ver)), boton('Hacer los ejercicios', va(ej), 'sec mt')] : [boton('Hacer los ejercicios', va(ej)), boton('Ver la lección', va(ver), 'sec mt')]), ok && l.obra ? boton('Abrir la partitura', va('solfeo/obra/' + l.obra), 'sec mt') : null, tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Ahora no'), hideSheet)));
}
// Lo que todavía no se puede abrir, y por dónde se llega
export function cerrada(x, go) {
  const t = toca(); openSheet(h('div', { class: 'in' }, h('h3', {}, x.n), h('p', { class: 'ex' }, `Se abre al llegar a ${x.repaso ? 'él' : 'ella'}: cada lección se apoya en las anteriores. Ahora te toca ${t.repaso ? `el «${t.n}»` : `la ${numero(t)}, «${t.n}»`}.`), boton(t.repaso ? 'Hacer el repaso' : `Ir a la lección ${numero(t)}`, () => { hideSheet(); go(ruta(t)); }), tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Ahora no'), hideSheet)));
}

// ---------------- Practicar ----------------
const dib = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONOS = {
  notas: dib('<path d="M3 7h18M3 12h18M3 17h18" opacity=".45"/><ellipse cx="9" cy="14.5" rx="2.7" ry="2" fill="currentColor"/><path d="M11.7 14.2V5"/>'),
  cantar: dib('<rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
  ritmo: dib('<path d="M8.5 4h7l3 16h-13z"/><path d="M12 15l5-9M7.5 15h9"/>'),
  oido: dib('<path d="M7 9.5a5.2 5.2 0 1 1 10 2c-.8 1.7-2.6 2.3-3 4.3-.4 2.2-1.6 4.2-3.8 4.2A3 3 0 0 1 7.4 17"/><path d="M10 10a2.2 2.2 0 1 1 3.8 1.5c-.6.6-1.3.9-1.5 1.9"/>'),
  dictado: dib('<path d="M4 20h16"/><path d="M14.5 5.5l3.5 3.5L9.5 17.5 5 18.5l1-4.5z"/>'),
  seguir: dib('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>'),
};
export const COLOR = { notas: '', cantar: 'gold', ritmo: 'night', oido: 'plum', dictado: '', seguir: 'gold' };
export function practicar(pg, { go }) {
  const ir = (a) => () => go('solfeo/practica/' + a.id);
  const filas = h('div', { class: 'list' }, ...AREAS.map((a) => { const n = nivelDe(a.id), llega = alcance(claveDe(a.id)) > 0; return tap(h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'lic ' + COLOR[a.id], html: ICONOS[a.id] }), h('span', { class: 'lt' }, h('span', { class: 'sol-tit' }, h('b', {}, a.n), marca(claveDe(a.id))), h('small', {}, llega ? `Nivel ${n} de 50 · ${minus(nombreDe(a, n))}` : a.d)), h('span', { class: 'chev', html: ICON.chev })), llega ? ir(a) : () => antes(a, go, ir(a))); }));
  // Sin nada a la medida todavía, se dice con qué lección empieza a haberlo
  const hay = AREAS.some((a) => alcance(claveDe(a.id))), primera = Math.min(...AREAS.map((a) => pide(claveDe(a.id))));
  pg.append(h('section', { class: 'card sol-sube' }, h('b', {}, 'Un poco cada día'), h('p', {}, hay ? 'Ejercicios nuevos cada vez. El nivel sube y baja solo, según te va saliendo, y nunca va por delante de tus lecciones.' : `Ejercicios nuevos cada vez, para afianzar lo que se ve en «Aprender». Empieza por ahí: con la lección ${primera} se abre el primero.`), hay ? boton('Un poco de todo', () => go('solfeo/practica/mezcla')) : boton('Ir a la lección que toca', () => go(ruta(toca())))),
    h('h3', { class: 'lhead' }, hay ? 'O lo que más te apetezca' : 'Lo que se practica'), filas);
}
// Una clase para la que no llegan las lecciones: se dice, y se puede probar igual
function antes(a, go, prueba) {
  const ir = (f) => () => { hideSheet(); f(); };
  openSheet(h('div', { class: 'in sol-elige' }, h('h3', {}, a.n), h('p', { class: 'at-con' }, `${a.d}.`), h('div', { class: 'sol-medc' }, aviso(claveDe(a.id))), boton(toca().repaso ? 'Hacer el repaso que toca' : `Seguir por la lección ${numero(toca())}`, ir(() => go(ruta(toca())))), boton('Probar igualmente', ir(prueba), 'sec mt'), tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Ahora no'), hideSheet)));
}

// ---------------- Una lección, sus ejercicios, un repaso o una tanda de práctica ----------------
// Devuelve cómo salir de la pantalla, o nada si eso no existe; si está cerrado, { cerrada: qué }
export function deClase(que, id, parte, ctx) {
  if (que === 'practica') { const l = tanda(id); return l && practica(l, ctx); }
  if (que === 'repaso') { const r = repaso(id); return r ? (abierto(r) ? delCamino(r, ctx) : { cerrada: r }) : id ? null : elSuelto(ctx); }
  const l = leccion(id); return !l ? null : !abierto(l) ? { cerrada: l } : parte === 'ejercicios' ? losEjercicios(l, ctx) : explicacion(l, ctx);
}
const sello = (t, x, cls = '', ...mas) => h('div', { class: 'sol-fin ' + cls }, h('span', { class: 'sol-sello', html: cls === 'casi' ? VUELTA : ICON.check }), h('h2', {}, t), ...[].concat(x).filter(Boolean).map((y) => (typeof y === 'string' ? h('p', { class: 'sol-x' }, y) : y)), ...mas);
const aire = () => h('div', { class: 'grow' });
const acierto = (r) => (!r.de ? '' : r.bien === r.de ? `Todo bien: ${r.de} de ${r.de}` : `Has acertado ${r.bien || 'ninguno'} de ${r.de}`);
// Lo que más se ha resistido, dicho: las notas, si eran notas; si no, qué clase de ejercicio era. Nada, si ha sido de todo un poco
function resiste(r) {
  const mal = r.res.filter((y) => !y.ok), notas = [...new Set(mal.filter((y) => y.x).map((y) => nombre(y.x)))]; if (!mal.length) return '';
  if (notas.length && notas.length < 4 && mal.every((y) => y.x)) return `Se ${notas.length === 1 ? 'te ha resistido el' : 'te han resistido'} ${notas.length === 1 ? notas[0] : lista(notas.map((x) => 'el ' + x))}.`;
  const de = {}; for (const y of mal) de[y.h] = (de[y.h] || 0) + 1; const [h1, n1] = Object.entries(de).sort((a, b) => b[1] - a[1])[0]; if (new Set(r.res.map((y) => y.h)).size < 2 || n1 < mal.length * 0.6) return '';
  return `Lo que más se ha resistido: ${{ ritmo: 'el ritmo', oido: 'el oído', teoria: 'los signos y las reglas' }[h1] || minus(HABILES[h1])}.`;
}

// La explicación. Al acabar, a los ejercicios
function explicacion(l, ctx) {
  const { go } = ctx, volver = () => go('solfeo'), ej = `solfeo/leccion/${l.id}/ejercicios`, ya = !!lo().lec[l.id], n = total(ejercicios(l).pasos);
  return clase(ctx, { ...l, atajo: { t: ya || (lo().vis || {})[l.id] ? 'Ir a los ejercicios' : 'Ya me la sé: ir a los ejercicios', fn: () => go(ej) } }, { salir: volver, deja: (r) => apunta('leccion', r, { acabada: false }), fin: (r, pinta, { boton: b, pie }) => {
    apunta('leccion', r); vista(l.id);
    if (ya) { pinta(sello('Lección repasada', 'Sigue contando como dominada.'), aire(), pie(b('Hacer los ejercicios', () => go(ej)), b('Terminar', volver, 'ghost'))); return; }
    pinta(sello('Ahora, sin ayuda', [`Son ${n} ejercicios cortos, para ver que te la sabes. Con ${basta(n)} bien, pasas a lo siguiente.`, 'Si no salen, se repiten las veces que haga falta.']), aire(), pie(b('Hacer los ejercicios', () => go(ej)), b('Dejarlo por hoy', volver, 'ghost')));
  } });
}
// Lo que viene después de dominar algo: el texto y el botón
function sigueA(ctx, b, cls = '') {
  const s = toca(); if (!s) return { dice: 'Ya lees sola.', bot: null };
  return { dice: s.repaso ? 'Antes de seguir, toca un repaso: doce ejercicios de lo que llevas visto.' : `La siguiente es «${s.n}».`, bot: b(s.repaso ? 'Hacer el repaso' : 'Siguiente lección', () => ctx.go(ruta(s)), cls) };
}
function losEjercicios(l, ctx) {
  const { go } = ctx, volver = () => go('solfeo'), otra = () => go(`solfeo/leccion/${l.id}/ejercicios`), ver = () => go('solfeo/leccion/' + l.id), mide = (r, acabada) => { apunta('ejercicios', r, { acabada }); apuntaLecciones(r.res); };
  return clase(ctx, ejercicios(l), { salir: volver, deja: (r) => mide(r, false), fin: (r, pinta, { boton: b, pie }) => {
    mide(r, true); if (!r.de) { volver(); return; } const ya = !!lo().lec[l.id], ok = pasa(r); apuntaIntento(l.id, r, ok);
    if (!ok) {
      if (ya) { pinta(sello('Conviene repasarla', [`${acierto(r)}. ${resiste(r)}`, 'Sigue contando como dominada, y saldrá más en los repasos.'], 'casi'), aire(), pie(b('Ver la lección otra vez', ver), b('Repetir los ejercicios', otra, 'sec'), b('Terminar', volver, 'ghost'))); return; }
      // A la segunda, o si ha salido poco, mejor volver a la explicación
      const van = intentos(l.id).filter((x) => !x[3]).length, mejor = van > 1 || r.bien < r.de / 2, bo = [b(mejor ? 'Ver la lección otra vez' : 'Repetir los ejercicios', mejor ? ver : otra), b(mejor ? 'Repetir los ejercicios' : 'Ver la lección otra vez', mejor ? otra : ver, 'sec')];
      pinta(sello(r.bien >= basta(r.de) - 2 ? 'Casi la tienes' : 'Hace falta un poco más', [`${acierto(r)}, y para pasar hacen falta ${basta(r.de)}. ${resiste(r)}`, van > 2 ? 'Cada vez salen ejercicios distintos. También ayuda dejarlo reposar hasta mañana.' : 'Cada vez salen ejercicios distintos.'], 'casi'), aire(), pie(...bo, b('Dejarlo por hoy', volver, 'ghost'))); return;
    }
    const nueva = domina(l, r), e = etapaDe(l), fin = nueva && deEtapa(e).every((x) => lo().lec[x.id]), todo = nueva && !toca(); abierta = null;
    if (!nueva) { const s = toca(); pinta(sello('Ejercicios hechos', `${acierto(r)}.`), aire(), pie(s ? b(s.repaso ? 'Ir al repaso que toca' : `Seguir por la lección ${numero(s)}`, () => go(ruta(s))) : null, b('Terminar', volver, s ? 'ghost' : ''))); return; }
    const sig = sigueA(ctx, b, l.obra ? 'sec' : '');
    pinta(sello(todo ? 'Has terminado el curso' : fin ? `Etapa ${e + 1}, terminada` : 'Lección dominada', [`${acierto(r)}.${fin && !todo ? ` «${ETAPAS[e].n}» ya es tuya.` : ''}`, l.obra ? 'Ahora, esa misma obra entera, con las cuatro voces.' : sig.dice]), aire(), pie(l.obra ? b('Abrir la partitura', () => go('solfeo/obra/' + l.obra)) : null, sig.bot, b('Dejarlo por hoy', volver, 'ghost')));
    confetti(fin ? 60 : 30);
  } });
}
// De un repaso: las lecciones que se han resistido, la que más, primero
function malas(r) { const de = {}; for (const y of r.res) { const x = de[y.l] ||= [0, 0]; x[1]++; if (!y.ok) x[0]++; } return Object.entries(de).filter(([id, [m]]) => m && leccion(id)).sort((a, b) => b[1][0] - a[1][0] || b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([id]) => leccion(id)); }
function delCamino(r0, ctx) {
  const { go } = ctx, volver = () => go('solfeo'), otra = () => go('solfeo/repaso/' + r0.id), mide = (r, acabada) => { apunta('repaso', r, { acabada }); apuntaLecciones(r.res); };
  return clase(ctx, deCamino(r0), { salir: volver, deja: (r) => mide(r, false), fin: (r, pinta, { boton: b, pie }) => {
    mide(r, true); if (!r.de) { volver(); return; } const ok = pasa(r), ya = hecho(r0), m = malas(r).slice(0, 2); apuntaIntento(r0.id, r, ok);
    if (!ok && !ya) { pinta(sello(r.bien >= basta(r.de) - 2 ? 'Por muy poco' : 'Hace falta un poco más', [`${acierto(r)}, y para pasar hacen falta ${basta(r.de)}.`, m.length ? `Lo que más se ha resistido: ${comillas(m)}. En el próximo saldrá más.` : ''], 'casi'), aire(), pie(b('Repetir el repaso', otra), m[0] ? b(`Ver «${m[0].n}»`, () => go('solfeo/leccion/' + m[0].id), 'sec') : null, b('Dejarlo por hoy', volver, 'ghost'))); return; }
    if (ok) domina(r0, r); abierta = null; const sig = sigueA(ctx, b), fin = ok && !ya && !toca();
    pinta(sello(fin ? 'Has terminado el curso' : 'Repaso hecho', [`${acierto(r)}.${m.length ? ` Para otro día, ${comillas(m)}.` : ''}`, sig.dice]), aire(), pie(sig.bot, b('Dejarlo por hoy', volver, sig.bot ? 'ghost' : ''))); if (ok && !ya) confetti(fin ? 60 : 30);
  } });
}
function elSuelto(ctx) {
  const l = suelto(); if (!l) return null; const { go } = ctx, volver = () => go('solfeo'), mide = (r, acabada) => { apunta('repaso', r, { acabada }); apuntaLecciones(r.res); };
  return clase(ctx, l, { salir: volver, deja: (r) => mide(r, false), fin: (r, pinta, { boton: b, pie }) => {
    mide(r, true); if (!r.de) { volver(); return; } apuntaIntento('repaso', r, pasa(r)); const m = malas(r).slice(0, 2), bien = pasa(r);
    pinta(sello('Repaso hecho', [`${acierto(r)}.`, m.length ? `${bien ? 'Lo que ha fallado' : 'Lo que más se ha resistido'}: ${comillas(m)}. Saldrá más en los próximos.` : 'Lo que ha salido bien tardará más en volver a salir.']), aire(), pie(!bien && m[0] ? b(`Ver «${m[0].n}»`, () => go('solfeo/leccion/' + m[0].id)) : null, b('Otro repaso', () => go('solfeo/repaso'), !bien && m[0] ? 'sec' : ''), b('Terminar', volver, 'ghost')));
  } });
}
function practica(l, ctx) {
  const { go } = ctx, volver = () => go('solfeo'), sitio = (r, acabada) => {
    if (l.area !== 'mezcla') { apunta(claveDe(l.area), r, { nivel: l.nivel, acabada }); return; }
    // Un poco de todo: cada ejercicio, en su clase
    const DE = { leer: 'notas', ritmo: 'ritmo', oido: 'oido', dictado: 'dictado', cantar: 'cantar', seguir: 'seguir' }, de = {}; for (const y of r.res) (de[DE[y.h] || 'notas'] ||= []).push(y);
    for (const [k, res] of Object.entries(de)) apunta(claveDe(k), { res, de: res.length, ms: r.ms * res.length / r.res.length }, { nivel: 0, acabada });
  };
  return clase(ctx, l, { salir: volver, deja: (r) => sitio(r, false), fin: (r, pinta, { boton: b, pie }) => {
    sitio(r, true); const a = area(l.area), v = a && valora(l, r), c = v ? v.n - v.antes : 0, dice = h('div', { class: 'sol-tras' });
    // Lo mismo que se dice al acabar una partida de un juego (porque.js); al subir, lo que entra de nuevo, y si no se sube por faltar una lección, cuál
    if (v && r.de > 1) dice.innerHTML = tras(v.antes, v.e, { nuevas: c > 0 && nombreDe(a, v.n) !== nombreDe(a, v.antes) ? [nombreDe(a, v.n)] : [], espera: v.topa ? `<p class="nv-espera">Para el nivel ${v.n + 1}, ${antesDe(claveDe(a.id), v.n + 1)}.</p>` : '' });
    pinta(sello(c > 0 ? 'Subes de nivel' : 'Práctica hecha', [r.de ? `${acierto(r)}.` : '', dice]), aire(), pie(b('Otra tanda', () => go(`solfeo/practica/${l.area}`)), b('Dejarlo por hoy', volver, 'ghost'))); if (c > 0) confetti(24);
  } });
}
