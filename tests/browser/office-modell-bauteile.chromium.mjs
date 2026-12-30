// Chromium: «Bauteile» im Modell (29.12.2026): was jedes Bauteil kostet, woher der Preis kommt, was daran entschieden ist, die Varianten am Haus, und die Wege aus der
// Kostenberechnung, der Entscheidungsliste und der Produktbibliothek ins Modell und zurück. Haus und Seite: fixtures/modell-seite.mjs, die Preise fixtures/modell-verbund.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {seite,grund,glatt,GUT,ORT,P,MODELLDATEI} from './fixtures/modell-seite.mjs';
import * as F from '../fixtures/modell-verbund.mjs';
import {haus} from '../fixtures/ifc-haus.mjs';
const require=createRequire(import.meta.url),IFC=require('../../ifc-lesen.js'),K=require('../../modell-kern.js'),I=require('../../kosten-import.js'),h=haus({}),modell=IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc))),MENGEN=K.auswertung(K.umfeld(modell,h.netze));
const DOK='dddddddd-dddd-4ddd-8ddd-dddddddddddd',ICH='11111111-1111-4111-8111-111111111111',eid=n=>'eeeeeeee-eeee-4eee-8eee-'+String(n).padStart(12,'0');
/* Das Projekt mit allem, was am Haus hängt; der Stand liegt schon im Projekt. */
const projekt=(mehr={},kobe={})=>grund([ORT,{project_id:P,schluessel:'haus_modell',wert:{id:MODELLDATEI.id,version:'modell-1',werte:{},belege:{},raeume:[],mengen:[]}}],{minds_work_files:[MODELLDATEI],
  office_kosten_instances:[{...F.kostenberechnung(MENGEN,kobe),project_id:P,project_number:'2701',project_name:'Haus am Hang',owner_id:ICH,server_revision:3,is_archived:false,template_version:'1.1'}],office_aufbauten:F.AUFBAUTEN.map(x=>({...x,project_id:P})),office_projektdokumente:[{id:DOK,project_id:P,art:'entscheidungsliste',owner_id:ICH,meta:{},server_revision:1}],
  office_projektdokument_zeilen:F.ENTSCHEIDUNGEN.map((z,i)=>({...z,id:eid(i+1),dokument_id:DOK,quelle:'hand',server_revision:1})),office_produkt_verwendungen:F.VERWENDUNGEN.map(v=>({...v,projekt_id:P})),office_produkte:F.PRODUKTE.map(p=>({typ:'produkt',merkmale:[],fehlend:[],status:'geprueft',bestand:false,archiviert:false,...p})),office_produkt_dokumente:[],...mehr});
const auf=async(o={},db=projekt())=>{const s=await seite(db,{ablage:{'m/1':GUT},...o});await s.page.locator('.mo-3d').waitFor();return {...s,kopf:async()=>glatt(await s.page.locator('[data-bt-kopf]').innerText()),zeile:t=>s.page.locator('.bt-zeile',{hasText:t}),stufe:t=>s.page.locator('.bt-stufen button',{hasText:t}),oeffne:async t=>{const z=s.page.locator('.bt-zeile',{hasText:t}).first();await z.locator('button').first().click();await z.locator('.bt-mehr').waitFor();return z}}};

