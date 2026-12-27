// Vista 3D de la casa por dentro. Tres maneras de verla:
//   sala: una estancia como una casa de muñecas (las paredes que dan a la cámara desaparecen) · casa: el plano entero en maqueta · andar: en primera persona
// No decide reglas ni guarda nada: lee el hogar (casa-datos.js) y avisa de lo que se toca.
import * as THREE from './lib/three.min.js';
import { texturas, LADO } from './casa-texturas.js';
import { Taller, M, mat, madera, pintada, tela, materialMuebles, uLuz } from './casa-taller.js';
import { MUEBLES } from './casa-muebles4.js';
import { cortinon } from './casa-muebles.js';
import { entorno } from './casa-luz.js';
import { techo } from './casa-reformas.js';
import { DIBUJO, alfombraGeo, cartelCine, paisaje } from './casa-dibujos.js';
import { pinta as pintaLamina, LAMINA, ponArista, aristaEscalera, ponSuelo } from './casa-solera.js';
import { ALTO, OJOS, MURO, PLANTA, mueble, plano, estilo, huecos, todas, subida, muro, huella, esquinas, tapas, enTapa, salaEn, cabe, arrima, deObra, hijos } from './casa-datos.js';
import { crearPaseo, encerrado, despeja } from './andar.js';
import { regulador, cronometra, puntos, seCayo, ensaya, ensayado } from './calidad.js';
import { admiteAcabado, crearAcabado } from './acabado.js';
import { crearNombres } from './gente-tarjeta.js';

const PI = Math.PI, RAD = PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, suave = (t) => t * t * (3 - 2 * t);
const V3 = THREE.Vector3;

// ---------------- Luz ----------------
const HORAS = {
  manana: { sol: 0xFFE9CC, solI: 2.6, amb: 1.0, ambP: 0.62, hemi: 0.5, az: 62, el: 32, exp: 1, vent: 0xDCEBFF, ventI: 5, cielo: ['#7FB0D8', '#F3EBDC'], tierra: ['#7E9A86', '#5F7A4E'], suelo: '#CDB78F', casa: '#FBF7EC', teja: '#B8704E', hueco: '#6C7A80', lamp: 0.9 },
  tarde: { sol: 0xFFF6E6, solI: 2.8, amb: 1.05, ambP: 0.66, hemi: 0.5, az: 28, el: 52, exp: 1, vent: 0xE6F1FF, ventI: 5.5, cielo: ['#6BA5D6', '#E6EDEA'], tierra: ['#7E9A86', '#5F7A4E'], suelo: '#D3BE96', casa: '#FFFCF3', teja: '#BE7752', hueco: '#6C7A80', lamp: 0.9 },
  atardecer: { sol: 0xFFB877, solI: 2.6, amb: 0.74, ambP: 0.42, hemi: 0.36, az: -48, el: 16, exp: 1, vent: 0xFFC79A, ventI: 3, cielo: ['#7C8DB8', '#FBC99A'], tierra: ['#7A6F78', '#5B5A46'], suelo: '#B4906C', casa: '#FBE0C6', teja: '#9C5A42', hueco: '#F3C36C', lamp: 1.1, noche: 0, oscuro: 1 },
  noche: { sol: 0xAFC2F0, solI: 0.6, amb: 0.3, ambP: 0.13, hemi: 0.2, az: -30, el: 48, exp: 1.06, vent: 0x8CA4DC, ventI: 0.5, cielo: ['#131E3E', '#3A4C78'], tierra: ['#26324F', '#1F2C3A'], suelo: '#2C3448', casa: '#8792AE', teja: '#4A4660', hueco: '#FFCF73', lamp: 1.35, noche: 1, oscuro: 1 },
};
export function horaDe(modo, d = new Date()) {
  if (HORAS[modo]) return modo; const doy = (d - new Date(d.getFullYear(), 0, 0)) / 864e5, c = Math.cos((2 * PI * (doy - 172)) / 365), h = d.getHours() + d.getMinutes() / 60, sale = 7.6 - 0.65 * c, pone = 19.85 + 1.85 * c;
  return h < sale - 0.3 || h > pone + 0.6 ? 'noche' : h < sale + 2.2 ? 'manana' : h > pone - 1.4 ? 'atardecer' : 'tarde';
}

// ---------------- Lo que se comparte entre visitas ----------------
const NL = 10; // lámparas a la vez
const uL = { uNL: { value: 0 }, uLamP: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLamC: { value: Array.from({ length: NL }, () => new V3()) }, uLamQ: { value: Array.from({ length: NL }, () => new THREE.Vector4()) } };
const PRE = ` uniform int uNL; uniform vec4 uLamP[${NL}]; uniform vec3 uLamC[${NL}]; uniform vec4 uLamQ[${NL}]; uniform vec4 uTinte;`;
// Cada lámpara alumbra su estancia y un poco lo que hay tras la puerta; no atraviesa las paredes
const LUCES = `{ vec3 nW = inverseTransformDirection( geometryNormal, viewMatrix ); vec3 lam = vec3( 0. ); for ( int i = 0; i < ${NL}; i ++ ) { if ( i >= uNL ) break; vec3 d = uLamP[i].xyz - vPosW; float R = uLamP[i].w, d2 = dot( d, d ); if ( d2 > R * R ) continue; vec4 q = uLamQ[i]; vec2 o = max( max( q.xy - vPosW.xz, vPosW.xz - q.zw ), vec2( 0. ) ); float a = 1. - d2 / ( R * R ), nl = max( 0., dot( nW, d ) / sqrt( d2 + 1e-4 ) * .82 + .18 ); lam += uLamC[i] * ( a * a / ( 1. + d2 * .75 ) * nl * ( 1. - smoothstep( 0., .9, length( o ) ) ) ); } reflectedLight.directDiffuse += lam * BRDF_Lambert( material.diffuseColor ); }`;
const uni = (o = {}) => ({ ...uL, uTinte: { value: new THREE.Vector4(0, 0, 0, 0) }, ...o });
let G = null;
async function recursos(q) { // q: el nivel de calidad con el que se empieza (js/calidad.js)
  if (G && !G.perdido) return G;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0);
  const tex = await texturas(q.tex); tex.anisotropy = Math.min(q.anis, renderer.capabilities.getMaxAnisotropy());
  const g = { renderer, tex, env: entorno(renderer), geos: new Map(), mapas: new Map(), laminas: new Map(), minis: new Map(), perdido: false };
  const hace = (on, tinte, extra) => { const m = materialMuebles(tex, { on, extra }); m.userData.pre = PRE; m.userData.luces = LUCES; m.userData.col = ' diffuseColor.rgb *= .8 + .2 * smoothstep( 0., .45, vPosW.y );'; m.userData.fin = ' outgoingLight = mix( outgoingLight, uTinte.rgb, uTinte.a );'; m.userData.uni = uni(); m.userData.clave = 'm'; if (tinte) m.userData.uni.uTinte.value.set(...tinte); return m; };
  g.off = hace(false); g.on = hace(true); g.selOff = hace(false, [0.36, 0.62, 0.5, 0.16]); g.selOn = hace(true, [0.36, 0.62, 0.5, 0.16]); g.hace = hace;
  g.vidrio = new THREE.MeshStandardMaterial({ color: 0xDDEBEC, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.perdido = true; }, false);
  return (G = g);
}
// Material con un dibujo propio (alfombras, cuadros, carteles)
function conMapa(tex, { sombra = null, r = 1 } = {}) { const m = G.hace(false); m.userData.pre = PRE + ' uniform sampler2D uMapa;'; m.userData.col = ' diffuseColor.rgb *= texture( uMapa, vUvM ).rgb;' + (sombra ? SOMBRA : ''); if (sombra) m.userData.pre += SOMBRA_U; m.userData.uni = uni({ uMapa: { value: tex }, ...(sombra || {}) }); m.userData.clave = 'mapa' + (sombra ? 's' : ''); void r; return m; }
const lamina = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; };
// Dibujos de casa-solera.js: se pintan la primera vez que hacen falta y se quedan para toda la visita. fina: qué parte del tamaño, según la calidad
function laminaTex(d, v, fina) { const k = `solera|${d}|${v || ''}`; let t = G.mapas.get(k); if (!t) { const q = LAMINA[d]; t = lamina(pintaLamina(d, Math.round(q.px * fina), v)); t.anisotropy = G.tex.anisotropy; if (q.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } G.mapas.set(k, t); } return t; }
function laminaMat(d, v, fina, sel) { const k = `${d}|${v || ''}|${sel ? 1 : 0}`; let m = G.laminas.get(k); if (!m) { m = conMapa(laminaTex(d, v, fina)); if (sel) m.userData.uni.uTinte.value.copy(G.selOff.userData.uni.uTinte.value); G.laminas.set(k, m); } return m; }
const SOMBRA_U = ' uniform sampler2D uSombra; uniform vec4 uSala; uniform float uAlto;';
const SOMBRA = ' diffuseColor.rgb *= texture( uSombra, ( vPosW.xz - uSala.xy ) / ( uSala.zw - uSala.xy ) ).r;';
// Rincones más oscuros: distancia a las otras paredes, al suelo y al techo
const RINCON = ` { vec3 n = abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ) ); vec2 a = min( vPosW.xz - uSala.xy, uSala.zw - vPosW.xz ); a = max( a, vec2( 0. ) ); float f = ( 1. - .3 * exp( - a.x / .22 ) * ( 1. - n.x ) ) * ( 1. - .3 * exp( - a.y / .22 ) * ( 1. - n.z ) ) * ( 1. - .26 * exp( - max( vPosW.y, 0. ) / .2 ) * ( 1. - n.y ) ) * ( 1. - uTecho * .26 * exp( - max( uAlto - vPosW.y, 0. ) / .3 ) * ( 1. - n.y ) ); diffuseColor.rgb *= f; }`;

// ---------------- Obra: suelos, paredes, puertas y ventanas ----------------
const MAT_L = { cal: 0.94, papel: 0.9, piedra: 0.95, azulejo: 0.2, veta: 0.5, barro: 0.6, hidra: 0.42, hidra2: 0.42, tarima: 0.42, damero: 0.2, marmol: 0.2, empedrado: 0.85, ladrillo: 0.92, espiga: 0.42, hidra3: 0.42, losa: 0.22, estuco: 0.55, papel2: 0.9, azulejo2: 0.2, flores: 0.92, rayas: 0.92 };
const mt = (d) => { const m = mat(d.k || 0xFFFFFF, d.l, d.fr ? 0.5 : MAT_L[d.l] || 0.9); return d.e ? { ...m, e: d.e } : m; }; // e: dibujo más grande que en las telas
const TARIMA = mat(0, 'tarima').l, ESPIGA = mat(0, 'espiga').l, carp = (d, q) => (d.b ? pintada(d[q], 0.5) : madera(d[q], 0.5)), CAL = mat(0xFBF8F0, 'cal', 0.94);
const paño = (t, m, u0, u1, y0, y1, z = 0) => { if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return; const L = LADO[m.l] * (m.e || 1), P = [u0, y0, z, u1, y0, z, u1, y1, z, u0, y0, z, u1, y1, z, u0, y1, z], U = []; for (let i = 0; i < 18; i += 3) U.push(...(m.l === TARIMA ? [-P[i + 1] / L, P[i] / L] : [P[i] / L, -P[i + 1] / L])); t.add(m, P, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], U); };
// En la escalera no cuenta la altura: la misma caja se dibuja en las dos plantas y tiene que verse igual
const RINCON_ESC = ' { vec3 n = abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ) ); vec2 a = max( min( vPosW.xz - uSala.xy, uSala.zw - vPosW.xz ), vec2( 0. ) ); diffuseColor.rgb *= ( 1. - .24 * exp( - a.x / .16 ) * ( 1. - n.x ) ) * ( 1. - .28 * exp( - a.y / .22 ) * ( 1. - n.z ) ); }';
const lados = ['N', 'O', 'S', 'E'];
const localDe = (w) => ({ x: w.eje === 'x' ? w.en : 0, z: w.eje === 'x' ? 0 : w.en, ry: w.a * RAD, a: (u) => (w.lado === 'N' || w.lado === 'E' ? u : -u) });
// Hoja de puerta con cuarterones, con el gozne en x = 0
function hoja(t, m, w, h, o = {}) { const f = 0.095, g = 0.036; t.box(m, w - 0.01, h, g * 0.55, w / 2, 0.005, 0, { b: 0 }); for (const x of [f / 2 + 0.005, w - f / 2 - 0.005]) t.box(m, f, h, g, x, 0.005, 0); const ys = o.ys || [0, h * 0.42, h - f]; for (const y of ys) t.box(m, w - 2 * f, f, g, w / 2, y + 0.005, 0, { g: 0 }); for (let i = 0; i < ys.length - 1; i++) for (const s of [-1, 1]) t.box(m, w - 2 * f - 0.07, ys[i + 1] - ys[i] - f - 0.07, 0.008, w / 2, ys[i] + f + 0.04, s * (g * 0.27 + 0.003), { b: 0.004 }); for (const s of [-1, 1]) { t.box(M.laton, 0.03, 0.16, 0.005, w - f / 2, h * 0.45, s * (g / 2 + 0.002), { b: 0 }); t.tubo(M.laton, [[w - f / 2, h * 0.5, s * (g / 2)], [w - f / 2, h * 0.5, s * (g / 2 + 0.045)], [w - f / 2 - 0.1, h * 0.5, s * (g / 2 + 0.05)]], 0.007, { n: 8 }); } }
const arcoY = (q, w, y1, u, c) => { const r = Math.min(w / 2, 0.55), v = clamp((u - c) / (w / 2), -1, 1); return y1 - r + r * Math.sqrt(1 - v * v); };

// Los huecos de la caja de la escalera, medidos desde el suelo de abajo. En cada planta, el arco que da a la otra va tapado: solo se ve de refilón
const huecosEsc = (p, k) => huecos(p).flatMap((h) => (h.a === 'esc' || h.b === 'esc' ? [{ ...h, a: 'esc', tapa: k === 1, h }] : h.a === 'esc2' || h.b === 'esc2' ? [{ ...h, a: 'esc', x0: h.x0 - p.paso, x1: h.x1 - p.paso, y0: h.y0 + PLANTA, y1: h.y1 + PLANTA, base: PLANTA, tapa: k === 0 && !!h.b, h }] : []));

