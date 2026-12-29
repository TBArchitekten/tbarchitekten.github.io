// Chromium: das Modell aus Archicad (26.12.2026): lesen, prüfen, messen, ablegen, vergleichen. Das Haus und die Seite: fixtures/modell-seite.mjs. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {seite,grund,datei,glatt,GUT,SCHLECHT,ZWEI,ORT,P,MODELLDATEI} from './fixtures/modell-seite.mjs';
const I=createRequire(import.meta.url)('../../kosten-import.js');

test('Eine IFC-Datei wählen: Das Office liest sie auf dem Gerät, zeigt das Haus und nennt jeden Fehler; ein Klick zeigt, wo er liegt',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await page.locator('.mo-leer').waitFor();assert.match(glatt(await page.locator('.mo-leer').innerText()),/^Das Haus aus Archicad Prüfen was nach den Modellierregeln/);assert.equal(await page.locator('[data-mo=waehlen]').count(),1);assert.match(await page.locator('.mo-leer a').getAttribute('href'),/anleitung\.html\?id=modell#export-aus-archicad$/);
    await s.waehle(SCHLECHT);assert.equal(glatt(await page.locator('.mo-stand').innerText()),'Haus am Hang gesichert 20.12.2026, 16:20 · 35 Bauteile');assert.deepEqual(await page.locator('.mo-geschosse button').allInnerTexts(),['Ganz','1. OG','EG']);
    assert.deepEqual((await page.locator('.mo-befund>button>span').allInnerTexts()).map(glatt),['1 Bauteil ohne Kostengruppe','1 Bauteil mit unpassender Kostengruppe','1 Code mit verschiedenen Aufbauten','1 Bauteil liegt doppelt','1 Wand endet knapp neben der Decke','1 Bauteil liegt weit neben dem Haus','1 Raumnummer kommt mehrfach vor','1 Aufenthaltsraum hat weniger Fensterfläche als 1/8']);
    assert.equal(glatt(await page.locator('.mo-reiter [aria-current]').innerText()),'Prüfen 8');assert.ok(await s.farbe('rot')<.002,'noch leuchtet nichts');
    const b=s.befund('Bauteil ohne Kostengruppe');await b.locator('[data-mo=befund]').click();assert.equal(await b.locator('[data-mo=befund]').getAttribute('aria-expanded'),'true');assert.ok(await s.bis('rot',x=>x>.03),'die Wand leuchtet rot');await s.foto('modell-befund');assert.match(await b.locator('a').getAttribute('href'),/kostenberechnung-hilfe\.html#ac-zuordnung$/);
    const f=s.befund('Fensterfläche');await f.locator('[data-mo=befund]').click();assert.equal(await b.locator('[data-mo=befund]').getAttribute('aria-expanded'),'false','immer nur einer offen');assert.ok(await s.bis('orange',x=>x>.03));assert.match(glatt(await f.locator('.mo-mehr').innerText()),/^Verlangt nach Art\. 45 Abs\. 2 BayBO\..*1\.02 Kind: 3,\d\d m² Fenster für 31,9 m²/);
    // Die Fundstelle öffnet den Wortlaut als Blatt über der Seite.
    await f.locator('a[data-vorschrift]').click();await page.locator('.vs-blatt h2',{hasText:'Art. 45'}).waitFor();await page.locator('[data-blatt-zu]').click();await f.locator('[data-mo=befund]').click();assert.ok(await s.bis('orange',x=>x<.002),'zugeklappt steht das Haus wieder ganz da');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Bauteil antippen nennt, was es ist: Kostengruppe, Aufbau, Maße; alle Eigenschaften kommen aus der Datei',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(GUT);assert.equal(glatt(await page.locator('.mo-inhalt h2').innerText()),'Nichts gefunden');await page.locator('[data-mo=geschoss]',{hasText:/^EG$/}).click();assert.equal(await page.locator('[data-mo=geschoss][aria-pressed=true]').innerText(),'EG');await page.locator('[data-mo=ganz]').click();await page.waitForTimeout(500);
    const k=await page.locator('.mo-3d').boundingBox();await page.mouse.click(k.x+k.width*.5,k.y+k.height*.66);const e=page.locator('[data-karte]');await e.waitFor();assert.ok(await s.bis('blau',x=>x>.01));const t=glatt(await e.innerText());assert.match(t,/^(Wand|Fenster) .*Kostengruppe 33[14]/);await e.locator('[data-mo=alles]').click();await e.locator('[data-alles] dt',{hasText:/Renovation Status/}).waitFor();
    await page.keyboard.press('Escape');assert.equal(await e.isVisible(),false);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Baurecht, Räume und Bauteile: gemessen, mit ihrem Beleg; der Grundriss zeigt die Räume; beides als Excel zum Mitnehmen',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(SCHLECHT);await s.reiter('Baurecht');assert.deepEqual((await page.locator('.mo-masse li').evaluateAll(l=>l.map(x=>x.children[0].textContent+' '+x.querySelector('b').textContent))),['Oberster Fußboden über dem Gelände 3,27 m','Fensterbrüstung im obersten Geschoss 4,17 m','Geschosse über der Erde 2','Größtes Geschoss 80 m²','Alle Geschosse über der Erde 160 m²','Höhe des Hauses 6,77 m','Wohnungen 1']);
    assert.match(glatt(await page.locator('.mo-klasse').innerText()),/^Gebäudeklasse 1 oder 2 /);assert.match(glatt(await page.locator('.mo-los').innerText()),/sobald der Stand im Projekt liegt\.$/);await page.locator('.mo-masse button').first().click();assert.ok(await s.bis('blau',x=>x>.02));
    await s.reiter('Räume');assert.match(glatt(await page.locator('.mo-summe').innerText()),/^129,5 m² in 5 Räumen$/);await page.locator('.mo-schilder span:not([hidden])',{hasText:'Wohnen'}).waitFor();assert.equal(await page.locator('[data-mo=geschoss][aria-pressed=true]').innerText(),'EG');await s.foto('modell-raeume');
    const [x]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=raum-excel]').click()]);assert.deepEqual(await s.namen(),['Räume 2701 2026-12-28.xlsx']);const zeilen=await I.leseXlsx(new Uint8Array(fs.readFileSync(await x.path())));assert.ok(zeilen.some(z=>z.includes('Wohnen')&&z.includes('33,12')),JSON.stringify(zeilen.slice(5,8)));
    // Ohne Kostenberechnung bleiben die Mengen, und die Seite sagt, was mit ihr hier stünde.
    await s.reiter('Bauteile');await page.locator('.bt-liste').waitFor();assert.match(glatt(await page.locator('[data-bt-kopf]').innerText()),/^35 Bauteile Das Projekt hat noch keine Kostenberechnung\./);assert.match(glatt(await page.locator('.bt').innerText()),/1 Bauteil hat im Modell keine Kostengruppe\. Seine Zuordnung folgt der Tabelle des Büros und ist zu prüfen\./);
    const z=page.locator('.bt-zeile',{hasText:'AW-01'});assert.match(glatt(await z.innerText()),/^331 AW-01 2 Aufbauten 172,0 m²$/);await z.locator('button').first().click();assert.ok(await s.bis('blau',q=>q>.05));
    const [c]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=bt-excel]').click()]);assert.deepEqual((await s.namen()).slice(1),['Bauteile 2701 2026-12-28.xlsx']);const t=await I.leseXlsx(new Uint8Array(fs.readFileSync(await c.path()))),g=I.gruppiere(t,I.erkenneSpalten(t)).gruppen;assert.equal(g.find(y=>y.kg==='351').mengen.flaeche,'80','die Kostenberechnung liest die Liste wieder ein');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Im Projekt ablegen: gepackt als .ifczip, mit den Maßen beim Projekt; beim nächsten Öffnen steht es da, und der neue Stand lässt sich vergleichen',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(GUT);await page.locator('[data-mo=ablegen]').click();await s.melde('Liegt im Projekt.');const [f]=await s.db('minds_work_files');assert.deepEqual([f.name,f.metadata.modell,f.metadata.geschrieben,f.metadata.bauteile,f.metadata.fehler],['Haus am Hang.ifczip',true,'2026-12-20T16:20:00',31,0]);assert.ok(f.size_bytes<GUT.length/3,'gepackt');assert.equal(await page.locator('[data-mo=ablegen]').count(),0);
    const w=await s.angabe('haus_modell');assert.deepEqual([w.id,w.werte.hoehe,w.werte.geschosse,w.raeume.length,w.version],[f.id,3.27,2,5,'modell-1']);assert.match(w.belege.hoehe,/^Fußboden «1\.01 Schlafen»/);
    // Der nächste Stand: eine Wand ist verschoben, ein Fenster breiter, ein Raum heißt anders.
    await s.waehle(ZWEI);assert.equal(await page.locator('[data-mo-stand] option').count(),2);await s.reiter('Stände');await page.locator('[data-mo=vergleiche]').click();await page.locator('.mo-farben').waitFor();assert.match(glatt(await page.locator('.mo-farben').innerText()),/^0 neu \d+ geändert 0 entfallen \d+ gleich$/);assert.match(glatt(await page.locator('.mo-anders').first().innerText()),/Wand IW EG verschoben um 20 cm/);assert.ok(await s.bis('orange',x=>x>.01));await s.foto('modell-vergleich');
    assert.match(glatt(await page.locator('.mo-anders').nth(1).innerText()),/Wohnen heißt jetzt Wohnen und Essen/);const kg=await page.locator('.mo-kg tbody tr').evaluateAll(l=>l.map(r=>[...r.children].map(c=>c.textContent)));assert.ok(kg.some(([k,,,u])=>k==='334'&&/^\+0,8 m²$/.test(u.replace(/\s/g,' '))),JSON.stringify(kg));
    // Ein alter Stand aus der Liste, geöffnet aus dem Projekt
    await page.locator('[data-mo=vergleich-zu]').click();await page.locator('[data-mo-stand]').selectOption(f.id);await page.locator('.mo-stand small',{hasText:'20.12.2026'}).waitFor();await page.locator('.mo-3d').waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('«Ist so gewollt» gilt auch für den nächsten Stand; die Liste für Archicad ist eine BCF-Datei mit den offenen Befunden, Bild und Blick',async()=>{
  const s=await seite(grund()),{page}=s;
  try{
    await s.waehle(SCHLECHT);const b=s.befund('liegt weit neben dem Haus');await b.locator('[data-mo=befund]').click();await b.locator('[data-mo=gewollt]').click();await s.melde('Gemerkt');assert.equal(await page.locator('.mo-gewollt summary').innerText(),'So gewollt (1)');assert.deepEqual(Object.keys(await s.angabe('modell_gewollt')),['verirrt']);
    await s.waehle(SCHLECHT);assert.equal(await page.locator('.mo-gewollt summary').innerText(),'So gewollt (1)','auch in der neu gelesenen Datei');assert.equal(glatt(await page.locator('.mo-reiter [aria-current]').innerText()),'Prüfen 7');
    const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-mo=bcf]').click()]);assert.deepEqual(await s.namen(),['Modellprüfung 2701 2026-12-28.bcf']);const z=fs.readFileSync(await d.path()),namen=[];for(let i=z.indexOf('PK\x01\x02','latin1');i>=0;i=z.indexOf('PK\x01\x02',i+4,'latin1'))namen.push(z.subarray(i+46,i+46+z.readUInt16LE(i+28)).toString());
    assert.equal(namen[0],'bcf.version');for(const e of ['markup.bcf','viewpoint.bcfv','snapshot.png'])assert.equal(namen.filter(n=>n.endsWith('/'+e)).length,7,e);assert.ok(z.includes('1 Bauteil ohne Kostengruppe'));await s.melde('Issue-Organisator');
    await page.locator('.mo-gewollt summary').click();await b.locator('[data-mo=befund]').click();await b.locator('[data-mo=gewollt]').click();await s.melde('Steht wieder in der Liste');assert.deepEqual(await s.angabe('modell_gewollt'),{});assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('«Baurecht» rechnet mit den Maßen des Modells und führt zu ihnen; aus dem Baurecht öffnet das Modell mit dem Maß im Bild',async()=>{
  const db=grund(undefined,{minds_work_files:[MODELLDATEI]}),s=await seite(db,{ablage:{'m/1':GUT}}),{page}=s;let wert;
  try{await page.locator('.mo-3d').waitFor();for(let i=0;i<50&&!wert;i++){wert=await s.angabe('haus_modell');if(!wert)await page.waitForTimeout(100)}assert.equal(wert.id,MODELLDATEI.id,'ein Stand, den noch niemand gemessen hat, wird beim Öffnen gemessen')}finally{await s.ctx.close()}
  const v=await seite(grund([ORT,{project_id:P,schluessel:'haus_modell',wert}],{minds_work_files:[MODELLDATEI]}),{adresse:'vorschriften.html?projekt='+P+'&pruefen=1',ablage:{'m/1':GUT}});
  try{
    const h=v.page.locator('[data-fakt=hoehe]');await h.waitFor();assert.match(glatt(await h.locator('summary').innerText()),/^Oberster Fußboden 3,27 m über dem Gelände Modell «Haus am Hang»/);await v.page.locator('[data-vp-stand]',{hasText:'Die Maße kommen aus dem Modell «Haus am Hang», Stand 20.12.2026.'}).waitFor();await h.locator('summary').click();assert.match(glatt(await h.innerText()),/Gelände rundum im Mittel −0,27 m/);await v.foto('modell-baurecht');
    await h.locator('[data-vp=modell]').click();await v.page.waitForURL(/modell\.html\?projekt=[^&]+&mass=hoehe$/);await v.page.locator('.mo-reiter [aria-current]',{hasText:'Baurecht'}).waitFor();assert.ok(await v.bis('blau',x=>x>.02),'der Raum leuchtet');assert.deepEqual(v.fehler,[]);
  }finally{await v.ctx.close()}
});

test('Telefon: Haus oben, Liste darunter, nichts ragt hinaus; ohne Netz sagt die Seite, woran es liegt; eine andere Datei wird abgewiesen',async()=>{
  const s=await seite(grund(),{viewport:{width:390,height:780}}),{page}=s,breit=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  try{
    await page.locator('.mo-leer').waitFor();assert.ok(await breit()<=0);await page.setInputFiles('[data-mo-datei]',{name:'plan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});await s.melde('Gebraucht wird eine IFC-Datei');await page.setInputFiles('[data-mo-datei]',datei('nichts','leer.ifc'));await s.melde('Das ist keine IFC-Datei.');
    await s.waehle(SCHLECHT);for(const n of ['Baurecht','Räume','Bauteile','Stände','Prüfen']){await s.reiter(n);assert.ok(await breit()<=0,n)}await s.foto('modell-telefon');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  const o=await seite(grund(),{ohneNetz:true});try{await o.page.setInputFiles('[data-mo-datei]',datei(GUT));await o.melde('Ohne Internet geht es nicht.');assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}
});
