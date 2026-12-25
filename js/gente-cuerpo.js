// El cuerpo de los personajes: lee gente/cuerpos.bin, mezcla las formas de cada uno, le pone la ropa y el pelo
// y devuelve una sola malla con tres niveles de detalle. No dibuja nada: eso es de gente-dibujo.js.
// Los cuerpos, la ropa y los peinados salen de MakeHuman (CC0); cómo se preparan está en tools/gente/.

const TIPOS = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array };
let K = null, espera = null; // el maniquí ya leído

export async function cargaCuerpos(url) {
  if (K) return K;
  if (!espera) espera = (async () => {
    const r = await fetch(url); if (!r.ok) throw new Error('No se han podido leer los personajes');
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), D = new Uint8Array(buf, 4 + n);
    K = prepara(H, D); return K;
  })();
  try { return await espera; } catch (e) { espera = null; throw e; }
}
export const cuerpos = () => K;

// Los arrays van por planos y en diferencias (ver tools/gente/empaqueta.py)
function lee(D, [o, n, c, t, dif]) {
  const A = new TIPOS[t](n * c), w = t.endsWith('8') ? 1 : 2;
  for (let k = 0; k < c; k++) {
    const p = o + k * n * w; let x = 0;
    for (let i = 0; i < n; i++) { let v = D[p + i]; if (w === 2) v |= D[p + n + i] << 8; if (dif) { v = v & 1 ? -((v + 1) >> 1) : v >> 1; x += v; } else x = v; A[i * c + k] = x; }
  }
  return A;
}
function prepara(H, D) {
  const k = { huesos: H.huesos, H, D, jaula: lee(D, H.jaula.v), je: H.jaula.e, tri: lee(D, H.jaula.t), jun: H.jun, cu: {}, ca: {}, cuerpo: {}, p: {} };
  k.n = k.jaula.length / 3; k.nj = k.jun.length / 3;
  for (const z in H.cuerpo) { const c = H.cuerpo[z]; k.cuerpo[z] = { c: lee(D, c.c), uv: lee(D, c.uv), si: lee(D, c.si), sw: lee(D, c.sw), lod: c.lod.map((x) => lee(D, x)) }; }
  return k;
}
const forma = (g, n) => { const h = K.H[g][n]; if (!h) return null; if (!K[g][n]) K[g][n] = { v: lee(K.D, h.v), e: h.e, j: h.j, i: h.i ? lee(K.D, h.i) : null }; return K[g][n]; };
export const pieza = (n) => { if (n === 'medias') return medias(); if (n === 'calzon') return calzon(); const h = K.H.p[n]; if (!h) return null; if (!K.p[n]) { const g = (x) => (x ? lee(K.D, x) : null); K.p[n] = { ...h, nom: n, t: g(h.t), bc: g(h.bc), of: g(h.of), uv: g(h.uv), si: g(h.si), sw: g(h.sw), we: g(h.we), al: g(h.al), lod: h.lod.map(g), tapa: g(h.tapa) }; if (/^(faja|cinturon)$/.test(n)) suelta(K.p[n]); if (/^(abrigo|gabardina)$/.test(n)) { K.p[n].cerrado = K.p[n].tapa.slice(); cierra(K.p[n]); /* las faldas de debajo siguen contando con lo que tapaba antes */ } else if (K.p[n].falda && K.p[n].tapa && ruedo(K.p[n]) < BAJO_RODILLA) { K.p[n].antes = K.p[n].tapa.slice(); cierra(K.p[n], 0); } } return K.p[n]; };
// Las medias de los futbolistas: no están entre las prendas guardadas. Son la propia pierna, del tobillo a la rodilla, dos milímetros por fuera
function medias() {
  if (K.p.medias) return K.p.medias; const e = K.je * 0.1, A = K.jaula, N = new Float32Array(K.n * 3), P = Float32Array.from(A, (v) => v * e); normales(P, K.tri, N, null); let base = 1e9; for (let i = 1; i < P.length; i += 3) base = Math.min(base, P[i]);
  const t = [], of = [], uv = [], si = [], sw = [], lod = [[], [], []]; let n = 0;
  for (const z in K.cuerpo) { const g = K.cuerpo[z], num = new Int32Array(g.c.length).fill(-1); for (let i = 0; i < g.c.length; i++) { const c = g.c[i], y = P[c * 3 + 1] - base; if (y > 0.5 || y < 0.05 || Math.abs(P[c * 3]) > 0.3) continue; num[i] = n++; t.push(c, c, c); const h = Math.min(1, (0.5 - y) / 0.02) * 0.0025 + 0.0012; of.push(N[c * 3] * h, N[c * 3 + 1] * h, N[c * 3 + 2] * h); uv.push(g.uv[i * 2], g.uv[i * 2 + 1]); for (let k = 0; k < 4; k++) { si.push(g.si[i * 4 + k]); sw.push(g.sw[i * 4 + k]); } } g.lod.forEach((T, k) => { for (let i = 0; i < T.length; i += 3) { const a = num[T[i]], b = num[T[i + 1]], c = num[T[i + 2]]; if (a >= 0 && b >= 0 && c >= 0) lod[k].push(a, b, c); } }); }
  return (K.p.medias = { nom: 'medias', t: Uint16Array.from(t), bc: new Uint8Array(n * 2), of: Float32Array.from(of), uv: Uint16Array.from(uv), si: Uint8Array.from(si), sw: Uint8Array.from(sw), we: null, al: null, lod, tapa: null, e: 10, m: [1, 1], tipo: 1, orden: 0 });
}
// El calzón de los futbolistas: el pantalón corto, que js/gente-dibujo.js corta por encima de la rodilla. Lo que deja al aire ya no cuenta como tapado
function calzon() {
  if (K.p.calzon) return K.p.calzon; const p = pieza('corto_m'), e = K.je * 0.1, A = K.jaula, tapa = p.tapa && p.tapa.slice(); let base = 1e9; for (let i = 1; i < A.length; i += 3) base = Math.min(base, A[i] * e);
  if (tapa) for (let i = 0; i < K.n; i++) if (A[i * 3 + 1] * e - base < 0.66) tapa[i >> 3] &= ~(1 << (i & 7)); return (K.p.calzon = { ...p, nom: 'calzon', tapa });
}
// La faja y el cinturón rozan las manos del maniquí, y una parte se iba detrás de ellas al alzar los brazos: que se queden en la cintura
function suelta(p) { const brazo = K.huesos.map((h) => /arm|hand|dedos|pulgar/.test(h)), cintura = K.huesos.indexOf('spine_01'); for (let i = 0; i < p.si.length; i += 4) { let w = 0, m = -1; for (let k = 0; k < 4; k++) if (brazo[p.si[i + k]]) { w += p.sw[i + k]; p.sw[i + k] = 0; } else if (p.sw[i + k] && (m < 0 || p.sw[i + k] > p.sw[i + m])) m = k; if (!w) continue; if (m < 0) { m = 0; p.si[i] = cintura; } p.sw[i + m] += w; } }