test('Das Haus in den Farben seiner Preise: Summe, was davon wie sicher ist, jede Zeile mit Menge und Betrag; ein Tippen zeigt die Bauteile und ihre Positionen',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.reiter('Bauteile');await page.locator('.bt-liste').waitFor();assert.equal(await s.kopf(),'133.925 € netto in 31 Bauteilen');assert.deepEqual((await page.locator('.bt-stufen button').allInnerTexts()).map(glatt),['Angebot 38.715 €','Kennwert 76.287 €','Annahme 18.923 €','ohne Preis 2 Typen']);
    assert.ok(await s.bis('rot',x=>x>.03),'das Dach hat keinen Preis');assert.ok(await s.farbe('gruen')>.004,'die Fenster haben ein Angebot');await s.foto('bauteile-preis');
    assert.deepEqual((await page.locator('.bt-kg').allInnerTexts()).map(glatt),['320 Gründung 21.428 €','330 Wände außen 68.782 €','340 Wände innen 8.078 €','350 Decken 21.957 €','360 Dach 13.680 €']);assert.equal(glatt(await s.zeile('AW-01').innerText()),'331 AW-01 Ziegel, einschalig 165,2 m² 45.266 €');
    // Nur was keinen Preis hat; noch ein Tippen, und das ganze Haus ist wieder da.
    await s.stufe('ohne Preis').click();assert.deepEqual((await page.locator('.bt-zeile').allInnerTexts()).map(glatt),['342 TW-01 Trockenbau 11,5 12,2 m² ohne Preis','363 DB-01 Dachaufbau 80,0 m² ohne Preis']);await s.stufe('ohne Preis').click();assert.equal(await page.locator('.bt-zeile').count(),12);
    const z=await s.oeffne('AW-01');assert.deepEqual((await z.locator('.bt-pos tr').allInnerTexts()).map(glatt),['331 Mauerwerk außen 165,20 m² × 148,00 € · BKI 24.450 €','335 Putz und Dämmung außen 165,20 m² × 92,00 € · Angebot 15.199 €','336 Putz innen an Außenwänden 165,20 m² × 34,00 € · BKI 5.617 €']);assert.ok(await s.bis('rot',x=>x<.002),'nur die Wände stehen noch da');assert.match(glatt(await z.locator('.bt-aufbau').innerText()),/^AW 1 Ziegel, einschalig, 46 cm im Modell 40 cm$/);
    // Was die Kostenberechnung kennt und das Modell nicht zeigt, steht darunter.
    await page.locator('.bt-rest summary').click();assert.deepEqual((await page.locator('.bt-rest li').allInnerTexts()).map(glatt),['359 Geländer der Treppe 2.520 €','391 Kran, Container, Bauzaun 18.500 €']);
    // Die Position öffnet in der Kostenberechnung.
    await z.locator('[data-mo=bt-position]').nth(1).click();await page.waitForURL(/kostenberechnung\.html\?id=cccccccc-cccc-4ccc-8ccc-cccccccccccc#tab=positionen/);await page.locator('.inspektor',{hasText:'Putz und Dämmung außen'}).waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Eine Variante am Haus ansehen: Die Fassade nimmt ihr Material an, Zeile und Summe den Unterschied; geändert wird nichts',async()=>{
  const s=await auf(),{page}=s;
  try{
    await s.reiter('Bauteile');const z=await s.oeffne('AW-01'),w=z.locator('.bt-wahl');assert.match(glatt(await w.locator('h4').innerText()),/^Fassade beim Bauherrn, bis 22\.01\.2027$/);assert.deepEqual((await w.locator('li').allInnerTexts()).map(glatt),['Kalkputz Kalkputz, Kellenstrich, Putzhaus wie gerechnet','Lärchenschalung Lärchenschalung, stehend, Sägewerk am Tobel +20.155 € empfohlen','Klinker Klinker, wassergestrichen, Ziegelei Wald +29.076 €']);
    const vor=[JSON.stringify(await s.db('office_kosten_instances')),JSON.stringify(await s.db('office_projektdokument_zeilen'))];await w.locator('button',{hasText:'Lärchen'}).last().click();
    assert.equal(await page.locator('.bt-fragen [aria-pressed=true]').innerText(),'Material');assert.ok(await s.bis('orange',x=>x>.05),'die Fassade ist aus Holz');assert.equal(await s.kopf(),'154.080 € netto in 31 Bauteilen +20.155 € mit dieser Variante Wie gerechnet');assert.match(glatt(await s.zeile('AW-01').innerText()),/^331 AW-01 Ziegel, einschalig 165,2 m² 65\.421 €/);assert.equal(glatt(await page.locator('.bt-kg').nth(1).innerText()),'330 Wände außen 88.937 €');await s.foto('bauteile-variante');
    // Zwei Entscheidungen zugleich; der Boden liegt auf der Platte und auf der Decke.
    const b=await s.oeffne('FB-01');await b.locator('.bt-wahl li button',{hasText:'Terrazzo'}).click();assert.equal(await s.kopf(),'162.007 € netto in 31 Bauteilen +28.082 € mit diesen Varianten Wie gerechnet');
    await page.locator('[data-mo=bt-zurueck]').click();assert.equal(await s.kopf(),'133.925 € netto in 31 Bauteilen');assert.deepEqual([JSON.stringify(await s.db('office_kosten_instances')),JSON.stringify(await s.db('office_projektdokument_zeilen'))],vor);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Entscheidung und Material als Farbe; Suchen, ein Geschoss und das Bild führen zur selben Zeile; Excel nimmt mit, was dasteht',async()=>{
  const s=await auf(),{page}=s;
  try{
    // Außerhalb des Reiters nennt die Karte alles, was am Bauteil hängt.
    const k=await page.locator('.mo-3d').boundingBox(),tippe=()=>page.mouse.click(k.x+k.width*.5,k.y+k.height*.66);await page.waitForFunction(()=>document.querySelector('.mo-reiter'));await page.waitForTimeout(400);await tippe();const e=page.locator('[data-karte]');await e.waitFor();await e.locator('dt',{hasText:'Kosten'}).nth(1).waitFor();const t=glatt(await e.innerText());assert.match(t,/Kosten rund 6\.000 € Kennwert Entscheidung Fassade beim Bauherrn, bis 22\.01\.2027/);await page.keyboard.press('Escape');
    await s.reiter('Bauteile');await page.locator('[data-mo=bt-frage]',{hasText:'Entscheidung'}).click();assert.deepEqual((await page.locator('.bt-stufen button').allInnerTexts()).map(glatt),['entschieden 1','beim Bauherrn 1','noch offen 2']);assert.ok(await s.bis('orange',x=>x>.03),'das Dach ist noch offen');await s.foto('bauteile-entscheidung');
    await page.locator('[data-mo=bt-frage]',{hasText:'Material'}).click();assert.deepEqual((await page.locator('.bt-stufen button').allInnerTexts()).map(glatt),['Holzwerk Nord · Diele Eiche, geölt 130,0 m²','Fensterbau Muster · Holz-Aluminium-Fenster 24,0 m²']);
    await tippe();await page.locator('.bt-zeile',{hasText:'AW-01'}).locator('.bt-mehr').waitFor();assert.equal(await e.locator('dt',{hasText:'Bauteiltyp'}).count(),0,'neben der Liste bleibt die Karte kurz');await page.keyboard.press('Escape');
    await page.locator('[data-bt-suche]').fill('aw eg');await page.waitForFunction(()=>document.querySelectorAll('.bt-zeile').length===1);assert.equal(await s.kopf(),'22.644 € netto in 4 Bauteilen');assert.equal(await page.locator('[data-bt-suche]').evaluate(x=>x===document.activeElement),true,'der Cursor bleibt');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=bt-excel]').click()]),x=await I.leseXlsx(new Uint8Array(fs.readFileSync(await d.path()))),kopf=x.find(q=>q[0]==='KG'),l=x.filter(q=>q[0]==='331');assert.deepEqual(kopf.slice(8),['Fläche m²','Länge m','Volumen m³','Betrag netto €','Preis','Entscheidung','Produkt']);assert.equal(l.length,4);assert.equal(Math.round(l.reduce((a,q)=>a+Number(q[11]),0)),22644);assert.equal(l[0][13],'Fassade (beim Bauherrn, bis 22.01.2027)');
    await page.locator('[data-bt-suche]').fill('');await page.waitForFunction(()=>document.querySelectorAll('.bt-zeile').length===12);await page.locator('[data-mo=geschoss]',{hasText:/^EG$/}).click();const eg=await s.kopf();assert.match(eg,/^\d+\.\d{3} € netto in 15 Bauteilen$/,eg);await page.locator('[data-mo=geschoss]',{hasText:'Ganz'}).click();assert.equal(await s.kopf(),'133.925 € netto in 31 Bauteilen');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Produkt mit Foto und ohne Farbe leiht sich die Farbe seines Fotos; eine Variante ohne Produkt zeigt, wo sie gilt',async()=>{
  const ROT='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',db=projekt({office_produkte:F.PRODUKTE.map(p=>({...p,...(p.id===F.pr(5)?{farbe:null}:{})})),office_produkt_dokumente:[{id:'b0',produkt_id:F.pr(5),art:'bild',storage_path:'p/alt.png',created_at:'2026-11-01T08:00:00Z'},{id:'b1',produkt_id:F.pr(5),art:'bild',storage_path:'p/5.png',created_at:'2026-12-01T08:00:00Z'}]});
  const s=await seite(db,{ablage:{'m/1':GUT}}),{page}=s;
  try{
    // Das ältere Foto ist blau: Es zählt das der Karte in der Bibliothek, ohne Wahl das neueste.
    await page.evaluate(u=>{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');x.fillStyle='#1030ff';x.fillRect(0,0,8,8);window.__bilder={'p/alt.png':c.toDataURL('image/png'),'p/5.png':u}},ROT);await page.locator('.mo-3d').waitFor();await s.reiter('Bauteile');await page.locator('[data-mo=bt-frage]',{hasText:'Material'}).click();const punkt=page.locator('.bt-stufen button',{hasText:'Holz-Aluminium-Fenster'}).locator('.bt-farbe');await page.waitForFunction(()=>[...document.querySelectorAll('.bt-stufen button')].some(b=>/Aluminium/.test(b.textContent)&&/rgb/.test(b.querySelector('i').style.background)));
    const [r,g,b]=(await punkt.evaluate(e=>getComputedStyle(e).backgroundColor)).match(/\d+/g).map(Number);assert.ok(r>150&&r>g+60&&r>b+60,[r,g,b].join());assert.ok(await s.bis('rot',x=>x>.004),'die Fenster tragen sie');
    // Ein freigestelltes Foto: Der durchsichtige Grund zählt nicht mit, ein ganz durchsichtiges hat keine Farbe.
    const frei=await page.evaluate(async()=>{const mal=f=>{const c=document.createElement('canvas');c.width=c.height=60;const x=c.getContext('2d');if(f){x.fillStyle=f;x.fillRect(22,22,16,16)}return c.toDataURL('image/png')};return [await TBA_BILDFARBE(mal('#c89a63')),await TBA_BILDFARBE(mal('')),await TBA_BILDFARBE('')]});
    assert.deepEqual(frei.slice(1),['','']);const nah=[0xc8,0x9a,0x63].every((v,i)=>Math.abs(parseInt(frei[0].slice(1+i*2,3+i*2),16)-v)<12);assert.ok(nah,frei[0]);
    const z=page.locator('.bt-zeile',{hasText:'Fenster'}).first();await z.locator('button').first().click();await z.locator('.bt-foto[data-foto$="5"]').first().waitFor();await page.waitForFunction(()=>/url/.test(document.querySelector('.bt-zeile .bt-foto[data-foto$="5"]')?.style.backgroundImage||''));
    await z.locator('.bt-wahl li button',{hasText:'Holz'}).first().click();assert.ok(await s.bis('blau',x=>x>.004),'Holz hat kein Produkt: Die Fenster leuchten blau');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Was zwischen Modell und Kostenberechnung nicht passt, steht über der Liste',async()=>{
  const s=await auf({},projekt({},{faktor:.9,ohne:['ac:IW-01:341','ac:IW-01:345','ac:DA-01:361']})),{page}=s;
  try{await s.reiter('Bauteile');await page.locator('.bt-liste').waitFor();assert.deepEqual((await page.locator('.bt-hinweise li').allInnerTexts()).map(glatt),['2 Bauteiltypen stehen nicht in der Kostenberechnung','11 Mengen sind im Modell anders als in der Kostenberechnung']);const z=await s.oeffne('IW-01');assert.match(glatt(await z.innerText()),/Steht noch nicht in der Kostenberechnung\./);assert.match(glatt(await (await s.oeffne('BP-01')).innerText()),/72,00 m² × 172,00 € · BKI Im Modell 80,00 m²/);assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}
});

test('«Im Modell zeigen» in der Kostenberechnung, der Entscheidungsliste und beim Produkt: Das Modell zeigt nur diese Bauteile, und sagt, wenn es keine gibt',async()=>{
  const s=await seite(projekt(),{adresse:'kostenberechnung.html?id='+F.KOBE+'#tab=positionen&position='+encodeURIComponent('ac:ohne-334:334'),ablage:{'m/1':GUT}}),{page}=s,modell=async re=>{await page.waitForURL(re);await page.locator('.bt-ziel').waitFor()},kopf=async()=>glatt(await page.locator('[data-bt-kopf]').innerText());
  try{
    // Kostenberechnung: Der Link nennt die Position, ihre Details sind offen.
    await page.locator('.inspektor [data-act=im-modell]').click();await modell(/modell\.html\?projekt=[^#]+#position=ac%3Aohne-334%3A334$/);assert.equal(await kopf(),'KG 334 Fenster und Türen außen Alle Bauteile 23.516 € netto in 10 Bauteilen');assert.equal(await page.locator('.bt-zeile').count(),2);assert.ok(await s.bis('gruen',x=>x>.01));await page.locator('[data-mo=bt-alle]').click();assert.equal(await page.locator('.bt-zeile').count(),12);
    // Entscheidungsliste
    await page.goto(new URL('projektdokumente.html?projekt='+P+'&liste=entscheidungsliste&zeile='+eid(2),page.url()).href);await page.locator('[data-act=im-modell]').click();await modell(/#entscheidung=/);assert.match(await kopf(),/^Bodenbelag Alle Bauteile 16\.505 € netto in 4 Bauteilen$/);
    // Produkt
    await page.goto(new URL('produktbibliothek.html?projekt='+P+'&id='+F.pr(5),page.url()).href);await page.locator('[data-im-modell]:not([hidden])').click();await modell(/#produkt=/);assert.match(await kopf(),/^Holz-Aluminium-Fenster Alle Bauteile/);
    // Eine Position ohne Bauteil sagt es, und das Modell bleibt benutzbar.
    await page.goto(new URL('modell.html?projekt='+P+'&x=1#position=h2',page.url()).href);await page.locator('.bt-ziel').waitFor();assert.equal(await kopf(),'KG 391 Kran, Container, Bauzaun Alle Bauteile Diese Position hat im Modell kein Bauteil.');await page.locator('[data-mo=bt-alle]').click();assert.equal(await page.locator('.bt-zeile').count(),12);
    // Ein offenes Modell geht selbst hin, ohne neu zu laden.
    await page.evaluate(()=>{window.__da=1;window.TBA_OFFICE_TOOL.ziel({typ:'IW 1'})});await page.locator('.bt-ziel',{hasText:'IW 1'}).waitFor();assert.equal(await page.locator('.bt-zeile').count(),1);assert.equal(await page.evaluate(()=>window.__da),1);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Ohne Modell im Projekt gibt es den Weg nicht.
  const o=await seite(projekt({office_projekt_angaben:[ORT]}),{adresse:'kostenberechnung.html?id='+F.KOBE+'#tab=positionen&position='+encodeURIComponent('ac:ohne-334:334')});try{await o.page.locator('.inspektor [data-act=bauteile], .inspektor [data-key$="menge"]').first().waitFor();await o.page.waitForTimeout(300);assert.equal(await o.page.locator('[data-act=im-modell]').count(),0);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});

test('Im Projekt sind Kostenberechnung und Modell zwei Reiter: hin und zurück zur selben Stelle, ohne dass einer neu lädt',async()=>{
  const s=await seite(projekt({isabella_projects:[{id:P,client_key:P,name:'Haus am Hang',number:'2701',archived:false}],isabella_people:[{id:ICH,name:'Anna Beispiel'}],minds_work_buckets:[],isabella_tasks:[],minds_work_task_assignees:[],office_project_abschnitte:['kosten','modell'].map(abschnitt=>({project_id:P,abschnitt}))}),{adresse:'app/index.html#section=work&project='+P,ablage:{'m/1':GUT}}),{page}=s,rahmen=k=>page.frameLocator('#workToolHost [data-work-tool-pane="'+k+'"] iframe'),kb=rahmen('kosten'),mo=rahmen('modell'),fenster=k=>page.locator('#workToolHost [data-work-tool-pane="'+k+'"] iframe').elementHandle().then(e=>e.contentFrame()),offen=k=>page.locator('#workToolHost [data-work-tool-pane="'+k+'"]:not([hidden])').waitFor();
  try{
    await page.waitForFunction(()=>window.MINDS_WORK?.open);await page.evaluate(p=>window.MINDS_WORK.open(p,'kosten'),P);await kb.getByText('gespeichert · Revision 3').waitFor({timeout:20000});
    await (await fenster('kosten')).evaluate(()=>{window.__da=1;window.TBA_OFFICE_TOOL.ziel({position:'ac:AW-01:335'})});await kb.locator('.inspektor [data-act=im-modell]').click();await offen('modell');await mo.locator('.bt-ziel',{hasText:'KG 335'}).waitFor({timeout:20000});assert.equal(await mo.locator('.bt-zeile').count(),1);await (await fenster('modell')).evaluate(()=>{window.__da=1});
    // Zurück zu einer anderen Position desselben Bauteils: Die Kostenberechnung ist noch da, wo sie war.
    await mo.locator('[data-mo=bt-position]',{hasText:'Putz innen'}).click();await offen('kosten');await kb.locator('.inspektor',{hasText:'Putz innen an Außenwänden'}).waitFor();assert.equal(await (await fenster('kosten')).evaluate(()=>window.__da),1,'nicht neu geladen');
    // Und wieder hin: Das Modell ist noch offen und zeigt die neue Stelle.
    await (await fenster('kosten')).evaluate(()=>window.TBA_OFFICE_TOOL.ziel({position:'ac:DE-01:351'}));await kb.locator('.inspektor [data-act=im-modell]').click();await offen('modell');await mo.locator('.bt-ziel',{hasText:'KG 351'}).waitFor();assert.equal(await (await fenster('modell')).evaluate(()=>window.__da),1);assert.match(glatt(await mo.locator('.bt-zeile').innerText()),/^351 DE-01/);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Am Telefon: Haus oben, Zeile und Varianten darunter, nichts ragt hinaus',async()=>{
  const s=await auf({viewport:{width:390,height:844}}),{page}=s,breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  try{
    await s.reiter('Bauteile');await page.locator('.bt-liste').waitFor();assert.ok(await breit()<=0);const z=await s.oeffne('AW-01');assert.ok(await breit()<=0);await page.waitForTimeout(500);const oben=await z.evaluate(e=>e.getBoundingClientRect().top),leiste=await page.locator('.mo-reiter').evaluate(e=>e.getBoundingClientRect().bottom);assert.ok(oben>=leiste-2&&oben<leiste+60,'die Zeile steht unter den Reitern: '+oben+' '+leiste);
    await z.locator('.bt-wahl li button',{hasText:'Klinker'}).click();assert.ok(await s.bis('rot',x=>x>.03),'Klinker');assert.ok(await breit()<=0);await s.foto('bauteile-telefon');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});
