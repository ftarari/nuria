// El piano bar por dentro: une la sala (js/visitas/sitios8.js) con la música (js/piano/musica.js). Suena más fuerte junto al piano, quien toca
// mueve las manos mientras hay música, el público aplaude al acabar cada pieza y, al tocar el piano o la gramola, se elige qué suena.
import { fuerza, dejaOir } from '../ambiente-volumen.js';
import { aplauden } from '../temas/funcion.js';
import { enVela } from '../temas/mia.js';
import * as M from './musica.js';

const lim = (v, a, b) => (v < a ? a : v > b ? b : v), PALMAS = 6.5;
let abierto = false;
export async function elige() { if (abierto) return; abierto = true; try { const { abreMusica } = await import('./panel.js'); abreMusica({ alCerrar: () => { abierto = false; } }); } catch (e) { abierto = false; } }

// piano: dónde está, en metros del edificio · lejos: a cuántos metros queda el rincón más apartado
export function crearSala({ piano, lejos = 9 }) {
  let dentro = false, deja = null, aplauso = 99, suena = false, vela = false; const como = { fase: 'espera', canta: false, t: 0 };
  const vigila = (si) => { if (si !== vela) { vela = si; enVela(si); } };
  const mira = (q = {}) => { suena = M.estado().suena; if (q.acaba && dentro) { aplauso = 0; aplauden(0.5 * fuerza()); } if (dentro) vigila(suena); };
  function entra() { dentro = true; aplauso = 99; deja = M.alCambiar(mira); M.empieza('sala'); }
  function sale() { if (!dentro) return; dentro = false; suena = false; if (deja) deja(); deja = null; M.acaba('sala'); dejaOir(1); vigila(false); }
  return {
    // Cómo va la música, para quien toca y para el público (js/temas/cantantes.js)
    como: () => { como.canta = suena; como.fase = aplauso < PALMAS ? 'aplauso' : suena ? 'canta' : 'espera'; como.t = aplauso; return como; },
    paso(dt, yo) { if (!yo.dentro) { sale(); return false; } if (!dentro) entra(); aplauso += dt; const d = Math.hypot(yo.x - piano[0], yo.z - piano[1]); M.oido(lim(0.92 - (d / lejos) * 0.45, 0.45, 0.88)); dejaOir(suena ? 0.3 : 0.8); return suena; },
    suelta: sale,
  };
}
// Las manos sobre el teclado, cada una por su lado; cuando no suena nada, descansan en las rodillas
export const guiaPianista = (fn) => {
  let t = 0, k = 0, meta = [0, 0], va = [0, 0], reloj = 0;
  return (p, dt) => {
    const f = fn(); p.para = 50; p.atento = 0; p.ve = null; p.quiere = p.base[2]; k += ((f.canta ? 1 : 0) - k) * (1 - Math.exp(-dt * 2.4)); t += dt * k; if ((reloj -= dt) < 0) { reloj = 0.5 + Math.random() * 1.4; meta = [Math.random() * 0.34 - 0.08, Math.random() * 0.34 - 0.08]; } for (const i of [0, 1]) va[i] += (meta[i] - va[i]) * (1 - Math.exp(-dt * 3));
    const F = []; for (const [i, l, s] of [[0, 'l', 1], [1, 'r', -1]]) { const g = Math.sin(t * (i ? 9.4 : 4.7) + i) * 0.045 * k, a = va[i] * k; F.push(['upperarm_' + l, s * (0.24 + a * 0.5), -0.9, 0.3 + 0.12 * k], ['lowerarm_' + l, s * (-0.06 + a), -0.42 + 0.4 * k + g, 0.92], ['hand_' + l, s * (-0.08 + a * 0.4), -0.5 + 0.3 * k + g * 3, 0.86]); }
    p.fuerza = F; p.chepa += ((0.16 + Math.sin(t * 0.7) * 0.1) * k - p.chepa) * (1 - Math.exp(-dt * 1.5));
  };
};
