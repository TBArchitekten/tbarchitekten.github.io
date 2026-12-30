// Verbundene Apps arbeiten über ihren Konnektor (30.12.2026). Ohne Netz: wer fragt, der Ausweis des Konnektors, und dass jede Funktion,
// die mit dem Dienstschlüssel arbeitet, zuerst fragt, ob eine Person vor ihr steht. Was die Datenbank annimmt, prüft
// tests/sql/office-verbundene-apps-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {ausweis,ausweisKopf,werFragt,KOPF} from '../supabase/functions/_office/konnektor.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const token=claims=>['{"alg":"ES256"}',JSON.stringify(claims),'x'].map(x=>Buffer.from(x).toString('base64url')).join('.');
const ID='f9900000-0000-4000-8000-00000000000a';

test('Wer fragt: zuerst wie immer; nimmt der Anmeldedienst den Token einer App dort nicht mehr an, seine Auskunft für Apps',async()=>{
  const sb=user=>({auth:{getUser:async()=>({data:{user}})}}),url='https://x.invalid',gerufen=[];
  const holen=antwort=>async(u,o)=>{gerufen.push([u,o.headers.Authorization]);return antwort};
  assert.deepEqual(await werFragt(sb({id:ID}),token({}),{url,key:'k',holen:holen(null)}),{id:ID});assert.equal(gerufen.length,0);
  const app=token({sub:ID,client_id:'app'});
  assert.deepEqual(await werFragt(sb(null),app,{url,key:'k',holen:holen({ok:true,json:async()=>({sub:ID})})}),{id:ID});
  assert.deepEqual(gerufen.pop(),[url+'/auth/v1/oauth/userinfo','Bearer '+app]);
  assert.equal(await werFragt(sb(null),app,{url,key:'k',holen:holen({ok:false,json:async()=>({})})}),null,'abgelaufen');
  assert.equal(await werFragt(sb(null),app,{url,key:'k',holen:holen({ok:true,json:async()=>({sub:'kein-uuid'})})}),null);
  assert.equal(await werFragt(sb(null),app,{url,key:'k',holen:async()=>{throw Error('Netz')}}),null);
  gerufen.length=0;assert.equal(await werFragt(sb(null),token({sub:ID}),{url,key:'k',holen:holen(null)}),null);assert.equal(gerufen.length,0,'für eine Person gilt nur die eine Auskunft');
});

test('Der Ausweis: aus der Datenbank, zehn Minuten gemerkt; fehlt er, geht kein Kopf mit und es wird wieder gefragt',async()=>{
  let n=0,wert=null;const dienst={from:t=>({select:()=>({eq:(k,v)=>({maybeSingle:async()=>{n++;assert.deepEqual([t,k,v],['isabella_runtime_secrets','key','office_muster_konnektor']);return {data:wert?{value:wert}:null}}})})})};
  assert.equal(await ausweis(dienst,1000),'');assert.equal(await ausweis(dienst,2000),'');assert.equal(n,2);assert.deepEqual(ausweisKopf(''),{});
  wert='a'.repeat(64);assert.equal(await ausweis(dienst,3000),wert);wert='b'.repeat(64);
  assert.equal(await ausweis(dienst,3000+599000),'a'.repeat(64));assert.equal(await ausweis(dienst,3000+601000),wert,'danach gilt der neue');
  assert.deepEqual(ausweisKopf(wert),{[KOPF]:wert});
  assert.match(read('supabase/migrations/20261230093000_office_verbundene_apps.sql'),new RegExp("->> '"+KOPF+"'"),'derselbe Kopf wie in der Datenbank');
});

test('Wer mit dem Dienstschlüssel arbeitet und einen Token annimmt, fragt vorher nach der verbundenen App oder lässt die Datenbank mit der Anmeldung entscheiden',()=>{
  const offen=[];
  for(const n of readdirSync(new URL('../supabase/functions/',import.meta.url))){
    const p='supabase/functions/'+n+'/index.ts';if(n.startsWith('_')||!existsSync(new URL('../'+p,import.meta.url)))continue;
    const src=read(p);if(!/auth\.getUser\(/.test(src)||!/SERVICE_ROLE|dienstFuer/.test(src))continue;
    // Zwei Wege: die Frage selbst, oder die erste Abfrage geht mit dem Kopf der Person an die Mitgliederliste.
    const fragt=/connectedApp\((?:req|token)\)/.test(src),mitglied=/global:\s*\{\s*headers:\s*\{\s*Authorization:\s*authHeader/.test(src)&&/sb\.from\("office_members"\)/.test(src);
    if(!fragt&&!mitglied)offen.push(n);
  }
  assert.deepEqual(offen,[]);
});

test('Im CI läuft beides: die Regel in der Datenbank und der Konnektor gegen die echten Dienste',()=>{
  const ci=read('.github/workflows/verify.yml');
  for(const s of ["- 'tests/sql/office-verbundene-apps-*.sql'","- 'tests/local/office-verbundene-apps.local.mjs'",'< tests/sql/office-verbundene-apps-acceptance.sql','< tests/sql/office-verbundene-apps-fixtures.sql','node tests/local/office-verbundene-apps.local.mjs'])assert.ok(ci.includes(s),s);
});

test('Was laufend an Browser geht, trägt die Regel für verbundene Apps',()=>{
  const alle=readdirSync(new URL('../supabase/migrations/',import.meta.url)).map(f=>read('supabase/migrations/'+f)).join('\n').replace(/--.*$/gm,'');
  const veroeffentlicht=new Set([...alle.matchAll(/alter publication supabase_realtime add table ([^;']+)/gi)].flatMap(m=>m[1].split(',').map(x=>x.trim().replace(/^public\./,'').replace(/\W.*$/,''))).filter(t=>t.startsWith('office_')));
  assert.ok(veroeffentlicht.size>=2);
  for(const t of veroeffentlicht)assert.match(alle,new RegExp('create policy office_app_nur_konnektor on public\\.'+t+' as restrictive for select'),t);
});
