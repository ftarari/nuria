// Quién hay en casa: el personaje de Nuria, los que viven con ella y las visitas. Van de una estancia a otra, se sientan,
// miran un cuadro o por la ventana, charlan y saludan a quien pasea. Todo en metros. La casa la dibuja js/casa3d.js.
import * as THREE from './lib/three.min.js';
import { crearPersona, corto } from './gente-vida.js';
import { altoCadera } from './gente-andares.js';
import { crearTaller, finura } from './gente-taller.js';
import { crearManchas } from './gente-lejos.js';
import { camino } from './andar.js';

const lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)], suave = (x) => x * x * (3 - 2 * x), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HABLA = ['charla_a', 'charla_b', 'charla_a', 'neutra'], OYE = ['cruzados', 'jarras', 'neutra', 'orgullosa'];
const ABIERTAS = ['a', 'b', 'c', 'd', 'e', 'f'].map((x) => 'sentada_' + x), CERRADAS = ['b', 'c', 'e', 'f', 'f'].map((x) => 'sentada_' + x), sentada = (s) => una(s.hueco ? ABIERTAS : CERRADAS); // en un sofá, cerrado por debajo, no se pueden meter los pies
const NALGAS = 0.105, SENTARSE = 1.05, DENTRO = 0.72, OJOS = 0.93; // de la cadera al asiento · segundos en sentarse · en casa se anda más despacio

