// Colorear por números. Las zonas salen de la propia imagen (js/zonas.js) y, al tocarlas, aparece en ellas la imagen de
// verdad, no un color plano: cuando se termina, el dibujo es exactamente el original.
// Hay dos lienzos: abajo, lo ya coloreado; encima, líneas, números y zonas del color elegido, que se vuelven a trazar
// cada vez que se amplía o se mueve para que siempre se vean nítidos.
import { h, tap, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar, setLab } from '../botones.js';
import { candidatas, sePuedeSeguir, abre, primera, cubre, ficha } from '../laminas.js';
import { dibujo } from '../zonas.js';
import { set, del } from '../store.js';
import { clamp, pick } from '../util.js';
import { suave } from '../niveles.js';
import { aMedias } from '../medias.js';
import { still, anim, pop, burst, touch } from '../anim.js';

// Por nivel: detalle del dibujo (celdas del lado largo), zonas que se buscan, colores y radio mínimo de una zona
// (de cinco en cinco niveles; en los de en medio, lo que toca entre uno y otro)
const DETALLE = [170, 200, 220, 240, 260, 280, 300, 320, 340, 360], ZONAS = [45, 75, 95, 120, 150, 185, 225, 270, 320, 380], COLORES = [10, 14, 16, 18, 20, 22, 25, 28, 31, 34];
export const fino = (lv) => [Math.round(suave(DETALLE, lv)), Math.round(suave(ZONAS, lv)), Math.round(suave(COLORES, lv)), lv <= 20 ? 1.7 : 1.4];
const PAPEL = '#FFFDF7', MAX = 6;

// El dibujo se prepara en segundo plano; si el navegador no puede, aquí mismo
function prepara(d, w, h2, o) {
  return new Promise((ok, mal) => {
    const aqui = () => { try { ok(dibujo(d, w, h2, o)); } catch (e) { mal(e); } };
    try {
      const t = new Worker(new URL('../zonas-taller.js', import.meta.url), { type: 'module' });
      t.onmessage = (e) => { t.terminate(); if (e.data.ok) ok(e.data.ok); else aqui(); };
      t.onerror = (e) => { e.preventDefault(); t.terminate(); aqui(); };
      t.postMessage({ d, w, h: h2, o });
    } catch (e) { aqui(); }
  });
}

