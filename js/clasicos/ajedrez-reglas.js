// El ajedrez, sin pantalla: reglas y rivales. Las jugadas legales y el cálculo están en ajedrez-motor.js y la pantalla, en ajedrez.js.
// Las casillas van de 0 a 63, de izquierda a derecha y de arriba abajo, como en las damas; el sitio 0 lleva las blancas, abajo.
// Una jugada es { t: 'mueve', p: [origen, destino], c: en qué corona el peón (5 dama, 4 torre, 3 alfil, 2 caballo) }.
import { Posicion, mejor, de, a, clase, LETRAS } from './ajedrez-motor.js';

const INICIO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0';
const c64 = (q) => (q >> 4) * 8 + (q & 7);
const sale = (j) => { const c = clase(j), r = { t: 'mueve', p: [c64(de(j)), c64(a(j))] }; if (c > 1 && c < 6) r.c = c; return r; };
const igual = (x, y) => x.p[0] === y.p[0] && x.p[1] === y.p[1] && (x.c || 0) === (y.c || 0);
// Las jugadas de una posición se piden varias veces seguidas: se recuerdan las de la última
let ultima = ['', null];
const legales = (fen) => { if (ultima[0] !== fen) ultima = [fen, new Posicion(fen).legales()]; return ultima[1]; };
const sinCuenta = (fen) => fen.slice(0, fen.lastIndexOf(' '));

const NIVEL = [null, { prof: 1, ruido: 210 }, { prof: 1, ruido: 95 }, { prof: 2, ruido: 90 }, { prof: 3, ruido: 75, ms: 900 }, { prof: 20, ruido: 0, ms: 1400 }];
export const VALEN = [0, 1, 3, 3, 5, 9, 0];

export const reglas = {
  id: 'ajedrez', sv: 1,
  // f: la posición, escrita en FEN · vistas: las que se podrían repetir · ult: la última jugada · jaque: hay jaque
  crea: () => ({ f: INICIO, vistas: [sinCuenta(INICIO)], jaque: false, gana: null, por: '', pasos: [] }),
  turno: (e) => (e.gana === null ? (e.f.split(' ')[1] === 'w' ? 0 : 1) : -1),
  jugadas: (e) => (e.gana === null ? legales(e.f).map(sale) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'mueve' || !Array.isArray(j.p)) return null;
    const m = legales(e0.f).find((x) => igual(sale(x), j)); if (m === undefined) return null;
    const p = new Posicion(e0.f), i = p.s > 0 ? 0 : 1, c = clase(m), q = de(m), r = a(m), come = c === 1 ? r + 16 * p.s : p.b[r] ? r : -1, pasos = [];
    if (come >= 0) pasos.push(['come', c64(come)]);
    pasos.push(['va', c64(q), [c64(r)]]);
    if (c === 6) pasos.push(['va', c64(r > q ? q + 3 : q - 4), [c64(r > q ? q + 1 : q - 1)]]);
    if (c > 1 && c < 6) pasos.push(['cambia', c64(r), c, i]);
    p.haz(m);
    const f = p.fen(), k = sinCuenta(f), vistas = p.quietas ? [...e0.vistas, k] : [k];
    const e = { f, vistas, jaque: p.jaque(), gana: null, por: '', pasos };
    if (!legales(f).length) { e.gana = e.jaque ? i : -1; e.por = e.jaque ? 'mate' : 'ahogado'; }
    else if (!p.basta()) { e.gana = -1; e.por = 'material'; }
    else if (vistas.filter((x) => x === k).length > 2) { e.gana = -1; e.por = 'repite'; }
    else if (p.quietas >= 100) { e.gana = -1; e.por = 'quietas'; }
    return e;
  },
  // Las piezas que hay: [{ p, c, k }]
  fichas(e) {
    const l = []; let p = 0;
    for (const x of e.f.split(' ')[0]) { if (x === '/') continue; if (x > '0' && x < '9') { p += +x; continue; } const m = x.toLowerCase(); l.push({ p: p++, c: x === m ? 1 : 0, k: LETRAS.indexOf(m) }); }
    return l;
  },
  puntos: (e, i) => reglas.fichas(e).reduce((n, x) => n + (x.c === i ? VALEN[x.k] : 0), 0),
  fin(e) {
    if (e.gana === null) return null;
    const v = [0, 1].map((i) => reglas.puntos(e, i)), texto = { mate: '', ahogado: 'Rey ahogado: no está en jaque, pero no se puede mover nada.', material: 'Con esas piezas ya no se puede dar mate.', repite: 'La misma posición ha salido tres veces.', quietas: 'Cincuenta jugadas de cada uno sin comer ni mover un peón.' }[e.por];
    const det = (i) => (e.gana < 0 ? 'Tablas' : e.gana === i ? 'Jaque mate' : '');
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: e.gana === 0 ? 1 : .5 * v[0] / 39, 1: e.gana === 1 ? 1 : .5 * v[1] / 39 }, detalle: { 0: det(0), 1: det(1) }, texto };
  },
  piensa(e, lv, azar) {
    const p = new Posicion(e.f), n = { ...NIVEL[lv] }, antes = e.vistas.map((f) => { const x = new Posicion(f + ' 0'); return [x.h, x.g]; });
    // Al empezar no juega siempre lo mismo, ni siquiera el mejor
    if (e.vistas.length < 9 && lv > 3 && reglas.fichas(e).length > 28) n.ruido = 26;
    return sale(mejor(p, n, antes, azar));
  },
};
