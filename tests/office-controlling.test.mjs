// Controlling, 25.11.2026 (Gari): Honorar laut Vertrag gegen die Stunden zum Kalkulationssatz, Leistungsstand,
// Zahlungen mit Netto und MwSt, Prognose; Sätze und Gehälter nur für Admins. Hier: der Rechenkern, die Seite, die Karte
// unter Tools, der Reiter in Work und die Rechte in der Migration. Das Verhalten der Rechte prüft
// tests/sql/office-controlling-acceptance.sql im isolierten Supabase, die Seite tests/browser/office-controlling.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const K=require('../controlling-kern.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const MIGRATION='supabase/migrations/20261125085053_office_controlling_v1.sql';
// Der Gemeinkostenfaktor des Büros steht nur in der Datenbank, nicht im Repo; auch er nur als Prüfsumme.
const ZAHLEN=new Set(['3d42633ed8b40fc5','b77f563a64247a38']);
const NAMEN=new Set(['dd428b9e787711c2','2993f8453f06da87','879d13f4257efdfd','9b7a0f2e159a5d55','bd84dc633654d437','eb203bf139e410c2','a3e187e1bef887dd','a19d126e91d01af4']);

test('Zahlen wie im Büro eingegeben: Tausenderpunkt, Komma, Euro',()=>{
  assert.equal(K.leseZahl('112.000'),112000);
  assert.equal(K.leseZahl('21.008,40 €'),21008.4);
  assert.equal(K.leseZahl('85'),85);
  assert.equal(K.leseZahl('85,5'),85.5);
  assert.equal(K.leseZahl('85.5'),85.5);
  assert.equal(K.leseZahl('732 h'),732);
  assert.equal(K.leseZahl(''),null);
  assert.equal(K.leseZahl('etwa 80'),null);
});

test('Brutto alles inklusive: 25.000 € → 21.008,40 € netto (20.008,00 € Honorar + 1.000,40 € Nebenkosten) + 3.991,60 € MwSt',()=>{
  assert.deepEqual(K.ausBrutto(25000),{netto:21008.4,mwst:3991.6});
  assert.equal(K.honorarAnteil(21008.4,5),20008);
  assert.equal(K.r2(21008.4-K.honorarAnteil(21008.4,5)),1000.4);
});

test('Kennzahlen eines laufenden Pakets: Budget, erarbeitet, offen, Ergebnis und Prognose',()=>{
  const paket={honorar_netto:100000,nebenkosten_prozent:5,kalkulationssatz:80,status:'beauftragt'};
  const staende=[{stichtag:'2026-10-01',leistungsstand:20,stunden:200,wert_kalkulation:16000,wert_gehalt:null},
    {stichtag:'2026-11-01',leistungsstand:40,stunden:550,wert_kalkulation:46500,wert_gehalt:17696.25}];
  const zahlungen=[{netto:21000,mwst:3990,status:'bezahlt'},{netto:10500,mwst:1995,status:'gestellt'}];
  const k=K.kennzahlen(paket,staende,zahlungen);
  assert.equal(k.budget,1250);
  assert.equal(k.stand,'2026-11-01','der jüngste Stand zählt');
  assert.deepEqual([k.stunden,k.wert,k.leistungsstand],[550,46500,40]);
  assert.deepEqual([k.bezahlt,k.gestellt,k.erarbeitet,k.offen,k.nichtAbgerechnet],[20000,10000,40000,20000,10000]);
  assert.equal(k.ergebnisBisher,-6500);
  assert.equal(k.jeStunde,72.73);
  assert.deepEqual([k.prognoseStunden,k.prognoseWert,k.prognoseErgebnis],[1375,116250,-16250]);
  assert.deepEqual([k.gehalt,k.ergebnisGehalt,k.prognoseGehalt],[17696.25,22303.75,55759.38]);
  assert.equal(k.nebenkosten,5000);
  assert.equal(k.zahlungen,2);
});

test('Abgeschlossen heißt 100 %; ohne Leistungsstand keine Prognose; vorläufig färbt das Paket',()=>{
  const fertig=K.kennzahlen({honorar_netto:50000,nebenkosten_prozent:5,kalkulationssatz:80,status:'abgeschlossen'},
    [{stichtag:'2026-10-01',leistungsstand:null,stunden:400,wert_kalkulation:32000,wert_gehalt:null}],[]);
  assert.deepEqual([fertig.leistungsstand,fertig.erarbeitet,fertig.ergebnisBisher,fertig.prognoseErgebnis,fertig.jeStunde],[100,50000,18000,18000,125]);
  assert.equal(fertig.zahlungen,0);
  const offen=K.kennzahlen({honorar_netto:112000,nebenkosten_prozent:5,kalkulationssatz:85,status:'beauftragt',vorlaeufig:true},
    [{stichtag:'2026-11-25',leistungsstand:null,stunden:732,wert_kalkulation:62220,wert_gehalt:null}],
    [{netto:21008.4,mwst:3991.6,status:'bezahlt',vorlaeufig:true},{netto:21008.4,mwst:3991.6,status:'bezahlt',vorlaeufig:true}]);
  assert.equal(offen.budget,1317.65);
  assert.equal(offen.bezahlt,40016);
  assert.deepEqual([offen.leistungsstand,offen.erarbeitet,offen.offen,offen.prognoseErgebnis,offen.jeStunde],[null,null,null,null,null]);
  assert.equal(offen.vorlaeufig,true);
  const leer=K.kennzahlen({honorar_netto:9000,nebenkosten_prozent:5,kalkulationssatz:85,status:'beauftragt'},[],[]);
  assert.deepEqual([leer.stand,leer.stunden,leer.budget,leer.anteilStunden],[null,0,105.88,0]);
});

test('Sätze: der jüngste ab dem Tag gültige; Stundensatz aus dem Gehalt wie die Datenbank',()=>{
  const s=[{person_id:'a',gueltig_ab:'2026-01-01',kalkulationssatz:100,monatsgehalt:4000},{person_id:'a',gueltig_ab:'2026-11-15',kalkulationssatz:120,monatsgehalt:null}];
  assert.equal(K.satzAm(s,'a','2026-11-01'),100);
  assert.equal(K.satzAm(s,'a','2026-11-20'),120);
  assert.equal(K.satzAm(s,'a','2026-11-20','monatsgehalt'),4000,'ein Eintrag ohne Gehalt lässt das alte gelten');
  assert.equal(K.satzAm(s,'b','2026-11-20'),null);
  assert.equal(K.gehaltSatz(4000,{arbeitgeberanteil_prozent:21,jahresstunden:1600}),36.3,'wie A_s1_gehalt in der Abnahme: 10 h → 363,00 €');
  assert.equal(K.gehaltSatz(0,{}),null);
});

