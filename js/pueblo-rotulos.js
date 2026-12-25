// Los nombres de las calles, dibujados. Desde arriba, escritos a lo largo de cada una, pocos y solo donde caben; paseando, en rótulos de azulejo
// en las esquinas: en la pared de la casa que haga esquina o, si ahí no hay ninguna pared lisa, en un pilarete de cal. Dónde está cada calle
// y qué esquinas tiene lo dice pueblo-calles.js. Aquí las medidas van en metros, salvo las del dibujo (0,1 = 1 m).
import * as THREE from './lib/three.min.js';
import { h } from './ui.js';
import { letras } from './visitas/laminas.js';
import { Malla, aGeo, CAPA } from './libre/malla.js';
import { callejero, esquinas, enQueCalle, aMetros } from './pueblo-calles.js';

const E = 0.1, CERCA = 45, ANCHO = 1.2, ALTO = 0.6, GRUESO = 0.025, NOMBRES = 8, CW = 512, CH = 256; // el rótulo mide 1,20 × 0,60; en el lienzo caben ocho nombres
const AZUL = 0x1E3F8C, css = (c) => '#' + c.toString(16).padStart(6, '0');

// ---------------- El azulejo ----------------
// «Calle del Molino»: arriba, pequeño, «Calle del», y debajo, en grande, «Molino». Si es largo, en dos líneas
const DELANTE = /^((?:calle(?:j[oó]n|juela|ja)?|cuesta|camino|avenida|paseo|carretera|traves[ií]a|ronda|vereda|ca[nñ]ada|pasaje|barrera|barriada|altozano|bajada|subida|rinc[oó]n|plaza|plazuela)(?:\s+(?:de\s+l[ao]s?|del?))?)\s+(?!del?\s*$)(\S.*)$/i;
export function enLineas(n) {
  const m = n.match(DELANTE), q = m ? m[2] : n, P = q.split(' '); let L = [q]; if (q.length > 13 && P.length > 1) { let b = null; for (let i = 1; i < P.length; i++) { if (/^(de|del|la|las|los|el|y)$/i.test(P[i - 1])) continue; const a = P.slice(0, i).join(' '), c = P.slice(i).join(' '), k = Math.max(a.length, c.length); if (!b || k < b.k) b = { k, L: [a, c] }; } if (b) L = b.L; } return { antes: m ? m[1] : '', L };
}
function pintaAzulejo(g, n) {
  g.fillStyle = '#F8F6EE'; g.fillRect(0, 0, CW, CH); const X = 6, Y = 3, a = CW / X, b = CH / Y; // seis por tres azulejos, cada uno con su blanco
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const k = ((x * 7 + y * 13 + n.length * 3) % 5) - 2; g.fillStyle = k > 0 ? `rgba(255,253,244,${k * 0.25})` : `rgba(196,205,214,${-k * 0.09})`; g.fillRect(x * a, y * b, a, b); }
  g.strokeStyle = css(AZUL); g.lineWidth = 13; g.strokeRect(6.5, 6.5, CW - 13, CH - 13); g.lineWidth = 3; g.strokeRect(27, 27, CW - 54, CH - 54); g.strokeStyle = '#E0A93C'; g.lineWidth = 5; g.strokeRect(19, 19, CW - 38, CH - 38);
  for (const [x, y, s, t] of [[27, 27, 1, 1], [CW - 27, 27, -1, 1], [27, CH - 27, 1, -1], [CW - 27, CH - 27, -1, -1]]) { g.save(); g.translate(x, y); g.scale(s, t); g.fillStyle = css(AZUL); g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 0); g.quadraticCurveTo(12, 6, 13, 13); g.quadraticCurveTo(6, 12, 0, 30); g.fill(); g.beginPath(); g.ellipse(21, 21, 10, 4.5, Math.PI / 4, 0, 7); g.fill(); g.fillStyle = '#E0A93C'; g.beginPath(); g.arc(32, 32, 3.6, 0, 7); g.fill(); g.restore(); }
  const { antes, L } = enLineas(n), dos = L.length > 1, W = CW - 92; if (antes) letras(g, antes.toUpperCase(), CW / 2, dos ? 58 : 68, dos ? 27 : 33, AZUL, { peso: 600, ancho: W - 40 });
  const px = (s, alto) => { g.font = `700 ${alto}px Fraunces,Georgia,serif`; return Math.min(alto, (alto * W) / g.measureText(s).width / 0.94); }, alto = Math.min(...L.map((s) => px(s, dos ? 66 : antes ? 112 : 118))), y0 = antes ? (dos ? 106 : 151) : dos ? 92 : CH / 2 + 4; L.forEach((s, i) => letras(g, s, CW / 2, y0 + i * (antes ? 66 : 74), alto, AZUL, { peso: 700, ancho: W }));
  g.strokeStyle = 'rgba(120,128,138,.42)'; g.lineWidth = 1.6; for (let x = 1; x < X; x++) { g.beginPath(); g.moveTo(x * a, 0); g.lineTo(x * a, CH); g.stroke(); } for (let y = 1; y < Y; y++) { g.beginPath(); g.moveTo(0, y * b); g.lineTo(CW, y * b); g.stroke(); }
}

