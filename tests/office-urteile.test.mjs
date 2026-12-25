// Urteile zu einem Artikel (25.12.2026): zwei amtliche Quellen, eine Antwort. Geprüft mit erfundenen Entscheidungen in der Form der Quellen; nichts ruft
// BAYERN.RECHT, das Portal des Bundes oder Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {anfrageAus,ausTreffern,bayern,BUND,bund,BY,entscheidungen,GRENZEN,kurzfassung,leitsatzText,nachfragen,sache,schluesselVon} from '../supabase/functions/_office/urteile.mjs';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),K=require('../vorschriften-kern.js'),V=require('../vorschriften-verweis.js');

const treffer=(titel,unter,nr,auszug='')=>`<li class="hitlistItem"><div><img alt="Gerichtsentscheidung" /></div><div><p class="hltitel"><a href="/Content/Document/Y-300-Z-BECKRS-B-${nr}?hl=true"><b>${titel}</b></a></p><p class="hlSubTitel">
${unter}            </p>${auszug?`<p class="hlSnippet">${auszug}</p>`:''}</div></li>`;
const liste=(n,l,filter='')=>`<html><input name="__RequestVerificationToken" type="hidden" value="marke-2" />${filter}<div id="hitlistHeader"><p id="readable">${n} Treffer in ${n} Gerichtsentscheidungen und 0 Vorschriften</p></div><div id="hitlist"><ul>${l.join('')}</ul></div></html>`;
const LEER='<html><div id="gerichtsentscheidungen"><a href="#">Gerichtsentscheidungen (0)</a></div></html>',VG='<a href="/Search/Filter/LEVEL1RSPRTREENODE/Verwaltungsgerichtsbarkeit">Verwaltungsgerichtsbarkeit (3)</a>';
const EINS=treffer('VGH M&#xFC;nchen: Terrasse auf der Grenzgarage','Beschluss vom 03.02.2026 &#x2013; 1 ZB 25.1','2026-N-1','…zur <em>Terrasse</em> &amp; Garage…'),ZWEI=treffer('VG Musterstadt: Geb&#xFC;hr','Urteil vom 09.12.2026 &#x2013; M 1 K 26.2 , M 1 K 26.3','2026-N-2');

test('Die Trefferliste: Gericht, Art, Tag, Aktenzeichen, Überschrift und Link; keine Treffer sind keine Störung, eine fremde Seite schon',()=>{
  const r=ausTreffern(liste('1.204',[EINS,ZWEI,'<li class="hitlistItem">Vorschrift ohne Datum</li>']));assert.equal(r.anzahl,1204);assert.deepEqual(r.treffer[0],{gericht:'VGH München',art:'Beschluss',datum:'2026-02-03',az:'1 ZB 25.1',titel:'Terrasse auf der Grenzgarage',url:BY+'/Content/Document/Y-300-Z-BECKRS-B-2026-N-1',auszug:'…zur Terrasse & Garage…'});
  assert.equal(r.treffer.length,2);assert.equal(r.treffer[1].az,'M 1 K 26.2, M 1 K 26.3');assert.deepEqual(ausTreffern(LEER),{anzahl:0,treffer:[]});assert.equal(ausTreffern('<html>Wartung</html>'),null);
  const lang=ausTreffern(liste(1,[treffer('VGH München: '+Array.from({length:20},(_,i)=>'Schlagwort '+i).join(', '),'Urteil vom 01.01.2026 &#x2013; 1 B 1','2026-N-3')])).treffer[0].titel;assert.ok(lang.length<=172&&lang.endsWith(' …'),lang);
});

