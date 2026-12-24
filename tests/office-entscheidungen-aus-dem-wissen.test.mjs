// Entscheidungen der Bauherrschaft an einem Ort (07.12.2026, Gari: «Sí, hazlo así» zu: die nächtliche Pflege des
// Wissens schlägt offene Entscheidungen des Auftraggebers in der Entscheidungsliste vor, mit Fundstelle «Projektwissen ·
// Seite …», und in «Braucht Sie» der Projektleitung; «Entscheidungen vorgeschlagen» der Bauherrschaft gehen in die Liste
// statt im Wissen bestätigt zu werden; dazu ein Filter nach Thema in der Liste).
// Geprüft: die Migration (Funktion, Regeln), der Connector mit einer Attrappe (kein Netz), «Braucht Sie», Work und der Filter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createOfficeWissenTools} from '../supabase/functions/office-mcp/office-wissen.mjs';
import {ToolError} from '../supabase/functions/office-mcp/office-tools.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const require=createRequire(import.meta.url);
const K=require('../projektdokumente-kern.js');
const namen=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_entscheidung_vorschlagen\.sql$/.test(f));
const P='11111111-1111-4111-8111-111111111111',DOK='22222222-2222-4222-8222-222222222222',W='33333333-3333-4333-8333-333333333333';

test('Migration: eine Funktion als security definer mit Teamprüfung; nie eine Entscheidung; nichts Destruktives',()=>{
  assert.equal(namen.length,1);
  const sql=read('supabase/migrations/'+namen[0]);
  assert.match(sql,/create or replace function public\.office_entscheidung_vorschlagen\(p_project uuid, p_daten jsonb, p_fundstelle text,\n  p_begruendung text default null, p_quelle text default null, p_wissen uuid default null\)\nreturns table \(vorschlag_id uuid, dokument_id uuid, schon_da text\)\nlanguage plpgsql security definer set search_path = '' as \$\$/);
  assert.match(sql,/if not \(select private\.office_project_team_has_access\(p_project\)\) then\n    raise exception 'Kein Zugang zu diesem Projekt\.' using errcode = '42501';/);
  assert.match(sql,/p\.status = 'aktiv'/);
  // Nur die Felder eines Vorschlags; Datum, Inhalt, Entscheider und Bestätigung einer Entscheidung nie.
  const felder=sql.match(/where e\.key in \(([^)]*)\)/)[1];
  for(const k of ['thema','frage','optionen','empfehlung','begruendung','festliegt','bis'])assert.match(felder,new RegExp("'"+k+"'"),k);
  for(const k of ['entschieden_am','entscheidung','entscheider','bestaetigt_am','status','herkunft'])assert.doesNotMatch(felder,new RegExp("'"+k+"'"),k);
  assert.match(sql,/v_daten := v_daten \|\| jsonb_build_object\('herkunft', 'Projektwissen', 'status', 'vorbereitet'\);/);
  // Die Liste entsteht leer, wenn es sie noch nicht gibt; dieselbe Frage zweimal legt nichts an und nennt die Zeile.
  assert.match(sql,/insert into public\.office_projektdokumente \(project_id, art, owner_id, meta\)\n    values \(p_project, 'entscheidungsliste', v_uid, '\{\}'::jsonb\)\n    on conflict \(project_id, art\) do nothing/);
  assert.match(sql,/select 'E-' \|\| case when z\.nr < 10 then '0' else '' end \|\| z\.nr::text into v_treffer/);
  assert.match(sql,/select 'offener Vorschlag' into v_treffer/);
  assert.match(sql,/insert into public\.office_projektdokument_vorschlaege \(dokument_id, zeile_id, art, daten, fundstelle, begruendung, quelle, created_by\)\n  values \(v_dok, null, 'neu', v_daten,/);
  // Eine vorgeschlagene Entscheidung des Wissens wandert mit: nur «proposed», nie eine aus der Liste.
  assert.match(sql,/if v_alt\.status <> 'proposed' or v_alt\.metadata \? 'zeile_id' then/);
  assert.match(sql,/update public\.minds_work_memory m set status = 'superseded',\n      metadata = m\.metadata \|\| jsonb_build_object\('in_entscheidungsliste', v_neu\)/);
  assert.match(sql,/'entscheidung_ersetzt', left\(v_alt\.title \|\| ' \(in die Entscheidungsliste übertragen\)', 300\)/);
  assert.match(sql,/revoke all on function public\.office_entscheidung_vorschlagen\(uuid, jsonb, text, text, text, uuid\) from public, anon;/);
  assert.match(sql,/grant execute on function public\.office_entscheidung_vorschlagen\(uuid, jsonb, text, text, text, uuid\) to authenticated;/);
  const code=sql.replace(/--[^\n]*/g,'');
  for(const re of [/\bdrop\s/i,/\btruncate\b/i,/\bdelete\s+from\b/i,/\balter\s+table\b/i,/\bcreate\s+policy\b/i])assert.doesNotMatch(code,re);
});