// grupo: donde se cuelga · mat: el material de los edificios · caja: donde van los letreros · suelo(x, z): altura (en unidades del dibujo, como x y z)
// recs(): los edificios · geo(rec): su geometría de cerca · lote: las casas a medida (libre/lotes.js) · ocupado(x, z): si hay algo construido ahí · avisa(): hay que dibujar de nuevo
export function crearRotulosCalle({ grupo, mat, caja, suelo, recs, geo, lote, ocupado, avisa, quieto = false }) {
  let t = null, C = [], estoy = null, anclas = [], lamp = 0;

  // ---------------- Desde arriba ----------------
  const raiz = h('div', { class: 'pv-calles' + (quieto ? ' quieto' : ''), 'aria-hidden': 'true' }); caja.append(raiz); const puestos = new Map(), v = new THREE.Vector3(); let ultima = '';
  // Uno cada noventa metros, en lo más recto. Los sitios no cambian al mover la cámara, para que los letreros no bailen
  function siembra() {
    anclas = []; for (const g of C) { const n = Math.max(1, Math.round(g.L / 90)); for (let i = 0; i < n; i++) { const m = (g.L * (i + 0.5)) / n, r = Math.min(24, (g.L / n) * 0.3); let b = null; for (let k = -4; k <= 4; k++) { const s = m + (k * r) / 4, w = Math.min(14, s, g.L - s); if (w < 1) continue; const a = aMetros(g.e, s - w), c = aMetros(g.e, s + w), q = aMetros(g.e, s), l = Math.hypot(c[0] - a[0], c[1] - a[1]), torcida = 1 - l / (2 * w) + Math.abs(k) * 0.0012; if (!b || torcida < b.torcida) b = { torcida, g, id: `${anclas.length}`, x: q[0] * E, z: q[1] * E, dx: (c[0] - a[0]) / l, dz: (c[1] - a[1]) / l, hueco: Math.min(g.L, 70) }; } if (b) { b.y = suelo(b.x, b.z) + 0.02; anclas.push(b); } } }
  }
  const enPuntos = (x, y, z, cam, W, H) => { v.set(x, y, z).project(cam); return v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6 ? [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] : null; };
  // cur: hacia dónde se mira · otros: lo que ocupan los botones y otros letreros, [x0, y0, x1, y1]
  function arriba(ve, cam, cur, W, H, otros) {
    const k = ve && anclas.length ? `${cur.x.toFixed(3)},${cur.z.toFixed(3)},${cur.az.toFixed(3)},${cur.el.toFixed(3)},${cur.dist.toFixed(2)},${W},${H},${otros.map((o) => o[0] | 0)}` : ''; if (k === ultima) return; ultima = k; const L = [];
    if (k) for (const a of anclas) {
      const d = Math.hypot(a.x - cur.x, a.z - cur.z); if (d > cur.dist * 1.6) continue; const p = enPuntos(a.x, a.y, a.z, cam, W, H); if (!p || p[0] < 24 || p[0] > W - 24 || p[1] < 14 || p[1] > H - 14) continue;
      const u = 0.6, q = enPuntos(a.x + a.dx * u, a.y, a.z + a.dz * u, cam, W, H), r = enPuntos(a.x - a.dx * u, a.y, a.z - a.dz * u, cam, W, H); if (!q || !r) continue; let X = q[0] - r[0], Y = q[1] - r[1]; const m = Math.hypot(X, Y) / 12; if (X < 0) { X = -X; Y = -Y; } // m: cuántos puntos mide aquí un metro de esta calle
      const e = puestos.get(a.id), px = Math.max(11, Math.min(17, m * 2.1)), largo = (e ? e.w : a.g.n.length * 7.4 + 4) * (px / 14); if (a.hueco * m < largo * 1.15) continue; L.push({ a, x: p[0], y: p[1], g: Math.atan2(Y, X), px, largo, d: d - (e && e.on ? cur.dist * 0.12 : 0) });
    }
    L.sort((a, b) => a.d - b.d); const van = [], tope = W < 700 ? 7 : 12;
    for (const q of L) { if (van.length >= tope) break; const c = Math.abs(Math.cos(q.g)), s = Math.abs(Math.sin(q.g)), w = (q.largo * c + q.px * 1.3 * s) / 2, y = (q.largo * s + q.px * 1.3 * c) / 2, B = [q.x - w, q.y - y, q.x + w, q.y + y]; if (B[0] < 4 || B[2] > W - 4 || van.some((o) => choca(o, q) || (o.a.g === q.a.g && Math.hypot(o.x - q.x, o.y - q.y) < 190)) || otros.some((o) => pisa(o, q))) continue; van.push(q); }
    const hay = new Set(); for (const q of van) { hay.add(q.a.id); let e = puestos.get(q.a.id); if (!e || e.n !== q.a.g.n) { if (e) e.el.remove(); e = { el: h('span', {}, q.a.g.n), n: q.a.g.n, w: 0, on: false }; raiz.append(e.el); puestos.set(q.a.id, e); e.w = e.el.offsetWidth || q.a.g.n.length * 7.4; } e.el.style.transform = `translate(${(q.x - e.w / 2).toFixed(1)}px,${(q.y - 10).toFixed(1)}px) rotate(${q.g.toFixed(3)}rad) scale(${(q.px / 14).toFixed(3)})`; if (!e.on) { e.on = true; e.el.classList.add('on'); } }
    for (const [id, e] of puestos) if (!hay.has(id) && e.on) { e.on = false; e.el.classList.remove('on'); }
  }
  // Un letrero inclinado, como unos cuantos círculos seguidos
  const bolas = (q) => { const n = Math.max(1, Math.round(q.largo / q.px)), R = []; for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n - 0.5) * q.largo; R.push([q.x + Math.cos(q.g) * s, q.y + Math.sin(q.g) * s]); } return R; };
  const choca = (o, q) => { if (Math.hypot(o.x - q.x, o.y - q.y) > (o.largo + q.largo) / 2 + 20) return false; const B = bolas(o); return bolas(q).some(([x, y]) => B.some(([a, b]) => Math.hypot(a - x, b - y) < (o.px + q.px) * 0.75)); }, pisa = ([a, b, c, d], q) => bolas(q).some(([x, y]) => x > a - q.px * 0.6 && x < c + q.px * 0.6 && y > b - q.px * 0.7 && y < d + q.px * 0.7);

  // ---------------- Paseando ----------------
  const bulto = new THREE.Group(); grupo.add(bulto); let panel = null, malla = null, obra = null, celdas = [], pend = 0, donde = null, pilares = [], dibujado = '';
  function lienzo() {
    if (panel) return panel; const c = document.createElement('canvas'); c.width = CW * 2; c.height = CH * (NOMBRES / 2); const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xFFFFFF, emissiveMap: tex, emissiveIntensity: 0 }), celda = (i) => { if (!celdas[i]) return; g.save(); g.translate((i % 2) * CW, (i >> 1) * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); pintaAzulejo(g, celdas[i]); g.restore(); tex.needsUpdate = true; };
    panel = { m, tex, celda }; alumbra(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 40px Fraunces'), document.fonts.load('600 40px Fraunces')]).then(() => { if (panel) { celdas.forEach((n, i) => celda(i)); avisa(); } }).catch(() => {}); return panel;
  }
  const alumbra = () => { if (panel) panel.m.emissiveIntensity = lamp > 0.8 ? 0.34 : lamp > 0.3 ? 0.12 : 0.04; };
  // Los triángulos de los edificios que hay junto a un brazo de calle, vistos desde ella: a, a lo largo; b, hacia el lado; h, desde el suelo. null: aún se está haciendo alguna casa
  function paredes(o, u, n, y, fondo) {
    const R = [], mx = o[0] + u[0] * 5 + (n[0] * fondo) / 2, mz = o[1] + u[1] * 5 + (n[1] * fondo) / 2; let hechas = 0;
    for (const r of recs()) {
      if (r.hide || Math.hypot(r.x * 10 - mx, r.z * 10 - mz) > (r.libre ? Math.hypot(r.w, r.d) * 5 : r.rad * 10) + 6 + fondo / 2) continue; let P, Q, I = null, M = null;
      if (r.libre) { const l = lote.de(r.o.L); if (!l.fina && hechas++) return null; const f = lote.fina(l); P = f.pos; Q = f.col; } else { const g = geo(r); P = g.attributes.position.array; Q = g.attributes.color.array; I = g.index && g.index.array; M = r.m.elements; }
      const nq = r.libre ? 4 : geo(r).attributes.color.itemSize, uno = r.libre || !(Q instanceof Float32Array) ? 1 : 255, T = (I ? I.length : P.length / 3) / 3; for (let i = 0; i < T; i++) {
        const V = []; let fuera = [0, 0, 0, 0, 0, 0]; for (let j = 0; j < 3; j++) { const k = I ? I[i * 3 + j] : i * 3 + j; let x = P[k * 3], yy = P[k * 3 + 1], z = P[k * 3 + 2]; if (M) { const X = M[0] * x + M[4] * yy + M[8] * z + M[12], Y = M[1] * x + M[5] * yy + M[9] * z + M[13]; z = M[2] * x + M[6] * yy + M[10] * z + M[14]; x = X; yy = Y; } const hh = (yy - y) * 10; if (hh < 2.1) fuera[0]++; if (hh > 3.4) fuera[1]++; const dx = x * 10 - o[0], dz = z * 10 - o[1], a = dx * u[0] + dz * u[1], b = dx * n[0] + dz * n[1]; if (a < 0) fuera[2]++; if (a > 10) fuera[3]++; if (b < 0.4) fuera[4]++; if (b > fondo) fuera[5]++; V.push([a, b, hh]); }
        if (fuera.includes(3)) continue; const k = (I ? I[i * 3] : i * 3) * nq; R.push({ V, r, c: [Q[k] * uno, Q[k + 1] * uno, Q[k + 2] * uno] });
      }
    } return R;
  }
  // Lo primero que se encuentra al mirar de frente hacia el lado, a esa distancia y altura: { b, c: color, r: de qué edificio }
  function rayo(T, a, hh) {
    let m = null; for (const t of T) { const [A, B, D] = t.V, d = (B[0] - A[0]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[0] - A[0]); if (Math.abs(d) < 1e-7) continue; const p = ((a - A[0]) * (D[2] - A[2]) - (hh - A[2]) * (D[0] - A[0])) / d, q = ((B[0] - A[0]) * (hh - A[2]) - (B[2] - A[2]) * (a - A[0])) / d; if (p < -1e-4 || q < -1e-4 || p + q > 1.0001) continue; const b = A[1] + (B[1] - A[1]) * p + (D[1] - A[1]) * q; if (b > 0.4 && (!m || b < m.b)) m = { b, c: t.c, r: t.r }; } return m;
  }
  // Un trozo de pared lisa, de una sola casa y un solo color, sin ventanas ni balcones delante: { a, b, k: cuánto se tuerce, h }
  function liso(T, fondo) {
    for (const hc of [2.75, 3, 2.55]) for (let a = 0.3 + ANCHO / 2; a < 9; a += 0.3) {
      const F = []; let bien = true; for (let j = -1; j <= 1 && bien; j++) for (let i = -2; i <= 2 && bien; i++) { const q = rayo(T, a + (i * (ANCHO + 0.12)) / 4, hc + (j * (ALTO + 0.1)) / 2); if (!q || q.b > fondo) bien = false; else F.push([i, q]); } if (!bien) continue;
      const b = F.reduce((s, q) => s + q[1].b, 0) / 15, k = F.reduce((s, [i, q]) => s + i * q.b, 0) / 30, c = F[0][1].c; if (Math.abs(k) > 0.16 || F.some(([i, q]) => q.r !== F[0][1].r || Math.abs(q.b - b - k * i) > 0.012 || q.c.some((w, j) => Math.abs(w - c[j]) > 16))) continue; const S = (k * 4) / (ANCHO + 0.12); if (T.some(({ V }) => { const m = (j, f) => f(V[0][j], V[1][j], V[2][j]); return m(0, Math.max) > a - 0.75 && m(0, Math.min) < a + 0.75 && m(2, Math.max) > hc - 0.42 && m(2, Math.min) < hc + 0.38 && V.some((q) => q[1] < b + S * (q[0] - a) - 0.04); })) continue; /* un farol o una reja, delante */ return { a, b, k: S, h: hc };
    } return null;
  }
  // Los rótulos de una esquina, brazo a brazo. Devuelve false si aún no ha acabado
  function levanta(g, q) {
    const vas = q.vas || (q.vas = { i: 0, L: [] }), n = q.brazos.length;
    if (vas.i < n * 2) { // cada vez, un lado de un brazo: primero, el de la derecha según se entra
      const B = q.brazos[vas.i >> 1], p = aMetros(g.e, B.s), w = aMetros(g.e, Math.max(0, Math.min(g.L, B.s + B.d * 5))), l = Math.hypot(w[0] - p[0], w[1] - p[1]) || 1, u = [(w[0] - p[0]) / l, (w[1] - p[1]) / l], s = vas.i % 2 ? -1 : 1, nn = [-u[1] * s, u[0] * s], y = suelo((p[0] + u[0] * 2.5) * E, (p[1] + u[1] * 2.5) * E), fondo = g.f + 2.6, T = paredes(p, u, nn, y, fondo); if (!T) return false;
      const m = T.length ? liso(T, fondo) : null; if (m) { const r = Math.hypot(1, m.k), N = [(-nn[0] + u[0] * m.k) / r, (-nn[1] + u[1] * m.k) / r]; vas.L.push({ n: g.n, x: p[0] + u[0] * m.a + nn[0] * m.b, z: p[1] + u[1] * m.a + nn[1] * m.b, y: y * 10 + m.h, N, w: ANCHO, h: ALTO }); vas.i += 2 - (vas.i % 2); } else vas.i++; if (vas.i < n * 2) return false;
    }
    if (!vas.L.length && (q.cruce || !g.E.some((e) => e.cruce))) otra: for (const B of q.brazos) for (const s of [1, -1]) { // sin pared: un pilarete, uno por esquina
      const p = aMetros(g.e, B.s), w = aMetros(g.e, Math.max(0, Math.min(g.L, B.s + B.d * 4))), l = Math.hypot(w[0] - p[0], w[1] - p[1]) || 1, u = [(w[0] - p[0]) / l, (w[1] - p[1]) / l], nn = [-u[1] * s, u[0] * s], x = p[0] + u[0] * 1.3 + nn[0] * (g.f + 0.45), z = p[1] + u[1] * 1.3 + nn[1] * (g.f + 0.45);
      if ([[0, 0], [0.75, 0], [-0.75, 0], [0, 0.4], [0.6, 0.4], [-0.6, 0.4], [0, -0.25], [0.6, -0.25], [-0.6, -0.25]].some(([a, b]) => ocupado((x + u[0] * a + nn[0] * b) * E, (z + u[1] * a + nn[1] * b) * E)) || pilares.some((o) => Math.hypot(o.x - x, o.z - z) < 2.6)) continue;
      const P = { x, z, u, nn, y: suelo(x * E, z * E) * 10 }; pilares.push(P); q.pilar = P; for (const c of [-1, 1]) vas.L.push({ n: g.n, x: x + nn[0] * 0.135 * c, z: z + nn[1] * 0.135 * c, y: P.y + 1.18, N: [nn[0] * c, nn[1] * c], w: 0.92, h: 0.46 }); break otra;
    }
    q.L = vas.L; q.vas = null; return true;
  }
  const bloque = (M, a, b, h0, h1, col, tapa = col) => { const p = (x, y, k) => [x, k, y]; M.quad(p(-a, b, h0), p(a, b, h0), p(a, b, h1), p(-a, b, h1), [0, 0, 1], col, CAPA.cal); M.quad(p(-a, -b, h0), p(a, -b, h0), p(a, -b, h1), p(-a, -b, h1), [0, 0, -1], col, CAPA.cal); for (const s of [-1, 1]) M.quad(p(a * s, -b, h0), p(a * s, b, h0), p(a * s, b, h1), p(a * s, -b, h1), [s, 0, 0], col, CAPA.cal); M.quad(p(-a, -b, h1), p(a, -b, h1), p(a, b, h1), p(-a, b, h1), [0, 1, 0], tapa, CAPA.cal); };
  function pilarete(P) { const M = new Malla({ o: [P.x, P.z], u: P.u, n: P.nn, baja: 0.35 }); bloque(M, 0.56, 0.15, 0, 0.42, 0xC9B48A, 0xCDBB97); bloque(M, 0.52, 0.12, 0.42, 1.46, 0xF2EADA); bloque(M, 0.58, 0.17, 1.46, 1.54, 0xB9603A); const d = M.datos(); for (let i = 1; i < d.pos.length; i += 3) d.pos[i] += (P.y - 0.13) * E; return d; }
  function monta(V) {
    const clave = V.map((q) => q.id).join(); if (clave === dibujado) return; dibujado = clave; if (malla) { bulto.remove(malla); malla.geometry.dispose(); malla = null; } if (obra) { bulto.remove(obra); obra.geometry.dispose(); obra = null; } const pil = V.filter((q) => q.pilar).map((q) => pilarete(q.pilar)); if (pil.length) { obra = new THREE.Mesh(aGeo(pil), mat); obra.castShadow = obra.receiveShadow = true; bulto.add(obra); }
    const L = V.flatMap((q) => q.L); if (!L.length) { avisa(true); return; } const pn = lienzo(), nombres = [...new Set(L.map((q) => q.n))].slice(0, NOMBRES); // los más cercanos, delante
    for (let i = 0; i < celdas.length; i++) if (celdas[i] && !nombres.includes(celdas[i])) celdas[i] = ''; for (const n of nombres) if (!celdas.includes(n)) { let i = 0; while (celdas[i]) i++; celdas[i] = n; pn.celda(i); }
    const P = [], N = [], T = [], I = []; for (const q of L) {
      const c = celdas.indexOf(q.n); if (c < 0) continue; const [nx, nz] = q.N, a = [nz, -nx], g = GRUESO, u0 = (c % 2) / 2, v1 = 1 - (c >> 1) / (NOMBRES / 2), e = 0.0012, pt = (i, j, f) => [(q.x + a[0] * i * (q.w / 2) + nx * f) * E, (q.y + j * (q.h / 2)) * E, (q.z + a[1] * i * (q.w / 2) + nz * f) * E], cara = (V, no, uv) => { const k = P.length / 3; V.forEach((p, i) => { P.push(...p); N.push(...no); T.push(...uv[i]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, U = [u0 + e, u0 + 0.5 - e], W = [v1 - 2 / NOMBRES + e, v1 - e];
      cara([pt(-1, -1, g), pt(1, -1, g), pt(1, 1, g), pt(-1, 1, g)], [nx, 0, nz], [[U[0], W[0]], [U[1], W[0]], [U[1], W[1]], [U[0], W[1]]]); const b = [u0 + 0.006, v1 - 0.012], bb = [b, b, b, b]; // el canto, del azul de la orla
      cara([pt(-1, -1, 0), pt(-1, -1, g), pt(-1, 1, g), pt(-1, 1, 0)], [-a[0], 0, -a[1]], bb); cara([pt(1, -1, g), pt(1, -1, 0), pt(1, 1, 0), pt(1, 1, g)], [a[0], 0, a[1]], bb); cara([pt(-1, 1, g), pt(1, 1, g), pt(1, 1, 0), pt(-1, 1, 0)], [0, 1, 0], bb); cara([pt(-1, -1, 0), pt(1, -1, 0), pt(1, -1, g), pt(-1, -1, g)], [0, -1, 0], bb);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); malla = new THREE.Mesh(geo, pn.m); malla.receiveShadow = true; bulto.add(malla); avisa(!!pil.length);
  }
  // En cada imagen, un poco: una calle, un lado de una esquina o una casa. x, z: dónde se está, en metros. Devuelve si queda algo por hacer
  function paso(x, z) {
    bulto.visible = true; if (!C.length) return false; if (donde && !pend && Math.hypot(donde[0] - x, donde[1] - z) < 2.5) return false; donde = [x, z]; const V = []; pend = 0;
    for (const g of C) { const [a, b, c, d] = g.caja; if (x < a - CERCA || x > c + CERCA || z < b - CERCA || z > d + CERCA) continue; if (!g.E) { if (pend) continue; g.E = esquinas(t, g); g.E.forEach((q, i) => { q.id = `${C.indexOf(g)}.${i}`; const m = aMetros(g.e, (q.s0 + q.s1) / 2); q.x = m[0]; q.z = m[1]; }); pend++; } for (const q of g.E) { const l = Math.hypot(q.x - x, q.z - z); if (l < CERCA) V.push([l, g, q]); } }
    V.sort((a, b) => a[0] - b[0]); for (const [, g, q] of V) if (!q.L) { if (!pend || q.vas) levanta(g, q); pend = 1; break; }
    monta(V.filter((q) => q[2].L && q[2].L.length).map((q) => q[2])); return pend > 0;
  }

  return {
    pon(p) { t = p; C = callejero(t); estoy = null; ultima = ''; donde = null; pend = 0; pilares = []; dibujado = ''; for (const e of puestos.values()) e.el.remove(); puestos.clear(); siembra(); if (malla) { bulto.remove(malla); malla.geometry.dispose(); malla = null; } if (obra) { bulto.remove(obra); obra.geometry.dispose(); obra = null; } },
    arriba, paso, get hay() { return C.length > 0; }, fuera() { bulto.visible = false; donde = null; }, // fuera: se ha dejado de pasear
    calle(x, z) { estoy = enQueCalle(C, x, z, estoy); return estoy ? estoy.n : ''; }, en(x, z) { const g = enQueCalle(C, x, z); return g ? g.n : ''; },
    choca(x, z, r) { return pilares.some((o) => { const a = x * 10 - o.x, b = z * 10 - o.z; return Math.abs(a * o.u[0] + b * o.u[1]) < 0.58 + r * 10 && Math.abs(a * o.nn[0] + b * o.nn[1]) < 0.17 + r * 10; }); },
    luz(V) { lamp = V.lamp; alumbra(); }, get dbg() { return { C, anclas, pilares, celdas, puestos, get malla() { return malla; } }; },
    suelta() { raiz.remove(); if (malla) malla.geometry.dispose(); if (obra) obra.geometry.dispose(); grupo.remove(bulto); if (panel) { panel.tex.dispose(); panel.m.dispose(); panel = null; } },
  };
}
