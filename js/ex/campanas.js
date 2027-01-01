// Los juegos de música de siempre, ahora con su partitura: «Eco de campanas», «Campanas en orden» y «Palmas a compás».
// Se sigue jugando de oído; la partitura se va escribiendo con lo que se toca, para ver cómo se dibuja lo que se oye.
import { h, tap } from '../ui.js';
import { gbar, gbtn, borrar } from '../botones.js';
import { pick, rnd, shuffle, sample, clamp, sleep, esc } from '../util.js';
import { pop, wiggle, burst, wave, flip as pasa, noteUp, ripple, touch as tic } from '../anim.js';
import * as S from '../sonido.js';
import { escalera, peldano, azar } from '../niveles.js';
import { notas } from '../solfeo/grabado.js';
import { puesto, enPuesto, midi, nombre, g } from '../solfeo/pauta.js';
import { eventos } from '../solfeo/tocador.js';
import { CONOCIDAS } from './lectura-melodias.js';
import { dibuja, frasear, mando, autoria } from './lectura.js';
import { ECO_COL, HANDBELL, flash, towerOf } from './musica.js';

const vivo = (el) => el.isConnected;

// Una secuencia de S.seq que se puede parar un momento y seguir por la misma nota (para el mando de lectura.js)
function cinta() {
  let vez = 0, parada = false, vuelve = null; const suelta = () => { const v = vuelve; vuelve = null; if (v) v(); };
  return {
    async toca(ev, alNota = () => {}) {
      const mia = ++vez; parada = false; suelta(); S.stopAll(); let k = 0;
      for (;;) {
        const de = k, t0 = ev[k].t, ok = await S.seq(ev.slice(de).map((e) => ({ ...e, t: e.t - t0 })), { onNote: (j) => { k = de + j; alNota(k, ev[k]); } });
        if (mia !== vez) return false; if (!parada) return ok;
        await new Promise((r) => { vuelve = r; }); if (mia !== vez) return false;
      }
    },
    para() { vez++; parada = false; S.stopAll(); suelta(); },
    pausa() { if (parada) return; parada = true; S.stopAll(); }, sigue() { if (!parada) return; parada = false; suelta(); }, quieto: () => parada,
    fin() { this.para(); },
  };
}

// ---------- 1. Eco de campanas ----------
// El toque es el comienzo de una melodía de verdad, con una campana por cada nota distinta. Cada vez suena un trozo más largo
// c y f: campanas como mucho y como poco · k: cambios de campana del toque completo · r: rondas · s: centésimas de segundo por nota
// o: veces que se puede volver a oír en cada ronda · e: fallos que se perdonan
export const ECO = escalera({ c: 3, f: 3, k: 2, r: 3, s: 100, o: 4, e: 3 }, `
  s=95 o- e- k=2.5                s=90 o- k=3 s=85 e-          s=80,o- c=4 k=3.5 s=78 k=4,s=76      k=4.5 f=4 s=74 k=5,r=4,s=72 k=5.5
  c=5 s=70 k=6 k=6.5 s=68         k=7 s=66 c=6 k=7.5 f=5       k=8 s=64 s=62 k=8.5 r=5,s=60         k=9 s=58 c=7 k=9.5 f=6,s=56
  k=10 s=54 c=8 k=10.5 k=11,s=53  f=7 s=52 k=12 k=12.5,s=51    k=13,s=50`);
