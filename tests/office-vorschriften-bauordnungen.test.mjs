// Alle sechzehn Bauordnungen im Wortlaut (26.12.2026): jede ist da, sagt, woher ihr Text kommt, und ihre Aufzählungen sind so gebaut wie im Gesetz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {ausAblage,ausMarkdown,buchstaben,listen,volltext} from '../supabase/functions/office-vorschriften/lesen.mjs';
const require=createRequire(import.meta.url),K=require('../vorschriften-kern.js'),V=require('../vorschriften-verweis.js'),L=require('../vorschriften-laender.js'),wo=n=>new URL('../'+n,import.meta.url),roh=v=>JSON.parse(fs.readFileSync(wo('vorschriften-texte/'+v+'.json'),'utf8'));
const IDS=VORSCHRIFTEN.filter(v=>v.art==='ablage').map(v=>v.id),HEUTE='2026-12-26',text=(v,s,tag=HEUTE)=>volltext(ausAblage(roh(v),tag).teile.find(t=>t.schluessel===s).inhalt,{saetze:false});
const ORDNUNG=Object.fromEntries(Object.entries(L.LAENDER).map(([l,a])=>[l,a.bauordnung]));
const alle=new Map(VORSCHRIFTEN.map(v=>[v.id,v])),lang=v=>K.fassungLang({...K.kopf({...alle.get(v),stand:roh(v).stand,gilt_ab:roh(v).giltAb||null}),gilt_ab:roh(v).giltAb});

test('Jedes Land hat seine Bauordnung im Wortlaut; wo der Text nicht vom Portal des Landes kommt, steht dabei, woher',()=>{
  assert.equal(Object.keys(ORDNUNG).length,16);
  for(const [land,v] of Object.entries(ORDNUNG)){assert.equal(typeof v,'string',land);assert.equal(alle.get(v)?.land,land);assert.equal(alle.get(v).gruppe,'bauordnung');assert.ok(V.GESETZE.some(g=>g.id===v),v)}
  assert.match(lang('hb-bremlbo'),/vom Office aus den Drucksachen der Bürgerschaft zusammengestellt$/);assert.match(lang('sh-lbo'),/vom Office aus den Drucksachen des Landtags zusammengestellt$/);
  for(const v of ['sl-bauvorlvo','sl-vstaettvo','sl-hochhvo'])assert.match(lang(v),/aus der Ausgabe der Ingenieurkammer des Saarlandes$/);assert.equal(lang('sl-lbo'),'Fassung ab 11.12.2026, vom Office aus der Ausgabe der Ingenieurkammer des Saarlandes und dem Amtsblatt zusammengestellt');
  assert.equal(lang('st-bauo'),'Fassung ab 01.08.2026, aus einer nicht amtlichen Abschrift, geprüft an der amtlichen Ausgabe von 2019');
});

