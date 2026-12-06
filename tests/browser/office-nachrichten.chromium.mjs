// Nachrichten im echten Chromium mit einer erfundenen Supabase (30.11.2026). Gari, 29.11.: «El chat que funcione como Slack o
// Teams». Geprüft wird: ohne Chat bleibt der Eintrag verborgen; mit Chats erscheint er mit der Zahl der ungelesenen
// Nachrichten; das Gespräch zeigt Tage, Gruppen, «Neu», Erwähnungen und Links, aber nie HTML aus einer Nachricht; gelesen
// wird, was offen ist; «@» schlägt die Personen des Chats vor; Antworten gehen in den Faden; Realtime bringt neue Nachrichten;
// «An …» gibt die Nachricht dem eigenen Assistenten; Dateien in jedem Chat (im Projekt in den Desktop, direkt in den
// Speicher des Chats, seit 01.12.2026); das Eingabefeld sieht aus wie das des Assistenten; auf dem Handy erst die Liste.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

// Läuft in der Seite: Chats, Nachrichten und Funktionen der Datenbank, alles erfunden.
function chatsEinrichten(){
  const ICH='11111111-1111-4111-8111-111111111111',ANTONIA='22222222-2222-4222-8222-222222222222',YVONNE='33333333-3333-4333-8333-333333333333';
  const PROJEKT='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',CP='c0000000-0000-4000-8000-000000000001',CD='c0000000-0000-4000-8000-000000000002';
  const jetzt=Date.now(),vor=min=>new Date(jetzt-min*60000).toISOString();
  const m=(id,chat,user,text,min,extra={})=>({id,chat_id:chat,user_id:user,text,antwort_auf:null,erwaehnt:[],dateien:[],antworten:0,
    letzte_antwort_am:null,created_at:vor(min),bearbeitet_am:null,geloescht_am:null,...extra});
  const msgs=[
    m('m1',CP,ICH,'Ich habe die Fenster angefragt.',60*24*3),
    m('m2',CP,ANTONIA,'Danke! Die Angebote kommen bis Freitag.',60*24*3-2),
    m('m3',CP,YVONNE,'<img src=x onerror="window.__xss=1"> Bodenbelag: siehe https://example.com/muster',30),
    m('m4',CP,ANTONIA,'@Gari Beispiel schau bitte auf den Plan',29,{erwaehnt:[ICH]}),
    m('m5',CD,ANTONIA,'Kurze Frage zum Termin',120),
  ];
  const team=[{user_id:ANTONIA,name:'Antonia'},{user_id:ICH,name:'Gari Beispiel'},{user_id:YVONNE,name:'Yvonne'}];
  const letzte=id=>{const n=msgs.filter(x=>x.chat_id===id).sort((a,b)=>a.created_at<b.created_at?1:-1)[0];
    return n?{user_id:n.user_id,text:n.text,geloescht:!!n.geloescht_am,dateien:n.dateien.length,am:n.created_at}:null};
  const chats=[
    {id:CP,art:'projekt',project_id:PROJEKT,titel:'101 Beispielhaus',mitglieder:team,ungelesen:2,erwaehnt:1,mitteilungen:'alle',gelesen_bis:vor(45)},
    {id:CD,art:'direkt',project_id:null,titel:'Antonia',mitglieder:[team[0],team[1]],ungelesen:0,erwaehnt:0,mitteilungen:'alle',gelesen_bis:vor(60)},
  ];
  const uebersicht=()=>chats.map(c=>({...c,letzte:letzte(c.id),letzte_nachricht_am:letzte(c.id)?.am||null}));
  const c=window.MINDS_SUPABASE;
  window.__rpc=[];
  let zaehler=100;
  c.rpc=async(name,args={})=>{
    window.__rpc.push([name,JSON.parse(JSON.stringify(args))]);
    if(name==='office_chat_uebersicht')return {data:uebersicht(),error:null};
    if(name==='office_chat_moeglich')return {data:{nutzer:true,personen:[team[0],team[2]],projekte:[]},error:null};
    if(name==='office_chat_gelesen'){const ch=chats.find(x=>x.id===args.p_chat);if(ch){ch.ungelesen=0;ch.erwaehnt=0;ch.gelesen_bis=new Date().toISOString()}return {data:true,error:null}}
    if(name==='office_chat_mitteilungen'){const ch=chats.find(x=>x.id===args.p_chat);if(ch)ch.mitteilungen=args.p_art;return {data:args.p_art,error:null}}
    if(name==='office_chat_senden'){
      const wurzel=args.p_antwort_auf?msgs.find(x=>x.id===args.p_antwort_auf):null;
      const row={id:'n'+(++zaehler),chat_id:args.p_chat,user_id:ICH,text:args.p_text,antwort_auf:wurzel?.id||null,erwaehnt:args.p_erwaehnt||[],
        dateien:args.p_dateien||[],antworten:0,letzte_antwort_am:null,created_at:new Date().toISOString(),bearbeitet_am:null,geloescht_am:null};
      msgs.push(row);
      if(wurzel){wurzel.antworten++;wurzel.letzte_antwort_am=row.created_at}
      return {data:{...row},error:null};
    }
    return {data:null,error:null};
  };
  const vorher=c.from.bind(c);
  c.from=t=>{
    if(t!=='office_chat_nachrichten')return vorher(t);
    const f=[];let ord=null,lim=null;
    const q={select(){return q},eq(k,v){f.push(r=>r[k]===v);return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},
      lt(k,v){f.push(r=>r[k]<v);return q},order(k,o){ord=[k,o?.ascending!==false];return q},limit(n){lim=n;return q},
      then(ok,bad){
        let r=msgs.filter(x=>f.every(fn=>fn(x))).map(x=>({...x}));
        if(ord)r.sort((a,b)=>(a[ord[0]]<b[ord[0]]?-1:a[ord[0]]>b[ord[0]]?1:0)*(ord[1]?1:-1));
        if(lim)r=r.slice(0,lim);
        return Promise.resolve({data:r,error:null}).then(ok,bad);
      }};
    return q;
  };
  c.channel=()=>{const ch={on(_t,_f,cb){window.__rt=cb;return ch},subscribe(cb){setTimeout(()=>cb('SUBSCRIBED'),0);return ch}};return ch};
  // Speicher: welcher Bereich, welcher Pfad (nichts geht ins Netz).
  window.__speicher=[];
  const speicher=c.storage.from.bind(c.storage);
  c.storage.from=bucket=>({...speicher(bucket),
    upload:async(pfad,datei,opt)=>{window.__speicher.push({art:'upload',bucket,pfad,typ:opt?.contentType||''});return {data:{path:pfad},error:null}},
    createSignedUrl:async(pfad,sek)=>{window.__speicher.push({art:'link',bucket,pfad,sek});return {data:{signedUrl:'about:blank'},error:null}}});
  window.__neu=(text,{chat=CP,von=ANTONIA,antwortAuf=null}={})=>{
    const row=m('rt'+(++zaehler),chat,von,text,0,{antwort_auf:antwortAuf});
    msgs.push(row);chats.find(x=>x.id===chat).ungelesen++;
    window.__rt?.({new:{...row}});
  };
  window.__ids={ICH,ANTONIA,YVONNE,CP,CD};
  window.__msgs=msgs;
}

