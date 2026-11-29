// Sprache im Chat (29.11.2026; Gari: «integra la voz al chat … así no funciona tampoco en Claude o en GPT»).
// Offline in Chromium: WebRTC, Supabase, OpenAI and the microphone are synthetic, no network and no real data.
// Checked: the sound wave turns the message field into the voice bar at once; what is said shows under the
// conversation; the Office keeps only what the person says (the voice model's own words are shown, never saved); a
// delegated question goes once to the canonical chat and its checked answer is handed to the voice; checking first
// is a setting; mute, the voice list and «Beenden».
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const source=p=>fileURLToPath(new URL('../../app/'+p,import.meta.url));
const browser=await chromium.launch({headless:true});
test.after(async()=>{await browser.close()});

const FIXTURE=`<!doctype html><html lang="de"><head><meta charset="utf-8"></head><body>
<section id="assistantScreen"><div class="assistant-scroll" style="height:320px;overflow:auto"><div id="messages" class="messages"></div></div>
<div class="composer-wrap"><div class="composer" style="display:flex"><button id="liveButton" type="button">Live sprechen</button><textarea id="chatInput"></textarea></div></div></section>
</body></html>`;

async function makePage({settings=null}={}){
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.abort());
  // A real HTTPS Office page is a secure context (crypto.randomUUID, getUserMedia); about:blank is not.
  await page.route('https://office.fixture.invalid/app/',route=>route.fulfill({status:200,contentType:'text/html',body:FIXTURE}));
  await page.goto('https://office.fixture.invalid/app/');
  await page.evaluate(settings=>{
    if(settings)localStorage.setItem('minds-voice-settings',JSON.stringify(settings));
    window.APP_PROFILE='office';
    window.MINDS_ASSISTANT_TEXT=t=>String(t).replace(/\{(name|Wer|wer|wem|wen)\}/g,'Samantha');
    window.MINDS_SUPABASE_CONFIG={url:'https://office.fixture.invalid',publishableKey:'fixture-publishable'};
    window.MINDS_SUPABASE={auth:{getSession:async()=>({data:{session:{access_token:'fixture-session',user:{id:'11111111-1111-4111-8111-111111111111'}}},error:null})}};
    const fixture={requests:[],sent:[],channels:[],reconciles:0,tracks:[]};
    window.__fixture=fixture;
    window.TBA_OFFICE_ENGINE_CHAT={reconcile:async()=>{fixture.reconciles++;return true}};
    let sequence=0;
    Object.defineProperty(window.crypto,'randomUUID',{configurable:true,value:()=>'11111111-1111-4111-8111-'+String(++sequence).padStart(12,'0')});
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
      const track={kind:'audio',enabled:true,stopped:false,stop(){this.stopped=true}};
      fixture.tracks.push(track);
      return {getTracks:()=>[track],getAudioTracks:()=>[track]};
    }}});
    window.RTCPeerConnection=class{
      constructor(){this.iceGatheringState='complete';this.localDescription=null;this.connectionState='new'}
      addTrack(){}
      addEventListener(){}
      removeEventListener(){}
      createDataChannel(){
        const listeners={};
        const channel={readyState:'open',listeners,addEventListener(type,fn){listeners[type]=fn},
          send(raw){fixture.sent.push(JSON.parse(raw))},close(){this.readyState='closed'}};
        fixture.channels.push(channel);
        return channel;
      }
      async createOffer(){return {type:'offer',sdp:'v=0'+'o'.repeat(100)}}
      async setLocalDescription(v){this.localDescription=v}
      // The data channel only opens after this (real WebRTC); the test may talk once it ran.
      async setRemoteDescription(){fixture.remote=true}
      close(){}
    };
    window.fetch=async(url,options={})=>{
      const body=JSON.parse(options.body||'{}');
      fixture.requests.push({url,body,headers:options.headers||{}});
      const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
      if(url.endsWith('/functions/v1/isabella-live-session')){
        if(body.action==='save_transcript')return json({saved:true,turn_id:body.turn_id});
        // Slower than the request itself, like a real server (CI once spoke before the answer came).
        await new Promise(r=>setTimeout(r,250));
        return json({session:{id:'fixture-live',conversation_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'},transport:{type:'webrtc',sdp:'v=0'+'a'.repeat(80)}},201);
      }
      if(url.endsWith('/functions/v1/isabella-chat'))
        return json({reply:'Geprüfte Antwort: Am Freitag ist die Übergabe.',outcome:{outcome:'answered',proposal_count:0,applied_count:0}});
      throw Error('unexpected network destination');
    };
  },settings);
  await page.addStyleTag({path:source('voice-output.css')});
  for(const p of ['turn-integrity.js','live/canonical.js','live/transcript.js','live/voice-chat.js'])await page.addScriptTag({path:source(p)});
  await page.evaluate(()=>{document.getElementById('liveButton').onclick=()=>window.ISABELLA_VOICE_CHAT.start()});
  return {page,errors};
}
const emit=(page,event)=>page.evaluate(e=>window.__fixture.channels.at(-1).listeners.message({data:JSON.stringify(e)}),event);
const status=page=>page.locator('.voice-bar-status').textContent();
async function startTalking(page){
  await page.click('#liveButton');
  await page.waitForFunction(()=>window.__fixture.channels.length===1&&window.__fixture.remote===true);
  await emit(page,{type:'session.started'});
}

