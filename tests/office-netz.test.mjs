import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
const require=createRequire(import.meta.url),N=require('../shared/netz.js');
const S='https://x.supabase.co',A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
// Ein Server, der sich merkt, was angekommen ist. plan: je Anfrage 'weg' (kommt nicht an), 'stumm' (kommt an, Antwort geht verloren) oder 'ok'
function server(plan=[]){
  const rufe=[],da=new Map(),dateien=new Set(),zeile={id:A,titel:'alt',updated_at:'2026-12-23T01:00:00+00:00',status:'offen'};
  const tu=(url,init={})=>{
    const u=new URL(url),m=init.method||'GET',k=typeof init.body==='string'&&/^[[{]/.test(init.body)?JSON.parse(init.body):null,json=(w,s=200)=>new Response(w===null?null:JSON.stringify(w),{status:s});
    if(u.pathname.includes('/storage/')){if(m!=='POST')return json([]);if(dateien.has(u.pathname))return json({statusCode:'409',error:'Duplicate',message:'The resource already exists'},400);dateien.add(u.pathname);return json({Key:u.pathname.split('/object/')[1],Id:'neu'})}
    if(m==='POST'&&u.pathname.includes('/rpc/'))return json('getan');
    if(m==='POST'){const l=Array.isArray(k)?k:[k];if(l.some(z=>da.has(z.id)||z.nummer&&[...da.values()].some(q=>q.nummer===z.nummer)))return json({code:'23505',message:'duplicate key'},409);for(const z of l)da.set(z.id||'ohne-'+da.size,z);return json(l,201)}
    if(m==='PATCH'){const f=u.searchParams.get('updated_at');if(f&&f!=='eq.'+zeile.updated_at)return json([]);Object.assign(zeile,k,{updated_at:'2026-12-23T01:05:00+00:00'});return json([zeile])}
    const id=u.searchParams.get('id')||'';if(id.startsWith('in.'))return json(id.slice(4,-1).split(',').filter(i=>da.has(i)).map(i=>da.get(i)).reverse());
    const f=u.searchParams.get('updated_at');return json(f&&f!=='eq.'+zeile.updated_at?[]:[zeile]);
  };
  const fetch=async(url,init={})=>{const was=plan[rufe.length]||'ok';rufe.push((init.method||'GET')+' '+String(url).replace(S,'').replace(/\?.*/,''));if(was==='weg')throw new TypeError('Failed to fetch');const r=tu(url,init);if(was==='stumm')throw new TypeError('Failed to fetch');return r};
  return {rufe,da,dateien,zeile,hole:N.mach(fetch,{warte:async()=>{}})};
}
const ein=(w,o={})=>({method:'POST',headers:{Prefer:'return=representation',apikey:'k',Authorization:'Bearer t',...o},body:JSON.stringify(w)}),ZEILEN=S+'/rest/v1/office_projektdokument_zeilen?select=id';

test('Ohne Abriss: eine Anfrage, eine Antwort, unverändert',async()=>{
  const s=server(),r=await s.hole(ZEILEN,ein({id:A,t:1}));assert.equal(r.status,201);assert.equal(s.rufe.length,1);
});
test('Neue Zeilen: nichts doppelt, nichts verloren; ohne eigene Kennung geht nichts noch einmal hinaus',async()=>{
  for(const plan of [['weg'],['stumm'],['weg','stumm'],['stumm','weg','weg']]){const s=server(plan),r=await s.hole(ZEILEN,ein([{id:A,t:1},{id:B,t:2}]));assert.equal(r.status,201,plan.join());assert.deepEqual((await r.json()).map(z=>z.id),[A,B],'in der Reihenfolge, in der sie geschrieben wurden');assert.equal(s.da.size,2)}
  const einzeln=server(['stumm']),e=await einzeln.hole(ZEILEN,ein({id:A,t:1},{Accept:'application/vnd.pgrst.object+json'}));assert.equal((await e.json()).id,A,'single() bekommt die Zeile, keine Liste');
  const ohne=server(['stumm']);await assert.rejects(ohne.hole(ZEILEN,ein({t:1})),f=>f.name==='Keine Verbindung'&&f.message==='bitte noch einmal versuchen');assert.equal(ohne.rufe.length,1);
  // Eine echte Kollision (die Nummer gibt es schon) bleibt eine Kollision.
  const fremd=server(['weg']);fremd.da.set(B,{id:B,nummer:'2701'});assert.equal((await fremd.hole(S+'/rest/v1/office_projects?select=id',ein({id:A,nummer:'2701'}))).status,409);
});
test('Hochladen: Gibt es die Datei beim zweiten Mal schon, war das erste angekommen',async()=>{
  const u=S+'/storage/v1/object/minds-work/a/b/1-x-Plan.pdf',i={method:'POST',headers:{'x-upsert':'false'},body:'%PDF'};
  for(const plan of [['weg'],['stumm']]){const s=server(plan),r=await s.hole(u,i);assert.equal(r.ok,true);assert.equal((await r.json()).Key,'minds-work/a/b/1-x-Plan.pdf');assert.equal(s.dateien.size,1)}
  // Ohne Abriss ist «gibt es schon» weiter ein Fehler.
  const s=server();await s.hole(u,i);assert.equal((await s.hole(u,i)).status,400);
});
test('Ändern: noch einmal; mit Fassungsprüfung erst nach dem Nachsehen',async()=>{
  const p=(q='',k={titel:'neu'})=>[S+'/rest/v1/office_ausgaben?id=eq.'+A+q+'&select=id',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(k)}],alt='&updated_at=eq.2026-12-23T01:00:00%2B00:00';
  const einfach=server(['stumm']);assert.equal((await einfach.hole(...p())).status,200);assert.deepEqual(einfach.rufe.map(r=>r.split(' ')[0]),['PATCH','PATCH']);
  const kam=server(['stumm']);assert.equal((await (await kam.hole(...p(alt))).json())[0].titel,'neu','sie war angekommen');assert.equal(kam.rufe.filter(r=>r.startsWith('PATCH')).length,1);
  const nie=server(['weg']);assert.equal((await (await nie.hole(...p(alt))).json())[0].titel,'neu');assert.equal(nie.rufe.filter(r=>r.startsWith('PATCH')).length,2);
  // Inzwischen hat jemand anderes geschrieben: nicht überschreiben, nichts behaupten.
  const andere=server(['weg']);Object.assign(andere.zeile,{titel:'von Max',updated_at:'2026-12-23T01:03:00+00:00'});await assert.rejects(andere.hole(...p(alt)));assert.equal(andere.zeile.titel,'von Max');
});
test('Lesen dreimal noch einmal, dann in Worten; Abgebrochenes, Handlungen und die KI nie von selbst',async()=>{
  const s=server(['weg','weg','weg']);assert.equal((await s.hole(S+'/rest/v1/office_ausgaben?select=*')).status,200);assert.equal(s.rufe.length,4);
  const aus=server(['weg','weg','weg','weg','weg']);await assert.rejects(aus.hole(S+'/rest/v1/office_ausgaben?select=*'),/bitte noch einmal versuchen/);assert.equal(aus.rufe.length,4);
  for(const u of ['/rest/v1/rpc/office_ausgabe_ausgeben','/functions/v1/office-besprechung-ai','/auth/v1/token?grant_type=refresh_token','/storage/v1/object/move','/storage/v1/object/copy'])assert.equal(N.art(S+u,{method:'POST',body:'{"id":"'+A+'"}'}),'',u);
  assert.deepEqual([N.art(S+'/storage/v1/object/sign/minds-work',{method:'POST',body:'{}'}),N.art(S+'/storage/v1/object/minds-work',{method:'DELETE'}),N.art(S+'/rest/v1/x?id=eq.1',{method:'DELETE'}),N.art(S+'/rest/v1/x?id=eq.1',{method:'DELETE',headers:{Prefer:'return=representation'}}),N.art(S+'/rest/v1/x?on_conflict=a',ein({a:1},{Prefer:'resolution=merge-duplicates'})),N.art(S+'/rest/v1/x?id=eq.1&status=eq.offen',{method:'PATCH',body:'{"status":"erledigt"}'}),N.art(S+'/rest/v1/x',{method:'PATCH',body:'{"a":1}'})],['ja','ja','ja','','ja','fassung','']);
  const c=new AbortController(),ab=N.mach(async()=>{c.abort();throw new DOMException('weg','AbortError')},{warte:async()=>assert.fail('wartet')});await assert.rejects(ab(S+'/rest/v1/x',{signal:c.signal}),f=>f.name==='AbortError');
});
test('akt: eine Handlung genau einmal, auch wenn ihre Antwort verloren geht',async()=>{
  const lauf=async(plan,{verboten=false}={})=>{let getan=0,rufe=0;const r=await N.akt(async()=>{const was=plan[rufe++]||'ok';if(was==='weg')return {error:{message:'Keine Verbindung: bitte noch einmal versuchen',code:''},status:0};if(getan||verboten)return {error:{message:'Was ausgegeben ist, bleibt, wie es ist.',code:'P0001'},status:400};getan++;return was==='stumm'?{error:{message:'TypeError: Failed to fetch',code:''},status:0}:{data:'x',error:null,status:200}},async()=>getan>0,{warte:async()=>{}});return {r,getan,rufe}};
  for(const [plan,rufe] of [[[],1],[['weg'],2],[['stumm'],1],[['weg','stumm'],2],[['weg','weg'],3]]){const x=await lauf(plan);assert.equal(x.getan,1,plan.join());assert.equal(x.r.error??null,null,plan.join());assert.equal(x.rufe,rufe,plan.join())}
  assert.ok((await lauf(['weg','weg','weg'])).r.error,'ganz ohne Netz: ein Fehler, keine Behauptung');assert.equal((await lauf([],{verboten:true})).r.error.code,'P0001','eine Absage bleibt eine Absage');
});
test('alle: mehr als tausend Zeilen kommen in Scheiben, vollständig und in ihrer Reihenfolge',async()=>{
  const db=n=>{const rufe=[];return {rufe,frage:()=>({range:async(a,b)=>{rufe.push([a,b]);return {data:Array.from({length:n},(_,i)=>i).slice(a,Math.min(b,a+999)+1),error:null}}})}};
  for(const [n,rufe] of [[0,1],[107,1],[1000,2],[2345,3]]){const d=db(n),r=await N.alle(d.frage);assert.equal(r.data.length,n);assert.deepEqual(r.data.slice(-1),n?[n-1]:[]);assert.equal(d.rufe.length,rufe,n+' Zeilen')}
  assert.deepEqual(await N.alle(()=>({range:async()=>({data:null,error:{message:'nein'}})})),{data:null,error:{message:'nein'}});
});
test('Kennungen: Neue Zeilen tragen ihre schon in der Seite; eine eigene bleibt',()=>{
  const ein=[],c=N.kennungen({from:t=>({t,insert(w){ein.push([t,w]);return this}})});c.from('minds_work_files').insert({name:'a'});c.from('minds_work_files').insert([{name:'b',id:A},{name:'c',id:null}]);c.from('office_project_members').insert({user_id:'u'});
  assert.match(ein[0][1].id,/^[0-9a-f-]{36}$/);assert.equal(ein[1][1][0].id,A);assert.match(ein[1][1][1].id,/^[0-9a-f-]{36}$/);assert.deepEqual(ein[2][1],{user_id:'u'});assert.doesNotThrow(()=>N.kennungen({}));
});
test('Kennungen vergibt die Seite nur für Tabellen, die eine eigene haben (id uuid, sonst von der Datenbank)',()=>{
  const sql=[...readdirSync('supabase/migrations').sort().map(n=>'supabase/migrations/'+n)].map(n=>readFileSync(n,'utf8')).join('\n');
  for(const t of N.MIT_KENNUNG){const m=new RegExp('create table (?:if not exists )?(?:public\\.|"public"\\.)?"?'+t+'"?\\s*\\(([\\s\\S]*?)\\n\\)','i').exec(sql);assert.ok(m,t+': Tabelle nicht gefunden');assert.match(m[1],/"?id"? uuid[^,]*(gen_random_uuid|uuid_generate_v4)\(\)/i,t)}
});
test('Jede Seite, die sich mit der Datenbank verbindet, lädt netz.js davor',()=>{
  const seiten=[...readdirSync('.').filter(n=>n.endsWith('.html')),'app/index.html','app/live/index.html','pages/index.html'].map(n=>[n,readFileSync(n,'utf8')]).filter(([,h])=>/shared\/supabase-client\.js/.test(h));assert.ok(seiten.length>15);
  for(const [n,h] of seiten){assert.match(h,/shared\/netz\.js\?v=\d+/,n);assert.ok(h.indexOf('shared/netz.js')<h.indexOf('shared/supabase-client.js'),n+': davor')}
  assert.match(readFileSync('shared/supabase-client.js','utf8'),/fetch: netz\.fetch/);
});
