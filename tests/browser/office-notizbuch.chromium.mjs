// Chromium: das Notizbuch (02.01.2027). Lesen, markieren, kommentieren, mit Sofia sprechen; auf zwei Geräten derselben Person und bei einer Kollegin.
// Der Stand liegt in Node (fixtures/notizbuch-server.mjs), jedes Gerät hat seinen eigenen Browser. Erfundene Texte und Personen, kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {neuerServer,KLIENT} from './fixtures/notizbuch-server.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),require=createRequire(import.meta.url),SAFARI=process.env.SAFARI,FOTOS=process.env.FOTOS;
const paket=n=>{for(const o of [root,process.env.NODE_PATH||'',path.dirname(path.dirname(require.resolve('playwright/package.json')))]){const p=path.join(o,o.endsWith('node_modules')?'':'node_modules',n);if(o&&fs.existsSync(p))return p}return path.dirname(require.resolve(n+'/package.json'))};
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
const web=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);return res.end()}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const ORT='http://127.0.0.1:'+web.address().port+'/',browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();web.close()});
const ICH='11111111-1111-4111-8111-111111111111',BRUNO='22222222-2222-4222-8222-222222222222',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const MITGLIEDER=[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true},{user_id:BRUNO,display_name:'Bruno Muster',role:'member',is_active:true}];
const SCHWELLE=`Eine Tür ist nie nur ein Loch in der Wand. Sie ist der Ort, an dem eine Wand zugibt, dass es auf ihrer anderen Seite weitergeht.

## Die Tiefe

Wer durch eine dünne Wand geht, merkt es kaum. Wer durch eine *tiefe* Wand geht, ist für einen Augenblick nirgends: nicht mehr draußen und noch nicht drinnen. Dieser Augenblick ist die Schwelle.

Man kann ihn nicht zeichnen, nur messen: in Schritten, in Licht, in der Kühle des Steins an der Hand.

> Ein Haus beginnt nicht an seiner Tür, sondern an der Stelle, an der man langsamer geht.

## Was daraus folgt

Darum ist die Frage nach der Tür eine Frage nach der Wand. Eine dünne Wand trennt, eine tiefe Wand verbindet.

- Eine Bank in der Laibung macht aus dem Durchgang einen Ort.
- Eine niedrige Decke vor einem hohen Raum macht den Raum höher.

Und am Ende bleibt ein Gedanke übrig, der sich nicht beweisen lässt: Man erinnert sich an Häuser über ihre Schwellen.`;
const lang=n=>Array.from({length:n},(_,i)=>'Absatz '+(i+1)+': Über Wände, Licht und Maß lässt sich lange schreiben, und dieser Satz tut es noch einmal, damit eine Seite voll wird und jemand darin weiterblättern kann.').join('\n\n');
const TEXTE=[{id:id(1),titel:'Die Schwelle',autor:'Clara Vorbild',jahr:'1911',inhalt:SCHWELLE,kurz:'Warum eine Tür eine Frage der Wand ist.',warum:'Kurz und genau das, worüber wir beim Eingang reden.',quelle:'Zeitschrift für Baukunst, Heft 3',quelle_url:'https://archiv.example/schwelle'},
  {id:id(2),titel:'Vom langen Gehen',autor:'Emil Muster',jahr:'1924',inhalt:lang(90),created_at:'2027-01-01T08:00:00Z'},{id:id(3),titel:'Licht von oben',autor:'',art:'einfuehrung',inhalt:lang(4),kurz:'Eine Einführung in drei Minuten.',created_at:'2026-12-30T08:00:00Z'}];
