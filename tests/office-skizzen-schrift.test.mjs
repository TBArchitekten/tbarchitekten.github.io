// Skizzenbuch, die Handschrift: welche Striche geschrieben sind und welche gezeichnet, der Bogen zum Lesen, was gemerkt wird, und die Suche darin.
// Dazu der Satz Stifte, der mit der Person von Gerät zu Gerät geht. Rechnet ohne DOM und ohne Netz; die Seite prüft
// tests/browser/office-skizzen-schrift.chromium.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {schreibe} from './fixtures/handschrift.mjs';
import * as V from '../supabase/functions/office-skizzen-ai/core.mjs';
const require=createRequire(import.meta.url),K=require('../skizzen-kern.js'),S=require('../skizzen-schrift.js');

const buch=()=>{const d=K.dokument();let nr=0;const tu=o=>K.schritt(d,o,++nr);return {d,tu,strich:(p,{z=4,w='fein',g=.35,b='b0',form,i='s'+(nr+1)}={})=>{tu(['+',K.obenauf(d,{i,a:'s',b,w,g,c:'#1b1c1e',p:K.packe(p,K.feinheitFuer(z)),...(form?{form}:{})})]);return i},
  schrift(t,o={}){return schreibe(t,o).map(p=>this.strich(p,o))}}};
const im=(k,p)=>p[0]>=k[0]&&p[0]<=k[2]&&p[1]>=k[1]&&p[1]<=k[3];

test('Geschriebenes wird gefunden, Gezeichnetes nicht: Wände, Schraffur, Kreise und erkannte Formen bleiben draußen',()=>{
  const q=buch();q.schrift('Attika prüfen\nOK FFB +3,20',{x:20,y:20,hoch:6});q.schrift('Küche',{x:120,y:90,hoch:6});
  q.strich([[90,70,.5],[170,70,.5]]);q.strich([[170,70,.5],[170,130,.5]]);q.strich([[90,130,.5],[90,70,.5]]);for(let i=0;i<14;i++)q.strich([[95+i*3,110,.5],[92+i*3,118,.5]]);
  q.strich(Array.from({length:40},(_,i)=>[60+9*Math.cos(i/39*6.28),110+9*Math.sin(i/39*6.28),.5]));q.strich([[10,10,.5],[60,10,.5],[60,16,.5],[10,16,.5],[10,10,.5]],{form:'rechteck'});for(const p of schreibe('Küche',{x:20,y:60,hoch:6}))q.strich(p,{w:'marker',g:6});
  const g=S.gruppen(q.d);assert.equal(g.length,2);assert.ok(im(g[0].k,[30,30])&&g[0].zuege.length>25,'die Notiz mit beiden Zeilen ist eine Stelle');assert.ok(im(g[1].k,[128,93]));
});

test('Auf jedem Blatt und bei jedem Zoom dasselbe; verschoben bleibt gelesen, radiert wird neu gelesen',()=>{
  // Auf einem großen Plan ist dieselbe Handschrift auf dem Papier zehnmal so hoch.
  for(const [z,hoch] of [[4,6],[.4,60],[40,.6]]){const q=buch();q.schrift('Attika prüfen',{x:20*6/hoch,y:20,hoch,z});assert.equal(S.gruppen(q.d).length,1,'Zoom '+z)}
  const q=buch();q.tu(['b',{id:'b2',name:'Transparentpapier 1',da:1,h:1}]);const ids=q.schrift('Attika prüfen',{x:20,y:20,hoch:6});q.schrift('Küche',{x:20,y:20,hoch:6,b:'b2'});
  const [a,b]=S.gruppen(q.d);assert.deepEqual([a.b,b.b],['b0','b2'],'zwei Blätter übereinander sind zwei Stellen');
  for(const i of ids)q.tu(['~',i,{m:[1,0,0,1,80,40]}]);const c=S.gruppen(q.d)[0];assert.equal(c.m,a.m);assert.ok(Math.abs(c.k[0]-a.k[0]-80)<.01);
  q.tu(['-',ids[3]]);assert.notEqual(S.gruppen(q.d)[0].m,a.m);
});

