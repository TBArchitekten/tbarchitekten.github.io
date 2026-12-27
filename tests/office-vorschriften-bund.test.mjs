// Bundesgesetze aus dem amtlichen XML (gii-norm) und die zweite Sammlung daneben: supabase/functions/office-vorschriften/lesen.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ausBeiden,ausGii,ausMarkdown,ausRevosax,besserGelesen,gleicheWorte,kennzeichen,volltext} from '../supabase/functions/office-vorschriften/lesen.mjs';
import {VORSCHRIFTEN,bundAdressen} from '../supabase/functions/office-vorschriften/quellen.mjs';

const norm=(meta,text='',noten='')=>`<norm builddate="20261201000000" doknr="X"><metadaten><jurabk>MuG</jurabk>${meta}</metadaten><textdaten><text format="XML">${text?'<Content>'+text+'</Content>':''}${noten}</text></textdaten></norm>`;
const gesetz=(...n)=>'<?xml version="1.0" encoding="UTF-8" ?><!DOCTYPE dokumente SYSTEM "http://www.gesetze-im-internet.de/dtd/1.01/gii-norm.dtd"><dokumente builddate="20261201210000" doknr="X">'+
  '<norm doknr="X"><metadaten><jurabk>MuG</jurabk><langue>Mustergesetz</langue><standangabe checked="ja"><standtyp>Neuf</standtyp><standkommentar>Neugefasst 2020</standkommentar></standangabe><standangabe checked="ja"><standtyp>Stand</standtyp><standkommentar>Zuletzt geändert durch Art. 1 G v. 1.2.2026 I Nr. 3</standkommentar></standangabe></metadaten></norm>'+n.join('')+'</dokumente>';
const teil=(xml,nr,x)=>ausGii(xml,x).teile.find(t=>t.nr===nr);

test('Kopf, Gliederung und Paragrafen',()=>{
  const g=ausGii(gesetz(norm('<gliederungseinheit><gliederungskennzahl>010</gliederungskennzahl><gliederungsbez>Teil 1</gliederungsbez><gliederungstitel format="parat">Allgemeines</gliederungstitel></gliederungseinheit>'),
    norm('<enbez>§ 1</enbez><titel format="parat">Zweck</titel>','<P>(1) Dieses Gesetz gilt für CO<SUB>2</SUB> bis 30 m<SUP>3</SUP>.</P><P>(2) Es gilt auch sonst.</P>'),norm('<enbez>§ 2a</enbez><titel format="parat">Maß<BR/>der Nutzung</titel>','<P>Ein Satz.</P>')));
  assert.equal(g.stand,'Zuletzt geändert durch Art. 1 G v. 1.2.2026 I Nr. 3');assert.equal(g.bau,'2026-12-01');assert.equal(g.giltAb,'');
  assert.deepEqual(g.teile.map(t=>[t.schluessel,t.nr,t.titel,t.gliederung]),[['1','§ 1','Zweck',['Teil 1 Allgemeines']],['2a','§ 2a','Maß der Nutzung',['Teil 1 Allgemeines']]]);
  assert.deepEqual(g.teile[0].inhalt,[['a','1',[['p','Dieses Gesetz gilt für CO₂ bis 30 m³.']]],['a','2',[['p','Es gilt auch sonst.']]]]);
  assert.throws(()=>ausGii('<html>'),/kein_gii/);assert.throws(()=>ausGii(gesetz()),/gii_ohne_teile/);
});

test('Was nach einer inneren Aufzählung kommt, bleibt danach',()=>{
  const t=teil(gesetz(norm('<enbez>§ 26</enbez><titel>Ausschluss</titel>','<P>Das Vorkaufsrecht ist ausgeschlossen, wenn <DL Type="arabic"><DT>1.</DT><DD><LA>das Grundstück <DL Type="alpha"><DT>a)</DT><DD><LA>für Zwecke der Verwaltung oder</LA></DD><DT>b)</DT><DD><LA>für Zwecke der Seelsorge</LA></DD></DL>gekauft wird oder</LA></DD><DT>2.</DT><DD><LA>es bebaut ist.</LA></DD></DL>Satz 1 gilt entsprechend.</P>')),'§ 26');
  assert.deepEqual(t.inhalt,[['a','',[['p','Das Vorkaufsrecht ist ausgeschlossen, wenn'],['l',[['1.',[['p','das Grundstück'],['l',[['a)',[['p','für Zwecke der Verwaltung oder']]],['b)',[['p','für Zwecke der Seelsorge']]]]],['p','gekauft wird oder']]],['2.',[['p','es bebaut ist.']]]]],['p','Satz 1 gilt entsprechend.']]]]);
});

