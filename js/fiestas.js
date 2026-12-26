// Qué fiesta celebra el pueblo. Por defecto manda el calendario; en los ajustes del pueblo se puede elegir otra o ninguna.
// Aquí solo se decide cuál toca: lo que se ve está en js/pueblo-fiestas.js, js/pueblo-navidad.js, js/pueblo-reyes.js, js/pueblo-semana.js, js/pueblo-ferial.js, js/pueblo-romeria.js y js/pueblo-coronacion.js.
import { get, set } from './store.js';
import { town, ERMITA, iglesiaMayor } from './pueblo-datos.js';
import { anexo } from './anexos.js';
import { pascua, HERMANDADES, hermandad, deEseDia, porSemana } from './semana-santa.js';

const dia = (a, m, d, h = 0) => new Date(a, m - 1, d, h), suma = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const finDeAgosto = (a) => { const d = dia(a, 8, 31); return suma(d, -d.getDay()); }; // el último domingo de agosto
const finDeMes = (a, m) => { const d = dia(a, m + 1, 0); return suma(d, -((d.getDay() + 1) % 7)); }; // el último sábado
// de(a), a(a): cuándo empieza y cuándo acaba la que empieza en el año a. que: lo que se ve en el pueblo · aviso: al entrar la
// primera vez · ver: adónde lleva el botón de la estrella · pide: el edificio sin el que no se celebra, con sin, que lo explica ·
// otra: si cae dos veces al año, en qué cambia la segunda · solo: el único año en que la trae el calendario ·
// gran: su gran acto, que en la Agenda va con nombre y hora: { nombre, corto: en la tarjeta de Inicio, de(a): cuándo sale, hora: cómo se
// dice, ahora: mientras se ve, si no es «Ahora», donde, ic: su icono, sale: lo que se avisa al empezar, dice: con qué texto, verla: en el botón, sigue: [título, texto] de los otros días }
export const FIESTAS = [
  { id: 'navidad', nombre: 'Navidad', aviso: 'Ya es Navidad en el pueblo', ver: 'el belén', que: 'Luces en las calles, un belén, un coro de villancicos y los vecinos abrigados.', de: (a) => dia(a, 12, 8), a: (a) => dia(a + 1, 1, 5, 18) },
  { id: 'reyes', nombre: 'Noche de Reyes', aviso: 'Ya llegan los Reyes Magos', ver: 'la cabalgata', que: 'Los Reyes Magos recorren las calles en sus carrozas y tiran caramelos.', de: (a) => dia(a, 1, 5, 18), a: (a) => dia(a, 1, 7), // y todo el día 6
    gran: { nombre: 'Cabalgata de los Reyes Magos', corto: 'Cabalgata', de: (a) => dia(a, 1, 5, 18), hora: 'a las 18:00', donde: 'por las calles del pueblo', ic: 'reyes', sale: 'Ya sale la cabalgata', dice: 'Melchor, Gaspar y Baltasar recorren las calles con sus pajes, los camellos y el Cartero Real.', verla: 'Verla', sigue: ['Día de Reyes', 'Los Reyes siguen todo el día por las calles.'] } },
  { id: 'feria', nombre: 'Feria', aviso: 'Ya es feria en Guadalcanal', ver: 'la feria', que: 'Casetas, farolillos, caballos, noria y sevillanas, y los vecinos vestidos para la feria.', de: (a) => suma(finDeAgosto(a), -4), a: (a) => suma(finDeAgosto(a), 1) }, // de miércoles a domingo
  { id: 'semana', nombre: 'Semana Santa', aviso: 'Ya es Semana Santa en el pueblo', ver: 'la procesión', que: 'Cada día sale una hermandad, con sus nazarenos, sus pasos y su banda.', pide: 'iglesia', sin: 'Para celebrar la Semana Santa hace falta una iglesia, que es de donde salen las procesiones.', de: (a) => suma(pascua(a), -7), a: (a) => suma(pascua(a), 1) },
  { id: 'romeria', nombre: 'Romería', aviso: 'Es la romería de Guaditoca', ver: 'la romería', que: 'La Virgen de Guaditoca sale de su ermita, en medio del campo, y viene al pueblo con los romeros a pie, a caballo y en carretas.', pide: ERMITA, sin: 'Para celebrar la romería hace falta la ermita, que se construye en medio del campo.', de: (a) => suma(finDeMes(a, 4), -1), a: (a) => suma(finDeMes(a, 4), 2), // de viernes a domingo
    otra: { va: 'sube', que: 'La Virgen de Guaditoca vuelve del pueblo a su ermita, en medio del campo, con los romeros a pie, a caballo y en carretas.', de: (a) => suma(finDeMes(a, 9), -1), a: (a) => suma(finDeMes(a, 9), 2) } },
  { id: 'coronacion', nombre: 'Coronación de la Virgen', aviso: 'Hoy coronan a la Virgen de Guaditoca', ver: 'la coronación', que: 'El arzobispo de Sevilla corona a la Virgen de Guaditoca en la plaza y, después, sale en procesión por las calles.', pide: 'iglesia', sin: 'Para celebrar la coronación hace falta una iglesia, porque el altar se pone cerca de ella.', solo: 2027, de: (a) => dia(a, 7, 3), a: (a) => dia(a, 7, 5), // el sábado 3 de julio de 2027 por la tarde; no se ha dicho la hora. Aquí, todo ese día y el siguiente
    gran: { nombre: 'Coronación de la Virgen de Guaditoca', corto: 'Coronación', de: (a) => dia(a, 7, 3), hora: 'por la tarde', ahora: 'Hoy', donde: 'en la plaza y por las calles del pueblo', ic: 'coronacion', sale: 'Hoy es la coronación', dice: 'El arzobispo de Sevilla corona a la Virgen de Guaditoca y, después, sale en procesión.', verla: 'Verla', sigue: ['Coronación de la Virgen', 'El pueblo lo sigue celebrando, y puedes volver a verla.'] } },
];
const losAnyos = (f, L) => (f.solo ? L.filter((a) => a === f.solo) : L); // en qué años de esos cae
const VECES = FIESTAS.flatMap((f) => (f.otra ? [f, { ...f, ...f.otra }] : [f]));
const porId = Object.fromEntries(FIESTAS.map((f) => [f.id, f]));

