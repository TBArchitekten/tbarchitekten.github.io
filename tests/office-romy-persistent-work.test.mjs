import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
// Die Missionen des alten Assistenten (office-assistant und sein Läufer office-romy-mission-runner) sind am 08.12.2026
// entfernt. Ihr Zeitplan in der Datenbank ist seit dem 07.11.2026 pausiert; die Tabellen bleiben.

test('Missionen: Zeitplan pausiert, Tabellen für die Person nur lesbar, kein Läufer mehr im Repository',()=>{
 const paused=read('supabase/migrations/20261107062251_office_romy_missions_paused.sql');
 assert.match(paused,/cron\.alter_job\(job_id := \(select jobid from cron\.job where jobname='office-romy-mission-runner'\), active := false\)/);
 const sql=read('supabase/migrations/20261105121203_office_romy_persistent_work_v1.sql');
 assert.match(sql,/enable row level security/g);
 assert.match(sql,/grant select on public\.office_romy_missions to authenticated/);
 assert.doesNotMatch(sql,/grant (insert|update|delete) on public\.office_romy_missions to authenticated/);
 const retired=read('supabase/retired-functions.txt');
 for(const f of ['office-assistant','office-romy-mission-runner'])assert.match(retired,new RegExp('^'+f+'$','m'));
});
