// Zwei Personen am selben Entwurf (23.12.2026): Niemand überschreibt, was die andere gespeichert hat.
import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
const G=createRequire(import.meta.url)('../gemeinsam-kern.js'),P=(id,o={})=>({id,name:id+'.pdf',datei_id:'d-'+id,...o});
test('Was nur eine Seite geändert hat, gilt; beides zusammen geht nicht verloren',()=>{
  const b={titel:'Arbeitsstand 01',datum:null,empfaenger:[{name:'Familie Beispiel'}],inhalt:{plaene:[P('a'),P('b')],weg:['z1']},optionen:{bauherr:true}};
  const hier={...b,titel:'Arbeitsstand 01, Entwurf',inhalt:{plaene:[P('a',{eigen:{index:'VA02'}}),P('b'),P('c')],weg:['z1']}},dort={...b,empfaenger:[...b.empfaenger,{name:'Tragwerk'}],inhalt:{plaene:[P('b'),P('a'),P('d')],weg:['z1','z2']},optionen:{bauherr:true,gesehen:['x']}};
  assert.deepEqual(G.drei(b,hier,dort),{titel:'Arbeitsstand 01, Entwurf',datum:null,empfaenger:[{name:'Familie Beispiel'},{name:'Tragwerk'}],inhalt:{plaene:[P('b'),P('a',{eigen:{index:'VA02'}}),P('d'),P('c')],weg:['z1','z2']},optionen:{bauherr:true,gesehen:['x']}});
});
test('Herausnehmen gilt auf beiden Seiten; ersetzt eine Seite einen Plan, bleibt der alte weg',()=>{
  const l=(b,h,d)=>G.drei(b,h,d).map(x=>x.id??x);
  assert.deepEqual(l([P('a'),P('b')],[P('b')],[P('a'),P('b'),P('c')]),['b','c'],'hier herausgenommen');assert.deepEqual(l([P('a'),P('b')],[P('a'),P('b'),P('c')],[P('b')]),['b','c'],'dort herausgenommen');
  assert.deepEqual(l([P('a')],[P('a2')],[P('a',{notiz:'x'}),P('b')]),['b','a2'],'hier ersetzt, dort beschriftet');assert.deepEqual(l(['x','y'],['y','z'],['x','y','w']),['y','w','z']);
});
test('Haben beide dasselbe Feld geändert, gilt, was hier steht; Reihenfolge der Schlüssel und leere Felder sind keine Änderung',()=>{
  assert.equal(G.drei('a','b','c'),'b');assert.deepEqual(G.drei({text:'alt',betreff:'x'},{text:'meins',betreff:'x'},{text:'deins',betreff:'neu'}),{text:'meins',betreff:'neu'});
  assert.ok(G.gleich({a:1,b:{c:2,d:null}},{b:{c:2},a:1}));assert.deepEqual(G.drei({a:1},{a:1,b:undefined},{a:2}),{a:2});assert.deepEqual(G.drei({a:1,b:2},{a:1},{a:3,b:2}),{a:3},'ein gelöschtes Feld bleibt gelöscht');
});
function db(zeile){
  let uhr=0;const s={zeile,rufe:[],vorher:null,async tu(op,w,f){if(s.vorher){const v=s.vorher;s.vorher=null;v()}s.rufe.push(op);if(!s.zeile||f.some(([k,v])=>s.zeile[k]!==v))return op==='ändern'?[]:null;if(op==='ändern'){Object.assign(s.zeile,G.kopie(w),{updated_at:'t'+(++uhr)});return [{updated_at:s.zeile.updated_at}]}return G.kopie(s.zeile)}};
  s.sb={from:()=>{const f=[],q={eq:(k,v)=>{f.push([k,v]);return q},update:w=>{q.w=w;return q},select:()=>q,maybeSingle:async()=>({data:await s.tu('lesen',null,f),error:null}),then:(ja,nein)=>s.tu('ändern',q.w,f).then(data=>({data,error:null})).then(ja,nein)};return q}};return s;
}
test('Speichern: allein ohne Umweg; war jemand schneller, steht beides in der Datenbank, und die Seite erfährt es',async()=>{
  const anfang={id:'1',status:'entwurf',titel:'A',inhalt:{plaene:[P('a')]},updated_at:'t0'},s=db(G.kopie(anfang)),z={id:'1',fassung:'t0',basis:G.nur(anfang,{titel:1,inhalt:1})};
  let r=await G.speichere(s.sb,'x',z,{titel:'B',inhalt:{plaene:[P('a')]}},'ausgegeben');assert.deepEqual([r.ok,r.anders,s.rufe.join(' '),z.fassung],[true,false,'ändern','t1']);
  // Eine Kollegin legt einen Plan dazu, dann speichert diese Seite ihren alten Stand mit einem eigenen.
  Object.assign(s.zeile,{inhalt:{plaene:[P('a'),P('kollegin')]},updated_at:'von ihr'});r=await G.speichere(s.sb,'x',z,{titel:'B',inhalt:{plaene:[P('a'),P('ich')]}},'ausgegeben');
  assert.deepEqual([r.ok,r.anders],[true,true]);assert.deepEqual(s.zeile.inhalt.plaene.map(p=>p.id),['a','kollegin','ich']);assert.deepEqual(r.felder.inhalt.plaene.map(p=>p.id),['a','kollegin','ich']);assert.equal(z.fassung,s.zeile.updated_at);
  // Nur der Stempel ist neu (jemand hat dasselbe gespeichert): keine Meldung.
  s.zeile.updated_at='nur gestempelt';r=await G.speichere(s.sb,'x',z,{titel:'C',inhalt:r.felder.inhalt},'ausgegeben');assert.deepEqual([r.ok,r.anders,s.zeile.titel],[true,false,'C']);
});
test('Speichern: verworfen, abgeschlossen, nicht erreichbar',async()=>{
  const z=()=>({id:'1',fassung:'alt',basis:{titel:'A'}});let s=db({id:'1',status:'ausgegeben',titel:'A',updated_at:'t9'});assert.equal((await G.speichere(s.sb,'x',z(),{titel:'B'},'ausgegeben')).zu.titel,'A');assert.equal(s.zeile.titel,'A');
  s=db(null);assert.deepEqual(await G.speichere(s.sb,'x',z(),{titel:'B'},'ausgegeben'),{weg:true});
  const nein={from:()=>{const q={eq:()=>q,update:()=>q,select:()=>q,then:(ja,n)=>Promise.resolve({data:null,error:{message:'weg'}}).then(ja,n)};return q}};assert.deepEqual(await G.speichere(nein,'x',z(),{titel:'B'},'ausgegeben'),{fehler:{message:'weg'}});
});
test('Der Austausch lädt es vor seinen Seiten',()=>{const h=readFileSync('austausch.html','utf8');for(const n of ['austausch-eingang.js','austausch.js'])assert.ok(h.indexOf('./gemeinsam-kern.js?v=')>0&&h.indexOf('./gemeinsam-kern.js?v=')<h.indexOf('./'+n+'?v='),n)});
