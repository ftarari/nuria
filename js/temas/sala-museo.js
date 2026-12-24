// El museo por dentro: tres salas con los cuadros de la exposición de la semana, a su tamaño de verdad (js/temas/cartelera.js). Al tocar uno, se ve de cerca (visor.js).
// Las imágenes se piden al entrar, de tres en tres y empezando por el cuadro principal; mientras llegan, o si no hay conexión, en el marco está escrito qué cuadro es.
import * as THREE from '../lib/three.min.js';
import { mat, madera, M } from '../casa-taller.js';
import { SITIOS } from '../visitas/sitios.js';
import { rect } from '../visitas/obra.js';
import { ORO, ORO2 } from '../visitas/cosas.js';
import { OFICIOS } from '../visitas/gente.js';
import { VOCES } from '../visitas/voces.js';
import { DIBUJOS, pincel } from '../visitas/laminas.js';
import { C } from '../content.js';
import { carga } from '../laminas.js';
import { dejaOir } from '../ambiente-volumen.js';
import { hoy } from './programa.js';
import { CABE, aTamano } from './cartelera.js';
import { cartelExpo } from './carteles.js';
import { abreVisor } from './visor.js';
import { IZQ, DER, ATRAS, GRANA, CAOBA, NEGRO, HUESO, veces, cordon, marco, lienzo, toca } from './piezas.js';

const BASE = 0.5, Z0 = -6.2, Z1 = 1.0, XC = 2.7, XF = 8.1, PZ = -2.05, HC = 5.9, HL = 5.0, NOGAL = madera(0x5A3822, 0.45), TERCIO = mat(0x3E5A4C, 'tela', 0.95), BLANCO = mat(0xEFE9DC, 'estuco', 0.95), CLARABOYA = mat(0xFFF8E8, 'liso', 1, 0, 0.95), HIERRO = mat(0x2B2B2E, 'liso', 0.5, 0.4), YESO = mat(0xF4EDDF, 'liso', 0.7), ESPIGA = mat(0xC98F58, 'espiga', 0.4), LOSETA = mat(0xE2D8C2, 'losa', 0.4);
// El color de las paredes, el que mejor sienta a cada exposición
const PARED = { velazquez: 0x7E2D30, venecia: 0x33594C, sevilla: 0x7A4530, renacimiento: 0x33506E, goya: 0x55624A, florencia: 0x3F6070, luz: 0xD8CBB0, caravaggio: 0x5C2027, greco: 0x434A63, primitivos: 0x732C33 };
Object.assign(OFICIOS, {
  vigilante: { h: 1, ropa: [['traje_chaq', 0x26324A, 0xD9AE57], ['traje_pant', 0x26324A], ['zapato', 0x1E1A18]] }, conserje: { h: 0, ropa: [['blusa_f', 0xF1EEE6, 0xF1EEE6], ['rebeca', 0x2F5E46], ['falda_midi', 0x33343C], ['mocasin', 0x1E1A18]] },
  copista: { h: 0, ropa: [['blusa_f', 0xDCE6EC, 0xDCE6EC], ['traje_pant', 0x4A4438], ['delantal', 0xCDBB95, 0xCDBB95], ['mocasin', 0x1E1A18]] },
});
// La cartela de cada cuadro: título, autor y medidas
DIBUJOS.cartela = (g, w, h, o) => { g.fillStyle = '#FAF7EF'; g.fillRect(0, 0, w, h); const { letras } = pincel, x = w * 0.07, a = { al: 'left', ancho: w * 0.86 }; letras(g, o.titulo, x, h * 0.24, h * 0.21, 0x1E2A38, { ...a, peso: 700 }); letras(g, o.de, x, h * 0.52, h * 0.15, 0x3E444C, { ...a, fuente: 'Figtree,sans-serif', peso: 500 }); letras(g, o.mide, x, h * 0.76, h * 0.13, 0x77705F, { ...a, fuente: 'Figtree,sans-serif', peso: 400 }); };
// El texto grande de la entrada
DIBUJOS.presenta = (g, w, h, o) => {
  const { css, letras } = pincel; g.fillStyle = css(o.fondo); g.fillRect(0, 0, w, h); letras(g, 'EXPOSICIÓN', w * 0.06, h * 0.1, h * 0.05, o.tinta2, { al: 'left', fuente: 'Figtree,sans-serif', peso: 700 });
  const parte = (txt, px, peso, fuente) => { g.font = `${peso} ${px}px ${fuente}`; const L = ['']; for (const p of txt.split(' ')) { const s = L[L.length - 1], n = s ? s + ' ' + p : p; if (g.measureText(n).width > w * 0.88 && s) L.push(p); else L[L.length - 1] = n; } return L; };
  let y = h * 0.25; for (const s of parte(o.titulo, h * 0.13, 700, 'Fraunces,Georgia,serif')) { letras(g, s, w * 0.06, y, h * 0.13, o.tinta, { al: 'left', peso: 700 }); y += h * 0.145; } y += h * 0.02; for (const s of parte(o.texto, h * 0.062, 400, 'Figtree,sans-serif')) { letras(g, s, w * 0.06, y, h * 0.062, o.tinta, { al: 'left', fuente: 'Figtree,sans-serif', peso: 400 }); y += h * 0.085; }
};

