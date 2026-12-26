// Las fiestas en el pueblo: enciende las luces de las casas y de las calles, monta el belén y el coro o el ferial, saca la cabalgata,
// la procesión o la romería a la calle y dice quién va a cada sitio.
// Lo usa js/pueblo3d.js, que lo llama al rehacer el pueblo. Nada de esto se guarda: sale del pueblo que haya en cada momento.
import * as THREE from './lib/three.min.js';
import { N, CELL, LIBRE, byId, dims, STREETS, terrain, iglesiaMayor } from './pueblo-datos.js';
import { HALF, cellX, toCell, hash2 } from './pueblo-terreno.js';
import { Builder, PAL } from './pueblo-modelos.js';
import { NAVIDAD, belen, bestias, castanas, arbol } from './pueblo-navidad.js';
import { crearLuces, crearCharco, estrella } from './pueblo-luces.js';
import { crearCabalgata } from './pueblo-reyes.js';
import { crearProcesion } from './pueblo-semana.js';
import { crearFerial } from './pueblo-ferial.js';
import { crearRomeria } from './pueblo-romeria.js';
import { crearCoronacion } from './pueblo-coronacion.js';
import { crearCoro } from './pueblo-coro.js';
import { SEMANA, FERIA, ROMERIA, CORONACION } from './pueblo-colgaduras.js';
import { haNacido } from './fiestas.js';
import { anexo } from './anexos.js';
import { paraElBelen, plazaMayor } from './pueblo-plazas.js';
import { ELENCO } from './gente-fiestas.js';

export const decorado = (id) => (!id ? null : id === 'aparte' ? anexo() && anexo().adornos : id.startsWith('semana') ? SEMANA : id === 'feria' ? FERIA : id.startsWith('romeria') ? ROMERIA : id === 'coronacion' ? CORONACION : NAVIDAD); // lo que se añade a los edificios (js/pueblo-modelos.js)
const PI = Math.PI, NO = { noao: true };
const ARCOS = [10, 16, 26, 36, 44, 44, 44], TRAMOS = [260, 420, 900, 1800, 3000, 3000, 3000]; // por nivel de calidad

// Dibujos de los arcos de calle, en un marco de 1 de ancho (de poste a poste) y con el alto en unidades del pueblo desde el
// cable: [x1, y1, x2, y2, comba, colores]
const MOTIVOS = [
  // Estrella con su cola
  (w) => [...estrella(0.06, 0.055, 0.07, 4), [0, 0.03, -0.2, -0.02, -0.02, 0], [0, 0.055, -0.24, 0.03, -0.022, 4], [0.005, 0.08, -0.2, 0.085, -0.02, 0], [-w / 2, 0, w / 2, 0, 0.05, 0], [-w / 2, 0.05, -0.24, 0.03, 0.02, 0], [0.13, 0.05, w / 2, 0.05, 0.02, 0]],
  // Dos campanas con su lazo
  (w) => { const L = [[-w / 2, 0.02, w / 2, 0.02, -0.1, 0], [-w / 2, 0, w / 2, 0, 0.03, 2]]; for (const s of [-1, 1]) { const x = s * 0.055, P = [[-0.045, -0.03], [-0.03, 0.005], [-0.022, 0.045], [0, 0.062], [0.022, 0.045], [0.03, 0.005], [0.045, -0.03], [-0.045, -0.03]].map(([a, b]) => [x + a * 0.96 + b * s * 0.28, b + 0.035 - a * s * 0.28]); for (let i = 0; i < P.length - 1; i++) L.push([...P[i], ...P[i + 1], 0, 4]); L.push([x - s * 0.02, -0.012, x - s * 0.004, -0.012, 0.01, 5]); L.push([0, 0.105, s * 0.06, 0.13, -0.012, 5], [s * 0.06, 0.13, s * 0.055, 0.085, 0, 5], [s * 0.055, 0.085, 0, 0.105, 0.008, 5]); } return L; },
  // Arcos, uno dentro de otro, y una estrella arriba
  (w) => [[-w / 2, 0, w / 2, 0, -0.16, 0], [-w * 0.36, 0, w * 0.36, 0, -0.1, 6], [-w * 0.22, 0, w * 0.22, 0, -0.055, 5], [-w / 2, 0, w / 2, 0, 0, 0], ...estrella(0, 0.2, 0.045, 4)],
  // Velas
  (w) => { const L = [[-w / 2, 0.03, w / 2, 0.03, 0.045, 6]]; for (const [x, h] of [[-0.13, 0.07], [0, 0.11], [0.13, 0.07]]) { const y = -0.005; L.push([x - 0.018, y, x - 0.018, y + h, 0, 5], [x + 0.018, y, x + 0.018, y + h, 0, 5], [x - 0.018, y, x + 0.018, y, 0, 5], [x - 0.018, y + h, x + 0.018, y + h, 0, 5], [x, y + h + 0.008, x, y + h + 0.055, 0, 4], [x - 0.012, y + h + 0.025, x, y + h + 0.055, 0, 0], [x + 0.012, y + h + 0.025, x, y + h + 0.055, 0, 0]); } return L; },
];

