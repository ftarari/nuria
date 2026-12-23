// Escenas verdiblancas: el partido y el bar de la peña
import { R, C, E, P, L, G, T, txt, times, seq, lin, sombra, persona, nube, paloma } from './base.js';

const V = '#0E8A4A', V2 = '#0B6B3A';
// Futbolista. op: camiseta a rayas (true) o lisa
const jugador = (x, y, s, { rayas = true, lisa = '#D9A23A', calz = '#FFFFFF', med = V, piel = '#E0AE84', pelo = '#3A2A20', num = '', flip = false, pose = 0 } = {}) => {
  const id = `r${Math.round(x)}${Math.round(y)}`;
  const cam = 'M-20-134C-14-142 14-142 20-134L21-78H-21Z';
  let b = pose ? L('M-9-56L-26-34L-48-30', piel, 11) + L('M-26-34L-46-30', med, 11) + P('M-46-37l-14 2 2 13 12-3z', '#22252B') + L('M9-56L14-28L10-2', piel, 11) + L('M14-26L11-4', med, 11) + P('M4 0c0-8 18-8 20 0z', '#22252B') : L('M-9-56L-12-28L-12-4', piel, 11) + L('M-12-26L-12-4', med, 11) + L('M9-56L12-28L12-4', piel, 11) + L('M12-26L12-4', med, 11) + P('M-20 0c0-8 16-8 16 0zM4 0c0-8 16-8 16 0z', '#22252B');
  b += P('M-20-86H20L23-50H3L0-66L-3-50H-23Z', calz);
  b += L('M-19-128L-32-108L-38-90', piel, 9) + L('M19-128L34-112L44-122', piel, 9);
  b += `<clipPath id="${id}"><path d="${cam}"/></clipPath>` + P(cam, rayas ? '#FFFFFF' : lisa) + (rayas ? `<g clip-path="url(#${id})">${times(4, (i) => R(-21 + i * 12, -144, 6, 70, V))}</g>` : '') + L('M-19-130L-29-114', rayas ? V : lisa, 12) + L('M19-130L30-117', rayas ? V : lisa, 12);
  if (num) b += T(0, 0, 1, txt(0, -92, 24, rayas ? V2 : '#FFFFFF', num, rayas ? 'stroke="#FFFFFF" stroke-width="5" paint-order="stroke"' : ''), flip);
  b += R(-5, -148, 10, 14, piel, 3) + C(0, -160, 15, piel) + P('M-16-160C-18-182 18-184 16-160C10-170 0-172-6-170C-11-168-14-165-16-160Z', pelo) + C(-5, -158, 1.7, '#2B211A') + C(6, -158, 1.7, '#2B211A') + L('M-3-151q4 2 7 0', '#A8543C', 1.8);
  return T(x, y, s, b, flip);
};
const bandera = (x, y, s, c1 = V, c2 = '#FFFFFF', flip = false) => T(x, y, s, L('M0 0V-120', '#8A7A62', 4) + P('M0-120C22-132 38-108 62-118V-72C38-62 22-86 0-74Z', c1) + P('M0-105C22-117 38-93 62-103V-88C38-78 22-102 0-90Z', c2), flip);

