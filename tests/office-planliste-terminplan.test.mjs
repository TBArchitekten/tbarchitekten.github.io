// Planliste und Terminplan (Gari, 21.12.2026): das Kürzel der Plannummer aus der Projektnummer, die Ausgaben mit dem Datum
// ihrer Abgabe im Terminplan; mit der ersten Planliste entstehen die Ausgaben aus dem Terminplan. Daten erfunden: ein Plan
// wie aus einer älteren Fassung des Musters LPH 3 (IDs «t-source-…», eigene Meilensteine dazwischen) und einer aus dem
// Muster LPH 5 (gleiche IDs, ohne M06A).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const K=require('../projektdokumente-kern.js'),X=require('../projektdokumente-export.js'),V=require('../projektdokumente-vorlagen.js');

const LPH3=[
  ['t-source-0002','M00 · Projektauftakt mit Auftraggeber','2026-07-27'],
  ['t-source-0008','Planpaket · Arbeitsstand 01 an Bauherren versandt','2026-08-13'],
  ['t-source-0010','Anmerkungen Bauherren zum Arbeitsstand 01 eingegangen','2026-09-07'],
  ['t-source-0013','Planpaket · Vorabzug 02 an Bauherren vorlegen','2026-10-02'],
  ['x7','Bemusterungsunterlagen an Bauherren übergeben','2026-12-07'],
  ['t-source-0012','M01 · Vorläufige Planungsgrundlagen an TWP/HLS übermittelt','2027-07-23'],
  ['t-source-0026','M04 · Entscheidungspunkte an Auftraggeber bereitstellen','2027-09-08'],
  ['x9','Integrierter Planstand 02 an Bauherren übergeben','2027-09-30'],
  ['t-source-0031','M06 · Abstimmung Entwurfsstand LPH 3 mit Auftraggeber abgeschlossen','2027-10-07'],
  ['t-source-0036','M07 · abgestimmte Beiträge der beauftragten Fachplaner bereitgestellt','2027-10-14'],
  ['t-source-0039','M08 · Kostenbesprechung · Kostenberechnung mit Kostenschätzung vergleichen','2027-10-27'],
  ['t-source-0048','M09 · Interne Abgabe und Abschlussprüfung LPH 3','2027-11-02'],
  ['t-source-0050','M10 · Abschlussbesprechung · Ergebnisse LPH 3 übergeben und erläutern','2027-11-04']
].map(([id,name,datum])=>({id,name,datum,phase:'LPH3'}));
const LPH5=[
  ['m01','M01 · Planungsgrundlagen und Planläufe für LPH 5 geklärt','2026-09-10'],
  ['m10','M02 · Arbeitsstand 01 an Fachplaner übergeben','2026-10-08'],
  ['m80','Beauftragung Rohbau durch den Bauherrn','2026-12-18'],
  ['m30','M04 · Planlauf 01 abgeschlossen und Schnittstellen geklärt','2027-02-05'],
  ['m40','M05 · Architekturarbeitsstand 02 mit Detailplänen prüffähig','2027-02-26'],
  ['m50','M06 · Abgestimmte Pflicht-Fachbeiträge vollständig','2027-03-03'],
  ['m60','M07 · Koordinierte Ausführungsplanung zur Ausgabe bereit','2027-03-30']
].map(([id,name,datum])=>({id,name,datum,phase:'LPH5'})).concat([{id:'m602',name:'Übergabe an die Bauherrschaft',datum:'2028-06-26',phase:'LPH8'}]);

test('die Abgaben im Kern sind die der Aufgabenbibliotheken (Rolle «Ausgabe»)',()=>{
  for(const [ph,f] of [['LPH2','app/data/muster-planner-lph2-v0.1.json'],['LPH3','app/data/muster-planner-lph3-v0.3.json'],['LPH5','app/data/muster-planner-lph5-v0.1.json']]){
    const b=JSON.parse(fs.readFileSync(f,'utf8'));
    const soll=b.buckets.filter(x=>x.kind==='Abgabe').map(x=>{const r=(x.scheduleReferences||[]).find(y=>y&&y.role==='Ausgabe');
      return r&&{code:x.id,titel:x.title,an:x.recipient||'',psp:r.psp,task:r.taskId,name:r.name}}).filter(Boolean);
    assert.equal(soll.length,ph==='LPH2'?4:7,ph);
    assert.deepEqual(K.ABGABEN[ph].map(a=>({...a})),soll,ph);
  }
});