// Las primeras notas de una melodía que se tocan con N campanas como mucho. cambios: cuántas veces se pasa de una campana a
// otra (repetir la misma no cuesta memoria)
function toque(mel, frase, N, cambios) {
  const l = notas(frasear(mel.c.slice(mel.frases[frase]))), e = eventos(l), ns = e.suena.map((x) => ({ ...x, m: midi(x.p) })), finales = [];
  const fines = new Set(mel.frases.slice(frase + 1).map((c) => c - mel.frases[frase])); let compas = 0; // en qué compás está cada nota
  const deCompas = l.map((n) => (n.barra ? compas++ : compas)); const son = new Set(); let ch = 0;
  for (let i = 0; i < ns.length && i < 20; i++) {
    if (!son.has(ns[i].m) && son.size === N) break; son.add(ns[i].m); if (i && ns[i].m !== ns[i - 1].m) ch++;
    const sig = ns[i + 1], acaba = !sig || (fines.has(deCompas[sig.i]) && deCompas[sig.i] !== deCompas[ns[i].i]); if (sig && sig.m === ns[i].m && !acaba) continue; // no se corta entre dos notas iguales
    finales.push({ n: i + 1, ch, acaba });
  }
  const f = finales.filter((c) => c.n > 3 && Math.abs(c.ch - cambios) <= 1).sort((a, b) => (b.acaba - a.acaba) * 2 + Math.abs(a.ch - cambios) - Math.abs(b.ch - cambios))[0]; if (!f) return null;
  const van = ns.slice(0, f.n), alturas = [...new Set(van.map((x) => x.m))].sort((a, b) => a - b); if (alturas.length < 3) return null;
  let hasta = van[van.length - 1].i; while (l[hasta].une) { hasta++; while (l[hasta] && !l[hasta].p) hasta++; } // la última, entera si está unida a otra
  return { id: mel.id, frase, alturas, van: van.map((x) => alturas.indexOf(x.m)), indices: van.map((x) => x.i), tiempos: van.map((x, i) => (ns[i + 1] ? ns[i + 1].t - x.t : x.d)), hasta };
}
export function toques(N, cambios, minimo) {
  const out = []; for (const m of CONOCIDAS) m.frases.forEach((_, k) => { const t = toque(m, k, N, cambios); if (t && t.alturas.length >= minimo && !out.some((o) => o.id === t.id && String(o.van) === String(t.van))) out.push(t); }); return out;
}
let ultimos = [];
const eco = {
  id: 'eco', fam: 'mem', name: 'Eco de campanas', themed: false, sound: true,
  como: ['Escucha las campanas y repite el toque de memoria. Cada vez suena un trozo más largo.', 'Cada nota que aciertas se escribe en la partitura con el color de su campana: las graves, abajo; las agudas, arriba.', 'Al completarlo se oye cómo sigue la melodía, con su partitura entera.'],
  nivel(lv) { const { c, f, k, o, e, s } = peldano(lv, ECO); return [f === c ? `${c} campanas` : `de ${f} a ${c} campanas`, `el toque cambia de campana ${Number.isInteger(k) ? `unas ${k}` : `${Math.floor(k)} o ${Math.ceil(k)}`} veces`, s === 100 ? 'una campanada por segundo' : `una campanada cada ${String(s / 100).replace('.', ',')} segundos`, ...(o > 1 || e > 1 ? [`${e > 1 ? `${e} intentos más si te equivocas` : 'un intento más si te equivocas'}${o > 1 ? `, y se puede volver a oír ${o} veces` : ''}`] : [])]; },
  gen({ lv }) {
    const { c: N, f: m, k: k0, r: rondas, s: cs, o, e } = peldano(lv, ECO), k = azar(k0), paso = cs / 100, todos = toques(N, k, m), libres = todos.filter((t) => !ultimos.includes(t.id)), l = libres.length ? libres : todos, id = pick([...new Set(l.map((t) => t.id))]), t = pick(l.filter((x) => x.id === id));
    ultimos = [...ultimos, id].slice(-4); const T = t.van.length, largos = [];
    for (let n = T, por = Math.max(1, Math.round(T / 6)); n >= 2 && largos.length < rondas; n -= por) largos.unshift(n);
    return { ...t, largos, paso, otras: o, perdona: e };
  },
  mount(el, s, done) {
    const mel = CONOCIDAS.find((m) => m.id === s.id), T = s.van.length, toc = cinta(), compases = mel.c.slice(mel.frases[s.frase]);
    // Las campanas suenan donde están escritas o una octava más arriba: donde se oigan más claras
    const sube = (s.alturas[0] + s.alturas[s.alturas.length - 1]) / 2 < 66 ? 12 : 0, media = s.tiempos.reduce((a, x) => a + x, 0) / T, tiempos = s.tiempos.map((d) => clamp((d / media) * s.paso, s.paso * 0.55, s.paso * 1.9));
    const rollo = h('div', { class: 'le-rollo' }), hoja = h('div', { class: 'le-hoja' }, rollo), dice = h('div', { class: 'mu-status le-dice' }, 'Escucha…'), puntos = h('div', { class: 'mu-count' }), pie = h('div', { class: 'le-pie' }), torre = towerOf(s.alturas.map((m) => m + sube), (i) => toca(i));
    torre.el.classList.add('le-torre'); // la espadaña: un muro encalado, con una campana en cada arco
    el.append(h('div', { class: 'mu-game le-eco' }, hoja, puntos, dice, torre.el, pie));
    const man = mando(toc), otra = gbtn('Escuchar otra vez', () => { if (!oye) return; repite++; ronda(); }, 'ghost le-uno', 'escuchar'); pie.append(gbar(otra));
    let r = 0, va = 0, oye = false, mejor = 0, fallos = 0, repite = 0, dib, over = false;
    // La partitura del toque, en blanco: solo se ve lo que se va acertando
    const l = notas(frasear(compases)).slice(0, s.hasta + 1);
    const pon = (lista, cierre) => { dib = dibuja({ compases: null, lista, arm: mel.arm, compas: mel.compas }, hoja, { cierre }); rollo.replaceChildren(dib); rollo.style.transform = ''; };
    const nota = (i) => dib.querySelector(`.pt-n[data-i="${i}"]`);
    const blanco = () => { dib.classList.add('en-blanco'); dib.querySelectorAll('.pt-n').forEach((n) => n.classList.remove('escrita')); mira(0); };
    const mira = (k) => { const n = nota(s.indices[k]); if (!n) return; const sv = n.ownerSVGElement, falta = rollo.offsetHeight - (hoja.clientHeight - 24), y = clamp(sv.getBoundingClientRect().top - rollo.getBoundingClientRect().top, 0, Math.max(0, falta)); rollo.style.transform = `translateY(${-y}px)`; hoja.classList.toggle('sigue', falta - y > 6); };
    const cuenta = () => puntos.replaceChildren(...Array.from({ length: s.largos[r] }, (_, k) => h('i', k < va ? { class: 'on', style: { background: ECO_COL[s.van[k]] } } : {})));
    async function ronda() {
      oye = false; otra.disabled = false; va = 0; blanco(); cuenta(); dice.textContent = 'Escucha…'; await sleep(420); if (!vivo(el)) return;
      let t = 0; const ev = s.van.slice(0, s.largos[r]).map((c, k) => { const e = { inst: 'campana', m: s.alturas[c] + sube, t, d: tiempos[k] + 0.7, vel: 0.8, c, k }; t += tiempos[k]; return e; });
      const ok = await man.suena(otra, () => toc.toca(ev, (k, e) => torre.light(e.c, tiempos[e.k] * 750))); if (!ok || !vivo(el)) return;
      oye = true; otra.disabled = repite >= s.otras; dice.textContent = 'Ahora tú';
    }
    async function toca(i) {
      if (!oye) return; torre.ring(i);
      if (i !== s.van[va]) {
        oye = false; flash(torre.bells[i], 'bad', 600);
        if (fallos < s.perdona) { fallos++; dice.textContent = 'Casi. Escúchalo otra vez'; await sleep(1100); if (vivo(el)) ronda(); } else { dice.textContent = 'Era esta otra'; torre.light(s.van[va], 900); await sleep(1100); if (vivo(el)) entera(); }
        return;
      }
      const n = nota(s.indices[va]); mira(va); n.classList.add('escrita'); n.style.setProperty('--c', ECO_COL[i]); va++; cuenta(); pop(puntos.children[va - 1], { to: 1.5 }); if (va < s.largos[r]) return;
      oye = false; otra.disabled = true; mejor = va; wave(puntos.children, { up: 5, delay: 160 });
      if (r < s.largos.length - 1) { dice.textContent = '¡Bien!'; r++; repite = 0; await sleep(1000); if (vivo(el)) ronda(); return; }
      dice.textContent = '¡Completo!'; wave(torre.bells, { up: 12, delay: 250 }); burst(torre.el, { n: 18, spread: 120, delay: 250 }); await sleep(1100); if (vivo(el)) entera();
    }
    // El premio: la melodía sigue, con su partitura escrita
    async function entera() {
      const seg = s.paso / media, ps = mel.frases.slice(s.frase + 1).map((c) => c - mel.frases[s.frase]).concat(compases.length); let n = ps[0];
      for (const c of ps) if (eventos(notas(frasear(compases.slice(0, c)))).fin * seg <= 16) n = Math.max(n, c);
      const lista = notas(frasear(compases.slice(0, n))), e = eventos(lista), campana = (p) => s.alturas.indexOf(midi(p));
      pon(lista, '|'); e.suena.forEach((x) => { const c = campana(x.p); if (c >= 0) nota(x.i).style.setProperty('--c', ECO_COL[c]); nota(x.i).classList.add('escrita'); }); puntos.remove(); pop(hoja, { from: 0.94 });
      dice.textContent = mejor === T ? 'Y así sigue la melodía' : 'Así era el toque, y así sigue'; pie.replaceChildren(gbar(man.boton, gbtn('Ver el resultado', () => { toc.para(); acaba(); }, 'main')));
      const ev = e.suena.map((x) => ({ inst: 'campana', m: midi(x.p) + sube, t: x.t * seg, d: x.d * seg + 0.6, vel: 0.8, x })); await S.prepare(ev.map((q) => ['campana', q.m])); if (!vivo(el) || over) return;
      let antes = null; const ok = await man.suena(man.boton, () => toc.toca(ev, (k, q) => { if (antes) antes.classList.remove('on'); antes = nota(q.x.i); antes.classList.add('on'); const sv = antes.ownerSVGElement, falta = rollo.offsetHeight - (hoja.clientHeight - 24); if (falta > 0) { const y = clamp(sv.getBoundingClientRect().top - rollo.getBoundingClientRect().top, 0, falta); rollo.style.transform = `translateY(${-y}px)`; hoja.classList.toggle('sigue', falta - y > 6); } torre.light(campana(q.x.p), 320); }));
      if (ok) acaba();
    }
    function acaba() {
      if (over || !vivo(el)) return; over = true; const nota10 = mejor === T ? [1, 0.85, 0.72, 0.62][fallos] : Math.min(0.59, 0.8 * mejor / T);
      done({ score: nota10, text: `${mejor === T ? `Has repetido las ${T} campanadas${fallos ? `, con ${['', 'un intento', 'dos intentos', 'tres intentos'][fallos]} más` : ''}.` : mejor ? `Has llegado a repetir ${mejor} campanadas seguidas de ${T}.` : 'Esta vez no ha salido. Prueba otra vez con calma.'}<br><br>Era ${esc(autoria(mel))}. ${esc(mel.info)}` });
    }
    this.fin = () => { toc.fin(); man.fin(); };
    pon(l, ''); blanco(); S.prepare(s.alturas.map((m) => ['campana', m + sube])).then(() => { if (vivo(el)) ronda(); });
  },
};
// ---------- 2. Campanas en orden ----------
// k: campanas · a y b: lo que se separan, de a a b, en pasos de la escala o (m) en medios tonos · v: en cuántas se escribe la nota al colocarlas
export const ORDEN = escalera({ k: 3, a: 4, b: 5, v: 9, m: 0 }, `
  b=4 a=3.5 a=3 b=3.5             a=2.5 a=2 b=3 b=2.5 b=2      k=4,b=3 b=2.5 v=3 v=2 v=1          v=0 a=1.7 a=1.4 a=1 b=2
  k=5,b=3 b=2.7 b=2.4 b=2.2 b=2   b=1.8 b=1.6 b=1.4 b=1.2 k=6,b=2          b=1.8 b=1.6 b=1.4 b=1.2 b=1          m=1,b=2 b=1.8 b=1.6 b=1.4 k=7,b=2
  b=1.8 b=1.6 b=1.4 b=1.2 b=1.1   b=1 k=8,b=1.6 b=1.4 b=1.2 b=1`);
