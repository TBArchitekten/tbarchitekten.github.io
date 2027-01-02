// Chromium: Vorschriften (25.12.2026). Erfundene Projekte; der Wortlaut ist ein Auszug des amtlichen (tests/browser/fixtures/vorschriften.json, gemeinfrei) und
// die LBO aus dem Repo. Supabase im Speicher nachgebaut, kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {VORSCHRIFTEN} from '../../supabase/functions/office-vorschriften/quellen.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',P2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',P3='cccccccc-cccc-4ccc-8ccc-cccccccccccc',KARTE='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const AUSZUG=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften.json',import.meta.url),'utf8')),lbo=VORSCHRIFTEN.find(v=>v.id==='bw-lbo');
const GESETZE=[...AUSZUG.vorschriften,{...lbo,gilt_ab:lbo.giltAb,teile:JSON.parse(fs.readFileSync(path.join(root,'supabase/functions/office-vorschriften/bw-lbo.json'),'utf8'))}];
const kopf=v=>({id:v.id,land:v.land,kuerzel:v.kuerzel,titel:v.titel,einheit:v.einheit,gruppe:v.gruppe,url:v.url,muster:v.muster,gilt_ab:v.gilt_ab,stand:v.stand,angekuendigt:[],fassungen:[],teile_anzahl:v.teile.length,geprueft_am:'2026-12-28T04:10:00Z',sortierung:v.sortierung});
const zeile=(v,t,i,x={})=>({vorschrift_id:v.id,schluessel:t.schluessel,nr:t.nr,titel:t.titel,gliederung:t.gliederung,inhalt:t.inhalt,reihenfolge:i+1,gilt_ab:null,gilt_bis:null,...x});
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'},{id:P2,number:'2702',name:'Hof am See',status:'aktiv'},{id:P3,number:'2703',name:'Werkhalle',status:'aktiv'}],
  office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'}},{project_id:P2,schluessel:'ort',wert:{land:'BW'}},{project_id:P3,schluessel:'ort',wert:{land:'SL'}}],
  office_projektdokumente:[{id:'d1',project_id:P,art:'projektstartvermerk'}],office_projektdokument_zeilen:[{id:'z1',dokument_id:'d1',daten:{code:'P-GKL',festlegung:'GK 4; kein Sonderbau'}},{id:'z2',dokument_id:'d1',daten:{code:'P-DIS',festlegung:'TWP'}}],
  office_machbarkeiten:[{id:'m1',project_id:P2,archiviert:false,updated_at:'2026-12-01T10:00:00Z',state:{ort:{land:'BW'},belege:[{code:'L1.BED.1-01',satz:'Gebäudeklasse 2, freistehend.'}]}}],
  office_vorschriften:GESETZE.map(kopf),office_vorschrift_teile:GESETZE.flatMap(v=>v.teile.map((t,i)=>zeile(v,t,i)))};
// Die BayBO nach dem 1. Januar, wie die Datenbank sie ablegt: neue Zeilen, die alten enden am Tag davor.
function januar(){
  const db=structuredClone(grund),v=GESETZE.find(x=>x.id==='by-baybo'),neu=AUSZUG.januar,k=db.office_vorschriften.find(x=>x.id==='by-baybo'),e=t=>({s:t.schluessel,nr:t.nr,titel:t.titel}),da=new Set(v.teile.map(t=>t.schluessel));
  for(const z of db.office_vorschrift_teile)if(z.vorschrift_id==='by-baybo'&&neu.teile.some(t=>t.schluessel===z.schluessel))z.gilt_bis='2026-12-31';
  neu.teile.forEach((t,i)=>db.office_vorschrift_teile.push(zeile(v,t,40+i,{gilt_ab:'2027-01-01'})));Object.assign(k,{gilt_ab:'2027-01-01',stand:neu.stand,fassungen:[{ab:'2027-01-01',genau:true,am:'2027-01-01',stand:neu.stand,geaendert:neu.teile.filter(t=>da.has(t.schluessel)).map(e),neu:neu.teile.filter(t=>!da.has(t.schluessel)).map(e),entfallen:[]}]});return db;
}
// Mit den Auszügen aus Nordrhein-Westfalen, Brandenburg und Sachsen (fixtures/vorschriften-laender.json)
function mitLaendern(){
  const db=structuredClone(grund),l=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-laender.json',import.meta.url),'utf8')).vorschriften;
  db.office_vorschriften.push(...l.map(v=>({...kopf(v),angekuendigt:v.angekuendigt||[]})));db.office_vorschrift_teile.push(...l.flatMap(v=>v.teile.map((t,i)=>zeile(v,t,i))));return db;
}
// Mit den Richtlinien, wie sie in vorschriften-texte/ liegen, und der Bauordnung aus Mecklenburg-Vorpommern
const ABLAGE=['bund-mlar','bund-mlar26','rp-lbauo','rp-feuerwehr','bund-mrflfw','bund-mluear','bund-mlueftung','by-baytb','by-hhr','bund-mbo','bund-mgarvo','bund-voba','mv-lbauo'];
function mitRichtlinien(neueAusgabe=''){
  const db=structuredClone(grund);
  for(const id of ABLAGE){const q=VORSCHRIFTEN.find(v=>v.id===id),d=JSON.parse(fs.readFileSync(path.join(root,'vorschriften-texte',q.quelle),'utf8')),v={...q,gilt_ab:d.giltAb||null,stand:d.stand,teile:d.teile};
    db.office_vorschriften.push({...kopf(v),fehler:id===neueAusgabe?'neue_ausgabe: Auf der amtlichen Seite steht nicht mehr «…»':null});db.office_vorschrift_teile.push(...v.teile.map((t,i)=>zeile(v,t,i)))}
  db.office_vorschriften.sort((a,b)=>a.sortierung-b.sortierung);return db;
}
async function seite(adresse,{db=grund,viewport={width:1280,height:900},fehlt=[],zeit='2026-12-28T09:00:00+01:00'}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date(zeit));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(([d,f])=>{
    window.__db0=d;window.__fehlt0=f;
    const text=k=>JSON.stringify(k).replace(/⟨\d+⟩/g,'');window.__fakeRpc={office_vorschriften_suchen:async a=>{const w=a.p_frage.toLowerCase().split(/\s+/).map(q=>q.split('|')),l=[];
      for(const t of window.__db.office_vorschrift_teile){const v=window.__db.office_vorschriften.find(q=>q.id===t.vorschrift_id);if(t.gilt_bis||a.p_laender&&!a.p_laender.includes(v.land)||a.p_vorschriften&&!a.p_vorschriften.includes(v.id))continue;const tx=(t.titel+' '+text(t.inhalt)).toLowerCase();if(!w.every(o=>o.some(q=>tx.includes(q))))continue;
        l.push({vorschrift_id:v.id,kuerzel:v.kuerzel,land:v.land,schluessel:t.schluessel,nr:t.nr,titel:t.titel,auszug:'… ⟪'+w[0].find(q=>tx.includes(q))+'⟫ …',im_titel:w.some(o=>o.some(q=>t.titel.toLowerCase().includes(q))),rang:.1})}return {data:l.slice(0,a.p_limit),error:null}}};
  },[db,fehlt]);
  await page.goto(`http://localhost:${server.address().port}/vorschriften.html${adresse}`);await page.locator('.vs-inhalt h2,.pb-banner').first().waitFor({state:'attached'});
  return {ctx,page,fehler,foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:true}):null,titel:()=>page.locator('.vs-inhalt h2').first().innerText(),zeilen:()=>page.locator('.vs-saetze>li>button>span').allInnerTexts(),breit:()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)};
}

