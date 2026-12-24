// El carril del micrófono: las notas que vienen, como barras a su altura, y el rastro de lo que ella canta. Al final dice cuántas ha
// afinado. No guarda ni graba nada: la voz se mira en el momento (js/solfeo/oido.js) y el micrófono se cierra al salir.
import { h } from '../ui.js';
import { contexto } from '../sonido.js';
import { abre, cierra, oye, valora, puede } from '../solfeo/oido.js';
export { puede };

const NOMBRE = ['do', 'do♯', 're', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'la♭', 'la', 'si♭', 'si'];
export const nombreDe = (m) => NOMBRE[((Math.round(m) % 12) + 12) % 12];
const ATRAS = 1.1, DELANTE = 3.1; // segundos que se ven a cada lado de «ahora»

// guia: las notas que canta ella [{ t, d, n }], en negras y en el tono escrito; sube(): cuánto se ha subido o bajado para que suene
export function micro({ guia, fuente, sube, nombres }) {
  const lienzo = h('canvas', { class: 'kc-carril', 'aria-hidden': 'true', hidden: true }), g = lienzo.getContext('2d');
  const lo = Math.min(...guia.map((n) => n.n)) - 2.5, hi = Math.max(...guia.map((n) => n.n)) + 2.5, bien = guia.map(() => [0, 0]);
  let on = false, oido = [], W = 0, H = 0, dpr = 1, ultimo = 0, desde = 0;
  // A qué altura escrita corresponde lo que canta, en la octava de la canción: un hombre la canta una octava más abajo
  const cerca = (m, ref) => m - 12 * Math.round((m - ref) / 12);
  const cual = (p) => { while (desde > 0 && guia[desde].t > p) desde--; while (desde < guia.length - 1 && guia[desde].t + guia[desde].d < p) desde++; return desde; };
  function mide() { dpr = Math.min(2, devicePixelRatio || 1); W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = W * dpr; lienzo.height = H * dpr; }
  function escucha(p) { // p: por dónde va la canción, contando ya lo que tarda el sonido en salir y volver a entrar
    const ac = contexto(); if (!ac || ac.currentTime - ultimo < 0.026) return; ultimo = ac.currentTime;
    const o = oye(); if (!o) return; const q = p - 0.05 / fuente.seg(), i = cual(q), m = o.m == null ? null : cerca(o.m - sube(), guia[i].n);
    oido.push({ p: q, m }); if (oido.length > 60000) oido.shift();
    if (m != null && q >= guia[i].t && q <= guia[i].t + guia[i].d) { bien[i][0]++; if (Math.abs(m - guia[i].n) < 0.6) bien[i][1]++; }
  }
  const yo = {
    el: lienzo, encendido: () => on,
    async enciende() { await abre(); on = true; lienzo.hidden = false; mide(); },
    apaga() { on = false; lienzo.hidden = true; cierra(); },
    // Al volver atrás, lo que había cantado desde ahí se olvida: cuenta la última vez
    olvida(p) { oido = oido.filter((o) => o.p < p); guia.forEach((n, i) => { if (n.t >= p) bien[i] = [0, 0]; }); },
    pinta(p, sonando) {
      if (!on) return; if (lienzo.clientWidth !== W) mide(); if (sonando) escucha(p);
      const s = fuente.seg(), k = W / (ATRAS + DELANTE), x0 = ATRAS * k, X = (t) => x0 + (t - p) * s * k, paso = (H - 14) / (hi - lo), Y = (m) => H - 7 - (m - lo) * paso, al = Math.max(7, Math.min(15, paso * 1.15));
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(246,239,224,.16)'; g.fillRect(x0 - 1, 4, 2, H - 8);
      for (let i = 0; i < guia.length; i++) {
        const n = guia[i], a = X(n.t), z = X(n.t + n.d); if (z < -4) continue; if (a > W + 4) break;
        const y = Y(n.n), an = Math.max(al, z - a - 3), [de, ok] = bien[i], si = de > 2 && ok / de > 0.42;
        g.beginPath(); if (g.roundRect) g.roundRect(a, y - al / 2, an, al, al / 2); else g.rect(a, y - al / 2, an, al);
        g.fillStyle = si ? '#F3C969' : p >= n.t && p < n.t + n.d ? 'rgba(246,239,224,.62)' : 'rgba(246,239,224,.3)'; g.fill();
        if (nombres()) { g.font = '600 12px Figtree, sans-serif'; g.textAlign = 'left'; g.fillStyle = si ? '#F3C969' : 'rgba(246,239,224,.85)'; g.fillText(nombreDe(n.n + sube()), a + 2, y - al / 2 - 4 < 11 ? y + al / 2 + 13 : y - al / 2 - 4); }
      }
      // Su voz: una estela que acaba en el punto de ahora
      let antes = null; g.lineCap = 'round'; g.lineWidth = 3.5;
      for (let i = Math.max(0, oido.length - 60); i < oido.length; i++) {
        const o = oido[i]; if (o.m == null || o.p > p + 0.5) { antes = null; continue; }
        const x = X(o.p) + 0.05 * k, y = Y(Math.max(lo + 0.5, Math.min(hi - 0.5, o.m)));
        if (antes && Math.abs(antes[2] - o.m) < 3) { g.strokeStyle = `rgba(143,214,255,${Math.max(0, Math.min(1, (x / x0) * 1.1))})`; g.beginPath(); g.moveTo(antes[0], antes[1]); g.lineTo(x, y); g.stroke(); }
        antes = [x, y, o.m];
      }
      const u = oido[oido.length - 1]; if (sonando && u && u.m != null && antes) { g.fillStyle = '#8FD6FF'; g.beginPath(); g.arc(antes[0], antes[1], 6.5, 0, 7); g.fill(); g.fillStyle = 'rgba(143,214,255,.25)'; g.beginPath(); g.arc(antes[0], antes[1], 12, 0, 7); g.fill(); }
    },
    // { bien, de (las que ha cantado), corrida (si ha cantado toda la canción en otro tono), versos: [{ bien, de }…] } o null si apenas se la ha oído
    resumen(versos) {
      const s = fuente.seg(), l = guia.map((n, i) => ({ i, m: n.n, a: n.t * s, z: (n.t + n.d) * s })), dicho = oido.filter((o) => o.m != null).map((o) => ({ t: o.p * s, m: o.m }));
      // Solo cuentan las notas en las que se la ha oído: puede haber cantado un trozo, o una voz de un dúo
      const suyas = l.filter((n) => { const [de] = bien[n.i]; return de > 1; }); if (suyas.length < 6 || dicho.length < 20) return null;
      const r = valora(suyas, dicho), sc = r.notas.filter((n) => n.e !== 'calla'); if (r.nada || sc.length < 6) return null;
      const en = versos.map((v) => { const q = r.notas.filter((n) => guia[n.i].t >= v.t - 1e-6 && guia[n.i].t < v.t + v.d - 1e-6 && n.e !== 'calla'); return { bien: q.filter((n) => n.e === 'ok').length, de: q.length }; });
      return { bien: sc.filter((n) => n.e === 'ok').length, de: sc.length, corrida: r.corrida, versos: en };
    },
    suelta() { if (on) yo.apaga(); },
  };
  return yo;
}
