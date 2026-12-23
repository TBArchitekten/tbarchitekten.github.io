// Pages, früher Projekt-Hub (08.12.2026, Gari, 07.12.2026: «Tienes mi OK hazlo como propones»; Name «Pages» seit
// 08.12.2026): eine Seite für alle Projekte, getrennt vom Office, gepflegt aus dem Office. Geprüft: die Migrationen
// (ergänzt; Sichtbarkeit nach Garis OK vom 08.12.), die Funktion hub-office (Anmeldung beim Office, Verwalten nur
// Projektleitung/Admin, Dateien nur aus dem Desktop des Projekts, Vorschau mit den Regeln der Datenbank), die Regeln von
// Werkzeug und Seite, die Einbindung in Work.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {slugAus,startpasswort,pruefeEmail,dateiname,istTag,pruefeTermine,bereicheAus,bereichVon,sichtbareDokumente,BEREICHE,HUB_SEITE} from '../hub/supabase/functions/hub-office/logik.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const require=createRequire(import.meta.url);
const K=require('../projekt-hub-kern.js'),H=require('../pages/hub-kern.js');

test('Regeln der Funktion: Kurzname, Startpasswort, E-Mail, Dateiname, Termine, Bereiche',()=>{
  assert.equal(slugAus('2608','Schwarz Höhenweg'),'2608-schwarz-hoehenweg');
  assert.equal(slugAus('','Grünwald / Süd'),'gruenwald-sued');
  assert.equal(slugAus('',''),'projekt');
  let n=0;const zufall=k=>Uint8Array.from({length:k},()=>(n++*37)%256);
  const pw=startpasswort(zufall);
  assert.match(pw,/^[a-km-zA-HJ-NP-Z2-9]{3}-[a-km-zA-HJ-NP-Z2-9]{3}-[a-km-zA-HJ-NP-Z2-9]{3}-[a-km-zA-HJ-NP-Z2-9]{3}$/);
  assert.doesNotMatch(pw,/[01lIO]/);
  assert.notEqual(startpasswort(),startpasswort(),'echter Zufall');
  assert.equal(pruefeEmail('  Ana.Beispiel@Example.org '),'ana.beispiel@example.org');
  for(const x of ['ohne-at','a@b','a b@example.org',''])assert.equal(pruefeEmail(x),null,x);
  assert.equal(dateiname('Grundriss EG Ü 1:100.PDF'),'Grundriss-EG-Ue-1-100.pdf');
  assert.equal(dateiname('../../geheim'),'geheim');
  assert.equal(dateiname(''),'datei');
  assert.ok(istTag('2027-02-28')&&!istTag('2027-02-30')&&!istTag('28.02.2027'));
  assert.deepEqual(pruefeTermine([{id:'p1:m7',titel:' Freigabe  Entwurf ',datum:'2027-03-30'}]),
    [{office_vorgang_id:'p1:m7',titel:'Freigabe Entwurf',datum:'2027-03-30',hinweis:'',sort_order:0}]);
  assert.equal(pruefeTermine([{id:'a',titel:'x',datum:'30.03.2027'}]),null);
  assert.equal(pruefeTermine([{id:'a',titel:'x',datum:'2027-03-30'},{id:'a',titel:'y',datum:'2027-03-31'}]),null,'doppelte Kennung');
  assert.equal(pruefeTermine('x'),null);
  assert.deepEqual(BEREICHE,['plaene','dokumente','termine','verlauf']);
  assert.deepEqual(bereicheAus({plaene:true,termine:false},{termine:true,fremd:true,verlauf:'ja'}),{plaene:true,dokumente:true,termine:true,verlauf:true});
  assert.deepEqual(bereicheAus(null,{plaene:false}),{plaene:false,dokumente:true,termine:true,verlauf:true});
  assert.equal(HUB_SEITE,'https://tbarchitekten.github.io/pages/');
  // Vorschau wie die Datenbank: veröffentlicht und im eingeschalteten Bereich; der Terminplan gehört zu «Termine».
  assert.deepEqual(['plaene','dokumente','terminplan','x'].map(bereichVon),['plaene','dokumente','termine','dokumente']);
  const docs=[{id:'p',category:'plaene',is_published:true},{id:'d',category:'dokumente',is_published:true},{id:'t',category:'terminplan',is_published:true},
    {id:'u',category:'dokumente',is_published:false},{id:'n',category:'dokumente',is_published:null}];
  assert.deepEqual(sichtbareDokumente(docs,{}).map(d=>d.id),['p','d','t'],'Unveröffentlichtes und Unklares nie');
  assert.deepEqual(sichtbareDokumente(docs,{plaene:false,termine:false}).map(d=>d.id),['d']);
  assert.deepEqual(sichtbareDokumente(docs,{dokumente:false}).map(d=>d.id),['p','t']);
});