test('Übersicht nach Projektnummer (Gari, 25.11.2026): aufsteigend; im Projekt LPH 3 vor LPH 4; ohne Nummer ans Ende',()=>{
  const e=(nummer,b,status='beauftragt')=>({nummer,paket:{status,bezeichnung:b},k:{}});
  const l=[e('9212','Studie'),e('9101','LPH 4'),e('','Ohne'),e('9205','LPH 1–2','abgeschlossen'),e('9101','LPH 3'),e('T-10','a'),e('T-9','a')].sort(K.ordnung);
  assert.deepEqual(l.map(x=>x.nummer+' '+x.paket.bezeichnung),['9101 LPH 3','9101 LPH 4','9205 LPH 1–2','9212 Studie','T-9 a','T-10 a',' Ohne']);
  assert.match(read('controlling.js'),/const eintrag=p=>\(\{paket:p,k:kz\(p\),nummer:projekt\(p\.project_id\)\?\.number\|\|''\}\);/);
});

test('Seite: Tokens zuerst, Kern vor der Seite, Marke im Rahmen, Anmeldung wie die anderen Werkzeuge',()=>{
  const html=read('controlling.html'),js=read('controlling.js');
  assert.match(html,/<link rel="stylesheet" href="\.\/shared\/minds-design-tokens\.css\?v=9">\n<link rel="stylesheet" href="\.\/shared\/fenster\.css\?v=2">\n<link rel="stylesheet" href="\.\/produktbibliothek\.css\?v=office14">\n<link rel="stylesheet" href="\.\/controlling\.css\?v=office9">/);
  assert.match(html,/supabase-js@2\.57\.0\/dist\/umd\/supabase\.min\.js/);
  assert.ok(html.indexOf('controlling-kern.js?v=office8')<html.indexOf('controlling.js?v=office12'));
  assert.ok(html.includes("<script>if(window.self!==window.top&&window.name!=='tba-werkzeug')document.documentElement.classList.add('im-reiter')</script>"));
  assert.match(js,/const IM_REITER=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/);
  assert.match(js,/if\(IM_REITER\)\{fehler\('Bitte in TBA Office neu anmelden\.'\);return\}/);
  assert.match(js,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{kind:'controlling',/);
  assert.match(read('controlling.css'),/\.im-reiter \.ct-zur-uebersicht\{display:none\}/);
  // Texte aus der Datenbank nur maskiert.
  assert.ok(!/'\+(p|z|s|x|pr)\.(bezeichnung|leistung|notiz|name|display_name)\+'/.test(js),'unmaskierter Text');
});

test('Sichtbarkeit: Personen, Sätze, Gehälter und Einstellungen fragt die Seite nur mit vollem Zugang ab; schreiben ebenso',()=>{
  const js=read('controlling.js');
  const laden=js.slice(js.indexOf('async function ladeAlles'),js.indexOf('function zeichne'));
  const vollTeil=laden.slice(laden.indexOf('if(voll){'));
  for(const t of ['office_controlling_stunden','office_controlling_saetze','office_controlling_einstellungen']){
    assert.ok(vollTeil.includes("sb.from('"+t+"')"),t);
    assert.equal(laden.indexOf("sb.from('"+t+"')"),laden.indexOf('if(voll){')+vollTeil.indexOf("sb.from('"+t+"')"),'nur mit vollem Zugang: '+t);
  }
  assert.match(js,/sb\.rpc\('office_controlling_summen',\{p_project:id\}\)/);
  // Voller Zugang: Admin oder eigener Eintrag in office_controlling_zugang; den Zugang vergeben nur Admins.
  // Seit office_controlling_nur_liste: nur die Liste, Admin allein reicht nicht; vergeben: Admin auf der Liste.
  assert.match(js,/istAdmin=m\.role==='admin';\n  voll=await hatZugang\(\);/);
  assert.match(js,/\(istAdmin&&voll\?zugangBox\(aktive\):''\)/);
  // Bearbeiten-Knöpfe nur mit vollem Zugang.
  for(const k of ['data-stand-neu','data-zahlung-neu','data-paket-bearbeiten','data-paket-neu'])
    assert.match(js,new RegExp("voll\\?[^:]*"+k),k);
});

test('Migration Zugang: Buchhaltung sieht und schreibt wie ein Admin, ohne Admin zu werden; nichts wird entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_zugang\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop)\b/i,'nichts Destruktives');
  assert.match(sql,/create table public\.office_controlling_zugang \(\n  user_id uuid primary key references public\.office_members\(user_id\) on delete cascade,/);
  assert.match(sql,/for insert to authenticated with check \(\(select private\.office_is_admin\(\)\) and created_by = \(select auth\.uid\(\)\)\);/);
  assert.match(sql,/or exists \(select 1 from public\.office_controlling_zugang z\n                 join public\.office_members m on m\.user_id = z\.user_id\n                 where z\.user_id = \(select auth\.uid\(\)\) and m\.is_active\)/);
  assert.match(sql,/\(select private\.office_controlling_voll\(\)\) as admin/);
  for(const t of ['stunden','saetze'])assert.match(sql,new RegExp('create policy office_controlling_'+t+'_voll_lesen on public\\.office_controlling_'+t));
  for(const t of ['pakete','staende','zahlungen','stunden','saetze'])for(const a of ['anlegen','aendern','entfernen'])
    assert.match(sql,new RegExp('create policy office_controlling_'+t+'_voll_'+a+' '),t+' '+a);
  const abnahme=read('tests/sql/office-controlling-acceptance.sql');
  assert.match(abnahme,/D_pakete=1; D_stunden=4; D_saetze=2; D_einstellungen=1; D_s1_gehalt=363\.00; D_zugang_eigen=1; D_zahlung_anlegen=ok; /);
  assert.match(abnahme,/D_zugang_vergeben=verweigert; C_zugang=0; C_pakete_danach=0; /);
});

test('Migration: neue Tabellen mit RLS, Lesen über das Projekt, Personen und Sätze nur Admins, Summen ohne Personen',()=>{
  const sql=read(MIGRATION);
  const ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop)\b/i,'nichts Destruktives');
  for(const t of ['pakete','staende','stunden','zahlungen','saetze','einstellungen'])
    assert.match(sql,new RegExp('alter table public\\.office_controlling_'+t+' enable row level security;'),t);
  assert.match(sql,/create policy office_controlling_stunden_lesen on public\.office_controlling_stunden\n  for select to authenticated using \(\(select private\.office_is_admin\(\)\)\);/);
  assert.match(sql,/create policy office_controlling_saetze_lesen on public\.office_controlling_saetze\n  for select to authenticated using \(\(select private\.office_is_admin\(\)\)\);/);
  assert.match(sql,/create policy office_controlling_pakete_lesen on public\.office_controlling_pakete\n  for select to authenticated using \(\(select private\.office_controlling_lesen\(project_id\)\)\);/);
  assert.match(sql,/language sql stable security definer set search_path = '' as \$\$\n  with zugang as/);
  assert.match(sql,/case when \(select admin from zugang\) and l\.gehalt_vollstaendig then round\(coalesce\(l\.wert_g, 0\), 2\) end/);
  assert.match(sql,/revoke all on function public\.office_controlling_summen\(uuid\) from public, anon;/);
  // Der Schutz-Trigger fragt Felder nur im Zweig ihrer Tabelle ab (PL/pgSQL plant jeden Ausdruck für sich).
  assert.match(sql,/if tg_table_name = 'office_controlling_pakete' then\n    if new\.project_id is distinct from old\.project_id then/);
  const abnahme=read('tests/sql/office-controlling-acceptance.sql');
  assert.match(abnahme,/B_stunden=0; B_saetze=0; B_einstellungen=0;/);
  assert.match(read('.github/workflows/verify.yml'),/tests\/sql\/office-controlling-acceptance\.sql/);
});