// Derselbe Text auf Spanisch: Absatz für Absatz, sonst säßen Markierungen und Verweise daneben.
const UMBRAL=`Una puerta nunca es solo un agujero en la pared. Es el lugar donde una pared admite que al otro lado sigue algo.

## La profundidad

Quien atraviesa una pared fina apenas lo nota. Quien atraviesa una pared *profunda* está por un instante en ninguna parte: ya no fuera y todavía no dentro. Ese instante es el umbral.

No se puede dibujar, solo medir: en pasos, en luz, en el frescor de la piedra en la mano.

> Una casa no empieza en su puerta, sino en el punto donde uno camina más despacio.

## Lo que se sigue

Por eso la pregunta por la puerta es una pregunta por la pared. Una pared fina separa, una pared profunda une.

- Un banco en el derrame convierte el paso en un lugar.
- Un techo bajo antes de un cuarto alto hace más alto el cuarto.

Y al final queda un pensamiento que no se puede demostrar: uno recuerda las casas por sus umbrales.`;
const FASSUNGEN=[{text_id:id(1),sprache:'es',titel:'El umbral',kurz:'Por qué una puerta es una pregunta por la pared.',warum:'Breve, y justo lo que hablamos de la entrada.',inhalt:UMBRAL,ki:true}];
const TELEFON={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
// Die KI, die schreibt und übersetzt: nachgebaut. Was sie tut, steht wie beim Server in der Datenbank; wann sie fertig ist, sagt der Test.
function schreiberin(server,{uebersetzt=null}={}){
  const fragen=[],kopf={'access-control-allow-origin':'*'};return {fragen,fertig(id,mehr){Object.assign(server.DB.office_notizbuch_texte.find(t=>t.id===id),{entsteht:null,...mehr})},auf:async(page,g)=>{
    await page.route(/functions\/v1\/office-notizbuch-ai/,async r=>{
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{...kopf,'access-control-allow-headers':'*'}});const f=JSON.parse(r.request().postData());fragen.push(f);
      if(f.action==='lektuere'){const T=server.DB.office_notizbuch_texte,da=T.find(t=>t.id===f.text_id),entsteht={seit:new Date().toISOString(),schritt:'liest',thema:f.thema,interesse:f.interesse};if(da)da.entsteht=entsteht;else server.bediene({t:'office_notizbuch_texte',op:'insert',wert:{id:f.text_id,eigen:g.ich,titel:f.thema,art:'einfuehrung',ki:true,sprache:f.sprache,inhalt:f.thema,entsteht,autor:'',jahr:'',kurz:'',warum:'',quelle:'',quelle_url:null},f:[],ordnung:[],von:null},g.ich);return r.fulfill({status:202,headers:kopf,contentType:'application/json',body:JSON.stringify({id:f.text_id})})}
      if(f.action==='fassung'){const x=uebersetzt(f);if(x.fehler)return r.fulfill({status:413,headers:kopf,contentType:'application/json',body:JSON.stringify({error:x.fehler})});server.bediene({t:'office_notizbuch_fassungen',op:'insert',wert:{text_id:f.text_id,sprache:f.sprache,...x},f:[],ordnung:[],von:null},g.ich);return r.fulfill({status:200,headers:{...kopf,'content-type':'text/event-stream'},body:[{fertig:0,von:2},{fertig:2,von:2},{ende:true}].map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')})}
    });
  }};
}
// Sofia antwortet in Stücken; was gefragt wurde, steht in fragen.
function sofia(server,{antwort='Clara Vorbild meint die Tiefe der Wand: Wer hindurchgeht, ist «nirgends» [[3]].\n\nFür einen Eingang hieße das: erst niedrig, dann hoch [[9]].',quellen=[],bricht=0}={}){
  const fragen=[];return {fragen,auf:async(page,g)=>{
    await page.route(/functions\/v1\/office-notizbuch-ai/,async r=>{
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});const f=JSON.parse(r.request().postData());fragen.push(f);
      server.bediene({t:'office_notizbuch_gespraeche',op:'upsert',wert:{id:f.gespraech_id,text_id:f.text_id,titel:f.frage.slice(0,80)},opt:{ignoreDuplicates:true},f:[],ordnung:[],von:null},g.ich);server.DB.office_notizbuch_gespraeche.find(x=>x.id===f.gespraech_id).updated_at=server.jetzt();
      for(const [wer,inhalt,dazu] of [['ich',f.frage,f.stelle],['sofia',antwort,quellen.length?{quellen}:null]])server.bediene({t:'office_notizbuch_nachrichten',op:'upsert',wert:{gespraech_id:f.gespraech_id,kennung:f.kennung,wer,inhalt,dazu},opt:{ignoreDuplicates:true},f:[],ordnung:[],von:null},g.ich);
      if(bricht-->0)return r.abort();const teile=antwort.match(/[\s\S]{1,24}/g).map(t=>({t}));return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'text/event-stream'},body:[...teile,{ende:{quellen,ganz:true}}].map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')});
    });
  }};
}
async function netz(page){
  await page.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(KLIENT);if(u.includes('/pdfjs-dist@')){const f=path.join(paket('pdfjs-dist'),u.replace(/^.*pdfjs-dist@[^/]+\//,''));return fs.existsSync(f)?r.fulfill({contentType:f.endsWith('mjs')?'text/javascript':'application/octet-stream',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)}):r.fulfill({status:404})}return r.abort()});
  await page.route(/supabase\.co/,r=>r.abort());
}
async function geraet(server,{ich=ICH,adresse='',telefon=false,s=null}={}){const g=await server.geraet(browser,{ich,root:ORT,adresse:'notizbuch.html'+adresse,wie:telefon?TELEFON:{},vorher:async(page,g)=>{await netz(page);if(s)await s.auf(page,g)}});await g.page.waitForSelector('.nb-text,.nb-inhalt,.nb-tag,.nb-leer,.pb-banner');return g}
// Eine Stelle auswählen wie mit Maus oder Finger: Die Seite sieht nur die Auswahl des Browsers.
const waehle=(page,worte)=>page.evaluate(w=>{
  const von=Array.isArray(w)?w[0]:w,bis=Array.isArray(w)?w[1]:w,finde=(t,ende)=>{for(const p of document.querySelectorAll('.nb-inhalt [data-a]')){const i=p.textContent.indexOf(t);if(i<0)continue;let n=i+(ende?t.length:0);const g=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);while(g.nextNode()){if(n<=g.currentNode.length)return [g.currentNode,n];n-=g.currentNode.length}}throw Error('nicht gefunden: '+t)};
  const r=document.createRange();r.setStart(...finde(von,false));r.setEnd(...finde(bis,true));const s=getSelection();s.removeAllRanges();s.addRange(r);
},worte);
const marken=page=>page.$$eval('.nb-inhalt mark',l=>l.map(x=>x.textContent)),bis=async(f,was,ms=6000)=>{const e=Date.now()+ms;let v;while(Date.now()<e){v=await f();if(v)return v;await new Promise(ok=>setTimeout(ok,60))}assert.fail(was)};
const foto=(page,name)=>FOTOS?page.screenshot({path:path.join(FOTOS,name+'.png')}):null,knopf=(page,name)=>page.locator('.nb-wahl').getByRole('button',{name,exact:true}).click();

test('Die Liste zeigt die Texte mit Lesezeit, «Für später» merkt sich das Konto',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server);
  assert.deepEqual(await a.page.$$eval('.nb-text h3',l=>l.map(x=>x.textContent)),['Die Schwelle','Vom langen Gehen','Licht von oben']);assert.match(await a.page.locator('.nb-text').first().innerText(),/Clara Vorbild, 1911 · Originaltext · 1\sMinute/);
  await foto(a.page,'1-liste');await a.page.getByRole('button',{name:'Für später: Licht von oben'}).click();await bis(()=>server.DB.office_notizbuch_stand.some(z=>z.text_id===id(3)&&z.spaeter&&z.person===ICH),'gesichert');
  const b=await geraet(server,{telefon:true});await b.page.getByRole('button',{name:'Für später · 1'}).click();assert.deepEqual(await b.page.$$eval('.nb-text h3',l=>l.map(x=>x.textContent)),['Licht von oben']);await foto(b.page,'1-liste-telefon');
  assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Was am Telefon markiert ist, steht gleich darauf am Rechner, und umgekehrt',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),rechner=await geraet(server,{adresse:'?text='+id(1)}),telefon=await geraet(server,{adresse:'?text='+id(1),telefon:true});
  await waehle(telefon.page,'nicht mehr draußen und noch nicht drinnen');await telefon.page.waitForSelector('.nb-wahl:not([hidden])');await foto(telefon.page,'2-auswahl-telefon');await knopf(telefon.page,'Markieren');
  await bis(async()=>(await marken(rechner.page)).join()==='nicht mehr draußen und noch nicht drinnen','Markierung am Rechner');
  await waehle(rechner.page,'Ein Haus beginnt nicht an seiner Tür');await rechner.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(rechner.page,'Kommentieren');await rechner.page.locator('.nb-karte textarea').fill('Das gilt auch für unseren Eingang.');await rechner.page.keyboard.press('Control+Enter');
  await bis(async()=>(await telefon.page.locator('.nb-notiz').allInnerTexts()).join()==='Das gilt auch für unseren Eingang.','Kommentar am Telefon');assert.deepEqual(await marken(telefon.page),['nicht mehr draußen und noch nicht drinnen','Ein Haus beginnt nicht an seiner Tür']);
  await rechner.page.mouse.move(5,5);await foto(rechner.page,'3-leser-rechner');await foto(telefon.page,'3-leser-telefon');
  // Am Telefon weg, am Rechner weg; «Rückgängig» holt sie auf beiden zurück.
  await telefon.page.locator('mark',{hasText:'nicht mehr draußen'}).tap();await telefon.page.locator('.nb-karte').getByRole('button',{name:'Entfernen'}).tap();await bis(async()=>(await marken(rechner.page)).length===1,'am Rechner weg');
  await telefon.page.locator('.nb-melde button').tap();await bis(async()=>(await marken(rechner.page)).length===2,'am Rechner zurück');assert.equal(server.DB.office_notizbuch_marken.length,2);
  // Ein drittes Gerät, das nie dabei war, zeigt dasselbe: Nichts davon liegt nur in einem Browser.
  const neu=await geraet(server,{adresse:'?text='+id(1)});assert.deepEqual(await marken(neu.page),['nicht mehr draußen und noch nicht drinnen','Ein Haus beginnt nicht an seiner Tür']);
  for(const g of [rechner,telefon,neu]){assert.deepEqual(g.fehler,[]);await g.zu()}
});

