// Lo que se coge con las manos: el libro, la taza, el pincel, la regadera… Se hace una vez cada cosa y la comparten todos.
// Medidas en metros. Las que se cogen por un mango van a lo largo de +y, con la mano en el origen; las demás, como se ven en la mesa.
import { Taller, M, mat, tela } from './casa-taller.js';
import { MUEBLES } from './casa-muebles4.js';
import { guitarra } from './casa-muebles2.js';

const PI = Math.PI, suave = (x) => x * x * (3 - 2 * x), B0 = { b: 0 }, ROJO = 0x7A2E24, LANA = 0xB7583F;
// Mimbre a lo ancho y el asa de lado a lado
const cesta = (t) => { const E = M.esparto, X = mat(0x9A7038, 'liso', 0.85); t.torno(E, [[0, -0.27], [0.1, -0.27], [0.112, -0.265], [0.15, -0.155], [0.142, -0.155], [0.105, -0.25], [0, -0.25]], 0, 0, 0, { seg: 22 }); for (let i = 0; i < 4; i++) t.aro(X, 0.119 + i * 0.0105, 0.0042, 0, -0.245 + i * 0.027, 0, { rx: PI / 2, n: 24, seg: 4 }); t.aro(X, 0.149, 0.0075, 0, -0.155, 0, { rx: PI / 2, n: 26, seg: 5 }); t.tubo(X, [[0, -0.16, -0.147], [0, -0.06, -0.125], [0, -0.005, 0], [0, -0.06, 0.125], [0, -0.16, 0.147]], 0.0075, { n: 16, seg: 6 }); };
const PALO = [0xD9A02C, 0xB8362C, 0x2F6FA8, 0x3E7A4C, 0xB8362C]; // oros, copas, espadas, bastos
const naipe = (t, i, y) => { t.box(M.papel, 0.058, 0.09, 0.0007, 0, y - 0.045, 0, B0); t.box(mat(0x8C2F39, 'liso', 0.6), 0.052, 0.084, 0.0004, 0, y - 0.042, 0.0005, B0); for (const [a, b] of [[-0.013, 0.02], [0.013, 0.02], [-0.013, -0.02], [0.013, -0.02], [0, 0]].slice(0, 2 + (i % 4))) t.box(mat(PALO[i], 'liso', 0.7), 0.011, 0.014, 0.0004, a, y + b - 0.007, -0.0006, B0); };
const HAZ = {
  // Abierto, con las hojas hacia arriba y el lomo a lo largo de z
  libro(t, C = ROJO) {
    for (const s of [-1, 1]) { t.push(s * 0.068, 0.012, 0, 0, 1, 0, s * 0.2); t.box(mat(C, 'liso', 0.6), 0.142, 0.004, 0.206, 0, -0.012, 0, B0); t.box(M.papel, 0.132, 0.013, 0.194, 0, -0.008, 0, B0); for (let i = 0; i < 11; i++) t.box(mat(0x6A6258, 'liso', 1), i % 5 === 4 ? 0.06 : 0.1, 0.0004, 0.0032, i % 5 === 4 ? -0.02 : 0, 0.0052, -0.078 + i * 0.0155, B0); t.pop(); }
    t.box(mat(C, 'liso', 0.6), 0.02, 0.004, 0.206, 0, -0.016, 0, B0);
  },
  libroV(t) { HAZ.libro(t, 0x2E5B46); }, libroA(t) { HAZ.libro(t, 0x2D4568); }, libroM(t) { HAZ.libro(t, 0x8A6A3A); },
  hoja(t) { t.box(M.papel, 0.13, 0.0012, 0.192, 0.066, 0, 0, B0); }, // la que se pasa; gira por el lomo
  cerrado(t) { t.box(M.papel, 0.13, 0.196, 0.022, 0.002, 0.002, 0, B0); for (const s of [-1, 1]) t.box(mat(ROJO, 'liso', 0.6), 0.14, 0.206, 0.003, 0, -0.003, s * 0.0125, B0); t.box(mat(ROJO, 'liso', 0.6), 0.004, 0.206, 0.028, -0.07, -0.003, 0, B0); t.box(M.oro, 0.0045, 0.06, 0.014, -0.0705, 0.1, 0, B0); },
  taza(t) { t.torno(M.loza, [[0.019, 0], [0.021, 0.004], [0.034, 0.03], [0.038, 0.058], [0.035, 0.058], [0.031, 0.03], [0, 0.012]], 0, 0, 0, { seg: 18 }); t.cil(mat(0x3A2114, 'liso', 0.1), 0.034, 0.034, 0.001, 0, 0.05, 0, { seg: 18, b: 0 }); t.aro(M.loza, 0.014, 0.0035, 0.045, 0.034, 0, { n: 12, seg: 5 }); t.aro(M.oro, 0.0365, 0.0009, 0, 0.0582, 0, { rx: PI / 2, n: 18, seg: 4 }); },
  platillo(t) { t.torno(M.loza, [[0.03, 0], [0.034, 0.004], [0.062, 0.012], [0.064, 0.015], [0.034, 0.009], [0, 0.008]], 0, 0, 0, { seg: 20 }); },
  pincel(t) { t.torno(M.pino, [[0.002, -0.06], [0.0045, 0.02], [0.0035, 0.15], [0.003, 0.16]], 0, 0, 0, { seg: 7 }); t.cil(M.plata, 0.0042, 0.0048, 0.024, 0, 0.158, 0, { seg: 7, b: 0 }); t.torno(mat(0x3F5E8C, 'tela', 0.9), [[0.0046, 0.182], [0.006, 0.192], [0, 0.212]], 0, 0, 0, { seg: 7 }); },
  paleta(t) { t.push(0, 0, 0, 0, 1, -PI / 2); t.tabla(M.castano, [[-0.15, 0], [-0.1, 0.1], [0.04, 0.12], [0.14, 0.05], [0.13, -0.04], [0.06, -0.05], [0.02, -0.1], [-0.08, -0.1]], 0.006, 0, 0, 0, { curva: 1, n: 36, b: 0.001 }); t.pop(); [[-0.11, 0.0, 0xC23B2E], [-0.09, -0.05, 0xE0A52E], [-0.05, -0.085, 0xF4F0E6], [0.0, -0.095, 0x3F6B8C], [0.05, -0.085, 0x4F7A45], [0.095, -0.05, 0x6B4630]].forEach(([x, z, c], i) => t.esf(mat(c, 'liso', 0.25), 0.014 + (i % 2) * 0.003, x, 0.003, z, { ay: 0.35, seg: 9, n: 4 })); },
  cuchara(t) { t.torno(M.pino, [[0.006, -0.09], [0.0075, -0.05], [0.006, 0.12], [0.0065, 0.2]], 0, 0, 0, { seg: 7 }); t.push(0, 0.225, 0); t.esf(M.pino, 0.024, 0, 0, 0, { ay: 1.35, seg: 10 }); t.pop(); },
  olla(t) { const e = mat(0x2F5C86, 'liso', 0.2); t.torno(e, [[0.1, 0], [0.112, 0.01], [0.114, 0.12], [0.118, 0.126], [0.11, 0.126], [0.106, 0.02], [0, 0.018]], 0, 0, 0, { seg: 24 }); t.cil(mat(0xB9552E, 'liso', 0.25), 0.107, 0.107, 0.002, 0, 0.085, 0, { seg: 24, b: 0 }); for (const s of [-1, 1]) t.aro(e, 0.022, 0.005, s * 0.128, 0.096, 0, { rx: PI / 2, n: 14, seg: 5 }); },
  regadera(t) { const v = mat(0x4E7F5C, 'liso', 0.35, 0.2); t.push(0, -0.2, 0); t.torno(v, [[0.075, 0], [0.08, 0.006], [0.078, 0.14], [0.05, 0.158], [0.046, 0.158], [0, 0.14]], 0, 0, 0, { seg: 22 }); t.tubo(v, [[0, 0.03, 0.07], [0, 0.08, 0.15], [0, 0.17, 0.235]], 0.013, { n: 12, seg: 8, r2: 0.009 }); t.push(0, 0.178, 0.243, 0, 1, 0.85); t.torno(v, [[0.009, -0.012], [0.03, 0.018], [0.031, 0.022], [0, 0.023]], 0, 0, 0, { seg: 14 }); t.pop(); t.tubo(v, [[0, 0.13, -0.07], [0, 0.19, -0.075], [0, 0.205, 0], [0, 0.15, 0.045]], 0.0075, { n: 16, seg: 7 }); t.pop(); },
  agua(t) { const a = mat(0xD5EAF0, 'liso', 0.08); for (let i = 0; i < 7; i++) { const g = (i / 7) * 6.28, x = i ? Math.cos(g) * 0.02 : 0, z = i ? Math.sin(g) * 0.02 : 0; for (let j = 0; j < 6; j++) t.push(x * (1 + j * 0.22), -0.02 - j * 0.066 - (i % 3) * 0.02, z * (1 + j * 0.22)).cil(a, 0.0016, 0.0022, 0.034, 0, 0, 0, { seg: 5, b: 0 }).pop(); } },
  cepillo(t) { t.torno(M.cerezo, [[0.006, -0.07], [0.0085, -0.03], [0.006, 0.05]], 0, 0, 0, { seg: 8 }); t.push(0, 0.1, 0); t.blando(M.cerezo, 0.055, 0.012, 0.11, 0, 0, 0, { e: 0.6, cen: 1, nu: 14, nv: 6, rx: PI / 2 }); t.box(mat(0x2B2320, 'tela', 1), 0.04, 0.085, 0.014, 0, -0.042, 0.012, B0); t.pop(); },
  pluma(t) { t.torno(M.negro, [[0.003, -0.05], [0.0055, 0.0], [0.005, 0.05], [0.003, 0.06]], 0, 0, 0, { seg: 8 }); t.torno(M.oro, [[0.0028, 0.06], [0, 0.082]], 0, 0, 0, { seg: 6 }); },
  papel(t) { t.box(M.papel, 0.2, 0.0012, 0.27, 0, 0, 0, B0); for (let i = 0; i < 9; i++) t.box(mat(0x2E3F66, 'liso', 1), i === 0 ? 0.07 : 0.15 - (i % 3) * 0.012, 0.0004, 0.0022, i === 0 ? -0.04 : -0.004, 0.0011, -0.105 + i * 0.017, B0); },
  plato(t) { t.torno(M.loza, [[0.05, 0], [0.055, 0.004], [0.1, 0.018], [0.102, 0.022], [0.06, 0.01], [0, 0.008]], 0, 0, 0, { seg: 26 }); t.aro(mat(0x2F5C86, 'liso', 0.2), 0.088, 0.0022, 0, 0.0185, 0, { rx: PI / 2, n: 26, seg: 4 }); },
  trapo(t) { t.blando(tela(0xE6D9BF), 0.1, 0.028, 0.075, 0, 0, 0, { e: 0.7, cen: 1, nu: 12, nv: 6 }); },
  escoba(t) { t.cil(M.pino, 0.011, 0.011, 1.18, 0, 0.16, 0, { seg: 8 }); t.torno(M.esparto, [[0.012, 0.34], [0.03, 0.3], [0.042, 0.22], [0.075, 0.02], [0.07, 0], [0, 0.005]], 0, 0, 0, { seg: 12 }); for (const y of [0.21, 0.25, 0.29]) t.aro(mat(0xA33B2B, 'tela', 0.9), 0.036 + (0.29 - y) * 0.13, 0.003, 0, y, 0, { rx: PI / 2, n: 14, seg: 4 }); },
  soga(t) { t.cil(M.cuerda, 0.008, 0.008, 1, 0, 0, 0, { seg: 6, b: 0 }); }, // de un metro: se estira
  pinza(t) { for (const s of [-1, 1]) t.box(M.pino, 0.005, 0.062, 0.012, s * 0.004, -0.031, 0, B0); },
  // Lo que llevan los vecinos. Los vasos, con el pie en y = 0
  cana(t) { t.torno(mat(0xE2A32A, 'liso', 0.12), [[0.021, 0], [0.024, 0.003], [0.03, 0.092], [0, 0.092]], 0, 0, 0, { seg: 16 }); t.torno(mat(0xFBF6E8, 'liso', 0.7), [[0.0303, 0.09], [0.0315, 0.108], [0.026, 0.113], [0, 0.111]], 0, 0, 0, { seg: 16 }); },
  vino(t) { t.torno(mat(0x4A1020, 'liso', 0.08), [[0.02, 0], [0.023, 0.003], [0.0285, 0.058], [0, 0.058]], 0, 0, 0, { seg: 16 }); t.torno(mat(0xDCE8EA, 'liso', 0.08), [[0.0286, 0.057], [0.031, 0.086], [0.0296, 0.086], [0.0275, 0.058]], 0, 0, 0, { seg: 16 }); },
  vaso(t) { t.torno(mat(0xDDEBEE, 'liso', 0.06), [[0.021, 0], [0.024, 0.003], [0.0315, 0.108], [0.0298, 0.108], [0.0225, 0.01], [0, 0.009]], 0, 0, 0, { seg: 16 }); },
  // Abierto, visto por quien lo lee desde -z; el lomo a lo largo de y
  periodico(t) {
    const P = mat(0xEDE8DB, 'liso', 0.95), T1 = mat(0x3A3836, 'liso', 1), G1 = mat(0x8C8A84, 'liso', 1), pega = (m, w, h, x, y, s) => t.box(m, w, h, 0.0008, x, y - h / 2, s * 0.0024, B0);
    for (const l of [-1, 1]) for (const [g, q] of [[0.2, 0], [0.235, 1]]) { t.push(0, 0, q * 0.004, l * g); t.box(P, 0.285, 0.4, 0.0022, l * 0.1425, -0.2, 0, B0);
      if (q === 0) { for (let c = 0; c < 3; c++) for (let i = 0; i < 13; i++) if (!(l < 0 && c < 2 && i > 1 && i < 7)) pega(G1, 0.07 - ((i * 7 + c) % 5 === 4 ? 0.03 : 0), 0.0045, l * 0.1425 + (c - 1) * 0.085, 0.135 - i * 0.0245, -1); pega(T1, 0.2, 0.014, l * 0.1425, 0.172, -1); if (l < 0) pega(mat(0x9A9A94, 'liso', 1), 0.155, 0.115, l * 0.1425 - 0.0425, 0.09, -1); }
      else { if (l > 0) pega(T1, 0.235, 0.03, 0.1425, 0.178, 1); pega(T1, 0.22, 0.012, l * 0.1425, l > 0 ? 0.13 : 0.172, 1); pega(mat(0x8E918C, 'liso', 1), 0.15, 0.105, l * 0.1425 + 0.035, 0.1, 1); for (let c = 0; c < 3; c++) for (let i = 0; i < 8; i++) pega(G1, 0.07, 0.0045, l * 0.1425 + (c - 1) * 0.085, -0.02 - i * 0.0205, 1); } t.pop(); }
  },
  // La cesta de mimbre: cuelga del asa, que está en el origen
  cesta(t) { cesta(t); t.torno(mat(0xC99150, 'liso', 0.7), [[0, 0], [0.03, 0.02], [0.034, 0.15], [0.018, 0.27], [0, 0.285]], 0.05, -0.27, 0.01, { seg: 9, rx: 0.35, rz: -0.55 }); for (const [x, z, c, r] of [[-0.075, 0.04, 0xC23B2E, 0.036], [-0.035, -0.045, 0xC23B2E, 0.034], [-0.09, -0.03, 0xE08A2C, 0.036]]) t.esf(mat(c, 'liso', 0.4), r, x, -0.2, z, { seg: 9 }); t.hojas(M.hoja || mat(0x4E7F3C, 'liso', 0.8), 7, 0.13, 0.05, 0.075, -0.2, -0.035, { rnd: () => 0.5, up: 1.1 }); },
  // Con las agujas, en +y
  aguja(t) { t.torno(mat(0xC8CCD0, 'liso', 0.2, 0.7), [[0.0032, -0.14], [0.0032, 0.14], [0, 0.16]], 0, 0, 0, { seg: 6 }); t.esf(mat(0xA33B2B, 'liso', 0.4), 0.0075, 0, -0.142, 0, { seg: 7, n: 4 }); },
  labor(t) { const L = tela(0x9A3F4C), R = tela(0xE7DCC4), n = 9; for (let i = 0; i < n; i++) { const y = -0.018 - i * 0.026, z = -0.035 * suave(Math.min(1, i / 5)) - Math.max(0, i - 5) * 0.012; t.blando(i % 4 === 2 ? R : L, 0.17 + 0.004 * (i % 2), 0.031, 0.015, 0, y, z, { e: 0.35, cen: 1, nu: 12, nv: 5, rx: i > 4 ? -0.42 : -0.12 }); } },
  ovillo(t) { const L = tela(0x9A3F4C); t.esf(L, 0.04, 0, 0, 0, { seg: 12 }); for (let i = 0; i < 7; i++) t.aro(L, 0.0398, 0.0022, 0, 0, 0, { rx: i * 0.9, ry: i * 0.6, n: 16, seg: 4 }); },
  // La carpeta del coro, abierta y tumbada, con el lomo a lo largo de z
  carpeta(t) { const N = mat(0x1B1D22, 'liso', 0.5), T1 = mat(0x2A2A2C, 'liso', 1); for (const s of [-1, 1]) { t.push(s * 0.112, 0.012, 0, 0, 1, 0, s * 0.12); t.box(N, 0.224, 0.004, 0.31, 0, -0.004, 0, B0); t.box(M.papel, 0.206, 0.003, 0.29, 0, 0, 0, B0); for (let k = 0; k < 6; k++) { const z = -0.115 + k * 0.044; for (let i = 0; i < 5; i++) t.box(T1, 0.17, 0.0005, 0.0007, 0, 0.002, z + i * 0.0042, B0); for (let i = 0; i < 6; i++) { const x = -0.07 + i * 0.027, u = ((i * 5 + k * 3 + (s > 0 ? 2 : 0)) % 5) * 0.0042; t.box(T1, 0.0055, 0.0007, 0.0042, x, 0.002, z + u, B0); t.box(T1, 0.0009, 0.0007, 0.014, x + 0.0024, 0.002, z + u - 0.007, B0); } } t.pop(); } },
  masa(t) { t.blando(mat(0xEBDDBE, 'liso', 0.9), 0.24, 0.085, 0.2, 0, 0, 0, { e: 0.95, nu: 18, nv: 8 }); },
  azulejo(t) { const B = mat(0xF4F2EA, 'liso', 0.12), A = mat(0x2B4E92, 'liso', 0.15), O = mat(0xD9972B, 'liso', 0.15), V = mat(0x3E7A4C, 'liso', 0.15), k = (m, w, d, x, z, r = 0) => t.box(m, w, 0.0008, d, x, 0.0122, z, { b: 0, ry: r }); t.box(B, 0.15, 0.012, 0.15, 0, 0, 0, { b: 0.002 }); for (const s of [-1, 1]) { k(A, 0.138, 0.005, 0, s * 0.066); k(A, 0.005, 0.138, s * 0.066, 0); } for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k(i % 2 ? O : A, 0.026, 0.013, Math.cos(a) * 0.026, -Math.sin(a) * 0.026, a); } for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; k(V, 0.022, 0.01, Math.cos(a) * 0.07, -Math.sin(a) * 0.07, a); } },
  // Las cartas en abanico, vistas por quien las lleva desde -z, y una suelta
  abanico(t) { for (let i = 0; i < 5; i++) { t.push(0, -0.02, i * 0.0011, 0, 1, 0, (2 - i) * 0.2); naipe(t, i, 0.055); t.pop(); } },
  ficha(t) { t.box(mat(0xF6F2E6, 'liso', 0.3), 0.024, 0.01, 0.048, 0, -0.005, 0, { b: 0.0015 }); }, // de dominó
  naipe(t) { t.push(0, 0, 0, 0, 1, PI / 2); naipe(t, 1, 0); t.pop(); },
  banqueta(t) { MUEBLES.banqueta(t, 'pino'); },
  guitarra(t) { guitarra(t); }, // de la culata (y = 0) al clavijero (y = 1,1), con la tapa hacia +z
  // Una manta echada sobre alguien tumbado, vista como si estuviera de pie: de los pies (y = 0) al pecho (y = 1,06). La espalda queda en z = -0,1
  manta(t) {
    const nx = 22, ny = 20, q = (i, j) => { // a lo ancho, un lomo sobre el cuerpo y lo demás caído en el colchón; a lo largo, sube en los pies, baja en las piernas y vuelve a subir en la barriga
      const u = i / ny, v = (j / nx) * 2 - 1, y = -0.12 + u * 1.18, x = v * 0.38, pies = Math.exp(-(((u - 0.1) / 0.09) ** 2)), al = 0.165 + 0.105 * pies + 0.045 * suave(Math.min(1, Math.max(0, (u - 0.35) / 0.4))), ca = 0.225 + 0.03 * Math.sin(u * PI), k = Math.min(1, Math.abs(x) / (ca + 0.1)), b = Math.cos((k * PI) / 2) ** 0.55, pl = Math.sin(y * 21 + x * 9) * 0.004 + Math.sin(x * 26 + y * 5) * 0.004;
      return [x, y, -0.092 + (al + 0.092) * b * Math.min(1, (u + 0.012) / 0.05) + pl * (0.3 + b)]; };
    const nor = (i, j) => { const a = q(Math.max(0, i - 1), j), b = q(Math.min(ny, i + 1), j), c = q(i, Math.max(0, j - 1)), d = q(i, Math.min(nx, j + 1)), u = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w) || 1; return w.map((k) => k / l); };
    const parte = (i0, i1, m) => { const P = [], N = []; for (let i = i0; i < i1; i++) for (let j = 0; j < nx; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) { P.push(...q(a, b)); N.push(...nor(a, b)); } t.add(m, P, N, null, { xy: true }); };
    const L = tela(LANA), R = tela(0xE9D9B6); parte(0, 3, L); parte(3, 4, R); parte(4, 15, L); parte(15, 16, R); parte(16, 18, L); parte(18, ny, M.sabana);
  },
};
const G = new Map();
// La geometría de una cosa. No se tira nunca: son pocas y pesan poco
export function enser(n) { let g = G.get(n); if (!g) { const t = new Taller(); HAZ[n](t); g = t.build(); G.set(n, g); } return g; }
// Las de otros sitios: lo que se vende en las tiendas (js/visitas/genero.js)
export const mas = (o) => Object.assign(HAZ, o);
export const ENSERES = Object.keys(HAZ);