test('Tools und Work: Karte «Controlling», Reiter je Projekt nach der Kostenberechnung',()=>{
  const shell=read('app/shell.js'),work=read('app/work.js'),projekte=read('app/office-projects.js');
  assert.match(shell,/id="officeToolsControlling" aria-label="Controlling öffnen"/);
  assert.match(shell,/NAV_ICONS\.controlling='<svg /);
  assert.match(projekte,/getElementById\('officeToolsControlling'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/controlling\.html'\)\);/);
  assert.match(work,/controlling:\{page:'\.\.\/controlling\.html',name:'Controlling',single:true,\n  src:pid=>'\.\.\/controlling\.html\?projekt='\+encodeURIComponent\(pid\)\},/);
});

test('Keine Namen aus Projekten und Team, keine spanischen Wörter',()=>{
  for(const f of ['controlling.html','controlling.js','controlling-kern.js','controlling.css',MIGRATION,'tests/sql/office-controlling-acceptance.sql',
    'tests/browser/fixtures/fake-supabase-controlling.js','tests/browser/office-controlling.chromium.mjs',
    ...readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/_office_(controlling_zugang|controlling_nur_liste|controlling_annahmen|controlling_jahresstunden|controlling_urlaub|controlling_gewinn_stufen|project_abschnitte)\.sql$/.test(f)).map(f=>'supabase/migrations/'+f)]){
    const s=read(f);
    // Namen von Projekten, Bauherren und Kolleginnen nur als Prüfsumme (sha256, 16 Zeichen), damit sie selbst nicht im
    // öffentlichen Repo stehen.
    for(const w of new Set(s.toLowerCase().match(/[a-zäöüß]+/g)||[]))
      assert.ok(!NAMEN.has(createHash('sha256').update(w).digest('hex').slice(0,16)),f+' enthält einen Namen aus dem Büro');
    assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(s.replace(/@supabase\/supabase-js@2\.57\.0/g,'').replace(/[\w.+-]+@[\w-]+\.invalid\b/g,'')),f+' enthält eine E-Mail-Adresse');
    assert.ok(!/\b(para|que|como|desde|proyecto|pagos|horas|sueldo|también|cálculo)\b/i.test(s),'spanische Wörter in '+f);
  }
  for(const f of ['controlling.js','controlling-kern.js','tests/browser/fixtures/fake-supabase-controlling.js','tests/sql/office-controlling-acceptance.sql','docs/BITACORA.md','docs/ESTADO.md','docs/ESTADO-HISTORIAL.md',
    ...readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/_office_controlling_/.test(f)).map(f=>'supabase/migrations/'+f)])
    for(const z of new Set(read(f).match(/\d+[.,]\d+/g)||[]))
      assert.ok(!ZAHLEN.has(createHash('sha256').update(z).digest('hex').slice(0,16)),f+' nennt den Gemeinkostenfaktor des Büros');
});

test('Rechnung wie die des Büros: Abschlag zzgl. Nebenkosten = Netto, zzgl. MwSt = Brutto, aus jedem Eingang auf den Cent',()=>{
  const ohne=n=>({sonstigesVor:0,zwischensumme:n,sonstigesNach:0});
  const r={abschlag:18388.36,nebenkosten:919.42,netto:19307.78,mwst:3668.48,brutto:22976.26,...ohne(19307.78)};
  assert.deepEqual(K.rechnung({abschlag:18388.36},5),r);
  assert.deepEqual(K.rechnung({netto:19307.78},5),r);
  assert.deepEqual(K.rechnung({brutto:22976.26},5),r);
  assert.deepEqual(K.rechnung({brutto:25000},5),{abschlag:20008,nebenkosten:1000.4,netto:21008.4,mwst:3991.6,brutto:25000,...ohne(21008.4)});
  assert.equal(K.rechnung({},5),null);
  assert.equal(K.r2(1.005),1.01,'kaufmännisch gerundet');
  // Vom Netto zurück zum Abschlag trifft den Cent, solange die Nebenkosten aus dem Abschlag gerundet sind.
  for(let c=1;c<300000;c+=37){const a=c/100;assert.equal(K.honorarAnteil(K.rechnung({abschlag:a},5).netto,5),a,String(a))}
  // Bezahlt: je Zahlung ihr Abschlag, dann die Summe (wie die Tabelle).
  const k=K.kennzahlen({honorar_netto:90365.63,nebenkosten_prozent:5,kalkulationssatz:85,status:'beauftragt'},[],
    [{netto:19307.78,mwst:3668.48,status:'bezahlt'},{netto:19307.78,mwst:3668.48,status:'bezahlt'}]);
  assert.equal(k.bezahlt,36776.72);
  assert.deepEqual([k.sonstigesVor,k.sonstigesNach],[0,0]);
});

