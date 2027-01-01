// Las diferencias: dos láminas casi iguales. Lo que cambia son cosas de la propia escena —algo que aparece o desaparece,
// que se mueve o que es de otro color—, nunca manchas puestas encima (ver js/laminas.js).
import { h, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { propias, lamina, trazo, svgDe, carga, ficha } from '../laminas.js';
import { pick, shuffle, clamp, esc, cap, listaY } from '../util.js';
import { escalera, peldano, azar } from '../niveles.js';
import { anim, pop, burst } from '../anim.js';

// Cuántas hay por nivel y cuántas de cada clase: fáciles de ver, medias y sutiles
// (f, m y s). Con decimales, unas veces una más y otras una menos
export const NIVELES = escalera({ f: 4, m: 1, s: 0 }, `
  ${'f-.2,m+.2 '.repeat(5)} ${'f-.2,m+.2,s+.2 '.repeat(5)} ${'f-.1,m+.1 '.repeat(5)} ${'f-.1,m+.1,s+.2 '.repeat(5)} ${'s+.2 '.repeat(5)}
  ${'f-.2,s+.2 '.repeat(5)} ${'s+.2 '.repeat(5)} ${'m-.2,s+.4 '.repeat(5)} ${'m-.2,s+.6 '.repeat(5)} ${'m-.25,s+.5 '.repeat(4)}`);

// Todas las diferencias posibles de una lámina: { k, nv, que, box: [[x0, y0, x1, y1]…] }
const cambios = (it) => (it.esc ? it.esc.dif.map(([k, nv, que, box]) => ({ k, nv, que, box })) : it.cua.dif.map((d) => ({ k: d.k, nv: d.nv, que: d.que, box: [d.box], at: d.at, src: d.src })));
const chocan = (a, b, m) => a.box.some((p) => b.box.some((q) => p[0] < q[2] + m && q[0] < p[2] + m && p[1] < q[3] + m && q[1] < p[3] + m));

function reparte(it, lv) {
  const E = peldano(lv, NIVELES), todos = shuffle(cambios(it)), mez = [azar(E.f), azar(E.m), azar(E.s)], k = mez.reduce((a, b) => a + b), sel = [];
  const cabe = (d) => !sel.includes(d) && !sel.some((x) => chocan(x, d, 14));
  mez.forEach((n, i) => { for (const d of todos) { if (!n) break; if (d.nv === i + 1 && cabe(d)) { sel.push(d); n--; } } });
  // Si no hay bastantes de una clase, se completa con las que más se le parezcan
  const orden = E.s >= 2 ? [3, 2, 1] : [1, 2, 3];
  for (const nv of orden) for (const d of todos) { if (sel.length >= k) break; if (d.nv === nv && cabe(d)) sel.push(d); }
  const lados = shuffle(sel.map((_, i) => i % 2));
  // Otros cambios, iguales en las dos: así la misma lámina no sale siempre igual
  const fondo = todos.filter((d) => !sel.includes(d) && !sel.some((x) => chocan(x, d, 4)) && Math.random() < .35).map((d) => d.k);
  return { pic: it.id, dif: sel.map((d, i) => ({ ...d, lado: lados[i] })), fondo };
}

// Dibujo de cada lado. Devuelve [svg de arriba, svg de abajo] y el tamaño de la lámina
async function pinta(s) {
  const it = lamina(s.pic), sale = (d, l) => d.lado === l;
  if (it.esc) {
    const d = await trazo(it.esc), val = Object.fromEntries(d.dif.map(([k, v]) => [k, v])), W = d.W, H = d.H;
    const o = (l) => Object.fromEntries([...s.fondo, ...s.dif.filter((x) => sale(x, l)).map((x) => x.k)].map((k) => [k, val[k]]));
    return { it, W, H, svg: [svgDe(d, o(0), 'a'), svgDe(d, o(1), 'b')] };
  }
  const c = it.cua, [a, b] = await Promise.all([carga(c.img), carga(c.par)]), pz = Object.fromEntries(c.dif.map((d) => [d.k, d]));
  const trozo = ({ at, src }) => `<svg x="${at[0]}" y="${at[1]}" width="${src[2]}" height="${src[3]}" viewBox="${src.join(' ')}"><image href="${b.src}" width="${b.naturalWidth}" height="${b.naturalHeight}"/></svg>`;
  const lado = (l) => `<svg viewBox="0 0 ${c.W} ${c.H}" width="100%" height="100%" aria-hidden="true"><image href="${a.src}" width="${c.W}" height="${c.H}"/>${[...s.fondo.map((k) => pz[k]), ...s.dif.filter((d) => sale(d, l))].map(trozo).join('')}</svg>`;
  return { it, W: c.W, H: c.H, svg: [lado(0), lado(1)] };
}

export default {
  id: 'diferencias', fam: 'mem', name: 'Las diferencias', themed: true,
  gen({ lv, theme, recent }) {
    let l = propias(theme); if (!l.length) l = propias();
    const f = l.filter((x) => !recent.has(x.id));
    const it = pick(f.length ? f : l);
    return { ...reparte(it, lv), lv, items: [it.id] };
  },
  mount(el, s, done) {
    rules(el, `Encuentra las ${s.dif.length} diferencias`, 'Toca en cualquiera de las dos imágenes donde veas algo distinto.');
    const caja = () => { const lay = h('div', { class: 'dlay' }), box = h('div', { class: 'dbox' }, lay); return { box, lay }; };
    const A = caja(), B = caja(), wrap = h('div', { class: 'diffs' }, A.box, B.box);
    const zoom = zoomable(wrap, { panes: [A.box, B.box], max: 5 });
    const ancha = innerWidth > innerHeight * 1.05; // en una pantalla apaisada, una al lado de la otra
    wrap.classList.toggle('lado', ancha);
    const sitio = fit(zoom, 1.4 / 2.05, 220, ancha ? 1100 : 560);
    const cuenta = h('div', { class: 'count dcuenta' }, 'Preparando las láminas…');
    let L = null, fin = false, fallos = 0, pistas = 0; const vistas = new Set();
    const dice = (t) => { cuenta.innerHTML = `Encontradas: <b>${vistas.size} de ${s.dif.length}</b>${t ? ` · ${esc(t)}` : ''}`; };

    (async () => {
      try { L = await pinta(s); } catch (e) { // sin conexión y con el cuadro sin guardar: una escena dibujada
        const tema = (lamina(s.pic) || {}).theme, l = propias(tema).filter((x) => x.esc);
        Object.assign(s, reparte(pick(l.length ? l : propias().filter((x) => x.esc)), s.lv)); L = await pinta(s);
      }
      if (!el.isConnected && !wrap.isConnected) return;
      [A, B].forEach((x, i) => { x.box.style.aspectRatio = `${L.W}/${L.H}`; x.lay.innerHTML = L.svg[i]; anim(x.box, [{ opacity: 0, translate: '0px 14px' }, { opacity: 1, translate: '0px 0px' }], { duration: 380, delay: i * 90 }); });
      const ar = L.W / L.H; sitio.style.setProperty('--ar', String(ancha ? 2.03 * ar : ar / (2 + .03 * ar)));
      dice();
    })();

    // Anillo alrededor de cada sitio que cambia, en las dos láminas
    const marca = (d, cls = '') => {
      const min = 34 * L.W / A.box.clientWidth; // que en pantalla nunca sea diminuto
      for (const x of [A, B]) for (const b of d.box) {
        const w = Math.max(min, b[2] - b[0] + min * .5), hh = Math.max(min, b[3] - b[1] + min * .5);
        const g = h('i', { class: 'dring ' + cls, style: { left: (b[0] + b[2]) / 2 / L.W * 100 + '%', top: (b[1] + b[3]) / 2 / L.H * 100 + '%', width: w / L.W * 100 + '%', height: hh / L.H * 100 + '%' } });
        x.lay.append(g); anim(g, [{ scale: 1.8, opacity: 0 }, { scale: .94, opacity: 1, offset: .7 }, { scale: 1, opacity: 1 }], { duration: 380 });
        if (!cls) burst(g, { n: 9, delay: 240 });
      }
    };
    const acaba = (dejado) => {
      if (fin || !L) return; fin = true; zoom.reset();
      const quedan = s.dif.filter((d) => !vistas.has(d)), n = s.dif.length;
      quedan.forEach((d) => marca(d, 'miss'));
      const nota = vistas.size / n - .4 * pistas / n - Math.min(.3, Math.max(0, fallos - 2) * .03);
      const falta = quedan.slice(0, 5).map((d) => esc(d.que)), mas = quedan.length - falta.length; if (mas > 0) falta.push(`${mas} más`);
      const extra = [fallos > 2 ? `${fallos} toques de más` : '', pistas ? `${pistas} ${pistas === 1 ? 'pista' : 'pistas'}` : ''].filter(Boolean);
      const text = !quedan.length ? `¡Las ${n} encontradas!${extra.length ? ` Con ${extra.join(' y ')}.` : ''}` : `Has encontrado ${vistas.size} de ${n}. ${quedan.length === 1 ? 'Faltaba' : 'Faltaban'}: ${listaY(falta)}.`;
      setTimeout(() => done({ score: clamp(nota, 0, 1), text, item: ficha(L.it) }), dejado ? 1700 : 800);
    };
    const toca = (e, x) => {
      if (!L || fin) return;
      const r = x.lay.getBoundingClientRect(), k = L.W / r.width, px = (e.clientX - r.left) * k, py = (e.clientY - r.top) * k; // en medidas de la lámina
      // El dedo no es tan fino: vale cerca de la caja, y más cuanto más pequeña sea
      const a = s.dif.filter((d) => !vistas.has(d)).map((d) => {
        const q = d.box.map((b) => { const m = k * Math.max(9, (46 - Math.min(b[2] - b[0], b[3] - b[1]) / k) / 2); return Math.hypot(Math.max(b[0] - px, 0, px - b[2]), Math.max(b[1] - py, 0, py - b[3])) / m; });
        return { d, q: Math.min(...q) };
      }).filter((o) => o.q <= 1).sort((o, p) => o.q - p.q)[0];
      if (a) {
        vistas.add(a.d); marca(a.d); dice(cap(a.d.que)); pop(cuenta, { to: 1.08 });
        if (vistas.size === s.dif.length) acaba(false);
        return;
      }
      // Tocar otra vez una ya encontrada no es un fallo
      if ([...vistas].some((d) => d.box.some((b) => px > b[0] - 14 * k && px < b[2] + 14 * k && py > b[1] - 14 * k && py < b[3] + 14 * k))) return;
      fallos++;
      const z = +zoom.dataset.k || 1, m = h('i', { class: 'dmiss', style: { left: px / L.W * 100 + '%', top: py / L.H * 100 + '%', scale: String(1 / z) } }); x.lay.append(m); setTimeout(() => m.remove(), 700);
    };
    for (const x of [A, B]) x.box.addEventListener('click', (e) => toca(e, x));
    const pista = () => {
      if (!L || fin) return;
      const quedan = s.dif.filter((d) => !vistas.has(d)); if (!quedan.length) return;
      pistas++; zoom.reset();
      // Una zona amplia en la que hay una, pero no en el centro
      const b = pick(quedan).box[0], R = .17 * L.W, g = () => (Math.random() - .5) * R * .9;
      const cx = clamp((b[0] + b[2]) / 2 + g(), R * .8, L.W - R * .8), cy = clamp((b[1] + b[3]) / 2 + g(), R * .8, L.H - R * .8);
      for (const x of [A, B]) { const i = h('i', { class: 'dpista', style: { left: cx / L.W * 100 + '%', top: cy / L.H * 100 + '%', width: 2 * R / L.W * 100 + '%', height: 2 * R / L.H * 100 + '%' } }); x.lay.append(i); setTimeout(() => i.remove(), 3200); }
      dice('Hay una por aquí');
    };
    el.append(sitio, cuenta, gbar(gbtn('Pista', pista, 'ghost', 'pista'), terminar(() => acaba(true))));
  },
};
