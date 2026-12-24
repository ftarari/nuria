#!/usr/bin/env python3
"""Genera css/temas.css: los colores de cada paleta (claro y oscuro) y los dibujos del azulejo.

Cada paleta se define con tres colores (principal, secundario y acento) y el matiz del fondo; el resto
(fondos suaves, bordes, textos, tarjetas, tableros…) se calcula en OKLCH para que todas tengan la misma
luminosidad y el mismo contraste. Al final se comprueba el contraste de los textos.

    python3 tools/make_temas.py
"""
import math, os, sys
from urllib.parse import quote

# ---------- OKLCH <-> sRGB ----------
def lin(c): return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def unlin(c): return 12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def to_lch(h):
    r, g, b = (lin(x) for x in rgb(h))
    l = (.4122214708 * r + .5363325363 * g + .0514459929 * b) ** (1 / 3)
    m = (.2119034982 * r + .6806995451 * g + .1073969566 * b) ** (1 / 3)
    s = (.0883024619 * r + .2817188376 * g + .6299787005 * b) ** (1 / 3)
    L = .2104542553 * l + .793617785 * m - .0040720468 * s
    a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s
    b2 = .0259040371 * l + .7827717662 * m - .808675766 * s
    return L, math.hypot(a, b2), math.degrees(math.atan2(b2, a)) % 360
def from_lch(L, C, H):
    while True:
        a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
        l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3
        c = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
        if all(-.0005 <= x <= 1.0005 for x in c) or C < .002:
            return '#%02X%02X%02X' % tuple(round(255 * min(1, max(0, unlin(max(0, x))))) for x in c)
        C *= .96
def lum(h): r, g, b = (lin(x) for x in rgb(h)); return .2126 * r + .7152 * g + .0722 * b
def contrast(a, b): x, y = sorted((lum(a), lum(b)), reverse=True); return (x + .05) / (y + .05)
def trip(h): return ' '.join(str(round(255 * x)) for x in rgb(h))
def shade(h, dL=0, L=None, C=None, kC=1):
    l, c, hh = to_lch(h); return from_lch(L if L is not None else l + dL, (C if C is not None else c) * kC, hh)

# ---------- Paletas: principal, secundario, acento, matiz y fuerza del fondo ----------
PAL = {
    'olivar':    ('#0B5D3B', '#1B2945', '#B7832A', 85, 1.0),
    'azulejo':   ('#1C4E8C', '#1A2C4E', '#C2801E', 250, .45),
    'albero':    ('#9A4B17', '#3E2A1E', '#C08A1C', 82, 1.7),
    'nazareno':  ('#5E2F78', '#2A1D45', '#B1842F', 315, .55),
    'terciopelo': ('#7E1F33', '#3A1B2A', '#B7832A', 35, .8),
    'buganvilla': ('#A62A66', '#43203F', '#C4812C', 350, .7),
    'rio':       ('#0D6870', '#16323F', '#BE7A35', 190, .5),
    'celuloide': ('#363B43', '#1F2328', '#98793F', 80, .25),
}

