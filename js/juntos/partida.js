// Una partida según sus reglas (contrato en js/clasicos/nucleo.js): lleva la cuenta, mueve a los rivales automáticos y, si hay
// sala (red.js), manda las jugadas propias y aplica las de los demás. Sin sala, todo ocurre en este aparato.
//   datos    { semilla, opts, sitios: [{ nombre, tipo: 'persona'|'movil', nivel }], jugadas } (jugadas: solo sin sala)
//   mios     sitios que se juegan en este aparato
//   desde    cuántas jugadas se habían visto ya aquí: las siguientes se enseñan una a una al empezar
//   cola     las que se hicieron sin conexión y no llegaron a salir (lo que dio pendientes la otra vez)
//   pinta    async (antes, jugada, despues, i): enseña una jugada ya aplicada. Hasta que acaba no se pinta la siguiente
//   rehecha  (estado): hay que dibujarlo de nuevo entero (otro aparato se adelantó, o han llegado muchas jugadas a la vez)
//   cuenta   (antes, jugada, despues, i) → lo que ha pasado, en una frase, para la lista de partidas
//   cambia   (): ya se ha enseñado todo lo que había y ha cambiado el turno, la conexión, quién está sentado o si ya se puede jugar (toca)
//   muchas   con más jugadas atrasadas que estas no se enseñan una a una
//   suple    (i) → true si por la persona del sitio i juega la app, porque no puede o ha dejado la partida. Puede cambiar a mitad
//   piensa   milisegundos que tarda un rival automático, o una función que devuelve una promesa
//   falla    (error): la partida no se puede seguir (por ejemplo, se empezó con otras reglas)
import { azarDe } from './azar.js';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function partida(reglas, datos, { mios = [], sala = null, desde = null, cola = [], pinta = async () => {}, rehecha = () => {}, cambia = () => {}, cuenta = () => '', suple = () => false, piensa = 700, relevo = 6000, muchas = 40, falla = (e) => { throw e; } } = {}) {
  const n = datos.sitios.length, bot = (i) => i >= 0 && (datos.sitios[i].tipo === 'movil' || suple(i));
  const lista = sala ? sala.jugadas : null; // las que ya están en la nube, de todos
  const quien = [], mas = []; // de las jugadas hechas aquí: quién, a quién le toca después y qué ha pasado
  let e, hechas, mandadas, viva = true, ocupada = false, repasar = false, enRed = true, turnoBot = 0, mandando = null;
  // A distancia, los rivales automáticos los mueve el aparato que hizo la última jugada; al empezar, el de quien creó la partida.
  // Si no está, lo releva otro al cabo de unos segundos
  let mando = !lista || (lista.length ? sala.mia(lista[lista.length - 1]) : mios.includes(sala.cab.creador));
  const aplica = (j) => { const x = reglas.aplica(e, j, azarDe(datos.semilla, hechas.length)); if (x) { e = x; hechas.push(j); } return !!x; };
  const debe = (j) => { if (!aplica(j)) throw new Error(`jugada ${hechas.length} imposible: ¿otra versión de las reglas?`); };
  function rehaz(l) {
    e = reglas.crea({ n, opts: datos.opts }, azarDe(datos.semilla, -1)); hechas = [];
    for (const j of l) debe(j);
    mandadas = lista ? lista.length : hechas.length;
  }
  if (!lista) rehaz(datos.jugadas || []);
  else {
    const vale = cola.length > 0 && cola[0].k === lista.length; // si no, otro aparato movió entre tanto y ya no sirven
    rehaz(lista.slice(0, vale || desde == null ? lista.length : cola.length ? Math.min(desde, cola[0].k) : desde).map((x) => x.j));
    if (vale) for (const x of cola) { if (!aplica(x.j)) break; quien[x.k] = x.i; mas[x.k] = x.m; mando = true; }
  }

  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Lo que pasa en la red no interrumpe una jugada que se está enseñando: al acabar se avisa de todo
  const avisa = () => { if (!ocupada || !viva) cambia(); };
  // ¿Ha puesto otro aparato una jugada distinta donde aquí se había hecho una?
  const choca = () => { for (let k = Math.min(mandadas, lista.length); k < Math.min(lista.length, hechas.length); k++) if (!igual(lista[k].j, hechas[k])) return true; return false; };
  // Manda lo que falte, mientras se enseña en la pantalla. Termina aunque se salga de la partida nada más mover
  function manda() {
    if (!lista || mandando || mandadas >= hechas.length) return;
    mandando = (async () => {
      while (mandadas < hechas.length && !choca()) {
        const k = mandadas;
        try { if (!(await sala.envia(k, quien[k] ?? -1, hechas[k], mas[k]))) return; mandadas = k + 1; enRed = true; } catch (err) { if (err.que !== 'red') throw err; enRed = false; if (viva) setTimeout(repasa, 4000); return; }
      }
    })().then(() => { mandando = null; avisa(); if (viva && enRed && (choca() || mandadas < hechas.length)) repasa(); }, (err) => { mandando = null; if (viva) { viva = false; falla(err); } });
  }
  // Pone de acuerdo lo de aquí con lo de la nube y, si toca, mueve al rival automático. De una en una
  async function repasa() {
    if (!viva) return;
    if (ocupada) { repasar = true; return; }
    ocupada = true;
    try {
      do {
        repasar = false;
        if (lista) {
          if (choca() || lista.length - hechas.length > muchas) { await mandando; if (!viva) return; mando = false; rehaz(lista.map((x) => x.j)); rehecha(e); cambia(); }
          while (viva && hechas.length < lista.length && !choca()) { const x = lista[hechas.length], antes = e; debe(x.j); mando = sala.mia(x); await pinta(antes, x.j, e, x.i); cambia(); }
          if (choca()) { repasar = true; continue; }
          if (!mandando) mandadas = Math.max(mandadas, Math.min(lista.length, hechas.length));
          manda();
        }
        const i = reglas.turno(e), k = hechas.length;
        if (viva && bot(i)) {
          if (!mando) { if (turnoBot !== k + 1) { turnoBot = k + 1; setTimeout(() => { if (viva && hechas.length === k) { mando = true; repasa(); } }, relevo * (1 + Math.random() / 3)); } } else {
            await (typeof piensa === 'function' ? piensa(i) : espera(piensa));
            const sigue = () => viva && hechas.length === k && !(lista && lista.length > k), j = sigue() && await reglas.piensa(e, datos.sitios[i].nivel || 2);
            if (j && sigue()) await hace(i, j);
            repasar = true;
          }
        }
      } while (repasar && viva);
    } catch (err) { viva = false; falla(err); } finally { ocupada = false; }
    if (viva) cambia();
  }
  async function hace(i, j) { const antes = e, k = hechas.length; if (!aplica(j)) return false; quien[k] = i; mas[k] = { t: reglas.turno(e), d: lista ? cuenta(antes, j, e, i) : '' }; manda(); await pinta(antes, j, e, i); cambia(); return true; }

  if (sala) sala.escucha(() => { avisa(); repasa(); });
  return {
    get estado() { return e; },
    get turno() { return reglas.turno(e); },
    get toca() { const i = reglas.turno(e); return !ocupada && mios.includes(i) && !bot(i) ? i : null; }, // sitio de este aparato que puede jugar ya
    get quieta() { return !ocupada; }, // no se está enseñando nada
    get enRed() { return enRed; }, // false: hay jugadas sin mandar por falta de conexión
    get hechas() { return hechas.length; },
    get pendientes() { return lista ? hechas.slice(mandadas).map((j, q) => ({ k: mandadas + q, i: quien[mandadas + q] ?? -1, j, m: mas[mandadas + q] })) : []; },
    guarda: () => ({ ...datos, jugadas: hechas.slice() }),
    empieza: repasa,
    // La persona de este aparato juega. false: no es una jugada válida ahora
    async juega(j) { const i = reglas.turno(e); if (!viva || ocupada || !mios.includes(i) || bot(i)) return false; ocupada = true; mando = true; let ok; try { ok = await hace(i, j); } finally { ocupada = false; } if (ok) await repasa(); return ok; },
    cierra() { viva = false; if (sala) sala.cierra(); },
  };
}
