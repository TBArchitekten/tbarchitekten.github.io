// Das Modell und was im Office daran hängt (29.12.2026): Bauteil ↔ Position ↔ Kosten, Aufbau, Produkte, Entscheidungen, und der Weg zurück. Am erfundenen Haus
// (fixtures/ifc-haus.mjs) mit erfundenen Preisen (fixtures/modell-verbund.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {haus} from './fixtures/ifc-haus.mjs';
import * as F from './fixtures/modell-verbund.mjs';
const require=createRequire(import.meta.url),lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const I=require('../ifc-lesen.js'),K=require('../modell-kern.js'),V=require('../modell-verbund.js'),R=require('../kosten-rechnen.js');
const h=haus({}),modell=I.modell(I.lies(new TextEncoder().encode(h.ifc))),mengen=K.auswertung(K.umfeld(modell,h.netze)),teile=new Map(modell.teile.map(t=>[t.id,t]));
const alles={mengen,teile,geschosse:modell.geschosse,aufbauten:F.AUFBAUTEN,entscheidungen:F.ENTSCHEIDUNGEN,verwendungen:F.VERWENDUNGEN,produkte:F.PRODUKTE};
const mit=(kobe=F.kostenberechnung(mengen),mehr={})=>V.verbinde({...alles,kobe,...mehr}),gruppe=(v,id)=>v.gruppen.find(g=>g.id===id),euro=c=>c===null?null:Number(c)/100,nah=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<=e,a+' statt '+b);
// Eine Kostenberechnung nur mit diesen Positionen: [kg, Betrag oder Menge × Preis, Herkunft, mehr]
const nur=(...l)=>{const k=F.kostenberechnung(mengen);k.state.positionen=l.map(([kg,wert,art='bki',mehr={}],i)=>({id:'p'+i,kg,titel:'Position '+i,bauteiltyp:'',...(Array.isArray(wert)?{modus:'menge',menge:wert[0],einheit:wert[2]||'m²',mengenquelle:{art:'manuell'},kennwert:{art,wert:wert[1],fundstelle:'x',brutto:false,regional:false}}:{modus:'betrag',betrag:wert,kennwert:{art,fundstelle:'x'}}),...mehr}));return k};

test('Ein Code ist derselbe, wie immer ihn jemand schreibt; was keiner ist, bleibt ein Wort',()=>{
  assert.deepEqual(['AW 1','aw-01','AW-1','AW_001','aw01'].map(V.code),Array(5).fill('AW-01'));assert.equal(V.code('AW 1b'),'AW-01b');assert.equal(V.code(' Attika '),'ATTIKA');assert.equal(V.code(null),'');
});

test('Jedes Bauteil kennt seine Positionen und seinen Preis; das Ganze ergibt genau die Kostenberechnung',()=>{
  const v=mit();assert.equal(v.gruppen.length,12);const aw=gruppe(v,'331|AW-01');
  assert.deepEqual(aw.positionen.map(q=>[q.pos.p.kg,euro(q.cent),q.pos.preis,q.ganz]),[['331',24450.19,'kennwert',true],['335',15198.77,'angebot',true],['336',5616.94,'kennwert',true]]);assert.equal(euro(aw.cent),45265.9);assert.equal(aw.preis,'kennwert','der größte Teil kommt vom Kennwert');
  // Fenster und Türen teilen sich eine Position nach ihrer Fläche.
  const f=gruppe(v,'334|Fenster'),t=gruppe(v,'334|Tür');assert.equal(f.positionen[0].pos,t.positionen[0].pos);assert.equal(f.positionen[0].ganz,false);nah(euro(f.cent)/euro(t.cent),21.84/2.156,.01);
  assert.equal(v.summe.cent,v.gruppen.reduce((a,g)=>a+(g.cent||0n),0n));assert.equal(v.summe.cent+v.ohneBauteil.reduce((a,x)=>a+(x.cent||0n),0n),v.kobe.cent);assert.equal(v.summe.je.angebot+v.summe.je.kennwert+v.summe.je.annahme,v.summe.cent);
  // Die Anteile der einzelnen Bauteile ergeben ihre Zeile.
  for(const g of v.gruppen)if(g.cent!==null)nah(g.teile.reduce((a,e)=>a+e.cent,0),Number(g.cent),1);const w=[...teile.values()].find(x=>x.name==='AW EG Süd');nah(aw.teile.find(e=>e.id===w.id).cent/100,21.9*274,1);
  // Ohne Preis steht da, was keinen hat; nichts davon wird zu null Euro.
  assert.deepEqual(v.gruppen.filter(g=>g.preis==='ohne').map(g=>[g.id,g.cent]),[['342|TW-01',null],['363|DB-01',null]]);assert.equal(v.summe.ohne,2);assert.deepEqual(v.ohneBauteil.map(x=>[x.p.kg,x.wie]),[['359','ohne'],['391','ohne']]);assert.equal(v.andereMenge.length,0,'die eingelesenen Mengen sind die des Modells, auch die doppelte des Innenputzes');
});