def claro(P, S, A, h, k):
    n = lambda L, C: from_lch(L, C * k, h)
    v = dict(bg=n(.957, .015), bg_top=n(.982, .009), paper=n(.994, .006), line=n(.902, .026), line2=n(.846, .035),
             track=n(.93, .023), board=n(.892, .024), board2=n(.945, .018), faint=n(.75, .03), switch=n(.858, .024),
             muted=from_lch(.50, .013, to_lch(S)[2]), ink=from_lch(.24, .012, to_lch(S)[2]))
    v['hair'] = trip(n(.852, .036)); v['paper_rgb'] = trip(v['paper']); v['ink_rgb'] = trip(S)
    v.update(green=P, green2=shade(P, .07), green_deep=shade(P, -.06), green_soft=shade(P, L=.943, C=.022),
             fill=P, fill2=shade(P, .035), fill_rgb=trip(P),
             night=S, night_soft=shade(S, L=.936, C=.013), deep=S, deep2=shade(S, .10), sel=S,
             gold=A, gold2=shade(A, .13), gold_soft=shade(A, L=.945, C=.032), gold_line=shade(A, L=.87, C=.07), gold_ink=shade(A, L=.50), gold_fill=A, gold_rgb=trip(A))
    v.update(plum='#6B3A63', plum_soft='#F2E8F0', on='#fff',
             ok='#17784A', ok_soft='#DDF0E4', ok_fill='#17784A', ok_ink='#0D4A2E', ok_wash='#EAF4EC',
             bad='#A8443A', bad_soft='#F6E1DD', bad_fill='#A8443A', bad_ink='#6C241D',
             hit='#0F6B44', near='#B7832A', no='#A09B92', no_soft=n(.838, .016), no_ink='#6A665E')
    v.update(heat1=shade(P, L=.845, C=.055), heat2=shade(P, L=.69, C=.09))
    v.update(hero_a=shade(P, .07), hero_b=P, hero_c=shade(P, -.10), veil=trip(shade(P, -.025)))
    v['sh'] = trip(from_lch(.30, .045 * min(1, k), h))
    v.update(tile1='#FFFDF6', tile2='#F2E8D1', tileg1='#FFF6DE', tileg2='#F0D9A6', tileok1='#F3FAF5', tileok2='#DCEEE2', tile='#FBF8F0',
             tile_edge='#C2B391', tile_line='#DDCFAE', tile_ink='#1B2945', cell=v['paper'], cell2=v['track'], cell_on=v['gold_soft'],
             rack1=n(.905, .036), rack2=n(.858, .043), dl='#D9E3EF', dl_ink='#3D5A80', tl='#7F9CC3', dp='#EDD3A8', dp_ink='#7A5418', tp='#B98A3A')
    return v

def oscuro(P, S, A, h, k):
    hS, hP, hA = to_lch(S)[2], to_lch(P)[2], to_lch(A)[2]
    cP = min(1, to_lch(P)[1] / .08)
    n = lambda L, C: from_lch(L, C, hP if cP > .5 else hS)
    v = dict(bg=n(.192, .012), bg_top=n(.215, .013), paper=n(.258, .014), line=n(.335, .016), line2=n(.42, .018),
             track=n(.315, .015), board=n(.33, .018), board2=n(.29, .014), faint=n(.56, .015), switch=n(.44, .016),
             muted=from_lch(.755, .013, 85), ink=from_lch(.942, .010, 85))
    v['hair'] = trip(n(.45, .02)); v['paper_rgb'] = trip(v['paper']); v['ink_rgb'] = trip(from_lch(.92, .02, hS))
    v.update(green=from_lch(.80, .105 * cP, hP), green2=from_lch(.84, .10 * cP, hP), green_deep=from_lch(.70, .10 * cP, hP), green_soft=from_lch(.335, .05 * cP, hP),
             fill=from_lch(.50, .105 * cP, hP), fill2=from_lch(.545, .11 * cP, hP))
    v['fill_rgb'] = '0 0 0'
    v.update(night=from_lch(.86, .045, hS), night_soft=from_lch(.345, .035, hS), deep=from_lch(.155, .015, hS), deep2=from_lch(.30, .03, hS), sel=from_lch(.53, .075, hS),
             gold=from_lch(.80, .115, hA), gold2=from_lch(.82, .11, hA), gold_soft=from_lch(.335, .042, hA), gold_line=from_lch(.45, .06, hA), gold_ink=from_lch(.86, .085, hA), gold_fill=from_lch(.60, .11, hA))
    v['gold_rgb'] = trip(v['gold'])
    v.update(plum='#D3A3CB', plum_soft='#453043', on='#14181C',
             ok='#74D19E', ok_soft='#214434', ok_fill='#1F8554', ok_ink='#C9F0DA', ok_wash=v['paper'],
             bad='#F0978C', bad_soft='#552A26', bad_fill='#B85045', bad_ink='#FFD9D3',
             hit='#1F8554', near='#B07D26', no='#5B6067', no_soft='#33383D', no_ink='#858B92')
    v.update(heat1=from_lch(.40, .06 * cP, hP), heat2=from_lch(.55, .09 * cP, hP))
    v.update(hero_a=from_lch(.45, .09 * cP, hP), hero_b=from_lch(.36, .075 * cP, hP), hero_c=from_lch(.26, .055 * cP, hP), veil=trip(from_lch(.33, .07 * cP, hP)))
    v['sh'] = '0 0 0'
    v.update(tile1='#F1EAD9', tile2='#DACFB6', tileg1='#F6E6BE', tileg2='#E2C587', tileok1='#DCEBDF', tileok2='#BEDCC9', tile='#E9E2D2',
             tile_edge='#8E8263', tile_line='#C9BC9B', tile_ink='#1B2945', cell='#E9E2D2', cell2='#D3C9B3', cell_on='#F3DDA6',
             rack1=n(.36, .022), rack2=n(.31, .02), dl='#3B4C63', dl_ink='#C5D5EA', tl='#5877A3', dp='#5E4A28', dp_ink='#F0D49C', tp='#99722B')
    return v

