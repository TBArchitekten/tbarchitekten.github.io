// Pages im Office (17.12.2026; Gari: «hazlo como tú propones» zum Konzept «eine Tür», «Adelante con pages», und am
// 17.12.2026, 13:17: «sí ponemos los costos … que se actualice en pages solo hasta que se apruebe»). Prüft die Regeln der
// Tür (wer sieht was), den Import mit einmaligem Schlüssel, die Rechte in den Migrationen und die neue Seite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {sichtbar,bereichAn,filtern,termineAus,dateiFreigegeben,kleinPfad,downloadName,startbilderAus,entscheidungenAus,wahlPruefen,wahlEintrag,belegText,
  BEREICHE,NUR_EINGESCHALTET,fassungVon,wahlAktuell,fragenAus,frageFehler,planlaufAus,disziplinAus,tagAus,disziplinCode,DISZIPLIN,dateienPruefen,angekommen,beitragTitel,MAX_DATEI} from '../supabase/functions/pages-tuer/logik.mjs';
import * as FASSUNG from '../supabase/functions/_office/entscheidung-fassung.mjs';
import {pfadErlaubt,pruefePfade,schluesselForm,sha256Hex} from '../supabase/functions/pages-import/core.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const pub={veroeffentlicht:true,fuer_bauherr:true,fuer_fachplanung:true};

test('Tür: das Büro sieht alles; Bauherrschaft und Fachplanung nur Veröffentlichtes für sie',()=>{
  assert.equal(sichtbar('buero',{veroeffentlicht:false}),true);
  assert.equal(sichtbar('bauherr',{...pub,veroeffentlicht:false}),false);
  assert.equal(sichtbar('bauherr',{...pub,fuer_bauherr:false}),false);
  assert.equal(sichtbar('fachplanung',{...pub,fuer_fachplanung:false}),false);
  assert.equal(sichtbar('fachplanung',pub),true);
  assert.equal(sichtbar('fremd',pub),false,'unbekannte Sicht sieht nichts');
});

test('Tür: Kosten nur, wenn der Bereich ausdrücklich eingeschaltet ist; die anderen Bereiche, bis man sie ausschaltet',()=>{
  assert.equal(bereichAn({bereiche:{}},'kosten','bauherr'),false);
  assert.equal(bereichAn({bereiche:{kosten:true}},'kosten','bauherr'),true);
  assert.equal(bereichAn({bereiche:{}},'plaene','bauherr'),true);
  assert.equal(bereichAn({bereiche:{plaene:false}},'plaene','bauherr'),false);
  assert.equal(bereichAn({bereiche:{plaene:false}},'plaene','buero'),true);
  const f=filtern({sicht:'bauherr',seite:{bereiche:{}},kosten:[{id:'k',datum:'2026-10-27',...pub}]});
  assert.deepEqual(f.kosten,[],'ohne Schalter keine Kosten');
  const g=filtern({sicht:'fachplanung',seite:{bereiche:{kosten:true}},kosten:[{id:'k',datum:'2026-10-27',...pub,fuer_fachplanung:false}]});
  assert.deepEqual(g.kosten,[],'Kosten für die Fachplanung nur, wenn der Stand es sagt');
});

test('Tür: ein unveröffentlichter Planstand nimmt seine Fassungen und Medien mit',()=>{
  const staende=[{id:'s1',datum:'2026-10-27',...pub},{id:'s2',datum:'2026-12-15',...pub,veroeffentlicht:false}];
  const plaene=[{id:'p1',titel:'Grundriss EG',sortierung:1},{id:'p2',titel:'Neu im Vorabzug',sortierung:2}];
  const indizes=[{id:'i1',plan_id:'p1',stand_id:'s1'},{id:'i2',plan_id:'p1',stand_id:'s2'},{id:'i3',plan_id:'p2',stand_id:'s2'}];
  const medien=[{id:'m1',art:'bild',stand_id:'s2',...pub},{id:'m2',art:'dokument',...pub},{id:'m3',art:'bild',...pub,veroeffentlicht:false}];
  const f=filtern({sicht:'bauherr',seite:{bereiche:{}},staende,plaene,indizes,medien,verlauf:[{id:'v',datum:'2026-11-01',...pub,fuer_bauherr:false}]});
  assert.deepEqual(f.staende.map(s=>s.id),['s1']);
  assert.deepEqual(f.plaene.map(p=>[p.id,p.indizes.map(i=>i.id)]),[['p1',['i1']]]);
  assert.deepEqual(f.medien.map(m=>m.id),['m2']);
  assert.deepEqual(f.verlauf,[]);
  const b=filtern({sicht:'buero',seite:{bereiche:{}},staende,plaene,indizes,medien});
  assert.equal(b.staende.length,2);assert.deepEqual(b.plaene.find(p=>p.id==='p1').indizes.map(i=>i.id),['i1','i2'],'Fassungen in der Reihenfolge der Planstände');
  assert.equal(b.medien.length,3);
});

test('Tür: Dateien nur für Freigegebenes; Terminplan ohne Notizen und Verantwortliche',()=>{
  const staende=[{id:'s1',...pub},{id:'s2',...pub,veroeffentlicht:false}];
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{}},art:'plan',eintrag:{stand_id:'s1'},staende}),true);
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{}},art:'plan',eintrag:{stand_id:'s2'},staende}),false);
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{dokumente:false}},art:'medium',eintrag:{art:'dokument',...pub},staende}),false);
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{}},art:'kosten',eintrag:pub,staende}),false);
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{kosten:true}},art:'kosten',eintrag:pub,staende}),true);
  assert.equal(dateiFreigegeben({sicht:'bauherr',seite:{bereiche:{}},art:'fremd',eintrag:pub,staende}),false);
  const t=termineAus({project:{name:'X',start:'2026-09-01',end:'2027-03-30'},groups:[{id:'g1',name:'Planung'}],tasks:[
    {id:1,name:'Intern',start:'2026-09-01',end:'2026-09-10',category:'qa',group:'g1',note:'nur intern',owner:'Büro'},
    {id:2,name:'Entscheidung',start:'2026-10-01',end:'2026-10-01',category:'ag',group:'g1',note:'x'},
    {id:3,name:'Abgabe',start:'2026-11-01',end:'2026-11-01',type:'milestone',category:'arch',group:'g1'}]},'bauherr');
  assert.deepEqual(t.vorgaenge.map(v=>v.name),['Entscheidung','Abgabe']);
  assert.ok(t.vorgaenge.every(v=>!('note' in v)&&!('owner' in v)));
  assert.equal(kleinPfad('a/b/x_v.jpg'),'a/b/x_v_k.jpg');assert.equal(kleinPfad('a.pdf'),null);
  assert.equal(downloadName('ordner/Plan: EG?.pdf'),'Plan_ EG_.pdf');
});

test('Tür: Startbilder in der gewählten Reihenfolge; Bauherrschaft und Fachplanung nur, was für sie veröffentlicht ist',()=>{
  const staende=[{id:'s1',...pub},{id:'s2',...pub,veroeffentlicht:false}];
  const medien=[{id:'a',art:'bild',...pub},{id:'b',art:'bild',...pub,veroeffentlicht:false},{id:'c',art:'video',...pub},
    {id:'d',art:'bild',...pub,stand_id:'s2'},{id:'e',art:'bild',...pub,fuer_bauherr:false},{id:'f',art:'bild',...pub}];
  const seite={startbilder:['f','b','a','c','d','e','x','a'],bereiche:{bilder:false}};
  assert.deepEqual(startbilderAus({sicht:'bauherr',seite,medien,staende}).map(m=>m.id),['f','a'],'auch wenn «Bilder» aus ist; keine Filme, nichts doppelt');
  assert.deepEqual(startbilderAus({sicht:'fachplanung',seite,medien,staende}).map(m=>m.id),['f','a','e']);
  assert.deepEqual(startbilderAus({sicht:'buero',seite,medien,staende}).map(m=>m.id),['f','b','a','d','e']);
  assert.deepEqual(startbilderAus({sicht:'bauherr',seite:{},medien,staende}),[]);
  const viele={startbilder:Array.from({length:20},(_,i)=>'n'+i)};
  assert.equal(startbilderAus({sicht:'buero',seite:viele,medien:viele.startbilder.map(id=>({id,art:'bild',...pub}))}).length,12);
});

