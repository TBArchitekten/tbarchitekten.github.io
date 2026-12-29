// Chromium: vom Modell in die Mustermappe (29.12.2026): Ein abgelegter Stand gibt seine Grundrisse ans Projekt, die Mustermappe macht daraus je Geschoss und Strategie einen
// Belagsplan im Maßstab; was im Modell umgezogen wird, steht gleich im Plan. Haus und Seite: fixtures/modell-seite.mjs, die Muster fixtures/modell-verbund.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {seite,grund,glatt,GUT,ZWEI,ORT,P,ICH,datei} from './fixtures/modell-seite.mjs';
import * as F from '../fixtures/modell-verbund.mjs';
const LISTE='dddddddd-dddd-4ddd-8ddd-dddddddddddd',VOR='dddddddd-dddd-4ddd-8ddd-ddddddddddde',MAPPE='eeeeeeee-eeee-4eee-8eee-000000000099',eid=n=>'eeeeeeee-eeee-4eee-8eee-'+String(n).padStart(12,'0');
const projekt=(mehr={},mappe={})=>grund([ORT],{office_kosten_instances:[],office_aufbauten:[],office_projektdokumente:[{id:LISTE,project_id:P,art:'entscheidungsliste',owner_id:ICH,meta:{},server_revision:1},{id:VOR,project_id:P,art:'entscheidungsvorlagen',owner_id:ICH,meta:{},server_revision:1}],
  office_projektdokument_zeilen:[...F.BELAEGE.map(z=>({...z,id:eid(z.nr),dokument_id:LISTE,quelle:'hand',server_revision:1,daten:{...z.daten,optionen:z.daten.optionen.map(o=>{const p=[...F.PRODUKTE,...F.BODENPRODUKTE].find(x=>x.id===o.produkt_id);return {...o,muster_produkt:{name:p.name,hersteller:p.hersteller,serie:'',merkmale:[],stand:'2026-12-01T08:00:00Z'}}})}})),{id:MAPPE,nr:1,dokument_id:VOR,quelle:'hand',server_revision:1,daten:{form:'mustermappe',titel:'Mustermappe Bodenbeläge',themenpaket:'Bodenbeläge',punkte:F.BELAEGE.map(z=>eid(z.nr)),status:'Entwurf',strategie_a:'Eiche und Feinsteinzeug',strategie_b:'Terrazzo und Teppich',seiten:[{id:'s1',typ:'deckblatt'},{id:'s2',typ:'uebersicht'}],...mappe}}],
  office_produkt_verwendungen:[],office_produkte:[...F.PRODUKTE,...F.BODENPRODUKTE].map(p=>({typ:'produkt',merkmale:[],fehlend:[],status:'geprueft',bestand:false,archiviert:false,serie:'',beschreibung:'',updated_at:'2026-12-01T08:00:00Z',...p})),office_produkt_dokumente:[],office_modell_grundrisse:[],office_projektdokument_staende:[],...mehr});
const bis=async(f,was)=>{for(let i=0;i<120;i++){if(await f())return;await new Promise(r=>setTimeout(r,60))}assert.fail(was)};
const mappe=async(db,o={})=>{const s=await seite(db,{adresse:'projektdokumente.html?werkzeug=mustermappe&projekt='+P+'&vorlage='+MAPPE,viewport:{width:1500,height:940},...o}),{page}=s;await page.locator('.mm-buehne').waitFor();
  return {...s,plus:async()=>{await page.locator('[data-act=mm-plus]').click();await page.locator('[data-act=mm-seite-neu]',{hasText:'Belagspläne'}).click()},seiten:async()=>(await page.locator('.mm-seitenliste li button').allInnerTexts()).map(glatt),blatt:t=>page.locator('.mm-buehne '+t),geh:async n=>{await page.locator('.mm-seitenliste li button',{hasText:n}).click();await page.locator('.mm-buehne .mm-t-titel',{hasText:n.split(' · ')[0]}).waitFor()}}};
// Ein Stand, wie ihn die Seite «Modell» ablegt: einmal echt gemacht, dann für alle Prüfungen dieselben Zeilen
const ablage=await (async()=>{const s=await seite(projekt()),{page}=s;await s.waehle(GUT);await page.locator('[data-mo=ablegen]').first().click();await bis(async()=>(await s.db('office_modell_grundrisse')).length>=2,'die Grundrisse fehlen');const o={grundrisse:await s.db('office_modell_grundrisse'),dateien:await s.db('minds_work_files'),fehler:s.fehler};await s.ctx.close();return o})();
const mit=(mehr={},m={})=>projekt({office_modell_grundrisse:ablage.grundrisse,minds_work_files:ablage.dateien,...mehr},m);