test('Rechnet das Büro noch je Kostengruppe, verteilt sich der Betrag auf ihre Bauteile; Genaueres geht vor, und nichts zählt doppelt',()=>{
  // 2. Ebene: die Wände außen im Ganzen, nach Fläche auf Wand, Fenster und Tür
  let v=mit(nur(['330',['200','400']]));assert.deepEqual(v.gruppen.filter(g=>g.cent!==null).map(g=>g.id).sort(),['331|AW-01','334|Fenster','334|Tür']);assert.equal(euro(v.summe.cent),80000);nah(euro(gruppe(v,'331|AW-01').cent),80000*165.204/(165.204+21.84+2.156),1);
  assert.equal(gruppe(v,'331|AW-01').positionen[0].pos.wie,'kg');assert.equal(v.andereMenge.length,0,'eine Menge je Kostengruppe ist keine Menge aus dem Modell');
  // Dazu die 3. Ebene für die Fenster: Die 330 gilt nur noch für die Wände.
  v=mit(nur(['330',['200','400']],['334',['24','900'],'angebot']));assert.deepEqual(gruppe(v,'334|Fenster').positionen.map(q=>q.pos.p.kg),['334']);assert.equal(euro(gruppe(v,'331|AW-01').cent),80000);assert.equal(euro(v.summe.cent),80000+21600);
  // Je Typ gerechnet und dazu eine Zulage ohne Typ: Die Zulage gehört keinem einzelnen Bauteil.
  v=mit(nur(['331',['165.2','150'],'bki',{bauteiltyp:'AW 1'}],['331','5000','annahme']));assert.equal(euro(gruppe(v,'331|AW-01').cent),24780);assert.deepEqual(v.ohneBauteil.map(x=>euro(x.cent)),[5000]);
  // Eine Summe für das ganze Bauwerk sagt über ein Bauteil nichts.
  v=mit(nur(['300','500000']));assert.equal(v.summe.cent,0n);assert.equal(v.ohneBauteil.length,1);assert.equal(v.nurModell.length,12);
  // Was entfällt, zählt nirgends; was es im Modell nicht mehr gibt, steht als solches da.
  v=mit(nur(['331','1000','bki',{status:'entfaellt'}],['341','2000','bki',{bauteiltyp:'IW-09'}]));assert.equal(v.kobe.cent,200000n);assert.deepEqual(v.ohneBauteil.map(x=>x.wie),['fehlt']);
});

