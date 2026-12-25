// Si el aparato no puede mostrar 3D: el pueblo visto en un plano sencillo, con las mismas funciones que la vista 3D.
// Se toca para elegir y para colocar; las calles y las casas sin cuadrícula salen con su forma, y se pueden cambiar, mover y quitar.
import { h, tap } from './ui.js';
import { mide } from './libre/plazas.js';
import { N, K_ERMITA, STREETS, byId, dims, cells, plantaDe, terrain, recinto, enErmita, parcelXY, PS } from './pueblo-datos.js';
import { TIPOS, CASILLA, eje, esPlaza, porSuelos } from './libre/trazado.js';
import { callejero, aMetros } from './pueblo-calles.js';
import { FIRMES, firmesDe } from './libre/firmes.js';

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', S = 14; // lado de una casilla en el plano
const EDIFICIO = { casas: '#F4F0E7', servicios: '#C9DCE6', comercio: '#EBCFA8', ocio: '#F1E3C2', iglesias: '#E6D3DC', campo: '#D8C59C', jardin: '#A9C48E' };
const VIA = { camino: '#D9C79F', calle: '#C1B191', paseo: '#E3D8C2', carretera: '#77787B', callejon: '#CBBB9A', ancha: '#8E8C87', avenida: '#83827F', plaza: '#E8DCC0' }, ACERA = '#DDD5C3';
const BIEN = 'rgba(63,166,107,.7)', MAL = 'rgba(210,73,58,.7)';
const px = (v) => (v / CASILLA + N / 2) * S, metro = (c) => (c - N / 2) * CASILLA; // de metros al plano, y de casillas a metros

