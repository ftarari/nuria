// Calidad de los gráficos en 3D: el pueblo, el paseo y la casa. Decide con cuánto detalle se dibuja en cada aparato.
// No se fía del modelo ni de la marca: mide lo que tarda en dibujar y, mientras se mueve la imagen, si va fluida.
// Empieza por un nivel prudente, sube cuando ve que sobra y baja en cuanto deja de ir suelto.
// Ajustes > Gráficos: «Automática», «Alta» (lo mejor que dé el aparato) o «Ligera» (gasta menos batería).
import { get, set } from './store.js';

// Del más ligero al mejor. Del 0 al 3 son para móviles; el 4 y el 5, para ordenadores y tabletas con fuerza.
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
  { pr: 2, min: 1, mpx: 5, hi: 700000, lo: 250000, sm: 4096, tr: 1.5, ts: 1, hierba: 2.4, det: 512, fino: 1, vivas: 1, acabado: { ao: 10, media: 1, brillo: 1 }, tex: 512, anis: 8 },
  { pr: 2, min: 1.5, mpx: 9.5, hi: 1600000, lo: 500000, sm: 4096, tr: 2.2, ts: 1, hierba: 3.4, det: 512, fino: 2, vivas: 1, acabado: { ao: 16, media: 0, brillo: 1 }, tex: 512, anis: 16 },
];
export const NOMBRES = ['Básica', 'Ligera', 'Media', 'Buena', 'Alta', 'Máxima'];
const LIGERA = 1;

// ---- Lo que elige quien juega. Es de cada aparato: no va en la copia de seguridad ----
export const OPCIONES = [
  ['auto', 'Automática', 'NurIA mide lo que da de sí este aparato y elige sola. Es la recomendada.'],
  ['alta', 'Alta', 'La mejor imagen que admita este aparato, aunque se mueva algo menos suelta y gaste más batería.'],
  ['ligera', 'Ligera', 'Imagen más sencilla, para gastar menos batería o si algo va a tirones.'],
];
export const preferencia = () => { const p = get('graficos', 'auto'); return OPCIONES.some(([k]) => k === p) ? p : 'auto'; };
export const elegir = (p) => { if (p !== preferencia()) { set('graficos', p); set('graficosNivel', {}); } };

// ---- Qué clase de aparato es: solo para saber por dónde empezar y hasta dónde llegar ----
let clase = null;
// ¿Dibuja el procesador, sin gráfica? (ordenadores sin controladores o con la aceleración apagada). Entonces, lo más ligero
function sinGrafica() {
  if (typeof document === 'undefined') return false;
  try { const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), q = gl.getExtension('WEBGL_lose_context'); if (q) q.loseContext(); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n); } catch (e) { return false; }
}
export function aparato() {
  if (clase) return clase; const n = typeof navigator === 'undefined' ? {} : navigator, tacto = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const lado = typeof screen === 'undefined' ? 1000 : Math.min(screen.width, screen.height), justo = (n.hardwareConcurrency || 4) <= 2 || (n.deviceMemory || 4) <= 2;
  if (sinGrafica()) return (clase = { id: 'sin', de: 0, auto: 1, alta: 3 });
  return (clase = tacto && lado < 600 ? { id: 'movil', de: justo ? 2 : 3, auto: 3, alta: 4 } : tacto ? { id: 'tableta', de: justo ? 2 : 3, auto: 4, alta: 5 } : { id: 'ordenador', de: justo ? 3 : 4, auto: 5, alta: 5 });
}

// ---- Medir ----
// Milisegundos que cuesta una imagen, esperando a que la gráfica acabe de verdad: leer un punto obliga a terminarla
export function cronometra(gl, dibuja, veces = 3) {
  const p = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); dibuja(); fin(); // la primera sube lo que falte y no cuenta
  const t = performance.now(); for (let i = 1; ; i++) { dibuja(); fin(); const ms = performance.now() - t; if (i >= veces || ms > 80) return ms / i; }
}

const CABE = [16, 16, 16, 15, 12, 12];            // ms por imagen, quieta, para dar por bueno un nivel: deja sitio para lo que cuesta moverse
const LENTO = { auto: [30, 30, 30, 30, 21, 21], alta: [40, 40, 40, 40, 34, 34], ligera: [36, 36, 36, 36, 36, 36] }; // ms por imagen, en movimiento, a partir de los que se baja
const CALMA = 600, OLVIDO = 7 * 864e5;

