# Del movimiento capturado (BVH) a los huesos de los personajes: ciclos de andar en serie de Fourier y posturas en bucle
import numpy as np, json, sys
from scipy.spatial.transform import Rotation as R, Slerp
from scipy.signal import find_peaks, savgol_filter
from rutas import FUENTES, SAL
B=FUENTES+'bvh/'; C=FUENTES+'cmu/'
HUESOS=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','dedos1_l','dedos2_l','pulgar_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','dedos1_r','dedos2_r','pulgar_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']
PADRE=[-1,0,1,2,3,4,3,6,7,8,9,10,9,3,13,14,15,16,17,16,0,20,21,22,0,24,25,26]
MAPA={'s':['Hips','Chest','Chest2','Chest4','Neck','Head','LeftCollar','LeftShoulder','LeftElbow','LeftWrist',None,None,None,'RightCollar','RightShoulder','RightElbow','RightWrist',None,None,None,'LeftHip','LeftKnee','LeftAnkle','LeftToe','RightHip','RightKnee','RightAnkle','RightToe'],
 'c':['Hips','LowerBack','Spine','Spine1','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand',None,None,None,'RightShoulder','RightArm','RightForeArm','RightHand',None,None,None,'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']}
def lee(f,ini=0,fin=None,paso=1):
    T=open(f).read().split('MOTION'); J=[];pila=[];ch=[]
    for l in T[0].split('\n'):
        a=l.split()
        if not a: continue
        if a[0] in('ROOT','JOINT'): J.append(dict(n=a[1],p=pila[-1] if pila else -1,c=[])); act=len(J)-1; fin_=False
        elif a[0]=='End': fin_=True
        elif a[0]=='{': pila.append(act if not fin_ else -2)
        elif a[0]=='}': pila.pop(); fin_=False
        elif a[0]=='OFFSET':
            if fin_: J[act]['e']=np.array(a[1:4],float)
            else: J[act]['o']=np.array(a[1:4],float)
        elif a[0]=='CHANNELS': J[act]['c']=a[2:]; ch.append(act)
    L=T[1].strip().split('\n'); dt=float(L[1].split()[-1]); D=np.array([np.fromstring(l,sep=' ') for l in L[2:][ini:fin:paso]]); dt*=paso
    k=0; W=[];P=[]
    for j in J:
        c=j['c']; n=len(c); d=D[:,k:k+n]; k+=n; r=[i for i,x in enumerate(c) if 'rot' in x]; q=R.from_euler(''.join(c[i][0] for i in r),d[:,r],degrees=True); pos=d[:,[i for i,x in enumerate(c) if 'pos' in x]]
        if j['p']<0: W.append(q); P.append(pos+j['o'])
        else: W.append(W[j['p']]*q); P.append(P[j['p']]+W[j['p']].apply(j['o']))
    return dict(J=J,W=W,P=P,dt=dt,n=len(D),i={j['n']:x for x,j in enumerate(J)})
def giro(a,b): # rotación mínima que lleva a en b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;s=np.linalg.norm(v)
    return R.identity() if s<1e-9 else R.from_rotvec(v/s*np.arctan2(s,c))
def alinea(m,tipo,rest): # por hueso: del reposo propio al reposo de la captura. rest: articulaciones propias {hueso: (cabeza, punta)}
    A=[]
    for h,s in zip(HUESOS,MAPA[tipo]):
        a=R.identity()
        if s and any(k in h for k in('arm','hand','thigh','calf')):
            j=m['J'][m['i'][s]]; hijos=[x for x in m['J'] if x['p']==m['i'][s]]
            if tipo=='c' and 'hand' in h: d=np.array([1. if h.endswith('l') else -1,0,0])
            else: d=hijos[0]['o'] if hijos else j['e']
            if np.linalg.norm(d)<1e-6: d=np.array([1. if h.endswith('l') else -1,0,0])
            a=giro(rest[h][1]-rest[h][0],d)
            if 'hand' in h: # la mano, también con la palma: en la captura mira al suelo
                g=1. if h.endswith('l') else -1.; u=lambda v:v/np.linalg.norm(v); f=u(rest[h][1]-rest[h][0]); n=rest['palma_'+h[-1]]; n=u(n-f*(n@f)); X=np.stack([f,n,np.cross(f,n)],1); d_=np.array([g,0,0]); m_=np.array([0,-1.,0]); Y=np.stack([d_,m_,np.cross(d_,m_)],1); a=R.from_matrix(Y@X.T)
        elif s and 'foot' in h:
            u=rest[h][1]-rest[h][0]; a=giro(np.array([u[0],0,u[2]]),np.array([0,0,1.]))
        A.append(a)
    return A
def retarget(m,tipo,rest,cabeza=.9,tramo=slice(None)): # rotaciones absolutas de cada hueso (respecto al reposo propio)
    A=alinea(m,tipo,rest); W=[]
    for i,(h,s) in enumerate(zip(HUESOS,MAPA[tipo])):
        if not s: W.append(None); continue
        W.append(m['W'][m['i'][s]]*A[i])
    # quien se grabó miraba un poco al suelo: se levanta la cabeza hasta el horizonte, y el cuello la mitad
    ci,cu=HUESOS.index('head'),HUESOS.index('neck_01'); fw=W[ci].apply([0,0,1.]); inc=np.arctan2(fw[:,1],np.hypot(fw[:,0],fw[:,2]))[tramo].mean(); lat=W[ci].apply([1.,0,0]); W[cu]=R.from_rotvec(lat*(inc*cabeza*.45))*W[cu]; W[ci]=R.from_rotvec(lat*(inc*cabeza))*W[ci]; m['inc']=np.degrees(inc)
    # la espalda de MakeHuman ya trae el cuello adelantado: se endereza un poco
    for h,g in(('spine_02',-2.5),('spine_03',-3.5),('neck_01',-9.)):
        q=HUESOS.index(h); W[q]=W[q]*R.from_rotvec([np.radians(g),0,0])
    # la muñeca reparte su giro con el antebrazo para que no se estrangule
    for l in 'lr':
        a,b=HUESOS.index('lowerarm_'+l),HUESOS.index('hand_'+l); q=W[a].inv()*W[b]; e=rest['lowerarm_'+l]; e=(e[1]-e[0])/np.linalg.norm(e[1]-e[0]); x=q.as_quat(); p=x[:,:3]@e; ang=2*np.arctan2(p,x[:,3]); ang=(ang+np.pi)%(2*np.pi)-np.pi; W[a]=W[a]*R.from_rotvec(ang[:,None]*.5*e)
    return W
def locales(W): # respecto al hueso padre, en vectores de rotación
    Q=[]
    for i in range(len(HUESOS)):
        if W[i] is None: Q.append(None); continue
        p=PADRE[i]; Q.append(W[i] if p<0 else W[p].inv()*W[i])
    return Q
def rv(q):
    v=q.as_rotvec(); 
    for i in range(1,len(v)): # sin saltos de 2π
        n=np.linalg.norm(v[i]); 
        if n>1e-6 and np.linalg.norm(v[i]-v[i-1])>np.pi: v[i]-=v[i]/n*2*np.pi
    return v
