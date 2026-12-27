// Ein erdachtes Haus geht denselben Weg wie ein Projekt (27.12.2026): lesen, rechnen, Regeln einordnen; abgelegt wird nichts. Alles erfunden, kein Netz, kein Modell.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {GRENZEN,erdacht,lesen,probelauf} from '../supabase/functions/_office/baurecht-probe.mjs';
import * as H from '../supabase/functions/_office/haus-lesen.mjs';
const require=createRequire(import.meta.url),lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const K=require('../vorschriften-kern.js');require('../vorschriften-werte.js');const P=require('../vorschriften-pruefen.js'),L=require('../vorschriften-laender.js'),B=require('../baurecht-kern.js'),m={B,K,L,P};

/* Die Gesetze: je Satz ein Absatz aus seinen Belegen, dazu die Auszüge mit den Zahlen. Jede andere Tabelle wäre ein Projekt; danach darf hier nichts fragen. */
const TEXTE=JSON.parse(lies('tests/browser/fixtures/vorschriften-zahlen.json')),teile=new Map();
for(const v of TEXTE)for(const t of Array.isArray(v.teile)?v.teile:[])teile.set(v.id+' '+t.schluessel,{vorschrift_id:v.id,gilt_bis:null,...structuredClone(t)});
for(const l of ['BY','BW','BUND'])for(const t of K.THEMEN)for(const z of K.zeilen(t,l)){const k=z.v+' '+z.s;if(!teile.has(k))teile.set(k,{vorschrift_id:z.v,gilt_bis:null,schluessel:z.s,nr:'§ '+z.s,titel:'',gliederung:[],inhalt:[]});teile.get(k).inhalt.push(['a',z.a,[['p',z.anker.join(' … ')]]])}
const gesetze=()=>{
  const v=[...new Set([...teile.values()].map(t=>t.vorschrift_id))].map(id=>({id,land:id.startsWith('bund-')?'BUND':id.slice(0,2).toUpperCase(),kuerzel:id.slice(3).toUpperCase(),titel:id,einheit:id==='by-baybo'?'Art.':'§',gilt_ab:null,stand:'A',angekuendigt:[],fassungen:[],teile_anzahl:9}));
  return {from(name){if(!['office_vorschriften','office_vorschrift_teile'].includes(name))assert.fail('fragt nach '+name);let l=name==='office_vorschriften'?v:[...teile.values()];
    const q={select:()=>q,is:()=>q,order:()=>q,limit:()=>q,eq:(k,w)=>{l=l.filter(x=>x[k]===w);return q},in:(k,w)=>{l=l.filter(x=>w.includes(x[k]));return q},then:(ja,nein)=>Promise.resolve({data:l,error:null}).then(ja,nein)};return q}};
};
const HAUS={name:'Haus am Hang',angaben:{ort:{adresse:'Seestraße 12, 82319 Starnberg'},aufgabe:{nutzung:'efh',massnahme:'neubau'}},dateien:[{name:'SN_AA_001 Schnitt A-A.pdf',seiten:['Schnitt A-A\nOberster Fußboden 3,20 m über dem Gelände\n+3,20\n±0,00']},{name:'GR_EG_001 Grundriss EG.pdf',seiten:['Grundriss EG\nWohnen 62,40 m²\nKüche 24,10 m²']}],wissen:[{titel:'Festlegungen',text:'Es gilt § 34 BauGB, es gibt keinen Bebauungsplan.'}]};