test('Hebt ein Telefon die Auswahl beim Antippen auf, gilt trotzdem, was ausgewählt war: einmal, mit und ohne Klick danach',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server,{adresse:'?text='+id(1),telefon:true}),l=server.DB.office_notizbuch_marken;
  // So wie der Finger: aufsetzen, die Auswahl ist weg, loslassen; der Klick kommt spät oder gar nicht.
  const tippe=(name,klickNach)=>a.page.evaluate(async([name,nach])=>{
    const b=[...document.querySelectorAll('.nb-wahl button')].find(x=>x.textContent===name),e=t=>b.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,bubbles:true,cancelable:true})),warte=ms=>new Promise(ok=>setTimeout(ok,ms));
    e('pointerdown');getSelection().removeAllRanges();await warte(60);e('pointerup');if(nach!==null){await warte(nach);b.click()}
  },[name,klickNach]);
  await waehle(a.page,'nicht mehr draußen');await a.page.waitForSelector('.nb-wahl:not([hidden])');await tippe('Markieren',null);await bis(()=>l.length===1,'ohne Klick markiert');assert.equal(l[0].zitat,'nicht mehr draußen');
  await waehle(a.page,'Ein Haus beginnt');await a.page.waitForSelector('.nb-wahl:not([hidden])');await tippe('Kommentieren',250);await a.page.waitForSelector('.nb-karte textarea');await a.page.waitForTimeout(600);
  assert.deepEqual([l.map(m=>m.zitat),await a.page.locator('.nb-karte').count(),a.fehler],[['nicht mehr draußen','Ein Haus beginnt'],1,[]]);assert.equal(await a.page.locator('.nb-wahl').isHidden(),true);await a.zu();
});

