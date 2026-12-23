// TBA Office · Zeitpläne der Datenbank (23.12.2026): Jeder, der eine Funktion aufruft, nennt seine Wartezeit, und jeder hat im Systemstatus
// einen Namen, den man versteht. Ohne Wartezeit gilt die kurze von pg_net; dann stehen Aufrufe als abgebrochen da, die gelungen sind.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const ordner=new URL('../supabase/migrations/',import.meta.url),read=f=>fs.readFileSync(f,'utf8');
// Der letzte Stand je Zeitplan: was die Migrationen der Reihe nach daraus machen
const jobs=new Map();
for(const f of fs.readdirSync(ordner).filter(f=>f.endsWith('.sql')).sort()){
  const sql=read(new URL(f,ordner));
  for(const m of sql.matchAll(/cron\.(schedule|unschedule|alter_job)\(/g)){
    const rest=sql.slice(m.index,m.index+3000),name=/'(office_[a-z0-9_]+_v\d+)'/.exec(rest)?.[1];if(!name)continue;
    if(m[1]==='unschedule'){if(rest.indexOf(name)<200)jobs.delete(name);continue}
    const q=/(\$[a-z_]*\$)([\s\S]*?)\1/.exec(rest);jobs.set(name,{f,befehl:q?q[2]:/'office_[a-z0-9_]+_v\d+'\s*,\s*'[^']*'\s*,\s*'((?:[^']|'')*)'/.exec(rest)?.[1]||''});
  }
}
test('Jeder Zeitplan, der eine Funktion aufruft, nennt seine Wartezeit',()=>{
  const rufen=[...jobs].filter(([,j])=>/net\.http_post/.test(j.befehl));assert.ok(rufen.length>=6,'gefunden: '+rufen.length);
  assert.deepEqual(rufen.filter(([,j])=>!/timeout_milliseconds\s*:=\s*\d{4,6}/.test(j.befehl)).map(([n,j])=>n+' ('+j.f+')'),[]);
  const h=jobs.get('office_romy_heartbeat_15m_v1');assert.match(h.befehl,/heartbeat_url[\s\S]*heartbeat_runner|heartbeat_runner[\s\S]*heartbeat_url/);assert.match(h.befehl,/timeout_milliseconds:=30000/);
});
test('Jeder Zeitplan hat im Systemstatus einen Namen',()=>{
  const seite=read(new URL('../office-uebersicht.js',import.meta.url));assert.deepEqual([...jobs.keys()].filter(n=>!seite.includes(n+":'")),[]);
});
test('Die Auslieferung nimmt eine feste Version der Supabase-CLI',()=>{
  for(const w of ['deploy-functions','retire-functions','verify']){const y=read(new URL('../.github/workflows/'+w+'.yml',import.meta.url));assert.match(y,/uses: supabase\/setup-cli@v3\s+with:\s+version: \d+\.\d+\.\d+\n/,w);assert.doesNotMatch(y,/version: latest/,w)}
});
