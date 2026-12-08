// Chromium · Wartezeit sichtbar (Gari, 08.12.2026: «que en el tiempo de espera uno va viendo lo que la IA hace, así se de
// cuenta uno que la IA está trabajando … Sería bueno para todos los asistentes esto. Dots también lo hace igual, inclusive
// con emojis, también después de que le envío un mensaje, aparece durante unos segundos un mensaje de gelesen»).
// Chat und Thread zeigen den Schritt von jetzt und die erledigten Schritte (höchstens vier); «Gelesen» erscheint, sobald
// der Server die Nachricht hat, und geht nach einigen Sekunden. Die Werkzeug-Assistenten nennen, nach der Zeit gestuft,
// was sie tun. Supabase und der Motor sind Attrappen der Tests – kein Netz, keine Produktion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const fake=fs.readFileSync(new URL('./fixtures/fake-supabase.js',import.meta.url),'utf8');
const kostenFake=fs.readFileSync(new URL('./fixtures/fake-supabase-kosten.js',import.meta.url),'utf8');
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
const adresse=p=>`http://localhost:${server.address().port}/${p}`;
const P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

// Der Motor als Attrappe: jede Anfrage an isabella-chat bekommt einen offenen Strom, den der Test Ereignis für Ereignis füllt.
const motor=()=>{
  const echt=window.fetch.bind(window);
  window.__motor={anfragen:[],strom:null};
  window.__sende=(art,daten)=>window.__motor.strom.enqueue(new TextEncoder().encode('event: '+art+'\ndata: '+JSON.stringify(daten)+'\n\n'));
  window.__schliesse=()=>window.__motor.strom.close();
  window.fetch=async(url,opt)=>{
    if(String(url).includes('/functions/v1/isabella-chat')){
      window.__motor.anfragen.push(JSON.parse(opt?.body||'{}'));
      return new Response(new ReadableStream({start(c){window.__motor.strom=c}}),{headers:{'content-type':'text/event-stream'}});
    }
    return echt(url,opt);
  };
};
async function oeffneApp(hash,rows={}){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)|open-meteo/,r=>r.abort());
  await page.addInitScript(rows=>{window.__fakeRows=rows},rows);
  await page.addInitScript(motor);
  await page.goto(adresse('app/'+hash));
  return {page,errors};
}
const sende=(page,phase)=>page.evaluate(phase=>window.__sende('progress',{phase}),phase);
const jetzt=(page,sel)=>page.$eval(sel,e=>e.textContent.trim()).catch(()=>null);

