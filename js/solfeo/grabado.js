// Dibuja una frase o un trozo de partitura para las lecciones: una o varias voces, en los renglones que hagan falta para
// el ancho que haya. Lo de una nota o dos sueltas lo hace pauta.js, de donde salen los signos; las obras enteras, Verovio.
import { S, ESP, g, parte, puesto, nombre, DURA, CABEZA } from './pauta.js';

// ---- Cómo se escribe una frase ----
// Notas: «F#4:q». Figuras: w h q e s (redonda, blanca, negra, corchea, semicorchea), con punto (h. q. e.); e3 y q3, de tresillo.
//   Sin figura, una negra. Silencios: «r:h».
//   Detrás pueden llevar: ~ unida a la siguiente (la misma nota), ^ calderón, , respiración, * picado. Entre paréntesis, ligadas: «(E4:q D4:q)».
// Rayas: | normal, || doble, |] final, |: y :| de repetición. [1 y [2 abren la primera y la segunda casilla
// Signos: !p !mf !f… matices, !< y !> crecer y menguar hasta !. , !segno !coda, y !«texto» (con _ en vez de espacios)
const RAYAS = new Set(['|', '||', '|]', '|:', ':|', ':|:']);
export function notas(s) {
  if (Array.isArray(s)) return s;
  return s.trim().split(/\s+/).map((x) => {
    if (RAYAS.has(x)) return { barra: x };
    if (x[0] === '[') return { casilla: x.slice(1) };
    if (x[0] === '!') return { signo: x.slice(1).replace(/_/g, ' ') };
    const m = /^(\()?([A-G][#b]?\d|r)(?::(w\.|w|h\.|h|q\.|q3|q|e\.|e3|e|s))?([~^,*)]*)$/.exec(x);
    if (!m) throw new Error('nota: ' + x);
    const f = m[3] || 'q', o = m[2] === 'r' ? { r: f } : { p: m[2], f };
    if (m[1]) o.abre = 1;
    for (const c of m[4]) o[{ '~': 'une', '^': 'cal', ',': 'coma', '*': 'pic', ')': 'cierra' }[c]] = 1;
    return o;
  });
}
export const esNota = (n) => !!(n.p || n.r);
export const dura = (n) => (n.p || n.r ? DURA[n.f || n.r] : 0);
// Cuánto dura cada golpe del compás, en negras: en 6/8, 9/8 y 12/8, tres corcheas
export const golpeDe = (c) => (!c ? 1 : c[1] === 8 ? (c[0] % 3 === 0 ? 1.5 : 0.5) : 4 / c[1]);
export const largoDe = (c) => c[0] * 4 / c[1];

// La armadura: qué lleva cada nota
const SOST = 'FCGDAEB', BEMO = 'BEADGCF';
export const armadura = (n) => { const o = {}; for (let i = 0; i < Math.abs(n); i++) o[(n > 0 ? SOST : BEMO)[i]] = n > 0 ? '#' : 'b'; return o; };
const EN_CLAVE = { sol: { s: [8, 5, 9, 6, 3, 7, 4], b: [4, 7, 3, 6, 2, 5, 1], c: 0 }, fa: { s: [6, 3, 7, 4, 1, 5, 2], b: [2, 5, 1, 4, 0, 3, -1], c: -12 }, sol8: { s: [8, 5, 9, 6, 3, 7, 4], b: [4, 7, 3, 6, 2, 5, 1], c: -7 } };
// Puesto en su pentagrama: en clave de fa, la línea de abajo es el sol grave; en la del tenor, todo suena una octava más abajo
const puestoEn = (p, clave) => puesto(p) - EN_CLAVE[clave].c;

// Parte una voz en compases, con el momento en que empieza cada nota
function compases(l) {
  const out = []; let c = null, t = 0;
  const nuevo = (ini) => { c = { items: [], ini, fin: '', d: 0 }; out.push(c); t = 0; };
  l.forEach((n, i) => {
    if (n.barra) {
      if (n.barra === '|:') { if (c && c.items.some((x) => esNota(x.n))) { c.fin = '|'; nuevo('|:'); } else if (c) c.ini = '|:'; else nuevo('|:'); return; }
      if (!c) nuevo('');
      c.fin = n.barra === ':|:' ? ':|' : n.barra; c.raya = i;
      const ini = n.barra === ':|:' ? '|:' : ''; if (i < l.length - 1) { c = { items: [], ini, fin: '', d: 0 }; out.push(c); t = 0; }
      return;
    }
    if (!c) nuevo('');
    if (n.casilla) { c.casilla = n.casilla; return; }
    c.items.push({ n, i, t }); if (esNota(n)) { t += dura(n); c.d = Math.max(c.d, t); }
  });
  return out.filter((x) => x.items.length);
}

const anchoTexto = (t, k = 5.9) => t.length * k;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// voces: [{ n: frase, clave: 'sol' | 'fa' | 'sol8', nom: letra que va delante, junto: 1 si comparte pentagrama con la anterior, letra: ['No-', 'che'] }]
// (o, si es una sola, basta con n). arm: alteraciones de la clave (positivo, sostenidos; negativo, bemoles). compas: [4, 4]
// armas: { 2: 1 }, si la armadura cambia por el camino (desde el tercer compás, un sostenido)
// ancho: el del renglón, en unidades (cuatro espacios son 40). nombres: en qué voz van los nombres de las notas (true: en la primera)
// mia: la voz que se destaca. cierre: la raya del final. numeros: numerar los compases. toque: se puede tocar cada nota
// cenida: del ancho que pidan las notas, sin estirarla. sitio: [de, a], los puestos que se dejan libres aunque no los ocupe ninguna nota. liso: sin pentagrama, solo el ritmo. escala: 1 = lo normal. sinclave. sinarm: se cuenta con la armadura, pero no se dibuja. lleno: el renglón ocupa todo el ancho
export function partitura(o) {
  const voces = (o.voces || [{ n: o.n, clave: o.clave, letra: o.letra }]).map((v) => ({ ...v, clave: v.clave || 'sol', l: notas(v.n) }));
  const { arm = 0, armas = {}, compas = null, ancho = 300, nombres = false, mia = null, cierre = '|', numeros = 0, toque = false, liso = false, sinclave = false, sinarm = false, lleno = false, maximo = 1.45 } = o;
  const vNom = nombres === true ? 0 : nombres === false ? -1 : nombres;
  voces.forEach((v) => { v.c = compases(v.l); });
  const nc = Math.max(...voces.map((v) => v.c.length)), pent = []; // cada pentagrama, con sus voces
  voces.forEach((v, i) => { if (v.junto && pent.length) pent[pent.length - 1].push(i); else pent.push([i]); });
  voces.forEach((v, i) => { const p = pent.find((x) => x.includes(i)); v.plica = p.length > 1 ? (p[0] === i ? 1 : -1) : 0; });
  if (cierre) voces.forEach((v) => { const u = v.c[nc - 1]; if (u && !u.fin) u.fin = cierre; });

  // Una nota unida a la de antes no repite su alteración
  for (const v of voces) { const l = v.c.flatMap((c) => c.items.filter((x) => esNota(x.n))); l.forEach((x, k) => { const a = l[k - 1]; if (a && a.n.une && a.n.p === x.n.p) x.viene = 1; }); }
  for (const v of voces) { let en = 0; for (const c of v.c) for (const x of c.items) { if (x.n.abre) en = 1; x.dentro = en; if (x.n.cierra) en = 0; } }
  // Alteraciones que se escriben: las que no están ya en la clave ni han salido antes en el mismo compás
  const armDe = (k) => { let a = arm; for (const j in armas) if (+j <= k) a = armas[j]; return a; };
  for (const v of voces) for (const [k0, c] of v.c.entries()) {
    const ya = {}, enClave = armadura(armDe(k0));
    for (const x of c.items) if (x.n.p && !x.viene) { const [l, a, oc] = parte(x.n.p), k = l + oc, hay = k in ya ? ya[k] : enClave[l] || ''; x.alt = a === hay ? '' : a || 'n'; ya[k] = a; }
  }

  // ---- Ancho de cada compás ----
  const anchoFig = (d) => 13 + 17 * d ** 0.65;
  const cc = [];
  for (let k = 0; k < nc; k++) {
    const cols = new Map();
    voces.forEach((v, vi) => {
      const c = v.c[k]; if (!c) return; let s = -1;
      for (const x of c.items) {
        if (!esNota(x.n)) continue; s++;
        const key = Math.round(x.t * 1e4), q = cols.get(key) || { t: x.t, antes: 0, min: 0, d: 9 }; cols.set(key, q); q.d = Math.min(q.d, dura(x.n));
        if (x.alt) q.antes = Math.max(q.antes, 12); if (vi === vNom && x.n.p) q.min = Math.max(q.min, anchoTexto(nombre(x.n.p), 6.4) + 3);
        if ((x.n.f || x.n.r).endsWith('.')) q.min = Math.max(q.min, 20);
      }
      if (v.letra) c.silabas = 1;
      c.nn = s + 1;
    });
    const l = [...cols.values()].sort((a, b) => a.t - b.t), d = Math.max(...voces.map((v) => (v.c[k] ? v.c[k].d : 0)));
    l.forEach((q, i) => { q.w = Math.max(q.min, anchoFig((l[i + 1] ? l[i + 1].t : d) - q.t)); });
    const c0 = voces.map((v) => v.c[k]).find(Boolean);
    cc.push({ k, l, d, ini: c0.ini, fin: c0.fin || (k < nc - 1 ? '|' : ''), casilla: c0.casilla });
  }
  // La letra ensancha las notas si no cabe
  for (const v of voces) if (v.letra) { let s = 0; const todas = v.c.flatMap((c, k) => c.items.filter((x) => x.n.p && !x.viene).map((x) => [x, k])); for (const [x, k] of todas) { x.sil = v.letra[s++]; if (x.sil && x.sil !== '_') { const q = cc[k].l.find((y) => Math.abs(y.t - x.t) < 1e-3); q.w = Math.max(q.w, anchoTexto(x.sil.replace(/-$/, ''), 6) + (x.sil.endsWith('-') ? 11 : 7)); } } }
  for (const c of cc) { c.pl = (c.ini === '|:' ? 20 : 8) + (c.k in armas ? Math.abs(armas[c.k]) * 10 + 6 : 0); c.pr = c.fin === ':|' ? 14 : c.fin === '|]' ? 8 : 3; c.w = c.pl + c.pr + c.l.reduce((a, q) => a + q.w + q.antes, 0); }

  // ---- Reparto en renglones: el mínimo que cabe, lo más igualados posible ----
  const nomX = voces.some((v) => v.nom) ? 15 : 0, corchete = pent.length > 1 ? 7 : 0;
  const cab = (primero, k = 0) => 6 + nomX + corchete + (liso ? 0 : sinclave ? 6 : 34) + (sinarm ? 0 : Math.abs(armDe(k)) * 10) + (compas && primero ? 25 : 0);
  const cabe = (a, z) => cc.slice(a, z).reduce((s, c) => s + c.w, 0) + cab(a === 0, a);
  const mejor = [{ n: 0, malo: 0, de: 0 }];
  for (let z = 1; z <= nc; z++) for (let a = z - 1; a >= 0; a--) {
    const w = cabe(a, z), corto = compas && cc[0].d < largoDe(compas) - 1e-6 && a === 0 && z === 2; // la anacrusa no se queda sola
    if (w > ancho * (corto ? 1.3 : 1.06) && z - a > 1) break;
    const p = mejor[a]; if (!p) continue; const n = p.n + 1, malo = Math.max(p.malo, Math.abs(1 - w / ancho) + (compas && a === 0 && z === 1 && nc > 1 && cc[0].d < largoDe(compas) - 1e-6 ? 2 : 0));
    if (!mejor[z] || (malo < 1 && mejor[z].malo > 1) || (!(malo > 1 && mejor[z].malo < 1) && (n < mejor[z].n || (n === mejor[z].n && malo < mejor[z].malo - 1e-6)))) mejor[z] = { n, malo, de: a };
  }
  const cortes = []; for (let z = nc; z > 0; z = mejor[z].de) cortes.unshift([mejor[z].de, z]);

  // ---- Barras de las corcheas: las que caen dentro del mismo golpe ----
  const gp = golpeDe(compas) === 0.5 ? 1.5 : Math.min(2, Math.max(1, golpeDe(compas)));
  for (const v of voces) for (const c of v.c) {
    let grupo = []; const desde = compas && c === v.c[0] && c.d < largoDe(compas) - 1e-6 && c.d % gp ? gp - c.d % gp : 0;
    const cierra = () => { if (grupo.length > 1) { const G = { l: grupo }; grupo.forEach((x) => { x.barra = G; }); } grupo = []; };
    for (const x of c.items) {
      if (!esNota(x.n)) continue; const f = x.n.f, corta = x.n.p && /^(e|s)/.test(f);
      if (!corta) { cierra(); continue; }
      if (grupo.length && Math.floor((x.t + desde) / gp + 1e-6) !== Math.floor((grupo[0].t + desde) / gp + 1e-6)) cierra();
      grupo.push(x);
    }
    cierra();
  }

  const caja = document.createElement('div'); caja.className = 'pt-frase' + (pent.length > 1 ? ' varias' : ''); caja.lineas = [];
  cortes.forEach(([a, z], r) => { const s = renglon(cc.slice(a, z), r); caja.append(s); caja.lineas.push(s); });
  const mayor = Math.max(...caja.lineas.map((s) => s.ancho)); caja.style.setProperty('--w', mayor.toFixed(0)); // todos los renglones, al mismo tamaño
  caja.lineas.forEach((s) => { s.style.width = (100 * s.ancho / mayor).toFixed(2) + '%'; });
  return caja;

  // ---- Un renglón ----
  function renglon(cs, r) {
    const primero = r === 0, ultimo = r === cortes.length - 1, suArm = armDe(cs[0].k), X0 = cab(primero, cs[0].k), nat = cs.reduce((s, c) => s + c.w, 0) + X0;
    let W = ancho; const uno = cortes.length === 1;
    if (lleno) W = Math.max(ancho, nat); else if (o.cenida) W = nat; else if (uno) W = Math.max(Math.min(ancho, nat * 1.12), Math.min(ancho, 150)); else if (ultimo && nat < ancho * 0.72) W = Math.max(nat * 1.2, ancho * 0.6);
    const fijo = cs.reduce((s, c) => s + c.pl + c.pr + c.l.reduce((q, y) => q + y.antes, 0), 0), k = Math.min(uno ? 9 : maximo * 2, (W - X0 - fijo) / (nat - X0 - fijo));
    // Dónde cae cada nota
    let x = X0; const donde = new Map();
    for (const c of cs) { c.x = x; x += c.pl; for (const q of c.l) { x += q.antes; donde.set(c.k + '/' + Math.round(q.t * 1e4), x); x += q.w * k; } x += c.pr; c.X = x; }
    W = Math.max(W, x); const real = x;

    let fondo = '', dib = ''; const pents = [];
    let Y = 0, pie0 = 0;
    pent.forEach((quien, pi) => {
      // Hasta dónde llega por arriba y por abajo (en puestos)
      let [bajo, alto] = o.sitio && quien.includes(mia || 0) ? [Math.min(0, o.sitio[0] - 1.4), Math.max(8, o.sitio[1] + 1.4)] : [0, 8]; const arriba = { signos: 0, cas: 0, cal: 0 };
      for (const vi of quien) for (const c of cs) { const m = voces[vi].c[c.k]; if (!m) continue; if (m.casilla) arriba.cas = 1; for (const y of m.items) { if (y.n.signo) arriba.signos = 1; if (!y.n.p) continue; const p = puestoEn(y.n.p, voces[vi].clave), pl = plicaDe(y, vi); y.k = p; alto = Math.max(alto, pl > 0 ? p + 7.4 : p + 1.4); bajo = Math.min(bajo, pl < 0 ? p - 7.4 : p - 1.4); if (y.n.cal) arriba.cal = 1; } }
      if (arriba.cal) alto += 5; const altoNotas = alto;
      if (arriba.signos) alto += 4.6; if (arriba.cas) alto += numeros ? 5 : 3.6;
      const letra = quien.some((v) => voces[v].letra), nom = quien.includes(vNom);
      const sobre = alto * ESP / 2 - 4 * ESP, bajoY = -bajo * ESP / 2;
      const y0 = Math.max(Y + sobre, pi ? Y + 14 : (numeros ? 12 : 6)) + 4 * ESP; // la línea de abajo
      const y = (n) => y0 - n * ESP / 2;
      const P = { y0, voces: quien }; pents.push(P);
      dibuja(quien, y, { altoNotas, arriba, bajo });
      let abajo = y0 + Math.max(quien.some((v) => voces[v].clave === 'sol8') ? 21 : 5, bajoY);
      if (nom) { P.nom = abajo + 11; abajo += 15; } if (letra) { P.letra = abajo + 12; abajo += 17; }
      P.abajo = abajo; Y = abajo + (pent.length > 1 ? 4 : 0); pie0 = abajo;
      ponTextos(quien, P);
      if (toque) zonas(quien, P, y);
    });
    const H = pie0 + 3, yA = pents[0].y0 - 40, yZ = pents[pents.length - 1].y0;
    if (pent.length > 1) fondo += `<path class="pt-b" d="M${6 + nomX + corchete} ${yA}V${yZ}"/><path class="pt-cor" d="M${3 + nomX + corchete - 1} ${yA - 5}V${yZ + 5}m3 -.6q-3 -1.6 -3.1 .6M${3 + nomX + corchete - 1} ${yA - 5}q.1 2.2 3.1 .6"/>`;
    const c = document.createElement('div');
    c.innerHTML = `<svg class="pt${liso ? ' liso' : ''}" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" style="--w:${W.toFixed(0)}" role="img" aria-label="${liso ? 'Ritmo' : 'Pentagrama'}">${fondo}${dib}</svg>`;
    const v = c.firstChild; v.ancho = W; v.alto = H; v.pents = pents; v.compases = cs.map((q) => ({ k: q.k, x: q.x, X: q.X })); return v;

    function plicaDe(n, vi) { // 1, hacia arriba
      if (voces[vi].plica) return voces[vi].plica; if (liso) return 1; const q = (m) => puestoEn(m.n.p, voces[vi].clave);
      if (n.barra) { if (n.barra.pl == null) n.barra.pl = n.barra.l.reduce((s, m) => s + q(m), 0) / n.barra.l.length < 4 ? 1 : -1; return n.barra.pl; }
      return q(n) < 4 ? 1 : -1;
    }
    function dibuja(quien, y, { altoNotas, arriba }) {
      const v0 = voces[quien[0]], xi = 6 + nomX + corchete, suya = mia != null && !quien.includes(mia) ? ' otra' : '';
      let s = '';
      if (!liso) for (let i = 0; i < 5; i++) s += `<path class="pt-l" d="M${xi} ${y(i * 2)}H${real}"/>`;
      if (v0.nom) { const ns = quien.map((q) => voces[q].nom); ns.forEach((t, i) => { s += `<text class="pt-voz${mia === quien[i] ? ' mia' : ''}" x="8" y="${y(ns.length > 1 ? (i ? 0.2 : 6) : 3)}">${esc(t)}</text>`; }); }
      if (!liso) {
        let q = xi; if (!sinclave) { s += v0.clave === 'fa' ? g('fa', q + 3, y(6), 'pt-cl') : g(v0.clave === 'sol8' ? 'sol8' : 'clave', q + 2, y(2), 'pt-cl'); q += 34; } else q += 6;
        const T = EN_CLAVE[v0.clave]; for (let i = 0; i < (sinarm ? 0 : Math.abs(suArm)); i++) { s += `<g class="pt-arm">${g(suArm > 0 ? 'sos' : 'bem', q, y((suArm > 0 ? T.s : T.b)[i]))}</g>`; q += 10; }
        cs.forEach((c, j) => { const a = armas[c.k]; if (j && a) for (let i = 0; i < Math.abs(a); i++) s += `<g class="pt-arm">${g(a > 0 ? 'sos' : 'bem', c.x + 6 + i * 10, y((a > 0 ? T.s : T.b)[i]))}</g>`; });
        if (compas && primero) s += cifra(compas, q, y);
      } else if (compas && primero) s += cifra(compas, xi - 2, y);
      // Rayas
      cs.forEach((c, i) => {
        const V = (X, k2 = '') => `<path class="pt-b${k2}" d="M${X.toFixed(1)} ${y(8)}V${y(0)}"/>`, D = (X) => `<circle cx="${X.toFixed(1)}" cy="${y(5)}" r="1.9"/><circle cx="${X.toFixed(1)}" cy="${y(3)}" r="1.9"/>`;
        if (c.ini === '|:') s += V(c.x + 1.6, ' gr') + V(c.x + 5.6) + D(c.x + 10);
        if (c.fin === '|') s += V(c.X - 0.5); else if (c.fin === '||') s += V(c.X - 4) + V(c.X - 0.5); else if (c.fin === '|]') s += V(c.X - 6) + V(c.X - 1.6, ' gr'); else if (c.fin === ':|') s += D(c.X - 10) + V(c.X - 5.6) + V(c.X - 1.6, ' gr');
        if (numeros && quien.includes(0)) s += `<text class="pt-num" x="${(c.x + (i ? 3 : 0)).toFixed(1)}" y="${y(8) - 6}">${c.k + (typeof numeros === 'number' ? numeros : 1)}</text>`;
        if (c.casilla) { const yc = y(altoNotas) - (arriba.signos ? 23 : 0) - (numeros ? 20 : 14), sig = c.fin === ':|' || c.fin === '|]' || c.fin === '||'; s += `<path class="pt-cas" d="M${(c.x + 2).toFixed(1)} ${yc + 13}V${yc}H${(c.X - 3).toFixed(1)}${sig ? 'v13' : ''}"/><text class="pt-cn" x="${(c.x + 8).toFixed(1)}" y="${yc + 11}">${esc(c.casilla)}.</text>`; }
      });
      fondo += `<g class="pt-pent${suya}">${s}</g>`;
      for (const vi of quien) {
        const pos = new Map(); const mis = [];
        for (const c of cs) { const m = voces[vi].c[c.k]; if (m) for (const n of m.items) { n.x = donde.get(c.k + '/' + Math.round(n.t * 1e4)); if (n.x == null) n.x = c.X - 14; mis.push(n); pos.set(n, c); } }
        if (voces[vi].plica < 0) for (const n of mis) if (n.n.p) { const o2 = voces[quien[0]].c[pos.get(n).k]; const a = o2 && o2.items.find((q) => q.n.p && Math.abs(q.t - n.t) < 1e-3); if (a && Math.abs(puestoEn(a.n.p, voces[vi].clave) - n.k) === 1) n.x += 11.5; }
        for (const n of mis) if (n.barra && !n.barra.hecha) barraDe(n.barra, vi, y);
        for (const n of mis) if (esNota(n.n)) dib += una(n, vi, y);
        dib += ligaduras(mis, vi, y); signos(mis, y(altoNotas) - 8);
      }
    }
    // La raya que une corcheas y semicorcheas
    function barraDe(G, vi, y) {
      G.hecha = 1; const l = G.l, pl = plicaDe(l[0], vi), an = 11.8, sx = (n) => (pl > 0 ? n.x + an - 0.7 : n.x + 0.7), kk = (n) => (liso ? 0 : n.k);
      const a = l[0], z = l[l.length - 1], dx = sx(z) - sx(a), dos = l.some((n) => /^s/.test(n.n.f)), minimo = dos ? 30 : 25;
      let m = dx ? (y(kk(z)) - y(kk(a))) / dx : 0; m = Math.max(-0.16, Math.min(0.16, m * 0.6));
      let b = pl > 0 ? Infinity : -Infinity; // y de la barra en la primera
      for (const n of l) { const debe = y(kk(n)) - pl * minimo - m * (sx(n) - sx(a)); b = pl > 0 ? Math.min(b, debe) : Math.max(b, debe); }
      const medio = y(4); if (!liso) { const en = b + m * dx / 2; if (pl > 0 && en > medio) b -= en - medio; if (pl < 0 && en < medio) b += medio - en; }
      G.y = (n) => b + m * (sx(n) - sx(a)); const gru = 5 * pl;
      const tira = (x1, x2, off) => `<path class="pt-u${mia != null && vi !== mia ? ' otra' : ''}" d="M${(x1 - 0.6).toFixed(1)} ${(b + m * (x1 - sx(a)) + off).toFixed(1)}L${(x2 + 0.6).toFixed(1)} ${(b + m * (x2 - sx(a)) + off).toFixed(1)}v${gru}L${(x1 - 0.6).toFixed(1)} ${(b + m * (x1 - sx(a)) + off + gru).toFixed(1)}z"/>`;
      dib += tira(sx(a), sx(z), 0);
      l.forEach((n, i) => { if (!/^s/.test(n.n.f)) return; const sig = l[i + 1], ant = l[i - 1]; if (sig && /^s/.test(sig.n.f)) dib += tira(sx(n), sx(sig), 7.6 * pl); else if (!(ant && /^s/.test(ant.n.f))) dib += ant ? tira(sx(n) - 8, sx(n), 7.6 * pl) : tira(sx(n), sx(n) + 8, 7.6 * pl); });
      if (l.every((n) => /3$/.test(n.n.f))) dib += `<text class="pt-tres" x="${((sx(a) + sx(z)) / 2).toFixed(1)}" y="${(b + m * dx / 2 + (pl > 0 ? -4 : 13)).toFixed(1)}">3</text>`;
    }
    function una(n, vi, y) {
      const X = n.x, d = n.n, extra = voces[vi].plica; let s = '';
      if (d.r) { const q = { 'w.': 'sRedonda', w: 'sRedonda', 'h.': 'sBlanca', h: 'sBlanca', 'q.': 'sNegra', q: 'sNegra', 'e.': 'sCorchea', e: 'sCorchea', s: 'sSemi', e3: 'sCorchea', q3: 'sNegra' }[d.r], e2 = extra * 4; let Yr = q === 'sRedonda' ? y(6 + e2) : y(4 + e2); let Xr = X; const c = cs.find((m) => X >= m.x && X < m.X); if (d.todo && c) Xr = (c.x + c.X) / 2 - 6; s = g(q, Xr, Yr); if (d.r.endsWith('.')) s += `<circle cx="${X + 16}" cy="${Yr - 5}" r="1.9"/>`; if (d.cal) s += g('cal', X - 6, y(12)); return grupo(s, n, vi); }
      const k = liso ? 0 : n.k, Yn = y(k), cab2 = CABEZA[d.f], an = cab2 === 'redonda' ? 16.5 : 11.8, pl = plicaDe(n, vi);
      if (!liso) { for (let a = -2; a >= k; a -= 2) s += `<path class="pt-a" d="M${X - 4} ${y(a)}h${an + 8}"/>`; for (let a = 10; a <= k; a += 2) s += `<path class="pt-a" d="M${X - 4} ${y(a)}h${an + 8}"/>`; }
      if (n.alt && !liso) s += g({ '#': 'sos', b: 'bem', n: 'bec' }[n.alt], X - (n.alt === 'n' ? 10 : 12), Yn, 'pt-alt');
      s += g(cab2, X, Yn, 'pt-c');
      if (d.f.endsWith('.')) s += `<circle cx="${X + an + 5}" cy="${k % 2 ? Yn : Yn - ESP / 2}" r="1.9"/>`;
      if (cab2 !== 'redonda') {
        const sx = pl > 0 ? X + an - 0.7 : X + 0.7, ey = n.barra ? n.barra.y(n) : liso ? y(7) : pl > 0 ? Math.min(y(k + 7), y(4)) : Math.max(y(k - 7), y(4));
        s += `<path class="pt-p" d="M${sx.toFixed(1)} ${(Yn - pl * 1.6).toFixed(1)}V${ey.toFixed(1)}"/>`;
        if (!n.barra && /^(e|s)/.test(d.f)) s += g((/^s/.test(d.f) ? 'sem' : 'cor') + (pl > 0 ? 'Up' : 'Dn'), sx - 0.6, ey);
        if (!n.barra && d.f === 'e3') s += `<text class="pt-tres" x="${sx}" y="${ey - 4}">3</text>`;
      }
      if (d.pic) s += `<circle cx="${X + an / 2}" cy="${Yn + pl * 10}" r="1.7"/>`;
      if (d.cal) s += g('cal', X + an / 2 - 12, Math.min(y(9.5), y(pl > 0 ? k + 8.4 : k + 2.6)));
      if (d.coma) s += g('coma', X + an + 6, y(9));
      return grupo(s, n, vi);
    }
    function grupo(s, n, vi) { return `<g class="pt-n${mia != null && vi !== mia ? ' otra' : ''}" data-i="${n.i}" data-v="${vi}">${s}</g>`; }
    // Ligaduras de unión (~) y de expresión (paréntesis)
    function ligaduras(mis, vi, y) {
      let s = ''; const l = mis.filter((n) => esNota(n.n)), an = 11.8;
      const arco = (x1, y1, x2, y2, lado, h) => { const w = x2 - x1, a = Math.min(h, 4 + w * 0.12) * lado; return `<path class="pt-arco" d="M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + w * 0.25).toFixed(1)} ${(y1 + a).toFixed(1)} ${(x2 - w * 0.25).toFixed(1)} ${(y2 + a).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}C${(x2 - w * 0.25).toFixed(1)} ${(y2 + a + 2 * lado).toFixed(1)} ${(x1 + w * 0.25).toFixed(1)} ${(y1 + a + 2 * lado).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}z"/>`; };
      l.forEach((n, i) => {
        const yy = (m) => (liso ? y(0) : y(m.k));
        if (n.viene && (i === 0)) { const lado = plicaDe(n, vi); s += arco(X0 - 6, yy(n) + 6 * lado, n.x - 1, yy(n) + 6 * lado, lado, 8); }
        if (i === 0 && n.dentro && !n.n.abre) { const j = l.findIndex((q) => q.n.cierra), m = j < 0 ? null : l[j], tr = l.slice(0, j < 0 ? l.length : j + 1).filter((q) => q.n.p), arr = tr.some((q) => plicaDe(q, vi) < 0), lado = arr ? -1 : 1, yb = tr.map((q) => yy(q) + 8 * lado), y1 = arr ? Math.min(...yb) : Math.max(...yb); s += arco(X0 - 4, y1, m ? m.x + an / 2 : real - 2, y1, lado, 12); }
        if (n.n.une) { const m = l[i + 1], lado = plicaDe(n, vi); s += arco(n.x + an + 1, yy(n) + 6 * lado, m ? m.x - 1 : real - 2, yy(n) + 6 * lado, lado, 8); }
        if (n.n.abre) { let j = i; while (j < l.length && !l[j].n.cierra) j++; const m = l[Math.min(j, l.length - 1)], sale = j >= l.length, dentro = l.slice(i, j + 1).filter((q) => q.n.p), arriba = voces[vi].plica ? voces[vi].plica > 0 : dentro.some((q) => plicaDe(q, vi) < 0), lado = arriba ? -1 : 1;
          const ext = (q) => (arriba === (plicaDe(q, vi) > 0) ? (q.barra ? q.barra.y(q) : y(q.k + 7 * (arriba ? 1 : -1))) : yy(q)) + 7 * lado, x1 = n.x + an / 2, x2 = sale ? real - 2 : m.x + an / 2, y1 = ext(n), y2 = sale ? y1 : ext(m); let h2 = 9;
          for (const q of dentro) { const f = (q.x + an / 2 - x1) / Math.max(1, x2 - x1), rec = y1 + (y2 - y1) * f, pasa = (ext(q) - rec) * lado; if (pasa > 0 && f > 0.05 && f < 0.95) h2 = Math.max(h2, pasa / (3 * f * (1 - f)) + 3); }
          const a = Math.min(h2, 30) * lado, w = x2 - x1; s += `<path class="pt-arco" d="M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + w * 0.25).toFixed(1)} ${(y1 + a).toFixed(1)} ${(x2 - w * 0.25).toFixed(1)} ${(y2 + a).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}C${(x2 - w * 0.25).toFixed(1)} ${(y2 + a + 2 * lado).toFixed(1)} ${(x1 + w * 0.25).toFixed(1)} ${(y1 + a + 2 * lado).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}z"/>`; }
      });
      return s;
    }
    // Matices, reguladores y palabras: encima, que debajo va la letra
    function signos(mis, Ys) {
      let abre = null, ultX = -99, desp = 0;
      const cierra = (X) => { if (!abre) return; const [t, x1] = abre, x2 = Math.max(x1 + 16, X), q = Ys - 4; dib += t === '<' ? `<path class="pt-reg" d="M${x2.toFixed(1)} ${q - 5}L${x1.toFixed(1)} ${q}L${x2.toFixed(1)} ${q + 5}"/>` : `<path class="pt-reg" d="M${x1.toFixed(1)} ${q - 5}L${x2.toFixed(1)} ${q}L${x1.toFixed(1)} ${q + 5}"/>`; abre = null; };
      mis.forEach((n, i) => {
        if (!n.n.signo) return; const sig = mis.slice(i + 1).find((q) => esNota(q.n)), c = cs.find((m) => n.x >= m.x - 1 && n.x <= m.X + 1), fin = !sig || (c && sig.x > c.X), t = n.n.signo; let X = fin ? c.X - 6 : sig.x;
        if (t === '.') { cierra(fin ? X : X - 8); return; }
        if (t === '<' || t === '>') { cierra(X - 8); abre = [t, X]; return; }
        desp = X === ultX ? desp + 22 : 0; ultX = X; X += desp;
        if (S[t]) { cierra(X - 6); dib += `<g class="pt-sig">${g(t, t === 'segno' || t === 'coda' ? Math.min(X - 2, real - 18) : X - 4, Ys)}</g>`; return; }
        dib += `<text class="pt-txt" x="${X.toFixed(1)}" y="${Ys}" ${fin ? 'text-anchor="end"' : ''}>${esc(t)}</text>`;
      });
      cierra(real - 6);
    }
    function ponTextos(quien, P) {
      for (const vi of quien) for (const c of cs) { const m = voces[vi].c[c.k]; if (!m) continue; const l = m.items.filter((n) => n.n.p);
        l.forEach((n) => {
          const X = n.x + 5.9;
          if (vi === vNom) dib += `<text class="pt-nom" data-i="${n.i}" x="${X.toFixed(1)}" y="${P.nom.toFixed(1)}">${nombre(n.n.p)}</text>`;
          if (n.sil && n.sil !== '_') dib += `<text class="pt-let" data-i="${n.i}" x="${X.toFixed(1)}" y="${P.letra.toFixed(1)}">${esc(n.sil.replace(/-$/, ''))}</text>`;
        });
        if (voces[vi].letra && l.length && l[0].sil === '_' && c === cs[0]) dib += `<path class="pt-gui" d="M${(l[0].x + 3).toFixed(1)} ${P.letra - 4}h5"/>`;
        if (voces[vi].letra) l.forEach((n, j) => { if (!n.sil || n.sil === '_') return; const sig = l.slice(j + 1).find((q) => q.sil && q.sil !== '_') || null, mel = l[j + 1] && (l[j + 1].sil === '_'); if (n.sil.endsWith('-')) { const x1 = n.x + 5.9 + anchoTexto(n.sil, 5.6) / 2 - 2, x2 = sig ? sig.x + 5.9 - anchoTexto(sig.sil, 5.6) / 2 : c.X; const xm = (x1 + x2) / 2; dib += `<path class="pt-gui" d="M${(xm - 2.5).toFixed(1)} ${P.letra - 4}h5"/>`; } else if (mel) { let u = n; for (const q of l.slice(j + 1)) { if (q.sil !== '_') break; u = q; } dib += `<path class="pt-gui" d="M${(n.x + 6 + anchoTexto(n.sil, 5.6) / 2).toFixed(1)} ${P.letra}H${(u.x + 11).toFixed(1)}"/>`; } });
      }
    }
    // Para poder tocar una nota sin afinar mucho: una franja por nota
    function zonas(quien, P, y) {
      for (const vi of quien) {
        const l = cs.flatMap((c) => (voces[vi].c[c.k] ? voces[vi].c[c.k].items.filter((n) => esNota(n.n)) : []));
        l.forEach((n, i) => { const a = i ? (l[i - 1].x + n.x) / 2 + 6 : n.x - 12, b = i < l.length - 1 ? (n.x + l[i + 1].x) / 2 + 6 : Math.min(real, n.x + 34), y1 = Math.min(y(11), y((n.k || 4) + 3)), y2 = Math.max(P.abajo, y(-3)); dib += `<rect class="pt-z" data-i="${n.i}" data-v="${vi}" x="${a.toFixed(1)}" y="${y1.toFixed(1)}" width="${(b - a).toFixed(1)}" height="${(y2 - y1).toFixed(1)}"/>`; });
      }
    }
  }
}
function cifra([n, d], x, y) {
  const w = { 1: 7, 2: 16.5, 3: 15.5, 4: 16.5, 5: 15.2, 6: 16, 7: 16, 8: 15.5, 9: 15.8, 0: 16 }, una = (t, yy) => { const tot = [...String(t)].reduce((s, c) => s + w[c], 0); let q = x + 10 - tot / 2, s = ''; for (const c of String(t)) { s += g('n' + c, q, yy); q += w[c]; } return s; };
  return una(n, y(6)) + una(d, y(2));
}
