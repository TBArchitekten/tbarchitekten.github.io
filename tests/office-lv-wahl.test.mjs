// Grund- und Wahlpositionen (23.12.2026, für den Piloten LPH 6–7): lesen, schreiben, rechnen, vergleichen, wählen, beauftragen. Erfundene
// Firmen und Preise. Der Export ist am 23.12.2026 gegen die amtlichen Schemata GAEB DA XML 3.3 (2021-05) geprüft: X81, X83, X84 und X86 mit
// und ohne Wahlpositionen gültig. Die Schemata liegen nicht im Repo; hier steht die Reihenfolge der Elemente, die sie verlangen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),V=require('../vergabe-stand.js'),B=require('../vergabe-bruecken.js'),D=require('../vergabe-dokumente.js');

const ORDNUNG=['ALNGroupNo','ALNSerNo','Accepted','Provis','ProvisAccpt','LumpSumItem','NotAppl','NotOffered','Qty','QU','UP','IT','Description'];
function lvMitWahl(){
  const lv=V.lvNormal({titel:'Fenster und Außentüren',ve:'07',kostenvorgaben:{334:'9000'}}),b=V.titelNeu(lv,{titel:'Erdgeschoss'}),grund=V.positionNeu(lv,b.id,{kurztext:'Fenster F1 in Eiche',menge:'4'});Object.assign(grund,{ep:'2000',kg:'334',langtext:'Liefern und einbauen.'});
  const bank=V.positionNeu(lv,b.id,{kurztext:'Innenbank',menge:'10',einheit:'m'});Object.assign(bank,{ep:'50',kg:'334'});
  const acc=V.alternativeNeu(lv,grund.id);Object.assign(acc,{kurztext:'Fenster F1 in Accoya',ep:'2150'});const alu=V.alternativeNeu(lv,grund.id);Object.assign(alu,{kurztext:'Fenster F1 in Holz-Alu',ep:'2400'});
  return {lv,b,grund,bank,acc,alu};
}
// Ein Angebot auf dieses LV, wie es als X84 ankommt; preise nach Kurztext, null: nicht angeboten.
function angebot(lv,name,preise){
  const st=JSON.parse(JSON.stringify({...lv,wahl:undefined}));for(const {position:p} of L.allePositionen(st))p.ep=preise[p.kurztext]??'0';
  let xml=L.gaebSchreiben(st,{phase:'X84',datum:'2027-02-01',bieter:{name,ort:'Musterstadt'}});
  for(const {position:p} of L.allePositionen(st))if(preise[p.kurztext]===null)xml=xml.replace(new RegExp('(<Item ID="[^"]*" RNoPart="'+p.oz+'">)'),'$1<NotOffered>Yes</NotOffered>');
  return L.gaebLesen(xml);
}

