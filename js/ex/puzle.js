// Puzle. Todas las piezas empiezan fuera, en la bandeja de abajo, y se llevan al recuadro. La que se suelta en su sitio
// encaja y ya no se mueve; las demás se quedan sueltas donde se dejen, dentro o fuera del recuadro, como en una mesa.
import { h, fit, rules, ancha, adapta } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar, setLab } from '../botones.js';
import { candidatas, sePuedeSeguir, abre, primera, cubre, ficha } from '../laminas.js';
import { set, del } from '../store.js';
import { clamp, rnd } from '../util.js';
import { suave } from '../niveles.js';
import { aMedias } from '../medias.js';
import { still, anim, burst, touch } from '../anim.js';

// Piezas, y cuánto se transparenta la imagen en el recuadro como ayuda (de cinco en cinco niveles; en los de en medio, lo que toca)
const PIEZAS = [12, 20, 30, 42, 56, 72, 90, 110, 130, 150], GUIA = [.26, .2, .14, .09, 0, 0, 0, 0, 0, 0];
export const piezas = (lv) => Math.round(suave(PIEZAS, lv)), guia = (lv) => Math.round(suave(GUIA, lv) * 1000) / 1000;
const M = .32, E0 = 1500; // margen de cada pieza para las lengüetas, en casillas; lado largo de la foto, en píxeles

// Números al azar que se pueden repetir: el mismo puzle se corta igual al seguirlo otro día
const azar = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Filas y columnas para unas n piezas casi cuadradas
function rejilla(n, ar) {
  let b = null;
  for (let c = 2; c <= 20; c++) for (let r = 2; r <= 20; r++) { const d = Math.abs(c * r - n) / n + 2.5 * Math.max(0, Math.abs(Math.log(ar * r / c)) - .06); if (!b || d < b.d) b = { d, c, r }; }
  return b;
}
// Un lado de (x0, y0) a (x1, y1) con su lengüeta: diez puntos de tres curvas seguidas
function lado(R, x0, y0, x1, y1) {
  const t = .095 + R() * .015, j = () => (R() - .5) * .07, a = j(), b = j(), c = j(), d = j(), e = j(), s = R() < .5 ? -1 : 1, dx = x1 - x0, dy = y1 - y0;
  return [[0, 0], [.2, a], [.5 + b + d, -t + c], [.5 - t + b, t + c], [.5 - 2 * t + b - d, 3 * t + c], [.5 + 2 * t + b - d, 3 * t + c], [.5 + t + b, t + c], [.5 + b + d, -t + c], [.8, e], [1, 0]].map(([u, v]) => [x0 + dx * u - dy * v * s, y0 + dy * u + dx * v * s]);
}
function corta(sem, c, r, ch) {
  const R = azar(sem), H = [], V = [], P = [];
  for (let y = 0; y <= r; y++) for (let x = 0; x < c; x++) H.push(y && y < r ? lado(R, x, y * ch, x + 1, y * ch) : [[x, y * ch], [x + 1, y * ch]]);
  for (let y = 0; y < r; y++) for (let x = 0; x <= c; x++) V.push(x && x < c ? lado(R, x, y * ch, x, (y + 1) * ch) : [[x, y * ch], [x, (y + 1) * ch]]);
  const sigue = (p, l, rev) => { const q = rev ? l.slice().reverse() : l; if (q.length === 2) p.lineTo(...q[1]); else for (let i = 1; i < 10; i += 3) p.bezierCurveTo(...q[i], ...q[i + 1], ...q[i + 2]); };
  for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) {
    const p = new Path2D(); p.moveTo(x, y * ch);
    sigue(p, H[y * c + x]); sigue(p, V[y * (c + 1) + x + 1]); sigue(p, H[(y + 1) * c + x], true); sigue(p, V[y * (c + 1) + x], true); p.closePath();
    P.push({ i: P.length, x, y, p, borde: !x || !y || x === c - 1 || y === r - 1, sitio: 'bandeja' });
  }
  return P;
}
// Parte del puzle que es de un solo color (cielo, sombras): con muchas piezas, eso no hay quien lo monte
function liso(foto, c, r) {
  const k = 5, t = document.createElement('canvas'); t.width = c * k; t.height = r * k;
  const x = t.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(foto, 0, 0, t.width, t.height);
  const d = x.getImageData(0, 0, t.width, t.height).data; let n = 0;
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) {
    let s = 0, s2 = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const p = ((j * k + v) * t.width + i * k + u) * 4, g = .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2]; s += g; s2 += g * g; }
    if (Math.sqrt(Math.max(0, s2 / (k * k) - (s / (k * k)) ** 2)) < 4) n++;
  }
  return n / (c * r);
}