test('Sonstiges auf der Rechnung: vor der MwSt mit 19 %, nach der MwSt ohne; der Abschlag bleibt (22.12.2026)',()=>{
  // Pauschale 6.000 € + 5 % = 6.300 €; Fahrten 480 € vor der MwSt: 6.780 € + 1.288,20 € = 8.068,20 €.
  const vor={abschlag:6000,nebenkosten:300,netto:6300,sonstigesVor:480,zwischensumme:6780,mwst:1288.2,sonstigesNach:0,brutto:8068.2};
  assert.deepEqual(K.rechnung({abschlag:6000,sonstigesVor:480},5),vor);
  assert.deepEqual(K.rechnung({netto:6300,sonstigesVor:480},5),vor);
  assert.deepEqual(K.rechnung({brutto:8068.2,sonstigesVor:480},5),vor,'aus der Gesamtsumme dieselbe Rechnung');
  // Auslagen 120,50 € nach der MwSt: ohne MwSt, nur in der Gesamtsumme.
  const beide={...vor,sonstigesNach:120.5,brutto:8188.7};
  assert.deepEqual(K.rechnung({abschlag:6000,sonstigesVor:480,sonstigesNach:120.5},5),beide);
  assert.deepEqual(K.rechnung({brutto:8188.7,sonstigesVor:480,sonstigesNach:120.5},5),beide);
  // Ein Abzug steht mit Minus.
  assert.equal(K.rechnung({abschlag:6000,sonstigesNach:-68},5).brutto,7429);
  // Gespeichert: die MwSt wie eingetragen, die Gesamtsumme mit beiden Beträgen.
  const z={netto:'6300.00',mwst:'1288.20',sonstiges_vor_mwst:'480.00',sonstiges_nach_mwst:'120.50',status:'bezahlt'};
  assert.deepEqual(K.rechnungVon(z,5),beide);
  assert.equal(K.rechnungVon({netto:1000,mwst:0},5).brutto,1000,'ältere Zahlungen ohne die neuen Spalten');
  // Bezahlt zählt nur den Abschlag: Sonstiges ändert weder bezahlt noch offen.
  const paket={honorar_netto:20000,nebenkosten_prozent:5,kalkulationssatz:85,status:'beauftragt'},stand=[{stichtag:'2026-12-01',stunden:10,wert_kalkulation:850,leistungsstand:50}];
  const k=K.kennzahlen(paket,stand,[z]);
  assert.deepEqual([k.bezahlt,k.offen,k.sonstigesVor,k.sonstigesNach],[6000,4000,480,120.5]);
  // Alle Schritte auf den Cent, für viele Beträge.
  for(let c=101;c<400000;c+=1237){const r=K.rechnung({abschlag:c/100,sonstigesVor:c/700,sonstigesNach:c/900},5);
    assert.equal(r.brutto,K.r2(r.zwischensumme+r.mwst+r.sonstigesNach));assert.equal(r.zwischensumme,K.r2(r.netto+r.sonstigesVor))}
});

