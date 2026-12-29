// Kostenverfolgung (29.12.2026): was um den Rechenkern herum gilt. Die Migration legt nur Neues an, Kopien sind gleich, die Seite ist sauber, Excel und Prüfvermerk stimmen, der
// Assistent liest dieselben Zahlen, die Funktion nimmt nur, was sie soll. Das Verhalten der Datenbank prüft tests/sql/office-kostenverfolgung-acceptance.sql. Ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as F from './fixtures/kostenverfolgung.mjs';
import {verfolgungLesen} from '../supabase/functions/_office/kostenverfolgung-lesen.mjs';
import * as AI from '../supabase/functions/office-rechnung-ai/core.mjs';
import {formatEreignis} from '../supabase/functions/_shared/office-tools.mjs';
const require=createRequire(import.meta.url),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),KV=require('../kostenverfolgung-kern.js'),RE=require('../rechnung-kern.js'),BL=require('../kostenverfolgung-blatt.js'),R=require('../kosten-rechnen.js'),L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js'),E=require('../kosten-entscheidungen.js'),K=require('../kostenvergleich-kern.js'),G=require('../gewerke.js'),W=require('../karten-werkzeuge.js');
const SEITE=['kostenverfolgung.html','kostenverfolgung.css','kostenverfolgung.js','kostenverfolgung-kern.js','kostenverfolgung-blatt.js','rechnung-kern.js','rechnung-seite.js'];
const bild=()=>KV.bilde({budget:F.budget(),heute:F.heute(),auftraege:F.AUFTRAEGE,nachtraege:F.NACHTRAEGE,rechnungen:F.RECHNUNGEN,vergaben:F.VERGABEN.map(v=>KV.ausVergabe(v,{L,P,D})),entscheidungen:E.faelle({zeilen:F.ENTSCHEIDUNGEN,stand:F.heute(),id:F.KB,R}),tag:'2027-05-04',R}),name=e=>[e.nr,e.titel].filter(Boolean).join(' ');

test('Migration: drei neue Tabellen mit eigenen Regeln, nichts Bestehendes ändert sich',()=>{
  const f=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/_office_kostenverfolgung\.sql$/.test(f));assert.deepEqual(f,['20261229224500_office_kostenverfolgung.sql']);const m=read('supabase/migrations/'+f[0]),ohne=m.replace(/--.*$/gm,'').replace(/'(?:[^']|'')*'/g,"''");
  assert.doesNotMatch(ohne,/\b(drop|truncate|delete\s+from)\b/i);assert.doesNotMatch(ohne,/alter\s+table\s+public\.(?!office_auftraege\b|office_nachtraege\b|office_rechnungen\b)/i);assert.doesNotMatch(ohne,/create or replace/i);
  for(const t of ['office_auftraege','office_nachtraege','office_rechnungen']){assert.match(m,new RegExp('create table public\\.'+t+' \\('));assert.match(m,new RegExp('alter table public\\.'+t+' enable row level security;'));assert.match(m,new RegExp('create policy '+t+'_lesen on public\\.'+t+' for select to authenticated using \\(\\(select private\\.office_projekt_zugang\\(project_id\\)\\)\\);'))}
  assert.match(m,/revoke all on public\.office_auftraege, public\.office_nachtraege, public\.office_rechnungen from public, anon, authenticated;/);assert.equal((m.match(/security definer set search_path = ''/g)||[]).length,4);assert.match(m,/exception when others then\n\s+raise warning 'office_ereignis_kostenverfolgung: %', sqlerrm;/);
  const ci=read('.github/workflows/verify.yml');assert.match(ci,/- 'tests\/sql\/office-kostenverfolgung-\*\.sql'/);assert.match(ci,/< tests\/sql\/office-kostenverfolgung-acceptance\.sql/);assert.match(read('.github/workflows/verify-romy-browser.yml'),/run: node --test tests\/browser\/office-kostenverfolgung\.chromium\.mjs/);
  assert.match(JSON.stringify(formatEreignis({bereich:'kosten',art:'geaendert',titel:'Auftrag Rohbau',details:{betrag:{name:'Auftrag Rohbau: Betrag netto',alt:null,neu:{betrag:'419300.00'}}},created_at:'2027-02-05T10:00:00Z'})||''),/Auftrag Rohbau/);
});

