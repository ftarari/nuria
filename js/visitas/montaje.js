// Monta un edificio por dentro a partir de su ficha (sitios.js) y de los huecos que tiene por fuera (huecos.js): paredes, techos, puertas, muebles, rótulos,
// luz y por dónde se anda. En metros y en las coordenadas del modelo; el grupo se encoge y se gira al ponerlo en el pueblo.
import * as THREE from '../lib/three.min.js';
import { Taller, mat, madera, M } from '../casa-taller.js';
import { MUEBLES } from '../casa-muebles3.js';
import { COSAS } from './cosas.js';
import { ahueca, dentroDe, ojiva, PICO } from './huecos.js';
import { paredes, pared, enPared, derrame, perfil, techo, piso, pega, cerco, hoja, hojaVidrio, cajaDe, CAL, MARMOL } from './obra.js';
import { sonda, ponLuz, material, materialLaminas, vidrio } from './luz.js';
import { lamina } from './laminas.js';
import { manchas } from './sol.js';
import { detalla, remata } from './detalles.js';

const Q = 0.08, CUERPO = 0.19, PI = Math.PI; // grano de por dónde se anda y lo que ocupa quien anda
const cercaDe = (P, x, z) => { let m = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; };

// o: el edificio · def: su ficha · mat: material de los edificios · fino: si la calidad pide piezas redondas
// Se hace a trozos (yield) para que, al acercarse a una puerta, no se pare la imagen
export function* monta({ o, def, matCiudad, tex, env, fino, q, lampara }) {
  const salas = def.salas.map((s) => ({ techo: 'plano', sube: 0, suelo: mat(0xF3D3BC, 'barro', 0.6), pared: CAL, ...s, alza: s.alza || 0 })), base = def.base ?? 0.3; for (const s of salas) { s.y = base + s.alza; s.y1 = s.y + s.h + (s.corta ?? 0.02); s.y2 = s.y + s.h + s.sube; }
  const de = (id) => salas.find((s) => s.id === id), pasos = (def.pasos || []).map((p) => { const A = de(p.a), B = de(p.b), [ax0, ax1, az0, az1] = cajaDe(A.P), [bx0, bx1, bz0, bz1] = cajaDe(B.P), n = p.n || (Math.abs(p.x - (ax0 + ax1) / 2) > Math.abs(p.z - (az0 + az1) / 2) && p.eje !== 'z' ? [Math.sign(bx0 + bx1 - ax0 - ax1), 0] : [0, Math.sign(bz0 + bz1 - az0 - az1)]); return { ...p, n, y: Math.max(A.y, B.y) }; });
  const H = ahueca({ ...o, fino }, { salas, grueso: def.grueso, no: def.no, prepara: def.prepara, acceso: def.acceso, mas: def.mas, modelo: def.modelo, pasos: pasos.map((p) => ({ o: [p.x, p.y, p.z], n: p.n, d: [p.n[1], -p.n[0]], poly: contorno(p), g: 0.45, tipo: 'paso' })) }), pu = H.huecos.filter((h) => h.tipo === 'puerta'), ve = H.huecos.filter((h) => h.tipo !== 'puerta'); { const va = def.puerta || ((h) => h.o[2] + h.w); pu.sort((a, b) => va(b) - va(a)); } /* la primera, la principal: la que da a la calle */ const G = new THREE.Group(), mallas = [];
  const malla = (t, m, som = true) => { if (!t.P.length) return null; const x = new THREE.Mesh(t.build(), m); x.castShadow = som; x.receiveShadow = true; mallas.push(x); G.add(x); return x; };
  const t = new Taller(), te = new Taller(), co = new Taller(), la = new Taller(), vi = new Taller(), W = new Map(salas.map((s) => [s.id, paredes(s.P)]));

  yield;

  // ---------- Obra ----------
  const bocas = [], porta = [], ventanas = [], soles = [];
  for (const s of salas) {
    yield; piso(t, s.suelo, s.P, s.y); if (s.techo !== 'nada') techo(te, s, q); const pf = perfil(s);
    for (const w of W.get(s.id)) {
      const L = []; for (const h of H.huecos) { const e = h.de.sala === s.id && enPared(w, h, def.grueso || 1.3); if (!e) continue; L.push(e); const es = h.tipo === 'puerta', c = e.Q.reduce((a, k) => a + k[1], 0) / e.Q.length, x = w.a[0] + w.d[0] * e.u, z = w.a[1] + w.d[1] * e.u; if (es) { h.w0 = w; h.g = e.g; h.e = e; } bocas.push({ x, z, n: w.n, y: c - s.y, s: h.w * h.h * (es ? 0.75 : 1), sala: s.id });
        derrame(t, s.jamba || (es ? mat(0xEFE7D6, 'cal', 0.9) : s.pared), w, es ? e.Q.map(([u, v]) => [u, Math.max(v, s.y)]) : e.Q, 0, e.g - (es ? 0 : 0.0), es ? { suelo: MARMOL } : { alfeizar: s.alfeizar || mat(0xC67A50, 'cal', 0.7) }); if (!es) { ventanas.push([h, w, e, s]); vano(t, vi, h, w, e, s, la, W); } else { porta.push(h); pega(t, MARMOL, w, e.u0, e.u1, 0, s.y - 0.002, -e.g - 0.01, -e.g + 0.12); } if (s.cerco !== 0 && def.cerco !== 0) cerco(t, s.mCerco || (es ? madera(0x6B4228, 0.5) : s.mAlfeizar || CAL), w, e.Q, s.y, es, h.arco || h.punta); if (!es || h.vidrio) soles.push({ w, Q: e.Q, g: Math.max(0.05, e.g), y: s.y, P: s.P }); }
      for (const p of pasos) if (p.a === s.id || p.b === s.id) { const sg = p.a === s.id ? 1 : -1, n = [p.n[0] * sg, p.n[1] * sg], P = contorno(p), e = enPared(w, { o: [p.x, p.y, p.z], n, d: [n[1], -n[0]], poly: P }, 0.7); if (!e) continue; L.push({ ...e, Q: e.Q }); p.g = (p.g || 0) + e.g; if (p.a === s.id) { p.w = w; p.e = e; } }
      const zo = s.zoc, capas = [...(zo ? [[s.y + zo[1], zo[0]]] : []), [1e9, s.pared]], ct = pf.cortesZ && Math.abs(w.d[1]) > 0.5 ? pf.cortesZ.map((k) => (k - w.a[1]) / w.d[1]) : pf.cortes.map((k) => (Math.abs(w.d[pf.c ? 1 : 0]) > 0.5 ? (k - w.a[pf.c ? 1 : 0]) / w.d[pf.c ? 1 : 0] : -1)); pared(t, w, L, s.y, (u) => pf.f(w.a[0] + w.d[0] * u, w.a[1] + w.d[1] * u), ct, capas);
      if (s.rodapie !== 0) { const alt = s.y + (zo ? zo[1] : 0.05), X = L.filter((e) => { const V = e.Q.map((k) => k[1]); return Math.min(...V) < alt + 0.03 && Math.max(...V) > alt; }).sort((a, b) => a.u0 - b.u0); let u = 0; const r = (a, b) => { if (b - a < 0.05) return; if (zo) pega(t, s.filo || M.oscura, w, a, b, s.y + zo[1] - 0.01, s.y + zo[1] + 0.035, 0, 0.018); else pega(t, s.mRodapie || mat(0xB9694A, 'cal', 0.6), w, a, b, s.y, s.y + 0.1, 0, 0.014); }; for (const e of X) { r(u, e.u0); u = e.u1; } r(u, w.l); }
    }
  }
  for (const p of pasos) if (p.w) { const g = Math.max(0.02, p.g); derrame(t, p.mat || CAL, p.w, p.e.Q, -0.001, g, { suelo: p.suelo || MARMOL }); if (p.cerco) { const c = p.cerco, u0 = p.e.u0, u1 = p.e.u1, y0 = p.y, y1 = Math.max(...p.e.Q.map((k) => k[1])); for (const [a, b, d, f] of [[u0 - 0.09, u0, y0, y1 + 0.09], [u1, u1 + 0.09, y0, y1 + 0.09], [u0, u1, y1, y1 + 0.09]]) { pega(t, c, p.w, a, b, d, f, 0, 0.025); pega(t, c, p.w, a, b, d, f, -g - 0.025, -g); } } }

  // ---------- Muebles, rótulos, luces y gente ----------
  const propias = []; const L = [], cosas = [], lamparas = [], gente = [], asientos = [], miras = [], salaEn = (x, z) => salas.find((s) => dentroDe(s.P, x, z)) || null, altoEn = (x, z) => { const s = salaEn(x, z); return s ? s.y : base; };
  const mide = (T, i0, x, y, z, giro) => { const c = Math.cos(giro), s = Math.sin(giro), b = [1e9, -1e9, 1e9, -1e9, 0], P = T.P; let hay = false; for (let i = i0; i < P.length; i += 3) { const h = P[i + 1] - y; if (h > b[4]) b[4] = h; if (h < 0.12 || h > 1.75) continue; const dx = P[i] - x, dz = P[i + 2] - z, u = dx * c - dz * s, v = dx * s + dz * c; hay = true; if (u < b[0]) b[0] = u; if (u > b[1]) b[1] = u; if (v < b[2]) b[2] = v; if (v > b[3]) b[3] = v; } return hay ? b : null; };
  const cola = [], pone = (que, x, z, giro, a) => {
    const y0 = altoEn(x, z), y = y0 + (a.y || 0), i0 = co.P.length; co.push(x, y, z, giro, a.s || 1); try { if (typeof que === 'function') que(co, a, k); else if (COSAS[que]) COSAS[que](co, a, k); else MUEBLES[que](co, a.o, a.v, q); } catch (e) { if (globalThis.__pruebas) console.warn('visitas:', que, e.message); } co.pop();
      if (!a.libre) { const b = mide(co, i0, x, y0, z, giro); if (b) { const c = Math.cos(giro), s = Math.sin(giro), p = (u, v) => [x + u * c + v * s, z - u * s + v * c]; cosas.push({ que, b, P: [p(b[0], b[2]), p(b[1], b[2]), p(b[1], b[3]), p(b[0], b[3])], x, z, giro, alto: b[4] }); } }
  };
  const k = {
    o, def, H, t, te, co, salas, base, puertas: porta, ventanas, q, sala: de, W, mat, madera, M, fino,
    // Pone algo (de cosas.js o de los muebles de la casa) con el frente hacia giro (0 = la calle). a: { y: altura sobre el suelo, s: tamaño, libre: no estorba, lib: margen }
    pon(que, x, z, giro = 0, a = {}) { cola.push(() => pone(que, x, z, giro, a)); return k; },
    fila(que, n, x0, z0, x1, z1, giro, a) { for (let i = 0; i < n; i++) { const f = n < 2 ? 0.5 : i / (n - 1); k.pon(que, x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, giro, typeof a === 'function' ? a(i) : a); } return k; },
    // Rótulo o cuadro: el centro en (x, y sobre el suelo, z), mirando hacia giro. que: de laminas.js · m.marco: material del marco
    lam(que, w, h, x, y, z, giro, a = {}, m = {}) { const y0 = m.abs ? 0 : altoEn(x, z); L.push({ que, w, h, o: a, det: m.det, img: m.img, x, y: y0 + y, z, giro }); L[L.length - 1].pone = (uv) => { la.push(x, y0 + y, z, giro, 1, m.rx || 0); la.cara(m.luz ? LUMI : PAPEL, w, h, 0, 0, 0.004, { u: uv }); la.pop(); }; if (m.marco !== 0) { const mt = m.marco || M.nogal, g = m.g || 0.035; co.push(x, y0 + y, z, giro, 1, m.rx || 0); for (const [a1, b1, c1, d1] of [[w + 2 * g, g, 0, h / 2], [w + 2 * g, g, 0, -h / 2 - g]]) co.box(mt, a1, b1, 0.03, c1, d1, 0.006, { b: 0.004 }); for (const s of [-1, 1]) co.box(mt, g, h, 0.03, s * (w / 2 + g / 2), -h / 2, 0.006, { b: 0.004 }); co.box(mt, w, h, 0.01, 0, -h / 2, -0.004, { b: 0 }); co.pop(); } return k; },
    // Lámpara: solo su luz; f: fuerza, 1 = una bombilla de las de antes
    luz(x, y, z, f = 1, mas = {}) { const s = salaEn(x, z); if (s) lamparas.push({ x, y, z, f, sala: s.id, ...mas }); return k; },
    // Alguien que está dentro: { papel, x, z, giro, ... } (gente.js)
    gente(p) { gente.push(p); return k; }, asiento(s) { asientos.push(s); return k; }, mira(m) { miras.push(m); return k; }, tapa(P) { cosas.push({ P }); return k; }, tex, env, luces: lamparas, get material() { return material(tex, env); }, materialLaminas: (x) => materialLaminas(x, env), malla(m) { G.add(m); propias.push(m); return m; }, estorba(x0, x1, z0, z1) { cosas.push({ P: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] }); return k; },
  };
  const vive = def.monta(k) || {}; detalla(k); for (const f of cola) { f(); yield; } { const n = cola.length; remata(Object.assign(k, { pasos, laminas: L, cosas })); for (const f of cola.slice(n)) f(); yield; }
  const lam = L.length ? lamina(L, q > 1 ? 2048 : 1024) : null; if (lam) L.forEach((l, i) => l.pone(lam.uv[i])); yield;

  // ---------- Hojas de las puertas ----------
  const hojas = [], mt = material(tex, env), ciudad = new THREE.Mesh(H.geo, matCiudad); ciudad.castShadow = ciudad.receiveShadow = true;
  for (const h of porta) {
    if (h.abierto || (def.sinHoja && def.sinHoja(h))) continue; const y = base, dos = h.w > 1.25 || (h.arco && h.w > 1), w = dos ? h.w / 2 : h.w, alto = h.o[1] + h.h - y, m = madera(h.col === 0x6e4b2f ? 0x7A4A2B : h.col, 0.55), v = Math.min(h.g - 0.06, 0.2), col = /^(2f5e46|7b3a30|5e7a99)$/.test(h.col.toString(16)) ? mat(h.col, 'veta', 0.5) : m;
    for (let i = 0; i < (dos ? 2 : 1); i++) { const s = i ? -1 : 1, T = new Taller(); if (h.vidrio) hojaVidrio(T, w - 0.008, alto - 0.01); else hoja(T, col, w - 0.008, alto - 0.01, { arco: h.arco ? h.w / 2 : 0, punta: h.punta, cristal: def.cristal ? def.cristal(h) : 0, filas: h.h > 3.2 ? 4 : 3 }); const x = new THREE.Mesh(T.build(), mt); x.castShadow = x.receiveShadow = true; x.scale.x = s; x.position.set(h.o[0] - h.d[0] * (h.w / 2) * s - h.n[0] * v, y + 0.005, h.o[2] - h.d[1] * (h.w / 2) * s - h.n[1] * v); const ry = Math.atan2(-h.d[1], h.d[0]); x.rotation.y = ry; x.userData = { ry, s, q: [h.o[0], h.o[2]], ab: 0, tope: 1.52 }; G.add(x); mallas.push(x); hojas.push(x); }
  }

  // ---------- Luz ----------
  const X = salas.flatMap((s) => s.P.map((p) => p[0])), Z = salas.flatMap((s) => s.P.map((p) => p[1])), caja = [Math.min(...X) - 0.6, Math.max(...X) + 0.6, Math.min(...Z) - 0.6, Math.max(...Z) + 0.6]; for (const l of lamparas) l.y -= de(l.sala).alza;
  const luz = yield* sonda({ salas: salas.map((s) => ({ ...s, h: s.h + s.sube * 0.6 })), bocas, pasos: pasos.map((p) => ({ a: p.a, b: p.b, x: p.x, z: p.z, n: p.n, s: p.ancho * p.alto })), lamparas, bultos: cosas.filter((c) => c.que).map((c) => c.P), caja, dentroDe, cercaDe }); void lampara;

  // ---------- Mallas ----------
  yield; const solidos = [malla(t, mt), malla(te, mt)]; yield; solidos.push(malla(co, mt)); yield; let ml = null; if (lam) { ml = materialLaminas(lam.tex, env); malla(la, ml, false); } if (vi.P.length) { const v = malla(vi, vidrio, false); v.renderOrder = 3; v.receiveShadow = false; }

  // ---------- Por dónde se anda ----------
  const mg = 0.6 + Math.max(0.4, ...porta.map((h) => h.g + h.sale * h.s)), AI = def.aire, cg = AI ? caja.map((v, i) => (i % 2 ? Math.max(v, AI.caja[i]) : Math.min(v, AI.caja[i]))) : caja, nx = Math.ceil((cg[1] - cg[0] + 2 * mg) / Q), nz = Math.ceil((cg[3] - cg[2] + 2 * mg) / Q), gx = cg[0] - mg, gz = cg[2] - mg, R = new Uint8Array(nx * nz), alto = new Float32Array(nx * nz).fill(base), en = new Uint8Array(nx * nz); // 1: se anda · en: dentro del edificio
  const zonas = porta.map((h) => ({ x: h.o[0], z: h.o[2], n: h.n, d: h.d, w: h.w / 2 - (h.w > 1.6 ? 0.24 : 0.16), a: h.g + 0.4, b: Math.max(0.55, h.sale * h.s + 0.32, base * 2.1), puerta: h })), huec = pasos.filter((p) => p.w && !p.tapado).map((p) => { const g = Math.max(0.02, p.g); return { x: p.w.a[0] + p.w.d[0] * p.e.u, z: p.w.a[1] + p.w.d[1] * p.e.u, n: p.n, d: [p.n[1], -p.n[0]], w: p.ancho / 2 - 0.16, a: 0.4, b: g + 0.4 }; });
  const enZona = (z, x, y) => { const dx = x - z.x, dz = y - z.z, u = dx * z.d[0] + dz * z.d[1], v = dx * z.n[0] + dz * z.n[1]; return Math.abs(u) < z.w && v > -z.a && v < z.b ? v : null; };
  const M0 = cosas.map((c) => ({ P: c.P, x: c.P.reduce((a, p) => a + p[0], 0) / 4, z: c.P.reduce((a, p) => a + p[1], 0) / 4, r: Math.max(...c.P.map((p) => Math.hypot(p[0] - c.P[0][0], p[1] - c.P[0][1]))) }));
  for (let j = 0; j < nz; j++) { if (j % 6 === 0) yield; for (let i = 0; i < nx; i++) {
    const x = gx + (i + 0.5) * Q, z = gz + (j + 0.5) * Q, c = j * nx + i; let ok = false; const s = salaEn(x, z); if (s) { en[c] = 1; alto[c] = s.y; if (cercaDe(s.P, x, z) > CUERPO) ok = true; }
    for (const h of huec) if (enZona(h, x, z) != null) { ok = true; en[c] = 1; if (!s) alto[c] = base; } for (const h of zonas) { const v = enZona(h, x, z); if (v != null) { ok = true; if (v < 0) en[c] = 1; else alto[c] = (AI && AI.alto(x, z)) ?? base * (1 - Math.min(1, v / (h.b - 0.05))); } }
    if (ok) for (const m of M0) { if (Math.hypot(m.x - x, m.z - z) > m.r + 0.4) continue; if (dentroDe(m.P, x, z) || cercaDe(m.P, x, z) < CUERPO) { ok = false; break; } } if (ok) R[c] = 1;
  } }
  // Lo que no está unido con la puerta (detrás del mostrador, dentro de un escaparate) no se pisa
  { let hay = false; for (const h of def.sueltas ? porta : porta.slice(0, 1)) { // sueltas: cada puerta da a un sitio distinto
    const c0 = Math.floor((h.o[2] - h.n[1] * (h.g + 0.3) - gz) / Q) * nx + Math.floor((h.o[0] - h.n[0] * (h.g + 0.3) - gx) / Q), pila = [c0]; if (R[c0] !== 1) continue; hay = true; R[c0] = 3; while (pila.length) { const c = pila.pop(); for (const d of [1, -1, nx, -nx]) if (R[c + d] === 1) { R[c + d] = 3; pila.push(c + d); } } } if (hay) for (let c = 0; c < R.length; c++) R[c] = R[c] === 3 ? 1 : R[c] ? 2 : 0; }
  // aire: lo que se pisa al aire libre a otra altura que la calle, como el vaso de la piscina o las gradas de una iglesia. alto(x, z): metros, o null donde no hay nada
  if (AI) for (let j = 0; j < nz; j++) { if (j % 20 === 0) yield; for (let i = 0; i < nx; i++) { const c = j * nx + i, y = en[c] || R[c] ? null : AI.alto(gx + (i + 0.5) * Q, gz + (j + 0.5) * Q); if (y != null) { R[c] = 1; alto[c] = y; } } }
  const cel = (x, z) => { const i = Math.floor((x - gx) / Q), j = Math.floor((z - gz) / Q); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  let manto = null; // el sol en el suelo
  return {
    b: o.b, material: material(tex, env), grupo: G, ciudad, H, hojas, salas, caja, luz, lam, L, gente, asientos, miras, puertas: porta, foco: def.foco || null, butaca: def.butaca || null, llega: def.llega || 2.4, titulo: def.titulo || null, mando: def.mando || null, base, salaEn, bultos: cosas, mallas, vive,
    libre: (x, z) => { const c = cel(x, z); return c >= 0 && R[c] === 1; }, casi: (x, z) => { const c = cel(x, z); return c >= 0 && R[c] > 0; }, dentro: (x, z) => { const c = cel(x, z); return c >= 0 && en[c] === 1; }, alto: (x, z) => { const c = cel(x, z); return c >= 0 ? alto[c] : base; }, umbral: (x, z, m = 0) => zonas.some((h) => { const dx = x - h.x, dz = z - h.z; return Math.abs(dx * h.d[0] + dz * h.d[1]) < h.w + m && dx * h.n[0] + dz * h.n[1] > -h.a && dx * h.n[0] + dz * h.n[1] < 1.6; }),
    get tris() { return mallas.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0); }, pinta() { ponLuz(luz, { x: G.position.x, z: G.position.z, a: G.rotation.y, caja, alto: G.position.y + base * 0.1 }); },
    // La altura de lo que hay cerca de (x, z): mostradores, mesas y lo que tienen encima, a cuadros de tres centímetros. Devuelve una función h(x, z), en metros y con la base del edificio, o null donde no hay nada
    encima(x, z, r = 0.8) {
      const s = altoEn(x, z), D = 0.03, n = Math.ceil((2 * r) / D), x0 = x - r, z0 = z - r, H = new Float32Array(n * n).fill(-9), { min, max } = Math, cu = (v) => max(0, min(n - 1, Math.floor(v / D)));
      for (const m of solidos) for (let i = 0, A = m ? m.geometry.attributes.position.array : []; i < A.length; i += 9) {
        const ax = A[i] - x0, ay = A[i + 1], az = A[i + 2] - z0, bx = A[i + 3] - x0, by = A[i + 4], bz = A[i + 5] - z0, cx = A[i + 6] - x0, cy = A[i + 7], cz = A[i + 8] - z0, y = max(ay, by, cy), i0 = min(ax, bx, cx), i1 = max(ax, bx, cx), k0 = min(az, bz, cz), k1 = max(az, bz, cz); if (y < s + 0.45 || y > s + 1.75 || i0 > n * D || i1 < 0 || k0 > n * D || k1 < 0) continue;
        const ux = bx - ax, uz = bz - az, vx = cx - ax, vz = cz - az, d = ux * vz - vx * uz; if (Math.abs(d) < 1e-9) continue; for (let g = cu(i0); g <= cu(i1); g++) for (let k = cu(k0); k <= cu(k1); k++) { const X = (g + 0.5) * D - ax, Z = (k + 0.5) * D - az, u = (X * vz - Z * vx) / d, v = (Z * ux - X * uz) / d; if (u < -1e-3 || v < -1e-3 || u + v > 1.002) continue; const h = ay + (by - ay) * u + (cy - ay) * v; if (h > H[k * n + g]) H[k * n + g] = h; }
      }
      return (X, Z) => { const g = Math.floor((X - x0) / D), k = Math.floor((Z - z0) / D), h = g < 0 || k < 0 || g >= n || k >= n ? -9 : H[k * n + g]; return h > -8 ? h : null; };
    },
    // Lo que hay alrededor de (x, z), a dados de diez centímetros: paredes, muebles, cortinas… Devuelve lleno(x, y, z), en metros y con la base del edificio
    dados(x, z, r = 3.7, alto = 2.7) {
      const D = 0.1, n = Math.ceil((2 * r) / D), m = Math.ceil(alto / D), x0 = x - r, z0 = z - r, y0 = altoEn(x, z) + 0.05, H = new Uint8Array(n * n * m), { min, max } = Math, pon = (X, Y, Z) => { const a = Math.floor(X / D), b = Math.floor(Y / D), c = Math.floor(Z / D); if (a >= 0 && b >= 0 && c >= 0 && a < n && b < m && c < n) H[(c * n + a) * m + b] = 1; };
      for (const q of [...solidos, ...hojas]) {
        if (!q) continue; const A = q.geometry.attributes.position, I = q.geometry.index, N = I ? I.count : A.count, P = new Float32Array(9), M = solidos.includes(q) ? null : (q.updateMatrix(), q.matrix), v = new THREE.Vector3();
        for (let i = 0; i < N; i += 3) {
          for (let k = 0; k < 3; k++) { const j = I ? I.getX(i + k) : i + k; v.fromArray(A.array, j * 3); if (M) v.applyMatrix4(M); P[k * 3] = v.x - x0; P[k * 3 + 1] = v.y - y0; P[k * 3 + 2] = v.z - z0; }
          const R = 2 * r; if (max(P[0], P[3], P[6]) < 0 || min(P[0], P[3], P[6]) > R || max(P[2], P[5], P[8]) < 0 || min(P[2], P[5], P[8]) > R || max(P[1], P[4], P[7]) < 0 || min(P[1], P[4], P[7]) > alto) continue;
          const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], wx = P[6] - P[0], wy = P[7] - P[1], wz = P[8] - P[2], l = max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(wx - ux, wy - uy, wz - uz)), t = max(1, Math.ceil(l / (D * 0.8))); for (let a = 0; a <= t; a++) for (let b = 0; b <= t - a; b++) pon(P[0] + (ux * a + wx * b) / t, P[1] + (uy * a + wy * b) / t, P[2] + (uz * a + wz * b) / t);
        }
      }
      return (X, Y, Z) => { const a = Math.floor((X - x0) / D), b = Math.floor((Y - y0) / D), c = Math.floor((Z - z0) / D); return a >= 0 && b >= 0 && c >= 0 && a < n && b < m && c < n && H[(c * n + a) * m + b] === 1; };
    },
    // dir: hacia dónde está el sol, en las coordenadas del edificio
    sol(dir) { if (manto) { G.remove(manto); manto.geometry.dispose(); } manto = def.sol === 0 ? null : manchas(soles, dir); if (manto) G.add(manto); },
    suelta() { if (vive.suelta) vive.suelta(); if (manto) manto.geometry.dispose(); for (const m of mallas) m.geometry.dispose(); H.geo.dispose(); if (ml) ml.dispose(); if (lam) lam.suelta(); },
  };
}
const PAPEL = mat(0xFFFFFF, 'liso', 0.7), LUMI = mat(0xFFFFFF, 'liso', 0.9, 0, 0.7);
const contorno = (p) => { const w = p.ancho, h = p.alto, P = [[-w / 2, 0], [w / 2, 0]]; if (p.punta) return ojiva(w, h - w * PICO); if (!p.arco) return [...P, [w / 2, h], [-w / 2, h]]; const r = p.arco === true ? w / 2 : p.arco; for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; P.push([Math.cos(a) * w / 2, h - r + Math.sin(a) * r]); } return P; };
// Cristal, cerco y cruceta de una ventana
function vano(t, vi, h, w, e, s, la, W) {
  const m = s.mVentana || madera(h.col === 0xE9E2D2 ? 0x7A4A2B : h.col, 0.55), g = Math.max(0.02, e.g - 0.12), Q = e.Q, f = 0.045, y0 = Math.min(...Q.map((q) => q[1])), y1 = Math.max(...Q.map((q) => q[1])); void la; void W;
  const p = (u, v, d) => [w.a[0] + w.d[0] * u - w.n[0] * d, v, w.a[1] + w.d[1] * u - w.n[1] * d]; for (let i = 1; i + 1 < Q.length; i++) vi.add(M.loza, [p(...Q[0], g), p(...Q[i], g), p(...Q[i + 1], g)].flat(), [w.n[0], 0, w.n[1], w.n[0], 0, w.n[1], w.n[0], 0, w.n[1]]);
  if (Q.length > 6) { for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) continue; const c = p((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g); t.push(...c, Math.atan2(-w.d[1], w.d[0]), 1, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); t.box(m, l + 0.02, f * 1.4, f, 0, -f * 0.7, 0, { b: 0 }); t.pop(); } const cu = (e.u0 + e.u1) / 2; pega(t, m, w, cu - 0.02, cu + 0.02, y0, y1, -g - 0.02, -g + 0.02); pega(t, m, w, e.u0, e.u1, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, -g - 0.02, -g + 0.02); return; }
  for (const [a, b, c, d] of [[e.u0, e.u0 + f, y0, y1], [e.u1 - f, e.u1, y0, y1], [e.u0 + f, e.u1 - f, y0, y0 + f], [e.u0 + f, e.u1 - f, y1 - f, y1]]) pega(t, m, w, a, b, c, d, -g - 0.03, -g + 0.03); const an = e.u1 - e.u0, n = Math.max(an > 0.55 ? 2 : 1, Math.round(an / 1.3)); for (let i = 1; i < n; i++) { const u = e.u0 + (an * i) / n; pega(t, m, w, u - 0.03, u + 0.03, y0 + f, y1 - f, -g - 0.03, -g + 0.03); } if (y1 - y0 > 1.1 && an < 2) pega(t, m, w, e.u0 + f, e.u1 - f, y0 + (y1 - y0) * 0.66, y0 + (y1 - y0) * 0.66 + 0.035, -g - 0.02, -g + 0.02);
}