test('Ohne Eintrag bei «Bauteiltyp» hilft die Bezeichnung: der Code an ihrem Anfang, oder die Art, die sie nennt',()=>{
  // «AW-01 …» ist die Wand AW-01, auch in der Kostengruppe ihres Putzes; Maße und fremde Codes sind keine.
  let v=mit(nur(['335',['165.2','90'],'angebot',{titel:'AW 1 Außenputz, zweilagig'}],['331',['165.2','150'],'bki',{titel:'KS 17,5 cm'}]));assert.deepEqual(gruppe(v,'331|AW-01').positionen.map(q=>[q.pos.p.kg,q.pos.wie]),[['335','typ']],'je Typ gerechnet');assert.deepEqual(v.ohneBauteil.map(x=>x.titel),['KS 17,5 cm']);
  v=mit(nur(['331',['165.2','150'],'bki',{titel:'XY-07 gibt es nicht'}]));assert.equal(gruppe(v,'331|AW-01').positionen[0].pos.wie,'kg');
  v=mit(nur(['334',['9','1200','St'],'angebot',{titel:'Fenster Holz-Aluminium'}],['334','3400','annahme',{titel:'Haustür mit Seitenteil'}],['334','900','annahme',{titel:'Einbau und Abdichtung'}]));
  assert.equal(euro(gruppe(v,'334|Tür').cent)>3400&&euro(gruppe(v,'334|Tür').cent)<3500,true,'die Tür und ihr Anteil am Einbau');assert.deepEqual(gruppe(v,'334|Fenster').positionen.map(q=>q.pos.titel),['Fenster Holz-Aluminium','Einbau und Abdichtung']);assert.equal(euro(v.summe.cent),10800+3400+900);
});

test('Eine Aufteilung auf mehrere Kostengruppen findet ihre Bauteile je Teil',()=>{
  const k=nur(['331','60000','angebot']);R.setzeAufteilung(k.state,'p0',[{kg:'331',art:'prozent',wert:'50'},{kg:'341',art:'prozent',wert:'20'},{kg:'351',art:'rest'}],{neueId:(()=>{let n=0;return ()=>'t'+(++n)})()});
  const v=mit(k),l=['331|AW-01','341|IW-01','351|DE-01'].map(id=>euro(gruppe(v,id).cent));assert.equal(l.reduce((a,x)=>a+x,0),60000);assert.equal(l[0],30000);assert.equal(l[1],12000);
});

test('Andere Mengen als im Modell: gemeldet wird, was sich am Haus geändert hat, nicht was jemand bewusst geändert hat',()=>{
  const v=mit(F.kostenberechnung(mengen,{faktor:.9}));assert.ok(v.andereMenge.length>=10);const x=v.andereMenge.find(q=>q.p.id==='ac:IW-01:345');assert.deepEqual([x.andereMenge.kobe,x.andereMenge.modell,x.andereMenge.einheit],[64.48,71.64,'m²']);
  const k=F.kostenberechnung(mengen),p=k.state.positionen.find(q=>q.id==='ac:AW-01:331');Object.assign(p,{menge:'150',mengenquelle:{art:'manuell',text:''},modell:{menge:'165.2',einheit:'m²',text:'x'}});const w=mit(k);assert.equal(w.andereMenge.length,0);assert.equal(gruppe(w,'331|AW-01').positionen[0].pos.andereMenge.modell,165.2,'an der Zeile steht es trotzdem');
});

test('Aufbau, Produkte und Entscheidungen hängen am Code, an der Position oder an der Kostengruppe',()=>{
  const v=mit(),aw=gruppe(v,'331|AW-01'),fb=gruppe(v,'353|FB-01'),fe=gruppe(v,'334|Fenster'),db=gruppe(v,'363|DB-01');
  assert.equal(aw.aufbau.kuerzel,'AW 1');nah(aw.aufbau.dicke,.46,.0001);nah(aw.aufbau.imModell,.4,.0001);
  assert.deepEqual(v.entscheidungen.map(e=>[e.nr,e.weg,e.wahl,e.bis]),[[4,'vorgelegt','','2027-01-22'],[7,'offen','',''],[2,'entschieden','B',''],[9,'offen','','']],'was entfällt, steht nicht da');
  assert.deepEqual([aw,fb,fe,db].map(g=>g.entscheidungen.map(x=>x.wie)),[['position'],['position'],['position'],['kg']]);assert.equal(gruppe(v,'324|FB-01').entscheidungen[0].wie,'code');assert.deepEqual([aw.weg,fb.weg,fe.weg,gruppe(v,'351|DE-01').weg],['vorgelegt','offen','entschieden','']);
  // Entschieden heißt: Nur das gewählte Produkt gehört dazu. Vorher stehen alle zur Wahl.
  assert.deepEqual(fe.produkte.map(p=>[p.produkt.name,p.status]),[['Holz-Aluminium-Fenster','freigegeben']]);assert.equal(aw.produkte.length,3);assert.equal(fb.produkte.find(p=>p.id===F.pr(1)).status,'bemustert');
  // Der Code des Musters allein genügt.
  const w=mit(undefined,{entscheidungen:[{id:'x',nr:1,daten:{thema:'Boden',status:'vorbereitet',muster:{code:'FB 1'},optionen:[{id:'A',text:'a'}]}}]});assert.deepEqual(w.entscheidungen[0].gruppen.map(g=>g.id),['324|FB-01','353|FB-01']);
});

