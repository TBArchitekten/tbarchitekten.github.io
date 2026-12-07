// Kosten (07.12.2026, Gari: «Página «Kosten» en vez de «KI-Nutzung» … Supabase, OpenAI y Apple Developer (99 $/año,
// renovación el 26.10.2027)»): feste Posten (nur Administratoren) und OpenAI je Monat, darunter OpenAI im Detail.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const require=createRequire(import.meta.url);
const U=require('../office-uebersicht.js');
const namen=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_kosten_posten\.sql$/.test(f));
const DATEN={heute:'2026-12-07',stand:'2026-12-07T11:00:00Z',monat_beginn:'2026-12-01',zeilen:[],projekte:[]};
const POSTEN=[
  {id:'a1',anbieter:'Supabase',bezeichnung:'Plan Pro',betrag_usd:'25.00',rhythmus:'monat',naechste_zahlung:null,notiz:'',aktiv:true},
  {id:'a2',anbieter:'Supabase',bezeichnung:'Rechenleistung',betrag_usd:10,rhythmus:'monat',naechste_zahlung:'2026-12-08',notiz:'',aktiv:true},
  {id:'a3',anbieter:'Apple',bezeichnung:'Apple Developer Program',betrag_usd:99,rhythmus:'jahr',naechste_zahlung:'2027-10-26',notiz:'Verlängerung jährlich.',aktiv:true},
  {id:'a4',anbieter:'Alt',bezeichnung:'fällt weg',betrag_usd:500,rhythmus:'monat',naechste_zahlung:null,notiz:'',aktiv:false}
];

