// Detalle del pueblo visto de cerca, para pasear: empedrado, cal, tejas, madera, sillares, hojas, hierba y tierra.
// Los colores siguen siendo los de cada modelo; aquí se les añade grano y relieve con una textura en capas que se
// dibuja sola la primera vez que se sale a la calle. Visto desde arriba no se usa (uPie = 0) y no cuesta nada.
import * as THREE from './lib/three.min.js';

const S = 256;
export const CAPAS = ['nada', 'cal', 'teja', 'madera', 'sillar', 'losa', 'hoja', 'hierba', 'tierra', 'empedrado', 'asfalto', 'mamposteria', 'paseo'];
export const CAPA = Object.fromEntries(CAPAS.map((k, i) => [k, i]));
const LADO = [1.7, 0.45, 0.176, 0.105, 0.26, 0.2, 0.16, 0.2, 0.32, 0.15, 0.22, 0.2, 0.3]; // lo que mide cada textura, en unidades del pueblo (0,1 = 1 m)
export const uPie = { value: 0 }, uDet = { value: null };
{ const t = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; uDet.value = t; }

// ---- De qué es cada cara, por su color y hacia dónde mira ----
export function capaDe(r, g, b, ny, y) {
  const m = Math.max(r, g, b), n = Math.min(r, g, b); if (m < 0.022) return 0; const s = (m - n) / m; if (s < 0.3) return ny > 0.9 && y < 0.05 ? CAPA.losa : CAPA.cal;
  const h = m === r ? ((g - b) / (m - n)) * 60 : m === g ? 120 + ((b - r) / (m - n)) * 60 : 240 + ((r - g) / (m - n)) * 60, suelo = ny > 0.9 && y < 0.05;
  if (h < 20 && h > -20 && s > 0.7) return ny > 0.25 && ny < 0.98 ? CAPA.teja : suelo ? CAPA.losa : CAPA.cal;
  if (h >= 20 && h < 36 && s > 0.6) return suelo ? CAPA.tierra : m < 0.36 ? CAPA.madera : CAPA.cal;
  if (h >= 28 && h < 58) return s < 0.68 ? (Math.abs(ny) < 0.5 ? CAPA.sillar : CAPA.losa) : suelo ? CAPA.tierra : CAPA.cal;
  if (h >= 58 && h < 140) return suelo ? CAPA.hierba : CAPA.hoja;
  if (h >= 140 && h < 170) return CAPA.madera;
  return CAPA.cal;
}

