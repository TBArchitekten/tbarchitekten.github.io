// Preisspiegel je Position (19.12.2026): Abgleich der Angebote (X84) mit dem LV über die Ordnungszahl, rechnerische
// Prüfung mit den Mengen des LV, Prüfhinweise, Median, Rang, Mischkalkulation, Nachlass in der Datei, Excel-Blatt mit
// Formeln; die Muster-Angebote wie aus dem Skript. Ohne Netz; erfundene Bieter und Preise.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),X=require('../projektdokumente-export.js'),I=require('../kosten-import.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));

// Ein kleines LV: zwei Titel, eine Pauschal-, zwei normale und eine Bedarfsposition.
function testLv(){
  const lv=L.leer({titel:'Test-LV',ve:'99'});
  lv.bereiche=[
    {id:'b1',oz:'',titel:'Allgemein',positionen:[{id:'p1',oz:'',kurztext:'Baustelleneinrichtung',menge:'1',einheit:'psch',ep:'1000',art:'pauschal',kg:'391'}]},
    {id:'b2',oz:'',titel:'Bauteile',positionen:[
      {id:'p2',oz:'',kurztext:'Element A',menge:'10',einheit:'St',ep:'100',art:'normal',kg:'334'},
      {id:'p3',oz:'',kurztext:'Element B',menge:'2.5',einheit:'m',ep:'40',art:'normal',kg:'334'},
      {id:'p4',oz:'',kurztext:'Zulage C',menge:'4',einheit:'St',ep:'25',art:'bedarf',kg:'334'}]}];
  return L.nummerieren(lv);
}
// Angebot in der Form von gaebLesen: je OZ [Menge, EP, GP]; null lässt die Position weg, undefined lässt den Wert weg.
function angebot(name,werte,{summe,summen=null,phase='X84',stufen=null}={}){
  const titel=new Map();
  for(const [oz,w] of Object.entries(werte)){
    if(w===null)continue;
    const [t,p]=oz.split('.');
    if(!titel.has(t))titel.set(t,{id:'t'+t,oz:t,titel:'',positionen:[],bereiche:[]});
    const [menge,ep,gp]=w;
    titel.get(t).positionen.push({id:'q'+oz,oz:p,kurztext:'',menge,einheit:'',art:'normal',...(ep===undefined?{}:{ep}),...(gp===undefined?{}:{gp})});
  }
  return {phase,version:'3.3',bieter:{name,ort:'Musterstadt'},summe:summe??null,summen,lv:{schema:L.SCHEMA,gliederung:{stufen:stufen||[2],position:4},bereiche:[...titel.values()]},warnungen:[]};
}

