# Lectura de los datos de MakeHuman: malla base, formas, ropa ajustada y pesos
import numpy as np, gzip, json, glob, os
from rutas import FUENTES as S
MHD=S+'MHD/'; MPD=S+'MPD/'
def base():
    z=np.load(MHD+'3dobjs/base.npz'); g=[]; names=[]
    fg=z['fgstr'].tobytes().decode('latin1'); idx=z['fgidx']
    names=[fg[a:(idx[i+1] if i+1<len(idx) else len(fg))].strip('\0') for i,a in enumerate(idx)]
    return dict(v=z['coord'].astype(np.float64),f=z['fvert'].astype(int),ft=z['fuvs'].astype(int),t=z['texco'],g=z['group'].astype(int),names=names)
_c={}
def target(p):
    if p not in _c:
        d=np.zeros((19158,3)); 
        with gzip.open(MPD+'targets/'+p+'.target.gz','rt') as h:
            for l in h:
                if l[0]=='#' or not l.strip(): continue
                a=l.split(); d[int(a[0])]=[float(a[1]),float(a[2]),float(a[3])]
        _c[p]=d
    return _c[p]
def existe(p): return os.path.exists(MPD+'targets/'+p+'.target.gz')
EDADES=['baby','child','young','old']
def tri(v,nom): # reparte 0..1 entre min / average / max
    return {nom[0]:max(0,1-2*v),nom[1]:1-abs(2*v-1),nom[2]:max(0,2*v-1)}
def edad(a): # 0 bebé · 0.1875 niño · 0.5 joven · 1 mayor (como MakeHuman)
    if a<0.1875: b=1-a*5.333; return dict(baby=b,child=1-b,young=0,old=0)
    if a<0.5: y=max(0,(a-0.1875)*3.2); return dict(baby=0,child=1-y,young=y,old=0)
    o=max(0,a*2-1); return dict(baby=0,child=0,young=1-o,old=o)
def macro(gen=0.,age=.5,mus=.5,peso=.5,alto=.5,prop=.5,pecho=.5,firme=.5):
    d=np.zeros((19158,3)); G={'female':1-gen,'male':gen}; A=edad(age)
    M=tri(mus,['minmuscle','averagemuscle','maxmuscle']); W=tri(peso,['minweight','averageweight','maxweight']); H=tri(alto,['minheight','','maxheight']); P=tri(prop,['uncommonproportions','','idealproportions'])
    B=tri(pecho,['mincup','averagecup','maxcup']); F=tri(firme,['minfirmness','averagefirmness','maxfirmness'])
    for g,wg in G.items():
        for a,wa in A.items():
            if wg*wa<1e-6: continue
            d+=wg*wa*target(f'macrodetails/caucasian-{g}-{a}')
            for m,wm in M.items():
                for w,ww in W.items():
                    k=wg*wa*wm*ww
                    if k<1e-6: continue
                    d+=k*target(f'macrodetails/universal-{g}-{a}-{m}-{w}')
                    for h,wh in H.items():
                        if h and wh>1e-6: d+=k*wh*target(f'macrodetails/height/{g}-{a}-{m}-{w}-{h}')
                    for p,wp in P.items():
                        q=f'macrodetails/proportions/{g}-{a}-{m}-{w}-{p}'
                        if p and wp>1e-6 and existe(q): d+=k*wp*target(q)
                    if g=='female':
                        for c,wc in B.items():
                            for f,wf in F.items():
                                q=f'breast/female-{a}-{m}-{w}-{c}-{f}'
                                if wc*wf>1e-6 and existe(q): d+=k*wc*wf*target(q)
    return d
class Prenda:
    def __init__(s,ruta):
        z=np.load(ruta+'.npz'); s.v=z['coord'].astype(float); s.f=z['fvert'].astype(int); s.ft=z['fuvs'].astype(int); s.t=z['texco']
        L=open((ruta+'.mhclo') if os.path.exists(ruta+'.mhclo') else ruta+'.proxy').read().split('\n'); i=0; s.sc={}; r=[];w=[];o=[]; s.borra=np.zeros(19158,bool); m=None
        for l in L:
            a=l.split()
            if not a or a[0]=='#' : continue
            if a[0] in('x_scale','y_scale','z_scale'): s.sc[a[0][0]]=(int(a[1]),int(a[2]),float(a[3])); continue
            if a[0]=='verts': m='v'; continue
            if a[0]=='delete_verts': m='d'; continue
            if m=='v' and (a[0].lstrip('-').isdigit()):
                if len(a)==1: r.append([int(a[0])]*3); w.append([1,0,0]); o.append([0,0,0])
                else: r.append([int(x) for x in a[:3]]); w.append([float(x) for x in a[3:6]]); o.append([float(x) for x in a[6:9]] if len(a)>=9 else [0,0,0])
            elif m=='d':
                k=0
                while k<len(a):
                    if k+2<len(a) and a[k+1]=='-': s.borra[int(a[k]):int(a[k+2])+1]=True; k+=3
                    else:
                        if a[k].isdigit(): s.borra[int(a[k])]=True
                        k+=1
            elif not a[0].isdigit(): m=None if m=='d' else m
        s.r=np.array(r); s.w=np.array(w); s.o=np.array(o)
    def pon(s,B):
        e=np.ones(3)
        for i,k in enumerate('xyz'):
            if k in s.sc: a,b,d=s.sc[k]; e[i]=abs(B[a][i]-B[b][i])/d
        return (B[s.r]*s.w[:,:,None]).sum(1)+s.o*e
def normales(v,f):
    a,b,c,d=(v[f[:,i]] for i in range(4)); n=np.cross(c-a,d-b); N=np.zeros_like(v)
    for i in range(4): np.add.at(N,f[:,i],n)
    return N/np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]
