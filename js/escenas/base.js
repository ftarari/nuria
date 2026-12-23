// Escenas dibujadas para «Las diferencias», «Colorear por números» y el puzle: ilustraciones propias, en vector.
// Cada escena es { id, theme, label, W, H, draw(o), dif }.
//   draw(o) devuelve el dibujo (SVG). o(clave, valor) da el valor de una pieza: el suyo, o el que cambie una diferencia.
//   dif es la lista de cambios posibles: [clave, valor nuevo, dificultad (1 se ve bien · 2 · 3 sutil), qué es]
//   Lo que cambia va dentro de G(clave, …), y de ahí sale el sitio donde hay que tocar.
export const f1 = (n) => +(+n).toFixed(1);
export const R = (x, y, w, h, f, r = 0, ex = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"${r ? ` rx="${r}"` : ''} fill="${f}" ${ex}/>`;
export const C = (x, y, r, f, ex = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}" ${ex}/>`;
export const E = (x, y, a, b, f, ex = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(a)}" ry="${f1(b)}" fill="${f}" ${ex}/>`;
export const P = (d, f, ex = '') => `<path d="${d}" fill="${f}" ${ex}/>`;
export const L = (d, s, w = 3, ex = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
// Grupo que puede cambiar: su sitio en la pantalla es el de la diferencia
export const G = (k, body) => (body ? `<g data-d="${k}">${body}</g>` : '');
export const T = (x, y, s, body, flip = false, rot = 0) => `<g transform="translate(${f1(x)} ${f1(y)})${rot ? ` rotate(${rot})` : ''} scale(${flip ? -s : s} ${s})">${body}</g>`;
export const txt = (x, y, s, f, t, ex = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="600" ${ex}>${t}</text>`;
export const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
// Azar repetible, para hojas, tejas y piedras
export const seq = (s) => () => ((s = (s * 9301 + 49297) % 233280) / 233280);
export const lin = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// ---- Cosas que salen en varias escenas (0,0 = punto de apoyo en el suelo) ----
export const sombra = (x, y, a, b = a * .22, op = .16) => E(x, y, a, b, '#3A2E1E', `opacity="${op}"`);

// Maceta con flores
export const maceta = (x, y, s, flor = '#C8323C', pot = '#B9603A', n = 7) => {
  const r = seq(Math.round(x * 7 + y)); let b = P('M-18-26H18L13 0H-13Z', pot) + R(-21, -32, 42, 8, '#CF7A50', 2);
  b += times(9, (i) => E(-20 + i * 5, -40 - r() * 12, 8, 6, i % 2 ? '#3E7F4A' : '#569A5C'));
  b += times(n, () => C(-20 + r() * 40, -40 - r() * 20, 5, flor));
  return T(x, y, s, b);
};
// Naranjo
export const naranjo = (x, y, s, frutas = '#F08A24', n = 14, verde = ['#2F6B3C', '#3F8349', '#56995A']) => {
  const r = seq(Math.round(x * 3 + 11));
  let b = P('M-9 0L-6-92H7L10 0Z', '#7A5638') + P('M-2 0L0-92H7L10 0Z', '#664629');
  b += C(0, -150, 66, verde[0]) + C(-38, -128, 42, verde[0]) + C(40, -130, 44, verde[0]) + C(-22, -166, 48, verde[1]) + C(26, -158, 46, verde[1]) + C(-6, -182, 34, verde[2]) + C(-44, -142, 24, verde[1]) + C(38, -178, 22, verde[2]);
  b += times(n, () => { const a = r() * 6.28, d = 12 + r() * 58; return C(Math.cos(a) * d * 1.05, -148 + Math.sin(a) * d * .82, 7.5, frutas); });
  return T(x, y, s, b);
};
export const cipres = (x, y, s, c = '#2E5E3E') => T(x, y, s, R(-5, -20, 10, 20, '#6B4B30') + P('M0-210C24-150 30-60 18-16H-18C-30-60-24-150 0-210Z', c) + P('M0-210C24-150 30-60 18-16H4C12-80 10-150 0-210Z', '#24503A'));
export const palmera = (x, y, s) => { let b = P('M-9 0C-4-70-2-130 4-190H14C8-130 8-60 11 0Z', '#94704A') + times(9, (i) => L(`M-7 ${-14 - i * 20}h17`, '#7A5836', 3)); for (const [a, l] of [[-170, 88], [-145, 92], [-115, 84], [-88, 78], [-60, 86], [-32, 92], [-8, 88], [18, 74], [162, 74]]) { const q = a * Math.PI / 180, X = Math.cos(q) * l, Y = Math.sin(q) * l; b += P(`M8-190Q${8 + X * .5} ${-190 + Y * .75 - 26} ${8 + X} ${-190 + Y * .7 + 14}Q${8 + X * .45} ${-190 + Y * .5 + 8} 8-184Z`, a % 2 ? '#3C7D48' : '#2F6B3C'); } b += times(6, (i) => C(-4 + i * 4, -178 + (i % 3) * 5, 5, '#D9912E')); return T(x, y, s, b); };
export const nube = (x, y, s, c = '#FFFFFF') => T(x, y, s, P('M-70 0C-92 0-92-30-66-32C-62-58-26-62-14-44C2-66 44-56 42-32C70-34 76 0 50 0Z', c));
export const farola = (x, y, s, luz = '#FFE7A3', c = '#23352C') => T(x, y, s, R(-4, -170, 8, 170, c) + P('M-14 0H14L8-14H-8Z', c) + R(-8, -60, 16, 6, c, 2) + L('M0-168C0-190 26-190 26-176M0-168C0-190-26-190-26-176', c, 5) + [-26, 26].map((d) => P(`M${d - 9}-176H${d + 9}L${d + 6}-150H${d - 6}Z`, luz) + P(`M${d - 11}-177H${d + 11}L${d}-188Z`, c)).join('') + P('M-10-196H10L7-168H-7Z', luz) + P('M-12-197H12L0-210Z', c));
export const paloma = (x, y, s, c = '#8C97A6', flip = false) => T(x, y, s, P('M-22-8C-14-22 6-24 14-12L30-14L16-4C6 4-12 2-22-8Z', c) + C(-20, -13, 6.5, '#6F7B8C') + P('M-26-13l-7 2 7 2z', '#D9912E') + P('M-6-16C4-18 14-12 18-8C8-4-2-6-6-16Z', '#727E8F') + L('M-4 0v6M2 0v6', '#C8643C', 2) + C(-21, -14, 1.4, '#1B2330'), flip);
export const golondrina = (x, y, s, c = '#26364A') => T(x, y, s, P('M0 0C-14-16-34-18-46-10C-30-10-16-2-8 8L-20 22L0 12L20 22L8 8C16-2 30-10 46-10C34-18 14-16 0 0Z', c));
export const gato = (x, y, s, c = '#D98A3D', flip = false) => T(x, y, s, L('M24-10C44-12 46-40 34-46', c, 8) + P('M-14 0C-18-30-8-44 6-44C24-44 30-16 28 0Z', c) + C(-6, -52, 16, c) + P('M-20-58L-20-76L-8-66ZM-2-67L10-75L9-57Z', c) + C(-12, -54, 2.2, '#22301F') + C(-1, -54, 2.2, '#22301F') + P('M-9-49h5l-2.5 3z', '#7A3A2E') + L('M-10 0v-14M4 0v-14', '#00000022', 3), flip);
export const perro = (x, y, s, c = '#A9713F', flip = false, col = '#C8323C') => T(x, y, s, L('M40-44C54-52 56-66 52-74', c, 7) + P('M-26-52H34C46-52 46-28 40-24V0H28V-22H-10V0H-22V-26C-30-32-30-46-26-52Z', c) + P('M-30-52C-32-74-10-80-4-66L-6-44H-24Z', c) + P('M-52-62C-52-72-30-78-16-74V-54C-30-50-50-52-52-62Z', c) + P('M-14-78C-4-80 2-66-2-52C-12-54-16-66-14-78Z', '#7E4F28') + C(-51, -63, 4, '#2B211A') + C(-30, -66, 2.4, '#2B211A') + P('M-22-50L-2-46L-3-39L-24-43Z', col), flip);
// Persona de pie, sencilla. p: piel, pelo, ropa, falda o pantalón…
export const persona = (x, y, s, p = {}) => {
  const { piel = '#E9B98F', pelo = '#4A3324', ropa = '#2E6E9E', bajo = '#33415A', zap = '#2B2A2E', falda = false, flip = false, brazo = 0, largo = false, gorro = null, cana = false, extra = '' } = p;
  let b = '';
  if (falda) b += R(-11, -34, 8, 32, piel, 3) + R(4, -34, 8, 32, piel, 3) + P('M-17-92H17L27-28H-27Z', bajo); else b += P('M-17-86H17L15-4H3L0-60L-3-4H-15Z', bajo);
  b += P('M-17 0C-17-8-2-8-2 0ZM3 0C3-8 18-8 18 0Z', zap);
  if (largo) b += P('M-17-176C-22-150-20-132-14-126H14C20-132 22-150 17-176Z', pelo);
  b += P('M-19-134C-14-142 14-142 19-134L20-84H-20Z', ropa);
  const arm = (d) => (brazo === d || brazo === 2 ? L(`M${d * 18}-130L${d * 36}-150L${d * 34}-176`, ropa, 10) + C(d * 34, -181, 6, piel) : L(`M${d * 19}-130L${d * 25}-108L${d * 21}-86`, ropa, 10) + C(d * 21, -80, 6, piel));
  b += arm(-1) + arm(1);
  b += R(-5, -148, 10, 14, piel, 3) + C(0, -160, 16, piel);
  if (!cana) b += P('M-17-158C-20-182 20-184 17-158C12-168 2-172-4-170C-10-168-14-164-17-158Z', pelo);
  else b += P('M-17-158C-18-172-12-176-10-170C-13-166-14-162-17-158ZM17-158C18-172 12-176 10-170C13-166 14-162 17-158Z', pelo);
  if (gorro) b += P('M-24-168H24L18-172C16-188-16-188-18-172Z', gorro);
  b += C(-5.5, -158, 1.7, '#2B211A') + C(5.5, -158, 1.7, '#2B211A') + L('M-4-151q4 3 8 0', '#A8543C', 1.8) + extra;
  return T(x, y, s, b, flip);
};
// Casa andaluza: pared, zócalo, tejado de tejas
export const tejas = (x, y, w, c = '#C4683F', d = '#A9532F', n = 0) => { const k = n || Math.round(w / 18), q = w / k; return R(x, y, w, 12, d) + times(k, (i) => P(`M${f1(x + i * q)} ${y + 14}V${y}Q${f1(x + (i + .5) * q)} ${y - 9} ${f1(x + (i + 1) * q)} ${y}V${y + 14}Q${f1(x + (i + .5) * q)} ${y + 6} ${f1(x + i * q)} ${y + 14}Z`, c)); };
export const reja = (x, y, w, h, c = '#2B3A33') => times(Math.round(w / 9) + 1, (i) => R(x + i * (w / Math.round(w / 9)) - 1.2, y, 2.4, h, c)) + R(x - 3, y + h * .3, w + 6, 3, c) + R(x - 3, y + h * .7, w + 6, 3, c);
export const ventana = (x, y, w, h, { marco = '#FFFFFF', vidrio = '#6F93A8', rej = true, borde = '#E3B04B' } = {}) => R(x - 9, y - 9, w + 18, h + 16, borde, 2) + R(x, y, w, h, vidrio) + R(x, y, w * .5, h, '#89AABB') + R(x + w / 2 - 2, y, 4, h, marco) + R(x, y + h * .45, w, 4, marco) + (rej ? reja(x, y, w, h) : '') + R(x - 13, y + h + 5, w + 26, 7, '#F4EBD6', 2);
export const balcon = (x, y, w, c = '#25332C') => R(x - 8, y, w + 16, 7, '#D9CDB4', 2) + R(x - 6, y - 46, w + 12, 4, c) + R(x - 6, y - 6, w + 12, 4, c) + times(Math.round(w / 9) + 1, (i) => R(x - 5 + i * ((w + 8) / Math.round(w / 9)), y - 44, 2.4, 40, c));
export const puerta = (x, y, w, h, c = '#6B4326', borde = '#E3B04B') => R(x - 10, y - h - 10, w + 20, h + 10, borde, 2) + R(x, y - h, w, h, c) + R(x + 6, y - h + 8, w / 2 - 9, h * .4, '#00000022') + R(x + w / 2 + 3, y - h + 8, w / 2 - 9, h * .4, '#00000022') + R(x + 6, y - h * .5, w / 2 - 9, h * .44, '#00000022') + R(x + w / 2 + 3, y - h * .5, w / 2 - 9, h * .44, '#00000022') + R(x + w / 2 - 1, y - h, 2, h, '#00000055') + C(x + w / 2 - 6, y - h * .5, 3, '#E9C66B') + C(x + w / 2 + 6, y - h * .5, 3, '#E9C66B');
