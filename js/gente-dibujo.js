// Cómo se dibujan los personajes: un solo material para piel, telas, pelo y ojos, con las láminas en dos bloques de texturas.
import * as THREE from './lib/three.min.js';
import { CAPAS, capaDe } from './gente-fichas.js';

const LADO = 1024, MEDIO = 512;
// ---------------- Láminas ----------------
const lienzo = (w, h) => { const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return c.getContext('2d', { willReadFrequently: true }); };
async function pixeles(url, w, h) { const r = await fetch(url); if (!r.ok) throw new Error('Falta ' + url); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), g = lienzo(w, h); g.drawImage(b, 0, 0, w, h); b.close(); return g.getImageData(0, 0, w, h).data; }

// Un bloque para las pieles y otro para telas y pelo: así todos los personajes se dibujan con el mismo material.
// reducir: 1 = tamaño completo · 2 = la mitad de lado, para los aparatos justos
export function crearLaminas(base, { piel: rp = 1, tela: rt = 1, finas = 4 } = {}) {
  const A = LADO / rp, B = MEDIO / rt, bloque = (l, n, srgb) => { const t = new THREE.DataArrayTexture(new Uint8Array(l * l * 4 * n), l, l, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = finas; t.needsUpdate = true; return t; };
  const piel = bloque(A, 6, true), tela = bloque(B, CAPAS, false); let cambia = () => {};
  // En «tela»: 0 = máscaras de la cara, 1 = gris liso. R, G: relieve · B: claro y oscuro · A: qué parte se tiñe (u opacidad del pelo)
  tela.image.data.fill(128, 0, B * B * 8); for (let i = B * B * 4; i < B * B * 8; i += 4) { tela.image.data[i + 2] = 150; tela.image.data[i + 3] = 255; }
  const pone = (t, capa, d) => { t.image.data.set(d, capa * d.length); if (t.subida) t.addLayerUpdate(capa); t.needsUpdate = true; cambia(); }; // solo se sube la lámina nueva
  piel.onUpdate = tela.onUpdate = (t) => { t.subida = true; };
  const cuatro = (g, n) => { const o = new Uint8ClampedArray(n * n * 4), w = n * 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (y * w + x) * 4, b = a + n * 4, c = ((y + n) * w + x) * 4, d = c + n * 4; o[i] = g[a]; o[i + 1] = g[b]; o[i + 2] = g[c]; o[i + 3] = g[d]; } return o; };
  const dos = (g, n) => { // pelo: claro | opacidad; el relieve sale del propio dibujo
    const o = new Uint8ClampedArray(n * n * 4), w = n * 2, L = (x, y) => g[(Math.min(n - 1, Math.max(0, y)) * w + Math.min(n - 1, Math.max(0, x))) * 4];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; o[i] = 128 - (L(x + 1, y) - L(x - 1, y)) * 0.6; o[i + 1] = 128 + (L(x, y + 1) - L(x, y - 1)) * 0.6; o[i + 2] = L(x, y); o[i + 3] = g[(y * w + x + n) * 4]; } return o;
  };
  const cola = new Map(), una = (k, f) => { if (!cola.has(k)) cola.set(k, f().catch((e) => { cola.delete(k); throw e; })); return cola.get(k); };
  const hoja = (n) => una(n, async () => { const pelo = n.startsWith('pelo_') || n === 'varios' || n === 'encaje', g = await pixeles(`${base}${n}.webp`, B * 2, pelo ? B : B * 2); pone(tela, capaDe(n), pelo ? dos(g, B) : cuatro(g, B)); });
  return {
    piel, tela, set alCambiar(f) { cambia = f; },
    // Trae lo que necesita un personaje: su piel, las máscaras de la cara, la ropa y el pelo
    trae: (g) => Promise.all([una('piel' + g.piel, async () => { pone(piel, g.piel, await pixeles(`${base}piel${g.piel}.webp`, A, A)); }), una('mascaras', async () => { pone(tela, 0, cuatro(await pixeles(base + 'mascaras.webp', B * 2, B * 2), B)); }), ...g.hojas.map(hoja)]),
    // Al usarlas con otro lienzo hay que volver a subirlas enteras
    entera() { for (const t of [piel, tela]) { t.subida = false; t.clearLayerUpdates(); t.needsUpdate = true; } },
    // Suelta la memoria de la gráfica. Lo leído se guarda, por si se vuelve pronto
    duerme() { piel.dispose(); tela.dispose(); this.entera(); },
    dispose() { piel.dispose(); tela.dispose(); },
  };
}

