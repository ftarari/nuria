// Almacenamiento local. Solo sale del dispositivo, cifrado, si se unen varios (js/union/)
import { dayKey, addDays } from './util.js';
import { CANDADOS, PIDEN } from './candados-datos.js';
import { nuevo, mueve } from './niveles.js';

const P = 'nuria.';
const mem = {};
export function get(k, def) {
  try { const v = localStorage.getItem(P + k); return v == null ? (k in mem ? mem[k] : def) : JSON.parse(v); }
  catch (e) { return k in mem ? mem[k] : def; }
}
export function set(k, v) {
  mem[k] = v;
  try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; /* sin almacenamiento: seguimos en memoria */ }
}
export function del(k) { delete mem[k]; try { localStorage.removeItem(P + k); } catch (e) {} }

export const THEMES = {
  guadalcanal: { name: 'Guadalcanal', short: 'Guadalcanal' },
  semanasanta: { name: 'Semana Santa de Sevilla', short: 'Semana Santa' },
  betis: { name: 'Real Betis', short: 'Betis' },
  pintura: { name: 'Pintura española e italiana', short: 'Pintura' },
  cine: { name: 'Cine clásico', short: 'Cine' },
  musica: { name: 'Música', short: 'Música' },
  mio: { name: 'Lo mío', short: 'Lo mío' }, // las fotos y canciones que añade Nuria (mio.js): solo sale donde sirven
};
export const FAMS = {
  lang: { name: 'Lenguaje' },
  mem: { name: 'Memoria y percepción' },
  razon: { name: 'Atención y razonamiento' },
  coord: { name: 'Coordinación' },
};

const DEFAULTS = {
  themes: { guadalcanal: 2, semanasanta: 2, betis: 2, pintura: 2, cine: 2, musica: 2, mio: 2 },
  fams: { lang: 2, mem: 2, razon: 2, coord: 2 },
  memTime: 'libre',  // 'libre' (tú decides) | 'auto' (pasa solo, sin cuenta atrás)
  showTimer: false,
  confirm: false,
  textSize: 1,
  reduceMotion: false, // ajuste antiguo (hasta la v2.7); ahora manda «motion»
  // Personalización (ver tema.js)
  palette: 'olivar', // paleta de colores
  mode: 'claro',     // 'claro' | 'oscuro' | 'auto' (como el móvil)
  font: 'clasica',   // tipografía
  pattern: 'laceria', // dibujo del azulejo
  motion: null,      // 'vivo' | 'normal' | 'poco'; sin elegir, normal (o ninguno si el móvil pide reducirlo)
  haptic: false,     // vibración corta al colocar piezas
  off: {},           // juegos que no se quieren ver: { id: 1 }
  clock: {},         // juegos que se juegan con reloj: { id: 1 }. Sin nada elegido, ninguno
  todos: false,      // «Abrir todos los juegos», también los que guardan los vecinos (candados.js)
  fav: [],           // juegos favoritos, en el orden en que se han marcado
  mias: {},          // temas en los que solo salen las fotos de Nuria, y no las de la app: { tema: 1 } (content.js)
  noHelp: {},        // juegos cuyas instrucciones ya no salen al empezar («Ocultar en adelante»): { id: 1 }
  retos: 6,          // los que trae la misión de cada día
  musica: true,      // música tranquila de fondo (musica-fondo.js)
  musicaVol: 1,      // 0 baja | 1 normal | 2 alta
  efectos: true,     // al acertar, al ganar monedas y al terminar (efectos.js)
  fichas: true,      // golpecito al colocar piezas
  sound: true,       // todo el sonido. Sin él, los juegos de música no salen en la misión ni en los juegos al azar
};
export function settings() {
  const { missionLen, ...s } = get('settings', {});
  // Hasta la 6.6 la misión era de 8, 10 o 12 retos, más cortos que los de ahora: se cambia por la que dura lo mismo
  if (missionLen && !s.retos) s.retos = { 8: 5, 12: 8 }[missionLen] || 6;
  return { ...DEFAULTS, ...s, themes: { ...DEFAULTS.themes, ...(s.themes || {}) }, fams: { ...DEFAULTS.fams, ...(s.fams || {}) }, off: { ...(s.off || {}) }, clock: { ...(s.clock || {}) }, noHelp: { ...(s.noHelp || {}) }, mias: { ...(s.mias || {}) }, modo: { ...(s.modo || {}) }, fav: Array.isArray(s.fav) ? [...s.fav] : [] };
}
export function saveSettings(s) { set('settings', s); }

