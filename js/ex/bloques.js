// Bloques que encajan: se arrastra cada pieza a su sitio y se gira con un toque, en la bandeja, en el tablero o mientras se arrastra.
import { h, toast, fit, rules } from '../ui.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { shuffle, rnd } from '../util.js';
import { tablero, NIVELES } from './bloques-formas.js';
import { peldano } from '../niveles.js';
import { anim, deal, flip, flyIn, pop, wave, burst, wiggle, touch } from '../anim.js';

// Azulejos vidriados: color de la cara y del canto
const VIDRIO = [['#1D6B4F', '#0F4431'], ['#2B5C9E', '#173A6B'], ['#DDA02F', '#9C6A12'], ['#B8483C', '#7C2A21'], ['#74466E', '#4A2846'], ['#2F8C95', '#1A5A61'], ['#83963A', '#556320'], ['#C97433', '#8A4818'], ['#5F9BC7', '#366A90'], ['#C96F86', '#8E4257'], ['#5B6472', '#363D48'], ['#8F6A45', '#5F4328']];

const lados = (w, hgt) => { const N = []; for (let p = 0; p < w * hgt; p++) { const r = Math.floor(p / w), c = p % w; N.push([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < hgt && b < w).map(([a, b]) => a * w + b)); } return N; };
// Parte el tablero en piezas de entre minS y maxS casillas. fuera[p]: esa casilla no es del tablero
function partition(w, hgt, fuera, minS, maxS) {
  const nb = lados(w, hgt).map((l) => l.filter((q) => !fuera[q]));
  for (let t = 0; t < 400; t++) {
    const own = fuera.map((f) => (f ? -2 : -1)), sizes = []; let k = 0, ok = true;
    while (own.includes(-1)) {
      const cells = [own.indexOf(-1)], target = minS + rnd(maxS - minS + 1); own[cells[0]] = k;
      while (cells.length < target) { const fr = shuffle(cells.flatMap((p) => nb[p]).filter((q) => own[q] === -1)); if (!fr.length) break; own[fr[0]] = k; cells.push(fr[0]); }
      sizes.push(cells.length); k++;
    }
    // Las piezas demasiado pequeñas se unen a una vecina
    for (let i = 0; i < k && ok; i++) {
      if (sizes[i] >= minS) continue;
      const cells = own.map((o, p) => (o === i ? p : -1)).filter((p) => p >= 0), to = cells.flatMap((p) => nb[p]).map((q) => own[q]).filter((o) => o !== i && sizes[o] + sizes[i] <= maxS + 1)[0];
      if (to == null) ok = false; else { cells.forEach((p) => (own[p] = to)); sizes[to] += sizes[i]; sizes[i] = 0; }
    }
    if (ok) return [...new Set(own)].filter((id) => id >= 0).map((id) => own.map((o, p) => (o === id ? p : -1)).filter((p) => p >= 0));
  }
  return null;
}
const norm = (cells) => { const mr = Math.min(...cells.map((c) => c[0])), mc = Math.min(...cells.map((c) => c[1])); return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const rot = (cells) => norm(cells.map(([r, c]) => [c, -r]));
const alto = (cells) => Math.max(...cells.map((x) => x[0])) + 1, ancho = (cells) => Math.max(...cells.map((x) => x[1])) + 1;
const same = (a, b) => a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);

