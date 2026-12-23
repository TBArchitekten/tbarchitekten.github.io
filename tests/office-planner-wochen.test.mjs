// Woche für Woche (23.12.2026; Gari: «en mi primera semana del LPH3 tengo que hacer estos Aufgaben»): Aufteilung auf Wochen für das Muster und für
// ein Projekt, und der Abschnitt in den Anleitungen. Erfundene Karten; dazu die echten Muster des Büros.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {wochenAbschnitt,vergabeSeite,kette} from '../scripts/wochen-anleitung.mjs';
const require=createRequire(import.meta.url),K=require('../planner-wochen-kern.js'),W=require('../wochen-kern.js'),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bib=n=>JSON.parse(read('app/data/muster-planner-'+n+'.json')),MUSTER=['lph2-v0.1','lph3-v0.3','lph5-v0.1'];

test('Eine Karte beginnt, läuft und wird fertig; wer in einer Woche beides tut, steht nur unter «fertig»',()=>{
  const k=[{id:'a',titel:'A',start:'2027-01-05',ende:'2027-01-20'},{id:'b',titel:'B',start:'2027-01-12',ende:'2027-01-14'},{id:'c',titel:'C',start:'',ende:'2027-01-13'},{id:'d',titel:'D',start:'2027-01-18',ende:''}];
  const w=K.aufteilen(k,{abgaben:[{am:'2027-01-13',name:'Paket'},{am:'2027-01-12',name:'Wahl',art:'entscheidung'}]});
  assert.deepEqual(w.map(x=>[x.nr,x.montag,x.kw,x.fertig.map(y=>y.id).join(''),x.beginnen.map(y=>y.id).join(''),x.laufen.map(y=>y.id).join('')]),[[1,'2027-01-04',1,'','a',''],[2,'2027-01-11',2,'cb','','a'],[3,'2027-01-18',3,'a','d','']]);
  assert.equal(w[0].fuehrtZu.name,'Paket','eine Entscheidung ist kein Ziel der Woche');assert.deepEqual(w[1].abgaben.map(a=>a.name),['Wahl','Paket']);assert.equal(w[2].fuehrtZu,null);
  assert.deepEqual(w.map(K.kurz),['1 beginnt','2 fertig','1 fertig · 1 beginnt']);assert.deepEqual(K.aufteilen([]),[]);
  // Falsch eingetragen (Beginn nach dem Ende): es zählt, wann sie fertig sein muss.
  assert.deepEqual(K.aufteilen([{id:'x',start:'2027-02-10',ende:'2027-02-01'}]).map(x=>x.fertig.length),[1]);
});

test('Ruhige Wochen stehen zusammen, über den Jahreswechsel hinweg mit richtiger Kalenderwoche',()=>{
  const w=K.zusammen(K.aufteilen([{id:'a',titel:'A',start:'2026-12-14',ende:'2027-01-15'}]));
  assert.deepEqual(w.map(x=>[K.wocheText(x),K.kwText(x),K.kurz(x)]),[['Woche 1','KW 51','1 beginnt'],['Woche 2 bis 4','KW 52 bis 1','1 läuft weiter'],['Woche 5','KW 2','1 fertig']]);assert.equal(w[1].freitag,'2027-01-08');
});

test('Das Projekt: Liegengebliebenes zuerst, Erledigtes dieser Woche bleibt stehen, früheres nur als Zahl',()=>{
  const t=(id,start_date,due_date,completed_at=null)=>({id,title:id,start_date,due_date,completed_at});
  const r=K.ausPlanner([t('alt','2027-01-04','2027-01-08'),t('altfertig','2027-01-04','2027-01-08','x'),t('jetzt','2027-01-11','2027-01-15','x'),t('laeuft','2027-01-04','2027-01-29'),t('offen','2027-01-04',null),t('ohne',null,null),t('ohnefertig',null,null,'x')],{heute:'2027-01-13'});
  assert.deepEqual(r.ueberfaellig.map(x=>x.id),['alt']);assert.deepEqual(r.ohne.map(x=>x.id),['ohne']);assert.equal(r.fertigVorher,2);
  assert.equal(r.wochen[0].montag,'2027-01-11','die Wochen beginnen heute');assert.deepEqual([r.wochen[0].fertig,r.wochen[0].beginnen,r.wochen[0].laufen].map(l=>l.map(x=>x.id)),[['jetzt'],['offen'],['laeuft']]);
  assert.deepEqual(K.ausPlanner([],{heute:'2027-01-13'}),{ueberfaellig:[],wochen:[],ohne:[],fertigVorher:0});
});