test('Am Rechner steht jeder Kommentar auf der Höhe seiner Stelle, am Telefon unter dem Absatz; Schrift und Größe bleiben auf dem Gerät',async()=>{
  const lang1='Ein Absatz, der lang genug ist, damit zwei Stellen weit auseinander liegen. '.repeat(14)+'Hier unten steht die zweite Stelle.',server=neuerServer({texte:[{id:id(1),titel:'Lang',inhalt:'Anfang mit der ersten Stelle. '+lang1}],mitglieder:MITGLIEDER}),a=await geraet(server,{adresse:'?text='+id(1)});
  for(const [w,k] of [['ersten Stelle','oben'],['zweite Stelle','unten']]){await a.page.evaluate(w=>{const e=[...document.querySelectorAll('.nb-inhalt [data-a]')][0];scrollTo(0,w==='oben'?0:e.getBoundingClientRect().bottom+scrollY-400)},k);await waehle(a.page,w);await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Kommentieren');const k1=await a.page.evaluate(()=>{const k=document.querySelector('.nb-karte').getBoundingClientRect(),m=[...document.querySelectorAll('mark.gewaehlt')].at(-1).getBoundingClientRect();return {daneben:k.left>m.right,hoehe:Math.abs(k.top-m.top),ganz:k.bottom<=innerHeight&&k.top>=0}});assert.ok(k1.daneben&&k1.hoehe<40&&k1.ganz,JSON.stringify(k1));await a.page.locator('.nb-karte textarea').fill('Kommentar '+k);await a.page.locator('.nb-karte [data-zu]').click()}
  const hoehen=page=>page.evaluate(()=>[...document.querySelectorAll('.nb-notiz')].map((n,i)=>Math.round(n.getBoundingClientRect().top-document.querySelectorAll('mark')[i].getBoundingClientRect().top)));assert.ok((await hoehen(a.page)).every(x=>Math.abs(x)<12),'auf gleicher Höhe '+await hoehen(a.page));
  await a.page.evaluate(()=>scrollTo(0,0));await a.page.getByRole('button',{name:'Schrift'}).click();await a.page.getByRole('button',{name:'Antiqua'}).click();await a.page.getByRole('button',{name:'Größer'}).click();await a.page.keyboard.press('Escape');const schrift=()=>a.page.evaluate(()=>{const s=getComputedStyle(document.querySelector('.nb-inhalt'));return [s.fontSize,/serif/.test(s.fontFamily)&&/Georgia/.test(s.fontFamily)]});assert.deepEqual(await schrift(),['19.5px',true]);await a.page.reload();await a.page.waitForSelector('.nb-inhalt mark');assert.deepEqual(await schrift(),['19.5px',true]);
  const b=await geraet(server,{adresse:'?text='+id(1),telefon:true});assert.ok(await b.page.evaluate(()=>{const p=document.querySelector('.nb-inhalt [data-a]').getBoundingClientRect(),n=[...document.querySelectorAll('.nb-notiz')].map(x=>x.getBoundingClientRect());return n.length===2&&n.every(x=>x.top>=p.bottom-2)&&n[1].top>=n[0].bottom}));assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Ohne Netz geht nichts verloren: Es liegt auf dem Gerät und geht von selbst hinaus',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server,{adresse:'?text='+id(1),telefon:true}),b=await geraet(server,{adresse:'?text='+id(1)});
  a.ab=true;await waehle(a.page,'in Schritten, in Licht');await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Markieren');assert.deepEqual(await marken(a.page),['in Schritten, in Licht']);await a.page.waitForSelector('.nb-netz');assert.match(await a.page.locator('.nb-netz').innerText(),/Keine Verbindung\. Ihre Markierungen liegen sicher/);assert.equal(server.DB.office_notizbuch_marken.length,0);
  // Auch nach dem Schließen der Seite ist sie noch da und geht hinaus, sobald es geht.
  a.ab=false;await a.page.reload();await a.page.waitForSelector('.nb-inhalt mark');await bis(()=>server.DB.office_notizbuch_marken.length===1,'angekommen');await bis(async()=>(await marken(b.page)).length===1,'am Rechner');assert.equal(await a.page.locator('.nb-netz').count(),0);assert.equal(await a.page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('tba-notizbuch-offen')).length),0);
  assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Niemand sieht die Markierungen der anderen, außer jemand zeigt eine',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),anna=await geraet(server,{adresse:'?text='+id(1)}),bruno=await geraet(server,{ich:BRUNO,adresse:'?text='+id(1)});
  for(const w of ['Man kann ihn nicht zeichnen','Eine Bank in der Laibung macht aus dem Durchgang einen Ort.']){await waehle(anna.page,w);await anna.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(anna.page,'Markieren')}
  await bis(()=>server.DB.office_notizbuch_marken.length===2,'gesichert');await new Promise(ok=>setTimeout(ok,300));assert.deepEqual(await marken(bruno.page),[]);
  await anna.page.locator('mark',{hasText:'Eine Bank'}).click();await anna.page.locator('.nb-karte textarea').fill('Wie in der Werkhalle.');await anna.page.locator('.nb-karte').getByRole('button',{name:'Im Büro zeigen'}).click();await bis(()=>server.DB.office_notizbuch_marken.some(m=>m.geteilt&&m.kommentar==='Wie in der Werkhalle.'),'gezeigt');
  await bruno.page.reload();await bruno.page.waitForSelector('mark');assert.deepEqual(await marken(bruno.page),['Eine Bank in der Laibung macht aus dem Durchgang einen Ort.']);assert.equal((await bruno.page.locator('.nb-notiz.andere').innerText()).replace(/\s+/g,' '),'Anna Wie in der Werkhalle.');
  // Bruno kann sie lesen, nicht ändern; und abschalten, was andere zeigen.
  await bruno.page.locator('mark').click();assert.equal(await bruno.page.locator('.nb-karte textarea').count(),0);assert.equal(await bruno.page.locator('.nb-karte').getByRole('button',{name:'Entfernen'}).count(),0);await bruno.page.getByRole('button',{name:'Schrift'}).click();await bruno.page.getByRole('menuitemcheckbox',{name:'Was andere zeigen'}).click();assert.deepEqual(await marken(bruno.page),[]);
  assert.deepEqual([...anna.fehler,...bruno.fehler],[]);await anna.zu();await bruno.zu();
});

test('Mit Sofia über eine Stelle sprechen: Ihre Verweise führen in den Text, das Gespräch geht am Telefon weiter',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),s=sofia(server,{quellen:[{titel:'Lexikon der Tür',url:'https://lexikon.example/tuer'}]}),a=await geraet(server,{adresse:'?text='+id(1),s});
  await waehle(a.page,['Wer durch eine tiefe Wand geht','noch nicht drinnen']);await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Sofia fragen');await a.page.waitForSelector('#nbSofia.is-open');assert.match(await a.page.locator('[data-stelle]').innerText(),/^Wer durch eine tiefe Wand geht/);
  await a.page.getByRole('textbox',{name:'Nachricht an Sofia'}).fill('Was heißt das für unseren Eingang?');await a.page.keyboard.press('Enter');await a.page.waitForSelector('.ns-quellen');
  assert.equal(s.fragen.length,1);assert.equal(s.fragen[0].text_id,id(1));assert.equal(s.fragen[0].stelle.zitat,'Wer durch eine tiefe Wand geht, ist für einen Augenblick nirgends: nicht mehr draußen und noch nicht drinnen');assert.deepEqual(s.fragen[0].stelle.stellen.map(x=>x.a),[2]);
  assert.deepEqual(await a.page.$$eval('.nb-bezug',l=>l.map(x=>x.textContent)),['Absatz 3','Absatz 9']);await a.page.waitForTimeout(300);await foto(a.page,'4-sofia-rechner');await a.page.locator('.nb-bezug').last().click();await a.page.waitForSelector('.nb-absatz[data-nr="8"].blitz');
  const t=await geraet(server,{adresse:'?text='+id(1),telefon:true,s});await t.page.getByRole('button',{name:'Sofia'}).first().tap();await t.page.waitForSelector('.ns-sie');assert.match(await t.page.locator('.ns-ich').innerText(),/Was heißt das für unseren Eingang\?$/);await t.page.waitForTimeout(350);await foto(t.page,'4-sofia-telefon');
  await t.page.getByRole('textbox',{name:'Nachricht an Sofia'}).fill('Und dagegen?');await t.page.getByRole('button',{name:'Senden'}).tap();await bis(()=>s.fragen.length===2,'gefragt');assert.equal(s.fragen[1].gespraech_id,s.fragen[0].gespraech_id);assert.equal(s.fragen[1].stelle,null);await bis(async()=>await t.page.locator('.ns-sie').count()===2,'Antwort');
  // Ein Tippen auf den Verweis schließt am Telefon das Fenster und zeigt die Stelle.
  await t.page.locator('.nb-bezug').first().tap();await t.page.waitForSelector('#nbSofia:not(.is-open)');await t.page.waitForSelector('.nb-absatz[data-nr="2"].blitz');assert.deepEqual([...a.fehler,...t.fehler],[]);await a.zu();await t.zu();
});

