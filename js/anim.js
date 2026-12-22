// Movimiento de las piezas. Todo lo de aquí es solo visual: las partidas ya están en su estado final
// cuando empieza una animación, así que nunca hay que esperar a que termine para seguir jugando.
// El nivel lo pone Ajustes → Personalizar → Movimiento (ver tema.js):
//   «poco»  no se mueve nada · «normal» las piezas se deslizan · «vivo» además rebotes, chispas y confeti
// Se usan translate / rotate / scale por separado para no pisar el transform que tenga cada pieza.
import { settings } from './store.js';

const root = document.documentElement;
const mov = () => root.dataset.mov || 'normal';
export const still = () => mov() === 'poco' || document.visibilityState === 'hidden';
export const lively = () => mov() === 'vivo';

const EASE = 'cubic-bezier(.22,.8,.26,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)', FALL = 'cubic-bezier(.45,.05,.75,.6)';
const ease = () => (lively() ? SPRING : EASE);
const px = (n) => n.toFixed(1) + 'px';
const arr = (x) => (x == null ? [] : x.nodeType ? [x] : [...x]);
// Cuánto está ampliado con los dedos el tablero que contiene a e (zoom.js): dentro de él, los píxeles valen k veces más
const zoomOf = (e) => { const z = e.closest && e.closest('.zoomer.on'); return z ? +z.dataset.k || 1 : 1; };
const rectOf = (x) => (x && x.getBoundingClientRect ? x.getBoundingClientRect() : x);

// Animación suelta. Devuelve una promesa que siempre se cumple (al momento si no hay movimiento)
export function anim(el, frames, opts = {}) {
  if (!el || still() || !el.animate) return Promise.resolve();
  try {
    const a = el.animate(frames, { duration: 260, easing: EASE, fill: 'backwards', ...opts });
    return a.finished.catch(() => {});
  } catch (e) { return Promise.resolve(); }
}

// ---- Capa para las piezas que vuelan por encima de todo ----
let layer = null;
function fx() {
  if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.id = 'fx'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer); }
  return layer;
}
export function clearFx() { if (layer) layer.innerHTML = ''; }
// Copia de una pieza con su aspecto ya calculado, para que se vea igual fuera de su sitio
const LOOK = ['background', 'backgroundImage', 'backgroundSize', 'backgroundPosition', 'color', 'border', 'borderRadius', 'boxShadow', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textAlign', 'textTransform', 'display', 'alignItems', 'justifyContent', 'flexDirection', 'gap', 'padding', 'position', 'inset', 'width', 'height', 'transform', 'opacity', 'fill', 'stroke', 'strokeWidth', 'clipPath', 'objectFit', 'overflow', 'whiteSpace', 'gridTemplateColumns', 'gridTemplateRows', 'placeItems'];
function look(from, to) {
  const cs = getComputedStyle(from);
  for (const k of LOOK) to.style[k] = cs[k];
  const a = from.children, b = to.children;
  for (let i = 0; i < a.length && i < b.length; i++) if (!(a[i] instanceof SVGElement) || a[i].tagName === 'svg') look(a[i], b[i]);
}
export function ghost(el, rect = rectOf(el)) {
  const g = el.cloneNode(true);
  g.removeAttribute('id'); g.classList.remove('used', 'gone', 'hide');
  look(el, g);
  Object.assign(g.style, { position: 'fixed', inset: 'auto', left: px(rect.left), top: px(rect.top), width: px(rect.width), height: px(rect.height), margin: 0, visibility: 'visible', opacity: 1, pointerEvents: 'none', boxSizing: 'border-box', transition: 'none', animation: 'none' });
  fx().append(g);
  return g;
}
// Lleva una copia de «el» hasta «to» (elemento o rectángulo) y la quita al llegar
export function ghostFly(el, to, { ms = 320, delay = 0, fade = false, scale = null, spin = 0, arc = 0, from = null } = {}) {
  if (!el || !to || still()) return Promise.resolve();
  const a = from || rectOf(el), b = rectOf(to);
  if (!a.width || !b.width) return Promise.resolve();
  const g = ghost(el, a);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const sc = scale == null ? b.width / a.width : scale;
  const mid = { translate: `${px(dx * .5)} ${px(dy * .5 - arc)}`, scale: (1 + sc) / 2 * (arc ? 1.12 : 1), rotate: spin / 2 + 'deg', opacity: 1 };
  const fr = [{ translate: '0px 0px', scale: 1, rotate: '0deg', opacity: 1 }, ...(arc ? [mid] : []), { translate: `${px(dx)} ${px(dy)}`, scale: sc, rotate: spin + 'deg', opacity: fade ? 0 : 1 }];
  return anim(g, fr, { duration: ms, delay, fill: 'both', easing: arc ? 'ease-in-out' : EASE }).then(() => g.remove());
}

// La pieza ya está en su sitio: llega desde donde estaba (rectángulo o elemento)
export function flyIn(el, from, { ms = 300, delay = 0, arc = 0, spin = 0, size = true } = {}) {
  if (!el || !from || still()) return Promise.resolve();
  const a = rectOf(from), b = rectOf(el);
  if (!a.width || !b.width) return Promise.resolve();
  const q = zoomOf(el), dx = (a.left + a.width / 2 - (b.left + b.width / 2)) / q, dy = (a.top + a.height / 2 - (b.top + b.height / 2)) / q;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(a.width - b.width) < 2) return Promise.resolve();
  const sc = size ? a.width / b.width : 1;
  if (lively() && !arc) arc = Math.min(26, Math.hypot(dx, dy) * .12);
  const z = { zIndex: 5 };
  const fr = [{ translate: `${px(dx)} ${px(dy)}`, scale: sc, rotate: spin + 'deg', ...z }];
  if (arc) fr.push({ translate: `${px(dx * .42)} ${px(dy * .42 - arc)}`, scale: (1 + sc) / 2 * 1.06, rotate: spin * .4 + 'deg', offset: .5, ...z });
  fr.push({ translate: '0px 0px', scale: 1, rotate: '0deg', ...z });
  return anim(el, fr, { duration: ms, delay, easing: arc ? 'cubic-bezier(.3,.6,.35,1)' : EASE });
}

