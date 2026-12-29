// Der Bauzeitenplan am Haus (modell-ablauf.js, 29.12.2026): welches Bauteil in welchem Vorgang entsteht, in welcher Reihenfolge, was hinter dem Plan liegt und wie weit
// jedes Gewerk vergeben ist. Haus, Preise und Plan sind erfunden (fixtures/ifc-haus.mjs, fixtures/modell-verbund.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {haus} from './fixtures/ifc-haus.mjs';
import * as F from './fixtures/modell-verbund.mjs';
const require=createRequire(import.meta.url),I=require('../ifc-lesen.js'),K=require('../modell-kern.js'),V=require('../modell-verbund.js'),G=require('../gewerke.js'),A=require('../modell-ablauf.js');
const h=haus({}),modell=I.modell(I.lies(new TextEncoder().encode(h.ifc))),c=K.umfeld(modell,h.netze),mengen=K.auswertung(c),teil=new Map(modell.teile.map(t=>[t.id,t])),koerper=new Map([...c.masse].map(([id,k])=>[id,k.box]));
const KOBE=F.kostenberechnung(mengen),verbund=(kobe=KOBE)=>V.verbinde({mengen,teile:teil,geschosse:modell.geschosse,aufbauten:F.AUFBAUTEN,kobe,entscheidungen:F.ENTSCHEIDUNGEN,verwendungen:F.VERWENDUNGEN,produkte:F.PRODUKTE}),v=verbund(),stoffe=id=>(teil.get(id).schichten||[]).map(x=>x.stoff);
const plane=(tasks=F.BAUPLAN.tasks,mehr={})=>A.ablauf({verbund:v,plan:{tasks},geschosse:modell.geschosse,koerper,stoffe,...mehr}),id=n=>modell.teile.find(t=>t.name===n).id,tage=(x,n)=>(x.teile.get(id(n))||[]).map(q=>q.v.name.split(/[ :]/)[0]+' '+A.tag(q.von).slice(5)+' '+A.tag(q.bis).slice(5));
const t=(nr,gewerk,name,start,end,mehr={})=>({id:nr,gewerk,name,start,end,group:'g01',type:'task',category:'bau',progress:0,...mehr}),de=x=>x.replace(/\s/g,' ');

test('Jedes Bauteil findet den Vorgang, in dem es entsteht, und die, die danach an ihm arbeiten; verknüpft hat das niemand',()=>{
  const x=plane();assert.deepEqual(x.vorgaenge.map(q=>[q.gewerk,q.teile.length]),[['BM',1],['BM',12],['DAB',1],['FE',10],['TB',1],['PU',8],['PU',10],['ES',4],['AA',0],['BO',4],['IT',2]]);assert.deepEqual([x.ohneTermin,x.ohneTeil.map(q=>q.name)],[[],['Wege, Terrassen und Pflanzung']]);
  assert.deepEqual(tage(x,'AW EG Süd').map(q=>q.split(' ')[0]),['Rohbau','Fassade','Innenputz'],'außen und innen verputzt');assert.deepEqual(tage(x,'IW EG').map(q=>q.split(' ')[0]),['Rohbau','Innenputz'],'eine Innenwand hat keine Fassade');assert.deepEqual(tage(x,'TW EG'),['Trockenbau 06-07 06-18']);
  // Ein Fußboden ist im Modell ein Stück und auf der Baustelle zwei Gewerke, sechs Wochen auseinander.
  assert.deepEqual(tage(x,'Fußboden EG West').map(q=>q.split(' ')[0]),['Estrich','Parkett']);assert.ok(x.teile.get(id('Fußboden EG West')).every(q=>q.eigen));assert.deepEqual(x.teile.get(id('AW EG Süd')).map(q=>q.eigen),[true,false,false],'nur der Rohbau stellt die Wand her');
  assert.deepEqual(tage(x,'Fenster EG Süd 1').map(q=>q.split(' ')[0]),['Fenster']);assert.deepEqual(tage(x,'Tür OG').map(q=>q.split(' ')[0]),['Innentüren']);assert.deepEqual(tage(x,'Haustür EG Nord 2').map(q=>q.split(' ')[0]),['Fenster'],'die Haustür kommt mit den Fenstern');
  // Vergaben, Lieferzeiten, Einrichtung und Trocknen sind keine Arbeit an einem Bauteil.
  assert.ok(!x.vorgaenge.some(q=>/Vergabe|Lieferung|einrichtung|trocknen/.test(q.name)));assert.deepEqual([A.tag(x.von),A.tag(x.bis),x.meilensteine.map(m=>m.name)],['2027-03-08','2027-09-30',['Gebäude dicht','Übergabe an die Bauherrschaft']]);
});