test('Abgleich: Ordnungszahl ohne führende Nullen, Hinweise je Position, Einheitspreis mit drei Nachkommastellen',()=>{
  const lv=testLv();
  assert.deepEqual([...L.allePositionen(lv)].map(x=>x.oz),['01.0010','02.0010','02.0020','02.0030']);
  assert.equal(P.ozSchluessel('01.0010'),P.ozSchluessel('1.10'));
  assert.notEqual(P.ozSchluessel('01.0010'),P.ozSchluessel('01.0100'));
  // OZ ohne führende Nullen; EP mit drei Nachkommastellen (2,5 m × 40,125 € = 100,3125 € → 100,31 €) ist kein Rechenfehler.
  const a=P.abgleich(lv,angebot('Bieter Eins',{'1.10':['1','900','900'],'2.10':['10','95','950'],'2.20':['2.5','40.125','100.31'],'2.30':['4','20','80']}));
  assert.equal(a.gefunden,4);assert.equal(a.fehlen,0);assert.deepEqual(a.fremd,[]);
  assert.equal(a.geprueftCent,195031n,'900 + 950 + 100,31; Bedarf nicht in der Summe');
  assert.equal(a.bedarfCent,8000n);
  assert.deepEqual([...a.jeId.values()].map(z=>z.flags),[[],[],[],[]]);
  // Fehlt, ohne Preis, Nullpreis, Minuspreis, Menge geändert, Rechenfehler (über 1 Cent), Bedarf ohne Prüfung des GP.
  const b=P.abgleich(lv,angebot('Bieter Zwei',{'01.0010':['1','0','0'],'02.0010':['9','100','900'],'02.0020':['2.5','40','99.99'],'02.0030':['4','-5','0'],'03.0010':['1','1','1']}));
  const f=id=>b.jeId.get(id).flags;
  assert.deepEqual(f('p1'),['null']);
  assert.deepEqual(f('p2'),['menge'],'GP 900 passt zu seiner Menge 9; geprüft wird mit 10');
  assert.equal(b.jeId.get('p2').gpCent,100000n);
  assert.deepEqual(f('p3'),[],'1 Cent Abweichung ist Rundung');
  assert.deepEqual(f('p4'),['minus'],'Bedarfsposition: GP 0 im Angebot ist kein Rechenfehler');
  assert.deepEqual(b.fremd,['3.10']);
  const c=P.abgleich(lv,angebot('Bieter Drei',{'01.0010':['1',undefined],'02.0010':['10','100','999'],'02.0020':null,'02.0030':['4','25','100']}));
  assert.deepEqual(c.jeId.get('p1').flags,['ohnePreis']);
  assert.deepEqual(c.jeId.get('p2').flags,['rechen']);
  assert.equal(c.jeId.get('p2').details.angebotCent,99900n);assert.equal(c.jeId.get('p2').details.gerechnetCent,100000n);
  assert.deepEqual(c.jeId.get('p3').flags,['fehlt']);
  assert.equal(c.fehlen,1);assert.equal(c.ohnePreis,1);
  assert.match(P.hinweise(c.jeId.get('p2')).join(),/Rechenfehler: Gesamtbetrag im Angebot 999,00 €, gerechnet 1\.000,00 € \(es gilt der Einheitspreis\)/);
  assert.equal(P.hinweise(b.jeId.get('p2'),{einheit:'St'})[0],'Menge im Angebot 9 St');
  assert.equal(P.epText(40125n),'40,125 €');assert.equal(P.epText(-5000n),'−5,00 €');assert.equal(P.epText(1580000n),'1.580,00 €');
});

test('Annehmbar: nur Angebote mit Preisen, die zum LV passen',()=>{
  const lv=testLv();
  const ohne=angebot('X',{'01.0010':['1',undefined]},{phase:'X83'});
  assert.match(P.annehmbar(lv,ohne).grund,/kein Angebot \(X83, ohne Einheitspreise\)/);
  const fremd=angebot('Y',{'05.0010':['1','1'],'05.0020':['1','1'],'05.0030':['1','1'],'02.0010':['10','1']});
  assert.match(P.annehmbar(lv,fremd).grund,/passt nicht zu diesem LV: 1 von 4 Positionen gefunden/);
  const x86=angebot('Z',{'01.0010':['1','1000'],'02.0010':['10','100'],'02.0020':['2.5','40'],'02.0030':['4','25'],'09.0010':['1','1']},{phase:'X86'});
  // Gleiche Gliederung, andere Mengen: ein anderes LV.
  const anders=angebot('W',{'01.0010':['1','1000'],'02.0010':['12','100'],'02.0020':['7','40'],'02.0030':['9','25']});
  assert.match(P.annehmbar(lv,anders).grund,/bei 3 von 4 Positionen weichen die Mengen ab/);
  const ok=P.annehmbar(lv,x86);
  assert.equal(ok.ok,true);
  assert.deepEqual(ok.warnungen,['Austauschphase X86, gelesen als Angebot.','1 Position im Angebot steht nicht im LV: 9.10.']);
});

