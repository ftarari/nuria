// Las canciones de Nuria: son las que carga en el piano bar (js/piano/almacen.js); aquí se les pone la letra y se marca cuándo empieza
// cada verso, una sola vez. Si hay otros dispositivos unidos, pasan a ellos con su letra (js/union/cosas.js).
import { h, tap, openSheet, hideSheet, toast, iconBtn } from '../ui.js';
import { screen, end } from '../sonido.js';
import { pasan } from '../union/avisos.js';
import { canta, mando, prefs, recuerda, deCancion, recuerdaDe } from './canta.js';
import { propia } from './propias.js';
import { todas, letraDe, guardaLetra, quitaLetras, marcada, deTexto, paraCantar, incrustada } from './letra.js';
import { NOTA, LAPIZ, PAPELERA } from './dibujos.js';

let P = null; // el almacén del piano bar
export const hay = async () => { try { P = P || await import('../piano/almacen.js'); return true; } catch (e) { return false; } };
const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 300);
const minutos = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// ---------------- La lista ----------------
export function lista(x, { go }) {
  let vivo = true, deja = null;
  async function pinta() {
    let l = []; try { await P.carga(); l = P.canciones(); } catch (e) { console.warn('karaoke', e); }
    const letras = new Map((await todas()).map((y) => [y.id, y])); if (!vivo) return;
    // Las letras de canciones que ya no están se borran
    if (l.length) { const sobran = [...letras.keys()].filter((id) => !l.some((c) => c.id === id)); if (sobran.length) quitaLetras(sobran).catch(() => {}); }
    const anade = async () => { const r = await P.elige().catch(() => null); if (!r || !vivo) return; if (r.malas.length) toast(r.malas.length === 1 ? `«${r.malas[0][0]}» no se ha podido añadir: ${r.malas[0][1]}.` : `${r.malas.length} canciones no se han podido añadir.`, 4500); if (r.llena) toast('No queda sitio en este dispositivo para más canciones.', 4500); if (r.nuevas.length === 1) go('karaoke/m/' + r.nuevas[0]); };
    const estado = (c) => { const y = letras.get(c.id); return marcada(y) ? c.autor || (c.dur ? minutos(c.dur) : 'Lista para cantar') : y ? 'Falta marcar los versos' : 'Falta ponerle la letra'; };
    const fila = (c) => tap(h('button', { class: 'kl-c', type: 'button', 'data-g': 'mias' }, h('span', { class: 'kl-d', html: marcada(letras.get(c.id)) ? NOTA : LAPIZ }), h('span', { class: 'kl-t' }, h('b', {}, c.titulo), h('small', {}, estado(c)))), () => go('karaoke/m/' + c.id));
    if (!l.length) x.replaceChildren(h('div', { class: 'kl-vacio', html: NOTA }, h('h2', {}, 'Canta tus canciones'), h('p', {}, 'Carga una canción, pega su letra y toca la pantalla al empezar cada verso. Solo la primera vez: después la letra ya sale a tiempo.'), boton('Añadir canciones', anade)), h('p', { class: 'kl-nota' }, (pasan() ? 'Pasan también a tus otros dispositivos' : 'Se guardan solo en este dispositivo') + ', y son las mismas que suenan en el piano bar.'));
    else x.replaceChildren(h('div', { class: 'kl-l' }, ...l.map(fila)), boton('Añadir canciones', anade, 'mt'), h('p', { class: 'kl-nota' }, `Son las mismas del piano bar. ${pasan() ? 'Pasan también a tus otros dispositivos, con su letra.' : 'Se guardan solo en este dispositivo.'}`));
  }
  pinta(); hay().then(() => { if (vivo) deja = P.alCambiar((q) => { if (q.quitadas) quitaLetras(q.quitadas).catch(() => {}); if (!q.cola && !q.listas) pinta(); }); });
  return () => { vivo = false; if (deja) deja(); };
}

