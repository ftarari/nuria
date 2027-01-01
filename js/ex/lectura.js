// Juegos de leer música, para acompañar al curso de solfeo: «Toca la melodía», «La nota cambiada» y «Partitura revuelta».
// Se juega con melodías conocidas (lectura-melodias.js) y, en los niveles altos, con frases de contralto de los corales de Bach
// (solfeo/frases.js). Nadie pregunta teoría: se lee, se escucha y se toca.
import { h, tap } from '../ui.js';
import { gbar, gbtn, borrar, setLab, BI } from '../botones.js';
import { escalera, peldano, azar } from '../niveles.js';
import { tier, pick, sample, shuffle, clamp, sleep, esc } from '../util.js';
import { pop, wiggle, burst, wave, flip, noteUp } from '../anim.js';
import * as S from '../sonido.js';
import * as V from '../solfeo/voces.js';
import { partitura, notas, dura, golpeDe, largoDe } from '../solfeo/grabado.js';
import { puesto, midi, nombre, g, CABEZA } from '../solfeo/pauta.js';
import { eventos, tocador } from '../solfeo/tocador.js';
import { conArm } from '../solfeo/genera.js';
import { frase } from '../solfeo/frases.js';
import { CONOCIDAS } from './lectura-melodias.js';
import { escena } from './lectura-escenas.js';
import { AZULEJO, cantante, manos, gallo, COLOR_VAGON, locomotora, trenEnMarcha } from './lectura-dibujos.js';

const vivo = (el) => el.isConnected;

// ---------- Qué se lee ----------
// Un trozo: { id, compases: ['C4 D4 …'], arm, compas, pulso, titulo, info, voces }. voces, solo en Bach: las cuatro, para oír el coro
const RAYA = /\s*\|\s*/;
const cuantas = (c) => { let antes = null, n = 0; for (const x of notas(c)) if (x.p) { if (!(antes && antes.une && antes.p === x.p)) n++; antes = x; } else antes = null; return n; };
const deBach = (nivel) => { const f = frase(nivel); return { id: 'bach', bach: 1, compases: f.voces[1].trim().split(RAYA), arm: f.arm, compas: f.compas, pulso: nivel < 5 ? 76 : 68, titulo: `«${f.titulo.replace(/^J\. S\. Bach · /, '')}», de Johann Sebastian Bach`, info: 'Es la voz de contralto de uno de sus corales, los cantos a cuatro voces de sus cantatas y pasiones.', voces: f.voces }; };
export const autoria = (m) => (/^(Melodía|Canción)/.test(m.a) ? `«${m.t}» (${m.a.toLowerCase()}${m.y ? `, ${m.y}` : ''})` : `«${m.t}», ${m.op ? `de la ópera «${m.op}», ` : m.from ? `de la ${m.from}, ` : ''}de ${m.a}${m.y ? ` (${m.y})` : ''}`);
const deConocida = (m, desde, hasta) => ({ id: m.id, compases: m.c.slice(desde, hasta), arm: m.arm, compas: m.compas, pulso: m.pulso / golpeDe(m.compas), titulo: autoria(m), nom: m.t, info: m.info, todos: m.c });

// Las últimas que han salido, para no repetir
const vistas = [];
const elige = (l) => { const n = l.filter((m) => !vistas.includes(m.id)), m = pick(n.length ? n : l); vistas.push(m.id); if (vistas.length > 5) vistas.shift(); return m; };
// Una melodía conocida desde su principio, hasta donde acaba una frase y sin pasar de max notas
function comienzo([d1, d2], max) {
  const m = elige(CONOCIDAS.filter((x) => x.dif >= d1 && x.dif <= d2)), fines = [...m.frases.slice(1), m.c.length]; let hasta = 0, total = 0;
  for (let k = 1; k <= m.c.length; k++) { total += cuantas(m.c[k - 1]); if (total > max && hasta) break; if (fines.includes(k)) hasta = k; }
  return deConocida(m, 0, hasta);
}

// ---------- Piezas comunes ----------
// Unidades que caben en un renglón: en el móvil, dos compases; en pantalla ancha, los que quepan
const anchoDe = (px) => (px < 460 ? 290 : Math.min(560, px / 1.5));
export const frasear = (compases) => compases.join(' | ');
export function dibuja(t, hoja, mas = {}) {
  const f = partitura({ n: t.lista || frasear(t.compases), arm: t.arm, compas: t.compas, ancho: anchoDe(hoja.clientWidth - 24), ...mas });
  f.classList.toggle('toca', !!mas.toque); return f;
}
const LUGAR = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta'];
const ESPACIO = ['primer', 'segundo', 'tercer', 'cuarto'];
// Dónde está escrita una nota, dicho como en el curso
function sitio(p) {
  const k = puesto(p);
  if (k < -1) return k % 2 ? 'debajo del pentagrama, más abajo de su rayita' : `debajo del pentagrama, en ${k === -2 ? 'una rayita' : 'la segunda rayita'}`;
  if (k === -1) return 'justo debajo de la primera línea'; if (k === 9) return 'justo encima de la quinta línea'; if (k > 9) return 'encima del pentagrama';
  return k % 2 ? `en el ${ESPACIO[(k - 1) / 2]} espacio` : `en la ${LUGAR[k / 2]} línea`;
}
const nombra = (p) => `un ${nombre(p).replace('♯', ' sostenido').replace('♭', ' bemol')}`;

// El teclado: de do a do si se puede, y nunca con menos de ocho teclas blancas
const SOLFEO = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si'];
const negra = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
const ROTULOS = [null, ['Do', 'Mi', 'Sol'], ['Do', 'Sol'], ['Do']]; // qué teclas blancas llevan el nombre: todas, tres, dos o una
function teclado(lo, hi, onKey, rotulo) {
  let a = lo, b = hi; if (negra(a)) a--; if (negra(b)) b++;
  const blancas = () => { let n = 0; for (let m = a; m <= b; m++) if (!negra(m)) n++; return n; };
  // Mejor si empieza en do; si no, se ensancha por los dos lados hasta tener ocho blancas
  if (blancas() < 8 && a % 12 <= 5) { const antes = a; a -= a % 12; if (blancas() > 8) a = antes; else while (blancas() < 8) { b++; if (negra(b)) b++; } }
  let lado = 0; while (blancas() < 8) { if (lado++ % 2) { a--; if (negra(a)) a--; } else { b++; if (negra(b)) b++; } }
  const kb = h('div', { class: 'mu-kb' }), keys = {}, W = blancas(); let w = 0;
  for (let m = a; m <= b; m++) if (!negra(m)) { const n = SOLFEO[m % 12]; keys[m] = h('button', { class: 'mu-w', type: 'button', 'aria-label': n, 'data-m': m }, h('span', {}, ROTULOS[rotulo] && !ROTULOS[rotulo].includes(n) ? '' : n)); kb.append(keys[m]); }
  for (let m = a; m <= b; m++) { if (!negra(m)) { w++; continue; } keys[m] = h('button', { class: 'mu-b', type: 'button', 'aria-label': 'Tecla negra', 'data-m': m, style: { left: `calc(${(w / W) * 100}% - ${(0.62 / W) * 50}%)`, width: `${(0.62 / W) * 100}%` } }); kb.append(keys[m]); }
  for (const [m, k] of Object.entries(keys)) {
    k.addEventListener('pointerdown', (e) => { e.preventDefault(); onKey(+m); });
    k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey(+m); } });
  }
  return { kb, keys };
}
const luz = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

