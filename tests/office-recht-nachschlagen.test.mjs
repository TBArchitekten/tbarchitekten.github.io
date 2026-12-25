// Die Spezialisten (Terminplan, Kosten, Listen) schlagen das Recht nach, statt es aus dem Gedächtnis zu sagen (25.12.2026). Das Modell ist nachgestellt, die
// Vorschriften liegen im Speicher (Auszug des amtlichen Wortlauts, tests/browser/fixtures/vorschriften.json); erfundenes Projekt, kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {GRENZE,RECHT_REGEL,RECHT_REGEL_EN,RECHT_WERKZEUG,mitRecht,nachschlagenFuer} from '../supabase/functions/_office/recht-nachschlagen.mjs';
const require=createRequire(import.meta.url),K=require('../supabase/functions/_office/vorschriften-kern.js'),L=require('../supabase/functions/_office/vorschriften-laender.js'),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const GESETZE=JSON.parse(lies('tests/browser/fixtures/vorschriften.json')).vorschriften,P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DB={office_vorschriften:GESETZE.map(({teile,...v})=>({...v,teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z'})),office_vorschrift_teile:GESETZE.flatMap(v=>v.teile.map(t=>({...t,vorschrift_id:v.id,gilt_ab:null,gilt_bis:null}))),office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'}}]};
function fake({kaputt=false,gelesen=[]}={}){
  const from=t=>{const f=[];let ein=false,n=null;const q={select:()=>q,eq(k,v){f.push(r=>String(r[k])===String(v));return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},in(k,v){f.push(r=>v.includes(r[k]));return q},order:()=>q,limit(x){n=x;return q},maybeSingle(){ein=true;return q},
    then(ok,nein){gelesen.push(t);if(kaputt)return Promise.resolve({data:null,error:{message:'weg'}}).then(ok,nein);let l=(DB[t]||[]).filter(r=>f.every(x=>x(r)));if(n)l=l.slice(0,n);return Promise.resolve({data:ein?l[0]??null:l,error:null}).then(ok,nein)}};return q};
  return {from,rpc:async()=>({data:[],error:null})};
}
const nach=x=>nachschlagenFuer(fake(x),{K,L,heute:'2026-12-28',projekt:{id:P,name:'2701 · Haus am Hang'}});
const ruf=(name,args,nr)=>({type:'function_call',name,call_id:'c'+nr,arguments:JSON.stringify(args)}),text=t=>({type:'message',content:[{type:'output_text',text:t}]});
// Ein Modell, das je Runde eine vorbereitete Antwort gibt
function modell(runden){const anfragen=[];return {anfragen,sende:async(body,runde)=>{anfragen.push(JSON.parse(JSON.stringify(body)));return {status:'completed',output:typeof runden[runde-1]==='function'?runden[runde-1]():runden[runde-1]}}}}
const BODY={model:'modell-x',store:false,instructions:RECHT_REGEL,input:[{role:'user',content:[{type:'input_text',text:'Wie breit ist der Laubengang?'}]}],tools:[{type:'web_search'}]};

test('Fragen, nachschlagen, antworten: Das Modell bekommt die geprüften Sätze mit Fundstelle für Land und Projekt; Überlegung und Aufruf gehen unverändert weiter',async()=>{
  const m=modell([[{type:'reasoning',id:'r1',encrypted_content:'xyz'},ruf('vorschriften',{frage:'Laubengang'},1)],[text('fertig')]]),r=await mitRecht({body:BODY,sende:m.sende,nachschlagen:nach()});
  assert.equal(r.output[0].content[0].text,'fertig');assert.equal(m.anfragen.length,2);assert.deepEqual(m.anfragen[0].tools.map(t=>t.name||t.type),['web_search','vorschriften']);assert.deepEqual(m.anfragen[0].include,['reasoning.encrypted_content']);assert.equal(m.anfragen[0].tool_choice,undefined);assert.equal(BODY.input.length,1,'die Vorlage bleibt, wie sie war');
  const [frage,denken,aufruf,ergebnis]=m.anfragen[1].input;assert.equal(frage.role,'user');assert.equal(denken.encrypted_content,'xyz');assert.equal(aufruf.name,'vorschriften');assert.equal(ergebnis.call_id,'c1');
  const e=JSON.parse(ergebnis.output);assert.equal(e.projekt,'2701 · Haus am Hang');assert.equal(e.land,'Bayern');assert.ok(e.themen[0].regeln.some(x=>x.stelle==='Art. 34 Abs. 5 BayBO'&&x.ab==='01.01.2027'));
});

