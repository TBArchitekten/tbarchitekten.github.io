// Projektwissen aus dem Gespräch und aus den Listen (Gari, 29.11.2026: «puedes hacer los puntos 1 y 2»).
// Punkt 1: der Assistent schlägt einen Beitrag ins Projektwissen als Karte vor; die App teilt ihn mit der Sitzung der
// Person. Punkt 2: was in der Entscheidungsliste entschieden ist, steht im Wissen als beschlossen, mit der Zeile, ohne
// zweite Bestätigung; der Connector und die Oberfläche zeigen es so.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createOfficeWissenTools} from '../supabase/functions/office-mcp/office-wissen.mjs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MIGRATION=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/_office_entscheidungsliste_ins_wissen\.sql$/.test(f));

test('Karte «Ins Projektwissen»: prüfen, anpassen, mit der Sitzung der Person teilen',()=>{
  const app=read('app/app.js');
  assert.match(app,/if\(p\.kind==='wissen_beitrag'\)return \['Ins Projektwissen',p\.project,p\.titel\]\.filter\(Boolean\)\.join\(' · '\);/);
  assert.match(app,/modal\('Beitrag prüfen',/);
  assert.match(app,/<label>Inhalt<textarea id="wissenInhalt" rows="9" maxlength="20000">/);
  assert.match(app,/Das ganze Projektteam liest es unter Work → Wissen; die KI arbeitet es in die Seiten ein\./);
  assert.match(app,/'Erst mit deiner Bestätigung geht der Beitrag ins Projektwissen\.'/);
  assert.match(app,/if\(p\.kind==='wissen_beitrag'\)return applyWissenProposal\(p\)/);
  assert.match(app,/sb\.rpc\('office_wissen_beitrag_teilen',\{p_project:p\.project_id,p_titel:String\(p\.titel\|\|''\)\.trim\(\)\.slice\(0,200\),\n    p_inhalt:String\(p\.inhalt\|\|''\)\.trim\(\)\.slice\(0,20000\),p_art:'chat',p_quelle:String\(p\.quelle\|\|'Gespräch mit der KI'\)\.slice\(0,300\),p_seite:p\.seite\|\|null\}\);/);
  assert.match(app,/'Ins Projektwissen schreibt nur das Projektteam\.'/);
  // Keine Annahme über die Person, die gefragt wird.
  assert.doesNotMatch(app,/legt sie ihr vor|legt ihr die Anfrage vor/);
});

test('Migration: Auslöser, eine Entscheidung je Zeile, nichts ersetzt sie im Wissen; Abnahme in CI',()=>{
  assert.equal(MIGRATION.length,1);
  const sql=read('supabase/migrations/'+MIGRATION[0]);
  assert.match(sql,/create unique index office_wissen_entscheidung_zeile on public\.minds_work_memory \(\(metadata->>'zeile_id'\)\)\n  where memory_type = 'decision' and metadata \? 'zeile_id';/);
  assert.match(sql,/create trigger office_entscheidungsliste_ins_wissen after insert or update or delete on public\.office_projektdokument_zeilen/);
  assert.match(sql,/where d\.id = new\.dokument_id and d\.art = 'entscheidungsliste';/);
  assert.match(sql,/-- Das Projektwissen hält nie das Speichern der Liste auf\./);
  assert.match(sql,/raise exception 'Diese Entscheidung steht in der % und wird nur dort geändert\.'/);
  assert.match(sql,/and m\.memory_type = 'decision' and m\.status in \('proposed', 'confirmed'\) and not \(m\.metadata \? 'zeile_id'\)/);
  assert.match(sql,/revoke all on function private\.office_entscheidungsliste_ins_wissen\(\) from public, anon, authenticated;/);
  assert.doesNotMatch(sql,/\bdrop\b|\btruncate\b|delete from/i);
  const ci=read('.github/workflows/verify.yml');
  assert.match(ci,/< tests\/sql\/office-entscheidungsliste-wissen-acceptance\.sql/);
  const abnahme=read('tests/sql/office-entscheidungsliste-wissen-acceptance.sql');
  assert.match(abnahme,/entschieden=confirmed\|Bodenbelag Flure\|Entscheidungsliste E-01\|E-01\|ja\|ja\|2026-12-03/);
  assert.match(abnahme,/ersetzen=nein; bestaetigen=confirmed\|confirmed; /);
  assert.match(abnahme,/vertagt=superseded\|vertagt; wieder=gleich\|confirmed\|0; klaerung=0; /);
  assert.match(abnahme,/rollback;\s*$/);
});

test('Oberfläche: aus der Liste mit Entscheider und Link zur Zeile; Work öffnet die Liste dort',()=>{
  const wissen=read('app/office-wissen.js'),work=read('app/work.js'),pd=read('projektdokumente.js'),index=read('app/index.html');
  assert.match(wissen,/const ausListe=x=>!!x\?\.metadata\?\.zeile_id;/);
  assert.match(wissen,/data-work-open-tool="listen" data-work-tool-liste="entscheidungsliste"'\+\n    ' data-work-tool-zeile="'/);
  assert.match(wissen,/Aus der Entscheidungsliste: '\+zurZeile\(x\)\+'\. Geändert wird sie dort\./);
  assert.match(wissen,/Was in der Entscheidungsliste entschieden ist, steht hier von selbst als beschlossen\./);
  // Seit dem 07.12.2026 auch ohne Zeile («Braucht Sie» → «In der Liste ansehen»): die Liste allein.
  assert.match(work,/else if\(listenZiel&&\/\^\[a-z\]\{3,30\}\$\/\.test\(listenZiel\.liste\)\)\{p\.liste=listenZiel\.liste;if\(\/\^\[0-9a-f-\]\{36\}\$\/i\.test\(listenZiel\.zeile\|\|''\)\)p\.zeile=listenZiel\.zeile\}/);
  assert.match(pd,/const ziel=zid&&\(zeilen\[liste\]\|\|\[\]\)\.find\(z=>z\.id===zid\);/);
  assert.match(pd,/scrollIntoView\(\{block:'center'\}\)/);
  assert.match(index,/<script src="\.\/office-wissen\.js\?v=office10"><\/script>/);
  assert.match(index,/<script src="\.\/work\.js\?v=office106"><\/script>/);
  assert.match(read('projektdokumente.html'),/projektdokumente\.js\?v=office46/);
});

test('Connector: Entscheidungen aus der Liste sind beschlossen, mit Herkunft, und werden nicht ersetzt',async()=>{
  const ts=read('supabase/functions/office-mcp/index.ts');
  assert.match(ts,/Decisions are made in the Entscheidungsliste\. What is «entschieden» there is in the decisions as beschlossen by itself/);
  assert.match(ts,/never record them again and never replace them; they change only in the list\./);
  const rows={minds_work_memory:[
    {id:'e1',project_id:'p1',memory_type:'decision',status:'confirmed',title:'Bodenbelag Treppenhaus',occurred_at:'2026-12-03T12:00:00Z',created_at:'2026-12-03T13:00:00Z',
      metadata:{zeile_id:'z1',quelle:'Entscheidungsliste E-03'}},
    {id:'e2',project_id:'p1',memory_type:'decision',status:'confirmed',title:'Keine Teppiche',occurred_at:'2026-11-20T12:00:00Z',created_at:'2026-11-20T12:00:00Z',metadata:{}}]};
  const chain=(table)=>{let r=[...(rows[table]||[])];const q={select:()=>q,eq:(k,v)=>{r=r.filter(x=>k.includes('->>')?true:x[k]===v);return q},
    in:(k,vs)=>{r=r.filter(x=>vs.includes(x[k]));return q},is:()=>q,order:()=>q,limit:()=>q,or:()=>q,maybeSingle:()=>{const one=r[0]||null;return Promise.resolve({data:one,error:null})},
    then:(res)=>res({data:r,error:null})};return q};
  const sb={from:chain,rpc:async()=>({data:null,error:null})};
  const tools=createOfficeWissenTools({sb,userId:'u1',scope:async()=>({id:'p1',name:'Testhaus',number:'0001'})});
  const u=await tools.uebersicht({project:'0001'});
  assert.deepEqual(u.entscheidungen.beschlossen.map(x=>[x.titel,x.aus,x.nur_in_der_liste_aendern]),
    [['Bodenbelag Treppenhaus','Entscheidungsliste E-03',true],['Keine Teppiche',undefined,undefined]]);
});
