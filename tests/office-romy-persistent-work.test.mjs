import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
// Die Missionen des alten Assistenten (office-assistant und sein Läufer office-romy-mission-runner) sind am 08.12.2026
// entfernt. Ihr Zeitplan war seit dem 07.11.2026 pausiert und ist seit dem 08.12.2026 gelöscht (Gari: «Te doy el ok»);
// die Tabellen bleiben.

test('Missionen: Zeitplan erst pausiert, dann gelöscht; Tabellen für die Person nur lesbar; kein Läufer mehr',()=>{
 const paused=read('supabase/migrations/20261107062251_office_romy_missions_paused.sql');
 assert.match(paused,/cron\.alter_job\(job_id := \(select jobid from cron\.job where jobname='office-romy-mission-runner'\), active := false\)/);
 // Nur genau dieser Eintrag wird gelöscht, nichts anderes (weder andere Zeitpläne noch Tabellen).
 const weg=read('supabase/migrations/20261208171045_office_romy_mission_runner_zeitplan_entfernt.sql');
 assert.match(weg,/^select cron\.unschedule\(jobid\) from cron\.job where jobname='office-romy-mission-runner';$/m);
 assert.doesNotMatch(weg,/\b(drop|delete|truncate|alter)\b/i);
 assert.equal((weg.match(/cron\.unschedule/g)||[]).length,1);
 const sql=read('supabase/migrations/20261105121203_office_romy_persistent_work_v1.sql');
 assert.match(sql,/enable row level security/g);
 assert.match(sql,/grant select on public\.office_romy_missions to authenticated/);
 assert.doesNotMatch(sql,/grant (insert|update|delete) on public\.office_romy_missions to authenticated/);
 const retired=read('supabase/retired-functions.txt');
 for(const f of ['office-assistant','office-romy-mission-runner'])assert.match(retired,new RegExp('^'+f+'$','m'));
});