// ---------------- Material ----------------
const VERT_P = /* glsl */`
attribute vec4 capa; attribute vec4 tinte; attribute vec4 tinte2; attribute vec2 dibujo; attribute vec4 cierra; attribute vec2 lam;
uniform highp sampler2D boneTexture2;
varying vec2 vLam; varying vec2 vDib; varying vec3 vT1; varying vec3 vT2; varying float vCuero; flat varying vec4 vCapa; varying vec3 vPosM;
vec3 aLineal( vec3 c ) { return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ); }`;
const FRAG_P = /* glsl */`
uniform highp sampler2DArray tPiel; uniform highp sampler2DArray tTela; uniform vec3 uPieLuz;
varying vec2 vLam; varying vec2 vDib; varying vec3 vT1; varying vec3 vT2; varying float vCuero; flat varying vec4 vCapa; varying vec3 vPosM;
float gBrillo, gPelo, gPiel, gTela; vec2 gRel; float gOclu;
float raya( float x, float a ) { float d = abs( fract( x ) - 0.5 ) * 2.0, w = fwidth( x ) * 2.0; return smoothstep( a - w, a + w, d ) * ( 1.0 - smoothstep( 0.35, 1.0, w ) ) + a * 0.0; }
float azar( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// Las telas ricas de los reyes y del clero, bordadas en oro. Las cenefas van por la altura a la que están en el cuerpo (vPosM), no por el dibujo de la prenda
float rombo( vec2 q, float r, float z ) { return 1.0 - smoothstep( r - z, r + z, abs( q.x ) + abs( q.y ) ); }
float brocado( vec2 p, float w ) { // malla de rombos con una palmeta en cada uno
	vec2 q = p * vec2( 8.0, 5.6 ), d = vec2( q.x + q.y, q.x - q.y ), f = fract( d ) - 0.5, e = 0.5 - abs( f ); float z = w * 11.0, li = min( e.x, e.y ), m = max( 1.0 - smoothstep( 0.035 - z * 0.4, 0.035 + z, li ), ( 1.0 - smoothstep( 0.0, 0.025 + z, abs( li - 0.085 ) ) ) * 0.6 );
	vec2 c = vec2( f.x + f.y, f.x - f.y ) * 0.5; float r = length( c * vec2( 1.25, 1.0 ) ), t = atan( c.x, c.y ), pe = 0.07 + 0.15 * abs( cos( t * 2.0 ) ); m = max( m, ( 1.0 - smoothstep( pe - z * 0.6, pe + z * 0.6, r ) ) * smoothstep( 0.02, 0.03 + z * 0.5, abs( r - 0.065 ) ) ); return mix( m, 0.34, clamp( z * 1.3 - 0.2, 0.0, 1.0 ) ); }
float cenefa( float y, float x, float w ) { // y: de 0 a 1 a lo ancho de la cenefa; x, a lo largo, en metros
	float z = w * 14.0, d = min( y, 1.0 - y ); if ( d < 0.0 ) return 0.0; float g = 1.0 - smoothstep( 0.13, 0.15 + z, d ), v = smoothstep( 0.2, 0.22 + z, d ); vec2 q = vec2( fract( x * 15.0 ) - 0.5, ( y - 0.5 ) * 0.9 ); return max( g, v * ( 1.0 - max( rombo( q, 0.4, z ) * ( 1.0 - rombo( q, 0.27, z ) ), rombo( q, 0.13, z ) ) ) ); }
vec3 gala( vec3 a, vec3 b, float n, vec2 p ) {
	float w = max( fwidth( p.x ), fwidth( p.y ) ), y = vPosM.y, x = vPosM.x, k;
	if ( n < 15.5 ) k = max( brocado( p, w ) * 0.8 * step( 0.2, y ), cenefa( ( y - 0.04 ) / 0.15, atan( x, vPosM.z ) * 0.3, w ) ); // brocado, con su cenefa abajo
	else if ( n < 16.5 ) { k = max( cenefa( ( x + 0.07 ) / 0.14, y, w ), 0.0 ); k = max( k, ( 1.0 - smoothstep( 0.0, 0.004 + w, abs( length( vec2( x, ( y - 1.0 ) * 0.9 ) ) - 0.5 ) - 0.008 ) ) ); k = max( k, brocado( p, w ) * 0.32 * step( 0.075, abs( x ) ) ); } // la casulla: la tira del medio
	else { k = cenefa( ( y - 0.05 ) / 0.13, atan( x, vPosM.z ) * 0.3, w ); k = max( k, brocado( p * 0.8, w ) * 0.55 * step( 0.18, y ) ); }
	return mix( a, b * ( 0.86 + 0.14 * sin( p.y * 900.0 ) * ( 1.0 - clamp( w * 300.0, 0.0, 1.0 ) ) ), k );
}
vec3 estampa( vec3 a, vec3 b, float n, vec2 p ) { // p en metros
	if ( n < 0.5 ) return a;
	if ( n > 14.5 ) return gala( a, b, n, p );
	if ( n > 13.5 ) { if ( vPosM.y < 0.6 ) discard; return a; } // el calzón, cortado por encima de la rodilla
	if ( n > 12.5 ) { float x = vPosM.x * 9.0, d = abs( fract( x ) - 0.5 ) * 2.0, z = fwidth( x ) * 2.0; return mix( mix( a, b, smoothstep( 0.5 - z, 0.5 + z, d ) ), ( a + b ) * 0.5, clamp( z - 0.4, 0.0, 1.0 ) ); } // las bandas verdes y blancas, de cinco centímetros y medio
	if ( n > 11.5 ) { float s = vPosM.z > 0.0 ? 1.0 : -1.0, d = abs( ( vPosM.y - 1.2 ) * 0.74 - vPosM.x * s * 0.67 ), z = fwidth( vPosM.y ); return mix( b, a, max( smoothstep( 0.052 - z, 0.052 + z, d ), step( 0.205, abs( vPosM.x ) ) ) ); } // la banda cruzada de una camiseta de fútbol
	float w = max( fwidth( p.x ), fwidth( p.y ) ), lejos;
	if ( n < 1.5 ) { float d = abs( fract( p.x * 9.0 ) - 0.5 ) * 2.0, z = w * 18.0; return mix( mix( a, b, smoothstep( 0.5 - z, 0.5 + z, d ) ), ( a + b ) * 0.5, clamp( z, 0.0, 1.0 ) ); } // rayas anchas
	if ( n < 2.5 ) { float d = abs( fract( p.x * 60.0 ) - 0.5 ) * 2.0, z = w * 120.0; return mix( mix( a, b, smoothstep( 0.62 - z, 0.62 + z, d ) ), mix( a, b, 0.38 ), clamp( z * 0.8, 0.0, 1.0 ) ); } // mil rayas
	if ( n < 3.5 ) { vec2 d = abs( fract( p * 34.0 ) - 0.5 ) * 2.0; float z = w * 68.0; vec2 s = smoothstep( vec2( 0.5 - z ), vec2( 0.5 + z ), d ); return mix( mix( a, b, ( s.x + s.y ) * 0.5 ), ( a + b ) * 0.5, clamp( z, 0.0, 1.0 ) ); } // vichy
	if ( n < 4.5 ) { vec2 q = p * 26.0; q.x += mod( floor( q.y ), 2.0 ) * 0.5; float d = length( fract( q ) - 0.5 ), z = w * 26.0; return mix( mix( b, a, smoothstep( 0.24 - z, 0.24 + z, d ) ), mix( a, b, 0.18 ), clamp( z * 1.4, 0.0, 1.0 ) ); } // lunares
	if ( n < 5.5 ) { // florecitas
		vec2 q = p * 22.0, c = floor( q ), f = fract( q ) - 0.5; float h = azar( c ), an = h * 6.28, z = w * 22.0; f -= ( vec2( azar( c + 3.1 ), azar( c + 7.7 ) ) - 0.5 ) * 0.42; float r = length( f ), t = atan( f.y, f.x ) + an, pe = 0.09 + 0.16 * sqrt( abs( cos( t * 2.5 ) ) ); vec3 col = h < 0.6 ? b : mix( b, vec3( 0.9, 0.78, 0.45 ), 0.6 );
		vec3 o = mix( a, col, ( 1.0 - smoothstep( pe - z, pe + z, r ) ) * step( 0.22, h ) ); o = mix( o, vec3( 0.95, 0.85, 0.5 ), ( 1.0 - smoothstep( 0.05 - z, 0.05 + z, r ) ) * step( 0.22, h ) ); return mix( o, mix( a, b, 0.16 ), clamp( z * 1.3, 0.0, 1.0 ) ); }
	if ( n < 7.5 ) { vec2 q = p * 11.0, d = abs( fract( q ) - 0.5 ) * 2.0; float z = w * 22.0; vec2 s = smoothstep( vec2( 0.55 - z ), vec2( 0.55 + z ), d ), l = 1.0 - smoothstep( vec2( 0.05 ), vec2( 0.05 + z + 0.02 ), abs( d - 0.25 ) ); return mix( mix( a, b, ( s.x + s.y ) * 0.42 ) * ( 1.0 - 0.0 * l.x ), mix( a, b, 0.45 ), clamp( z, 0.0, 1.0 ) ) + ( l.x + l.y ) * 0.06 * ( 1.0 - clamp( z, 0.0, 1.0 ) ); } // cuadros de lana
	if ( n < 8.5 ) { vec2 q = p * 11.0; q.x += mod( floor( q.y ), 2.0 ) * 0.5; float d = length( fract( q ) - 0.5 ), z = w * 11.0; return mix( mix( b, a, smoothstep( 0.29 - z, 0.29 + z, d ) ), mix( a, b, 0.26 ), clamp( z * 1.4, 0.0, 1.0 ) ); } // lunares grandes
	if ( n < 9.5 ) { // flores grandes, con sus hojas
		vec2 q = p * 8.0; q.x += mod( floor( q.y ), 2.0 ) * 0.5; vec2 c = floor( q ), f = fract( q ) - 0.5; float h = azar( c ), z = w * 8.0; f -= ( vec2( azar( c + 3.1 ), azar( c + 7.7 ) ) - 0.5 ) * 0.2; float r = length( f ), t = atan( f.y, f.x ) + h * 6.28, pe = 0.15 + 0.2 * sqrt( abs( cos( t * 2.5 ) ) ), ho = 0.43 * pow( abs( cos( t * 1.5 + 0.8 ) ), 3.0 );
		vec3 o = mix( a, mix( a, vec3( 0.1, 0.19, 0.06 ), 0.8 ), 1.0 - smoothstep( ho - z, ho + z, r ) ), col = b * ( 0.55 + 0.45 * smoothstep( 0.05, 0.3, r ) ); o = mix( o, col, 1.0 - smoothstep( pe - z, pe + z, r ) ); o = mix( o, vec3( 0.75, 0.52, 0.12 ), 1.0 - smoothstep( 0.055 - z, 0.055 + z, r ) ); return mix( o, mix( a, b, 0.34 ), clamp( z * 1.3, 0.0, 1.0 ) ); }
	if ( n < 10.5 ) { // pata de gallo: la sarga de siempre, con los hilos de cuatro en cuatro
		vec2 q = p * 34.0, f = step( 0.5, fract( q ) ); float s = step( 0.5, fract( ( q.x + q.y ) * 2.0 ) ), z = w * 68.0; return mix( mix( a, b, mix( f.x, f.y, s ) ), mix( a, b, 0.5 ), clamp( z * 0.9, 0.0, 1.0 ) ); }
	vec2 q = p * 24.0, c = floor( q ), f = fract( q ); float m = 9.0, z = w * 24.0, h = 0.0; vec2 v = vec2( 0.0 ); // leopardo: anillos partidos
	for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) { vec2 g = vec2( float( x ), float( y ) ), e = f - g - 0.5 - ( vec2( azar( c + g ), azar( c + g + 5.3 ) ) - 0.5 ) * 0.4; float k = dot( e, e ); if ( k < m ) { m = k; v = e; h = azar( c + g + 2.7 ); } }
	m = sqrt( m ) * ( 1.0 + 0.16 * sin( atan( v.y, v.x ) * 2.0 + h * 20.0 ) ); float t = atan( v.y, v.x ) + h * 6.28, r = 0.36 + 0.05 * sin( t * 3.0 + h * 9.0 ), an = smoothstep( 0.2 - z, 0.2 + z, m + 0.03 * sin( t * 4.0 ) ) * ( 1.0 - smoothstep( r - z, r + z, m ) ) * smoothstep( -0.96, -0.84, sin( t * 2.0 ) ) * smoothstep( -0.97, -0.9, sin( t + 1.0 ) );
	return mix( mix( mix( a, a * vec3( 0.68, 0.5, 0.36 ), 1.0 - smoothstep( 0.2 - z, 0.2 + z, m ) ), b, an ), mix( a, b, 0.36 ), clamp( z * 1.2, 0.0, 1.0 ) );
}`;
const FRAG_COLOR = /* glsl */`
	vec4 lp = texture( tPiel, vec3( vLam, vCapa.x ) ), lt; gPiel = gPelo = gTela = 0.0; gRel = vec2( 0.0 ); gOclu = 1.0;
	if ( vCapa.y < 0.5 ) { // piel
		lt = texture( tTela, vec3( vec2( vLam.x * 1.6, vLam.y ), 0.0 ) ) * step( vLam.x, 0.622 );
		vec3 c = lp.rgb * vT1; float lu = dot( lp.rgb, vec3( 0.3, 0.59, 0.11 ) );
		c = mix( c, vT2 * ( 0.35 + lu * 1.3 ), lt.b * 0.82 * vCuero );
		c = mix( c, vT2 * 0.55 + c * 0.25, lt.r * vCapa.z / 255.0 );
		c = mix( c, vec3( 0.45, 0.07, 0.07 ) * ( 0.55 + lu * 1.5 ), lt.g * vCapa.w / 255.0 );
		c = mix( c, c * vec3( 1.12, 0.78, 0.74 ), lt.a * 0.45 );
		diffuseColor.rgb = c; gPiel = 1.0 - lt.b * 0.8 * vCuero; gBrillo = mix( 0.62, 0.42, lt.g );
	} else if ( vCapa.y < 1.5 ) { // tela
		lt = texture( tTela, vec3( vLam, vCapa.x ) ); vec3 c = estampa( vT1, vT2, vCapa.z, vDib ), s = vCapa.z > 0.5 ? vT1 : vT2; float som = lt.b * 1.7;
		c = lt.a > 0.72 ? c : ( lt.a > 0.3 ? s : vec3( 0.82, 0.8, 0.76 ) ); diffuseColor.rgb = c * som * som; gRel = lt.rg * 2.0 - 1.0; gTela = 1.0; gBrillo = 1.0 - vCapa.w / 255.0 * 0.85;
	} else if ( vCapa.y < 2.5 ) { // pelo
		lt = texture( tTela, vec3( vLam, vCapa.x ) ); float a = lt.a; if ( vDib.x > 0.001 ) a = 0.42 + ( a - vDib.x ) * 1.4; // pelo por capas: cada una deja ver sólo los pelos que llegan a su altura
		#ifdef ALPHA_TO_COVERAGE
			a = clamp( ( a - 0.42 ) / max( fwidth( a ), 0.0001 ) + 0.5, 0.0, 1.0 ); if ( a <= 0.0 ) discard; diffuseColor.a = a;
		#else
			if ( a < 0.42 ) discard;
		#endif
		float l = lt.b * 2.2; diffuseColor.rgb = vT1 * ( 0.28 + 0.72 * l * l ); gRel = ( lt.rg * 2.0 - 1.0 ) * 0.7; gPelo = l; gBrillo = 0.62;
	} else if ( vCapa.y > 4.5 ) { // encaje y flecos: el tul deja pasar parte de la luz
		lt = texture( tTela, vec3( vLam, vCapa.x ) );
		#ifdef ALPHA_TO_COVERAGE
			if ( lt.a < 0.1 ) discard; diffuseColor.a = lt.a;
		#else
			if ( lt.a < 0.18 + 0.5 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;
		#endif
		diffuseColor.rgb = vT1 * lt.b * 2.4; gRel = lt.rg * 2.0 - 1.0; gBrillo = 0.7;
	} else if ( vCapa.y > 3.5 ) { // cejas: se funden con la piel
		lt = texture( tTela, vec3( vLam, vCapa.x ) ); 
		#ifdef ALPHA_TO_COVERAGE
			if ( lt.a < 0.06 ) discard; diffuseColor.a = lt.a * 0.95;
		#else
			if ( lt.a < 0.4 ) discard;
		#endif
		diffuseColor.rgb = vT1; gPiel = 0.6; gBrillo = 0.7;
	} else { diffuseColor.rgb = lp.rgb * mix( 0.62, 1.12, smoothstep( 0.05, 0.6, dot( lp.rgb, vec3( 0.333 ) ) ) ); gBrillo = 0.16; }`;