test('Migration: die Regeln sagen, dass die Bauherrschaft an einem Ort entscheidet; ein zweiter Lauf ändert nichts',()=>{
  const sql=read('supabase/migrations/'+namen[0]);
  assert.match(sql,/- Was die Bauherrschaft entscheidet, wird an einem Ort entschieden: in der Entscheidungsliste\. Die KI schlägt es dort vor/);
  assert.match(sql,/und hält es nicht im Projektwissen als Entscheidung fest, auch wenn eine Quelle sagt, es sei schon entschieden: das trägt die Projektleitung in der Liste ein\./);
  assert.match(sql,/- Im Projektwissen als Entscheidung festgehalten wird, was die Projektleitung für die eigene Planung entscheidet\./);
  assert.match(sql,/- «beschlossen» nur, wenn die Projektleitung es ausdrücklich entschieden hat; alles andere ist «vorgeschlagen»\./);
  assert.match(sql,/ where id = 1 and position\('an einem Ort entschieden' in text\) = 0;/);
});

// Attrappe von Supabase: die Tabellen der Liste und das RPC.
function fake({rpc,zeilen=[],vorschlaege=[]}={}){
  const rpcs=[];
  const tables={office_projektdokumente:[{id:DOK,project_id:P,art:'entscheidungsliste'}],office_projektdokument_zeilen:zeilen,office_projektdokument_vorschlaege:vorschlaege};
  const from=table=>{let r=[...(tables[table]||[])];
    const q={select:()=>q,eq:(k,v)=>{r=r.filter(x=>x[k]===v);return q},in:()=>q,is:()=>q,order:()=>q,limit:()=>q,or:()=>q,ilike:()=>q,
      maybeSingle:()=>Promise.resolve({data:r[0]||null,error:null}),then:(res,rej)=>Promise.resolve({data:r,error:null}).then(res,rej)};
    return q};
  const sb={from,rpc:async(name,args)=>{rpcs.push({name,args});return typeof rpc==='function'?rpc(args):{data:[{vorschlag_id:'v-neu',dokument_id:DOK,schon_da:null}],error:null}}};
  const scope=async ref=>{if(ref!=='Testhaus')throw new ToolError('Dieses Projekt ist für dieses Konto nicht verfügbar.');return {id:P,name:'Testhaus'}};
  return {rpcs,tools:createOfficeWissenTools({sb,userId:'u1',scope})};
}

test('Connector: propose_decision prüft, ordnet die Optionen und ruft nur die Funktion',async()=>{
  const {rpcs,tools}=fake();
  await assert.rejects(()=>tools.entscheidungVorschlagen({project:'Fremd',thema:'x',fundstelle:'y'}),/nicht verfügbar/);
  await assert.rejects(()=>tools.entscheidungVorschlagen({project:'Testhaus',fundstelle:'Projektwissen · Seite „Bäder“'}),/Thema oder Frage/);
  await assert.rejects(()=>tools.entscheidungVorschlagen({project:'Testhaus',thema:'Bodenbelag Bad'}),/fundstelle angeben/);
  await assert.rejects(()=>tools.entscheidungVorschlagen({project:'Testhaus',thema:'Bodenbelag Bad',fundstelle:'x',bis:'31.01.2027'}),/JJJJ-MM-TT/);
  await assert.rejects(()=>tools.entscheidungVorschlagen({project:'Testhaus',thema:'Bodenbelag Bad',fundstelle:'x',wissen_entscheidung:'abc'}),/wissen_entscheidung/);
  assert.equal(rpcs.length,0,'nichts geschrieben');
  const r=await tools.entscheidungVorschlagen({project:'Testhaus',thema:'  Bodenbelag   Bad ',frage:'Welcher Belag im Bad?',
    optionen:['Feinsteinzeug 60 × 60',{text:'Terrazzo'},'',null],empfehlung:'Variante b',begruendung:'Pflegeleicht.',bis:'2027-01-31',
    fundstelle:'Projektwissen · Seite „Bäder“',warum:'Laut Protokoll hat die Bauherrschaft B gewählt.',quelle:'Nächtliche Pflege des Projektwissens',wissen_entscheidung:W});
  assert.deepEqual(rpcs[0],{name:'office_entscheidung_vorschlagen',args:{p_project:P,
    p_daten:{thema:'Bodenbelag Bad',frage:'Welcher Belag im Bad?',optionen:[{id:'A',text:'Feinsteinzeug 60 × 60'},{id:'B',text:'Terrazzo'}],
      empfehlung:'B',begruendung:'Pflegeleicht.',bis:'2027-01-31'},
    p_fundstelle:'Projektwissen · Seite „Bäder“',p_begruendung:'Laut Protokoll hat die Bauherrschaft B gewählt.',p_quelle:'Nächtliche Pflege des Projektwissens',p_wissen:W}});
  assert.equal(r.vorschlag_id,'v-neu');
  assert.match(r.hinweis,/die Projektleitung sieht es unter «Braucht Sie»/);
  // Eine Empfehlung, die es als Option nicht gibt, fällt weg; nie ein Status, ein Datum oder eine Entscheidung.
  await tools.entscheidungVorschlagen({project:'Testhaus',frage:'Fenster in Holz oder Holz-Alu?',optionen:['Holz'],empfehlung:'C',fundstelle:'Protokoll vom 03.12.2026, TOP 4',
    status:'entschieden',entscheidung:'Holz',entschieden_am:'2026-12-03'});
  assert.deepEqual(rpcs[1].args.p_daten,{frage:'Fenster in Holz oder Holz-Alu?',optionen:[{id:'A',text:'Holz'}]});
  assert.equal(rpcs[1].args.p_wissen,null);
});

