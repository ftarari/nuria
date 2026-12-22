// Juegos con imágenes: las diferencias, cuadro deslizante y colorear por números.
import { h, tap, img, toast, bgImage, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { pick, sample, shuffle, tier, rnd, clamp } from '../util.js';
import { still, anim, pop, wave, wiggle, burst } from '../anim.js';

const gbar = (...btns) => h('div', { class: 'gbar' }, ...btns.filter(Boolean));
const gbtn = (label, fn, cls = 'ghost') => { const b = h('button', { class: 'btn small ' + cls, type: 'button' }, label); tap(b, fn); return b; };

// Carga una imagen probando la miniatura y luego el original
function loadImage(item, cors = false, ms = 9000) {
  return new Promise((resolve, reject) => {
    const urls = [item.img, item.orig].filter(Boolean);
    let k = 0, done = false;
    const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('tiempo')); } }, ms);
    const tryNext = () => {
      if (k >= urls.length) { if (!done) { done = true; clearTimeout(timer); reject(new Error('sin imagen')); } return; }
      const im = new Image();
      if (cors) im.crossOrigin = 'anonymous';
      im.referrerPolicy = 'no-referrer';
      im.onload = () => { if (!done) { done = true; clearTimeout(timer); resolve(im); } };
      im.onerror = () => { k++; tryNext(); };
      im.src = urls[k];
    };
    tryNext();
  });
}
// Dibuja la imagen recortada para cubrir el lienzo
function drawCover(ctx, im, W, H) {
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
  const w = im.naturalWidth * s, hh = im.naturalHeight * s;
  ctx.drawImage(im, (W - w) / 2, (H - hh) / 2, w, hh);
}
// Escena de respaldo (si la imagen no se puede cargar): formas sobrias
function drawScene(ctx, W, H, seed) {
  const R = (() => { let x = seed; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); })();
  ctx.fillStyle = '#F4EFE3'; ctx.fillRect(0, 0, W, H);
  const cols = ['#0B5D3B', '#1F3A68', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86'];
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = cols[Math.floor(R() * cols.length)];
    const x = R() * W, y = R() * H, s = 12 + R() * 34;
    ctx.beginPath();
    if (R() < 0.5) ctx.arc(x, y, s / 2, 0, Math.PI * 2); else ctx.rect(x - s / 2, y - s / 2, s, s);
    ctx.fill();
  }
}
const pickImg = (C, theme, recent, n = 3) => { let pool = C.img(theme); const f = pool.filter((x) => !recent.has(x.id)); if (f.length >= n) pool = f; return sample(pool, n); };