test('Eine Variante sagt, was sie ändert: gegenüber der Kostenberechnung von heute, an jeder Position, die sie meint',()=>{
  const v=mit(),e=n=>v.entscheidungen.find(x=>x.nr===n),mehr=(n,id)=>{const q=V.variante(e(n),id);return q.grund||euro(q.mehr)};
  nah(mehr(4,'A'),0);nah(mehr(4,'B'),165.204*122,.05);nah(mehr(4,'C'),165.204*176,.05);nah(mehr(2,'A'),-23.996*90,.05);assert.equal(mehr(9,'A'),'ohne Preis');
  // Der Boden liegt auf der Platte und auf der Decke; die Variante gilt für beide.
  assert.equal(e(7).positionen.length,2);nah(mehr(7,'B'),64.98*(188-136)+64.98*(188-118),.05);
  const wahl=new Map([['e2','B'],['e1','B']]),summe=v.gruppen.reduce((a,g)=>a+(V.betrag(g,wahl)||0n),0n);assert.ok(Math.abs(Number(summe-v.summe.cent)-Number(V.variante(e(7),'B').mehr+V.variante(e(4),'B').mehr))<=2,'die Zeilen ergeben zusammen den Unterschied');
  // Ein Teil des Hauses trägt nur seinen Teil davon.
  const eg=V.auswahl(v,V.suche('eg')).find(g=>g.id==='331|AW-01'),ganz=gruppe(v,'331|AW-01');nah(Number(V.betrag(eg,wahl)-eg.cent)/Number(V.betrag(ganz,wahl)-ganz.cent),Number(eg.cent)/Number(ganz.cent),.001);
  const mitOption=(o,ref='ac:AW-01:335')=>{const w=mit(undefined,{entscheidungen:[{id:'x',nr:1,daten:{thema:'T',status:'vorgelegt',optionen:[{id:'A',text:'a',kobe_ref:ref?F.KOBE+':'+ref:'',...o}]}}]});return w.entscheidungen[0]?V.variante(w.entscheidungen[0],'A'):null};
  assert.equal(mitOption({kennwert:'60,00 €/m²',kennwert_quelle:'Produktbibliothek: Listenpreis Material'}).grund,'nur Material');assert.equal(mitOption({kennwert:'60,00 €/m'}).grund,'andere Einheit');assert.equal(euro(mitOption({betrag:'20.000 €'}).mehr),4801.23);assert.equal(mitOption({kennwert:'10 €/m²'},'ac:TW-01:342').grund,'heute ohne Preis');assert.equal(mitOption({kennwert:'10 €/m²'},''),null,'ohne Verbindung steht sie bei keinem Bauteil');
});