// Uno por cada sitio (pueblo, pie, casa), porque no cuestan lo mismo. alCambiar(nivel) se llama al subir o bajar.
//   cuadro(s): una imagen en movimiento que ha tardado s segundos
//   quieto(listo, mide): nada se mueve. listo: ya está hecho lo que pide este nivel · mide(): ms por imagen
export function regulador(lugar, alCambiar, { ahora = () => performance.now(), fecha = () => Date.now(), tipo = aparato(), prefiere = preferencia } = {}) {
  let n = 0, tope = 0, fase = 'firme', desde = 0, fijo = false, antes = 0, suma = 0, cuenta = 0, lentas = 0, ojeado = false, veto = {}, pref = 'auto';
  const guarda = () => { const g = { ...get('graficosNivel', {}) }; g[lugar] = { n, veto }; set('graficosNivel', g); };
  const pon = (k, f) => { n = k; fase = f; desde = ahora(); suma = cuenta = lentas = 0; ojeado = false; alCambiar(n); };
  const vetado = (k) => { const v = veto[k]; return !!v && fecha() < v.t; };
  // Cada vez que un nivel no va bien se tarda más en volver a intentarlo: un minuto, diez, y una semana
  const veta = (k) => { const c = Math.min(3, ((veto[k] && veto[k].c) || 0) + 1); veto = { ...veto, [k]: { c, t: fecha() + [6e4, 6e5, OLVIDO][c - 1] } }; };
  const R = {
    get n() { return n; }, get tope() { return tope; }, get fase() { return fase; }, get fijo() { return fijo; }, get pref() { return pref; },
    // Al entrar, o al cambiar el ajuste
    empieza() {
      pref = prefiere(); const g = (get('graficosNivel', {}) || {})[lugar]; veto = (g && g.veto) || {}; fijo = ojeado = false; antes = suma = cuenta = lentas = 0; desde = ahora();
      tope = pref === 'ligera' ? LIGERA : tipo[pref]; const de = pref === 'ligera' ? LIGERA : pref === 'alta' ? tope : tipo.de;
      n = Math.max(0, Math.min(tope, g && Number.isInteger(g.n) ? g.n : de)); fase = g ? 'firme' : 'prueba'; return n;
    },
    cuadro(s) {
      if (fase === 'prueba') fase = 'firme'; desde = ahora(); if (fijo) return; if (s > 0.25) { if (++lentas < 4) return; s = 0.25; } else lentas = 0; suma += s; // un parón suelto no cuenta; varios seguidos, sí
      if (++cuenta < (lentas ? 8 : 50)) return;
      const ms = (suma / cuenta) * 1000; suma = cuenta = 0;
      // Si al bajar no mejora, no es cosa del detalle (por ejemplo, el aparato limita las imágenes para ahorrar): se vuelve y ya no se toca
      if (antes && ms > antes * 0.9) { fijo = true; antes = 0; veto = { ...veto }; delete veto[n + 1]; pon(n + 1, 'firme'); guarda(); return; }
      if (ms > LENTO[pref][n] && n > 0) { antes = ms; veta(n); pon(n - 1, 'firme'); guarda(); } else antes = 0;
    },
    quieto(listo, mide) {
      const t = ahora(), cabe = CABE[n] * (pref === 'alta' ? 1.9 : 1), baja = (ms) => { veta(n); pon(Math.max(0, n - (ms > cabe * 3 ? 2 : 1)), ms > cabe * 1.6 ? 'prueba' : 'firme'); guarda(); };
      // Un vistazo antes de tener todo el detalle: si ya va ahogado, no hay que esperar a que esté
      if (!listo && fase === 'prueba' && !ojeado && t - desde > 150) { ojeado = true; const ms = mide(); if (ms > cabe * 1.6 && n > 0) { baja(ms); return; } }
      if (!listo) { desde = Math.max(desde, t - CALMA + 200); return; } if (t - desde < (fase === 'prueba' ? 250 : CALMA)) return;
      if (fase === 'prueba') {
        const ms = mide(); if (ms <= cabe || n === 0) { fase = 'firme'; desde = t; guarda(); return; }
        baja(ms); return;
      }
      if (!fijo && n < tope && !vetado(n + 1)) { antes = 0; pon(n + 1, 'prueba'); }
    },
  };
  R.empieza(); return R;
}

// Puntos por píxel con los que conviene dibujar un lienzo de w × h
export function puntos(q, w, h, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1) { return Math.max(Math.min(dpr, 1), Math.min(Math.max(Math.min(dpr, q.pr), q.min), Math.sqrt((q.mpx * 1e6) / Math.max(1, w * h)))); }

// Lo que se cuenta en Ajustes: cómo se está viendo ahora
export function estado() {
  const g = get('graficosNivel', {}) || {}, v = ['pueblo', 'pie', 'casa'].map((k) => g[k] && g[k].n).filter((x) => Number.isInteger(x)); if (!v.length) return '';
  return NOMBRES[Math.max(...v)];
}
