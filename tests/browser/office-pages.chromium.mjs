// Chromium · Pages im Office (17.12.2026, Gari: «hazlo como tú propones», «Adelante con pages»). Die neue Seite liest alles
// über die Tür (pages-tuer). Hier eine nachgebaute Tür mit den echten Regeln aus logik.mjs: die Bauherrschaft sieht nur
// Veröffentlichtes, das Büro alles mit Schaltern, Bearbeiten und der Ansicht «als Bauherrschaft». Seit dem 18.12.2026 das Menü
// oben wie eine Website (schmale Kopfleiste). Seit der Gestaltung E (Gari, 21.12.2026): Start als Galerie wie die Vorlage
// «Vernissage» (Startbilder, Filme, Pläne des aktuellen Planstands; nur die Bilder), Pläne als Übersicht, Liste wie Planfred
// oder einzeln wie die Mustermappe, Bilder als Galerie oder Übersicht, Kontakt mit Telefon; kein zweiter Titel unter dem Menü.
// Start nur mit Film und Visualisierungen, läuft von selbst; PDFs öffnen in der Seite.
// Kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {filtern,termineAus,terminplanAus,startbilderAus,entscheidungenAus,fragenAus,wahlPruefen,wahlEintrag,fassungVon,planlaufAus,disziplinAus,dateienPruefen,angekommen} from '../../supabase/functions/pages-tuer/logik.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase-pages.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
const PID='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',S1='11111111-1111-4111-8111-111111111111',S2='22222222-2222-4222-8222-222222222222';
const bild=n=>`https://files.example.org/${n}.svg`;
const pub={veroeffentlicht:true,fuer_bauherr:true,fuer_fachplanung:true};
// «Entscheidung Fassade» liegt auf dem kritischen Weg, weil die interne Prüfung danach bis zur Abgabe reicht; auf dem
// Ausschnitt der Bauherrschaft (ohne die Prüfung) hätte sie Puffer.
const PLAN={project:{name:'Testhaus',phase:'LPH 3',start:'2026-09-01',end:'2027-02-26'},groups:[{id:'g1',name:'Planung'},{id:'g2',name:'Intern'}],tasks:[
  {id:1,name:'Entscheidung Fassade',start:'2027-01-11',end:'2027-01-15',category:'ag',group:'g1'},
  {id:2,name:'Interne Prüfung',start:'2027-01-15',end:'2027-02-26',category:'qa',group:'g2',note:'nur intern',dependencies:[{pred:1,rel:'EA',lagDays:0}]},
  {id:3,name:'Abgabe Entwurf',start:'2027-02-26',end:'2027-02-26',type:'milestone',category:'arch',group:'g1',dependencies:[{pred:2,rel:'EA',lagDays:0}]}]};
const ROH={
  seite:{titel:'Haus am See',ort:'Seestraße 1, Musterstadt',phase:'LPH 2 · Vorentwurf',titelbild:bild('titel'),startbilder:['m1','m3'],
    bereiche:{plaene:true,termine:true,verlauf:true,dokumente:true,bilder:true,kontakt:true,kosten:true},links:[{titel:'360°-Rundgang',url:'https://example.org/rundgang'}],
    kontakt:{buero:{name:'Musterbüro Architekten',adresse:'Musterstraße 1, 00000 Musterstadt',telefon:'+49 000 000000',
      leitung:{rolle:'Geschäftsführung',name:'Kim Muster',mail:'gf@example.org'}},personen:[{rolle:'Projektleitung',name:'Pat Muster',mail:'pl@example.org',telefon:'+49 000 000000-13'}]}},
  staende:[{id:S1,titel:'Vorentwurf · Abgabe',art:'praesentation',datum:'2026-10-27',...pub},
           {id:S2,titel:'Entwurf · Vorabzug 01',art:'vorabzug',datum:'2026-12-15',veroeffentlicht:false,fuer_bauherr:false,fuer_fachplanung:true}],
  plaene:[{id:'p1',titel:'Grundriss EG',gruppe:'grundrisse',massstab:'1:100',sortierung:10},{id:'p2',titel:'Ansicht Süd',gruppe:'ansichten',massstab:'1:100',sortierung:20},
    {id:'p3',titel:'Grundriss OG',gruppe:'grundrisse',massstab:'1:100',sortierung:30}],
  indizes:[{id:'i1',plan_id:'p1',stand_id:S1,index_bez:'',vorschau:bild('gr1'),klein:bild('gr1k'),datei:{name:'Grundriss EG.pdf',groesse:400000}},
           {id:'i2',plan_id:'p1',stand_id:S2,index_bez:'VA01',vorschau:bild('gr2'),klein:bild('gr2k'),datei:{name:'Grundriss EG VA01.pdf',groesse:420000}},
           {id:'i3',plan_id:'p2',stand_id:S1,index_bez:'',vorschau:bild('an1'),klein:bild('an1k'),datei:{name:'Ansicht Süd.pdf',groesse:300000}},
           {id:'i9',plan_id:'p3',stand_id:S1,index_bez:'',vorschau:bild('gr3'),klein:bild('gr3k'),datei:{name:'Grundriss OG.pdf',groesse:400000}}],
  medien:[{id:'m1',art:'bild',album:'Visualisierungen außen',titel:'Perspektive außen 1',vorschau:bild('v1'),klein:bild('v1k'),stand_id:S1,sortierung:1,...pub},
          {id:'m2',art:'bild',album:'Moodboards',titel:'Moodboard Licht',vorschau:bild('v2'),klein:bild('v2k'),stand_id:S1,sortierung:2,...pub},
          {id:'m3',art:'bild',album:'Visualisierungen außen',titel:'Unveröffentlichte Studie',vorschau:bild('v3'),klein:bild('v3k'),sortierung:3,veroeffentlicht:false,fuer_bauherr:true,fuer_fachplanung:true},
          {id:'m4',art:'video',album:'Film',titel:'Film zum Vorentwurf',vorschau:bild('f'),klein:bild('fk'),url:'https://files.example.org/film.mp4',sortierung:0,...pub},
          {id:'m5',art:'dokument',album:'Präsentationen',titel:'Vorentwurf · Präsentation',vorschau:bild('d'),klein:bild('dk'),datum:'2026-10-27',stand_id:S1,datei:{name:'Praesentation.pdf',typ:'application/pdf',groesse:17000000},sortierung:0,...pub},
          {id:'m6',art:'dokument',album:'Präsentationen',titel:'Raumprogramm',datum:'2026-10-27',datei:{name:'Raumprogramm.xlsx',groesse:10000},sortierung:1,...pub}],
  verlauf:[{id:'h1',datum:'2026-10-27',art:'planstand',titel:'Vorentwurf übergeben',stand_id:S1,...pub},{id:'h2',datum:'2026-12-01',art:'sonstiges',titel:'Interne Notiz zum Ablauf',veroeffentlicht:false,fuer_bauherr:true,fuer_fachplanung:true}],
  kosten:[{id:'k1',titel:'Kostenschätzung · Vorentwurf',stufe:'kostenschaetzung',datum:'2026-10-27',freigegeben_am:'2026-12-17T10:00:00Z',
    summen:[{kg:'300',titel:'Bauwerk – Baukonstruktionen',netto:1000000,brutto:1190000},{kg:'400',titel:'Bauwerk – Technische Anlagen',netto:200000,brutto:238000}],
    gesamt_netto:1200000,gesamt_brutto:1428000,datei:{name:'Kosten.pdf',groesse:100000},veroeffentlicht:true,fuer_bauherr:true,fuer_fachplanung:false}]
};
// Entscheidungen (21.12.2026): eine vorgelegte und eine vorbereitete Entscheidung; die Tür gibt nur die vorgelegte aus.
// Konten mit «-entsch» im Token haben den Bereich «Entscheidungen» eingeschaltet.
const EDOKS=[{id:'d1',project_id:PID,art:'entscheidungsliste'}];
// Woran eine Entscheidung hängt (23.12.2026): am 15.01. gebraucht, zehn Arbeitstage Luft bis zur Vergabe, dann rückt der Bezug.
const EPLAENE=[{id:'plan-0001',phase:'LPH8',state:{project:{start:'2027-01-04',end:'2027-03-26',calendar:{nonWorkingDates:[]}},tasks:[{id:'e',name:'Entscheidung Bauherrschaft: Bodenbelag',type:'milestone',start:'2027-01-15',end:'2027-01-15',dependencies:[]},
  {id:'v',name:'Boden vergeben',type:'task',start:'2027-02-01',end:'2027-02-26',dependencies:[{pred:'e',rel:'EA',lagDays:0}]},{id:'b',name:'Bezug',type:'milestone',start:'2027-03-26',end:'2027-03-26',dependencies:[{pred:'v',rel:'EA',lagDays:19}]}]}}];
const EZEILEN=[{id:'z1',dokument_id:'d1',nr:1,daten:{status:'vorgelegt',thema:'Bodenbelag Wohnen',frage:'Welcher Belag im Wohnbereich?',bis:'2027-01-15',
    empfehlung:'B',begruendung:'Robuster bei Fußbodenheizung',anlass:'Notiz nur fürs Büro',
    optionen:[{id:'A',text:'Parkett Eiche',kennwert:'180 €/m²',kennwert_quelle:'Kostenberechnung Fremdprojekt, Zeile 12',kennwert_beleg:'BKI 2024',menge:'100 m²',
        menge_quelle:'Kostenberechnung, Zeile 4',menge_beleg:'Kostenberechnung'},
      {id:'B',text:'Terrazzo',kennwert:'320 €/m²',menge:'100 m²',quelle:'Angebot vom 01.12.2026',termine:'+3 Wochen Trocknung'}]}},
  {id:'z2',dokument_id:'d1',nr:2,daten:{status:'vorbereitet',thema:'Treppe',optionen:[{id:'A',text:'Holz'}]}}];
