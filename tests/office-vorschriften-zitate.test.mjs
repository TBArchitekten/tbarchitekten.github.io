// Fundstellen, wie das Büro sie schreibt (25.12.2026): mit dem Gesetz vorn, in Reihen, mit Anlage und Leistungsphase; und die Leistungsphasen der HOAI als
// Ziel für sich. Die Texte der HOAI stehen hier verkürzt, in der Form des Bundesrechts als Markdown. Kein Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {ausMarkdown} from '../supabase/functions/office-vorschriften/lesen.mjs';
const require=createRequire(import.meta.url),V=require('../vorschriften-verweis.js'),K=require('../vorschriften-kern.js'),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const stellen=(t,o={land:'BY'})=>[...V.verlinke(t,o).matchAll(/data-vorschrift="([^"]*)">([^<]*)</g)].map(m=>m[2].replace(/\u00a0/g,' ')+' → '+m[1]);

test('Das Gesetz vorn gilt für die ganze Reihe, auch hinter einer Klammer; ein anderes Gesetz dahinter beendet sie',()=>{
  const soll=[
    ['Entwurfsverfasser (BayBO Art. 51 Abs. 2).',['BayBO Art. 51 Abs. 2 → by-baybo:51:2']],['BayBO Art. 62a, 62b; bei',['BayBO Art. 62a → by-baybo:62a','62b → by-baybo:62b']],
    ['BauGB § 30 (Bebauungsplan), § 34 (Innenbereich), § 35',['BauGB § 30 → bund-baugb:30','§ 34 → bund-baugb:34','§ 35 → bund-baugb:35']],['BauGB §§ 30, 34, 35;',['BauGB §§ 30 → bund-baugb:30','34 → bund-baugb:34','35 → bund-baugb:35']],
    ['HOAI § 3 und Anlage 10 LPH 2 i) als Vorleistung. Recht: BGB § 650p.',['HOAI § 3 → bund-hoai:3','Anlage 10 LPH 2 i) → bund-hoai:anlage-10:lph2.i','BGB § 650p → bund-bgb:650p']],
    ['HOAI Anlage 10 LPH 3 a) und b); Anlage 1 Nr. 1.2.2 LPH 3 c).',['HOAI Anlage 10 LPH 3 a) und b) → bund-hoai:anlage-10:lph3.ab','Anlage 1 Nr. 1.2.2 LPH 3 c) → bund-hoai:anlage-1:1.2.2lph3.c']],
    ['HOAI Anlage 10 LPH 5 a) bis d) (Integration',['HOAI Anlage 10 LPH 5 a) bis d) → bund-hoai:anlage-10:lph5.abcd']],['HOAI Anlage 10 LPH 3 b); Anlagen 14 und 15 (Mitwirkung',['HOAI Anlage 10 LPH 3 b) → bund-hoai:anlage-10:lph3.b','Anlagen 14 → bund-hoai:anlage-14','15 → bund-hoai:anlage-15']],
    ['VOB/A § 3a EU Abs. 1 und VOB/A § 7 Abs. 2',['VOB/A § 3a EU Abs. 1 → bund-voba:3a-eu:1','VOB/A § 7 Abs. 2 → bund-voba:7:2']],['BayBO Art. 62 und § 34 BauGB',['BayBO Art. 62 → by-baybo:62','§ 34 BauGB → bund-baugb:34']],
    ['nach § 34 BauGB, § 35 BauGB und § 5 BauNVO',['§ 34 BauGB → bund-baugb:34','§ 35 BauGB → bund-baugb:35','§ 5 BauNVO → bund-baunvo:5']],['Anlage 10 LPH 3 a) HOAI und Anlage GaStellV',['Anlage 10 LPH 3 a) HOAI → bund-hoai:anlage-10:lph3.a','Anlage GaStellV → by-gastellv:anlage']],
    ['Bauvorlagenverordnung § 15',['Bauvorlagenverordnung § 15 → by-bauvorlv:15']],['BayBO&nbsp;Art.&nbsp;6 Abs.&nbsp;5',['BayBO Art. 6 Abs. 5 → by-baybo:6:5']]];
  for(const [t,l] of soll)assert.deepEqual(stellen(t),l,t);
  // Keine Stelle: eine Zahl, die etwas anderes zählt; ein Gesetz, das anders zählt; ein Kürzel in einem Wort; ein Link bleibt einer
  for(const t of ['BayBO § 6','BauGB Art. 34','MeineHOAI § 3','HOAI Anlage 10, a bis g','<a href="x">HOAI § 3</a>','<button>BayBO Art. 6</button>'])assert.ok(stellen(t).every(x=>!/→ (by-baybo:6|bund-baugb:34|bund-hoai:3)$/.test(x)),t+' '+stellen(t));
  assert.deepEqual(stellen('HOAI § 10 und 3 weitere'),['HOAI § 10 → bund-hoai:10']);assert.deepEqual(stellen('HOAI (§ 34) und BayBO, insbesondere Art. 6'),[]);
});

