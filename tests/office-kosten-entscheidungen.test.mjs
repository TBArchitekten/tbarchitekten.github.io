// Entscheidungen mit Kosten: was entschieden ist, Geld kostet und in der Kostenberechnung noch fehlt (24.12.2026, Claude; Issue #132)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),E=require('../kosten-entscheidungen.js'),R=require('../kosten-rechnen.js'),Z=require('../projektdokumente-zahlen.js'),K=require('../projektdokumente-kern.js'),read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const ID='11111111-1111-4111-8111-111111111111',option=(id,text,o={})=>({id,text,...o});
const zeile=(nr,o={})=>({id:'z'+nr,nr,daten:{thema:'Fassade',frage:'Welche Bekleidung bekommt die Fassade?',status:'entschieden',entschieden_am:'2026-12-10',entscheider:'Bauherrschaft',entscheidung:'B: Faserzement',empfehlung:'A',optionen:[option('A','Putz',{kennwert:'120,00 €/m²',menge:'480 m²'}),option('B','Faserzement',{kennwert:'185,00 €/m²',menge:'480 m²',kennwert_quelle:'Datenpool: Mittel aus drei Projekten'})],...o}});
const stand=(o={})=>({schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:[{kg:'300',titel:'Bauwerk'},{kg:'330',titel:'Außenwände'},{kg:'335',titel:'Außenwandbekleidungen, außen'},{kg:'334',titel:'Außenwandöffnungen'}],elemente:[],gruppen:{},positionen:[],...o});
const m=(id,kg,titel,menge,ep,o={})=>({id,kg,titel,modus:'menge',menge,einheit:'m²',mengenquelle:{art:'archicad'},kennwert:{art:'bki',wert:ep,fundstelle:'BKI'},...o});
const faelle=(zeilen,st=stand())=>E.faelle({zeilen,stand:st,id:ID,R});

test('Offen ist, was entschieden ist und Geld kostet: Betrag aus Kennwert mal Menge, Unterschied zur Empfehlung, zuerst das Offene',()=>{
  const l=faelle([zeile(7),zeile(8,{status:'vorgelegt'}),zeile(9,{entscheidung:'Machen wir so'}),zeile(10,{optionen:[option('A','x'),option('B','ohne Zahl')]}),zeile(11,{thema:'Aufzug',entscheidung:'A: Aufzug',empfehlung:'A',optionen:[option('A','Aufzug',{betrag:'45.000 €'}),option('B','ohne',{betrag:'0 €'})]}),zeile(12,{thema:'Dachbegrünung',entscheidung:'A · extensiv',optionen:[option('A','extensiv',{kosten:'rund 18.000 € mehr'})]})]);
  assert.deepEqual(l.map(f=>f.nr),['E-07','E-11','E-12']);const [f,a,d]=l;
  assert.equal(f.cent,8880000n);assert.deepEqual(f.mehr,{cent:3120000n,gegen:'A',empfohlen:true});assert.equal(f.wie,'');assert.deepEqual([f.kennwert,f.menge],[{wert:'185',einheit:'m²'},{wert:'480',einheit:'m²'}]);
  assert.equal(a.cent,4500000n);assert.equal(a.mehr,null,'die Empfehlung selbst hat keinen Vergleich');assert.equal(d.cent,null);assert.equal(d.satz,'rund 18.000 € mehr');assert.equal(E.offene(l).length,3);
  // Ohne Empfehlung zählt die günstigste
  assert.deepEqual(faelle([zeile(7,{empfehlung:''})])[0].mehr,{cent:3120000n,gegen:'A',empfohlen:false});
});

