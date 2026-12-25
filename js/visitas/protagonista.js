// El personaje de Nuria dentro de un edificio: pide en el mostrador, se sienta a tomar algo, a leer, a rezar… Mientras, se la ve desde fuera (js/pueblo-toma.js).
// En metros y en las coordenadas del edificio. Lo usa js/visitas/gente.js, que es quien mueve a todos.
import { crearPersona } from '../gente-vida.js';
import { crearFaena } from '../gente-faena.js';
import { encerrado } from '../andar.js';
import { escenaDe } from '../pueblo-toma.js';
import { despacha } from './despacho.js';

const PI = Math.PI, lim = (x, a, b) => (x < a ? a : x > b ? b : x);

// V: el edificio montado · lista(): quién hay · grupo: donde se cuelgan · taller, mat: para hacer su figura · mundo: por dónde se anda · choca(x, z, r): si hay un mueble · pon(p), quita(p): entra o sale de los que se mueven
export function conNuria({ V, lista, grupo, taller, mat, mundo, choca, quieto, avisa, pon, quita }) {
  let ella = null, e = null, quien = null, vivo = true, dentro = false, uso = null, plano = null;
  const cuerpo = async (p) => { for (let i = 0; i < 3 && vivo && ella === p; i++) try { const { fig, g } = await taller.figura(p.ficha, mat); if (!vivo || ella !== p) { fig.dispose(); return; } fig.malla.material = mat; fig.malla.receiveShadow = true; fig.malla.castShadow = false; fig.malla.rotation.order = 'YXZ'; fig.malla.visible = false; p.encarna(fig, g); grupo.add(fig.malla); avisa(); return; } catch (x) { await new Promise((r) => setTimeout(r, 1500)); } };
  // Que se vaya haciendo su figura. mio: el personaje de Nuria (personajes-datos.js)
  function viene(mio) { if (!mio || (ella && ella.mio === mio)) return; olvida(); ella = Object.assign(crearPersona(mio.f, { anda: mio.anda, quieta: mio.quieta }), { mio, nombre: mio.nombre, n: -1, ficha0: { hace: 'yo', solo: 1 }, base: [0, 0, 0], silla: null, papel: 'yo', para: 1e9, pts: null, atento: 0, visto: 1e9, saludado: 1, alza: 0, interior: 1, yo: 1 }); cuerpo(ella); }
  function olvida() { fuera(); if (ella && ella.fig) { grupo.remove(ella.fig.malla); ella.fig.dispose(); ella.fig = null; } ella = null; }
  function entra(x, z, giro, s = null) { const p = ella; Object.assign(p, { x, z, rumbo: giro, quiere: giro, vel: 0, pide: 0, k: 0, silla: s, base: [x, z, giro], ve: null, pasa: null }); p.y = V.alto(x, z); p.postura(s ? 'neutra' : p.propia, true); if (!dentro) { dentro = true; pon(p); } }
  function fuera() { if (!dentro) return; dentro = false; if (ella.faena) { ella.faena.suelta(); ella.faena = null; } ella.silla = null; if (ella.fig) ella.fig.malla.visible = false; quita(ella); }

  // ---------- Pedir ----------
  // Dónde se ponen los dos para que las manos lleguen: { ella: [x, z, giro], el: [x, z], M: dónde se deja, y: a qué altura, mano: si no hay mostrador }
  function sitioPara(p, yo) {
    const [bx, bz, g] = p.base, s = Math.sin(g), c = Math.cos(g), y0 = V.alto(bx, bz), h = V.encima(bx + s * 0.8, bz + c * 0.8, 2.2); let b = null;
    for (const u of [0, 0.22, -0.22, 0.45, -0.45, 0.7, -0.7, 0.95, -0.95, 1.2, -1.2]) {
      const ax = bx + c * u, az = bz - s * u; if (u && (choca(ax, az, 0.1) || lista().some((o) => o !== p && Math.hypot(o.x - ax, o.z - az) < 0.45))) continue;
      let d = 0.6, ok = false; for (; d < 2.3; d += 0.05) { const x = ax + s * d, z = az + c * d; if (!V.libre(x, z) || encerrado(mundo, x, z)) continue; ok = !lista().some((o) => o !== p && !o.yo && Math.hypot(o.x - x, o.z - z) < 0.5); if (ok) break; } if (!ok) continue;
      let m = 0; while (m < 0.5 && !choca(ax + s * (m + 0.05), az + c * (m + 0.05), 0.2)) m += 0.05; if (m >= 0.5) m = 0; m = lim(m, 0, Math.max(0, d - 1.0)); // él se arrima al mostrador
      const D = d - m, px = ax + s * m, pz = az + c * m; let q = null; for (const f of [0.5, 0.56, 0.44, 0.62, 0.38]) for (const w of [0, 0.1, -0.1, 0.2, -0.2]) { const x = px + s * D * f + c * w, z = pz + c * D * f - s * w, H = [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.09], [0, -0.09], [0.24, 0], [-0.24, 0]].map(([i, j]) => h(x + c * i + s * j, z - s * i + c * j)); if (H[0] == null) continue; const y = Math.max(...H.map((k) => k ?? 0)) - y0, no = H.filter((k) => k == null).length, des = y - (Math.min(...H.map((k) => k ?? 9)) - y0); if (y < 0.6 || y > 1.42) continue; const v = no * 0.2 + (des > 0.02 ? 0.25 + des : 0) + H.slice(0, 5).filter((k) => k != null && k - y0 > Math.min(...H.map((k) => k ?? 9)) - y0 + 0.02).length * 0.12 + Math.abs(w) * 0.5 + Math.abs(f - 0.5) + Math.max(0, y - 1.15) * 1.5; if (!q || v < q.v) q = { v, x, z, y }; }
      const v = D + Math.abs(u) * 0.3 + (q ? q.v : 0.5) + (yo ? Math.hypot(yo.x - ax - s * d, yo.z - az - c * d) * 0.08 : 0); if (!b || v < b.v) b = { v, ella: [ax + s * d, az + c * d, g + PI], el: [px, pz], M: q ? [q.x, q.z] : [px + (s * D) / 2, pz + (c * D) / 2], y: q ? q.y : 1.04, mano: !q, D };
    }
    return b;
  }
  // Empieza a servir lo que se ha pedido y dice dónde tiene que ponerse ella: { x, z, giro }, o null si no hay sitio
  function pide(p, q, { yo, dice }) {
    if (e) deja(); const b = sitioPara(p, yo); if (!b) return null; const [, , g] = p.base; let fondo = g + PI; { let m = 9; for (const a of [PI, PI - 0.5, PI + 0.5, PI - 0.9, PI + 0.9]) { let d = 0.2; while (d < 1.4 && !choca(b.el[0] + Math.sin(g + a) * d, b.el[1] + Math.cos(g + a) * d, 0.02) && V.salaEn(b.el[0] + Math.sin(g + a) * d, b.el[1] + Math.cos(g + a) * d)) d += 0.1; const v = Math.abs(d - 0.5) + Math.abs(a - PI) * 0.4; if (v < m) { m = v; fondo = g + a; } } }
    quien = p; p.antes = p.faena ? p.faena.q : null; if (p.faena) p.faena.pasa(); p.postura('neutra'); p.gesto = null; uso = q; if (Math.hypot(b.el[0] - p.x, b.el[1] - p.z) > 0.06) { p.pts = [b.el]; p.fin = g; }
    e = despacha({ que: q.que, mas: q.mas, M: [b.M[0], 0, b.M[1]], y: b.y, mano: b.mano, el: p, giro: g, fondo, toma: !!q.toma, da: !!q.da, dice: () => dice(q), fin: (d) => { if (d.toma && dentro) { empieza(q.toma, { y: d.y, z: 0.36, pie: 1, i: 0 }, null, true); deja(); } else hecho = true; } });
    p.faena = crearFaena(p, { id: 'sirve', e }, { mat: V.material, sigue: true }); p.para = 1e9; if (quieto && p.pts) { [p.x, p.z] = p.pts[0]; p.pts = null; } plano = b; hecho = false; return { x: b.ella[0], z: b.ella[1], giro: b.ella[2] };
  }
  let hecho = false; // ya lo tiene: se puede volver a sus ojos
  function empieza(D, mas, s, sigue) { if (!ella) return; if (ella.faena) { if (sigue) ella.faena.pasa(); else ella.faena.suelta(); } ella.faena = crearFaena(ella, { ...D, ...mas }, { mat: V.material, s, sigue }); }
  // Ella ha llegado al mostrador. Devuelve si se la puede ver desde fuera
  function llega() { if (!e) return false; e.listo = true; if (!ella || !ella.fig) { if (quieto) { e.yaEsta(); hecho = true; } return false; } const [x, z, g] = plano.ella; entra(x, z, g); empieza({ id: 'recoge', e }, {}, null); if (quieto) { const m = e; e.yaEsta(); if (!m.toma) setTimeout(() => { if (e === m) { hecho = true; avisa(); } }, 2600); } return true; }

  // ---------- En un asiento ----------
  // A qué altura está la mesa que tiene delante, sobre el suelo; null si no hay
  const mesa = (s) => { const h = V.encima(s.x + Math.sin(s.giro) * 0.4, s.z + Math.cos(s.giro) * 0.4, 0.5), y0 = V.alto(s.x, s.z), L = [0.38, 0.45].map((d) => h(s.x + Math.sin(s.giro) * d, s.z + Math.cos(s.giro) * d)).filter((y) => y != null).map((y) => y - y0).filter((y) => y > s.y + 0.12 && y < s.y + 0.5); return L.length ? Math.min(...L) : null; };
  function sienta(s, f) { if (!ella || !ella.fig) return false; if (e) deja(); const y = mesa(s); entra(s.x, s.z, s.giro, s); uso = { toma: f }; hecho = false; empieza(f, { y: y ?? s.y + 0.3, z: s.alto ? 0.36 : 0.35 }, s); return true; }

  // Lo deja; quien atendía vuelve a lo suyo
  function deja() { const p = quien; quien = e = null; if (p) { if (p.faena) p.faena.suelta(); p.faena = p.antes ? crearFaena(p, p.antes, { mat: V.material, s: p.silla }) : null; p.antes = null; p.para = 4; if (quieto) { [p.x, p.z, p.rumbo] = p.base; p.quiere = p.rumbo; } else { p.pts = [[p.base[0], p.base[1]]]; p.fin = p.base[2]; } } }
  // Lo que hay que encuadrar. En el mostrador, a los dos
  function escena() {
    if (!ella || !dentro) return null; const E = escenaDe(ella, ella.silla); if (!quien) return E; const p = ella, q = quien, M = [plano.M[0], p.y + plano.y + 0.1, plano.M[1]];
    return { ...E, x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, y: p.y + 1.18, pts: [E.pts[0], [q.x, q.y + q.alto * 0.93, q.z], M], dos: 1, solo: { ...E, x: p.x + (M[0] - p.x) * 0.45, z: p.z + (M[2] - p.z) * 0.45, y: p.y + 1.15, pts: [E.pts[0], M, E.pts[2]] } };
  }
  return {
    viene, pide, llega, sienta, mesa, escena, fuera, get ella() { return ella; }, get lista() { return !!(ella && ella.fig); }, get dentro() { return dentro; }, get hecho() { return hecho; }, get sirve() { return !!e; }, get uso() { return uso; },
    // Al volver a sus ojos, o si se va sin recogerlo. Lo que se estaba sirviendo se queda a medias
    deja() { deja(); fuera(); hecho = false; uso = null; },
    // Un paso de lo que se está sirviendo, antes de mover a nadie
    paso(dt) { if (e && dt > 0) e.paso(dt); if (e && quien) quien.ve = dentro ? [ella.x, ella.y + ella.alto * 0.93, ella.z] : null; if (e && dentro) ella.ve = [quien.x, quien.y + quien.alto * 0.93, quien.z]; },
    suelta() { vivo = false; if (quien && quien.faena) quien.faena.suelta(); quien = e = null; olvida(); },
  };
}