test('In einem Vorgang wächst das Haus von unten nach oben und füllt seine Zeit; an jedem Tag ist klar, was steht, was entsteht und was kommt',()=>{
  const x=plane(),bm=x.vorgaenge.find(q=>/^Rohbau/.test(q.name)),l=bm.teile.map(i=>({i,...x.teile.get(i).find(q=>q.v===bm)}));assert.deepEqual([Math.min(...l.map(q=>q.von)),Math.max(...l.map(q=>q.bis))],[bm.von,bm.bis]);
  const e=n=>l.find(q=>q.i===id(n));for(const [a,b] of [['AW EG Süd','Decke EG'],['Decke EG','AW OG Süd'],['AW OG Nord','Decke OG']])assert.ok(e(a).von<=e(b).von&&e(a).bis<=e(b).bis,a+' vor '+b);assert.ok(l.every(q=>q.von<=q.bis&&q.von>=bm.von&&q.bis<=bm.bis));
  const s=(n,d)=>A.stand(x.teile.get(id(n)),A.nr(d));assert.deepEqual(['2027-03-07','2027-03-08','2027-03-19','2027-03-20'].map(d=>s('Bodenplatte',d)),['kommt','jetzt','jetzt','da']);assert.equal(A.stand(undefined,1),'ohne');
  // Zwischen zwei Vorgängen steht die Wand; verputzt wird sie später.
  assert.deepEqual(['2027-05-20','2027-06-07'].map(d=>s('AW EG Süd',d)),['da','jetzt']);
});

test('Nennt der Plan Geschosse, gehört jedes Bauteil in seines; «Decke über Erdgeschoss» ist der Boden des Obergeschosses',()=>{
  const x=plane([t(1,'BM','Bodenplatte','2027-03-01','2027-03-05'),t(2,'BM','Wände Erdgeschoss','2027-03-08','2027-03-19'),t(3,'BM','Decke über Erdgeschoss','2027-03-22','2027-04-02'),t(4,'BM','Wände 1. Obergeschoss','2027-04-05','2027-04-16'),t(5,'BM','Decke über 1. Obergeschoss','2027-04-19','2027-04-30'),t(6,'FE','Fenster EG','2027-05-03','2027-05-07'),t(7,'FE','Fenster OG','2027-05-10','2027-05-14')]);
  const wo=n=>x.teile.get(id(n)).map(q=>q.v.id).join();assert.deepEqual(['Bodenplatte','AW EG Süd','IW EG','Decke EG','AW OG Süd','IW OG','Fenster EG Süd 1','Fenster OG Süd 1'].map(wo),['1','2','2','3','4','4','6','7']);assert.deepEqual(A.etagen('Erd- und Obergeschoss'),['eg','og']);assert.deepEqual(A.etagen('Wände 2. OG'),['2og']);assert.deepEqual(A.etagen('Untergeschoss'),['ug']);
  // Ein Bauteil des Obergeschosses gehört nie in einen Vorgang, der nur das Untergeschoss nennt: lieber keiner.
  const u=plane([t(1,'BM','Wände Untergeschoss','2027-03-01','2027-03-05'),t(2,'PU','Innenputz Erdgeschoss','2027-06-01','2027-06-05')]);assert.equal(u.vorgaenge[0].teile.length,0);assert.ok(u.ohneTermin.includes(id('AW OG Süd')));assert.deepEqual(u.teile.get(id('IW EG')).map(q=>q.v.id),['2']);assert.equal(u.teile.has(id('IW OG')),false);
  // Sagt der Name eines Geschosses nichts, sagt es seine Höhe; Zwischenhöhen unter 1,80 m zählen nicht als eigenes Geschoss.
  const r=(...l)=>A.rollen(l.map(([name,hoehe])=>({name,hoehe})));assert.deepEqual(r(['B01',-3.4],['E00',0],['E01',3.2],['E02',6.4]),['ug','eg','1og','2og']);assert.deepEqual(r(['Fundament',-.8],['Ebene 0',0],['Podest',1.4],['Ebene 1',3]),['eg','eg','eg','1og']);assert.deepEqual(r(['UG',508.6],['EG',512],['1. OG',515.1],['Dach',518]),['ug','eg','1og','dg']);assert.deepEqual(r(),[]);
});

