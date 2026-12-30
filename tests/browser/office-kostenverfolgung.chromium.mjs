// Kostenverfolgung im Browser (29.12.2026): ein erfundenes Haus auf der Baustelle. Die Übersicht mit Prognose, Ursachen und zwei Ordnungen; ein Auftrag aus der Vergabe; ein
// Nachtrag, der entschieden wird; eine Rechnung vom PDF bis zur Zahlung, mit Prüfvermerk; eine E-Rechnung ohne KI. Supabase ist im Speicher nachgebaut: kein Netz, keine
// Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {seite,inWork,BAUSTELLE,LEER,rechnungPdf,glatt,ICH} from './fixtures/kostenverfolgung-seite.mjs';
import * as F from '../fixtures/kostenverfolgung.mjs';
const require=createRequire(import.meta.url),Z=require('../fixtures/zugferd-pdf.cjs'),RE=require('../../rechnung-kern.js');
const zeile=(page,name)=>page.locator('.kv-tabelle tbody tr',{has:page.getByRole('button',{name,exact:true})}),zellen=async l=>(await l.locator('td').allInnerTexts()).map(t=>glatt(t).replace(/ /g,' ')),pdf=(name,buffer)=>({name,mimeType:'application/pdf',buffer});

test('Übersicht: was das Haus am Ende kostet, warum, und was zu tun ist',async()=>{
  const t=await seite(),{page}=t;await t.foto('uebersicht');
  assert.equal(glatt(await page.locator('.kv-gross').innerText()),'1.606.500 €');assert.match(await t.text('.kv-unter'),/^Prognose netto, 56\.500 € über dem Budget von 1\.550\.000 € \(Kostenberechnung vom 18\.12\.2026\)$/);
  assert.match(await t.text('.kv-legende'),/abgerechnet 332\.900 € beauftragt 499\.900 € noch zu vergeben 773\.700 €/);
  assert.deepEqual((await page.locator('.kv-warum li').allInnerTexts()).map(glatt),['Entscheidungen der Bauherrschaft Terrazzo statt Parkett, Raffstores +23.900 €','Nachträge Fels in der Baugrube, Stützwand 40 cm höher +19.200 €','Preise der Firmen vier Aufträge, ein Angebot, ein LV +13.400 €']);
  assert.deepEqual(await zellen(zeile(page,'01 Rohbau')),['01 Rohbau beauftragt, 2 Nachträge','412.000','438.500','+26.500','65 %']);assert.deepEqual(await zellen(page.locator('.kv-tabelle tfoot tr')),['Zusammen','1.550.000','1.606.500','+56.500','21 %']);
  // Was noch offen ist und kostet, was das Budget sagt, bleibt eine Zeile, bis jemand sie aufklappt
  const n=await page.locator('.kv-tabelle tbody tr').count();await page.click('[data-kv=offene]');assert.equal(await page.locator('.kv-tabelle tbody tr').count(),n+2);await page.click('[data-kv=offene]');
  // Je Kostengruppe geht es auf den Euro auf
  await t.knopf('Nach Kostengruppe').click();await page.click('[data-kv=kg][data-id="300"]');await t.foto('kostengruppen');const zahl=x=>Number(x.replace(/\./g,'').replace('−','-').replace('+','')),ebene=async e=>Promise.all((await page.locator('.kv-tabelle tbody tr.e'+e).all()).map(zellen));
  const eins=await ebene(1),zwei=await ebene(2);for(const k of [1,2,3])assert.equal(eins.reduce((s,z)=>s+zahl(z[k]),0),[0,1550000,1606500,56500][k]);for(const k of [1,2,3])assert.equal(zwei.reduce((s,z)=>s+zahl(z[k]),0),zahl(eins[0][k]),'300 aus ihren Teilen');
  // Brutto ist dieselbe Rechnung mit der Umsatzsteuer; beides merkt sich das Gerät
  await page.click('[data-kv=steuer]');assert.equal(glatt(await page.locator('.kv-gross').innerText()),'1.911.735 €');await page.reload();await page.locator('.kv-gross').waitFor();assert.match(await t.text('.kv-unter'),/^Prognose brutto/);assert.equal(await page.getAttribute('[data-kv=sicht][data-id=kg]','aria-pressed'),'true');
  // Von dem, was zu tun ist, direkt dorthin; zurück führt zurück
  await page.locator('.kv-jetzt').getByRole('button',{name:'Rechnung prüfen'}).click();await page.locator('h1',{hasText:'3. Abschlagsrechnung prüfen'}).waitFor();await page.goBack();await page.locator('.kv-gross').waitFor();
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Auftrag erteilt: aus der Vergabe, mit den Bedingungen des Vertrags; ab da zählt er',async()=>{
  const t=await seite(undefined,{frage:'&vergabe='+F.V(5)+'&auftrag=neu'}),{page}=t;await page.locator('dialog[open]',{hasText:'Auftrag erteilt'}).waitFor();
  await t.fuelle({firma:'Haustechnik Beispiel GmbH',cent:'239.800 - 2 %',am:'2027-05-03',einbehalt:'12',skonto:'3'});await t.ja();assert.match(await t.text('dialog[open] .tf-fehler'),/ist kein Betrag|Mehr als zehn Prozent/);
  await t.fuelle({cent:'235.000'});await t.ja();assert.match(await t.text('dialog[open] .tf-fehler'),/Mehr als zehn Prozent/);await t.fuelle({einbehalt:'5'});await t.ja();assert.match(await t.text('dialog[open] .tf-fehler'),/Zum Skonto gehört eine Frist/);await t.fuelle({skonto_tage:'10'});await t.foto('auftrag',{fullPage:false});await t.ja();
  await t.melde('Auftrag festgehalten');const [a]=(await t.db('office_auftraege')).filter(a=>a.vergabe_id===F.V(5));assert.equal(a.auftrag_cent,23500000);assert.deepEqual([a.firma,a.auftrag_am,a.nr,a.bedingungen.einbehalt,a.bedingungen.skonto_tage,a.bedingungen.frist_abschlag],['Haustechnik Beispiel GmbH','2027-05-03','05',5,10,21]);
  assert.match(await t.text(),/05 Heizung, Lüftung, Sanitär Haustechnik Beispiel GmbH · beauftragt .*Prognose 235\.000 € −1\.000 € zum Budget 5 % Sicherheitseinbehalt, 3 % Skonto binnen 10 Tagen\./);
  await t.knopf('‹ Kostenverfolgung').click();assert.equal(glatt(await page.locator('.kv-gross').innerText()),'1.601.700 €');assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Nachträge: ein offener zählt mit, ein abgelehnter nie; die Nummer gibt es einmal',async()=>{
  const t=await seite(),{page}=t;await t.knopf('01 Rohbau').click();await t.foto('einheit');assert.match(await t.text('.kv-kette'),/Budget 412\.000 € .*LV 428\.500 € .*Auftrag 419\.300 € .*Nachträge \+19\.200 € einer noch offen Prognose 438\.500 €/);
  await page.getByRole('button',{name:/^N2 /}).click();await t.fuelle({stand:'abgelehnt'});await t.ja();await t.melde('Gespeichert');assert.match(await t.text('.kv-kette'),/Nachträge \+12\.400 € beauftragt Prognose 431\.700 €/);assert.equal((await t.db('office_nachtraege')).find(n=>n.id===F.N(2)).entschieden_am,'2027-05-04');
  await page.locator('.kv-tun [data-kv=nachtrag]').click();await t.fuelle({titel:'Ringerder',angebot:'1.800 + 240',grund:'bauherrschaft'});await t.foto('nachtrag',{fullPage:false});await t.ja();await page.getByRole('button',{name:/^N4 /}).waitFor();const neu=(await t.db('office_nachtraege')).at(-1);assert.deepEqual([neu.nr,neu.angebot_cent,neu.cent,neu.stand,neu.auftrag_id],[4,204000,null,'offen',F.A(1)]);
  assert.match(await t.text('.kv-kette'),/Prognose 433\.740 €/);await t.knopf('‹ Kostenverfolgung').click();assert.match(await t.text('.kv-warum'),/Entscheidungen der Bauherrschaft Terrazzo statt Parkett, Ringerder, Raffstores \+25\.940 €/);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Rechnung: vom PDF der Firma bis zur Zahlung, mit Korrektur und Prüfvermerk',async()=>{
  const db=BAUSTELLE();db.office_rechnungen=db.office_rechnungen.filter(r=>r.id!==F.RE(3));const t=await seite(db,{gelesen:F.GELESEN()}),{page}=t;await t.knopf('01 Rohbau').click();await page.click('[data-kv=rechnung-neu]');
  await page.locator('dialog[open] input[type=file]').setInputFiles(pdf('Rechnung 2027-118.pdf',rechnungPdf()));await page.locator('.kv-blatt canvas').waitFor();await page.locator('.kv-marke.frage').waitFor();await t.foto('rechnung');
  // Was die Prüfung nicht braucht, ist nicht hinausgegangen
  const [,frage]=(await t.rpc()).find(r=>r[0]==='fn:office-rechnung-ai');assert.equal(frage.action,'lesen');assert.match(frage.text,/02\.0030.*186,000/);assert.doesNotMatch(frage.text,/DE12|5001 0517|089 1234567/);
  assert.match(await t.text(),/Eingegangen 04\.05\.2027, mit Skonto bis 18\.05\.2027, fällig am 25\.05\.2027/);const fragen=()=>page.locator('.kv-befunde li.frage');assert.equal(await fragen().count(),1);assert.match(glatt(await fragen().innerText()),/186 m² abgerechnet, im Auftrag 160 m² Das Aufmaß fehlt\. Über zehn Prozent mehr/);
  // Die geprüfte Menge: gerechnet wird überall, mit Komma oder als kleine Rechnung
  await page.getByRole('button',{name:'Andere Menge'}).click();await page.locator('dialog[open] input').fill('160 + 1,4');await t.ja();await page.locator('.kv-befunde',{hasText:'Korrigiert auf 161,4 m², −4.182,00 €.'}).waitFor();assert.equal(await fragen().count(),0);
  assert.match(await t.text('.kv-rechnung'),/Korrekturen −4\.182,00 schon geprüft −212\.000,00 Diese Rechnung, netto 69\.818,00 Umsatzsteuer 19 % 13\.265,42 Rechnungsbetrag 83\.083,42 Sicherheitseinbehalt 5 % ändern −4\.154,17 .*Skonto 2 % bis 18\.05\.2027 −1\.578,59 Zu zahlen 77\.350,66 €/);
  await page.fill('[data-vermerk]','Das Aufmaß der Bodenplatte liegt bei.');await t.knopf('Geprüft, an die Bauherrschaft').click();assert.match(await t.text('dialog[open]'),/^77\.350,66 € zur Zahlung freigeben\?/);await t.ja();await t.melde('Geprüft. Der Prüfvermerk liegt im Desktop');await t.foto('rechnung-geprueft');
  const r=()=>t.db('office_rechnungen').then(l=>l.at(-1)),x=await r();assert.deepEqual([x.stand,x.geprueft_cent,x.einbehalt_cent,x.skonto_cent,x.zahlbar_cent,x.geprueft_von,x.nr,x.pruefung.vermerk],['geprueft',28181800,415417,157859,7735066,ICH,3,'Das Aufmaß der Bodenplatte liegt bei.']);assert.equal(Object.values(x.pruefung.kg).reduce((a,b)=>a+b,0),28181800-1240000,'je Kostengruppe, ohne den Nachtrag');
  const dateien=await t.db('minds_work_files'),v=dateien.find(f=>f.id===x.vermerk_id);assert.equal(v.name,'Prüfvermerk 01 Rohbau 3. Abschlagsrechnung.pdf');assert.equal(dateien.filter(f=>f.folder_id===v.folder_id).length,2,'Rechnung und Vermerk liegen beieinander');
  assert.equal(await page.locator('[data-kr=angaben],[data-kr=menge],[data-vermerk]').count(),0,'Geprüft ist fest');
  // An die Bauherrschaft geht beides in einer Ausgabe
  const [hin]=await Promise.all([page.waitForRequest(r=>/austausch\.html\?/.test(r.url())),page.click('[data-kr=senden]')]),u=new URL(hin.url());assert.equal(u.searchParams.get('dateien'),x.vermerk_id+','+x.datei_id);assert.equal(u.searchParams.get('titel'),'Rechnungsprüfung 01 Rohbau, 3. Abschlagsrechnung');assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Rechnung: zurücknehmen, bezahlt, zurück an die Firma; ohne Datei geht es von Hand',async()=>{
  const t=await seite(undefined,{hash:'#rechnung='+F.RE(3)}),{page}=t;await page.locator('h1',{hasText:'3. Abschlagsrechnung prüfen'}).waitFor();assert.match(await t.text(),/Zu dieser Rechnung liegt keine Datei\..*Von Hand eingetragen\..*Zu zahlen 81\.983,86 €/);
  await t.knopf('Geprüft, an die Bauherrschaft').click();await t.ja();await t.melde('Geprüft');await page.click('[data-kr=bezahlt]');await t.fuelle({am:'2099-01-01'});await t.ja();assert.match(await t.text('dialog[open] .tf-fehler'),/kommt erst noch/);await t.fuelle({am:'2027-05-04'});await t.ja();await t.melde('Als bezahlt eingetragen');
  const r=()=>t.db('office_rechnungen').then(l=>l.find(q=>q.id===F.RE(3)));assert.deepEqual([(await r()).stand,(await r()).bezahlt_cent],['bezahlt',8198386]);await page.click('[data-kr=nicht-bezahlt]');await page.locator('[data-kr=oeffnen]').click();await t.melde('Wieder offen');assert.equal((await r()).zahlbar_cent,null);
  await page.click('[data-kr=zurueck]');await page.locator('dialog[open] input,dialog[open] textarea').first().fill('Das Aufmaß fehlt.');await t.ja();await t.melde('Zurückgegeben');assert.match(await t.text(),/An die Firma zurückgegeben: Das Aufmaß fehlt\. Sie zählt nicht mit\./);await t.knopf('‹ 01 Rohbau').click();assert.match(await t.text(),/3\. Abschlag .*zurückgegeben|3\. Abschlag/);
  // Die berichtigte kommt ohne Datei dazu, als dieselbe Nummer
  await page.click('[data-kv=rechnung-neu]');await page.click('[data-ohne]');assert.equal(await page.inputValue('.kv-form [name=nr]'),'3');await t.fuelle({nummer:'2027-121',gefordert:'281.818',eingegangen:'2027-05-04'});await t.ja();await page.locator('h1',{hasText:'3. Abschlagsrechnung prüfen'}).waitFor();assert.match(await t.text('.kv-rechnung'),/Leistung bis heute laut Rechnung 281\.818,00 .*Diese Rechnung, netto 69\.818,00/);
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Abzüge: der Nachlass aus dem Auftrag, eine Umlage, die mitgeht, und nie mehr, als die Firma fordert',async()=>{
  const db=BAUSTELLE(),datei={id:'dddddddd-0000-4000-8000-000000000009',project_id:db.office_projects[0].id,folder_id:null,name:'RE 118.pdf',mime_type:'application/pdf',size_bytes:9000,storage_path:'rechnung.pdf',metadata:{},created_at:'2027-04-28T08:00:00Z'},lesung=RE.normal({...F.GELESEN(),abzuege:[...F.GELESEN().abzuege,{art:'einbehalt',text:'5 % Sicherheit',nr:null,netto:null,brutto:'4403.00',zeile:''}],zahlbetrag:'83657.00',skonto_prozent:null,skonto_tage:null},RE.zeilen(F.blattText()));
  db.minds_work_files=[datei];db.office_vergaben[0].state.angebote[0].gaeb.summen={nachlassProzent:'2'};db.office_auftraege[0].bedingungen={};Object.assign(db.office_rechnungen.find(r=>r.id===F.RE(3)),{lesung,datei_id:datei.id,nummer:'2027-118'});
  const t=await seite(db,{hash:'#rechnung='+F.RE(3),blobs:{'rechnung.pdf':rechnungPdf()}}),{page}=t;await page.locator('.kv-blatt canvas').waitFor();const punkt=text=>page.locator('.kv-befunde li',{hasText:text});
  // Im Auftrag steht kein Einbehalt, die Firma zieht ihn selbst ab: Gezahlt wird, was sie fordert.
  await punkt('Die Firma fordert 83.657,00 €, hier wären 88.060,00 € zu zahlen').getByRole('button',{name:'Auch einbehalten'}).click();assert.match(await t.text('.kv-rechnung'),/Sicherheitseinbehalt ändern −4\.403,00 .*Zu zahlen 83\.657,00 €/);await punkt('Die Firma fordert').waitFor({state:'detached'});
  await punkt('2 % Nachlass aus dem Auftrag fehlen').getByRole('button',{name:'Abziehen'}).click();assert.match(await t.text('.kv-rechnung'),/laut Rechnung 286\.000,00 Nachlass laut Auftrag, 2 % weg −5\.472,00 schon geprüft/);await punkt('Abgezogen, −5.472,00 €.').waitFor();
  await page.click('[data-kr=abzug]');await t.fuelle({text:'Baustrom und Bauwasser',wert:'nichts'});await t.ja();assert.match(await t.text('dialog[open] .tf-fehler'),/Betrag oder Prozent/);await t.fuelle({wert:'0,5 %'});await t.ja();await page.locator('.kv-rechnung tr',{hasText:'Baustrom'}).waitFor();await t.foto('abzuege');
  assert.match(await t.text('.kv-rechnung'),/Baustrom und Bauwasser 0,5 % weg −1\.430,00 schon geprüft −212\.000,00 Diese Rechnung, netto 67\.098,00/);await punkt('Bodenplatte').getByRole('button',{name:'160 m² nehmen'}).click();assert.match(await t.text('.kv-rechnung'),/Mengen und Preise −4\.420,00 Nachlass laut Auftrag, 2 % weg −5\.472,00 Baustrom und Bauwasser 0,5 % weg −1\.407,90/);
  await t.knopf('Geprüft, an die Bauherrschaft').click();await t.ja();await t.melde('Geprüft');await t.knopf('‹ 01 Rohbau').click();
  // Die nächste nennt wieder die Leistung bis heute: Die Umlage geht mit, der Nachlass wird neu geprüft, und was gekürzt war, steht dabei.
  await page.click('[data-kv=rechnung-neu]');await page.click('[data-ohne]');await t.fuelle({nummer:'2027-140',gefordert:'340.000'});await t.ja();await page.locator('h1',{hasText:'4. Abschlagsrechnung prüfen'}).waitFor();const tab=await t.text('.kv-rechnung');assert.match(tab,/Baustrom und Bauwasser 0,5 % weg −1\.700,00/);assert.doesNotMatch(tab,/Nachlass/);
  await punkt('Beim 3. Abschlag hat das Büro gekürzt').waitFor();assert.match(await t.text('.kv-befunde'),/Bodenplatte, Stahlbeton: 160 m² statt 186 m²\. Bitte sehen, ob es hier wieder dabei ist\./);await page.click('[data-kr=abzug-weg]');await page.locator('.kv-rechnung tr',{hasText:'Baustrom'}).waitFor({state:'detached'});
  assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Nur die neue Leistung: ein Tippen zählt dazu, was schon geprüft ist; eine einzelne Rechnung schließt ab',async()=>{
  const db=BAUSTELLE(),neu=RE.normal({...F.GELESEN(),leistung:'74000.00',netto:'74000.00',abzuege:[],positionen:[]},[]);Object.assign(db.office_rechnungen.find(r=>r.id===F.RE(3)),{lesung:neu,gefordert_cent:7400000});
  const t=await seite(db,{hash:'#rechnung='+F.RE(3)}),{page}=t;await page.locator('.kv-befunde li',{hasText:'Frühere Abschläge sind nicht abgezogen'}).getByRole('button',{name:'Nur die neue Leistung'}).click();await page.locator('.kv-rechnung tr',{hasText:'286.000,00'}).waitFor();assert.match(await t.text('.kv-rechnung'),/Diese Rechnung, netto 74\.000,00/);assert.equal(await page.locator('.kv-befunde li',{hasText:'nicht abgezogen'}).count(),0);
  assert.equal((await t.db('office_rechnungen')).find(r=>r.id===F.RE(3)).lesung.kumuliert,false);await t.ctx.close();
  const e=BAUSTELLE();e.office_rechnungen.push({...e.office_rechnungen[0],id:F.RE(8),auftrag_id:F.A(4),nr:1,stand:'offen',gefordert_cent:6100000,geprueft_cent:null,geprueft_am:null,geprueft_von:null,zahlbar_cent:null,bezahlt_am:null,bezahlt_cent:null,einbehalt_cent:0,lesung:RE.normal({...F.GELESEN(),firma:'Spenglerei Beispiel',art:'einzel',nr:null,leistung:'61000.00',netto:'61000.00',ust:'11590.00',brutto:'72590.00',abzuege:[],positionen:[]},[])});
  const u=await seite(e,{hash:'#rechnung='+F.RE(8)});await u.page.click('[data-kr=schluss]');await u.page.locator('h1',{hasText:'Schlussrechnung prüfen'}).waitFor();await u.knopf('Geprüft, an die Bauherrschaft').click();await u.ja();await u.melde('Geprüft');await u.knopf('‹ 04 Dachabdichtung, Spengler').click();assert.match(await u.text(),/Spenglerei Beispiel · abgerechnet .*Abgerechnet 61\.000 € −3\.000 € zum Budget/);assert.deepEqual([...t.fehler,...u.fehler],[]);await u.ctx.close();
});

