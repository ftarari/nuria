// Escenas de Guadalcanal: la plaza y el campo de la sierra
import { R, C, E, P, L, G, T, txt, times, seq, lin, sombra, maceta, naranjo, cipres, nube, farola, paloma, golondrina, gato, perro, persona, tejas, reja, ventana, balcon, puerta } from './base.js';

const ciguena = (x, y, s, flip = false) => T(x, y, s, L('M-2 0V-26M5 0V-26', '#D0452F', 3) + E(4, -36, 22, 11, '#FFFFFF') + P('M8-40L30-34L28-26L6-30Z', '#26282E') + L('M-12-40C-22-50-20-62-18-70', '#FFFFFF', 7) + C(-18, -72, 7, '#FFFFFF') + P('M-24-74L-48-68L-24-69Z', '#D0452F') + C(-20, -73, 1.5, '#222'), flip);

const plaza = {
  id: 'plaza', theme: 'guadalcanal', label: 'La plaza del pueblo', W: 1200, H: 860,
  draw(o) {
    const r = seq(7); let s = '';
    s += `<defs>${lin('pzc', '#8EC5E2', '#E4F1EE')}${lin('pzs', '#EBDDC0', '#D6C19A')}</defs>` + R(0, 0, 1200, 620, 'url(#pzc)');
    s += G('nube', o('nube', 1) ? nube(240, 120, 1.15, '#FFFFFF') : '') + nube(930, 90, .8, '#F7FBFA') + nube(560, 170, .55, '#F2F8F6');
    s += P('M0 420C140 330 260 350 380 380C520 300 700 320 830 370C960 310 1100 330 1200 380V640H0Z', '#8FB08C') + P('M0 470C200 400 360 420 520 440C700 380 900 410 1200 430V640H0Z', '#75A074');
    // Torre de la iglesia y su cuerpo
    s += R(430, 330, 330, 300, '#E9D3A9') + P('M410 336L595 250L780 336Z', '#C4683F') + P('M410 336L595 250L595 262L430 340Z', '#A9532F');
    s += R(520, 90, 130, 540, '#D9A873') + R(520, 90, 40, 540, '#C99562') + times(14, (i) => R(520 + (i % 3) * 42, 110 + i * 36, 28, 5, '#B98252')) + R(508, 212, 154, 14, '#F1E3C4') + R(508, 92, 154, 14, '#F1E3C4');
    s += P('M545 206V150C545 122 625 122 625 150V206Z', '#4A3B33') + G('campana', P('M585 140C566 142 566 176 558 188H612C604 176 604 142 585 140Z', o('campana', '#C9A13C')) + C(585, 192, 6, '#8C6A20'));
    s += P('M505 92L585 20L665 92Z', '#3E7F6A') + P('M505 92L585 20L585 92Z', '#2F6856') + G('veleta', o('veleta', 1) ? L('M585 22V-2M572 8H598', '#2B3A33', 4) : L('M585 22V12', '#2B3A33', 4));
    s += G('reloj', C(585, 262, 27, '#F8F1DF') + C(585, 262, 27, 'none', 'stroke="#5B4432" stroke-width="5"') + (o('reloj', 0) ? L('M585 262V244M585 262L571 268', '#2B211A', 4) : L('M585 262V244M585 262L600 270', '#2B211A', 4)));
    s += P('M530 634V480C530 425 640 425 640 480V634Z', '#F1E3C4') + P('M544 634V484C544 442 626 442 626 484V634Z', '#6B4326') + R(583, 450, 4, 184, '#4B2E1A') + times(4, (i) => R(552, 500 + i * 32, 24, 20, '#7E5231') + R(594, 500 + i * 32, 24, 20, '#7E5231'));
    s += G('roseton', C(700, 420, 26, '#F1E3C4') + C(700, 420, 19, o('roseton', '#3E6F9E')) + L('M700 401V439M681 420H719M687 407L713 433M713 407L687 433', '#F1E3C4', 3));
    // Nido y cigüeña
    s += G('ciguena', T(0, 24, 1, (o('ciguena', 1) ? ciguena(716, 268, .95) : '') + P('M680 282C690 262 742 262 752 282C740 294 692 294 680 282Z', '#8A6A44') + L('M676 278l22-6M730 272l26 6M690 288l50-4', '#6E5233', 3)));
    s += G('golondrinas', golondrina(330, 220, .6) + golondrina(380, 190, .5) + (o('golondrinas', 0) ? golondrina(430, 230, .5) : ''));
    // Casa izquierda
    s += R(0, 300, 210, 340, '#FCF8EE') + tejas(-10, 288, 232);
    s += G('zocalo', R(0, 560, 210, 80, o('zocalo', '#E3B04B')));
    s += ventana(26, 350, 52, 74, { rej: false }) + ventana(132, 350, 52, 74, { rej: false }) + balcon(20, 436, 64) + G('balcon1', o('balcon1', 1) ? maceta(38, 432, .55) + maceta(68, 432, .55, '#E05A8A') : '') + balcon(126, 436, 64) + maceta(158, 432, .6, '#C8323C');
    s += puerta(70, 640, 66, 128, o('puerta1', '#2F6B4F')); s += G('puerta1', R(70, 512, 66, 128, 'none'));
    s += G('numero', o('numero', 1) ? R(148, 538, 26, 20, '#2E6E9E', 2) + txt(161, 554, 16, '#FFFFFF', '7') : '');
    // Casa segunda, más baja
    s += R(210, 380, 220, 260, '#FFFDF7') + R(210, 590, 220, 50, '#9FB7C6') + tejas(202, 368, 236, '#CC7347');
    s += ventana(238, 430, 58, 80, { borde: '#9FB7C6' }) + ventana(344, 430, 58, 80, { borde: '#9FB7C6' }) + G('chimenea', o('chimenea', 1) ? R(250, 316, 34, 58, '#FFFDF7') + R(244, 310, 46, 10, '#C4683F') + P('M252 312l15-14 15 14z', '#A9532F') : '');
    s += maceta(252, 530, .5, '#F0B429') + maceta(282, 530, .5, '#C8323C') + maceta(373, 530, .6, '#B0559E');
    s += G('gato', o('gato', 1) ? gato(330, 368, .6, '#3B3A40') : '');
    // Bar a la derecha
    s += R(780, 300, 420, 340, '#FBF3E2') + tejas(772, 288, 440) + R(780, 590, 420, 50, '#A8443A');
    s += ventana(814, 340, 54, 76, { rej: false }) + ventana(944, 340, 54, 76, { rej: false }) + ventana(1090, 340, 54, 76, { rej: false }) + balcon(808, 428, 66) + balcon(938, 428, 66) + balcon(1084, 428, 66);
    s += G('ropa', o('ropa', 1) ? L('M876 372C900 384 920 384 938 372', '#6B5B4A', 2) + P('M884 376h16v24h-16z', '#E05A5A') + P('M908 380h20l-2 26h-16z', '#4E86B8') : L('M876 372C900 384 920 384 938 372', '#6B5B4A', 2) + P('M884 376h16v24h-16z', '#E05A5A'));
    s += maceta(840, 424, .6, '#C8323C') + G('flores', maceta(970, 424, .6, o('flores', '#F0B429'))) + maceta(1112, 424, .6, '#C8323C');
    s += R(800, 452, 380, 34, '#23493A', 4) + txt(990, 477, 23, '#F4E6BF', 'BAR LA SIERRA', 'letter-spacing="3"');
    s += P('M800 640V500H880V640Z', '#4B2E1A') + P('M808 640V508H872V640Z', '#7B9BA8') + R(808, 580, 64, 60, '#8A5A34') + R(900, 504, 270, 86, '#6B4326') + R(908, 512, 254, 70, '#F6E2A8') + times(3, (i) => R(908 + i * 85, 512, 4, 70, '#6B4326')) + times(9, (i) => R(920 + i * 27, 556 - (i % 3) * 6, 10, 26 + (i % 3) * 6, ['#7A3E2E', '#3F7B4C', '#B9803A'][i % 3], 2));
    s += G('toldo', P('M890 496H1182L1200 548H872Z', o('toldo', '#2E7D4F')) + times(6, (i) => P(`M${902 + i * 48} 496h24l${3 + i * 1.2} 52h-26z`, '#FFFFFF')) + times(11, (i) => P(`M${872 + i * 30} 546h30q-15 20-30 0z`, i % 2 ? '#FFFFFF' : o('toldo', '#2E7D4F'))));
    // Suelo
    s += R(0, 634, 1200, 226, 'url(#pzs)') + times(9, (i) => L(`M0 ${652 + i * i * 2.8}H1200`, '#C3AC83', 1.6)) + times(26, (i) => L(`M${600 + (i - 13) * 46} 636L${600 + (i - 13) * 128} 860`, '#C9B48C', 1.4));
    // Naranjos y farola
    s += sombra(300, 690, 70) + G('naranjas', naranjo(300, 690, 1.12, o('naranjas', '#F08A24'))) + sombra(760, 676, 56) + naranjo(760, 676, .95, '#F08A24', 11);
    s += sombra(420, 700, 26) + G('farola', farola(420, 700, 1.15, o('farola', '#FFE7A3')));
    // Fuente
    s += sombra(590, 742, 150, 26) + P('M450 690H730L706 742H474Z', '#C9C2B2') + E(590, 690, 140, 26, '#DAD4C6') + E(590, 690, 122, 20, '#5FA3BE') + E(560, 686, 60, 8, '#8CC3D6') + R(576, 590, 28, 98, '#BDB5A4') + E(590, 594, 62, 15, '#DAD4C6') + E(590, 591, 52, 10, '#6FB0C8') + R(582, 540, 16, 52, '#BDB5A4');
    s += G('remate', o('remate', 0) ? P('M590 502C574 516 574 536 590 544C606 536 606 516 590 502Z', '#A79F8E') : C(590, 528, 16, '#A79F8E') + C(586, 524, 5, '#CFC8B8'));
    s += L('M590 560C540 550 536 600 540 684M590 560C640 550 644 600 640 684', '#CDE9F2', 4) + G('chorro', o('chorro', 1) ? L('M590 560C560 540 562 580 562 592M590 560C620 540 618 580 618 592', '#CDE9F2', 3) : '');
    // Banco y abuelo
    s += sombra(170, 768, 100) + R(80, 700, 176, 10, '#7B4F2C', 3) + R(80, 682, 176, 9, '#8A5A34', 3) + R(76, 726, 184, 12, '#8A5A34', 3) + R(88, 738, 9, 32, '#2B3A33') + R(240, 738, 9, 32, '#2B3A33');
    s += persona(128, 772, .92, { cana: true, ropa: '#6B7F5B', bajo: '#4B4138', gorro: o('gorra', '#5B4A3A') }) + G('gorra', R(105, 604, 46, 20, 'none')) + G('baston', o('baston', 1) ? L('M156 700V772M156 700C156 690 144 690 144 698', '#5B3A20', 5) : '');
    s += persona(206, 772, .92, { cana: true, falda: true, ropa: '#8E5B8C', bajo: '#4C4A63' }) + G('bolso', R(218, 716, 26, 22, o('bolso', '#A8443A'), 4) + L('M223 716C223 704 239 704 239 716', '#7A2F28', 3));
    // Mesa del bar
    s += sombra(1010, 770, 90) + G('sombrilla', P('M884 640C900 560 1120 560 1136 640Z', o('sombrilla', '#F0E2C0')) + P('M960 640C968 590 984 576 1010 574C1036 576 1052 590 1060 640Z', '#C8644A')) + R(1006, 574, 8, 196, '#8A7A62') + E(1010, 716, 60, 13, '#EDE6D8') + E(1010, 713, 60, 13, '#FBF7EE') + G('vaso', o('vaso', 1) ? R(976, 686, 13, 26, '#F0C24A', 2) + R(976, 684, 13, 6, '#FFF8E6', 2) : '') + R(1030, 690, 12, 22, '#B53A34', 2) + E(1006, 708, 16, 5, '#D9C9A3') + E(1006, 706, 11, 3.5, '#5B7A3A');
    s += T(920, 772, 1, R(-22, -52, 44, 8, '#3F6E8C', 2) + R(-22, -100, 6, 100, '#345C76') + R(-22, -46, 5, 46, '#345C76') + R(17, -46, 5, 46, '#345C76') + R(-22, -98, 6, 40, '#3F6E8C') + R(-22, -96, 10, 34, '#3F6E8C', 2)) + T(1104, 772, 1, R(-22, -52, 44, 8, '#3F6E8C', 2) + R(-22, -100, 6, 100, '#345C76') + R(-22, -46, 5, 46, '#345C76') + R(17, -46, 5, 46, '#345C76') + R(-26, -96, 10, 34, '#3F6E8C', 2), true);
    // Niños, perro y palomas
    s += sombra(420, 812, 24) + persona(420, 814, .7, { ropa: o('camiseta', '#E0A12C'), bajo: '#3A5E8C', pelo: '#6B4326', brazo: 1 }) + G('camiseta', R(404, 716, 32, 40, 'none'));
    s += G('balon', o('balon', 1) ? sombra(484, 822, 16) + C(484, 808, 15, '#FBFBF7') + P('M484 800l8 6-3 9h-10l-3-9z', '#2B3A33') + L('M484 800V793M492 806l7-2M489 815l4 6M479 815l-4 6M476 806l-7-2', '#2B3A33', 2) : '');
    s += sombra(330, 838, 24) + persona(330, 838, .72, { ropa: '#D9577A', bajo: '#F4EBD6', falda: true, pelo: '#2F211A', largo: true }) + G('lazo', o('lazo', 1) ? P('M330 712l-14-8v14zM330 712l14-8v14z', '#F0C24A') + C(330, 712, 3.5, '#D9A02C') : '');
    s += sombra(700, 822, 46) + G('perro', perro(700, 822, .95, o('perro', '#A9713F')));
    s += paloma(560, 806, .8) + paloma(604, 826, .85, '#A8B1BD', true) + G('paloma', o('paloma', 0) ? paloma(520, 838, .8, '#8C97A6') : '') + paloma(836, 822, .75, '#8C97A6', true);
    s += G('pelota', o('pelota', 0) ? sombra(792, 742, 14) + C(792, 732, 12, '#C8323C') + L('M782 726q10 8 20 0', '#FFFFFF', 3) : '');
    // Bicicleta en la pared
    s += G('bici', o('bici', 1) ? T(1150, 700, .9, C(-34, -24, 24, 'none', 'stroke="#2B2A2E" stroke-width="5"') + C(34, -24, 24, 'none', 'stroke="#2B2A2E" stroke-width="5"') + L('M-34-24L-12-62H22L34-24M-12-62L4-24H-34M4-24L22-62L18-76H30', '#B53A34', 5) + R(-22, -72, 20, 6, '#3A2A20', 3)) : '');
    return s;
  },
  dif: [['nube', 0, 1, 'una nube'], ['campana', '#6E8F86', 2, 'el color de la campana'], ['veleta', 0, 2, 'la cruz de la torre'], ['reloj', 1, 3, 'la hora del reloj'], ['roseton', '#B53A34', 2, 'el color de la vidriera'], ['ciguena', 0, 1, 'la cigüeña'], ['golondrinas', 1, 2, 'una golondrina'], ['zocalo', '#7FA3BC', 1, 'el color del zócalo'], ['balcon1', 0, 2, 'las macetas del balcón'], ['puerta1', '#8A4A2E', 1, 'el color de la puerta'], ['numero', 0, 3, 'el número de la casa'], ['chimenea', 0, 1, 'la chimenea'], ['gato', 0, 1, 'el gato'], ['ropa', 0, 3, 'la ropa tendida'], ['flores', '#7E57A8', 3, 'el color de las flores'], ['toldo', '#B5423A', 1, 'el color del toldo'], ['naranjas', '#F2D544', 2, 'las naranjas, que son limones'], ['farola', '#8FB7C9', 3, 'la luz de la farola'], ['remate', 1, 2, 'el remate de la fuente'], ['chorro', 0, 3, 'un chorro de la fuente'], ['gorra', '#2E5E8C', 2, 'el color de la gorra'], ['baston', 0, 2, 'el bastón'], ['bolso', '#3E6F9E', 3, 'el color del bolso'], ['sombrilla', '#9CC2A5', 1, 'el color de la sombrilla'], ['vaso', 0, 3, 'el vaso'], ['camiseta', '#4E9A6B', 2, 'el color de la camiseta'], ['balon', 0, 1, 'el balón'], ['lazo', 0, 3, 'el lazo'], ['perro', '#5B4A44', 2, 'el color del perro'], ['paloma', 1, 2, 'una paloma'], ['pelota', 1, 2, 'una pelota'], ['bici', 0, 1, 'la bicicleta']],
};