// Las paredes donde se cuelga: su centro, hacia dónde miran, lo que miden y hasta qué alto cabe
const MUROS = [['cb', 0, Z0, 0, 5.4, HC], ['cl', -XC, -4.55, IZQ, 3.3, HC], ['cr', XC, -4.55, DER, 3.3, HC], ...[-1, 1].flatMap((s) => [[`f${s}`, s * 5.5, Z0, 0, 5.2, HL], [`l${s}`, s * XF, -2.6, s < 0 ? IZQ : DER, 7.2, HL], [`p${s}`, s * 2.9, -4.55, s < 0 ? DER : IZQ, 3.3, HL], [`q${s}`, s * 2.9, 0, s < 0 ? DER : IZQ, 1.9, HL]])].map(([id, x, z, giro, L, H]) => ({ id, x, z, giro, L, H, q: [] }));
const HUECO = 0.62; // lo que se deja, como poco, entre un cuadro y el siguiente: ahí va la cartela
export function reparte(cuadros) {
  const W = MUROS.map((m) => ({ ...m, q: [], libre: m.L - 0.35 })), L = cuadros.map((q, n) => { const s = Math.min(1, CABE.w / q.w, CABE.h / q.h); return { ...q, n, W: q.w * s, H: q.h * s }; }), cabe = (m, q) => m.libre >= q.W + HUECO && q.H + 0.95 <= m.H - 0.1, mete = (m, q) => { m.q.push(q); m.libre -= q.W + HUECO; };
  const [p, ...r] = L; if (p) mete(cabe(W[0], p) ? W[0] : W.find((m) => cabe(m, p)) || W[0], p); r.sort((a, b) => b.W - a.W); if (!W[0].q.length && r.length) { const i = r.findIndex((q) => cabe(W[0], q)); if (i >= 0) mete(W[0], r.splice(i, 1)[0]); }
  for (const q of r) { const m = W.filter((x) => x.id !== 'cb' && cabe(x, q)).sort((a, b) => b.libre / b.L - b.q.length * 0.05 - (a.libre / a.L - a.q.length * 0.05))[0]; if (m) mete(m, q); }
  // En cada pared, el más grande en el centro y los demás a los lados
  const S = []; for (const m of W) { const o = []; m.q.forEach((q, i) => (i % 2 ? o.push(q) : o.unshift(q))); const g = (m.L - o.reduce((s, q) => s + q.W, 0)) / (o.length + 1); let u = -m.L / 2; for (const q of o) { u += g + q.W / 2; const nx = Math.sin(m.giro), nz = Math.cos(m.giro), y = Math.max(1.62, Math.min(0.72 + q.H / 2, m.H - 0.92 - q.H / 2)); S.push({ q, m, y, giro: m.giro, nx, nz, x: m.x + u * nz, z: m.z - u * nx, hueco: g }); u += q.W / 2; } } return S;
}
const banco = (c) => { c.box(NOGAL, 0.62, 0.1, 2.0, 0, 0.3, 0, { b: 0.012 }); for (const z of [-0.8, 0.8]) for (const x of [-0.22, 0.22]) c.cil(NOGAL, 0.035, 0.022, 0.3, x, 0, z, { seg: 10, b: 0 }); c.blando(TERCIO, 0.64, 0.15, 2.02, 0, 0.39, 0, { e: 0.25, nu: 8, nv: 20 }); veces(5, (i) => { for (const x of [-0.14, 0.14]) c.esf(ORO2, 0.012, x, 0.535, -0.76 + i * 0.38, { n: 3, seg: 6 }); }); };
const urna = (c) => c.torno(YESO, [[0, 0], [0.13, 0], [0.13, 0.03], [0.05, 0.08], [0.06, 0.13], [0.2, 0.3], [0.24, 0.46], [0.19, 0.58], [0.12, 0.64], [0.16, 0.7], [0.15, 0.72], [0, 0.69]], 0, 0, 0, { seg: 20 });