test('Bremen, Kiel, Saarbrücken, Magdeburg: Stichproben aus dem Gesetz, und was später gilt',()=>{
  assert.match(text('hb-bremlbo','30'),/^1\. als Gebäudeabschlusswand, wenn[\s\S]*^2\. als Gebäudeabschlusswand bei aneinandergebauten Gebäuden/m);
  // Ab Januar 2027 zählt § 30 Abs. 2 nur noch vier Fälle, und ein Paragraf kommt dazu.
  assert.match(text('hb-bremlbo','30','2027-01-02'),/^\(2\) Brandwände sind erforderlich als\n1\. Gebäudeabschlusswand[\s\S]*?\n4\. [^\n]*\n\(3\)/m);assert.ok(!roh('hb-bremlbo').teile.some(t=>t.schluessel==='51a'));assert.ok(ausAblage(roh('hb-bremlbo'),'2027-01-02').teile.some(t=>t.schluessel==='51a'));
  assert.match(text('sh-lbo','30'),/Gebäude, die vor dem 5\. Juli 2024 zulässigerweise errichtet wurden/);assert.match(text('sl-lbo','8'),/nicht mehr als 45° geneigt/);
  assert.match(text('sl-vstaettvo','12'),/bis 100 \| 3 \| 1 \| 2/);
  assert.match(text('st-bauo','1'),/Richtlinie 2006\/42\/EG/);assert.match(text('st-bauo','1','2027-01-20'),/Verordnung \(EU\) 2023\/1230[\s\S]*Abweichend von Satz 1 Nr\. 9 sind auf die dort genannten/);assert.match(text('st-bauo','65','2027-01-20'),/Anwendungsbereich der Verordnung \(EU\) 2023\/1230 unterliegen/);
  for(const v of ['hb-bremlbo','sh-lbo','sl-lbo','st-bauo']){const g=ausAblage(roh(v),HEUTE);assert.ok(g.teile.length>=90,v);for(const t of ['Begriffe','Abstandsflächen, Abstände','Brandwände','Umwehrungen','Barrierefreies Bauen','Genehmigungsfreistellung'])assert.ok(g.teile.some(x=>x.titel===t),v+' '+t)}
});

test('Saarland: das Gesetz vom 19. November 2026 ist eingearbeitet, und was erst im Januar gilt, kommt im Januar',()=>{
  const da=roh('sl-lbo'),gibt=(s,tag)=>ausAblage(da,tag).teile.some(t=>t.schluessel===s);assert.deepEqual([da.giltAb,da.kuenftig.map(k=>[k.ab,k.teile.map(t=>t.nr)]),gibt('12b',HEUTE),gibt('12c',HEUTE)],['2026-12-11',[['2027-01-14',['§ 1','§ 67']]],true,false]);
  assert.match(text('sl-lbo','8'),/insgesamt 18 m nicht überschreiten/);assert.match(text('sl-lbo','74'),/innerhalb von fünf Jahren nach ihrer Bekanntgabe/);assert.match(text('sl-lbo','76'),/Der Vorbescheid gilt fünf Jahre\./);assert.doesNotMatch(text('sl-lbo','3'),/^\(1\)/);
  // § 46: Der Absatz zu den Abstellräumen ist gestrichen, die folgenden rücken auf und verweisen aufeinander.
  assert.doesNotMatch(text('sl-lbo','46'),/Kinderwagen/);assert.match(text('sl-lbo','46'),/^\(3\) In Wohnungen müssen Schlafräume[\s\S]*^\(6\) Fallen rechtmäßig bestehende Gebäude[\s\S]*gilt Absatz 5 entsprechend[\s\S]*^\(7\) Absätze 5 und 6 finden keine Anwendung/m);
  assert.match(text('sl-lbo','63'),/^2\. unter den Voraussetzungen von Absatz 2 Nummer 2 und 3 bis zum 31\. Dezember 2030/m);assert.match(text('sl-lbo','63'),/im Satz stand „Absatz 2 Nummer 4“\.$/m);assert.match(text('sl-lbo','61'),/^ *g\) Batterien, Batteriesätze/m);
  // Das Inkrafttreten nennt für die beiden Stellen zur Maschinenverordnung den 14. Januar 2027.
  for(const s of ['1','67']){assert.match(text('sl-lbo',s,'2027-01-13'),/Richtlinie 2006\/42\/EG/);assert.match(text('sl-lbo',s,'2027-01-14'),/Verordnung \(EU\) 2023\/1230/)}
});