test('Mehrere Fragen in einer Runde; dieselbe wird nur einmal gelesen; ein fremdes Werkzeug bekommt keine Antwort',async()=>{
  const gelesen=[],n=nach({gelesen}),m=modell([[ruf('vorschriften',{frage:'Art. 34 Abs. 5 BayBO'},1),ruf('vorschriften',{frage:'  Art. 34 Abs. 5  BayBO '},2),ruf('rechnen',{},3)],[text('gut')]]);await mitRecht({body:BODY,sende:m.sende,nachschlagen:n});
  const out=m.anfragen[1].input.filter(x=>x.type==='function_call_output');assert.equal(out.length,3);assert.equal(out[0].output,out[1].output);assert.match(JSON.parse(out[0].output).wortlaut[0].wortlaut,/^\(5\) Für Wände und Brüstungen/);assert.equal(JSON.parse(out[2].output).status,'unbekanntes_werkzeug');
  assert.equal(gelesen.filter(t=>t==='office_vorschriften').length,1);
});

test('Nach drei Nachfragen oder wenn die Zeit knapp wird, muss das Modell antworten',async()=>{
  const immer=()=>[ruf('vorschriften',{frage:'Treppe'},1)],m=modell([immer,immer,immer,()=>[text('jetzt')]]);await mitRecht({body:BODY,sende:m.sende,nachschlagen:nach()});assert.equal(m.anfragen.length,GRENZE.runden+1);assert.deepEqual(m.anfragen.map(a=>a.tool_choice),[undefined,undefined,undefined,'none']);
  let uhr=120000;const k=modell([()=>{uhr=20000;return [ruf('vorschriften',{frage:'Treppe'},1)]},[text('kurz')]]);const r=await mitRecht({body:{...BODY,tools:undefined},sende:k.sende,nachschlagen:nach(),rest:()=>uhr});assert.equal(r.output[0].content[0].text,'kurz');assert.equal(k.anfragen[1].tool_choice,'none');assert.deepEqual(k.anfragen[0].tools.map(t=>t.name),['vorschriften']);
});

test('Fällt die Datenbank aus oder fehlt die Frage, sagt das Ergebnis es, und nichts bricht ab',async()=>{
  const warn=console.error;console.error=()=>{};try{const a=JSON.parse(await nach({kaputt:true})('Treppe'));assert.equal(a.status,'nicht_verfuegbar');assert.match(a.hinweis,/nichts aus dem Gedächtnis/)}finally{console.error=warn}
  assert.equal(JSON.parse(await nach()(undefined)).status,'frage_fehlt');assert.ok((await nach()('Baugenehmigung Fristen')).length<=GRENZE.antwort+80);
});

test('Terminplan, Kosten und Listen haben das Werkzeug und die Regel; ausgelesen wird ohne',()=>{
  for(const f of ['office-terminplan-ai','office-kosten-ai','office-dokumente-ai']){
    const t=lies('supabase/functions/'+f+'/index.ts');for(const x of ['themen','verweis','laender','kern','werte','pruefen'])assert.match(t,new RegExp('import "\\.\\./_office/vorschriften-'+x+'\\.js";'),f);assert.ok(t.indexOf('vorschriften-kern.js')<t.indexOf('recht-nachschlagen.mjs'),f);assert.match(t,/nachschlagenFuer\(sb,\{projekt:/,'mit der Sitzung der Person');
  }
  assert.match(lies('supabase/functions/office-dokumente-ai/index.ts'),/const recht=\["gespraech","frage","text"\]\.includes\(aufgabe\);/);assert.match(lies('supabase/functions/office-terminplan-ai/planer-core.mjs'),/RECHT_REGEL_EN/);
  assert.equal(RECHT_WERKZEUG.parameters.additionalProperties,false);assert.deepEqual(RECHT_WERKZEUG.parameters.required,Object.keys(RECHT_WERKZEUG.parameters.properties));for(const r of [RECHT_REGEL,RECHT_REGEL_EN])assert.match(r,/Art\. 68 Abs\. 2 BayBO/);
});
