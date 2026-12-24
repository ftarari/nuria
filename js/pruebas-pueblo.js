// PRUEBAS: un pueblo de muestra hecho sin cuadrícula, para el modo de pruebas (js/pruebas.js), que lo pide solo cuando hace falta.
// Tiene lo que da de sí el trazado libre: calles curvas y oblicuas de todos los tipos, plazas a mano alzada, casas pegadas de varias
// alturas, casas de esquina, «Mi casa», los edificios principales mirando a su calle y campo alrededor, con río, puente y castillo.
// No hay azar: sale siempre el mismo, así que sirve para comparar un aparato con otro y una versión con la siguiente.
//
// Se hace como lo haría ella, con las mismas reglas (js/pueblo-libre.js), y en este orden: terreno, calles y plazas, edificios, casas y campo.
// Para no rehacer el trazado en cada paso, lo que se va poniendo se apunta en «puestos» y se guarda una sola vez, al final.
import { NP, PS, N, LIMITE, byId, town, saveTown, newTown, removeTown, towns, normalize, capacity, sitioErmita, ponSuelto, polyDe } from './pueblo-datos.js';
import { K, HALF, STEP, landscape, readRel, writeRel, parcelOf, smooth } from './pueblo-terreno.js';
import { trazado, huecoSuelto, cabeSuelto, levanta, huecoHogar, ponHogar } from './pueblo-libre.js';
import { crearRed, trazo, anade, dist, mezcla, eje, cercaDe, puntoEn } from './libre/trazado.js';
import { crearSolares, solape, dentroDe, centroDe, azar } from './libre/solares.js';
import { trazoPlaza } from './libre/plazas.js';
import { viste } from './libre/pueblo.js';
import { hogar, muda, coloca } from './casa-datos.js';
import { dayKey } from './util.js';

const TAU = Math.PI * 2, GIRO = -0.42; // hacia dónde es más largo el pueblo