test('Tabellen: verbundene Zellen, Aufzählungen in Zellen, Fußnoten der Tabelle',()=>{
  const tab='<table frame="all"><tgroup cols="3"><colspec colname="col1"/><colspec colname="col2"/><colspec colname="col3"/><thead><row><entry colname="col1" morerows="1">Nummer</entry><entry namest="col2" nameend="col3">Höchstwerte</entry></row><row><entry colname="col2">warm</entry><entry colname="col3">kühl</entry></row></thead>'+
    '<tbody><row><entry colname="col1" morerows="1">1a<FnR ID="F1"/></entry><entry colname="col2">Wände: <DL Type="arabic"><DT>–</DT><DD><LA>Ersatz</LA></DD><DT>–</DT><DD><LA>Einbau</LA></DD></DL></entry><entry colname="col3">0,24</entry></row><row><entry colname="col2">Decken</entry><entry colname="col3">0,35</entry></row><row><entry/><entry/><entry/></row></tbody></tgroup>'+
    '<Footnote ID="F1" FnZ="1" Pos="normal" Postfix=""><Content>Nur auf die <BR/>Bauteile.</Content></Footnote></table>';
  const t=teil(gesetz(norm('<enbez>Anlage 7</enbez><titel>Höchstwerte</titel>','<P>'+tab+'</P>')),'Anlage 7');
  assert.deepEqual(t.inhalt[0][2][0],['t',[[['Nummer',1,2],['Höchstwerte',2,1]],[['warm',1,1],['kühl',1,1]]],[[['1a¹',1,2],['Wände:\n– Ersatz\n– Einbau',1,1],['0,24',1,1]],[['Decken',1,1],['0,35',1,1]]]]);
  assert.deepEqual(t.inhalt[0][2][1],['f','¹ Nur auf die Bauteile.']);
});

test('Amtliche Fußnoten stehen am Ende, redaktionelle Hinweise gar nicht',()=>{
  const t=teil(gesetz(norm('<enbez>§ 60c</enbez><titel>Heizlast</titel>','<P>Es gilt das Verfahren<FnR ID="A"/> der Norm.<noindex><kommentar typ="Fundstelle">(Fundstelle: BGBl. I 2020, 1)</kommentar></noindex></P>','<Footnotes><Footnote ID="A" FnZ="3" Postfix=""><Content>Amtlicher Hinweis: archiviert.</Content></Footnote><Footnote ID="B" FnZ="4" Postfix=""><Content>Ohne Zeichen im Text.</Content></Footnote></Footnotes>')),'§ 60c');
  assert.deepEqual(t.inhalt,[['a','',[['p','Es gilt das Verfahren³ der Norm.']]],['f','³ Amtlicher Hinweis: archiviert.']]);assert.doesNotMatch(t.volltext,/Fundstelle/);
});

test('Nummerierte Anlagen: jede Nummer ein Abschnitt, das Inhaltsverzeichnis davor bleibt weg',()=>{
  const kopf=(n,t)=>`<DL Type="arabic"><DT/><DD><LA><DL Type="arabic"><DT>${n}</DT><DD><LA>${t}</LA></DD></DL></LA></DD></DL>`,inhalt=[['1','Allgemeines'],['1.1','Gebäude'],['1.2','Räume'],['1.3','Türen'],['1.4','Wege'],['1.5','Rampen']];
  const v='<table><tgroup cols="2"><colspec colname="col1"/><colspec colname="col2"/><tbody>'+inhalt.map(([n,t])=>`<row><entry>${n}</entry><entry>${t}</entry></row>`).join('')+'</tbody></tgroup></table>';
  const x=gesetz(norm('<enbez>Anhang</enbez><titel>Anforderungen<BR/>Inhaltsübersicht</titel>','<P>'+v+kopf('1','Allgemeines')+kopf('1.1','Gebäude')+'(1) Sie sind fest.<BR/>(2) Sie sind sicher. Dazu gehört, dass sie<DL Type="alpha"><DT>a)</DT><DD><LA>halten,</LA></DD><DT>b)</DT><DD><LA>stehen.'+'<DL Type="arabic"><DT>1.2</DT><DD><LA>Räume</LA></DD></DL></LA></DD></DL>Sie sind groß genug.'+kopf('1.3','Türen')+'Sie sind breit.'+kopf('1.4','Wege')+'Sie sind frei.'+kopf('1.5','Rampen')+'Sie sind flach.</P>'));
  const t=teil(x,'Anhang');assert.equal(t.titel,'Anforderungen');assert.deepEqual(t.inhalt.map(a=>a[1]),['1.','1.1','1.2','1.3','1.4','1.5']);
  assert.deepEqual(t.inhalt[1][2],[['p','Gebäude'],['p','(1) Sie sind fest.'],['p','(2) Sie sind sicher. Dazu gehört, dass sie'],['l',[['a)',[['p','halten,']]],['b)',[['p','stehen.']]]]]]);assert.deepEqual(t.inhalt[2][2],[['p','Räume'],['p','Sie sind groß genug.']]);
  const h=teil(gesetz(norm('<enbez>Anlage 1</enbez><titel>Beratung</titel>','<P><DL Type="arabic"><DT>1.</DT><DD><LA>Studie</LA></DD><DT>1.1</DT><DD><LA>Leistungsbild</LA></DD><DT>1.1.1</DT><DD><LA>Honorare</LA></DD><DT>1.1.2</DT><DD><LA>Zonen</LA></DD><DT>1.1.3</DT><DD><LA>Tafel</LA></DD></DL></P>')),'Anlage 1');
  assert.deepEqual(h.inhalt.map(a=>a[1]),['1.','1.1','1.1.1','1.1.2','1.1.3']);
});