// La que toca por calendario en esa fecha, con cuándo acaba
function toca(fecha) { const y = fecha.getFullYear(); for (const f of VECES) for (const a of losAnyos(f, [y - 1, y])) if (fecha >= f.de(a) && fecha < f.a(a)) return { f, fin: f.a(a), a }; return null; }
export const fiesta = (fecha = new Date()) => { const t = toca(fecha); return t && t.f.id; };

// ---------------- Lo que se ha elegido ----------------
// auto: la del calendario · no: ninguna · o el nombre de una, sea la fecha que sea
export const elegida = () => { const e = get('puebloFiesta', 'auto'); return e === 'no' || porId[e] ? e : 'auto'; };
export const elige = (e) => set('puebloFiesta', e);
// ¿Le falta a este pueblo el edificio que pide esa fiesta?
export const falta = (id) => { const p = porId[id] && porId[id].pide; if (!p) return false; const t = town(); return p === ERMITA ? !t.ermita : !iglesiaMayor(t); }; // vale cualquiera de las iglesias
// Lo que se ve ahora en el pueblo. En Semana Santa lleva detrás la hermandad, y «montada» si ese día solo se ven sus pasos:
// 'semana:verdes'. En la romería, hacia dónde va: 'romeria:baja' al pueblo y 'romeria:sube' a la ermita. Con un añadido abierto (js/anexos.js),
// 'aparte': manda él, haya lo que haya elegido
export const deHoy = (fecha = new Date()) => { if (anexo()) return 'aparte'; const e = elegida(), f = e === 'auto' ? fiesta(fecha) : e === 'no' ? null : e; return !f || falta(f) ? null : f === 'semana' ? `semana:${quienSale(fecha).join(':')}` : f === 'romeria' ? `romeria:${haciaDonde(fecha)}` : f; };
export const verDe = (id) => { if (id === 'aparte') return anexo() ? anexo().ver : ''; const [f, , montada] = String(id).split(':'); return montada ? 'Ver los pasos' : porId[f] ? `Ver ${porId[f].ver}` : ''; };
// Elegida a mano, sale cada día una o siempre la misma
export const saleSiempre = () => { const h = get('puebloHermandad', 'auto'); return hermandad(h) ? h : 'auto'; };
export const eligeHermandad = (h) => set('puebloHermandad', h);
export const LAS_HERMANDADES = HERMANDADES.map((h) => [h.id, h.nombre]);
// La romería, a mano: la que baja al pueblo o la que vuelve a la ermita
export const LAS_ROMERIAS = [['baja', 'De la ermita al pueblo'], ['sube', 'Del pueblo a la ermita']];
export const romeriaElegida = () => (get('puebloRomeria', 'baja') === 'sube' ? 'sube' : 'baja');
export const eligeRomeria = (r) => set('puebloRomeria', r);
function haciaDonde(fecha) { const t = elegida() === 'auto' && toca(fecha); return t ? t.f.va || 'baja' : romeriaElegida(); }
function quienSale(fecha) { if (elegida() === 'auto') { const q = deEseDia(fecha); if (q) return q.sale ? [q.id] : [q.id, 'montada']; } const h = saleSiempre(); return [h === 'auto' ? porSemana(fecha) : h]; }
const hoySale = (fecha) => { const [id, montada] = quienSale(fecha), h = hermandad(id); return montada ? 'Hoy no sale ninguna hermandad: se ven montados los pasos del Miércoles Santo.' : `${elegida() === 'auto' ? `${h.dia}. ` : ''}${h.que} En Guadalcanal, la salida es a ${h.hora}.`; };

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], pon = (d) => `${d.getDate()} de ${MES[d.getMonth()]}`;
// Una frase con lo que hay puesto y hasta cuándo, para los ajustes
export function explica(fecha = new Date()) {
  if (anexo()) return anexo().explica; const e = elegida(); if (e === 'no') return 'El pueblo no celebra ninguna fiesta.'; if (e !== 'auto') { const f = porId[e]; return falta(e) ? `${f.sin} En cuanto la construyas, empieza la fiesta.` : `${e === 'romeria' && romeriaElegida() === 'sube' ? f.otra.que : f.que} ${e === 'semana' ? `${hoySale(fecha)} ` : ''}Se queda así hasta que lo cambies.`; }
  const t = toca(fecha); if (t) { const u = new Date(t.fin - 1), hoy = u.getDate() === fecha.getDate() && u.getMonth() === fecha.getMonth(); return `Hoy toca ${t.f.nombre}, hasta ${hoy ? (t.fin.getHours() ? 'esta tarde' : 'esta noche') : `el ${pon(u)}`}. ${falta(t.f.id) ? t.f.sin : t.f.id === 'semana' ? hoySale(fecha) : t.f.que}`; }
  const s = proxima(fecha); return `Hoy no hay ninguna. La próxima es ${s.f.nombre}, desde el ${pon(s.de)}.${falta(s.f.id) ? ` ${s.f.sin}` : ''}`;
}
// El edificio que falta para la fiesta de la que habla esa frase, o null
export function pendiente(fecha = new Date()) { const e = elegida(), t = e === 'auto' && (toca(fecha) || proxima(fecha)), id = e === 'no' ? null : t ? t.f.id : e; return id && falta(id) ? porId[id].pide : null; }
function proxima(fecha) { const y = fecha.getFullYear(); let m = null; for (const f of VECES) for (const a of losAnyos(f, [y, y + 1])) { const de = f.de(a); if (de > fecha && (!m || de < m.de)) m = { f, de }; } return m; }

