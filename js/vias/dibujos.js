// Dibujos del juego de los trenes: los vagones de las cartas, los trenes del mapa y los adornos. Todo propio, en SVG.

// Color de cada mercancía: [principal, oscuro, claro]
export const COLOR = [['#7F9F2B', '#566F17', '#E9F0CF'], ['#7A2E6E', '#551C4C', '#F0DCEC'], ['#E2AE2B', '#A6790D', '#FBEFC9'], ['#2F72B8', '#1D4F86', '#D6E6F6'], ['#444B55', '#272C34', '#DEE1E6'], ['#C4402F', '#8E281B', '#F9DAD4'], ['#FBFAF6', '#8F97A3', '#FFFFFF'], ['#E9B44C', '#8A5A12', '#FFF1CF']];
const RUEDA = (x) => `<g transform="translate(${x} 35)"><circle r="4.1" fill="#3A3F47"/><circle r="1.5" fill="#C9CED6"/></g>`;
const bajos = (c, o) => `<path d="M4 31h52" stroke="${o}" stroke-width="3" stroke-linecap="round"/><path d="M1.5 32.5h3M55.5 32.5h3" stroke="#6B717B" stroke-width="2" stroke-linecap="round"/>${RUEDA(14)}${RUEDA(46)}<path d="M3 39.7h54" stroke="#A79E8C" stroke-width="1.3" stroke-linecap="round"/>`;
const barril = (x, y, r = 6) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#A9713A" stroke="#6E4520" stroke-width="1.3"/><circle r="${r - 2.2}" fill="none" stroke="#6E4520" stroke-width=".9"/><path d="M-${r - 2.2} 0h${2 * (r - 2.2)}" stroke="#6E4520" stroke-width=".8"/></g>`;
const saco = (x, y) => `<path transform="translate(${x} ${y})" d="M-4.8 8c-1.8-4-1.4-9 1.8-10.4L-4-5.2h8L3-2.4C6.2-1 6.6 4 4.8 8z" fill="#EBD9AE" stroke="#A98A4B" stroke-width="1"/>`;
// Vagones de lado, cada mercancía con el suyo: se distinguen también por la forma
const VAGON = [
  // aceite: cisterna
  ([c, o, l]) => `<rect x="7" y="13" width="46" height="16" rx="8" fill="${c}" stroke="${o}" stroke-width="1.5"/><path d="M13 17.5h34" stroke="${l}" stroke-width="2.2" stroke-linecap="round" opacity=".75"/><rect x="26" y="8" width="8" height="6" rx="1.8" fill="${o}"/><path d="M19 13.5v15M41 13.5v15" stroke="${o}" stroke-width="1.3"/><path d="M30 18.2c2.6 3 3.7 4.5 3.7 6.1a3.7 3.7 0 0 1-7.4 0c0-1.6 1.1-3.1 3.7-6.1z" fill="#FFF6D8"/>`,
  // vino: toneles
  ([c, o, l]) => `<path d="M6 21h48l-2 8.5H8z" fill="${c}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/>${barril(15, 16.5)}${barril(30, 16.5)}${barril(45, 16.5)}<path d="M7 23.5h46" stroke="${l}" stroke-width="1.5" opacity=".7"/>`,
  // trigo: sacos en vagón de bordes bajos
  ([c, o, l]) => `${saco(16, 13)}${saco(30, 12)}${saco(44, 13)}${saco(23, 14.5)}${saco(37, 14.5)}<path d="M6 19.5h48v10H6z" fill="${c}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/><path d="M15.5 20v9M25 20v9M35 20v9M44.5 20v9" stroke="${o}" stroke-width="1" opacity=".7"/><path d="M8 22h44" stroke="${l}" stroke-width="1.4" opacity=".8"/>`,
  // pescado: vagón cerrado
  ([c, o, l]) => `<path d="M7 12h46v17.5H7z" fill="${c}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 12.5C15 6 45 6 55 12.5z" fill="${o}"/><path d="M22 20.5c3.2-4.2 9.6-4.6 13.2-.4l4-3v7l-4-3c-3.6 4.2-10 3.8-13.2-.6z" fill="${l}"/><circle cx="26" cy="19.7" r=".9" fill="${o}"/><path d="M12 14.5v13M48 14.5v13" stroke="${o}" stroke-width="1.2" opacity=".6"/>`,
  // carbón: vagón abierto a rebosar
  ([c, o, l]) => `<path d="M9 18c2-5 6-4 8-7 3-3 6 0 8-2s6-2 8 0 5-1 8 2 6 2 10 7z" fill="#20242A"/><path d="M16 14l2-1.5M27 11.5l2-1M38 13l2 .5M22 16l1.5-1" stroke="#8A93A0" stroke-width="1.2" stroke-linecap="round"/><path d="M5 17.5h50l-2.5 12h-45z" fill="${c}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 18l1 11M30 18v11M42 18l-1 11" stroke="${l}" stroke-width="1" opacity=".45"/>`,
  // mineral: vagoneta basculante
  ([c, o, l]) => `<path d="M13 15c3-4 7-3 9-5s5-1 7 0 5-1 8 1 6 0 10 4z" fill="#E08A5C" stroke="${o}" stroke-width="1"/><path d="M7 14.5h46L43 29.5H17z" fill="${c}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 17h38" stroke="${l}" stroke-width="1.5" opacity=".7"/><path d="M22 17l3 12M38 17l-3 12" stroke="${o}" stroke-width="1.1"/>`,
  // mármol: bloques atados
  ([c, o, l]) => `<rect x="8" y="16" width="20" height="13" rx="1" fill="#FDFCF9" stroke="${o}" stroke-width="1.4"/><rect x="30" y="16" width="22" height="13" rx="1" fill="#F0EEE9" stroke="${o}" stroke-width="1.4"/><rect x="18" y="6" width="22" height="10" rx="1" fill="#F8F6F1" stroke="${o}" stroke-width="1.4"/><path d="M12 20c3 1 5 5 9 6M35 19c4 2 7 1 11 7M23 9c3 0 5 4 10 4" fill="none" stroke="#BFC5CD" stroke-width="1.2" stroke-linecap="round"/><path d="M5 30h50" stroke="${o}" stroke-width="2.5"/>`,
];
const FAROL_SVG = `<circle cx="30" cy="22" r="17" fill="#FFE08A" opacity=".55"/><circle cx="30" cy="22" r="11.5" fill="#FFF3C4" opacity=".9"/><path d="M23 9.5a7 7 0 0 1 14 0" fill="none" stroke="#6E4A16" stroke-width="2"/><path d="M24 11.5h12l2 4H22z" fill="#8A5A12"/><path d="M23 15.5h14l1.5 14h-17z" fill="#FFF8DE" stroke="#6E4A16" stroke-width="1.7" stroke-linejoin="round"/><path d="M30 18.5c3 3.6 3.7 5 3.7 6.6a3.7 3.7 0 0 1-7.4 0c0-1.6.7-3 3.7-6.6z" fill="#F08A24"/><path d="M30 22.5c1.3 1.6 1.6 2.3 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.7.3-1.4 1.6-3z" fill="#FFE27A"/><path d="M20.5 29.5h19l1.5 5h-22z" fill="#8A5A12"/>`;
export const vagon = (c) => `<svg class="vi-vag" viewBox="0 0 60 41" aria-hidden="true">${c === 7 ? FAROL_SVG : bajos(COLOR[c][0], COLOR[c][1]) + VAGON[c](COLOR[c])}</svg>`;