test('Mecklenburg-Vorpommern und Sachsen-Anhalt: Garagen, Wohnen mit Pflege und Nachbarrecht stehen ganz da',()=>{
  const zahl=v=>roh(v).teile.length;assert.deepEqual(['mv-garvo','mv-wotg','st-nbg'].map(zahl),[25,25,45]);
  assert.match(text('mv-garvo','5'),/90/);assert.equal(roh('mv-wotg').giltAb,'2026-01-01');assert.match(text('mv-wotg','25'),/\S/);
  assert.match(text('st-nbg','34'),/^a\) bis zu 1,50 Meter Höhe 0,50 Meter$/m);assert.match(text('st-nbg','32'),/mehr als 1 000 Euro/);assert.match(text('st-nbg','45'),/^Dieses Gesetz tritt am 1\. Januar 1998 in Kraft\.$/);
  // Die Broschüre trennt Silben mit einem Leerzeichen; keine davon bleibt stehen.
  assert.doesNotMatch(JSON.stringify(roh('st-nbg')),/leist en|Grunds tücken|"[a-zä] [a-zä]{2,}/);
});

test('Saarland: Denkmalschutz mit den Änderungen von 2021 und 2026; vom Erlass zu den Technischen Baubestimmungen alle Abweichungen, und wo eine Seite fehlt, steht es',()=>{
  const d=roh('sl-dschg').teile;assert.deepEqual([d.length,d[0].nr,d.at(-1).nr],[33,'§ 1','§ 33']);assert.match(text('sl-dschg','10'),/schriftlich oder elektronisch/);assert.match(text('sl-dschg','3'),/schriftlich oder elektronisch/);assert.match(text('sl-dschg','8'),/Bodendenkm/);assert.equal(lang('sl-dschg'),'Fassung ab 11.12.2026, vom Office aus einer Textsammlung von 2023 und dem Amtsblatt zusammengestellt');
  assert.match(text('sl-dschg','6'),/^\(4\) Genehmigungsfrei sind abweichend von Absatz 1 und 2\n1\. an und in Baudenkmälern[\s\S]*^ *i\) unbedeutenden Anlagen[\s\S]*^4\. in der Umgebung von Baudenkmälern/m);assert.match(text('sl-dschg','24'),/^\(1\) Die Kommunen können .* informieren lassen\.\n\(2\) /);assert.match(text('sl-dschg','30'),/^\(4\) Orden und religiöse Genossenschaften/m);
  assert.equal(L.LAENDER.SL.denkmal,'sl-dschg');const e=roh('sl-vvtb').teile;assert.deepEqual(e.map(t=>t.schluessel),['eingang','1','2','3','3-1','3-2','3-3','3-4','3-5','3-6']);assert.match(text('sl-vvtb','1'),/in der Ausgabe 2025\/1 vom 20\. Mai 2025/);
  assert.match(text('sl-vvtb','3-3'),/nicht nur für Sonderbauten im Sinne des § 2 Absatz 4 der LBO, sondern auch für bauliche Anlagen/);assert.match(text('sl-vvtb','3-1'),/A 2\.2\.2\.1\s+Dritte Verordnung zur Landesbauordnung \(Garagenverordnung – GarVO\)/);assert.equal(e[2].inhalt[0][2].find(b=>b[0]==='t')[2].length,17);
  assert.match(text('sl-vvtb','2'),/\[Die Tabelle geht im Amtsblatt auf S\. 1030 weiter; diese Seite fehlt hier\.\]$/);assert.match(text('sl-vvtb','3-6'),/auf S\. 1032; diese Seite fehlt hier\.\]$/);assert.doesNotMatch(JSON.stringify(e),/ \.\d|\d \.|l I vom|A llg/);assert.match(lang('sl-vvtb'),/die beiden Seiten des Amtsblatts mit allen Abweichungen \(S\. 1029 und 1031\); zwei weitere fehlen$/);assert.match(roh('sl-vvtb').stand,/Auszug/);
});