// Deslizar lo que cambie de sitio. «els» son las piezas (o una función que las devuelve);
// si se vuelven a dibujar, se reconocen por data-k y las nuevas aparecen con un saltito.
export function flip(els, change, { ms = 300, step = 0, enter = true, size = false } = {}) {
  if (still()) { change(); return Promise.resolve(); }
  const list = () => arr(typeof els === 'function' ? els() : els);
  const key = (e) => e.dataset && e.dataset.k != null ? e.dataset.k : e;
  const old = new Map(list().map((e) => [key(e), rectOf(e)]));
  change();
  const ps = []; let i = 0;
  for (const e of list()) {
    if (!e.isConnected) continue;
    const a = old.get(key(e)), b = rectOf(e);
    if (!b.width) continue;
    if (!a || !a.width) { if (enter) ps.push(pop(e, { from: .6 })); continue; }
    const q = zoomOf(e), dx = (a.left - b.left) / q, dy = (a.top - b.top) / q, sc = size ? a.width / b.width : 1;
    if (Math.abs(dx) < .8 && Math.abs(dy) < .8 && Math.abs(sc - 1) < .02) continue;
    const fr = size ? [{ translate: `${px(dx)} ${px(dy)}`, scale: sc, transformOrigin: '0 0' }, { translate: '0px 0px', scale: 1, transformOrigin: '0 0' }] : [{ translate: `${px(dx)} ${px(dy)}` }, { translate: '0px 0px' }];
    ps.push(anim(e, fr, { duration: ms, delay: step * i++, easing: ease() }));
  }
  return Promise.all(ps);
}

// Reparto: las piezas entran una detrás de otra. from: 'abajo' | 'arriba' | 'mazo' (desde un punto) | 'crece'
export function deal(els, { step = 28, ms = 300, from = 'abajo', deck = null, max = 520, delay = 0 } = {}) {
  const l = arr(els).filter((e) => e && e.nodeType);
  if (!l.length || still()) return Promise.resolve();
  const st = Math.min(step, max / l.length);
  const d = deck ? rectOf(deck) : null;
  return Promise.all(l.map((e, i) => {
    let a;
    if (d) { const b = rectOf(e); a = { translate: `${px(d.left + d.width / 2 - b.left - b.width / 2)} ${px(d.top + d.height / 2 - b.top - b.height / 2)}`, scale: .7, rotate: '-12deg', opacity: 0 }; }
    else a = from === 'crece' ? { scale: .3, opacity: 0 } : { translate: '0px ' + (from === 'arriba' ? '-22px' : '18px'), scale: .92, opacity: 0 };
    return anim(e, [a, { opacity: 1, offset: .55 }, { translate: '0px 0px', scale: 1, rotate: '0deg', opacity: 1 }], { duration: ms, delay: delay + i * st, easing: ease() });
  }));
}