test('Zahlungen: Spalten in der Reihenfolge der Rechnung, die MwSt folgt dem Netto (Gari und die Buchhaltung, 25.11.2026)',()=>{
  const js=read('controlling.js');
  // Eine Liste der Spalten für Tabelle und PDF; Sonstiges steht an seiner Stelle der Rechnung (22.12.2026).
  const spalten=js.slice(js.indexOf('const SPALTEN={'),js.indexOf('function zahlungsRechnung'));
  const reihe=['abschlag:','nebenkosten:','netto:','sonstigesVor:','mwst:','sonstigesNach:','brutto:'].map(t=>spalten.indexOf(t));
  assert.ok(reihe.every(i=>i>0)&&reihe.every((i,n)=>!n||i>reihe[n-1]),'Abschlag, Nebenkosten, Netto, Sonstiges, MwSt, Sonstiges, Brutto: '+reihe);
  assert.equal((js.match(/spalten\.map\(/g)||[]).length,6,'Kopf, Zeilen und Summe aus derselben Liste, in der Tabelle und im PDF');
  assert.match(js,/for\(const f of \['abschlag','netto','brutto'\]\)form\[f\]\.addEventListener\('input',\(\)=>\{\n    const w=K\.leseZahl\(form\[f\]\.value\);setze\(w==null\?null:K\.rechnung\(\{\[f\]:w,\.\.\.extra\(\)\},nk\),f\);/);
  // So wird gerechnet: im Projektblatt und in der Übersicht.
  assert.equal((js.match(/data-rechenweg aria-haspopup="dialog"/g)||[]).length,2);
  assert.match(js,/addEventListener\('click',\(\)=>rechenweg\(p\)\)/);
  assert.match(js,/addEventListener\('click',\(\)=>rechenweg\(null\)\)/);
  assert.match(js,/Alle Beträge in Euro netto, ohne MwSt; das Honorar ohne Nebenkosten\./);
});

test('Migration nur Liste: Sätze, Gehälter, Stunden je Person und Annahmen nur mit Eintrag, auch für Admins; nichts entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_nur_liste\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop)\b/i,'nichts Destruktives');
  // Heutige Admins behalten ihren Zugang: sie kommen auf die Liste, bevor die Liste allein zählt.
  assert.ok(sql.indexOf("where m.role = 'admin' and m.is_active")<sql.indexOf('create or replace function private.office_controlling_voll()'));
  assert.match(sql,/create or replace function private\.office_controlling_voll\(\) returns boolean\nlanguage sql stable security definer set search_path = '' as \$\$\n  select exists \(select 1 from public\.office_controlling_zugang z/);
  assert.doesNotMatch(sql.slice(sql.indexOf('create or replace function private.office_controlling_voll()')),/office_is_admin/,'Admin allein reicht nicht');
  for(const t of ['saetze','stunden','einstellungen'])
    assert.match(sql,new RegExp('create policy office_controlling_'+t+'_nur_liste on public\\.office_controlling_'+t+'\\n  as restrictive for all to authenticated'),t);
  assert.match(sql,/office_controlling_zugang_nur_liste_vergeben on public\.office_controlling_zugang\n  as restrictive for insert/);
  const abnahme=read('tests/sql/office-controlling-acceptance.sql');
  assert.match(abnahme,/A2_stunden=0; A2_saetze=0; A2_einstellungen=0; A2_s1_gehalt=null; A2_aendert_ohne_liste=0; A2_selbst=verweigert; A_nimmt_A2_auf=ok; /);
});

test('Teilzeit und Selbstkosten: Jahresstunden anteilig nach Wochenstunden, Faktor auf das Bruttogehalt allein (Gari, 25.11.2026)',()=>{
  const e={arbeitgeberanteil_prozent:21,jahresstunden:1600,vollzeit_wochenstunden:40,gemeinkostenfaktor:2};
  assert.deepEqual(K.annahmen(null),{ag:21,jahresstunden:1600,vollzeit:40,faktor:null,urlaub:null,projektanteil:100},'Standard wie die Datenbank, ohne Faktor und ohne Urlaub des Büros');
  assert.equal(K.jahresstundenPerson(null,e),1600,'ohne Angabe Vollzeit');
  assert.equal(K.jahresstundenPerson(20,e),800);
  assert.equal(K.jahresstundenPerson(16,{...e,vollzeit_wochenstunden:32}),800,'Bezug ist die Vollzeit des Büros');
  assert.equal(K.gehaltSatz(4000,e),36.3);
  assert.equal(K.gehaltSatz(2000,e,20),36.3,'halbe Stelle, halbes Gehalt: derselbe Satz');
  assert.equal(K.gehaltSatz(3000,e,25),43.56,'3.000 × 12 × 1,21 ÷ 1.000 h');
  assert.equal(K.selbstkostenSatz(4000,e),60,'4.000 × 12 × 2 ÷ 1.600 h, der Arbeitgeberanteil zählt hier nicht');
  assert.equal(K.selbstkostenSatz(3000,e,25),72);
  assert.equal(K.selbstkostenSatz(4000,{...e,gemeinkostenfaktor:null}),null,'ohne Faktor keine Selbstkosten');
  assert.equal(K.deckungBisGehalt(85,e),5666.67,'85 €/h × 1.600 h ÷ (12 × 2): bis dahin deckt der Kalkulationssatz die Selbstkosten');
  assert.equal(K.deckungBisGehalt(85,{}),null);
});

test('Bewertung je Person wie office_controlling_summen (Abnahme): Fortschreibung, Satz am Stichtag, Gehalt nur vollständig',()=>{
  const st=[{id:'s1',stichtag:'2026-11-01'},{id:'s2',stichtag:'2026-11-20'},{id:'s3',stichtag:'2026-11-25'}];
  const h=[{stand_id:'s1',person_id:'a',stunden:10},{stand_id:'s2',person_id:'a',stunden:30},{stand_id:'s2',person_id:'b',stunden:20},{stand_id:'s3',person_id:'b',stunden:25}];
  const sa=[{person_id:'a',gueltig_ab:'2026-01-01',kalkulationssatz:100,monatsgehalt:4000},{person_id:'a',gueltig_ab:'2026-11-15',kalkulationssatz:120,monatsgehalt:4000}];
  const e={arbeitgeberanteil_prozent:21,jahresstunden:1600};
  const b=K.bewertung(st,h,sa,e,85);
  // Wie B_s2, B_s3, A_s1_gehalt und A_s2_gehalt in tests/sql/office-controlling-acceptance.sql.
  assert.deepEqual(b.staende.map(x=>[x.stunden,x.wertKalkulation,x.personalkosten,x.selbstkosten]),[[10,1000,363,null],[50,5100,null,null],[55,5525,null,null]]);
  assert.deepEqual(b.personen.map(p=>[p.schluessel,p.stunden,p.personalkosten]),[['a',30,1089],['b',25,null]]);
  // Teilzeit wie A_s1_teilzeit: 20 h in der Woche bei 1.650 Jahresstunden; Stand 1 hat dort inzwischen 11 h → 11 h × 70,40 €/h.
  const t=K.bewertung(st,h.map(x=>x.stand_id==='s1'?{...x,stunden:11}:x),sa.map(s=>({...s,wochenstunden:20})),{...e,jahresstunden:1650},85);
  assert.equal(t.staende[0].personalkosten,774.4);
});

test('Personalkosten, Selbstkosten und Gewinn je Paket: bis jetzt und hochgerechnet; Team ohne Gehalt bleibt offen',()=>{
  const e={arbeitgeberanteil_prozent:21,jahresstunden:1600,vollzeit_wochenstunden:40,gemeinkostenfaktor:2};
  const h=[{stand_id:'s1',person_id:'u',stunden:300},{stand_id:'s1',person_id:'b',stunden:250}];
  const sa=[{person_id:'b',gueltig_ab:'2026-01-01',kalkulationssatz:90,monatsgehalt:3000,wochenstunden:25},{person_id:'u',gueltig_ab:'2026-01-01',kalkulationssatz:null,monatsgehalt:4000}];
  const b=K.bewertung([{id:'s1',stichtag:'2026-11-01'}],h,sa,e,80);
  assert.deepEqual(b.staende[0],{stand_id:'s1',stichtag:'2026-11-01',stunden:550,wertKalkulation:46500,personalkosten:21780,selbstkosten:36000});
  assert.deepEqual(b.personen.map(p=>[p.stunden,p.satzGehalt,p.satzSelbstkosten]),[[300,36.3,60],[250,43.56,72]]);
  const paket={honorar_netto:100000,nebenkosten_prozent:5,kalkulationssatz:80,status:'beauftragt'};
  const k=K.kennzahlen(paket,[{stichtag:'2026-11-01',leistungsstand:40,stunden:550,wert_kalkulation:46500,wert_gehalt:99}],[],b);
  assert.deepEqual([k.gehalt,k.ergebnisGehalt,k.prognosePersonalkosten,k.prognoseGehalt],[21780,18220,54450,45550],'aus der Bewertung, nicht aus wert_gehalt');
  assert.deepEqual([k.selbstkosten,k.gewinn,k.prognoseSelbstkosten,k.prognoseGewinn],[36000,4000,90000,10000]);
  const ohne=K.kennzahlen(paket,[{stichtag:'2026-11-01',leistungsstand:40,stunden:550,wert_kalkulation:46500,wert_gehalt:null}],[]);
  assert.deepEqual([ohne.selbstkosten,ohne.gewinn,ohne.prognoseGewinn],[null,null,null],'ohne Bewertung keine Selbstkosten');
  const team=K.bewertung([{id:'s1',stichtag:'2026-11-01'}],[...h,{stand_id:'s1',person_id:null,person_name:null,stunden:40}],sa,e,80);
  assert.deepEqual([team.staende[0].personalkosten,team.staende[0].selbstkosten,team.staende[0].wertKalkulation],[null,null,49700]);
  assert.equal(team.personen.find(p=>p.schluessel==='team').personalkosten,null);
  const ohneFaktor=K.bewertung([{id:'s1',stichtag:'2026-11-01'}],h,sa,{...e,gemeinkostenfaktor:null},80);
  assert.deepEqual([ohneFaktor.staende[0].personalkosten,ohneFaktor.staende[0].selbstkosten,ohneFaktor.faktor],[21780,null,null]);
});

test('Lage auf einen Blick: im Budget, leicht oder deutlich über Budget, offen (Gari, 25.11.2026)',()=>{
  const k=(ls,stunden,status='beauftragt',honorar=100000)=>K.kennzahlen({honorar_netto:honorar,nebenkosten_prozent:5,kalkulationssatz:85,status},
    [{stichtag:'2026-11-25',leistungsstand:ls,stunden,wert_kalkulation:stunden*85}],[]);
  const gut=K.lage(k(50,500));
  assert.deepEqual([gut.stufe,gut.ergebnis,gut.restBudget,gut.restNoetig],['gut',15000,676.47,500]);
  const leicht=K.lage(k(50,600));
  assert.deepEqual([leicht.stufe,leicht.ergebnis,leicht.anteil,leicht.restBudget,leicht.restNoetig],['achtung',-2000,-0.02,576.47,600]);
  assert.equal(K.lage(k(50,647.0588235294118)).stufe,'achtung','genau 10 % unter der Kalkulation: noch leicht');
  assert.equal(K.lage(k(40,550)).stufe,'kritisch');
  assert.equal(K.LAGE_GRENZE,-0.1);
  assert.deepEqual(K.lage(k(null,500)),{stufe:'offen',grund:'leistungsstand'});
  assert.deepEqual(K.lage(K.kennzahlen({honorar_netto:100000,kalkulationssatz:85,status:'beauftragt'},[],[])),{stufe:'offen',grund:'stand'});
  assert.deepEqual(K.lage(k(50,500,'beauftragt',0)),{stufe:'offen',grund:'honorar'});
  // Abgeschlossen zählt das Ergebnis, auch ohne geschätzten Leistungsstand.
  const fertig=K.lage(k(null,400,'abgeschlossen',50000));
  assert.deepEqual([fertig.stufe,fertig.ergebnis],['gut',16000]);
});

test('Migration Annahmen: Wochenstunden, Vollzeit, Faktor ohne Wert im Repo, Summen mit den Jahresstunden der Person; nichts entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_annahmen\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop)\b/i,'nichts Destruktives');
  assert.match(sql,/alter table public\.office_controlling_saetze\n  add column wochenstunden numeric\(4,1\)\n/);
  assert.match(sql,/add column vollzeit_wochenstunden numeric\(4,1\) not null default 40\n/);
  assert.match(sql,/add column gemeinkostenfaktor numeric\(4,2\)\n    check/,'der Faktor ohne Standardwert');
  assert.match(sql,/add column annahmen_bestaetigt date;/);
  assert.match(sql,/\/ \(e\.jahresstunden \* coalesce\(sa\.wochenstunden, e\.vollzeit_wochenstunden\) \/ e\.vollzeit_wochenstunden\)/);
  assert.match(sql,/create or replace function public\.office_controlling_summen\(p_project uuid\)\nreturns table \(stand_id uuid, paket_id uuid, stichtag date, leistungsstand numeric,\n               stunden numeric, wert_kalkulation numeric, wert_gehalt numeric\)/,'gleiche Signatur');
  assert.match(sql,/case when \(select admin from zugang\) and l\.gehalt_vollstaendig then round\(coalesce\(l\.wert_g, 0\), 2\) end/);
  const abnahme=read('tests/sql/office-controlling-acceptance.sql');
  assert.match(abnahme,/A_teilzeit=2; A_s1_teilzeit=774\.40; A_faktor=1; faktor_grenze=verweigert; B_faktor=0; /);
});

test('Kalender am Sitz des Büros: Ostern, 14 Feiertage in Augsburg, Werktage; Jahresstunden aus Urlaub, Krankheit und Projektanteil',()=>{
  assert.deepEqual([2024,2025,2026,2027].map(j=>K.ostern(j).toISOString().slice(0,10)),['2024-03-31','2025-04-20','2026-04-05','2027-03-28']);
  const f=K.feiertage(2026);
  assert.equal(f.length,14,'Augsburg: mit Mariä Himmelfahrt und dem Friedensfest');
  assert.deepEqual(f.filter(x=>x.werktag).map(x=>x.datum),['2026-01-01','2026-01-06','2026-04-03','2026-04-06','2026-05-01','2026-05-14','2026-05-25','2026-06-04','2026-12-25']);
  assert.deepEqual(f.filter(x=>!x.werktag).map(x=>x.name),['Augsburger Friedensfest','Mariä Himmelfahrt','Tag der Deutschen Einheit','Allerheiligen','2. Weihnachtstag']);
  assert.deepEqual([2025,2026,2027].map(j=>K.feiertage(j).filter(x=>x.werktag).length),[13,9,8],'je nach Jahr fallen mehr oder weniger auf das Wochenende');
  assert.deepEqual([2026,2027,2028].map(K.werktage),[261,261,260]);
  const r=K.jahresstundenAusKalender({jahr:2026,urlaubstage:30,krankheitstage:15,weitereTage:3,wochenstunden:40});
  assert.deepEqual([r.arbeitstage,r.tage,r.stundenJeTag,r.projektanteil,r.jahresstunden],[252,204,8,100,1632]);
  assert.equal(K.jahresstundenAusKalender({jahr:2026,urlaubstage:30,krankheitstage:15,weitereTage:3,projektanteil:90}).jahresstunden,1469);
  assert.equal(K.jahresstundenAusKalender({jahr:2026,urlaubstage:30,wochenstunden:38.5}).jahresstunden,1709,'222 Tage × 7,7 h');
});

test('Migration Jahresstunden: vier Angaben der Herleitung, leer und begrenzt; nichts entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_jahresstunden\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop|default)\b/i,'nichts Destruktives, keine Standardwerte');
  for(const [spalte,grenze] of [['urlaubstage','urlaubstage <= 60'],['krankheitstage','krankheitstage <= 100'],['weitere_tage','weitere_tage <= 100'],['projektanteil_prozent','projektanteil_prozent <= 100']])
    assert.ok(sql.includes('add column '+spalte+' ')&&sql.includes(grenze),spalte);
  assert.match(read('tests/sql/office-controlling-acceptance.sql'),/A_kalender=1; kalender_grenze=verweigert; B_kalender=0; /);
});

test('Farben der Lage (Gari, 25.11.2026): Füllungen grün, orange, rot aus den Tokens; alle Seiten laden dieselbe Token-Datei',()=>{
  const tokens=read('shared/minds-design-tokens.css'),css=read('controlling.css');
  for(const [name,wert] of [['success','#2f9a63'],['attention','#d4690f'],['error','#a8323f']]){
    assert.match(tokens,new RegExp('--m-'+name+'-fill:'+wert+';'),name);
  }
  assert.match(css,/\.ct-meter-spur\.gut \.ct-meter-fuellung\{background:var\(--m-success-fill\)\}/);
  assert.match(css,/\.ct-meter-spur\.achtung \.ct-meter-fuellung\{background:var\(--m-attention-fill\)\}/);
  assert.match(css,/\.ct-balken\.lage-kritisch \.ct-fuellung\{background:var\(--m-error-fill\)\}/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g,''),/#[0-9a-f]{3,6}\b/i,'keine Farbwerte im Controlling, nur Tokens');
  for(const f of ['index.html','app/index.html','app/live/index.html','terminplan.html','terminplan-hilfe.html','kostenberechnung.html','kostenberechnung-hilfe.html',
    'projektdokumente.html','produktbibliothek.html','herstellerkatalog.html','controlling.html','projektstart.html','oauth-consent.html'])
    assert.match(read(f),/minds-design-tokens\.css\?v=9"/,f);
});

test('PDF über den Druckdialog: Zahlungen, Bericht und Übersicht; Vertrauliches nur mit vollem Zugang und auf Wunsch',()=>{
  const js=read('controlling.js'),css=read('controlling.css');
  assert.match(css,/\.ct-druck\{display:none\}\n@media print\{/);
  assert.match(css,/html\.ct-drucken body>\*:not\(\.ct-druck\)\{display:none!important\}/);
  assert.match(js,/window\.addEventListener\('afterprint',\(\)=>\{document\.title=alt;seite\.remove\(\);document\.documentElement\.classList\.remove\('ct-drucken'\);d\.innerHTML=''\},\{once:true\}\);\n  window\.print\(\);/);
  assert.match(js,/const vertraulich=voll&&teile\.vertraulich,/,'der Bericht nimmt Vertrauliches nur mit vollem Zugang');
  assert.match(js,/\(voll\?'<label class="pb-check"><input type="checkbox" name="vertraulich">/);
  assert.match(js,/if\(!voll\)\{drucken\(name,druckUebersicht\(false\),true\);return\}/);
  assert.match(js,/\.replace\(\/\[\\\\\/:\*\?"<>\|\]\+\/g,'-'\)/,'Dateiname ohne Zeichen, die Dateisysteme ablehnen');
});

test('Urlaub je Person (Gari, 25.11.2026): eigene Jahresstunden, nur gegenüber dem Urlaub des Büros; anteiliger Urlaub ändert nichts',()=>{
  const e={arbeitgeberanteil_prozent:21,jahresstunden:1600,vollzeit_wochenstunden:40,urlaubstage:30};
  assert.equal(K.jahresstundenPerson(40,e,{urlaubstage:25}),1640,'5 Tage weniger Urlaub = 40 h mehr');
  assert.equal(K.jahresstundenPerson(40,e,{urlaubstage:32}),1584);
  assert.equal(K.jahresstundenPerson(16,e,{urlaubstage:12,arbeitstage_woche:2}),640,'Teilzeit an 2 Tagen mit anteiligen 12 Tagen: wie bisher');
  assert.equal(K.jahresstundenPerson(20,e,{urlaubstage:25}),820,'20 h an 5 Tagen, 5 Tage weniger: 20 h mehr');
  assert.equal(K.jahresstundenPerson(40,{...e,urlaubstage:null},{urlaubstage:25}),1600,'ohne Urlaub des Büros keine Korrektur');
  assert.equal(K.jahresstundenPerson(40,{...e,projektanteil_prozent:90},{urlaubstage:25}),1636,'der Projektanteil gilt auch für die gewonnenen Tage');
  assert.equal(K.gehaltSatz(4100,e,40,{urlaubstage:25}),36.3,'4.100 € bei 1.640 h wie 4.000 € bei 1.600 h');
  // Wie A_s1_urlaub in der Abnahme: 20 von 40 h, 20 eigene Urlaubstage, Büro 30 Tage, 90 % Projektanteil, 1.650 Jahresstunden:
  // 825 h + (30 × 4 − 20 × 4) × 0,9 = 861 h; 11 h × 58.080 € ÷ 861 h = 742,02 €.
  const e2={arbeitgeberanteil_prozent:21,jahresstunden:1650,vollzeit_wochenstunden:40,urlaubstage:30,projektanteil_prozent:90};
  const b=K.bewertung([{id:'s1',stichtag:'2026-11-01'}],[{stand_id:'s1',person_id:'a',stunden:11}],
    [{person_id:'a',gueltig_ab:'2026-01-01',kalkulationssatz:100,monatsgehalt:4000,wochenstunden:20,urlaubstage:20,arbeitstage_woche:5}],e2,85);
  assert.equal(b.staende[0].personalkosten,742.02);
});

test('Migration Urlaub: zwei leere Spalten an den Sätzen, Summen mit der Korrektur, gleiche Signatur; nichts entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_urlaub\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table\s+\S+\s+drop|default)\b/i,'nichts Destruktives, keine Standardwerte');
  assert.match(sql,/add column urlaubstage numeric\(4,1\)\n    check \(urlaubstage is null or \(urlaubstage >= 0 and urlaubstage <= 60\)\)/);
  assert.match(sql,/add column arbeitstage_woche numeric\(2,1\)/);
  assert.match(sql,/case when sa\.urlaubstage is not null and e\.urlaubstage is not null/);
  assert.match(sql,/- sa\.urlaubstage \* coalesce\(sa\.wochenstunden, e\.vollzeit_wochenstunden\) \/ coalesce\(sa\.arbeitstage_woche, 5\)\)/);
  assert.match(sql,/returns table \(stand_id uuid, paket_id uuid, stichtag date, leistungsstand numeric,\n               stunden numeric, wert_kalkulation numeric, wert_gehalt numeric\)/);
  assert.match(read('tests/sql/office-controlling-acceptance.sql'),/A_urlaub=2; A_s1_urlaub=742\.02; /);
});

test('Gewinn als Stufe für das Team (Gari, 26.11.2026): über +5 % des Honorars im Plus, unter −5 % im Minus, dazwischen knapp',()=>{
  assert.equal(K.GEWINN_GRENZE,0.05);
  assert.deepEqual([5001,5000,0,-5000,-5001].map(g=>K.gewinnStufe(g,100000)),['plus','knapp','knapp','knapp','minus'],'die Grenzen zählen zu knapp');
  assert.deepEqual([K.gewinnStufe(null,100000),K.gewinnStufe('',100000),K.gewinnStufe(1000,0),K.gewinnStufe(1000,null)],[null,null,null,null],'ohne Gewinn oder Honorar keine Stufe');
  // Derselbe Fall wie in der Abnahme der Datenbank (B_stufe, B_knapp, B_minus): A 30 h in Teilzeit mit eigenem Urlaub,
  // B 25 h mit 2.000, 4.000 oder 6.000 € Gehalt; Leistungsstand 60 %, Honorar 10.000 €.
  const st=[{id:'s1',stichtag:'2026-11-01',leistungsstand:20},{id:'s2',stichtag:'2026-11-20',leistungsstand:50},{id:'s3',stichtag:'2026-11-25',leistungsstand:60}];
  const h=[{stand_id:'s1',person_id:'a',stunden:11},{stand_id:'s2',person_id:'a',stunden:30},{stand_id:'s2',person_id:'b',stunden:20},{stand_id:'s3',person_id:'b',stunden:25}];
  const e={arbeitgeberanteil_prozent:21,jahresstunden:1650,vollzeit_wochenstunden:40,gemeinkostenfaktor:2.5,urlaubstage:30,projektanteil_prozent:90};
  const a={person_id:'a',monatsgehalt:4000,wochenstunden:20,urlaubstage:20,arbeitstage_woche:5};
  const paket={honorar_netto:10000,nebenkosten_prozent:5,kalkulationssatz:85,status:'beauftragt'};
  const fall=gehaltB=>{
    const sa=[{...a,gueltig_ab:'2026-01-01',kalkulationssatz:100},{...a,gueltig_ab:'2026-11-15',kalkulationssatz:120}];
    if(gehaltB)sa.push({person_id:'b',gueltig_ab:'2026-01-01',kalkulationssatz:85,monatsgehalt:gehaltB});
    const k=K.kennzahlen(paket,st.map(s=>({stichtag:s.stichtag,leistungsstand:s.leistungsstand,stunden:0,wert_kalkulation:0})),[],K.bewertung(st,h,sa,e,85));
    return [k.prognoseGewinn,K.gewinnStufe(k.prognoseGewinn,paket.honorar_netto)];
  };
  assert.deepEqual([fall(null),fall(2000),fall(4000),fall(6000)],[[null,null],[1516.2,'plus'],[1.05,'knapp'],[-1514.1,'minus']]);
});

test('Migration Gewinn-Stufen: nur Stufe und vorläufig, gelesen über das Projekt, dieselben Grenzen; nichts entfernt',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_gewinn_stufen\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from|alter\s+table)\b/i,'nichts Destruktives, keine Tabelle geändert');
  assert.match(sql,/create or replace function public\.office_controlling_gewinn_stufen\(p_project uuid\)\nreturns table \(paket_id uuid, stufe text, vorlaeufig boolean\)\nlanguage sql stable security definer set search_path = '' as \$\$/,'keine Beträge in der Antwort');
  assert.match(sql,/select \(select private\.office_controlling_lesen\(p_project\)\) as lesen/);
  assert.equal((ohne.match(/and \(select lesen from zugang\)/g)||[]).length,2,'Stände und Pakete nur mit Zugang');
  assert.match(sql,/when g\.betrag > 0\.05 \* g\.honorar then 'plus'\n              when g\.betrag < -0\.05 \* g\.honorar then 'minus'\n              else 'knapp' end/);
  assert.match(sql,/coalesce\(l\.wert_g, 0\) \* a\.faktor \/ \(1 \+ a\.ag \/ 100\) \* 100\n                     \/ \(case when k\.status = 'abgeschlossen' then 100 else l\.leistungsstand end\)/);
  assert.match(sql,/revoke all on function public\.office_controlling_gewinn_stufen\(uuid\) from public, anon;\ngrant execute on function public\.office_controlling_gewinn_stufen\(uuid\) to authenticated;/);
  assert.match(read('controlling.js'),/if\(!voll&&projektIds\.length\)\{\n    const gs=await Promise\.all\(projektIds\.map\(id=>sb\.rpc\('office_controlling_gewinn_stufen',\{p_project:id\}\)\)\);/,'die Seite fragt die Stufe nur ohne vollen Zugang ab');
  assert.match(read('tests/sql/office-controlling-acceptance.sql'),/B_stufe_ohne_gehalt=null; B_stufen=1; B_stufe=plus\/false; B_knapp=knapp\/true; B_minus=minus; C_stufen=0; anon_stufen=verweigert; /);
});

test('Migration Sonstiges: vier neue Spalten mit Vorgabe, Gesamtsumme nie negativ; nichts entfernt (22.12.2026)',()=>{
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_controlling_sonstiges\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]),ohne=sql.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from)\b/i,'nichts Destruktives');
  for(const f of ['vor','nach']){
    assert.match(ohne,new RegExp('add column sonstiges_'+f+'_mwst numeric\\(12,2\\) not null default 0'));
    assert.match(ohne,new RegExp('add column sonstiges_'+f+'_mwst_text text'));
  }
  assert.match(ohne,/netto \+ sonstiges_vor_mwst \+ mwst \+ sonstiges_nach_mwst >= 0/);
});
