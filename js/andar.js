// Andar en primera persona: mirar arrastrando el dedo, acercar lo que se mira con dos, ir a un sitio tocándolo, pararse con otro toque y palanca para caminar.
// Sirve para la casa y para el pueblo; el mundo dice por dónde se puede pasar y a qué altura está el suelo.
// mundo: { salto: escalón que ya no se sube (opcional), tope(x, z): lo mismo, si depende del sitio (opcional), libre(x, z) → se puede estar ahí, suelo(x, z) → altura, ojos, paso: tamaño de la retícula para buscar camino, vel: metros por segundo, escala: 1 en la casa; en el pueblo, lo que mide un metro }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI, dif = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

const brinca = (m, y0, y1, x, z) => m.salto && Math.abs(y1 - y0) > (m.tope ? m.tope(x, z) : m.salto);
// Camino más corto por casillas libres; después se estira para que no vaya en zigzag
export function camino(m, x0, z0, x1, z1, tope = 26000) {
  const q = m.paso, K = (i, j) => (i + 4096) * 8192 + j + 4096, i1 = Math.round(x1 / q), j1 = Math.round(z1 / q), libre = new Map(), L = (i, j) => { const k = K(i, j); let v = libre.get(k); if (v === undefined) { v = m.libre(i * q, j * q); libre.set(k, v); } return v; };
  const AL = new Map(), A = (i, j) => { const k = K(i, j); let v = AL.get(k); if (v === undefined) { v = m.suelo(i * q, j * q); AL.set(k, v); } return v; };
  const inicio = [Math.round(x0 / q), Math.round(z0 / q)]; if (!L(...inicio)) { let ok = false; for (let r = 1; r < 16 && !ok; r++) for (let a = -r; a <= r && !ok; a++) for (let b = -r; b <= r && !ok; b++) if (L(inicio[0] + a, inicio[1] + b)) { inicio[0] += a; inicio[1] += b; ok = true; } if (!ok) return null; }
  const g = new Map(), de = new Map(), H = [], h = (i, j) => { const a = Math.abs(i - i1), b = Math.abs(j - j1); return a + b - 0.586 * Math.min(a, b); };
  const mete = (f, i, j) => { H.push([f, i, j]); let c = H.length - 1; while (c) { const p = (c - 1) >> 1; if (H[p][0] <= H[c][0]) break; [H[p], H[c]] = [H[c], H[p]]; c = p; } }, saca = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let c = 0; for (;;) { let k = c, a = 2 * c + 1; if (a < H.length && H[a][0] < H[k][0]) k = a; if (++a < H.length && H[a][0] < H[k][0]) k = a; if (k === c) break; [H[k], H[c]] = [H[c], H[k]]; c = k; } } return r; };
  g.set(K(...inicio), 0); mete(h(...inicio), ...inicio); let mejor = null, mh = 1e9, n = 0; const hecho = new Set();
  while (H.length && n++ < tope) { const [, i, j] = saca(), k = K(i, j); if (hecho.has(k)) continue; hecho.add(k); const hh = h(i, j); if (hh < mh) { mh = hh; mejor = [i, j]; if (hh < 0.5) break; } const G = g.get(k); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, z = j + b, c = K(x, z); if (hecho.has(c) || !L(x, z) || (a && b && (!L(i + a, j) || !L(i, j + b))) || brinca(m, A(i, j), A(x, z), x * q, z * q)) continue; const v = G + (a && b ? 1.414 : 1) * (m.coste ? m.coste(x * q, z * q) : 1); if (v < (g.get(c) ?? 1e9)) { g.set(c, v); de.set(c, [i, j]); mete(v + h(x, z), x, z); } } }
  if (!mejor) return null; const P = []; for (let c = mejor; c; c = de.get(K(...c))) P.push([c[0] * q, c[1] * q]); P.reverse(); if (mh < 0.5 && m.libre(x1, z1)) P[P.length - 1] = [x1, z1];
  const recto = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.ceil(d / (q * 0.5)); let ya = m.salto ? m.suelo(a[0], a[1]) : 0; for (let i = 1; i <= s; i++) { const x = a[0] + ((b[0] - a[0]) * i) / s, z = a[1] + ((b[1] - a[1]) * i) / s; if (i < s && !m.libre(x, z)) return false; if (m.salto) { const y = m.suelo(x, z); if (brinca(m, ya, y, x, z)) return false; ya = y; } } return true; }; const R = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 60); while (j > i + 1 && !recto(P[i], P[j])) j--; R.push(P[j]); i = j; } return R;
}

