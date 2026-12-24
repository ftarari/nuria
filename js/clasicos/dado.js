// Un dado de verdad: un cubo que rueda y se para enseñando la cara que ha salido. Lo que sale lo deciden las reglas; aquí solo se ve.
import { h, tap } from '../ui.js';
import { still } from '../anim.js';
import { suenaDado } from '../efectos.js';

const PUNTOS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
// Cómo está girada cada cara en el cubo, y el giro del cubo que la pone de frente. Las caras opuestas suman siete
const CARA = { 1: [0, 0], 6: [0, 180], 2: [90, 0], 5: [-90, 0], 3: [0, 90], 4: [0, -90] };
export function dado() {
  const cubo = h('span', { class: 'cubo' }, ...Object.keys(CARA).map((n) => {
    const [x, y] = CARA[n], c = h('i', { class: 'dc' }, ...PUNTOS[n].map(([a, b]) => h('u', { style: { left: 25 + a * 25 + '%', top: 25 + b * 25 + '%' } })));
    c.style.transform = `rotateX(${x}deg) rotateY(${y}deg) translateZ(var(--mz))`;
    return c;
  }));
  const el = h('span', { class: 'dado', 'aria-hidden': 'true' }, h('span', { class: 'ds' }), cubo);
  let vx = 0, vy = 0;
  // Los ejes van al revés que en la cara: girar el cubo -x, -y trae esa cara al frente. Un poco ladeado, para que se vea que es un cubo
  const gira = (x, y) => `rotateX(${x - 13}deg) rotateY(${y + 15}deg)`;
  el.pon = (n) => { const [x, y] = CARA[n] || CARA[1]; vx = -x; vy = -y; cubo.style.transform = gira(vx, vy); el.dataset.n = n; };
  el.tira = async (n, ms = 620) => {
    const [x, y] = CARA[n], x0 = vx, y0 = vy, vuelta = (a, d) => a + Math.ceil((d - a) / 360 + 1) * 360;
    const x1 = -x + vuelta(0, x0 + x), y1 = -y + vuelta(0, y0 + y);
    el.pon(n);
    if (still() || !cubo.animate) return;
    suenaDado();
    const s = Math.random() < .5 ? -1 : 1;
    el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${s * 14}% -62%`, rotate: `${s * 16}deg`, offset: .32, easing: 'cubic-bezier(.5,0,.8,.6)' }, { translate: `${s * 6}% 0`, rotate: `${s * 5}deg`, offset: .62, easing: 'cubic-bezier(.2,.6,.4,1)' }, { translate: `${s * 2}% -14%`, rotate: '0deg', offset: .8, easing: 'cubic-bezier(.5,0,.8,.6)' }, { translate: '0 0', rotate: '0deg' }], { duration: ms, easing: 'cubic-bezier(.2,.7,.4,1)' });
    try { await cubo.animate([{ transform: gira(x0, y0) }, { transform: gira(x1, y1) }], { duration: ms, easing: 'cubic-bezier(.18,.7,.3,1)' }).finished; } catch (e) { /* se ha quitado */ }
  };
  el.pon(1);
  return el;
}

// Los dados de cada jugador, en su tarjeta: se tiran tocándola (o con la barra espaciadora). cuantos: uno o dos cada uno
//   pide(i): espera a que tire el sitio i, y entonces llama a alTirar(); con null, nadie · tira(i, valores, ms) · pon(i, valores)
//   gasta(i, [sí o no]): apaga los que ya se han jugado · quita()
export function dadosDe(g, cuantos, alTirar) {
  const D = {}; let espera = null;
  const ya = (i) => { if (espera === i) { espera = null; alTirar(); } };
  for (const i of g.juegan) {
    D[i] = Array.from({ length: cuantos }, dado);
    g.hueco(i).append(h('button', { class: 'me-tira', type: 'button', 'aria-label': `Tirar ${cuantos > 1 ? 'los dados' : 'el dado'} de ${g.nombre(i)}` }, ...D[i]));
    tap(g.tarjeta(i), () => ya(i), 120);
    D[i].forEach((d) => d.pon(5));
  }
  const tecla = (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && espera != null && !ev.target.closest('button,input')) { ev.preventDefault(); ya(espera); } };
  addEventListener('keydown', tecla);
  return {
    pide(i) { espera = i; for (const x of g.juegan) g.tarjeta(x).classList.toggle('toca', x === i); },
    tira: (i, v, ms) => Promise.all(D[i].map((d, k) => d.tira(v[k], ms * (1 + k * .16)))),
    pon: (i, v) => D[i].forEach((d, k) => d.pon(v[k] || 5)),
    gasta: (i, l) => D[i].forEach((d, k) => d.classList.toggle('gastado', !!l[k])),
    quita: () => removeEventListener('keydown', tecla),
  };
}