// ¿Se puede acabar con las piezas que quedan? Devuelve dónde va cada una, null si no se puede y undefined si se tarda en saberlo
function resuelve(w, hgt, busy, pcs, rotate) {
  const o = busy.slice(), forms = pcs.map((p) => { const l = [p.cur]; if (rotate) for (let k = 0, s = p.cur; k < 3; k++) { s = rot(s); if (!l.some((x) => same(x, s))) l.push(s); } return l; }), used = pcs.map(() => false), out = [];
  let nodes = 0;
  const go = () => {
    const p = o.indexOf(false); if (p < 0) return true;
    if (++nodes > 40000) return undefined;
    const r = Math.floor(p / w), c = p % w;
    for (let i = 0; i < pcs.length; i++) if (!used[i]) for (const f of forms[i]) {
      const c0 = c - f[0][1]; if (!f.every(([a, b]) => r + a < hgt && c0 + b >= 0 && c0 + b < w && !o[(r + a) * w + c0 + b])) continue;
      f.forEach(([a, b]) => (o[(r + a) * w + c0 + b] = true)); used[i] = true; out.push({ p: pcs[i], cur: f, pos: [r, c0] });
      const k = go(); if (k !== false) return k;
      out.pop(); used[i] = false; f.forEach(([a, b]) => (o[(r + a) * w + c0 + b] = false));
    }
    return false;
  };
  const k = go(); return k === undefined ? undefined : k ? out : null;
}

// Dibujo de una pieza: una sola losa con esquinas redondeadas, canto y brillo
function losa(cells, [cara, canto]) {
  const U = 40, g = 1.4, R = alto(cells), C = ancho(cells), has = new Set(cells.map(([r, c]) => r + ',' + c)), at = (r, c) => has.has(r + ',' + c);
  let d = '', deco = '';
  const box = (x, y, w, hh, q) => `M${x + q} ${y}h${w - 2 * q}q${q} 0 ${q} ${q}v${hh - 2 * q}q0 ${q} ${-q} ${q}h${-(w - 2 * q)}q${-q} 0 ${-q} ${-q}v${-(hh - 2 * q)}q0 ${-q} ${q} ${-q}z`;
  for (const [r, c] of cells) {
    const x = c * U, y = r * U;
    d += box(x + g, y + g, U - 2 * g, U - 2 * g, 8);
    if (at(r, c + 1)) d += `M${x + U / 2} ${y + g}h${U}v${U - 2 * g}h${-U}z`;
    if (at(r + 1, c)) d += `M${x + g} ${y + U / 2}h${U - 2 * g}v${U}h${-(U - 2 * g)}z`;
    if (at(r, c + 1) && at(r + 1, c) && at(r + 1, c + 1)) d += `M${x + U / 2} ${y + U / 2}h${U}v${U}h${-U}z`;
    deco += `<path d="M${x + 20} ${y + 9}l3.300 7.700 7.700 3.300-7.700 3.300-3.300 7.700-3.300-7.700-7.700-3.300 7.700-3.300z" fill="#fff" opacity=".2"/>` + (at(r - 1, c) ? '' : `<path d="M${x + (at(r, c - 1) ? 0 : 9)} ${y + 4.6}H${x + (at(r, c + 1) ? U : U - 9)}" stroke="#fff" stroke-width="2.600" stroke-linecap="${at(r, c - 1) && at(r, c + 1) ? 'butt' : 'round'}" opacity=".45"/>`);
  }
  return `<svg viewBox="0 0 ${C * U} ${R * U}" aria-hidden="true"><path d="${d}" fill="${canto}"/><g transform="translate(0 -2.200)"><path d="${d}" fill="${cara}" transform="translate(0 1)"/>${deco}</g></svg>`;
}

