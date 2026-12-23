// Desktop: ganze Ordner hineinziehen, und löschen, ohne etwas zu verlieren (Durchsicht vom 22.12.2026, 23.12.2026).
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const quelle=readFileSync(new URL('../app/office-desktop-ops.js',import.meta.url),'utf8');
function ops(){const window={},document={querySelector:()=>null,querySelectorAll:()=>[]};vm.runInNewContext(quelle,{window,document,Map,Set,Promise,String,Error,console});return window.TBA_OFFICE_DESKTOP}
const einfach=x=>JSON.parse(JSON.stringify(x));
// Einträge wie im Browser: ein Verzeichnis gibt seinen Inhalt in Stücken her, bis nichts mehr kommt
const datei=(name,kaputt=false)=>({isFile:true,isDirectory:false,name,file:(ok,nein)=>kaputt?nein(new Error('nicht lesbar')):ok({name:name.normalize('NFC')})});
const ordner=(name,inhalt)=>({isFile:false,isDirectory:true,name,createReader(){const l=[...inhalt];return {readEntries:ok=>ok(l.splice(0,2))}}});
const drop=ein=>({items:ein.map(e=>({webkitGetAsEntry:()=>e})),files:ein.map(e=>({name:e.name}))});

test('Hineinziehen: Dateien wie bisher; ein Ordner bringt alles mit, was darin liegt, mit seinen Unterordnern',async()=>{
  const {ausDrop}=ops();assert.deepEqual(einfach(await ausDrop(drop([datei('a.pdf'),datei('b.pdf')]))),[{file:{name:'a.pdf'},pfad:[]},{file:{name:'b.pdf'},pfad:[]}]);assert.deepEqual(einfach(await ausDrop(null)),[]);
  const l=einfach(await ausDrop(drop([ordner('03 Pläne'.normalize('NFD'),[datei('Schnitt.pdf'),ordner('Grundrisse',[datei('EG.pdf'),datei('OG.pdf'),datei('DG.pdf')]),datei('.DS_Store'),datei('~$Liste.xlsx'),datei('Thumbs.db')]),datei('lose.pdf')])));
  assert.deepEqual(l.map(x=>[...x.pfad,x.file.name].join('/')),['03 Pläne/Schnitt.pdf','03 Pläne/Grundrisse/EG.pdf','03 Pläne/Grundrisse/OG.pdf','03 Pläne/Grundrisse/DG.pdf','lose.pdf'],'Umlaute in einem Zeichen, ohne den Kram des Betriebssystems');
  const k=einfach(await ausDrop(drop([ordner('Alt',[datei('gut.pdf'),datei('gesperrt.pdf',true)])])));assert.deepEqual(k.map(x=>[x.name,!!x.file]),[['gut.pdf',true],['gesperrt.pdf',false]],'was sich nicht lesen lässt, geht nicht still verloren');
});

