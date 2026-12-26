// Ver de cerca el desfile de una fiesta (la cabalgata, la coronación): quién pasa, ir de un grupo a otro o dejar que cambie solo, y llamar a quien
// va en él. Va encima del pueblo (js/pueblo.js), que presta la cámara (js/pueblo-tribuna.js).
import { h, tap, ICON } from './ui.js';

const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ANT = I('<path d="M15 5l-7 7 7 7"/>'), SIG = I('<path d="M9 5l7 7-7 7"/>'), SOLO = I('<path d="M4 7h10a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H4z"/><path d="M17 10.500l4-2.500v8l-4-2.500"/>'), MANO = I('<path d="M7 12.500V7a1.500 1.500 0 0 1 3 0v4M10 10.500V5a1.500 1.500 0 0 1 3 0v5.500M13 10.500V6a1.500 1.500 0 0 1 3 0v7M7 12.500l-1.700-1.700a1.500 1.500 0 0 0-2.100 2.100l4 5.100A6 6 0 0 0 12 20.500c3 0 4-2.500 4-5.500v-2"/>');
const RATO = 12; // segundos en cada grupo, si cambia solo

// raiz: donde se pone · vista(): el pueblo · titulo · de: con qué se empieza · quieto: «Reducir animaciones» · alCerrar()
export function abreTribuna({ raiz, vista, titulo, de = null, quieto = false, alCerrar = () => {} }) {
  const v0 = vista(), camara = v0 && v0.tribuna && v0.tribuna(de || '-'); if (!camara) return null; let vivo = true, solo = !quieto, t = 0, era = '', firma = '', visto = null; const plano = () => camara.planos.find((q) => q.id === camara.cual) || null;
  const boton = (cls, et, html, fn) => tap(h('button', { class: cls, type: 'button', 'aria-label': et, title: et, html }), fn, 180);
  const nom = h('b', {}), txt = h('span', {}), quien = h('div', { class: 'tb-quien', 'aria-live': 'polite' }, nom, txt), llama = tap(h('button', { class: 'tb-llama', type: 'button' }), () => { const p = plano(); if (!p || !p.accion) return; p.accion.haz(camara.donde()); t = 0; }, 900);
  const bSolo = boton('tb-solo', 'Cambiar sola de un grupo a otro', `${SOLO}<span>Auto</span>`, () => { solo = !solo; t = 0; pinta(); }), chips = h('div', { class: 'tb-chips', role: 'group', 'aria-label': 'Qué se mira' });
  const pie = h('div', { class: 'tb-pie' }, quien, llama, h('div', { class: 'tb-mandos' }, boton('tb-b', 'Lo anterior', ANT, () => mueve(-1)), chips, boton('tb-b', 'Lo siguiente', SIG, () => mueve(1))));
  const el = h('section', { class: 'tb', 'aria-label': titulo }, h('div', { class: 'tb-alto' }, boton('tb-b tb-x', 'Salir', ICON.close, cierra), h('h2', {}, titulo), bSolo), pie); raiz.append(el); raiz.classList.add('pv-tribuna');
  const altura = new ResizeObserver(() => { const v = vista(); if (v && v.setInset) v.setInset(Math.max(0, pie.offsetHeight - 24)); }); altura.observe(pie); // se encuadra en lo que queda libre
  function va(id, mano = true) { if (mano) solo = false; t = 0; camara.pon(id); setTimeout(pinta, 60); }
  function mueve(d) { const L = camara.planos, i = L.findIndex((q) => q.id === camara.cual); if (L.length) va(L[(i + d + L.length) % L.length].id); }
  function pinta() {
    if (!vivo) return; const L = camara.planos, p = plano(); bSolo.setAttribute('aria-pressed', solo); bSolo.classList.toggle('on', solo); if (!p) return;
    const f = L.map((q) => q.id + q.nombre).join('|'); if (f !== firma) { firma = f; chips.replaceChildren(...L.map((q) => { const b = tap(h('button', { type: 'button' }, q.corto || q.nombre), () => va(q.id), 180); b.dataset.id = q.id; return b; })); era = ''; }
    if (p.id === era && nom.textContent === p.nombre && txt.textContent === p.texto) return; const nuevo = p.id !== era; era = p.id; nom.textContent = p.nombre; txt.textContent = p.texto || ''; llama.hidden = !p.accion; if (p.accion) llama.innerHTML = `${MANO}<span></span>`, (llama.lastChild.textContent = p.accion.texto);
    for (const b of chips.children) { const on = b.dataset.id === p.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on && nuevo) chips.scrollTo({ left: b.offsetLeft - (chips.clientWidth - b.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' }); }
  }
  // Si nadie toca nada, va cambiando de grupo, y se va a lo que no hay que perderse (`ahora`) en cuanto pasa; si se mueve la cámara con el dedo, se queda donde está
  const reloj = setInterval(() => { if (document.hidden) return; const v = vista(); if (!v || v.enTribuna !== camara) { cierra(); return; } if (camara.suelta) t = 0; else t += 0.5; const p = plano(), ya = solo && !camara.suelta && camara.planos.find((q) => q.ahora); if (ya && ya.ahora !== visto) { visto = ya.ahora; if (ya.id !== camara.cual) va(ya.id, false); else t = 0; } else if (solo && t >= ((p && p.rato) || RATO)) { const L = camara.planos.filter((q) => !q.aparte), i = L.findIndex((q) => q.id === camara.cual); t = 0; if (L.length > 1) va(L[(i + 1) % L.length].id, false); } pinta(); }, 500);
  function cierra() { if (!vivo) return; vivo = false; clearInterval(reloj); altura.disconnect(); el.remove(); raiz.classList.remove('pv-tribuna'); const v = vista(); if (v && v.tribuna && v.enTribuna === camara) v.tribuna(null); alCerrar(); }
  setTimeout(pinta, 80); return { cierra, va };
}