export const bloques = {
  id: 'bloques', fam: 'coord', name: 'Bloques que encajan', themed: false, cabe: 32,
  gen({ lv }) {
    const E = peldano(lv, NIVELES), filas = tablero(lv), w = filas[0].length, hg = filas.length, fuera = [...filas.join('')].map((x) => x !== '#');
    const parts = partition(w, hg, fuera, 3, E.x); if (!parts) return null;
    const rotate = E.g > 0, giran = new Set(shuffle([...parts.keys()]).slice(0, E.g > 8 ? parts.length : E.g)), cols = shuffle([...VIDRIO.keys()]);
    return { w, h: hg, fuera, rotate, items: [], pieces: shuffle(parts.map((cells, i) => {
      const home = cells.map((p) => [Math.floor(p / w), p % w]); let shape = norm(home);
      if (giran.has(i)) for (let k = E.g > 8 ? rnd(4) : 1 + rnd(3); k > 0; k--) shape = rot(shape);
      return { shape, home: norm(home), at: [Math.min(...home.map((x) => x[0])), Math.min(...home.map((x) => x[1]))], color: VIDRIO[cols[i % cols.length]] };
    })) };
  },
  mount(el, s, done) {
    rules(el, 'Encaja todas las piezas en el tablero', '');
    const { w, fuera } = s, H = s.h, total = fuera.filter((x) => !x).length;
    // pos: casilla de su esquina. suelta: está sobre el tablero, pero así no encaja
    const pcs = s.pieces.map((p, i) => ({ ...p, i, cur: p.shape, pos: null, suelta: false, n: 0 }));
    let hints = 0, ended = false, count = 0, drag = null;
    const board = h('div', { class: 'blk', style: { '--w': w, '--h': H, aspectRatio: `${w}/${H}` } });
    // Cada casilla lleva debajo su trozo de marco: juntos hacen el borde del tablero, tenga la forma que tenga
    const sitio = (p) => ({ left: `${(p % w) * 100 / w}%`, top: `${Math.floor(p / w) * 100 / H}%` });
    const abierto = new Set(), cola = [...fuera.keys()].filter((p) => fuera[p] && (p < w || p >= w * (H - 1) || p % w === 0 || p % w === w - 1)), nb = lados(w, H);
    while (cola.length) { const p = cola.pop(); if (abierto.has(p)) continue; abierto.add(p); cola.push(...nb[p].filter((q) => fuera[q])); }
    // Los agujeros de dentro se ven macizos, para que no parezcan casillas
    fuera.forEach((f, p) => { if (!abierto.has(p)) board.append(h('i', { class: 'bmarco' + (f ? ' lleno' : ''), style: sitio(p) })); });
    const cells = fuera.map((f, p) => { if (f) return null; const c = h('i', { class: 'bcell', style: sitio(p) }); board.append(c); return c; }), deVerdad = cells.filter(Boolean);
    const tray = h('div', { class: 'tray' + (pcs.length > 14 ? ' muchas' : ''), style: { '--u': (total <= 25 ? 24 : total <= 42 ? 20 : 17) + 'px' } });
    pcs.forEach((p) => { p.el = h('button', { class: 'bpiece', type: 'button', 'data-k': p.i }); p.el.addEventListener('pointerdown', (e) => grab(p, e)); p.el.addEventListener('contextmenu', (e) => e.preventDefault()); p.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turnPiece(p); } }); });
    const paint = (p) => {
      p.el.innerHTML = losa(p.cur, p.color); const R = alto(p.cur), C = ancho(p.cur);
      p.el.setAttribute('aria-label', `Pieza de ${p.cur.length} casillas${p.pos ? ', en el tablero' : ''}`);
      p.el.classList.toggle('puesta', !!p.pos); p.el.classList.toggle('suelta', p.suelta);
      Object.assign(p.el.style, p.pos ? { left: `${p.pos[1] * 100 / w}%`, top: `${p.pos[0] * 100 / H}%`, width: `${C * 100 / w}%`, height: `${R * 100 / H}%` } : { left: '', top: '', width: `calc(var(--u)*${C} + 12px)`, height: `calc(var(--u)*${R} + 12px)` });
      const to = p.pos ? board : tray; if (p.el.parentNode !== to) to.append(p.el);
    };
    const occ = (skip) => { const o = fuera.map((f) => (f ? 99 : -1)); pcs.forEach((p) => { if (p.pos && !p.suelta && p !== skip) p.cur.forEach(([r, c]) => (o[(p.pos[0] + r) * w + p.pos[1] + c] = p.i)); }); return o; };
    const fits = (o, cur, r0, c0) => cur.every(([r, c]) => { const a = r0 + r, b = c0 + c; return a >= 0 && b >= 0 && a < H && b < w && o[a * w + b] < 0; });
    // Casilla libre más cercana a (r, c), que pueden tener decimales, sin alejarse más de max
    const near = (p, cur, r, c, max) => { const o = occ(p); let best = null, bd = max; for (let a = Math.floor(r) - 1; a <= Math.ceil(r) + 1; a++) for (let b = Math.floor(c) - 1; b <= Math.ceil(c) + 1; b++) { const d = Math.hypot(a - r, b - c); if (d <= bd && fits(o, cur, a, b)) { bd = d; best = [a, b]; } } return best; };
    const place = (p, pos, suelta = false) => { p.pos = pos; p.suelta = suelta; p.n = ++count; paint(p); if (!suelta) allIn(); };
    const tray1 = () => [...tray.children];
    const redraw = (change) => flip(tray1, change, { ms: 220, enter: false });
    const back = (l) => { const from = l.map((p) => p.el.getBoundingClientRect()); redraw(() => l.forEach((p) => { p.pos = null; p.suelta = false; paint(p); })); l.forEach((p, k) => flyIn(p.el, from[k])); };
    const allIn = () => {
      if (ended || !pcs.every((x) => x.pos && !x.suelta)) return;
      ended = true; wave(pcs.slice().sort((a, b) => a.pos[0] + a.pos[1] - b.pos[0] - b.pos[1]).map((p) => p.el), { step: 45, up: 8, delay: 180 }); burst(board, { n: 22, spread: 130, delay: 200 });
      setTimeout(() => done({ score: Math.max(0.4, 1 - 0.1 * hints), text: `¡Todas las piezas encajadas!${hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 1000);
    };

    // ---- Girar: un cuarto de vuelta alrededor de su centro. Si donde está no cabe, se queda levantada y se puede seguir girando ----
    let told = false;
    const turnPiece = (p) => {
      if (ended) return;
      if (!s.rotate) { wiggle(p.el, 4); if (!told) { told = true; toast('En este nivel no hace falta girar: arrástrala.'); } return; }
      const r = alto(p.cur), c = ancho(p.cur), nx = rot(p.cur);
      touch();
      if (!p.pos) { redraw(() => { p.cur = nx; paint(p); }); hold(); }
      else {
        const cr = p.pos[0] + r / 2, cc = p.pos[1] + c / 2; p.mid = p.mid && p.suelta ? p.mid : [cr, cc];
        const a = p.mid[0] - alto(nx) / 2, b = p.mid[1] - ancho(nx) / 2, q = near(p, nx, a, b, 1.05), mid = p.mid;
        p.cur = nx;
        if (q) place(p, q); else { place(p, [Math.min(H - alto(nx), Math.max(0, Math.round(a))), Math.min(w - ancho(nx), Math.max(0, Math.round(b)))], true); if (!told) { told = true; toast('Así no cabe. Sigue girándola o llévala a otro sitio.'); } }
        p.mid = mid;
      }
      anim(p.el.firstElementChild, [{ rotate: '-90deg' }, { rotate: '0deg' }], { duration: 190 });
    };

    // ---- Arrastrar: la pieza sigue al dedo, un poco por encima para que se vea, y el tablero enseña dónde caería ----
    function grab(p, e0) {
      if (ended || drag || (e0.button || 0) > 0) return;
      e0.preventDefault();
      const id = e0.pointerId, touchy = e0.pointerType !== 'mouse', x0 = e0.clientX, y0 = e0.clientY, t0 = Date.now(), r0 = p.el.getBoundingClientRect();
      let g = null, at = null, u = 0, x = x0, y = y0, off = null, cur = p.cur, seat = null;
      drag = p;
      const clear = () => deVerdad.forEach((c) => c.classList.remove('drop'));
      const shape = () => { g.innerHTML = losa(cur, p.color); Object.assign(g.style, { width: u * ancho(cur) + 'px', height: u * alto(cur) + 'px' }); };
      const start = () => {
        u = board.clientWidth / w; seat = p.pos ? { pos: p.pos, suelta: p.suelta, cur: p.cur } : null;
        off = seat ? [r0.left + r0.width / 2 - x0, r0.top + r0.height / 2 - y0 - (touchy ? u * .8 : 0)] : [0, touchy ? -(alto(cur) * u / 2 + 24) : 0];
        // La pieza original se queda en su sitio, casi transparente: si se quitase, algunos móviles perderían el dedo
        p.el.classList.add('ida'); if (seat) p.suelta = true;
        g = h('div', { class: 'bghost' }); shape(); document.body.append(g); pop(g, { from: .6, ms: 150 });
      };
      const show = () => {
        const W = u * ancho(cur), HH = u * alto(cur), left = x + off[0] - W / 2, top = y + off[1] - HH / 2;
        g.style.left = left + 'px'; g.style.top = top + 'px';
        const b = board.getBoundingClientRect(), c = (left - b.left - board.clientLeft) / u, r = (top - b.top - board.clientTop) / u, q = near(p, cur, r, c, .95);
        const cx = c + ancho(cur) / 2, cy = r + alto(cur) / 2, inside = cx > 0 && cx < w && cy > 0 && cy < H && cur.some(([a, d]) => { const y1 = Math.round(r) + a, x1 = Math.round(c) + d; return y1 >= 0 && x1 >= 0 && y1 < H && x1 < w && !fuera[y1 * w + x1]; });
        clear(); at = q ? { pos: q } : inside ? { pos: [Math.min(H - alto(cur), Math.max(0, Math.round(r))), Math.min(w - ancho(cur), Math.max(0, Math.round(c)))], suelta: true } : null;
        if (q) cur.forEach(([a, d]) => cells[(q[0] + a) * w + q[1] + d].classList.add('drop'));
        g.classList.toggle('mal', !q && inside);
      };
      const spin = () => { if (!g || !s.rotate) return; cur = rot(cur); shape(); show(); touch(); anim(g.firstElementChild, [{ rotate: '-90deg' }, { rotate: '0deg' }], { duration: 170 }); };
      const move = (e) => {
        if (e.pointerId !== id) return;
        x = e.clientX; y = e.clientY;
        if (!g) { if (Math.hypot(x - x0, y - y0) < 8) return; start(); }
        if (e.cancelable) e.preventDefault(); show();
      };
      // Mientras se arrastra, un toque con otro dedo (o el botón derecho, la rueda o la tecla R) la gira
      const other = (e) => { if (e.pointerId === id && e.pointerType !== 'mouse') return; if (!g) return; e.preventDefault(); e.stopPropagation(); spin(); };
      const btn2 = (e) => { if (e.type === 'keydown' ? e.key === 'r' || e.key === 'R' || e.key === ' ' : true) { e.preventDefault(); if (e.type !== 'contextmenu') spin(); } };
      let wheelAt = 0; const roll = (e) => { e.preventDefault(); if (Date.now() - wheelAt > 160) { wheelAt = Date.now(); spin(); } };
      const press = (e) => { if (e.pointerType === 'mouse' && e.button === 2) spin(); };
      const L = [['pointermove', move, { passive: false }], ['pointerdown', other, true], ['mousedown', press], ['contextmenu', btn2], ['wheel', roll, { passive: false }], ['keydown', btn2]];
      const end = (e) => {
        if (e.pointerId !== id) return;
        if (e.pointerType === 'mouse' && e.type === 'pointerup' && e.button !== 0) return;
        L.forEach(([t, f, o]) => document.removeEventListener(t, f, o)); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end); drag = null;
        if (!g) { if (e.type === 'pointerup' && Date.now() - t0 < 600) turnPiece(p); return; }
        clear(); const from = g.getBoundingClientRect(); g.remove(); p.el.classList.remove('ida');
        if (e.type !== 'pointerup') { if (seat) { p.pos = seat.pos; p.suelta = seat.suelta; } paint(p); return; }
        p.mid = null; p.cur = cur; touch();
        if (at) { redraw(() => place(p, at.pos, !!at.suelta)); flyIn(p.el, from, { ms: 130 }); if (at.suelta && !told) { told = true; toast(s.rotate ? 'Ahí no cabe así. Tócala para girarla.' : 'Ahí no cabe.'); } } else { p.pos = seat ? seat.pos : null; if (seat) { p.pos = null; p.suelta = false; } redraw(() => paint(p)); flyIn(p.el, from); }
      };
      L.forEach(([t, f, o]) => document.addEventListener(t, f, o)); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    }

    // Pista: coloca una pieza de forma que se pueda terminar. Si con lo puesto no se puede, antes devuelve a la bandeja lo que estorba
    const hint = () => {
      if (ended || drag) return;
      const loose = pcs.filter((p) => p.suelta); let on = pcs.filter((p) => p.pos && !p.suelta).sort((a, b) => a.n - b.n), out = loose.slice(), sol = null;
      for (;;) {
        const busy = fuera.slice(); on.forEach((p) => p.cur.forEach(([r, c]) => (busy[(p.pos[0] + r) * w + p.pos[1] + c] = true)));
        sol = resuelve(w, H, busy, pcs.filter((p) => !on.includes(p)), s.rotate);
        if (sol === undefined) { const atHome = (p) => p.pos[0] === p.at[0] && p.pos[1] === p.at[1] && same(p.cur, p.home); if (on.every(atHome)) sol = pcs.filter((p) => !on.includes(p)).map((p) => ({ p, cur: p.home, pos: p.at })); }
        if (sol || !on.length) break;
        out.push(on.pop());
      }
      if (!sol || !sol.length) return;
      hints++; const removed = out.filter((p) => !loose.includes(p)).length;
      if (out.length) back(out);
      const k = sol.reduce((a, b) => (b.p.cur.length > a.p.cur.length ? b : a)), from = k.p.el.getBoundingClientRect();
      redraw(() => { k.p.cur = k.cur; place(k.p, k.pos); }); flyIn(k.p.el, from, { ms: 340 });
      if (removed) toast(removed === 1 ? 'Una pieza estorbaba: vuelve a la bandeja.' : `${removed} piezas estorbaban: vuelven a la bandeja.`);
    };
    const takeBack = (k) => { if (ended || drag) return; const l = pcs.filter((p) => p.pos).sort((a, b) => a.n - b.n).slice(k); if (l.length) back(l); };
    // Terminar: las piezas van a su sitio y cuenta la parte del tablero que estaba cubierta
    const giveUp = () => {
      if (ended) return; ended = true;
      const full = occ().filter((x) => x >= 0 && x < 99).length / total, from = pcs.map((p) => p.el.getBoundingClientRect());
      pcs.forEach((p) => { p.cur = p.home; p.pos = p.at; p.suelta = false; paint(p); }); pcs.forEach((p, k) => flyIn(p.el, from[k], { ms: 360, delay: k * 30 }));
      setTimeout(() => done({ score: Math.max(0, 0.5 * full - 0.05 * hints), text: 'Así encajaban todas las piezas.' }), 1500);
    };
    // El tablero no cambia de tamaño al ir quedando menos piezas en la bandeja
    const hold = () => { if (tray.isConnected) tray.style.minHeight = Math.max(tray.offsetHeight, parseFloat(tray.style.minHeight) || 0) + 'px'; };
    addEventListener('resize', function again() { if (!tray.isConnected) { removeEventListener('resize', again); return; } tray.style.minHeight = ''; hold(); });
    pcs.forEach(paint);
    el.append(fit(board, w / H, 170, w * 72), tray, gbar(borrar(() => takeBack(-1), () => takeBack(0)), gbtn('Pista', hint, 'ghost', 'pista'), terminar(giveUp)));
    hold(); deal(deVerdad, { from: 'crece', step: 8 }); deal(tray.children, { step: 60, delay: 160 });
  },
};
