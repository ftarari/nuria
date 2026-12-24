// Cuántas monedas de plata se ganan con cada cosa, y por qué.
//   lo que vale un reto = lo largo que es × el nivel · de eso se gana una parte según el resultado, que crece si es un juego
//   que se elige poco · y aparte, los logros
// La dificultad del pueblo cambia la parte que se gana con cada resultado (PAY). Los juegos no saben nada de esto:
// solo dan su puntuación, de 0 a 1, y aquí está la duración aproximada de cada uno.
import { get, set } from './store.js';
import { dayKey, addDays } from './util.js';
import { town, level, addPlata } from './pueblo-datos.js';

export const COIN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#C9CDD2"/><circle cx="12" cy="12" r="7" fill="none" stroke="#9AA1A8" stroke-width="1.6"/><path d="M9 12h6M12 9v6" stroke="#8A9096" stroke-width="1.6" stroke-linecap="round"/></svg>';
export const num = (n) => n.toLocaleString('es-ES');
export const coinsTxt = (n) => `${num(n)} ${n === 1 ? 'moneda' : 'monedas'}`;

// ---------------- Lo largo que es ----------------
// Las mismas monedas pagan el pueblo y la casa. Desde la 4.0 se gana una cuarta parte más que antes: es lo que cuesta, respecto a un
// pueblo entero, mudarse hasta la casa mayor y amueblarla.
// coins: lo que vale en el nivel 1 si sale perfecto; cada escalón, más o menos el doble que el anterior · to: hasta cuántos segundos
export const LENGTHS = [
  { name: 'Brevísimo', coins: 6, to: 20 },
  { name: 'Muy corto', coins: 12, to: 36 },
  { name: 'Corto', coins: 25, to: 96 },
  { name: 'Medio', coins: 50, to: 210 },
  { name: 'Largo', coins: 100, to: 420 },
  { name: 'Muy largo', coins: 200, to: Infinity },
];
// Segundos aproximados en los niveles 1, 4, 7 y 10. Están estimados por lo que hay que hacer en cada uno
// (fichas, casillas, preguntas, jugadas), no medidos: se pueden afinar con los tiempos que guarda Progreso.
const SECS = {
  intrusa: [12, 14, 17, 20], sinonimos: [10, 12, 16, 20], titulos: [12, 14, 17, 20], analogias: [15, 20, 25, 30],
  ordenar: [25, 32, 40, 50], anagrama: [25, 40, 60, 90], fluidez: [20, 30, 45, 60], lectura: [60, 80, 90, 130],
  escondida: [120, 180, 215, 270], atril: [100, 160, 240, 330], vecinas: [120, 180, 260, 360], crucigrama: [90, 300, 480, 720],
  grupos: [90, 170, 250, 330], sopa: [100, 170, 250, 360], tablero: [480, 600, 780, 840],
  recordar: [30, 45, 60, 90], parejas: [40, 75, 120, 170], emparejar: [30, 40, 55, 70], detalle: [12, 16, 20, 25],
  donde: [25, 40, 55, 75], reconocer: [30, 50, 80, 90], patron: [20, 30, 45, 60], secuencia_img: [25, 35, 50, 70],
  diferencias: [60, 110, 190, 330], colorear: [110, 230, 480, 900], deslizante: [75, 150, 360, 540], puzle: [60, 300, 900, 1800],
  series: [15, 20, 28, 35], cronologia: [35, 50, 70, 80], clasificar: [30, 45, 60, 75], comparar: [25, 30, 40, 50],
  logica: [25, 40, 60, 90], diferente: [20, 25, 40, 50], stroop: [20, 27, 30, 37],
  gemelas: [100, 190, 290, 390], sudoku: [120, 420, 660, 900], nonograma: [90, 180, 360, 560], solitario: [300, 360, 420, 480],
  combinar: [45, 80, 150, 430], caminos: [40, 90, 160, 240], bloques: [30, 95, 230, 420], hilera: [50, 95, 140, 190],
  tocar: [10, 14, 20, 25], simon: [25, 35, 45, 65],
  eco: [35, 65, 95, 130], escalera: [30, 45, 80, 110], parejas_son: [50, 90, 130, 190], distinto: [45, 110, 150, 210],
  melodia: [40, 110, 150, 220], palmas: [45, 65, 75, 110],
};
// En la misión algunos juegos largos salen recortados: cuentan como si fueran de este nivel, o este trozo de su duración
const SHORT = { colorear: 1, crucigrama: 2, puzle: 2, deslizante: 5, gemelas: 2, solitario: 5, combinar: 5, hilera: 5, bloques: 7, grupos: 8, sudoku: 1 };
const TROZO = { tablero: 0.6, solitario: 0.65 };
function seconds(id, lv, mission) {
  const s = SECS[id]; if (!s) return 60;
  let l = Math.max(1, Math.min(10, lv)), k = 1;
  if (mission) { if (SHORT[id]) l = Math.min(l, SHORT[id]); k = TROZO[id] || 1; }
  const p = (l - 1) / 3, i = Math.min(2, Math.floor(p));
  return (s[i] + (s[i + 1] - s[i]) * (p - i)) * k;
}
const lengthFor = (secs) => LENGTHS.find((x) => secs < x.to);
export const lengthOf = (id, lv, mission = false) => lengthFor(seconds(id, lv, mission));

