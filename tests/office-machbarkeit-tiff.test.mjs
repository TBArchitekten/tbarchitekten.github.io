// Gescannte Pläne als TIFF (22.12.2026): ein Blatt wird streifenweise verkleinert und kommt als PDF im richtigen Papiermaß heraus. Das
// Entpacken selbst (UTIF) prüft der Browsertest; hier steht ein Ersatz dafür, ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as D from './fixtures/ort-dienste.mjs';
const T=createRequire(import.meta.url)('../machbarkeit-tiff.js'),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
// So weit wie nötig: Kopfdaten lesen, rohe Streifen zusammensetzen, RGB in RGBA.
const UTIF={
  decode(p){const v=new DataView(p),out=[];let o=v.getUint32(4,true);while(o){const n=v.getUint16(o,true),i={};for(let k=0;k<n;k++){const e=o+2+k*12,t=v.getUint16(e,true),typ=v.getUint16(e+2,true),m=v.getUint32(e+4,true),g={3:2,4:4,5:8}[typ],da=m*g<=4?e+8:v.getUint32(e+8,true);i['t'+t]=Array.from({length:m},(_,j)=>typ===3?v.getUint16(da+j*2,true):typ===4?v.getUint32(da+j*4,true):[v.getUint32(da+j*8,true),v.getUint32(da+j*8+4,true)])}out.push(i);o=v.getUint32(o+2+n*12,true)}return out},
  decodeImage(p,i){i.width=i.t256[0];i.height=i.t257[0];i.data=new Uint8Array(i.width*i.height*3);let o=0;for(const [k,a] of i.t273.entries()){i.data.set(new Uint8Array(p,a,i.t279[k]),o);o+=i.t279[k]}},
  toRGBA8(i){const q=new Uint8Array(i.width*i.height*4);assert.ok(i.data.length>=i.width*i.height*3);for(let a=0,b=0;b<q.length;a+=3,b+=4){q[b]=i.data[a];q[b+1]=i.data[a+1];q[b+2]=i.data[a+2];q[b+3]=255}return q}
};
const puffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length);

test('Verkleinern: jeder Punkt ist das Mittel seiner Vorlage, ohne Naht zwischen den Streifen; was klein genug ist, bleibt',()=>{
  const b=701,h=523,d=new Uint8Array(b*h*3);let s=11;for(let i=0;i<d.length;i++)d[i]=(s=s*16807%2147483647)%256;const i={width:b,height:h,data:d,t258:[8,8,8],t277:[3]},q=T.verkleinere(UTIF,i,300),W=300,H=Math.round(h*300/b);assert.deepEqual([q.width,q.height],[W,H]);
  const soll=new Float64Array(W*H*3),n=new Uint32Array(W*H);for(let y=0;y<h;y++)for(let x=0;x<b;x++){const t=Math.floor(y*H/h)*W+Math.floor(x*W/b);n[t]++;for(let k=0;k<3;k++)soll[t*3+k]+=d[(y*b+x)*3+k]}
  for(let t=0;t<W*H;t++){for(let k=0;k<3;k++)assert.ok(Math.abs(q.data[t*4+k]-soll[t*3+k]/n[t])<=1,'Punkt '+t);assert.equal(q.data[t*4+3],255)}
  const g=T.verkleinere(UTIF,i,5000);assert.deepEqual([g.width,g.height],[b,h]);assert.equal(g.data[4*(b*200+17)+1],d[3*(b*200+17)+1]);
});
test('Papiermaß aus der Auflösung, in Zoll oder Zentimetern; Unsinn wird ein Blatt mit 841 mm langer Seite; Vorschaubilder zählen nicht',()=>{
  const mm=o=>T.papier({width:4961,height:3508,...o}).map(Math.round);assert.deepEqual(mm({t282:[[300,1]],t283:[[300,1]],t296:[2]}),[420,297]);assert.deepEqual(mm({t282:[[11811,100]],t296:[3]}),[420,297]);assert.deepEqual(mm({t282:[72],t296:[2]}),[1750,1238]);assert.deepEqual(mm({t282:[[1,1]]}),[841,595]);assert.deepEqual(mm({}),[841,595]);
  const v={width:400,height:310,t254:[1]},g={width:4961,height:3508,t254:[0]};assert.deepEqual(T.blaetter([v,g,{width:20,height:20}]),[g]);assert.deepEqual(T.blaetter([v]),[v],'gibt es nur das, dann das');assert.equal(T.ist([73,73,42,0]),true);assert.equal(T.ist([77,77,0,42]),true);assert.equal(T.ist([37,80,68,70]),false);
});
test('Aus dem TIFF wird eine PDF mit gültigem Verzeichnis: eine Seite je Blatt, im Maß des Papiers',async()=>{
  const plan=D.planBild(),gesehen=[],p=await T.wandle(UTIF,puffer(D.tiff(plan,{gepackt:false})),async q=>{gesehen.push([q.width,q.height]);return {jpeg:new Uint8Array([255,216,1,2,3,255,217]),b:q.width,h:q.height}}),t=Buffer.from(p).toString('latin1');
  assert.deepEqual(gesehen,[[2480,1754]],'das Vorschaubild bleibt draußen');assert.match(t,/^%PDF-1\.4/);assert.match(t,/\/MediaBox \[0 0 1190\.40 841\.92\]/);assert.match(t,/\/Width 2480 \/Height 1754/);
  const ab=Number(/startxref\n(\d+)/.exec(t)[1]);assert.equal(t.slice(ab,ab+4),'xref');const orte=[...t.slice(ab).matchAll(/^(\d{10}) 00000 n $/gm)].map(m=>Number(m[1]));assert.equal(orte.length,5);orte.forEach((o,i)=>assert.ok(t.startsWith((i+1)+' 0 obj\n',o),'Objekt '+(i+1)));for(const m of t.matchAll(/\/Length (\d+) >>\nstream\n/g))assert.equal(t.slice(m.index+m[0].length+Number(m[1]),m.index+m[0].length+Number(m[1])+10),'\nendstream');
  await assert.rejects(T.wandle({...UTIF,decode:()=>[{t256:[30000],t257:[20000]}]},new ArrayBuffer(8),async()=>null),/zu groß/);await assert.rejects(T.wandle({...UTIF,decode:()=>[]},new ArrayBuffer(8),async()=>null),/kein Blatt/);
});
test('Die Seite nimmt TIFF an und legt eine PDF ab; der Arbeiter lädt feste Fassungen und wird im Test des Browsers mitgeprüft',()=>{
  const t=read('machbarkeit-tiff.js'),u=read('machbarkeit-unterlage.js'),m=read('machbarkeit.js'),y=read('.github/workflows/verify-romy-browser.yml');assert.match(t,/pako@1\.0\.11\/dist\/pako\.min\.js/);assert.match(t,/utif2@4\.1\.0\/UTIF\.js/);assert.match(y,/three@0\.180\.0 utif2@4\.1\.0 pako@1\.0\.11/);assert.match(u,/new Worker\('\.\/machbarkeit-tiff\.js\?v=\d+'\)/);assert.match(m,/\.webp,\.tif,\.tiff'/);assert.match(m,/UL\.ausTiff\(d\)/);
});
