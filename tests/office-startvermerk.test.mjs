// Der Projektstartvermerk schreibt sich mit (23.12.2026): aus dem Projektbeginn, dem Projektauftakt und den Unterlagen. Geprüft wird der
// Kern (welche Angabe in welches Feld kommt, was mit Eingetragenem geschieht), die Antwort der KI und die Datenbank. Erfundene Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as AI from '../supabase/functions/office-besprechung-ai/core.mjs';
const require=createRequire(import.meta.url),V=require('../startvermerk-kern.js'),T=require('../projektdokumente-texte.js'),read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const CTX={projekt:{number:'T-01',name:'Haus am Hang'},leitung:'Anna Beispiel',heute:'2027-01-11',termine:{M00:'2027-01-11'}},alsZeilen=l=>l.map((daten,i)=>({id:'z'+(i+1),nr:i+1,daten})),frisch=(o={})=>V.auftrag({ctx:CTX,...o}).anlegen;
const finde=(l,block,x)=>l.map(z=>z.daten||z).find(d=>d.block===block&&(!x||[d.code,d.kuerzel,d.thema].includes(x)));
const BEISPIEL={wert:'Beispiel vom 12.10.2026',ja:'ja',lph:'3–5',fundstelle:'«Bericht.pdf», S. 2'};

