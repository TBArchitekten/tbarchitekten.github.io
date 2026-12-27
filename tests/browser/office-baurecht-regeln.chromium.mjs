// Chromium: Was das Baurecht für ein Haus heißt (26.12.2026). Das Office hat die Regeln schon gelesen: Wer den Reiter öffnet, sieht, was jetzt zu klären ist, die
// eine Frage, an der am meisten hängt, was für dieses Haus gilt und was es nicht betrifft; hakt ab, antwortet, legt eine Aufgabe an. Erfundenes Projekt; der
// Wortlaut ist ein Auszug des amtlichen. Supabase und die Funktion, die liest, sind im Speicher nachgebaut: kein Netz, kein Modell. FOTOS=<Ordner> für Bilder.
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
const STELLEN={1:{art:'dokument',id:'f1',name:'GR_OG_001 Grundriss OG.pdf',stelle:'Seite 1',am:'2026-12-01'},3:{art:'dokument',id:'f3',name:'SN_AA_001 Schnitt A-A.pdf',stelle:'Seite 2',am:'2026-12-01'},5:{art:'wissen',id:'w5',name:'Projektwissen · Festlegungen der Bauherrschaft',am:'2026-12-10'}};
/* Ein kleines Museum am See: zwei Geschosse, ein Saal, ein Café */
const MUSEUM={version:'haus-lesen-2',am:'2026-12-28T07:40:00Z',aus:31,spur:'x',haeuser:[{name:'Haus am Hang',kurz:'Ausstellungsgebäude mit Café',massnahme:'neubau',werte:{nutzung:'ausstellung',nutzungen:['gast','versammlung'],mengen:{gast:48,versammlung:180},hoehe:3.6,geschosse:2,summe:1480,groesste:1480,einheiten:1},belege:{hoehe:{s:3,z:'OK FFB OG +523,40'},geschosse:{s:3,z:'EG OG'},summe:{s:1,z:'1.480,0 m²'},groesste:{s:1,z:'1.480,0 m²'},einheiten:{s:1,z:'Museum'},'nutzung.ausstellung':{s:1,z:'Ausstellung I'},'mengen.versammlung':{s:5,z:'höchstens 180 Besucher'},'mengen.gast':{s:5,z:'48 Plätze'}},namen:{ausstellung:'Ausstellung',gast:'Café',versammlung:'Veranstaltungen'}}],
  projekt:[{thema:'denkmal',satz:'Das Nachbarhaus steht unter Denkmalschutz.',stand:'offen',s:5,z:'steht unter Denkmalschutz'}],ort:{adresse:'Seestraße 12, 82319 Starnberg',land:'BY',s:1,z:'82319 Starnberg'},phase:{lph:'LPH3',s:1,z:'LPH 3'},stellen:STELLEN};
const pu=(r,t,h,st,ph,g,mehr={})=>({r:[].concat(r),t,h,st,ph,g,wer:'buero',...mehr}),am='2026-12-28T07:55:00Z',zeile=(paket,e)=>({project_id:P,haus:'',paket,spur:'a.b',version:'baurecht-1',geprueft_am:am,fehler:null,ergebnis:{v:1,punkte:[],gerechnet:[],bedingt:[],fraglich:[],nicht:[],stellen:STELLEN,anders:[],...e}});
const RETTUNG=zeile('rettung',{punkte:[
  pu(['rettungsweg/by-baybo:31/1','rettungsweg/by-baybo:31/2'],'Zweiter Rettungsweg aus dem Obergeschoss','Aus dem OG führt bisher nur eine Treppe ins Freie. Für den Saal mit 180 Personen genügt die Leiter der Feuerwehr nicht.','widerspricht','LPH3','hoch',{w:'Im OG liegen Aufenthaltsräume',b:[{s:1,z:'Treppe 1, einzige Verbindung EG–OG'}],sch:'Zweite Treppe im Grundriss OG festlegen und mit dem Brandschutzkonzept abstimmen',wer:'brandschutz'}),
  pu(['treppenraum/by-baybo:33/1','treppenraum/by-baybo:33/3'],'Offene Treppe im Foyer','Eine notwendige Treppe braucht einen eigenen Treppenraum mit Ausgang ins Freie; die offene Treppe zählt deshalb nur zusätzlich.','offen','LPH3','hoch',{b:[{s:5,z:'offene Treppe im Foyer'}],sch:'Entscheiden, welche Treppe die notwendige ist',wer:'brandschutz'}),
  pu('rettungsweg/by-baybo:33/2','Wege zum Treppenraum','Von jeder Stelle im OG sind es höchstens 35 m bis zum Treppenraum oder ins Freie.','eingehalten','LPH3','mittel',{b:[{s:1,z:'Fluchtweg 28,40 m'}]}),
  pu(['treppenraum/by-baybo:33/4/2','treppenraum/by-baybo:33/6/1'],'Wände und Türen des Treppenraums','Wände feuerhemmend; Türen zu Keller und Ausstellung feuerhemmend, rauchdicht und selbstschließend.','beachten','LPH3','mittel'),
  pu('treppenraum/by-baybo:33/8','Rauchableitung im Treppenraum','Ein Fenster mit 0,50 m² je Geschoss oder oben eine Öffnung mit 1 m².','beachten','LPH4','niedrig')],bedingt:[{r:['rettungsweg/by-baybo:35/4'],w:'Wenn der zweite Rettungsweg über ein Fenster führt',d:'Es ist mindestens 0,60 m breit und 1 m hoch, die Brüstung höchstens 1,20 m.'}],
  gerechnet:[{r:['gebaeudeklasse/by-baybo:2/3','gebaeudeklasse/by-baybo:2/3/1','gebaeudeklasse/by-baybo:2/3/2','gebaeudeklasse/by-baybo:2/3/3','gebaeudeklasse/by-baybo:2/3/4'],e:'klasse'}],nicht:[{r:['flur/by-baybo:34/5','flur/by-baybo:34/5/1'],g:'Das Haus hat keinen Laubengang'}]});