// Pequeños gestos
export const pop = (el, { from = null, to = 1.14, ms = 240, delay = 0 } = {}) => anim(el, from != null ? [{ scale: from, opacity: .2 }, { scale: 1, opacity: 1 }] : [{ scale: 1 }, { scale: lively() ? to + .08 : to, offset: .4 }, { scale: 1 }], { duration: ms, delay, easing: from != null ? ease() : 'ease-out' });
export const wiggle = (el, amp = 6) => anim(el, [0, -1, 1, -.7, .5, 0].map((k) => ({ translate: px(k * amp) + ' 0px' })), { duration: 330, easing: 'ease-in-out' });
// Ola: un saltito por pieza, en orden
export const wave = (els, { step = 55, up = 9, ms = 380, delay = 0 } = {}) => { const l = arr(els); const st = Math.min(step, 700 / Math.max(1, l.length)); return Promise.all(l.map((e, i) => anim(e, [{ translate: '0px 0px' }, { translate: '0px ' + px(-up * (lively() ? 1.5 : 1)), offset: .4 }, { translate: '0px 0px' }], { duration: ms, delay: delay + i * st, easing: 'ease-in-out' }))); };
// Caída con un rebote corto al llegar (h: píxeles que cae)
export const fall = (el, h, { delay = 0 } = {}) => {
  if (!(h > 0)) return Promise.resolve();
  const ms = 130 + Math.sqrt(h) * 17;
  return anim(el, [{ translate: '0px ' + px(-h), easing: FALL }, { translate: '0px 0px', offset: .78, easing: 'ease-out' }, { translate: '0px ' + px(-Math.min(lively() ? 9 : 4, h * .12)), offset: .89, easing: 'ease-in' }, { translate: '0px 0px' }], { duration: ms, delay, easing: 'linear' });
};
// Desaparecer: la pieza se quita ya del tablero y se va una copia suya
export function vanish(el, { ms = 260, delay = 0, scale = .2, spin = 0, up = 0 } = {}) {
  if (!el || still()) return Promise.resolve();
  const r = rectOf(el); if (!r.width) return Promise.resolve();
  const g = ghost(el, r);
  return anim(g, [{ scale: 1, opacity: 1 }, { scale: lively() ? 1.18 : 1.06, opacity: 1, offset: .3 }, { translate: '0px ' + px(-up), scale, rotate: spin + 'deg', opacity: 0 }], { duration: ms, delay, fill: 'both', easing: 'ease-in' }).then(() => g.remove());
}
// Volteo de una carta: «change» le cambia la cara a mitad de giro
export function turn(el, change, { ms = 300 } = {}) {
  if (!el || still()) { change(); return Promise.resolve(); }
  change();
  return anim(el, [{ transform: 'perspective(600px) rotateY(88deg)' }, { transform: 'perspective(600px) rotateY(0deg)' }], { duration: ms * .6, easing: 'cubic-bezier(.2,.7,.3,1.15)' });
}
// Mensaje corto que sube y se borra (puntos, por ejemplo)
export function floatText(el, text) {
  if (!el || still()) return;
  const r = rectOf(el), t = document.createElement('b');
  t.className = 'fx-txt'; t.textContent = text;
  Object.assign(t.style, { left: px(r.left + r.width / 2), top: px(r.top + r.height / 2) });
  fx().append(t);
  anim(t, [{ translate: '-50% -20%', scale: .6, opacity: 0 }, { translate: '-50% -70%', scale: 1.1, opacity: 1, offset: .25 }, { translate: '-50% -110%', scale: 1, opacity: 1, offset: .7 }, { translate: '-50% -170%', scale: .95, opacity: 0 }], { duration: 1100, fill: 'both', easing: 'ease-out' }).then(() => t.remove());
}

