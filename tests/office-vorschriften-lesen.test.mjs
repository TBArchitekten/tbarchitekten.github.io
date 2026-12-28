// Vorschriften lesen: Aus dem amtlichen XML (Bayern), dem nächtlichen Abzug des Bundesrechts (Markdown) und dem Gesetzblatt (Baden-Württemberg)
// wird dieselbe Form. Geprüft mit erfundenen Gesetzen; wie die amtlichen Texte Wort für Wort verglichen wurden, steht in docs/technik/VORSCHRIFTEN.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ausByrecht,ausMarkdown,ausZip,auswahl,baum,hoch,tief,volltext} from '../supabase/functions/office-vorschriften/lesen.mjs';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {createRequire} from 'node:module';
const FACH=new Set(createRequire(import.meta.url)('../vorschriften-kern.js').FACH.map(x=>x[0]));

const absatz=(nr,text)=>`<jurAbsatz><absatz.nr>${nr?'('+nr+')':''}</absatz.nr><absatz.text>${text}</absatz.text></jurAbsatz>`;
const norm=(nr,titel,absaetze)=>`<einzelnorm><para.nr>${nr}</para.nr><para.titel>${titel}</para.titel>${absaetze}</einzelnorm>`;
const xml=(rumpf,{inkraft='2026-05-01',verlauf='',annex=''}={})=>`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE byrecht-norm SYSTEM "x.dtd" [ <!ENTITY a "b"> ]>
<byrecht-norm><kopf><angaben.versabh><inkraft>${inkraft}</inkraft></angaben.versabh></kopf><rumpf><normzitat>Musterordnung in der Fassung vom 1. Mai 2020</normzitat>
<aenderungsverlauf><ul>${verlauf}</ul></aenderungsverlauf>${rumpf}</rumpf>${annex}</byrecht-norm>`;

test('Bayern: Artikel, Absätze, Sätze, Aufzählungen, Hochgestelltes und Gliederung',()=>{
  const v=ausByrecht(xml(`<gliederung><gliederung.titel>Dritter Teil Bauliche Anlagen</gliederung.titel><gliederung><gliederung.titel>Abschnitt V Rettungswege</gliederung.titel>
    ${norm('Art. 31','Erster und zweiter<br/>Rettungsweg',absatz('1','<p><satz.nr>1</satz.nr>Zwei  Wege\n je Geschoss. <satz.nr>2</satz.nr>Bis 400 m<sup>2</sup> genügt einer &amp; der CO<sub>2</sub>-Melder:</p><ul><li><symbol>1.</symbol><p>bei Treppen,</p><ul><li><symbol>a)</symbol><p>außen,</p></li></ul></li><li><symbol>2.</symbol><p>bei Fenstern <verweis.norm>Art. 35</verweis.norm>.</p></li></ul><p>im Übrigen nicht.</p>'))}
    ${norm('Art. 32a','(aufgehoben)','')}</gliederung></gliederung>`),{heute:'2026-12-25'});
  assert.equal(v.giltAb,'2026-05-01');assert.equal(v.stand,'Musterordnung in der Fassung vom 1. Mai 2020');assert.deepEqual(v.angekuendigt,[]);
  const [a,b]=v.teile;
  assert.deepEqual([a.schluessel,a.nr,a.titel,a.gliederung],['31','Art. 31','Erster und zweiter Rettungsweg',['Dritter Teil Bauliche Anlagen','Abschnitt V Rettungswege']]);
  assert.deepEqual(a.inhalt,[['a','1',[['p','⟨1⟩Zwei Wege je Geschoss. ⟨2⟩Bis 400 m² genügt einer & der CO₂-Melder:'],['l',[['1.',[['p','bei Treppen,'],['l',[['a)',[['p','außen,']]]]]]],['2.',[['p','bei Fenstern Art. 35.']]]]],['p','im Übrigen nicht.']]]]);
  assert.equal(a.volltext,'(1) Zwei Wege je Geschoss. Bis 400 m² genügt einer & der CO₂-Melder:\n1. bei Treppen,\n  a) außen,\n2. bei Fenstern Art. 35.\nim Übrigen nicht.');
  assert.equal(volltext(a.inhalt).split('\n')[0],'(1) ¹Zwei Wege je Geschoss. ²Bis 400 m² genügt einer & der CO₂-Melder:');
  assert.deepEqual([b.schluessel,b.titel,b.inhalt.length],['32a','(aufgehoben)',0]);
});

