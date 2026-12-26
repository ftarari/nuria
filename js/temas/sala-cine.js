// El cine de sala por dentro: vestíbulo con taquilla, ambigú y carteles, y la sala de butacas, con la película del día en la pantalla (js/visitas/ explica cómo se monta un interior).
import { enMarcha } from '../actos.js';
import * as THREE from '../lib/three.min.js';
import { mat, madera, M, Taller } from '../casa-taller.js';
import { SITIOS, DAMERO } from '../visitas/sitios.js';
import { rect } from '../visitas/obra.js';
import { ORO, ORO2 } from '../visitas/cosas.js';
import { OFICIOS } from '../visitas/gente.js';
import { VOCES } from '../visitas/voces.js';
import { LUZ } from '../visitas/luz.js';
import { dejaOir } from '../ambiente-volumen.js';
import { hoy, PELIS_DE } from './programa.js';
import { crearProyector, fotoDe, fotoPeli, imagen } from './proyector.js';
import { mia, ponMia, quitaMia } from './mia.js';
import { cartelPeli } from './carteles.js';
import { abreVisor } from './visor.js';
import { IZQ, DER, ATRAS, GRANA, GRANA2, CAOBA, NEGRO, LUZ_CALIDA, quieto, veces, pano, ondas, butaca, aplique, cordon, puerta, marco, lienzo, toca, resplandor } from './piezas.js';

const PI = Math.PI, X = 5.45, Z0 = -9, Z1 = 1.75, ALTO = 7.4, VERDE = mat(0x2F5A55, 'estuco', 0.85), VERDE2 = mat(0x24453F, 'tela', 0.95), CREMA = mat(0xEFE3C8, 'estuco', 0.9), ROSA = mat(0x86A892, 'marmol', 0.25), MOQUETA = mat(0x5B1D28, 'tela', 0.98);
OFICIOS.acomodador = { h: 1, ropa: [['traje_chaq', 0x7B2430, 0xD9AE57], ['traje_pant', 0x2A2A32], ['zapato', 0x1E1A18], ['gorra', 0x7B2430, 0xD9AE57]] }; OFICIOS.taquillera = { h: 0, ropa: [['blusa_f', 0xF1EEE6, 0xF1EEE6], ['rebeca', 0x7B2430], ['falda_midi', 0x33343C], ['mocasin', 0x1E1A18]] };

const convocada = () => { const a = enMarcha(new Date(), 'peli'); return a && a.s === 'cine' ? a : null; }; // la película que haya convocado la alcaldesa en la Agenda para ahora
const PANT = { w: 6.4, h: 4.8, x: 0, y: 0.3 + 1.35 + 2.4, z: -8.56 };
// Ambigú: la máquina de palomitas
const palomitas = (c) => { const R = mat(0xB3262B, 'liso', 0.3); c.box(R, 0.56, 0.2, 0.44, 0, 0, 0, { b: 0.01 }); for (const x of [-1, 1]) for (const z of [-1, 1]) c.box(ORO, 0.025, 0.5, 0.025, x * 0.265, 0.2, z * 0.205, { b: 0 }); c.box(R, 0.6, 0.1, 0.48, 0, 0.7, 0, { b: 0.012 }); c.torno(R, [[0.24, 0], [0.12, 0.1], [0, 0.12]], 0, 0.8, 0, { seg: 10 }); veces(46, (i) => { const a = i * 2.4, r = 0.2 * Math.sqrt((i % 23) / 23); c.esf(mat(i % 3 ? 0xF7E7B0 : 0xFBF4DC, 'liso', 0.9), 0.036, Math.cos(a) * r * 1.15, 0.22 + (i % 5) * 0.03 * (1.2 - r * 3), Math.sin(a) * r * 0.9, { n: 3, seg: 5 }); }); c.cil(M.plata, 0.1, 0.07, 0.1, 0.05, 0.52, 0, { seg: 12 }); c.box(LUZ_CALIDA, 0.4, 0.015, 0.05, 0, 0.685, 0.1, { b: 0 }); };
const cucurucho = (c, x, y, z, k) => { c.cil(mat(k % 2 ? 0xF3EAD6 : 0xC23A34, 'liso', 0.9), 0.02, 0.05, 0.13, x, y, z, { seg: 8, b: 0 }); veces(4, (i) => c.esf(mat(0xFBF0C8, 'liso', 0.9), 0.022, x + Math.cos(i * 1.7) * 0.025, y + 0.14, z + Math.sin(i * 1.7) * 0.025, { n: 3, seg: 5 })); };