// Nota que sale de una tecla o de una campana y sube
const NOTAS = ['<path d="M9 18V5l9-2v12"/><ellipse cx="6.4" cy="18" rx="2.8" ry="2.2"/><ellipse cx="15.4" cy="15" rx="2.8" ry="2.2"/>', '<path d="M11 18V3.5c.6 2.6 5 3 5 7"/><ellipse cx="8.3" cy="18" rx="2.9" ry="2.3"/>'];
export function noteUp(el, color = 'var(--plum)') {
  if (!el || still()) return;
  const r = rectOf(el); if (!r.width) return;
  const s = document.createElement('span'), side = Math.random() < .5 ? -1 : 1, up = lively() ? 74 : 44;
  s.className = 'fx-nota'; s.style.color = color;
  s.innerHTML = `<svg viewBox="0 0 24 24">${NOTAS[Math.random() < .5 ? 0 : 1]}</svg>`;
  Object.assign(s.style, { left: px(r.left + r.width / 2), top: px(r.top + Math.min(r.height * .3, 40)) });
  fx().append(s);
  anim(s, [{ translate: '-50% 0px', scale: .5, opacity: 0 }, { translate: `calc(-50% + ${side * 8}px) ${px(-up * .4)}`, scale: 1, opacity: 1, rotate: side * 10 + 'deg', offset: .35 }, { translate: `calc(-50% + ${side * -6}px) ${px(-up)}`, scale: .9, opacity: 0, rotate: side * -8 + 'deg' }], { duration: lively() ? 900 : 700, fill: 'both', easing: 'ease-out' }).then(() => s.remove());
}
// Onda que se abre desde el centro de una pieza, como en el agua
export function ripple(el, color = 'var(--gold-fill)') {
  if (!el || still()) return;
  const r = rectOf(el); if (!r.width) return;
  const o = document.createElement('i'), d = Math.min(r.width, r.height);
  o.className = 'fx-onda';
  Object.assign(o.style, { left: px(r.left + r.width / 2 - d / 2), top: px(r.top + r.height / 2 - d / 2), width: px(d), height: px(d), borderColor: color });
  fx().append(o);
  anim(o, [{ scale: .45, opacity: .8 }, { scale: lively() ? 1.5 : 1.2, opacity: 0 }], { duration: 520, fill: 'both', easing: 'cubic-bezier(.2,.7,.4,1)' }).then(() => o.remove());
}

// ---- Celebraciones ----
const cssVar = (v) => getComputedStyle(root).getPropertyValue(v).trim();
const palette = () => ['--gold2', '--fill', '--gold-fill', '--heat1', '--plum'].map(cssVar).filter(Boolean);
function bit(x, y, w, h, color, round) {
  const i = document.createElement('i');
  i.className = 'fx-bit';
  Object.assign(i.style, { left: px(x), top: px(y), width: px(w), height: px(h), background: color, borderRadius: round ? '50%' : '1.5px' });
  fx().append(i); return i;
}
// Chispas alrededor de una pieza (solo con «Mucho» movimiento)
export function burst(el, { n = 12, spread = 46, delay = 0 } = {}) {
  if (!el || still() || !lively()) return;
  const r = rectOf(el); if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, cols = palette(), d = Math.max(spread, r.width * .7);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * .5, q = d * (.7 + Math.random() * .5), s = 4 + Math.random() * 4;
    const i = bit(cx - s / 2, cy - s / 2, s, s, cols[k % cols.length], k % 3);
    anim(i, [{ translate: '0px 0px', scale: .4, opacity: 0 }, { translate: `${px(Math.cos(a) * q * .75)} ${px(Math.sin(a) * q * .75)}`, scale: 1.1, opacity: 1, offset: .45 }, { translate: `${px(Math.cos(a) * q)} ${px(Math.sin(a) * q + 10)}`, scale: .2, opacity: 0 }], { duration: 560 + Math.random() * 180, delay, fill: 'both', easing: 'ease-out' }).then(() => i.remove());
  }
}
// Confeti al terminar algo importante (solo con «Mucho» movimiento)
export function confetti(n = 46) {
  if (still() || !lively()) return;
  const W = innerWidth, H = innerHeight, cols = palette();
  for (let k = 0; k < n; k++) {
    const i = bit(Math.random() * W, -14, 6 + Math.random() * 5, 8 + Math.random() * 7, cols[k % cols.length], k % 4 === 0);
    const x = (Math.random() - .5) * 130, rot = 300 + Math.random() * 600;
    anim(i, [{ translate: '0px 0px', rotate: '0deg', opacity: 1 }, { opacity: 1, offset: .8 }, { translate: `${px(x)} ${px(H * (.75 + Math.random() * .3))}`, rotate: rot + 'deg', opacity: 0 }], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 420, fill: 'both', easing: 'cubic-bezier(.3,.3,.6,1)' }).then(() => i.remove());
  }
}
// Monedas ganadas: caen una a una junto al texto del premio
export function coinRain(el, n) {
  const c = el && el.querySelector('svg');
  if (!c || still()) return;
  for (let k = 0; k < Math.min(n, 5); k++) {
    const g = k ? c.cloneNode(true) : c;
    if (k) { c.after(g); g.style.marginLeft = '-10px'; }
    anim(g, [{ translate: '0px -26px', opacity: 0, rotate: '-60deg' }, { translate: '0px 0px', opacity: 1, rotate: '0deg', offset: .6 }, { translate: '0px -5px', offset: .78 }, { translate: '0px 0px' }], { duration: 480, delay: 220 + k * 110 });
  }
}
// Cifra que sube hasta su valor
export function countUp(el, to, { ms = 650, format = String } = {}) {
  if (!el) return;
  if (still() || !(to > 0)) { el.textContent = format(to); return; }
  const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = format(Math.round(to * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = format(to); };
  requestAnimationFrame(step);
}

// ---- Entrada de los retos ----
// Grupos de piezas que entran en cascada al empezar un reto o al cambiar de fase
const GROUPS = '.opts,.pool,.olist,.memgrid,.grid,.cards,.simon,.fichas,.match>.col';
export function enter(node) {
  if (still() || !node || node.nodeType !== 1) return;
  const boxes = node.matches(GROUPS) ? [node] : [...node.querySelectorAll(GROUPS)];
  let delay = 60;
  for (const b of boxes) { deal(b.children, { delay }); delay += 90; }
}
// Vigila los cambios de fase (memorizar → responder) para que lo nuevo no aparezca de golpe
export function watchPhases(stage) {
  if (typeof MutationObserver !== 'function') return () => {};
  const mo = new MutationObserver((ms) => {
    if (still()) return;
    const added = new Set();
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.isConnected && (m.target === stage || m.target.classList.contains('phase')) && !n.classList.contains('memo-actions')) added.add(n);
    let i = 0;
    for (const n of added) { if (n.matches(GROUPS) || n.querySelector(GROUPS)) enter(n); else if (i < 4) anim(n, [{ opacity: 0, translate: '0px 8px' }, { opacity: 1, translate: '0px 0px' }], { duration: 260, delay: 40 * i++ }); }
  });
  mo.observe(stage, { childList: true, subtree: true });
  return () => mo.disconnect();
}

