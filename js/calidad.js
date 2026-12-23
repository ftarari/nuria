// Calidad de los gráficos en 3D: el pueblo, el paseo y la casa. Decide con cuánto detalle se dibuja en cada aparato.
// No se fía del modelo ni de la marca: mide lo que tarda en dibujar y, mientras se mueve la imagen, si va fluida.
// Empieza por un nivel prudente, sube cuando ve que sobra y baja en cuanto deja de ir suelto.
// Ajustes > Gráficos (js/graficos.js): en automático, o el nivel que se quiera para cada parte.
import { get, set, del } from './store.js';

// Del más ligero al mejor. Del 0 al 3 son para móviles; el 4 añade el detalle fino, y el 5 y el 6, también el acabado de la imagen:
// para ordenadores y tabletas con fuerza.
// pr: puntos por píxel, como mucho · min: como poco (dibuja más grande y reduce: bordes y texturas más limpios) · mpx: tope de millones de puntos
// hi, lo: triángulos para edificios detallados y sencillos · sm: mapa de sombras · tr: hasta dónde llegan los árboles buenos ·
// ts: de cada cuántos árboles lejanos se dibuja uno · hierba: radio de hierba al pasear · det: tamaño de las texturas de cerca ·
// fino: modelos con hojas y redondeces, y suelo suave (0 no · 1 cerca · 2 más lejos) · vivas: las sombras siguen a quien se mueve ·
// acabado: lo que se hace con la imagen ya dibujada (js/acabado.js), o null · tex: texturas de la casa · anis: nitidez en escorzo
export const NIVELES = [
  { pr: 1, min: 0, mpx: 99, hi: 25000, lo: 30000, sm: 1024, tr: 0.3, ts: 2, hierba: 0, det: 256, fino: 0, vivas: 0, acabado: null, tex: 256, anis: 4 },
  { pr: 1.25, min: 0, mpx: 99, hi: 70000, lo: 60000, sm: 1024, tr: 0.55, ts: 2, hierba: 1, det: 256, fino: 0, vivas: 0, acabado: null, tex: 256, anis: 4 },
  { pr: 1.6, min: 0, mpx: 99, hi: 130000, lo: 90000, sm: 2048, tr: 0.8, ts: 1, hierba: 1.35, det: 256, fino: 0, vivas: 0, acabado: null, tex: 512, anis: 4 },
  { pr: 2, min: 0, mpx: 99, hi: 230000, lo: 120000, sm: 2048, tr: 1, ts: 1, hierba: 1.55, det: 256, fino: 0, vivas: 0, acabado: null, tex: 512, anis: 4 },
  { pr: 2, min: 1, mpx: 4, hi: 450000, lo: 180000, sm: 2048, tr: 1.2, ts: 1, hierba: 1.9, det: 512, fino: 1, vivas: 0, acabado: null, tex: 512, anis: 8 },
  { pr: 2, min: 1, mpx: 5, hi: 700000, lo: 250000, sm: 4096, tr: 1.5, ts: 1, hierba: 2.4, det: 512, fino: 1, vivas: 1, acabado: { ao: 10, media: 1, brillo: 1 }, tex: 512, anis: 8 },
  { pr: 2, min: 1.5, mpx: 9.5, hi: 1600000, lo: 500000, sm: 4096, tr: 2.2, ts: 1, hierba: 3.4, det: 512, fino: 2, vivas: 1, acabado: { ao: 16, media: 0, brillo: 1 }, tex: 512, anis: 16 },
];
export const NOMBRES = ['Básica', 'Ligera', 'Media', 'Buena', 'Muy buena', 'Alta', 'Máxima'], MEJOR = NIVELES.length - 1;

