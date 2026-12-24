// El go, sin pantalla: las reglas. El que piensa está en go-motor.js y la pantalla, en go.js.
//   · Por turnos se pone una ficha en un cruce. Las que se tocan por las líneas forman una cadena, y sus libertades son los cruces vacíos
//     que toca. Una cadena sin libertades se quita. No se puede poner donde la propia cadena se quede sin ellas, salvo que coma.
//   · Ko: no se puede deshacer en el acto una captura de una sola ficha.
//   · Se puede pasar. Con dos pases seguidos se acaba y se cuenta el terreno: las fichas propias y los cruces que rodean. A las fichas
//     sin salvación se las da por comidas. El que sale segundo (las blancas) suma una compensación.
import { Tablero, cuenta, piensa } from './go-motor.js';
export const KOMI = { 7: 8.5, 9: 6.5, 13: 6.5 };
export const enPuntos = (x) => `${Math.floor(x)} ${Math.floor(x) === 1 ? 'punto' : 'puntos'}${x % 1 ? ' y medio' : ''}`;
// El tablero del estado, para el motor. En el estado los cruces van seguidos, por filas
function motor(e) { const t = new Tablero(e.n), L = t.L; e.b.forEach((c, i) => { if (c >= 0) t.pon((((i / e.n) | 0) + 1) * L + i % e.n + 1, c); }); t.ko = e.ko < 0 ? 0 : (((e.ko / e.n) | 0) + 1) * L + e.ko % e.n + 1; t.presas = e.presas.slice(); return t; }
const punto = (n, p) => (((p / n) | 0) + 1) * (n + 2) + p % n + 1, indice = (n, q) => (((q / (n + 2)) | 0) - 1) * n + q % (n + 2) - 1;
const NIVEL = [null, { veces: 40, ruido: .22 }, { veces: 160, ruido: .06 }, { veces: 900 }, { veces: 5000, ms: 1300 }, { veces: 60000, ms: 2200 }];

export const reglas = {
  id: 'go', sv: 1,
  // b: de quién es la ficha de cada cruce, o -1 · ko: cruce prohibido ahora, o -1 · presas: las que ha comido cada uno
  crea({ opts }) { const n = [7, 9, 13].includes(opts.n) ? opts.n : 9; return { n, b: Array(n * n).fill(-1), va: opts.primero, sale: opts.primero, ko: -1, presas: [0, 0], pases: 0, puestas: 0, cuenta: null, gana: null, pasos: [] }; },
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas(e) { if (e.gana !== null) return []; const t = motor(e); return [...e.b.flatMap((c, p) => (c < 0 && t.vale(punto(e.n, p), e.va) ? [{ t: 'pon', p }] : [])), { t: 'pasa' }]; },
  aplica(e0, j, azar) {
    if (e0.gana !== null || !j) return null;
    const e = { ...e0, b: e0.b.slice(), presas: e0.presas.slice(), pasos: [] }, i = e.va; e.va = 1 - i;
    if (j.t === 'pasa') { e.pases++; e.ko = -1; e.pasos.push(['pasa', i]); }
    else if (j.t === 'pon') {
      const t = motor(e0); if (e0.b[j.p] !== -1 || !t.vale(punto(e.n, j.p), i)) return null;
      t.pon(punto(e.n, j.p), i); e.pases = 0; e.puestas++; e.ko = t.ko ? indice(e.n, t.ko) : -1; e.pasos.push(['pon', j.p, i, 0]);
      e.b[j.p] = i; const fuera = e.b.flatMap((c, p) => (c === 1 - i && t.b[punto(e.n, p)] === 2 ? [p] : [])); for (const p of fuera) { e.b[p] = -1; e.pasos.push(['come', p]); } e.presas[i] += fuera.length;
    } else return null;
    if (e.pases >= 2 || e.puestas >= e.n * e.n * 3) {
      const t = motor(e), r = cuenta(t, e.va, azar, 300), k = KOMI[e.n], s = r.puntos.slice(); s[1 - e.sale] += k;
      e.cuenta = { puntos: s, muertas: r.muertas.map((q) => indice(e.n, q)), de: e.b.map((_, p) => { const c = r.de[punto(e.n, p)]; return c === 2 ? -1 : c; }) };
      e.gana = s[0] > s[1] ? 0 : 1; e.pasos.push(['cuenta']);
    }
    return e;
  },
  // Las cadenas a las que les queda un solo cruce libre
  apuradas(e) { const t = motor(e); return e.b.flatMap((c, p) => (c >= 0 && t.apurada(punto(e.n, p)) ? [p] : [])); },
  fin(e) {
    if (e.gana === null) return null; const s = e.cuenta.puntos;
    return { orden: [[e.gana], [1 - e.gana]], puntos: { [e.gana]: 1, [1 - e.gana]: Math.max(0, Math.min(.85, s[1 - e.gana] / s[e.gana])) }, detalle: { 0: enPuntos(s[0]), 1: enPuntos(s[1]) } };
  },
  piensa(e, lv) {
    const t = motor(e), { p } = piensa(t, e.va, { komi: e.sale === 0 ? KOMI[e.n] : -KOMI[e.n], ...NIVEL[lv] });
    return p ? { t: 'pon', p: indice(e.n, p) } : { t: 'pasa' };
  },
};