// ---------------- Una canción suya ----------------
export function mia(id, ctx) {
  const { go } = ctx; let vivo = true, sal = null, c = null, blob = null, letra = null;
  // Letra, versos y escenario son pasos de la misma pantalla
  const pon = (f) => { const a = document.getElementById('app'); if (sal) { const s = sal; sal = null; s(); } hideSheet(); a.innerHTML = ''; screen(true); sal = f(); };
  const volver = () => go('karaoke');
  (async () => {
    try { if (!await hay()) return go('karaoke'); await P.carga(); c = P.cancion(id); if (!c) return go('karaoke'); [blob, letra] = await Promise.all([P.audio(id), letraDe(id).catch(() => null)]); if (!blob) throw new Error('sin audio'); } catch (e) { console.warn('karaoke', e); if (vivo) { toast('No se ha podido abrir esa canción.', 4000); go('karaoke'); } return; }
    if (vivo) pon(!letra ? escribe : marcada(letra) ? escenario : marca);
  })();
  const fuente = () => { const p = prefs(), s = deCancion(id); return propia(blob, { dur: c.dur, vol: c.vol, voz: p.voz, tono: s.tono || 0, vel: s.vel || 1, ajuste: letra ? letra.ajuste || 0 : 0 }); };
  const guarda = (l) => { letra = l; return guardaLetra(l).catch(() => toast('No se ha podido guardar la letra: puede que no quede sitio.', 4500)); };

  // Quitarla de las suyas: también deja de estar en el piano bar, así que se pregunta antes
  function quita() {
    openSheet(h('div', { class: 'in' }, h('h3', {}, `¿Quitar «${c.titulo}»?`), h('p', {}, `Se quita de ${pasan() ? 'todos tus dispositivos' : 'este dispositivo'} con su letra, y deja de sonar en el piano bar. La canción original no se borra.`),
      boton('Quitar', async () => { hideSheet(); try { await P.quita([id]); await quitaLetras([id]); } catch (e) { toast('No se ha podido quitar.', 3500); return; } if (vivo) volver(); }), tap(h('button', { class: 'btn sec', type: 'button', 'data-back': true }, 'Dejarla'), hideSheet)));
  }

  // ---- 1. La letra ----
  function escribe() {
    const w = ctx.layout({ bar: ctx.appbar({ title: c.titulo, back: () => (letra ? pon(marcada(letra) ? escenario : marca) : volver()), right: iconBtn(PAPELERA, 'Quitar esta canción', quita) }), cls: 'fill km' }), caja = h('textarea', { class: 'km-letra', 'aria-label': 'Letra de la canción', placeholder: 'Un verso en cada renglón', autocapitalize: 'sentences', spellcheck: 'false' }), dice = h('p', { class: 'km-dice' }, 'Pega aquí la letra, con cada verso en un renglón. Una línea en blanco separa las estrofas.');
    const antes = letra && !letra.sin ? letra.versos.map((v, i) => (i && v.estrofa !== letra.versos[i - 1].estrofa ? '\n' : '') + v.texto).join('\n') : '';
    if (antes) caja.value = antes; else incrustada(blob).then((t) => { if (t && !caja.value && caja.isConnected) { caja.value = t; dice.textContent = 'La he encontrado dentro de la propia canción. Repásala y sigue.'; mira(); } });
    const archivo = h('input', { type: 'file', hidden: true, accept: '.lrc,.txt,text/plain' }); archivo.addEventListener('change', async () => { const f = archivo.files[0]; archivo.value = ''; if (f && f.size < 1e6) { caja.value = await leeTexto(f); mira(); } });
    const sigue = boton('Seguir', async () => {
      const v = deTexto(caja.value); if (!v.length) return; const igual = letra && letra.versos.length === v.length && !v.some((x) => x.t != null); // solo se ha corregido una palabra: los tiempos valen
      await guarda({ id, versos: igual ? v.map((x, i) => ({ ...x, t: letra.versos[i].t })) : v, ajuste: igual ? letra.ajuste || 0 : 0 }); if (vivo) pon(marcada(letra) ? escenario : marca);
    });
    const mira = () => { sigue.disabled = !caja.value.trim(); }; caja.addEventListener('input', mira);
    const pega = navigator.clipboard && navigator.clipboard.readText ? boton('Pegar', async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) { caja.value = t; mira(); } else toast('No hay nada copiado.'); } catch (e) { caja.focus(); toast('Deja el dedo en el recuadro y elige «Pegar».', 3500); } }, 'claro') : null;
    w.append(dice, caja, h('div', { class: 'km-dos' }, pega, boton('Abrir un archivo', () => archivo.click(), 'claro')), sigue, tap(h('button', { class: 'km-sin', type: 'button' }, 'Cantarla sin letra'), async () => { await guarda({ id, versos: [], sin: true }); if (vivo) pon(escenario); }), archivo); mira();
    return () => {};
  }

  // ---- 2. Cuándo empieza cada verso ----
  function marca() {
    const V = letra.versos, f = fuente(); let n = V.findIndex((v) => v.t == null), empezado = false, cargando = false; if (n < 0) { n = 0; V.forEach((v) => { v.t = null; }); }
    f.vel(1); f.tono(0); f.voz(0); f.ajusta(0); // para marcar conviene oír bien al cantante
    const w = ctx.layout({ bar: ctx.appbar({ title: c.titulo, back: volver, right: iconBtn(LAPIZ, 'Cambiar la letra', () => pon(escribe)) }), cls: 'fill km' });
    const cual = h('p', { class: 'km-cual' }), ahora = h('span', { class: 'km-ahora' }), luego = h('span', { class: 'km-luego' }), pad = h('button', { class: 'km-pad', type: 'button' }, ahora, luego), atras = boton('Deshacer', deshace, 'claro'), pausa = boton('Pausa', () => { if (f.suena()) f.para(); else f.toca(); pinta(); }, 'claro');
    const pinta = () => {
      cual.textContent = !empezado ? (n ? `Sigues por el verso ${n + 1} de ${V.length}` : 'Escucha la canción y toca el recuadro justo cuando empiece cada verso. Se hace una sola vez.') : `Verso ${n + 1} de ${V.length}`;
      ahora.textContent = !empezado ? 'Empezar' : V[n].texto; luego.textContent = !empezado ? '' : n + 1 < V.length ? V[n + 1].texto : 'Es el último'; pad.classList.toggle('ini', !empezado); atras.disabled = !empezado || !n; pausa.disabled = !empezado; pausa.textContent = f.suena() || !empezado ? 'Pausa' : 'Seguir'; w.classList.toggle('va', f.suena());
    };
    async function toque() {
      if (cargando) return;
      if (!empezado) { cargando = true; try { await f.carga(); } catch (e) { toast(e.dice || 'No se ha podido abrir la canción.', 4000); cargando = false; return; } cargando = false; if (!w.isConnected) return; empezado = true; if (n) f.salta(Math.max(0, V[n - 1].t - 1)); f.toca(); pinta(); return; }
      if (!f.suena()) { f.toca(); pinta(); return; }
      const t = Math.max(0, f.ahora() - 0.14); if (n && t < V[n - 1].t + 0.25) return; // lo que se tarda en reaccionar; y un toque doble no cuenta
      V[n].t = Math.round(t * 100) / 100; n++; pad.classList.remove('da'); void pad.offsetWidth; pad.classList.add('da');
      if (n >= V.length) { await guarda({ ...letra, versos: V, ajuste: 0 }); if (vivo) { toast('¡Hecho! Ya la puedes cantar.'); pon(escenario); } return; }
      if (n % 5 === 0) guarda({ ...letra, versos: V }); pinta();
    }
    function deshace() { if (!n) return; n--; const t = V[n].t; V[n].t = null; f.salta(Math.max(0, t - 3)); if (!f.suena()) f.toca(); pinta(); }
    // Con el dedo o con el ratón cuenta el momento de tocar, no el de soltar; con el teclado, la barra espaciadora
    pad.addEventListener('pointerdown', (e) => { if (empezado && e.button === 0) { e.preventDefault(); toque(); } }); pad.addEventListener('click', (e) => { if (!empezado || e.detail === 0) toque(); });
    f.alFin(() => { if (n < V.length && w.isConnected) { toast(`Han quedado ${V.length - n} versos sin marcar.`, 4000); f.salta(n ? V[n - 1].t - 1 : 0); pinta(); } });
    const oculta = () => { if (document.hidden && f.suena()) { f.para(); pinta(); } }; document.addEventListener('visibilitychange', oculta);
    w.append(cual, pad, h('div', { class: 'km-dos' }, atras, pausa)); pinta();
    return () => { document.removeEventListener('visibilitychange', oculta); if (empezado && n < V.length) guardaLetra({ ...letra, versos: V }).catch(() => {}); f.suelta(); };
  }

  // ---- 3. El escenario ----
  function escenario() {
    const f = fuente(), s = deCancion(id), versos = letra.sin ? [{ t: 0, d: c.dur || 600, texto: '♪', estrofa: 0, quien: '', sil: null }] : paraCantar(letra.versos, c.dur);
    const porCiento = (x) => (x ? Math.round(x * 100) + ' %' : 'como en el disco'), con = f.conFiltro();
    return canta(ctx, {
      id, titulo: c.titulo, de: c.autor, marca: NOTA, versos, golpe: 0.7, fuente: f, mic: null, listo: f.carga, volver, tonoIni: s.tono || 0, alTono: (n) => recuerdaDe(id, { tono: n }),
      tono: con ? (n) => (n ? `${Math.abs(n)} ${Math.abs(n) === 1 ? 'semitono' : 'semitonos'} más ${n > 0 ? 'aguda' : 'grave'}` : 'En el tono del disco') : null,
      mas: () => [con ? f.mono() ? h('p', { class: 'kc-aviso' }, 'Esta grabación es mono: no se puede separar la voz del cantante.') : mando('Quitar la voz del cantante', { min: 0, max: 1, paso: 0.01, valor: prefs().voz, dice: porCiento, al: (x) => { f.voz(x); recuerda({ voz: x }); }, ayuda: 'Según el disco, se va casi del todo o solo un poco.' }) : null,
        letra.sin ? null : mando('Adelantar o retrasar la letra', { min: -3, max: 3, paso: 0.1, valor: letra.ajuste || 0, iman: 0, dice: (x) => (x ? `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(1).replace('.', ',')} s` : 'a su tiempo'), al: (x) => { f.ajusta(x); letra.ajuste = x; clearTimeout(escenario.t); escenario.t = setTimeout(() => guarda(letra), 400); } }),
        h('div', { class: 'km-dos' }, boton(letra.sin ? 'Ponerle la letra' : 'Cambiar la letra', () => pon(escribe), 'sec small'), letra.sin ? null : boton('Marcar otra vez', () => { letra = { ...letra, versos: letra.versos.map((v) => ({ texto: v.texto, estrofa: v.estrofa, t: null })) }; pon(marca); }, 'sec small'))],
    });
  }
  return () => { vivo = false; if (sal) sal(); end(); };
}
const leeTexto = async (f) => { const u = new Uint8Array(await f.arrayBuffer()); if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(u); if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(u); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { return new TextDecoder('windows-1252').decode(u); } };