test('Connector: steht die Frage schon in der Liste, nennt er die Zeile; Fehler werden Sätze',async()=>{
  const {tools}=fake({rpc:()=>({data:[{vorschlag_id:null,dokument_id:DOK,schon_da:'E-03'}],error:null})});
  const r=await tools.entscheidungVorschlagen({project:'Testhaus',thema:'Bodenbelag Bad',fundstelle:'x'});
  assert.deepEqual(r,{schon_da:'E-03',hinweis:'Steht schon in der Entscheidungsliste (E-03); nichts Neues angelegt. Auf Seiten so zitieren: (Entscheidungsliste E-03).'});
  const f=fake({rpc:()=>({data:null,error:{code:'22023',message:'Im archivierten Projekt entstehen keine neuen Vorschläge.'}})});
  await assert.rejects(()=>f.tools.entscheidungVorschlagen({project:'Testhaus',thema:'x',fundstelle:'y'}),e=>e instanceof ToolError&&/archivierten Projekt/.test(e.message));
});

test('Connector: open_project zeigt die Entscheidungsliste mit Nummern und offenen Vorschlägen',async()=>{
  const {tools}=fake({zeilen:[{dokument_id:DOK,nr:3,daten:{thema:'Bodenbelag Bad',frage:'Welcher\n Belag?',status:'vorgelegt'}},{dokument_id:DOK,nr:12,daten:{frage:'Dachform'}}],
    vorschlaege:[{id:'v1',dokument_id:DOK,status:'offen',art:'neu',daten:{thema:'Fenster'},fundstelle:'Projektwissen · Seite „Fenster“',created_at:'2026-12-07T21:00:00Z'},
      {id:'v2',dokument_id:DOK,status:'verworfen',art:'neu',daten:{thema:'Alt'}}]});
  const u=await tools.uebersicht({project:'Testhaus'});
  assert.deepEqual(u.entscheidungsliste,{zeilen:[{nr:'E-03',thema:'Bodenbelag Bad',frage:'Welcher Belag?',status:'vorgelegt'},{nr:'E-12',thema:undefined,frage:'Dachform',status:'vorbereitet'}],
    offene_vorschlaege:[{id:'v1',thema:'Fenster',frage:undefined,fundstelle:'Projektwissen · Seite „Fenster“',am:'2026-12-07'}]});
});

