// Quién hay dentro de los edificios que se visitan: quien atiende, quien compra, quien está sentado… En metros y en las coordenadas del edificio.
// Quien atiende es siempre el mismo en cada edificio. Los cuerpos y los andares son los del resto del pueblo (js/gente-*.js).
import * as THREE from '../lib/three.min.js';
import { crearPersona, corto } from '../gente-vida.js';
import { altoCadera } from '../gente-andares.js';
import { crearTaller, finura } from '../gente-taller.js';
import { crearManchas } from '../gente-lejos.js';
import { vecino, FIJOS } from '../gente-vecinos.js';
import { SITIO } from '../mision-datos.js';
import { brazo } from '../pueblo-ferial.js';
import { flamenca, deCorto, deFeria, PALMA, BAILE, TOCA } from '../gente-fiestas.js';
import { camino } from '../andar.js';
import { luzGente } from './luz.js';
import { VOCES } from './voces.js';
import { oficio } from './oficios.js';
import { crearFaena } from '../gente-faena.js';
import { conNuria } from './protagonista.js';

const lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)], suave = (x) => x * x * (3 - 2 * x);
const SENTADAS = ['a', 'b', 'c', 'd', 'e', 'f'].map((x) => 'sentada_' + x), HABLA = ['charla_a', 'charla_b', 'neutra'], OYE = ['cruzados', 'jarras', 'neutra'], NALGAS = 0.105;