test('Bayern: Tabellen, Fußnoten und Anlagen; ohne Unterschrift am Ende',()=>{
  const v=ausByrecht(xml(norm('§ 1','Kosten',absatz('','<table><thead><tr><th colspan="2"><p>Bauwerte</p><p>in €/m<sup>3</sup></p></th></tr></thead><tbody><tr><td><p>1.</p></td><td><p>Wohnhaus<fn.call><fn.text>1)</fn.text><fn.def><p>mit Keller</p></fn.def></fn.call></p></td></tr></tbody></table>'))
    +norm('§ 2','Inkrafttreten',absatz('','<p>Sie gilt.</p>')+absatz('','<p>München, den 1. Mai 2020</p>')),
    {annex:'<annex><annex.koerper><annex.nummer>Anlage 2 (zu § 1 Abs. 1)</annex.nummer><annex.nummer int="1">Anlage 2</annex.nummer><annex.titel>Klassen</annex.titel><einzelnorm><para.nr/><para.titel>Klasse 1</para.titel>'+absatz('','<p>einfach</p><graphic FileRef="x.png" Desc="Schema"/>')+'</einzelnorm></annex.koerper></annex>'}),{heute:'2026-12-25'});
  assert.deepEqual(v.teile[0].inhalt,[['a','',[['t',[[['Bauwerte\nin €/m³',2,1]]],[[['1.',1,1],['Wohnhaus¹⁾',1,1]]]]]],['f','¹⁾ mit Keller']]);
  assert.equal(v.teile[1].volltext,'Sie gilt.');
  assert.deepEqual([v.teile[2].schluessel,v.teile[2].nr,v.teile[2].titel],['anlage-2','Anlage 2','Klassen (zu § 1 Abs. 1)']);
  assert.equal(v.teile[2].volltext,'Klasse 1\neinfach\n[Abbildung: Schema]');
});

test('Bayern: Was beschlossen ist und noch nicht gilt, ist angekündigt; ein alt gebliebener Kopf nicht',()=>{
  const li=(t)=>'<li><p>'+t+'</p></li>',verlauf=li('§ 3 Nr. 1 Mustergesetz* vom 23. 4.2026 (GVBl. S. 140)')+li('Bayerisches Mustergesetz* vom 8.12.2026 (GVBl. S. 745)'),k=norm('Art. 1','A',absatz('','<p>B</p>'));
  assert.deepEqual(ausByrecht(xml(k,{verlauf}),{heute:'2026-12-25'}).angekuendigt,[{titel:'Bayerisches Mustergesetz',vom:'2026-12-08',fundstelle:'GVBl. S. 745'}]);
  const alt=ausByrecht(xml(k,{verlauf:li('§ 7 V zur Anpassung vom 7.8.2018 (GVBl. S. 694)'),inkraft:'2013-01-01'}),{heute:'2026-12-25'});
  assert.deepEqual([alt.angekuendigt,alt.giltAb],[[],'']);
});

test('ein kaputtes oder fremdes XML wird nicht zur Vorschrift',()=>{
  assert.throws(()=>baum('<a><b></a>'),/xml_ungueltig/);assert.throws(()=>baum('<a>'),/xml_ungueltig/);assert.throws(()=>baum('<a> 1 < 2 </a>'),/xml_ungueltig/);
  assert.throws(()=>ausByrecht('<html><body>Wartung</body></html>'),/kein_byrecht/);
  assert.throws(()=>ausByrecht('<byrecht-norm><kopf/></byrecht-norm>'),/byrecht_unvollstaendig/);
  assert.throws(()=>ausMarkdown('# Not Found'),/kein_kopf/);
});