test('der Vorgang einer Abgabe im Terminplan: gleiche ID, gleiche Nummer, gleicher Code, gleiche Wörter',()=>{
  K.setzeTerminplan(LPH3.concat(LPH5));
  const r=c=>K.ABGABEN.LPH3.find(a=>a.code===c),q=c=>K.ABGABEN.LPH5.find(a=>a.code===c);
  assert.equal(K.findeAufgabe(q('A2'),'LPH5').id,'m10','gleiche ID');
  assert.equal(K.findeAufgabe(r('A2'),'LPH3').id,'t-source-0008','t008 und t-source-0008');
  assert.equal(K.findeAufgabe(r('A3'),'LPH3').id,'t-source-0026');
  assert.equal(K.findeAufgabe(r('A5'),'LPH3').id,'x7','Bemusterungsunterlagen: andere ID, gleiche Wörter (Auftraggeber = Bauherren)');
  assert.equal(K.findeAufgabe(r('A6'),'LPH3').datum,'2027-10-27','M08 über den Code');
  assert.equal(K.findeAufgabe(q('A5'),'LPH5'),null,'M06A fehlt im Plan: kein Ersatz durch M06');
  assert.equal(K.findeAufgabe(q('A7'),'LPH5'),null);
  assert.equal(K.findeAufgabe(r('A2'),'LPH5'),null,'nur in der eigenen Phase');
});

test('Datum einer Ausgabe: eingetragen, sonst aus dem Terminplan (Vorgang, Code oder PSP-Nummer)',()=>{
  K.setzeTerminplan(LPH3.concat(LPH5));K.setzeTermine({});K.setzePlanschluessel({lph:'3'});
  assert.deepEqual(K.ausgabeTermin({datum:'2026-08-14',meilenstein:'01.03'}),{datum:'2026-08-14',quelle:'datum',name:'',abgeschlossen:false},'das eingetragene gilt');
  assert.equal(K.ausgabeTermin({termin:'x9'}).datum,'2027-09-30');
  // die Zeilen der Bürovorlage: «M01 · 01.07», «01.03», «01.08», «04.04», «M04 · 03.04», «L3.KLA.2-05», «M08 · 06.03», «M10 · 09.02»
  assert.deepEqual(V.ausgaben.map(z=>K.ausgabeDatum(z)),['2027-07-23','2026-08-13','2026-10-02','2026-12-07','2027-09-08','','2027-10-27','2027-11-04']);
  assert.equal(K.ausgabeTermin(V.ausgaben[1]).name,'Planpaket · Arbeitsstand 01 an Bauherren versandt');
  assert.equal(K.ausgabeDatum({meilenstein:'M02 · 01.05'},'LPH5'),'2026-10-08','LPH 5 über den Code');
  K.setzePlanschluessel({});
});

test('ausgegeben nur mit eingetragenem Datum; ein vorbeigegangenes Datum aus dem Terminplan ist überfällig; der Export zeigt das Datum',()=>{
  K.setzeTerminplan(LPH3);K.setzePlanschluessel({lph:'3'});
  const z=V.ausgaben.map((d,i)=>({id:'a'+i,nr:i+1,daten:{...d}}));
  const heute='2026-12-21',text=()=>K.zusammenfassung('ausgaben',K.zaehle('ausgaben',z,heute));
  assert.equal(text(),'8 Ausgaben · 0 ausgegeben · 3 überfällig · 5 geplant','ein Versandnachweis entsteht nie aus dem Terminplan');
  assert.deepEqual(['ueberfaellig','geplant','ausgegeben'].map(f=>K.passt('ausgaben',z[1].daten,f,heute)),[true,false,false]);
  assert.deepEqual(['ueberfaellig','geplant','ausgegeben'].map(f=>K.passt('ausgaben',z[0].daten,f,heute)),[false,true,false]);
  z[1].daten.datum='2026-08-14';
  assert.equal(text(),'8 Ausgaben · 1 ausgegeben · 2 überfällig · 5 geplant');
  assert.deepEqual(['ueberfaellig','geplant','ausgegeben'].map(f=>K.passt('ausgaben',z[1].daten,f,heute)),[false,false,true]);
  assert.ok(K.istAusgegeben(z[1].daten,heute)&&!K.istAusgegeben({datum:'2027-01-08'},heute),'ein eingetragenes späteres Datum ist geplant');
  assert.equal(K.faelligAm('ausgaben',z[2].daten),'2026-10-02');
  z[1].daten.datum='';
  // Im Terminplan abgeschlossen (Status oder Ist-Ende, von einer Person eingetragen): ausgegeben, mit dem Ist-Ende.
  K.setzeTerminplan(LPH3.map(a=>a.id==='x7'?{...a,abgeschlossen:true}:a.id==='t-source-0008'?{...a,ist:'2026-08-12'}:a));
  assert.equal(text(),'8 Ausgaben · 2 ausgegeben · 1 überfällig · 5 geplant');
  assert.deepEqual(K.ausgabeTermin(z[1].daten),{datum:'2026-08-12',quelle:'terminplan',name:'Planpaket · Arbeitsstand 01 an Bauherren versandt',abgeschlossen:true});
  assert.equal(K.faelligAm('ausgaben',z[3].daten),'','abgeschlossen ist nicht fällig');
  K.setzeTerminplan(LPH3);
  const plaene=V.planliste.slice(0,2).map((d,i)=>({id:'p'+i,nr:i+1,daten:{...d,a2:'A'}}));
  const bl=X.listenBlatt(K,'planliste',plaene,{heute:'2026-12-21',ausgaben:z});
  assert.deepEqual(bl.ueberKopf[4].slice(1,3).map(x=>x[1]),[{datum:K.excelTag('2027-07-23')},{datum:K.excelTag('2026-08-13')}]);
  K.setzePlanschluessel({});
});