// El mando de lo que suena: se enciende el botón que se ha pulsado y, al lado, «Pausa» lo deja quieto y luego lo sigue por la misma nota
// alCambiar(suena): para lo que se mueve con la música
export function mando(toc, alCambiar = () => {}) {
  let vez = 0, luz = null;
  const b = gbtn('Pausa', () => { if (toc.quieto()) toc.sigue(); else toc.pausa(); pinta(); }, 'ghost le-pausa', 'pausa');
  const pinta = () => {
    const q = toc.quieto(); b.disabled = !luz; b.classList.toggle('sigue', q); setLab(b, q ? 'Seguir' : 'Pausa'); b.querySelector('svg').outerHTML = BI[q ? 'seguir' : 'pausa'];
    if (luz) { luz.classList.add('oyendo'); luz.classList.toggle('quieto', q); } alCambiar(!!luz && !q);
  };
  const apaga = () => { if (luz) luz.classList.remove('oyendo', 'quieto'); luz = null; pinta(); };
  const alSalir = () => { if (document.hidden && luz) { toc.pausa(); pinta(); } }; // si se va a otra aplicación, se queda en pausa
  document.addEventListener('visibilitychange', alSalir); pinta();
  return {
    boton: b,
    async suena(boton, fn) { const mia = ++vez; apaga(); luz = boton; const suena = fn(); pinta(); const ok = await suena; if (mia === vez) apaga(); return ok; },
    fin() { document.removeEventListener('visibilitychange', alSalir); },
  };
}

// ---------- 1. Toca la melodía ----------
// Se lee cada nota en el pentagrama y se toca su tecla. Qué melodía es se descubre tocándola.
// a y b: la dificultad de las melodías, de a a b · n: cuántas notas, como mucho · m: nombres debajo (2, todos; 1, la primera vez que sale cada nota; 0,
// ninguno; en medio, a veces) · o: rótulos del teclado (ver ROTULOS) · k: frases de Bach, y de qué dificultad (0, no son de Bach) · j: cuántas
// El 6, el 11, el 16… pueden pedir lecciones nuevas (solfeo/alcance.js); los de en medio, nada que no salga ya en ellos. Igual en los otros dos
export const TOCA = escalera({ a: 1, b: 1, n: 15, m: 2, o: 0, k: 0, j: 1 }, `
  m=1.75 m=1.5 n=17 m=1.25        b=2,n=18,m=1 m=.8 n=19 m=.6 m=.4         b=3,n=20,m=0 n=21 n=22 n=23 a=2           a=3,b=4,n=24 n=25 n=26 n=27 n=28
  b=5 n=29 n=30 n=31 o            a=4,b=6,n=32 n=34 o n=36 n=38            a=5,b=7,n=40,o n=42 n=44 a=6 n=48         k=3.5,o=0 o o o k=4,j=2
  k=5 k=5.25 k=5.5 k=5.75 k=6     k=7 k=7.3 k=7.6 k=8 j`);