const FRAG_NORMAL = /* glsl */`
	if ( dot( gRel, gRel ) > 0.0001 ) {
		vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vLam ), s1 = dFdy( vLam ); vec3 q1p = cross( q1, normal ), q0p = cross( normal, q0 ), T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y; float de = max( dot( T, T ), dot( Bt, Bt ) ), es = de == 0.0 ? 0.0 : inversesqrt( de );
		normal = normalize( normal + ( T * gRel.x - Bt * gRel.y ) * es * 1.15 );
	}`;
const FRAG_LUZ = /* glsl */`
	if ( vCapa.y > 2.5 && vCapa.y < 3.5 ) { vec3 r = reflect( - normalize( vViewPosition ), normal ), v = normalize( ( viewMatrix * vec4( 0.25, 0.75, 0.0, 0.0 ) ).xyz + vec3( 0.0, 0.0, 0.75 ) ); reflectedLight.directSpecular += vec3( 0.75, 0.78, 0.8 ) * smoothstep( 0.955, 0.985, dot( r, v ) ); } // el brillo de la mirada
	#if NUM_DIR_LIGHTS > 0
	{ vec3 ld = directionalLights[ 0 ].direction, lc = directionalLights[ 0 ].color; float nl = dot( normal, ld ); vec3 vd = normalize( vViewPosition );
		if ( gPiel > 0.0 ) { float en = clamp( ( nl + 0.45 ) / 1.45, 0.0, 1.0 ) - clamp( nl, 0.0, 1.0 ); reflectedLight.directDiffuse += diffuseColor.rgb * lc * vec3( 0.7, 0.3, 0.2 ) * en * 0.3 * gPiel; }
		if ( gTela > 0.0 ) reflectedLight.indirectDiffuse += diffuseColor.rgb * pow( 1.0 - clamp( dot( normal, vd ), 0.0, 1.0 ), 3.0 ) * 0.25;
		if ( gPelo > 0.0 ) { vec3 up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), t = normalize( cross( normal, cross( up, normal ) ) ), hv = normalize( ld + vd ); float th = dot( normalize( t + normal * ( gPelo - 1.0 ) * 0.35 ), hv ), sp = pow( sqrt( max( 0.0, 1.0 - th * th ) ), 60.0 ) * smoothstep( -0.2, 0.4, nl ); reflectedLight.directSpecular += lc * ( diffuseColor.rgb * 0.7 + 0.03 ) * sp * 0.5; }
	}
	#endif`;

