// Crear parientes: alguien nuevo que se parece a los suyos, con la edad que le toca, y familias enteras de una vez.
// Quién es qué de quién está en js/parentesco.js, y los personajes, en js/personajes-datos.js.
import * as D from './personajes-datos.js';
import { RASGOS } from './gente-cuerpo.js';
import { une, cabe, lee, ADULTO } from './parentesco.js';

const azar = (a, b) => a + Math.random() * (b - a), uno = (l) => l[Math.floor(Math.random() * l.length)], lim = (x, a, b) => Math.min(b, Math.max(a, x)), dos = (x) => Math.round(x * 100) / 100;

// ---------------- Edades ----------------
// La barra de la edad va de 0 a 2; esto son años, más o menos, por la estatura que tienen: el más pequeño que se puede hacer mide 1,27 m
const CHICO = 7, ESCALA = [[0, CHICO], [0.35, 14], [0.75, 18], [1, 25], [1.3, 38], [1.5, 50], [1.72, 63], [2, 88]];
const tramo = (x, i, j) => { let k = 1; while (k < ESCALA.length - 1 && x > ESCALA[k][i]) k++; const a = ESCALA[k - 1], b = ESCALA[k]; return a[j] + ((lim(x, ESCALA[0][i], ESCALA[ESCALA.length - 1][i]) - a[i]) / (b[i] - a[i])) * (b[j] - a[j]); };
export const anios = (e) => tramo(e, 0, 1), edadDe = (a) => dos(tramo(a, 1, 0));
// De qué edad sale un pariente. Con otros ya puestos en el mismo sitio (hermanos, el otro abuelo), se acerca a ellos
function edadPara(p, rel, L, hombre) {
  const a = anios(p.f.edad), cerca = (id) => L.de(p.id).filter((x) => id.test(x.r)).map((x) => anios(x.p.f.edad));
  if (rel === 'pareja') return lim(a + azar(-5, 5) + (hombre ? 1.5 : -1.5), 20, 86);
  if (rel === 'hermano') { const h = cerca(/^d$/).length ? 24 : CHICO; return lim(a + uno([-1, 1]) * azar(2, 8), a >= 18 ? Math.max(19, h) : CHICO, 86); }
  if (rel === 'hijo') { const y = cerca(/^c$/), madre = Math.min(a, ...y), ya = cerca(/^d$/); if (!ya.length) return lim(madre - azar(24, 34), CHICO, 60);
    let m = CHICO, mv = -1; for (let i = 0; i < 6; i++) { const v = lim(uno(ya) + uno([-1, 1]) * azar(2, 5), CHICO, Math.max(CHICO, madre - 17)), d = Math.min(3, ...ya.map((x) => Math.abs(x - v))); if (d > mv) { m = v; mv = d; } } return m; } // que no salgan todos de la misma edad
  const o = cerca(rel === 'padre' ? /^u$/ : /^uu$/), hijos = [p, ...L.de(p.id).filter((x) => x.r === 'ud').map((x) => x.p)].map((x) => anios(x.f.edad)), mayor = Math.max(...hijos); if (o.length) return lim(uno(o) + azar(-4, 4), 20, 88);
  if (rel === 'padre') return lim(mayor + azar(23, 34), 22, 88); const m = cerca(/^u$/); return lim(m.length ? Math.max(...m) + azar(23, 32) : mayor + azar(48, 60), 42, 88);
}

