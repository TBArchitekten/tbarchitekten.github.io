// TBA Office · Leistungsverzeichnis (19.12.2026): Rechnen in Cent, OZ, Prüfung, Kostenkontrolle, GAEB DA XML 3.3
// schreiben (X81, X83, X84) und lesen, Muster-LVs der Muster-Villa, Einbindung als Werkzeug. Alle Daten sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js');
const {MUSTER}=await import('../scripts/lv-muster/muster.mjs');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));

function beispiel(){
  const lv=L.leer({titel:'Testgewerk',ve:'07',gewerke:['FA']});
  lv.projekt={name:'Testvilla',nummer:'T-1'};
  lv.bereiche=[
    {id:'b1',titel:'Erster Titel',positionen:[
      {id:'p1',kurztext:'Position A',langtext:'Zeile eins\nZeile zwei & «drei» <vier>',menge:'12',einheit:'St',ep:'1850,00',kg:'335'},
      {id:'p2',kurztext:'Position B',menge:'2,5',einheit:'m²',ep:'86,335',kg:'335'},
      {id:'p3',kurztext:'Bedarf C',menge:'4',einheit:'h',ep:'60',art:'bedarf',kg:'335'}]},
    {id:'b2',titel:'Zweiter Titel',positionen:[{id:'p4',kurztext:'Pauschale D',menge:'1',einheit:'psch',ep:'2500',art:'pauschal',kg:'391'}]}
  ];
  return L.nummerieren(lv);
}

test('Zahlen und Rechnen: Cent als BigInt, kaufmännisch gerundet, Bedarfspositionen nicht in der Summe',()=>{
  assert.equal(L.dezimal('1.234,56'),'1234.56');assert.equal(L.dezimal('1234.5'),'1234.5');assert.equal(L.dezimal(''),null);
  assert.equal(L.dezimal('12a'),undefined);assert.equal(L.skaliert('86.335',2),8634n);assert.equal(L.skaliert('-0.005',2),-1n);
  const lv=beispiel(),r=L.rechne(lv);
  assert.equal(r.positionen.get('p1').gpCent,2220000n);
  assert.equal(r.positionen.get('p2').gpCent,21585n,'2,5 × 86,34 = 215,85');
  assert.equal(r.positionen.get('p3').inSumme,false);
  assert.equal(r.nettoCent,2220000n+21585n+250000n);assert.equal(r.bedarfCent,24000n);
  assert.equal(r.ustCent,(r.nettoCent*19n+50n)/100n);assert.equal(r.bruttoCent,r.nettoCent+r.ustCent);
  assert.equal(r.bereiche.get('b1'),2241585n);assert.equal(L.euro(r.nettoCent),'24.915,85 €');
  delete lv.bereiche[0].positionen[1].ep;assert.equal(L.rechne(lv).ohnePreis,1);
});

test('Ordnungszahlen und Prüfung des LV',()=>{
  const lv=beispiel();
  assert.deepEqual(lv.bereiche.map(b=>b.oz),['01','02']);
  assert.deepEqual(lv.bereiche[0].positionen.map(p=>p.oz),['0010','0020','0030']);
  assert.deepEqual([...L.allePositionen(lv)].map(x=>x.oz),['01.0010','01.0020','01.0030','02.0010']);
  assert.deepEqual(L.pruefen(lv),[]);
  const kaputt=clone(lv);
  Object.assign(kaputt.bereiche[0].positionen[1],{oz:'0010',kurztext:'',menge:'0',einheit:'Stück',kg:'99'});
  kaputt.bereiche[1].positionen[0].einheit='St';
  const t=L.pruefen(kaputt).map(p=>p.art+':'+p.schwere);
  for(const a of ['oz:fehler','text:fehler','menge:fehler','einheit:fehler','kg:fehler','einheit:hinweis'])assert.ok(t.includes(a),a+' in '+t.join());
  assert.ok(L.pruefen({...lv,schema:'x'}).some(p=>p.art==='schema'));
  const lang=clone(lv);lang.bereiche[0].positionen[0].kurztext='x'.repeat(71);
  assert.ok(L.pruefen(lang).some(p=>p.art==='text'&&p.schwere==='hinweis'));
});

test('Kostenkontrolle: bepreistes LV je Kostengruppe gegen die Vorgaben',()=>{
  const k=L.kostenkontrolle(beispiel(),{'335':'25000','391':'2000','334':'1000'});
  assert.deepEqual(k.map(x=>[x.kg,x.lvCent,x.vorgabeCent,x.abweichungCent,x.prozent]),
    [['334',0n,100000n,-100000n,-100],['335',2241585n,2500000n,-258415n,-10.34],['391',250000n,200000n,50000n,25]]);
});