// escena: dónde se cuelgan · mundo: por dónde se puede andar (casa3d.js) · lugares(): { salas, asientos, miras } · salaEn(x, z)
// luz: lo que hay que añadir al material para que les den las lámparas · avisa(): hay que volver a dibujar
export function creaHabitantes({ escena, mundo, lugares, salaEn, luz, quieto = false, avisa = () => {} }) {
  const grupo = new THREE.Group(), manchas = crearManchas(12); grupo.add(manchas.malla); escena.add(grupo);
  let L = [], S = null, nivel = 3, vivas = 0, taller = null, mat = null, vivo = true, yo = null, ausente = null, vista = null, modo = 'sala', cola = Promise.resolve();
  const sitios = () => S || (S = lugares());

  // ---------------- Quién está ----------------
  // l: lo que devuelve enCasa() de personajes-datos.js
  function pon(l) {
    const antes = [...L, ...(ausente ? [ausente] : [])]; ausente = null; L = l.map((q, i) => { const p = antes.find((k) => k.mio.id === q.id); if (p) { if (p.sale) { p.sale = 0; p.pts = p.fin = null; } p.mio = q; } return p || nace(q, i); });
    for (const p of antes) if (!L.includes(p)) seVa(p); if (modo === 'andar') esconde();
    if (antes.length) for (const p of L) if (p.x > 900 && !quieto) { const e = sitios().puerta; p.x = e.x; p.z = e.z; p.rumbo = p.quiere = Math.PI; } // las visitas entran por la puerta de la calle
  }
  // Se despide y se marcha por la puerta; si no se le está viendo, ya no está
  function seVa(p) { const e = sitios().puerta; if (quieto || !p.fig || !p.fig.malla.visible) { muere(p); return; } suelta(p); p.saluda(); p.sale = 1; L.push(p); }
  function nace(q, i) {
    const p = Object.assign(crearPersona(q.f, { anda: q.anda, quieta: q.quieta, ritmo: al(0.92, 1.05) }), { mio: q, sala: null, pts: null, fin: null, para: 0, silla: null, sentado: 0, pasa: null, con: null, visto: 0, dicho: al(1, 4), atento: 0, atasco: 0, sinver: 0, cambia: 0, espera: 0, orden: i, x: 1e3 });
    cola = cola.then(() => encarna(p)); return p;
  }
  async function encarna(p, veces = 0) {
    if (!vivo || p.muerto || p.fig) return; if (!taller) { taller = crearTaller({ nivel, donde: 'casa' }); taller.alCambiar(avisa); mat = taller.deCasa(luz); }
    const suyo = taller; try { const { fig, g } = await taller.figura(p.ficha, mat); if (!vivo || p.muerto || suyo !== taller) { fig.dispose(); return; } fig.malla.material = mat; fig.malla.receiveShadow = true; fig.malla.castShadow = !!vivas; fig.malla.rotation.order = 'YXZ'; fig.malla.visible = false; p.encarna(fig, g); grupo.add(fig.malla); avisa(); } catch (e) { if (veces < 3) { await new Promise((r) => setTimeout(r, 2500 * (veces + 1))); await encarna(p, veces + 1); } }
  }
  function muere(p) { p.muerto = true; suelta(p); p.silla = null; if (p.fig) { grupo.remove(p.fig.malla); p.fig.dispose(); p.fig = null; } }
  // Ya no va a sentarse. Con la silla se va también la intención: si quedase, en el paso siguiente buscaría una silla que no hay
  function olvidaSilla(p) { p.silla = p.va = null; if (p.pasa && !p.pasa.sube) { p.pasa = null; p.postura(p.propia); } }
  // Deja lo que tenía entre manos: la silla, la charla o el camino
  function suelta(p) { p.pts = p.fin = null; if (!p.sentado) olvidaSilla(p); if (p.con) { const c = p.con; for (const o of c.M) if (o.con === c) { o.con = null; if (!o.silla) o.postura(o.propia); o.para = Math.min(o.para, 1); } } }

  // ---------------- Sitios ----------------
  const ocupada = (s) => L.some((p) => p.silla && p.silla.k === s.k) || (yo && yo.pie && Math.hypot(yo.x - s.x, yo.z - s.z) < 0.45);
  const lejosDeTodos = (x, z, r = 0.6, menos = null) => !L.some((p) => p !== menos && p.x < 900 && Math.hypot(p.x - x, p.z - z) < r) && !(yo && yo.pie && Math.hypot(yo.x - x, yo.z - z) < 0.8);
  // El punto libre más cercano, sin salirse de la estancia
  function hueco(x, z, tope = 2.6, menos = null) { for (let r = 0; r <= tope; r += 0.14) for (let i = 0, n = Math.max(1, Math.round(r * 18)); i < n; i++) { const a = (i / n) * Math.PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (mundo.libre(X, Z) && lejosDeTodos(X, Z, 0.5, menos)) return [X, Z]; } return null; }
  // Desde dónde se sienta uno: delante de la silla si se puede; si no, a un lado
  function pie(s) { for (let r = 0.42; r < 1.15; r += 0.12) for (const g of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = s.x + Math.sin(s.giro + g) * r, z = s.z + Math.cos(s.giro + g) * r; if (mundo.libre(x, z)) return [x, z]; } return null; }
  function manda(p, x, z, fin) { const r = camino(mundo, p.x, p.z, x, z); if (!r || r.length < 1) return false; const u = r[r.length - 1]; if (Math.hypot(u[0] - x, u[1] - z) > 0.45) return false; if (r.length > 1) r.shift(); p.pts = r; p.fin = fin; p.atasco = 0; return true; }

  // ---------------- Qué hace cada uno ----------------
  function sienta(p, s) { const q = pie(s); if (!q) return false; p.silla = s; if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.25 || manda(p, q[0], q[1], null)) { p.va = 'sienta'; return true; } p.silla = null; return false; }
  function levanta(p) { if (!p.silla) return; const s = p.silla, q = pie(s) || hueco(s.x, s.z) || [s.x + Math.sin(s.giro) * 0.5, s.z + Math.cos(s.giro) * 0.5]; p.pasa = { t: 0, de: [p.x, p.z], a: q, sube: 1 }; p.postura(p.propia); p.para = 0; }
  function charla(p, o) {
    const x0 = (p.x + o.x) / 2, z0 = (p.z + o.z) / 2, h = hueco(o.x + ((p.x - o.x) / (dist(p, o) || 1)) * 0.95, o.z + ((p.z - o.z) / (dist(p, o) || 1)) * 0.95, 1.2, p); void x0; void z0; if (!h || Math.hypot(h[0] - o.x, h[1] - o.z) > 1.7) return false; const c = { M: [p, o], t: 0, dur: al(14, 34), sig: 0, habla: 0 };
    if (!manda(p, h[0], h[1], () => { c.ya = true; p.quiere = Math.atan2(o.x - p.x, o.z - p.z); p.para = c.dur; if (!o.silla) { o.pts = null; o.quiere = Math.atan2(p.x - o.x, p.z - o.z); o.para = c.dur; } })) return false; p.con = o.con = c; if (!o.silla) o.para = Math.max(o.para, 14); return true;
  }
  function plan(p) {
    if (p.sale) { const e = sitios().puerta, fin = () => { muere(p); L = L.filter((o) => o !== p); avisa(); }; if (p.sale++ > 3 || !manda(p, e.x, e.z, fin)) fin(); return; }
    const D = sitios(); p.va = null; const aqui = salaEn(p.x, p.z), otra = Math.random(); let sala = aqui; // casi siempre siguen en la misma estancia, y si se pasea por la casa procuran estar cerca
    if (D.salas.includes(vista) && aqui !== vista && otra < (modo === 'andar' ? 0.45 : 0.3)) sala = vista; else if (otra > 0.86) sala = una(D.salas); if (!D.salas.includes(sala)) sala = D.salas[0];
    const r = Math.random();
    if (r < 0.46) { const l = D.asientos.filter((s) => s.sala === sala && !ocupada(s)); if (l.length && sienta(p, una(l))) return; }
    if (r < 0.64) { const l = L.filter((o) => o !== p && !o.con && !o.pasa && !o.pts && o.x < 900 && salaEn(o.x, o.z) === sala && dist(o, p) > 0.6); if (l.length && charla(p, una(l))) return; }
    if (r < 0.88) { const l = D.miras.filter((m) => m.sala === sala && lejosDeTodos(m.x, m.z, 0.7, p)); if (l.length) { const m = una(l); if (manda(p, m.x, m.z, () => { p.quiere = m.giro; p.mirando = [m.a[0], m.a[1], m.a[2]]; p.para = al(7, 16); })) return; } }
    const q = sala.q; for (let i = 0; i < 12; i++) { const x = al(q[0] + 0.4, q[2] - 0.4), z = al(q[1] + 0.4, q[3] - 0.4); if (mundo.libre(x, z) && lejosDeTodos(x, z, 0.8, p) && manda(p, x, z, () => { p.para = al(2, 6); })) return; } p.para = al(1.5, 4);
  }

  // ---------------- Andar entre los muebles ----------------
  function anda(p, dt) {
    const P = p.pts; let q = P[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); while (P.length > 1 && d < 0.3) { P.shift(); q = P[0]; dx = q[0] - p.x; dz = q[1] - p.z; d = Math.hypot(dx, dz); }
    if (P.length === 1 && d < 0.14) { llega(p); return; }
    p.quiere = Math.atan2(dx, dz); const g = Math.abs(corto(p.quiere - p.rumbo)); let v = p.paso() * DENTRO * (g > 1 ? 0.08 : g > 0.45 ? 0.45 : 1) * (P.length === 1 ? lim(d / 0.6, 0.35, 1) : d < 0.7 ? 0.75 : 1);
    if (p.sinver <= 0) for (const o of [...L, ...(yo && yo.pie ? [yo] : [])]) if (o !== p) { const ex = o.x - p.x, ez = o.z - p.z, f = ex * Math.sin(p.rumbo) + ez * Math.cos(p.rumbo), s = Math.abs(ex * Math.cos(p.rumbo) - ez * Math.sin(p.rumbo)); if (f > 0 && f < 0.75 && s < 0.42) { v = 0; p.espera += dt; if (p.espera > al(1.2, 2.4)) { p.espera = 0; if (o === yo) { suelta(p); p.para = 1.5; return; } p.sinver = 1.6; } break; } } // si alguien estorba, espera un poco
    p.sinver -= dt; p.pide = v; if (p.vel < 0.05 && v > 0.1 && g < 0.6) { p.atasco += dt; if (p.atasco > 2.5) { suelta(p); p.para = 0.5; } } else p.atasco = Math.max(0, p.atasco - dt);
  }
  function llega(p) { p.pts = null; p.pide = 0; const f = p.fin; p.fin = null; if (f) f(); }
  // Sentarse y levantarse: se vuelve de espaldas al asiento y se deja caer
  function sentarse(p, dt) {
    const s = p.silla; if (p.pasa) { const q = p.pasa; q.t += dt / SENTARSE; const k = suave(lim(q.t, 0, 1)); p.x = q.de[0] + (q.a[0] - q.de[0]) * k; p.z = q.de[1] + (q.a[1] - q.de[1]) * k; p.sentado = q.sube ? 1 - k : k; if (q.t >= 1) { p.pasa = null; if (q.sube) { p.silla = null; p.sentado = 0; p.para = al(0.3, 1.2); } else { p.para = al(26, 75); p.cambia = al(8, 20); } } return; }
    p.pide = 0; p.quiere = s.giro; if (p.vel < 0.05 && Math.abs(corto(p.rumbo - s.giro)) < 0.2) { p.va = null; p.pasa = { t: 0, de: [p.x, p.z], a: [s.x, s.z] }; p.postura(sentada(p.silla)); }
  }
  // A quién mira
  function atiende(p, dt) {
    p.visto -= dt; p.dicho -= dt; if (p.atento > 0) p.atento -= dt; else p.ve = p.mirando || null; if (p.pts) p.mirando = null; const cara = (o) => [o.x, (o.y || 0) + o.alto * OJOS - (o.sentado || 0) * 0.42, o.z];
    if (yo && yo.pie && dist(p, yo) < 4.2 && salaEn(yo.x, yo.z) === p.sala) { const a = Math.abs(corto(Math.atan2(yo.x - p.x, yo.z - p.z) - p.rumbo)); if (a < 1.5 && p.visto < 0) { p.atento = al(1.8, 4); p.visto = al(4, 9); } if (p.atento > 0) p.ve = [yo.x, yo.y, yo.z]; if (p.dicho < 0 && a < 1.2) { p.dicho = al(60, 120); p.atento = 3; p.saluda(); } return; }
    if (p.con && p.con.ya) return; if (p.visto < 0) { p.visto = al(4, 10); const l = L.filter((o) => o !== p && o.sala === p.sala && dist(o, p) < 3.6 && Math.abs(corto(Math.atan2(o.x - p.x, o.z - p.z) - p.rumbo)) < 1.3); if (l.length && !p.pts) { p.atento = al(2, 5); p.ve = cara(una(l)); } }
  }
  function habla(c, dt) { if (!c.ya) return; c.t += dt; if ((c.sig -= dt) < 0) { c.sig = al(3.5, 8); c.habla = 1 - c.habla; c.M.forEach((p, i) => { if (!p.silla) p.postura(una(i === c.habla ? HABLA : OYE)); }); } c.M.forEach((p, i) => { const o = c.M[1 - i]; if (!(yo && yo.pie && p.atento > 0)) p.ve = [o.x, o.alto * OJOS - o.sentado * 0.42 + (i !== c.habla && c.sig % 2.2 < 0.7 ? Math.sin(c.t * 9) * 0.05 : 0), o.z]; }); if (c.t > c.dur) suelta(c.M[0]); }

  // ---------------- Colocarlos sin que se vea ----------------
  function sentadoYa(p, s) { p.sentado = 0; suelta(p); p.silla = s; p.pasa = null; p.sentado = 1; p.x = s.x; p.z = s.z; p.rumbo = p.quiere = s.giro; p.vel = p.pide = 0; p.postura(sentada(s), true); p.para = al(8, 60); p.cambia = al(6, 20); }
  function coloca(p, sala, dePie = 0.45) {
    const D = sitios(), l = D.asientos.filter((s) => s.sala === sala && !ocupada(s) && pie(s)); p.sentado = 0; suelta(p); p.pasa = null; p.vel = p.pide = 0; p.va = null;
    if (l.length && Math.random() > dePie) { sentadoYa(p, una(l)); p.sala = sala; return true; }
    const m = D.miras.filter((x) => x.sala === sala && lejosDeTodos(x.x, x.z, 0.8, p)); p.postura(p.propia, true); if (m.length && Math.random() < 0.6) { const x = una(m); p.x = x.x; p.z = x.z; p.rumbo = p.quiere = x.giro; p.mirando = x.a; p.para = al(3, 12); p.sala = sala; return true; }
    const q = sala.q, h = hueco(al(q[0] + 0.6, q[2] - 0.6), al(q[1] + 0.6, q[3] - 0.6), 2, p); if (!h || salaEn(h[0], h[1]) !== sala) return false; p.x = h[0]; p.z = h[1]; p.rumbo = p.quiere = Math.atan2((q[0] + q[2]) / 2 - p.x, (q[1] + q[3]) / 2 - p.z) + al(-0.5, 0.5); p.para = al(0.5, 5); p.sala = sala; return true;
  }
  // Al mirar otra estancia, que haya alguien: los que no se ven pasan a ella
  function reune(sala) {
    const D = sitios(); vista = sala; for (const p of L) if (p.x > 900) { const s = D.salas.includes(sala) && (!p.orden || Math.random() < 0.55) ? sala : una(D.salas); if (!coloca(p, s)) for (const k of D.salas) if (coloca(p, k)) break; }
    if (!sala || !D.salas.includes(sala)) return; const hay = L.filter((p) => p.sala === sala).length, fuera = L.filter((p) => p.sala !== sala && !p.con), n = Math.min(fuera.length, Math.max(0, Math.min(3, Math.ceil(L.length * 0.5)) - hay)); fuera.sort(() => Math.random() - 0.5); for (let i = 0; i < n; i++) coloca(fuera[i], sala);
  }
  // Se han movido los muebles: cada uno sigue en su silla si aún está, y nadie se queda dentro de un armario
  function cambian() {
    S = null; const D = sitios(); for (const p of L) { if (p.x > 900) continue; if (p.silla) { const s = D.asientos.find((k) => k.k === p.silla.k); if (s && !p.pasa && p.sentado === 1) { p.silla = s; p.x = s.x; p.z = s.z; p.rumbo = p.quiere = s.giro; p.sala = s.sala; continue; } } else if (mundo.libre(p.x, p.z, 0.12)) { p.pts = p.fin = null; continue; }
      p.sentado = 0; suelta(p); p.pasa = null; p.va = null; p.postura(p.propia, true); const h = hueco(p.x, p.z, 3, p); if (h) { p.x = h[0]; p.z = h[1]; p.para = al(0.5, 2); } else if (!D.salas.some((k) => coloca(p, k))) p.x = 1e3; }
  }
  // Al pasear, Nuria es su personaje: no se la ve
  function esconde() { const p = L.find((q) => q.mio.yo); if (!p) return; p.sentado = 0; suelta(p); if (p.fig) p.fig.malla.visible = false; ausente = p; L = L.filter((q) => q !== p); }

  const V = new THREE.Vector3();
  return {
    pon, reune, cambian, aqui(sala) { vista = sala; }, muda(sala) { S = null; for (const p of L) { p.sentado = 0; suelta(p); p.pasa = null; p.va = null; p.x = 1e3; } reune(sala); }, get lista() { return L; }, get hay() { return L.length + (ausente ? 1 : 0); },
    mira(m) { if (m === modo) return; const de = modo; modo = m; if (m === 'andar') esconde(); else if (de === 'andar' && ausente) { const p = ausente; ausente = null; L.unshift(p); p.sentado = 0; p.pasa = null; p.vel = 0; p.postura(p.propia, true); const h = yo && hueco(yo.x, yo.z, 1.5, p); if (h) { p.x = h[0]; p.z = h[1]; p.rumbo = p.quiere = yo.rumbo; p.para = 3; p.sala = salaEn(p.x, p.z); } else p.x = 1e3; } },
    // cam: la cámara, con sus matrices al día · alto: alto de la imagen en puntos · ve(sala): si esa estancia se está viendo
    paso(dt, cam, alto, ve) {
      const e = cam.matrixWorld.elements; yo = { x: cam.position.x, y: cam.position.y, z: cam.position.z, rumbo: Math.atan2(-e[8], -e[10]), pie: modo === 'andar', alto: 1.65, sentado: 0 }; const K = alto / (2 * Math.tan((cam.fov * Math.PI) / 360)); manchas.empieza(); let vistos = 0; const cs = new Set();
      for (const p of L) {
        if (p.x > 900) continue; p.sala = salaEn(p.x, p.z) || p.sala;
        if (!quieto && dt > 0) {
          atiende(p, dt); if (p.con && !cs.has(p.con)) { cs.add(p.con); habla(p.con, dt); }
          if (p.pasa || (p.va === 'sienta' && !p.pts)) sentarse(p, dt); else if (p.pts) anda(p, dt); else if (p.para > 0) { p.pide = 0; p.para -= dt; if (p.silla && (p.cambia -= dt) < 0) { p.cambia = al(10, 24); p.postura(sentada(p.silla)); } if ((p.para <= 0 || p.sale) && p.silla) levanta(p); if (p.para <= 0) p.mirando = null; } else if (!p.con || p.con.ya) plan(p); else p.para = 1;
          p.vive(dt);
        }
        const m = p.fig && p.fig.malla; if (!m) continue; m.visible = ve(p.sala); if (!m.visible) { if (p.sale) { muere(p); L = L.filter((o) => o !== p); } continue; } vistos++;
        const d = Math.hypot(p.x - yo.x, p.z - yo.z, yo.y - 1), px = (p.alto / Math.max(0.4, d)) * K; p.dist = d; p.fig.nivel(px > (nivel > 1 ? 430 : 620) ? 0 : px > 150 ? 1 : 2); p.dibuja(); const s = p.silla, k = p.sentado; if (k > 0 && s) { m.position.y = lim(s.y + NALGAS - altoCadera(p.esq), -0.09, 0.4) * k; const r = s.mece ? s.mece(k) * k : 0; m.rotation.x = r; } else { m.position.y = 0; m.rotation.x = 0; } p.y = m.position.y;
        manchas.pon(p.x + Math.sin(p.rumbo) * 0.14 * k, -0.012, p.z + Math.cos(p.rumbo) * 0.14 * k, 0.3 + 0.04 * k);
      } manchas.acaba(); return vistos;
    },
    // Quién hay cerca de un punto, para abrirles las puertas
    cerca: (x, z, r) => L.some((p) => p.x < 900 && Math.hypot(p.x - x, p.z - z) < r && p.vel > 0.05),
    calidad(n, v, rehaz) {
      nivel = n; vivas = v; if (rehaz && taller && taller.finura !== finura(nivel)) { for (const p of ausente ? [...L, ausente] : L) { if (p.fig) { grupo.remove(p.fig.malla); p.fig.dispose(); p.fig = null; } cola = cola.then(() => encarna(p)); } taller.alCambiar(() => {}); taller.deja(); taller = mat = null; }
      for (const p of L) if (p.fig) p.fig.malla.castShadow = !!v;
    },
    // El que hay bajo el dedo. o: origen del rayo, d: dirección, tope: hasta dónde
    toca(o, d, tope) { let b = null, bt = tope; for (const p of L) { if (!p.fig || !p.fig.malla.visible) continue; const x = p.x - o.x, z = p.z - o.z, H = p.alto - p.sentado * 0.42; for (const h of [0.2, 0.45, 0.7, 0.92]) { const y = p.y + H * h - o.y, t = x * d.x + y * d.y + z * d.z; if (t > 0.2 && t < bt && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.2 + t * 0.004) { bt = t; b = p; } } } return b && { p: b, t: bt }; },
    llama(p) { p.atento = 4; p.visto = 6; p.dicho = 60; if (yo && yo.pie) { p.ve = [yo.x, yo.y, yo.z]; if (!p.silla && !p.con) { p.pts = p.fin = null; p.va = null; p.para = Math.max(p.para, 4); p.quiere = Math.atan2(yo.x - p.x, yo.z - p.z); } } p.saluda(); },
    // Dónde van sus nombres en la imagen
    rotulos(cam, w, h) { const R = []; for (const p of L) { if (!p.fig || !p.fig.malla.visible || (modo === 'andar' && (p.dist > 7 || (salaEn(yo.x, yo.z) !== p.sala && p.dist > 2.5)))) continue; V.set(p.x, p.y + p.alto - p.sentado * 0.42 + 0.14, p.z).project(cam); if (V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1) R.push({ id: p.mio.id, yo: p.mio.yo, nombre: p.mio.nombre, x: ((V.x + 1) / 2) * w, y: ((1 - V.y) / 2) * h, dist: p.dist }); } return R; },
    suelta() { vivo = false; for (const p of ausente ? [...L, ausente] : L) muere(p); L = []; escena.remove(grupo); manchas.suelta(); if (taller) { taller.alCambiar(() => {}); taller.deja(); } },
  };
}
