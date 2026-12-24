// Listen wie Excel (Gari, 07.12.2026): Rückgängig und Wiederholen (Knöpfe, Strg+Z), Zeilen löschen und mit ihrer Nummer
// zurückholen, Spalten umbenennen, ausblenden und breiter ziehen, PDF mit Briefkopf und Stand, Excel mit Kopf- und Fußzeile
// des Büros. Der Ablauf im Browser steht in tests/browser/office-listen-excel.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const X=require('../projektdokumente-export.js');
const lies=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const js=lies('projektdokumente.js'),css=lies('projektdokumente.css'),html=lies('projektdokumente.html');
const MIGRATION='supabase/migrations/20261207010000_office_listen_nummer_zurueck.sql';

// Der Exporter speichert unkomprimiert (Methode 0): die Teile stehen lesbar hintereinander.
function entpacke(u8){
  const buf=Buffer.from(u8),out={};let i=0;
  while(i<buf.length-4&&buf.readUInt32LE(i)===0x04034b50){
    const groesse=buf.readUInt32LE(i+18),nl=buf.readUInt16LE(i+26),el=buf.readUInt16LE(i+28);
    const name=buf.subarray(i+30,i+30+nl).toString('utf8'),start=i+30+nl+el;
    assert.equal(buf.readUInt16LE(i+8),0,'unkomprimiert');
    out[name]=buf.subarray(start,start+groesse).toString('utf8');i=start+groesse;
  }
  return out;
}

test('Excel: Kopf- und Fußzeile des Büros nach pageSetup, «&» verdoppelt; ohne Kopfzeile wie bisher (Kostenvergleich)',()=>{
  const blatt={name:'Klärungsliste',titel:'Klärungsliste Koordination',projekt:'T-01 · Haus A & B',koepfe:['Nr','Sachverhalt'],breiten:[6,40],
    zeilen:[['1','Unterzug kreuzt die Lüftungstrasse']]};
  const ohne=entpacke(X.xlsx(blatt))['xl/worksheets/sheet1.xml'];
  assert.doesNotMatch(ohne,/headerFooter/);
  const mit=entpacke(X.xlsx({...blatt,kopfzeile:'Titus Bernhard Architekten BDA',stand:'07.12.2026'}))['xl/worksheets/sheet1.xml'];
  assert.match(mit,/<pageSetup [^>]*\/><headerFooter><oddHeader>&amp;L&amp;&quot;Arial,Fett&quot;Titus Bernhard Architekten BDA&amp;R&amp;&quot;Arial,Standard&quot;Klärungsliste Koordination · Stand 07\.12\.2026<\/oddHeader>/);
  assert.match(mit,/<oddFooter>&amp;L&amp;&quot;Arial,Standard&quot;T-01 · Haus A &amp;&amp; B&amp;RSeite &amp;P von &amp;N<\/oddFooter><\/headerFooter><\/worksheet>$/);
});

test('Rückgängig: jede Eingabe, jede neue und jede gelöschte Zeile und jede Spaltenänderung ist ein Schritt; höchstens 100',()=>{
  assert.match(js,/merkeFeld\(art,z,z\.daten,d\);z\.daten=d;markiere\(z\)/,'Eingaben werden vor dem Speichern gemerkt');
  assert.match(js,/merke\(\{typ:'neu',art,id:z\.id,nr:z\.nr,daten:kopie\(z\.daten\)\}\)/,'neue Zeile');
  assert.match(js,/if\(rueck\.zurueck\.length>100\)rueck\.zurueck\.shift\(\)/);
  assert.match(js,/merke\(\{typ:'spalten',art,vorher,nachher\}\)/);
  // Zurückholen mit derselben Kennung und Nummer, damit Verweise (Entscheidung, Vorlage) wieder stimmen.
  assert.match(js,/insert\(\{id,dokument_id:dok\.id,nr,daten:kopie\(daten\)\}\)/);
  // Ein anderes Projekt oder eine andere Liste beginnt von vorn.
  assert.match(js,/function rueckLeeren\(\)\{rueck\.zurueck=\[\];rueck\.vor=\[\];rueck\.offen=null\}/);
  assert.match(js,/if\(ui\.art!==liste\)\{[^}]*rueckLeeren\(\)\}/);
  assert.match(js,/termineDa=false;rueckLeeren\(\);/);
  // Knöpfe und Tastatur: Strg/⌘+Z, Strg+Umschalt+Z, Strg+Y; in einem Feld, in dem schon getippt wurde, gilt das des Felds.
  assert.match(js,/data-act="rueckgaengig" title="Rückgängig \(Strg\+Z\)"/);
  assert.match(js,/data-act="wiederholen" title="Wiederholen \(Strg\+Umschalt\+Z\)"/);
  assert.match(js,/if\(ui\.ansicht!=='liste'\|\|dialog\.open\)return;/);
  assert.match(js,/feld\.matches\('\[data-edit\]'\)&&feld\.value===feld\.defaultValue/);
  assert.match(js,/rueckSchritt\(k==='y'\|\|e\.shiftKey\?1:-1\)/);
});