// Desde la 7.1 algunos juegos son uno solo: aquí está en cuál han quedado los de antes. Lo que se había elegido en ellos (favorito,
// quitado, reloj, nivel) pasa al nuevo una vez, al abrir la app o al recuperar una copia; el historial se queda como estaba y se suma
// al leerlo (progreso.js)
export const JUNTOS = { recordar: 'memoria', emparejar: 'memoria', donde: 'memoria', secuencia_img: 'memoria', atril: 'formar', vecinas: 'formar', parejas_son: 'parejas' };
// Los de música que se quitaron en la 9.0 y el que ocupa el sitio de cada uno. Son otros juegos, así que solo pasa que fuera favorito:
// ni el nivel ni las estadísticas dicen nada del nuevo
const EN_SU_SITIO = { melodia: 'tocar', distinto: 'cambiada' };
export const ahora = (id) => JUNTOS[id] || id;
// Un juego con dos opciones guarda lo de la segunda (nivel, reloj, instrucciones) con otra clave: «parejas:sonidos». De qué juego es una clave
export const juegoDe = (clave) => ahora(String(clave).split(':')[0]);
// El nivel de cada juego, del 1 al 50: el mismo en la misión, en Juegos y al azar. Nadie lo elige: se empieza en el 1 y lo mueve cada
// partida (niveles.js). Van en «niveles», con las últimas partidas de cada uno, que es de donde sale por qué se está en él (porque.js).
// Hasta la 12.9 había diez, en «gameLv», y se podían elegir: se quedan guardados, pero ya solo dicen a qué se ha jugado alguna vez
export const nivelJuego = (clave) => ({ ...nuevo(), ...get('niveles', {})[clave] });
// Apunta una partida y devuelve lo que se lleva ahora. jugado: en qué nivel era, si no es el que se lleva (una que estaba a medias)
export function mueveNivel(clave, acierto, como) { const m = get('niveles', {}), e = mueve({ ...nuevo(), ...m[clave] }, acierto, como); m[clave] = e; set('niveles', m); return e; }
// de: de dónde se lee y dónde se guarda. Sin decir nada, en este aparato; alFormato() lo hace con lo que llega de otro (js/union/)
const AQUI = { get, set, del };
function junta({ get, set, del } = AQUI) {
  const s = get('settings', null), lv = get('gameLv', null), du = get('duelos', null), viejos = [...Object.keys(JUNTOS), ...Object.keys(EN_SU_SITIO)];
  const nuevos = ['memoria', 'formar']; // «Parejas» ya estaba: lo suyo se queda como esté
  const tiene = (o) => isObj(o) && viejos.some((id) => id in o), quita = (o) => viejos.forEach((id) => delete o[id]), de = (n) => viejos.filter((id) => JUNTOS[id] === n);
  if (isObj(s) && ((Array.isArray(s.fav) && s.fav.some((id) => viejos.includes(id))) || tiene(s.off) || tiene(s.clock) || tiene(s.noHelp))) {
    if (Array.isArray(s.fav)) {
      if (s.fav.includes('parejas_son') && !s.fav.includes('parejas')) s.modo = { parejas: 'parejas:sonidos', ...(s.modo || {}) }; // se abrirá por los sonidos
      s.fav = [...new Set(s.fav.map((id) => EN_SU_SITIO[id] || ahora(id)))];
    }
    // Solo se queda quitado si lo estaban todos; las instrucciones, que son otras, vuelven a salir
    if (isObj(s.off)) { nuevos.forEach((n) => { if (de(n).every((id) => s.off[id])) s.off[n] = 1; }); quita(s.off); }
    if (isObj(s.clock)) { if (de('formar').some((id) => s.clock[id])) s.clock.formar = 1; if (s.clock.parejas_son) s.clock['parejas:sonidos'] = 1; quita(s.clock); }
    if (isObj(s.noHelp)) quita(s.noHelp);
    set('settings', s);
  }
  if (tiene(lv)) {
    // Se empieza en la media de los niveles que se llevaban. En el de memoria, uno menos: pregunta por más cosas a la vez
    nuevos.forEach((n) => { const l = de(n).map((id) => lv[id] && +lv[id].level).filter((x) => x > 0); if (l.length && !lv[n]) lv[n] = { level: Math.max(1, Math.round(l.reduce((a, x) => a + x, 0) / l.length) - (n === 'memoria' ? 1 : 0)), lowRun: 0 }; });
    if (lv.parejas_son && !lv['parejas:sonidos']) lv['parejas:sonidos'] = lv.parejas_son;
    quita(lv); set('gameLv', lv);
  }
  // Los mejores tiempos y el nivel más alto de «Parejas de sonidos»
  const pasa = (o) => { if (!isObj(o) || !o.parejas_son) return false; o['parejas:sonidos'] ??= o.parejas_son; delete o.parejas_son; return true; };
  const ti = get('times', null), lo = get('logros', null); if (pasa(ti)) set('times', ti); if (isObj(lo) && pasa(lo.nv)) set('logros', lo);
  // Partidas a dos: se suman las ganadas, empatadas y perdidas, y las que estaban a medias se pierden
  // («Parejas de sonidos» sigue siendo una partida aparte entre varios: se queda con lo suyo)
  const deDos = Object.keys(JUNTOS).filter((id) => id !== 'parejas_son'), hayDos = (o) => isObj(o) && deDos.some((id) => id in o), quitaDos = (o) => deDos.forEach((id) => delete o[id]);
  const suma = (o) => { if (!hayDos(o)) return; for (const id of deDos) for (const k in o[id] || {}) { const n = o[ahora(id)] ||= {}, v = o[id][k]; n[k] = Array.isArray(v) ? v.map((x, i) => x + ((n[k] || [])[i] || 0)) : v + (n[k] || 0); } quitaDos(o); };
  if (isObj(du)) {
    const antes = JSON.stringify(du); suma(du.bot); Object.values(du.dos || {}).forEach(suma);
    if (hayDos(du.lv)) { du.lv.formar ||= du.lv.atril || du.lv.vecinas; } ['lv', 'opts', 'save'].forEach((k) => { if (hayDos(du[k])) quitaDos(du[k]); });
    if (JSON.stringify(du) !== antes) set('duelos', du);
  }
  aVarios({ get, set, del });
  abreLoJugado({ get, set });
  // El curso de música, desde el principio: hasta la 12.9 una lección contaba con solo verla, y ahora hay que dominarla. Una sola vez: con v
  // en 2 ya no se toca. La voz, los sonidos y lo elegido en cada partitura se quedan como estén
  const so = get('solfeo', null); if (isObj(so) && !(so.v >= 2)) { for (const k of ['lec', 'prac', 'notas']) delete so[k]; so.v = 2; set('solfeo', so); }
}
export function alFormato(d) { junta({ get: (k, def) => (k in d ? d[k] : def), set: (k, v) => { d[k] = v; }, del: (k) => { delete d[k]; } }); return d; }
// Un juego al que ya se ha jugado (o que es favorito) no se cierra nunca: ni al llegar los candados, en la 9.1, ni al recuperar una copia
// ni al unir otro aparato. La primera vez se abren además los que piden los encargos que hubiera y, por cada encargo ya hecho a un vecino, uno
// de los suyos. Se guarda en «abiertos»: { v: 1, l: { juego: 1, o { q: vecino que lo ha abierto, d: día, n: 1 mientras no se estrene } } }
export function abreLoJugado({ get, set } = AQUI) {
  const a = get('abiertos', null), nuevo = !isObj(a) || !isObj(a.l), l = nuevo ? {} : a.l, falta = CANDADOS.filter(([id]) => !l[id]); if (!falta.length) return;
  const si = new Set(), mete = (o) => { if (isObj(o)) for (const k in o) si.add(juegoDe(k)); }, s = get('settings', null), c = get('clasicos', null), lo = get('logros', null);
  for (const D of [...Object.values(get('days', null) || {}), ...Object.values(get('dias', null) || {})]) if (isObj(D)) { mete(D.ex); mete(D.ab); }
  for (const k of ['gameLv', 'niveles', 'times', 'tiempos']) mete(get(k, null)); if (isObj(lo)) { mete(lo.nv); mete(lo.nv50); } if (isObj(c)) for (const k of ['cuenta', 'save', 'lv']) mete(c[k]);
  if (isObj(s) && Array.isArray(s.fav)) s.fav.forEach((id) => si.add(id));
  if (nuevo) {
    const p = get('pueblo', null), otros = get('pueblos', null), por = {};
    for (const t of [p, ...(Array.isArray(otros) ? otros : [])]) if (isObj(t) && isObj(t.encargos)) {
      for (const q in t.encargos.por || {}) por[q] = (por[q] || 0) + (+t.encargos.por[q] || 0);
      for (const e of Array.isArray(t.encargos.l) ? t.encargos.l : []) if (e && PIDEN[e.i]) si.add(PIDEN[e.i]);
    }
    for (const [id, q] of CANDADOS) if (por[q] > 0 && !si.has(id)) { por[q]--; si.add(id); }
  }
  let hay = nuevo; for (const [id] of falta) if (si.has(id)) { l[id] = 1; hay = true; }
  if (hay) set('abiertos', { v: 1, l });
}
// Hasta la 7.2, los juegos a dos guardaban lo suyo en «duelos». Ahora van con los de mesa, en «clasicos»: pasan los nombres, el nivel del
// rival y las partidas ganadas; las que estaban a medias se pierden
function aVarios({ get, set, del }) {
  const du = get('duelos', null); if (!isObj(du)) return;
  const x = get('clasicos', null) || {}, llano = (n) => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const nombres = (Array.isArray(du.names) ? du.names : []).filter((n) => typeof n === 'string' && n.trim());
  if (nombres.length) { const l = x.nombres || []; x.nombres = [...l, ...nombres.filter((n) => !l.some((y) => llano(y) === llano(n)))]; }
  for (const [id, n] of Object.entries(du.lv || {})) if (n >= 1 && n <= 5) (x.lv ||= {})[id] ||= n;
  const suma = (id, quien, van, gana) => { const c = (x.cuenta ||= {})[id] ||= {}, r = c[quien] ||= [0, 0]; r[0] += van; r[1] += gana; };
  for (const [par, juegos] of Object.entries(du.dos || {})) for (const [id, r] of Object.entries(juegos || {})) { const van = Object.values(r).reduce((a, n) => a + (+n || 0), 0); for (const q of par.split('|')) suma(id, q, van, +r[q] || 0); }
  if (nombres[0]) for (const [id, l] of Object.entries(du.bot || {})) for (const r of Object.values(l || {})) if (Array.isArray(r)) suma(id, llano(nombres[0]), r.reduce((a, n) => a + (+n || 0), 0), +r[0] || 0);
  set('clasicos', x); del('duelos');
}

