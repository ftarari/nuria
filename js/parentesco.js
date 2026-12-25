// Quién es qué de quién. Solo se guarda, de cada uno, quiénes son sus padres y quién es su pareja; lo demás (hermanos, abuelos, primos, cuñados…) sale de ahí.
// El árbol: { id: { p: [padres, dos como mucho], c: pareja, h: 1 si es hombre } }. Puede haber alguien en el árbol sin personaje: los padres de dos
// hermanos a los que no se ha creado, o una abuela que se borró. Así, sus parientes lo siguen siendo.
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), copia = (x) => JSON.parse(JSON.stringify(x));
export const ADULTO = 0.75; // desde qué edad (0 a 2) se tiene pareja e hijos
let cont = 0; const nadie = () => '~' + Date.now().toString(36) + (cont++).toString(36) + Math.floor(Math.random() * 1296).toString(36); // el id de quien no tiene personaje

// Deja el árbol en condiciones, venga de donde venga: sin quien no une a nadie, con las parejas correspondidas y sin que nadie sea su propio abuelo
export function sanea(a, lista) {
  const A = {}, hay = new Map(lista.map((p) => [p.id, p])), id = (x) => typeof x === 'string' && x.length > 0 && x.length < 21;
  for (const [k, q] of Object.entries(obj(a) ? a : {}).slice(0, 200)) { if (!id(k) || !obj(q)) continue; const n = { p: [...new Set(Array.isArray(q.p) ? q.p.filter((x) => id(x) && x !== k) : [])].slice(0, 2) }; if (id(q.c) && q.c !== k) n.c = q.c; if (q.h) n.h = 1; A[k] = n; }
  for (const n of Object.values({ ...A })) for (const x of [...n.p, n.c]) if (x && !A[x]) A[x] = { p: [] };
  for (const [k, n] of Object.entries(A)) if (n.c && A[n.c].c !== k) { if (!A[n.c].c) A[n.c].c = k; else delete n.c; }
  const sube = (de, a2, v = new Set()) => A[de].p.some((x) => x === a2 || (!v.has(x) && (v.add(x), sube(x, a2, v)))); for (const [k, n] of Object.entries(A)) n.p = n.p.filter((x) => { if (x === k) return false; const l = n.p; n.p = [x]; const mal = sube(k, k); n.p = l; return !mal; });
  for (const [k, n] of Object.entries(A)) { const p = hay.get(k); if (p) { if (p.f && p.f.hombre) n.h = 1; else delete n.h; } }
  // Quien no tiene personaje solo hace falta si une a dos o más: él y su pareja, si tampoco lo tiene, cuentan juntos
  const hijos = (...l) => Object.keys(A).filter((x) => A[x].p.some((y) => l.includes(y))), quita = (k) => { for (const x of hijos(k)) A[x].p = A[x].p.filter((y) => y !== k); if (A[k].c) delete A[A[k].c].c; delete A[k]; };
  for (let otra = true; otra;) { otra = false; for (const k of Object.keys(A)) if (A[k] && !hay.has(k)) { const c = A[k].c, junto = c && !hay.has(c) ? c : null; if (hijos(k, junto || k).length + (A[k].p.length ? 1 : 0) + (junto ? (A[junto].p.length ? 1 : 0) : c ? 1 : 0) > 1) continue; quita(k); if (junto) quita(junto); otra = true; } }
  for (const [k, n] of Object.entries(A)) if (!n.p.length && !n.c && !Object.values(A).some((x) => x.p.includes(k))) delete A[k];
  return A;
}