async function boot({width=1400,height=950,touch=false,rows=null}={}){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(rows)await page.addInitScript(r=>{window.__fakeRows=r},rows);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|example\.com/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/app/`);
  await page.waitForTimeout(1200);
  const vorher=await page.evaluate(()=>[...document.querySelectorAll('[data-nav="nachrichten"],[data-office-nachrichten]')].map(e=>e.hidden));
  await page.evaluate(chatsEinrichten);
  await page.evaluate(()=>window.TBA_OFFICE_NACHRICHTEN.starten());
  return {page,errors,vorher};
}
const rpcs=(page,name)=>page.evaluate(n=>window.__rpc.filter(r=>r[0]===n).map(r=>r[1]),name);
// Ein Einfügen wie mit Strg+V (Snipping Tool): ein kleines PNG.
const einfuegen=(page,sel)=>page.evaluate(sel=>{
  const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
  const dt=new DataTransfer();dt.items.add(new File([bytes],'image.png',{type:'image/png'}));
  const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});
  document.querySelector(sel).dispatchEvent(ev);return ev.defaultPrevented;
},sel);

test('am Bildschirm: Liste, Gespräch, gelesen, Erwähnung, Faden, Realtime, An den Assistenten',async()=>{
  const {page,errors,vorher}=await boot();
  try{
    assert.deepEqual(vorher,[true,true,true],'ohne Chat bleiben Seitenleiste, untere Leiste und Menü ohne «Nachrichten»');
    await page.waitForFunction(()=>!document.querySelector('.lens-nav-item[data-nav="nachrichten"]').hidden);
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('[data-nachrichten-badge]')].map(b=>[b.textContent,b.classList.contains('hidden')])),
      [['2',false],['2',false]],'zwei ungelesene im Projekt-Chat');

    // Öffnen: am breiten Bildschirm gleich der erste Chat, der des Projekts.
    await page.click('.lens-nav-item[data-nav="nachrichten"]');
    await page.waitForSelector('[data-nn-id="m4"]');
    assert.equal(await page.evaluate(()=>document.body.dataset.section),'nachrichten');
    assert.equal(await page.textContent('[data-nn-titel]'),'101 Beispielhaus');
    assert.equal(await page.textContent('[data-nn-untertitel]'),'Antonia, du, Yvonne');
    const bild=await page.evaluate(()=>{
      const v=document.querySelector('[data-nn-verlauf]');
      const K=window.TBA_OFFICE_NACHRICHTEN_KERN;
      return {tage:[...v.querySelectorAll('.nn-tag')].map(t=>t.textContent.trim()),
        erwartet:[...new Set(window.__msgs.filter(x=>x.chat_id===window.__ids.CP&&!x.antwort_auf).map(x=>K.tagLabel(x.created_at)))],
        neuVor:v.querySelector('.nn-neu-linie')?.nextElementSibling?.querySelector('[data-nn-id]')?.dataset.nnId,
        gruppen:[...v.querySelectorAll('.nn-gruppe')].map(g=>g.querySelector('.nn-gruppe-kopf strong').textContent),
        img:v.querySelectorAll('img').length,
        m3:v.querySelector('[data-nn-id="m3"] .nn-text').textContent,
        link:v.querySelector('[data-nn-id="m3"] a')?.getAttribute('href'),
        erwaehnung:v.querySelector('[data-nn-id="m4"] .nn-erwaehnung.nn-ich')?.textContent,
        chats:[...document.querySelectorAll('[data-nn-chat]')].map(b=>b.querySelector('strong').textContent)};
    });
    assert.deepEqual(bild.tage,bild.erwartet,'ein Trenner je Tag');
    assert.ok(bild.tage.length>=2);
    assert.equal(bild.neuVor,'m3','«Neu» steht vor der ersten ungelesenen Nachricht');
    assert.deepEqual(bild.gruppen,['Du','Antonia','Yvonne','Antonia']);
    assert.equal(bild.img,0,'kein HTML aus einer Nachricht');
    assert.ok(bild.m3.startsWith('<img src=x onerror="window.__xss=1"> Bodenbelag'),bild.m3);
    assert.equal(bild.link,'https://example.com/muster');
    assert.equal(bild.erwaehnung,'@Gari Beispiel');
    assert.deepEqual(bild.chats,['101 Beispielhaus','Antonia']);
    assert.equal(await page.evaluate(()=>window.__xss),undefined);

    // Gelesen: was offen und sichtbar ist; die Zahl verschwindet.
    await page.waitForFunction(()=>window.__rpc.some(r=>r[0]==='office_chat_gelesen'));
    assert.deepEqual((await rpcs(page,'office_chat_gelesen'))[0],{p_chat:'c0000000-0000-4000-8000-000000000001'});
    await page.waitForFunction(()=>document.querySelector('[data-nachrichten-badge]').classList.contains('hidden'));

    // Erwähnen: «@An» schlägt Antonia vor, Enter nimmt sie; Enter schickt.
    const feld='[data-nn-eingabe="haupt"] [data-nn-text]';
    await page.click(feld);
    await page.keyboard.type('@An');
    await page.waitForSelector('[data-nn-eingabe="haupt"] [data-nn-vorschlaege]:not([hidden]) [data-nn-person]');
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('[data-nn-eingabe="haupt"] [data-nn-person]')].map(b=>b.textContent.trim())),['AAntonia']);
    await page.keyboard.press('Enter');
    assert.equal(await page.inputValue(feld),'@Antonia ');
    await page.keyboard.type('die Pläne liegen im Desktop.');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>window.__rpc.some(r=>r[0]==='office_chat_senden'));
    const gesendet=(await rpcs(page,'office_chat_senden'))[0];
    assert.deepEqual(gesendet,{p_chat:'c0000000-0000-4000-8000-000000000001',p_text:'@Antonia die Pläne liegen im Desktop.',p_antwort_auf:null,
      p_erwaehnt:['22222222-2222-4222-8222-222222222222'],p_dateien:[]});
    await page.waitForSelector('[data-nn-id="n101"]');
    assert.equal(await page.inputValue(feld),'');

    // Faden: «Antworten» öffnet ihn daneben; die Antwort geht an die Nachricht, die Zahl steht darunter.
    await page.hover('[data-nn-id="m2"]');
    await page.click('[data-nn-id="m2"] [data-nn-antworten]');
    await page.waitForSelector('[data-nn-faden]:not([hidden])');
    await page.fill('[data-nn-eingabe="faden"] [data-nn-text]','Bis Freitag passt.');
    await page.click('[data-nn-eingabe="faden"] .nn-senden');
    await page.waitForFunction(()=>window.__rpc.filter(r=>r[0]==='office_chat_senden').length===2);
    assert.equal((await rpcs(page,'office_chat_senden'))[1].p_antwort_auf,'m2');
    await page.waitForSelector('[data-nn-faden-verlauf] [data-nn-id="n102"]');
    await page.waitForFunction(()=>document.querySelector('[data-nn-verlauf] [data-nn-id="m2"] [data-nn-faden-oeffnen]')?.textContent.startsWith('1 Antwort'));

    // Realtime: eine neue Nachricht von Antonia erscheint im offenen Gespräch.
    await page.evaluate(()=>window.__neu('Danke, schaue ich mir an.'));
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-nn-verlauf] .nn-text')].some(t=>t.textContent==='Danke, schaue ich mir an.'));
    assert.equal(await page.evaluate(()=>window.TBA_OFFICE_NACHRICHTEN._stand().realtimeOk),true);

    // Mitteilungen je Chat.
    await page.selectOption('[data-nn-mitteilungen]','erwaehnungen');
    await page.waitForFunction(()=>window.__rpc.some(r=>r[0]==='office_chat_mitteilungen'));
    assert.deepEqual((await rpcs(page,'office_chat_mitteilungen'))[0],{p_chat:'c0000000-0000-4000-8000-000000000001',p_art:'erwaehnungen'});

    // Dateien in jedem Chat: im Projekt in den Desktop, direkt in den Speicher des Chats.
    assert.equal(await page.evaluate(()=>document.querySelector('[data-nn-eingabe="haupt"] [data-nn-anhang]').hidden),false);
    assert.match(await page.getAttribute('[data-nn-eingabe="haupt"] [data-nn-anhang]','title'),/Desktop des Projekts/);
    await page.click('[data-nn-chat="c0000000-0000-4000-8000-000000000002"]');
    await page.waitForSelector('[data-nn-id="m5"]');
    assert.equal(await page.evaluate(()=>document.querySelector('[data-nn-eingabe="haupt"] [data-nn-anhang]').hidden),false);
    assert.equal(await page.getAttribute('[data-nn-eingabe="haupt"] [data-nn-anhang]','title'),'Datei anhängen, auch mit Strg+V');
    assert.equal(await page.getAttribute('[data-nn-eingabe="haupt"] [data-nn-text]','placeholder'),'Nachricht an '+await page.textContent('[data-nn-titel]')+' …');
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('[data-nn-mitteilungen] option')].map(o=>o.value)),['alle','aus'],'in Direktnachrichten keine «Nur @Erwähnungen»');

    // Dem eigenen Assistenten geben: der Chat geht auf, die Nachricht steht im Eingabefeld.
    const knopf=await page.textContent('[data-nn-id="m5"] [data-nn-assistent]');
    assert.match(knopf,/^An \S/);
    assert.doesNotMatch(knopf,/[{}]/);
    await page.evaluate(()=>document.querySelector('[data-nn-id="m5"] [data-nn-assistent]').click());
    await page.waitForFunction(()=>document.body.dataset.section==='assistant'&&document.getElementById('chatInput').value.length>0);
    const zitat=await page.inputValue('#chatInput');
    const tag=await page.evaluate(()=>window.TBA_OFFICE_NACHRICHTEN_KERN.tagLabel(window.__msgs.find(x=>x.id==='m5').created_at));
    assert.ok(zitat.startsWith(`Aus dem Chat «Antonia», Antonia, ${tag} `),zitat);
    assert.ok(zitat.includes('„Kurze Frage zum Termin“'),zitat);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('auf dem Handy: erst die Liste, dann das Gespräch, zurück zur Liste; Mitteilung führt in den Chat',async()=>{
  const {page,errors}=await boot({width:390,height:844,touch:true});
  try{
    await page.waitForFunction(()=>!document.querySelector('.main-nav-item[data-nav="nachrichten"]').hidden);
    await page.evaluate(()=>window.ISABELLA_APP.show('nachrichten'));
    await page.waitForSelector('[data-nn-chat]');
    assert.equal(await page.evaluate(()=>document.querySelector('.nn').dataset.ansicht),'liste');
    assert.equal(await page.isVisible('.nn-gespraech'),false);
    await page.tap('[data-nn-chat="c0000000-0000-4000-8000-000000000001"]');
    await page.waitForSelector('[data-nn-id="m4"]');
    assert.equal(await page.evaluate(()=>document.querySelector('.nn').dataset.ansicht),'gespraech');
    assert.equal(await page.isVisible('.nn-liste'),false);
    // Auf dem Touchscreen schickt Enter nicht: es macht eine neue Zeile.
    await page.tap('[data-nn-eingabe="haupt"] [data-nn-text]');
    await page.keyboard.type('Zeile eins');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>window.__rpc.filter(r=>r[0]==='office_chat_senden').length),0);
    await page.tap('[data-nn-zurueck]:not([data-nn-faden-zu])');
    assert.equal(await page.evaluate(()=>document.querySelector('.nn').dataset.ansicht),'liste');
    // Die Mitteilung öffnet ./#section=nachrichten&chat=<id>.
    await page.evaluate(()=>{location.hash='section=nachrichten&chat=c0000000-0000-4000-8000-000000000002'});
    await page.waitForSelector('[data-nn-id="m5"]');
    assert.equal(await page.evaluate(()=>window.TBA_OFFICE_NACHRICHTEN._stand().aktiv),'c0000000-0000-4000-8000-000000000002');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Strg+V und «+»: Anhänge bis «Senden», im Projekt-Chat in den Desktop, direkt in den Speicher des Chats; ein Fokuszeichen',async()=>{
  const {page,errors}=await boot({rows:{minds_work_folders:[{id:'f1'}],minds_work_files:[{id:'d1',name:'Bildschirmfoto.png'}]}});
  try{
    await page.waitForFunction(()=>!document.querySelector('.lens-nav-item[data-nav="nachrichten"]').hidden);
    await page.click('.lens-nav-item[data-nav="nachrichten"]');
    await page.waitForSelector('[data-nn-id="m4"]');
    const feld='[data-nn-eingabe="haupt"] [data-nn-text]';
    await page.focus(feld);
    assert.equal(await page.$eval(feld,e=>getComputedStyle(e).outlineStyle),'none','kein zweites Rechteck im Feld');
    // Der Ring blendet wie beim Assistenten kurz ein, in der Akzentfarbe des Avatars (Standard seit 06.12.2026: Koralle).
    await page.waitForFunction(()=>{const p=document.createElement('i');p.style.color='var(--m-akzent-ring)';document.body.appendChild(p);
      const ring=getComputedStyle(p).color;p.remove();
      return ring.startsWith('rgba(239, 135, 110')&&getComputedStyle(document.querySelector('[data-nn-eingabe="haupt"] .nn-eingabe-feld')).boxShadow.startsWith(ring)});
    await page.fill(feld,'Siehe Ausschnitt');
    assert.equal(await einfuegen(page,feld),true);
    await page.waitForSelector('[data-nn-eingabe="haupt"] [data-nn-anhaenge]:not([hidden]) .nn-anhang-wartet.is-bild img');
    assert.equal((await rpcs(page,'office_chat_senden')).length,0,'noch nichts gesendet');
    await page.press(feld,'Enter');
    await page.waitForFunction(()=>window.__rpc.some(r=>r[0]==='office_chat_senden'));
    const [gesendet]=await rpcs(page,'office_chat_senden');
    assert.equal(gesendet.p_text,'Siehe Ausschnitt');
    assert.deepEqual(gesendet.p_dateien,[{id:'d1',name:'Bildschirmfoto.png'}]);
    const datei=await page.evaluate(()=>window.__writes.find(w=>w.table==='minds_work_files'&&w.op==='insert')?.value);
    assert.match(datei.name,/^Bildschirmfoto \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.\d{2}\.png$/);
    assert.equal(datei.source_kind,'image');
    assert.equal(await page.$eval('[data-nn-eingabe="haupt"] [data-nn-anhaenge]',b=>b.hidden),true,'nach dem Senden leer');
    assert.deepEqual(await page.evaluate(()=>window.__speicher.map(s=>s.bucket)),['minds-work'],'im Projekt in den Desktop');
    // Direktnachricht: Strg+V und «+» legen Anhänge bereit; gesendet wird der Pfad im eigenen Ordner des Chats.
    await page.click('[data-nn-chat="c0000000-0000-4000-8000-000000000002"]');
    await page.waitForSelector('[data-nn-id="m5"]');
    await page.fill(feld,'Hier der Plan');
    assert.equal(await einfuegen(page,feld),true);
    await page.waitForSelector('[data-nn-eingabe="haupt"] [data-nn-anhaenge]:not([hidden]) .nn-anhang-wartet.is-bild img');
    const [wahl]=await Promise.all([page.waitForEvent('filechooser'),page.click('[data-nn-eingabe="haupt"] [data-nn-anhang]')]);
    await wahl.setFiles({name:'Plan EG.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF\n')});
    await page.waitForFunction(()=>document.querySelectorAll('[data-nn-eingabe="haupt"] .nn-anhang-wartet').length===2);
    assert.equal((await rpcs(page,'office_chat_senden')).length,1,'noch nichts gesendet');
    await page.press(feld,'Enter');
    await page.waitForFunction(()=>window.__rpc.filter(r=>r[0]==='office_chat_senden').length===2);
    const direkt=(await rpcs(page,'office_chat_senden'))[1];
    assert.equal(direkt.p_chat,'c0000000-0000-4000-8000-000000000002');
    assert.equal(direkt.p_text,'Hier der Plan');
    const ordner='c0000000-0000-4000-8000-000000000002/11111111-1111-4111-8111-111111111111/';
    assert.equal(direkt.p_dateien.length,2);
    for(const d of direkt.p_dateien){assert.ok(d.pfad.startsWith(ordner),d.pfad);assert.deepEqual(Object.keys(d).sort(),['name','pfad'])}
    assert.match(direkt.p_dateien[0].name,/^Bildschirmfoto \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.\d{2}\.png$/);
    assert.equal(direkt.p_dateien[1].name,'Plan EG.pdf');
    const hoch=await page.evaluate(()=>window.__speicher.filter(s=>s.art==='upload'&&s.bucket==='office-chat-dateien'));
    assert.deepEqual(hoch.map(h=>h.pfad),direkt.p_dateien.map(d=>d.pfad));
    assert.equal(hoch[1].typ,'application/pdf');
    assert.equal(await page.evaluate(()=>window.__writes.filter(w=>w.table==='minds_work_files').length),1,'nichts in einem Desktop');
    // Die Datei in der Nachricht öffnet über einen kurzen Link.
    const knopf=`[data-nn-datei-pfad="${direkt.p_dateien[1].pfad}"]`;
    await page.waitForSelector(knopf);
    const [tab]=await Promise.all([page.context().waitForEvent('page'),page.click(knopf)]);
    await page.waitForFunction(()=>window.__speicher.some(s=>s.art==='link'));
    assert.deepEqual(await page.evaluate(()=>window.__speicher.filter(s=>s.art==='link').map(s=>[s.bucket,s.sek])),[['office-chat-dateien',900]]);
    await tab.close();
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Eingabefeld wie beim Assistenten: Form, Farben, Knöpfe, Schrift, Fokus',async()=>{
  // Gari (01.12.2026): «tiene que ser el mismo estilo y el mismo diseño» wie im Chat mit dem Assistenten.
  const {page,errors}=await boot();
  try{
    const stil=(feld,plus,senden,text)=>page.evaluate(([feld,plus,senden,text])=>{
      const s=sel=>getComputedStyle(document.querySelector(sel)),r=sel=>document.querySelector(sel).getBoundingClientRect();
      const f=s(feld),p=s(plus),b=s(senden),t=s(text);
      return {feld:{hoehe:Math.round(r(feld).height),radius:f.borderTopLeftRadius,rand:f.borderTopColor+' '+f.borderTopWidth,grund:f.backgroundColor,schatten:f.boxShadow,innen:f.padding,abstand:f.columnGap},
        plus:{breite:Math.round(r(plus).width),hoehe:Math.round(r(plus).height),radius:p.borderTopLeftRadius,grund:p.backgroundColor,farbe:p.color},
        senden:{breite:Math.round(r(senden).width),hoehe:Math.round(r(senden).height),radius:b.borderTopLeftRadius,grund:b.backgroundColor,farbe:b.color},
        text:{schrift:t.fontFamily,groesse:t.fontSize,zeile:t.lineHeight,farbe:t.color,innen:t.padding,hoehe:Math.round(r(text).height),
          platzhalter:getComputedStyle(document.querySelector(text),'::placeholder').color}};
    },[feld,plus,senden,text]);
    // Nach dem Übergang (das Feld des Assistenten blendet den Rand in 0,14 s ein).
    const fokus=async(feld,text)=>{await page.focus(text);await page.waitForTimeout(400);return page.evaluate(([feld,text])=>{const f=getComputedStyle(document.querySelector(feld));
      const o=getComputedStyle(document.querySelector(text)).outlineStyle;return {rand:f.borderTopColor,schatten:f.boxShadow,umriss:o}},[feld,text])};
    await page.evaluate(()=>window.ISABELLA_APP.show('assistant'));
    await page.waitForSelector('#chatInput');
    await page.evaluate(()=>document.activeElement?.blur?.());await page.waitForTimeout(400);
    const assistent=await stil('.composer','#attachButton','#sendButton','#chatInput');
    const assistentFokus=await fokus('.composer','#chatInput');
    await page.evaluate(()=>window.ISABELLA_APP.show('nachrichten'));
    await page.waitForSelector('[data-nn-id="m4"]');
    const H='[data-nn-eingabe="haupt"]';
    await page.evaluate(()=>document.activeElement?.blur?.());await page.waitForTimeout(400);
    const nachrichten=await stil(H+' .nn-eingabe-feld',H+' [data-nn-anhang]',H+' .nn-senden',H+' [data-nn-text]');
    assert.deepEqual(nachrichten,assistent);
    assert.deepEqual(await fokus(H+' .nn-eingabe-feld',H+' [data-nn-text]'),assistentFokus);
    // Dieselben Zeichen: «+» links, der Pfeil rechts.
    const zeichen=sel=>page.$eval(sel+' svg path',p=>p.getAttribute('d'));
    assert.equal(await zeichen(H+' [data-nn-anhang]'),await zeichen('#attachButton'));
    assert.equal(await zeichen(H+' .nn-senden'),await zeichen('#sendButton'));
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