let EWAHLEN=[];
// Fragen (23.12.2026): Konten mit «-fragen» im Token haben den Bereich eingeschaltet. FFEHLER: was die Tür der nächsten Frage entgegnet.
const K1='cccccccc-0000-4000-8000-000000000001',K2='cccccccc-0000-4000-8000-000000000002',K3='cccccccc-0000-4000-8000-000000000003',Q1='dddddddd-0000-4000-8000-000000000001',Q2='dddddddd-0000-4000-8000-000000000002',Q3='dddddddd-0000-4000-8000-000000000003';
const FZEILEN=[{id:K1,nr:4,daten:{sachverhalt:'Soll der Kamin bleiben?',verantwortlich:'AG',status:'offen'}},{id:K2,nr:7,daten:{sachverhalt:'Bauherr zögert bei der Küche',verantwortlich:'AG',status:'in Klärung',frist:'2099-02-01'}},{id:K3,nr:9,daten:{sachverhalt:'Wann beginnt der Rohbau?',verantwortlich:'ARCH',status:'offen'}}];
let FRAGEN=[],FFEHLER=null;
// Planlauf der Fachplanung (23.12.2026): Konten mit «-fach» sind eine Fachplanung, «-lauf» schaltet den Bereich ein. OBEN: was hochgeladen ist.
const LZEILEN=[{id:'l1',daten:{disziplin:'TWP',umfang01:'Deckenstärken, Stützenraster',erwartet01:'2027-01-05',umfang_end:'Pläne mit Index',erwartet_end:'2027-04-30'}},{id:'l2',daten:{disziplin:'HLS',umfang01:'Schächte und Technikflächen',erwartet01:'2027-01-05',eingang01:'2026-12-18'}}];
const LEINGANG=[{id:'e1',status:'eingegangen',eingetragen_am:'2026-12-18T10:00:00Z',inhalt:{fehlt:['Schemata']}}],LALT={id:'b0',disziplin:'HLS',art:'arbeitsstand',ergebnis:'',nachricht:'',von:'Hans Heiz',mail:'hans@example.org',dateien:[{name:'Schacht.pdf'}],status:'uebernommen',eingang_id:'e1',am:'2026-12-17T09:00:00Z'};
let LAUF=[],OBEN={},LFEHLER=null;
function antwort(token,body){
  const mitEntscheidungen=token.includes('-entsch');
  if(body.aktion==='waehlen'){
    const zeile=EZEILEN.find(z=>z.id===body.zeile);
    const fehler=wahlPruefen({sicht:token.startsWith('office')?'buero':'bauherr',seite:{bereiche:{entscheidungen:mitEntscheidungen}},dokument:EDOKS[0],zeile,projekt:body.projekt,
      variante:body.variante,fassung:body.fassung});
    if(fehler)return {error:fehler,status:fehler==='not_allowed'?403:fehler==='not_found'?404:409};
    EWAHLEN=[{zeile_id:zeile.id,...wahlEintrag({zeile,variante:body.variante,wer:'Ana Muster'}),am:'2026-12-21T09:00:00Z'},...EWAHLEN];
    return {ok:true,variante:body.variante};
  }
  if(body.aktion==='fragen'||body.aktion==='antworten'){
    if(FFEHLER){const f=FFEHLER;FFEHLER=null;return f}
    if(body.aktion==='fragen')FRAGEN=[{id:body.kennung,an:'buero',frage:body.frage,von:'Ana Muster',am:'2026-12-23T09:00:00Z',zeile_id:K3},...FRAGEN];else Object.assign(FRAGEN.find(f=>f.id===body.id),{antwort:body.antwort,antwort_von:'Ana Muster',antwort_am:'2026-12-23T09:05:00Z'});
    return {ok:true};
  }
  if(body.aktion==='beitrag'||body.aktion==='beitrag_da'){
    if(LFEHLER){const f=LFEHLER;LFEHLER=null;return f}
    let b=LAUF.find(x=>x.id===body.id);
    if(body.aktion==='beitrag'){
      const r=dateienPruefen(body.dateien,'o');if(r.fehler)return {error:r.fehler,status:400};
      if(!b)LAUF.unshift(b={id:body.id,von:'Tina Trag',mail:'tina@example.org'});
      Object.assign(b,{disziplin:body.disziplin,art:body.art,ergebnis:body.ergebnis,stand_id:body.stand||null,nachricht:body.nachricht,dateien:r.dateien,status:'laedt',am:'2026-12-23T09:00:00Z'});
      return {ok:true,dateien:r.dateien.map(d=>({name:d.name,url:'https://files.example.org/hoch/'+d.pfad}))};
    }
    const fehlt=angekommen(b.dateien,Object.entries(OBEN).map(([n,size])=>({name:n,metadata:{size}})));if(fehlt.length)return {error:'unvollstaendig',fehlt,status:409};
    b.status='da';return {ok:true};
  }
  if(body.aktion==='projekte'&&token==='pages-alt-token')return {konto:'pages',wer:'Test',projekte:[],ohne_seite:1};
  if(body.aktion==='projekte'&&token.endsWith('-zwei'))return {konto:token.startsWith('office')?'office':'pages',wer:'Test',ohne_seite:0,
    projekte:[{id:PID,titel:'Haus am See',ort:'Seeweg 1, Musterstadt',phase:'LPH 2'},{id:'aaaaaaaa-0000-4000-8000-0000000000b2',titel:'Haus am Hang',ort:'Hangweg 2, Musterstadt',phase:'Machbarkeitsstudie'}]};
  if(body.aktion==='projekte')return {konto:token.startsWith('office')?'office':'pages',wer:'Test',projekte:[{id:PID,titel:'Haus am See',phase:'LPH 2'}],ohne_seite:0};
  if(body.aktion==='datei')return {url:'https://files.example.org/datei.pdf',name:'datei.pdf'};
  const sicht=token.startsWith('office')?'buero':token.includes('-fach')?'fachplanung':'bauherr';
  const f=filtern({sicht,seite:ROH.seite,staende:ROH.staende,plaene:ROH.plaene,indizes:ROH.indizes,medien:ROH.medien,verlauf:ROH.verlauf,kosten:ROH.kosten});
  // wie die Tür: Startbilder nur, soweit die Person sie sehen darf; das Büro bekommt die Schalter dazu
  const sb=startbilderAus({sicht,seite:ROH.seite,medien:ROH.medien,staende:ROH.staende}).map(m=>({id:m.id,titel:m.titel,bild:m.vorschau,
    ...(sicht==='buero'?{stand_id:m.stand_id,veroeffentlicht:m.veroeffentlicht,fuer_bauherr:m.fuer_bauherr,fuer_fachplanung:m.fuer_fachplanung}:{})}));
  const seite={...ROH.seite,startbilder:sb,bereiche:{...ROH.seite.bereiche,...(mitEntscheidungen?{entscheidungen:true}:{}),...(token.includes('-raum')?{spielraum:true}:{}),...(token.includes('-fragen')?{fragen:true}:{}),...(token.includes('-lauf')?{planlauf:true}:{})}};
  const entscheidungen=entscheidungenAus({sicht,seite,dokumente:EDOKS,zeilen:EZEILEN,wahlen:EWAHLEN,plaene:EPLAENE,heute:'2026-12-23'}),fr=fragenAus({sicht,seite,fragen:FRAGEN,zeilen:FZEILEN});
  const planlauf=planlaufAus({sicht,seite,meine:disziplinAus(LAUF.filter(b=>b.mail==='tina@example.org')),mail:'tina@example.org',zeilen:LZEILEN,beitraege:[...LAUF,LALT],eingaenge:LEINGANG,staende:ROH.staende.map(x=>x.id===S2?{...x,veroeffentlicht:true}:x)});
  return {sicht,bearbeiten:sicht==='buero',projekt:{id:PID,nummer:'0000',name:'Testhaus'},seite,termine:termineAus(PLAN,sicht),terminplan:terminplanAus(PLAN,sicht),entscheidungen,...(planlauf?{planlauf}:{}),fragen:fr.fragen,...(sicht==='buero'?{fragen_offen:fr.offen}:{}),...f};
}
async function zu(page,v){await page.click(`#tabs a[href="#${v}"]`);await page.waitForSelector(`#v-${v}:not(.hidden)`)}
async function seite(sitzung,breite=1280){
  const page=await browser.newPage({viewport:{width:breite,height:900}});
  const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  await page.addInitScript(s=>{window.__officeSitzung=s.office||null;window.__pagesSitzung=s.pages||null;if(s.daten)window.__daten=s.daten},sitzung);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  // PDF.js kommt im Test nicht aus dem Netz: der Betrachter zeigt dann seinen Hinweis (die Tests rufen nie nach draußen).
  await page.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist/,r=>r.abort());
  const aufrufe=[];
  await page.route(/functions\/v1\/pages-tuer/,async r=>{const body=JSON.parse(r.request().postData()||'{}');const token=(r.request().headers().authorization||'').replace('Bearer ','');
    aufrufe.push({body,token});const a=antwort(token,body);const status=a.status||200;delete a.status;
    await r.fulfill({status,contentType:'application/json',body:JSON.stringify(a)})});
  await page.route(/files\.example\.org/,r=>r.request().method()==='PUT'?hoch(r):r.request().method()==='OPTIONS'?r.fulfill({status:200,headers:CORS}):r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#ccc"/></svg>'}));
  return {page,fehler,aufrufe};
}
// Der Speicher nimmt eine Datei an; PUTFEHLER: wie viele der nächsten er ablehnt.
const CORS={'access-control-allow-origin':'*','access-control-allow-methods':'PUT','access-control-allow-headers':'*'};let PUTFEHLER=0;
const hoch=r=>{if(PUTFEHLER>0){PUTFEHLER--;return r.fulfill({status:500,headers:CORS,body:'{}'})}OBEN[r.request().url().split('/').pop()]=(r.request().postDataBuffer()||'').length;return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:'{}'})};
const sichtbar=(page,sel)=>page.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)).catch(()=>false);
// Termine zeigt den Terminplan des Office selbst (terminplan.html?pages=1) im Rahmen: dessen Tabelle lesen.
async function terminplanText(page){
  const f=page.frameLocator('#tpRahmen');await f.locator('#leftScroll .row.task').first().waitFor({timeout:15000});
  return f.locator('#leftScroll').textContent();
}