SITIOS.museo = () => {
  const e = hoy('expo'), muro = mat(PARED[e.id] || 0x7E2D30, 'tela', 0.97), claro = e.id === 'luz' ? 0.52 : 0.4, techo = { techo: 'moldura', mTecho: BLANCO, pared: muro, zoc: [NOGAL, 0.32], filo: ORO2 };
  return {
    base: BASE, foco: [0, -5], llega: 1.2, titulo: 'En el museo', no: (h) => h.tipo !== 'puerta' && h.n[1] < 0.5,
    salas: [
      { id: 'centro', titulo: 'En el museo', P: rect(-XC, XC, Z0, Z1), h: HC, suelo: LOSETA, claro, ...techo }, ...[-1, 1].map((s) => ({ id: s < 0 ? 'izquierda' : 'derecha', titulo: s < 0 ? 'Museo, sala 1' : 'Museo, sala 2', P: s < 0 ? rect(-XF, -2.9, Z0, Z1) : rect(2.9, XF, Z0, Z1), h: HL, suelo: ESPIGA, claro, ...techo })),
    ],
    pasos: [-1, 1].map((s) => ({ a: 'centro', b: s < 0 ? 'izquierda' : 'derecha', x: s * 2.8, z: PZ, n: [s, 0], ancho: 1.7, alto: 3.0, cerco: ORO2, mat: YESO, suelo: LOSETA })),
    monta(k) {
      const vivas = [], tocables = [], cola = [], S = reparte(e.cuadros.filter((q) => C.byId(q.id))), abre = (n) => abreVisor({ que: 'expo', expo: e, n }); let fin = false;
      // ---------- Los cuadros ----------
      const tinta = ['#4A2A26', '#28402F', '#2E3A4C', '#4A3B24'];
      S.sort((a, b) => a.q.n - b.q.n).forEach((s) => {
        const { q } = s, it = C.byId(q.id), g = Math.max(0.075, Math.min(0.2, 0.06 + 0.035 * Math.max(q.W, q.H))), px = Math.round(Math.min(k.q >= 4 ? 960 : 640, Math.max(256, 300 * Math.max(q.W, q.H))) * Math.min(1, q.W / q.H)), Y = BASE + s.y, l = lienzo(k, { w: q.W, h: q.H, px, x: s.x + s.nx * 0.034, y: Y, z: s.z + s.nz * 0.034, giro: s.giro, brillo: 0.95 }); vivas.push(l);
        l.pinta((c, w, h) => { c.fillStyle = tinta[q.n % 4]; c.fillRect(0, 0, w, h); const a = Math.min(h * 0.13, w * 0.1); pincel.letras(c, it.label, w / 2, h * 0.45, a, 0xE9D9B0, { ancho: w * 0.84 }); pincel.letras(c, it.attrs?.autor || it.group || '', w / 2, h * 0.45 + a * 1.4, a * 0.6, 0xC9B98F, { ancho: w * 0.8, peso: 400 }); });
        cola.push(() => carga([it.img, it.orig], 20000).then((im) => { if (!fin) l.pinta((c, w, h) => cubre(c, im, w, h)); }, () => {}));
        const oscuro = (q.n * 7) % 5 === 3; k.pon((c) => { marco(c, q.W, q.H, g, oscuro ? NOGAL : ORO, oscuro ? NEGRO : ORO2); if (oscuro) { for (const t of [-1, 1]) { c.box(ORO, q.W, 0.02, 0.07, 0, t > 0 ? q.H / 2 : -q.H / 2 - 0.02, 0.035, { b: 0 }); c.box(ORO, 0.02, q.H + 0.04, 0.07, t * (q.W / 2 + 0.01), -q.H / 2 - 0.02, 0.035, { b: 0 }); } } }, s.x, s.z, s.giro, { y: s.y, libre: 1 });
        const u = q.W / 2 + g + 0.2, lado = Math.min(u, q.W / 2 + s.hueco / 2 + 0.02); k.lam('cartela', 0.3, 0.17, s.x + s.nz * lado + s.nx * 0.012, 1.18, s.z - s.nx * lado + s.nz * 0.012, s.giro, { titulo: it.label, de: it.caption || '', mide: `${Math.round(q.h * 100)} × ${Math.round(q.w * 100)} cm` }, { marco: 0, det: 5 });
        tocables.push({ sitio: l.sitio, hace: () => abre(e.cuadros.filter((x) => C.byId(x.id)).indexOf(e.cuadros[q.n]) < 0 ? 0 : q.n) });
        // El foco que lo alumbra, en su carril, y el sitio desde donde se mira
        const d = 1.25, fx = s.x + s.nx * d, fz = s.z + s.nz * d, H = s.m.H; k.luz(s.x + s.nx * 0.85, Math.min(H - 0.7, s.y + q.H / 2 + 0.25), s.z + s.nz * 0.85, 0.42 + Math.min(0.5, q.W * 0.12)); k.pon((c) => { c.cil(HIERRO, 0.012, 0.012, 0.16, 0, -0.42, 0, { seg: 6, b: 0 }); c.push(0, -0.44, 0, 0, 1, -0.7); c.cil(HIERRO, 0.055, 0.045, 0.17, 0, -0.1, 0, { seg: 12, b: 0 }); c.cil(CLARABOYA, 0.048, 0.048, 0.006, 0, -0.106, 0, { seg: 12, b: 0 }); c.pop(); }, fx, fz, s.giro + PI2, { y: H, libre: 1 });
        const m = Math.min(2.6, 1.35 + q.H * 0.35); k.mira({ x: s.x + s.nx * m, z: s.z + s.nz * m, giro: s.giro + ATRAS });
      });
      // El charco de luz de cada foco en la pared
      const luz = charcos(k, S, new THREE.Color(muro.c).lerp(new THREE.Color(0xFFE7BE), 0.35), claro > 0.45 ? 0.16 : 0.42);
      // Friso de escayola, arriba del todo, y carriles de los focos
      for (const [x, z, g, L, H] of FRISO) k.pon((c) => { c.box(YESO, L, 0.42, 0.03, 0, -0.62, 0.015, { b: 0 }); c.box(YESO, L, 0.05, 0.09, 0, -0.66, 0.045, { b: 0.012 }); c.box(ORO2, L, 0.018, 0.04, 0, -0.685, 0.02, { b: 0 }); const n = Math.round(L / 0.65); veces(n, (i) => { const u = -L / 2 + ((i + 0.5) * L) / n; if (i % 2) c.torno(YESO, [[0, 0], [0.13, 0], [0.12, 0.02], [0.07, 0.015], [0.05, 0.035], [0, 0.04]], u, -0.4, 0.03, { seg: 14, rx: PI2 }); else for (const q of [-0.09, 0, 0.09]) c.box(YESO, 0.05, 0.3, 0.03, u + q, -0.55, 0.035, { b: 0.008 }); }); }, x, z, g, { y: H, libre: 1 });
      for (const m of MUROS) if (S.some((s) => s.m.id === m.id)) k.pon((c) => c.box(HIERRO, m.L - 0.5, 0.035, 0.04, 0, -0.27, 0, { b: 0 }), m.x + Math.sin(m.giro) * 1.25, m.z + Math.cos(m.giro) * 1.25, m.giro, { y: m.H, libre: 1 });

      // ---------- Los techos: claraboyas ----------
      const luces = (x, H, w, d, f) => { k.pon((c) => { c.box(CLARABOYA, w, 0.02, d, 0, -0.03, 0, { b: 0 }); for (const s of [-1, 1]) { c.box(YESO, w + 0.36, 0.14, 0.18, 0, -0.14, s * (d / 2 + 0.09), { b: 0.02 }); c.box(YESO, 0.18, 0.14, d, s * (w / 2 + 0.09), -0.14, 0, { b: 0.02 }); } const nx = Math.round(w / 0.62), nz = Math.round(d / 0.62); veces(nx - 1, (i) => c.box(HIERRO, 0.03, 0.05, d, -w / 2 + ((i + 1) * w) / nx, -0.075, 0, { b: 0 })); veces(nz - 1, (i) => c.box(HIERRO, w, 0.05, 0.03, 0, -0.075, -d / 2 + ((i + 1) * d) / nz, { b: 0 })); }, x, -2.6, 0, { y: H, libre: 1 }); for (const z of [-4.2, -1]) k.luz(x, H - 0.6, z, f); };
      luces(0, HC, 2.6, 4.4, 1.5); for (const s of [-1, 1]) luces(s * 5.5, HL, 2.5, 4.4, 1.25);

      // ---------- La entrada ----------
      const claroMuro = e.id === 'luz', tx = { titulo: e.titulo, texto: `${e.texto} ${aTamano(e)}`, fondo: PARED[e.id] || 0x7E2D30, tinta: claroMuro ? 0x1E2A38 : 0xFBF1DC, tinta2: claroMuro ? 0x7B4A1E : 0xE3BE6E };
      k.lam('presenta', 1.7, 1.45, -XC + 0.012, 1.75, -0.05, IZQ, tx, { marco: 0, det: 2.6 }); tocables.push({ sitio: { x: -XC, y: BASE + 1.75, z: -0.05, giro: IZQ, w: 1.7, h: 1.45 }, hace: () => abre(0) });
      k.pon((c) => { c.box(NOGAL, 1.7, 0.94, 0.5, 0, 0, 0, { b: 0.01 }); veces(3, (i) => { c.box(madera(0x6B4630, 0.4), 0.48, 0.66, 0.02, -0.55 + i * 0.55, 0.16, 0.25, { b: 0.008 }); }); c.box(M.marmol, 1.8, 0.04, 0.62, 0, 0.94, 0, { b: 0.01 }); c.box(ORO, 1.7, 0.02, 0.012, 0, 0.88, 0.256, { b: 0 }); veces(3, (i) => c.box(mat([0x7E2D30, 0x33594C, 0x33506E][i], 'liso', 0.6), 0.2, 0.035, 0.27, 0.58, 0.98 + i * 0.036, 0.02 + i * 0.01, { ry: 0.15 * (i - 1), b: 0.004 })); veces(3, (i) => c.box(HUESO, 0.1, 0.03, 0.2, -0.66 + i * 0.13, 0.98, 0.12, { b: 0 })); c.torno(ORO, [[0, 0], [0.05, 0], [0.05, 0.015], [0.04, 0.045], [0.012, 0.055], [0.012, 0.07], [0, 0.075]], 0.2, 0.98, 0.16, { seg: 14 }); c.push(-0.12, 0.98, -0.04, 0.1); c.box(HUESO, 0.36, 0.02, 0.25, 0, 0, 0, { b: 0.004 }); c.box(NEGRO, 0.004, 0.022, 0.25, 0, 0, 0, { b: 0 }); c.cil(NEGRO, 0.005, 0.005, 0.15, 0.06, 0.028, 0.02, { rz: -PI2, ry: 0.5, seg: 6, b: 0 }); c.pop(); }, 1.5, -0.02, DER, {});
      k.lam('rotulo', 0.9, 0.17, 1.5 - 0.264, 0.62, -0.02, DER, { txt: 'INFORMACIÓN', fondo: 0x2F5E46 }, { marco: 0, det: 2.4 }); k.gente({ papel: 'conserje', x: 2.22, z: -0.02, giro: DER, hace: 'atiende', dice: 'conserje' });
      const afiche = lienzo(k, { w: 0.86, h: 1.29, px: 384, x: XC - 0.03, y: BASE + 1.98, z: 0.02, giro: DER }); vivas.push(afiche); afiche.pinta((c, w, h) => cartelExpo(c, w, h, e, null)); const uno = S.length && C.byId(S[0].q.id); if (uno) cola.splice(1, 0, () => carga([uno.img, uno.orig], 20000).then((im) => { if (!fin) afiche.pinta((c, w, h) => cartelExpo(c, w, h, e, im)); }, () => {})); k.pon((c) => marco(c, 0.86, 1.29, 0.05, NOGAL, NOGAL), XC, 0.02, DER, { y: 1.98, libre: 1 }); tocables.push({ sitio: afiche.sitio, hace: () => abre(0) });
      // Postales, folletos y el paragüero, a los lados de la puerta
      k.pon((c) => { c.box(NOGAL, 1.0, 1.16, 0.04, 0, 1.12, 0.02, { b: 0.01 }); veces(3, (i) => c.box(ORO2, 0.94, 0.02, 0.06, 0, 1.2 + i * 0.34, 0.06, { b: 0 })); }, 1.78, Z1, ATRAS, { libre: 1 }); veces(12, (i) => k.lam(i % 4 === 1 ? 'vidriera' : 'lienzo', 0.17, 0.23, 1.78 - 0.33 + (i % 4) * 0.22, 1.345 + Math.floor(i / 4) * 0.34, Z1 - 0.07, ATRAS, { k: i * 5 + 1 }, { marco: 0, det: 1.5 })); k.lam('rotulo', 0.7, 0.13, 1.78, 2.37, Z1 - 0.02, ATRAS, { txt: 'POSTALES', fondo: 0x7B2430 }, { marco: 0, det: 2 });
      k.pon((c) => { c.torno(ORO2, [[0, 0], [0.15, 0], [0.17, 0.52], [0.18, 0.54], [0.15, 0.53], [0.13, 0.03], [0, 0.03]], 0, 0, 0, { seg: 16 }); veces(3, (i) => { const a = i * 2.1; c.push(Math.cos(a) * 0.07, 0.04, Math.sin(a) * 0.07, a, 1, 0.13); c.cil(mat([0x26324A, 0x7B2430, 0x2F5E46][i], 'tela', 0.9), 0.012, 0.045, 0.62, 0, 0, 0, { seg: 8, b: 0 }); c.tubo(NOGAL, [[0, 0.62, 0], [0, 0.78, 0], [0.04, 0.83, 0], [0.08, 0.78, 0]], 0.012, { n: 8, seg: 6 }); c.pop(); }); }, -1.3, 0.72, 0, {}); k.lam('papel', 0.5, 0.7, -1.95, 1.7, Z1 - 0.015, ATRAS, { txt: ['MUSEO', 'Entrada libre', 'Sin tocar los cuadros,', 'por favor'], filo: 0x7B2430 }, { det: 2 });
      k.pon('estera', 0, 0.2, 0, { w: 1.5, d: 1.1, libre: 1 }); for (const s of [-1, 1]) { k.pon((c) => { c.box(LOSETA, 0.46, 0.07, 0.46, 0, 0, 0, { b: 0.01 }); c.box(LOSETA, 0.38, 0.82, 0.38, 0, 0.07, 0, { b: 0.01 }); c.box(LOSETA, 0.46, 0.06, 0.46, 0, 0.89, 0, { b: 0.012 }); c.push(0, 0.95, 0); urna(c); c.pop(); c.hojas(M.hoja2, 16, 0.5, 0.05, 0, 1.6, 0, { up: 1.3 }); }, s * 2.36, -3.22 + 0.0, 0, {}); }
      if (S[0]) k.pon((c) => cordon(c, [-1.95, -0.65, 0.65, 1.95].map((x) => [x, 0])), 0, Z0 + 1.15, 0, {});

      // ---------- Las salas de los lados ----------
      for (const s of [-1, 1]) {
        const x = s * 5.5; k.pon(banco, x, -2.5, 0, {}); for (const z of [-3.1, -2.5, -1.9]) k.asiento({ x: x + s * 0.12, z, y: 0.53, giro: s < 0 ? DER : IZQ }); k.pon('kentia', s * 7.65, 0.55, 0, {}); k.pon('kentia', s * 3.35, Z0 + 0.45, 0, { s: 0.9 });
        k.pon((c) => { veces(9, (i) => c.box(YESO, 0.075, 0.66, 0.11, -0.4 + i * 0.1, 0.1, 0.1, { b: 0.02 })); c.box(YESO, 0.95, 0.03, 0.05, 0, 0.14, 0.1, { b: 0 }); }, s * 5.6, Z1, ATRAS, {}); k.lam('rotulo', 0.5, 0.17, s * 2.9 + s * 0.012, 3.32, PZ, s < 0 ? DER : IZQ, { txt: 'SALIDA', fondo: 0x1F7A4C, filo: 0, fuente: 'Figtree,sans-serif', peso: 700 }, { luz: 1, marco: 0, det: 2 });
        k.lam('rotulo', 0.62, 0.24, s * XC - s * 0.012, 3.34, PZ, s < 0 ? IZQ : DER, { txt: s < 0 ? 'SALA 1' : 'SALA 2', fondo: 0x24303C }, { marco: 0, det: 2 });
        k.pon((c) => { c.torno(mat(0xB3262B, 'liso', 0.3), [[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.42], [0.04, 0.5], [0, 0.5]], 0, 0.5, 0.1, { seg: 14 }); c.cil(HIERRO, 0.02, 0.02, 0.08, 0, 1.0, 0.1, { seg: 8, b: 0 }); c.box(HIERRO, 0.1, 0.02, 0.03, 0.03, 1.07, 0.1, { b: 0 }); }, s * 2.9, -3.12, s < 0 ? DER : IZQ, { libre: 1 });
      }
      // La copista, con su caballete delante de un cuadro mediano
      const cop = S.filter((s) => /^[lf]/.test(s.m.id) && s.q.H < 2.6 && s.q.H > 0.75).sort((a, b) => Math.abs(a.q.H - 1.3) - Math.abs(b.q.H - 1.3))[0]; if (cop) {
        const it = C.byId(cop.q.id), f = Math.min(1, 0.85 / cop.q.H, 0.9 / cop.q.W), w = cop.q.W * f, h = cop.q.H * f, t = 1.35, dx = cop.nz * 0.72, dz = -cop.nx * 0.72, gx = cop.x + cop.nx * t + dx, gz = cop.z + cop.nz * t + dz, vu = cop.giro + 0.42; k.pon((c) => { for (const u of [-1, 1]) { c.push(u * 0.3, 0, 0.05, 0, 1, -0.12); c.box(NOGAL, 0.04, 1.85, 0.025, 0, 0, 0, { rz: u * 0.13, b: 0 }); c.pop(); } c.push(0, 0, -0.62, 0, 1, 0.3); c.box(NOGAL, 0.035, 1.75, 0.025, 0, 0, 0, { b: 0 }); c.pop(); c.box(NOGAL, 0.78, 0.05, 0.1, 0, 0.86, 0.02, { b: 0.006 }); c.box(HUESO, w + 0.03, h + 0.03, 0.025, 0, 0.905, -0.02, { b: 0 }); }, gx, gz, vu, {});
        const l = lienzo(k, { w, h, px: 320, x: gx, y: BASE + 0.92 + h / 2, z: gz, giro: vu }); vivas.push(l); const copia = (im) => l.pinta((c, a, b) => { c.fillStyle = '#EFE6D2'; c.fillRect(0, 0, a, b); if (!im) return; c.globalAlpha = 0.28; cubre(c, im, a, b); c.globalAlpha = 1; c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(a, 0); veces(9, (i) => c.lineTo(a * (1 - i / 8), b * (0.52 + 0.1 * Math.sin(i * 2.3) + 0.05 * (i % 2)))); c.closePath(); c.clip(); c.globalAlpha = 0.92; cubre(c, im, a, b); c.restore(); }); copia(null); l.m.position.x += Math.sin(vu) * 0.012; l.m.position.z += Math.cos(vu) * 0.012; cola.push(() => carga([it.img, it.orig], 20000).then((im) => { if (!fin) copia(im); }, () => {}));
        k.gente({ papel: 'copista', x: gx + Math.sin(vu) * 0.72, z: gz + Math.cos(vu) * 0.72, giro: vu + ATRAS, hace: 'de pie', fijo: 1, dice: 'copista' }); k.pon((c) => { c.box(NOGAL, 0.42, 0.04, 0.3, 0, 0.52, 0, { b: 0.006 }); for (const x of [-0.18, 0.18]) for (const z of [-0.12, 0.12]) c.box(NOGAL, 0.025, 0.52, 0.025, x, 0, z, { b: 0 }); veces(7, (i) => c.esf(mat([0xC23A34, 0xE0B03C, 0x2B62A8, 0x2F7A56, 0xF4F0E4, 0x5A3822, 0x1E1A18][i], 'liso', 0.4), 0.022, -0.14 + (i % 4) * 0.08, 0.565, -0.06 + Math.floor(i / 4) * 0.1, { n: 3, seg: 7 })); c.cil(YESO, 0.035, 0.04, 0.1, 0.15, 0.56, 0.08, { seg: 10 }); veces(4, (i) => c.cil(NOGAL, 0.004, 0.004, 0.2, 0.15 + (i % 2) * 0.02 - 0.01, 0.58, 0.07 + Math.floor(i / 2) * 0.02, { rz: 0.12 * (i - 1.5), seg: 5, b: 0 })); }, gx + Math.sin(vu) * 0.5 + Math.cos(vu) * 0.62, gz + Math.cos(vu) * 0.5 - Math.sin(vu) * 0.62, vu, {});
      }
      // ---------- Quién hay ----------
      k.gente({ papel: 'vigilante', x: 0.95, z: -3.35, giro: 0.3, hace: 'de pie', dice: 'museo' }); const V = S.filter((s) => s !== cop), pone = (papel, i, x = {}) => { const s = V[i % V.length]; if (!s) return; const d = Math.min(2.6, 1.35 + s.q.H * 0.35), u = (x.u || 0); k.gente({ papel, x: s.x + s.nx * d + s.nz * u, z: s.z + s.nz * d - s.nx * u, giro: s.giro + ATRAS, hace: 'mira', dice: 'visita', ...x }); };
      pone('vecina', 1, { u: -0.35 }); pone('nino', 1, { u: 0.35 }); pone('vecino', 3); pone('mayor', 4); pone('vecina', 6); pone('vecino', 8); k.gente({ papel: 'abuela', sienta: 1, hace: 'sentado', dice: 'visita' }); k.gente({ papel: 'vecino', sienta: 5, hace: 'sentado', dice: 'visita' });
      VOCES.conserje = [`Esta semana, «${e.titulo}».`, 'La entrada es libre, alcaldesa.', 'La sala 1, a la izquierda; la 2, a la derecha.', 'Si toca un cuadro, lo verá de cerca. Con la vista, se entiende.']; VOCES.copista = ['Llevo tres semanas con este y no me sale la mano.', 'Copiando es como se aprende a mirar.', 'No mire la copia, mire el de verdad.']; VOCES.visita = ['Desde aquí es desde donde mejor se ve.', 'Fíjese en las manos, qué bien pintadas.', 'En los libros parecía más pequeño.', 'Vengo todas las semanas, cuando cambian los cuadros.', 'Me quedaría aquí toda la tarde.'];

      // Las imágenes, de tres en tres
      let va = false; const sigue = () => { const f = cola.shift(); if (f && !fin) f().then(sigue, sigue); };
      return {
        paso(dt, yo) { if (!yo.dentro) { if (va === 2) { va = 1; dejaOir(1); } return false; } if (!va) veces(3, sigue); if (va !== 2) { va = 2; dejaOir(0.25); } return false; },
        toca: toca(tocables, 14), get cuadros() { return S.map((s) => ({ n: s.q.n, sala: s.m.id, x: +s.x.toFixed(2), z: +s.z.toFixed(2), giro: s.giro, y: +(BASE + s.y).toFixed(2), w: +s.q.W.toFixed(2), h: +s.q.H.toFixed(2) })); },
        suelta() { fin = true; if (va === 2) dejaOir(1); for (const l of vivas) l.m.userData.suelta(); luz.userData.suelta(); },
      };
    },
  };
};
const PI2 = Math.PI / 2;
const FRISO = [[0, Z0, 0, 5.4, HC], [0, Z1, ATRAS, 5.4, HC], [-XC, -2.6, IZQ, 7.2, HC], [XC, -2.6, DER, 7.2, HC], ...[-1, 1].flatMap((s) => [[s * 5.5, Z0, 0, 5.2, HL], [s * 5.5, Z1, ATRAS, 5.2, HL], [s * XF, -2.6, s < 0 ? IZQ : DER, 7.2, HL], [s * 2.9, -2.6, s < 0 ? DER : IZQ, 7.2, HL]])];
// Manchas de luz alrededor de los cuadros, todas en una malla que se suma a la pared
function charcos(k, S, color, f) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 58, 6, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#8a8a8a'); q.addColorStop(0.8, '#1c1c1c'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const tex = new THREE.CanvasTexture(c), P = [], U = [];
  for (const s of S) { const a = Math.min(s.q.W / 2 + 0.95, s.q.W / 2 + s.hueco + 0.1), y0 = BASE + Math.max(0.36, s.y - s.q.H / 2 - 0.9), y1 = BASE + Math.min(s.m.H - 0.7, s.y + s.q.H / 2 + 1.1); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(s.x + s.nz * u * a + s.nx * 0.006, v ? y1 : y0, s.z - s.nx * u * a + s.nz * 0.006); U.push((u + 1) / 2, v); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const mt = new THREE.MeshBasicMaterial({ map: tex, color: color.multiplyScalar(f), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), m = k.malla(new THREE.Mesh(G, mt)); m.renderOrder = 1; m.userData.suelta = () => { G.dispose(); mt.dispose(); tex.dispose(); }; return m;
}
// La imagen llena el lienzo; si no tiene la misma forma, se recorta lo justo por los lados
function cubre(g, im, w, h) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = w / s, b = h / s; g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.naturalWidth - a) / 2, (im.naturalHeight - b) / 2, a, b, 0, 0, w, h); }
