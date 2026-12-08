// Anleitung zum Terminplan, überarbeitet am 30.11.2026 (Gari: die Anleitung für ein Projekt, das jemand anderes führt,
// «varias pasadas, textos y gráficos»): Schnellstart LPH 5, Teil I mit Ort und Rechten, Teil III mit dem Muster in
// Zahlen, Meilensteinen, Planlauf und Anpassen, Teil V mit Fragen und Begriffen. Die Zahlen zum Muster LPH 5 werden hier
// aus der Vorlage nachgerechnet und die zitierten Beschriftungen gegen den Code geprüft, damit die Anleitung nicht still
// veraltet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const C=require('../office-core.js');
const P=require('../terminplan-planning.js');
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('terminplan-hilfe.html'),css=read('anleitung.css');
const tpl=JSON.parse(read('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH5');
// Lesbarer Text ohne Abbildungen: Auszeichnungen im Satz fallen weg, Blöcke trennt ein Leerzeichen; geschützte Leerzeichen wie normale.
const text=html.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<\/?(strong|em|a|span|small|b|i|code)\b[^>]*>/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/ /g,' ').replace(/\s+/g,' ');

test('Anleitung: Kapitel, Sprungmarken und Abbildungen hängen zusammen',()=>{
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]).filter(id=>!/^(lin|mrk|grad|clip)/.test(id));
  assert.equal(new Set(ids).size,ids.length,'doppelte id');
  for(const h of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(h[1]),'Sprungziel fehlt: '+h[1]);
  for(const id of ['schnellstart','werkzeug','ort','anlegen','bearbeiten','lesen','verbindungen','folgen','basisplan','puffer','deadline',
    'assistent','speichern','planung','planung-lph5','lph5-zahlen','lph5-meilensteine','lph5-planlauf','lph5-anpassen','lph5-fortschreiben',
    'lph5-planner','masterplanner','fragen','begriffe','quellen','bauzeitenplan','bz-anlegen','bz-vorlauf','bz-leiste'])assert.ok(ids.includes(id),'Kapitel fehlt: '+id);
  // Sechs Karten im Kopf, drei je Zeile; der Schnellstart zuerst.
  const menu=html.slice(html.indexOf('<nav class="a-menu"'),html.indexOf('</nav>',html.indexOf('<nav class="a-menu"')));
  assert.match(menu,/^<nav class="a-menu" aria-label="Kapitel" style="--a-spalten:3">/);
  assert.deepEqual([...menu.matchAll(/<a href="#([^"]+)">/g)].map(m=>m[1]),['schnellstart','werkzeug','planung','planung-lph5','masterplanner','fragen']);
  // Acht Abbildungen, fortlaufend nummeriert, alle als Schema gezeichnet, keine eingebetteten Bilder.
  assert.deepEqual([...html.matchAll(/<figcaption>Abbildung (\d+)\./g)].map(m=>Number(m[1])),[1,2,3,4,5,6,7,8]);
  assert.equal((html.match(/<figure class="abb/g)||[]).length,8);
  assert.equal((html.match(/<svg /g)||[]).length,8);
  assert.match(text,/Alle acht Abbildungen sind didaktische Schemata ohne Kundendaten/);
  assert.ok(!/<img\b|data:image|<image\b/.test(html),'keine Bilder oder Bildschirmfotos');
  // Öffentliches Repository: keine Projekte des Büros und kein Name eines persönlichen Assistenten; die Beispiele sind erfunden.
  assert.ok(!/Bernried|Schwarz|Samantha/.test(html),'Projekt oder Assistent genannt');
  assert.match(text,/Schema mit Beispieldaten, kein Projekt/);
  // Beim Drucken sind die Fragen aufgeklappt.
  assert.match(html,/addEventListener\('beforeprint',\(\)=>document\.querySelectorAll\('details'\)\.forEach/);
});

test('Anleitung: die Zahlen zum Muster LPH 5 stimmen mit der Vorlage',()=>{
  const st=tpl.state;
  assert.equal(tpl.version,'0.3');
  const plan=C.cloneStateForProject(st,{start:'2026-11-30',number:'T-01',name:'Test',phase:'LPH5',version:tpl.version,today:'2026-11-30'});
  assert.equal(st.groups.length,8);assert.equal(st.tasks.length,45);assert.equal(plan.tasks.length,40);
  assert.equal(st.tasks.filter(t=>t.planningCondition==='post_issue_optional').length,5);
  assert.ok(text.includes('8 PSP-Gruppen (00 bis 07) mit 45 Vorgängen und Meilensteinen. Beim Anlegen entstehen 40'));
  const a=P.analyze(plan);
  assert.equal(a.valid,true,a.reason);assert.equal(a.criticalCount,29);
  assert.ok(text.includes('im LPH-5-Muster 29 von 40'));
  // 94 Arbeitstage von M00 bis M07, im Muster wie im Projekt.
  const ms=s=>Object.fromEntries(s.tasks.filter(t=>t.type==='milestone').map(t=>[t.name.slice(0,3),t]));
  const at=(s,von,bis)=>{const frei=new Set(s.project.calendar?.nonWorkingDates||[]);let n=0;
    for(let d=new Date(von+'T00:00:00Z');d<=new Date(bis+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1)){
      const k=d.toISOString().slice(0,10),w=d.getUTCDay();if(w&&w<6&&!frei.has(k))n++}
    return n-1};
  for(const s of [st,plan]){const m=ms(s);assert.equal(at(s,m.M00.start,m.M07.start),94)}
  assert.ok(text.includes('Richtdauer von M00 bis M07: 94 Arbeitstage'));
  // Meilensteintabelle: PSP-Nummer und Woche ab M00 (eine Nachkommastelle wie in Abbildung 6).
  const psp=new Map();
  for(const g of [...st.groups].sort((x,y)=>String(x.wbs).localeCompare(String(y.wbs))))
    st.tasks.filter(t=>t.group===g.id).forEach((t,i)=>psp.set(t.id,g.wbs+'.'+String(i+1).padStart(2,'0')));
  const m00=ms(st).M00;
  for(const m of st.tasks.filter(t=>t.type==='milestone')){
    const nr=m.name.slice(0,3),w=(Date.parse(m.start)-Date.parse(m00.start))/864e5/7;
    const woche=Math.abs(w-Math.round(w))<1e-9?String(Math.round(w)):w.toFixed(1).replace('.',',');
    const zeile=html.match(new RegExp('<tr><td>(?:<strong>)?'+nr+'(?:</strong>)?</td><td>([0-9.]+)</td>[\\s\\S]*?<td class="num">([0-9,]+)</td></tr>'));
    assert.ok(zeile,'Zeile fehlt: '+nr);
    assert.equal(zeile[1],psp.get(m.id),nr+' PSP');
    assert.equal(zeile[2],woche,nr+' Woche');
  }
  // Was das Anpassen nennt, steht so in der Vorlage.
  const name=id=>st.tasks.find(t=>t.id===id).name;
  const dep=(id,pred)=>st.tasks.find(t=>t.id===id).dependencies.find(d=>d.pred===pred);
  assert.equal(psp.get('t021'),'02.02');assert.ok(text.includes('«'+name('t021')+'» → Duplizieren'));
  assert.deepEqual([dep('t021','t020').rel,dep('t021','t020').lagDays],['EA',1]);
  assert.ok(text.includes('«'+name('t050')+'» als Vorlage'));
  assert.deepEqual([dep('t050','m30').rel,dep('t050','m30').lagDays,dep('t050','t040').rel,dep('t050','t040').lagDays],['EA',1,'AA',5]);
  assert.deepEqual([dep('t030','t021').rel,dep('t030','t021').lagDays],['AA',5]);
  assert.deepEqual([dep('t054','t050').rel,dep('t054','t050').lagDays],['AA',8]);
  assert.deepEqual([dep('t055','t050').rel,dep('t055','t050').lagDays],['EE',0]);
  assert.ok(text.includes('Planlauf 01 (03.01, AA, 5 AT), der Schlusskoordination (05.05, AA, 8 AT) und des abschließenden Abgleichs (05.06, EE, 0 AT)'));
  // Brandschutz: optional und an keinem Meilenstein.
  const brs=st.tasks.filter(t=>/BRS|Brandschutz/.test(t.name));
  assert.deepEqual(brs.map(t=>psp.get(t.id)),['02.05','05.04']);
  for(const t of st.tasks)for(const d of t.dependencies||[])assert.ok(!brs.some(b=>b.id===d.pred),'BRS ist Vorgänger von '+t.id);
  assert.equal(name('t060').includes('Bauherrenprüfung'),true);assert.equal(st.tasks.find(t=>t.id==='t060').durationAT,5);
});

test('Anleitung: zitierte Beschriftungen gibt es im Office',()=>{
  const code=['terminplan.html','terminplan-features.js','app/office-projects.js','app/work.js','app/work-lens.js','app/task-detail.js',
    'app/shell.js','shared/werkzeugleiste.js','app/office-personal.js'].map(read).join('\n');
  for(const b of ['Terminplan anlegen','+ Projektterminplan erstellen','+ Terminplan','Weitere arbeitsfreie Tage','Heute ± 4 Wochen','Lesemodus',
    'Wochenenden ausblenden','Auswertung · Netzplan','Basisplan sichern','JSON exportieren','JSON importieren','Drucken / PDF','PDF-Verbindungen',
    'Jetzt speichern','＋ Sammelvorgang','＋ Vorgänger hinzufügen','Entfernen','Verantwortlich','Änderungen ungespeichert','gespeichert · Revision',
    'Speicherkonflikt','Lokale Änderungen als JSON sichern','Serverstand neu laden','Folgetermine vorschlagen','Kalender übernehmen',
    'Technische Terminprüfung und Kalender','Änderung prüfen · Vorschau','Vorschau prüfen','Änderung übernehmen','Prüfen und übernehmen','Verwerfen',
    'KI-Assistent','Mein Assistent','Terminplan PSP','Termine aus Terminplan','Mitglieder','Bearbeiten','Hinzufügen','Duplizieren','Löschen',
    'Auf dem kritischen Weg','Manuelle Risikomarkierung','‹ Terminpläne','Bearbeitung','nur Ansicht','Übersicht (Standard)','Alle (technisch)'])
  {
    assert.ok(text.includes(b),'nicht in der Anleitung: '+b);
    assert.ok(code.includes(b),'nicht im Office: '+b);
  }
  // Wer bearbeiten und Mitglieder aufnehmen darf, sagt die Anleitung so wie Code und Datenbank.
  assert.ok(text.includes('Bearbeiten dürfen das Projektteam, die Projektleitung, die Administration und wer den Plan angelegt hat'));
  assert.match(read('terminplan.html'),/canEdit=member\.role==='admin'\|\|row\.owner_id===userId\|\|leadsProject\|\|inTeam;/);
  assert.ok(text.includes('Aufnehmen können alle, die schon im Team sind, die Person, die das Projekt angelegt hat, und die Administration'));
  assert.match(read('supabase/migrations/20261105134320_office_project_collaboration_work_v1.sql'),
    /\(select private\.office_is_admin\(\)\)\s+or exists\(select 1 from public\.office_projects p\s+where p\.id=p_project_id and p\.created_by=\(select auth\.uid\(\)\)\)\s+or exists\(select 1 from public\.office_project_members pm/);
  // Beispiel für Betriebsferien und Brückentag: Werktage, Christi Himmelfahrt 2027 ist der 06.05.
  assert.ok(text.includes('«24.12.2026–06.01.2027, 07.05.2027»'));
  assert.ok(C.bavarianHolidays(2027).includes('2027-05-06'));
  assert.equal(new Date('2027-05-07T00:00:00Z').getUTCDay(),5);
  assert.match(read('app/office-projects.js'),/placeholder="z\. B\. 24\.12\.2026–06\.01\.2027, 07\.05\.2027"/);
});

test('Anleitung: Stil für Legende, Meilensteine, Fragen und Begriffe, auch am iPhone',()=>{
  for(const sel of ['.a-legende td.num','.a-tab-ms td:first-child','.a-begriffe td:first-child','.a-fragen summary','.a-fragen details p'])
    assert.ok(css.includes(sel+'{'),'Stil fehlt: '+sel);
  // Nur Farben aus den Tokens in den neuen Regeln.
  const neu=css.slice(css.indexOf('/* Terminplan-Anleitung 30.11.2026'),css.indexOf('@media(max-width:980px)'));
  assert.ok(neu.length>200);assert.doesNotMatch(neu,/#[0-9a-f]{3,6}\b|rgba?\(/i);
  const mobil=css.slice(css.indexOf('/* Auf dem iPhone: Legende'),css.indexOf('@media print{'));
  assert.match(mobil,/\.a-legende tr,\.a-tab-ms tr,\.a-begriffe tr\{display:grid;/);
  assert.match(mobil,/\.a-tab-ms td:nth-child\(5\)::before\{content:"Woche "\}/);
  assert.doesNotMatch(mobil,/#[0-9a-f]{3,6}\b|rgba?\(/i);
  assert.match(css,/@media print\{[\s\S]*\.a-fragen summary::after\{content:none\}/);
  for(const f of ['terminplan-hilfe.html','kostenberechnung-hilfe.html'])assert.match(read(f),/href="\.\/anleitung\.css\?v=office8"/);
});
