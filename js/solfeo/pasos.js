// Los pasos de las lecciones que vienen después de las primeras, y los de la práctica: leer de corrido, intervalos, oído, dictado,
// cantar a primera vista, seguir una partitura. El armazón (títulos, botones, preguntas) lo pone clase.js, que se lo pasa en «K».
// Lo que se lee o se canta en cada uno lo saca musica() (genera.js) de par, gen, banco o saltos
import { h, tap } from '../ui.js';
import { pick, rnd, shuffle, clamp } from '../util.js';
import { efecto } from '../efectos.js';
import { puesto, enPuesto, midi, nombre, DURA } from './pauta.js';
import { notas, partitura, esNota, dura, largoDe, golpeDe } from './grabado.js';
import { eventos } from './tocador.js';
import { musica, comoPar, melodia, cambia, conArm, triada, tono, tonica, decir, salto, entre, aIntervalo, decirIntervalo, NUMERO } from './genera.js';
import { lo, pon } from './almacen.js';
import * as O from './oido.js';

const MAYUS = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const lista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
const conNota = (l) => l.map((n, i) => (n.p && !(l[i - 1] && l[i - 1].une) ? i : -1)).filter((i) => i >= 0);

export function pasosNuevos(K) {
  const { T, marco, titulo, boton, oir, pie, pinta, saca, van, apunta, pregunta, siguiente, frase, BIEN, TODAS, vivo, ex } = K;
  // Hace n veces lo mismo y sigue con el paso siguiente
  const repite = (n, hace) => { let k = 0; const otra = () => { if (!vivo()) return; if (k >= n) siguiente(); else hace(k, () => { k++; otra(); }); }; otra(); };
  const luego = (seg, el, fn) => setTimeout(() => { if (vivo() && el.isConnected) fn(); }, seg * 1000);
  const sitio = () => h('div', { class: 'sol-sitio' });
  const pideP = (t) => h('h2', { class: 'sol-p' }, t);
  const nota = (dib, i, v = null) => dib.querySelector(`.pt-n[data-i="${i}"]${v == null ? '' : `[data-v="${v}"]`}`);
  const franja = (dib, i, v = null) => dib.querySelector(`.pt-z[data-i="${i}"]${v == null ? '' : `[data-v="${v}"]`}`);
  const limpiar = (dib) => dib.querySelectorAll('.bien,.mal,.on').forEach((x) => x.classList.remove('bien', 'mal', 'on'));
  const alTocar = (dib, fn) => dib.addEventListener('click', (e) => { const z = e.target.closest('.pt-z'); if (z) fn(+z.dataset.i, +z.dataset.v); });
  // El acorde del tono y, después, la nota por la que se empieza
  const daNota = (m) => { const p = m.voces[m.mia].find((n) => n.p).p; return T.notas(m.suelto ? [[[p], 1.6]] : [...triada(m.arm, m.modo).map((x) => [[x], 0.42]), [triada(m.arm, m.modo), 1.1], [[p], 1.5]]); };
  const firma = (m) => (m.titulo ? h('p', { class: 'sol-firma' }, m.titulo) : null);

  // ---- Leer nombres de corrido: un renglón entero, nota tras nota ----
  function lee(p) {
    repite(p.n || 1, (k, sigue) => {
      const m = musica(p.par ? p : { gen: { de: 'C4', a: 'C5', compases: 2, salto: 3, ...p.gen } }), l = m.voces[m.mia], dib = frase({ ...comoPar(m), toque: true }), donde = conNota(l), st = sitio();
      const fila = h('div', { class: 'sol-noms', style: { '--n': 4 } }); let j = 0, fallo = false, mal = 0; // de los que cuentan, el renglón entero es uno, y se perdona una nota
      const marca = () => { dib.querySelectorAll('.pt-z.ahora').forEach((z) => z.classList.remove('ahora')); if (j < donde.length) { const z = franja(dib, donde[j]); z.classList.add('ahora'); z.ownerSVGElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
      TODAS.forEach((o) => { const b = h('button', { type: 'button' }, o); tap(b, () => {
        if (j >= donde.length) return; const x = l[donde[j]].p, ok = o === TODAS['CDEFGAB'.indexOf(x[0])]; T.una(x, 0.5);
        if (ok) { nota(dib, donde[j]).classList.add(fallo ? 'mal' : 'bien'); if (fallo) mal++; if (ex) efecto(fallo ? 'regular' : 'bien'); else apunta(!fallo, false, x); K.recuerda(x.replace(/[#b]/, ''), !fallo); fallo = false; j++; [...fila.children].forEach((c) => { c.disabled = false; c.classList.remove('mal'); }); st.replaceChildren(); marca(); if (j === donde.length) { if (ex) apunta(mal < 2, true); st.replaceChildren(saca(mal > 1 ? `Han fallado ${mal}. Ya saldrá.` : pick(BIEN), mal < 2)); luego(mal > 1 ? 1.6 : 0.9, dib, sigue); } }
        else { if (!fallo) efecto('regular'); fallo = true; b.classList.add('mal'); b.disabled = true; const a = j ? l[donde[j - 1]].p : null, d = a ? puesto(x) - puesto(a) : 0; st.replaceChildren(saca(!a ? 'No. Búscala desde el sol, que está en la segunda línea.' : d === 0 ? 'No. Es la misma que la anterior.' : `No. Está ${Math.abs(d) === 1 ? 'un puesto' : `${Math.abs(d)} puestos`} por ${d > 0 ? 'encima' : 'debajo'} de la anterior.`, false)); }
      }, 40); fila.append(b); });
      pinta(marco(dib, 'larga'), pideP(p.p || '¿Cómo se llama la señalada?'), st, h('div', { class: 'grow' }), fila, (p.n || 1) > 1 ? van(k + 1, p.n) : null); marca();
    });
  }

  // ---- Intervalos: contarlos en el papel o reconocerlos de oído ----
  const cuenta = (p, q) => { const a = Math.min(puesto(p), puesto(q)), z = Math.max(puesto(p), puesto(q)); return Array.from({ length: z - a + 1 }, (x, i) => TODAS['CDEFGAB'.indexOf(enPuesto(a + i)[0])]); };
  function intervalos(p) {
    const exacto = typeof p.cual[0] === 'string', dice = (c) => (p.nom && p.nom[c]) || MAYUS(decirIntervalo(c)), ops = p.cual.map(dice); let antes = null;
    repite(p.n, (k, sigue) => {
      let c = pick(p.cual); if (c === antes && Math.random() < 0.7) c = pick(p.cual); antes = c;
      const [a, b] = salto({ de: p.de || 'A3', a: p.a || 'C5', arm: p.arm || 0, baja: p.baja, cual: c }), dib = frase({ n: `${a}:h ${b}:h`, arm: p.arm || 0, ancho: 220, cierre: '' });
      const suena = () => T.notas([[[a], 0.9], [[b], 0.9], ...(p.juntas === false ? [] : [[[a, b], 1.6]])]), l = cuenta(a, b), s = Math.abs(midi(a) - midi(b));
      if (p.oir) dib.firstChild.classList.add('tapada');
      const bien = exacto ? `${s === 1 ? 'Hay un semitono' : `Hay ${s} semitonos`}: ${p.nom ? dice(c).toLowerCase() : decirIntervalo(c)}.` : c === 8 ? `De ${nombre(a)} a ${nombre(b)}, ocho notas: una octava.` : `${MAYUS(lista(l))}: ${['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'][l.length]} notas, una ${NUMERO[l.length]}.`;
      pregunta({ m: marco(dib), p: p.p || (p.oir ? '¿Qué distancia suena?' : exacto ? '¿Qué intervalo es?' : '¿De cuántas notas es este salto?'), ops, ok: p.cual.indexOf(c), bien, cols: ops.length === 2 || ops.length === 4 ? 2 : ops.length === 3 && ops.every((o) => o.length < 9) ? 3 : ops.length > 4 ? 2 : 1, oye: p.oir ? suena : null, van: [k + 1, p.n], al: () => { dib.firstChild.classList.remove('tapada'); suena(); }, sigue });
      if (p.oir && k) suena();
    });
  }

  // ---- De oído ----
  const alAzar = (l, antes) => { let i = rnd(l.length); if (i === antes) i = rnd(l.length); return i; };
  const OIDO = {
    modo: { p: '¿Suena mayor o menor?', ops: ['Mayor', 'Menor'], hace: (i) => { const r = 57 + rnd(7), a = [r, r + (i ? 3 : 4), r + 7]; return { oye: () => T.notas([...a.map((x) => [[x], 0.5]), [a, 1.8]]), bien: i ? 'Menor: la nota de en medio está más baja.' : 'Mayor: la nota de en medio está más alta.' }; } },
    miembro: { p: '¿Qué nota del acorde suena al final?', ops: ['La de arriba', 'La de en medio', 'La de abajo'], hace: (i) => { const r = 57 + rnd(6), a = [r, r + (rnd(2) ? 3 : 4), r + 7]; return { oye: () => T.notas([[a, 1.5], [[a[2 - i]], 1.3]]), al: () => T.notas([...a.map((x) => [[x], 0.6]), [[a[2 - i]], 1.3]]) }; } },
    final: { p: '¿Ha terminado, o se queda en el aire?', ops: ['Ha terminado', 'Se queda en el aire'], hace: (i) => {
      const arm = pick([-2, -1, 0, 1, 2]), l = melodia({ arm, de: 'B3', a: 'C5', compases: 2 }), u = l.length - 1, t = l[u].p; if (i) l[u] = { ...l[u], p: conArm(puesto(t) + pick([1, -1, 1]), arm) };
      return { oye: () => T.toca(l, null, { pulso: 100 }), bien: i ? 'La última no es la tónica: pide seguir.' : 'Acaba en la tónica, la nota donde la música descansa.' };
    } },
    choca: { p: 'Dos voces a la vez. ¿Se llevan bien o chocan?', ops: ['Se llevan bien', 'Chocan'], hace: (i) => { const r = 57 + rnd(9), d = i ? pick([1, 2, 1, 2, 11]) : pick([3, 4, 7, 8, 9, 12]); return { oye: () => T.notas([[[r, r + d], 2.4]]), bien: i ? `Chocan: están a ${d === 11 ? 'una séptima' : d === 1 ? 'un semitono' : 'un tono'}.` : `Se llevan bien: es una ${{ 3: 'tercera', 4: 'tercera', 7: 'quinta', 8: 'sexta', 9: 'sexta', 12: 'octava' }[d]}.` }; } },
    crece: { p: '¿Qué hace el sonido?', ops: ['Crece', 'Va a menos', 'Se queda igual'], hace: (i) => { const l = melodia({ de: 'C4', a: 'C5', compases: 2 }); if (i < 2) l.unshift({ signo: i ? 'ff' : 'pp' }, { signo: i ? '>' : '<' }); else l.unshift({ signo: 'mf' }); if (i < 2) l.push({ signo: '.' }, { signo: i ? 'pp' : 'ff' }); return { oye: () => T.toca(l, null, { pulso: 92 }) }; } },
    compas: { p: '¿Cómo se cuenta?', ops: ['De dos en dos', 'De tres en tres', 'De cuatro en cuatro'], hace: (i) => ({ oye: () => T.golpes(i + 2, 4, 104) }) },
    abajo: { p: 'Suenan dos voces. ¿Qué hace la de abajo?', ops: ['Sube', 'Baja', 'Se queda'], hace: (i) => { const a = 57 + rnd(6), b = a + pick([3, 4, 7, 8]), s = [2, -2, 0][i], c = pick([-2, 2, 0].filter((x) => x !== s)); const l = [[[a, b], 1.1], [[a + s, b + c], 1.6]]; return { oye: () => T.notas(l), al: () => T.notas([[[a], 1.1], [[a + s], 1.4]]) }; } },
    grado: { p: 'Después del acorde, ¿qué grado suena?', ops: ['1.º', '3.º', '5.º'], hace: (i) => { const arm = pick([-2, -1, 0, 1, 2]), a = triada(arm); return { oye: () => T.notas([...a.map((x) => [[x], 0.4]), [a, 1.2], [[a[i]], 1.4]]), al: () => T.notas([[[a[0]], 0.6], [[a[1]], 0.6], [[a[2]], 0.6], [[a[i]], 1.4]]), bien: `Es el ${['primero, la tónica', 'tercero', 'quinto'][i]}: aquí, un ${nombre(a[i])}.` }; } },
    grados: { p: 'Después de la escala, ¿qué grado suena?', ops: ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º', '7.º'], hace: (i) => { const arm = pick([-3, -2, 0, 1, 2]), k = puesto(triada(arm)[0]), e = Array.from({ length: 8 }, (x, j) => conArm(k + j, arm)); return { oye: () => T.notas([...e.map((x) => [[x], 0.34]), [[e[0], e[2], e[4]], 1.1], [[e[i]], 1.4]]), al: () => T.notas([...e.slice(0, i + 1).map((x) => [[x], 0.42]), [[e[i]], 1.1]]), bien: `Es el ${i + 1}.º: aquí, un ${nombre(e[i])}.` }; } },
  };
  function oido(p) {
    const t = OIDO[p.tipo]; let antes = -1;
    repite(p.n, (k, sigue) => {
      const i = alAzar(t.ops, antes), x = t.hace(i); antes = i;
      pregunta({ m: h('div', { class: 'sol-fig oreja', html: K.OIR }), p: p.p || t.p, ops: t.ops, ok: i, bien: x.bien || null, cols: t.ops.length === 7 ? 4 : t.ops.every((o) => o.length < 9) ? t.ops.length : 1, oye: x.oye, van: [k + 1, p.n], al: x.al || null, sigue });
      if (k) x.oye();
    });
  }

  // ---- Alteraciones y tonos ----
  function altera(p) {
    repite(p.n, (k, sigue) => {
      const arm = pick(p.de), x = conArm(puesto('B3') + rnd(10), arm), l = x[0], ops = [l, l + '#', l + 'b'].map(decir); let q = x;
      if (x.length === 2 && Math.random() < 0.6) { const con = Array.from({ length: 10 }, (y, i) => conArm(puesto('B3') + i, arm)).filter((y) => y.length === 3); if (con.length) q = pick(con); }
      const l2 = q[0], o2 = [l2, l2 + '#', l2 + 'b'].map(decir), i = q.length === 2 ? 0 : q[1] === '#' ? 1 : 2, signo = arm > 0 ? 'sostenido' : 'bemol';
      const cuales = (arm > 0 ? 'FCGDAEB' : 'BEADGCF').slice(0, Math.abs(arm)).split('').map((c) => decir(c));
      pregunta({ m: marco(frase({ n: q + ':h', arm, ancho: 190, cierre: '' }), 'gran'), p: '¿Qué se canta aquí?', ops: o2 || ops, ok: i, bien: i ? `En la clave hay ${Math.abs(arm) === 1 ? 'un ' + signo : signo + 's'} en ${lista(cuales)}: es ${nombre(q)}.` : `En la clave están ${lista(cuales)}. El ${decir(l2)} se queda como estaba.`, cols: 3, van: [k + 1, p.n], al: () => T.una(q), sigue });
    });
  }
  // En qué tono está: por la armadura y, si puede ser menor, por la nota en que acaba
  function enTono(p) {
    const modos = p.modos || 'M'; let antes = null;
    repite(p.n, (k, sigue) => {
      let arm = pick(p.de); if (arm === antes) arm = pick(p.de); antes = arm; const modo = pick(modos.split('')), bien = tono(arm, modo);
      const otros = shuffle([...new Set([...(modos.length > 1 ? [tono(arm, modo === 'M' ? 'm' : 'M')] : []), ...shuffle(p.de.filter((x) => x !== arm)).map((x) => tono(x, pick(modos.split(''))))])]).filter((x) => x !== bien), fijo = modos.length > 1 ? tono(arm, modo === 'M' ? 'm' : 'M') : null;
      const ops = shuffle([bien, ...(fijo ? [fijo, ...otros.filter((x) => x !== fijo)] : otros).slice(0, 2)]), t = tonica(arm, modo), alt = Math.abs(arm);
      const l = modos.length > 1 ? melodia({ arm, modo, de: 'A3', a: 'C5', compases: 2, ritmo: 1 }) : notas('r:w'), dib = frase({ n: l, arm, compas: [4, 4], ancho: modos.length > 1 ? undefined : 190, cierre: modos.length > 1 ? '|]' : '' });
      if (modos.length === 1) dib.querySelectorAll('.pt-n').forEach((x) => x.remove());
      const regla = arm === 0 ? 'Sin nada en la clave' : arm > 0 ? `El último sostenido es ${decir('FCGDAEB'[alt - 1])}♯; un semitono más arriba está ${decir(tonica(arm))}` : alt === 1 ? 'Con un solo bemol' : `El penúltimo bemol es ${decir('BEADGCF'[alt - 2])}♭`;
      pregunta({ m: marco(dib, modos.length > 1 ? 'larga' : ''), p: modos.length > 1 ? '¿En qué tono está esta frase?' : '¿Qué tono mayor es?', ops: ops.map(MAYUS), ok: ops.indexOf(bien), bien: modos.length > 1 ? `Por la clave puede ser ${tono(arm)} o ${tono(arm, 'm')}. Acaba en ${decir(t)}: ${bien}.` : `${regla}: ${bien}.`, cols: 1, oye: modos.length > 1 ? () => T.toca(l, dib, { pulso: 88 }) : null, van: [k + 1, p.n], sigue });
    });
  }

  // ---- Dictado: se oye y se escribe. El ritmo está puesto; las alturas, no ----
  function dicta(p) {
    repite(p.n || 1, (k, sigue) => {
      const m = musica(p.gen || p.banco || p.par ? p : { gen: {} }), v = m.mia, bien = m.voces[v], donde = conNota(bien), alturas = donde.map((i) => puesto(bien[i].p)), lim = [Math.min(...alturas, puesto('D4')) - 1, Math.max(...alturas, puesto('A4')) + 1], pulso = p.pulso || 72;
      const mio = bien.map((n) => (n.p ? { ...n, p: bien[donde[0]].p } : { ...n })), puestas = new Set([donde[0]]); let act = 1, dib, fallos = 0, hecho = false, dedo = null;
      const st = sitio(), m0 = marco(h('div'), 'larga arr escribe'), pp = pie(), varias = m.voces.length > 1;
      const par = () => { const o = comoPar(m); o.voces[v] = { ...o.voces[v], n: mio }; return { ...o, toque: true, sitio: lim }; };
      const redibuja = () => { const d = frase(par()); if (dib) dib.replaceWith(d); else m0.firstChild.replaceWith(d); dib = d; donde.forEach((i, j) => { const g = nota(d, i, v); if (!puestas.has(i)) g.classList.add('falta'); if (!hecho && j === act) franja(d, i, v).classList.add('ahora'); }); };
      const lleva = (j, n, suena = true) => { if (hecho || j < 1 || j >= donde.length) return; act = j; const i = donde[j], q = conArm(clamp(n, ...lim), m.arm), igual = mio[i].p === q && puestas.has(i); mio[i].p = q; let r = i; while (mio[r].une && mio[r + 1]) mio[++r].p = q; puestas.add(i); redibuja(); if (suena && !igual) T.una(q, 0.5); };
      const toca = (l, d) => T.toca(varias ? m.voces.map((x, i) => (i === v ? l : x)) : l, d, { pulso, compas: m.compas, noms: m.de.map((x) => x.nom), golpe: 0, vols: varias ? m.voces.map((x, i) => (i === v ? 1 : 0.45)) : null });
      const punto = (e) => { const r0 = dib.lineas.map((s) => s.getBoundingClientRect()); let r = 0; r0.forEach((b, i) => { const d = (y) => Math.max(b.top - e.clientY, e.clientY - b.bottom, 0); if (d() < Math.max(r0[r].top - e.clientY, e.clientY - r0[r].bottom, 0)) r = i; }); const s = dib.lineas[dedo && dedo.r != null ? dedo.r : r], b = s.getBoundingClientRect(), P = s.pents[Math.min(v, s.pents.length - 1)], y = (e.clientY - b.top) * s.alto / b.height; return { r: dedo && dedo.r != null ? dedo.r : r, n: Math.round((P.y0 - y) / 5), x: e.clientX }; };
      m0.addEventListener('pointerdown', (e) => { if (hecho) return; const q = punto(e); let j = -1, d = 1e9; donde.forEach((i, w) => { const z = franja(dib, i, v); if (z.ownerSVGElement !== dib.lineas[q.r]) return; const b = z.getBoundingClientRect(), c = Math.max(b.left - q.x, q.x - b.right, 0); if (c < d) { d = c; j = w; } }); if (j < 0) return; dedo = { id: e.pointerId, r: q.r, j }; try { m0.setPointerCapture(e.pointerId); } catch (x) { /* da igual */ } if (j === 0) { st.replaceChildren(saca('La primera ya está puesta.', true)); return; } lleva(j, q.n); });
      m0.addEventListener('pointermove', (e) => { if (dedo && dedo.id === e.pointerId && dedo.j) lleva(dedo.j, punto(e).n); });
      const suelta = () => { dedo = null; }; m0.addEventListener('pointerup', suelta); m0.addEventListener('pointercancel', suelta);
      const fl = (t, et, fn) => tap(h('button', { class: 'btn sec', type: 'button', 'aria-label': et }, t), fn, 40), mueve = (d) => lleva(act, puesto(mio[donde[act]].p) + d), va = (d) => { act = clamp(act + d, 1, donde.length - 1); redibuja(); T.una(mio[donde[act]].p, 0.4); };
      const flechas = h('div', { class: 'sol-flechas' }, fl('←', 'Nota anterior', () => va(-1)), fl('↓', 'Bajar la nota', () => mueve(-1)), fl('↑', 'Subir la nota', () => mueve(1)), fl('→', 'Nota siguiente', () => va(1)));
      const acaba = (t, ok) => { hecho = true; redibuja(); st.replaceChildren(saca(t, ok)); flechas.hidden = true; pp.replaceChildren(oir('Escuchar', () => toca(mio, dib)), boton('Seguir', sigue)); };
      const envia = boton('Enviar', () => {
        if (hecho) return; if (puestas.size < donde.length) { st.replaceChildren(saca(`${donde.length - puestas.size === 1 ? 'Te falta una nota' : `Te faltan ${donde.length - puestas.size} notas`} por colocar.`, false)); return; }
        const mal = donde.filter((i) => mio[i].p !== bien[i].p); const casi = ex && !fallos && mal.length === 1 && donde.length > 5; if (!fallos) apunta(!mal.length || casi); else efecto(mal.length ? 'regular' : 'bien');
        if (!mal.length) { acaba(fallos ? 'Ahora sí.' : pick(BIEN), true); donde.forEach((i) => nota(dib, i, v).classList.add('bien')); toca(mio, dib); return; }
        fallos++; redibuja(); donde.forEach((i) => nota(dib, i, v).classList.add(mal.includes(i) ? 'mal' : 'bien')); act = donde.indexOf(mal[0]);
        const j = act, d = puesto(bien[donde[j]].p) - puesto(bien[donde[j - 1]].p); st.replaceChildren(saca(`${mal.length === 1 ? `Solo falla la que está en dorado${casi ? ': te vale' : ''}.` : `Fallan ${mal.length}, en dorado.`} ${fallos > 1 ? `La primera de ellas ${d === 0 ? 'repite' : `${d > 0 ? 'sube' : 'baja'} ${Math.abs(d) === 1 ? 'un paso' : `un salto de ${NUMERO[Math.abs(d) + 1]}`}`}${d ? ' desde la anterior' : ' la anterior'}.` : 'Escúchalo otra vez.'}`, false));
        if (ex || fallos > 1) pp.replaceChildren(...botones(), boton('Ver cómo era', () => { bien.forEach((n, i) => { if (n.p) mio[i].p = n.p; }); acaba('Era así. Escúchalo mirando las notas.', true); }, 'ghost'));
      });
      const botones = () => [oir('Escuchar el dictado', () => { limpiar(dib); toca(bien, null); }), h('div', { class: 'sol-dos' }, boton('Oír lo mío', () => toca(mio, dib), 'sec'), envia)];
      redibuja(); pp.replaceChildren(...botones());
      pinta(m0, pideP(p.p || 'Escribe lo que oyes'), st, h('div', { class: 'grow' }), flechas, pp, h('p', { class: 'sol-van' }, `${(p.n || 1) > 1 && !ex ? `${k + 1} de ${p.n} · ` : ''}Tócalas a su altura o usa las flechas`));
      if (varias) st.replaceChildren(saca('Las de arriba ya están: escribe la tuya.', true));
    });
  }

  // ---- Dictado de ritmo, con fichas ----
  const largo = (f) => f.split(' ').reduce((s, x) => s + DURA[x.replace('r:', '')], 0);
  function dictaritmo(p) {
    const compas = p.compas || [4, 4], L = largoDe(compas), nc = p.compases || 1, gp = golpeDe(compas); let antes = '';
    const inventa = () => { for (;;) { const out = []; for (let c = 0; c < nc; c++) { let q = 0; while (q < L - 1e-6) { const vale = p.fichas.filter((f) => largo(f) <= L - q + 1e-6 && (largo(f) < 2 || (q / 1) % 1 === 0)); if (!vale.length) break; const f = pick(vale); out.push(f); q += largo(f); } } const s = out.join(' '); if (Math.abs(largo(s) - L * nc) < 1e-6 && new Set(out).size > 1 && s !== antes && !/^r/.test(out[out.length - 1])) { antes = s; return out; } } };
    const conRayas = (l) => { const o = []; let q = 0; l.forEach((f) => { if (q > 1e-6 && Math.abs(q % L) < 1e-6) o.push('|'); o.push(f.split(' ').map((x) => (x[0] === 'r' ? x : 'B4:' + x)).join(' ')); q += largo(f); }); return o.join(' '); };
    repite(p.n || 1, (k, sigue) => {
      const bien = inventa(), l = notas(conRayas(bien)), st = sitio(), hoja = h('div', { class: 'sol-hoja' }), m0 = marco(hoja, 'larga'), pp = pie(), mio = []; let fallos = 0, hecho = false, dib = null;
      const llevo = () => mio.reduce((s, f) => s + largo(f), 0), op = { pulso: p.pulso || 72, golpe: 1, compas };
      const pintaMio = () => { dib = mio.length ? frase({ n: conRayas(mio), liso: true, compas, cierre: Math.abs(llevo() - L * nc) < 1e-6 ? '|' : '' }) : null; hoja.replaceChildren(dib || h('p', { class: 'sol-vacia' }, 'Aquí irá saliendo tu ritmo'), h('p', { class: 'sol-van' }, `${Math.round(llevo() / gp * 10) / 10} de ${L * nc / gp} pulsos`.replace('.', ','))); };
      const fichas = h('div', { class: 'sol-fichas', style: { '--n': p.fichas.length > 4 ? 3 : p.fichas.length } }, ...p.fichas.map((f) => tap(h('button', { type: 'button', 'aria-label': f }, partitura({ n: conRayas([f]), liso: true, sinclave: true, cierre: '', cenida: true })), () => {
        if (hecho) return; const q = llevo(), resta = L - (q % L); if (q >= L * nc - 1e-6) { st.replaceChildren(saca('Ya está completo. Borra la última si quieres cambiarla.', false)); return; }
        if (largo(f) > resta + 1e-6) { st.replaceChildren(saca('No cabe en lo que queda de compás.', false)); return; } st.replaceChildren(); mio.push(f); pintaMio();
      }, 60)));
      const borra = boton('Borrar', () => { if (hecho) return; mio.pop(); st.replaceChildren(); pintaMio(); }, 'sec');
      const acaba = (t, ok) => { hecho = true; pintaMio(); st.replaceChildren(saca(t, ok)); fichas.hidden = true; pp.replaceChildren(oir('Escuchar', () => T.toca(l, dib, op)), boton('Seguir', sigue)); };
      const envia = boton('Enviar', () => {
        if (hecho) return; if (llevo() < L * nc - 1e-6) { st.replaceChildren(saca('Todavía faltan pulsos.', false)); return; }
        const junta = (x) => x.join(' ').replace(/r:q r:q/g, 'r:h'), ok = junta(mio) === junta(bien); if (!fallos) apunta(ok); else efecto(ok ? 'bien' : 'regular');
        if (ok) { acaba(fallos ? 'Ahora sí.' : pick(BIEN), true); return; }
        fallos++; const a = eventos(notas(conRayas(mio))).suena, b = eventos(l).suena; let j = 0; while (a[j] && b[j] && Math.abs(a[j].t - b[j].t) < 1e-6 && Math.abs(a[j].d - b[j].d) < 1e-6) j++;
        const t = Math.min(a[j] ? a[j].t : 1e9, b[j] ? b[j].t : 1e9); st.replaceChildren(saca(`Cambia en el pulso ${Math.floor((t % L) / gp) + 1}${nc > 1 ? ` del compás ${Math.floor(t / L) + 1}` : ''}. Escúchalo otra vez y fíjate ahí.`, false));
        if (ex || fallos > 1) pp.replaceChildren(...botones(), boton('Ver cómo era', () => { mio.splice(0, mio.length, ...bien); acaba('Era así.', true); }, 'ghost'));
      });
      const botones = () => [oir('Escuchar el ritmo', () => T.toca(l, null, { ...op, cuenta: 1 })), h('div', { class: 'sol-dos' }, borra, envia)];
      pintaMio(); pp.replaceChildren(...botones());
      pinta(m0, pideP(p.p || 'Escribe el ritmo que oyes'), st, h('div', { class: 'grow' }), fichas, pp, (p.n || 1) > 1 ? van(k + 1, p.n) : null);
    });
  }

  // ---- Cantar sin que la app cante antes. Con el micrófono, dice qué notas han salido; sin él, se compara al escucharla ----
  const conMic = () => lo().mic === 1 && O.puede();
  function interruptor(al) {
    if (!O.puede()) return null; const b = h('button', { class: 'sol-mic', type: 'button', role: 'switch' }), st = () => { b.setAttribute('aria-checked', conMic()); b.replaceChildren(h('i'), h('span', {}, conMic() ? 'Te escucho mientras cantas' : 'Que me escuche y me diga cómo voy')); }; st();
    return tap(b, async () => {
      if (conMic()) { pon({ mic: 0 }); O.cierra(); st(); al('Micrófono apagado.', true); return; }
      try { await O.abre(); pon({ mic: 1 }); st(); al('Te escucho solo mientras cantas. No se graba nada ni sale de este dispositivo.', true); } catch (e) { al(e && e.name === 'NotAllowedError' ? 'No tengo permiso para usar el micrófono. Se da en los ajustes del navegador; sin él también se puede cantar.' : 'No consigo usar el micrófono. Sin él también se puede cantar.', false); }
    }, 300);
  }
  const dice = (r, l) => {
    if (r.nada) return ['No te he oído. Acércate o canta un poco más fuerte.', false]; if (r.bien === r.de) return ['Clavada.', true];
    if (r.corrida) return [`Las distancias están bien, pero has cantado todo más ${r.corrida > 0 ? 'agudo' : 'grave'}. Pide la nota y prueba otra vez.`, false];
    const x = r.notas.find((n) => n.e !== 'ok'), que = x.e === 'calla' ? 'no la he oído' : `se ha ido ${x.e === 'alta' ? 'un poco alta' : 'un poco baja'}`; if (r.bien >= r.de * 0.75) return [`Muy bien. ${r.de - r.bien === 1 ? `Solo el ${nombre(l[x.i].p)} en dorado: ${que}.` : 'En dorado, las que se han ido.'}`, true];
    return [r.bien >= r.de * 0.4 ? `Vas por buen camino: ${r.bien} de ${r.de}. La primera que se va es un ${nombre(l[x.i].p)}: ${que}.` : 'Escúchala otra vez y repítela más despacio, diciendo los nombres.', false];
  };
  let muda = false; // ha dicho que ahora no puede cantar: en esta tanda ya no se le pide más
  function entona(p) {
    if (muda) { K.omite(p.n || 1); siguiente(); return; }
    repite(p.n || 1, (k, sigue) => {
      const no = K.salta ? () => boton('Ahora no puedo cantar', () => { muda = true; K.omite((p.n || 1) - k); siguiente(); }, 'ghost') : () => '';
      const m = musica(p), v = m.mia, varias = m.voces.length > 1, l = m.voces[v], dib = frase({ ...comoPar(m), nombres: p.nombres ? (varias ? v : true) : false, toque: false, letra: null }), st = sitio(), pp = pie();
      const op = { pulso: p.pulso || (m.suelto ? 60 : 66), compas: m.compas, noms: m.de.map((x) => x.nom), vols: varias ? m.voces.map((x, i) => (i === v ? 1 : p.otras || 0.4)) : null }, E = eventos(l), todas = varias ? m.voces : l; let mejor = null, veces = 0;
      const di = (t, ok) => st.replaceChildren(saca(t, ok)), mic = varias ? null : interruptor(di), cierra = () => { if (mejor != null) apunta(mejor); else K.omite(); sigue(); };
      const escuchar = (t = 'Escucharla') => oir(t, () => { limpiar(dib); T.toca(todas, dib, op); });
      const inicio = () => pp.replaceChildren(h('div', { class: 'sol-dos' }, boton('Dame la nota', () => daNota(m), 'sec'), boton('Cantar', canta)), no());
      const despues = (oido) => {
        const otra = boton('Otra vez', canta, 'sec');
        if (oido) pp.replaceChildren(escuchar('Escuchar cómo es'), h('div', { class: 'sol-dos' }, otra, boton('Seguir', cierra)));
        else pp.replaceChildren(h('div', { class: 'sol-dos' }, escuchar('Escucharla'), otra), h('p', { class: 'sol-van alto' }, '¿Cómo te ha salido?'), h('div', { class: 'sol-tres' }, boton('Bien', () => { mejor = true; cierra(); }), boton('A medias', () => { mejor = false; cierra(); }, 'sec'), boton('Mal', () => { mejor = false; cierra(); }, 'sec')));
      };
      async function canta() {
        limpiar(dib); st.replaceChildren(); let para = null; const oye = !varias && conMic();
        if (oye) try { await O.abre(); } catch (e) { pon({ mic: 0 }); di('No consigo usar el micrófono. Canta igualmente y luego compara.', false); }
        if (!vivo() || !dib.isConnected) return;
        if (oye && O.abierto()) para = O.escucha();
        pp.replaceChildren(boton('Parar', () => { T.para(); }, 'sec')); if (mic) mic.disabled = true; if (!para) di(varias ? 'Suenan las demás: la tuya la pones tú.' : 'Cuenta con los golpes y entra.', true);
        const ok = await T.toca(todas, dib, { ...op, cuenta: 1, golpe: para ? 0.16 : 0.5, luces: p.ciegas ? false : 'todas', vols: m.voces.map((x, i) => (i === v ? 0 : p.otras || 0.6)) });
        if (!vivo() || !dib.isConnected) { if (para) para(); return; } if (mic) mic.disabled = false;
        if (!ok) { if (para) para(); st.replaceChildren(); if (veces) despues(!!para); else inicio(); return; }
        veces++; if (!para) { di('Ahora escúchala y compara.', true); despues(false); return; }
        const { ini, b } = T; await new Promise((s) => setTimeout(s, 380)); const muestras = para(); if (!vivo() || !dib.isConnected) return;
        const r = O.valora(E.suena.map((n) => ({ i: n.i, m: midi(n.p), a: ini + n.t * b, z: ini + (n.t + n.d) * b })), muestras);
        if (!r.nada) { r.notas.forEach((n) => nota(dib, n.i).classList.add(n.e === 'ok' ? 'bien' : 'mal')); const bueno = r.bien >= r.de * 0.75; mejor = mejor || bueno; efecto(bueno ? 'bien' : 'regular'); }
        di(...dice(r, l)); despues(true);
      }
      inicio(); if (!k && p.x && lo().mic == null && mic) di('Si quieres, te escucho y te digo cómo va.', true);
      pinta(marco(dib, 'larga'), firma(m), p.t || p.x ? titulo(p.t || 'Cántala tú', k ? '' : p.x) : pideP(m.suelto ? 'Pide la primera y canta las dos' : 'Cántala tú'), st, h('div', { class: 'grow' }), pp, mic, (p.n || 1) > 1 ? van(k + 1, p.n) : null);
    });
  }
  // Sostener una nota: con el micrófono se ve si está alta o baja
  function afina(p) {
    repite(p.n || 3, (k, sigue) => {
      const x = Array.isArray(p.de) ? (p.orden ? p.de[k % p.de.length] : pick(p.de)) : p.de, dib = frase({ n: x + ':w', arm: p.arm || 0, ancho: 170, cierre: '' }), st = sitio(), pp = pie(), punto = h('b'), barra = h('div', { class: 'sol-aguja', hidden: true }, h('i'), punto, h('span', {}, 'baja'), h('span', {}, 'alta')); let para = null, bien = 0, hecho = false;
      const di = (t, ok) => { if (st.dataset.t !== t) { st.dataset.t = t; st.replaceChildren(saca(t, ok)); } }, suelta = () => { if (para) { para(); para = null; } };
      const mic = interruptor((t, ok) => { suelta(); di(t, ok); botones(); }), da = () => { suelta(); barra.hidden = true; return T.una(x, 2); };
      const listo = (ok) => { if (hecho) return; hecho = true; suelta(); if (ok != null) apunta(ok); };
      async function oye() {
        suelta(); try { await O.abre(); } catch (e) { pon({ mic: 0 }); di('No consigo usar el micrófono.', false); botones(); return; }
        if (!vivo() || !dib.isConnected) return; bien = 0; barra.hidden = false; di('Canta «ah» y sostenla.', true); const ult = [];
        para = O.escucha((o) => {
          if (o.m == null) { bien = Math.max(0, bien - 0.5); return; } let d = o.m - midi(x); d -= Math.round(d / 12) * 12; ult.push(d); if (ult.length > 7) ult.shift(); const e = ult.slice().sort((a, b) => a - b)[ult.length >> 1];
          punto.style.transform = `translateX(${clamp(e / 2, -1, 1) * 100}%)`; const ok = Math.abs(e) < 0.35; barra.classList.toggle('ok', ok); bien = ok ? bien + 1 : Math.max(0, bien - 0.6);
          if (bien > 42) { listo(true); di('Ahí está, bien afinada.', true); pp.replaceChildren(boton('Seguir', sigue)); return; } di(ok ? 'Ahí. Sostenla.' : e > 0 ? 'Está alta: baja un poco.' : 'Está baja: sube un poco.', ok);
        });
      }
      const botones = () => { if (hecho) return; pp.replaceChildren(...(conMic() ? [oir('Escuchar la nota', da), boton('Cantarla', oye), boton('Pasar a la siguiente', () => { listo(null); sigue(); }, 'ghost')] : [oir('Escuchar la nota', da), boton('La tengo', () => { listo(null); sigue(); })])); };
      botones(); pinta(marco(dib, 'gran'), k ? pideP('Sostén esta nota') : titulo(p.t || 'Sostén la nota', p.x), barra, st, h('div', { class: 'grow' }), pp, mic, van(k + 1, p.n || 3)); K.alSalir(suelta);
    });
  }

  // ---- Seguir la partitura con los ojos: la música se para y se señala por dónde iba ----
  function para(p) {
    repite(p.n || 3, (k, sigue) => {
      const m = musica(p), v = m.mia, varias = m.voces.length > 1, l = m.voces[v], cand = conNota(l).filter((i, j, a) => j > 1 && j < a.length - (a.length > 5 ? 1 : 0)), fin = pick(cand), dib = frase({ ...comoPar(m), toque: true }), st = sitio(), pp = pie(); let puede = false, hecho = false;
      const op = { pulso: p.pulso || 80, compas: m.compas, noms: m.de.map((x) => x.nom), luces: false, vols: varias ? m.voces.map((x, i) => (i === v ? 1 : p.otras || 0.4)) : null }, todas = varias ? m.voces : l;
      const suena = async () => { puede = false; st.replaceChildren(saca('Síguela con los ojos…', true)); if (await T.toca(todas, null, { ...op, hasta: [v, fin] })) { puede = true; st.replaceChildren(saca('¿Dónde se ha parado? Toca esa nota.', true)); pp.replaceChildren(oir('Otra vez desde el principio', suena)); } };
      alTocar(dib, (i, w) => {
        if (!puede || hecho || !l[i] && w === v) return; if (w !== v) { st.replaceChildren(saca('Ese es otro pentagrama. Busca en el tuyo.', false)); return; } if (!l[i].p) return;
        hecho = true; let r = i; while (l[r - 1] && l[r - 1].une) r--; const ok = r === fin; apunta(ok); if (!ok) nota(dib, i, v).classList.add('mal'); nota(dib, fin, v).classList.add('bien');
        const d = l.slice(Math.min(r, fin), Math.max(r, fin)).filter((n) => n.p).length; st.replaceChildren(saca(ok ? pick(BIEN) : `Iba ${d === 1 ? 'una nota' : `${d} notas`} más ${fin > r ? 'adelante' : 'atrás'}, en la verde.`, ok)); pp.replaceChildren(oir('Escucharla entera', () => T.toca(todas, dib, { ...op, luces: true })), boton('Seguir', sigue));
      });
      pp.replaceChildren(oir('Empezar', suena)); pinta(marco(dib, 'larga'), firma(m), pideP(p.p || 'La música se va a parar'), st, h('div', { class: 'grow' }), pp, (p.n || 3) > 1 ? van(k + 1, p.n || 3) : null);
    });
  }
  // Una nota no suena como está escrita: cuál
  function caza(p) {
    repite(p.n || 3, (k, sigue) => {
      const m = musica(p), l = m.voces[m.mia], [otro, cual] = cambia(l, m.arm), dib = frase({ ...comoPar({ ...m, voces: [l], de: [{}], mia: 0 }), toque: true }), st = sitio(), pp = pie(), op = { pulso: p.pulso || 72, compas: m.compas }; let hecho = false;
      alTocar(dib, (i) => { if (hecho || !l[i].p) return; hecho = true; const ok = i === cual; apunta(ok); if (!ok) nota(dib, i).classList.add('mal'); nota(dib, cual).classList.add('bien'); st.replaceChildren(saca(ok ? pick(BIEN) : `Era la verde: hay un ${nombre(l[cual].p)} y sonaba un ${nombre(otro[cual].p)}.`, ok)); pp.replaceChildren(oir('Como está escrita', () => T.toca(l, dib, op)), boton('Seguir', sigue)); });
      pp.replaceChildren(oir('Escuchar', () => T.toca(otro, null, op))); pinta(marco(dib, 'larga'), firma(m), pideP('Una nota no suena como está escrita. ¿Cuál?'), st, h('div', { class: 'grow' }), pp, (p.n || 3) > 1 ? van(k + 1, p.n || 3) : null);
    });
  }
  // Señalar un pentagrama
  function senala(p) {
    const dib = frase(p.par), st = sitio(), pp = pie(); let hecho = false;
    const marca = (r, c) => dib.lineas.forEach((s) => { const P = s.pents[r], d = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); d.setAttribute('class', 'pt-foco ' + c); d.setAttribute('x', 1); d.setAttribute('width', s.ancho - 2); d.setAttribute('y', P.y0 - 47); d.setAttribute('height', 54); d.setAttribute('rx', 7); s.prepend(d); });
    dib.addEventListener('click', (e) => { const s = e.target.closest('svg.pt'); if (!s || hecho) return; hecho = true; const b = s.getBoundingClientRect(), y = (e.clientY - b.top) * s.alto / b.height; let r = 0; s.pents.forEach((P, i) => { if (Math.abs(P.y0 - 20 - y) < Math.abs(s.pents[r].y0 - 20 - y)) r = i; }); const ok = r === p.ok; apunta(ok); if (!ok) marca(r, 'no'); marca(p.ok, 'si'); st.replaceChildren(saca(ok ? p.bien || pick(BIEN) : p.bien || 'Era el que está en verde.', ok)); pp.replaceChildren(boton('Seguir', siguiente)); });
    dib.classList.add('toca'); pinta(marco(dib, 'larga'), titulo(p.p, p.x), st, h('div', { class: 'grow' }), pp);
  }
  // Signos y palabras: qué quiere decir cada uno. tabla: [[signo, qué dice]…]; el signo, una frase para dibujar («!pp G4:w») o una palabra
  const signo = (s) => (/^[!|[(]|[A-G][#b]?\d/.test(s) ? frase({ n: s, ancho: 200, cierre: '' }) : h('p', { class: 'sol-palabra' }, s));
  function quiz(p) {
    const l = shuffle(p.tabla.slice()); while (l.length < (p.n || l.length)) l.push(...shuffle(p.tabla.slice()));
    repite(p.n || p.tabla.length, (k, sigue) => { const [s, x] = l[k], ops = shuffle([x, ...shuffle(p.tabla.map((t) => t[1]).filter((t) => t !== x)).slice(0, Math.min(3, p.tabla.length - 1))]); pregunta({ m: marco(signo(s)), p: p.p || '¿Qué quiere decir?', ops, ok: ops.indexOf(x), bien: null, cols: ops.every((o) => o.length < 16) ? 2 : 1, van: [k + 1, p.n || p.tabla.length], sigue }); });
  }
  // Una lista de signos con lo que quieren decir
  function tabla(p) { pinta(titulo(p.t, p.x), h('div', { class: 'sol-tabla' + (p.tabla.every(([s]) => s.length < 3) ? ' corta' : p.tabla.length < 6 ? '' : /:/.test(p.tabla[0][0]) ? ' dibujos' : ' lista') }, ...p.tabla.map(([s, x]) => h('div', {}, h('span', { class: 'fi' }, signo(s)), h('span', {}, x)))), h('div', { class: 'grow' }), pie(boton('Seguir', siguiente))); }

  return { lee, intervalos, oido, altera, tono: enTono, dicta, dictaritmo, entona, afina, para, caza, senala, quiz, tabla };
}