test('Pages: die Bauherrschaft sieht nur ihr Projekt und nur Veröffentlichtes; Start als Galerie, Menü oben',async()=>{
  const {page,fehler,aufrufe}=await seite({pages:{access_token:'pages-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
  await page.goto(adresse('pages/'));
  await page.waitForSelector('#app:not(.hidden)');
  // Menü oben wie eine Website (Gari, 18.12.2026): eine schmale Kopfleiste über die ganze Breite, Büro, Projekt und
  // Bereiche in einer Zeile; keine Seitenleiste, keine Projektliste bei einem Projekt
  const kopf=await page.$eval('header#leiste',e=>{const r=e.getBoundingClientRect();return {top:r.top,h:r.height,w:r.width}});
  assert.equal(kopf.top,0);assert.ok(kopf.h<=64,`schmale Kopfleiste (${kopf.h} px)`);assert.equal(kopf.w,1280);
  assert.match(await page.textContent('header#leiste .marke-kopf'),/Titus Bernhard Architekten/);
  const reihe=await page.$$eval('#tabs .nav-item',e=>e.map(x=>Math.round(x.getBoundingClientRect().top)));
  assert.ok(reihe.length>3&&reihe.every(y=>y===reihe[0]),'die Bereiche stehen in einer Zeile');
  assert.ok(await page.$eval('#haupt',e=>e.getBoundingClientRect().left)<1,'keine Seitenleiste');
  assert.equal(await page.textContent('#projektName'),'Haus am See');
  assert.equal(await sichtbar(page,'#projektPfeil'),false,'ein Projekt: keine Wahl');
  assert.equal(await sichtbar(page,'#alsBox'),false);assert.equal(await sichtbar(page,'#bearbBtn'),false);
  // Start als Galerie (Gari, 21.12.2026, Vorlage «Vernissage»): zuerst der Film, stumm und von selbst, dann das
  // veröffentlichte Startbild; keine Pläne («en el Landing solo quiero Visualisierungen (y el vídeo)»). Keine Karten.
  assert.equal(await page.locator('#buehne img.folie').count(),1,'das unveröffentlichte Startbild fehlt');
  assert.equal(await page.locator('#v-start .card').count(),0,'keine Karten auf dem Start');
  assert.deepEqual(await page.$$eval('#startWand .wand-stueck',l=>l.map(x=>x.className.replace('wand-stueck ','').replace(' laeuft',''))),['art-video','art-bild']);
  assert.deepEqual(await page.$$eval('#startWand figcaption .nr',l=>l.map(x=>x.textContent)),['[01]','[02]']);
  assert.doesNotMatch(await page.textContent('#startWand'),/Grundriss|VA01|Unveröffentlichte Studie/,'keine Pläne auf dem Start');
  const film=await page.$eval('#startWand video',v=>({muted:v.muted,inline:v.playsInline,src:v.getAttribute('src')}));
  assert.deepEqual(film,{muted:true,inline:true,src:'https://files.example.org/film.mp4'},'der Film läuft stumm im Rahmen');
  // läuft von selbst; «Pause» hält an, «Abspielen» läuft weiter
  assert.equal(await page.textContent('#startWand .wand-lauf'),'Pause');
  await page.click('#startWand .wand-lauf');assert.equal(await page.textContent('#startWand .wand-lauf'),'Abspielen');
  assert.equal(await page.$eval('#startWand .wand-lauf',b=>b.getAttribute('aria-pressed')),'true');
  await page.click('#startWand .wand-lauf');assert.equal(await page.textContent('#startWand .wand-lauf'),'Pause');
  // nur die Bilder (Gari, 21.12.2026: «solo las imágenes en limpio»): kein Kasten daneben, kein Titel unter dem Menü
  assert.equal(await sichtbar(page,'#startInfo'),false);
  assert.equal(await page.locator('#v-start h1:visible,#v-start .fakt').count(),0);
  assert.ok(await page.$eval('#startWand',e=>e.getBoundingClientRect().left)<2,'die Wand beginnt am Rand');
  await page.click('#startWand .art-bild button');await page.waitForSelector('#vollbild[open]');
  assert.equal(await page.textContent('#vbTitel'),'Perspektive außen 1');assert.match(await page.textContent('#vbAktionen'),/Original laden/);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#vollbild').open);
  const tabs=await page.textContent('#tabs');for(const t of ['Start','Pläne','Termine','Kosten','Verlauf','Dokumente','Bilder','Kontakt'])assert.match(tabs,new RegExp(t));
  assert.doesNotMatch(tabs,/Modell/);
  // Pläne (Gari, 21.12.2026): zuerst die Übersicht mit allen Plänen, je Gruppe; ein Klick öffnet einen Plan einzeln
  await zu(page,'plaene');
  assert.equal(await page.locator('#standWahl option').count(),1,'der unveröffentlichte Vorabzug fehlt');
  assert.equal(await page.$eval('[data-plansicht="uebersicht"]',b=>b.getAttribute('aria-pressed')),'true');
  assert.equal(await page.locator('#planUebersicht .pl-karte').count(),3);
  assert.deepEqual(await page.$$eval('#planUebersicht .abschnitt h2',l=>l.map(x=>x.firstChild.textContent)),['Grundrisse','Ansichten']);
  assert.deepEqual(await page.$$eval('#gruppeWahl button',l=>l.map(x=>x.textContent)),['Alle Pläne3','Grundrisse2','Ansichten1']);
  await page.click('#gruppeWahl [data-gruppe="ansichten"]');assert.equal(await page.locator('#planUebersicht .pl-karte').count(),1);
  await page.click('#gruppeWahl [data-gruppe="alle"]');
  // Liste wie Planfred: Nummer, Plan, Maßstab, Index, Stand, Datum, Fassungen; rechts die Vorschau mit der Indexfolge
  await page.click('[data-plansicht="liste"]');
  assert.equal(await page.locator('#planTabelle tr[data-plan-wahl]').count(),3);
  // Gruppen hintereinander wie in der Übersicht (der Grundriss OG kommt nach der Ansicht, steht aber bei den Grundrissen);
  // Spalten ohne Inhalt (Nummer, Index) fallen weg
  assert.deepEqual(await page.$$eval('#planTabelle tr.gr',l=>l.map(x=>x.textContent)),['Grundrisse','Ansichten']);
  assert.deepEqual(await page.$$eval('#planTabelle tr[data-plan-wahl]',l=>l.map(x=>x.dataset.planWahl)),['p1','p3','p2']);
  assert.deepEqual(await page.$$eval('#planTabelle thead th',l=>l.map(x=>x.textContent)),['Plan','Maßstab','Stand','Datum','Fassungen','']);
  assert.equal(await page.textContent('#planVorschau h3'),'Grundriss EG');
  assert.match(await page.textContent('#planVorschau .pl-folge'),/Präsentation · Vorentwurf · Abgabe/);
  assert.doesNotMatch(await page.textContent('#planTabelle'),/VA01/,'der unveröffentlichte Vorabzug fehlt auch in der Indexfolge');
  await page.click('#planTabelle tr[data-plan-wahl="p2"] td.ti');
  assert.equal(await page.textContent('#planVorschau h3'),'Ansicht Süd');
  assert.equal(await page.$eval('#planTabelle tr[data-plan-wahl="p2"]',r=>r.getAttribute('aria-selected')),'true');
  // Einzeln wie die Mustermappe: schmale Liste, der Plan groß, ‹ › und Vollbild mit Pfeiltasten
  await page.click('[data-plansicht="uebersicht"]');await page.click('#planUebersicht [data-plan-oeffnen="p1"]');
  assert.equal(await page.evaluate(()=>localStorage.getItem('tba-pages-plansicht')),'einzeln','die Darstellung bleibt gemerkt');
  assert.equal(await page.locator('.pl-eintrag').count(),3);
  assert.doesNotMatch(await page.textContent('#planDetail'),/VA01/);
  assert.match(await page.textContent('.pl-titel'),/Grundriss EG/);
  await page.click('[data-planschritt="1"]');assert.match(await page.textContent('.pl-titel'),/Grundriss OG/,'in der Reihenfolge der Gruppen');
  await page.keyboard.press('ArrowLeft');assert.match(await page.textContent('.pl-titel'),/Grundriss EG/);
  await page.click('.pl-buehne img');await page.waitForSelector('#vollbild[open]');
  assert.equal(await page.textContent('#vbTitel'),'Grundriss EG');assert.equal(await page.textContent('#vbZaehler'),'1 von 3');
  await page.keyboard.press('ArrowRight');assert.equal(await page.textContent('#vbTitel'),'Grundriss OG');
  await page.click('#vbGroesser');assert.match(await page.$eval('#vbBild',i=>i.style.transform),/scale\(/);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#vollbild').open);
  // Termine wie im Office (Gari, 21.12.2026): derselbe Terminplan, nur lesen, nur die Vorgänge der Bauherrschaft
  await zu(page,'termine');
  assert.match(await page.getAttribute('#tpRahmen','src'),/terminplan\.html\?pages=1$/);
  const t=await terminplanText(page);assert.match(t,/Entscheidung Fassade/);assert.match(t,/Abgabe Entwurf/);assert.doesNotMatch(t,/Interne Prüfung/);
  const rahmen=page.frameLocator('#tpRahmen');
  assert.equal(await rahmen.locator('html.tp-pages').count(),1);
  for(const sel of ['#addTaskBtn','#exportJsonBtn','#printBtn','#assistantPanel','#lesenBtn'])assert.equal(await rahmen.locator(sel).isVisible(),false,sel);
  assert.equal(await rahmen.locator('#todayBtn').isVisible(),true,'Heute und Zoom bleiben');
  assert.deepEqual(await rahmen.locator('#timelineBody .tp-computed-critical').evaluateAll(l=>l.map(e=>e.dataset.id).sort()),['1','3'],
    'kritischer Weg wie im Office, auf dem ganzen Plan gerechnet');
  assert.equal(await rahmen.locator('#timelineBody [data-tp-netz]').count(),0,'keine Puffer');
  await zu(page,'bilder');
  assert.doesNotMatch(await page.textContent('#bilder'),/Unveröffentlichte Studie/);
  assert.match(await page.textContent('#bilder'),/360°-Rundgang/);
  // Galerie wie «Vernissage» (Gari, 21.12.2026); Index als Raster je Album
  assert.equal(await page.$eval('[data-bildsicht="galerie"]',b=>b.getAttribute('aria-pressed')),'true');
  assert.ok(await page.locator('#bilderWand .wand-stueck').count()>=2);
  await page.click('[data-bild="m1"]');await page.waitForSelector('#vollbild[open]');assert.equal(await page.textContent('#vbTitel'),'Perspektive außen 1');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#vollbild').open);
  assert.equal(await page.textContent('[data-bildsicht="index"]'),'Übersicht','«Index» klang nach Plänen');
  await page.click('[data-bildsicht="index"]');assert.ok(await page.locator('#bilder .bg .bild').count()>=2);
  await page.click('[data-bildsicht="galerie"]');
  await zu(page,'verlauf');assert.doesNotMatch(await page.textContent('#verlauf'),/Interne Notiz/);
  // zum Planstand auch die Präsentation desselben Stands; sie öffnet in der Seite, kein neues Fenster
  const fenster=[];page.context().on('page',p=>fenster.push(p));
  await page.click('#verlauf [data-datei="medium|m5|oeffnen"]');await page.waitForSelector('#pdfAnsicht[open]');
  assert.equal(await page.textContent('#pdfTitel'),'Vorentwurf · Präsentation');
  await page.waitForFunction(()=>/konnte nicht angezeigt werden/.test(document.querySelector('#pdfMeta').textContent));
  assert.ok(aufrufe.some(a=>a.body.aktion==='datei'&&a.body.id==='m5'&&a.body.zweck==='oeffnen'),'Zugriff wie bisher über die Tür');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#pdfAnsicht').open);
  await zu(page,'dokumente');assert.equal(await page.textContent('#dokumente .dtyp'),'XLSX','ohne Vorschau die Dateiart');
  assert.equal(await page.locator('#dokumente img[src=""]').count(),0);
  await page.click('#dokumente [data-datei="medium|m5|oeffnen"]');await page.waitForSelector('#pdfAnsicht[open]');
  await page.click('#pdfZu');await page.waitForFunction(()=>!document.querySelector('#pdfAnsicht').open);
  assert.equal(fenster.length,0,'«Öffnen» bleibt in der Seite');
  await zu(page,'kosten');
  const k=await page.textContent('#kosten');assert.match(k,/Kostenschätzung/);assert.match(k,/1\.190\.000\s€/);assert.match(k,/Gesamt/);
  await zu(page,'kontakt');assert.match(await page.textContent('#kontakt'),/Pat Muster/);
  // die Karte der Geschäftsführung steht nach dem Büro und vor der Projektleitung, mit ihrer Adresse
  assert.deepEqual(await page.$$eval('#kontakt .card > .meta:first-child',e=>e.map(x=>x.textContent)),['Architektur','Geschäftsführung','Projektleitung']);
  assert.equal(await page.getAttribute('#kontakt .card:nth-child(2) a','href'),'mailto:gf@example.org');
  // Telefon zum Antippen (Gari, 21.12.2026: «agrega mi número de teléfono y el de Titus, no solo los emails»)
  assert.equal(await page.getAttribute('#kontakt .card:nth-child(1) a[href^="tel:"]','href'),'tel:+49000000000');
  assert.equal(await page.getAttribute('#kontakt .card:nth-child(3) a[href^="tel:"]','href'),'tel:+4900000000013');
  assert.match(await page.textContent('#kontakt .card:nth-child(3)'),/Telefon\s*\+49 000 000000-13/);
  // der Name des Büros oben links führt zum Start, wie auf einer Website
  await page.click('header#leiste .marke-kopf');await page.waitForSelector('#v-start:not(.hidden)');
  assert.ok(aufrufe.every(a=>a.token==='pages-token'));
  assert.deepEqual(fehler,[]);
  await page.close();
});

test('Pages: spielt der Browser den Film nicht von selbst ab, läuft der Start nach 6 Sekunden weiter',async()=>{
  // Safari «Nie automatisch abspielen», iPad im Stromsparmodus: play() wird abgelehnt. Vorher stand der Lauf dann bis zur
  // Länge des Films und einer Minute auf dem Standbild. Der Schritt zum nächsten Stück ist ein scrollTo der Bahn (die
  // kleinen Testbilder passen nebeneinander, die Bahn kann hier nicht wirklich rollen).
  const {page,fehler}=await seite({pages:{access_token:'pages-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
  await page.addInitScript(()=>{
    window.__plays=0;HTMLMediaElement.prototype.play=function(){window.__plays++;return Promise.reject(new DOMException('blockiert','NotAllowedError'))};
    window.__schritte=[];const st=Element.prototype.scrollTo;
    Element.prototype.scrollTo=function(...a){if(this.classList?.contains('wand-bahn'))window.__schritte.push(performance.now());return st.apply(this,a)};
  });
  await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
  const t0=await page.evaluate(()=>performance.now());
  assert.deepEqual(await page.$$eval('#startWand .wand-stueck',l=>l.map(x=>x.className.replace('wand-stueck ','').replace(' laeuft',''))),['art-video','art-bild']);
  await page.waitForFunction(()=>window.__plays>0);
  await page.waitForFunction(()=>window.__schritte.length>0,null,{timeout:9000});
  const t1=await page.evaluate(()=>window.__schritte[0]);
  assert.ok(t1-t0>4500&&t1-t0<8500,`nach rund 6 s zum nächsten Stück (${Math.round(t1-t0)} ms)`);
  assert.equal(await page.locator('#startWand .laeuft').count(),0,'der Film gilt nicht als laufend');
  assert.deepEqual(fehler,[]);
  await page.close();
});

test('Pages: das Büro wählt Startbilder, bearbeitet mit Schaltern und sieht die Seite als Bauherrschaft',async()=>{
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});
  await page.goto(adresse('pages/'));
  await page.waitForSelector('#app:not(.hidden)');
  assert.equal(await sichtbar(page,'#alsBox'),true);assert.equal(await sichtbar(page,'#bearbBtn'),true);
  // zwei Startbilder am Anfang der Galerie, in der gewählten Reihenfolge
  assert.equal(await page.locator('#buehne img.folie').count(),2);
  await page.click('#bearbBtn');await page.waitForSelector('#startWerkzeug:not(.hidden)');
  await page.click('[data-aktion="startbilder"]');await page.waitForSelector('#sbRaster .sb-bild');
  assert.equal(await page.locator('#sbRaster .sb-bild').count(),3,'alle Bilder, keine Filme');
  assert.equal(await page.textContent('#sbRaster [data-sb="m3"] .sb-nr'),'2');
  await page.click('#sbRaster [data-sb="m2"]');assert.equal(await page.textContent('#sbRaster [data-sb="m2"] .sb-nr'),'3');
  await page.click('#dlgKnoepfe button.b');
  await page.waitForFunction(()=>window.__schreiben.some(w=>w.tabelle==='office_pages_seiten'));
  assert.deepEqual((await page.evaluate(()=>window.__schreiben.find(w=>w.tabelle==='office_pages_seiten'))).werte,{startbilder:['m1','m3','m2']});
  // Pläne: der Vorabzug mit Schaltern (einzeln)
  await zu(page,'plaene');await page.click('[data-plansicht="einzeln"]');
  assert.equal(await page.locator('#standWahl option').count(),2,'das Büro sieht auch den Vorabzug');
  await page.selectOption('#standWahl',S2);
  assert.match(await page.textContent('#planDetail'),/VA01/);
  await page.click('#standInfo input[data-s$="|veroeffentlicht"]');
  await page.waitForFunction(()=>window.__schreiben.some(w=>w.tabelle==='office_pages_staende'));
  assert.deepEqual((await page.evaluate(()=>window.__schreiben.find(w=>w.tabelle==='office_pages_staende'))).werte,{veroeffentlicht:true});
  await zu(page,'bilder');assert.match(await page.textContent('#bilder'),/Unveröffentlichte Studie/);
  await zu(page,'termine');assert.match(await terminplanText(page),/Interne Prüfung/,'das Büro sieht den ganzen Terminplan');
  await page.selectOption('#alsWahl','bauherr');
  assert.equal(await sichtbar(page,'#bearbBtn'),false);
  await page.frameLocator('#tpRahmen').locator('#leftScroll').filter({hasNotText:'Interne Prüfung'}).waitFor({timeout:15000});
  assert.doesNotMatch(await terminplanText(page),/Interne Prüfung/,'als Bauherrschaft nur deren Vorgänge');
  assert.match(await terminplanText(page),/Entscheidung Fassade/);
  await zu(page,'bilder');assert.doesNotMatch(await page.textContent('#bilder'),/Unveröffentlichte Studie/);
  await zu(page,'start');assert.equal(await page.locator('#buehne img.folie').count(),1,'als Bauherrschaft nur das veröffentlichte Startbild');
  // das Büro: Ansicht und Bearbeiten in der Kopfleiste rechts, ohne den eigenen Namen; nichts überlappt die Bereiche
  await page.selectOption('#alsWahl','buero');await zu(page,'kontakt');
  assert.equal(await sichtbar(page,'#bearbBtn'),true);assert.equal(await sichtbar(page,'header#leiste .marke-kopf'),false);
  const knopf=await page.$eval('#bearbBtn',e=>e.getBoundingClientRect().top),zeile=await page.$eval('#tabs .nav-item',e=>e.getBoundingClientRect().top);
  assert.ok(Math.abs(knopf-zeile)<6,'Bearbeiten steht in der Kopfleiste');
  const pr=await page.$eval('#projekt',e=>e.getBoundingClientRect().right),nav=await page.$eval('#tabs',e=>e.getBoundingClientRect().left);
  assert.ok(pr<=nav+1,'das Projekt überlappt die Bereiche nicht');
  assert.deepEqual(fehler,[]);
  await page.close();
});

test('Pages: Anmeldung führt Büro-Adressen zum Office und alle anderen zu Pages; Telefon mit einer Zeile oben und «⋯»',async()=>{
  const {page,fehler}=await seite({},390);
  await page.goto(adresse('pages/'));
  await page.waitForSelector('#anmeldung:not(.hidden)');
  await page.fill('#anmMail','ana@example.org');await page.fill('#anmPasswort','geheim-passwort');await page.click('#anmFormular button.b');
  await page.waitForSelector('#app:not(.hidden)');
  assert.deepEqual(await page.evaluate(()=>window.__anmeldungMit),['pages:ana@example.org']);
  const oben=await page.$eval('#leiste',e=>e.getBoundingClientRect().height);assert.ok(oben<=60,`eine Zeile oben (${oben} px)`);
  // Start am Telefon (Gari, 21.12.2026: «no está tan chic así»): oben eine Bildstrecke mit allen Stücken nebeneinander, je
  // eines über die ganze Breite, die von selbst läuft; darunter Name und Menü als Liste, keine Bilder mehr unter dem Menü.
  // Oben nur Kürzel und «⋯».
  const strecke=await page.evaluate(()=>{const b=document.querySelector('#startWand .wand-bahn'),i=document.querySelector('#startInfo');
    const st=[...b.querySelectorAll('.wand-stueck')].map(x=>x.getBoundingClientRect());
    return {richtung:getComputedStyle(b).flexDirection,oben:st.map(r=>Math.round(r.top)),links:st.map(r=>Math.round(r.left)),breite:st.map(r=>Math.round(r.width)),
      unten:Math.max(...st.map(r=>r.bottom)),info:i.getBoundingClientRect().top,zaehler:document.querySelector('#startWand .wand-zaehler').textContent,
      knopf:document.querySelector('#startWand .wand-lauf')?.textContent||''}});
  assert.equal(strecke.richtung,'row');assert.deepEqual(strecke.breite,[390,390]);assert.deepEqual(strecke.links,[0,390]);
  assert.ok(strecke.oben.every(y=>y===strecke.oben[0]),'nebeneinander');assert.ok(strecke.unten<=strecke.info,'alle Stücke über dem Namen');
  assert.equal(strecke.zaehler,'01 / 02');assert.equal(strecke.knopf,'Pause');
  assert.equal(await sichtbar(page,'#startInfo h1'),true);assert.equal(await page.textContent('#startInfo h1'),'Haus am See');
  assert.deepEqual(await page.$$eval('#startInfo .start-menue a',a=>a.map(x=>x.textContent.replace('›','').trim())),['Pläne','Termine','Kosten','Verlauf','Dokumente','Bilder','Kontakt']);
  assert.equal(await page.$eval('#tabs',e=>getComputedStyle(e).visibility),'hidden');
  await page.click('#startInfo .start-menue a[href="#plaene"]');await page.waitForSelector('#v-plaene:not(.hidden)');
  assert.equal(await page.$eval('#tabs',e=>getComputedStyle(e).visibility),'visible');
  for(const v of ['start','plaene','bilder','kosten']){await page.evaluate(h=>location.hash=h,v);await page.waitForSelector(`#v-${v}:not(.hidden)`);
    const [sw,iw]=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);assert.ok(sw<=iw,`${v}: ${sw} > ${iw}`)}
  assert.equal(await sichtbar(page,'#abmelden'),false,'Abmelden steckt unter «⋯»');
  await page.click('#mehrKnopf');assert.equal(await sichtbar(page,'#abmelden'),true);
  assert.match(await page.textContent('#untenProjekt'),/Haus am See/);
  await page.click('#abmelden');await page.waitForSelector('#anmeldung:not(.hidden)');
  await page.fill('#anmMail','pl@bernhardarchitekten.com');await page.fill('#anmPasswort','geheim-passwort');await page.click('#anmFormular button.b');
  await page.waitForSelector('#app:not(.hidden)');
  assert.deepEqual(await page.evaluate(()=>window.__anmeldungMit),['pages:ana@example.org','office:pl@bernhardarchitekten.com']);
  assert.deepEqual(fehler,[]);
  await page.close();
});

test('Pages: wessen Projekt noch auf der bisherigen Seite liegt, kommt gleich dorthin (gleiche Anmeldung)',async()=>{
  const {page}=await seite({pages:{access_token:'pages-alt-token',user:{id:'u2',email:'bert@example.org',user_metadata:{}}}});
  await page.goto(adresse('pages/?projekt=testhaus'));
  await page.waitForURL(/\/pages\/alt\.html\?projekt=testhaus$/);
  await page.close();
});

test('Pages im Office (Work → Pages): Reiterzeile statt zweiter Leiste, kein Abmelden, Zugänge über hub-office, Seite anlegen',async()=>{
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});
  const hubAufrufe=[];
  await page.route(/functions\/v1\/hub-office/,async r=>{const b=JSON.parse(r.request().postData()||'{}');hubAufrufe.push(b);
    const antworten={status:{hub:{slug:'0000-testhaus'},darf_verwalten:true,seite:'https://tbarchitekten.github.io/pages/',
      zugaenge:[{user_id:'z1',name:'Ana Muster',email:'ana@example.org',rolle:'bauherr',angemeldet_am:'2026-12-01T10:00:00Z'}]},
      zugang_anlegen:{name:'Bert Muster',email:'bert@example.org',startpasswort:'Start-Abcd-1234',seite:'https://tbarchitekten.github.io/pages/'}};
    await r.fulfill({contentType:'application/json',body:JSON.stringify(antworten[b.action]||{})})});
  await page.goto(adresse(`pages/?projekt=${PID}&im=office`));
  await page.waitForSelector('#app:not(.hidden)');
  assert.equal(await page.evaluate(()=>document.body.classList.contains('eingebettet')),true);
  assert.equal(await sichtbar(page,'#projekt'),false,'das Projekt wählt das Office');
  assert.equal(await sichtbar(page,'#abmelden'),false,'abmelden im Office');
  assert.equal(await page.getAttribute('#neuFenster','href'),`./?projekt=${PID}`);
  assert.ok(await page.$eval('#leiste',e=>e.getBoundingClientRect().height)<70,'eine Reiterzeile oben');
  assert.ok(await page.$eval('#haupt',e=>e.getBoundingClientRect().left)<4,'keine zweite Seitenleiste');
  await zu(page,'zugaenge');
  await page.waitForSelector('#zugaenge table');
  assert.match(await page.textContent('#zugaenge'),/Ana Muster/);assert.match(await page.textContent('#zugaenge'),/zuletzt angemeldet am 01\.12\.2026/);
  await page.fill('#zgForm [name=name]','Bert Muster');await page.fill('#zgForm [name=email]','bert@example.org');
  await page.click('#zgForm button[type=submit]');
  await page.waitForSelector('#zgText');
  assert.match(await page.textContent('#zgText'),/Startpasswort: Start-Abcd-1234/);
  const anlegen=hubAufrufe.find(b=>b.action==='zugang_anlegen');
  assert.deepEqual({projekt:anlegen.projekt,name:anlegen.name,email:anlegen.email,rolle:anlegen.rolle},{projekt:PID,name:'Bert Muster',email:'bert@example.org',rolle:'bauherr'});
  // ein Projekt des Office ohne Seite: die Projektleitung legt sie an; allen anderen sagt die Seite, wer das ist
  const ANDERES='cccccccc-cccc-4ccc-8ccc-cccccccccccc',leute=(leitung,rolle='member')=>[{office_projects:[{id:ANDERES,number:'2799',name:'Anderes Haus',projektleiter_id:leitung}],office_members:[{user_id:'u-office',display_name:'Erika Beispiel',role:rolle},{user_id:'u-leitung',display_name:'Jan Leitung',role:'member'}],office_project_members:[{project_id:ANDERES,user_id:'u-office'}]}][0];
  for(const [daten,knopf] of [[leute('u-leitung'),false],[{...leute('u-leitung'),office_project_members:[]},null],[leute('u-leitung','admin'),true],[leute('u-office'),true]]){
    const z=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}},daten});await z.page.route(/functions\/v1\/hub-office/,r=>r.fulfill({contentType:'application/json',body:'{}'}));
    await z.page.goto(adresse(`pages/?projekt=${ANDERES}&im=office`));await z.page.waitForSelector('#laden .card');assert.equal(await z.page.locator('#seiteAnlegen').count(),knopf?1:0);
    if(knopf===false)assert.match(await z.page.textContent('#laden'),/Die Seite legt die Projektleitung an: Jan Leitung\./);
    if(knopf===null){const t=await z.page.textContent('#laden');assert.match(t,/Pages sieht das Projektteam\. Die Projektleitung nimmt Sie ins Team auf: Jan Leitung\./);assert.doesNotMatch(t,/Noch keine Seite/,'ob es eine gibt, weiß sie nicht')}assert.deepEqual(z.fehler,[]);await z.page.close();
  }
  await page.goto(adresse(`pages/?projekt=${ANDERES}&im=office`));
  await page.waitForSelector('#seiteAnlegen');
  await page.click('#seiteAnlegen');
  // Nach dem Anlegen lädt die Seite neu; mitten darin gibt es weder __schreiben noch ein Dokument, das antwortet. Dann noch einmal fragen.
  let neu=null;for(let i=0;i<150&&!neu;i++){neu=await page.evaluate(()=>(window.__schreiben||[]).find(w=>w.tabelle==='office_pages_seiten'&&w.aktion==='insert')?.werte||null).catch(()=>null);if(!neu)await page.waitForTimeout(100)}
  assert.ok(neu,'die Seite ist angelegt');
  assert.equal(neu.project_id,ANDERES);
  assert.deepEqual(fehler,[]);
  await page.close();
});

