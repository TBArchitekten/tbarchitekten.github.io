// Projekt-Hub (08.12.2026, Gari, 07.12.2026: «Tienes mi OK hazlo como propones»): ein Hub für alle Projekte, getrennt
// vom Office, gepflegt aus dem Office. Geprüft: die Migration des Hub (nur ergänzt), die Funktion hub-office (Anmeldung
// beim Office, Verwalten nur Projektleitung/Admin, Dateien nur aus dem Desktop des Projekts), die Regeln von Werkzeug und
// Seite, die Einbindung in Work.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {slugAus,startpasswort,pruefeEmail,dateiname,istTag,pruefeTermine,bereicheAus,BEREICHE,HUB_SEITE} from '../hub/supabase/functions/hub-office/logik.mjs';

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
});

test('Migration des Hub: nur ergänzt, Termine nur für Mitglieder lesbar, entfernte Zugänge zählen nicht, Bernried verbunden',()=>{
  const sql=read('hub/supabase/migrations/20261208090000_hub_gemeinsam.sql');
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
  assert.match(text,/^Guten Tag Ana Beispiel,\n\nhier ist Ihr Zugang zum Projekt-Hub «Testhaus»:\nhttps:\/\/tbarchitekten\.github\.io\/pages\/\n\nE-Mail: ana@example\.org\nStartpasswort: abc-def-ghk-mnp\n\nBeim ersten Anmelden legen Sie ein eigenes Passwort fest\./);
  assert.match(K.zugangText({email:'x@example.org',seite:'s'}),/Ihr Passwort: wie bisher/);
  assert.deepEqual(K.ausgabeZeile({label:'Planstand 08.12.2026',datum:'2026-12-08',titel:['Grundriss EG','Schnitt A-A']}),
    {datum:'2026-12-08',anlass:'Projekt-Hub: Planstand 08.12.2026',meilenstein:'',empfaenger:'Bauherrschaft (Projekt-Hub)',formate:'PDF',
      inhalt:'Grundriss EG · Schnitt A-A',versandweg:'Projekt-Hub',nachweis:'Projekt-Hub · Planstand 08.12.2026'});
  assert.equal(K.zugangStand({passwort_offen:true}),'noch nicht angemeldet');
  assert.equal(K.zugangStand({passwort_offen:false,angemeldet_am:'2026-12-08T09:00:00Z'}),'zuletzt angemeldet am 08.12.2026');
  assert.equal(K.zugangStand({gruppe:true}),'Zugang für eine Gruppe (gemeinsames Passwort)');
  assert.equal(K.zugangStand({entfernt_am:'2026-12-09T10:00:00Z'}),'entfernt am 09.12.2026');
  assert.equal(K.standardBezeichnung('2026-12-08'),'Planstand 08.12.2026');
});

test('Seite des Hub: nur Veröffentlichtes, der aktuelle Planstand, Termine, Kontakt, sichere Links, eigenes Passwort',()=>{
  const o=H.ordnen([{id:'1',category:'plaene',title:'Alt',stand_id:'s0',is_published:true},{id:'2',category:'plaene',title:'Neu B',stand_id:'s1',sort_order:1,is_published:true},
    {id:'3',category:'plaene',title:'Neu A',stand_id:'s1',sort_order:0,is_published:true},{id:'4',category:'dokumente',title:'Protokoll',document_date:'2026-11-02',is_published:true},
    {id:'5',category:'dokumente',title:'Intern',is_published:false},{id:'6',category:'terminplan',title:'Terminplan',document_date:'2026-12-01',is_published:true}],
    [{id:'s0',category:'plaene',is_current:false},{id:'s1',category:'plaene',is_current:true,label:'Planstand 08.12.2026'}]);
  assert.deepEqual(o.plaene.map(d=>d.title),['Neu A','Neu B']);
  assert.deepEqual(o.dokumente.map(d=>d.title),['Terminplan','Protokoll']);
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
  const hub=read('pages/hub.js'),html=read('pages/index.html'),werkzeug=read('projekt-hub.js'),work=read('app/work.js'),shell=read('app/shell.js');
  assert.match(hub,/const HUB_KEY='sb_publishable_[A-Za-z0-9_]+';/);
  assert.doesNotMatch(hub+werkzeug,/service_role|sb_secret_/);
  assert.match(hub,/sb\.auth\.signInWithPassword\(\{email:form\.email\.value\.trim\(\),password:form\.passwort\.value\}\)/);
  assert.match(hub,/if\(session\?\.user\?\.user_metadata\?\.must_change_password\)\{eigenesPasswort\(\);return\}/);
  assert.match(hub,/sb\.auth\.updateUser\(\{password:form\.a\.value,data:\{must_change_password:false\}\}\)/);
  assert.match(hub,/createSignedUrl\(f\.dataset\.pfad,300\)/);
  assert.match(html,/<script src="\.\/hub-kern\.js\?v=2"><\/script>\n<script src="\.\/hub\.js\?v=2"><\/script>/);
  assert.match(html,/<meta name="robots" content="noindex">/);
  assert.match(werkzeug,/const HUB_FUNKTION='https:\/\/mmrteayudgywutghpdev\.supabase\.co\/functions\/v1\/hub-office';/);
  assert.match(werkzeug,/headers:\{'Content-Type':'application\/json',Authorization:'Bearer '\+token\}/);
  assert.match(werkzeug,/await sb\.from\('office_projektdokument_zeilen'\)\.insert\(\{dokument_id:dok\.id,daten:K\.ausgabeZeile\(/);
  assert.match(work,/ hub:\{page:'\.\.\/projekt-hub\.html',name:'Projekt-Hub',single:true,/);
  assert.match(shell,/<button data-work-view="hub" hidden>Projekt-Hub<\/button>/);
  assert.match(read('app/office-werkzeug.js'),/'projekt-hub\.html'\]\);/);
  // Daten aus der Datenbank nur über esc ins HTML.
  for(const [name,js] of [['hub.js',hub],['projekt-hub.js',werkzeug]])
    assert.doesNotMatch(js.replace(/esc\((?:[^()]|\([^()]*\))*\)/g,'esc()'),/'\+(?:x|z|m|f|e|d|p|ps|h|aktiv|daten|ergebnis|projekt)\.[a-z_]+\+'/,name);
});
