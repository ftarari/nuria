// El baremo de las monedas: de dónde sale cada una y cuánto da ahora cada juego. Los números son los de monedas.js, con la
// dificultad del pueblo que está abierto, así que aquí no hay ninguno escrito a mano.
import { h } from './ui.js';
import { town, level, population } from './pueblo-datos.js';
import { PAGA } from './encargos.js';
import { PREMIO } from './mision.js';
import { retales, retalesTxt, hastaRetales, RETAL, PARA_QUE, POR_DURACION, GANAR, EMPATAR, A_DOS, PERDER } from './retales.js';
import { num, coinsTxt, share, resultOf, lengthOf, upTo, allPlus, LENGTHS, RESULTS, PER_LEVEL, PLUS, PLUS_AZAR, FIRST, NEW_LEVEL, NEW_TIME, NEW_RECORD, MORE_WORD, MORE_MAX, HIDDEN, STREAK, MISSION_EACH, MISSION_ALL, DAY_COINS, DAY_MAX, ARTICLE, RIVAL_LV, DUO_LV, DUO, TIE, LOSE } from './monedas.js';

const steps = (cls, list) => h('div', { class: 'pv-steps ' + cls }, ...list.map(([a, b, off]) => h('span', { class: off ? 'off' : null }, h('small', {}, a), h('b', {}, b))));
const li = (a, b) => h('li', {}, h('span', {}, a), h('b', {}, b));
const pc = (n) => (n ? `${n}\u00a0%` : 'Nada');

// Los apartados, en orden: [título, ...contenido]. Lo que dé monedas y no esté aquí se añade como un apartado más
const APARTADOS = [
  () => ['1. Lo largo que es el reto', steps('n3', LENGTHS.map((x) => [x.name, x.coins]))],
  () => {
    const L = LENGTHS.find((x) => x.name === 'Largo').coins, en = (lv) => Math.round(L * (1 + (lv - 1) * PER_LEVEL));
    return ['2. El nivel', h('p', {}, `Cada nivel suma un ${PER_LEVEL * 100}\u00a0%. Un reto largo da hasta ${en(1)} en el nivel 1, ${en(26)} en el 26 y ${en(50)} en el 50.`)];
  },
  (t) => [`3. Cómo sale (dificultad ${level(t).name.toLowerCase()})`, steps('n3', RESULTS.map((x) => [x.name, pc(share(x, t)), !share(x, t)]))],
  () => ['4. Variar', h('p', {}, 'Los juegos que eliges poco dan más. Cuentan las veces que cada uno te ha dado monedas en las dos últimas semanas:'),
    steps('n5', [...PLUS.map((p, i) => [!i ? 'Ninguna' : i === 1 ? '1 vez' : `${i} veces`, `+${p}\u00a0%`]), [`${PLUS.length} o más`, 'Normal', true]]),
    h('p', {}, `En la misión y en los juegos al azar no eliges tú: dan siempre un ${PLUS_AZAR}\u00a0% más, y no cuentan como veces de ningún juego.`)],
  () => ['5. Los logros, aparte', h('ul', {},
    li('La primera vez que sale bien un juego', `+${FIRST}\u00a0%`),
    li('Cada nivel superado por primera vez en ese juego', `+${NEW_LEVEL}\u00a0%`),
    li('Tu mejor tiempo, si juegas con reloj', `+${NEW_TIME}\u00a0%`),
    li('Un récord nuevo', `+${NEW_RECORD}\u00a0%`),
    li(`En Formar palabras, cada palabra por encima de la meta (hasta +${MORE_MAX}\u00a0%)`, `+${MORE_WORD}\u00a0%`),
    li('En Formar palabras, la palabra escondida', `+${HIDDEN}\u00a0%`),
    ...Object.entries(STREAK).map(([k, n]) => li(`${k} retos seguidos muy bien, de lo que valen los ${k}`, `+${n}\u00a0%`)))],
  (t) => ['Con más gente', h('p', {}, `Los que no son de mesa y llevan el dibujo de las dos figuras se juegan también con más gente. Entonces valen por lo largas que son las partidas, como un reto de nivel ${DUO_LV} si jugáis dos personas o más. Contra los vecinos, de nivel ${RIVAL_LV.slice(0, -1).join(', ')} o ${RIVAL_LV.at(-1)}, según el rival.`), h('ul', {},
    li('Jugar entre personas, gane quien gane', pc(share(resultOf(DUO), t))),
    li('Ganar a los vecinos', pc(share(RESULTS[0], t))),
    li('Empatar', pc(share(resultOf(TIE), t))),
    li('Perder, según lo cerca que quedes', `hasta ${pc(share(resultOf(LOSE - 0.01), t)).toLowerCase()}`))],
  () => ['Los juegos de mesa y de cartas', h('p', {}, `No dan monedas para el pueblo, sino carretes. ${PARA_QUE}`), steps('n3', LENGTHS.map((x, i) => [x.name, retalesTxt(POR_DURACION[i])])),
    h('p', {}, `Contra los vecinos dan más cuanto mejor es el rival: una partida larga ganada da ${hastaRetales(LENGTHS[4].to - 1, 1)} con el rival más fácil y ${hastaRetales(LENGTHS[4].to - 1, 5)} con el más difícil. No cuentan para variar ni para los logros.`),
    h('ul', {}, li('Ganar a los vecinos', pc(GANAR)), li('Empatar', pc(EMPATAR)), li('Jugar entre personas, gane quien gane', pc(A_DOS)), li('Perder, según lo cerca que quedes', `hasta el ${pc(PERDER)}`))],
  () => ['La misión de hoy del pueblo', h('p', {}, 'Se ve en la agenda, y hay una al día. Además de las monedas, abre una tienda o un servicio.'), h('ul', {}, li('Al cumplirla', `+${PREMIO}`))],
  () => ['Los encargos de tus vecinos', h('p', {}, 'Se cobran en el pueblo, cuando te dan las gracias. Si además hay un detalle para tu casa, son la mitad de monedas.'), h('ul', {},
    li(`De jugar, aparte de lo que dé el juego (${PAGA.minJuego} o más)`, `+${PAGA.juego}\u00a0%`),
    li(`De construir, de lo que cueste la obra (entre ${PAGA.minObra} y ${PAGA.maxObra})`, `${PAGA.obra}\u00a0%`))],
  (t) => ['Además', h('ul', {},
    li('Completar la misión de Inicio, por cada reto y según cómo haya ido', `hasta ${MISSION_EACH}`),
    li('Si todos sus retos salen bien', `+${MISSION_ALL}\u00a0%`),
    li(`Con esa misión, por cada día seguido (hasta ${DAY_MAX})`, `+${DAY_COINS}`),
    li('El artículo del día, según las respuestas', `hasta ${ARTICLE}`),
    li(`La cosecha del pueblo, si tienes campo. Una vez al día, después de ganar ${coinsTxt(level(t).work)} jugando`, `hasta ${num(level(t).crop[0] + Math.floor(population(t) / level(t).crop[1]))}`))],
];
export function baremo() {
  const t = town();
  return h('div', { class: 'pv-money' }, ...APARTADOS.flatMap((f) => { const [tit, ...kids] = f(t); return [h('h4', {}, tit), ...kids]; }));
}