// Gari, 17.12.2026 (iPhone-App): «me pide que haga Login de nuevo en Pages … ya estoy dentro de Office». In der App gehört
// die Sitzung des Office der App; die Seiten in Work leihen sie über die Brücke des Hauptrahmens (WINDOW_NATIVE).
test('Pages im Reiter der iPhone-App: Sitzung der App über die Brücke, keine zweite Anmeldung, nie abgemeldet',async()=>{
  const {page,fehler,aufrufe}=await seite({});
  await page.route(/\/__app\.html$/,r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><script>
    window.__rufe=[];
    window.WINDOW_NATIVE={available:true,version:1,call:async type=>{window.__rufe.push(type);
      return type==='session.get'?{v:1,ok:true,session:{access_token:'office-app-token',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'u-office',email:'pl@bernhardarchitekten.com'}}}:{v:1,ok:true}}};
    </script><iframe src="/pages/?projekt=${PID}&im=office" style="width:1200px;height:800px;border:0"></iframe>`}));
  // die erste Antwort der Tür: abgelaufen; Pages holt die Sitzung einmal neu von der App, statt abzumelden
  let einmal=true;
  await page.route(/functions\/v1\/pages-tuer/,r=>{if(einmal){einmal=false;return r.fulfill({status:401,contentType:'application/json',body:'{"error":"abgelaufen"}'})}return r.fallback()});
  await page.goto(adresse('__app.html'));
  let rahmen=null;
  for(let i=0;i<50&&!rahmen;i++){rahmen=page.frames().find(f=>f.url().includes('/pages/'))||null;if(!rahmen)await page.waitForTimeout(100)}
  await rahmen.waitForSelector('#app:not(.hidden)');
  assert.equal(await rahmen.evaluate(()=>document.getElementById('anmeldung').classList.contains('hidden')),true,'keine Anmeldung von Pages');
  assert.ok(aufrufe.length>0&&aufrufe.every(a=>a.token==='office-app-token'),'die Tür bekommt die Sitzung der App');
  assert.equal(await rahmen.evaluate(()=>localStorage.getItem('tba-office-auth-v2')),null,'keine eigene Sitzung im Speicher');
  const rufe=await page.evaluate(()=>window.__rufe);
  assert.ok(rufe.filter(t=>t==='session.get').length>=2,'nach 401 einmal frisch von der App');
  assert.ok(!rufe.includes('session.signOut'),'Pages meldet die App nie ab');
  assert.equal(await rahmen.evaluate(()=>getComputedStyle(document.getElementById('abmelden')).display),'none');
  assert.equal(await rahmen.evaluate(()=>getComputedStyle(document.getElementById('neuFenster')).display),'none','«Eigenes Fenster» führt in der App nur aus ihr hinaus');
  assert.deepEqual(fehler,[]);
  await page.close();
});

// Gari, 18.12.2026: «con vista tipo Bauherren … me aparece también la posibilidad de ver el proyecto de Bernried, ¿por qué?»
// Die weiteren Projekte unter dem Menü sind für Zugänge von Pages mit mehreren Projekten; das Büro sieht alle Seiten, das
// gehört weder in die Ansicht als Bauherrschaft noch in den Reiter des Office.
test('Pages am Telefon: «Weitere Projekte» nur für Zugänge von Pages, nicht für das Büro in der Ansicht als Bauherrschaft',async()=>{
  let {page,fehler}=await seite({pages:{access_token:'pages-token-zwei',user:{id:'u-b',email:'bauherr@example.org',user_metadata:{}}}},390);
  await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
  assert.equal(await page.locator('#startInfo .start-weitere').count(),1);
  assert.match(await page.textContent('#startInfo'),/Haus am Hang/);assert.match(await page.textContent('#startInfo'),/Hangweg 2, Musterstadt/);
  assert.deepEqual(fehler,[]);await page.close();
  for(const adr of ['pages/?projekt='+PID,'pages/?projekt='+PID+'&im=office']){
    ({page,fehler}=await seite({office:{access_token:'office-token-zwei',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}},390));
    await page.goto(adresse(adr));await page.waitForSelector('#app:not(.hidden)');
    await page.click('#mehrKnopf');await page.selectOption('#alsWahl','bauherr');await page.waitForTimeout(150);
    assert.equal(await page.locator('#startInfo .start-weitere').count(),0,adr+': das Büro sieht keine Liste anderer Projekte');
    assert.doesNotMatch(await page.textContent('#startInfo'),/Haus am Hang/);
    assert.deepEqual(fehler,[]);await page.close();
  }
});

// Lücke 6 der Systemkarte (21.12.2026): Kostenstand aus der Kostenberechnung des Office und Planstand in die Liste «Ausgaben».
test('Pages im Büro: Kostenstand aus der Kostenberechnung (jetzt festhalten oder ein Stand) und Planstand in die Liste «Ausgaben»',async()=>{
  const KB='tba.office.kostenberechnung.v1',pos=(id,kg,menge,wert)=>({id,kg,titel:id,modus:'menge',menge,einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert}});
  const st=(wert)=>({schema:KB,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},elemente:[],gruppen:{},
    katalog:[{kg:'300',titel:'Bauwerk (Test)'},{kg:'330',titel:'Wände (Test)'},{kg:'400',titel:'Technik (Test)'},{kg:'410',titel:'Wasser (Test)'}],
    positionen:[pos('a','330','100',wert),pos('b','410','10','1200')]});
  const daten={office_kosten_instances:[{id:'kb1',project_id:PID,phase:'LPH3',is_archived:false,updated_at:'2026-12-20T10:00:00Z',server_revision:5,state:{...st('250'),stufe:'fortschreibung'}}],
    office_kosten_versions:[{id:'v1',instance_id:'kb1',label:'Kostenbesprechung',created_at:'2026-12-10T09:00:00Z',state:{...st('200'),stufe:'schaetzung'}}],
    office_projektdokumente:[],office_projektdokument_zeilen:[]};
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}},daten});
  await page.goto(adresse('pages/'));
  await page.waitForSelector('#app:not(.hidden)');
  await page.evaluate(()=>{window.__schreiben.length=0;sessionStorage.removeItem('__schreiben')});
  await page.click('#bearbBtn');
  await zu(page,'kosten');
  await page.click('[data-aktion="kosten-kb"]');
  await page.waitForFunction(()=>/Gesamt/.test(document.querySelector('#fVorschau')?.textContent||''));
  assert.match(await page.textContent('#fVorschau'),/Gesamt 37\.000\s€ netto · 44\.030\s€ brutto · 2 Kostengruppen/);
  assert.deepEqual(await page.$$eval('#fStandKb option',o=>o.map(x=>x.value)),['jetzt','v1']);
  assert.equal(await page.inputValue('#fStufe'),'kostenberechnung');
  assert.match(await page.inputValue('#fTitel'),/^Kostenfortschreibung · \d\d\.\d\d\.\d{4}$/,'heißt, wie sie in der Kostenberechnung heißt (23.12.2026)');
  assert.equal(await page.isChecked('#fFp'),false,'für die Fachplanung aus');
  // ein festgehaltener Stand
  await page.selectOption('#fStandKb','v1');
  await page.waitForFunction(()=>/32\.000/.test(document.querySelector('#fVorschau')?.textContent||''));
  assert.equal(await page.inputValue('#fTitel'),'Kostenbesprechung');assert.equal(await page.inputValue('#fStufe'),'kostenschaetzung','die Stufe des gewählten Stands');
  await page.click('#dlgKnoepfe button.b');
  await page.waitForFunction(()=>window.__schreiben.some(w=>w.tabelle==='office_pages_kosten'));
  let k=(await page.evaluate(()=>window.__schreiben)).find(w=>w.tabelle==='office_pages_kosten').werte;
  assert.deepEqual({titel:k.titel,stufe:k.stufe,datum:k.datum,v:k.kosten_version_id,n:k.gesamt_netto,b:k.gesamt_brutto,s:k.summen.map(z=>[z.kg,z.netto])},
    {titel:'Kostenbesprechung',stufe:'kostenschaetzung',datum:'2026-12-10',v:'v1',n:32000,b:38080,s:[['300',20000],['400',12000]]});
  assert.equal(k.fuer_fachplanung,false);assert.equal(k.veroeffentlicht,false);assert.ok(k.freigegeben_am&&k.freigegeben_von==='u-office');
  assert.equal((await page.evaluate(()=>window.__schreiben)).some(w=>w.tabelle==='office_kosten_versions'),false,'ein vorhandener Stand wird nicht noch einmal festgehalten');
  // jetzt festhalten: erst die Fassung in der Kostenberechnung, dann der Eintrag mit ihr
  await page.click('[data-aktion="kosten-kb"]');
  await page.waitForFunction(()=>/37\.000/.test(document.querySelector('#fVorschau')?.textContent||''));
  await page.fill('#fTitel','Kostenberechnung · Entwurf');
  await page.click('#dlgKnoepfe button.b');
  await page.waitForFunction(()=>window.__schreiben.filter(w=>w.tabelle==='office_pages_kosten').length===2);
  const w=await page.evaluate(()=>window.__schreiben);
  const ver=w.find(x=>x.tabelle==='office_kosten_versions');
  assert.equal(ver.werte.label,'Freigabe für Pages · Kostenberechnung · Entwurf');assert.equal(ver.werte.server_revision,5);assert.equal(ver.werte.instance_id,'kb1');
  k=w.filter(x=>x.tabelle==='office_pages_kosten')[1].werte;
  assert.equal(k.kosten_version_id,'neu-'+(w.indexOf(ver)+1),'der Eintrag trägt die neue Fassung');
  assert.equal(k.gesamt_netto,37000);
  // Planstand «Vorentwurf · Abgabe» in die Liste «Ausgaben»: die Liste entsteht, die Zeile nennt Pläne und Empfänger
  await zu(page,'plaene');
  await page.selectOption('#standWahl',S1);
  await page.click('[data-aktion="stand-ausgabe"]');
  await page.waitForFunction(()=>window.__schreiben.some(w=>w.tabelle==='office_projektdokument_zeilen'));
  const ws=await page.evaluate(()=>window.__schreiben);
  const {id:kennung,...liste}=ws.find(x=>x.tabelle==='office_projektdokumente').werte;assert.match(kennung,/^[0-9a-f-]{36}$/,'die Kennung vergibt die Seite (shared/netz.js)');assert.deepEqual(liste,{project_id:PID,art:'ausgaben',owner_id:'u-office',meta:{}});
  assert.deepEqual(ws.find(x=>x.tabelle==='office_projektdokument_zeilen').werte.daten,{datum:'2026-10-27',anlass:'Pages: Vorentwurf · Abgabe',meilenstein:'',
    empfaenger:'Bauherrschaft und Fachplanung (Pages)',formate:'PDF',inhalt:'Grundriss EG · Ansicht Süd · Grundriss OG',versandweg:'Pages',nachweis:'Pages · Vorentwurf · Abgabe'});
  await page.waitForSelector('#meldung.an');
  assert.match(await page.textContent('#meldung'),/In der Liste «Ausgaben» vermerkt: Vorentwurf · Abgabe, 3 Pläne\./);
  // ein zweites Mal nicht
  await page.evaluate(pid=>{window.__daten.office_projektdokumente=[{id:'d9',project_id:pid,art:'ausgaben'}];
    window.__daten.office_projektdokument_zeilen=[{id:'z1',dokument_id:'d9',daten:{nachweis:'Pages · Vorentwurf · Abgabe',datum:'2026-10-27'}}]},PID);
  const vorher=(await page.evaluate(()=>window.__schreiben)).length;
  await page.click('[data-aktion="stand-ausgabe"]');
  await page.waitForFunction(()=>/schon in der Liste/.test(document.querySelector('#meldung')?.textContent||''));
  assert.equal((await page.evaluate(()=>window.__schreiben)).length,vorher);
  assert.deepEqual(fehler,[]);
  await page.close();
});

// Pläne hochladen (22.12.2026): der Dateiname trägt die Plannummer; vor dem Hochladen steht je Datei, was daraus wird.
test('Pages im Büro: Pläne hochladen zeigt vorher Nummer, Titel und Index; Titel aus der Planliste, kein erfundener Index',async()=>{
  const daten={office_projects:[{id:PID,number:'2701'}],office_projektdokumente:[{id:'pl',project_id:PID,art:'planliste',meta:{}}],
    office_projektdokument_zeilen:[{id:'z1',dokument_id:'pl',nr:1,daten:{planart:'GR',geschoss:'EG',lfd:'1',titel:'Grundriss Erdgeschoss',massstab:'1:100'}},
      {id:'z2',dokument_id:'pl',nr:2,daten:{planart:'SC',geschoss:'AA',lfd:'1',titel:'Schnitt A-A',massstab:'1:100'}}]};
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}},daten});
  await page.goto(adresse('pages/#plaene'));
  await page.waitForSelector('#app:not(.hidden)');
  await page.evaluate(()=>{window.__schreiben.length=0;sessionStorage.removeItem('__schreiben')});
  await page.click('#bearbBtn');
  await page.selectOption('#standWahl',S2);
  await page.click('[data-aktion="plaene-hoch"]');
  const pdf=name=>({name,mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 test')});
  await page.setInputFiles('#fDateien',[pdf('2701-2-GR-EG-01_VA02 Grundriss EG.pdf'),pdf('2701-2-SC-AA-01.pdf'),pdf('Ansicht Süd 1-100 VA02.pdf'),pdf('2701-2-TH-LIC-01_VA02 Lichtkonzept.pdf')]);
  await page.waitForSelector('.plantab');
  const zeilen=await page.$$eval('.plantab tbody tr',l=>l.map(r=>[r.children[0].querySelector('.meta').textContent,r.children[1].textContent,...[...r.querySelectorAll('input')].map(i=>i.value)]));
  assert.deepEqual(zeilen,[['neue Fassung','2701-2-GR-EG-01','Grundriss EG','VA02'],['aus der Planliste','2701-2-SC-AA-01','Schnitt A-A',''],
    ['neue Fassung','–','Ansicht Süd','VA02'],['neuer Plan','2701-2-TH-LIC-01','Lichtkonzept','VA02']]);
  assert.match(await page.textContent('.plantab-hinweis'),/^Bei einem Plan steht kein Index im Dateinamen\. Er gehört in den Plankopf/);
  assert.equal(await page.$$eval('.plantab input.fehlt',l=>l.length),1);
  await page.setViewportSize({width:390,height:800});
  assert.equal(await page.$eval('#dlg',x=>x.scrollWidth<=x.clientWidth+1),true,'am Telefon ohne Querscrollen');
  await page.setViewportSize({width:1280,height:900});
  await page.fill('[data-pt="index"][data-i="1"]','VA02');
  assert.equal(await page.$$eval('.plantab input.fehlt',l=>l.length),0);
  await page.click('#dlgKnoepfe .b');
  await page.waitForFunction(()=>!document.getElementById('dlg').open);
  const geschrieben=await page.evaluate(()=>window.__schreiben);
  const indizes=geschrieben.filter(x=>x.tabelle==='office_pages_plan_indizes').map(x=>[x.werte.plan_id.startsWith('neu')?'neu':x.werte.plan_id,x.werte.index_bez]);
  assert.deepEqual(indizes,[['p1','VA02'],['neu','VA02'],['p2','VA02'],['neu','VA02']]);
  const neu=geschrieben.filter(x=>x.tabelle==='office_pages_plaene'&&x.aktion==='insert').map(x=>[x.werte.nummer,x.werte.titel,x.werte.gruppe,x.werte.massstab,x.werte.planliste_zeile_id]);
  assert.deepEqual(neu,[['2701-2-SC-AA-01','Schnitt A-A','schnitte','1:100','z2'],['2701-2-TH-LIC-01','Lichtkonzept','sonstige',null,null]]);
  assert.deepEqual(geschrieben.filter(x=>x.tabelle==='office_pages_plaene'&&x.aktion==='update').map(x=>x.werte),[{planliste_zeile_id:'z1',nummer:'2701-2-GR-EG-01'}],'der vorhandene Plan kennt jetzt seine Zeile');
  assert.deepEqual(fehler,[]);
  await page.close();
});

// Die spätere Antwort des vorigen Projekts darf die Seite des neuen nicht ersetzen (Durchsicht vom 22.12.2026).
test('Pages mit zwei Projekten: Wer schnell wechselt, sieht das Projekt, das gewählt ist',async()=>{
  const ZWEI='aaaaaaaa-0000-4000-8000-0000000000b2',{page,fehler}=await seite({pages:{access_token:'pages-token-zwei',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});let langsam='';
  await page.route(/functions\/v1\/pages-tuer/,async r=>{const body=JSON.parse(r.request().postData()||'{}');if(body.aktion!=='seite')return r.fallback();const a=antwort('pages-token-zwei',body);a.seite={...a.seite,titel:body.projekt===ZWEI?'Haus am Hang':'Haus am See'};
    if(body.projekt===langsam)await new Promise(t=>setTimeout(t,1200));await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(a)})});
  await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');const waehle=async id=>{await page.click('#projektKnopf');await page.click('#projektMenue [data-projekt="'+id+'"]')},titel=()=>page.$eval('#v-start h1',e=>e.textContent.trim());
  await waehle(ZWEI);await page.waitForFunction(()=>/Haus am Hang/.test(document.querySelector('#v-start h1').textContent));
  langsam=PID;await waehle(PID);await page.waitForTimeout(150);await waehle(ZWEI);await page.waitForTimeout(1900);
  assert.equal(await titel(),'Haus am Hang');assert.equal(await page.evaluate(()=>localStorage.getItem('tba-pages-projekt')),ZWEI);assert.deepEqual(fehler,[]);await page.close();
});

// Dateien des Projekts legt nur sein Team ab, auch bei der Büroleitung (Durchsicht vom 22.12.2026): einmal fragen, dann weiter.
test('Pages im Büro: Hochladen, wenn man nicht im Projektteam ist: eine Frage, dann geht es weiter',async()=>{
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}},daten:{office_project_members:[]}});
  await page.goto(adresse('pages/#dokumente'));await page.waitForSelector('#app:not(.hidden)');await page.evaluate(()=>{window.__schreiben.length=0;sessionStorage.removeItem('__schreiben')});
  await page.click('#bearbBtn');await page.click('[data-aktion="hoch|dokument"]');await page.setInputFiles('#fDateien',{name:'Bericht.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 test')});
  const frage=page.locator('dialog[data-projektteam]');await page.click('#dlgKnoepfe .b');await frage.waitFor();assert.match(await frage.innerText(),/kann nur das Team von «/);
  await frage.locator('[data-nein]').click();await page.waitForFunction(()=>/nur das Projektteam/.test(document.querySelector('#dlg .fortschritt').textContent));assert.deepEqual(await page.evaluate(()=>window.__schreiben),[],'nichts geschrieben');
  await page.click('#dlgKnoepfe .b');await frage.waitFor();await frage.locator('[data-ja]').click();await page.waitForFunction(()=>!document.getElementById('dlg').open);
  const w=await page.evaluate(()=>window.__schreiben.map(x=>x.tabelle));assert.equal(w[0],'office_project_members');assert.equal(w.filter(x=>x==='office_project_members').length,1,'danach nicht noch einmal');assert.equal(w.at(-1),'office_pages_medien');
  assert.deepEqual(fehler.filter(x=>!/Projektteam/.test(x)),[]);await page.close();
});

test('Pages im Büro: Vorschläge aus dem Office für den Verlauf (Entscheidungen, Planstände), nur Angehaktes, nicht veröffentlicht',async()=>{
  const daten={office_projektdokumente:[{id:'d2',project_id:PID,art:'entscheidungsliste'}],
    office_projektdokument_zeilen:[{id:'e1',dokument_id:'d2',nr:3,daten:{status:'entschieden',thema:'Fassade',entscheidung:'B: Holzfassade Lärche',entschieden_am:'2026-12-05',entscheider:'Bauherrschaft'}},
      {id:'e2',dokument_id:'d2',nr:4,daten:{status:'vorgelegt',thema:'Dach'}}]};
  const {page,fehler}=await seite({office:{access_token:'office-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}},daten});
  await page.goto(adresse('pages/'));
  await page.waitForSelector('#app:not(.hidden)');
  await page.evaluate(()=>{window.__schreiben.length=0;sessionStorage.removeItem('__schreiben')});
  await page.click('#bearbBtn');
  await zu(page,'verlauf');
  await page.click('[data-aktion="verlauf-office"]');
  await page.waitForSelector('#dlg [data-vz]');
  const zeilen=await page.$$eval('#dlg .vz',l=>l.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  assert.deepEqual(zeilen,['Planstand 15.12.2026 · Entwurf · Vorabzug 01','Entscheidung 05.12.2026 · Entschieden: Fassade Holzfassade Lärche'],
    'der Planstand mit Eintrag fehlt, das Vorgelegte auch');
  await page.click('#dlgKnoepfe button.b');
  await page.waitForFunction(()=>/mindestens einen/.test(document.querySelector('#dlg .fortschritt')?.textContent||''));
  await page.check('#dlg [data-vz="1"]');
  await page.click('#dlgKnoepfe button.b');
  await page.waitForFunction(()=>window.__schreiben.some(w=>w.tabelle==='office_pages_verlauf'));
  const w=(await page.evaluate(()=>window.__schreiben)).find(x=>x.tabelle==='office_pages_verlauf').werte;
  assert.deepEqual(w,[{project_id:PID,datum:'2026-12-05',art:'entscheidung',titel:'Entschieden: Fassade',text:'Holzfassade Lärche',veroeffentlicht:false,fuer_bauherr:true,fuer_fachplanung:false}]);
  assert.deepEqual(fehler,[]);
  await page.close();
});

// Entscheidungen in Pages (Gari, 21.12.2026, 06:04): die Bauherrschaft sieht nur Vorgelegtes mit Frage, Varianten und
// Belegen, Empfehlung und Frist, und meldet ihre Wahl; das Büro sieht «Bauherr wählt A am …», wählt aber nicht selbst.
test('Pages: Entscheidungen nur mit Schalter; die Bauherrschaft wählt mit Rückfrage, das Büro sieht die Wahl',async()=>{
  EWAHLEN=[];
  {
    // ohne Schalter: kein Bereich für die Bauherrschaft
    const {page,fehler}=await seite({pages:{access_token:'pages-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
    await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
    assert.doesNotMatch(await page.textContent('#tabs'),/Entscheidungen/);
    assert.deepEqual(fehler,[]);await page.close();
  }
  {
    const {page,fehler,aufrufe}=await seite({pages:{access_token:'pages-entsch-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
    await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
    await zu(page,'entscheidungen');
    const text=await page.textContent('#entscheidungen');
    for(const t of ['E-01','Bodenbelag Wohnen','Welcher Belag im Wohnbereich?','Entscheidung bis 15.01.2027','Variante A','Parkett Eiche','Variante B','Terrazzo',
      'Empfehlung des Büros: Variante B','Robuster bei Fußbodenheizung','180 €/m² × 100 m² = 18.000,00 € netto','21.420,00 € brutto',
      'Beleg: Kennwert: BKI 2024; Menge: Kostenberechnung','Beleg: Angebot vom 01.12.2026','+3 Wochen Trocknung','Minderkosten gegenüber Variante B: −14.000,00 € netto · −16.660,00 € brutto'])
      assert.ok(text.includes(t),'fehlt: '+t+' in '+text);
    for(const t of ['Fremdprojekt','Zeile 12','Notiz nur','Treppe'])assert.ok(!text.includes(t),'darf nicht stehen: '+t);
    assert.match(text,/Ihre Wahl geht an das Büro/);
    await page.click('[data-wahl^="z1|A|"]');
    await page.waitForSelector('#dlg[open]');
    assert.match(await page.textContent('#dlg'),/Verbindlich wird die Entscheidung, wenn die Projektleitung sie einträgt/);
    await page.click('#dlgKnoepfe button.b');
    await page.waitForFunction(()=>/Ihre Wahl A am 21\.12\.2026/.test(document.querySelector('#entscheidungen')?.textContent||''));
    const w=aufrufe.find(a=>a.body.aktion==='waehlen');
    assert.deepEqual(w.body,{aktion:'waehlen',projekt:PID,zeile:'z1',variante:'A',fassung:fassungVon(EZEILEN[0].daten.optionen[0])},'die Seite schickt die Fassung, die sie zeigt');
    assert.equal(await page.$eval('[data-wahl^="z1|A|"]',b=>b.disabled),true,'die gewählte Variante ist markiert');
    assert.equal(await page.$eval('[data-wahl^="z1|B|"]',b=>b.disabled),false,'die Wahl lässt sich ändern');
    assert.match(await page.textContent('#meldung'),/Ihre Wahl ist beim Büro/);
    // Kontrollfall (Befund von Dot): ohne Änderung bleibt die Wahl erhalten, auch nach dem Neuladen.
    await page.reload();await page.waitForSelector('#app:not(.hidden)');await zu(page,'entscheidungen');
    assert.match(await page.textContent('#entscheidungen'),/Ihre Wahl A am 21\.12\.2026/);
    assert.equal(await page.$eval('[data-wahl^="z1|A|"]',b=>b.disabled),true);
    assert.deepEqual(fehler,[]);await page.close();
  }
  {
    const {page,fehler,aufrufe}=await seite({office:{access_token:'office-entsch-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});
    await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
    await zu(page,'entscheidungen');
    const text=await page.textContent('#entscheidungen');
    assert.match(text,/Bauherr wählt A am 21\.12\.2026 · Ana Muster/);
    assert.match(text,/Entschieden wird nur in der Entscheidungsliste/);
    assert.equal(await page.locator('#entscheidungen [data-wahl]').count(),0,'das Büro wählt nicht in Pages');
    // als Bauherrschaft: dieselben Karten, Knöpfe nur zur Ansicht
    await page.selectOption('#alsWahl','bauherr');
    await page.waitForSelector('#v-entscheidungen:not(.hidden)');
    assert.match(await page.textContent('#entscheidungen'),/Vorschau: wählen kann nur die Bauherrschaft/);
    assert.equal(await page.$eval('[data-wahl^="z1|B|"]',b=>b.disabled),true);
    assert.ok(!aufrufe.some(a=>a.body.aktion==='waehlen'));
    assert.deepEqual(fehler,[]);await page.close();
  }
});

// Was danach festliegt und wie lange die Entscheidung warten kann (23.12.2026): in Worten, mit eigenem Schalter, ohne eine Zahl von Tagen.
test('Pages: «Was danach festliegt»; wie lange eine Entscheidung warten kann, steht nur mit Schalter bei der Bauherrschaft',async()=>{
  const vorher=structuredClone(EZEILEN);Object.assign(EZEILEN[0].daten,{bis:'',termin:'plan-0001/e',festliegt:'Aufbauhöhe und Heizung.'});EWAHLEN=[];
  try{
    const satz=/Entscheiden Sie bis 15\.01\.2027, bleibt alles wie geplant\. Kommt Ihre Entscheidung später, rücken die nächsten Schritte nach; nach dem \d\d\.\d\d\.2027 verschiebt sich auch «Bezug» \(geplant am 26\.03\.2027\)\./;
    for(const [t,da] of [['pages-entsch-token',false],['pages-entsch-raum-token',true]]){
      const {page,fehler}=await seite({pages:{access_token:t,user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');await zu(page,'entscheidungen');
      const text=await page.textContent('#entscheidungen');assert.match(text,/Entscheidung bis 15\.01\.2027/,'der Tag kommt aus dem Terminplan');assert.match(text,/Was danach festliegt Aufbauhöhe und Heizung\./);assert.equal(satz.test(text),da,t);assert.doesNotMatch(text,/Arbeitstag|Puffer/);assert.match(await page.textContent('#tabs'),/Entscheidungen1/,'eine wartet');
      if(process.env.FOTOS&&da)await page.screenshot({path:process.env.FOTOS+'/pages-raum.png',fullPage:true});assert.deepEqual(fehler,[]);await page.close();
    }
    const o=await seite({office:{access_token:'office-entsch-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});await o.page.goto(adresse('pages/'));await o.page.waitForSelector('#app:not(.hidden)');await zu(o.page,'entscheidungen');
    assert.match(await o.page.textContent('#entscheidungen'),satz);assert.match(await o.page.textContent('#entscheidungen'),/Die Bauherrschaft sieht diesen Satz nicht/);await o.page.selectOption('#alsWahl','bauherr');assert.doesNotMatch(await o.page.textContent('#entscheidungen'),satz,'die Vorschau hält sich an den Schalter');assert.deepEqual(o.fehler,[]);await o.page.close();
  }finally{EZEILEN.splice(0,EZEILEN.length,...vorher)}
});
test('Pages: Fragen der Bauherrschaft und an sie; was getippt ist, bleibt, bis es angekommen ist, und kommt nur einmal an',async()=>{
  FRAGEN=[{id:Q1,an:'bauherr',frage:'Soll der Kamin bleiben?',von:'Anna Leitung',am:'2026-12-20T09:00:00Z',bis:'2099-01-15',zeile_id:K1},{id:Q2,an:'buero',frage:'Wer hat den Schlüssel?',von:'Ana Muster',am:'2026-12-10T09:00:00Z',antwort:'Der Hausmeister.\nTelefon steht im Kontakt.',antwort_von:'Anna Leitung',antwort_am:'2026-12-11T09:00:00Z'},{id:Q3,an:'bauherr',frage:'Zurückgenommen?',von:'Anna Leitung',am:'2026-12-09T09:00:00Z',zurueck_am:'2026-12-10T09:00:00Z'}];FFEHLER=null;
  const konto=t=>({pages:{access_token:t,user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
  const zu1=await seite(konto('pages-token'));await zu1.page.goto(adresse('pages/'));await zu1.page.waitForSelector('#app:not(.hidden)');assert.doesNotMatch(await zu1.page.textContent('#tabs'),/Fragen/,'ohne Schalter kein Bereich');await zu1.page.close();
  const {page,fehler,aufrufe}=await seite(konto('pages-fragen-token'),390);await page.goto(adresse('pages/#fragen'));await page.waitForSelector('#v-fragen:not(.hidden)');const text=()=>page.textContent('#fragen');
  for(const r of [/Das Büro fragt Sie/,/Anna Leitung, 20\.12\.2026/,/Antwort bis 15\.01\.2099/,/Wer hat den Schlüssel\?/,/Der Hausmeister\./])assert.match(await text(),r);assert.doesNotMatch(await text(),/Zurückgenommen\?|Klärung|zögert/,'nichts Internes');assert.match(await page.textContent('#tabs'),/Fragen1/);
  const reiter=await page.evaluate(()=>{const w=document.querySelector('#tabs').getBoundingClientRect(),r=document.querySelector('#tabs [aria-current=page]').getBoundingClientRect();return [Math.round(r.left-w.left),Math.round(w.right-r.right)]});assert.ok(reiter[0]>=-1&&reiter[1]>=-1,'der gewählte Bereich steht ganz im Bild: '+reiter);
  if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/pages-fragen-telefon.png',fullPage:true});
  // Die Leitung reißt ab: Der Text bleibt stehen, und beim zweiten Mal ist es dieselbe Frage.
  await page.fill('[data-fr-text="neu"]','Wann beginnt der Rohbau?');FFEHLER={error:'write_failed',status:500};await page.click('[data-fr="fragen"]');await page.waitForFunction(()=>/Ihr Text steht noch hier/.test(document.querySelector('[data-fr-melde="neu"]')?.textContent||''));
  assert.equal(await page.inputValue('[data-fr-text="neu"]'),'Wann beginnt der Rohbau?');await page.click('[data-fr="fragen"]');await page.waitForFunction(()=>/beim Büro/.test(document.querySelector('#fragen').textContent)&&/Wann beginnt der Rohbau\?/.test(document.querySelector('#fragen').textContent));
  const f=aufrufe.filter(a=>a.body.aktion==='fragen').map(a=>a.body);assert.equal(f.length,2);assert.equal(f[0].kennung,f[1].kennung);assert.match(f[0].kennung,/^[0-9a-f-]{36}$/);assert.equal(await page.inputValue('[data-fr-text="neu"]'),'','danach ist das Feld leer');
  // Antworten; eine leere Antwort geht nicht hinaus.
  await page.click(`[data-fr="antworten|${Q1}"]`);assert.match(await text(),/Die Antwort fehlt noch\./);await page.fill(`[data-fr-text="${Q1}"]`,'Ja, er bleibt.');await page.click(`[data-fr="antworten|${Q1}"]`);await page.waitForFunction(()=>/Ihre Antwort · Ana Muster/.test(document.querySelector('#fragen').textContent));
  assert.deepEqual(aufrufe.filter(a=>a.body.aktion==='antworten').map(a=>a.body),[{aktion:'antworten',projekt:PID,id:Q1,antwort:'Ja, er bleibt.'}]);assert.doesNotMatch(await text(),/Das Büro fragt Sie/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'am Telefon nichts seitwärts');assert.deepEqual(fehler,[]);await page.close();
});
test('Pages im Büro: antworten, Klärungen erst mit «Stellen» zeigen, zurücknehmen; das Team liest nur',async()=>{
  FRAGEN=[{id:Q1,an:'buero',frage:'Wann beginnt der Rohbau?',von:'Ana Muster',am:'2026-12-23T09:00:00Z',zeile_id:K3},{id:Q2,an:'bauherr',frage:'Soll der Kamin bleiben?',von:'Anna Leitung',am:'2026-12-20T09:00:00Z',zeile_id:K1}];
  const {page,fehler}=await seite({office:{access_token:'office-fragen-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});await page.goto(adresse('pages/#fragen'));await page.waitForSelector('#v-fragen:not(.hidden)');const text=()=>page.textContent('#fragen'),rpc=()=>page.evaluate(()=>window.__schreiben.filter(x=>x.aktion==='rpc').map(x=>[x.tabelle.slice(4),x.werte]));
  for(const r of [/Die Bauherrschaft fragt/,/Klärung Nr 9 · offen/,/Noch nicht gestellt/,/Klärung Nr 7/,/Gestellt, noch ohne Antwort/])assert.match(await text(),r);assert.match(await page.textContent('#tabs'),/Fragen1/);
  if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/pages-fragen-buero.png',fullPage:true});
  await page.fill(`[data-fr-text="a:${Q1}"]`,'Am 01.04.2027.');await page.click(`[data-fr="beantworten|${Q1}"]`);await page.waitForFunction(()=>/sieht die Antwort jetzt/.test(document.querySelector('#meldung').textContent));
  // Eine interne Formulierung wird vor dem Stellen zur Frage.
  assert.equal(await page.inputValue(`[data-fr-text="s:${K2}"]`),'Bauherr zögert bei der Küche');await page.fill(`[data-fr-text="s:${K2}"]`,'Welche Küche soll es werden?');await page.click(`[data-fr="stellen|${K2}"]`);await page.waitForFunction(()=>window.__schreiben.filter(x=>x.aktion==='rpc').length===2);
  await page.fill('[data-fr-text="neu"]','Wer nimmt die Pakete an?');await page.fill('[data-fr-bis="neu"]','2027-01-20');await page.click('[data-fr="stellen|"]');await page.waitForFunction(()=>window.__schreiben.filter(x=>x.aktion==='rpc').length===3);await page.click(`[data-fr="zurueck|${Q2}"]`);await page.waitForFunction(()=>window.__schreiben.filter(x=>x.aktion==='rpc').length===4);
  assert.deepEqual(await rpc(),[['office_pages_frage_beantworten',{p_frage:Q1,p_antwort:'Am 01.04.2027.',p_geloest:true}],['office_pages_frage_stellen',{p_projekt:PID,p:[{zeile:K2,frage:'Welche Küche soll es werden?',bis:'2099-02-01'}]}],['office_pages_frage_stellen',{p_projekt:PID,p:[{zeile:null,frage:'Wer nimmt die Pakete an?',bis:'2027-01-20'}]}],['office_pages_frage_zurueck',{p_frage:Q2}]]);
  // So sieht es die Bauherrschaft: ohne Klärungen und ohne, was noch nicht gestellt ist.
  await page.selectOption('#alsWahl','bauherr');assert.doesNotMatch(await text(),/Klärung|zögert/);assert.match(await text(),/Vorschau: fragen und antworten kann nur die Bauherrschaft/);await page.selectOption('#alsWahl','fachplanung');assert.doesNotMatch(await page.textContent('#tabs'),/Fragen/);assert.deepEqual(fehler,[]);await page.close();
});

test('Pages: Planlauf der Fachplanung; ihre Dateien und ihr Text bleiben, bis alles da ist, und kommen nur einmal an',{skip:process.env.SAFARI&&'den Inhalt einer hochgeladenen Datei gibt WebKit dem Test nicht heraus'},async()=>{
  LAUF=[];OBEN={};LFEHLER=null;PUTFEHLER=0;const konto=t=>({pages:{access_token:t,user:{id:'u2',email:'tina@example.org',user_metadata:{}}}}),datei=(name,n)=>({name,mimeType:'application/pdf',buffer:Buffer.alloc(n,1)});
  for(const t of ['pages-fach-token','pages-lauf-token']){const a=await seite(konto(t));await a.page.goto(adresse('pages/'));await a.page.waitForSelector('#app:not(.hidden)');assert.doesNotMatch(await a.page.textContent('#tabs'),/Planlauf/,t+': ohne Schalter nicht, bei der Bauherrschaft nie');await a.page.close()}
  const {page,fehler,aufrufe}=await seite(konto('pages-fach-lauf-token'),390);await page.goto(adresse('pages/#planlauf'));await page.waitForSelector('#v-planlauf:not(.hidden)');const text=()=>page.textContent('#planlauf'),melde=k=>page.textContent(`[data-pl-melde="${k}"]`);
  // Noch weiß niemand, welche Disziplin sie ist: Sie wählt, und bis dahin steht nichts von anderen da.
  assert.doesNotMatch(await text(),/Schächte|Hans|Das brauchen wir/);for(const r of [/Bitte prüfen/,/Entwurf · Vorabzug 01 vom 15\.12\.2026/,/Ihre Disziplin/])assert.match(await text(),r);
  await page.click('[data-pl="senden"]');assert.match(await melde('senden'),/Disziplin/);await page.selectOption('#plDisziplin','TWP');await page.click('[data-pl="senden"]');assert.match(await melde('senden'),/noch keine Datei/);
  await page.click('[data-pl="art|arbeitsstand"]');assert.equal(await page.inputValue('#plDisziplin'),'TWP','die Wahl bleibt');
  await page.setInputFiles('[data-pl-dateien="dateien"]',[datei('Decke über EG.pdf',3000),datei('Modell.ifc',5000)]);await page.setInputFiles('[data-pl-dateien="dateien"]',[datei('Falsch.pdf',10)]);await page.click('[data-pl="weg|dateien:2"]');assert.deepEqual(await page.locator('.pl-dateien span').allTextContents(),['Decke über EG.pdf','Modell.ifc']);
  await page.fill('[data-pl-text="text"]','Bitte die Stütze in Achse 3 ansehen.');if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/pages-planlauf-telefon.png',fullPage:true});
  // Eine Datei kommt nicht hinauf: Alles bleibt stehen; beim zweiten Mal ist es derselbe Beitrag.
  PUTFEHLER=1;await page.click('[data-pl="senden"]');await page.waitForFunction(()=>/stehen noch hier/.test(document.querySelector('[data-pl-melde="senden"]')?.textContent||''));assert.equal(await page.inputValue('[data-pl-text="text"]'),'Bitte die Stütze in Achse 3 ansehen.');assert.equal(await page.locator('.pl-dateien li').count(),2);assert.equal(LAUF[0].status,'laedt');
  await page.click('[data-pl="senden"]');await page.waitForFunction(()=>/beim Büro/.test(document.querySelector('#meldung')?.textContent||''));const b=aufrufe.filter(a=>a.body.aktion==='beitrag').map(a=>a.body);assert.equal(b.length,2);assert.equal(b[0].id,b[1].id);
  assert.deepEqual([b[1].disziplin,b[1].art,b[1].nachricht,b[1].dateien],['TWP','arbeitsstand','Bitte die Stütze in Achse 3 ansehen.',[{name:'Decke über EG.pdf',groesse:3000},{name:'Modell.ifc',groesse:5000}]]);assert.equal(LAUF.length,1);
  // Bis das Büro es übernimmt, steht nur da, was sie selbst geschickt hat; ihre Wahl bleibt.
  assert.match(await text(),/Geschickt[\s\S]*Tragwerk[\s\S]*beim Büro[\s\S]*Decke über EG\.pdf, Modell\.ifc/);assert.doesNotMatch(await text(),/Schächte|Hans|Das brauchen wir/);assert.equal(await page.inputValue('#plDisziplin'),'TWP');await page.reload();await page.waitForSelector('#plDisziplin');assert.equal(await page.inputValue('#plDisziplin'),'TWP','auch beim nächsten Besuch');
  // Übernommen: Jetzt kennt Pages ihre Disziplin, zeigt, was wir brauchen und bis wann, und was sie geschickt hat.
  Object.assign(LAUF[0],{status:'uebernommen',eingang_id:'e-neu'});LEINGANG.push({id:'e-neu',status:'entwurf',inhalt:{}});await page.reload();await page.waitForFunction(()=>/Das brauchen wir/.test(document.querySelector('#planlauf')?.textContent||''));
  for(const r of [/Das brauchen wir/,/geschickt, wird geprüft/,/Deckenstärken, Stützenraster/,/bis 30\.04\.2027/,/Geschickt[\s\S]*wird geprüft[\s\S]*Decke über EG\.pdf, Modell\.ifc/])assert.match(await text(),r);assert.doesNotMatch(await text(),/Schächte|Hans|Ihre Disziplin/);assert.equal(await page.locator('.pl-dateien li').count(),0);
  // Vorbehalt zum Planstand: ohne Text geht er nicht hinaus.
  await page.click('[data-pl="auf"]');await page.click('[data-pl="vorbehalt"]');assert.match(await melde('pruefen'),/Was stimmt nicht/);await page.fill('[data-pl-text="vorbehalt"]','Unterzug fehlt.');await page.click('[data-pl="vorbehalt"]');await page.waitForFunction(()=>/Vorbehalt zu Entwurf · Vorabzug 01/.test(document.querySelector('#planlauf').textContent));
  const r=aufrufe.filter(a=>a.body.aktion==='beitrag').pop().body;assert.deepEqual([r.art,r.ergebnis,r.stand,r.nachricht,r.dateien],['rueckmeldung','vorbehalt',S2,'Unterzug fehlt.',[]]);assert.notEqual(r.id,b[0].id);assert.doesNotMatch(await text(),/Bitte prüfen/,'dazu hat sie sich geäußert');
  if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/pages-planlauf-danach.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'am Telefon nichts seitwärts');assert.deepEqual(fehler,[]);await page.close();
});
test('Pages im Büro: Der Planlauf zeigt alle Disziplinen und führt in den Austausch; die Vorschau als Fachplanung schickt nichts',async()=>{
  LAUF=[{id:'b9',disziplin:'TWP',art:'arbeitsstand',ergebnis:'',nachricht:'Bitte ansehen.',von:'Tina Trag',mail:'tina@example.org',dateien:[{name:'Decke.pdf',pfad:'o/1'}],status:'da',am:'2026-12-23T09:00:00Z'}];
  const {page,fehler}=await seite({office:{access_token:'office-lauf-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});await page.goto(adresse('pages/#planlauf'));await page.waitForSelector('#v-planlauf:not(.hidden)');const text=()=>page.textContent('#planlauf');
  for(const r of [/Tragwerk · 23\.12\.2026 · Tina Trag · beim Büro/,/Haustechnik · 17\.12\.2026 · Hans Heiz · eingetragen am 18\.12\.2026/,/Es fehlt noch: Schemata/,/Tragwerk · geschickt, wird geprüft/])assert.match(await text(),r);assert.match(await page.textContent('#tabs'),/Planlauf1/,'eins wartet im Austausch');assert.equal(await page.locator('[data-pl="austausch"]').count(),1);assert.equal(await page.locator('[data-pl="senden"]').count(),0);
  if(process.env.FOTOS)await page.screenshot({path:process.env.FOTOS+'/pages-planlauf-buero.png',fullPage:true});
  await page.selectOption('#alsWahl','fachplanung');await page.waitForFunction(()=>/Vorschau/.test(document.querySelector('#planlauf').textContent));assert.ok(await page.isDisabled('[data-pl="senden"]'));await page.selectOption('#alsWahl','bauherr');assert.doesNotMatch(await page.textContent('#tabs'),/Planlauf/);assert.deepEqual(fehler,[]);await page.close();
});

// Befund von Dot (21.12.2026): «Die Wahl an den vorgelegten Stand binden, nicht nur an den Buchstaben. Ändert sich Produkt
// oder Preis, bisherige Rückmeldung als historisch anzeigen und B erneut wählbar machen. Auch bei einer vor der Änderung
// geöffneten Seite keine Wahl für den neuen Stand speichern. Kontrollfall: Ohne Änderung bleibt die Wahl erhalten.»
test('Pages: ändert das Büro die gewählte Variante, ist die Wahl eine frühere; eine alte Seite speichert nichts',async()=>{
  const vorher=structuredClone(EZEILEN);
  try{
    EWAHLEN=[{zeile_id:'z1',...wahlEintrag({zeile:EZEILEN[0],variante:'B',wer:'Ana Muster'}),am:'2026-12-20T09:00:00Z'}];
    // Das Büro ersetzt Variante B: Terrazzo zu 1.000 € wird Terrazzo zu 1.500 € (nur der Preis ändert sich).
    EZEILEN[0].daten.optionen[1]={...EZEILEN[0].daten.optionen[1],kennwert:'480 €/m²'};
    const {page,fehler,aufrufe}=await seite({pages:{access_token:'pages-entsch-token',user:{id:'u1',email:'ana@example.org',user_metadata:{}}}});
    await page.goto(adresse('pages/'));await page.waitForSelector('#app:not(.hidden)');
    await zu(page,'entscheidungen');
    const text=await page.textContent('#entscheidungen');
    assert.match(text,/Ihre frühere Wahl: Variante B am 20\.12\.2026 \(Terrazzo\)\. Diese Variante hat das Büro seitdem geändert\./);
    assert.doesNotMatch(text,/Ihre Wahl B am/);
    assert.equal(await page.locator('#entscheidungen .ev-variante.gewaehlt').count(),0,'nichts als «Ihre Wahl» markiert');
    assert.equal(await page.$eval('[data-wahl^="z1|B|"]',b=>b.disabled),false,'B ist wieder wählbar');
    // Die Seite ist offen; das Büro ändert B noch einmal (anderes Produkt). Die Seite schickt die Fassung, die sie zeigt.
    EZEILEN[0].daten.optionen[1]={...EZEILEN[0].daten.optionen[1],text:'Terrazzo hell',kennwert:'500 €/m²'};
    await page.click('[data-wahl^="z1|B|"]');await page.waitForSelector('#dlg[open]');await page.click('#dlgKnoepfe button.b');
    await page.waitForFunction(()=>/Diese Variante hat das Büro inzwischen geändert/.test(document.querySelector('#meldung')?.textContent||''));
    assert.equal(EWAHLEN.length,1,'für den neuen Stand ist nichts gespeichert');
    assert.equal(aufrufe.filter(a=>a.body.aktion==='waehlen').length,1);
    // Nach dem Neuladen zeigt die Seite die neue Fassung; jetzt gilt die Wahl.
    await page.waitForFunction(()=>/Terrazzo hell/.test(document.querySelector('#entscheidungen')?.textContent||''));
    await page.click('[data-wahl^="z1|B|"]');await page.waitForSelector('#dlg[open]');await page.click('#dlgKnoepfe button.b');
    await page.waitForFunction(()=>/Ihre Wahl B am 21\.12\.2026/.test(document.querySelector('#entscheidungen')?.textContent||''));
    assert.equal(EWAHLEN.length,2);assert.equal(EWAHLEN[0].fassung,fassungVon(EZEILEN[0].daten.optionen[1]));
    assert.deepEqual(EWAHLEN[0].variante_daten,{text:'Terrazzo hell',kennwert:'500 €/m²',menge:'100 m²',termine:'+3 Wochen Trocknung'});
    assert.deepEqual(fehler,[]);await page.close();
    // Das Büro sieht die frühere Rückmeldung als solche.
    EWAHLEN=EWAHLEN.slice(1);
    const o=await seite({office:{access_token:'office-entsch-token',user:{id:'u-office',email:'pl@bernhardarchitekten.com',user_metadata:{}}}});
    await o.page.goto(adresse('pages/'));await o.page.waitForSelector('#app:not(.hidden)');
    await zu(o.page,'entscheidungen');
    assert.match(await o.page.textContent('#entscheidungen'),/Frühere Wahl der Bauherrschaft: B am 20\.12\.2026 · Ana Muster\. Die Variante wurde danach geändert/);
    assert.doesNotMatch(await o.page.textContent('#entscheidungen'),/Bauherr wählt B/);
    assert.deepEqual(o.fehler,[]);await o.page.close();
  }finally{EZEILEN.splice(0,EZEILEN.length,...vorher);EWAHLEN=[]}
});