const partido = {
  id: 'partido', theme: 'betis', label: 'Tarde de partido', W: 1200, H: 860,
  draw(o) {
    const r = seq(23); let s = `<defs>${lin('bpc', '#79B9E2', '#DDF0F4')}${lin('bpg', '#5DB060', '#3F954D')}</defs>` + R(0, 0, 1200, 300, 'url(#bpc)');
    s += nube(300, 90, .9) + G('nube', nube(o('nube', 0) ? 760 : 850, 70, .7)) + G('dirigible', o('dirigible', 0) ? E(560, 74, 58, 22, '#F2F5F2') + P('M608 74l26-18v36z', V) + R(544, 94, 30, 10, '#5B6B62', 4) + R(516, 70, 88, 7, V) : '');
    // Grada
    s += P('M0 150C300 90 900 90 1200 150V440H0Z', '#D9DED6') + P('M0 150C300 90 900 90 1200 150V172C900 112 300 112 0 172Z', V2);
    s += times(12, (i) => R(40 + i * 100, 96 - Math.sin((i + .4) / 12 * 3.14) * 34, 6, 60, '#6F7F77'));
    const cols = [V, '#FFFFFF', V, '#FFFFFF', '#2F9E62', '#F4F6F2', V2, '#E9C66B', '#FFFFFF', V];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 40; i++) { const x = 12 + i * 30.4 + (f % 2) * 14, y = 208 + f * 36 - Math.sin(x / 1200 * 3.14) * 40 * (1 - f * .13), c = cols[Math.floor(r() * 10)], piel = ['#E9B98F', '#D9A277', '#C68A60'][Math.floor(r() * 3)], pelo = ['#3A2A20', '#6B4326', '#2B2A2E', '#B58A4E', '#8C8C8C'][Math.floor(r() * 5)]; s += P(`M${x - 11} ${y + 24}C${x - 12} ${y + 6} ${x + 12} ${y + 6} ${x + 11} ${y + 24}Z`, c) + C(x, y, 8, piel) + P(`M${x - 8} ${y - 1}C${x - 9} ${y - 12} ${x + 9} ${y - 12} ${x + 8} ${y - 1}C${x + 3} ${y - 6} ${x - 3} ${y - 6} ${x - 8} ${y - 1}Z`, pelo); }
    s += G('pancarta', R(150, 222, 270, 50, o('pancarta', '#FFFFFF'), 3) + txt(285, 256, 27, o('pancarta', '#FFFFFF') === '#FFFFFF' ? V2 : '#FFFFFF', '¡MUCHO BETIS!'));
    s += G('bufanda', o('bufanda', 1) ? P('M700 262Q750 282 800 262L804 284Q750 304 696 284Z', V) + times(4, (i) => P(`M${712 + i * 22} ${268 + Math.min(i, 3 - i) * 5}l12 2 0 20-12-2z`, '#FFFFFF')) + C(700, 272, 6, '#E9B98F') + C(802, 272, 6, '#E9B98F') : '');
    s += bandera(520, 330, .9) + bandera(940, 312, .95, V, '#FFFFFF', true) + G('bandera', o('bandera', 1) ? bandera(1060, 330, .9) : '') + bandera(80, 330, .8, '#FFFFFF', V);
    s += G('gorro', C(620, 300, 13, '#E9B98F') + P('M606 298C606 278 634 278 634 298Z', o('gorro', V)) + C(620, 280, 5, '#FFFFFF') + R(604, 295, 32, 6, '#FFFFFF', 3) + P('M602 334C602 312 638 312 638 334Z', '#FFFFFF'));
    // Marcador
    s += R(1010, 20, 170, 84, '#22302A', 6) + R(1018, 28, 154, 68, '#0F1A15', 4) + G('marcador', txt(1095, 76, 40, '#F2D544', o('marcador', 0) ? '2 – 0' : '1 – 0')) + R(1040, 104, 8, 60, '#6F7F77') + R(1142, 104, 8, 60, '#6F7F77');
    // Vallas
    s += R(0, 412, 1200, 44, '#F7F8F4') + times(5, (i) => R(i * 240 + 4, 416, 232, 36, [V, '#FFFFFF', '#1F3A68', '#FFFFFF', V][i], 3)) + txt(120, 443, 22, '#FFFFFF', 'HELIÓPOLIS') + txt(360, 443, 22, V2, 'SEVILLA') + G('valla', R(484, 416, 232, 36, o('valla', '#1F3A68'), 3) + txt(600, 443, 22, '#FFFFFF', 'VERDE Y BLANCO')) + txt(840, 443, 22, V2, 'SIEMPRE') + txt(1004, 443, 22, '#FFFFFF', '1907');
    // Césped
    s += R(0, 456, 1200, 404, 'url(#bpg)') + times(6, (i) => (i % 2 ? '' : P(`M${i * 200} 456H${(i + 1) * 200}L${(i + 1) * 260 - 180} 860H${i * 260 - 180}Z`, '#6BBB6B', 'opacity=".55"')));
    s += L('M0 500H1200', '#FFFFFF', 5) + L('M840 500V640H1200', '#FFFFFF', 5) + L('M1010 500V566H1200', '#FFFFFF', 5) + G('punto', o('punto', 1) ? E(886, 600, 9, 4.5, '#FFFFFF') : '') + L('M0 820H1200', '#FFFFFF', 6) + L('M300 500A190 110 0 0 1 300 720', '#FFFFFF', 5);
    // Portería
    s += times(10, (i) => L(`M${1050 + i * 16} 372V500`, '#E9EFE9', 1.4)) + times(8, (i) => L(`M1050 ${376 + i * 17}H1200`, '#E9EFE9', 1.4)) + L('M1048 502V370H1200', '#FFFFFF', 9) + G('portero', T(1120, 500, .86, jugador(0, 0, 1, { rayas: false, lisa: o('portero', '#F0A22C'), calz: '#26364A', med: '#F0A22C', num: '1' }) + C(-38, -86, 8, '#FFFFFF') + C(46, -124, 8, '#FFFFFF')));
    // Banderín
    s += G('banderin', L('M54 820V712', '#F4F6F2', 6) + P('M56 712L104 728L56 746Z', o('banderin', '#E9C66B')));
    // Jugadores
    s += sombra(420, 690, 40, 9) + G('num10', jugador(420, 690, 1.12, { num: o('num10', '10'), pelo: '#2B2A2E' })) + sombra(620, 760, 46, 10) + G('medias', jugador(620, 760, 1.25, { num: '7', pose: 1, pelo: '#7A4B2A', med: o('medias', V) })) + sombra(800, 700, 40, 9) + G('rival', jugador(800, 700, 1.12, { rayas: false, lisa: o('rival', '#A8323A'), calz: '#26364A', med: '#A8323A', num: '4', flip: true, piel: '#C68A60' }));
    s += sombra(230, 640, 34, 8) + G('pelo', jugador(230, 640, 1, { num: '3', pelo: o('pelo', '#C98F3E'), flip: true })) + sombra(980, 700, 36, 8) + G('defensa', o('defensa', 1) ? jugador(980, 700, 1.05, { rayas: false, lisa: '#A8323A', calz: '#26364A', med: '#A8323A', num: '5' }) : '');
    s += G('capitan', o('capitan', 1) ? L('M384 556L396 564', '#E9C66B', 8) : '');
    s += G('balon', T(o('balon', 0) ? 508 : 548, 748, 1, sombra(0, 16, 18, 4) + C(0, 0, 16, '#FBFBF7') + P('M0-8l8 6-3 9h-10l-3-9z', '#22302A') + L('M0-8V-15M8-2l7-2M5 7l4 6M-5 7l-4 6M-8-2l-7-2', '#22302A', 2)));
    // Árbitro
    s += sombra(330, 800, 38, 9) + G('tarjeta', persona(330, 802, .98, { ropa: '#F2D544', bajo: '#22252B', pelo: '#3A2A20', brazo: 1 }) + (o('tarjeta', 0) ? R(355, 602, 18, 26, '#D93A34', 2) : ''));
    // Cámara y recogepelotas
    s += G('camara', o('camara', 1) ? sombra(110, 616, 40, 8) + L('M110 560L84 614M110 560V616M110 560L136 614', '#2B2A2E', 5) + R(78, 528, 56, 32, '#33383F', 4) + R(134, 536, 18, 16, '#1E2126', 3) + C(94, 522, 9, '#33383F') + C(114, 522, 9, '#33383F') : '');
    s += sombra(1130, 796, 30, 8) + G('peto', persona(1130, 798, .8, { ropa: o('peto', '#F08A24'), bajo: '#26364A', pelo: '#6B4326' })) + G('botella', o('botella', 1) ? times(3, (i) => R(1030 + i * 18, 786, 11, 26, '#CFE8F2', 3) + R(1032 + i * 18, 780, 7, 8, V, 2)) : times(2, (i) => R(1030 + i * 18, 786, 11, 26, '#CFE8F2', 3) + R(1032 + i * 18, 780, 7, 8, V, 2)));
    s += G('paloma', o('paloma', 0) ? paloma(180, 780, .9, '#F4F6F2') : '');
    return s;
  },
  dif: [['nube', 1, 2, 'una nube, que se ha movido'], ['dirigible', 1, 1, 'un dirigible'], ['pancarta', V, 1, 'el color de la pancarta'], ['bufanda', 0, 2, 'una bufanda'], ['bandera', 0, 1, 'una bandera'], ['gorro', '#C8323C', 3, 'el color del gorro'], ['marcador', 1, 3, 'el marcador'], ['valla', '#8A3A4E', 2, 'el color de una valla'], ['punto', 0, 3, 'el punto de penalti'], ['portero', '#4E86B8', 1, 'el color del portero'], ['banderin', '#D93A34', 2, 'el color del banderín'], ['num10', '18', 3, 'el número de un jugador'], ['medias', '#FFFFFF', 2, 'el color de las medias'], ['rival', '#6B3A78', 1, 'el color de un rival'], ['pelo', '#2B2A2E', 2, 'el pelo de un jugador'], ['defensa', 0, 1, 'un jugador'], ['capitan', 0, 3, 'el brazalete de capitán'], ['balon', 1, 2, 'el balón, que se ha movido'], ['tarjeta', 1, 2, 'la tarjeta roja'], ['camara', 0, 1, 'la cámara'], ['peto', '#D9577A', 2, 'el color de un peto'], ['botella', 0, 3, 'una botella'], ['paloma', 1, 2, 'una paloma']],
};

