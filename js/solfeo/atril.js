// El atril: una partitura que suena y se sigue nota a nota, con la voz propia destacada. Sirve para las obras que trae la app
// y para las que se añaden (pantalla.js le pasa la partitura ya leída).
import { h, tap, iconBtn, openSheet, hideSheet, toast, ICON } from '../ui.js';
import { pide } from './taller.js';
import { normaliza, vista, musica, seToca, pulso, NOMBRES } from './obra.js';
import { lo, pon } from './almacen.js';
import { eligeInstrumento, SIN_RED } from './instrumentos.js';
import * as V from './voces.js';
import { siNoAnda, SIN_SONIDO } from '../sonido.js';

const dib = (d, r = 2.1) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${r}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  toca: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.4-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z"/></svg>',
  para: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.4" height="14" rx="1.3"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.3"/></svg>',
  principio: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5.4" width="2.8" height="13.2" rx="1.2"/><path d="M19 6.3v11.4a.8.8 0 0 1-1.2.7l-8.3-5.7a.8.8 0 0 1 0-1.4l8.3-5.7a.8.8 0 0 1 1.2.7z"/></svg>',
  repite: dib('<path d="M4.5 11V9.5a3.5 3.5 0 0 1 3.5-3.5h10.5M15.8 3l3 3-3 3M19.5 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5.5M8.2 21l-3-3 3-3"/>'),
  nota: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 4.2c0-.6.6-1 1.1-.8l5.6 2c.5.2.8.6.8 1.1v2.3c0 .5-.5.9-1 .7L13 8v9.1a3.6 3 0 1 1-2-2.7z"/></svg>',
  mandos: dib('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  menos: dib('<path d="M6 12h12"/>', 2.6), mas: dib('<path d="M6 12h12M12 6v12"/>', 2.6),
};
const NOTAS = ['do', 'do♯', 're', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'si♭', 'si'];
// Cómo se oye. Cada voz tiene su volumen, de 0 a 100, en Opciones; estos cuatro lo ponen de una vez: [mi voz, las demás].
// En «Destacada» mandan los que haya puesto Nuria (st.vols), y si no ha tocado nada, estos
const MEZCLAS = { fuerte: ['Destacada', 100, 50], sola: ['Solo la mía', 100, 0], todas: ['Todas', 77, 77], sin: ['Sin la mía', 0, 79] };
const fuerza = (v) => 1.35 * (v / 100) ** 2; // la mitad del recorrido son 12 dB menos
const SITIO = { soprano: -0.4, mezzo: -0.2, contralto: 0, tenor: 0.25, bajo: 0.4, hombres: 0.3, piano: -0.1, otra: 0.15 };
let vez = 0;
// Las notas que una misma voz canta a la vez (cuando se divide) llevan ac: no se unen a la de antes
const acordes = (l) => { const u = {}; for (const n of l) { const k = n.v + ':' + n.a.toFixed(3); if (u[k]) u[k].ac = n.ac = true; else u[k] = n; } };