test('neue Ausgaben aus dem Terminplan: Bürovorlage (LPH 3) oder Bibliothek (LPH 5), dazu weitere Ausgaben, nach Datum',()=>{
  K.setzeTerminplan(LPH3.concat(LPH5));
  const l3=K.ausgabenAusTerminplan('LPH3',V.ausgaben);
  assert.deepEqual(l3.map(z=>[z.anlass,z.termin]),[
    ['Planpaket Arbeitsstand 01 an den Auftraggeber','t-source-0008'],['Planpaket Vorabzug 02 an den Auftraggeber','t-source-0013'],
    ['Bemusterungsunterlagen','x7'],['Planungsgrundlagen an die Fachplaner (vorläufig)','t-source-0012'],['Entscheidungsvorlage','t-source-0026'],
    ['Integrierter Planstand 02 an Bauherren übergeben','x9'],['Kostenberechnung','t-source-0039'],['Entwurfsdokumentation LPH 3','t-source-0050'],
    ['Maßgeblicher Planstand für die Endbeiträge der Fachplaner','']]);
  assert.ok(l3.every(z=>z.datum===''),'das Datum folgt dem Terminplan');
  assert.equal(l3[0].formate,'PDF','die Bürovorlage bleibt');
  assert.equal(l3[5].empfaenger,'Bauherren');
  const l5=K.ausgabenAusTerminplan('LPH5');
  assert.deepEqual(l5.map(z=>[z.meilenstein,z.termin,z.anlass]),[
    ['M01 · 00.05','m01','Planungsgrundlagen und Planläufe für LPH 5 geklärt'],['M02 · 01.05','m10','Arbeitsstand 01 an Fachplaner übergeben'],
    ['M04 · 03.04','m30','Planlauf 01 abgeschlossen und Schnittstellen geklärt'],['M05 · 04.06','m40','Architekturarbeitsstand 02 mit Detailplänen prüffähig'],
    ['M07 · 06.07','m60','Koordinierte Ausführungsplanung zur Ausgabe bereit'],
    ['M06A · 06.01','','Planlauf 02 und Prüfung durch den Auftraggeber'],['M08 · 07.02','','Fortschreibung während Vergabe und Ausführung']]);
  assert.equal(K.ausgabenAusTerminplan('LPH4').length,0);
});

test('Meilensteine, mit denen Pläne das Büro verlassen',()=>{
  for(const n of ['Integrierter Planstand 02 an Bauherren übergeben','Planpaket · Vorabzug 02 an Bauherren vorlegen','M02 · Arbeitsstand 01 an Fachplaner übergeben',
    'Bauantrag an die Genehmigungsbehörde übergeben'])assert.equal(K.istAusgabeName(n),true,n);
  for(const n of ['M09 · Interne Abgabe und Abschlussprüfung LPH 3','Anmerkungen Bauherren zum Arbeitsstand 01 eingegangen','M06 · Abstimmung Entwurfsstand LPH 3 mit Auftraggeber abgeschlossen',
    'M07 · abgestimmte Beiträge der beauftragten Fachplaner bereitgestellt','Beauftragung Rohbau durch den Bauherrn','Übergabe an die Bauherrschaft'])assert.equal(K.istAusgabeName(n),false,n);
});

test('dieselbe ID genügt nicht: heißt der Vorgang anders, zählt der Name (23.12.2026)',()=>{
  // Ein gewachsener Terminplan: m30 ist jetzt der zweite Planlauf, der erste hat eine andere ID; m40 heißt nur etwas anders.
  const p=[['m30','M05 · Planlauf 02 abgeschlossen','2027-05-05'],['m31','M04 · Planlauf 01 abgeschlossen und Schnittstellen geklärt','2027-02-05'],
    ['m10','Beauftragung Rohbau durch den Bauherrn','2026-12-18'],['m40','Architekturarbeitsstand 02 mit Detailplänen','2027-02-26'],['t008','Kellerdecke','2027-07-01']].map(([id,name,datum])=>({id,name,datum,phase:'LPH5'}));
  K.setzeTerminplan(p);const q=c=>K.ABGABEN.LPH5.find(a=>a.code===c);
  assert.equal(K.findeAufgabe(q('A3'),'LPH5').id,'m31','derselbe Code, nicht dieselbe ID');
  assert.equal(K.findeAufgabe(q('A2'),'LPH5'),null,'M02 gibt es nicht: lieber kein Datum als das eines fremden Vorgangs');
  assert.equal(K.findeAufgabe(q('A4'),'LPH5').id,'m40','gleiche ID und ähnlicher Name');
  assert.equal(K.findeAufgabe({task:'t008',name:'Planpaket · Arbeitsstand 01 an Auftraggeber versandt'},'LPH5'),null);
  assert.equal(K.findeAufgabe({task:'m10'},'LPH5').id,'m10','ohne Namen gilt die ID');
});