// Los de la feria. De su cable cuelgan además farolillos
const circulo = (x, y, r, k, n = 7) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, 0, k]; });
const DE_FERIA = [
  // Un abanico abierto
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0, 0]], p = (i, r) => { const a = PI * (0.1 + (0.8 * i) / 8); return [-Math.cos(a) * r, 0.01 + Math.sin(a) * r]; }; for (let i = 0; i <= 8; i++) { L.push([...p(i, 0.03), ...p(i, 0.17), 0, i % 2 ? 5 : 0]); if (i < 8) L.push([...p(i, 0.17), ...p(i + 1, 0.17), -0.006, 4], [...p(i, 0.115), ...p(i + 1, 0.115), 0, 6]); } for (const s of [-1, 1]) L.push([s * w * 0.5, 0, s * 0.17, 0.02, -0.05, 6]); return L; },
  // Arquillos con un lunar en cada uno
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0, 0]], n = Math.max(3, Math.round(w / 0.28)), a = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + a * (i + 0.5); L.push([x - a / 2, 0, x + a / 2, 0, -a * 0.42, i % 2 ? 6 : 5], ...circulo(x, a * 0.2, a * 0.13, 0, 6)); } return L; },
  // Una flor con dos volutas
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0.03, 0], [-w / 2, 0.03, -0.09, 0.075, -0.03, 6], [w / 2, 0.03, 0.09, 0.075, -0.03, 6]]; for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; L.push(...circulo(Math.cos(a) * 0.05, 0.085 + Math.sin(a) * 0.05, 0.026, 5, 6)); } L.push(...circulo(0, 0.085, 0.02, 4, 6)); return L; },
  // Una peineta
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0, 0], [-w * 0.42, 0, w * 0.42, 0, -0.17, 4], [-w * 0.3, 0, w * 0.3, 0, -0.115, 0], [-w * 0.18, 0, w * 0.18, 0, -0.06, 5]]; for (let i = 1; i < 6; i++) { const x = (i / 6 - 0.5) * 2; L.push([x * w * 0.18, 0.06 * (1 - x * x), x * w * 0.42, 0.17 * (1 - x * x), 0, 6]); } return L; },
];