SITIOS.cine = () => ({
  base: 0.3, foco: [0, 2.2], butaca: [0, -0.6, 0, -8.4], llega: 1.3, titulo: 'En el cine', no: (h) => h.tipo === 'cristal' || h.n[1] < 0.5, cristal: () => 0.34,
  salas: [
    { id: 'vestibulo', titulo: 'Vestíbulo del cine', P: [[-6.1, 2.1], [6.1, 2.1], [6.1, 4.25], [5.35, 5.05], [-5.35, 5.05], [-6.1, 4.25]], h: 3.9, techo: 'moldura', suelo: DAMERO, pared: CREMA, zoc: [ROSA, 1.15], filo: ORO2, claro: 0.42 },
    { id: 'sala', titulo: 'Sala del cine', P: rect(-X, X, Z0, Z1), h: ALTO, techo: 'moldura', mTecho: mat(0xD9C7A2, 'estuco', 0.95), suelo: MOQUETA, pared: VERDE, zoc: [CAOBA, 1.2], filo: ORO2, claro: 0.17 },
  ],
  pasos: [-3.1, 3.1].map((x) => ({ a: 'vestibulo', b: 'sala', x, z: 1.925, n: [0, -1], ancho: 1.7, alto: 2.45, cerco: ORO2, mat: CAOBA, suelo: MOQUETA })),
  monta(k) {
    const b0 = k.base, vivas = [], tocables = [], P0 = { p: null }, peli = hoy('peli');
    // ---------- La sala ----------
    // El escenario, la pantalla y su embocadura
    k.pon((c) => {
      c.box(CAOBA, X * 2, 0.92, 1.35, 0, 0, 0, { b: 0.01 }); c.box(ORO, X * 2, 0.05, 0.04, 0, 0.84, 0.69, { b: 0 }); veces(12, (i) => c.box(madera(0x7A4028, 0.4), 0.72, 0.6, 0.02, -X + 0.46 + i * 0.907, 0.12, 0.68, { b: 0.006 }));
      c.box(NEGRO, 7.2, 5.6, 0.05, 0, 0.92, -0.3, { b: 0 }); // el fondo negro de la pantalla
      for (const s of [-1, 1]) { veces(4, (i) => c.cil(i % 2 ? ORO2 : ORO, 0.13 - i * 0.012, 0.13 - i * 0.012, 5.9 - i * 0.42, s * (3.78 + i * 0.22), 0.92, 0.42 - i * 0.02, { seg: 12, b: 0.02 })); c.box(VERDE2, 0.95, 6.3, 0.1, s * 4.95, 0.92, 0.2, { b: 0 }); marcoPlano(c, s * 4.95, 3.9, 0.27, 0.6, 5.2); }
      veces(3, (i) => c.box(i % 2 ? ORO2 : ORO, 8.1 - i * 0.5, 0.16, 0.5 - i * 0.1, 0, 6.5 + i * 0.16, 0.3, { b: 0.02 })); c.torno(ORO, [[0, 0], [0.5, 0], [0.5, 0.05], [0.36, 0.09], [0.36, 0.05], [0, 0.05]], 0, 6.62, 0.6, { seg: 20, rx: PI / 2 }); veces(9, (i) => { const a = -PI / 2 + ((i + 0.5) / 9) * PI; c.push(0, 6.62, 0.6, 0, 1, 0, a); c.box(i % 2 ? ORO : ORO2, 0.07, 0.62 + (i % 2) * 0.12, 0.03, 0, 0.36, 0, { b: 0.01, t: 0.5 }); c.pop(); });
      ondas(c, GRANA, 7.3, 0.85, 0, 6.52, 0.36, 9);
      for (const s of [-1, 1]) { c.torno(M.barro, [[0, 0], [0.16, 0], [0.24, 0.3], [0.2, 0.34], [0, 0.3]], s * 3.62, 0.92, 0.5, { seg: 12 }); c.hojas(M.hoja2, 14, 0.62, 0.09, s * 3.62, 1.2, 0.5, { up: 1.1 }); }
      veces(15, (i) => c.box(LUZ_CALIDA, 0.16, 0.025, 0.04, -3.5 + i * 0.5, 0.925, 0.62, { b: 0 }));
    }, 0, Z0 + 0.68, 0, {});
    // Butacas: dos bloques, con el pasillo en medio, y el anfiteatro
    const filas = 8, paso = 0.82, z1 = -5.35; veces(filas, (f) => { const z = z1 + f * paso; for (const s of [-1, 1]) { k.pon((c) => veces(7, (i) => { c.push(-1.68 + i * 0.56, 0, 0); butaca(c, { w: 0.51, fin: i === 6, m: CAOBA }); c.pop(); }), s * 2.68, z, ATRAS, {}); veces(7, (i) => k.asiento({ x: s * 2.68 + (-1.68 + i * 0.56), z, y: 0.46, giro: ATRAS })); } });
    const yA = 3.75; k.pon((c) => {
      c.box(CREMA, X * 2, 0.32, 2.0, 0, 0, 0, { b: 0 }); c.box(VERDE2, X * 2, 0.62, 0.1, 0, 0.2, -1.0, { b: 0.01 }); c.box(ORO, X * 2, 0.06, 0.16, 0, 0.82, -1.0, { b: 0.012 }); c.box(ORO2, X * 2, 0.05, 0.13, 0, 0.18, -1.01, { b: 0 }); veces(9, (i) => c.torno(ORO, [[0, 0], [0.16, 0], [0.12, 0.03], [0, 0.04]], -4.8 + i * 1.2, 0.5, -1.05, { seg: 12, rx: -PI / 2 })); veces(16, (i) => { if (i === 7 || i === 8) return; c.push(-4.6 + i * 0.613, 0.32, -0.3, PI); butaca(c, { w: 0.55, fin: true }); c.pop(); }); veces(7, (i) => c.torno(LUZ_CALIDA, [[0, 0], [0.13, 0.01], [0.13, 0.03], [0, 0.03]], -4.5 + i * 1.5, -0.03, 0, { seg: 12 }));
    }, 0, 0.75, 0, { y: yA, libre: 1 });
    // La cabina: la ventanilla por la que sale la película
    k.pon((c) => { c.box(CAOBA, 1.7, 0.62, 0.05, 0, 0, 0.02, { b: 0.01 }); for (const x of [-0.45, 0.45]) c.box(NEGRO, 0.4, 0.34, 0.02, x, 0.14, 0.05, { b: 0 }); c.box(LUZ_CALIDA, 0.16, 0.16, 0.03, -0.45, 0.23, 0.055, { b: 0 }); marcoPlano(c, 0, 0.31, 0.05, 1.7, 0.62); }, 0, Z1, ATRAS, { y: 5.75, libre: 1 });
    // Paredes: pilastras, paños de tela con marco, apliques y las puertas de emergencia
    for (const s of [-1, 1]) {
      const g = s < 0 ? IZQ : DER, x = s * X; for (const z of [-7.1, -4.55, -2.0, 0.55]) k.pon((c) => { c.box(mat(0xD9C7A2, 'estuco', 0.9), 0.5, ALTO, 0.16, 0, 0, 0.08, { b: 0 }); for (const u of [-0.15, 0, 0.15]) c.box(ORO2, 0.045, ALTO - 1.7, 0.03, u, 1.5, 0.165, { b: 0 }); veces(3, (i) => c.box(i % 2 ? ORO2 : ORO, 0.62 + i * 0.1, 0.12, 0.2 + i * 0.05, 0, ALTO - 0.42 + i * 0.12, 0.1, { b: 0.01 })); }, x, z, g, { libre: 1 });
      for (const z of [-5.82, -3.27, -0.72]) { k.pon((c) => { c.box(VERDE2, 1.6, 3.6, 0.03, 0, 1.75, 0.015, { b: 0 }); marcoPlano(c, 0, 3.55, 0.03, 1.6, 3.6); }, x, z, g, { libre: 1 }); k.pon(aplique, x, z, g, { y: 3.3, s: 1.5, libre: 1 }); k.luz(x - s * 0.5, 3.6, z, 0.5); }
      k.pon((c) => puerta(c, { w: 1.3, h: 2.15, dos: true, m: GRANA2 }), x, -7.95 + 0.0, g, { libre: 1 });
      k.lam('rotulo', 0.62, 0.2, x - s * 0.03, 2.5, -7.95, g, { txt: 'SALIDA', fondo: 0x1F7A4C, filo: 0, fuente: 'Figtree,sans-serif', peso: 700 }, { luz: 1, marco: 0, det: 2 });
      k.lam('rotulo', 0.62, 0.2, s * 3.1, 2.72, Z1 - 0.03, ATRAS, { txt: 'SALIDA', fondo: 0x1F7A4C, filo: 0, fuente: 'Figtree,sans-serif', peso: 700 }, { luz: 1, marco: 0, det: 2 });
      k.pon('estera', s * 4.98, -3, 0, { w: 0.8, d: 9.2, c: 0x7B2430, libre: 1 });
    }
    k.pon('estera', 0, -3, 0, { w: 1.1, d: 9.2, c: 0x7B2430, libre: 1 });
    // Techo escalonado, con luz escondida y un gran plafón
    k.pon((c) => { const C1 = mat(0xE9DAB8, 'estuco', 0.95); [[8.6, 7.6, 0.2], [7.2, 6.2, 0.36]].forEach(([w, d, y], i) => { for (const s of [-1, 1]) { c.box(i ? ORO2 : C1, w, 0.16, 0.4, 0, -y, (s * d) / 2, { b: 0 }); c.box(i ? ORO2 : C1, 0.4, 0.16, d, (s * w) / 2, -y, 0, { b: 0 }); c.box(LUZ_CALIDA, w - 0.5, 0.02, 0.06, 0, -y + 0.17, (s * d) / 2, { b: 0 }); } }); veces(3, (i) => c.torno(i % 2 ? ORO : LUZ_CALIDA, [[0, 0], [1.25 - i * 0.36, 0.02], [1.3 - i * 0.36, 0.14], [0, 0.14]], 0, -0.3 - i * 0.14, 0, { seg: 28 })); veces(12, (i) => { const a = (i / 12) * 2 * PI; c.box(ORO2, 0.05, 0.05, 1.5, Math.sin(a) * 2, -0.12, Math.cos(a) * 2, { ry: a, b: 0 }); }); }, 0, -3.3, 0, { y: ALTO, libre: 1 });
    k.luz(0, 6.4, -3.3, 1.4); k.luz(0, 3, 0.6, 0.5);
    // La pared del fondo: el reloj y dos paños
    k.pon((c) => { c.box(VERDE2, 2.6, 2.1, 0.03, 0, 1.4, 0.015, { b: 0 }); marcoPlano(c, 0, 2.45, 0.03, 2.6, 2.1); c.torno(ORO, [[0, 0], [0.34, 0], [0.34, 0.05], [0.28, 0.07], [0.28, 0.04], [0, 0.04]], 0, 2.5, 0.03, { seg: 24, rx: PI / 2 }); c.torno(mat(0xF6EFDC, 'liso', 0.7, 0, 0.25), [[0, 0.045], [0.28, 0.045], [0, 0.046]], 0, 2.5, 0.03, { seg: 24, rx: PI / 2 }); veces(12, (i) => { const a = (i / 12) * 2 * PI; c.push(0, 2.5, 0.085, 0, 1, 0, a); c.box(M.negra, 0.018, 0.05, 0.006, 0, 0.2, 0, { b: 0 }); c.pop(); }); const d = new Date(), H = d.getHours() + d.getMinutes() / 60; for (const [a, l, w] of [[(H / 12) * 2 * PI, 0.15, 0.024], [H * 2 * PI, 0.22, 0.016]]) { c.push(0, 2.5, 0.09, 0, 1, 0, -a); c.box(M.negra, w, l, 0.006, 0, 0, 0, { b: 0 }); c.pop(); } }, 0, Z1, ATRAS, { libre: 1 });
    // Cortinas de las entradas
    for (const x of [-3.1, 3.1]) k.pon((c) => { for (const s of [-1, 1]) { c.push(s * 1.02, 0, 0.12); if (s > 0) c.m.scale(new THREE.Vector3(-1, 1, 1)); pano(c, GRANA2, 0.5, 2.62, 0, 0, 0, { p: 0.13, f: 0.04 }); c.pop(); } c.cil(ORO, 0.025, 0.025, 2.2, -1.1, 2.62, 0.12, { rz: -PI / 2, seg: 8 }); }, x, Z1, ATRAS, { libre: 1 });

    // ---------- El vestíbulo ----------
    // Taquilla, en la esquina que da a la ventanilla de la calle
    k.pon((c) => { for (const [w, d, x, z] of [[2.2, 0.07, 0, -0.62], [0.07, 1.25, -1.07, 0]]) { c.box(CAOBA, w, 1.02, d, x, 0, z, { b: 0.006 }); c.box(ORO, w + 0.04, 0.04, d + 0.05, x, 1.02, z, { b: 0 }); c.box(CAOBA, w + 0.05, 0.34, d + 0.05, x, 2.2, z, { b: 0.01 }); } veces(4, (i) => c.box(madera(0x7A4028, 0.4), 0.42, 0.7, 0.02, -0.8 + i * 0.53, 0.16, -0.66, { b: 0.006 })); for (const x of [-1.07, -0.36, 0.36, 1.07]) c.box(ORO, 0.05, 1.2, 0.05, x, 1.02, -0.62, { b: 0 }); c.box(M.marmol, 0.8, 0.035, 0.34, 0, 1.06, -0.66, { b: 0.008 }); c.box(CAOBA, 2.05, 0.05, 0.34, 0, 0.86, 0.45, { b: 0 }); c.torno(ORO, [[0, 0], [0.05, 0], [0.05, 0.02], [0.012, 0.05], [0, 0.07]], 0.28, 1.09, -0.66, { seg: 10 }); veces(5, (i) => c.box(mat([0xE9B8B0, 0xBFD7C4, 0xE9DDA0][i % 3], 'liso', 0.95), 0.09, 0.02, 0.06, -0.3 + i * 0.1, 0.91, 0.42, { b: 0 })); }, 4.12, 4.36, 0, {});
    k.lam('rotulo', 1.5, 0.24, 4.12, 2.37, 3.68, ATRAS, { txt: 'TAQUILLA', fondo: 0x7B2430 }, { marco: 0, luz: 1, det: 1.6 }); k.lam('pizarra', 0.62, 0.86, 5.96, 1.95, 3.2, DER, { titulo: 'Sesiones', filas: [['Matiné', '4,30'], ['Tarde', '7,00'], ['Noche', '10,00']] }, { det: 1.8 });
    k.pon('taburete_bar', 4.12, 4.5, 0, { s: 0.7, libre: 1 }); k.gente({ papel: 'taquillera', x: 4.12, z: 4.52, giro: ATRAS, hace: 'atiende', dice: 'taquilla' });
    // Ambigú
    k.pon((c) => { c.box(CAOBA, 2.3, 0.96, 0.52, 0, 0, 0, { b: 0.01 }); veces(4, (i) => { c.box(GRANA, 0.46, 0.66, 0.02, -0.84 + i * 0.56, 0.17, -0.265, { b: 0.01 }); marcoPlano(c, -0.84 + i * 0.56, 0.5, -0.28, 0.46, 0.66, ATRAS); }); c.box(M.marmol, 2.4, 0.045, 0.62, 0, 0.96, 0, { b: 0.012 }); c.push(-0.72, 1.005, 0.03, PI); palomitas(c); c.pop(); veces(6, (i) => cucurucho(c, -0.22 + (i % 3) * 0.12, 1.005, -0.1 + Math.floor(i / 3) * 0.13, i)); veces(4, (i) => { c.torno(mat([0xC23A34, 0xE9B23C, 0x5E8A4A, 0x6B3A5C][i], 'liso', 0.2), [[0, 0], [0.065, 0], [0.07, 0.15], [0.05, 0.18], [0, 0.18]], 0.3 + i * 0.17, 1.005, 0.08, { seg: 10 }); c.cil(ORO, 0.055, 0.055, 0.02, 0.3 + i * 0.17, 1.185, 0.08, { seg: 10 }); }); }, -4.05, 3.86, 0, {});
    k.pon('botellero_bar', -3.9, 5.05, ATRAS, { w: 2.2, s: 0.92 }); k.lam('rotulo', 1.3, 0.24, -3.9, 2.75, 5.02, ATRAS, { txt: 'AMBIGÚ', fondo: 0x7B2430 }, { marco: 0, luz: 1, det: 1.6 }); k.lam('pizarra', 0.62, 0.86, -5.96, 1.95, 3.2, IZQ, { titulo: 'Ambigú', filas: [['Palomitas', '1,50'], ['Pipas', '0,60'], ['Altramuces', '0,80'], ['Regaliz', '0,40'], ['Gaseosa', '1,00']] }, { det: 1.8 }); k.gente({ papel: 'tendera', x: -4.0, z: 4.42, giro: ATRAS, hace: 'atiende', dice: 'ambigu' }); k.gente({ papel: 'vecina', x: -3.6, z: 2.85, giro: 0.3, hace: 'compra', fijo: 1 });
    // Los carteles: hoy y los días que vienen
    const pone = (p, x, y, z, giro, w, i) => { const l = lienzo(k, { w, h: w * 1.5, px: 384, x, y: b0 + y, z, giro }); vivas.push(l); l.pinta((g, a, b) => cartelPeli(g, a, b, p, null, i)); fotoPeli(p).then((im) => { if (im && !fin) l.pinta((g, a, b) => cartelPeli(g, a, b, p, im, i)); }); tocables.push({ sitio: l.sitio, hace: () => mira(p) }); return l; }; let fin = false;
    [[0, -1.32, 1], [1, 0, 0], [2, 1.32, 2]].forEach(([i, x, n]) => { const c = pone(hoy('peli', n), x, 1.92, 2.125, 0, 0.95, i); void c; k.pon((t) => { marco(t, 0.95, 1.425, 0.09); if (!n) veces(18, (q) => { const a = q < 5 ? [-0.5 + q * 0.25, 0.86] : q < 10 ? [-0.5 + (q - 5) * 0.25, -0.86] : [q % 2 ? 0.62 : -0.62, -0.66 + Math.floor((q - 10) / 2) * 0.44]; t.esf(M.bombilla, 0.026, a[0], a[1], 0.07, { n: 4, seg: 7 }); }); }, x, 2.1, 0, { y: 1.92, libre: 1 }); k.lam('rotulo', n ? 0.95 : 0.7, 0.19, x, 2.96, 2.115, 0, { txt: n ? ['Mañana', 'Pasado mañana'][n - 1] : 'HOY', fondo: n ? 0x24453F : 0x7B2430 }, { marco: 0, luz: 1, det: 2 }); }); k.luz(0, 2.6, 2.7, 0.7);
    // Fotogramas en las paredes de los lados
    [[-6.08, IZQ, 3], [6.08, DER, 4]].forEach(([x, g, n]) => { const p = hoy('peli', n), l = lienzo(k, { w: 0.84, h: 0.63, px: 320, x: x - Math.sign(x) * 0.02, y: b0 + 2.98, z: 3.2, giro: g }); vivas.push(l); l.pinta((c, a, b) => { c.fillStyle = '#2A2624'; c.fillRect(0, 0, a, b); }); imagen(fotoDe(p.id)).then((im) => { if (im && !fin) l.pinta((c, a, b) => c.drawImage(im, 0, 0, a, b)); }); tocables.push({ sitio: l.sitio, hace: () => mira(p) }); k.pon((t) => marco(t, 0.84, 0.63, 0.05), x, 3.2, g, { y: 2.98, libre: 1 }); });
    for (const x of [-2.02, 2.02]) k.pon(aplique, x, 2.1, 0, { y: 2.5, s: 1.1, libre: 1 }); k.pon('kentia', -5.5, 2.6, 0, {}); k.pon('kentia', 5.5, 2.6, 0, {}); k.pon((c) => { c.box(CAOBA, 1.9, 0.12, 0.46, 0, 0.12, 0, { b: 0.01 }); c.blando(GRANA, 1.86, 0.2, 0.44, 0, 0.24, 0, { e: 0.28, nu: 20, nv: 6 }); for (const x of [-0.85, 0.85]) for (const z of [-0.16, 0.16]) c.cil(ORO, 0.02, 0.03, 0.12, x, 0, z, { seg: 8, b: 0 }); }, 0, 2.42, 0, {}); for (const x of [-0.5, 0.5]) k.asiento({ x, z: 2.42, y: 0.43, giro: 0 });
    for (const s of [-1, 1]) { k.pon('estera', s * 3.1, 2.95, 0, { w: 1.3, d: 1.7, c: 0x7B2430, libre: 1 }); k.pon((c) => cordon(c, [[0, 0], [0, 1.1]]), s * 2.12, 2.75, 0, {}); }
    k.pon((c) => { veces(3, (i) => c.torno(i % 2 ? ORO : LUZ_CALIDA, [[0, 0], [0.95 - i * 0.26, 0.01], [0.98 - i * 0.26, 0.09], [0, 0.09]], 0, -0.12 - i * 0.09, 0, { seg: 26 })); veces(8, (i) => { const a = (i / 8) * 2 * PI; c.box(ORO2, 0.04, 0.04, 0.6, Math.sin(a) * 1.25, -0.06, Math.cos(a) * 1.25, { ry: a, b: 0 }); }); }, 0, 3.55, 0, { y: 3.9, libre: 1 }); k.luz(0, 3.4, 3.6, 1.6); k.luz(-4.4, 2.9, 4, 0.8); k.luz(4.4, 2.9, 4, 0.8); k.pon('reloj_cocina', 0, 5.03, ATRAS, { y: 3.1, o: 'verde', libre: 1 });

    // ---------- Quién hay ----------
    k.gente({ papel: 'acomodador', x: -4.2, z: 0.95, giro: 2.4, hace: 'de pie', dice: 'cine' }); [18, 19, 24, 38, 45, 60, 61, 74, 88, 90, ...(convocada() ? [4, 9, 12, 27, 31, 34, 41, 50, 54, 67, 71, 81, 84, 97, 101] : [])].forEach((n, i) => k.gente({ papel: ['vecina', 'vecino', 'mayor', 'vecina', 'nino', 'vecino', 'vecina', 'abuela', 'vecino', 'vecina'][i % 10], sienta: n, hace: 'sentado', dice: 'cine' }));
    VOCES.cine = ['¡Chist! Que ya ha empezado.', `Hoy echan «${peli.titulo}». Ya la he visto tres veces.`, 'Siéntese donde quiera, alcaldesa, que hay sitio.', 'Desde el centro es donde mejor se ve.', '¿Ha traído pipas? Pues no haga ruido.']; VOCES.taquilla = [`Hoy, «${peli.titulo}». ¿Cuántas quiere?`, 'Para usted, alcaldesa, la entrada es gratis.', 'Mañana cambiamos de película.', 'La sala, por cualquiera de las dos cortinas.']; VOCES.ambigu = ['¿Dulces o saladas?', 'Las palomitas, recién hechas.', '¿Le pongo un cucurucho de pipas?', 'Dentro no se puede fumar, pero comer, sí.'];

    // ---------- La película ----------
    const tela = k.malla(new THREE.Mesh(new THREE.PlaneGeometry(PANT.w, PANT.h), new THREE.MeshBasicMaterial({ color: 0x57534C, toneMapped: false }))); tela.position.set(PANT.x, PANT.y, PANT.z); tocables.push({ sitio: { ...PANT, giro: 0 }, hace: () => mira(P0.p ? P0.p.peli : hoy('peli')) });
    const telon = [-1, 1].map((s) => { const t = new Taller(); pano(t, GRANA, 3.75, 5.75, 0, 0, 0, { p: 0.3, f: 0.07, a: 7, filo: ORO }); const m = k.malla(new THREE.Mesh(t.build(), k.material)); m.position.set(s * 3.66, b0 + 0.93, -8.38); m.userData.s = s; m.userData.suelta = () => m.geometry.dispose(); return m; });
    const a = PANT.y - 2.4, b = PANT.y + 2.4, zp = PANT.z + 0.05, ojo = [-0.45, b0 + 6.06, Z1 - 0.1], E = [[-3.2, a, zp], [3.2, a, zp], [3.2, b, zp], [-3.2, b, zp]], haz = resplandor(k, E.map((e, i) => [[ojo, ojo, E[(i + 1) % 4], e], [0.075, 0.075, 0, 0]]), 5);
    const Y = b0 + 0.02, luz = resplandor(k, [[[[-X + 0.02, Y, -7.65], [X - 0.02, Y, -7.65], [X - 0.02, Y, 1.6], [-X + 0.02, Y, 1.6]], [0.62, 0.62, 0.04, 0.04]], [[[-X + 0.2, b0, -7.9], [-X + 0.2, b0 + ALTO, -7.9], [-X + 0.2, b0 + ALTO, 1.6], [-X + 0.2, b0, 1.6]], [0.62, 0.62, 0.04, 0.04]], [[[X - 0.2, b0, -7.9], [X - 0.2, b0 + ALTO, -7.9], [X - 0.2, b0 + ALTO, 1.6], [X - 0.2, b0, 1.6]], [0.62, 0.62, 0.04, 0.04]], [[[-X, b0 + ALTO - 0.55, -7.9], [X, b0 + ALTO - 0.55, -7.9], [X, b0 + ALTO - 0.55, 1.6], [-X, b0 + ALTO - 0.55, 1.6]], [0.45, 0.45, 0.03, 0.03]]], 8);
    const mini = document.createElement('canvas'); mini.width = 8; mini.height = 6; const mg = mini.getContext('2d', { willReadFrequently: true }); let abre = quieto() ? 1 : 0, clar = 0, meta = 0.15, mide = 0; const corre = () => { const e = abre * abre * (3 - 2 * abre); for (const m of telon) m.scale.x = m.userData.s * -(1 - 0.86 * e); }; corre(); haz.visible = luz.visible = false;
    let vigila = 2, suya = null; // si empieza la que ha convocado la alcaldesa estando dentro, se cambia
    // La que se elige mirando de cerca es la que sigue en la pantalla. Una propia (mia.js) se queda puesta hasta que se cambie
    function mira(p) { abreVisor({ que: 'peli', id: p.id, alElegir: (id) => { const m = mia(), q = m && m.id === id ? m : PELIS_DE(id); if (q && q === m) ponMia('peli'); else quitaMia('peli'); if (P0.p && q) P0.p.pon(q); } }); }
    return {
      paso(dt, yo) {
        if (!yo.dentro) { if (P0.p) { P0.p.suelta(); P0.p = null; tela.material.map = null; tela.material.color.set(0x57534C); tela.material.needsUpdate = true; haz.visible = luz.visible = false; abre = quieto() ? 1 : 0; corre(); dejaOir(1); LUZ.uTenue.value = 1; } return false; }
        const den = yo.z < 1.92; dejaOir(den ? 0.05 : 0.35); { const o = den && P0.p && P0.p.fase !== 'rotulo' && !quieto() ? 0.4 : 1, u = LUZ.uTenue; u.value += Math.max(-dt * 0.3, Math.min(dt * 0.9, o - u.value)); } if (!P0.p) { P0.p = crearProyector({ peli: hoy('peli'), quieto: quieto() }); suya = (convocada() || {}).id; tela.material.map = P0.p.tex; tela.material.color.set(0xFFFFFF); tela.material.needsUpdate = true; haz.visible = luz.visible = true; }
        if ((vigila -= dt) < 0) { vigila = 2; const a = convocada(); if (a && a.id !== suya) { suya = a.id; P0.p.pon(PELIS_DE(a.q)); } } P0.p.paso(dt, den ? 0.95 : 0.2); if (abre < 1 && P0.p.fase) { abre = Math.min(1, abre + dt / 5); corre(); }
        if ((mide -= dt) < 0) { mide = 0.09; mg.drawImage(P0.p.tex.image, 0, 0, 8, 6); const d = mg.getImageData(0, 0, 8, 6).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; meta = 0.04 + (s / (48 * 765)) * 0.6; } clar += (meta - clar) * Math.min(1, dt * 14); luz.material.color.setRGB(clar * 0.34 * abre, clar * 0.33 * abre, clar * 0.31 * abre); haz.material.color.setScalar((0.5 + clar) * abre); return true;
      },
      toca: toca(tocables), get proyector() { return P0.p; },
      suelta() { fin = true; dejaOir(1); if (P0.p) P0.p.suelta(); P0.p = null; for (const l of vivas) l.m.userData.suelta(); for (const m of [...telon, haz, luz]) m.userData.suelta(); tela.geometry.dispose(); tela.material.dispose(); },
    };
  },
});
// Junquillo dorado alrededor de un paño, centrado en (x, y)
function marcoPlano(c, x, y, z, w, h, ry = 0) { c.push(x, y, z, ry); for (const s of [-1, 1]) { c.box(ORO2, w, 0.035, 0.03, 0, s > 0 ? h / 2 - 0.035 : -h / 2, 0.01, { b: 0, g: 0 }); c.box(ORO2, 0.035, h, 0.03, s * (w / 2 - 0.018), -h / 2, 0.01, { b: 0, g: 1 }); } c.pop(); }
export { marcoPlano };
