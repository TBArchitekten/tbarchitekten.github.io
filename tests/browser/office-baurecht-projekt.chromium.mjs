// Chromium: «Baurecht» in einem Projekt (26.12.2026). Das Haus steht schon da, mit der Unterlage zu jeder Angabe; gefragt wird nur, was nirgends steht und am
// Ergebnis etwas ändert. Erfundene Projekte; der Wortlaut ist ein Auszug des amtlichen (fixtures/vorschriften-zahlen.json). Supabase und die Funktion, die liest,
// sind im Speicher nachgebaut: kein Netz, keine Produktion, kein Modell. FOTOS=<Ordner> für Bilder.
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
const FOTOS=process.env.FOTOS,ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TEXTE=JSON.parse(fs.readFileSync(new URL('./fixtures/vorschriften-zahlen.json',import.meta.url),'utf8'));
const STELLEN={1:{art:'dokument',id:'f1',name:'GR_EG_001 Grundriss EG.pdf',stelle:'Seite 1',am:'2026-12-01'},3:{art:'dokument',id:'f3',name:'SN_AA_001 Schnitt A-A.pdf',stelle:'Seite 2',am:'2026-12-01'},4:{art:'dokument',id:'f4',name:'Nachweis Nettofläche.pdf',stelle:'Seite 1',am:'2026-12-01'},5:{art:'wissen',id:'w5',name:'Projektwissen · Festlegungen der Bauherrschaft',am:'2026-12-10'}};
/* Ein kleines Museum am Hang */
const MUSEUM={version:'haus-lesen-1',am:'2026-12-28T07:40:00Z',aus:31,spur:'x',haeuser:[{name:'Haus am Hang',kurz:'Ausstellungsgebäude mit Café und Laden',massnahme:'neubau',werte:{nutzung:'ausstellung',nutzungen:['ausstellung','gast','laden','buero','versammlung'],mengen:{gast:48,versammlung:140,buero:41.5},unten:['gast','laden'],hoehe:3.6,geschosse:2,summe:1480,groesste:1480,einheiten:1,saal:70},
  belege:{hoehe:{s:3,z:'OK FFB OG +523,40',r:'523,40 − 519,80 = 3,60',h:'Das Gelände ist nicht beschriftet; gerechnet ist ab dem Erdgeschoss'},summe:{s:4,z:'Netto-Raumfläche gesamt 1.480,0 m²',m:1},groesste:{s:4,z:'Netto-Raumfläche gesamt 1.480,0 m²',m:1},geschosse:{s:3,z:'EG OG'},einheiten:{s:1,z:'Haus am Hang'},'nutzung.ausstellung':{s:1,z:'Ausstellung I 410,2 m2'},'mengen.gast':{s:5,z:'Café mit 48 Plätzen'},saal:{s:1,z:'Vortragsraum 70,00 m2'},'mengen.versammlung':{s:5,z:'Veranstaltungen mit höchstens 140 Besuchern'},'mengen.buero':{s:1,z:'Büro 41,50 m2'}},namen:{ausstellung:'Ausstellung',gast:'Café',laden:'Laden',buero:'Büro',versammlung:'Veranstaltungen'}}],
  projekt:[{thema:'sonderbau',satz:'Ob das Gebäude als Sonderbau einzustufen ist, klärt das Brandschutzkonzept.',stand:'offen',s:5,z:'klärt das Brandschutzkonzept'},{thema:'gebaeudeklasse',satz:'Das Brandschutzangebot nimmt Gebäudeklasse 4 an.',stand:'angenommen',s:5,z:'Annahme Gebäudeklasse 4'},{thema:'denkmal',satz:'Das Nachbarhaus steht unter Denkmalschutz.',stand:'offen',s:5,z:'steht unter Denkmalschutz'}],
  ort:{adresse:'Seestraße 12, 82319 Starnberg',land:'BY',s:1,z:'82319 Starnberg'},phase:{lph:'LPH2',s:1,z:'LPH 2'},stellen:STELLEN};
/* Zwei Wohnhäuser; ob der Bebauungsplan eingehalten ist, steht nirgends. */
const WOHNEN={version:'haus-lesen-1',am:'2026-12-28T07:40:00Z',aus:12,spur:'y',haeuser:[{name:'Haus A',kurz:'Wohnhaus mit vier Wohnungen',werte:{nutzung:'wohnen',hoehe:6.2,geschosse:3,wohnungen:4,groesste:180},belege:{hoehe:{s:3,z:'+6,20'},wohnungen:{s:1,z:'4 WE'},geschosse:{s:3,z:'2. OG'},groesste:{s:1,z:'180 m²'}}},{name:'Haus B',kurz:'Wohnhaus mit acht Wohnungen',massnahme:'neubau',werte:{nutzung:'wohnen',hoehe:9.1,geschosse:4,wohnungen:8,groesste:150},belege:{hoehe:{s:3,z:'+9,10'},wohnungen:{s:1,z:'8 WE'},geschosse:{s:3,z:'3. OG'},groesste:{s:1,z:'150 m²'}}}],projekt:[],stellen:{1:STELLEN[1],3:STELLEN[3]}};
/* Eine Villa am Hang: Aus den Plänen stehen die Geschosse und das Gelände da, und das Untergeschoss ragt fast einen Meter vierzig heraus. */
const VILLA={version:'haus-lesen-3',am:'2026-12-28T07:40:00Z',aus:14,spur:'z',haeuser:[{name:'Villa',kurz:'Villa für eine Familie',massnahme:'neubau',werte:{nutzung:'wohnen',hoehe:7.35,geschosse:3,wohnungen:1,summe:480,plan:'34',garage:36.5},
  belege:{hoehe:{s:3,z:'+6,00',r:'2. OG +6,00 m, Gelände im Mittel −1,35 m',h:'Gelände aus vier Höhen am Haus'},geschosse:{s:3,z:'+6,00'},wohnungen:{s:5,z:'Villa für eine Familie',h:'Folgt aus dem Raumprogramm'},summe:{s:4,z:'Summe 480,00 m2'},plan:{s:5,z:'kein Bebauungsplan'},garage:{s:1,z:'GARAGE 36,50 m2'}},
  hoehen:{geschosse:[{n:'UG',e:-1,b:-2.9,k:1},{n:'EG',e:0,b:0},{n:'1. OG',e:1,b:3},{n:'2. OG',e:2,b:6}],gelaende:{m:-1.35,s:1,k:[[-.4,'Ecke Nordwest'],[-.6,'Ecke Nordost'],[-2.1,'Ecke Südost'],[-2.3,'']]},grenze:{n:'UG',u:1.35},keller:1}}],projekt:[],ort:{adresse:'Seestraße 12, 82319 Starnberg',land:'BY',s:1,z:'82319 Starnberg'},phase:{lph:'LPH2',s:1,z:'LPH 2'},stellen:STELLEN};