const md=`---
abkuerzung: MusterG
titel: 'Mustergesetz'
stand: zuletzt geändert durch Art. 2 G v. 3.7.2026 I Nr. 176
builddate: '20260506175753'
---

# Mustergesetz

<!-- gliederung id="1" ebene="1" -->
## Erster Teil Planung

<!-- gliederung id="2" ebene="2" -->
### Abschnitt 1 Gebiete

<!-- norm id="BJNR1" -->
### § 8 Gewerbe\\-gebiete

(1) Bis 1\\.200 m² je [Betrieb](https://example.invalid/x); U_(W) gilt.

(2) Zulässig sind

- 1\\. Betriebe,
  - a) Lager,
  - b) Büros,
- 2\\. Tankstellen

und sonst nichts.

(2a) *Neu* ist **dies**.

> **Fußnote**
>
> Nicht amtlich.

<!-- gliederung id="3" ebene="1" -->
## Zweiter Teil Schluss

<!-- norm id="BJNR2" -->
### §§ 9 und 10 (weggefallen)

<!-- norm id="BJNR3" -->
### Anlage 1 (zu § 8 Absatz 2) Leistungen

| Phase | Leistungen |  |
| --- | --- | --- |
| LPH 1<br>Grundlagen | a)Klären der Aufgabeb)Ortsbesichtigungc)Beraten | –Bedarfsplanung–Standort- analyse |  |
| 2 | *(Abbildung, siehe Originalfassung)* | |
| 3 | Geschoss-<br>flächenzahl | Wohn-<br>und Nutzfläche |
`;
test('Bund: Paragrafen mit Gliederung, Absätzen, verschachtelten Aufzählungen und Tabellen',()=>{
  const v=ausMarkdown(md);
  assert.equal(v.stand,'zuletzt geändert durch Art. 2 G v. 3.7.2026 I Nr. 176');assert.equal(v.bau,'2026-05-06');assert.equal(v.giltAb,'');
  const [a,b,c]=v.teile;
  assert.deepEqual([a.schluessel,a.nr,a.titel,a.gliederung],['8','§ 8','Gewerbe-gebiete',['Erster Teil Planung','Abschnitt 1 Gebiete']]);
  assert.equal(a.volltext,'(1) Bis 1.200 m² je Betrieb; U_W gilt.\n(2) Zulässig sind\n1. Betriebe,\n  a) Lager,\n  b) Büros,\n2. Tankstellen\nund sonst nichts.\n(2a) Neu ist dies.');
  assert.deepEqual([b.schluessel,b.nr,b.titel,b.gliederung,b.inhalt],['9','§§ 9 und 10','(weggefallen)',['Zweiter Teil Schluss'],[]]);
  assert.deepEqual([c.schluessel,c.nr,c.titel],['anlage-1','Anlage 1','(zu § 8 Absatz 2) Leistungen']);
  const t=c.inhalt[0][2][0];
  assert.deepEqual(t[1],[[['Phase',1,1],['Leistungen',1,1],['',1,1]]]);
  assert.equal(t[2][0][1][0],'a) Klären der Aufgabe\nb) Ortsbesichtigung\nc) Beraten');assert.equal(t[2][0][2][0],'– Bedarfsplanung\n– Standortanalyse');assert.equal(t[2][1][1][0],'[Abbildung]');
  assert.deepEqual([t[2][2][1][0],t[2][2][2][0]],['Geschossflächenzahl','Wohn-\nund Nutzfläche']); // Eine schmale Spalte trennt Wörter; «Wohn- und Nutzfläche» bleibt.
});

test('nur ein Teil eines Gesetzes',()=>{
  const teile=['630','631','632a','650','650p','650v','651'].map(schluessel=>({schluessel}));
  assert.deepEqual(auswahl({teile},'631-650v').teile.map(t=>t.schluessel),['631','632a','650','650p','650v']);
  assert.equal(auswahl({teile}).teile.length,7);
});

