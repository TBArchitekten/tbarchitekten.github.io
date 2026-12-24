// Chromium: die KI des Terminplans als Planer (v0.8, 07.12.2026). Der Chef fragte: Weihnachtspause 23.12.–10.01.
// berücksichtigen, Fertigstellung LPH 5 am 30.03.2027 halten. Die KI antwortet mit Schritten; der Editor rechnet sie mit
// dem eigenen Netzplan nach, zeigt die Folgen, sichert beim Übernehmen die bisherige Fassung und speichert als KI-Änderung.
// Supabase und KI sind lokale Attrappen – kein Netz, keine Produktion. Plan: öffentliches Muster LPH 5 (Testhaus).
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {fensterJa,fragen} from './fixtures/fenster.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);

const root=fileURLToPath(new URL('../../',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return}
  fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)});
}).listen(0);
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close();server.close()});

const C=require('../../office-core.js');
const tpl=JSON.parse(fs.readFileSync(path.join(root,'supabase/seed/terminplan-templates.json'),'utf8')).find(x=>x.phase==='LPH5');
const state=C.cloneStateForProject(tpl.state,{start:'2026-11-02',number:'T-05',name:'Testhaus',phase:'LPH5',version:tpl.version,
  today:'2026-11-30',extraNonWorkingDates:['2026-12-24','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-04','2027-01-05']});
const ICH='11111111-1111-4111-8111-111111111111';
const plan={id:'tp-t',owner_id:ICH,project_id:'p-t',project_number:'T-05',project_name:'Testhaus',phase:'LPH5',template_version:tpl.version,
  updated_at:'2026-11-30T08:00:00Z',server_revision:3,is_archived:false,state};
const leer=x=>({vorgaenge:[],von:null,bis:null,at:null,vorgaenger:null,art:null,abstand_at:null,name:null,gruppe:null,
  verantwortlich:null,neue_id:null,vorgangsart:null,...x});
const HALTEN=[leer({typ:'arbeitsfrei',von:'2026-12-23',bis:'2027-01-10'}),leer({typ:'dauer',vorgaenge:['t062'],at:7}),
  leer({typ:'beziehung',vorgaenge:['t063','t064'],vorgaenger:'t062',art:'AA',abstand_at:2})];

const fake=antwort=>`(function(){
  const rows={office_members:[{user_id:'${ICH}',email:'t@fixture.invalid',display_name:'Test Kollegin',role:'member',is_active:true,must_change_password:false}],
    office_terminplan_instances:[${JSON.stringify(plan)}],office_projects:[{id:'p-t',number:'T-05',name:'Testhaus',projektleiter_id:'${ICH}'}],
    office_project_members:[{user_id:'${ICH}'}],office_terminplan_dialogue_messages:[],office_terminplan_sources:[],office_terminplan_versions:[]};
  window.__versionen=[];window.__ki=[];window.__anfragen=[];window.__nachrichten=[];
  function builder(table){let single=false;const filter=[];let insert=null;const q={};
    ['select','neq','in','is','lt','lte','gt','gte','order','limit','range','match','not','or','filter','contains'].forEach(k=>q[k]=()=>q);
    q.eq=(k,v)=>{filter.push([k,v]);return q};
    q.insert=x=>{insert=x;if(table==='office_terminplan_versions')window.__versionen.push(x);
      if(table==='office_terminplan_dialogue_messages')window.__nachrichten.push(x);return q};
    ['update','upsert','delete'].forEach(k=>q[k]=()=>q);
    q.single=()=>{single=true;return q};q.maybeSingle=()=>{single=true;return q};
    q.then=(ok,bad)=>{
      if(insert)return Promise.resolve({data:null,error:null}).then(ok,bad);
      let r=(rows[table]||[]).filter(row=>filter.every(([k,v])=>!(k in row)||row[k]===v));
      return Promise.resolve({data:single?JSON.parse(JSON.stringify(r[0]||null)):JSON.parse(JSON.stringify(r)),error:null}).then(ok,bad)};
    return q}
  const session={access_token:'fake',user:{id:'${ICH}',email:'t@fixture.invalid'},expires_at:Math.floor(Date.now()/1000)+3600};
  const client={auth:{getSession:async()=>({data:{session},error:null}),getUser:async()=>({data:{user:session.user},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from:builder,
    rpc:async(name,args)=>{
      if(name==='office_terminplan_ki_speichern'){
        window.__ki.push(args);
        const row=rows.office_terminplan_instances[0];
        if(row.server_revision!==args.p_revision)return {data:[],error:null};
        row.state=JSON.parse(JSON.stringify(args.p_state));row.server_revision++;
        return {data:[{id:row.id,server_revision:row.server_revision}],error:null};
      }
      if(name==='office_ai_consume_request')return {data:true,error:null};
      return {data:null,error:null};
    },
    functions:{invoke:async(name,{body})=>{
      window.__anfragen.push(body);
      if(body.action==='status')return {data:{ready:true,mode:'openai_structured_intent',can_edit:true,version:'office-ai-v0.4',model:'modell-x'},error:null};
      if(body.action==='auto')return {data:${JSON.stringify(antwort)},error:null};
      return {data:null,error:null};
    }},
    storage:{from:()=>({upload:async()=>({error:null}),remove:async()=>({error:null}),download:async()=>({data:null,error:null}),createSignedUrl:async()=>({data:null,error:null})})},
    channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
  window.supabase={createClient:()=>client};
})();`;

