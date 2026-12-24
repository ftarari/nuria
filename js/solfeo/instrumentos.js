// Elegir con qué suena: lo usan las opciones de una partitura y las lecciones, cada una con su ajuste
import { h, tap, toast, openSheet, hideSheet } from '../ui.js';
import { pon } from './almacen.js';
import * as V from './voces.js';

export const SIN_RED = 'La primera vez hace falta conexión, para descargar los sonidos.';
// actual: el que está puesto. alElegir(cual): se llama cuando ya se ha descargado y puede sonar
export function eligeInstrumento(actual, alElegir) {
  const pie = h('p', { class: 'sol-ipie', 'aria-live': 'polite' }), fila = h('div', { class: 'seg', role: 'group', 'aria-label': 'Sonido' }); let quiere = actual;
  const pinta = () => { bs.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === quiere))); pie.textContent = V.INSTRUMENTOS[quiere].pie; };
  const bs = Object.entries(V.INSTRUMENTOS).map(([k, i]) => {
    const b = h('button', { type: 'button' }, i.nombre); fila.append(b);
    tap(b, async () => {
      quiere = k; pinta(); b.classList.add('espera');
      try { await V.carga(k); } catch (e) { if (quiere === k) { quiere = actual; pinta(); toast(SIN_RED, 4200); } return; } finally { b.classList.remove('espera'); }
      if (quiere === k) { actual = k; alElegir(k); }
    }, 60);
    return [k, b];
  });
  pinta(); return h('div', { class: 'sol-inst' }, fila, pie);
}
// Unas notas de la voz de contralto, para oír cómo suena
const MUESTRA = [[60, 0.4], [62, 0.4], [64, 0.4], [67, 0.8], [65, 0.4], [64, 1]];
export function muestra(timbre) {
  V.calla(); const ac = V.begin(); if (!ac) return; let t = ac.currentTime + 0.08;
  for (const [m, d] of MUESTRA) { V.nota(m, { t, d, timbre, vol: 0.6, cuerda: 'contralto' }); t += d; }
}

const NOTA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 4.2c0-.6.6-1 1.1-.8l5.6 2c.5.2.8.6.8 1.1v2.3c0 .5-.5.9-1 .7L13 8v9.1a3.6 3 0 1 1-2-2.7z"/></svg>';
// El botón de las lecciones: dice con qué suenan y abre una hoja para cambiarlo. antes: para lo que esté sonando
export function botonSonido(antes) {
  const t = h('span'), b = h('button', { class: 'sol-son', type: 'button', html: NOTA }), pinta = () => { t.textContent = V.INSTRUMENTOS[V.deLecciones()].nombre; b.setAttribute('aria-label', `Sonido de las lecciones: ${t.textContent}. Cambiarlo`); };
  b.append(t); pinta();
  return tap(b, () => {
    antes(); const cierra = () => { V.calla(); hideSheet(); }, listo = tap(h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Listo'), cierra);
    openSheet(h('div', { class: 'in at-op' }, h('h3', {}, 'Con qué suenan las lecciones'), eligeInstrumento(V.deLecciones(), (k) => { pon({ timbreLec: k }); pinta(); V.soloQuedan([k, V.dePartituras()]); muestra(k); }),
      h('p', { class: 'sol-ipie' }, 'Las partituras llevan el suyo: se cambia dentro de cada una, en Opciones.'), listo));
  }, 200);
}