test('Felder: Kern und KI nennen dieselben; jedes findet seine Zeile in der Bürovorlage und schreibt nur in ihre Spalten',()=>{
  assert.deepEqual(Object.keys(V.FELDER).sort(),Object.keys(AI.VERMERK).sort());const vorlage=alsZeilen(T.vorlage(V.ART,CTX));
  for(const [feld,f] of Object.entries(V.FELDER)){
    const z=V.ziel({feld,...BEISPIEL}),spalten=T.spalten(V.ART,f.block).map(x=>x.key);assert.ok(z,feld);for(const k of Object.keys(z.werte))assert.ok(spalten.includes(k),feld+' schreibt in '+k);
    const v=V.vergleich(vorlage,[z]);assert.equal(v.length,1,feld);if(f.block!=='besondere'&&f.block!=='weitere')assert.ok(v[0].zeile,feld+' hat eine Zeile in der Vorlage');assert.ok(V.REIHENFOLGE.includes(v[0].gruppe),feld);assert.ok(V.satz({feld,...BEISPIEL}).startsWith(f.name),feld);
  }
  assert.equal(V.ziel({feld:'erfunden',wert:'x'}),null);assert.equal(V.ziel({feld:'1.5',wert:' ',ja:''}),null);
  for(const wert of ['Honorar 40.000 €','Stundensätze nach Anlage','Vergütung pauschal'])assert.equal(V.ziel({feld:'weitere',wert,ja:'ja'}),null,'keine Honorare: '+wert);
});
test('Anlegen: die Bürovorlage, gefüllt mit dem, was schon feststeht; neue Zeilen stehen an ihrem Platz',()=>{
  const leer=T.vorlage(V.ART,CTX),l=frisch({eintraege:[{feld:'1.5',...BEISPIEL},{feld:'1.4',wert:'beauftragt der Auftraggeber bis Februar',ja:'nein'},{feld:'leistung:e',wert:'',ja:'ja'},{feld:'leistung:g',wert:'',ja:'nein'},{feld:'weitere',wert:'Bemusterung',ja:'ja'},{feld:'weitere',wert:'Möblierungsplanung',ja:'ja'},{feld:'ausschluesse',wert:'Freianlagen',ja:''},{feld:'fp:HLS',wert:'Technik Beispiel',ja:'ja',lph:'3–5'},{feld:'P-MUS',wert:'',ja:'ja'},{feld:'rolle:kosten',wert:'Ben Beispiel',ja:''}]});
  const b=finde(l,'grundlagen','1.5');assert.deepEqual([b.stand,b.bestaetigt],['Beispiel vom 12.10.2026 («Bericht.pdf», S. 2)','ja']);const c=finde(l,'grundlagen','1.4');assert.deepEqual([c.offen,c.stand,c.bestaetigt],['beauftragt der Auftraggeber bis Februar',undefined,undefined],'was fehlt, ist nicht bestätigt');
  assert.deepEqual([finde(l,'grundleistungen','e)').beauftragt,finde(l,'grundleistungen','g)').beauftragt,finde(l,'grundleistungen','a)').beauftragt],['ja','nein',undefined]);assert.equal(l.filter(d=>d.block==='weitere'&&/Bemusterung/.test(d.thema)).length,1,'die Bemusterung der Vorlage, nicht noch eine');assert.equal(l.find(d=>d.block==='weitere'&&/Bemusterung/.test(d.thema)).vereinbart,'ja');
  assert.equal(l.length,leer.length+1);const i=l.findIndex(d=>d.thema==='Möblierungsplanung');assert.deepEqual([l[i-1].block,l[i].block,l[i+1].block],['weitere','weitere','ausschluesse']);assert.deepEqual([finde(l,'ausschluesse').ausschluesse,finde(l,'fachplaner','HLS').buero,finde(l,'fachplaner','HLS').lph,finde(l,'parameter','P-MUS').festlegung,finde(l,'rollen','Kostenplanung').person],['Freianlagen','Technik Beispiel','3–5','ja','Ben Beispiel']);
  assert.deepEqual(frisch(),leer,'ohne Angaben die reine Vorlage');assert.equal(V.auftrag({zeilen:alsZeilen(l),eintraege:[{feld:'1.5',...BEISPIEL},{feld:'weitere',wert:'möblierungsplanung',ja:'ja'}]}),null,'ein zweites Mal ändert sich nichts');
});
test('Fortschreiben: Leeres wird gefüllt, Eingetragenes bleibt, außer jemand hakt es an; halb kommt nichts hinein',()=>{
  const l=alsZeilen(T.vorlage(V.ART,CTX)),r=(b,x)=>l.find(z=>finde([z],b,x));r('grundlagen','1.4').daten.stand='angefordert';r('grundlagen','1.6').daten.stand='Aufmaß vom 02.12.2026';const e=[{feld:'1.4',wert:'Plan vom 05.01.2027',ja:'ja'},{feld:'1.5',...BEISPIEL},{feld:'1.6',wert:'Aufmaß vom 02.12.2026, Bauakten',ja:'ja'}];
  const v=V.vorschau({zeilen:l,eintraege:e});assert.deepEqual(v.map(x=>[x.key,x.an,x.dort]),[['1.4',false,'angefordert'],['1.5',true,''],['1.6',true,'']],'führt das Neue das Eingetragene nur weiter, ist nichts zu entscheiden');assert.equal(v[1].fundstelle,'«Bericht.pdf», S. 2');assert.equal(v[1].text,'Baugrund: Beispiel vom 12.10.2026');
  const a=V.auftrag({zeilen:l,eintraege:e,...V.auswahl(v)});assert.deepEqual(a.zeilen.map(x=>x.zeile),[r('grundlagen','1.5').id,r('grundlagen','1.6').id]);assert.deepEqual(a.zeilen[1],{zeile:r('grundlagen','1.6').id,alt:{stand:'Aufmaß vom 02.12.2026',bestaetigt:''},daten:{stand:'Aufmaß vom 02.12.2026, Bauakten',bestaetigt:'ja'}});assert.deepEqual([a.neu,a.zahl],[[],2]);
  const mit=V.auftrag({zeilen:l,eintraege:e,...V.auswahl(V.vorschau({zeilen:l,eintraege:e,an:{'1.4':true,'1.5':false,'1.6':false}}))});assert.deepEqual(mit.zeilen,[{zeile:r('grundlagen','1.4').id,alt:{stand:'angefordert',bestaetigt:''},daten:{stand:'Plan vom 05.01.2027',bestaetigt:'ja'}}]);
  assert.equal(V.auftrag({zeilen:l,eintraege:[e[0]]}),null,'neben «angefordert» steht nie «bestätigt»');
});
test('Zwei Quellen: Die belegte gilt; was so nicht im Text stand, ist nicht angehakt und füllt nichts auf',()=>{
  const e=[{feld:'fp:HLS',wert:'Büro geraten',ja:'ja',lph:'1–8',ohne_beleg:true},{feld:'fp:HLS',wert:'Technik Beispiel',ja:'',lph:''},{feld:'1.8',wert:'liegt vor',ja:'ja',ohne_beleg:true}],z=V.zusammen(e);assert.deepEqual(z.map(x=>[x.feld,x.wert,x.ja,x.lph]),[['fp:HLS','Technik Beispiel','',''],['1.8','liegt vor','ja',undefined]]);
  assert.deepEqual(V.vorschau({eintraege:e}).map(x=>[x.key,x.an,!!x.ohneBeleg]),[['1.8',false,true],['fp:HLS',true,false]]);
});
test('Vom Projektbeginn: nur, was angegeben oder belegt ist',()=>{
  const a={auftraggeber:{wert:{name:'Familie Muster',art:'privat'},stand:'angegeben'},aufgabe:{wert:{massnahme:'neubau'},stand:'angegeben'},kostenvorgabe:{wert:{betrag:900000,basis:'brutto',umfang:'300_400'},stand:'angenommen'},fachplaner:{wert:{TWP:'beauftragt',HLS:'angefragt',BRS:'nicht'},stand:'angegeben'}},l=frisch({eintraege:V.ausAngaben(a)});
  assert.deepEqual([finde(l,'kopf').auftraggeber,finde(l,'parameter','P-AGT').festlegung,finde(l,'parameter','P-BES').festlegung,finde(l,'parameter','P-DIS').festlegung,finde(l,'grundlagen','1.2').stand],['Familie Muster','privat','Neubau','TWP, HLS',undefined]);assert.deepEqual([finde(l,'fachplaner','TWP').beauftragt,finde(l,'fachplaner','HLS').beauftragt,finde(l,'fachplaner','HLS').bemerkung,finde(l,'fachplaner','BRS').beauftragt],['ja',undefined,'angefragt',undefined]);assert.deepEqual(V.ausAngaben({}),[]);
});
test('Vom Projektauftakt: das Protokoll zu M00 mit Runde, Tagesordnung, nächsten Schritten und offenen Punkten',()=>{
  const erg=(status,text,x={})=>({erg:{status,text,...x}}),b={titel:'Projektauftakt',datum:'2027-01-11',zeit:'10:00',ort:'im Büro',mit:[{name:'Familie Muster',rolle:'auftraggeber'},{name:'Anna Beispiel',rolle:'team'},{name:'Auftraggeber',rolle:'auftraggeber'},{name:'Notar Beispiel',rolle:'gast'}],
    punkte:[{id:'s:auftakt:1',art:'projekt',titel:'Ziele',...erg('besprochen','Drei Schlafzimmer oben.')},{id:'s:auftakt:4',art:'projekt',titel:'Kosten',...erg('offen','Die Kostenvorgabe kommt.',{wer:'Familie Muster',bis:'2027-01-20'})},{id:'s:auftakt:5',art:'projekt',titel:'Termine'},{id:'h:1',art:'projekt',titel:'Zufahrt',...erg('besprochen','Über den Nachbarn.')}],
    neu:[{id:'n1',art:'aufgabe',titel:'Vermesser anfragen',text:'',wer:'Anna Beispiel',bis:'2027-01-15'},{id:'n2',art:'klaerung',titel:'Lage der Hausanschlüsse',text:'',wer:'Familie Muster',bis:''},{id:'n3',art:'festlegung',titel:'Pläne kommen als PDF',text:''}]};
  assert.ok(V.istAuftakt(b));assert.deepEqual(V.ausGespraech({...b,punkte:[{id:'k:1',titel:'x'}]}),[]);const ziele=V.ausGespraech(b,{ich:'Anna Beispiel'}),l=frisch({ziele}),m=finde(l,'m00');
  assert.deepEqual([m.datum_ort,m.teilnehmende,m.protokoll],['11.01.2027, 10:00 Uhr, im Büro','Auftraggeber: Familie Muster · Büro: Anna Beispiel · Weitere: Notar Beispiel','Anna Beispiel']);
  assert.equal(finde(l,'top','1').ergebnis,'Drei Schlafzimmer oben.');const vier=finde(l,'top','4');assert.match(vier.ergebnis,/^offen: Die Kostenvorgabe kommt\./);assert.deepEqual([vier.wer,vier.bis,finde(l,'top','5').ergebnis,finde(l,'top','9').ergebnis],['Familie Muster','20.01.2027',undefined,'– Vermesser anfragen (Anna Beispiel, bis 15.01.2027)']);
  assert.deepEqual(l.filter(d=>d.block==='top').slice(-2).map(d=>[d.thema,d.ergebnis]),[['Zufahrt','Über den Nachbarn.'],['Pläne kommen als PDF','festgelegt']]);assert.deepEqual(l.filter(d=>d.block==='offene').map(d=>[d.thema,d.verantwortlich,d.termin]),[['Kosten','Familie Muster','20.01.2027'],['Lage der Hausanschlüsse','Familie Muster',undefined]]);
  assert.equal(V.auftrag({zeilen:alsZeilen(l),ziele}),null,'zweimal festgehalten steht es einmal da');
  // Steht im Protokoll schon etwas anderes, entscheidet, wer festhält.
  const da=alsZeilen(l);da.find(z=>finde([z],'top','1')).daten.ergebnis='Vier Schlafzimmer.';const v=V.vorschau({zeilen:da,ziele});assert.deepEqual(v.map(x=>[x.key,x.an,x.dort]),[['top:1',false,'Vier Schlafzimmer.']]);assert.equal(V.auftrag({zeilen:da,ziele,...V.auswahl(v)}),null);
});