// Etiqueta con lo que da de más un juego, para las tarjetas y las listas
export const plusTag = (p) => (p ? h('span', { class: 'gplus' }, `+${p}\u00a0%`) : null);

// Pantalla «Las monedas»: las reglas y, por grupos, lo más que da ahora cada juego en el nivel que lleva (los de mesa y de cartas, carretes). ui son las piezas del
// armazón; secs, los grupos con sus juegos: [título, [id, …]] · levelOf(id): el nivel con el que empezaría ahora
// clasico(id): si es un juego de mesa, que no tiene nivel: { n: lo que da, sub: por qué }
export function baremoScreen({ layout, appbar, pager, lrow }, { back, tab, secs, name, icon, levelOf, clasico = () => null, open }) {
  const w = layout({ bar: appbar({ title: 'Las monedas', sub: 'Cuánto da cada cosa', back }), tab, cls: 'fill settings' });
  const plus = allPlus();
  pager(w, [['Cómo se ganan', (page) => page.append(h('div', { class: 'card' }, baremo()))], ...secs.map(([title, ids]) => [title, (page) => {
    const rows = ids.map((id) => { const c = clasico(id); if (c) return { id, p: 0, ...c, v: retalesTxt(c.n) }; const lv = levelOf(id), p = plus(id); return { id, lv, p, n: upTo(id, lv, p), sub: `${lengthOf(id, lv).name}, nivel ${lv}` }; }).sort((a, b) => b.n - a.n);
    page.append(ids.some((id) => clasico(id)) ? h('p', { class: 'gnote re-nota', html: `${RETAL}<span>Dan carretes, no monedas. Tienes <b>${num(retales())}</b>. ${PARA_QUE}</span>` })
      : h('p', { class: 'gnote' }, 'Lo más que da ahora cada juego, en tu nivel y sin contar los logros.'),
      h('div', { class: 'list' }, ...rows.map(({ id, sub, p, n, v }) => lrow({ svg: icon(id), title: name(id), sub: h('span', {}, sub, plusTag(p)), value: v || num(n), onTap: () => open(id) }))));
  }])], 'monedas');
}