// ---- Partes: cada una puede ir en automático o quedarse en el nivel que se elija ----
export const PARTES = [
  ['edificios', 'Edificios', 'Ventanas y tejados'],
  ['campo', 'Campo', 'Terreno, agua y árboles'],
  ['gente', 'Personajes', 'Cuántos van con detalle'],
  ['luz', 'Luz y sombras', 'Sombras, rincones y brillos'],
  ['nitidez', 'Nitidez', 'Finura de la imagen'],
  ['interior', 'Interiores', 'Tu casa por dentro'],
];
// Qué partes se ven en cada sitio
const SUYAS = { pueblo: ['edificios', 'campo', 'gente', 'luz', 'nitidez'], casa: ['interior', 'gente'] }; SUYAS.pie = SUYAS.pueblo;
// Lo que hay que dibujar en un sitio con cada parte a su nivel. niv: { edificios: 0 a 6, … }
export function mezcla(niv, lugar) {
  if (lugar === 'casa') return { ...NIVELES[niv.interior], niv };
  const E = NIVELES[niv.edificios], C = NIVELES[niv.campo], L = NIVELES[niv.luz], I = NIVELES[niv.nitidez];
  return { pr: I.pr, min: I.min, mpx: I.mpx, anis: Math.max(I.anis, E.anis), hi: E.hi, lo: E.lo, fino: E.fino, det: Math.max(E.det, C.det), tr: C.tr, ts: C.ts, hierba: C.hierba, campo: C.fino, sm: L.sm, vivas: L.vivas, acabado: L.acabado, niv };
}

// ---- Lo que elige quien juega. Es de cada aparato: no va en la copia de seguridad ----
// Se guardan solo las partes fijadas: { edificios: 5 }. Hasta la 5.0 había un único ajuste, con tres posibilidades
export function fijadas() {
  const g = get('graficos', null), r = {}; if (g === 'ligera') { for (const [k] of PARTES) r[k] = 1; return r; }
  if (g && typeof g === 'object') for (const [k] of PARTES) if (Number.isInteger(g[k]) && g[k] >= 0 && g[k] <= MEJOR) r[k] = g[k]; return r;
}
// parte: una de PARTES, o 'todo' · v: 'auto' o un nivel
export function elegir(parte, v) {
  const f = fijadas(); for (const [k] of PARTES) if (parte === 'todo' || parte === k) { if (v === 'auto') delete f[k]; else f[k] = v; } set('graficos', f);
  const g = get(CLAVE, {}) || {}; for (const k in g) g[k] = { n: g[k].n, veto: {}, medido: {} }; set(CLAVE, g); // cuesta otra cosa: se puede volver a probar todo
}
// Olvidar lo medido y empezar de cero en todos los sitios
export function remide() { del(CLAVE); }
// 'auto', el nivel si todas las partes tienen el mismo, o null si van por separado
export function general() { const f = fijadas(), v = PARTES.map(([k]) => (k in f ? f[k] : 'auto')); return v.every((x) => x === v[0]) ? v[0] : null; }
export const resumen = () => { const g = general(); return g === 'auto' ? 'Automática' : g == null ? 'Por partes' : NOMBRES[g]; };

// ---- Qué clase de aparato es: solo para saber por dónde empezar y hasta dónde llegar ----
let clase = null;
// Cómo se llama la gráfica, o '' si no lo dice
let grafica = null;
export function laGrafica() {
  if (grafica != null) return grafica; if (typeof document === 'undefined') return (grafica = '');
  try { const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), q = gl.getExtension('WEBGL_lose_context'); if (q) q.loseContext(); return (grafica = n); } catch (e) { return (grafica = ''); }
}
// ¿Dibuja el procesador, sin gráfica? (ordenadores sin controladores o con la aceleración apagada). Entonces, lo más ligero
function sinGrafica() { return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(laGrafica()); }
export function aparato() {
  if (clase) return clase; const n = typeof navigator === 'undefined' ? {} : navigator, tacto = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const lado = typeof screen === 'undefined' ? 1000 : Math.min(screen.width, screen.height), justo = (n.hardwareConcurrency || 4) <= 2 || (n.deviceMemory || 4) <= 2;
  if (sinGrafica()) return (clase = { id: 'sin', de: 0, auto: 1 });
  return (clase = tacto && lado < 600 ? { id: 'movil', de: justo ? 2 : 3, auto: 4 } : tacto ? { id: 'tableta', de: justo ? 2 : 3, auto: 5 } : { id: 'ordenador', de: justo ? 3 : 5, auto: 6 });
}

