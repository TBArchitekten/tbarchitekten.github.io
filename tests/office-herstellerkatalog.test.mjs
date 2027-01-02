// Herstellerkatalog und Import von Unterlagen (24.11.2026). Statische Prüfungen ohne Netz; das Verhalten prüfen
// tests/browser/office-herstellerkatalog.chromium.mjs und tests/sql/office-herstellerkatalog-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ARTEN,MAX_BYTES,inhaltPasst,pfadFuer,pruefeAnfrage,schluesselForm,sha256Hex} from '../supabase/functions/office-produkt-import/core.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const mig=read('supabase/migrations/20261124162311_office_herstellerkatalog_v1.sql');
const fn=read('supabase/functions/office-produkt-import/index.ts');
const seite=read('herstellerkatalog.html');
const ui=read('herstellerkatalog.js');
const pb=read('produktbibliothek.js');
const shell=read('app/shell.js');
const projekte=read('app/office-projects.js');
const ohneKommentare=s=>s.replace(/--[^\n]*/g,'');

test('Migration: Katalog des Office mit RLS über die Office-Helfer, nichts Destruktives',()=>{
  for(const t of ['office_hersteller','office_hersteller_kontakte','office_import_tokens']){
    assert.match(mig,new RegExp('create table public\\.'+t+' \\('));
    assert.match(mig,new RegExp('alter table public\\.'+t+' enable row level security;'));
  }
  assert.match(mig,/alter table public\.office_produkte add column hersteller_id uuid references public\.office_hersteller\(id\) on delete set null;/);
  assert.match(mig,/create unique index office_hersteller_firma_key on public\.office_hersteller \(lower\(btrim\(firma\)\)\) where not archiviert;/);
  assert.match(mig,/kategorien <@ array\['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','licht','beschlaege','sonstiges'\]/);
  assert.match(mig,/art in \('recherche','anfrage','unterlagen','muster','angebot','beratung','auftrag'\)/);
  // Policies nur mit den Office-Helfern; Firmen werden nicht gelöscht, Kontakte nur vom Urheber oder Admin.
  const policies=[...mig.matchAll(/create policy (\w+) on public\.(\w+)\s+for (\w+)/g)].map(m=>[m[1],m[2],m[3]]);
  assert.deepEqual(policies.filter(p=>p[1]==='office_hersteller').map(p=>p[2]),['select','insert','update']);
  assert.deepEqual(policies.filter(p=>p[1]==='office_hersteller_kontakte').map(p=>p[2]),['select','insert','update','delete']);
  assert.equal(policies.filter(p=>p[1]==='office_import_tokens').length,0,'die Schlüssel liest nur der Server');
  assert.match(mig,/revoke all on public\.office_hersteller, public\.office_hersteller_kontakte, public\.office_import_tokens\s+from public, anon, authenticated;/);
  assert.doesNotMatch(mig,/grant [^;]*office_import_tokens/);
  assert.match(mig,/created_by = \(select auth\.uid\(\)\) or \(select private\.office_is_admin\(\)\)/);
  assert.equal((mig.match(/\(select private\.office_is_member\(\)\)/g)||[]).length>=8,true);
  const sql=ohneKommentare(mig);
  assert.doesNotMatch(sql,/\b(drop|delete from|truncate)\b/i,'keine destruktive Anweisung');
  assert.match(mig,/token_sha256 text not null unique check \(token_sha256 ~ '\^\[0-9a-f\]\{64\}\$'\)/);
});

