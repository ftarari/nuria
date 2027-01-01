// Juegos con imágenes. Aquí está el cuadro deslizante; las diferencias y colorear por números tienen su archivo.
import { h, tap, bgImage, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar, setLab } from '../botones.js';
import { pick, sample, clamp } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import diferencias from './diferencias.js';
import colorear from './colorear.js';
import { still, wave, wiggle, burst } from '../anim.js';
import { elegida } from '../mio.js';


const pickImg = (C, theme, recent, n = 3) => { if (elegida()) return [C.byId(elegida())]; let pool = C.img(theme); const f = pool.filter((x) => !recent.has(x.id)); if (f.length >= n) pool = f; return sample(pool, n); };

// ======================================================================
// Cuadro deslizante
// ======================================================================
// n: piezas por lado · m: movimientos con los que se ha desordenado · u: piezas que llevan su número
export const NIV_DESLIZANTE = escalera({ n: 3, m: 12, u: 8 }, `
  m+2 u-2 m+2 u-2 m+2             u-2 m+2 u-2 m+2 m+2          m+2 m+2 m+2 m+2 m+2           m+2 m+2 m+2 m+2 m+4            m+4 m+4 n=4,m=24,u=15 m+4 u-3
  m+4 u-3 m+4 u-3 m+4             u-3 m+4 u-3 m+4 m+4          m+4 m+4 m+4 m+4 m+4           m+4 m+4 m+4 m+4 m+4            m+5 m+5 m+5 m+5`);
const deslizante = {
  id: 'deslizante', fam: 'coord', name: 'Cuadro deslizante', themed: true, needsImages: true, mio: 1, cabe: 23,
  gen({ lv, theme, C, recent }) {
    const its = pickImg(C, theme, recent, 1);
    if (!its.length) return null;
    const { n, m, u } = peldano(lv, NIV_DESLIZANTE);
    const N = n * n;
    let st = [...Array(N).keys()], empty = N - 1, last = -1;
    const nb = (p) => { const r = Math.floor(p / n), c = p % n; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b); };
    for (let i = 0; i < m || st.every((v, k) => v === k); i++) { const q = pick(nb(empty).filter((x) => x !== last)); [st[empty], st[q]] = [st[q], st[empty]]; last = empty; empty = q; }
    return { id: its[0].id, n, state: st, m, nums: sample([...Array(N - 1).keys()], u), items: [its[0].id] };
  },
  mount(el, s, done, { C }) {
    const it = C.byId(s.id);
    const { n } = s;
    rules(el, 'Ordena el cuadro', 'Toca una pieza junto al hueco para moverla.');
    const board = h('div', { class: 'slide', style: { '--n': n } });
    const peek = h('div', { class: 'peek' }); bgImage(peek, it);
    board.append(peek);
    let st = s.state.slice(), moves = 0, ended = false;
    const N = n * n;
    const tiles = [];
    for (let v = 0; v < N - 1; v++) {
      const t = h('button', { class: 'stile', type: 'button', style: { width: 100 / n + '%', height: 100 / n + '%', backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${((v % n) / (n - 1)) * 100}% ${(Math.floor(v / n) / (n - 1)) * 100}%` } }, s.nums.includes(v) ? h('i', {}, String(v + 1)) : null);
      bgImage(t, it);
      t.style.backgroundSize = `${n * 100}% ${n * 100}%`;
      tap(t, () => move(v), 60);
      tiles[v] = t; board.append(t);
    }
    const place = () => st.forEach((v, p) => { if (v < N - 1) { tiles[v].style.left = (p % n) * (100 / n) + '%'; tiles[v].style.top = Math.floor(p / n) * (100 / n) + '%'; } });
    // Al empezar, el cuadro se ve ordenado un momento y las piezas se deslizan a su sitio
    const scatter = () => {
      if (still()) { place(); return; }
      tiles.forEach((t, v) => { t.style.transition = 'none'; t.style.left = (v % n) * (100 / n) + '%'; t.style.top = Math.floor(v / n) * (100 / n) + '%'; });
      setTimeout(() => { tiles.forEach((t) => { t.style.transition = 'left .6s cubic-bezier(.4,0,.2,1),top .6s cubic-bezier(.4,0,.2,1)'; }); place(); setTimeout(() => tiles.forEach((t) => { t.style.transition = ''; }), 620); }, 350);
    };
    function move(v) {
      if (ended) return;
      const p = st.indexOf(v), e = st.indexOf(N - 1);
      const adj = (Math.abs(p - e) === 1 && Math.floor(p / n) === Math.floor(e / n)) || Math.abs(p - e) === n;
      if (!adj) { wiggle(tiles[v], 4); return; }
      [st[p], st[e]] = [st[e], st[p]]; moves++; place();
      if (st.every((x, k) => x === k)) { ended = true; zoom.reset(); board.classList.add('solved'); wave(st.filter((x) => x < N - 1).map((x) => tiles[x]), { step: 45, up: 7, delay: 180 }); burst(board, { n: 24, spread: 140, delay: 180 }); setTimeout(() => done({ score: moves <= s.m * 2 ? 1 : Math.max(0.6, (s.m * 2) / moves), text: `¡Cuadro ordenado en ${moves} movimientos!`, item: it }), 900); }
    }
    // Proporción del tablero según la imagen
    const probe = new Image(); probe.referrerPolicy = 'no-referrer';
    const zoom = zoomable(board), fbox = fit(zoom, 1, 220, 480);
    probe.onload = () => { const ar = clamp(probe.naturalWidth / probe.naturalHeight, 0.7, 1.4); board.style.aspectRatio = String(ar); fbox.style.setProperty('--ar', String(ar)); };
    probe.src = it.img;
    const peekBtn = gbtn('Ver el cuadro', () => { peek.classList.toggle('on'); setLab(peekBtn, peek.classList.contains('on') ? 'Ocultar el cuadro' : 'Ver el cuadro'); }, 'ghost', 'ver');
    el.append(fbox, gbar(peekBtn, terminar(() => { if (ended) return; ended = true; const ok = st.filter((x, k) => x === k).length; done({ score: 0.55 * ok / N, text: 'Así era el cuadro.', item: it }); })));
    scatter();
  },
};

export default [diferencias, deslizante, colorear];