// ---- Medir ----
// Milisegundos que cuesta una imagen, esperando a que la gráfica acabe de verdad: leer un punto obliga a terminarla.
// Una gráfica que estaba parada (la de un móvil, sobre todo) va a medio gas y tarda unas cuantas imágenes en despertar: se la hace
// trabajar un momento y vale el mejor tramo de tres imágenes seguidas. corto: solo un vistazo
export function cronometra(gl, dibuja, corto = false) {
  const p = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p), T = () => performance.now(); dibuja(); fin(); // la primera sube lo que falte y no cuenta
  let t = T(); fin(); fin(); const leer = Math.min(3, (T() - t) / 2), L = [], t0 = T(); // leer: lo que cuesta el propio esperar
  let m = Infinity, bajo = 0; // m: el mejor tramo · bajo: en qué imagen se consiguió
  for (;;) {
    t = T(); dibuja(); fin(); L.push(T() - t); const n = L.length, va = T() - t0, k = Math.min(3, n); let c = 0; for (let i = n - k; i < n; i++) c += L[i] / k;
    if (n <= 3 || c < m * 0.97) { m = c; bajo = n; } else m = Math.min(m, c);
    if (va > 420 || (n >= 3 && (corto || (va > 220 && n - bajo >= 3)))) break; // mientras siga bajando, un poco más
  }
  return Math.max(0.1, m - leer);
}

// ms por imagen, quieta, para dar por bueno un nivel. Aquí se suma lo que hacen el procesador y la gráfica, que en marcha trabajan a la vez:
// con 18 o 20 todavía se llega a sesenta imágenes por segundo. Con el detalle fino un móvil se calienta, y se le pide que le sobre
const CABE = [20, 20, 20, 20, 18, 18, 18], CABE_MOVIL = [20, 20, 20, 18, 12, 12, 12];
const LENTO = [30, 30, 28, 25, 23, 21, 21]; // ms por imagen, en movimiento, a partir de los que se baja: es lo que manda de verdad
const CALMA = 600, OLVIDO = 864e5, CLAVE = 'graficosMedida'; // hasta la 5.1 era graficosNivel7, con otra forma de medir

