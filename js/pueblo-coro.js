// El coro del pueblo en la plaza, por Navidad o cuando convoca un concierto la alcaldesa: las gradas, el atril, la pancarta con su nombre y dónde va cada uno. Quien dirige lleva el compás de lo
// que esté sonando y las voces se mecen con él. Quién canta está en js/coro/elenco.js, lo que suena, en js/coro/, y lo llaman js/pueblo-fiestas.js y js/pueblo-actos.js.
// Todo va en unidades del pueblo (0,1 = 1 m).
import * as THREE from './lib/three.min.js';
import { Builder } from './pueblo-modelos.js';
import { esPlaza, eje, aContorno } from './libre/trazado.js';
import { mide } from './libre/plazas.js';
import { coro, publico, plantillas, ponEpoca, FONDO, ALZA } from './coro/elenco.js';
import { gorroNoel, cuernosReno } from './coro/adornos.js';
import { crearGradas } from './coro/gradas.js';
import { abriga, PALMA } from './gente-fiestas.js';

const PI = Math.PI, NO = { noao: true }, CARPETA = 0x7E1C2A, ROBLE = 0x8A5A34, HIERRO = 0x26262B;
const SITIOS = [[2.4, 1.3, 2.4], [3.3, 2, 2.6], [3.6, 3.3, 2.7]]; // lo que ocupan, en metros, según cuántas gradas quepan: medio ancho, hacia atrás y hacia delante, con quien dirige
const alli = (S, x, y, z) => { const c = Math.cos(S.a), n = Math.sin(S.a); return [S.x + x * c + z * n, S.y + y, S.z - x * n + z * c]; };

// ¿Hay sitio para el coro? En la plaza del catálogo, delante y al lado del belén; en una dibujada a mano, donde quepa sin tropezar con nada.
// belen: dónde está el belén, o null · bulto(x, z): a cuántos metros queda lo más cercano que haya puesto, en metros. Devuelve { x, z, a, cabe } o null
export function sitioDelCoro(t, belen, bulto) {
  if (belen && belen.plaza) return { ...alliXZ(belen, 0.53, 0.5), a: belen.a, cabe: 2 };
  let mejor = null; for (const c of (t.calles || []).filter(esPlaza)) {
    const e = eje(c), q = mide(c); let m = null; for (const cabe of [2, 1, 0]) {
      const [w, atras, d] = SITIOS[cabe], R = Math.max(4, Math.sqrt(q.area) * 0.8), libre = (x, z, margen) => { const f = -aContorno(e, x, z); if (f < margen) return -1; let b = bulto(x, z); if (belen) b = Math.min(b, Math.hypot(x - belen.x * 10, z - belen.z * 10) - 3.6); return Math.min(f, b); };
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (let g = 0; g < 8; g++) {
        const a = -q.a + (g * PI) / 4, C = Math.cos(a), S = Math.sin(a), x0 = q.c[0] + (i / 5) * R, z0 = q.c[1] + (j / 5) * R, en = (x, z) => [x0 + x * C + z * S, z0 - x * S + z * C]; let v = 9; if (libre(x0, z0, 1.5) < 0) break;
        for (const [x, z] of [[-w, -atras], [0, -atras], [w, -atras], [-w, 0], [w, 0], [-w * 0.8, d], [0, d], [w * 0.8, d]]) { v = Math.min(v, libre(...en(x, z), 0.25)); if (v < 0.15) break; } if (v < 0.15) continue;
        const frente = -aContorno(e, ...en(0, d + 4)), p = Math.min(v, 1.2) * 1.5 + Math.min(frente, 2) - Math.hypot(x0 - q.c[0], z0 - q.c[1]) * 0.12 - (g % 2) * 0.4; if (!m || p > m.p) m = { p, x: x0 / 10, z: z0 / 10, a, cabe };
      }
      if (m) break;
    }
    if (m && (!mejor || m.cabe > mejor.cabe || (m.cabe === mejor.cabe && m.p > mejor.p))) mejor = m;
  }
  // Con la plaza llena de cosas, en el centro: el que cabe, canta
  if (!mejor) for (const c of (t.calles || []).filter(esPlaza)) { const q = mide(c); if (q.hondo >= 3.3 && (!mejor || q.hondo > mejor.p)) mejor = { p: q.hondo, x: q.c[0] / 10, z: q.c[1] / 10, a: -q.a, cabe: 0 }; }
  return mejor;
}
const alliXZ = (S, x, z) => { const [X, , Z] = alli(S, x, 0, z); return { x: X, z: Z }; };

