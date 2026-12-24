// El ajedrez por dentro: posiciones, jugadas legales y cómo calcula el móvil. Sin pantalla. Las reglas que ve la app están en
// ajedrez-reglas.js, que traduce entre esto y el contrato de los juegos de mesa.
//
// El tablero es una lista de 128: casilla = fila · 16 + columna, con la fila 0 arriba (la octava). Las casillas de fuera tienen el bit 0x88,
// así que salirse se ve con una sola cuenta. Piezas: 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama y 6 rey; en negativo, las negras.
// Una jugada es un número: origen | destino << 7 | clase << 14, y la clase es la pieza en que corona (2 a 5), 1 al paso, 6 enroque o 7 dos pasos.
export const LETRAS = '.pnbrqk';
const SALTOS = [[], [], [-33, -31, -18, -14, 14, 18, 31, 33], [-17, -15, 15, 17], [-16, -1, 1, 16], [-17, -16, -15, -1, 1, 15, 16, 17], [-17, -16, -15, -1, 1, 15, 16, 17]];
export const de = (j) => j & 127, a = (j) => (j >> 7) & 127, clase = (j) => j >> 14;

// Números al azar, siempre los mismos, para reconocer una posición ya vista sin compararla entera
const Z = (() => { let s = 0x9E3779B9; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; }; return { p: Int32Array.from({ length: 13 * 128 * 2 }, r), e: Int32Array.from({ length: 32 }, r), x: Int32Array.from({ length: 256 }, r), t: [r(), r()] }; })();

// ---------------- Lo que vale cada cosa ----------------
const VALOR = [0, 100, 325, 335, 500, 960, 0], FINAL = [0, 125, 305, 325, 535, 980, 0], FASE = [0, 0, 1, 1, 2, 4, 0];
// Dónde está mejor cada pieza, al principio (m) y al final (f), vista desde las blancas
const SITIO = (() => {
  const m = [], f = [];
  for (let k = 0; k < 7; k++) {
    m.push(new Int16Array(128)); f.push(new Int16Array(128));
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const q = y * 16 + x, av = 7 - y, cx = 3.5 - Math.abs(x - 3.5), cy = 3.5 - Math.abs(y - 3.5), c = Math.min(cx, cy); // cx, cy: de 0 en el borde a 3 en el centro
      let u = 0, v = 0;
      if (k === 1) { u = (x === 3 || x === 4 ? [0, -14, 6, 24, 32, 44, 60, 0][av] : cx < 1 ? [0, 2, 0, 0, 8, 22, 44, 0][av] : [0, 5, 4, 7, 14, 28, 50, 0][av]); v = [0, 0, 4, 14, 32, 64, 112, 0][av]; }
      else if (k === 2) { u = -34 + 14 * c + 5 * (cx + cy) + (av > 2 && av < 6 ? 8 : 0); v = -30 + 13 * c + 4 * (cx + cy); }
      else if (k === 3) { u = -14 + 8 * c + 3 * cx + (av === 0 ? -10 : 0) + ((x === 1 || x === 6) && av === 1 ? 14 : 0); v = -10 + 6 * c; }
      else if (k === 4) { u = (av === 6 ? 16 : 0) + (av === 0 ? 3 * cx : 0); v = av === 6 ? 10 : 3; }
      else if (k === 5) { u = -6 + 3 * c + (av === 0 ? 2 : av < 3 ? 0 : -4); v = -18 + 11 * c; }
      else if (k === 6) { u = av === 0 ? [22, 34, 14, -10, -2, -8, 36, 24][x] : av === 1 ? [8, 8, -14, -26, -26, -16, 10, 10][x] : -34 - 12 * av; v = -44 + 13 * c + 5 * (cx + cy); }
      m[k][q] = Math.round(u); f[k][q] = Math.round(v);
    }
  }
  return { m, f };
})();

