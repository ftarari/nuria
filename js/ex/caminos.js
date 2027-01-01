// Caminos de colores: unir las parejas de puntos sin cruzar caminos. El tablero es un paño de azulejos: el camino que se dibuja es
// un cordón de cerámica, y al llegar a su pareja las casillas por las que pasa se cuecen y quedan del color de su esmalte.
import { h, toast, sinToast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, borrar, terminar } from '../botones.js';
import { pick, shuffle } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { still, anim, deal, pop, burst, touch } from '../anim.js';

// Esmaltes y, para no depender solo del color, un adorno distinto en cada pareja (dibujado en 24 × 24)
const ESMALTES = ['#1F4FA3', '#0B7A4B', '#E0A02A', '#C23B2E', '#7A3E97', '#16919C', '#D9668F', '#7D4A22'];
const pol = (k, R1, R2, a0 = -90) => 'M' + Array.from({ length: k * 2 }, (_, i) => { const a = (a0 + (180 / k) * i) * Math.PI / 180, r = i % 2 ? R2 : R1; return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; }).join('L') + 'z';
const petalos = (k, R, a, b, a0 = 0) => Array.from({ length: k }, (_, i) => `<ellipse cx="12" cy="${12 - R}" rx="${a}" ry="${b}" transform="rotate(${a0 + (360 / k) * i} 12 12)"/>`).join('');
const ADORNOS = [
  `<path d="${pol(8, 9, 5.6)}"/>`, // estrella de ocho
  petalos(4, 4.6, 3, 4.6), // flor de cuatro hojas
  petalos(8, 5.8, 1.7, 3.4), // margarita
  `<path d="${pol(4, 9.4, 4.4)}"/>`, // lucero
  `<path d="M12 2.6C15 7 20 8 20 13a8 8 0 0 1-16 0c0-5 5-6 8-10.400z"/>`, // gota
  `<path d="${pol(4, 9, 6.4, -45)}"/>`, // rombo de lados hundidos
  petalos(5, 4.9, 3.1, 4.2), // jazmín
  `<path d="M9.200 3h5.600v6.200H21v5.600h-6.200V21H9.200v-6.200H3V9.200h6.200z"/>`, // cruz
];
const clavo = (i) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#FFF9EA">${ADORNOS[i]}</g><circle cx="12" cy="12" r="2.300" fill="${ESMALTES[i]}"/></svg>`;

function hamiltonPath(n) {
  let path = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const nb = (p) => { const r = Math.floor(p / n), c = p % n; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b); };
  for (let k = 0; k < n * n * 30; k++) {
    if (Math.random() < 0.5) path.reverse();
    const e = path[0];
    const cand = nb(e).filter((v) => v !== path[1]);
    const v = pick(cand);
    const i = path.indexOf(v);
    path = path.slice(0, i).reverse().concat(path.slice(i));
  }
  return path;
}
// Llena el tablero con k caminos de tres casillas o más
function reparte(n, k) {
  const path = hamiltonPath(n), L = path.length;
  for (let t = 0; t < 200; t++) {
    const cuts = shuffle([...Array(L - 1).keys()].map((i) => i + 1)).slice(0, k - 1).sort((a, b) => a - b), bounds = [0, ...cuts, L];
    if (bounds.every((b, i) => !i || b - bounds[i - 1] >= 3)) return Array.from({ length: k }, (_, i) => path.slice(bounds[i], bounds[i + 1]));
  }
  return null;
}
// Lo que se apartan los caminos de ir derechos de un azulejo a su pareja: cuanto más, menos se ve cuáles son
const rodeo = (segs, n) => segs.reduce((t, sg) => { const a = sg[0], b = sg[sg.length - 1]; return t + sg.length - 1 - Math.abs(Math.floor(a / n) - Math.floor(b / n)) - Math.abs((a % n) - (b % n)); }, 0);
// n: lado · k: colores · r: rodeos de los caminos, de 0 (los más derechos) a 100 (los que más vueltas dan)
export const NIVELES = escalera({ n: 5, k: 4, r: 0 }, `
  r+25 r+25 r+25 r+25 n=6,k=5,r=10    r+20 r+20 r+20 r+20 k=6,r=20           r+20 r+20 r+20 r+20 n=7,r=10     r+15 r+15 r+15 r+15 r+15        r+15 k=7,r=30 r+15 r+15 r+10
  r+10 r+10 r+10 n=8,r=10 r+10        r+10 r+10 r+10 r+10 r+10               r+10 r+10 r+10 k=8,r=30 r+10     r+10 r+10 r+10 r+10 r+10        r+5 r+5 n=9,r=40 r+30`);
