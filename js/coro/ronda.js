// El coro cantando en la plaza mientras se mira el pueblo o se pasea cerca: lo del programa (js/coro/programa.js), en su orden y siguiendo por donde iba, con
// un descanso entre medias para que también se oiga lo demás. Los villancicos, a capela. Se oye según lo lejos que se esté. En el concierto (js/coro/concierto.js) se calla y lo que suena lo lleva él.
// Solo canta a las horas de concierto (js/coro/encargo.js); la que esté sonando cuando se acaban, la termina si le queda poco. Lo crea js/pueblo.js y no baja nada hasta que alguien se acerca al coro.
import { oyente, donde } from '../ambiente-mezcla.js';
import { fuerza, fondo, alDejar } from '../ambiente-volumen.js';

const CADA = 300, DESCANSO = 22000, CERCA = 0.1, LEJOS = 0.035, SOBRA = 180, lim = (x, a, b) => Math.max(a, Math.min(b, x));
// Con datos del móvil no se bajan las voces ni lo de leer partituras solo para esto: suenan si ya están guardados. En el concierto, que se pide, sí
async function sinGastar(...archivos) {
  const c = navigator.connection || {}; if (!c.saveData && c.type !== 'cellular') return true; try { return (await Promise.all(archivos.map((x) => caches.match(`musica/solfeo/${x}.bin`)))).every(Boolean); } catch (e) { return false; }
}
// Cuántos gestos lleva quien dirige en el momento t de una partitura
export function fase(P, t) {
  const G = P.golpes; if (!G || G.length < 2) return Math.max(0, t) / (P.golpe || 1); let a = 0, b = G.length - 1; if (t <= G[0]) return 0;
  while (a < b) { const m = (a + b + 1) >> 1; if (G[m] <= t) a = m; else b = m - 1; } const s = G[a + 1] ?? G[a] + (G[a] - G[a - 1]); return a + lim((t - G[a]) / Math.max(0.05, s - G[a]), 0, 0.999);
}

// vista(): el pueblo en 3D (js/pueblo3d.js), o null · hora(): si toca cantar · mudo(): si no hay nada en el programa
export function crearRonda({ vista, hora = () => true, mudo = () => false }) {
  let reloj = 0, canto = null, pieza = null, sorda = false, viene = false, suelta = false, sig = 0, lejos = 0, nivel = [0, 0, 18000], concierto = null, mal = 0, abierto = false;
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
      const [{ crearCanto }, { partitura }, Suyas, { programa, clave, ultima, apunta }, { INSTRUMENTOS }] = await Promise.all([import('./canto.js'), import('./partitura.js'), import('./suyas.js'), import('./programa.js'), import('../solfeo/voces.js')]);
      const { dentro } = await programa(), i = dentro.findIndex((x) => clave(x) === ultima()), voces = await sinGastar(INSTRUMENTOS.coro.archivo), hojas = voces && (await sinGastar('verovio-1', INSTRUMENTOS.piano.archivo));
      const p = [...dentro.slice(i + 1), ...dentro.slice(0, i + 1)].find((x) => (x.clase === 'g' ? !sorda : x.clase === 'p' ? hojas : voces)); if (!p) { mal = performance.now() + 60000; return; }
      let c; abierto = true; try {
        if (p.clase === 'g') c = Suyas.crearGrabacion(p.id, { vol: 0, lejos: true });
        else { const P = p.clase === 'v' ? partitura(p.id, true) : await Suyas.dePartitura(p.id); if (p.clase === 'p' && !suelta && !concierto) Suyas.sueltaTaller(); c = crearCanto(P, { vol: 0, banda: P.voces.some((v) => v.clase === 'piano') ? 0.6 : null }); }
        await c.carga();
      } catch (e) { apunta(p); if (c) c.suelta(); throw e; } // la próxima vez se prueba con la siguiente
      try { if (navigator.audioSession && !concierto) navigator.audioSession.type = 'ambient'; } catch (e) { /* no lo tiene */ } // en iPhone, respeta el interruptor de silencio
      if (suelta || concierto || nivel[0] * fondo() < LEJOS) { c.suelta(); return; }
      apunta(p); if (c.alFallo) c.alFallo(() => { sorda = true; if (canto === c) canto = null; c.suelta(); }); // hay navegadores que no dejan que una grabación empiece sin un toque
      canto = c; pieza = p; c.alFin(() => { if (canto === c) { canto = null; sig = performance.now() + DESCANSO; } setTimeout(() => c.suelta(), 100); }); c.sitio(nivel[0] * fondo() * 0.8, nivel[1], nivel[2]); c.toca(0);
    } catch (e) { mal = performance.now() + 30000; } finally { viene = false; } // sin conexión: se vuelve a intentar al rato
  }
  function mira() {
    if (concierto || document.hidden) return; const c = coro(), T = performance.now(); if (!c) { calla(); return; }
    nivel = mide(c); const g = nivel[0] * fondo(); if (canto) { canto.sitio(g * 0.8, nivel[1], nivel[2]); if (g > LEJOS) lejos = T; if (T - lejos > 4000 || (!hora() && (canto.largo - canto.ahora()) * canto.seg > SOBRA)) calla(); return; }
    if (!viene && hora() && !mudo() && g > CERCA && T > sig && T > mal && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { lejos = T; empieza(); }
  }
  const alVer = () => { if (canto) { if (document.hidden) canto.para(); else canto.toca(); } }, noDeja = alDejar(() => mira());
  document.addEventListener('visibilitychange', alVer); reloj = setInterval(mira, CADA); if (mudo()) import('./programa.js').then((m) => m.programa()).catch(() => {}); // por si ha llegado algo que cantar
  return {
    // Lo que hace el coro ahora mismo (compas(), en js/pueblo-coro.js). Con el sonido apagado se le ve cantar igual, a su aire
    compas() {
      if (concierto) return concierto(); if (canto && canto.suena()) return { fase: fase(canto.P, canto.ahora()) }; if (fuerza() || canto || viene || !hora() || mudo()) return null;
      const s = (performance.now() / 1000) % 70; return s < 58 ? { fase: s / 0.85 } : null;
    },
    pieza: () => (canto ? pieza : null), // la que está cantando
    // f: quién lleva el compás en el concierto, o null al acabarlo
    concierto(f) { concierto = f; if (f) calla(); else sig = performance.now() + DESCANSO; },
    async suelta() { suelta = true; clearInterval(reloj); noDeja(); document.removeEventListener('visibilitychange', alVer); if (canto) { canto.suelta(); canto = null; } if (abierto) (await import('../sonido.js')).end(); },
    get dbg() { return { canto, nivel, viene, mira }; },
  };
}