const angabe=(schluessel,wert)=>({project_id:P,schluessel,wert}),grund=(angaben,mehr={})=>({office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'}],office_projekt_angaben:angaben,office_projektdokumente:[],office_projektdokument_zeilen:[],office_machbarkeiten:[],minds_work_files:[{id:'f3',name:'SN_AA_001 Schnitt A-A.pdf',storage_path:'plaene/schnitt.pdf'}],
  office_terminplan_instances:[{id:'t1',project_id:P,phase:'LPH3',is_archived:false,updated_at:'2026-11-20T10:00:00Z',state:{project:{}}}],
  office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z',fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null}))),...mehr});
const ORT=angabe('ort',{adresse:'Seestraße 12, 82319 Starnberg'});
/* antwort: was die Funktion beim Öffnen sagt; reiter: im Rahmen, wie im Projekt */
async function seite(db,{antwort={status:'aktuell'},viewport={width:1280,height:900},reiter=false,adresse='&pruefen=1',warte=30}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.install({time:new Date('2026-12-28T09:00:00+01:00')});await page.clock.resume();
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(([d,a,w])=>{window.__geoeffnet=[];addEventListener('DOMContentLoaded',()=>{const st=window.MINDS_SUPABASE?.storage;if(!st)return;const von=st.from;st.from=e=>({...von(e),createSignedUrl:async p=>{window.__geoeffnet.push(p);return {data:{signedUrl:location.origin+'/shared/'+p},error:null}}})});window.__db0=d;window.__fehlt0=[];window.__fakeRpc={office_vorschriften_suchen:async()=>({data:[],error:null})};window.__ki=[];window.__antwort=a;window.__fakeFn={'office-baurecht-ai':async b=>{window.__ki.push(b);await new Promise(r=>setTimeout(r,w));return window.__antwort?.fehler?{data:null,error:{message:window.__antwort.fehler}}:{data:window.__antwort,error:null}}}},[db,antwort,warte]);
  const url='http://localhost:'+server.address().port+'/vorschriften.html?projekt='+P+adresse;let f=page;
  if(reiter){await page.route('**/rahmen.html',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><iframe name="t" src="'+url.replace(/&/g,'&amp;')+'" style="border:0;width:100vw;height:100vh;display:block"></iframe>'}));await page.goto(url.replace(/vorschriften.*/,'rahmen.html'));f=page.frames().find(x=>x.name()==='t')}else await page.goto(url);
  await f.locator('.vs-inhalt h2').first().waitFor({state:'attached'});const eigen=async()=>(await f.evaluate(()=>window.__db.office_projekt_angaben)).find(a=>a.schluessel==='haus')?.wert;
  // Die Bereiche sind zugeklappt; hier geht es darum, was in ihnen steht.
  const alle=async()=>{const l=f.locator('.br-teil .br-gruppe:not([open])>summary');while(await l.count()){await l.first().click();await f.waitForTimeout(20)}};
  return {ctx,page,f,fehler,eigen,alle,klasse:t=>f.locator('.vs-klasse',{hasText:t}).waitFor(),fakt:k=>f.locator('[data-fakt="'+k+'"]'),erg:id=>f.locator('[data-erg="'+id+'"]'),ki:()=>f.evaluate(()=>window.__ki),melde:t=>f.locator('[data-melde]',{hasText:t}).waitFor(),foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:!reiter}):null,breit:()=>f.evaluate(()=>document.documentElement.scrollWidth-innerWidth)};
}
const glatt=t=>t.replace(/\s+/g,' ').trim();

test('Wer hineingeht, sieht das Haus, den Ort, das Land, die Phase und was gilt; gefragt wird nichts, was in den Unterlagen steht',async()=>{
  const s=await seite(grund([ORT,angabe('haus_gelesen',MUSEUM)])),{f}=s;
  try{
    assert.equal(glatt(await f.locator('.vs-das-haus').innerText()),'Ausstellungsgebäude mit Café und Laden Neubau · Seestraße 12, 82319 Starnberg, Bayern LPH 3 · Entwurfsplanung','die Phase des Terminplans geht vor');
    await s.klasse(/^Gebäudeklasse 3, Sonderbau$/);assert.equal(glatt(await f.locator('.vs-fazit').innerText()),'Baugenehmigungsverfahren. Der Brandschutznachweis wird geprüft oder bescheinigt.');await s.alle();assert.equal(glatt(await s.erg('sonderbau').locator('.br-kopf').innerText()),'Sonderbau: ja Ein Raum für mehr als 100 Personen.');
    assert.equal(await f.locator('.vs-fragen').count(),0);assert.equal(await f.locator('[data-angaben]').count(),0,'kein Formular');assert.equal(await f.locator('.vs-wege [aria-current]').innerText(),'Haus');
    // Jede Angabe mit ihrer Unterlage; aufgeklappt das Zitat, die Rechnung und der Weg zum Plan
    assert.deepEqual(await f.locator('.vs-fakt>summary>.vs-was').allInnerTexts(),['Nutzung','Oberster Fußboden','Oberirdische Geschosse','Fläche','Größter Raum für Veranstaltungen','Im Projekt außerdem festgehalten']);assert.equal(glatt(await s.fakt('nutzung').locator('b').first().innerText()),'Ausstellung, Café (48 Gastplätze), Laden, Büro (größter Raum 41,5 m²), Veranstaltungen (bis 140 Personen)');
    assert.equal(glatt(await s.fakt('groesste').locator('summary').innerText()),'Fläche mehr als 1 480 m², eine Nutzungseinheit Nachweis Nettofläche, Seite 1');const h=s.fakt('hoehe');assert.match(glatt(await h.locator('summary').innerText()),/^Oberster Fußboden 3,60 m über dem Gelände SN_AA_001 Schnitt A-A, Seite 2\. Das Gelände ist nicht beschriftet; gerechnet ist ab dem Erdgeschoss\.$/);await h.locator('summary').click();assert.match(glatt(await h.locator('.vs-beleg-zitat').innerText()),/^«OK FFB OG \+523,40» 523,40 − 519,80 = 3,60 SN_AA_001 Schnitt A-A öffnen$/);
    const [neu]=await Promise.all([s.ctx.waitForEvent('page'),h.locator('[data-vp=datei]').click()]);await neu.waitForEvent('framenavigated',{timeout:4000}).catch(()=>{});assert.deepEqual(await f.evaluate(()=>window.__geoeffnet),['plaene/schnitt.pdf']);await neu.close();
    // Was das Projekt selbst dazu sagt, steht beim Ergebnis; widerspricht es den Maßen, steht auch das da.
    assert.match(glatt(await s.erg('sonderbau').innerText()),/Im Projekt offen: Ob das Gebäude als Sonderbau einzustufen ist, klärt das Brandschutzkonzept\. Projektwissen, Festlegungen der Bauherrschaft/);assert.match(glatt(await s.erg('klasse').innerText()),/Im Projekt angenommen: Das Brandschutzangebot nimmt Gebäudeklasse 4 an\. Aus den Maßen folgt etwas anderes\./);await s.fakt('fest').locator('summary').click();assert.match(glatt(await s.fakt('fest').innerText()),/^Im Projekt außerdem festgehalten 1 Notiz Denkmalschutz Im Projekt offen: Das Nachbarhaus steht unter Denkmalschutz\./);
    // Beim Öffnen sieht das Office einmal nach; hat sich nichts geändert, steht nur da, wann es gelesen hat.
    await f.locator('[data-vp-stand]',{hasText:'Gelesen am 28.12.2026, 08:40, belegt aus 4 Stellen der Unterlagen.'}).waitFor();await f.waitForFunction(()=>window.__ki.length===2);assert.deepEqual(await s.ki(),[{action:'lesen',project_id:P},{action:'stand',project_id:P,haus:''}]);await f.locator('.vs-wege [data-start]').click();await f.locator('.vs-gruppen').waitFor();await f.locator('.vs-wege [data-pruefen]').click();await s.klasse(/Sonderbau/);await f.waitForTimeout(60);assert.equal((await s.ki()).length,2,'wer hin und her geht, fragt nicht jedes Mal');
    // Themen, die man selbst lesen müsste, stehen hier nicht mehr.
    assert.equal(await f.locator('.vs-phase,.vs-folgt [data-thema]').count(),0);await s.foto('baurecht-haus');
    // Auf der Seite eines Themas steht es auch.
    await f.locator('.vs-wege [data-start]').click();await f.locator('.vs-gruppen [data-thema=denkmal]').click();assert.match(glatt(await f.locator('.vs-amhaus').innerText()),/^An diesem Haus Das ganze Haus Im Projekt offen: Das Nachbarhaus steht unter Denkmalschutz\./);await f.locator('.vs-amhaus [data-pruefen-zu]').click();await s.klasse(/Sonderbau/);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Berichtigen: Ein Wert gilt sofort und für alle, gespeichert ist nur er; entfernt, gilt wieder die Unterlage; eine Nutzung kommt dazu oder fällt weg',async()=>{
  const s=await seite(grund([ORT,angabe('haus_gelesen',MUSEUM)])),{f}=s;
  try{
    await s.klasse(/Sonderbau/);const h=s.fakt('hoehe');await h.locator('summary').click();await h.locator('input').fill('7,4');await h.locator('input').press('Enter');await s.klasse(/^Gebäudeklasse 5, Sonderbau$/);await s.melde('Gespeichert, für das ganze Team.');
    assert.deepEqual(await s.eigen(),{hoehe:7.4});assert.match(glatt(await h.locator('summary').innerText()),/7,40 m über dem Gelände im Büro eingetragen$/);assert.equal(await h.evaluate(d=>d.open),true,'bleibt offen');await h.getByRole('button',{name:'Eintrag entfernen'}).click();await s.klasse(/^Gebäudeklasse 3, Sonderbau$/);await s.melde('Eintrag entfernt.');assert.deepEqual(await s.eigen(),{});
    // Unsinn wird nicht gespeichert.
    await h.locator('input').fill('hoch');await h.locator('input').press('Tab');await s.melde('Das ist keine Zahl');assert.deepEqual(await s.eigen(),{});
    // Weniger Leute im Saal, kein Museum mehr: Der Sonderbau fällt weg, und das Office fragt erst dann nach der Verkaufsfläche.
    const n=s.fakt('nutzung');await n.locator('summary').click();await n.locator('[id="vsP-mengen-versammlung"]').fill('90');await n.locator('[id="vsP-mengen-versammlung"]').press('Enter');await f.locator('.vs-fragen').waitFor();assert.match(glatt(await f.locator('.vs-fragen').innerText()),/Für wie viele Personen ist der größte Raum gleichzeitig bestimmt\?/);assert.deepEqual(await s.eigen(),{mengen:{versammlung:90}});
    await n.locator('[data-vp=ohne][data-wert=laden]').click();await f.waitForFunction(()=>!/Laden/.test(document.querySelector('[data-fakt=nutzung] b').innerText));assert.deepEqual((await s.eigen()).nutzungen,['gast','buero','versammlung']);const frage=f.locator('.vs-fragen form');await frage.locator('input').fill('60');await frage.getByRole('button',{name:'Übernehmen'}).click();await s.klasse(/^Gebäudeklasse 3$/);assert.equal((await s.eigen()).mengen.ausstellung,60);assert.deepEqual(await f.locator('.vs-fragen li>b').allInnerTexts(),['Hält der Entwurf den Bebauungsplan ein, oder gibt es keinen?'],'kein Sonderbau mehr: Jetzt hängt das Verfahren am Plan');
    await n.locator('[data-vp-dazu]').selectOption('kita');await f.waitForFunction(()=>/Kinder/.test(document.querySelector('.vs-fragen')?.innerText||''));await s.foto('baurecht-frage');
    // Etwas ergänzen, wonach niemand fragt
    await f.locator('[data-vp-ergaenzen]').selectOption('garage');await f.locator('[data-vp-neu] input').fill('320');await f.locator('[data-vp-neu] input').press('Enter');await s.fakt('garage').waitFor();assert.equal((await s.eigen()).garage,320);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Fragt es nach einem Raum, stehen die Räume aus den Plänen da; was das Projekt entschieden hat und was aus den Maßen folgt, steht nebeneinander',async()=>{
  const saal=structuredClone(MUSEUM),x=saal.haeuser[0];delete x.werte.saal;delete x.belege.saal;delete x.werte.mengen.gast;x.werte.gastraum=96;x.belege.gastraum={s:1,z:'Café 96,00 m2'};x.belege.geschosse.m=1;x.raeume=[{n:'Café',q:96,g:'EG',s:1},{n:'Ausstellung I',q:410.2,g:'OG',s:1},{n:'Saal OG',q:88.4,g:'OG',s:1},{n:'Küche und Ausgabe',q:52,g:'EG',s:1}];
  // Wie viele Einheiten es sind und wie groß, steht nirgends; die Räume genügen.
  for(const k of ['summe','groesste','einheiten']){delete x.werte[k];delete x.belege[k]}
  saal.projekt=[{thema:'versammlung',satz:'Die Versammlungsstättenverordnung ist nicht anzuwenden.',stand:'entschieden',s:5,z:'wird nicht angewendet'},...['Das Nachbarhaus steht unter Denkmalschutz.','Das Amt für Denkmalpflege ist noch nicht gefragt.'].map(satz=>({thema:'denkmal',satz,stand:'offen',s:5,z:'Denkmal'})),{thema:'aufzug',satz:'Der Aufzug hält in allen Geschossen.',stand:'entschieden',s:1,z:'Aufzug'},{thema:'bebauungsplan',satz:'Der Bebauungsplan setzt offene Bauweise fest.',stand:'entschieden',s:1,z:'offene Bauweise'}];
  const s=await seite(grund([ORT,angabe('haus_gelesen',saal)]),{viewport:{width:390,height:844},reiter:true}),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 3, Sonderbau$/);assert.match(glatt(await f.locator('.vs-fazit').innerText()),/Ob die Versammlungsstättenverordnung gilt, steht noch nicht fest\./);await s.alle();assert.equal(glatt(await f.locator('.vs-fragen b').innerText()),'Wie groß ist der größte Raum, in dem Veranstaltungen stattfinden?');
    assert.deepEqual((await f.locator('.vs-fragen .vs-wahl button').allInnerTexts()).map(glatt),['Ausstellung I, OG · 410,2 m²','Café, EG · 96 m²','Saal OG · 88,4 m²']);assert.equal(await s.breit(),0);await s.foto('baurecht-raum');
    const v=s.erg('vstaettv');assert.match(glatt(await v.locator('.br-kopf>b').innerText()),/^Versammlungsstättenverordnung: die Raumgröße entscheidet$/);assert.match(glatt(await v.innerText()),/Hier zählt aber die Fläche: an Tischen ein Besucher je m², in Reihen und im Stehen zwei\./);assert.match(glatt(await v.innerText()),/Im Projekt entschieden: Die Versammlungsstättenverordnung ist nicht anzuwenden\. Aus den Maßen folgt das nicht\. Projektwissen, Festlegungen der Bauherrschaft/);
    assert.match(glatt(await s.erg('klasse').innerText()),/^Gebäudeklasse: 3 Oberster Fußboden 3,60 m über dem Gelände, zusammen mehr als 646 m²\./);assert.match(glatt(await s.fakt('summe').locator('summary').innerText()),/^Alle Einheiten zusammen mehr als 646,6 m² .*Zusammengezählt sind vier Räume aus den Grundrissen, Netto\.$/);
    const fest=s.fakt('fest');await fest.locator('summary').click();assert.match(glatt(await fest.innerText()),/^Im Projekt außerdem festgehalten 3 Notizen Denkmalschutz Im Projekt offen: Das Nachbarhaus .* Im Projekt offen: Das Amt für Denkmalpflege .* Der Bebauungsplan setzt offene Bauweise fest\./);
    // Entschieden hat das Projekt nur, was als Entscheidung oder Festlegung abgelegt ist; was ein Plan sagt, ist festgehalten.
    assert.doesNotMatch(glatt(await fest.innerText()),/Im Projekt (?:entschieden|festgehalten):/);assert.match(glatt(await s.erg('aufzug').innerText()),/Im Projekt festgehalten: Der Aufzug hält in allen Geschossen\./);
    // Eine Untergrenze unter der Schwelle steht da, gerechnet wird damit nicht.
    assert.match(glatt(await s.fakt('geschosse').locator('summary').innerText()),/^Oberirdische Geschosse mindestens 2 /);
    await f.locator('.vs-fragen .vs-wahl button',{hasText:'Ausstellung I'}).click();await f.locator('.vs-fragen').waitFor({state:'detached'});assert.deepEqual(await s.eigen(),{saal:410.2});assert.equal(await v.locator('b').first().innerText(),'Versammlungsstättenverordnung: gilt');assert.match(glatt(await f.locator('.vs-fazit').innerText()),/Die Versammlungsstättenverordnung gilt\./);
    assert.match(glatt(await s.erg('tragwerk').innerText()),/feuerbeständig Weil die Versammlungsstättenverordnung gilt\./);await v.locator('.br-kopf').click();await v.locator('[data-br=wort]').nth(1).click();await v.locator('.vs-beleg',{hasText:'Die Anzahl der Besucher ist wie folgt zu bemessen'}).waitFor();
    // Mit dem kleinen Saal entscheiden die Rettungswege.
    const g=s.fakt('saal');await g.locator('summary').click();await g.locator('input').fill('88,4');await g.locator('input').press('Enter');await f.waitForFunction(()=>/die Rettungswege entscheiden/.test(document.querySelector('[data-erg=vstaettv]').innerText));assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Eine Frage bleibt, ein Tipp beantwortet sie; bei mehreren Häusern steht das höchste da, und jedes behält seine eigenen Werte',async()=>{
  const s=await seite(grund([ORT,angabe('haus_gelesen',WOHNEN)]),{viewport:{width:390,height:844},reiter:true}),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 4$/);assert.equal(await f.locator('.vs-haeuser [aria-pressed=true]').innerText(),'Haus B');assert.equal(await f.locator('.vs-kopf').isVisible(),false,'im Reiter steht der Name schon darüber');assert.equal(await f.locator('[data-lage]').innerText(),'','das Land steht fest');
    await s.alle();assert.equal(glatt(await f.locator('.vs-fragen h3').innerText()),'Eine Frage bleibt');assert.match(glatt(await f.locator('.vs-fragen li').innerText()),/^Hält der Entwurf den Bebauungsplan ein, oder gibt es keinen\? ja, ohne Befreiung ja, mit Befreiung oder Ausnahme nein es gibt keinen: im Ort, § 34 BauGB es gibt keinen: Außenbereich, § 35 BauGB Davon hängt ab: Verfahren/);assert.equal(await s.breit(),0);await s.foto('baurecht-telefon-frage');
    await f.locator('.vs-wahl button').first().click();await f.locator('.vs-fragen').waitFor({state:'detached'});assert.equal(await s.erg('verfahren').locator('b').first().innerText(),'Verfahren: Genehmigungsfreistellung möglich');assert.deepEqual(await s.eigen(),{plan:'ja'});
    await f.locator('.vs-haeuser button',{hasText:'Haus A'}).click();await s.klasse(/^Gebäudeklasse 3$/);assert.equal(glatt(await f.locator('.vs-das-haus h2').innerText()),'Wohnhaus mit vier Wohnungen');const w=s.fakt('wohnungen');await w.locator('summary').click();await w.locator('input').fill('5');await w.locator('input').press('Enter');await s.melde('Gespeichert');
    assert.deepEqual(await s.eigen(),{plan:'ja',je:{'Haus A':{wohnungen:5}}});await f.locator('.vs-haeuser button',{hasText:'Haus B'}).click();await s.klasse(/^Gebäudeklasse 4$/);assert.match(glatt(await s.fakt('wohnungen').locator('summary').innerText()),/^Wohnungen 8 /);
    // Dieses Gerät merkt sich, welches Haus zuletzt da stand.
    await f.locator('.vs-haeuser button',{hasText:'Haus A'}).click();await s.klasse(/^Gebäudeklasse 3$/);assert.equal(await f.evaluate(p=>JSON.parse(localStorage.getItem('tba-office-vorschriften-v1')).je[p].gewaehlt,P),'Haus A');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Beim ersten Mal liest das Office gerade und sagt es; danach steht das Ergebnis da. Neue Unterlagen ändern es, und die Seite sagt, was',async()=>{
  const s=await seite(grund([ORT]),{antwort:{status:'gelesen',gelesen:MUSEUM,stellen:31},warte:700}),{f}=s;
  try{
    await f.locator('.vs-liest',{hasText:'Das Office liest gerade die Unterlagen dieses Projekts.'}).waitFor();assert.equal(await f.locator('.vs-fragen').count(),0,'solange gelesen wird, fragt niemand');assert.match(glatt(await f.locator('.vs-das-haus').innerText()),/^Haus am Hang Seestraße 12, 82319 Starnberg, Bayern LPH 3/);await s.foto('baurecht-liest');await s.klasse(/^Gebäudeklasse 3, Sonderbau$/);
    const neu=structuredClone(MUSEUM);neu.am='2026-12-28T08:10:00Z';neu.haeuser[0].werte.hoehe=7.9;await f.evaluate(n=>{window.__antwort={status:'gelesen',gelesen:n,stellen:33}},neu);await f.locator('[data-vp=lesen]').click();await s.klasse(/^Gebäudeklasse 5, Sonderbau$/);assert.match(glatt(await f.locator('.vs-oben>.vs-wechsel').innerText()),/^Neu gelesen\. Geändert hat sich: Gebäudeklasse, /);assert.equal((await s.ki()).filter(x=>x.action==='lesen').at(-1).neu,true);
    await f.evaluate(()=>{window.__antwort={fehler:'weg'}});await f.locator('[data-vp=lesen]').click();await f.locator('[data-vp-stand]',{hasText:'Die Unterlagen ließen sich gerade nicht lesen.'}).waitFor();await s.klasse(/^Gebäudeklasse 5, Sonderbau$/);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Eine Villa heißt Einfamilienhaus: warum sie in ihrer Klasse ist, was eine niedrigere ändern würde, und woraus die Höhe folgt',async()=>{
  const s=await seite(grund([ORT,angabe('haus_gelesen',VILLA)])),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 5$/);const fazit=glatt(await f.locator('.vs-fazit').innerText());
    assert.match(fazit,/^Ein Einfamilienhaus, aber der oberste Fußboden liegt 7,35 m über dem Gelände, und es hat mehr als 400 m²; deshalb gelten strengere Regeln\. /);assert.match(fazit,/UG ragt 1,35 m aus dem Gelände; ab mehr als 1,40 m zählt es als oberirdisches Geschoss\./);assert.match(fazit,/Kein Sonderbau\. Vereinfachtes Verfahren\./);
    // Zugeklappt, was mit kleinen Änderungen anders wäre
    const l=f.locator('.vs-hebel');assert.equal(await l.locator('p').first().isVisible(),false);await l.locator('summary').click();assert.deepEqual((await l.locator('p').allInnerTexts()).map(glatt),['Klasse 4, wenn das Haus ohne Keller höchstens 400 m² Brutto-Grundfläche hätte, also 80 m² weniger Fläche.','Klasse 3, wenn der oberste Fußboden höchstens 7,00 m über dem Gelände läge, also 0,35 m tiefer.']);assert.match(glatt(await l.locator('ul').nth(1).innerText()),/Tragende Wände und Stützen: feuerhemmend statt feuerbeständig/);
    assert.deepEqual(await f.locator('.vs-fakt>summary>.vs-was').allInnerTexts(),['Nutzung','Oberster Fußboden','Oberirdische Geschosse','Art des Hauses','Brutto-Grundfläche ohne Keller','Garage, Nutzfläche','Bebauungsplan']);assert.equal(glatt(await s.fakt('wohnungen').locator('b').first().innerText()),'Einfamilienhaus');assert.equal(glatt(await s.fakt('plan').locator('b').first().innerText()),'gibt es keinen; im Ort gilt § 34 BauGB');
    // Die Höhe: das Gelände an den Ecken; die Geschosse von oben nach unten
    const h=s.fakt('hoehe');await h.locator('summary').click();assert.deepEqual((await h.locator('.vs-hoehen li').allInnerTexts()).map(glatt),['Gelände im Mittel −1,35 m','Ecke Nordwest −0,40 m','Ecke Nordost −0,60 m','Ecke Südost −2,10 m','Höhe 4 −2,30 m']);const g=s.fakt('geschosse');await g.locator('summary').click();assert.deepEqual((await g.locator('.vs-hoehen li').allInnerTexts()).map(glatt),['2. OG +6,00 m','1. OG +3,00 m','EG ±0,00 m','UG, Kellergeschoss −2,90 m']);assert.match(glatt(await g.innerText()),/Ab mehr als 1,40 m ist es kein Kellergeschoss, sondern ein oberirdisches Geschoss\./);
    // Kein Wort über mehrere Wohnungen, und der Treppenraum sagt, warum er gilt und welchen Ausweg es gibt.
    await s.alle();const alles=glatt(await f.locator('.vs-projekt').innerText());assert.doesNotMatch(alles,/Wie viele Wohnungen|je Wohnung mehr|Wohnungstür/);assert.match(glatt(await s.erg('treppenraum').innerText()),/Das gilt auch im Einfamilienhaus: .+Bleibt sie offen, braucht es eine Abweichung mit einem Brandschutzkonzept/);assert.match(glatt(await s.erg('barriere').innerText()),/^Barrierefrei: nicht verlangt/);
    // Die eine Frage, die bleibt, entscheidet über die Drehleiter.
    assert.match(glatt(await f.locator('.vs-fragen').innerText()),/^Eine Frage bleibt .*Brüstung.* Davon hängt ab: Zweiter Rettungsweg\./);assert.deepEqual(s.fehler,[]);await s.foto('baurecht-villa');
  }finally{await s.ctx.close()}
});
test('In einer großen Stadt Bayerns fragt die Seite zuerst, was die Umgebung prägt: Davon hängt ab, ob vor den Wänden 1 H oder 0,4 H gilt',async()=>{
  const v=structuredClone(VILLA),h=v.haeuser[0];Object.assign(h.werte,{hoehe:6.4,summe:430});h.belege.hoehe={s:3,z:'+6,40'};h.belege.summe={s:4,z:'Summe 430,00 m2'};h.belege.garage={s:1,z:'Tiefgarage 36,50 m2'};delete h.hoehen;v.ort={adresse:'Am Markt 1, 80331 München',land:'BY',s:1,z:'80331 München'};
  const s=await seite(grund([angabe('ort',{adresse:'Am Markt 1, 80331 München'}),angabe('haus_gelesen',v)]),{viewport:{width:390,height:844}}),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 3$/);assert.match(glatt(await f.locator('.vs-fragen').innerText()),/Prägen Gebäude der Klassen 1 bis 3 die nähere Umgebung\? ja nein, größere Davon hängt ab: Abstandsflächen\. Häuser, deren oberster Fußboden höchstens 7 m über dem Gelände liegt\. Dann gilt vor den Wänden 1 H statt 0,4 H\./);
    // Weil niemand weiß, ob es frei steht, nennt der Ausblick beide Klassen.
    await f.locator('.vs-hebel summary').click();assert.equal(glatt(await f.locator('.vs-hebel p').first().innerText()),'Klasse 2 (steht es frei: 1), wenn das Haus ohne Keller höchstens 400 m² Brutto-Grundfläche hätte, also 30 m² weniger Fläche.');
    assert.equal(glatt(await s.fakt('gross').locator('b').first().innerText()),'ja');assert.equal(await s.fakt('garage').locator('.vs-was').first().innerText(),'Tiefgarage, Nutzfläche');
    await s.alle();assert.match(glatt(await s.erg('abstand').innerText()),/^Abstandsflächen: 1 H oder 0,4 H(?: Offen)? Die Stadt hat mehr als 250 000 Einwohner\. Prägen Gebäude der Klassen 1 bis 3 die nähere Umgebung, gilt 1 H, mindestens 3 m, vor bis zu zwei Wänden von höchstens 16 m Länge 0,5 H; sonst 0,4 H, mindestens 3 m\. Vor einer 8 m hohen Wand sind das 8 m oder 3,20 m\./);
    await f.locator('.vs-fragen [data-feld=umgebung][data-wert=ja]').click();await s.melde('Gespeichert');await s.alle();assert.match(glatt(await s.erg('abstand').innerText()),/^Abstandsflächen: 1 H, mindestens 3 m /);assert.deepEqual(await s.eigen(),{umgebung:true});assert.equal(await f.locator('.vs-fragen',{hasText:'nähere Umgebung'}).count(),0);
    assert.ok(await s.breit()<=0);assert.deepEqual(s.fehler,[]);await s.foto('baurecht-stadt');
  }finally{await s.ctx.close()}
});
test('Ein Mietshaus am Hang: Das Gartengeschoss sagt, wie tief das Gelände auf einer Seite liegt; entscheidet das über die Klasse, bleibt sie offen, und danach fragt die Seite zuerst',async()=>{
  const v=structuredClone(VILLA),h=v.haeuser[0];h.name='Haus 1';h.kurz='Mehrfamilienhaus mit vier Wohnungen';h.werte={nutzung:'wohnen',wohnungen:4,einheiten:4,summe:780,hoehe:5.9,geschosse:3,plan:'ja'};
  h.belege={'nutzung.wohnen':h.belege['nutzung.wohnen'],wohnungen:{s:4,z:'4 Wohnungen'},summe:{s:4,z:'Summe 780 m2'},hoehe:{s:2,z:'+5,90',u:1,t:3.1,h:'Das Gelände ist nicht beschriftet; gerechnet ist ab dem Fußboden des Erdgeschosses. GG liegt 3,10 m tiefer: Auf seiner Seite reicht das Gelände bis dorthin'},geschosse:{s:2,z:'+5,90',m:1,h:'Ohne GG: Es zählt dazu, wenn seine Decke im Mittel mehr als 1,40 m über dem Gelände liegt'}};
  h.hoehen={geschosse:[{n:'GG',e:-1,b:-3.1,h:1},{n:'EG',e:0,b:0},{n:'OG',e:1,b:3},{n:'DG',e:2,b:5.9}]};
  const s=await seite(grund([ORT,angabe('haus_gelesen',v)]),{viewport:{width:390,height:844}}),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 3 oder 4$/);assert.match(glatt(await f.locator('.vs-fazit').innerText()),/^Das Gartengeschoss liegt 3,10 m tiefer als das Erdgeschoss, auf seiner Seite also auch das Gelände\. Liegt es im Mittel mehr als 1,10 m unter dem Erdgeschoss, ist es Klasse 4, sonst Klasse 3\./);
    assert.match(glatt(await f.locator('.vs-fragen').innerText()),/Wie hoch liegt der oberste Fußboden über dem Gelände\?/);assert.equal(await f.locator('.vs-fragen input').first().inputValue(),'','die Höhe ab dem Erdgeschoss ist keine Antwort');
    assert.equal(glatt(await s.fakt('hoehe').locator('b').first().innerText()),'5,90 m über dem Erdgeschoss, die Höhe des Geländes fehlt');const g=s.fakt('geschosse');await g.locator('summary').click();assert.deepEqual((await g.locator('.vs-hoehen li').allInnerTexts()).map(glatt),['DG +5,90 m','OG +3,00 m','EG ±0,00 m','GG, auf einer Seite auf Höhe des Gartens −3,10 m']);
    await f.locator('.vs-fragen input').first().fill('7,6');await f.locator('.vs-fragen input').first().press('Enter');await s.melde('Gespeichert');await s.klasse(/^Gebäudeklasse 4$/);assert.deepEqual(await s.eigen(),{hoehe:7.6});await s.alle();assert.match(glatt(await s.erg('klasse').innerText()),/4 Wohnungen mit zusammen 780 m²\. Klasse 5 wäre es nur mit einer Wohnung von mehr als 400 m²\./);assert.doesNotMatch(glatt(await f.locator('.vs-projekt').innerText()),/größte (?:Nutzungs)?einheit\?/i);
    assert.ok(await s.breit()<=0);assert.deepEqual(s.fehler,[]);await s.foto('baurecht-hang');
  }finally{await s.ctx.close()}
});
test('Passt ±0,00 nicht zum Gelände, steht der Widerspruch oben; fehlt das Gelände, sagt die Seite, ab wann es eine andere Klasse wäre',async()=>{
  const v=structuredClone(VILLA),h=v.haeuser[0];Object.assign(h.werte,{hoehe:6.4,summe:451});h.belege.hoehe={s:3,z:'+6,40',u:1,h:'Gerechnet ab dem Fußboden des Erdgeschosses'};h.hoehen={geschosse:h.hoehen.geschosse,meer:410,wider:{null:410,gelaende:411.2,s:1,z:''},keller:1};
  const s=await seite(grund([ORT,angabe('haus_gelesen',v)]),{viewport:{width:390,height:844}}),{f}=s;
  try{
    await s.klasse(/^Gebäudeklasse 3$/);const t=glatt(await f.locator('.vs-fazit').innerText());assert.match(t,/Der Höhenbezug passt noch nicht: ±0,00 liegt laut Plan auf 410,00 m, das Gelände laut Vermessung auf 411,20 m\./);assert.match(t,/Liegt das Gelände im Mittel mehr als 0,60 m unter dem Erdgeschoss, ist es Klasse 5/);
    assert.match(glatt(await s.fakt('hoehe').locator('b').first().innerText()),/^6,40 m über dem Erdgeschoss, die Höhe des Geländes fehlt$/);await s.fakt('hoehe').locator('summary').click();assert.deepEqual((await s.fakt('hoehe').locator('.vs-hoehen li').allInnerTexts()).map(glatt),['±0,00 laut Plan 410,00 m ü. NHN','Gelände laut Vermessung 411,20 m ü. NHN']);
    assert.ok(await s.breit()<=0,'am Telefon ragt nichts hinaus');assert.deepEqual(s.fehler,[]);await s.foto('baurecht-hoehenbezug');
  }finally{await s.ctx.close()}
});
test('Fehlt nur die Höhe, steht trotzdem da, was nicht an ihr hängt; gefragt wird zuerst nach ihr, und die Seite sagt, was auf sie wartet',async()=>{
  const w=structuredClone(WOHNEN);w.haeuser=[w.haeuser[1]];w.ort={adresse:'Seestraße 12, 82319 Starnberg',land:'BY',s:1,z:'x'};delete w.haeuser[0].werte.hoehe;delete w.haeuser[0].belege.hoehe;w.haeuser[0].werte.plan='ja';w.haeuser[0].belege.plan={s:1,z:'x'};
  const zeile=(paket,ergebnis)=>({project_id:P,haus:'',paket,ergebnis,version:'baurecht-4',spur:'a.b',geprueft_am:'2026-12-28T08:00:00Z',fehler:null}),db=grund([ORT,angabe('haus_gelesen',w)],{office_baurecht:[zeile('vorab',{v:1,vorgabe:true,land:'BY',phase:'LPH3',anzahl:9,pakete:[{id:'grundstueck',name:'Grundstück',regeln:9}],nicht:[],wartet:['rettung','bauteile','treppen'],offen:[]}),zeile('grundstueck',{v:1,punkte:[{r:['gruen/by-baybo:7/3'],t:'Spielplatz',h:'Mit acht Wohnungen braucht das Haus einen Spielplatz, wenn die Gemeinde es verlangt.',st:'beachten',wer:'buero',ph:'LPH3',g:'mittel'}],gerechnet:[],bedingt:[],fraglich:[],nicht:[],stellen:{}})]});
  const s=await seite(db,{antwort:{status:'aktuell',pakete:[],offen:[],vorab:null}}),{f}=s;
  try{
    await f.locator('.vs-klasse',{hasText:'Gebäudeklasse'}).waitFor();assert.equal(glatt(await f.locator('.vs-klasse').innerText()),'Gebäudeklasse 3 bis 5');assert.match(glatt(await f.locator('.vs-fazit').innerText()),/^Sie folgt aus der Höhe des obersten Fußbodens, und die steht in keinem Plan\. Rettungswege, Bauteile und Treppen liest das Office, sobald sie feststeht; alles andere steht schon hier\.$/);
    assert.equal(glatt(await f.locator('.vs-fragen li b').first().innerText()),'Wie hoch liegt der oberste Fußboden über dem Gelände?');assert.match(glatt(await f.locator('.vs-fragen li small').first().innerText()),/^Davon hängt ab: Gebäudeklasse, Rettungswege und Bauteile\./);
    await s.alle();assert.match(glatt(await f.locator('.br-teil').first().innerText()),/Mit acht Wohnungen braucht das Haus einen Spielplatz/);assert.deepEqual(s.fehler,[]);await s.foto('baurecht-ohne-hoehe');
  }finally{await s.ctx.close()}
});
test('Ohne Unterlagen beginnt es mit wenigen Fragen; ohne Land fragt es zuerst danach, statt eines anzunehmen',async()=>{
  const s=await seite(grund([]),{antwort:{status:'leer',gelesen:null,stellen:0},viewport:{width:390,height:844}}),{f,page}=s;
  try{
    await f.locator('.vs-klasse',{hasText:'Was gilt, sagt das Land'}).waitFor();await f.locator('[data-vp-land]').waitFor();assert.equal(await f.locator('.br-teil').count(),0,'nichts gilt, bevor das Land feststeht');assert.match(glatt(await f.locator('[data-vp-stand]').innerText()),/^In diesem Projekt liegt noch nichts, was über das Haus Auskunft gibt\./);
    await f.locator('[data-vp-land]').selectOption('BY');await f.locator('.vs-klasse',{hasText:'Gebäudeklasse noch offen'}).waitFor();assert.deepEqual((await f.evaluate(()=>window.__db.office_projekt_angaben)).find(a=>a.schluessel==='ort').wert,{land:'BY'});
    // Beim ersten Öffnen liest das Office kurz; solange stehen keine Fragen da.
    let fragen=[];for(let n=0;n<100&&fragen.length<5;n++){fragen=await f.locator('.vs-fragen li>b').allInnerTexts();if(fragen.length<5)await page.waitForTimeout(50)}
    assert.deepEqual(fragen,['Was wird gebaut?','Wie hoch liegt der oberste Fußboden über dem Gelände?','Wie viele oberirdische Geschosse hat das Haus?','Wie viele Wohnungen hat das Haus?','Hält der Entwurf den Bebauungsplan ein, oder gibt es keinen?']);assert.equal(await s.breit(),0);await s.foto('baurecht-leer');
    await f.locator('.vs-wahl [data-wert=wohnen]').click();await f.waitForFunction(()=>!/Was wird gebaut/.test(document.querySelector('.vs-fragen')?.innerText||'Was wird gebaut'));const eins=f.locator('[data-vp-form=hoehe]');await eins.locator('input').fill('9,8');await eins.getByRole('button').click();await s.klasse(/^Gebäudeklasse 4 oder 5$/);assert.match(glatt(await f.locator('.vs-fragen').innerText()),/Wie groß ist die größte Nutzungseinheit\?/);assert.deepEqual(await s.eigen(),{nutzung:'wohnen',nutzungen:[],hoehe:9.8});assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  // Fehlt einmal der Wortlaut der Bauordnung: Das Haus steht da, gerechnet wird nicht.
  const db=grund([angabe('ort',{adresse:'Musterweg 3, 66111 Saarbrücken'}),angabe('haus_gelesen',MUSEUM)]),n=await seite({...db,office_vorschriften:db.office_vorschriften.filter(v=>v.id!=='sl-lbo')});try{await n.f.locator('.vs-oben',{hasText:'Für das Saarland hat das Office die Bauordnung gerade nicht im Wortlaut'}).waitFor();assert.equal(await n.f.locator('.vs-fakt').count(),6);assert.deepEqual(n.fehler,[])}finally{await n.ctx.close()}
});

test('Wer nicht im Projektteam ist, ändert nichts und erfährt es; gedruckt steht da, was gilt und worauf es beruht',async()=>{
  const s=await seite(grund([ORT,angabe('haus_gelesen',MUSEUM)])),{f,page}=s;
  try{
    await s.klasse(/Sonderbau/);await f.evaluate(()=>{const sb=window.MINDS_SUPABASE,von=sb.from.bind(sb);sb.from=t=>{const q=von(t);if(t==='office_projekt_angaben')q.upsert=()=>({select:async()=>({data:null,error:{message:'row-level security'}})});return q}});
    const h=s.fakt('hoehe');await h.locator('summary').click();await h.locator('input').fill('7,4');await h.locator('input').press('Enter');await s.melde('Nicht gespeichert. Das kann nur, wer im Projektteam ist.');await s.klasse(/^Gebäudeklasse 3, Sonderbau$/);assert.match(glatt(await h.locator('summary').innerText()),/3,60 m/);
    await page.emulateMedia({media:'print'});for(const x of ['.vs-ergaenzen','[data-vp-stand]','.br-links','[data-fakt=hoehe]>div'])assert.equal(await f.locator(x).first().isVisible(),false,x);assert.equal(await f.locator('[data-fakt=hoehe] summary').isVisible(),true);await s.foto('baurecht-druck');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
  for(const width of [390,360]){const t=await seite(grund([ORT,angabe('haus_gelesen',MUSEUM)]),{viewport:{width,height:844},reiter:true});try{await t.klasse(/Sonderbau/);for(const k of ['nutzung','hoehe','groesste'])await t.fakt(k).locator('summary').click();assert.equal(await t.breit(),0);const y=await t.f.locator('.vs-wege button').evaluateAll(l=>l.map(e=>Math.round(e.getBoundingClientRect().top)));assert.equal(new Set(y).size,1);await t.foto('baurecht-telefon-'+width);assert.deepEqual(t.fehler,[])}finally{await t.ctx.close()}}
});