export function atril({ layout, appbar, volver, ficha, xml, huecos = [], dudas = [], sinDudas = null, quita = null }) {
  let st = lo(), vivo = true;
  const obra = normaliza(xml), clave = 'o' + (++vez);
  // Mi voz: la guardada para esta obra; si no, la de siempre
  let mia = ficha.voz != null && obra.voces[ficha.voz] ? ficha.voz : obra.voces.findIndex((v) => v.clase === st.voz);
  if (mia < 0) mia = Math.max(0, obra.voces.findIndex((v) => v.clase === 'mezzo')) || Math.min(1, obra.voces.length - 1);
  const penta = (i) => obra.voces.slice(0, i).reduce((a, v) => a + v.pentas, 1);
  const cantan = obra.voces.filter((v) => v.clase !== 'piano').length;

  // ---- Pantalla ----
  const sub = h('span', {}, '');
  const bar = appbar({ title: ficha.titulo, sub: ' ', back: volver, right: iconBtn(IC.mandos, 'Opciones', () => opciones()) });
  bar.querySelector('.bs').replaceChildren(sub);
  const w = layout({ bar, cls: 'fill atril' });
  const ver = h('div', { class: 'seg at-ver', role: 'group', 'aria-label': 'Qué se ve' }), bNom = h('button', { class: 'at-nom', type: 'button' }, 'do re mi');
  const bTodo = h('button', { type: 'button' }, 'Partitura'), bSolo = h('button', { type: 'button' }, 'Solo mi línea');
  ver.append(bTodo, bSolo);
  const pau = h('div', { class: 'at-pau', tabindex: '0', role: 'region', 'aria-label': 'Partitura' }), hojas = h('div', { class: 'at-hojas' }), cuenta = h('div', { class: 'at-cuenta', hidden: true, 'aria-hidden': 'true' });
  const carga = h('div', { class: 'at-carga' }, h('i'), h('span', {}, 'Preparando la partitura…'));
  pau.append(hojas, carga);
  const mez = h('div', { class: 'at-mez', role: 'group', 'aria-label': 'Qué voces suenan' });
  const bm = Object.entries(MEZCLAS).map(([k, [t]]) => { const b = h('button', { type: 'button' }, t); tap(b, () => { st = pon({ mezcla: k }); propias = null; pinta(); niveles(); }, 60); mez.append(b); return [k, b]; });
  const bPlay = h('button', { class: 'at-play', type: 'button', 'aria-label': 'Escuchar', html: IC.toca });
  const bIni = h('button', { class: 'at-ini', type: 'button', 'aria-label': 'Volver al inicio de la partitura', title: 'Volver al inicio', html: IC.principio });
  const bRep = h('button', { class: 'at-bt', type: 'button', html: IC.repite + '<span>Repetir</span>' }), bNota = h('button', { class: 'at-bt', type: 'button', html: IC.nota + '<span>Mi nota</span>' });
  const velo = h('b', { 'aria-live': 'polite' }), menos = h('button', { type: 'button', 'aria-label': 'Más despacio', html: IC.menos }), mas = h('button', { type: 'button', 'aria-label': 'Más deprisa', html: IC.mas });
  const dice = h('p', { class: 'at-dice', 'aria-live': 'polite', hidden: true });
  const mandos = h('div', { class: 'at-mandos' }, dice, mez, h('div', { class: 'at-fila' }, h('div', { class: 'at-vel' }, menos, h('span', {}, velo, h('small', {}, 'velocidad')), mas), h('div', { class: 'at-centro' }, bIni, bPlay), h('div', { class: 'at-dos' }, bNota, bRep)));
  w.append(h('div', { class: 'at-arriba' }, ver, bNom), h('div', { class: 'at-marco' }, pau, cuenta), mandos);
  let aviso = null;
  if (huecos.length || dudas.length) avisa();

  // Lo que no se ha leído (en rojo) y lo que conviene comparar con el papel (en un recuadro), con un botón que va pasando por ello
  function avisa() {
    const n = new Set(huecos).size, k = dudas.length, N = obra.compases.length, van = [...new Set([...huecos, ...dudas])].sort((a, b) => a - b).filter((c, i, l) => c !== l[i - 1] + 1);
    const t = n > N * 0.25 ? `Ojo: en ${n} de los ${N} compases hay algo que no he sabido leer, y ahí suena un silencio. Fíate más del papel.`
      : !k ? (n === 1 ? 'Hay un compás que no he sabido leer entero, marcado en rojo: ahí puede sonar un silencio.' : `Hay ${n} compases que no he sabido leer enteros, marcados en rojo: ahí puede sonar un silencio.`)
      : !n ? (k === 1 ? 'En un compás tengo dudas. Va en un recuadro: compáralo con el papel.' : `En ${k} compases tengo dudas. Van en un recuadro: compáralos con el papel.`)
      : `Hay compases que no he sabido leer enteros (${n}, en rojo) y otros en los que tengo dudas (${k}, en un recuadro). Compáralos con el papel.`;
    let i = -1; const b = tap(h('button', { class: 'at-verlos', type: 'button' }, van.length > 1 ? 'Verlos' : 'Verlo'), () => { i = (i + 1) % van.length; if (ensenya(van[i] - 1) && van.length > 1) b.textContent = 'Siguiente'; }, 150);
    aviso = h('div', { class: 'at-aviso' + (n ? '' : ' duda') }, h('span', {}, t), b, iconBtn(ICON.close, 'Cerrar aviso', () => aviso.remove())); w.prepend(aviso);
  }
  // Pone a la vista un compás, sin tocarlo
  function ensenya(c) {
    const e = hojas.querySelector(`.at-ren[data-p="${donde[c]}"]`); if (!e) return false;
    tocado = Date.now(); const lleva = () => { const R = pau.getBoundingClientRect(), r = e.getBoundingClientRect(); pau.scrollTo({ top: pau.scrollTop + r.top - R.top - Math.max(6, (R.height - r.height) / 3) }); };
    lleva(); let k = 3; const otra = () => { if (!vivo || !k--) return; lleva(); requestAnimationFrame(otra); }; requestAnimationFrame(otra); // los renglones lejanos no tienen su alto hasta que asoman
    const f = compasEl(c) && compasEl(c).querySelector('.at-fondo'); if (f) { f.classList.remove('late'); void f.getBBox(); f.classList.add('late'); }
    return true;
  }
  function pinta() {
    sub.textContent = `${obra.voces[mia].nombre} · ${cantan} ${cantan === 1 ? 'voz' : 'voces'}`;
    bTodo.setAttribute('aria-pressed', String(!st.solo)); bSolo.setAttribute('aria-pressed', String(!!st.solo)); bNom.setAttribute('aria-pressed', String(!!st.nombres));
    bm.forEach(([k, b]) => b.setAttribute('aria-pressed', String(!propias && st.mezcla === k)));
    velo.textContent = st.vel + ' %'; menos.disabled = st.vel <= 40; mas.disabled = st.vel >= 120;
    bRep.setAttribute('aria-pressed', String(!!trozo || eligiendo > 0));
    bPlay.innerHTML = suena ? IC.para : IC.toca; bPlay.setAttribute('aria-label', suena ? 'Parar' : 'Escuchar'); bPlay.classList.toggle('on', suena);
    ver.hidden = obra.voces.length < 2;
  }

  // ---- Dibujo ----
  let puesta = 0, donde = [], mus = null, dt = 0.7, esperando = false;
  const escala = () => { const a = pau.clientWidth; return Math.round((st.solo || obra.voces.length < 2 ? (a > 700 ? 62 : 50) : (a > 700 ? 44 : 35)) * [0.84, 1, 1.22, 1.45][st.talla]); };
  let ancho0 = 0;
  async function dibuja() {
    const yo = ++puesta, k = `${clave}-${yo}`; ancho0 = pau.clientWidth; carga.hidden = false; hojas.classList.add('va');
    try {
      const r = await pide('pon', { clave: k, xml: vista(obra.xml, { sola: st.solo && obra.voces.length > 1 ? mia : null, nombres: st.nombres ? mia : null }), ancho: Math.max(280, pau.clientWidth - 20), escala: escala(), compases: obra.compases.length });
      if (!vivo || yo !== puesta) return;
      donde = r.donde;
      if (!mus) { const t = await pide('tiempos'); if (!vivo) return; mus = musica(t, obra.tempo, obra.atadas); acordes(mus.notas); dt = pulso(t.mapa, obra.tempo); if (esperando) { esperando = false; bPlay.classList.remove('espera'); toca(); } }
      const de = Math.min(...donde), l = [];
      for (let p = de; p <= r.paginas; p++) l.push(h('div', { class: 'at-ren', 'data-p': String(p) }));
      let puestas = 0;
      for (const e of l) {
        const s = await pide('pagina', { clave: k, n: +e.dataset.p }); if (!vivo || yo !== puesta) return;
        e.innerHTML = s || ''; const v = e.querySelector('svg'); if (v) { v.removeAttribute('width'); v.removeAttribute('height'); v.setAttribute('aria-hidden', 'true'); }
        const quien = st.solo && obra.voces.length > 1 ? 1 : penta(mia);
        e.querySelectorAll('g.staff').forEach((x) => { const n = +x.dataset.n; if (n >= quien && n < quien + (st.solo ? 1 : obra.voces[mia].pentas)) x.classList.add('mia'); });
        if (++puestas === 1) { hojas.replaceChildren(e); hojas.classList.remove('va'); carga.hidden = true; pau.scrollTop = 0; } else hojas.append(e);
        marcaEn(e);
      }
      if (puestas && (suena || pos > 0)) sigue(true);
    } catch (e) { if (vivo && yo === puesta) falla(e); }
  }
  function falla(e) {
    console.warn('atril', e); esperando = false; bPlay.classList.remove('espera'); carga.hidden = false; hojas.replaceChildren();
    const red = e.message === 'red' || /fetch|network/i.test(e.message);
    carga.replaceChildren(h('span', {}, red ? 'La primera vez hace falta conexión, para descargar lo que dibuja las partituras. Después funciona sin ella.' : 'Esta partitura no se ha podido dibujar.'), red ? tap(h('button', { class: 'btn small', type: 'button' }, 'Probar otra vez'), () => { carga.replaceChildren(h('i'), h('span', {}, 'Preparando la partitura…')); dibuja(); }) : '');
  }
  const compasEl = (i) => document.getElementById('c' + i);
  const cajaDe = (i) => { const c = compasEl(i); if (!c) return null; const s = [...c.querySelectorAll('g.staff')].map((x) => x.getBoundingClientRect()); if (!s.length) return null; return { x: Math.min(...s.map((r) => r.left)), y: Math.min(...s.map((r) => r.top)), X: Math.max(...s.map((r) => r.right)), Y: Math.max(...s.map((r) => r.bottom)) }; };
  // El trozo que se repite y los compases que no se han leído, con un fondo suave
  function marcaEn(caja) {
    caja.querySelectorAll('.at-fondo').forEach((x) => x.remove());
    for (const c of caja.querySelectorAll('g.measure')) {
      const i = +c.id.slice(1), t = trozo && i >= trozo[0] && i <= trozo[1], u = eligiendo === 2 && i === primero, m = huecos.includes(i + 1), q = dudas.includes(i + 1);
      if (!t && !u && !m && !q) continue;
      const lin = [...c.querySelectorAll('g.staff>path')].map((x) => x.getBBox()).filter((b) => b.width > 0); if (!lin.length) continue; // las cinco líneas de cada pentagrama
      const y = Math.min(...lin.map((b) => b.y)), Y = Math.max(...lin.map((b) => b.y)), r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), al = 400;
      r.setAttribute('x', lin[0].x); r.setAttribute('width', lin[0].width); r.setAttribute('y', y - al); r.setAttribute('height', Y - y + al * 2);
      r.setAttribute('class', 'at-fondo' + (t || u ? '' : m ? ' mal' : ' duda')); c.prepend(r);
    }
  }
  const marca = () => hojas.querySelectorAll('.at-ren').forEach(marcaEn);

  // ---- Sonido ----
  let suena = false, pos = 0, ref = 0, hecho = 0, salida = 0, largas = [], reloj = 0, raf = 0, encend = new Set(), listo = '', trozo = null, eligiendo = 0, primero = 0, propias = null, vela = null, contando = 0;
  let gan = null;
  // El volumen de una voz: el que se está moviendo, el guardado (por su nombre o, en otra obra, por su cuerda) o el de la mezcla
  const nivel = (i) => {
    if (propias) return propias[i];
    const v = obra.voces[i], yo = i === mia, t = { fuerte: st.vols, mano: st.mano }[st.mezcla], g = t && (yo ? t.mia : t[v.nombre] ?? t['c:' + v.clase]);
    if (g != null) return g; const [, a, b] = MEZCLAS[st.mezcla] || MEZCLAS.fuerte; return yo ? a : Math.round(b * (v.clase === 'piano' ? 0.775 : 1));
  };
  // Lo movido se recuerda, también para las demás obras. Si mi voz queda por encima, es lo que pone «Destacada»; si no, va aparte
  function guardaNiveles() {
    if (!propias) return; const x = {}; obra.voces.forEach((v, i) => { if (i === mia) x.mia = propias[i]; else x[v.nombre] = x['c:' + v.clase] = propias[i]; });
    const gana = propias.every((n, i) => i === mia || n < propias[mia]);
    st = pon(gana ? { mezcla: 'fuerte', vols: { ...st.vols, ...x } } : { mezcla: 'mano', mano: { ...st.mano, ...x } }); propias = null; pinta();
  }
  function niveles() { if (!gan) return; const t = V.now(); gan.forEach((g, i) => g.gain.setTargetAtTime(fuerza(nivel(i)) * 0.62, t, 0.04)); }
  function monta() {
    const ac = V.begin(); if (gan) return ac;
    gan = obra.voces.map((v) => { const g = ac.createGain(); g.gain.value = 0; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = SITIO[v.clase] || 0; g.connect(p); p.connect(V.mezcla()); } else g.connect(V.mezcla()); return g; });
    gan.forEach((g, i) => { g.gain.value = fuerza(nivel(i)) * 0.62; });
    return ac;
  }
  // Lo que toca cada voz: el instrumento elegido (listo, cuando ya está preparado) o, en el acompañamiento, siempre el piano
  const acompana = (n) => cantan > 0 && obra.voces[n.v].clase === 'piano';
  const conQue = (n, timbre = listo) => ({ timbre: acompana(n) ? 'piano' : timbre, cuerda: obra.voces[n.v].clase, acorde: n.ac, acompana: acompana(n) });
  async function prepara(timbre) {
    const de = (si) => mus.notas.filter((n) => acompana(n) === si).map((n) => [obra.voces[n.v].clase, n.m]), p = de(true);
    await V.carga(timbre, de(false)); if (p.length) await V.carga('piano', p);
    listo = timbre; V.soloQuedan([timbre, 'piano', V.deLecciones()]);
  }
  const vel = () => st.vel / 100, va = () => (contando > V.now() ? pos : pos + (V.now() - ref) * vel());
  const primera = (i) => mus.compases.find((c) => c.i === i);
  const lim = () => { if (!trozo) return [0, mus.fin]; const a = primera(trozo[0]); let z = a, k = mus.compases.indexOf(a); while (k + 1 < mus.compases.length && mus.compases[k + 1].i === z.i + 1 && z.i < trozo[1]) z = mus.compases[++k]; return [a.a, z.z]; };
  const compasEn = (t) => { let c = mus.compases[0]; for (const x of mus.compases) { if (x.a > t + 1e-4) break; c = x; } return c; };

  function programa() {
    if (!suena) return;
    const ac = V.contexto(), [, z] = lim(), b = Math.max(pos, va()), hasta = b + Math.max(0.35, 0.35 * vel());
    for (const n of mus.notas) if (n.a >= hecho - 1e-6 && n.a < hasta && n.a < z - 1e-6 && seToca(n, salida)) {
      const f = Math.min(n.f, z), x = V.nota(n.m, { t: Math.max(ac.currentTime + 0.01, ref + (n.a - pos) / vel()), d: (f - n.a) / vel(), ...conQue(n), sale: gan[n.v] });
      if (x) largas.push([f, x]);
    }
    largas = largas.filter(([f]) => f > b);
    if (st.golpe) for (const c of mus.compases) { if (c.a >= hasta || c.z <= hecho) continue; const p = paso(c.i); for (let k = 0, t = c.a; t < c.z - 1e-3; k++, t += p) if (t >= hecho - 1e-6 && t < hasta && t < z - 1e-6) V.golpe(Math.max(ac.currentTime, ref + (t - pos) / vel()), k === 0, 0.7); }
    hecho = Math.max(hecho, hasta);
    if (va() >= z) { if (trozo) { pos = lim()[0]; hecho = pos; empieza(false); } else para(true); }
  }
  // Lo que dura un golpe en ese compás, en segundos a su velocidad. En los de 6/8, 9/8 y 12/8, un golpe son tres corcheas
  const paso = (i) => { const [n, d] = obra.pulsos[i] || [4, 4]; return d === 8 && n % 3 === 0 && n > 3 ? dt * 1.5 : dt * 4 / d; };
  function empieza(contar = !!st.cuenta) {
    const ac = V.contexto(), p = paso(compasEn(pos).i), c = compasEn(pos); let n = 0; salida = pos; largas = [];
    if (contar) {
      const [x, d] = obra.pulsos[c.i] || [4, 4]; const enteros = d === 8 && x % 3 === 0 && x > 3 ? x / 3 : x;
      const faltan = c.i === 0 ? Math.max(0, enteros - Math.round((c.z - c.a) / p)) : 0; // si empieza en anacrusa, se cuenta hasta la entrada
      n = faltan >= 2 ? faltan : enteros + faltan;
      const t0 = ac.currentTime + 0.12;
      for (let k = 0; k < n; k++) { const t = t0 + k * p / vel(); V.golpe(t, k % enteros === 0); V.at(t, () => { if (suena && contando) { cuenta.textContent = String(k % enteros + 1); cuenta.hidden = false; cuenta.classList.remove('va'); void cuenta.offsetWidth; cuenta.classList.add('va'); } }); }
      ref = contando = t0 + n * p / vel(); V.at(contando, () => { contando = 0; cuenta.hidden = true; });
    } else { ref = ac.currentTime + (trozo && suena ? p / vel() : 0.12); }
  }
  async function toca(desde = null) {
    if (!mus) { esperando = true; bPlay.classList.add('espera'); V.screen(true); V.begin(); return; } // aún se está dibujando: empezará sola
    elige(0);
    V.screen(true); monta();
    if (listo !== V.dePartituras()) { bPlay.classList.add('espera'); try { await prepara(V.dePartituras()); } catch (e) { toast(SIN_RED, 4200); return; } finally { bPlay.classList.remove('espera'); } if (!vivo) return; }
    const ac = V.begin(); siNoAnda(() => { if (vivo) toast(SIN_SONIDO, 6000); }); if (ac.state !== 'running') await ac.resume().catch(() => {});
    if (!vivo || suena) return;
    const [a, z] = lim(); if (desde != null) pos = desde; if (pos < a - 1e-4 || pos >= z - 0.05) pos = a;
    pos = compasEn(pos).a < a ? a : compasEn(pos).a; hecho = pos; suena = true; niveles(); empieza(); pinta();
    reloj = setInterval(programa, 60); programa(); cancelAnimationFrame(raf); mira();
    try { vela = await navigator.wakeLock.request('screen'); if (!suena) sueltaVela(); } catch (e) { /* no lo permite: la pantalla se apagará como siempre */ }
  }
  const sueltaVela = () => { if (vela) vela.release().catch(() => {}); vela = null; };
  function para(fin = false) {
    if (!suena) return; const b = va(); suena = false; clearInterval(reloj); cancelAnimationFrame(raf); V.calla(); contando = 0; cuenta.hidden = true; sueltaVela();
    pos = fin ? lim()[0] : Math.min(b, mus.fin); if (vivo) { luces(new Set()); pinta(); }
  }
  function luces(ya) {
    for (const i of encend) if (!ya.has(i)) { const e = document.getElementById(i); if (e) e.classList.remove('on'); }
    for (const i of ya) if (!encend.has(i)) { const e = document.getElementById(i); if (e) e.classList.add('on'); }
    encend = ya;
  }
  let enCompas = -1;
  function mira() {
    if (!suena) return;
    const b = va(), ya = new Set();
    if (!contando) for (const n of mus.notas) if (b >= n.a && b < n.z - 0.03) ya.add(n.id);
    luces(ya); sigue(false); raf = requestAnimationFrame(mira);
  }
  // Va pasando los renglones: el que suena, arriba, con el siguiente a la vista
  let tocado = 0;
  pau.addEventListener('pointerdown', () => { tocado = Date.now(); }); pau.addEventListener('wheel', () => { tocado = Date.now(); }, { passive: true });
  function sigue(ya) {
    const c = compasEn(suena ? va() : pos).i; if (!ya && c === enCompas) return; enCompas = c;
    if (!ya && Date.now() - tocado < 2500) { enCompas = -1; return; }
    const e = hojas.querySelector(`.at-ren[data-p="${donde[c]}"]`); if (!e) return;
    const R = pau.getBoundingClientRect(), r = e.getBoundingClientRect();
    if (ya || r.top < R.top - 4 || r.bottom > R.bottom - Math.min(60, R.height * 0.1) || r.top > R.top + R.height * 0.55) pau.scrollTo({ top: pau.scrollTop + r.top - R.top - 6, behavior: ya || document.documentElement.classList.contains('rm') ? 'auto' : 'smooth' });
  }

  // ---- Mandos ----
  tap(bPlay, () => (suena ? para() : toca()), 200);
  // Al inicio, o al del trozo que se repite. Si estaba sonando, sigue desde ahí; si no, se queda esperando
  tap(bIni, () => { const s = suena; para(); pos = mus ? lim()[0] : 0; tocado = 0; if (s) toca(pos); if (pos > 0) sigue(true); else pau.scrollTo({ top: 0 }); }, 200);
  const veloz = (d) => { const b = suena && !contando ? va() : pos; st = pon({ vel: Math.max(40, Math.min(120, st.vel + d)) }); if (suena && !contando) { pos = b; ref = V.now(); hecho = Math.max(hecho, b); for (const [f, x] of largas) x.hasta(ref + (f - pos) / vel()); } pinta(); };
  tap(menos, () => veloz(-10), 60); tap(mas, () => veloz(10), 60);
  tap(bNota, async () => {
    if (!mus || suena) { if (suena) toast('Párala primero y te doy tu nota.'); return; }
    V.screen(true); monta(); try { if (listo !== V.dePartituras()) await prepara(V.dePartituras()); } catch (e) { toast(SIN_RED, 4200); return; }
    const a = Math.max(pos, lim()[0]), n = mus.notas.find((x) => x.v === mia && x.a >= a - 1e-4) || mus.notas.find((x) => x.v === mia); if (!n) return;
    V.nota(n.m, { t: V.now() + 0.05, d: 1.7, ...conQue(n), vol: 0.62 }); luces(new Set([n.id])); toast(`Tu nota es ${NOTAS[n.m % 12]}`); setTimeout(() => { if (vivo && !suena) luces(new Set()); }, 1800);
  }, 250);
  const di = (t) => { dice.hidden = !t; dice.textContent = t || ''; };
  function elige(k) { eligiendo = k; di(k === 1 ? 'Toca el compás en el que empieza el trozo.' : k === 2 ? 'Ahora, el compás en el que termina.' : ''); pinta(); marca(); }
  tap(bRep, () => {
    if (trozo) { const s = suena; para(); trozo = null; elige(0); if (!s) toast('Ya no se repite: sonará entera.'); return; }
    if (eligiendo) { elige(0); return; }
    para(); elige(1);
  }, 200);
  bTodo.onclick = () => cambia({ solo: 0 }); bSolo.onclick = () => cambia({ solo: 1 }); bNom.onclick = () => cambia({ nombres: st.nombres ? 0 : 1 });
  function cambia(x) { if (Object.entries(x).every(([k, v]) => st[k] === v)) return; st = pon(x); pinta(); encend = new Set(); enCompas = -1; dibuja(); }
  // Tocar un compás: se elige para repetir o se empieza por ahí
  hojas.addEventListener('click', (e) => {
    if (!mus) return; const ren = e.target.closest('.at-ren'); if (!ren) return;
    const c = [...ren.querySelectorAll('g.measure')].map((m) => +m.id.slice(1)).find((i) => { const r = cajaDe(i); return r && e.clientX >= r.x - 1 && e.clientX <= r.X + 1; }); if (c == null) return;
    if (eligiendo === 1) { primero = c; elige(2); }
    else if (eligiendo === 2) { trozo = [Math.min(primero, c), Math.max(primero, c)]; elige(0); pos = lim()[0]; toca(); }
    else { const p = primera(c); if (!p) return; if (trozo && (c < trozo[0] || c > trozo[1])) { trozo = null; marca(); } para(); toca(p.a); }
  });

  // Las primeras notas de mi voz desde donde está, para oír el instrumento que se acaba de elegir
  function prueba() {
    monta(); V.calla(); const l = mus.notas.filter((n) => n.v === mia), k = Math.max(0, l.findIndex((n) => n.a >= pos - 1e-4)), t0 = V.now() + 0.08;
    for (const n of l.slice(k, k + 8)) { const t = (n.a - l[k].a) / vel(); if (t < 3 && seToca(n, l[k].a)) V.nota(n.m, { t: t0 + t, d: Math.min(2, (n.f - n.a) / vel()), ...conQue(n), vol: 0.62 }); }
  }

  // ---- Opciones ----
  function opciones() {
    const caja = h('div', { class: 'in at-op' }, h('h3', {}, 'Opciones'));
    const seg = (t, l, cur, fn) => { const s = h('div', { class: 'seg', role: 'group', 'aria-label': t }); l.forEach(([k, n]) => { const b = h('button', { type: 'button', 'aria-pressed': String(k === cur) }, n); tap(b, () => { [...s.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); fn(k); }, 60); s.append(b); }); return h('div', { class: 'at-linea' }, h('b', {}, t), s); };
    const llave = (t, s, k) => { const b = h('button', { class: 'lrow', type: 'button', role: 'switch', 'aria-checked': String(!!st[k]) }, h('span', { class: 'lt' }, h('b', {}, t), h('small', {}, s)), h('span', { class: 'switch' }, h('i'))); tap(b, () => { st = pon({ [k]: st[k] ? 0 : 1 }); b.setAttribute('aria-checked', String(!!st[k])); }, 60); return b; };
    const voces = h('div', { class: 'at-voces' });
    const ponVoces = () => voces.replaceChildren(...obra.voces.map((v, i) => {
      const n = h('output', {}, nivel(i) + ' %'), s = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(nivel(i)), 'aria-label': 'Volumen de ' + v.nombre });
      s.addEventListener('input', () => { propias = propias || obra.voces.map((_, j) => nivel(j)); propias[i] = +s.value; n.textContent = s.value + ' %'; niveles(); });
      s.addEventListener('change', () => { guardaNiveles(); bVol.hidden = false; });
      const m = h('button', { class: 'at-mia', type: 'button', 'aria-pressed': String(i === mia), 'aria-label': `${v.nombre}: es mi voz` }, h('span', { class: 'ck', html: ICON.check }), h('b', {}, v.nombre));
      tap(m, () => { if (i === mia) return; mia = i; ficha.voz = i; st = pon({ voz: v.clase === 'otra' || v.clase === 'piano' ? st.voz : v.clase }); propias = null; ponVoces(); niveles(); pinta(); encend = new Set(); dibuja(); }, 60);
      return h('div', { class: 'at-linea at-vol' }, m, s, n);
    }));
    const bVol = h('button', { class: 'btn ghost small', type: 'button', hidden: !st.vols && st.mezcla !== 'mano' }, 'Volver al volumen de siempre');
    tap(bVol, () => { st = pon({ mezcla: 'fuerte', vols: null, mano: null }); propias = null; niveles(); pinta(); ponVoces(); bVol.hidden = true; });
    ponVoces();
    const listoB = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Listo'); tap(listoB, hideSheet);
    caja.append(...[h('p', { class: 'at-con' }, 'Toca el nombre de una voz para que sea la tuya, y mueve su barra para oírla más o menos.'), voces, bVol,
      h('b', {}, 'Sonido'), eligeInstrumento(V.dePartituras(), async (k) => { st = pon({ timbre: k }); if (!mus) return; try { await prepara(k); } catch (e) { return; } if (vivo && !suena) prueba(); }),
      seg('Tamaño', [[0, 'A−'], [1, 'A'], [2, 'A+'], [3, 'A++']], st.talla, (k) => { cambia({ talla: k }); }),
      h('div', { class: 'list' }, llave('Contar antes de empezar', 'Un compás para coger el pulso', 'cuenta'), llave('Marcar el pulso', 'Un golpe suave en cada tiempo', 'golpe')),
      sinDudas && dudas.length ? tap(h('button', { class: 'btn ghost small', type: 'button' }, 'Ya la he comparado: quitar los recuadros'), () => { dudas = []; sinDudas(); marca(); if (aviso) aviso.remove(); if (huecos.length) avisa(); hideSheet(); }) : null,
      quita ? tap(h('button', { class: 'btn ghost small', type: 'button' }, 'Borrar esta partitura'), () => { para(); quita(); }) : null, listoB].filter(Boolean));
    openSheet(caja);
  }

  const ro = new ResizeObserver(() => { if (vivo && ancho0 && Math.abs(pau.clientWidth - ancho0) > 24) { clearTimeout(ro.t); ro.t = setTimeout(() => vivo && dibuja(), 250); } });
  V.screen(true); // sin música de fondo desde que se entra
  pinta(); requestAnimationFrame(() => { if (vivo) { dibuja(); ro.observe(pau); } });
  const oculta = () => { if (document.hidden) para(); };
  document.addEventListener('visibilitychange', oculta);
  return () => { para(); vivo = false; clearTimeout(ro.t); ro.disconnect(); document.removeEventListener('visibilitychange', oculta); V.calla(); V.soloQuedan([V.deLecciones()]); V.screen(false); };
}
