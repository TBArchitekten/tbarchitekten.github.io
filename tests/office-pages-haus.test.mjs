// Das Haus in Pages (29.12.2026): die leichte Datei (modell-ansicht.js), was dazu im Office bleibt (modell-pages.js), und was die Tür daraus für die Bauherrschaft macht
// (pages-tuer/haus.mjs). Haus, Preise, Produkte und Räume sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pagesHaus} from './fixtures/pages-haus.mjs';
import * as F from './fixtures/modell-verbund.mjs';
import {hausWo} from '../supabase/functions/pages-tuer/haus.mjs';
import {entscheidungenAus} from '../supabase/functions/pages-tuer/logik.mjs';
const require=createRequire(import.meta.url),A=require('../modell-ansicht.js'),PA=require('../modell-pages.js'),V=require('../modell-verbund.js'),B=require('../modell-belaege.js'),lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=pagesHaus(),flaeche=d=>{let f=0;for(let i=0;i<d.length;i+=9){const u=[d[i+3]-d[i],d[i+4]-d[i+1],d[i+5]-d[i+2]],v=[d[i+6]-d[i],d[i+7]-d[i+1],d[i+8]-d[i+2]];f+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2}return f};
const json=b=>JSON.parse(new TextDecoder().decode(b.subarray(20,20+new DataView(b.buffer,b.byteOffset).getUint32(12,true))));

test('Die leichte Datei: jedes Bauteil auf den Millimeter, mit Kanten, Räumen und Geschossen; eine glTF-Datei, die auch andere Betrachter öffnen',()=>{
  const z=A.lies(H.bytes);assert.equal(z.stand,'2026-12-20');assert.deepEqual(z.geschosse.map(g=>[g.name,g.hoehe,g.bis]),[['Erdgeschoss',0,3],['1. Obergeschoss',3,6]]);assert.deepEqual(z.raeume.map(r=>[r.k,r.name,r.q,r.geschoss]),[['r1','Wohnen',33.1,0],['r2','Küche',15.1,0],['r3','Flur',16.3,0],['r4','Schlafen',33.1,1],['r5','Kind',31.9,1]]);
  for(const g of H.gruppen){const v=A.vereine(g.l),n=z.netze.get(g.k);assert.equal(n.d.length,v.d.length,g.art);assert.ok(Math.abs(flaeche(n.d)-flaeche(v.d))<flaeche(v.d)*.002+.001,g.art);let weit=0;for(let i=0;i<v.d.length;i++)weit=Math.max(weit,Math.abs(v.d[i]-n.d[i]));assert.ok(weit<.0005,g.art+' '+weit);assert.equal(n.kanten.length,v.kanten.length)}
  // Der Aufbau der Datei: Kopf, zwei Teile auf vier Bytes, Grenzen der Punkte genau, der oberste Knoten dreht z nach oben auf y
  const b=H.bytes,v=new DataView(b.buffer),j=json(b);assert.deepEqual([v.getUint32(0,true),v.getUint32(4,true),v.getUint32(8,true)],[0x46546C67,2,b.length]);assert.equal(v.getUint32(12,true)%4,0);assert.equal(v.getUint32(16,true),0x4E4F534A);assert.deepEqual(j.extensionsRequired,['KHR_mesh_quantization']);assert.equal(j.buffers[0].byteLength,b.length-28-v.getUint32(12,true));
  const wurzel=j.nodes[j.scenes[0].nodes[0]],[x,,,w]=wurzel.rotation;assert.ok(Math.abs(-2*x*w-1)<1e-9,'z zeigt danach nach oben');for(const s of j.bufferViews)assert.equal(s.byteOffset%4,0);for(const a of j.accessors.filter(a=>a.type==='VEC3'))assert.ok(a.min.every((m,i)=>m>=-32768&&a.max[i]<=32767));
  assert.ok(b.length<45*H.dreiecke,'unter 45 Bytes je Dreieck, mit allem');assert.throws(()=>A.lies(new Uint8Array(64)),/keine_ansicht/);assert.throws(()=>A.packe({gruppen:[]}),/leer/);
});