// k: si es la escalera, la planta desde la que se ve (0 o 1); la caja entera se hace igual en las dos
function hazSala(p, sala, est, k = null) {
  const caja = k != null, H = (caja ? PLANTA : 0) + (p.alto || ALTO), S = { sala, H, muros: {}, techo: null }, zo = deObra('z', est.z), mp = mt(deObra('p', est.p)), mz0 = zo.l && !zo.d ? mt(zo) : null, mz = caja ? null : mz0, su = deObra('s', est.s), ms = mt(su), dc = deObra('m', est.m), CARP = carp(dc, 'p'), CALLE = carp(dc, 'r'), VENT = dc.id && !dc.b ? madera(dc.v, 0.5) : pintada(dc.v, 0.5), q = sala.q, hz = zo.h || 0;
  // suelo, con los umbrales de las puertas
  const f = new Taller(), fd = su.d ? new Taller() : null, ad = zo.d && caja ? new Taller() : null, tile = (x0, z0, x1, z1, y = 0, giro = 0) => { if (fd) ponSuelo(fd, su.d, q, x0, z0, x1, z1, y + 0.0015, x0 === q[0] && x1 === q[2] && z0 === q[1] && z1 === q[3]); const L = LADO[ms.l], P = [x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0], U = []; for (let i = 0; i < 18; i += 3) U.push(...(giro ? [P[i + 2] / L, P[i] / L] : [P[i] / L, P[i + 2] / L])); f.add(ms, P, Array(6).fill([0, 1, 0]).flat(), U); };
  const giro = ms.l === TARIMA && q[3] - q[1] > q[2] - q[0]; if (caja) escalones(p, f, tile, mz0, CARP, zo, ad); else tile(...q, 0, giro);
  const H1 = H; for (const lado of lados) {
    const alta = sala.cielo && p.pl > 1 && lado === 'S', H = alta ? 2 * PLANTA : H1; // al patio da la casa con sus dos plantas
    const w = muro(sala, lado), L = localDe(w), t = new Taller(), b = new Taller(), v = new Taller(), c = new Taller(), fo = new Taller(); let a0 = L.a(w.d0), a1 = L.a(w.d1); if (a0 > a1) [a0, a1] = [a1, a0];
    for (const x of [t, b, v, c, fo]) x.push(L.x, 0, L.z, L.ry);
    const hs = (caja ? huecosEsc(p, k) : huecos(p)).filter((h) => (h.a === sala.id || h.b === sala.id) && h.eje === w.eje && Math.min(Math.abs((h.eje === 'x' ? h.x0 : h.z0) - w.en), Math.abs((h.eje === 'x' ? h.x1 : h.z1) - w.en)) < 0.02 && (h.b ? true : h.lado === lado)).filter((h) => { const m1 = h.eje === 'x' ? (h.x0 + h.x1) / 2 : (h.z0 + h.z1) / 2; return (w.n > 0 ? m1 < w.en : m1 > w.en); })
      .map((h) => { const k = h.eje === 'x' ? [h.z0, h.z1] : [h.x0, h.x1], u = [L.a(k[0]), L.a(k[1])].sort((x, y) => x - y); return { ...h, u0: u[0], u1: u[1], g: h.b ? (h.eje === 'x' ? h.x1 - h.x0 : h.z1 - h.z0) / 2 : MURO, h: h.h || h }; }).sort((x, y) => x.u0 - y.u0);
    const alto = (u0, u1, y0, y1) => { if (mz && y0 < hz) { paño(t, mz, u0, u1, y0, Math.min(y1, hz)); y0 = Math.min(y1, hz); } if (y1 > y0) paño(t, mp, u0, u1, y0, y1); };
    let u = a0 - 0.004; const tramos = []; // tramos de pared entre huecos, para zócalos y rodapiés
    for (const h of hs) {
      alto(u, h.u0, 0, H); alto(h.u0, h.u1, 0, h.y0); tramos.push([u, h.u0]); if (h.y0 > hz) tramos.push([h.u0, h.u1]); else if (h.y0 > 0) tramos.push([h.u0, h.u1, 1]); u = h.u1;
      const base = h.base || 0, W = h.u1 - h.u0, cx = (h.u0 + h.u1) / 2, arc = h.tipo === 'arco', ys = arc ? h.y1 - Math.min(W / 2, 0.55) : h.y1;
      alto(h.u0, h.u1, h.y1, H);
      const mj = h.tipo === 'puerta' ? CARP : h.tipo === 'calle' ? CALLE : CAL, jamba = (x, s) => { const P = [], z0 = 0, z1 = -h.g, A = [x, h.y0, z0], B = [x, h.y0, z1], C = [x, ys, z1], D = [x, ys, z0]; for (const k of s < 0 ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) P.push(...k); t.add(mj, P, Array(6).fill([s, 0, 0]).flat(), P.flatMap((_, i) => (i % 3 ? [] : [P[i + 2] / 1.6, -P[i + 1] / 1.6]))); };
      jamba(h.u0, 1); jamba(h.u1, -1);
      const n = arc ? 16 : 1; for (let i = 0; i < n; i++) { const x0 = h.u0 + (i / n) * W, x1 = h.u0 + ((i + 1) / n) * W, y0 = arc ? arcoY(0, W, h.y1, x0, cx) : h.y1, y1 = arc ? arcoY(0, W, h.y1, x1, cx) : h.y1; if (arc) { const L2 = LADO[mp.l] * (mp.e || 1), P = [x0, y0, 0, x1, y1, 0, x1, h.y1, 0, x0, y0, 0, x1, h.y1, 0, x0, h.y1, 0], U = []; for (let j = 0; j < 18; j += 3) U.push(P[j] / L2, -P[j + 1] / L2); t.add(mp, P, Array(6).fill([0, 0, 1]).flat(), U); } const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny), N = [-nx / l, -ny / l, 0], P = [x0, y0, 0, x0, y0, -h.g, x1, y1, -h.g, x0, y0, 0, x1, y1, -h.g, x1, y1, 0]; t.add(CAL, P, Array(6).fill(N).flat(), [0, 0, 0, 0.1, 0.1, 0.1, 0, 0, 0.1, 0.1, 0.1, 0]); }
      if (h.y0 === base) { const wz = [L.x, L.z], P = [[h.u0, 0], [h.u1, 0], [h.u1, -h.g], [h.u0, -h.g]].map(([x, z]) => [wz[0] + x * Math.cos(L.ry) + z * Math.sin(L.ry), wz[1] - x * Math.sin(L.ry) + z * Math.cos(L.ry)]), X = P.map((k) => k[0]), Z = P.map((k) => k[1]); tile(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), base, giro); }
      if (h.tipo === 'puerta' || h.tipo === 'calle') { const f1 = 0.075, m = h.tipo === 'calle' ? CALLE : CARP; for (const s of [-1, 1]) t.box(m, f1, h.y1 + f1, 0.022, cx + s * (W / 2 + f1 / 2 - 0.012), 0, 0.011); t.box(m, W + 2 * f1 - 0.024, f1, 0.022, cx, h.y1 - 0.012, 0.0115, { g: 0 }); }
      if (h.tipo === 'arco') { const A = [0xB9AA90, 0x8E7E68]; for (let i = 0; i < 24; i++) paño(fo, mat(new THREE.Color(A[1]).lerp(new THREE.Color(A[0]), i / 23).getHex(), 'liso', 1), h.u0, h.u1, base + ((h.y1 - base) * i) / 24, base + ((h.y1 - base) * (i + 1)) / 24, -h.g - 0.001); }
      if (h.tapa) paño(t, mp, h.u0 - 0.01, h.u1 + 0.01, base, h.y1, -h.g);
      if (h.tipo === 'balcon' || h.tipo === 'cierro') { balcon(h, W, cx, t, v, VENT, h.tipo === 'cierro'); c.cara(M.loza, W, h.y1, cx, h.y1 / 2, -MURO + 0.005, { u: [0, 0, 1, 1] }); }
      if (h.tipo === 'ventana' && h.b === sala.id) { // desde el patio: la reja, y dentro no se ve nada hasta que se pasea
        const a = h.y1 - h.y0, zr = -0.05, nr = Math.max(3, Math.round(W / 0.115)); t.box(mat(0xC67A50, 'cal', 0.7), W + 0.14, 0.035, 0.2, cx, h.y0 - 0.02, -0.03, { b: 0.01 }); for (let i = 0; i <= nr; i++) t.cil(M.forja, 0.007, 0.007, a, h.u0 + 0.01 + (i / nr) * (W - 0.02), h.y0, zr, { seg: 6 }); for (const y of [0.14, 0.86]) t.box(M.forja, W, 0.022, 0.009, cx, h.y0 + a * y, zr, { b: 0 }); paño(fo, mat(0x6E7C80, 'liso', 0.4), h.u0, h.u1, h.y0, h.y1, -h.g);
      }
      if (h.tipo === 'ventana' && h.b !== sala.id) {
        const m = VENT, zf = -0.2, a = h.y1 - h.y0; t.box(mat(0xC67A50, 'cal', 0.7), W + 0.14, 0.035, 0.26, cx, h.y0 - 0.02, -0.07, { b: 0.01 });
        for (const s of [-1, 1]) { t.box(m, 0.05, a, 0.05, cx + s * (W / 2 - 0.025), h.y0, zf); t.box(m, 0.04, a - 0.1, 0.035, cx + s * 0.022, h.y0 + 0.05, zf); for (const y of [0.05, a - 0.09]) t.box(m, W / 2 - 0.07, 0.045, 0.035, cx + s * (W / 4), h.y0 + y, zf, { g: 0 }); const nb = a > 1.2 ? 3 : 2; for (let i = 1; i < nb; i++) t.box(m, W / 2 - 0.07, 0.018, 0.022, cx + s * (W / 4), h.y0 + (a * i) / nb, zf, { g: 0 }); } t.box(m, W, 0.05, 0.05, cx, h.y0, zf, { g: 0 }); t.box(m, W, 0.05, 0.05, cx, h.y1 - 0.05, zf, { g: 0 });
        v.cara(M.loza, W - 0.08, a - 0.08, cx, h.y0 + a / 2, zf);
        if (!h.b) { const zr = -MURO + 0.05, nr = Math.max(3, Math.round(W / 0.115)); for (let i = 0; i <= nr; i++) t.cil(M.forja, 0.007, 0.007, a, h.u0 + 0.01 + (i / nr) * (W - 0.02), h.y0, zr, { seg: 6 }); for (const y of [0.14, 0.86]) t.box(M.forja, W, 0.022, 0.009, cx, h.y0 + a * y, zr, { b: 0 }); }
        c.cara(M.loza, W, a, cx, h.y0 + a / 2, -MURO + 0.005, { u: [0, 0, 1, 1] });
      }
      if (est.c && !sala.cielo && !caja && /ventana|balcon|cierro/.test(h.tipo)) {
        const mc = est.c === 'crudo' ? mat(0xF4EBD8, 'tela', 0.95) : tela(colorTela(est.c)), hy = Math.min(H - 0.12, h.y1 + 0.2), y0 = Math.max(0.03, h.y0 > 0.8 ? h.y0 - 0.32 : 0.05); t.cil(M.laton, 0.011, 0.011, W + 0.56, cx - W / 2 - 0.28, hy, 0.075, { rz: -PI / 2, seg: 8 }); for (const s of [-1, 1]) { t.esf(M.laton, 0.022, cx + s * (W / 2 + 0.29), hy, 0.075); cortinon(t, mc, 0.34, hy - y0, cx + s * (W / 2 + 0.07), y0, 0.075, 0, { am: 0.02 }); }
      }
    }
    alto(u, a1 + 0.004, 0, H); tramos.push([u, a1]); // 4 mm de más: en el rincón no asoma lo de detrás
    for (const [x0, x1, corto] of tramos) { if (x1 - x0 < 0.02) continue; const W = x1 - x0, cx = (x0 + x1) / 2; if (mz && !corto) { if (zo.ro) t.box(mz, W, hz, 0.014, cx, 0, 0.007, { b: 0.004, g: 0 }); else if (zo.l.startsWith('azulejo') || zo.l === 'losa') { const az = zo.l === 'losa'; t.box(mat(az ? oscuro(zo.k, 0.62) : 0x2F5F9A, 'liso', 0.2), W, 0.03, 0.014, cx, hz - 0.004, 0.006, { b: 0.005 }); t.box(mat(az ? zo.k : zo.l === 'azulejo' ? 0xE9D9A8 : 0xF1EEE4, 'liso', 0.2), W, 0.022, 0.012, cx, hz + 0.026, 0.005, { b: 0.004 }); } else if (zo.fr) { t.box(mz, W, 0.045, 0.03, cx, hz - 0.01, 0.014, { g: 0 }); t.box(mz, W, 0.12, 0.018, cx, 0, 0.009, { g: 0 }); const n = Math.max(1, Math.round(W / 0.42)); for (let i = 0; i <= n; i++) t.box(mz, 0.06, hz - 0.12, 0.014, x0 + 0.03 + (i / n) * (W - 0.06), 0.11, 0.007, { b: 0.003 }); } else if (zo.l === 'piedra') t.box(mat(0xCFC4AE, 'cal', 0.9), W, 0.05, 0.03, cx, hz - 0.01, 0.014, { b: 0.006 }); else t.box(mat(oscuro(zo.k, 0.8), 'liso', 0.8), W, 0.018, 0.003, cx, hz - 0.004, 0.001, { b: 0 }); } else if (!mz && !zo.d && !sala.cielo && !caja) t.box(ms.l === TARIMA || ms.l === ESPIGA ? CARP : mat(0xB9694A, 'cal', 0.6), W, 0.085, 0.012, cx, 0, 0.006, { b: 0.003, g: 0 }); }
    let az = null; if (zo.d && !caja) { az = new Taller(); az.push(L.x, 0, L.z, L.ry); ponArista(az, tramos, hs); }
    if (alta) for (const [id, l, c0, W, a, y0] of p.fuera) if (l === 'N' && todas(p).find((x) => x.id === id).k) { const cx = L.a(c0 - p.paso), y = y0 + PLANTA; paño(t, mat(0x54646A, 'liso', 0.15), cx - W / 2, cx + W / 2, y, y + a, 0.004); for (const s of [-1, 0, 1]) t.box(VENT, 0.055, a, 0.03, cx + s * (W / 2 - 0.02), y, 0.012, { b: 0.004 }); for (const h of [0, a / 2, a - 0.05]) t.box(VENT, W, 0.05, 0.028, cx, y + h, 0.012, { b: 0.004, g: 0 }); t.box(mat(0xC67A50, 'cal', 0.7), W + 0.16, 0.04, 0.12, cx, y - 0.04, 0.05, { b: 0.008 }); }
    if (sala.cielo) { const n = Math.ceil((a1 - a0) / 0.19), T = [0xC17A52, 0xB36A45, 0xCB8A61, 0xA9603E]; for (let i = 0; i < n; i++) { const x = a0 + ((i + 0.5) / n) * (a1 - a0); t.push(x, H - 0.03, 0.26, 0, 1, -PI / 2 + 0.32); t.torno(mat(T[(i * 7) % 4], 'cal', 0.9), [[0.075, 0], [0.095, 0], [0.085, 0.46]], 0, 0, 0, { arc: PI, seg: 8, ry: -PI / 2 }); t.pop(); } t.box(CAL, a1 - a0, 0.09, 0.12, (a0 + a1) / 2, H - 0.12, 0.05); }
    // canto de la pared, para la vista de casa de muñecas
    const g = 0.15, cn = mat(0xFFFDF6, 'liso', 0.95), P = (x0, x1, z0, z1) => { b.add(cn, [x0, H, z1, x1, H, z1, x1, H, z0, x0, H, z1, x1, H, z0, x0, H, z0], Array(6).fill([0, 1, 0]).flat()); }; P(a0 - g, a1 + g, -g, 0); for (const [x, s] of [[a0, -1], [a1, 1]]) { const X = x + s * g; paño(b, CAL, Math.min(x + s * 0.004, X), Math.max(x + s * 0.004, X), -0.12, H, 0); const A = [X, -0.12, 0], B = [X, -0.12, -g], C = [X, H, -g], D = [X, H, 0], Q = []; for (const k of s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) Q.push(...k); b.add(CAL, Q, Array(6).fill([s, 0, 0]).flat()); }
    S.muros[lado] = { w, L, hs, pared: t.build(), borde: b.build(), vidrio: v.P.length ? v.build() : null, claro: c.P.length ? c.build() : null, fondo: fo.P.length ? fo.build() : null, azulejo: az && az.P.length ? az.build() : null };
  }
  S.suelo = f.build(); if (fd) S.dibujado = [su.d, fd.build()]; if (ad) S.azulejo = ad.build();
  // peana de la maqueta
  const e = new Taller(), g = 0.15, x0 = q[0] - g, x1 = q[2] + g, z0 = q[1] - g, z1 = q[3] + g; e.box(mat(0xE9DFCB, 'liso', 0.95), x1 - x0, 0.14, z1 - z0, (x0 + x1) / 2, -0.145, (z0 + z1) / 2, { b: 0.004 }); S.peana = e.build();
  // techo: se ve paseando y al elegirlo
  if (!sala.cielo) S.techo = techo(new Taller(), sala, H, deObra('t', est.t)).build();
  return S;
}
// Los peldaños, con su mamperlán de madera, los dos descansillos, el zócalo que sube con ellos y el pasamanos
function escalones(p, f, tile, mz, CARP, zo, ad) {
  const { q, z0, z1 } = p.esc, n = Math.round(PLANTA / 0.185), r = PLANTA / n, g = (z0 - z1) / (n - 1), cx = (q[0] + q[2]) / 2, an = q[2] - q[0], mr = mat(0xF4EEE0, 'azulejo2', 0.25), hz = zo.ro ? zo.h : 0.95;
  tile(q[0], z0, q[2], q[3], 0); tile(q[0], q[1], q[2], z1, PLANTA);
  for (let i = 0; i < n; i++) { const z = z0 - i * g; if (i < n - 1) tile(q[0], z - g, q[2], z, (i + 1) * r); f.push(0, 0, z); paño(f, mr, q[0], q[2], i * r, (i + 1) * r); f.pop(); f.box(CARP, an, 0.045, 0.05, cx, (i + 1) * r - 0.043, z + 0.004, { b: 0.008, g: 0 }); }
  const Y = (z) => subida(p, z), m = mz || null, Q = (x, s, za, zb) => { if (ad) { aristaEscalera(ad, x, s, za, zb, Y(za), Y(zb), Y(za) === Y(zb) ? 0 : 0.22, hz); f.tubo(mat(0x1F5F43, 'liso', 0.2), [[x, Y(za) + hz, za], [x, Y(zb) + hz, zb]], 0.011, { n: 2, seg: 5 }); } if (!m) return; const L = LADO[m.l] * (m.e || 1), b = Y(za) === Y(zb) ? 0 : 0.22, P = [[x, Y(za) - b, za], [x, Y(zb) - b, zb], [x, Y(zb) + hz, zb], [x, Y(za) + hz, za]], A = [], U = []; for (const i of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const v = P[i]; A.push(...v); U.push((s * -v[2]) / L, -(v[1]) / L); } f.add(m, A, Array(6).fill([s, 0, 0]).flat(), U); f.tubo(mat(0x2F5F9A, 'liso', 0.3), [[x, Y(za) + hz, za], [x, Y(zb) + hz, zb]], 0.011, { n: 2, seg: 5 }); };
  const xa = q[0] + 0.004, xb = q[2] - 0.004; Q(xa, 1, q[3], z0); Q(xa, 1, z0, z1); Q(xa, 1, z1, q[1]); Q(xb, -1, z0, z1);
  const P = [q[3] - 0.5, z0, z1, q[1] + 0.35].map((z) => [q[0] + 0.075, Y(z) + 1.02, z]); f.tubo(CARP, P, 0.021, { n: 40, seg: 8 }); for (const k of [0.04, 0.35, 0.65, 0.96]) { const z = z0 + (z1 - z0) * k, y = Y(z) + 1.02; f.tubo(M.forja, [[q[0], y - 0.07, z], [q[0] + 0.07, y - 0.07, z], [q[0] + 0.075, y - 0.02, z]], 0.007, { n: 6 }); }
}
// Balcón (o cierro de cristales) visto desde dentro: dos hojas acristaladas hasta el suelo y, fuera, la baranda
function balcon(h, W, cx, t, v, m, cierro) {
  const zf = -0.2, a = h.y1, pa = 0.62, zr = -MURO - 0.42, w2 = W + (cierro ? 0.3 : 0.5);
  for (const s of [-1, 1]) { t.box(m, 0.05, a, 0.05, cx + s * (W / 2 - 0.025), 0, zf); t.box(m, 0.04, a - 0.06, 0.035, cx + s * 0.022, 0.01, zf); t.box(m, W / 2 - 0.07, pa, 0.028, cx + s * (W / 4), 0.02, zf, { g: 0 }); t.box(m, W / 2 - 0.2, pa - 0.2, 0.012, cx + s * (W / 4), 0.12, zf + 0.018, { b: 0.006 }); for (const y of [pa, 1.4, a - 0.09]) t.box(m, W / 2 - 0.07, 0.045, 0.035, cx + s * (W / 4), y, zf, { g: 0 }); }
  t.box(m, W, 0.05, 0.05, cx, a - 0.05, zf, { g: 0 }); v.cara(M.loza, W - 0.08, a - pa - 0.08, cx, pa + (a - pa) / 2, zf);
  t.box(mat(0xD9CDB4, 'cal', 0.85), w2 + 0.06, 0.1, 0.47, cx, -0.1, -MURO - 0.235, { b: 0.01 });
  if (!cierro) { const n = Math.round(w2 / 0.115); for (let i = 0; i <= n; i++) t.cil(M.forja, 0.008, 0.008, 0.96, cx - w2 / 2 + (i / n) * w2, 0, zr, { seg: 6 }); for (const s of [-1, 1]) for (const z of [0.14, 0.28]) t.cil(M.forja, 0.008, 0.008, 0.96, cx + s * (w2 / 2), 0, zr + z, { seg: 6 }); for (const y of [0.05, 0.94]) { t.box(M.forja, w2 + 0.03, 0.028, 0.03, cx, y, zr, { b: 0.004 }); for (const s of [-1, 1]) t.box(M.forja, 0.03, 0.028, 0.42, cx + s * (w2 / 2), y, zr + 0.21, { b: 0.004 }); } return; }
  t.box(m, w2, 0.7, 0.04, cx, 0, zr); for (const y of [1.55, a]) t.box(m, w2, 0.05, 0.05, cx, y, zr, { g: 0 }); for (let i = 0; i <= 3; i++) t.box(m, 0.045, a, 0.045, cx - w2 / 2 + (i / 3) * w2, 0, zr); for (const s of [-1, 1]) t.box(m, 0.04, 0.7, 0.42, cx + s * (w2 / 2), 0, zr + 0.21); v.cara(M.loza, w2, a - 0.7, cx, 0.7 + (a - 0.7) / 2, zr);
}
const oscuro = (k, f) => new THREE.Color(k).multiplyScalar(f).getHex();
const TELAS = { blanco: 0xF8F4EA, celeste: 0xA9C3D3, lila: 0xB9A7C2, choco: 0x74503C, granate: 0x9B3F3F, oliva: 0x7C8C5C, marino: 0x4C6484, mostaza: 0xD9A646, teja: 0xC4714E, rosa: 0xD9A0A0, gris: 0xA9A69E };
const colorTela = (k) => TELAS[k] || 0xF4EBD8;

