// De un archivo MusicXML a lo que necesita el atril: cada voz por separado, con las notas marcadas para saber de quién son.
// Todas las notas llevan un id «v<voz>-<número>» y los compases, «c<número>»: con ellos se sabe qué se ilumina en cada vista.
const hijos = (e, n) => [...e.children].filter((x) => x.tagName === n);
const hijo = (e, n) => hijos(e, n)[0] || null;
const txt = (e, n) => { const x = e && e.querySelector(n); return x ? x.textContent.trim() : ''; };
const num = (e, n, d = 0) => { const v = parseFloat(txt(e, n)); return Number.isFinite(v) ? v : d; };
const PASOS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const NOMBRES = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
const midi = (n) => { const p = hijo(n, 'pitch'); return p ? 12 * (num(p, 'octave') + 1) + PASOS[txt(p, 'step')] + num(p, 'alter') : null; };

export function lee(texto) {
  const d = new DOMParser().parseFromString(texto, 'application/xml');
  if (d.querySelector('parsererror') || !d.querySelector('score-partwise')) throw new Error('raro');
  return d;
}

// ---- Dos voces escritas en el mismo pentagrama: una parte para cada una ----
// Se recorre el compás llevando la cuenta del tiempo y se rehace con una sola voz. En los compases en que solo hay una
// escrita, las dos cantan lo mismo, o la nota de arriba y la de abajo de cada acorde
const dura = (n) => (hijo(n, 'grace') ? 0 : num(n, 'duration'));
function reparte(compas, cual, v1, v2) {
  const d = compas.ownerDocument, notas = [];
  let t = 0, antes = 0;
  const quita = [];
  for (const e of [...compas.children]) {
    if (e.tagName === 'backup') { t -= num(e, 'duration'); quita.push(e); }
    else if (e.tagName === 'forward') { t += num(e, 'duration'); quita.push(e); }
    else if (e.tagName === 'note') {
      const acorde = !!hijo(e, 'chord'), en = acorde ? antes : t;
      notas.push({ e, t: en, d: dura(e), v: txt(e, 'voice') || '1', acorde });
      if (!acorde) { antes = t; t += dura(e); }
    }
  }
  const largo = Math.max(0, ...notas.map((n) => n.t + n.d));
  const dos = notas.some((n) => n.v === v2 && midi(n.e) != null) && notas.some((n) => n.v === v1 && midi(n.e) != null);
  quita.forEach((e) => e.remove());
  let mias = notas.filter((n) => n.v === (dos ? (cual ? v2 : v1) : notas.some((x) => x.v === v2 && midi(x.e) != null) ? v2 : v1));
  if (!dos) { // de cada acorde, la de arriba o la de abajo
    const g = [];
    for (const n of mias) if (n.acorde && g.length) g[g.length - 1].push(n); else g.push([n]);
    mias = g.map((l) => l.slice().sort((a, b) => midi(b.e) - midi(a.e))[cual ? l.length - 1 : 0]);
    mias.forEach((n) => { const c = hijo(n.e, 'chord'); if (c) c.remove(); });
  }
  const si = new Set(mias.map((n) => n.e));
  notas.forEach((n) => { if (!si.has(n.e)) n.e.remove(); });
  let cur = 0;
  const hueco = (antesDe, n) => { const f = d.createElement('forward'), x = d.createElement('duration'); x.textContent = String(n); f.append(x); if (antesDe) antesDe.before(f); else compas.append(f); };
  for (const n of mias) {
    if (n.acorde && dos) continue;
    if (n.t > cur + 1e-6) hueco(n.e, n.t - cur);
    const s = hijo(n.e, 'stem'); if (s) s.remove();
    const v = hijo(n.e, 'voice'); if (v) v.textContent = '1';
    cur = Math.max(cur, n.t + n.d);
  }
  if (cur < largo - 1e-6 && mias.length) hueco(null, largo - cur);
}