test('Sprachleiste statt Eingabefeld: sofort, ohne Blatt, Rahmen oder Player; «Beenden» bringt das Feld zurück',async()=>{
  const {page,errors}=await makePage();
  try{
    await page.click('#liveButton');
    const an=await page.evaluate(()=>({
      eingabe:getComputedStyle(document.querySelector('.composer')).display,
      leiste:getComputedStyle(document.querySelector('.voice-bar')).display,
      player:document.querySelectorAll('audio[controls],iframe').length,
      audioVersteckt:document.querySelector('audio.voice-audio').hidden
    }));
    assert.deepEqual(an,{eingabe:'none',leiste:'flex',player:0,audioVersteckt:true});
    assert.match(await status(page),/^(Verbinde …|Ich höre zu)$/);
    await page.waitForFunction(()=>window.__fixture.requests.some(r=>r.body.sdp));
    const session=await page.evaluate(()=>window.__fixture.requests.find(r=>r.body.sdp));
    assert.equal(session.body.voice,'nuri');
    assert.equal(session.headers.Authorization,'Bearer fixture-session');
    await emit(page,{type:'session.started'});
    assert.equal(await status(page),'Ich höre zu');
    await page.click('.voice-bar-end');
    const aus=await page.evaluate(()=>({
      eingabe:getComputedStyle(document.querySelector('.composer')).display,
      leiste:getComputedStyle(document.querySelector('.voice-bar')).display,
      aktiv:window.ISABELLA_VOICE_CHAT.isActive(),mikrofon:window.__fixture.tracks.every(t=>t.stopped)
    }));
    assert.deepEqual(aus,{eingabe:'flex',leiste:'none',aktiv:false,mikrofon:true});
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('was gesagt wird, steht unter dem Gespräch; das Office speichert nur die Person, nie die Sprach-KI',async()=>{
  const {page,errors}=await makePage();
  try{
    await startTalking(page);
    await emit(page,{type:'session.input_transcript.delta',delta:'Was steht am Freitag an?',event_id:'u1',start_ms:0,end_ms:500});
    assert.equal(await page.locator('.voice-live-turns .message.user.voice-live').textContent(),'Was steht am Freitag an?');
    await emit(page,{type:'session.output_transcript.delta',delta:'Moment, ich schaue nach.',event_id:'a1',start_ms:700,end_ms:1200});
    assert.equal(await status(page),'Samantha spricht');
    assert.equal(await page.locator('.voice-live-turns .message.assistant.voice-live .voice-live-tag').textContent(),'Samantha · gesprochen');
    // The person's turn is saved once the voice answers; then the conversation shows it and the live line goes.
    await page.waitForFunction(()=>window.__fixture.requests.some(r=>r.body.action==='save_transcript')&&
      !document.querySelector('.voice-live-turns .message.user'));
    const saved=await page.evaluate(()=>window.__fixture.requests.filter(r=>r.body.action==='save_transcript').map(r=>[r.body.author,r.body.text]));
    assert.deepEqual(saved,[['gari','Was steht am Freitag an?']]);
    assert.ok(await page.evaluate(()=>window.__fixture.reconciles)>=1);
    // A new sentence of the person replaces what the voice said (heard, not kept).
    await emit(page,{type:'session.input_transcript.delta',delta:'Danke.',event_id:'u2',start_ms:2000,end_ms:2300});
    assert.equal(await page.locator('.voice-live-turns .message.assistant').count(),0);
    assert.equal(await page.locator('.voice-live-turns .message.user.voice-live').textContent(),'Danke.');
    await page.click('.voice-bar-end');
    await page.waitForFunction(()=>window.__fixture.requests.filter(r=>r.body.action==='save_transcript').length===2);
    assert.deepEqual(await page.evaluate(()=>window.__fixture.requests.filter(r=>r.body.action==='save_transcript').map(r=>r.body.author)),['gari','gari']);
    assert.equal(await page.locator('.voice-live-turns .voice-live').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('eine delegierte Frage geht einmal an den Chat; nur die geprüfte Antwort geht an die Stimme',async()=>{
  const {page,errors}=await makePage();
  try{
    await startTalking(page);
    await emit(page,{type:'session.input_transcript.delta',delta:'Was steht am Freitag an?',event_id:'u1',start_ms:0,end_ms:500});
    await emit(page,{type:'session.delegation.created',delegation:{id:'deleg_00001',target:'client'},offset_ms:300});
    await page.waitForFunction(()=>window.__fixture.sent.some(m=>m.type==='session.commentary.append'));
    const calls=await page.evaluate(()=>window.__fixture.requests.filter(r=>r.url.endsWith('/isabella-chat')).map(r=>r.body));
    assert.equal(calls.length,1);
    assert.equal(calls[0].message,'Was steht am Freitag an?');
    assert.equal(calls[0].voice_delegation,true);
    assert.equal(calls[0].voice_conversation_id,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    const sent=await page.evaluate(()=>window.__fixture.sent.map(m=>[m.type,m.delegation_id,m.content]));
    assert.deepEqual(sent[0],['session.thinking.append','deleg_00001','']);
    assert.deepEqual(sent.at(-1),['session.commentary.append','deleg_00001','Geprüfte Antwort: Am Freitag ist die Übergabe.']);
    assert.equal(await status(page),'Ich höre zu');
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('«Text prüfen» als Einstellung: erst nach «Senden» geht die Frage an den Chat',async()=>{
  const {page,errors}=await makePage({settings:{voice:'juni',review:true}});
  try{
    await startTalking(page);
    assert.equal(await page.evaluate(()=>window.__fixture.requests.find(r=>r.body.sdp).body.voice),'juni');
    await emit(page,{type:'session.input_transcript.delta',delta:'Leg einen Termin an',event_id:'u1',start_ms:0,end_ms:500});
    await emit(page,{type:'session.delegation.created',delegation:{id:'deleg_00002',target:'client'},offset_ms:300});
    await page.waitForSelector('.voice-review');
    assert.equal(await page.locator('.voice-review-text').inputValue(),'Leg einen Termin an');
    assert.equal(await status(page),'Prüf den Text im Chat');
    assert.equal(await page.evaluate(()=>window.__fixture.requests.filter(r=>r.url.endsWith('/isabella-chat')).length),0);
    await page.fill('.voice-review-text','Leg einen Termin am Montag an');
    await page.click('.voice-review-send');
    await page.waitForFunction(()=>window.__fixture.requests.some(r=>r.url.endsWith('/isabella-chat')));
    assert.equal(await page.evaluate(()=>window.__fixture.requests.find(r=>r.url.endsWith('/isabella-chat')).body.message),'Leg einen Termin am Montag an');
    assert.equal(await page.locator('.voice-review').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});

test('stumm, Stimme und Prüfen in den Einstellungen der Leiste; die Office-Liste hat keine Originalstimme',async()=>{
  const {page,errors}=await makePage();
  try{
    await startTalking(page);
    await page.click('.voice-bar-mute');
    assert.deepEqual(await page.evaluate(()=>({an:window.__fixture.tracks[0].enabled,gedrueckt:document.querySelector('.voice-bar-mute').getAttribute('aria-pressed')})),
      {an:false,gedrueckt:'true'});
    assert.equal(await status(page),'Mikrofon aus');
    await page.click('.voice-bar-mute');
    assert.equal(await page.evaluate(()=>window.__fixture.tracks[0].enabled),true);
    await page.click('.voice-bar-settings');
    assert.equal(await page.locator('.voice-settings').isVisible(),true);
    assert.deepEqual(await page.locator('.voice-settings-voice option').evaluateAll(o=>o.map(x=>x.value)),['nuri','brise','juni','flitz','marin','cedar','sage']);
    assert.equal(await page.locator('.voice-settings-hint').isVisible(),true,'gilt ab dem nächsten Gespräch');
    assert.equal(await page.locator('.voice-settings-review').isChecked(),false,'wie bei Claude geht ein Satz direkt weiter');
    await page.selectOption('.voice-settings-voice','brise');
    await page.check('.voice-settings-review');
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('minds-voice-settings'))),{voice:'brise',review:true});
    assert.match(await page.locator('.voice-settings').textContent(),/Stimme für Samantha[\s\S]*Text prüfen, bevor er an Samantha geht[\s\S]*Der Ton wird nicht gespeichert\./);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
});