const oveja = (x, y, s, flip = false, c = '#FAF6EC') => T(x, y, s, L('M-16-12V0M-8-10V0M10-10V0M17-12V0', '#4A3F36', 5) + times(9, (i) => C(-18 + (i % 5) * 9, -30 + (i > 4 ? 10 : 0) - (i % 2) * 3, 11, c)) + E(-30, -32, 10, 8, '#4A3F36') + C(-33, -34, 1.6, '#FFF') + E(-22, -39, 6, 3.5, '#4A3F36'), flip);
const cerdo = (x, y, s, flip = false) => T(x, y, s, R(-22, -14, 8, 14, '#2E2627') + R(14, -14, 8, 14, '#2E2627') + E(0, -26, 32, 17, '#3B3132') + C(-32, -28, 13, '#3B3132') + P('M-46-32h8v10h-8z', '#5B4A4B') + P('M-34-44l-2 14 12-6z', '#2E2627') + C(-37, -31, 1.8, '#F4EBD6') + L('M32-30c8-2 6-12 0-10', '#3B3132', 3), flip);
const encina = (x, y, s, c = ['#3E6440', '#50794B', '#648E57']) => T(x, y, s, P('M-12 0C-8-40-16-60-30-80H-18L-2-60L10-84H22C10-60 8-40 14 0Z', '#6A5037') + E(-10, -116, 74, 44, c[0]) + E(24, -126, 60, 40, c[1]) + E(-34, -132, 44, 30, c[1]) + E(4, -148, 46, 26, c[2]) + E(46, -112, 30, 20, c[0]));
const olivo = (x, y, s) => T(x, y, s, P('M-7 0C-12-26-2-32-12-52H-4L2-34L10-54H16C8-34 12-20 8 0Z', '#7D6A52') + E(-16, -66, 28, 20, '#7C9270') + E(16, -68, 28, 20, '#8DA57F') + E(0, -82, 26, 16, '#9DB48E'));

