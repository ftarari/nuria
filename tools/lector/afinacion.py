# Mide cuánto se desvía cada nota de musica/solfeo/coro-N.bin (la tabla DESVIO de js/solfeo/voces.js).
# Desde la carpeta de la app: python3 tools/lector/afinacion.py (necesita ffmpeg y numpy)
import struct,subprocess,numpy as np
sr=44100
for b in ('coro',):
    d=open(f'musica/solfeo/{b}-1.bin','rb').read(); n=struct.unpack('<I',d[:4])[0]; p=4+n*8; out={}
    for i in range(n):
        m,k=struct.unpack('<II',d[4+i*8:12+i*8]); x=np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i','-','-f','f32le','-ac','1','-ar',str(sr),'-'],input=d[p:p+k],capture_output=True).stdout,dtype=np.float32); p+=k
        a,z=(1.0,2.7) if b=='coro' else (0.15,1.2); y=x[int(a*sr):int(z*sr)]; f0=440*2**((m-69)/12); c=[]
        w=8192
        for j in range(0,len(y)-w,w//4):
            s=y[j:j+w]*np.hanning(w); f=np.fft.rfft(s,8*w); r=np.fft.irfft(np.abs(f)**2)
            # varios periodos, para más precisión
            q=max(1,int(0.03*f0)); L=q*sr/f0; lo,hi=int(L*0.985),int(L*1.015)+2; u=lo+np.argmax(r[lo:hi]); e=(r[u-1]-r[u+1])/(2*(r[u-1]-2*r[u]+r[u+1])); c.append(1200*np.log2((q*sr/(u+e))/f0))
        out[m]=round(float(np.median(c)))
    print(b,out)