test('Nur die verlangten Paragrafen',()=>{
  const x=gesetz(...[1,2,3,4].map(n=>norm(`<enbez>§ ${n}</enbez><titel>T${n}</titel>`,`<P>Satz ${n}.</P>`)));
  assert.deepEqual(ausGii(x,{teil:'2-3'}).teile.map(t=>t.nr),['§ 2','§ 3']);
});

const T=(schluessel,text,x={})=>{const t={schluessel,nr:/^\d/.test(schluessel)?'§ '+schluessel:'Anlage '+schluessel.replace('anlage-',''),titel:'T',gliederung:[],inhalt:[['a','1',[['p',text]]]],...x};t.volltext=volltext(t.inhalt,{saetze:false});return t};
test('Dieselben Wörter in anderer Ordnung sind dieselben Wörter, andere Zahlen nicht',()=>{
  assert.ok(gleicheWorte(T('26','wenn a) die Kirche kauft b) oder das Land'),{...T('26','x'),inhalt:[['a','1',[['p','wenn oder das Land'],['l',[['a)',[['p','die Kirche']]],['b)',[['p','kauft']]]]],['f','¹ Eine Fußnote.']]]]}));
  assert.ok(!gleicheWorte(T('6','mindestens 3 m'),T('6','mindestens 2,50 m')));
  assert.ok(!gleicheWorte(T('6','Satz'),{...T('6','Satz'),inhalt:[['a','2',[['p','Satz']]]]}),'aus Absatz 1 wurde Absatz 2');
});

test('Zwei Sammlungen: gleicher Stand nimmt das XML; sonst gilt, was die neuere anders sagt',()=>{
  const x={stand:'alt',bau:'2026-12-02',teile:[T('1','eins'),T('2','zwei drei'),T('anlage-2','vollständig')]},m={stand:'neu',bau:'2026-12-22',teile:[T('1','eins',{gliederung:['Teil 1']}),T('2','zwei vier'),T('anlage-2','voll')]};
  assert.equal(ausBeiden(x,{...m,stand:'alt'}),x);assert.equal(ausBeiden(x,{...m,bau:'2026-12-01'}),x);assert.equal(ausBeiden(x,null),x);assert.equal(ausBeiden(null,m),m);
  const b=ausBeiden(x,m,{'anlage-2':kennzeichen(m.teile[2])});assert.equal(b.stand,'neu');
  assert.equal(b.teile[0].inhalt,x.teile[0].inhalt);assert.deepEqual(b.teile[0].gliederung,['Teil 1']);assert.equal(b.teile[1].inhalt,m.teile[1].inhalt,'der neue Wortlaut');assert.equal(b.teile[2].inhalt,x.teile[2].inhalt,'eine Anlage, die dort immer schon anders steht');
  assert.equal(ausBeiden(x,m).teile[2].inhalt,m.teile[2].inhalt,'ohne das Kennzeichen wäre es neues Recht');
});

test('Besser gelesen ist keine neue Fassung; an einem Tag mit neuem Recht ändert sich nur das neue Recht',()=>{
  const alt=[T('1','wenn b a'),T('2','drei Meter')];
  assert.deepEqual(besserGelesen(alt,alt),{nurLesung:false,teile:alt});
  const nur=besserGelesen(alt,[T('1','wenn a b'),T('2','drei Meter')]);assert.equal(nur.nurLesung,true);assert.match(nur.teile[0].volltext,/a b/);
  const echt=besserGelesen(alt,[T('1','wenn a b'),T('2','vier Meter'),T('3','neu')]);assert.equal(echt.nurLesung,false);assert.match(echt.teile[0].volltext,/b a/,'bleibt heute, wie es dasteht');assert.match(echt.teile[1].volltext,/vier/);assert.equal(echt.teile.length,3);
});