const sierra = {
  id: 'sierra', theme: 'guadalcanal', label: 'El campo de la sierra', W: 1200, H: 860,
  draw(o) {
    let s = `<defs>${lin('sic', '#7DB8DC', '#F7EBCB')}</defs>` + R(0, 0, 1200, 520, 'url(#sic)');
    s += G('sol', C(o('sol', 0) ? 880 : 990, 130, 52, '#FBE3A0') + C(o('sol', 0) ? 880 : 990, 130, 40, '#FFD66B'));
    s += nube(210, 130, 1.1) + G('nube', nube(560, 90, .75) + (o('nube', 0) ? nube(700, 150, .5) : ''));
    s += P('M0 400C120 300 230 290 340 350C450 250 610 240 740 330C860 260 1010 250 1200 340V600H0Z', '#8FA9B8') + P('M0 440C170 370 320 360 460 410C640 340 840 360 1200 410V600H0Z', '#86A88F');
    // Pueblo lejano
    s += times(16, (i) => R(470 + i * 17, 392 - (i % 4) * 7, 19, 26 + (i % 4) * 7, '#FDFAF0') + P(`M${468 + i * 17} ${393 - (i % 4) * 7}l11-8 11 8z`, '#C9764E') + R(476 + i * 17, 402 - (i % 4) * 7, 4, 6, '#6B7F8C')) + G('torre', o('torre', 1) ? R(590, 334, 22, 66, '#E2B985') + P('M586 336l15-22 15 22z', '#3E7F6A') + R(597, 346, 8, 12, '#4A3B33') : '');
    s += P('M0 500C200 420 420 430 640 450C860 420 1020 430 1200 470V640H0Z', '#9DB86B') + times(3, (j) => times(9 - j, (i) => olivo(60 + i * 58 + j * 30, 484 + j * 26 - Math.sin(i / 2) * 12, .42 + j * .08)));
    // Cortijo
    s += sombra(930, 560, 190, 18) + R(770, 430, 310, 126, '#FFFDF6') + R(770, 530, 310, 26, '#D8A23F') + tejas(760, 418, 332) + R(1010, 372, 100, 184, '#FFFDF6') + R(1010, 530, 100, 26, '#D8A23F') + tejas(1002, 360, 116) + G('ventanatorre', R(1044, 398, 32, 40, '#5F8398') + (o('ventanatorre', 1) ? R(1058, 398, 4, 40, '#FFF') + R(1044, 416, 32, 4, '#FFF') : ''));
    s += G('portada', P('M850 556V492C850 462 916 462 916 492V556Z', o('portada', '#7A4B2A'))) + R(882, 472, 3, 84, '#4B2E1A') + ventana(790, 466, 30, 38) + ventana(948, 466, 30, 38);
    s += G('humo', R(800, 376, 26, 42, '#FFFDF6') + R(796, 372, 34, 8, '#C4683F') + (o('humo', 1) ? L('M813 366C800 346 828 332 812 306C802 290 824 280 818 262', '#FFFFFF', 11, 'opacity=".8"') : ''));
    s += G('ciprés', cipres(1140, 560, .82) + (o('ciprés', 0) ? '' : cipres(1176, 566, .7)));
    s += G('antena', o('antena', 0) ? L('M1060 356V322M1046 330H1074M1050 340H1070', '#4B5560', 4) : '');
    // Camino y prado
    s += P('M0 580C260 530 520 540 760 556C960 560 1100 556 1200 566V860H0Z', '#B9C76E') + P('M0 660C240 620 560 640 840 650C1000 650 1120 640 1200 650V860H0Z', '#A6BB5F') + P('M868 556C840 600 700 620 640 680C590 740 640 800 700 860H900C800 800 760 740 800 690C840 640 900 610 910 556Z', '#E8D3A2') + L('M880 566C850 610 730 630 690 690C660 740 700 800 760 850', '#D3B982', 4);
    // Encinas
    s += sombra(170, 690, 110) + G('encina', encina(170, 690, 1.45, o('encina', 0) ? ['#7A7A3A', '#949247', '#AEA957'] : undefined)) + sombra(1080, 720, 90) + encina(1080, 720, 1.15) + sombra(470, 604, 50) + encina(470, 604, .62);
    // Ovejas y cerdos
    s += G('ovejas', times(5, (i) => (i === 4 && !o('ovejas', 1) ? '' : sombra(330 + i * 62, 662 + (i % 2) * 22, 24) + oveja(330 + i * 62, 662 + (i % 2) * 22, .95, i % 3 === 1)))) + G('ovejanegra', sombra(716, 706, 24) + oveja(716, 706, 1.05, true, o('ovejanegra', '#FAF6EC')));
    s += sombra(980, 742, 34) + cerdo(980, 742, 1) + sombra(1064, 768, 34) + cerdo(1064, 768, 1.1, true) + G('cerdo', o('cerdo', 1) ? sombra(900, 784, 34) + cerdo(900, 784, 1.1) : '');
    // Pastor y perro
    s += sombra(250, 770, 34) + persona(250, 772, 1.1, { ropa: o('chaleco', '#7A5A3A'), bajo: '#5E6B52', gorro: '#3F3A34', brazo: 1 }) + G('chaleco', R(226, 616, 48, 62, 'none')) + G('cayado', L('M290 772V600C290 578 268 578 268 594', '#6B4A2A', 6) + (o('cayado', 0) ? P('M284 640l22 6-22 8z', '#C8323C') : '')) + G('zurron', o('zurron', 1) ? L('M232 626L272 684', '#4B3320', 4) + R(262, 676, 28, 26, '#8A5A34', 5) : '');
    s += sombra(380, 800, 40) + G('perro', perro(380, 800, .9, '#F4EFE4', false, o('perro', '#C8323C'))) + '';
    // Pilar con agua
    s += sombra(560, 822, 120, 16) + R(450, 770, 220, 52, '#D8D0BE') + R(450, 760, 220, 14, '#EAE4D6') + R(462, 764, 196, 8, '#6BA9C0') + R(530, 690, 60, 74, '#F3EDDF') + P('M526 692l34-24 34 24z', '#D8A23F') + G('caño', L('M560 724V738', '#7D8790', 6) + (o('caño', 1) ? L('M560 740V764', '#BFE3EE', 5) : '')) + G('azulejo', R(548, 700, 24, 18, o('azulejo', '#3E6F9E')) + L('M552 709h16M560 703v12', '#F3EDDF', 2)) + G('cubo', o('cubo', 1) ? P('M684 790h34l-5 34h-24z', '#8C99A4') + L('M684 790C686 768 716 768 718 790', '#6B7680', 3) : '');
    // Primer plano: jaras, piedras, conejo, mariposa
    s += times(20, (i) => { const x = 30 + i * 62 + (i % 3) * 14, y = 838 + (i % 4) * 5; return x > 640 && x < 900 ? '' : L(`M${x} ${y + 14}l-8-26M${x} ${y + 14}l2-30M${x} ${y + 14}l10-24`, '#6E8F45', 4) + C(x - 8, y - 14, 6, i % 3 ? '#FFFFFF' : '#E05A8A') + C(x + 3, y - 18, 6, '#F3D44A') + C(x + 11, y - 12, 5, i % 2 ? '#C64F6E' : '#FFFFFF'); });
    s += G('amapolas', times(6, (i) => L(`M${90 + i * 22} 820v-22`, '#6E8F45', 3) + C(90 + i * 22, 794 - (i % 2) * 8, 9, o('amapolas', '#D93A34')) + C(90 + i * 22, 794 - (i % 2) * 8, 3, '#2B211A')));
    s += G('conejo', o('conejo', 1) ? T(1130, 836, 1, E(0, -14, 20, 14, '#B39A7C') + C(-18, -26, 10, '#B39A7C') + P('M-20-34C-26-56-16-58-15-34ZM-13-34C-12-56-3-56-9-32Z', '#A08767') + C(18, -14, 6, '#FFF') + C(-22, -27, 1.6, '#222')) : '');
    s += G('mariposa', o('mariposa', 0) ? T(700, 640, 1, P('M0 0C-20-20-28 0-4 4C-22 10-12 24 0 8C12 24 22 10 4 4C28 0 20-20 0 0Z', '#F0A22C') + L('M0-4V12', '#2B211A', 3)) : '');
    s += golondrina(300, 240, .7) + golondrina(370, 200, .55) + G('pajaro', o('pajaro', 1) ? golondrina(420, 262, .6) : '');
    s += G('cartel', R(948, 636, 8, 60, '#7A5638') + R(908, 610, 92, 32, '#8A5A34', 3) + (o('cartel', 0) ? P('M900 626l14-16v32z', '#8A5A34') + txt(954, 632, 16, '#FBF3E2', 'La Cava') : P('M1008 626l-14-16v32z', '#8A5A34') + txt(954, 632, 16, '#FBF3E2', 'La Cava')));
    return s;
  },
  dif: [['sol', 1, 1, 'el sol, que se ha movido'], ['nube', 1, 2, 'una nube'], ['torre', 0, 2, 'la torre del pueblo'], ['ventanatorre', 0, 3, 'la cruz de una ventana'], ['portada', '#3E7F6A', 1, 'el color del portón'], ['humo', 0, 2, 'el humo'], ['ciprés', 1, 1, 'un ciprés'], ['antena', 1, 3, 'una antena'], ['encina', 1, 1, 'el color de la encina'], ['ovejas', 0, 2, 'una oveja'], ['ovejanegra', '#5A504A', 1, 'el color de una oveja'], ['cerdo', 0, 1, 'un cerdo'], ['chaleco', '#4E7FA0', 2, 'la ropa del pastor'], ['cayado', 1, 3, 'una cinta en el cayado'], ['zurron', 0, 2, 'el zurrón'], ['perro', '#2E6E9E', 3, 'el collar del perro'], ['caño', 0, 3, 'el agua del caño'], ['azulejo', '#4E8F5C', 3, 'el azulejo del pilar'], ['cubo', 0, 1, 'el cubo'], ['amapolas', '#8E5BB0', 2, 'el color de las amapolas'], ['conejo', 0, 2, 'el conejo'], ['mariposa', 1, 2, 'una mariposa'], ['pajaro', 0, 3, 'una golondrina'], ['cartel', 1, 2, 'hacia dónde apunta el cartel']],
};
export default [plaza, sierra];