// ---- Dibujo de las texturas: altura (para el relieve) y tono ----
const H1 = (a, b, s) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n, sm = (t) => t * t * (3 - 2 * t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), paso = (a, b, v) => sm(cl((v - a) / (b - a)));
function ruido(n, s) { const G = new Float32Array(n * n); for (let i = 0; i < n * n; i++) G[i] = H1(i % n, (i / n) | 0, s); return (u, v) => { const x = mod(u, 1) * n, y = mod(v, 1) * n, i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), i1 = (i + 1) % n, j1 = (j + 1) % n; return (G[(j % n) * n + (i % n)] * (1 - a) + G[(j % n) * n + i1] * a) * (1 - b) + (G[j1 * n + (i % n)] * (1 - a) + G[j1 * n + i1] * a) * b; }; }
function nubes(n, oct, s) { const L = []; for (let i = 0; i < oct; i++) L.push(ruido(n << i, s + i)); return (u, v) => { let a = 0.5, t = 0, w = 0; for (const f of L) { t += f(u, v) * a; w += a; a *= 0.5; } return t / w; }; }
// Piedras sueltas: distancia al centro de la más cercana, a la junta, y un número por piedra
function piedras(nx, ny, jit, s) { return (u, v) => { const x = mod(u, 1) * nx, y = mod(v, 1) * ny, i0 = Math.floor(x), j0 = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const p = mod(i, nx), q = mod(j, ny), dx = i + 0.5 + (H1(p, q, s) - 0.5) * jit - x, dy = j + 0.5 + (H1(p, q, s + 1) - 0.5) * jit - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = H1(p, q, s + 2); } else if (d < b) b = d; } return [a, b - a, id]; }; }
const DIB = {
  nada() { const f = nubes(3, 6, 3); return (u, v) => { const n = f(u, v); return [0, n * 2]; }; },
  cal() { const a = nubes(4, 5, 11), b = ruido(128, 17), c = nubes(12, 3, 21); return (u, v) => { const n = a(u, v), g = b(u, v), k = c(u, v * 0.5); return [n * 1.6 + k * 0.9 + g * 0.22, 0.93 + n * 0.1 + (g - 0.5) * 0.035 + (k - 0.5) * 0.04]; }; },
  teja() { const a = nubes(8, 4, 31), b = ruido(64, 33); return (u, v) => { const x = u * 8, i = Math.floor(x), f = x - i, y = v * 4 + (i % 2) * 0.5, j = mod(Math.floor(y), 4), r = y - Math.floor(y), id = H1(i, j, 5), cob = i % 2 === 0, w = cob ? Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) : 0.25 - 0.25 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), sol = 1 - paso(0, 0.13, r); return [w * 3.4 + (1 - r) * 0.9 - sol * 0.8, (cob ? 0.96 + w * 0.12 : 0.62) + (id - 0.5) * 0.26 + (a(u, v) - 0.5) * 0.3 - sol * 0.26 + (b(u, v) - 0.5) * 0.08]; }; },
  madera() { const a = ruido(32, 41), b = nubes(16, 3, 43); return (u, v) => { const x = u * 6, i = Math.floor(x), f = x - i, j = paso(0, 0.06, f) * paso(0, 0.06, 1 - f), g = a(u * 3, v * 0.16 + H1(i, 0, 4)) * 0.6 + b(u, v * 0.25) * 0.5; return [j * 1.6 + g * 0.6, 0.78 + j * 0.18 + (g - 0.5) * 0.34 + (H1(i, 1, 7) - 0.5) * 0.12]; }; },
  sillar() { const a = nubes(8, 5, 51), b = ruido(100, 53); return (u, v) => { const y = v * 6, j = Math.floor(y), n = 3 + (H1(j, 2, 3) > 0.5 ? 1 : 0), x = mod(u + H1(j, 0, 9), 1) * n, i = Math.floor(x), fx = (x - i) / n, fy = (y - j) / 6, d = Math.min(fx, 1 / n - fx, fy, 1 / 6 - fy), k = paso(0.002, 0.012, d), t = a(u, v); return [k * 2.2 + t * 1.5 + b(u, v) * 0.3, 0.74 + k * 0.2 + (H1(i, j, 6) - 0.5) * 0.16 + (t - 0.5) * 0.34]; }; },
  losa() { const a = nubes(8, 5, 61), b = ruido(120, 63); return (u, v) => { const y = v * 4, j = Math.floor(y), x = mod(u + (j % 2) * 0.125, 1) * 4, i = Math.floor(x), fx = (x - i) / 4, fy = (y - j) / 4, d = Math.min(fx, 0.25 - fx, fy, 0.25 - fy), k = paso(0.002, 0.01, d), t = a(u, v); return [k * 1.5 + t * 0.8 + b(u, v) * 0.25, 0.74 + k * 0.2 + (H1(i, j, 8) - 0.5) * 0.14 + (t - 0.5) * 0.24]; }; },
  hoja() { const a = piedras(17, 17, 1, 71), b = piedras(9, 9, 1, 75); return (u, v) => { const [d, , id] = a(u, v), [e] = b(u, v); return [(1 - d) * 2.6 + (1 - e) * 1.6, 0.5 + (1 - cl(d)) * 0.42 + (id - 0.5) * 0.4 + (1 - cl(e)) * 0.24]; }; },
  hierba() { const a = nubes(5, 4, 81), L = []; for (let i = 0; i < 2600; i++) L.push([H1(i, 0, 3), H1(i, 1, 3), (H1(i, 2, 3) - 0.5) * 1.3, 0.025 + H1(i, 3, 3) * 0.045, H1(i, 4, 3)]); const T = new Float32Array(S * S), Z = new Float32Array(S * S); for (const [x, y, g, l, t] of L) { const n = Math.ceil(l * S); for (let k = 0; k < n; k++) { const f = k / n, X = mod(Math.round((x + Math.sin(g) * f * l) * S), S), Y = mod(Math.round((y + Math.cos(g) * f * l) * S), S), q = Y * S + X; if (f + t * 0.4 >= Z[q]) { Z[q] = f + t * 0.4; T[q] = 0.62 + f * 0.5 + (t - 0.5) * 0.4; } } } return (u, v) => { const q = Math.min(S - 1, (v * S) | 0) * S + Math.min(S - 1, (u * S) | 0), n = a(u, v); return [Z[q] * 0.75 + n * 0.8, (T[q] || 0.72) + (n - 0.5) * 0.3]; }; },
  tierra() { const a = nubes(6, 5, 91), b = piedras(37, 37, 0.9, 93), c = ruido(128, 97); return (u, v) => { const n = a(u, v), [d, , id] = b(u, v), p = id > 0.72 ? cl(1 - d * 2.9) : 0; return [n * 1.6 + Math.sqrt(p) * 0.7 + c(u, v) * 0.35, 0.82 + n * 0.28 + (p > 0 ? (id - 0.8) * 0.9 : 0) + (c(u, v) - 0.5) * 0.12]; }; },
  empedrado() { const a = piedras(12, 12, 0.72, 101), b = nubes(16, 3, 103), g = nubes(3, 3, 105); return (u, v) => { const [d, e, id] = a(u, v), k = paso(0.04, 0.24, e), n = b(u, v); return [k * 2.6 * (1.15 - d * 0.7) + n * 0.5, 0.58 + k * 0.4 + (id - 0.5) * 0.3 * k + (n - 0.5) * 0.16 + (g(u, v) - 0.5) * 0.16]; }; },
  asfalto() { const a = ruido(128, 111), b = nubes(4, 4, 113), c = ruido(200, 117); return (u, v) => { const r = a(u, v) * 0.6 + c(u, v) * 0.4; return [r * 0.9, 0.86 + (r - 0.5) * 0.4 + (b(u, v) - 0.5) * 0.24 + 0.08]; }; },
  paseo() { const a = nubes(8, 5, 65), b = ruido(120, 67); return (u, v) => { const y = v * 6, j = Math.floor(y), x = mod(u + H1(j, 4, 9), 1) * 4, i = Math.floor(x), fx = (x - i) / 4, fy = (y - j) / 6, d = Math.min(fx, 0.25 - fx, fy, 1 / 6 - fy), k = paso(0.0015, 0.006, d), t = a(u, v); return [k * 1.1 + t * 0.7 + b(u, v) * 0.2, 0.7 + k * 0.24 + (H1(i, j, 8) - 0.5) * 0.16 + (t - 0.5) * 0.24]; }; },
  mamposteria() { const a = piedras(6, 9, 0.8, 121), b = nubes(12, 4, 123); return (u, v) => { const [d, e, id] = a(u, v), k = paso(0.05, 0.2, e), n = b(u, v); return [k * 2.4 * (1.1 - d * 0.4) + n * 1.2, 0.72 + k * 0.2 + (id - 0.5) * 0.34 * k + (n - 0.5) * 0.36]; }; },
};
let hecha = false;
// Rojo y verde, la inclinación; azul, el tono (0,5 = el color tal cual); alfa, sin usar
export function preparaDetalle(anis = 4) {
  if (hecha) return; hecha = true; const D = new Uint8Array(S * S * 4 * CAPAS.length), Hh = new Float32Array(S * S);
  CAPAS.forEach((k, c) => { const f = DIB[k](), o = c * S * S * 4; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const [h, t] = f((i + 0.5) / S, (j + 0.5) / S); Hh[j * S + i] = h; D[o + (j * S + i) * 4 + 2] = Math.round(cl(t / 2) * 255); } for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = o + (j * S + i) * 4, dx = Hh[j * S + ((i + 1) % S)] - Hh[j * S + ((i + S - 1) % S)], dy = Hh[((j + 1) % S) * S + i] - Hh[((j + S - 1) % S) * S + i]; D[q] = Math.round(cl(0.5 - dx * 0.42) * 255); D[q + 1] = Math.round(cl(0.5 - dy * 0.42) * 255); D[q + 3] = 255; } });
  const t = new THREE.DataArrayTexture(D, S, S, CAPAS.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true; uDet.value.dispose(); uDet.value = t;
}
export const detalleListo = () => hecha;