test('Die Unterlagen eines erdachten Hauses liest derselbe Weg wie die eines Projekts',async()=>{
  const log=[],zitat='Oberster Fußboden 3,20 m über dem Gelände',r=await probelauf(gesetze(),m,{...HAUS,schritt:'lesen'},{landAus:L.landAus,heute:'2026-12-28',rufe:async a=>{log.push(a);const nr=Number(/<stelle nr="(\d+)" quelle="SN_AA_001/.exec(a.eingabe)[1]);return {ort:{adresse:null,land:null,stelle:0,zitat:''},phase:{lph:null,stelle:0,zitat:''},projekt:[],haeuser:[{name:'Haus am Hang',kurz:'Wohnhaus',massnahme:'neubau',nutzungen:[],raeume:[],felder:[{feld:'hoehe',zahl:3.2,text:null,art:'steht_da',rechnung:'',hinweis:'',stelle:nr,zitat}]}]}}});
  assert.equal(log.length,1);assert.equal(log[0].anweisung,H.ANWEISUNG);assert.equal(log[0].projekt,null,'der Verbrauch gehört zu keinem Projekt');assert.match(log[0].eingabe,/Wohnen 62,40 m²/);assert.match(log[0].eingabe,/quelle="Projektwissen · Festlegungen"/);assert.match(log[0].eingabe,/Adresse: Seestraße 12/);
  assert.deepEqual([r.gelesen.haeuser[0].werte.hoehe,r.gelesen.haeuser[0].belege.hoehe.z],[3.2,zitat]);assert.ok(r.stellen.length>=3);
  // Ein anderer Auftrag mit eigenem Schema: Was zurückkommt, bleibt, wie es ist.
  const eigen=await lesen(erdacht(gesetze(),HAUS),{id:'x',name:'Probe'},{P,landAus:L.landAus,rufe:async a=>({da:a.anweisung+' '+a.schema.type+' '+a.aufwand}),auftrag:{anweisung:'Anders',schema:{type:'object'},aufwand:'low'}});assert.deepEqual([eigen.roh,eigen.gelesen],[{da:'Anders object low'},null]);
});
test('Ohne KI sagt der Stand, was gerechnet ist und welche Regeln zu lesen wären; ein Paket lässt sich lesen, abgelegt wird nichts',async()=>{
  const gelesen={version:H.VERSION,haeuser:[{name:'Haus am Hang',kurz:'Wohnhaus',werte:{nutzung:'wohnen',hoehe:3.2,geschosse:2,wohnungen:1,summe:310,frei:true},belege:{}}],projekt:[],stellen:{}},sb=gesetze(),kein=async()=>assert.fail('kein Aufruf');
  const st=await probelauf(sb,m,{...HAUS,angaben:{...HAUS.angaben,baurecht:{art:'34'},haus_gelesen:gelesen},schritt:'stand'},{rufe:kein,heute:'2026-12-28'});
  assert.deepEqual([st.fehlt,st.land,st.klasse],['','BY',1]);assert.equal(st.ergebnisse.find(e=>e.id==='verfahren').wert,'Vereinfachtes Verfahren');assert.ok(st.pakete.length>=8&&st.pakete.every(p=>p.regeln>0));
  assert.equal((await probelauf(sb,m,{...HAUS,schritt:'stand',angaben:{ort:{}}},{rufe:kein,heute:'2026-12-28'})).fehlt,'land');
  const log=[],r=await probelauf(sb,m,{...HAUS,angaben:{...HAUS.angaben,haus_gelesen:gelesen},schritt:'paket',paket:'treppen',auftrag:{anweisung:'Kurz'}},{heute:'2026-12-28',rufe:async a=>{log.push(a);const n=[...a.eingabe.matchAll(/<regel nr="(\d+)"/g)].map(x=>+x[1]);return {punkte:[],gerechnet:[],bedingt:[],fraglich:[],nicht:[{regeln:n,grund:'Das Haus ist ein Beispiel.'}]}}});
  assert.equal(log[0].anweisung,'Kurz');assert.equal(r.ergebnis.punkte.length,0);assert.equal(r.ergebnis.nicht[0].r.length>=r.regeln.length,true);
  assert.deepEqual(await probelauf(sb,m,{...HAUS,dateien:[{name:'x',seiten:['y'.repeat(GRENZEN.zeichen)]}],schritt:'stand'},{rufe:kein}),{fehler:'zu_gross'});
});
test('Der Nachbau kann nicht schreiben, und nur der Projekt-Check mit seinem Geheimnis kommt an ihn heran',()=>{
  const q=erdacht({from:()=>assert.fail('nicht gefragt')},HAUS).from('office_baurecht');for(const k of ['insert','update','upsert','delete'])assert.equal(q[k],undefined,k);
  const f=lies('supabase/functions/office-projekt-check/index.ts'),geheim=f.indexOf('geheimnisPasst(String(body?.secret'),wo=f.indexOf('body?.erdacht || body?.lesen');assert.ok(geheim>0&&wo>geheim);assert.match(f.slice(wo-60,wo),/body\?\.probe === true/);
  assert.doesNotMatch(lies('supabase/functions/_office/baurecht-probe.mjs'),/\.(?:insert|update|upsert|delete)\(/);
});