const toca = {
  id: 'tocar', fam: 'coord', name: 'Toca la melodía', themed: false, long: true, sound: true, lee: true,
  como: ['Mira la nota dorada en el pentagrama y toca su tecla. Sin prisa: la melodía te espera.', 'Si te equivocas, te dice si tienes que ir más arriba o más abajo. Con «Pista» ves cuál es.', 'Al terminar oyes la melodía entera y se descubre cómo se llama.'],
  nivel(lv) { const { n, m, o, k, j } = peldano(lv, TOCA); return [!k ? `hasta ${n} notas` : `${['', 'una frase', 'dos frases', 'tres frases'][j]} de contralto, de Bach`, ...(k ? [`dificultad ${String(k).replace('.', ',')} de 8`] : []), m === 2 ? 'con los nombres debajo' : m > 1 ? `con el nombre la primera vez y, después, ${Math.round((m - 1) * 100)} de cada 100` : m === 1 ? 'con el nombre la primera vez' : m ? `la primera vez, ${Math.round(m * 100)} de cada 100 con su nombre` : 'sin nombres', ...(o ? [`en el teclado solo ${['', 'ponen el do, el mi y el sol', 'ponen el do y el sol', 'pone el do'][o]}`] : [])]; },
  gen({ lv }) { const { a, b, n, m, o, k, j } = peldano(lv, TOCA); return { trozos: k ? Array.from({ length: j }, () => deBach(azar(k))) : [comienzo([a, b], n)], nombres: m, rotulo: o }; },
  mount(el, s, done) {
    const total = s.trozos.reduce((a, t) => a + cuantas(frasear(t.compases)), 0), dibujo = s.trozos[0].bach ? pick(['bach', 'vidriera']) : s.trozos[0].id;
    const toc = tocador(h('i')), alturas = s.trozos.flatMap((t) => notas(frasear(t.compases)).filter((n) => n.p).map((n) => midi(n.p)));
    const { kb, keys } = teclado(Math.min(...alturas), Math.max(...alturas), tecla, s.rotulo);
    const que = h('b', {}), lleva = h('small', {}), estampa = postal(dibujo, total), panel = h('div', { class: 'le-panel' }, estampa.el, h('div', { class: 'le-pt' }, que, lleva)), rollo = h('div', { class: 'le-rollo' }), hoja = h('div', { class: 'le-hoja' }, rollo), dice = h('div', { class: 'mu-status le-dice' }, '');
    const pista = gbtn('Pista', () => { if (!va) return; ayudas++; ensena(true); }, 'ghost', 'pista');
    const man = mando(toc), pie = gbar(pista);
    el.append(h('div', { class: 'mu-game le-toca' }, panel, hoja, dice, kb, pie));
    let ti = -1, t, l, cola, dib, va = false, hechas = 0, primera = 0, fallos = 0, ayudas = 0;
    const nota = (i) => dib.querySelector(`.pt-n[data-i="${i}"]`), letrero = (i) => dib.querySelector(`.pt-nom[data-i="${i}"]`);
    const apaga = () => Object.values(keys).forEach((k) => k.classList.remove('next'));
    function siguiente() {
      ti++; t = s.trozos[ti]; l = notas(frasear(t.compases)); const e = eventos(l); cola = e.suena.map((x) => ({ ...x, m: midi(x.p) }));
      dib = dibuja(t, hoja, { nombres: true }); const ya = new Set();
      l.forEach((n, i) => { if (!n.p) return; const v = Math.random() < (ya.has(n.p) ? s.nombres - 1 : s.nombres); ya.add(n.p); letrero(i).classList.toggle('tapado', !v); });
      rollo.replaceChildren(dib); rollo.style.transform = '';
      que.textContent = t.bach ? 'Tu voz en el coro' : '¿Qué melodía será?'; cuenta();
      dice.textContent = 'Lee la nota dorada y toca su tecla'; va = true; marca();
    }
    const cuenta = () => { lleva.textContent = `${t.bach && s.trozos.length > 1 ? `Frase ${ti + 1} de ${s.trozos.length}. ` : ''}${hechas ? `Llevas ${hechas} de ${total} notas` : 'Cada nota descubre un trozo de la estampa'}`; };
    function marca() {
      fallos = 0; apaga(); const n = nota(cola[0].i); n.classList.add('on');
      // El renglón de la nota que toca, siempre a la vista, con el siguiente debajo si cabe
      const sv = n.ownerSVGElement, falta = rollo.offsetHeight - (hoja.clientHeight - 24), arriba = clamp(sv.getBoundingClientRect().top - rollo.getBoundingClientRect().top, 0, Math.max(0, falta));
      rollo.style.transform = `translateY(${-arriba}px)`; hoja.classList.toggle('sigue', falta - arriba > 6);
    }
    function ensena(pide) { const c = cola[0]; letrero(c.i).classList.remove('tapado'); keys[c.m].classList.add('next'); dice.textContent = `Es ${nombra(c.p)}: está ${sitio(c.p)}`; if (pide) fallos = Math.max(1, fallos); }
    function tecla(m) {
      if (!va) return; const c = cola[0], bien = m === c.m, seg = c.d * 60 / t.pulso / golpeDe(t.compas), ac = V.begin();
      const d = bien ? clamp(seg, 0.4, 2.2) : 0.35; if (ac && V.hay()) V.nota(m, { t: ac.currentTime + 0.005, d, vol: bien ? 0.62 : 0.3 }); else S.play('piano', m, { dur: d, vel: bien ? 0.8 : 0.4 });
      luz(keys[m], 'down', 180);
      if (!bien) {
        fallos++; luz(keys[m], 'wrong', 450);
        const suya = negra(m) ? 'Esa es una tecla negra' : `Eso es un ${SOLFEO[m % 12].toLowerCase()}`;
        if (fallos > 1) ensena(); else dice.textContent = `${suya}. Busca un poco más ${m > c.m ? 'abajo, a la izquierda' : 'arriba, a la derecha'}`;
        return;
      }
      const n = nota(c.i); n.classList.remove('on'); n.classList.add('bien'); let j = c.i; while (l[j] && l[j].une) { j++; while (l[j] && !l[j].p) j++; if (l[j]) nota(j).classList.add('bien'); }
      letrero(c.i).classList.remove('tapado'); noteUp(keys[m]); if (!fallos) primera++; hechas++; cola.shift(); estampa.abre(hechas); cuenta();
      dice.textContent = fallos ? `Eso es: ${nombra(c.p)}` : 'Lee la nota dorada y toca su tecla';
      if (cola.length) marca(); else acaba();
    }
    async function acaba() {
      va = false; apaga(); pista.disabled = true; rollo.style.transform = ''; await sleep(500); if (!vivo(el)) return;
      dib.querySelectorAll('.bien').forEach((n) => n.classList.remove('bien'));
      const ultima = !s.trozos[ti + 1];
      if (ultima) { // la estampa, ya destapada, ocupa el sitio del teclado
        const lam = lamina(dibujo, t.bach ? 'Tu voz, con todo el coro' : t.nom); panel.remove(); kb.replaceWith(lam); pop(lam, { from: 0.72, ms: 420 }); burst(lam, { n: 18, spread: 110 });
      } else que.textContent = 'Tu voz, con todo el coro';
      dice.textContent = t.bach ? 'La tuya es la que más se oye. Síguela en la partitura' : 'Escúchala entera';
      if (t.voces) dib.querySelectorAll('.pt-n').forEach((n) => { n.dataset.v = 1; });
      pie.replaceChildren(man.boton); const sigue = await man.suena(man.boton, () => suenaCon(toc, t, dib, rollo, hoja)); if (!sigue || !vivo(el)) return;
      if (!ultima) { pie.replaceChildren(pista); pista.disabled = false; siguiente(); return; }
      const nota10 = clamp(primera / total, 0, 1), dob = s.trozos.length > 1;
      done({ score: clamp(nota10 - ayudas * 0.02, 0, 1), text: `Has leído ${total} notas${primera === total ? ', todas a la primera' : primera ? `, ${primera} a la primera` : ''}.<br><br>${t.bach ? (dob ? `Eran dos frases de contralto de Bach: la última, de ${esc(t.titulo.split(', de Johann')[0])}. ` : `Era ${esc(t.titulo)}. `) + t.info : `Era ${esc(t.titulo)}. ${esc(t.info)}`}` });
    }
    this.fin = () => { toc.fin(); man.fin(); };
    V.carga(null, alturas.map((m) => ['contralto', m])).catch(() => {}); siguiente();
  },
};
// La estampa de la melodía, tapada con azulejos: cada nota que se acierta le da la vuelta a los que tocan
function postal(id, total) {
  const [c, f] = total <= 22 ? [5, 3] : total <= 40 ? [7, 4] : [9, 5], n = c * f, tapas = Array.from({ length: n }, () => h('i', {}));
  // De fuera adentro, y con algo de azar: el centro, que es donde está lo principal, casi al final
  const orden = tapas.map((t, i) => [t, Math.hypot((i % c + 0.5) / c - 0.5, (Math.floor(i / c) + 0.5) / f - 0.5) + Math.random() * 0.3]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); let van = 0;
  return {
    el: h('div', { class: 'le-postal', style: { '--c': c, '--loza': AZULEJO } }, h('div', { class: 'le-pi', html: escena(id) }), h('div', { class: 'le-tapa' }, ...tapas)),
    abre(k) { const hasta = Math.round(n * k / total); for (; van < hasta; van++) orden[van].classList.add('fuera'); },
  };
}
const lamina = (id, titulo) => h('div', { class: 'le-lamina', html: escena(id) }, h('b', {}, titulo));
// Cuánto suena cada voz del coro cuando la contralto suena 1. Así, juntas, las otras tres quedan unos 4 decibelios por debajo
const CORO = [0.34, 1, 0.34, 0.4], CUERDAS = ['S', 'C', 'T', 'B'];
// Toca un trozo entero, con el renglón que suena siempre a la vista. En Bach, con las cuatro voces y la contralto por delante.
// fondo: cuánto se bajan además las otras tres (0.5, otros 6 decibelios). canta: con voces; si no, con el instrumento de las lecciones
async function suenaCon(toc, t, dib, rollo, hoja, { cambiada = null, luces = true, fondo = 0.5, alPulso = null, alNota = null, canta = !!t.voces } = {}) {
  const mira = luces && rollo ? new MutationObserver((l) => { for (const m of l) if (m.target.classList.contains('on')) { const sv = m.target.ownerSVGElement, falta = rollo.offsetHeight - (hoja.clientHeight - 24); if (falta > 0) { const y = clamp(sv.getBoundingClientRect().top - rollo.getBoundingClientRect().top, 0, falta); rollo.style.transform = `translateY(${-y}px)`; hoja.classList.toggle('sigue', falta - y > 6); } } }) : null;
  if (mira) mira.observe(dib, { subtree: true, attributes: true, attributeFilter: ['class'] });
  const suya = cambiada || notas(frasear(t.compases)), voces = t.voces ? t.voces.map((v, i) => (i === 1 ? suya : notas(v))) : suya;
  const ok = await toc.toca(voces, dib, { pulso: t.pulso, compas: t.compas, luces, vol: 0.62, alPulso, alNota, timbre: canta ? 'coro' : null, noms: t.voces ? CUERDAS : null, vols: t.voces ? CORO.map((v, i) => (i === 1 ? v : v * fondo)) : null });
  if (mira) mira.disconnect(); return ok;
}

