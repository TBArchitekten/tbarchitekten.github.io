// Chromium: «Räume» im Modell mit den Belägen der Entscheidungsliste (29.12.2026): je Strategie der Grundriss in den Farben der Beläge, die Flächen gegen die Liste, einen
// Raum umziehen, Zonen und Flächen zurück in die Liste, und der Weg aus der Liste. Haus und Seite: fixtures/modell-seite.mjs, die Muster fixtures/modell-verbund.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {seite,grund,glatt,GUT,ORT,P,MODELLDATEI,ICH} from './fixtures/modell-seite.mjs';
import * as F from '../fixtures/modell-verbund.mjs';
const I=createRequire(import.meta.url)('../../kosten-import.js'),EICHE=[0xc3,0x9a,0x63],DOK='dddddddd-dddd-4ddd-8ddd-dddddddddddd',eid=n=>'eeeeeeee-eeee-4eee-8eee-'+String(n).padStart(12,'0');
const projekt=(mehr={},muster=F.BELAEGE)=>grund([ORT,{project_id:P,schluessel:'haus_modell',wert:{id:MODELLDATEI.id,version:'modell-1',werte:{},belege:{},raeume:[],mengen:[]}}],{minds_work_files:[MODELLDATEI],office_kosten_instances:[],office_aufbauten:[],office_projektdokumente:[{id:DOK,project_id:P,art:'entscheidungsliste',owner_id:ICH,meta:{},server_revision:1}],
  office_projektdokument_zeilen:muster.map(z=>({...z,id:eid(z.nr),dokument_id:DOK,quelle:'hand',server_revision:1})),office_produkt_verwendungen:[],office_produkte:[...F.PRODUKTE,...F.BODENPRODUKTE].map(p=>({typ:'produkt',merkmale:[],fehlend:[],status:'geprueft',bestand:false,archiviert:false,...p})),office_produkt_dokumente:[],...mehr});
const auf=async(o={},db=projekt())=>{const s=await seite(db,{ablage:{'m/1':GUT},...o}),{page}=s;await page.locator('.mo-3d').waitFor();return {...s,zeilen:async()=>(await page.locator('.ra-belaege li').allInnerTexts()).map(glatt),raum:n=>page.locator('.mo-tafel tr',{hasText:n}).locator('select'),belaege:async n=>{await s.reiter('Räume');await page.locator('.ra-fragen button',{hasText:n}).click();await page.locator('.ra-belaege').waitFor()},
  liste:async nr=>(await s.db('office_projektdokument_zeilen')).find(z=>z.nr===nr),schild:t=>page.locator('.mo-schilder span:not([hidden])',{hasText:t})}};

