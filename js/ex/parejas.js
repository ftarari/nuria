// Parejas: un solo juego con dos opciones, «Con imágenes» y «Con sonidos». El tablero, las cartas y la cuenta son los mismos; cambia lo que
// hay al otro lado de la carta: una foto o un cuadro de la temática, o un trozo de una grabación de ópera, de zarzuela o de «Lo mío».
import { h, tap, img } from '../ui.js';
import { shuffle, tier, sleep } from '../util.js';
import { pop, wiggle, burst, wave, deal, noteUp } from '../anim.js';
import { zoomable } from '../zoom.js';
import * as S from '../sonido.js';
import { grabacion } from '../grabaciones.js';
import { reparte, suya, fila } from '../mio-musica.js';
import { eligeImagenes, cuantasHay } from './mem.js';
import { IC, PAREJAS, elegirMusica, cargarMusica, sonar, tokenLabel, tokenTitle } from './musica.js';
import { AZULEJO, cantante, violin, trompeta } from './lectura-dibujos.js';

const vivo = (el) => el.isConnected;
const cuantas = (n) => `${n} parejas`;

// ---------- Con imágenes ----------
export const IMAGENES = [[6, 0], [8, 0], [9, 2], [10, 0], [11, 2], [11, 3], [12, 1], [14, 2], [13, 4], [16, 3]]; // por nivel: parejas y cartas sueltas
function conImagenes({ lv, theme, C, recent, mode }) {
  let [p, u] = tier(mode === 'mission' ? Math.min(lv, 4) : lv, IMAGENES); const av = cuantasHay(C, theme);
  if (p + u > av) { const t = 2 * p + u; u = Math.max(0, Math.min(u, av - 6)); p = Math.min(Math.floor((t - u) / 2), av - u); }
  const l = eligeImagenes(C, theme, p + u, lv, recent, true); if (!l) return null;
  const ids = l.map((x) => x.id); return { cartas: shuffle([...ids, ...ids.slice(0, p)]), parejas: p, items: ids };
}

// ---------- Con sonidos ----------
function conSonidos({ lv, theme }) {
  const toks = reparte(PAREJAS[lv - 1], theme, elegirMusica);
  return toks && { toks, cartas: shuffle([...toks.keys(), ...toks.keys()]), parejas: toks.length, items: [] };
}
// Quién canta o toca, para la carta encontrada: las voces de hombre y de mujer, dos o tres si son varios, y un instrumento si no canta nadie
const QUIEN = { soprano: [0], mezzo: [1], contralto: [1], tenor: [2], barítono: [3], bajo: [3], dúo: [0, 2], conjunto: [1, 2, 3], coro: [0, 1, 2, 3] };
const DOS_MUJERES = [0, 1], DOS_HOMBRES = [2, 3], SON = { 'lakme-duo': DOS_MUJERES, sullaria: DOS_MUJERES, brunettino: DOS_MUJERES, 'd-brindis': DOS_HOMBRES, 'd-africana': DOS_HOMBRES, 'd-ratas': DOS_HOMBRES };
function retrato(tok) {
  const g = tok.clip && !suya(tok) ? grabacion[tok.clip] : null, l = g && (SON[g.id] || QUIEN[g.tipo]);
  const dentro = l ? l.map((v) => cantante(v)).join('') : g ? (g.tipo === 'banda' ? trompeta() : violin()) : IC.note;
  return h('span', { class: `pa-quien q${l ? l.length : 1}${g ? '' : ' nota'}`, html: dentro });
}

// ---------- El tablero ----------
// Las cartas, tan grandes como quepan: se prueba con todas las columnas posibles y se prefieren las que dejan las filas llenas.
// alza: cuánto más altas que anchas; si hay varias, la que más aproveche el sitio
const HUECO = 8;
function reparto(n, ancho, alto, alza) {
  let m = null;
  for (const a of alza) for (let c = 2; c <= 10; c++) {
    const f = Math.ceil(n / c), l = Math.min((ancho - (c - 1) * HUECO) / c, (alto - (f - 1) * HUECO) / f / a, 190), faltan = c * f - n, v = l * Math.sqrt(a) * (!faltan ? 1 : faltan <= 2 ? 0.93 : 0.86);
    if (f > 1 && (!m || v > m.v)) m = { v, c, l: Math.floor(l), a: Math.floor(l * a) };
  }
  return m;
}