// ---- Rincones de los que no se sale ----
// Entre una silla y la pared, o dentro de un edificio que se ha cerrado, puede haber suelo libre sin salida: ahí la palanca no lleva a ninguna parte.
const AMPLIO = 240; // baldosas: en la casa son 4 m²; por la calle, 60
// Cuántas baldosas de lado q se alcanzan andando desde un punto, contando hasta n. Con «ya», la cuadrícula es una sola, con el origen en [x, z], se empieza en la [i0, j0] y no se vuelve a entrar en lo recorrido.
// Entre baldosa y baldosa se mira también a medio camino, para no saltarse una tapia fina
function holgura(m, x, z, n = AMPLIO, q = m.paso, ya = null, i0 = 0, j0 = 0) {
  const K = (i, j) => (i + 4096) * 8192 + j + 4096, V = ya || new Set(); if (V.has(K(i0, j0)) || !m.libre(x + i0 * q, z + j0 * q)) return 0; V.add(K(i0, j0)); let c = 1; const P = [[i0, j0]];
  while (P.length && c < n) { const [i, j] = P.pop(), y = m.salto ? m.suelo(x + i * q, z + j * q) : 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + (i + a) * q, Z = z + (j + b) * q, k = K(i + a, j + b); if (V.has(k) || !m.libre(X, Z) || !m.libre(X - (a * q) / 2, Z - (b * q) / 2) || brinca(m, y, m.salto && m.suelo(X, Z), X, Z)) continue; V.add(k); c++; P.push([i + a, j + b]); } } return c;
}
// Con baldosas grandes, un paso estrecho puede parecer cerrado: antes de decirlo se mira con otras más pequeñas
export const encerrado = (m, x, z, n = AMPLIO) => holgura(m, x, z, n) < n && holgura(m, x, z, n * 6, m.paso * 0.4) < n * 6;
// El punto más cercano del que sí se sale, a menos de «tope»; null si no lo hay
export function despeja(m, x, z, tope = 6 * m.escala) { const q = m.paso, ya = new Set(); for (let r = 1; r * q <= tope; r++) for (let k = 0; k < 8 * r; k++) { const l = Math.floor(k / (2 * r)), t = (k % (2 * r)) - r, [i, j] = l === 0 ? [t, -r] : l === 1 ? [r, t] : l === 2 ? [-t, r] : [-r, -t]; if (holgura(m, x, z, AMPLIO, q, ya, i, j) >= AMPLIO) return { x: x + i * q, z: z + j * q }; } return null; }

