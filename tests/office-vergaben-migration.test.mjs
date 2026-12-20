// Migration office_vergaben (19.12.2026): nur Neues (zwei Tabellen, Funktionen, Trigger), RLS wie der Kostenvergleich,
// Ereignisse im Bereich «kosten» lesbar im Verlauf. Das Verhalten in der Datenbank prüft tests/sql/office-vergaben-acceptance.sql
// (in CI nach den Migrationen); hier der Text der Migration und wie der Verlauf die Ereignisse zeigt. Ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {formatEreignis} from '../supabase/functions/_shared/office-tools.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const files=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/_office_vergaben\.sql$/.test(f));

test('eine Migration, nur Neues: zwei Tabellen mit RLS, keine Änderung an Bestehendem', ()=>{
  assert.deepEqual(files,['20261219103000_office_vergaben.sql']);
  const m=read('supabase/migrations/'+files[0]);
  const ohneKommentar=m.replace(/--.*$/gm,'');
  assert.doesNotMatch(ohneKommentar,/\b(drop|truncate|delete\s+from|alter\s+table\s+public\.(?!office_vergaben\b|office_vergabe_versions\b))/i,'nichts Bestehendes ändern oder löschen');
  assert.doesNotMatch(ohneKommentar,/alter\s+table[^;]*\b(drop|rename)\b/i);
  assert.match(m,/create table public\.office_vergaben \(/);
  assert.match(m,/create table public\.office_vergabe_versions \(/);
  assert.match(m,/alter table public\.office_vergaben enable row level security;/);
  assert.match(m,/alter table public\.office_vergabe_versions enable row level security;/);
  assert.match(m,/revoke all on public\.office_vergaben, public\.office_vergabe_versions from public, anon, authenticated;/);
  assert.match(m,/grant select, insert on public\.office_vergabe_versions to authenticated;/,'Stände werden nie geändert');
  // Rechte wie der Kostenvergleich: lesen das Office, anlegen Team und Projektleitung, fortschreiben Ersteller, Leitung, Team.
  assert.match(m,/create policy office_vergaben_select on public\.office_vergaben\n  for select to authenticated using \(\(select private\.office_is_member\(\)\)\);/);
  assert.match(m,/with check \(owner_id = \(select auth\.uid\(\)\)\n\s+and \(select private\.office_is_member\(\)\)\n\s+and \(\(select private\.office_leads_project\(project_id\)\) or \(select private\.office_in_project_team\(project_id\)\)\)\);/);
  assert.match(m,/using \(\(select private\.office_can_read_kosten\(owner_id, project_id\)\)\)\n\s+with check \(\(select private\.office_can_read_kosten\(owner_id, project_id\)\)\);/);
  assert.match(m,/for delete to authenticated using \(\(select private\.office_can_edit_plan\(owner_id, project_id\)\)\);/);
  // Revision, Zeitstempel, unveränderliches Projekt; Größe begrenzt.
  for(const t of ['office_vergaben_identity','office_vergaben_revision','office_vergaben_touch'])assert.match(m,new RegExp('create trigger '+t+' before update on public\\.office_vergaben'));
  assert.match(m,/pg_column_size\(state\) <= 5000000/);
  // Funktionen: leerer Suchpfad, Ereignisse halten das Speichern nie auf.
  assert.equal((m.match(/set search_path = ''/g)||[]).length,3);
  assert.match(m,/exception when others then\n\s+raise warning 'office_ereignis_vergabe: %', sqlerrm;/);
  assert.match(m,/perform private\.office_ereignis\(new\.project_id, 'kosten', 'neu', v_titel, '\{\}'::jsonb, 'person', new\.id::text\);/);
  assert.match(m,/perform private\.office_ereignis\(new\.project_id, 'kosten', 'geaendert', v_titel, d, 'person', new\.id::text\);/);
});

test('die Abnahme in SQL läuft in CI nach dem Kostenvergleich', ()=>{
  const ci=read('.github/workflows/verify.yml');
  assert.match(ci,/- 'tests\/sql\/office-vergaben-\*\.sql'/);
  const i=ci.indexOf('< tests/sql/office-kostenvergleich-acceptance.sql'),j=ci.indexOf('< tests/sql/office-vergaben-acceptance.sql');
  assert.ok(i>0&&j>i);
  const sql=read('tests/sql/office-vergaben-acceptance.sql');
  assert.match(sql,/^begin;$/m);assert.match(sql,/^rollback;$/m);
  assert.doesNotMatch(sql,/@(?!example\.invalid)[a-z0-9-]+\.[a-z]/i,'nur erfundene Adressen');
});

// Seit dem 20.12.2026 schreiben die Vergaben im eigenen Bereich «vergabe» (Migration office_vergabe_reiter_und_verlauf);
// ältere Ereignisse stehen unter «kosten». Beide liest der Verlauf gleich.
test('der Verlauf zeigt die Ereignisse einer Vergabe lesbar', ()=>{
 for(const bereich of ['vergabe','kosten']){
  const e=(details,art='geaendert')=>formatEreignis({bereich,art,titel:'Vergabe Fenster und Außentüren',details,quelle:'person',wer:'u1',anzahl:1,
    updated_at:'2027-08-31T08:00:00Z'},{projects:{},people:{u1:'Test Person'},me:'u2'});
  const angebote={angebote:{name:'Vergabe Fenster und Außentüren: Angebote',alt:{menge:0},neu:{menge:4}}};
  const vorschlag={vorschlag:{name:'Vergabe Fenster und Außentüren: Vorschlag',alt:null,neu:{status:'Muster-Bieter C'}}};
  const anders={vorschlag:{name:'Vergabe Fenster und Außentüren: Vorschlag',alt:{status:'Muster-Bieter C'},neu:{status:'Muster-Bieter A'}}};
  const positionen={positionen:{name:'Vergabe Fenster und Außentüren: Positionen',alt:{menge:22},neu:{menge:23}}};
  const text=x=>JSON.stringify(x);
  assert.match(text(e(angebote)),/«Vergabe Fenster und Außentüren: Angebote»: Menge 0 → 4/);
  assert.match(text(e(vorschlag)),/«Vergabe Fenster und Außentüren: Vorschlag» neu \(Stand Muster-Bieter C\)/);
  assert.match(text(e(anders)),/«Vergabe Fenster und Außentüren: Vorschlag»: Stand Muster-Bieter C → Muster-Bieter A/);
  assert.match(text(e(positionen)),/«Vergabe Fenster und Außentüren: Positionen»: Menge 22 → 23/);
  assert.match(text(e({...angebote,...vorschlag})),/Angebote»: Menge 0 → 4; «Vergabe Fenster und Außentüren: Vorschlag» neu/);
  assert.match(text(e({},'neu')),/Vergabe Fenster und Außentüren/);
  assert.match(text(e(angebote)),bereich==='vergabe'?/ · Vergabe · Test Person: /:/ · Kostenberechnung · Test Person: /);
 }
});