// casa: { pre, luces, uni }, las lámparas de la casa (casa3d.js), que no son luces de three
export function crearMaterial(lam, { fino = true, suave = false, casa = null } = {}) {
  const M = fino ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial, m = new M({ color: 0xFFFFFF, side: THREE.DoubleSide }); if (fino) { m.roughness = 1; m.metalness = 0; }
  // Con bordes suaves (alphaToCoverage) la opacidad no debe quedarse en el lienzo: 1 = tapado del todo
  if (suave) { m.alphaToCoverage = true; m.blending = 5; m.blendEquation = 100; m.blendSrc = 201; m.blendDst = 200; m.blendSrcAlpha = 201; m.blendDstAlpha = 205; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tPiel = { value: lam.piel }; sh.uniforms.tTela = { value: lam.tela };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VERT_P).replace('uniform highp sampler2D boneTexture2;', '')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLam = lam; vDib = dibujo * 4.0; vPosM = position; vT1 = aLineal( tinte.rgb ); vT2 = aLineal( tinte2.rgb ); vCuero = tinte2.a; vCapa = capa;\n\t#ifdef USE_SKINNING\n\t\ttransformed += cierra.xyz * 0.021167 * texelFetch( boneTexture, ivec2( 0, 11 ), 0 ).x;\n\t#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + FRAG_P).replace('#include <map_fragment>', FRAG_COLOR).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + FRAG_NORMAL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + FRAG_LUZ);
    if (fino) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '\tfloat roughnessFactor = gBrillo;');
    if (casa) {
      Object.assign(sh.uniforms, casa.uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosW;').replace('#include <project_vertex>', '#include <project_vertex>\n\tvPosW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosW;' + casa.pre).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + casa.luces);
    }
  };
  m.customProgramCacheKey = () => 'gente' + (fino ? 1 : 0) + (casa ? casa.clave || 'c' : ''); return m;
}