// ======================================================================
// Las diferencias
// ======================================================================
const KINDS = ['mirror', 'clone', 'blur', 'tint', 'light'];
const TINTS = ['#C0392B', '#1F4E9C', '#1E7B45', '#C8641B', '#7A3E8F'];
const diferencias = {
  id: 'diferencias', fam: 'mem', name: 'Las diferencias', themed: true, needsImages: true, game: true,
  gen({ lv, theme, C, recent }) {
    const its = pickImg(C, theme, recent, 3);
    if (!its.length) return null;
    const k = tier(lv, [3, 4, 4, 4, 5, 5, 5, 6, 6, 7]);
    const r = tier(lv, [0.115, 0.11, 0.1, 0.095, 0.09, 0.085, 0.08, 0.075, 0.07, 0.065]);
    const AR = 0.66;
    const diffs = [];
    for (let t = 0; t < 400 && diffs.length < k; t++) {
      const x = r + 0.02 + Math.random() * (1 - 2 * r - 0.04), y = (r / AR) + 0.03 + Math.random() * (1 - 2 * (r / AR) - 0.06);
      if (diffs.some((d) => Math.hypot(d.x - x, (d.y - y) * AR) < 2.3 * r)) continue;
      // Origen de la copia, lejos del círculo
      let sx, sy, g = 0;
      do { sx = r + Math.random() * (1 - 2 * r); sy = r / AR + Math.random() * (1 - 2 * r / AR); g++; } while (Math.hypot(sx - x, (sy - y) * AR) < 2.6 * r && g < 50);
      diffs.push({ x, y, kind: KINDS[diffs.length % KINDS.length], sx, sy, tint: pick(TINTS) });
    }
    if (diffs.length < k) return null;
    return { ids: its.map((x) => x.id), diffs: shuffle(diffs).map((d, i) => ({ ...d, kind: shuffle(KINDS)[i % KINDS.length] })), r, AR, seed: rnd(100000), items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    rules(el, `Encuentra las ${s.diffs.length} diferencias`, 'Toca en cualquiera de las dos imágenes donde veas algo distinto.');
    const wrap = h('div', { class: 'diffs' });
    const mk = () => { const box = h('div', { class: 'dbox' }); const cv = h('canvas'), lay = h('div', { class: 'dlay' }, cv); box.append(lay); wrap.append(box); return { box, lay, cv }; };
    const A = mk(), B = mk();
    const status = h('div', { class: 'count' }, 'Cargando la imagen…');
    // Las dos imágenes, una encima de otra, ocupan el hueco libre de la pantalla
    const actions = h('div', { class: 'gbar' });
    const zoom = zoomable(wrap, { panes: [A.box, B.box] });
    el.append(fit(zoom, 1 / (2 * s.AR + 0.03), 260, 520), status, actions);
    const W = Math.round(wrap.clientWidth || 340), H = Math.round(W * s.AR);
    const dpr = clamp(window.devicePixelRatio || 1, 2, 3); // con detalle de sobra, para poder ampliar
    for (const x of [A, B]) { x.cv.width = W * dpr; x.cv.height = H * dpr; x.cv.style.height = H + 'px'; x.box.style.height = H + 'px'; }
    const found = new Set();
    let wrong = 0, ended = false, ready = false;
    const R = s.r * W;
    const paint = (im) => {
      const a = A.cv.getContext('2d'), b = B.cv.getContext('2d');
      a.setTransform(dpr, 0, 0, dpr, 0, 0); b.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (im) drawCover(a, im, W, H); else drawScene(a, W, H, s.seed);
      b.drawImage(A.cv, 0, 0, W, H);
      for (const d of s.diffs) {
        const cx = d.x * W, cy = d.y * H, r = R;
        const t = document.createElement('canvas'); t.width = Math.ceil(2 * r * dpr); t.height = t.width;
        const c = t.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const src = (x, y) => [x * dpr, y * dpr, 2 * r * dpr, 2 * r * dpr];
        if (d.kind === 'mirror') { c.save(); c.translate(2 * r, 0); c.scale(-1, 1); c.drawImage(A.cv, ...src(cx - r, cy - r), 0, 0, 2 * r, 2 * r); c.restore(); }
        else if (d.kind === 'clone') c.drawImage(A.cv, ...src(d.sx * W - r, d.sy * H - r), 0, 0, 2 * r, 2 * r);
        else if (d.kind === 'blur') { const sm = document.createElement('canvas'); sm.width = 3; sm.height = 3; sm.getContext('2d').drawImage(A.cv, ...src(cx - r, cy - r), 0, 0, 3, 3); c.imageSmoothingEnabled = true; c.drawImage(sm, 0, 0, 3, 3, 0, 0, 2 * r, 2 * r); }
        else if (d.kind === 'tint') { c.drawImage(A.cv, ...src(cx - r, cy - r), 0, 0, 2 * r, 2 * r); c.globalCompositeOperation = 'hue'; c.fillStyle = d.tint; c.fillRect(0, 0, 2 * r, 2 * r); c.globalCompositeOperation = 'source-over'; }
        else { c.drawImage(A.cv, ...src(cx - r, cy - r), 0, 0, 2 * r, 2 * r); c.globalCompositeOperation = Math.random() < 0.5 ? 'screen' : 'multiply'; c.fillStyle = c.globalCompositeOperation === 'screen' ? 'rgba(255,250,235,.75)' : 'rgba(40,30,20,.6)'; c.fillRect(0, 0, 2 * r, 2 * r); c.globalCompositeOperation = 'source-over'; }
        // Borde suave
        c.globalCompositeOperation = 'destination-in';
        const g = c.createRadialGradient(r, r, r * 0.55, r, r, r);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, 2 * r, 2 * r);
        b.drawImage(t, 0, 0, t.width, t.height, cx - r, cy - r, 2 * r, 2 * r);
      }
      ready = true;
      [A, B].forEach((x, i) => anim(x.box, [{ opacity: 0, translate: '0px 14px' }, { opacity: 1, translate: '0px 0px' }], { duration: 380, delay: i * 90 }));
      status.textContent = `Encontradas: 0 de ${s.diffs.length}`;
    };
    (async () => {
      for (const id of s.ids) { try { const im = await loadImage(C.byId(id)); paint(im); return; } catch (e) { /* siguiente */ } }
      paint(null);
    })();
    const ring = (d, cls = '') => { for (const x of [A, B]) { const g = h('i', { class: 'dring ' + cls, style: { left: d.x * 100 + '%', top: d.y * 100 + '%', width: 2.3 * R + 'px', height: 2.3 * R + 'px' } }); x.lay.append(g); anim(g, [{ scale: 2.2, opacity: 0 }, { scale: .9, opacity: 1, offset: .7 }, { scale: 1, opacity: 1 }], { duration: 380 }); if (!cls) burst(g, { n: 9, delay: 240 }); } };
    const end = (gave) => {
      if (ended) return; ended = true;
      zoom.reset();
      if (gave) s.diffs.forEach((d, i) => { if (!found.has(i)) ring(d, 'miss'); });
      const sc = Math.max(0, found.size / s.diffs.length - (gave ? 0 : Math.min(0.3, wrong * 0.03)));
      setTimeout(() => done({ score: sc, text: found.size === s.diffs.length ? `¡Todas encontradas!${wrong ? ` Con ${wrong} ${wrong === 1 ? 'toque de más' : 'toques de más'}.` : ''}` : `Has encontrado ${found.size} de ${s.diffs.length}.` }), gave ? 1500 : 700);
    };
    const onTap = (e, lay) => {
      if (!ready || ended) return;
      const rc = lay.getBoundingClientRect();
      const x = (e.clientX - rc.left) / rc.width, y = (e.clientY - rc.top) / rc.height;
      const i = s.diffs.findIndex((d, k) => !found.has(k) && Math.hypot((d.x - x) * W, (d.y - y) * H) <= R * 1.3);
      if (i >= 0) { found.add(i); ring(s.diffs[i]); status.textContent = `Encontradas: ${found.size} de ${s.diffs.length}`; pop(status, { to: 1.12 }); if (found.size === s.diffs.length) end(false); return; }
      wrong++;
      const m = h('i', { class: 'dmiss', style: { left: x * 100 + '%', top: y * 100 + '%' } }); lay.append(m); setTimeout(() => m.remove(), 700);
    };
    A.box.addEventListener('click', (e) => onTap(e, A.lay)); B.box.addEventListener('click', (e) => onTap(e, B.lay));
    actions.append(gbtn('Ver las que faltan', () => end(true)));
  },
};