// ---------------- Leerlo ----------------
// Subir (u) es ir a un padre, bajar (d) a un hijo y cruzar (c) a la pareja. El camino más corto dice qué son
const NOMBRE = { c: ['pareja', 'pareja'], u: ['madre', 'padre'], d: ['hija', 'hijo'], ud: ['hermana', 'hermano'], uu: ['abuela', 'abuelo'], dd: ['nieta', 'nieto'], uuu: ['bisabuela', 'bisabuelo'], ddd: ['bisnieta', 'bisnieto'], uud: ['tía', 'tío'], udd: ['sobrina', 'sobrino'], uudd: ['prima', 'primo'], cu: ['suegra', 'suegro'], dc: ['nuera', 'yerno'], cud: ['cuñada', 'cuñado'], udc: ['cuñada', 'cuñado'], uudc: ['tía', 'tío'], cudd: ['sobrina', 'sobrino'] };
const ORDEN = ['c', 'd', 'u', 'ud', 'uu', 'dd', 'uud', 'uudc', 'udd', 'cudd', 'uudd', 'cu', 'dc', 'cud', 'udc', 'uuu', 'ddd'];
export function lee(A, lista) {
  const G = new Map(lista.map((p) => [p.id, p])), menor = (id) => G.has(id) && G.get(id).f.edad < ADULTO, vivo = (id) => G.has(id);
  const sube = (id) => (A[id] ? A[id].p.filter((x) => !menor(x)) : []), baja = (id) => (menor(id) ? [] : Object.keys(A).filter((x) => A[x].p.includes(id))), par = (id) => (A[id] && A[id].c && !menor(id) && !menor(A[id].c) ? [A[id].c] : []);
  // Todos los que tienen algo que ver con uno: [id, camino], de más cerca a más lejos
  function alrededor(id) {
    const R = [], visto = new Set([id]); let F = [[id, '']];
    while (F.length) { const S = []; for (const [k, r] of F) { const u = r[r.length - 1], fin = r.length > 1 && u === 'c'; if (fin || r.length > 3) continue; for (const [l, q] of [['u', r.includes('d') ? [] : sube(k)], ['d', baja(k)], ['c', par(k)]]) for (const x of q) if (!visto.has(x)) { visto.add(x); S.push([x, r + l]); } } R.push(...S); F = S; }
    return R;
  }
  const llama = (id, r) => (NOMBRE[r] ? NOMBRE[r][A[id] && A[id].h ? 1 : 0] : '');
  return {
    sube, baja, par, vivo, menor,
    // Los parientes que tienen personaje: [{ p, es: 'hija', r: camino }]
    de: (id) => alrededor(id).filter(([x, r]) => vivo(x) && NOMBRE[r]).map(([x, r]) => ({ p: G.get(x), es: llama(x, r), r })).sort((a, b) => ORDEN.indexOf(a.r) - ORDEN.indexOf(b.r) || b.p.f.edad - a.p.f.edad),
    // Qué es b de a: «madre», «cuñado»… Vacío si nada
    es(a, b) { const q = alrededor(a).find(([x]) => x === b); return q ? llama(b, q[1]) : ''; },
    // Toda la familia, también la política, con personaje o sin él
    todos(id) { const v = new Set([id]), P = [id]; while (P.length) { const k = P.pop(), n = A[k]; if (!n) continue; for (const x of [...n.p, n.c, ...Object.keys(A).filter((y) => A[y].p.includes(k))]) if (x && !v.has(x)) { v.add(x); P.push(x); } } return v; },
  };
}
// Una línea que lo presenta. yo: el id de quien juega. «Es tu madre» · «Hija de Carmen y Paco» · «Pareja de Paco»
export function presenta(A, lista, p, yo) {
  const L = lee(A, lista), n = (id) => (lista.find((x) => x.id === id) || {}).n, junta = (l) => l.filter(Boolean).join(' y ').replace(/ y (?=H?[ií](?![ae]))/i, ' e '), es = yo && yo !== p.id ? L.es(yo, p.id) : ''; if (es) return `Es tu ${es}`;
  const h = p.f.hombre, P = junta(L.sube(p.id).map(n)), c = junta(L.par(p.id).map(n)), H = L.baja(p.id).map(n).filter(Boolean), S = L.de(p.id).filter((x) => x.r === 'ud').map((x) => x.p.n).filter(Boolean);
  return P ? `${h ? 'Hijo' : 'Hija'} de ${P}` : c ? `Pareja de ${c}` : H.length ? `${h ? 'Padre' : 'Madre'} de ${junta(H.length > 2 ? [H.slice(0, -1).join(', '), H[H.length - 1]] : H)}` : S.length ? `${h ? 'Hermano' : 'Hermana'} de ${S[0]}` : '';
}

// ---------------- Cambiarlo ----------------
const nodo = (A, id, h) => { const n = A[id] || (A[id] = { p: [] }); if (h != null) { if (h) n.h = 1; else delete n.h; } return n; };
function cambiaId(A, de, a) { const o = A[de], n = A[a] || nodo(A, a, o && o.h); if (o) { for (const x of o.p) if (n.p.length < 2 && !n.p.includes(x)) n.p.push(x); if (o.c && !n.c) { n.c = o.c; A[o.c].c = a; } else if (o.c) delete A[o.c].c; delete A[de]; } for (const x of Object.values(A)) if (x.p.includes(de)) x.p = [...new Set(x.p.map((y) => (y === de ? a : y)))]; }
export function casa(A, a, b) { nodo(A, a).c = b; nodo(A, b).c = a; }
// El hueco de padres de alguien: el que no tiene personaje y es de ese sexo, o uno sin nadie
const hueco = (A, L, id, h) => { const n = nodo(A, id), f = n.p.find((x) => !L.vivo(x) && !!(A[x] && A[x].h) === !!h); return f || (n.p.length < 2 ? '' : null); };
const hermanos = (A, id) => { const n = A[id]; return n && n.p.length ? Object.keys(A).filter((x) => A[x].p.length === n.p.length && A[x].p.every((y) => n.p.includes(y))) : [id]; };
function ponPadre(A, L, id, nuevo, h) {
  const f = hueco(A, L, id, h); if (f == null) return false; nodo(A, nuevo, h); if (f) cambiaId(A, f, nuevo); else for (const x of hermanos(A, id)) A[x].p.push(nuevo);
  const o = A[id].p.find((x) => x !== nuevo); if (o && !A[o].c && !A[nuevo].c) casa(A, o, nuevo); return true;
}
// Los dos padres, aunque no tengan personaje
const conPadres = (A, id) => { const n = nodo(A, id); if (!n.p.length) { const m = nadie(), h = nadie(); nodo(A, m, 0); nodo(A, h, 1); casa(A, m, h); n.p = [m, h]; } return n.p; };

