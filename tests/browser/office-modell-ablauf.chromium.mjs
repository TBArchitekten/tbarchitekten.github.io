// Chromium: «Bauablauf» im Modell (29.12.2026): Mit dem Regler wächst das Haus nach dem Bauzeitenplan, was an dem Tag in Arbeit ist, leuchtet; «Bauteile → Vergabe» zeigt,
// wie weit jedes Gewerk ist; und aus dem Bauzeitenplan und der Vergabe führt ein Weg ans Haus. Haus und Seite: fixtures/modell-seite.mjs, der Plan fixtures/modell-verbund.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {seite,grund,glatt,GUT,ORT,P,MODELLDATEI} from './fixtures/modell-seite.mjs';
import * as F from '../fixtures/modell-verbund.mjs';
import {haus} from '../fixtures/ifc-haus.mjs';
const require=createRequire(import.meta.url),IFC=require('../../ifc-lesen.js'),K=require('../../modell-kern.js'),I=require('../../kosten-import.js'),h=haus({}),modell=IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc))),MENGEN=K.auswertung(K.umfeld(modell,h.netze));
const PLAN='aaaaaaaa-0000-4000-8000-0000000000a8',ICH='11111111-1111-4111-8111-111111111111',plan=(tasks=F.BAUPLAN.tasks)=>({id:PLAN,project_id:P,phase:'LPH8',is_archived:false,owner_id:ICH,server_revision:2,updated_at:'2026-12-20T10:00:00Z',state:{...F.BAUPLAN,tasks}});
const projekt=(mehr={})=>grund([ORT,{project_id:P,schluessel:'haus_modell',wert:{id:MODELLDATEI.id,version:'modell-1',werte:{},belege:{},raeume:[],mengen:[]}}],{minds_work_files:[MODELLDATEI],office_kosten_instances:[{...F.kostenberechnung(MENGEN),project_id:P,owner_id:ICH,is_archived:false}],office_aufbauten:F.AUFBAUTEN.map(x=>({...x,project_id:P})),
  office_produkt_verwendungen:[],office_produkte:F.PRODUKTE,office_produkt_dokumente:[],office_terminplan_instances:[plan()],office_vergaben:[],office_kostenvergleiche:[],office_gewerke:[],...mehr});
const auf=async(o={},db=projekt())=>{const s=await seite(db,{ablage:{'m/1':GUT},...o}),{page}=s;await page.locator('.mo-3d').waitFor();
  return {...s,text:async()=>glatt(await page.locator('[data-inhalt]').innerText()),liste:async n=>(await page.locator('.ba-liste').nth(n).locator('li').allInnerTexts()).map(glatt),tag:async d=>{await page.locator('[data-ba-tag]').evaluate((e,d)=>{e.value=String(Math.round(Date.parse(d+'T00:00:00Z')/864e5));e.dispatchEvent(new Event('input',{bubbles:true}))},d);await page.locator('[data-ba-kopf] b',{hasText:new Date(d+'T00:00:00Z').toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}).waitFor()}}};