// ---------------- El parecido ----------------
const CANAS = new Set([D.TINTES[8][1], D.TINTES[9][1]]), DE_EDAD = /^(arrugas|ojeras|papada|sonrisa|cabeza)$/, DE_HOMBRE = /^(mandibula|menton|nariz|cuello)$/;
// Su pelo de siempre, si ahora lo tiene blanco
const suPelo = (f) => (CANAS.has(f.pelo[1]) ? D.TINTES[f.piel >= 5 ? 0 : (f.ovalo + f.ojos) % 2 ? 2 : 1][1] : f.pelo[1]);
// Alguien de este sexo y esta edad, con la ropa y el peinado que le van. Aún no se parece a nadie
function base(hombre, a) { const e = edadDe(a); let b = null, bv = 9; for (let i = 0; i < 24; i++) { const q = D.alAzar({ hombre, nino: e < 0.5 }), v = Math.abs(q.f.edad - e) + Math.random() * 0.12; if (v < bv) { bv = v; b = q; } } b.f.edad = e; if (e < 1 && /^(entradas|corona|calvo)$/.test(b.f.pelo[0])) b.f.pelo[0] = 'corto'; if (e < 0.85) b.f.barba = 0; if (e >= 0.5 && b.anda === 'ligera') b.anda = 'normal'; return b; }
// q sale con rasgos de los suyos. de: [[personaje, cuánto pesa]…]; lo que falte hasta 1 queda como era. Cada rasgo viene entero de uno de ellos: así se reconoce la nariz del padre
function parecido(q, de) {
  const f = q.f, toca = () => { let r = Math.random(); for (const [p, k] of de) if ((r -= k) < 0) return p.f; return null; }, a = anios(f.edad), nino = a < 14, jo = nino ? 0.55 : 1;
  const cara = {}; for (const k in RASGOS) { if (DE_EDAD.test(k)) continue; const g = toca(); let v = ((g || f).cara[k] || 0) * (g ? 1 : 0.6) + azar(-0.1, 0.1); if (DE_HOMBRE.test(k)) v *= jo * (g && g.hombre > f.hombre ? 0.6 : 1); if (nino && k === 'mejillas') v += 0.2; v = lim(v, D.soloMas(k) ? 0 : -1, 1); if (Math.abs(v) > 0.05) cara[k] = dos(v); }
  cara.sonrisa = dos(azar(0.3, 0.7)); if (a > 52) cara.arrugas = dos(lim((a - 52) / 45 + azar(-0.1, 0.1), 0, 0.8)); if (a > 45 && f.peso > 0.3) cara.papada = dos(azar(0.1, 0.5)); f.cara = cara;
  let g = toca(); if (g) f.ovalo = g.ovalo; g = toca(); if (g) f.ojos = g.ojos; g = toca(); if (g && !!g.hombre === !!f.hombre) f.cejas = g.cejas;
  const T = de.reduce((s, [, k]) => s + k, 0), media = de.reduce((s, [p, k]) => s + p.f.piel * k, 0) / T, extra = 1 - T > 0.2 ? uno([-1, 0, 0, 1]) : 0; f.piel = lim((Math.random() < 0.5 ? Math.floor : Math.ceil)(media) + extra, 0, D.PIELES.length - 1); // la piel, entre la de los dos
  g = toca() || (f.piel === Math.round(media) ? null : de[0][0].f); const pelo = suPelo(g || (Math.random() < 0.6 ? de[0][0].f : f));
  f.pelo[1] = a > 70 ? D.TINTES[Math.random() < 0.6 ? 9 : 8][1] : a > 56 && Math.random() < (f.hombre ? 0.85 : 0.5) ? D.TINTES[8][1] : pelo;
  const tira = (k, s) => { f[k] = dos(lim(de.reduce((x, [p, w]) => x + p.f[k] * w, 0) * s + azar(-0.3, 0.3), -1, 1)); }; tira('alto', 0.9); tira('peso', nino ? 0.3 : 0.6); if (nino) f.musculo = 0; else tira('musculo', 0.5); return D.limpia(q);
}

// Dos o tres rasgos que se noten, para que luego se reconozcan en los hijos
function marca(q) { const l = ['nariz', 'perfil', 'aleta', 'menton', 'separacion', 'inclina', 'labios', 'pomulos', 'soplillo', 'arco', 'ojos', 'mejillas']; for (let i = 0; i < 3; i++) { const k = l.splice(Math.floor(Math.random() * l.length), 1)[0], v = azar(0.4, 0.8); q.f.cara[k] = dos(D.soloMas(k) || Math.random() < 0.6 ? v : -v); } if (Math.random() < 0.8) q.f.ovalo = Math.floor(Math.random() * 6); return D.limpia(q); }

// ---------------- Nombres ----------------
const NOMBRES = [
  [['Lucía', 'Alba', 'Triana', 'Marta', 'Sara', 'Paula', 'Carla', 'Julia', 'Valeria', 'Noa', 'Daniela', 'Vega'], ['Martín', 'Pablo', 'Hugo', 'Álvaro', 'Mario', 'Javi', 'Leo', 'Daniel', 'Lucas', 'Marcos', 'Adrián', 'Bruno']],
  [['Rocío', 'Elena', 'Cristina', 'Laura', 'Macarena', 'Inés', 'Beatriz', 'Silvia', 'Raquel', 'Irene', 'Ana', 'Marina'], ['Rafa', 'Alberto', 'Sergio', 'Jorge', 'Miguel', 'Luis', 'Fernando', 'Diego', 'Raúl', 'Carlos', 'Andrés', 'Nacho']],
  [['Carmen', 'Rosario', 'Isabel', 'Concha', 'Dolores', 'Manuela', 'Pilar', 'Reyes', 'Teresa', 'Esperanza', 'Remedios', 'Encarna'], ['Paco', 'Manolo', 'Juan', 'Joaquín', 'Antonio', 'José', 'Sebastián', 'Ángel', 'Pedro', 'Emilio', 'Vicente', 'Ramón']],
];
export function ponNombre(q, lista) { const a = anios(q.f.edad), l = NOMBRES[a < 18 ? 0 : a < 52 ? 1 : 2][q.f.hombre ? 1 : 0], hay = new Set(lista.map((p) => p.n)), libres = l.filter((n) => !hay.has(n)); q.n = uno(libres.length ? libres : l); return q; }