export function planoLlano(stage, opts) {
  const cv = h('canvas', { width: N * S, height: N * S, class: 'pv-plan' }), wrap = h('div', { class: 'pv-flat' }, cv), g = cv.getContext('2d');
  let t = null, sel = null, ghost = null, marks = [], lots = [], marca = null, pide = 0, yo = null; const ejes = new WeakMap(), ejeDe = (c) => { let e = ejes.get(c.p); if (!e) ejes.set(c.p, (e = eje(c))); return e; };
  const casilla = (i, color) => { g.fillStyle = color; g.fillRect((i % N) * S, Math.floor(i / N) * S, S, S); };
  const linea = (e, ancho, color, punta = 'round') => { g.strokeStyle = color; g.lineWidth = (ancho / CASILLA) * S; g.lineCap = punta; g.lineJoin = 'round'; g.beginPath(); e.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](px(q[0]), px(q[1]))); g.stroke(); };
  const forma = (P, color, borde, grueso = 1) => { g.beginPath(); P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](px(q[0]), px(q[1]))); g.closePath(); if (color) { g.fillStyle = color; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = grueso; g.lineJoin = 'round'; g.stroke(); } };
  const texto = (s, x, y, ancho) => { g.fillStyle = '#333'; g.fillText(s, x, y, ancho); }, nombre = (o) => o.n || byId[o.b].name.split(' ')[0];
  const rectOf = (o) => { const [w, d] = dims(byId[o.b], o.r, !!o.m); return [o.x * S, o.y * S, w * S, d * S]; };
  // Flechas en las calles de un solo sentido, cada quince metros
  function flechas(e) {
    let s = 7; g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 1; i < e.length; i++) {
      const [ax, az] = e[i - 1], dx = e[i][0] - ax, dz = e[i][1] - az, l = Math.hypot(dx, dz); if (!l) continue;
      for (; s < l; s += 15) { g.save(); g.translate(px(ax + (dx * s) / l), px(az + (dz * s) / l)); g.rotate(Math.atan2(dz, dx)); g.beginPath(); g.moveTo(4, 0); g.lineTo(-3, -3); g.lineTo(-3, 3); g.fill(); g.restore(); } s -= l;
    }
  }
  function calles() {
    const L = (t.calles || []).filter((c) => !esPlaza(c)).map((c) => ({ c, e: ejeDe(c), T: TIPOS[c.t] })), P = (t.calles || []).filter(esPlaza); for (const { e, T } of L) if (T.acera) linea(e, T.f * 2, ACERA); for (const c of P) forma(ejeDe(c), VIA.plaza, '#C9B78E', 1.5); for (const { c, e, T } of L) { if (!c.k && !c.kr) { linea(e, T.r * 2, VIA[c.t]); continue; } for (const q of porSuelos(c)) linea(q.e, T.r * 2, q.k ? FIRMES[q.k].plano : VIA[c.t], 'butt'); } for (const { c, e } of L) if (c.s) flechas(e);
    g.font = '600 9px sans-serif';
    for (const c of P) { const [x, z] = mide(c).c; texto(c.n || 'Plaza', px(x), px(z), 90); }
  }
  // El nombre de cada calle, a lo largo, donde quepa
  function rotulos() { g.font = '600 9px sans-serif'; for (const { n, e, L } of callejero(t)) { const w = g.measureText(n).width; if (px(L) - px(0) < w * 1.1) continue; const [x, z, a, b] = aMetros(e, L / 2), k = a < 0 ? -1 : 1; g.save(); g.translate(px(x), px(z)); g.rotate(Math.atan2(b * k, a * k)); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeText(n, 0, 0); g.fillStyle = '#1E3F8C'; g.fillText(n, 0, 0); g.restore(); } }
  function edificio(o, k) {
    if (ghost && ghost.hide === k) return; const P = plantaDe(o); g.font = '600 9px sans-serif';
    if (o.L) { forma(P, EDIFICIO.casas, '#B7A98C'); if (o.L.hog) { forma(P, null, '#A9573A', 2); texto('Mi casa', px(o.L.x), px(o.L.z), 60); } return; }
    if (P) { forma(P, EDIFICIO[byId[o.b].cat], '#CDBFA2'); texto(nombre(o), px(o.X), px(o.Z), (dims(byId[o.b], 0, !!o.m)[0] + 1) * S); return; }
    const [x, y, w, d] = rectOf(o); g.fillStyle = EDIFICIO[byId[o.b].cat]; g.fillRect(x + 1, y + 1, w - 2, d - 2); texto(nombre(o), x + w / 2, y + d / 2, w - 4);
  }
  function pinta() {
    pide = 0; if (!t) return; const T = terrain(t), K = N / 2 + 1;
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) { const own = T.mine(x, y), k = T.H[(y / 2) * K + x / 2]; g.fillStyle = own ? `hsl(${68 - k} 34% ${64 + Math.min(20, k)}%)` : `hsl(${60 - k} 18% ${50 + Math.min(20, k)}%)`; g.fillRect(x * S, y * S, 2 * S, 2 * S); }
    for (const i of t.via || []) casilla(i, '#B9AC8A'); for (const i of t.agua || []) casilla(i, '#6CA3B8');
    for (const k of STREETS) for (const i of t.st[k] || []) casilla(i, VIA[k]); for (const [i, k] of firmesDe(t)) casilla(i, FIRMES[k].plano);
    g.textAlign = 'center'; g.textBaseline = 'middle'; calles(); t.objs.forEach(edificio);
    if (t.ermita && !(ghost && ghost.hide === K_ERMITA)) { const q = recinto(t.ermita); g.fillStyle = EDIFICIO.ocio; g.fillRect(q.x * S + 1, q.y * S + 1, q.w * S - 2, q.d * S - 2); texto(t.ermita.n || 'Ermita', (q.x + q.w / 2) * S, (q.y + q.d / 2) * S, q.w * S - 4); }
    for (const [p, c] of lots) { const [x, y] = parcelXY(p); g.fillStyle = c === 'sel' ? 'rgba(79,185,124,.75)' : 'rgba(255,255,255,.35)'; g.fillRect(x * S + 2, y * S + 2, PS * S - 4, PS * S - 4); }
    for (const [i, c] of marks) casilla(i, c === 'ok' ? 'rgba(63,166,107,.6)' : c === 'agua' ? 'rgba(63,143,196,.7)' : 'rgba(210,73,58,.6)');
    if (ghost) { const P = plantaDe(ghost); if (P) forma(P, ghost.ok ? BIEN : MAL); else { g.fillStyle = ghost.ok ? BIEN : MAL; g.fillRect(...rectOf(ghost)); } }
    if (marca) { // lo que señala quien construye: una calle, unas casas o la que se está moviendo
      const c = marca.calle || marca.via; if (c && esPlaza(c)) forma(eje(c), c.mal ? MAL : 'rgba(255,255,255,.4)', '#fff', 3); else if (c) linea(eje(c), TIPOS[c.t].r * 2, c.mal ? MAL : 'rgba(255,255,255,.65)'); for (const e of marca.vias || []) linea(e, 3, 'rgba(255,255,255,.75)'); for (const q of marca.casas || []) forma(q.poly, q.mal ? MAL : BIEN); if (marca.elegida) forma(marca.elegida.poly, null, '#fff', 3);
    }
    rotulos();
    const P = sel && (sel.L ? sel.L.poly : sel.o ? plantaDe(sel.o) : null); if (P) forma(P, null, '#fff', 3); else if (sel) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(sel.x * S, sel.y * S, sel.w * S, sel.d * S); }
    chincheta();
  }
  // El personaje de quien juega: aquí no anda, aparece donde se le manda
  const mio = () => (opts.propios ? opts.propios() : []).find((p) => p.yo);
  function ante(k) { // delante de la fachada de un edificio, en metros
    const o = k === K_ERMITA ? t.ermita : t.objs[k], P = k !== K_ERMITA && plantaDe(o); if (P) { const g = o.L ? Math.atan2(P[0][1] - P[1][1], P[1][0] - P[0][0]) : o.g, a = P[0], b = P[1]; return { x: (a[0] + b[0]) / 2 + Math.sin(g) * 1.5, z: (a[1] + b[1]) / 2 + Math.cos(g) * 1.5 }; }
    const q = k === K_ERMITA ? recinto(o) : { x: o.x, y: o.y, ...Object.fromEntries(dims(byId[o.b], o.r, !!o.m).map((v, i) => ['wd'[i], v])) }, a = ((o.r || 0) * Math.PI) / 2; return { x: metro(q.x + q.w / 2) + Math.sin(a) * (q.w * 2.5 + 1.5), z: metro(q.y + q.d / 2) + Math.cos(a) * (q.d * 2.5 + 1.5) };
  }
  // El letrero va encima, o debajo si encima taparía la casa que tiene delante
  const hayCasa = (x, z) => enPlanta(x, z, (cells(t)[Math.floor(z / CASILLA + N / 2) * N + Math.floor(x / CASILLA + N / 2)] || 0) - 1) >= 0, lado = () => (hayCasa(yo.x, yo.z - 6) && !hayCasa(yo.x, yo.z + 6) ? 1 : -1);
  function chincheta() {
    const p = mio(); if (!p || !yo || ghost) return; const x = px(yo.x), y = px(yo.z), s = lado(), n = p.nombre || 'Tú'; g.font = '700 12px sans-serif'; const w = g.measureText(n).width + 18;
    g.fillStyle = '#14633F'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, s < 0 ? y - 31 : y + 9, w, 22, 11); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 6, y + 9 * s); g.lineTo(x + 6, y + 9 * s); g.lineTo(x, y + 2 * s); g.fill(); g.fillText(n, x, y + (s < 0 ? -19.5 : 20.5)); g.fillStyle = '#F2B632'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
  }
  const enChincheta = (x, z) => { const p = mio(), h = yo ? (px(z) - px(yo.z)) * lado() : 0; return p && yo && Math.abs(px(x) - px(yo.x)) < 34 && h > -8 && h < 36 ? p : null; };
  const draw = () => { if (!pide) pide = requestAnimationFrame(pinta); };
  tap(cv, (e) => {
    const r = cv.getBoundingClientRect(), u = ((e.clientX - r.left) / r.width) * N, v = ((e.clientY - r.top) / r.height) * N, x = Math.floor(u), y = Math.floor(v);
    if (opts.paint.on()) { opts.paint.end([x, y], [x, y]); return; } const p = [metro(u), metro(v)], k = enErmita(t, x, y) ? K_ERMITA : enPlanta(...p, cells(t)[y * N + x] - 1), suyo = enChincheta(...p);
    if (!opts.guia()) opts.onTap({ x, y, k, p }); else if (suyo) opts.onGente(suyo); else opts.alMandar(k >= 0 || k === K_ERMITA ? k : -1, p);
  }, 120);
  // Una casilla puede ser de dos casas sin cuadrícula: vale la que de verdad está debajo del dedo
  const dentro = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };
  function enPlanta(x, z, k) { const j = t.objs.findIndex((o) => { const P = plantaDe(o); return P && dentro(P, x, z); }); return j >= 0 ? j : k >= 0 && plantaDe(t.objs[k]) ? -1 : k; }
  stage.append(h('p', { class: 'pv-flat-note' }, 'Este dispositivo no puede mostrar el pueblo en 3D. Aquí lo tienes en plano.'), wrap);
  const none = () => {}, focus = (q) => { wrap.scrollLeft = q.x * S - wrap.clientWidth / 2; wrap.scrollTop = q.y * S - wrap.clientHeight / 3; };
  const inside = (x, y) => { if (terrain(t).mine(x, y)) return [x, y]; const [p] = Object.keys(t.land).map(Number).sort((a, b) => { const d = (q) => { const [c, e] = parcelXY(q); return Math.hypot(c + PS / 2 - x, e + PS / 2 - y); }; return d(a) - d(b); }); const [c, e] = parcelXY(p); return [c + PS / 2, e + PS / 2]; };
  return {
    setTown(x) { const first = !t, otro = !t || t.id !== x.id; t = x; if (otro) { const q = opts.donde(), k = opts.casa(); yo = q || (k >= 0 ? ante(k) : { x: 0, z: 0 }); } draw(); if (first) focus({ x: N / 2, y: N / 2 }); }, draft(x) { t = x; draw(); }, select(q) { sel = q; draw(); }, preview(q) { ghost = q; draw(); }, mark(l) { marks = l || []; draw(); }, plots(l) { lots = l || []; draw(); }, marca(o) { marca = o; draw(); }, focus,
    get yo() { return mio() && yo ? { x: yo.x, z: yo.z, rumbo: yo.rumbo || 0, anda: false } : null; }, para: none,
    manda({ k = -1, p = null }, fin) { if (!yo) return null; if (k === -1 && !terrain(t).mine(Math.floor(p[0] / CASILLA + N / 2), Math.floor(p[1] / CASILLA + N / 2))) return null; yo = k === -1 ? { x: p[0], z: p[1] } : ante(k); draw(); fin(); return { falta: 0, largo: 0 }; },
    asoma() { if (!yo) return; const x = px(yo.x), y = px(yo.z); if (x < wrap.scrollLeft + 40 || x > wrap.scrollLeft + wrap.clientWidth - 40 || y < wrap.scrollTop + 40 || y > wrap.scrollTop + wrap.clientHeight - 60) { wrap.scrollLeft = x - wrap.clientWidth / 2; wrap.scrollTop = y - wrap.clientHeight / 2; } },
    center: () => inside(Math.floor((wrap.scrollLeft + wrap.clientWidth / 2) / S), Math.floor((wrap.scrollTop + wrap.clientHeight / 3) / S)),
    harvestFx: none, frente: none, aparta: none, thumb: () => BLANK, thumbCasa: () => BLANK, snapshot: () => null, showGrid: none, setInset(px) { wrap.style.bottom = px + 'px'; }, zoom: none, rotate: none, home: none, setLight: none, destroy: none,
  };
}
