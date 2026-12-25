// Los personajes propios, en el pueblo y en la casa: el rótulo con su nombre, lo que dicen y la tarjeta que sale al tocarlos.
import { h, tap, ICON } from './ui.js';

export const LAPIZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.200L15.800 5a2.200 2.200 0 0 1 3.200 0 2.200 2.200 0 0 1 0 3.200L8.200 19z"/><path d="M13.800 7l3.200 3.200"/></svg>';
const una = (l) => l[Math.floor(Math.random() * l.length)];

// ---------------- Lo que dicen ----------------
// p: { nombre, edad, hombre, casa } · n: cómo se llama el personaje de Nuria · saludo: «Buenos días», «Buenas tardes»…
const CALLE = {
  nino: ['¡Mira lo que corro!', '¿Jugamos a algo?', '¿Me compras un helado?', 'Voy a la plaza, ¿te vienes?', '¡Ya sé montar en bici!', 'He visto un burro más grande que yo.'],
  joven: ['¿De paseo? ¡Qué bien!', 'Iba a tomar algo, ¿te apuntas?', '¡Qué alegría verte!', 'Llevo un rato dando vueltas.', 'Hoy apetece estar en la calle.', 'Luego me paso por tu casa.', '¡Qué guapa vienes hoy!'],
  mayor: ['Aquí, dando mi paseíto.', '¡Qué alegría verte, hija!', 'A la sombra se está en la gloria.', 'Me ha dicho el médico que ande.', 'Cada día está más bonito el pueblo.', '¿Has comido ya?'],
};
const CASA = {
  nino: ['¿Puedo tocarlo todo?', '¿Qué hay de merendar?', 'Yo quiero dormir aquí.', '¿Dónde está el gato?', '¡Esta casa es enorme!'],
  joven: ['¡Qué bien te ha quedado!', '¿Pongo un café?', 'Aquí se está de maravilla.', 'Yo pondría ahí una planta.', 'Ponte cómoda, que ya ayudo yo.', '¿Echamos una partida luego?'],
  mayor: ['¡Qué gusto de casa!', 'Un sillón como este quería yo.', 'Siéntate un rato conmigo.', 'Esto me recuerda a la casa de mi madre.', '¿Hacemos un caldito?', 'Aquí no se oye una mosca.'],
};
// Los de la familia de quien juega. es: qué es de quien juega; hh: si quien juega es hombre. [en la calle o en casa, solo en la calle, solo en casa]
const o = (h, a, b) => (h ? b : a);
function deFamilia(es, nino, h) {
  if (es === 'pareja') return [['Contigo, a donde sea.', '¿Echamos luego una partida los dos?'], ['¿Nos tomamos algo en la plaza?', '¿Damos una vuelta los dos?', `¡Qué ${o(h, 'guapa', 'guapo')} vas!`], ['¿Qué hacemos hoy de comer?', '¿Te preparo un café?', 'Como en casa, en ningún sitio.']];
  if (/^hij/.test(es)) return nino ? [['¿Jugamos a algo?', '¿Me cuentas un cuento luego?'], ['¿Me compras un helado?', '¡Mira lo que corro!', '¿Falta mucho para llegar?', '¿Vamos a los columpios?'], ['¿Qué hay de merendar?', '¡Yo no he sido!', '¿Puedo quedarme un rato más?']] : [['Luego te llamo.', '¿Necesitas algo?'], ['¿A dónde vas tan deprisa?', 'El domingo comemos juntos, ¿no?'], ['Como tu comida, ninguna.', '¡Qué bien se está aquí!', 'Deja, que ya recojo yo.']];
  if (/^(bis)?niet/.test(es)) return nino ? [['¿Me cuentas cómo era el pueblo antes?', '¿Jugamos a algo?'], ['¿Vamos a la plaza?', '¡Dame la mano!'], ['¿Hacemos rosquillas?', '¿Me quedo a dormir?']] : [['¡Qué bien te veo!'], ['Cógete de mi brazo.', 'Me acerco luego a verte.'], ['Aquí huele a gloria.', 'Cuéntame otra vez aquello de las fiestas.']];
  if (/^(madre|padre)$/.test(es)) return [[`¿Has comido ya, ${o(h, 'hija', 'hijo')}?`, `¡Qué alegría verte, ${o(h, 'hija', 'hijo')}!`], ['Abrígate, que refresca.', 'Llámame cuando llegues.', 'Anda, dame un beso.'], ['¡Qué bonita tienes la casa!', 'Te he traído unas naranjas.', `Siéntate un rato, ${o(h, 'hija', 'hijo')}, que no paras.`]];
  if (/abuel/.test(es)) return [[`¡Ay, mi ${o(h, 'niña', 'niño')}!`, 'Tú, a mí, siempre me das alegría.'], ['Si yo te contara lo que era esta calle…', 'Despacito, que hay tiempo para todo.'], ['¿Hacemos unas migas?', 'Este sillón es mío, ya lo sabes.', `¡Qué ${o(h, 'apañada', 'apañado')} me has salido!`]];
  if (/^herman/.test(es)) return nino ? [['¿Jugamos a algo?', '¡A que no me pillas!'], ['¿Me llevas a la plaza?'], ['¿Me dejas tus cosas?', '¿Qué hay de merendar?']] : [['¿Te acuerdas de cuando éramos chicos?', '¿Echamos una partida luego?'], ['¡Anda, mira quién viene por ahí!', '¿Vamos a tomar algo?'], ['Pon un café y me cuentas.', 'Esto me recuerda a casa.']];
  return nino ? [['¿Jugamos a algo?'], ['¿Vienes a la plaza?'], ['¿Qué hay de merendar?']] : [['A ver si nos juntamos toda la familia.', '¿Cómo están todos?'], ['Da recuerdos en casa.', 'Luego me paso por tu casa.'], ['¡Qué bien te ha quedado!', 'Aquí cabe la familia entera.']];
}
// Cómo la llaman los hijos y los nietos: por su nombre, no
const teDicen = (es, nino, h, n) => (/^hij/.test(es) ? o(h, 'mamá', 'papá') : /^niet/.test(es) ? o(h, 'abuela', 'abuelo') : /^sobrin/.test(es) && nino ? o(h, 'tita', 'tito') : n);
// claves: las grabaciones que lo dicen (js/ambiente.js). El nombre de quien pasea no está grabado, y lo de dentro de casa tampoco
export const SALUDO = { 'Buenos días': 'dias', 'Buenas tardes': 'tardes', 'Buenas noches': 'noches' };
export function dicho(p, { n = '', saludo = 'Buenas', casa = false } = {}) {
  const nino = p.edad < 0.75; if (p.es) n = teDicen(p.es, nino, p.tuH, n);
  const k = p.edad < 0.35 ? 'nino' : p.edad > 1.6 ? 'mayor' : 'joven', [hola, c] = una([[`¡Hola${n ? ', ' + n : ''}!`, 'hola'], [`¡${saludo}${n ? ', ' + n : ''}!`, SALUDO[saludo]], n ? [`¡${n[0].toUpperCase()}${n.slice(1)}!`] : ['¡Hola!', 'hola']]), suyas = p.es && Math.random() < 0.8 ? deFamilia(p.es, nino, p.tuH) : null; if (suyas) return { texto: `${hola} ${una([...suyas[0], ...suyas[casa ? 2 : 1]])}`, claves: [c].filter(Boolean) };
  const l = (casa ? CASA : CALLE)[k], i = Math.floor(Math.random() * l.length); return { texto: `${hola} ${l[i]}`, claves: [c, casa ? null : `p:${i}`].filter(Boolean) };
}
export const frase = (p, o) => dicho(p, o).texto;