const TREPPEN=zeile('treppen',{punkte:[pu(['aufzug/by-baybo:37/4','aufzug/by-baybo:37/5'],'Aufzug für Besucher','Der Aufzug erreicht beide Geschosse stufenlos; die Kabine ist 1,10 × 1,40 m groß, die Tür 0,90 m breit.','eingehalten','LPH3','mittel',{b:[{s:1,z:'Aufzug 1,10 × 1,40'}]}),pu(['umwehrung/by-baybo:36/1','umwehrung/by-baybo:36/2/1'],'Geländer an Treppe und Luftraum','Wo es mehr als 0,50 m tief hinuntergeht, steht ein Geländer; weil Kinder ins Haus kommen, lässt es sich nicht leicht überklettern.','beachten','LPH3','mittel'),
  pu('barrierefrei/by-baytb:anlage-a-4-2-2bay//1','Barrierefreie Toilette','Mindestens eine Toilette für Besucher ist barrierefrei.','offen','LPH3','mittel',{sch:'Im Grundriss EG eine barrierefreie Toilette vorsehen'}),pu('treppe/by-baybo:32/6','Handlauf','Ein fester Handlauf an jeder Treppe.','beachten','LPH5','niedrig')],
  fraglich:[{r:['aufzug/by-baybo:37/1','aufzug/by-baybo:37/3'],a:'andere',f:'Bekommt der Aufzug einen eigenen Schacht?',wv:'Schachtwände und Rauchableitung',wo:'im Grundriss',ges:1,such:[]}],nicht:[{r:['aufzug/by-baybo:37/4/1','treppe/by-baytb:anlage-a-4-2-1/2','treppe/by-baytb:anlage-a-4-2-1/3'],g:'Das Haus ist ein Neubau'}]});
