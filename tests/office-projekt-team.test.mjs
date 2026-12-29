// Ins Projektteam (23.12.2026): Wer ein Projekt führt und nicht im Team ist, sieht keine Dateien und kann keine ablegen (Regel in der
// Datenbank). shared/projekt-team.js fragt einmal, nimmt auf und lässt weitermachen; jede Seite, die es nutzt, muss es auch laden.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import vm from 'node:vm';
const lies=f=>readFileSync(f,'utf8'),quelle=lies('shared/projekt-team.js'),ICH='u1',P={id:'p1',name:'Haus <am> Hang'};
// klick: was jemand im Dialog wählt; team: wer dabei ist
function welt({team=[],klick='ja',lesen=null,einfuegen=null}={}){
  const html=[],rufe=[],window={},document={createElement:()=>{const d={dataset:{},style:{},setAttribute(){},remove(){},querySelector:q=>q==='[data-ja]'?d.ja=d.ja||{}:d.nein=d.nein||{},close(){d.onclose()},showModal(){html.push(d.innerHTML);setTimeout(()=>d[klick].onclick(),0)}};return d},body:{append(){}}};
  const sb={from:t=>({select:()=>{const f=[];const q={eq:(k,v)=>{f.push([k,v]);return q},limit:async()=>{rufe.push('lesen');return lesen||{data:team.filter(m=>f.every(([k,v])=>m[k]===v)),error:null}}};return q},insert:async z=>{rufe.push(['neu',t,z]);if(einfuegen)return {error:einfuegen};team.push(z);return {error:null}}})};
  vm.runInNewContext(quelle,{window,document,setTimeout,Promise,String,Set,Map,Error,Object});return {html,rufe,sicher:(o={})=>window.TBA_PROJEKTTEAM.sicher({sb,projekt:P,ich:ICH,...o}),aufnehmen:()=>window.TBA_PROJEKTTEAM.aufnehmen({sb,projekt:P,ich:ICH})};
}
test('Schon im Team: keine Frage, und nachgesehen wird nur einmal',async()=>{const w=welt({team:[{project_id:'p1',user_id:ICH}]});assert.equal(await w.sicher(),true);assert.equal(await w.sicher(),true);assert.deepEqual([w.html.length,w.rufe],[0,['lesen']])});
test('Nicht im Team: eine Frage, dann aufgenommen; fragen mehrere Dateien zugleich, bleibt es bei einer',async()=>{
  const w=welt();assert.deepEqual(await Promise.all([w.sicher(),w.sicher(),w.sicher()]),[true,true,true]);assert.equal(w.html.length,1);assert.match(w.html[0],/Team von «Haus &lt;am&gt; Hang»/);assert.deepEqual(JSON.parse(JSON.stringify(w.rufe[1])),['neu','office_project_members',{project_id:'p1',user_id:ICH,added_by:ICH}]);assert.equal(await w.sicher(),true);assert.equal(w.html.length,1);
});
test('Wer ablehnt, wird nicht aufgenommen und beim nächsten Mal wieder gefragt; ein Fehler steht in Worten da',async()=>{
  const w=welt({klick:'nein'});assert.equal(await w.sicher(),false);assert.equal(await w.sicher(),false);assert.equal(w.html.length,2);assert.equal(w.rufe.filter(r=>r[0]==='neu').length,0);
  await assert.rejects(welt({einfuegen:{message:'gesperrt'}}).sicher(),/Das Aufnehmen ging nicht: gesperrt/);assert.equal(await welt({einfuegen:{code:'23505',message:'duplicate'}}).sicher(),true,'gerade von jemand anderem aufgenommen');
  const ohne=welt({lesen:{data:null,error:{message:'weg'}}});assert.equal(await ohne.sicher(),true,'lässt es sich nicht nachsehen, entscheidet die Datenbank');assert.equal(ohne.html.length,0);
});
test('Aufnehmen ohne Frage (Work, Projektwissen): wer es nicht darf, erfährt, wer es kann',async()=>{
  const w=welt();assert.equal(await w.aufnehmen(),true);assert.equal(w.html.length,0);assert.equal(await w.sicher(),true);assert.equal(w.rufe.filter(r=>r==='lesen').length,0,'danach bekannt');
  await assert.rejects(welt({einfuegen:{code:'42501',message:'new row violates row-level security policy for table "office_project_members"'}}).aufnehmen(),/Aufnehmen kann Sie die Projektleitung oder die Büroleitung/);
});
test('Work, Aufgaben, Assistent und Pages fragen, bevor eine Datei ins Projekt geht',()=>{
  for(const [n,m] of [['app/work.js',/team\.dabei===false/],['app/office-wissen.js',/TBA_PROJEKTTEAM\.aufnehmen/],['app/task-detail.js',/if\(!await imTeam\(project,userId\)\)return;\n  for\(const file of files\)/],['app/app.js',/TBA_PROJEKTTEAM\?\.sicher\([^\n]+\n  const mime=[^\n]+\n  const path=/],['pages/pages.js',/async function ordner\(name\)\{\n  await imTeam\(\);/]])assert.match(lies(n),m,n);
  for(const [h,vor] of [['app/index.html','./office-wissen.js'],['pages/index.html','pages.js']]){const t=lies(h);assert.ok(t.indexOf('shared/projekt-team.js?v=1')>0&&t.indexOf('shared/projekt-team.js')<t.indexOf('"'+vor),h)}
});
test('Jede Seite, die es nutzt, lädt es vorher',()=>{
  const nutzt=readdirSync('.').filter(n=>n.endsWith('.js')&&/TBA_PROJEKTTEAM/.test(lies(n)));assert.deepEqual(nutzt.sort(),['austausch.js','leitidee.js','machbarkeit.js','modell.js','projektbeginn.js','rechnung-seite.js','skizzen-ausgabe.js']);
  // Die Ausgabe der Skizzen läuft im Skizzenbuch und in der Leitidee, die sie nachlädt; eine Rechnung prüft man in der Kostenverfolgung.
  for(const n of nutzt){const h=lies({'skizzen-ausgabe.js':'skizzenbuch.html','rechnung-seite.js':'kostenverfolgung.html'}[n]||n.replace('.js','.html'));assert.match(h,/shared\/projekt-team\.js\?v=\d+/,n);assert.ok(h.indexOf('shared/projekt-team.js')<h.indexOf('./'+n+'?v='),n+': davor')}
});
