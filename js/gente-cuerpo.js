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
export const pieza = (n) => { if (n === 'medias') return medias(); if (n === 'calzon') return calzon(); const h = K.H.p[n]; if (!h) return null; if (!K.p[n]) { const g = (x) => (x ? lee(K.D, x) : null); K.p[n] = { ...h, t: g(h.t), bc: g(h.bc), of: g(h.of), uv: g(h.uv), si: g(h.si), sw: g(h.sw), we: g(h.we), al: g(h.al), lod: h.lod.map(g), tapa: g(h.tapa) }; if (/^(faja|cinturon)$/.test(n)) suelta(K.p[n]); } return K.p[n]; };
// Las medias de los futbolistas: no están entre las prendas guardadas. Son la propia pierna, del tobillo a la rodilla, dos milímetros por fuera
function medias() {
  if (K.p.medias) return K.p.medias; const e = K.je * 0.1, A = K.jaula, N = new Float32Array(K.n * 3), P = Float32Array.from(A, (v) => v * e); normales(P, K.tri, N, null); let base = 1e9; for (let i = 1; i < P.length; i += 3) base = Math.min(base, P[i]);
  const t = [], of = [], uv = [], si = [], sw = [], lod = [[], [], []]; let n = 0;
  for (const z in K.cuerpo) { const g = K.cuerpo[z], num = new Int32Array(g.c.length).fill(-1); for (let i = 0; i < g.c.length; i++) { const c = g.c[i], y = P[c * 3 + 1] - base; if (y > 0.5 || y < 0.05 || Math.abs(P[c * 3]) > 0.3) continue; num[i] = n++; t.push(c, c, c); const h = Math.min(1, (0.5 - y) / 0.02) * 0.0025 + 0.0012; of.push(N[c * 3] * h, N[c * 3 + 1] * h, N[c * 3 + 2] * h); uv.push(g.uv[i * 2], g.uv[i * 2 + 1]); for (let k = 0; k < 4; k++) { si.push(g.si[i * 4 + k]); sw.push(g.sw[i * 4 + k]); } } g.lod.forEach((T, k) => { for (let i = 0; i < T.length; i += 3) { const a = num[T[i]], b = num[T[i + 1]], c = num[T[i + 2]]; if (a >= 0 && b >= 0 && c >= 0) lod[k].push(a, b, c); } }); }
  return (K.p.medias = { t: Uint16Array.from(t), bc: new Uint8Array(n * 2), of: Float32Array.from(of), uv: Uint16Array.from(uv), si: Uint8Array.from(si), sw: Uint8Array.from(sw), we: null, al: null, lod, tapa: null, e: 10, m: [1, 1], tipo: 1, orden: 0 });
}
// El calzón de los futbolistas: el pantalón corto, que js/gente-dibujo.js corta por encima de la rodilla. Lo que deja al aire ya no cuenta como tapado
function calzon() {
  if (K.p.calzon) return K.p.calzon; const p = pieza('corto_m'), e = K.je * 0.1, A = K.jaula, tapa = p.tapa && p.tapa.slice(); let base = 1e9; for (let i = 1; i < A.length; i += 3) base = Math.min(base, A[i] * e);
  if (tapa) for (let i = 0; i < K.n; i++) if (A[i * 3 + 1] * e - base < 0.66) tapa[i >> 3] &= ~(1 << (i & 7)); return (K.p.calzon = { ...p, tapa });
}
// La faja y el cinturón rozan las manos del maniquí, y una parte se iba detrás de ellas al alzar los brazos: que se queden en la cintura
function suelta(p) { const brazo = K.huesos.map((h) => /arm|hand|dedos|pulgar/.test(h)), cintura = K.huesos.indexOf('spine_01'); for (let i = 0; i < p.si.length; i += 4) { let w = 0, m = -1; for (let k = 0; k < 4; k++) if (brazo[p.si[i + k]]) { w += p.sw[i + k]; p.sw[i + k] = 0; } else if (p.sw[i + k] && (m < 0 || p.sw[i + k] > p.sw[i + m])) m = k; if (!w) continue; if (m < 0) { m = 0; p.si[i] = cintura; } p.sw[i + m] += w; } }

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
  for (let i = 0; i < V.length; i++) V[i] *= 0.1; for (let i = 0; i < J.length; i++) J[i] *= 0.1;
  return { V, J };
}