test('Schleswig-Holstein und Niedersachsen: Denkmalschutz, Wohnen mit Pflege, Nachbarrecht und Schulen, wie beschlossen und mit jeder Änderung',()=>{
  const teile=v=>roh(v).teile,absaetze=(v,s)=>teile(v).find(t=>t.schluessel===s).inhalt.map(a=>a[1]);assert.deepEqual(['ni-nnachbg','ni-schulbaur','sh-dschg','sh-sbstg'].map(v=>teile(v).length),[67,16,26,32]);
  // Der Ausschuss strich in § 9 einen Absatz: Danach zählt weiter, was rechts steht. 2020 fiel in § 10 Absatz 3 weg.
  assert.equal(teile('sh-dschg')[0].nr,'Präambel');assert.deepEqual([absaetze('sh-dschg','9'),absaetze('sh-dschg','10')],[['1','2','3'],['1','2','3','4']]);assert.match(text('sh-dschg','13'),/vier Wochen/);
  assert.match(text('sh-sbstg','7'),/gleichgestellte Wohnformen/);assert.equal(teile('sh-sbstg').find(t=>t.schluessel==='10').titel,'(gestrichen)');assert.match(text('sh-sbstg','18'),/^Nach einer Regelprüfung gemäß § 20 Absatz 1 erstellt die zuständige Behörde einen Prüfbericht\./);assert.match(text('sh-sbstg','23'),/Der Belegungsstopp ist zu befristen\./);
  assert.match(text('ni-nnachbg','21a'),/0,25 m/);assert.match(text('ni-nnachbg','50'),/^f\) über 15 m Höhe 8,00 m\.$/m);assert.deepEqual(teile('ni-nnachbg').find(t=>t.schluessel==='47').gliederung,['Neunter Abschnitt Hammerschlags- und Leiterrecht']);assert.match(text('ni-schulbaur','3-4'),/mindestens 1,20 m je 200/);
  // Saarland: Dem Neusatz von 2023 fehlten eine Zeile in § 21 und § 48 Nr. 2 Buchst. c; § 38 trug das Ende von § 29. Jeder Abstand steht unter seiner Pflanze.
  assert.equal(teile('sl-nachbg').length,62);assert.match(text('sl-nachbg','21'),/angrenzenden niedrigeren Gebäudes befestigt, wenn/);assert.match(text('sl-nachbg','48'),/schwach wachsenden Unterlagen veredelt, sowie Steinobstbäumen ausgenommen Süßkirschenbäume\s+1,5 m/);assert.match(text('sl-nachbg','38'),/Grundstücke mindern oder unterbinden\.$/m);assert.match(text('sl-nachbg','19a'),/um mehr als 0,25 m überschreitet/);assert.deepEqual([teile('sl-nachbg')[0].gliederung,teile('sl-nachbg')[2].gliederung],[['Erster Abschnitt Allgemeine Vorschriften'],['Zweiter Abschnitt Nachbarwand']]);assert.match(text('sl-nachbg','5'),/zurückgefordert werden\.$/m);assert.match(lang('sl-nachbg'),/aus der Broschüre des Ministeriums der Justiz$/);
  for(const v of ['ni-nnachbg','sh-dschg','sh-sbstg'])assert.doesNotMatch(JSON.stringify(teile(v)),/Wolters Kluwer|Drucksache \d+\/\d+ {2}|Unter-\d|\( §/,v);
  assert.match(lang('ni-nnachbg'),/aus der Ausgabe der Stadt Munster, die Änderungen am Gesetzblatt geprüft$/);assert.match(lang('sh-sbstg'),/vom Office aus den Drucksachen des Landtags zusammengestellt$/);
});

test('In keinem Text steht, was nicht zum Gesetz gehört: Fußnoten der Seite, Platzhalter eines Entwurfs, Marken einer Abschrift',()=>{
  for(const v of IDS){const d=roh(v),s=JSON.stringify([d.teile,d.kuenftig||[]]);assert.doesNotMatch(s,/"\*+\)? ?Die Verpflichtungen aus der Richtlinie|\[Datum des Inkraft|\[einsetzen|"⟨\d⟩Ab dem \d+\. \S+ 20\d\d wird|© juris/,v)}
  // Rheinland-Pfalz 2021: Eine Anweisung nannte mehrere Paragrafen; jeder hat das neue Wort.
  for(const s of ['30','31'])assert.match(text('rp-lbauo',s),/land- oder forstwirtschaftlich/,s);
});