// ---------- KI ----------
const TEAM=['Anna Beispiel','Ben Beispiel'],eintrag=(feld,wert,beleg,x={})=>({feld,wert,ja:'ja',lph:'',beleg,...x});
test('KI im Auftakt: unbekannte Felder, Honorare und fremde Namen fallen weg; was so nicht gesagt wurde, ist markiert',()=>{
  const notizen='Das Bodengutachten liegt seit Oktober vor, sagt Frau Muster. Ben macht die Kosten. Die Innenraumplanung machen wir mit.',r=AI.pruefe({zusammenfassung:'x',punkte:[],neu:[],unklar:[],vermerk:[eintrag('1.5','Gutachten vom Oktober','Das Bodengutachten liegt seit Oktober vor'),eintrag('1.5','noch einmal','Das Bodengutachten liegt seit Oktober vor'),eintrag('rolle:kosten','Ben','Ben macht die Kosten',{ja:''}),eintrag('rolle:plaene','Frau Fremd','x',{ja:''}),eintrag('1.4','liegt vor','der Plan ist da'),eintrag('weitere','Honorar pauschal','Innenraumplanung machen wir mit'),eintrag('weitere','Innenraumplanung','Die Innenraumplanung machen wir mit'),eintrag('fp:TWP','Statik Beispiel','x',{lph:'3–5'}),{feld:'erfunden',wert:'x'}]},{punkte:[],team:TEAM,notizen,auftakt:true});
  assert.deepEqual(r.vermerk.map(x=>[x.feld,x.wert,x.lph,!!x.ohne_beleg]),[['1.5','Gutachten vom Oktober','',false],['rolle:kosten','Ben Beispiel','',false],['1.4','liegt vor','',true],['weitere','Innenraumplanung','',false],['fp:TWP','Statik Beispiel','3–5',true]]);
  assert.ok(!('vermerk' in AI.pruefe({punkte:[],neu:[]},{})),'nur im Projektauftakt');assert.match(AI.anweisungen({auftakt:true}),/Projektstartvermerk[^]*nie Honorare/);assert.doesNotMatch(AI.anweisungen(),/Projektstartvermerk/);for(const k of Object.keys(AI.VERMERK))assert.ok(AI.anweisungen({auftakt:true}).includes('- '+k+': '),k);
});
test('KI aus Unterlagen: nur Wörtliches, jede Angabe mit ihrer eigenen Datei und Seite; Auszüge mit Maß',()=>{
  const seg=(file_id,datei,seite,text,am='2026-11-01')=>({file_id,datei,seite,text,am}),l=AI.auszuege([seg('a','Vertrag.pdf',3,'Beauftragt sind die Leistungsphasen 1 bis 5. Besondere Leistung: Möblierungsplanung.'),seg('b','Gutachten.pdf',2,'Baugrund: Geotechnischer Bericht vom 12.10.2026, Gründung auf Kies.'),seg('c','Urlaub.pdf',1,'Sonne und Meer.')]);
  assert.deepEqual(l.map(x=>x.datei).sort(),['Gutachten.pdf','Vertrag.pdf'],'ohne Bezug kein Auszug');const nr=d=>l.find(x=>x.datei===d).nr,r=AI.pruefeUnterlagen({vermerk:[eintrag('1.5','erfunden','steht nirgends so geschrieben hier',{quelle:nr('Gutachten.pdf')}),eintrag('weitere','Honorar','Möblierungsplanung',{quelle:nr('Vertrag.pdf')}),eintrag('1.5','Bericht vom 12.10.2026','Geotechnischer Bericht vom 12.10.2026',{quelle:nr('Gutachten.pdf')}),eintrag('weitere','Möblierungsplanung','Besondere Leistung: Möblierungsplanung',{quelle:nr('Vertrag.pdf')}),eintrag('1.4','Plan','Baugrund',{quelle:99})]},{auszuege:l,team:TEAM});
  assert.deepEqual(r.map(x=>[x.feld,x.wert,x.datei,x.seite,!!x.ohne_beleg]),[['1.5','Bericht vom 12.10.2026','Gutachten.pdf',2,false],['weitere','Möblierungsplanung','Vertrag.pdf',3,false]]);assert.throws(()=>AI.pruefeUnterlagen({}));
  const viele=AI.auszuege(Array.from({length:60},(_,i)=>seg('d'+(i%3),'Bericht.pdf',i+1,'Tragwerk und Baugrund. '+'x'.repeat(5000))));assert.ok(viele.every(x=>x.text.length<=3500));assert.ok(viele.reduce((n,x)=>n+x.text.length,0)<=90000);for(const f of ['d0','d1','d2'])assert.ok(viele.filter(x=>x.file_id===f).length<=8,'keine Datei nimmt allen Platz');
  for(const w of AI.SUCHWORTE)assert.doesNotMatch(w,/[*,()"%]/,'taugt für die Suche: '+w);
});

// ---------- Datenbank, Seiten ----------
test('Datenbank: Das Festhalten bleibt, wie es war, mit einem Schritt mehr; keine Tabelle, kein Recht ändert sich',()=>{
  const m=read('supabase/migrations/20261223093000_office_besprechung_vermerk.sql'),alt=read('supabase/migrations/20261222234500_office_besprechungen.sql'),fn=t=>{const i=t.indexOf('create or replace function public.office_besprechung_festhalten');return t.slice(i,t.indexOf('$$;',i))};
  const zeilen=t=>fn(t).split('\n').map(z=>z.trim()).filter(z=>z&&!z.startsWith('--')),neu=zeilen(m),weg=zeilen(alt).filter(z=>!neu.includes(z));assert.ok(neu.length>60);assert.deepEqual(weg.map(z=>z.split(/[ ,]/)[0]),['v_zahl',"'termin'"],'geändert sind nur die Zeilen, die jetzt auch den Vermerk nennen: '+weg.join(' / '));
  assert.match(m,/security invoker set search_path to ''/);assert.doesNotMatch(m,/create table|alter table|create policy|drop |delete from|truncate/i);assert.deepEqual(m.split('\n').filter(z=>/^(grant|revoke) /.test(z)),alt.split('\n').filter(z=>/^(grant|revoke) .*office_besprechung_festhalten/.test(z)),'dieselben Rechte wie vorher');assert.equal((m.match(/errcode = '40001'/g)||[]).length>=3,true);
});
test('Datenbank: Ein leerer Vermerk hält das Festhalten nicht auf; geändert sind nur die zwei Zeilen, die ihn anlegen',()=>{
  const m=read('supabase/migrations/20261223101000_office_besprechung_vermerk_leer.sql'),alt=read('supabase/migrations/20261223093000_office_besprechung_vermerk.sql'),ab=t=>t.slice(t.indexOf('create or replace function')).split('\n'),neu=ab(m),vor=ab(alt);
  assert.equal(neu.length,vor.length);const anders=neu.map((z,i)=>z===vor[i]?'':z.trim()).filter(Boolean);assert.equal(anders.length,2);assert.match(anders[0],/^if exists \(select 1 from public\.office_projektdokument_zeilen z where z\.dokument_id = v_dok\) then raise exception/);assert.match(anders[1],/^if v_dok is null then insert into public\.office_projektdokumente /);
  assert.match(read('austausch-besprechung.js'),/vermerkDa=\(\)=>c\.docs\.projektstartvermerk&&c\.listen\.projektstartvermerk\?\.length\?c\.listen\.projektstartvermerk:null/);
});
test('Seiten: Kern vor den Seiten geladen, dieselbe Funktion, keine Namen von Projekten',()=>{
  for(const [html,seite] of [['austausch.html','austausch-besprechung.js'],['projektdokumente.html','projektdokumente.js']]){const h=read(html),i=['projektdokumente-texte.js','startvermerk-kern.js',seite].map(f=>h.indexOf('src="./'+f+'?v='));assert.ok(i[0]>0&&i[0]<i[1]&&i[1]<i[2],html);assert.ok(h.indexOf('projektangaben-kern.js?v=')>0&&h.indexOf('projektangaben-kern.js?v=')<i[2],html)}
  assert.match(read('projektdokumente.js'),/action:'unterlagen',project_id:projekt\.id/);assert.match(read('app/work.js'),/e\.data\.kind==='listen'/);assert.match(read('austausch.js'),/kind:'listen'/);
  const k=read('startvermerk-kern.js');assert.doesNotMatch(k,/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i);assert.doesNotMatch(k,/document\.|fetch\(/,'ohne DOM und ohne Netz');
});