test('Reißt die Verbindung, während Sofia schreibt, kommt ihre Antwort aus dem Gespräch, ohne zweite Frage',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),s=sofia(server,{bricht:1}),a=await geraet(server,{adresse:'?text='+id(1),s});await a.page.getByRole('button',{name:'Sofia'}).first().click();await a.page.getByRole('button',{name:'Was spricht dagegen?'}).click();
  await bis(async()=>/erst niedrig, dann hoch/.test(await a.page.locator('.ns-strom').innerText()),'aus dem Gespräch',9000);assert.equal(s.fragen.length,1);assert.equal(await a.page.locator('.ns-sie.fehler').count(),0);assert.deepEqual(a.fehler,[]);await a.zu();
});

test('Das Buch sammelt nach Tagen, was markiert, kommentiert und gedacht ist, und führt zurück an die Stelle',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server,{adresse:'?text='+id(1)});
  for(const w of ['eine tiefe Wand verbindet','Man erinnert sich an Häuser über ihre Schwellen']){await waehle(a.page,w);await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,w.startsWith('eine')?'Markieren':'Kommentieren')}
  await a.page.locator('.nb-karte textarea').fill('Mein Satz für das Haus am Hang?');await a.page.locator('.nb-karte [data-zu]').click();await a.page.getByRole('button',{name:'‹ Lesen'}).click();assert.match(await a.page.locator('.nb-text').first().innerText(),/2 Markierungen/);
  await a.page.getByRole('tab',{name:'Buch'}).click();await a.page.getByRole('textbox',{name:'Gedanke notieren'}).fill('Die Küche als Schwelle zwischen Garten und Haus.');await a.page.getByRole('button',{name:'Notieren'}).click();await bis(()=>server.DB.office_notizbuch_eintraege.length===1,'gesichert');
  const t=(await a.page.locator('[data-tage]').innerText()).replace(/\s+/g,' ');assert.match(t,/Die Küche als Schwelle zwischen Garten und Haus\./);assert.match(t,/Clara Vorbild, Die Schwelle eine tiefe Wand verbindet Man erinnert sich an Häuser über ihre Schwellen Mein Satz für das Haus am Hang\?/);await foto(a.page,'5-buch');
  await a.page.locator('.nb-aus a').last().click();await a.page.waitForSelector('.nb-absatz.blitz');assert.match(await a.page.locator('.nb-absatz.blitz').innerText(),/Man erinnert sich/);await a.page.goBack();await a.page.waitForSelector('.nb-eintrag');
  await a.page.getByRole('button',{name:'Gedanken'}).click();assert.equal(await a.page.locator('.nb-aus').count(),0);await a.page.locator('.nb-eintrag').hover();await a.page.getByRole('button',{name:'Ändern'}).click();await a.page.getByRole('textbox',{name:'Gedanke',exact:true}).fill('Die Küche liegt zwischen Garten und Haus.');await a.page.getByRole('button',{name:'Speichern'}).click();await bis(()=>server.DB.office_notizbuch_eintraege[0].inhalt==='Die Küche liegt zwischen Garten und Haus.','geändert');
  const b=await geraet(server,{telefon:true,adresse:'?ansicht=buch'});assert.match(await b.page.locator('[data-tage]').innerText(),/Die Küche liegt zwischen/);await foto(b.page,'5-buch-telefon');assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Weiterlesen, wo man aufgehört hat, auch auf dem anderen Gerät',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server,{adresse:'?text='+id(2),telefon:true});await a.page.waitForTimeout(800);await a.page.evaluate(()=>document.querySelector('[data-nr="44"]').scrollIntoView({block:'start'}));await bis(()=>server.DB.office_notizbuch_stand.some(z=>z.absatz>=42&&z.absatz<=45&&z.anteil>.4&&z.anteil<.55),'gemerkt');await a.zu();
  const b=await geraet(server);assert.match(await b.page.locator('section',{hasText:'Weiterlesen'}).first().innerText(),/Vom langen Gehen[\s\S]*4\d % gelesen|Vom langen Gehen[\s\S]*50 % gelesen/);await b.page.locator('.nb-text a').first().click();await b.page.waitForSelector('[data-weiter]:not([hidden])',{state:'attached'});
  const oben=await b.page.evaluate(()=>[...document.querySelectorAll('.nb-absatz')].findIndex(x=>x.getBoundingClientRect().bottom>200));assert.ok(oben>=41&&oben<=46,'Absatz '+oben);await b.page.evaluate(()=>scrollTo(0,0));await b.page.getByRole('button',{name:'Von vorn'}).click();
  // Als gelesen abgelegt steht er nicht mehr unter «Weiterlesen».
  await b.page.getByRole('button',{name:'Als gelesen ablegen'}).click();await b.page.getByRole('button',{name:'‹ Lesen'}).click();await b.page.waitForSelector('.nb-text');assert.equal(await b.page.getByRole('heading',{name:'Weiterlesen'}).count(),0);assert.deepEqual(b.fehler,[]);await b.zu();
});