const CROMO = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], escrita = (m) => CROMO[m % 12] + (Math.floor(m / 12) - 1);
const orden = {
  id: 'escalera', fam: 'mem', name: 'Campanas en orden', themed: false, sound: true,
  como: ['Toca una campana para oírla y después toca su escalón. La más grave va abajo; la más aguda, arriba.', 'Con «Escuchar» suenan en el orden en que las llevas.', 'Cada campana tiene su nota en la partitura: cuanto más aguda, más arriba se escribe.'],
  nivel(lv) { const { k, a, b, m, v } = peldano(lv, ORDEN); return [`${k} campanas`, `de una a otra, ${a === b ? '' : 'de media, '}${String(Math.round((a + b) * 5) / 10).replace('.', ',')} ${m ? (a + b === 2 ? 'semitono' : 'semitonos') : a + b === 2 ? 'nota' : 'notas'}`, v > 8 ? 'la nota se escribe al colocar la campana' : v ? `${v === 1 ? 'una nota se escribe' : `${v} notas se escriben`} al colocar la campana` : 'las notas se ven al final']; },
  gen({ lv }) {
    const { k, a, b, m: medios, v } = peldano(lv, ORDEN), paso = () => { const x = azar(a), y = Math.max(x, azar(b)); return x + rnd(y - x + 1); };
    for (;;) {
      let x = medios ? 60 + rnd(9) : -2 + rnd(5); const ps = [medios ? escrita(x) : enPuesto(x)]; for (let i = 1; i < k; i++) { x += paso(); ps.push(medios ? escrita(x) : enPuesto(x)); }
      if (puesto(ps[k - 1]) > 9) continue; const mesa = shuffle(ps.map((_, i) => i)); if (mesa.every((x2, i) => x2 === i) || mesa.every((x2, i) => x2 === k - 1 - i)) continue; return { ps, mesa, ve: new Set(sample(ps.map((_, i) => i), Math.min(v, k))) };
    }
  },
  mount(el, s, done) {
    const k = s.ps.length, ms = s.ps.map((p) => midi(p) + (Math.max(...s.ps.map(midi)) <= 78 ? 12 : 0)), toc = cinta(), donde = new Array(k).fill(-1); let sel = -1, quieta = false; const hist = []; // donde[campana] = escalón
    const mesa = h('div', { class: 'mu-tray' }), escala = h('div', { class: 'mu-ladder', style: { '--k': k } }), dice = h('div', { class: 'mu-status le-dice' }, 'Toca una campana para oírla'), papel = h('div', { class: 'le-papel' });
    const camp = ms.map((m, i) => { const b = h('button', { class: 'mu-hb', type: 'button', 'aria-label': `Campana ${s.mesa.indexOf(i) + 1}`, html: HANDBELL }); tap(b, () => coge(i), 90); return b; }), celdas = s.mesa.map((i) => h('div', { class: 'mu-cell' }, camp[i])); mesa.append(...celdas); const casa = (b) => celdas[s.mesa.indexOf(b)];
    const huecos = Array.from({ length: k }, (_, j) => { const b = h('button', { class: 'mu-slot', type: 'button', style: { '--h': (0.42 + 0.58 * j / (k - 1)).toFixed(3) }, 'aria-label': `Escalón ${j + 1}` }, h('span', { class: 'n' }, String(j + 1))); tap(b, () => pon(j), 90); return b; }); escala.append(...huecos);
    const man = mando(toc), oir = gbtn('Escuchar', () => toca(), 'ghost', 'escuchar'), enviar = h('button', { class: 'btn small main', type: 'button', disabled: true }, 'Enviar');
    el.append(h('div', { class: 'mu-game le-orden' }, dice, mesa, h('div', { class: 'le-escalera' }, escala, papel), h('div', { class: 'mu-ends' }, h('span', {}, 'Más grave'), h('span', {}, 'Más aguda')), h('div', { class: 'le-pie' }, gbar(borrar(() => vuelve(-1), () => vuelve(0)), oir, man.boton, enviar))));
    // El pentagrama de debajo, con cada nota justo bajo su escalón
    let notasDe = new Array(k).fill(null), clase = new Array(k).fill('');
    function pinta() {
      const r = papel.getBoundingClientRect(); if (!r.width) return; const e = 0.86, W = r.width / e, H = 98, y0 = 74, y = (q) => y0 - q * 5; let d = `<g class="pt-l">${[0, 2, 4, 6, 8].map((q) => `<path d="M8 ${y(q)}H${(W - 8).toFixed(1)}"/>`).join('')}</g>` + g('clave', 10, y(2), 'pt-cl');
      huecos.forEach((hu, j) => { const p = notasDe[j]; if (p == null) return; const q = hu.getBoundingClientRect(), X = (q.left + q.width / 2 - r.left) / e - 8, n = puesto(s.ps[p]), al = s.ps[p][1] === '#'; let a = ''; for (let z = -2; z >= n; z -= 2) a += `<path class="pt-a" d="M${X - 4} ${y(z)}h25"/>`; for (let z = 10; z <= n; z += 2) a += `<path class="pt-a" d="M${X - 4} ${y(z)}h25"/>`; d += `<g class="pt-n ${clase[j]}" data-j="${j}">${a}${al ? g('sos', X - 12, y(n), 'pt-alt') : ''}${g('redonda', X, y(n), 'pt-c')}</g>`; });
      papel.innerHTML = `<svg viewBox="0 0 ${W.toFixed(1)} ${H}" style="height:${(H * e).toFixed(0)}px">${d}</svg>`;
    }
    const nota = (j) => papel.querySelector(`[data-j="${j}"]`), obs = new ResizeObserver(pinta); obs.observe(papel);
    const mira = () => { huecos.forEach((x, j) => x.classList.toggle('full', donde.includes(j))); enviar.disabled = donde.some((w) => w < 0); if (s.ve.size) { notasDe = huecos.map((_, j) => { const b = donde.indexOf(j); return s.ve.has(b) ? b : null; }); pinta(); } };
    const suena = (i) => { S.play('campanilla', ms[i], { vel: 0.85, ring: true }); flash(camp[i], 'on', 420); noteUp(camp[i], 'var(--gold)'); };
    const suelta = () => { sel = -1; camp.forEach((b) => b.classList.remove('sel')); };
    function coge(i) { if (quieta) return; toc.para(); suena(i); sel = sel === i ? -1 : i; camp.forEach((b, x) => b.classList.toggle('sel', x === sel)); if (sel >= 0 && donde[i] < 0) dice.textContent = 'Ahora toca su escalón'; }
    function vuelve(n) { const f = quieta ? [] : hist.splice(n); if (!f.length) return; toc.para(); tic(); pasa(f.map((b) => camp[b]), () => f.forEach((b) => { donde[b] = -1; casa(b).append(camp[b]); }), { ms: 280 }); suelta(); mira(); }
    function pon(j) {
      if (quieta) return; const esta = donde.indexOf(j); if (sel < 0) { if (esta >= 0) coge(esta); return; } if (esta === sel) { suelta(); return; }
      const b = sel, de = donde[b]; tic();
      pasa([camp[b], ...(esta >= 0 ? [camp[esta]] : [])], () => { if (esta >= 0) { if (de >= 0) { donde[esta] = de; huecos[de].append(camp[esta]); } else { donde[esta] = -1; hist.splice(hist.indexOf(esta), 1); casa(esta).append(camp[esta]); } } donde[b] = j; huecos[j].append(camp[b]); if (hist.includes(b)) hist.splice(hist.indexOf(b), 1); hist.push(b); }, { ms: 280 });
      suelta(); mira(); if (nota(j)) pop(nota(j), { from: 0.4 }); dice.textContent = donde.some((w) => w < 0) ? 'Toca otra campana' : '¿Suben todas? Escúchalas y pulsa «Enviar»';
    }
    const escalera = (l, seg) => man.suena(oir, () => toc.toca(l.map((b, x) => ({ inst: 'campanilla', m: ms[b], t: x * seg, d: seg, ring: true, b })), (x, e) => { flash(camp[e.b], 'on', 450); noteUp(camp[e.b], 'var(--gold)'); const n = nota(donde[e.b]); if (n) flash(n, 'on', seg * 800); }));
    function toca() { if (quieta) return; const l = huecos.map((_, j) => donde.indexOf(j)).filter((b) => b >= 0); if (!l.length) { suena(s.mesa[0]); return; } escalera(l, 0.6); }
    tap(enviar, async () => {
      if (quieta || donde.some((w) => w < 0)) return; quieta = true; toc.para(); suelta(); enviar.disabled = oir.disabled = true;
      const seq = huecos.map((_, j) => donde.indexOf(j)), bien = seq.filter((b, j) => b === j).length; huecos.forEach((x, j) => x.classList.add(seq[j] === j ? 'ok' : 'bad'));
      notasDe = seq; clase = seq.map((b, j) => (b === j ? 'bien' : 'mala')); pinta(); wave(papel.querySelectorAll('.pt-n'), { up: 5 });
      if (bien === k) { dice.textContent = '¡Todas en su sitio! Mira cómo suben'; burst(escala, { n: 18, spread: 120 }); await sleep(700); } else {
        dice.textContent = 'Mira: las notas suben y bajan'; huecos.forEach((x) => { if (x.classList.contains('bad')) wiggle(x, 4); }); await sleep(1700); if (!vivo(el)) return;
        dice.textContent = 'Así, en orden, van subiendo'; pasa(camp, () => camp.forEach((b, i) => { donde[i] = i; huecos[i].append(b); }), { ms: 420, step: 40 }); notasDe = s.ps.map((_, i) => i); clase.fill('bien'); pinta(); await sleep(550);
      }
      if (!vivo(el)) return; const ok = await escalera(s.ps.map((_, i) => i), 0.55); if (!ok || !vivo(el)) return; await sleep(500); if (!vivo(el)) return;
      // Cuántas parejas de campanas van en su orden
      let pares = 0, buenos = 0; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { pares++; if (seq[i] < seq[j]) buenos++; } const nota10 = bien === k ? 1 : Math.max(0, (buenos / pares - 0.5) * 2) * 0.9;
      done({ score: nota10, text: `${bien === k ? `Las ${k} campanas están en su sitio.` : `${bien} de ${k} campanas en su sitio.`} Sus notas, de la más grave a la más aguda: ${s.ps.map(nombre).join(', ')}.` });
    });
    this.fin = () => { toc.fin(); man.fin(); obs.disconnect(); };
    S.prepare(ms.map((m) => ['campanilla', m])); pinta();
  },
};