// Altura de un punto de la prenda y de su bajo, sobre el maniquí (dm)
const altura = (p, i) => { const v = p.bc[i * 2] / 255, w = p.bc[i * 2 + 1] / 255, y = (k) => K.jaula[p.t[i * 3 + k] * 3 + 1]; return (y(0) * (1 - v - w) + y(1) * v + y(2) * w) * K.je + p.of[i * 3 + 1] * p.e; };
function ruedo(p) { if (p.ruedo == null) { p.ruedo = 1e9; for (let i = 0; i < p.t.length / 3; i++) p.ruedo = Math.min(p.ruedo, altura(p, i)); } return p.ruedo; }
// Un abrigo cerrado y las faldas por debajo de la rodilla tapan las piernas enteras, también por dentro, hasta cerca del bajo: al dar el paso y al sentarse asomaba la rodilla a través de la tela
const BAJO_RODILLA = -4;
function cierra(p, deja = 0.45) {
  const pierna = K.huesos.map((h) => /thigh|calf/.test(h)), y = (ruedo(p) + deja) / K.je;
  for (const z in K.cuerpo) { const g = K.cuerpo[z]; g.c.forEach((c, i) => { let w = 0; for (let k = 0; k < 4; k++) if (pierna[g.si[i * 4 + k]]) w += g.sw[i * 4 + k]; if (w > 127 && K.jaula[c * 3 + 1] > y) p.tapa[c >> 3] |= 1 << (c & 7); }); }
}

// Rasgos con dos sentidos: de -1 a 1
export const RASGOS = {
  cabeza: ['cabeza_menos', 'cabeza_mas'], relleno: ['cara_delgada', 'cara_llena'], nariz: ['nariz_menos', 'nariz_mas'], aleta: ['nariz_fina', 'nariz_ancha'], perfil: ['nariz_respingona', 'nariz_aguilena'], punta: [null, 'nariz_caida'],
  menton: ['menton_menos', 'menton_mas'], mandibula: ['menton_fino', 'menton_ancho'], pomulos: [null, 'pomulos_mas'], mejillas: ['mejillas_menos', 'mejillas_mas'], ojos: ['ojos_menos', 'ojos_mas'], separacion: ['ojos_juntos', 'ojos_separados'], inclina: ['ojos_caidos', 'ojos_rasgados'], parpado: [null, 'parpado'], ojeras: [null, 'ojeras'],
  cejas: ['cejas_bajas', 'cejas_altas'], arco: ['cejas_tristes', 'cejas_arco'], boca: ['boca_menos', 'boca_mas'], labios: ['labios_finos', 'labios_gruesos'], orejas: [null, 'orejas_mas'], soplillo: [null, 'orejas_soplillo'], frente: ['frente_menos', 'frente_mas'], papada: [null, 'papada'], arrugas: [null, 'arrugas'], cuello: ['cuello_menos', 'cuello_mas'], sonrisa: [null, 'sonrisa'],
};
const OVALOS = ['', 'cara_redonda', 'cara_ovalada', 'cara_cuadrada', 'cara_triangular', 'cara_larga'];