export const caminos = {
  id: 'caminos', fam: 'coord', name: 'Caminos de colores', themed: false,
  gen({ lv }) {
    const { n, k, r } = peldano(lv, NIVELES), l = []; for (let i = 0; i < 11; i++) { const x = reparte(n, k); if (x) l.push(x); }
    if (!l.length) return null;
    l.sort((a, b) => rodeo(a, n) - rodeo(b, n)); const sol = l[Math.round((l.length - 1) * r / 100)];
    shuffle(sol).forEach((sg, i) => { sol[i] = sg; });
    return { n, pairs: sol.map((sg) => [sg[0], sg[sg.length - 1]]), sol, items: [] };
  },
  mount(el, s, done) {
    const { n } = s;
    rules(el, 'Une cada pareja de azulejos iguales', 'Arrastra el dedo de uno a otro. Los caminos no se pueden cruzar. Intenta llenar todo el tablero.');
    const paths = s.pairs.map(() => []);
    const endOf = {}; s.pairs.forEach(([a, b], i) => { endOf[a] = i; endOf[b] = i; });
    const box = h('div', { class: 'flow', style: { '--n': n } });
    const grid = h('div', { class: 'fgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = Array.from({ length: n * n }, () => { const c = h('div', { class: 'fcell' }); grid.append(c); return c; });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${n} ${n}`); svg.setAttribute('class', 'fsvg');
    // Los clavos van por encima de los caminos
    const capa = h('div', { class: 'fclavos' }), clavos = {};
    for (const p in endOf) { const d = h('i', { class: 'dot', html: clavo(endOf[p]), style: { '--c': ESMALTES[endOf[p]], left: `${((p % n) + .5) * 100 / n}%`, top: `${(Math.floor(p / n) + .5) * 100 / n}%`, width: `${74 / n}%` } }); clavos[p] = d; capa.append(d); }
    const pano = h('div', { class: 'fpano' }, grid, svg, capa); box.append(pano);
    const status = h('div', { class: 'count' });
    el.append(fit(zoomable(box, { pan: () => false }), 1, 200, 470), status);
    let cur = -1, ended = false, united = false, before = null, hechos = new Set();
    const order = []; // caminos dibujados, del más antiguo al más reciente
    const adj = (a, b) => (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n)) || Math.abs(a - b) === n;
    const owner = (p) => paths.findIndex((pt) => pt.includes(p));
    const connected = (i) => { const pt = paths[i]; const [a, b] = s.pairs[i]; return pt.length >= 2 && ((pt[0] === a && pt[pt.length - 1] === b) || (pt[0] === b && pt[pt.length - 1] === a)); };
    const draw = () => {
      const tira = (pt, cls) => `<polyline class="${cls}" points="${pt.map((p) => `${(p % n) + .5},${Math.floor(p / n) + .5}`).join(' ')}"/>`;
      svg.innerHTML = paths.map((pt, i) => {
        if (!pt.length || (pt.length < 2 && i !== cur)) return '';
        const z = pt[pt.length - 1], guia = i === cur && !connected(i) ? `<circle class="punta" cx="${(z % n) + .5}" cy="${Math.floor(z / n) + .5}" r=".24"/>` : '';
        return `<g class="cinta${connected(i) ? ' done' : ''}" style="--c:${ESMALTES[i]}">${pt.length > 1 ? tira(pt, 'borde') + tira(pt, 'cuerpo') + tira(pt, 'cuentas') : ''}${guia}</g>`;
      }).join('');
      cells.forEach((c, p) => { const o = owner(p), ok = o >= 0 && connected(o); c.classList.toggle('mia', o >= 0 && !ok); c.classList.toggle('cocida', ok); if (o >= 0) c.style.setProperty('--c', ESMALTES[o]); });
      const nc = paths.filter((_, i) => connected(i)).length;
      const filled = cells.filter((_, p) => owner(p) >= 0).length;
      status.textContent = `Parejas unidas: ${nc} de ${paths.length} · Casillas: ${Math.round((100 * filled) / (n * n))}\u00a0%`;
      // Las casillas de un camino recién unido se dan la vuelta una tras otra
      const ya = new Set(paths.keys()); for (const i of [...ya]) if (!connected(i)) ya.delete(i);
      for (const i of ya) if (!hechos.has(i)) vuelta(paths[i], 32);
      hechos = ya;
    };
    const vuelta = (ps, paso) => ps.forEach((p, k) => anim(cells[p], [{ transform: 'perspective(260px) rotateY(88deg)', filter: 'brightness(1.5)' }, { transform: 'perspective(260px) rotateY(0deg)', filter: 'brightness(1)' }], { duration: 300, delay: k * paso, easing: 'ease-out' }));
    // El paño terminado: las juntas se doran y pasa un brillo de lado a lado
    const remata = () => {
      sinToast(); box.classList.add('fin'); const m = (n - 1) / 2, far = (p) => Math.hypot(Math.floor(p / n) - m, (p % n) - m);
      cells.forEach((c, p) => anim(c, [{ transform: 'scale(1)' }, { transform: 'scale(.82)', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, delay: 60 + far(p) * 70, easing: 'ease-in-out' }));
      Object.values(clavos).forEach((d, k) => pop(d, { to: 1.25, delay: 260 + k * 18 })); burst(grid, { n: 26, spread: 150, delay: 200 });
      if (!still()) box.append(h('div', { class: 'fbrillo' }));
    };
    const check = () => {
      if (!paths.every((_, i) => connected(i))) { if (united) { united = false; endBtn.classList.replace('sec', 'ghost'); } return; }
      const full = cells.every((_, p) => owner(p) >= 0);
      if (full) { ended = true; setTimeout(remata, 420); setTimeout(() => done({ score: 1, text: '¡Todo unido y el tablero lleno!' }), 1900); return; }
      if (!united) { united = true; endBtn.classList.replace('ghost', 'sec'); pop(endBtn, { to: 1.08, delay: 250 }); toast('¡Todas unidas! Si puedes, llena también las casillas vacías. Si no, pulsa «Terminar».', 4200); }
    };
    const cellAt = (e) => { const r = grid.getBoundingClientRect(); const c = Math.floor(((e.clientX - r.left) / r.width) * n), rr = Math.floor(((e.clientY - r.top) / r.height) * n); return c >= 0 && rr >= 0 && c < n && rr < n ? rr * n + c : null; };
    const extend = (p) => {
      const pt = paths[cur];
      const last = pt[pt.length - 1];
      if (p === last) return;
      const k = pt.indexOf(p);
      if (k >= 0) { pt.length = k + 1; draw(); return; }
      if (!adj(last, p)) return;
      if (connected(cur)) return;
      if (endOf[p] != null && endOf[p] !== cur) return;
      const o = owner(p);
      if (o >= 0 && o !== cur) { const op = paths[o]; op.length = op.indexOf(p); }
      pt.push(p); draw();
      if (connected(cur)) { touch(); s.pairs[cur].forEach((q) => pop(clavos[q], { to: 1.3, ms: 300 })); burst(cells[p], { n: 10, spread: 34 }); }
    };
    // Los caminos de la solución se dibujan de un extremo a otro
    const trace = () => { if (still()) return; svg.querySelectorAll('.cinta').forEach((g, i) => { const pl = g.querySelector('.cuerpo'), L = pl.getTotalLength(), o = { duration: 650, delay: i * 45, easing: 'ease-in-out' }; for (const x of g.querySelectorAll('.borde,.cuerpo')) anim(x, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], o); anim(g.querySelector('.cuentas'), [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], o); }); };
    grid.addEventListener('pointerdown', (e) => {
      if (ended) return;
      const p = cellAt(e); if (p == null) return;
      e.preventDefault();
      before = paths.map((x) => x.slice());
      if (endOf[p] != null) { cur = endOf[p]; paths[cur] = [p]; }
      else { const o = owner(p); if (o < 0) return; cur = o; paths[o].length = paths[o].indexOf(p) + 1; }
      try { grid.setPointerCapture(e.pointerId); } catch (err) {}
      draw();
    });
    grid.addEventListener('pointermove', (e) => { if (cur < 0 || ended) return; const p = cellAt(e); if (p != null) extend(p); });
    const up = () => { if (cur < 0) return; const k = order.indexOf(cur); if (k >= 0) order.splice(k, 1); order.push(cur); cur = -1; draw(); check(); };
    grid.addEventListener('pointerup', up);
    // Toque anulado (por ejemplo, al apoyar otro dedo para ampliar): los caminos se quedan como estaban
    grid.addEventListener('pointercancel', () => { if (cur < 0) return; paths.forEach((_, i) => { paths[i] = before[i]; }); up(); });
    const undo = () => { if (ended) return; let i; do i = order.pop(); while (i != null && paths[i].length < 2); if (i == null) return; paths[i].length = 0; draw(); check(); };
    const clear = () => { if (ended) return; paths.forEach((p) => (p.length = 0)); order.length = 0; draw(); check(); };
    // Con todas las parejas unidas ya no falta más que llenar huecos; si no, se enseña una solución
    const endBtn = terminar(() => { if (ended) return; ended = true; if (united) { done({ score: 0.8, text: 'Todas las parejas unidas. La próxima vez, intenta llenar también todo el tablero.' }); return; } s.sol.forEach((sg, i) => (paths[i] = sg.slice())); draw(); trace(); setTimeout(() => done({ score: 0.3, text: 'Esta es una forma de resolverlo.' }), 1200); }, { ready: () => united });
    el.append(gbar(borrar(undo, clear, { ask: 'Se quitan todos los caminos que has dibujado.' }), endBtn));
    draw(); deal(Object.values(clavos), { from: 'crece', step: 40 });
  },
};