// lente(): la cámara tiene que cambiar de lente, porque ha cambiado e.zoom · alZoom(z): lo mismo, para la pantalla
const CERCA = 5; // cuántas veces se puede acercar lo que se mira
export function crearPaseo({ cam, canvas, mundo: m, tocar, cambia, quieto, lente = () => {}, alZoom = null }) {
  const e = { x: 0, z: 0, y: 0, giro: 0, alza: 0, zoom: 1, fase: 0, vx: 0, vz: 0, ruta: null, sentado: null, girando: null, fija: null, fijado: false }, palo = { x: 0, y: 0 }, D = new Map(), teclas = new Set(); let activo = false, viejo = '', pinza = null, meta = 1, foco = [0, 0], preso = null;
  // Cambia el zoom dejando quieto en la imagen el punto que se acerca: f, de -1 a 1 desde el centro
  const enfoca = (z, f) => { z = clamp(z, 1, CERCA); if (z === e.zoom) return; const ty = Math.tan((cam.fov * PI) / 360), tx = ty * cam.aspect, k = e.zoom / z, d = (t) => Math.atan(t * k) - Math.atan(t); e.zoom = z; if (!e.fijado) { e.giro += d(f[0] * tx); e.alza = clamp(e.alza - d(f[1] * ty), -1.15, 1.1); } lente(); if (alZoom) alZoom(z); };
  const punto = (x, y) => { const r = canvas.getBoundingClientRect(); return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2]; };
  const pon = () => { const b = quieto ? 0 : Math.sin(e.fase) * 0.018 * m.escala * Math.min(1, Math.hypot(e.vx, e.vz) / (m.vel * 0.6)); cam.position.set(e.x, e.y + b, e.z); cam.rotation.order = 'YXZ'; cam.rotation.set(e.alza, e.giro, 0); cam.updateMatrixWorld(); };
  const pasa = (x, z) => m.libre(x, z) && !brinca(m, m.salto && m.suelo(e.x, e.z), m.salto && m.suelo(x, z), x, z);
  const anda = (dx, dz) => { // resbala por paredes y muebles en vez de pararse
    if (pasa(e.x + dx, e.z + dz)) { e.x += dx; e.z += dz; return true; } const l = Math.hypot(dx, dz), a = Math.atan2(dz, dx); for (const g of [0.5, -0.5, 1, -1, 1.4, -1.4]) { const k = l * Math.cos(g), x = Math.cos(a + g) * k, z = Math.sin(a + g) * k; if (pasa(e.x + x, e.z + z)) { e.x += x; e.z += z; return true; } } return !m.libre(e.x, e.z) && ((e.x += dx), (e.z += dz), true); };
  const tecla = (ev) => { if (!activo || /INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName) || '')) return; if (ev.key === ' ' && e.ruta) { ev.preventDefault(); P.frena(); return; } const k = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'q', ArrowRight: 'e', w: 'w', a: 'a', s: 's', d: 'd' }[ev.key]; if (!k) return; ev.preventDefault(); if (ev.type === 'keydown') teclas.add(k); else teclas.delete(k); cambia(); };
  const dos = () => { const [a, b] = [...D.values()]; return { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const olvida = () => { teclas.clear(); palo.x = palo.y = 0; }; // si la ventana pierde el foco, nadie avisa de que se ha soltado la tecla
  const P = {
    e, palo, get activo() { return activo; },
    empieza(o) { activo = true; meta = e.zoom = 1; pinza = preso = null; lente(); if (alZoom) alZoom(1); Object.assign(e, { x: o.x, z: o.z, giro: o.giro != null ? o.giro : e.giro, alza: o.alza || 0, ruta: null, sentado: null, girando: null, fija: null, fijado: false, vx: 0, vz: 0 }); e.y = m.suelo(e.x, e.z) + m.ojos; addEventListener('keydown', tecla); addEventListener('keyup', tecla); addEventListener('blur', olvida); pon(); cambia(); },
    para() { activo = false; meta = e.zoom = 1; pinza = null; D.clear(); teclas.clear(); palo.x = palo.y = 0; removeEventListener('keydown', tecla); removeEventListener('keyup', tecla); removeEventListener('blur', olvida); },
    ve(x, z, giro = null) { if (e.sentado) P.levanta(); const r = camino(m, e.x, e.z, x, z); if (!r || r.length < 2) return false; r.shift(); e.ruta = r; e.final = giro; e.frenado = false; cambia(); return true; },
    // Vuelve la vista hacia un punto, sin moverse; sin nada, la deja otra vez a la altura de los ojos. Si mientras tanto se mira a otro lado con el dedo o se echa a andar, no se insiste
    mira(giro = null, alza = 0) { if (giro == null) { if (e.fijado && !e.ruta) e.fija = { giro: e.fija ? e.fija.giro : e.giro, alza: (e.sentado && e.sentado.alza) || 0 }; e.fijado = false; } else { e.fija = { giro, alza }; e.fijado = true; e.girando = null; } cambia(); },
    frena() { e.ruta = null; e.final = null; e.girando = null; e.frenado = true; cambia(); }, // se queda donde está
    traslada(dx, dy, sigue = null) { e.x += dx; e.y += dy; if (e.ruta) { e.ruta = e.ruta.map(([x, z]) => [x + dx, z]); if (sigue) e.ruta.push(sigue); } viejo = ''; pon(); cambia(); }, // al mismo punto de otra planta, sin que se note
    sienta(a) { if (!a) return; e.ruta = null; e.sentado = { ...a, de: [e.x, e.z] }; e.girando = a.giro + PI; cambia(); },
    // Al lado de la silla, donde quede sitio para echar a andar; si no lo hay, donde estaba antes de sentarse
    levanta() { if (!e.sentado) return; const s = e.sentado; e.sentado = null; let va = null, k = 0; for (let r = 0.3; r < 1.4 && !va && k < 24; r += 0.12) for (const g of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3]) { const x = s.x + Math.sin(s.giro + g) * r * m.escala, z = s.z + Math.cos(s.giro + g) * r * m.escala; if (m.libre(x, z) && (k++, holgura(m, x, z) >= AMPLIO)) { va = [x, z]; break; } } [e.x, e.z] = va || s.de; cambia(); },
    // Acerca o aleja lo que se mira (f: 1,2 es un poco más cerca); con un punto de la pantalla, hacia él. Sin nada, vuelve a la vista normal
    acerca(f = 0, x = null, y = null) { meta = f ? clamp(meta * f, 1, CERCA) : 1; foco = f && x != null ? punto(x, y) : [0, 0]; if (f) { e.girando = e.fija = null; e.fijado = false; } cambia(); },
    baja(ev) { try { if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId); } catch (x) { /* el dedo ya se ha levantado */ } D.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, mov: false, t: performance.now() }); if (D.size === 2) { for (const d of D.values()) d.mov = true; e.girando = e.fija = null; e.fijado = false; } pinza = D.size === 2 ? { ...dos(), z: e.zoom } : null; },
    mueve(ev) {
      const d = D.get(ev.pointerId); if (!d) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y; if (!d.mov && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 8) return; d.mov = true; d.x = ev.clientX; d.y = ev.clientY; if (D.size > 2) return; const k = pinza ? Math.tan((cam.fov * PI) / 360) / Math.max(1, canvas.clientHeight) : 0.0052 / e.zoom; // de cerca, el dedo mueve menos la vista; con dos, va pegada a los dedos y cada uno pone la mitad
      e.giro += dx * k; e.alza = clamp(e.alza + dy * k * 0.85, -1.15, 1.1); e.girando = e.fija = null; e.fijado = false; if (pinza) { const q = dos(); enfoca((pinza.z * q.d) / pinza.d, punto(q.x, q.y)); meta = e.zoom; } cambia();
    },
    sube(ev) { const d = D.get(ev.pointerId); D.delete(ev.pointerId); pinza = D.size === 2 ? { ...dos(), z: e.zoom } : null; if (!d || d.mov || ev.type !== 'pointerup') return; if (e.ruta) P.frena(); else tocar(ev.clientX, ev.clientY); },
    // Un paso de tiempo. Devuelve si algo se ha movido
    paso(dt) {
      if (!activo) return false; let ax = palo.x, az = palo.y; if (teclas.has('w')) az -= 1; if (teclas.has('s')) az += 1; if (teclas.has('a')) ax -= 1; if (teclas.has('d')) ax += 1; if (teclas.has('q')) { e.giro += dt * 1.9; e.girando = null; } if (teclas.has('e')) { e.giro -= dt * 1.9; e.girando = null; }
      const l = Math.hypot(ax, az); let tx = 0, tz = 0; if (l > 0.08) { if (e.sentado) P.levanta(); e.ruta = null; e.frenado = true; const f = Math.min(1, l) * m.vel / l, s = Math.sin(e.giro), c = Math.cos(e.giro); tx = (ax * c + az * s) * f; tz = (-ax * s + az * c) * f; }
      else if (e.ruta) { const q = e.ruta[0], dx = q[0] - e.x, dz = q[1] - e.z, d = Math.hypot(dx, dz), ult = e.ruta.length === 1; if (d < (ult ? 0.05 : 0.14) * m.escala) { e.ruta.shift(); if (!e.ruta.length) { e.ruta = null; if (e.final != null && !D.size) e.girando = e.final; e.final = null; } } else { const v = m.vel * (ult ? clamp(d / (0.5 * m.escala), 0.3, 1) : 1); tx = (dx / d) * v; tz = (dz / d) * v; if (d > 0.25 * m.escala && !D.size) { const g = Math.atan2(-dx, -dz), k = dif(g, e.giro); e.giro += clamp(k, -dt * 2.6, dt * 2.6); e.alza += (0 - e.alza) * Math.min(1, dt * 1.5); } } }
      if (e.sentado) { const s = e.sentado, k = Math.min(1, dt * 5); e.x += (s.x - e.x) * k; e.z += (s.z - e.z) * k; e.y += (m.suelo(s.x, s.z) + s.y * m.escala - e.y) * k; e.vx = e.vz = 0; }
      else { const k = Math.min(1, dt * 9); e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k; const v = Math.hypot(e.vx, e.vz); if (v > 0.01 * m.escala) { if (!anda(e.vx * dt, e.vz * dt) && e.ruta) { e.atasco = (e.atasco || 0) + dt; if (e.atasco > 0.4) { e.ruta = null; e.atasco = 0; } } else e.atasco = 0; e.fase += (v / m.escala) * dt * 5.4; } else e.vx = e.vz = 0; const y = m.suelo(e.x, e.z) + m.ojos; e.y += (y - e.y) * Math.min(1, dt * 10); }
      if (e.sentado || l <= 0.08) preso = null; else if (!preso || Math.hypot(e.x - preso.x, e.z - preso.z) > 0.6 * m.escala) preso = { x: e.x, z: e.z, t: 0 }; else if ((preso.t += dt) > 1.2) { preso.t = -1e9; if (encerrado(m, e.x, e.z, 90)) { const q = despeja(m, e.x, e.z); if (q) { e.x = q.x; e.z = q.z; preso = null; } } } // empuja la palanca y no avanza: si está en un rincón sin salida, se la saca
      if (meta > 1 && !pinza && (e.ruta || l > 0.08)) { meta = 1; foco = [0, 0]; } // al echar a andar, vuelve la vista normal
      if (!pinza && e.zoom !== meta) { const z = e.zoom + (meta - e.zoom) * (quieto ? 1 : Math.min(1, dt * 12)); enfoca(Math.abs(z - meta) < 0.004 ? meta : z, foco); }
      if (e.fija && (e.ruta || l > 0.08 || teclas.size)) { e.fija = null; e.fijado = false; }
      if (e.fija) { const f = Math.min(1, dt * 4), k = dif(e.fija.giro, e.giro), a = e.fija.alza - e.alza; e.giro += k * f; e.alza += a * f; if (Math.abs(k) < 0.004 && Math.abs(a) < 0.004) e.fija = null; }
      if (e.girando != null) { const k = dif(e.girando, e.giro); e.giro += k * Math.min(1, dt * 4); e.alza += (((e.sentado && e.sentado.alza) || 0) - e.alza) * Math.min(1, dt * 4); if (Math.abs(k) < 0.01) e.girando = null; }
      const n = [e.x, e.y, e.z, e.giro, e.alza, e.zoom].map((v) => v.toFixed(4)).join(); if (n === viejo) return false; viejo = n; pon(); return true;
    },
  };
  return P;
}