test('Sichtbarkeit (Garis OK vom 08.12.): nur die Leseregeln ersetzt, Büro sieht alles, Dateien nur mit sichtbarem Eintrag',()=>{
  const sql=read('hub/supabase/migrations/20261208120144_hub_sichtbarkeit.sql'),code=sql.replace(/--[^\n]*/g,'');
  assert.match(sql,/«Tienes mi OK»/);
  assert.doesNotMatch(code,/\bdrop\s+(?!policy if exists "(?:members read|project members read)[^"]*" on)/i,'nur Leseregeln werden ersetzt');
  assert.doesNotMatch(code,/\btruncate\b|\bdelete\s+from\b|\bdrop\s+(table|column|function)/i);
  for(const [tabelle,regel] of [['documents','private.hub_dokument_sichtbar(project_id, category, is_published)'],['document_stands',"private.hub_bereich_sichtbar(project_id, 'plaene')"],
    ['hub_termine',"private.hub_bereich_sichtbar(project_id, 'termine')"],['terminplan_states',"private.hub_bereich_sichtbar(project_id, 'termine')"],
    ['terminplan_versions',"private.hub_bereich_sichtbar(project_id, 'termine')"],['timeline_events',"private.hub_bereich_sichtbar(project_id, 'verlauf')"],
    ['timeline_files',"private.hub_bereich_sichtbar(project_id, 'verlauf')"]])
    assert.ok(code.includes('on public.'+tabelle+' for select to authenticated\n  using ('+regel+');'),tabelle);
  assert.match(code,/m\.role = 'editor' or coalesce\(p\.bereiche -> p_bereich, 'true'::jsonb\) <> 'false'::jsonb/);
  assert.match(code,/select case p_category when 'plaene' then 'plaene' when 'terminplan' then 'termine' else 'dokumente' end;/);
  assert.match(code,/create policy "project members read visible hub files" on storage\.objects for select to authenticated\n  using \(bucket_id = 'project-hub' and private\.hub_datei_sichtbar\(name\)\);/);
  assert.equal((code.match(/language sql stable security definer set search_path to ''/g)||[]).length,3);
  const abnahme=read('hub/supabase/tests/hub-sichtbarkeit-abnahme.sql');
  for(const s of ["'2: Plandatei lesbar'","'6: Fachplanung sieht Unveröffentlichtes'","'7: Datei ohne Eintrag lesbar'","'9: entfernter Zugang sieht %'"])assert.ok(abnahme.includes(s),s);
});

test('Migration des Hub: nur ergänzt, Termine nur für Mitglieder lesbar, entfernte Zugänge zählen nicht, Bernried verbunden',()=>{
  const sql=read('hub/supabase/migrations/20261208060541_hub_gemeinsam.sql');
  const code=sql.replace(/--[^\n]*/g,'');
  for(const re of [/\bdrop\s/i,/\btruncate\b/i,/\bdelete\s+from\b/i,/\brevoke\b[^;]*from public, anon, authenticated;[\s\S]*\bgrant select on public\.(?!hub_termine)/i])assert.doesNotMatch(code,re);
  for(const c of ['office_project_id uuid','bereiche jsonb','status text','email text','name text','angelegt_von text','entfernt_am timestamptz'])
    assert.ok(code.includes('add column if not exists '+c),c);
  assert.match(code,/create table if not exists public\.hub_termine \(/);
  assert.match(code,/alter table public\.hub_termine enable row level security;/);
  assert.match(code,/create policy "members read hub termine" on public\.hub_termine for select to authenticated using \(private\.is_project_member\(project_id\)\);/);
  assert.match(code,/revoke all on public\.hub_termine from public, anon, authenticated;\ngrant select on public\.hub_termine to authenticated;/);
  assert.equal((code.match(/and m\.entfernt_am is null/g)||[]).length,4,'alle vier Prüfungen');
  assert.equal((code.match(/language sql stable security definer set search_path to ''/g)||[]).length,4);
  assert.match(code,/update public\.projects set office_project_id = 'b2e0adb4-c8ee-4ab6-9225-373582775664'\n where slug = 'bernried' and office_project_id is null;/);
});

test('hub-office: Anmeldung beim Office, Verwalten nur Projektleitung oder Admin, Dateien nur aus dem eigenen Desktop',()=>{
  const ts=read('hub/supabase/functions/hub-office/index.ts');
  assert.match(ts,/const OFFICE_URL = "https:\/\/ynzsbemisjvfgbqcqliq\.supabase\.co";/);
  assert.match(ts,/const u = await office\("\/auth\/v1\/user", token\);/);
  assert.match(ts,/"\/rest\/v1\/office_members\?select=role,is_active,display_name&user_id=eq\." \+ user\.id/);
  assert.match(ts,/if \(!mitglied\?\.is_active\) throw new Fehler\(403, "kein_mitglied"/);
  assert.match(ts,/darfVerwalten: mitglied\.role === "admin" \|\| projekt\.projektleiter_id === user\.id/);
  // Jede schreibende Aktion verlangt die Verwaltung.
  for(const f of ['anlegen','bereiche','zugangAnlegen','passwortNeu','zugangEntfernen','termine','planstandAnlegen','planUebernehmen','planstandFreigeben']){
    const i=ts.indexOf('async function '+f+'(');assert.ok(i>0,f);
    assert.match(ts.slice(i,i+200),/\{\n\s+verwalten\(p\);/,f+' prüft die Verwaltung');
  }
  // Vorschau: lesen darf, wer das Projekt im Office sieht; dieselben Regeln wie die Datenbank, Links fünf Minuten.
  assert.match(ts,/case "vorschau": return antwort\(await vorschau\(p\), 200, origin\);/);
  assert.match(ts,/dokumente: sichtbareDokumente\(muss\(d, "vorschau_dokumente"\) \|\| \[\], b\)/);
  assert.match(ts,/if \(!sichtbareDokumente\(d, bereicheAus\(h\.bereiche, null\)\)\.length\) throw new Fehler\(404, "datei"/);
  assert.match(ts,/createSignedUrl\(pfad, 300\)/);
  assert.match(ts,/" Pläne veröffentlicht"/);
  assert.doesNotMatch(ts,/im Hub|keinen Hub|Der Hub|Projekt-Hub verwaltet/,'Name «Pages»');
  assert.match(ts,/"\/rest\/v1\/minds_work_files\?select=id,name,mime_type,size_bytes,storage_path,project_id&id=eq\." \+ dateiId \+ "&project_id=eq\." \+ p\.projekt\.id/);
  assert.match(ts,/office\("\/storage\/v1\/object\/authenticated\/minds-work\/"/);
  assert.match(ts,/const MAX_DATEI = 60 \* 1024 \* 1024;/);
  assert.match(ts,/const ERLAUBT = new Set\(\["https:\/\/tbarchitekten\.github\.io"\]\);/);
  assert.match(ts,/Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  assert.doesNotMatch(ts,/sb_secret_|service_role"\s*:|eyJhbGci/,'kein Schlüssel im Code');
  // Ein Gruppenzugang bekommt hier kein Passwort; entfernen sperrt das Konto nur ohne weiteren Zugang.
  assert.match(ts,/if \(!m\.email\) throw new Fehler\(400, "gruppe"/);
  assert.match(ts,/if \(!weitere\.length\) await hub\.auth\.admin\.updateUserById\(userId, \{ ban_duration: "876000h" \}\);/);
  assert.match(ts,/user_metadata: \{ name, must_change_password: true \}/);
});

test('Werkzeug: Meilensteine, PDF, Text für die Bauherrschaft, Ausgabe für die Planliste, Stand eines Zugangs',()=>{
  const inst=[{id:'i1',phase:'LPH 3',is_archived:false,state:{tasks:[{id:'m1',type:'milestone',name:'Freigabe Entwurf',start:'2027-03-30'},
      {id:'t1',type:'task',name:'Planung',start:'2027-01-04'},{id:'m2',type:'milestone',name:'Kick-off',start:'2027-01-11'},{id:'m3',type:'milestone',name:'ohne Datum',start:''}]}},
    {id:'i2',phase:'',is_archived:true,state:{tasks:[{id:'m9',type:'milestone',name:'Alt',start:'2026-01-01'}]}}];
  assert.deepEqual(K.meilensteine(inst),[{id:'i1:m2',titel:'LPH 3 · Kick-off',datum:'2027-01-11'},{id:'i1:m1',titel:'LPH 3 · Freigabe Entwurf',datum:'2027-03-30'}]);
  assert.deepEqual(K.pdfs([{id:'a',name:'A.pdf',created_at:'2026-12-01'},{id:'b',name:'B.dwg',created_at:'2026-12-05'},{id:'c',name:'C',mime_type:'application/pdf',created_at:'2026-12-03'}]).map(f=>f.id),['c','a']);
  const text=K.zugangText({projekt:'Testhaus',name:'Ana Beispiel',email:'ana@example.org',startpasswort:'abc-def-ghk-mnp',seite:'https://tbarchitekten.github.io/pages/'});
  assert.match(text,/^Guten Tag Ana Beispiel,\n\nhier ist Ihr Zugang zu Pages, der Seite Ihres Projekts «Testhaus»:\nhttps:\/\/tbarchitekten\.github\.io\/pages\/\n\nE-Mail: ana@example\.org\nStartpasswort: abc-def-ghk-mnp\n\nBeim ersten Anmelden legen Sie ein eigenes Passwort fest\./);
  assert.match(K.zugangText({email:'x@example.org',seite:'s'}),/Ihr Passwort: wie bisher/);
  assert.deepEqual(K.ausgabeZeile({label:'Planstand 08.12.2026',datum:'2026-12-08',titel:['Grundriss EG','Schnitt A-A']}),
    {datum:'2026-12-08',anlass:'Pages: Planstand 08.12.2026',meilenstein:'',empfaenger:'Bauherrschaft (Pages)',formate:'PDF',
      inhalt:'Grundriss EG · Schnitt A-A',versandweg:'Pages',nachweis:'Pages · Planstand 08.12.2026'});
  assert.equal(K.zugangStand({passwort_offen:true}),'noch nicht angemeldet');
  assert.equal(K.zugangStand({passwort_offen:false,angemeldet_am:'2026-12-08T09:00:00Z'}),'zuletzt angemeldet am 08.12.2026');
  assert.equal(K.zugangStand({gruppe:true}),'Zugang für eine Gruppe (gemeinsames Passwort)');
  assert.equal(K.zugangStand({entfernt_am:'2026-12-09T10:00:00Z'}),'entfernt am 09.12.2026');
  assert.equal(K.standardBezeichnung('2026-12-08'),'Planstand 08.12.2026');
});

test('Seite (Pages): nur Veröffentlichtes, der aktuelle Planstand, Terminplan unter Termine, Kontakt, sichere Links, eigenes Passwort',()=>{
  const o=H.ordnen([{id:'1',category:'plaene',title:'Alt',stand_id:'s0',is_published:true},{id:'2',category:'plaene',title:'Neu B',stand_id:'s1',sort_order:1,is_published:true},
    {id:'3',category:'plaene',title:'Neu A',stand_id:'s1',sort_order:0,is_published:true},{id:'4',category:'dokumente',title:'Protokoll',document_date:'2026-11-02',is_published:true},
    {id:'5',category:'dokumente',title:'Intern',is_published:false},{id:'6',category:'terminplan',title:'Terminplan',document_date:'2026-12-01',is_published:true}],
    [{id:'s0',category:'plaene',is_current:false},{id:'s1',category:'plaene',is_current:true,label:'Planstand 08.12.2026'}]);
  assert.deepEqual(o.plaene.map(d=>d.title),['Neu A','Neu B']);
  assert.deepEqual(o.dokumente.map(d=>d.title),['Protokoll']);
  assert.deepEqual(o.terminplan.map(d=>d.title),['Terminplan'],'der Terminplan steht unter «Termine»');
  assert.equal(o.stand.id,'s1');
  assert.deepEqual(H.ordnen([{id:'1',category:'plaene',title:'P',is_published:true}],[]).plaene.map(d=>d.title),['P'],'ohne Planstand alle Pläne');
  const t=H.termineOrdnen([{titel:'A',datum:'2026-12-01'},{titel:'B',datum:'2027-03-30'},{titel:'C',datum:'2027-01-11'},{titel:'D',datum:'2026-11-01'}],'2026-12-08');
  assert.deepEqual([t.kommend.map(x=>x.titel),t.vorbei.map(x=>x.titel)],[['C','B'],['A','D']]);
  assert.equal(H.passwortFehler('kurz','kurz'),'Bitte mindestens zehn Zeichen.');
  assert.equal(H.passwortFehler('langes-passwort','anders-passwort'),'Die beiden Eingaben sind nicht gleich.');
  assert.equal(H.passwortFehler('langes-passwort','langes-passwort'),'');
  assert.deepEqual(H.kontaktZeilen({office:'Büro',phone:'+49 821 1',fax:'',email:'info@example.org'}),[['Büro','Büro','office'],['Telefon','+49 821 1','phone'],['E-Mail','info@example.org','email']]);
  // Abgelehntes Passwort: verständlich für die Bauherrschaft.
  assert.match(H.speicherFehler({code:'weak_password',message:'Password is known to be weak and easy to guess, please choose a different one.'}),/zu leicht zu erraten/);
  assert.equal(H.speicherFehler({code:'same_password',message:'New password should be different from the old password.'}),'Bitte ein anderes Passwort als das Startpasswort wählen.');
  assert.equal(H.speicherFehler({message:'New password should be different from the old password.'}),'Bitte ein anderes Passwort als das Startpasswort wählen.');
  assert.equal(H.speicherFehler({message:'Netzwerkfehler'}),'Das Passwort konnte nicht gespeichert werden.');
  // Das Datum des Planstands steht nur einmal da.
  assert.equal(H.standZeile({label:'Planstand 08.12.2026',stand_date:'2026-12-08'}),'Planstand 08.12.2026');
  assert.equal(H.standZeile({label:'Vorentwurf',stand_date:'2026-12-08'}),'Vorentwurf · 08.12.2026');
  assert.equal(H.standZeile({label:'',stand_date:'2026-12-08'}),'08.12.2026');
  assert.equal(H.standZeile({label:'Vorentwurf'}),'Vorentwurf');
  assert.equal(H.sichererLink('javascript:alert(1)'),'');
  assert.equal(H.sichererLink('http://example.org'),'');
  assert.equal(H.sichererLink('https://example.org/x'),'https://example.org/x');
});

test('Seite und Werkzeug: nur öffentliche Schlüssel, Anmeldung je Person, kurze Links; Einbindung in Work',()=>{
  // Die Vorschau des Office (früher die ganze Seite) liegt seit 16.12.2026 in pages/vorschau.html; die Seite wie Bernried
  // (pages/portal.js) bleibt seit 17.12.2026 als pages/alt.html, bis die Inhalte eines Projekts im Office liegen
  // (die neue Seite pages/index.html prüft tests/office-pages.test.mjs).
  const hub=read('pages/hub.js'),html=read('pages/vorschau.html'),werkzeug=read('projekt-hub.js'),work=read('app/work.js'),shell=read('app/shell.js');
  const seite=read('pages/alt.html'),portal=read('pages/portal.js');
  assert.match(portal,/const SUPABASE_KEY='sb_publishable_[A-Za-z0-9_]+';/);
  assert.doesNotMatch(portal+seite,/service_role|sb_secret_/);
  assert.match(portal,/storageKey:'tba-hub-auth-v1'/);
  assert.match(portal,/if\(session\.user\?\.user_metadata\?\.must_change_password\)\{showAuth\('passwort'\);return\}/);
  assert.match(portal,/\.from\('project_members'\)\.select\('\*'\)\.eq\('user_id',userId\)\.is\('entfernt_am',null\)/);
  assert.match(portal,/function isEditor\(\)\{return membership\?\.role==='editor'\}/);
  assert.match(portal,/const path=`\$\{project\.slug\}\/\$\{folder\}\//);
  assert.match(seite,/if\(q\.get\('vorschau'\)\)location\.replace\('vorschau\.html'\+location\.search\+location\.hash\)/);
  assert.match(seite,/<meta name="robots" content="noindex">/);
  assert.match(seite,/<script src="hub-kern\.js\?v=3"><\/script>\n  <script src="portal\.js\?v=1"><\/script>/);
  assert.doesNotMatch(seite+portal,/access\.invalid|PROJECT_SLUG/,'keine Gruppenzugänge und kein festes Projekt im Code');
  assert.match(hub,/const HUB_KEY='sb_publishable_[A-Za-z0-9_]+';/);
  assert.doesNotMatch(hub+werkzeug,/service_role|sb_secret_/);
  assert.match(hub,/sb\.auth\.signInWithPassword\(\{email:form\.email\.value\.trim\(\),password:form\.passwort\.value\}\)/);
  assert.match(hub,/if\(session\?\.user\?\.user_metadata\?\.must_change_password\)\{eigenesPasswort\(\);return\}/);
  assert.match(hub,/sb\.auth\.updateUser\(\{password:form\.a\.value,data:\{must_change_password:false\}\}\)/);
  assert.match(hub,/createSignedUrl\(f\.dataset\.pfad,300\)/);
  assert.match(html,/<script src="\.\/hub-kern\.js\?v=3"><\/script>\n<script src="\.\/hub\.js\?v=3"><\/script>/);
  assert.match(html,/<title>Pages · Titus Bernhard Architekten<\/title>/);
  assert.match(html,/<footer class="hub-fuss">Pages von Titus Bernhard Architekten · Zugang nur mit persönlicher Anmeldung<\/footer>/);
  assert.match(hub,/<h1>Pages<\/h1>/);
  assert.doesNotMatch(hub+html+werkzeug,/Projekt-Hub(?! ·|\))(?=[^\n]*['"<])/,'sichtbar heißt es «Pages»');
  // Vorschau: Anmeldung des Office aus demselben Browser, Daten und Dateien über die Funktion.
  assert.match(hub,/const VORSCHAU=\(\(\)=>\{const v=new URLSearchParams\(location\.search\)\.get\('vorschau'\)\|\|'';return UUID\.test\(v\)\?v:null\}\)\(\);/);
  assert.match(hub,/if\(!window\.TBA_OFFICE_CONFIG\)await skript\('\.\.\/office-config\.js\?v=1'\);/);
  assert.match(hub,/vorschauAufruf\('vorschau_datei',\{pfad:f\.dataset\.pfad\}\)/);
  assert.match(werkzeug,/href="\.\/pages\/\?vorschau='\+esc\(PROJEKT\)\+'" data-vorschau>Vorschau<\/a>/);
  assert.match(html,/<meta name="robots" content="noindex">/);
  assert.match(werkzeug,/const HUB_FUNKTION='https:\/\/mmrteayudgywutghpdev\.supabase\.co\/functions\/v1\/hub-office';/);
  assert.match(werkzeug,/headers:\{'Content-Type':'application\/json',Authorization:'Bearer '\+token\}/);
  assert.match(werkzeug,/await sb\.from\('office_projektdokument_zeilen'\)\.insert\(\{dokument_id:dok\.id,daten:K\.ausgabeZeile\(/);
  assert.match(work,/ hub:\{page:'\.\.\/pages\/',name:'Pages',single:true,\n[^\n]*\n  src:pid=>\{const z=pagesZiel;pagesZiel=null;return '\.\.\/pages\/\?projekt='\+encodeURIComponent\(pid\)\+'&im=office'\+/,'der Reiter zeigt die Seite selbst, aus «Braucht Sie» gleich bei den Fragen');
  assert.match(shell,/<button data-work-view="hub" hidden>Pages<\/button>/);
  // Seit dem Leistungsverzeichnis (19.12.2026) steht lv.html hinter dem Hub in der Liste.
  assert.match(read('app/office-werkzeug.js'),/'projekt-hub\.html',('lv\.html',)?('vergabe-hilfe\.html',)?('planner-lph5-hilfe\.html')?(,'planner-lph2-hilfe\.html')?(,'projektbeginn\.html')?(,'leitidee\.html')?(,'wochen\.html')?(,'machbarkeit\.html')?(,'austausch\.html')?\]\);/);
  // Daten aus der Datenbank nur über esc ins HTML.
  for(const [name,js] of [['hub.js',hub],['projekt-hub.js',werkzeug]])
    assert.doesNotMatch(js.replace(/esc\((?:[^()]|\([^()]*\))*\)/g,'esc()'),/'\+(?:x|z|m|f|e|d|p|ps|h|aktiv|daten|ergebnis|projekt)\.[a-z_]+\+'/,name);
});