// ---------------- El nivel ----------------
export const PER_LEVEL = 0.2; // cada nivel, un 20 % más: en el 6 se gana el doble que en el 1
// Lo que da un reto si sale perfecto
const coinsFor = (length, lv) => Math.round(length.coins * (1 + PER_LEVEL * (lv - 1)));
export const worth = (id, lv, mission = false) => coinsFor(lengthOf(id, lv, mission), lv);

// ---------------- El resultado ----------------
// from: puntuación desde la que se llega · pay: parte de lo que vale (en %) en Fácil, Media, Difícil y Muy difícil.
// Terminar un juego sin hacer nada puntúa como mucho 0,3 (en algunos se cuenta lo que ya venía colocado), así que nunca da.
export const RESULTS = [
  { name: 'Perfecto', from: 0.995, pay: { facil: 100, normal: 100, dificil: 100, experto: 100 } },
  { name: 'Casi perfecto', from: 0.9, pay: { facil: 90, normal: 80, dificil: 75, experto: 65 } },
  { name: 'Muy bien', from: 0.75, pay: { facil: 75, normal: 60, dificil: 50, experto: 35 } },
  { name: 'Bien', from: 0.6, pay: { facil: 55, normal: 40, dificil: 25, experto: 15 } },
  { name: 'A medias', from: 0.5, pay: { facil: 35, normal: 20, dificil: 0, experto: 0 } },
  { name: 'Flojo', from: 0.35, pay: { facil: 15, normal: 0, dificil: 0, experto: 0 } },
];
const NONE = { name: 'Sin terminar', from: 0, pay: {} };
export const resultOf = (score) => RESULTS.find((r) => score >= r.from - 1e-6) || NONE;
export const share = (r, t = town()) => r.pay[level(t).id] || 0;
// El resultado más bajo que da monedas con la dificultad del pueblo, dicho con palabras
const lowest = (t = town()) => RESULTS.filter((r) => share(r, t)).pop();
const NEED = { Flojo: 'algo más de un tercio', 'A medias': 'la mitad', Bien: 'algo más de la mitad' };

// ---------------- Variar ----------------
// Lo que se elige poco da más, para que no compense quedarse siempre en el juego en el que se tiene el nivel más alto. Es un tanto
// por ciento más de lo ganado, según las veces que ese juego ha dado monedas en los últimos días: ninguna, el doble; y cada vez
// que da baja un escalón, hasta lo normal. Nunca da menos que eso. Una partida que no da monedas no gasta el plus.
export const PLUS = [100, 75, 50, 25], PLUS_DAYS = 14;
// En la misión y en los juegos al azar no se elige: llevan siempre el mismo plus y no gastan el de ningún juego.
export const PLUS_AZAR = 25;
// «logros» guarda en us los días en que ha dado monedas cada juego elegido, los últimos. Quien viene de una versión que no lo
// apuntaba (hasta la 5.0) empieza con lo que dice su historial: de cada juego se sabe cuántas veces salió cada día, pero no
// desde dónde, así que se reparte según lo que se eligió ese día. Se hace una vez, al ir a mirarlo.
function elegidos() {
  const L = get('logros', {});
  if (L.us) return L.us;
  const days = get('days', {}), out = {}, acc = {};
  for (let i = PLUS_DAYS - 1; i >= 0; i--) {
    const k = addDays(dayKey(), -i), D = days[k], own = D && D.n && D.md && D.md.game ? D.md.game[0] / D.n : 0;
    if (!own) continue;
    for (const id in D.ex) for (acc[id] = (acc[id] || 0) + D.ex[id].n * own; acc[id] >= 0.5; acc[id]--) (out[id] || (out[id] = [])).push(k);
  }
  for (const id in out) out[id] = out[id].slice(-PLUS.length);
  L.us = out; set('logros', L);
  return out;
}
const lately = (list = []) => { const from = addDays(dayKey(), 1 - PLUS_DAYS); return list.filter((k) => k >= from); };
const plusFor = (list) => PLUS[lately(list).length] || 0;
export const plusOf = (id) => plusFor(elegidos()[id]);
// El de todos los juegos a la vez, para las listas
export function allPlus() { const us = elegidos(); return (id) => plusFor(us[id]); }
const withPlus = (n, p) => n + (p ? pct(n, p) : 0);
// Lo más que se puede ganar ahora con un juego elegido, sin contar los logros
export const upTo = (id, lv, plus = plusOf(id)) => withPlus(worth(id, lv), plus);
export const plusTxt = (id) => { const p = plusOf(id); return p ? ` (+${p} % por variar)` : ''; };
// Apunta que un juego elegido ha dado monedas
const gasta = (us, id) => { us[id] = [...lately(us[id]), dayKey()].slice(-PLUS.length); };