// Dos voces en dos pentagramas unidos por una llave (tenores y bajos): cada pentagrama, a su parte
function separa(compas, cual) {
  let t = 0, antes = 0, cur = 0;
  const d = compas.ownerDocument, l = [];
  for (const e of [...compas.children]) {
    if (e.tagName === 'backup') { t -= num(e, 'duration'); e.remove(); } else if (e.tagName === 'forward') { t += num(e, 'duration'); e.remove(); }
    else if (e.tagName === 'note') {
      const ac = !!hijo(e, 'chord'), en = ac ? antes : t; if (!ac) { antes = t; t += dura(e); }
      if ((+txt(e, 'staff') || 1) === cual + 1) l.push({ e, t: en, d: dura(e), ac }); else e.remove();
    } else if (e.tagName === 'direction' && hijo(e, 'staff') && +txt(e, 'staff') !== cual + 1) e.remove();
    else if (e.tagName === 'attributes') {
      hijos(e, 'staves').forEach((x) => x.remove());
      for (const n of ['clef', 'key', 'transpose', 'staff-details']) hijos(e, n).forEach((x) => { const k = x.getAttribute('number'); if (k && +k !== cual + 1) x.remove(); else x.removeAttribute('number'); });
    }
  }
  for (const n of l) {
    if (!n.ac && n.t > cur + 1e-6) { const f = d.createElement('forward'), x = d.createElement('duration'); x.textContent = String(n.t - cur); f.append(x); n.e.before(f); }
    else if (!n.ac && n.t < cur - 1e-6) { const f = d.createElement('backup'), x = d.createElement('duration'); x.textContent = String(cur - n.t); f.append(x); n.e.before(f); }
    if (!n.ac) cur = n.t + n.d;
    const st = hijo(n.e, 'staff'); if (st) st.remove();
  }
}
// Lo que dura cada compás de una voz, en negras, y el compás escrito al empezar
function largos(p) {
  const dur = []; let div = 1, ts = null, cambios = 0;
  for (const c of hijos(p, 'measure')) {
    for (const a of hijos(c, 'attributes')) { div = num(a, 'divisions', div); const x = hijo(a, 'time'); if (x) { cambios++; ts = num(x, 'beats', 4) * 4 / num(x, 'beat-type', 4); } }
    let t = 0, m = 0; for (const e of c.children) { if (e.tagName === 'backup') t -= num(e, 'duration'); else if (e.tagName === 'forward' || (e.tagName === 'note' && !hijo(e, 'chord'))) t += e.tagName === 'note' ? dura(e) : num(e, 'duration'); m = Math.max(m, t); }
    dur.push(+(m / div).toFixed(3));
  }
  return { dur, ts, cambios };
}
// El compás que se lee mal (un 3 por 4 tomado por un 4 por 4) se nota en que todos duran lo mismo y no es eso.
// Si a mitad de la obra cambia (de 3 por 4 a 2 por 4), se pone el cambio donde empieza a durar otra cosa.
function cuadra(partes) {
  const { dur, ts, cambios } = largos(partes[0].p), L = dur[Math.floor(dur.length / 2)];
  if (cambios !== 1 || !L || dur.filter((x) => Math.abs(x - ts) < 0.01).length > dur.length * 0.3) return;
  // Al no cuadrar el primero, el lector lo toma por una entrada y empieza a contar en 0
  const cuenta = () => { for (const { p } of partes) { const cs = hijos(p, 'measure'); if (cs[0].getAttribute('number') === '0') cs.forEach((c, i) => c.setAttribute('number', i + 1)); } };
  const pon = (x, n) => { hijo(x, 'beats').textContent = String(n); hijo(x, 'beat-type').textContent = '4'; x.removeAttribute('symbol'); };
  if (Number.isInteger(L) && dur.filter((x) => x === L).length >= dur.length * 0.7) { cuenta(); for (const { p } of partes) p.querySelectorAll('attributes>time').forEach((x) => pon(x, L)); return; }
  // Tramos de tres compases o más, todos enteros y con las voces de acuerdo; el último compás puede quedar corto
  const n = dur.length, vale = partes.every(({ p }) => largos(p).dur.every((x, i) => i === n - 1 || x === dur[i]));
  // (un compás al que le falta un silencio pequeño cuenta como los de detrás)
  const tramos = []; dur.slice(0, -1).map((x, i) => (x < dur[i + 1] && dur[i + 1] - x <= 0.5 ? dur[i + 1] : x)).forEach((x, i) => { const u = tramos[tramos.length - 1]; if (u && u.x === x) u.n++; else tramos.push({ x, i, n: 1 }); });
  if (!vale || tramos.some((t) => t.n < 3 || !Number.isInteger(t.x) || t.x < 2)) return;
  cuenta();
  for (const { p } of partes) {
    const cs = hijos(p, 'measure'), d = p.ownerDocument;
    p.querySelectorAll('attributes>time').forEach((x) => pon(x, tramos[0].x));
    for (const t of tramos.slice(1)) {
      let a = hijo(cs[t.i], 'attributes'); if (!a) { a = d.createElement('attributes'); cs[t.i].prepend(a); }
      const x = d.createElement('time'); x.append(d.createElement('beats'), d.createElement('beat-type')); pon(x, t.x);
      const tras = [...a.children].filter((e) => /^(footnote|level|divisions|key)$/.test(e.tagName)).pop(); if (tras) tras.after(x); else a.prepend(x);
    }
  }
}