/* Eine Aufzählung zählt weiter und beginnt nicht mitten in der Liste neu; das Schlusswort eines Punktes («abgewichen wird,») steht bei ihm. */
const wert=z=>/^\d+\.$/.test(z)?parseInt(z,10):/^[a-z]\)$/.test(z)?z.charCodeAt(0)-96:0;
const maengel=(k,ort,r=[])=>{k.forEach((x,i)=>{
  if(x[0]==='a')maengel(x[2],ort+' ('+x[1]+')',r);
  if(x[0]!=='l')return;
  x[1].forEach(([z,n],j)=>{const vor=j?wert(x[1][j-1][0]):0;if(vor&&wert(z)&&wert(z)<=vor)r.push(ort+' '+x[1][j-1][0]+' → '+z);if(n[0]?.[0]==='p'&&/^a\) /.test(n[0][1])&&n[1]?.[0]==='l'&&n[1][1][0][0]==='b)')r.push(ort+' '+z+' a) im Text');maengel(n,ort+' '+z,r)});
  const letzter=x[1].at(-1),dann=k[i+2];if(k[i+1]?.[0]==='p'&&dann?.[0]==='l'&&letzter[1].at(-1)?.[0]==='l'&&wert(letzter[0])&&wert(dann[1][0][0])===wert(letzter[0])+1)r.push(ort+' '+letzter[0]+' Schlusswort: '+k[i+1][1].slice(0,60));
});return r};
test('Aufzählungen sind gebaut wie im Gesetz: Sie zählen weiter, und was zu einem Punkt gehört, steht bei ihm',()=>{
  // Regelwerke zählen in Tabellen und Anhängen anders; geprüft werden Gesetze und Verordnungen.
  const r=[];for(const v of IDS){if(K.REGELWERK.has(v)||/^bund-(?:voba|dsgvo)$|^he-bverl$|beherbergung$/.test(v))continue;const d=roh(v);for(const [tag,l] of [['',d.teile],...(d.kuenftig||[]).map(x=>[x.ab+' ',x.teile])])for(const t of l)r.push(...maengel(t.inhalt,v+' '+tag+t.nr))}
  assert.deepEqual(r,[]);
  const klassen=ausAblage(roh('mv-lbauo'),HEUTE).teile.find(t=>t.schluessel==='2').inhalt.find(a=>a[1]==='3')[2].find(x=>x[0]==='l')[1];assert.deepEqual(klassen.map(([z,n])=>z+' '+n[0][1].slice(0,16)),[1,2,3,4,5].map(n=>n+'. Gebäudeklasse '+n+':'));assert.match(klassen[3][1][0][1],/bis zu 13 m/);
});