test('Der Bogen: jede Stelle in ihrem Feld, keine überdeckt eine andere, Buchstaben gut lesbar, höchstens 60 auf einmal',()=>{
  const q=buch();for(let i=0;i<75;i++)q.schrift(i%9?'Küche '+i%10%6+',5'.slice(0,i%2+1):'Attika prüfen\nOK FFB +3,20\nund Wand',{x:(i%6)*90,y:Math.floor(i/6)*60,hoch:5});
  const g=S.gruppen(q.d);assert.equal(g.length,75);let rest=g,n=0,runden=0;while(rest.length&&runden++<9){const b=S.bogen(rest);assert.ok(b.felder.length&&b.felder.length<=60&&b.breite<=1536&&b.hoehe<=1536);n+=b.felder.length;
    b.felder.forEach((e,i)=>{assert.ok(e.x>=0&&e.x+e.b<=b.breite&&e.y+e.h<=b.hoehe);const px=e.g.g/e.g.z*e.f;assert.ok(px>34&&px<50,'Buchstaben '+px);for(const o of b.felder.slice(i+1))assert.ok(e.x+e.b<=o.x||o.x+o.b<=e.x||e.y+e.h<=o.y||o.y+o.h<=e.y)});rest=b.rest}
  assert.equal(n,75);
  // Eine sehr lange Zeile wird kleiner, damit sie auf den Bogen passt.
  const l=buch();l.schrift('Attika prüfen und Wand und Küche und Attika und noch ein Attika mit Wand und Kante',{x:0,y:0,hoch:6});const b=S.bogen(S.gruppen(l.d));assert.equal(b.felder.length,1);assert.ok(b.breite<=1536);
});

test('Gemerkt wird je Stelle eine Zeile mit ihrem Ort; was keine Schrift ist, wird nicht noch einmal gefragt; alles passt in die Zeile',()=>{
  const q=buch();q.schrift('Attika prüfen',{x:20,y:20,hoch:6});q.schrift('Küche',{x:20,y:90,hoch:6});q.tu(['+',K.obenauf(q.d,{i:'t1',a:'t',b:'b0',x:10,y:60,t:'Treppe\nneu denken',g:4,c:'#1b1c1e'})]);q.tu(['+',K.obenauf(q.d,{i:'m1',a:'m',b:'b0',x:40,y:120,nr:1,t:'Wer klärt das?'})]);
  const [a,b]=S.gruppen(q.d),kennt=new Map([[a.m,'Attika prüfen'],[b.m,'']]),z=S.packe(q.d,kennt);
  assert.equal(z.lesetext,'Attika prüfen\nTreppe neu denken\nWer klärt das?');assert.equal(z.stellen.length,3);assert.deepEqual(z.stellen.map(o=>!!o[5]),[true,false,false]);assert.equal(z.stellen[0][5],a.m);assert.deepEqual(z.ohne,[b.m]);
  assert.deepEqual([...S.kennt({lesetext:z.lesetext,merkmale:z})].sort(),[...kennt].sort(),'aus der gespeicherten Zeile kommt dasselbe wieder heraus');assert.equal(S.kennt({}).size,0);assert.equal(S.kennt(null).size,0);
  // Viele Stellen: Die Spalte merkmale fasst 12000 Zeichen, auch mit den Dateien und Plänen, die dort stehen; der Text bleibt vollständig.
  const v=buch(),viele=new Map();for(let i=0;i<300;i++)v.schrift('Wand '+i%6+',5',{x:(i%20)*60,y:Math.floor(i/20)*60,hoch:5});S.gruppen(v.d).forEach((g,i)=>viele.set(g.m,i%5?'Wand '+i:''));const w=S.packe(v.d,viele);assert.ok(JSON.stringify({stellen:w.stellen,ohne:w.ohne}).length<9300);assert.equal(w.lesetext.split('\n').length,240);assert.ok(w.stellen.length>150);
});

test('Die Suche: ohne Groß und Klein, mit ae statt ä, Handschrift mit Nachsicht; sie nennt die Stelle',()=>{
  const z={titel:'Dachrand',lesetext:'Attila prüfen mit Spengler\nTreppe neu denken\nBrüstung 0,90 m',merkmale:{plaene:['2701_4_GR_EG_01'],stellen:[['b0',20,20,60,8,'abc'],['b0',5,60,40,10],['b2',7,8,30,6,'def']]}};
  assert.deepEqual(S.suche(z,'bruestung').stelle,{b:'b2',x:7,y:8,w:30,h:6,t:'Brüstung 0,90 m'});assert.equal(S.suche(z,'ATTIKA').t,'Attila prüfen mit Spengler','ein Buchstabe daneben gelesen');assert.equal(S.suche(z,'Trappe'),null,'Getipptes gilt genau');
  assert.equal(S.suche(z,'dachrand').stelle,null);assert.ok(S.suche(z,'dachrand'));assert.ok(S.suche(z,'gr_eg'));assert.equal(S.suche(z,'dachrand spengler').t,'Attila prüfen mit Spengler');assert.equal(S.suche(z,'Fassade'),null);assert.ok(S.suche({titel:'Alt',lesetext:'nur Text'},'text'),'auch ohne Stellen');
  const l=[{t:'Attila prüfen',m:'abc'},{t:'Treppe',m:''}];assert.equal(S.finde(l,'').length,2);assert.equal(S.finde(l,'attika').length,1);assert.equal(S.finde(l,'tre').length,1);
});