// ---------------- Rótulos ----------------
// Lo que lleva encima un vecino que quiere algo: por atender, ya leído o para dar las gracias. Y quien aún no se conoce: busca
export const SENAL = {
  busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.300 8.800a3.800 3.800 0 1 1 5.900 3.100c-1.400.9-2.200 1.600-2.200 3.100M12 19.300v.1"/></svg>',
  nuevo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"><path d="M12 5.200v8.300M12 18.700v.1"/></svg>',
  sigue: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="18" cy="12" r="2.200"/></svg>',
  gracias: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.300 4.600 12.900a4.900 4.900 0 0 1 0-6.900 4.700 4.700 0 0 1 6.700 0l.7.7.7-.7a4.700 4.700 0 0 1 6.700 0 4.900 4.900 0 0 1 0 6.900z"/></svg>',
};
const TU = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="6.800" r="4"/><path d="M4.800 20.500c0-4.600 3.100-7.700 7.200-7.700s7.200 3.100 7.200 7.700z"/></svg>';
export function crearNombres(caja, quieto = false, cls = '') {
  const raiz = h('div', { class: 'gt-nombres' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }), M = new Map(); caja.append(raiz); let L = [];
  return {
    // l: [{ id, yo, nombre, x, y, dist, lejos, pin, borde }], con x e y en puntos de la caja. Los que quedan muy lejos, solo con un punto. pin: el de quien juega, visto desde arriba. borde: no cabe en la pantalla y se señala hacia dónde está
    pon(l) {
      // Si dos se pisan, el de detrás sube
      L = l; const hay = new Set(), P = []; for (const q of [...l].sort((a, b) => a.dist - b.dist)) { const e = M.get(q.id); if (q.lejos || !e) continue; let s = 0; for (let i = 0; i < 5; i++) { const o = P.find((k) => Math.abs(k.x - q.x) < (k.w + e.w) / 2 + 3 && Math.abs(k.y - (q.y - s)) < 23); if (!o) break; s = q.y - o.y + 24; } P.push({ x: q.x, y: q.y - s, w: e.w }); e.s = (e.s || 0) + (s - (e.s || 0)) * (quieto ? 1 : 0.3); q.y -= e.s; }
      for (const q of l) { hay.add(q.id); let e = M.get(q.id); if (e && e.pide !== q.pide) { e.el.remove(); M.delete(q.id); e = null; } if (!e) { e = { el: q.pide ? h('span', { class: 'pide ' + q.pide }, h('i', { html: SENAL[q.pide] }), q.nombre) : h('span', { class: q.pin ? 'yo pin' : q.yo ? 'yo' : '' }, q.pin ? h('i', { html: TU }) : null, q.nombre || (q.yo ? 'Tú' : 'Sin nombre')), w: 0, on: false, pide: q.pide }; raiz.append(e.el); M.set(q.id, e); } if (e.lejos !== !!q.lejos) { e.lejos = !!q.lejos; e.el.classList.toggle('punto', e.lejos); } if (!e.w && !e.lejos) e.w = e.el.offsetWidth; q.w = e.lejos ? (q.pide ? 34 : 14) : e.w; if (q.pide && e.tras !== q.tras) { e.tras = q.tras; e.el.classList.toggle('tras', !!q.tras); } if (!e.on) { e.on = true; e.el.classList.add('on'); } e.el.style.transform = `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - (q.borde != null ? 16 : q.pin ? 42 : q.pide ? 38 : q.lejos ? 14 : 26)).toFixed(1)}px)`; if (q.pin) { const b = q.borde != null; if (e.borde !== b) { e.borde = b; e.el.classList.toggle('borde', b); } if (b) { const c = Math.cos(q.borde), s = Math.sin(q.borde), k = Math.min((q.w / 2 + 9) / Math.max(1e-3, Math.abs(c)), 25 / Math.max(1e-3, Math.abs(s))); e.el.style.setProperty('--ax', `${(c * k).toFixed(1)}px`); e.el.style.setProperty('--ay', `${(s * k).toFixed(1)}px`); e.el.style.setProperty('--ag', `${q.borde.toFixed(3)}rad`); } }; e.el.style.zIndex = String(Math.max(1, 1000 - Math.round(q.dist * 4))); }
      for (const [id, e] of M) if (!hay.has(id) && e.on) { e.on = false; e.el.classList.remove('on'); }
    },
    get cajas() { return L.map((q) => [q.x - q.w / 2, q.y - (q.borde != null ? 16 : q.pin ? 42 : q.pide ? 38 : q.lejos ? 14 : 26), q.x + q.w / 2, q.y + (q.pin ? 0 : -2)]); }, // lo que ocupan: [x0, y0, x1, y1]
    // El rótulo que hay bajo el dedo. Si el toque vale para dos (el de quien juega suele quedar pegado a la señal de quien la espera), el que tiene el dibujo
    // más cerca del dedo, y no el del que está más cerca de la cámara: tocar la señal en su centro tiene que valer siempre
    toca(x, y) {
      let b = null, bf = 0, bc = 0;
      for (const q of L) if (Math.abs(x - q.x) < q.w / 2 + (q.pide ? 10 : 6) && y > q.y - (q.pide ? 50 : q.pin ? 48 : 34) && y < q.y + (q.pide ? 14 : q.borde != null ? 24 : 8)) {
        const cy = q.y - (q.borde != null ? 0 : q.pide ? 21 : q.pin ? 26 : q.lejos ? 7 : 14), a = q.pide ? 17 : q.pin || q.borde != null ? 16 : q.lejos ? 7 : 12; // el centro del dibujo y la mitad de su alto
        const fuera = Math.max(0, Math.abs(x - q.x) - q.w / 2) + Math.max(0, Math.abs(y - cy) - a), centro = Math.hypot(x - q.x, y - cy);
        if (!b || fuera < bf || (fuera === bf && (centro < bc - 0.5 || (centro < bc + 0.5 && q.dist < b.dist)))) { b = q; bf = fuera; bc = centro; }
      }
      return b;
    },
    suelta() { raiz.remove(); M.clear(); L = []; },
  };
}