test('Nordrhein-Westfalen: Aus einzelnen Absätzen werden die Aufzählungen des Gesetzes, auch wenn Abstand oder Punkt fehlen',()=>{
  const p=(...t)=>t.map(x=>['p',x]),kurz=k=>k.map(x=>x[0]==='l'?x[1].map(([z,n])=>[z,...kurz(n)]):x[1]);
  assert.deepEqual(kurz(listen(p('Bauvorlageberechtigt ist, wer','1.die Berufsbezeichnung führen darf,','2. Mitglied ist oder','3. die Befähigung besitzt.','(Schluss)'))),['Bauvorlageberechtigt ist, wer',[['1.','die Berufsbezeichnung führen darf,'],['2.','Mitglied ist oder'],['3.','die Befähigung besitzt.']],'(Schluss)']);
  assert.deepEqual(kurz(listen(p('nichtbrennbar sein in','1. notwendigen Treppenräumen,','2 Vorräumen von Treppenräumen,','3. Räumen ins Freie.'))),['nichtbrennbar sein in',[['1.','notwendigen Treppenräumen,'],['2.','Vorräumen von Treppenräumen,'],['3.','Räumen ins Freie.']]]);
  // Das Schlusswort nach einer inneren Aufzählung gehört zu ihrem Punkt, eine abgerissene Zeile zu ihrem Satz.
  assert.deepEqual(kurz(listen(p('Dies gilt, wenn','1. die Ausführung','a) von den Bauvorlagen','b) von den Unterlagen','abgewichen wird, oder','2. Bauprodukte verwendet werden.'))),['Dies gilt, wenn',[['1.','die Ausführung',[['a)','von den Bauvorlagen'],['b)','von den Unterlagen']],'abgewichen wird, oder'],['2.','Bauprodukte verwendet werden.']]]);
  assert.deepEqual(kurz(listen(p('Zuständig sind','1. die Stadt am Fluss','für den ersten Bezirk','sowie','für die Kreise im Westen,','2. die Stadt am Berg','für den zweiten Bezirk.'))),['Zuständig sind',[['1.','die Stadt am Fluss für den ersten Bezirk sowie für die Kreise im Westen,'],['2.','die Stadt am Berg für den zweiten Bezirk.']]]);
  // Ein Satz, der für alle Punkte davor gilt, bleibt außerhalb; Buchstaben können Nummern enthalten.
  assert.deepEqual(kurz(listen(p('Dies gilt nicht, soweit','1. durch Umbau des Dachgeschosses oder','2. durch Aufstockung um zwei Geschosse','Wohnraum geschaffen wird, oder','3. der Aufzug nicht möglich ist.'))),['Dies gilt nicht, soweit',[['1.','durch Umbau des Dachgeschosses oder'],['2.','durch Aufstockung um zwei Geschosse']],'Wohnraum geschaffen wird, oder',[['3.','der Aufzug nicht möglich ist.']]]);
  assert.deepEqual(kurz(listen(p('Freizuhalten ist','a) zum Wald','1. ein Streifen von 1 m und','2. ein weiterer von 2 m,','b) zum Weg ein Streifen von 1 m.'))),['Freizuhalten ist',[['a)','zum Wald',[['1.','ein Streifen von 1 m und'],['2.','ein weiterer von 2 m,']]],['b)','zum Weg ein Streifen von 1 m.']]]);
  assert.deepEqual(kurz(listen(p('Die Frist endet am','1. Januar 2027.'))),['Die Frist endet am','1. Januar 2027.'],'ein Datum ist kein Punkt');
});

test('Brandenburg zählt in einer Nummer mit Buchstaben; Quadrat- und Kubikmeter stehen hochgestellt, auch wenn der Abzug sie flach schreibt',()=>{
  const l=(...x)=>['l',x],i=(z,t,...k)=>[z,[['p',t],...k]];
  assert.deepEqual(buchstaben([['a','1',[l(i('1.','eins',l(i('1.','x',l(i('1.','tief'))),i('2.','y'))),i('2.','zwei'))]]]),[['a','1',[l(i('1.','eins',l(i('a)','x',l(i('aa)','tief'))),i('b)','y'))),i('2.','zwei'))]]]);
  assert.deepEqual(buchstaben([l(i('–','Strich',l(i('1.','bleibt'))))]),[l(i('–','Strich',l(i('1.','bleibt'))))]);
  const v=ausMarkdown('---\ntitel: Muster\n---\n\n# Muster\n\n<!-- norm id="1" -->\n### § 1 Maß\n\n(1) Bis 30 m3 und 1 600 m2, nicht 3 m 2.\n');assert.match(v.teile[0].volltext,/Bis 30 m³ und 1 600 m², nicht 3 m 2\./);
});