test('Migration: eine Tabelle nur für Administratoren, mit RLS, ohne Löschen; vorbelegt mit Supabase und Apple',()=>{
  assert.equal(namen.length,1);
  const sql=read('supabase/migrations/'+namen[0]);
  assert.match(sql,/create table public\.office_kosten_posten \(/);
  assert.match(sql,/rhythmus text not null check \(rhythmus in \('monat', 'jahr'\)\)/);
  assert.match(sql,/alter table public\.office_kosten_posten enable row level security;/);
  for(const [name,art] of [['lesen','select'],['anlegen','insert'],['aendern','update']])
    assert.match(sql,new RegExp('create policy office_kosten_posten_'+name+' on public\\.office_kosten_posten\\n  for '+art+' to authenticated'),name);
  assert.equal((sql.match(/private\.office_is_admin\(\)/g)||[]).length,4,'jede Policy prüft die Administration');
  assert.match(sql,/revoke all on public\.office_kosten_posten from public, anon, authenticated;\ngrant select, insert, update on public\.office_kosten_posten to authenticated;/);
  assert.doesNotMatch(sql,/for delete|grant[^;]*delete|\bdrop\s|\btruncate\b|\bdelete\s+from\b/i);
  assert.match(sql,/new\.updated_by := \(select auth\.uid\(\)\);/);
  assert.match(sql,/\('Supabase', 'Plan Pro der Organisation[^']*', 25, 'monat', null,/);
  assert.match(sql,/\('Supabase', 'Rechenleistung: TBA Office und Projekt-Hub[^']*', 10, 'monat', null,/);
  assert.match(sql,/\('Apple', 'Apple Developer Program[^']*', 99, 'jahr', '2027-10-26',/);
});

test('Rechnen: ein Jahresposten zählt mit einem Zwölftel; Ausgeschaltetes zählt nicht; nächste Zahlungen nach Datum',()=>{
  const s=U.modell.zusammenfassen(DATEN);
  const k=U.modell.kostenRechnen(POSTEN,s);
  assert.equal(k.posten.length,3);
  assert.equal(k.festMonat,25+10+99/12);
  assert.equal(Math.round(k.jahr*100)/100,Math.round(((25+10)*12+99)*100)/100,'ohne OpenAI-Verbrauch');
  assert.deepEqual(k.naechste.map(p=>[p.id,p.tage]),[['a2',1],['a3',323]]);
  assert.equal(k.openai.quelle,'schaetzung');
  assert.equal(U.modell.faelligText({naechste_zahlung:'2026-12-07',tage:0}),'07.12.2026 · heute');
  assert.equal(U.modell.faelligText({naechste_zahlung:'2026-12-08',tage:1}),'08.12.2026 · morgen');
  assert.equal(U.modell.faelligText({naechste_zahlung:'2027-01-10',tage:34}),'10.01.2027 · in 34 Tagen');
  assert.equal(U.modell.faelligText({naechste_zahlung:'2027-10-26',tage:323}),'26.10.2027');
  assert.equal(U.modell.faelligText({naechste_zahlung:'2026-12-01',tage:-6}),'war am 01.12.2026');
  assert.equal(U.modell.faelligText({naechste_zahlung:null,tage:null}),'');
});

test('Seite: Kosten oben, Posten mit Ändern, OpenAI als eigene Zeile, Summe; fremder Text maskiert',()=>{
  const html=U.kostenHtml(DATEN,null,[...POSTEN,{id:'x"><img',anbieter:'<img src=x onerror=alert(1)>',bezeichnung:'',betrag_usd:1,rhythmus:'monat',aktiv:true}]);
  assert.match(html,/<h1>Kosten<\/h1>/);
  assert.match(html,/<p class="eyebrow">Diesen Monat · Hochrechnung<\/p>/);
  assert.match(html,/<p class="eyebrow">Nächste Zahlungen<\/p>/);
  assert.match(html,/Apple · Apple Developer Program<\/span><span class="zahl">99,00\s\$<\/span><small>26\.10\.2027<\/small>/);
  assert.match(html,/<tr data-kosten-posten="a3"><td>Apple<\/td><td>Apple Developer Program<small class="kosten-notiz">Verlängerung jährlich\.<\/small><\/td>/);
  assert.match(html,/99,00\s\$ <span class="muted">im Jahr<\/span><\/td><td class="zahl" data-label="je Monat">8,25\s\$<\/td>/);
  assert.match(html,/<td data-label="Nächste Zahlung">26\.10\.2027<\/td>/);
  assert.match(html,/data-kosten-aendern="a1">Ändern<\/button>/);
  assert.match(html,/<tr class="kosten-form-zeile" data-kosten-form-zeile="a1" hidden>/);
  assert.match(html,/<tr class="kosten-openai"><td>OpenAI<\/td><td>KI im Office und in Window \(ein Konto\)/);
  assert.match(html,/<tfoot><tr><th colspan="3">Summe im Monat<\/th>/);
  assert.match(html,/<summary>Posten hinzufügen<\/summary><form class="ki-form kosten-form" data-kosten-form="neu">/);
  assert.doesNotMatch(html,/fällt weg<\/td>|Alt<\/td>/,'ausgeschaltete Posten fehlen');
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;')&&!html.includes('<img src=x'));
  assert.ok(html.includes('data-kosten-posten="x&quot;&gt;&lt;img"'));
  assert.match(html,/<h2>OpenAI im Detail<\/h2>/);
  assert.match(html,/<p class="eyebrow">Guthaben bei OpenAI<\/p>/);
  // Ohne Tabelle (vor der Migration oder bei einem Fehler) sagt die Seite es; OpenAI bleibt.
  const ohne=U.kostenHtml(DATEN,null,null);
  assert.match(ohne,/Die festen Posten konnten gerade nicht gelesen werden\./);
  assert.doesNotMatch(ohne,/Posten hinzufügen/);
  assert.match(ohne,/<h2>OpenAI im Detail<\/h2>/);
});

test('Eingaben: Anbieter und Betrag nötig, Komma erlaubt, Datum geprüft, «fällt weg» blendet aus',()=>{
  const form=(w={})=>({anbieter:{value:'Supabase'},bezeichnung:{value:' Plan '},betrag:{value:'25,5'},rhythmus:{value:'jahr'},naechste:{value:''},notiz:{value:''},...w});
  assert.deepEqual(U.modell.postenWerte(form()),{zeile:{anbieter:'Supabase',bezeichnung:'Plan',betrag_usd:25.5,rhythmus:'jahr',naechste_zahlung:null,notiz:''}});
  assert.equal(U.modell.postenWerte(form({anbieter:{value:'  '}})).fehler,'Bitte den Anbieter eintragen.');
  assert.equal(U.modell.postenWerte(form({betrag:{value:'abc'}})).fehler,'Bitte den Betrag in US-Dollar eintragen.');
  assert.equal(U.modell.postenWerte(form({naechste:{value:'26.10.2027'}})).fehler,'Bitte das Datum der nächsten Zahlung prüfen.');
  assert.equal(U.modell.postenWerte(form({rhythmus:{value:'woche'},weg:{checked:true}})).zeile.aktiv,false);
  assert.equal(U.modell.postenWerte(form({rhythmus:{value:'woche'}})).zeile.rhythmus,'monat');
});

test('Menü und Seite heißen «Kosten»; die Tabelle wird direkt gelesen und geschrieben (die Datenbank prüft die Rolle)',()=>{
  const shell=read('app/shell.js'),js=read('office-uebersicht.js'),index=read('app/index.html');
  assert.match(shell,/data-office-verwaltung="kinutzung" data-office-admin hidden>Kosten<\/a>/);
  assert.match(shell,/data-screen="kinutzung" aria-label="Kosten">/);
  assert.match(js,/sb\.from\('office_kosten_posten'\)\.select\('id,anbieter,bezeichnung,betrag_usd,rhythmus,naechste_zahlung,notiz,reihenfolge,aktiv,updated_at'\)\n\s+\.eq\('aktiv',true\)/);
  assert.match(js,/id==='neu'\?await sb\.from\('office_kosten_posten'\)\.insert\(werte\.zeile\)\n\s+:await sb\.from\('office_kosten_posten'\)\.update\(werte\.zeile\)\.eq\('id',id\);/);
  assert.doesNotMatch(js,/office_kosten_posten'\)\.delete/);
  assert.match(index,/office-uebersicht\.js\?v=8/);
  assert.match(index,/office-verwaltung\.css\?v=4/);
});

test('Abnahme in der isolierten Datenbank: erwartetes Ergebnis und Schritt in CI',()=>{
  const ci=read('.github/workflows/verify.yml');
  assert.match(ci,/< tests\/sql\/office-kosten-posten-acceptance\.sql/);
  assert.match(ci,/- 'tests\/sql\/office-kosten-posten-\*\.sql'/);
  const abnahme=read('tests/sql/office-kosten-posten-acceptance.sql');
  assert.ok(abnahme.includes("erwartet constant text := 'vorbelegt=3|35.00|99.00|2027-10-26; admin_liest=3; admin_neu=ja|ja; admin_aendert=12.00|nein; mitglied_liest=0; mitglied_neu=42501; mitglied_aendert=0; loeschen=42501; anon=42501; '"));
  assert.match(abnahme,/rollback;\s*$/);
});