// Eine kleine Datenbank: eq/is/limit, insert mit eindeutigem Namen je Ordner, delete mit select
function welt(ordnerda=[],{verboten=()=>null,still=0}={}){
  const db={minds_work_folders:[...ordnerda],minds_work_files:[]},entfernt=[],rufe=[];let n=0;
  const sb={storage:{from:()=>({remove:async p=>{entfernt.push(...p);return {data:[],error:null}}})},from:t=>{const f=[];let op='select',wert=null,eins=false;const q={select:()=>q,insert:v=>{op='insert';wert=v;return q},delete:()=>{op='delete';return q},eq:(k,v)=>{f.push(r=>(r[k]??null)===v);return q},is:(k,v)=>{f.push(r=>(r[k]??null)===v);return q},limit:()=>q,single:()=>{eins=true;return q},
    then:(ok,nein)=>Promise.resolve().then(()=>{rufe.push(op+' '+t);const l=db[t].filter(r=>f.every(g=>g(r)));
      if(op==='insert'){if(db[t].some(r=>r.project_id===wert.project_id&&(r.parent_id??null)===(wert.parent_id??null)&&r.name===wert.name))return {data:null,error:{code:'23505',message:'duplicate key'}};const z={id:'neu'+(++n),...wert};db[t].push(z);return {data:eins?z:[z],error:null}}
      if(op==='delete'){const e=l.map(verboten).find(Boolean);if(e)return {data:null,error:e};db[t]=db[t].filter(r=>!l.includes(r));return still-->0?{data:null,error:{message:'Failed to fetch'}}:{data:l.map(r=>({id:r.id})),error:null}}
      return {data:l,error:null}}).then(ok,nein)};return q}};
  return {db,entfernt,rufe,sb};
}
test('Ordner: Was es gibt, wird genommen; was fehlt, entsteht einmal, auch wenn mehrere Dateien zugleich ankommen',async()=>{
  const {ordnerFuer}=ops(),w=welt([{id:'plaene',project_id:'p',parent_id:null,name:'03 Pläne'},{id:'fremd',project_id:'q',parent_id:null,name:'Fotos'}]),m=new Map();
  assert.equal(await ordnerFuer(w.sb,'p',null,['03 Pläne'],m),'plaene');const [a,b,c]=await Promise.all([1,2,3].map(()=>ordnerFuer(w.sb,'p',null,['Fotos','2026'],new Map())));assert.ok(a&&a===b&&b===c);
  assert.deepEqual(w.db.minds_work_folders.filter(o=>o.project_id==='p').map(o=>[o.name,o.parent_id]),[['03 Pläne',null],['Fotos',null],['2026',w.db.minds_work_folders.find(o=>o.name==='Fotos'&&o.project_id==='p').id]]);
  const vorher=w.rufe.length;await ordnerFuer(w.sb,'p',null,['03 Pläne'],m);assert.equal(w.rufe.length,vorher,'gemerkt');
});
test('Löschen: zuerst der Eintrag; sagt die Datenbank Nein, bleibt auch die Datei, und es steht da, warum',async()=>{
  const {loesche}=ops(),z=(id,name)=>({id,name,storage_path:'u/p/'+id}),nein=r=>r.id==='pages'?{code:'23001',message:'update or delete on table "minds_work_files" violates RESTRICT setting of foreign key constraint "office_pages_plan_indizes_datei_id_fkey"'}:r.id==='ein'?{code:'23514',message:'Diese Datei gehört zu einem Eingang und bleibt im Desktop.'}:r.id==='sonst'?{code:'42501',message:'permission denied'}:null;
  const w=welt([],{verboten:nein});w.db.minds_work_files=['frei','pages','ein','sonst'].map(i=>z(i,i+'.pdf'));const r=einfach(await loesche(w.sb,w.db.minds_work_files));
  assert.deepEqual(r.weg.map(d=>d.id),['frei']);assert.deepEqual(r.bleibt.map(x=>[x.datei.id,x.grund]),[['pages','Sie steht in Pages. Zuerst dort von der Seite nehmen.'],['ein','Diese Datei gehört zu einem Eingang und bleibt im Desktop.'],['sonst','Sie ließ sich nicht löschen.']]);assert.deepEqual(w.entfernt,['u/p/frei'],'nur diese Datei ist weg');
  // Die Antwort geht verloren, gelöscht ist sie trotzdem: Es bleibt nichts Halbes.
  const v=welt([],{still:1});v.db.minds_work_files=[z('x','x.pdf')];const q=einfach(await loesche(v.sb,v.db.minds_work_files));assert.deepEqual([q.weg.length,q.bleibt.length,v.entfernt],[1,0,['u/p/x']]);
});
test('Vor dem Löschen: das Office sieht nach, welche Machbarkeit, welche Skizze oder ob die Leitidee die Datei braucht',async()=>{
  const {gebrauchtIn}=ops(),rufe=[],sb=(studien,leitidee,kaputt=false,skizzen=[])=>({from:t=>{const f={},q={select:s=>{rufe.push([t,s]);return q},eq:(k,v)=>{f[k]=v;return q},contains:(k,v)=>{f[k]=v;return q},limit:async()=>{if(kaputt)throw Error('Failed to fetch');
    assert.equal(f.project_id,'p');assert.equal(f.archiviert,false);return {data:t==='office_machbarkeiten'?studien:t==='office_skizzen'?skizzen.filter(x=>x.merkmale.dateien.includes(f.merkmale.dateien[0])):leitidee.filter(x=>x.file_id===f.file_id),error:null}}};return q}});
  const studien=[{titel:'Variante A',bild:null,unterlagen:null},{titel:'Hanghaus',bild:'plan',unterlagen:[{id:'satzung'},null]}];
  assert.equal(await gebrauchtIn(sb(studien,[]),{id:'satzung',project_id:'p'}),'der Machbarkeit «Hanghaus»');assert.equal(await gebrauchtIn(sb(studien,[]),{id:'plan',project_id:'p'}),'der Machbarkeit «Hanghaus»');
  assert.equal(await gebrauchtIn(sb([],[{file_id:'foto'}]),{id:'foto',project_id:'p'}),'der Leitidee');assert.equal(await gebrauchtIn(sb(studien,[]),{id:'frei',project_id:'p'}),'');
  assert.equal(await gebrauchtIn(sb(studien,[],true),{id:'plan',project_id:'p'}),'','ohne Netz fragt der Dialog wie bisher');assert.equal(await gebrauchtIn(null,{id:'x'}),'','ohne Projekt gibt es nichts nachzusehen');
  const skizzen=[{titel:'Treppe',merkmale:{dateien:['plan2','foto2']}},{titel:'',merkmale:{dateien:['foto3']}}];assert.equal(await gebrauchtIn(sb([],[],false,skizzen),{id:'foto2',project_id:'p'}),'der Skizze «Treppe»');assert.equal(await gebrauchtIn(sb([],[],false,skizzen),{id:'foto3',project_id:'p'}),'der Skizze «ohne Titel»');
  assert.deepEqual(rufe[0],['office_machbarkeiten','titel,bild:state->bild->>file_id,unterlagen:state->unterlagen'],'nur, was dafür nötig ist');
});
