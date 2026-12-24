// Un dibujo para cada canción de serie, a dos tintas: la clara es currentColor y la dorada, la de .o (relleno) y .ol (trazo)
const D = {
  luna: '<path d="M29 7a17.5 17.5 0 1 0 12 25.5A15.5 15.5 0 0 1 29 7z"/><path class="o" d="M36.5 9l1.7 4.3 4.3 1.7-4.3 1.7-1.7 4.3-1.7-4.3-4.3-1.7 4.3-1.7z"/>',
  campana: '<path d="M24 9.5c-7.2 0-10.3 5.4-10.3 12.3 0 7.5-2.5 9.7-5.2 13.2h31c-2.7-3.5-5.2-5.7-5.2-13.2 0-6.9-3.1-12.3-10.3-12.3z"/><circle class="o" cx="24" cy="39" r="3.7"/><path class="ol" d="M20.7 9.2a3.3 3.3 0 1 1 6.6 0"/>',
  peces: '<path d="M6 17c5.5-7.5 15.5-7.5 21.5-1.2L36 10.5v13l-8.5-5.3C21.5 24.5 11.5 24.5 6 17z"/><path class="o" d="M42 33c-5-6.5-14-6.5-19.5-1L15 27.5v11l7.5-4.5C28 39.5 37 39.5 42 33z"/>',
  burra: '<path d="M15.5 18.5C11 14 9.5 8.5 11 5c4.5 1.5 8.5 6 9.7 11.2h6.6C28.5 11 32.5 6.5 37 5c1.5 3.5 0 9-4.5 13.5 1 4 .5 9-1 13.5h-15c-1.5-4.5-2-9.5-1-13.5z"/><path class="o" d="M16 33.5h16c1.5 5-2 9.5-8 9.5s-9.5-4.5-8-9.5z"/><circle cx="19.7" cy="23.5" r="1.9" fill="#0007"/><circle cx="28.3" cy="23.5" r="1.9" fill="#0007"/>',
  cuna: '<path d="M7 21h34c0 9.5-5 15-17 15S7 30.5 7 21z"/><path class="ol" d="M9 41.5c9.5 2.7 20.5 2.7 30 0"/><path class="ol" d="M14 35l-3 6M34 35l3 6"/><path class="o" d="M24 5l1.9 4.9 4.9 1.9-4.9 1.9L24 18.6l-1.9-4.9-4.9-1.9 4.9-1.9z"/>',
  estrella: '<path d="M30 6l2.6 8 8.4 0-6.8 4.9 2.6 8-6.8-5-6.8 5 2.6-8L19 14l8.4 0z"/><path class="ol" d="M22 24.5L8 38.5M26.5 28L15.5 41M18.5 20.5L7 28.5"/>',
  manton: '<path d="M5 10h38L24 35z"/><path class="ol" d="M7.5 14v7M12 20v7.5M17 26.5V34M24 35.5V43M31 26.5V34M36 20v7.5M40.5 14v7"/><circle class="o" cx="24" cy="18" r="4.6"/><circle class="o" cx="15" cy="14.5" r="2.3"/><circle class="o" cx="33" cy="14.5" r="2.3"/>',
  rosa: '<path d="M24 5.5c3 0 5 1.2 6.3 2.7 3.2.3 5.2 3 5 6 1 3.3-.6 6.4-3.5 7.8-1.7 2.5-4.5 3.5-7.8 3.5s-6.1-1-7.8-3.5c-2.9-1.4-4.5-4.5-3.5-7.8-.2-3 1.8-5.7 5-6C19 6.7 21 5.5 24 5.5z"/><path d="M27.5 14.5c0-2.3-1.6-3.7-3.7-3.7-2.5 0-4.3 1.8-4.3 4.2 0 3 2.3 5 5.2 5 3.4 0 6-2.5 6-6M17 17.5c.8 3.5 3.8 5.5 7.5 5.5" fill="none" stroke="#0006" stroke-width="1.7" stroke-linecap="round"/><path class="ol" d="M24 26.5V43"/><path class="o" d="M24 39c-1-5.5-6-8-11-7.5.5 5.2 5 8.3 11 7.5zM24.5 35c1-4.7 5-6.7 9.5-6.2-.5 4.3-4.5 7.1-9.5 6.2z"/>',
  pluma: '<path d="M39 6C24 7 12.5 15.5 12 31.5l2.5 2.5C31 34.5 39.5 22.5 39 6z"/><path class="ol" d="M8 41l8-9.5L29 17"/><path class="ol" d="M20 34.2l1.5-7.7M28.5 28.5l.5-7"/>',
  copa: '<path d="M14 7h20c1 11-3 18-10 18S13 18 14 7z"/><path class="ol" d="M24 25v14M16 41.5h16"/><path class="o" d="M15.3 14.5h17.4c-.9 5.5-4 8.3-8.7 8.3s-7.8-2.8-8.7-8.3z"/>',
  lira: '<path d="M11 8c0 5 5 6 5 12 0 5-3 6-3 11 0 6 5 10 11 10s11-4 11-10c0-5-3-6-3-11 0-6 5-7 5-12-5 0-9 5-9 12 0 5 3 7 3 11 0 3-3 5.5-7 5.5S17 34 17 31c0-4 3-6 3-11 0-7-4-12-9-12z"/><path class="ol" d="M14.5 14.5h19M21.5 15v20M24 15v20M26.5 15v20"/>',
  paloma: '<path d="M44 13.5l-6-1.2C36 9.5 32 9 29.5 11.5L25 17 9 9c-.5 8 3 13.5 9 16L6 32c7 4.5 18 5 25-2 4.5-4.5 5-9 6.5-13.5z"/><path class="ol" d="M36.5 24.5c3.5.5 5.5 3 6 6.5M39.5 26.5l3.8-.7"/><circle cx="35" cy="14.5" r="1.3" fill="#0008"/>',
  gallo: '<path d="M34 13c3.5 1 5 4 4.5 7.5l4 1.5-4.5 1.5C37 33 31 38 24 38 15 38 8 31.5 7 17c4 3.5 7 4 9.5 7 3.5 1.5 7-.5 9-5 1.5-4 4.5-7 8.5-6z"/><path class="o" d="M27 12c-1.5-3 .5-5.5 2.5-5 .5-2.5 4-2.5 4.5 0 2.5-.7 4.5 2 3 4.8-3-1.5-7-1.5-10 .2z"/><path class="ol" d="M21 38v5M27.5 37.5V43"/><circle cx="33.5" cy="17.5" r="1.4" fill="#0008"/>',
  barca: '<path d="M7 29h34l-5 8.5H12z"/><path d="M22 7v19H9.5C15 21 19.5 14.5 22 7z"/><path class="o" d="M25 11c6 3 9.5 8.5 10.5 15H25z"/><path class="ol" d="M5 42c3.2-2.6 6.3-2.6 9.5 0s6.3 2.6 9.5 0 6.3-2.6 9.5 0 6.3 2.6 9.5 0"/>',
  trebol: '<path d="M24 22c-6-1.5-9-5-8-9 1-3.7 5.5-4 8-1 2.5-3 7-2.7 8 1 1 4-2 7.5-8 9zM23 24c-1.5 6-5 9-9 8-3.7-1-4-5.5-1-8-3-2.5-2.7-7 1-8 4-1 7.5 2 9 8zM25 24c1.5 6 5 9 9 8 3.7-1 4-5.5 1-8 3-2.5 2.7-7-1-8-4-1-7.5 2-9 8z"/><path class="ol" d="M24 24c0 7 1 12 5.5 17.5"/>',
  sol: '<path d="M11 33a13 13 0 0 1 26 0z"/><path class="ol" d="M4 33h40M9 39.5h30M24 8v6.5M7 16.5l5 4.5M41 16.5l-5 4.5"/><path class="ol" d="M14.5 9.5l3 6M33.5 9.5l-3 6"/>',
  trompeta: '<path d="M43 11v20c-4-4.5-8-6.5-14-7H8c-2.2 0-3-1.3-3-3s.8-3 3-3h21c6-.5 10-2.5 14-7z"/><path class="ol" d="M13 24.5v6.5c0 4 2.5 6 6 6h6c3.5 0 6-2 6-6v-6"/><path class="ol" d="M17 17v-6M22 17v-6M27 17v-6"/>',
  carro: '<path fill-rule="evenodd" d="M24 7a17 17 0 1 1 0 34 17 17 0 0 1 0-34zm0 4.2a12.8 12.8 0 1 0 0 25.6 12.8 12.8 0 0 0 0-25.6z"/><path class="ol" d="M24 12v24M12 24h24M15.5 15.5l17 17M32.5 15.5l-17 17"/><circle cx="24" cy="24" r="4"/>',
};
export const dibujo = (n) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${(D[n] || D.estrella)}</svg>`;
const T = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const MICRO = T('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>');
export const NOTA = T('<path d="M9 17.5v-11l10-2v11"/><circle cx="6.6" cy="17.5" r="2.4"/><circle cx="16.6" cy="15.5" r="2.4"/>');
export const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.85l11-6.8a1 1 0 0 0 0-1.7l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';
export const INICIO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5.5" width="2.6" height="13" rx="1.2"/><path d="M19 6.7v10.6a1 1 0 0 1-1.5.85l-8.3-5.3a1 1 0 0 1 0-1.7l8.3-5.3a1 1 0 0 1 1.5.85z"/></svg>';
export const MANDOS = T('<path d="M4 7h9M18.5 7H20M4 17h2M11.5 17H20"/><circle cx="15.7" cy="7" r="2.5"/><circle cx="8.7" cy="17" r="2.5"/>');
export const MAS = T('<path d="M12 5v14M5 12h14"/>'), MENOS = T('<path d="M5 12h14"/>');
export const LAPIZ = T('<path d="M4 20l1-4.2L15.8 5a2.3 2.3 0 0 1 3.2 3.2L8.2 19z"/>');
export const PAPELERA = T('<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10.2 10.5v5.4M13.8 10.5v5.4"/>');