// ---- Vibración y golpecito de las fichas (los dos, apagados de fábrica) ----
export const canBuzz = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;
export function buzz(ms = 10) { try { navigator.vibrate(ms); } catch (e) {} }
let AC = null, idle = 0;
export function click() {
  try {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    if (!AC) AC = new K({ latencyHint: 'interactive' });
    if (AC.state !== 'running') AC.resume();
    const t = AC.currentTime + .004, f = 1 + (Math.random() - .5) * .1;
    const out = AC.createGain(); out.gain.value = .22; out.connect(AC.destination);
    for (const [hz, g, d] of [[1150, .5, .028], [2300, .28, .014], [430, .4, .045]]) {
      const o = AC.createOscillator(), a = AC.createGain();
      o.frequency.value = hz * f;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .0015); a.gain.exponentialRampToValueAtTime(.0001, t + d * 3);
      o.connect(a); a.connect(out); o.start(t); o.stop(t + d * 3 + .01);
    }
    clearTimeout(idle); idle = setTimeout(() => { if (AC && AC.state === 'running') AC.suspend().catch(() => {}); }, 8000);
  } catch (e) {}
}
// Al colocar una pieza: golpecito y vibración, si están activados
export function touch() {
  const s = settings();
  if (s.clicks && s.sound !== false) click();
  if (s.haptic) buzz(12);
}

// Línea que une piezas de un tablero (letras vecinas, sopa…). El tablero debe tener position:relative.
const NS = 'http://www.w3.org/2000/svg';
export function trail(host, cls = '') {
  const s = document.createElementNS(NS, 'svg'), l = document.createElementNS(NS, 'polyline');
  s.setAttribute('class', 'trail ' + cls); s.setAttribute('aria-hidden', 'true'); s.append(l); host.append(s);
  return {
    svg: s,
    // els: piezas (o puntos [x, y]) por los que pasa; w: grosor en píxeles
    set(els, w = 10) {
      const pts = arr(els).map((e) => Array.isArray(e) ? e : [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2]);
      if (pts.length === 1) pts.push([pts[0][0] + .01, pts[0][1]]);
      l.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
      l.setAttribute('stroke-width', w);
    },
    clear() { l.setAttribute('points', ''); },
  };
}