test('Im Wortlaut führt ein Gesetz zu seinen eigenen Anlagen; die eines anderen, ein Bauwerk und ein Maß bleiben Text',()=>{
  const ziele=(t,eigen,hier='')=>V.verweise(t,eigen,V.GESETZE,hier).filter(x=>x[1]).map(([q,z])=>q+' → '+[z.v,z.s,z.a].filter(Boolean).join(':'));
  for(const [t,eigen,l] of [['nach der Anlage 1 zu diesem Gesetzbuch','bund-baugb',['Anlage 1 → bund-baugb:anlage-1']],['nach der Anlage 1 Nummer 1.2 geregelt','bund-hoai',['Anlage 1 Nummer 1.2 → bund-hoai:anlage-1:1.2']],['Anlage 10 Nummer 10.1 regelt','bund-hoai',['Anlage 10 → bund-hoai:anlage-10']],
    ['bemisst sich nach der Anlage. Ist eine Nutzung','by-gastellv',['Anlage → by-gastellv:anlage']],['gefährliche Arbeiten nach Anhang II ausgeführt','bund-baustellv',['Anhang II → bund-baustellv:anhang-ii']],['(siehe Anhang 2)','bund-mindbaurl',['Anhang 2 → bund-mindbaurl:anhang-2']]])assert.deepEqual(ziele(t,eigen),l,t);
  for(const [t,eigen] of [['nach Spalte 1 der Anlage 1 zum Gesetz über die Umweltverträglichkeitsprüfung','bund-baugb'],['der baulichen Anlagen 3,5 Meter nicht überschreitet','bund-baugb'],['Nr. 1.5 der Anlage 1 der Honorarordnung für Architekten und Ingenieure (HOAI)','by-pruefvbau'],['der Anlagen 1 und 4 der Verordnung zur Festlegung weiterer Bestimmungen','bund-bimschg'],
    ['nach Anhang I der Verordnung (EG) Nr. 1272/2008','bund-baustellv'],['nach Anlage 3 des Zehnten Sächsischen Kostenverzeichnisses','sn-dvosaechsbo'],['in der Anlage verwendet, erzeugt oder freigesetzt','bund-bimschg'],['nach Anlage 1 des Brandenburgischen Gesetzes über die Umweltverträglichkeitsprüfung','bb-bbgbo']])assert.deepEqual(ziele(t,eigen),[],t);
  assert.deepEqual(ziele('Anlage 2 gilt','bund-baugb','anlage-2'),[],'auf sich selbst verweist keine Anlage');
});

test('Ein Link auf die amtliche Seite öffnet hier dasselbe: jede Adresse, die das Office selbst angibt, kommt zu ihrem Paragrafen zurück',()=>{
  const l=VORSCHRIFTEN.filter(v=>/gesetze-(?:bayern|im-internet)\.de/.test(v.muster||''));assert.ok(l.length>=40);for(const v of l)assert.equal(V.ausAdresse(v.muster.replace('{nr}','34a')),v.id+':34a',v.id);
  assert.equal(V.ausAdresse('https://www.gesetze-im-internet.de/hoai_2013/anlage_10.html'),'bund-hoai:anlage-10');for(const x of ['https://www.gesetze-bayern.de/Content/Document/BayVwV306092','https://www.gesetze-im-internet.de/hoai_2013/','https://www.byak.de/',''])assert.equal(V.ausAdresse(x),'');
});

const zeile=(a,b='')=>'| '+a+' | '+b+' |';
const HOAI=ausMarkdown(`---
stand: zuletzt geändert durch Probe
---
<!-- norm enbez="Anlage 10" -->
## Anlage 10 (zu § 34) Leistungsbild Gebäude

10.1 Leistungsbild Gebäude

${zeile('Grundleistungen','Besondere Leistungen')}
| --- | --- |
${zeile('LPH 2 Vorplanung (Projektvorbereitung)')}
${zeile('a) Analysieren der Grundlagen<br>b) Abstimmen der Zielvorstellungen','– Untersuchen alternativer Lösungen')}
${zeile('','– Modelle')}
${zeile('LPH 3 Entwurfsplanung (Systemplanung)')}
${zeile('a) Erarbeiten der Entwurfsplanung<br>b) Bereitstellen der Arbeitsergebnisse<br>c) Objektbeschreibung','– Analyse der Alternativen')}

<!-- norm enbez="Anlage 1" -->
## Anlage 1 (zu § 3) Weitere Leistungen

- 1.2 Bauphysik
- 1.2.1 Anwendungsbereich
  - (1) Zur Bauphysik gehören Wärmeschutz und Schallschutz.
- 1.2.2 Leistungsbild Bauphysik
  - (1) Die Grundleistungen sind unterteilt.
  - (2) Das Leistungsbild:
- 1.2.3 Honorare für Wärmeschutz
`),A10=HOAI.teile.find(t=>t.schluessel==='anlage-10'),A1=HOAI.teile.find(t=>t.schluessel==='anlage-1');