// Cómo viste cada oficio. h: 1 hombre, 0 mujer, null da igual
const BLANCO = 0xF1EEE6, NEGRO = 0x201E22, camisa = (c = BLANCO) => ['camisa_m', c, c], blusa = (c = BLANCO) => ['blusa_f', c, c], mandil = (c) => ['delantal', c, c], pant = (c = 0x33343C) => ['traje_pant', c], zap = ['zapato', 0x1E1A18], moc = ['mocasin', 0x1E1A18];
const mostrador = (h, delantal, arriba = BLANCO, abajo = 0x33343C) => ({ h, ropa: h ? [camisa(arriba), pant(abajo), mandil(delantal), zap] : [blusa(arriba), pant(abajo), mandil(delantal), moc] });
export const OFICIOS = {
  vecino: { h: 1 }, vecina: { h: 0 }, cura: { h: 1, edad: 1.7, ropa: [['habito', 0xF4F0E4, 0x2F7A4E], zap], pelo: 'corto' }, monja: { h: 0, edad: 1.8, ropa: [['habito', 0x2A2622, 0x1E1A17], ['panuelo', 0x201E22], moc] },
  camarero: { h: 1, ropa: [camisa(), ['chaleco', NEGRO], pant(NEGRO), zap] }, camarera: { h: 0, ropa: [blusa(), ['traje_pant', NEGRO], mandil(NEGRO), moc] }, cocinero: mostrador(1, BLANCO), tendera: mostrador(0, 0x2F5E46, 0xE9DDC2), tendero: mostrador(1, 0x2F5E46, 0xE9DDC2),
  carnicero: mostrador(1, 0x9A2E2E), chacinera: mostrador(0, 0x7B3A2B), panadera: mostrador(0, BLANCO, 0xEAD9B4), panadero: mostrador(1, BLANCO), pescadero: mostrador(1, 0x2B5C86), aceitunera: mostrador(0, 0x55703A), dulcera: mostrador(0, 0xA04A68), frutera: mostrador(0, 0x1F6B45, 0xF1E6C8), churrero: mostrador(1, BLANCO),
  bata: { h: null, bata: 1 }, medica: { h: 0, bata: 1 }, medico: { h: 1, bata: 1 }, oficina: { h: 0, ropa: [blusa(0xDCE6EC), pant(0x2B3448), moc] }, oficinista: { h: 1, ropa: [camisa(0xDCE6EC), pant(0x2B3448), zap] }, cartero: { h: 1, ropa: [camisa(0xF0C63A), pant(0x2B3A5E), zap] },
  maestra: { h: 0, ropa: [['blusa_corta', 0x6F95AD, BLANCO, 'flores'], ['falda_midi', 0x33384A], ['rebeca', 0xC9713A], moc] }, maestro: { h: 1, ropa: [camisa(0xE7E1D4), ['jersey_m', 0x4F6B5C], pant(), zap] }, nino: { h: null, nino: 1 },
  guardia: { h: 1, ropa: [camisa(0x5C6E4E), pant(0x3E4A36), zap, ['gorra', 0x3E4A36, 0x2A3226]] }, bombero: { h: 1, ropa: [['camiseta_m', 0xB8332A], pant(0x26303E), zap] }, mecanico: { h: 1, ropa: [['peto', 0x3A5A86], ['camiseta_m', 0x9FA8AE], zap] }, ferroviario: { h: 1, ropa: [['traje_chaq', 0x2B3A5E, 0xB23A34], pant(0x2B3A5E), zap, ['gorra', 0x2B3A5E, 0xB23A34]] },
  peluquera: { h: 0, ropa: [['camiseta_f', 0x7A3A58], pant(NEGRO), moc] }, bodeguero: { h: 1, ropa: [camisa(0xC9D6E2), ['chaleco', 0x5B4A38], pant(0x4A4438), zap] }, molinero: { h: 1, ropa: [camisa(0xE7E1D4), ['peto', 0x5A5348], zap] }, mayor: { h: 1, mayor: 1 }, abuela: { h: 0, mayor: 1 },
  flamenca: { h: 0, joven: 1, feria: flamenca }, corto: { h: 1, joven: 1, feria: (v, n) => deCorto(v, n, false) }, feriante: { h: null, feria: deFeria }, feriantes: { h: 1, feria: deFeria },
  banista: { h: 0, joven: 1, ropa: [['tirantes', 0x2F6FA8, BLANCO, 'lunares'], ['corto_f', 0x2F6FA8]] }, banistas: { h: 1, joven: 1, ropa: [['corto_m', 0xC8402E]] }, nadadora: { h: 0, joven: 1, ropa: [['tirantes', 0xB3202A], ['corto_f', 0xB3202A]], pelo: 'mono' }, socorrista: { h: 1, joven: 1, ropa: [['camiseta_m', 0xF0C63A], ['corto_m', 0xC8402E], ['zapatilla', 0xE6E2DA]] },
};
const azar = (s) => { let k = Math.floor(s) % 2147483646 + 1; return () => { k = (k * 48271) % 2147483647; return k / 2147483647; }; };
// Un vecino que encaje, siempre el mismo para la misma semilla
function busca(sem, q) { const r = azar(sem); for (let i = 0; i < 60; i++) { const c = 15 + Math.floor(r() * 4000), n = c < FIJOS.length ? c + 4000 : c, v = vecino(n), e = v.f.edad; if (q.h != null && v.f.hombre !== q.h) continue; if (q.nino ? e > 0.25 : e < 0.9) continue; if (q.mayor && e < 1.7) continue; if (q.joven && e > 1.5) continue; if (q.ropa && e > 1.85) continue; return { n, v }; } return { n: 4000, v: vecino(4000) }; }
function viste(sem, papel) {
  const q = OFICIOS[papel] || OFICIOS.vecino, { n, v } = busca(sem, q), f = { ...v.f }; if (q.ropa) { f.ropa = q.ropa; if (papel === 'cura') f.edad = 1.7; if (q.pelo === 'mono') f.pelo = ['mono', f.pelo[1]]; } if (q.rasgos) Object.assign(f, q.rasgos);
  if (q.feria) { const w = q.feria(v, sem); return { ...v, ...w, f: { ...w.f }, n }; }
  if (q.bata) f.ropa = f.hombre ? [['camisa_m', 0xDCE6EC, 0xDCE6EC], ['chaqueta_m', 0xF6F6F2], pant(), zap] : [['camiseta_f', 0x7FA7B8], ['rebeca', 0xF6F6F2], pant(), moc]; return { ...v, f, n };
}