// ---- Cómo se llama cada voz ----
const CLASES = [['piano', /pian|[oó]rgan|organ|teclad|acomp|keyb|^pno|^org/i], ['mezzo', /mezzo|^m\.?\s?s/i], ['contralto', /alto|contral|^a\d?\b|^c\d?\b|^a\.|^c\./i], ['soprano', /sopr|triple|tiple|^s\d?\b|^s\./i], ['tenor', /ten|^t\d?\b|^t\./i], ['bajo', /bass|bajo|bar[ií]t|^b\d?\b|^b\.|bar\./i], ['hombres', /hombre|^men|male|^tb\b/i]];
const BONITO = { piano: 'Piano', mezzo: 'Mezzo', contralto: 'Contralto', soprano: 'Soprano', tenor: 'Tenor', bajo: 'Bajo', hombres: 'Hombres' };
const clase = (n) => { const l = (n || '').trim(); const e = CLASES.find(([, r]) => r.test(l)); return e ? e[0] : ''; };
// «S A» o «Soprano y contralto»: las dos voces de un pentagrama compartido
const pareja = (n) => { const p = String(n || '').split(/\s*[\/&+,\n]\s*|\s+(?:y\s+)?/).filter(Boolean).map(clase); return p.length === 2 && p[0] && p[1] ? p : null; };
function nombra(partes) {
  const cl = partes.map((p) => p.clase || clase(p.escrito));
  const cantan = partes.map((_, i) => i).filter((i) => cl[i] !== 'piano' && partes[i].pentas < 2);
  // Sin nombres que se entiendan, o con el mismo en varias de clase distinta, se ponen por su orden, de aguda a grave
  const dudosas = cantan.some((i) => !cl[i]) || (cantan.length > 1 && new Set(cantan.map((i) => cl[i])).size === 1 && cl[cantan[0]] !== 'contralto' && cl[cantan[0]] !== 'soprano') ;
  if (dudosas) {
    const L = { 1: [''], 2: ['soprano', 'contralto'], 3: ['soprano', 'contralto', 'hombres'], 4: ['soprano', 'contralto', 'tenor', 'bajo'] }[cantan.length];
    if (L) cantan.forEach((i, k) => { if (!cl[i] || cantan.every((j) => !cl[j] || cl[j] === cl[cantan[0]])) cl[i] = L[k]; });
  }
  partes.forEach((p, i) => { if (p.pentas > 1) cl[i] = 'piano'; });
  const veces = {}, van = {};
  const nom = partes.map((p, i) => BONITO[cl[i]] || p.escrito || 'Voz');
  nom.forEach((n) => { veces[n] = (veces[n] || 0) + 1; });
  return partes.map((p, i) => {
    const n = nom[i]; van[n] = (van[n] || 0) + 1;
    return { clase: cl[i] || 'otra', nombre: n + (veces[n] > 1 ? ' ' + van[n] : '') };
  });
}

