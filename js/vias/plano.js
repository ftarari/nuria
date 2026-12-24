// El mapa del juego de los trenes: se dibuja una vez y después solo cambia lo que toca (vías tendidas, señales y avisos).
// No sabe de turnos ni de reglas: quien lo usa le dice qué enseñar y recibe los toques.
import { h } from '../ui.js';
import { still, anim } from '../anim.js';
import { W, H, TRAZOS, LIBRE, est, vias, concesiones, encargos } from './datos.js';
import { COLOR, MARCA, maquina, vagonArriba, VAPOR, VELERO, ROSA } from './dibujos.js';

const HUECO = 15; // lo que se deja libre junto a cada estación
const NS = 'http://www.w3.org/2000/svg';
export const COMPANIA = [['#0B6B45', '#064229'], ['#EE7F1B', '#A9500A'], ['#1697AE', '#0A6172'], ['#D9437F', '#97214F']];
export const CONC = ['#B23A78', '#13808A', '#5B49B0'];

// ---------------- Por dónde va cada vía ----------------
const punto = (q, t) => { const u = 1 - t; return [u * u * q[0] + 2 * u * t * q[2] + t * t * q[4], u * u * q[1] + 2 * u * t * q[3] + t * t * q[5]]; };
const trazado = vias.map((v) => {
  const a = est[v.a], b = est[v.b], dx = b.x - a.x, dy = b.y - a.y, q = [a.x, a.y, (a.x + b.x) / 2 - dy * v.k * 2, (a.y + b.y) / 2 + dx * v.k * 2, b.x, b.y];
  const P = [], L = [0]; for (let i = 0; i <= 60; i++) { P.push(punto(q, i / 60)); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const en = (s) => { let i = 1; while (i < 60 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), A = P[i - 1], B = P[i]; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI]; };
  const paso = (L[60] - 2 * HUECO) / v.n;
  return { q, P, paso, largo: L[60], tramos: Array.from({ length: v.n }, (x, i) => en(HUECO + paso * (i + .5))) };
});
const camino = (i) => { const q = trazado[i].q.map((x) => Math.round(x * 10) / 10); return `M${q[0]} ${q[1]}Q${q[2]} ${q[3]} ${q[4]} ${q[5]}`; };
const pon = ([x, y, a], d = 0) => { const r = a * Math.PI / 180; return `translate(${(x - Math.sin(r) * d).toFixed(1)} ${(y + Math.cos(r) * d).toFixed(1)}) rotate(${a.toFixed(1)})`; };

function rotulo(s) {
  const d = 14, k = Array.isArray(s.lado) ? s.lado : { n: [0, -19, 'middle'], s: [0, 36, 'middle'], e: [19, 8, 'start'], o: [-19, 8, 'end'], ne: [d, -14, 'start'], no: [-d, -14, 'end'], se: [d, 30, 'start'], so: [-d, 30, 'end'] }[s.lado];
  const corte = s.nombre.length > 18 ? s.nombre.lastIndexOf(' ') + 1 : s.nombre.indexOf('-') + 1, x = s.x + k[0]; // los más largos, en dos líneas
  return `<text class="vi-rot" x="${x}" y="${s.y + k[1]}" text-anchor="${k[2]}">${corte ? `${s.nombre.slice(0, corte)}<tspan x="${x}" dy=".98em">${s.nombre.slice(corte)}</tspan>` : s.nombre}</text>`;
}
const libre = (v, i) => {
  const c = v.c === LIBRE ? ['#C9BFA9', '#6F6650'] : COLOR[v.c], l = trazado[i].paso - 4, claro = v.c === LIBRE || v.c === 6 || v.c === 2;
  return trazado[i].tramos.map((t) => `<g transform="${pon(t)}"><rect x="${(-l / 2).toFixed(1)}" y="-7" width="${l.toFixed(1)}" height="14" rx="3" fill="${c[0]}" stroke="${claro ? c[1] : '#fff'}" stroke-width="1.7"/>${v.c === LIBRE ? '' : `<g fill="${claro ? c[1] : '#fff'}" stroke="${claro ? c[1] : '#fff'}" stroke-width="0" opacity=".9">${MARCA[v.c]}</g>`}</g>`).join('');
};

