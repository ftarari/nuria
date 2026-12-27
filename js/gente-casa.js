// Quién hay en casa: el personaje de Nuria, los que viven con ella y las visitas. Van de una estancia a otra, se sientan, usan las cosas
// (js/gente-usos.js), miran un cuadro o por la ventana, charlan y saludan a quien pasea. Todo en metros. La casa la dibuja js/casa3d.js.
import * as THREE from './lib/three.min.js';
import { crearPersona, corto } from './gente-vida.js';
import { altoDePie, dondeHueso } from './gente-andares.js';
import { sirve } from './gente-usos-casa.js';
import { USOS, buscaUsos, contexto, dice, NALGAS, asienta, pisa, clavada, acomoda } from './gente-usos.js';
import { crearTaller, finura } from './gente-taller.js';
import { crearManchas } from './gente-lejos.js';
import { camino, encerrado } from './andar.js';

const lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)], suave = (x) => x * x * (3 - 2 * x), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HABLA = ['charla_a', 'charla_b', 'charla_a', 'neutra'], OYE = ['cruzados', 'jarras', 'neutra', 'orgullosa'];
const SENTARSE = 1.15, ECHARSE = 2, DENTRO = 0.72, OJOS = 0.93; // segundos en sentarse y en echarse · en casa se anda más despacio

