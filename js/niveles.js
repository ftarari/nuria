// Los niveles de los juegos: cincuenta, y uno solo por juego, el mismo en la misión, en Juegos y al azar. No se elige: se empieza en el 1 y
// sube o baja según va saliendo. Aquí está cuándo, y qué dificultad tiene cada nivel. No toca nada de la app ni de lo guardado, así que se
// puede probar solo.
export const TOPE = 50;

// ---------------- Qué dificultad tiene cada nivel ----------------
// Hasta la 12.9 había diez niveles. Cada uno se ha partido en cinco: el 1 de antes es el 1 de ahora; el 2, el 6; el 10, el 46; y del 47 al 50
// son algo más difíciles que nada de lo que había. En los de memoria, el 1 de antes es el 11 de ahora, y los diez primeros son más fáciles.
const DE_MEMORIA = new Set(['memoria', 'parejas', 'parejas:sonidos', 'eco']);
export const deMemoria = (clave) => DE_MEMORIA.has(clave);
// La dificultad de un nivel en la escala de diez de antes, con decimales: de 1 a 10,8 (en los de memoria, de -1,5 a 10,75)
export const dureza = (clave, n) => (deMemoria(clave) ? 1 + (n - 11) / 4 : 1 + (n - 1) / 5);
// El nivel más alto que no pasa del nivel v de los de antes, y el primero que llega a él
export const hasta = (clave, v) => (v <= 0 ? 0 : v >= 10 ? TOPE : deMemoria(clave) ? 10 + 4 * v : 5 * v);
export const desde = (clave, v) => Math.min(TOPE, deMemoria(clave) ? 11 + 4 * (v - 1) : 1 + 5 * (v - 1));

// ---------------- Cuándo sube y cuándo baja ----------------
// Lo que se lleva en un juego: { n: el nivel, r: partidas seguidas muy bien, s: seguidas bien, b: seguidas flojas, h: las últimas }
// h: [[cuándo (ms), nivel en el que se jugó, acierto de 0 a 100, nivel en el que se quedó]…], la última al final. De ahí sale el porqué
export const MUY_BIEN = 0.85, BIEN = 0.6; // de 0 a 1
export const SUBE = [1, 2, 3], BAJA = [1, 2], SEGUIDAS = 3; // muy bien: la primera, la segunda y las siguientes · flojo: la primera y las siguientes · cuántas bien hacen subir uno
const RECUERDA = 20;
export const nuevo = () => ({ n: 1, r: 0, s: 0, b: 0, h: [] });
// Cambia e después de una partida y lo devuelve. acierto: de 0 a 1 · tope: hasta dónde se puede llegar (en los de música, lo que dan las
// lecciones) · jugado: en qué nivel era, si no es el que se lleva (una que estaba a medias): si era más fácil no le hace subir más de la
// cuenta, y si era más difícil no le hace bajar de donde está
export function mueve(e, acierto, { tope = TOPE, ahora = Date.now(), jugado = e.n } = {}) {
  const antes = e.n, a = Math.round(acierto * 100) / 100; let d = 0;
  if (a >= MUY_BIEN) { d = SUBE[Math.min(e.r || 0, SUBE.length - 1)]; e.r = (e.r || 0) + 1; e.s = e.b = 0; }
  else if (a >= BIEN) { e.s = (e.s || 0) + 1; e.r = e.b = 0; if (e.s >= SEGUIDAS) { d = 1; e.s = 0; } }
  else { d = -BAJA[Math.min(e.b || 0, BAJA.length - 1)]; e.b = (e.b || 0) + 1; e.r = e.s = 0; }
  e.n = Math.max(1, Math.min(TOPE, d > 0 ? Math.max(antes, Math.min(jugado + d, Math.max(1, tope))) : Math.min(antes, Math.max(jugado, antes) + d)));
  e.h = [...(e.h || []), [ahora, jugado, Math.round(a * 100), e.n]].slice(-RECUERDA);
  return e;
}

// ---------------- Las escaleras: qué cambia en cada nivel ----------------
// Cada juego dice con qué empieza y, nivel a nivel, qué cambia: una cosa cada vez, y pequeña. Devuelve los cincuenta niveles ya hechos.
//   escalera({ lado: 8, palabras: 5 }, 'palabras lado=9 palabras,lado …')
// En los pasos: «a», uno más · «a-», uno menos · «a+3» y «a-0.5», tanto más o menos · «a=9», ese valor. Con comas, varias cosas a la vez
export function escalera(base, pasos) {
  const out = [base]; let x = base;
  for (const paso of pasos.trim().split(/\s+/)) {
    x = { ...x };
    for (const p of paso.split(',')) {
      const [, k, op, v] = p.match(/^([a-zA-Z]+)([-+=]?)([\d.]*)$/) || []; if (!k || !(k in base)) throw new Error(`escalera: «${p}» no está en ${Object.keys(base)}`);
      x[k] = op === '=' ? +v : Math.round((x[k] + (op === '-' ? -1 : 1) * (v === '' ? 1 : +v)) * 1000) / 1000;
    }
    out.push(x);
  }
  if (out.length !== TOPE) throw new Error(`escalera: ${out.length} niveles en vez de ${TOPE} (${Object.keys(base)})`);
  return out;
}
// Lo que toca en un nivel
export const peldano = (lv, E) => E[Math.max(1, Math.min(E.length, Math.round(lv) || 1)) - 1];
// Reparte un total entre n partes casi iguales, de menos a más
export const entre = (total, n) => Array.from({ length: n }, (_, i) => Math.floor((total + i) / n));
// Un número con decimales, hecho entero al azar: 2,3 es 3 tres veces de cada diez y 2 las demás
export const azar = (x) => Math.floor(x + Math.random() + 1e-9);
// Para lo que cambia poco a poco (zonas, piezas): lo que había en cada uno de los diez niveles de antes y, en los de en medio, lo que toca
export function suave(diez, lv) { const x = Math.max(0, (lv - 1) / 5), i = Math.min(diez.length - 2, Math.floor(x)); return diez[i] + (diez[i + 1] - diez[i]) * (x - i); }