test('Gezählt wird wie in der Entscheidungsliste und beim Übernehmen aus der Mappe',()=>{
  for(const [t,w] of [['1.234,56 €/m²',['1234.56','m²']],['2.000 €',['2000','']],['480 m²',['480','m²']],['ca. 12,5 m',['12.5','m']],['3 St',['3','St']],['1 psch',['1','psch']],['185 €/m2',['185','m²']]]){const z=E.zahl(t,R);assert.deepEqual([z.wert,z.einheit],w,t);const k=/€/.test(t)&&!/m2/.test(t)?Z.kennwertZahl(t,R):null;if(k)assert.deepEqual([k.wert,k.einheit],w)}
  assert.equal(E.zahl('nach Aufwand',R),null);for(const d of [zeile(1).daten,{entscheidung:'C) Holz',optionen:[option('C','Holz')]},{entscheidung:'Beide',optionen:[]}])assert.equal(E.gewaehlt(d)?.id,Z.gewaehlt(d)?.id);
  for(const o of zeile(1).daten.optionen)assert.equal(E.kosten(o,R).cent,K.betragVon(o).cent);
  for(const q of ['Datenpool: x','Kostenberechnung 2701, KG 335','Produktbibliothek: Listenpreis Material, Stand 11/2026','Produktbibliothek: Angebot eingebaut','Produktbibliothek: Abrechnung','von Hand',''])assert.equal(E.herkunft({quelle:q}),Z.kennwertArt({kennwert_quelle:q}),q||'ohne Quelle');
});

test('Was schon eingerechnet ist, erkennt das Office; ändert sich die Entscheidung oder fehlt die Position, ist sie wieder offen',()=>{
  const st=stand({positionen:[m('p1','335','Fassade','480','160')]}),marke=(wie,o={})=>({z7:{wie,spur:faelle([zeile(7)])[0].spur,am:'2026-12-12',von:'Anna',...o}});
  for(const wie of ['enthalten','ohne'])assert.equal(faelle([zeile(7)],{...st,entscheidungen:marke(wie)})[0].wie,wie);
  const u=faelle([zeile(7)],{...st,entscheidungen:marke('uebernommen',{position:'p1'})})[0];assert.deepEqual([u.wie,u.position,u.geaendert,u.weg],['uebernommen','p1',false,false]);
  const weg=faelle([zeile(7)],{...st,entscheidungen:marke('uebernommen',{position:'p9'})})[0];assert.deepEqual([weg.wie,weg.weg,weg.geaendert],['',true,false],'die Position ist gelöscht');
  const neu=faelle([zeile(7,{entscheidung:'A: Putz'})],{...st,entscheidungen:marke('enthalten')})[0];assert.deepEqual([neu.wie,neu.geaendert,neu.variante],['',true,'A']);
  // Aus der Mappe übernommen: an der Fundstelle erkannt, oder an der Notiz der Entscheidung
  assert.equal(faelle([zeile(7)],stand({positionen:[m('p2','335','Fassade','480','185',{kennwert:{art:'eigen',wert:'185',fundstelle:'Entscheidungsliste E-07, Variante B (entschieden am 10.12.2026): Faserzement'}})]}))[0].position,'p2');
  assert.equal(faelle([zeile(7,{kobe_uebernahme:{variante:'B',kennwert:'185,00 €/m²',am:'2026-12-11'}})])[0].wie,'uebernommen');assert.equal(faelle([zeile(7,{kobe_uebernahme:{variante:'A',kennwert:'120,00 €/m²',am:'2026-12-11'}})])[0].wie,'');
  // Der Kennwert stammt unverändert aus dieser Kostenberechnung: Es ändert sich nichts.
  const gleich=ep=>faelle([zeile(7,{optionen:[option('A','Putz'),option('B','Faserzement',{kennwert:'185,00 €/m²',menge:'480 m²',kobe_ref:ID+':p1'})]})],stand({positionen:[m('p1','335','Fassade','480',ep,{kennwert:{art:'eigen',wert:ep,fundstelle:'Projekt'}})]}))[0].wie;assert.equal(gleich('185'),'enthalten');assert.equal(gleich('160'),'');
  // So heißen sie wirklich: Die Kennung einer Position enthält selbst Doppelpunkte, auch die aus dem Modell.
  for(const id of ['p:mk3x1a','ac:AW-01:335','ac:ohne-335:335']){
    const x=faelle([zeile(7,{optionen:[option('A','Putz'),option('B','Faserzement',{kennwert:'185,00 €/m²',menge:'480 m²',kobe_ref:ID+':'+id})]})],stand({positionen:[m(id,'335','Fassade','480','185',{kennwert:{art:'eigen',wert:'185',fundstelle:'Projekt'}})]}))[0];assert.deepEqual([x.wie,x.position],['enthalten',id]);
  }
});