export class Posicion {
  constructor(fen) {
    const [t, s, en, ep, mo] = fen.split(' ');
    this.b = new Int8Array(128); this.s = s === 'b' ? -1 : 1; this.rey = [0, 0]; this.pila = [];
    let y = 0, x = 0;
    for (const c of t) {
      if (c === '/') { y++; x = 0; } else if (c > '0' && c < '9') x += +c;
      else { const k = LETRAS.indexOf(c.toLowerCase()), v = c === c.toLowerCase() ? -k : k; this.b[y * 16 + x] = v; if (k === 6) this.rey[v > 0 ? 0 : 1] = y * 16 + x; x++; }
    }
    this.en = (en.includes('K') ? 1 : 0) | (en.includes('Q') ? 2 : 0) | (en.includes('k') ? 4 : 0) | (en.includes('q') ? 8 : 0);
    this.ep = ep === '-' ? -1 : (8 - +ep[1]) * 16 + 'abcdefgh'.indexOf(ep[0]);
    this.quietas = +mo || 0;
    this.h = 0; this.g = 0;
    for (let q = 0; q < 128; q++) if (!(q & 0x88) && this.b[q]) this.cruza(this.b[q], q);
    this.h ^= Z.e[this.en]; this.g ^= Z.e[this.en + 16]; if (this.ep >= 0) { this.h ^= Z.x[this.ep]; this.g ^= Z.x[this.ep + 128]; } if (this.s < 0) { this.h ^= Z.t[0]; this.g ^= Z.t[1]; }
  }
  cruza(v, q) { const i = ((v + 6) * 128 + q) * 2; this.h ^= Z.p[i]; this.g ^= Z.p[i + 1]; }
  fen() {
    let r = '';
    for (let y = 0; y < 8; y++) { let n = 0; for (let x = 0; x < 8; x++) { const v = this.b[y * 16 + x]; if (!v) { n++; continue; } if (n) r += n; n = 0; const c = LETRAS[Math.abs(v)]; r += v > 0 ? c.toUpperCase() : c; } if (n) r += n; if (y < 7) r += '/'; }
    const e = (this.en & 1 ? 'K' : '') + (this.en & 2 ? 'Q' : '') + (this.en & 4 ? 'k' : '') + (this.en & 8 ? 'q' : '');
    return `${r} ${this.s > 0 ? 'w' : 'b'} ${e || '-'} ${this.ep < 0 ? '-' : 'abcdefgh'[this.ep & 15] + (8 - (this.ep >> 4))} ${this.quietas}`;
  }
  // ¿Ataca el bando s la casilla q?
  ataca(q, s) {
    const b = this.b; let p = q + 16 * s;
    if (!((p - 1) & 0x88) && b[p - 1] === s) return true;
    if (!((p + 1) & 0x88) && b[p + 1] === s) return true;
    for (const d of SALTOS[2]) if (!((q + d) & 0x88) && b[q + d] === 2 * s) return true;
    for (let i = 0; i < 8; i++) {
      const d = SALTOS[6][i], recto = d === 16 || d === -16 || d === 1 || d === -1;
      p = q + d; if (p & 0x88) continue; if (b[p] === 6 * s) return true;
      while (!(p & 0x88) && !b[p]) p += d;
      if (p & 0x88) continue; const v = b[p] * s; if (v === 5 || v === (recto ? 4 : 3)) return true;
    }
    return false;
  }
  jaque() { return this.ataca(this.rey[this.s > 0 ? 0 : 1], -this.s); }
  // Jugadas sin mirar si dejan al rey en jaque; comen: solo las que comen o coronan
  casi(comen = false) {
    const b = this.b, s = this.s, l = [], peon = (q, p, c = 0) => { const f = p >> 4; if (f === 0 || f === 7) { for (let k = 5; k > 1; k--) l.push(q | p << 7 | k << 14); } else l.push(q | p << 7 | c << 14); };
    for (let q = 0; q < 120; q++) {
      if (q & 0x88) { q += 7; continue; }
      const v = b[q] * s; if (v <= 0) continue;
      if (v === 1) {
        const p = q - 16 * s;
        if (!b[p]) { if (!comen || p >> 4 === 0 || p >> 4 === 7) peon(q, p); if (!comen && q >> 4 === (s > 0 ? 6 : 1) && !b[p - 16 * s]) l.push(q | (p - 16 * s) << 7 | 7 << 14); }
        for (let d = -1; d < 2; d += 2) { const t = p + d; if (t & 0x88) continue; if (b[t] * s < 0) peon(q, t); else if (t === this.ep) l.push(q | t << 7 | 1 << 14); }
        continue;
      }
      const lejos = v > 2 && v < 6;
      for (const d of SALTOS[v]) for (let p = q + d; !(p & 0x88); p += d) { const w = b[p] * s; if (w > 0) break; if (w || !comen) l.push(q | p << 7); if (w || !lejos) break; }
      if (v === 6 && !comen) {
        const c = s > 0 ? this.en & 3 : this.en >> 2;
        if (c && !this.ataca(q, -s)) {
          if (c & 1 && !b[q + 1] && !b[q + 2] && !this.ataca(q + 1, -s)) l.push(q | (q + 2) << 7 | 6 << 14);
          if (c & 2 && !b[q - 1] && !b[q - 2] && !b[q - 3] && !this.ataca(q - 1, -s)) l.push(q | (q - 2) << 7 | 6 << 14);
        }
      }
    }
    return l;
  }
  // Hace la jugada. Si deja al propio rey en jaque la deshace y devuelve false
  haz(j) {
    const b = this.b, s = this.s, q = j & 127, p = (j >> 7) & 127, c = j >> 14, v = b[q], ep = this.ep;
    let w = b[p], wq = p; if (c === 1) { wq = p + 16 * s; w = b[wq]; }
    this.pila.push([j, w, this.en, ep, this.quietas, this.h, this.g]);
    if (w) { b[wq] = 0; this.cruza(w, wq); }
    b[q] = 0; this.cruza(v, q); const n = c > 1 && c < 6 ? c * s : v; b[p] = n; this.cruza(n, p);
    if (v === 6 * s) this.rey[s > 0 ? 0 : 1] = p;
    if (c === 6) { const [r, t] = p > q ? [q + 3, q + 1] : [q - 4, q - 1]; b[t] = b[r]; b[r] = 0; this.cruza(4 * s, r); this.cruza(4 * s, t); }
    let en = this.en;
    if (en) { if (q === 116) en &= ~3; else if (q === 4) en &= ~12; if (q === 119 || p === 119) en &= ~1; if (q === 112 || p === 112) en &= ~2; if (q === 7 || p === 7) en &= ~4; if (q === 0 || p === 0) en &= ~8; }
    if (en !== this.en) { this.h ^= Z.e[this.en] ^ Z.e[en]; this.g ^= Z.e[this.en + 16] ^ Z.e[en + 16]; this.en = en; }
    if (ep >= 0) { this.h ^= Z.x[ep]; this.g ^= Z.x[ep + 128]; }
    this.ep = -1;
    // Solo se apunta la casilla de «al paso» si hay un peón que pueda comer: si no, sería la misma posición con otro nombre
    if (c === 7 && ((!((p - 1) & 0x88) && b[p - 1] === -s) || (!((p + 1) & 0x88) && b[p + 1] === -s))) { this.ep = q - 16 * s; this.h ^= Z.x[this.ep]; this.g ^= Z.x[this.ep + 128]; }
    this.quietas = w || v === s ? 0 : this.quietas + 1;
    this.s = -s; this.h ^= Z.t[0]; this.g ^= Z.t[1];
    if (this.ataca(this.rey[s > 0 ? 0 : 1], -s)) { this.deshaz(); return false; }
    return true;
  }
  deshaz() {
    const [j, w, en, ep, qu, h, g] = this.pila.pop(), b = this.b, s = -this.s, q = j & 127, p = (j >> 7) & 127, c = j >> 14, n = b[p];
    this.s = s; b[p] = 0; b[q] = c > 1 && c < 6 ? s : n; if (w) b[c === 1 ? p + 16 * s : p] = w;
    if (n === 6 * s) this.rey[s > 0 ? 0 : 1] = q;
    if (c === 6) { const [r, t] = p > q ? [q + 3, q + 1] : [q - 4, q - 1]; b[r] = b[t]; b[t] = 0; }
    this.en = en; this.ep = ep; this.quietas = qu; this.h = h; this.g = g;
  }
  legales() { return this.casi().filter((j) => { if (!this.haz(j)) return false; this.deshaz(); return true; }); }
  // ¿Queda material para dar mate? Rey contra rey, con un caballo o con un alfil, no; con alfiles del mismo color, tampoco
  basta() {
    let n = 0; const al = [];
    for (let q = 0; q < 128; q++) { if (q & 0x88) continue; const k = Math.abs(this.b[q]); if (!k || k === 6) continue; if (k !== 2 && k !== 3) return true; if (k === 2) n++; else al.push(((q >> 4) + q) & 1); }
    return n > 1 || (n && al.length) || new Set(al).size > 1;
  }