// Eine erfundene Quelle: merkt sich, wonach gefragt wurde
function quelle(antworten){
  const rufe=[],hol=()=>async(url,o={})=>{rufe.push([url,o.method||'GET',o.body||'']);if(url===BY+'/')return {status:200,text:'<input name="__RequestVerificationToken" type="hidden" value="marke-1" />'};const a=antworten.find(([m])=>m.test(url+' '+(o.body||'')));if(!a)throw Error('unerwartet '+url);return {status:200,text:typeof a[1]==='string'?a[1]:JSON.stringify(a[1])}};
  return {rufe,hol};
}
test('Bayern: zuerst der Verwaltungsgerichtshof, die übrigen als Zahl; gefragt wird mit dem Artikel, nicht mit Worten',async()=>{
  const q=quelle([[/\/Search .*SearchFields/,liste(3,[ZWEI,EINS],VG)],[/LEVEL1RSPR/,liste(3,[ZWEI,EINS],VG)],[/LEVEL2RSPRTREENODE\/VGH%20M%C3%BCnchen/,liste(1,[EINS])]]),r=await bayern({norm:'BayBO Art. 6',von:'2025-01-31',vgh:true},q.hol());
  assert.deepEqual([r.anzahl,r.weitere,r.treffer.length],[1,2,1]);const f=new URLSearchParams(q.rufe[1][2]);assert.equal(f.get('SearchFields.Norm'),'BayBO Art. 6');assert.equal(f.get('SearchFields.DatumVon'),'31.01.2025');assert.equal(f.get('__RequestVerificationToken'),'marke-1');assert.equal(q.rufe.length,4);
  // Mit der Sache des Artikels liest es weitere Seiten der Liste, höchstens drei, und keine Entscheidung doppelt.
  const viele=n=>treffer('VGH München: Fall '+n,'Beschluss vom 01.01.2025 &#x2013; 9 ZB '+n,'2025-N-'+n),g=quelle([[/SearchFields/,liste(40,[viele(1)],VG)],[/LEVEL1RSPR/,liste(40,[viele(1)])],[/LEVEL2RSPR/,liste(30,[viele(1),viele(2)])],[/Page\/2 /,liste(30,[viele(2),EINS])],[/Page\/3 /,liste(30,[viele(3)])]]),mehr=await bayern({norm:'BayBO Art. 6',vgh:true,sache:['grenzgarag']},g.hol());
  assert.deepEqual(mehr.treffer.map(t=>[t.az,t.kern]),[['9 ZB 1',false],['9 ZB 2',false],['1 ZB 25.1',true],['9 ZB 3',false]]);assert.deepEqual([mehr.anzahl,mehr.weitere],[30,10]);assert.ok(!g.rufe.some(r=>/Page\/4/.test(r[0])));
  const alle=await bayern({norm:'BayBO Art. 6'},quelle([[/SearchFields/,liste(3,[ZWEI,EINS],VG)]]).hol());assert.equal(alle.treffer.length,2);await assert.rejects(bayern({norm:'x'},quelle([[/SearchFields/,'<html>Wartung</html>']]).hol()),/bayern_unlesbar/);
});
const urteil=(nr,datum,titel,az,x={})=>({item:{documentNumber:nr,decisionDate:datum,titleLine:titel,fileNumbers:[az],documentType:'Urteil',courtName:'BVerwG'},textMatches:[{name:'grounds',text:'… Nr. <mark>7</mark> …'},...(x.stellen||[])]});
test('Bund: Was die Norm in der Überschrift nennt, geht vor; auch «§ 34 Abs. 1 Satz 1 BauGB» ist § 34 BauGB, § 341 nicht',async()=>{
  const q=quelle([[/rechtsprechung\?/,{totalItems:40,member:[urteil('WBRE200000001','2026-05-01','Fristen bei § 341 BauGB und anderem','4 B 1.26'),urteil('WBRE200000002','2024-01-01','Nähere Umgebung in § 34 Abs. 1 Satz 1 BauGB','4 C 2.23'),urteil('WBRE200000003','2025-01-01','Maß der Bebauung nach § 34 BauGB','4 C 3.24'),{item:{documentNumber:'kaputt',titleLine:'x'}}]}],[/WBRE200000003 $/,{leitsatz:'1. Erstens gilt dies. 12 2. Zweitens auch. 15'}],[/WBRE/,{leitsatz:null}]]);
  const a=anfrageAus({norm:'bund-baugb:34'},V.GESETZE);assert.deepEqual([a.stelle,a.nachBy],['§ 34 BauGB','BauGB § 34']);const [,bu]=await entscheidungen(a,{hol:q.hol,heute:'2026-12-25'});
  assert.deepEqual(bu.treffer.map(t=>t.az),['4 C 3.24','4 C 2.23','4 B 1.26']);assert.equal(bu.treffer[0].leitsatz,'1. Erstens gilt dies. (Rn. 12)\n2. Zweitens auch. (Rn. 15)');assert.equal(bu.treffer[1].leitsatz,undefined);assert.equal(bu.treffer[0].url,BUND+'/gerichtsentscheidungen/WBRE200000003');assert.ok(!('kern' in bu.treffer[0])&&!('nr' in bu.treffer[0]));
  const u=new URL(q.rufe.find(r=>r[0].startsWith(BUND))[0]);assert.equal(u.searchParams.get('searchTerm'),'"§ 34" BauGB');assert.equal(u.searchParams.get('court'),'BVerwG');assert.equal(u.searchParams.get('dateFrom'),'2016-12-27');
  // Sprechen die Felder eines Tages deutsch, liest das Office sie auch.
  const d=await bund({norm:'§ 34 BauGB'},quelle([[/rechtsprechung\?/,{totalItems:1,member:[{dokumentNummer:'WBRE200000009',datum:'2026-01-02',titelzeile:'(§ 34 BauGB im Kern)',aktenzeichenListe:['4 C 9.26'],dokumenttyp:'Urteil',gericht:'BVerwG'}]}]]).hol());assert.deepEqual([d.treffer[0].titel,d.treffer[0].az,d.treffer[0].kern],['§ 34 BauGB im Kern','4 C 9.26',true]);
});