test('Eine Leistung, die auf mehrere Kostengruppen aufgeteilt ist, zählt als eine: Die Variante wird mit dem Ganzen verglichen, die Menge einmal gemeldet',()=>{
  const kobe=F.kostenberechnung(mengen),id='ac:AW-01:335',vorher=mit(kobe,{entscheidungen:[{id:'x',nr:1,daten:{thema:'T',status:'vorgelegt',optionen:[{id:'A',text:'a',kennwert:'122,00 €/m²',kobe_ref:F.KOBE+':'+id}]}}]}),soll=V.variante(vorher.entscheidungen[0],'A').mehr;
  let n=0;R.setzeAufteilung(kobe.state,id,[{kg:'335',art:'rest'},{kg:'336',art:'prozent',wert:'30'},{kg:'338',art:'prozent',wert:'10'}],{neueId:v=>v+'n'+(++n)});
  const st=kobe.state,teil=st.positionen.find(p=>p.aufteilung&&p.kg==='336').id;assert.equal(st.aufteilungen[0].teile.length,3);
  // Ob die Entscheidung auf den ersten Teil zeigt oder auf einen anderen: Gemeint ist die ganze Leistung.
  for(const ref of [id,teil]){
    const v=mit(kobe,{entscheidungen:[{id:'x',nr:1,daten:{thema:'T',status:'vorgelegt',optionen:[{id:'A',text:'a',kennwert:'122,00 €/m²',kobe_ref:F.KOBE+':'+ref},{id:'B',text:'b',betrag:'20.000 €',kobe_ref:F.KOBE+':'+ref}]}}]}),e=v.entscheidungen[0],x=V.variante(e,'A');
    assert.equal(e.positionen.length,3);assert.equal(x.mehr,soll);assert.equal(x.je.reduce((a,y)=>a+y.mehr,0n),x.mehr);const heute=e.positionen.reduce((a,p)=>a+p.cent,0n);nah(Number(V.variante(e,'B').mehr),Number(2000000n-heute),3);
    const wahl=new Map([['x','A']]);nah(Number(v.gruppen.reduce((a,g)=>a+(V.betrag(g,wahl)||0n),0n)-v.summe.cent),Number(x.mehr),3);
  }
  // Ohne den Verweis, nur über den Code: Hat ein Bauteil bloß diese eine Leistung, ist sie gemeint, auch aufgeteilt.
  const nur=F.kostenberechnung(mengen);nur.state.positionen=nur.state.positionen.filter(p=>p.id===id);R.setzeAufteilung(nur.state,id,[{kg:'335',art:'rest'},{kg:'336',art:'prozent',wert:'30'}],{neueId:v=>v+'n'+(++n)});
  const c=mit(nur,{entscheidungen:[{id:'x',nr:1,daten:{thema:'T',status:'vorgelegt',muster:{code:'AW-01'},optionen:[{id:'A',text:'a',kennwert:'122,00 €/m²'}]}}]}).entscheidungen[0];assert.equal(c.positionen.length,2);assert.equal(V.variante(c,'A').mehr,soll);
  // Weicht die Menge vom Modell ab, steht das einmal da, nicht je Teil.
  const p=st.positionen.find(x=>x.id===id);p.menge='300';p.mengenquelle={art:'manuell'};delete p.modell;R.gleichziehen(st,p);assert.equal(mit(kobe).andereMenge.filter(x=>x.p.aufteilung).length,1);
});

test('Suchen in Worten: Typ, Kostengruppe, Geschoss, Bezeichnung, Produkt; der Betrag folgt der Auswahl',()=>{
  const v=mit(),f=t=>V.auswahl(v,V.suche(t)).map(g=>g.id+' '+g.n);
  assert.deepEqual(f('aw eg'),['331|AW-01 4']);assert.deepEqual(f('AW-01 1. Obergeschoss'),['331|AW-01 4']);assert.deepEqual(f('kg 334'),['334|Fenster 9','334|Tür 1']);assert.deepEqual(f('fenster og'),['334|Fenster 5']);assert.deepEqual(f('eiche'),['324|FB-01 2','353|FB-01 2']);assert.deepEqual(f('nichts davon'),[]);assert.equal(f('').length,12);
  const l=V.auswahl(v,V.suche('eg')),u=V.auswahl(v,V.suche('og')),aw=x=>Number(x.find(g=>g.id==='331|AW-01').cent);nah(aw(l)+aw(u),Number(gruppe(v,'331|AW-01').cent),1);const s=V.stand(l);assert.equal(s.je.angebot+s.je.kennwert+s.je.annahme,s.cent);
});

