// Chromium: Vorschriften, die Ansichten «Prüfen» und «Zahlen» (25.12.2026). Erfundene Projekte und Häuser; der Wortlaut ist ein Auszug des amtlichen,
// gemeinfrei: die Absätze, auf denen die Zahlen ruhen (fixtures/vorschriften-zahlen.json). Supabase im Speicher nachgebaut, kein Netz, keine Produktion.
// FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',P2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',P3='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const TEXTE=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-zahlen.json',import.meta.url),'utf8'));
const MASSE={name:'Machbarkeit Hof am See',land:'NW',plan:'ja',gebiet:'WA',gross:false,haeuser:[{name:'Haus A',klasse:3,hoehe:6.15,geschosse:3,wohnungen:4,groesste:192,summe:766,geschoss:300,bauhoehe:11.1,frei:true},{name:'Haus B',klasse:4,hoehe:8.93,geschosse:4,wohnungen:6,groesste:155,summe:920,geschoss:266,bauhoehe:13.38,frei:true}]};
const grund={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'},{id:P2,number:'2702',name:'Hof am See',status:'aktiv'},{id:P3,number:'2703',name:'Werkhalle',status:'aktiv'}],
  office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{land:'BY'}},{project_id:P2,schluessel:'ort',wert:{land:'NW'}},{project_id:P3,schluessel:'ort',wert:{land:'SL'}}],office_projektdokumente:[],office_projektdokument_zeilen:[],
  office_machbarkeiten:[{id:'m2',project_id:P2,archiviert:false,updated_at:'2026-12-20T10:00:00Z',titel:'Machbarkeit Hof am See',state:{ort:{land:'NW'},belege:[],masse:MASSE}}],
  office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z',fehler:null})),
  office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null})))};
async function seite(adresse,{db=grund,viewport={width:1280,height:900}}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.install({time:new Date('2026-12-28T09:00:00+01:00')});await page.clock.resume();
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(([d])=>{window.__db0=d;window.__fehlt0=[];window.__fakeRpc={office_vorschriften_suchen:async()=>({data:[],error:null})}},[db]);
  await page.goto(`http://localhost:${server.address().port}/vorschriften.html${adresse}`);await page.locator('.vs-inhalt h2,.pb-banner').first().waitFor({state:'attached'});
  const erg=id=>page.locator('[data-erg="'+id+'"]');
  return {ctx,page,fehler,erg,wert:id=>erg(id).locator('.vs-ist>b').innerText(),titel:()=>page.locator('.vs-folgt h2').innerText(),ueber:h=>page.locator('.vs-folgt h2',{hasText:h}).waitFor(),foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:true}):null,breit:()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),db:t=>page.evaluate(t=>window.__db[t],t),adresse:()=>new URL(page.url()).searchParams.get('pruefen')};
}