test('Worum es in einem Artikel geht, sagt seine Überschrift; was eine Entscheidung im Titel nennt, geht vor, sonst das Neueste und beim Bund der Bausenat',async()=>{
  for(const [titel,soll] of [['Abstandsflächen, Abstände',['abstandsflach','abstand']],['Maßnahmen an Baudenkmälern',['baudenkmal']],['Stellplätze, Verordnungsermächtigung',['stellplatz']],['Bauen im Außenbereich',['aussenbereich']],['Allgemeine Voraussetzungen für die Zulässigkeit baulicher und sonstiger Anlagen',[]],['',[]]])assert.deepEqual(sache(titel),soll,titel);
  const q=quelle([[/SearchFields/,liste(9,[ZWEI,EINS,treffer('VGH München: Abstandsfl&#xE4;chenrecht','Beschluss vom 05.05.2025 &#x2013; 2 CS 25.7','2025-N-7')])],[/Page/,liste(9,[])],[/rechtsprechung\?/,{totalItems:4,member:[urteil('WBRE200000011','2026-05-01','Planfeststellung für ein Gewässer','7 C 1.26'),urteil('WBRE200000012','2025-01-01','Spielhalle im Innenbereich','4 C 2.24'),urteil('WBRE200000013','2020-01-01','Befreiung von der Baugrenze','4 C 3.19')]}],[/WBRE/,{leitsatz:null}]]);
  const [by]=await entscheidungen({...anfrageAus({norm:'by-baybo:6'},V.GESETZE),sache:['abstandsflach']},{hol:q.hol,heute:'2026-12-25'});assert.deepEqual(by.treffer.map(t=>t.az),['2 CS 25.7','M 1 K 26.2, M 1 K 26.3','1 ZB 25.1']);assert.ok(!('kern' in by.treffer[0]));
  const [,bu]=await entscheidungen({...anfrageAus({norm:'bund-baugb:31'},V.GESETZE),sache:['befreiung']},{hol:q.hol,heute:'2026-12-25'});assert.deepEqual(bu.treffer.map(t=>t.az),['4 C 3.19','4 C 2.24','7 C 1.26']);
});
test('Steht in drei Jahren wenig, sucht das Office seit 2008 und sagt keinen Zeitraum mehr',async()=>{
  const q=quelle([[/DatumVon=01\.01\.2008/,liste(11,[EINS])],[/SearchFields/,liste(2,[EINS])]]),[by]=await entscheidungen(anfrageAus({norm:'by-baybo:47'},V.GESETZE),{hol:q.hol,heute:'2026-12-25'});assert.deepEqual([by.anzahl,by.seit],[11,'']);
  const r=quelle([[/SearchFields/,liste(51,[EINS])]]),[viel]=await entscheidungen(anfrageAus({norm:'by-baybo:6'},V.GESETZE),{hol:r.hol,heute:'2026-12-25'});assert.deepEqual([viel.anzahl,viel.seit],[51,'2023-12-21']);assert.equal(r.rufe.length,2);
});