test('Preisspiegel: Median ab drei Preisen, Rang nur für vollständige Angebote, gleicher Rang, Abstand, Mischkalkulation',()=>{
  const lv=testLv();
  const voll=(n,a,b,c,d,extra={})=>angebot(n,{'01.0010':['1',a],'02.0010':['10',b],'02.0020':['2.5',c],'02.0030':['4',d],...extra});
  // Zwei Angebote: kein Median, keine Auffälligkeit zum Median.
  let ps=P.preisspiegel(lv,[voll('A','1000','100','40','25'),voll('B','3000','50','40','25')]);
  assert.ok(ps.zeilen.filter(z=>z.typ==='position').every(z=>z.medianM===null&&z.werte.every(w=>!w.flags.length)));
  assert.deepEqual(ps.zeilen.map(z=>z.typ),['titel','position','titel','position','position','position']);
  // Vier Angebote; D: zwei Positionen weit über, zwei weit unter dem Median → Mischkalkulation; E unvollständig.
  ps=P.preisspiegel(lv,[voll('A','1000','100','40','25'),voll('B','1100','105','42','26'),voll('C','1000','100','40','25'),
    voll('D','2500','60','90','10'),angebot('E',{'01.0010':['1','1000'],'02.0010':['10','100'],'02.0020':['2.5',undefined],'02.0030':['4','25']})]);
  const z=ps.zeilen.find(x=>x.id==='p1');
  assert.equal(z.medianM,1000000n);assert.equal(z.minM,1000000n);
  assert.deepEqual(z.werte.map(w=>w.flags),[[],[],[],['ueber'],[]]);
  assert.equal(z.werte[3].abMedian,150);
  const [A,B,C,D,E]=ps.bieter;
  assert.equal(A.geprueftCent,210000n);assert.equal(C.geprueftCent,210000n);
  assert.equal(A.rang,1);assert.equal(C.rang,1,'gleiche Summe, gleicher Rang');
  assert.equal(B.rang,3);assert.equal(D.rang,4);assert.equal(E.rang,null);
  assert.equal(E.vollstaendig,false);assert.equal(E.ohnePreis,1);
  assert.equal(D.mischkalkulation,true);assert.equal(D.ueber,2);assert.equal(D.unter,2);
  assert.equal(A.mischkalkulation,false);
  // B: 1.100 + 10 × 105 + 2,5 × 42 = 2.255,00 € gegen das bepreiste LV 2.100,00 € → +7,4 %.
  assert.equal(A.abweichungLv,0);assert.equal(B.geprueftCent,225500n);assert.equal(B.abweichungLv,7.4);
  // Abstand des günstigsten zum nächsten: (B − A) / B = 155,00 / 2.255,00 = 6,9 %; unter 10 % kein Hinweis.
  assert.equal(A.abstandNaechster,6.9);assert.equal(C.abstandNaechster,6.9);assert.equal(B.abstandNaechster,null);
  assert.ok(!P.bieterHinweise(A).some(h=>/nächsten Angebot/.test(h)));
  assert.match(P.bieterHinweise(D).join(' · '),/Hinweis auf Mischkalkulation: 2 Positionen mehr als 30 % über, 2 Positionen mehr als 30 % unter dem Median/);
  assert.match(P.bieterHinweise(E).join(),/unvollständig: 1 Position ohne Preis/);
  assert.throws(()=>P.preisspiegel(lv,Array.from({length:9},(_,i)=>voll('N'+i,'1','1','1','1'))),/Höchstens 8 Angebote/);
});