export default {
  id: 'puzle', fam: 'coord', name: 'Puzle', themed: true, long: true, guarda: true, mio: 1, cabe: 11,
  gen({ lv, theme, recent, mode, pinned }) {
    const n = piezas(lv), g0 = guia(lv);
    // Un puzle a medias se sigue donde se dejó
    const g = mode === 'game' ? aMedias('puzle') : null;
    if (g && sePuedeSeguir(g, pinned)) return { pics: [g.pic], n: g.n, guia: guia(g.lv), sem: g.sem, sigue: g, tema: g.theme, lv: g.lv, viejo: g.viejo, guarda: true, items: [g.pic] };
    // Con muchas piezas hacen falta imágenes llenas de detalle: más cuadros y fotos que escenas dibujadas
    const pics = candidatas(theme, recent, { propia: lv <= 15 ? .5 : .3 });
    return { pics, n, guia: g0, sem: rnd(1e9), tema: theme, lv, guarda: mode === 'game', items: [pics[0]] };
  },
  mount(el, s, done) {
    rules(el, 'Recompón la imagen', 'Arrastra las piezas desde abajo hasta su sitio en el recuadro.');
    const foto = document.createElement('canvas'), base = h('canvas'), hoja = h('div', { class: 'pzb' }, base), vuela = h('div', { class: 'pzv', 'aria-hidden': 'true' });
    const zoom = zoomable(hoja, { max: s.n > 60 ? 5 : 3.2, pan: (e) => !toca(e.clientX, e.clientY) });
    const sitio = fit(zoom, 1, 180), cuenta = h('div', { class: 'count dcuenta' }, 'Cortando las piezas…'), band = h('div', { class: 'pzt' + (s.n > 30 ? ' dos' : '') });
    const bBor = gbtn('Bordes', () => bordes(!solo), 'ghost', 'borde'), bVer = gbtn('Imagen', () => ver(), 'ghost', 'ver');
    el.append(sitio, cuenta, band, gbar(bBor, gbtn('Pista', () => pista(), 'ghost', 'pista'), bVer, terminar(() => acaba(true))), vuela);

    let D = null, it = null, P = [], q = 1, ox = 0, oy = 0, E = 1, sel = null, mano = null, solo = false, pistas = 0, fin = false, viendo = false, msg = 0;
    const T = ancha() ? (s.n > 30 ? 52 : 68) : s.n > 30 ? 42 : 58, k = () => +zoom.dataset.k || 1; // lado de una pieza en la bandeja
    // En pantalla ancha la bandeja está al lado de la mesa y se desliza hacia arriba y abajo; en el móvil, debajo y hacia los lados
    const alLado = () => band.getBoundingClientRect().left > zoom.getBoundingClientRect().right;
    const puestas = () => P.reduce((a, p) => a + (p.sitio === 'fija'), 0);

    // La mesa ocupa todo el hueco libre y el recuadro va centrado: alrededor se pueden dejar piezas
    const mide = () => {
      const r = sitio.getBoundingClientRect(); if (!r.width) return;
      sitio.style.setProperty('--ar', String(r.width / r.height)); hoja.style.height = r.height + 'px';
      if (!D) return;
      q = Math.min(r.width / D.w, r.height / D.h); ox = (r.width - D.w * q) / 2; oy = (r.height - D.h * q) / 2;
      Object.assign(base.style, { left: ox + 'px', top: oy + 'px', width: D.w * q + 'px', height: D.h * q + 'px' });
      for (const p of P) if (p.sitio === 'mesa') posa(p);
    };
    const ojo = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!sitio.isConnected) ojo.disconnect(); else mide(); }) : null;

    async function empieza() {
      let L = s.sigue ? await abre(s.pics[0]).catch(() => null) : null, sigue = s.sigue, mejor = null, pics = s.pics;
      if (s.sigue && !L) { sigue = null; pics = ['esc-plaza']; }
      for (let v = 0; ; v++) {
        if (!L) { L = await primera(pics); const j = pics.indexOf(L.it.id); pics = j < 0 ? [] : pics.slice(j + 1); }
        const ar = clamp(L.W / L.H, .66, 1.5), g = rejilla(s.n, ar), c = g.c, r = g.r, ch = c / ar / r, e = E0 / Math.max(c, r * ch);
        foto.width = Math.round(c * e); foto.height = Math.round(r * ch * e); cubre(foto.getContext('2d'), L, foto.width, foto.height);
        const f = s.n >= 40 && !sigue ? liso(foto, c, r) : 0;
        if (!mejor || f < mejor.f) mejor = { L, c, r, ch, e, f };
        if (mejor.f < .18 || !pics.length || v > 2) break;
        L = null;
      }
      if (!el.isConnected || !sitio.isConnected) return;
      const { c, r, ch, e } = mejor; if (mejor.L !== L) { foto.width = Math.round(c * e); foto.height = Math.round(r * ch * e); cubre(foto.getContext('2d'), mejor.L, foto.width, foto.height); }
      it = mejor.L.it; s.items = [it.id]; E = e; D = { c, r, ch, w: c, h: r * ch };
      P = corta(s.sem, c, r, ch); Object.assign(s, { P, donde: () => ({ q, ox, oy, D }) }); // también para las pruebas automáticas
      base.width = foto.width; base.height = foto.height;
      if (sigue && sigue.f.length === P.length) P.forEach((p) => { if (sigue.f[p.i] === '1') p.sitio = 'fija'; });
      mide(); mesa();
      const rr = azar(s.sem + 7), orden = P.filter((p) => p.sitio !== 'fija').map((p) => [rr(), p]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
      const res = Math.min(300, Math.max(T * 2.6, q * 3, 90)); // píxeles por casilla de cada pieza
      for (const p of orden) { p.c = recorta(p, res); guardaEn(p); }
      dice(sigue && puestas() ? 'Sigues donde lo dejaste' : q < 34 ? adapta('Con dos dedos se amplía') : '');
      if (!still()) [...band.children].slice(0, 16).forEach((b, i) => anim(b, [{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: i * 22 }));
    }

    // ---- Dibujo ----
    // El recuadro: la imagen muy tenue y la silueta de las piezas en los primeros niveles, y lo que ya está colocado
    function mesa() {
      const x = base.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#F3EDE0'; x.fillRect(0, 0, base.width, base.height);
      if (s.guia) { x.globalAlpha = s.guia; x.drawImage(foto, 0, 0); x.globalAlpha = 1; }
      x.setTransform(E, 0, 0, E, 0, 0);
      if (s.lv <= 15) { x.strokeStyle = `rgba(90,78,58,${.3 - s.lv * .012})`; x.lineWidth = 1.1 / q; for (const p of P) x.stroke(p.p); }
      // En los demás, una crucecita en cada esquina: no dice qué pieza va, pero ayuda a no perderse con la mesa ampliada
      else { const g = .07, y1 = D.ch; x.strokeStyle = 'rgba(90,78,58,.3)'; x.lineWidth = .8 / q; x.beginPath(); for (let v = 1; v < D.r; v++) for (let u = 1; u < D.c; u++) { x.moveTo(u - g, v * y1); x.lineTo(u + g, v * y1); x.moveTo(u, v * y1 - g); x.lineTo(u, v * y1 + g); } x.stroke(); }
      for (const p of P) if (p.sitio === 'fija') pinta(x, p, E);
    }
    // Una pieza con su relieve: canto claro arriba y oscuro abajo
    function pinta(x, p, e) {
      x.save(); x.clip(p.p); x.drawImage(foto, 0, 0, D.w, D.h);
      const g = Math.max(.018, 1.1 / e); x.lineJoin = 'round'; x.lineWidth = g * 2;
      x.save(); x.translate(g * .7, g * .7); x.strokeStyle = 'rgba(255,255,255,.42)'; x.stroke(p.p); x.restore();
      x.save(); x.translate(-g * .7, -g * .7); x.strokeStyle = 'rgba(20,14,6,.3)'; x.stroke(p.p); x.restore();
      x.restore(); x.strokeStyle = 'rgba(30,22,12,.45)'; x.lineWidth = Math.max(.01, .7 / e); x.stroke(p.p);
    }
    function recorta(p, e) {
      const c = h('canvas', { class: 'pz' }), x = c.getContext('2d'); c.width = Math.round((1 + 2 * M) * e); c.height = Math.round((D.ch + 2 * M) * e);
      x.setTransform(e, 0, 0, e, (M - p.x) * e, (M - p.y * D.ch) * e);
      x.save(); x.shadowColor = 'rgba(30,20,8,.5)'; x.shadowBlur = .07 * e; x.shadowOffsetY = .03 * e; x.fillStyle = '#8a7a60'; x.fill(p.p); x.restore();
      pinta(x, p, e); return c;
    }

    // ---- Dónde está cada pieza ----
    const mide1 = (p, u) => { p.c.style.width = (1 + 2 * M) * u + 'px'; p.c.style.height = (D.ch + 2 * M) * u + 'px'; };
    // En la bandeja, al principio si vuelve de la mesa
    function guardaEn(p, delante = false) {
      p.sitio = 'bandeja'; if (!p.b) { p.b = h('button', { class: 'pzs', type: 'button', 'aria-label': p.borde ? 'Pieza del borde' : 'Pieza' }); p.b.pieza = p; }
      p.c.style.left = p.c.style.top = ''; mide1(p, T / Math.max(1, D.ch)); p.b.append(p.c); p.b.hidden = solo && !p.borde;
      if (delante) { const l = alLado() ? 'top' : 'left', z = band.getBoundingClientRect()[l] - 4; band.insertBefore(p.b, [...band.children].find((b) => b.getBoundingClientRect()[l] >= z) || null); } else band.append(p.b);
    }
    // Suelta en la mesa. u, v: su esquina, en casillas desde la del recuadro
    const posa = (p) => { mide1(p, q); p.c.style.left = ox + (p.u - M) * q + 'px'; p.c.style.top = oy + (p.v - M) * q + 'px'; };
    function deja(p, u, v) {
      const W = hoja.clientWidth, H = hoja.clientHeight; if (p.b) { p.b.remove(); p.b = null; }
      p.sitio = 'mesa'; p.u = clamp(u, (4 - ox) / q - .4, (W - ox - 4) / q - .6); p.v = clamp(v, (4 - oy) / q - .4, (H - oy - 4) / q - .6 * D.ch); hoja.append(p.c); posa(p);
    }
    function encaja(p, brillo = true) {
      if (p.b) { p.b.remove(); p.b = null; }
      const de = p.sitio === 'mesa' ? { u: p.u, v: p.v } : null; p.sitio = 'fija'; if (sel === p) elige(null);
      const x = base.getContext('2d'); x.setTransform(E, 0, 0, E, 0, 0); touch(); guarda();
      p.u = p.x; p.v = p.y * D.ch; hoja.append(p.c); posa(p);
      const c = p.c, fija = () => { pinta(x, p, E); c.remove(); };
      if (still()) fija(); else anim(c, [{ translate: de ? `${(de.u - p.u) * q}px ${(de.v - p.v) * q}px` : '0 0', filter: 'brightness(1)' }, { translate: '0 0', filter: 'brightness(1.45)', offset: .4 }, { translate: '0 0', filter: 'brightness(1)' }], { duration: brillo ? 380 : 260 }).then(fija);
      const n = puestas(); dice(solo && !P.some((o) => o.borde && o.sitio !== 'fija') ? 'Bordes completos' : '');
      if (solo && !P.some((o) => o.borde && o.sitio === 'bandeja')) bordes(false);
      if (n === P.length) setTimeout(() => acaba(false), 420);
    }
    const guarda = () => { if (s.guarda) set('puzle', { pic: it.id, lv: s.lv, v: s.viejo ? 1 : 2, theme: s.tema, n: s.n, sem: s.sem, f: P.map((p) => +(p.sitio === 'fija')).join('') }); };
    const dice = (t = '') => { cuenta.innerHTML = `<b>${puestas()} de ${P.length} piezas</b>${t ? ` · ${t}` : ''}`; clearTimeout(msg); if (t) msg = setTimeout(() => !fin && dice(), 3200); };

    // De la pantalla a casillas del recuadro
    const aqui = (X, Y) => { const b = hoja.getBoundingClientRect(), z = b.width / hoja.clientWidth; return { u: ((X - b.left) / z - ox) / q, v: ((Y - b.top) / z - oy) / q }; };
    // Pieza suelta bajo el dedo. Las pequeñas se cogen aunque no se acierte del todo
    function toca(X, Y) {
      if (!D || fin) return null; const { u, v } = aqui(X, Y), g = Math.max(0, (20 / (q * k()) - .5)); let b = null, d0 = Infinity;
      for (const p of P) if (p.sitio === 'mesa' && u > p.u - g && u < p.u + 1 + g && v > p.v - g && v < p.v + D.ch + g) { const d = Math.hypot(u - p.u - .5, v - p.v - D.ch / 2); if (d < d0) { d0 = d; b = p; } }
      return b;
    }
    // ¿Está donde le toca? Con las piezas pequeñas se perdona más, porque el dedo las tapa
    const cerca = (p, u, v) => Math.hypot(u - p.x, v - p.y * D.ch) < clamp(13 / (q * k()), .3, .62);

    // ---- Elegir tocando ----
    function elige(p) { if (sel) sel.c.parentElement && (sel.b || sel.c).classList.remove('sel'); sel = p; if (p) { (p.b || p.c).classList.add('sel'); touch(); } }
    function pon(p, u, v) { // con el centro en (u, v)
      elige(null); const a = u - .5, b = v - D.ch / 2;
      if (Math.floor(u) === p.x && Math.floor(v / D.ch) === p.y) { encaja(p); return; }
      deja(p, a, b); anim(p.c, [{ scale: 1.25 }, { scale: 1 }], { duration: 180 });
    }

    // ---- Arrastrar ----
    // d: { p, id, x0, y0, on, alza }. La pieza va un poco por encima del dedo para que se vea dónde cae
    let d = null, raf = 0, espera = 0;
    function coge() {
      const p = d.p, r = p.c.getBoundingClientRect(); clearTimeout(espera); d.on = true; elige(null); if (viendo) ver(); touch();
      d.de = p.sitio; d.dx = (r.left + r.width / 2) - d.x; d.dy = (r.top + r.height / 2) - d.y; p.sitio = 'mano'; if (p.b) p.b.classList.add('hueco');
      const u = q * k(), W = (1 + 2 * M) * u; d.t0 = performance.now(); d.k0 = r.width / W;
      vuela.append(p.c); mide1(p, u); p.c.style.left = p.c.style.top = '0'; p.c.style.transition = ''; sigue();
    }
    function sigue() {
      if (!d || !d.on) return;
      const p = d.p, a = still() ? 1 : clamp((performance.now() - d.t0) / 130, 0, 1), f = vuela.getBoundingClientRect(), u = q * k(), w = (1 + 2 * M) * u, hh = (D.ch + 2 * M) * u;
      const alza = d.tactil ? u * D.ch * .5 + 22 : 0; d.cx = d.x + d.dx * (1 - a); d.cy = d.y + d.dy * (1 - a) - alza * a;
      mide1(p, u); p.c.style.transform = `translate(${d.cx - f.left - w / 2}px,${d.cy - f.top - hh / 2}px) scale(${d.k0 + (1 - d.k0) * a})`;
      // Con la mesa ampliada, al acercarse al borde se desplaza
      if (k() > 1) { const b = zoom.getBoundingClientRect(), m = 26, v = (z, z0, z1) => (z < z0 + m && z > z0 - m ? Math.min(9, (z0 + m - z) / 3) : z > z1 - m && z < z1 + m ? -Math.min(9, (z - z1 + m) / 3) : 0), dentro = d.cy < b.bottom + m; if (dentro) zoom.corre(v(d.cx, b.left, b.right), v(d.cy, b.top, b.bottom)); }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(sigue);
    }
    function suelta(cancela = false) {
      cancelAnimationFrame(raf); clearTimeout(espera); const o = d; d = null; if (!o || !o.on) return;
      const p = o.p, b = zoom.getBoundingClientRect(); p.c.style.transform = ''; if (p.b) p.b.classList.remove('hueco');
      const vuelta = () => { if (o.de === 'mesa') deja(p, p.u, p.v); else guardaEnSitio(p); };
      if (cancela) { vuelta(); return; }
      const { u, v } = aqui(o.cx, o.cy), a = u - .5, w = v - D.ch / 2;
      if (cerca(p, a, w)) { p.sitio = 'mesa'; p.u = a; p.v = w; encaja(p); return; }
      if (o.cy > b.bottom + 6 || (alLado() && o.cx > b.right + 6)) { if (o.de === 'mesa') guardaEn(p, true); else guardaEnSitio(p); return; } // otra vez a la bandeja
      deja(p, a, w);
    }
    const guardaEnSitio = (p) => { p.sitio = 'bandeja'; mide1(p, T / Math.max(1, D.ch)); p.c.style.left = p.c.style.top = ''; p.b.append(p.c); };

    const baja = (e, p) => { if (d || fin || !D || e.button > 0) return; d = { p, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, tactil: e.pointerType !== 'mouse', on: false, t: Date.now() }; };
    band.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.pzs'); if (!b) return; baja(e, b.pieza);
      // Un dedo que se queda quieto también coge la pieza (hacia los lados, la bandeja se desliza)
      if (d) espera = setTimeout(() => { if (d && !d.on) coge(); }, 280);
    });
    hoja.addEventListener('pointerdown', (e) => { if (e.zoomer) return; if (viendo) { ver(); return; } const p = toca(e.clientX, e.clientY); if (p) baja(e, p); else if (sel && !fin) d = { p: null, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; });
    const mueve = (e) => {
      if (!d || e.pointerId !== d.id) return; d.x = e.clientX; d.y = e.clientY; if (d.on || !d.p) return;
      // Con el dedo, a lo largo de la bandeja se desliza y a lo ancho se saca la pieza
      let dx = Math.abs(d.x - d.x0), dy = Math.abs(d.y - d.y0); if (alLado()) [dx, dy] = [dy, dx];
      if (d.p.sitio === 'bandeja' && d.tactil ? dy > 7 && dy > dx * .8 : dx + dy > 7) coge(); else if (dx > 8) clearTimeout(espera);
    };
    const sube = (e) => {
      if (!d || e.pointerId !== d.id) return;
      if (d.on) { d.x = e.clientX; d.y = e.clientY; if (performance.now() - d.t0 < 130) d.t0 = -1e4; sigue(); suelta(); return; }
      const o = d; clearTimeout(espera); d = null; if (Math.hypot(o.x - o.x0, o.y - o.y0) > 10) return;
      if (o.p) { elige(sel === o.p ? null : o.p); if (sel) dice('Toca el recuadro para ponerla'); return; }
      const { u, v } = aqui(e.clientX, e.clientY); if (sel) pon(sel, u, v);
    };
    const nada = (e) => { if (d && e.pointerId === d.id) suelta(true); };
    const oyentes = [['pointermove', mueve], ['pointerup', sube], ['pointercancel', nada]];
    // Se escuchan en la ventana porque el dedo sale de la bandeja; al irse el juego, se quitan solos
    for (const [t, f] of oyentes) window.addEventListener(t, function yo(e) { if (!sitio.isConnected) window.removeEventListener(t, yo); else f(e); });
    band.addEventListener('touchmove', (e) => { if (d && d.on && e.cancelable) e.preventDefault(); }, { passive: false });
    band.addEventListener('contextmenu', (e) => e.preventDefault());

    // ---- Botones ----
    function bordes(si) {
      if (!D || fin) return; if (si && !P.some((p) => p.borde && p.sitio === 'bandeja')) { dice('Ya no quedan bordes en la bandeja'); return; }
      solo = si; setLab(bBor, solo ? 'Todas' : 'Bordes'); bBor.setAttribute('aria-pressed', String(solo)); for (const p of P) if (p.b) p.b.hidden = solo && !p.borde; band.scrollTo(0, 0); if (sel && sel.b && sel.b.hidden) elige(null);
    }
    function ver() { if (!D || fin) return; viendo = !viendo; setLab(bVer, viendo ? 'Volver' : 'Imagen'); if (viendo) { const o = h('canvas', { class: 'cver' }); o.width = foto.width; o.height = foto.height; o.getContext('2d').drawImage(foto, 0, 0); o.style.cssText += base.style.cssText; hoja.append(o); anim(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); } else hoja.querySelectorAll('.cver').forEach((o) => o.remove()); }
    // Una pieza y su sitio. Si no hay ninguna elegida, una que toque con lo que ya está puesto
    function pista() {
      if (!D || fin || d) return; if (viendo) ver();
      const libre = P.filter((p) => p.sitio !== 'fija' && !(p.b && p.b.hidden)), fija = (x, y) => x >= 0 && y >= 0 && x < D.c && y < D.r && P[y * D.c + x].sitio === 'fija';
      const p = sel || libre.map((o) => [(fija(o.x - 1, o.y) + fija(o.x + 1, o.y) + fija(o.x, o.y - 1) + fija(o.x, o.y + 1)) * 2 + o.borde, o]).sort((a, b) => b[0] - a[0])[0]?.[1]; if (!p) return;
      pistas++; if (sel !== p) elige(p); if (p.b) band.scrollTo({ left: p.b.offsetLeft - band.clientWidth / 2 + p.b.offsetWidth / 2, top: p.b.offsetTop - band.clientHeight / 2 + p.b.offsetHeight / 2, behavior: still() ? 'auto' : 'smooth' });
      hoja.querySelectorAll('.pzh').forEach((o) => o.remove());
      const o = h('i', { class: 'pzh', style: { left: ox + p.x * q + 'px', top: oy + p.y * D.ch * q + 'px', width: q + 'px', height: D.ch * q + 'px' } }); hoja.append(o); setTimeout(() => o.remove(), 3600);
      zoom.reveal(o); dice('Va en el hueco marcado');
    }
    function acaba(dejado) {
      if (fin || !D) return; suelta(true); const n = puestas(), N = P.length; fin = true; if (s.guarda) del('puzle'); elige(null); zoom.reset(); hoja.querySelectorAll('.cver,.pzh').forEach((o) => o.remove());
      cuenta.innerHTML = dejado ? 'Así era la imagen completa' : '<b>¡Puzle terminado!</b>';
      // Desaparecen los cortes y queda la imagen
      const o = h('canvas', { class: 'cver' }); o.width = foto.width; o.height = foto.height; o.getContext('2d').drawImage(foto, 0, 0); o.style.cssText += base.style.cssText; hoja.append(o);
      anim(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: dejado ? 0 : 250 }); if (!dejado) burst(hoja, { n: 26, spread: 150, delay: 200 });
      const nota = dejado ? .9 * n / N : Math.max(.7, 1 - Math.max(0, pistas - 1) * 1.5 / N);
      setTimeout(() => done({ score: nota, text: dejado ? `Has colocado ${n} de ${N} piezas.` : `¡Las ${N} piezas en su sitio!`, item: ficha(it) }), dejado ? 1700 : 1700);
    }

    mide(); if (ojo) ojo.observe(sitio);
    empieza().catch((e) => { console.warn(e); done({ score: 0, text: 'No se ha podido preparar el puzle.' }); });
  },
};
