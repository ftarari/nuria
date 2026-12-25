// El coro cantando en la plaza mientras se mira el pueblo o se pasea cerca: a capela, un villancico detrás de otro, con un descanso entre medias para que
// también se oiga lo demás. Se oye según lo lejos que se esté. En el concierto (js/coro/concierto.js) se calla y lo que suena lo lleva él.
// Lo crea js/pueblo.js y no baja nada hasta que alguien se acerca al coro.
import { oyente, donde } from '../ambiente-mezcla.js';
import { fuerza, fondo, alDejar } from '../ambiente-volumen.js';

const CADA = 300, DESCANSO = 22000, CERCA = 0.1, LEJOS = 0.035, lim = (x, a, b) => Math.max(a, Math.min(b, x));
// Con datos del móvil no se bajan las voces solo para esto: suenan si ya están guardadas. En el concierto, que se pide, sí
async function sinGastar(voces) {
  const c = navigator.connection || {}; if (!c.saveData && c.type !== 'cellular') return true; try { return !!(await caches.match(`musica/solfeo/${voces}.bin`)); } catch (e) { return false; }
}
// Cuántos gestos lleva quien dirige en el momento t de una partitura
export function fase(P, t) {
  const G = P.golpes; if (!G || G.length < 2) return Math.max(0, t) / (P.golpe || 1); let a = 0, b = G.length - 1; if (t <= G[0]) return 0;
  while (a < b) { const m = (a + b + 1) >> 1; if (G[m] <= t) a = m; else b = m - 1; } const s = G[a + 1] ?? G[a] + (G[a] - G[a - 1]); return a + lim((t - G[a]) / Math.max(0.05, s - G[a]), 0, 0.999);
}

// vista(): el pueblo en 3D (js/pueblo3d.js), o null
export function crearRonda({ vista }) {
  let reloj = 0, canto = null, viene = false, suelta = false, sig = 0, lejos = 0, nivel = [0, 0, 18000], cola = [], concierto = null, mal = 0, abierto = false;
  const coro = () => { const v = vista(), f = v && v.fiestas, c = f && f.coro; return c && c.hay ? c : null; };
  // Cuánto se oye desde donde se está: volumen, lado y hercios
  function mide(c) {
    const v = vista().oye(), o = oyente(v), S = c.sitio, w = donde(o, S.x * 10, S.z * 10), dentro = o.pie && v.sitio && v.sitio.dentro;
    if (o.pie) { const g = 1 / (1 + (w.d / 13) ** 1.9); return dentro ? [g * 0.14, w.pan * 0.3, 700] : [g, w.pan * 0.75, lim(15000 * Math.exp(-w.d / 45), 1200, 15000)]; }
    return [(lim(1.05 - o.alto * 1.7, 0, 1) * 0.85) / (1 + (w.d / (o.r * 1.25)) ** 2.4), w.pan * 0.6, lim(14000 * (1 - o.alto), 1500, 14000)];
  }
  const calla = () => { if (!canto) return; const c = canto; canto = null; c.sitio(0); setTimeout(() => c.suelta(), 900); };
  async function empieza() {
    viene = true; try {
      const [{ crearCanto }, { partitura, REPERTORIO }, { INSTRUMENTOS }] = await Promise.all([import('./canto.js'), import('./partitura.js'), import('../solfeo/voces.js')]); if (!(await sinGastar(INSTRUMENTOS.coro.archivo))) { mal = performance.now() + 60000; return; }
      if (!cola.length) { cola = REPERTORIO.slice(); for (let i = cola.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cola[i], cola[j]] = [cola[j], cola[i]]; } }
      const c = crearCanto(partitura(cola[0], true), { vol: 0 }); abierto = true; await c.carga();
      try { if (navigator.audioSession && !concierto) navigator.audioSession.type = 'ambient'; } catch (e) { /* no lo tiene */ } // en iPhone, respeta el interruptor de silencio
      if (suelta || concierto || nivel[0] * fondo() < LEJOS) { c.suelta(); return; }
      cola.shift(); canto = c; c.alFin(() => { if (canto === c) { canto = null; sig = performance.now() + DESCANSO; } setTimeout(() => c.suelta(), 100); }); c.sitio(nivel[0] * fondo() * 0.8, nivel[1], nivel[2]); c.toca(0);
    } catch (e) { mal = performance.now() + 30000; } finally { viene = false; } // sin conexión: se vuelve a intentar al rato
  }
  function mira() {
    if (concierto || document.hidden) return; const c = coro(), T = performance.now(); if (!c) { calla(); return; }
    nivel = mide(c); const g = nivel[0] * fondo(); if (canto) { canto.sitio(g * 0.8, nivel[1], nivel[2]); if (g > LEJOS) lejos = T; else if (T - lejos > 4000) calla(); return; }
    if (!viene && g > CERCA && T > sig && T > mal && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { lejos = T; empieza(); }
  }
  const alVer = () => { if (canto) { if (document.hidden) canto.para(); else canto.toca(); } }, noDeja = alDejar(() => mira());
  document.addEventListener('visibilitychange', alVer); reloj = setInterval(mira, CADA);
  return {
    // Lo que hace el coro ahora mismo (compas(), en js/pueblo-coro.js). Con el sonido apagado se le ve cantar igual, a su aire
    compas() {
      if (concierto) return concierto(); if (canto && canto.suena()) return { fase: fase(canto.P, canto.ahora()) }; if (fuerza() || canto || viene) return null;
      const s = (performance.now() / 1000) % 70; return s < 58 ? { fase: s / 0.85 } : null;
    },
    // f: quién lleva el compás en el concierto, o null al acabarlo
    concierto(f) { concierto = f; if (f) calla(); else sig = performance.now() + DESCANSO; },
    async suelta() { suelta = true; clearInterval(reloj); noDeja(); document.removeEventListener('visibilitychange', alVer); if (canto) { canto.suelta(); canto = null; } if (abierto) (await import('../sonido.js')).end(); },
    get dbg() { return { canto, nivel, viene, mira }; },
  };
}