// El botón que quita el zoom. Solo sale mientras hay algo acercado
export const LEJOS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 20.500 20.500M7.500 10.500h6"/></svg><span>Quitar el zoom</span>`;

// La palanca de la pantalla. paseo(): el que esté en marcha, o null · alMover(): al empezar a usarla
export function ponPalo(palo, paseo, alMover) {
  const bola = palo.firstElementChild; let id = null;
  const mueve = (ev) => { const P = paseo(); if (!P) return; const r = palo.getBoundingClientRect(), R = r.width / 2, x = (ev.clientX - r.left - R) / R, y = (ev.clientY - r.top - R) / R, l = Math.max(1, Math.hypot(x, y)); P.palo.x = x / l; P.palo.y = y / l; bola.style.transform = `translate(${(x / l) * R * 0.55}px,${(y / l) * R * 0.55}px)`; if (alMover) alMover(); };
  const suelta = (ev) => { if (ev.pointerId !== id) return; id = null; const P = paseo(); if (P) P.palo.x = P.palo.y = 0; bola.style.transform = ''; };
  palo.addEventListener('pointerdown', (ev) => { if (!paseo()) return; id = ev.pointerId; palo.setPointerCapture(id); mueve(ev); }); palo.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) mueve(ev); }); palo.addEventListener('pointerup', suelta); palo.addEventListener('pointercancel', suelta); palo.addEventListener('lostpointercapture', suelta);
}