test('Ein abgelegter Stand gibt je Geschoss seinen Grundriss ans Projekt; beim nächsten Öffnen entsteht er nur, wenn er fehlt',async()=>{
  assert.deepEqual(ablage.fehler,[]);assert.deepEqual(ablage.grundrisse.map(g=>[g.nr,g.name,g.hoehe,g.stand,g.version,g.project_id===P,g.datei_id===ablage.dateien[0].id,g.daten.r.length]),[[0,'Erdgeschoss',0,'2026-12-20','plan-1',true,true,3],[1,'1. Obergeschoss',3,'2026-12-20','plan-1',true,true,2]]);
  for(const [da,soll] of [[[],2],[ablage.grundrisse.map(g=>({...g,version:'plan-0',name:'alt'})),0]]){
    const s=await seite(projekt({office_modell_grundrisse:da,minds_work_files:ablage.dateien}),{ablage:{[ablage.dateien[0].storage_path]:GUT}});
    try{await s.page.locator('.mo-3d').waitFor();await bis(async()=>{const l=await s.db('office_modell_grundrisse');return l.length===2&&l.every(g=>g.version==='plan-1'&&g.name!=='alt')},'nicht nachgezeichnet '+soll);assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}
  }
});

test('Belagspläne in der Mustermappe: je Geschoss und Strategie eine Seite im Maßstab mit Legende; Hinweise bleiben im Büro; Maßstab, Geschoss und Rückgängig',async()=>{
  const s=await mappe(mit()),{page}=s;
  try{
    await s.plus();await s.blatt('.bp').waitFor();assert.deepEqual(await s.seiten(),['1 Deckblatt','2 Erdgeschoss · Strategie A · Belagsplan','3 1. Obergeschoss · Strategie A · Belagsplan','4 Erdgeschoss · Strategie B · Belagsplan','5 1. Obergeschoss · Strategie B · Belagsplan','6 Übersicht']);
    assert.equal(glatt(await s.blatt('.mm-r[data-mmr=kopf]').innerText()),'Erdgeschoss Strategie A · Eiche und Feinsteinzeug M 1:50 · Modell vom 20.12.2026');assert.deepEqual((await s.blatt('.mm-legende>div').allInnerTexts()).map(glatt),['B1 Diele Eiche Diele Eiche, geölt Holzwerk Nord 33,1 m²','B2 Feinsteinzeug Feinsteinzeug, unglasiert Fliesenwerk 31,4 m²']);
    assert.equal(await s.blatt('.bp-raum').count(),3);assert.equal(await s.blatt('.bp-raum').first().evaluate(e=>getComputedStyle(e).fill),'rgb(195, 154, 99)');
    // Zehn Meter sind bei 1:50 zwanzig Zentimeter auf dem Blatt, gemessen an der Breite der Seite.
    const mm=()=>page.evaluate(()=>{const w=document.querySelector('.mm-buehne .bp-wand').getBoundingClientRect(),b=document.querySelector('.mm-buehne .mm-seite').getBoundingClientRect();return Math.round(w.width/b.width*4200)/10});assert.ok(Math.abs(await mm()-200)<.6,String(await mm()));
    assert.match(glatt(await page.locator('.mm-intern').textContent()),/^Nur im Büro sichtbarB2: im Modell 31,4 m², in der Liste 28 m²Im Modell zuordnen$/);await s.foto('belagsplan');
    await page.locator('[data-act=mm-rechts]').click();await page.locator('[data-act=mm-plan][data-k=massstab]').selectOption('100');await s.blatt('.mm-r[data-mmr=kopf]',).getByText('M 1:100').waitFor();assert.ok(Math.abs(await mm()-100)<.6);await page.locator('[data-act=mm-zurueck]').click();await s.blatt('.mm-r[data-mmr=kopf]').getByText('M 1:50').waitFor();
    await s.geh('1. Obergeschoss · Strategie B');assert.match(glatt(await page.locator('.mm-intern').textContent()),/Ohne Belag: Kind 31,9 m²/);assert.doesNotMatch(await page.locator('.mm-druck').textContent(),/Ohne Belag|Im Modell zuordnen/,'nicht auf dem Blatt');
    await page.locator('[data-act=mm-plan][data-k=geschoss]').selectOption('Erdgeschoss');await s.blatt('.mm-t-titel',).getByText('Erdgeschoss').waitFor();assert.deepEqual((await s.blatt('.mm-legende>div').allInnerTexts()).map(t=>glatt(t).slice(0,11)),['B1 Terrazzo']);
    // Um 90° gedreht liegt die Breite des Hauses senkrecht.
    await page.locator('[data-act=mm-plan][data-k=gedreht]').check();await page.waitForFunction(()=>{const r=document.querySelector('.mm-buehne .bp-wand').getBoundingClientRect();return r.height>r.width*1.2});await page.locator('[data-act=mm-plan][data-k=gedreht]').uncheck();await page.waitForFunction(()=>{const r=document.querySelector('.mm-buehne .bp-wand').getBoundingClientRect();return r.width>r.height*1.2});
    // Noch einmal hinzufügen bringt nur, was fehlt.
    await s.plus();await page.waitForFunction(()=>document.querySelectorAll('.mm-seitenliste>li').length===7);await s.plus();await page.locator('[data-meldung]',{hasText:'stehen schon in der Mappe'}).waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Was im Modell umgezogen wird, steht gleich im Plan; der vorgelegte Stand behält seinen',async()=>{
  const s=await mappe(mit({},{seiten:[{id:'s1',typ:'deckblatt'},{id:'p1',typ:'plan',geschoss:'1. Obergeschoss',strategie:'B'}]})),{page}=s;
  try{
    await s.geh('1. Obergeschoss · Strategie B');await s.blatt('.bp').waitFor();assert.equal(await s.blatt('.mm-legende>div').count(),1);assert.match(glatt(await s.blatt('.mm-legende>div').innerText()),/33,1 m²$/);
    page.on('dialog',d=>d.accept());await page.locator('[data-act=vorlegen]').first().click();await page.locator('dialog[open] button[type=submit], .tf-fenster [data-ja]').first().click();await bis(async()=>(await s.db('office_projektdokument_staende')).length===1,'kein Stand');const st=(await s.db('office_projektdokument_staende'))[0];assert.equal(st.inhalt.plaene.p1.legende[0].q,33.1);assert.match(st.html,/class="bp-wand"/);
    // Der Reiter «Modell» speichert und sagt Bescheid; die Mappe holt die Liste neu.
    await page.evaluate(id=>{const z=window.__db.office_projektdokument_zeilen.find(x=>x.id===id);z.daten={...z.daten,muster:{...z.daten.muster,raeume:{B:{mit:['x|1.02 Kind']}}}};z.server_revision++},eid(24));const zwei=await s.ctx.newPage();await zwei.goto(page.url().replace(/projektdokumente\.html.*/,'kostenberechnung-hilfe.html'));await zwei.evaluate(p=>new BroadcastChannel('tba-office-listen').postMessage({projekt:p}),P);
    await s.blatt('.mm-legende>div').getByText('65,0 m²').waitFor();assert.equal((await s.db('office_projektdokument_staende'))[0].inhalt.plaene.p1.legende[0].q,33.1);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ohne Modell sagt die Mappe, woher der Grundriss kommt; die Punkte über dem Ü stehen auf dem Blatt',async()=>{
  const s=await mappe(projekt()),{page}=s;
  try{
    await s.plus();await page.locator('[data-meldung]',{hasText:'Im Projekt liegt noch kein Grundriss'}).waitFor();assert.equal((await s.seiten()).length,2);await s.geh('Übersicht');await page.waitForTimeout(150);
    const k=await s.blatt('.mm-t-titel').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect(),f=e.closest('.mm-r').getBoundingClientRect();return {x:q.left,y:f.top,w:q.width/9,mm:document.querySelector('.mm-buehne .mm-seite').getBoundingClientRect().width/420}}),bild=await page.screenshot({clip:{x:k.x,y:k.y-2.4*k.mm,width:k.w,height:2.3*k.mm}});
    const dunkel=await page.evaluate(async b=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let j=0;j<d.length;j+=4)if(d[j]<170)n++;return n},bild.toString('base64'));assert.ok(dunkel>1,'über dem U fehlen die Punkte');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});