// Was die Seite in einem Projekt zeigt, prüft office-baurecht-projekt.chromium.mjs; hier geht es um das Formular ohne Projekt und zum Durchspielen.
test('Prüfen: aus wenigen Angaben folgt, was gilt; die Tabulatortaste führt durchs Formular, eine Stelle öffnet ihren Wortlaut, ein anderes Land urteilt anders',async()=>{
  const s=await seite('?land=BY'),{page,erg,wert,titel,ueber}=s;
  try{
    await page.locator('.vs-wege [data-pruefen]').click();await ueber('Am Haus prüfen');assert.equal(await page.locator('.vs-wege [aria-current]').innerText(),'Prüfen');assert.equal(await page.locator('.vs-verz').isVisible(),false);assert.equal(await page.locator('.vs-ende').count(),0);await s.foto('pruefen-leer');
    // Ohne Höhe wird nichts behauptet. Mit ihr steht da, was noch fehlt.
    assert.equal(await page.locator('.vs-erg').count(),0);await page.locator('[data-haus=hoehe]').focus();await page.keyboard.type('9,8');await ueber('Gebäudeklasse 4 oder 5');assert.match(await erg('klasse').innerText(),/offen/);assert.equal(s.adresse(),'hoehe:9.8');
    await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.haus),'geschosse');await page.keyboard.type('4');await page.keyboard.press('Tab');await page.keyboard.type('8');await page.keyboard.press('Tab');await page.keyboard.type('140');await ueber(/^Gebäudeklasse 4$/);assert.equal(await page.locator('[data-haus=wohnungen]').inputValue(),'8');
    assert.equal(await wert('verfahren'),'offen');await page.locator('[data-haus=plan]').selectOption('ja');assert.equal(await wert('verfahren'),'Genehmigungsfreistellung möglich');assert.equal(await page.locator('.vs-fazit').innerText(),'Kein Sonderbau. Genehmigungsfreistellung möglich. Zweiter Rettungsweg: Drehleiter oder zweite Treppe. Kein Aufzug nötig.');assert.equal(s.adresse(),'hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja');await s.foto('pruefen-bayern');
    // Der Wortlaut mit der markierten Stelle; noch ein Klick, und er ist zu.
    const b=erg('aufzug').locator('[data-beleg]');assert.match(await b.innerText(),/^Art\.\s37 Abs\.\s4 BayBO$/);await b.click();assert.match(await erg('aufzug').locator('mark').first().innerText(),/mehr als 13\sm müssen Aufzüge/);assert.equal(await b.getAttribute('aria-expanded'),'true');await b.click();assert.equal(await erg('aufzug').locator('.vs-beleg').count(),0);
    // Nordrhein-Westfalen: dieselben Maße, ein Aufzug
    await page.locator('[data-land]').selectOption('NW');await page.waitForFunction(()=>/BauO/.test(document.querySelector('[data-erg=aufzug]')?.innerText||''));assert.equal(await wert('aufzug'),'nötig');assert.equal(await wert('barriere'),'alle 8');assert.match(await page.locator('.vs-fazit').innerText(),/Aufzug nötig\.$/);
    // Ein Haus im Bestand der Liste: Laden im Erdgeschoss fragt nach seiner Größe
    await page.locator('.vs-selten summary').click();await page.locator('[data-haus=dazu]').selectOption('laden');await page.locator('[data-haus=menge]').waitFor();assert.equal(await page.locator('[data-feld=menge] label').innerText(),'Verkaufsfläche');await page.locator('[data-haus=menge]').fill('2100');await page.waitForFunction(()=>/^Sonderbau/.test(document.querySelector('.vs-fazit').innerText));assert.equal(await wert('verfahren'),'Baugenehmigungsverfahren');
    await page.locator('[data-leeren]').click();await ueber('Am Haus prüfen');assert.equal(s.adresse(),'1');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('In Worten: getippt oder diktiert füllt es die Felder; darunter steht, was erkannt ist und was nicht eindeutig war; die Suche führt mit denselben Worten hierher',async()=>{
  const s=await seite('?land=BY&pruefen=1'),{page}=s,w=k=>page.locator('[data-haus='+k+']').inputValue(),worte=page.locator('#vsH-worte'),dazu=page.locator('#vsH-worte-h');
  try{
    await s.ueber('Am Haus prüfen');assert.match(await dazu.innerText(),/^Geschrieben oder diktiert, zum Beispiel: 4 Geschosse/);await worte.pressSequentially('4 Geschosse, 8 Wohnungen, Höhe 9,8 m');assert.match(await dazu.innerText(),/^4 Geschosse, 8 Wohnungen\. «Höhe 9,8 m»: Gebraucht wird die Höhe des obersten Fußbodens/);await s.foto('pruefen-in-worten');
    await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('[data-haus=geschosse]').value==='4');assert.deepEqual([await w('hoehe'),await w('wohnungen'),await worte.inputValue()],['','8','']);assert.match(await dazu.innerText(),/^«Höhe 9,8 m»/);assert.equal(await page.evaluate(()=>document.activeElement.dataset.haus),'hoehe','weiter geht es dort, wo etwas fehlt');
    await worte.fill('oberster Fußboden 9,8 m, größte Wohnung 140 m², ohne Befreiung');await page.keyboard.press('Enter');await s.ueber(/^Gebäudeklasse 4$/);assert.equal(s.adresse(),'hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja');assert.equal(await s.wert('verfahren'),'Genehmigungsfreistellung möglich');
    // Was dasteht und nicht zählt, wird gesagt; ist das Feld ausgefüllt, ist die Frage erledigt.
    const sage=async t=>{await worte.fill(t);await page.keyboard.press('Enter');await page.waitForFunction(()=>/^«Geschossfläche 420 m²»/.test(document.querySelector('#vsH-worte-h').innerText))};await sage('Geschossfläche 420 m², mit Bebauungsplan');assert.ok(!/Bebauungsplan/.test(await dazu.innerText()),'der Plan ist schon beantwortet');await page.locator('[data-haus=plan]').selectOption('');await sage('Geschossfläche 420 m², mit Bebauungsplan');assert.equal((await dazu.innerText()).replace(/\s+/g,' '),'«Geschossfläche 420 m²»: Gebraucht wird die Fläche des größten Geschosses, oder die aller Einheiten zusammen. «mit Bebauungsplan»: Wird er ohne Befreiung eingehalten?');await s.foto('pruefen-hinweise');
    await page.locator('[data-haus=plan]').selectOption('befreiung');await page.waitForFunction(()=>!/Bebauungsplan/.test(document.querySelector('#vsH-worte-h').innerText));assert.match(await dazu.innerText(),/^«Geschossfläche 420 m²»/);await page.locator('[data-haus=plan]').selectOption('ja');
    await worte.fill('4 Geschosse, oben ein Staffelgeschoss, Wohnfläche 640 m²');await page.keyboard.press('Enter');await page.waitForFunction(()=>/^«oben ein Staffelgeschoss»: Es zählt mit\. Ist es in den 4 Geschossen enthalten\? «Wohnfläche 640 m²»/.test(document.querySelector('#vsH-worte-h').innerText));await page.locator('[data-haus=geschosse]').fill('5');await page.locator('[data-haus=groesste]').fill('150');await page.keyboard.press('Tab');await page.waitForFunction(()=>/^Geschrieben oder diktiert/.test(document.querySelector('#vsH-worte-h').innerText));await page.locator('[data-haus=geschosse]').fill('4');await page.locator('[data-haus=groesste]').fill('140');await page.keyboard.press('Tab');
    // Eine andere Nutzung bringt ihre eigenen Angaben mit; Unsinn ändert nichts.
    await worte.fill('Kita, 75 Kinder');await page.keyboard.press('Enter');await page.waitForFunction(()=>/^Sonderbau/.test(document.querySelector('.vs-fazit').innerText));assert.deepEqual([await w('nutzung'),await w('menge')],['kita','75']);assert.equal(await page.locator('[data-haus=wohnungen]').count(),0);const davor=s.adresse();await worte.fill('Treppe');assert.equal(await dazu.innerText(),'Noch kein Maß erkannt.');await page.keyboard.press('Enter');assert.equal(s.adresse(),davor);
    // Dieselben Worte in der Suche: zuerst dieses Haus, darunter das Thema
    await page.locator('#vsFrage').fill('Aufzug bei 5 Geschossen, 12 Wohnungen, oberster Fußboden 13,4 m');const hier=page.locator('.vs-fund',{hasText:'Dieses Haus prüfen'});await hier.waitFor();assert.match(await hier.innerText(),/Oberster Fußboden 13,40 m über dem Gelände, 5 Geschosse, 12 Wohnungen/);assert.equal(await page.locator('.vs-fund [data-thema]').first().getAttribute('data-thema'),'aufzug');assert.equal(await page.locator('[data-urteile-zu=Aufzug]').count(),1);await s.foto('suche-haus');
    await hier.getByRole('button').click();await s.ueber(/^Gebäudeklasse/);assert.equal(await s.wert('aufzug'),'nötig');assert.equal(s.adresse(),'hoehe:13.4,geschosse:5,wohnungen:12');
    // Was nicht mitzählt, steht schon in der Suche dabei; eine allgemeine Frage führt zum Haus, ohne Urteile.
    await page.locator('#vsFrage').fill('Was gilt für ein Haus mit 4 Geschossen, 8 Wohnungen, Höhe 9,8 m?');const mit=page.locator('.vs-fund',{hasText:'Dieses Haus prüfen'});await mit.locator('small').waitFor();assert.match(await mit.innerText(),/4 Geschosse, 8 Wohnungen\s+«Höhe 9,8 m»: Gebraucht wird die Höhe des obersten Fußbodens/);assert.equal(await page.locator('.vs-fund [data-urteile-zu]').count(),0);assert.equal(await page.locator('.vs-fund [data-thema]').count(),0,'eine allgemeine Frage hat kein Thema');await s.foto('suche-haus-hinweis');
    await page.locator('#vsFrage').fill('Hotel mit 45 Betten, 4 Geschosse');await page.locator('.vs-fund [data-thema=beherbergung]').waitFor();assert.equal(await page.locator('.vs-fund [data-thema]').count(),1,'dazu das Thema der Nutzung');
    await page.locator('#vsFrage').fill('Was gilt für unser Haus?');await page.locator('.vs-fund',{hasText:'Am Haus prüfen'}).waitFor();await page.locator('#vsFrage').fill('Was ändert sich 2027 für unser Haus?');await page.locator('.vs-kommt,[data-was-kommt],.vs-fund',{hasText:/01\.01\.2027/}).first().waitFor();assert.equal(await page.locator('.vs-fund',{hasText:'Am Haus prüfen'}).count(),1);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Was sich ändert: Das Haus sagt, was ab dem nächsten bekannten Tag anders ist, und rechnet auf einen Klick damit',async()=>{
  const s=await seite('?projekt='+P+'&pruefen=hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja,garage:320'),{page}=s;
  try{
    await s.ueber(/^Gebäudeklasse 4$/);const dann=page.locator('[data-ergebnisse] .vs-wechsel');assert.equal(await dann.count(),1);assert.match((await dann.innerText()).replace(/\s+/g,' '),/^Ab 01\.01\.2027 anders: Brandschutznachweis: wird nicht geprüft\. Damit rechnen$/);assert.equal(await s.wert('brandschutz'),'wird geprüft oder bescheinigt');await s.foto('pruefen-ab-januar');
    await dann.getByRole('button',{name:'Damit rechnen'}).click();assert.equal(await s.wert('brandschutz'),'wird nicht geprüft');assert.match((await dann.innerText()).replace(/\s+/g,' '),/^Bauantrag am 01\.01\.2027: .* Für heute rechnen$/);
    await s.erg('brandschutz').locator('[data-beleg]').first().click();assert.match(await s.erg('brandschutz').locator('.vs-beleg').innerText(),/gilt ab 01\.01\.2027/);
    await dann.getByRole('button',{name:'Für heute rechnen'}).click();assert.equal(await s.wert('brandschutz'),'wird geprüft oder bescheinigt');await page.locator('[data-haus=garage]').fill('');await page.keyboard.press('Tab');await page.waitForFunction(()=>!document.querySelector('[data-ergebnisse] .vs-wechsel'));assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Nachmessen und Fristen: die Regel steht schon zugeklappt da, das Ergebnis kommt beim Tippen; gedruckt wird, was ausgerechnet ist',async()=>{
  const s=await seite('?projekt='+P+'&pruefen=hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja&zu=aufzug'),{page}=s;
  try{
    await s.ueber(/^Gebäudeklasse 4$/);assert.match(await s.erg('aufzug').getAttribute('class'),/ist-gemeint/,'der Weg aus dem Thema führt an die Zeile');
    const r=page.locator('[data-mess=aufenthalt]');assert.match(await r.locator('summary span').innerText(),/^2,40\sm/);await r.locator('summary').click();await r.locator('[data-m=flaeche]').fill('24');await r.locator('[data-m=hoehe]').fill('2,50');await r.locator('[data-m=fenster]').fill('2,8');
    assert.deepEqual(await r.locator('.vs-mess-erg .vs-zeichen').allInnerTexts(),['eingehalten','nicht eingehalten']);assert.match(await r.locator('.vs-mess-erg').innerText(),/mindestens 3,00\sm², 1\/8 der Grundfläche/);
    const a=page.locator('[data-mess=abstand]');await a.locator('summary').click();for(const [k,v] of [['wand','9,2'],['dach','3'],['neigung','35']])await a.locator('[data-m='+k+']').fill(v);assert.equal((await a.locator('.vs-mess-erg b').innerText()).replace(/\s/g,' '),'4,08 m');
    // Dieselbe Wand als Giebel: Das Dach zählt in seiner Form.
    await a.locator('[data-m=giebel]').check();assert.equal((await a.locator('.vs-mess-erg b').innerText()).replace(/\s/g,' '),'4,88 m');await a.locator('[data-m=giebel]').uncheck();assert.equal((await a.locator('.vs-mess-erg b').innerText()).replace(/\s/g,' '),'4,08 m');
    const f=page.locator('[data-frist=antrag]');await f.locator('summary').click();await f.locator('[data-m=tag]').fill('2027-01-11');assert.deepEqual(await f.locator('.vs-mess-erg b').allInnerTexts(),['Mo 01.02.2027 · Die Frist beginnt','Mo 03.05.2027 · Letzter Tag der Entscheidung']);await s.foto('pruefen-nachmessen');
    // Ändert sich links etwas, bleibt offen und eingetragen, was gemessen ist.
    await page.locator('[data-haus=wohnungen]').fill('9');await page.keyboard.press('Tab');await page.waitForFunction(()=>new URL(location.href).searchParams.get('pruefen').includes('wohnungen:9'));assert.equal(await r.locator('[data-m=hoehe]').inputValue(),'2,50');assert.equal(await f.evaluate(d=>d.open),true);
    await page.emulateMedia({media:'print'});assert.equal(await page.locator('.vs-angaben').isVisible(),false);assert.match(await page.locator('.vs-nurdruck').innerText(),/^Bayern\. Oberster Fußboden 9,80 m .*9 Wohnungen/);assert.equal(await page.locator('[data-frist=genehmigung]').isVisible(),false);assert.equal(await f.isVisible(),true);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Durchspielen: Das Formular beginnt mit dem, was das Projekt weiß, und ändert nichts daran; ins Projekt kommt auf Wunsch nur, was anders ist',async()=>{
  const s=await seite('?projekt='+P2+'&pruefen=1'),{page}=s,haus=async()=>(await s.db('office_projekt_angaben')).find(a=>a.schluessel==='haus');
  try{
    await page.locator('.vs-klasse',{hasText:/^Gebäudeklasse 4$/}).waitFor();await page.getByRole('button',{name:'Mit anderen Maßen durchspielen'}).click();await s.ueber(/^Gebäudeklasse 4$/);
    assert.equal(await page.locator('.vs-studie span').innerText(),'Maße aus: Machbarkeit Hof am See');assert.equal(await page.locator('[data-studie] option:checked').innerText(),'Haus B');assert.equal(await page.locator('[data-haus=hoehe]').inputValue(),'8,93');assert.match(await page.locator('.vs-ende').innerText(),/Das ändert am Projekt nichts\./);assert.equal(await page.locator('[data-ins-projekt]').count(),0);
    // Das andere Haus der Studie, dann ein eigener Wert: Beides steht nur hier.
    await page.locator('[data-studie]').selectOption('0');await s.ueber(/^Gebäudeklasse 3$/);await page.locator('[data-studie]').selectOption('1');await s.ueber(/^Gebäudeklasse 4$/);await page.locator('[data-haus=hoehe]').fill('13,4');await page.keyboard.press('Tab');await s.ueber(/^Gebäudeklasse 5$/);assert.equal(await page.locator('[data-studie]').inputValue(),'');assert.equal(await haus(),undefined);await s.foto('durchspielen');
    await page.locator('[data-ins-projekt]').click();await page.locator('.vs-klasse',{hasText:/^Gebäudeklasse 5$/}).waitFor();const z=await haus();assert.deepEqual([z.project_id,z.stand,z.quelle,z.wert],[P2,'angegeben','person',{hoehe:13.4}],'nur, was anders ist');assert.equal(s.adresse(),'1');
    // Vom Thema aus, wie es eine Karte im Planner öffnet
    await page.goto(page.url().replace(/\?.*/,'?projekt='+P2+'&themen=aufzug,barrierefrei'));await page.locator('.vs-amhaus').first().waitFor();assert.deepEqual(await page.locator('.vs-amhaus .vs-was').allInnerTexts(),['Aufzug','Barrierefreie Wohnungen']);assert.ok((await page.locator('.vs-saetze>li>button>span').allInnerTexts()).some(t=>/^Aufzug nötig: über drei oberirdische Geschosse/.test(t)),'die Zahlen des Landes stehen als Sätze da');await s.foto('pruefen-am-thema');
    await page.locator('.vs-saetze [data-satz]').first().click();assert.match(await page.locator('.vs-wortlaut mark').first().innerText(),/mehr als drei oberirdischen Geschossen/);await page.locator('.vs-amhaus [data-pruefen-zu=barrierefrei]').click();await page.locator('[data-erg=barriere].ist-gemeint').waitFor();assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Zahlen: jedes Land immer in derselben Spalte; ein Kürzel öffnet die Stelle, das eigene Land steht zuerst; ein Land ohne Wortlaut rechnet nicht',async()=>{
  const s=await seite('?projekt='+P2+'&laender=zahlen'),{page}=s;
  try{
    await page.locator('.vs-zahl').first().waitFor();assert.equal(await page.locator('.vs-arten [aria-current]').innerText(),'Zahlen');const b=page.locator('[data-zahl=buero]>ul>li');assert.deepEqual(await b.locator('.satz').allInnerTexts().then(l=>l.map(t=>t.replace(/\s/g,' '))),['Geschossfläche über 3 000 m²','ein Raum über 400 m²','zusammen über 400 m²','ein Raum über 400 m² oder für mehr als 100 Personen, außerhalb des Erdgeschosses','jedes Büro- und Verwaltungsgebäude']);assert.match(await b.first().getAttribute('class'),/ist-hier/);
    // BW steht in jeder Zeile an derselben Stelle.
    const x=await page.locator('.vs-zahl .laender [data-beleg]',{hasText:/^BW$/}).evaluateAll(l=>[...new Set(l.map(e=>Math.round(e.getBoundingClientRect().left)))]);assert.equal(x.length,1);assert.ok(await page.locator('[data-zahl=hochhaus]').evaluate(e=>Math.max(...[...e.querySelectorAll('[data-beleg]')].map(k=>k.getBoundingClientRect().right))<=e.getBoundingClientRect().right+.5),'alle Kürzel in der Zeile');await b.nth(2).locator('[data-beleg]').click();assert.equal(await b.nth(2).locator('.vs-beleg>b').innerText(),'Baden-Württemberg, § 38 Abs. 2 LBO');assert.match(await b.nth(2).locator('mark').innerText(),/Grundfläche von insgesamt mehr als 400\sm²/);
    assert.equal(await page.locator('[data-zahl=statik] .ohne').count(),0);assert.match(await page.locator('[data-zahl=garage] .ohne').first().innerText(),/nicht im Office: GaStplVO, GarVO, GaVO\s+NI\s+SH\s+SL\s+ST$/);assert.equal(await page.locator('.vs-zahl .satz',{hasText:'hat sich geändert'}).count(),0);
    // Was ab einem bekannten Tag gilt, steht darunter, mit dem Land, das es betrifft.
    const n=page.locator('[data-zahl=beginn] .ist-bald');assert.equal((await n.locator('.satz').innerText()).replace(/\s/g,' '),'Ab 01.01.2027: sechs Wochen, wenn die Gemeinde kein Verfahren verlangt');assert.deepEqual(await n.locator('[data-beleg]').allInnerTexts(),['BB']);await n.locator('[data-beleg]').click();assert.match(await n.locator('.vs-beleg').innerText(),/Brandenburg, § 62 Abs\. 3 BbgBO\s+Beschlossen und verkündet, gilt ab 01\.01\.2027/);
    assert.deepEqual(await page.locator('[data-zahl=innen] .ist-bald [data-beleg]').allInnerTexts(),['BB']);await page.locator('[data-sprung=garage]').click();await s.foto('zahlen');
    assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Fehlt einmal der Wortlaut einer Bauordnung, steht das da, statt dass gerechnet wird.
  const n=await seite('?projekt='+P3+'&pruefen=1',{db:{...grund,office_vorschriften:grund.office_vorschriften.filter(v=>v.id!=='sl-lbo')}});
  try{await n.page.locator('.vs-pruef h2').waitFor();assert.match(await n.page.locator('.vs-pruef').innerText(),/Für das Saarland hat das Office die Bauordnung gerade nicht im Wortlaut, deshalb rechnet es dort nicht/);assert.equal(await n.page.locator('.vs-angaben').count(),0);assert.deepEqual(n.fehler,[])}finally{await n.ctx.close()}
});

test('Hessen und Berlin: dieselben Maße nach ihrem Recht, mit dem Wortlaut; eine Gaststätte fragt dort nach dem, was das Land zählt',async()=>{
  const s=await seite('?land=HE&pruefen=hoehe:9.8,geschosse:4,wohnungen:16,groesste:140,plan:nein'),{page,erg,wert}=s;
  try{
    await s.ueber(/^Gebäudeklasse 4$/);assert.equal(await wert('barriere'),'mindestens 4 von 16');assert.equal(await wert('brandschutz'),'durch Nachweisberechtigte erstellt');assert.equal(await wert('verfahren'),'Genehmigungsfreistellung oder vereinfachtes Verfahren');
    const b=erg('verfahren').locator('[data-beleg]').first();assert.match(await b.innerText(),/^§\s64a HBO$/);await b.click();assert.match(await erg('verfahren').locator('.vs-beleg').innerText(),/Wohngebäuden im unbeplanten Innenbereich nach §\s34/);assert.ok(await erg('verfahren').locator('mark').count()>=1);await s.foto('pruefen-hessen');
    await page.locator('[data-haus=nutzung]').selectOption('gast');await page.locator('[data-haus=gastraum]').waitFor();assert.equal(await page.locator('[data-feld=gastraum] label').innerText(),'Gasträume zusammen');assert.equal(await page.locator('[data-haus=menge]').count(),0);await page.locator('[data-haus=gastraum]').fill('130');await page.waitForFunction(()=>/^Sonderbau/.test(document.querySelector('.vs-fazit').innerText));assert.match(await erg('sonderbau').innerText(),/Gasträume über 120\sm²/);
    // Berlin zählt Plätze. Mit dem fünften Geschoss kommen Aufzug und die Hälfte der Wohnungen.
    await page.locator('[data-land]').selectOption('BE');await page.locator('[data-haus=menge]').waitFor();assert.equal(await page.locator('[data-feld=menge] label').innerText(),'Gastplätze');
    await page.goto(page.url().replace(/\?.*/,'?land=BE&pruefen=hoehe:13.4,geschosse:5,wohnungen:16,groesste:120,plan:ja'));await s.ueber(/^Gebäudeklasse 5$/);assert.deepEqual([await wert('aufzug'),await wert('barriere'),await wert('stellplatz'),(await wert('spiel')).replace(/\s/g,' ')],['nötig','mindestens 8 von 16','keine verlangt','soll 64 m² haben']);await s.foto('pruefen-berlin');
    assert.equal(await s.breit(),0);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ändert sich ein Satz, auf dem eine Zahl ruht, rechnet das Office nicht weiter mit ihr und sagt es',async()=>{
  const db=structuredClone(grund),t=db.office_vorschrift_teile.find(t=>t.vorschrift_id==='by-baybo'&&t.schluessel==='37');t.inhalt=JSON.parse(JSON.stringify(t.inhalt).replaceAll('mehr als 13 m','mehr als 16 m'));
  const s=await seite('?projekt='+P+'&pruefen=hoehe:14,geschosse:5,wohnungen:8,groesste:140,plan:ja',{db});
  try{await s.ueber(/^Gebäudeklasse 5$/);assert.match(await s.page.locator('.vs-folgt .vs-wechsel').innerText(),/^Geändert: Aufzug nötig/);assert.equal(await s.erg('aufzug').count(),0);await s.page.goto(s.page.url().replace(/\?.*/,'?projekt='+P+'&laender=zahlen'));await s.page.locator('[data-zahl=aufzug] .satz',{hasText:'hat sich geändert, bitte nachlesen'}).waitFor();assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}
  // Trifft es den Satz zu den Gebäudeklassen, bleibt die Klasse offen, und die Seite steht trotzdem.
  const d2=structuredClone(grund),a2=d2.office_vorschrift_teile.find(t=>t.vorschrift_id==='by-baybo'&&t.schluessel==='2');a2.inhalt=JSON.parse(JSON.stringify(a2.inhalt).replaceAll('bis zu 7 m','bis zu 8 m').replaceAll('Höhe','Bauhöhe'));
  for(const wo of ['?projekt='+P+'&pruefen=1','?land=BY&pruefen=hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:ja']){const o=await seite(wo,{db:{...d2,office_projekt_angaben:[...grund.office_projekt_angaben,{project_id:P,schluessel:'haus',wert:{hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,plan:'ja'}}]}});try{await o.page.locator('.vs-klasse,.vs-folgt h2',{hasText:/^Gebäudeklasse offen/}).first().waitFor();assert.match(await o.erg('klasse').textContent(),/Der Wortlaut hat sich geändert/);assert.deepEqual(o.fehler,[])}finally{await o.ctx.close()}}
});

test('Am Telefon: fünf Wege in einer Zeile, Formular und Ergebnisse untereinander, nichts ragt hinaus',async()=>{
  for(const width of [390,360]){
    const s=await seite('?projekt='+P+'&pruefen=hoehe:7.2,geschosse:3,wohnungen:8,groesste:140,plan:ja',{viewport:{width,height:844}}),{page}=s;
    try{
      await s.ueber(/^Gebäudeklasse 4$/);assert.equal(await s.breit(),0);const y=await page.locator('.vs-wege button').evaluateAll(l=>l.map(e=>[Math.round(e.getBoundingClientRect().top),e.getBoundingClientRect().right]));assert.equal(new Set(y.map(q=>q[0])).size,1);assert.ok(y.at(-1)[1]<=width-10);
      assert.ok(await page.locator('.vs-angaben').evaluate(e=>e.getBoundingClientRect().bottom)<=await page.locator('.vs-folgt').evaluate(e=>e.getBoundingClientRect().top)+1);assert.equal(await s.wert('leiter'),'Brüstung entscheidet');await page.locator('[data-haus=bruestung]').fill('8,1');await page.waitForFunction(()=>/Drehleiter/.test(document.querySelector('[data-erg=leiter]').innerText));
      for(const d of ['aufenthalt','abstand','platz'])await page.locator('[data-mess='+d+'] summary').click();assert.equal(await s.breit(),0);await page.locator('[data-erg=klasse] [data-beleg]').click();assert.equal(await s.breit(),0);await s.foto('pruefen-telefon-'+width);
      await page.goto(page.url().replace(/\?.*/,'?projekt='+P+'&laender=zahlen'));await page.locator('.vs-zahl').first().waitFor();assert.equal(await s.breit(),0);await page.goto(page.url().replace(/\?.*/,'?projekt='+P2+'&themen=aufzug'));await page.locator('.vs-amhaus').waitFor();assert.equal(await s.breit(),0);assert.deepEqual(s.fehler,[]);
    }finally{await s.ctx.close()}
  }
});