// Los de la coronación: una corona, la M de María y unas ráfagas
const DE_CORONA = [
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0.03, 0], [-0.1, 0.03, 0.1, 0.03, 0, 4], [-0.1, 0.045, 0.1, 0.045, 0, 6]]; for (let k = -2; k <= 2; k++) { const x = k * 0.045, h = 0.125 - Math.abs(k) * 0.012; L.push([x * 0.95, 0.045, x * 1.15, h, 0, 4], ...circulo(x * 1.17, h + 0.012, 0.011, k % 2 ? 6 : 0, 5)); if (k < 2) L.push([x * 1.15, h, (x + 0.045) * 1.15, 0.125 - Math.abs(k + 1) * 0.012, 0.035, 0]); } for (const s of [-1, 1]) L.push([s * w * 0.5, 0.02, s * 0.12, 0.045, -0.04, 6]); return L; },
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0, 0], [-w / 2, 0.015, w / 2, 0.015, -0.13, 6]]; for (const s of [-1, 1]) L.push([s * 0.055, 0.03, s * 0.055, 0.14, 0, 4], [s * 0.055, 0.14, 0, 0.06, 0, 4], [s * 0.072, 0.03, s * 0.038, 0.03, 0, 4]); return L; },
  (w) => { const L = [[-w / 2, 0, w / 2, 0, 0.04, 0], ...estrella(0, 0.09, 0.05, 4)]; for (let i = 0; i < 9; i++) { const a = (i / 8) * PI, r = i % 2 ? 0.15 : 0.12; L.push([Math.cos(a) * 0.07, 0.09 + Math.sin(a) * 0.07 * 0.9, Math.cos(a) * r, 0.09 + Math.sin(a) * r * 0.75, 0, i % 2 ? 6 : 0]); } return L; },
];

