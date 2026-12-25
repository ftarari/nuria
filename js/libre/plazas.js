// Plazas de cualquier forma: del dedo al contorno, y dónde va cada árbol, cada banco y cada farola. Solo geometría, en metros.
//   plaza: { id, t: 'plaza', p: [[x, z, corte?]…] su contorno, k: suelo, a: árboles, f: qué hay en el centro, m: 0 si va sin bancos ni farolas, n: nombre }
// Va en t.calles, como una calle más (trazado.js): por eso las casas se ponen a su alrededor y se guarda y se deshace igual.
import { TIPOS, CASILLA, clamp, dist, mezcla, simplifica, eje, largo, cercaDe, aContorno, esPlaza } from './trazado.js';
import { areaDe, dentroDe } from './solares.js';
import { callesViejas, casillaDe, centroCas, cajaDe } from './casillas.js';
import { N } from '../pueblo-terreno.js';

export const SUELOS = [['Losas', 'losa'], ['Empedrado', 'empedrado'], ['Albero', 'albero'], ['Ladrillo', 'ladrillo'], ['Adoquín gris', 'adoquin'], ['Adoquín tostado', 'tostado'], ['Adoquín en espiga', 'espiga']];
export const ARBOLES = [['Naranjos', 'naranjo'], ['Cipreses', 'cipres'], ['Encinas', 'encina'], ['Sin árboles', 'no']];
export const CENTROS = [['Un árbol grande', 'arbol'], ['Una fuente', 'fuente'], ['Un templete', 'templete'], ['Una estatua', 'estatua'], ['Nada', 'no']];
const MENOR = 55, MAYOR = 9000; // lo que puede medir, en metros cuadrados