test('Chat: «Gelesen», der Schritt von jetzt mit Emoji, darunter die erledigten (höchstens vier); am Ende nichts davon',async()=>{
  const {page,errors}=await oeffneApp('#section=assistant');
  try{
    await page.waitForFunction(()=>document.querySelector('#assistantScreen .composer'));
    await page.fill('#chatInput','Was steht diese Woche an?');
    await page.click('#sendButton');
    await page.waitForFunction(()=>!!window.__motor.strom);
    assert.match(await jetzt(page,'#isabellaChatActivity'),/^📨 Wird an .+ gesendet …$/);
    assert.equal(await page.$('#isabellaChatGelesen'),null,'noch nicht gelesen');

    // Der Server hat die Nachricht: «Gelesen» direkt unter ihr.
    await sende(page,'reading');
    await page.waitForSelector('#isabellaChatGelesen');
    assert.equal(await page.$eval('#isabellaChatGelesen',g=>g.previousElementSibling?.matches('.message.user')&&g.textContent),'Gelesen');
    assert.match(await jetzt(page,'#isabellaChatActivity'),/^📚 .+ sammelt den Zusammenhang …$/);

    const schritte=()=>page.$$eval('#isabellaChatSchritte li',l=>l.map(x=>x.textContent));
    await sende(page,'thinking');
    await page.waitForFunction(()=>/^💭 .+ denkt nach …$/.test(document.getElementById('isabellaChatActivity')?.textContent||''));
    assert.deepEqual(await schritte(),['✓ Zusammenhang gesammelt']);
    await sende(page,'tool:search_calendar');
    await page.waitForFunction(()=>/^📅 .+ schaut in den Kalender …$/.test(document.getElementById('isabellaChatActivity')?.textContent||''));
    assert.deepEqual(await schritte(),['✓ Zusammenhang gesammelt','✓ Nachgedacht']);
    // Eine Phase ohne Text zeigt nichts (nie ein interner Name).
    await sende(page,'tool:interne_pruefung');
    await sende(page,'thinking');
    await page.waitForFunction(()=>document.querySelectorAll('#isabellaChatSchritte li').length===3);
    assert.doesNotMatch(await page.$eval('#messages',m=>m.textContent),/interne_pruefung/);
    await sende(page,'tool:web_search');
    await sende(page,'tool:office_anleitung');
    await page.waitForFunction(()=>/^📖 .+ liest in der Anleitung des Office …$/.test(document.getElementById('isabellaChatActivity')?.textContent||''));
    assert.deepEqual(await schritte(),['✓ Nachgedacht','✓ Kalender angesehen','✓ Nachgedacht','✓ Im Internet gesucht'],'höchstens vier, die neuesten unten');
    const farbe=await page.$eval('#isabellaChatSchritte',e=>getComputedStyle(e).color);
    assert.equal(farbe,'rgb(112, 115, 122)','leise, in --m-ink-faint');

    // «Gelesen» geht nach einigen Sekunden.
    await page.waitForFunction(()=>!document.getElementById('isabellaChatGelesen'),null,{timeout:7000});

    // Der Text kommt: «antwortet», der letzte Schritt in der Liste.
    await page.evaluate(()=>window.__sende('delta',{text:'Diese Woche'}));
    await page.waitForFunction(()=>/^✍️ .+ antwortet …$/.test(document.getElementById('isabellaChatActivity')?.textContent||''));
    assert.equal((await schritte()).at(-1),'✓ Anleitung gelesen');
    // Reihenfolge: Schritt von jetzt, erledigte Schritte, dann der Text, der gerade kommt.
    assert.deepEqual(await page.$$eval('#messages > *',l=>l.slice(-3).map(e=>e.id||e.className)),
      ['isabellaChatActivity','isabellaChatSchritte','message assistant message-streaming']);
    assert.equal(await jetzt(page,'#messages .message-streaming'),'Diese Woche');
    await page.evaluate(()=>{window.__sende('final',{reply:'Diese Woche steht die Abgabe an.',outcome:{outcome:'answered',proposal_count:0,applied_count:0}});window.__schliesse()});
    await page.waitForFunction(()=>!document.getElementById('isabellaChatActivity')&&!document.getElementById('isabellaChatSchritte'));
    assert.equal((await page.evaluate(()=>window.__motor.anfragen)).length,1);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Thread: dieselben Schritte in einer Zeile unter dem Schritt von jetzt; «Gelesen» unter der Frage',async()=>{
  const {page,errors}=await oeffneApp('#section=work',{
    isabella_projects:[{id:P,client_key:P,name:'Beispielhaus',number:'101',archived:false}],
    office_projects:[{id:P,number:'101',name:'Beispielhaus',status:'aktiv'}],
    minds_work_threads:[{id:'th1',project_id:P,conversation_id:'conv1',title:'Türen',summary:'',status:'active',sort_order:0,
      last_activity_at:'2026-12-01T10:00:00Z',updated_at:'2026-12-01T10:00:00Z',metadata:{}}],
    conversation_messages:[]});
  try{
    await page.evaluate(P=>{localStorage.setItem('minds-work-project',P);localStorage.setItem('minds-work-view','threads')},P);
    await page.reload();
    await page.waitForSelector('[data-work-thread="th1"]',{timeout:10000});
    await page.click('[data-work-thread="th1"]');
    await page.waitForSelector('#workThreadInput');
    await page.fill('#workThreadInput','Welche Türen fehlen noch?');
    await page.click('#workThreadForm .send');
    await page.waitForFunction(()=>!!window.__motor.strom);
    assert.equal(await jetzt(page,'#workThreadProgress'),'📨 Nachricht wird gesendet …');
    await sende(page,'reading');
    await page.waitForSelector('#workThreadGelesen');
    assert.equal(await page.$eval('#workThreadGelesen',g=>g.previousElementSibling?.matches('.work-thread-message.user')&&g.textContent),'Gelesen');
    await sende(page,'thinking');
    await sende(page,'tool:search_work');
    await page.waitForFunction(()=>/^📂 .+ durchsucht die Projektunterlagen …$/.test(document.getElementById('workThreadProgress')?.textContent||''));
    assert.equal(await jetzt(page,'#workThreadSchritte'),'✓ Zusammenhang gesammelt · ✓ Nachgedacht');
    const zeile=await page.$eval('#workThreadSchritte',e=>({weiss:getComputedStyle(e).whiteSpace,hoehe:Math.round(e.getBoundingClientRect().height)}));
    assert.equal(zeile.weiss,'nowrap');
    assert.ok(zeile.hoehe<=22,'eine Zeile '+JSON.stringify(zeile));
    await page.evaluate(()=>{window.__sende('final',{reply:'Es fehlen zwei Türen.',outcome:{outcome:'answered',proposal_count:0,applied_count:0}});window.__schliesse()});
    await page.waitForFunction(()=>/^Antwort erhalten\.$/.test(document.getElementById('workThreadProgress')?.textContent||''));
    assert.equal(await page.$eval('#workThreadSchritte',e=>e.hidden),true,'nach der Antwort keine Schritte mehr');
    assert.equal((await page.evaluate(()=>window.__motor.anfragen))[0].context?.work_thread?.id??'th1','th1');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('Werkzeug-Assistent (Kostenberechnung): neben den Punkten, was er tut, nach der Zeit gestuft; danach weg',async()=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await ctx.newPage();
  const fehler=[];page.on('pageerror',e=>fehler.push(e.message));
  try{
    await page.clock.install();
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:kostenFake}));
    await page.route(/supabase\.co/,r=>r.abort());
    await page.goto(adresse('kostenberechnung.html'));
    await page.locator('h1',{hasText:'Kostenberechnungen'}).waitFor();
    await page.click('[data-act="neu"]');
    await page.locator('#kbNeu button[type="submit"]').click();
    await page.waitForURL(/kostenberechnung\.html\?id=/);
    await page.locator('h1',{hasText:'Testhaus'}).waitFor();
    // Die KI antwortet erst, wenn der Test es sagt.
    await page.evaluate(()=>{window.__fake.ki=(name,body)=>body?.action==='status'
      ?{data:{ready:true,version:'office-kosten-ai-v2',model:'test-modell',can_edit:true},error:null}
      :new Promise(r=>{window.__antworte=()=>r({data:null,error:{message:'Testende'}})})});
    await page.click('#asToggle');
    await page.waitForFunction(()=>/test-modell/.test(document.getElementById('asModell')?.textContent||''));
    await page.fill('#asText','Was fehlt noch in der Kostengruppe 300?');
    await page.click('#asSenden');
    const warten='#kbAssistent .as-msg.denkt .assistent-warten';
    await page.waitForSelector(warten);
    assert.equal(await jetzt(page,warten),'📊 Der KI-Assistent geht die Kostenberechnung durch …');
    assert.equal(await page.$eval('#kbAssistent .as-msg.denkt',e=>e.getAttribute('role')),'status');
    await page.clock.fastForward(26000);
    await page.waitForFunction(s=>document.querySelector(s)?.textContent==='🧠 Der KI-Assistent denkt gründlicher nach …',warten);
    await page.clock.fastForward(35000);
    await page.waitForFunction(s=>document.querySelector(s)?.textContent==='⏳ Das dauert etwas länger, der KI-Assistent arbeitet noch …',warten);
    await page.evaluate(()=>window.__antworte());
    await page.waitForFunction(()=>!document.querySelector('#kbAssistent .as-msg.denkt'));
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