// ---- Lo que se añade a los materiales del pueblo ----
const VERT_A = '#include <common>\nvarying vec3 vPw, vNw; varying float vAlt;';
const VERT_B = `#include <begin_vertex>
	{ vec4 pw = vec4( transformed, 1.0 ); vNw = normal; vAlt = transformed.y;
	#ifdef USE_INSTANCING
		pw = instanceMatrix * pw; vNw = mat3( instanceMatrix ) * vNw;
	#endif
	vPw = ( modelMatrix * pw ).xyz; vNw = mat3( modelMatrix ) * vNw; }`;
const FRAG_A = `#include <common>
varying vec3 vPw, vNw; varying float vAlt; uniform float uPie; uniform mediump sampler2DArray uDet;
const float LADO[ ${LADO.length} ] = float[ ${LADO.length} ]( ${LADO.map((v) => (1 / v).toFixed(4)).join(', ')} );
vec3 relieve = vec3( 0.0 );
// El detalle de una capa sobre la cara: devuelve el tono y deja apuntada la inclinación. «alto» es la altura desde el suelo del edificio
float deCerca( float capa, float alto, float fuerza ) {
	vec3 n = normalize( vNw ); vec3 T = abs( n.y ) > 0.985 ? vec3( 1.0, 0.0, 0.0 ) : normalize( vec3( n.z, 0.0, - n.x ) ), B = cross( n, T ), p = vec3( vPw.x, alto, vPw.z );
	int c = int( capa + 0.5 ); vec2 q = vec2( dot( p, T ), dot( p, B ) ) * LADO[ c ]; vec4 d = texture( uDet, vec3( q, float( c ) ) );
	float lejos = 1.0 - smoothstep( 5.0, 13.0, distance( vPw, cameraPosition ) ), m = texture( uDet, vec3( q / LADO[ c ] * 0.55, 0.0 ) ).b * 2.0 - 1.0;
	relieve += ( viewMatrix * vec4( T * ( d.x - 0.5 ) + B * ( d.y - 0.5 ), 0.0 ) ).xyz * 2.2 * lejos * fuerza;
	return mix( 1.0, d.b * 2.0, 0.35 + 0.65 * lejos ) * ( 1.0 + m * 0.22 );
}`;
const FRAG_N = '#include <normal_fragment_maps>\n\tif ( uPie > 0.5 ) normal = normalize( normal + relieve );';
export function cerca(sh, cuerpo) {
  sh.uniforms.uPie = uPie; sh.uniforms.uDet = uDet;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_A).replace('#include <begin_vertex>', VERT_B);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_A).replace('#include <color_fragment>', `#include <color_fragment>\n\tif ( uPie > 0.5 ) {\n${cuerpo}\n\t}`).replace('#include <normal_fragment_maps>', FRAG_N);
}
const LIN = (h) => new THREE.Color(h).toArray().map((v) => v.toFixed(4)).join(', ');
// Edificios, árboles y mobiliario: la capa viene en el alfa del color. La cal, un poco gastada junto al suelo
export const CERCA_PUEBLO = `		float capa = floor( vCapa + 0.5 ); if ( capa > 0.5 ) { diffuseColor.rgb *= deCerca( capa, vAlt, capa == 1.0 ? 0.45 : 1.0 ); if ( capa == 1.0 ) diffuseColor.rgb *= mix( vec3( 0.86, 0.82, 0.76 ), vec3( 1.0 ), smoothstep( 0.0, 0.07, vAlt + ( texture( uDet, vec3( vPw.xz * 1.3 + vPw.y, 0.0 ) ).b - 0.5 ) * 0.09 ) ); }`;
// Suelo: donde no hay capa puesta, hierba o tierra según lo verde que sea
export const CERCA_SUELO = `		float capa = floor( vCapa + 0.5 ); if ( capa > 0.5 ) {
			vec3 liso = capa == 9.0 ? vec3( ${LIN(0xC3B493)} ) : capa == 8.0 ? vec3( ${LIN(0xD4C198)} ) : capa == 12.0 ? vec3( ${LIN(0xE3D5B8)} ) : diffuseColor.rgb; // sin el ajedrezado con el que se ven desde arriba
			diffuseColor.rgb = mix( diffuseColor.rgb, liso, 0.8 ) * deCerca( capa, vPw.y, 1.0 );
		} else {
			float v = texture( uDet, vec3( vPw.xz * 0.9, 0.0 ) ).b, h = smoothstep( -0.02, 0.05, diffuseColor.g - diffuseColor.r * 0.97 + ( v - 0.5 ) * 0.08 ); diffuseColor.rgb *= deCerca( h > 0.5 ? 7.0 : 8.0, vPw.y, 1.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.16, 1.02, 0.74 ), h * smoothstep( 0.45, 0.75, v ) * 0.7 ); }`;
