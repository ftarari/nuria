// Reloj de un reto. Cuenta solo el tiempo de juego: se para con la aplicación en segundo plano o mientras
// hay una hoja abierta encima (salir, cambiar de nivel). onTick recibe los milisegundos, para enseñarlos.
import { $ } from './ui.js';

const covered = () => { const sh = $('#sheet'); return !!sh && !sh.hidden && sh.classList.contains('modal'); };
export function stopwatch(onTick = null, { sheets = true } = {}) {
  let acc = 0, last = performance.now(), on = true, live = true, shown = -1;
  const step = () => {
    if (!live) return;
    const t = performance.now();
    if (on) acc += t - last;
    last = t;
    on = !document.hidden && !(sheets && covered());
    if (onTick && Math.floor(acc / 1000) !== shown) { shown = Math.floor(acc / 1000); onTick(acc); }
  };
  const iv = setInterval(step, 200);
  document.addEventListener('visibilitychange', step);
  return {
    get ms() { step(); return acc; },
    stop() { step(); live = false; clearInterval(iv); document.removeEventListener('visibilitychange', step); return acc; },
  };
}
// 1:05, 12:40, 1:02:09
export function fmtClock(ms) {
  const s = Math.floor(ms / 1000), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60;
  const p = (n) => String(n).padStart(2, '0');
  return hh ? `${hh}:${p(mm)}:${p(s % 60)}` : `${mm}:${p(s % 60)}`;
}
// En estos juegos el ritmo lo marca la música, o lo que va saliendo en pantalla: medir el tiempo no tiene sentido. Y leyendo música, sin prisa
const OWN_PACE = new Set(['eco', 'palmas', 'memoria', 'tocar', 'cambiada', 'revuelta']);
export const canClock = (id) => !OWN_PACE.has(id);
export const CLOCK = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.6 1.8M9.5 2.8h5"/></svg>';