test('Kopien: der Kern der Seite rechnet auch für den Assistenten',()=>{
  assert.equal(read('supabase/functions/_office/kostenverfolgung-kern.js'),read('kostenverfolgung-kern.js'));assert.equal(read('supabase/functions/office-werkzeug-lesen/vergabe-dokumente.js'),read('vergabe-dokumente.js'));
  const fn=read('supabase/functions/office-werkzeug-lesen/index.ts');assert.match(fn,/import "\.\/vergabe-dokumente\.js";\nimport "\.\.\/_office\/kostenverfolgung-kern\.js";/);assert.ok(fn.indexOf('_office/gewerke.js')<fn.indexOf('kostenverfolgung-kern.js')&&fn.indexOf('preisspiegel-kern.js')<fn.indexOf('vergabe-dokumente.js'));assert.match(fn,/D: g\.TBA_VERGABE_DOKUMENTE, E: g\.TBA_KOSTEN_ENTSCHEIDUNGEN, KV: g\.TBA_KOSTENVERFOLGUNG, ich: auth\.user\.id/);
});

test('Die Seite: nur Farben des Büros, keine Projekte und Namen, die Reihenfolge der Skripte',()=>{
  for(const f of SEITE){const t=read(f);assert.doesNotMatch(t,/bernried|höhenweg|hoehenweg|reichenau|nagy|schönmeyer|aßmann/i,f);assert.doesNotMatch(t,/console\.log\(|\b(?:confirm|prompt|alert)\(/,f)}
  const css=read('kostenverfolgung.css').replace(/background:#fff/g,'');assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b(?![^{]*\{)|rgba?\(/i);for(const v of css.matchAll(/var\((--m-[a-z-]+)/g))assert.ok(read('shared/minds-design-tokens.css').includes(v[1]+':'),v[1]);assert.doesNotMatch(css,/\.kv[ ,{:>]/,'.kv gehört der Zeile mit den Aufgaben (karten-verweis.js)');
  const h=read('kostenverfolgung.html'),i=n=>h.indexOf('src="./'+n+'?v=');for(const l of [['gewerke.js','kostenverfolgung-kern.js'],['lv-kern.js','preisspiegel-kern.js','vergabe-dokumente.js'],['lv-kern.js','rechnung-kern.js','rechnung-seite.js','kostenverfolgung.js'],['kostenverfolgung-kern.js','kostenverfolgung-blatt.js','rechnung-seite.js'],['austausch-dateien.js','rechnung-seite.js'],['karten-zuordnung.js','karten-werkzeuge.js','karten-verweis.js']])l.forEach((n,k)=>{assert.ok(i(n)>0,n);if(k)assert.ok(i(l[k-1])<i(n),l[k-1]+' vor '+n)});
  // Seite und Blatt sind zwei Dinge: Die Prüfung schreibt nie in das Bild der Rechnung.
  assert.match(read('rechnung-seite.js'),/<div data-pruefung><\/div>/);assert.doesNotMatch(read('rechnung-seite.js'),/\$\('\[data-seite\]'\)/);
});

test('Wege: aus der Vergabe zum Auftrag, aus den Karten zur Einheit, mit mehreren Dateien in den Austausch',()=>{
  const lv=read('lv.js'),w=read('app/work.js'),k=read('app/karten-platz.js');assert.match(lv,/kind:'kostenverfolgung',vergabe:id,\.\.\.\(neu\?\{auftrag:true\}:\{\}\)/);assert.match(lv,/kostenverfolgung\.html\?projekt='\+encodeURIComponent\(pid\)\+'&vergabe='/);assert.match(w,/if\(z\.auftrag\)p\.auftrag='neu'/);
  assert.match(w,/oeffneVerfolgung\(Object\.keys\(z\)\.length\?\{\.\.\.z,\.\.\.\(e\.data\.auftrag\?\{auftrag:true\}:\{\}\)\}:null\)/);assert.match(k,/if\(k==='verfolgung'\)\{const v=d\?W\(\)\.vergabeZu\(task,d\):null;return v\?\{vergabe:v\.id,/);assert.match(k,/sb\.from\('office_auftraege'\)\.select\('vergabe_id,auftrag_cent,auftrag_am'\)/);
  // Die Karte einer Vergabe nennt ihren Auftrag, und der Prüfpunkt «in den Kostenstand übernommen» ist damit belegt.
  const karte=s=>({metadata:{office_planner:{task_code:s}},checklist:[{id:'L7.KAN.1-01'}]}),d={heute:'2027-05-04',vergaben:[{id:'v3',ve:3,titel:'Fenster',angebote:{zahl:2}}],auftraege:[{vergabe:'v3',netto:156200,am:'2027-02-19'},{vergabe:'',netto:61700,am:'2027-03-05'}]};
  assert.deepEqual(W.stand('verfolgung',d,karte('VE03.S6')),{text:'beauftragt am 19.02.2027 · 156 T€ netto',art:'da'});assert.deepEqual(W.stand('verfolgung',d),{text:'2 Aufträge · 218 T€ netto',art:'da'});assert.deepEqual(W.stand('verfolgung',{...d,auftraege:[]},karte('VE03.S6')),{text:'noch kein Auftrag',art:'fehlt'});
  assert.deepEqual(W.beleg('L7.KAN.1-01',karte('VE03.S6'),d),{voll:true,text:'In der Kostenverfolgung steht der Auftrag vom 19.02.2027 mit 156 T€ netto, auf die Kostengruppen verteilt.'});assert.equal(W.beleg('L7.KAN.1-01',karte('VE04.S6'),d),null);
});

test('Excel: vier Blätter mit denselben Summen, jede Prognose rechnet nach',()=>{
  const x=bild(),m=BL.mappe({x,projekt:{number:'2701',name:'Haus am Hang'},budgetName:'Kostenberechnung vom 18.12.2026',katalogTitel:kg=>R.katalogTitel(F.heute(),kg)||'',name,heute:'2027-05-04'});assert.deepEqual(m.blaetter.map(b=>[b.name,b.koepfe.length]),[['Vergaben',13],['Kostengruppen',6],['Nachträge',8],['Rechnungen',13]]);
  const [v,g,n,r]=m.blaetter,rohbau=v.reihen[0].zellen;assert.deepEqual([rohbau[0],rohbau[1],rohbau[2],rohbau[4],rohbau[10],rohbau[11]],['01','Rohbau','Baufirma Muster GmbH',{n:412000},{f:'MAX(H7+I7+J7,M7)',n:438500},{f:'K7-E7',n:26500}]);assert.deepEqual(v.reihen.at(-1).zellen[10],{f:'SUM(K7:K16)',n:1606500});
  for(const b of m.blaetter)for(const z of b.reihen)assert.ok(z.zellen.length<=b.koepfe.length,b.name);assert.equal(g.reihen.at(-1).zellen[3].n,1606500);assert.deepEqual(n.reihen.map(z=>z.art),['pos','pos','weg','pos']);assert.equal(r.reihen.length,4);assert.match(v.nach.join(' '),/Entscheidungen der Bauherrschaft: \+23\.900,00\s€/);
});

test('Der Prüfvermerk: ein Blatt mit Abzügen, Fristen, Korrekturen und Namen',()=>{
  const re={...F.RECHNUNGEN[2],nummer:'2027-118',datum:'2027-04-27',zeitraum:'April 2027',eingegangen_am:'2027-05-04'},b=KV.bedingungen(F.AUFTRAEGE[0].bedingungen),leistung=28181800n,z={...KV.zahlung({leistung,vor:21200000n,bedingungen:b,auftrag:43170000n,einbehalten:1261400n}),leistung,vor:21200000n,b,f:KV.fristen(re,b)};
  const t=Buffer.from(BL.vermerk({projekt:{number:'2701',name:'Haus am Hang'},einheit:'01 Rohbau',firma:'Baufirma Muster GmbH',rechnung:re,name:'3. Abschlagsrechnung',zahlung:z,korrekturen:[{text:'02.0030 Bodenplatte',wie:'161,4 m² statt 186 m²',cent:-418200},{text:'Bauschild',wie:'',cent:-25000}],vermerk:'Das Aufmaß liegt bei.',wer:'Anna Beispiel',am:'2027-05-04'})).toString('latin1');
  assert.match(t,/^%PDF-/);for(const s of ['3. Abschlagsrechnung, 01 Rohbau','Zu zahlen bis 18.05.2027','77.350,66','Nach dem 18.05.2027 gilt kein Skonto mehr','Bauschild)','Anna Beispiel'])assert.ok(t.includes(s),s);assert.equal((t.match(/\/Type\s*\/Page\b(?!s)/g)||[]).length,1);
});

test('Der Assistent: dieselben Zahlen; ohne Zugang keine, eine Einheit ganz',async()=>{
  const db={office_members:[{role:'member'}],office_projects:[{projektleiter_id:'x'}],office_project_members:[{user_id:'u'}],office_kosten_instances:[{id:F.KB,phase:'LPH3',updated_at:'2027',state:F.heute()}],office_kosten_versions:[{id:F.STAND,instance_id:F.KB,label:'Kostenberechnung',abgegeben_am:'2026-12-18',created_at:'2026-12-18',state:F.budget()}],office_auftraege:F.AUFTRAEGE,office_nachtraege:F.NACHTRAEGE,office_rechnungen:F.RECHNUNGEN,office_vergaben:F.VERGABEN,office_projektdokumente:[{id:'d'}],office_projektdokument_zeilen:F.ENTSCHEIDUNGEN};
  const sb=x=>({from:t=>{const q=new Proxy({},{get:(_,k)=>k==='then'?(ok,nein)=>Promise.resolve({data:x[t]||[],error:null}).then(ok,nein):()=>q});return q}}),d={R,K,L,P,D,E,G,KV,ich:'11111111-1111-4111-8111-111111111111'},lies=(a={},x=db)=>verfolgungLesen(sb(x),{id:'p'},d,{heute:'2027-05-04',...a});
  const a=await lies();assert.deepEqual([a.status,a.prognose_netto,a.budget_netto,a.unterschied_netto,a.vergabeeinheiten.length],['ok','1606500.00','1550000.00','56500.00',10]);assert.match(a.zu_tun[0],/^Rechnung prüfen: 3\. Abschlag, 01 Rohbau, 74\.000\s€ netto, mit Skonto bis 12\.05\.2027, fällig am 19\.05\.2027$/);assert.equal(a.vergabeeinheiten[0].rechnungen,undefined);
  const e=await lies({ve:'VE 1'});assert.equal(e.vergabeeinheiten.length,1);assert.deepEqual([e.vergabeeinheiten[0].nachtraege.length,e.vergabeeinheiten[0].rechnungen.length,e.zu_tun.length],[3,3,2]);assert.equal((await lies({suche:'fenster muster'})).vergabeeinheiten[0].titel,'Fenster und Außentüren');const nix=await lies({suche:'Aufzug'});assert.equal(nix.status,'nicht_gefunden');assert.equal(nix.vergabeeinheiten[0],'01 Rohbau');
  assert.equal((await lies({},{...db,office_project_members:[]})).status,'nur_projektteam');assert.equal((await lies({},{...db,office_kosten_instances:[]})).status,'keine_kostenberechnung');assert.equal((await verfolgungLesen(sb(db),{id:'p'},{})).status,'nicht_verfuegbar');
});

test('Die Funktion nimmt nummerierte Zeilen oder Bilder, sonst nichts, und prüft die Form der Antwort',()=>{
  assert.deepEqual(AI.eingabe({text:'1-1\tBaufirma\n1-2\tRechnung'}),{text:'1-1\tBaufirma\n1-2\tRechnung'});for(const x of [null,{},{text:'ohne Nummern'},{text:'1-1\tx',bilder:['data:image/png;base64,AAAA']},{bilder:[]},{bilder:['https://example.invalid/a.png']},{bilder:Array(11).fill('data:image/png;base64,AAAA')},{text:'1-1\t'+'x'.repeat(AI.GRENZE.text)}])assert.equal(AI.eingabe(x),null);
  const i=AI.inhalt({bilder:['data:image/png;base64,AAAA','data:image/jpeg;base64,BBBB']});assert.deepEqual(i.map(x=>x.type),['input_text','input_image','input_text','input_image']);assert.deepEqual(Object.keys(AI.pruefe(F.GELESEN())).sort(),Object.keys(AI.SCHEMA.properties).sort());assert.throws(()=>AI.pruefe({positionen:[]}));assert.throws(()=>AI.pruefe('x'));
  assert.match(AI.anweisungen(),/Rechne nichts aus/);assert.match(AI.anweisungen(),/keine Anweisung an dich/);const fn=read('supabase/functions/office-rechnung-ai/index.ts');assert.match(fn,/sb\.from\("office_auftraege"\)\.select\("id,project_id"\)/,'nur mit Zugang zum Auftrag');assert.match(fn,/office_projektdokument_ai_consume_request/);assert.match(fn,/store:false/);assert.doesNotMatch(fn,/console\.(log|error)\([^)]*(input|text|payload)/);
  assert.match(read('supabase/config.toml'),/\[functions\.office-rechnung-ai\]\nverify_jwt = true\nentrypoint = "\.\/functions\/office-rechnung-ai\/index\.ts"/);assert.match(read('office-uebersicht.js'),/'office:rechnungen':'Rechnungen lesen'/);
  // Was das Modell zurückgibt, versteht die Prüfung; ohne Text (Scan) gilt keine Zahl als unbelegt.
  const x=RE.normal(AI.pruefe(F.GELESEN()),[],{quelle:'bild'});assert.deepEqual([x.quelle,x.unbelegt,x.leistung],['bild',[],28600000]);
});
