// Der Assistent liest das Projektwissen (Gari, 26.11.2026). Seit dem gemeinsamen Motor (28.11.2026) laufen Chat und Threads
// über isabella-chat; die beiden Werkzeuge des alten Assistenten (office-assistant) sind mit ihm am 08.12.2026 entfernt.
// Die Projektsuche des Motors sagt, was Seiten und Entscheidungen sind.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Der Motor findet das Projektwissen über search_work (Seiten und Entscheidungen mit Status)',()=>{
  // Der Hauptchat ist Windows Motor (byte-gleich, siehe romy-engine-parity): seine Projektsuche liest die Projektakte
  // mit Titel, Text und Status, also auch die Seiten und Entscheidungen des Projektwissens. Ändert Window das, fällt es hier auf.
  const chat=read('supabase/functions/isabella-chat/index.ts');
  assert.match(chat,/sb\.from\("minds_work_memory"\)\.select\("id,memory_type,title,body,status,[^"]*"\)\.eq\("project_id",project\.id\)\.in\("status",\["proposed","confirmed","resolved"\]\)/);
  assert.match(chat,/query,files,tasks,memory,claims/);
});