test('GAEB: Nachlass und Summen eines Angebots werden gelesen, der Preisspiegel nennt sie',()=>{
  const lv=testLv(),st=JSON.parse(JSON.stringify(lv));
  for(const {position:p} of L.allePositionen(st))p.ep=String(Number(p.ep)*0.9);
  let xml=L.gaebSchreiben(st,{phase:'X84',datum:'2027-01-15',bieter:{name:'Bieter Nachlass',strasse:'Beispielweg 1',plz:'00000',ort:'Musterstadt'}});
  xml=xml.replace(/(<BoQInfo>.*<Totals><Total>)([^<]+)(<\/Total>)/,(m,a,b,c)=>a+b+c+'<DiscountPcnt>3</DiscountPcnt><TotAfterDisc>1833.30</TotAfterDisc>');
  const g=L.gaebLesen(xml);
  assert.equal(g.summe,'1890');
  assert.deepEqual(g.summen,{total:'1890',nachlassProzent:'3',nachlassBetrag:null,nachNachlass:'1833.3',netto:null,brutto:null});
  const ps=P.preisspiegel(lv,[g]);
  assert.equal(ps.bieter[0].geprueftCent,189000n);assert.equal(ps.bieter[0].summeAbweichend,false);
  assert.match(P.bieterHinweise(ps.bieter[0]).join(),/Nachlass laut Datei 3 % \(1\.833,30 € danach\): für die Wertung prüfen/);
});

test('Muster-Angebote: Dateien wie aus dem Skript, mit den beabsichtigten Fällen',async()=>{
  const {ANGEBOTE,INDEX:IDX}=await import('../scripts/lv-muster/angebote.mjs');
  assert.deepEqual(INDEX,JSON.parse(JSON.stringify(IDX)),'index.json aus dem Skript');
  assert.equal(ANGEBOTE.length,7);
  for(const a of ANGEBOTE)assert.equal(read('app/data/lv-muster-angebote/'+a.datei),a.xml,a.datei+' aus dem Skript');
  const ergebnis=ve=>{
    const lv=MUSTER.lvs.find(x=>x.ve===ve);
    const an=INDEX.angebote.filter(a=>a.ve===ve).map(a=>L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)));
    for(const g of an){assert.equal(g.phase,'X84');assert.deepEqual(P.annehmbar(lv,g),{ok:true,warnungen:[]})}
    if(ve==='05'){
      const anderes=L.gaebLesen(read('app/data/lv-muster-angebote/VE16_Muster-Bieter-E.x84'));
      assert.match(P.annehmbar(lv,anderes).grund,/passt nicht zu diesem LV: 9 von 22 Positionen gefunden/);
    }
    return P.preisspiegel(lv,an);
  };
  const ve05=ergebnis('05'),b=Object.fromEntries(ve05.bieter.map(x=>[x.name.slice(-1),x]));
  assert.deepEqual(ve05.bieter.map(x=>[x.name,x.rang]),[['Muster-Bieter A',2],['Muster-Bieter B',3],['Muster-Bieter C',1],['Muster-Bieter D',null]]);
  assert.equal(b.C.mischkalkulation,true);assert.equal(b.C.nullpreise,1);assert.equal(b.C.abstandNaechster,13.2);
  assert.equal(b.B.rechenfehler,1);assert.equal(b.B.summeAbweichend,true);assert.equal(b.B.nachlass.prozent,'2');
  assert.equal(b.D.vollstaendig,false);assert.equal(b.D.mengen,1);assert.equal(b.D.ohnePreis,1);
  assert.equal(b.A.rechenfehler+b.A.ueber+b.A.unter+b.A.mengen,0,'A ist sauber');
  assert.equal(L.euro(b.C.geprueftCent),'200.444,60 €');
  const ve16=ergebnis('16');
  assert.deepEqual(ve16.bieter.map(x=>[x.name,x.rang]),[['Muster-Bieter E',2],['Muster-Bieter F',1],['Muster-Bieter G',3]]);
  assert.match(P.bieterHinweise(ve16.bieter[1]).join(),/15,9 % unter dem nächsten Angebot: Angemessenheit der Preise prüfen \(VOB\/A § 16d Abs\. 1\)/);
  // Datum der Angebote: die Angebotsabgabe im Muster-Vergabeterminplan; erfundene Bieter, keine Marken.
  assert.deepEqual([...new Set(INDEX.angebote.map(a=>a.ve+' '+a.datum))],['05 2027-08-30','16 2028-04-25']);
  assert.ok(INDEX.angebote.every(a=>/^Muster-Bieter [A-G]$/.test(a.bieter)));
  assert.doesNotMatch(ANGEBOTE.map(a=>a.xml).join(''),/[®™]/);
});

