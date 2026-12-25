// Andar en primera persona: mirar arrastrando el dedo, ir a un sitio tocándolo, pararse con otro toque y palanca para caminar.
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

export function crearPaseo({ cam, canvas, mundo: m, tocar, cambia, quieto }) {
  const e = { x: 0, z: 0, y: 0, giro: 0, alza: 0, fase: 0, vx: 0, vz: 0, ruta: null, sentado: null, girando: null, fija: null, fijado: false }, palo = { x: 0, y: 0 }, D = new Map(), teclas = new Set(); let activo = false, viejo = '';
  const pon = () => { const b = quieto ? 0 : Math.sin(e.fase) * 0.018 * m.escala * Math.min(1, Math.hypot(e.vx, e.vz) / (m.vel * 0.6)); cam.position.set(e.x, e.y + b, e.z); cam.rotation.order = 'YXZ'; cam.rotation.set(e.alza, e.giro, 0); cam.updateMatrixWorld(); };
  const pasa = (x, z) => m.libre(x, z) && !brinca(m, m.salto && m.suelo(e.x, e.z), m.salto && m.suelo(x, z), x, z);
  const anda = (dx, dz) => { // resbala por paredes y muebles en vez de pararse
    if (pasa(e.x + dx, e.z + dz)) { e.x += dx; e.z += dz; return true; } const l = Math.hypot(dx, dz), a = Math.atan2(dz, dx); for (const g of [0.5, -0.5, 1, -1, 1.4, -1.4]) { const k = l * Math.cos(g), x = Math.cos(a + g) * k, z = Math.sin(a + g) * k; if (pasa(e.x + x, e.z + z)) { e.x += x; e.z += z; return true; } } return !m.libre(e.x, e.z) && ((e.x += dx), (e.z += dz), true); };
  const tecla = (ev) => { if (!activo || /INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName) || '')) return; if (ev.key === ' ' && e.ruta) { ev.preventDefault(); P.frena(); return; } const k = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'q', ArrowRight: 'e', w: 'w', a: 'a', s: 's', d: 'd' }[ev.key]; if (!k) return; ev.preventDefault(); if (ev.type === 'keydown') teclas.add(k); else teclas.delete(k); cambia(); };
  const olvida = () => { teclas.clear(); palo.x = palo.y = 0; }; // si la ventana pierde el foco, nadie avisa de que se ha soltado la tecla
  const P = {
    e, palo, get activo() { return activo; },
    empieza(o) { activo = true; Object.assign(e, { x: o.x, z: o.z, giro: o.giro != null ? o.giro : e.giro, alza: o.alza || 0, ruta: null, sentado: null, girando: null, fija: null, fijado: false, vx: 0, vz: 0 }); e.y = m.suelo(e.x, e.z) + m.ojos; addEventListener('keydown', tecla); addEventListener('keyup', tecla); addEventListener('blur', olvida); pon(); cambia(); },
    para() { activo = false; D.clear(); teclas.clear(); palo.x = palo.y = 0; removeEventListener('keydown', tecla); removeEventListener('keyup', tecla); removeEventListener('blur', olvida); },
    ve(x, z, giro = null) { if (e.sentado) P.levanta(); const r = camino(m, e.x, e.z, x, z); if (!r || r.length < 2) return false; r.shift(); e.ruta = r; e.final = giro; e.frenado = false; cambia(); return true; },
    // Vuelve la vista hacia un punto, sin moverse; sin nada, la deja otra vez a la altura de los ojos. Si mientras tanto se mira a otro lado con el dedo o se echa a andar, no se insiste
    mira(giro = null, alza = 0) { if (giro == null) { if (e.fijado && !e.ruta) e.fija = { giro: e.fija ? e.fija.giro : e.giro, alza: (e.sentado && e.sentado.alza) || 0 }; e.fijado = false; } else { e.fija = { giro, alza }; e.fijado = true; e.girando = null; } cambia(); },
    frena() { e.ruta = null; e.final = null; e.girando = null; e.frenado = true; cambia(); }, // se queda donde está
    traslada(dx, dy, sigue = null) { e.x += dx; e.y += dy; if (e.ruta) { e.ruta = e.ruta.map(([x, z]) => [x + dx, z]); if (sigue) e.ruta.push(sigue); } viejo = ''; pon(); cambia(); }, // al mismo punto de otra planta, sin que se note
    sienta(a) { if (!a) return; e.ruta = null; e.sentado = { ...a, de: [e.x, e.z] }; e.girando = a.giro + PI; cambia(); },
    levanta() { if (!e.sentado) return; const s = e.sentado; e.sentado = null; let ok = false; for (let r = 0.3; r < 1.4 && !ok; r += 0.12) for (const g of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3]) { const x = s.x + Math.sin(s.giro + g) * r * m.escala, z = s.z + Math.cos(s.giro + g) * r * m.escala; if (m.libre(x, z)) { e.x = x; e.z = z; ok = true; break; } } if (!ok) [e.x, e.z] = s.de; cambia(); },
    baja(ev) { canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId); D.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, mov: false, t: performance.now() }); },
    mueve(ev) { const d = D.get(ev.pointerId); if (!d) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y; if (!d.mov && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 8) return; d.mov = true; d.x = ev.clientX; d.y = ev.clientY; const k = 0.0052; e.giro += dx * k; e.alza = clamp(e.alza + dy * k * 0.85, -1.15, 1.1); e.girando = e.fija = null; e.fijado = false; cambia(); },
    sube(ev) { const d = D.get(ev.pointerId); D.delete(ev.pointerId); if (!d || d.mov || ev.type !== 'pointerup') return; if (e.ruta) P.frena(); else tocar(ev.clientX, ev.clientY); },
    // Un paso de tiempo. Devuelve si algo se ha movido
    paso(dt) {
      if (!activo) return false; let ax = palo.x, az = palo.y; if (teclas.has('w')) az -= 1; if (teclas.has('s')) az += 1; if (teclas.has('a')) ax -= 1; if (teclas.has('d')) ax += 1; if (teclas.has('q')) { e.giro += dt * 1.9; e.girando = null; } if (teclas.has('e')) { e.giro -= dt * 1.9; e.girando = null; }
      const l = Math.hypot(ax, az); let tx = 0, tz = 0; if (l > 0.08) { if (e.sentado) P.levanta(); e.ruta = null; e.frenado = true; const f = Math.min(1, l) * m.vel / l, s = Math.sin(e.giro), c = Math.cos(e.giro); tx = (ax * c + az * s) * f; tz = (-ax * s + az * c) * f; }
      else if (e.ruta) { const q = e.ruta[0], dx = q[0] - e.x, dz = q[1] - e.z, d = Math.hypot(dx, dz), ult = e.ruta.length === 1; if (d < (ult ? 0.05 : 0.14) * m.escala) { e.ruta.shift(); if (!e.ruta.length) { e.ruta = null; if (e.final != null && !D.size) e.girando = e.final; e.final = null; } } else { const v = m.vel * (ult ? clamp(d / (0.5 * m.escala), 0.3, 1) : 1); tx = (dx / d) * v; tz = (dz / d) * v; if (d > 0.25 * m.escala && !D.size) { const g = Math.atan2(-dx, -dz), k = dif(g, e.giro); e.giro += clamp(k, -dt * 2.6, dt * 2.6); e.alza += (0 - e.alza) * Math.min(1, dt * 1.5); } } }
      if (e.sentado) { const s = e.sentado, k = Math.min(1, dt * 5); e.x += (s.x - e.x) * k; e.z += (s.z - e.z) * k; e.y += (m.suelo(s.x, s.z) + s.y * m.escala - e.y) * k; e.vx = e.vz = 0; }
      else { const k = Math.min(1, dt * 9); e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k; const v = Math.hypot(e.vx, e.vz); if (v > 0.01 * m.escala) { if (!anda(e.vx * dt, e.vz * dt) && e.ruta) { e.atasco = (e.atasco || 0) + dt; if (e.atasco > 0.4) { e.ruta = null; e.atasco = 0; } } else e.atasco = 0; e.fase += (v / m.escala) * dt * 5.4; } else e.vx = e.vz = 0; const y = m.suelo(e.x, e.z) + m.ojos; e.y += (y - e.y) * Math.min(1, dt * 10); }
      if (e.fija && (e.ruta || l > 0.08 || teclas.size)) { e.fija = null; e.fijado = false; }
      if (e.fija) { const f = Math.min(1, dt * 4), k = dif(e.fija.giro, e.giro), a = e.fija.alza - e.alza; e.giro += k * f; e.alza += a * f; if (Math.abs(k) < 0.004 && Math.abs(a) < 0.004) e.fija = null; }
      if (e.girando != null) { const k = dif(e.girando, e.giro); e.giro += k * Math.min(1, dt * 4); e.alza += (((e.sentado && e.sentado.alza) || 0) - e.alza) * Math.min(1, dt * 4); if (Math.abs(k) < 0.01) e.girando = null; }
      const n = [e.x, e.y, e.z, e.giro, e.alza].map((v) => v.toFixed(4)).join(); if (n === viejo) return false; viejo = n; pon(); return true;
    },
  };
  return P;
}

// La palanca de la pantalla. paseo(): el que esté en marcha, o null · alMover(): al empezar a usarla
export function ponPalo(palo, paseo, alMover) {
  const bola = palo.firstElementChild; let id = null;
  const mueve = (ev) => { const P = paseo(); if (!P) return; const r = palo.getBoundingClientRect(), R = r.width / 2, x = (ev.clientX - r.left - R) / R, y = (ev.clientY - r.top - R) / R, l = Math.max(1, Math.hypot(x, y)); P.palo.x = x / l; P.palo.y = y / l; bola.style.transform = `translate(${(x / l) * R * 0.55}px,${(y / l) * R * 0.55}px)`; if (alMover) alMover(); };
  const suelta = (ev) => { if (ev.pointerId !== id) return; id = null; const P = paseo(); if (P) P.palo.x = P.palo.y = 0; bola.style.transform = ''; };
  palo.addEventListener('pointerdown', (ev) => { if (!paseo()) return; id = ev.pointerId; palo.setPointerCapture(id); mueve(ev); }); palo.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) mueve(ev); }); palo.addEventListener('pointerup', suelta); palo.addEventListener('pointercancel', suelta); palo.addEventListener('lostpointercapture', suelta);
}
