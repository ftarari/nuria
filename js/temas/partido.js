// El partido del campo de fútbol, jugada a jugada: seis contra seis y un árbitro. Aquí no se dibuja nada: solo se decide dónde está
// cada uno, quién lleva el balón y qué pasa. Medidas en metros, con el centro del campo en (0, 0): x a lo largo, z a lo ancho.
// Lo pinta js/temas/campo.js.
export const LARGO = 13.9, ANCHO = 6.9, POSTE = 1.62, LISTON = 1.6; // medio campo, media anchura, medio ancho y alto de la portería
const PARTE = 200, DESCANSO = 16, CELEBRA = 7; // segundos que dura cada parte, el descanso y la alegría de un gol
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Dónde juega cada uno: de -1, su portería, a 1, la contraria. El primero es el portero
const PUESTOS = [[-0.95, 0], [-0.55, -0.45], [-0.55, 0.45], [-0.12, 0], [0.28, -0.52], [0.28, 0.52]];
const VMAX = 4.7, TROTE = 2.7;

// azar: para que cada partido sea distinto · equipos: solo sus nombres · amistoso: sin marcador ni reloj
export function crearPartido({ azar = Math.random, amistoso = false, ventaja = 0 } = {}) {
  const al = (a, b) => a + azar() * (b - a), J = [], B = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, de: null, ult: 0, pase: null, corta: 0 };
  for (const e of [0, 1]) PUESTOS.forEach(([f, l], n) => J.push({ e, n, f, l, x: 0, z: 0, vx: 0, vz: 0, a: 0, v: 0, patea: 0, brazos: 0, piensa: al(0, 0.5), vaga: al(0, 6), cansa: al(0.92, 1.05), quieto: 0 }));
  const A = { arbitro: true, e: 2, n: 0, x: 0, z: 3, vx: 0, vz: 0, a: 0, v: 0, patea: 0, brazos: 0, cansa: 0.95 };
  const P = { J, A, B, goles: [0, 0], parte: 1, t: 0, fase: 'saque', reloj: 0, lado: 1, amistoso, total: 0, ultimo: null, sucesos: [] };
  let saca = 0, espera = 0, quien = null, falta = null;
  const s = (e) => (e ? -1 : 1) * P.lado; // hacia dónde ataca cada equipo
  const suceso = (q, x = {}) => { P.sucesos.push({ q, ...x }); if (P.sucesos.length > 30) P.sucesos.shift(); };
  const suelta = () => { B.de = null; };
  const portero = (e) => J[e * 6], rival = (p) => J.filter((o) => o.e !== p.e), mios = (p) => J.filter((o) => o.e === p.e && o !== p);
  const cerca = (L, q) => { let b = null, d = 1e9; for (const o of L) { const w = dist(o, q); if (w < d) { d = w; b = o; } } return [b, d]; };

  function alCentro(e) { P.fase = 'saque'; espera = 0; saca = e; Object.assign(B, { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, de: null, pase: null }); quien = J[e * 6 + 3]; }
  // Cada uno, de golpe, en su sitio: al empezar
  function coloca() { for (const p of J) { const [x, z] = casa(p, true); p.x = x; p.z = z; p.a = Math.atan2(s(p.e), 0); p.v = p.vx = p.vz = 0; } A.x = 0; A.z = 3.2; }
  // Su sitio según dónde esté el balón y quién lo tenga
  function casa(p, saque) {
    const d = s(p.e); if (p.n === 0) return portea(p, d);
    if (saque) { const f = Math.min(p.f, -0.06) - (p.e === saca ? 0 : 0.1); if (p === quien) return [-d * 0.55, 0.1]; return [d * f * LARGO, p.l * ANCHO]; }
    const ataca = B.de ? B.de.e === p.e : B.ult === p.e, bx = B.x * d; let x = p.f * LARGO * 0.72 + bx * 0.52 + (ataca ? 2.4 : -1.6), z = p.l * ANCHO * (ataca ? 1.05 : 0.8) + B.z * (ataca ? 0.12 : 0.34);
    p.vaga += 0.012; x += Math.sin(p.vaga * 1.7 + p.n) * 1.5; z += Math.cos(p.vaga * 1.3 + p.n * 2) * 1.1; return [d * lim(x, -LARGO + 2.2, LARGO - 1.6), lim(z, -ANCHO + 0.5, ANCHO - 0.5)];
  }
  function portea(p, d) { const gx = -d * LARGO, dx = B.x - gx, k = lim(1.1 + (Math.abs(dx) > 9 ? 1 : 0), 0, 2.2), l = Math.hypot(dx, B.z) || 1; return [gx + (dx / l) * k, lim((B.z / l) * k * 1.15, -POSTE + 0.15, POSTE - 0.15)]; }

  // Va hacia (x, z) a la velocidad v, sin cambiar de golpe
  function mueve(p, x, z, v, dt, freno = 0.9) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), q = Math.min(v * p.cansa, d * 2.2), ux = d > 0.05 ? (dx / d) * q : 0, uz = d > 0.05 ? (dz / d) * q : 0, k = 1 - Math.exp(-dt * (d < freno ? 7 : 4.2));
    p.vx += (ux - p.vx) * k; p.vz += (uz - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt; p.v = Math.hypot(p.vx, p.vz);
    const m = p.v > 0.7 ? Math.atan2(p.vx, p.vz) : Math.atan2(B.x - p.x, B.z - p.z); gira(p, m, dt); if (p.patea > 0) p.patea -= dt; return d;
  }
  const gira = (p, a, dt) => { let d = (a - p.a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; p.a += d * (1 - Math.exp(-dt * 8)); };
  // Que no se pisen
  function aparta() { const L = [...J, A]; for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i], b = L[k], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.62) { const q = (0.62 - d) / 2 / d; a.x -= dx * q; a.z -= dz * q; b.x += dx * q; b.z += dz * q; } } }

  // ---------- con el balón ----------
  function chuta(p, x, z, v, alto = 0, pase = null) { const dx = x - B.x, dz = z - B.z, d = Math.hypot(dx, dz) || 1; suelta(); B.vx = (dx / d) * v; B.vz = (dz / d) * v; B.vy = alto; B.y = Math.max(B.y, 0.02); B.ult = p.e; B.pase = pase; B.corta = 0.22; B.chuto = p; p.patea = 0.36; p.quieto = 0.25; }
  // Lo limpio que está el camino hasta un punto: a cuántos metros de él queda el rival más cercano
  function limpio(p, x, z) { const dx = x - p.x, dz = z - p.z, l2 = dx * dx + dz * dz || 1; let m = 9; for (const o of rival(p)) { const t = lim(((o.x - p.x) * dx + (o.z - p.z) * dz) / l2, 0.05, 1.05); m = Math.min(m, Math.hypot(p.x + dx * t - o.x, p.z + dz * t - o.z) / (0.55 + t * 0.6)); } return m; }
  function decide(p) {
    const d = s(p.e), gx = d * LARGO, dg = Math.hypot(gx - p.x, p.z), [, ap] = cerca(rival(p), p), [, qd] = cerca([portero(1 - p.e)], p);
    if (p.n && dg < 10.5 && qd > 0.8) { const z = (azar() < 0.5 ? -1 : 1) * al(0.55, 1.35), l = limpio(p, gx, z), an = Math.abs(p.z) / Math.max(1, Math.abs(gx - p.x)); if (l > 0.35 && an < 1.6 && azar() < (dg < 6 ? 0.5 : 0.17) * (ap < 1.4 ? 1.25 : 0.9)) { const f = al(-0.75, 0.75) * (0.5 + dg / 12); chuta(p, gx + d * 0.3, z + f, al(12, 15.5), al(0.4, 3.4)); B.tiro = 1; suceso('tiro', { e: p.e }); return; } }
    let m = null, mv = -9; for (const o of mios(p)) { const l = dist(o, p); if (l < 2.2 || l > 15 || (o.n === 0 && ap > 1.4)) continue; const q = limpio(p, o.x + o.vx * 0.4, o.z + o.vz * 0.4), av = (o.x - p.x) * d, [, so] = cerca(rival(o), o), v = Math.min(q, 2.4) * 1.1 + av * 0.13 + Math.min(so, 4) * 0.35 - (o.n === 0 ? 1.4 : 0) + al(-0.5, 0.5); if (v > mv) { mv = v; m = o; } }
    const quiere = p.n === 0 ? 1 : ap < 1.5 ? 0.72 : ap < 2.6 ? 0.3 : 0.13; if (m && mv > 0.9 && azar() < quiere) { const l = dist(m, p), v = lim(l * 1.05 + 4.6, 6, 12), t = l / v; chuta(p, m.x + m.vx * t * 0.9 + al(-0.35, 0.35), m.z + m.vz * t * 0.9 + al(-0.35, 0.35), v, l > 8 && azar() < 0.5 ? al(2, 3.4) : 0, m); return; }
    if (p.n === 0 && azar() < 0.4) chuta(p, d * al(0, 5), al(-4, 4), al(11, 13), 3.6);
  }
  function lleva(p, dt) { // conduce: hacia la portería, apartándose de quien le sale
    const d = s(p.e), gx = d * LARGO; let x = gx - p.x, z = -p.z * 0.35 + Math.sin(p.vaga * 2.1) * 2; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    for (const o of rival(p)) { const ox = o.x - p.x, oz = o.z - p.z, w = Math.hypot(ox, oz); if (w > 3.4 || ox * d < -0.8) continue; const k = (1 - w / 3.4) * 1.5; z -= Math.sign(oz || al(-1, 1)) * k; x -= (ox / (w || 1)) * k * 0.35; }
    if (Math.abs(p.z) > ANCHO - 0.9 && z * p.z > 0) z = -Math.sign(p.z) * 0.4; p.vaga += dt; const m = Math.hypot(x, z) || 1;
    mueve(p, p.x + (x / m) * 3, p.z + (z / m) * 3, p.n === 0 ? 1.6 : VMAX * 0.84, dt); p.toque = (p.toque || 0) + p.v * dt; const f = 0.42 + 0.3 * Math.abs(Math.sin(p.toque * 1.25)) * Math.min(1, p.v / 3);
    B.x = p.x + Math.sin(p.a) * f; B.z = p.z + Math.cos(p.a) * f; B.y = 0; B.vx = p.vx; B.vz = p.vz; if (Math.abs(p.x) > LARGO - 0.6 && p.x * d > 0) p.piensa = 0;
  }

  // ---------- balón suelto ----------
  function rueda(dt) {
    B.x += B.vx * dt; B.z += B.vz * dt; B.vy -= 9.8 * dt; B.y += B.vy * dt; if (B.y < 0) { B.y = 0; B.vy = B.vy < -1.2 ? -B.vy * 0.52 : 0; B.vx *= 0.93; B.vz *= 0.93; }
    const v = Math.hypot(B.vx, B.vz), f = (B.y > 0.05 ? 0.25 : 2.1) * dt; if (v > 0) { const k = Math.max(0, v - f) / v; B.vx *= k; B.vz *= k; } if (B.corta > 0) B.corta -= dt;
    if (Math.abs(B.x) > LARGO && P.fase === 'juego') {
      if (Math.abs(B.z) < POSTE - 0.08 && B.y < LISTON - 0.06) return gol(B.x > 0 ? 1 : -1);
      if (Math.abs(B.z) < POSTE + 0.1 && B.y < LISTON + 0.1) { B.vx *= -0.55; B.x = Math.sign(B.x) * (LARGO - 0.05); suceso('palo'); return; }
      const de = Math.sign(B.x) === s(B.ult) ? 1 - B.ult : B.ult, corner = Math.sign(B.x) === s(1 - B.ult); fuera(corner ? 1 - B.ult : de, corner ? [Math.sign(B.x) * (LARGO - 0.3), Math.sign(B.z || 1) * (ANCHO - 0.3)] : null, corner ? 'corner' : 'puerta');
    } else if (Math.abs(B.z) > ANCHO + 0.1 && P.fase === 'juego') fuera(1 - B.ult, [lim(B.x, -LARGO + 1, LARGO - 1), Math.sign(B.z) * (ANCHO - 0.02)], 'banda');
  }
  function fuera(e, donde, que) {
    P.fase = 'fuera'; espera = 0; B.tiro = 0; const p = donde ? cerca(J.filter((o) => o.e === e && o.n), { x: donde[0], z: donde[1] })[0] : portero(e); quien = p; falta = { x: donde ? donde[0] : -s(e) * (LARGO - 1.6), z: donde ? donde[1] : 0, que, deja: 0 }; suceso(que, { e });
  }
  function gol(lado) { const e = s(0) === lado ? 0 : 1; if (!amistoso) P.goles[e]++; P.total++; P.ultimo = { e, n: B.chuto && B.chuto.e === e ? B.chuto.n : 4, minuto: minuto() }; P.fase = 'gol'; espera = 0; quien = B.chuto && B.chuto.e === e ? B.chuto : J[e * 6 + 4]; B.tiro = 0; suelta(); suceso('gol', { e }); }
  function coge(dt) {
    if (B.corta > 0 && !B.tiro) return; const v = Math.hypot(B.vx, B.vz);
    for (const p of J) {
      if (p.quieto > 0) continue; const d = dist(p, B), guarda = p.n === 0 && Math.abs(p.x) > LARGO - 3.6, al2 = guarda ? 1 : 0.62; if (d > al2 || B.y > (guarda ? 1.9 : 1.1)) continue;
      if (B.tiro && guarda && B.ult !== p.e) { if (p.probo === B.chuto) continue; p.probo = B.chuto; if (azar() < 0.78 - (v - 12) * 0.05) { suceso('parada', { e: p.e }); B.tiro = 0; if (azar() < 0.6) { toma(p); return; } B.vx = -B.vx * 0.35 + al(-1, 1); B.vz = B.vz * 0.4 + (B.z > p.z ? 1 : -1) * al(2, 4); B.vy = 1.4; B.ult = p.e; return; } continue; }
      if (B.tiro && B.ult === p.e) continue; const facil = B.pase === p ? 14 : 7.5; if (v > facil && azar() > dt * 9) continue; toma(p); return;
    }
  }
  function toma(p) { B.de = p; B.ult = p.e; B.pase = null; B.tiro = 0; B.y = 0; B.vy = 0; p.piensa = p.n === 0 ? al(0.9, 1.6) : al(0.3, 0.9); p.toque = 0; J.forEach((o) => { o.probo = null; }); }

  const minuto = () => (P.parte === 1 ? Math.min(45, 1 + Math.floor((P.t / PARTE) * 45)) : P.parte === 2 ? Math.min(90, 46 + Math.floor((P.t / PARTE) * 45)) : 90);
  function paso(dt) {
    P.reloj += dt; for (const p of J) if (p.quieto > 0) p.quieto -= dt;
    if (P.fase === 'descanso' || P.fase === 'final') { // se van hacia la banda de la grada, y vuelven
      espera += dt; for (const p of J) { const g = P.fase === 'final' && espera < 9; mueve(p, g ? p.l * 9 + (p.e ? 3.2 : -3.2) + p.f * 2 : (p.e ? 1 : -1) * (4 + p.n * 0.9), g ? -ANCHO + 1.6 : -ANCHO + 0.7 + (p.n % 2) * 0.9, g ? 2.4 : 1.5, dt); if (p.v < 0.4) gira(p, Math.PI, dt * 0.7); p.brazos += ((g && espera > 3 ? 1 : 0) - p.brazos) * Math.min(1, dt * 4); }
      mueve(A, 0, 0.6, 1.4, dt); B.vx = B.vz = 0; aparta();
      if (P.fase === 'descanso' && espera > DESCANSO) { P.parte = 2; P.t = 0; P.lado = -P.lado; alCentro(1); suceso('vuelve'); } return;
    }
    if (P.fase !== 'gol') P.t += dt;
    if (P.fase === 'saque') {
      espera += dt; let todos = true; for (const p of J) { const [x, z] = casa(p, true), d = mueve(p, x, z, espera > 5 ? 3.4 : TROTE, dt); p.brazos *= 0.94; if (d > 1.2) todos = false; } mueve(A, 0.4, 2.4, TROTE, dt); B.x = B.z = B.y = B.vx = B.vz = 0; aparta();
      if ((todos && espera > 1.6) || espera > 11) { P.fase = 'juego'; suceso('pita'); const m = J[saca * 6 + (azar() < 0.5 ? 4 : 2)]; chuta(quien, m.x, m.z, 7, 0, m); } return;
    }
    if (P.fase === 'gol') { // el que lo ha metido corre hacia la grada, y los suyos con él
      espera += dt; const e = quien.e; if (espera < 0.5) rueda(dt); else { B.vx *= 0.9; B.vz *= 0.9; B.y = 0; B.x += B.vx * dt; B.x = lim(B.x, -LARGO - 0.55, LARGO + 0.55); }
      for (const p of J) { if (p.e === e && p.n) { const k = p === quien; mueve(p, k ? lim(quien.x - s(e) * 1.5, -9, 9) : quien.x + Math.sin(p.n * 1.3) * 1.15, k ? -ANCHO + 1.3 : quien.z + 0.4 + Math.cos(p.n * 1.3) * 1.05, k ? 4.4 : 4.6, dt); if (p.v < 0.6) gira(p, Math.PI, dt); p.brazos += (1 - p.brazos) * Math.min(1, dt * 5); } else { mueve(p, p.x * 0.96, p.z * 0.96, 1.1, dt); p.brazos *= 0.9; } } mueve(A, 0, 2, 1.8, dt); aparta();
      if (espera > CELEBRA) { suceso('saque'); alCentro(1 - e); } return;
    }
    if (P.fase === 'fuera') {
      espera += dt; if (espera < 0.7) rueda(dt); else { const k = Math.min(1, dt * 4); B.x += (falta.x - B.x) * k; B.z += (falta.z - B.z) * k; B.y = Math.max(0, B.y - dt * 2); B.vx = B.vz = B.vy = 0; }
      for (const p of J) { if (p === quien) { const o = falta.que === 'puerta' ? -s(p.e) * 0.7 : 0; mueve(p, falta.x + o + (falta.que === 'corner' ? Math.sign(falta.x) * 0.25 : 0), falta.z + (falta.que === 'puerta' ? 0 : Math.sign(falta.z) * 0.4), 3.9, dt); } else { const [x, z] = casa(p); mueve(p, x, z, TROTE, dt); } p.brazos *= 0.9; } arbitra(dt); aparta();
      if (espera > 1.2 && (dist(quien, falta) < 1.1 || espera > 7)) { B.x = falta.x; B.z = falta.z; B.y = 0; P.fase = 'juego'; B.ult = quien.e; const p = quien, d = s(p.e); if (falta.que === 'corner') chuta(p, d * (LARGO - al(1.5, 4)), al(-1.8, 1.8), al(8.5, 10.5), al(3, 4.2)); else if (falta.que === 'puerta') { const o = mios(p).sort((a, b) => limpio(p, b.x, b.z) - limpio(p, a.x, a.z))[0]; chuta(p, o.x, o.z, lim(dist(o, p) + 4.5, 7, 12), dist(o, p) > 8 ? 2.6 : 0, o); } else { let m = null, mv = -9; for (const o of mios(p)) { const l = dist(o, p), v = Math.min(3, limpio(p, o.x, o.z)) - Math.abs(l - 5) * 0.25 - (o.n ? 0 : 3); if (v > mv) { mv = v; m = o; } } chuta(p, m.x, m.z, lim(dist(m, p) + 3.8, 5.5, 9.5), 1.2, m); } }
      return;
    }
    // Se está jugando
    const sale = B.de, futuro = { x: B.x + B.vx * 0.45, z: B.z + B.vz * 0.45 }; let va = [null, null];
    if (!sale) for (const e of [0, 1]) va[e] = B.pase && B.pase.e === e ? B.pase : cerca(J.filter((o) => o.e === e && (o.n || Math.abs(B.x + s(e) * LARGO) < 4)), futuro)[0]; else va[1 - sale.e] = cerca(J.filter((o) => o.e !== sale.e && o.n), sale)[0];
    const segundo = sale ? cerca(J.filter((o) => o.e !== sale.e && o.n && o !== va[1 - sale.e]), sale)[0] : null;
    for (const p of J) {
      p.brazos *= 0.94; if (p === sale) { if (p.quieto <= 0) lleva(p, dt); continue; }
      if (p.quieto > 0 && p.patea > 0) { mueve(p, p.x + p.vx * 0.3, p.z + p.vz * 0.3, 1.5, dt); continue; }
      if (p.n === 0 && !(va[p.e] === p && !sale)) { const [x, z] = portea(p, s(p.e)); let zz = z; if (B.tiro && B.ult !== p.e && Math.abs(B.vx) > 2) { const t = (p.x - B.x) / B.vx; if (t > 0) zz = lim(B.z + B.vz * t, -POSTE, POSTE); } mueve(p, x, zz, B.tiro ? 4.4 : 2.6, dt); p.brazos = Math.max(p.brazos, B.tiro && dist(p, B) < 4 ? 0.7 : 0); gira(p, Math.atan2(B.x - p.x, B.z - p.z), dt * 2); continue; }
      if (va[p.e] === p) { const q = sale ? { x: sale.x + sale.vx * 0.25 - s(p.e) * 0.35, z: sale.z + sale.vz * 0.25 } : { x: B.x + B.vx * lim(dist(p, B) / 9, 0, 0.7), z: B.z + B.vz * lim(dist(p, B) / 9, 0, 0.7) }; mueve(p, q.x, q.z, VMAX, dt, 0.4); continue; }
      if (p === segundo) { const g = -s(p.e) * LARGO; mueve(p, sale.x + (g - sale.x) * 0.28, sale.z * 0.75, VMAX * 0.85, dt); continue; }
      const [x, z] = casa(p), l = Math.hypot(x - p.x, z - p.z); mueve(p, x, z, l > 4 ? VMAX * 0.86 : l > 1.5 ? TROTE : 1.5, dt);
    }
    if (sale) {
      sale.piensa -= dt; const o = va[1 - sale.e]; if (o && sale.n && dist(o, sale) < 0.95 && azar() < dt * (1.15 + (o.e === 1 ? ventaja : -ventaja))) { if (azar() < 0.55) toma(o); else { suelta(); B.vx = al(-3.5, 3.5); B.vz = al(-3.5, 3.5); B.ult = o.e; B.corta = 0.2; sale.quieto = 0.5; } } else if (sale.piensa < 0) { sale.piensa = al(0.25, 0.6); decide(sale); }
    } else { rueda(dt); if (P.fase === 'juego') coge(dt); if (B.tiro && Math.hypot(B.vx, B.vz) < 4) B.tiro = 0; }
    arbitra(dt); aparta();
    if (P.t > PARTE && !B.tiro && (P.t > PARTE + 6 || Math.abs(B.x) < LARGO * 0.55)) { if (P.parte === 1) { P.fase = 'descanso'; suceso('descanso'); } else { P.fase = 'final'; P.parte = 3; suceso('final'); } espera = 0; suelta(); }
  }
  const arbitra = (dt) => { const x = lim(B.x * 0.8, -10, 10), z = lim(B.z > 0 ? B.z - 3.4 : B.z + 3.4, -5.5, 5.5), d = Math.hypot(x - A.x, z - A.z); mueve(A, x, z, d > 3 ? 3.9 : d > 1 ? 2.3 : 1, dt); };

  saca = azar() < 0.5 ? 0 : 1; alCentro(saca); coloca();
  return Object.assign(P, { minuto, acabado: () => P.fase === 'final', desde: () => espera, sacador: () => quien,
    // Avanza dt segundos, a trocitos: así da igual cuántas imágenes por segundo haya
    avanza(dt) { let n = Math.min(400, Math.ceil(dt / 0.05)); const h = dt / n; while (n-- > 0) paso(h); },
    // Se adelanta el partido sin verlo
    salta(seg) { for (let t = 0; t < seg && P.fase !== 'final'; t += 0.08) paso(0.08); P.sucesos.length = 0; } });
}
