import json,sys
from nodos import *
t=json.load(open('trazos.json')); C=json.load(open('coloca.json')); ids=C['ids']; P=dict(zip(ids,C['P'])); W,H=t['W'],t['H']
s=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><image href="relieve.png" width="{W}" height="{H}"/><path d="{t["fuera"]}" fill="#EFEADC" opacity=".62"/><path d="{t["mar"]}" fill="#A9C6CF"/>'
for v in t['rios'].values(): s+=f'<path d="{v}" fill="none" stroke="#7FA9B8" stroke-width="3"/>'
s+=f'<path d="{t["costa"]}" fill="none" stroke="#6F97A5" stroke-width="2"/><path d="{t["borde"]}{t["raya"]}" fill="none" stroke="#8a7a5a" stroke-width="2" stroke-dasharray="6 5"/>'
import math
for (a,b,y),l in zip(V,C['L']):
    x0,y0=P[a];x1,y1=P[b];d=math.hypot(x1-x0,y1-y0);u=((x1-x0)/d,(y1-y0)/d);st=(d-30)/l;an=math.degrees(math.atan2(u[1],u[0]))
    for i in range(l):
        c=15+st*(i+.5); s+=f'<rect x="{-st/2+1.5}" y="-7" width="{st-3}" height="14" rx="2.5" fill="{"#fff" if y else "#eee"}" stroke="#333" transform="translate({x0+u[0]*c} {y0+u[1]*c}) rotate({an})"/>'
for k in ids: s+=f'<circle cx="{P[k][0]}" cy="{P[k][1]}" r="11" fill="#fff" stroke="#222" stroke-width="4"/><text x="{P[k][0]}" y="{P[k][1]-16}" font-size="19" text-anchor="middle" font-family="sans-serif" font-weight="700" stroke="#fff" stroke-width="4" paint-order="stroke">{N[k][0]}</text>'
open('ver.html','w').write('<body style="margin:0">'+s+'</svg>')