test('Löschen: Auswahlleiste und Details, mit Rückfrage, ein Schritt mit den Verweisen',()=>{
  assert.match(js,/data-act="auswahl-loeschen">Löschen<\/button>/);
  assert.match(js,/if\(fragen&&!await window\.TBA_FENSTER\.ja\(was\+' löschen\?',\{text:'Mit «Rückgängig» \(Strg\+Z\) kommt es zurück; im Verlauf bleibt es sichtbar\.'/);
  assert.match(js,/async function loeschen\(z\)\{if\(z\)await zeilenLoeschen\(\[z\]\)\}/);
  assert.match(js,/async function zeilenLoeschen\(liste,\{fragen=true\}=\{\}\)\{[\s\S]{0,900}einSchritt\(/);
});

test('Spalten wie in Excel: umbenennen, ausblenden, Breite ziehen; gespeichert im Dokument, die Nummer bleibt',()=>{
  assert.match(js,/data-act="spalte-menue"/);
  assert.match(js,/data-sm="umbenennen"/);assert.match(js,/data-sm="aus"/);
  assert.match(js,/data-spaltengriff="/,'eigener Name: data-griff gehört der Mustermappe');
  assert.doesNotMatch(js,/closest\?\.\('\[data-griff\]'\);if\(!g\)return;\n  const th/);
  assert.match(js,/Math\.max\(48,Math\.min\(900,/);
  assert.match(js,/await setzeMeta\(art,\{spalten:nachher\}\)/);
  assert.match(css,/\.pd-th-griff\{position:absolute;top:0;right:0;/,'ganz im eigenen Kopf, sonst verdeckt ihn der nächste');
});

test('PDF und Stände: Briefkopf, Datum, Bezeichnung, A4 quer, nur Farben aus den Tokens',()=>{
  assert.match(js,/const BUERO_KOPF='<span class="pd-buero">Titus Bernhard <b>Architekten<\/b> BDA<\/span>'/);
  assert.match(js,/schema:'liste-v1'/);
  assert.match(js,/\.is\('zeile_id',null\)/,'Stände der ganzen Liste, nicht einer Zeile');
  assert.match(js,/data-act="pdf-liste"/);assert.match(js,/data-act="staende-liste"/);
  assert.match(js,/blatt\.kopfzeile='Titus Bernhard Architekten BDA';blatt\.stand=K\.datumLang\(heute\(\)\)/);
  assert.match(css,/@page liste\{size:A4 landscape;/);
  assert.match(css,/@bottom-right\{content:"Seite " counter\(page\) " von " counter\(pages\)/);
  assert.doesNotMatch(css,/overflow-wrap:anywhere\}/,'sonst bricht «Nr» in N/r');
  const neu=css.slice(css.indexOf('/* Listen wie Excel (Gari, 07.12.2026)'));
  assert.ok(neu.length>200);
  assert.doesNotMatch(neu,/#[0-9a-fA-F]{3,6}\b/,'keine Farbe von Hand');
});

test('Seite lädt die neuen Fassungen',()=>{
  assert.match(html,/projektdokumente\.css\?v=office29/);
  assert.match(html,/projektdokumente-export\.js\?v=office8/);
  assert.match(html,/projektdokumente\.js\?v=office54/);
  assert.match(lies('kostenvergleich.html'),/projektdokumente-export\.js\?v=office8/);
});

test('Migration: eine Nummer, die das Dokument schon hatte und deren Zeile gelöscht ist, bleibt, wenn frei; sonst die nächste; der Rest wie in v1',()=>{
  const neu=lies(MIGRATION),alt=lies('supabase/migrations/20261124065338_office_projektdokumente_v1.sql');
  // v1 legt sie mit «create function» an, die Migration mit «create or replace»: verglichen wird ab «returns trigger».
  const fn=s=>{const a=s.indexOf('function private.office_projektdokument_zeile_vorher() returns trigger');return a<0?'':s.slice(a,s.indexOf('$$;',a)+3)};
  const fNeu=fn(neu),fAlt=fn(alt);
  assert.ok(fAlt.length>500&&fNeu.length>500);
  assert.match(fNeu,/if new\.nr is null\n\s+or not exists\(select 1 from public\.office_projektdokument_aenderungen a\n\s+where a\.dokument_id = new\.dokument_id and a\.nr = new\.nr and a\.vorgang = 'geloescht'\)\n\s+or exists\(select 1 from public\.office_projektdokument_zeilen z where z\.dokument_id = new\.dokument_id and z\.nr = new\.nr\) then/);
  assert.match(lies('.github/workflows/verify.yml'),/< tests\/sql\/office-listen-nummer-zurueck-acceptance\.sql/);
  // Ohne den neuen Block ist die Funktion Zeichen für Zeichen die alte.
  const ohneBlock=fNeu.replace(/    if new\.nr is null[\s\S]*?end if;\n/,'');
  const altOhne=fAlt.replace(/    select coalesce\(max\(z\.nr\), 0\) \+ 1 into new\.nr from public\.office_projektdokument_zeilen z where z\.dokument_id = new\.dokument_id;\n/,'');
  assert.equal(ohneBlock,altOhne);
  assert.match(neu,/revoke all on function private\.office_projektdokument_zeile_vorher\(\) from public, anon, authenticated;/);
  assert.match(fNeu,/security definer set search_path = ''/);
});
