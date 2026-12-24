# 2. De frases.json, las que caben en la voz de la contralto; les pone nivel (1 a 8) y elige hasta 26 de cada uno: sel.json
import json,re,random
from collections import Counter,defaultdict
from music21 import corpus
A=json.load(open('frases.json'))
tit={str(k):v['title'] for k,v in corpus.chorales.ChoraleListRKBWV().byBWV.items()}
tit.update({str(k):v['title'] for k,v in corpus.chorales.ChoraleList().byBWV.items() if str(k) not in tit})
ST={'C':0,'D':1,'E':2,'F':3,'G':4,'A':5,'B':6}; SE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
MAY=dict(zip(range(-7,8),['C-','G-','D-','A-','E-','B-','F','C','G','D','A','E','B','F#','C#'])); MEN=dict(zip(range(-7,8),['A-','E-','B-','F','C','G','D','A','E','B','F#','C#','G#','D#','A#']))
def arma(n): return {('FCGDAEB' if n>0 else 'BEADGCF')[i]:('#' if n>0 else 'b') for i in range(abs(n))}
D={'w':4,'h.':3,'h':2,'q.':1.5,'q':1,'e.':.75,'e':.5,'s':.25}
out=[]
for x in A:
    a=x['v'][1]
    if any(('##' in v or 'bb' in v) for v in x['v']): continue
    if x['c'] not in([4,4],[3,4]): continue
    if x['ton'] not in (MAY[x['arm']],MEN[x['arm']]): continue
    m='M' if x['ton']==MAY[x['arm']] else 'm'
    if (x['modo']=='major')!=(m=='M'): continue
    if x['pos']%1: continue
    ns=[]; t=x['pos']; L=x['c'][0]
    for k in a.split():
        if k=='|': continue
        p,f=k.rstrip('~').split(':'); ns.append((p,f,t%L,k.endswith('~'))); t+=D[f]
    if any(n[0]=='r' for n in ns): continue
    mm=[12*(int(n[0][-1])+1)+SE[n[0][0]]+(1 if '#' in n[0] else -1 if 'b' in n[0] else 0) for n in ns]
    pp=[int(n[0][-1])*7+ST[n[0][0]] for n in ns]
    if min(mm)<55 or max(mm)>74 or not 5<=len(ns)<=18: continue
    iv=[abs(pp[i+1]-pp[i]) for i in range(len(pp)-1)]; mx=max(iv) if iv else 0; sal=sum(v>1 for v in iv); sgr=sum(v>2 for v in iv)
    if sum(v==0 for v in iv)>len(iv)*.6: continue
    ar=arma(x['arm']); acc=sum(1 for n in ns if (n[0][1:-1] or '')!=ar.get(n[0][0],''))
    F={n[1] for n in ns}; sinc=sum(1 for n in ns if n[2]%1 and D[n[1]]>=1) ; tie=any(n[3] for n in ns)
    arm=abs(x['arm']); dieci='s' in F; punt='q.' in F or 'e.' in F; corch='e' in F
    if len(set(pp))<4: continue
    n=8
    if m=='M' and not corch and not dieci and not punt and arm<=1 and mx<=2 and sal<=2 and acc==0 and not tie: n=1
    elif m=='M' and not dieci and arm<=1 and mx<=2 and sal<=3 and acc==0 and not tie and not sinc: n=2
    elif m=='M' and not dieci and arm<=2 and mx<=3 and sal<=4 and acc==0 and not sinc: n=3
    elif m=='M' and not dieci and arm<=3 and mx<=4 and acc==0 and not sinc: n=4
    elif m=='m' and not dieci and arm<=2 and mx<=3 and 1<=acc<=2 and sal<=4 and not sinc: n=5
    elif not dieci and arm<=3 and mx<=5 and acc<=2 and sinc<=1: n=6
    elif arm<=4 and mx<=7 and acc<=3: n=7
    x.update(n=n,m=m,acc=acc,mx=mx,punt=punt,nn=len(ns),key=tuple(pp[i+1]-pp[i] for i in range(len(pp)-1)),sinc=sinc,dieci=dieci); out.append(x)
print(len(out),Counter(x['n'] for x in out), Counter((x['n'],x['c'][0]) for x in out))
random.seed(7); vis=set(); S=[]; 
for n in range(1,9):
    l=[x for x in out if x['n']==n]; random.shuffle(l)
    l.sort(key=lambda x:(-(x['c'][0]==3), 0 if (n<3 or x['punt'] or x['sinc'] or x['dieci']) else 1))
    tres=[x for x in l if x['c'][0]==3][:6]; res=[x for x in l if x['c'][0]!=3]; random.shuffle(res)
    por=Counter(); arms=Counter(); k=[]
    for x in tres+res:
        if x['key'] in vis or por[x['o']]>=2 or arms[x['arm']]>=(14 if n<3 else 7): continue
        vis.add(x['key']); por[x['o']]+=1; arms[x['arm']]+=1; k.append(x)
        if len(k)>=26: break
    print(n,len(k),dict(arms)); S+=k
def corta(v): return re.sub(r':q(?![.\d])','',v)
filas=[]
sin=set()
for x in S:
    b=x['o'][3:]; t=tit.get(b) or tit.get(b.split('-')[0]) or ''
    if not t: sin.add(b)
    filas.append([x['n'],b,t.replace('’',"'"),x['arm'],x['m'],x['c'][0],int(x['pos'])]+[corta(v) for v in x['v']])
print('sin titulo',len(sin),sorted(sin)[:40])
json.dump(filas,open('sel.json','w'),ensure_ascii=False)
print(sum(len(json.dumps(f)) for f in filas)); 
for n in range(1,9): print([f for f in filas if f[0]==n][7][1:9])
