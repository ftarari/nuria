// El encargo de Elena, la directora del coro: una plaza donde dar el concierto de Navidad. Aquí están las reglas y los textos; lo que se ve está en
// encargos-pantalla.js, el coro en la plaza, en js/pueblo-coro.js, y el concierto, en js/coro/concierto.js.
//   · Llega por Navidad, después del primer encargo de un vecino. No es de los treinta y dos: no cuenta entre ellos ni guarda ningún juego.
//   · Al conocerla, la plaza se puede construir aunque el pueblo sea pequeño. Vale cualquiera, también una dibujada a mano, y también si ya estaba.
//   · No caduca. Hecho una vez, el coro vuelve a la plaza cada Navidad.
//   · En la plaza está todo el día, pero solo canta a sus horas (CONCIERTOS), por el reloj del dispositivo, o cuando se empieza un concierto a mano.
// Va en t.encargos.coro: { d: el día en que se la conoció, g: el día en que dio las gracias, n: cómo se llama el coro }
import { deHoy } from '../fiestas.js';
import { dayKey } from '../util.js';
import { get } from '../store.js';
import { town, saveTown, byId, price } from '../pueblo-datos.js';
import { esPlaza } from '../libre/trazado.js';
import { mide } from '../libre/plazas.js';
import { apunta } from '../mision.js';

export { ELENA } from '../gente-vecinos.js';
export const MONEDAS = 120, NOMBRE = 'El coro del pueblo', LARGO = 28; // lo que da · cómo se llama el coro mientras no se le ponga otro nombre · letras como mucho
const HUECO = 3.3; // metros libres alrededor del centro para que quepa el coro en una plaza dibujada a mano
export const DE = 'Directora del coro', QUIEN = 'una directora de coro', SOBRE = 'Tiene el repertorio en la cabeza y las contraltos en el corazón.';

export const deCoro = (t) => { const c = t.encargos && t.encargos.coro; return c && typeof c === 'object' ? c : {}; };
export const enNavidad = (fecha) => /^(navidad|reyes)$/.test(deHoy(fecha) || '');
// Cuándo canta: los minutos del día en que empieza cada concierto, y lo que dura
const CONCIERTOS = [12 * 60, 18 * 60, 20 * 60 + 30], DURA = 30, reloj = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, minuto = (f) => f.getHours() * 60 + f.getMinutes();
// ¿Se ha quitado todo del programa? (js/coro/programa.js)
export const mudo = () => !!get('concierto', {}).nada;
export const enHora = (fecha = new Date()) => { const m = minuto(fecha); return !mudo() && CONCIERTOS.some((c) => m >= c && m < c + DURA); };
// { horas: [{ t: '12:00', es: 'ya', 'sig' (el próximo), 'fue' o '' }], dice: cómo va el día, en una frase sin punto }
export function horario(fecha = new Date()) {
  const m = minuto(fecha), sig = CONCIERTOS.find((c) => c > m), ya = mudo() ? null : CONCIERTOS.find((c) => m >= c && m < c + DURA), otro = new Date(fecha); otro.setDate(otro.getDate() + 1);
  return { horas: CONCIERTOS.map((c) => ({ t: reloj(c), es: c === ya ? 'ya' : c === sig && ya == null ? 'sig' : c < m ? 'fue' : '' })), dice: mudo() ? 'No hay nada en su programa' : ya != null ? `Está cantando ahora, hasta las ${reloj(ya + DURA)}` : sig != null ? `Próximo concierto, a las ${reloj(sig)}` : enNavidad(otro) ? `Próximo concierto, mañana a las ${reloj(CONCIERTOS[0])}` : 'Por este año ya no hay más conciertos' };
}
export const LAS_HORAS = CONCIERTOS.map((c) => `a las ${reloj(c)}`).join(', ').replace(/, (?=[^,]*$)/, ' y ');
// ¿Hay ya una plaza donde quepa el coro?
export const hayPlaza = (t) => t.objs.some((o) => o.b === 'plaza') || (t.calles || []).some((c) => esPlaza(c) && mide(c).hondo >= HUECO);
const pequena = (t) => !hayPlaza(t) && (t.calles || []).some(esPlaza);
export const conocida = (t) => !!deCoro(t).d;
// En qué punto está: null (aún no ha venido) · 'busca' · 'sigue' (falta la plaza) · 'gracias' · 'hecho'
export function fase(t) { const c = deCoro(t); if (!c.d) return enNavidad() && (t.encargos || {}).hechos > 0 ? 'busca' : null; return c.g ? 'hecho' : hayPlaza(t) ? 'gracias' : 'sigue'; }
export const falta = (t) => Math.max(0, price(byId.plaza, t) - t.plata);
// ¿Está el coro en la plaza ahora mismo?
export const canta = (t) => enNavidad() && hayPlaza(t);

export const nombre = (t = town()) => deCoro(t).n || NOMBRE;
const guarda = (t, x) => { if (!t.encargos) t.encargos = { v: 1, l: [] }; t.encargos.coro = { ...deCoro(t), ...x }; saveTown(t); };
export function ponNombre(n) { const t = town(), x = String(n || '').replace(/\s+/g, ' ').trim().slice(0, LARGO), c = { ...deCoro(t) }; if (x && x !== NOMBRE) c.n = x; else delete c.n; t.encargos.coro = c; saveTown(t); return nombre(t); }
// Se ha dado con ella
export function conoce(t = town()) { if (conocida(t)) return false; if (!t.open.includes('plaza')) t.open.push('plaza'); guarda(t, { d: dayKey() }); return true; }
// Da las gracias: se paga una sola vez y vale como un encargo para la misión del pueblo
export function cobra(t = town()) { const c = deCoro(t); if (!c.d || c.g || !hayPlaza(t)) return 0; apunta(t.encargos, 'encargo'); t.encargos.hechos = (t.encargos.hechos || 0) + 1; t.plata += MONEDAS; t.total += MONEDAS; guarda(t, { g: dayKey() }); return MONEDAS; }

const concierto = () => (enNavidad() ? 'el concierto de Navidad' : 'nuestros conciertos');
export const TITULO = 'Una plaza para el coro';
export const TXT = {
  hola: (t) => `Soy Elena, la directora del coro. ${hayPlaza(t) ? `Buscábamos una plaza para ${concierto()}, y la vuestra es justo lo que hacía falta.` : `Tenemos ensayado ${concierto()}, pero nos falta lo principal: una plaza donde cantarlo. ¿Nos la haces?`} A ti te hemos guardado un sitio entre las contraltos.`,
  pide: (t) => (pequena(t) ? 'Esa plaza es una monada, pero no cabemos ni quitándonos los gorros. Con una un poco más grande nos arreglamos.' : 'Tenemos los villancicos ensayados y las bufandas rojas planchadas. Solo falta una plaza donde dar el concierto.'),
  gracias: () => `¡Qué plaza tan bonita! Y qué bien suena. ${enNavidad() ? `Cantaremos cada día ${LAS_HORAS}, hasta Reyes. Y si no quieres esperar, empezamos ahora: tu sitio está entre las contraltos.` : 'En Navidad nos tienes aquí cantando, y tu sitio te espera entre las contraltos.'}`,
  coro: () => (mudo() ? 'Nos hemos quedado sin nada en el programa. Elige qué cantamos y empezamos cuando digas.' : `${horario().dice}. ${enHora() ? 'Tu sitio te espera entre las contraltos.' : 'Si no quieres esperar, empieza cuando digas: tu sitio está entre las contraltos.'}`),
  luego: () => 'Volveremos a la plaza por Navidad. Guarda bien la bufanda, que te hará falta.',
};