// ---------------- Del dedo a la plaza ----------------
// Si el contorno se cruza consigo mismo, se queda con el trozo más grande
function sinCruces(P, hondo = 0) {
  const n = P.length; if (hondo < 12) for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue; const a = P[i], b = P[(i + 1) % n], c = P[j], d = P[(j + 1) % n], rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], k = rx * sz - rz * sx; if (Math.abs(k) < 1e-9) continue;
    const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    const X = mezcla(a, b, t), A = [X, ...P.slice(i + 1, j + 1)], B = [X, ...P.slice(j + 1), ...P.slice(0, i + 1)]; return sinCruces(Math.abs(areaDe(A)) > Math.abs(areaDe(B)) ? A : B, hondo + 1);
  }
  return P;
}
// Junta los puntos casi repetidos y quita los que caen en medio de un lado recto
function limpia(P, junto) {
  for (let i = P.length - 1; i >= 0 && P.length > 3; i--) if (dist(P[i], P[(i + 1) % P.length]) < junto) P.splice(i, 1);
  for (let i = P.length - 1; i >= 0 && P.length > 3; i--) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], l = dist(a, c); if (l < 1e-6 || (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < 0.05 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0)) P.splice(i, 1); }
  return P;
}
// Con la cuadrícula: las casillas que se rodean o, si se arrastra en línea recta, el rectángulo entre los dos puntos
function porCasillas(dedo) {
  const a = dedo[0], z = dedo[dedo.length - 1], L = largo(dedo), S = new Set(), pon = (x, y) => { if (x >= 0 && y >= 0 && x < N && y < N) S.add(y * N + x); };
  const [x0, z0, x1, z1] = (dist(a, z) > L * 0.55 ? cajaDe([a, z]) : cajaDe(dedo)).map(casillaDe); for (let y = z0; y <= z1; y++) for (let x = x0; x <= x1; x++) if (dist(a, z) > L * 0.55 || dentroDe(dedo, centroCas(x), centroCas(y))) pon(x, y);
  const v = S.size && callesViejas((i) => S.has(i)); if (!v) return null; const R = v.anillos.reduce((m, q) => (areaDe(q) > areaDe(m) ? q : m)); return limpia(R.map((q) => q.slice()), 0.1).map((q) => [q[0], q[1], 0]);
}
// dedo: por dónde ha pasado, en metros. calle(x, z): metros hasta la calle más cercana, negativos si se está en ella · obras: plantas de las casas y
// edificios que hay. El contorno se arrima a unas y a otras, para que no queden rendijas. Devuelve los vértices, o { mal }
export function trazoPlaza(dedo, { rejilla = false, calle = () => 99, obras = [] } = {}) {
  if (dedo.length < 3) return { mal: 'rodea' }; let P;
  if (rejilla) P = porCasillas(dedo); else {
    const D = [], L = [...dedo, dedo[0]]; for (let i = 0; i < L.length - 1; i++) { const n = Math.max(1, Math.ceil(dist(L[i], L[i + 1]))); for (let k = 0; k < n; k++) D.push(mezcla(L[i], L[i + 1], k / n)); }
    const cerca = obras.map((q) => ({ e: [...q, q[0]], b: cajaDe(q) })), giro = areaDe(D) > 0 ? 1 : -1, arrima = ([x, z], i) => {
      const b = calle(x, z), n = D.length; if (b < 0) { const p = D[(i + n - 3) % n], q = D[(i + 3) % n], l = dist(p, q) || 1, u = (-(q[1] - p[1]) / l) * giro, v = ((q[0] - p[0]) / l) * giro; for (let k = 0.4; k < 11; k += 0.4) if (calle(x + u * k, z + v * k) >= 0) return [x + u * (k - 0.5), z + v * (k - 0.5)]; } // si va por encima de una calle, se queda en la acera de su lado
      if (b < 4.5 && b > -9) { const h = 0.05, g = [calle(x + h, z) - calle(x - h, z), calle(x, z + h) - calle(x, z - h)], l = Math.hypot(...g); if (l > 0.02) return [x - (g[0] / l) * (b + 0.35), z - (g[1] / l) * (b + 0.35)]; }
      let m = null; for (const q of cerca) { if (x < q.b[0] - 3 || x > q.b[2] + 3 || z < q.b[1] - 3 || z > q.b[3] + 3) continue; const o = cercaDe(q.e, x, z), d = dentroDe(q.e, x, z) ? -1 : 1; if ((d < 0 || o.d < 2.5) && (!m || o.d * d < m.d)) m = { d: o.d * d, q: o.q }; } return m ? m.q : [x, z];
    };
    P = D.map(arrima); if (P.length < 4) return { mal: 'rodea' }; let k = 0, c = [0, 0]; for (const q of P) { c[0] += q[0] / P.length; c[1] += q[1] / P.length; } P.forEach((q, i) => { if (dist(q, c) > dist(P[k], c)) k = i; }); // se empieza por la punta más lejana, que seguro que es una esquina
    P = [...P.slice(k), ...P.slice(0, k)]; P = simplifica([...P, P[0]], clamp(Math.sqrt(Math.abs(areaDe(P))) * 0.035, 0.5, 1.1)); P.pop(); P = limpia(sinCruces(limpia(P, 1.4)), 1.4);
  }
  if (!P || P.length < 3) return { mal: 'rodea' }; if (areaDe(P) < 0) P.reverse(); const a = areaDe(P); if (a > MAYOR) return { mal: 'grande', p: P }; if (a < MENOR || mide({ t: 'plaza', p: P }).hondo < 2.6) return { mal: 'rodea', p: P };
  return { p: P.map((q) => q.map((v) => Math.round(v * 100) / 100)) };
}