const VERFAHREN=zeile('verfahren',{punkte:[pu(['nachweise/by-baybo:62a/2/1'],'Kriterienkatalog','Die Tragwerksplanung füllt den Kriterienkatalog aus; er sagt, ob der Nachweis bescheinigt wird.','offen','LPH4','mittel',{sch:'Kriterienkatalog beauftragen',wer:'tragwerk'}),pu('bauvorlagen/by-bauvorlv:7/2','Lageplan','Der Lageplan ist nicht kleiner als 1:1000.','beachten','LPH4','niedrig')],nicht:[{r:['verfahrensfrei/by-baybo:57/1/2'],g:'Das Haus ist nicht verfahrensfrei'}]});
const VORAB=(mehr={})=>({v:1,haus:'',vorgabe:true,land:'BY',recht:'r',tag:'2027-01-28',anzahl:46,pakete:[{id:'rettung',name:'Einordnung und Rettungswege',regeln:18},{id:'treppen',name:'Treppen, Aufzug, Barrierefreiheit',regeln:14},{id:'verfahren',name:'Genehmigung und Nachweise',regeln:4}],nicht:[{g:'Im Haus gibt es keine Wohnungen.',r:['wohnung/by-baybo:46/1','wohnung/by-baybo:46/2']},{g:'Gilt nur in anderen Gebäudeklassen.',r:['tragwerk/by-baybo:25/1','tragwerk/by-baybo:25/1/1']}],ohne:[],offen:[],...mehr});
const vorab=(mehr={})=>({project_id:P,haus:'',paket:'vorab',spur:'v',version:'baurecht-1',geprueft_am:am,fehler:null,ergebnis:VORAB(mehr)});
const angabe=(schluessel,wert)=>({project_id:P,schluessel,wert}),grund=(mehr={})=>({office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'}],office_projekt_angaben:[angabe('ort',{adresse:'Seestraße 12, 82319 Starnberg'}),angabe('haus_gelesen',MUSEUM)],office_projektdokumente:[],office_projektdokument_zeilen:[],office_machbarkeiten:[],isabella_tasks:[],office_baurecht_entscheide:[],office_projekt_fragen:[{id:'q1',project_id:P,schluessel:'baurecht:w:rechnung-vstaettv',status:'offen',antwort_quelle:null},{id:'q2',project_id:P,schluessel:'baurecht:offen',status:'offen',antwort_quelle:null}],
  office_baurecht:[vorab(),RETTUNG,TREPPEN,VERFAHREN],minds_work_files:[{id:'f1',name:'GR_OG_001 Grundriss OG.pdf',storage_path:'plaene/og.pdf'}],office_terminplan_instances:[{id:'t1',project_id:P,phase:'LPH3',is_archived:false,updated_at:'2026-11-20T10:00:00Z',state:{project:{}}}],
  office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z',fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null}))),...mehr});
/* stand: was die Funktion auf «stand» sagt; pruefe: je Paket, was sie liefert */
async function seite(db,{stand={fehlt:'',haus:'',vorab:VORAB(),offen:[]},pruefe={},viewport={width:1280,height:900},reiter=false,adresse='&pruefen=1',warte=30}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,deviceScaleFactor:viewport.width<500?2:1,timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.install({time:new Date('2026-12-28T09:00:00+01:00')});await page.clock.resume();
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fixtures/fake-supabase-db.js',import.meta.url),'utf8')}));await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.addInitScript(([d,st,pr,w])=>{window.__db0=d;window.__fehlt0=[];window.__fakeRpc={office_vorschriften_suchen:async()=>({data:[],error:null})};window.__ki=[];window.__stand=st;window.__pruefe=pr;window.__fakeFn={'office-baurecht-ai':async b=>{window.__ki.push(b);await new Promise(r=>setTimeout(r,w));
    if(b.action==='lesen')return {data:{status:'aktuell'},error:null};if(b.action==='stand')return {data:window.__stand,error:null};const x=window.__pruefe[b.paket];return x==='fehler'?{data:null,error:{message:'zu'}}:x?{data:{status:'geprueft',zeile:x},error:null}:{data:{status:'laeuft'},error:null}}}},[db,stand,pruefe,warte]);
  const url='http://localhost:'+server.address().port+'/vorschriften.html?projekt='+P+adresse;let f=page;
  if(reiter){await page.route('**/rahmen.html',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><iframe name="t" src="'+url.replace(/&/g,'&amp;')+'" style="border:0;width:100vw;height:100vh;display:block"></iframe>'}));await page.goto(url.replace(/vorschriften.*/,'rahmen.html'));f=page.frames().find(x=>x.name()==='t')}else await page.goto(url);
  await f.locator('.vs-inhalt h2').first().waitFor({state:'attached'});
  return {ctx,page,f,fehler,db:t=>f.evaluate(t=>window.__db[t],t),ki:()=>f.evaluate(()=>window.__ki),melde:t=>f.locator('[data-melde]',{hasText:t}).waitFor(),foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:!reiter}):null,breit:()=>f.evaluate(()=>document.documentElement.scrollWidth-innerWidth)};
}
const glatt=t=>t.replace(/\s+/g,' ').trim();

const titel=l=>l.locator('.br-kopf>b').allInnerTexts(),auf=async(f,k)=>{const d=f.locator('[data-br-auf="'+k+'"]');if(!await d.evaluate(e=>e.open))await d.locator('>summary').click();return d};