// El aviso al entrar en el pueblo, una vez por fiesta y año (en Semana Santa, una por hermandad), y otra si falta
// el edificio que pide. Solo si la pone el calendario
export function novedad(fecha = new Date()) {
  const t = !anexo() && elegida() === 'auto' && toca(fecha); if (!t) return null; const no = falta(t.f.id), [h, montada] = t.f.id === 'semana' && !no ? quienSale(fecha) : [], k = `${t.f.id}-${t.a}${t.f.va ? `-${t.f.va}` : ''}${no ? '-falta' : h ? `-${h}${montada ? '-m' : ''}` : ''}`; if (get('puebloFiestaVista', '') === k) return null;
  return { ...t.f, falta: no, aviso: h && !montada ? `${hermandad(h).dia}: ${hermandad(h).nombre}` : t.f.aviso, visto: () => set('puebloFiestaVista', k) };
}
// El Niño no está en el pesebre hasta la noche del 24
export const haNacido = (fecha = new Date()) => { const m = fecha.getMonth(), d = fecha.getDate(); return m === 0 || (m === 11 && (d > 24 || (d === 24 && fecha.getHours() >= 20))) || fiesta(fecha) == null; };
// Las próximas, para la Agenda, cada una con su día: { id, nombre, de, a, ya: si es ahora, falta }. La que se está celebrando va la primera
export function lasQueVienen(fecha = new Date()) {
  const y = fecha.getFullYear(), L = []; for (const f of VECES) for (const a of losAnyos(f, [y - 1, y, y + 1])) { const de = f.de(a), fin = f.a(a); if (fin > fecha) L.push({ id: f.id, nombre: f.va ? 'Vuelta de la romería' : f.nombre, que: f.que, sin: f.sin, pide: f.pide || null, falta: falta(f.id), de, a: fin, ya: de <= fecha, gran: f.gran || null, dia: f.gran ? f.gran.de(a) : de }); }
  return L.sort((p, q) => p.de - q.de).filter((f, i, l) => l.findIndex((g) => g.nombre === f.nombre) === i);
}
// Las que caen ese día, aunque sea unas horas
export const enEseDia = (d) => { const de = dia(d.getFullYear(), d.getMonth() + 1, d.getDate()), a = suma(de, 1), y = d.getFullYear(); return VECES.flatMap((f) => losAnyos(f, [y - 1, y]).filter((n) => f.de(n) < a && f.a(n) > de).map((n) => ({ id: f.id, nombre: f.va ? 'Vuelta de la romería' : f.nombre, de: f.de(n), a: f.a(n), gran: f.gran || null, suDia: !!f.gran && f.gran.de(n) >= de && f.gran.de(n) < a }))); }; // suDia: es el de su gran acto
export const granDe = (id) => { const f = porId[String(id).split(':')[0]]; return (f && f.gran) || null; };
// El gran acto que cae hoy, o null: { id, ...gran, ya: ha empezado, falta }. Solo si las fiestas las pone el calendario
export function granHoy(fecha = new Date()) { if (elegida() !== 'auto') return null; const x = enEseDia(fecha).find((q) => q.suDia); return x ? { id: x.id, ...x.gran, ya: x.de <= fecha && x.gran.de(x.de.getFullYear()) <= fecha, falta: falta(x.id) } : null; }
