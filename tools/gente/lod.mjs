// Lee ped.json + ped.bin: [{n, m, niveles:[{tris, err, op}], w:[pesos uv]}] y escribe sal.json + sal.bin con los índices de cada nivel
import {MeshoptSimplifier as S, MeshoptEncoder as E} from 'meshoptimizer';
import fs from 'fs';
await S.ready;const D=process.argv[2],P=JSON.parse(fs.readFileSync(D+'/ped.json')),B=fs.readFileSync(D+'/ped.bin'),buf=B.buffer.slice(B.byteOffset,B.byteOffset+B.length);let o=0,out=[],J=[];
const f=(k)=>{const x=new Float32Array(buf,o,k);o+=k*4;return x},u=(k)=>{const x=new Uint32Array(buf,o,k);o+=k*4;return x};
for(const p of P){const pos=f(p.n*3),at=f(p.n*p.na),idx=u(p.m),lock=p.lock?new Uint8Array(new Uint32Array(u(p.n))):null;let prev=idx;const r=[];
 for(const q of p.niveles){let a=idx;const de=q.desde?prev:idx;a=de;if(q.tris*3<de.length){const [i,e]=S.simplifyWithAttributes(de,pos,3,at,p.na,p.w,q.desde?null:lock,Math.floor(q.tris)*3,q.err??1,q.op||[]);a=i;
   if(q.sloppy&&a.length>q.tris*3*1.35){const [i2]=S.simplifySloppy(idx,pos,3,lock,Math.floor(q.tris)*3,1);a=i2}}
  prev=a;r.push({off:out.length?out.reduce((x,y)=>x+y.length,0):0,m:a.length});out.push(new Uint32Array(a))}
 J.push(r)}
fs.writeFileSync(D+'/sal.json',JSON.stringify(J));fs.writeFileSync(D+'/sal.bin',Buffer.concat(out.map(x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength))));