test('Connector: das Werkzeug ist angemeldet, die Anleitung schickt Entscheidungen der Bauherrschaft in die Liste',()=>{
  const ts=read('supabase/functions/office-mcp/index.ts');
  assert.match(ts,/server\.registerTool\("propose_decision",\{title:"Entscheidung vorschlagen \(Entscheidungsliste\)"/);
  assert.match(ts,/fundstelle:z\.string\(\),warum:z\.string\(\)\.optional\(\)/);
  assert.match(ts,/run\(a=>wissen\.entscheidungVorschlagen\(a\)\)\);/);
  assert.match(ts,/never with record_decision, even when a source says the client already decided/);
  assert.match(read('supabase/functions/office-mcp/office-wissen.mjs'),/'Was die Bauherrschaft entscheidet \(oder schon entschieden hat\), mit propose_decision in die Entscheidungsliste; record_decision nur für '/);
});

test('«Braucht Sie»: Vorschläge aus dem Wissen für die Projektleitung, ansehen in der Liste oder verwerfen',()=>{
  const bandeja=read('app/bandeja.js'),ahora=read('app/ahora.js'),work=read('app/work.js'),index=read('app/index.html');
  assert.match(bandeja,/\.eq\('daten->>herkunft','Projektwissen'\)\.eq\('office_projektdokumente\.art','entscheidungsliste'\)/);
  assert.match(bandeja,/const meine=offen\(mem\.data,listen\)\.filter\(r=>\{const p=projekte\.get\(r\.project_id\);return !!p&&\(admin\|\|p\.projektleiter_id===uid\)\}\);\n  return \[\.\.\.fragen,\.\.\.await mitQuelle\(sb,meine\)\.catch\(\(\)=>meine\)\]/);
  assert.match(bandeja,/update\(\{status:'verworfen'\}\)\.eq\('id',id\)\.eq\('status','offen'\)/);
  assert.match(bandeja,/^\s*listenvorschlagVerwerfen,$/m);
  assert.match(ahora,/if\(r\.art==='listenvorschlag'\)return listenvorschlagKarte\(r\);/);
  assert.match(ahora,/Für die Entscheidungsliste/);
  assert.match(ahora,/In der Liste ansehen<\/button>/);
  assert.match(ahora,/window\.MINDS_WORK\?\.openListe\?\.\(lv\.dataset\.ahoraListenvorschlagOeffnen,'entscheidungsliste'\);APP\(\)\?\.show\?\.\('work'\);return true;/);
  // Alles aus der Datenbank geht durch esc.
  const karte=ahora.slice(ahora.indexOf('function listenvorschlagKarte'),ahora.indexOf('// Anfragen von Kolleginnen'));
  assert.doesNotMatch(karte.replace(/esc\([^)]*\)/g,''),/\+\s*(d|r)\.[a-z_]+/);
  assert.match(work,/function openListe\(key,liste,zeile=''\)\{/);
  assert.match(work,/window\.MINDS_WORK=\{akte:\{card:akteCard,toConfirm:akteToConfirm,decide:saveAkteDecision,toTask:saveAkteTask\},openListe,/);
  for(const v of ['work.js?v=office124','bandeja.js?v=office7','ahora.js?v=office10'])assert.ok(index.includes('./'+v),v);
});

test('Entscheidungsliste: Filter nach Thema (Kern und Seite)',()=>{
  const zeilen=[{nr:1,daten:{thema:'Bodenbelag Bad',status:'vorbereitet'}},{nr:2,daten:{thema:'bodenbelag  bad',status:'entschieden'}},
    {nr:3,daten:{thema:'Fenster',status:'vorbereitet'}},{nr:4,daten:{thema:'',status:'vorbereitet'}}];
  assert.deepEqual(K.themen(zeilen),[{thema:'Bodenbelag Bad',anzahl:2},{thema:'Fenster',anzahl:1}]);
  assert.deepEqual(K.filtere('entscheidungsliste',zeilen,{thema:'BODENBELAG BAD'}).map(z=>z.nr),[1,2]);
  assert.deepEqual(K.filtere('entscheidungsliste',zeilen,{thema:'Bodenbelag Bad',filter:'entschieden'}).map(z=>z.nr),[2]);
  assert.deepEqual(K.filtere('entscheidungsliste',zeilen,{}).map(z=>z.nr),[1,2,3,4]);
  const pd=read('projektdokumente.js'),html=read('projektdokumente.html');
  assert.match(pd,/\(art==='entscheidungsliste'\?themaWahl\(alle\):''\)\+/);
  assert.match(pd,/if\(el\.matches\('\[data-act="thema"\]'\)\)\{ui\.thema=el\.value;renderListe\(\);return\}/);
  assert.match(pd,/let sicht=K\.filtere\(art,alle,\{filter:ui\.filter,disziplin:ui\.disziplin,thema:ui\.thema,suche:ui\.suche\}\);/);
  assert.match(html,/projektdokumente-kern\.js\?v=office17/);
  assert.match(html,/projektdokumente\.js\?v=office56/);
});

test('Abnahme in der isolierten Datenbank: erwartetes Ergebnis und Schritt in CI',()=>{
  const ci=read('.github/workflows/verify.yml');
  assert.match(ci,/< tests\/sql\/office-entscheidung-vorschlagen-acceptance\.sql/);
  assert.match(ci,/- 'tests\/sql\/office-entscheidung\*\.sql'/);
  const abnahme=read('tests/sql/office-entscheidung-vorschlagen-acceptance.sql');
  for(const teil of ['liste=0; neu=ja|1; daten=offen|neu|Projektwissen|vorbereitet|nein|nein|nein|nein|nein|2027-01-31|A;','doppelt=offener Vorschlag|ja; zeile=E-01|ja;',
    'wandert=superseded|ja|entscheidung_ersetzt; nochmal=22023; beschlossen=22023;','ohne_fundstelle=22023; leer=22023; archiv=42501; c=42501; c_sieht=0; anon=42501;','regeln=ja|ja;'])
    assert.ok(abnahme.includes(teil),teil);
  assert.match(abnahme,/rollback;\s*$/);
});