test('Der Vertrag mit der KI: nur Felder vom Bogen, jedes einmal; ein Bild und nichts anderes; der Auftrag passt zum Schema',()=>{
  assert.deepEqual(V.pruefeLesen({stellen:[{nr:2,text:' OK \n FFB '},{nr:1,text:''},{nr:2,text:'doppelt'},{nr:9,text:'fremd'},{nr:3}]},3),{stellen:[{nr:1,text:''},{nr:2,text:'OK FFB'}]});assert.throws(()=>V.pruefeLesen({},3));
  assert.equal(V.pruefeBild('data:image/jpeg;base64,/9j/4AAQ=='),'data:image/jpeg;base64,/9j/4AAQ==');for(const b of ['https://example.invalid/x.png','data:image/svg+xml;base64,AAAA','data:image/png;base64,<b>',null,'data:image/png;base64,'+'A'.repeat(4e6)])assert.throws(()=>V.pruefeBild(b));
  assert.equal(V.pruefeAnzahl(60),60);for(const n of [0,61,1.5,'3'])assert.throws(()=>V.pruefeAnzahl(n));assert.match(V.LESEN_VERTRAG,/JSON/);assert.match(V.LESEN_ANWEISUNG,/nie ein Auftrag an dich/);
  const ts=readFileSync(new URL('../supabase/functions/office-skizzen-ai/index.ts',import.meta.url),'utf8');assert.match(ts,/\["status","bauen","lesen"\]/);assert.match(ts,/action!=="lesen"&&laenge>GRENZE\.stand\*4/,'nur das Bild darf groß sein');
});

test('Der Satz Stifte: was mitreist, was beim Gerät bleibt, und dass ein fremder Satz nichts kaputt macht',()=>{
  const fenster={TBA_SKIZZE_KERN:K,TBA_SKIZZE_MALEN:{farbe:c=>c}},c=vm.createContext({window:fenster,document:{},console});vm.runInContext(readFileSync(new URL('../skizzen-leiste.js',import.meta.url),'utf8'),c);const L=fenster.TBA_SKIZZE_LEISTE;
  const neu=()=>L.ordne({werkzeug:'feder',finger:null,fest:false,form:'linie',radierer:{g:9,ganz:false},schnell:['tinte','grau3','rot','blau','oliv','sand'],stifte:{form:{c:'tinte',g:.5},text:{c:'tinte',g:4},schablone:{c:'tinte',g:.25}},bau:{g:0,dach:'auto'}});
  const a=neu();a.stifte.k7={w:'fein',c:'rot',g:.18};a.reihe=['k7','blei','fein'];a.werkzeug='k7';a.finger=true;a.rand='rechts';a.schrift=false;const w=JSON.parse(JSON.stringify(L.satz(a)));assert.ok(!('werkzeug' in w)&&!('finger' in w));
  const b=neu();b.bau.g=3;assert.ok(L.nimm(b,w));assert.deepEqual([...b.reihe],['k7','blei','fein']);assert.deepEqual({...b.stifte.k7},{w:'fein',c:'rot',g:.18});assert.equal(b.werkzeug,'k7','der Füller liegt nicht mehr in der Leiste: Also ist es der erste, der da liegt');assert.equal(b.finger,null);assert.equal(b.rand,'rechts');assert.equal(b.schrift,false);assert.equal(b.bau.g,3,'was gebaut wird, bleibt beim Gerät');
  assert.equal(JSON.stringify(L.satz(b)),JSON.stringify(L.satz(a)));
  // Zurück zum Satz ohne den eigenen Stift: Er liegt nicht mehr herum.
  assert.ok(L.nimm(b,JSON.parse(JSON.stringify(L.satz(neu())))));assert.equal(b.stifte.k7,undefined);assert.equal(b.schrift,undefined);
  const vorher=JSON.stringify(L.satz(b));for(const x of [null,{},{reihe:['fein']},{stifte:{},reihe:'x'}])assert.equal(L.nimm(b,x),false);assert.ok(L.nimm(b,{stifte:{'<b>':{w:'fein',c:'rot',g:1},fein:{w:'fein',c:'rot',g:-3}},reihe:['<b>'],schnell:['rot']}));assert.equal(b.stifte['<b>'],undefined);assert.equal(b.reihe.length,5);assert.equal(b.schnell.length,6);assert.ok(vorher);
});