// que: uno de SIERRA (js/pruebas.js). Devuelve cuántos edificios salen, o 0 si no queda sitio en el aparato
export function puebla(que, nombre) {
  const { anillos, sem, borde, campo, x: X0 } = que, R = anillos[anillos.length - 1], az = (n, s = 1) => azar(n * 13 + sem, s + 200), entre = (a, b, n, s) => a + (b - a) * az(n, s);
  // El plano se piensa en redondo (r: metros al centro, a: ángulo) y se deforma, para que no quede como una diana
  const forma = (a) => 1 + 0.08 * Math.sin(2 * a + 1.1) + 0.07 * Math.sin(3 * a + 2.3) + 0.03 * Math.sin(5 * a + 0.4);
  const P = (r, a) => { const k = r * (1 + (forma(a) - 1) * smooth(20, 90, r)) + 3.2 * Math.sin(r / 21 + a * 3), x = k * Math.cos(a) * 1.17, z = k * Math.sin(a) * 0.87; return [X0 + x * Math.cos(GIRO) - z * Math.sin(GIRO), x * Math.sin(GIRO) + z * Math.cos(GIRO)]; };
  const polar = (x, z) => { x -= X0; const u = (x * Math.cos(GIRO) + z * Math.sin(GIRO)) / 1.17, v = (-x * Math.sin(GIRO) + z * Math.cos(GIRO)) / 0.87, a = Math.atan2(v, u); return { a, r: Math.hypot(u, v) / (1 + (forma(a) - 1) * smooth(20, 90, Math.hypot(u, v))) }; };

  // ---- Un pueblo nuevo, y fuera el que hubiera ----
  const viejos = towns(); if (!newTown(nombre, 'normal', 'todo')) return 0; for (const v of viejos) removeTown(v.id);
  const t = town(); Object.assign(t, { objs: [], st: {}, agua: [], via: [], rel: '', land: {} }); delete t.calles; delete t.hogar; normalize(t);

  // ---- Las calles que salen de la plaza hacia fuera, cada una con su curva ----
  const nM = 6, salidas = Array.from({ length: nM }, (_, i) => ({ a: (i + 0.5 + (az(i, 1) - 0.5) * 0.42) * (TAU / nM), c: entre(0.06, 0.2, i, 2) * (az(i, 3) < 0.5 ? -1 : 1), o: entre(0, 6, i, 4), t: ['ancha', 'calle', 'avenida', 'calle', 'ancha', 'calle'][i], sale: ['carretera', 'camino', 'carretera', 'carretera', 'carretera', 'camino'][i] }));
  const angulo = (s, r) => s.a + s.c * Math.sin((r - 60) / 48 + s.o) - s.c * Math.sin(s.o);

  // ---- Terreno: el del pueblo, llano salvo el cerro del castillo; alrededor, la sierra. Luego se añaden parcelas hacia fuera, río incluido ----
  const cerro = P(R + 62, -1.9), dentro = new Set(), pega = (S, x, y) => { if (x >= 0 && y >= 0 && x < NP && y < NP) S.add(y * NP + x); };
  for (let y = 0; y < NP; y++) for (let x = 0; x < NP; x++) { const X = (x + 0.5) * PS * 5 - 360, Z = (y + 0.5) * PS * 5 - 360; if (polar(X, Z).r < R + 34 || dist([X, Z], cerro) < 62) pega(dentro, x, y); }
  const todo = new Set(dentro); for (let k = 0; k < borde; k++) for (const p of [...todo]) { const x = p % NP, y = Math.floor(p / NP); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], ...(k ? [] : [[-2, 0], [-3, 0]])]) pega(todo, x + a, y + b); }
  const H = readRel(t.rel); for (let k = 0; k < K; k++) for (let i = 0; i < K; i++) H[k * K + i] = Math.round((0.95 * smooth(8.2, 2.3, Math.hypot(i - HALF - cerro[0] / 10, k - HALF - cerro[1] / 10))) / STEP);
  const tierra = (S) => Object.fromEntries([...S].map((p) => [p, 0])), casilla = ([x, z]) => Math.floor(z / 5 + N / 2) * N + Math.floor(x / 5 + N / 2);
  // Por dónde va cada salida: hasta el final del terreno, calle; de ahí al borde del mundo, camino de casillas
  const caminos = [], fuera = new Set(), allana = new Set(), cerca = (q, d) => [q, [q[0] + d, q[1]], [q[0] - d, q[1]], [q[0], q[1] + d], [q[0], q[1] - d]], rumbo = (s) => { const L = []; for (let r = R; r < 560; r += 1.5) { const q = P(r, angulo(s, r)); if (Math.max(Math.abs(q[0]), Math.abs(q[1])) > 358) break; L.push(q); } return L; }, parcela = ([x, z]) => Math.floor((z / 5 + N / 2) / PS) * NP + Math.floor((x / 5 + N / 2) / PS);
  const antes = new Set(todo); for (const s of salidas) for (const q of rumbo(s)) { if (!antes.has(parcela(q))) break; for (const v of cerca(q, 9)) if (Math.max(Math.abs(v[0]), Math.abs(v[1])) < 360) todo.add(parcela(v)); }
  for (const s of salidas) { const L = []; let ultima = -1, c = true; for (const q of rumbo(s)) { const i = casilla(q); if (c && Math.max(Math.abs(q[0]), Math.abs(q[1])) < LIMITE - 4 && cerca(q, 6).every((v) => todo.has(parcela(v)))) { L.push(q); allana.add(i); ultima = i; continue; } c = false; if (i !== ultima && i % N !== ultima % N && Math.abs(i - ultima) > 1) fuera.add(Math.floor(ultima / N) * N + (i % N)); fuera.add(i); ultima = i; } caminos.push(L.filter((q, k) => k % 4 === 0 || k === L.length - 1)); }
  Object.assign(t, { rel: writeRel(H), land: tierra(dentro), via: [...allana, ...fuera] }); Object.assign(t, landscape(t, 'todo', sem)); t.land = tierra(todo);
  const suya = (i) => todo.has(parcelOf(i)); t.via = [...fuera].filter((i) => !suya(i)); t.st.camino = [...fuera].filter(suya);

  // ---- Calles y plazas ----
  let n = 1, calles = []; const base = trazado(t), via = base.mundo.calle; base.mundo.estorba = () => false;
  const calle = (dedo, tipo = 'calle', sentido = 0) => { const p = trazo(dedo, { t: tipo }), r = p && anade(calles, p, tipo, { id: n, sentido }); if (!r || r.mal || via(r.nueva)) return false; calles = r.calles; n++; return true; };
  const plaza = (dedo, q) => { const red = crearRed(calles), r = trazoPlaza(dedo, { calle: calles.length ? (x, z) => red.borde(x, z, 'f') : undefined }); if (!r.p || r.mal || via({ t: 'plaza', p: r.p, id: n })) return null; const c = { id: n++, t: 'plaza', p: r.p, ...q }; calles.push(c); return centroDe(r.p); };
  const ronda = (r, a, b, c = 0, o = 0) => { const L = [], m = Math.max(3, Math.ceil((Math.abs(b - a) * r) / 7)); for (let k = 0; k <= m; k++) { const u = k / m; L.push(P(r + c * Math.sin(u * Math.PI) + o * u, a + (b - a) * u)); } return L; };
  const mancha = ([x, z], w, h, g, k) => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU, s = 1 + 0.12 * Math.sin(2 * a + k) + 0.08 * Math.sin(3 * a + k * 2), u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72 * w * s, v = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.72 * h * s; return [x + u * Math.cos(g) - v * Math.sin(g), z + u * Math.sin(g) + v * Math.cos(g)]; });
  const mayor = plaza(mancha([0, 0], 29, 19, GIRO + 0.12, 1), { k: 'losa', a: 'naranjo', f: 'fuente', n: 'Plaza Mayor' }), sitios = [];
  for (const s of salidas) { const L = []; for (let r = 10; r <= R + 4; r += 6) L.push(P(r, angulo(s, r))); calle(L, s.t); }
  salidas.forEach((s, i) => { if (caminos[i].length > 1) calle([P(R + 4, angulo(s, R + 4)), ...caminos[i].slice(1)], s.sale); });
  // Rondas de una salida a la siguiente. Alguna falta, y ninguna está del todo a la altura de la de al lado
  const PLAZAS = [[1, 1, { k: 'empedrado', a: 'naranjo', f: 'estatua', n: 'Plaza de los Naranjos' }], [1, 4, { k: 'albero', a: 'encina', f: 'templete', n: 'El Coso' }], [2, 2, { k: 'ladrillo', a: 'cipres', f: 'arbol', n: 'Plaza del Convento' }], [3, 0, { k: 'losa', a: 'naranjo', f: 'fuente', n: 'Plaza Nueva' }], [3, 3, { k: 'albero', a: 'encina', f: 'arbol', n: 'La Alameda' }], [4, 5, { k: 'empedrado', a: 'naranjo', f: 'templete', n: 'Plaza de la Estación' }]];
  const huecos = [], tramo = (i, r) => { const a = salidas[i], b = salidas[(i + 1) % nM], u = angulo(a, r), v = angulo(b, r) + (i === nM - 1 ? TAU : 0); return [u, v]; };
  anillos.forEach((r0, j) => { for (let i = 0; i < nM; i++) {
    const q = j * 10 + i, o = entre(-6, 6, q, 5), r = r0 + o, [a, b] = tramo(i, r); if (j > 1 && j < anillos.length - 1 && az(q, 6) < 0.1) continue; // a veces una manzana es el doble de honda
    const tipo = j === anillos.length - 1 && i === 2 ? 'paseo' : j === 2 && i % 2 ? 'ancha' : az(q, 7) < 0.16 ? 'callejon' : 'calle'; calle(ronda(r, a, b, entre(-5, 5, q, 8), entre(-4, 4, q, 9)), tipo, tipo === 'calle' && az(q, 10) < 0.3 ? 1 : 0);
  } });
  for (const [j, i, q] of PLAZAS) { if (j >= anillos.length) continue; const r = anillos[j] - 15, [a, b] = tramo(i, r), m = a + (b - a) * entre(0.35, 0.65, j * 10 + i, 11), c = P(r, m), d = P(r, m + 0.05), g = Math.atan2(d[1] - c[1], d[0] - c[0]), s = plaza(mancha(c, 19, 14, g, j + i), q); if (s) { sitios.push(s); huecos.push({ j, i, m }); } }
  // Las que van de una ronda a otra, sesgadas y sin coincidir con las de más adentro
  anillos.forEach((r1, j) => { for (let i = 0; i < nM; i++) {
    const r0 = j ? anillos[j - 1] : 24, [a, b] = tramo(i, (r0 + r1) / 2), largo = (b - a) * ((r0 + r1) / 2), m = j ? Math.max(1, Math.round(largo / 62)) : 0; for (let k = 1; k < m; k++) {
      const q = 100 + j * 100 + i * 10 + k, u = a + ((b - a) * (k + (az(q, 12) - 0.5) * 0.34)) / m, v = u + (entre(-15, 15, q, 13) / r1), h = huecos.find((w) => w.j === j && w.i === i); if (h && Math.abs((u + v) / 2 - h.m) * r1 < 14) continue;
      const L = []; for (let s = 0; s <= 6; s++) { const w = s / 6; L.push(P(r0 + (r1 - r0) * w, u + (v - u) * w + (Math.sin(w * Math.PI) * entre(-4, 4, q, 14)) / r1)); } const z = az(q, 15); calle(L, z < 0.24 ? 'callejon' : z < 0.3 ? 'paseo' : 'calle', z > 0.72 ? 1 : 0);
    }
  } });
  calle([mezcla(P(R, -1.9), cerro, 0), mezcla(P(R, -1.9), cerro, 0.45), mezcla(P(R, -1.9), cerro, 0.62)], 'camino'); // la subida al castillo
  t.calles = calles;

  // ---- Edificios: cada uno en el sitio con calle más cercano al que le toca ----
  let p = trazado(t); const puestos = [], estorba0 = p.mundo.estorba, libre = (Q) => estorba0(Q) || puestos.some((q) => solape(Q, q) > 0.22); p.mundo.estorba = libre; p.pisado = (x, z) => puestos.some((q) => dentroDe(q, x, z)); p.solares();
  const apunta = (b, q, o = {}) => { const e = ponSuelto({ b, x: 0, y: 0, r: 0, v: Math.floor(az(t.objs.length, 20) * 1000), d: dayKey(), c: 0, ...o }, q); t.objs.push(e); puestos.push(polyDe(e)); };
  const pon = (b, [x, z], o) => { const q = byId[b] && huecoSuelto(p, byId[b], x, z, false, 110); if (q) apunta(b, q, o); return !!q; }, en = (r, a) => P(r, a), junto = (i, d = 0, e = 0) => { const s = sitios[i % sitios.length] || mayor; return [s[0] + d, s[1] + e]; };
  const M = (a, r = 30) => [mayor[0] + Math.cos(a) * r * 1.2, mayor[1] + Math.sin(a) * r];
  // «Mi casa», la primera, para que tenga buen sitio: de dos plantas, en la plaza de los Naranjos y pegada a las de al lado
  const h = hogar(t); t.plata = 1e7; muda(t, h, 'vecina'); coloca(h); const mia = huecoHogar(p, 'vecina', ...junto(0, 0, 12)); if (mia) { const o = t.objs[ponHogar(t, mia)]; p.d.casas.push(o.L); puestos.push(o.L.poly); }
  // [edificio, cerca de dónde, { n: nombre }]. Si alguno deja de existir en el catálogo, se salta
  for (const [b, s, o] of [['iglesia', M(-1.7), { n: 'Santa María', ss: 1 }], ['ayuntamiento', M(1.2)], ['mudejar', junto(0, -8, -14), { n: 'Santa Ana' }], ['convento', junto(2, 10, -10), { n: 'Espíritu Santo' }], ['abastos', junto(0, 14, 8)], ['teatro', junto(1, 12, -12)], ['cine', en(80, 2.4), { n: 'Cine Ideal' }], ['museo', en(82, 0.4)], ['escuela', en(100, 1.4)], ['salud', en(118, 4)], ['biblioteca', en(78, 5.2)], ['hermandad', en(66, 4.5), { n: 'La Soledad' }], ['mercado', junto(1, -14, 8)], ['hotel', M(0.2, 34)], ['restaurante', M(3.4, 34)], ['cineverano', en(R - 12, 0.9)], ['colegio', en(R - 6, 3.5)], ['cuartel', en(R - 4, 5.6)], ['super', en(R - 2, 2)], ['residencia', en(R - 4, 0.2)], ['patio', en(112, 2.9)], ['bomberos', en(R - 4, 2.7)],
    ['bar', M(2.2)], ['farmacia', M(0.7)], ['caja', M(-0.5)], ['churreria', M(2.8)], ['horno', en(70, 1.9)], ['tienda', en(64, 0.9)], ['ferreteria', en(90, 3.4)], ['ropa', M(-2.6)], ['peluqueria', en(92, 5.8)], ['libreria', en(60, 3.9)], ['correos', en(66, 2.7)], ['bar', junto(1)], ['tienda', junto(2)], ['bar', junto(0)], ['horno', en(130, 5)], ['bar', en(R - 8, 4.4)],
    ...(R > 200 ? [['gotica', junto(3, 8, -12), { n: 'San Sebastián' }], ['barroca', junto(4, 8, 12), { n: 'La Concepción' }], ['colegio', en(190, 1)], ['pisos', en(205, 5.9)], ['pisos', en(214, 0.6)], ['pisos', en(210, 3.1)], ['chalet', en(R, 1.6)], ['chalet', en(R, 4.6)], ['restaurante', junto(4)], ['bar', junto(3)], ['tienda', junto(3, 9)], ['farmacia', junto(4, -9)], ['horno', junto(5)], ['bar', junto(5, 9)], ['super', en(180, 4.2)], ['patio', en(170, 2.2)], ['peluqueria', en(180, 0.2)], ['escuela', en(186, 5.2)]] : [])]) pon(b, s, o);

  // ---- Casas, por todas las aceras del casco. Los edificios cuentan como vecinos, para que se peguen también a ellos ----
  const enCasco = (P2) => { const [x, z] = centroDe(P2), q = polar(x, z); if (q.r < R + 19) return true; return q.r < R + 62 && az(Math.floor(q.r / 26) * 7 + Math.floor(q.a * 6), 21) < 0.55 && calles.some((c) => c.t === 'carretera' && cercaDe(eje(c), x, z).d < 14); };
  const altura = (s, i) => { const [x, z] = centroDe(s.poly), r = polar(x, z).r / R, k = az(i, 22), v = viste(i * 17 + 3 + sem, -1); v.pl = r < 0.45 ? (k < 0.12 ? 1 : k < 0.72 ? 2 : 3) : r < 0.8 ? (k < 0.38 ? 1 : k < 0.9 ? 2 : 3) : k < 0.62 ? 1 : 2; if (s.esq && v.pl === 1) v.pl = 2; if (v.pl === 1) v.bal = 'no'; else if (v.bal === 'no') v.bal = 'uno'; return v; };
  // Tres vueltas: hileras enteras, lo que quede entre dos casas y, de una en una, los huecos sueltos
  for (let v = 0, k0 = 0; v < 3; v++) {
    if (v) p = trazado(t); const Z = crearSolares(p.red, p.F, [...p.casas, ...puestos.map((poly) => ({ poly, nf: 1 }))], v ? (Q) => p.mundo.estorba(Q) : libre), S = [];
    p.F.forEach((l, k) => {
      if (l.L < 12) return; if (v < 2) { S.push(...Z.enHilera(l, 0, l.L - 0.01, { semilla: k + sem, chaflan: az(k, 23) < 0.4 ? 1.7 : 0 }).filter((s) => enCasco(s.poly))); return; }
      for (let u = 1; u < l.L; u += 2.5) { const s = Z.una(...puntoEn(l, u), { ancho: 6 }); if (s && enCasco(s.poly) && !S.some((o) => solape(o.poly, s.poly) > 0.22)) S.push(s); }
    });
    levanta(t, S, (s, i) => altura(s, k0 + i)).forEach((o, i) => { o.v = Math.floor(az(k0 + i, 30) * 1000); }); k0 += S.length;
  }

  // ---- Dentro de las manzanas, corrales con huerto y árboles; fuera, el campo ----
  p = trazado(t); const estorba1 = p.mundo.estorba; let nuevos = puestos.length; p.mundo.estorba = (Q) => estorba1(Q) || puestos.slice(nuevos).some((q) => solape(Q, q) > 0.22);
  const suelto = (b, x, z, g, o) => { const q = { X: x, Z: z, g }; if (!byId[b] || !cabeSuelto(p, byId[b], q, false, false).ok) return false; apunta(b, q, o); return true; };
  for (const [k, l] of p.F.entries()) { if (l.L > 700) continue; const X = l.p.map((q) => q[0]), Z = l.p.map((q) => q[1]), g = az(k, 24) * 3; let m = 0; for (let z = Math.min(...Z) + 12; z < Math.max(...Z) - 12 && m < 3; z += 5) for (let x = Math.min(...X) + 12; x < Math.max(...X) - 12 && m < 3; x += 5) { const q = Math.round(x * 7 + z * 3); if (dentroDe(l.p, x, z) && az(q, 25) < 0.4 && suelto(['huerto', 'encina', 'naranjo', 'huerto', 'flores', 'pozo', 'gallinero'][Math.floor(az(q, 26) * 7)], x, z, g)) m++; } }
  suelto('castillo', cerro[0], cerro[1], 0.5, { n: 'Castillo de la Encina' });
  const lejos = (b, a, r0 = R + 34, o) => { for (let k = 0; k < 60; k++) { const u = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05, r = r0 + (k % 7) * 5, [x, z] = P(r, u), c = P(r - 5, u); if (suelto(b, x, z, Math.atan2(c[0] - x, c[1] - z), o)) return true; } return false; };
  for (const [b, a, o] of [['cementerio', 2.55, { n: 'San Francisco' }], ['futbol', 0.7], ['piscina', 1.15], ['parque', 3.6], ['estacion', 5.45], ['infantil', 3.2], ['caseta', 0.35], ['caseta', 0.42], ['noria', 0.2], ['gasolinera', 5], ['almazara', 1.9], ['bodega', 4.4], ['torre', 4.05], ['deposito', 2.9], ['solar', 2.2]]) lejos(b, a, R + 30, o);
  const TIERRAS = ['olivar', 'olivargrande', 'vinedo', 'trigal', 'olivar', 'huerto', 'dehesa', 'cortijo', 'ovejas', 'olivargrande', 'encina', 'colmenas', 'trigal', 'olivar', 'encina'];
  for (let m = 0; m < campo; m++) for (let k = m * 40; k < m * 40 + 40; k++) { const a = az(k, 27) * TAU, r = R + 28 + az(k, 28) * 150, [x, z] = P(r, a), c = P(r - 5, a); if (Math.max(Math.abs(x), Math.abs(z)) < 350 && todo.has(parcela([x, z])) && suelto(TIERRAS[m % TIERRAS.length], x, z, Math.atan2(c[0] - x, c[1] - z) + (az(k, 29) - 0.5) * 0.7)) break; }
  const s = sitioErmita(t); if (s) t.ermita = { ...s, d: dayKey(), c: 0 };
  t.plata = 99999; t.peak = capacity(t); saveTown(t); return t.objs.length;
}