// En la ficha de alguien, guia(p, dt) lo mueve a mano en cada paso (los cantantes del teatro); con solo, no hace caso a quien pasa
// V: lo que devuelve monta() · grupo: donde se cuelgan · nivel: el de los personajes (js/calidad.js) · semilla: la del edificio · avisa(): hay que volver a dibujar
export function crearConcurrencia({ V, grupo, nivel = 3, semilla = 1, quieto = false, titular = -1, avisa = () => {} }) {
  // titular: el vecino con nombre que está en este sitio (mision.js). Ocupa el puesto de quien atiende o, si va de visita, el de otro cualquiera
  const elegibles = titular < 0 ? [] : [...V.gente.keys()].filter((i) => !/^(cura|monja|nino)$/.test(V.gente[i].papel || '') && !['baila', 'palmas', 'guitarra'].includes(V.gente[i].hace)), suyo = elegibles.find((i) => (V.gente[i].hace === 'atiende') !== !!SITIO[titular].va) ?? elegibles[0] ?? -1;
  const taller = crearTaller({ nivel, donde: 'pueblo' }), mat = taller.deCasa(luzGente, 'visita'), manchas = crearManchas(24); grupo.add(manchas.malla); let L = [], vivo = true, yo = null, cola = Promise.resolve();
  const mundo = { paso: 0.12, libre: (x, z) => V.libre(x, z), suelo: (x, z) => V.alto(x, z), salto: 0.35, tope: () => 0.35, coste: () => 1 }, asiento = (s) => V.asientos[Array.isArray(s) ? Math.round(s[1]) * 8 + Math.floor(s[0] * 8) : s];
  const choca = (x, z, r = 0.18) => V.bultos.some((b) => b.que && dentroM(b.P, x, z, r)), otro = (x, z, p, r = 0.6) => L.some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < r) || (yo && Math.hypot(yo.x - x, yo.z - z) < 0.7);
  V.gente.forEach((g, i) => {
    const s = g.sienta != null ? asiento(g.sienta) : null; if (g.sienta != null && !s) return; const v = i === suyo ? { ...vecino(titular), n: titular } : viste(semilla * 31 + i * 977 + 7, g.papel), q = oficio(V.b, g, i, s), a = s || (q && q.en ? { x: q.en[0], z: q.en[1], giro: q.en[2] } : g), p = Object.assign(crearPersona(v.f, { anda: v.anda, quieta: v.quieta, ritmo: al(0.92, 1.04), semilla: ((semilla * 13 + i * 71) % 997) / 997 }), { ficha0: g, nombre: v.nombre, n: v.n, edad: v.f.edad, silla: s, base: [a.x, a.z, a.giro], x: a.x, z: a.z, rumbo: a.giro, quiere: a.giro, para: al(4, 14), pts: null, atento: 0, visto: al(0, 2), saludado: 0, papel: g.papel, dice: g.dice || (g.papel === 'cura' ? 'iglesia' : null), interior: 1 });
    p.alza = g.sube || 0; p.y = V.alto(a.x, a.z) + p.alza; if (s) p.postura(una(SENTADAS), true); else if (g.hace === 'atiende') p.postura('neutra', true); L.push(p);
    if (g.hace === 'baila') { p.fuerza = BAILE(); p.postura('orgullosa', true); } else if (g.hace === 'palmas') { p.fuerza = PALMA(); p.postura('neutra', true); } else if (g.hace === 'guitarra') { p.fuerza = TOCA.map((q) => [...q]); p.postura('sentada_b', true); }
    if (q) { if (q.a != null) q.con = () => L.find((o) => o.silla && o.ficha0.sienta === V.gente[q.a].sienta); p.faena = crearFaena(p, q, { mat: V.material, s }); } // lo que tiene entre manos
  });
  L.forEach((p, i) => { if (p.ficha0.hace === 'charla') { const o = L[i + 1]; if (o && o.ficha0.hace === 'charla' && !p.con) { p.con = o; o.con = p; } } });
  // de cerca a lejos, uno detrás de otro
  for (const p of L) cola = cola.then(async () => { if (!vivo) return; try { const { fig, g } = await taller.figura(p.ficha, mat); if (!vivo) { fig.dispose(); return; } fig.malla.material = mat; fig.malla.receiveShadow = true; fig.malla.castShadow = false; fig.malla.rotation.order = 'YXZ'; p.encarna(fig, g); grupo.add(fig.malla); p.dibuja(); planta(p); avisa(); } catch (e) { if (globalThis.__pruebas) console.warn('visitas: gente', e.message); } });
  // El personaje de Nuria, cuando se la ve desde fuera
  const nuria = conNuria({ V, lista: () => L, grupo, taller, mat, mundo, choca, quieto, avisa, pon: (p) => { L.push(p); }, quita: (p) => { L = L.filter((o) => o !== p); } });
  // Los que van y vienen: delante de quien atiende o de algo que mirar
  const sitios = [...L.filter((p) => p.ficha0.hace === 'atiende').flatMap((p) => [1.35, 1.6, 1.85].map((d) => [p.base[0] + Math.sin(p.base[2]) * d, p.base[1] + Math.cos(p.base[2]) * d, p.base[2] + Math.PI])), ...V.miras.filter((m) => m.giro != null).map((m) => [m.x, m.z, m.giro])].filter((s) => V.libre(s[0], s[1]));
  function planta(p) { const m = p.fig && p.fig.malla; if (!m) return; const s = p.silla; if (s && !p.faena) { m.position.y = p.y + (s.alto ? s.y + NALGAS - altoCadera(p.esq) : lim(s.y + NALGAS - altoCadera(p.esq), -0.09, 0.4)); } else m.position.y = p.y; }
  function manda(p, x, z, giro) { const r = camino(mundo, p.x, p.z, x, z, 6000); if (!r || r.length < 2) return false; const u = r[r.length - 1]; if (Math.hypot(u[0] - x, u[1] - z) > 0.4) return false; r.shift(); p.pts = r; p.fin = giro; return true; }
  function plan(p) {
    const h = p.ficha0.hace; if (p.faena && !p.faena.anda && p.faena.id !== 'seca') { p.para = 30; return; } if (h === 'atiende') { const [x, z, g] = p.base; for (let i = 0; i < 6; i++) { const u = al(-0.75, 0.75), X = x + Math.cos(g) * u, Z = z - Math.sin(g) * u; if (!choca(X, Z) && !otro(X, Z, p)) { p.pts = [[X, Z]]; p.fin = g; break; } } p.para = al(9, 24); if (Math.random() < 0.5 && !p.faena) p.postura(una(['neutra', 'jarras', 'neutra', 'charla_a'])); return; }
    if ((h === 'compra' || h === 'mira') && sitios.length && !p.ficha0.fijo) { const s = una(sitios); if (!otro(s[0], s[1], p, 0.8) && manda(p, s[0], s[1], s[2])) { p.para = al(14, 34); p.postura(p.propia); return; } } p.para = al(6, 16); p.postura(p.faena ? 'neutra' : una([p.propia, 'neutra', 'jarras', 'cruzados']));
  }
  function anda(p, dt) {
    const P = p.pts; let q = P[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); while (P.length > 1 && d < 0.25) { P.shift(); q = P[0]; dx = q[0] - p.x; dz = q[1] - p.z; d = Math.hypot(dx, dz); } if (P.length === 1 && d < 0.12) { p.pts = null; p.pide = 0; if (p.fin != null) p.quiere = p.fin; return; }
    p.quiere = Math.atan2(dx, dz); const g = Math.abs(corto(p.quiere - p.rumbo)); let v = p.paso() * 0.7 * (g > 1 ? 0.06 : g > 0.45 ? 0.4 : 1) * (P.length === 1 ? lim(d / 0.6, 0.3, 1) : 1); for (const o of [...L, ...(yo && !nuria.dentro ? [yo] : [])]) if (o !== p) { const ex = o.x - p.x, ez = o.z - p.z, f = ex * Math.sin(p.rumbo) + ez * Math.cos(p.rumbo), s = Math.abs(ex * Math.cos(p.rumbo) - ez * Math.sin(p.rumbo)); if (f > 0 && f < 0.7 && s < 0.4) { v = 0; p.espera = (p.espera || 0) + dt; if (p.espera > 2.5) { p.espera = 0; p.pts = null; p.quiere = p.rumbo; p.para = al(2, 6); } break; } } p.pide = v;
  }
  // En la caseta: las sevillanas (los pasos de js/pueblo-ferial.js, en metros), las palmas y la guitarra
  const PASOS = [0, 0, 1, 0, 2, 1, 0, 1, 2, 1], DURA = 2.07, FIESTA = /baila|palmas|guitarra/; let compas = 0;
  function festeja(p, dt) {
    const g = p.ficha0, T = quieto ? 0.6 : compas; if (g.hace === 'palmas') { const k = quieto ? 0.4 : Math.pow(Math.abs(Math.sin(T * Math.PI * 1.45 + (g.f || 0))), 0.6); for (const i of [0, 3]) p.fuerza[i + 1][1] = (i ? 1 : -1) * (0.62 - k * 0.3); p.pide = 0; p.vive(dt); return; }
    if (g.hace === 'guitarra') { if (!quieto) p.fuerza[4][2] = -0.12 + Math.sin(T * 9.1) * 0.1; p.pide = 0; p.vive(dt); return; }
    const t = T + (g.c || 0) * 0.9 * DURA, n = Math.floor(t / DURA), u = t / DURA - n, i = n % 10; let gir = Math.floor(n / 10) * 4; for (let k = 0; k < i; k++) if (PASOS[k] === 1) gir++; const e = suave(u), que = PASOS[i], a = (gir + (que === 1 ? e : 0)) * Math.PI + (g.g0 || 0), l = g.e ? 1 : -1, r = 0.56 - (que === 1 ? Math.sin(u * Math.PI) * 0.14 : 0) + (que === 0 ? Math.sin(u * Math.PI * 2) * 0.12 : 0);
    p.pide = quieto ? 0 : que === 0 ? 0.32 + 0.2 * Math.abs(Math.cos(u * Math.PI * 2)) : 0.62; p.vive(dt); p.x = g.x + Math.sin(a) * r * l; p.z = g.z + Math.cos(a) * r * l; p.rumbo = p.quiere = corto(a + (l > 0 ? Math.PI : 0) + (que === 1 ? Math.sin(u * Math.PI) * 0.7 : que === 2 ? e * Math.PI * 2 : 0));
    const A = 0.5 - 0.5 * Math.cos((t * Math.PI) / DURA + (g.e || 0) * 0.5), w = t * 5.2; brazo(p.fuerza, 0, 1, A, w); brazo(p.fuerza, 3, -1, 1 - A * 0.85, w + 1.3);
  }
  function atiende(p, dt) {
    p.visto -= dt; if (p.atento > 0) p.atento -= dt; else p.ve = p.con ? [p.con.x, p.con.y + p.con.alto * 0.9 - (p.con.silla ? 0.42 : 0), p.con.z] : null; if (!yo) return; const d = Math.hypot(p.x - yo.x, p.z - yo.z), a = Math.abs(corto(Math.atan2(yo.x - p.x, yo.z - p.z) - p.rumbo)); if (d < 4.5 && a < 1.4 && p.visto < 0) { p.visto = al(5, 11); p.atento = al(1.6, 4); if (p.ficha0.hace === 'atiende' && !p.saludado && d < 3.4) { p.saludado = 1; p.saluda(); p.atento = 4; } } if (p.atento > 0) { p.ve = [yo.x, yo.y, yo.z]; if (p.ficha0.hace === 'atiende' && !p.pts && !(p.faena && p.faena.id === 'sirve')) p.quiere = p.base[2] + lim(corto(Math.atan2(yo.x - p.x, yo.z - p.z) - p.base[2]), -0.7, 0.7); }
  }
  return {
    get lista() { return L; }, sitios, nuria,
    // q: quien pasea, { x, y, z } en metros y en el edificio · cam: cámara y alto de la imagen, para el detalle
    paso(dt, q, K, ver) {
      yo = q; if (nuria.sirve) nuria.paso(quieto ? 0 : dt); manchas.empieza(); compas += dt; let se = false; for (const p of L) {
        if (FIESTA.test(p.ficha0.hace)) { festeja(p, quieto ? 0 : dt); p.y = V.alto(p.x, p.z) + p.alza; } else if (!quieto && dt > 0) { if (!p.ficha0.solo) atiende(p, dt); if (p.pts) anda(p, dt); else { p.pide = 0; p.para -= dt; if (p.con && !p.silla) p.quiere = Math.atan2(p.con.x - p.x, p.con.z - p.z); if (p.para < 0) { if (p.silla) { if (!p.faena) p.postura(una(SENTADAS)); p.para = al(9, 24); } else if (p.con) { p.postura(una(Math.random() < 0.5 ? HABLA : OYE)); p.para = al(4, 9); } else plan(p); } } if (p.ficha0.guia) p.ficha0.guia(p, dt); p.vive(dt); p.y = V.alto(p.x, p.z) + p.alza; }
        if (p.faena && !p.ficha0.guia) p.faena.paso(quieto ? 0 : dt, quieto); const m = p.fig && p.fig.malla; if (!m) continue; const d = yo ? Math.hypot(p.x - yo.x, p.z - yo.z) : 6; m.visible = !p.oculta && (!ver || ver(p)); if (!m.visible) continue; se = true; const px = (p.alto / Math.max(0.4, d)) * K; p.fig.nivel(px > (finura(nivel) > 0 ? 480 : 700) ? 0 : px > 170 ? 1 : 2); p.dibuja(); if (p.faena) p.faena.tras(d < 9); planta(p); manchas.pon(p.x, p.y - 0.018, p.z, p.silla ? 0.34 : 0.27);
      } manchas.acaba(); return se && !quieto;
    },
    // El que hay bajo el dedo. o, d: rayo en metros y en el edificio
    toca(o, d, tope = 9) { let v = null, vt = tope; for (const p of L) if (!p.yo) for (const h of p.silla ? [0.3, 0.55, 0.75] : [0.35, 0.65, 0.92]) { const x = p.x - o.x, y = p.y + p.alto * h - o.y, z = p.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t > 0.3 && t < vt && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.28 + t * 0.01) { vt = t; v = p; } } return v && { p: v, t: vt }; },
    // El vecino con nombre, si está
    get suyo() { return titular < 0 ? null : L.find((p) => p.n === titular) || null; },
    // Dónde se baila, si se baila
    get baile() { const p = L.find((q) => q.ficha0.hace === 'baila'); return p ? [p.ficha0.x, p.ficha0.z] : null; },
    llama(p) { if (!yo || FIESTA.test(p.ficha0.hace)) return; p.atento = 5; p.visto = 7; p.ve = [yo.x, yo.y, yo.z]; if (!p.silla && p.ficha0.hace !== 'atiende') { p.pts = null; p.pide = 0; p.para = Math.max(p.para, 5); p.quiere = Math.atan2(yo.x - p.x, yo.z - p.z); } p.saluda(); },
    // Lo que contesta, o null si basta con un saludo
    frase(p) { const l = p.dice && VOCES[p.dice]; if (!l) { const o = VOCES.dentro; return Math.random() < 0.5 ? una(o) : null; } p.va = ((p.va ?? Math.floor(Math.random() * l.length)) + 1) % l.length; return l[p.va]; },
    suelta() { vivo = false; nuria.suelta(); for (const p of L) if (p.fig) { if (p.faena) p.faena.suelta(); grupo.remove(p.fig.malla); p.fig.dispose(); p.fig = null; } L = []; grupo.remove(manchas.malla); manchas.suelta(); },
  };
}
const dentroM = (P, x, z, r) => { let s = 0; const cx = (P[0][0] + P[2][0]) / 2, cz = (P[0][1] + P[2][1]) / 2; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], q = Math.sign((cx - a[0]) * n[0] + (cz - a[1]) * n[1]) || 1; if (((x - a[0]) * n[0] + (z - a[1]) * n[1]) * q < -r) return false; s++; } return s === 4; };