// Prepara el archivo una sola vez. Devuelve { xml, voces: [{ clase, nombre, notas, min, max }], compases, pulsos, titulo, autor, tempo }
export function normaliza(texto) {
  const d = lee(texto), raiz = d.querySelector('score-partwise'), lista = raiz.querySelector('part-list');
  const titulo = txt(raiz, 'work-title') || txt(raiz, 'movement-title');
  const autor = [...raiz.querySelectorAll('identification creator')].filter((c) => c.getAttribute('type') === 'composer').map((c) => c.textContent.trim())[0] || '';
  raiz.querySelectorAll('credit,defaults,print,identification,work,movement-title,sound[dynamics]').forEach((e) => e.remove());
  // Entradas de otras voces y notas pequeñas (grace) se dejan; los acordes cifrados y los diagramas estorban
  raiz.querySelectorAll('harmony,figured-bass').forEach((e) => e.remove());
  let partes = [];
  for (const p of hijos(raiz, 'part')) {
    const id = p.getAttribute('id'), ficha = [...lista.querySelectorAll('score-part')].find((s) => s.getAttribute('id') === id);
    const cs = hijos(p, 'measure'), pentas = Math.max(1, ...[...p.querySelectorAll('attributes>staves')].map((x) => +x.textContent || 1));
    const escrito = txt(ficha, 'part-name') || txt(ficha, 'part-abbreviation');
    let dos = null;
    if (pentas === 2) {
      const ns = [...p.querySelectorAll('note')].filter((n) => hijo(n, 'pitch')), ac = ns.filter((n) => hijo(n, 'chord')).length, ms = ns.map(midi), par = pareja(escrito);
      const sola = ac < ns.length * 0.05 && Math.min(...ms) >= 38 && Math.max(...ms) <= 72, otras = hijos(raiz, 'part').length - 1;
      if (par || (sola && otras >= 1 && otras <= 2)) {
        const q = p.cloneNode(true); p.after(q);
        for (const c of hijos(p, 'measure')) separa(c, 0);
        for (const c of hijos(q, 'measure')) separa(c, 1);
        partes.push({ p, pentas: 1, escrito, clase: par ? par[0] : 'tenor' }, { p: q, pentas: 1, escrito, clase: par ? par[1] : 'bajo' });
        continue;
      }
    }
    if (pentas === 1) {
      const cuenta = {}; let conNotas = 0, acordes = 0, sueltas = 0;
      for (const c of cs) {
        const vs = new Set(); for (const n of hijos(c, 'note')) if (hijo(n, 'pitch')) { vs.add(txt(n, 'voice') || '1'); if (hijo(n, 'chord')) acordes++; else sueltas++; }
        if (vs.size) conNotas++; vs.forEach((v) => { cuenta[v] = (cuenta[v] || 0) + 1; });
      }
      const vs = Object.keys(cuenta).sort((a, b) => +a - +b), par = pareja(escrito);
      if (vs.length >= 2 && cuenta[vs[1]] >= conNotas * 0.25) dos = [vs[0], vs[1]];
      else if (par && (vs.length >= 2 || acordes >= sueltas * 0.3)) dos = [vs[0], vs[1] || '§'];
      if (dos) {
        const q = p.cloneNode(true); p.after(q);
        for (const c of hijos(p, 'measure')) reparte(c, 0, dos[0], dos[1]);
        for (const c of hijos(q, 'measure')) reparte(c, 1, dos[0], dos[1]);
        partes.push({ p, pentas, escrito, clase: par && par[0] }, { p: q, pentas, escrito, clase: par && par[1] });
        continue;
      }
    }
    partes.push({ p, pentas, escrito });
  }
  partes = partes.filter((x) => { const hay = x.p.querySelector('note>pitch'); if (!hay) x.p.remove(); return hay; });
  if (!partes.length) throw new Error('vacia');
  cuadra(partes);
  const nombres = nombra(partes);
  lista.textContent = '';
  const voces = partes.map((x, i) => {
    const s = d.createElement('score-part'), n = d.createElement('part-name'), a = d.createElement('part-abbreviation');
    s.setAttribute('id', 'P' + i); x.p.setAttribute('id', 'P' + i);
    n.textContent = nombres[i].nombre; a.textContent = nombres[i].nombre.replace(/^(\p{L})\p{L}*/u, '$1.');
    s.append(n, a); lista.append(s);
    let k = 0, min = 127, max = 0;
    x.p.querySelectorAll('note').forEach((e) => { e.setAttribute('id', `v${i}-${k++}`); const m = midi(e); if (m != null) { min = Math.min(min, m); max = Math.max(max, m); } });
    hijos(x.p, 'measure').forEach((c, j) => { if (i === 0) c.setAttribute('id', 'c' + j); else c.removeAttribute('id'); });
    return { ...nombres[i], notas: k, min, max, pentas: x.pentas };
  });
  partes.forEach((x) => sinRayas(x.p));
  const cs = hijos(partes[0].p, 'measure');
  let cuantos = 4, de = 4; const pulsos = cs.map((c) => { const x = c.querySelector('attributes>time'); if (x) { cuantos = num(x, 'beats', 4); de = num(x, 'beat-type', 4); } return [cuantos, de]; });
  const atadas = [...raiz.querySelectorAll('note')].filter(llegaAtada).map((n) => n.getAttribute('id'));
  const tempo = !!raiz.querySelector('metronome per-minute') || !!raiz.querySelector('sound[tempo]');
  return { xml: new XMLSerializer().serializeToString(d), voces, compases: cs.map((c) => c.getAttribute('number') || ''), pulsos, titulo, autor, tempo, atadas };
}
// La nota sigue a otra igual con una ligadura de unión: se canta una sola vez. Hay programas que solo escriben el arco (tied)
const llegaAtada = (n) => [...n.querySelectorAll('tie,notations>tied')].some((t) => t.getAttribute('type') === 'stop');