test('Schleswig-Holstein ist ganz im Wortlaut da: acht Texte aus dem Gesetzblatt, mit Tabellen, dem Scan der Garagenverordnung und den Änderungen des Nachbarrechts seit 1973',()=>{
  const neu={'sh-bauvorlvo':20,'sh-garvo':27,'sh-feuvo':14,'sh-eltbauvo':9,'sh-vstaettvo':51,'sh-vkvo':33,'sh-bevo':17,'sh-nachbg':47};
  assert.ok(Object.values(L.LAENDER.SH).every(x=>typeof x==='string'),'nirgends mehr nur ein Link');
  for(const [v,n] of Object.entries(neu)){assert.equal(roh(v).teile.length,n,v);assert.match(lang(v),/vom Office aus dem Gesetzblatt zusammengestellt$/,v);assert.match(alle.get(v).url,/^https:\/\/www\.gesetze-rechtsprechung\.sh\.juris\.de\//);assert.doesNotMatch(JSON.stringify(roh(v)),/\*\)|GVOBI|&|[^\d]8 \d+ (?:Abs|LBO)| {2}|\b88 \d/,v)}
  const tafel=(v,s)=>JSON.stringify(roh(v).teile.find(t=>t.schluessel===s).inhalt);
  assert.match(tafel('sh-garvo','6'),/"90 Grad",1,1\],\["6,50",1,1\],\["6,00",1,1\],\["5,50",1,1\]/);assert.match(tafel('sh-vstaettvo','12'),/"über 1 000 je weitere 100",1,1\],\["0,9",1,1\],\["0,3",1,1\],\["0,6",1,1\]/);
  assert.deepEqual(roh('sh-garvo').teile.map(t=>t.nr),Array.from({length:27},(_,i)=>'§ '+(i+1)));assert.match(text('sh-garvo','17'),/100 ppm \(= 100 cm³\/m³\)[\s\S]*mindestens 6 m³, bei anderen Garagen mindestens 12 m³ Abluft in der Stunde je m²/);assert.match(text('sh-garvo','22'),/bis zu 200 l Dieselkraftstoff und bis zu 20 l Benzin/);
  // Bauvorlagen: drei Änderungen; Anlage 1 ist eine Zeichnung.
  assert.match(text('sh-bauvorlvo','1'),/^\(2a\) Jede Bauvorlage/m);assert.match(tafel('sh-bauvorlvo','anlage-1'),/sh-bauvorlvo-1/);assert.ok(fs.existsSync(wo('vorschriften-bilder/sh-bauvorlvo-1.png')));
  assert.match(text('sh-feuvo','2'),/fest eingestellte und auf einem Zusatzschild angegebene höchste nutzbare Leistung/);assert.match(text('sh-eltbauvo','5'),/bis zu 1 000 l Isolierflüssigkeit/);
  // Nachbarrecht: § 37 von 1982 und 2016, § 41 von 1973, §§ 15 und 40 von 2021, § 3 von 2005 und 2021
  assert.match(text('sh-nachbg','37'),/Die Verpflichtung nach Satz 1 darf nur unter Beachtung der nach § 39 Absatz 5 Nummer 2 des Bundesnaturschutzgesetzes/);assert.match(text('sh-nachbg','41'),/^\(2\) Unter Einhaltung des bisherigen Abstandes dürfen[\s\S]*^\(3\)[\s\S]*gilt Absatz 1 und 2 entsprechend\.$/m);
  assert.equal(roh('sh-nachbg').teile.find(t=>t.schluessel==='15').titel,'Einseitige Grenzwand; Wärmeschutzüberbau');assert.match(text('sh-nachbg','15'),/um nicht mehr als 0,25 m überschreitet/);assert.match(text('sh-nachbg','40'),/bis zum Ablauf des vierten darauffolgenden Kalenderjahres/);assert.match(text('sh-nachbg','3'),/^\(3\) Ansprüche gemäß § 37 Absatz 2/m);
  assert.match(text('sh-nachbg','39'),/^1\. Wald, bei Erst- und Wiederaufforstungen jedoch nur nach Maßgabe des § 12 Absatz 3 des Landeswaldgesetzes;/m);
});
