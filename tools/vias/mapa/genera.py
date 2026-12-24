import json, math, random, itertools
import numpy as np
from nodos import *
C=json.load(open('coloca.json')); COL=json.load(open('colores.json')); t=json.load(open('trazos.json')); ids=C['ids']; L=C['L']; P=dict(zip(ids,C['P']))
random.seed(5)
CORTO={'val':'Valencia de Alcántara','ser':'Villanueva'}
def curva(a,b,k,n=24):
    (x0,y0),(x1,y1)=P[a],P[b]; mx,my=(x0+x1)/2-(y1-y0)*k*2,(y0+y1)/2+(x1-x0)*k*2; u=np.linspace(0,1,n)[:,None]
    return (1-u)**2*np.array([x0,y0])+2*u*(1-u)*np.array([mx,my])+u**2*np.array([x1,y1])
K=[0]*len(V)
def dmin(A,B): return np.sqrt(((A[:,None]-B[None])**2).sum(-1)).min()
for rep in range(3):
    for i,(a,b,_) in enumerate(V):
        best=None
        for k in ((-.05,.05) if L[i]==1 else (-.075,-.045,.045,.075) if L[i]<=3 else (-.06,-.035,.035,.06)):
            c=curva(a,b,k); s=0
            for z in ids:
                if z in(a,b): continue
                s+=max(0,46-dmin(c,np.array([P[z]])))**2
            for j,(p,q,_) in enumerate(V):
                if j==i: continue
                o=curva(p,q,K[j]); com={a,b}&{p,q}
                if com:
                    # separación junto a la estación común
                    z=np.array(P[com.pop()]); f=lambda m:m[np.hypot(*(m-z).T)>34]
                    if len(f(c)) and len(f(o)): s+=max(0,24-dmin(f(c),f(o)))**2
                else: s+=max(0,30-dmin(c,o))**2
            s-=abs(k)*60
            if best is None or s<best[0]: best=(s,k)
        K[i]=best[1]
# rótulos: ocho sitios alrededor de la estación
FS=24; R=11
def ancho(s): return sum({'l':.27,'i':.27,'í':.27,'r':.38,'t':.36,'j':.27,' ':.24,'-':.36,'m':.86,'M':.88}.get(c,.66 if c.isupper() else .55) for c in s)*FS
nom={k:CORTO.get(k,N[k][0]) for k in ids}
pts=np.vstack([curva(a,b,k,60)[4:-4] for (a,b,_),k in zip(V,K)])
def cajas(k):
    w=ancho(nom[k]); h=FS*.95; x,y=P[k]; g=R+7; d=(R+3)
    return {'n':(x-w/2,y-g-h),'s':(x-w/2,y+g),'e':(x+g,y-h/2),'o':(x-g-w,y-h/2),'ne':(x+d*.75,y-d*.6-h),'no':(x-d*.75-w,y-d*.6-h),'se':(x+d*.75,y+d*.6),'so':(x-d*.75-w,y+d*.6)},w,h
def coste(k,c,puestas):
    B,w,h=cajas(k); x,y=B[c]; s=0
    m=8; dx=np.clip(np.minimum(pts[:,0]-(x-m),(x+w+m)-pts[:,0]),0,None); dy=np.clip(np.minimum(pts[:,1]-(y-m),(y+h+m)-pts[:,1]),0,None); s+=np.minimum(dx,dy).sum()*1.0
    for z in ids:
        if z!=k:
            X,Y=P[z]; 
            if x-14<X<x+w+14 and y-14<Y<y+h+14: s+=400
    for z,c2 in puestas.items():
        if z==k: continue
        B2,w2,h2=cajas(z); a,b=B2[c2]; ox=min(x+w,a+w2)-max(x,a)+4; oy=min(y+h,b+h2)-max(y,b)+1
        if ox>0 and oy>0: s+=300+ox*oy
    s+=2000*(max(0,6-x)+max(0,x+w-W+6)+max(0,4-y)+max(0,y+h-H+4))/10
    return s+{'n':0,'s':1,'e':1,'o':2,'ne':3,'no':4,'se':3,'so':4}[c]
sit={k:'n' for k in ids}
for rep in range(8):
    for k in random.sample(ids,len(ids)): sit[k]=min(cajas(k)[0],key=lambda c:coste(k,c,sit))
print('rótulos difíciles',{k:round(coste(k,sit[k],sit)) for k in ids if coste(k,sit[k],sit)>60})
import collections
# Rótulos colocados a mano, después de ver el mapa: [dx, dy, anclaje]
AMANO={'jae': [19, 3, 'start'], 'gra': [14, 27, 'start'], 'lor': [20, 15, 'start'], 'rio': [12, -16, 'start'], 'osu': [-7, -15, 'end'], 'pla': [20, 6, 'start'], 'val': [27, 33, 'start'], 'lin': [-10, -17, 'end'], 'lle': [-6, 33, 'end'], 'pen': [-14, -13, 'end'], 'cor': [17, 30, 'start'], 'poz': [24, -10, 'start'], 'ser': [24, -10, 'start'], 'pue': [21, 23, 'start'], 'gdx': [20, 16, 'start'], 'hov': [59, -62, 'end'], 'utr': [14, 31, 'start']}
o=['// Generado por tools/vias/genera.py: no editar a mano. Mapa del juego de los trenes.',
 '// Costas, ríos y límites: Natural Earth (dominio público). Las estaciones están algo movidas para que quepan las vías.',
 f'export const W = {W}, H = {H};',
 '// Estaciones: [id, nombre, x, y, lado del rótulo, o dónde va: [dx, dy, anclaje]]','export const EST = [']
for k in ids: o.append(f"  ['{k}', '{nom[k]}', {round(P[k][0])}, {round(P[k][1])}, {repr(AMANO.get(k,sit[k]))}],")
o+=['];','// Vías: [desde, hasta, tramos, mercancía (7: cualquiera), curva, año en que se abrió (0: imaginada; -1: existió, sin fecha comprobada)]','export const VIAS = [']
for (a,b,y),l,c,k in zip(V,L,COL,K): o.append(f"  ['{a}', '{b}', {l}, {c}, {k}, {y}],")
o+=['];','export const TRAZOS = '+json.dumps({k:t[k] for k in('mar','fuera','costa','borde','raya','rios')},ensure_ascii=False)+';','']
open('mapa.js','w').write('\n'.join(o)); print(len('\n'.join(o)))
