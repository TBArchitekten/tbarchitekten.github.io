// Die Nachbauten von Supabase in den Browsertests geben nur die verlangten Spalten zurück, wie PostgREST (23.12.2026). Vorher kamen
// ganze Zeilen; im Desktop fehlte der Abfrage eine Spalte, der Knopf «Lesen» erschien nie, und der Test dazu war trotzdem grün.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const ordner=new URL('./browser/fixtures/',import.meta.url),dateien=fs.readdirSync(ordner).filter(f=>/^fake-supabase.*\.js$/.test(f));
const block=f=>{const t=fs.readFileSync(new URL(f,ordner),'utf8'),a=t.indexOf('  // Nur die verlangten Spalten, wie PostgREST'),b=t.indexOf('  window.supabase=');assert.ok(a>0&&b>a,f);assert.match(t.slice(b),/^ {2}window\.supabase=\{createClient:(\(\)|url)=>mitSpalten\(/,f);return t.slice(a,b)};

test('Alle Nachbauten tragen dieselbe Fassung, und jeder Client geht hindurch',()=>{
  assert.ok(dateien.length>=10);const [erste,...andere]=dateien.map(block);for(const [i,x] of andere.entries())assert.equal(x,erste,dateien[i+1]);
});
test('Spalten, Umbenennungen, Pfade in JSON und verschachtelte Zeilen',()=>{
  const nur=new Function(block(dateien[0])+'return nurSpalten')(),r={id:1,name:'A',state:{bild:{file_id:'f'},stand:2},projekt:{number:'1'},geheim:true};
  assert.deepEqual(nur([r],'id, name'),[{id:1,name:'A'}],'was nicht verlangt ist, fehlt');
  assert.deepEqual(nur(r,'id,bild:state->bild->>file_id,stand:state->stand,state->stand'),{id:1,bild:'f',stand:2});
  assert.deepEqual(nur(r,'id,projekt:office_projects!inner(number,name)'),{id:1,projekt:{number:'1'}});
  assert.deepEqual(nur(r,'*'),r);assert.equal(nur(null,'id'),null);assert.deepEqual(nur(r,null),r);assert.deepEqual(nur([],'id'),[]);
  assert.deepEqual(nur([{gruppen:['x']}],'gruppen:state->gruppen'),[{gruppen:['x']}],'ein Nachbau, der schon selbst umbenennt');
});
test('Der Client: was nach insert oder select kommt, ist beschnitten; Fehler gehen durch',async()=>{
  const mit=new Function(block(dateien[0])+'return mitSpalten')(),q=antwort=>{const b={select:()=>b,eq:()=>b,insert:()=>b,then:(ok,nein)=>Promise.resolve(antwort).then(ok,nein)};return b};
  const c=mit({auth:'bleibt',from:t=>q(t==='kaputt'?{data:null,error:{message:'x'}}:{data:[{id:1,b:2}],error:null})});assert.equal(c.auth,'bleibt');
  assert.deepEqual(await c.from('t').select('id').eq('b',2),{data:[{id:1}],error:null});assert.deepEqual(await c.from('t').insert({}).select('b'),{data:[{b:2}],error:null});assert.deepEqual(await c.from('t').select(),{data:[{id:1,b:2}],error:null});
  assert.deepEqual(await c.from('kaputt').select('id'),{data:null,error:{message:'x'}});
});