test('Glas bleibt Glas, und was zu viel wird, bleibt weg: erst die Möbel, nie das Haus',()=>{
  const wand=Float32Array.from([0,0,0,4,0,0,4,0,3, 0,0,0,4,0,3,0,0,3]),scheibe=Float32Array.from([1,0,1,2,0,1,2,0,2]),fenster=A.vereine([{d:Float32Array.from([...wand,...scheibe]),glas:18,kanten:Float32Array.from([0,0,0,4,0,0])},{d:scheibe,glas:0,kanten:null},{d:wand,glas:-1,kanten:null}]);
  assert.deepEqual([fenster.d.length,fenster.glas,fenster.kanten.length],[54,36,6],'erst alles Feste, dann das Glas');const z=A.lies(A.packe({gruppen:[{k:'1',art:'Fenster',...fenster}]}).bytes).netze.get('1');assert.deepEqual([z.d.length,z.glas,z.kanten.length],[54,36,6]);assert.ok(Math.abs(z.d[36]-1)<.001);
  assert.equal(A.lies(A.packe({gruppen:[{k:'1',art:'Fenster',d:Float32Array.from([...scheibe]),glas:0}]}).bytes).netze.get('1').glas,0,'nur Glas');
  const viel=new Float32Array((A.HOECHSTENS+10)*9).map((_,i)=>i%7),p=A.packe({gruppen:[{k:'1',art:'Wand',d:wand,glas:-1},{k:'2',art:'Möbel',d:viel,glas:-1}]});assert.deepEqual([p.weg,p.dreiecke],[['Möbel'],2]);assert.throws(()=>A.packe({gruppen:[{k:'1',art:'Wand',d:new Float32Array((A.HOECHSTENS*2+1)*9).map((_,i)=>i%5),glas:-1}]}),/zu_gross/);
});

test('Zusammengestellt wird, was das Haus ist: ohne Abbruch, Hilfskörper und Verirrtes; ein Pfosten gehört zu seiner Fassade',()=>{
  const d=Float32Array.from([0,0,0,1,0,0,1,1,0]),netz=()=>({d,glas:-1,kanten:null}),t=(id,art,mehr={})=>({id,art,name:art,geschoss:1,umbau:'',...mehr}),teile=[t(1,'Wand'),t(2,'Wand',{umbau:'Abbruch'}),t(3,'Fassade'),t(4,'Stab',{von:3}),t(5,'Möbel'),t(6,'Körper',{hilfe:true}),t(7,'Körper',{hilfe:true,name:'Gelände Süd'}),t(8,'Wand')];
  const zeile=(kg,typ,art,f)=>[kg,typ,'',art,'','','','1',String(f),'',''],z=PA.zusammenstellen({istHilfe:x=>!!x.hilfe,netze:new Map([...teile.map(x=>[x.id,netz()]),[99,netz()],[50,netz()]]),raeume:[{id:50,key:'abc',nr:'0.1',name:'Halle',kategorie:'Halle A',zonen:['Zone 1'],geschoss:'EG',flaeche:12.34}],
    e:{modell:{teile,geschosse:[{id:1,name:'EG',hoehe:0,naechstes:null,bgf:20}],grundstueck:{id:99},gelaende:[]},mengen:{teile:[1,3,8],zeilen:[[],zeile('331','AW-01','Wand',10),zeile('337','','Fassade',30),zeile('331','AW-01','Wand',4)]},befunde:[{id:'verirrt',teile:[8]}]}});
  assert.deepEqual(z.gruppen.map(g=>[g.k,g.art,g.l.length]),[['1','Wand',1],['2','Fassade',1],['3','Stab',1],['4','Möbel',1],['5','Gelaende',2]]);assert.deepEqual(z.ansicht.mengen,[{k:'1',kg:'331',typ:'AW-01',art:'Wand',n:1,f:10,l:0,v:0},{k:'2',kg:'337',typ:'',art:'Fassade',n:1,f:30,l:0,v:0},{k:'3',kg:'337',typ:'',art:'Stab',n:0,f:0,l:0,v:0}],'der Pfosten folgt der Fassade, zählt aber nicht noch einmal');
  assert.deepEqual(z.ansicht.raeume,[{k:'r1',key:'abc',nr:'0.1',name:'Halle',kategorie:'Halle A',zonen:['Zone 1'],geschoss:'EG',flaeche:12.3}]);assert.deepEqual([z.raeume[0].name,z.raeume[0].q,z.raeume[0].geschoss],['Halle',12.3,0]);assert.equal(JSON.stringify(json(A.packe({gruppen:z.gruppen.map(g=>({k:g.k,art:g.art,...A.vereine(g.l)})),raeume:z.raeume}).bytes)).match(/331|337|AW-01|Halle A|Zone 1|abc/),null,'in der Datei steht davon nichts');
});