// ---------------- Logros ----------------
// Se guardan en «logros»: nv, nivel más alto que ha salido bien en cada juego · rec, récords ya premiados · seg, retos seguidos
// muy bien · sum, lo que valen los de esa racha
export const NEW_LEVEL = 50, NEW_TIME = 25, NEW_RECORD = 25; // en % de lo que vale el reto
// Atril y Letras vecinas: por cada palabra por encima de la meta, hasta un tope, y por la palabra escondida (Letras vecinas)
export const MORE_WORD = 5, MORE_MAX = 50, HIDDEN = 15;
export const STREAK = { 3: 15, 5: 20, 10: 25 }; // retos seguidos «Muy bien» o mejor: en % de lo que suman los de la racha, sean cortos o largos
const pct = (value, p) => Math.max(1, Math.round((value * p) / 100));

function settle(value, score, extras) {
  const result = resultOf(score), part = share(result), base = part ? pct(value, part) : 0;
  const list = base ? extras(base).filter((x) => x && x[1] > 0) : [];
  const n = base + list.reduce((a, x) => a + x[1], 0);
  addPlata(n);
  return { n, value, result, part, base, extras: list };
}
// Un reto terminado: suma las monedas al pueblo y dice de dónde sale cada una.
// azar: ha salido solo, en la misión o en los juegos al azar · time: lo que devuelve recordTime() si se ha jugado con reloj ·
// more: palabras por encima de la meta · hidden: ha salido la escondida
export function earn({ id, lv, score, mission = false, azar = mission, time = null, more = 0, hidden = false }) {
  elegidos();
  const L = get('logros', {}), nv = L.nv || (L.nv = {}), rec = L.rec || (L.rec = {}), value = worth(id, lv, mission);
  const good = score >= 0.6, best = (get('best', {}) || {})[id];
  const before = L.sum ?? value * (L.seg || 0);
  L.seg = score >= 0.75 ? (L.seg || 0) + 1 : 0;
  L.sum = L.seg ? before + value : 0;
  const run = L.seg, total = L.sum;
  if (run >= 10) L.seg = L.sum = 0;
  const first = good && !nv[id], up = good && lv > (nv[id] || 0), record = typeof best === 'number' && best > (rec[id] || 0) && rec[id] > 0;
  if (typeof best === 'number') rec[id] = Math.max(best, rec[id] || 0);
  const us = L.us, plus = azar ? PLUS_AZAR : plusFor(us[id]);
  const r = settle(value, score, (base) => [
    plus && [`${mission ? 'Reto de la misión' : azar ? 'Juego al azar' : 'Por variar'} (+${plus} %)`, pct(base, plus)],
    up && [first ? 'Primera vez que sale bien' : `Nivel ${lv} superado por primera vez`, pct(value, NEW_LEVEL)],
    record && ['Nuevo récord', pct(value, NEW_RECORD)],
    more > 0 && [`${more} ${more === 1 ? 'palabra' : 'palabras'} por encima de la meta`, Math.min(more * pct(value, MORE_WORD), pct(value, MORE_MAX))],
    hidden && ['La palabra escondida', pct(value, HIDDEN)],
    time && time.best && time.prev && ['Tu mejor tiempo en este nivel', pct(value, NEW_TIME)],
    STREAK[run] && [`${run} retos seguidos muy bien`, pct(total, STREAK[run])],
  ]);
  if (up && r.base) nv[id] = lv;
  if (r.base && !azar) gasta(us, id);
  set('logros', L);
  return { ...r, what: `Reto ${lengthOf(id, lv, mission).name.toLowerCase()}, nivel ${lv}` };
}
// La misión completa: 15 monedas por reto, según el resultado medio, y algo más si todos han salido bien y por los días seguidos
export const MISSION_EACH = 15, MISSION_ALL = 50, DAY_COINS = 15, DAY_MAX = 7;
export function earnMission(results, days) {
  const n = results.length || 1, value = MISSION_EACH * n;
  return { ...settle(value, results.reduce((a, x) => a + x, 0) / n, () => [
    results.length && results.every((x) => x >= 0.6) && ['Todos los retos bien', pct(value, MISSION_ALL)],
    days > 1 && [`${days} días seguidos jugando`, DAY_COINS * Math.min(days, DAY_MAX)],
  ]), what: `Misión de ${n} retos` };
}
// Partidas a dos o contra el móvil: valen por lo largas que son (secs, según lo que se elija) y por el rival. Contra el móvil,
// ganar da el total y perder por poco también da algo; a dos, lo mismo gane quien gane. No cuentan para los logros,
// pero sí para el plus por variar: también es un juego que se ha elegido.
export const RIVAL_LV = [2, 4, 6, 8, 10], DUO_LV = 5; // a qué nivel de los juegos equivale cada rival
export const DUO = 0.75, WIN = 1, TIE = 0.8, LOSE = 0.7; // resultado, de 0 a 1 (al perder, por lo cerca que se ha quedado)
const duelValue = (secs, rival) => coinsFor(lengthFor(secs), rival ? RIVAL_LV[rival - 1] : DUO_LV);
// Lo más que se puede ganar con el juego id. rival: de 1 a 5, o null a dos
export const duelWorth = (id, secs, rival) => { const p = share(resultOf(rival ? WIN : DUO)); return p ? withPlus(pct(duelValue(secs, rival), p), plusOf(id)) : 0; };
// mine y other: puntos de quien juega contra el móvil y del móvil; a dos, los de cada uno
export function earnDuel({ id, secs, rival, name, mine, other }) {
  const some = rival ? mine > 0 : mine > 0 || other > 0; // sin haber puntuado nada no hay monedas
  const score = !some ? 0 : !rival ? DUO : mine > other ? WIN : mine === other ? TIE : (LOSE * mine) / other;
  const plus = plusOf(id), r = settle(duelValue(secs, rival), score, (base) => [plus && [`Por variar (+${plus} %)`, pct(base, plus)]]);
  if (r.base) { const L = get('logros', {}); gasta(L.us, id); set('logros', L); }
  return { ...r, duel: !rival ? 'Partida jugada' : mine > other ? 'Victoria' : mine === other ? 'Empate' : 'Derrota',
    what: rival ? `Partida contra ${name}` : 'Partida a dos' };
}
export const ARTICLE = 200;
export const earnArticle = (ok, q) => ({ ...settle(ARTICLE, ok / q, () => []), what: 'Artículo del día' });