test('GAEB X83: Namensraum 3.3, Reihenfolge der Elemente, keine Preise, Texte maskiert',()=>{
  const x=L.gaebSchreiben(beispiel(),{phase:'X83',datum:'2026-12-19'});
  assert.match(x,/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<GAEB xmlns="http:\/\/www\.gaeb\.de\/GAEB_DA_XML\/DA83\/3\.3">/);
  assert.match(x,/<GAEBInfo><Version>3\.3<\/Version><VersDate>2021-05<\/VersDate><Date>2026-12-19<\/Date><ProgSystem>/);
  assert.match(x,/<DP>83<\/DP>/);
  assert.match(x,/<BoQInfo><Name>VE 07<\/Name><LblBoQ>Testgewerk<\/LblBoQ><Date>2026-12-19<\/Date><OutlCompl>AllTxt<\/OutlCompl><BoQBkdn><Type>BoQLevel<\/Type><Length>2<\/Length><Num>Yes<\/Num><\/BoQBkdn><BoQBkdn><Type>Item<\/Type><Length>4<\/Length><Num>Yes<\/Num><\/BoQBkdn><\/BoQInfo>/);
  assert.doesNotMatch(x,/<UP>|<IT>|<Totals>|<CTR>/);
  assert.match(x,/<Item ID="I_\d+" RNoPart="0030"><Provis>WithoutTotal<\/Provis><Qty>4\.000<\/Qty><QU>h<\/QU><Description>/);
  assert.match(x,/<Item ID="I_\d+" RNoPart="0010"><LumpSumItem>Yes<\/LumpSumItem><Qty>1\.000<\/Qty><QU>psch<\/QU>/);
  assert.match(x,/<Text><p><span>Zeile eins<\/span><\/p><p><span>Zeile zwei &amp; «drei» &lt;vier&gt;<\/span><\/p><\/Text><\/DetailTxt><OutlineText><OutlTxt><TextOutlTxt><p><span>Position A<\/span><\/p>/);
  // Jede Position: Qty vor QU vor Description; Kennungen eindeutig.
  for(const it of x.match(/<Item [^>]*>.*?<\/Item>/g)){
    const i=it.indexOf('<Qty>'),j=it.indexOf('<QU>'),k=it.indexOf('<Description>');
    assert.ok(i>0&&i<j&&j<k,it.slice(0,80));
  }
  const ids=[...x.matchAll(/ ID="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
  assert.match(L.gaebSchreiben(beispiel(),{phase:'X81',datum:'2026-12-19'}),/DA81\/3\.3[\s\S]*<DP>81<\/DP>/);
  // Seit dem 19.12.2026 auch X86 (Auftrag); X85 (Nebenangebot) schreibt das Office nicht.
  assert.throws(()=>L.gaebSchreiben(beispiel(),{phase:'X85',datum:'2026-12-19'}),/X81, X83, X84 oder X86/);
  assert.throws(()=>L.gaebSchreiben(beispiel(),{phase:'X86',datum:'2026-12-19'}),/braucht es Auftraggeber und Auftragnehmer/);
  assert.throws(()=>L.gaebSchreiben(beispiel(),{phase:'X83'}),/Datum/);
  const kaputt=beispiel();kaputt.bereiche[0].positionen[0].einheit='';
  assert.throws(()=>L.gaebSchreiben(kaputt,{phase:'X83',datum:'2026-12-19'}),/Fehler/);
});

test('GAEB X84: Bieter, Einheitspreise, Gesamtbeträge und Summen; lesen ergibt dieselben Zahlen',()=>{
  const lv=beispiel();
  const x=L.gaebSchreiben(lv,{phase:'X84',datum:'2026-12-19',bieter:{name:'Bieter A',strasse:'Weg 1',plz:'86150',ort:'Augsburg'}});
  assert.match(x,/<Award>\n  <DP>84<\/DP>\n  <AwardInfo><Cur>EUR<\/Cur><CurLbl>Euro<\/CurLbl><\/AwardInfo>\n  <CTR><Address><Name1>Bieter A<\/Name1>/);
  assert.doesNotMatch(x,/<QU>|<LblTx>|<Provis>|<LumpSumItem>|<Description>/);
  assert.match(x,/<Item ID="I_\d+" RNoPart="0020"><Qty>2\.500<\/Qty><UP>86\.34<\/UP><IT>215\.85<\/IT><\/Item>/);
  assert.match(x,/<BoQInfo><Name>VE 07<\/Name><BoQBkdn>.*<Totals><Total>24915\.85<\/Total><\/Totals><\/BoQInfo>/);
  const g=L.gaebLesen(x);
  assert.equal(g.phase,'X84');assert.equal(g.version,'3.3');assert.equal(g.bieter.name,'Bieter A');assert.equal(g.summe,'24915.85');
  const p=[...L.allePositionen(g.lv)].map(({position:q,oz})=>[oz,q.menge,q.ep,q.gp]);
  assert.deepEqual(p,[['01.0010','12','1850','22200'],['01.0020','2.5','86.34','215.85'],['01.0030','4','60','240'],['02.0010','1','2500','2500']]);
  assert.equal(g.lv.bereiche[0].summe,'22415.85');
  const ohne=beispiel();delete ohne.bereiche[0].positionen[0].ep;
  assert.throws(()=>L.gaebSchreiben(ohne,{phase:'X84',datum:'2026-12-19'}),/Einheitspreis/);
});

test('GAEB lesen: Rundweg X83, Präfixe, CDATA, Entitäten, zwei Titelebenen; DOCTYPE und kaputtes XML abgelehnt',()=>{
  const lv=beispiel(),g=L.gaebLesen(L.gaebSchreiben(lv,{phase:'X83',datum:'2026-12-19'}));
  assert.equal(g.phase,'X83');assert.deepEqual(g.warnungen,[]);
  assert.deepEqual(g.lv.bereiche.map(b=>[b.oz,b.titel]),[['01','Erster Titel'],['02','Zweiter Titel']]);
  const a=[...L.allePositionen(lv)].map(({position:p,oz})=>[oz,p.kurztext,p.langtext||'',L.dezimal(p.menge),p.einheit,p.art||'normal']);
  const b=[...L.allePositionen(g.lv)].map(({position:p,oz})=>[oz,p.kurztext,p.langtext||'',p.menge,p.einheit,p.art]);
  assert.deepEqual(b,a);
  const fremd=`<?xml version="1.0" encoding="UTF-8"?>
<!-- von einem anderen Programm -->
<g:GAEB xmlns:g='http://www.gaeb.de/GAEB_DA_XML/DA84/3.2'>
 <g:GAEBInfo><g:Version>3.2</g:Version></g:GAEBInfo>
 <g:Award><g:DP>84</g:DP><g:CTR><g:Address><g:Name1>Bau &amp; Co</g:Name1></g:Address></g:CTR>
  <g:BoQ ID='B1'><g:BoQInfo><g:Name>LV</g:Name><g:BoQBkdn><g:Type>BoQLevel</g:Type><g:Length>2</g:Length></g:BoQBkdn><g:BoQBkdn><g:Type>BoQLevel</g:Type><g:Length>2</g:Length></g:BoQBkdn><g:BoQBkdn><g:Type>Item</g:Type><g:Length>3</g:Length></g:BoQBkdn></g:BoQInfo>
  <g:BoQBody><g:BoQCtgy ID='C1' RNoPart='01'><g:LblTx><g:p><g:span><![CDATA[Rohbau <außen>]]></g:span></g:p></g:LblTx><g:BoQBody>
   <g:BoQCtgy ID='C2' RNoPart='02'><g:LblTx><g:p><g:span>Mauerwerk</g:span></g:p></g:LblTx><g:BoQBody><g:Itemlist>
    <g:Item ID='I1' RNoPart='010'><g:Qty>10.5</g:Qty><g:UP>49.9</g:UP><g:IT>523.95</g:IT></g:Item>
    <g:MarkupItem ID='M1' RNoPart='020'/>
   </g:Itemlist></g:BoQBody></g:BoQCtgy></g:BoQBody></g:BoQCtgy></g:BoQBody></g:BoQ></g:Award></g:GAEB>`;
  const h=L.gaebLesen(fremd);
  assert.equal(h.phase,'X84');assert.equal(h.version,'3.2');assert.equal(h.bieter.name,'Bau & Co');
  assert.deepEqual(h.lv.gliederung,{stufen:[2,2],position:3});
  assert.equal(h.lv.bereiche[0].titel,'Rohbau <außen>');
  assert.deepEqual([...L.allePositionen(h.lv)].map(x=>[x.oz,x.position.menge,x.position.ep,x.position.gp]),[['01.02.010','10.5','49.9','523.95']]);
  assert.ok(h.warnungen.some(w=>/Zuschlagsposition/.test(w)));
  assert.throws(()=>L.gaebLesen('<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "b">]><GAEB/>'),/DOCTYPE/);
  assert.throws(()=>L.gaebLesen('<GAEB><Award></GAEB>'),/Unerwartetes Ende|unvollständig/);
  assert.throws(()=>L.gaebLesen('<x/>'),/Keine GAEB/);
  assert.throws(()=>L.gaebLesen('<GAEB><Award><DP>83</DP></Award></GAEB>'),/kein Leistungsverzeichnis/);
});

test('Muster-LVs der Muster-Villa: aus dem Skript, ohne Fehler, bepreist, mit Kostenvorgaben',()=>{
  const daten=JSON.parse(read('app/data/lv-muster-v0.1.json'));
  assert.deepEqual(daten,JSON.parse(JSON.stringify(MUSTER)));
  assert.deepEqual(daten.lvs.map(l=>l.ve),['05','16']);
  for(const lv of daten.lvs){
    assert.deepEqual(L.pruefen(lv).filter(p=>p.schwere==='fehler'),[],'VE '+lv.ve);
    const r=L.rechne(lv);assert.equal(r.ohnePreis,0);assert.ok(r.nettoCent>0n);
    assert.ok(Object.keys(lv.kostenvorgaben).length>=1);
    for(const {position:p} of L.allePositionen(lv)){assert.ok(p.langtext.length>20,p.kurztext);assert.match(p.herkunft.text,/erfunden/)}
    const g=L.gaebLesen(L.gaebSchreiben(lv,{phase:'X83',datum:'2026-12-19'}));
    assert.equal([...L.allePositionen(g.lv)].length,[...L.allePositionen(lv)].length);
  }
  assert.doesNotMatch(JSON.stringify(daten),/[®™]/,'keine Marken');
});

test('Werkzeug: eigene Seite mit Tokens zuerst, Karte unter Werkzeuge, im Werkzeugrahmen erlaubt',()=>{
  const html=read('lv.html'),js=read('lv.js'),shell=read('app/shell.js'),op=read('app/office-projects.js'),wz=read('app/office-werkzeug.js');
  assert.ok(html.indexOf('shared/minds-design-tokens.css')<html.indexOf('kostenberechnung.css'));
  assert.match(html,/<script src="\.\/lv-kern\.js\?v=4"><\/script>\n<script src="\.\/preisspiegel-kern\.js\?v=2"><\/script>\n<script src="\.\/vergabe-dokumente\.js\?v=4"><\/script>\n<script src="\.\/vergabe-stand\.js\?v=7"><\/script>\n<script src="\.\/vergabe\.js\?v=3"><\/script>\n<script src="\.\/kostenvergleich-kern\.js\?v=office6"><\/script>\n<script src="\.\/kosten-rechnen\.js\?v=office10"><\/script>\n<script src="\.\/rechenweg-feld\.js\?v=2"><\/script>\n<script src="\.\/vergabe-bruecken\.js\?v=7"><\/script>\n<script src="\.\/lv-schnittstellen\.js\?v=1"><\/script>\n<script src="\.\/projektdokumente-export\.js\?v=office8"><\/script>\n<script src="\.\/modell-verweis\.js\?v=2"><\/script>\n<script src="\.\/lv\.js\?v=20"><\/script>/);
  assert.match(js,/const IM_REITER=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/);
  assert.match(js,/const MUSTER_URL='\.\/app\/data\/lv-muster-v0\.1\.json\?v=3',ANGEBOTE_ORDNER='\.\/app\/data\/lv-muster-angebote\/',ANGEBOTE_V='\?v=1';/);
  assert.match(shell,/id="officeToolsLV" aria-label="Leistungsverzeichnis öffnen"/);
  assert.match(op,/getElementById\('officeToolsLV'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/lv\.html'\)\);/);
  // Seit 20.12.2026 folgt die Anleitung LPH 5 in derselben Liste.
  assert.match(wz,/const SEITEN=new Set\(\[[^\]]*'lv\.html'[^\]]*'vergabe-hilfe\.html'/); // welche Seiten es insgesamt sind, prüft office-werkzeug.test.mjs
  assert.doesNotMatch(read('lv.css'),/#[0-9a-f]{3,6}\b|rgb\(/i,'Farben nur aus den Tokens');
});