// ---------- 3. Palmas a compás ----------
// [nivel, compás, ritmo]. Se cuenta desde cuándo empieza cada nota: lo que dura la última no se puede dar con una palma
const F = [4, 4], T3 = [3, 4], RITMOS = [
  [1, F, 'q q q q'], [1, F, 'q q h'], [1, F, 'h q q'], [1, F, 'q e e h'], [1, F, 'e e q h'], [1, T3, 'q q q | h.'],
  [2, F, 'q q e e q'], [2, F, 'e e e e h'], [2, F, 'q e e q q'], [2, F, 'h e e q'], [2, T3, 'q e e q | h.'],
  [3, F, 'q. e q q'], [3, F, 'e e q e e q'], [3, F, 'q q q e e | w'], [3, F, 'q r:q q q'], [3, T3, 'q. e q | h.'],
  [4, F, 'q. e e e q'], [4, F, 'q r:q e e q'], [4, F, 'e. s q q q'], [4, F, 'e. s e e h'], [4, F, 'q e e q r:q | w'], [4, T3, 'q q e e | q q r:q'],
  [5, F, 'q q q e e | h h'], [5, F, 'e q e q e e | w'], [5, F, 'q. e q e e | w'], [5, F, 'e. s e e q q'], [5, F, 'q e q e q'], [5, F, 'r:q q e e q | w'],
  [6, F, 'e e e e q e e | w'], [6, F, 'q e q e q | q e e h'], [6, F, 'e. s e e e. s e e'], [6, F, 's s s s q e e q'], [6, T3, 'e. s q e e | q. e q'],
  [7, F, 'q. e e q e | h h'], [7, F, 'e q q e q | w'], [7, F, 'e. s r:e e e. s q'], [7, F, 'r:e e e e q r:e e | w'], [7, F, 'q s s s s q e. s | w'],
  [8, F, 'e e e. s q e e | e. s h.'], [8, F, 'q e e e. s q | q e e h'], [8, F, 'r:e e q r:e e e e | q q h'], [8, F, 'e. s e q e q | s s e q h'], [8, T3, 'e s s q r:e e | e. s q q'],
];
// Dos manos que se juntan, con sus lunares
const mano = (lado) => `<g class="pa-mano ${lado}"><path d="M26 118V96h30v22z" fill="${lado === 'iz' ? '#C8353F' : '#0B6B45'}"/><g fill="#FFFDF7"><circle cx="33" cy="104" r="2.8"/><circle cx="45" cy="104" r="2.8"/><circle cx="39" cy="112" r="2.8"/><circle cx="51" cy="112" r="2.8"/></g><path d="M23 92h36v7H23z" fill="${lado === 'iz' ? '#E9A93A' : '#F6E3B8'}"/><path d="M27 93c-3-12-4-22-3-33l2-31c.3-5 7.5-5 7.5 0V20c0-5.5 8-5.5 8 0v-3c0-5.5 8-5.5 8 0l.5 9c.5-5 7.5-5 7.5.5l-.5 32c0 13-1 24-4 34.5z" fill="#F0C39B"/><path d="M33.5 29v26M41.5 20v34M49.7 26v28" stroke="#CF9B6E" stroke-width="1.8" stroke-linecap="round"/><path d="M27 70c-7-5-10-13-9.5-22 .4-5 7-5 7.7 0 .5 5 2.5 9 6.5 12z" fill="#F0C39B" stroke="#CF9B6E" stroke-width="1.5"/></g>`;
const PALMAS = `<svg viewBox="0 0 140 122" aria-hidden="true"><g transform="translate(6 2)">${mano('iz')}</g><g transform="translate(134 2) scale(-1 1)">${mano('de')}</g><g class="pa-chispa" stroke="#FFD25E" stroke-width="4" stroke-linecap="round"><path d="M70 14V3M52 18l-6-9M88 18l6-9M40 30l-10-5M100 30l10-5"/></g></svg>`;
// c: dificultad del ritmo, de 1 a 8 · n: ritmos · p: golpes por minuto · g: margen, en centésimas de lo que dura la nota · t: cuándo se ve la partitura
export const RITMO = escalera({ c: 1, n: 2, p: 80, g: 45, t: 0 }, `
  c=1.3 p=84 c=1.6 g=42           c=2 p=88 g=40 n=3 p=90       c=2.5 g=38 c=3 p=92 g=36           p=94 g=34 p=96 g=32 p=98
  c=3.5 g=31 c=4 p=100 g=30       c=4.5 c=5 p=102 g=28 c=5.5   c=6 g=27 p=104 c=6.5 t             c=7 g=26 p=106 n=4 c=7.5
  c=8 g=24 t p=108 g=23           g=22 p=110 g=21 p=112 g=20`);