// ---------------- Cómo se cuenta ----------------
const row = (a, b, cls = '') => `<span class="${cls}">${a}</span><b class="${cls}">${b}</b>`;
// Cuadro del premio: el total y, debajo, de dónde sale. Si no hay monedas, dice desde dónde se ganan
export function rewardBox(r) {
  if (!r.n) return `<div class="reward rw none"><div class="rw-rows">${row(r.what, `hasta ${num(r.value)}`)}</div><p>Esta vez sin monedas: ${r.duel ? 'se ganan al vencer o al quedar cerca del rival' : `se ganan al hacer bien al menos ${NEED[lowest().name]}`}.</p></div>`;
  return `<div class="reward rw"><div class="rw-top">${COIN}<b>+${coinsTxt(r.n)}</b></div><div class="rw-rows">${
    row(r.what, `hasta ${num(r.value)}`, 'dim')}${row(`${r.duel || `Resultado: ${r.result.name.toLowerCase()}`} (${r.part} %)`, num(r.base))}${r.extras.map(([a, n]) => row(a, '+' + num(n), 'plus')).join('')}</div></div>`;
}
// Cuántas monedas se dibujan cayendo (de 1 a 5)
export const rain = (r) => (r.n ? Math.max(1, Math.round(r.part / 20)) : 0);