test('Import: einmaliger Schlüssel (nur Hash mit Ablauf), strenge Prüfung von Art, Typ und Inhalt',async()=>{
  // Funktion: ohne gültigen Schlüssel 401, nichts weiter; Pfad wie im Browser; bei Fehler Datei wieder weg.
  assert.match(fn,/req\.headers\.get\("x-import-token"\)/);
  assert.match(fn,/if\(!schluesselForm\(token\)\)return respond\(401,\{error:"import_closed"\}\);/);
  assert.match(fn,/from\("office_import_tokens"\)\.select\("id"\)\s*\.eq\("token_sha256",hash\)\.gt\("gueltig_bis",new Date\(\)\.toISOString\(\)\)/);
  assert.match(fn,/await admin\.storage\.from\(BUCKET\)\.remove\(\[pfad\]\);/);
  assert.doesNotMatch(fn,/console\.(log|info|warn|error)/,'nie Inhalte oder Schlüssel ins Protokoll');
  assert.match(read('supabase/config.toml'),/\[functions\.office-produkt-import\]\nverify_jwt = false\nentrypoint = "\.\/functions\/office-produkt-import\/index\.ts"/);
  // Schlüssel: Form und Hash.
  assert.equal(schluesselForm('kurz'),false);
  assert.equal(schluesselForm('a'.repeat(43)),true);
  assert.equal(schluesselForm('a'.repeat(42)+'!'),false);
  assert.equal(await sha256Hex('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  // Anfrage.
  const P='11111111-1111-4111-8111-111111111111';
  const q=o=>new URLSearchParams(o);
  assert.deepEqual(pruefeAnfrage(q({produkt:P,art:'datenblatt',name:'Datenblatt.pdf',seiten:'4'}),'application/pdf','1000'),
    {produkt:P,art:'datenblatt',name:'Datenblatt.pdf',seiten:4,mime:'application/pdf',endung:'pdf'});
  assert.equal(pruefeAnfrage(q({produkt:'x',art:'datenblatt',name:'a'}),'application/pdf','1').fehler,'invalid_product');
  assert.equal(pruefeAnfrage(q({produkt:P,art:'rechnung',name:'a'}),'application/pdf','1').fehler,'invalid_kind','nur Arten, die die Tabelle kennt');
  for(const art of ['angebot','sicherheitsdatenblatt'])assert.equal(pruefeAnfrage(q({produkt:P,art,name:'a'}),'application/pdf','1').art,art,'seit 24.11.2026: '+art);
  assert.equal(pruefeAnfrage(q({produkt:P,art:'bild',name:'a'}),'application/pdf','1').fehler,'invalid_type');
  assert.equal(pruefeAnfrage(q({produkt:P,art:'sonstiges',name:'a'}),'text/html','1').fehler,'invalid_type');
  assert.equal(pruefeAnfrage(q({produkt:P,art:'sonstiges',name:'a',seiten:'0'}),'application/pdf','1').fehler,'invalid_pages');
  assert.equal(pruefeAnfrage(q({produkt:P,art:'sonstiges',name:'a'}),'application/pdf',String(MAX_BYTES+1)).fehler,'request_too_large');
  assert.equal(pruefeAnfrage(q({produkt:P,art:'sonstiges',name:''}),'application/pdf','1').fehler,'invalid_name');
  assert.deepEqual([...ARTEN].sort(),['angebot','bild','datenblatt','epd','leistungserklaerung','pflegeanleitung','preisliste','sicherheitsdatenblatt','sonstiges','verlegeanleitung','zertifikat']);
  // Inhalt passt zur Art.
  const pdf=new TextEncoder().encode('%PDF-1.7\n');
  assert.equal(inhaltPasst(pdf,'application/pdf'),true);
  assert.equal(inhaltPasst(pdf,'image/png'),false);
  assert.equal(inhaltPasst(new Uint8Array([0xff,0xd8,0xff,0xe0]),'image/jpeg'),true);
  assert.equal(inhaltPasst(new Uint8Array([]),'application/pdf'),false);
  assert.equal(pfadFuer(P,P,'pdf','22222222-2222-4222-8222-222222222222'),P+'/'+P+'/22222222-2222-4222-8222-222222222222.pdf');
  assert.throws(()=>pfadFuer('x',P,'pdf'));
});

test('Seite: eigene Seite im Werkzeugkasten, gleicher Client und dieselbe Gestalt wie die Produktbibliothek',()=>{
  assert.match(seite,/<html lang="de">/);
  assert.match(seite,/<title>TBA Office · Herstellerkatalog<\/title>/);
  assert.match(seite,/<link rel="stylesheet" href="\.\/shared\/minds-design-tokens\.css\?v=9">\n<link rel="stylesheet" href="\.\/shared\/fenster\.css\?v=2">\n<link rel="stylesheet" href="\.\/produktbibliothek\.css\?v=office17">\n<link rel="stylesheet" href="\.\/herstellerkatalog\.css\?v=office3">/);
  assert.match(seite,/<script src="\.\/shared\/supabase-client\.js\?v=office7"><\/script>/);
  assert.match(seite,/<script src="\.\/herstellerkatalog\.js\?v=office9"><\/script>/);
  assert.match(seite,/<meta name="robots" content="noindex">/);
  assert.match(shell,/id="officeToolsHersteller" aria-label="Herstellerkatalog öffnen"/);
  assert.match(shell,/NAV_ICONS\.hersteller='<svg /);
  assert.match(projekte,/getElementById\('officeToolsHersteller'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/herstellerkatalog\.html'\)\);/);
  // Daten: nur die Tabellen des Katalogs und der Bibliothek, Firma nie gelöscht (archivieren).
  for(const t of ['office_hersteller','office_hersteller_kontakte','office_produkte','office_projects','office_members'])assert.match(ui,new RegExp("from\\('"+t+"'\\)"));
  assert.doesNotMatch(ui,/from\('office_hersteller'\)\.delete/);
  assert.match(ui,/update\(\{archiviert:!f\.archiviert\}\)/);
  // Oberfläche auf Deutsch.
  for(const s of ['Firma anlegen','Kontakt eintragen','Kontakt in Projekten','In der Produktbibliothek','Wer im Büro','anderes Projekt …',
    'Diese Firma steht schon im Katalog.','Noch keine Kontaktdaten.'])assert.ok(ui.includes(s),s);
});

test('Produktbibliothek: Karte und Produktblatt zeigen den Kontakt; Firma beim Anlegen verknüpft',()=>{
  assert.match(pb,/sb\.from\('office_hersteller'\)\.select\('id,firma,typ,kategorien,adresse,telefon,email,website,ansprechpartner,notiz,archiviert'\)/);
  assert.match(pb,/daten\.hersteller=herst\.error\?\[\]:\(herst\.data\|\|\[\]\);/,'ohne Katalog bleibt die Bibliothek wie bisher');
  assert.match(pb,/k=kontaktVon\(e\),h=firmaVon\(e\)/);
  assert.match(pb,/\$\{herstellerBox\(e\)\}/);
  assert.equal((pb.match(/hersteller_id:herstellerIdFuer\(f\.get\('hersteller'\)\)/g)||[]).length,1,'Leser: Firma über den Namen');
  assert.match(pb,/hersteller_id:herstellerIdBeim\(f\.get\('hersteller'\),e\)/,'Formular: Verknüpfung bleibt bei gleichem Namen');
  assert.match(pb,/const herstellerIdBeim=\(name,e\)=>herstellerIdFuer\(name\)\|\|\(e&&String\(name\|\|''\)\.trim\(\)===String\(e\.hersteller\|\|''\)\.trim\(\)\?e\.hersteller_id\|\|null:null\)/);
  assert.match(pb,/if\(ui\.hersteller\)liste=liste\.filter\(e=>e\.hersteller_id===ui\.hersteller\);/);
  assert.match(read('produktbibliothek.html'),/produktbibliothek\.js\?v=office29/);
});

test('Licht und Dokumentarten: Prüfregeln ersetzt, alle bisherigen Werte bleiben, Seite, Leser und Import kennen sie',()=>{
  const sql=read('supabase/migrations/20261124174523_office_produkte_licht_dokumentarten.sql');
  const ohne=sql.replace(/--.*$/gm,'');
  // Nur die zwei Prüfregeln werden ersetzt (OK von Gari am 24.11.2026); keine Zeile wird gelöscht oder geändert.
  assert.equal((ohne.match(/drop constraint/g)||[]).length,2);
  assert.match(ohne,/drop constraint office_produkte_kategorie_check;/);
  assert.match(ohne,/drop constraint office_produkt_dokumente_art_check;/);
  assert.doesNotMatch(ohne,/\b(delete|update|truncate|drop table|drop column|drop policy)\b/i);
  const alt={kategorie:['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','beschlaege','sonstiges'],
    art:['datenblatt','preisliste','verlegeanleitung','pflegeanleitung','leistungserklaerung','epd','zertifikat','bild','sonstiges']};
  const werte=feld=>[...ohne.match(new RegExp('check \\('+feld+' in \\(([^)]*)\\)'))[1].matchAll(/'([a-z_]+)'/g)].map(m=>m[1]);
  for(const k of alt.kategorie)assert.ok(werte('kategorie').includes(k),'Kategorie bleibt: '+k);
  for(const a of alt.art)assert.ok(werte('art').includes(a),'Art bleibt: '+a);
  assert.ok(werte('kategorie').includes('licht'));
  for(const a of ['angebot','sicherheitsdatenblatt'])assert.ok(werte('art').includes(a));
  const pb=read('produktbibliothek.js');
  assert.match(pb,/\['licht','Licht','Licht','LI'\]/);
  assert.match(pb,/angebot:'Angebot',sicherheitsdatenblatt:'Sicherheitsdatenblatt'/);
  assert.match(read('projektdokumente-zahlen.js'),/licht:'LI'/);
  const ai=read('supabase/functions/office-produkt-ai/core.mjs');
  assert.match(ai,/"sanitaer","spiegel","heizkoerper","kamine","licht","schalter","beschlaege"/);
  assert.match(ai,/"zertifikat","angebot","sicherheitsdatenblatt","sonstiges"/);
});

test('Heizkörper: Die Kategorien stehen einmal in der Datenbank; beide Prüfregeln im selben Schritt ersetzt, keine Zeile berührt',()=>{
  const ohne=read('supabase/migrations/20261230083000_office_produkte_heizkoerper.sql').replace(/--.*$/gm,'');
  // OK von Gari am 30.12.2026 für genau diese zwei Prüfregeln.
  assert.equal((ohne.match(/drop constraint/g)||[]).length,2);
  assert.match(ohne,/drop constraint office_produkte_kategorie_check,\s*add constraint office_produkte_kategorie_check check \(kategorie = any \(private\.office_produkt_kategorien\(\)\)\);/);
  assert.match(ohne,/drop constraint office_hersteller_kategorien_check,\s*add constraint office_hersteller_kategorien_check check \(kategorien <@ private\.office_produkt_kategorien\(\)\);/);
  assert.doesNotMatch(ohne,/\b(delete from|update public|truncate|drop table|drop column|drop policy|drop function)\b/i);
  const liste=[.../select array\[([^\]]*)\]/.exec(ohne)[1].matchAll(/'([a-z_]+)'/g)].map(m=>m[1]);
  for(const k of ['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','licht','beschlaege','sonstiges'])assert.ok(liste.includes(k),'bleibt: '+k);
  assert.match(ohne,/grant execute on function private\.office_produkt_kategorien\(\) to authenticated, service_role;/,'die Prüfregel läuft mit den Rechten dessen, der schreibt');
});

test('Eine Kategorie mehr ist nur ein Eintrag mehr: «Kamine und Öfen», alles Bisherige bleibt',()=>{
  const liste=p=>[.../select array\[([^\]]*)\]/.exec(read(p).replace(/--.*$/gm,''))[1].matchAll(/'([a-z_]+)'/g)].map(m=>m[1]);
  const vorher=liste('supabase/migrations/20261230083000_office_produkte_heizkoerper.sql'),jetzt=liste('supabase/migrations/20261230113000_office_produkte_kamine.sql');
  assert.deepEqual(jetzt.filter(k=>!vorher.includes(k)),['kamine']);assert.deepEqual(jetzt.filter(k=>vorher.includes(k)),vorher);
  const heute=liste('supabase/migrations/20261230140000_office_produkte_schalter_spiegel.sql');
  assert.deepEqual(heute.filter(k=>!jetzt.includes(k)),['spiegel','schalter']);assert.deepEqual(heute.filter(k=>jetzt.includes(k)),jetzt);
  for(const p of ['20261230113000_office_produkte_kamine.sql','20261230140000_office_produkte_schalter_spiegel.sql'])
    assert.doesNotMatch(read('supabase/migrations/'+p).replace(/--.*$/gm,''),/\b(drop|delete|truncate|alter|grant|revoke|update|insert)\b/i,p);
});

test('Karte: ein Klick irgendwo öffnet das Firmenblatt; Links, markierter Text und Strg-Klick bleiben, wie sie sind',()=>{
  // Gari (01.12.2026): wie bei den Produkten soll ein Klick auf die Karte genügen, nicht nur auf den Namen.
  const js=readFileSync(new URL('../herstellerkatalog.js',import.meta.url),'utf8'),css=readFileSync(new URL('../herstellerkatalog.css',import.meta.url),'utf8');
  assert.match(js,/el\.onclick=ev=>\{\n    if\(ev\.defaultPrevented\|\|ev\.button!==0\|\|ev\.target\.closest\('a,button,input,select,textarea,label,summary'\)\)return;\n    if\(String\(window\.getSelection\?\.\(\)\|\|''\)\.trim\(\)\)return;\n    const name=ev\.target\.closest\('\.hk-karte'\)\?\.querySelector\('h2 a\[href\]'\);if\(!name\)return;\n    if\(ev\.metaKey\|\|ev\.ctrlKey\|\|ev\.shiftKey\)\{window\.open\(mitProjekt\(name\.getAttribute\('href'\)\),'_blank','noopener'\);return\}\n    name\.click\(\);\n  \};/);
  assert.match(css,/\.hk-grid \.hk-karte\{cursor:pointer;transition:border-color var\(--m-motion-fast\) var\(--m-ease\),box-shadow var\(--m-motion-fast\) var\(--m-ease\)\}/);
  assert.match(css,/\.hk-grid \.hk-karte:hover\{border-color:var\(--m-border-strong\);box-shadow:0 2px 10px var\(--m-hairline\)\}/);
});