// Maqueta de la casa entera: muros cortados a media altura
function hazMaqueta(p, corte = 0.92) {
  const t = new Taller(), xs = new Set(), zs = new Set(), add = (S, ...v) => v.forEach((k) => S.add(Math.round(k * 1000) / 1000)), R = todas(p).map((s) => s.q), hs = huecos(p);
  for (const q of R) { add(xs, q[0], q[2], q[0] - MURO, q[2] + MURO); add(zs, q[1], q[3], q[1] - MURO, q[3] + MURO); } for (const h of hs) { add(xs, h.x0, h.x1); add(zs, h.z0, h.z1); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b), en = (q, x, z, m = 0) => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m;
  const alto = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return 0; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if (R.some((q) => en(q, x, z)) || !R.some((q) => en(q, x, z, MURO))) return 0; const h = hs.find((k) => en([k.x0, k.z0, k.x1, k.z1], x, z)); return h ? Math.min(corte, h.y0) : corte; };
  const ca = mat(0xFFFDF6, 'liso', 0.95), la = mat(0xF1E8D6, 'cal', 0.95), Q = (m, a, b, c, d, n) => t.add(m, [...a, ...b, ...c, ...a, ...c, ...d], Array(6).fill(n).flat());
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const h = alto(i, j); if (!h) continue; const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1]; Q(ca, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0]); const v = [[alto(i + 1, j), [x1, z1], [x1, z0], [1, 0, 0]], [alto(i - 1, j), [x0, z0], [x0, z1], [-1, 0, 0]], [alto(i, j + 1), [x0, z1], [x1, z1], [0, 0, 1]], [alto(i, j - 1), [x1, z0], [x0, z0], [0, 0, -1]]]; for (const [k, a, b, n] of v) if (k < h) Q(la, [a[0], k, a[1]], [b[0], k, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], n); }
  for (const k of p.esc ? [0, 1] : [0]) { // una peana por planta
    const L = todas(p).filter((s) => (s.k || 0) === k).map((s) => s.q), g = MURO + 0.1, x0 = Math.min(...L.map((q) => q[0])) - g, x1 = Math.max(...L.map((q) => q[2])) + g, z0 = Math.min(...L.map((q) => q[1])) - g, z1 = Math.max(...L.map((q) => q[3])) + g; t.box(mat(0xE4D9C2, 'liso', 0.95), x1 - x0, 0.2, z1 - z0, (x0 + x1) / 2, -0.21, (z0 + z1) / 2, { b: 0.006 });
  }
  if (p.esc) { // la escalera, cortada como los muros abajo, y bajando a oscuras arriba
    const { q, z0, z1 } = p.esc, n = Math.round(PLANTA / 0.185), g = (z0 - z1) / (n - 1), su = mat(0xE2C9A6, 'liso', 0.9), cx = (q[0] + q[2]) / 2, an = q[2] - q[0], llano = (x, a, b, m, y = 0.004) => t.box(m, an, 0.006, a - b, x, y, (a + b) / 2, { b: 0 }); llano(cx, q[3], z0, su); llano(cx + p.paso, z1, q[1], su);
    for (let i = 0; i < n - 1; i++) { const z = z0 - i * g, y = ((i + 1) * PLANTA) / n, k = 1 - 0.68 * (1 - i / (n - 2)); if (y < corte) t.box(su, an, y, g, cx, 0, z - g / 2, { b: 0.006 }); llano(cx + p.paso, z, z - g, mat(oscuro(0xD8BE98, k), 'liso', 0.9)); llano(cx + p.paso, z - g + 0.02, z - g, mat(oscuro(0x8A6A48, k), 'liso', 0.9), 0.008); }
    const c = z0 - Math.floor(corte / (PLANTA / n)) * g; t.box(ca, an, corte, c - q[1], cx, 0, (c + q[1]) / 2, { b: 0 });
  }
  return t.build();
}