test('Einen Text hinzufügen: nur für mich, dann dem Büro geben; Markierungen bleiben, wenn sich der Text ändert',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server);await a.page.getByRole('button',{name:'Text hinzufügen'}).click();await a.page.getByRole('button',{name:'Hinzufügen',exact:true}).click();assert.equal(await a.page.locator('[data-fehler]').innerText(),'Hier fehlt noch der Text.');
  await a.page.setInputFiles('[data-ablage] input',{name:'Über_das_Dach.md',mimeType:'text/markdown',buffer:Buffer.from('## Über das Dach\n\nEin Dach ist die erste Fassade, die der Regen sieht.\n\nDer Rest folgt daraus.')});await bis(async()=>await a.page.locator('[name=titel]').inputValue()==='Über das Dach','Titel aus der Datei');
  await foto(a.page,'6-hinzufuegen');await a.page.getByRole('button',{name:'Hinzufügen',exact:true}).click();await a.page.waitForSelector('.nb-inhalt');const neu=server.DB.office_notizbuch_texte.at(-1);assert.equal(neu.eigen,ICH);const bruno=await geraet(server,{ich:BRUNO});assert.equal(await bruno.page.getByText('Über das Dach').count(),0);
  await waehle(a.page,'die erste Fassade');await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Markieren');await a.page.getByRole('button',{name:'Mehr'}).click();await a.page.getByRole('menuitem',{name:'Text bearbeiten'}).click();const t=a.page.locator('[name=inhalt]');await t.fill('Davor steht jetzt ein neuer Absatz.\n\n'+await t.inputValue());await a.page.getByRole('button',{name:'Speichern'}).click();await bis(async()=>(await a.page.locator('.nb-absatz').count())===3,'neue Fassung');assert.deepEqual(await marken(a.page),['die erste Fassade']);
  await a.page.getByRole('button',{name:'Mehr'}).click();await a.page.getByRole('menuitem',{name:'Dem Büro geben'}).click();await a.page.getByRole('textbox',{name:'Warum lesen? Ein Satz genügt'}).fill('Für die Dachterrasse.');await foto(a.page,'6-dem-buero-geben');await a.page.getByRole('button',{name:'Dem Büro geben'}).click();await bis(()=>neu.eigen===null,'gegeben');assert.equal(neu.warum,'Für die Dachterrasse.');await bruno.page.reload();await bruno.page.waitForSelector('.nb-text');assert.equal(await bruno.page.getByRole('heading',{name:'Über das Dach'}).count(),1);
  assert.deepEqual([...a.fehler,...bruno.fehler],[]);await a.zu();await bruno.zu();
});