// Posición de la jaula y de las articulaciones, en metros y con los pies en el suelo.
// f: { torso: con el torso al aire, hombre 0..1, edad: 0 niño · 1 joven · 2 mayor, peso, musculo, alto (-1..1), pecho (-1..1), ovalo, cara: {rasgo: -1..1} }
export function moldea(f) {
  const V = new Float32Array(K.n * 3), J = Float32Array.from(K.jun), e = K.je; for (let i = 0; i < V.length; i++) V[i] = K.jaula[i] * e;
  const suma = (g, n, w) => {
    if (!n || Math.abs(w) < 1e-4) return; const q = forma(g, n); if (!q) return; const s = q.e * w, v = q.v;
    if (q.i) { for (let i = 0; i < q.i.length; i++) { const k = q.i[i] * 3; V[k] += v[i * 3] * s; V[k + 1] += v[i * 3 + 1] * s; V[k + 2] += v[i * 3 + 2] * s; } } else for (let i = 0; i < V.length; i++) V[i] += v[i] * s;
    if (q.j) for (let i = 0; i < J.length; i++) J[i] += q.j[i] * w;
  };
  const h = f.hombre || 0, m = 1 - h, ed = f.edad == null ? 1 : f.edad, ni = Math.max(0, 1 - ed), vi = Math.max(0, ed - 1), ad = 1 - ni * 0.55, par = (a, b, x) => { suma('cu', a[0], -Math.min(0, x) * m * ad); suma('cu', a[1], Math.max(0, x) * m * ad); suma('cu', b[0], -Math.min(0, x) * h * ad); suma('cu', b[1], Math.max(0, x) * h * ad); };
  suma('cu', 'hombre', h); suma('cu', 'nina', ni * m); suma('cu', 'nino', ni * h); suma('cu', 'vieja', vi * m); suma('cu', 'viejo', vi * h);
  par(['f_flaca', 'f_gorda'], ['m_flaco', 'm_gordo'], f.peso || 0); par(['f_floja', 'f_fuerte'], ['m_flojo', 'm_fuerte'], f.musculo || 0); par(['f_baja', 'f_alta'], ['m_bajo', 'm_alto'], (f.alto || 0) * 0.45);
  if (ni < 0.5) { suma('cu', 'pecho_menos', -Math.min(0, f.pecho || 0) * m); suma('cu', 'pecho_mas', Math.max(0, f.pecho || 0) * m); }
  suma('ca', OVALOS[f.ovalo || 0], 0.8); for (const r in f.cara || {}) { const x = f.cara[r], q = RASGOS[r]; if (q) suma('ca', x < 0 ? q[0] : q[1], Math.abs(x)); }
  if (f.tacon) for (const l of ['_l', '_r']) levanta(V, J, l, f.tacon);
  for (let i = 0; i < V.length; i++) V[i] *= 0.1; for (let i = 0; i < J.length; i++) J[i] *= 0.1;
  return { V, J };
}

// Con tacón, el pie va en punta: gira g por el tobillo y los dedos vuelven a quedar planos. Es la misma cuenta que levanta() en tools/gente/piezas5.py
const PASO = 1.3224; // del tobillo a la bola del pie, en el cuerpo con el que se hicieron los zapatos (dm)
function levanta(V, J, l, g) {
  const a = K.huesos.indexOf('foot' + l) * 3, b = K.huesos.indexOf('ball' + l) * 3, A = [J[a], J[a + 1], J[a + 2]], B = [J[b], J[b + 1], J[b + 2]], n = Math.hypot(B[0] - A[0], B[2] - A[2]), fx = (B[0] - A[0]) / n, fz = (B[2] - A[2]) / n, e = Math.hypot(n, B[1] - A[1]) / PASO, sg = Math.sign(A[0]);
  const s3 = (x, y, v) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t); }, gira = (P, C, w) => { const u = (P[0] - C[0]) * fx + (P[2] - C[2]) * fz, y = P[1] - C[1], c = Math.cos(w), n = Math.sin(w), d = u * c + y * n - u; P[0] += fx * d; P[2] += fz * d; P[1] += -u * n + y * c - y; };
  const B1 = B.slice(); gira(B1, A, g); const P = [0, 0, 0];
  for (let i = 0; i < V.length; i += 3) {
    if (V[i] * sg <= 0 || V[i + 1] > A[1] + 0.42 * e) continue; P[0] = V[i]; P[1] = V[i + 1]; P[2] = V[i + 2];
    const k = s3(A[1] + 0.42 * e, A[1] - 0.22 * e, P[1]), kb = s3(-0.3 * e, 0.12 * e, (P[0] - B[0]) * fx + (P[2] - B[2]) * fz) * k; gira(P, A, g * k); gira(P, B1, -g * kb); V[i] = P[0]; V[i + 1] = P[1]; V[i + 2] = P[2];
  }
  J[b] = B1[0]; J[b + 1] = B1[1]; J[b + 2] = B1[2];
}

