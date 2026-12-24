// La función del teatro: cuándo se abre el telón, el disco que suena, los aplausos y el descanso, y vuelta a empezar. Lo usa js/temas/sala-teatro.js
import { trae, cantoDe, visor } from './proyector.js';
import { fuerza } from '../ambiente-volumen.js';
import { enciende } from '../altavoz.js';

// Aplausos: muchas palmadas sueltas, que se van apagando. Se calculan la primera vez
let palmas = null;
export function aplauden(vol) { // también para el piano bar (js/piano/sala.js)
  const ac = enciende(); if (!ac || vol <= 0.01) return; if (!palmas) {
    const hz = 22050, n = hz * 7, b = ac.createBuffer(1, n, hz), x = b.getChannelData(0); for (let k = 0; k < 1500; k++) { const en = Math.random() * 6.6, v = (0.25 + Math.random() * 0.75) * Math.min(1, 0.25 + en * 1.6) * (en > 3.6 ? Math.exp(-(en - 3.6) * 0.75) : 1), w = (2 * Math.PI * (850 + Math.random() * 1100)) / hz, c = 0.965, i0 = Math.round(en * hz), m = Math.min(700, n - i0); let y1 = 0, y2 = 0; for (let i = 0; i < m; i++) { const e = i < 60 ? (Math.random() * 2 - 1) : 0, y = e + 2 * c * Math.cos(w) * y1 - c * c * y2; y2 = y1; y1 = y; x[i0 + i] += y * v * 0.05; } }
    let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(x[i])); for (let i = 0; i < n; i++) x[i] = Math.tanh((x[i] / p) * 1.8) * 0.8; palmas = b;
  }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = palmas; g.gain.value = Math.min(1, vol) * 0.55; s.connect(g); g.connect(ac.destination); s.start(); s.onended = () => g.disconnect();
}

// Fases: 'espera' (telón echado), 'abre', 'canta', 'aplauso', 'cierra' · rm: con «Reducir animaciones», el telón no se mueve despacio
export function crearFuncion({ obra, rm = false }) {
  const a = new Audio(); a.preload = 'auto'; let fase = 'espera', t = 0, ab = 0, listo = false, fallo = false, vol = 0, vivo = true, pide = false, frena = 0;
  const pasa = (f) => { fase = f; t = 0; }, echa = () => { const p = a.play(); if (p) p.catch(() => { if (vivo) frena = 1; }); }, dedo = () => { if (frena && vivo) { frena = 0; if (fase === 'canta' && !visor.abierto) echa(); } }; addEventListener('pointerdown', dedo);
  const alVer = () => { if (fase !== 'canta' || !listo) return; if (document.hidden) a.pause(); else if (!visor.abierto) echa(); }; document.addEventListener('visibilitychange', alVer);
  return {
    obra, get fase() { return fase; }, get abierto() { return ab; }, get t() { return t; }, get canta() { return fase === 'canta' && (fallo || (listo && !a.paused)); },
    // volumen: de 0 a 1, según dónde se esté
    paso(dt, volumen) {
      vol = Math.min(1, volumen * fuerza()); t += dt; if (!pide) { pide = true; trae(cantoDe(obra.id)).then((u) => { if (vivo) { a.src = u; listo = true; } }).catch(() => { fallo = true; }); }
      a.volume = visor.abierto ? 0 : vol; if (listo && fase === 'canta') { if (visor.abierto && !a.paused) a.pause(); else if (!visor.abierto && a.paused && !a.ended && !frena && !document.hidden) echa(); }
      const meta = fase === 'espera' || fase === 'cierra' ? 0 : 1; ab = rm ? meta : Math.max(0, Math.min(1, ab + Math.sign(meta - ab) * dt * 0.24));
      if (fase === 'espera' && t > 5 && (listo || fallo)) pasa('abre'); else if (fase === 'abre' && ab > 0.8) { pasa('canta'); if (listo) { a.currentTime = 0; if (!visor.abierto) echa(); } }
      else if (fase === 'canta' && (fallo ? t > 60 : a.ended)) { pasa('aplauso'); if (!visor.abierto) aplauden(vol); } else if (fase === 'aplauso' && t > 7) pasa('cierra'); else if (fase === 'cierra' && t > 13) pasa('espera');
    },
    salta() { t = 99; if (listo && a.duration) a.currentTime = a.duration - 0.4; },
    suelta() { vivo = false; a.pause(); a.removeAttribute('src'); a.load(); removeEventListener('pointerdown', dedo); document.removeEventListener('visibilitychange', alVer); },
  };
}