test('Hoch- und Tiefgestelltes wird zu Zeichen, soweit es sie gibt',()=>{assert.deepEqual([hoch('2'),hoch('3)'),hoch('²'),hoch('AZ'),tief('2'),tief('W'),hoch('')],['²','³⁾','²','^AZ','₂','_W',''])});

test('Zip: die richtige Datei, gespeichert oder gepackt; Fremdes wird abgewiesen',async()=>{
  const te=new TextEncoder(),packe=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  const zip=async dateien=>{const teile=[],verz=[];let ort=0;for(const [name,text,art] of dateien){const n=te.encode(name),roh=te.encode(text),d=art===8?await packe(roh):roh,k=new DataView(new ArrayBuffer(30)),z=new DataView(new ArrayBuffer(46));
    k.setUint32(0,0x04034b50,true);k.setUint16(8,art,true);k.setUint32(18,d.length,true);k.setUint32(22,roh.length,true);k.setUint16(26,n.length,true);
    z.setUint32(0,0x02014b50,true);z.setUint16(10,art,true);z.setUint32(20,d.length,true);z.setUint32(24,roh.length,true);z.setUint16(28,n.length,true);z.setUint32(42,ort,true);
    teile.push(new Uint8Array(k.buffer),n,d);verz.push(new Uint8Array(z.buffer),n);ort+=30+n.length+d.length}
    const e=new DataView(new ArrayBuffer(22)),vl=verz.reduce((s,x)=>s+x.length,0);e.setUint32(0,0x06054b50,true);e.setUint16(10,dateien.length,true);e.setUint32(12,vl,true);e.setUint32(16,ort,true);
    return new Uint8Array(await new Blob([...teile,...verz,new Uint8Array(e.buffer)]).arrayBuffer())};
  const b=await zip([['lies.txt','nein',0],['bayportalnorm/x.xml','<a>'+'ä'.repeat(500)+'</a>',8]]),text=x=>new TextDecoder().decode(x);
  assert.equal(text(await ausZip(b,n=>n.endsWith('.xml'))),'<a>'+'ä'.repeat(500)+'</a>');assert.equal(text(await ausZip(b,n=>n==='lies.txt')),'nein');assert.equal(await ausZip(b,()=>false),null);
  await assert.rejects(ausZip(te.encode('<html>Wartung</html>'.repeat(9)),()=>true),/kein_zip/);
});

test('die LBO aus dem Gesetzblatt ist vollständig: 97 Paragrafen, zwei Anhänge, Absätze und Aufzählungen ohne Lücke',()=>{
  const teile=JSON.parse(readFileSync(new URL('../supabase/functions/office-vorschriften/bw-lbo.json',import.meta.url),'utf8')),zahl=z=>/^\d/.test(z)?parseInt(z):/^[a-z]\)$/.test(z)?z.charCodeAt(0)-96:NaN,funde=[];
  assert.equal(teile.filter(t=>t.nr.startsWith('§')).length,97);assert.deepEqual(teile.slice(-2).map(t=>t.schluessel),['anhang-1','anhang-2']);
  assert.equal(new Set(teile.map(t=>t.schluessel)).size,99);
  for(const t of teile){let alt=0;
    const geh=(k,wo)=>k.forEach((x,i)=>{
      if(x[0]==='a'){if(x[1]){const n=parseInt(x[1]);if(n!==alt&&n!==alt+1)funde.push(wo+' Absatz '+x[1]);alt=n}geh(x[2],wo)}
      if(x[0]==='p'){if(/[a-zäöüß]-$/.test(x[1]))funde.push(wo+' Trennstrich');if(i&&k[i-1][0]==='p'&&/^[a-zäöü]/.test(x[1])&&!/[:;,.]$/.test(k[i-1][1]))funde.push(wo+' zerrissen: '+x[1].slice(0,30))}
      if(x[0]==='l'){let v=0;for(const [z,n] of x[1]){const q=zahl(z);if(!Number.isNaN(q)&&q!==v+1&&q!==v)funde.push(wo+' Punkt '+z);v=Number.isNaN(q)?v:q;geh(n,wo+' '+z)}}
    });geh(t.inhalt,t.nr);if(!t.titel||!t.inhalt.length)funde.push(t.nr+' leer');
    if(/Gesetzblatt für Baden-Württemberg|Seite \d+ von/.test(volltext(t.inhalt)))funde.push(t.nr+' Kopfzeile');}
  assert.deepEqual(funde,[]);
});