// ======================================================================
// Cuadro deslizante
// ======================================================================
const deslizante = {
  id: 'deslizante', fam: 'coord', name: 'Cuadro deslizante', themed: true, needsImages: true, game: true,
  gen({ lv, theme, C, recent, mode }) {
    const its = pickImg(C, theme, recent, 1);
    if (!its.length) return null;
    const n = lv >= 6 && mode !== 'mission' ? 4 : 3;
    const m = tier(lv, [14, 18, 24, 30, 40, 40, 50, 60, 80, 100]);
    const N = n * n;
    let st = [...Array(N).keys()], empty = N - 1, last = -1;
    const nb = (p) => { const r = Math.floor(p / n), c = p % n; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b); };
    for (let i = 0; i < m || st.every((v, k) => v === k); i++) { const q = pick(nb(empty).filter((x) => x !== last)); [st[empty], st[q]] = [st[q], st[empty]]; last = empty; empty = q; }
    return { id: its[0].id, n, state: st, m, nums: lv <= 1, items: [its[0].id] };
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
      const t = h('button', { class: 'stile', type: 'button', style: { width: 100 / n + '%', height: 100 / n + '%', backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${((v % n) / (n - 1)) * 100}% ${(Math.floor(v / n) / (n - 1)) * 100}%` } }, s.nums ? h('i', {}, String(v + 1)) : null);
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
      if (st.every((x, k) => x === k)) { ended = true; board.classList.add('solved'); wave(st.filter((x) => x < N - 1).map((x) => tiles[x]), { step: 45, up: 7, delay: 180 }); burst(board, { n: 24, spread: 140, delay: 180 }); setTimeout(() => done({ score: moves <= s.m * 2 ? 1 : Math.max(0.6, (s.m * 2) / moves), text: `¡Cuadro ordenado en ${moves} movimientos!`, item: it }), 900); }
    }
    // Proporción del tablero según la imagen
    const probe = new Image(); probe.referrerPolicy = 'no-referrer';
    const fbox = fit(board, 1, 220, 480);
    probe.onload = () => { const ar = clamp(probe.naturalWidth / probe.naturalHeight, 0.7, 1.4); board.style.aspectRatio = String(ar); fbox.style.setProperty('--ar', String(ar)); };
    probe.src = it.img;
    const peekBtn = gbtn('Ver el cuadro', () => { peek.classList.toggle('on'); peekBtn.textContent = peek.classList.contains('on') ? 'Ocultar el cuadro' : 'Ver el cuadro'; });
    el.append(fbox, gbar(peekBtn, gbtn('Terminar', () => { if (ended) return; ended = true; const ok = st.filter((x, k) => x === k).length; done({ score: 0.5 * ok / N, text: 'Así era el cuadro.', item: it }); })));
    scatter();
  },
};

// ======================================================================
// Colorear por números
// ======================================================================
const MOSAIC = ['#0B5D3B', '#1F3A68', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86', '#D9C9A3', '#8A9A5B'];
function kmeans(px, k) {
  const n = px.length / 3;
  const cent = [];
  cent.push([px[0], px[1], px[2]]);
  while (cent.length < k) {
    let best = -1, bi = 0;
    for (let i = 0; i < n; i += 3) { let d = Infinity; for (const c of cent) d = Math.min(d, (px[i * 3] - c[0]) ** 2 + (px[i * 3 + 1] - c[1]) ** 2 + (px[i * 3 + 2] - c[2]) ** 2); if (d > best) { best = d; bi = i; } }
    cent.push([px[bi * 3], px[bi * 3 + 1], px[bi * 3 + 2]]);
  }
  const lab = new Int16Array(n);
  for (let it = 0; it < 12; it++) {
    const sum = cent.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let d = Infinity, b = 0;
      for (let j = 0; j < k; j++) { const c = cent[j]; const e = (px[i * 3] - c[0]) ** 2 + (px[i * 3 + 1] - c[1]) ** 2 + (px[i * 3 + 2] - c[2]) ** 2; if (e < d) { d = e; b = j; } }
      lab[i] = b; const sm = sum[b]; sm[0] += px[i * 3]; sm[1] += px[i * 3 + 1]; sm[2] += px[i * 3 + 2]; sm[3]++;
    }
    sum.forEach((sm, j) => { if (sm[3]) cent[j] = [sm[0] / sm[3], sm[1] / sm[3], sm[2] / sm[3]]; });
  }
  return { cent, lab };
}
// Regiones conexas de la misma etiqueta; las pequeñas se funden con la vecina de borde más largo
function regionsOf(lab, gw, gh, minSize) {
  const N = gw * gh;
  const L = Int16Array.from(lab);
  // Suavizado (moda 3×3)
  for (let pass = 0; pass < 2; pass++) {
    const T = Int16Array.from(L);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const cnt = {};
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < gw && b < gh) { const v = L[b * gw + a]; cnt[v] = (cnt[v] || 0) + 1; } }
      let bv = L[y * gw + x], bc = 0; for (const [v, c] of Object.entries(cnt)) if (c > bc) { bc = c; bv = +v; }
      T[y * gw + x] = bv;
    }
    L.set(T);
  }
  for (let round = 0; round < 6; round++) {
    const reg = new Int32Array(N).fill(-1);
    const sizes = [], color = [];
    let k = 0;
    for (let p = 0; p < N; p++) {
      if (reg[p] >= 0) continue;
      const st = [p]; reg[p] = k; let sz = 0;
      while (st.length) { const q = st.pop(); sz++; const x = q % gw, y = (q - x) / gw; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const r = b * gw + a; if (reg[r] < 0 && L[r] === L[p]) { reg[r] = k; st.push(r); } } }
      sizes.push(sz); color.push(L[p]); k++;
    }
    const small = sizes.map((s, i) => (s < minSize ? i : -1)).filter((i) => i >= 0);
    if (!small.length) return { reg, sizes, color, count: k };
    for (const i of small) {
      const border = {};
      for (let p = 0; p < N; p++) {
        if (reg[p] !== i) continue;
        const x = p % gw, y = (p - x) / gw;
        for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const r = reg[b * gw + a]; if (r !== i) border[r] = (border[r] || 0) + 1; }
      }
      let bj = -1, bb = 0; for (const [j, c] of Object.entries(border)) if (c > bb) { bb = c; bj = +j; }
      if (bj < 0) continue;
      const nc = color[bj];
      for (let p = 0; p < N; p++) if (reg[p] === i) { L[p] = nc; reg[p] = bj; }
    }
  }
  // Última pasada
  return regionsOf2(L, gw, gh);
}
function regionsOf2(L, gw, gh) {
  const N = gw * gh; const reg = new Int32Array(N).fill(-1); const sizes = [], color = []; let k = 0;
  for (let p = 0; p < N; p++) { if (reg[p] >= 0) continue; const st = [p]; reg[p] = k; let sz = 0; while (st.length) { const q = st.pop(); sz++; const x = q % gw, y = (q - x) / gw; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const r = b * gw + a; if (reg[r] < 0 && L[r] === L[p]) { reg[r] = k; st.push(r); } } } sizes.push(sz); color.push(L[p]); k++; }
  return { reg, sizes, color, count: k };
}
// Celda más interior de cada región (para el número)
function labelSpots(reg, gw, gh, count) {
  const N = gw * gh;
  const dist = new Int16Array(N).fill(0);
  const q = [];
  for (let p = 0; p < N; p++) {
    const x = p % gw, y = (p - x) / gw;
    const edge = x === 0 || y === 0 || x === gw - 1 || y === gh - 1 || reg[p - 1] !== reg[p] || reg[p + 1] !== reg[p] || reg[p - gw] !== reg[p] || reg[p + gw] !== reg[p];
    if (edge) { dist[p] = 1; q.push(p); }
  }
  for (let i = 0; i < q.length; i++) { const p = q[i]; const x = p % gw, y = (p - x) / gw; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const r = b * gw + a; if (!dist[r] && reg[r] === reg[p]) { dist[r] = dist[p] + 1; q.push(r); } } }
  const best = Array(count).fill(-1), bd = Array(count).fill(0);
  for (let p = 0; p < N; p++) if (dist[p] > bd[reg[p]]) { bd[reg[p]] = dist[p]; best[reg[p]] = p; }
  return { best, bd };
}
const hex = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const colorear = {
  id: 'colorear', fam: 'mem', name: 'Colorear por números', themed: true, needsImages: true, game: true, long: true,
  gen({ lv, theme, C, recent, mode }) {
    const its = pickImg(C, theme, recent, 3);
    if (!its.length) return null;
    const k = tier(lv, [6, 6, 7, 7, 8, 8, 9, 9, 10, 10]);
    let minSize = tier(lv, [48, 42, 38, 34, 30, 28, 26, 24, 22, 20]);
    if (mode === 'mission') minSize = Math.max(minSize, 40);
    return { ids: its.map((x) => x.id), k, minSize, seed: rnd(100000), items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    rules(el, 'Colorea por números', 'Elige un color abajo y toca las zonas con su número.');
    const box = h('div', { class: 'cbn' });
    const cv = h('canvas');
    box.append(cv);
    const pal = h('div', { class: 'cpal' });
    const status = h('div', { class: 'count' }, 'Preparando el dibujo…');
    // El dibujo ocupa el hueco libre de la pantalla; su tamaño se fija cuando se sabe su forma
    const zoom = zoomable(box, { onZoom: (k) => sharp(k) });
    const fbox = fit(zoom, 0.85, 200, 560);
    el.append(fbox, status, pal);
    let model = null, sel = 0, wrong = 0, ended = false, item = null;
    const build = async () => {
      for (const id of s.ids) {
        const it = C.byId(id);
        try {
          const im = await loadImage(it, true);
          const ar = clamp(im.naturalHeight / im.naturalWidth, 0.6, 1.35);
          const gw = 48, gh = Math.round(gw * ar);
          const t = document.createElement('canvas'); t.width = gw; t.height = gh;
          const c = t.getContext('2d', { willReadFrequently: true });
          drawCover(c, im, gw, gh);
          const data = c.getImageData(0, 0, gw, gh).data; // falla si la imagen no permite leerla
          const px = new Float32Array(gw * gh * 3);
          for (let i = 0; i < gw * gh; i++) { px[i * 3] = data[i * 4]; px[i * 3 + 1] = data[i * 4 + 1]; px[i * 3 + 2] = data[i * 4 + 2]; }
          const { cent, lab } = kmeans(px, s.k);
          const R = regionsOf(lab, gw, gh, s.minSize);
          item = it;
          return { gw, gh, ...R, palette: cent.map(hex), im };
        } catch (e) { /* probamos otra imagen o el mosaico */ }
      }
      // Mosaico de respaldo
      const gw = 40, gh = 44;
      const nSeeds = Math.round((gw * gh) / s.minSize);
      let x = s.seed; const R = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
      const seeds = Array.from({ length: nSeeds }, () => [R() * gw, R() * gh]);
      const L = new Int16Array(gw * gh);
      const own = new Int32Array(gw * gh);
      for (let p = 0; p < gw * gh; p++) { const px = p % gw, py = (p - px) / gw; let bd = Infinity, bi = 0; seeds.forEach(([sx, sy], i) => { const d = (sx - px) ** 2 + (sy - py) ** 2; if (d < bd) { bd = d; bi = i; } }); own[p] = bi; }
      const colOf = seeds.map(() => Math.floor(R() * s.k));
      for (let p = 0; p < gw * gh; p++) L[p] = colOf[own[p]];
      const RR = regionsOf2(L, gw, gh);
      return { gw, gh, ...RR, palette: MOSAIC.slice(0, s.k) };
    };
    (async () => {
      model = await build();
      const { gw, gh, reg, color, count, palette } = model;
      const used = [...new Set(color)].sort((a, b) => a - b);
      const numOf = Object.fromEntries(used.map((c, i) => [c, i]));
      model.used = used; model.numOf = numOf;
      model.filled = new Uint8Array(count);
      model.spots = labelSpots(reg, gw, gh, count);
      fbox.style.setProperty('--ar', String(gw / gh));
      sel = used[0];
      drawPal(); // la paleta va antes de medir: si no, el dibujo se mide con más alto del que le queda
      const Wpx = Math.round(box.clientWidth || 340);
      const cell = Wpx / gw;
      const H = Math.round(cell * gh);
      cv.style.height = H + 'px';
      model.cell = cell; model.H = H;
      sharp();
    })();
    // Con el dibujo ampliado se vuelve a pintar con más puntos, para que líneas y números sigan nítidos
    function sharp(k = 1) {
      if (!model || !model.cell) return;
      const { cell, gw, H } = model, W = Math.round(cell * gw);
      model.dpr = Math.min(2600 / W, Math.min(2, window.devicePixelRatio || 1) * k);
      cv.width = Math.round(W * model.dpr); cv.height = Math.round(H * model.dpr);
      render();
    }
    const left = (c) => { let n = 0; for (let i = 0; i < model.count; i++) if (model.color[i] === c && !model.filled[i]) n++; return n; };
    function drawPal() {
      pal.innerHTML = '';
      model.used.forEach((c) => {
        const n = left(c);
        const b = h('button', { class: 'cp' + (c === sel ? ' sel' : '') + (n ? '' : ' done'), type: 'button', style: { '--c': model.palette[c] } }, h('i', {}), h('b', {}, String(model.numOf[c] + 1)));
        tap(b, () => { sel = c; drawPal(); render(); }, 60);
        pal.append(b);
      });
      const tot = model.count, f = model.filled.reduce((a, b) => a + b, 0);
      status.textContent = `Zonas coloreadas: ${f} de ${tot}`;
    }
    function render(flash = -1) {
      const { gw, gh, reg, color, palette, cell, dpr, filled, spots } = model;
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = '#FBF8F1'; c.fillRect(0, 0, gw * cell, gh * cell);
      for (let p = 0; p < gw * gh; p++) {
        const r = reg[p];
        const x = p % gw, y = (p - x) / gw;
        if (filled[r]) { c.fillStyle = palette[color[r]]; c.fillRect(x * cell - 0.25, y * cell - 0.25, cell + 0.5, cell + 0.5); }
        else if (color[r] === sel) { c.fillStyle = '#EDE6D6'; c.fillRect(x * cell, y * cell, cell, cell); }
        if (r === flash) { c.fillStyle = 'rgba(168,68,58,.25)'; c.fillRect(x * cell, y * cell, cell, cell); }
      }
      c.strokeStyle = 'rgba(80,70,55,.45)'; c.lineWidth = 1; c.beginPath();
      for (let p = 0; p < gw * gh; p++) {
        const x = p % gw, y = (p - x) / gw; const r = reg[p];
        if (x < gw - 1 && reg[p + 1] !== r && !(filled[r] && filled[reg[p + 1]])) { c.moveTo((x + 1) * cell, y * cell); c.lineTo((x + 1) * cell, (y + 1) * cell); }
        if (y < gh - 1 && reg[p + gw] !== r && !(filled[r] && filled[reg[p + gw]])) { c.moveTo(x * cell, (y + 1) * cell); c.lineTo((x + 1) * cell, (y + 1) * cell); }
      }
      c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let r = 0; r < model.count; r++) {
        if (filled[r] || spots.best[r] < 0) continue;
        const p = spots.best[r]; const x = p % gw, y = (p - x) / gw;
        const fs = clamp(cell * (0.9 + spots.bd[r] * 0.45), 9, 15);
        c.font = `${color[r] === sel ? 700 : 500} ${fs}px system-ui, sans-serif`;
        c.fillStyle = color[r] === sel ? '#1B2945' : '#7C7466';
        c.fillText(String(model.numOf[color[r]] + 1), (x + 0.5) * cell, (y + 0.5) * cell);
      }
    }
    // El color se extiende desde donde se ha tocado: encima del dibujo ya pintado se pone una copia de cómo
    // estaba, y sobre ella otra del nuevo que se va descubriendo en círculo
    const copy = () => { const c = h('canvas', { class: 'cbloom' }); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; };
    const bloom = (old, r, x, y) => {
      const { gw, gh, reg, cell } = model, neu = copy();
      let far = 0;
      for (let p = 0; p < gw * gh; p++) if (reg[p] === r) far = Math.max(far, Math.hypot((p % gw) - x, Math.floor(p / gw) - y));
      const at = `at ${(x + .5) * cell}px ${(y + .5) * cell}px`;
      cv.after(old); old.after(neu);
      anim(neu, [{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${(far + 1.5) * cell}px ${at})` }], { duration: Math.min(620, 200 + far * 22), easing: 'ease-out' }).then(() => { old.remove(); neu.remove(); });
    };
    const finish = (gave) => {
      if (ended) return; ended = true;
      const f = model.filled.reduce((a, b) => a + b, 0);
      zoom.reset();
      model.filled.fill(1); render(); drawPal();
      // Al terminar, el dibujo se funde poco a poco con el cuadro original
      if (model.im) { const ov = h('img', { class: 'creveal', src: model.im.src, alt: '' }); box.append(ov); setTimeout(() => ov.classList.add('on'), gave ? 700 : 900); }
      setTimeout(() => done({ score: gave ? 0.6 * f / model.count : Math.max(0.7, 1 - wrong * 0.01), text: model.im ? (gave ? 'Aquí tienes el cuadro original.' : '¡Dibujo terminado! Y aquí tienes el cuadro original.') : (gave ? 'Así queda el dibujo terminado.' : '¡Dibujo terminado!'), item }), model.im ? 2400 : (gave ? 1200 : 700));
    };
    cv.addEventListener('click', (e) => {
      if (!model || ended) return;
      const rc = cv.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rc.left) / rc.width) * model.gw), y = Math.floor(((e.clientY - rc.top) / rc.height) * model.gh);
      if (x < 0 || y < 0 || x >= model.gw || y >= model.gh) return;
      const r = model.reg[y * model.gw + x];
      if (model.filled[r]) return;
      if (model.color[r] !== sel) { wrong++; toast(`Esta zona lleva el número ${model.numOf[model.color[r]] + 1}.`); render(r); setTimeout(() => render(), 500); return; }
      const old = still() ? null : copy();
      model.filled[r] = 1; render(); drawPal();
      if (old) bloom(old, r, x, y);
      if (!left(sel)) { const nx = model.used.find((c) => left(c)); if (nx != null) { sel = nx; drawPal(); render(); } }
      if (model.filled.every(Boolean)) finish(false);
    });
    el.append(gbar(gbtn('¿Dónde quedan?', () => { if (!model || ended) return; let k = 0; const flashOn = () => { const c = cv.getContext('2d'); render(); c.save(); c.setTransform(model.dpr, 0, 0, model.dpr, 0, 0); c.fillStyle = 'rgba(183,131,42,.45)'; for (let p = 0; p < model.gw * model.gh; p++) { const r = model.reg[p]; if (!model.filled[r] && model.color[r] === sel) { const x = p % model.gw, y = (p - x) / model.gw; c.fillRect(x * model.cell, y * model.cell, model.cell, model.cell); } } c.restore(); }; const iv = setInterval(() => { k++; if (k % 2) flashOn(); else render(); if (k > 5) { clearInterval(iv); render(); } }, 350); }), gbtn('Terminar', () => model && finish(true))));
  },
};

export default [diferencias, deslizante, colorear];
