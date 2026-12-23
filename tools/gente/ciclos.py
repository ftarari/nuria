from andares import *
from huesos import articula, base, macro
b_=base(); REST=articula(b_['v']+.5*macro(0)+.5*macro(1)); 
import csv
CORTE={r['STYLE_NAME']:r for r in csv.DictReader(open(B+'Frame_Cuts.csv'))}
PIERNA=.8696 # m, de la cadera al tobillo en la captura
K=8 # armónicos
def anda(st,lim=.55):
    c=CORTE[st]; m=lee(B+st+'_FW.bvh',int(c['FW_START']),int(c['FW_STOP'])); W=retarget(m,'s',REST); dt=m['dt']
    P=m['P'][m['i']['Hips']]/100; pies={l:m['P'][m['i'][n]]/100 for l,n in(('l','LeftAnkle'),('r','RightAnkle'))}
    # rumbo: dirección en la que viaja la cadera, suavizada
    v=savgol_filter(P[:,[0,2]],91,2,deriv=1,delta=dt,axis=0); vel=np.linalg.norm(v,axis=1); rum=np.unwrap(np.arctan2(v[:,0],v[:,1])); w=np.abs(np.gradient(rum,dt))
    # apoyo del talón izquierdo: máximo adelanto del pie respecto a la cadera
    d=np.stack([np.sin(rum),np.cos(rum)],1); a=((pies['l']-P)[:,[0,2]]*d).sum(1); a=savgol_filter(a,11,2)
    h,_=find_peaks(a,distance=int(.55/dt),prominence=.12)
    cs=[]
    for i,j in zip(h[:-1],h[1:]):
        if w[i:j].max()>lim or vel[i:j].min()<.08 or (j-i)*dt>2.2: continue
        L=np.linalg.norm(P[j,[0,2]]-P[i,[0,2]]); cs.append((i,j,(j-i)*dt,L))
    if len(cs)<6 and lim<2: return anda(st,lim*1.4)
    T=np.array([x[2] for x in cs]); Ls=np.array([x[3] for x in cs]); mt,ml=np.median(T),np.median(Ls)
    if len(cs)<6 and lim<2: return anda(st,lim*1.4)
    ok=[x for x in cs if abs(x[2]/mt-1)<.12 and abs(x[3]/ml-1)<.15]
    N=64; fase=np.arange(N)/N; X=[]
    for i,j,t,L in ok:
        s=i+fase*(j-i); idx=np.arange(i-2,j+3); idx=idx[(idx>=0)&(idx<m['n'])]
        dr=(P[j]-P[i])[[0,2]]; gy=np.arctan2(dr[0],dr[1]); G=R.from_rotvec([0,-gy,0]); Wl=[None if q is None else (G*q[idx] if k==0 else q[idx]) for k,q in enumerate(W)]
        # locales
        Q=[]
        for k in range(len(HUESOS)):
            if Wl[k] is None: Q.append(np.zeros((N,3))); continue
            q=G*W[k][idx]; q=q if PADRE[k]<0 else (G*W[PADRE[k]][idx]).inv()*q
            Q.append(Slerp(idx,q)(np.clip(s,idx[0],idx[-1])).as_rotvec())
        p=np.stack([np.interp(s,idx,P[idx,k]) for k in range(3)],1)-P[i]; u=np.array([np.sin(gy),np.cos(gy)]); fr=p[:,[0,2]]@u-L*fase; la=p[:,[0,2]]@np.array([u[1],-u[0]]); y=p[:,1]+P[i,1]
        X.append(np.concatenate([np.stack(Q,1).reshape(N,-1),np.stack([la,y,fr],1)],1))
    X=np.array(X)
    # el ciclo más parecido a los demás y los 60 % más cercanos a él
    D=np.linalg.norm((X[:,None]-X[None]).reshape(len(X),len(X),-1),axis=2); md=D.sum(1).argmin(); sel=np.argsort(D[md])[:max(3,int(len(X)*.6))]; M=X[sel].mean(0); M[:,-3]-=M[:,-3].mean(); M[:,-1]-=M[:,-1].mean()
    F=np.fft.rfft(M,axis=0)/N; F=F[:K+1]; F[1:]*=2 # x(φ)=Re Σ F_k e^{2πikφ}
    rec=np.real((F[None]*np.exp(2j*np.pi*np.arange(K+1)[None,:,None]*fase[:,None,None])).sum(1)); err=np.sqrt(((rec-M)**2).mean())
    t=np.median([x[2] for x in ok]); L=np.median([x[3] for x in ok]); print(f'{st:20s} ciclos {len(ok):3d}/{len(h):3d}  {t:.2f} s  zancada {L:.2f} m  {L/t:.2f} m/s  altura {M[:,-2].mean():.3f}  error {err:.4f}',flush=True)
    return dict(F=F,t=t,L=L,y0=M[:,-2].mean())
if __name__=='__main__':
    import os
    for s in sorted({f[:-7] for f in os.listdir(B) if f.endswith('_FW.bvh')}): 
        try: anda(s)
        except Exception as e: print(s,repr(e))