test('Der Weg zurück: Position, Typ, Kostengruppe, Entscheidung und Produkt nennen ihre Bauteile, oder warum es keine gibt',()=>{
  const v=mit(),z=x=>V.ziel(v,x);
  assert.deepEqual(z({position:'ac:AW-01:335'}),{titel:'KG 335 Putz und Dämmung außen',gruppen:['331|AW-01']});assert.deepEqual(z({position:'ac:ohne-334:334'}).gruppen,['334|Fenster','334|Tür']);assert.deepEqual(z({typ:'fb 1'}).gruppen,['324|FB-01','353|FB-01']);assert.deepEqual(z({kg:'340'}).gruppen,['341|IW-01','342|TW-01','344|Tür']);
  assert.equal(z({entscheidung:'e2'}).titel,'Bodenbelag');assert.equal(z({entscheidung:'e2'}).gruppen.length,2);assert.deepEqual(z({produkt:F.pr(5)}),{titel:'Holz-Aluminium-Fenster',gruppen:['334|Fenster','334|Tür']});
  for(const [x,re] of [[{position:'h2'},/kein Bauteil/],[{position:'weg'},/nicht mehr/],[{typ:'AW-09'},/^AW-09 gibt es/],[{entscheidung:'e5'},/hängt an keinem Bauteil/],[{produkt:'nie'},/steckt in keinem Bauteil/]]){const q=z(x);assert.deepEqual(q.gruppen,[]);assert.match(q.grund,re)}
});

test('Ohne Kostenberechnung und ohne alles andere bleiben die Mengen',()=>{
  const v=V.verbinde({mengen,teile});assert.equal(v.kobe,null);assert.equal(v.gruppen.length,12);assert.equal(v.summe.cent,0n);assert.deepEqual(v.nurModell,[]);nah(gruppe(v,'331|AW-01').f,165.2);assert.deepEqual(V.verbinde().gruppen,[]);
  assert.deepEqual(V.teileAuf(1000n,[1,1,1]),[333n,334n,333n]);assert.equal(V.teileAuf(-7n,[3,1,9]).reduce((a,x)=>a+x,0n),-7n);assert.deepEqual(V.teileAuf(5n,[0,0]),[5n,0n]);
});

test('Die Werkzeuge führen ins Modell und zurück, mit denselben Namen auf beiden Seiten',()=>{
  const w=lies('app/work.js'),modellJs=lies('modell.js'),ziele=/const MODELL_ZIELE=\[([^\]]+)\]/.exec(w)[1].replace(/'/g,'').split(',');assert.deepEqual(ziele,['position','typ','entscheidung','produkt','vorgang','gewerk']);for(const z of ziele)assert.ok(modellJs.includes("q.get('"+z+"')"),z);
  for(const [d,z] of [['kostenberechnung.js','position:d.id'],['projektdokumente.js','entscheidung:el.dataset.z'],['produktbibliothek.js','produkt:e.id'],['lv.js','gewerk:aktuell.lv.gewerke[0]']])assert.ok(new RegExp('TBA_MODELL_VERWEIS\\.oeffne\\([^)]*\\{'+z.replace(/[.[\]]/g,'\\$&')+'\\}').test(lies(d)),d);assert.match(lies('terminplan.html'),/\{vorgang:t\.id\}:t\.gewerk\?\{gewerk:t\.gewerk\}/);
  for(const d of ['kostenberechnung.html','projektdokumente.html','produktbibliothek.html','lv.html']){const s=lies(d);assert.ok(s.indexOf('modell-verweis.js')>0&&s.indexOf('modell-verweis.js')<s.indexOf('./'+d.replace('.html','.js')),d)}
  assert.match(lies('kostenberechnung.js'),/get\('position'\)/);
});