test('Eine Leistungsphase ist ein Ziel für sich: ihre Zeilen, ihre Buchstaben, ihr Name in der Fundstelle',()=>{
  assert.deepEqual(K.phasen(A10).map(p=>p.a+' '+p.name),['lph2 Vorplanung','lph3 Entwurfsplanung']);
  const t=K.text(K.absatz(A10,'lph3.ab'));assert.match(t,/LPH 3 Entwurfsplanung/);assert.match(t,/Analyse der Alternativen/);assert.doesNotMatch(t,/Vorplanung|Modelle/);assert.match(K.text(K.absatz(A10,'lph2')),/Modelle/,'auch die zweite Zeile einer Phase');assert.deepEqual(K.absatz(A10,'lph7'),[]);
  assert.deepEqual(K.gemeint(A10,'lph3.ab'),['a) Erarbeiten der Entwurfsplanung','b) Bereitstellen der Arbeitsergebnisse']);assert.deepEqual(K.gemeint(A10,'lph3'),[]);
  const v={id:'bund-hoai',kuerzel:'HOAI',einheit:'§'};assert.equal(K.zitat(v,A10,'lph3.ab'),'Anlage 10 LPH 3 a), b) HOAI');assert.equal(K.zitat(v,A1,'1.2.2lph3.c'),'Anlage 1 Nr. 1.2.2 LPH 3 c) HOAI');assert.equal(K.zitat(v,A1,'1.2.2'),'Anlage 1 Nr. 1.2.2 HOAI');
  // Was die Fundstelle nennt, findet auch die Suche und der Klick darauf.
  assert.deepEqual(K.direkt('Anlage 10 LPH 3 a) HOAI',VORSCHRIFTEN),{s:'anlage-10',a:'lph3.a',v:['bund-hoai']});
  const h=K.html(A10.inhalt,{marken:K.gemeint(A10,'lph3.a')});assert.match(h,/<tr data-abs="lph3" class="vs-phase">/);assert.equal((h.match(/data-abs="lph3"/g)||[]).length,2);assert.match(h,/<p class="vs-punkt"><mark>a\) Erarbeiten der Entwurfsplanung<\/mark><\/p><p class="vs-punkt">b\) Bereitstellen/);assert.match(h,/class="vs-tab vs-lph"/);
});

test('Gesucht, wie man es sagt: die Phase, das Leistungsbild; mit einem anderen Wort ist es eine Frage',()=>{
  const d=q=>{const x=K.direkt(q,VORSCHRIFTEN,'BY');return x?.v[0]==='bund-hoai'?x.s+':'+x.a:null};
  for(const [q,z] of [['HOAI LPH 3','anlage-10:lph3'],['Grundleistungen LPH 5','anlage-10:lph5'],['Was gehört zur Leistungsphase 8?','anlage-10:lph8'],['LPH 3 Tragwerksplanung','anlage-14:lph3'],['LPH 5 TGA','anlage-15:lph5'],['Freianlagen LPH 4','anlage-11:lph4'],['LPH 3 Bauphysik','anlage-1:1.2.2lph3'],['HOAI Anlage 15 LPH 3 c)','anlage-15:lph3.c'],['HOAI 34','34:'],['Brandschutz in LPH 3',null],['LPH 3 Terminplan',null]])assert.equal(d(q),z,q);
});

test('Die Anlage 1 der HOAI: Ihre Nummern werden Abschnitte, die Absätze darin behalten ihr Zeichen; andere Listen bleiben Listen',()=>{
  assert.deepEqual(A1.inhalt.map(x=>x[1]),['1.2','1.2.1','1.2.2','1.2.3']);const [,,b]=K.absatz(A1,'1.2.2')[0];assert.deepEqual(b[0],['p','Leistungsbild Bauphysik']);assert.deepEqual(b[1][1].map(([z])=>z),['(1)','(2)']);assert.deepEqual(b[1][1][0][1],[['p','Die Grundleistungen sind unterteilt.']]);
  const g=ausMarkdown('---\nstand: Probe\n---\n<!-- norm -->\n## Anlage (zu § 1)\n\n- Wände\n- Decken\n- Stützen\n').teile[0].inhalt;assert.equal(g.length,1);assert.equal(g[0][1],'');assert.equal(g[0][2][0][0],'l');
});