test('Die Muster des Büros: Jede Karte wird genau einmal fertig, beginnt höchstens einmal und passt zu ihren Tagen',()=>{
  for(const n of MUSTER){
    const {karten,abgaben}=K.ausMuster(bib(n)),w=K.aufteilen(karten,{abgaben}),zahl=k=>w.filter(x=>x.fertig.includes(k)).length;
    assert.ok(karten.length>=30&&abgaben.length>=4,n);
    const je=art=>{const m=new Map();for(const x of w)for(const k of x[art])m.set(k.id,(m.get(k.id)||0)+1);return m};
    const f=je('fertig'),b=je('beginnen');for(const k of karten){assert.equal(f.get(k.id),1,n+' '+k.id);assert.ok((b.get(k.id)||0)<=1);if(k.start&&W.montag(k.start)!==W.montag(k.ende))assert.equal(b.get(k.id),1,n+' '+k.id+' beginnt')}
    for(const x of w)for(const k of x.fertig)assert.ok(k.ende>=x.montag&&k.ende<=W.plus(x.montag,6));
    assert.deepEqual(w.flatMap(x=>x.abgaben.map(a=>a.id)),[...abgaben].sort((a,b)=>a.am.localeCompare(b.am)).map(a=>a.id),'jede Abgabe steht in ihrer Woche');
    assert.ok(karten.some(k=>k.rolle==='leitung')&&karten.some(k=>k.rolle==='mitarbeit'));
  }
});

test('Die Anleitungen: Der Abschnitt entspricht dem Muster, und jeder Verweis trifft eine Karte',()=>{
  for(const [n,datei,phase] of [['lph2-v0.1','planner-lph2-hilfe.html','LPH 1 und 2'],['lph3-v0.3','planner-lph3-hilfe.html','LPH 3'],['lph5-v0.1','planner-lph5-hilfe.html','LPH 5']]){
    const s=read(datei),a=wochenAbschnitt(bib(n),phase);assert.ok(s.includes(a),datei+' neu bauen');assert.ok(s.includes('href="#wochen"'),datei+': im Menü');
    for(const m of a.matchAll(/href="#([^"]+)"/g))assert.ok(s.includes('id="'+m[1]+'"'),datei+' #'+m[1]);
  }
  const v=read('vergabe-hilfe.html');assert.equal(vergabeSeite(v),v,'node scripts/wochen-anleitung.mjs');
  for(const m of v.slice(v.indexOf('id="wochen"'),v.indexOf('<!-- /WOCHEN -->')).matchAll(/href="#([^"]+)"/g))assert.ok(v.includes('id="'+m[1]+'"'),'#'+m[1]);
});

test('Eine Vergabe auf Wochen: Schritt nach Schritt, vom LV bis zum Auftrag, je größer desto länger',()=>{
  const k=kette('M');assert.deepEqual([k[0].id,k.at(-1).id],['lv','auftrag']);for(let i=1;i<k.length;i++)assert.ok(k[i].ende>=k[i-1].ende&&k[i].start>=k[i-1].start,k[i].id);
  for(const x of k)assert.ok(![0,6].includes(new Date(x.ende+'T12:00:00Z').getUTCDay()),'kein Schritt endet am Wochenende');
  const dauer=u=>K.aufteilen(kette(u)).length;assert.deepEqual(['S','M','L','XL'].map(dauer),['S','M','L','XL'].map(dauer).sort((a,b)=>a-b));assert.equal(dauer('M'),9);
});