const parejas = {
  id: 'parejas', fam: 'mem', name: 'Parejas', themed: true, needsImages: true, mio: 8,
  // La primera es la de siempre; lo que cambia en cada una, aquí (ver engine.js)
  modos: {
    imagenes: { rotulo: 'Con imágenes' },
    sonidos: { rotulo: 'Con sonidos', themed: 'elegida', needsImages: false, mio: 0, mioSon: 3, sound: true, sirve: (C, t) => t === 'mio' }, // la única temática que se puede elegir son sus canciones
  },
  como: ['Toca dos cartas para darles la vuelta. Si llevan la misma imagen, son pareja y se quedan descubiertas.', 'Recuerda dónde está cada una. La partida acaba al juntar todas las parejas.', 'En algunos niveles hay cartas sueltas, que no tienen pareja.', 'Para ver mejor una imagen, amplía el tablero con dos dedos.'],
  comoSonidos: ['Toca una carta para oír un trozo de música y busca la otra que suena igual.', 'Son grabaciones de ópera y zarzuela, y también trozos de las canciones que hayas añadido en «Lo mío». No hace falta conocerlas, ni esperar a que acaben.', 'Al encontrar una pareja se lee qué es, y al final puedes volver a escucharlas todas.'],
  nivel(lv) { const [p, u] = tier(lv, IMAGENES); return [`${p} parejas${u ? ` y ${u} ${u === 1 ? 'suelta' : 'sueltas'}` : ''}`, lv >= 4 ? 'imágenes parecidas' : 'imágenes variadas']; },
  nivelSonidos(lv, th) { return [cuantas(PAREJAS[lv - 1][0]), th === 'mio' ? (lv >= 9 ? 'dos trozos de una misma canción' : 'trozos de tus canciones') : lv <= 2 ? 'músicas muy distintas' : lv <= 5 ? 'músicas distintas' : lv <= 8 ? 'músicas más parecidas' : 'todas del mismo tipo de voz o de orquesta']; },
  gen(o) { return this.sound ? conSonidos(o) : conImagenes(o); },
  mount(el, s, done, { C }) {
    const suena = !!s.toks, n = s.cartas.length, sueltas = n - 2 * s.parejas, dice = h('div', { class: 'mu-status le-dice', 'aria-live': 'polite' }), mesa = h('div', { class: 'pa-mesa' }), caja = h('div', { class: 'pa-caja' }, suena ? mesa : zoomable(mesa)), cuenta = h('div', { class: 'mu-count' }, ...Array.from({ length: s.parejas }, () => h('i')));
    const juego = h('div', { class: `mu-game le-parejas ${suena ? 'pa-son' : 'pa-dib'}`, style: { '--loza': AZULEJO } }, dice, cuenta, caja);
    const di = (t) => { dice.innerHTML = `<span>${t}</span>`; };
    const cartas = s.cartas.map((x, i) => {
      const cara = h('div', { class: 'b' }, suena ? h('span', { class: 'w', html: IC.wave }) : img(C.byId(x)));
      const c = h('button', { class: 'mcard', type: 'button', disabled: suena, 'aria-label': 'Carta ' + (i + 1) }, h('div', { class: 'in' }, h('div', { class: 'f' }, h('i', { html: suena ? IC.note : '' })), cara)); tap(c, () => toca(i), 90); mesa.append(c); return c;
    });
    let abiertas = [], van = 0, intentos = 0, turno = 0, fin = false;
    const coloca = () => { const r = caja.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; const m = reparto(n, r.width, r.height, suena ? [1.1] : [1, 1.15, 1.3]); mesa.style.setProperty('--l', m.l + 'px'); mesa.style.setProperty('--al', m.a + 'px'); mesa.style.width = m.c * m.l + (m.c - 1) * HUECO + 1 + 'px'; };
    const cierra = () => { abiertas.forEach((x) => cartas[x].classList.remove('up')); abiertas = []; };
    const encontrada = (a, b) => { [a, b].forEach((x) => { cartas[x].classList.add('found'); pop(cartas[x], { to: 1.09, delay: suena ? 0 : 280 }); burst(cartas[x], { n: 9, delay: suena ? 0 : 330 }); }); cuenta.children[van - 1].classList.add('ok'); };
    // Con buena memoria hacen falta algunos intentos más que parejas hay: ese margen no resta
    const nota = (margen, k) => Math.max(0.3, Math.min(1, 1 - Math.max(0, intentos - margen) / (s.parejas * k))), texto = () => `Lo has conseguido en ${intentos} intentos, con ${s.parejas} parejas.`;

    // Con imágenes
    function mira(i) {
      if (cartas[i].classList.contains('found') || abiertas.includes(i) || fin) return;
      if (abiertas.length === 2) { cierra(); turno++; }
      cartas[i].classList.add('up'); abiertas.push(i); if (abiertas.length < 2) return; intentos++; const [a, b] = abiertas, yo = ++turno;
      if (s.cartas[a] !== s.cartas[b]) { setTimeout(() => { if (vivo(el) && turno === yo) cierra(); }, 1100); return; }
      abiertas = []; van++; encontrada(a, b); const q = s.parejas - van; di(q ? (q === 1 ? 'Queda una pareja' : `Quedan ${q} parejas`) : '¡Todas!'); if (q) return;
      fin = true; wave(cartas, { step: 25, delay: 500 }); setTimeout(() => cartas.forEach((x) => x.classList.add('up')), 600);
      setTimeout(() => vivo(el) && done({ score: nota(s.parejas * 1.2 + sueltas * 0.6, 2), text: texto() }), 1500);
    }

    // Con sonidos. No hace falta esperar a que acabe la música: se puede tocar otra carta en cuanto se quiera
    const oye = (i) => { S.stopAll(); cartas.forEach((c) => c.classList.remove('playing')); cartas[i].classList.add('playing'); noteUp(cartas[i], 'var(--gold)'); return sonar(s.toks[s.cartas[i]]).then((ok) => { if (ok) cartas[i].classList.remove('playing'); return ok; }); };
    async function escucha(i) {
      if (fin) return; const tok = s.toks[s.cartas[i]];
      if (cartas[i].classList.contains('found')) { if (abiertas.length !== 1) { cierra(); turno++; oye(i); di(tokenTitle(tok)); } return; }
      if (abiertas.length === 1 && abiertas[0] === i) { oye(i); return; } if (abiertas.length === 2) cierra(); // la misma carta: se oye otra vez
      const yo = ++turno; cartas[i].classList.add('up'); abiertas.push(i); const son = oye(i); if (abiertas.length === 1) { di('Ahora busca la que suena igual'); return; } intentos++; const [a, b] = abiertas;
      if (s.cartas[a] === s.cartas[b]) {
        abiertas = []; van++; if (van === s.parejas) fin = true; [a, b].forEach((x) => cartas[x].classList.add('found')); await sleep(900); if (!vivo(el)) return; // que dé tiempo a reconocerla
        for (const x of [a, b]) cartas[x].querySelector('.b').replaceChildren(retrato(tok), h('span', { class: 'lab' }, tokenLabel(tok))); encontrada(a, b); if (turno === yo) di('¡Pareja! ' + tokenTitle(tok));
        if (fin) { wave(cartas, { step: 35, delay: 200 }); await Promise.race([son, sleep(4200)]); if (vivo(el)) programa(); } return;
      }
      await sleep(900); if (!vivo(el) || turno !== yo) return; di('No son iguales. Toca otra carta'); const ok = await son; if (!vivo(el) || turno !== yo || !ok) return; await sleep(500); if (!vivo(el) || turno !== yo) return; wiggle(cartas[a], 4); wiggle(cartas[b], 4); cierra(); di('Toca una carta');
    }
    // Al acabar, el programa de mano: qué se ha escuchado, y se puede volver a oír
    function programa() {
      S.stopAll(); const acaba = () => { S.stopAll(); done({ score: nota(Math.round(s.parejas * 1.5), 2.5), text: texto() }); };
      const discos = s.toks.filter((t) => t.clip).map((t) => { if (suya(t)) return fila(t.clip); const g = grabacion[t.clip]; return { id: g.id, t: g.titulo || g.obra, s: `${g.titulo ? g.obra + ', de ' : 'De '}${g.autor}. ${g.quien}, ${g.anyo}` }; });
      if (!discos.length) { acaba(); return; } let cur = null;
      const filas = discos.map((d) => {
        const r = h('button', { class: 'mu-disco', type: 'button' }, h('span', { class: 'ic', html: IC.play }), h('span', {}, h('b', {}, d.t), h('small', {}, d.s)));
        tap(r, () => { S.stopAll(); if (cur) cur.classList.remove('on'); if (cur === r) { cur = null; return; } cur = r; r.classList.add('on'); S.clip(d.id).then((ok) => { if (ok && cur === r) { r.classList.remove('on'); cur = null; } }); }, 200); return r;
      });
      const b = h('button', { class: 'btn', type: 'button' }, 'Ver el resultado'); tap(b, acaba);
      juego.replaceWith(h('div', { class: 'mu-game le-parejas mu-prog n' + filas.length }, h('p', { class: 'mu-rhead' }, 'Lo que has escuchado'), ...filas, s.toks.every((t) => !t.clip || suya(t)) ? null : h('p', { class: 'mu-cred' }, 'De dónde sale cada una: Ajustes, Créditos'), h('div', { class: 'grow' }), b)); deal(filas, { step: 40 });
    }

    const toca = suena ? escucha : mira, ro = new ResizeObserver(coloca); el.append(juego); ro.observe(caja); this.fin = () => { ro.disconnect(); S.stopAll(); };
    const empieza = (t) => { cartas.forEach((c) => { c.disabled = false; }); di(t); };
    if (!suena) { empieza(`Busca las ${s.parejas} parejas${sueltas ? `. ${sueltas === 1 ? 'Una carta no tiene' : sueltas + ' cartas no tienen'} pareja` : ''}`); return; }
    di('Cargando la música…'); cargarMusica(s.toks).then((mal) => { if (vivo(el)) empieza(mal ? 'Sin conexión: esta vez suenan instrumentos. Toca una carta' : 'Toca una carta'); });
  },
};

export default [parejas];
