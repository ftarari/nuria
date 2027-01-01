// Dibujos de los juegos de leer música: el azulejo que tapa la estampa, los cantantes del coro, el gallo y el tren de los compases
const svg = (cls, vb, d, mas = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true"${mas}>${d}</svg>`;

// ---------- Azulejo ----------
const LOZA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="#FBF7EC" d="M0 0h40v40H0z"/><g fill="none" stroke="#1F5FA8" stroke-width="2.6"><path d="M0 15A15 15 0 0 0 15 0M25 0a15 15 0 0 0 15 15M40 25a15 15 0 0 0-15 15M15 40A15 15 0 0 0 0 25"/></g><g fill="#1F5FA8"><path d="M0 0h9a9 9 0 0 1-9 9zM40 0v9a9 9 0 0 1-9-9zM40 40h-9a9 9 0 0 1 9-9zM0 40v-9a9 9 0 0 1 9 9z"/></g><path d="M20 8c3 6 6 9 12 12-6 3-9 6-12 12-3-6-6-9-12-12 6-3 9-6 12-12z" fill="#E9A93A"/><circle cx="20" cy="20" r="4" fill="#0B7A54"/><path d="M.5.5h39v39H.5z" fill="none" stroke="#D9CFB6"/></svg>`;
export const AZULEJO = `url("data:image/svg+xml,${encodeURIComponent(LOZA)}")`;

// ---------- Los cantantes ----------
// Se asoman por detrás de la partitura: por eso solo se les ve de pecho para arriba
const PIEL = ['#F3CDA8', '#F0C39B', '#E3AE82', '#EDBE96'];
const pelo = [
  // Soprano: rubia, con moño
  ['<circle cx="50" cy="12" r="11" fill="#D9A648"/><path d="M26 44c-4-22 8-32 24-32s28 10 24 32c-2-4-4-8-6-11z" fill="#D9A648"/>', '<path d="M28 40c0-16 8-22 22-22s22 6 22 22c-4-8-10-12-18-13-10 0-20 3-26 13z" fill="#D9A648"/>'],
  // Contralto: melena castaña ondulada
  ['<path d="M50 9C30 9 22 22 23 40c0 10-7 14-5 24 2 9 12 12 20 9h24c8 3 18 0 20-9 2-10-5-14-5-24C78 22 70 9 50 9z" fill="#6B3B24"/>', '<path d="M27 42c-1-18 8-25 23-25 14 0 24 7 23 25-3-8-8-14-15-17-9 7-22 6-31 17z" fill="#7D4A2E"/><path d="M69 27l5-3-1 6 4 4-6 0-3 5-1-6-5-2z" fill="#E9A93A"/>'],
  // Tenor: moreno, con flequillo y perilla
  ['<path d="M28 42c-4-20 6-30 22-30s26 10 22 30z" fill="#2B2420"/>', '<path d="M28 38c-2-16 8-23 22-23s24 7 22 23c-3-6-5-8-8-10-10 3-22 0-28-4-3 4-6 8-8 14z" fill="#2B2420"/><path d="M44 64q6 5 12 0l-2 7q-4 3-8 0z" fill="#2B2420"/>'],
  // Bajo: calvo, con barba blanca
  ['<path d="M27 44c-3-6-2-10 0-14h46c2 4 3 8 0 14z" fill="#E9E6DF"/>', '<path d="M27 46c1 18 9 30 23 30s22-12 23-30c-3 6-6 9-10 10-4-3-22-3-26 0-4-1-7-4-10-10z" fill="#F1EEE8"/><path d="M36 53c5-5 11-4 14-1 3-3 9-4 14 1-5 2-10 3-14 1-4 2-9 1-14-1z" fill="#DAD5CB"/>'],
];
const VOZ = ['Soprano', 'Contralto', 'Tenor', 'Bajo'];
export function cantante(v, principal = true) {
  const p = PIEL[v], [atras, delante] = pelo[v], ropa = principal ? ['#0B6B45', '#0A5437'] : ['#7C8794', '#66707D'], y = v === 3 ? 61 : 58;
  return svg(`le-canta voz${v}${principal ? ' suya' : ''}`, '0 0 100 118', `<g class="ca-cuerpo">${atras}
<path d="M8 118c0-26 12-36 30-39h24c18 3 30 13 30 39z" fill="${ropa[0]}"/><path d="M38 79l12 17 12-17 6 3-18 27-18-27z" fill="#FBF6EA"/><path d="M50 96v22" stroke="${ropa[1]}" stroke-width="2.4"/>
<path d="M42 66h16v14q-8 9-16 0z" fill="${p}"/><path d="M42 72q8 6 16 0v4q-8 6-16 0z" fill="#00000018"/>
<g class="ca-cabeza"><ellipse cx="50" cy="44" rx="${v === 3 ? 24 : 22}" ry="${v === 3 ? 28 : 26}" fill="${p}"/><circle cx="27.5" cy="46" r="4.5" fill="${p}"/><circle cx="72.5" cy="46" r="4.5" fill="${p}"/>
<g fill="#E8836B" opacity=".45"><circle cx="36" cy="54" r="5"/><circle cx="64" cy="54" r="5"/></g>${delante}
<g class="ca-ojos" fill="#33261D"><ellipse cx="41" cy="44" rx="2.9" ry="3.5"/><ellipse cx="59" cy="44" rx="2.9" ry="3.5"/></g><path class="ca-felices" d="M36.5 45q4.5-5.5 9 0M54.5 45q4.5-5.5 9 0" fill="none" stroke="#33261D" stroke-width="2.4" stroke-linecap="round"/>
<path class="ca-cejas" d="M36 36q5-3.5 9-1M55 35q4-2.5 9 1" fill="none" stroke="${['#A87A2C', '#5A3220', '#2B2420', '#CFC9BD'][v]}" stroke-width="2.4" stroke-linecap="round"/>
<path class="ca-cerrada" d="M43 ${y}q7 5 14 0" fill="none" stroke="#A2453A" stroke-width="2.8" stroke-linecap="round"/><g class="ca-abierta"><ellipse cx="50" cy="${y + 1}" rx="6.5" ry="8" fill="#7E2A2A"/><path d="M45.5 ${y + 5}q4.5-4 9 0-4.5 5-9 0z" fill="#E77A6E"/><path d="M45.2 ${y - 3.5}q4.8-2.6 9.6 0v1.9h-9.6z" fill="#fff"/></g></g></g>`, ` data-voz="${VOZ[v]}"`);
}
export const manos = '<i class="le-mano iz"></i><i class="le-mano de"></i>';

// ---------- El gallo ----------
export const gallo = (cls = '') => svg('le-gallo ' + cls, '0 0 68 64', `<g class="ga-cola"><path d="M24 40C6 38 0 24 5 13c5 9 11 13 21 17z" fill="#0B7A54"/><path d="M22 43C6 46-1 37 1 27c6 6 12 8 21 9z" fill="#1F5FA8"/><path d="M27 37C16 27 17 13 26 7c-1 9 1 16 8 23z" fill="#E9A93A"/></g>
<path d="M31 50v8M39 50v8" stroke="#D9962E" stroke-width="2.6" stroke-linecap="round"/><path d="M27 60h8M35 60h8" stroke="#D9962E" stroke-width="2.6" stroke-linecap="round"/>
<path d="M20 38c0-7 9-10 17-8 4-3 5-9 5-15 0-6 4-9 9-9s9 4 9 9c0 8-2 13-4 19-2 11-11 18-22 18-8 0-14-6-14-14z" fill="#D2622F"/><path d="M42 17c0 8-3 13-8 16 7 6 18 4 22-3 2-5 4-9 4-14z" fill="#F0B14A"/><path class="ga-ala" d="M25 38c5-5 15-4 19 1-3 9-14 10-19-1z" fill="#A8432A"/>
<path d="M44 8c-3-5 1-8 4-5 0-5 5-5 6-1 3-3 6 1 4 6z" fill="#CF2F3A"/><g class="ga-pico"><path d="M59 12l9 3-9 3z" fill="#E9A93A"/></g><path class="ga-abajo" d="M59 17l7 1.5-7 1.5z" fill="#C98A22"/><path d="M56 20c3 2 3 7 0 9-3-2-3-7 0-9z" fill="#CF2F3A"/><circle cx="53" cy="13" r="2.3" fill="#fff"/><circle cx="53.6" cy="13" r="1.3" fill="#221A14"/>`);

// ---------- El tren ----------
export const COLOR_VAGON = ['#C8553D', '#1F6FA8', '#D9962E', '#0B8A63', '#8A4F86', '#2E7D86', '#B8324A', '#6F7F2A', '#4E63A6', '#9A6A3A'];
const rueda = (x, y, r, c = '#2B3038') => `<g class="tr-rueda" style="--o:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="#C9CED6" stroke-width="${r * 0.2}"/><path d="M${x - r * 0.6} ${y}h${r * 1.2}M${x} ${y - r * 0.6}v${r * 1.2}" stroke="#C9CED6" stroke-width="${r * 0.18}"/></g>`;
// Mira hacia la izquierda: detrás van los compases, en el orden en que se leen
const maquina = `<path d="M9 13h10l-2 14h-6z" fill="#2B3038"/><path d="M6 9q8-5 16 0v5H6z" fill="#C8433A"/><rect x="8" y="22" width="48" height="19" rx="8" fill="#0B6B45"/><path d="M22 22v19M38 22v19" stroke="#F2C566" stroke-width="2.2"/><path d="M27 22c0-7 8-7 8 0z" fill="#F2C566"/><circle cx="9.5" cy="31.5" r="4.2" fill="#FFE9A6" stroke="#D9962E" stroke-width="1.6"/><path d="M50 8h30v33H50z" fill="#C8433A"/><path d="M46 5h38v5H46z" rx="2" fill="#7E2A22"/><rect x="55" y="14" width="10" height="12" rx="1.5" fill="#BFE3F2"/><rect x="68" y="14" width="8" height="12" rx="1.5" fill="#BFE3F2"/><path d="M4 41h78v4H4z" fill="#2B3038"/><path d="M4 45L0 53h12v-8z" fill="#7E2A22"/>${rueda(21, 48, 6)}${rueda(37, 48, 6)}${rueda(62, 46, 8.5)}`;
export const locomotora = (cls = '') => svg('le-loco ' + cls, '0 0 84 56', `<g class="tr-bota">${maquina}</g>`);
const notita = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><ellipse rx="5" ry="3.9" transform="rotate(-20)"/><path d="M3.4-1.5V-20c4 1 7 4 6.5 9-1.3-2.6-3-3.5-4.7-3.7V-1z"/></g>`;
const monte = (d, c) => `<path d="${d}" fill="${c}"/>`;
const olivo = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0c1-6 0-9-3-13h4l2 5 2-6h3c-2 5-3 8-2 14z" fill="#7A5A3C"/><ellipse cx="0" cy="-19" rx="14" ry="10" fill="#6E8F5B"/><ellipse cx="-7" cy="-15" rx="8" ry="6" fill="#7FA069"/><ellipse cx="7" cy="-22" rx="8" ry="6" fill="#86A871"/></g>`;
const cortijo = (x, y) => `<rect x="${x}" y="${y - 16}" width="34" height="16" fill="#FBF6EA"/><path d="M${x - 3} ${y - 16}h40l-6-8h-28z" fill="#C8693F"/><path d="M${x + 14} ${y}v-8a3 3 0 0 1 6 0v8z" fill="#7A4A2A"/><rect x="${x + 5}" y="${y - 11}" width="5" height="5" fill="#8FB7C9"/><rect x="${x + 24}" y="${y - 11}" width="5" height="5" fill="#8FB7C9"/>`;
// El campo pasa por detrás dos veces seguidas, para que no se acabe nunca
const doble = (cls, d) => `<g class="${cls}">${d}<g transform="translate(400 0)">${d}</g><g transform="translate(-400 0)">${d}</g></g>`;
// colores: los de los vagones, ya en orden
export function trenEnMarcha(colores) {
  const n = colores.length, w = 40, largo = 88 + n * (w + 4), k = Math.min(1.15, 300 / largo), x0 = 160 - largo * k / 2;
  const vagones = colores.map((c, i) => { const x = 88 + i * (w + 4); return `<g class="tr-vagon" data-i="${i}" style="animation-delay:${-i * 0.13}s"><path d="M${x - 5} 42h8" stroke="#2B3038" stroke-width="2.4"/><rect x="${x}" y="17" width="${w}" height="25" rx="3" fill="${c}"/><path d="M${x - 2} 17q${w / 2 + 2}-10 ${w + 4} 0z" fill="#00000040"/><path d="M${x - 2} 17q${w / 2 + 2}-9 ${w + 4} 0z" fill="${c}"/><rect x="${x + 4}" y="20" width="${w - 8}" height="17" rx="2" fill="#FFFDF7"/><path d="M${x + 4} 25h${w - 8}M${x + 4} 29h${w - 8}M${x + 4} 33h${w - 8}" stroke="${c}" stroke-opacity=".4" stroke-width=".8"/>${notita(x + 11 + (i % 2) * 2, 32 - (i * 5 % 3) * 2, 0.52, c)}${notita(x + 25 - (i % 3), 30 - ((i + 1) * 7 % 3) * 2, 0.52, c)}${rueda(x + 9, 48, 5)}${rueda(x + w - 9, 48, 5)}</g>`; }).join('');
  return svg('le-viaje', '0 0 320 180', `<defs><linearGradient id="tr-cielo" x2="0" y2="1"><stop offset="0" stop-color="#7CC3E8"/><stop offset=".6" stop-color="#CDE9F2"/><stop offset="1" stop-color="#FFF0CF"/></linearGradient></defs><path d="M-200-200h720v600h-720z" fill="url(#tr-cielo)"/><circle cx="262" cy="38" r="25" fill="#FFE28A" opacity=".35"/><circle cx="262" cy="38" r="16" fill="#FFD25E"/>
${doble('tr-lejos', monte('M0 180V104q50-34 100-12t100-14 100 10 100 16v76z', '#9CB9A0') + '<g fill="#fff" opacity=".85"><ellipse cx="70" cy="34" rx="24" ry="7"/><ellipse cx="84" cy="29" rx="14" ry="7"/><ellipse cx="300" cy="52" rx="22" ry="6"/></g>')}
${doble('tr-medio', monte('M0 200V126q60-22 130-6t140-8 130 14v74z', '#7FAA6C') + cortijo(60, 125) + olivo(130, 126) + olivo(166, 122, 0.85) + olivo(250, 118, 0.9) + olivo(290, 118) + olivo(360, 124, 0.9) + olivo(20, 128, 0.9))}
<path d="M-200 142h720v260h-720z" fill="#B99A63"/><path d="M-200 142h720v5h-720z" fill="#8E7344"/>${doble('tr-via', Array.from({ length: 25 }, (_, i) => `<path d="M${i * 16} 147h8v4h-8z" fill="#5E4A2C"/>`).join(''))}<path d="M-200 144.5h720" stroke="#EDE6D8" stroke-width="1.8"/>
${doble('tr-cerca', monte('M0 400V166q80-10 160-2t120-4 120 6v234z', '#5E8F4E') + Array.from({ length: 14 }, (_, i) => `<circle cx="${i * 29 + 6}" cy="${169 + (i * 7) % 9}" r="2.2" fill="${['#F4D35E', '#D9534A', '#fff'][i % 3]}"/>`).join(''))}
<g transform="translate(${x0.toFixed(1)} ${(145 - 54 * k).toFixed(1)}) scale(${k.toFixed(3)})"><g class="tr-humo">${[0, 1, 2].map((i) => `<g class="tr-nota" style="animation-delay:${-i * 0.7}s">${notita(16, 6, 0.95, ['#6B3A63', '#C8553D', '#1F4E9C'][i])}</g>`).join('')}</g><g class="tr-vagon">${maquina}</g>${vagones}</g>`, ' preserveAspectRatio="xMidYMid slice"');
}

// ---------- Instrumentos ----------
export const violin = () => svg('le-canta le-instr', '0 0 100 118', `<g transform="rotate(24 50 62)"><path d="M50 40c13 0 19 7 17 15-1 5-6 6-6 11s8 7 9 15c2 13-8 20-20 20s-22-7-20-20c1-8 9-10 9-15s-5-6-6-11c-2-8 4-15 17-15z" fill="#B4602B" stroke="#7E3D18" stroke-width="2"/><path d="M50 44c10 0 14 5 13 11-1 4-6 6-6 11s7 8 8 15c1 10-6 16-15 16z" fill="#D07F3E" opacity=".55"/><path d="M46.5 8h7v58h-7z" fill="#33231B"/><path d="M45 8c-2-6 3-10 7-7 4 2 2 8-1 7" fill="none" stroke="#7E3D18" stroke-width="4" stroke-linecap="round"/><path d="M41 12h-4M59 16h4M41 20h-4M59 24h4" stroke="#7E3D18" stroke-width="3" stroke-linecap="round"/><path d="M44 88h12l-2 8h-8z" fill="#33231B"/><path d="M43 78h14" stroke="#F0C48A" stroke-width="3.4" stroke-linecap="round"/><path d="M48 14v76M50 14v76M52 14v76" stroke="#F6E9CF" stroke-width=".9"/><path d="M39 67q-4 6 0 12M61 67q4 6 0 12" fill="none" stroke="#33231B" stroke-width="2.2" stroke-linecap="round"/></g><g class="in-arco"><path d="M12 92L92 52" stroke="#5E3219" stroke-width="3.2" stroke-linecap="round"/><path d="M14 95.5L93 56" stroke="#FBF6EA" stroke-width="1.8"/></g>`);
export const trompeta = () => svg('le-canta le-instr', '0 0 100 118', `<g class="in-tubo" transform="rotate(-14 50 60)"><path d="M10 50h62" stroke="#E2A32F" stroke-width="6" stroke-linecap="round"/><path d="M28 50v14q0 12 12 12h22q12 0 12-12V50" fill="none" stroke="#C98618" stroke-width="6"/><path d="M66 50c12 0 18-8 25-20v40c-7-12-13-20-25-20z" fill="#F2BE4B"/><ellipse cx="91" cy="50" rx="4.5" ry="20" fill="#B97A14"/><path d="M5 45h5v10H5z" fill="#F2BE4B"/><path d="M38 40h7v34h-7zM48 40h7v34h-7zM58 40h7v34h-7z" fill="#F2BE4B" stroke="#B97A14" stroke-width="1.4"/><path d="M41.5 40v-8M51.5 40v-8M61.5 40v-8" stroke="#B97A14" stroke-width="3"/><path d="M37 31h9M47 31h9M57 31h9" stroke="#FFF3CF" stroke-width="4" stroke-linecap="round"/><path d="M14 47.5h50" stroke="#FFF3CF" stroke-width="1.6" opacity=".8"/></g>`);