// La raya que alarga una sílaba solo vale si detrás hay notas sin letra y su estrofa sigue después; si no, el dibujo la lleva hasta el final, encima de las notas
function sinRayas(p) {
  const ns = [...p.querySelectorAll('note')].filter((n) => !hijo(n, 'chord') && !hijo(n, 'grace'));
  let sigue = null; // la próxima nota con letra
  for (let i = ns.length - 1; i >= 0; i--) {
    const ls = hijos(ns[i], 'lyric'), otra = ns[i + 1];
    for (const l of ls) {
      const e = hijo(l, 'extend'); if (!e) continue;
      const v = l.getAttribute('number') || '1', larga = otra && hijo(otra, 'pitch') && !hijo(otra, 'lyric');
      if (!larga || (sigue && !hijos(sigue, 'lyric').some((y) => (y.getAttribute('number') || '1') === v))) e.remove();
    }
    if (ls.length) sigue = ns[i];
  }
}

// La que se dibuja: todas las voces o solo una, con el nombre de sus notas si se quiere
export function vista(xml, { sola = null, nombres = null }) {
  if (sola == null && nombres == null) return xml;
  const d = lee(xml), raiz = d.querySelector('score-partwise');
  if (sola != null) {
    for (const p of hijos(raiz, 'part')) if (p.getAttribute('id') !== 'P' + sola) p.remove();
    raiz.querySelectorAll('part-list>*').forEach((s) => { if (s.getAttribute('id') !== 'P' + sola) s.remove(); });
    hijos(hijo(raiz, 'part'), 'measure').forEach((c, j) => c.setAttribute('id', 'c' + j));
    raiz.querySelectorAll('part-name,part-abbreviation').forEach((n) => { n.textContent = ''; });
  }
  if (nombres != null) {
    const p = hijos(raiz, 'part').find((x) => x.getAttribute('id') === 'P' + nombres);
    // Sin ellos puestos, las de la misma nota ligada no se repiten: se canta una vez
    if (p) for (const n of p.querySelectorAll('note')) {
      n.querySelectorAll('lyric').forEach((l) => l.setAttribute('number', String((parseInt(l.getAttribute('number'), 10) || 1) + 1)));
      const pi = hijo(n, 'pitch'); if (!pi || hijo(n, 'chord') || hijo(n, 'grace') || llegaAtada(n)) continue;
      const l = d.createElement('lyric'), s = d.createElement('syllabic'), t = d.createElement('text'), al = num(pi, 'alter');
      l.setAttribute('number', '1'); s.textContent = 'single'; t.textContent = NOMBRES[txt(pi, 'step')] + (al > 0 ? '♯' : al < 0 ? '♭' : '');
      l.append(s, t);
      const primero = hijo(n, 'lyric'); if (primero) primero.before(l); else n.append(l);
    }
  }
  return new XMLSerializer().serializeToString(d);
}