test('Excel: Blatt mit Formeln für Gesamtbeträge und Summen, Beträge mit zwei Nachkommastellen',async()=>{
  const lv=MUSTER.lvs.find(x=>x.ve==='16');
  const an=INDEX.angebote.filter(a=>a.ve==='16').map(a=>L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)));
  const ps=P.preisspiegel(lv,an),bl=P.blatt(ps,{projekt:'Muster · Muster-Villa',stand:'19.12.2026'});
  assert.deepEqual(bl.koepfe.slice(0,9),['OZ','Leistung','Art','Menge','Einheit','EP bepreistes LV','GP bepreistes LV','EP Muster-Bieter E','GP Muster-Bieter E']);
  const pos=bl.zeilen[1];
  assert.deepEqual(pos.slice(0,6),['01.0010','Baustelleneinrichtung','Pauschal',1,'psch',{betrag:1500}]);
  assert.deepEqual(pos[8],{formel:'ROUND(D8*H8,2)',wert:'1545',betrag:true});
  const summe=bl.zeilen.find(z=>z[1]==='Geprüfte Summe netto (ohne Bedarfspositionen)');
  assert.equal(summe[8].formel,'SUMIF($C$7:$C$18,"<>Bedarf",I7:I18)');
  const bytes=X.xlsx(bl,new Date('2026-12-19T08:00:00Z'));
  const zip=await I.zipDateien(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  assert.match(await zip.text('xl/styles.xml'),/<numFmt numFmtId="165" formatCode="#,##0\.00"\/>/);
  const sheet=await zip.text('xl/worksheets/sheet1.xml');
  assert.match(sheet,/<c r="F8" s="9"><v>1500<\/v><\/c>/);
  assert.match(sheet,/<c r="I8" s="10"><f>ROUND\(D8\*H8,2\)<\/f><v>1545<\/v><\/c>/);
  const zeilen=(await I.leseXlsxBlaetter(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)))[0].zeilen;
  const s=zeilen.find(r=>r[1]==='Geprüfte Summe netto (ohne Bedarfspositionen)');
  assert.deepEqual([s[6],s[8],s[10],s[12]],['57050','58632','49325','64238']);
  assert.deepEqual(zeilen.find(r=>/^Rang/.test(r[1])).filter(Boolean).slice(1),['2','1','3']);
});

test('Seite: Preisspiegel im LV-Werkzeug, Angebote mehrfach öffnen, Muster-Angebote, Skripte in der Reihenfolge',()=>{
  const html=read('lv.html'),js=read('lv.js');
  assert.match(html,/<input type="file" id="lvAngebote" class="lv-datei" multiple accept="\.x84,/);
  for(const act of ['preisspiegel','zumlv','angebote','musterangebote','pssicht','psexcel'])assert.ok(js.includes("act==='"+act+"'"),act);
  // Seit Baustein 5: …&preisspiegel=muster und …&vergabe=muster laden die Muster-Angebote.
  assert.match(js,/const ziel=q\.has\('vergabe'\)\?'vergabe':q\.has\('preisspiegel'\)\?'preisspiegel':'';/);
  assert.match(js,/if\(q\.get\(ziel\)==='muster'\)await ladeMusterAngebote\(\)/);
  assert.match(js,/'gilt der Einheitspreis \(nach dem Vorbild der VOB\/A § 16c Abs\. 2\)\. /);
  assert.match(read('projektdokumente.html'),/projektdokumente-export\.js\?v=office6/);
});
