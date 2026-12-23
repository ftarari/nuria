// Las fiestas en el pueblo: enciende las luces de las casas y de las calles, monta el belén y el coro y dice quién va a cada sitio.
// Lo usa js/pueblo3d.js, que lo llama al rehacer el pueblo. Nada de esto se guarda: sale del pueblo que haya en cada momento.
import * as THREE from './lib/three.min.js';
import { N, CELL, byId, dims, STREETS, terrain } from './pueblo-datos.js';
import { HALF, cellX, toCell, hash2 } from './pueblo-terreno.js';
import { Builder, PAL } from './pueblo-modelos.js';
import { NAVIDAD, belen, bestias, castanas, arbol } from './pueblo-navidad.js';
import { haNacido } from './fiestas.js';
import { ELENCO } from './gente-fiestas.js';

export const decorado = (id) => (id ? NAVIDAD : null); // lo que se añade a los edificios (js/pueblo-modelos.js)
const PI = Math.PI, NO = { noao: true };
const ARCOS = [10, 16, 26, 36, 44, 44, 44], TRAMOS = [260, 420, 900, 1800, 3000, 3000, 3000]; // por nivel de calidad

// ---------------- Luces ----------------
// Todas las guirnaldas van en una sola orden de dibujo: cada tramo es una cinta que mira a la cámara, y las bombillas las pinta
// el programa de la gráfica. Así, mil casas iluminadas cuestan menos que una casa.
const VERT = /* glsl */`
attribute vec3 iA, iB; attribute vec4 iC; uniform float uPx; varying vec4 vL; varying vec3 vP; varying float vD, vB;
void main() {
	float t = position.x, k = iC.x * 4.0; vec3 p = mix( iA, iB, t ); p.y -= k * t * ( 1.0 - t );
	vec3 T = normalize( iB - iA - vec3( 0.0, k * ( 1.0 - 2.0 * t ), 0.0 ) ), V = cameraPosition - p; float d = length( V ); V /= d; vec3 S = cross( T, V ); S /= max( length( S ), 0.001 );
	float px = uPx * d, r = max( 0.024, px * 2.4 ); p += S * position.y * r + V * min( 0.02, d * 0.1 ); float n = abs( iC.y ); vL = vec4( t * n, position.y * r, distance( iA, iB ) / n, px ); vP = vec3( iC.z, iC.w, iC.y ); vD = d; vB = position.y;
	gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;
const FRAG = /* glsl */`
uniform float uE, uT; uniform vec2 uLejos; varying vec4 vL; varying vec3 vP; varying float vD, vB;
float azar( float n ) { return fract( sin( n * 91.345 ) * 47453.5453 ); }
vec3 tinte( float k, float i ) {
	float h = azar( i + vP.y * 17.0 ); vec3 c = vec3( 1.0, 0.62, 0.25 ); // de siempre, cálidas
	if ( k > 0.5 && k < 1.5 ) { float m = mod( i, 5.0 ); c = m < 0.5 ? vec3( 1.0, 0.16, 0.12 ) : m < 1.5 ? vec3( 1.0, 0.68, 0.2 ) : m < 2.5 ? vec3( 0.18, 0.85, 0.34 ) : m < 3.5 ? vec3( 0.25, 0.5, 1.0 ) : vec3( 1.0, 0.42, 0.75 ); }
	else if ( k > 1.5 && k < 2.5 ) c = mod( i, 3.0 ) < 0.5 ? vec3( 1.0, 0.2, 0.14 ) : vec3( 1.0, 0.76, 0.4 );
	else if ( k > 2.5 && k < 3.5 ) c = vec3( 0.72, 0.84, 1.0 ); else if ( k > 3.5 && k < 4.5 ) c = vec3( 1.0, 0.68, 0.2 ); else if ( k > 4.5 && k < 5.5 ) c = vec3( 1.0, 0.18, 0.15 ); else if ( k > 5.5 ) c = vec3( 0.22, 0.88, 0.4 );
	return c * ( 0.86 + h * 0.28 );
}
void main() {
	float i = floor( vL.x ), px = vL.w, rb = 0.0058, rc = max( rb, px * 0.55 ), junto = smoothstep( 0.2, 0.55, rc / vL.z );
	float dx = ( vL.x - i - 0.5 ) * vL.z * ( 1.0 - junto ), dy = vL.y, d = sqrt( dx * dx + dy * dy );
	vec3 c = mix( tinte( vP.x, i ), ( tinte( vP.x, 0.0 ) + tinte( vP.x, 1.0 ) + tinte( vP.x, 2.0 ) + tinte( vP.x, 3.0 ) + tinte( vP.x, 4.0 ) ) * 0.2, junto );
	float vivo = 0.8 + 0.2 * sin( uT * ( 1.3 + azar( i + vP.y ) ) + azar( i * 3.0 + vP.y ) * 6.3 ) * ( 1.0 - junto ); if ( vP.x > 0.5 && vP.x < 2.5 ) vivo *= 0.72 + 0.28 * sin( uT * 1.6 + i * 2.1 + vP.y * 6.3 );
	float bola = 1.0 - smoothstep( rc * 0.62, rc * 1.15, d ), fza = mix( min( 1.0, rb / rc * 1.7 ), 1.0, vP.z < 0.0 ? 0.05 : 0.22 );
	// El resplandor de cada una y el de toda la fila; se apagan del todo antes del borde de la cinta y de los extremos
	float wx = 1.0 - pow( 2.0 * dx / vL.z, 2.0 ), wy = 1.0 - vB * vB, fin = smoothstep( 0.0, 1.2, min( vL.x, abs( vP.z ) - vL.x ) ), aire = ( exp( - d * d / ( rc * rc * 3.6 ) ) * 0.55 * wx * wx + exp( - dy * dy / ( rc * rc * 5.0 ) ) * ( vP.z < 0.0 ? 0.05 : 0.13 ) * fin ) * wy * wy;
	float cable = ( 1.0 - smoothstep( 0.0011, 0.0011 + px, abs( dy ) ) ) * min( 1.0, 0.0022 / px ), niebla = 1.0 - smoothstep( uLejos.x, uLejos.y, vD );
	float tapa = max( bola * ( 1.0 - junto * 0.6 ) * fza, cable * 0.8 ); vec3 dia = mix( vec3( 0.05, 0.07, 0.05 ), c * 0.9, bola ) * tapa, luz = ( mix( c, vec3( 1.0, 0.93, 0.8 ), 0.4 * bola * ( 1.0 - junto ) ) * bola * mix( 1.9, 1.25, junto ) + c * aire * mix( 1.15, 0.7, junto ) ) * vivo * fza;
	gl_FragColor = vec4( ( dia * ( 1.0 - uE * 0.6 ) + luz * ( 0.16 + uE ) ) * niebla, tapa * niebla * 0.9 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
// La mancha de luz que dejan en el suelo
const CHARCO = [/* glsl */`
varying vec2 v;
void main() {
	v = position.xz * 2.0; vec4 p = vec4( position, 1.0 );
	#ifdef USE_INSTANCING
		p = instanceMatrix * p;
	#endif
	gl_Position = projectionMatrix * modelViewMatrix * p;
}`, /* glsl */`
uniform float uF; varying vec2 v;
void main() { float k = max( 0.0, 1.0 - dot( v, v ) ); gl_FragColor = vec4( vec3( 1.0, 0.76, 0.48 ) * k * k * uF, 0.0 ); }`];
function crearLuces(cupo) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], S = 5; for (let i = 0; i <= S; i++) P.push(i / S, -1, 0, i / S, 1, 0); for (let i = 0; i < S; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const A = new Float32Array(cupo * 3), B = new Float32Array(cupo * 3), C = new Float32Array(cupo * 4); for (const [k, a, n] of [['iA', A, 3], ['iB', B, 3], ['iC', C, 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uPx: { value: 0.001 }, uE: { value: 0 }, uT: { value: 0 }, uLejos: { value: new THREE.Vector2(100, 300) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }); mat.premultipliedAlpha = true;
  const malla = new THREE.Mesh(g, mat); malla.frustumCulled = false; malla.renderOrder = 4; let n = 0;
  return {
    malla, u: mat.uniforms, get n() { return n; }, empieza() { n = 0; },
    // Un tramo de p a q. comba: cuánto cuelga (negativa: sube) · k: colores · junto: bombillas más seguidas, para los dibujos
    pon(p, q, comba, k, fase, junto) { if (n >= cupo) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (L < 0.004) return; A.set(p, n * 3); B.set(q, n * 3); C.set([comba, Math.max(1, Math.round(L / (junto ? 0.03 : 0.046))) * (junto ? -1 : 1), k, fase], n * 4); n++; },
    acaba() { g.instanceCount = n; malla.visible = n > 0; for (const k of ['iA', 'iB', 'iC']) g.attributes[k].needsUpdate = true; },
    suelta() { g.dispose(); mat.dispose(); },
  };
}

// Dibujos de los arcos de calle, en un marco de 1 de ancho (de poste a poste) y con el alto en unidades del pueblo desde el
// cable: [x1, y1, x2, y2, comba, colores]
const estrella = (x, y, r, k) => { const L = [], p = (i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }; for (let i = 0; i < 10; i++) L.push([...p(i), ...p(i + 1), 0, k]); return L; };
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

// ---------------- Montaje ----------------
// id: la fiesta · fx: dónde se cuelga · mat: material de los edificios · quieto: «Reducir animaciones»
export function crearFiestas({ id, fx, mat, quieto = false }) {
  const luces = crearLuces(3600), raiz = new THREE.Group(); raiz.add(luces.malla); fx.add(raiz);
  const poste = (() => { const b = new Builder(80, 0); b.liso = true; b.box(0.03, 0.03, 0.03, 0, 0, 0, 0x3B3D40, NO); b.cyl(0.006, 0.009, 0.5, 6, 0, 0, 0, 0x3B3D40, NO); b.ico(0.011, 0, 0.505, 0, 0xB99A4A, NO); return b.build().geo; })();
  const charcoG = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), charcoM = new THREE.ShaderMaterial({ vertexShader: CHARCO[0], fragmentShader: CHARCO[1], uniforms: { uF: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); charcoM.premultipliedAlpha = true;
  let postes = null, charcos = null, cruces = [], figuras = [], ocupa = new Set(), bultos = [], sitio = null, lamparas = [], humo = [], nivel = 3, clave = '';
  const geo = {}; const da = (k, hace) => geo[k] || (geo[k] = hace()); // lo que se hace una vez y se vuelve a usar
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), nor = new THREE.Vector3(), q2 = new THREE.Quaternion();
  const pinta = (a, b) => [0, 0, 1, 0, 2, 0, 3][Math.floor(hash2(a, b, 41) * 7)]; // los colores de cada casa

  // ---- Arcos de calle: en los tramos rectos con casas al lado, primero los más céntricos ----
  function calles(W, cx, cz) {
    const { map } = W, calle = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map[y * N + x] < 0, casa = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map[y * N + x] > 0, L = [];
    const ancho = (x, y, dx, dy) => { let a = 0, b = 0; while (a < 4 && calle(x - dx * (a + 1), y - dy * (a + 1))) a++; while (b < 4 && calle(x + dx * (b + 1), y + dy * (b + 1))) b++; return [a, b]; };
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (map[y * N + x] >= 0) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) { // por dónde cruza el arco; la calle va en el otro sentido
        const [a, b] = ancho(x, y, dx, dy), w = a + b + 1; if (a || w > 3) continue; const u = dx ? y : x, ex = dy, ey = dx; let recta = true, junto = 0;
        for (const k of [-1, 1]) { const [c, d] = ancho(x + ex * k, y + ey * k, dx, dy); if (!calle(x + ex * k, y + ey * k) || c || c + d + 1 !== w) recta = false; } if (!recta) continue;
        if (casa(x - dx, y - dy)) junto++; if (casa(x + dx * w, y + dy * w)) junto++; if (!junto) continue;
        const X = cellX(x) + (dx * (w - 1) * CELL) / 2, Z = cellX(y) + (dy * (w - 1) * CELL) / 2; L.push({ X, Z, dx, dy, w: w * CELL - 0.045, u, k: `${dx}:${dx ? x : y}`, m: Math.hypot(X - cx, Z - cz) - junto * 0.6 });
      }
    }
    L.sort((a, b) => a.m - b.m); const puestos = new Map(), R = []; // en la misma calle, uno cada tres casillas; en las de al lado, sin tocarse
    for (const c of L) { if (R.length >= ARCOS[nivel]) break; const mios = puestos.get(c.k) || []; if (mios.some((u) => Math.abs(u - c.u) < 3) || R.some((o) => Math.hypot(o.X - c.X, o.Z - c.Z) < 0.9)) continue; mios.push(c.u); puestos.set(c.k, mios); R.push(c); }
    return R;
  }
  function arcos(W, L) {
    cruces = L; const n = L.length; if (postes) { raiz.remove(postes, charcos); postes.dispose(); charcos.dispose(); postes = charcos = null; } if (!n) return;
    postes = new THREE.InstancedMesh(poste, mat, n * 2); postes.castShadow = postes.receiveShadow = true; postes.frustumCulled = false; charcos = new THREE.InstancedMesh(charcoG, charcoM, n); charcos.frustumCulled = false; charcos.renderOrder = 1;
    L.forEach((c, i) => {
      const e = c.w / 2, A = [c.X - c.dx * e, c.Z - c.dy * e], B = [c.X + c.dx * e, c.Z + c.dy * e], ya = W.suelo(...A), yb = W.suelo(...B), alto = Math.max(ya, yb) + 0.47; [[A, ya], [B, yb]].forEach(([r, y], j) => postes.setMatrixAt(i * 2 + j, M.compose(p.set(r[0], y, r[1]), q.identity(), s.set(1, (alto + 0.03 - y) / 0.5, 1))));
      const f = MOTIVOS[Math.floor(hash2(Math.round(c.X * 4), Math.round(c.Z * 4), 9) * MOTIVOS.length)](c.w), base = alto - 0.07; for (const [x1, y1, x2, y2, comba, k] of f) luces.pon([c.X + c.dx * x1, base + y1, c.Z + c.dy * x1], [c.X + c.dx * x2, base + y2, c.Z + c.dy * x2], comba, k, i * 0.37, 1);
      const h = 0.12, y = W.suelo(c.X, c.Z); nor.set((W.suelo(c.X - h, c.Z) - W.suelo(c.X + h, c.Z)) / (2 * h), 1, (W.suelo(c.X, c.Z - h) - W.suelo(c.X, c.Z + h)) / (2 * h)).normalize(); charcos.setMatrixAt(i, M.compose(p.set(c.X, y + 0.026, c.Z), q2.setFromUnitVectors(Y, nor), s.set(1.5, 1, 1.5)));
    });
    postes.instanceMatrix.needsUpdate = charcos.instanceMatrix.needsUpdate = true; raiz.add(postes, charcos);
  }

  // ---- Dónde va el belén: delante en la plaza y, si no hay, en un sitio libre junto a una calle ----
  function busca(W, cx, cz) {
    const P = W.recs.filter((r) => r.o.b === 'plaza' && !r.o.m).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0]; if (P) return { x: P.x, y: P.y + 0.06, z: P.z, a: P.a, plaza: true };
    const { map } = W, T = terrain(W.t), libre = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !map[y * N + x] && T.mine(x, y) && !T.wet[y * N + x]; let m = null;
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
  const estorba = (O, x, z, a, b) => { const [X, , Z] = alli(O, x, 0, z); bultos.push({ x: X, z: Z, c: Math.cos(O.a), n: Math.sin(O.a), a, b }); };

  return {
    id, get sitio() { return sitio; }, get arcos() { return cruces; }, ocupa: (i) => ocupa.has(i), choca: (x, z, r) => bultos.some((q) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + r && Math.abs(dx * q.n + dz * q.c) < q.b + r; }), get stats() { return { tramos: luces.n, arcos: postes ? postes.count / 2 : 0, figuras: figuras.length }; },
    // W: { t: el pueblo, recs, map, suelo(x, z) }. Devuelve { lamps, smoke, gente } para añadir a los del pueblo
    monta(W) {
      const R = W.recs.filter((r) => byId[r.o.b].cat !== 'jardin' && byId[r.o.b].cat !== 'campo'); luces.empieza(); for (const m of figuras) raiz.remove(m); figuras = []; ocupa = new Set(); bultos = []; lamparas = []; humo = []; sitio = null; const gente = [];
      if (!R.length) { arcos(W, []); luces.acaba(); return { lamps: [], smoke: [], gente }; }
      let cx = 0, cz = 0; for (const r of R) { cx += r.x / R.length; cz += r.z / R.length; } const pl = R.find((r) => r.o.b === 'plaza'); if (pl) { cx = pl.x; cz = pl.z; }
      const S = (sitio = busca(W, cx, cz));
      if (S) {
        const B = S.plaza ? [-0.31, 0.44] : [-0.13, 0.02], nino = haNacido(), O = cuelga(S, da('belen' + nino, () => belen(nino)), ...B); cuelga(S, da('bestias', bestias), ...B); Object.assign(S, { bx: O.x, bz: O.z, mira: [[-0.3, 0.02, 0.3], [0.33, 0.02, 0.33], [0, 0.02, 0.1], [0, 0.3, 0]].map((p) => alli(O, ...p)) });
        const e = 0.43, f = (x, y) => alli(O, x, y, 0.13); for (const [x1, y1, x2, y2, co, k] of [...estrella(0.02, e, 0.05, 4), [-0.03, e, -0.21, e + 0.045, 0.012, 0], [-0.03, e + 0.018, -0.2, e + 0.085, 0.012, 4], [-0.03, e - 0.018, -0.18, e + 0.005, 0.012, 0]]) luces.pon(f(x1, y1), f(x2, y2), co, k, 0.6, 1); lamparas.push({ p: new THREE.Vector3(...alli(O, 0.02, e, 0.12)), s: 0.3, ph: 0 });
        const va = (g, D) => { for (const m of g) { const [x, y, z] = alli(D, m.x, 0, m.z); gente.push({ k: 'f' + m.k, x, y, z, a: D.a + m.a, v: m.v, sienta: m.sienta, postura: m.postura, sube: m.sube, mira: m.mira && alli(D, ...m.mira), n: m.n, lleva: m.lleva }); } }; { const c = new THREE.Mesh(charcoG, charcoM); c.position.set(...alli(O, 0.3, 0.02, 0.3)); c.scale.setScalar(0.62); c.renderOrder = 1; raiz.add(c); figuras.push(c); } va(ELENCO.belen, O); // la lumbre alumbra el suelo
        estorba(O, 0, 0, 0.27, 0.15); estorba(O, 0.3, 0.3, 0.05, 0.05); estorba(O, -0.27, 0.27, 0.11, 0.11);
        if (S.plaza) { const C = { ...S }; [C.x, C.y, C.z] = alli(S, 0.44, 0, 0.5); va(ELENCO.coro, C); const K = cuelga(S, da('castanas', castanas), 0.7, -0.28, PI / 2); va(ELENCO.castanera, K); estorba(K, 0.06, 0, 0.1, 0.05); estorba(C, 0, 0, 0.2, 0.1); }
        else cuelga(S, da('arbolito', () => { const b = new Builder(81, 0); arbol(b, 0.42); return b.build(); }), 0.37, -0.22), estorba(S, 0.37, -0.22, 0.12, 0.12);
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = -0.95 + i * 0.2375, z = -0.95 + j * 0.2375; if (S.plaza ? z > 0.3 || (x > 0.55 && z < 0 && z > -0.5) : Math.abs(x) < 0.5 && Math.abs(z) < 0.5) { const [a, , c] = alli(S, x, 0, z); ocupa.add(toCell(c) * N + toCell(a)); } }
      }
      arcos(W, calles(W, cx, cz));
      // Los aleros: las casas, a suertes; los edificios grandes, siempre
      const tope = TRAMOS[nivel]; for (const r of R.map((r) => [Math.hypot(r.x - cx, r.z - cz), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) {
        const L = r.lo.props.filter((k) => k.t === 'luces'); if (!L.length || luces.n >= tope) continue; const casa = r.o.b.startsWith('cas') || r.o.b === 'hilera'; if (casa && R.length > 8 && hash2(r.o.x, r.o.y, 31) > 0.72) continue; const co = pinta(r.o.x, r.o.y), fase = hash2(r.o.x, r.o.y, 5);
        for (const k of L) { const a = v.set(...k.p).applyMatrix4(r.m).toArray(), b = v.set(...k.q).applyMatrix4(r.m).toArray(); luces.pon(a, b, k.comba, k.k == null ? (casa ? co : 0) : k.k, fase, k.junto); }
      }
      luces.acaba(); return { lamps: lamparas, smoke: humo, gente };
    },
    calidad(n) { const c = `${ARCOS[n]}`; nivel = n; const era = clave; clave = c; return !!era && era !== c; }, // si hay que volver a montar
    luz(V, niebla) { luces.u.uE.value = Math.max(0, Math.min(1, V.lamp)); luces.u.uLejos.value.set(niebla.near * 1.1, niebla.far); charcoM.uniforms.uF.value = V.lamp * 0.3; charcoM.visible = V.lamp > 0.03; },
    paso(t, cam, alto) { if (!quieto) luces.u.uT.value = t % 628.3; luces.u.uPx.value = (2 * Math.tan((cam.fov * PI) / 360)) / Math.max(1, alto); },
    suelta() { fx.remove(raiz); luces.suelta(); poste.dispose(); charcoG.dispose(); charcoM.dispose(); if (postes) { postes.dispose(); charcos.dispose(); } for (const k in geo) geo[k].geo.dispose(); },
  };
}