// ---------------- Un pariente ----------------
// De quién saca el parecido según lo que sea, y cuánto
function fuentes(p, rel, L) {
  const de = (r) => L.de(p.id).filter((x) => x.r === r).map((x) => x.p), pareja = (l) => (l.length > 1 ? [[l[0], 0.5], [l[1], 0.5]] : l.length ? [[l[0], 0.65]] : null);
  if (rel === 'pareja') return null; if (rel === 'hijo') return pareja([p, ...de('c')]); if (rel === 'hermano') return pareja(de('u')) || [[p, 0.7]];
  if (rel === 'padre') { const h = [p, ...de('ud')]; return h.length > 1 ? [[p, 0.4], [uno(h.slice(1)), 0.3]] : [[p, 0.7]]; }
  const m = de('u'); return m.length ? [[uno(m), 0.65]] : [[p, 0.45]];
}
// Uno nuevo que sea «rel» de p. Aún no está en la lista ni en el árbol
export function pariente(p, rel, hombre, lista, arbol) {
  const L = lee(arbol, lista), q = base(hombre, edadPara(p, rel, L, hombre)), S = fuentes(p, rel, L), r = S ? parecido(q, S) : marca(q); if (rel === 'pareja' && r.f.cara.arrugas == null && anios(r.f.edad) > 55) r.f.cara.arrugas = 0.3;
  r.donde = p.yo && p.donde !== 'no' ? (/pareja|hijo/.test(rel) ? 'casa' : 'pueblo') : p.donde; return ponNombre(r, lista);
}
// De los que ya hay, quiénes podrían serlo: del sexo que toca, con una edad que no choque y sin parentesco con p
export function candidatos(p, rel, hombre, lista, arbol) {
  const L = lee(arbol, lista), F = L.todos(p.id), a = anios(p.f.edad); return lista.filter((q) => {
    if (q === p || !!q.f.hombre !== !!hombre || F.has(q.id)) return false; const b = anios(q.f.edad), n = arbol[q.id], vive = n ? n.p.filter(L.vivo).length : 0, d = b - a;
    return (rel === 'pareja' ? q.f.edad >= ADULTO && !(n && n.c && L.vivo(n.c)) : rel === 'hijo' ? d < -14 && !vive : rel === 'padre' ? d > 14 : rel === 'abuelo' ? d > 32 : Math.abs(d) < 26) && !!une(arbol, lista, p, rel, q);
  });
}

// ---------------- Una familia entera ----------------
// plan: { padres: 'dos' | 'madre' | 'padre', hijas, hijos, abuelos (0 a 4), edad: 'peques' | 'jovenes' | 'mayores' }. antes: la que se estaba viendo, para no cambiar a los que siguen
export const PLAN = { padres: 'dos', hijas: 1, hijos: 1, abuelos: 0, edad: 'peques' };
export const cuantos = (P) => (P.padres === 'dos' ? 2 : 1) + P.hijas + P.hijos + P.abuelos;
const EDADES = { peques: [33, 41, CHICO, 12], jovenes: [44, 52, 14, 23], mayores: [57, 66, 26, 38] };
export function familia(P, lista, antes = null) {
  const E = EDADES[P.edad], S = antes && antes.edad === P.edad ? antes.de : {}, de = {}, L = [], todos = () => [...lista, ...L]; let arbol = {};
  const mete = (k, hace) => { const q = S[k] || ponNombre(hace(), todos()); L.push(q); de[k] = q; return q; };
  const nuevo = (h, a, S2) => { const q = base(h, a); return S2 ? parecido(q, S2) : marca(q); }, nace = [S.madre, S.padre].filter(Boolean)[0], a0 = nace ? anios(nace.f.edad) : azar(E[0], E[1]);
  const M = P.padres !== 'padre' ? mete('madre', () => nuevo(0, a0 - 1)) : null, H = P.padres !== 'madre' ? mete('padre', () => nuevo(1, a0 + azar(0, 4))) : null, A = [M, H].filter(Boolean); if (A.length > 1) arbol = une(arbol, L, M, 'pareja', H);
  const F = A.length > 1 ? [[M, 0.5], [H, 0.5]] : [[A[0], 0.65]], n = P.hijas + P.hijos; let i = 0;
  for (const [t, h, c] of [['hija', 0, P.hijas], ['hijo', 1, P.hijos]]) for (let j = 0; j < c; j++, i++) { const x = mete(t + j, () => nuevo(h, lim(E[2] + ((i + azar(0.15, 0.85)) / Math.max(1, n)) * (E[3] - E[2]), CHICO, anios(Math.min(...A.map((k) => k.f.edad))) - 17), F)); arbol = une(arbol, L, A[0], 'hijo', x); }
  // Los abuelos: primero los de un lado y luego los del otro
  const lados = [M, M, H, H].map((x) => x || A[0]), sexo = [0, 1, 0, 1]; for (let j = 0; j < P.abuelos; j++) { const s = lados[j] || A[0], x = mete('abuelo' + j, () => nuevo(sexo[j], anios(s.f.edad) + azar(24, 31), [[s, 0.65]])); const r = une(arbol, L, s, 'padre', x); if (r) arbol = r; else { L.pop(); delete de['abuelo' + j]; } }
  return { lista: L, arbol, de, edad: P.edad };
}