// Uno por cada sitio (pueblo, pie, casa), porque no cuestan lo mismo. alCambiar(nivel) se llama al subir o bajar.
// Mueve solo las partes que van en automático; las fijadas se quedan donde están.
//   cuadro(s): una imagen en movimiento que ha tardado s segundos
//   quieto(listo, mide): nada se mueve. listo: ya está hecho lo que pide este nivel · mide(corto): ms por imagen
export function regulador(lugar, alCambiar, { ahora = () => performance.now(), fecha = () => Date.now(), tipo = aparato(), fijas = fijadas } = {}) {
  let n = 0, fase = 'firme', desde = 0, fijo = false, antes = 0, suma = 0, cuenta = 0, lentas = 0, ojeado = false, veto = {}, F = {}, va = 0, medido = {};
  const tope = tipo.auto, cabeEn = tipo.id === 'movil' ? CABE_MOVIL : CABE, suyas = SUYAS[lugar];
  const guarda = () => { const g = { ...get(CLAVE, {}) }; g[lugar] = { n, veto, medido }; set(CLAVE, g); del('graficosNivel'); del('graficosNivel7'); };
  const apunta = (k, ms) => { medido = { ...medido, [k]: Math.round(ms * 10) / 10 }; };
  const pon = (k, f) => { n = k; fase = f; desde = ahora(); suma = cuenta = lentas = 0; ojeado = false; alCambiar(n); };
  const vetado = (k) => { const v = veto[k]; return !!v && fecha() < v.t; };
  // Cada vez que un nivel no va bien se tarda más en volver a intentarlo: un minuto, diez, y un día
  const veta = (k) => { const c = Math.min(3, ((veto[k] && veto[k].c) || 0) + 1); veto = { ...veto, [k]: { c, t: fecha() + [6e4, 6e5, OLVIDO][c - 1] } }; };
  const R = {
    lugar, get n() { return n; }, get tope() { return tope; }, get fase() { return fase; }, get fijo() { return fijo; },
    // El nivel de cada parte, y lo que hay que dibujar con ellos
    get niv() { const r = {}; for (const [k] of PARTES) r[k] = k in F ? F[k] : R.n; return r; },
    get q() { return mezcla(R.niv, lugar); },
    get ahorra() { return suyas.every((k) => F[k] <= 1); },     // todo en lo más ligero, a propósito: parado, se dibuja menos veces
    get fuerza() { return suyas.some((k) => F[k] > tope); },    // se le pide más de lo que se pondría solo
    get medido() { return medido; }, get cabe() { return cabeEn; }, get midiendo() { return fase === 'prueba' && !fijo; }, // lo que costó cada nivel, hasta cuánto se le admite, y si está en ello
    get va() { return va; },                                    // imágenes por segundo la última vez que se movió, o 0
    get porque() { return !suyas.some((k) => !(k in F)) ? 'fijo' : n >= MEJOR ? 'mejor' : fijo ? 'ritmo' : vetado(n + 1) ? 'justo' : n >= tope ? 'tope' : 'sube'; },
    // Al entrar, o al cambiar el ajuste
    empieza() {
      F = fijas(); const g = (get(CLAVE, {}) || {})[lugar]; veto = (g && g.veto) || {}; medido = (g && g.medido) || {}; ojeado = false; antes = suma = cuenta = lentas = va = 0; desde = ahora();
      n = Math.max(0, Math.min(tope, g && Number.isInteger(g.n) ? g.n : tipo.de)); fase = g ? 'firme' : 'prueba'; fijo = suyas.every((k) => k in F); if (fijo) n = Math.max(...suyas.map((k) => F[k])); return n;
    },
    cuadro(s) {
      desde = ahora(); if (s > 0.25) { if (++lentas < 4) return; s = 0.25; } else lentas = 0; suma += s; // un parón suelto no cuenta; varios seguidos, sí
      if (++cuenta < (lentas ? 8 : 50)) return;
      const ms = (suma / cuenta) * 1000; suma = cuenta = 0; va = 1000 / ms; if (fijo) return;
      // Si al bajar no mejora, no es cosa del detalle (por ejemplo, el aparato limita las imágenes para ahorrar): se vuelve y ya no se toca
      if (antes && ms > antes * 0.9) { fijo = true; antes = 0; veto = { ...veto }; delete veto[n + 1]; pon(n + 1, 'firme'); guarda(); return; }
      if (ms > LENTO[n] && n > 0) { antes = ms; veta(n); pon(n - 1, 'firme'); guarda(); } else antes = 0;
    },
    quieto(listo, mide) {
      if (fijo) return; const t = ahora(), cabe = cabeEn[n], baja = (ms) => { veta(n); pon(Math.max(0, n - (ms > cabe * 3 ? 2 : 1)), ms > cabe * 1.6 ? 'prueba' : 'firme'); guarda(); };
      // Un vistazo antes de tener todo el detalle: si ya va ahogado, no hay que esperar a que esté
      if (!listo && fase === 'prueba' && !ojeado && t - desde > 150) { ojeado = true; const ms = mide(true); if (ms > cabe * 2.5 && n > 0) { apunta(n, ms); baja(ms); return; } }
      if (!listo) { desde = Math.max(desde, t - CALMA + 200); return; } if (t - desde < (fase === 'prueba' ? 250 : CALMA)) return;
      if (fase === 'prueba') {
        const ms = mide(false); apunta(n, ms); if (ms <= cabe || n === 0) { fase = 'firme'; desde = t; guarda(); return; }
        baja(ms); return;
      }
      if (n < tope && !vetado(n + 1)) { antes = 0; pon(n + 1, 'prueba'); }
    },
  };
  R.empieza(); return R;
}
// Lo mismo que cuenta un regulador, según lo último que se guardó: para Ajustes, donde no hay nada dibujándose. null si aún no se ha entrado
export function ultimo(lugar) { const g = (get(CLAVE, {}) || {})[lugar], F = fijadas(); return (g && Number.isInteger(g.n)) || SUYAS[lugar].every((k) => k in F) ? regulador(lugar, () => {}) : null; }

// ---- Por si se elige más de lo que el aparato aguanta ----
// Si la página se cae nada más entrar, al volver se pone todo en automático. Si no, no habría forma de salir de ahí
let ensayo = 0;
export function seCayo() { if (!get('graficosEnsayo', 0)) return false; del('graficosEnsayo'); if (general() === 'auto') return false; elegir('todo', 'auto'); return true; }
export function ensaya(reg) { clearTimeout(ensayo); if (!reg.fuerza) { del('graficosEnsayo'); return; } set('graficosEnsayo', 1); ensayo = setTimeout(() => del('graficosEnsayo'), 12000); }
export function ensayado() { clearTimeout(ensayo); del('graficosEnsayo'); }
if (typeof addEventListener === 'function') addEventListener('pagehide', ensayado);

// Puntos por píxel con los que conviene dibujar un lienzo de w × h
export function puntos(q, w, h, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1) { return Math.max(Math.min(dpr, 1), Math.min(Math.max(Math.min(dpr, q.pr), q.min), Math.sqrt((q.mpx * 1e6) / Math.max(1, w * h)))); }