test('E-Rechnung im PDF: genau übernommen, ohne KI; der Prüfvermerk lässt sich laden',async()=>{
  const t=await seite(),{page}=t;await t.knopf('02 Holzbau').click();await page.click('[data-kv=rechnung-neu]');const positionen=[{oz:'01.0010',text:'Außenwände, Holzrahmen',menge:'310.000',einheit:'m²',ep:'190.00',betrag:'58900.00'},{oz:'01.0020',text:'Dachtragwerk',menge:'1.000',einheit:'psch',ep:'30000.00',betrag:'30000.00'}];
  await page.locator('dialog[open] input[type=file]').setInputFiles(pdf('RE 4711.pdf',Z.pdf({nummer:'4711',datum:'2027-05-03',art:'abschlag',firma:'Zimmerei Beispiel',bauvorhaben:'Haus am Hang',positionen,leistung:'88900.00',ust:'16891.00',brutto:'105791.00'})));await page.locator('.kv-blatt canvas').waitFor();
  assert.match(await t.text(),/Nr\. 4711 vom 03\.05\.2027 .*✓ Firma, Auftrag und Bauvorhaben passen ✓ Richtig gerechnet .*Zu zahlen 105\.791,00 €/);assert.ok(!(await t.rpc()).some(r=>String(r[0]).startsWith('fn:')),'keine KI');
  await t.knopf('Geprüft, an die Bauherrschaft').click();await t.ja();await t.melde('Geprüft');await page.click('[data-kr=pdf]');await page.waitForFunction(()=>window.__namen.length);assert.deepEqual(await t.namen(),['Prüfvermerk 02 Holzbau 1. Abschlagsrechnung.pdf']);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Zuordnen: eine Position wechselt die Einheit; eine neue Einheit nimmt sich ihr Gewerk',async()=>{
  const t=await seite(),{page}=t;await t.knopf('02 Holzbau').click();await page.locator('.kv-mehr summary').click();await page.click('[data-kv=position-dazu]');await page.locator('dialog[open]',{hasText:'Einbaumöbel'}).waitFor();await page.locator('dialog[open]').getByText('Einbaumöbel und Küche').click();await t.ja();
  await page.waitForFunction(()=>/304\.000/.test(document.querySelector('.kv-kette')?.innerText||''));assert.deepEqual((await t.db('office_auftraege')).find(a=>a.id===F.A(2)).positionen_dazu,['p:kv19']);await t.knopf('‹ Kostenverfolgung').click();
  await page.click('[data-kv=neu]');await t.fuelle({nr:'08',titel:'Garten'});await page.locator('.kv-wahl label',{hasText:/Außenanlagen/}).locator('input').check();await t.ja();await page.locator('h1',{hasText:'08 Garten'}).waitFor();assert.match(await t.text('.kv-kette'),/Budget 74\.000 €/);
  // Solange nichts daran hängt, lässt sie sich wieder auflösen
  await page.click('[data-kv=bearbeiten]');await page.locator('dialog[open] [data-weg]').click();await page.locator('.kv-gross').waitFor();assert.ok(!(await t.db('office_auftraege')).some(a=>a.titel==='Garten'));assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Kostenvergleiche: Jeder ersetzt genau, was er nennt; was im Budget fehlt, steht dabei, und mit dem Auftrag bleibt die Zuordnung',async()=>{
  const P=LEER.office_projects[0].id,vergleich=(id,titel,zeilen,mehr={})=>({id,project_id:P,titel,is_archived:false,updated_at:'2027-01-20T10:00:00Z',state:{schema:'tba.office.kostenvergleich.v1',titel,kostenberechnung:F.KB,ustProzent:'19',bieter:[{id:'b1',name:'Firma Muster',brutto:false},{id:'b2',name:'Firma Beispiel',brutto:false}],
    zeilen:zeilen.map(([t,positionen,a,b],i)=>({id:'z'+i,titel:t,gruppe:'vergleichbar',kobe:{positionen,kgs:[]},werte:{b1:{betrag:a},b2:{betrag:b}}})),vergabe:{}},...mehr});
  const K1='90000000-0000-4000-8000-000000000001',K2='90000000-0000-4000-8000-000000000002',K3='90000000-0000-4000-8000-000000000003',t=await seite({...BAUSTELLE(),office_auftraege:[],office_nachtraege:[],office_rechnungen:[],office_vergaben:[],
    office_kostenvergleiche:[vergleich(K1,'Sanitäranlagen',[['Sanitärobjekte',['p:kv12'],'88000','71000']]),vergleich(K2,'Holzbau',[['Wände und Dach',['p:kv7','p:kv8'],'199000','191000'],['Kran und Transport',[],'14000','12000']]),vergleich(K3,'Sanitär, alt',[['Sanitär',['p:kv12'],'60000','59000']],{is_archived:true})]}),{page}=t;
  const zeilen=async()=>(await page.locator('.kv-tabelle tbody tr').allInnerTexts()).map(glatt);let z=await zeilen();
  // Sanitär ist nicht das ganze Gewerk; der abgelegte Vergleich zählt nicht.
  assert.ok(z.some(q=>/^Holzbau 2 Angebote da, das günstigste zählt 186\.000 203\.000 \+17\.000/.test(q)),z.join('\n'));assert.ok(z.some(q=>/^Sanitäranlagen 2 Angebote da, das günstigste zählt 92\.000 71\.000 −21\.000/.test(q)));assert.ok(z.some(q=>/^Heizung, Lüftung, Sanitär übrige Positionen, es zählt die Kostenberechnung 144\.000 144\.000/.test(q)));
  assert.match(await t.text(),/Im Budget nicht vorgesehen Kran und Transport \+12\.000 € Preise der Firmen zwei Angebote −16\.000 €/);assert.match(await t.text(),/Zu Teilen dieser Angebote steht im Budget nichts: Holzbau\. Steht es dort an anderer Stelle, zählt es doppelt/);await t.foto('vergleiche');await page.locator('.kv-hinweise').getByRole('button',{name:'Holzbau'}).click();
  assert.match(await t.text(),/Angeboten, im Budget steht dazu nichts: Kran und Transport \(12\.000 €\)\. Position dazunehmen/);await t.foto('vergleich-luecke');assert.equal(await page.locator('[data-kv=vergleich]').getAttribute('data-id'),K2);
  // Der Auftrag beruht auf dem Vergleich: Die Zeile nennt keine Gewerke, und die Zuordnung bleibt, auch wenn jemand den Vergleich ablegt.
  await t.knopf('‹ Kostenverfolgung').click();await t.knopf('Sanitäranlagen').click();await t.knopf('Auftrag erteilt').click();await t.fuelle({firma:'Firma Beispiel',cent:'70.000'});await t.ja();
  await page.getByText('Auftrag festgehalten. Ab jetzt zählt er.').waitFor();const [a]=await page.evaluate(()=>window.__db.office_auftraege);assert.deepEqual([a.kostenvergleich_id,a.gewerke,a.auftrag_cent],[K1,[],7000000]);
  await page.evaluate(id=>{window.__db.office_kostenvergleiche.find(v=>v.id===id).is_archived=true},K1);await t.knopf('‹ Kostenverfolgung').click();await t.knopf('Holzbau').click();await page.locator('[data-kv=position-dazu]').click();
  await page.locator('dialog[open]').getByText('Baustelle einrichten').click();await t.ja();await page.waitForFunction(()=>window.__db.office_auftraege.length===2);assert.deepEqual(await page.evaluate(()=>window.__db.office_auftraege[1].positionen_dazu),['p:kv6']);
  await page.waitForFunction(()=>!/Angeboten, im Budget/.test(document.body.innerText));await t.knopf('‹ Kostenverfolgung').click();z=await zeilen();assert.ok(z.some(q=>/^Holzbau 2 Angebote da, das günstigste zählt 210\.000 203\.000 −7\.000/.test(q)),z.join('\n'));assert.ok(z.some(q=>/^Sanitäranlagen beauftragt 92\.000 70\.000 −22\.000/.test(q)),z.join('\n'));await t.knopf('Sanitäranlagen').click();await page.locator('.kv-kette').waitFor();assert.equal(await page.locator('[data-kv=vergleich]').count(),0,'der abgelegte öffnet sich nicht mehr');await t.knopf('‹ Kostenverfolgung').click();
  assert.doesNotMatch(await t.text(),/Zu Teilen dieser Angebote/);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('Nur das Projektteam; ein abgeschlossenes Projekt bleibt, wie es ist; ohne Kostenberechnung sagt die Seite, womit sie beginnt',async()=>{
  const [p]=LEER.office_projects,fremd=await seite({...BAUSTELLE(),office_projects:[{...p,projektleiter_id:'22222222-2222-4222-8222-222222222222'}],office_project_members:[]});assert.match(await fremd.text(),/sieht das Projektteam mit der Projektleitung/);assert.equal(await fremd.page.locator('.kv-gross').count(),0,'keine halbe Zahl');await fremd.ctx.close();
  const t=await seite({...BAUSTELLE(),office_projects:[{...p,status:'abgeschlossen'}]}),{page}=t;assert.match(await t.text(),/Das Projekt ist abgeschlossen/);assert.equal(await page.locator('[data-kv=neu],[data-kv=budget]').count(),0);await t.knopf('01 Rohbau').click();
  assert.equal(await page.locator('[data-kv=auftrag],[data-kv=rechnung-neu],[data-kv=bearbeiten],.kv-tun [data-kv=nachtrag]').count(),0);await page.getByRole('button',{name:'3. Abschlag'}).click();await page.locator('.kv-rechnung').waitFor();assert.equal(await page.locator('.kv-knoepfe,[data-vermerk],[data-kr]').count(),0);assert.deepEqual(t.fehler,[]);await t.ctx.close();
  const l=await seite(LEER);assert.match(await l.text(),/beginnt mit einer Kostenberechnung.*hat noch keine\. Kostenberechnung anlegen/);assert.deepEqual(l.fehler,[]);await l.ctx.close();
  const o=await seite({...LEER,office_kosten_instances:[{id:F.KB,project_id:p.id,phase:'LPH3',is_archived:false,updated_at:'2027-01-10T10:00:00Z',state:{...F.heute(),positionen:[]}}]});assert.match(await o.text(),/steht noch kein Betrag\. Zur Kostenberechnung/);assert.deepEqual(o.fehler,[]);await o.ctx.close();
});

test('Am Telefon: nichts läuft über den Rand, jede Taste ist groß genug',async()=>{
  const db=BAUSTELLE();const t=await seite(db,{viewport:{width:390,height:844}}),{page}=t,passt=async w=>{const {breite,innen}=await page.evaluate(()=>({breite:document.documentElement.scrollWidth,innen:innerWidth}));assert.ok(breite<=innen,w+': '+breite+' > '+innen)};
  await passt('Übersicht');await t.foto('telefon');await t.knopf('Nach Kostengruppe').click();await passt('Kostengruppen');await t.knopf('Nach Vergabe').click();await t.knopf('01 Rohbau').click();await passt('Einheit');await t.foto('telefon-einheit');await page.getByRole('button',{name:'3. Abschlag'}).click();await page.locator('.kv-rechnung').waitFor();await passt('Rechnung');await t.foto('telefon-rechnung');
  for(const b of await page.locator('.kv-knoepfe .btn').all())assert.ok((await b.boundingBox()).height>=44);assert.deepEqual(t.fehler,[]);await t.ctx.close();
});

test('In Work: der Reiter steht neben der Vergabe; «Auftrag erteilt» führt aus ihr zur richtigen Einheit',async()=>{
  const t=await inWork(),{page}=t;assert.equal(await t.reiter('kostenverfolgung').getAttribute('hidden'),null);await t.oeffne('kostenverfolgung');const kv=t.rahmen('kostenverfolgung');await kv.locator('.kv-gross').waitFor();assert.equal(glatt(await kv.locator('.kv-gross').innerText()),'1.606.500 €');assert.equal(await kv.locator('.kv-weg').count(),0,'im Reiter führt nichts aus Work hinaus');
  // Aus der Vergabe Heizung, die noch keinen Auftrag hat
  await page.evaluate(([p,v])=>window.MINDS_WORK.oeffneWerkzeug(p,'vergabe',{id:v}),['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',F.V(5)]);const lv=t.rahmen('vergabe');await lv.locator('.kb-wrap').waitFor();await lv.locator('[data-act=vergabe]').first().click();await lv.getByRole('button',{name:'Auftrag erteilt',exact:true}).click();
  await kv.locator('dialog[open]',{hasText:'Auftrag erteilt'}).waitFor();assert.match(glatt(await kv.locator('h1').innerText()),/^05 Heizung, Lüftung, Sanitär$/);assert.deepEqual(t.fehler,[]);await t.ctx.close();
  // Ohne Vergabe und Kostenvergleich gibt es den Reiter nicht
  const o=await inWork({abschnitte:['kosten']});assert.notEqual(await o.reiter('kostenverfolgung').getAttribute('hidden'),null);await o.ctx.close();
});

test('«Braucht Sie»: Die Rechnung steht im Panorama, bevor ihr Skonto verfällt, und der Klick öffnet sie; mit dem neuen Stand ist die Karte erledigt',async()=>{
  // Eingegangen am 26.04.2027: Skonto bis 10.05.; heute ist Dienstag, der 4. Mai.
  const db=BAUSTELLE();db.office_rechnungen=db.office_rechnungen.map(r=>r.id===F.RE(3)?{...r,eingegangen_am:'2027-04-26',datum:'2027-04-26'}:r);const t=await inWork({db}),{page}=t,k=page.locator('[data-bs^="rechnung:"]');await k.waitFor({timeout:15000});
  assert.equal(await k.getAttribute('data-bs'),'rechnung:'+F.RE(3)+':offen:2027-05-10');assert.match(glatt(await k.innerText()),/^TERMIN 3\. Abschlag «Rohbau» prüfen: Skonto bis Montag, 10\.05\.2027 Mit Skonto zahlt der Auftraggeber rund 1\.673 € weniger; ohne ist sie am 17\.05\.2027 fällig\. Geprüft geht sie an den Auftraggeber; zum Zahlen braucht er danach noch ein paar Tage\. Rechnung öffnen Später$/);
  if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/braucht-sie-rechnung.png'});await k.getByRole('button',{name:'Rechnung öffnen'}).click();await t.rahmen('kostenverfolgung').locator('h1',{hasText:'3. Abschlagsrechnung prüfen'}).waitFor({timeout:15000});assert.deepEqual(t.fehler,[]);await t.ctx.close();
  // Sechs Arbeitstage vorher steht nichts da, und der Rechenkern kommt nur, wenn eine Rechnung wartet.
  const o=await inWork();await o.page.locator('#brauchtSie').waitFor();await o.page.waitForTimeout(400);assert.equal(await o.page.locator('[data-bs^="rechnung:"]').count(),0);await o.ctx.close();const l=BAUSTELLE();l.office_rechnungen=l.office_rechnungen.filter(r=>r.stand==='bezahlt');const n=await inWork({db:l});await n.page.locator('#brauchtSie').waitFor();assert.equal(await n.page.evaluate(()=>!!window.TBA_KOSTENVERFOLGUNG),false);await n.ctx.close();
  // Auf der Seite selbst: geprüft, dann bezahlt; was gespeichert in «Braucht Sie» stand, ist damit erledigt, fremde Fragen bleiben.
  const frage=(id,schluessel)=>({id,project_id:db.office_projects[0].id,schluessel,art:'termin',titel:id,gewicht:80,bezug:{},status:'offen',antwort_quelle:null});db.office_projekt_fragen=[frage('q1','rechnung:'+F.RE(3)+':offen:2027-05-10'),frage('q2','rechnung:'+F.RE(4)+':offen:2027-05-10'),frage('q3','kosten:x')];
  const u=await seite(db,{hash:'#rechnung='+F.RE(3)});await u.page.locator('h1',{hasText:'3. Abschlagsrechnung prüfen'}).waitFor();await u.knopf('Geprüft, an die Bauherrschaft').click();await u.ja();await u.melde('Geprüft');
  await u.page.waitForFunction(()=>window.__db.office_projekt_fragen.find(f=>f.id==='q1').status==='erledigt');assert.deepEqual((await u.db('office_projekt_fragen')).map(f=>[f.id,f.status,f.antwort_quelle]),[['q1','erledigt','system'],['q2','offen',null],['q3','offen',null]]);assert.deepEqual(u.fehler,[]);await u.ctx.close();
});
