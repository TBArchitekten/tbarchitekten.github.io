// Vergabe abschließen (19.12.2026): Termine der Vergabe, was je Dokument fehlt, Kostenstand je KG, Auftrags-LV als
// GAEB X86, die Bürovorlagen als Word (Inhalt ohne Platzhalter) und die Auftragspreise als Excel. Muster-Daten, kein Netz.
// 20.12.2026: Vorlagen gegen VOB/A 2019, VOB/B 2016, BGB § 150 und das VHB Bund geprüft: Wertung mit Nachlass in Prozent,
// keine Namen anderer Bieter in der Aufforderung, Rangfolge der Vertragsbestandteile, verspäteter Zuschlag.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js'),X=require('../projektdokumente-export.js'),I=require('../kosten-import.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));

function fall(ve='05',{vorschlag=null,begruendung=''}={}){
  const lv=MUSTER.lvs.find(x=>x.ve===ve),plan=MUSTER.vergabeplan.find(x=>x.ve===ve);
  const angebote=INDEX.angebote.filter(a=>a.ve===ve).map(a=>L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)));
  return {projekt:lv.projekt,angaben:{...MUSTER.projektangaben,nebenangebote:'mitHaupt'},termine:D.termine(plan),plan,lv,
    ps:P.preisspiegel(lv,angebote),angebote,vorschlag,begruendung};
}
async function wordText(d){
  const b=X.docx(d,new Date('2026-12-19T08:00:00Z'));
  const zip=await I.zipDateien(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  const xml=await zip.text('word/document.xml');
  return {xml,text:xml.replace(/<w:br w:type="page"\/>/g,'\n\f\n').replace(/<w:br\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'')
    .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')};
}

test('Termine: Fragefrist eine Woche vor der Angebotsfrist, Bindefrist 7 Kalendertage nach dem Auftrag; Hinweise',()=>{
  const plan=MUSTER.vergabeplan.find(x=>x.ve==='05');
  assert.equal(MUSTER.vergabeplan.length,24);
  assert.deepEqual(D.termine(plan),{versand:'2027-08-09',angebotsfrist:'2027-08-30',uhrzeit:'12:00',fragenBis:'2027-08-23',bindefrist:'2027-09-23',
    vorschlag:'2027-09-09',entscheidung:'2027-09-16',auftrag:'2027-09-16',ausfuehrungVon:'2027-12-13',ausfuehrungBis:'2028-01-13'});
  assert.deepEqual(D.pruefe(fall('05')),[]);
  // Kurze Angebotsfrist: die Fragefrist liegt mindestens 3 Tage nach dem Versand.
  assert.equal(D.termine({...plan,versand:'2027-08-25'}).fragenBis,'2027-08-28');
  const f=fall('05');f.termine.bindefrist='2027-10-15';f.termine.auftrag='2027-10-20';
  assert.deepEqual(D.pruefe(f),['Bindefrist 46 Kalendertage nach der Angebotsfrist; mehr als 30 nur in begründeten Fällen (VOB/A § 10 Abs. 4 als Vorbild).',
    'Der Auftrag ist nach dem Ende der Bindefrist geplant.']);
  f.termine.vorschlag='2027-08-20';
  assert.match(D.pruefe(f)[0],/Vergabevorschlag \(20\.08\.2027\) liegt vor Angebotsfrist \(30\.08\.2027\)/);
  assert.deepEqual(D.termine(null).angebotsfrist,'');
  // Angebotsfrist unter zehn Kalendertagen nach dem Versand (wie der Vergabeterminplan).
  const g=fall('05');g.termine.versand='2027-08-23';g.termine.fragenBis='2027-08-26';
  assert.deepEqual(D.pruefe(g),['Angebotsfrist 7 Kalendertage nach dem Versand; mindestens 10 (VOB/A § 10 Abs. 1 als Vorbild).']);
  g.termine.versand='2027-08-20';assert.deepEqual(D.pruefe(g),[]);
});

test('Was fehlt: Vorschlag, vollständiges Angebot, Begründung bei Rang 2 oder Prüfhinweisen, Angaben',()=>{
  const f=fall('05');
  assert.deepEqual(D.fehlt('aufforderung',f),[]);
  assert.deepEqual(D.fehlt('bietergespraech',f),[]);
  for(const d of ['vorschlag','vermerk','auftrag','absagen'])assert.deepEqual(D.fehlt(d,f),['Vorschlag'],d);
  const d=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter D');
  assert.deepEqual(D.fehlt('vorschlag',{...f,vorschlag:d}),['ein vollständiges Angebot als Vorschlag']);
  const a=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter A');
  assert.equal(D.braucheBegruendung(f.ps,a),true,'Rang 2');
  assert.deepEqual(D.fehlt('vorschlag',{...f,vorschlag:a}),['Begründung']);
  assert.deepEqual(D.fehlt('vorschlag',{...f,vorschlag:a,begruendung:'Nach Aufklärung.'}),[]);
  const leer={...f,angaben:{bauherrschaft:{name:''},bauvorhaben:'',verfahren:''},termine:D.termine(null)};
  assert.deepEqual(D.fehlt('aufforderung',leer),['Bauherrschaft','Bauvorhaben','Angebotsfrist','Fragen bis','Bindefrist','Verfahren']);
  // Das Auftragsschreiben braucht Beginn und Fertigstellung als Vertragsfristen.
  assert.deepEqual(D.fehlt('auftrag',{...f,vorschlag:a,begruendung:'x',termine:{...f.termine,ausfuehrungVon:'',ausfuehrungBis:''}}),['Ausführung von','Ausführung bis']);
  assert.throws(()=>D.dokument('vorschlag',f),/Für «Vergabevorschlag» fehlt: Vorschlag\./);
  // Ohne Auffälligkeiten und auf Rang 1 braucht es keine Begründung.
  const lv=L.leer({titel:'Klein',ve:'99'});
  lv.bereiche=[{id:'b1',oz:'',titel:'T',positionen:[{id:'p1',oz:'',kurztext:'A',menge:'1',einheit:'St',ep:'100',art:'normal',kg:'300'}]}];
  const klein=L.nummerieren(lv);
  const an=n=>({phase:'X84',bieter:{name:'B'+n},summe:null,lv:{bereiche:[{oz:'01',positionen:[{oz:'0010',menge:'1',ep:String(n)}],bereiche:[]}]},warnungen:[]});
  const ps=P.preisspiegel(klein,[an(100),an(105)]);
  assert.equal(D.braucheBegruendung(ps,0),false);
});

test('Kostenstand je KG und Auftrags-LV als GAEB X86 mit Auftraggeber, Auftragnehmer und den Preisen des Vorschlags',()=>{
  const f=fall('05'),a=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter A');
  const k=D.kostenstand(f.lv,f.ps,a);
  assert.deepEqual(k.zeilen.map(z=>[z.kg,L.euro(z.vorgabeCent),L.euro(z.lvCent),L.euro(z.auftragCent),L.euro(z.abweichungCent),z.prozent]),
    [['334','260.000,00 €','232.988,00 €','227.661,40 €','−32.338,60 €',-12.44],['391','4.000,00 €','3.500,00 €','3.361,00 €','−639,00 €',-15.98]]);
  assert.equal(L.euro(k.summe.auftragCent),'231.022,40 €');
  assert.equal(D.kostenstand(f.lv,f.ps,null).zeilen[0].auftragCent,null);
  const st=D.auftragsLv(f.lv,f.ps,a);
  assert.equal(L.rechne(st).nettoCent,f.ps.bieter[a].geprueftCent);
  assert.equal(st.kostenvorgaben,undefined,'keine Kostenvorgaben im Auftrag');
  const xml=L.gaebSchreiben(st,{phase:'X86',datum:'2027-09-16',auftragsdatum:'2027-09-16',bieter:{...f.angebote[a].bieter},auftraggeber:MUSTER.projektangaben.bauherrschaft});
  assert.match(xml,/<GAEB xmlns="http:\/\/www\.gaeb\.de\/GAEB_DA_XML\/DA86\/3\.3">/);
  assert.match(xml,/<AwardInfo><Cur>EUR<\/Cur><CurLbl>Euro<\/CurLbl><ContrDate>2027-09-16<\/ContrDate><\/AwardInfo>\n  <OWN><Address><Name1>Bauherrschaft Muster-Villa<\/Name1>/);
  assert.match(xml,/<\/OWN>\n  <CTR><Address><Name1>Muster-Bieter A<\/Name1>/);
  // Reihenfolge je Position wie im Schema: Art, Menge, Einheit, Einheitspreis, Gesamtbetrag, Texte.
  assert.match(xml,/<Item ID="I_\d+" RNoPart="0010"><LumpSumItem>Yes<\/LumpSumItem><Qty>1\.000<\/Qty><QU>psch<\/QU><UP>3361\.00<\/UP><IT>3361\.00<\/IT><Description>/);
  assert.match(xml,/<\/Itemlist>\n\s+<\/BoQBody>\n\s+<Totals><Total>/,'Summen je Titel');
  const g=L.gaebLesen(xml);
  assert.equal(g.phase,'X86');assert.equal(g.summe,'231022.4');assert.equal(g.auftragsdatum,'2027-09-16');
  assert.equal(g.auftraggeber.name,'Bauherrschaft Muster-Villa');assert.equal(g.bieter.name,'Muster-Bieter A');
  assert.ok([...L.allePositionen(g.lv)].every(({position:p})=>p.kurztext&&p.ep!==undefined));
  const d=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter D');
  assert.throws(()=>D.auftragsLv(f.lv,f.ps,d),/unvollständig/);
});

test('Bürovorlagen: Aufforderung, Bietergespräch, Vergabevorschlag, Vergabevermerk, Auftragsschreiben, Absagen',async()=>{
  const f=fall('05');
  const auf=await wordText(D.dokument('aufforderung',f));
  for(const t of ['Aufforderung zur Abgabe eines Angebots','30.08.2027, 12:00 Uhr','Angebot an\ndie Bauherrschaft',
    'bis 23.08.2027 in Textform, ebenso Hinweise auf Unklarheiten in den Vergabeunterlagen; die Antworten erhalten alle Bieter gleich',
    'bis 23.09.2027','zugelassen, nur zusammen mit einem Hauptangebot','geplant am 16.09.2027','13.12.2027 bis 13.01.2028, nach dem Bauzeitenplan des Projekts',
    'der Preis: die geprüfte Angebotssumme netto ohne Bedarfspositionen, abzüglich eines Nachlasses ohne Bedingungen in Prozent',
    'fehlende Preise werden grundsätzlich nicht nachgefordert','Stimmt ein Gesamtbetrag nicht mit Menge × Einheitspreis überein, gilt der Einheitspreis.',
    'Preisnachlässe ohne Bedingungen bitte nur als Prozentsatz auf die Angebotssumme in der GAEB-Datei (X84) angeben','nicht gewertete Nachlässe bleiben Teil des Angebots',
    'Allgemeine Geschäftsbedingungen des Bieters werden nicht Vertragsbestandteil','erst nach Ablauf der Angebotsfrist geprüft',
    'Anlagen: Leistungsverzeichnis VE 05 Fenster und Außentüren als GAEB-Datei (X83) und als PDF'])assert.ok(auf.text.includes(t),t);
  // Jeder Bieter erhält dasselbe Schreiben ohne die Namen der anderen (VOB/A § 12a Abs. 3).
  assert.doesNotMatch(auf.text,/Muster-Bieter|Verteiler/);
  const c=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter C');
  const ges=D.dokument('bietergespraech',f,{bieter:c});
  assert.equal(ges.datei,'Bietergespraech_VE05_Muster-Bieter_C.docx');
  const g=await wordText(ges);
  for(const t of ['Position 01.0010 Baustelleneinrichtung','Einheitspreis +110,8 % zum Median der Angebote','Einheitspreis 0,00 €. Ist die Leistung in anderen Positionen enthalten',
    'Hinweis auf Mischkalkulation','13,2 % unter dem nächsten Angebot. Bitte die Preisermittlung erläutern','Antwort des Bieters','Bieter: Muster-Bieter C (bestätigt)',
    'Vertraulich. Gegenstand ist die Aufklärung des Angebots'])assert.ok(g.text.includes(t),t);
  assert.equal(D.gespraechsPunkte(f,c).length,11,'acht aus den Hinweisen, drei feste');
  // Fehlende Preise: nicht nachfordern, außer bei unwesentlichen Positionen (VOB/A § 16a Abs. 2).
  const dd=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter D');
  assert.match(D.gespraechsPunkte(f,dd).map(x=>x[1]).join('\n'),/Ohne Einheitspreis: das Angebot ist unvollständig\. Nachgefordert wird der Preis nur, wenn die Position unwesentlich ist/);
  const a=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter A');
  const mit={...f,vorschlag:a,begruendung:'Muster-Bieter C hat die Preise im Bietergespräch nicht schlüssig erklärt; Muster-Bieter A ist das wirtschaftlichste Angebot ohne Auffälligkeiten.'};
  const vs=await wordText(D.dokument('vorschlag',mit));
  for(const t of ['Vergabevorschlag','4 eingegangen, Angebotsfrist 30.08.2027','Entscheidung erbeten bis','16.09.2027',
    'Wir schlagen vor, den Auftrag an Muster-Bieter A, Musterstadt, zu erteilen: Auftragssumme 231.022,40 € netto, 274.916,66 € brutto.',
    mit.begruendung,'Muster-Bieter B: 1 Rechenfehler, gewertet mit dem Einheitspreis; Summe laut Angebot 244.420,40 €; Nachlass 2 % laut GAEB-Datei, gewertet: Wertungssumme 242.205,43 €.',
    'Wertungs-\nsumme netto','242.205,43 €\n(−2 %)','Einen Rang haben nur vollständige Angebote, nach der Wertungssumme.','Zuschlagskriterium\nPreis',
    'Muster-Bieter D, Musterstadt (unvollständig)','227.661,40 €','Einverstanden: Auftrag an Muster-Bieter A.'])assert.ok(vs.text.includes(t),t);
  const vm=await wordText(D.dokument('vermerk',mit));
  for(const t of ['Vergabevermerk','Freigabe der Vergabeunterlagen durch die Bauherrschaft','06.08.2027','Versand an 4 Bieter','09.08.2027','Ende der Bindefrist','23.09.2027',
    'Vorschlag: Auftrag an Muster-Bieter A, Musterstadt, 231.022,40 € netto','Ergebnis je Bieter',
    'Muster-Bieter C: Rang 1, nicht vorgeschlagen; Gründe in der Begründung.','Muster-Bieter A: Rang 2, vorgeschlagen; Gründe in der Begründung.',
    'Muster-Bieter B: Rang 3, nicht vorgeschlagen: höherer Preis nach der Wertung.','Muster-Bieter D: unvollständig, ohne Rang; nicht gewertet.',
    'Zuschlagskriterium ist der Preis; Nachlässe ohne Bedingungen zählen, wenn sie als Prozentsatz in der GAEB-Datei stehen, Skonti nicht.'])assert.ok(vm.text.includes(t),t);
  const au=await wordText(D.dokument('auftrag',mit));
  for(const t of ['Bauherrschaft Muster-Villa · Beispielweg 2 · 00000 Musterstadt','Muster-Bieter A\nBeispielweg 1\n00000 Musterstadt','Musterstadt, 16.09.2027',
    'Auftrag: VE 05 Fenster und Außentüren','auf Grundlage Ihres Angebots vom 30.08.2027',
    '231.022,40 € netto zuzüglich 19 % Umsatzsteuer (43.894,26 €), 274.916,66 € brutto; vorläufig, nach den Mengen des Leistungsverzeichnisses',
    'Beginn der Ausführung am 13.12.2027, Fertigstellung bis 13.01.2028 (Vertragsfristen)','(Einzelfristen, keine Vertragsfristen)',
    'Bei Widersprüchen gelten sie in dieser Reihenfolge:\n1. dieses Auftragsschreiben\n2. die Leistungsbeschreibung: das Leistungsverzeichnis in der Auftragsfassung (GAEB X86)',
    '4. die Allgemeinen Technischen Vertragsbedingungen für Bauleistungen (VOB/C)\n5. die VOB/B in der bei Vertragsschluss geltenden Fassung',
    'Allgemeine Geschäftsbedingungen des Auftragnehmers werden nicht Vertragsbestandteil.',
    'Bitte bestätigen Sie den Eingang dieses Auftrags innerhalb von 7 Kalendertagen in Textform.','Auftraggeber: Bauherrschaft Muster-Villa'])assert.ok(au.text.includes(t),t);
  assert.doesNotMatch(au.text,/Nachlass/,'A hat keinen Nachlass');
  assert.equal(D.dokument('auftrag',mit).fusszeile,'Vorbereitet von Titus Bernhard Architekten BDA · Auftragsschreiben · VE 05');
  assert.equal(D.dokument('vorschlag',mit).fusszeile,'Titus Bernhard Architekten BDA · Vergabevorschlag · VE 05');
  const ab=await wordText(D.dokument('absagen',mit));
  assert.equal((ab.xml.match(/<w:br w:type="page"\/>/g)||[]).length,2,'drei Schreiben');
  for(const n of ['Muster-Bieter B','Muster-Bieter C','Muster-Bieter D'])assert.ok(ab.text.includes(n),n);
  assert.ok(!ab.text.includes('Muster-Bieter A'),'keine Absage an den Vorschlag');
  // Keine Platzhalter in den Dokumenten an Bauherrschaft und Bieter.
  for(const [n,d] of [['Aufforderung',auf],['Vorschlag',vs],['Vermerk',vm],['Auftrag',au],['Absagen',ab]])
    assert.doesNotMatch(d.text,/\[|\]|TODO|xx\.xx|undefined|null|NaN/,n);
});

test('Wertung: Nachlass in Prozent laut GAEB-Datei zählt, als Betrag nicht; Vorschlag, Auftrag und Auftragspreise danach',async()=>{
  const lv=L.leer({titel:'Klein',ve:'98'});
  lv.bereiche=[{id:'b1',oz:'',titel:'T',positionen:[{id:'p1',oz:'',kurztext:'A',menge:'10',einheit:'St',ep:'100',art:'normal',kg:'300'}]}];
  const klein=L.nummerieren(lv);
  const an=(n,ep,nachlass=null,menge='10')=>({phase:'X84',datum:'2027-08-30',bieter:{name:n,strasse:'Weg 1',plz:'00000',ort:'Musterstadt'},summe:null,summen:nachlass,
    lv:{bereiche:[{oz:'01',positionen:[{oz:'0010',menge,ep}],bereiche:[]}]},warnungen:[]});
  // A 1.000 €, B 1.020 € mit 3 % Nachlass: Wertungssumme 989,40 €, B ist Rang 1 nach der Wertung (im Preisspiegel Rang 2).
  const prozent={total:'1020',nachlassProzent:'3',nachlassBetrag:null,nachNachlass:'989.4',netto:null,brutto:null};
  const ps=P.preisspiegel(klein,[an('A','100'),an('B','102',prozent)]);
  const w=D.wertung(ps);
  assert.equal(w.je.get(1).wertungCent,98940n);assert.equal(w.je.get(1).nachlassCent,3060n);assert.equal(w.je.get(1).prozent,'3');
  assert.equal(w.rang.get(1),1);assert.equal(w.rang.get(0),2);assert.equal(w.aendert,true);assert.equal(w.mitNachlass,true);
  assert.equal(ps.bieter[0].rang,1,'der Preisspiegel bleibt bei der geprüften Summe');
  assert.equal(D.braucheBegruendung(ps,0),true,'A ist nach der Wertung Rang 2');
  assert.equal(D.braucheBegruendung(ps,1),true,'B: das Büro bestätigt, dass der Nachlass ohne Bedingungen gilt');
  assert.deepEqual(D.feststellungen(ps.bieter[1],{ps,j:1}),['Nachlass 3 % laut GAEB-Datei, gewertet: Wertungssumme 989,40 €']);
  assert.deepEqual(D.auftragssumme(ps,1),{geprueftCent:102000n,prozent:'3',betragCent:null,abzugCent:3060n,nettoCent:98940n});
  const basis=fall('05'),mitB={...basis,lv:klein,ps,angebote:[an('A','100'),an('B','102',prozent)],vorschlag:1,begruendung:'Nachlass ohne Bedingungen bestätigt.'};
  const vs=await wordText(D.dokument('vorschlag',mitB));
  for(const t of ['Wir schlagen vor, den Auftrag an B, Musterstadt, zu erteilen: Auftragssumme 989,40 € netto (geprüfte Summe 1.020,00 € abzüglich 3 % Nachlass (30,60 €)), 1.177,39 € brutto.',
    'Wertungs-\nsumme netto','989,40 €\n(−3 %)'])assert.ok(vs.text.includes(t),t);
  const au=await wordText(D.dokument('auftrag',mitB));
  for(const t of ['Nachlass\n3 % ohne Bedingungen auf die Abrechnungssumme, laut Ihrem Angebot',
    'geprüfte Angebotssumme 1.020,00 € netto, abzüglich Nachlass 30,60 €: 989,40 € netto zuzüglich 19 % Umsatzsteuer (187,99 €), 1.177,39 € brutto'])assert.ok(au.text.includes(t),t);
  const bl=D.auftragspreise(mitB);
  assert.deepEqual(bl.zeilen.slice(1).map(z=>[z[1],z[7]]),[['Auftragssumme netto (ohne Bedarfspositionen)',{formel:'SUMIF($C$7:$C$7,"<>Bedarf",H7:H7)',wert:'1020',betrag:true}],
    ['Nachlass 3 % laut Angebot',{formel:'-ROUND(H8*3/100,2)',wert:'-30.6',betrag:true}],['Auftragssumme netto nach Nachlass',{formel:'H8+H9',wert:'989.4',betrag:true}]]);
  // Nachlass als Betrag: nicht gewertet (A bleibt vorn), aber Teil des Angebots und damit des Auftrags.
  const betrag={total:'1020',nachlassProzent:null,nachlassBetrag:'10',nachNachlass:'1010',netto:null,brutto:null};
  const ps2=P.preisspiegel(klein,[an('A','100'),an('B','102',betrag)]);
  const w2=D.wertung(ps2);
  assert.equal(w2.je.get(1).wertungCent,102000n);assert.equal(w2.je.get(1).betragCent,1000n);assert.equal(w2.mitNachlass,false);assert.equal(w2.aendert,false);
  assert.deepEqual(D.feststellungen(ps2.bieter[1],{ps:ps2,j:1}),['Nachlass 10,00 € als Betrag angeboten, nicht gewertet (gewertet werden Nachlässe in Prozent), bleibt Teil des Angebots']);
  assert.equal(D.auftragssumme(ps2,1).nettoCent,101000n);
  const au2=await wordText(D.dokument('auftrag',{...mitB,ps:ps2,angebote:[an('A','100'),an('B','102',betrag)]}));
  assert.ok(au2.text.includes('Nachlass\n10,00 € auf die Abrechnungssumme, laut Ihrem Angebot'));
  assert.ok(au2.text.includes('geprüfte Angebotssumme 1.020,00 € netto, abzüglich Nachlass 10,00 €: 1.010,00 € netto'));
  // Verspäteter Zuschlag und geänderte Mengen: der Bieter soll sich über die Annahme erklären (BGB § 150, VOB/A § 18 Abs. 2).
  const ps3=P.preisspiegel(klein,[an('A','100',null,'9'),an('B','102')]);
  const spaet={...basis,lv:klein,ps:ps3,angebote:[an('A','100',null,'9'),an('B','102')],vorschlag:0,begruendung:'Menge aufgeklärt.',termine:{...basis.termine,auftrag:'2027-09-30'}};
  const au3=await wordText(D.dokument('auftrag',spaet));
  assert.ok(au3.text.includes('Die Bindefrist Ihres Angebots endete am 23.09.2027. Grundlage des Auftrags sind die Mengen des Leistungsverzeichnisses; Ihr Angebot nannte bei 1 Position eine andere Menge. Bitte erklären Sie uns deshalb unverzüglich in Textform, ob Sie den Auftrag so annehmen.'));
  assert.doesNotMatch(au3.text,/Bitte bestätigen Sie den Eingang/);
});

test('Auftragspreise: Excel mit Herkunft und Formeln, Summe wie der Auftrag',async()=>{
  const f=fall('16'),fi=f.ps.bieter.findIndex(b=>b.name==='Muster-Bieter F');
  const bl=D.auftragspreise({...f,vorschlag:fi,begruendung:'Nach Aufklärung der Preise.'},{stand:'19.12.2026'});
  assert.deepEqual(bl.koepfe,['OZ','Leistung','Art','KG','Menge','Einheit','EP Auftrag','GP Auftrag','EP bepreistes LV','zum Median','Herkunft']);
  assert.deepEqual(bl.zeilen[0].slice(0,8),['01.0010','Baustelleneinrichtung','Pauschal','391',1,'psch',{betrag:1264},{formel:'ROUND(E7*G7,2)',wert:'1264',betrag:true}]);
  assert.equal(bl.zeilen[0][10],'Angebot Muster-Bieter F vom 25.04.2028');
  const b=X.xlsx(bl,new Date('2026-12-19T08:00:00Z'));
  const z=(await I.leseXlsxBlaetter(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)))[0].zeilen;
  assert.equal(z.find(r=>/^Auftragssumme netto/.test(r[1]))[7],'49325');
  assert.throws(()=>D.auftragspreise(f),/fehlt: Vorschlag/);
});