// Geladen, wie ein Leser es sieht. Nicht `decode()`: Das bricht der Browser unter Last auch bei einem heilen Bild ab («The source image cannot be decoded»).
const geladen=async i=>{i.loading='eager';for(let n=0;n<100&&!(i.complete&&i.naturalWidth);n++)await new Promise(r=>setTimeout(r,50));return i.naturalWidth};
test('Die erste Seite: Themen in der Reihenfolge der Arbeit, Land und Gebäudeklasse aus dem Projekt, Ankündigung mit Tag',async()=>{
  const {ctx,page,fehler,foto}=await seite('?projekt='+P);
  try{
    assert.deepEqual(await page.locator('.vs-gruppen h2').allInnerTexts(),['Grundstück und Planungsrecht','Gebäude und Brandschutz','Räume und Wohnungen','Genehmigung','Bauausführung','Vertrag und Vergabe','Besondere Nutzungen']);assert.ok(await page.locator('.vs-gruppen [data-thema]').count()>50);
    assert.equal(await page.locator('[data-land]').inputValue(),'BY');assert.equal(await page.locator('[data-gk]').inputValue(),'4');assert.match(await page.locator('.kicker').innerText(),/2701 Haus am Hang/i);assert.equal(await page.locator('.pb-back').getAttribute('href'),'./app/#section=work&project='+P);
    const w=await page.locator('.vs-wechsel').innerText();assert.match(w,/^Ab 01\.01\.2027 gelten die BayBO, das GModG und das GEIG in neuer Fassung\. Alle Änderungen\s+Beschlossen, noch nicht verkündet: eine neue Fassung für das BauGB und die BauNVO\. Alle Änderungen$/);assert.deepEqual(await page.locator('.vs-wege button').allInnerTexts(),['Haus','Themen','Gesetze','Länder','Urteile']);assert.equal(await page.locator('.vs-wege [aria-current]').innerText(),'Themen');
    await foto('vorschriften-anfang');await page.locator('.vs-gruppen [data-thema=umwehrung]').click();await page.locator('.vs-thema').waitFor();assert.match(page.url(),/themen=umwehrung/);assert.equal(await page.locator('.vs-verz [aria-current]').innerText(),'Umwehrungen und Geländer');
    await page.goBack();await page.locator('.vs-gruppen').waitFor();
    // Alle Gesetze des Landes und des Bundes, nach Fach
    await page.locator('[data-gesetze]').click();await page.locator('.vs-gesetze').waitFor();assert.match(page.url(),/gesetze=alle/);assert.equal(await page.locator('.vs-wege [aria-current]').innerText(),'Gesetze');assert.ok(await page.locator('.vs-gesetze [data-gesetz]').count()>=4);assert.match(await page.locator('.vs-gesetze .meta').innerText(),/28\.12\.2026/);assert.equal(await page.locator('.vs-gesetze [data-gesetz="bw-lbo"]').count(),0,'ein anderes Land steht nicht da');
    assert.deepEqual((await page.locator('.vs-fach h3').allInnerTexts()).slice(0,2),['Planungsrecht','Bauordnung und Verfahren']);await page.locator('[data-gesetz="by-gastellv"]').click();await page.locator('.vs-liste-art').waitFor();assert.equal(await page.locator('.vs-inhalt h2').innerText(),'Garagen- und Stellplatzverordnung');await page.locator('.vs-zurueck').click();await page.locator('.vs-gesetze').waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Andere Länder: Paragrafen zu einem Thema, eine Sache in allen Ländern, und zwei Länder nebeneinander mit dem, was sie unterscheidet',async()=>{
  const {ctx,page,fehler,foto,titel}=await seite('?land=NW',{db:mitLaendern()});
  try{
    // Zu Nordrhein-Westfalen gibt es keine eigenen Kurzfassungen: Das Thema führt zu den Paragrafen seines Rechts (die Zahlen dazu: office-vorschriften-pruefen).
    assert.equal(await page.locator('[data-land]').inputValue(),'NW');await page.locator('.vs-gruppen [data-thema=treppe]').click();await page.locator('.vs-dort').waitFor();assert.deepEqual(await page.locator('.vs-dort em').allInnerTexts(),['§ 34 BauO NRW']);await page.locator('.vs-verz [data-thema=garage]').click();await page.locator('.vs-dort em',{hasText:'SBauVO'}).first().waitFor();
    await page.locator('[data-laender]').first().click();await page.locator('h2',{hasText:'Die Zahlen der Länder'}).waitFor();await page.locator('.vs-arten [data-laender=bauordnung]').click();await page.locator('.vs-laender').waitFor();assert.equal(await titel(),'Bauordnungen der Länder');assert.equal(await page.locator('.vs-laender>li').count(),16);assert.equal(await page.locator('.vs-laender>li.ist-hier .land').innerText(),'Nordrhein-Westfalen');await foto('vorschriften-laender');
    const zeile=n=>page.locator('.vs-laender>li',{has:page.locator('.land',{hasText:new RegExp('^'+n+'$')})});assert.match(await zeile('Saarland').locator('a').getAttribute('href'),/recht\.saarland/);assert.equal(await zeile('Bayern').locator('button').count(),1);
    await page.locator('.vs-arten [data-laender=nachbar]').click();await page.locator('h2',{hasText:'Nachbarrecht der Länder'}).waitFor();assert.match(await zeile('Hamburg').innerText(),/Kein eigenes Gesetz/);
    await page.locator('.vs-arten [data-laender=garagen]').click();await zeile('Nordrhein-Westfalen').locator('button').click();await page.locator('.vs-liste-art').waitFor();assert.deepEqual([...new Set((await page.locator('.vs-liste-art h3.e0').allInnerTexts()))],['Teil 5 · Garagen']);
    // Nebeneinander: links Bayern, rechts Nordrhein-Westfalen; ein Land weiter bleibt der Paragraf stehen.
    await page.goto(page.url().replace(/\?.*/,'?stelle=by-baybo:32'));await page.locator('[data-gegen]').selectOption('NW');await page.locator('.vs-neben').waitFor();assert.match(page.url(),/gegen=NW/);assert.deepEqual(await page.locator('.vs-neben h3').allInnerTexts(),['Bayern','Nordrhein-Westfalen']);assert.equal(await page.locator('.vs-neben-kopf').nth(1).innerText(),'§ 34 BauO NRW Treppen');
    const [l,r]=[0,1].map(i=>page.locator('.vs-neben section').nth(i).locator('ins'));assert.ok((await r.allInnerTexts()).some(x=>/^Eine Treppe darf nicht unmittelbar hinter einer Tür beginnen/.test(x)));assert.ok(!(await l.allInnerTexts()).some(x=>/^(Art\.|Abs\.|Nr\.|Das)$/.test(x)),'anders geschrieben ist nicht anders geregelt');assert.match(await page.locator('.vs-neben-gleich').innerText(),/^Der Wortlaut ist zu \d\d % gleich\./);await foto('vorschriften-nebeneinander');
    await page.locator('[data-gegen]').selectOption('SN');await page.locator('.vs-neben-kopf',{hasText:'SächsBO'}).waitFor();assert.equal(await page.locator('.vs-neben-kopf').nth(1).innerText(),'§ 34 SächsBO Treppen');
    // Brandenburg kündigt auf seiner Seite selbst an, was sich wann ändert.
    await page.goto(page.url().replace(/\?.*/,'?land=BB&stelle=bb-bbgbo:61'));await page.locator('.vs-artikel').waitFor();assert.match(await page.locator('.vs-wechsel').innerText(),/^Ab 01\.01\.2027 gilt dieser Paragraf in neuer Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\)\.$/);await page.locator('[data-gesetz]').first().click();await page.locator('.vs-liste-art').waitFor();assert.match(await page.locator('.vs-wechsel').innerText(),/^Ab 01\.01\.2027 gelten in neuer Fassung: Inhaltsübersicht, §§ 59, 60, .*\s+Ab 14\.01\.2027/);
    await page.goto(page.url().replace(/\?.*/,'?land=BB&stelle=bb-bbgbo:34'));await page.locator('.vs-artikel').waitFor();assert.equal(await page.locator('.vs-wechsel').count(),0,'§ 34 ändert sich nicht');await page.locator('[data-start]').first().click();await page.locator('.vs-gruppen').waitFor();assert.match(await page.locator('.vs-wechsel').innerText(),/Ab 01\.01\.2027 ändert sich: BbgBO\. Welche Paragrafen/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  // Der Tag ist vorbei, die Seite des Landes zieht erst später nach: Der Hinweis bleibt, und er sagt, dass hier noch der bisherige Wortlaut steht.
  const d=await seite('?land=BB&stelle=bb-bbgbo:61',{db:mitLaendern(),zeit:'2027-01-02T09:00:00+01:00'});
  try{
    await d.page.locator('.vs-artikel').waitFor();assert.match(await d.page.locator('.vs-wechsel').innerText(),/^Seit 01\.01\.2027 gilt dieser Paragraf in neuer Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\)\. Der Wortlaut hier ist noch der bisherige\.$/);
    await d.page.locator('[data-start]').first().click();await d.page.locator('.vs-gruppen').waitFor();assert.match(await d.page.locator('.vs-wechsel').innerText(),/Seit 01\.01\.2027 gilt in neuer Fassung: BbgBO\. Der Wortlaut hier ist noch der bisherige\. Welche Paragrafen\s+Ab 14\.01\.2027 ändert sich: BbgBO\. Welche Paragrafen/);assert.deepEqual(d.fehler,[]);
  }finally{await d.ctx.close()}
  // Am Telefon stehen die beiden Länder untereinander, und nichts ragt hinaus.
  const t=await seite('?stelle=by-baybo:32&gegen=NW',{db:mitLaendern(),viewport:{width:390,height:844}});
  try{assert.equal(await t.breit(),0);const [a,b]=await t.page.locator('.vs-neben section').evaluateAll(l=>l.map(x=>x.getBoundingClientRect().top));assert.ok(b>a+200);await t.foto('vorschriften-nebeneinander-telefon');await t.page.goto(t.page.url().replace(/\?.*/,'?laender=versammlung'));await t.page.locator('.vs-laender').waitFor();assert.equal(await t.breit(),0);await t.foto('vorschriften-laender-telefon');assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});

// Erfundene Entscheidungen, wie sie die Funktion office-rechtsprechung liefert
const entscheidung=(i,x={})=>({gericht:'VGH München',art:'Beschluss',datum:'2026-1'+(i%3)+'-0'+(1+i%9),az:'1 ZB 26.'+i,titel:'Terrasse auf der Grenzgarage '+i,url:'https://www.gesetze-bayern.de/Content/Document/Y-300-Z-'+i,...x});
const URTEILE={version:'test',stelle:'',quellen:[{quelle:'bayern',name:'Bayerischer Verwaltungsgerichtshof',anzahl:51,weitere:128,seit:'2023-12-21',treffer:[0,1,2].map(i=>entscheidung(i))},{quelle:'bund',name:'Bundesverwaltungsgericht',anzahl:2,weitere:0,seit:'2016-12-27',treffer:[entscheidung(7,{gericht:'BVerwG',titel:'Nähere Umgebung',leitsatz:'1. Erstens. (Rn. 12)\n2. Zweitens. (Rn. 15)'}),entscheidung(8,{gericht:'BVerwG'})]}]};
test('Urteile: zu einem Artikel erst auf Wunsch, mit Aktenzeichen und Link; eigene Ansicht mit den neuesten; antwortet niemand, steht das da',async()=>{
  const {ctx,page,fehler,foto,titel}=await seite('?stelle=by-baybo:32');
  try{
    await page.evaluate(u=>{window.__urteile=u;window.__fakeFn={'office-rechtsprechung':async b=>window.__stumm?{data:null,error:{message:'zeit'}}:{data:b.alle?{...window.__urteile,quellen:[{...window.__urteile.quellen[0],name:'Bayerische Gerichte',anzahl:179,weitere:0,treffer:[{...window.__urteile.quellen[0].treffer[0],gericht:'VG Musterstadt'}]}]}:window.__urteile,error:null}}},URTEILE);
    const fragen=()=>page.evaluate(()=>window.__rpc.filter(r=>r[0]==='fn:office-rechtsprechung').map(r=>r[1]));assert.deepEqual(await fragen(),[],'beim Lesen wird niemand gefragt');
    await page.locator('[data-urteile-hier]').click();await page.locator('.vs-urteile li').first().waitFor();assert.deepEqual(await fragen(),[{norm:'by-baybo:32'}]);assert.deepEqual(await page.locator('.vs-urteile h3').allInnerTexts(),['Bayerischer Verwaltungsgerichtshof','Bundesverwaltungsgericht']);assert.match(await page.locator('.vs-urteile .meta').first().innerText(),/^3 von 51 Entscheidungen seit 12\.2023$/);
    const li=page.locator('.vs-urteile li').first();assert.match(await li.innerText(),/^Terrasse auf der Grenzgarage 0\s+Beschluss vom 01\.10\.2026 · 1 ZB 26\.0 ↗$/);assert.match(await li.locator('a').getAttribute('href'),/^https:\/\/www\.gesetze-bayern\.de/);assert.equal(await li.locator('a').getAttribute('rel'),'noopener');
    assert.equal(await page.locator('[data-leitsatz]').count(),1,'nur wo es einen gibt');await page.locator('[data-leitsatz]').click();assert.equal(await page.locator('.vs-leitsatz').innerText(),'1. Erstens. (Rn. 12)\n2. Zweitens. (Rn. 15)');await foto('vorschriften-urteile');
    await page.locator('[data-urteile-alle]').click();await page.locator('.vs-urteile h3',{hasText:'Bayerische Gerichte'}).waitFor();assert.match(await page.locator('.vs-urteile li').first().innerText(),/VG Musterstadt · Beschluss/);
    // Die eigene Ansicht: die neuesten, dann ein Artikel, und Worte aus der Suche
    await page.locator('.vs-wege [data-urteile-zu]').click();await page.locator('.vs-urteile li').first().waitFor();assert.equal(await titel(),'Neue Urteile');assert.deepEqual((await fragen()).at(-1),{neu:true});await page.locator('.vs-arten button',{hasText:'Einfügen'}).click();await page.locator('h2',{hasText:'Urteile zu § 34 BauGB'}).waitFor();assert.match(page.url(),/urteile=bund-baugb:34/);
    await page.locator('#vsFrage').fill('Urteile Dachterrasse');await page.clock.runFor(400);await page.locator('.vs-fund [data-urteile-zu]').click();await page.locator('h2',{hasText:'«Dachterrasse»'}).waitFor();await page.locator('.vs-urteile li').first().waitFor();assert.deepEqual((await fragen()).at(-1),{worte:'Dachterrasse'});
    await page.evaluate(()=>{window.__stumm=true});await page.locator('.vs-arten button').first().click();await page.locator('[data-urteile-nochmal]').waitFor();await page.evaluate(()=>{window.__stumm=false});await page.locator('[data-urteile-nochmal]').click();await page.locator('.vs-urteile li').first().waitFor();assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Lesen wie in einem Buch: links der Inhalt des Gesetzes, blättern mit den Pfeilen, Schriftgröße, nur der Text',async()=>{
  const db=structuredClone(grund);db.office_vorschriften.push({...db.office_vorschriften.find(v=>v.id==='by-baybo'),id:'by-gastellv',kuerzel:'GaStellV',titel:'Garagen- und Stellplatzverordnung',einheit:'§',teile_anzahl:1});
  const {ctx,page,fehler,titel,foto}=await seite('?stelle=bw-lbo:16',{db});
  try{
    const nav=page.locator('.vs-verz');await nav.locator('[aria-current]').waitFor();assert.match(await nav.locator('[aria-current]').innerText(),/^§\s16\s/);assert.equal(await nav.locator('[data-stelle]').count(),99);assert.equal(await nav.locator('select').inputValue(),'bw-lbo');
    await nav.locator('[data-filter]').fill('aufzug');assert.deepEqual(await nav.locator('[data-stelle]:visible small').allInnerTexts(),['§ 29']);assert.equal(await nav.locator('h3:visible').count(),1,'nur die Überschrift, unter der etwas steht');await nav.locator('[data-filter]').fill('quastenflosser');assert.ok(await nav.locator('.vs-leer').isVisible());await nav.locator('[data-filter]').fill('');assert.ok(!await nav.locator('.vs-leer').isVisible());
    await nav.locator('[data-filter]').blur();const naechster=(await page.locator('.vs-weiter .nach small').innerText()).replace(' ›','');await page.keyboard.press('ArrowRight');await page.waitForFunction(n=>document.querySelector('.vs-inhalt h2 span')?.textContent===n&&document.querySelector('.vs-verz [aria-current] small')?.textContent===n,naechster);await page.keyboard.press('ArrowLeft');await page.waitForFunction(()=>document.querySelector('.vs-inhalt h2 span')?.textContent==='§ 16');
    const groesse=()=>page.locator('.vs-text').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)),vor=await groesse();await page.locator('[data-schrift="1"]').click();assert.ok(await groesse()>vor);await page.reload();await page.locator('.vs-text').first().waitFor();assert.ok(await groesse()>vor,'bleibt auf diesem Gerät');await page.locator('[data-schrift="-1"]').click();
    await page.locator('[data-fokus]').click();assert.ok(!await page.locator('.vs-suche').isVisible()&&!await nav.isVisible());await foto('vorschriften-nur-text');await page.keyboard.press('Escape');assert.ok(await page.locator('.vs-suche').isVisible());
    // Ein anderes Gesetz, ohne den Weg zurück; seine Liste hat dasselbe Feld.
    await nav.locator('select').selectOption('bund-geig');await page.locator('.vs-liste-art').waitFor();assert.match(page.url(),/gesetz=bund-geig/);await page.goto(page.url().replace(/gesetz=.*/,'gesetz=bw-lbo'));await page.locator('.vs-filter').fill('17');assert.deepEqual(await page.locator('.vs-liste-art [data-stelle]:visible small').allInnerTexts(),['§ 17']);
    // Ein Land und ein Gesetz beim Namen
    await page.locator('#vsFrage').fill('Saarland');await page.clock.runFor(400);await page.locator('[data-zum-land]').click();await page.locator('.vs-nur-dort').waitFor();assert.equal(await page.locator('[data-land]').inputValue(),'SL');assert.match(await page.locator('.vs-nur-dort a').first().innerText(),/^GarVO\s+Garagenverordnung/);
    await page.locator('#vsFrage').fill('Baugesetzbuch');await page.clock.runFor(400);await page.locator('.vs-fund [data-gesetz="bund-baugb"]').waitFor();assert.equal(await page.locator('.vs-fund h3').first().innerText(),'Gesetze');
    // Ein Gesetz, das jedes Land hat: Das des gewählten steht zuerst, auch wenn es hier nur ein Link ist, und dieselbe Sache in allen Ländern daneben.
    await page.locator('#vsFrage').fill('GaStellV');await page.clock.runFor(400);assert.match(await page.locator('.vs-fund li').first().innerText(),/^GarVO\s+Garagenverordnung ↗$/);await page.locator('#vsFrage').fill('Bauordnung');await page.clock.runFor(400);await page.locator('.vs-fund [data-laender="bauordnung"]').click();await page.locator('.vs-laender li').first().waitFor();assert.equal(await titel(),'Bauordnungen der Länder');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Vor dem 1. Januar: Eine Seite zeigt, was an diesem Tag wechselt, Gesetz für Gesetz; ein Satz führt zu seinem Thema, ein Artikel zum heutigen Wortlaut',async()=>{
  const {ctx,page,fehler,foto,titel}=await seite('?projekt='+P);
  try{
    await page.locator('.vs-wechsel [data-aenderung]').first().click();await page.locator('.vs-tag').first().waitFor();assert.match(page.url(),/aenderung=alle:2027-01-01/);assert.equal(await titel(),'Was sich am 01.01.2027 ändert');assert.deepEqual(await page.locator('.vs-tag>h2').allInnerTexts(),['BayBO','GModG','GEIG']);
    const geig=page.locator('.vs-tag',{hasText:'Gesetz vom 23.07.2026, Artikel 7'});assert.match(await geig.innerText(),/Es zählt der Tag des Bauantrags/);assert.match(await geig.locator('del').first().innerText(),/mehr als fünf Stellplätzen/);assert.match(await geig.locator('ins').first().innerText(),/mehr als drei Stellplätzen: die Hälfte vorverkabelt/);
    assert.match(await geig.locator('a').first().getAttribute('href'),/recht\.bund\.de/);assert.equal(await geig.locator('h3',{hasText:'Stellplätze'}).count(),0,'dieselbe Regel steht nur einmal da');await foto('vorschriften-januar');
    await page.locator('.vs-tag [data-thema=solar]').first().click();await page.locator('.vs-thema').waitFor();assert.match(await page.locator('.vs-wechsel').innerText(),/^Ab 01\.01\.2027 gelten die BayBO und das GModG in neuer Fassung\. Bei GModG zählt der Tag des Bauantrags\. Alle Änderungen$/);assert.ok(await page.locator('.vs-saetze .chip',{hasText:'bis 31.12.2026'}).count()>=2);
    await page.goBack();await page.locator('.vs-tag').first().waitFor();await page.locator('.vs-dazu [data-stelle="bund-geig 6"]').click();await page.locator('.vs-artikel h2',{hasText:'§ 6'}).waitFor();assert.match(await page.locator('.vs-wechsel').innerText(),/^Ab 01\.01\.2027 gilt dieser Paragraf in neuer Fassung.*Es zählt der Tag des Bauantrags\.$/s);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  // Der Bund nennt keinen Tag: Steht dort am 2. Januar noch der alte Text, gilt der neue Satz trotzdem, und der alte ist weg.
  const b=await seite('?projekt='+P+'&themen=laden',{zeit:'2027-01-02T09:00:00+01:00'});
  try{const l=await b.zeilen();assert.ok(l.some(z=>/^seit 01\.01\.2027\s+Neues Wohngebäude mit mehr als drei/.test(z)),l.join('|'));assert.ok(!l.some(z=>/mehr als fünf Stellplätzen: Leerrohr/.test(z)));assert.match(await b.page.locator('.vs-wechsel').innerText(),/^Seit 01\.01\.2027 gilt das GEIG in neuer Fassung\. Der Wortlaut hier ist noch der bisherige\./);assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

test('Ein Thema: der Satz, ein Klick zum Wortlaut mit der markierten Stelle, ein zweiter zum ganzen Artikel; andere Gebäudeklassen nur auf Wunsch',async()=>{
  const {ctx,page,fehler,foto,zeilen,titel}=await seite('?projekt='+P+'&karte='+KARTE+'&themen=rettungsweg,treppe');
  try{
    assert.deepEqual(await page.locator('.vs-thema h2').allInnerTexts(),['Rettungswege','Treppen']);assert.equal(await page.locator('.pb-back').getAttribute('href'),'./app/#section=work&project='+P+'&task='+KARTE);assert.match(await page.locator('.pb-back').innerText(),/Zur Karte/);
    const l=await zeilen();assert.ok(l.some(z=>z.startsWith('GK 4:')));assert.ok(!l.some(z=>/^GK [35]:/.test(z)));await page.locator('[data-alle-gk]').click();await page.locator('.vs-saetze span',{hasText:'GK 5:'}).waitFor();
    const z=page.locator('.vs-saetze>li',{hasText:'Fenster als Rettungsweg'});assert.match(await z.locator('em').innerText(),/^Art\. 35 Abs\. 4 BayBO$/);await z.locator('>button').click();assert.equal(await z.locator('>button').getAttribute('aria-expanded'),'true');
    assert.ok((await z.locator('mark').allInnerTexts()).includes('mindestens 0,60 m'));assert.match(await z.locator('.vs-fusszeile span').innerText(),/^Fassung ab 01\.05\.2026$/);await foto('vorschriften-thema');
    assert.match(await page.locator('.vs-saetze>li',{hasText:'kein Feuerwiderstand mehr für die tragenden Teile'}).innerText(),/ab 01\.01\.2027/);
    await z.locator('.vs-verweis',{hasText:'Art. 31 Abs. 2'}).click();await page.locator('.vs-artikel').waitFor();assert.match(await titel(),/^Art\. 31 /);assert.ok(await page.locator('.vs-abs.ist-gemeint[data-abs="2"]').isVisible());
    assert.match(await page.locator('.vs-dazu').innerText(),/Rettungswege/);await page.locator('.vs-weiter .nach').click();await page.locator('.vs-artikel h2',{hasText:'Art. 32'}).waitFor();
    await page.goBack();await page.goBack();await page.locator('.vs-thema').first().waitFor();assert.equal(await page.locator('.vs-wortlaut').count(),1,'was offen war, bleibt offen');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Suchen: Alltagswort zum Thema, Fundstelle mit Enter zum Paragrafen, sonst Stellen im Wortlaut',async()=>{
  const {ctx,page,fehler,titel,foto}=await seite('?projekt='+P);
  try{
    const f=page.locator('#vsFrage');await f.fill('Geländer');await page.clock.runFor(400);await page.locator('.vs-treffer').first().waitFor();assert.match(await page.locator('.vs-fund').first().innerText(),/^Themen\s+Umwehrungen und Geländer/);
    const q=await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_vorschriften_suchen').at(-1)[1]);assert.equal(q.p_frage,'umwehrung','«Geländer» fände sonst jedes Gelände');assert.deepEqual(q.p_laender,['BY','BUND']);assert.ok(await page.locator('[data-stelle^="by-baybo 36"]').count());await foto('vorschriften-suche');
    await f.fill('§ 34 BauGB');await page.clock.runFor(400);await page.locator('.vs-treffer.erste').waitFor();await f.press('Enter');await page.locator('.vs-artikel').waitFor();assert.match(await titel(),/^§ 34 Zulässigkeit/);assert.match(await page.locator('.vs-artikel a',{hasText:'Amtliche Seite'}).getAttribute('href'),/gesetze-im-internet\.de\/bbaug\/__34\.html$/);
    await f.fill('Reling');await page.clock.runFor(400);await page.locator('.vs-inhalt .meta',{hasText:'steht hier nichts'}).waitFor();await f.fill('');await page.clock.runFor(400);await page.locator('.vs-gruppen').waitFor();
    // «Was ändert sich?» führt zu den Änderungen, nicht zu einem Thema, das zufällig passt.
    await f.fill('Was ändert sich 2027');await page.clock.runFor(400);await page.locator('.vs-fund h3',{hasText:'Was sich ändert'}).waitFor();assert.deepEqual(await page.locator('.vs-fund h3').allInnerTexts(),['Was sich ändert']);assert.deepEqual(await page.locator('.vs-treffer b').allInnerTexts(),['Ab 01.01.2027','Neues Städtebaurecht beschlossen']);await foto('vorschriften-suche-aenderung');
    await f.fill('Änderungen Stellplätze');await page.clock.runFor(400);await page.locator('.vs-fund h3',{hasText:'Themen'}).waitFor();assert.match(await page.locator('.vs-fund').first().innerText(),/^Was sich ändert\s+Ab 01\.01\.2027\s+GEIG: [^:]+$/);await page.locator('[data-aenderung="alle:2027-01-01"]').click();await page.locator('.vs-tag').first().waitFor();assert.equal(await titel(),'Was sich am 01.01.2027 ändert');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Baden-Württemberg: die LBO, neben Bayern gestellt, und was das Office dort nicht hat',async()=>{
  const {ctx,page,fehler,zeilen,foto}=await seite('?projekt='+P2+'&themen=aufenthalt');
  try{
    assert.equal(await page.locator('[data-land]').inputValue(),'BW');assert.equal(await page.locator('[data-gk]').inputValue(),'2');assert.match((await zeilen())[0],/Lichte Höhe 2,30\s?m/);assert.equal(await page.locator('.vs-wechsel').count(),0);
    await page.locator('[data-vergleich]').click();await page.locator('.vs-spalten').waitFor();assert.deepEqual(await page.locator('.vs-spalten h3').allInnerTexts(),['Bayern','Baden-Württemberg']);const t=await page.locator('.vs-spalten').innerText();assert.match(t,/2,40\s?m/);assert.match(t,/§ 34 Abs\. 1 LBO/);assert.match(t,/Art\. 45 Abs\. 1 BayBO/);await foto('vorschriften-vergleich');
    await page.locator('.vs-verz [data-thema=nachweise]').click();await page.locator('.vs-dazu',{hasText:'Bauprüfverordnung'}).waitFor();assert.match(await page.locator('.vs-dazu a').getAttribute('href'),/landesrecht-bw\.de/);
    // Ein Land, dessen Recht das Office nicht hat: nur der Bund, und das steht da.
    await page.locator('[data-projekt]').selectOption(P3);await page.waitForFunction(()=>document.querySelector('[data-land]').value==='SL');await page.locator('.vs-verz [data-start]').click();await page.locator('.vs-gruppen').waitFor();assert.equal(await page.locator('.vs-gruppen [data-thema=treppe]').count(),0);assert.equal(await page.locator('.vs-gruppen [data-thema=mass]').count(),1);assert.match(await page.locator('.vs-nur-bund').innerText(),/^Für das Saarland hat das Office nur das Bundesrecht und die Richtlinien: Landesrecht Saarland/);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Nach dem 1. Januar: Der neue Satz gilt, der alte ist weg, und die Seite zeigt, was sich geändert hat',async()=>{
  const {ctx,page,fehler,zeilen,foto}=await seite('?projekt='+P+'&themen=flur',{db:januar(),zeit:'2027-01-03T09:00:00+01:00'});
  try{
    const l=await zeilen();assert.ok(l.some(z=>/Laubengang ab 1,50\s?m Breite/.test(z)));assert.ok(!l.some(z=>/drei Stufen/.test(z)));assert.equal(await page.locator('.vs-saetze .chip').count(),0);assert.equal(await page.locator('.vs-wechsel').count(),0,'die neue BayBO ist da');
    await page.locator('[data-start]').first().click();await page.locator('.vs-neu').waitFor();assert.match(await page.locator('.vs-neu').innerText(),/BayBO\s+ab 01\.01\.2027 · 3 Artikel/);await page.locator('.vs-neu button').click();await page.locator('.vs-anders').first().waitFor();
    assert.match(await page.locator('.vs-artikel h2').innerText(),/was sich am 01\.01\.2027 geändert hat/);assert.match(await page.locator('.vs-anders',{hasText:'Art. 6'}).locator('ins').innerText(),/Ersatz von rechtmäßig bestehenden Gebäuden/);assert.match((await page.locator('.vs-anders',{hasText:'Art. 34'}).locator('del').allInnerTexts()).join(' '),/weniger als drei Stufen/);assert.match(await page.locator('.vs-anders',{hasText:'Art. 48a'}).innerText(),/^Art\. 48a Umbau, Feuerwiderstand von Bauteilen neu\s+Werden /,'der Titel steht nur einmal da');await foto('vorschriften-aenderung');
    await page.goto(page.url().replace(/aenderung=[^&]+/,'stelle=by-baybo:34'));await page.locator('.vs-artikel').waitFor();await page.locator('[data-aenderung]').click();await page.locator('.vs-anders').waitFor();assert.equal(await page.locator('.vs-anders').count(),1);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  // Zeigt die Quelle am 3. Januar noch den alten Text, sagt die Seite es.
  const b=await seite('?projekt='+P+'&themen=flur',{zeit:'2027-01-03T09:00:00+01:00'});
  try{assert.match(await b.page.locator('.vs-wechsel').innerText(),/^Seit 01\.01\.2027 gilt die BayBO in neuer Fassung\. Der Wortlaut hier ist noch der bisherige\./);assert.match(await b.page.locator('.vs-saetze>li',{hasText:'Laubengang ab'}).innerText(),/seit 01\.01\.2027/);assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

// Ohne Tag: Die Bundesgesetze nennen ihn erst mit der Verkündung. Bis dahin steht beides da, danach von selbst nur noch das Neue. Dazwischen liegen ein paar
// Tage, in denen das Gesetz schon gilt und die amtliche Seite noch den alten Wortlaut zeigt (wortlaut: false).
function verkuendet({wortlaut=true}={}){
  const db=structuredClone(grund),v=GESETZE.find(x=>x.id==='bund-baunvo'),neu=AUSZUG.staedtebau,e=(s,titel='')=>({s,nr:'§ '+s,titel}),ab='2027-01-08';
  for(const id of ['bund-baugb','bund-baunvo'])db.office_vorschriften.find(x=>x.id===id).angekuendigt=[{titel:'Gesetz zur Modernisierung des Städtebau- und Raumordnungsrechts',vom:'2027-01-02',am:'2027-01-05',fundstelle:'BGBl. 2027 I Nr. 4',url:'https://www.recht.bund.de/bgbl/1/2027/4/VO.html',da:wortlaut}];
  if(!wortlaut)return db;
  for(const z of db.office_vorschrift_teile)if(z.vorschrift_id==='bund-baunvo'&&z.schluessel==='20')z.gilt_bis='2027-01-07';
  neu.teile.forEach((t,i)=>db.office_vorschrift_teile.push(zeile(v,t,40+i,{gilt_ab:ab})));
  for(const [id,geaendert,dazu] of [['bund-baunvo',['1','3','11','13','14','20'],['19a','25h']],['bund-baugb',['1','2','3','5','9','35','246e'],['4d']]])db.office_vorschriften.find(x=>x.id===id).fassungen=[{ab,genau:false,am:ab,stand:'zuletzt geändert durch ein Gesetz vom Januar 2027',geaendert:geaendert.map(s=>e(s)),neu:dazu.map(s=>e(s)),entfallen:[]}];
  return db;
}
test('Beschlossen, noch nicht verkündet: Beides steht da und ist zu unterscheiden; ist die neue Fassung da, gilt nur noch sie',async()=>{
  const {ctx,page,fehler,foto,titel,zeilen}=await seite('?projekt='+P+'&themen=vollgeschoss');
  try{
    assert.match(await page.locator('.vs-wechsel').innerText(),/^Beschlossen, noch nicht verkündet: eine neue Fassung für die BauNVO\. Für Bebauungspläne, deren Entwurf schon veröffentlicht war, gilt weiter die bisherige BauNVO\. Alle Änderungen$/);const l=await zeilen();assert.match(l[0],/^gilt noch\s+Was ein Vollgeschoss ist, sagt das Land\.$/);assert.match(l[1],/^beschlossen\s+Für neue Bebauungspläne gilt in allen Ländern dasselbe/);assert.match(l[3],/^beschlossen\s+Für Bebauungspläne, deren Entwurf vorher/);
    await page.locator('[data-satz]').nth(1).click();const w=page.locator('.vs-wortlaut');assert.match(await w.innerText(),/^Beschlossen, noch nicht verkündet \(Gesetz zur Modernisierung des Städtebau- und Raumordnungsrechts, BR-Drs\. 737\/26\)\. Es gilt ab dem Tag nach der Verkündung; dann steht der neue Wortlaut hier\./);assert.match(await w.locator('a').getAttribute('href'),/^https:\/\/dserver\.bundestag\.de\/brd\/2026\/0737-26\.pdf$/);await foto('vorschriften-beschlossen');
    await page.locator('.vs-wechsel [data-aenderung]').click();await page.locator('.vs-artikel').waitFor();assert.equal(await titel(),'BauNVO: was sich ändert');assert.match(page.url(),/aenderung=bund-baunvo:staedtebau-2026/);
    await page.goto(page.url().replace(/aenderung=[^&]+/,'aenderung=alle:staedtebau-2026'));await page.locator('.vs-tag').first().waitFor();assert.equal(await titel(),'Neues Städtebaurecht: was sich ändert');assert.deepEqual(await page.locator('.vs-tag>h2').allInnerTexts(),['BauGB','BauNVO']);assert.equal(await page.locator('.vs-fusszeile a').count(),1,'das Gesetz steht einmal da');assert.match(await page.locator('.vs-wechsel').first().innerText(),/^Beschlossen, noch nicht verkündet\. Es gilt ab dem Tag nach der Verkündung\.$/);
    assert.ok(await page.locator('.vs-betroffen a, .vs-betroffen button').first().isHidden());await page.locator('.vs-betroffen summary').click();assert.match(await page.locator('.vs-betroffen').innerText(),/^Alle 108 geänderten Paragrafen\s+1, 1a, 2,/);assert.match(await page.locator('.vs-schluss').innerText(),/^Den neuen Wortlaut zeigt das Office, sobald er gilt/);await foto('vorschriften-staedtebaurecht');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  // Verkündet am 5. Januar: Am selben Tag gilt noch das Alte, am nächsten schon das Neue, auch wenn der Wortlaut hier noch der alte ist.
  for(const [zeit,ansage,erster,chips] of [['2027-01-05',/^Ab 06\.01\.2027 gilt die BauNVO in neuer Fassung\. Für Bebauungspläne/,/^bis 05\.01\.2027\s+Was ein Vollgeschoss ist/,'ab 06.01.2027'],['2027-01-07',/^Seit 06\.01\.2027 gilt die BauNVO in neuer Fassung\. Der Wortlaut hier ist noch der bisherige\. Für Bebauungspläne/,/^seit 06\.01\.2027\s+Für neue Bebauungspläne gilt/,'seit 06.01.2027']]){
    const m=await seite('?projekt='+P+'&themen=vollgeschoss',{db:verkuendet({wortlaut:false}),zeit:zeit+'T09:00:00+01:00'});
    try{
      assert.match(await m.page.locator('.vs-wechsel').innerText(),ansage);assert.match((await m.zeilen())[0],erster);assert.equal(await m.page.locator('.vs-saetze .chip',{hasText:chips}).count(),3);await m.page.locator('.vs-saetze>li',{hasText:'Für neue Bebauungspläne'}).locator('button').first().click();
      assert.match(await m.page.locator('.vs-wortlaut').innerText(),/^Beschlossen und verkündet \(Gesetz zur Modernisierung .*, BGBl\. 2027 I Nr\. 4\), gilt (ab|seit) 06\.01\.2027\./);assert.match(await m.page.locator('.vs-wortlaut a').getAttribute('href'),/recht\.bund\.de\/bgbl\/1\/2027\/4/);
      await m.page.goto(m.page.url().replace(/themen=[^&]+/,'aenderung=alle:staedtebau-2026'));await m.page.locator('.vs-tag').first().waitFor();assert.equal(await m.titel(),'Neues Städtebaurecht: was sich am 06.01.2027 '+(zeit<'2027-01-06'?'ändert':'geändert hat'));assert.equal(await m.page.locator('.vs-artikel>.vs-wechsel').count(),0);assert.deepEqual(m.fehler,[]);
    }finally{await m.ctx.close()}
  }
  const b=await seite('?projekt='+P+'&themen=vollgeschoss',{db:verkuendet(),zeit:'2027-01-08T09:00:00+01:00'});
  try{
    const l=await b.zeilen();assert.equal(await b.page.locator('.vs-wechsel').count(),0);assert.equal(await b.page.locator('.vs-saetze .chip').count(),0);assert.match(l[0],/^Für neue Bebauungspläne gilt in allen Ländern dasselbe/);assert.ok(!l.some(z=>/sagt das Land|BauNVO hat sich geändert/.test(z)),l.join('|'));
    // Der Weg aus «Braucht Sie» bleibt derselbe und zeigt jetzt den Wortlaut, alt und neu.
    await b.page.goto(b.page.url().replace(/themen=[^&]+/,'aenderung=alle:staedtebau-2026'));await b.page.locator('.vs-tag').first().waitFor();assert.equal(await b.titel(),'Neues Städtebaurecht: was sich geändert hat');assert.equal(await b.page.locator('.vs-artikel>.vs-wechsel,.vs-schluss').count(),0);
    await b.page.locator('.vs-tag',{hasText:'BauNVO'}).last().locator('[data-aenderung]').click();await b.page.locator('.vs-anders',{hasText:'§ 20'}).waitFor();assert.equal(await b.titel(),'BauNVO: Änderungen, gelesen am 08.01.2027');assert.match((await b.page.locator('.vs-anders',{hasText:'§ 20'}).locator('del').allInnerTexts()).join(' '),/nach landesrechtlichen Vorschriften/);assert.deepEqual(b.fehler,[]);
  }finally{await b.ctx.close()}
});

test('Ein Gesetz ist verkündet, das eine Vorschrift ändert: Auf ihrer Seite steht, welches, bis ihr Wortlaut es enthält',async()=>{
  const db=structuredClone(grund),b={titel:'Zweites Gesetz über Muster',vom:'2026-12-20',am:'2026-12-23',fundstelle:'BGBl. 2026 I Nr. 420',url:'https://www.recht.bund.de/bgbl/1/2026/420/VO.html',da:false};db.office_vorschriften.find(x=>x.id==='bund-baugb').angekuendigt=[b];db.office_vorschriften.find(x=>x.id==='bund-gmodg').angekuendigt=[{...b,da:true}];
  const {ctx,page,fehler}=await seite('?projekt='+P+'&gesetz=bund-baugb',{db});
  try{
    const w=page.locator('.vs-wechsel',{hasText:'Verkündet am'});assert.equal(await w.innerText(),'Verkündet am 23.12.2026: Zweites Gesetz über Muster vom 20.12.2026 (BGBl. 2026 I Nr. 420). Der Wortlaut hier enthält es noch nicht.');assert.match(await w.locator('a').getAttribute('href'),/\/2026\/420\//);
    await page.goto(page.url().replace('bund-baugb','bund-gmodg'));await page.locator('.vs-inhalt h2').first().waitFor();assert.equal(await page.locator('.vs-wechsel',{hasText:'Verkündet am'}).count(),0);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Ändert sich ein Absatz unerwartet, sagt das Office den Satz nicht mehr; fehlt der Wortlaut ganz, sagt es auch das',async()=>{
  const db=structuredClone(grund),t=db.office_vorschrift_teile.find(x=>x.vorschrift_id==='by-baybo'&&x.schluessel==='36');t.inhalt=[['a','1',[['p','Umwehrungen sind ab 1 m erforderlich.']]],t.inhalt[1]];
  const a=await seite('?projekt='+P+'&themen=umwehrung',{db});
  try{const l=await a.zeilen();assert.equal(l[0],'Art. 36 Abs. 1 BayBO hat sich geändert. Bitte dort nachlesen.');assert.ok(!l.some(z=>/0,50/.test(z)));assert.ok(l.length>=3);assert.deepEqual(a.fehler,[])}finally{await a.ctx.close()}
  const b=await seite('?projekt='+P+'&themen=umwehrung',{fehlt:['office_vorschrift_teile']});
  try{assert.match(await b.page.locator('.pb-banner').innerText(),/nicht erreichbar.*nicht mit dem geltenden Text verglichen/s);assert.ok((await b.zeilen()).length>=3);assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

test('Am Telefon: eine Spalte, nichts ragt hinaus, der Weg zurück zu den Themen; ohne Projekt geht es auch',async()=>{
  const v={width:390,height:844},a=await seite('?projekt='+P+'&themen=abstand,verfahrensfrei',{viewport:v});
  try{
    assert.ok(await a.page.locator('.vs-verz').isHidden());assert.ok(await a.page.locator('.vs-ober [data-start]').isVisible());assert.ok(await a.breit()<=0);await a.page.locator('.vs-saetze>li>button').nth(6).click();assert.ok(await a.breit()<=0);await a.foto('vorschriften-telefon');
    await a.page.locator('.vs-ober [data-start]').click();await a.page.locator('.vs-gruppen').waitFor();assert.ok(await a.breit()<=0);await a.page.goto(a.page.url().replace(/\?.*/,'?projekt='+P+'&stelle=by-gastellv:4:2'));await a.page.locator('.vs-tab').waitFor();assert.ok(await a.breit()<=0,'die Tabelle rollt für sich');assert.deepEqual(a.fehler,[]);
  }finally{await a.ctx.close()}
  const b=await seite('',{viewport:v});
  try{assert.equal(await b.page.locator('.pb-back').getAttribute('href'),'./app/#section=tools');assert.equal(await b.page.locator('[data-land]').inputValue(),'BY');await b.page.locator('[data-gk]').selectOption('3');await b.page.locator('[data-projekt]').selectOption(P2);await b.page.waitForFunction(()=>document.querySelector('[data-land]').value==='BW');await b.page.reload();await b.page.locator('.vs-gruppen').waitFor();assert.equal(await b.page.locator('[data-projekt]').inputValue(),P2);assert.deepEqual(b.fehler,[])}finally{await b.ctx.close()}
});

test('Eine Richtlinie: ihre Nummern, die Zeichnung, was sie in Bayern gilt; und die BayTB führt aus der Tabelle dorthin',async()=>{
  const {ctx,page,fehler,titel,foto}=await seite('?projekt='+P+'&stelle=bund-mrflfw:3',{db:mitRichtlinien('bund-mrflfw')});
  try{
    assert.match(await titel(),/^Nr\. 3\s+Kurven in Zu- oder Durchfahrten$/);assert.match(await page.locator('.vs-fusszeile.oben').innerText(),/^Fassung Februar 2007, zuletzt geändert Oktober 2009/);
    const g=await page.locator('.vs-gilt').innerText();assert.equal(g.replace(/\s+/g,' '),'In Bayern eingeführt mit Nr. A 2.2.1.1 BayTB, angepasst durch Anlage A 2.2.1.1/1Bay.');assert.match(await page.locator('.vs-wechsel').innerText(),/^Auf der amtlichen Seite steht eine neue Ausgabe\./);
    const b=page.locator('.vs-figur img');await b.waitFor();assert.ok(await b.evaluate(geladen)>400,'die Zeichnung ist da');assert.equal(await page.locator('.vs-figur a').getAttribute('href'),'./vorschriften-bilder/bund-mrflfw-1.png');assert.equal(await page.locator('.vs-figur figcaption').innerText(),'Bild 1');await foto('richtlinie');
    // Nr. A 2.2.1 der BayTB: ihre Tabelle nennt die Richtlinien, ein Klick öffnet sie; eine Anlage steht für sich
    await page.locator('.vs-gilt [data-stelle]').first().click();await page.waitForFunction(()=>/A 2\.2\.1/.test(document.querySelector('.vs-artikel h2')?.innerText));assert.deepEqual(await page.locator('.vs-tab .vs-verweis[data-gesetz]').evaluateAll(l=>l.map(e=>e.dataset.gesetz)),['bund-mrflfw','bund-mlar','bund-mluear'],'nur, was im Wortlaut da ist');await foto('baytb');
    await page.locator('.vs-tab a.vs-verweis[data-stelle="by-baytb anlage-a-2-2-1-8-1bay"]').click();await page.waitForFunction(()=>/Anlage A 2\.2\.1\.8/.test(document.querySelector('.vs-artikel h2')?.innerText));assert.match(await page.locator('.vs-text').innerText(),/Nr\.\s3\.2\.1 Satz 2 wird wie folgt gefasst/);
    // Ein Verweis im Text ist ein Link mit eigener Adresse; ein Klick bleibt auf der Seite
    const v=page.locator('.vs-text a.vs-verweis[data-stelle^="bund-mlar 3-2"]').first();assert.match(await v.getAttribute('href'),/^\.\/vorschriften\.html\?stelle=bund-mlar:3-2:3\.2\.1$/);await v.click();await page.locator('.vs-abs.ist-gemeint[data-abs="3.2.1"]').waitFor();assert.match(page.url(),/projekt=.*stelle=bund-mlar:3-2:3\.2\.1/);
    const gilt=await page.locator('.vs-gilt').innerText();assert.match(gilt,/^In Bayern eingeführt mit Nr\. A 2\.2\.1\.8 BayTB/);assert.match(gilt,/Eine neuere Fassung des Musters, auf die auch die MVV TB 2026\/1 noch nicht verweist: M-LAR 2026\.$/);assert.match(await page.locator('.vs-fusszeile.oben').innerText(),/^Fassung vom 10\. Februar 2015, zuletzt geändert am 3\. September 2020/);assert.equal(await page.locator('.vs-abs-nr.ist-nr').first().innerText(),'3.2.1');assert.equal(await page.locator('.vs-urteile-zu').count(),0,'zu einer Richtlinie keine Urteile');assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Das Gesetzblatt des Landes: Am Gesetz und am Paragrafen steht, was verkündet und hier noch nicht eingearbeitet ist, und bis wohin das Office gelesen hat',async()=>{
  const db=structuredClone(grund);db.office_landesblatt=[{land:'BW',jahr:2026,nr:127,am:'2026-12-23'},{land:'BW',jahr:2027,nr:17,am:'2027-02-03'},{land:'BW',jahr:2027,nr:18,am:'2027-02-10',offen:true},{land:'HE',jahr:2027,nr:90,am:'2027-03-01'}];
  db.office_vorschriften.find(v=>v.id==='bw-lbo').angekuendigt=[{titel:'Gesetz zur Änderung der Landesbauordnung',vom:'',am:'2027-02-03',fundstelle:'GBl. 2027 Nr. 17',url:'https://example.invalid/17.pdf',da:false},{titel:'Änderung',vom:'',am:'2027-01-20',fundstelle:'GBl. 2027 Nr. 9',url:'https://example.invalid/9.pdf',da:false}];
  const {ctx,page,fehler,foto,breit}=await seite('?projekt='+P2+'&gesetz=bw-lbo',{db,viewport:{width:390,height:844}}),eine=async q=>(await page.locator(q).innerText()).replace(/\s+/g,' ');
  try{
    assert.match(await eine('.vs-fusszeile.oben'),/^Neufassung vom 16\.03\.2026; Gesetzblatt gelesen bis 03\.02\.2027 \(Nr\. 17\)/);assert.equal(await eine('.vs-wechsel'),'Verkündet am 03.02.2027: Gesetz zur Änderung der Landesbauordnung (GBl. 2027 Nr. 17); am 20.01.2027 Änderung (GBl. 2027 Nr. 9). Der Wortlaut hier enthält es noch nicht.');assert.equal(await page.locator('.vs-wechsel a').first().getAttribute('href'),'https://example.invalid/17.pdf');assert.equal(await breit(),0);await foto('gesetzblatt');
    await page.goto(page.url().replace(/gesetz=.*/,'stelle=bw-lbo:16'));await page.locator('.vs-text').waitFor();assert.match(await eine('.vs-wechsel'),/enthält es noch nicht; ob es diesen Paragrafen betrifft, steht dort\.$/);assert.match(await eine('.vs-fusszeile.oben'),/Gesetzblatt gelesen bis 03\.02\.2027/);
    // Bayerns Recht gleicht das Office jede Nacht selbst ab: Dort steht kein Blatt. Ohne gelesene Nummer steht auch in Baden-Württemberg keins.
    await page.goto(page.url().replace(/\?.*/,'?projekt='+P+'&stelle=by-baybo:30'));await page.locator('.vs-text').waitFor();assert.doesNotMatch(await eine('.vs-fusszeile.oben'),/Gesetzblatt/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  const o=await seite('?projekt='+P2+'&gesetze=alle',{});try{assert.match(await o.page.locator('.vs-inhalt').innerText(),/Das Gesetzblatt des Landes liest das Office jede Nacht; ist etwas verkündet und hier noch nicht eingearbeitet, steht es am Gesetz\./);await o.page.locator('[data-gesetz="bw-lbo"]').first().click();await o.page.locator('.vs-fusszeile.oben').waitFor();assert.doesNotMatch(await o.page.locator('.vs-fusszeile.oben').innerText(),/gelesen bis/);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});

test('Gesucht, wie man sie nennt; eine Nummer ohne eigenen Abschnitt führt dorthin, wo sie steht; die Sätze der Themen zeigen ihren Wortlaut',async()=>{
  const {ctx,page,fehler,titel,zeilen,foto}=await seite('?projekt='+P,{db:mitRichtlinien()});
  try{
    const f=page.locator('#vsFrage'),erst=async(q,re)=>{await f.fill(q);await page.clock.runFor(400);await page.locator('.vs-treffer.erste b',{hasText:re}).waitFor()};
    await erst('LüAR 5.2.1.2',/^Nr\. 5\.2 M-LüAR$/);await f.press('Enter');await page.locator('.vs-abs.ist-gemeint[data-abs="5.2.1.2"]').waitFor();await erst('BayTB Anlage A 4.2/1',/Anlage A 4\.2\/1 BayTB/);await erst('LüAR 8.1',/^Nr\. 8/);
    await page.goto(page.url().replace(/\?.*/,'?projekt='+P+'&stelle=by-baytb:a-2-2-1-8'));await page.locator('.vs-artikel').waitFor();assert.match(await titel(),/A 2\.2\.1\s/);assert.match(page.url(),/stelle=by-baytb:a-2-2-1(&|$)/);
    // Muster gelten in Bayern nicht: Die Suche nennt sie nur, wenn man sie nennt.
    await f.fill('Rampen');await page.clock.runFor(400);await page.locator('.vs-fund h3').first().waitFor();assert.ok(!(await page.locator('.vs-fund h3').allInnerTexts()).some(x=>/^(MBO|MGarVO)$/.test(x)));await f.fill('Muster Rampen');await page.clock.runFor(400);
    await page.goto(page.url().replace(/\?.*/,'?projekt='+P+'&themen=zufahrt'));await page.locator('.vs-saetze').last().waitFor();const z=page.locator('.vs-saetze>li',{hasText:'Bewegungsfläche'});assert.match(await z.locator('em').innerText(),/^Nr\. 13 Feuerwehrflächen-RL$/);await z.locator('button').first().click();await z.locator('.vs-wortlaut mark').first().waitFor();assert.match(await z.locator('.vs-wortlaut').innerText(),/Ganzer Abschnitt/);await foto('zufahrt');
    assert.ok((await zeilen()).some(x=>/Belastungsklasse Bk0,3/.test(x)));assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Gesetze: die Richtlinien für sich, die Muster darunter und zu; fehlt einem Land der eigene Wortlaut, stehen sie offen da und die Themen führen zur Richtlinie',async()=>{
  const {ctx,page,fehler,foto,breit}=await seite('?projekt='+P+'&gesetze=alle',{db:mitRichtlinien()});
  try{
    const h=await page.locator('.vs-fach h3').allInnerTexts();assert.ok(h.includes('Technische Baubestimmungen und Richtlinien'));assert.ok(!h.includes('Muster der Bauministerkonferenz'));assert.equal(await page.locator('.vs-muster').evaluate(e=>e.open),false);await page.locator('.vs-muster summary').click();assert.match(await page.locator('.vs-muster').innerText(),/Ein Muster gilt erst, wenn ein Land es übernimmt\./);
    await page.locator('.vs-muster [data-gesetz="bund-mbo"]').click();await page.locator('.vs-gilt').waitFor();assert.equal((await page.locator('.vs-gilt').innerText()).replace(/\s+/g,' '),'Ein Muster gilt in keinem Land unmittelbar. In Bayern gilt: BayBO.');
    await page.locator('[data-projekt]').selectOption(P3);await page.waitForFunction(()=>document.querySelector('[data-land]').value==='SL');await page.locator('[data-gesetze]').first().click();await page.locator('.vs-muster').waitFor();assert.equal(await page.locator('.vs-muster').evaluate(e=>e.open),true);assert.deepEqual(await page.locator('.vs-muster li b').allInnerTexts(),['MBO','MGarVO','M-LAR 2026']);
    await page.locator('.vs-wege [data-start]').click();await page.locator('.vs-gruppen [data-thema=zufahrt]').click();await page.locator('.vs-dort').waitFor();assert.ok((await page.locator('.vs-dort em').allInnerTexts()).includes('Nr. 2 Feuerwehrflächen-RL'));await page.locator('.vs-dort button').first().click();await page.locator('.vs-gilt').waitFor();assert.match(await page.locator('.vs-gilt').innerText(),/^Im Saarland gilt die Fassung, die das Land mit seinen Technischen Baubestimmungen einführt, nach der MVV TB 2025\/1\./);
    // Ein weiteres Land mit Bauordnung im Wortlaut: Themen führen zu seinen Paragrafen, nebeneinander geht es auch.
    await page.locator('[data-land]').selectOption('MV');await page.locator('.vs-wege [data-start]').click();await page.locator('.vs-gruppen [data-thema=umwehrung]').click();await page.locator('.vs-dort').waitFor();assert.deepEqual(await page.locator('.vs-dort em').allInnerTexts(),['§ 38 LBauO M-V']);
    // Rheinland-Pfalz hat eine eigene Fassung: Dasselbe Thema führt dort zu ihr, nicht zum Muster.
    await page.locator('[data-land]').selectOption('RP');await page.locator('.vs-wege [data-start]').click();await page.locator('.vs-gruppen [data-thema=zufahrt]').click();await page.locator('.vs-dort').waitFor();const rp=await page.locator('.vs-dort em').allInnerTexts();assert.ok(rp.includes('Nr. 2 Feuerwehrflächen-RL RP')&&rp.includes('Nr. 13 Feuerwehrflächen-RL RP')&&!rp.some(x=>/RL$/.test(x)),rp.join());await page.locator('.vs-dort button',{hasText:'Nr. 9 Feuerwehrflächen-RL RP'}).click();await page.locator('.vs-artikel').waitFor();assert.match(await page.locator('.vs-gilt').innerText(),/^In Rheinland-Pfalz eingeführt mit /);assert.ok(await page.locator('.vs-figur img').first().evaluate(geladen)>300);await foto('rp');
    await page.goto(page.url().replace(/\?.*/,'?stelle=by-baybo:36&gegen=MV'));await page.locator('.vs-neben').waitFor();assert.match(await page.locator('.vs-neben').innerText(),/§ 38 LBauO M-V/);await foto('mv');
    await page.goto(page.url().replace(/\?.*/,'?laender=garagen'));await page.locator('.vs-laender').waitFor();assert.match(await page.locator('.vs-laender li',{hasText:'Bremen'}).innerText(),/MGarVO\s+Das Land wendet das Muster an/);assert.match(await page.locator('.vs-laender li',{hasText:'Saarland'}).innerText(),/GarVO/);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  const t=await seite('?projekt='+P+'&stelle=by-baytb:a-2-2-1',{db:mitRichtlinien(),viewport:{width:390,height:844}});
  try{assert.equal(await t.breit(),0);await t.foto('baytb-telefon');await t.page.goto(t.page.url().replace(/stelle=.*/,'stelle=bund-mlar:3-5'));await t.page.locator('.vs-artikel').waitFor();assert.equal(await t.breit(),0);await t.foto('lar-telefon');assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});

test('Die HOAI je Leistungsphase: Knöpfe von Phase zu Phase, das Gemeinte markiert; gesucht führt sie auch zu Tragwerk, Technik, Freianlagen und Bauphysik',async()=>{
  const db=structuredClone(grund),[hoai]=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-hoai.json',import.meta.url),'utf8')).vorschriften;db.office_vorschriften.push(kopf(hoai));db.office_vorschrift_teile.push(...hoai.teile.map((x,i)=>zeile(hoai,x,i)));
  const {ctx,page,fehler,titel,foto}=await seite('?projekt='+P+'&stelle=bund-hoai:anlage-10:lph3.ab',{db});
  try{
    assert.match(await titel(),/^Anlage 10\s+Grundleistungen im Leistungsbild Gebäude und Innenräume/);assert.match(await page.locator('.vs-zusatz').innerText(),/^zu §\s34 Absatz 4, §\s35 Absatz 7$/);assert.equal(await page.locator('.vs-zusatz a.vs-verweis').count(),2);
    const n=page.locator('.vs-arten button');assert.deepEqual(await n.allInnerTexts(),[1,2,3,4,5,6,7,8,9].map(x=>'LPH '+x));assert.equal(await page.locator('.vs-arten [aria-current]').innerText(),'LPH 3');assert.deepEqual((await page.locator('.vs-text mark').allInnerTexts()).map(x=>x.slice(0,2)),['a)','b)']);
    await page.waitForFunction(()=>{const r=document.querySelector('tr[data-abs=lph3].ist-gemeint')?.getBoundingClientRect();return r&&r.top>=0&&r.top<innerHeight});await foto('hoai');await n.nth(4).click();await page.waitForFunction(()=>document.querySelector('.vs-arten [aria-current]')?.textContent==='LPH 5');assert.match(page.url(),/stelle=bund-hoai:anlage-10:lph5(&|$)/);assert.equal(await page.locator('.vs-text mark').count(),0);
    await page.locator('#vsFrage').fill('Grundleistungen LPH 5');await page.clock.runFor(400);await page.locator('.vs-treffer.erste b',{hasText:'Anlage 10 LPH 5 HOAI'}).waitFor();const f=page.locator('.vs-fund',{hasText:'LPH 5 der Fachplanung'});assert.deepEqual(await f.locator('b').allInnerTexts(),['Tragwerksplanung','Technische Ausrüstung','Freianlagen','Bauphysik']);
    await f.locator('button',{hasText:'Bauphysik'}).click();await page.waitForFunction(()=>/^Anlage 1\s/.test(document.querySelector('.vs-artikel h2')?.innerText));assert.match(page.url(),/stelle=bund-hoai:anlage-1:1\.2\.2lph5/);assert.equal(await page.locator('tr.ist-gemeint').count(),1);assert.deepEqual(await page.locator('.vs-abs-nr.ist-nr').allInnerTexts(),['1.2','1.2.1','1.2.2']);assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  const h=await seite('?projekt='+P+'&stelle=bund-hoai:anlage-14:lph3',{db,viewport:{width:390,height:844}});try{assert.equal(await h.breit(),0);await h.foto('hoai-telefon');assert.deepEqual(h.fehler,[])}finally{await h.ctx.close()}
});