test('Wer den Reiter öffnet, sieht zuerst, was jetzt zu klären ist; das Übrige steht in seinem Bereich, mit Zahl und Zeichen; gelesen wird nichts noch einmal',async()=>{
  const s=await seite(grund()),{f}=s;
  try{
    await f.locator('.br-jetzt').waitFor();assert.equal(glatt(await f.locator('.vs-klasse').innerText()),'Gebäudeklasse 3, Sonderbau');assert.equal(glatt(await f.locator('.vs-fazit').innerText()),'Baugenehmigungsverfahren. Der Brandschutznachweis wird geprüft oder bescheinigt. Ob die Versammlungsstättenverordnung gilt, steht noch nicht fest.');
    // Was den Entwurf ändern kann, steht vorn; der nächste Schritt steht dabei, mit dem, der ihn tut.
    assert.deepEqual(await titel(f.locator('.br-jetzt')),['Zweiter Rettungsweg aus dem Obergeschoss','Offene Treppe im Foyer','Barrierefreie Toilette']);assert.deepEqual(await f.locator('.br-jetzt .vs-zeichen').allInnerTexts(),['Widerspruch','Offen','Offen']);
    assert.equal(glatt(await f.locator('.br-jetzt em').first().innerText()),'Nächster Schritt, Brandschutzplanung: Zweite Treppe im Grundriss OG festlegen und mit dem Brandschutzkonzept abstimmen.');assert.equal(glatt(await f.locator('.br-jetzt em').last().innerText()),'Nächster Schritt: Im Grundriss EG eine barrierefreie Toilette vorsehen.');
    // Keine Liste von Themen und keine Regel, die das Haus nicht betrifft
    assert.equal(await f.locator('.vs-phase').count(),0);assert.deepEqual((await f.locator('.br-gruppe>summary').allInnerTexts()).map(glatt),['Grundstück und Nachbarn 1','Einordnung und Rettungswege 1 offen 8','Bauteile und Brandschutz 2','Treppen, Aufzug, Barrierefreiheit 4','Räume, Schall und Energie 1','Genehmigung und Nachweise 1 offen 3','Im Bauantrag 3','In der Ausführungsplanung 1','Nur, wenn es dazu kommt 1','Betrifft dieses Haus nicht 10','Nachmessen und Fristen']);
    assert.equal(glatt(await f.locator('.br-bilanz').innerText()),'46 Regeln gelesen: 21 gelten hier, 1 nur unter einer Bedingung, 2 hängen an einer Antwort, 10 betreffen das Haus nicht. Zuletzt geprüft am 28.12.2026, 08:55.');
    const w=await auf(f,'bedingt');assert.equal(glatt(await w.locator('.br-punkt').innerText()),'Wenn der zweite Rettungsweg über ein Fenster führt Es ist mindestens 0,60 m breit und 1 m hoch, die Brüstung höchstens 1,20 m.');
    // Ein Bereich: was gerechnet ist, dann was gelesen ist, in derselben Form
    const r=await auf(f,'g:rettung');assert.deepEqual((await titel(r)).map(glatt),['Gebäudeklasse: 3','Sonderbau: ja','Versammlungsstättenverordnung: die Raumgröße entscheidet','Zweiter Rettungsweg: ohne Drehleiter möglich','Weg bis zum Treppenraum: höchstens 35 m','Treppenraum: eigener Treppenraum','Wände und Türen des Treppenraums','Wege zum Treppenraum']);assert.equal(await r.locator('.ist-gut .vs-zeichen').innerText(),'Eingehalten');
    // Was es nicht betrifft: der Grund, und erst auf Wunsch die Sätze
    const n=await auf(f,'nicht');assert.deepEqual((await n.locator('.br-grund>summary').allInnerTexts()).map(glatt),['Das Haus ist ein Neubau. 3','Das Haus hat keinen Laubengang. 2','Im Haus gibt es keine Wohnungen. 2','Gilt nur in anderen Gebäudeklassen. 2','Das Haus ist nicht verfahrensfrei. 1']);await auf(f,'n:0');await n.locator('.br-grund ul').first().waitFor();assert.match(glatt(await n.locator('.br-grund li').first().innerText()),/^Nicht bei Aufstockung für Wohnraum, wenn der Aufwand unverhältnismäßig wäre\. Art\. 37 Abs\. 4 BayBO$/);
    await f.waitForFunction(()=>window.__ki.length===2);assert.deepEqual((await s.ki()).map(x=>x.action),['lesen','stand']);assert.deepEqual((await s.ki())[1],{project_id:P,haus:'',action:'stand'});await s.foto('baurecht-regeln-breit');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Der letzte Blick fasst zusammen: ein Satz, das Wichtigste zuerst, dieselbe Sache einmal; geordnet wird, sobald alle Bereiche gelesen sind',async()=>{
  const gesamt={v:1,satz:'Am zweiten Rettungsweg aus dem Saal hängen Grundriss und Brandschutzkonzept.',klaeren:[{p:[],e:'vstaettv',st:'widerspricht',t:'Versammlungsstättenverordnung',h:'Festgelegt ist, dass sie nicht gilt. Es zählt aber die Fläche der Räume, nicht die Zahl der Gäste.',sch:'Veranstaltungsräume im Grundriss festlegen',wer:'brandschutz'},{p:['treppenraum/by-baybo:33/1','rettungsweg/by-baybo:31/1'],t:'Zwei Rettungswege aus dem Saal',h:'Die offene Treppe zählt nicht; aus dem OG braucht es zwei Wege ins Freie.',sch:'Zweite Treppe festlegen',wer:'brandschutz'}],einfach:['barrierefrei/by-baytb:anlage-a-4-2-2bay//1'],fragen:[],neben:['aufzug/by-baybo:37/1']};
  const s=await seite(grund(),{stand:{fehlt:'',haus:'',vorab:VORAB(),offen:[],gesamt:{status:'haus',ruht:false}},pruefe:{gesamt:{paket:'gesamt',ergebnis:gesamt,geprueft_am:am}}}),{f}=s;
  try{
    await f.locator('.br-satz').waitFor();assert.equal(await f.locator('.br-satz').innerText(),gesamt.satz);assert.deepEqual(await titel(f.locator('.br-jetzt')),['Versammlungsstättenverordnung','Zwei Rettungswege aus dem Saal']);
    // Was die Rechnung gegen eine Festlegung hält: was das Projekt dazu sagt, und die Stelle
    const v=f.locator('.br-jetzt .br-punkt').first();assert.equal(await v.locator('.vs-zeichen').innerText(),'Widerspruch');await v.locator('.br-kopf').click();assert.match(glatt(await v.innerText()),/VStättV/);await s.foto('baurecht-regeln-widerspruch');await v.locator('[data-wert=erledigt]').click();await s.melde('Erledigt.');assert.deepEqual((await s.db('office_baurecht_entscheide')).map(x=>[x.regel,x.stand]),[['rechnung/vstaettv','erledigt']]);
    assert.deepEqual((await s.db('office_projekt_fragen')).map(x=>[x.id,x.status]),[['q1','erledigt'],['q2','offen']],'dieselbe Karte in «Braucht Sie» ist damit auch erledigt');
    const p=f.locator('.br-jetzt .br-punkt');assert.equal(await p.locator('.vs-zeichen').innerText(),'Widerspruch');await p.locator('.br-kopf').click();assert.deepEqual((await p.locator('.br-wo button').allInnerTexts()).map(glatt),['Art. 33 Abs. 1 BayBO','Art. 33 Abs. 3 BayBO','Art. 31 Abs. 1 BayBO','Art. 31 Abs. 2 BayBO']);assert.equal(await p.locator('.vs-beleg-zitat').count(),2,'die Belege aus beiden Bereichen');
    // Was sich von selbst ergibt, steht in seinem Bereich; eine Frage nach einem Nebenfall fragt niemanden.
    assert.ok((await titel(await auf(f,'g:treppen'))).includes('Barrierefreie Toilette'));assert.match(glatt(await f.locator('.br-fragen').innerText()),/^Eine Frage bleibt Wie groß ist der größte Raum/);assert.ok((await titel(await auf(f,'bedingt'))).includes('Bekommt der Aufzug einen eigenen Schacht?'));
    await p.locator('[data-wert=erledigt]').click();await s.melde('Erledigt.');assert.equal((await s.db('office_baurecht_entscheide')).length,5);assert.equal(await f.locator('.br-jetzt').count(),0);assert.deepEqual((await s.ki()).filter(x=>x.action==='pruefen').map(x=>x.paket),['gesamt']);await s.foto('baurecht-regeln-gesamt');assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Punkt: der Grund, der Beleg aus dem Plan und der Wortlaut sind einen Tipp entfernt',async()=>{
  const s=await seite(grund()),{f}=s;
  try{
    const p=f.locator('.br-jetzt .br-punkt').first();await p.locator('.br-kopf').click();assert.equal(await p.locator('.br-kopf').getAttribute('aria-expanded'),'true');assert.match(glatt(await p.locator('.br-innen').innerText()),/^Im OG liegen Aufenthaltsräume\. «Treppe 1, einzige Verbindung EG–OG» GR_OG_001 Grundriss OG, Seite 1 öffnen Art\. 31 Abs\. 1 BayBO Art\. 31 Abs\. 2 BayBO Erledigt Trifft nicht zu Als Aufgabe in den Planner$/);
    const w=f.locator('.br-jetzt .br-punkt').nth(1),stelle=w.locator('[data-br=wort]').first();await w.locator('.br-kopf').click();await stelle.click();await w.locator('.vs-wortlaut').waitFor();assert.match(glatt(await w.locator('.vs-wortlaut .vs-text').innerText()),/eigenen, durchgehenden Treppenraum/);assert.ok(await w.locator('.vs-wortlaut mark').count()>0,'der Beleg ist markiert');assert.equal(await stelle.getAttribute('aria-expanded'),'true');await stelle.click();await w.locator('.vs-wortlaut').waitFor({state:'detached'});
    // Zugeklappt bleibt zugeklappt, auch mit der Tastatur
    await p.locator('.br-kopf').focus();await s.page.keyboard.press('Enter');await p.locator('.br-innen').waitFor({state:'detached'});assert.equal(await f.evaluate(()=>document.activeElement?.dataset?.br),'auf');
    // Ein Ergebnis der Rechnung hat seine Stelle auch.
    await auf(f,'g:rettung');const e=f.locator('[data-erg=klasse]');await e.locator('.br-kopf').click();await e.locator('[data-br=wort]').first().click();await e.locator('.vs-wortlaut').waitFor();assert.match(glatt(await e.locator('.br-wo').innerText()),/Art\. 2 Abs\. 3 BayBO/);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Abhaken: Der Punkt geht aus dem Weg und bleibt es für alle; wieder geöffnet steht er an seinem Platz; wer nicht im Team ist, ändert nichts',async()=>{
  const s=await seite(grund()),{f}=s;
  try{
    const offen=f.locator('.br-jetzt .br-punkt');await offen.nth(2).locator('.br-kopf').click();await offen.nth(2).locator('[data-wert=erledigt]').click();await s.melde('Erledigt.');assert.equal(await offen.count(),2);
    assert.deepEqual((await s.db('office_baurecht_entscheide')).map(x=>[x.regel,x.stand,x.bei,x.haus]),[['barrierefrei/by-baytb:anlage-a-4-2-2bay//1','erledigt','offen','']]);const e=await auf(f,'erledigt');assert.equal(glatt(await e.locator('summary').innerText()),'Erledigt und abgelegt 1');await e.locator('.br-kopf').click();await e.getByRole('button',{name:'Wieder öffnen'}).click();await s.melde('Wieder offen.');assert.equal(await offen.count(),3);assert.equal((await s.db('office_baurecht_entscheide'))[0].stand,'offen');
    // Mehrere Regeln, ein Punkt: Jede wird vermerkt.
    await offen.nth(1).locator('.br-kopf').click();await offen.nth(1).locator('[data-wert=nicht]').click();await s.melde('Abgelegt: trifft nicht zu.');assert.equal((await s.db('office_baurecht_entscheide')).filter(x=>x.stand==='nicht').length,2);assert.equal(await e.locator('.vs-zeichen').innerText(),'Trifft nicht zu');
    await f.evaluate(()=>window.__fehlt.add('office_baurecht_entscheide'));await offen.first().locator('.br-kopf').click();await offen.first().locator('[data-wert=erledigt]').click();await s.melde('Nicht gespeichert. Das kann nur, wer im Projektteam ist.');assert.equal(await offen.count(),2);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Als Aufgabe in den Planner: mit dem nächsten Schritt als Titel und der Grundlage; danach führt der Punkt zur Karte',async()=>{
  const s=await seite(grund(),{reiter:true}),{f}=s;
  try{
    await s.page.evaluate(()=>{window.__post=[];addEventListener('message',e=>window.__post.push(e.data))});const p=f.locator('.br-jetzt .br-punkt').first();await p.locator('.br-kopf').click();await p.locator('[data-br=aufgabe]').click();await s.melde('Steht im Planner, noch ohne Namen und Datum.');
    const [t]=await s.db('isabella_tasks');assert.deepEqual([t.title,t.project_id,t.user_id,t.work_status,t.metadata.source,t.metadata.baurecht.regeln],['Zweite Treppe im Grundriss OG festlegen und mit dem Brandschutzkonzept abstimmen',P,ICH,'not_started','baurecht',['rettungsweg/by-baybo:31/1','rettungsweg/by-baybo:31/2']]);assert.equal(t.notes,'Zweiter Rettungsweg aus dem Obergeschoss: Aus dem OG führt bisher nur eine Treppe ins Freie. Für den Saal mit 180 Personen genügt die Leiter der Feuerwehr nicht.\nGrundlage: Art. 31 Abs. 1 BayBO, Art. 31 Abs. 2 BayBO.\nAus: Baurecht.');
    await p.locator('[data-br=karte]').click();await s.page.waitForFunction(()=>window.__post.some(x=>x?.kind==='aufgabe'));assert.deepEqual(await s.page.evaluate(()=>window.__post.find(x=>x?.kind==='aufgabe')),{tbaOfficeTool:'oeffnen',kind:'aufgabe',id:t.id});assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Fragt das Office schon nach dem größten Raum für Veranstaltungen, wartet die Frage der KI nach den Besuchern; danach steht sie da',async()=>{
  const frage={r:['versammlung/by-vstaettv:7/4','technikpruefung/by-sprfv:2/1'],a:'andere',f:'Wie viele Besucher kommen zu einer Vernissage?',wv:'Rettungswege',wo:'im Nutzungskonzept',ges:1,such:[]},liste={pakete:[{id:'rettung',name:'Einordnung und Rettungswege',regeln:18},{id:'nutzung',name:'Besondere Nutzungen',regeln:2}]},stand={fehlt:'',haus:'',vorab:VORAB(liste),offen:[]},pakete=[vorab(liste),RETTUNG,zeile('nutzung',{fraglich:[frage]})],texte=async s=>{const l=[],k=s.f.locator('.br-fragen');await k.waitFor();for(let n=0;n<6;n++){l.push(await k.locator('li b').first().innerText());const w=k.locator('[data-br=spaeter]');if(!await w.count())break;await w.click();await s.page.waitForTimeout(60)}return l};
  const s=await seite(grund({office_baurecht:pakete}),{stand});try{const l=await texte(s);assert.equal(l[0],'Wie groß ist der größte Raum, in dem Veranstaltungen stattfinden?');assert.ok(!l.includes(frage.f),l.join(' | '));assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}
  const db=grund({office_baurecht:pakete});db.office_projekt_angaben.push(angabe('haus',{saal:80}));const u=await seite(db,{stand});try{const l=await texte(u);assert.ok(l.includes(frage.f)&&!l.includes('Wie groß ist der größte Raum, in dem Veranstaltungen stattfinden?'),l.join(' | '));assert.deepEqual(u.fehler,[])}finally{await u.ctx.close()}
});

test('Eine Frage nach der anderen: zuerst, was die Rechnung braucht, dann, woran Regeln hängen; die Antwort gilt für alle, und das Office liest nur, was davon abhängt',async()=>{
  const neu={...TREPPEN,ergebnis:{...TREPPEN.ergebnis,punkte:[...TREPPEN.ergebnis.punkte,pu(['aufzug/by-baybo:37/1','aufzug/by-baybo:37/3'],'Schacht des Aufzugs','Der Aufzug bekommt einen eigenen Schacht mit Rauchableitung.','beachten','LPH3','mittel')],fraglich:[]}};
  const s=await seite(grund(),{pruefe:{treppen:neu}}),{f}=s;
  try{
    const k=f.locator('.br-fragen');await k.waitFor();assert.match(glatt(await k.innerText()),/^Das fehlt noch: 2 Fragen, diese zuerst Wie groß ist der größte Raum, in dem Veranstaltungen stattfinden\?/);assert.equal(await k.locator('li').count(),1);
    // Überspringen heißt nicht beantworten: Die nächste steht da, gespeichert ist nichts. Und was gerade aufgeklappt wurde, bleibt offen, auch wenn im selben Augenblick neu gezeichnet wird.
    assert.deepEqual(await f.evaluate(()=>{const d=()=>document.querySelector('[data-br-auf="g:treppen"]'),a=d();a.querySelector(':scope>summary').click();document.querySelector('.br-fragen [data-br=spaeter]').click();return new Promise(ok=>setTimeout(()=>ok([a.isConnected,d().open]),60))}),[false,true]);await f.locator('[data-br-auf="g:treppen"]>summary').click();
    assert.equal(glatt(await k.innerText()),'Eine Frage bleibt Bekommt der Aufzug einen eigenen Schacht? ja nein Übernehmen Davon hängt ab: Schachtwände und Rauchableitung. Steht im Grundriss. In den Unterlagen hat das Office es nicht gefunden.');assert.equal((await s.db('office_projekt_angaben')).some(a=>a.schluessel==='haus'),false);
    await f.evaluate(v=>{window.__stand={...window.__stand,vorab:v,offen:[{id:'treppen',status:'haus',ruht:false}]}},VORAB());await k.locator('[data-br=antwort][data-wert=ja]').click();await s.melde('Gespeichert, für das ganze Team.');
    const w=(await s.db('office_projekt_angaben')).find(a=>a.schluessel==='haus').wert;assert.deepEqual(Object.values(w.antworten),[{frage:'Bekommt der Aufzug einen eigenen Schacht?',text:'ja',r:['aufzug/by-baybo:37/1','aufzug/by-baybo:37/3']}]);
    await f.waitForFunction(()=>window.__ki.some(x=>x.action==='pruefen'),null,{timeout:8000});assert.deepEqual((await s.ki()).filter(x=>x.action==='pruefen').map(x=>x.paket)[0],'treppen');await (await auf(f,'g:treppen')).locator('.br-kopf',{hasText:'Schacht des Aufzugs'}).waitFor();
    // Die Antwort steht bei dem, worauf es beruht, und lässt sich dort ändern.
    const a=f.locator('.vs-fakt',{hasText:'Bekommt der Aufzug einen eigenen Schacht?'});assert.equal(glatt(await a.locator('summary').innerText()),'Bekommt der Aufzug einen eigenen Schacht? ja im Büro eingetragen');await a.locator('summary').click();await a.locator('input').fill('nein, er steht frei im Foyer');await a.getByRole('button',{name:'Ändern'}).click();await f.waitForFunction(()=>/steht frei im Foyer/.test(JSON.stringify(window.__db.office_projekt_angaben)));
    await f.locator('.vs-fakt',{hasText:'Bekommt der Aufzug'}).getByRole('button',{name:'Antwort entfernen'}).click();await s.melde('Antwort entfernt.');assert.deepEqual((await s.db('office_projekt_angaben')).find(x=>x.schluessel==='haus').wert.antworten,{});assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Zum ersten Mal: Die Seite zeigt, was schon gerechnet ist, und wie weit das Office mit den Regeln ist; was fertig ist, steht sofort da',async()=>{
  const db=grund({office_baurecht:[]}),s=await seite(db,{stand:{fehlt:'',haus:'',vorab:VORAB({anzahl:506}),offen:['rettung','treppen','verfahren'].map(id=>({id,status:'fehlt',ruht:false}))},pruefe:{rettung:RETTUNG,treppen:TREPPEN,verfahren:'fehler'},warte:350}),{f}=s;
  try{
    assert.equal(glatt(await f.locator('.vs-klasse').innerText()),'Gebäudeklasse 3, Sonderbau');const l=f.locator('[data-br-lauf]');await l.waitFor();assert.match(glatt(await l.innerText()),/^Das Office geht die 506 Regeln durch, die für dieses Haus gelten können\. Das dauert ein paar Minuten; die Seite kann geschlossen werden\. \d von 3 Bereichen$/);
    await f.locator('.br-jetzt').waitFor();await l.waitFor({state:'detached'});assert.equal(await f.locator('.br-jetzt .br-punkt').count(),3);assert.equal(glatt(await f.locator('.vs-oben .vs-stand').innerText()),'Ein Teil der Regeln ließ sich gerade nicht prüfen. Das Office versucht es später noch einmal.');assert.match(glatt(await f.locator('.br-bilanz').innerText()),/^506 Regeln, davon noch nicht alle gelesen: /);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Liest das Office gerade im Hintergrund, holt die Seite das Ergebnis nach; wer inzwischen etwas aufgeklappt hat, behält es',async()=>{
  const s=await seite(grund({office_baurecht:[vorab({offen:['treppen']}),RETTUNG,VERFAHREN]}),{stand:{fehlt:'',haus:'',vorab:VORAB(),offen:[{id:'treppen',status:'fehlt',ruht:false}]}}),{f}=s;
  try{
    await f.waitForFunction(()=>window.__ki.some(x=>x.action==='pruefen'));await auf(f,'g:rettung');await f.locator('.br-jetzt .br-kopf').first().click();await f.evaluate(z=>{window.__db.office_baurecht.push(z);window.__stand={...window.__stand,offen:[]}},TREPPEN);await s.page.clock.fastForward(21000);
    await f.locator('.br-jetzt .br-kopf',{hasText:'Barrierefreie Toilette'}).waitFor();assert.equal(await f.locator('[data-br-auf="g:rettung"]').evaluate(d=>d.open),true);assert.equal(await f.locator('.br-jetzt .br-innen').count(),1);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Ein Tipp geht nicht verloren, wenn im selben Augenblick ein Ergebnis kommt: Gezeichnet wird erst nach dem Loslassen',async()=>{
  const s=await seite(grund(),{pruefe:{treppen:{...TREPPEN,ergebnis:{...TREPPEN.ergebnis,punkte:TREPPEN.ergebnis.punkte.slice(0,1),fraglich:[]}}}}),{f}=s;
  try{
    const k=f.locator('.br-fragen');await k.waitFor();await k.locator('[data-br=spaeter]').click();
    await f.evaluate(v=>{const alt=window.__fakeFn['office-baurecht-ai'];window.__fakeFn['office-baurecht-ai']=async b=>{if(b.action==='pruefen')await new Promise(ok=>{window.__los=ok});return alt(b)};window.__stand={...window.__stand,vorab:v,offen:[{id:'treppen',status:'haus',ruht:false}]}},VORAB());
    await k.locator('[data-br=antwort][data-wert=ja]').click();await f.waitForFunction(()=>window.__los);
    const z=f.locator('[data-br-auf="g:rettung"]>summary');await z.scrollIntoViewIfNeeded();const r=await z.boundingBox();await s.page.mouse.move(r.x+r.width/2,r.y+r.height/2);await s.page.mouse.down();
    assert.equal(await f.evaluate(()=>{window.__alt=document.querySelector('[data-br-auf="g:rettung"]');window.__los();return new Promise(ok=>setTimeout(()=>ok(window.__alt.isConnected),200))}),true,'unter dem Finger bleibt alles stehen');
    await s.page.mouse.up();await f.waitForFunction(()=>!window.__alt.isConnected&&document.querySelector('[data-br-auf="g:rettung"]').open);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Am Telefon: eine Spalte ohne Rand, worauf es beruht steht darunter; im Reiter beginnt die Seite mit dem Haus; gedruckt stehen die Bereiche offen da',async()=>{
  const s=await seite(grund(),{viewport:{width:390,height:844},reiter:true}),{f}=s;
  try{
    await f.locator('.br-jetzt').waitFor();for(const k of ['g:rettung','g:treppen','s:LPH4','nicht'])await auf(f,k);await f.locator('.br-jetzt .br-kopf').first().click();assert.ok(await s.breit()<=0);const y=q=>f.locator(q).first().evaluate(e=>e.getBoundingClientRect().top);
    assert.ok(await y('.vs-das-haus')<40,'nichts davor');assert.ok(await y('.vs-klasse')<await y('.br-fragen')&&await y('.br-fragen')<await y('.br-jetzt')&&await y('.br-jetzt')<await y('.br-teil')&&await y('.br-teil')<await y('.vs-grund')&&await y('.vs-grund')<await y('.br-fuss'));assert.equal(await f.locator('.vs-wege').isVisible(),false);
    // Jeder Griff ist groß genug für einen Finger.
    const griffe=await f.locator('.br-kopf,.br-gruppe>summary').evaluateAll(l=>l.filter(e=>e.checkVisibility({contentVisibilityAuto:true})).map(e=>[e.innerText.slice(0,40),e.getBoundingClientRect().height]));assert.ok(griffe.length>10);assert.deepEqual(griffe.filter(([,h])=>h<44),[]);await s.foto('baurecht-regeln-telefon');
    await f.locator('.br-links [data-start]').click();await f.locator('.vs-gruppen').waitFor();assert.equal(await f.locator('.vs-wege').isVisible(),true);await f.locator('.vs-wege [data-pruefen]').click();await f.locator('.br-jetzt').waitFor();
    await f.evaluate(()=>{for(const d of document.querySelectorAll('.br-gruppe[open]'))d.open=false});await f.evaluate(()=>dispatchEvent(new Event('beforeprint')));assert.equal(await f.locator('.br-teil .br-gruppe:not([open])').count(),0);await f.evaluate(()=>dispatchEvent(new Event('afterprint')));assert.equal(await f.locator('.br-teil .br-gruppe[open]').count(),0);assert.deepEqual(s.fehler,[]);
  }finally{await s.ctx.close()}
});

test('Von einem Thema zurück zum Haus: Dort steht, was an diesem Haus dazu gilt, aufgeklappt; ein Maß lässt sich weiter nachrechnen',async()=>{
  const von=async(zu,wo,bereich)=>{const s=await seite(grund(),{adresse:'&pruefen=1&zu='+zu});try{await s.f.locator(wo).waitFor();await s.f.waitForFunction(()=>window.__ki.length>1);assert.equal(await s.f.locator(bereich).evaluate(d=>d.open),true,zu);assert.deepEqual(s.fehler,[])}finally{await s.ctx.close()}};
  await von('barrierefrei','[data-erg=aufzug].ist-gemeint','[data-br-auf="g:treppen"]');await von('umwehrung','.br-punkt.ist-gemeint:has-text("Geländer an Treppe")','[data-br-auf="g:treppen"]');await von('zufahrt','[data-mess=zufahrt].ist-gemeint','.br-messen');
  const s=await seite(grund()),{f}=s;try{await f.locator('.br-messen>summary').click();assert.ok(await f.locator('.br-messen [data-mess]').count()>3);assert.ok(await f.locator('.br-messen [data-frist]').count()>1);await s.foto('baurecht-messen')}finally{await s.ctx.close()}
});