// lista: [{ p: pieza, capa, tipo, color, color2, dib, extra }] sobre el cuerpo ya moldeado
export function viste(f, lista, piel) {
  const { V, J } = moldea(f), P = [];
  // Lo que queda debajo de cada prenda no se dibuja: ni la piel ni la ropa de más adentro
  const cubre = (o) => { const M = new Uint8Array(K.n); let hay = 0; for (const q of lista) if (q.p.tapa && q !== o && (!o || q.p.orden > o.p.orden)) { hay = 1; for (let i = 0; i < K.n; i++) if (q.p.tapa[i >> 3] & (1 << (i & 7))) M[i] = 1; } return hay ? M : null; };
  const debajo = (o) => { const M = cubre(o); if (!M || !o) return M; const E = M.slice(), T = K.tri; for (let i = 0; i < T.length; i += 3) if (!(M[T[i]] && M[T[i + 1]] && M[T[i + 2]])) E[T[i]] = E[T[i + 1]] = E[T[i + 2]] = 0; return E; }; // entre prendas, un anillo más de margen
  const oculto = debajo(null) || new Uint8Array(K.n), bajo = cierra2(oculto); // con mallas sencillas, una rendija de piel entre dos prendas se estira y asoma
  // normales de la jaula: sirven para el cuerpo y no dejan costuras
  const NJ = new Float32Array(K.n * 3); normales(V, K.tri, NJ, null);
  let nv = 0; for (const z in K.cuerpo) { P.push({ z: K.cuerpo[z], n: K.cuerpo[z].c.length, o: nv }); nv += K.cuerpo[z].c.length; }
  if (f.torso) { const t = torso(); P.push({ z: t, n: t.c.length, o: nv }); nv += t.c.length; }
  for (const o of lista) { P.push({ q: o, n: o.p.t.length / 3, o: nv }); nv += o.p.t.length / 3; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), capa = new Uint8Array(nv * 4), c1 = new Uint8Array(nv * 4), c2 = new Uint8Array(nv * 4), dib = new Uint16Array(nv * 2), par = new Int8Array(nv * 4);
  const L = [[], [], []], esc = 1 - Math.max(0, 1 - (f.edad == null ? 1 : f.edad)) * 0.28, pq = forma('ca', 'parpadeo'), cierra = new Float32Array(K.n * 3); for (let i = 0; i < pq.i.length; i++) for (let k = 0; k < 3; k++) cierra[pq.i[i] * 3 + k] = pq.v[i * 3 + k] * pq.e * 0.1;
  const N = new Float32Array(nv * 3), quad = (A, o, n, v) => { for (let i = o * 4; i < (o + n) * 4; i += 4) { A[i] = v[0]; A[i + 1] = v[1]; A[i + 2] = v[2]; A[i + 3] = v[3]; } };
  for (const g of P) {
    const o = g.o, n = g.n;
    if (g.z) {
      const c = g.z.c; for (let i = 0; i < n; i++) { const a = c[i] * 3, b = (o + i) * 3; for (let k = 0; k < 3; k++) { pos[b + k] = V[a + k] - NJ[a + k] * (g.z.mete || 0); N[b + k] = NJ[a + k]; par[(o + i) * 4 + k] = Math.max(-127, Math.min(127, Math.round(cierra[a + k] * 6000))); } }
      uv.set(g.z.uv, o * 2); si.set(g.z.si, o * 4); sw.set(g.z.sw, o * 4); quad(capa, o, n, [piel.capa, 0, piel.barba, piel.labios]); quad(c1, o, n, piel.tono); quad(c2, o, n, piel.pelo);
      g.z.lod.forEach((t, k) => { const R = L[k]; const O = k ? bajo : oculto; for (let i = 0; i < t.length; i += 3) if (!(O[c[t[i]]] && O[c[t[i + 1]]] && O[c[t[i + 2]]])) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); });
    } else {
      const { p } = g.q, al = g.q.aplasta ? new Float32Array(n) : null, enc = p.tipo === 1 ? ensancha(cubre(g.q)) : null; let e = p.e * 0.1 * esc * (g.q.holgura || 1); const e0 = e;
      for (let i = 0; i < n; i++) {
        const a = p.t[i * 3] * 3, b = p.t[i * 3 + 1] * 3, c = p.t[i * 3 + 2] * 3, v = p.bc[i * 2] / 255, w = p.bc[i * 2 + 1] / 255, u = 1 - v - w, q = (o + i) * 3;
        if (al) { const y = (K.jaula[a + 1] * u + K.jaula[b + 1] * v + K.jaula[c + 1] * w) * K.je + p.of[i * 3 + 1] * p.e, t = Math.min(1, Math.max(0, (y - g.q.aplasta + 0.42) / 0.42)); al[i] = y; e = e0 * (1 - 0.92 * t * t * (3 - 2 * t)); } // bajo el sombrero, el pelo va pegado a la cabeza
        else if (enc) e = e0 * (1 - 0.72 * (enc[a / 3] * u + enc[b / 3] * v + enc[c / 3] * w)); // lo que va debajo de otra prenda se ciñe al cuerpo, para que no asome
        for (let k = 0; k < 3; k++) { pos[q + k] = V[a + k] * u + V[b + k] * v + V[c + k] * w + p.of[i * 3 + k] * e; par[(o + i) * 4 + k] = Math.max(-127, Math.min(127, Math.round((cierra[a + k] * u + cierra[b + k] * v + cierra[c + k] * w) * 6000 * (p.sinCerrar ? 0 : 1)))); }
        if (g.q.tipo === 2) { if (p.al) dib[(o + i) * 2] = p.al[i] * 64; continue; } const gi = (p.gira ? 1 : 0) ^ (g.q.gira ? 1 : 0); dib[(o + i) * 2 + gi] = Math.min(65535, (p.uv[i * 2] / 65535) * p.m[0] * 16384); dib[(o + i) * 2 + 1 - gi] = Math.min(65535, (p.uv[i * 2 + 1] / 65535) * p.m[1] * 16384);
      }
      normales(pos.subarray(o * 3, (o + n) * 3), p.lod[0], N.subarray(o * 3, (o + n) * 3), p.we);
      uv.set(g.q.uv || p.uv, o * 2); si.set(p.si, o * 4); sw.set(p.sw, o * 4); quad(capa, o, n, [g.q.capa, g.q.tipo, g.q.dib || 0, g.q.brillo == null ? 0 : g.q.brillo]); quad(c1, o, n, g.q.color); quad(c2, o, n, g.q.color2 || g.q.color);
      if (al) { p.lod.forEach((t, k) => { const R = L[k]; for (let i = 0; i < t.length; i += 3) if (al[t[i]] < 8.3 || al[t[i + 1]] < 8.3 || al[t[i + 2]] < 8.3) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); }); continue; }
      const M = p.tipo === 1 || (p.tipo === 2 && p.orden === 8) ? debajo(g.q) : null, M2 = M && cierra2(cubre(g.q)), ve = (M, i) => { const j = i * 3; return M[p.t[j]] && M[p.t[j + 1]] && M[p.t[j + 2]] ? 0 : 1; };
      p.lod.forEach((t, k) => { const R = L[k]; for (let i = 0; i < t.length; i += 3) if (!M || (k ? ve(M2, t[i]) + ve(M2, t[i + 1]) + ve(M2, t[i + 2]) > 1 : ve(M, t[i]) || ve(M, t[i + 1]) || ve(M, t[i + 2]))) R.push(o + t[i], o + t[i + 1], o + t[i + 2]); });
    }
  }
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127);
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < L[0].length; i++) { const y = pos[L[0][i] * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 1; i < pos.length; i += 3) pos[i] -= y0; for (let i = 1; i < J.length; i += 3) J[i] -= y0;
  const T = nv > 65535 ? Uint32Array : Uint16Array; return { nv, pos, nor, uv, si, sw, capa, c1, c2, dib, par, lod: L.map((x) => new T(x)), J, alto: y1 - y0 };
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