test('Zur Summe zählt je Gruppe eine: die Grundposition, bis jemand anders wählt',()=>{
  const {lv,b,grund,acc,alu}=lvMitWahl(),netto=()=>L.text(L.rechne(lv).nettoCent);
  assert.deepEqual(b.positionen.map(p=>[p.oz,p.kurztext,p.wahl]),[['0010','Fenster F1 in Eiche',{g:1,n:0}],['0020','Fenster F1 in Accoya',{g:1,n:1}],['0030','Fenster F1 in Holz-Alu',{g:1,n:2}],['0040','Innenbank',undefined]],'die Wahlpositionen stehen gleich darunter');
  assert.equal(netto(),'8500.00');assert.equal(L.text(L.kostenkontrolle(lv,lv.kostenvorgaben)[0].lvCent),'8500.00');assert.equal(L.rechne(lv).bedarfCent,0n,'eine Wahlposition ist keine Bedarfsposition');
  assert.equal(V.waehle(lv,acc.id),true);assert.equal(V.waehle(lv,acc.id),false,'schon gewählt');assert.equal(netto(),'9100.00');assert.deepEqual(lv.wahl,{1:1});
  assert.deepEqual(V.lvNormal(JSON.parse(JSON.stringify(lv))).wahl,{1:1},'die Wahl wird gespeichert');assert.equal(V.waehle(lv,grund.id),true);assert.equal(lv.wahl,undefined);assert.equal(netto(),'8500.00');
  // Entfernen räumt auf: Die nächste Ausführung wird Grundposition, die Wahl bleibt, wo sie war; eine allein ist eine gewöhnliche Position.
  V.waehle(lv,alu.id);V.entfernePosition(lv,grund.id);assert.deepEqual([acc.wahl,alu.wahl,lv.wahl,netto()],[{g:1,n:0},{g:1,n:2},{1:2},'10100.00']);
  V.entfernePosition(lv,alu.id);assert.deepEqual([acc.wahl,lv.wahl,netto()],[undefined,undefined,'9100.00']);
  assert.throws(()=>{const p=V.positionNeu(lv,b.id,{kurztext:'Reserve'});p.art='bedarf';V.alternativeNeu(lv,p.id)},/Bedarfsposition/);
});
test('Ist das LV bei den Bietern, kommt eine Wahlposition mit der nächsten freien Nummer ans Ende; geprüft wird die Gruppe',()=>{
  const {lv,b,bank}=lvMitWahl(),neu=V.alternativeNeu(lv,bank.id,{fest:true});assert.deepEqual([neu.oz,neu.wahl,b.positionen.at(-1).id],['0050',{g:2,n:1},neu.id]);assert.deepEqual(b.positionen.slice(0,4).map(p=>p.oz),['0010','0020','0030','0040']);
  const arten=()=>L.pruefen(lv).filter(p=>p.art==='wahl').map(p=>[p.schwere,p.text]);assert.deepEqual(arten(),[]);
  neu.wahl={g:2,n:0};assert.deepEqual(arten(),[['fehler','Position 01.0040: zwei Ausführungen mit derselben Nummer in einer Gruppe.']]);neu.wahl={g:3,n:1};assert.deepEqual(arten(),[['hinweis','Position 01.0040: Grundposition ohne Wahlposition.'],['hinweis','Position 01.0050: Wahlposition ohne Grundposition.']]);
  neu.wahl={g:'x',n:1};assert.match(arten()[0][1],/ohne gültige Gruppe/);
});
test('GAEB: Zuordnungszahl hin und zurück, in der Reihenfolge des Schemas; der Auftrag sagt, welche Ausführung gilt',()=>{
  const {lv,acc}=lvMitWahl(),wer={name:'Fensterbau Muster',strasse:'Weg 1',plz:'86150',ort:'Musterstadt'},xml=phase=>L.gaebSchreiben(lv,{phase,datum:'2027-02-01',bieter:wer,auftraggeber:wer,auftragsdatum:phase==='X86'?'2027-02-10':''});V.waehle(lv,acc.id);
  for(const phase of ['X81','X83','X84','X86'])for(const m of xml(phase).matchAll(/<Item [^>]*>(.*?)<\/Item>/gs)){
    // nur die Kinder der Position, nicht was darin steckt
    let t=m[1],namen=[];while(t){const k=/^<(\w+)[^>]*>/.exec(t);assert.ok(k,t.slice(0,60));namen.push(k[1]);t=t.slice(t.indexOf('</'+k[1]+'>')+k[1].length+3)}
    const stellen=namen.map(n=>ORDNUNG.indexOf(n));assert.ok(stellen.every((x,i)=>x>=0&&(!i||x>stellen[i-1])),phase+': '+namen.join(' '));
  }
  const z=L.gaebLesen(xml('X83')).lv;assert.deepEqual([...L.allePositionen(z)].map(x=>x.position.wahl),[{g:1,n:0},{g:1,n:1},{g:1,n:2},undefined]);assert.equal(z.wahl,undefined,'in der Aufforderung ist noch nichts gewählt');
  assert.doesNotMatch(xml('X84'),/ALNGroupNo|Accepted/,'ein Angebot nennt sie nicht');assert.match(xml('X86'),/<ALNSerNo>0<\/ALNSerNo><Accepted>BasReject<\/Accepted>[\s\S]*<ALNSerNo>1<\/ALNSerNo><Accepted>AltAccept<\/Accepted>[\s\S]*<ALNSerNo>2<\/ALNSerNo><(?!Accepted)/);
  const x86=L.gaebLesen(xml('X86'));assert.deepEqual(x86.lv.wahl,{1:1});assert.equal(L.text(L.rechne(x86.lv).nettoCent),'9100.00');assert.equal(x86.summe,'9100');
});
test('Preisspiegel: was jede Ausführung bei jedem Bieter mehr kostet, und dass die Wahl die Reihenfolge ändern kann',()=>{
  const {lv,grund,acc,alu}=lvMitWahl(),an=[angebot(lv,'Alfa',{'Fenster F1 in Eiche':'1900','Fenster F1 in Accoya':'2300','Fenster F1 in Holz-Alu':'2500',Innenbank:'50'}),angebot(lv,'Beta',{'Fenster F1 in Eiche':'1950','Fenster F1 in Accoya':'2050','Fenster F1 in Holz-Alu':null,Innenbank:'50'})];
  const kurz=()=>{const ps=P.preisspiegel(lv,an);return {ps,b:ps.bieter.map(b=>[b.name,L.text(b.geprueftCent),b.rang,b.vollstaendig])}};let {ps,b}=kurz();
  assert.deepEqual(b,[['Alfa','8100.00',1,true],['Beta','8300.00',2,true]],'was niemand gewählt hat, muss nicht angeboten sein');assert.match(P.bieterHinweise(ps.bieter[1]).join(' '),/1 Wahlposition ohne Preis \(nicht gewählt\)/);
  assert.deepEqual(ps.wahl[0].varianten.map(v=>[v.n,v.je.map(c=>c===null?null:L.text(c)),v.vorn.map(j=>ps.bieter[j].name)]),[[0,['0.00','0.00'],['Alfa']],[1,['1600.00','400.00'],['Beta']],[2,['2400.00',null],['Alfa']]]);
  V.waehle(lv,acc.id);({ps,b}=kurz());assert.deepEqual(b,[['Alfa','9700.00',2,true],['Beta','8700.00',1,true]]);assert.deepEqual(ps.bieter.map(x=>x.summeAbweichend),[false,false],'die Summe im Angebot rechnet mit den Grundpositionen, daran wird sie gemessen');
  assert.equal(P.lautAngebot(ps),'Summe laut Angebot (mit den Grundpositionen)');const bl=P.blatt(ps,{}),s=bl.zeilen.find(z=>/^Geprüfte Summe/.test(z[1]));assert.deepEqual(bl.zeilen.slice(1,5).map(z=>z[2]),['Grund, ersetzt','Wahl, gewählt','Wahl','']);
  assert.equal(s[1],'Geprüfte Summe netto (ohne Bedarfspositionen und nicht gewählte Wahlpositionen)');assert.equal(s[8].formel,'SUMIFS(I7:I11,$C$7:$C$11,"<>Bedarf",$C$7:$C$11,"<>Wahl",$C$7:$C$11,"<>Grund, ersetzt")');
  assert.equal(bl.zeilen.slice(1,5).filter(z=>!['Bedarf','Wahl','Grund, ersetzt'].includes(z[2])).reduce((n,z)=>n+Number(z[8].wert),0),9700,'die Formel ergibt die geprüfte Summe');
  V.waehle(lv,alu.id);({ps,b}=kurz());assert.deepEqual(b[1].slice(2),[null,false],'gewählt und nicht angeboten: unvollständig');assert.deepEqual(P.hinweise(ps.zeilen.find(z=>z.id===alu.id).werte[1]),['nicht angeboten']);V.waehle(lv,grund.id);
  const gespeichert=V.normalisiere(JSON.parse(JSON.stringify({lv,angebote:an.map((g,i)=>({datei:i+'.x84',gaeb:g}))})));assert.deepEqual(P.preisspiegel(gespeichert.lv,gespeichert.angebote.map(V.angebotZumLesen)).bieter.map(x=>[x.name,x.rang,x.wahlOffen]),[['Alfa',1,0],['Beta',2,1]],'auch nach dem Speichern');
});
test('Bis zum Auftrag: Kosten, Auftrags-LV und Texte rechnen mit der gewählten Ausführung',()=>{
  const {lv,acc}=lvMitWahl(),an=[angebot(lv,'Beta',{'Fenster F1 in Eiche':'1950','Fenster F1 in Accoya':'2050','Fenster F1 in Holz-Alu':null,Innenbank:'50'})];V.waehle(lv,acc.id);const ps=P.preisspiegel(lv,an);
  assert.equal(L.text(D.kostenstand(lv,ps,0).summe.auftragCent),'8700.00');const st=D.auftragsLv(lv,ps,0);assert.deepEqual([...L.allePositionen(st)].map(x=>[x.position.kurztext,x.position.ep]),[['Fenster F1 in Eiche','1950'],['Fenster F1 in Accoya','2050'],['Innenbank','50']],'nicht gewählt und nicht angeboten: nicht im Auftrag');
  assert.match(L.gaebSchreiben(st,{phase:'X86',datum:'2027-02-10',bieter:{name:'Beta'},auftraggeber:{name:'Familie Muster'}}),/AltAccept/);
  assert.deepEqual(B.teilleistungen(lv).map(t=>[t.titel,t.gruppe,t.positionen.length]),[['01 Erdgeschoss','vergleichbar',2],['01 Erdgeschoss (Wahlpositionen, nicht gewählt)','weitere',2]]);
  const e=B.entscheidung({lv,ps,angebote:[{datei:'b.x84',gaeb:an[0]}],vergabe:{vorschlagDatei:'b.x84',begruendung:'',termine:{}},heute:'2027-02-05'}).daten;assert.equal(e.festliegt,'Auftragnehmer und Auftragssumme der VE 07; «Fenster F1 in Accoya» statt «Fenster F1 in Eiche»');assert.match(e.optionen[0].kosten,/8\.700,00 € netto/);
  // Der Vorschlag sagt der Bauherrschaft, wofür sie sich entscheidet; die Aufforderung den Bietern, was eine Wahlposition ist.
  const fall={projekt:{},lv,ps,angebote:an,vorschlag:0,begruendung:'Vollständig und am günstigsten.',plan:{},angaben:{bauvorhaben:'Haus am Hang',bauherrschaft:{name:'Familie Muster',strasse:'Weg 1',plz:'86150',ort:'Musterstadt'},verfahren:'Angebotsanfrage',nebenangebote:'mitHaupt'},termine:{versand:'2027-01-11',angebotsfrist:'2027-02-01',uhrzeit:'12:00',fragenBis:'2027-01-25',bindefrist:'2027-03-01',vorschlag:'2027-02-05',entscheidung:'2027-02-12',auftrag:'2027-02-15',ausfuehrungVon:'2027-05-03',ausfuehrungBis:'2027-06-30'}};
  const text=art=>JSON.stringify(D.dokument(art,fall));assert.match(text('vorschlag'),/Gewählt ist statt 01\.0010 «Fenster F1 in Eiche» die Wahlposition 01\.0020 «Fenster F1 in Accoya»/);assert.match(text('vermerk'),/die Wahlposition 01\.0020/);assert.match(text('aufforderung'),/in der Angebotssumme steht die Grundposition/);
  V.waehle(lv,lv.bereiche[0].positionen[0].id);assert.doesNotMatch(JSON.stringify(D.dokument('vorschlag',{...fall,ps:P.preisspiegel(lv,an)})),/Gewählt ist/);
});
test('Ein Nachlass in Prozent zählt mit, wenn es heißt, wer mit einer Wahlposition vorn liegt',()=>{
  const {lv}=lvMitWahl(),a=angebot(lv,'Alfa',{'Fenster F1 in Eiche':'1900','Fenster F1 in Accoya':'2300','Fenster F1 in Holz-Alu':'2400',Innenbank:'50'}),b=angebot(lv,'Beta',{'Fenster F1 in Eiche':'1950','Fenster F1 in Accoya':'2350','Fenster F1 in Holz-Alu':'2500',Innenbank:'50'}),vorn=ps=>ps.wahl[0].varianten.map(v=>v.vorn.map(j=>ps.bieter[j].name).join());
  assert.deepEqual(vorn(P.preisspiegel(lv,[a,b])),['Alfa','Alfa','Alfa']);b.summen={...b.summen,nachlassProzent:'3'};const ps=P.preisspiegel(lv,[a,b]);assert.deepEqual(vorn(ps),['Beta','Beta','Alfa'],'8.300 − 3 % = 8.051; 9.900 − 3 % = 9.603; 10.500 − 3 % = 10.185 gegen 10.100');
  assert.equal(P.wertung(ps).rang.get(1),1,'die Wertung sagt dasselbe');assert.equal(D.wertung,P.wertung,'eine Regel, an einer Stelle');
});
test('Aus einem anderen LV übernommen, bleiben Grund- und Wahlposition beisammen; eine allein ist eine gewöhnliche Position',()=>{
  const {lv:quelle}=lvMitWahl(),{lv}=lvMitWahl(),z=B.positionenAusLv({lv,quelle});let neu=V.positionenDazu(lv,z.slice(0,2),{});assert.deepEqual(neu.map(p=>p.wahl),[{g:2,n:0},{g:2,n:1}],'eine freie Gruppe');
  neu=V.positionenDazu(lv,[z[1]],{});assert.equal(neu[0].wahl,undefined);assert.deepEqual(L.pruefen(lv).filter(p=>p.art==='wahl'),[]);
});