// ---------------- Cómo es ----------------
const medidas = new WeakMap();
// { area, hondo: lo que hay hasta el borde desde el sitio más despejado, c: ese sitio, a: hacia dónde va su lado más largo }
export function mide(c) {
  let r = medidas.get(c.p); if (r) return r; const e = eje(c), Q = e.slice(0, -1), [x0, z0, x1, z1] = cajaDe(Q), area = Math.abs(areaDe(Q)), paso = Math.max(1, Math.max(x1 - x0, z1 - z0) / 40); let m = null, gx = 0, gz = 0, n = 0;
  for (let x = x0 + paso / 2; x < x1; x += paso) for (let z = z0 + paso / 2; z < z1; z += paso) if (dentroDe(Q, x, z)) { gx += x; gz += z; n++; } gx /= n || 1; gz /= n || 1;
  for (let x = x0 + paso / 2; x < x1; x += paso) for (let z = z0 + paso / 2; z < z1; z += paso) { const d = -aContorno(e, x, z); if (d <= 0) continue; const v = Math.min(d, 13) - Math.hypot(x - gx, z - gz) * 0.12; if (!m || v > m.v) m = { v, d, x, z }; }
  { const d = n ? -aContorno(e, gx, gz) : 0; if (m && d > m.d - paso * 0.75) m = { d, x: gx, z: gz }; } let l = 0, a = 0; for (let i = 0; i < c.p.length; i++) { const p = c.p[i], q = c.p[(i + 1) % c.p.length], k = dist(p, q); if (k > l) { l = k; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
  r = { area, hondo: m ? m.d : 0, c: m ? [m.x, m.z] : Q[0], a }; medidas.set(c.p, r); return r;
}
const BULTO = { fuente: 4.9, templete: 4.7, arbol: 3.5, estatua: 2.4, belen: 6.2 }, TOPE = { belen: 5.4, fuente: 3.5, templete: 3.8, arbol: 1.9, estatua: 1.4, naranjo: 0.35, cipres: 0.4, encina: 0.5, banco: 0.75, farola: 0.25 }; // lo que ocupa cada cosa del centro con lo de alrededor, y lo que estorba al andar
// A qué tamaño cabe lo del centro, hasta 1; 0 si la plaza es pequeña para eso
export const cabeCentro = (c) => { const f = c.f || 'arbol', s = f === 'no' ? 0 : clamp((mide(c).hondo - 1.4) / BULTO[f], 0, 1); return s > (f === 'estatua' ? 0.4 : 0.62) ? s : 0; };
// Lo que lleva una plaza: [{ t, x, z, a: hacia dónde mira, s: tamaño, r: lo que estorba }]. calles: las demás del pueblo · viejas: las de casillas, o null
// ocupado(x, z, r): si ahí hay algo puesto por ella
export function adorna(c, { calles = [], viejas = null, ocupado = () => false } = {}) {
  const e = eje(c), L = largo(e), { hondo, c: O } = mide(c), R = [], ejes = calles.filter((q) => q !== c && !esPlaza(q)).map((q) => ({ e: eje(q), f: TIPOS[q.t].f }));
  const paso = (x, z) => { let m = viejas ? viejas.borde(x, z) - 1 : 9; for (const q of ejes) m = Math.min(m, cercaDe(q.e, x, z).d - q.f); return m; }; // por donde se entra y se cruza no se pone nada
  const pon = (t, x, z, a, r, s = 1) => { if (paso(x, z) < 0.5 + r * 0.3 || ocupado(x, z, r) || R.some((q) => Math.hypot(q.x - x, q.z - z) < q.h + r)) return false; R.push({ t, x, z, a, s, h: r, r: TOPE[t] * s }); return true; };
  let f = c.f || 'arbol'; if (f !== 'no') { const s = cabeCentro(c); if (s) pon(f, O[0], O[1], (Math.round(mide(c).a / (Math.PI / 8)) * Math.PI) / 8, BULTO[f] * s, s); else if (hondo > 2.6) pon(c.a === 'cipres' || c.a === 'encina' ? c.a : 'naranjo', O[0], O[1], 0, 1.4); }
  const arbol = c.a || 'naranjo', mueble = c.m !== 0; if (arbol === 'no' && !mueble) return R;
  // En vueltas, una dentro de otra: la de fuera deja sitio para pasar por delante de las casas
  for (let v = 0, d = clamp(hondo * 0.45, 1.7, 3.3); v < 4 && d < hondo - (v ? 3 : 0.3); v++, d += 7) {
    const n = Math.max(4, 4 * Math.round(L / (v ? 24 : 18))); let i = 0, s = 0; for (let k = 0; k < n; k++) {
      const m = (L * (k + 0.5)) / n; while (i < e.length - 2 && s + dist(e[i], e[i + 1]) < m) { s += dist(e[i], e[i + 1]); i++; } const a = e[i], b = e[i + 1], l = dist(a, b) || 1, w = (m - s) / l, q = mezcla(a, b, w), u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], x = q[0] + u[0] * d, z = q[1] + u[1] * d; if (Math.abs(aContorno(e, x, z) + d) > 0.45) continue;
      const cual = [arbol, 'banco', arbol, 'farola'][(k + v) % 4]; if (cual === 'no' || (cual !== arbol && !mueble)) continue; pon(cual, x, z, Math.atan2(u[0], u[1]), { banco: 1.2, farola: 0.9, cipres: 1, encina: 2 }[cual] || 1.4);
    }
  }
  return R;
}