// ---------------- El retrato ----------------
// Cada uno en su sitio: las parejas juntas, los mayores a los lados y los niños delante. [{ p, x, z, r }], en metros
export function retrato(lista, arbol) {
  const L = lee(arbol, lista), bajito = (p) => p.f.edad < 0.55, G = lista.filter((p) => !bajito(p)), N = lista.filter(bajito), puesto = new Set(), U = [];
  for (const p of G) { if (puesto.has(p.id)) continue; const c = G.find((q) => L.par(p.id).includes(q.id)); puesto.add(p.id); if (c) puesto.add(c.id); U.push(c ? (p.f.hombre && !c.f.hombre ? [c, p] : [p, c]) : [p]); }
  // En el centro, los que tienen más familia alrededor; a cada lado, los padres de quien está a ese lado
  const lazos = (u) => u.reduce((n, p) => n + L.sube(p.id).filter(L.vivo).length + L.baja(p.id).filter(L.vivo).length, 0); U.sort((a, b) => lazos(b) - lazos(a)); const fila = U.length ? [...U[0]] : []; let turno = 0;
  for (const u of U.slice(1)) { const izq = fila.findIndex((p) => u.some((q) => L.baja(q.id).includes(p.id) || L.sube(q.id).includes(p.id) || L.de(q.id).some((x) => x.p === p && x.r === 'ud'))), i = izq < 0 ? turno++ % 2 : izq < fila.length / 2 ? 0 : 1; if (i) fila.push(...u); else fila.unshift(...u); }
  N.sort((a, b) => a.f.edad - b.f.edad);
  if (fila.length && fila.length < 3 && N.length && N.length < 3) { const l = N.length > 1 ? [N[0], ...fila, N[1]] : fila.length > 1 ? [fila[0], N[0], fila[1]] : [...fila, N[0]]; return l.map((p, i) => { const x = (i - (l.length - 1) / 2) * 0.56; return { p, x, z: bajito(p) ? 0.1 : 0, r: -x * 0.2 }; }); } // si son pocos, todos en una fila
  const filas = fila.length > 6 ? [fila.filter((_, i) => i % 2), fila.filter((_, i) => !(i % 2))] : [fila], R = [], pon = (l, z, paso) => l.forEach((p, i) => { const x = (i - (l.length - 1) / 2) * paso; R.push({ p, x, z, r: -x * 0.16 }); });
  const dos = filas.length > 1, paso = dos ? 0.66 : fila.length > 4 ? 0.54 : 0.6; if (dos) { pon(filas[0], -0.5, paso); pon(filas[1], 0, paso); } else pon(fila, N.length ? -0.22 : 0, paso);
  // Los niños, en los huecos que dejan los de detrás
  const n = N.length > 1 ? [...N.filter((_, i) => i % 2 === 0), ...N.filter((_, i) => i % 2).reverse()] : N, corre = fila.length && (filas[filas.length - 1].length + n.length) % 2 === 0 ? paso / 2 : 0;
  pon(n, dos ? 0.5 : fila.length ? 0.34 : 0, fila.length ? paso : 0.5); if (corre) for (const q of R) if (n.includes(q.p)) q.x -= corre; const X = R.map((q) => q.x), medio = (Math.min(...X) + Math.max(...X)) / 2; for (const q of R) q.x -= medio; return R;
}
export { cabe };
