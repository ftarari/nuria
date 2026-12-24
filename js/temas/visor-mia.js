// La película propia en el visor (js/temas/visor.js): se adelanta, se atrasa, se busca un momento, se le quita la voz y se pone a pantalla completa.
import { h, tap } from '../ui.js';
import { vaPor, escucha, enVela } from './mia.js';

const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const MENOS = S('<path d="M4 5v5h5"/><path d="M4.600 10A8 8 0 1 1 4 13.500"/>') + '<i>10</i>', MAS = S('<path d="M20 5v5h-5"/><path d="M19.400 10A8 8 0 1 0 20 13.500"/>') + '<i>10</i>';
const OYE = S('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>'), CALLA = S('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'), LLENA = S('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>');
const hora = (s) => { s = Math.max(0, Math.floor(s)); const q = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0'); return q ? `${q}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`; };

// caja: donde va la imagen · mandos: la fila de botones · barra: el hueco de debajo · callada: si en la app no hay sonido
export function pasaMia({ caja, mandos, barra, p, callada, alCambiar }) {
  let vivo = true, quiere = true, listo = false, callo = false, lleva = false; const v = h('video', { playsinline: true, class: 'ct-video', 'aria-label': p.titulo }), aviso = h('p', { class: 'ct-aviso' }, 'Abriendo la película…');
  caja.classList.add('ct-mia'); caja.style.setProperty('--r', p.r.toFixed(4)); caja.append(v, aviso); v.muted = callada; v.preload = 'auto';
  const echa = () => { if (!vivo || !quiere || !listo) return; v.play().then(() => { if (vivo) alCambiar(); }).catch(() => { quiere = false; if (vivo) alCambiar(); }); }, ve = (t) => { const f = p.dur || 1e9; v.currentTime = Math.min(Math.max(0, t), f - 0.5); pinta(); };
  const ahora = h('span', {}, '0:00'), total = h('span', {}, p.dur ? hora(p.dur) : ''), r = h('input', { type: 'range', min: 0, max: Math.max(1, Math.round(p.dur)), step: 1, value: 0, 'aria-label': 'Por dónde va la película' }); if (p.dur) barra.append(ahora, r, total);
  function pinta() { const t = lleva ? +r.value : v.currentTime; ahora.textContent = hora(t); if (!lleva) r.value = Math.round(t); r.style.setProperty('--v', `${p.dur ? (t / p.dur) * 100 : 0}%`); r.setAttribute('aria-valuetext', hora(t)); }
  r.addEventListener('input', () => { lleva = true; pinta(); }); r.addEventListener('change', () => { lleva = false; ve(+r.value); });
  const mando = (html, et, fn) => { const b = h('button', { class: 'ct-mando ct-aux', type: 'button', 'aria-label': et, html }); tap(b, fn, 180); return b; }, oye = mando('', '', () => { v.muted = !v.muted; voz(); }), voz = () => { oye.innerHTML = v.muted ? CALLA : OYE; oye.setAttribute('aria-label', v.muted ? 'Poner el sonido' : 'Quitar el sonido'); }; voz();
  const entera = () => { const f = v.requestFullscreen || v.webkitRequestFullscreen; if (f) Promise.resolve(f.call(v)).then(() => { if (p.r > 1 && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); else if (v.webkitEnterFullscreen) try { v.webkitEnterFullscreen(); } catch (e) {} }, grande = mando(LLENA, 'Pantalla completa', entera); mandos.prepend(oye); mandos.append(grande);
  const alLlenar = () => { v.controls = (document.fullscreenElement || document.webkitFullscreenElement) === v; }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, alLlenar);
  v.addEventListener('loadedmetadata', () => { if (!vivo) return; listo = true; if (p.t > 0) v.currentTime = p.t; aviso.remove(); pinta(); echa(); }); v.addEventListener('timeupdate', () => { if (!vivo || !listo) return; if (!v.ended) vaPor(p, v.currentTime); pinta(); escucha(p, v); });
  v.addEventListener('play', () => { quiere = true; enVela(true); if (vivo) alCambiar(); }); v.addEventListener('pause', () => { enVela(false); if (callo) { callo = false; return; } if (vivo && !v.seeking) { quiere = false; alCambiar(); } }); v.addEventListener('ended', () => { quiere = false; vaPor(p, 0); if (vivo) alCambiar(); });
  v.addEventListener('error', () => { if (!vivo || !v.getAttribute('src')) return; listo = quiere = false; aviso.textContent = 'La película ya no se puede abrir. Vuelve a elegirla.'; caja.append(aviso); alCambiar(); }); v.addEventListener('click', () => { if (!v.controls) q.alterna(); }); v.src = p.url;
  const q = {
    get anda() { return quiere; }, alterna() { quiere = !quiere; if (listo) { if (quiere) { if (v.ended) v.currentTime = 0; echa(); } else v.pause(); } alCambiar(); }, salta(s) { if (listo) ve(v.currentTime + s); }, para() { if (v.paused) return; callo = true; v.pause(); }, sigue() { echa(); },
    suelta() { vivo = false; enVela(false); if (listo && !v.ended) vaPor(p, v.currentTime); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.removeEventListener(e, alLlenar); v.pause(); v.removeAttribute('src'); v.load(); oye.remove(); grande.remove(); barra.textContent = ''; },
  }; return q;
}