  // Lo buena que es la posición para quien mueve, en centésimas de peón
  nota() {
    const b = this.b; let m = 0, f = 0, fase = 0, alB = 0, alN = 0;
    const pb = P1, pn = P2; pb.fill(-1); pn.fill(8); const cb = C1, cn = C2; cb.fill(0); cn.fill(0); // por columnas: el peón más atrasado, y cuántos
    for (let q = 0; q < 120; q++) { if (q & 0x88) { q += 7; continue; } const v = b[q]; if (v === 1) { const x = q & 7, y = q >> 4; cb[x]++; if (y > pb[x]) pb[x] = y; } else if (v === -1) { const x = q & 7, y = q >> 4; cn[x]++; if (y < pn[x]) pn[x] = y; } }
    for (let q = 0; q < 120; q++) {
      if (q & 0x88) { q += 7; continue; }
      const v = b[q]; if (!v) continue;
      const s = v > 0 ? 1 : -1, k = v * s, x = q & 7, y = q >> 4, o = s > 0 ? q : (7 - y) * 16 + x;
      let u = VALOR[k] + SITIO.m[k][o], w = FINAL[k] + SITIO.f[k][o]; fase += FASE[k];
      if (k === 1) {
        const mio = s > 0 ? cb : cn; if (mio[x] > 1) { u -= 7; w -= 14; }
        if (!(x > 0 && mio[x - 1]) && !(x < 7 && mio[x + 1])) { u -= 10; w -= 12; }
        let libre = true; for (let i = x - 1; i < x + 2 && libre; i++) if (i >= 0 && i < 8) { if (s > 0) { for (let z = (y - 1) * 16 + i; z >= 0; z -= 16) if (b[z] === -1) { libre = false; break; } } else for (let z = (y + 1) * 16 + i; z < 128; z += 16) if (b[z] === 1) { libre = false; break; } }
        if (libre) { const av = s > 0 ? 6 - y : y - 1; u += 4 * av * av / 2; w += 10 + 7 * av * av / 1.5; }
      } else if (k === 3) { if (s > 0) alB++; else alN++; let n = 0; for (const d of SALTOS[3]) for (let p = q + d; !(p & 0x88); p += d) { n++; if (b[p]) break; } u += 4 * (n - 6); w += 4 * (n - 6); }
      else if (k === 4) { const mio = s > 0 ? cb : cn, su = s > 0 ? cn : cb; if (!mio[x]) u += su[x] ? 10 : 22; let n = 0; for (const d of SALTOS[4]) for (let p = q + d; !(p & 0x88); p += d) { n++; if (b[p]) break; } u += 2 * (n - 6); w += 4 * (n - 6); }
      else if (k === 6) { // peones que tapan al rey
        const mio = s > 0 ? cb : cn; let n = 0;
        for (let i = -1; i < 2; i++) { const p = q - 16 * s + i; if ((p & 0x88)) { n += 1; continue; } if (b[p] === s) n += 3; else if (!((p - 16 * s) & 0x88) && b[p - 16 * s] === s) n += 2; else if (x + i >= 0 && x + i < 8 && !mio[x + i]) n -= 2; }
        u += 5 * n;
      }
      m += s * u; f += s * w;
    }
    if (alB > 1) { m += 28; f += 42; } if (alN > 1) { m -= 28; f -= 42; }
    if (fase > 24) fase = 24;
    let r = (m * fase + f * (24 - fase)) / 24;
    // Con ventaja y sin peones en contra: llevar al otro rey al borde y acercar el propio, que es como se da mate
    if (fase < 9 && Math.abs(r) > 350) { const s = r > 0 ? 1 : -1, k = this.rey[s > 0 ? 1 : 0], y = this.rey[s > 0 ? 0 : 1], cx = Math.abs((k & 7) - 3.5), cy = Math.abs((k >> 4) - 3.5); r += s * (12 * Math.max(cx, cy) + 6 * (cx + cy) + 5 * (14 - Math.abs((k & 7) - (y & 7)) - Math.abs((k >> 4) - (y >> 4)))); }
    return Math.round(r) * this.s + 10;
  }
}
const P1 = new Int8Array(8), P2 = new Int8Array(8), C1 = new Int8Array(8), C2 = new Int8Array(8);