// ---------------- Malla ----------------
// g: lo que devuelve viste(). Los tres niveles comparten los vértices
export function crearFigura(g, mat) {
  const G = g.lod.map(() => new THREE.BufferGeometry()), at = (a, n, norm) => new THREE.BufferAttribute(a, n, norm), A = { position: at(g.pos, 3), normal: at(g.nor, 4, true), lam: at(g.uv, 2, true), skinIndex: at(g.si, 4), skinWeight: at(g.sw, 4, true), capa: at(g.capa, 4), tinte: at(g.c1, 4, true), tinte2: at(g.c2, 4, true), dibujo: at(g.dib, 2, true), cierra: at(g.par, 4, true) };
  const bola = new THREE.Sphere(new THREE.Vector3(0, g.alto / 2, 0), g.alto * 0.75);
  G.forEach((q, k) => { for (const n in A) q.setAttribute(n, A[n]); q.setIndex(at(g.lod[k], 1)); q.boundingSphere = bola; });
  const D = new Float32Array(12 * 12 * 4), t = new THREE.DataTexture(D, 12, 12, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  const m = new THREE.SkinnedMesh(G[0], mat); m.bindMode = 'detached'; m.skeleton = { bones: [], boneMatrices: D, boneTexture: t, frame: -1, update() {}, dispose() {}, computeBoneTexture() { return this; } }; m.boundingSphere = bola;
  return {
    malla: m, geos: G, nivel(k) { if (m.geometry !== G[k]) m.geometry = G[k]; },
    // matrices de los huesos y cuánto se cierran los ojos (0..1)
    mueve(mm, ojos) { D.set(mm); D[11 * 12 * 4] = ojos || 0; t.needsUpdate = true; },
    dispose() { G.forEach((q) => q.dispose()); t.dispose(); },
  };
}