test('Hat ein Gewerk im Plan keinen Vorgang, baut es ein verwandtes; passt keiner, wird das Bauteil genannt und nichts geschätzt',()=>{
  const x=plane([t(1,'ZI','Holzbau aufstellen (Wände, Decken, Dach)','2027-03-01','2027-03-31')]);assert.deepEqual(x.teile.get(id('AW EG Süd')).map(q=>q.v.gewerk),['ZI'],'ein Holzhaus');assert.ok(x.ohneTermin.includes(id('Bodenplatte')),'eine Bodenplatte stellt niemand mit den Wänden auf');assert.ok(x.ohneTermin.includes(id('Fenster EG Süd 1')));
  assert.equal(plane([]).teile.size,0);assert.equal(plane([]).ohneTermin.length,31);assert.equal(plane([t(1,'BM','Wände','ohne Datum','')]).vorgaenge.length,0);assert.equal(A.ablauf({}).teile.size,0);
});

test('Was wirklich begonnen oder geendet hat, geht dem Plan vor; hinter dem Plan liegt nur, was laut Fortschritt fehlt',()=>{
  const tasks=F.BAUPLAN.tasks.map(q=>q.id===5?{...q,progress:100,actualStart:'2027-03-15',actualEnd:'2027-03-24'}:q.id===6?{...q,progress:40}:q),x=plane(tasks),bp=x.vorgaenge.find(q=>/Bodenplatte/.test(q.name));assert.deepEqual([A.tag(bp.von),A.tag(bp.bis),bp.fertig],['2027-03-15','2027-03-24',true]);
  assert.deepEqual(A.hinten(x,'2027-05-14').map(q=>q.name),[]);assert.deepEqual(A.hinten(x,'2027-05-15').map(q=>[q.gewerk,q.stand]),[['BM',40]]);
  // Ein Plan ohne jeden Eintrag zum Fortschritt sagt nichts darüber; eine erledigte Vergabe zählt dafür nicht.
  assert.equal(plane().gefuehrt,false);assert.deepEqual(A.hinten(plane(),'2030-01-01'),[]);assert.equal(plane(F.BAUPLAN.tasks.map(q=>q.id===5?{...q,status:'Abgeschlossen'}:q)).gefuehrt,true);
});

test('Wie weit jedes Gewerk vergeben ist: Es zählt die weiteste Auskunft, beauftragt nur, was jemand als erledigt eingetragen hat; ein Datum allein ist ein Plan',()=>{
  const w=(o,h='2026-12-28')=>{const m=A.vergaben({heute:h,...o});return Object.fromEntries([...m].map(([c,x])=>[c,x.stufe+(x.spaet?' !':'')+' · '+A.satz(x)]))};
  assert.deepEqual(w({plaene:[{phase:'LPH8',state:F.BAUPLAN}]}),{BM:'auftrag · beauftragt am 05.02.2027',FE:'geplant · Auftrag geplant am 12.02.2027'});
  const s=(ve,schritt,end,mehr={})=>({ve,schritt,gewerk:'FE',group:'g'+ve,type:'milestone',start:end,end,progress:0,...mehr}),plan=(...l)=>({plaene:[{phase:'LPH6',state:{tasks:l}}]});
  assert.deepEqual(w(plan(s('05','versand','2026-12-01'),s('05','auftrag','2027-02-12',{fuer:['FE','SS']}))),{FE:'geplant ! · Versand war für den 01.12.2026 geplant',SS:'geplant ! · Versand war für den 01.12.2026 geplant'},'niemand hat gesagt, dass die Unterlagen draußen sind');
  assert.deepEqual(w(plan(s('05','versand','2026-12-01',{progress:100,actualEnd:'2026-12-03'}),s('05','auftrag','2027-02-12'))),{FE:'laeuft · ausgeschrieben am 03.12.2026, Auftrag geplant am 12.02.2027'});assert.deepEqual(w(plan(s('05','angebotsabgabe','2026-12-20',{status:'Abgeschlossen'}),s('05','auftrag','2026-12-22'))),{FE:'angebote ! · Angebote da, Auftrag war für den 22.12.2026 geplant'});
  // Das LV kennt Angebote, der Kostenvergleich ihre Zahl; der Titel nennt das Gewerk, wenn sonst nichts es tut.
  assert.deepEqual(w({lvs:[{ve:'FE',titel:'Fenster',gewerke:['FE'],termine:{auftrag:'2027-02-12'},angebot:'a1'}],vergleiche:[{titel:'Fenster',bieter:[{name:'A'},{name:'B'},{name:''}]}]}),{FE:'angebote · 2 Angebote da, Auftrag geplant am 12.02.2027'});assert.deepEqual(w({lvs:[{titel:'Estricharbeiten',gewerke:[],termine:null}]}),{ES:'geplant · in Vorbereitung'});
  assert.deepEqual(w({plaene:[{phase:'LPH8',state:F.BAUPLAN}],lvs:[{titel:'Rohbau',gewerke:['RB'],termine:{auftrag:'2026-01-01'}}]}).BM,'auftrag · beauftragt am 05.02.2027','das Kürzel eines alten Plans gilt weiter');
  // Ein Auftrag aus der Kostenverfolgung geht vor: mit eigenen Gewerken, mit denen seiner Vergabe oder nach seinem Namen; ohne Summe ist er keiner.
  const lvs=[{id:'v1',ve:'05',titel:'Heizung, Lüftung, Sanitär',gewerke:['HLS'],termine:{auftrag:'2027-06-01'},angebot:'a'}];assert.deepEqual(w({plaene:[{phase:'LPH8',state:F.BAUPLAN}],lvs,auftraege:[{gewerke:['BM'],auftrag_cent:41930000,auftrag_am:'2027-02-03'},{vergabe_id:'v1',gewerke:[],auftrag_cent:23500000,auftrag_am:'2027-05-03'},{titel:'Estricharbeiten',gewerke:[],auftrag_cent:2000000,auftrag_am:'2027-04-01'},{gewerke:['FE'],auftrag_cent:null}]}),{BM:'auftrag · beauftragt am 03.02.2027',HLS:'auftrag · beauftragt am 03.05.2027',ES:'auftrag · beauftragt am 01.04.2027',FE:'geplant · Auftrag geplant am 12.02.2027'});assert.deepEqual([A.satz(undefined),A.satz(undefined,false)],['noch offen','']);assert.equal(A.vergaben({}).size,0);
});

