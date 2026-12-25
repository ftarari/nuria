// Toca una canción de Nuria: su grabación, más despacio o más deprisa, en otro tono y con la voz del cantante más baja (filtro.js).
// Da lo mismo que tocadora() en banda.js, pero en segundos.
import { begin } from '../sonido.js';

const RETRASO = 4096; // muestras que tarda filtro.js en devolver el sonido
export function propia(blob, { dur = 0, vol = 0.5, voz = 0.9, tono = 0, vel = 1, ajuste = 0, alMono } = {}) {
  const a = new Audio(), url = URL.createObjectURL(blob); let ac = null, gan = null, nodo = null, va = false, fin = null, mudo = false;
  a.preload = 'auto'; a.preservesPitch = a.webkitPreservesPitch = true; a.src = url; a.playbackRate = a.defaultPlaybackRate = vel;
  a.addEventListener('ended', () => { va = false; a.currentTime = 0; if (fin) fin(); });
  const manda = () => nodo && nodo.port.postMessage({ voz: mudo ? 0 : voz, tono });
  // Lo que tarda en oírse lo que va por el altavoz
  const tarda = () => ((nodo ? RETRASO / ac.sampleRate : 0) + (ac ? ac.outputLatency || ac.baseLatency || 0 : 0)) * a.playbackRate;
  const yo = {
    get largo() { return (Number.isFinite(a.duration) && a.duration) || dur || 1; }, conFiltro: () => typeof AudioWorkletNode === 'function',
    async carga() {
      ac = begin(); if (!ac) throw new Error('sin sonido'); if (gan) return;
      if (a.readyState < 1) await new Promise((ok, mal) => { a.onloadedmetadata = ok; a.onerror = () => mal(Object.assign(new Error('audio'), { dice: 'Este dispositivo no sabe leer esa canción.' })); a.load(); });
      const s = ac.createMediaElementSource(a); gan = ac.createGain(); gan.gain.value = Math.min(1, vol * 1.25); gan.connect(ac.destination);
      try { await ac.audioWorklet.addModule('js/karaoke/filtro.js'); nodo = new AudioWorkletNode(ac, 'nuria-voz', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' }); nodo.port.onmessage = (m) => { if (m.data.mono !== mudo) { mudo = m.data.mono; manda(); if (mudo && alMono) alMono(); } }; s.connect(nodo); nodo.connect(gan); manda(); } catch (e) { console.warn('karaoke sin filtro', e); nodo = null; s.connect(gan); }
    },
    mono: () => mudo, suena: () => va,
    toca() { begin(); va = true; a.play().catch((e) => { va = false; console.warn('karaoke', e); }); },
    para() { va = false; a.pause(); },
    salta(p) { a.currentTime = Math.max(0, Math.min(yo.largo - 0.05, p + ajuste)); },
    ahora: () => (va ? Math.max(0, a.currentTime - tarda()) : a.currentTime) - ajuste,
    seg: () => 1 / a.playbackRate,
    tono(n) { tono = n; manda(); }, vel(x) { a.playbackRate = a.defaultPlaybackRate = x; }, voz(x) { voz = x; manda(); }, ajusta(x) { ajuste = x; },
    alFin(f) { fin = f; },
    suelta() { va = false; fin = null; a.pause(); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(url); if (nodo) nodo.port.onmessage = null; if (gan) { gan.disconnect(); if (nodo) nodo.disconnect(); } gan = nodo = null; },
  };
  return yo;
}
