// Skizzenbuch zu zweit (24.12.2026): Wie auch immer die Schritte durcheinander ankommen, am Ende steht bei allen dasselbe wie in der Datenbank. Zwei oder
// drei erfundene Personen zeichnen, ändern, löschen, nehmen zurück, benennen und löschen Blätter, laden neu und halten etwas in der Hand; ihre Schritte
// werden gestapelt, bekommen ihre Nummer früher oder später und treffen in anderer Folge ein. Der Zufall ist jedes Mal derselbe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const K=createRequire(import.meta.url)('../skizzen-kern.js');
const nach=o=>Object.fromEntries(Object.entries(o).filter(([k])=>k[0]!=='_'&&k!=='nr').sort((a,b)=>a[0]<b[0]?-1:1)),bild=d=>JSON.stringify([K.reihe(d).map(nach),d.blaetter.map(nach),nach(d.seite)]);
function lauf(saat){
  let n=saat;const rnd=()=>{n=n+0x6d2b79f5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296},ganz=k=>Math.floor(rnd()*k),aus=l=>l[ganz(l.length)],server=[],P=Array.from({length:2+ganz(2)},(_,i)=>({i,d:K.dokument(),offen:[],flug:null,post:[],zurueck:[],hand:null}));let id=0,nr=0;
  const schritt=p=>{
    const d=p.d,da=[...d.dinge.keys()],r=rnd();let o;
    if(!da.length||r<.3)o=['+',K.obenauf(d,{i:'d'+ ++id,a:'t',b:aus(d.blaetter).id,x:0,y:0,g:3,t:'x'})];else if(r<.6)o=['~',aus(da),{[aus(['x','y','t','o'])]:rnd()<.15?null:ganz(100)}];else if(r<.72)o=['-',aus(da)];
    else if(r<.8){const b='b'+ganz(4),q=rnd();o=['b',q<.5?{id:b,name:'n'+ganz(50),da:1,h:ganz(3)}:q<.7?{id:b,name:'n'+ganz(50)}:q<.85?{id:b,da:ganz(2)}:{id:b,h:ganz(3)}]}
    else if(r<.86&&d.blaetter.length>1)o=['x',aus(d.blaetter).id];else if(r<.93)o=['s',{massstab:ganz(100)}];else if(p.zurueck.length)o=p.zurueck.pop();else return null;
    const z=K.umkehr(d,o);if(z&&rnd()<.6)p.zurueck.push(z);K.schritt(d,o);return o;
  };
  const tu=neues=>{
    const p=aus(P),r=rnd();
    if(r<.4){if(neues){const was=[];for(let k=ganz(3);k>=0;k--){const o=schritt(p);if(o)was.push(o)}if(was.length)p.offen.push({was})}}
    else if(r<.6){if(!p.flug&&p.offen.length)p.flug={zeilen:p.offen.splice(0,1+ganz(2)),stand:'los'}}
    else if(r<.7){if(p.flug?.stand==='los'){for(const z of p.flug.zeilen)z.nr=++nr;p.flug.stand='nummer'}}
    else if(r<.8){if(p.flug?.stand==='nummer'){for(const z of p.flug.zeilen){server.push(z);for(const q of P)if(q!==p)q.post.push(z)}p.flug.stand='da'}}
    else if(r<.88){if(p.flug?.stand==='da'){for(const z of p.flug.zeilen)K.bestaetigt(p.d,z.was,z.nr);p.flug=null}}
    else if(r<.9){if(!p.flug&&!p.hand){p.d=K.ausSchritten([...server].sort((a,b)=>a.nr-b.nr));for(const z of p.offen)for(const o of z.was)K.schritt(p.d,o);p.post=[];p.zurueck=[]}}
    else if(r<.93){if(p.hand){K.legeZurueck(p.d,p.hand);p.hand=null}else if(p.d.dinge.size){p.hand=aus([...p.d.dinge.keys()]);K.beiseite(p.d,p.hand)}}
    else if(p.post.length)K.ausSchritten([p.post.shift()],p.d);
  };
  for(let k=0;k<70;k++)tu(true);for(let k=0;k<6000&&P.some(p=>p.offen.length||p.flug||p.post.length);k++)tu(false);for(const p of P)if(p.hand)K.legeZurueck(p.d,p.hand);
  assert.ok(!P.some(p=>p.offen.length||p.flug||p.post.length),'alles ist angekommen');return {soll:bild(K.ausSchritten([...server].sort((a,b)=>a.nr-b.nr))),ist:P.map(p=>bild(p.d))};
}
test('Am Ende steht bei allen dasselbe wie in der Datenbank',()=>{const anders=[];for(let s=1;s<=2500;s++){const {soll,ist}=lauf(s);if(ist.some(x=>x!==soll))anders.push(s)}assert.deepEqual(anders,[])});

const ding=(i,x={})=>['+',{i,a:'t',b:'b0',x:0,y:0,g:3,t:i,z:1,...x}];
test('Zweimal kurz nacheinander geändert, während jemand anderes dasselbe ändert: Der spätere Schritt gilt, bei allen',()=>{
  const d=K.dokument();K.schritt(d,ding('a'),1);const eins=['~','a',{x:1}],zwei=['~','a',{x:2}];K.schritt(d,eins);K.schritt(d,zwei);K.bestaetigt(d,[eins],5);
  K.schritt(d,['~','a',{x:9}],6);assert.equal(d.dinge.get('a').x,2,'das eigene zweite ist noch unterwegs');K.bestaetigt(d,[zwei],7);assert.equal(d.dinge.get('a').x,2);
});
test('Ein gelöschtes Blatt kommt durch Umbenennen nicht wieder; das letzte bleibt, wenn zwei zugleich je eines löschen',()=>{
  const d=K.dokument();K.schritt(d,['b',{id:'t1',name:'Variante',h:1,da:1}],1);K.schritt(d,['x','t1'],2);K.schritt(d,['b',{id:'t1',name:'Variante B'}],3);assert.deepEqual(d.blaetter.map(b=>b.id),['b0']);
  const zurueck=['b',{id:'t1',name:'Variante',h:1,da:1}];K.schritt(d,zurueck,4);assert.deepEqual(d.blaetter.map(b=>b.name),['Blatt 1','Variante']);
  const a=K.dokument(),b=K.dokument();for(const x of [a,b])K.schritt(x,['b',{id:'t1',name:'Variante',h:1,da:1}],1);const vonA=['x','b0'],vonB=['x','t1'];
  K.schritt(a,vonA);K.schritt(b,vonB);K.schritt(a,vonB,3);K.bestaetigt(a,[vonA],2);K.schritt(b,vonA,2);K.bestaetigt(b,[vonB],3);assert.deepEqual([a,b].map(x=>x.blaetter.map(q=>q.id)),[['t1'],['t1']]);
});
test('In der Hand: Was andere in der Zeit ändern, gilt beim Zurücklegen; was sie löschen, kommt nicht wieder',()=>{
  const d=K.dokument();for(const i of ['a','b'])K.schritt(d,ding(i),1);for(const i of ['a','b'])assert.equal(K.beiseite(d,i).t,i);assert.deepEqual([d.dinge.size,K.beiseite(d,'fehlt')],[0,null]);
  K.schritt(d,['~','a',{x:7}],2);K.schritt(d,['-','b'],3);assert.equal(K.legeZurueck(d,'a').x,7);assert.equal(K.legeZurueck(d,'b'),null);assert.deepEqual([...d.dinge.keys()],['a']);
});