test('Je Gewerk seine Summe an den Bauteilen: Der Putz auf der Wand gehört dem Putzer, und zusammen ist es wieder alles',()=>{
  const wer=g=>[...new Set(A.gewerke(g.teile[0],g,{stoffe:stoffe(g.teile[0].id)}).map(x=>x.code))],l=A.jeGewerk(v.gruppen,wer),euro=x=>Number(x.cent)/100;assert.equal(l.reduce((n,x)=>n+x.cent,0n),v.summe.cent);const je=Object.fromEntries(l.map(x=>[x.code,x]));
  assert.ok(euro(je.PU)>20000&&euro(je.BM)>50000);assert.deepEqual([...je.PU.gruppen].map(g=>g.kg),['331','341']);assert.equal(je.PU.baut,0,'der Putzer stellt keine Wand her');assert.equal(je.BM.baut,12);assert.equal(je.TB.cent,0n);
});

test('Ohne einzelne Bauteile, nur aus den Mengen: von wann bis wann ein Bauteiltyp entsteht; nennt der Plan Geschosse, zählen alle zusammen',()=>{
  const g=kg=>v.gruppen.find(x=>x.kg===kg),z=(kg,tasks=F.BAUPLAN.tasks)=>{const x=A.zeitraum({gruppe:g(kg),plan:{tasks}});return x?A.tag(x.von)+' '+A.tag(x.bis):null};assert.deepEqual(['322','331','334','342','344'].map(k=>z(k)),['2027-03-08 2027-03-19','2027-03-22 2027-05-14','2027-05-17 2027-05-28','2027-06-07 2027-06-18','2027-09-06 2027-09-10']);
  assert.equal(z('331',[t(1,'BM','Wände Erdgeschoss','2027-03-08','2027-03-19'),t(2,'BM','Decke über Erdgeschoss','2027-03-22','2027-04-02'),t(3,'BM','Wände 1. Obergeschoss','2027-04-05','2027-04-16')]),'2027-03-08 2027-04-16');assert.equal(z('334',[t(1,'BM','Wände','2027-03-08','2027-03-19')]),null);
});

test('Rechnet im Browser und in der Funktion gleich, ohne DOM und Netz; das Haus trägt den Tag jedes Bauteils bis in die Grafikkarte',()=>{
  const lies=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),q=lies('modell-ablauf.js');assert.equal(q,lies('supabase/functions/_office/modell-ablauf.js'),'die Kopie der Funktion');assert.equal(lies('gewerke.js'),lies('supabase/functions/_office/gewerke.js'),'die Kopie der Gewerke');assert.doesNotMatch(q,/document|window\.(?!TBA)|fetch\(|localStorage|Date\.now|new Date\(\)/);
  const d=lies('modell-3d.js');assert.match(d,/attribute float zeit/);assert.match(d,/if\(vZeit>uTag\+\.5\)discard/,'ein halber Tag Abstand, sonst flimmert, was heute entsteht');assert.match(de(lies('modell-bauablauf.js')),/titel,gewerke:state->lv->gewerke,termine:state->vergabe->termine,angebot:state->angebote->0->id/,'vom LV nur, was die Vergabe sagt');
});