const FONDO = `<image href="vias/relieve.webp" width="${W}" height="${H}" preserveAspectRatio="none"/><path d="${TRAZOS.fuera}" class="vi-fuera"/>`
  + `<g class="vi-rios">${Object.values(TRAZOS.rios).map((d) => `<path d="${d}"/>`).join('')}</g><path d="${TRAZOS.borde}" class="vi-borde"/><path d="${TRAZOS.raya}" class="vi-raya"/>`
  + `<path d="${TRAZOS.mar}" fill="url(#vi-mar)"/><g class="vi-olas"><path d="${TRAZOS.costa}"/><path d="${TRAZOS.costa}"/><path d="${TRAZOS.costa}"/></g>`
  + `<g transform="translate(92 955)">${VAPOR}</g><g transform="translate(640 985)">${VELERO}</g><g transform="translate(930 985)">${ROSA}</g>`
  + `<g class="vi-letras"><text x="18" y="1052">Océano Atlántico</text><text x="700" y="950">Mar de Alborán</text><text x="22" y="455" transform="rotate(-78 22 455)" class="t">Portugal</text></g>`;

// tocar({ v }) o tocar({ s }): vía o estación tocada; tocar(null), en ningún sitio · colores: el de cada compañía, [principal, oscuro]
export function plano(tocar, colores) {
  const box = h('div', { class: 'vi-mapa' });
  // Tres capas: el fondo, que no cambia; el brillo de las vías que se pueden tender, que late sin volver a dibujar nada; y lo demás
  const hoja = (dentro, mas = 'aria-hidden="true"') => `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" ${mas}>${dentro}</svg>`;
  box.innerHTML = hoja(`<defs><linearGradient id="vi-mar" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#A9CBD3"/><stop offset="1" stop-color="#8DB8C5"/></linearGradient></defs>${FONDO}`)
    + hoja(vias.map((v, i) => `<path d="${camino(i)}"/>`).join(''), 'class="vi-brillo" aria-hidden="true"')
    + hoja(`<g class="vi-cama">${vias.map((v, i) => `<path d="${camino(i)}"/>`).join('')}</g><g class="vi-luz"></g>`
    + `<g class="vi-vias">${vias.map((v, i) => `<g class="vi-v" data-v="${i}"><g class="l">${libre(v, i)}</g></g>`).join('')}</g><g class="vi-trenes"></g>`
    + `<g class="vi-ests">${est.map((s, i) => `<g class="vi-e${s.id === 'gua' ? ' gua' : ''}" data-e="${i}" transform="translate(${s.x} ${s.y})"><circle class="aro" r="21"/><circle class="p" r="10.5"/><circle class="q" r="4"/></g>`).join('')}</g><g class="vi-rots">${est.map(rotulo).join('')}</g><g class="vi-ban"></g>`, 'role="img" aria-label="Mapa de Andalucía y Extremadura con las vías de tren"');
  const svg = box.lastElementChild, brillo = [...box.children[1].children], $ = (s) => svg.querySelector(s), gv = [...svg.querySelectorAll('.vi-v')], ge = [...svg.querySelectorAll('.vi-e')], rot = [...svg.querySelectorAll('.vi-rot')], cama = [...$('.vi-cama').children];
  const trenes = $('.vi-trenes'), hechos = new Map();

  box.addEventListener('click', (e) => {
    const r = svg.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    let v = -1, dv = 30 * k, s = -1, ds = 17 * k;
    trazado.forEach((t, i) => { for (const p of t.P.slice(8, 53)) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < dv) { dv = d; v = i; } } });
    est.forEach((t, i) => { const d = Math.hypot(t.x - x, t.y - y); if (d < ds) { ds = d; s = i; } });
    tocar(s >= 0 && ds < dv ? { s } : v >= 0 ? { v } : null);
  });

  // Tren de la compañía p sobre la vía v. lado: 0 si va solo; -1 y 1 si son dos, uno junto al otro
  function tren(v, p, lado) {
    const [c, o] = colores[p], l = trazado[v].paso - 2.5, g = document.createElementNS(NS, 'g'), d = lado * 9.5;
    g.setAttribute('class', 'vi-t'); g.dataset.k = v + ':' + p;
    const n = vias[v].n; let a = '';
    trazado[v].tramos.forEach((t, i) => { a += `<g class="w"><g transform="${pon(t, d)}${lado ? ' scale(1 .82)' : ''}">${i === n - 1 ? maquina(l, c, o) : vagonArriba(l, c, o)}</g></g>`; });
    g.innerHTML = a;
    return g;
  }
  const api = {
    el: box, svg,
    // Vías tendidas: q es e.via. nuevo: [vía, jugador] que se acaba de tender, para que entre el tren
    vias(q, nuevo = null) {
      const ya = new Set(); let anima = null;
      q.forEach((l, v) => {
        gv[v].classList.toggle('hecha', l.length > 0);
        cama[v].classList.toggle('una', l.length === 1); cama[v].style.stroke = l.length === 1 ? colores[l[0]][1] : '';
        l.forEach((p, i) => { const k = `${v}:${p}:${l.length}`; ya.add(k); if (!hechos.has(k)) { const g = tren(v, p, l.length > 1 ? (i ? 1 : -1) : 0); hechos.set(k, g); trenes.append(g); if (nuevo && nuevo[0] === v && nuevo[1] === p) anima = g; } });
      });
      for (const [k, g] of hechos) if (!ya.has(k)) { g.remove(); hechos.delete(k); }
      if (!anima || still()) return Promise.resolve();
      return Promise.all([...anima.children].map((w, i) => anim(w, [{ opacity: 0, translate: '0px -26px' }, { opacity: 1, translate: '0px 0px' }], { duration: 300, delay: i * 90, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.6,1)' })));
    },
    puede(l) { const s = new Set(l); cama.forEach((g, v) => { g.classList.toggle('puede', s.has(v)); brillo[v].classList.toggle('puede', s.has(v)); }); },
    marca(v) { gv.forEach((g, i) => { g.classList.toggle('sel', i === v); cama[i].classList.toggle('sel', i === v); }); svg.classList.toggle('consel', v != null); },
    // Camino iluminado (vías) y estaciones que se señalan, con el nombre destacado
    luz(l = [], s = [], color = '#fff') { $('.vi-luz').innerHTML = l.map((v) => `<path d="${camino(v)}" style="stroke:${color}"/>`).join(''); ge.forEach((g, i) => g.classList.toggle('on', s.includes(i))); rot.forEach((g, i) => g.classList.toggle('on', s.includes(i))); svg.style.setProperty('--luz', color); },
    // Las estaciones de los encargos por cumplir llevan un aro; las de las concesiones, una bandera
    encargos(l, color) { const s = new Set(l.flatMap((i) => [encargos[i].a, encargos[i].b])); ge.forEach((g, i) => g.classList.toggle('mia', s.has(i))); svg.style.setProperty('--mia', color); },
    conc(l) { $('.vi-ban').innerHTML = l.map((c, k) => concesiones[c.i].est.map((s) => `<g class="b${c.de >= 0 ? ' dada' : ''}" transform="translate(${est[s].x + 1} ${est[s].y - 2})"><path d="M0 0V-31" stroke="#fff" stroke-width="5"/><path d="M0 0V-31" stroke="#4A4335" stroke-width="2.2"/><path d="M0-31h20l-5.5 6.5L20-18H0z" fill="${c.de >= 0 ? colores[c.de][0] : CONC[k]}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></g>`).join('')).join(''); },
    zoom(k) { svg.style.setProperty('--k', String(Math.pow(k, -.62))); },
    centro(v) { const [x, y] = trazado[v].tramos[Math.floor(vias[v].n / 2)], r = svg.getBoundingClientRect(), k = r.width / W; return { left: r.left + x * k - 10, top: r.top + y * k - 10, width: 20, height: 20 }; },
    tren: (v) => [...trenes.children].filter((g) => g.dataset.k.startsWith(v + ':')).pop(),
  };
  return api;
}
// Dibujo pequeño del mapa con dos estaciones unidas, para la ficha de un encargo
export const planito = (a, b, color = '#0B6B45') => { const A = est[a], B = est[b], mx = (A.x + B.x) / 2 - (B.y - A.y) * .12, my = (A.y + B.y) / 2 + (B.x - A.x) * .12; return `<svg class="vi-mini" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M-9-9h1018v1093H-9z" fill="#EFE8D2"/><path d="${TRAZOS.fuera}" fill="#fff" opacity=".6"/><path d="${TRAZOS.mar}" fill="#A9CBD3"/><path d="M${A.x} ${A.y}Q${mx} ${my} ${B.x} ${B.y}" fill="none" stroke="${color}" stroke-width="30" stroke-dasharray="52 26" stroke-linecap="butt"/><g fill="#fff" stroke="${color}" stroke-width="24"><circle cx="${A.x}" cy="${A.y}" r="42"/><circle cx="${B.x}" cy="${B.y}" r="42"/></g></svg>`; };