// ---------------- Cómo calcula ----------------
export const MATE = 30000;
const BITS = 17, TAM = 1 << BITS, MASCARA = TAM - 1;
let TG = null, TJ, TV, TP; // posiciones ya vistas: comprobación, jugada, valor y profundidad con su clase (0 exacto, 1 al menos, 2 como mucho)

// Al acabarse el tiempo deja pos a medio deshacer: hay que darle una posición de usar y tirar.
// nivel: { prof, ruido, ms, tope }. antes: las posiciones de la partida que se pueden repetir, como pares [h, g]
export function mejor(pos, { prof, ruido = 0, ms = 400, tope = 4e5 }, antes = [], azar = Math.random) {
  if (!TG) { TG = new Int32Array(TAM); TJ = new Int32Array(TAM); TV = new Int16Array(TAM); TP = new Int16Array(TAM).fill(-1); } else TP.fill(-1);
  const raiz = pos.legales(); if (raiz.length < 2) return raiz[0];
  const t0 = Date.now(), basta = {}, matan = Array.from({ length: 64 }, () => [0, 0]), hist = new Int32Array(13 * 128), via = antes.slice();
  let n = 0;
  const orden = (l, tj, ply) => {
    const b = pos.b, ks = matan[ply] || matan[63], v = new Map();
    for (const j of l) { const c = j >> 14, w = b[(j >> 7) & 127], p = b[j & 127]; v.set(j, j === tj ? 1e9 : w || c === 1 ? 1e7 + 16 * Math.abs(w || 1) * 100 - Math.abs(p) : c === 5 ? 9e6 : j === ks[0] ? 8e6 : j === ks[1] ? 7e6 : hist[(p + 6) * 128 + ((j >> 7) & 127)]); }
    return l.sort((x, y) => v.get(y) - v.get(x));
  };
  const mira = () => { if ((++n & 1023) === 0 && (n > tope || Date.now() - t0 > ms)) throw basta; };
  // Solo capturas, hasta que se calma: si no, se pararía a contar a mitad de un cambio de piezas
  function calma(al, be, ply) {
    mira();
    const v0 = pos.nota(); if (v0 >= be) return v0; if (v0 > al) al = v0; let m = v0;
    for (const j of orden(pos.casi(true), 0, ply)) {
      const w = Math.abs(pos.b[(j >> 7) & 127]) || 1; if (j >> 14 < 2 && v0 + VALOR[w] + 180 < al) continue;
      if (!pos.haz(j)) continue; const v = -calma(-be, -al, ply + 1); pos.deshaz();
      if (v > m) { m = v; if (v > al) al = v; if (al >= be) break; }
    }
    return m;
  }
  const repetida = () => { const { h, g } = pos; for (let i = via.length - 2, k = 0; i >= 0 && k <= pos.quietas; i--, k++) if (via[i][0] === h && via[i][1] === g) return true; return false; };
  function baja(d, al, be, ply, nulo) {
    mira();
    if (pos.quietas >= 100 || repetida()) return 0;
    const jaque = pos.jaque(); if (jaque) d++;
    if (d <= 0) return calma(al, be, ply);
    const i = pos.h & MASCARA; let tj = 0;
    if (TP[i] >= 0 && TG[i] === pos.g) { tj = TJ[i]; const c = TP[i] & 3; if (TP[i] >> 2 >= d) { let v = TV[i]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; if (c === 0 || (c === 1 && v >= be) || (c === 2 && v <= al)) return v; } }
    // Si aun pasando el turno se va muy bien, no hace falta mirar más
    if (nulo && !jaque && d > 2 && be < MATE - 200 && be > 200 - MATE && conPiezas(pos)) {
      const { ep, h, g } = pos; if (ep >= 0) { pos.h ^= Z.x[ep]; pos.g ^= Z.x[ep + 128]; pos.ep = -1; } pos.s = -pos.s; pos.h ^= Z.t[0]; pos.g ^= Z.t[1]; via.push([pos.h, pos.g]);
      const v = -baja(d - 3, -be, 1 - be, ply + 1, false);
      via.pop(); pos.s = -pos.s; pos.ep = ep; pos.h = h; pos.g = g; if (v >= be) return be;
    }
    const al0 = al; let m = -Infinity, mj = 0, k = 0;
    for (const j of orden(pos.casi(), tj, ply)) {
      const w = pos.b[(j >> 7) & 127], p = pos.b[j & 127]; if (!pos.haz(j)) continue;
      via.push([pos.h, pos.g]); k++; let v; const tranquila = !w && !(j >> 14 > 0 && j >> 14 < 6);
      if (k === 1) v = -baja(d - 1, -be, -al, ply + 1, true);
      else { const r = tranquila && k > 4 && d > 2 && !jaque ? (k > 12 ? 2 : 1) : 0; v = -baja(d - 1 - r, -al - 1, -al, ply + 1, true); if (v > al && (r || v < be)) v = -baja(d - 1, -be, -al, ply + 1, true); }
      via.pop(); pos.deshaz();
      if (v > m) { m = v; mj = j; if (v > al) al = v; if (al >= be) { if (tranquila) { const ks = matan[ply] || matan[63]; if (ks[0] !== j) { ks[1] = ks[0]; ks[0] = j; } hist[(p + 6) * 128 + ((j >> 7) & 127)] += d * d; } break; } }
    }
    if (!k) return jaque ? ply - MATE : 0;
    let v = m; if (v > MATE - 200) v += ply; else if (v < 200 - MATE) v -= ply;
    TG[i] = pos.g; TJ[i] = mj; TV[i] = v; TP[i] = d << 2 | (m >= be ? 1 : m <= al0 ? 2 : 0);
    return m;
  }
  const despiste = new Map(raiz.map((j) => [j, Math.round((azar() - azar()) * ruido)]));
  let l = orden(raiz.slice(), 0, 0).sort((x, y) => despiste.get(y) - despiste.get(x)), res = l[0];
  try {
    for (let d = 1; d <= prof; d++) {
      let al = -Infinity, ha = l[0]; const notas = new Map();
      for (const j of l) {
        pos.haz(j); via.push([pos.h, pos.g]);
        // Las que no pueden ganar a la mejor, ni contando el despiste, se cortan pronto
        const x = despiste.get(j), v = -baja(d - 1, -MATE - 1, al === -Infinity ? MATE + 1 : x - al, 1, true) + x;
        via.pop(); pos.deshaz(); notas.set(j, v); if (v > al) { al = v; ha = j; }
      }
      res = ha; l = l.slice().sort((x, y) => (y === ha) - (x === ha) || notas.get(y) - notas.get(x));
      if (Math.abs(al) > MATE - 200 || Date.now() - t0 > ms * .55) break;
    }
  } catch (x) { if (x !== basta) throw x;  }
  mejor.n = n; return res;
}
// Con solo rey y peones no vale saltarse el turno: hay finales en los que lo malo es tener que mover
const conPiezas = (pos) => { for (let q = 0; q < 120; q++) { if (q & 0x88) { q += 7; continue; } const v = pos.b[q] * pos.s; if (v > 1 && v < 6) return true; } return false; };
