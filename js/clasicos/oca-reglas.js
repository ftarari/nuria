// La oca, sin pantalla: las 63 casillas, lo que hace cada una y cómo elige el móvil. La pantalla está en oca.js. Cumple lo que se
// pide al principio de nucleo.js: el estado son datos sueltos y todo el azar llega de fuera.
//
// Se juega de dos maneras: con un dado, que es pura suerte, o tirando dos y eligiendo cuál se usa.
export const META = 63;
export const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59, 63];
export const PUENTES = [6, 12], DADOS = [26, 53], POSADA = 19, POZO = 31, LABERINTO = 42, CARCEL = 52, CALAVERA = 58;
const PENA = { [POSADA]: 1, [POZO]: 2, [CARCEL]: 2 };

// Lo que pasa al caer en la casilla n: { a: a dónde lleva, que, otra: vuelve a tirar, pena: turnos sin tirar }
export function cae(n) {
  if (n === META) return { a: n, que: 'meta' };
  if (OCAS.includes(n)) { const a = OCAS[OCAS.indexOf(n) + 1]; return { a, que: 'oca', otra: a !== META }; }
  if (PUENTES.includes(n)) return { a: PUENTES[1 - PUENTES.indexOf(n)], que: 'puente', otra: true };
  if (DADOS.includes(n)) return { a: DADOS[1 - DADOS.indexOf(n)], que: 'dados', otra: true };
  if (PENA[n]) return { a: n, que: { [POSADA]: 'posada', [POZO]: 'pozo', [CARCEL]: 'carcel' }[n], pena: PENA[n] };
  if (n === LABERINTO) return { a: 30, que: 'laberinto' };
  if (n === CALAVERA) return { a: 1, que: 'calavera' };
  return { a: n, que: null };
}
// A la meta se llega justo: lo que sobra se cuenta hacia atrás
export const avanza = (p, v) => (p + v > META ? 2 * META - p - v : p + v);

// ---------------- Las reglas como las pide el núcleo ----------------
// p: casilla de cada sitio · pena: turnos que tiene que esperar · fase: 'tira', 'elige' (con dos dados) o 'fin'
const copia = (e) => ({ ...e, p: e.p.slice(), pena: e.pena.slice(), dados: e.dados.slice(), pasos: [] });
const vales = (e) => [...new Set(e.dados)];
function mueve(e, v) {
  const c = e.va, de = e.p[c], a = avanza(de, v), x = cae(a);
  e.pasos.push(['anda', c, de, a, de + v > META]);
  e.p[c] = x.a;
  // Quien esté en el pozo sale en cuanto pasa otro por encima
  const alto = Math.max(a, de + v > META ? META : a);
  for (const i of e.juegan) if (i !== c && e.p[i] === POZO && e.pena[i] && de < POZO && alto >= POZO) { e.pena[i] = 0; e.pasos.push(['libre', i, c]); }
  if (x.que && x.que !== 'meta') e.pasos.push(['cae', c, a, x.que, x.a]);
  if (x.pena) e.pena[c] = x.pena;
  if (e.p[c] === META) { e.fase = 'fin'; return; }
  if (x.otra) { e.fase = 'tira'; e.otra = 1; return; }
  // Le toca al siguiente que no esté esperando
  e.fase = 'tira'; e.otra = 0;
  let i = c;
  for (;;) { i = e.juegan[(e.juegan.indexOf(i) + 1) % e.juegan.length]; if (!e.pena[i]) break; e.pena[i]--; e.pasos.push(['espera', i, e.pena[i], e.p[i]]); }
  e.va = i;
}

export const reglas = {
  id: 'oca', sv: 1,
  crea: ({ n, opts }) => ({ juegan: opts.juegan || Array.from({ length: n }, (_, i) => i), modo: opts.dados, p: [1, 1, 1, 1], pena: [0, 0, 0, 0], va: opts.primero ?? 0, fase: 'tira', dados: [], otra: 0, pasos: [] }),
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas: (e) => (e.fase === 'tira' ? [{ t: 'tira' }] : e.fase === 'elige' ? vales(e).map((v) => ({ t: 'mueve', v })) : []),
  // Las casillas a las que puede ir quien elige, con lo que haría en cada una
  destinos: (e) => (e.fase === 'elige' ? vales(e).map((v) => { const a = avanza(e.p[e.va], v); return { v, a, ...{ cae: cae(a) } }; }) : []),
  aplica(e0, j, azar) {
    const e = copia(e0);
    if (e.fase === 'tira' && j.t === 'tira') {
      e.dados = e.modo === 2 ? [azar(6) + 1, azar(6) + 1] : [azar(6) + 1];
      e.pasos.push(['dado', e.va, ...e.dados]);
      if (e.modo === 2) e.fase = 'elige'; else mueve(e, e.dados[0]);
      return e;
    }
    if (e.fase !== 'elige' || j.t !== 'mueve' || !vales(e).includes(j.v)) return null;
    mueve(e, j.v);
    return e;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    const l = e.juegan.slice().sort((a, b) => e.p[b] - e.p[a]), orden = [];
    for (const i of l) { const u = orden[orden.length - 1]; if (u && e.p[u[0]] === e.p[i]) u.push(i); else orden.push([i]); }
    return { orden, puntos: Object.fromEntries(l.map((i) => [i, e.p[i] / META])), detalle: Object.fromEntries(l.map((i) => [i, e.p[i] === META ? 'En el jardín' : `Casilla ${e.p[i]}`])) };
  },
  piensa(e, lv) {
    if (e.fase === 'tira') return { t: 'tira' };
    const l = vales(e), p = e.p[e.va], r = Math.random();
    let v;
    if (lv <= 1) v = l[Math.floor(Math.random() * l.length)];
    else if (lv === 2 && r < .55) v = Math.max(...l);
    else {
      // 2 y 3: lo más lejos que se quede · 4: mira también si repite o espera · 5: cuántos turnos le faltarían desde allí
      const T = lv >= 5 ? faltan() : null;
      const nota = (x) => { const c = cae(avanza(p, x)); return c.a === META ? 1e6 : T ? -(T[c.a] + (c.pena || 0) - (c.otra ? 1 : 0)) : c.a + (lv >= 4 ? (c.otra ? 8 : 0) - (c.pena || 0) * 8 : 0); };
      v = l.reduce((a, b) => (nota(b) > nota(a) ? b : a));
    }
    return { t: 'mueve', v };
  },
};

// Turnos que faltan de media desde cada casilla, eligiendo siempre lo mejor. Se calcula una vez, repasando la tabla hasta que no cambia
let tabla = null;
export function faltan() {
  if (tabla) return tabla;
  let T = Array(META + 1).fill(12); T[META] = 0;
  for (let k = 0; k < 160; k++) {
    const N = T.slice();
    for (let p = 1; p < META; p++) {
      let s = 0;
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) s += Math.min(...[a, b].map((v) => { const c = cae(avanza(p, v)); return T[c.a] + (c.pena || 0) - (c.otra ? 1 : 0); }));
      N[p] = 1 + s / 36;
    }
    T = N;
  }
  return (tabla = T);
}