const botella = (x, y, h, c, eti = '#F7F2E3') => P(`M${x - 13} ${y}V${y - h * .58}C${x - 13} ${y - h * .7} ${x - 5} ${y - h * .7} ${x - 5} ${y - h * .8}V${y - h}H${x + 5}V${y - h * .8}C${x + 5} ${y - h * .7} ${x + 13} ${y - h * .7} ${x + 13} ${y - h * .58}V${y}Z`, c) + R(x - 13, y - h * .48, 26, h * .26, eti) + R(x - 6, y - h - 3, 12, 7, '#D9B65A', 1);
const jamon = (x, y, s) => T(x, y, s, L('M0-20V8', '#6B4326', 4) + P('M0 0C-10 6-12 26-14 44C-34 56-42 104-22 128C-6 146 22 138 28 112C34 84 22 60 12 46C10 26 10 6 0 0Z', '#A8502F') + P('M-14 60C-28 74-30 108-16 122C-4 132 16 126 20 108C-6 112-14 88-14 60Z', '#C97A48') + P('M-6 0h14l-2-12h-10z', '#2B2A2E') + P('M-10 130h24l-4 12h-16z', '#F4F6F2'));
const bar = {
  id: 'pena', theme: 'betis', label: 'El bar de la peña', W: 1200, H: 860,
  draw(o) {
    let s = `<defs>${lin('bbw', '#FBF4E0', '#F0E2C0')}${lin('bbm', '#8A5230', '#6B3D22')}</defs>` + R(0, 0, 1200, 560, 'url(#bbw)') + times(24, (i) => R(i * 50, 380, 25, 176, i % 1 ? '' : V) + R(i * 50 + 25, 380, 25, 176, '#FFFFFF')) + R(0, 372, 1200, 12, V2);
    // Banderines del techo
    s += L('M0 24Q300 84 600 30Q900 84 1200 24', '#8A7A62', 3) + times(20, (i) => { const x = 30 + i * 60, u = (x % 600) / 600, y = 27 + Math.sin(u * Math.PI) * 29; const b = P(`M${x - 18} ${y}h36l-18 38z`, i === 13 ? o('banderin', '#FFFFFF') : i % 2 ? '#FFFFFF' : V); return i === 13 ? G('banderin', b) : b; });
    // Camiseta enmarcada, fotos, reloj, tele
    s += R(60, 110, 200, 230, '#6B3D22', 4) + R(74, 124, 172, 202, '#F7F2E3') + `<clipPath id="cmb"><path d="M112 156L140 142Q160 158 180 142L208 156L232 192L212 206L204 194V306H116V194L108 206L88 192Z"/></clipPath>` + G('camiseta', `<g clip-path="url(#cmb)">${R(80, 136, 160, 180, '#FFFFFF') + times(7, (i) => R(84 + i * 24, 136, 12, 180, V))}</g>` + R(138, 208, 44, 50, '#FFFFFF', 4) + txt(160, 247, 38, V2, o('camiseta', '10')));
    s += G('foto1', R(300, 120, 120, 92, o('foto1', '#D9B65A'), 3) + R(310, 130, 100, 72, '#8FC1DD') + R(310, 176, 100, 26, '#5DB060') + times(5, (i) => R(318 + i * 18, 156, 12, 22, i % 2 ? '#FFFFFF' : V, 3) + C(324 + i * 18, 151, 5, '#D9A277'))) + R(300, 238, 120, 92, '#2B2A2E', 3) + R(310, 248, 100, 72, '#E9E2D0') + P('M330 312C330 280 390 280 390 312Z', V) + C(360, 272, 14, '#D9A277') + G('gafas', o('gafas', 0) ? C(354, 272, 5, 'none', 'stroke="#2B2A2E" stroke-width="2.5"') + C(366, 272, 5, 'none', 'stroke="#2B2A2E" stroke-width="2.5"') : C(354, 272, 1.8, '#2B2A2E') + C(366, 272, 1.8, '#2B2A2E')) + P('M345 268C344 252 376 252 375 268C368 262 352 262 345 268Z', '#3A2A20');
    s += G('reloj', C(500, 170, 46, '#2B3A33') + C(500, 170, 38, '#FFFDF6') + times(12, (i) => { const a = i / 12 * 6.283; return C(500 + Math.cos(a) * 31, 170 + Math.sin(a) * 31, 2.4, '#2B3A33'); }) + L(o('reloj', 0) ? 'M500 170V146M500 170L482 160' : 'M500 170V146M500 170L518 180', '#2B3A33', 5));
    s += R(590, 100, 250, 156, '#22252B', 8) + R(602, 112, 226, 128, '#5DB060') + R(602, 112, 226, 38, '#8FC1DD') + L('M602 196H828M715 150V240', '#FFFFFF', 3) + E(715, 196, 32, 18, 'none', 'stroke="#FFFFFF" stroke-width="3"') + G('tele', times(5, (i) => R(630 + i * 38, 168 + (i % 3) * 18, 9, 22, i % 2 ? '#A8323A' : '#FFFFFF', 3)) + C(o('tele', 0) ? 770 : 690, 222, 6, '#FFFFFF')) + R(700, 256, 30, 14, '#22252B');
    s += G('bufanda', P('M590 290Q715 330 840 290L844 318Q715 360 586 318Z', o('bufanda', V)) + times(5, (i) => P(`M${610 + i * 48} ${297 + Math.min(i, 4 - i) * 6}l22 4v27l-22-4z`, '#FFFFFF')) + times(5, (i) => L(`M${588 + i * 3} ${316 + i}l-3 14M${842 - i * 3} ${316 + i}l3 14`, V, 2)));
    // Jamones y estante
    s += R(880, 96, 300, 10, '#6B4326') + jamon(916, 116, .92) + jamon(996, 116, .96) + G('jamon', o('jamon', 1) ? jamon(1078, 116, .92) : '') + G('chorizo', times(5, (i) => E(1146, 130 + i * 25, 9, 13, o('chorizo', '#A8323A')) + L(`M1146 ${142 + i * 25}v2`, '#6B4326', 3)) + L('M1146 106V120', '#6B4326', 3));
    s += R(880, 340, 300, 12, '#6B4326', 2) + botella(906, 340, 82, '#3F6B3A') + botella(944, 340, 76, '#7A2E2A') + G('botella', botella(982, 340, 86, o('botella', '#C98F2E'))) + G('trofeo', o('trofeo', 1) ? P('M1022 270H1078C1078 306 1066 316 1054 318V328H1068V340H1032V328H1046V318C1034 316 1022 306 1022 270Z', '#E3B53C') + L('M1022 276C1004 276 1006 302 1028 302M1078 276C1096 276 1094 302 1072 302', '#E3B53C', 6) + P('M1032 276h8c0 20 4 30 8 36-10-4-16-16-16-36z', '#F7E4A0') : '') + botella(1112, 340, 78, '#2F5A6B') + botella(1150, 340, 84, '#8A5A2E');
    // Pizarra de tapas
    s += R(470, 238, 96, 124, '#6B4326', 3) + R(478, 246, 80, 108, '#2B3A33') + txt(518, 268, 16, '#F7F2E3', 'TAPAS') + G('pizarra', txt(518, 292, 13, '#F2D9A0', 'Espinacas') + txt(518, 312, 13, '#F2D9A0', o('pizarra', 'Pavías')) + txt(518, 332, 13, '#F2D9A0', 'Serranito'));
    // Camarero
    s += persona(330, 640, 1.35, { ropa: '#FFFFFF', bajo: '#22252B', pelo: '#3A2A20' }) + R(303, 478, 54, 90, V) + P('M322 462l8 10 8-10v16l-8-6-8 6z', '#22252B') + G('bigote', o('bigote', 1) ? P('M318 432C322 426 328 426 330 430C332 426 338 426 342 432C336 436 324 436 318 432Z', '#3A2A20') : E(330, 432, 9, 4, '#E9B98F'));
    s += persona(960, 640, 1.3, { ropa: '#E9C66B', bajo: '#33415A', pelo: '#7A4B2A', largo: true, brazo: 1 }) + G('copaalta', o('copaalta', 1) ? P('M994 378h22l-4 32h-14z', '#F0C24A') + R(994, 372, 22, 8, '#FFF8E6', 3) : '');
    // Barra
    s += R(0, 560, 1200, 26, '#A8683C') + R(0, 556, 1200, 8, '#C98A58') + R(0, 586, 1200, 274, 'url(#bbm)') + times(8, (i) => R(16 + i * 150, 612, 120, 214, '#7A4628', 4) + R(28 + i * 150, 624, 96, 190, '#8A5230', 3)) + R(0, 836, 1200, 24, '#4B2A16') + L('M0 818H1200', '#D9B65A', 9);
    // Encima de la barra
    s += G('grifo', R(500, 474, 18, 84, '#C8CDD4', 4) + R(484, 470, 50, 16, '#D9DEE4', 6) + R(488, 484, 10, 18, '#AEB5BE', 3) + P('M500 470l4-34h12l2 34z', o('grifo', V)) + R(494, 550, 34, 10, '#AEB5BE', 3));
    s += times(2, (i) => T(590 + i * 46, 556, 1, P('M-14-54H14L11 0H-11Z', '#F0B93A') + P('M-14-54H14L13-40H-13Z', '#FFF8E6') + E(0, -54, 14, 4, '#FFFFFF'))) + G('cerveza', o('cerveza', 1) ? T(682, 556, 1, P('M-14-54H14L11 0H-11Z', '#F0B93A') + P('M-14-54H14L13-40H-13Z', '#FFF8E6') + E(0, -54, 14, 4, '#FFFFFF')) : '');
    s += E(780, 552, 56, 9, '#E4EAEE') + E(780, 548, 56, 9, '#FFFFFF') + times(6, (i) => E(748 + i * 13, 540 - (i % 2) * 6, 9, 7, i % 3 ? '#7C9A3E' : '#5B7A2E')) + G('aceituna', C(o('aceituna', 1) ? 780 : 780, 528, o('aceituna', 1) ? 7 : .1, '#7C9A3E'));
    s += E(130, 552, 66, 10, '#E4EAEE') + E(130, 548, 66, 10, '#FFFFFF') + P('M78 546C88 508 172 508 182 546Z', '#F0C24A') + P('M96 540c8-16 20-20 34-20', 'none', 'stroke="#FBE3A0" stroke-width="5"') + G('tortilla', o('tortilla', 0) ? P('M130 546L150 514C166 520 178 532 182 546Z', '#FFF6DE') : '') + G('servilletas', R(214, 512, 50, 44, o('servilletas', '#C8323C'), 4) + P('M222 512l6-14h22l6 14z', '#FFFFFF'));
    s += E(1100, 552, 58, 9, '#FFFFFF') + times(4, (i) => R(1062 + i * 20, 534, 15, 14, '#E9B565', 4) + R(1062 + i * 20, 530, 15, 7, '#A8323A', 3)) + G('palillo', o('palillo', 0) ? L('M1090 530V500', '#C9A877', 3) + P('M1090 500l16 6-16 7z', V) : '');
    // Delante de la barra: taburetes, balón, niño, mochila
    s += times(3, (i) => T(470 + i * 170, 852, 1, L('M-22 0L-14-116M22 0L14-116M-19-40H19', '#2B2A2E', 6) + (i === 1 ? G('taburete', E(0, -120, 34, 11, o('taburete', V))) : E(0, -120, 34, 11, V)) + E(0, -124, 34, 9, '#FFFFFF', 'opacity=".18"')));
    s += sombra(180, 850, 46, 8) + persona(180, 850, 1.05, { ropa: '#FFFFFF', bajo: '#3A5E8C', pelo: '#6B4326' }) + times(3, (i) => R(163 + i * 14, 710, 7, 50, V)) + G('gorra', o('gorra', 0) ? P('M154 678H210L200 672C200 650 162 650 162 672Z', V) : '') + sombra(270, 850, 24, 6) + C(270, 826, 22, '#FBFBF7') + G('balon', P('M270 814l11 8-4 13h-14l-4-13z', o('balon', '#22302A')) + L('M270 814V805M281 822l10-3M277 835l6 9M263 835l-6 9M259 822l-10-3', o('balon', '#22302A'), 3));
    s += sombra(1060, 852, 50, 8) + T(1060, 850, 1.05, P('M-26-52H34C46-52 46-28 40-24V0H28V-22H-10V0H-22V-26C-30-32-30-46-26-52Z', '#F4EFE4') + L('M40-44C54-52 56-66 52-74', '#F4EFE4', 7) + P('M-30-52C-32-74-10-80-4-66L-6-44H-24Z', '#F4EFE4') + P('M-52-62C-52-72-30-78-16-74V-54C-30-50-50-52-52-62Z', '#F4EFE4') + P('M-14-78C-4-80 2-66-2-52C-12-54-16-66-14-78Z', '#5B4A44') + C(-51, -63, 4, '#2B211A') + C(-30, -66, 2.4, '#2B211A')) + G('panuelo', P('M1034 798L1062 804L1040 824Z', o('panuelo', V)) + L('M1034 798L1062 804', '#FFFFFF', 3));
    return s;
  },
  dif: [['banderin', '#E9C66B', 2, 'un banderín del techo'], ['camiseta', '17', 2, 'el número de la camiseta'], ['foto1', '#8A5A34', 2, 'el marco de una foto'], ['gafas', 1, 3, 'las gafas de la foto'], ['reloj', 1, 3, 'la hora del reloj'], ['tele', 1, 3, 'el balón de la tele'], ['bufanda', '#1F3A68', 1, 'el color de la bufanda'], ['jamon', 0, 1, 'un jamón'], ['chorizo', '#4B3A34', 2, 'el color de los chorizos'], ['botella', '#5E3A78', 2, 'el color de una botella'], ['trofeo', 0, 1, 'el trofeo'], ['pizarra', 'Caracoles', 3, 'una tapa de la pizarra'], ['bigote', 0, 2, 'el bigote del camarero'], ['copaalta', 0, 2, 'el vaso de la mano'], ['grifo', '#C8323C', 2, 'el color del grifo'], ['cerveza', 0, 1, 'una cerveza'], ['aceituna', 0, 3, 'una aceituna'], ['tortilla', 1, 2, 'el trozo de tortilla que falta'], ['servilletas', '#2E6E9E', 2, 'el color del servilletero'], ['palillo', 1, 3, 'un banderín en un montadito'], ['taburete', '#C8323C', 1, 'el color de un taburete'], ['gorra', 1, 1, 'la gorra del niño'], ['balon', '#0E8A4A', 3, 'el color del balón'], ['panuelo', '#E9A22C', 2, 'el pañuelo del perro']],
};
export default [partido, bar];