test('Welche Quelle zu welcher Frage: Verträge zum Bundesgerichtshof, Bauplanung zum Bundesverwaltungsgericht, bayerisches Recht nur nach Bayern',async()=>{
  const leer=()=>quelle([[/SearchFields/,LEER],[/rechtsprechung\?/,{totalItems:0,member:[]}]]),wer=async a=>{const q=leer(),l=await entscheidungen(anfrageAus(a,V.GESETZE),{hol:q.hol,heute:'2026-12-25'});return [l.map(x=>x.name),q]};
  assert.deepEqual((await wer({norm:'by-baybo:6'}))[0],['Bayerischer Verwaltungsgerichtshof']);assert.deepEqual((await wer({norm:'bund-bgb:650a'}))[0],['Bundesgerichtshof','Bayerischer Verwaltungsgerichtshof']);assert.deepEqual((await wer({norm:'bund-baunvo:15'}))[0],['Bayerischer Verwaltungsgerichtshof','Bundesverwaltungsgericht']);assert.deepEqual((await wer({worte:'Dachterrasse'}))[0],['Bayerischer Verwaltungsgerichtshof','Bundesverwaltungsgericht','Bundesgerichtshof']);
  assert.deepEqual((await wer({norm:'nw-bauo:6'}))[0],[],'andere Länder: keine offene Datenbank');
  // Zu einem Paragrafen einer kleinen Verordnung nichts: die ganze Verordnung, und das steht dabei.
  const q=quelle([[/Norm=GaStellV\+%C2%A7\+5/,LEER],[/Norm=GaStellV&/,liste(2,[EINS,ZWEI])]]),[g]=await entscheidungen(anfrageAus({norm:'by-gastellv:5'},V.GESETZE),{hol:q.hol,heute:'2026-12-25'});assert.equal(g.ganz,true);assert.equal(g.name,'Bayerische Gerichte');assert.deepEqual(g.treffer.map(t=>t.datum),['2026-12-09','2026-02-03'],'das Neueste zuerst');
  // Antwortet eine Quelle nicht, steht die andere trotzdem da.
  const k=await entscheidungen(anfrageAus({norm:'bund-baugb:34'},V.GESETZE),{hol:()=>async u=>{if(u.startsWith(BY))throw Error('zeit');return {status:200,text:'{"totalItems":0,"member":[]}'}},heute:'2026-12-25'});assert.deepEqual(k.map(x=>!!x.fehler),[true,false]);
});

test('Eine Anfrage ist geprüft, bevor sie das Haus verlässt; dieselbe Frage hat denselben Schlüssel',()=>{
  for(const a of [{},{worte:'ab'},{norm:'by-baybo'},{norm:'xx-nix:3'},{norm:"by-baybo:6'"}])assert.throws(()=>anfrageAus(a,V.GESETZE),/anfrage_leer|norm_unbekannt/,JSON.stringify(a));
  assert.equal(anfrageAus({worte:'<b>Dach</b> '+'x'.repeat(300)},V.GESETZE).worte.length,GRENZEN.worte);assert.doesNotMatch(anfrageAus({worte:'<b>Dach</b>'},V.GESETZE).worte,/[<>]/);
  const s=a=>schluesselVon(anfrageAus(a,V.GESETZE));assert.equal(s({worte:'Dachterrasse'}),s({worte:' DACHTERRASSE '}));assert.notEqual(s({norm:'by-baybo:6'}),s({norm:'by-baybo:6',alle:true}));assert.equal(anfrageAus({norm:'by-baybo:6',neu:true},V.GESETZE).neu,false);
});

test('Die Randnummer hinter einem Leitsatz steht als solche da; «Abs. 1», «S. 12» und «1.500» sind keine',()=>{
  for(const [roh,soll] of [['1. Erstens gilt dies. 12 2. Zweitens auch. 15','1. Erstens gilt dies. (Rn. 12)\n2. Zweitens auch. (Rn. 15)'],['… nach § 134 BGB nichtig.22','… nach § 134 BGB nichtig. (Rn. 22)'],['… werden darf.18 2. Der Senat hält daran fest.','… werden darf. (Rn. 18)\n2. Der Senat hält daran fest.'],['… werden kann. 19 Zu den Leistungen gehören alle.','… werden kann. (Rn. 19)\nZu den Leistungen gehören alle.'],['(sog. "Anpassung"). 7','(sog. "Anpassung"). (Rn. 7)'],[null,'']])assert.equal(leitsatzText(roh),soll);
  for(const t of ['Nach § 34 Abs. 1 Satz 1 Nr. 2 BauGB gilt das.','(BGHZ 218, 1) und BGBl. S. 12','Eine Fläche von 1.500','Am 13. März 2020 nach Art. 6 BayBO entschieden.','Die Regel des Abs. 2 Der Kläger'])assert.equal(leitsatzText(t),t);
  assert.ok(leitsatzText('Wort '.repeat(900)).length<=GRENZEN.leitsatz+2);
});