// ---------- 2. La nota cambiada ----------
// La frase está escrita y la contralto la canta, pero una nota no es la que pone. Hay que decir cuál.
// a, b, n y k: como en TOCA · m: rondas con los nombres debajo · l: rondas en las que se ilumina cada nota al sonar · p y q: cuánto se separa la nota
// cambiada, de p a q grados · c: cuántas cambian · f: cuánto suena el coro, en centésimas (0, no suena; ver CORO)
export const CAMBIA = escalera({ a: 1, b: 1, n: 8, k: 0, m: 3, l: 3, p: 3, q: 4, c: 1, f: 0 }, `
  n m- n m-                       b=2,m- n p=2.5 n p=2                     b=3,n=13,q=3 n n a=2 l-                   b=4,n=16 n l- a=3 n
  b=5,l- p=1.5 n=20 p=1 q=2.5     k=2.5,q=2 k=3 c=1.3 c=1.6 c=1.8          k=3.5,c=2 k=3.7 k=4 q=1.7 q=1.5           k=4.5,f=36,c=1,p=2,q=3 q=2.5 f=39 p=1.5 p=1
  k=5.5,q=2,f=45 c=1.3 f=48 c=1.6 q=1.5        k=7.5,q=1,c=2,f=56 k=8 f=60 f=64 f=70`);