export default {
  id: 'colorear', fam: 'mem', name: 'Colorear por números', themed: true, long: true, guarda: true, mio: 1, cabe: 7,
  gen({ lv, theme, recent, mode, pinned }) {
    const f = fino(lv);
    // Un dibujo a medias se sigue donde se dejó
    const g = mode === 'game' ? aMedias('colorear') : null;
    if (g && sePuedeSeguir(g, pinned)) return { pics: [g.pic], z: g.z, sigue: g, tema: g.theme, lv: g.lv, viejo: g.viejo, guarda: true, items: [g.pic] };
    // Las escenas dibujadas, con contornos limpios, salen más; los cuadros, sobre todo en los niveles altos
    const pics = candidatas(theme, recent, { propia: lv <= 15 ? .75 : lv <= 30 ? .55 : .4 });
    return { pics, z: f, tema: theme, lv, guarda: mode === 'game', items: [pics[0]] };
  },
  mount(el, s, done) {
    rules(el, 'Colorea por números', 'Elige un color abajo y toca las zonas con su número.');
    const base = h('canvas'), tinta = h('canvas', { class: 'cbt' }), hoja = h('div', { class: 'cbn' }, base, tinta);
    const zoom = zoomable(hoja, { max: MAX, onZoom: () => traza() });
    const sitio = fit(zoom, 1, 200), cuenta = h('div', { class: 'count dcuenta' }, 'Preparando el dibujo…'), pal = h('div', { class: 'cpal' });
    const barra = gbar();
    el.append(sitio, cuenta, pal, barra);

    let D = null, it = null, sel = 0, hechas = null, falta = [], malos = 0, fin = false, via = null, viendo = false, msg = 0;
    let q = 1, ox = 0, oy = 0;              // dónde está la imagen en la hoja: píxeles por celda y esquina
    let bk = 1, sombra = null;              // píxeles del lienzo de abajo por celda; imagen a ese tamaño
    const n = () => falta.reduce((a, b) => a + b, 0), css = () => +zoom.dataset.k || 1;

    // La hoja ocupa todo el hueco libre y la imagen va centrada dentro: así, al ampliar, se aprovecha entero
    const mide = () => {
      const r = sitio.getBoundingClientRect(); if (!r.width) return;
      sitio.style.setProperty('--ar', String(r.width / r.height)); hoja.style.height = r.height + 'px';
      if (!D) return;
      q = Math.min(r.width / D.w, r.height / D.h); ox = (r.width - D.w * q) / 2; oy = (r.height - D.h * q) / 2;
      Object.assign(base.style, { left: ox + 'px', top: oy + 'px', width: D.w * q + 'px', height: D.h * q + 'px' });
      traza();
    };
    const ojo = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!sitio.isConnected) ojo.disconnect(); else mide(); }) : null;

    async function empieza(pics, sigue = null) {
      cuenta.textContent = 'Preparando el dibujo…'; D = null; fin = false; malos = 0;
      let L = null;
      for (;;) {
        L = sigue ? await abre(pics[0]).catch(() => primera(pics)) : await primera(pics);
        if (sigue && L.it.id !== sigue.pic) sigue = null; // no se ha podido cargar la de la otra vez
        const ar = clamp(L.W / L.H, .62, 1.7), [G, zonas, colores, fina] = s.z, w = ar >= 1 ? G : Math.round(G * ar), hh = Math.round(w / ar);
        const c = document.createElement('canvas'), px = (e) => { c.width = w * e; c.height = hh * e; const x = c.getContext('2d', { willReadFrequently: e === 1 }); cubre(x, L, c.width, c.height); return x; };
        try {
          const d = await prepara(px(1).getImageData(0, 0, w, hh).data, w, hh, { zonas, colores, fina });
          if (d.n < zonas * .3 && !sigue && pics.length > 1) { pics = pics.slice(pics.indexOf(L.it.id) + 1); continue; } // casi lisa: no da para un dibujo
          bk = Math.min(6, Math.max(3, 1500 / Math.max(w, hh))); px(bk); sombra = c; D = d; it = L.it; s.items = [it.id]; break;
        } catch (e) { console.warn(e); if (it === L.it) throw e; it = L.it; pics = pics.slice(1).concat('esc-plaza'); }
      }
      if (fin || !el.isConnected || !sitio.isConnected) return;
      D.via = D.de.map((an) => { const p = new Path2D(); for (const a of an) { let uno = true; for (const [l, z] of a) { const P = D.linea[l].p, m = P.length / 2; for (let j = 0; j < m; j++) { const i = 2 * (z > 0 ? j : m - 1 - j); if (uno) { p.moveTo(P[i], P[i + 1]); uno = false; } else p.lineTo(P[i], P[i + 1]); } } p.closePath(); } return p; });
      hechas = new Uint8Array(D.n); falta = D.colores.map(() => 0); for (let r = 0; r < D.n; r++) falta[D.num[r]]++;
      D.total = falta.slice(); s.D = D; s.donde = () => ({ q, ox, oy, sel, falta }); // también para las pruebas automáticas
      base.width = sombra.width; base.height = sombra.height;
      const x = base.getContext('2d'); x.fillStyle = PAPEL; x.fillRect(0, 0, base.width, base.height); via = x.createPattern(sombra, 'no-repeat');
      if (sigue && sigue.n === D.n) for (let r = 0; r < D.n; r++) if (sigue.f[r] === '1') { hechas[r] = 1; falta[D.num[r]]--; llena(r); }
      sel = falta.findIndex((c) => c > 0);
      if (sel < 0) { hechas.fill(0); falta = D.total.slice(); sel = 0; x.fillStyle = PAPEL; x.fillRect(0, 0, base.width, base.height); }
      zoom.reset(); botones(!!sigue && sigue.n === D.n); pinta(); mide(); dice(sigue && sigue.n === D.n ? 'Sigues donde lo dejaste' : '');
      anim(hoja, [{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], { duration: 320 });
    }

    // ---- Lo coloreado ----
    // Una zona entera, con un borde mínimo para que no quede una rendija entre dos ya coloreadas
    const llena = (r) => { const x = base.getContext('2d'); x.save(); x.scale(bk, bk); via.setTransform(new DOMMatrix().scale(1 / bk)); x.fillStyle = x.strokeStyle = via; x.lineWidth = .5; x.lineJoin = 'round'; x.fill(D.via[r], 'evenodd'); x.stroke(D.via[r]); x.restore(); };
    // El color se extiende en círculo desde donde se ha tocado
    const brota = (r, cx, cy) => {
      if (still()) { llena(r); return; }
      let R = 0; for (const a of D.de[r]) for (const [l] of a) { const P = D.linea[l].p; for (let i = 0; i < P.length; i += 2) R = Math.max(R, Math.hypot(P[i] - cx, P[i + 1] - cy)); }
      const t0 = performance.now(), ms = Math.min(520, 160 + R * q * css() * 1.4), de = D;
      const paso = (t) => {
        if (D !== de || fin) return; const k = Math.min(1, (t - t0) / ms); if (k >= 1 || !base.isConnected) { llena(r); return; }
        const x = base.getContext('2d'); x.save(); x.scale(bk, bk); x.clip(D.via[r], 'evenodd'); x.beginPath(); x.arc(cx, cy, Math.max(.1, (R + 1) * (1 - (1 - k) ** 2)), 0, 7); x.clip(); x.drawImage(sombra, 0, 0, D.w, D.h); x.restore(); requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };

    // ---- Líneas y números de la parte que se ve ----
    function traza(aviso = 0) {
      if (!D || !tinta.isConnected) return;
      const k = css(), a = zoom.getBoundingClientRect(), b = hoja.getBoundingClientRect(), W = a.width, H = a.height;
      // Ventana visible, en píxeles de la hoja, con margen para que al arrastrar no falten líneas
      const m = k > 1 ? .35 : 0, vw = W / k, vh = H / k, x0 = Math.max(0, (a.left - b.left) / k - vw * m), y0 = Math.max(0, (a.top - b.top) / k - vh * m), x1 = Math.min(W, (a.right - b.left) / k + vw * m), y1 = Math.min(H, (a.bottom - b.top) / k + vh * m);
      const e = Math.min(Math.min(3, window.devicePixelRatio || 1) * k, 2200 / Math.max(x1 - x0, y1 - y0));
      Object.assign(tinta.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      tinta.width = Math.round((x1 - x0) * e); tinta.height = Math.round((y1 - y0) * e);
      const x = tinta.getContext('2d'); if (fin || viendo) return;
      const z = q * e; x.setTransform(z, 0, 0, z, (ox - x0) * e, (oy - y0) * e);
      const u = 1 / (q * k); // un píxel de pantalla, en celdas
      for (let r = 0; r < D.n; r++) if (!hechas[r] && D.num[r] === sel) { x.fillStyle = aviso % 2 ? 'rgba(201,138,28,.75)' : 'rgba(226,178,88,.38)'; x.fill(D.via[r], 'evenodd'); }
      x.beginPath();
      for (const l of D.linea) { if ((l.a < 0 || hechas[l.a]) && (l.b < 0 || hechas[l.b])) continue; const P = l.p; x.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) x.lineTo(P[i], P[i + 1]); }
      x.strokeStyle = '#94897A'; x.lineWidth = .9 * u; x.lineJoin = 'round'; x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let r = 0; r < D.n; r++) {
        if (hechas[r]) continue;
        const mio = D.num[r] === sel, f = Math.min(15, D.ra[r] * 1.15 / u); if (f < (mio ? 6 : 7)) continue;
        x.font = `${mio ? 700 : 500} ${f * u}px Figtree, system-ui, sans-serif`; x.fillStyle = mio ? '#15233F' : '#6F6759';
        x.fillText(String(D.num[r] + 1), D.at[r] % D.w + .5, Math.floor(D.at[r] / D.w) + .55);
      }
    }

    // ---- Paleta ----
    const bot = [];
    function pinta() {
      pal.innerHTML = ''; bot.length = 0;
      D.colores.forEach((c, i) => {
        const b = h('button', { class: 'cp', type: 'button', 'aria-label': `Color ${i + 1}`, style: { '--c': `rgb(${c.rgb})`, '--t': c.l > 62 ? '#1B2438' : '#FFFFFF' } }, h('i', {}, String(i + 1)));
        tap(b, () => elige(i), 60); bot.push(b); pal.append(b); marcaP(i);
      });
      elige(sel, false);
    }
    const marcaP = (i) => { bot[i].style.setProperty('--p', `${Math.round((1 - falta[i] / D.total[i]) * 100)}%`); bot[i].hidden = !falta[i]; };
    function elige(i, dib = true) {
      sel = i; bot.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      const b = bot[i]; if (b) pal.scrollTo({ left: b.offsetLeft - pal.clientWidth / 2 + b.offsetWidth / 2, behavior: dib && !still() ? 'smooth' : 'auto' });
      if (dib) traza();
    }
    const dice = (t = '') => { const T = D.n, f = T - n(); cuenta.innerHTML = `<b>${f} de ${T} zonas</b>${t ? ` · ${t}` : ''}`; clearTimeout(msg); if (t) msg = setTimeout(() => D && !fin && dice(), 2600); };
    const guarda = () => { if (s.guarda) set('colorear', { pic: it.id, lv: s.lv, v: s.viejo ? 1 : 2, theme: s.tema, z: s.z, n: D.n, f: hechas.join('') }); };

    // ---- Tocar ----
    hoja.addEventListener('click', (e) => {
      if (!D || fin || viendo) return;
      const b = hoja.getBoundingClientRect(), k = b.width / hoja.clientWidth, cx = ((e.clientX - b.left) / k - ox) / q, cy = ((e.clientY - b.top) / k - oy) / q;
      if (cx < -2 || cy < -2 || cx > D.w + 2 || cy > D.h + 2) return;
      const en = (x, y) => D.R[clamp(Math.floor(y), 0, D.h - 1) * D.w + clamp(Math.floor(x), 0, D.w - 1)];
      let r = en(cx, cy);
      // El dedo tapa las zonas pequeñas: si justo al lado hay una del color elegido, es esa
      if (hechas[r] || D.num[r] !== sel) {
        const R = 11 / (q * k); let d0 = Infinity;
        for (let y = -R; y <= R; y += .8) for (let x = -R; x <= R; x += .8) { const d = Math.hypot(x, y); if (d > R || d >= d0) continue; if (cx + x < 0 || cy + y < 0 || cx + x >= D.w || cy + y >= D.h) continue; const t = en(cx + x, cy + y); if (!hechas[t] && D.num[t] === sel) { d0 = d; r = t; } }
      }
      if (hechas[r]) return;
      if (D.num[r] !== sel) { malos++; dice(`Esa zona es del ${D.num[r] + 1}`); const o = bot[D.num[r]]; if (o) pop(o, { to: 1.15 }); return; }
      hechas[r] = 1; falta[sel]--; brota(r, cx, cy); touch(); marcaP(sel); guarda();
      if (!sinVer) botones(false);
      if (!falta[sel]) {
        const que = sel + 1, sig = [...falta.keys()].map((i) => (sel + 1 + i) % falta.length).find((i) => falta[i] > 0);
        if (sig == null) { acaba(false); return; }
        elige(sig, false); dice(`Terminado el ${que}`);
      } else dice();
      traza();
    });

    function acaba(dejado) {
      if (fin) return;
      if (!D) { fin = true; done({ score: 0, text: 'El dibujo todavía no estaba listo.' }); return; } // «Terminar» mientras se prepara
      const T = D.n, f = T - n();
      fin = true; viendo = false; zoom.reset(); if (s.guarda) del('colorear');
      cuenta.innerHTML = dejado ? 'Así era la imagen completa' : '<b>¡Dibujo terminado!</b>';
      // Las líneas se van y aparece la imagen entera
      const x = base.getContext('2d'), o = h('canvas', { class: 'creveal' }); o.width = base.width; o.height = base.height; o.getContext('2d').drawImage(base, 0, 0); o.style.cssText += base.style.cssText;
      x.drawImage(sombra, 0, 0); base.after(o); tinta.width = tinta.height = 1;
      anim(o, [{ opacity: 1 }, { opacity: 0 }], { duration: dejado ? 1100 : 700, delay: 150 }).then(() => o.remove());
      if (!dejado) burst(hoja, { n: 26, spread: 150, delay: 300 });
      const nota = dejado ? .9 * f / T : Math.max(.85, 1 - Math.max(0, malos - 3) * .01);
      setTimeout(() => done({ score: nota, text: dejado ? `Has coloreado ${f} de ${T} zonas.` : `¡Las ${T} zonas coloreadas!`, item: ficha(it) }), dejado ? 1900 : 1500);
    }

    // ---- Botones ----
    let sinVer = true; // mientras se ofrece «Otro dibujo», al volver a uno que se dejó a medias
    const donde = () => {
      if (!D || fin) return; if (viendo) ver();
      const l = []; for (let r = 0; r < D.n; r++) if (!hechas[r] && D.num[r] === sel) l.push(r);
      // Si son pequeñas, se acerca a una de ellas
      const g = l.reduce((a, r) => (D.ra[r] > D.ra[a] ? r : a), l[0]), k = 9 / (D.ra[g] * q);
      if (k > 1.3 || css() > 1) { const r = l.length > 1 ? pick(l) : g, z = clamp(Math.max(k, css()), 1, MAX); zoom.ir(z, ox + (D.at[r] % D.w + .5) * q, oy + (Math.floor(D.at[r] / D.w) + .5) * q); }
      let i = 0; const iv = setInterval(() => { i++; traza(i); if (i > 4) { clearInterval(iv); traza(); } }, 260);
    };
    const bVer = gbtn('Ver la imagen', () => ver(), 'ghost', 'ver');
    const ver = () => { if (!D || fin) return; viendo = !viendo; setLab(bVer, viendo ? 'Volver' : 'Ver la imagen'); if (viendo) { const o = h('canvas', { class: 'cver' }); o.width = sombra.width; o.height = sombra.height; o.getContext('2d').drawImage(sombra, 0, 0); o.style.cssText += base.style.cssText; base.after(o); } else hoja.querySelectorAll('.cver').forEach((o) => o.remove()); traza(); };
    const otro = gbtn('Otro dibujo', () => { if (!D) return; del('colorear'); s.sigue = null; s.pics = candidatas(s.tema, new Set([it.id, ...s.items]), { propia: .5 }); s.items = [s.pics[0]]; empieza(s.pics).catch(() => {}); }, 'ghost', 'cambiar');
    function botones(vuelve) { sinVer = !vuelve; barra.replaceChildren(gbtn('Buscar zonas', donde, 'ghost', 'pista'), vuelve ? otro : bVer, terminar(() => acaba(true))); }
    botones(false); mide(); if (ojo) ojo.observe(sitio);
    empieza(s.pics, s.sigue).catch((e) => { console.warn(e); done({ score: 0, text: 'No se ha podido preparar el dibujo.' }); });
  },
};