test('Wer nach Urteilen fragt, meint keine Regel: ein Artikel, ein Thema, Worte oder die neuesten',()=>{
  const f=q=>K.urteilsfrage(q,V.GESETZE);
  assert.deepEqual(f('Urteile zu Art. 6 BayBO'),{norm:'by-baybo:6',worte:'',neu:false});assert.equal(f('Was sagt der VGH zu Abstandsflächen?').norm,'by-baybo:6');assert.equal(f('Gibt es Rechtsprechung zu § 34 Abs. 1 BauGB?').norm,'bund-baugb:34');assert.equal(f('Urteile Dachterrasse Rücksichtnahme').worte,'Dachterrasse Rücksichtnahme');assert.equal(f('Neue Urteile zum Baurecht').neu,true);
  for(const q of ['Wie breit muss die Treppe sein?','Rettungswege','Art. 6 BayBO','Welche Entscheidung des Bauherrn fehlt?',''])assert.equal(f(q),null,q);
});

test('Assistent und Connector bekommen es kurz, mit Aktenzeichen, Link und dem Hinweis, nichts zu ergänzen',async()=>{
  const l=[{quelle:'bayern',name:'Bayerischer Verwaltungsgerichtshof',anzahl:9,seit:'2023-12-21',treffer:Array.from({length:9},(_,i)=>({gericht:'VGH München',art:'Beschluss',datum:'2026-02-03',az:'1 ZB 25.'+i,titel:'Muster '+i,url:BY+'/x'+i}))},{quelle:'bund',name:'Bundesverwaltungsgericht',anzahl:0,treffer:[],fehler:'zeit'}],r=kurzfassung({stelle:'Art. 6 BayBO'},l);
  assert.equal(r.status,'ok');assert.equal(r.gerichte[0].entscheidungen.length,GRENZEN.zeigen);assert.deepEqual(r.gerichte[0].entscheidungen[0],{gericht:'Bayerischer Verwaltungsgerichtshof',was:'Beschluss vom 03.02.2026',aktenzeichen:'1 ZB 25.0',worum:'Muster 0',link:BY+'/x0'});assert.match(r.gerichte[1].hinweis,/nicht erreichbar/);assert.match(r.hinweis,/nicht aus dem Gedächtnis/);
  const rufe=[],holen=async(u,o)=>{rufe.push([u,o]);return {ok:true,json:async()=>({stelle:'Art. 6 BayBO',quellen:l})}},n=await nachfragen({norm:'by-baybo:6'},{url:'https://x.invalid',key:'k',authorization:'Bearer t',holen});assert.equal(n.zu,'Art. 6 BayBO');assert.equal(rufe[0][0],'https://x.invalid/functions/v1/office-rechtsprechung');assert.equal(rufe[0][1].headers.authorization,'Bearer t');
  assert.equal(await nachfragen({norm:'by-baybo:6'},{url:'https://x.invalid',holen:async()=>{throw Error('zeit')}}),null);assert.equal(await nachfragen({},{url:'https://x.invalid',holen:async()=>({ok:false})}),null);
  const w=lies('supabase/functions/office-werkzeug-lesen/index.ts'),m=lies('supabase/functions/office-mcp/index.ts');assert.ok(w.indexOf('urteilsfrage(')>0&&w.indexOf('urteilsfrage(')<w.indexOf('vorschriftenLesen(sb'));assert.match(m,/registerTool\("search_rechtsprechung"[\s\S]{0,1400}annotations:READ/);
});

test('Die Funktion: erst Anmeldung und Mitgliedschaft, dann die Quellen; zur Quelle geht nur die Frage',()=>{
  const t=lies('supabase/functions/office-rechtsprechung/index.ts');assert.ok(t.indexOf('auth.getUser')<t.indexOf('office_members')&&t.indexOf('office_members')<t.indexOf('await entscheidungen('));assert.match(t,/redirect: "manual"/);assert.match(t,/n\.host !== new URL\(url\)\.host/);assert.doesNotMatch(t,/project|user_id: auth|auth\.user\.email/);
  assert.match(lies('supabase/config.toml'),/\[functions\.office-rechtsprechung\]\nverify_jwt = true/);const u=lies('supabase/functions/_office/urteile.mjs');for(const h of u.match(/https:\/\/[a-z.-]+/g))assert.ok(['https://www.gesetze-bayern.de','https://testphase.rechtsinformationen.bund.de'].includes(h),h);
});