// lista: [{ p: pieza, capa, tipo, color, color2, dib, extra }] sobre el cuerpo ya moldeado
export function viste(f, lista, piel) {
  const { V, J } = moldea(f), P = [];
  // Lo que queda debajo de cada prenda no se dibuja: ni la piel ni la ropa de más adentro
  const cubre = (o, antes) => { const M = new Uint8Array(K.n); let hay = 0; for (const q of lista) if (q.p.tapa && q !== o && (!o || q.p.orden > o.p.orden || (o.p.zap && q.p.suelto)) && !(o && o.p.suelto && (q.p.zap || q.p.tex === 'calzado'))) { // el bajo de un pantalón ancho va por fuera del zapato, y la caña de la bota, por dentro
    hay = 1; const corte = q.corta ? q.corta / K.je : -1e9, tapa = (o && o.p.falda && q.p.cerrado) || (antes && q.p.antes) || q.p.tapa; for (let i = 0; i < K.n; i++) if (tapa[i >> 3] & (1 << (i & 7)) && K.jaula[i * 3 + 1] > corte) M[i] = 1; } return hay ? M : null; }; // lo remetido no tapa la falda
  const CE = new Map(), ceñida = (o) => { if (!CE.has(o)) CE.set(o, ensancha(cubre(o))); return CE.get(o); }; // cuánto se ciñe cada prenda por ir debajo de otra
  const debajo = (o) => { const M = cubre(o); if (!M || !o) return M; const E = M.slice(), T = K.tri; for (let i = 0; i < T.length; i += 3) if (!(M[T[i]] && M[T[i + 1]] && M[T[i + 2]])) E[T[i]] = E[T[i + 1]] = E[T[i + 2]] = 0; return E; }; // entre prendas, un anillo más de margen
  const oculto = debajo(null) || new Uint8Array(K.n), sinHuecos = (o, M) => { const F = cierra2(cubre(o, 1) || new Uint8Array(K.n)); if (M) for (let i = 0; i < M.length; i++) if (M[i]) F[i] = 1; return F; }, bajo = sinHuecos(null, oculto); // con mallas sencillas, una rendija de piel entre dos prendas se estira y asoma. La pantorrilla, del bajo de la falda al zapato, no es una rendija
  // normales de la jaula: sirven para el cuerpo y no dejan costuras
  const NJ = new Float32Array(K.n * 3); normales(V, K.tri, NJ, null);
  let nv = 0; for (const z in K.cuerpo) { P.push({ z: K.cuerpo[z], n: K.cuerpo[z].c.length, o: nv }); nv += K.cuerpo[z].c.length; }
  if (f.torso) { const t = torso(); P.push({ z: t, n: t.c.length, o: nv }); nv += t.c.length; }
  for (const o of lista) { P.push({ q: o, n: o.p.t.length / 3, o: nv }); nv += o.p.t.length / 3; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), capa = new Uint8Array(nv * 4), c1 = new Uint8Array(nv * 4), c2 = new Uint8Array(nv * 4), dib = new Uint16Array(nv * 2), par = new Int8Array(nv * 4);
  const L = [[], [], []], esc = 1 - Math.max(0, 1 - (f.edad == null ? 1 : f.edad)) * 0.28, pq = forma('ca', 'parpadeo'), cierra = new Float32Array(K.n * 3); for (let i = 0; i < pq.i.length; i++) for (let k = 0; k < 3; k++) cierra[pq.i[i] * 3 + k] = pq.v[i * 3 + k] * pq.e * 0.1;
  const N = new Float32Array(nv * 3), quad = (A, o, n, v) => { for (let i = o * 4; i < (o + n) * 4; i += 4) { A[i] = v[0]; A[i + 1] = v[1]; A[i + 2] = v[2]; A[i + 3] = v[3]; } };
  const empuje = new Float32Array(K.n), peso = (g) => (!g.q ? 0 : g.q.p.sobre || g.q.tipo === 2 ? 2 : 1); // lo que se aparta una prenda para que quepa la de debajo; el pelo y lo que va sobre la ropa, los últimos
  for (const g of [...P].sort((a, b) => peso(a) - peso(b))) {
    const o = g.o, n = g.n;
    if (g.z) {
      const c = g.z.c; for (let i = 0; i < n; i++) { const a = c[i] * 3, b = (o + i) * 3; for (let k = 0; k < 3; k++) { pos[b + k] = V[a + k] - NJ[a + k] * ((g.z.mete || 0) + (oculto[c[i]] ? 0.006 : 0)); /* la piel que queda bajo el borde de la ropa, hacia dentro, para que no asome */ N[b + k] = NJ[a + k]; par[(o + i) * 4 + k] = Math.max(-127, Math.min(127, Math.round(cierra[a + k] * 6000))); } }
      uv.set(g.z.uv, o * 2); si.set(g.z.si, o * 4); sw.set(g.z.sw, o * 4); quad(capa, o, n, [piel.capa, 0, piel.barba, piel.labios]); quad(c1, o, n, piel.tono); quad(c2, o, n, piel.pelo);
      g.z.lod.forEach((t, k) => { const R = L[k]; const O = k ? bajo : oculto; for (let i = 0; i < t.length; i += 3) if (!(O[c[t[i]]] && O[c[t[i + 1]]] && O[c[t[i + 2]]])) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); });
    } else {
      const { p } = g.q, al = g.q.aplasta ? new Float32Array(n) : null, enc = p.tipo === 1 ? ceñida(g.q) : null, ropa = p.tipo === 1 && p.orden >= 3 && p.orden < 5 && !p.falda && !p.zap && !p.sobre && p.tex !== 'remetida' && !g.q.corta, fuera = p.tipo === 1 && !!p.tapa && !p.sobre && (p.zap || (p.orden >= 5 && p.orden < 8.4)), gr = p.sobre || ropa || fuera ? grueso(lista, g.q, esc, ropa || p.zap, fuera && ceñida) : null; // un abrigo o una bota, por fuera de lo que llevan debajo, que ya va ceñido
      let e = p.e * 0.1 * esc * (g.q.holgura || 1); const e0 = e;
      for (let i = 0; i < n; i++) {
        const a = p.t[i * 3] * 3, b = p.t[i * 3 + 1] * 3, c = p.t[i * 3 + 2] * 3, v = p.bc[i * 2] / 255, w = p.bc[i * 2 + 1] / 255, u = 1 - v - w, q = (o + i) * 3;
        if (al) { const y = (K.jaula[a + 1] * u + K.jaula[b + 1] * v + K.jaula[c + 1] * w) * K.je + p.of[i * 3 + 1] * p.e, t = Math.min(1, Math.max(0, (y - g.q.aplasta + 0.42) / 0.42)); al[i] = y; e = e0 * (1 - 0.92 * t * t * (3 - 2 * t)); } // bajo el sombrero, el pelo va pegado a la cabeza
        else if (enc) e = e0 * (1 - 0.72 * (enc[a / 3] * u + enc[b / 3] * v + enc[c / 3] * w)); // lo que va debajo de otra prenda se ciñe al cuerpo, para que no asome
        if (g.q.corta && deBrazo(p, i) < 90) { const y = (K.jaula[a + 1] * u + K.jaula[b + 1] * v + K.jaula[c + 1] * w) * K.je, t = Math.min(1, Math.max(0, (g.q.corta + 0.95 - y) / 0.5)); e = Math.min(e, e0 * (1 - 0.85 * t)); } // se mete por dentro de la cintura
        for (let k = 0; k < 3; k++) { pos[q + k] = V[a + k] * u + V[b + k] * v + V[c + k] * w + p.of[i * 3 + k] * e; par[(o + i) * 4 + k] = Math.max(-127, Math.min(127, Math.round((cierra[a + k] * u + cierra[b + k] * v + cierra[c + k] * w) * 6000 * (p.sinCerrar ? 0 : 1)))); }
        if (gr) { // el pelo suelto, los collares o las correas van por fuera de la ropa, por gruesa que sea
          const h = (NJ[a] * u + NJ[b] * v + NJ[c] * w) * p.of[i * 3] * e + (NJ[a + 1] * u + NJ[b + 1] * v + NJ[c + 1] * w) * p.of[i * 3 + 1] * e + (NJ[a + 2] * u + NJ[b + 2] * v + NJ[c + 2] * w) * p.of[i * 3 + 2] * e, em = p.sobre || p.tipo === 2 ? empuje[a / 3] * u + empuje[b / 3] * v + empuje[c / 3] * w : 0, t = gr[a / 3] * u + gr[b / 3] * v + gr[c / 3] * w + em, tapado = ropa && enc ? 1 - (enc[a / 3] * u + enc[b / 3] * v + enc[c / 3] * w) : 1, falta = p.tipo !== 2 ? Math.max(0, t + 0.004 - h) * tapado : Math.max(0, t - 0.013) * Math.min(1, Math.max(0, (t + 0.05 - h) / 0.03)); // el pelo, a medias; lo demás (collares, correas, cinturones, el bajo de una camiseta sobre el pantalón), justo lo que haga falta
          if (falta > 0 && fuera) for (const k of [a / 3, b / 3, c / 3]) if (falta > empuje[k]) empuje[k] = falta;
          if (falta > 0) for (let k = 0; k < 3; k++) pos[q + k] += (NJ[a + k] * u + NJ[b + k] * v + NJ[c + k] * w) * falta;
        }
        if (g.q.tipo === 2) { if (p.al) dib[(o + i) * 2] = p.al[i] * 64; continue; } const gi = (p.gira ? 1 : 0) ^ (g.q.gira ? 1 : 0); dib[(o + i) * 2 + gi] = Math.min(65535, (p.uv[i * 2] / 65535) * p.m[0] * 16384); dib[(o + i) * 2 + 1 - gi] = Math.min(65535, (p.uv[i * 2 + 1] / 65535) * p.m[1] * 16384);
      }
      normales(pos.subarray(o * 3, (o + n) * 3), p.lod[0], N.subarray(o * 3, (o + n) * 3), p.we);
      uv.set(g.q.uv || p.uv, o * 2); si.set(p.si, o * 4); sw.set(p.sw, o * 4); quad(capa, o, n, [g.q.capa, g.q.tipo, g.q.dib || 0, g.q.brillo == null ? 0 : g.q.brillo]); quad(c1, o, n, g.q.color); quad(c2, o, n, g.q.color2 || g.q.color);
      const corta = g.q.corta ? remete(p, g.q.corta) : null; // remetida por dentro de la falda
      if (al) { p.lod.forEach((t, k) => { const R = L[k]; for (let i = 0; i < t.length; i += 3) if (al[t[i]] < 8.3 || al[t[i + 1]] < 8.3 || al[t[i + 2]] < 8.3) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); }); continue; }
      const caña = p.tipo === 1 && p.orden <= 1 && !p.zap && !p.suelto ? lista.reduce((y, q) => Math.max(y, q.p.cana || -99), -99) : -99, dentro = (i) => caña > -99 && (K.jaula[p.t[i * 3] * 3 + 1] * (1 - (p.bc[i * 2] + p.bc[i * 2 + 1]) / 255) + (K.jaula[p.t[i * 3 + 1] * 3 + 1] * p.bc[i * 2] + K.jaula[p.t[i * 3 + 2] * 3 + 1] * p.bc[i * 2 + 1]) / 255) * K.je + p.of[i * 3 + 1] * p.e < caña; // lo que va dentro de la bota
      const gabán = p.falda && !p.cerrado && lista.find((q) => q.p.cerrado), tope = gabán ? (ruedo(p) > ruedo(gabán.p) ? -1e9 : ruedo(gabán.p) + 0.4) : 1e9, sube = (i) => altura(p, i) > tope; // de la falda, bajo un abrigo cerrado, solo se dibuja lo que cuelga por debajo
      const M = p.tipo < 2 || (p.tipo === 2 && p.orden === 8) ? debajo(g.q) : null, M2 = M && sinHuecos(g.q, cubre(g.q)), ve = (M, i) => { const j = i * 3; return M[p.t[j]] && M[p.t[j + 1]] && M[p.t[j + 2]] ? 0 : 1; };
      p.lod.forEach((t, k) => { const R = L[k]; for (let i = 0; i < t.length; i += 3) if (!(corta && corta[t[i]] && corta[t[i + 1]] && corta[t[i + 2]]) && !(gabán && sube(t[i]) && sube(t[i + 1]) && sube(t[i + 2])) && !(dentro(t[i]) && dentro(t[i + 1]) && dentro(t[i + 2]))) if (!M || ve(k > 1 ? M2 : M, t[i]) + ve(k > 1 ? M2 : M, t[i + 1]) + ve(k > 1 ? M2 : M, t[i + 2]) > (k ? 1 : 0)) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); });
    }
  }
  const velo = P.find((g) => g.q && g.q.p.tipo === 5 && g.q.p.orden === 9.5), pelo = P.filter((g) => g.q && g.q.tipo === 2); // el velo y la mantilla, por fuera del pelo que lleve
  if (velo && pelo.length) { const o = velo.o * 3, h = K.huesos.indexOf('head') * 3, A = pos.subarray(o, o + velo.n * 3); porFuera(A, pelo.map((g) => pos.subarray(g.o * 3, (g.o + g.n) * 3)), J[h + 1] + 0.05, J[h + 2] + 0.01); normales(A, velo.q.p.lod[0], N.subarray(o, o + velo.n * 3), velo.q.p.we); }
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127);
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < L[0].length; i++) { const y = pos[L[0][i] * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 1; i < pos.length; i += 3) pos[i] -= y0; for (let i = 1; i < J.length; i += 3) J[i] -= y0;
  // Con una falda de vuelo o un abrigo, las manos no caben pegadas al cuerpo: cuánto hay que separar los brazos (rad). La capa los lleva dentro
  const hu = (n) => K.huesos.indexOf(n) * 3, hm = hu('hand_l'), ho = hu('upperarm_l'), hx = Math.abs(J[hm]), hy = J[hm + 1], hz = J[hm + 2], brazo = K.huesos.map((h) => /clavicle|arm|hand|dedos|pulgar/.test(h)); let ancho = 0;
  for (const g of P) if (g.q && g.q.tipo === 1 && !g.q.p.zap && g.q.p.tex !== 'calzado') for (let i = g.o; i < g.o + g.n; i++) { const y = pos[i * 3 + 1] - hy, x = pos[i * 3]; if (x > ancho && y < 0.03 && y > -0.13 && Math.abs(pos[i * 3 + 2] - hz) < 0.1) { let w = 0; for (let k = 0; k < 4; k++) if (brazo[si[i * 4 + k]]) w += sw[i * 4 + k]; if (w < 60) ancho = x; } }
  const sep = conCapa(lista) ? 0 : Math.max(0, Math.min(0.34, (ancho + 0.03 - hx) / (J[ho + 1] - hy + 0.06)));
  const T = nv > 65535 ? Uint32Array : Uint16Array; return { sep, nv, pos, nor, uv, si, sw, capa, c1, c2, dib, par, lod: L.map((x) => new T(x)), J, alto: y1 - y0 };
}
// El torso, que en los vecinos va siempre vestido y no se guarda. Para las imágenes de los pasos sale de la jaula, un pelo por dentro
// de la piel que sí está, y se mueve como las prendas que lo cubren
function torso() {
  if (K.torso) return K.torso; const e = K.je * 0.1, A = K.jaula, X = [], W = []; let base = 1e9; for (let i = 1; i < A.length; i += 3) base = Math.min(base, A[i] * e); for (const n of ['camiseta_m', 'corto_m']) { const p = pieza(n); for (let i = 0; i < p.t.length / 3; i++) { const [a, b, c] = [0, 1, 2].map((k) => p.t[i * 3 + k] * 3), v = p.bc[i * 2] / 255, w = p.bc[i * 2 + 1] / 255; X.push([0, 1, 2].map((k) => (A[a + k] * (1 - v - w) + A[b + k] * v + A[c + k] * w) * e)); W.push([p.si, p.sw, i * 4]); } }
  const brazo = new Set(K.huesos.map((h, i) => (/arm|hand|dedos|pulgar/.test(h) ? i : -1))), num = new Int32Array(K.n).fill(-1), c = [], si = [], sw = [], tr = K.cuerpo.tronco, brazos = new Set(K.cuerpo.manos.c); for (let i = 0; i < tr.c.length; i++) if (brazo.has(tr.si[i * 4]) && tr.sw[i * 4] > 150) brazos.add(tr.c[i]); const punto = (y0, x0, z0) => { let m = 0, mv = 1e9; for (let i = 0; i < tr.c.length; i++) { const j = tr.c[i] * 3, d = Math.hypot(Math.abs(A[j] * e) - x0, A[j + 1] * e - base - y0, A[j + 2] * e - z0); if (d < mv) { mv = d; m = i; } } return m; }, pecho = punto(1.27, 0, 0.1), muslo = punto(0.58, 0.1, 0.08); // de dónde se toma el color de la piel
  for (let i = 0; i < K.n; i++) { const x = A[i * 3] * e, y = A[i * 3 + 1] * e, z = A[i * 3 + 2] * e, h = y - base; if (h < 0.52 || h > 1.47 || brazos.has(i)) continue; let m = 0, mv = 1e9; for (let k = 0; k < X.length; k++) { const q = X[k], d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < mv) { mv = d; m = k; } } const [a, b, o] = W[m]; if (mv > 0.003 || (h < 1.2 && Math.abs(x) > 0.19) || (brazo.has(a[o]) && b[o] > 140)) continue; num[i] = c.length; c.push(i); for (let k = 0; k < 4; k++) { si.push(a[o + k]); sw.push(b[o + k]); } }
  const T = []; for (let i = 0; i < K.tri.length; i += 3) { const t = [num[K.tri[i]], num[K.tri[i + 1]], num[K.tri[i + 2]]]; if (t[0] >= 0 && t[1] >= 0 && t[2] >= 0) T.push(...t); }
  const uv = new Uint16Array(c.length * 2); for (let i = 0; i < c.length; i++) { const p = A[c[i] * 3 + 1] * e - base < 0.86 ? muslo : pecho; uv[i * 2] = tr.uv[p * 2]; uv[i * 2 + 1] = tr.uv[p * 2 + 1]; } return (K.torso = { c: Uint16Array.from(c), uv, si: Uint8Array.from(si), sw: Uint8Array.from(sw), lod: [T, T, T], mete: 0.0025 });
}
// Cuánto de un punto de la prenda se mueve con el brazo (0 a 255)
const deBrazo = (p, i) => { const B = K.brazo || (K.brazo = K.huesos.map((h) => /arm|hand|dedos|pulgar/.test(h))); let w = 0; for (let k = 0; k < 4; k++) if (B[p.si[i * 4 + k]]) w += p.sw[i * 4 + k]; return w; };
// Lo que queda por debajo de la cintura, menos los brazos
function remete(p, y) {
  const n = p.t.length / 3, C = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = p.bc[i * 2] / 255, u = p.bc[i * 2 + 1] / 255, Y = (k) => K.jaula[p.t[i * 3 + k] * 3 + 1]; C[i] = (Y(0) * (1 - v - u) + Y(1) * v + Y(2) * u + (p.of[i * 3 + 1] * p.e) / K.je) * K.je <= y && deBrazo(p, i) < 170 ? 1 : 0; }
  return C;
}
const conCapa = (lista) => lista.some((q) => q.p.nom === 'capa');
// Cuánto abulta la ropa sobre cada punto del cuerpo, del cuello para abajo. La capa, no: el pelo largo queda dentro
function grueso(lista, o, esc, pierna, ceñida) { // pierna: solo cuentan los pantalones · ceñida: con lo que se ciñe cada una
  const G = new Float32Array(K.n), T = K.tri, alto = (i) => K.jaula[i * 3 + 1] * K.je; let hay = 0; if (o.p.tipo === 2 && conCapa(lista)) return null;
  for (const q of lista) {
    if (q.p.tipo !== 1 || q === o || (pierna && (q.p.orden !== 1 || q.p.zap || (o.p.zap && q.p.suelto))) || (q.p.orden >= o.p.orden && o.p.tipo !== 2) || q.p.orden > 8.4 || (q.p.falda && !(o.p.tipo === 2 && q.p.orden >= 5))) continue; const { p } = q, e = p.e * 0.1 * esc * (q.holgura || 1), C = ceñida && ceñida(q);
    for (let i = 0, n = p.t.length / 3; i < n; i++) { const y = alto(p.t[i * 3]); if (y > (C ? 5.2 : 6.5) || (q.p.falda && y < 1.5)) continue; const d = Math.hypot(p.of[i * 3], p.of[i * 3 + 1], p.of[i * 3 + 2]) * e * (q.corta ? 1 - 0.85 * Math.min(1, Math.max(0, (q.corta + 0.95 - y) / 0.5)) : 1); if (d > 0.16) continue; hay = 1; for (let k = 0; k < 3; k++) { const v = p.t[i * 3 + k], g = C ? d * (1 - 0.72 * C[v]) : d; if (g > G[v]) G[v] = g; } }
  }
  if (!hay) return null; for (let r = 0; r < 2; r++) { const F = G.slice(); for (let i = 0; i < T.length; i += 3) { const m = Math.max(F[T[i]], F[T[i + 1]], F[T[i + 2]]) * 0.96; for (let k = 0; k < 3; k++) if (G[T[i + k]] < m) G[T[i + k]] = m; } }
  return G;
}
// Aparta una tela que cuelga de la cabeza (T) hasta que quede por fuera del pelo (L). Se mide cuánto sale el pelo en cada dirección:
// alrededor de la cabeza, en gajos; por encima de cy, como una bola, y por debajo, por alturas. De donde más sale, la tela cae casi a plomo
function porFuera(T, L, cy, cz) {
  const NA = 56, NE = 9, NB = 40, H = 0.025, F = NE + NB; let R = new Float32Array(NA * F);
  const donde = (x, y, z) => { const a = ((Math.atan2(x, z - cz) / (Math.PI * 2) + 1) % 1) * NA, q = Math.hypot(x, z - cz), d = y - cy; return d > 0 ? [a, (1 - Math.atan2(d, q) / (Math.PI / 2)) * (NE - 0.5), Math.hypot(q, d), q, d] : [a, NE - 0.5 - d / H, q, q, 0]; };
  for (const P of L) for (let i = 0; i < P.length; i += 3) { const [a, f, r] = donde(P[i], P[i + 1], P[i + 2]); if (f >= F) continue; const k = (f | 0) * NA + ((a | 0) % NA); if (r > R[k]) R[k] = r; }
  const pasa = (fn) => { const S = new Float32Array(NA * F); for (let f = 0; f < F; f++) for (let a = 0; a < NA; a++) S[f * NA + a] = fn((df, da) => R[Math.max(0, Math.min(F - 1, f + df)) * NA + ((a + da + NA) % NA)]); R = S; };
  pasa((v) => Math.max(v(0, 0), v(0, 1), v(0, -1), v(1, 0), v(-1, 0))); for (let f = NE; f < F; f++) for (let a = 0; a < NA; a++) R[f * NA + a] = Math.max(R[f * NA + a], R[(f - 1) * NA + a] - 0.004);
  for (let r = 0; r < 2; r++) pasa((v) => (v(0, 0) * 2 + v(0, 1) + v(0, -1) + v(1, 0) + v(-1, 0)) / 6);
  for (let i = 0; i < T.length; i += 3) {
    const [a, f, r, q, d] = donde(T[i], T[i + 1], T[i + 2]); if (f >= F - 1 || r < 1e-4) continue; const a0 = Math.floor(a - 0.5), f0 = Math.max(0, Math.floor(f - 0.5)), u = a - 0.5 - a0, w = Math.max(0, Math.min(1, f - 0.5 - f0)), v = (y, x) => R[Math.min(F - 1, y) * NA + ((x + NA) % NA)];
    const lim = (v(f0, a0) * (1 - u) + v(f0, a0 + 1) * u) * (1 - w) + (v(f0 + 1, a0) * (1 - u) + v(f0 + 1, a0 + 1) * u) * w + 0.008; if (lim < 0.03 || r >= lim) continue;
    const k = lim / r; T[i] *= k; T[i + 2] = cz + (T[i + 2] - cz) * k; if (d > 0) T[i + 1] = cy + d * k;
  }
}
// Lo cubierto y, a medias, su orilla: 1, 0,8 y 0,4 en los dos anillos siguientes
function ensancha(M) {
  if (!M) return null; const T = K.tri, E = Float32Array.from(M); let F = M;
  for (const w of [0.8, 0.4]) { const G = F.slice(); for (let i = 0; i < T.length; i += 3) if (F[T[i]] || F[T[i + 1]] || F[T[i + 2]]) for (let k = 0; k < 3; k++) { const v = T[i + k]; if (!G[v]) { G[v] = 1; E[v] = w; } } F = G; }
  return E;
}
// Tapa las rendijas de hasta seis anillos sin comerse los bordes de verdad (cuello, muñecas, tobillos)
function cierra2(M) {
  const T = K.tri, paso = (F, v) => { const G = F.slice(); for (let i = 0; i < T.length; i += 3) if (F[T[i]] === v || F[T[i + 1]] === v || F[T[i + 2]] === v) G[T[i]] = G[T[i + 1]] = G[T[i + 2]] = v; return G; };
  let F = M; for (let i = 0; i < 3; i++) F = paso(F, 1); for (let i = 0; i < 3; i++) F = paso(F, 0); return F;
}
function normales(P, T, N, we) {
  N.fill(0); for (let i = 0; i < T.length; i += 3) {
    let a = T[i], b = T[i + 1], c = T[i + 2]; const A = a * 3, B = b * 3, C = c * 3, x1 = P[B] - P[A], y1 = P[B + 1] - P[A + 1], z1 = P[B + 2] - P[A + 2], x2 = P[C] - P[A], y2 = P[C + 1] - P[A + 1], z2 = P[C + 2] - P[A + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
    if (we) { a = we[a]; b = we[b]; c = we[c]; } for (const k of [a * 3, b * 3, c * 3]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
  }
  if (we) for (let i = 0; i < we.length; i++) if (we[i] !== i) { const k = we[i] * 3; N[i * 3] = N[k]; N[i * 3 + 1] = N[k + 1]; N[i * 3 + 2] = N[k + 2]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
}
