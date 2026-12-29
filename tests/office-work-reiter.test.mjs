// Work, 24.11.2026 (Gari): Terminplan und Kostenberechnung sind Reiter wie Planner, Desktop und Panorama; der Status
// einer Karte steht als Etikett da (Vorschlag A); die Beschreibung eines Buckets nur beim Zeigen auf den Titel oder über
// «Info». Statische Prüfungen; das Verhalten prüfen die Chromium-Tests office-planner-karten, office-kostenberechnung
// und office-terminplan-reiter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const shell=read('app/shell.js'),work=read('app/work.js'),index=read('app/index.html');

test('Reiter: Terminplan und Kostenberechnung sind Ansichten von Work, mit eigenem Platz für die Werkzeugseite',()=>{
  // Seit dem 27.11.2026 steht «Listen» (Klärungs- und Entscheidungsliste, Vorlagen, Abläufe) neben dem Planner. Seit dem 22.12.2026 folgen der Austausch und die Machbarkeit, seit dem 26.12.2026 dazwischen das Baurecht, seit dem 29.12.2026 nach der Vergabe die Kostenverfolgung.
  assert.match(shell,/<button data-work-view="planner">Planner<\/button>\s*<button data-work-view="listen" hidden>Listen<\/button>\s*<button data-work-view="austausch" hidden>Austausch<\/button>\s*<button data-work-view="baurecht" hidden>Baurecht<\/button>\s*<button data-work-view="modell" hidden>Modell<\/button>\s*<button data-work-view="machbarkeit" hidden>Machbarkeit<\/button>\s*<button data-work-view="terminplan" hidden>Terminplan<\/button>\s*<button data-work-view="kosten" hidden>Kostenberechnung<\/button>\s*<button data-work-view="kostenvergleich" hidden>Kostenvergleich<\/button>\s*<button data-work-view="vergabe" hidden>Vergabe<\/button>\s*<button data-work-view="kostenverfolgung" hidden>Kostenverfolgung<\/button>\s*<button data-work-view="controlling" hidden>Controlling<\/button>\s*<button data-work-view="hub" hidden>Pages<\/button>\s*<button data-work-view="mustermappe" hidden>Mustermappe<\/button>\s*<button data-work-view="produkte" hidden>Produkte<\/button>\s*<button data-work-view="hersteller" hidden>Hersteller<\/button>/);
  assert.match(shell,/<div id="workBody" class="work-body">[^\n]*<\/div>\s*<div id="workToolHost" class="work-tool-host" hidden><\/div>/);
  assert.doesNotMatch(shell+work,/data-work-tool="|openProjectTool|work-tool-menu/,'kein Menü mehr, das Work verlässt');
  assert.match(work,/:isToolView\(view\)\?renderTool\(view\)/);
  // Jedes Werkzeug von Work ist ein Reiter des Projekts (nicht im Büro).
  // Seit dem 26.11.2026 auch «Wissen» (das Projektwissen).
  assert.match(work,/\['overview','planner','knowledge'\]\.includes\(b\.dataset\.workView\)\|\|isToolView\(b\.dataset\.workView\)\)b\.hidden=projectKey===OFFICE_ROOT/);
  // Die Seite läuft in einem Rahmen und bleibt beim Wechsel offen; Work leitet nicht um.
  assert.match(work,/frame=document\.createElement\('iframe'\)/);
  assert.doesNotMatch(work,/location\.assign\(page/);
  assert.match(work,/if\(body\)body\.hidden=tool;/);
  // Vor dem Schließen eines Rahmens oder einer anderen Fassung wird gespeichert, was aussteht.
  assert.match(work,/if\(frame\)await flushToolFrame\(frame\);\n showToolFrame\(pane,kind,pick\);/);
  // Liest die Seite noch Dateien (Austausch), bringt sie das verborgen zu Ende; wer zurückkommt, bekommt denselben Rahmen (23.12.2026).
  assert.match(work,/void toolFrameZuEnde\(pane\.querySelector\('iframe'\)\)\.finally\(\(\)=>\{if\(pane\.dataset\.retiring\)pane\.remove\(\)\}\)/);
  assert.match(work,/async function toolFrameZuEnde\(frame\)\{\n await flushToolFrame\(frame\);if\(!toolFrameArbeitet\(frame\)\)return;/);
  assert.match(work,/\(!p\.dataset\.retiring\|\|toolFrameArbeitet\(p\.querySelector\('iframe'\)\)\)\);\n if\(pane\)delete pane\.dataset\.retiring;/);
  // Neu laden nur, wenn jemand anderes gespeichert hat, nichts aussteht und niemand in der Seite arbeitet.
  assert.match(work,/api&&!api\.pending\(\)&&!frame\.contentDocument\?\.hasFocus\(\)&&Number\(row\?\.server_revision\)>Number\(api\.revision\(\)\)/);
  // «Listen»: eine Seite je Projekt (projektdokumente.html ?projekt=), immer da wie das Controlling; ein Ablauf aus dem
  // Panorama öffnet dort mit seinem Dialog, ohne Work zu verlassen.
  assert.match(work,/listen:\{page:'\.\.\/projektdokumente\.html',name:'Listen',single:true,/);
  assert.match(work,/if\(listenAblauf\)\{p\.ablauf=listenAblauf;listenAblauf=null\}\n   else if\(listenZiel&&/);
  assert.match(work,/listenZiel=null;return '\.\.\/projektdokumente\.html\?'\+new URLSearchParams\(p\)/);
  assert.match(work,/data-work-open-tool="listen" data-work-tool-ablauf="phasenwechsel"/);assert.match(work,/austausch\.html\?'\+esc\(new URLSearchParams\(\{projekt:project\.id,gespraech:'neu'\}\)\.toString\(\)\)\+'" data-work-gespraech="neu"/,'die Besprechung beginnt im Austausch');
  assert.doesNotMatch(work,/cockpit-ablauf"[^>]*target="_blank"/);
  assert.match(work,/void Promise\.all\(offen\.map\(f=>flushToolFrame\(f\)\.then\(\(\)=>f\.remove\(\)\)\)\)/);
  const pd=read('projektdokumente.js');
  assert.match(pd,/const kopfHtml=IM_REITER\?meldungHtml\(\):kopf\(\{zurueck:\['\.\/app\/#section=tools','‹ Werkzeuge'\]/);
  assert.match(pd,/IM_REITER\?'‹ Listen':'‹ Projektstart'/);
  // Seit dem 29.11.2026 sind Projektstartvermerk und Kick-off gebaut: keine Karte «Noch nicht gebaut» mehr.
  assert.doesNotMatch(pd,/Noch nicht gebaut/);
  assert.match(pd,/\(T\?TEXTE\.map\(textKarte\)\.join\(''\):''\)/);
  assert.match(read('app/work-lens.js'),/listen:svg\(/);
  // Panorama und «Neuer Terminplan» öffnen den Reiter.
  assert.match(work,/data-work-open-tool="terminplan" data-work-tool-id="/);
  assert.match(work,/openNewPlan\?\.\(button\.dataset\.officeNewPlan,\{onCreated:id=>openToolTab\('terminplan',id\)\}\)/);
  const projects=read('app/office-projects.js');
  assert.match(projects,/if\(typeof onCreated==='function'\)\{window\.ISABELLA_APP\?\.closeModal\?\.\(\);onCreated\(data\.id\);return\}/);
  // Nur eine Kostenberechnung «anlegen» im Rahmen; abgebrochen meldet die Seite selbst.
  assert.match(work,/e\.origin!==location\.origin\|\|e\.data\?\.tbaOfficeTool!=='abgebrochen'/);
  for(const v of ['work.js?v=office132','shell.js?v=office101','office-projects.js?v=office95','work-polish.css?v=11','work-buckets.css?v=7'])
    assert.ok(index.includes(v),'Version fehlt: '+v);
});

test('Werkzeugseiten im Rahmen: ohne Rücksprung, nie die App im Rahmen, Revision und Speichern für Work',()=>{
  const tp=read('terminplan.html'),kb=read('kostenberechnung.js'),kbHtml=read('kostenberechnung.html'),kbCss=read('kostenberechnung.css');
  const marke="<script>if(window.self!==window.top&&window.name!=='tba-werkzeug')document.documentElement.classList.add('im-reiter')</script>";
  assert.ok(tp.includes(marke)&&kbHtml.includes(marke));
  assert.match(tp,/html\.im-reiter #officeBack\{display:none\}/);
  // Im Reiter auch ohne «Office · Kostenberechnung» und ohne den Projektnamen als Überschrift (Gari, 24.11.2026).
  assert.match(kbCss,/\.im-reiter \.kb-back,\.im-reiter \.kb-head \.kicker,\.im-reiter \.kb-head h1\{display:none\}/);
  assert.match(tp,/\$\('#officePlanLabel'\)\.textContent=IN_WORK&&phase\?phase:\[title,phase\]\.filter\(Boolean\)\.join\(' · '\);/);
  assert.match(tp,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{\n\s*kind:'terminplan',\n\s*revision:\(\)=>serverRevision,\n\s*pending:\(\)=>!!\(pendingSave\|\|inFlightSave\),/);
  assert.match(kb,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{kind:'kosten',revision:\(\)=>serverRevision,pending:\(\)=>ausstehend\|\|laeuft,flush:\(\)=>speichernJetzt\(\),ziel:/);
  assert.match(kb,/if\(IM_REITER\)\{fehler\('Bitte in TBA Office neu anmelden\.'\);return\}/);
  assert.match(kb,/if\(IM_REITER\)dialog\.addEventListener\('close',\(\)=>\{if\(!angelegt\)window\.parent\.postMessage\(\{tbaOfficeTool:'abgebrochen'\},location\.origin\)\},\{once:true\}\)/);
  assert.match(kbHtml,/kostenberechnung\.css\?v=office22/);
  assert.match(kbHtml,/kostenberechnung\.js\?v=office40/);
});

test('Im Rahmen leiht die Seite die Brücke der App (die App nimmt nur den Hauptrahmen an)',()=>{
  const client=read('shared/supabase-client.js');
  assert.match(client,/const parentNative = window\.parent !== window \? window\.parent\.WINDOW_NATIVE : null;/);
  assert.ok(client.indexOf('parentNative.call(message.type, message)')<client.indexOf('if (!bridge) bridge = window.webkit?.messageHandlers?.windowNative;'),
    'erst die Brücke der App, dann die eigene');
  for(const p of ['app/index.html','index.html','terminplan.html','kostenberechnung.html','produktbibliothek.html','projektdokumente.html','app/live/index.html'])
    assert.match(read(p),/supabase-client\.js\?v=office7/,p);
});

test('Karte: Status als Etikett neben dem Datum (Vorschlag A), der Kreis nur zum Erledigen',()=>{
  const css=read('app/work-polish.css');
  assert.match(work,/\$\{state\.label\?`<span class="work-task-state is-\$\{state\.key\}">\$\{esc\(state\.label\)\}<\/span>`:''\}/);
  assert.match(work,/aria-label="\$\{t\.completed_at\?'Wieder öffnen':'Erledigen'\}: \$\{esc\(t\.title\)\}"/);
  assert.doesNotMatch(work,/'is-progress':''|'is-waiting':''/);
  assert.doesNotMatch(css,/work-task-toggle\.is-progress|work-task-toggle\.is-waiting/);
  assert.match(css,/\.work-task-state\.is-progress\{background:var\(--m-blue-soft\);color:var\(--m-information\)\}/);
  assert.match(css,/\.work-task-state\.is-waiting\{background:#fff1d9;color:#94590a\}/);
});

test('Bucket: Beschreibung beim Zeigen auf den Titel oder über «Info», im Muster weiter sichtbar',()=>{
  const css=read('app/work-buckets.css');
  assert.match(work,/class="work-bucket-explanation\$\{preview\?'':' is-tip'\}"/);
  assert.match(work,/data-work-bucket-info="\$\{b\.id\}"/);
  assert.match(work,/info:b\.classList\.contains\('is-info-open'\)/,'«Info» bleibt nach dem Neuzeichnen offen');
  assert.match(css,/\.work-bucket-explanation\.is-tip\{display:none\}/);
  assert.match(css,/\.work-bucket\.is-info-open \.work-bucket-explanation\.is-tip\{display:block\}/);
  assert.match(css,/:has\(\.work-bucket-grab:hover\) \.work-bucket-explanation\.is-tip \.work-bucket-explanation-body\{\n\s*position:absolute;/);
});

// Mustermappe, Produkte und Hersteller (Gari, 25.11.2026): die Mappe eines Projekts als Reiter wie Terminplan und
// Kostenberechnung; Produkte und Hersteller zeigen nur, was für das Projekt ausgewählt ist.
test('Reiter Mustermappe, Produkte, Hersteller: Mappen je Projekt, eine Seite je Projekt für Produkte und Hersteller',()=>{
  // Die Mappen: Zeilen der Entscheidungsvorlagen mit form «mustermappe», in der Reihenfolge des Anlegens; die Wahl heißt nach dem Themenpaket.
  assert.match(work,/mustermappe:\{page:'\.\.\/projektdokumente\.html',name:'Mustermappe',idParam:'vorlage',load:loadMustermappen,/);
  assert.match(work,/\.eq\('project_id',pid\)\.eq\('art','entscheidungsvorlagen'\)/);
  assert.match(work,/\.in\('dokument_id',ids\)\.eq\('daten->>form','mustermappe'\)\.order\('nr'\)/);
  assert.match(work,/phase:r\.themenpaket\|\|r\.titel\|\|'Mustermappe'/);
  assert.match(work,/new URLSearchParams\(neu\?\{projekt:pid,werkzeug:'mustermappe',neu:'1'\}:\{projekt:pid,vorlage:id\}\)/);
  assert.match(work,/searchParams\.get\(tool\.idParam\|\|'id'\)/);
  // «Neue Mustermappe» neben der Wahl; vorher speichert die offene Mappe; der Dialog bleibt offen, bis er angelegt oder abgebrochen ist.
  assert.match(work,/bar\.hidden=rows\.length<\(tool\.add\?1:2\);/);
  assert.match(work,/<button type="button" class="work-tool-add" data-work-tool-create>'\+esc\(tool\.add\)\+'<\/button>/);
  assert.match(work,/if\(kind==='mustermappe'\)\{const frame=pane\.querySelector\('iframe'\);if\(frame\)await flushToolFrame\(frame\);showToolFrame\(pane,kind,pid,true\);return\}/);
  assert.match(work,/if\(frame&&pane\.dataset\.creating==='1'\)return;\n rememberToolPick\(pid,kind,pick\);/);
  // Produkte und Hersteller: eine Seite je Projekt, mit ?projekt=; Work verfolgt dort keine Fassung.
  assert.match(work,/produkte:\{page:'\.\.\/produktbibliothek\.html',name:'Produkte',single:true,\n  src:pid=>\{const z=produktZiel;produktZiel='';return '\.\.\/produktbibliothek\.html\?projekt='\+encodeURIComponent\(pid\)\+\(z\?'&id='\+encodeURIComponent\(z\):''\)\}\}/);
  assert.match(work,/hersteller:\{page:'\.\.\/herstellerkatalog\.html',name:'Hersteller',single:true,\n  src:pid=>'\.\.\/herstellerkatalog\.html\?projekt='\+encodeURIComponent\(pid\)\}/);
  assert.match(work,/if\(tool\.single\)\{if\(!pane\.querySelector\('\.work-tool-stage iframe'\)\)showToolFrame\(pane,kind,pid\);return\}/);
  assert.match(work,/const tool=WORK_TOOLS\[kind\];\n if\(tool\.single\)return;/);
  // Präsentieren darf im Rahmen den ganzen Bildschirm nehmen.
  assert.match(work,/frame\.allow='fullscreen';/);
  const css=read('app/work-polish.css');
  assert.match(css,/body\[data-section="work"\] \.work-tool-add\{\n  border:1px dashed var\(--m-border-strong\)/);
  // Werkzeugkarte «Mustermappe» unter Tools; sie öffnet die Mappen je Projekt.
  assert.match(shell,/id="officeToolsMappe" aria-label="Mustermappe öffnen"/);
  assert.match(shell,/NAV_ICONS\.mappe='<svg /);
  assert.match(read('app/office-projects.js'),/getElementById\('officeToolsMappe'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/projektdokumente\.html\?werkzeug=mustermappe'\)\);/);
});

test('Seiten im Reiter eines Projekts: Marke im Rahmen, kein Sprung in die App, Links bleiben im Projekt',()=>{
  const marke="<script>if(window.self!==window.top&&window.name!=='tba-werkzeug')document.documentElement.classList.add('im-reiter')</script>";
  for(const p of ['projektdokumente.html','produktbibliothek.html','herstellerkatalog.html'])assert.ok(read(p).includes(marke),p);
  const pd=read('projektdokumente.js'),pdCss=read('projektdokumente.css'),pb=read('produktbibliothek.js'),hk=read('herstellerkatalog.js'),pbCss=read('produktbibliothek.css');
  for(const [name,js] of [['projektdokumente.js',pd],['produktbibliothek.js',pb],['herstellerkatalog.js',hk]]){
    assert.match(js,/const IM_REITER=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/,name);
    assert.match(js,/if\(IM_REITER\)\{fehler\('Bitte in TBA Office neu anmelden\.'\);return\}/,name);
  }
  // Mustermappe: Revision der offenen Mappe, Speichern auf Zuruf, Abbrechen gemeldet, die neue Mappe über die Adresse.
  assert.match(pd,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{kind:'mustermappe',revision:\(\)=>vorlageZeile\(\)\?\.rev\|\|0,\n  pending:\(\)=>ungespeichert\(\)\|\|speicher\.laeuft>0,flush:\(\)=>alleSpeichern\(\)\}\)/);
  assert.match(pd,/if\(IM_REITER\)dialog\.addEventListener\('close',\(\)=>\{if\(!angelegt\)window\.parent\.postMessage\(\{tbaOfficeTool:'abgebrochen'\},location\.origin\)\},\{once:true\}\)/);
  assert.match(pd,/if\(IM_REITER\)\{await alleSpeichern\(\);location\.assign\(url\(\{projekt:projekt\.id,vorlage:v\.id\}\)\);return\}/);
  assert.match(pdCss,/\.im-reiter \.pd-back\[href\^="\.\/app\/"\],\.im-reiter \.pd-mappe-wrap>\.pd-back,\.im-reiter \.pd-mappe-wrap \.pd-head \.kicker\{display:none\}/);
  assert.match(pbCss,/\.im-reiter \.pb-back\[href\^="\.\/app\/"\]\{display:none\}/);
  // Produkte und Hersteller: ?projekt= filtert; jeder Link zwischen den beiden Seiten behält das Projekt.
  for(const js of [pb,hk]){
    assert.match(js,/const PROJEKT=UUID\.test\(params\.get\('projekt'\)\|\|''\)\?params\.get\('projekt'\):null;/);
    assert.match(js,/\/\\\/\(produktbibliothek\|herstellerkatalog\)\\\.html\$\/\.test\(u\.pathname\)/);
    assert.match(js,/if\(PROJEKT\)document\.addEventListener\('click',ev=>\{/);
  }
  assert.match(pb,/if\(PROJEKT\)\{ui\.projekt=PROJEKT;ui\.kategorie='alle'\}/);
  assert.match(hk,/const imProjekt=f=>kontakteVon\(f\)\.some\(k=>k\.projekt_id===PROJEKT\)\|\|imProjektProdukte\(f\)\.length>0;/);
  assert.match(hk,/sb\.from\('office_produkt_verwendungen'\)\.select\('produkt_id,projekt_id,code,status'\)\.eq\('projekt_id',PROJEKT\)/);
});

test('Projekte: Nummer und Name bearbeiten, nur Admin oder Projektleitung (wie die Datenbank)',()=>{
  const projects=read('app/office-projects.js');
  assert.match(projects,/if\(role==='admin'\|\|project\.projektleiter_id===userId\)\{\n      const edit=document\.createElement\('button'\);edit\.type='button';edit\.textContent='Bearbeiten';edit\.onclick=\(\)=>editProject\(project\);/);
  assert.match(projects,/sb\(\)\.from\('office_projects'\)\.update\(\{number,name\}\)\.eq\('id',project\.id\)\.select\('id'\)\.maybeSingle\(\)/);
  assert.match(projects,/saveError\?\.code==='23505'\?'Diese Projektnummer ist bereits vergeben\.'/);
});

test('Abschnitte je Projekt: «+» am Ende der Reiter, für das ganze Team, Ausblenden löscht nichts (Gari, 25.11.2026)',()=>{
  // Der Knopf steht als letztes in der Reiterzeile, nach Threads; ohne Projekt verborgen.
  assert.match(shell,/<button data-work-view="threads">Threads<\/button>\s*<button type="button" class="work-tab-plus" data-work-abschnitte aria-label="Abschnitt hinzufügen" title="Abschnitt hinzufügen" aria-haspopup="dialog" aria-expanded="false" hidden><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10"\/><\/svg><\/button>\s*<\/div>/);
  // Wählbar sind genau diese acht (Kostenvergleich seit dem 30.11.2026, Vergabe seit dem 20.12.2026, Machbarkeit seit dem 22.12.2026); Panorama, Desktop, Planner, Controlling und Threads bleiben immer.
  assert.match(work,/const OPTIONALE_ABSCHNITTE=\[\n \['machbarkeit','Machbarkeit',[^\n]*\n \['terminplan','Terminplan',[^\n]*\n \['kosten','Kostenberechnung',[^\n]*\n \['kostenvergleich','Kostenvergleich',[^\n]*\n \['vergabe','Vergabe',[^\n]*\n \['mustermappe','Mustermappe',[^\n]*\n \['produkte','Produkte',[^\n]*\n \['hersteller','Hersteller',[^\n]*\n\];/);
  assert.doesNotMatch(work.slice(work.indexOf('const OPTIONALE_ABSCHNITTE'),work.indexOf('const OPTIONAL=')),/'controlling'/);
  // Ohne Tabelle oder bei einem Fehler steht alles da wie bisher.
  assert.match(work,/let an=new Set\(OPTIONAL\);\n try\{const \{data,error\}=await sb\.from\('office_project_abschnitte'\)\.select\('abschnitt'\)\.eq\('project_id',pid\);\n  if\(!error\)an=new Set/);
  assert.match(work,/insert\(\{project_id:pid,abschnitt:kind,created_by:session\?\.user\?\.id\}\)/);
  assert.match(work,/delete\(\)\.eq\('project_id',pid\)\.eq\('abschnitt',kind\)/);
  // Ein ausgeblendeter Reiter verschwindet, die gewählte Ansicht fällt aufs Panorama; ein Link nimmt ihn wieder auf.
  assert.match(work,/b\.hidden=projectKey===OFFICE_ROOT\|\|!abschnittAn\(b\.dataset\.workView\)/);
  assert.match(work,/if\(!abschnittAn\(view\)\)\{view='overview';localStorage\.setItem\('minds-work-view',view\)\}/);
  assert.match(work,/if\(!abschnittAn\(kind\)&&!await abschnittAendern\(kind==='kostenverfolgung'\?'vergabe':kind,true\)\)return;/);
  // Die Kostenverfolgung ist kein eigener Abschnitt: Sie steht da, wo das Projekt Vergaben oder einen Kostenvergleich führt (29.12.2026).
  assert.match(work,/if\(v==='kostenverfolgung'\)return abschnittAn\('vergabe'\)\|\|abschnittAn\('kostenvergleich'\);/);assert.match(work,/kostenverfolgung:\{page:'\.\.\/kostenverfolgung\.html',name:'Kostenverfolgung',single:true,/);
  // Ein neuer Terminplan (auch unter Werkzeuge angelegt) nimmt seinen Abschnitt auf (30.11.2026).
  assert.match(read('app/office-projects.js'),/if\(saveError\|\|!data\?\.id\)throw Error\('Terminplan konnte nicht erstellt werden\.'\);\n(?:\s*\/\/[^\n]*\n)+\s*try\{await sb\(\)\.from\('office_project_abschnitte'\)\.insert\(\{project_id:project\.id,abschnitt:'terminplan',created_by:userId\}\)\}catch\{\}/);
  assert.match(work,/if\(b\.dataset\.workProject!==projectKey\)\{retireToolPanes\(\);abschnitte\.clear\(\);schliesseAbschnittMenu\(\)\}/);
  // Menü am Body, schließt mit Escape und Klick daneben; blau ist nur, was man anklickt.
  assert.match(work,/menu\.id='workAbschnitteMenu';menu\.className='work-abschnitte-menu';menu\.setAttribute\('role','dialog'\)/);
  assert.match(work,/Gilt für das ganze Projektteam\. Ausblenden löscht nichts\./);
  const css=read('app/work-polish.css');
  assert.match(css,/body\[data-section="work"\] \.work-tabs button\.work-tab-plus\{\n  position:sticky;right:0;z-index:1;/);
  assert.match(css,/width:44px;min-width:44px;height:44px;min-height:44px;/,'Ziel zum Tippen 44 px');
  // Migration: Lesen alle Mitglieder, ändern Team, Projektleitung und Admins; was Daten hat, bleibt sichtbar.
  const datei=readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>/^\d{14}_office_project_abschnitte\.sql$/.test(f));
  assert.equal(datei.length,1);
  const sql=read('supabase/migrations/'+datei[0]);
  assert.match(sql,/abschnitt text not null check \(abschnitt in \('terminplan','kosten','mustermappe','produkte','hersteller'\)\),/);
  assert.match(sql,/primary key \(project_id, abschnitt\)/);
  assert.match(sql,/for insert to authenticated with check \(\n    \(select private\.office_is_member\(\)\) and created_by = \(select auth\.uid\(\)\)\n    and \(\(select private\.office_leads_project\(project_id\)\) or \(select private\.office_in_project_team\(project_id\)\)\)\);/);
  for(const [a,t] of [['terminplan','office_terminplan_instances'],['kosten','office_kosten_instances'],['mustermappe','office_projektdokument_zeilen'],['produkte','office_produkt_verwendungen'],['hersteller','office_hersteller_kontakte']])
    assert.match(sql,new RegExp("select p\\.id, '"+a+"', null from public\\.office_projects p\\n where exists \\(select 1 from public\\."+(a==='mustermappe'?'office_projektdokumente':t)),a);
  assert.doesNotMatch(sql.replace(/--.*$/gm,''),/\b(drop|truncate|delete\s+from|update\s+public)\b/i,'nichts Destruktives');
});

// Reiter «Vergabe» (20.12.2026, Gari: «hazlo como propones»): die Vergaben des Projekts in lv.html, wie der Kostenvergleich
// je Vergabeeinheit gewählt; dazu ein eigener Bereich «vergabe» im Verlauf. Die Migration ersetzt dafür genau zwei CHECK-
// Bedingungen (OK von Gari für diesen Schritt) und den Trigger der Vergaben; sie löscht nichts.
test('Reiter «Vergabe»: Vergaben je Vergabeeinheit im Rahmen, über «+» wählbar; eigener Bereich im Verlauf',()=>{
  assert.match(work,/ vergabe:\{table:'office_vergaben',page:'\.\.\/lv\.html',name:'Vergabe',load:loadVergaben,\n  none:'Für dieses Projekt gibt es noch keine Vergabe\.',create:'Vergabe anlegen',add:'Neue Vergabe'\},/);
  assert.match(work,/async function loadVergaben\(pid\)\{\n const \{data,error\}=await sb\.from\('office_vergaben'\)\.select\('id,titel,ve,updated_at,server_revision'\)\n  \.eq\('project_id',pid\)\.eq\('is_archived',false\)\.order\('updated_at',\{ascending:false\}\);/);
  assert.match(work,/phase:\(r\.ve\?'VE '\+r\.ve\+' · ':''\)\+\(r\.titel\|\|'Vergabe'\)/);
  assert.match(work,/if\(kind==='kostenvergleich'\|\|kind==='vergabe'\)\{const frame=pane\.querySelector\('iframe'\);if\(frame\)await flushToolFrame\(frame\);showToolFrame\(pane,kind,pid,true\);return\}/);
  // lv.html kennt den Rahmen: ?id= öffnet eine Vergabe, ?neu= legt eine im Projekt an, das Speichern meldet sich bei Work.
  const lv=read('lv.js');
  assert.match(lv,/const IM_REITER=window\.self!==window\.top&&window\.name!=='tba-werkzeug';/);
  assert.match(lv,/if\(NEU\)\{history\.replaceState\(null,'',location\.pathname\);dialogNeu\(\{projekt:NEU\}\)\}/);
  assert.match(lv,/location\.replace\('\.\/lv\.html\?id='\+encodeURIComponent\(data\.id\)\)/);
  assert.match(lv,/window\.TBA_OFFICE_TOOL=Object\.freeze\(\{kind:'vergabe',/);
  // Wer im Projekt eine Vergabe anlegt, nimmt den Abschnitt auf (wie beim Kostenvergleich).
  assert.match(lv,/try\{await sb\.from\('office_project_abschnitte'\)\.insert\(\{project_id:pid,abschnitt:'vergabe',created_by:nutzer\.id\}\)\}catch\{\}\n      angelegt=true;dialog\.close\(\);\n      location\.replace\('\.\/lv\.html\?id='/);
  // Aus Work: nur der Dialog, und wer ihn ohne Anlegen schließt, meldet Work den Abbruch (wie der Kostenvergleich).
  assert.match(lv,/if\(!lv&&NEU&&IM_REITER\)\{await ladeMitglied\(\);await ladeListe\(\);/);
  assert.match(lv,/if\(IM_REITER\)dialog\.addEventListener\('close',\(\)=>\{if\(!angelegt\)abgebrochen\(\)\},\{once:true\}\);/);
  assert.match(lv,/function abgebrochen\(\)\{try\{window\.parent\.postMessage\(\{tbaOfficeTool:'abgebrochen'\},location\.origin\)\}catch\{\}\}/);
  assert.match(read('lv.html'),/<script src="\.\/lv\.js\?v=20"><\/script>/);
  const sql=read('supabase/migrations/20261220210000_office_vergabe_reiter_und_verlauf.sql');
  assert.match(sql,/alter table public\.office_project_abschnitte drop constraint office_project_abschnitte_abschnitt_check;\nalter table public\.office_project_abschnitte add constraint office_project_abschnitte_abschnitt_check\n  check \(abschnitt = any \(array\['terminplan','kosten','mustermappe','produkte','hersteller','kostenvergleich','vergabe'\]::text\[\]\)\);/);
  assert.match(sql,/alter table public\.office_projekt_ereignisse drop constraint office_projekt_ereignisse_bereich_check;\nalter table public\.office_projekt_ereignisse add constraint office_projekt_ereignisse_bereich_check\n  check \(bereich = any \(array\['planner','terminplan','liste','desktop','kosten','produkte','vergabe'\]::text\[\]\)\);/);
  // Projekte mit Vergaben bekommen den Reiter gleich (nur hinzufügen, nichts überschreiben).
  assert.match(sql,/insert into public\.office_project_abschnitte \(project_id, abschnitt, created_by\)\nselect p\.id, 'vergabe', null from public\.office_projects p\n where exists \(select 1 from public\.office_vergaben v where v\.project_id = p\.id and not v\.is_archived\)\non conflict do nothing;/);
  assert.match(sql,/perform private\.office_ereignis\(new\.project_id, 'vergabe', 'neu', v_titel, '\{\}'::jsonb, 'person', new\.id::text\);/);
  assert.match(sql,/perform private\.office_ereignis\(new\.project_id, 'vergabe', 'geaendert', v_titel, d, 'person', new\.id::text\);/);
  assert.doesNotMatch(sql,/'kosten', '(neu|geaendert)'/);
  assert.match(sql,/revoke all on function private\.office_ereignis_vergabe\(\) from public, anon, authenticated;/);
  const ohneBedingungen=sql.replace(/--.*$/gm,'').replace(/alter table public\.office_(project_abschnitte|projekt_ereignisse) drop constraint office_(project_abschnitte_abschnitt|projekt_ereignisse_bereich)_check;/g,'');
  assert.doesNotMatch(ohneBedingungen,/\b(drop|truncate|delete\s+from|update\s+public)\b/i,'sonst nichts Destruktives');
});

test('Work: Vergabe- und Bauzeitenplan heißen so, ein Entwurf ist als Entwurf erkennbar',()=>{
  const work=readFileSync(new URL('../app/work.js',import.meta.url),'utf8');
  assert.match(work,/\(r\.phase==='LPH8'\|\|r\.phase==='LPH6'\)\?\(r\.phase==='LPH8'\?'Bauzeitenplan':'Vergabeterminplan'\)\+\(r\.state\?\.project\?\.entwurf\?' · Entwurf':''\)/);
});