# ---------- Iconos de los juegos (js/iconos.js) ----------
# Azulejos: luminosidad, color y matiz. Son los mismos en todas las paletas; en la de cine, más apagados
ICONOS = {'azul': (.50, .135, 258), 'turquesa': (.56, .095, 205), 'verde': (.50, .105, 158), 'ambar': (.63, .13, 68), 'teja': (.59, .145, 42),
          'rojo': (.53, .165, 22), 'rosa': (.56, .17, 352), 'morado': (.48, .145, 305), 'noche': (.36, .075, 268)}
TINTAS = dict(w='#FFFDF7', y='#FFCF56', c='#FF8A6C', m='#86E0AE', s='#93CDFF', p='#FFB0CC', r='#DC4437', b='#2B6CD4', v='#1E9A62', o='#EFA91F')
def iconos(sel, oscuro=False, kC=1, tintas=True):
    out, malos, t = '', 0, {k: shade(x, -.03 if oscuro else 0) for k, x in TINTAS.items()}
    if tintas: out += bloque(sel.strip() or ':root', {'gi_' + k: x for k, x in t.items()})
    for n, (L, C, H) in ICONOS.items():
        if oscuro: L = max(.42, L - .02)
        a, b, k = from_lch(L + .045, C * kC, H), from_lch(L - .035, C * kC, H), from_lch(min(L, .50) - .17, C * kC * .75, H)
        out += f'{sel}.gi-{n}{{--gi1:{a};--gi2:{b};--gik:{k}}}\n'
        for x, y, m in [(t['w'], a, 2.9), (k, t['w'], 7), (k, t['c'], 4), (k, t['s'], 4.5)]:
            if contrast(x, y) < m: malos += 1; print(f'icono {sel}{n}: {x} sobre {y} = {contrast(x, y):.2f} (mínimo {m})')
    return out, malos

# ---------- Dibujos del azulejo (líneas marfil; se ponen tenues sobre el color de la paleta) ----------
def svg(w, h, body, extra=''):
    return "url(\"data:image/svg+xml," + quote(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}' fill='none' stroke='#FBF6EA' {extra}>{body}</svg>", safe="' =:/,()-.") + "\")"
LAC = "<rect x='16' y='16' width='26' height='26'/><rect x='16' y='16' width='26' height='26' transform='rotate(45 29 29)'/><circle cx='29' cy='29' r='4.5'/><path d='M0 0l7 7M58 0l-7 7M0 58l7-7M58 58l-7-7'/>"
LUN = "<g fill='#FBF6EA' stroke='none'><circle cx='14.5' cy='14.5' r='6.5'/><circle cx='43.5' cy='43.5' r='6.5'/></g>"
_pet = lambda cx, cy: ''.join(f"<path d='M{cx} {cy - 3}c-5 -4 -5 -10 0 -13c5 3 5 9 0 13z' transform='rotate({a} {cx} {cy})'/>" for a in range(0, 360, 72)) + f"<circle cx='{cx}' cy='{cy}' r='2.2'/>"
AZA = _pet(17, 18) + _pet(44, 45) + "<path d='M38 14c4 -4 9 -4 12 0c-4 4 -9 4 -12 0zM8 42c4 -4 9 -4 12 0c-4 4 -9 4 -12 0z'/>"
def fan():
    out = []
    for cy, xs in [(29, (0, 58)), (58, (29,)), (87, (0, 58))]:
        for cx in xs:
            for r in (28.5, 20, 11.5):
                out.append(f"<path d='M{cx - r} {cy}a{r} {r} 0 0 1 {2 * r} 0'/>")
    return ''.join(out)
