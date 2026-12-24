// Un pentagrama pequeño para las lecciones, dibujado aquí mismo para que funcione siempre sin conexión.
// Los signos son de la letra musical Leipzig (Verovio, licencia SIL OFL 1.1): 1000 unidades son cuatro espacios.
const S = {
  clave: 'M 441 -245 Q 407 -251 365 -251 Q 278 -251 235 -231 Q 103 -168 48 -77 Q 7 -8 0 99 Q 0 102 0 108 Q -1 115 -1 118 Q -1 200 44 288 Q 88 374 154 436 Q 227 504 307 563 Q 300 601 294 655 Q 289 709 289 744 Q 289 831 304 884 Q 318 937 358 1001 Q 410 1083 447 1083 Q 477 1083 516 991 Q 554 901 557 832 L 557 817 Q 557 740 542 690 Q 527 640 490 576 Q 436 493 392 458 Q 379 449 355 429 L 386 248 Q 402 250 414 250 Q 500 250 547 215 Q 636 150 645 31 Q 646 24 646 9 Q 646 -78 594 -142 Q 542 -207 465 -239 Q 469 -264 473 -292 Q 477 -320 482 -352 Q 487 -383 490 -401 Q 496 -438 496 -481 Q 496 -525 482 -551 Q 429 -648 324 -654 Q 322 -654 316 -654 Q 310 -655 308 -655 Q 257 -655 200 -628 Q 124 -592 120 -523 L 120 -512 Q 120 -468 140 -436 Q 166 -395 219 -392 L 225 -392 Q 261 -392 290 -418 Q 319 -445 322 -479 L 322 -488 Q 322 -564 217 -594 Q 242 -630 319 -630 Q 363 -630 401 -604 Q 439 -579 459 -545 Q 472 -522 472 -471 Q 472 -435 467 -404 Q 463 -378 454 -325 Q 445 -272 441 -245 Z M 461 939 Q 427 939 400 910 Q 373 882 358 838 Q 342 793 334 745 Q 326 697 326 653 Q 326 620 331 582 Q 404 639 458 710 Q 518 790 518 850 L 518 858 Q 512 939 463 939 L 461 939 Z M 406 119 L 460 -207 Q 570 -169 570 -46 Q 570 -31 569 -23 Q 559 119 418 119 L 406 119 Z M 382 117 Q 326 115 290 82 Q 254 50 254 -3 L 254 -10 Q 255 -43 279 -78 Q 303 -112 329 -125 Q 322 -129 319 -135 Q 206 -82 196 37 L 196 48 Q 196 95 222 137 Q 247 179 284 207 Q 318 232 362 243 L 333 413 Q 298 391 241 340 Q 168 276 132 221 Q 65 118 65 39 L 65 26 Q 73 -78 158 -150 Q 244 -223 361 -223 Q 398 -223 436 -214 Q 425 -148 404 -23 Q 384 102 382 117 Z',
  negra: 'M 0 -39 Q 0 20 56 76 Q 112 133 200 133 Q 250 133 282 107 Q 314 81 314 38 Q 314 -26 246 -80 Q 179 -133 96 -133 Q 0 -133 0 -39 Z',
  blanca: 'M 278 64 Q 278 81 266 92 Q 254 103 235 103 Q 215 103 194 93 Q 29 10 29 -63 Q 33 -82 43 -88 Q 53 -95 78 -95 Q 134 -86 206 -34 Q 278 19 278 64 Z M 0 -36 Q 0 23 56 80 Q 112 138 200 138 Q 250 138 282 111 Q 314 84 314 41 Q 314 -23 246 -78 Q 179 -132 96 -132 Q 0 -132 0 -36 Z',
  redonda: 'M 198 133 Q 281 133 343 98 Q 405 62 405 0 Q 405 -64 337 -98 Q 269 -133 178 -133 Q 99 -133 50 -98 Q 0 -63 0 0 Q 0 63 57 98 Q 114 133 198 133 Z M 293 -21 Q 293 -1 285 23 Q 274 53 252 77 Q 222 108 184 108 L 164 106 Q 141 98 128 78 Q 125 71 120 54 Q 117 44 117 27 Q 117 4 126 -30 Q 135 -63 160 -85 Q 183 -108 222 -108 Q 224 -108 240 -106 Q 268 -99 280 -76 Q 293 -52 293 -21 Z',
  corUp: 'M 179 -646 Q 209 -587 225 -544 Q 255 -462 255 -406 Q 255 -332 207 -280 Q 159 -228 87 -206 Q 79 -204 0 -190 L 0 0 L 22 0 Q 25 0 34 -16 Q 44 -32 60 -56 Q 77 -80 93 -95 Q 99 -100 154 -151 Q 276 -265 276 -392 Q 276 -464 241 -555 Q 208 -640 175 -687 Q 167 -694 162 -694 Q 157 -694 157 -689 L 161 -679 Q 161 -678 165 -672 Q 169 -665 173 -657 Q 177 -649 179 -646 Z',
  corDn: 'M 179 646 Q 177 649 173 657 Q 169 665 165 672 Q 161 678 161 679 L 157 689 Q 157 694 162 694 Q 167 694 175 687 Q 208 640 241 555 Q 276 464 276 392 Q 276 265 154 151 Q 99 100 93 95 Q 77 80 60 56 Q 44 32 34 16 Q 25 0 22 0 L 0 0 L 0 190 Q 79 204 87 206 Q 159 228 207 280 Q 255 332 255 406 Q 255 462 225 544 Q 209 587 179 646 Z',
  sos: 'M 136 186 L 136 355 L 153 355 L 153 191 L 197 205 L 197 114 L 153 100 L 153 -65 L 197 -53 L 197 -144 L 153 -157 L 153 -312 L 136 -312 L 136 -162 L 60 -184 L 60 -339 L 43 -339 L 43 -190 L 0 -203 L 0 -113 L 43 -99 L 43 68 L 0 54 L 0 146 L 43 159 L 43 328 L 60 328 L 60 165 L 136 186 Z M 60 73 L 60 -94 L 136 -72 L 136 96 L 60 73 Z',
  bem: 'M 20 110 Q 74 137 113 137 Q 142 137 167 124 Q 190 112 194 86 L 198 61 Q 198 22 153 -28 Q 104 -81 88 -96 L 0 -175 L 0 469 L 20 469 L 20 110 Z M 90 106 Q 54 106 20 77 L 20 -117 Q 63 -74 91 -33 Q 123 16 123 51 Q 123 56 124 63 Q 124 70 124 71 Q 124 89 113 101 L 105 104 L 90 106 Z',
  bec: 'M 0 -188 L 0 351 L 18 351 L 18 160 L 157 182 Q 157 182 157 -351 L 140 -351 L 140 -165 L 0 -188 Z M 18 -100 L 140 -83 L 140 93 L 18 74 L 18 -100 Z',
  sRedonda: 'M 0 -115 L 0 -10 Q 0 -3 2 -2 Q 3 0 10 0 L 290 0 Q 297 0 298 -2 Q 300 -3 300 -10 L 300 -115 Q 300 -122 298 -124 Q 297 -125 290 -125 L 10 -125 Q 3 -125 2 -124 Q 0 -122 0 -115 Z',
  sBlanca: 'M 0 10 L 0 115 Q 0 122 2 124 Q 3 125 10 125 L 290 125 Q 297 125 298 124 Q 300 122 300 115 L 300 10 Q 300 3 298 2 Q 297 0 290 0 L 10 0 Q 3 0 2 2 Q 0 3 0 10 Z',
  sNegra: 'M 107 292 Q 85 333 55 363 Q 55 363 55 366 L 53 368 Q 57 372 59 372 Q 77 372 99 352 Q 105 346 117 336 Q 129 325 150 306 Q 170 287 188 271 Q 203 257 216 243 Q 229 229 234 224 Q 241 217 244 210 Q 252 199 252 183 Q 252 154 216 122 Q 177 90 166 73 Q 159 62 155 49 Q 150 34 145 -1 Q 163 -59 204 -122 Q 231 -163 305 -251 Q 294 -251 251 -231 L 189 -202 L 168 -196 L 145 -195 Q 108 -195 85 -225 L 81 -239 L 80 -251 Q 80 -284 119 -329 Q 131 -343 145 -355 Q 172 -379 173 -385 L 170 -388 Q 155 -381 145 -373 Q 138 -371 100 -347 Q 67 -328 37 -296 Q 0 -255 0 -225 Q 0 -130 80 -130 Q 140 -130 216 -182 Q 186 -141 161 -116 Q 138 -93 88 -51 Q 45 -16 30 2 Q 14 22 12 41 Q 125 137 125 224 Q 125 259 107 292 Z',
  sCorchea: 'M 0 123 Q 5 148 24 164 Q 42 180 69 183 Q 110 179 122 154 Q 126 146 132 132 Q 132 108 121 97 Q 114 86 81 77 L 93 74 L 108 73 Q 140 73 176 90 Q 211 106 230 129 Q 244 144 254 171 Q 257 172 264 173 Q 272 174 276 174 L 136 -250 L 100 -250 L 211 80 Q 193 69 158 64 L 106 56 L 96 56 L 76 57 Q 76 57 74 58 Q 71 59 66 60 Q 61 62 55 63 Q 0 76 0 123 Z',
  n2: 'M 124 -185 Q 106 -185 86 -200 Q 66 -216 59 -250 L 23 -250 L 20 -220 Q 20 -184 38 -157 Q 52 -133 77 -114 L 198 -32 L 235 -3 Q 256 12 273 51 Q 291 87 291 121 Q 291 157 270 183 Q 248 209 197 209 Q 165 209 147 201 Q 125 193 121 179 Q 125 167 131 161 L 155 144 Q 169 136 182 123 Q 189 113 189 96 Q 189 39 110 22 Q 83 22 58 46 Q 34 70 34 116 Q 34 168 90 210 Q 147 251 231 251 Q 254 251 278 247 Q 301 243 326 232 Q 350 221 369 205 Q 388 189 400 162 Q 412 135 412 101 Q 412 21 299 -32 L 208 -73 Q 168 -90 151 -110 L 200 -103 Q 248 -103 293 -124 Q 338 -144 348 -144 Q 378 -144 387 -83 L 422 -83 Q 422 -137 412 -173 Q 401 -209 382 -224 Q 363 -240 346 -246 Q 329 -251 308 -251 Q 243 -251 229 -244 L 239 -244 L 211 -227 Q 161 -189 124 -185 Z',
  n3: 'M 208 250 Q 281 250 333 216 Q 385 182 385 134 Q 385 30 267 9 Q 315 5 354 -26 Q 392 -57 392 -107 Q 392 -154 361 -185 Q 331 -218 283 -234 L 233 -245 Q 198 -252 178 -252 Q 112 -252 65 -214 Q 46 -202 31 -180 Q 20 -160 20 -142 Q 20 -108 39 -84 Q 58 -59 88 -59 L 91 -61 Q 132 -61 149 -82 Q 166 -104 166 -131 Q 166 -141 154 -162 Q 141 -182 140 -188 Q 150 -213 177 -213 Q 213 -213 242 -192 Q 271 -170 271 -135 Q 271 -10 133 -10 L 133 26 Q 200 26 232 48 Q 264 69 264 124 Q 264 164 240 188 Q 215 212 177 212 Q 138 212 126 190 Q 131 183 144 176 Q 156 168 163 156 Q 170 144 170 120 Q 170 93 148 76 Q 126 58 99 58 Q 76 58 53 76 Q 30 94 30 134 Q 30 189 86 220 Q 142 250 208 250 Z',
  n4: 'M 20 -78 Q 82 -7 110 64 Q 139 136 154 251 L 324 251 Q 315 229 278 173 Q 240 117 225 100 L 141 3 Q 88 -55 61 -78 L 223 -78 L 223 24 L 350 147 L 350 -78 L 407 -78 L 407 -117 L 350 -117 L 350 -151 Q 350 -216 407 -216 L 407 -250 L 163 -250 L 163 -214 Q 197 -214 210 -197 Q 223 -180 223 -144 L 223 -117 L 20 -117 L 20 -78 Z',
  n6: 'M 284 -91 Q 284 -60 264 -30 Q 244 1 217 1 Q 191 1 172 -33 Q 152 -67 152 -110 Q 152 -152 170 -183 Q 188 -214 220 -214 Q 252 -214 268 -176 Q 284 -139 284 -91 Z M 230 214 Q 195 214 168 172 Q 140 131 140 30 L 142 -6 Q 202 30 262 30 Q 323 30 362 -4 Q 402 -37 402 -91 Q 402 -161 345 -206 Q 288 -250 220 -250 Q 164 -250 122 -222 Q 80 -195 60 -154 Q 39 -112 30 -74 Q 20 -37 20 -6 Q 20 26 27 65 L 37 100 Q 66 196 135 226 Q 187 250 238 250 Q 302 250 341 216 Q 380 181 380 145 Q 380 107 356 90 Q 331 73 307 73 Q 285 73 266 85 Q 248 97 242 108 Q 236 117 235 133 L 246 163 Q 255 185 255 198 Q 255 214 230 214 Z',
  n8: 'M 195 -214 Q 271 -214 285 -146 Q 285 -107 228 -73 L 176 -44 Q 146 -30 142 -24 Q 110 -51 96 -70 Q 83 -89 80 -116 Q 101 -214 195 -214 Z M 301 135 Q 301 163 280 182 Q 260 200 236 206 Q 213 211 188 211 Q 156 211 134 198 Q 111 184 111 160 Q 115 134 137 110 Q 161 89 185 76 L 250 48 Q 301 88 301 135 Z M 176 -250 Q 151 -250 125 -244 Q 99 -238 72 -224 Q 45 -211 28 -183 Q 10 -155 10 -118 Q 10 -47 99 -2 Q 70 11 45 44 Q 20 77 20 117 Q 20 175 73 212 Q 126 249 198 249 L 216 249 Q 240 249 244 248 Q 255 248 274 242 Q 294 235 316 223 Q 338 211 354 188 Q 370 166 370 138 Q 370 82 301 22 Q 336 2 360 -30 Q 384 -63 384 -97 Q 384 -167 318 -208 Q 252 -250 176 -250 Z',
};
const ESP = 10, K = ESP * 4 / 1000; // un espacio entre líneas mide 10
const PASO = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOM = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
const LETRAS = 'CDEFGAB';
// «F#4», «Bb4», «C4»: puesto en el pentagrama (el mi de la primera línea es el 0), altura midi y nombre
const parte = (p) => { const m = /^([A-G])([#b]?)(\d)$/.exec(p); return [m[1], m[2], +m[3]]; };
export const puesto = (p) => { const [l, , o] = parte(p); return o * 7 + PASO[l] - 30; };
export const enPuesto = (n) => { const d = n + 30; return LETRAS[((d % 7) + 7) % 7] + Math.floor(d / 7); };
export const midi = (p) => { const [l, a, o] = parte(p); return 12 * (o + 1) + SEMI[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0); };
export const nombre = (p) => { const [l, a] = parte(p); return NOM[l] + (a === '#' ? '♯' : a === 'b' ? '♭' : ''); };
export const DURA = { w: 4, 'h.': 3, h: 2, 'q.': 1.5, q: 1, e: 0.5 };
const CABEZA = { w: 'redonda', 'h.': 'blanca', h: 'blanca', 'q.': 'negra', q: 'negra', e: 'negra' };
const g = (n, x, y, c = '') => `<path class="${c}" transform="translate(${x} ${y}) scale(${K} ${-K})" d="${S[n]}"/>`;

// notas: [{ p: 'G4', f: 'q' }, { r: 'q' }, { barra: 1 }…]. Devuelve el <svg>; cada nota va en un <g class="pt-n" data-i>
// clave, compas: [4, 4], arm: sostenidos junto a la clave; nombres: debajo de cada una; linea: la línea que se destaca (1 a 5)
// dos: parte la frase en dos renglones. ancho: el del dibujo, en unidades; hueco: lo que ocupa cada pulso; bajo y alto: hasta qué puesto llega el sitio
export function pauta({ notas = [], clave = true, compas = null, arm = 0, nombres = false, linea = 0, ancho = 0, hueco = 34, bajo = -2, alto = 9, iguales = false, fin = false, acc = true, vertical = 0, desde = 0, dos = 0, cierra = 0 }) {
  if (dos) return endos({ clave, arm, nombres, hueco, bajo, alto, iguales, acc, compas, ancho }, notas, dos);
  const cs = notas.filter((n) => n.p).map((n) => puesto(n.p)), min = Math.min(bajo, ...cs), max = Math.max(alto, ...cs);
  const Y = 18 + (max - 8) * ESP / 2, y0 = Y + 4 * ESP; // la línea de abajo
  const y = (n) => y0 - n * ESP / 2;
  let x = 8, s = '';
  const ini = x;
  if (clave) { s += g('clave', x + 2, y(2), 'pt-cl'); x += 34; } else x += 8;
  for (let i = 0; i < arm; i++) { s += g('sos', x, y([8, 5, 9, 6][i])); x += 10; }
  if (compas) { s += g('n' + compas[0], x + 2, y(6)) + g('n' + compas[1], x + 2, y(2)); x += 24; }
  x += 6;
  // Sitio de cada nota
  const sitio = notas.map((n) => { if (n.barra) { const v = x + 1; x += 13; return v; } const f = n.f || n.r, v = x + (acc && n.p && /[#b]/.test(n.p) && !n.sin ? 11 : 0); x = v + Math.max(24, hueco * (iguales ? 1 : 0.55 + 0.45 * DURA[f])); return v; });
  const W = Math.max(ancho, x + 4), d = W > x + 4 && notas.length ? (W - x - 4) / (notas.length + (clave ? 0 : 1)) : 0;
  sitio.forEach((v, i) => { sitio[i] = v + d * (i + (clave ? 0.5 : 1)); });
  if (vertical) sitio.fill(ini + (W - ini) / 2 + (clave ? 10 : -6));
  const bajoY = Math.max(y0 + 12, y(min) + 12), H = bajoY + (nombres ? 20 : 4);
  let l = '';
  for (let i = 0; i < 5; i++) l += `<path class="pt-l${linea === i + 1 ? ' si' : ''}" d="M4 ${y(i * 2)}H${W - 4}"/>`;
  if (notas.some((n) => n.barra) || fin || cierra) l += `<path class="pt-b" d="M${W - 4.7} ${y(8)}V${y(0)}"/>${fin ? `<path class="pt-b" d="M${W - 9} ${y(8)}V${y(0)}"/>` : ''}`;
  // Corcheas unidas de dos en dos, cuando empiezan en un pulso
  const une = new Map(); let t = 0;
  notas.forEach((n, i) => { if (n.barra) { t = 0; return; } const f = n.f || n.r, m = notas[i + 1]; if (n.p && f === 'e' && t % 1 === 0 && m && m.p && m.f === 'e') { const arriba = puesto(n.p) + puesto(m.p) < 8; const b = arriba ? Math.max(puesto(n.p), puesto(m.p)) + 6.5 : Math.min(puesto(n.p), puesto(m.p)) - 6.5; une.set(i, [arriba, b, i + 1]); une.set(i + 1, [arriba, b]); } t += DURA[f]; });
  notas.forEach((n, i) => {
    const X = sitio[i];
    if (n.barra) { l += `<path class="pt-b" d="M${X} ${y(8)}V${y(0)}"/>`; return; }
    let o = '';
    if (n.r) o = g({ w: 'sRedonda', h: 'sBlanca', q: 'sNegra', e: 'sCorchea' }[n.r], X, n.r === 'w' ? y(6) : y(4));
    else {
      const k = puesto(n.p), Yn = y(k), f = n.f || 'q', cab = CABEZA[f], an = cab === 'redonda' ? 16.5 : 11.8;
      for (let a = -2; a >= k; a -= 2) o += `<path class="pt-a" d="M${X - 4} ${y(a)}h${an + 8}"/>`;
      for (let a = 10; a <= k; a += 2) o += `<path class="pt-a" d="M${X - 4} ${y(a)}h${an + 8}"/>`;
      if (acc && /#/.test(n.p) && !n.sin) o += g('sos', X - 12, Yn); if (acc && /b/.test(n.p) && !n.sin) o += g('bem', X - 11, Yn);
      o += g(cab, X, Yn, 'pt-c');
      if (f.endsWith('.')) o += `<circle cx="${X + an + 5}" cy="${k % 2 ? Yn : Yn - ESP / 2}" r="1.9"/>`;
      if (f !== 'w') {
        const u = une.get(i), arriba = u ? u[0] : k < 4, sx = arriba ? X + an - 0.7 : X + 0.7, ey = u ? y(u[1]) : arriba ? Math.min(y(k + 7), y(4)) : Math.max(y(k - 7), y(4));
        o += `<path class="pt-p" d="M${sx} ${Yn + (arriba ? -1.6 : 1.6)}V${ey}"/>`;
        if (f === 'e' && !u) o += g(arriba ? 'corUp' : 'corDn', sx - 0.6, ey);
        if (u && u[2]) { const x2 = arriba ? sitio[u[2]] + an - 0.1 : sitio[u[2]] + 1.3; l += `<path class="pt-u" d="M${sx - 0.6} ${ey}H${x2}v${arriba ? 5 : -5}H${sx - 0.6}z"/>`; }
      }
      if (nombres) o += `<text x="${X + an / 2}" y="${bajoY + 13}">${nombre(n.p)}</text>`;
    }
    s += `<g class="pt-n" data-i="${i + desde}">${o}${n.e ? `<text class="pt-e" x="${X + 6}" y="${bajoY + (nombres ? 26 : 13)}">${n.e}</text>` : ''}</g>`;
  });
  const HH = H + (notas.some((n) => n.e) ? 16 : 0), c = document.createElement('div');
  c.innerHTML = `<svg class="pt" viewBox="0 0 ${W.toFixed(1)} ${HH.toFixed(1)}" style="--w:${W.toFixed(0)}" role="img" aria-label="Pentagrama">${l}${s}</svg>`;
  const v = c.firstChild; v.y0 = y0; v.ancho = W; v.alto = HH; return v;
}
// Una frase larga, en dos renglones: el segundo empieza en la nota número «dos» (después de una raya de compás)
function endos(o, notas, dos) {
  const c = document.createElement('div'); c.className = 'pt-dos'; const w = o.ancho || 230;
  c.append(pauta({ ...o, ancho: w, notas: notas.slice(0, dos - 1), cierra: 1 }), pauta({ ...o, ancho: w, compas: null, notas: notas.slice(dos), desde: dos, cierra: 1 }));
  return c;
}