const RONDAS = 3;
function cambiaNotas(l, arm, de, a, cuantas) {
  const antes = (i) => (l[i - 1] && l[i - 1].barra ? l[i - 2] : l[i - 1]); // la ligadura puede venir del compás anterior
  const libres = l.map((n, i) => i).filter((i) => l[i].p && !l[i].une && !(antes(i) && antes(i).une) && dura(l[i]) >= 0.5).slice(1);
  for (let v = 0; v < 200; v++) {
    const quien = shuffle(libres).slice(0, cuantas).sort((p, q) => p - q); if (quien.some((i, k) => k && i - quien[k - 1] < 3)) continue;
    const out = l.slice(); let ok = true;
    for (const i of quien) {
      const k = puesto(l[i].p), opciones = []; for (let d = de; d <= a; d++) opciones.push(d, -d);
      const p = shuffle(opciones).map((d) => (k + d >= -5 && k + d <= 9 ? conArm(k + d, arm) : null)).find((q) => q && Math.abs(midi(q) - midi(l[i].p)) >= (a === 1 ? 1 : 2)); // medio tono, solo en el último nivel
      if (!p) { ok = false; break; } out[i] = { ...l[i], p };
    }
    if (ok) return { l: out, quien };
  }
  return cambiaNotas(l, arm, 1, a + 1, 1);
}
const cambiada = {
  id: 'cambiada', fam: 'razon', name: 'La nota cambiada', themed: false, sound: true, lee: true,
  como: ['Escucha a la contralto y sigue la partitura. En una nota se le escapa un gallo: no canta la que está escrita.', 'Toca esa nota en la partitura y pulsa «Enviar». La primera siempre está bien.', 'Escúchala las veces que quieras y párala con «Pausa». Si no aciertas a la primera, tienes otro intento.'],
  nivel(lv) { const { n, k, m, l, p, q, c, f } = peldano(lv, CAMBIA), en = (x) => (x === 3 ? '' : ` en ${x === 2 ? 'dos rondas' : 'una ronda'}`); return [k ? `frases de contralto, de Bach, de dificultad ${String(k).replace('.', ',')} de 8` : `melodías conocidas, de hasta ${n} notas`, c === 1 ? 'una nota cambiada' : c === 2 ? 'dos notas cambiadas' : `una nota cambiada o, ${Math.round((c - 1) * 100)} de cada 100 veces, dos`, `canta ${p === q ? 'la de al lado' : `a ${String(Math.round((p + q) * 50) / 100).replace('.', ',')} notas de la escrita, de media`}`, ...(m ? [`con nombres${en(m)}`] : []), l ? `cada nota se ilumina al sonar${en(l)}` : 'sin luces', ...(f ? [`con el coro de fondo, al ${f} %`] : [])]; },
  gen({ lv }) {
    const { a, b, n: max, k, m, l: luces, p, q, c: cambian, f } = peldano(lv, CAMBIA), coro = f / 100, rondas = [];
    while (rondas.length < RONDAS) {
      const t = k ? deBach(azar(k)) : comienzo([a, b], max); if (!coro) t.voces = null;
      if (rondas.some((r) => r.t.id === t.id && t.id !== 'bach')) continue; // tres melodías distintas
      const de = azar(p), c = cambiaNotas(notas(frasear(t.compases)), t.arm, de, Math.max(de, azar(q)), azar(cambian)); rondas.push({ t, ...c, nombres: rondas.length < m, luces: rondas.length < luces });
    }
    return { rondas, coro };
  },
  mount(el, s, done) {
    const toc = tocador(h('i')), dots = h('div', { class: 'le-rondas', html: s.rondas.map(() => gallo('sin')).join('') }), dice = h('div', { class: 'mu-status le-dice' }), rollo = h('div', { class: 'le-rollo' }), hoja = h('div', { class: 'le-hoja le-toque' }, rollo), pie = h('div', { class: 'le-pie' }), sale = h('div', { class: 'le-sale' });
    // Los que cantan, asomados por detrás de la partitura. Sin coro, la contralto sola
    const quienes = s.coro ? [0, 1, 2, 3] : [1], coro = h('div', { class: 'le-coro' + (s.coro ? ' cuatro' : ''), html: quienes.map((v) => cantante(v, v === 1)).join('') }), suelto = h('div', { class: 'le-suelto' }), escenario = h('div', { class: 'le-escenario' }, dots, suelto, coro, h('div', { class: 'le-manos', html: manos }));
    const cantan = [...coro.children]; let calla = [], ultima = 0;
    // Abre la boca quien canta. El gallo solo canta cuando ya se ha descubierto
    const alNota = (v, i, seg) => {
      const c = cantan[v]; clearTimeout(calla[v]); c.classList.add('canta'); calla[v] = setTimeout(() => c.classList.remove('canta'), Math.max(130, seg * 1000 - 90));
      if (c.classList.contains('suya')) { if (performance.now() - ultima > 420) { ultima = performance.now(); const q = c.getBoundingClientRect(); noteUp({ left: q.right - 16, top: q.top + 8, width: 10, height: 10 }, 'var(--green)'); } const g = !abierta && dib.classList.contains('oye-cambio') && R.quien.includes(i) && suelto.firstChild; if (g) { g.classList.remove('grita'); void g.getBoundingClientRect(); g.classList.add('grita'); c.classList.add('susto'); setTimeout(() => c.classList.remove('susto'), 700); } }
    };
    const callan = (suena) => { if (!suena) { calla.forEach(clearTimeout); cantan.forEach((c) => c.classList.remove('canta')); } };
    el.append(h('div', { class: 'mu-game le-cambia' }, dice, escenario, hoja, sale, pie));
    let r = -1, puntos = 0, aLaPrimera = 0, R, dib, elegidas, intentos, abierta = false, enviar;
    const nota = (i) => dib.querySelector(`.pt-n[data-i="${i}"]`);
    const manda = (cambiada, luces) => suenaCon(toc, R.t, dib, rollo, hoja, { cambiada: cambiada ? R.l : null, luces, fondo: s.coro || 1, alNota, canta: true });
    const man = mando(toc, callan), oir = gbtn('Escuchar', escucha, 'ghost', 'escuchar');
    function escucha() { return man.suena(oir, () => manda(true, R.luces)); }
    function pinta() {
      dib.querySelectorAll('.le-halo').forEach((x) => x.remove());
      for (const i of elegidas) { const n = nota(i), m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(n.querySelector('.pt-c').getAttribute('transform')); const o = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'); o.setAttribute('class', 'le-halo'); o.setAttribute('cx', +m[1] + 5.9); o.setAttribute('cy', m[2]); o.setAttribute('rx', 12); o.setAttribute('ry', 11); n.prepend(o); }
      enviar.disabled = elegidas.length < R.quien.length;
    }
    function ronda() {
      rollo.style.paddingBottom = '';
      r++; R = s.rondas[r]; elegidas = []; intentos = 0; [...dots.children].forEach((d, i) => d.classList.toggle('on', i === r)); sale.replaceChildren(); suelto.replaceChildren();
      dib = dibuja(R.t, hoja, { nombres: R.nombres, toque: true }); if (R.t.voces) dib.querySelectorAll('.pt-n').forEach((n) => { n.dataset.v = 1; });
      rollo.replaceChildren(dib); rollo.style.transform = ''; abierta = true;
      const dos = R.quien.length > 1; dice.textContent = dos ? 'Hay dos notas que no canta como están escritas. Tócalas' : '¿Qué nota no canta como está escrita? Tócala';
      enviar = h('button', { class: 'btn main', type: 'button', disabled: true }, 'Enviar'); tap(enviar, responde);
      pie.replaceChildren(gbar(oir, man.boton, enviar));
      dib.addEventListener('click', (e) => {
        const z = e.target.closest('.pt-z'); if (!z || !abierta) return; const i = +z.dataset.i; if (!R.t.compases || !notas(frasear(R.t.compases))[i].p) return;
        let k = i; const l = notas(frasear(R.t.compases)); for (;;) { let a = k - 1; while (a >= 0 && l[a].barra) a--; if (a >= 0 && l[a].une) k = a; else break; } // de dos unidas, la primera
        if (nota(k).classList.contains('mal')) return;
        if (elegidas.includes(k)) elegidas = elegidas.filter((x) => x !== k); else { elegidas.push(k); if (elegidas.length > R.quien.length) elegidas.shift(); } pinta(); pop(nota(k), { to: 1.12 });
      });
      const suya = r; Promise.all([sleep(500), voces()]).then(() => { if (vivo(el) && r === suya && abierta) escucha(); });
    }
    // Las voces se bajan la primera vez: se las espera un poco y, si no llegan, canta el piano
    const voces = () => { const l = (R.t.voces || [frasear(R.t.compases)]).flatMap((v, i) => notas(v).filter((n) => n.p).map((n) => [R.t.voces ? ['soprano', 'contralto', 'tenor', 'bajo'][i] : 'contralto', midi(n.p)])); return Promise.race([V.carga('coro', [...l, ...R.quien.map((i) => ['contralto', midi(R.l[i].p)])]).catch(() => {}), sleep(5000)]); };
    async function responde() {
      if (!abierta) return; toc.para(); dib.querySelectorAll('.on').forEach((n) => n.classList.remove('on')); const bien = elegidas.filter((i) => R.quien.includes(i)), mal = elegidas.filter((i) => !R.quien.includes(i)); intentos++;
      if (mal.length && intentos < 2) {
        mal.forEach((i) => nota(i).classList.add('mal')); elegidas = bien; pinta(); wiggle(hoja, 4);
        dice.textContent = R.quien.length === 1 ? 'Esa la ha cantado bien. Escúchala otra vez y prueba con otra' : bien.length ? 'Una sí; la otra la ha cantado bien. Prueba otra vez' : 'Esas las ha cantado bien. Escúchala otra vez y prueba con otras'; return;
      }
      abierta = false; if (!mal.length && intentos === 1) aLaPrimera++; puntos += (bien.length / R.quien.length) * (intentos === 1 ? 1 : 0.6); elegidas = []; pinta();
      dib.classList.add('visto'); const l = notas(frasear(R.t.compases));
      dib.querySelectorAll('.mal').forEach((n) => n.classList.remove('mal'));
      for (const i of R.quien) { nota(i).classList.add('bien'); fantasma(i, R.l[i].p); const n = dib.querySelector(`.pt-nom[data-i="${i}"]`); if (n) n.classList.add('tapado'); }
      if (!mal.length) { dots.children[r].classList.remove('sin'); pop(dots.children[r], { to: 1.4 }); burst(nota(R.quien[0]), { n: 14 }); } else dots.children[r].classList.add('fue');
      suelto.innerHTML = gallo(); pop(suelto, { from: 0.3, ms: 380 });
      dice.textContent = mal.length ? (R.quien.length > 1 ? 'Los gallos estaban aquí' : 'El gallo estaba aquí') : pick(['¡Eso es!', R.quien.length > 1 ? '¡Has cazado los dos gallos!' : '¡Has cazado el gallo!', '¡Muy buen oído!']);
      sale.replaceChildren(h('p', { class: 'le-era' }, ...R.quien.flatMap((i, k) => [k ? h('br') : null, R.quien.length > 1 ? `Compás ${1 + l.slice(0, i).filter((n) => n.barra).length - (eventos(l).barras[1] < largoDe(R.t.compas) - 1e-6 ? 1 : 0) || 1}: pone ` : 'Pone ', h('b', { class: 'v' }, 'un ' + nombre(l[i].p)), ' y ha cantado ', h('b', { class: 'd' }, 'un ' + nombre(R.l[i].p)), '.'])), h('p', { class: 'le-tit' }, R.t.titulo));
      const queda = r < s.rondas.length - 1, sig = h('button', { class: 'btn main', type: 'button' }, queda ? 'Siguiente' : 'Ver resultado');
      tap(sig, () => { toc.para(); if (queda) ronda(); else done({ score: puntos / s.rondas.length, text: aLaPrimera === s.rondas.length ? 'Has cazado todos los gallos a la primera.' : aLaPrimera ? `A la primera, ${aLaPrimera} de ${s.rondas.length}.` : 'Esta vez se te han escapado los gallos a la primera. Cada vez se oyen mejor.' }); });
      const visto = async (c) => { dib.classList.toggle('oye-cambio', c); await man.suena(c ? bCan : bEsc, () => manda(c, true)); if (!bCan.classList.contains('oyendo')) dib.classList.remove('oye-cambio'); };
      const bEsc = gbtn('Lo escrito', () => visto(false), 'ghost', 'escuchar'), bCan = gbtn('Lo cantado', () => visto(true), 'ghost', 'escuchar');
      pie.replaceChildren(gbar(bEsc, bCan, man.boton, sig));
      sleep(350).then(() => { if (vivo(el) && dib.classList.contains('visto')) visto(false); });
    }
    // La nota que ha cantado, dibujada en dorado encima de la escrita
    function fantasma(i, p) {
      const n = nota(i), c = n.querySelector('.pt-c'), m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(c.getAttribute('transform')), l = notas(frasear(R.t.compases))[i], X = +m[1], y0 = +m[2] + puesto(l.p) * 5, k = puesto(p), Y = (q) => y0 - q * 5; let s2 = '';
      for (let a = -2; a >= k; a -= 2) s2 += `<path class="pt-a" d="M${X - 4} ${Y(a)}h20"/>`; for (let a = 10; a <= k; a += 2) s2 += `<path class="pt-a" d="M${X - 4} ${Y(a)}h20"/>`;
      const G = document.createElementNS('http://www.w3.org/2000/svg', 'g'); G.setAttribute('class', 'le-fan'); G.innerHTML = s2 + g(CABEZA[l.f], X, Y(k), 'pt-c'); n.parentNode.insertBefore(G, n.nextSibling);
      // Si la dorada queda más abajo que todo lo demás, se le hace sitio
      const falta = G.getBoundingClientRect().bottom + 9 - rollo.getBoundingClientRect().bottom; if (falta > 0) rollo.style.paddingBottom = `${(parseFloat(rollo.style.paddingBottom) || 0) + falta}px`;
    }
    this.fin = () => { toc.fin(); man.fin(); };
    ronda();
  },
};

// ---------- 3. Partitura revuelta ----------
// Suena una melodía y sus compases están sueltos sobre la mesa: hay que ponerlos en su orden, como un puzle.
// a y b: la dificultad de la melodía, de a a b · n: compases · f: los primeros que ya están puestos · s: compases que sobran · i: de los que
// sobran, cuántos se parecen a los buenos · u: cuántos suenan al tocarlos (9, todos) · e: veces que se puede volver a oír la melodía (9, las que se quiera)
export const REVUELTA = escalera({ a: 1, b: 1, n: 4, f: 2, s: 0, i: 0, u: 9, e: 9 }, `
  f- f- u=3 u=2                   u=1 b=2,s=1,u=9 i=1 u=4 u=3              u=2 u=1 b=3,s=2,u=9 i=2 u=5               u=4 u=3 b=4 a=2 u=2
  u=1 u=0 b=5,a=3,n=6,f=1,s=1,i=1 s=1.5 s=2         i=1.5 i=2 f=0,s=1,i=0 i=.5 i=1          a=4 s=1.5 b=6 s=2 i=1.5          i=2 e=8 e=7 e=6 e=5
  s=2.5,e=8 e=7 s=3 i=2.5 i=3     e=6 e=5 a=5 e=4 e=3`);
const MUDA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>';
const distintos = (l) => new Set(l).size;
function trozoDe([d1, d2], n) {
  const ops = [];
  for (const m of CONOCIDAS) if (m.dif >= d1 && m.dif <= d2 && !m.ana) for (const a of m.frases) { const z = a + n; if (z <= m.c.length && (m.frases.includes(z) || z === m.c.length) && distintos(m.c.slice(a, z)) >= n - 1) ops.push([m, a, z]); }
  const m = elige([...new Set(ops.map((o) => o[0]))]), [, a, z] = pick(ops.filter((o) => o[0] === m)); return deConocida(m, a, z);
}
// Un compás casi igual, con una nota movida
function parecido(c, arm) { const l = notas(c), r = cambiaNotas([{ p: 'C4', f: 'q' }, ...l], arm, 1, 3, 1).l.slice(1); return r.map((n) => (n.r ? `r:${n.r}` : n.p + (n.f === 'q' ? '' : ':' + n.f))).join(' '); }
const revuelta = {
  id: 'revuelta', fam: 'razon', name: 'Partitura revuelta', themed: false, long: true, sound: true, lee: true,
  como: ['Cada vagón lleva un compás. Escucha la melodía y busca cuál suena primero, cuál después… Fíjate en si las notas suben o bajan.', 'Toca un vagón suelto para engancharlo en el primer hueco, o arrástralo a su sitio. Si lo tocas ya puesto, se suelta.', 'Con «Escuchar» suena la melodía de verdad, y con «La mía», cómo la llevas tú. Con «Pausa» la paras y la sigues.'],
  nivel(lv) { const { n, f, s, i, u, e } = peldano(lv, REVUELTA), N = ['', 'uno', 'dos', 'tres']; return [`${n} compases`, ...(f ? [f > 1 ? 'los dos primeros ya están puestos' : 'el primero ya está puesto'] : []), ...(s ? [`${s === 1 ? 'sobra uno' : s % 1 ? `sobran ${N[Math.floor(s)]} o ${N[Math.ceil(s)]}` : `sobran ${N[s]}`}${i >= s ? ', muy parecido' + (s > 1 ? 's' : '') : i ? ', alguno muy parecido' : ''}`] : []), u > 8 ? 'al tocar un compás, suena' : u ? `solo ${u === 1 ? 'uno suena' : `${u} suenan`} al tocarlo${u === 1 ? '' : 's'}` : 'los compases no suenan al tocarlos', ...(e < 9 ? [`se puede volver a oír ${e} veces`] : [])]; },
  gen({ lv }) {
    const E = peldano(lv, REVUELTA), { n, f: fija } = E, sobran = azar(E.s), iguales = Math.min(sobran, azar(E.i)), t = trozoDe([E.a, E.b], n), quedan = [];
    const otros = shuffle([...new Set(t.todos)].filter((c) => !t.compases.includes(c)));
    for (let v = 0; quedan.length < sobran && v < 60; v++) { const c = quedan.length >= iguales && otros.length ? otros.pop() : parecido(pick(t.compases), t.arm); if (!t.compases.includes(c) && !quedan.includes(c)) quedan.push(c); }
    const fichas = shuffle([...t.compases.slice(fija), ...quedan]); return { t, fija, suenan: new Set(sample(fichas.map((_, i) => i), Math.min(E.u, fichas.length))), oir: E.e, fichas };
  },
  mount(el, s, done) {
    const t = s.t, N = t.compases.length, toc = tocador(h('i')), dice = h('div', { class: 'mu-status le-dice' }, 'Escucha la melodía…'), anden = h('div', { class: 'le-anden', html: locomotora() }, dice), huecos = h('div', { class: 'le-huecos' }), mesa = h('div', { class: 'le-mesa' }), pie = h('div', { class: 'le-pie' });
    const juego = h('div', { class: 'mu-game le-revuelta' }, anden, huecos, h('div', { class: 'le-rot' }, 'Vagones sueltos'), mesa, pie);
    el.append(juego);
    // Todos los compases, a la misma escala y con las líneas a la misma altura
    const todos = [...new Set([...t.compases, ...s.fichas])], alturas = todos.flatMap((c) => notas(c).filter((n) => n.p).map((n) => puesto(n.p))), op = { arm: t.arm, compas: t.compas, sinclave: true, sinarm: true, cierre: false };
    const largo = (c, w) => { const f = partitura({ n: c, ...op, compas: null, ancho: w, lleno: true }); return f.lineas[0]; }, W = Math.max(118, ...todos.map((c) => largo(c, 90).ancho));
    const arr = Math.max(8, ...alturas.map((k) => (k < 4 ? k + 7.4 : k + 1.4))) * 5 + 3, aba = Math.max(4, ...alturas.map((k) => (k >= 4 ? 7.4 - k : 1.4 - k) * 5)) + 3;
    const dibujo = (c) => { const f = partitura({ n: c, ...op, compas: null, ancho: W, lleno: true }), v = f.lineas[0], y0 = v.pents[0].y0; v.setAttribute('viewBox', `4 ${(y0 - arr).toFixed(1)} ${(v.ancho - 4).toFixed(1)} ${(arr + aba).toFixed(1)}`); v.setAttribute('preserveAspectRatio', 'xMidYMid meet'); v.style.width = ''; v.y0 = y0; return v; };
    const colores = shuffle(COLOR_VAGON); // sin relación con el orden: el color no da pistas
    const ficha = (c, fija) => { const color = colores.pop(), b = h('button', { class: 'le-ficha' + (fija ? ' fija' : ''), type: 'button', style: { '--v': color }, 'aria-label': 'Compás: ' + notas(c).map((n) => (n.p ? nombre(n.p) : 'silencio')).join(', ') }, dibujo(c)); b.c = c; b.color = color; return b; };
    const H = Array.from({ length: N }, (_, i) => h('div', { class: 'le-hueco' }, h('i', {}, String(i + 1)))), M = s.fichas.map(() => h('div', { class: 'le-sitio' }));
    huecos.append(...H); mesa.append(...M); const F = s.fichas.map((c, i) => { const f = ficha(c); if (s.suenan.size && !s.suenan.has(i)) f.append(h('i', { class: 'le-muda', 'aria-label': 'No suena al tocarlo', html: MUDA })); f.casa = M[i]; M[i].append(f); return f; }); for (let i = 0; i < s.fija; i++) H[i].append(ficha(t.compases[i], true));
    const en = (x) => x.querySelector('.le-ficha'), orden = [];
    let abierta = false, intentos = 0;
    const enviar = h('button', { class: 'btn main', type: 'button', disabled: true }, 'Enviar');
    const man = mando(toc, (si) => juego.classList.toggle('sonando', si)), bMia = gbtn('La mía', oyeMia, 'ghost', 'escuchar'), bOye = gbtn('Escuchar', () => { if (quedan < 1) return; if (s.oir < 9) { quedan--; cuantasQuedan(); } oye(); }, 'ghost', 'escuchar');
    let quedan = s.oir; const cuantasQuedan = () => { if (s.oir < 9) { setLab(bOye, `Escuchar (${quedan})`); bOye.disabled = !quedan; } }; cuantasQuedan();
    pie.append(gbar(borrar(() => { const f = orden.filter((x) => !x.fija).pop(); if (abierta && f) vuelve([f]); }, () => abierta && vuelve(orden.filter((x) => !x.fija))), bOye, bMia, man.boton, enviar));
    const mira = () => { enviar.disabled = !H.every(en); bMia.disabled = !H.some(en); }; mira();
    // Los que quepan por fila para que los compases salgan lo más grandes posible en esta pantalla: se prueba y se mide
    if (N > 4) juego.classList.add('seis'); const cols = (c) => { for (const [k, v] of [['--col', c], ['--a', Math.ceil(N / c)], ['--b', Math.ceil(s.fichas.length / c)]]) juego.style.setProperty(k, v); };
    // Y sin más aire arriba y abajo que el que ocupa la tinta
    const vs = [...juego.querySelectorAll('.le-ficha>svg')], bs = vs.map((v) => { const b = v.getBBox(); return [v.y0 - b.y, b.y + b.height - v.y0]; }), sube = Math.min(arr, Math.max(...bs.map((b) => b[0])) + 2), baja = Math.min(aba, Math.max(...bs.map((b) => b[1])) + 2);
    vs.forEach((v) => v.setAttribute('viewBox', `4 ${(v.y0 - sube).toFixed(1)} ${v.viewBox.baseVal.width} ${(sube + baja).toFixed(1)}`));
    const mide = (c) => { cols(c); const r = F[0].querySelector('svg').getBoundingClientRect(); return Math.min(r.width / W, r.height / (sube + baja)) * (N % c ? 0.75 : 1); }; // mejor sin huecos sueltos en la última fila
    cols((el.clientWidth >= 600 ? [4, 3, 2] : [2, 3]).map((c) => [mide(c), c]).reduce((a, x) => (x[0] > a[0] * 1.04 ? x : a))[1]);
    const mueve = (fs, fn) => { flip(fs, fn, { ms: 260 }); mira(); };
    function vuelve(fs) { fs = [...fs]; mueve(fs, () => fs.forEach((f) => { f.casa.append(f); f.classList.remove('bien'); const i = orden.indexOf(f); if (i >= 0) orden.splice(i, 1); })); }
    function pon(f, hu) {
      const otra = en(hu), de = f.parentElement; if (otra === f) return; if (otra && (otra.fija || otra.classList.contains('fija'))) return;
      mueve([f, otra].filter(Boolean), () => { if (otra) { if (de.classList.contains('le-hueco')) de.append(otra); else { otra.casa.append(otra); orden.splice(orden.indexOf(otra), 1); } } hu.append(f); if (!orden.includes(f)) orden.push(f); });
      if (H.every(en)) dice.textContent = '¿Está ya el tren en su orden? Pulsa «Enviar»';
    }
    const suelta = (f) => { if (s.suenan.has(F.indexOf(f))) { quita(); toc.toca(notas(f.c), null, { pulso: t.pulso, compas: t.compas, vol: 0.6 }); } };
    // Un toque lo pone o lo quita; si se mueve el dedo, se arrastra
    F.forEach((f) => {
      let d = null, movido = false;
      f.addEventListener('pointerdown', (e) => { if (!abierta || f.fija || e.button > 0) return; d = { x: e.clientX, y: e.clientY, r: f.getBoundingClientRect() }; movido = false; f.setPointerCapture(e.pointerId); });
      f.addEventListener('pointermove', (e) => { if (!d) return; const x = e.clientX - d.x, yy = e.clientY - d.y; if (!movido && Math.hypot(x, yy) < 8) return; if (!movido) { movido = true; f.classList.add('lleva'); } f.style.translate = `${x}px ${yy}px`; const hu = sobre(e); H.forEach((q) => q.classList.toggle('cae', q === hu)); });
      const acaba = (e, si) => { if (!d) return; const era = movido; d = null; f.classList.remove('lleva'); H.forEach((q) => q.classList.remove('cae')); if (!era) return; const hu = si ? sobre(e) : null; f.style.translate = ''; if (hu) { pon(f, hu); suelta(f); } else if (f.parentElement !== f.casa && si) vuelve([f]); };
      f.addEventListener('pointerup', (e) => acaba(e, true)); f.addEventListener('pointercancel', (e) => acaba(e, false));
      f.addEventListener('click', () => { if (movido) { movido = false; return; } if (!abierta || f.fija) return; if (f.parentElement === f.casa) { const hu = H.find((q) => !en(q)); if (hu) pon(f, hu); suelta(f); } else vuelve([f]); });
    });
    const sobre = (e) => H.find((q) => { const r = q.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
    let vuelta = 0; const quita = () => { vuelta++; juego.querySelectorAll('.suena').forEach((x) => x.classList.remove('suena')); };
    async function oye() { quita(); await man.suena(bOye, () => toc.toca(notas(frasear(t.compases)), null, { pulso: t.pulso, compas: t.compas, vol: 0.62 })); }
    // Lo que lleva puesto, con la ficha que suena marcada
    async function oyeMia() {
      quita(); const mio = vuelta, l = H.map(en).filter(Boolean); if (!l.length) return;
      await man.suena(bMia, () => toc.toca(notas(frasear(l.map((f) => f.c))), null, { pulso: t.pulso, compas: t.compas, vol: 0.62, alPulso: (q, k) => { if (mio === vuelta) l.forEach((f, i) => f.classList.toggle('suena', i === k)); } }));
      if (mio === vuelta) quita();
    }
    tap(enviar, () => {
      if (!abierta) return; toc.para(); quita(); intentos++;
      const bien = H.map((q, i) => en(q).c === t.compases[i]), n = bien.filter(Boolean).length;
      if (n === N) { acaba(); return; }
      const mal = []; H.forEach((q, i) => { const f = en(q); if (f.classList.contains('fija')) return; if (bien[i]) { f.classList.add('bien'); f.fija = true; } else { mal.push(f); wiggle(f); } });
      dice.textContent = n - s.fija > 0 ? 'Los que tienen ✓ ya están en su sitio' : 'Ninguno está todavía en su sitio';
      abierta = false; sleep(650).then(() => { if (!vivo(el)) return; vuelve(mal); abierta = true; });
    });
    async function acaba() {
      abierta = false; pie.querySelectorAll('button').forEach((b) => { b.disabled = true; }); H.forEach((q) => en(q).classList.add('bien')); wave(H.map(en)); await sleep(650); if (!vivo(el)) return;
      // La partitura, ya ordenada, en el pentagrama
      const rollo = h('div', { class: 'le-rollo' }), hoja = h('div', { class: 'le-hoja' }, rollo), que = h('div', { class: 'le-que ya' }, h('b', {}, t.nom)), viaje = h('div', { class: 'le-lamina', html: trenEnMarcha(H.map((q) => en(q).color)) });
      juego.classList.add('sale'); juego.replaceChildren(que, hoja, dice, viaje, h('div', { class: 'le-pie' }, gbar(man.boton)));
      const dib = dibuja(t, hoja); rollo.append(dib); pop(hoja, { from: 0.94 }); burst(que, { n: 18, spread: 110 }); dice.textContent = 'El tren ya puede salir. Escúchala entera';
      const vagones = viaje.querySelectorAll('.tr-vagon[data-i]'), alPulso = (q, k) => { vagones.forEach((v, i) => v.classList.toggle('va', i === k)); };
      const ok = await man.suena(man.boton, () => suenaCon(toc, t, dib, rollo, hoja, { alPulso })); if (!ok || !vivo(el)) return;
      done({ score: tier(intentos, [1, 0.8, 0.65, 0.5, 0.4]), text: `Has ordenado ${N} compases ${intentos === 1 ? 'a la primera' : `en ${intentos} intentos`}.<br><br>Era ${esc(t.titulo)}. ${esc(t.info)}` });
    }
    this.fin = () => { toc.fin(); man.fin(); };
    sleep(500).then(async () => { if (!vivo(el)) return; await oye(); if (vivo(el) && !abierta && !intentos) empieza(); });
    const empieza = () => { if (abierta) return; abierta = true; dice.textContent = s.fija ? 'Engancha los otros vagones en su orden' : 'Engancha los vagones en su orden'; };
    sleep(900).then(() => vivo(el) && empieza()); // no hace falta esperar a que acabe de sonar
  },
};

export default [toca, cambiada, revuelta];