// ---------------- Montaje ----------------
// id: la fiesta · fx: dónde se cuelga · mat: material de los edificios · quieto: «Reducir animaciones»
export function crearFiestas({ id, fx, mat, quieto = false, avisa = () => {} }) {
  const luces = crearLuces(3600), raiz = new THREE.Group(); raiz.add(luces.malla); fx.add(raiz); const [cual, hermandad, montada] = id.split(':'), santa = cual === 'semana', romeria = cual === 'romeria', ferial = cual === 'feria' ? crearFerial({ raiz, mat, quieto }) : cual === 'aparte' && anexo() ? anexo().recinto({ raiz, mat, quieto, avisa }) : null, corona = cual === 'coronacion', motivos = ferial ? ferial.motivos || DE_FERIA : corona ? DE_CORONA : MOTIVOS, desfile = cual === 'reyes' ? crearCabalgata({ raiz, mat, quieto }) : corona ? crearCoronacion({ raiz, mat, quieto }) : santa ? crearProcesion({ raiz, mat, quieto, cual: hermandad, montada: !!montada }) : romeria ? crearRomeria({ raiz, mat, quieto, sube: hermandad === 'sube' }) : null; // desfile: la cabalgata, la procesión, la coronación o la romería
  const coro = cual === 'navidad' || cual === 'reyes' ? crearCoro({ raiz, mat, quieto, avisa }) : null;
  const poste = (() => { const b = new Builder(80, 0); b.liso = true; b.box(0.03, 0.03, 0.03, 0, 0, 0, 0x3B3D40, NO); b.cyl(0.006, 0.009, 0.5, 6, 0, 0, 0, 0x3B3D40, NO); b.ico(0.011, 0, 0.505, 0, 0xB99A4A, NO); return b.build().geo; })();
  const { g: charcoG, m: charcoM } = crearCharco();
  let postes = null, charcos = null, cruces = [], figuras = [], colgados = [], ocupa = new Set(), bultos = [], sitio = null, lamparas = [], humo = [], nivel = 3, clave = '';
  const geo = {}; const da = (k, hace) => geo[k] || (geo[k] = hace()); // lo que se hace una vez y se vuelve a usar
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), nor = new THREE.Vector3(), q2 = new THREE.Quaternion();
  const pinta = (a, b) => [0, 0, 1, 0, 2, 0, 3][Math.floor(hash2(a, b, 41) * 7)]; // los colores de cada casa

  // ---- Arcos de calle: en los tramos rectos con casas al lado, primero los más céntricos ----
  function calles(W, cx, cz) {
    const { map, red } = W, calle = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map[y * N + x] < 0 && map[y * N + x] !== LIBRE, casa = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map[y * N + x] > 0, L = [];
    const ancho = (x, y, dx, dy) => { let a = 0, b = 0; while (a < 4 && calle(x - dx * (a + 1), y - dy * (a + 1))) a++; while (b < 4 && calle(x + dx * (b + 1), y + dy * (b + 1))) b++; return [a, b]; };
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (!calle(x, y)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) { // por dónde cruza el arco; la calle va en el otro sentido
        const [a, b] = ancho(x, y, dx, dy), w = a + b + 1; if (a || w > 3) continue; const u = dx ? y : x, ex = dy, ey = dx; let recta = true, junto = 0;
        for (const k of [-1, 1]) { const [c, d] = ancho(x + ex * k, y + ey * k, dx, dy); if (!calle(x + ex * k, y + ey * k) || c || c + d + 1 !== w) recta = false; } if (!recta) continue;
        if (casa(x - dx, y - dy)) junto++; if (casa(x + dx * w, y + dy * w)) junto++; if (!junto) continue;
        const X = cellX(x) + (dx * (w - 1) * CELL) / 2, Z = cellX(y) + (dy * (w - 1) * CELL) / 2; L.push({ X, Z, dx, dy, w: w * CELL - 0.045, u, k: `${dx}:${dx ? x : y}`, m: Math.hypot(X - cx, Z - cz) - junto * 0.6 });
      }
    }
    for (const q of red.tramos()) { const junto = [-1, 1].filter((k) => casa(toCell(q.x + (q.dx * k * (q.w + 0.3)) / 2), toCell(q.z + (q.dz * k * (q.w + 0.3)) / 2))).length; if (junto) L.push({ X: q.x, Z: q.z, dx: q.dx, dy: q.dz, w: q.w - 0.03, u: q.u / CELL, k: `l${q.k}`, m: Math.hypot(q.x - cx, q.z - cz) - junto * 0.6 }); } // y en las calles sin cuadrícula
    L.sort((a, b) => a.m - b.m); const puestos = new Map(), R = []; // en la misma calle, uno cada tres casillas; en las de al lado, sin tocarse
    for (const c of L) { if (R.length >= ARCOS[nivel]) break; const mios = puestos.get(c.k) || []; if (mios.some((u) => Math.abs(u - c.u) < 3) || R.some((o) => Math.hypot(o.X - c.X, o.Z - c.Z) < 0.9)) continue; mios.push(c.u); puestos.set(c.k, mios); R.push(c); }
    return R;
  }
  function arcos(W, L) {
    cruces = L; colgados = []; const n = L.length; if (postes) { raiz.remove(postes, charcos); postes.dispose(); charcos.dispose(); postes = charcos = null; } if (!n) return;
    postes = new THREE.InstancedMesh(poste, mat, n * 2); postes.castShadow = postes.receiveShadow = true; postes.frustumCulled = false; charcos = new THREE.InstancedMesh(charcoG, charcoM, n); charcos.frustumCulled = false; charcos.renderOrder = 1;
    L.forEach((c, i) => {
      const e = c.w / 2, A = [c.X - c.dx * e, c.Z - c.dy * e], B = [c.X + c.dx * e, c.Z + c.dy * e], ya = W.suelo(...A), yb = W.suelo(...B), alto = Math.max(ya, yb) + (desfile ? 0.63 : 0.47); /* por debajo pasan las carrozas y el paso */ [[A, ya], [B, yb]].forEach(([r, y], j) => postes.setMatrixAt(i * 2 + j, M.compose(p.set(r[0], y, r[1]), q.identity(), s.set(1, (alto + 0.03 - y) / 0.5, 1))));
      const f = motivos[Math.floor(hash2(Math.round(c.X * 4), Math.round(c.Z * 4), 9) * motivos.length)](c.w), base = alto - 0.07; for (const [x1, y1, x2, y2, comba, k] of f) luces.pon([c.X + c.dx * x1, base + y1, c.Z + c.dy * x1], [c.X + c.dx * x2, base + y2, c.Z + c.dy * x2], comba, k, i * 0.37, 1);
      if (ferial) { const k = Math.max(3, Math.round(c.w / (nivel > 2 ? 0.15 : 0.24))); for (let j = 0; j < k; j++) { const u = (j + 0.5) / k, d = (u - 0.5) * c.w; colgados.push([c.X + c.dx * d, base - 0.012 - 0.05 * 4 * u * (1 - u), c.Z + c.dy * d, i + j]); } luces.pon([A[0], base, A[1]], [B[0], base, B[1]], 0.05, 0, i * 0.2, 0); }
      const h = 0.12, y = W.suelo(c.X, c.Z); nor.set((W.suelo(c.X - h, c.Z) - W.suelo(c.X + h, c.Z)) / (2 * h), 1, (W.suelo(c.X, c.Z - h) - W.suelo(c.X, c.Z + h)) / (2 * h)).normalize(); charcos.setMatrixAt(i, M.compose(p.set(c.X, y + 0.026, c.Z), q2.setFromUnitVectors(Y, nor), s.set(1.5, 1, 1.5)));
    });
    postes.instanceMatrix.needsUpdate = charcos.instanceMatrix.needsUpdate = true; raiz.add(postes, charcos);
  }

  // ---- Dónde va el belén: delante en la plaza y, si no hay, en un sitio libre junto a una calle ----
  function busca(W, cx, cz) {
    const P = W.recs.filter((r) => r.o.b === 'plaza' && !r.o.m).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0]; if (P) return { x: P.x, y: P.y + 0.06, z: P.z, a: P.a, plaza: true };
    const L = paraElBelen(W.t); if (L) { const x = L.x / 10, z = L.z / 10; return { x, y: W.suelo(x, z) + 0.016, z, a: L.a, plaza: false }; } // una plaza dibujada a mano: en el centro, que se le deja libre
    const { map } = W, T = terrain(W.t), libre = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !map[y * N + x] && !W.roza(y * N + x) && T.mine(x, y) && !T.wet[y * N + x]; let m = null;
    const X0 = toCell(cx), Y0 = toCell(cz); for (let y = Math.max(1, Y0 - 26); y < Math.min(N - 3, Y0 + 26); y++) for (let x = Math.max(1, X0 - 26); x < Math.min(N - 3, X0 + 26); x++) {
      if (!libre(x, y) || !libre(x + 1, y) || !libre(x, y + 1) || !libre(x + 1, y + 1)) continue; const hs = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]].map(([a, b]) => W.suelo((x + a) * CELL - HALF, (y + b) * CELL - HALF)), des = Math.max(...hs) - Math.min(...hs); if (des > 0.1) continue;
      for (const [k, a, b] of [[0, 0, 2], [1, 2, 0], [2, 0, -1], [3, -1, 0]]) { const j = (o) => (k % 2 ? map[(y + o) * N + x + a] : map[(y + b) * N + x + o]) < 0; if (!j(0) || !j(1)) continue; const X = (x + 1) * CELL - HALF, Z = (y + 1) * CELL - HALF, d = Math.hypot(X - cx, Z - cz) + des * 8 + (k === 0 ? 0 : k === 2 ? 0.8 : 0.4); if (!m || d < m.d) m = { d, x: X, y: hs[4], z: Z, a: (k * PI) / 2, plaza: false }; }
    }
    return m;
  }
  // De un punto del sitio (en unidades, con el frente hacia +Z) al pueblo
  const alli = (S, x, y, z) => { const c = Math.cos(S.a), n = Math.sin(S.a); return [S.x + x * c + z * n, S.y + y, S.z - x * n + z * c]; };
  const cuelga = (S, m, x, z, a = 0) => { const me = new THREE.Mesh(m.geo, mat); me.position.set(...alli(S, x, 0, z)); me.rotation.y = S.a + a; me.castShadow = me.receiveShadow = true; raiz.add(me); figuras.push(me); const O = { x: me.position.x, y: me.position.y, z: me.position.z, a: S.a + a }; for (const k of m.props) { const w = new THREE.Vector3(...alli(O, ...k.p)); if (k.t === 'lamp') lamparas.push({ p: w, s: k.s || 0.42, ph: 0 }); else if (k.t === 'smoke' && nivel > 3) humo.push({ p: w, ph: hash2(Math.round(w.x * 9), Math.round(w.z * 9), 3) * 10 }); else if (k.t === 'luces') luces.pon(alli(O, ...k.p), alli(O, ...k.q), k.comba, k.k || 0, 0.2, k.junto); } return O; };

  // Lo que no se puede atravesar paseando: [medio ancho, medio fondo] alrededor de un punto del grupo O
  const estorba = (O, x, z, a, b) => { const [X, , Z] = alli(O, x, 0, z); bultos.push({ x: X, y: O.y, z: Z, c: Math.cos(O.a), n: Math.sin(O.a), a, b }); };
  const pisa = (q, x, z, r) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + r && Math.abs(dx * q.n + dz * q.c) < q.b + r; };

  return {
    id, desfile, ferial, coro, get sitio() { return ferial ? ferial.sitio : sitio; }, get arcos() { return cruces; }, ocupa: (i) => ocupa.has(i) || (!!ferial && ferial.tiene(i)), banda: () => (ferial ? ferial.banda() : desfile && desfile.hay ? desfile.banda() : null), choca: (x, z, r) => (desfile && desfile.choca(x, z, r)) || (ferial && ferial.choca(x, z, r)) || bultos.some((q) => pisa(q, x, z, r)), toca: (rayo) => !!ferial && !!ferial.toca && ferial.toca(rayo), get stats() { return { tramos: luces.n, arcos: postes ? postes.count / 2 : 0, figuras: figuras.length }; },
    // Lo que se le pone delante a la cámara que acompaña a un desfile: el belén, el puesto de castañas y el árbol
    tapa: (x, y, z) => bultos.some((q) => y < q.y + 0.42 && pisa(q, x, z, 0.07)),
    // W: { t: el pueblo, recs, map, suelo(x, z) }. Devuelve { lamps, smoke, gente } para añadir a los del pueblo
    monta(W) { this.dbg = { W, raiz };
      const R = W.recs.filter((r) => byId[r.o.b].cat !== 'jardin' && byId[r.o.b].cat !== 'campo'); luces.empieza(); for (const m of figuras) raiz.remove(m); figuras = []; ocupa = new Set(); bultos = []; lamparas = []; humo = []; sitio = null; const gente = [];
      if (!R.length && !(ferial && ferial.siempre)) { arcos(W, []); luces.acaba(); return { lamps: [], smoke: [], gente }; }
      let cx = 0, cz = 0; for (const r of R) { cx += r.x / R.length; cz += r.z / R.length; } const pl = R.find((r) => r.o.b === 'plaza'); const ma = pl ? null : plazaMayor(W.t); if (pl) { cx = pl.x; cz = pl.z; } else if (ma) { cx = ma[0] / 10; cz = ma[1] / 10; } this.dbg.c = [toCell(cx), toCell(cz)];
      if (romeria) { arcos(W, []); luces.acaba(); return { lamps: [], smoke: [], gente: desfile.monta(W, cx, cz, [], nivel) }; } // va por el campo, de la ermita a la plaza o al revés
      if (santa) { // ni luces ni belén: la procesión, por delante de la iglesia de la que sale
        arcos(W, []); luces.acaba(); const may = iglesiaMayor(W.t), ig = may && R.find((r) => r.o === may), f = ig ? ig.ld / 2 + 0.25 : 0; return { lamps: [], smoke: [], gente: desfile.monta(W, ig ? ig.x + Math.sin(ig.a) * f : cx, ig ? ig.z + Math.cos(ig.a) * f : cz, [], nivel) };
      }
      if (corona) { // el altar en la plaza, cerca de la iglesia, y las calles por las que pasa, con sus arcos
        const may = iglesiaMayor(W.t), ig = may && R.find((r) => r.o === may), f = ig ? ig.ld / 2 + 0.25 : 0, x = ig ? ig.x + Math.sin(ig.a) * f : cx, z = ig ? ig.z + Math.cos(ig.a) * f : cz, L = calles(W, x, z), G = desfile.monta(W, x, z, L.flatMap((c) => [-1, 1].map((k) => [c.X + (k * c.dx * c.w) / 2, c.Z + (k * c.dy * c.w) / 2])), nivel); arcos(W, L.filter((c) => !desfile.choca(c.X, c.Z, 0.35))); luces.acaba(); ocupa = desfile.celdas || new Set(); return { lamps: [], smoke: [], gente: G };
      }
      if (ferial) { // el alumbrado de las calles y, donde quepa, el recinto
        const g = ferial.monta(W, cx, cz, nivel); arcos(W, calles(W, cx, cz)); for (const [p, q, comba, k, fase, junto] of ferial.tramos) luces.pon(p, q, comba, k, fase, junto); ferial.cuelga(colgados); luces.acaba(); return { lamps: g ? ferial.sitio.lamps : [], smoke: g && nivel > 3 ? ferial.sitio.humo : [], gente: g || [] };
      }
      const S = (sitio = busca(W, cx, cz));
      if (S) {
        const B = S.plaza ? [-0.31, 0.44] : [-0.13, 0.02], nino = cual === 'reyes' || haNacido(), O = cuelga(S, da('belen' + nino, () => belen(nino)), ...B); cuelga(S, da('bestias', bestias), ...B); Object.assign(S, { bx: O.x, bz: O.z, mira: [[-0.3, 0.02, 0.3], [0.33, 0.02, 0.33], [0, 0.02, 0.1], [0, 0.3, 0]].map((p) => alli(O, ...p)) });
        const e = 0.43, f = (x, y) => alli(O, x, y, 0.13); for (const [x1, y1, x2, y2, co, k] of [...estrella(0.02, e, 0.05, 4), [-0.03, e, -0.21, e + 0.045, 0.012, 0], [-0.03, e + 0.018, -0.2, e + 0.085, 0.012, 4], [-0.03, e - 0.018, -0.18, e + 0.005, 0.012, 0]]) luces.pon(f(x1, y1), f(x2, y2), co, k, 0.6, 1); lamparas.push({ p: new THREE.Vector3(...alli(O, 0.02, e, 0.12)), s: 0.3, ph: 0 });
        const va = (g, D) => { for (const m of g) { const [x, y, z] = alli(D, m.x, 0, m.z); gente.push({ k: 'f' + m.k, x, y, z, a: D.a + m.a, v: m.v, sienta: m.sienta, postura: m.postura, sube: m.sube, mira: m.mira && alli(D, ...m.mira), n: m.n, lleva: m.lleva }); } }; { const c = new THREE.Mesh(charcoG, charcoM); c.position.set(...alli(O, 0.3, 0.02, 0.3)); c.scale.setScalar(0.62); c.renderOrder = 1; raiz.add(c); figuras.push(c); } va(ELENCO.belen, O); // la lumbre alumbra el suelo
        estorba(O, 0, 0, 0.27, 0.15); estorba(O, 0.3, 0.3, 0.05, 0.05); estorba(O, -0.27, 0.27, 0.11, 0.11);
        if (S.plaza) { const K = cuelga(S, da('castanas', castanas), 0.7, -0.28, PI / 2); va(ELENCO.castanera, K); estorba(K, 0.06, 0, 0.1, 0.05); }
        else cuelga(S, da('arbolito', () => { const b = new Builder(81, 0); arbol(b, 0.42); return b.build(); }), 0.37, -0.22), estorba(S, 0.37, -0.22, 0.12, 0.12);
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = -0.95 + i * 0.2375, z = -0.95 + j * 0.2375; if (S.plaza ? z > 0.3 || (x > 0.55 && z < 0 && z > -0.5) : Math.abs(x) < 0.5 && Math.abs(z) < 0.5) { const [a, , c] = alli(S, x, 0, z); ocupa.add(toCell(c) * N + toCell(a)); } }
      }
      const Q = coro.monta(W, S, W.gente, W.ella); if (Q) { // el coro, en la plaza que haya
        const D = coro.sitio; gente.push(...Q.gente); for (const [p, q, comba, k, fase, junto] of Q.tramos) luces.pon(p, q, comba, k, fase, junto); for (const [x, z, a, b] of Q.estorba) estorba(D, x, z, a, b);
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 4; j++) { const [a, , c] = alli(D, i * 0.12, 0, j * 0.12); ocupa.add(toCell(c) * N + toCell(a)); }
      }
      arcos(W, calles(W, cx, cz));
      if (desfile) gente.push(...desfile.monta({ ...W, despejado: (x, z) => !bultos.some((q) => pisa(q, x, z, 0.24)) }, S ? S.x + Math.sin(S.a) * 0.8 : cx, S ? S.z + Math.cos(S.a) * 0.8 : cz, cruces.flatMap((c) => [-1, 1].map((k) => [c.X + (k * c.dx * c.w) / 2, c.Z + (k * c.dy * c.w) / 2])), nivel));
      // Los aleros: las casas, a suertes; los edificios grandes, siempre
      const tope = TRAMOS[nivel]; for (const r of R.map((r) => [Math.hypot(r.x - cx, r.z - cz), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) {
        const L = r.lo.props.filter((k) => k.t === 'luces'); if (!L.length || luces.n >= tope) continue; const casa = r.o.b.startsWith('cas') || r.o.b === 'hilera'; if (casa && R.length > 8 && hash2(r.o.x, r.o.y, 31) > 0.72) continue; const co = pinta(r.o.x, r.o.y), fase = hash2(r.o.x, r.o.y, 5);
        for (const k of L) { const a = v.set(...k.p).applyMatrix4(r.m).toArray(), b = v.set(...k.q).applyMatrix4(r.m).toArray(); luces.pon(a, b, k.comba, k.k == null ? (casa ? co : 0) : k.k, fase, k.junto); }
      }
      luces.acaba(); return { lamps: lamparas, smoke: humo, gente };
    },
    calidad(n, gente = 3) { const c = `${ARCOS[n]}${desfile ? n > 2 : ''}${santa || ferial || romeria || desfile ? n : ''}${coro ? 'c' + gente : ''}`; nivel = n; const era = clave; clave = c; return !!era && era !== c; }, // si hay que volver a montar
    luz(V, niebla) { luces.u.uE.value = Math.max(0, Math.min(1, V.lamp)); luces.u.uLejos.value.set(niebla.near * 1.1, niebla.far); charcoM.uniforms.uF.value = V.lamp * 0.3; charcoM.visible = V.lamp > 0.03; if (coro) coro.luz(V); if (desfile) desfile.luz(luces.u, V); if (ferial) ferial.luz(luces.u, V); },
    // dt: segundos desde la imagen anterior · vecinos: js/gente.js · yo: quien pasea, o null
    paso(t, cam, alto, dt, vecinos, yo) { if (!quieto) luces.u.uT.value = t % 628.3; luces.u.uPx.value = (2 * Math.tan((cam.fov * PI) / 360)) / Math.max(1, alto); if (coro) coro.paso(dt, vecinos); if (desfile) { desfile.brilla(luces.u); desfile.paso(dt, vecinos, cam, yo); } if (ferial) { ferial.brilla(luces.u); ferial.paso(dt, vecinos, cam, yo); } },
    suelta() { if (coro) coro.suelta(); if (desfile) desfile.suelta(); if (ferial) ferial.suelta(); fx.remove(raiz); luces.suelta(); poste.dispose(); charcoG.dispose(); charcoM.dispose(); if (postes) { postes.dispose(); charcos.dispose(); } for (const k in geo) geo[k].geo.dispose(); },
  };
}