// ---------------- Tarjeta ----------------
// La de uno solo a la vez. sub: quién es («Es tu madre») · acciones: [[icono, texto, fn, principal]] · foto: su retrato · mas: algo debajo del texto · fin(): al cerrarla sin elegir nada.
// Se quita sola al rato, salvo con seg: 0. Recién salida no hace caso: un segundo toque sobre la persona no debe caer en un botón
export function crearTarjeta(root) {
  let e = null, t = 0, fin = null; const cierra = (elige) => { clearTimeout(t); if (e) e.remove(); e = null; const f = fin; fin = null; if (f && elige !== true) f(); };
  return {
    cierra, get abierta() { return !!e; },
    abre({ nombre, sub = '', texto, acciones = [], seg = 9, foto = null, mas = null, fin: alCerrar = null, cls = '' }) {
      cierra(); fin = alCerrar; const nace = performance.now(), x = h('button', { class: 'pv-x', type: 'button', 'aria-label': 'Cerrar', html: ICON.close }); tap(x, () => cierra());
      e = h('div', { class: 'gt-tarjeta' + (foto ? ' con-foto' : '') + (cls ? ' ' + cls : ''), role: 'status' }, foto, h('div', { class: 'gt-txt' }, h('b', {}, nombre), sub ? h('small', {}, sub) : null, texto ? h('p', {}, texto) : null, mas), x, acciones.length ? h('div', { class: 'gt-acc' }, ...acciones.filter(Boolean).map(([ic, n, fn, si]) => { const b = h('button', { class: si ? 'btn small' : 'btn sec small', type: 'button', html: `${ic || ''}<span>${n}</span>` }); tap(b, () => { if (performance.now() - nace < 450) return; cierra(true); fn(); }, 200); return b; })) : null);
      root.append(e); if (seg) t = setTimeout(cierra, seg * 1000);
    },
  };
}