test('Mit dem Regler wächst das Haus: Erst die Bodenplatte, dann der Rohbau, die Fenster und das Dach; daneben, was in Arbeit ist, was folgt und der nächste Meilenstein',async()=>{
  const s=await auf(),{page}=s;
  try{
    assert.deepEqual((await page.locator('.mo-reiter button').allInnerTexts()).map(glatt),['Prüfen','Baurecht','Räume','Bauteile','Bauablauf','Stände']);assert.ok(await page.locator('.mo-reiter').evaluate(e=>e.scrollWidth<=e.clientWidth),'alle Reiter haben Platz');
    // Vor dem Baubeginn steht das fertige Haus da.
    await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();assert.match(await s.text(),/^30\. September 2027 KW 39 Nach dem Plan steht alles\. Am Haus ist nichts mehr in Arbeit\. Übergabe an die Bauherrschaft an diesem Tag/);assert.ok(await s.bis('blau',x=>x<.002));
    await s.tag('2027-03-10');assert.match(await s.text(),/^10\. März 2027 KW 10 Nach dem Plan steht 1 Bauteil, 30 kommen noch\./);assert.deepEqual(await s.liste(0),['BM Fundamente und Bodenplatte bis 19.03.']);assert.ok(await s.bis('blau',x=>x>.03),'die Bodenplatte leuchtet');await s.foto('bauablauf-platte');
    await s.tag('2027-04-10');assert.match(await s.text(),/KW 14 Nach dem Plan stehen 7 Bauteile, 24 kommen noch\. In Arbeit BM Rohbau Erd- und Obergeschoss \(Wände, Decken, Treppen\) bis 14\.05\. · 5 von 12 Bauteilen Danach DAB Dachabdichtung \(Flachdach\) ab 17\.05\. · 1 Bauteil FE/);assert.ok(await s.bis('blau',x=>x>.05),'die Decke über dem Erdgeschoss');await s.foto('bauablauf-rohbau');
    await s.tag('2027-05-22');assert.deepEqual(await s.liste(0),['DAB Dachabdichtung (Flachdach) bis 26.05.','FE Fenster und Außentüren montieren bis 28.05. · 4 von 10 Bauteilen']);assert.equal(glatt(await page.locator('.ba-marke').innerText()),'Gebäude dicht am 28.05.');await s.foto('bauablauf-fenster');
    // Ein Vorgang zeigt alle seine Bauteile; noch ein Tippen, und es gilt wieder der Tag.
    await page.locator('.ba-liste button',{hasText:'Fassade: Außenputz'}).click();assert.equal(await page.locator('.ba-liste button',{hasText:'Fassade: Außenputz'}).getAttribute('aria-pressed'),'true');assert.match(await s.text(),/^2\. Juli 2027/);assert.ok(await s.bis('blau',x=>x>.12),'die Fassade ganz');await s.foto('bauablauf-fassade');await page.locator('.ba-liste button',{hasText:'Fassade: Außenputz'}).click();assert.equal(await page.locator('.ba-liste [aria-pressed=true]').count(),0);
    // Mit den Tasten geht es Tag für Tag, und der Regler sagt ihn.
    const r=page.locator('[data-ba-tag]');await r.focus();await page.keyboard.press('ArrowRight');assert.equal(await r.getAttribute('aria-valuetext'),'3. Juli 2027');assert.equal(await r.evaluate(e=>e===document.activeElement),true);
    await page.locator('.bt-rest summary').click();assert.match(glatt(await page.locator('.bt-rest').innerText()),/^Ohne Gegenstück: 1 Vorgang Diese Vorgänge haben im Modell kein Bauteil\. AA Wege, Terrassen und Pflanzung 02\.08\. bis 10\.09\.$/);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Abspielen: vom ersten Tag bis zur Übergabe; anhalten geht jederzeit, und in einem anderen Reiter steht wieder das ganze Haus',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();const k=page.locator('.ba-spiel'),tag=()=>page.locator('[data-ba-tag]').evaluate(e=>Number(e.value)),ende=await tag();await k.click();assert.equal(await k.getAttribute('aria-label'),'Anhalten');await page.waitForFunction(e=>Number(document.querySelector('[data-ba-tag]').value)<e-60,ende);
    // Ein Finger liegt länger auf dem Knopf als ein Tag dauert: Der Klick gilt trotzdem.
    const a=await tag();await page.waitForFunction(a=>Number(document.querySelector('[data-ba-tag]').value)>a+5,a);await k.click({delay:180});assert.equal(await k.getAttribute('aria-label'),'Abspielen');const b=await tag();await page.waitForTimeout(300);assert.equal(await tag(),b,'steht');
    // Auch ein Vorgang lässt sich drücken, während es läuft: Solange der Finger liegt, steht der Tag, und gewählt ist, was unter ihm lag.
    await k.click();let gedrueckt='';
    for(let i=0;i<20&&!gedrueckt;i++){
      const [x,y]=await page.evaluate(()=>{const r=document.querySelector('.ba-liste button')?.getBoundingClientRect();return r?[r.x+r.width/2,r.y+r.height/2]:[0,0]});await page.mouse.move(x,y);await page.mouse.down();
      gedrueckt=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('.ba-liste button')?.dataset.wert||'',[x,y]);const steht=await tag();await page.waitForTimeout(180);assert.equal(await tag(),steht,'der Tag wartet auf den Finger');await page.mouse.up();
    }
    assert.ok(gedrueckt);assert.equal(await page.locator('.ba-liste [aria-pressed=true]').getAttribute('data-wert'),gedrueckt);assert.equal(await k.getAttribute('aria-label'),'Abspielen');
    // Läuft er noch, während jemand den Reiter wechselt, hört er auf.
    await k.click();await s.reiter('Prüfen');assert.ok(await s.bis('blau',x=>x<.002));await page.waitForTimeout(200);await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();assert.equal(await page.locator('.ba-spiel').getAttribute('aria-label'),'Abspielen');
    await page.locator('.ba-spiel').click();await page.waitForFunction(()=>document.querySelector('.ba-spiel').getAttribute('aria-label')==='Abspielen',null,{timeout:25000});assert.equal(await tag(),ende,'am Ende angekommen');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Was hinter dem Plan liegt, leuchtet orange, sobald jemand den Fortschritt einträgt; was wirklich begonnen hat, geht dem Plan vor',async()=>{
  // Der Plan ein Jahr früher: Heute, am 28.12.2026, ist der Rohbau fertig und der Innenputz überfällig.
  const vor=t=>t?t.replace('2027','2026'):t,tasks=F.BAUPLAN.tasks.map(t=>({...t,start:vor(t.start),end:vor(t.end),...([5,6,7,8,10,11,13].includes(t.id)?{progress:100}:t.id===12?{progress:60}:t.id===15?{progress:30,actualStart:'2026-10-05',end:'2027-01-22'}:t.id===16?{start:'2027-01-25',end:'2027-01-29'}:t.id===18?{start:'2027-02-26',end:'2027-02-26'}:{})}));
  const s=await auf({},projekt({office_terminplan_instances:[plan(tasks)]})),{page}=s;
  try{
    await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();const t=await s.text();assert.match(t,/^28\. Dezember 2026 KW 53/,'heute');assert.match(t,/Hinter dem Plan PU Innenputz sollte am 02\.07\. fertig sein, steht bei 60 % In Arbeit BO Parkett und Bodenbeläge bis 22\.01\./);
    assert.ok(await s.bis('orange',x=>x>=0));await page.locator('[data-mo=geschoss]',{hasText:/^EG$/}).click();assert.ok(await s.bis('orange',x=>x>.01),'die Wände, an denen der Putz fehlt');await s.foto('bauablauf-hinten');
    // Vor dem Tag, an dem er fertig sein sollte, ist nichts zu spät.
    await s.tag('2026-06-30');assert.equal(await page.locator('.ba-spaet').count(),0);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Trägt niemand den Fortschritt ein, sagt der Plan darüber nichts.
  const o=await auf({},projekt({office_terminplan_instances:[plan(tasks.map(t=>({...t,progress:t.group==='g00'?t.progress:0,actualStart:''})))]}));
  try{await o.reiter('Bauablauf');await o.page.locator('[data-ba]').waitFor();assert.equal(await o.page.locator('.ba-spaet').count(),0);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});

test('Bauteile nach Vergabe: je Gewerk Betrag und Stand aus LV, Kostenvergleich und Plänen; Bieter nennt die Seite nicht; Karte und Excel sagen es je Bauteil',async()=>{
  const s=await auf({},projekt({office_vergaben:[{id:'v1',project_id:P,is_archived:false,ve:'PU',titel:'Putzarbeiten',state:{lv:{gewerke:['PU']},vergabe:{termine:{versand:'2026-12-14',auftrag:'2027-02-01'}},angebote:[{id:'a1',gaeb:{bieter:{name:'Putz Geheim GmbH'}}}]}},{id:'v2',project_id:P,is_archived:false,ve:'BO',titel:'Bodenbeläge',state:{lv:{gewerke:['BO']},vergabe:{termine:{versand:'2026-12-01',auftrag:'2026-12-18'}},angebote:[]}}],
    office_kostenvergleiche:[{id:'k1',project_id:P,is_archived:false,titel:'Innentüren',state:{bieter:[{id:'b1',name:'Türen Geheim KG'},{id:'b2',name:'Zarge Geheim'}]}}]})),{page}=s;
  try{
    await s.reiter('Bauteile');await page.locator('[data-mo=bt-frage]',{hasText:'Vergabe'}).click();const l=(await page.locator('.bt-stufen button').allInnerTexts()).map(glatt);
    assert.deepEqual(l,['Rohbau beauftragt am 05.02.2027 54.769 €','Fenster und Außentüren Auftrag geplant am 12.02.2027 23.516 €','Putz und Stuck, Wärmedämmsysteme Angebote da, Auftrag geplant am 01.02.2027 23.037 €','Parkett und Bodenbeläge Versand war für den 01.12.2026 geplant 16.505 €','Holzbau noch offen 13.680 €','Innentüren 2 Angebote da 2.418 €','Trockenbau noch offen','Dachdeckung noch offen','Estrich noch offen']);
    assert.ok(await s.bis('gruen',x=>x>.03),'der Rohbau ist beauftragt');assert.doesNotMatch(await page.content(),/Geheim/);await s.foto('bauablauf-vergabe');
    // Der Putz arbeitet an den Wänden, die der Rohbau baut.
    await page.locator('.bt-stufen button',{hasText:'Putz'}).click();assert.deepEqual((await page.locator('.bt-zeile').allInnerTexts()).map(t=>glatt(t).slice(0,9)),['331 AW-01','341 IW-01']);await page.locator('.bt-stufen button',{hasText:'Putz'}).click();
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=bt-excel]').click()]),x=await I.leseXlsx(new Uint8Array(fs.readFileSync(await d.path()))),kopf=x.find(q=>q[0]==='KG'),f=x.find(q=>q[0]==='334');assert.deepEqual(kopf.slice(-4),['Gewerk','Vergabe','Einbau von','Einbau bis']);assert.deepEqual(f.slice(kopf.length-4,kopf.length-2),['Fenster und Außentüren','Auftrag geplant am 12.02.2027']);
    // Die Karte im Reiter «Bauablauf» nennt die Vorgänge des Bauteils, anderswo nur den Einbau.
    await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();const k=await page.locator('.mo-3d').boundingBox(),tippe=()=>page.mouse.click(k.x+k.width*.5,k.y+k.height*.66),e=page.locator('[data-karte]');await tippe();await e.waitFor();assert.match(glatt(await e.innerText()),/Gewerk Rohbau beauftragt am 05\.02\.2027 Vorgänge Rohbau Erd- und Obergeschoss \d\d\.\d\d\. bis \d\d\.\d\d\. Fassade: Außenputz und Anstrich \d\d\.06\..* Innenputz \d\d\.06\./);
    await page.keyboard.press('Escape');await s.reiter('Baurecht');await tippe();await e.waitFor();assert.match(glatt(await e.innerText()),/Gewerk Rohbau beauftragt am 05\.02\.2027 Einbau \d\d\.\d\d\. bis \d\d\.\d\d\. Eindeutige ID/);await e.locator('[data-mo=alles]').click();await e.locator('h3').first().waitFor();
    // Lange Karten rollen unter ihrem Titel; Schließen bleibt erreichbar.
    await e.locator('.mo-rollt').evaluate(x=>{x.scrollTop=x.scrollHeight});const z=await e.locator('.mo-zu').boundingBox(),b=await e.boundingBox();assert.ok(z.y>=b.y&&z.y+z.height<b.y+80);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Aus dem Bauzeitenplan und der Vergabe ans Haus: der Vorgang mit seinen Bauteilen, das Gewerk in seiner Farbe; ohne Bauzeitenplan gibt es den Reiter nicht',async()=>{
  const s=await auf({adresse:'modell.html?projekt='+P+'#vorgang=8'}),{page}=s;
  try{
    await page.locator('[data-ba]').waitFor();assert.match(await s.text(),/^28\. Mai 2027/);assert.equal(glatt(await page.locator('.ba-liste [aria-pressed=true]').innerText()),'FE Fenster und Außentüren montieren bis 28.05. · 9 von 10 Bauteilen');assert.ok(await s.bis('blau',x=>x>.01),'die Fenster leuchten');
    assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Ein Vorgang ohne Bauteil sagt es, statt leer zu bleiben.
  const o=await auf({adresse:'modell.html?projekt='+P+'#vorgang=17'});
  try{await o.page.locator('[data-ba]').waitFor();assert.match(await o.text(),/Wege, Terrassen und Pflanzung hat in diesem Modell kein Bauteil\./);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
  const g=await auf({adresse:'modell.html?projekt='+P+'#gewerk=FE'});
  try{await g.page.locator('.bt-stufen [aria-pressed=true]',{hasText:'Fenster und Außentüren'}).waitFor();assert.equal(await g.page.locator('.bt-fragen [aria-pressed=true]').innerText(),'Vergabe');assert.deepEqual((await g.page.locator('.bt-zeile').allInnerTexts()).map(t=>glatt(t).split(' ')[0]),['334','334']);assert.deepEqual(g.fehler,[])}finally{await g.ctx.close()}
  const n=await auf({},projekt({office_terminplan_instances:[]}));
  try{await n.reiter('Bauteile');await n.page.locator('.bt-liste').waitFor();assert.equal(await n.page.locator('.mo-reiter button',{hasText:'Bauablauf'}).count(),0);assert.deepEqual((await n.page.locator('[data-mo=bt-frage]').allInnerTexts()),['Preis','Entscheidung','Material'],'ohne Vergaben keine Frage danach');assert.deepEqual(n.fehler,[])}finally{await n.ctx.close()}
});

test('«Im Modell zeigen» steht am Vorgang des Bauzeitenplans und am LV; ohne Modell im Projekt steht es nirgends',async()=>{
  const LV={id:'eeeeeeee-0000-4000-8000-000000000001',project_id:P,ve:'05',titel:'Fenster und Außentüren',owner_id:ICH,server_revision:1,is_archived:false,updated_at:'2026-12-20T10:00:00Z',state:{schema:'tba.office.vergabe.v1',lv:{ve:'05',titel:'Fenster und Außentüren',gewerke:['FE'],bereiche:[]},vergabe:{},angebote:[]}},db=mehr=>projekt({office_vergaben:[LV],...mehr}),ohne=db({office_projekt_angaben:[ORT]});
  const s=await seite(db(),{adresse:'terminplan.html?id='+PLAN,ablage:{'m/1':GUT}}),{page}=s;
  try{
    await page.getByText('Fenster und Außentüren montieren').first().dblclick();const d=page.locator('#taskDialog');await d.waitFor();await d.locator('#taskModell').waitFor();assert.ok(await d.evaluate(e=>[...e.querySelectorAll('.field')].every(f=>f.getBoundingClientRect().right<=e.getBoundingClientRect().right)),'beide Spalten passen in den Dialog, auch mit langen Namen');await d.locator('#taskModell').click();await page.waitForURL(/modell\.html\?projekt=[0-9a-f-]+#vorgang=8$/);await page.locator('.ba-liste [aria-pressed=true]').waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const l=await seite(db(),{adresse:'lv.html?id='+LV.id,ablage:{'m/1':GUT}});
  try{await l.page.locator('[data-act=im-modell]').click();await l.page.waitForURL(/modell\.html\?projekt=[0-9a-f-]+#gewerk=FE$/);await l.page.locator('.bt-stufen [aria-pressed=true]').waitFor();assert.deepEqual(l.fehler,[])}finally{await l.ctx.close()}
  const n=await seite(ohne,{adresse:'lv.html?id='+LV.id});
  try{await n.page.locator('[data-act=x83]').waitFor();assert.equal(await n.page.locator('[data-act=im-modell]').count(),0);assert.deepEqual(n.fehler,[])}finally{await n.ctx.close()}
});

test('Lädt der Bauzeitenplan nicht, steht das da, nicht «Kein Bauzeitenplan»; ein Tippen versucht es noch einmal',async()=>{
  const s=await auf(),{page}=s;
  try{
    await page.evaluate(()=>{(window.__fehlt||=new Set()).add('office_terminplan_instances')});await s.reiter('Bauablauf');await page.locator('[data-mo=ba-nochmal]').waitFor();assert.match(await s.text(),/^Bauablauf Der Bauzeitenplan lädt gerade nicht\. Noch einmal versuchen$/);
    await page.evaluate(()=>window.__fehlt.delete('office_terminplan_instances'));await page.locator('[data-mo=ba-nochmal]').click();await page.locator('[data-ba]').waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Auf dem Telefon: Haus oben, Regler darunter, nichts ragt hinaus',async()=>{
  const s=await auf({viewport:{width:390,height:844}}),{page}=s;
  try{await s.reiter('Bauablauf');await page.locator('[data-ba]').waitFor();await s.tag('2027-05-22');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const r=await page.locator('.ba-spiel').boundingBox();assert.ok(r.width>=44&&r.height>=44);assert.ok(await page.locator('.mo-reiter [aria-current]').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),'der offene Reiter ist zu sehen');await s.foto('bauablauf-telefon');assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}
});