// escena: dónde se cuelgan · mundo: por dónde se puede andar (casa3d.js) · lugares(): { salas, asientos, miras } · salaEn(x, z)
// luz: lo que hay que añadir al material para que les den las lámparas · mat: el de los muebles, para lo que cogen · hora(): la que es en la casa · avisa(): hay que volver a dibujar · alUsar(p, uso, fase): alguien empieza ('hace') o deja ('deja') algo
export function creaHabitantes({ escena, mundo, lugares, salaEn, luz, mat: matCosas, hora = () => 12, quieto = false, avisa = () => {}, alUsar = () => {} }) {
  const grupo = new THREE.Group(), manchas = crearManchas(12); grupo.add(manchas.malla); escena.add(grupo);
  let L = [], S = null, nivel = 3, vivas = 0, taller = null, mat = null, vivo = true, yo = null, ausente = null, fuera = false, vista = null, modo = 'sala', cola = Promise.resolve(); const V = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), EU = new THREE.Euler();
  const sitios = () => { if (!S) { S = lugares(); S.usos = buscaUsos({ ...S, mundo, salaEn, abierto }).filter((u) => { const q = u.pie || (u.s ? pie(u.s) : [u.x, u.z]); return q && abierto(...q); }); } return S; };
  const abierto = (x, z) => mundo.libre(x, z) && !encerrado(mundo, x, z); // se puede estar ahí, y también salir

  // ---------------- Quién está ----------------
  // l: lo que devuelve enCasa() de personajes-datos.js
  function pon(l) {
    const antes = [...L, ...(ausente ? [ausente] : [])]; ausente = null; L = l.map((q, i) => { const p = antes.find((k) => k.mio.id === q.id); if (p) { if (p.sale) { p.sale = 0; p.pts = p.fin = null; } p.mio = q; } return p || nace(q, i); });
    for (const p of antes) if (!L.includes(p)) seVa(p); if (modo === 'andar' && !fuera) esconde();
    if (antes.length) for (const p of L) if (p.x > 900 && !quieto) { const e = sitios().puerta; p.x = e.x; p.z = e.z; p.rumbo = p.quiere = Math.PI; } // las visitas entran por la puerta de la calle
  }
  // Se ha cambiado de ropa: la figura nueva sustituye a la de antes donde esté y como esté
  async function viste(q) {
    const p = quien(q.id); if (!p) return; Object.assign(p, { mio: q, ficha: q.f }); if (!p.fig) return; const suyo = taller; try { const { fig, g } = await taller.figura(q.f, mat); if (!vivo || p.muerto || suyo !== taller || p.ficha !== q.f) { fig.dispose(); return; } const a = p.fig, m = fig.malla; Object.assign(m, { material: mat, receiveShadow: true, castShadow: !!vivas }); m.rotation.copy(a.malla.rotation); m.rotation.order = 'YXZ'; m.position.copy(a.malla.position); m.visible = a.malla.visible; while (a.malla.children.length) m.add(a.malla.children[0]); grupo.remove(a.malla); a.dispose(); p.encarna(fig, g); grupo.add(m); avisa(); } catch (e) { /* se queda como estaba hasta que se vuelva a entrar */ }
  }
  // Se despide y se marcha por la puerta; si no se le está viendo, ya no está
  function seVa(p) { const e = sitios().puerta; if (quieto || !p.fig || !p.fig.malla.visible) { muere(p); return; } suelta(p); p.saluda(); p.sale = 1; L.push(p); }
  function nace(q, i) {
    const p = Object.assign(crearPersona(q.f, { anda: q.anda, quieta: q.quieta, ritmo: al(0.92, 1.05) }), { mio: q, sala: null, pts: null, fin: null, para: 0, silla: null, sentado: 0, pasa: null, con: null, visto: 0, dicho: al(1, 4), atento: 0, atasco: 0, sinver: 0, cambia: 0, espera: 0, orden: i, x: 1e3, uso: null, luego: null, hecho: '', manera: maneras() });
    cola = cola.then(() => encarna(p)); return p;
  }
  async function encarna(p, veces = 0) {
    if (!vivo || p.muerto || p.fig) return; if (!taller) { taller = crearTaller({ nivel, donde: 'casa' }); taller.alCambiar(avisa); mat = taller.deCasa(luz); }
    const suyo = taller; try { const { fig, g } = await taller.figura(p.ficha, mat); if (!vivo || p.muerto || suyo !== taller) { fig.dispose(); return; } fig.malla.material = mat; fig.malla.receiveShadow = true; fig.malla.castShadow = !!vivas; fig.malla.rotation.order = 'YXZ'; fig.malla.visible = false; p.encarna(fig, g); grupo.add(fig.malla); avisa(); } catch (e) { if (veces < 3) { await new Promise((r) => setTimeout(r, 2500 * (veces + 1))); await encarna(p, veces + 1); } }
  }
  function muere(p) { p.muerto = true; suelta(p); p.silla = null; quitaUso(p); if (p.fig) { grupo.remove(p.fig.malla); p.fig.dispose(); p.fig = null; } }
  // Ya no va a sentarse. Con la silla se va también la intención: si quedase, en el paso siguiente buscaría una silla que no hay
  function olvidaSilla(p) { p.silla = p.va = null; if (p.pasa && !p.pasa.sube) { p.pasa = null; p.postura(p.propia); } }
  // Deja lo que tenía entre manos: la silla, la charla, el camino o lo que iba a usar
  function suelta(p) { p.pts = p.fin = null; if (p.uso && p.uso.f === 'va') quitaUso(p); if (!p.sentado) olvidaSilla(p); if (p.con) { const c = p.con; for (const o of c.M) if (o.con === c) { o.con = null; if (!o.silla) o.postura(o.propia); o.para = Math.min(o.para, 1); } } }

  // ---------------- Sitios ----------------
  const ocupada = (s) => L.some((p) => p.silla && p.silla.k === s.k) || (yo && yo.pie && Math.hypot(yo.x - s.x, yo.z - s.z) < 0.45);
  const lejosDeTodos = (x, z, r = 0.6, menos = null) => !L.some((p) => p !== menos && p.x < 900 && Math.hypot(p.x - x, p.z - z) < r) && !(yo && yo.pie && Math.hypot(yo.x - x, yo.z - z) < 0.8);
  // El punto libre más cercano, sin salirse de la estancia
  function hueco(x, z, tope = 2.6, menos = null) { for (let r = 0; r <= tope; r += 0.14) for (let i = 0, n = Math.max(1, Math.round(r * 18)); i < n; i++) { const a = (i / n) * Math.PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (mundo.libre(X, Z) && lejosDeTodos(X, Z, 0.5, menos)) return [X, Z]; } return null; }
  // Desde dónde se sienta uno: delante de la silla si se puede; si no, a un lado
  const PIES = new WeakMap(); // los asientos se rehacen al mover los muebles, y con ellos esto
  function pie(s) {
    if (PIES.has(s)) return PIES.get(s); let malo = null, ok = null; for (let r = 0.42; r < 1.15 && !ok; r += 0.12) for (const g of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = s.x + Math.sin(s.giro + g) * r, z = s.z + Math.cos(s.giro + g) * r; if (!mundo.libre(x, z)) continue; if (!encerrado(mundo, x, z)) { ok = [x, z]; break; } malo = malo || [x, z]; }
    PIES.set(s, ok || malo); return ok || malo;
  }
  function manda(p, x, z, fin, m = mundo) { const r = camino(m, p.x, p.z, x, z); if (!r || r.length < 1) return false; const u = r[r.length - 1]; if (Math.hypot(u[0] - x, u[1] - z) > 0.45) return false; if (r.length > 1) r.shift(); p.pts = r; p.fin = fin; p.atasco = 0; return true; }

  // ---------------- Qué hace cada uno ----------------
  function sienta(p, s, q = pie(s)) { if (!q) return false; p.silla = s; if (Math.hypot(q[0] - p.x, q[1] - p.z) < 0.25 || manda(p, q[0], q[1], null)) { p.va = 'sienta'; return true; } p.silla = null; return false; }
  function levanta(p) { if (!p.silla) return; const s = p.silla, q = pie(s) || hueco(s.x, s.z) || [s.x + Math.sin(s.giro) * 0.5, s.z + Math.cos(s.giro) * 0.5]; p.pasa = { t: 0, de: [p.x, p.z], a: q, sube: 1 }; p.postura(p.propia); p.para = 0; }
  function charla(p, o) {
    const x0 = (p.x + o.x) / 2, z0 = (p.z + o.z) / 2, h = hueco(o.x + ((p.x - o.x) / (dist(p, o) || 1)) * 0.95, o.z + ((p.z - o.z) / (dist(p, o) || 1)) * 0.95, 1.2, p); void x0; void z0; if (!h || Math.hypot(h[0] - o.x, h[1] - o.z) > 1.7) return false; const c = { M: [p, o], t: 0, dur: al(14, 34), sig: 0, habla: 0 };
    if (!manda(p, h[0], h[1], () => { c.ya = true; p.quiere = Math.atan2(o.x - p.x, o.z - p.z); p.para = c.dur; if (!o.silla) { o.pts = null; o.quiere = Math.atan2(p.x - o.x, p.z - o.z); o.para = c.dur; } })) return false; p.con = o.con = c; if (!o.silla) o.para = Math.max(o.para, 14); return true;
  }
  function plan(p) {
    if (p.sale) { const e = sitios().puerta, fin = () => { muere(p); L = L.filter((o) => o !== p); avisa(); }; if (p.sale++ > 3 || !manda(p, e.x, e.z, fin)) fin(); return; }
    const D = sitios(); p.va = null; const aqui = salaEn(p.x, p.z), otra = Math.random(); let sala = aqui; // casi siempre siguen en la misma estancia, y si se pasea por la casa procuran estar cerca
    if (D.salas.includes(vista) && aqui !== vista && otra < (modo === 'andar' ? 0.45 : 0.3)) sala = vista; else if (otra > 0.86) sala = una(D.salas); if (!D.salas.includes(sala)) sala = D.salas[0];
    if (p.luego) { const f = p.luego; p.luego = null; if (f()) return; } if (fuera && p.mio.yo) { p.para = 9; return; } // se la está viendo desde fuera: espera a que Nuria vuelva
    const r = Math.random(); if (r < 0.42) { const u = apetece(p, sala); if (u && usa(p, u)) return; }
    if (r < 0.68) { const l = D.asientos.filter((s) => s.sala === sala && !ocupada(s)); if (l.length && sienta(p, una(l))) return; }
    if (r < 0.8) { const l = L.filter((o) => o !== p && !o.con && !o.pasa && !o.pts && o.x < 900 && salaEn(o.x, o.z) === sala && dist(o, p) > 0.6); if (l.length && charla(p, una(l))) return; }
    if (r < 0.93) { const l = D.miras.filter((m) => m.sala === sala && lejosDeTodos(m.x, m.z, 0.7, p)); if (l.length) { const m = una(l); if (manda(p, m.x, m.z, () => { p.quiere = m.giro; p.mirando = [m.a[0], m.a[1], m.a[2]]; p.para = al(7, 16); })) return; } }
    const q = sala.q; for (let i = 0; i < 12; i++) { const x = al(q[0] + 0.4, q[2] - 0.4), z = al(q[1] + 0.4, q[3] - 0.4); if (mundo.libre(x, z) && lejosDeTodos(x, z, 0.8, p) && manda(p, x, z, () => { p.para = al(2, 6); })) return; } p.para = al(1.5, 4);
  }

  // ---------------- Andar entre los muebles ----------------
  function anda(p, dt) {
    const P = p.pts; let q = P[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); while (P.length > 1 && d < 0.3) { P.shift(); q = P[0]; dx = q[0] - p.x; dz = q[1] - p.z; d = Math.hypot(dx, dz); }
    if (P.length === 1 && d < 0.14) { llega(p); return; }
    p.quiere = Math.atan2(dx, dz); const g = Math.abs(corto(p.quiere - p.rumbo)); let v = p.paso() * DENTRO * (g > 1 ? 0.08 : g > 0.45 ? 0.45 : 1) * (P.length === 1 ? lim(d / 0.6, 0.35, 1) : d < 0.7 ? 0.75 : 1);
    if (p.sinver <= 0) for (const o of [...L, ...(yo && yo.pie ? [yo] : [])]) if (o !== p) { const ex = o.x - p.x, ez = o.z - p.z, f = ex * Math.sin(p.rumbo) + ez * Math.cos(p.rumbo), s = Math.abs(ex * Math.cos(p.rumbo) - ez * Math.sin(p.rumbo)); if (f > 0 && f < 0.75 && s < 0.42) { v = 0; p.espera += dt; if (p.espera > al(1.2, 2.4)) { p.espera = 0; if (o === yo && !rodea(p, o)) { suelta(p); p.para = 1.5; return; } p.sinver = 1.6; } break; } } // si alguien estorba, espera un poco
    p.sinver -= dt; p.pide = v; if (p.vel < 0.05 && v > 0.1 && g < 0.6) { p.atasco += dt; if (p.atasco > 2.5 && !rodea(p)) { suelta(p); p.para = 0.5; } } else p.atasco = Math.max(0, p.atasco - dt);
  }
  // Lo que se le ha pedido no se deja a la primera: busca otro camino, dando la vuelta a quien le estorba
  function rodea(p, o = null) {
    const q = p.uso, P = p.pts; if (!q || !q.pide || (q.veces = (q.veces || 0) + 1) > 4) return false; const m = o ? Object.assign(Object.create(mundo), { libre: (x, z, r) => Math.hypot(x - o.x, z - o.z) > 0.52 && mundo.libre(x, z, r) }) : mundo;
    if (!manda(p, ...P[P.length - 1], p.fin, m)) return false; p.sinver = 1.6; return true;
  }
  function llega(p) { p.pts = null; p.pide = 0; const f = p.fin; p.fin = null; if (f) f(); }
  // Sentarse y levantarse: se vuelve de espaldas al asiento, echa el cuerpo adelante y baja, con los pies donde estaban
  function sentarse(p, dt) {
    const s = p.silla; if (p.pasa) { const q = p.pasa; q.t += dt / SENTARSE; const k = suave(lim(q.t, 0, 1)); p.x = q.de[0] + (q.a[0] - q.de[0]) * k; p.z = q.de[1] + (q.a[1] - q.de[1]) * k; p.sentado = q.sube ? 1 - k : k; if (q.t >= 1) { p.pasa = null; if (q.sube) { p.silla = null; p.sentado = 0; p.para = al(0.3, 1.2); if (p.uso) acabaUso(p); } else { p.para = al(26, 75); p.cambia = al(8, 20); } } return; }
    p.pide = 0; p.quiere = s.giro; if (p.vel < 0.05 && Math.abs(corto(p.rumbo - s.giro)) < 0.2) { p.va = null; p.pasa = { t: 0, de: [p.x, p.z], a: [s.x, s.z] }; p.postura('neutra'); p.manera = maneras(); }
  }
  // A quién mira
  function atiende(p, dt) {
    p.visto -= dt; p.dicho -= dt; if (p.atento > 0) p.atento -= dt; else p.ve = p.mirando || null; if (p.pts) p.mirando = null; const cara = (o) => [o.x, o.alto * OJOS - (o.baja || 0), o.z];
    if (yo && yo.pie && dist(p, yo) < 4.2 && salaEn(yo.x, yo.z) === p.sala) { const a = Math.abs(corto(Math.atan2(yo.x - p.x, yo.z - p.z) - p.rumbo)); if (a < 1.5 && p.visto < 0) { p.atento = al(1.8, 4); p.visto = al(4, 9); } if (p.atento > 0) p.ve = [yo.x, yo.y, yo.z]; if (p.dicho < 0 && a < 1.2) { p.dicho = al(60, 120); p.atento = 3; p.saluda(); } return; }
    if (p.con && p.con.ya) return; if (p.visto < 0) { p.visto = al(4, 10); const l = L.filter((o) => o !== p && o.sala === p.sala && dist(o, p) < 3.6 && Math.abs(corto(Math.atan2(o.x - p.x, o.z - p.z) - p.rumbo)) < 1.3); if (l.length && !p.pts) { p.atento = al(2, 5); p.ve = cara(una(l)); } }
  }
  function habla(c, dt) { if (!c.ya) return; c.t += dt; if ((c.sig -= dt) < 0) { c.sig = al(3.5, 8); c.habla = 1 - c.habla; c.M.forEach((p, i) => { if (!p.silla) p.postura(una(i === c.habla ? HABLA : OYE)); }); } c.M.forEach((p, i) => { const o = c.M[1 - i]; if (!(yo && yo.pie && p.atento > 0)) p.ve = [o.x, o.alto * OJOS - (o.baja || 0) + (i !== c.habla && c.sig % 2.2 < 0.7 ? Math.sin(c.t * 9) * 0.05 : 0), o.z]; }); if (c.t > c.dur) suelta(c.M[0]); }

  // ---------------- Usar las cosas ----------------
  // p.uso: { u: qué y dónde (buscaUsos), f: en qué anda (va → pon → hace → sale; en la cama, además, echa y alza), k: cuánto se ha puesto a ello, t: desde cuándo, dura, pide: se lo ha pedido Nuria, c: lo que necesitan sus posturas }
  const cuerpo = (u) => u.cuerpo || u.D.cuerpo, puede = (p, u) => { const ed = p.ficha.edad == null ? 1 : p.ficha.edad; return ed > 0.72 || (!!u.D.nino && ed > 0.2); };
  // cede: quien está de pie con algo por su cuenta se aparta si lo pide Nuria
  const deja1 = (o) => !o.uso.pide && !o.uso.pareja && /^(pie|rodilla)$/.test(cuerpo(o.uso.u)), usado = (u, p, cede) => L.some((o) => o !== p && o.uso && !(cede && deja1(o)) && (o.uso.u.k === u.k || (o.uso.u.o === u.o && cuerpo(u) !== 'tumba' && !(u.D.varios && o.uso.u.id === u.id)))) || (!!u.s && !(p && p.silla && p.silla.k === u.s.k) && (p === ausente ? L.some((o) => o.silla && o.silla.k === u.s.k) : ocupada(u.s))) || (yo && yo.pie && p !== ausente && Math.hypot(yo.x - u.x, yo.z - u.z) < 0.5);
  // Lo que le apetece hacer en una estancia, según la hora y lo último que hizo. ya: se le va a ver ya puesto a ello
  // Una cosa con varios sitios (la mesa, el árbol) cuenta una vez, no una por sitio; y lo que ya ha hecho otro hace poco (cada: segundos) casi no apetece
  const hechas = new Map(); let pasado = 0; // qué se hizo con cada cosa, y cuándo
  function apetece(p, sala, ya) {
    const h = hora(), l = [], S = new Map(), de = (u) => `${u.o.u}:${u.id}`; let n = 0; for (const u of sitios().usos) { const D = u.D; if (u.sala !== sala || !puede(p, u) || (ya && D.luego) || usado(u, p) || (D.enciende && !(u.P.fuego || u.P.tele || {}).visible)) continue; const w = (D.radio ? (u.o.sonando ? 5 : 0) : D.peso || 0) * (D.hora ? D.hora(h) : 1) * (p.hecho === u.id ? 0.15 : 1) * (D.cada && pasado - (hechas.get(de(u)) ?? -1e9) < D.cada ? 0.08 : 1); if (w > 0) { l.push([u, w]); S.set(de(u), (S.get(de(u)) || 0) + 1); } }
    for (const q of l) n += q[1] /= S.get(de(q[0])); let x = Math.random() * Math.max(n, 1); for (const [u, w] of l) if ((x -= w) <= 0) return u; return null;
  }
  function usa(p, u, o = {}) {
    if (p.uso) quitaUso(p); const c = cuerpo(u), q = { u, f: 'va', k: 0, t: 0, q: 0, dura: o.dura || al(...u.D.dura), pide: !!o.pide, con: o.con || null, c: null, guarda: o.guarda || null };
    if (c === 'silla' || c === 'tumba') { if (!sienta(p, u.s, u.pie || pie(u.s))) return false; } else { const x = u.pie ? u.pie[0] : u.x, z = u.pie ? u.pie[1] : u.z; if (Math.hypot(x - p.x, z - p.z) < 0.2) q.f = 'pon'; else if (!manda(p, x, z, () => { if (p.uso === q) q.f = 'pon'; })) return false; }
    p.uso = q; p.mirando = null; if (p.fig) q.c = contexto(p, u, matCosas); if (u.taburete && q.c) { const b = q.c.cosa('banqueta', 1); ponEn(b, u, u.s.x, u.s.z, u.s.giro); } return true;
  }
  // Una cosa suelta de la casa, colgada del mueble para que se vaya con él
  function ponEn(m, u, x, z, giro) { const a = ((u.o.a || 0) * Math.PI) / 180, dx = x - u.o.x, dz = z - u.o.z; m.position.set(dx * Math.cos(a) - dz * Math.sin(a), -(u.o.y || 0), dx * Math.sin(a) + dz * Math.cos(a)); m.rotation.y = giro - a; }
  // Lo deja de golpe, sin gestos: porque se va, porque se han movido los muebles o porque se le llama
  function quitaUso(p) { const q = p.uso; if (!q) return; p.uso = null; if (q.c) q.c.suelta(); if (q.guarda) q.guarda.malla.visible = true; p.baja = 0; if (q.q > 0 && p.fig) p.fig.malla.rotation.set(0, p.rumbo, 0); sueltaPareja(q, p); if (q.f !== 'va') alUsar(p, q, 'deja'); }
  function sueltaPareja(q, p, los2 = false) { const o = q.pareja; if (!o) return; q.pareja = null; const b = o.uno === p ? o.otro : o.uno; if (b.uso && b.uso.pareja === o) { b.uso.pareja = null; if (los2 && b.uso.f === 'hace') { b.uso.f = 'sale'; b.uso.sale = 0; } } } // si uno se va, el otro sigue bailando solo; si se acaba, lo dejan los dos
  // Ya está puesto a ello, sin que se le haya visto llegar
  function yaUsa(p, u) {
    if (!p.fig && !p.ficha) return false; const c = cuerpo(u); if (c === 'silla' || c === 'tumba') { if (!pie(u.s) && !u.pie) return false; sentadoYa(p, u.s); } else { p.sentado = 0; suelta(p); p.pasa = null; p.vel = p.pide = 0; p.va = null; p.postura(p.propia, true); p.x = u.x; p.z = u.z; p.rumbo = p.quiere = u.giro; }
    p.uso = { u, f: 'hace', k: 1, t: al(3, 14), q: c === 'tumba' ? 1 : 0, dura: al(...u.D.dura), pide: false, c: null, ya: 1 }; if (c === 'tumba') p.postura('neutra', true); return true;
  }
  const alza = (p) => (p.uso && p.uso.q > 0.6 ? 0.85 : p.alto - (p.baja || 0)); // hasta dónde llega de alto, como esté ahora
  // Que haga algo ahora. Si está sentado o con otra cosa, primero la deja
  function pide(p, u, o = {}) {
    if (!o.con && o.pide !== false) for (const k of L) if (k !== p && k.uso && k.uso.u.o === u.o && deja1(k)) deja(k);
    if (quieto) return deGolpe(p, u);
    const f = () => usa(p, u, { pide: true, dura: u.D.luego || u.D.breve ? 0 : 240, ...o }); if (p.con) suelta(p); if (p.uso && p.uso.f !== 'va') { p.luego = f; if (p.uso.f === 'hace') { sueltaPareja(p.uso, p); p.uso.f = 'sale'; p.uso.sale = 0; alUsar(p, p.uso, 'deja'); } else if (p.uso.f === 'pon') { quitaUso(p); p.luego = null; return f(); } return true; }
    if (p.uso) quitaUso(p); if (p.sentado || p.pasa) { p.luego = f; p.para = Math.min(p.para, 0.05); return true; } suelta(p); p.para = 0; return f();
  }
  // Con «Reducir animaciones» no se mueven: está ya puesto a ello, con lo suyo en la mano y en su asiento, y para dejarlo se le ve ya de pie
  function deGolpe(p, u) {
    const id = u.D.luego, D = id && USOS[id]; let s = id && !D.pista && sitios().asientos.filter((s) => s.sala === u.sala && !ocupada(s) && pie(s) && (!D.sin || s.libre)).sort((a, b) => dist(a, u) - dist(b, u))[0], b = null; if (id && !s && D.sin) { const g = u.giro + Math.PI; b = [u.x + Math.sin(g) * 0.42, u.z + Math.cos(g) * 0.42]; s = { k: `${u.o.u}:b`, x: u.x, z: u.z, y: 0.46, giro: g, hueco: true, sala: u.sala }; } // no hay dónde: una banqueta
    if (p.con) suelta(p); quitaUso(p); p.luego = null;
    if (!yaUsa(p, id ? { ...u, id, D, k: u.k + '>', pie: b, ...(s ? { s, x: s.x, z: s.z, giro: s.giro, y: s.y, taburete: !!b } : { s: null, cuerpo: 'pie', ...(D.pista ? u.pista : null) }) } : u)) return false; p.sala = u.sala; Object.assign(p.uso, { pide: true, dura: 1e9 }); alUsar(p, p.uso, 'hace'); return true;
  }
  function deja(p) {
    const q = p.uso; p.luego = null; if (!q) return; if (quieto) { const s = p.silla, f = s && pie(s); quitaUso(p); if (s) { p.sentado = 0; suelta(p); if (f) { p.x = f[0]; p.z = f[1]; } } p.postura(p.propia, true); p.para = 9; return; }
    if (q.f === 'va' || q.f === 'pon') { suelta(p); quitaUso(p); if (!p.sentado) p.para = 1; } else if (q.f === 'hace') { q.dura = 0; q.pide = false; q.t = Math.max(q.t, 0.01); p.luego = () => false; }
  }
  // Un paso de quien está usando algo
  function usando(p, dt) {
    const q = p.uso, u = q.u, c = cuerpo(u); p.pide = 0; q.mio = (q.mio || 0) + dt; const siguiente = (f) => { q.f = f; if (f === 'hace') { q.t = 0; alUsar(p, q, 'hace'); if (q.con && q.con.uso && q.con.uso.f === 'hace' && q.con.uso.u.o === u.o && !q.con.uso.pareja) agarra(q.con, p); } };
    if (q.f === 'va') { if (c === 'silla') { if (p.sentado === 1) siguiente('hace'); } else if (c === 'tumba') { if (p.sentado === 1) { p.postura('neutra'); q.f = 'echa'; } } else if (Math.hypot(u.x - p.x, u.z - p.z) < 0.45) q.f = 'pon'; if (q.f === 'va') { quitaUso(p); return; } }
    if (q.f === 'pon') { p.quiere = u.giro; const f = Math.min(1, dt * 4); p.x += (u.x - p.x) * f; p.z += (u.z - p.z) * f; if (p.vel < 0.05 && Math.abs(corto(p.rumbo - u.giro)) < 0.25) siguiente('hace'); return; }
    if (q.f === 'echa') { if ((q.q += dt / ECHARSE) >= 1) { q.q = 1; siguiente('hace'); } return; }
    if (q.f === 'alza') { if ((q.q -= dt / ECHARSE) <= 0) { q.q = 0; p.postura('neutra'); levanta(p); } return; }
    if (q.f === 'hace') {
      const o = q.pareja; if (o) { if (q.lleva) o.t += dt; q.t = o.t; o.k = Math.min(1, (o.k || 0) + dt * 0.25); } else q.t += dt; q.k = Math.min(1, q.k + dt / 0.7); if (c !== 'silla' && c !== 'tumba' && !(q.c && q.c.lugar)) { p.quiere = u.giro; const f = Math.min(1, dt * 5); p.x += (u.x - p.x) * f; p.z += (u.z - p.z) * f; }
      if (u.D.radio && q.pide && q.t > 1.2 && !q.solo) saca(p); if (u.D.juntos && q.pide && q.t > 1.5 && !q.solo) llama(p); if (q.t > q.dura || p.sale) { q.f = 'sale'; q.sale = 0; sueltaPareja(q, p, true); alUsar(p, q, 'deja'); } return;
    }
    q.t += dt; q.sale = (q.sale || 0) + dt; q.k = Math.max(0, q.k - dt / 0.6); if (q.k > 0) return; if (c === 'tumba') q.f = 'alza'; else if (c === 'silla') levanta(p); else acabaUso(p);
  }
  // Quien baila saca a otro de los que hay en la estancia, si le deja sitio
  function saca(p) {
    const q = p.uso, u = q.u; q.solo = 1; const mayor = (o) => (o.ficha.edad == null ? 1 : o.ficha.edad) > 0.72; if (!mayor(p)) return; const o = L.filter((k) => k !== p && k.sala === p.sala && mayor(k) && !k.sale && !(k.uso && k.uso.pide)).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!o) return;
    for (const g of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) { const a = Math.atan2(o.x - u.x, o.z - u.z) + g, x = u.x + Math.sin(a) * 0.55, z = u.z + Math.cos(a) * 0.55; if (mundo.libre(x, z)) { pide(o, { ...u, k: u.k + '+', x, z, giro: a + Math.PI, pie: [x, z] }, { con: p, pide: false }); return; } }
  }
  // A la mesa, a la partida o a ver la tele: los que hay en la estancia se sientan también, si hay dónde
  function llama(p) {
    const q = p.uso, u = q.u; q.solo = 1; const sitio = sitios().usos.filter((v) => v.o === u.o && v.id === u.id && v !== u && !v.taburete && !usado(v, p)), l = L.filter((k) => k !== p && k.sala === p.sala && !k.sale && puede(k, u) && !(k.uso && (k.uso.pide || k.uso.u.id === 'dormir'))).sort((a, b) => dist(a, p) - dist(b, p));
    for (const k of l.slice(0, u.D.juntos)) { sitio.sort((a, b) => dist(a, k) - dist(b, k)); const v = sitio.shift(); if (!v) return; pide(k, v, { pide: false, dura: al(60, 150) }); }
  }
  function agarra(p, o) { const c = { uno: p, otro: o, x: p.uso.u.x, z: p.uso.u.z, k: 0, t: 0, alto: Math.min(p.alto, o.alto) }, l = p.ficha.hombre === o.ficha.hombre ? p.alto >= o.alto : p.ficha.hombre > 0.5; p.uso.pareja = o.uso.pareja = c; p.uso.lleva = l; o.uso.lleva = !l; o.uso.dura = p.uso.dura; }
  // Ha terminado; lo que ha cogido (el libro, la taza, la guitarra) se lo lleva a un asiento
  function acabaUso(p) {
    const q = p.uso, u = q.u, sig = !p.luego && u.D.luego; p.hecho = u.id; hechas.set(`${u.o.u}:${u.id}`, pasado); const guarda = q.guarda; q.guarda = null; p.uso = null; if (q.c) q.c.suelta(); p.baja = 0; p.para = p.luego ? 0.1 : al(0.4, 1.4); if (!sig || p.sale) { if (guarda) guarda.malla.visible = true; return; }
    const D = USOS[sig], l = sitios().asientos.filter((s) => !ocupada(s) && (!D.sin || (s.libre && s.sala === p.sala))).map((s) => [s, dist(s, p) + (s.sala === p.sala ? 0 : 12) + (s.comodo ? 0 : 1.2) + Math.random()]).sort((a, b) => a[1] - b[1]); const hazlo = (n, o) => usa(p, { ...u, id: sig, D, k: u.k + '>', ...n }, { dura: q.pide ? 240 : 0, pide: q.pide, guarda, ...o });
    if (D.pista) { if (!u.pista || !hazlo({ ...u.pista, s: null, cuerpo: 'pie' })) { if (guarda) guarda.malla.visible = true; } return; }
    for (const [s] of l.slice(0, 4)) if (hazlo({ s, x: s.x, z: s.z, giro: s.giro, y: s.y, pie: null, taburete: false, sala: s.sala })) return;
    const g = p.rumbo + Math.PI; if (D.sin) { const s = { k: `${u.o.u}:b`, x: p.x, z: p.z, y: 0.46, giro: g, hueco: true, sala: p.sala }, w = [p.x + Math.sin(g) * 0.42, p.z + Math.cos(g) * 0.42]; if (mundo.libre(...w) && hazlo({ s, x: s.x, z: s.z, giro: g, pie: w, taburete: true })) return; } // no hay dónde: saca una banqueta
    hazlo({ s: null, cuerpo: 'pie', x: p.x, z: p.z, pie: null, giro: g });
  }
  // Las manos, el tronco y los pies de ese momento
  const maneras = () => ({ m: Math.floor(Math.random() * 4), p: Math.floor(Math.random() * 3), i: Math.random(), l: al(-0.05, 0.05) });
  const REGAZO = (s, H, m) => { const y = s.y, l = [0.105 * H, y + 0.165, 0.3], r = [-0.105 * H, y + 0.165, 0.29], M = { d: [-0.35, -0.25, 1], n: [-0.1, -1, -0.2], codo: [0.7, -0.4, -0.5], r: 3.5 }, N = { d: [0.35, -0.25, 1], n: [0.1, -1, -0.2], codo: [-0.7, -0.4, -0.5], r: 3.5 }, a = { p: [-0.02, y + 0.195, 0.2], d: [-1, -0.1, 0.35], n: [0, -1, 0], codo: [0.8, -0.3, -0.4], r: 3.5 }, b = { p: [0.03, y + 0.225, 0.21], d: [1, -0.1, 0.35], n: [0, -1, 0], codo: [-0.8, -0.3, -0.4], r: 3.5 }; return m === 0 ? { l: a, r: b } : m === 1 ? { l: { ...M, p: l }, r: { ...N, p: r } } : m === 2 ? { l: { ...M, p: l }, r: { ...b, p: [-0.03, y + 0.2, 0.2] } } : { l: { ...a, p: [0.02, y + 0.2, 0.2] }, r: { ...N, p: r } }; };
  function compon(p, dt) {
    const s = p.silla, q = p.uso, e = p.esq, H = p.alto / 1.65; let manos = {}, T = null, puno = null, ap = null; p.ayuda = p.fija = null; const pe = altoDePie(e) - 0.015;
    if (s && (p.sentado > 0 || p.pasa)) {
      const u = p.pasa ? (p.pasa.sube ? 1 - lim(p.pasa.t, 0, 1) : lim(p.pasa.t, 0, 1)) : 1, v = p.manera; ap = asienta(p, s, u); const pies = ap.pies;
      if (p.pasa) { const w = p.pasa.sube ? p.pasa.a : p.pasa.de, dx = w[0] - p.x, dz = w[1] - p.z, c = Math.cos(p.rumbo), n = Math.sin(p.rumbo), X = dx * c - dz * n, Z = dx * n + dz * c, k = suave(lim((u - 0.45) / 0.55, 0, 1)); for (const l of ['l', 'r']) { const a = pies[l], b = X + (l === 'l' ? 0.09 : -0.09) * H; pies[l] = [b + (a[0] - b) * k, Z + (a[1] - Z) * k, a[2]]; } }
      T = { cad: (p.pasa ? Math.sin(Math.PI * u) * 0.5 : 0) + (s.comodo ? -0.17 + 0.1 * v.i : -0.05 + 0.13 * v.i) * suave(u), inc: (s.comodo ? 0.1 : 0.05) * suave(u), lad: v.l * u }; if (u > 0.55) { manos = REGAZO(s, H, v.m); if (p.con && p.con.ya && p.con.M[p.con.habla] === p) { const t = p.con.t; manos.r = { p: [-0.16 + Math.sin(t * 1.3) * 0.05, s.y + 0.42 + Math.sin(t * 2.1) * 0.05, 0.3 + Math.sin(t * 1.7) * 0.03], d: [0.35, 0.35 + Math.sin(t * 2.6) * 0.2, 0.9], n: [0.75, 0.5, 0.1], codo: [-0.7, -0.7, -0.2], r: 5 }; } }
    } else p.baja = 0;
    if (q && q.c == null && p.fig) { q.c = contexto(p, q.u, matCosas); if (q.u.taburete) ponEn(q.c.cosa('banqueta', 1), q.u, q.u.s.x, q.u.s.z, q.u.s.giro); }
    if (q && q.c) {
      const c = q.c, D = q.u.D, B = cuerpo(q.u); Object.assign(c, { t: q.t, dt, k: q.k, manos: {}, tronco: {}, puno: null, pies: null, alto: null, mira: null, ojos: null, miraLado: null, lugar: null, sale: q.f === 'sale' ? q.sale : q.f === 'alza' ? 9 : null });
      if (q.f === 'hace' || (q.f === 'sale' && q.k > 0)) {
        D.pose(c); if (q.f === 'hace') manos = c.manos; p.ayuda = () => { if (D.tras) D.tras(c); }; T = { ...T, ...c.tronco }; if (q.u.estira) T.cad = (T.cad || 0) + q.u.estira * 1.5 * suave(q.k); if (c.mira) T.cuello = 0; puno = c.puno; const k = suave(q.k);
        if (B === 'silla') pisa(ap, c.pies, k);
        else if (B === 'rodilla') { const a = 0.475 * H + 0.01, dos = c.dos; ap = { alto: pe + (a - pe) * k, w: lim(q.k * 5, 0, 1), pies: { l: dos ? [0.1 * H, -0.36 * H * k, 0, 0.075 * k, 1.05 * k] : [0.1 * H, 0.3 * H * k, 0.12], r: [-0.1 * H, -0.37 * H * k, 0, 0.075 * k, 1.05 * k] }, rodilla: { l: dos ? [0.05, -0.5 * k + 0.25 * (1 - k), 1] : [0.15, 0.3, 1], r: [-0.05, -0.5 * k + 0.25 * (1 - k), 1] } }; p.baja = pe - ap.alto; }
        else if (B !== 'tumba') { if (c.pies) ap = { alto: pe + (c.alto || 0), w: k, pies: c.pies }; if (c.lugar) { const [x, z, g, abs] = c.lugar, f = Math.min(1, dt * 6), X = abs ? x : q.u.x + x, Z = abs ? z : q.u.z + z; p.x += (X - p.x) * f; p.z += (Z - p.z) * f; p.quiere = abs ? g : q.u.giro + g; } }
        if (q.f === 'hace') { if (c.mira) clavada(p, c, T); else if (B !== 'silla' || D.musica) p.ve = null; if (c.ojos != null) p.ojos = Math.max(p.ojos, c.ojos); if (c.miraLado != null) { p._va = c.miraLado; p._vb = 0; p._vt = 2; } }
      } else if (q.f === 'va' && D.lleva) { const f = D.lleva(c); manos = { ...manos, ...c.manos }; puno = c.puno; p.ayuda = f; }
      if (q.f === 'alza') c.quita('manta'); if (B === 'tumba' && q.q > 0 && ap) { ap.w = 1 - suave(q.q); if (q.f !== 'hace') manos = {}; }
    }
    acomoda(p, manos, T, puno, dt, q && q.ya, p.pasa ? 14 : 5); p.apoyo = ap; if (q) q.ya = 0;
  }
  // Echado: de sentado en el borde a boca arriba, girando sobre la cadera
  function tumba(p) {
    const q = p.uso, u = q.u, m = p.fig.malla, k = suave(q.q), c = u.cama, h = dondeHueso(p.esq, 'pelvis').p; Q0.setFromEuler(EU.set(0, u.s.giro, 0, 'YXZ')); Q1.setFromEuler(EU.set(-Math.PI / 2, c.giro, 0, 'YXZ')); Q0.slerp(Q1, k); V.set(...h).applyQuaternion(Q0);
    m.quaternion.copy(Q0); m.position.set(u.s.x + (c.x - u.s.x) * k - V.x, u.s.y + NALGAS + (c.y + 0.115 - u.s.y - NALGAS) * k + Math.sin(Math.PI * k) * 0.05 - V.y, u.s.z + (c.z - u.s.z) * k - V.z);
  }

  // ---------------- Colocarlos sin que se vea ----------------
  function sentadoYa(p, s) { quitaUso(p); p.sentado = 0; suelta(p); p.silla = s; p.pasa = null; p.sentado = 1; p.x = s.x; p.z = s.z; p.rumbo = p.quiere = s.giro; p.vel = p.pide = 0; p.postura('neutra', true); p.manera = maneras(); p.para = al(8, 60); p.cambia = al(6, 20); }
  function coloca(p, sala, dePie = 0.45) {
    quitaUso(p); if (Math.random() < 0.5) { const u = apetece(p, sala, 1); if (u && yaUsa(p, u)) { p.sala = sala; return true; } }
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
    S = null; const D = sitios(); for (const p of L) { if (p.x > 900) continue; p.luego = null; if (p.uso) { const u = D.usos.find((k) => k.k === p.uso.u.k); if (u && p.uso.f === 'hace' && Math.hypot(u.x - p.uso.u.x, u.z - p.uso.u.z) < 0.02 && u.P === p.uso.u.P) continue; quitaUso(p); } if (p.silla) { const s = D.asientos.find((k) => k.k === p.silla.k); if (s && !p.pasa && p.sentado === 1) { p.silla = s; p.x = s.x; p.z = s.z; p.rumbo = p.quiere = s.giro; p.sala = s.sala; continue; } } else if (mundo.libre(p.x, p.z, 0.12)) { p.pts = p.fin = null; continue; }
      quitaUso(p); p.sentado = 0; suelta(p); p.pasa = null; p.va = null; p.postura(p.propia, true); const h = hueco(p.x, p.z, 3, p); if (h) { p.x = h[0]; p.z = h[1]; p.para = al(0.5, 2); } else if (!D.salas.some((k) => coloca(p, k))) p.x = 1e3; }
  }
  // ---------------- Lo que se les puede pedir ----------------
  const quien = (id) => (ausente && ausente.mio.id === id ? ausente : L.find((p) => p.mio.id === id));
  // Lo que puede hacer alguien con una cosa (o) o con todas las de la planta: cada cosa una vez, en el sitio que le quede más cerca
  function ofrece(id, o = null) {
    const p = quien(id), a = p && p === ausente ? yo : p, s = a && a.x < 900 && (salaEn(a.x, a.z) || p.sala), M = new Map(); if (!s || p.sale) return [];
    for (const u of sitios().usos) { if ((o && u.o !== o) || !puede(p, u) || (u.sala.k || 0) !== (s.k || 0) || (u.D.suyo && p.mio.visita) || (p.uso && p.uso.f !== 'va' && p.uso.u.o === u.o) || usado(u, p, true)) continue; const d = dist(u, a) + (u.sala === s ? 0 : 6), n = dice(u, 't'), m = M.get(n); if (!m || d < m.d) M.set(n, { id: u.id, t: n, u, d, aqui: u.sala === s }); }
    return [...M.values()].sort((x, y) => y.aqui - x.aqui || x.d - y.d);
  }
  const haciendo = (id) => { const p = quien(id), q = p && p.uso; return q && q.f !== 'va' && q.f !== 'sale' && q.f !== 'alza' ? { id: q.u.id, g: dice(q.u, 'g'), pide: q.pide } : null; };
  // Nuria deja la primera persona para usar algo: su personaje aparece donde está ella y se le ve desde fuera (js/casa3d.js), hasta que vuelve
  function aparece({ x, z, rumbo }) { const p = ausente; if (!p || !p.fig) return null; ausente = null; fuera = true; L.unshift(p); quitaUso(p); Object.assign(p, { sentado: 0, silla: null, pasa: null, va: null, luego: null, pts: null, fin: null, con: null, vel: 0, pide: 0, x, z, rumbo, quiere: rumbo, para: 3, sala: salaEn(x, z) }); p.postura(p.propia, true); return p; }
  function vuelve() { const p = fuera && L.find((q) => q.mio.yo); fuera = false; esconde(); return p; }
  // Al pasear, Nuria es su personaje: no se la ve
  function esconde() { const p = L.find((q) => q.mio.yo); if (!p) return; quitaUso(p); p.luego = null; p.sentado = 0; suelta(p); p.pasa = null; if (p.fig) p.fig.malla.visible = false; ausente = p; L = L.filter((q) => q !== p); }

  return {
    pon, reune, cambian, aqui(sala) { vista = sala; }, muda(sala) { S = null; for (const p of L) { p.sentado = 0; suelta(p); p.pasa = null; p.va = null; p.x = 1e3; } reune(sala); }, get lista() { return L; }, get hay() { return L.length + (ausente ? 1 : 0); },
    mira(m) { if (m === modo) return; const de = modo; modo = m; if (m === 'andar') esconde(); else if (de === 'andar' && fuera) fuera = false; else if (de === 'andar' && ausente) { const p = ausente; ausente = null; L.unshift(p); p.sentado = 0; p.pasa = null; p.vel = 0; p.postura(p.propia, true); const h = yo && hueco(yo.x, yo.z, 1.5, p); if (h) { p.x = h[0]; p.z = h[1]; p.rumbo = p.quiere = yo.rumbo; p.para = 3; p.sala = salaEn(p.x, p.z); } else p.x = 1e3; } },
    // cam: la cámara, con sus matrices al día · alto: alto de la imagen en puntos · ve(sala): si esa estancia se está viendo
    paso(dt, cam, alto, ve) {
      pasado += dt; const e = cam.matrixWorld.elements; yo = { x: cam.position.x, y: cam.position.y, z: cam.position.z, rumbo: Math.atan2(-e[8], -e[10]), pie: modo === 'andar' && !fuera, alto: 1.65, sentado: 0 }; const K = alto / (2 * Math.tan((cam.fov * Math.PI) / 360)); manchas.empieza(); let vistos = 0; const cs = new Set();
      for (const p of L) {
        if (p.x > 900) continue; p.sala = salaEn(p.x, p.z) || p.sala;
        if (!quieto && dt > 0) {
          atiende(p, dt); if (p.con && !cs.has(p.con)) { cs.add(p.con); habla(p.con, dt); }
          if (p.pasa || (p.va === 'sienta' && !p.pts)) sentarse(p, dt); else if (p.pts) anda(p, dt); else if (p.uso) usando(p, dt); else if (p.para > 0) { p.pide = 0; p.para -= dt; if (p.silla && (p.cambia -= dt) < 0) { p.cambia = al(10, 24); p.postura('neutra'); p.manera = maneras(); } if ((p.para <= 0 || p.sale) && p.silla) levanta(p); if (p.para <= 0) p.mirando = null; } else if (!p.con || p.con.ya) plan(p); else p.para = 1;
          p.vive(dt);
        }
        const m = p.fig && p.fig.malla; if (!m) continue; m.visible = ve(p.sala); if (!m.visible) { if (p.sale) { muere(p); L = L.filter((o) => o !== p); } continue; } vistos++;
        const d = Math.hypot(p.x - yo.x, p.z - yo.z, yo.y - 1), px = (p.alto / Math.max(0.4, d)) * K; p.dist = d; p.px = px; p.fig.nivel(px > (nivel > 1 ? 430 : 620) ? 0 : px > 150 ? 1 : 2); compon(p, dt); p.y = 0; p.dibuja(); const s = p.silla, k = p.sentado, echado = p.uso && p.uso.q > 0; if (echado) tumba(p); else { m.position.y = 0; m.rotation.x = s && s.mece && k > 0 ? s.mece(k) * k : 0; m.rotation.z = 0; } m.updateMatrixWorld(); if (p.ayuda) p.ayuda(); if (echado) continue;
        manchas.pon(p.x + Math.sin(p.rumbo) * 0.14 * k, -0.012, p.z + Math.cos(p.rumbo) * 0.14 * k, 0.3 + 0.04 * k);
      } manchas.acaba(); return vistos;
    },
    // Qué se puede usar en la casa (gente-usos.js), si alguien puede, si está cogido, que lo haga y que lo deje
    get usos() { return sitios().usos; }, viste, sirve, puede, usado, pide, deja, yaUsa, quien, ofrece, haciendo, aparece, vuelve,
    // Quién hay cerca de un punto, para abrirles las puertas
    cerca: (x, z, r) => L.some((p) => p.x < 900 && Math.hypot(p.x - x, p.z - z) < r && p.vel > 0.05),
    calidad(n, v, rehaz) {
      nivel = n; vivas = v; if (rehaz && taller && taller.finura !== finura(nivel)) { for (const p of ausente ? [...L, ausente] : L) { if (p.fig) { grupo.remove(p.fig.malla); p.fig.dispose(); p.fig = null; } cola = cola.then(() => encarna(p)); } taller.alCambiar(() => {}); taller.deja(); taller = mat = null; }
      for (const p of L) if (p.fig) p.fig.malla.castShadow = !!v;
    },
    // El que hay bajo el dedo. o: origen del rayo, d: dirección, tope: hasta dónde
    toca(o, d, tope) { let b = null, bt = tope; for (const p of L) { if (!p.fig || !p.fig.malla.visible) continue; const x = p.x - o.x, z = p.z - o.z, H = alza(p); for (const h of [0.2, 0.45, 0.7, 0.92]) { const y = p.y + H * h - o.y, t = x * d.x + y * d.y + z * d.z; if (t > 0.2 && t < bt && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.2 + t * 0.004) { bt = t; b = p; } } } return b && { p: b, t: bt }; },
    llama(p) { p.atento = 4; p.visto = 6; p.dicho = 60; if (p.uso && p.uso.f !== 'va') return; if (yo && yo.pie) { p.ve = [yo.x, yo.y, yo.z]; if (!p.silla && !p.con) { p.pts = p.fin = null; p.va = null; p.para = Math.max(p.para, 4); p.quiere = Math.atan2(yo.x - p.x, yo.z - p.z); } } p.saluda(); },
    // Dónde van sus nombres en la imagen
    rotulos(cam, w, h) { const R = []; for (const p of L) { if (!p.fig || !p.fig.malla.visible || (modo === 'andar' && (p.dist > 7 || (salaEn(yo.x, yo.z) !== p.sala && p.dist > 2.5)))) continue; V.set(p.x, p.y + alza(p) + 0.14, p.z).project(cam); if (V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1) R.push({ id: p.mio.id, yo: p.mio.yo, nombre: p.mio.nombre, x: ((V.x + 1) / 2) * w, y: ((1 - V.y) / 2) * h, dist: p.dist }); } return R; },
    suelta() { vivo = false; for (const p of ausente ? [...L, ausente] : L) muere(p); L = []; escena.remove(grupo); manchas.suelta(); if (taller) { taller.alCambiar(() => {}); taller.deja(); } },
  };
}