test('die Liste der Vorschriften: eindeutig, amtliche Links, keine Normen',()=>{
  assert.equal(new Set(VORSCHRIFTEN.map(v=>v.id)).size,VORSCHRIFTEN.length);
  for(const v of VORSCHRIFTEN){
    assert.match(v.id,/^(bund|by|bw|nw|he|be|bb|sn|mv|hh|ni|rp|th|hb|sh|sl|st)-[a-z0-9]{2,24}$/);assert.equal(v.id.split('-')[0].toUpperCase(),v.land);assert.ok(FACH.has(v.gruppe),v.id+' '+v.gruppe);assert.ok(v.kuerzel.length>=2&&v.kuerzel.length<=24&&v.titel.length<=240,v.id);assert.ok(['§','Art.'].includes(v.einheit));
    assert.match(v.url,/^https:\/\/(www\.gesetze-bayern\.de|www\.gesetze-im-internet\.de|www\.landtag-bw\.de|mlw\.baden-wuerttemberg\.de|gewerbeaufsicht\.baden-wuerttemberg\.de|recht\.nrw\.de|www\.saarland\.de|bravors\.brandenburg\.de|www\.revosax\.sachsen\.de|www\.is-argebau\.de|land-mv\.de|eur-lex\.europa\.eu|www\.bundesanzeiger\.de|www\.rv\.hessenrecht\.hessen\.de|gesetze\.berlin\.de|www\.fib-bund\.de|www\.landesrecht-(?:bw|hamburg|mv)\.de|www\.hamburg\.de|voris\.wolterskluwer-online\.de|www\.niedersachsen\.de|landesrecht\.thueringen\.de|www\.transparenz\.bremen\.de|www\.gesetze-rechtsprechung\.sh\.juris\.de|recht\.saarland\.de|www\.landesrecht\.sachsen-anhalt\.de|gdke\.rlp\.de|wirtschaft\.hessen\.de|www\.berlin\.de|www\.mw\.niedersachsen\.de|mvvtb\.dibt\.de|www\.landesrecht\.rlp\.de|mkbwk\.rlp\.de|www\.schleswig-holstein\.de)\//);assert.ok(v.muster===''||v.muster.includes('{nr}'),v.id);
    if(v.seite)assert.match(v.seite,/^https:\/\/(wirtschaft\.hessen\.de|www\.umweltpakt\.bayern\.de|www\.berlin\.de|www\.ing-saarland\.de|mlw\.baden-wuerttemberg\.de|www\.mw\.niedersachsen\.de|mkbwk\.rlp\.de|mvvtb\.dibt\.de|recht\.nrw\.de|www\.saarland\.de|www\.hamburg\.de|www\.schleswig-holstein\.de)\//);if(v.seite)assert.ok(v.wache,v.id);
    assert.doesNotMatch(v.kuerzel+' '+v.titel,/\b(DIN|VOB\/C|VDI)\b/);assert.ok(['byrecht','bund','datei','land','revosax','ablage'].includes(v.art));
  }
  // Jedes Land, das hier steht, hat seine Bauordnung; Kürzel und Land zusammen gibt es einmal.
  for(const l of ['BY','BW','NW','BB','SN','MV'])assert.ok(VORSCHRIFTEN.some(v=>v.land===l&&v.gruppe==='bauordnung'),l);assert.equal(new Set(VORSCHRIFTEN.map(v=>v.land+' '+v.kuerzel)).size,VORSCHRIFTEN.length);
});