// ---------------- Vista ----------------
// opts: { t, h, luz, foto(o, i) → Promise<{ im, ar }>, alElegir, alMover, alSoltar, alTocar, alCambiarSala, alSalir, alVacio, nocivo }
export async function creaCasa(host, opts) {
  const caida = seCayo(), reg = regulador('casa', () => nivel()); let Q = reg.q, acabado = null; ensaya(reg);
  const g = await recursos(Q), { renderer } = g, conAcabado = admiteAcabado(renderer), canvas = renderer.domElement; canvas.className = 'cs-lienzo'; host.append(canvas);
  const h = opts.h, escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200), sol = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xFFFDF8, 0xE6D8C2, 0.5), obra = new THREE.Group(), cosas = new THREE.Group(), fuera = new THREE.Group(), marca = new THREE.Group();
  escena.add(sol, sol.target, hemi, obra, cosas, fuera, marca); escena.environment = g.env; sol.castShadow = true; sol.shadow.normalBias = 0.018; sol.shadow.bias = -0.0002; sol.shadow.radius = 2;
  let p = plano(h), modo = 'sala', sala = p.salas[0], hora = HORAS.tarde, W = 1, Hh = 1, vivo = true, sucio = true, elegido = null, S = {}, puertas = [], margen = { a: 0, b: 0, c: 0 }, t0 = performance.now(), paseo = null, tick = 0, arriba = false; const reducido = !!opts.quieto, piezas = new Map(), pend = new Set();
  const orb = { th: 0.5, ph: 0.62, d: 12, x: 0, y: 0.9, z: 0, zoom: 1, px: 0, pz: 0 }, meta = {}; let trans = null;
  const M_S = { on: g.on, off: g.off };

  // ---- Obra ----
  const matSala = (s) => { const c = document.createElement('canvas'), q = s.q; c.width = Math.ceil((q[2] - q[0]) * 26); c.height = Math.ceil((q[3] - q[1]) * 26); const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; const U = { uSombra: { value: tx }, uSala: { value: new THREE.Vector4(...q) }, uAlto: { value: p.alto || ALTO }, uTecho: { value: 0 } }, esc = p.esc && (s === p.esc.abajo || s === p.esc.arriba), D = {}, hz = (sue, d) => { const m = g.hace(false); m.userData.pre = PRE + SOMBRA_U + ' uniform float uTecho;' + (d ? ' uniform sampler2D uMapa;' : ''); m.userData.col = (d ? ' diffuseColor.rgb *= texture( uMapa, vUvM ).rgb;' : '') + (esc ? RINCON_ESC : RINCON + (sue ? SOMBRA : '')); m.userData.uni = uni(d ? { ...U, uMapa: { value: laminaTex(d, '', fino()) } } : U); m.userData.clave = (esc ? 'escalera' : sue ? 'suelo' : 'pared') + (d ? 'd' : ''); return m; }, r = { c, tx, U, suelo: hz(1), pared: hz(0), de: (sue, d) => D[d] || (D[d] = hz(sue, d)), suelta() { tx.dispose(); for (const m of [r.suelo, r.pared, ...Object.values(D)]) m.dispose(); } }; return r; };
  const malla = (geo, m, o = {}) => { const x = new THREE.Mesh(geo, m); x.castShadow = o.s !== 0; x.receiveShadow = o.r !== 0; x.matrixAutoUpdate = false; x.updateMatrix(); return x; };
  let maqueta = null, cieloTex = null, cieloMat = null, domo = null;
  function tira(o) { o.traverse((x) => { if (x.geometry && !x.userData.comun) x.geometry.dispose(); if (x.userData.propio) { x.material.map.dispose(); x.material.dispose(); } }); o.clear(); }
  function levanta(soloSala = null) {
    if (!soloSala) { for (const k in S) S[k].m.suelta(); tira(obra); S = {}; maqueta = null; ponPuertas(); }
    for (const s of todas(p)) {
      const esc = !!p.esc && (s === p.esc.abajo || s === p.esc.arriba); if (soloSala && (esc ? p.esc.de : s.id) !== soloSala) continue; if (S[s.id]) { tira(S[s.id].g); obra.remove(S[s.id].g); }
      const b = esc ? hazSala(p, p.esc.abajo, estilo(h, p.salas.find((k) => k.id === p.esc.de)), s.k || 0) : hazSala(p, s, estilo(h, s)), m = S[s.id] ? S[s.id].m : matSala(s), gr = new THREE.Group(), r = { ...b, m, g: gr, lados: {} };
      r.oSuelo = malla(b.suelo, m.suelo, { s: 0 }); r.oPeana = malla(b.peana, m.pared, { s: 0 }); gr.add(r.oSuelo, r.oPeana); if (b.dibujado) gr.add(malla(b.dibujado[1], m.de(1, b.dibujado[0]), { s: 0 })); if (b.azulejo) gr.add(malla(b.azulejo, m.de(0, 'arista'), { s: 0 })); if (b.techo) { r.oTecho = malla(b.techo, m.pared); gr.add(r.oTecho); }
      for (const l of lados) { const x = b.muros[l], k = new THREE.Group(); k.add((r.lados[l] = { g: k, w: x.w, pared: malla(x.pared, m.pared), borde: malla(x.borde, m.pared, { s: 0 }) }).pared, r.lados[l].borde); if (x.vidrio) k.add((r.lados[l].vidrio = malla(x.vidrio, g.vidrio, { s: 0, r: 0 }))); if (x.claro) k.add((r.lados[l].claro = malla(x.claro, cieloMat, { s: 0, r: 0 }))); if (x.fondo) k.add((r.lados[l].fondo = malla(x.fondo, g.off, { s: 0 }))); if (x.azulejo) k.add(malla(x.azulejo, m.de(0, 'arista'), { s: 0 })); gr.add(k); }
      if (esc) { // un farol en la pared, a media subida; arriba es la misma caja, corrida y bajada una planta
        const z = (p.esc.z0 + p.esc.z1) / 2, f = forma({ i: 'farol_pared' }), a = new THREE.Mesh(f.geo, hora.oscuro ? g.on : g.off), P = [s.k ? p.paso : 0, s.k ? -PLANTA : 0]; a.userData.comun = 1; a.position.set(p.esc.q[0] + 0.004, subida(p, z) + 2.05, z); a.rotation.y = PI / 2; gr.add(a); gr.position.set(P[0], P[1], 0); r.farol = a; const l = f.r.luces[0]; r.luz = { ...l, p: [a.position.x + P[0] + l.p[2], a.position.y + P[1] + l.p[1], z - l.p[0]] };
      }
      S[s.id] = r; obra.add(gr); if (!esc) sombraSala(s.id);
    }
  }
  function ponPuertas() {
    for (const q of puertas) { tira(q.g); obra.remove(q.g); } const dc = deObra('m', estilo(h, sala).m), CARP = carp(dc, 'p'), CALLE = carp(dc, 'r');
    puertas = huecos(p).filter((q) => q.tipo === 'puerta' || q.tipo === 'calle').map((q) => { const calle = q.tipo === 'calle', t = new Taller(), w = q.eje === 'x' ? q.z1 - q.z0 : q.x1 - q.x0, m = calle ? CALLE : CARP; const gr = new THREE.Group(), hojas = [];
      if (calle) { for (const s of [0, 1]) { const u = new Taller(), W2 = w / 2; hoja(u, m, W2, q.y1, { ys: [0, 0.32, q.y1 * 0.62, q.y1 - 0.095] }); for (const y of [0.19, 0.44, q.y1 * 0.55, q.y1 * 0.7, q.y1 - 0.17]) for (let i = 0; i < 4; i++) for (const z of [-1, 1]) u.esf(M.laton, 0.011, 0.05 + (i / 3) * (W2 - 0.1), y, z * 0.02, { n: 3, seg: 7 }); hojas.push(u.build()); void s; } } else { hoja(t, m, w, q.y1); hojas.push(t.build()); }
      const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; gr.rotation.y = q.eje === 'x' ? PI / 2 : 0; gr.position.set(cx, 0, cz); if (calle) gr.position.z = q.z0 + 0.045; const ms = hojas.map((x, i) => { const a = new THREE.Mesh(x, g.off), k = new THREE.Group(); a.castShadow = a.receiveShadow = true; k.add(a); k.position.x = i ? w / 2 : -w / 2; if (calle) k.scale.x = 1.016; if (i) k.rotation.y = PI; k.userData.b = i ? PI : 0; gr.add(k); return k; }); obra.add(gr);
      return { q, g: gr, hojas: ms, calle, abre: 0, quiere: 0, lado: 1, cx, cz }; });
  }
  // Mancha suave de cada mueble en el suelo
  function sombraSala(id) {
    const r = S[id]; if (!r) return; const { c, tx } = r.m, k = c.getContext('2d'), q = r.sala.q, e = 26; k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height);
    for (const o of h.m) { const d = mueble[o.i]; if (d.t === 'pared' || d.t === 'techo' || d.t === 'alfombra' || o.en || (elegido === o.u && arr && arr.o === o) || salaEn(p, o.x, o.z) !== r.sala) continue; const b = huella(d); k.setTransform(e, 0, 0, e, (o.x - q[0]) * e, (o.z - q[1]) * e); k.rotate(-(o.a || 0) * RAD); for (let i = 0; i < 6; i++) { const m = 0.13 - i * 0.045; k.fillStyle = 'rgba(58,38,20,.085)'; k.beginPath(); k.roundRect ? k.roundRect(b[0] - m, b[2] - m, b[1] - b[0] + 2 * m, b[3] - b[2] + 2 * m, Math.max(0.01, m + 0.06)) : k.rect(b[0] - m, b[2] - m, b[1] - b[0] + 2 * m, b[3] - b[2] + 2 * m); k.fill(); } }
    tx.needsUpdate = true;
  }

  // ---- Muebles ----
  function forma(o) { const k = `${o.i}|${o.k || ''}|${o.ar ? o.ar.toFixed(2) : ''}|${o.q || ''}`; let f = g.geos.get(k); if (!f) { const d = mueble[o.i]; if (d.al) f = { geo: alfombraGeo(o.i, d.al[0], d.al[1]), r: {} }; else { const t = new Taller(), r = MUEBLES[o.i](t, o.k, o.ar, o.q) || {}; if (r.laminas) for (const l of r.laminas) { l.geo = l.t.build(); delete l.t; } f = { geo: t.P.length ? t.build() : null, r }; } g.geos.set(k, f); } return f; }
  const fino = () => (Q.tex < 512 ? 0.5 : Q.det < 512 ? 0.75 : 1);
  const dibujo = (k, f) => { let t = g.mapas.get(k); if (!t) { t = lamina(f()); g.mapas.set(k, t); } return t; };
  const plana = (w, hh, u = [0, 0, 1, 1]) => { const t = new Taller(); t.cara(mat(0xFFFFFF, 'liso', 0.55), w, hh, 0, 0, 0, { u }); return t.build(); };
  const ovalo = (w, hh) => { const t = new Taller(), n = 36, P = [], N = [], U = []; for (let i = 0; i < n; i++) for (const j of [null, i, i + 1]) { const a = j == null ? 0 : (j / n) * 2 * PI, c = j == null ? 0 : Math.cos(a), s = j == null ? 0 : Math.sin(a); P.push((c * w) / 2, (s * hh) / 2, 0); N.push(0, 0, 1); U.push(0.5 + c / 2, 0.5 - s / 2); } t.add(mat(0xFFFFFF, 'liso', 0.5), P, N, U); return t.build(); };
  const luzDe = (o) => (o.n === 1 || (o.n !== 0 && !!hora.oscuro)) ? 1 : 0;
  function lienzoDe(o, i, w, hh, forma2) { // cuadro o foto: se pinta en un lienzo del tamaño justo
    const e = 512 / Math.max(w, hh), c = document.createElement('canvas'); c.width = Math.round(w * e); c.height = Math.round(hh * e); const k = c.getContext('2d'); const gr = k.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, '#E9DFC8'); gr.addColorStop(1, '#CDBF9F'); k.fillStyle = gr; k.fillRect(0, 0, c.width, c.height);
    const tx = lamina(c), m = conMapa(tx), a = new THREE.Mesh(forma2 === 'ov' ? ovalo(w, hh) : plana(w, hh), m); a.receiveShadow = true; a.userData.pinta = (im) => { const A = im.naturalWidth || im.width, B = im.naturalHeight || im.height, s = Math.min(A / c.width, B / c.height); k.imageSmoothingQuality = 'high'; k.drawImage(im, (A - c.width * s) / 2, (B - c.height * s) * (B > A ? 0.3 : 0.5), c.width * s, c.height * s, 0, 0, c.width, c.height); tx.needsUpdate = true; sucio = true; }; a.userData.suelta = () => { tx.dispose(); m.dispose(); }; void o; void i; return a;
  }
  function pon(o) {
    quita(o.u); const d = mueble[o.i], f = forma(o), r = f.r, gr = new THREE.Group(), P = { o, d, g: gr, r, anim: [] }; gr.userData.u = o.u;
    if (f.geo) { const m = new THREE.Mesh(f.geo, d.al ? alfMat(o) : g.off); m.userData.comun = 1; m.castShadow = !d.al; m.receiveShadow = true; m.userData.u = o.u; P.malla = m; gr.add(m); }
    if (r.laminas) P.laminas = r.laminas.map((l) => { const m = new THREE.Mesh(l.geo, laminaMat(l.d, l.v, fino())); m.userData.comun = 1; m.castShadow = m.receiveShadow = true; P.malla.add(m); return m; }); // cuelgan del mueble: si se mece, se mecen
    if (r.vidrio) for (const [w, hh, x, y, z, ry] of r.vidrio) { const v = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), g.vidrio); v.position.set(x, y, z); v.rotation.y = ry || 0; gr.add(v); }
    if (r.tubos) for (const [x, y, z, pf] of r.tubos) { const v = new THREE.Mesh(new THREE.LatheGeometry(pf.map(([a, b]) => new THREE.Vector2(a, b)), 20), g.vidrio); v.position.set(x, y, z); gr.add(v); }
    const Q = r.cuadros || (r.cuadro ? [r.cuadro] : []); P.cuadros = Q.map((q, i) => { const a = lienzoDe(o, i, q[0], q[1], q[3]); if (q[3] === 'cab') { a.position.set(q[4], q[5], q[6]); a.rotation.x = q[7]; } else a.position.set(q[4] || 0, q[5] || 0, q[2] + 0.001); gr.add(a); if (opts.foto) { pend.add(a); opts.foto(o, i).then((im) => { if (im && vivo && piezas.get(o.u) === P) a.userData.pinta(im); }).catch(() => {}).finally(() => pend.delete(a)); } return a; });
    if (r.cartel) { const [w, hh, z, k] = r.cartel, a = new THREE.Mesh(plana(w, hh), conMapa(dibujo('cartel' + k, () => cartelCine(k)))); a.position.z = z + 0.004; a.receiveShadow = true; gr.add(a); }
    if (r.alfombra) { const [w, hh, id, k] = r.alfombra, a = new THREE.Mesh(alfombraGeo(id, w, hh, 1), conMapa(dibujo('tapiz' + k, () => DIBUJO.persa(w, hh, o.k)))); a.receiveShadow = a.castShadow = true; gr.add(a); const t = new Taller(); t.cil(M.laton, 0.012, 0.012, w + 0.16, -w / 2 - 0.08, hh / 2 + 0.012, 0.02, { rz: -PI / 2, seg: 8 }); for (const s of [-1, 1]) t.esf(M.laton, 0.024, s * (w / 2 + 0.09), hh / 2 + 0.012, 0.02); gr.add(new THREE.Mesh(t.build(), g.off)); }
    if (r.reloj) { const [x, y, z, R] = r.reloj, ag = (l, w) => { const t = new Taller(); t.box(M.negro, w, l, 0.003, 0, -l * 0.12, 0, { b: 0 }); const m = new THREE.Mesh(t.build(), g.off); m.position.set(x, y, z + 0.003); gr.add(m); return m; }, a = ag(R * 0.55, R * 0.09), b = ag(R * 0.85, R * 0.06); b.position.z += 0.003; const pone = () => { const n = new Date(); a.rotation.z = -((n.getHours() % 12) + n.getMinutes() / 60) / 12 * 2 * PI; b.rotation.z = -(n.getMinutes() / 60) * 2 * PI; }; pone(); P.anim.push({ cada: 5, f: pone }); }
    if (r.pendulo) { const [x, y, z, l] = r.pendulo, t = new Taller(); t.box(M.laton, 0.005, l - 0.05, 0.003, 0, -l + 0.05, 0, { b: 0 }); t.cil(M.laton, 0.036, 0.036, 0.008, 0, -l + 0.03, -0.004, { rx: PI / 2, seg: 18 }); const m = new THREE.Mesh(t.build(), g.off); m.position.set(x, y, z); gr.add(m); P.anim.push({ f: (s) => { m.rotation.z = Math.sin(s * PI) * 0.16; } }); }
    if (r.gira) { const [x, y, z, R] = r.gira, t = new Taller(); t.cil(mat(0x141212, 'liso', 0.25), R, R, 0.004, 0, 0, 0, { seg: 30 }); t.disco(M.cosas, R * 0.98, 0, 0.0045, 0, { cosa: 'disco', rx: -PI / 2, n: 30 }); const m = new THREE.Mesh(t.build(), g.off); m.position.set(x, y, z); gr.add(m); P.anim.push({ f: (s, dt) => { if (o.sonando) m.rotation.y -= dt * 7; }, si: () => o.sonando }); }
    if (r.fuego) { const [x, y, z, k] = r.fuego, F = fuego(k); F.position.set(x, y, z); gr.add(F); P.fuego = F; P.anim.push({ f: () => {}, si: () => F.visible }); }
    if (r.tele) { const [x, y, z, w, hh] = r.tele, F = pantalla(w, hh); F.position.set(x, y, z + 0.004); gr.add(F); P.tele = F; P.anim.push({ f: () => {}, si: () => F.visible }); }
    if (r.chorro) { const F = chorro(r.chorro); gr.add(F.m); P.anim.push({ f: F.f }); }
    if (r.humo) { const F = humo(r.humo); gr.add(F.m); P.anim.push({ f: F.f }); }
    if (r.pez) { const t = new Taller(), c = mat(0xE8762C, 'liso', 0.35); t.blando(c, 0.045, 0.024, 0.016, 0, 0, 0, { e: 0.9, cen: 1, nu: 10, nv: 6 }); t.box(c, 0.018, 0.022, 0.002, -0.027, -0.011, 0, { b: 0, t: 0.6 }); const m = new THREE.Mesh(t.build(), g.off); gr.add(m); const [x, y, z, R] = r.pez; P.anim.push({ f: (s) => { const a = s * 0.7; m.position.set(x + Math.cos(a) * R, y + Math.sin(s * 0.9) * 0.018, z + Math.sin(a) * R); m.rotation.y = -a - PI / 2; } }); }
    if (r.canario) { const t = new Taller(), c = mat(0xF2CB3A, 'liso', 0.8); t.blando(c, 0.045, 0.05, 0.07, 0, 0.012, 0, { e: 0.95, nu: 12 }); t.esf(c, 0.02, 0, 0.068, 0.022); t.box(mat(0xE08A3A), 0.008, 0.006, 0.014, 0, 0.064, 0.045, { b: 0 }); t.box(c, 0.02, 0.006, 0.05, 0, 0.03, -0.05, { b: 0, rx: 0.5 }); for (const s of [-1, 1]) t.esf(M.negro, 0.0035, s * 0.014, 0.074, 0.034, { n: 3, seg: 5 }); const m = new THREE.Mesh(t.build(), g.off), [x, y, z] = r.canario; m.position.set(x, y, z); gr.add(m); P.anim.push({ f: (s) => { const k = Math.sin(s * 0.7) > 0.3; m.rotation.y = 0.7 * Math.sin(Math.floor(s * 0.9) * 2.1); m.position.y = y + (k ? Math.abs(Math.sin(s * 9)) * 0.006 : 0); } }); }
    if (r.respira) P.anim.push({ f: (s) => { P.malla.scale.set(1, 1 + Math.sin(s * 1.6) * 0.014, 1); } });
    P.balancea = 0; if (r.mece) P.anim.push({ f: (s, dt) => { if (P.balancea > 0) { P.balancea = Math.max(0, P.balancea - dt); const k = Math.min(1, P.balancea / 2.5); P.malla.rotation.set(o.i === 'cuna' ? 0 : Math.sin(s * 3.2) * 0.09 * k, 0, o.i === 'cuna' ? Math.sin(s * 3) * 0.08 * k : 0); } }, si: () => P.balancea > 0 });
    piezas.set(o.u, P); cosas.add(gr); sitio(o); enciende(o); sucio = true; renderer.shadowMap.needsUpdate = true; return P;
  }
  const alfMat = (o) => { const s = salaEn(p, o.x || 0, o.z || 0, 0.3) || sala, d = mueble[o.i], m = conMapa(dibujo(`${o.i}|${o.k || ''}`, () => DIBUJO[o.i](d.al[0], d.al[1], o.k)), { sombra: { uSombra: S[s.id].m.U.uSombra, uSala: S[s.id].m.U.uSala, uAlto: S[s.id].m.U.uAlto } }); m.userData.sala = s.id; return m; };
  function quita(u) { const P = piezas.get(u); if (!P) return; movidos = true; cosas.remove(P.g); P.g.traverse((x) => { if (x.userData.suelta) x.userData.suelta(); if (x.geometry && !x.userData.comun) x.geometry.dispose(); }); piezas.delete(u); sucio = true; renderer.shadowMap.needsUpdate = true; }
  function sitio(o) { const P = piezas.get(o.u); if (!P) return; movidos = true; const H = p.alto || ALTO, y = P.d.t === 'techo' ? H : P.d.t === 'alfombra' ? 0.001 + (o.u % 7) * 0.0006 : o.y || 0; P.g.position.set(o.x, y, o.z); P.g.rotation.y = (o.a || 0) * RAD; if (P.d.al && P.malla.material.userData.sala !== (salaEn(p, o.x, o.z, 0.3) || sala).id) { P.malla.material.dispose(); P.malla.material = alfMat(o); } sucio = true; renderer.shadowMap.needsUpdate = true; }
  function enciende(o) { const P = piezas.get(o.u); if (!P) return; const on = luzDe(o), sel = elegido === o.u; if (P.malla && !P.d.al) P.malla.material = sel ? (on ? g.selOn : g.selOff) : on ? g.on : g.off; if (P.laminas) P.laminas.forEach((m, i) => { const l = P.r.laminas[i]; m.material = laminaMat(l.d, l.v, fino(), sel); }); if (P.fuego) P.fuego.visible = !!on; if (P.tele) P.tele.visible = !!on; sucio = true; }

  // ---- Fuego, humo, agua y televisor ----
  const uT = { value: 0 }, haloT = () => dibujo('halo', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), r = k.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64); return c; });
  const matFuego = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; varying float s; void main(){ v = uv; s = position.x + normal.x; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 v; varying float s; uniform float uT; float h( vec2 p ){ return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.5 ); } float n( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); } void main(){ float t = uT * 1.7; float w = n( vec2( v.x * 5. + s, v.y * 3. - t * 1.6 ) ) * .65 + n( vec2( v.x * 11., v.y * 6. - t * 2.7 ) ) * .35; float x = abs( v.x - .5 + ( w - .5 ) * .28 * v.y ) * 2.; float f = smoothstep( 1., .15, x + v.y * .95 + ( w - .5 ) * .9 ) * smoothstep( 0., .07, v.y ); vec3 c = mix( vec3( .9, .22, .04 ), vec3( 1., .78, .32 ), f ); gl_FragColor = vec4( c * f * 1.5, f ); #include <colorspace_fragment>\n }'.replace('#include', '\n#include') });
  function fuego(k = 1) { const gr = new THREE.Group(); for (const [x, z, ry, s] of [[0, 0.04, 0, 1], [-0.1, 0, 0.5, 0.75], [0.11, 0, -0.5, 0.8], [0, -0.03, PI / 2, 0.7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * s * k, 0.46 * s * k).translate(0, 0.23 * s * k, 0), matFuego); m.position.set(x * k, 0, z * k); m.rotation.y = ry; m.renderOrder = 3; gr.add(m); } return gr; }
  const matTele = new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 v; uniform float uT; float h( vec2 p ){ return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.5 ); } void main(){ vec2 p = ( v - .5 ) * 2.; float r = pow( abs( p.x ), 6. ) + pow( abs( p.y ), 6. ); if ( r > .95 ) discard; float t = floor( uT * 18. ); float e = floor( uT / 5. ), q = h( vec2( e, 3. ) ); float s = mix( .72, .42, v.y ); s = mix( s, .2, step( v.y, .32 + .06 * sin( v.x * 7. + e * 2. ) ) ); vec2 c = vec2( .34 + q * .2 + sin( uT * .8 ) * .03, .5 ); s = mix( s, .1, step( length( ( v - c ) * vec2( 1.3, 1. ) ), .11 ) ); s = mix( s, .13, step( abs( v.x - c.x ), .15 - ( v.y - .1 ) * .22 ) * step( v.y, .4 ) ); s += ( h( floor( v * vec2( 160., 110. ) ) + t ) - .5 ) * .16; s *= .86 + .14 * sin( v.y * 240. ); s *= 1. - .35 * r; gl_FragColor = vec4( vec3( .86, .95, 1. ) * s * 1.15, 1. ); }' });
  const pantalla = (w, hh) => new THREE.Mesh(new THREE.PlaneGeometry(w, hh), matTele);
  function humo([x, y, z]) { const gr = new THREE.Group(), L = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT(), transparent: true, depthWrite: false, opacity: 0, color: 0xE9E6E0 })); gr.add(s); L.push(s); } return { m: gr, f: (t) => L.forEach((s, i) => { const k = (t * 0.16 + i / 9) % 1; s.position.set(x + Math.sin(k * 7 + i) * 0.035 * k, y + k * 0.62, z + Math.cos(k * 5 + i * 2) * 0.03 * k); s.scale.setScalar(0.05 + k * 0.2); s.material.opacity = 0.24 * Math.sin(Math.min(1, k * 4) * PI / 2) * (1 - k); }) }; }
  function chorro([x, y, z, R, y1, y2]) { const n = 90, m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 5, 4), new THREE.MeshStandardMaterial({ color: 0xE6F4F8, roughness: 0.05, transparent: true, opacity: 0.75 }), n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new V3(), s = new V3(); m.frustumCulled = false; return { m, f: (t) => { for (let i = 0; i < n; i++) { const alto = i < 54, k = (t * (alto ? 1.15 : 1.5) + (i * 0.618)) % 1, a = (i / (alto ? 54 : 36)) * 2 * PI * (alto ? 9 : 1), r0 = alto ? 0 : R, r1 = alto ? R * 0.62 : R + 0.1, h0 = alto ? y : y1, h1 = alto ? y1 : y2, r = r0 + (r1 - r0) * k; v.set(x + Math.cos(a) * r, h0 + (h1 - h0) * k * k + (alto ? 0.62 * k * (1 - k) : 0.02 * k), z + Math.sin(a) * r); s.set(1, alto ? 1.6 : 2.6, 1); m.setMatrixAt(i, M4.compose(v, q, s)); } m.instanceMatrix.needsUpdate = true; } }; }

  // ---- Lámparas ----
  function lamparas(s) {
    const L = [], c = new THREE.Color(), cx = cam.position, visible = (id) => modo !== 'sala' || id === sala.id;
    for (const P of piezas.values()) { const o = P.o; if (!P.r.luces || !luzDe(o)) continue; const sl = salaEn(p, o.x, o.z, 0.2); if (!sl || !visible(sl.id)) continue; const sn = Math.sin((o.a || 0) * RAD), cs = Math.cos((o.a || 0) * RAD); for (const l of P.r.luces) { const x = P.g.position.x + l.p[0] * cs + l.p[2] * sn, y = P.g.position.y + l.p[1], z = P.g.position.z - l.p[0] * sn + l.p[2] * cs; L.push({ x, y, z, R: l.d, c: l.c, i: l.i * hora.lamp * (l.f && !reducido ? 1 + l.f * 0.22 * (Math.sin(s * 11 + o.u) * 0.5 + Math.sin(s * 23.7 + o.u * 3) * 0.5) : 1), q: sl.q }); } }
    if (modo === 'andar' && p.esc) for (const s of [p.esc.abajo, p.esc.arriba]) { const l = S[s.id].luz, dia = !hora.oscuro, z = p.esc.q[3] - 0.7; if (dia) L.push({ x: s.q[0] + 0.5, y: PLANTA * (s.k ? 0 : 1) + 1.7, z, R: 7, c: hora.vent, i: hora.ventI * 0.42, q: s.q }); else L.push({ x: l.p[0], y: l.p[1], z: l.p[2], R: l.d, c: l.c, i: l.i * hora.lamp, q: s.q }); }
    if ((modo === 'andar' || arriba) && hora.ventI) for (const q of huecos(p)) if (/ventana|balcon|cierro/.test(q.tipo) && q.a !== 'esc2') { const sl = p.salas.find((k) => k.id === q.a), n = q.lado === 'N' ? [0, 1] : q.lado === 'S' ? [0, -1] : q.lado === 'O' ? [1, 0] : [-1, 0]; L.push({ x: (q.x0 + q.x1) / 2 + n[0] * 0.75, y: (q.y0 + q.y1) / 2 + 0.1, z: (q.z0 + q.z1) / 2 + n[1] * 0.75, R: 4.2, c: hora.vent, i: hora.ventI * 0.55 * (q.y1 - q.y0) * Math.max(q.x1 - q.x0, q.z1 - q.z0), q: sl.q }); }
    if (L.length > NL) { const f = modo === 'andar' ? cx : { x: orb.x, y: 1, z: orb.z }; L.sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)); L.length = NL; }
    uL.uNL.value = L.length; L.forEach((l, i) => { uL.uLamP.value[i].set(l.x, l.y, l.z, l.R); c.set(l.c); uL.uLamC.value[i].set(c.r * l.i, c.g * l.i, c.b * l.i); uL.uLamQ.value[i].set(...l.q); });
  }
  function ponLuz(m) {
    hora = HORAS[horaDe(m)] || HORAS.tarde; const an = modo === 'andar' || arriba; sol.color.set(hora.sol); sol.intensity = hora.solI * (an ? 1.25 : 0.95); hemi.intensity = hora.hemi * (an ? 2 : 1.9); escena.environmentIntensity = an ? hora.ambP : hora.amb * 0.8; renderer.toneMappingExposure = hora.exp; uLuz.value = hora.oscuro ? 1.15 : 0.85;
    const cie = new THREE.CanvasTexture(paisajeDe(m)); cie.colorSpace = THREE.SRGBColorSpace; cie.flipY = false; if (cieloTex) cieloTex.dispose(); cieloTex = cie;
    if (!cieloMat) cieloMat = new THREE.ShaderMaterial({ uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 v; uniform vec3 uA, uB; void main(){ gl_FragColor = vec4( mix( uA, uB, v.y ), 1. );\n#include <colorspace_fragment>\n}' });
    cieloMat.uniforms.uA.value.set(hora.cielo[0]); cieloMat.uniforms.uB.value.set(hora.cielo[1]); if (hora.noche) cieloMat.uniforms.uB.value.set('#2A3A63');
    if (!domo) { const ge = new THREE.CylinderGeometry(70, 70, 70, 48, 1, true); domo = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, depthWrite: false })); const u = ge.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 1 - u.getX(i), 1 - u.getY(i)); domo.renderOrder = -2; const s = new THREE.Mesh(new THREE.CircleGeometry(72, 40), new THREE.MeshBasicMaterial({ toneMapped: false })); s.rotation.x = -PI / 2; s.position.y = -0.16; const te = new THREE.Mesh(new THREE.CircleGeometry(74, 48), new THREE.MeshBasicMaterial({ toneMapped: false, depthWrite: false })); te.rotation.x = PI / 2; te.position.y = 36.4; te.renderOrder = -1; fuera.add(domo, s, te); fuera.userData = { s, te }; }
    domo.material.map = cie; domo.material.needsUpdate = true; fuera.userData.s.material.color.set(hora.suelo); fuera.userData.te.material.color.set(hora.cielo[0]); domo.position.y = 1.6; fuera.position.set(6, 0, 5);
    ponSol(); for (const P of piezas.values()) enciende(P.o); for (const k in S) if (S[k].farol) S[k].farol.material = hora.oscuro ? g.on : g.off; sucio = true;
  }
  const paisajeDe = (m) => { const k = horaDe(m); if (!g.pais) g.pais = {}; return g.pais[k] || (g.pais[k] = paisaje(HORAS[k])); };
  function ponSol() {
    let x0, x1, z0, z1; if (modo === 'sala') [x0, z0, x1, z1] = sala.q; else { const pi = modo === 'andar' ? enPiso() : null; x0 = z0 = 1e9; x1 = z1 = -1e9; for (const s of p.salas) if (pi == null || (s.k || 0) === pi) { x0 = Math.min(x0, s.q[0]); z0 = Math.min(z0, s.q[1]); x1 = Math.max(x1, s.q[2]); z1 = Math.max(z1, s.q[3]); } }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2 + 0.7, an = modo === 'andar' || arriba, el = (an ? hora.el : clamp(hora.el, 40, 44)) * RAD, az = (an ? hora.az : hora.az * 0.5 + 24) * RAD; sol.target.position.set(cx, 0.6, cz); sol.position.set(cx + Math.sin(az) * Math.cos(el) * 26, 0.6 + Math.sin(el) * 26, cz + Math.cos(az) * Math.cos(el) * 26); const c = sol.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 26 - r - 4; c.far = 26 + r + 4; c.updateProjectionMatrix(); const n = Math.min(Q.sm, renderer.capabilities.maxTextureSize || 2048); if (sol.shadow.mapSize.x !== n) { sol.shadow.mapSize.set(n, n); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } renderer.shadowMap.needsUpdate = true;
  }

  // ---- Qué se ve ----
  // El nombre de cada planta, delante de ella, cuando se ve la casa entera
  function letrero(k) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), L = p.salas.filter((s) => (s.k || 0) === k).map((s) => s.q), x0 = k ? p.esc.arriba.q[0] : p.esc.abajo.q[0], x1 = Math.max(...L.map((q) => q[2])), z = Math.max(...L.map((q) => q[3])); c.width = 512; c.height = 80; const st = getComputedStyle(host); x.font = `600 50px ${st.fontFamily}`; x.textAlign = 'center'; x.fillStyle = st.color; x.fillText(k ? 'Planta alta' : 'Planta baja', 256, 56);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, toneMapped: false, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, 0, z + 1.15); m.userData.propio = 1; return m;
  }
  // Paseando, en qué planta se está (null si la casa es de una): la otra ni se dibuja
  const enPiso = () => (p.esc ? (cam.position.x > p.paso - 0.6 ? 1 : 0) : null); let piso = null;
  function criba() {
    const an = modo === 'andar', cp = cam.position, pi = an ? enPiso() : null, en = (s) => pi == null || (s && s.k ? 1 : 0) === pi; if (pi !== piso) { piso = pi; fuera.position.y = pi ? -PLANTA : 0; if (an) ponSol(); }
    for (const k in S) { const r = S[k], esc = p.esc && (k === 'esc' || k === 'esc2'), ve = an ? en(todas(p).find((s) => s.id === k)) : esc ? false : modo === 'casa' || r.sala === sala; r.g.visible = ve; if (!ve) continue; const de = an || arriba; if (r.oTecho) r.oTecho.visible = de; r.oPeana.visible = modo === 'sala'; r.m.U.uTecho.value = de && !r.sala.cielo ? 1 : 0;
      for (const l of lados) { const L = r.lados[l], w = L.w, v = de || ((w.eje === 'x' ? cp.x : cp.z) - w.en) * w.n > 0; L.ve = modo !== 'casa' && v; L.g.visible = L.ve; L.borde.visible = !an; if (L.claro) L.claro.visible = !an; if (L.fondo) L.fondo.visible = !an; L.pared.castShadow = de; } }
    if (modo === 'casa' && !maqueta) { maqueta = malla(hazMaqueta(p), g.off); obra.add(maqueta); if (p.esc) for (const k of [0, 1]) maqueta.add(letrero(k)); } if (maqueta) maqueta.visible = modo === 'casa';
    for (const q of puertas) { let v = an && en(p.salas.find((s) => s.id === q.q.a)); if (modo === 'sala') { const l = [q.q.a, q.q.b].includes(sala.id) && lados.find((k) => S[sala.id].muros[k].hs.some((x) => x.h === q.q)); v = !!l && S[sala.id].lados[l].ve; } q.g.visible = v; }
    for (const P of piezas.values()) { let v = true; const o = P.o; if (!an) { const s = salaEn(p, o.x, o.z, 0.05); if (modo === 'sala') v = s === sala || elegido === o.u; if (v && P.d.t === 'pared') { const l = lados[Math.round((((o.a || 0) % 360) + 360) % 360 / 90)]; v = modo !== 'casa' && !!S[sala.id].lados[l].ve; } if (P.d.t === 'techo' && modo === 'casa') v = false; if (v && arriba && P.d.t !== 'techo') { const b = huella(P.d); v = Math.hypot(o.x - cp.x, o.z - cp.z) > Math.max(-b[0], b[1], -b[2], b[3]) + 0.35; } } else if (pi != null) v = o.x > p.paso - 0.6 === !!pi; P.g.visible = v; }
    fuera.visible = an; marca.visible = !an;
  }

  // ---- Cámara ----
  function encuadre(m = modo, s = sala) { // distancia para que quepa todo
    let q = s.q, H = (p.alto || ALTO) * 0.97; if (m === 'casa') { q = [1e9, 1e9, -1e9, -1e9]; for (const k of todas(p)) q = [Math.min(q[0], k.q[0]), Math.min(q[1], k.q[1]), Math.max(q[2], k.q[2]), Math.max(q[3], k.q[3])]; if (p.esc) q[3] += 1.4; H = 0.9; }
    return { x: (q[0] + q[2]) / 2, z: (q[1] + q[3]) / 2, y: H * 0.4, q, H };
  }
  function distancia(e, th, ph) { const libre = Math.max(120, Hh - margen.a - margen.b), ty = Math.tan((cam.fov * RAD) / 2) * (libre / Hh) * 0.97, tx = Math.tan((cam.fov * RAD) / 2) * ((W - margen.c) / Hh) * 0.97, f = new V3(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)), r = new V3(Math.cos(th), 0, -Math.sin(th)), u = new V3().crossVectors(f, r); let d = 1; for (const x of [e.q[0] - 0.15, e.q[2] + 0.15]) for (const z of [e.q[1] - 0.15, e.q[3] + 0.15]) for (const y of [-0.1, e.H]) { const v = new V3(x - e.x, y - e.y, z - e.z), k = v.dot(f); d = Math.max(d, k + Math.abs(v.dot(r)) / tx, k + Math.abs(v.dot(u)) / ty); } return d; }
  // Para elegir techo: desde dentro, de espaldas a una pared y mirando hacia arriba
  function miraArriba() { const q = sala.q, s = Math.sin(orb.th), c = Math.cos(orb.th), cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2, R = Math.min(Math.abs(s) > 1e-3 ? ((q[2] - q[0]) / 2 - 0.3) / Math.abs(s) : 99, Math.abs(c) > 1e-3 ? ((q[3] - q[1]) / 2 - 0.3) / Math.abs(c) : 99), x = cx + s * R, z = cz + c * R; orb.ph = clamp(orb.ph, 0.05, 1.35); cam.position.set(x, 1.2, z); cam.lookAt(x - s * Math.cos(orb.ph), 1.2 + Math.sin(orb.ph), z - c * Math.cos(orb.ph)); }
  // Vista desde fuera, sin salir de la primera persona: a Nuria se la ve usar algo, desde un sitio despejado de la estancia. Un dedo da la vuelta y dos acercan
  // toma: { u: el uso, p: su personaje, th, y, d: desde dónde, a: a qué mira, k: 0 → 1 al salir de sus ojos, vuelve: y al volver } · { de, a, fov }: una vista fija
  let toma = null; const dedosT = new Map();
  function encuadraUso(u) {
    const c = u.cama || u, ru = c.giro, q = u.sala.q, H = u.cama ? 0.55 : u.s ? 0.92 : u.D.cuerpo === 'rodilla' ? 0.6 : 1.05, y = u.cama ? 2 : 1.62, cara = [c.x, u.cama ? 0.8 : u.s ? 1.15 : 1.45, c.z], obj = [cara, [c.x + Math.sin(ru) * 0.25, H, c.z + Math.cos(ru) * 0.25]], R = new THREE.Ray(), P0 = new V3(), en = new V3(); let b = null;
    const cajas = [...piezas.values()].filter((P) => P.d.t !== 'alfombra' && P.d.t !== 'techo' && altoMueble(P) > 0.6).map((P) => [P, P.caja]), ancho = Math.min(1, W / Hh), otros = habit.lista.filter((k) => !k.mio.yo && k.x < 900);
    for (const d of [2.7, 2.35, 2, 1.65]) for (let i = 0; i < 24; i++) {
      const g = (i * PI) / 12, th = ru + g, x = c.x + Math.sin(th) * d, z = c.z + Math.cos(th) * d; if (x < q[0] + 0.18 || x > q[2] - 0.18 || z < q[1] + 0.18 || z > q[3] - 0.18) continue; const a = g > PI ? 2 * PI - g : g; let v = Math.abs(a - (u.cama ? 0.7 : 0.95)) * (a > 0.95 ? 0.9 : 0.6) + Math.abs(d - (u.cama ? 2.7 : 2.35)) * 0.8 + (ancho < 0.7 && d < 2 ? 0.4 : 0);
      P0.set(x, y, z); for (const k of otros) { const l = Math.hypot(c.x - x, c.z - z), e = ((k.x - x) * (c.x - x) + (k.z - z) * (c.z - z)) / l; if (e > -0.35 && e < l - 0.4 && Math.abs((k.x - x) * (c.z - z) - (k.z - z) * (c.x - x)) / l < 0.38) v += 1.2; } obj.forEach((t, j) => { R.direction.set(...t).sub(P0); const l = R.direction.length(); R.direction.divideScalar(l); R.origin.copy(P0); for (const [P, k] of cajas) if (!(P === u.P && j) && (k.containsPoint(P0) || (R.intersectBox(k, en) && en.distanceTo(P0) < l - 0.12))) { v += j ? 0.8 : 1.6; break; } }); if (!b || v < b.v) b = { v, th, d, y };
    }
    return { th: ru + 0.95, d: 1.6, y, ...b, u, T: [c.x + Math.sin(ru) * (u.cama ? -0.22 : 0.12), H, c.z + Math.cos(ru) * (u.cama ? -0.22 : 0.12)] };
  }
  function ponToma() {
    if (toma.de) { cam.position.set(...toma.de); cam.lookAt(...toma.a); if (toma.fov && Math.abs(cam.fov - toma.fov) > 0.01) { cam.fov = toma.fov; cam.updateProjectionMatrix(); } return; }
    const m = toma, t = performance.now(), dt = Math.min(0.1, (t - m.t) / 1000), p = m.p, q = m.u.sala.q, va = p.uso && p.uso.f === 'va' && !p.pasa; m.t = t; const O = va ? [p.x, 1.1, p.z] : m.T, f = reducido ? 1 : 1 - Math.exp(-dt * 3.2); for (let i = 0; i < 3; i++) m.a[i] += (O[i] - m.a[i]) * f;
    const s = Math.sin(m.th), c = Math.cos(m.th); let d = m.d; for (const [v, k, a, b] of [[m.T[0], s, q[0], q[2]], [m.T[2], c, q[1], q[3]]]) if (Math.abs(k) > 1e-3) d = Math.min(d, Math.max(0.5, ((k > 0 ? b - 0.15 : a + 0.15) - v) / k)); m.D.set(m.T[0] + s * d, m.y, m.T[2] + c * d); if (m.va && !dedosT.size) { m.P.lerp(m.D, 1 - Math.exp(-dt * 2.4)); if (m.P.distanceTo(m.D) < 0.01) m.va = 0; sucio = true; } else { m.va = 0; m.P.copy(m.D); } cam.position.copy(m.P); cam.lookAt(...m.a);
    m.k = clamp(m.k + (dt / (reducido ? 0.01 : 0.95)) * (m.vuelve ? -1 : 1), 0, 1); const k = suave(m.k), F = m.fov0 + ((Hh > W ? 52 : 42) - m.fov0) * k; if (k < 1) { const o = m.vuelve || m.ojos; m.q.copy(cam.quaternion); cam.position.lerpVectors(m.D.set(o.x, OJOS, o.z), cam.position, k); cam.quaternion.setFromEuler(m.e.set(0, o.giro, 0)).slerp(m.q, k); sucio = true; } if (Math.abs(cam.fov - F) > 0.01) { cam.fov = F; cam.updateProjectionMatrix(); }
    if (f && Math.abs(O[0] - m.a[0]) + Math.abs(O[2] - m.a[2]) > 0.01) sucio = true;
  }
  // Un paso de la vista de fuera: cuando acaba de usarlo, se vuelve a sus ojos
  function pasoToma() {
    const m = toma; if (!m || m.de) return; const p = m.p; if (p.uso && p.uso.u !== m.u && p.uso.f !== 'sale') { const u = p.uso.u, otra = u.sala !== m.u.sala; if (!otra || p.sala === u.sala) { Object.assign(m, encuadraUso(u), { va: otra ? 0 : 1 }); if (otra) m.a = [p.x, 1.1, p.z]; } } // si se va a otra estancia con lo que ha cogido, se la espera allí
    if (m.vuelve) { sucio = true; if (m.k <= 0) sueltaToma(true); return; } if (p.uso || p.luego || p.pasa || p.sentado) { m.nada = 0; return; } if ((m.nada = (m.nada || 0) + 1) < 3) return;
    p.para = 9; p.pts = p.fin = null; const solo = (x, z) => mundo.libre(x, z) && !encerrado(mundo, x, z) && !habit.lista.some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < 0.75); let s = null; for (let d = 0; d < 1.7 && !s; d += 0.2) for (let i = 0; i < 12 && !s; i++) { const x = p.x + Math.sin(p.rumbo + PI + i * 0.524) * d, z = p.z + Math.cos(p.rumbo + PI + i * 0.524) * d; if (solo(x, z)) s = { x, z }; } s = s || despeja(mundo, p.x, p.z) || p; m.vuelve = { x: s.x, z: s.z, giro: p.rumbo + PI }; if (opts.alVolver) opts.alVolver();
  }
  function sueltaToma(sigue) { const m = toma; if (!m) return; toma = null; dedosT.clear(); if (m.de) { lente(); return; } if (habit) { const p = habit.vuelve(); if (sigue && modo === 'andar') { const e = m.vuelve || (p ? { x: p.x, z: p.z, giro: p.rumbo + PI } : m.ojos); paseo.empieza(encerrado(mundo, e.x, e.z) ? { ...e, ...despeja(mundo, e.x, e.z) } : e); } } lente(); sucio = true; }
  function dedoToma(e) { // girar y acercar
    if (toma.de) return; if (e.type === 'pointerdown') { dedosT.set(e.pointerId, [e.clientX, e.clientY]); if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); return; } const a = dedosT.get(e.pointerId); if (!a) return; if (e.type !== 'pointermove') { dedosT.delete(e.pointerId); return; }
    const l = () => { const [x, y] = [...dedosT.values()]; return Math.hypot(x[0] - y[0], x[1] - y[1]); }, dos = dedosT.size > 1, antes = dos && l(), dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; if (dos) toma.d = clamp((toma.d * antes) / Math.max(20, l()), 0.9, 4); else { toma.th -= dx * 0.0075; toma.y = clamp(toma.y + dy * 0.006, 0.7, 2.35); } sucio = true;
  }
  function ponCam() {
    if (modo === 'andar') { if (toma) ponToma(); return; } if (arriba) { miraArriba(); return; } const e = encuadre(); orb.ph = clamp(orb.ph, 0.16, 1.35); orb.zoom = clamp(orb.zoom, 0.3, 1.25); orb.px = clamp(orb.px, e.q[0] - e.x, e.q[2] - e.x); orb.pz = clamp(orb.pz, e.q[1] - e.z, e.q[3] - e.z);
    const d = distancia(e, orb.th, orb.ph) * orb.zoom, x = e.x + orb.px, z = e.z + orb.pz, y = e.y; let P = { x, y, z, d, th: orb.th, ph: orb.ph }; if (trans) { const k = suave(clamp((performance.now() - trans.t) / trans.ms, 0, 1)), a = trans.de; P = { x: lerp(a.x, x, k), y: lerp(a.y, y, k), z: lerp(a.z, z, k), d: lerp(a.d, d, k), th: a.th + (((orb.th - a.th + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) * k, ph: lerp(a.ph, orb.ph, k) }; if (k >= 1) trans = null; sucio = true; }
    Object.assign(orb, { x: P.x, y: P.y, z: P.z, d: P.d }); meta.ult = P; cam.position.set(P.x + Math.sin(P.th) * Math.cos(P.ph) * P.d, P.y + Math.sin(P.ph) * P.d, P.z + Math.cos(P.th) * Math.cos(P.ph) * P.d); cam.lookAt(P.x, P.y, P.z); cam.near = Math.max(0.1, P.d * 0.2); cam.far = P.d * 3 + 20; cam.updateProjectionMatrix();
  }
  // En vertical se mira más desde arriba y más de cerca, para aprovechar el alto
  const encara = () => { const v = W / Math.max(120, Hh - margen.a - margen.b); orb.ph = v < 0.9 ? 0.84 : 0.6; orb.zoom = v < 0.9 ? 0.88 : 1; };
  const vuela = (ms = 650) => { if (meta.ult && !reducido) trans = { t: performance.now(), ms, de: { ...meta.ult } }; sucio = true; };
  function mide() { const r = host.getBoundingClientRect(); W = Math.max(1, r.width); Hh = Math.max(1, r.height); renderer.setPixelRatio(puntos(Q, W, Hh)); renderer.setSize(W, Hh, false); cam.aspect = W / Hh; lente(); sucio = true; }
  // Pone en marcha el nivel que diga el regulador. Se llama cada vez que sube o baja, también en plena visita
  // rehaz: se ha elegido a mano, así que las texturas de los personajes también tienen que cambiar
  function nivel(rehaz) {
    Q = reg.q; const a = Math.min(Q.anis, renderer.capabilities.getMaxAnisotropy()); if (g.tex.anisotropy < a) { g.tex.anisotropy = a; g.tex.needsUpdate = true; }
    if (habit) habit.calidad(Q.niv.gente, Q.vivas, rehaz); if (!Q.acabado && acabado) { acabado.suelta(); acabado = null; } mide(); ponSol(); sucio = true;
  }
  // Dibuja lo que se ve, con el acabado de los niveles altos si toca. Toda imagen de la casa sale de aquí
  function pinta() {
    if (!Q.acabado || !conAcabado) { renderer.render(escena, cam); return null; } if (!acabado) acabado = crearAcabado(renderer); const an = modo === 'andar' || arriba, d = orb.d;
    return acabado.pinta(escena, cam, Q.acabado, { radio: an ? 0.3 : 0.34, fuerza: an ? 0.75 : 0.9, lejos: an ? [12, 30] : [d * 2, d * 3], brillo: 0.4, umbral: 1.15, contraste: 0.08, color: 1, opaco: an, tono: THREE.NeutralToneMapping });
  }
  function lente() { if (modo === 'andar') { cam.clearViewOffset(); cam.fov = 2 * Math.atan(Math.tan(clamp(2 * Math.atan(Math.tan(33 * RAD) / cam.aspect) / RAD, 52, 84) * RAD / 2) / (paseo ? paseo.e.zoom : 1)) / RAD; cam.near = 0.04; cam.far = 160; } else if (arriba) { const libre = Math.max(120, Hh - margen.a - margen.b); cam.fov = 2 * Math.atan(Math.tan(33 * RAD) * Math.max(1, libre / Math.max(120, W - margen.c)) * (Hh / libre)) / RAD; cam.near = 0.04; cam.far = 60; cam.setViewOffset(W, Hh, margen.c / 2, (margen.b - margen.a) / 2, W, Hh); } else { cam.fov = 26; cam.setViewOffset(W, Hh, margen.c / 2, (margen.b - margen.a) / 2, W, Hh); } cam.updateProjectionMatrix(); }

  // ---- Marca del mueble elegido y de las superficies donde cabe ----
  const matMarca = new THREE.MeshBasicMaterial({ color: 0x2F7D5B, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }), matMal = new THREE.MeshBasicMaterial({ color: 0xB8483C, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
  function dibujaMarca(o, bien = true) {
    tira(marca); if (!o) return; const d = mueble[o.i], m = bien ? matMarca : matMal, t = new Taller(), li = (a, b, y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); t.box(M.loza, l + 0.024, 0.004, 0.024, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, { b: 0, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }); };
    if (d.t === 'pared') return; if (d.t === 'techo') { const k = 0.3; for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI; li([o.x + Math.cos(a) * k, o.z + Math.sin(a) * k], [o.x + Math.cos(b) * k, o.z + Math.sin(b) * k], 0.012); } } else { const P = esquinas(o, d, 0.03); for (let i = 0; i < 4; i++) li(P[i], P[(i + 1) % 4], (o.y || 0) + 0.012); }
    const a = new THREE.Mesh(t.build(), m); a.renderOrder = 5; marca.add(a);
  }
  function elige(u) { const a = elegido; elegido = u; for (const k of [a, u]) if (k != null && piezas.get(k)) enciende(piezas.get(k).o); const P = piezas.get(u); dibujaMarca(P && P.o); sucio = true; }

  // ---- Dedos ----
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), pl = new THREE.Plane(), hit = new V3(); let arr = null; const dedos = new Map(); let gesto = null;
  const rayo = (x, y) => { const r = canvas.getBoundingClientRect(); nd.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); ray.setFromCamera(nd, cam); return ray; };
  const enSuelo = (y = 0) => { pl.set(new V3(0, 1, 0), -y); return ray.ray.intersectPlane(pl, hit) ? hit.clone() : null; };
  function toca(x, y) { // mueble que hay bajo el dedo
    rayo(x, y); const L = []; for (const P of piezas.values()) if (P.g.visible) { for (const c of P.g.children) if (c.isMesh && !c.isInstancedMesh) L.push(c); if (P.laminas) L.push(...P.laminas); } const H = ray.intersectObjects(L, false); if (!H.length) return null;
    // las alfombras solo si no hay otra cosa cerca; las paredes tapan lo que hay detrás
    const de = (q) => piezas.get(q.object.parent.userData.u); let q = H[0]; if (modo === 'andar') { const M2 = []; for (const k in S) for (const l of lados) M2.push(S[k].lados[l].pared); const w = ray.intersectObjects(M2, false)[0]; if (w && w.distance < q.distance - 0.02) return null; } return { P: de(q), d: q.distance, punto: q.point };
  }
  function empiezaArrastre(o, x, y) {
    rayo(x, y); const d = mueble[o.i], y0 = d.t === 'techo' ? 0 : o.y || 0; let k = null; if (d.t === 'pared') k = null; else { const P = enSuelo(y0); if (P) k = { x: P.x - o.x, z: P.z - o.z }; }
    arr = { o, de: { x: o.x, z: o.z, y: o.y, a: o.a, en: o.en }, k, bien: true, mov: false, hijos: hijos(h, o.u).map((c) => ({ c, dx: c.x - o.x, dz: c.z - o.z, a: (c.a || 0) - (o.a || 0) })), a0: o.a || 0 }; if (d.t === 'techo') { const c = canvas.getBoundingClientRect(), v = new V3(o.x, 0, o.z).project(cam); arr.px = [c.left + ((v.x + 1) / 2) * c.width - x, c.top + ((1 - v.y) / 2) * c.height - y]; }
  }
  function siguenHijos(o, L, a0) { const g1 = ((o.a || 0) - a0) * RAD, s = Math.sin(g1), c = Math.cos(g1); for (const q of L) { q.c.x = Math.round((o.x + q.dx * c + q.dz * s) * 100) / 100; q.c.z = Math.round((o.z - q.dx * s + q.dz * c) * 100) / 100; q.c.a = ((q.a + (o.a || 0)) % 360 + 360) % 360; sitio(q.c); } }
  function arrastra(x, y) {
    const { o } = arr, d = mueble[o.i]; arr.mov = true; if (arr.px) { x += arr.px[0]; y += arr.px[1]; } rayo(x, y); const n = { ...o };
    if (d.t === 'pared') { let best = null; for (const l of lados) { const L = S[sala.id].lados[l]; if (!L.ve) continue; const w = L.w; pl.set(w.eje === 'x' ? new V3(w.n, 0, 0) : new V3(0, 0, w.n), -w.en * w.n); if (!ray.ray.intersectPlane(pl, hit)) continue; const u = w.eje === 'x' ? hit.z : hit.x, fu = Math.max(0, w.d0 - u, u - w.d1) + Math.max(0, -hit.y, hit.y - (p.alto || ALTO)); if (!best || fu < best.fu) best = { fu, w, u, y: hit.y }; } if (!best) return; const { w } = best; n.x = w.eje === 'x' ? w.en : clamp(best.u, w.d0, w.d1); n.z = w.eje === 'x' ? clamp(best.u, w.d0, w.d1) : w.en; n.a = w.a; if (!d.fijo) n.y = clamp(best.y, 0.1, (p.alto || ALTO)); if (arr.agarre == null) { arr.agarre = [0, 0]; } n.x = Math.round(n.x * 100) / 100; n.z = Math.round(n.z * 100) / 100; if (n.y != null) n.y = Math.round(n.y * 50) / 50; }
    else if (d.t === 'sobre') { delete n.en; let best = null; for (const v of h.m) { if (v.u === o.u || v.en === o.u) continue; const P = piezas.get(v.u); if (!P || !P.g.visible) continue; for (const tp of tapas(v)) { const q = enSuelo(tp.y); if (q && enTapa(tp, q.x, q.z, 0.05)) { const di = q.distanceTo(cam.position); if (!best || di < best.di) best = { di, tp, q }; } } } if (best) { const { tp, q } = best, b = huella(d), rr = Math.min(0.5, Math.max(-b[0], b[1])); n.x = q.x; n.z = q.z; n.y = tp.y; n.en = tp.u; const s = Math.sin(tp.a * RAD), c = Math.cos(tp.a * RAD), dx = q.x - tp.x, dz = q.z - tp.z, mu = Math.max(0, tp.w / 2 - rr * 0.6), mv = Math.max(0, tp.f / 2 - Math.max(-b[2], b[3]) * 0.6), u = clamp(dx * c - dz * s, -mu, mu), v = clamp(dx * s + dz * c, -mv, mv); n.x = Math.round((tp.x + u * c + v * s) * 100) / 100; n.z = Math.round((tp.z - u * s + v * c) * 100) / 100; if (o.en !== tp.u) n.a = tp.a; } else { const q = enSuelo(0); if (!q) return; n.x = q.x; n.z = q.z; delete n.y; const s = salaEn(p, n.x, n.z, 6) && sala; void s; ajusta(n); } }
    else { const q = enSuelo(arr.px ? 0 : arr.de.y || 0); if (!q) return; n.x = q.x - (arr.k && !arr.px ? arr.k.x : 0); n.z = q.z - (arr.k && !arr.px ? arr.k.z : 0); ajusta(n); }
    const r = cabe(h, n); if (n.x === o.x && n.z === o.z && n.y === o.y && n.a === o.a && n.en === o.en) return; for (const k of ['x', 'z', 'y', 'a', 'en']) if (n[k] === undefined) delete o[k]; else o[k] = n[k];
    if (r.ok) arr.buen = { x: o.x, z: o.z, y: o.y, a: o.a, en: o.en }; arr.bien = r.ok; arr.why = r.why; const T = r.ok ? [0.36, 0.62, 0.5, 0.16] : [0.78, 0.22, 0.16, 0.42]; for (const m of [g.selOn, g.selOff]) m.userData.uni.uTinte.value.set(...T); sitio(o); siguenHijos(o, arr.hijos, arr.a0); dibujaMarca(o, r.ok); if (opts.alMover) opts.alMover(o, r);
  }
  const ajusta = (n) => { const q = sala.q, d = mueble[n.i]; n.x = clamp(n.x, q[0] + 0.05, q[2] - 0.05); n.z = clamp(n.z, q[1] + 0.05, q[3] - 0.05); if (d.t !== 'techo') { const v = arrima(h, n, n.a % 90 !== 0 || arr && arr.girado); n.x = v.x; n.z = v.z; n.a = v.a; } else { n.x = Math.round(n.x * 100) / 100; n.z = Math.round(n.z * 100) / 100; for (const [k, c] of [['x', (q[0] + q[2]) / 2], ['z', (q[1] + q[3]) / 2]]) if (Math.abs(n[k] - c) < 0.12) n[k] = Math.round(c * 100) / 100; } };
  function sueltaArrastre() {
    const A = arr; arr = null; if (!A || !A.mov) return; const { o } = A; if (!A.bien) { const v = A.buen && !A.why.startsWith('Ya') ? A.buen : A.de; for (const k of ['x', 'z', 'y', 'a', 'en']) if (v[k] === undefined) delete o[k]; else o[k] = v[k]; sitio(o); siguenHijos(o, A.hijos, A.a0); }
    for (const m of [g.selOn, g.selOff]) m.userData.uni.uTinte.value.set(0.36, 0.62, 0.5, 0.16); dibujaMarca(o); for (const k in S) sombraSala(k); renderer.shadowMap.needsUpdate = true; sucio = true; if (opts.alSoltar) opts.alSoltar(o, A.bien, A.why);
  }
  const C = (l) => { let x = 0, y = 0; for (const d of l) { x += d.x; y += d.y; } return [x / l.length, y / l.length]; };
  function baja(e) {
    if (modo === 'andar') { if (toma) dedoToma(e); else paseo.baja(e); return; } canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); trans = null;
    if (dedos.size === 1) { gesto = { t: performance.now(), x: e.clientX, y: e.clientY, mov: false }; if (elegido != null) { const q = toca(e.clientX, e.clientY); const P = q && q.P; if (P && (P.o.u === elegido || (mueble[P.o.i].t === 'alfombra' && false))) empiezaArrastre(P.o, e.clientX, e.clientY); else if (cerca(e.clientX, e.clientY)) empiezaArrastre(piezas.get(elegido).o, e.clientX, e.clientY); } }
    else { if (arr) sueltaArrastre(); gesto = { doble: 1, mov: true }; const l = [...dedos.values()]; gesto.c = C(l); gesto.d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); gesto.a = Math.atan2(l[1].y - l[0].y, l[1].x - l[0].x); }
  }
  const cerca = (x, y) => { const P = piezas.get(elegido); if (!P) return false; const b = new THREE.Box3().setFromObject(P.g), v = b.getCenter(new V3()).project(cam), r = canvas.getBoundingClientRect(), a = r.left + ((v.x + 1) / 2) * r.width, c = r.top + ((1 - v.y) / 2) * r.height; return Math.hypot(a - x, c - y) < 30; };
  function mueve(e) {
    if (modo === 'andar') { if (toma) dedoToma(e); else paseo.mueve(e); return; } const d = dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (dedos.size === 1 && gesto && !gesto.doble) { if (!gesto.mov && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) < 7) return; gesto.mov = true; if (arr) arrastra(e.clientX, e.clientY); else { orb.th -= dx * 0.0075; orb.ph += dy * 0.006; } sucio = true; }
    else if (dedos.size === 2 && gesto && gesto.doble) { const l = [...dedos.values()], c = C(l), q = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), a = Math.atan2(l[1].y - l[0].y, l[1].x - l[0].x); let da = a - gesto.a; if (da > PI) da -= 2 * PI; if (da < -PI) da += 2 * PI; orb.zoom *= gesto.d / Math.max(20, q); orb.th += da; const k = (2 * Math.tan((cam.fov * RAD) / 2) * orb.d) / Hh, mx = (c[0] - gesto.c[0]) * k, my = (c[1] - gesto.c[1]) * k / Math.max(0.35, Math.sin(orb.ph)); orb.px -= mx * Math.cos(orb.th) + my * Math.sin(orb.th); orb.pz -= -mx * Math.sin(orb.th) + my * Math.cos(orb.th); gesto.c = c; gesto.d = q; gesto.a = a; sucio = true; }
  }
  // ¿Se ha tocado a alguien? q: el mueble que hay bajo el dedo, con el rayo ya puesto
  function aPersona(q, x, y) { // también vale tocar su nombre
    if (!habit || !opts.alPersona) return false; const c = canvas.getBoundingClientRect(), n = nombres.toca(x - c.left, y - c.top), a = n && habit.lista.find((k) => k.mio.id === n.id), v = a ? { p: a } : habit.toca(ray.ray.origin, ray.ray.direction, q ? q.d + 0.25 : 60);
    if (!v || !opts.alPersona(v.p.mio)) return false; habit.llama(v.p); sucio = true; return true;
  }
  function sube(e) {
    if (modo === 'andar') { if (toma) dedoToma(e); else paseo.sube(e); return; } dedos.delete(e.pointerId); const q = gesto; if (arr && arr.mov) sueltaArrastre(); else { arr = null; if (q && !q.mov && !q.doble && e.type === 'pointerup') { rayo(e.clientX, e.clientY); if (aPersona(modo === 'casa' ? null : toca(e.clientX, e.clientY), e.clientX, e.clientY)) { /* se le ha hablado */ } else if (modo === 'casa') { rayo(e.clientX, e.clientY); const f = enSuelo(0.4), s = f && salaEn(p, f.x, f.z, 0.2); if (s && opts.alCambiarSala) opts.alCambiarSala(s.id); } else { const t = toca(e.clientX, e.clientY); if (opts.alElegir) opts.alElegir(t && t.P ? t.P.o : null, elegido); } } } if (!dedos.size) gesto = null; else gesto = { doble: 1, mov: true, solo: 1 };
  }
  const rueda = (e) => { e.preventDefault(); if (modo !== 'andar') { orb.zoom *= Math.exp(e.deltaY * 0.001); sucio = true; } else paseo.acerca(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); };
  canvas.addEventListener('pointerdown', baja); canvas.addEventListener('pointermove', mueve); canvas.addEventListener('pointerup', sube); canvas.addEventListener('pointercancel', sube); canvas.addEventListener('wheel', rueda, { passive: false });

  // ---- En primera persona ----
  const altoMueble = (P) => (P.caja || (P.caja = new THREE.Box3().setFromObject(P.g))).max.y;
  let muros = null, bultos = null;
  function preparaMundo() { bultos = []; for (const P of piezas.values()) { const t = P.d.t; if (t === 'pared' || t === 'techo' || t === 'alfombra' || P.o.en || altoMueble(P) < 0.25) continue; const d = huella(P.d), s = Math.sin((P.o.a || 0) * RAD), c = Math.cos((P.o.a || 0) * RAD); bultos.push({ x: P.o.x, z: P.o.z, s, c, b: d, r: Math.hypot(Math.max(-d[0], d[1]), Math.max(-d[2], d[3])), u: P.o.u }); } const pasos = huecos(p).filter((q) => q.tipo === 'puerta' || q.tipo === 'arco').map((q) => (q.eje === 'x' ? [q.x0 - 0.3, q.z0 + 0.17, q.x1 + 0.3, q.z1 - 0.17] : [q.x0 + 0.17, q.z0 - 0.3, q.x1 - 0.17, q.z1 + 0.3])); muros = { pasos }; }
  const R0 = 0.22, mundo = {
    libre(x, z, r = R0) { if (!muros) preparaMundo(); let ok = false; for (const s of todas(p)) { const q = s.q; if (x >= q[0] + r && x <= q[2] - r && z >= q[1] + r && z <= q[3] - r) { ok = true; break; } } if (!ok) for (const q of muros.pasos) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]) { ok = true; break; } if (!ok) return false; for (const b of bultos) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > b.r + r || Math.abs(dz) > b.r + r) continue; const u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, fx = Math.max(b.b[0] - u, 0, u - b.b[1]), fz = Math.max(b.b[2] - v, 0, v - b.b[3]); if (fx * fx + fz * fz < r * r * 0.7) return false; } return true; },
    suelo: (x, z) => { if (p.esc) for (const s of [p.esc.abajo, p.esc.arriba]) if (x >= s.q[0] && x <= s.q[2] && z >= s.q[1] && z <= s.q[3]) return subida(p, z) - (s.k ? PLANTA : 0); return 0; }, ojos: OJOS, paso: 0.13, vel: 1.75, escala: 1,
  };
  // ---- La escalera ----
  // Está entera en las dos plantas. Se pasa de una a otra a media subida, donde solo se ven sus paredes, así que no se nota
  const enEsc = () => { if (!p.esc) return null; const c = cam.position; return [p.esc.abajo, p.esc.arriba].find((s) => c.x > s.q[0] - 0.05 && c.x < s.q[2] + 0.05 && c.z > s.q[1] - 0.05 && c.z < s.q[3] + 0.05) || null; };
  let subiendo = false;
  function usaEscalera(hacia) { // hacia: 1 arriba, 0 abajo
    const E = p.esc, x = (E.q[0] + E.q[2]) / 2 + (enPiso() ? p.paso : 0), z = hacia ? (E.q[1] + E.z1) / 2 : (E.q[3] + E.z0) / 2; subiendo = paseo.ve(x, z, -PI / 2); return subiendo;
  }
  function cambiaPiso() {
    const s = enEsc(); if (!s) return; const E = p.esc, m = (E.z0 + E.z1) / 2, z = cam.position.z, k = s.k ? 1 : 0; if (k ? z < m + 0.1 : z > m - 0.1) return;
    const X = E.q[2] + 0.75 + (k ? 0 : p.paso), Z = k ? (E.q[3] + E.z0) / 2 : (E.q[1] + E.z1) / 2; paseo.traslada(k ? -p.paso : p.paso, k ? PLANTA : -PLANTA, subiendo && mundo.libre(X, Z) ? [X, Z] : null); subiendo = false;
  }
  function tocaEscalera() { // ¿se ha tocado un peldaño? El rayo ya está puesto
    const k = enPiso(), r = S[k ? 'esc2' : 'esc'], H = ray.intersectObject(r.oSuelo, false)[0]; if (!H) return null; const w = ray.intersectObjects(Object.keys(S).filter((i) => S[i].g.visible).flatMap((i) => lados.map((l) => S[i].lados[l].pared)), false)[0]; if (w && w.distance < H.distance - 0.02) return null;
    const E = p.esc, z = H.point.z, hacia = z > E.z0 ? 0 : z < E.z1 ? 1 : enEsc() ? (z < cam.position.z ? 1 : 0) : k ? 0 : 1; return { d: H.distance, hacia, llano: z > E.z0 || z < E.z1 };
  }
  function alTocarAndando(x, y) {
    const q = toca(x, y); { const w = habit && ray.intersectObjects(Object.values(S).flatMap((k) => lados.map((l) => k.lados[l].pared)), false)[0]; if (habit && aPersona({ d: Math.min(6, q ? q.d : 6, w ? w.distance : 6) }, x, y)) return true; } if (q && q.P) { const P = q.P, o = P.o, d = P.d; if (q.d < 5.5) { if (opts.alTocar && opts.alTocar(o, d, P.r)) return true; } }
    rayo(x, y); const H = ray.intersectObjects(puertas.flatMap((k) => k.hojas.map((c) => c.children[0])), false)[0]; if (H && H.distance < 4.5 && (!q || q.d > H.distance)) { const D = puertas.find((k) => k.hojas.some((c) => c.children[0] === H.object)); if (D.calle) { if (opts.alSalir) opts.alSalir(); return true; } const lx = D.q.eje === 'x' ? Math.sign(D.cx - cam.position.x) * 0.75 : 0, lz = D.q.eje === 'z' ? Math.sign(D.cz - cam.position.z) * 0.75 : 0; paseo.ve(D.cx + lx, D.cz + lz); return true; }
    if (p.esc) { rayo(x, y); const e = tocaEscalera(); if (e && (!q || q.d > e.d) && (!e.llano || !!enEsc() || (e.hacia === 1) === !!enPiso())) return usaEscalera(e.hacia); }
    const f = enSuelo(0); if (!f) return false; let X = f.x, Z = f.z; if (q && q.d < cam.position.distanceTo(f)) { X = q.punto.x; Z = q.punto.z; } return paseo.ve(X, Z);
  }
  function andar(si, de) {
    if (toma) sueltaToma(false);
    if (si) { modo = 'andar'; elige(null); muros = null; for (const P of piezas.values()) P.caja = null; let e = de || entrada(); if (encerrado(mundo, e.x, e.z)) e = { ...e, ...despeja(mundo, e.x, e.z) }; if (!paseo) paseo = crearPaseo({ cam, canvas, mundo, tocar: alTocarAndando, cambia: () => { sucio = true; }, quieto: reducido, lente: () => { if (modo === 'andar') lente(); }, alZoom: opts.alZoom }); paseo.empieza(e); } else if (paseo) paseo.para(); lente(); criba();
  }
  const entrada = () => { const c = huecos(p).find((q) => q.tipo === 'calle'), x = (c.x0 + c.x1) / 2; let z = c.z0 - 0.7; for (let i = 0; i < 20 && !mundo.libre(x, z); i++) z -= 0.12; return { x, z, giro: 0 }; };
  // Al empezar a pasear desde una estancia: el sitio despejado desde el que mejor se ve
  const puesto = (s) => { const [x0, z0, x1, z1] = s.q, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = []; for (let x = x0 + 0.45; x <= x1 - 0.44; x += 0.2) for (let z = z0 + 0.45; z <= z1 - 0.44; z += 0.2) { if (!mundo.libre(x, z)) continue; let l = 0; for (let g = 0; g < 8; g++) if (mundo.libre(x + Math.sin(g * PI / 4) * 0.32, z + Math.cos(g * PI / 4) * 0.32)) l++; const v = Math.hypot(x - cx, z - cz) + l * 0.12 + (z > cz ? 0.3 : 0); L.push({ v, x, z, giro: Math.atan2(x - cx, z - cz) }); } L.sort((a, b) => b.v - a.v); return L.slice(0, 40).find((q) => !encerrado(mundo, q.x, q.z)) || L[0] || null; }; // un rincón entre dos muebles es el que queda más lejos del centro, pero de él no se sale

  // ---- Quién hay en casa (js/gente-casa.js) ----
  let habit = null, genteN = 0, vistos = 0, hu = 0, movidos = false, rotula = true; const nombres = crearNombres(host, reducido);
  // Dónde se pueden sentar y a qué se pueden asomar: cuadros, ventanas, la chimenea, los libros…
  function lugares() {
    const asientos = [], miras = [], di = (o, x, z) => { const s = Math.sin((o.a || 0) * RAD), c = Math.cos((o.a || 0) * RAD); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
    const asoma = (x, z, giro, de, a) => { for (const d of de) { const X = x + Math.sin(giro) * d, Z = z + Math.cos(giro) * d; if (mundo.libre(X, Z)) { miras.push({ x: X, z: Z, giro: giro + PI, sala: salaEn(p, X, Z), a }); return; } } };
    for (const P of piezas.values()) {
      const { o, d, r } = P, giro = (o.a || 0) * RAD; if (d.as && !/^(bano|aseo)$/.test(d.cat)) d.as.forEach(([x, y, z, g1], i) => { const [X, Z] = di(o, x, z - 0.02); if (y > 0.33 && y < 0.72) asientos.push({ k: `${o.u}.${i}`, x: X, z: Z, y: (o.y || 0) + y, giro: giro + g1 * RAD, sala: salaEn(p, o.x, o.z, 0.2), hueco: d.cat === 'sillas' || /^(silla|sillon_e|mec|banco|isab|frail|canape)/.test(d.id), libre: d.cat === 'sillas', comodo: /^(sillon|mec|orejero|butac|isabelino|frailero|capitone|mimbre|sofa|chester|canape)/.test(d.id), mece: r.mece && P.malla ? (k) => { if (k > 0.9) P.balancea = Math.max(P.balancea, 1); return P.malla.rotation.x; } : null }); });
      if (d.t === 'pared' && (r.cuadro || r.cuadros || r.cartel || r.alfombra || r.reloj || /espejo/.test(d.id))) asoma(o.x, o.z, giro, [1.2, 0.9, 1.6], [o.x, o.y || 1.5, o.z]);
      else if (d.t !== 'pared' && d.t !== 'techo' && !o.en && (r.fuego || r.tele || r.pez || r.canario || /libre|estanter|vitrina|piano|chimenea|cocina/.test(d.id))) { const b = huella(d)[3]; asoma(o.x, o.z, giro, [b + 0.5, b + 0.8, b + 1.2], [o.x, 1.1, o.z]); }
    }
    for (const q of huecos(p)) if (/ventana|balcon|cierro/.test(q.tipo) && q.a !== 'esc2') { const n = q.lado === 'N' ? [0, 1] : q.lado === 'S' ? [0, -1] : q.lado === 'O' ? [1, 0] : [-1, 0], x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; asoma(x + (n[0] * (q.x1 - q.x0)) / 2, z + (n[1] * (q.z1 - q.z0)) / 2, Math.atan2(n[0], n[1]), [0.5, 0.75], [x - n[0] * 4, 1.4, z - n[1] * 4]); }
    return { piezas, huella, salas: p.salas.filter((k) => k.tipo !== 'bano'), asientos: asientos.filter((s) => s.sala), miras: miras.filter((m) => m.sala), puerta: entrada() };
  }
  const horaCasa = () => { const m = opts.luz; if (m && m !== 'auto') return { manana: 9.5, tarde: 13, atardecer: 19.5, noche: 23.5 }[m] || 12; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  // l: lo que devuelve enCasa() (js/personajes-datos.js). Lo que hace falta para dibujarlos solo se carga si hay alguien
  async function gente(l) {
    const n = ++genteN; if (!habit) { if (!l.length) return; const m = await import('./gente-casa.js'); if (!vivo || n !== genteN) return; if (!habit) habit = m.creaHabitantes({ escena, mundo, lugares, salaEn: (x, z) => salaEn(p, x, z, 0.02), luz: { pre: PRE, luces: LUCES, uni: uni() }, mat: g.off, hora: horaCasa, quieto: reducido, avisa: () => { sucio = true; }, alUsar: (q, u, f) => { if (opts.alUsar) opts.alUsar(q, u, f); } }); habit.calidad(Q.niv.gente, Q.vivas); }
    muros = null; habit.pon(l); habit.mira(modo); habit.reune(modo === 'casa' ? null : modo === 'andar' ? salaEn(p, cam.position.x, cam.position.z, 0.3) : sala); sucio = true;
  }
  let quejas = 0; const viven = (s) => { try { pasoGente(s); } catch (e) { hu = s; if (quejas++ < 3) console.error('Gente en casa:', e); } }; // si algo falla con ellos, la imagen sigue
  function pasoGente(s) { // un paso de los que hay en casa
    if (movidos && !arr) { movidos = false; muros = null; habit.cambian(); } habit.mira(modo); cam.updateMatrixWorld(); const v = habit.paso(Math.min(0.1, s - hu), cam, Hh, (k) => !arriba && (modo !== 'sala' || k === sala)); hu = s; if (Q.vivas && (v || vistos)) renderer.shadowMap.needsUpdate = true; vistos = v; if (toma && toma.p && toma.k < 0.32 && toma.p.fig) toma.p.fig.malla.visible = false; nombres.pon(rotula && !arriba && !toma ? habit.rotulos(cam, W, Hh) : []);
  }

  // ---- Bucle ----
  const reloj = { u: 0 }; let sl = null, seguido = false; // seguido: la imagen de antes también se movía
  function cuadro(now) {
    if (!vivo) return; tick = requestAnimationFrame(cuadro); const s = (now - t0) / 1000, real = s - reloj.u, dt = Math.min(0.06, real); if (document.hidden || opts.parado && opts.parado()) { reloj.u = s; return; }
    let mov = false; if (toma) pasoToma(); if (modo === 'andar') { if (!toma && paseo.paso(dt)) { mov = true; if (p.esc) cambiaPiso(); } const c = cam.position; const k = salaEn(p, c.x, c.z, 0.02) || enEsc(); if (k && k !== sl && !toma) { sl = k; if (habit && p.salas.includes(k)) habit.aqui(k); if (opts.alEntrar) opts.alEntrar(k); } }
    for (const q of puertas) if (!q.calle) { const c = cam.position, di = modo === 'andar' ? Math.hypot(q.cx - c.x, q.cz - c.z) : 9, g = !!habit && habit.cerca(q.cx, q.cz, 1); if ((di < 1.25 || g) && !q.quiere) { if (modo === 'andar') q.lado = q.q.eje === 'x' ? Math.sign(q.cx - c.x) || 1 : Math.sign(q.cz - c.z) || 1; q.quiere = 1; } else if (di > 1.9 && !g) q.quiere = 0; }
    for (const q of puertas) { const w = q.quiere; if (Math.abs(q.abre - w) > 0.002) { q.abre += clamp(w - q.abre, -dt * 1.9, dt * 1.9); mov = true; const k = suave(q.abre) * 1.62 * (q.q.eje === 'x' ? -q.lado : -q.lado); q.hojas.forEach((x, i) => { x.rotation.y = x.userData.b + (i ? -k : k); }); renderer.shadowMap.needsUpdate = true; } }
    let an = false; if (!reducido) for (const P of piezas.values()) if (P.anim.length && P.g.visible) for (const a of P.anim) { if (a.si && !a.si()) continue; if (a.cada && s - (a.u || -9) < a.cada) continue; a.u = s; a.f(s, dt); if (!a.cada) an = true; }
    if (habit && habit.hay && !reducido) { if (vistos) an = true; else if (s - hu > 0.1) { viven(s); if (vistos) sucio = true; } } // si no se ve a ninguno, siguen con lo suyo sin dibujar
    if (!sucio && !mov && !trans) { seguido = false; if (s > 1.2) reg.quieto(!pend.size, (corto) => cronometra(renderer.getContext(), pinta, corto)); if (!sucio && !(an && s - (reloj.p || 0) > (reg.ahorra ? 0.06 : 0.03))) { reloj.u = s; return; } }
    reloj.u = s; reloj.p = s; uT.value = s; const mueve = mov || !!trans || sucio; if (mueve && seguido && !pend.size) reg.cuadro(real); seguido = mueve; sucio = false; ponCam(); criba(); lamparas(s); if (habit) viven(s); pinta(); if (opts.cuadro) opts.cuadro(dt);
  }

  // ---- Miniaturas para el catálogo ----
  // Recorta lo que ve la cámara a lo que ocupa el dibujo, con un pequeño margen, para que ninguna pieza se salga
  function encaja(ca, gr) {
    ca.updateMatrixWorld(); gr.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const v = new V3();
    gr.traverse((m) => { const a = m.geometry && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(ca); if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; } });
    if (x1 <= x0) return; const s = Math.max(x1 - x0, y1 - y0) / 2 / 0.95; ca.setViewOffset(1, 1, (x0 + x1) / 4 + 0.5 - s / 2, 0.5 - (y0 + y1) / 4 - s / 2, s, s);
  }
  function miniatura(id, k, tinte, px = 176) {
    const cl = `${id}|${k || ''}|${tinte || ''}`; if (g.minis.has(cl)) return g.minis.get(cl); if (g.perdido) return null; const d = mueble[id], o = { i: id, k, q: tinte, u: -1, n: 0 }; const f = forma(o), sc = new THREE.Scene(), gr = new THREE.Group(); sc.environment = g.env; sc.environmentIntensity = 0.85; const l = new THREE.DirectionalLight(0xFFF3E2, 2.3); sc.add(gr, l, new THREE.HemisphereLight(0xFFFFFF, 0xCDB79A, 0.6));
    if (d.al) { const m = new THREE.Mesh(f.geo, conMapa(dibujo(`${id}|${k || ''}`, () => DIBUJO[id](d.al[0], d.al[1], k)))); gr.add(m); } else { if (f.geo) gr.add(new THREE.Mesh(f.geo, g.off)); const r = f.r; for (const l of r.laminas || []) { const m = new THREE.Mesh(l.geo, laminaMat(l.d, l.v, fino())); m.userData.comun = 1; gr.add(m); } for (const q of r.cuadros || (r.cuadro ? [r.cuadro] : [])) { const m = new THREE.Mesh(q[3] === 'ov' ? ovalo(q[0], q[1]) : plana(q[0], q[1]), conMapa(dibujo('paisajito', () => { const P = paisajeDe('tarde'), c = document.createElement('canvas'); c.width = 320; c.height = 240; c.getContext('2d').drawImage(P, 760, 110, 300, 225, 0, 0, 320, 240); return c; }))); if (q[3] === 'cab') { m.position.set(q[4], q[5], q[6]); m.rotation.x = q[7]; } else m.position.set(q[4] || 0, q[5] || 0, q[2] + 0.001); gr.add(m); } if (r.cartel) { const m = new THREE.Mesh(plana(r.cartel[0], r.cartel[1]), conMapa(dibujo('cartel' + r.cartel[3], () => cartelCine(r.cartel[3])))); m.position.z = 0.013; gr.add(m); } if (r.alfombra) gr.add(new THREE.Mesh(alfombraGeo('persa', r.alfombra[0], r.alfombra[1], 1), conMapa(dibujo('tapiz' + r.alfombra[3], () => DIBUJO.persa(1.3, 1, k))))); if (r.tubos) for (const [x, y, z, pf] of r.tubos) { const v = new THREE.Mesh(new THREE.LatheGeometry(pf.map(([a, b]) => new THREE.Vector2(a, b)), 20), g.vidrio); v.position.set(x, y, z); gr.add(v); } }
    const b = new THREE.Box3().setFromObject(gr), c = b.getCenter(new V3()), R = b.getSize(new V3()).length() / 2, ca = new THREE.PerspectiveCamera(24, 1, 0.05, 60), par = d.t === 'pared', a = par ? 0.32 : 0.55, e = d.al ? 0.75 : par ? 0.1 : d.t === 'techo' ? -0.05 : 0.33, D = R / Math.sin(12 * RAD); ca.position.set(c.x + D * Math.sin(a) * Math.cos(e), c.y + D * Math.sin(e), c.z + D * Math.cos(a) * Math.cos(e)); ca.lookAt(c); encaja(ca, gr); l.position.set(c.x + 2, c.y + 5, c.z + 4); l.target.position.copy(c); sc.add(l.target);
    const pr = renderer.getPixelRatio(), n0 = uL.uNL.value; uL.uNL.value = 0; const sm = renderer.shadowMap.enabled; renderer.shadowMap.needsUpdate = false; renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.toneMappingExposure = 1; renderer.render(sc, ca); const q = document.createElement('canvas'); q.width = q.height = px; q.getContext('2d').drawImage(canvas, 0, 0); void sm;
    renderer.setPixelRatio(pr); renderer.setSize(W, Hh, false); renderer.toneMappingExposure = hora.exp; uL.uNL.value = n0; renderer.shadowMap.needsUpdate = true; gr.children.forEach((m) => { if (m.geometry !== f.geo && !m.userData.comun) m.geometry.dispose(); }); sucio = true; if (modo !== 'andar') { ponCam(); criba(); } pinta(); g.minis.set(cl, q); return q;
  }

  // ---- Empezar ----
  function todo() { p = plano(h); if (!p.salas.includes(sala)) sala = p.salas[0]; elegido = null; arr = null; tira(marca); for (const u of [...piezas.keys()]) quita(u); levanta(); for (const o of h.m) pon(o); for (const k in S) sombraSala(k); if (domo) ponSol(); muros = null; sucio = true; if (habit) { habit.muda(sala); movidos = false; } }
  ponLuzPrevia(); function ponLuzPrevia() { hora = HORAS[horaDe(opts.luz)]; }
  mide(); { const c = opts.luz; cieloMat = null; hora = HORAS[horaDe(c)]; } ponLuz(opts.luz); todo(); ponLuz(opts.luz);
  const ro = new ResizeObserver(() => { mide(); }); ro.observe(host); tick = requestAnimationFrame(cuadro);
  const api = {
    get modo() { return modo; }, get sala() { return sala; }, hogar: h, get elegido() { return elegido; },
    ven() { const L = modo === 'sala' && S[sala.id] && S[sala.id].lados; return L ? lados.map((l, i) => (L[l].ve ? i * 90 : -1)).filter((a) => a >= 0) : [0, 90]; }, // ángulos de las paredes a la vista
    verSala(id, giro) { const s = p.salas.find((k) => k.id === id); if (!s) return; if (modo === 'andar') andar(false); const nuevo = modo !== 'sala' || s !== sala; modo = 'sala'; sala = s; elige(null); if (nuevo) { orb.px = orb.pz = 0; if (giro != null) orb.th = giro; else orb.th = 0.42; encara(); vuela(); if (habit) { habit.mira(modo); habit.reune(s); } } lente(); ponLuz(opts.luz); },
    verCasa() { if (modo === 'andar') andar(false); modo = 'casa'; elige(null); orb.px = orb.pz = 0; orb.zoom = W < Hh ? 1.08 : 1; orb.th = 0.0; orb.ph = 1.02; vuela(); lente(); ponLuz(opts.luz); },
    andar(de) { andar(true, de === 'puerta' ? entrada() : de || (modo === 'sala' && puesto(sala)) || null); ponLuz(opts.luz); }, sienta: (o) => paseo && paseo.sienta(asiento(o)), get paseo() { return paseo; },
    // La escalera, paseando: { d: a cuántos metros queda, k: en qué planta se está }, y para usarla
    get escalera() { if (!p.esc || modo !== 'andar') return null; const k = enPiso(), E = p.esc, c = cam.position; return { k, dentro: !!enEsc(), d: Math.hypot(E.q[2] + 0.1 + (k ? p.paso : 0) - c.x, (k ? (E.q[1] + E.z1) / 2 : (E.q[3] + E.z0) / 2) - c.z) }; }, usaEscalera, donde: () => (enEsc() ? p.salas.find((s) => s.id === (enPiso() ? p.esc.a : p.esc.de)) : salaEn(p, cam.position.x, cam.position.z, 0.3)) || p.salas[0], salida: () => { const q = puertas.find((k) => k.calle); return q ? Math.hypot(q.cx - cam.position.x, q.cz - cam.position.z) : 99; },
    luz(m) { opts.luz = m; ponLuz(m); }, margen(a, b, c = 0) { margen = { a, b, c }; lente(); sucio = true; },
    pon(o) { pon(o); for (const k in S) sombraSala(k); muros = null; }, quita(u) { if (elegido === u) elige(null); quita(u); for (const k in S) sombraSala(k); muros = null; }, elige,
    mueve(o) { sitio(o); dibujaMarca(elegido === o.u ? o : null); for (const k in S) sombraSala(k); }, enciende, balancea(o) { const P = piezas.get(o.u); if (P) P.balancea = 7; }, gira(th) { orb.th = th; vuela(420); }, get hora() { return horaDe(opts.luz); }, todoMenos() { for (const u of [...piezas.keys()]) if (!h.m.some((o) => o.u === u)) { if (elegido === u) elige(null); quita(u); } for (const k in S) sombraSala(k); muros = null; }, reviste(id, puertasTambien) { levanta(id); if (puertasTambien) ponPuertas(); renderer.shadowMap.needsUpdate = true; sucio = true; }, arriba(si) { if (arriba === !!si) return; arriba = !!si; if (arriba) { meta.ph = orb.ph; orb.ph = 0.52; trans = null; } else if (meta.ph) orb.ph = meta.ph; lente(); ponLuz(opts.luz); }, todo, miniatura, gente, rotula(si) { rotula = !!si; sucio = true; }, get habit() { return habit; }, mundo, pide() { sucio = true; }, get reg() { return reg; }, calidad() { reg.empieza(); nivel(true); ensaya(reg); }, caida, fijaNivel(n) { reg.cuadro = reg.quieto = () => {}; Object.defineProperty(reg, 'n', { value: n, configurable: true }); nivel(); },
toma(q) { if (q) toma = q; else sueltaToma(true); sucio = true; }, get desdeFuera() { return !!toma; },
    // Usar las cosas: lo que puede hacer alguien (con una, o, o con todas), qué está haciendo, que lo haga y que lo deje. Si es quien juega y se está en primera persona, se le ve desde fuera hasta que lo deja
    usos: (id, o = null) => (habit ? habit.ofrece(id, o) : []), haciendo: (id) => (habit ? habit.haciendo(id) : null), viste(q) { if (habit) habit.viste(q); }, sirve: (d) => (habit ? habit.sirve(d) : /^(cocina_lena|fogon|fregadero|lavabo|cantarera|mesa_cocina|nevera|inodoro|banera|escoba|tele)$/.test(d.id) || d.cat === 'camas'), hayDonde: (o) => !!habit && habit.usos.some((u) => u.o === o && !u.D.suyo), deja(id) { const q = habit && habit.quien(id); if (q) habit.deja(q); sucio = true; },
    usa(id, u) {
      let q = habit && habit.quien(id); if (!q) return false; if (modo !== 'andar' || !q.mio.yo) { sucio = true; return habit.pide(q, u); } if (toma) return false;
      if (paseo.e.sentado) { paseo.levanta(); paseo.traslada(0, 0); } const e = paseo.e, ojos = { x: e.x, z: e.z, giro: e.giro }, fov0 = cam.fov; q = habit.aparece({ x: e.x, z: e.z, rumbo: e.giro + PI }); if (!q) return false; if (!habit.pide(q, u)) { habit.vuelve(); return false; }
      paseo.para(); toma = { p: q, ...encuadraUso(u), a: [e.x - Math.sin(e.giro) * 2, 1.1, e.z - Math.cos(e.giro) * 2], ojos, fov0, k: 0, t: performance.now(), D: new V3(), P: new V3(), va: 0, q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') }; sucio = true; return true;
    },
    dibuja() { ponCam(); criba(); lamparas((performance.now() - t0) / 1000); renderer.shadowMap.needsUpdate = true; return pinta(); }, foto(w = 480, q = 0.85) { api.dibuja(); const c = document.createElement('canvas'), k = w / W; c.width = w; c.height = Math.round(Hh * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); },
    pantallaDe(u) { const P = piezas.get(u); if (!P) return null; const b = new THREE.Box3().setFromObject(P.g), v = b.getCenter(new V3()).project(cam), r = canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; }, puntoSuelo(x, z, y = 0) { const v = new V3(x, y, z).project(cam), r = canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
    get pendientes() { return pend.size; }, info() { renderer.info.autoReset = true; const r = api.dibuja() || renderer.info.render; return { nivel: Q.niv.interior, tri: r.triangles, orden: r.calls, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; }, orb, cam,
    cierra() { if (!g.perdido) ensayado(); vivo = false; cancelAnimationFrame(tick); nombres.suelta(); if (habit) { habit.suelta(); habit = null; } if (acabado) { acabado.suelta(); acabado = null; } ro.disconnect(); if (paseo) paseo.para(); canvas.removeEventListener('pointerdown', baja); canvas.removeEventListener('pointermove', mueve); canvas.removeEventListener('pointerup', sube); canvas.removeEventListener('pointercancel', sube); canvas.removeEventListener('wheel', rueda); for (const u of [...piezas.keys()]) quita(u); for (const k in S) S[k].m.suelta(); tira(obra); if (cieloTex) cieloTex.dispose(); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } matFuego.dispose(); matTele.dispose(); canvas.remove(); },
  };
  function asiento(o) { const d = mueble[o.i], c = cam.position; if (!d.as) return null; let best = null; for (const [x, y, z, g1] of d.as) { const s = Math.sin((o.a || 0) * RAD), k = Math.cos((o.a || 0) * RAD), X = o.x + x * k + z * s, Z = o.z - x * s + z * k, di = Math.hypot(X - c.x, Z - c.z); if (!best || di < best.di) best = { di, x: X, z: Z, y: y + 0.7, giro: ((o.a || 0) + g1) * RAD }; } return best; }
  return api;
}