DIB = {'laceria': (LAC, 1.1), 'lunares': (LUN, 1), 'azahar': (AZA, 1.1), 'abanicos': (fan(), 1.1), 'liso': ('', 1)}

def bloque(sel, v): return sel + '{' + ';'.join('--%s:%s' % (k.replace('_', '-'), x) for k, x in v.items()) + '}\n'

def main():
    out = ['/* Generado por tools/make_temas.py: no editar a mano. Paletas (claro y oscuro), colores de los iconos y dibujos del azulejo. */\n']
    malos = 0
    for modo, f in (('claro', claro), ('oscuro', oscuro)):
        for name, (P, S, A, h, k) in PAL.items():
            v = f(P, S, A, h, k)
            if modo == 'oscuro': sel = 'html[data-oscuro]' if name == 'olivar' else f'html[data-oscuro][data-paleta={name}]'
            else: sel = ':root' if name == 'olivar' else f'html[data-paleta={name}]'
            out.append(bloque(sel, v))
            for a, b, m in [('ink', 'bg', 7), ('muted', 'paper', 4.5), ('muted', 'bg', 4.5), ('green', 'paper', 4.5), ('night', 'paper', 4.5), ('gold_ink', 'gold_soft', 4.5), ('night', 'night_soft', 4.5), ('green', 'green_soft', 4.5),
                            ('ok_ink', 'ok_soft', 4.5), ('bad_ink', 'bad_soft', 4.5), ('plum', 'plum_soft', 4.5), ('tile_ink', 'tile2', 4.5)]:
                c = contrast(v[a], v[b])
                if c < m: malos += 1; print(f'{modo}/{name}: {a} sobre {b} = {c:.2f} (mínimo {m})')
            for b, m in [('fill', 4.5), ('sel', 4.5), ('hit', 4.5), ('ok_fill', 4.5), ('bad_fill', 4.5), ('hero_a', 4.5), ('gold_fill', 3), ('near', 3)]:
                c = contrast('#FFFFFF', v[b])
                if c < m: malos += 1; print(f'{modo}/{name}: blanco sobre {b} = {c:.2f} (mínimo {m})')
    out.append('html[data-oscuro]{color-scheme:dark}\n')
    for txt, n in (iconos(''), iconos('html[data-oscuro] ', True), iconos('html[data-paleta=celuloide] ', kC=.7, tintas=False), iconos('html[data-oscuro][data-paleta=celuloide] ', True, .7, False)):
        out.append(txt); malos += n
    for name, (body, sw) in DIB.items():
        sel = ':root,[data-dibujo=laceria]' if name == 'laceria' else f'[data-dibujo={name}]'  # también en las muestras de Ajustes
        a = svg(58, 58, body, f"stroke-width='{sw}'") if body else 'none'
        b = svg(58, 58, body, f"stroke-width='{sw * 1.5}' opacity='.34'") if body else 'none'
        out.append(f'{sel}{{--pat:{a};--pat-card:{b}}}\n')
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'css', 'temas.css')
    open(path, 'w', encoding='utf-8').write(''.join(out))
    print('css/temas.css:', os.path.getsize(path), 'bytes;', malos, 'contrastes por debajo del mínimo')
    # Colores para las muestras de Ajustes y la barra de estado (se copian en js/tema.js)
    if '--js' in sys.argv:
        for name, d in PAL.items():
            c, o = claro(*d), oscuro(*d); print(f"  {name}: ['{c['bg_top']}', '{o['bg_top']}'],")
main()
