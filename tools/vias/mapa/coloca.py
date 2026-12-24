import numpy as np, json, math
from scipy.optimize import minimize
from nodos import *
ids=list(N); ix={k:i for i,k in enumerate(ids)}
P0=np.array([xy(N[k][1],N[k][2]) for k in ids])
E=[(ix[a],ix[b]) for a,b,_ in V]
T,G=35,15     # largo de un tramo y hueco en cada estación
d0=np.array([np.hypot(*(P0[a]-P0[b])) for a,b in E])
FIJA={}
L=[]
for (a,b),d in zip(E,d0):
    k=(ids[a],ids[b]); L.append(FIJA.get(k) or int(np.clip(round((d-2*G)/T),1,6)))
L=np.array(L)
ea=np.array([a for a,b in E]); eb=np.array([b for a,b in E]); tgt=L*T+2*G
iu=np.triu_indices(len(ids),1)
def f(v):
    P=v.reshape(-1,2); c=0
    d=P[ea]-P[eb]; r=np.hypot(d[:,0],d[:,1])+1e-6; dif=r-tgt
    c+=np.sum(np.where(dif<0,1.6,.5)*dif**2)/60          # mejor largo que corto
    c+=np.sum((P-P0)**2)/900
    D=P[iu[0]]-P[iu[1]]; rr=np.hypot(D[:,0],D[:,1]); c+=np.sum(np.clip(70-rr,0,None)**2)/8
    # estaciones lejos de las vías ajenas
    A=P[ea][:,None];B=P[eb][:,None];Q=P[None]; ab=B-A; t=np.clip(((Q-A)*ab).sum(-1)/((ab**2).sum(-1)+1e-6),0,1); near=np.hypot(*np.moveaxis(Q-(A+t[...,None]*ab),-1,0))
    m=np.ones_like(near,bool); m[np.arange(len(ea)),ea]=False; m[np.arange(len(ea)),eb]=False
    c+=np.sum(np.where(m,np.clip(40-near,0,None)**2,0))/10
    c+=np.sum(np.clip(34-P[:,0],0,None)**2+np.clip(P[:,0]-(W-40),0,None)**2+np.clip(38-P[:,1],0,None)**2+np.clip(P[:,1]-(H-38),0,None)**2)
    return c
r=minimize(f,P0.ravel(),method='L-BFGS-B',options={'maxiter':600,'maxfun':200000})
P=r.x.reshape(-1,2); print(H,'coste',r.fun,'desvío medio',np.hypot(*(P-P0).T).mean().round(1),'máx',np.hypot(*(P-P0).T).max().round(1))
for (a,b),l in zip(E,L):
    d=np.hypot(*(P[a]-P[b])); s=(d-2*G)/l
    if s<31 or s>41: print(ids[a],ids[b],l,round(s,1))
print('tramos',L.sum(),'vías',len(L),np.bincount(L))
def cruza(p,q,r,s):
    o=lambda a,b,c:np.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
    return o(p,q,r)!=o(p,q,s) and o(r,s,p)!=o(r,s,q)
for i in range(len(E)):
    for j in range(i):
        if len({*E[i],*E[j]})==4 and cruza(P[E[i][0]],P[E[i][1]],P[E[j][0]],P[E[j][1]]): print('cruce',[ids[k] for k in E[i]+E[j]])
json.dump({'P':P.round(1).tolist(),'L':L.tolist(),'ids':ids},open('coloca.json','w'))
