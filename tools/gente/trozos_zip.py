# lee un zip remoto por trozos
import io,sys,urllib.request,zipfile
class R(io.RawIOBase):
    def __init__(s,u,n): s.u=u;s.n=n;s.p=0;s.c={}
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def readinto(s,b):
        n=min(len(b),s.n-s.p)
        if n<=0: return 0
        r=urllib.request.Request(s.u,headers={'Range':f'bytes={s.p}-{s.p+n-1}'})
        d=urllib.request.urlopen(r,timeout=60).read(); b[:len(d)]=d; s.p+=len(d); return len(d)
def abrir(u,n): return zipfile.ZipFile(io.BufferedReader(R(u,n),1<<20))
