// El piano bar por dentro: el piano de cola, la barra, las mesas con su vela, la gramola y un escenario pequeño para el karaoke.
// Mismas reglas que js/visitas/sitios.js: en metros, en las coordenadas del modelo (js/pueblo-modelos6.js). La música, en js/piano/sala.js
import { mat, madera } from '../casa-taller.js';
import { toast } from '../ui.js';
import { rect } from './obra.js';
import { ORO, ORO2 } from './cosas.js';
import { SITIOS } from './sitios.js';
import { VOCES } from './voces.js';
import { IZQ, DER, ATRAS, GRANA2, LUZ_CALIDA, pano, ondas, aplique, resplandor, quieto } from '../temas/piezas.js';
import { guiaPublico } from '../temas/cantantes.js';
import { crearSala, elige, guiaPianista } from '../piano/sala.js';
import { TERCIOPELO, PETROLEO } from './cosas7.js';

Object.assign(VOCES, {
  pianobar: ['Aquí se viene a escuchar, y a lo que surja.', 'Cierre los ojos y dígame si no está en Nueva York.', 'Otra, que la noche es joven.', 'Esta me la sé. Bueno, el estribillo.', 'La mesa de siempre, junto al piano.'],
  pianobarra: ['¿Lo de siempre, alcaldesa?', 'Si toca el piano, puede elegir lo que suena.', 'La gramola también admite peticiones.', 'El micrófono está libre, por si se anima.', 'Un mosto con su rodaja de naranja, marchando.'],
  pianista: ['Pídame lo que quiera: toque el piano y elija.', 'Las suyas también me las sé, si me las trae.', 'Descanso un minuto y sigo.'],
});

const NOTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M9.500 17.500V6.500l9-2v11"/><circle cx="7" cy="17.500" r="2.500"/><circle cx="16" cy="15.500" r="2.500"/></svg>';
const PIANO = [-3.15, -4.7], ESCENA = [3.95, -5.86], GRAMOLA = [-1.46, 1.44];
SITIOS.pianobar = (o) => ({
  base: 0.3, titulo: 'En el piano bar', foco: PIANO, mando: { svg: NOTA, texto: 'Elegir la música', hace: elige }, no: (h) => h.n[1] < -0.5 || h.n[0] > 0.5 || (h.tipo !== 'puerta' && Math.abs(h.o[0]) < 0.9 && h.o[1] < 2.6), // los cristales de la puerta se quedan en la puerta
 
  salas: [{ id: 'salon', titulo: 'En el piano bar', P: rect(-5.92, 5.92, -6.82, 1.82), h: 3.75, techo: 'moldura', mTecho: mat(0xD9C6A0, 'estuco', 0.9), suelo: mat(0x8A5634, 'tarima', 0.32), pared: mat(PETROLEO, 'papel2', 0.92), zoc: [madera(0x4A2618, 0.34), 1.12], filo: ORO, claro: 0.38 }],
  monta(k) {
    const S = crearSala({ piano: PIANO, lejos: 9.5 }), rm = quieto(), mucho = k.q > 1, tocables = [], bola = (x, y, z, r, que) => tocables.push({ x, y: k.base + y, z, r, ...que }); let nA = 0; const sillas = [], ocupa = new Set(), silla = (s) => { k.asiento(s); sillas.push(s); return nA++; }, sienta = (i, p) => { ocupa.add(i); k.gente({ sienta: i, ...p }); };
    // ---------- El piano, sobre una alfombra redonda, con su pianista ----------
    k.pon((c) => { c.cil(mat(TERCIOPELO, 'tela', 0.95), 2.0, 2.0, 0.012, 0, 0, 0, { seg: 48, b: 0 }); for (const r of [1.9, 1.72]) c.torno(ORO2, [[r, 0.012], [r, 0.0135], [r + 0.035, 0.0135], [r + 0.035, 0.012]], 0, 0, 0, { seg: 48 }); }, PIANO[0] - 0.1, PIANO[1], 0, { libre: 1 });
    k.pon('piano_cola', PIANO[0], PIANO[1], DER, {}); k.pon('banqueta_piano', PIANO[0] - 1.42, PIANO[1], DER, {}); const toca = silla({ x: PIANO[0] - 1.44, z: PIANO[1], y: 0.52, giro: IZQ }); sienta(toca, { papel: 'musico', hace: 'sentado', dice: 'pianista', solo: 1, guia: guiaPianista(S.como) });
    bola(PIANO[0] + 0.2, 0.85, PIANO[1], 1.0, { hace: elige }); bola(PIANO[0] - 0.75, 0.8, PIANO[1], 0.7, { hace: elige });
    k.pon('lampara_club', -5.45, -6.3, 0, { libre: 1 }); k.luz(-5.2, 1.5, -6.1, 0.7); k.luz(PIANO[0] + 0.4, 2.5, PIANO[1] + 0.4, 1.3);
    // ---------- La pared del fondo: el nombre de neón, entre cortinas ----------
    k.lam('neon', 2.9, 0.92, -0.35, 2.5, -6.8, 0, { txt: o.n || 'Piano bar' }, { marco: ORO, g: 0.05, luz: 1, det: 2.4 }); k.luz(-0.35, 2.4, -6.2, 0.8);
    k.pon((c) => { for (const s of [-1, 1]) { c.push(s * 1.98, 0, 0.12); if (s > 0) c.m.scale({ x: -1, y: 1, z: 1 }); pano(c, GRANA2, 0.5, 3.4, 0, 0, 0, { p: 0.14, f: 0.045, recoge: 0.35, a: 6 }); c.pop(); } }, -0.35, -6.82, 0, { libre: 1 });
    k.pon('chester', -0.35, -6.28, 0, {}); const sofa = [-0.75, 0.05].map((x) => silla({ x, z: -6.22, y: 0.45, giro: 0 })); k.pon('mesita_vela', -0.35, -5.35, 0, { k: 1, puesta: 1 });
    // ---------- El escenario del karaoke ----------
    k.pon('escenario', ESCENA[0], ESCENA[1], 0, { w: 3.7, d: 1.9, h: 0.2 }); k.pon((c) => { pano(c, GRANA2, 3.86, 3.0, -1.93, 0.2, 0.14, { p: 0.27, f: 0.06, a: 6, filo: ORO }); ondas(c, GRANA2, 3.9, 0.62, 0, 3.42, 0.24, 7); }, ESCENA[0], -6.82, 0, { libre: 1 });
    k.pon('microfono', ESCENA[0], -5.55, 0, { y: 0.2, libre: 1 }); for (const s of [-1, 1]) k.pon('monitor_suelo', ESCENA[0] + s * 1.15, -5.42, s * -0.35 + ATRAS, { y: 0.2, libre: 1 }); k.lam('rotulo', 1.5, 0.34, ESCENA[0], 2.42, -6.5, 0, { txt: 'KARAOKE', fondo: 0x14161A, tinta: 0xFFD79A, filo: 0xD9AE57 }, { marco: ORO, luz: 1, det: 2 });
    k.luz(ESCENA[0], 2.8, -5.7, 1.2); { const canta = () => { if (document.dispatchEvent(new CustomEvent('pueblo:karaoke', { cancelable: true })) && !/^#karaoke/.test(location.hash)) toast('El micrófono está puesto, pero el karaoke todavía no ha empezado.', 2800); }; /* si nadie lo abre, se dice */ bola(ESCENA[0], 1.35, -5.55, 0.42, { hace: canta }); bola(ESCENA[0], 0.75, -5.55, 0.4, { hace: canta }); bola(ESCENA[0], 2.42, -6.5, 0.5, { hace: canta }); }
    // ---------- La barra ----------
    k.pon('barra_club', 4.5, -1.35, DER, { w: 4.3 }); for (const z of [-2.55, -0.45]) k.pon('botellero_bar', 5.92, z, DER, { w: 2.0, m: madera(0x3A2016, 0.35) }); k.pon((c) => { for (const z of [-1.05, 1.05]) c.box(LUZ_CALIDA, 1.86, 0.012, 0.02, z, 2.1, 0.24, { b: 0 }); }, 5.92, -1.5, DER, { libre: 1 }); k.estorba(4.7, 5.92, -3.55, 0.85);
    k.pon('cocteles', 4.5, -2.75, DER, { y: 1.1, libre: 1 }); k.pon('grifo', 4.62, -0.35, DER, { y: 1.1, libre: 1 }); k.pon('copas', 4.45, 0.35, DER, { y: 1.1, libre: 1 }); k.pon('servilletero', 4.4, -1.75, DER, { y: 1.1, libre: 1 }); k.pon('florero', 4.55, 0.68, DER, { y: 1.1, libre: 1 });
    const altos = [-2.95, -1.95, -0.95, 0.05].map((z) => { k.pon('taburete_club', 3.72, z, IZQ, { c: PETROLEO }); return silla({ x: 3.72, z, y: 0.8, giro: IZQ, alto: 1 }); });
    for (const z of [-2.75, -1.35, 0.05]) k.pon('lampara_bar', 4.4, z, 0, { y: 3.72, h: -1.5, r: 0.15, m: ORO, libre: 1 }); for (const z of [-2.4, -0.3]) k.luz(4.4, 1.95, z, 1.0); k.luz(5.5, 1.9, -1.4, 0.7);
    // ---------- Las mesas ----------
    // [x, z, hacia dónde queda la primera butaca, cuántas, color]
    const mesas = [[-2.0, -2.0, 2.75, 3, TERCIOPELO], [0.75, -3.35, 1.5, 2, PETROLEO], [-4.55, -1.75, 2.3, 2, PETROLEO], [1.55, -0.65, -0.2, 3, TERCIOPELO], [-2.75, 0.35, 0.7, 2, PETROLEO]], club = mesas.map(([x, z, g, n, c], i) => {
      k.pon('mesita_vela', x, z, 0, { k: i, puesta: n - 1 }); k.luz(x, 0.85, z, 0.22);
      return veces2(n, (j) => { const a = g + (j * 2 * Math.PI) / n * (n === 2 ? 0.72 : 1), X = x + Math.sin(a) * 0.82, Z = z + Math.cos(a) * 0.82, giro = a + ATRAS; k.pon('butaca_club', X, Z, giro, { c }); return silla({ x: X, z: Z, y: 0.43, giro }); });
    });
    k.pon('chester', -5.42, 0.55, IZQ, {}); const lado = [0.15, 0.95].map((z) => silla({ x: -5.36, z, y: 0.45, giro: IZQ })); k.pon('mesita_vela', -4.45, 0.55, 0, { k: 3, r: 0.28, puesta: 1 });
    // ---------- La gramola y lo de las paredes ----------
    k.pon('gramola', GRAMOLA[0], GRAMOLA[1], ATRAS, {}); k.luz(GRAMOLA[0], 1.1, GRAMOLA[1] - 0.6, 0.45); bola(GRAMOLA[0], 0.95, GRAMOLA[1], 0.55, { hace: elige }); bola(GRAMOLA[0], 0.4, GRAMOLA[1], 0.45, { hace: elige });
    [[-5.9, -3.62, 0], [-5.9, -1.15, 1]].forEach(([x, z, q]) => k.lam('cartel_club', 0.66, 0.94, x, 2.08, z, IZQ, { k: q }, { marco: ORO, det: 1.8 })); k.lam('cartel_club', 0.62, 0.88, 1.42, 2.02, 1.8, ATRAS, { k: 2 }, { marco: ORO, det: 1.8 }); k.lam('cartel_club', 0.62, 0.88, 5.9, 2.08, -4.25, DER, { k: 3 }, { marco: ORO, det: 1.8 });
    for (const [x, z, g] of [[-5.92, -4.26, IZQ], [-5.92, 1.35, IZQ], [5.92, 1.3, DER], [1.88, -6.82, 0]]) { k.pon(aplique, x, z, g, { y: 2.2, libre: 1 }); k.luz(x * 0.93, 2.4, z * 0.95, 0.5); }
    k.pon('arana', -0.4, -1.6, 0, { y: 3.73, libre: 1 }); k.luz(-0.4, 2.8, -1.6, 1.5); k.pon('kentia', 1.62, -6.35, 0, { s: 1.15, libre: 1 }); k.pon('kentia', 5.5, 1.4, 0, { libre: 1 }); k.pon('pentagrama', -4.25, -6.82, 0, { y: 2.45, w: 2.7, libre: 1 }); k.pon((c) => { for (const [r, g] of [[0.62, 0.05], [0.48, 0.03], [0.2, 0.05]]) c.torno(mat(0xE9DAB8, 'estuco', 0.9), [[r - g, 0], [r - g * 0.5, -0.03], [r, -0.02], [r, 0]], 0, 0, 0, { seg: 36 }); }, -0.4, -1.6, 0, { y: 3.745, libre: 1 });
    // ---------- Quién hay ----------
    const publico = (i, papel, n, mas = {}) => sienta(i, { papel, hace: 'sentado', dice: 'pianobar', guia: guiaPublico(S.como, n), ...mas });
    k.gente({ papel: 'camarero', x: 5.12, z: -1.9, giro: DER, hace: 'atiende', dice: 'pianobarra' }); publico(club[0][0], 'gala_f', 0); publico(club[0][1], 'gala', 1); publico(club[1][0], 'vecina', 2); publico(altos[0], 'oficina', 3); publico(club[3][1], 'gala_f2', 4); if (mucho) { publico(club[3][2], 'vecino', 5); publico(club[2][1], 'mayor', 6); publico(sofa[0], 'vecina', 7); publico(altos[2], 'vecina', 8); }
    k.mira({ x: -1.5, z: -3.3, giro: DER - 0.5 }); k.mira({ x: 2.4, z: -4.2, giro: ATRAS });
    for (const [i, s] of sillas.entries()) if (i !== toca) bola(s.x, s.alto ? 0.95 : 0.5, s.z, 0.36, { asiento: s, i });
    // El haz de luz sobre el piano, que se enciende con la música
    const [px, pz] = PIANO, y = k.base + 0.02, c = [px - 0.1, y, pz], ro = (i) => [c[0] + Math.cos((i * Math.PI) / 12) * 1.95, y, c[2] + Math.sin((i * Math.PI) / 12) * 1.95], haz = resplandor(k, Array.from({ length: 24 }, (_, i) => [[c, c, ro(i + 1), ro(i)], [1, 1, 0, 0]]), 3); haz.material.color.setHex(0x000000); let brilla = 0;
    return {
      paso(dt, yo) { const suena = S.paso(dt, yo), v = brilla + ((suena ? 1 : 0) - brilla) * (rm ? 1 : Math.min(1, dt * 1.4)); if (Math.abs(v - brilla) > 1e-4) { brilla = v; haz.material.color.setRGB(0.22 * v, 0.15 * v, 0.07 * v); } return suena && !rm; },
      // o: de dónde se mira · w: hacia dónde, en metros del edificio
      toca(o, w) { let m = null; for (const q of tocables) { if (q.asiento && ocupa.has(q.i)) continue; const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, t = x * w.x + y * w.y + z * w.z; if (t < 0.3 || t > (q.asiento ? 5 : 9) || (m && t >= m.d)) continue; if (Math.hypot(x - w.x * t, y - w.y * t, z - w.z * t) < q.r) m = q.asiento ? { d: t, asiento: q.asiento } : { d: t, hace: q.hace }; } return m; },
      suelta() { S.suelta(); },
    };
  },
});
const veces2 = (n, f) => Array.from({ length: n }, (_, i) => f(i));