test('Die Tür nennt zu jeder vorgelegten Entscheidung die Netze und Räume, sonst nichts; gerechnet wird mit der ganzen Liste',()=>{
  const zeilen=[...F.ENTSCHEIDUNGEN,...F.BELAEGE],kobe=F.kostenberechnung(H.mengen),produkte=[...F.PRODUKTE,...F.BODENPRODUKTE],wo=(offen,mehr={})=>hausWo({ansicht:H.ansicht,zeilen,offen,kobe,produkte,...mehr},{V,B}),art=k=>H.gruppen.find(g=>g.k===k).art,name=k=>H.raeume.find(r=>r.k===k).name;
  const e=wo(['e1','e2','e3','e4','b1','b3']);assert.deepEqual(Object.keys(e.entscheidungen).sort(),['b1','b3','e1','e2','e3','e4']);assert.deepEqual(e.strategien,['A','B']);assert.deepEqual(e.entscheidungen.e1.teile.map(art),['Wand']);assert.equal(e.entscheidungen.e1.innen,undefined,'die Fassade sieht man von außen');assert.equal(e.entscheidungen.e2.innen,true,'die Böden nicht');assert.deepEqual(e.entscheidungen.e3.teile.map(art),['Fenster','Tür']);assert.deepEqual(e.entscheidungen.e4.teile.map(art),['Dach'],'über die Kostengruppe');
  assert.deepEqual(e.entscheidungen.b1.belag.A.raeume.map(name),['Wohnen','Schlafen','Kind']);assert.deepEqual(e.entscheidungen.b3,{belag:{A:{raeume:['r2','r3'],flaeche:31.4}}});
  // Ist nur ein Belag vorgelegt, bekommt er trotzdem nur seine Räume: In den anderen liegt, was die übrigen Zeilen sagen.
  const liste=[...F.ENTSCHEIDUNGEN,...F.BELAEGE.map(z=>z.id==='b1'?{...z,daten:{...z.daten,muster:{...z.daten.muster,zonen:'Wohnung 1'}}}:z)];assert.deepEqual(wo(['b1'],{zeilen:liste}).entscheidungen.b1.belag.A.raeume.map(name),['Wohnen','Schlafen','Kind'],'Küche und Flur gehören dem genaueren Muster');
  // Hinaus gehen Nummern: keine Kostengruppe, kein Typ, kein Betrag, kein Thema.
  assert.doesNotMatch(JSON.stringify(e),/331|AW-01|€|Fassade|Eiche|cccccccc/);assert.deepEqual(wo([]).entscheidungen,{});assert.deepEqual(hausWo({ansicht:null,zeilen,offen:['e1','b1'],kobe},{V,B}).entscheidungen,{});assert.deepEqual(Object.keys(wo(['e1','e4'],{kobe:null}).entscheidungen),['e4'],'ohne Kostenberechnung zählt, was ohne sie feststeht');
  // Fotos und Farben der Varianten: Adresse und Farbe, nie das Produkt.
  const l=entscheidungenAus({sicht:'bauherr',seite:{bereiche:{entscheidungen:true}},dokumente:[{id:'d',art:'entscheidungsliste'}],zeilen:F.ENTSCHEIDUNGEN.map(z=>({...z,dokument_id:'d'})),fotos:new Map([[F.pr(2),{bild:null,farbe:'#e6dfd0'}],[F.pr(3),{bild:'https://x.example/b.jpg',farbe:'braun'}]])}),o=l[0].optionen;
  assert.deepEqual(o.map(x=>[x.id,x.bild,x.farbe]),[['A',undefined,'#e6dfd0'],['B','https://x.example/b.jpg',undefined],['C',undefined,undefined]]);assert.doesNotMatch(JSON.stringify(l),/99999999|produkt_id/);
});

test('Die Tür gibt das Haus nur mit seiner Freigabe heraus und rechnet mit denselben Kernen wie der Reiter «Modell»',()=>{
  const t=lies('supabase/functions/pages-tuer/index.ts'),haus=t.slice(t.indexOf('async function haus('),t.indexOf('// Die Bauherrschaft meldet ihre Wahl'));assert.ok(haus.indexOf('dateiFreigegeben(')>0&&haus.indexOf('dateiFreigegeben(')<haus.indexOf('office_kosten_instances'),'erst die Freigabe, dann lesen');assert.match(haus,/ENTSCHEIDUNG_SICHTEN\.has\(sicht\)\|\|!bereichAn\(se,"entscheidungen",sicht\)/);assert.match(haus,/status==="vorgelegt"/);assert.doesNotMatch(haus,/protokoll\(/,'gezählt wird, wer die Datei öffnet');
  const wo=x=>t.indexOf(x);assert.ok(wo('kosten-rechnen.js')<wo('modell-verbund.js')&&wo('kosten-entscheidungen.js')<wo('modell-verbund.js'),'der Verbund findet, womit er rechnet');for(const n of ['modell-verbund.js','modell-belaege.js'])assert.equal(lies(n),lies('supabase/functions/_office/'+n));
  const s=lies('pages/index.html'),ort=x=>s.indexOf(x);for(const [a,b] of [['modell-ansicht.js','haus.js'],['modell-3d.js','haus.js'],['bildfarbe.js','haus.js'],['"haus.js','"pages.js']])assert.ok(ort(a)>0&&ort(a)<ort(b),a+' vor '+b);
});