test('Einrechnen: neue Position mit Menge und Kennwert oder als Betrag, oder die Zahl in eine vorhandene; die Entscheidung ist die Fundstelle',()=>{
  const st=stand({positionen:[m('p1','335','Fassade','500','160')]}),f=faelle([zeile(7,{kostenbezug:'Kostenberechnung · KG 335'})],st)[0];assert.equal(E.kostengruppe(f,st.katalog),'335');assert.equal(E.kostengruppe({...f,bezug:'KG 999'},st.katalog),'');
  const p=E.alsPosition(f,{id:'n1',kg:'335',kostenstand:'2026-Q4',R});assert.deepEqual([p.modus,p.menge,p.einheit,p.titel],['menge','480','m²','Faserzement']);assert.deepEqual(p.kennwert,{art:'eigen',wert:'185',fundstelle:'Entscheidungsliste E-07, Variante B (entschieden am 10.12.2026, Bauherrschaft): Faserzement · Datenpool: Mittel aus drei Projekten',kostenstand:'2026-Q4'});assert.equal(R.position(p,st).betragCent,8880000n);
  const b=E.alsPosition(faelle([zeile(11,{thema:'Aufzug',entscheidung:'A: Aufzug',optionen:[option('A','Aufzug',{betrag:'45.000,50 €'})]})])[0],{id:'n2',kg:'334',R});assert.deepEqual([b.modus,b.betrag,b.kennwert.art],['betrag','45000.50','annahme']);assert.equal(R.position(b,st).betragCent,4500050n);
  const r=E.inPosition(st.positionen[0],f,{kostenstand:'2026-Q4',vorher:'Bis 24.12.2026: 160,00 €/m² (BKI).',R});assert.deepEqual([r.p.menge,r.p.kennwert.wert,r.p.id,r.p.notiz],['500','185','p1','Bis 24.12.2026: 160,00 €/m² (BKI).'],'die Menge aus dem Modell bleibt');assert.equal(st.positionen[0].kennwert.wert,'160','die alte Fassung bleibt, bis jemand übernimmt');
  assert.match(E.inPosition({...st.positionen[0],einheit:'m'},f,{R}).grund,/Einheit passt nicht: m² in der Entscheidung, m in der Position/);assert.match(E.inPosition({...st.positionen[0],status:'entfaellt'},f,{R}).grund,/entfällt/);assert.match(E.inPosition(undefined,f,{R}).grund,/gibt es nicht mehr/);
  assert.equal(E.inPosition({id:'h',kg:'334',modus:'betrag',betrag:'60000',kennwert:{art:'fachplanung'}},f,{R}).p.betrag,'88800.00');assert.match(E.inPosition(st.positionen[0],{...f,kennwert:null,menge:null},{R}).grund,/nur einen Betrag/);
  assert.ok(E.fundstelle({...f,text:'x'.repeat(400)}).length<=240);
});

test('Geladen wird es, wo es gebraucht wird, und der Projekt-Check rechnet mit derselben Datei',()=>{
  const h=read('kostenberechnung.html');assert.ok(h.indexOf('kosten-rechnen.js')<h.indexOf('kosten-entscheidungen.js')&&h.indexOf('kosten-entscheidungen.js')<h.indexOf('kostenberechnung.js?'));
  assert.equal(read('supabase/functions/office-projekt-check/kosten-entscheidungen.js'),read('kosten-entscheidungen.js'));assert.match(read('supabase/functions/office-projekt-check/index.ts'),/import "\.\/kosten-entscheidungen\.js";[\s\S]*E: g\.TBA_KOSTEN_ENTSCHEIDUNGEN/);
});