test('Jedes Bundesgesetz hat seine Nummer im amtlichen Archiv',()=>{
  for(const v of VORSCHRIFTEN.filter(v=>v.art==='bund')){
    assert.match(v.dok||'',/^BJNR\d{9}$/,v.id);const a=bundAdressen(v);assert.ok(a.xml.endsWith('/'+v.quelle+'/'+v.dok+'.xml')&&a.md.endsWith('/'+v.quelle+'.md'),v.id);
    for(const [k,z] of Object.entries(v.abzug))assert.ok(/^(anlage|anhang)(-[\da-z]+)?$/.test(k)&&/^[\da-z]{8,14}$/.test(z),v.id+' '+k);
  }
});

const md=(t,kopf='stand: Probe')=>`---\n${kopf}\n---\n\n# Muster\n\n${t}`;
test('Markdown der Länder: Fußnoten und berichtigte Stellen',()=>{
  const t=md('<!-- norm id="1" -->\n### § 1 Prüfung\n\nDie Übertragungswege (SW) sind geprüft.\n\n_________________________  \n^(1)) Stichproben nach Norm\n\n^(2)) Ein Drittel reicht.\n\n<!-- norm id="2" -->\n### § 2 Schluss\n\nEs tritt in Kraft.\n\n^([1]) Notifiziert.\n');
  const v=ausMarkdown(t,{land:'NW',berichtigt:[['Übertragungswege (SW)','Übertragungswege (SW)¹⁾'],['steht nicht da','x']]});
  assert.deepEqual(v.teile[0].inhalt[0][2],[['p','Die Übertragungswege (SW)¹⁾ sind geprüft.'],['f','¹⁾ Stichproben nach Norm'],['f','²⁾ Ein Drittel reicht.']]);
  assert.deepEqual(v.teile[1].inhalt[0][2].at(-1),['f','¹ Notifiziert.']);assert.deepEqual(v.ohne,['steht nicht da']);assert.equal(ausMarkdown(t).ohne,undefined);
});

test('Sachsen: ein Umbruch in der Überschrift ist ein Abstand',()=>{
  const v=ausRevosax('<html><body><div id="lesetext"><section title="Abschnitt 1&lt;br /&gt;Allgemeines" data-level="1"><section title="§ 1&lt;br /&gt;Zweck" data-level="2"><p>Ein Satz.</p></section></section></div></body></html>');
  assert.equal(v.teile[0].titel,'Zweck');assert.deepEqual(v.teile[0].gliederung,['Abschnitt 1 Allgemeines']);
});

test('Eine leere Zeile fällt aus der Tabelle, und was von oben in sie hineinreicht, wird um sie kürzer (HOAI, Anlage 10: «LPH 6»)',()=>{
  const zeile=(...z)=>'<row>'+z.map(([a,t])=>'<entry'+a+'>'+t+'</entry>').join('')+'</row>',t=teil(gesetz(norm('<enbez>Anlage 10</enbez><titel>Leistungsbild</titel>','<P><table><tgroup cols="2"><colspec colname="c1"/><colspec colname="c2"/><tbody>'+
    zeile([' colname="c1" morerows="1"','Grundleistung'],[' colname="c2" morerows="1"','Besondere Leistung'])+zeile(['',''])+zeile([' namest="c1" nameend="c2"','LPH 6'])+'</tbody></tgroup></table></P>')),'Anlage 10').inhalt[0][2].find(x=>x[0]==='t');
  assert.deepEqual(t[2],[[['Grundleistung',1,1],['Besondere Leistung',1,1]],[['LPH 6',2,1]]]);
});

test('Nordrhein-Westfalen: «VI. Abschnitt» und darunter, wie er heißt, ist die Gliederung und nicht das Ende des Paragrafen davor',()=>{
  const v=ausMarkdown(md('<!-- norm id="eingangsformel" -->\n## Eingangsformel\n\n**Vom 15. April 1969**\n\nI. Abschnitt  \nGrenzabstände für Gebäude\n\n<!-- norm id="par1" -->\n## § 1 Gebäude\n\nEin Satz.\n\nVI. Abschnitt  \nHöherführen von Schornsteinen, Lüftungsleitungen  \nund Antennenanlagen\n\n<!-- norm id="par26" -->\n## § 26 Inhalt\n\nNoch ein Satz.\n','land: NW\nstand: Probe'),{land:'NW'});
  assert.deepEqual(v.teile.map(t=>[t.nr,t.gliederung,t.volltext.trim()]),[['§ 1',['I. Abschnitt Grenzabstände für Gebäude'],'Ein Satz.'],['§ 26',['VI. Abschnitt Höherführen von Schornsteinen, Lüftungsleitungen und Antennenanlagen'],'Noch ein Satz.']]);
});