// Qué se puede añadir: [clave, mujer, hombre]
export const RELACIONES = [['pareja', 'Pareja', 'Pareja'], ['hijo', 'Hija', 'Hijo'], ['hermano', 'Hermana', 'Hermano'], ['padre', 'Madre', 'Padre'], ['abuelo', 'Abuela', 'Abuelo']];
// Por qué padre entra un abuelo: el que tenga sitio, antes el que ya tiene personaje. Si no hay ninguno, vacío
const lado = (A, L, id, h) => { const P = (A[id] && A[id].p) || [], l = [...P.filter(L.vivo), ...P.filter((x) => !L.vivo(x))].find((x) => { const f = hueco(A, L, x, h); return f || (f === '' && !A[x].p.some((y) => !!A[y].h === !!h)); }); return l || (P.length < 2 ? '' : null); };
export function cabe(A, lista, p, rel, h) {
  const L = lee(A, lista), B = copia(A), n = A[p.id]; if (p.f.edad < ADULTO && /pareja|hijo/.test(rel)) return false;
  return rel === 'pareja' ? !(n && n.c && L.vivo(n.c)) : rel === 'padre' ? hueco(B, L, p.id, h) != null : rel === 'abuelo' ? lado(B, L, p.id, h) != null : true;
}
// Añade a «nuevo» (ya en la lista) como lo que sea de «p». Devuelve el árbol cambiado, o null si no puede ser
export function une(A0, lista, p, rel, nuevo) {
  const A = copia(A0), L = lee(A, lista), h = nuevo.f.hombre, id = p.id, x = nuevo.id; nodo(A, id, p.f.hombre); nodo(A, x, h);
  if (rel === 'pareja') {
    for (const k of [id, x]) if (A[k].c) delete A[A[k].c].c; casa(A, id, x);
    for (const k of L.baja(id)) { const o = A[k].p.find((y) => y !== id); if (o && !L.vivo(o)) cambiaId(A, o, x); else if (!o) A[k].p.push(x); } // y es también de sus hijos, si les faltaba
  } else if (rel === 'hijo') {
    const ya = L.baja(id).map((k) => A[k].p), c = A[id].c && !L.menor(A[id].c) ? A[id].c : null, P = c ? [id, c] : ya.length ? ya[0] : [id]; if (A[x].p.some((y) => L.vivo(y) && !P.includes(y))) return null; for (const y of [...A[x].p]) { const z = P.find((k) => !A[x].p.includes(k) && !!A[k].h === !!A[y].h) || P.find((k) => !A[x].p.includes(k)); if (P.includes(y)) continue; if (z) cambiaId(A, y, z); else { for (const n of Object.values(A)) n.p = n.p.filter((k) => k !== y); if (A[y].c) delete A[A[y].c].c; delete A[y]; } } A[x].p = [...P];
  } else if (rel === 'hermano') {
    const a = A[id].p, b = A[x].p; if (b.length && a.length) { if (a.some(L.vivo) && b.some(L.vivo)) return null; const [de, q] = b.some(L.vivo) ? [a, b] : [b, a]; de.slice().forEach((y, i) => { const z = q.find((k) => !!A[k].h === !!A[y].h) || q[i]; if (z && z !== y) cambiaId(A, y, z); }); } else if (b.length) A[id].p = [...b]; else A[x].p = [...conPadres(A, id)];
  } else if (rel === 'padre') { if (!ponPadre(A, L, id, x, h)) return null; } else if (rel === 'abuelo') {
    if (!A[id].p.length) conPadres(A, id); let l = lado(A, L, id, h); if (l == null) return null;
    if (!l) { l = nadie(); const o = A[id].p[0]; nodo(A, l, !A[o].h); for (const k of hermanos(A, id)) A[k].p.push(l); if (!A[o].c) casa(A, o, l); } if (!ponPadre(A, L, l, x, h)) return null;
  }
  return sanea(A, lista);
}
// Deja a uno sin familia. Entre ellos, los demás siguen siendo lo que eran
export function suelta(A0, lista, id) { const A = copia(A0); if (!A[id]) return A; cambiaId(A, id, nadie()); delete A[id]; return sanea(A, lista); }