const atrasDe = (filas) => -FONDO * filas - 0.05; // dónde van los postes de la pancarta
function tablas(w, filas) { // las gradas y el atril
  const b = new Builder(51, 0); for (let j = 1; j <= filas; j++) { const z = -FONDO * j + 0.004, h = ALZA * j; b.box(w, h - 0.004, FONDO + 0.002, 0, 0, z, ROBLE, { jit: 0.05 }); b.box(w + 0.006, 0.004, FONDO + 0.004, 0, h - 0.004, z, CARPETA, NO); }
  const z = 0.155; b.cyl(0.0022, 0.0022, 0.098, 7, 0, 0, z, HIERRO, NO); for (let i = 0; i < 3; i++) { const a = (i * PI * 2) / 3; b.cbox(0.032, 0.003, 0.003, Math.sin(a) * 0.014, 0.004, z + Math.cos(a) * 0.014, HIERRO, { ...NO, ry: a + PI / 2 }); } b.cbox(0.05, 0.032, 0.002, 0, 0.108, z, HIERRO, { ...NO, rx: 0.75 }); for (const s of [-1, 1]) b.cbox(0.022, 0.028, 0.002, s * 0.0115, 0.1095, z + 0.0014, 0xF6F1E4, { ...NO, rx: 0.75 });
  return b.build();
}
const POSTE = 0.42; // a qué altura va la pancarta
function postes(w, zp) { const b = new Builder(52, 0); for (const s of [-1, 1]) { b.cyl(0.0045, 0.0055, POSTE, 8, (s * w) / 2, 0, zp, 0x6B4A2C, NO); b.sph(0.008, 10, 8, (s * w) / 2, POSTE + 0.004, zp, 0xE0B23C, NO); b.box(0.034, 0.008, 0.034, (s * w) / 2, 0, zp, 0x4A3220, NO); } return b.build(); }
// La pancarta: tela granate con el nombre del coro y, a cada lado, una rama de acebo o, si no es Navidad, dos corcheas
function rotula(lienzo, nombre, noel) {
  const g = lienzo.getContext('2d'), W = lienzo.width, H = lienzo.height; g.fillStyle = '#7E1C2A'; g.fillRect(0, 0, W, H); g.strokeStyle = '#E0B23C'; g.lineWidth = 5; g.strokeRect(12, 12, W - 24, H - 24); let px = 92; const letra = () => { g.font = `600 ${px}px Fraunces, Georgia, serif`; }; letra(); while (px > 26 && g.measureText(nombre).width > W - 250) { px -= 3; letra(); }
  g.fillStyle = '#F8EFD9'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nombre, W / 2, H / 2 + px * 0.04);
  if (!noel) { g.fillStyle = g.strokeStyle = '#E0B23C'; g.lineWidth = 6; for (const s of [-1, 1]) { const x = W / 2 + s * (W / 2 - 78), y = H / 2; g.beginPath(); g.moveTo(x - 14, y + 26); g.lineTo(x - 14, y - 32); g.moveTo(x + 24, y + 18); g.lineTo(x + 24, y - 40); g.stroke(); g.beginPath(); g.moveTo(x - 17, y - 34); g.lineTo(x + 27, y - 43); g.lineTo(x + 27, y - 27); g.lineTo(x - 17, y - 18); g.fill(); for (const [a, b] of [[-26, 28], [12, 20]]) { g.beginPath(); g.ellipse(x + a, y + b, 14, 10, -0.35, 0, PI * 2); g.fill(); } } return; }
  const hoja = (a, largo) => { // una hoja de acebo, con sus puntas
    g.save(); g.rotate(a); g.fillStyle = '#2F7A48'; g.beginPath(); g.moveTo(0, 0); for (const s of [-1, 1]) { const P = [0.22, 0.46, 0.7, 1]; let x = 0; for (const p of s < 0 ? P : P.slice(0, 3).reverse().concat(0)) { const n = p === 1 || p === 0 ? 0 : s * largo * 0.25, m = (x + p) / 2; g.quadraticCurveTo(m * largo, s * largo * 0.1, p * largo, n); x = p; } }
    g.closePath(); g.fill(); g.strokeStyle = '#9CCB9F'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, 0); g.lineTo(largo * 0.86, 0); g.stroke(); g.restore();
  };
  for (const s of [-1, 1]) { g.save(); g.translate(W / 2 + s * (W / 2 - 74), H / 2 + 8); hoja(-PI / 2 - 0.95, 52); hoja(-PI / 2 + 0.95, 52); hoja(-PI / 2, 50); for (const [x, y] of [[-10, 3], [10, 3], [0, 15]]) { g.fillStyle = '#E8404E'; g.beginPath(); g.arc(x, y, 9.5, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - 3, y - 3, 2.6, 0, PI * 2); g.fill(); } g.restore(); }
}

// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones» · avisa(): hay algo nuevo que dibujar
// noel: si va de Navidad
export function crearCoro({ raiz, mat, quieto = false, avisa = () => {}, noel = true }) {
  ponEpoca(noel);
  const grupo = new THREE.Group(), geo = {}; raiz.add(grupo); let C = null, L = [], hueco = null, nombre = '', ancho = 0.8, fondo = -0.5, suyo = [0, 0], lado = 1, compas = () => null, aplauso = 0, lienzo = null, tex = null, tela = null, telas = null, t = 0;
  const da = (k, hace) => geo[k] || (geo[k] = hace()), pinta = () => { if (!lienzo) return; rotula(lienzo, nombre || 'El coro del pueblo', noel); tex.needsUpdate = true; };
  const pon = (m) => { const me = new THREE.Mesh(m.geo, mat); me.castShadow = me.receiveShadow = true; grupo.add(me); };
  const gorro = (k, lado) => da(k + lado, () => ({ geo: k === 'reno' ? cuernosReno() : gorroNoel(lado) })).geo, gradas = crearGradas({ mat, gorros: gorro }); let nivel = 3, coral = null;
  return {
    grupo, get hay() { return !!C; }, get sitio() { return C; },
    // A qué distancia da en el coro el rayo que sale de o hacia d (con sus gradas, la pancarta y quien dirige), o -1. aire: cuánto se perdona alrededor
    choca(o, d, aire = 0) {
      if (!C) return -1; let t0 = 0, t1 = 1e9; const c = Math.cos(C.a), s = Math.sin(C.a), X = o.x - C.x, Z = o.z - C.z, w = ancho / 2 + aire;
      for (const [p, v, a, b] of [[X * c - Z * s, d.x * c - d.z * s, -w, w], [o.y - C.y, d.y, 0, POSTE + aire], [X * s + Z * c, d.x * s + d.z * c, fondo - aire, 0.24 + aire]]) { const i = 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v), u = (a - p) * i, e = (b - p) * i; t0 = Math.max(t0, Math.min(u, e)); t1 = Math.min(t1, Math.max(u, e)); }
      return t0 <= t1 ? t0 : -1;
    },
    // Dónde canta el personaje de Nuria: { x, y, z, a }, en unidades del pueblo
    get hueco() { return hueco; }, get ancho() { return ancho; }, // ancho: el de las gradas con su pancarta
    // Por dónde llega a él al empezar un concierto: desde su lado del coro, y por delante de la primera fila
    get camino() { if (!hueco) return null; const x = lado * (ancho / 2 + 0.2); return [[x, 0.3], [suyo[0] + lado * 0.05, suyo[1] + 0.075]].map(([u, v]) => { const q = alli(C, u, 0, v); return [q[0], q[2]]; }); },
    // S: dónde está el belén · nivel: calidad de los personajes · ella: si hay un personaje de quien juega. Devuelve { gente, tramos (luces), estorba: [x, z, medio ancho, medio fondo] en torno a C }
    monta(W, S, n, ella) {
      grupo.clear(); L = []; hueco = coral = null; C = null; nivel = n; const q = sitioDelCoro(W.t, S, W.bulto || (() => 9)); if (!q) return null; C = { x: q.x, z: q.z, a: q.a, y: S && S.plaza ? S.y : W.suelo(q.x, q.z) + 0.016 };
      const R = coro({ nivel, cabe: q.cabe, falta: ella }), w = Math.max(0.42, R.ancho + 0.04), zp = atrasDe(R.filas), G = []; ancho = w; fondo = zp; grupo.position.set(C.x, C.y, C.z); grupo.rotation.y = C.a;
      pon(da(`t${R.ancho},${R.filas}`, () => tablas(R.ancho + 0.01, R.filas))); pon(da(`p${w},${zp}`, () => postes(w, zp))); grupo.add(gradas.grupo); gradas.pon(R.gradas, plantillas()); coral = gradas.munecos(C);
      if (!lienzo) { lienzo = document.createElement('canvas'); lienzo.width = 1024; lienzo.height = 160; tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tela = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, side: THREE.DoubleSide }); if (document.fonts && document.fonts.load) document.fonts.load('600 60px Fraunces').then(pinta, () => {}); } pinta();
      telas = new THREE.Mesh(da(`l${w}`, () => ({ geo: new THREE.PlaneGeometry(w - 0.012, (w - 0.012) * (160 / 1024)) })).geo, tela); telas.position.set(0, POSTE - 0.012 - ((w - 0.012) * 160) / 2048, zp + 0.0005); telas.castShadow = true; grupo.add(telas);
      const va = (m, mas = {}) => { const [x, y, z] = alli(C, m.x, m.y, m.z), M = m.mira && alli(C, ...m.mira); let corona = null; if (m.tocado) { corona = new THREE.Mesh(gorro(m.tocado, m.x > 0 ? 1 : -1), mat); corona.userData.gorro = 1; } const o = { k: 'fcoro_' + m.k, n: m.n, v: m.v, x, y, z, a: C.a + m.a, ve: M && M.map((v) => v * 10), corona, canta: m.oye ? 0 : 1, ...mas }; G.push(o); L.push({ o, m, a: C.a + m.a, ve: o.ve }); };
      for (const m of R.gente) va(m, m.k === 'directora' ? { callado: 'dirige el coro del pueblo.' } : { callado: 'canta en el coro del pueblo.' }); for (const m of publico(nivel, noel ? abriga : (v) => v)) va(m);
      if (R.hueco) { suyo = [R.hueco.x, R.hueco.z]; lado = R.hueco.x < 0 ? -1 : 1; const [x, y, z] = alli(C, R.hueco.x, 0, R.hueco.z); hueco = { x, y, z, a: C.a + R.hueco.a, ve: alli(C, ...R.hueco.mira).map((v) => v * 10), gorro: noel ? gorro('noel', 1) : null, mat }; }
      const y = POSTE + 0.002, z = zp + 0.003, luz = (a, b, comba, k, junto = 1) => [alli(C, ...a), alli(C, ...b), comba, k, 0.3, junto], T = [-1, 0, 1].map((i) => luz([((i - 0.5) * w) / 3, y, z], [((i + 0.5) * w) / 3, y, z], 0.012, 4 * (i & 1))); for (const s of [-1, 1]) T.push(luz([(s * w) / 2, y, z], [(s * w) / 2, 0.03, z], 0, 0));
      return { gente: G, tramos: T, estorba: [[0, (zp + 0.03) / 2, R.ancho / 2 + 0.02, (0.03 - zp) / 2], [0, 0.19, 0.03, 0.05]] };
    },
    nombra(n) { nombre = String(n || ''); pinta(); },
    // f() → { fase: cuántos gestos lleva quien dirige, o null si no cantan; aplauden: si se ha acabado una y es el concierto }
    compas(f) { compas = f || (() => null); },
    luz(V) { if (tela) tela.emissiveIntensity = V.lamp * 0.55; },
    paso(dt, vecinos) {
      if (!C) return; const E = vecinos.fijo('fcoro_directora'), cerca = !!E && E.px > 20; if (cerca && vecinos.sastre) gradas.viste(vecinos.sastre(), nivel, nivel > 3, avisa); gradas.grupo.visible = cerca && gradas.listas; vecinos.coral(gradas.grupo.visible ? null : coral);
      if (quieto) return; t += dt; const q = compas(), f = q ? q.fase : null, canta = f != null; if (gradas.grupo.visible) gradas.mece(f || 0, t, canta); aplauso += ((q && q.aplauden ? 1 : 0) - aplauso) * Math.min(1, dt * 3);
      for (const { o, m, a, ve } of L) {
        const p = vecinos.fijo(o.k); if (!p || !p.puesto) continue; const P = p.puesto;
        if (m.k === 'directora') {
          if (!canta) { P.fuerza = p.fuerza = null; P.brazo = 0; P.giro = aplauso > 0.3 ? a + PI : a; P.ve = aplauso > 0.3 ? null : ve; continue; }
          const F = P.fuerza || (P.fuerza = [-1, 1].flatMap((s) => { const l = s > 0 ? '_l' : '_r'; return [['upperarm' + l, 0, 0, 0], ['lowerarm' + l, 0, 0, 0, s * 0.35], ['hand' + l, 0, 0, 0, s * 0.35]]; })); p.fuerza = F; P.giro = a; P.ve = ve; const u = f - Math.floor(f), alza = Math.pow(Math.sin(PI * u), 0.8), fuera = Math.floor(f) % 2 ? 1 - u : u; P.brazo = 0.4 + alza * 0.3;
          for (const [i, s] of [[0, -1], [3, 1]]) { const c = s > 0 ? 0.9 : 1, y = alza * c; F[i][1] = s * (0.34 + fuera * 0.24); F[i][2] = -0.86 + y * 0.2; F[i][3] = 0.42 + y * 0.12; F[i + 1][1] = s * (-0.22 + fuera * 0.42); F[i + 1][2] = 0.12 + y * 0.62; F[i + 1][3] = 0.84 - y * 0.2; F[i + 2][1] = s * (-0.1 + fuera * 0.3); F[i + 2][2] = 0.05 + y * 0.5; F[i + 2][3] = 0.9; }
        } else if (m.oye) { // quien escucha: al acabar, aplaude
          if (aplauso < 0.3) { P.fuerza = p.fuerza = null; P.ve = ve; continue; } const F = P.fuerza || (P.fuerza = PALMA()); p.fuerza = F; const k = Math.pow(Math.abs(Math.sin(t * PI * 2.3 + o.x * 40)), 0.6); for (const i of [0, 3]) F[i + 1][1] = (i ? 1 : -1) * (0.62 - k * 0.3);
        } else { const w = canta ? 1 : 0.25, d = canta ? Math.sin(PI * f + m.x * 1.5) : Math.sin(t * 0.7 + m.x * 9); P.giro = a + d * 0.045 * w; P.ve = ve && [ve[0], ve[1] + d * 0.1 * w, ve[2]]; }
      }
    },
    suelta() { gradas.suelta(); raiz.remove(grupo); for (const k in geo) geo[k].geo.dispose(); if (tex) { tex.dispose(); tela.dispose(); } L = []; C = null; },
  };
}