const VE = ['siempre', 'escuchar', 'final'];
const palmas = {
  id: 'palmas', fam: 'coord', name: 'Palmas a compás', themed: false, sound: true,
  como: ['Escucha el ritmo mientras se ilumina cada nota de la partitura. Después repítelo tú, dando palmas.', 'Puedes ir a tu velocidad: lo que cuenta es la forma del ritmo. En los silencios no se da palma.', 'Al acabar se marca cada nota: la que ha ido a su tiempo, la que ha llegado antes y la que ha llegado tarde.'],
  nivel(lv) { const { c, n, p, g, t } = peldano(lv, RITMO); return [`${n} ritmos ${c < 2 ? 'muy sencillos' : c < 3 ? 'sencillos' : c < 4 ? 'con puntillos' : c < 5 ? 'con semicorcheas' : c < 6 ? 'con contratiempos' : c < 7 ? 'con síncopas' : c < 8 ? 'revueltos' : 'muy revueltos'}`, ['con la partitura delante', 'la partitura se tapa al tocar tú', 'la partitura se ve al final'][t], `a ${p} golpes por minuto`, `vale adelantarse o retrasarse un ${g} %`]; },
  gen({ lv }) {
    const { c, n, p: pulso, g: margen, t } = peldano(lv, RITMO), salen = [];
    while (salen.length < n) { const q = Math.max(1, azar(c) - rnd(2)), x = pick(RITMOS.filter((r) => r[0] === q && !salen.includes(r))); if (x) salen.push(x); }
    return { rondas: salen.map(([, compas, r]) => ({ compas, l: notas(r.replace(/(^|\s)(?!r)([whqes]\.?)(?=\s|$)/g, '$1B4:$2')) })), pulso, margen: margen / 100, ve: VE[t] };
  },
  mount(el, s, done) {
    const toc = cinta(), vuelta = h('div', { class: 'mu-rhead' }), rollo = h('div', { class: 'le-rollo' }), marcas = h('div', { class: 'pa-marcas' }), hoja = h('div', { class: 'le-hoja' }, rollo, marcas), dice = h('div', { class: 'mu-status le-dice' }), manos = h('button', { class: 'mu-pad', type: 'button', 'aria-label': 'Dar una palmada', html: PALMAS }), pie = h('div', { class: 'le-pie' });
    el.append(h('div', { class: 'mu-game le-palmas mu-fill' }, vuelta, hoja, dice, manos, pie));
    let r = -1, R, dib, golpes = [], toca = false; const notasR = [], man = mando(toc), limpia = () => { if (toca) { golpes = []; marca(); } };
    const oir = gbtn('Escuchar', () => escucha(), 'ghost', 'escuchar'), quita = borrar(limpia, limpia), sig = h('button', { class: 'btn', type: 'button' }), pieNormal = gbar(quita, oir, man.boton); tap(sig, sigue);
    const nota = (k) => dib.querySelector(`.pt-n[data-i="${R.e.suena[k].i}"]`);
    // Debajo de cada nota, una señal por palma
    function marca(veredicto = null) {
      const H = hoja.getBoundingClientRect(), tapada = hoja.classList.contains('tapada'), n = R.e.suena.length; marcas.replaceChildren();
      for (let k = 0; k < n; k++) {
        const c = nota(k).querySelector('.pt-c').getBoundingClientRect(), v = veredicto && veredicto[k], x = tapada ? H.width * (k + 1) / (n + 1) : c.left + c.width / 2 - H.left, y = tapada ? H.height * 0.72 : c.bottom - H.top + 9;
        marcas.append(h('i', { class: v ? (v === 'bien' ? 'bien' : 'mal') : k < golpes.length ? 'on' : '', style: { left: `${x}px`, top: `${y}px` } }, v ? (v === 'bien' ? '✓' : v) : ''));
      }
    }
    const tapa = (si) => { hoja.classList.toggle('tapada', si); marca(); };
    function ronda() {
      r++; R = s.rondas[r]; R.e = eventos(R.l); golpes = []; vuelta.textContent = `Ritmo ${r + 1} de ${s.rondas.length}`;
      dib = dibuja({ lista: R.l, arm: 0, compas: R.compas }, hoja, { liso: true }); rollo.replaceChildren(dib); pie.replaceChildren(pieNormal); manos.disabled = false; tapa(s.ve === 'final'); sleep(450).then(() => { if (vivo(el)) escucha(); });
    }
    const timbre = () => (r % 2 ? 'cajon2' : 'palmas'), da = () => { flash(manos, 'hit', 130); ripple(manos); };
    async function escucha() {
      toca = false; golpes = []; dib.querySelectorAll('.on,.bien,.mala').forEach((n) => n.classList.remove('on', 'bien', 'mala')); tapa(s.ve === 'final'); quita.disabled = true; dice.textContent = 'Escucha…'; const b = 60 / s.pulso;
      const ok = await man.suena(oir, () => toc.toca(R.e.suena.map((x, k) => ({ inst: timbre(), m: null, t: x.t * b, d: 0.25, ring: true, vel: k ? 0.8 : 0.95, k })), (k, e) => { da(); if (s.ve !== 'final') flash(nota(e.k), 'on', Math.min(420, R.e.suena[e.k].d * b * 900)); })); if (!ok || !vivo(el)) return;
      tapa(s.ve !== 'siempre'); toca = true; quita.disabled = false; dice.textContent = 'Ahora tú, con palmas';
    }
    manos.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (!toca) return; S.play(timbre(), null, { ring: true, vel: 0.85 }); da(); golpes.push(performance.now() / 1000); marca(); pop(marcas.children[golpes.length - 1], { to: 1.5 });
      if (golpes.length === R.e.suena.length) { toca = false; setTimeout(corrige, 350); }
    });
    function corrige() {
      if (!vivo(el)) return; const p = R.e.suena.map((x) => x.t), n = p.length, T = p[n - 1] - p[0], U = Math.max(1e-3, golpes[n - 1] - golpes[0]), v = ['bien']; let bien = 0;
      // Cada palmada se mide desde la anterior; si la anterior se había movido, vale también medirla desde la de antes: así una sola nota movida cuenta una vez
      const desde = (k, j) => { const t = (p[k] - p[j]) / T, u = (golpes[k] - golpes[j]) / U; return [Math.abs(u - t) / t <= s.margen, u < t]; };
      for (let k = 1; k < n; k++) { const [ok, pronto] = desde(k, k - 1), va = ok || (k > 1 && v[k - 1] !== 'bien' && desde(k, k - 2)[0]); if (va) bien++; v.push(va ? 'bien' : pronto ? 'antes' : 'tarde'); }
      const sc = bien / (n - 1); notasR.push(sc); hoja.classList.remove('tapada'); v.forEach((x, k) => nota(k).classList.add(x === 'bien' ? 'bien' : 'mala')); marca(v); wave(marcas.children, { up: 6 }); if (sc >= 0.99) burst(hoja, { n: 14, spread: 90 });
      dice.textContent = sc >= 0.99 ? '¡Exacto!' : sc >= 0.6 ? 'Muy parecido. Mira qué notas se te han movido' : 'Se parece un poco. Mira qué notas se te han movido'; manos.disabled = true;
      sig.textContent = r + 1 < s.rondas.length ? 'Siguiente ritmo' : 'Ver resultado'; pie.replaceChildren(gbar(sig));
    }
    function sigue() { if (r + 1 < s.rondas.length) { ronda(); return; } const sc = notasR.reduce((a, x) => a + x, 0) / notasR.length, n = notasR.filter((x) => x >= 0.6).length; done({ score: sc, text: `${n} de ${notasR.length} ritmos repetidos con buen compás.` }); }
    this.fin = () => { toc.fin(); man.fin(); };
    S.prepare([['palmas', null], ['cajon2', null]]).then(() => { if (vivo(el)) ronda(); });
  },
};

export default [eco, orden, palmas];