// Marca pequeña de cada mercancía, para no fiarlo todo al color. Se dibuja en el centro de cada tramo libre (unidades del mapa)
export const MARCA = ['<circle r="3.6"/>', '<path d="M0-4.8 4.8 0 0 4.8-4.8 0z"/>', '<path d="M-4-4v8M0-4v8M4-4v8" fill="none" stroke-width="1.9"/>', '<path d="M-6 0c2-3.5 4-3.5 6 0s4 3.5 6 0" fill="none" stroke-width="2.2"/>', '<path d="M-3.4-3.4l6.8 6.8M3.4-3.4l-6.8 6.8" fill="none" stroke-width="2.2"/>', '<path d="M0-4.6 4.8 3.6H-4.8z"/>', '<path d="M-4.5 0h9" fill="none" stroke-width="2.4"/>', ''];

// Trenes vistos desde arriba, con su centro en 0,0 y mirando a la derecha: la máquina y los vagones. l: largo; c, o: colores de la compañía
export const maquina = (l, c, o) => { const a = l / 2; return `<path d="M${-a} -8h${l - 9}q9 1 9 8t-9 8h${9 - l}z" fill="${c}" stroke="#fff" stroke-width="2"/><rect x="${-a + 2}" y="-6.5" width="9" height="13" rx="1.5" fill="${o}"/><path d="M${-a + 13} -3.5H${a - 7}M${-a + 13} 3.5H${a - 7}" stroke="${o}" stroke-width="1.5"/><circle cx="${a - 7}" cy="0" r="3.3" fill="#23272E" stroke="#F6E3B0" stroke-width="1.3"/>`; };
export const vagonArriba = (l, c, o) => { const a = l / 2; return `<rect x="${-a}" y="-8" width="${l}" height="16" rx="3" fill="${c}" stroke="#fff" stroke-width="2"/><rect x="${-a + 4}" y="-4.5" width="${l - 8}" height="9" rx="1.5" fill="${o}" opacity=".55"/><path d="M${-a + 6} 0h${l - 12}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>`; };