// Estado del día: la misión y lo último que ha salido, para no repetir
export function day() {
  const k = dayKey();
  let d = get('day', null);
  if (!d || d.date !== k) {
    d = { date: k, mission: { idx: 0, results: [], done: false }, free: 0, lastEx: [], lastTheme: [], lastFam: [] };
    set('day', d);
  }
  return d;
}
export function saveDay(d) { set('day', d); }

// Registro agregado por día (compacto), en «dias». Las entradas de fam, th y ex guardan n (retos), s (suma de aciertos), ms (tiempo, con un
// tope de 3 min por reto), l (suma de niveles), t (tiempo real) y mx (nivel más alto que ha salido bien). El día guarda además md (misión,
// libre o juego suelto), xt (cada juego por temática), ab (partidas dejadas a medias), lv (cada juego por niveles: [partidas, suma de
// aciertos, las que han salido bien]), su (niveles subidos), art (artículos) y mu (la Sala de música, que lo lleva js/solfeo/).
// Empezó de cero en la 13.0, con los cincuenta niveles. Lo de antes sigue en «days», que ya no cambia: solo sirve para la racha
const newDay = () => ({ v: 2, n: 0, s: 0, ok: 0, ms: 0, dur: 0, maxL: 0, fam: {}, th: {}, ex: {}, mis: 0, coordMs: 0, coordN: 0 });
// Cambia el día de hoy: f recibe lo que lleva
// f cambia lo de hoy. Todo lo que se apunte en un día, también la música, pasa por aquí: así el día está siempre entero
export function hoy(f) { const dias = get('dias', {}), k = dayKey(), D = dias[k] = { ...newDay(), ...dias[k] }; f(D); set('dias', dias); return D; }
const marca = (f) => { const m = get('marcas', {}); f(m); set('marcas', m); };
const r3 = (x) => Math.round(x * 1000) / 1000;
const MAXT = 2 * 3600000;
// clave: el juego, con su opción si tiene, para la cuenta por niveles. Un reto abreviado de la misión es más fácil de lo que toca: no entra en ella
export function record(r) {
  const ms = Math.min(r.ms, 180000), t = Math.round(Math.min(r.ms, MAXT));
  const D = hoy((D) => {
    D.n++; if (r.sube) D.su = (D.su || 0) + r.sube; D.s = r3(D.s + r.score); D.ok += r.score >= 0.6 ? 1 : 0; D.ms += ms;
    D.maxL = Math.max(D.maxL, r.level);
    const add = (o, key) => {
      if (!key) return;
      const x = o[key] || (o[key] = { n: 0, s: 0, ms: 0, l: 0 });
      x.t = (x.t ?? x.ms) + t;
      x.n++; x.s = r3(x.s + r.score); x.ms += ms; x.l += r.level;
      if (r.score >= 0.6) x.mx = Math.max(x.mx || 0, r.level);
    };
    add(D.fam, r.fam); add(D.th, r.theme || '-'); add(D.ex, r.ex);
    if (r.theme) { const X = D.xt || (D.xt = {}); const e = X[r.ex] || (X[r.ex] = {}); const c = e[r.theme] || (e[r.theme] = [0, 0, 0]); c[0]++; c[1] = r3(c[1] + r.score); c[2] += r.level; }
    if (r.mode) { const M = D.md || (D.md = {}); const m = M[r.mode] || (M[r.mode] = [0, 0, 0]); m[0]++; m[1] = r3(m[1] + r.score); m[2] += t; }
    if (r.clave && !r.corto) { const X = (D.lv ||= {})[r.clave] ||= {}, c = X[r.level] ||= [0, 0, 0]; c[0]++; c[1] = r3(c[1] + r.score); if (r.score >= 0.6) c[2]++; }
    if (r.fam === 'coord') { D.coordMs += ms; D.coordN++; }
  });
  // Elementos recientes para no repetir
  if (r.items && r.items.length) {
    const rec = get('recent', []);
    const t = Date.now();
    for (const id of r.items) rec.push([id, t]);
    set('recent', rec.slice(-600));
  }
  marca((m) => { m.maxLevel = Math.max(m.maxLevel || 0, r.level); m.mostInDay = Math.max(m.mostInDay || 0, D.n); });
}
// Partida que se deja sin terminar: no cuenta como reto ni para el acierto, solo como uso del juego
export function recordLeft(ex, ms) {
  hoy((D) => { const a = (D.ab ||= {})[ex] ||= [0, 0]; a[0]++; a[1] += Math.round(Math.min(ms, MAXT)); });
}
// Tiempos de los juegos con reloj, por juego y nivel: b (mejor), n (partidas), s (suma) y d (día del mejor).
// Solo se guardan los de las partidas que salen bien, para que terminar antes de tiempo no sea un récord.
export function recordTime(ex, level, ms, score) {
  const all = get('tiempos', {});
  const cur = all[ex] && all[ex][level];
  const prev = cur ? cur.b : null;
  if (score < 0.6) return { prev, saved: false, best: false };
  const x = cur || { b: Infinity, n: 0, s: 0 };
  const best = ms < x.b;
  if (best) { x.b = Math.round(ms); x.d = dayKey(); }
  x.n++; x.s += Math.round(ms);
  (all[ex] || (all[ex] = {}))[level] = x;
  set('tiempos', all);
  return { prev, saved: true, best };
}
export function addDuration(ms, mode) {
  if (ms < 3000) return;
  hoy((D) => { D.dur += Math.min(ms, 3 * 3600000); });
  marca((m) => { m.longestSession = Math.max(m.longestSession || 0, ms); });
}
export function markMission() { hoy((D) => { D.mis = 1; }); }
// Un artículo leído, con sus preguntas, también cuenta como actividad del día (art: { n artículos, q preguntas, ok aciertos })
export function markArticle(ok, q) {
  hoy((D) => { const x = D.art ||= { n: 0, q: 0, ok: 0 }; x.n++; x.q += q; x.ok += ok; });
}
export function recentSet(hours = 72) {
  const lim = Date.now() - hours * 3600000;
  return new Set(get('recent', []).filter(([, t]) => t > lim).map(([id]) => id));
}
// Si se ha jugado alguna vez, con esta versión o con una de antes
export const estrenada = () => [get('dias', {}), get('days', {})].some((d) => Object.keys(d).length > 0);
// Los días seguidos, también los de antes de la 13.0. Cuentan los retos, los artículos y lo que se haga en la Sala de música
export function streak() {
  const antes = get('days', {}), dias = get('dias', {});
  const activo = (D) => !!D && (D.n > 0 || !!D.art || !!D.mu), active = (k) => activo(dias[k]) || activo(antes[k]);
  let k = dayKey();
  if (!active(k)) k = addDays(k, -1);
  let n = 0;
  while (active(k)) { n++; k = addDays(k, -1); }
  const best = get('best', {});
  if (n > (best.bestStreak || 0)) { best.bestStreak = n; set('best', best); }
  return n;
}
export function resetAll() {
  abreLoJugado(); // los juegos que ya estaban abiertos lo siguen estando
  for (const k of ['dias', 'days', 'recent', 'marcas', 'best', 'day', 'tiempos', 'times']) del(k);
  const N = get('niveles', null); if (N) { for (const k in N) N[k] = { ...nuevo(), n: N[k].n }; set('niveles', N); } // cada juego sigue en su nivel, sin las partidas
  const so = get('solfeo', null); if (isObj(so)) { delete so.his; for (const k in so.prac || {}) so.prac[k] = { ...nuevo(), n: so.prac[k].n }; set('solfeo', so); } // y la música, igual: por donde iba, sin los intentos
  if (!get('union', null)) del('unionAntes'); // separado de los demás, lo que se borra aquí no se borra en ellos si se vuelve a unir
}