// Lo que suena: notas [{ v, id, a, z, m, f, ant }] y compases [{ i, a, z }] en el orden en que se tocan (con las repeticiones), en segundos.
// Cada nota dibujada va de a a z. Las unidas por una ligadura son una sola al oído: ant es la anterior de la cadena y f, donde acaba la última.
// atadas: las de normaliza(). Para saber cuáles hay que tocar, seToca()
export function musica({ mapa, alturas }, conTempo, atadas = []) {
  const f = (conTempo ? 1 : 120 / 84) / 1000, limpia = (i) => i.replace(/-rend\d+$/, '');
  const abiertas = new Map(), notas = [], compases = [];
  let fin = 0;
  for (const e of mapa) {
    const t = e.t * f; fin = Math.max(fin, t);
    for (const i of e.off || []) { const n = abiertas.get(i); if (n) { n.z = t; abiertas.delete(i); } }
    if (e.c) { if (compases.length) compases[compases.length - 1].z = t; compases.push({ i: +limpia(e.c).slice(1), a: t, z: t }); }
    for (const i of e.on || []) {
      const id = limpia(i), m = alturas[id]; if (m == null) continue;
      const n = { v: +id.slice(1, id.indexOf('-')), id, a: t, z: t, m }; notas.push(n); abiertas.set(i, n);
    }
  }
  for (const n of abiertas.values()) n.z = fin;
  if (compases.length) compases[compases.length - 1].z = fin;
  const l = notas.filter((n) => n.z > n.a);
  une(l, new Set(atadas));
  return { notas: l, compases, fin };
}
// Une cada nota atada con la que acaba justo donde ella empieza, de la misma voz y la misma altura. Al repetir, puede no ser la de antes en el papel
function une(notas, atadas) {
  const ultimas = new Map();
  for (const n of notas) {
    const k = n.v + ':' + n.m, l = ultimas.get(k) || [], p = atadas.has(n.id) && l.find((x) => Math.abs(x.z - n.a) < 0.01 && x.a < n.a);
    if (p) { n.ant = p; l.splice(l.indexOf(p), 1); }
    ultimas.set(k, [...l.filter((x) => x.z > n.a - 0.01), n]);
  }
  for (const n of notas.slice().reverse()) { n.f ??= n.z; if (n.ant) n.ant.f = n.f; }
}
// Si se empieza a tocar en el segundo desde, una nota atada solo suena cuando la anterior se ha quedado fuera
export const seToca = (n, desde = 0) => !n.ant || n.ant.a < desde - 1e-6;
export const pulso = (mapa, conTempo) => { const v = mapa.find((e) => e.v)?.v || 120; return 60 / (conTempo ? v : v * 84 / 120); };