// Adornos del mar y rosa de los vientos (unidades del mapa)
export const VAPOR = '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-34 6h66l-8 13h-50z" fill="#F7F3E8" stroke="#4F7886" stroke-width="2.4"/><path d="M-20 6v-9h32v9" fill="#fff" stroke="#4F7886" stroke-width="2.2"/><path d="M-9-3v-14h9v14" fill="#C4402F" stroke="#4F7886" stroke-width="2"/><path d="M22 6v-20M-27 6v-16" stroke="#4F7886" stroke-width="1.8"/><path d="M-5-22c-5-4 1-8-4-12M4-24c-3-3 3-6 1-11" stroke="#fff" stroke-width="3.5" opacity=".85"/><path d="M-46 24q7-5 14 0t14 0 14 0 14 0 14 0 14 0" stroke="#fff" stroke-width="2.4" opacity=".8"/></g>';
export const VELERO = '<g stroke-linecap="round" stroke-linejoin="round"><path d="M-18 8h34l-6 9h-22z" fill="#A9713A" stroke="#4F7886" stroke-width="2"/><path d="M-1 6v-34" stroke="#4F7886" stroke-width="2"/><path d="M1-27q17 12 14 30H1z" fill="#fff" stroke="#4F7886" stroke-width="1.8"/><path d="M-3-22q-12 11-12 25h12z" fill="#F7F0DC" stroke="#4F7886" stroke-width="1.8"/><path d="M-30 21q6-4 12 0t12 0 12 0 12 0 12 0" fill="none" stroke="#fff" stroke-width="2.2" opacity=".8"/></g>';
export const ROSA = '<g><circle r="25" fill="#FBF6E6" opacity=".8" stroke="#A99466" stroke-width="1.6"/><path d="M0-34 6-6 34 0 6 6 0 34-6 6-34 0-6-6z" fill="#E8D9AE" stroke="#8F7A48" stroke-width="1.5" stroke-linejoin="round"/><path d="M0-34V0l6-6zM34 0H0l6 6zM0 34V0l-6 6zM-34 0H0l-6-6z" fill="#8F7A48"/></g>';
// Iconos de la pantalla
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IC = {
  cartas: ic('<rect x="8" y="3.5" width="12" height="15" rx="2.5"/><path d="M5 7.5 4 18a2.5 2.5 0 0 0 2.3 2.7l8.7.8"/>'),
  encargo: ic('<path d="M6 3h9l4 4v14H6z"/><path d="M14.5 3.5V8H19M9 12h7M9 16h5"/>'),
  bandera: ic('<path d="M6 21V4M6 4.5h11l-2.5 3.750L17 12H6"/>'),
  bien: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  via: ic('<path d="M8 3 5 21M16 3l3 18M7 8h10M6.2 13h11.6M5.4 18h13.2"/>'),
  red: ic('<circle cx="6" cy="17" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="18.5" cy="15" r="2.5"/><path d="M7.3 14.8 10.8 8.2M13.6 8l3.5 5"/>'),
};
