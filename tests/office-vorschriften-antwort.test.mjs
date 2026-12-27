// Was Assistent und Connector auf eine Frage zum Baurecht bekommen (25.12.2026): dieselben geprüften Sätze wie die Seite, für Land und Gebäudeklasse des
// Projekts, und der Wortlaut mit Fassung. Erfundenes Projekt; der Wortlaut ist ein Auszug des amtlichen (tests/browser/fixtures/vorschriften.json) und die
// LBO aus dem Repo. Nichts ruft Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {GRENZEN,landVon,vorschriftenLesen} from '../supabase/functions/_office/vorschriften-lesen.mjs';
import {OFFICE_TOOLS,vorschriftenAnfrage} from '../supabase/functions/_shared/office-tools.mjs';
const require=createRequire(import.meta.url),K=require('../supabase/functions/_office/vorschriften-kern.js'),V=require('../vorschriften-verweis.js'),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const AUSZUG=JSON.parse(lies('tests/browser/fixtures/vorschriften.json')),lbo=VORSCHRIFTEN.find(v=>v.id==='bw-lbo'),GESETZE=[...AUSZUG.vorschriften,{...lbo,gilt_ab:lbo.giltAb,teile:JSON.parse(lies('supabase/functions/office-vorschriften/bw-lbo.json'))}];
const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const db=()=>({office_vorschriften:GESETZE.map(({teile,...v})=>({...v,teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z'})),office_vorschrift_teile:GESETZE.flatMap(v=>v.teile.map(t=>({...t,vorschrift_id:v.id,gilt_ab:null,gilt_bis:null}))),
  office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'}}],office_projektdokumente:[{id:'d1',project_id:P,art:'projektstartvermerk'}],office_projektdokument_zeilen:[{dokument_id:'d1','daten->>code':'P-GKL',daten:{code:'P-GKL',festlegung:'GK 4'}}],office_machbarkeiten:[]});
function fake(d,rufe=[]){
  const from=t=>{const f=[];let ein=false,n=null,ord=null;const q={select:()=>q,eq(k,v){f.push(r=>String(r[k])===String(v));return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},in(k,v){f.push(r=>v.includes(r[k]));return q},order(k){ord=k;return q},limit(x){n=x;return q},maybeSingle(){ein=true;return q},
    then(ok,schlecht){let l=(d[t]||[]).filter(r=>f.every(x=>x(r)));if(ord==='gilt_bis')l=[...l].sort((a,b)=>String(b.gilt_bis||'9').localeCompare(String(a.gilt_bis||'9')));if(n)l=l.slice(0,n);return Promise.resolve({data:ein?l[0]??null:l,error:null}).then(ok,schlecht)}};return q};
  return {from,rpc:async(name,a)=>{rufe.push([name,a]);return {data:d.treffer||[],error:null}}};
}
const frag=(a,x={})=>vorschriftenLesen(fake(x.db||db(),x.rufe),a,{K,heute:x.heute||'2026-12-28',projekt:x.projekt===undefined?null:x.projekt}),HANG={id:P,name:'2701 · Haus am Hang'};

test('Ein Thema: die Sätze der Seite mit Fundstelle, für Land und Gebäudeklasse des Projekts; was erst später gilt, trägt seinen Tag',async()=>{
  const rufe=[],r=await frag({frage:'Welche Rettungswege braucht das Haus?'},{projekt:HANG,rufe});
  assert.equal(r.status,'ok');assert.equal(r.projekt,'2701 · Haus am Hang');assert.equal(r.land,'Bayern');assert.equal(r.gebaeudeklasse,4);assert.equal(r.land_annahme,undefined);
  const t=r.themen.find(x=>x.thema==='Rettungswege');assert.ok(t.regeln.length>=5);assert.ok(t.regeln.some(x=>/35 m bis zum Treppenraum/.test(x.satz)&&x.stelle==='Art. 33 Abs. 2 BayBO'));assert.ok(r.themen.every(x=>x.regeln.every(z=>!/^GK [1235]:/.test(z.satz))),'nur die Klasse des Projekts');
  assert.match(t.seite,/vorschriften\.html\?projekt=aaaaaaaa.*themen=rettungsweg$/);assert.ok(r.fassungen.some(f=>f==='BayBO: Fassung ab 01.05.2026'));assert.deepEqual(rufe[0][1].p_laender,['BY','BUND']);
  const f=await frag({frage:'Laubengang'},{projekt:HANG});assert.ok(f.themen[0].regeln.some(x=>x.ab==='01.01.2027'&&/1,50 m Breite/.test(x.satz)));assert.match(f.aenderung[0],/^Ab 01\.01\.2027 gilt eine neue Fassung: BayBO \(Bayerisches Bauturbo-Gesetz, GVBl\. 2026 S\. 745\)/);
  const s=(await frag({frage:'Solarpflicht für ein neues Bürogebäude'},{projekt:HANG})).themen[0];assert.equal(s.thema,'Solaranlagen');assert.ok(s.regeln.some(x=>x.stelle==='Art. 44a Abs. 2 BayBO'&&x.bis==='31.12.2026'&&!x.ab),'was bald wegfällt, sagt bis wann');assert.ok(s.regeln.some(x=>x.stelle==='§ 106 Abs. 2 GModG'&&x.ab==='01.01.2027'&&!x.bis));
  const v=await frag({frage:'Vollgeschoss'},{projekt:HANG}),g=v.themen[0].regeln;assert.ok(g.some(x=>x.stelle==='§ 20 Abs. 1 BauNVO'&&x.bis==='die beschlossene neue Fassung verkündet ist'));assert.ok(g.some(x=>x.stelle==='§ 20 Abs. 1 BauNVO'&&x.ab==='beschlossen, noch nicht verkündet'));assert.match(v.aenderung[0],/^Beschlossen, noch nicht verkündet: eine neue Fassung für BauNVO \(Gesetz zur Modernisierung des Städtebau- und Raumordnungsrechts, BR-Drs\. 737\/26\)\. Sie gilt ab dem Tag nach der Verkündung\./);
});

test('Was sich ändert: je Anlass die Gesetze, der bisherige und der neue Satz nebeneinander; zu einem Thema nur, was es betrifft',async()=>{
  const r=await frag({frage:'Was ändert sich 2027?'},{projekt:HANG});assert.equal(r.themen,undefined);assert.equal(r.fundstellen,undefined);assert.deepEqual(r.aenderungen.map(a=>[a.ab,a.gesetze.map(g=>g.gesetz).join(' ')]),[['01.01.2027','BayBO GModG GEIG'],['beschlossen, noch nicht verkündet; gilt ab dem Tag nach der Verkündung','BauGB BauNVO']]);
  const by=r.aenderungen[0].gesetze[0];assert.equal(by.quelle,'Bayerisches Bauturbo-Gesetz, GVBl. 2026 S. 745');assert.match(by.link,/verkuendung-bayern/);assert.ok(by.saetze.some(x=>x.stelle==='Art. 30 Abs. 2'&&/mit 9 m\.$/.test(x.bisher))&&by.saetze.some(x=>x.stelle==='Art. 30 Abs. 2'&&/mit 6 m\.$/.test(x.neu)));assert.equal(r.aenderungen[0].gesetze[1].gilt_fuer,'Es zählt der Tag des Bauantrags.');
  assert.match(r.aenderungen[1].seite,/vorschriften\.html\?projekt=aaaaaaaa.*&aenderung=alle:staedtebau-2026$/);assert.ok(r.aenderungen.flatMap(a=>a.gesetze).flatMap(g=>g.saetze||[]).length<=GRENZEN.aenderungen);assert.ok(JSON.stringify(r).length<16000);
  // Ein Gesetz beim Namen: nur dieses. Ein Thema dazu: die Änderung und das Thema selbst.
  const b=await frag({frage:'Novelle BauNVO'},{projekt:HANG});assert.deepEqual(b.aenderungen.map(a=>a.gesetze.map(g=>g.gesetz)),[['BauNVO']]);const f=await frag({frage:'Was ändert sich bei Laubengängen?'},{projekt:HANG});assert.deepEqual(f.aenderungen.map(a=>a.gesetze.map(g=>g.gesetz)),[['BayBO']]);assert.equal(f.themen[0].thema,'Flure und Laubengänge');assert.ok(f.aenderungen[0].gesetze[0].saetze.every(x=>x.thema==='Flure und Laubengänge'));
  // Nichts beschlossen: Das steht da, und nichts wird erfunden.
  const h=await frag({frage:'Was ändert sich an der LBO?'},{db:db(),projekt:null});assert.equal(h.aenderungen,undefined);assert.match(h.keine_aenderung,/^Dazu ist keine Änderung beschlossen, von der das Office weiß\..*Das Gesetzblatt des Landes liest es ebenfalls jede Nacht; zu LBO ist dort nichts verkündet, was hier fehlt\.$/);
  // Im Gesetzblatt des Landes verkündet, hier noch nicht eingearbeitet: Das steht da, mit Nummer und Link.
  const w=db();w.office_vorschriften.find(v=>v.id==='bw-lbo').angekuendigt=[{titel:'Gesetz zur Änderung der Landesbauordnung',vom:'',am:'2027-02-03',fundstelle:'GBl. 2027 Nr. 17',url:'https://example.invalid/17.pdf',da:false}];
  const wv=await frag({frage:'Was ändert sich an der LBO?'},{db:w,projekt:null});assert.equal(wv.keine_aenderung,undefined);assert.deepEqual(wv.weitere_verkuendet,[{gesetz:'LBO',quelle:'Gesetz zur Änderung der Landesbauordnung, GBl. 2027 Nr. 17',link:'https://example.invalid/17.pdf',verkuendet_am:'03.02.2027',hinweis:'Im Wortlaut hier noch nicht enthalten; ab wann es gilt, steht im Gesetz.'}]);
  // Verkündet, aber noch ohne eigene Sätze; und was schon gewechselt hat.
  const d=db(),k=d.office_vorschriften.find(v=>v.id==='bund-gmodg');k.angekuendigt=[{titel:'Zweites Gesetz über Muster',vom:'2026-12-20',am:'2026-12-23',fundstelle:'BGBl. 2026 I Nr. 420',url:'https://www.recht.bund.de/bgbl/1/2026/420/VO.html',da:false}];k.fassungen=[{ab:'2026-09-01',genau:false,geaendert:[{s:'14',nr:'§ 14'}],neu:[],entfallen:[]}];
  const g=await frag({frage:'Änderungen GModG'},{db:d,projekt:HANG});assert.deepEqual(g.weitere_verkuendet.map(x=>[x.gesetz,x.verkuendet_am]),[['GModG','23.12.2026']]);assert.deepEqual(g.zuletzt_geaendert.map(x=>[x.gesetz,x.gelesen_am,x.geaendert]),[['GModG','01.09.2026','§ 14']]);
});

test('Eine Fundstelle: der Wortlaut mit Fassung, amtlichem Link und dem, was sich ändert; auch mitten in einem Satz',async()=>{
  const r=await frag({frage:'Was sagt Art. 34 Abs. 5 BayBO zu offenen Gängen?'}),w=r.wortlaut[0];
  assert.equal(r.wortlaut.length,1);assert.equal(w.stelle,'Art. 34 Abs. 5 BayBO');assert.match(w.wortlaut,/^\(5\) Für Wände und Brüstungen/);assert.equal(w.fassung,'Fassung ab 01.05.2026');assert.match(w.aenderung,/^Ab 01\.01\.2027 gilt eine neue Fassung/);assert.ok(w.kuenftig.some(x=>/1,50 m/.test(x)));assert.match(w.amtlich,/gesetze-bayern\.de.*-34$/);assert.equal(r.land_annahme,undefined);
  const g=await frag({frage:'§ 34 BauGB'});assert.match(g.wortlaut[0].titel,/^Zulässigkeit von Vorhaben/);assert.match(g.wortlaut[0].absaetze,/^1, 2/);
  // Der alte Text bleibt lesbar, wenn eine neue Fassung da ist.
  const d=db(),neu=AUSZUG.januar.teile.find(t=>t.schluessel==='34');for(const t of d.office_vorschrift_teile)if(t.vorschrift_id==='by-baybo'&&t.schluessel==='34')t.gilt_bis='2026-12-31';d.office_vorschrift_teile.push({...neu,vorschrift_id:'by-baybo',gilt_ab:'2027-01-01',gilt_bis:null});d.office_vorschriften.find(v=>v.id==='by-baybo').gilt_ab='2027-01-01';
  const n=(await frag({frage:'Art. 34 Abs. 5 BayBO'},{db:d,heute:'2027-01-10'})).wortlaut[0];assert.match(n.wortlaut,/mindestens 1,50 m breit/);assert.equal(n.geaendert_am,'01.01.2027');assert.match(n.vorher,/^\(5\) Für Wände und Brüstungen/);assert.equal(n.aenderung,undefined);
});

test('Nie geraten: unbekannte Stelle, unbekanntes Land, ein Land ohne Wortlaut, ein geänderter Absatz, keine Verbindung',async()=>{
  const a=await frag({frage:'Art. 99 BayBO'});assert.equal(a.status,'stelle_nicht_gefunden');assert.match(a.hinweis,/Nicht aus dem Gedächtnis/);
  assert.equal((await frag({frage:'Treppe',land:'Atlantis'})).status,'land_unbekannt');
  const h=await frag({frage:'Maß der Nutzung',land:'Schleswig-Holstein'});assert.equal(h.land,'Schleswig-Holstein');assert.match(h.land_hinweis,/^Für Schleswig-Holstein hat das Office nur das Bundesrecht und die Richtlinien der Bauministerkonferenz im Wortlaut\. .*https:/);assert.ok(h.themen[0].regeln.every(x=>/BauNVO|BauGB/.test(x.stelle)));
  const d=db();d.office_vorschrift_teile.find(t=>t.vorschrift_id==='by-baybo'&&t.schluessel==='36').inhalt=[['a','1',[['p','Umwehrungen sind ab 1 m erforderlich.']]]];const g=await frag({frage:'Geländer'},{db:d});
  assert.match(g.themen[0].regeln[0].satz,/hat sich geändert; vor einer Aussage den Wortlaut lesen/);assert.ok(!JSON.stringify(g).includes('0,50 m'));
  assert.equal((await frag({frage:'Treppe'},{db:{}})).status,'nicht_verfuegbar');
  const n=await frag({frage:'Reling'});assert.equal(n.status,'nichts_gefunden');assert.ok(n.themen.includes('Umwehrungen und Geländer'));
});

test('Ohne Frage die Liste der Themen, ohne Land steht die Annahme da, und zwei Länder lassen sich nebeneinander stellen',async()=>{
  const l=await frag({});assert.equal(l.themen.length,7);assert.equal(l.land_annahme,'Kein Land genannt: Bayern angenommen.');
  const v=await frag({frage:'Raumhöhe',vergleich:true}),t=v.themen[0];assert.equal(v.land,'Bayern und Baden-Württemberg');assert.ok(t.bayern.some(x=>/2,40 m/.test(x.satz)));assert.ok(t.baden_wuerttemberg.some(x=>/2,30 m/.test(x.satz)));assert.equal(t.regeln,undefined);
  assert.equal(landVon('Baden Württemberg'),'BW');assert.equal(landVon('NRW'),'NW');assert.equal(landVon('NW'),'NW');assert.equal(landVon('BaWü'),'BW');assert.equal(landVon('Atlantis'),'');assert.ok(JSON.stringify(v).length<20000);assert.ok(GRENZEN.themen<=3);
});

test('Fundstellen in Texten des Office werden zu Links, und nur die, die es im Wortlaut gibt',()=>{
  const hat=(t,o)=>[...V.verlinke(t,o).matchAll(/data-vorschrift="([^"]+)"[^>]*>([^<]+)</g)].map(m=>m[1]+' = '+m[2]);
  assert.deepEqual(hat('Nach Art. 6 Abs. 5a BayBO gilt <b>1 H</b>, sonst § 34 BauGB.'),['by-baybo:6:5a = Art. 6 Abs. 5a BayBO','bund-baugb:34 = § 34 BauGB']);
  assert.deepEqual(hat('(§§ 19, 20 BauNVO), § 33 und § 35 HOAI'),['bund-baunvo:19 = § 19','bund-baunvo:20 = § 20 BauNVO','bund-hoai:33 = § 33','bund-hoai:35 = § 35 HOAI']);
  assert.deepEqual(hat('<a href="x">Art. 6 BayBO</a> <button>§ 34 BauGB</button> <code>§ 1 BauGB</code>'),[],'in Links, Knöpfen und Code bleibt es, wie es ist');
  assert.deepEqual(hat('§ 6 LBauO, § 6 DenkmSchG LSA, § 3 der Satzung, Ziffer 4.2, Art. 6 BayBOX'),[]);assert.deepEqual(hat('§ 5 NBauO, § 6 HBauO, § 6 ThürBO, § 6 BremLBO, § 6 BauO LSA, § 6 BremDSchG, § 27 NachbG Bln'),['ni-nbauo:5 = § 5 NBauO','hh-hbauo:6 = § 6 HBauO','th-thuerbo:6 = § 6 ThürBO','hb-bremlbo:6 = § 6 BremLBO','st-bauo:6 = § 6 BauO LSA','hb-dschg:6 = § 6 BremDSchG','be-nachbg:27 = § 27 NachbG Bln']);
  // Dasselbe Kürzel in mehreren Ländern: Es meint das Land des Projekts, sonst das einzige, das der Text nennt; ist keines klar, bleibt es Text.
  const viele='§ 1 Abs. 2 VStättVO und § 8 DSchG';assert.deepEqual(hat(viele,{land:'BW'}),['bw-vstaettvo:1:2 = § 1 Abs. 2 VStättVO','bw-dschg:8 = § 8 DSchG']);assert.deepEqual(hat(viele,{land:'HH'}),['hh-vstaettvo:1:2 = § 1 Abs. 2 VStättVO','hh-dschg:8 = § 8 DSchG']);assert.deepEqual(hat(viele,{land:'BY'}),[]);assert.deepEqual(hat(viele),[]);assert.deepEqual(hat('In Hamburg gilt '+viele),['hh-vstaettvo:1:2 = § 1 Abs. 2 VStättVO','hh-dschg:8 = § 8 DSchG']);assert.deepEqual(hat('VStättVO § 1 Abs. 2, § 5',{land:'BW'}),['bw-vstaettvo:1:2 = VStättVO § 1 Abs. 2','bw-vstaettvo:5 = § 5']);
  assert.deepEqual(hat('BauGB § 34, BayBO Art. 62a'),['bund-baugb:34 = BauGB § 34','by-baybo:62a = BayBO Art. 62a'],'nach dem Komma beginnt das nächste Gesetz');assert.deepEqual(hat('§ 6 BauO Bln, §§ 64, 64a HBO; § 54 der Hessischen Bauordnung'),['be-bauobln:6 = § 6 BauO Bln','he-hbo:64 = § 64','he-hbo:64a = § 64a HBO','he-hbo:54 = § 54']);assert.deepEqual(hat('§ 7 LBO, geändert',{land:'SL'}),['sl-lbo:7 = § 7 LBO']);assert.deepEqual(hat('§ 7 LBO, geändert',{land:'TH'}),[],'die LBO eines anderen Landes');assert.deepEqual(hat('§ 6 LBO Schleswig-Holstein'),['sh-lbo:6 = § 6 LBO']);assert.deepEqual(hat('§ 5 LBO Baden-Württemberg',{land:'BW'}),['bw-lbo:5 = § 5 LBO']);
  assert.match(V.verlinke('§ 34 BauGB',{wo:'./vorschriften.html?projekt=x'}),/href="\.\/vorschriften\.html\?projekt=x&amp;stelle=bund-baugb:34"/);
  // Dieselbe Liste wie beim Lesen der Quellen; die Kopien für den Server sind gleich.
  assert.deepEqual(V.GESETZE.map(l=>[l.id,l.land,l.kuerzel,l.einheit==='Nr.'?'§':l.einheit].join()).sort(),VORSCHRIFTEN.map(v=>[v.id,v.land,v.kuerzel,v.einheit].join()).sort());
  for(const n of ['vorschriften-themen.js','vorschriften-verweis.js','vorschriften-kern.js'])assert.equal(lies('supabase/functions/_office/'+n),lies(n),n);
});

test('Was der Assistent fragt, versteht der Leser: jedes Feld seines Werkzeugs, und die Antwort bleibt kurz genug für ein Gespräch',async()=>{
  const felder=Object.keys(OFFICE_TOOLS.find(t=>t.name==='read_vorschriften').parameters.properties);assert.deepEqual(felder,['frage','project','land','gebaeudeklasse','vergleich','haus']);
  const a=vorschriftenAnfrage({frage:'Müllraum',project:'2701',land:'Baden-Württemberg',gebaeudeklasse:4});assert.equal(a.werkzeug,'vorschriften');
  const r=await frag(a,{projekt:HANG});assert.equal(r.land,'Baden-Württemberg','ein genanntes Land geht vor');assert.equal(r.themen[0].thema,'Müllraum');assert.ok(r.themen[0].regeln.some(x=>x.stelle==='§ 33 Abs. 5 LBO'&&/feuerhemmend/.test(x.satz)));
  for(const f of ['Art. 6 BayBO','Rettungswege','Baugenehmigung Frist',''])assert.ok(JSON.stringify(await frag(vorschriftenAnfrage({frage:f}))).length<12000,f);
});

test('Assistent und Connector fragen beide hier; das Blatt lädt dieselben Skripte wie die Seite',()=>{
  const w=lies('supabase/functions/office-werkzeug-lesen/index.ts'),m=lies('supabase/functions/office-mcp/index.ts');for(const t of [w,m]){const r=['themen','verweis','kern'].map(n=>t.indexOf('import "../_office/vorschriften-'+n+'.js";'));assert.ok(r.every(i=>i>0)&&r[0]<r[1]&&r[1]<r[2]);assert.match(t,/vorschriftenLesen\(sb, ?(body|a), ?\{ ?K: ?/)}
  assert.match(w,/body\?\.werkzeug === "vorschriften"/);for(const n of ['search_vorschriften','read_vorschrift']){const i=m.indexOf('registerTool("'+n+'"');assert.ok(i>0);assert.match(m.slice(i,m.indexOf('server.registerTool(',i+10)),/annotations:READ/)}
  const seite=lies('vorschriften.html'),blatt=lies('vorschriften-blatt.js'),l=/const SKRIPTE=(\[[^\]]+\]),STIL='([^']+)'/.exec(blatt),skripte=JSON.parse(l[1].replace(/'/g,'"')),orte=skripte.map(n=>seite.indexOf('<script src="./'+n+'">'));
  assert.ok(orte.every(i=>i>0)&&orte[0]<orte[1]&&orte[1]<orte[2],'Reihenfolge und Fassung wie in vorschriften.html');assert.ok(seite.includes('href="./'+l[2]+'"'));
  for(const s of ['app/index.html','machbarkeit.html']){const t=lies(s);assert.match(t,/vorschriften-verweis\.js\?v=\d+/);assert.match(t,/vorschriften-blatt\.js\?v=\d+/)}
});