// Cielo: unas nubes blandas por encima del degradado
export function cieloDeCerca(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPie = uPie; sh.uniforms.uDet = uDet; sh.uniforms.uNube = uNube; sh.uniforms.uSoplo = uSoplo;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvDir = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir; uniform float uPie, uSoplo; uniform vec4 uNube; uniform mediump sampler2DArray uDet;').replace('#include <color_fragment>', `#include <color_fragment>
	if ( uPie > 0.5 && vDir.y > 0.01 ) { vec3 d = normalize( vDir ); vec2 q = d.xz / ( d.y + 0.16 ); q.x += uSoplo;
		float a = textureLod( uDet, vec3( q * 0.11, 0.0 ), 0.0 ).b, b = textureLod( uDet, vec3( q * 0.37 + 0.3, 0.0 ), 0.0 ).b, c = textureLod( uDet, vec3( q * 1.3 - 0.2, 0.0 ), 0.0 ).b, n = a * 0.58 + b * 0.3 + c * 0.12;
		float k = smoothstep( 0.49, 0.6, n ) * smoothstep( 0.02, 0.2, d.y ); diffuseColor.rgb = mix( diffuseColor.rgb, uNube.rgb * ( 0.86 + 0.2 * smoothstep( 0.5, 0.8, b ) ), k * uNube.a ); }`);
  }; mat.customProgramCacheKey = () => 'pueblo-cielo'; return mat;
}
export const uNube = { value: new THREE.Vector4(1, 1, 1, 0.85) }, uSoplo = { value: 0 };

// ---- Hierba y flores alrededor de quien pasea ----
// donde(x, z): null, o { y, c: color del suelo } si ahí hay hierba. Se guarda lo calculado de cada mata
export function crearHierba(mat) {
  const mata = (n, alto, flor) => { const P = [], C = [], N = [], v = (x, y, z, k, col) => { P.push(x, y, z); N.push(0, 1, 0); C.push(...(col || [k, k, k * 0.92]), 1); }; for (let i = 0; i < n; i++) { const g = H1(i, 1, flor ? 9 : 5) * 6.283, r = H1(i, 2, 5) * 0.017, x = Math.cos(g * 3.1) * r, z = Math.sin(g * 3.1) * r, a = alto * (0.55 + H1(i, 3, 5) * 0.75), w = 0.0019, d = alto * (0.15 + H1(i, 4, 5) * 0.5), dx = Math.cos(g), dz = Math.sin(g), t = 0.9 + H1(i, 6, 5) * 0.3; v(x - dz * w, 0, z + dx * w, 0.72); v(x + dz * w, 0, z - dx * w, 0.72); v(x + dx * d, a, z + dz * d, t); }
    if (flor) for (let i = 0; i < 3; i++) { const x = (H1(i, 7, 5) - 0.5) * 0.03, z = (H1(i, 8, 5) - 0.5) * 0.03, y = alto * (1 + H1(i, 9, 5) * 0.4), R = 0.0052; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283, b = ((k + 1) / 6) * 6.283; v(x, y - 0.001, z, 1, [flor[0] * 0.8, flor[1] * 0.7, flor[2] * 0.7]); v(x + Math.cos(b) * R, y + 0.0015, z + Math.sin(b) * R, 1, flor); v(x + Math.cos(a) * R, y + 0.0015, z + Math.sin(a) * R, 1, flor); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return g; };
  const TIPOS = [mata(9, 0.014), mata(6, 0.022, [1.35, 0.35, 0.25]), mata(6, 0.019, [1.45, 1.4, 1.3]), mata(6, 0.02, [1.45, 1.15, 0.3])], MAX = [2600, 160, 160, 160], g = new THREE.Group(), im = TIPOS.map((q, i) => { const m = new THREE.InstancedMesh(q, mat, MAX[i]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX[i] * 3).fill(1), 3); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; });
  g.visible = false; const Q = 0.056, visto = new Map(), M = new THREE.Matrix4(); let ux = 1e9, uz = 1e9;
  return { g, olvida() { visto.clear(); ux = 1e9; }, pon(cx, cz, R, donde) {
    if (Math.hypot(cx - ux, cz - uz) < 0.1) return; ux = cx; uz = cz; if (visto.size > 40000) visto.clear(); const n = [0, 0, 0, 0], i0 = Math.floor((cx - R) / Q), i1 = Math.ceil((cx + R) / Q), k0 = Math.floor((cz - R) / Q), k1 = Math.ceil((cz + R) / Q);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const x = (i + H1(i, k, 21)) * Q, z = (k + H1(i, k, 22)) * Q, d = Math.hypot(x - cx, z - cz); if (d > R) continue; const key = i * 65536 + k; let o = visto.get(key); if (o === undefined) { const w = donde(x, z); if (w) { const r = H1(i, k, 23), cl1 = H1(i >> 4, k >> 4, 25); o = { x, z, y: w.y, c: w.c.map((v) => Math.sqrt(v)), t: r > 0.955 && cl1 > 0.35 ? 1 + (Math.floor(cl1 * 97 + (r > 0.985 ? 1 : 0)) % 3) : 0, a: r * 40, s: 0.75 + H1(i, k, 24) * 0.7 }; } else o = null; visto.set(key, o); }
      if (!o || n[o.t] >= MAX[o.t]) continue; const s = o.s * cl((R - d) / (R * 0.35)), a = Math.cos(o.a) * s, b = Math.sin(o.a) * s; M.set(a, 0, b, o.x, 0, s, 0, o.y, -b, 0, a, o.z, 0, 0, 0, 1); im[o.t].setMatrixAt(n[o.t], M); im[o.t].instanceColor.array.set(o.c, n[o.t] * 3); n[o.t]++; }
    im.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  } };
}