test('Aus einer PDF wird Lesetext',{skip:SAFARI&&'pdf-lib und pdf.js im Nachbau nur mit Chromium geprüft'},async()=>{
  const {PDFDocument,StandardFonts}=require(path.join(paket('pdf-lib'),'cjs/index.js')),doc=await PDFDocument.create(),f=await doc.embedFont(StandardFonts.Helvetica),p=doc.addPage([420,595]);p.drawText('Vom Maß der Dinge',{x:50,y:520,size:20,font:f});
  ['Ein Raum hat ein Maß, das man nicht sieht, son-','dern geht. Wer es kennt, braucht keinen Meter-','stab mehr.'].forEach((t,i)=>p.drawText(t,{x:50,y:480-i*15,size:11,font:f}));p.drawText('Danach kommt ein zweiter Absatz.',{x:50,y:415,size:11,font:f});p.drawText('12',{x:205,y:25,size:9,font:f});
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),a=await geraet(server);await a.page.getByRole('button',{name:'Text hinzufügen'}).click();await a.page.setInputFiles('[data-ablage] input',{name:'mass.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())});
  await bis(async()=>await a.page.locator('[name=titel]').inputValue()==='Vom Maß der Dinge','gelesen',15000);assert.equal(await a.page.locator('[name=inhalt]').inputValue(),'Ein Raum hat ein Maß, das man nicht sieht, sondern geht. Wer es kennt, braucht keinen Meterstab mehr.\n\nDanach kommt ein zweiter Absatz.');assert.deepEqual(a.fehler,[]);await a.zu();
});

test('Die Sprache wählen: in der Liste und im Text, für alle Geräte; eine Markierung steht in jeder Sprache beim selben Absatz',async()=>{
  const server=neuerServer({texte:TEXTE,fassungen:FASSUNGEN,mitglieder:MITGLIEDER}),a=await geraet(server),titel=p=>p.$$eval('.nb-text h3',l=>l.map(x=>x.textContent));
  assert.deepEqual(await a.page.$$eval('.nb-sprachen button',l=>l.map(x=>x.textContent+(x.getAttribute('aria-pressed')==='true'?'*':''))),['Deutsch*','Español','English']);await a.page.getByRole('button',{name:'Español'}).click();
  assert.deepEqual(await titel(a.page),['El umbral','Vom langen Gehen','Licht von oben'],'wo es keine spanische Fassung gibt, bleibt der Titel');await bis(()=>server.DB.office_einstellungen.some(z=>z.user_id===ICH&&z.schluessel==='notizbuch'&&z.wert.sprache==='es'),'gemerkt');await foto(a.page,'7-liste-spanisch');
  await a.page.locator('.nb-text a').first().click();await a.page.waitForSelector('.nb-inhalt[lang="es"]');assert.match(await a.page.locator('.nb-hinweis').first().innerText(),/^Von der KI übersetzt\. Zum Original$/);
  await waehle(a.page,'una pared profunda une');await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Kommentieren');await a.page.locator('.nb-karte textarea').fill('Para la casa de la ladera.');await a.page.keyboard.press('Control+Enter');await bis(()=>server.DB.office_notizbuch_marken[0]?.kommentar,'gesichert');
  assert.deepEqual(server.DB.office_notizbuch_marken.map(m=>[m.sprache,m.zitat,m.stellen[0].a]),[['es','una pared profunda une',6]]);await a.page.mouse.move(5,5);await foto(a.page,'7-leser-spanisch');
  // Auf Deutsch stehen dort andere Worte: ein Strich neben dem Absatz, der Kommentar daneben, und die Karte zeigt, was auf Spanisch markiert ist.
  await a.page.locator('.nb-titel').getByRole('button',{name:'Deutsch'}).click();await a.page.waitForSelector('.nb-inhalt[lang="de"]');assert.deepEqual(await marken(a.page),[]);assert.equal(await a.page.locator('.nb-absatz[data-nr="6"] .nb-strich').count(),1);assert.equal(await a.page.locator('.nb-strich').count(),1);
  await a.page.evaluate(()=>scrollTo(0,0));await a.page.locator('.nb-strich').click();assert.match((await a.page.locator('.nb-karte').innerText()).replace(/\s+/g,' '),/Auf Spanisch markiert una pared profunda une/);assert.equal(await a.page.locator('.nb-karte textarea').inputValue(),'Para la casa de la ladera.');await foto(a.page,'7-karte-andere-sprache');await a.page.locator('.nb-karte [data-zu]').click();
  await waehle(a.page,'Eine dünne Wand trennt');await a.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(a.page,'Markieren');await bis(()=>server.DB.office_notizbuch_marken.length===2,'zwei Markierungen, eine je Sprache');assert.equal(server.DB.office_notizbuch_marken.find(m=>m.zitat==='Eine dünne Wand trennt').sprache,null);
  // Das Telefon kennt die Wahl; aus dem Buch geht es an die Stelle, in der Sprache, in der sie markiert ist.
  const b=await geraet(server,{telefon:true,adresse:'?ansicht=buch'});await b.page.locator('.nb-aus a',{hasText:'una pared profunda une'}).tap();await b.page.waitForSelector('.nb-inhalt[lang="es"]');assert.deepEqual(await marken(b.page),['una pared profunda une']);await b.page.waitForTimeout(400);await foto(b.page,'7-leser-telefon');
  await b.page.getByRole('button',{name:'‹ Lesen'}).tap();await b.page.waitForSelector('.nb-text');assert.deepEqual(await titel(b.page),['Die Schwelle','Vom langen Gehen','Licht von oben'],'gewählt ist seit eben wieder Deutsch');assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Wer einen Text vorschlägt und warum, steht in der Liste, und wer darin etwas zeigt; eine Lektüre der KI ist als solche zu erkennen',async()=>{
  const server=neuerServer({texte:[{...TEXTE[0],created_by:BRUNO},{...TEXTE[2],created_by:null,ki:true,autor:'Clara Vorbild',jahr:'1911'},{...TEXTE[1],created_by:ICH}],mitglieder:MITGLIEDER}),bruno=await geraet(server,{ich:BRUNO,adresse:'?text='+id(1)});
  await waehle(bruno.page,'eine tiefe Wand verbindet');await bruno.page.waitForSelector('.nb-wahl:not([hidden])');await knopf(bruno.page,'Kommentieren');await bruno.page.locator('.nb-karte').getByRole('button',{name:'Im Büro zeigen'}).click();await bis(()=>server.DB.office_notizbuch_marken[0]?.geteilt,'gezeigt');await bruno.zu();
  const a=await geraet(server),t=await a.page.$$eval('.nb-text',l=>l.map(x=>x.innerText.replace(/\s+/g,' ')));assert.match(t[0],/Bruno schlägt vor: Kurz und genau das, worüber wir beim Eingang reden\. Bruno zeigt 1 Stelle$/);assert.match(t[1],/Von Ihnen vorgeschlagen$/);
  assert.match(t[2],/^Licht von oben Über Clara Vorbild · Lektüre der KI · 1\sMinute/);assert.ok(!/vorgeschlagen|schlägt vor/.test(t[2]));await foto(a.page,'8-vorschlaege');await a.page.getByText('Licht von oben').click();await a.page.waitForSelector('.nb-inhalt');assert.match(await a.page.locator('.nb-ende').innerText(),/hat die KI des Office geschrieben, nach den Quellen am Ende/);assert.deepEqual(a.fehler,[]);await a.zu();
});

test('«Zusammenfassen» fragt Sofia, in der Sprache, in der man liest',async()=>{
  const server=neuerServer({texte:TEXTE,fassungen:FASSUNGEN,mitglieder:MITGLIEDER}),s=sofia(server),a=await geraet(server,{adresse:'?text='+id(1)+'&sprache=es',s});await a.page.getByRole('button',{name:'Zusammenfassen'}).click();await bis(()=>s.fragen.length===1,'gefragt');
  assert.deepEqual([s.fragen[0].sprache,s.fragen[0].text_id,s.fragen[0].stelle],['es',id(1),null]);assert.match(s.fragen[0].frage,/^Resúmeme el texto/);await a.page.waitForSelector('.nb-bezug');await a.page.getByRole('button',{name:'Neues Gespräch'}).click();assert.match(await a.page.locator('.ns-leer').innerText(),/¿Qué se puede objetar\?/);assert.deepEqual(a.fehler,[]);await a.zu();
});

test('Eine Lektüre schreiben lassen: Sie steht gleich in der Liste, wird von selbst fertig und gehört zuerst nur der Person',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),s=schreiberin(server),a=await geraet(server,{telefon:true,s});await a.page.getByRole('button',{name:'Neue Lektüre'}).tap();const feld=a.page.getByRole('textbox',{name:'Worüber'});
  await a.page.getByRole('button',{name:'Schreiben lassen'}).tap();assert.equal(await a.page.locator('[data-fehler]').innerText(),'Worüber soll sie gehen?');await feld.fill('Clara Vorbild');assert.equal(await a.page.locator('[data-schon]').innerText(),'Schon da: Die Schwelle');await foto(a.page,'9-neue-lektuere');
  await feld.fill('Dora Muster über Treppen');await a.page.getByRole('textbox',{name:/Was interessiert/}).fill('Wie breit eine Stufe sein darf.');await a.page.getByRole('combobox',{name:'Sprache'}).selectOption('es');await a.page.getByRole('button',{name:'Schreiben lassen'}).tap();await a.page.waitForSelector('.nb-wird');
  assert.deepEqual([s.fragen[0].action,s.fragen[0].thema,s.fragen[0].interesse,s.fragen[0].sprache],['lektuere','Dora Muster über Treppen','Wie breit eine Stufe sein darf.','es']);assert.match(await a.page.locator('.nb-wird').innerText(),/Dora Muster über Treppen\s+Die KI sucht und liest die Quellen …/);await foto(a.page,'9-wird-geschrieben');
  const z=server.DB.office_notizbuch_texte.find(t=>t.id===s.fragen[0].text_id);z.entsteht={...z.entsteht,schritt:'schreibt'};await bis(async()=>/Die Lektüre wird geschrieben/.test(await a.page.locator('.nb-wird').innerText()),'schreibt',9000);
  s.fertig(z.id,{titel:'Der Fuß entscheidet',autor:'Dora Muster',jahr:'1930',kurz:'Über Stufen.',inhalt:'## Der Fuß\n\nUna escalera se mide con el pie.'});await a.page.getByRole('button',{name:'Lesen',exact:true}).tap({timeout:9000});await a.page.waitForSelector('.nb-inhalt[lang="es"]');
  assert.match(await a.page.locator('.nb-titel').innerText(),/Der Fuß entscheidet[\s\S]*Über Dora Muster · Lektüre der KI · nur für Sie/);const b=await geraet(server,{ich:BRUNO});assert.equal(await b.page.getByText('Der Fuß entscheidet').count(),0);assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});