// Copia de seguridad: todo el progreso en un archivo para pasarlo a otro móvil
// Versión 2: el pueblo pasa a 10 × 10. Versión 3: retícula fina, con lista de edificios y calles.
// Versión 4: terreno ampliable, con alturas y ríos. Las copias de versión 1 a 3 se siguen pudiendo recuperar: el pueblo se convierte al abrirlo.
// «pueblo» es el que está abierto y «pueblos», los demás: las copias que no lo traen tenían uno solo.
// Al añadir una clave hay que decidir también cómo se junta lo de dos aparatos: js/union/mezcla.js, al final (si no se dice nada y ha
// cambiado en los dos, se queda lo de este). Y si cambia la forma de algo ya guardado, el cambio va en junta(), que también se le hace a lo que llega
export const BACKUP_KEYS = ['settings', 'dias', 'days', 'marcas', 'best', 'recent', 'day', 'niveles', 'gameLv', 'tiempos', 'times', 'pueblo', 'pueblos', 'logros', 'articulos', 'duelos', 'clasicos', 'juntos', 'personajes', 'retales', 'armario', 'solfeo', 'abiertos', 'mosaicos'];
// Lo que no traen las copias de versiones anteriores: al recuperar una de esas, se queda lo que haya
const NUEVAS = new Set(['niveles', 'dias', 'tiempos', 'marcas', 'juntos', 'retales', 'armario', 'solfeo', 'mosaicos']);
const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
export function exportProgress() {
  const data = {};
  for (const k of BACKUP_KEYS) { const v = get(k, undefined); if (v !== undefined) data[k] = v; }
  return { app: 'nuria', tipo: 'copia', version: 4, fecha: new Date().toISOString(), data };
}
// Comprueba el archivo antes de tocar nada; devuelve la fecha de la copia
export function checkBackup(obj) {
  if (!isObj(obj) || obj.app !== 'nuria' || obj.tipo !== 'copia' || !isObj(obj.data)) throw new Error('Este archivo no es una copia de NurIA.');
  if (obj.version > 4) throw new Error('Esta copia es de una versión más nueva de NurIA. Actualiza la app y vuelve a intentarlo.');
  const d = obj.data;
  for (const k of ['settings', 'dias', 'days', 'marcas', 'best', 'day', 'niveles', 'gameLv', 'tiempos', 'times', 'pueblo', 'logros', 'articulos', 'duelos', 'clasicos', 'juntos', 'personajes', 'retales', 'armario', 'abiertos', 'mosaicos']) if (k in d && !isObj(d[k])) throw new Error('La copia está dañada y no se puede recuperar.');
  if (d.personajes && 'lista' in d.personajes && !Array.isArray(d.personajes.lista)) throw new Error('La copia está dañada y no se puede recuperar.');
  if (d.retales && !(d.retales.n >= 0)) throw new Error('La copia está dañada y no se puede recuperar.');
  if (d.abiertos && !isObj(d.abiertos.l)) throw new Error('La copia está dañada y no se puede recuperar.');
  if ('recent' in d && !Array.isArray(d.recent)) throw new Error('La copia está dañada y no se puede recuperar.');
  if ('pueblos' in d && !Array.isArray(d.pueblos)) throw new Error('La copia está dañada y no se puede recuperar.');
  for (const t of [...(d.pueblo ? [d.pueblo] : []), ...(d.pueblos || [])]) if (!(isObj(t) && (Array.isArray(t.objs) || Array.isArray(t.grid)) && typeof t.plata === 'number')) throw new Error('La copia está dañada y no se puede recuperar.');
  const f = new Date(obj.fecha);
  return isNaN(f) ? null : f;
}
// Sustituye el progreso de este móvil por el de la copia
export function importProgress(obj) {
  checkBackup(obj);
  const ya = 'abiertos' in obj.data ? null : get('abiertos', null); // una copia de antes de los candados abre los que le tocan, y los de aquí siguen abiertos
  const so = obj.data.solfeo, yo = get('solfeo', null), curso = isObj(so) && !(so.v >= 2) && isObj(yo) && yo.v >= 2 ? yo : null;
  for (const k of BACKUP_KEYS) { if (k in obj.data) set(k, obj.data[k]); else if (!NUEVAS.has(k)) del(k); }
  // Una copia de antes del curso nuevo no trae por dónde se va en él, así que se sigue por donde se iba, como en los niveles de los juegos
  if (curso) { const c = { ...so }; for (const k of ['v', 'lec', 'prac', 'notas', 'vis', 'reps', 'rep', 'hab', 'his']) { delete c[k]; if (k in curso) c[k] = curso[k]; } set('solfeo', c); }
  del('union'); del('unionAntes'); // con lo de la copia, este aparato va otra vez por su cuenta: si no, lo viejo se llevaría por delante lo de los demás (js/union/)
  for (const k of ['puebloFoto', 'pueblosFotos']) del(k); // eran las de los pueblos que había antes; se hacen otras al entrar
  junta();
  if (ya && ya.l) set('abiertos', { v: 1, l: { ...get('abiertos', { l: {} }).l, ...ya.l } });
}
junta();