async function oeffne(antwort){
  const ctx=await browser.newContext({viewport:{width:1400,height:900}});
  const page=await ctx.newPage();const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('dialog',d=>{fehler.push('Kasten des Browsers: '+d.message());void d.accept()});await fensterJa(page);
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fake(antwort)}));
  await page.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
  await page.goto(`http://localhost:${server.address().port}/terminplan.html?id=tp-t&assistant=window`);
  await page.waitForFunction(()=>/Bearbeitung/.test(document.querySelector('#officeMode')?.textContent||''));
  await page.waitForFunction(()=>/Automatisch aktiv/.test(document.querySelector('#dialogueAIStatus')?.textContent||''));
  return {ctx,page,fehler};
}
const sende=async(page,text)=>{await page.fill('#dialogueInput',text);await page.click('#dialogueSend')};

test('Weihnachtspause und M07 halten: Vorschlag mit Folgen, Übernehmen sichert und speichert als KI-Änderung',async()=>{
  const {ctx,page,fehler}=await oeffne({version:'office-ai-v0.8',source:'office_ai_planer',authority:'none',base_revision:3,model:'modell-x',
    result:{art:'vorschlag',text:'Ich trage die Weihnachtspause ein. Damit M07 am 30.03.2027 bleibt, hat das Finalisieren 7 statt 10 AT.',
      schritte:HALTEN,annahmen:['Kürzung bei eigener Leistung (ARC)']},bericht:null,runden:3});
  try{
    await sende(page,'Kannst du bitte die zweiwöchige Weihnachtspause vom 23.12.2026 bis 10.01.2027 berücksichtigen? Die Fertigstellung LPH 5 zum 30. März 2027 soll bleiben.');
    await page.waitForFunction(()=>!document.querySelector('#dialogueProposal').hidden);
    const verlauf=await page.textContent('#dialogueStream');
    assert.match(verlauf,/Ich trage die Weihnachtspause ein\. Damit M07 am 30\.03\.2027 bleibt, hat das Finalisieren 7 statt 10 AT\.\s*Annahmen: Kürzung bei eigener Leistung \(ARC\)\s*Vorschau: 27 Termine ändern sich · 3 arbeitsfreie Tage neu \(23\.12\.2026, 07\.01\.2027, 08\.01\.2027\) · Freigabe-Meilenstein bleibt am 30\.03\.2027 · keine Termingrenze neu überschritten\./);
    assert.match(await page.textContent('#dialogueProposalText'),/^Vorschlag: 27 Termine ändern sich · 3 arbeitsfreie Tage neu/);
    if(process.env.TERMINPLAN_FOTOS)await page.screenshot({path:path.join(process.env.TERMINPLAN_FOTOS,'planer-vorschlag.png')});
    const anfrage=(await page.evaluate(()=>window.__anfragen)).find(a=>a.action==='auto');
    assert.deepEqual([anfrage.expected_revision,anfrage.plan_id],[3,'tp-t']);
    assert.equal(await page.isEnabled('#dialogueApprove'),true);
    await page.click('#dialogueApprove');
    await page.waitForFunction(()=>/Gespeichert: Die Änderung steht im Terminplan \(Revision \d+\)/.test(document.querySelector('#dialogueStream')?.textContent||''),null,{timeout:15000});
    const dialoge=await fragen(page);assert.equal(dialoge.length,1);
    assert.match(dialoge[0],/^Diese Planänderung übernehmen\?\n\nNeu arbeitsfrei: 23\.12\.2026, 07\.01\.2027, 08\.01\.2027\n/);
    assert.match(dialoge[0],/\nAusführungsplanung finalisieren und Prüfhinweise einarbeiten: 10 → 7 AT, neu 18\.03\.2027–30\.03\.2027\n/);
    assert.match(dialoge[0],/Freigabe-Meilenstein: 30\.03\.2027 \(bleibt\)\n\nDie bisherige Fassung wird vorher als Version gesichert\.$/);
    const versionen=await page.evaluate(()=>window.__versionen);
    assert.equal(versionen.length,1);
    assert.match(versionen[0].label,/^Vor Planänderung · \d{4}-\d{2}-\d{2} · Revision 3$/);
    assert.equal(versionen[0].state.project.calendar.nonWorkingDates.includes('2027-01-08'),false,'gesichert wird der alte Stand');
    const ki=await page.evaluate(()=>window.__ki);
    assert.equal(ki.length,1);
    assert.equal(ki[0].p_revision,3);
    assert.match(ki[0].p_anfrage,/^Kannst du bitte die zweiwöchige Weihnachtspause/);
    const neu=new Map(ki[0].p_state.tasks.map(t=>[t.id,t]));
    assert.deepEqual([neu.get('t062').start,neu.get('t062').end,neu.get('m60').end],['2027-03-18','2027-03-30','2027-03-30']);
    assert.ok(ki[0].p_state.project.calendar.nonWorkingDates.includes('2027-01-08'));
    assert.equal(await page.evaluate(()=>document.querySelector('#dialogueProposal').hidden),true);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});

test('Antwort und Rückfrage: kein Vorschlag, nichts gespeichert; ein veralteter Stand wird abgelehnt',async()=>{
  let {ctx,page,fehler}=await oeffne({version:'office-ai-v0.8',source:'office_ai_planer',authority:'none',base_revision:3,model:'modell-x',
    result:{art:'rueckfrage',text:'Variante A: Finalisieren kürzen (M07 bleibt 30.03.). Variante B: M07 am 02.04.2027. Welche nehmen wir?',schritte:[],annahmen:[]},bericht:null,runden:2});
  try{
    await sende(page,'Weihnachtspause 23.12.–10.01. berücksichtigen');
    await page.waitForFunction(()=>/Welche nehmen wir\?/.test(document.querySelector('#dialogueStream')?.textContent||''));
    assert.equal(await page.evaluate(()=>document.querySelector('#dialogueProposal').hidden),true);
    assert.deepEqual(await page.evaluate(()=>window.__ki),[]);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
  ({ctx,page,fehler}=await oeffne({version:'office-ai-v0.8',source:'office_ai_planer',authority:'none',base_revision:2,model:'modell-x',
    result:{art:'vorschlag',text:'Alt.',schritte:HALTEN,annahmen:[]},bericht:null,runden:1}));
  try{
    await sende(page,'Weihnachtspause 23.12.–10.01. berücksichtigen');
    await page.waitForFunction(()=>/Die Antwort der KI passt nicht zum aktuellen Stand\. Es wurde nichts geändert\./.test(document.querySelector('#dialogueStream')?.textContent||''));
    assert.equal(await page.evaluate(()=>document.querySelector('#dialogueProposal').hidden),true);
    assert.deepEqual(fehler,[]);
  }finally{await ctx.close()}
});
