from ciclos import *
from huesos import articula
HZ=10
def trozo(m,tipo,ini,fin,dur,fund=.6,rumbo=True,mejor=None):
    """mejor bucle de «dur» segundos entre ini y fin (s)"""
    dt=m['dt']; n=m['n']; a0=int(ini/dt); a1=min(n-1,int(fin/dt)); D=int(dur/dt); hip=MAPA[tipo][0]
    S=[x for x in MAPA[tipo] if x]; X=np.concatenate([m['P'][m['i'][s]]-m['P'][m['i'][hip]]*[1,0,1] for s in S],1); esc=.01 if tipo=='s' else .056444; X=X*esc; v=np.gradient(X,dt,axis=0); F=np.concatenate([X,v*.25],1)[::max(1,int(1/30/dt))]; q=max(1,int(1/30/dt)); a0//=q;a1//=q;D//=q
    best=(1e9,0,0)
    for i in range(a0,a1-int(D*.8),3):
        js=np.arange(i+int(D*.8),min(a1,i+int(D*1.25)),2)
        if not len(js): continue
        d=np.linalg.norm(F[js]-F[i],axis=1); act=0; k=d.argmin()
        if d[k]<best[0]: best=(d[k],i*q,js[k]*q)
    return best
def clip(st,f,tipo,ini,fin,dur,ver=''):
    m=lee(f,0,None,1 if tipo=='s' else 2); dt=m['dt']; c,i,j=trozo(m,tipo,ini,fin,dur); fu=int(.5/dt); i=max(i,fu)
    W=retarget(m,tipo,REST,1. if st!='movil' else .4,slice(i,j)); esc=(.01/PIERNA) if tipo=='s' else (.056444/.849); P=m['P'][m['i'][MAPA[tipo][0]]]*esc
    n=int(round((j-i)*dt*HZ)); s=i+np.arange(n)/n*(j-i); idx=np.arange(i-fu,min(j+fu+2,m['n'])); 
    # rumbo medio
    fw=(W[0][idx]).apply([0,0,1.]); g=np.arctan2(fw[:,0].mean(),fw[:,2].mean()); G=R.from_rotvec([0,-g,0]); Q=[]
    for k in range(len(HUESOS)):
        if W[k] is None: Q.append(np.zeros((n,3))); continue
        q=G*W[k][idx]; q=q if PADRE[k]<0 else (G*W[PADRE[k]][idx]).inv()*q; sl=Slerp(idx,q); a=sl(np.clip(s,idx[0],idx[-1])); 
        # se funde el principio con lo que venía después del final
        z=np.clip(s+(j-i),idx[0],idx[-1]); b=sl(z); w=np.clip(1-(s-i)/fu,0,1); w=w*w*(3-2*w); rel=(a.inv()*b).as_rotvec(); a=a*R.from_rotvec(rel*w[:,None]); Q.append(rv(a))
    p=np.stack([np.interp(s,idx,P[idx,k]) for k in range(3)],1); z=np.stack([np.interp(np.clip(s+(j-i),idx[0],idx[-1]),idx,P[idx,k]) for k in range(3)],1); d0=P[min(j,m['n']-1)]-P[i]; w=np.clip(1-(s-i)/fu,0,1)[:,None]; w=w*w*(3-2*w); p=p*(1-w)+(z)*w; p[:,[0,2]]-=p[:,[0,2]].mean(0); p=G.apply(p)
    M=np.concatenate([np.stack(Q,1).reshape(n,-1),p],1); mov=np.abs(np.diff(M[:,:-3],axis=0)).mean()*HZ
    print(f'{st:16s} coste {c:.2f}  de {i*dt:.1f} a {j*dt:.1f} s  {n} cuadros  altura {p[:,1].mean():.3f}  movimiento {mov:.3f}',flush=True); return M
if __name__=='__main__':
    L=[('neutra','Neutral'),('mayor','Old'),('bolsillos','HandsInPockets'),('cruzados','ArmsFolded'),('atras','ArmsBehindBack'),('baston','WalkingStickRight'),('saluda','Waving'),('barre','Sweep'),('orgullosa','Proud'),('corpulento','Heavyset'),('garbosa','GracefulArms'),('jarras','Akimbo'),('movil','OnPhoneRight')]
    import os; O={}
    for n,s in L:
        f=B+s+'_ID.bvh'
        if not os.path.exists(f): print('falta',s); continue
        c=CORTE[s]; O[n]=clip(n,f,'s',int(c['ID_START'])/60,int(c['ID_STOP'])/60,8 if n not in('saluda','barre') else 4)
    for n,f,a,b_,d in [('charla_a','18_08',1,200,14),('charla_b','19_08',1,200,14),('sentada_a','13_04',12.2,18.3,5),('sentada_b','13_05',17.2,24,6),('sentada_c','14_30',12.3,20.4,7),('sentada_d','13_05',3.4,10.2,6),('sentada_e','13_04',33.2,38.2,4.4),('sentada_f','14_31',3.2,6.6,3)]: O[n]=clip(n,C+f+'.bvh','c',a,b_,d)
    import pickle; pickle.dump(O,open(SAL+'posturas.pkl','wb'))