test('Import: einmaliger Schlüssel, nur Pfade im Desktop der freigegebenen Projekte',async()=>{
  const B='aaaaaaaa-0000-4000-8000-000000000001',P1='aaaaaaaa-0000-4000-8000-000000000002',O='aaaaaaaa-0000-4000-8000-000000000003';
  const k={besitzer:B,projekte:[P1]};
  assert.equal(pfadErlaubt(`${B}/${P1}/${O}/1797-abc-Plan.pdf`,k),true);
  assert.equal(pfadErlaubt(`${B}/${P1}/vorschau/1797-abc-Plan_v.jpg`,k),true);
  assert.equal(pfadErlaubt(`${B}/${P1}/fremd/x.pdf`,k),false);
  assert.equal(pfadErlaubt(`${B}/aaaaaaaa-0000-4000-8000-000000000009/${O}/x.pdf`,k),false,'anderes Projekt');
  assert.equal(pfadErlaubt(`aaaaaaaa-0000-4000-8000-000000000008/${P1}/${O}/x.pdf`,k),false,'anderer Besitzer');
  assert.equal(pfadErlaubt(`${B}/${P1}/${O}/../x.pdf`,k),false);
  assert.equal(pfadErlaubt(`${B}/${P1}/${O}/Plan EG.pdf`,k),false,'Leerzeichen im Speicherpfad');
  assert.equal(pruefePfade([],k).fehler,'invalid_paths');
  assert.equal(pruefePfade(Array(61).fill(`${B}/${P1}/${O}/x.pdf`),k).fehler,'invalid_paths');
  assert.equal(schluesselForm('kurz'),false);assert.equal(schluesselForm('a'.repeat(64)),true);
  assert.equal(await sha256Hex('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('Migrationen: jede Tabelle von Pages mit RLS; ändern nur die Projektleitung; Zugriffe und Schlüssel nicht für die Seite',()=>{
  const m=read('supabase/migrations/20261217131500_office_pages_im_office.sql'),k=read('supabase/migrations/20261217141500_office_pages_kosten.sql');
  for(const t of ['office_pages_seiten','office_pages_staende','office_pages_plaene','office_pages_plan_indizes','office_pages_medien','office_pages_verlauf'])assert.match(m,new RegExp(`'${t}'`));
  assert.match(m,/for insert to authenticated\s+with check \(\(select private\.office_leads_project\(project_id\)\)\)/);
  assert.match(m,/using \(\(select private\.office_project_team_has_access\(project_id\)\) or \(select private\.office_leads_project\(project_id\)\)\)/);
  assert.match(m,/alter table public\.office_pages_zugriffe enable row level security;/);
  assert.match(m,/grant select on public\.office_pages_zugriffe to authenticated;/);
  assert.doesNotMatch(m,/grant [a-z, ]*insert[a-z, ]* on public\.office_pages_zugriffe/);
  assert.match(m,/alter table public\.office_pages_import_schluessel enable row level security;\nrevoke all on public\.office_pages_import_schluessel from public, anon, authenticated;/);
  assert.match(k,/alter table public\.office_pages_kosten enable row level security;/);
  assert.match(k,/fuer_fachplanung boolean not null default false/);
  assert.match(k,/"kosten":false/);
  const c=read('supabase/config.toml');
  assert.match(c,/\[functions\.pages-tuer\]\nverify_jwt = false/);assert.match(c,/\[functions\.pages-import\]\nverify_jwt = false/);
});

test('Migration der Startbilder: nur eine Spalte ergänzt, höchstens zwölf; die Tür gibt sie aus',()=>{
  const m=read('supabase/migrations/20261217150000_office_pages_startbilder.sql');
  assert.match(m,/add column if not exists startbilder uuid\[\] not null default '\{\}'::uuid\[\]/);
  assert.match(m,/check \(cardinality\(startbilder\) <= 12\)/);
  assert.doesNotMatch(m.replace(/--.*$/gm,''),/\b(drop|delete|truncate|update|insert)\b/i);
  const tuer=read('supabase/functions/pages-tuer/index.ts');
  assert.match(tuer,/const sb=startbilderAus\(\{sicht,seite:s,medien:md\.data\|\|\[\],staende:st\.data\|\|\[\]\}\);/);
});

test('Seite: Gestaltung aus den Tokens, nur öffentliche Schlüssel, Anmeldung nach Adresse, Kosten nur freigegeben',()=>{
  const html=read('pages/index.html'),js=read('pages/pages.js'),css=read('pages/pages.css'),tuer=read('supabase/functions/pages-tuer/index.ts');
  assert.match(html,/<link rel="stylesheet" href="\.\.\/shared\/minds-design-tokens\.css\?v=\d+">\n  <link rel="stylesheet" href="\.\.\/shared\/fenster\.css\?v=\d+">\n  <link rel="stylesheet" href="pages\.css\?v=\d+">/);
  assert.match(html,/<script src="\.\.\/office-config\.js\?v=1"><\/script>\n<script src="\.\.\/shared\/netz\.js\?v=\d+"><\/script>\n<script src="\.\.\/shared\/fenster\.js\?v=\d+"><\/script>\n<script src="\.\.\/shared\/supabase-client\.js\?v=office7"><\/script>\n<script src="\.\.\/kosten-rechnen\.js\?v=office10"><\/script>\n<script src="\.\.\/projekt-hub-kern\.js\?v=office5"><\/script>\n<script src="\.\.\/projektdokumente-kern\.js\?v=office18"><\/script>\n<script src="\.\.\/plan-dateiname\.js\?v=\d+"><\/script>\n<script src="\.\.\/shared\/projekt-team\.js\?v=\d+"><\/script>\n<script src="\.\.\/shared\/bildfarbe\.js\?v=\d+"><\/script>\n<script src="\.\.\/modell-ansicht\.js\?v=\d+"><\/script>\n<script src="\.\.\/modell-3d\.js\?v=\d+"><\/script>\n<script src="haus\.js\?v=\d+"><\/script>\n<script src="pages\.js\?v=\d+"><\/script>/);
  // Büro mit dem Client des Office: in der iPhone-App die Sitzung der App über die Brücke, nie von Pages abgemeldet
  assert.match(js,/const office=window\.MINDS_SUPABASE\|\|window\.supabase\.createClient\(CFG\.url,CFG\.key,\{auth:auth\(CFG\.storageKey\)\}\);\nconst BRUECKE=!!window\.WINDOW_NATIVE\?\.available;/);
  assert.match(js,/\$\('#abmelden'\)\.addEventListener\('click',async\(\)=>\{if\(BRUECKE&&konto\?\.art==='office'\)return;/);
  assert.match(js,/if\(e\.status===401&&BRUECKE&&konto\.art==='office'\)\{await office\.auth\.refreshSession\(\)/);
  assert.match(js,/\$\('#abmelden'\)\.classList\.toggle\('hidden',EINGEBETTET\|\|\(BRUECKE&&konto\?\.art==='office'\)\);/);
  assert.match(js,/\$\('#neuFenster'\)\.classList\.toggle\('hidden',!EINGEBETTET\|\|BRUECKE\);/);
  assert.match(html,/viewport-fit=cover/,'iPhone-App: die Leiste rückt unter die Statusleiste (env(safe-area-inset-top))');
  // Menü oben wie eine Website (Gari, 18.12.2026); keine Seitenleiste mehr, nichts zum Einklappen
  assert.match(html,/<header class="leiste" id="leiste">\n    <a class="marke-kopf" href="#start">Titus Bernhard <b>Architekten<\/b><\/a>/);
  assert.doesNotMatch(html+js+css,/leiste-zu|leisteKlapp|tba-pages-leiste|<aside/);
  // Gestaltung E (Gari, 21.12.2026: wie die Website des Büros): der aktive Bereich mit einer feinen Linie unterstrichen
  assert.match(css,/\.nav \.nav-item\[aria-current=page\]\{color:var\(--m-ink\);box-shadow:inset 0 -1px 0 var\(--m-ink\)\}/);
  assert.match(css,/@font-face\{font-family:"Barlow";font-style:normal;font-weight:400;font-display:swap;src:url\(fonts\/barlow-400\.woff2\)/,'Schrift des Büros, im Repo (keine Schrift von Google)');
  assert.doesNotMatch(html+css,/fonts\.googleapis|fonts\.gstatic/);
  assert.match(read('pages/fonts/OFL.txt'),/SIL Open Font License/);
  // Zwei Projekte (eine Bauherrschaft mit zwei Seiten): im Menü der Ort, damit gleiche Titel unterscheidbar sind
  assert.match(js,/p\.ort\|\|p\.phase\?`<br><span class="meta">\$\{esc\(\[p\.ort,p\.phase\]\.filter\(Boolean\)\.join\(' · '\)\)\}<\/span>`/);
  assert.match(js,/<p class="start-weitere">Weitere Projekte<\/p><div class="start-menue">\$\{andere\.map\(p=>`<button type="button" data-projekt=/,'am Telefon: die anderen Projekte unter dem Menü');
  assert.match(js,/const andere=konto\?\.art==='pages'\?projekte\.filter\(p=>p\.id!==projektId\):\[\];/,'nur für Zugänge von Pages, nicht für das Büro (Ansicht, Reiter im Office)');
  assert.match(js,/zeile=\[s\.ort,s\.phase\]/,'unter dem Namen zuerst der Ort');
  // Home-Bildschirm des iPhone: Symbol, Name und Manifest
  assert.match(html,/<meta name="apple-mobile-web-app-title" content="TBA Pages">/);
  assert.match(html,/<link rel="apple-touch-icon" href="apple-touch-icon\.png\?v=\d+">/);
  assert.match(html,/<link rel="icon" href="icon-32\.png\?v=\d+" sizes="32x32" type="image\/png">/);
  assert.match(html,/<link rel="manifest" href="manifest\.webmanifest\?v=\d+">/);
  const mf=JSON.parse(read('pages/manifest.webmanifest'));
  assert.equal(mf.start_url,'/pages/');assert.equal(mf.display,'standalone');assert.equal(mf.short_name,'TBA Pages');
  assert.match(css,/padding:calc\(6px \+ env\(safe-area-inset-top,0px\)\)/);
  // Im Office: Reiter «Pages» zeigt diese Seite; Zugänge über hub-office mit der Anmeldung des Office
  assert.match(js,/const EINGEBETTET=new URLSearchParams\(location\.search\)\.get\('im'\)==='office';/);
  assert.match(js,/const HUB='https:\/\/mmrteayudgywutghpdev\.supabase\.co\/functions\/v1\/hub-office'/);
  assert.match(js,/case 'zugaenge':return konto\?\.art==='office'&&ansichtAls==='buero';/);
  // Kontakt: die Geschäftsführung gehört zum Büro (buero.leitung) und kommt mit «Seite anlegen» auf jede neue Seite
  assert.match(js,/\$\{b\?\.leitung\?\.name\?person\(\{rolle:'Geschäftsführung',\.\.\.b\.leitung\}\):''\}\$\{\(k\.personen\|\|\[\]\)\.map\(person\)\.join\(''\)\}/);
  assert.match(js,/kontakt:vorlage\?\.buero\?\{buero:vorlage\.buero,personen:\[\]\}:\{\}/);
  assert.match(html,/if\(q\.get\('vorschau'\)\)location\.replace\('vorschau\.html'/);
  assert.match(html,/<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html+js+css,/service_role|sb_secret_/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g,''),/#[0-9a-fA-F]{3,8}\b|rgba?\(/,'Farben nur aus den Tokens');
  assert.match(js,/const c=mail\.endsWith\('@'\+CFG\.emailDomain\)\?office:pages;/);
  assert.match(js,/auth:auth\('tba-hub-auth-v1'\)/);
  assert.match(js,/const TUER=CFG\.url\+'\/functions\/v1\/pages-tuer';/);
  assert.match(js,/Was im Office noch in Arbeit ist, erscheint hier erst nach der Freigabe\./);
  assert.match(tuer,/if\(k\.art!=="pages"\)return;/,'Zugangsnachweis nur für Konten von Pages, nicht für Kolleginnen und Kollegen');
  assert.match(tuer,/const URSPRUENGE=new Set\(\["https:\/\/tbarchitekten\.github\.io"\]\);/);
});

test('Terminplan im Entwurf: in Pages nicht wählbar, die Tür zeigt ihn nur dem Büro',()=>{
  const seite=read('pages/pages.js'),tuer=read('supabase/functions/pages-tuer/index.ts');
  assert.match(seite,/select\('id,phase,updated_at,plan:state->project'\)/,'nur der Kopf des Plans, nicht der ganze Stand');
  assert.match(seite,/ew&&t\.id!==s\.terminplan_id\?' disabled':''/);
  assert.match(seite,/Entwurf, erst nach der Freigabe/);
  assert.match(tuer,/if\(tp&&tp\.project_id===pid&&\(buero\|\|tp\.state\?\.project\?\.entwurf!==true\)\)\{\n      termine=termineAus\(tp\.state,sicht\);/);
});

// Lücke 6 der Systemkarte (21.12.2026): Kosten direkt aus der Kostenberechnung, Planstände in die Liste «Ausgaben».
test('Kosten aus der Kostenberechnung: Summen je Kostengruppe der 1. Ebene, brutto mit der USt der KB, Offenes gezählt',async()=>{
  const {createRequire}=await import('node:module');const require=createRequire(import.meta.url);
  const HK=require('../projekt-hub-kern.js'),KR=require('../kosten-rechnen.js'),KS=require('../kosten-stand.js');
  const pos=(id,kg,menge,wert)=>({id,kg,titel:id,modus:'menge',menge,einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert}});
  const st={schema:KR.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},elemente:[],gruppen:{},
    katalog:[{kg:'300',titel:'Bauwerk (Test)'},{kg:'330',titel:'Wände (Test)'},{kg:'400',titel:'Technik (Test)'},{kg:'410',titel:'Wasser (Test)'},{kg:'500',titel:'Außen (Test)'}],
    positionen:[pos('a','330','100','250'),pos('b','410','10','1200'),pos('c','410','','10')]};
  const s=HK.kostenSummen(st,KR);
  assert.deepEqual(s.summen,[{kg:'300',titel:'Bauwerk (Test)',netto:25000,brutto:29750},{kg:'400',titel:'Technik (Test)',netto:12000,brutto:14280}],'ohne leere Kostengruppen');
  assert.equal(s.gesamtNetto,37000);assert.equal(s.gesamtBrutto,44030);
  assert.equal(s.offen,1,'die Position ohne Menge zählt nicht mit, wird aber gezählt');assert.equal(s.ohneAnsatz,1,'KG 500 ohne Ansatz');assert.equal(s.vollstaendig,false);
  assert.equal(HK.kostenSummen({...st,ustProzent:'7'},KR).gesamtBrutto,39590);
  assert.deepEqual(['LPH2','LPH 3','lph5','LPH6','LPH7','LPH8',''].map(HK.stufeDerPhase),['kostenschaetzung','kostenberechnung','kostenberechnung','kostenanschlag','kostenanschlag','kostenfeststellung','kostenberechnung']);
  assert.deepEqual([{stufe:'schaetzung'},{stufe:'fortschreibung'},{stufe:'feststellung'},{},null].map(s=>HK.stufeDesStands(s,'LPH3')),['kostenschaetzung','kostenberechnung','kostenfeststellung','kostenberechnung','kostenberechnung'],'was in der Kostenermittlung selbst steht, geht vor der Phase');
  assert.deepEqual(Object.keys(HK.STUFE_DES_STANDS),KS.STUFEN.map(x=>x.key));
  // Wie die Datenbank: höchstens 40 Summen, Stufen aus der Liste der Tabelle.
  const sql=read('supabase/migrations/20261217141500_office_pages_kosten.sql');
  for(const stufe of [...Object.values(HK.STUFE_DER_PHASE),...Object.values(HK.STUFE_DES_STANDS)])assert.match(sql,new RegExp("'"+stufe+"'"));
  // Die Seite: «jetzt festhalten» legt erst eine Fassung in der Kostenberechnung an; der Eintrag trägt sie, die Summen und die Freigabe.
  const seite=read('pages/pages.js');
  assert.match(seite,/office\.from\('office_kosten_versions'\)\.insert\(\{instance_id:kb\.id,label:\('Freigabe für Pages · '\+titel\)\.slice\(0,160\),state:frisch\.state,server_revision:frisch\.server_revision,created_by:uid\(\)\}\)/);
  assert.match(seite,/office\.from\('office_pages_kosten'\)\.insert\(\{project_id:projektId,titel,stufe:\$\('#fStufe'\)\.value,datum:stand,kosten_version_id:versionId,\n\s+summen:s\.summen,gesamt_netto:s\.gesamtNetto,gesamt_brutto:s\.gesamtBrutto/);
  assert.match(seite,/freigegeben_am:new Date\(\)\.toISOString\(\),freigegeben_von:uid\(\),\.\.\.sichtWerte\(\)\}\)/);
  assert.match(seite,/sichtFelder\(true,false,false\)/,'für die Fachplanung aus, nicht gleich veröffentlicht');
});

test('Planstand in die Liste «Ausgaben»: Empfänger aus der Sichtbarkeit, kein zweites Mal',()=>{
  const HK=globalThis.TBA_PROJEKT_HUB||null;
  return import('node:module').then(({createRequire})=>{
    const K=createRequire(import.meta.url)('../projekt-hub-kern.js');
    assert.deepEqual(K.ausgabeZeile({label:'Entwurf · Abgabe',datum:'2026-12-18',titel:['Grundriss EG (a)','Schnitt A-A (a)'],empfaenger:'Bauherrschaft und Fachplanung'}),
      {datum:'2026-12-18',anlass:'Pages: Entwurf · Abgabe',meilenstein:'',empfaenger:'Bauherrschaft und Fachplanung (Pages)',formate:'PDF',
        inhalt:'Grundriss EG (a) · Schnitt A-A (a)',versandweg:'Pages',nachweis:'Pages · Entwurf · Abgabe'});
    assert.equal(K.ausgabeZeile({label:'X',datum:'kein Datum',titel:[]}).empfaenger,'Bauherrschaft (Pages)','wie bisher im Projekt-Hub');
    assert.equal(K.ausgabeZeile({label:'X',datum:'kein Datum',titel:[]}).datum,'');
    const seite=read('pages/pages.js');
    assert.match(seite,/<button data-aktion="stand-ausgabe">In die Liste «Ausgaben»<\/button>/);
    assert.match(seite,/z\?\.daten\?\.nachweis===zeile\.nachweis&&String\(z\?\.daten\?\.datum\|\|''\)===zeile\.datum/,'nicht doppelt');
    assert.ok(!HK||HK);
  });
});

// Entscheidungen in Pages (Gari, 21.12.2026, 06:04: «la Bauherrschaft ve solo las decisiones «vorgelegt», con la
// pregunta, las variantes con sus Belege, la recomendación y el plazo; el interruptor viene apagado; el cliente puede
// marcar lo que prefiere («Bauherr wählt B am …»), pero «entschieden» siempre lo pone la Projektleitung»).
const DOKS=[{id:'d1',project_id:'p1',art:'entscheidungsliste'},{id:'d2',project_id:'p1',art:'klaerungsliste'}];
const EZ=(id,nr,status,extra={})=>({id,dokument_id:'d1',nr,daten:{status,thema:'Bodenbelag '+nr,frage:'Welcher Belag im Wohnen?',bis:'2027-01-15',
  vorgelegt_am:'2026-12-20',empfehlung:'B',begruendung:'Robuster bei Fußbodenheizung',herkunft:'Klärungsliste K-4',anlass:'Notiz nur fürs Büro',
  annahme:'Bis zur Entscheidung Variante A',fundstelle:'Protokoll 3',_romy:['frage'],
  optionen:[{id:'A',text:'Parkett',produkt:'Eiche geölt',kennwert:'180 €/m²',kennwert_quelle:'Kostenberechnung Fremdprojekt, Zeile 12',kennwert_beleg:'BKI 2024',
      menge:'100 m²',menge_quelle:'Kostenberechnung, Zeile 4',menge_beleg:'Kostenberechnung',kobe_ref:'pos-1',produkt_id:'prod-1',kosten:'Basis'},
    {id:'B',text:'Terrazzo',kennwert:'320 €/m²',menge:'100 m²',quelle:'Angebot vom 01.12.',termine:'+3 Wochen'},{id:'C',text:'  '}],...extra}});
const EZEILEN=[EZ('z1',1,'vorgelegt'),EZ('z2',2,'vorbereitet'),EZ('z3',3,'entschieden',{entscheidung:'B: Terrazzo',entscheider:'Bauherrschaft',entschieden_am:'2026-12-01'}),
  {...EZ('z4',4,'vorgelegt'),dokument_id:'d2'}];
// Fassungen der Varianten A und B, so wie sie vorgelegt sind (Befund von Dot, 21.12.2026: die Wahl gilt der Fassung).
const FA=fassungVon(EZ('z1',1,'vorgelegt').daten.optionen[0]),FB=fassungVon(EZ('z1',1,'vorgelegt').daten.optionen[1]);
const EWAHLEN=[{zeile_id:'z1',variante:'A',variante_text:'Parkett',wer:'Frau Muster',am:'2026-12-20T10:00:00Z',fassung:FA},
  {zeile_id:'z1',variante:'B',variante_text:'Terrazzo',wer:'Herr Muster',am:'2026-12-21T09:00:00Z',fassung:FB}];

test('Entscheidungen: Schalter aus, bis man ihn einschaltet; nur «vorgelegt», nur Bauherrschaft und Büro; nie Fundstellen oder Internes',()=>{
  assert.ok(BEREICHE.includes('entscheidungen')&&NUR_EINGESCHALTET.has('entscheidungen')&&NUR_EINGESCHALTET.has('kosten'));
  assert.equal(bereichAn({bereiche:{}},'entscheidungen','bauherr'),false,'aus, bis man ihn einschaltet');
  assert.equal(bereichAn({bereiche:{entscheidungen:true}},'entscheidungen','bauherr'),true);
  assert.deepEqual(entscheidungenAus({sicht:'bauherr',seite:{bereiche:{}},dokumente:DOKS,zeilen:EZEILEN,wahlen:EWAHLEN}),[]);
  const an={bereiche:{entscheidungen:true}};
  assert.deepEqual(entscheidungenAus({sicht:'fachplanung',seite:an,dokumente:DOKS,zeilen:EZEILEN,wahlen:EWAHLEN}),[],'die Fachplanung sieht keine');
  const l=entscheidungenAus({sicht:'bauherr',seite:an,dokumente:DOKS,zeilen:EZEILEN,wahlen:EWAHLEN});
  assert.deepEqual(l.map(e=>e.nr),['E-01'],'nur vorgelegt und nur aus der Entscheidungsliste');
  const e=l[0];
  assert.equal(e.thema,'Bodenbelag 1');assert.equal(e.frage,'Welcher Belag im Wohnen?');assert.equal(e.bis,'2027-01-15');
  assert.equal(e.empfehlung,'B');assert.equal(e.begruendung,'Robuster bei Fußbodenheizung');
  assert.deepEqual(e.optionen.map(o=>o.id),['A','B'],'eine Variante ohne Text fällt weg');
  assert.equal(e.optionen[0].beleg,'Kennwert: BKI 2024; Menge: Kostenberechnung');
  assert.equal(e.optionen[1].beleg,'Angebot vom 01.12.');assert.equal(e.optionen[1].termine,'+3 Wochen');
  assert.deepEqual(e.wahl,{variante:'B',text:'Terrazzo',wer:'Herr Muster',am:'2026-12-21T09:00:00Z',aktuell:true},'die neueste Wahl gilt (Kontrollfall: nichts geändert)');
  for(const o of e.optionen)assert.match(o.fassung,/^[0-9a-f]{16}$/,'jede Variante trägt ihre Fassung');
  assert.equal(e.optionen[1].fassung,FB);
  const json=JSON.stringify(l);
  for(const x of ['kennwert_quelle','menge_quelle','Fremdprojekt','Zeile','kobe_ref','pos-1','produkt_id','prod-1','herkunft','Klärungsliste','anlass',
    'Notiz nur','annahme','fundstelle','Protokoll','_romy','entscheider','entschieden'])assert.ok(!json.includes(x),'nicht ausgeben: '+x);
  // Das Büro sieht dieselben Karten, auch solange der Bereich für die Bauherrschaft aus ist.
  assert.deepEqual(entscheidungenAus({sicht:'buero',seite:{bereiche:{}},dokumente:DOKS,zeilen:EZEILEN,wahlen:EWAHLEN}).map(x=>x.id),['z1']);
});

test('Entscheidungen: wählen darf nur die Bauherrschaft, nur eine Variante einer vorgelegten Entscheidung dieses Projekts',()=>{
  const zeile=EZ('z1',1,'vorgelegt'),dok=DOKS[0],an={bereiche:{entscheidungen:true}};
  const ok={sicht:'bauherr',seite:an,dokument:dok,zeile,projekt:'p1',variante:'B',fassung:FB};
  assert.equal(wahlPruefen(ok),null);
  assert.equal(wahlPruefen({...ok,sicht:'fachplanung'}),'not_allowed');
  assert.equal(wahlPruefen({...ok,sicht:'buero'}),'not_allowed','das Büro trägt im Office ein, nicht in Pages');
  assert.equal(wahlPruefen({...ok,sicht:'buero_lesen'}),'not_allowed');
  assert.equal(wahlPruefen({...ok,seite:{bereiche:{}}}),'not_found','Bereich aus');
  assert.equal(wahlPruefen({...ok,projekt:'p2'}),'not_found','Zeile eines anderen Projekts');
  assert.equal(wahlPruefen({...ok,dokument:{...dok,art:'klaerungsliste'}}),'not_found');
  assert.equal(wahlPruefen({...ok,dokument:{...dok,id:'d9'}}),'not_found','Dokument passt nicht zur Zeile');
  assert.equal(wahlPruefen({...ok,zeile:null}),'not_found');
  for(const st of ['vorbereitet','entschieden','vertagt','entfällt'])assert.equal(wahlPruefen({...ok,zeile:{...zeile,daten:{...zeile.daten,status:st}}}),'not_open',st);
  assert.equal(wahlPruefen({...ok,variante:'C'}),'invalid_option','Variante ohne Text');
  assert.equal(wahlPruefen({...ok,variante:'Z'}),'invalid_option');
  assert.equal(wahlPruefen({...ok,variante:'A'.repeat(21)}),'invalid_option');
  assert.deepEqual(wahlEintrag({zeile,variante:'A',wer:'  Frau Muster '}),{variante:'A',variante_text:'Parkett · Eiche geölt',wer:'Frau Muster',fassung:FA,
    variante_daten:{text:'Parkett',produkt:'Eiche geölt',kennwert:'180 €/m²',menge:'100 m²',kosten:'Basis'}},'Nachweis ohne Belege, Quellen und Verweise');
  assert.deepEqual(wahlEintrag({zeile,variante:'B',wer:''}),{variante:'B',variante_text:'Terrazzo',wer:'Bauherrschaft',fassung:FB,
    variante_daten:{text:'Terrazzo',kennwert:'320 €/m²',menge:'100 m²',termine:'+3 Wochen'}});
});

// Befund von Dot (21.12.2026): «Die Wahl an den vorgelegten Stand binden, nicht nur an den Buchstaben. Ändert sich Produkt
// oder Preis, bisherige Rückmeldung als historisch anzeigen und B erneut wählbar machen. Auch bei einer vor der Änderung
// geöffneten Seite keine Wahl für den neuen Stand speichern. Kontrollfall: Ohne Änderung bleibt die Wahl erhalten.»
test('Entscheidungen: die Wahl gilt der vorgelegten Fassung, nicht nur dem Buchstaben',()=>{
  const dok=DOKS[0],an={bereiche:{entscheidungen:true}};
  const mitB=b=>{const z=EZ('z1',1,'vorgelegt');z.daten.optionen[1]={...z.daten.optionen[1],...b};return z};
  const ok={sicht:'bauherr',seite:an,dokument:dok,projekt:'p1',variante:'B'};
  // Kontrollfall: nichts geändert → die Wahl gilt, und dieselbe Fassung lässt sich wählen.
  assert.equal(wahlAktuell(mitB({}).daten,EWAHLEN[1]),true);
  assert.equal(wahlPruefen({...ok,zeile:mitB({}),fassung:FB}),null);
  // Was nur Belege und Leerraum betrifft, ändert nicht, was gewählt wurde.
  for(const b of [{quelle:'Angebot vom 05.12.'},{kennwert_beleg:'BKI 2025'},{kennwert_quelle:'andere Zeile'},{text:'  Terrazzo '},{menge:'100  m²'}]){
    assert.equal(wahlAktuell(mitB(b).daten,EWAHLEN[1]),true,JSON.stringify(b));
    assert.equal(wahlPruefen({...ok,zeile:mitB(b),fassung:FB}),null,JSON.stringify(b));
  }
  // Produkt, Preis, Beschreibung oder Folgen geändert → frühere Wahl; eine vorher geöffnete Seite speichert nichts.
  for(const b of [{text:'Terrazzo, geschliffen'},{produkt:'Terrazzo hell'},{produkt_id:'prod-9'},{kennwert:'350 €/m²'},{menge:'120 m²'},{betrag:'40.000 €'},
    {kosten:'teurer'},{termine:'+4 Wochen'},{qualitaet:'fugenlos'},{genehmigung:'keine'}]){
    const z=mitB(b);
    assert.equal(wahlAktuell(z.daten,EWAHLEN[1]),false,JSON.stringify(b));
    assert.equal(wahlPruefen({...ok,zeile:z,fassung:FB}),'fassung_geaendert','alte Seite: '+JSON.stringify(b));
    const neu=fassungVon(z.daten.optionen[1]);assert.notEqual(neu,FB);
    assert.equal(wahlPruefen({...ok,zeile:z,fassung:neu}),null,'die neue Fassung ist wieder wählbar');
    const l=entscheidungenAus({sicht:'bauherr',seite:an,dokumente:DOKS,zeilen:[z],wahlen:EWAHLEN});
    assert.equal(l[0].wahl.aktuell,false,'als frühere Rückmeldung');assert.equal(l[0].wahl.variante,'B');assert.equal(l[0].optionen[1].fassung,neu);
  }
  // Ohne Fassung (oder unlesbar) gilt eine Wahl nie; eine gelöschte Variante auch nicht.
  assert.equal(wahlAktuell(mitB({}).daten,{...EWAHLEN[1],fassung:null}),false);
  assert.equal(wahlAktuell(mitB({}).daten,{...EWAHLEN[1],fassung:'XYZ'}),false);
  assert.equal(wahlAktuell(mitB({}).daten,{...EWAHLEN[1],variante:'D'}),false);
  assert.equal(wahlPruefen({...ok,zeile:mitB({})}),'fassung_geaendert','ohne Fassung keine Wahl');
  assert.equal(wahlPruefen({...ok,zeile:mitB({}),fassung:FA}),'fassung_geaendert','die Fassung einer anderen Variante passt nicht');
});

test('Entscheidungen: Tür, Leser und Office rechnen die Fassung gleich',()=>{
  const PK=createRequire(import.meta.url)('../projektdokumente-kern.js');
  const proben=[{},{id:'A'},{text:'Parkett'},{text:'Ä ß € 😀',produkt:'Eiche'},{text:' a  b ',kennwert:'180 €/m²',menge:'100 m²'},{betrag:'32.000,00 €',kosten:'+',termine:'x'},
    {qualitaet:'q',genehmigung:'g',produkt_id:'p'},{text:null,produkt:undefined,menge:0},{text:'x'.repeat(5000)}];
  for(const o of proben){
    assert.equal(PK.fassungVon(o),FASSUNG.fassungVon(o),JSON.stringify(o).slice(0,80));
    assert.equal(fassungVon(o),FASSUNG.fassungVon(o));
    assert.match(FASSUNG.fassungVon(o),FASSUNG.FASSUNG_MUSTER);
  }
  assert.notEqual(FASSUNG.fassungVon({text:'a'}),FASSUNG.fassungVon({produkt:'a'}),'das Feld zählt, nicht nur der Text');
  assert.equal(FASSUNG.fassungVon({text:'a',quelle:'1',kennwert_beleg:'2'}),FASSUNG.fassungVon({text:'a'}),'Belege zählen nicht');
});

test('Entscheidungen: Beleg wie in der Entscheidungsvorlage (Kern der Projektdokumente)',()=>{
  const PK=createRequire(import.meta.url)('../projektdokumente-kern.js');
  for(const o of [{},{kennwert_beleg:'BKI'},{menge_beleg:'KB'},{quelle:'Angebot'},{kennwert_beleg:' a ',menge_beleg:' b ',quelle:' c ',kennwert_quelle:'X',menge_quelle:'Y'}])
    assert.equal(belegText(o),PK.belegText(o),JSON.stringify(o));
});

test('Entscheidungen: eigene Tabelle der Wahlen mit RLS, schreiben nur die Tür, die Entscheidungsliste bleibt unberührt',()=>{
  const m=read('supabase/migrations/20261221080000_office_pages_wahlen.sql'),ohne=m.replace(/--.*$/gm,'');
  assert.match(m,/alter table public\.office_pages_wahlen enable row level security;/);
  assert.match(m,/for select to authenticated\s+using \(\(select private\.office_project_team_has_access\(project_id\)\) or \(select private\.office_leads_project\(project_id\)\)\)/);
  assert.match(m,/revoke all on public\.office_pages_wahlen from public, anon, authenticated;\ngrant select on public\.office_pages_wahlen to authenticated;/);
  assert.doesNotMatch(ohne,/for (insert|update|delete|all) to/,'keine Schreibrechte für Konten');
  assert.doesNotMatch(ohne,/\b(drop|truncate)\b|delete from|alter table public\.office_projektdokument/i,'nichts Zerstörendes, die Listen bleiben unberührt');
  assert.match(m,/d\.project_id = new\.project_id and d\.art = 'entscheidungsliste'/);
  assert.match(m,/perform private\.office_ereignis\(new\.project_id, 'liste', 'geaendert'/);
  assert.match(m,/exception when others then\n    raise warning 'office_ereignis_pages_wahl: %', sqlerrm;/,'ein Fehler beim Ereignis hält die Wahl nie auf');
  const tuer=read('supabase/functions/pages-tuer/index.ts');
  assert.match(tuer,/if\(k\.art!=="pages"\)return \{status:403,body:\{error:"not_allowed"\}\};/,'nur Konten von Pages wählen');
  assert.match(tuer,/const fehler=wahlPruefen\(\{sicht:zugang\.sicht,seite:se,dokument:d,zeile:z,projekt:pid,variante,fassung\}\);/);
  assert.match(tuer,/!\/\^\[0-9a-f\]\{16\}\$\/\.test\(f\)\)return new Response\(JSON\.stringify\(\{error:"invalid_input"\}\)/,'die Seite muss die Fassung schicken');
  assert.match(tuer,/if\(letzte\?\.variante!==eintrag\.variante\|\|letzte\?\.fassung!==eintrag\.fassung\)\{/,'dieselbe Variante in neuer Fassung ist eine neue Wahl');
  assert.match(tuer,/select\("zeile_id,variante,variante_text,wer,am,fassung"\)/);
  // Die zweite Migration fügt nur hinzu.
  const m2=read('supabase/migrations/20261221100000_office_pages_wahlen_fassung.sql'),ohne2=m2.replace(/--.*$/gm,'');
  assert.match(m2,/add column fassung text check \(fassung is null or fassung ~ '\^\[0-9a-f\]\{16\}\$'\),/);
  assert.match(m2,/add column variante_daten jsonb check \(variante_daten is null or jsonb_typeof\(variante_daten\) = 'object'\);/);
  assert.doesNotMatch(ohne2,/\b(drop|truncate|delete|update|grant|revoke|policy)\b/i,'nur zwei neue Spalten, keine Rechte geändert');
  assert.match(tuer,/db\.from\("office_pages_wahlen"\)\.insert\(\{project_id:pid,zeile_id:zeileId,\.\.\.eintrag\}\)/);
  assert.doesNotMatch(tuer,/from\("office_projektdokument(e|_zeilen)"\)[^;]*\.(update|insert|upsert|delete)\(/,'die Tür ändert die Entscheidungsliste nie');
  assert.match(tuer,/\.eq\("daten->>status","vorgelegt"\)/);
  assert.match(tuer,/q\.searchParams\.set\("select","audience,name,display_name,projects\(office_project_id,status\)"\);/);
});

test('Entscheidungen: Seite mit eigenem Bereich, Wahl mit Rückfrage; im Office «Bauherr wählt B am …» und vorbelegter Dialog',()=>{
  const js=read('pages/pages.js'),html=read('pages/index.html'),pd=read('projektdokumente.js');
  assert.match(js,/\['termine','Termine'\],\['entscheidungen','Entscheidungen'\],\['fragen','Fragen'\],\['planlauf','Planlauf'\],\['kosten','Kosten'\]/);
  assert.match(js,/const NUR_EIN=\['kosten','entscheidungen','spielraum','fragen','planlauf'\];/);
  assert.match(js,/entscheidungen:sicht==='bauherr'&&an\('entscheidungen'\)\?\(roh\.entscheidungen\|\|\[\]\)\.map\(e=>an\('spielraum'\)\?e:\{\.\.\.e,spielraum:''\}\):\[\],/,'Vorschau wie die Tür: nur die Bauherrschaft');
  assert.match(js,/await tuer\('waehlen',\{projekt:projektId,zeile:zid,variante:vid,fassung:fassung\|\|''\}\)/);
  assert.match(js,/data-wahl="\$\{esc\(e\.id\)\}\|\$\{esc\(o\.id\)\}\|\$\{esc\(o\.fassung\|\|''\)\}"/,'die Seite schickt die Fassung mit, die sie zeigt');
  assert.match(js,/gewaehlt=aktuell&&w\.variante===o\.id/,'«Ihre Wahl» nur für die vorgelegte Fassung');
  assert.match(js,/Ihre frühere Wahl: Variante/);assert.match(js,/Diese Variante hat das Büro inzwischen geändert\. Bitte sehen Sie sie sich noch einmal an\./);
  assert.match(js,/Ihre Wahl geht an das Büro\. Verbindlich wird die Entscheidung, wenn die Projektleitung sie einträgt/);
  assert.match(js,/'Bauherr wählt'/);
  assert.match(html,/<section id="v-entscheidungen" class="hidden ansicht"><div id="entscheidungen" class="lesbar"><\/div><\/section>/);
  assert.match(pd,/sb\.from\('office_pages_wahlen'\)\.select\('zeile_id,variante,variante_text,wer,am,fassung'\)/);
  assert.match(pd,/const t='Bauherr wählt '\+w\.variante\+' am '\+am;/);
  assert.match(pd,/return !!o&&\/\^\[0-9a-f\]\{16\}\$\/\.test\(f\)&&K\.fassungVon\(o\)===f;/);
  assert.match(pd,/const t='Frühere Wahl: '\+w\.variante\+' am '\+am;/);
  assert.match(pd,/wo=w&&wahlGilt\(z,w\)&&!String\(d\.entscheidung\|\|''\)\.trim\(\)/,'eine frühere Wahl wird nicht vorgeschlagen');
  assert.doesNotMatch(read('projektdokumente.css'),/^\.pd-wahl\{display:inline-block/m,'die Klasse der Projektwahl bleibt unberührt');
  assert.match(pd,/'Bauherrschaft \(Wahl in Pages'/,'der Dialog schlägt die Wahl vor; speichern muss die Projektleitung');
});


// Der Spielraum einer Entscheidung und die Fragen (23.12.2026).
const TPLAN=(x={},id='plan-0001')=>({id,phase:'LPH8',state:{project:{start:'2027-01-04',end:'2027-02-12',calendar:{nonWorkingDates:[]},...x},tasks:[{id:'e',name:'Entscheidung Bauherrschaft: Boden',type:'milestone',start:'2027-01-15',end:'2027-01-15',dependencies:[]},
  {id:'v',name:'Boden vergeben',type:'task',start:'2027-01-20',end:'2027-02-02',dependencies:[{pred:'e',rel:'EA',lagDays:0}]},{id:'b',name:'Bezug',type:'milestone',start:'2027-02-12',end:'2027-02-12',dependencies:[{pred:'v',rel:'EA',lagDays:8}]}]}});
test('Entscheidungen: Tag und Spielraum aus dem freigegebenen Terminplan; der Spielraum nur mit eigenem Schalter',()=>{
  const an={bereiche:{entscheidungen:true}},mit={bereiche:{entscheidungen:true,spielraum:true}},z=x=>EZ('z1',1,'vorgelegt',{bis:'',termin:'plan-0001/e',festliegt:'Die Fußbodenheizung richtet sich danach.',...x}),
    l=(sicht,seite,plaene,x)=>entscheidungenAus({sicht,seite,dokumente:DOKS,zeilen:[z(x)],plaene,heute:'2026-12-23'})[0];
  assert.ok(NUR_EINGESCHALTET.has('spielraum'));const e=l('bauherr',an,[TPLAN()]);assert.deepEqual([e.bis,e.spielraum,e.festliegt],['2027-01-15','','Die Fußbodenheizung richtet sich danach.']);
  const s=l('bauherr',mit,[TPLAN()]).spielraum;assert.match(s,/^Entscheiden Sie bis 15\.01\.2027, bleibt alles wie geplant\. .* nach dem \d\d\.01\.2027 verschiebt sich auch «Bezug» \(geplant am 12\.02\.2027\)\.$/);assert.doesNotMatch(s,/Arbeitstag|Puffer/);
  assert.equal(l('buero',an,[TPLAN()]).spielraum,s,'das Büro sieht ihn vorher');
  // Ein Entwurf gilt für niemanden, auch nicht für den Tag; ohne Terminplan gilt, was eingetragen ist.
  for(const sicht of ['bauherr','buero'])assert.deepEqual([l(sicht,mit,[TPLAN({entwurf:true})]).bis,l(sicht,mit,[TPLAN({entwurf:true})]).spielraum],['','']);assert.deepEqual([l('bauherr',mit,[],{bis:'2027-01-20'}).bis,l('bauherr',mit,[],{bis:'2027-01-20'}).spielraum],['2027-01-20','']);
  assert.ok(!JSON.stringify(e).includes('plan-0001'),'keine Kennungen aus dem Terminplan');
});
const FR=(id,an,x={})=>({id,project_id:'p1',an,frage:'Frage '+id,von:an==='buero'?'Frau Muster':'Anna Büro',von_id:'u-geheim',am:'2026-12-2'+id.slice(1)+'T10:00:00Z',bis:null,zeile_id:null,antwort:null,antwort_von:null,antwort_von_id:null,antwort_am:null,zurueck_am:null,...x});
const KL=(id,nr,daten)=>({id,nr,daten:{sachverhalt:'Klärung '+nr,verantwortlich:'AG',status:'offen',frist:'',loesung:'intern: teuer',...daten}});
test('Fragen: aus, bis man sie einschaltet; die Bauherrschaft sieht ihre und die gestellten, das Büro auch, was noch nicht gestellt ist',()=>{
  const an={bereiche:{fragen:true}},fragen=[FR('f1','buero',{zeile_id:'k1'}),FR('f2','bauherr',{zeile_id:'k2',bis:'2027-01-15',antwort:'Ja.',antwort_von:'Frau Muster',antwort_am:'2026-12-23T08:00:00Z'}),FR('f3','bauherr',{zeile_id:'k3',zurueck_am:'2026-12-23T09:00:00Z'})],
    zeilen=[KL('k1',1,{verantwortlich:'ARCH',loesung:'Im März.'}),KL('k2',2,{status:'in Klärung'}),KL('k3',3),KL('k4',4,{frist:'2027-01-08'}),KL('k5',5,{status:'gelöst'}),KL('k6',6,{verantwortlich:'TWP'})];
  assert.ok(BEREICHE.includes('fragen')&&NUR_EINGESCHALTET.has('fragen'));for(const sicht of ['bauherr','buero_lesen','fachplanung'])assert.deepEqual(fragenAus({sicht,seite:{bereiche:{}},fragen,zeilen}),{fragen:[],offen:[]},sicht);
  assert.deepEqual(fragenAus({sicht:'fachplanung',seite:an,fragen,zeilen}),{fragen:[],offen:[]},'die Fachplanung hat ihre Fragenliste');
  const b=fragenAus({sicht:'bauherr',seite:an,fragen,zeilen});assert.deepEqual(b.fragen.map(f=>[f.id,f.an,f.bis,f.antwort]),[['f2','bauherr','2027-01-15','Ja.'],['f1','buero','','']],'eine zurückgenommene sieht sie nicht');assert.deepEqual(b.offen,[]);
  assert.doesNotMatch(JSON.stringify(b),/zeile_id|status|geheim|intern|Klärung \d|zurueck/,'nichts aus der Klärungsliste');
  const o=fragenAus({sicht:'buero',seite:{bereiche:{}},fragen,zeilen});assert.deepEqual(o.fragen.map(f=>[f.id,f.nr,f.status]),[['f3',3,'offen'],['f2',2,'in Klärung'],['f1',1,'offen']]);assert.deepEqual(o.offen,[{zeile:'k4',nr:4,frage:'Klärung 4',bis:'2027-01-08'},{zeile:'k3',nr:3,frage:'Klärung 3',bis:''}],'nur was an der Bauherrschaft hängt, offen ist und nicht gestellt; das Dringende zuerst');
  assert.deepEqual(o.fragen.map(f=>f.loesung),[undefined,undefined,'Im März.'],'zur Frage der Bauherrschaft die Lösung aus der Liste, als Vorschlag für die Antwort');assert.doesNotMatch(JSON.stringify(o),/geheim|intern/);
});
test('Fragen: Tür und Datenbank; die Bauherrschaft schreibt nur über die Service-Rolle, das Büro nur als Projektleitung',()=>{
  assert.deepEqual([['zu_viele',429],['bereich_aus',404],['schon_beantwortet',409],['antwort_laenge',400],['anderes',500]].map(([m])=>frageFehler({message:m})[0]),[429,404,409,400,500]);
  const tuer=read('supabase/functions/pages-tuer/index.ts'),m=read('supabase/migrations/20261223100000_office_pages_fragen.sql'),ohne=m.replace(/--.*$/gm,'');
  assert.match(tuer,/if\(k\.art!=="pages"\|\|zugang\.sicht!=="bauherr"\)return \{status:403,body:\{error:"not_allowed"\}\};/);assert.doesNotMatch(tuer,/from\("office_pages_fragen"\)[^;]*\.(update|insert|upsert|delete)\(/);assert.match(tuer,/buero\?\{fragen_offen:fragen\.offen\}:\{\}/);
  assert.match(m,/alter table public\.office_pages_fragen enable row level security;/);assert.match(m,/revoke all on public\.office_pages_fragen from public, anon, authenticated;\ngrant select on public\.office_pages_fragen to authenticated;/);assert.doesNotMatch(ohne,/for (insert|update|delete|all) to|\b(drop|truncate)\b|delete from/i);
  for(const f of ['office_pages_bauherr_fragt','office_pages_bauherr_antwortet']){assert.match(m,new RegExp('revoke all on function public\\.'+f+'\\([^)]*\\) from public, anon, authenticated;\\ngrant execute on function public\\.'+f+'\\([^)]*\\) to service_role;'),f)}
  for(const f of ['office_pages_frage_stellen','office_pages_frage_beantworten','office_pages_frage_zurueck']){assert.match(m,new RegExp('grant execute on function public\\.'+f+'\\([^)]*\\) to authenticated;'),f);const i=m.indexOf('create function public.'+f);assert.match(m.slice(i,m.indexOf('end $$;',i)),/private\.office_leads_project\(/,f)}
  for(const fn of m.match(/create function [\s\S]*?\$\$;/g))assert.match(fn,/security definer set search_path = ''|immutable set search_path = ''/);
});

// Termine wie im Office (Gari, 21.12.2026: «es más difícil hacer que aparezca algo diferente a reproducir el mismo que ya
// tenemos en Office»): die Tür liefert den Plan im Format des Office, nur mit dem, was die Sicht sehen darf; Pages zeigt
// terminplan.html selbst, nur lesen, und schickt den Stand nur an diesen Rahmen.
test('Termine: derselbe Terminplan wie im Office, gefiltert für die Sicht, ohne Verantwortliche und Notizen',async()=>{
  const {terminplanAus}=await import('../supabase/functions/pages-tuer/logik.mjs');
  const STATE={project:{name:'T',projectName:'Testhaus',projectNumber:'0000',phase:'LPH3',start:'2027-01-04',end:'2027-06-30',standDate:'2027-01-04',
      standLabel:'v1',entwurf:false,ausKostenberechnung:{id:'kb1'},anker:{planId:'x'},calendar:{nonWorkingDates:['2027-04-05','kein Datum']},geheim:'nein'},
    groups:[{id:'g1',wbs:'1',name:'Planung',category:'arch',collapsed:true},{id:'g2',wbs:'2',name:'Intern'}],
    tasks:[{id:1,name:'Entscheidung Fassade',start:'2027-01-10',end:'2027-01-20',category:'ag',group:'g1',owner:'Frau Muster',note:'nur intern',progress:40,
        dependencies:[{pred:2,rel:'EA',lagDays:0},{pred:3,rel:'AA',lagDays:2}]},
      {id:2,name:'Interne Prüfung',start:'2027-01-05',end:'2027-01-08',category:'qa',group:'g2',owner:'Herr Muster'},
      {id:3,name:'Abgabe Entwurf',start:'2027-03-01',end:'2027-03-01',type:'milestone',category:'arch',group:'g1',critical:true},
      {id:4,name:'Ohne Datum',category:'ag',group:'g1'}]};
  const b=terminplanAus(STATE,'bauherr');
  assert.deepEqual(b.tasks.map(t=>t.name),['Entscheidung Fassade','Abgabe Entwurf'],'nur ag/bau und Meilensteine, nur mit Datum');
  assert.deepEqual(b.tasks[0].dependencies,[{pred:3,rel:'AA',lagDays:2}],'Abhängigkeiten nur zwischen sichtbaren Vorgängen');
  assert.deepEqual(b.groups,[{id:'g1',wbs:'1',name:'Planung',category:'arch',collapsed:false}],'nur Gruppen mit sichtbaren Vorgängen; ihre Art färbt den Sammelbalken wie im Office');
  assert.deepEqual(terminplanAus(STATE,'buero').groups[1],{id:'g2',wbs:'2',name:'Intern',collapsed:false},'ohne Art keine Art');
  assert.deepEqual(b.project,{name:'T',projectName:'Testhaus',projectNumber:'0000',phase:'LPH3',start:'2027-01-04',end:'2027-06-30',standDate:'2027-01-04',
    standLabel:'v1',calendar:{nonWorkingDates:['2027-04-05']}},'nur Kopfdaten, keine Verweise auf andere Pläne oder die Kostenberechnung');
  const json=JSON.stringify(terminplanAus(STATE,'buero'));
  for(const x of ['owner','Frau Muster','Herr Muster','note','nur intern','progress','ausKostenberechnung','anker','geheim','entwurf'])assert.ok(!json.includes(x),'nie: '+x);
  assert.match(json,/Interne Prüfung/,'das Büro sieht alle Vorgänge');
  assert.equal(terminplanAus(STATE,'fachplanung').tasks.length,2);assert.equal(terminplanAus(null,'bauherr'),null);
  const tp=read('terminplan.html'),js=read('pages/pages.js'),tuer=read('supabase/functions/pages-tuer/index.ts');
  assert.match(tp,/const IN_PAGES=params\.get\('pages'\)==='1'&&window\.parent!==window;/);
  assert.match(tp,/if\(e\.origin!==location\.origin\|\|e\.source!==window\.parent\|\|e\.data\?\.typ!=='tba-pages-terminplan'\)return;/,'nur der Rahmen darüber, gleicher Ursprung');
  assert.match(tp,/canEdit=false;remoteReady=false;lesen=true;/,'nur lesen, nie speichern');
  assert.match(tp,/\}else loadRemoteData\(\)\.catch\(/,'in Pages nichts aus der Datenbank');
  assert.match(tp,/function saveUIState\(\)\{\n    if\(IN_PAGES\)return;/,'Pages ändert nie die Ansicht im Office');
  assert.match(js,/f\.contentWindow\.postMessage\(\{typ:'tba-pages-terminplan',state:P\.terminplan\},location\.origin\)/);
  assert.match(js,/if\(f&&e\.source===f\.contentWindow\)tpSenden\(\)/);
  assert.match(js,/src="\.\.\/terminplan\.html\?pages=1"/);
  assert.match(tuer,/terminplan=terminplanAus\(tp\.state,sicht\);/);
  assert.match(tuer,/termine,terminplan\}\};/);
  // Kritischer Weg wie im Office, auf dem ganzen Plan gerechnet: «Entscheidung» ist kritisch, weil die interne Prüfung danach
  // (für die Bauherrschaft unsichtbar) bis zur Abgabe reicht; auf dem Ausschnitt hätte sie 5 AT Puffer.
  const NETZ={project:{name:'T',start:'2027-01-04',end:'2027-01-15'},groups:[{id:'g1',wbs:'1',name:'Planung',category:'ag'}],
    tasks:[{id:'b',name:'Entscheidung',start:'2027-01-04',end:'2027-01-08',category:'ag',group:'g1'},
      {id:'x',name:'Interne Prüfung',start:'2027-01-08',end:'2027-01-15',category:'qa',group:'g1',dependencies:[{pred:'b',rel:'EA',lagDays:0}]},
      {id:'c',name:'Freigabe',start:'2027-01-04',end:'2027-01-05',category:'ag',group:'g1'},
      {id:'m',name:'Abgabe',start:'2027-01-15',end:'2027-01-15',type:'milestone',category:'arch',group:'g1',
        dependencies:[{pred:'x',rel:'EA',lagDays:0},{pred:'c',rel:'EA',lagDays:0}]}]};
  const nb=terminplanAus(NETZ,'bauherr');
  assert.deepEqual(nb.tasks.map(t=>t.id+':'+!!t.netzKritisch),['b:true','c:false','m:true'],'kritischer Weg wie im Office');
  assert.equal(globalThis.TBATerminplanPlanning.analyze({project:NETZ.project,groups:nb.groups,tasks:nb.tasks}).byId.b.critical,false,
    'auf dem Ausschnitt wäre er ein anderer');
  assert.ok(!/Puffer|Float/i.test(JSON.stringify(nb)),'keine Puffer');
  assert.match(tp,/if\(!IN_PAGES\)window\.OfficePlanFeatures\?\.mount\(\{/,'in Pages kein Netzplan auf dem Ausschnitt');
  assert.match(tp,/if\(IN_PAGES\)pagesNetzMarken\(\);/);
});

// Planlauf der Fachplanung (23.12.2026; Edgar Martínez, 17.12.2026: «Planlauf … en Pages: sí, pero solo a partir de la LPH 3»).
const PLAN3={phase:'LPH3',state:{project:{start:'2027-01-04',end:'2027-06-30'},tasks:[{id:'m3',name:'M03 Beiträge zum Arbeitsstand 01',type:'milestone',start:'2027-01-29',end:'2027-01-29'}]}};
test('Planlauf: aus, bis man ihn einschaltet; jede Disziplin sieht nur ihren, die Bauherrschaft keinen, das Büro alle',()=>{
  assert.ok(BEREICHE.includes('planlauf')&&NUR_EINGESCHALTET.has('planlauf'));
  const an={bereiche:{planlauf:true}},S='11111111-0000-4000-8000-000000000001',
    zeilen=[{id:'z1',daten:{disziplin:'TWP',umfang01:'Deckenstärken, Stützenraster',erwartet01:'M03',erwartet_end:'2027-04-30',umfang_end:'Pläne mit Index'}},{id:'z2',daten:{disziplin:'HLS',umfang01:'Schächte',erwartet01:'M03',eingang01:'2027-01-20'}}],
    beitraege=[{id:'b1',disziplin:'TWP',art:'arbeitsstand',ergebnis:'',nachricht:'Bitte prüfen',von:'Tina Trag',mail:'t@example.org',dateien:[{name:'Decke.pdf',pfad:'geheim/1-Decke.pdf'}],status:'da',am:'2027-01-20T09:00:00Z'},
      {id:'b2',disziplin:'HLS',art:'arbeitsstand',ergebnis:'',nachricht:'',von:'Hans Heiz',mail:'h@example.org',dateien:[{name:'Schacht.pdf'}],status:'uebernommen',eingang_id:'e2',am:'2027-01-19T09:00:00Z'},
      {id:'b3',disziplin:'HLS',art:'rueckmeldung',ergebnis:'stimmt',stand_id:S,nachricht:'',von:'Hans Heiz',mail:'h@example.org',dateien:[],status:'uebernommen',am:'2027-01-18T09:00:00Z'},{id:'b4',disziplin:'TWP',art:'endstand',status:'laedt',mail:'t@example.org',von:'Tina Trag',dateien:[],am:'2027-01-21T09:00:00Z'}],
    eingaenge=[{id:'e2',status:'eingegangen',eingetragen_am:'2027-01-20T12:00:00Z',inhalt:{fehlt:['Schemata']}}],staende=[{id:S,titel:'Vorabzug 01',art:'vorabzug',datum:'2027-01-12',...pub},{id:'s0',titel:'Intern',art:'vorabzug',datum:'2027-01-15',veroeffentlicht:false,fuer_bauherr:true,fuer_fachplanung:true}],
    fuer=(sicht,mehr={})=>planlaufAus({sicht,seite:an,zeilen,beitraege,eingaenge,staende,tag:x=>tagAus(x,[PLAN3]),...mehr});
  for(const sicht of ['bauherr','fachplanung'])assert.equal(planlaufAus({sicht,seite:{bereiche:{}},zeilen,beitraege}),null,sicht);assert.equal(fuer('bauherr'),null,'die Bauherrschaft nie');
  const t=fuer('fachplanung',{meine:'TWP',mail:'t@example.org'});
  assert.deepEqual(t.offen,[{disziplin:'TWP',art:'arbeitsstand',umfang:'Deckenstärken, Stützenraster',bis:'2027-01-29',da:'',geschickt:true},{disziplin:'TWP',art:'endstand',umfang:'Pläne mit Index',bis:'2027-04-30',da:'',geschickt:false}],'der Tag kommt aus dem Terminplan');
  assert.deepEqual([t.pruefen,t.beitraege.map(b=>[b.id,b.status,b.dateien])],[{stand_id:S,titel:'Vorabzug 01',datum:'2027-01-12'},[['b1','da',['Decke.pdf']]]],'nur Veröffentlichtes, nur ihre Disziplin, nichts halb Geladenes');
  assert.doesNotMatch(JSON.stringify(t),/geheim|example\.org|Schächte|Hans/,'keine Pfade, keine Adressen, nichts von anderen');
  const h=fuer('fachplanung',{meine:'HLS',mail:'h@example.org'});assert.equal(h.pruefen,null,'dazu hat sie sich schon geäußert');assert.deepEqual([h.offen[0].da,h.beitraege[0].eingetragen,h.beitraege[0].fehlt],['2027-01-20','2027-01-20',['Schemata']]);
  // Wer noch nie etwas geschickt hat, dessen Disziplin kennt das Office nicht: Er wählt sie; bis dahin steht dort nichts von anderen.
  const neu=fuer('fachplanung',{meine:'',mail:'neu@example.org'});assert.deepEqual([neu.meine,neu.offen,neu.beitraege,neu.disziplinen.length],['',[],[],Object.keys(DISZIPLIN).length]);
  // Hat sie sich schon geäußert, fragt Pages nicht noch einmal, auch bevor das Büro es übernommen hat.
  const eben=fuer('fachplanung',{meine:'',mail:'n@example.org',beitraege:[{id:'b9',disziplin:'BPH',art:'rueckmeldung',ergebnis:'stimmt',stand_id:S,nachricht:'',von:'Nora',mail:'n@example.org',dateien:[],status:'da',am:'2027-01-21T09:00:00Z'},...beitraege]});assert.deepEqual([eben.pruefen,eben.offen,eben.beitraege.map(x=>x.id)],[null,[],['b9']]);
  const b=fuer('buero');assert.deepEqual([b.offen.length,b.beitraege.map(x=>x.id),b.pruefen],[3,['b1','b2','b3'],null]);
  // Übernommen, aber noch nicht eingetragen: weiter «wird geprüft». Wieder herausgenommen: nicht übernommen.
  const halb=fuer('fachplanung',{meine:'HLS',zeilen:[{id:'z2',daten:{disziplin:'HLS',umfang01:'Schächte',erwartet01:'M03'}}],eingaenge:[{id:'e2',status:'entwurf',inhalt:{fehlt:['Intern']}}]});assert.deepEqual([halb.offen[0].geschickt,halb.beitraege[0].status,halb.beitraege[0].fehlt],[true,'uebernommen',[]]);
  const weg=fuer('fachplanung',{meine:'HLS',eingaenge:[]});assert.deepEqual([weg.beitraege[0].status,weg.beitraege[1].status],['verworfen','uebernommen']);
});
test('Planlauf: Die Disziplin eines Zugangs sagt das Büro, mit dem, was es übernommen oder eingetragen hat',()=>{
  const b=(disziplin,status,am,eingang_id=null)=>({disziplin,status,am,eingang_id});
  assert.equal(disziplinAus(),'');assert.equal(disziplinAus([b('TWP','laedt','2027-01-21T09:00:00Z'),b('TWP','da','2027-01-20T09:00:00Z'),b('TWP','verworfen','2027-01-19T09:00:00Z')],[{id:'e1',disziplin:'TWP',status:'entwurf',datum:'2027-01-20'}]),'','was noch wartet, zählt nicht');
  assert.equal(disziplinAus([b('ELT','da','2027-01-22T09:00:00Z'),b('HLS','uebernommen','2027-01-20T09:00:00Z')]),'HLS');assert.equal(disziplinAus([],[{id:'e1',disziplin:'Tragwerk',status:'eingegangen',datum:'2027-01-20'}]),'TWP');
  assert.equal(disziplinAus([b('TWP','uebernommen','2027-01-20T09:00:00Z','e2')],[{id:'e2',disziplin:'BPH',status:'eingegangen',datum:'2027-01-20'}]),'BPH','beim Eintragen berichtigt');
  assert.equal(disziplinAus([b('HLS','uebernommen','2027-01-20T09:00:00Z')],[{id:'e3',disziplin:'ELT',status:'eingegangen',datum:'2027-02-03'}]),'ELT','das Neueste gilt');
});
test('Planlauf: Dateien mit Regeln, Pfade ohne Sonderzeichen, und erst «da», wenn alles oben ist; die Disziplinen wie im Austausch',()=>{
  const d=dateienPruefen([{name:'Pläne/Decke über EG.pdf',groesse:10},{name:'decke über eg.PDF',groesse:11}],'o');assert.deepEqual(d.dateien.map(x=>x.name),['Decke über EG.pdf','decke über eg (2).PDF'],'gleichnamige ersetzen sich nicht');
  for(const x of d.dateien)assert.match(x.pfad,/^o\/\d+-[A-Za-z0-9._-]+$/);assert.equal(dateienPruefen([{name:'..\\..\\x.pdf',groesse:1}],'o').dateien[0].pfad,'o/1-x.pdf');
  assert.deepEqual([[{name:'a.exe',groesse:1}],[{name:'a.pdf',groesse:MAX_DATEI+1}],[{name:'a.pdf',groesse:0}],[{name:'',groesse:1}],Array.from({length:41},(_,i)=>({name:i+'.pdf',groesse:1})),Array.from({length:8},(_,i)=>({name:i+'.pdf',groesse:4e7})),'x'].map(l=>dateienPruefen(l,'o').fehler),['dateiart','zu_gross','eingabe','eingabe','zu_viele_dateien','zu_gross','eingabe']);
  const oben=[{name:d.dateien[0].pfad.slice(2),metadata:{size:10}},{name:d.dateien[1].pfad.slice(2),metadata:{size:3}}];assert.deepEqual(angekommen(d.dateien,oben),['decke über eg (2).PDF'],'halb oben ist nicht da');oben[1].metadata.size=11;assert.deepEqual(angekommen(d.dateien,oben),[]);
  const E=createRequire(import.meta.url)('../eingang-kern.js');assert.deepEqual(DISZIPLIN,Object.fromEntries(E.FACH.map(k=>[k,E.NAME[k]])),'dieselben Disziplinen');for(const x of ['TGA','BGR','hls','Tragwerk','ALLE','',null])assert.equal(disziplinCode(x),x==='Tragwerk'?'TWP':E.FACH.includes(E.code(x))?E.code(x):'','wie eingang-kern.js: '+x);
  assert.deepEqual([beitragTitel({disziplin:'TWP',art:'arbeitsstand'}),beitragTitel({disziplin:'HLS',art:'rueckmeldung',ergebnis:'vorbehalt'},'Vorabzug 01')],['Tragwerk: Arbeitsstand 01','Haustechnik: Vorbehalt zu Vorabzug 01']);
});
test('Planlauf: Tür und Datenbank; die Fachplanung schickt nur über die Service-Rolle, die Dateien holt nur das Projektteam',()=>{
  const tuer=read('supabase/functions/pages-tuer/index.ts'),sql=read('supabase/migrations/20261223130000_office_pages_planlauf.sql'),nur=/if\(k\.art!=="pages"\|\|zugang\.sicht!=="fachplanung"\)return \{status:403/g;
  assert.equal(tuer.match(nur).length,2,'ankündigen und abschließen: nur ein Zugang der Fachplanung');assert.match(tuer,/if\(!zugang\|\|k\.art!=="office"\)return \{status:403,body:\{error:"no_access"\}\};\n  const \{data:b\}=await db\.from\("office_pages_beitraege"\)\.select\("id,status,dateien"\)/);
  assert.match(tuer,/createSignedUploadUrl\(d\.pfad,\{upsert:true\}\)/);assert.match(tuer,/if\(!\["uebernommen","verworfen"\]\.includes\(b\.status\)\)return \{status:409/,'aufgeräumt wird erst danach');
  assert.match(sql,/alter table public\.office_pages_beitraege enable row level security;\nrevoke all on public\.office_pages_beitraege from public, anon, authenticated;\ngrant select on public\.office_pages_beitraege to authenticated;/);
  for(const f of ['beginnt(uuid, uuid, jsonb)','da(uuid, uuid, jsonb, text)','geleert(uuid)'])assert.ok(sql.includes('revoke all on function public.office_pages_beitrag_'+f+' from public, anon, authenticated;\ngrant execute on function public.office_pages_beitrag_'+f+' to service_role;'),f);
  for(const f of ['uebernehmen(uuid, uuid, uuid, text)','verwerfen(uuid)'])assert.ok(sql.includes('revoke all on function public.office_pages_beitrag_'+f+' from public, anon;\ngrant execute on function public.office_pages_beitrag_'+f+' to authenticated;'),f);
  assert.doesNotMatch(sql,/\b(drop|delete from|truncate)\b/i);
});
