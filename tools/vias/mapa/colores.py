import json, random, math
from nodos import *
C=json.load(open('coloca.json')); ids=C['ids']; L=C['L']; P=dict(zip(ids,C['P']))
# 0 aceite 1 vino 2 trigo 3 pescado 4 carbón 5 mineral 6 mármol · 7 cualquiera
G=dict(aceite=0,vino=1,trigo=2,pescado=3,carbon=4,mineral=5,marmol=6)
F={('rio','hue'):5,('pue','jae'):0,('utr','jer'):1,('pen','cor'):4,('cab','pen'):4,('cad','alg'):3,('baz','hov'):6,('gdx','alm'):5,('mer','ser'):2,('hov','alm'):6,('utr','osu'):2,('mot','alm'):3,('hue','sev'):3,('gdx','lin'):5}
random.seed(11); n=len(V); fijo=[F.get((a,b)) for a,b,_ in V]
for k in F: assert any((a,b)==k for a,b,_ in V),k
def mal(c):
    t=[0]*8; q=[0]*8
    for x,l in zip(c,L): t[x]+=l; q[x]+=1
    m=sum(t[:7])/7; s=sum((x-m)**2 for x in t[:7])*1.2+(t[7]-34)**2*.8+(q[7]-15)**2*2
    s+=sum((x-sum(q[:7])/7)**2 for x in q[:7])*2
    for i in range(n):
        for j in range(i):
            if c[i]==c[j] and {V[i][0],V[i][1]}&{V[j][0],V[j][1]}: s+=14 if c[i]<7 else 5
    for x,l in zip(c,L):
        if x==7 and l>=5: s+=20
        if x==7 and l==1: s-=1.5
    return s
best=None
for rep in range(4):
    c=[f if f is not None else random.randrange(8) for f in fijo]; s=mal(c); T=60
    for it in range(9000):
        i=random.randrange(n)
        if fijo[i] is not None: continue
        d=c[:]; d[i]=random.randrange(8)
        if random.random()<.4:
            j=random.randrange(n)
            if fijo[j] is None: d[i],d[j]=c[j],c[i]
        z=mal(d)
        if z<s or random.random()<math.exp((s-z)/T): c,s=d,z
        T=max(.5,T*.9993)
    if best is None or s<best[0]: best=(s,c)
s,c=best; t=[0]*8;q=[0]*8
for x,l in zip(c,L): t[x]+=l;q[x]+=1
print(round(s),t,q)
json.dump(c,open('colores.json','w'))