test('Der Grundriss in den Farben der Beläge, je Strategie: Flächen, Kosten und was die Liste anders sagt; ein Tippen zeigt nur die Räume eines Belags',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.reiter('Räume');assert.match(glatt(await page.locator('.mo-summe').innerText()),/^129,5 m² in 5 Räumen$/,'zuerst wie immer die Nutzung');await page.locator('.ra-fragen').waitFor();assert.deepEqual(await page.locator('.ra-fragen button').allInnerTexts(),['Nutzung','Beläge A','Beläge B']);
    await s.belaege('Beläge A');assert.deepEqual(await s.zeilen(),['B1 Diele Eiche 98,1 m² 11.800 bis 14.700 €','B2 Feinsteinzeug 31,4 m² 2.800 bis 4.400 € · in der Liste 28 m²']);assert.equal(glatt(await page.locator('.mo-summe').innerText()),'129,5 m² Beläge, 14.600 bis 19.100 €');assert.equal(glatt(await page.locator('.ra-andere').innerText()),'Beläge B: 13.300 bis 18.000 €');
    await s.schild('Wohnen').waitFor();assert.equal(glatt(await s.schild('Wohnen').innerText()),'Wohnen B1 · 33,1 m²');assert.ok(await s.bis(EICHE,x=>x>.05),'die Eiche liegt im Plan');await s.foto('raeume-belaege-a');
    // Nur die Räume eines Belags, mit seinem Produkt und seiner Nummer in der Liste
    await page.locator('[data-mo=ra-nur]',{hasText:'Feinsteinzeug'}).click();assert.deepEqual((await page.locator('.mo-tafel th[scope=row]').allInnerTexts()).map(glatt),['0.02 Küche','0.03 Flur']);assert.match((await s.zeilen())[1],/Feinsteinzeug, unglasiert, Fliesenwerk Nr\. 23 in der Liste$/);assert.ok(await s.bis(EICHE,x=>x<.002),'der Rest tritt zurück');await page.locator('[data-mo=ra-nur]',{hasText:'Feinsteinzeug'}).click();
    await page.locator('.ra-fragen button',{hasText:'Beläge B'}).click();assert.deepEqual(await s.zeilen(),['B1 Terrazzo 64,5 m² 11.600 bis 15.500 €','B3 Teppich 33,1 m² 1.700 bis 2.500 €','ohne Belag 31,9 m² 1 Raum']);await page.locator('[data-mo=ra-nur]',{hasText:'ohne Belag'}).click();assert.deepEqual((await page.locator('.mo-tafel th[scope=row]').allInnerTexts()).map(glatt),['1.02 Kind']);
    await page.locator('.ra-fragen button',{hasText:'Nutzung'}).click();assert.match(glatt(await page.locator('.mo-summe').innerText()),/^129,5 m² in 5 Räumen$/);assert.equal(await page.locator('[data-ra-belag]').count(),0);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Einen Raum umziehen speichert nur diese Wahl; Zonen und Flächen gehen nach einer Frage in die Liste, in ihren Worten',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.belaege('Beläge B');await s.raum('Kind').focus();await s.raum('Kind').selectOption({label:'B3 Teppich'});await s.melde('Gespeichert, für das ganze Team.');assert.deepEqual(await s.zeilen(),['B1 Terrazzo 64,5 m² 11.600 bis 15.500 €','B3 Teppich 65,0 m² 3.300 bis 4.900 € · in der Liste 33 m²']);
    const z=await s.liste(24);assert.equal(z.server_revision,2);assert.equal(z.daten.muster.zonen,'Schlafen 33 m²','der Text bleibt, bis jemand ihn übernimmt');assert.match(z.daten.muster.raeume.B.mit[0],/^[0-9a-z]+\|1\.02 Kind$/);assert.equal(z.daten.optionen.length,1);for(const nr of [21,22,23])assert.equal((await s.liste(nr)).server_revision,1);
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.raBelag?1:0),1,'die Wahl behält den Cursor');
    // Strategie A ist davon nicht berührt.
    await page.locator('.ra-fragen button',{hasText:'Beläge A'}).click();assert.equal((await s.zeilen())[0],'B1 Diele Eiche 98,1 m² 11.800 bis 14.700 €');
    await page.locator('[data-mo=ra-liste]').click();const d=page.locator('.tf-fenster');await d.waitFor();assert.deepEqual((await d.locator('.tf-text p').allInnerTexts()).map(glatt),['B2 Feinsteinzeug bisher: Küche 12 · Flur 16 m², 28 m² (V01) neu: Küche 15 · Flur 16 m², 31 m² (Modell 20.12.2026)','B3 Teppich bisher: Schlafen 33 m², 33 m² neu: Schlafen 33 · Kind 32 m², 65 m² (Modell 20.12.2026)']);await s.foto('raeume-in-die-liste');
    await d.locator('[data-nein]').click();await d.waitFor({state:'detached'});assert.equal((await s.liste(23)).server_revision,1,'erst nach dem Ja');await page.locator('[data-mo=ra-liste]').click();await d.locator('[data-ja]').click();await s.melde('Steht in der Entscheidungsliste.');
    assert.deepEqual([(await s.liste(23)).daten.muster.zonen,(await s.liste(23)).daten.muster.flaeche,(await s.liste(24)).daten.muster.zonen],['Küche 15 · Flur 16 m²','31 m² (Modell 20.12.2026)','Schlafen 33 · Kind 32 m²']);assert.equal((await s.liste(21)).server_revision,1);assert.equal(await page.locator('[data-mo=ra-liste]').count(),0,'Liste und Modell sagen dasselbe');assert.equal(await page.locator('.ra-belaege .achtung').count(),0);
    // Beide Strategien im Excel
    const [x]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=raum-excel]').click()]),b=await I.leseXlsx(new Uint8Array(fs.readFileSync(await x.path())));assert.deepEqual(b.find(q=>q[0]==='Geschoss').slice(7),['Belag A','Belag B']);assert.deepEqual(b.find(q=>q[2]==='Kind').slice(7),['B1 Diele Eiche','B3 Teppich']);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ändert jemand die Zeile inzwischen, bleibt seine Fassung; ohne Rechte zeigt die Seite, ändert aber nichts',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.belaege('Beläge B');await page.evaluate(()=>{const z=window.__db.office_projektdokument_zeilen.find(x=>x.nr===24);z.daten.muster.hinweise='Muster kommt im Januar';z.daten.status='vorgelegt';z.server_revision=7});
    await s.raum('Kind').selectOption({label:'B3 Teppich'});await s.melde('Gespeichert, für das ganze Team.');const z=await s.liste(24);assert.deepEqual([z.daten.muster.hinweise,z.daten.status,z.server_revision,Object.keys(z.daten.muster.raeume)],['Muster kommt im Januar','vorgelegt',8,['B']]);assert.deepEqual(s.fehler,[]);
    // Zwei Räume gleich nacheinander: beide sind gespeichert, keiner wartet auf den anderen.
    await s.raum('Wohnen').selectOption({label:'B3 Teppich'});await s.raum('Flur').selectOption({label:'B3 Teppich'});for(let i=0;i<60&&(await s.liste(24)).daten.muster.raeume.B.mit.length<3;i++)await page.waitForTimeout(50);assert.deepEqual((await s.liste(24)).daten.muster.raeume.B.mit.map(x=>x.split('|')[1]),['1.02 Kind','0.01 Wohnen','0.03 Flur']);assert.match((await s.zeilen())[1],/^B3 Teppich 114,4 m²/);
    // Ohne Netz bleibt alles, wie es gespeichert ist.
    await page.evaluate(()=>{window.__fehlt.add('office_projektdokument_zeilen')});await s.raum('Küche').selectOption({label:'B3 Teppich'});await s.melde('Nicht gespeichert.');assert.equal(await s.raum('Küche').evaluate(x=>x.selectedOptions[0].textContent),'B1 Terrazzo');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const g=await auf({},projekt({office_project_members:[],office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}]}));
  try{await g.belaege('Beläge A');assert.equal(await g.page.locator('[data-ra-belag]').count(),0);assert.equal(await g.page.locator('[data-mo=ra-liste]').count(),0);assert.match(glatt(await g.page.locator('.mo-tafel tr',{hasText:'Küche'}).innerText()),/B2 Feinsteinzeug$/);assert.deepEqual(g.fehler,[])}finally{await g.ctx.close()}
});

test('«Im Modell zeigen» führt bei einem Bodenbelag in die Räume, mit dem Geschoss, in dem er liegt; am Telefon passt alles',async()=>{
  const s=await auf({adresse:'modell.html?projekt='+P+'#entscheidung='+eid(24)}),{page}=s;
  try{
    await page.locator('.ra-belaege').waitFor();assert.equal(await page.locator('.mo-reiter [aria-current]').innerText(),'Räume');assert.equal(await page.locator('.ra-fragen [aria-pressed=true]').innerText(),'Beläge B');assert.deepEqual((await page.locator('.mo-tafel th[scope=row]').allInnerTexts()).map(glatt),['1.01 Schlafen']);assert.equal(await page.locator('[data-mo=geschoss][aria-pressed=true]').innerText(),'1. OG');
    await page.locator('[data-mo=bt-entscheidung]').click();await page.waitForURL(/projektdokumente\.html/);assert.match(page.url(),new RegExp(eid(24)));assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const t=await auf({viewport:{width:390,height:844}});
  try{for(const n of ['Beläge A','Beläge B']){await t.belaege(n);assert.ok(await t.page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,n)}await t.page.locator('.ra-belaege').scrollIntoViewIfNeeded();await t.foto('raeume-telefon');assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}
});