test('Kommt eine Lektüre nicht zustande, steht da, warum; noch einmal geht, entfernen auch',async()=>{
  const server=neuerServer({texte:[...TEXTE,{id:id(7),eigen:ICH,titel:'Jemand',inhalt:'Jemand',ki:true,entsteht:{seit:new Date().toISOString(),thema:'Jemand',interesse:'',fehler:'geht_nicht',warum:'Es ist nicht klar, wer gemeint ist.'}},{id:id(8),eigen:ICH,titel:'Lange her',inhalt:'x',ki:true,entsteht:{seit:'2026-12-01T08:00:00Z',thema:'Lange her',interesse:'',schritt:'liest'}}],mitglieder:MITGLIEDER}),s=schreiberin(server),a=await geraet(server,{s});
  const t=await a.page.locator('.nb-wird').allInnerTexts();assert.ok(t.some(x=>/Jemand\s+Es ist nicht klar, wer gemeint ist\./.test(x))&&t.some(x=>/Lange her\s+Das hat zu lange gedauert\./.test(x)),t.join('|'));await foto(a.page,'9-nicht-geklappt');
  await a.page.locator('.nb-wird',{hasText:'Jemand'}).getByRole('button',{name:'Noch einmal'}).click();await bis(async()=>/sucht und liest/.test((await a.page.locator('.nb-wird').allInnerTexts()).join()),'läuft wieder');assert.equal(s.fragen[0].text_id,id(7));
  await a.page.locator('.nb-wird',{hasText:'Lange her'}).getByRole('button',{name:'Entfernen'}).click();await bis(()=>!server.DB.office_notizbuch_texte.some(x=>x.id===id(8)),'entfernt');assert.equal(await a.page.locator('.nb-wird').count(),1);assert.deepEqual(a.fehler,[]);await a.zu();
});

test('Gibt es einen Text noch nicht in der gewählten Sprache, lässt er sich übersetzen; dann haben ihn alle',async()=>{
  const server=neuerServer({texte:TEXTE,mitglieder:MITGLIEDER}),s=schreiberin(server,{uebersetzt:f=>f.text_id===id(2)?{fehler:'text_too_long'}:{titel:'El umbral',kurz:'Por qué una puerta es una pregunta por la pared.',warum:'Breve.',inhalt:UMBRAL,ki:true}});server.DB.office_einstellungen.push({user_id:ICH,schluessel:'notizbuch',wert:{sprache:'es'}});
  const a=await geraet(server,{s});assert.match(await a.page.locator('.nb-text').first().innerText(),/Originaltext · auf Deutsch · 1\sMinute/);await a.page.locator('.nb-text a').first().click();await a.page.waitForSelector('.nb-inhalt[lang="de"]');assert.match(await a.page.locator('[data-angebot]').innerText(),/^Auf Spanisch gibt es diesen Text noch nicht\. Übersetzen lassen Alle im Büro/);await foto(a.page,'9-uebersetzen');
  assert.deepEqual(await a.page.$$eval('.nb-titel .nb-sprachen .fehlt',l=>l.map(x=>x.textContent)),['Español','English']);await a.page.getByRole('button',{name:'Übersetzen lassen'}).click();await a.page.waitForSelector('.nb-inhalt[lang="es"]');assert.deepEqual([s.fragen[0].action,s.fragen[0].sprache],['fassung','es']);assert.match(await a.page.locator('.nb-titel').innerText(),/^El umbral/);
  await a.page.getByRole('button',{name:'‹ Lesen'}).click();await a.page.getByText('Vom langen Gehen').click();await a.page.getByRole('button',{name:'Übersetzen lassen'}).click();await bis(async()=>/zu lang; es gehen bis zu 12\.000 Wörter/.test(await a.page.locator('[data-angebot]').innerText()),'zu lang');
  const b=await geraet(server,{ich:BRUNO,adresse:'?text='+id(1)});await b.page.locator('.nb-titel').getByRole('button',{name:'Español'}).click();await b.page.waitForSelector('.nb-inhalt[lang="es"]');assert.deepEqual([...a.fehler,...b.fehler],[]);await a.zu();await b.zu();
});
