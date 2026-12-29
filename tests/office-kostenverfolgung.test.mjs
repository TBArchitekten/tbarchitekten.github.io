// Kostenverfolgung (29.12.2026, kostenverfolgung-kern.js): Budget, Vergabe, Auftrag, Nachträge und Rechnungen eines erfundenen Hauses ergeben eine Prognose, und jeder
// Cent des Unterschieds steht unter genau einer Ursache. Ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as F from './fixtures/kostenverfolgung.mjs';
const require=createRequire(import.meta.url),KV=require('../kostenverfolgung-kern.js'),R=require('../kosten-rechnen.js'),L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js'),E=require('../kosten-entscheidungen.js'),K=require('../kostenvergleich-kern.js');
const summe=l=>l.reduce((a,b)=>a+b,0n),vergaben=(l=F.VERGABEN)=>l.map(v=>KV.ausVergabe(v,{L,P,D}));
const bild=(mehr={})=>KV.bilde({budget:F.budget(),heute:F.heute(),auftraege:F.AUFTRAEGE,nachtraege:F.NACHTRAEGE,rechnungen:F.RECHNUNGEN,vergaben:vergaben(),entscheidungen:E.faelle({zeilen:F.ENTSCHEIDUNGEN,stand:F.heute(),id:F.KB,R}),tag:'2027-05-04',R,...mehr});
const zeile=(x,titel)=>x.einheiten.find(e=>e.titel===titel);
/* Was immer gelten muss, gleich mit welchen Daten */
function stimmt(x,gesamt){
  assert.equal(summe(x.einheiten.map(e=>e.budget)),gesamt,'jede Position des Budgets genau einmal');
  assert.equal(x.summe.prognose-x.summe.budget,x.summe.delta);assert.equal(summe(x.ursachen.map(u=>u.cent)),x.summe.delta,'die Ursachen ergeben den ganzen Unterschied');
  for(const e of x.einheiten)assert.equal(summe(Object.values(e.ursachen)),e.delta,e.titel+': die Ursachen ergeben ihren Unterschied');
  assert.equal(x.summe.abgerechnet+x.summe.beauftragt+x.summe.offen,x.summe.prognose);
  for(const feld of ['budget','prognose','abgerechnet'])assert.equal(summe([...x.gruppen.values()].filter(g=>!g.kg||g.kg.endsWith('00')).map(g=>g[feld])),x.summe[feld],'nach Kostengruppe dieselbe Summe: '+feld);
}

test('Ein Haus auf der Baustelle: Prognose, Unterschied und woher er kommt', ()=>{
  const x=bild();stimmt(x,155000000n);
  assert.deepEqual([x.summe.budget,x.summe.prognose,x.summe.delta],[155000000n,160650000n,5650000n]);
  assert.deepEqual([x.summe.abgerechnet,x.summe.beauftragt,x.summe.offen],[33290000n,49990000n,77370000n]);
  assert.deepEqual(x.ursachen.map(u=>[u.titel,u.cent,u.text]),[['Entscheidungen der Bauherrschaft',2390000n,'Terrazzo statt Parkett, Raffstores'],['Nachträge',1920000n,'Fels in der Baugrube, Stützwand 40 cm höher'],['Preise der Firmen',1340000n,'vier Aufträge, ein Angebot, ein LV']]);
  assert.deepEqual(x.einheiten.map(e=>[e.nr,e.titel,Number(e.budget/100n),Number(e.prognose/100n),Number(e.delta/100n),KV.satz(e)]),[
    ['01','Rohbau',412000,438500,26500,'beauftragt, 2 Nachträge'],['02','Holzbau',186000,178900,-7100,'beauftragt'],['03','Fenster und Außentüren',148000,160500,12500,'beauftragt, 1 Nachtrag'],['04','Dachabdichtung, Spengler',64000,61700,-2300,'beauftragt'],
    ['05','Heizung, Lüftung, Sanitär',236000,239800,3800,'3 Angebote da, das günstigste zählt'],['06','Elektro',128000,131500,3500,'LV bepreist, es zählt das LV'],['07','Estrich und Bodenbeläge',88000,107600,19600,'entschieden: Terrazzo statt Parkett'],
    ['','Putz und Stuck, Wärmedämmsysteme',96000,96000,0,'noch offen, es zählt das Budget'],['','Schreiner (Einbaumöbel, Küche)',118000,118000,0,'noch offen, es zählt das Budget'],['','Außenanlagen (Garten- und Landschaftsbau)',74000,74000,0,'noch offen, es zählt das Budget']]);
  assert.deepEqual(x.zuTun.map(t=>[t.art,t.einheit.titel,t.cent,t.bis,t.skonto,t.spaet]),[['pruefen','Rohbau',7400000n,'2027-05-12','2027-05-12',false],['nachtrag','Rohbau',680000n,'',undefined,false]]);
});

test('Der Weg einer Vergabe: LV, Angebot, Vorschlag, Auftrag, Schlussrechnung; ein offenes LV sagt noch nichts', ()=>{
  const ohne={auftraege:[],nachtraege:[],rechnungen:[]},v5=()=>structuredClone(F.VERGABEN[1]),rohbau=x=>zeile(x,'Heizung, Lüftung, Sanitär');let v=v5();
  const von=v=>rohbau(bild({...ohne,vergaben:vergaben([v])}));v.state.angebote=[];assert.deepEqual([von(v).basis.art,von(v).prognose],['lv',23700000n]);
  v.state.lv.bereiche[0].positionen[1].ep='';assert.deepEqual([von(v).basis.art,von(v).prognose,KV.satz(von(v))],['kosten',23600000n,'LV noch ohne alle Preise, es zählt die Kostenberechnung']);
  v=v5();assert.deepEqual([von(v).basis.art,von(v).prognose],['angebot',23980000n]);v.state.vergabe.vorschlagDatei=v.state.angebote[0].datei;assert.deepEqual([von(v).basis.art,von(v).prognose,KV.satz(von(v))],['vorschlag',24850000n,'3 Angebote da, es zählt der Vergabevorschlag']);
  // Ein Angebot, dem Preise fehlen, ist nicht das günstigste.
  v=v5();v.state.angebote[1].gaeb.lv.bereiche[0].positionen[0].ep='';assert.equal(von(v).prognose,24850000n);
  const a={id:F.A(5),vergabe_id:F.V(5),nr:'05',titel:'Heizung, Lüftung, Sanitär',gewerke:[],auftrag_cent:23500000,auftrag_am:'2027-05-03'},mit=(re,na=[])=>rohbau(bild({auftraege:[a],nachtraege:na,rechnungen:re,vergaben:vergaben([v5()])}));
  assert.deepEqual([mit([]).basis.art,mit([]).prognose,mit([]).auftragNetto],['auftrag',23500000n,23500000n]);
  const re=(art,nr,cent,stand,mehr={})=>({id:art+nr,auftrag_id:F.A(5),art,nr,gefordert_cent:cent,geprueft_cent:stand==='offen'||stand==='zurueck'?null:cent,stand,eingegangen_am:'2027-08-0'+nr,...mehr});
  assert.deepEqual([mit([re('abschlag',1,9000000,'bezahlt')]).prognose,mit([re('abschlag',1,24000000,'offen')]).prognose],[23500000n,24000000n],'ein Abschlag über dem Auftrag hebt die Prognose');
  const fertig=mit([re('abschlag',1,9000000,'bezahlt'),re('schluss',1,22800000,'geprueft')]);assert.deepEqual([fertig.prognose,fertig.fertig,KV.satz(fertig),fertig.ursachen.abrechnung],[22800000n,true,'abgerechnet',-700000n]);
  assert.equal(mit([re('abschlag',1,9000000,'bezahlt'),re('schluss',1,22800000,'offen')]).fertig,false,'erst geprüft zählt sie');assert.equal(mit([re('abschlag',1,9000000,'zurueck')]).abgerechnet,0n,'was zurückging, zählt nicht');
});

test('Zuordnen: jede Position gehört zu genau einer Einheit, von Hand gesetzt gilt vor der Regel', ()=>{
  const nur=(auftraege,mehr={})=>bild({auftraege,nachtraege:[],rechnungen:[],...mehr}),ids=e=>e.positionen.map(p=>p.id).sort();
  // Holzbau nimmt die Einbaumöbel dazu und gibt das Dachtragwerk ab; es landet beim offenen Rest seines Gewerks.
  const x=nur(F.AUFTRAEGE.map(a=>a.id===F.A(2)?{...a,positionen_dazu:['p:kv19'],positionen_weg:['p:kv8']}:a));stimmt(x,155000000n);assert.deepEqual(ids(zeile(x,'Holzbau')),['p:kv19','p:kv7']);
  const rest=x.einheiten.find(e=>e.rest&&e.code==='ZI');assert.deepEqual([ids(rest),rest.uebrig,KV.satz(rest)],[['p:kv8'],true,'übrige Positionen, es zählt die Kostenberechnung']);
  // Zwei Einheiten wollen dieselbe Position: Eine bekommt sie.
  const y=nur([...F.AUFTRAEGE,{id:F.A(9),nr:'09',titel:'Zimmerer, Teil 2',gewerke:['ZI'],positionen_dazu:['p:kv19']}].map(a=>a.id===F.A(2)?{...a,positionen_dazu:['p:kv19']}:a));stimmt(y,155000000n);
  // Ein Auftrag, zu dem es keine Position gibt, zählt; ein LV ohne Gegenstück zählt erst, wenn jemand sagt, was es ersetzt.
  const z=nur([{id:F.A(8),nr:'20',titel:'Bauschild',gewerke:['XYZ'],auftrag_cent:120000,auftrag_am:'2027-03-01'}]);assert.deepEqual([zeile(z,'Bauschild').budget,zeile(z,'Bauschild').prognose,z.ursachen.find(u=>u.key==='luecke')?.text],[0n,120000n,'Bauschild']);
  const aufzug=structuredClone(F.VERGABEN[2]);Object.assign(aufzug,{id:F.V(7),titel:'Aufzug',ve:'12'});aufzug.state.lv.gewerke=['AUF'];aufzug.state.lv.bereiche[0].positionen[0].kg='461';const w=nur([],{vergaben:vergaben([aufzug])});assert.deepEqual([w.neben.map(e=>e.titel),w.hinweise.map(h=>h.art),w.summe.prognose],[['Aufzug'],['ohne_budget'],156960000n]);
});

test('Ein Kostenvergleich ohne Vergabe ist auch eine Einheit; seine Verknüpfungen sagen, was er ersetzt', ()=>{
  const state=K.normalisiere({schema:'tba.office.kostenvergleich.v1',titel:'Einbaumöbel',kostenberechnung:F.KB,bieter:[{id:'b1',name:'Schreinerei Muster',brutto:false},{id:'b2',name:'Tischlerei Beispiel',brutto:false}],zeilen:[{id:'z1',titel:'Küche und Möbel',gruppe:'vergleichbar',kobe:{positionen:['p:kv19'],kgs:[]},werte:{b1:{betrag:'124000'},b2:{betrag:'119500'}}}],vergabe:{}});
  const k=KV.ausKostenvergleich({id:'k1',titel:'Einbaumöbel',state},{K,R,kobe:F.heute()});assert.deepEqual([k.positionen,k.angebote,k.angebot?.cent,k.vorschlag],[['p:kv19'],2,11950000n,null]);
  const x=bild({auftraege:[],nachtraege:[],rechnungen:[],vergleiche:[k]}),e=zeile(x,'Einbaumöbel');stimmt(x,155000000n);assert.deepEqual([e.budget,e.prognose,KV.satz(e)],[11800000n,11950000n,'2 Angebote da, das günstigste zählt']);
});

/* zeilen: [Titel, Positionen, Kostengruppen, Beträge der Bieter] */
const vergleich=(id,titel,zeilen,{kobe=F.heute(),...mehr}={})=>KV.ausKostenvergleich({id,titel,state:K.normalisiere({schema:'tba.office.kostenvergleich.v1',titel,kostenberechnung:F.KB,bieter:[{id:'b1',name:'Firma Muster',brutto:false},{id:'b2',name:'Firma Beispiel',brutto:false}],
  zeilen:zeilen.map(([t,positionen,kgs,werte],i)=>({id:'z'+i,titel:t,gruppe:'vergleichbar',kobe:{positionen,kgs},werte:Object.fromEntries(werte.map((w,j)=>['b'+(j+1),{betrag:String(w)}]))})),vergabe:{},...mehr})},{K,R,kobe});
test('Ein Kostenvergleich ersetzt genau, was er nennt: nicht das ganze Gewerk, aber auch, was in einem anderen Gewerk steht', ()=>{
  const nur=(vergleiche,mehr={})=>{const x=bild({auftraege:[],nachtraege:[],rechnungen:[],vergaben:[],vergleiche,...mehr});stimmt(x,155000000n);return x},ids=e=>e.positionen.map(p=>p.id).sort(),kurz=e=>e&&[ids(e),e.budget/100n,e.prognose/100n],rest=(x,code)=>x.einheiten.find(e=>e.rest&&e.code===code);
  const sanitaer=vergleich('k1','Sanitäranlagen',[['Sanitär',['p:kv12'],[],[88000,71000]]]);let x=nur([sanitaer]);
  assert.deepEqual([kurz(zeile(x,'Sanitäranlagen')),kurz(rest(x,'HLS')),KV.satz(rest(x,'HLS'))],[[['p:kv12'],92000n,71000n],[['p:kv13','p:kv14'],144000n,144000n],'übrige Positionen, es zählt die Kostenberechnung']);
  // Eine verknüpfte Kostengruppe zählt ganz, auch die Verblechung des Spenglers.
  x=nur([vergleich('k1','Dachdecker',[['Dach',[],['363'],[69000,61000]]])]);assert.deepEqual(kurz(zeile(x,'Dachdecker')),[['p:kv10','p:kv11'],64000n,61000n]);
  // Mit einem Auftrag bleibt es dabei; wer Gewerke wählt, sagt es anders.
  const a=(mehr={})=>[{id:F.A(30),nr:'11',titel:'Sanitäranlagen',kostenvergleich_id:'k1',gewerke:[],auftrag_cent:7000000,auftrag_am:'2027-05-03',...mehr}];x=nur([sanitaer],{auftraege:a()});assert.deepEqual([kurz(zeile(x,'Sanitäranlagen')),zeile(x,'Sanitäranlagen').genau],[[['p:kv12'],92000n,70000n],true]);
  x=nur([sanitaer],{auftraege:a({gewerke:['HLS']})});assert.deepEqual([kurz(zeile(x,'Sanitäranlagen')),zeile(x,'Sanitäranlagen').genau],[[['p:kv12','p:kv13','p:kv14'],236000n,70000n],false]);
  // Nennen zwei dieselbe Stelle, gehört sie der, die weniger nennt.
  x=nur([vergleich('k2','Holzbau',[['Wände',['p:kv7'],[],[104000]],['Dach und Einbauten',['p:kv8','p:kv19'],[],[121000]]]),vergleich('k3','Einbaumöbel',[['Möbel',['p:kv19'],[],[119500]]])]);assert.deepEqual([ids(zeile(x,'Holzbau')),ids(zeile(x,'Einbaumöbel'))],[['p:kv7','p:kv8'],['p:kv19']]);
  // Eine Position, die auf mehrere Kostengruppen aufgeteilt ist, zählt ganz, auch wenn nur ihr erster Teil verknüpft ist.
  const h=F.heute(),teil=h.positionen.find(p=>p.id==='p:kv10');Object.assign(teil,{betrag:'30000',aufteilung:{id:'t1',anteil:'60'}});assert.equal(typeof K.gemeint,'function');assert.deepEqual(K.gemeint(h,{positionen:['p:kv10']},'p:kv10',{aufteilungVon:()=>({teile:[{position:'p:kv10'},{position:'p:kv11'}]}),ersterTeil:()=>({id:'p:kv10'})}),['p:kv10','p:kv11']);
});

test('Dieselbe Leistung zählt nie zweimal: Die Vergabe löst den früheren Kostenvergleich ab, der jüngere den älteren', ()=>{
  const nur=(mehr)=>{const x=bild({auftraege:[],nachtraege:[],rechnungen:[],vergaben:[],...mehr});stimmt(x,155000000n);return x},fenster=vergleich('k1','Fenster',[['Fenster und Türen',['p:kv9'],[],[161000,152000]]]);
  const lv=ep=>vergaben([{id:F.V(9),titel:'Fenster',ve:'03',state:{schema:'tba.office.vergabe.v1',lv:{...structuredClone(F.VERGABEN[2].state.lv),ve:'03',titel:'Fenster',gewerke:['FE'],bereiche:[{...structuredClone(F.VERGABEN[2].state.lv.bereiche[0]),positionen:[{...structuredClone(F.VERGABEN[2].state.lv.bereiche[0].positionen[0]),kg:'334',ep}]}]},angebote:[],vergabe:{}}}]);
  const zahl=x=>x.einheiten.filter(e=>/^Fenster/.test(e.titel)&&!e.rest).map(e=>[e.titel,e.basis.art,e.budget/100n,e.prognose/100n]);
  // Ein Auftrag von Hand, ohne Verweis auf den Kostenvergleich
  let x=nur({vergleiche:[fenster],auftraege:[{id:F.A(31),nr:'03',titel:'Fenster und Außentüren',gewerke:['FE'],auftrag_cent:15300000,auftrag_am:'2027-02-19'}]});assert.deepEqual([zahl(x),x.neben.map(e=>e.titel),x.hinweise],[[['Fenster und Außentüren','auftrag',148000n,153000n]],['Fenster'],[]]);
  // Ein LV ohne Preise folgt auf die Richtpreise: eine Einheit. Mit Preisen gilt das LV.
  x=nur({vergleiche:[fenster],vergaben:lv('')});assert.deepEqual([zahl(x),x.neben.length,x.hinweise],[[['Fenster','angebot',148000n,152000n]],0,[]]);x=nur({vergleiche:[fenster],vergaben:lv('149500')});assert.deepEqual([zahl(x),x.neben.length,x.hinweise],[[['Fenster','lv',148000n,149500n]],0,[]]);
  // Kamen die Angebote nach dem LV, gelten sie; ein Auftrag geht allem vor. Gleich heißt gleich, auch wenn der Kostenvergleich mit einer anderen Stelle verknüpft ist.
  const spaet=vergleich('k1','Fenster',[['Fenster und Türen',['p:kv9'],[],[161000,152000]]],{stand:'2027-02-20'});assert.equal(spaet.stand,'2027-02-20');x=nur({vergleiche:[spaet],vergaben:lv('149500')});assert.deepEqual([zahl(x),x.neben.length],[[['Fenster','angebot',148000n,152000n]],0]);
  x=nur({vergleiche:[vergleich('k1','FENSTER',[['Fenster',['p:kv3'],[],[152000]]],{stand:'2027-02-20'})],vergaben:lv('149500'),auftraege:[{id:F.A(34),nr:'03',titel:'Fenster',vergabe_id:F.V(9),gewerke:[],auftrag_cent:15100000}]});assert.deepEqual([zahl(x),x.neben.length,x.hinweise],[[['Fenster','auftrag',148000n,151000n]],0,[]]);
  // Zwei Kostenvergleiche für dasselbe: Es zählt der jüngere, und die Seite sagt, warum der andere nicht zählt.
  x=nur({vergleiche:[vergleich('k2','Fenster, zweite Runde',[['Fenster',['p:kv9'],[],[149000]]]),fenster]});assert.deepEqual([zahl(x).map(z=>z[0]),x.hinweise],[['Fenster, zweite Runde'],[{art:'ohne_budget',einheit:'k:k1',titel:'Fenster',cent:15200000n,bei:['Fenster, zweite Runde']}]]);
  // Einer ohne Verknüpfung und ohne vollständiges Angebot sagt nichts über die Kosten; das Gewerk bleibt bei denen, die etwas nennen.
  x=nur({vergleiche:[vergleich('k5','Fenster je Raum',[['Bad',[],[],[]]]),fenster]});assert.deepEqual([zahl(x).map(z=>z[0]),x.neben,x.hinweise],[['Fenster'],[],[]]);
  // Der größere Teil entscheidet: Ist nur der Putz schon beauftragt, bleibt der Holzbau, was er ist.
  x=nur({vergleiche:[vergleich('k4','Holzbau',[['Wände mit Putz',['p:kv7'],['335'],[190000]],['Dach',['p:kv8'],[],[91000]]])],auftraege:[{id:F.A(32),nr:'08',titel:'Putz',gewerke:['PU'],auftrag_cent:9900000}]});assert.deepEqual(x.einheiten.filter(e=>!e.rest).map(e=>[e.titel,e.budget/100n]),[['Putz',96000n],['Holzbau',186000n]]);
});

test('Was angeboten ist und im Budget fehlt, steht als Hinweis da, bis es jemand zuordnet', ()=>{
  const h=F.heute();h.positionen.find(p=>p.id==='p:kv6').status='entfaellt';
  const k=vergleich('k1','Holzbau',[['Wände',['p:kv7'],[],[104000]],['Kran und Transport',[],[],[18000]],['Gerüst',[],['391'],[9000]],['Dach',['p:kv8'],[],[91000]]],{kobe:h}),zeilen=[{titel:'Kran und Transport',cent:1800000n},{titel:'Gerüst',cent:900000n}];assert.deepEqual(k.ohneKobe,zeilen);
  const x=bild({heute:h,auftraege:[],nachtraege:[],rechnungen:[],vergaben:[],vergleiche:[k]});stimmt(x,155000000n);assert.deepEqual(x.hinweise,[{art:'luecke',einheit:'k:k1',titel:'Holzbau',zeilen}]);
  // Teurer, weil es im Budget fehlt, ist etwas anderes als teurer wegen der Preise.
  assert.deepEqual(x.ursachen.filter(u=>['luecke','preis'].includes(u.key)).map(u=>[u.titel,u.cent,u.text]),[['Im Budget nicht vorgesehen',2700000n,'Kran und Transport; Gerüst'],['Preise der Firmen',900000n,'ein Angebot']]);
  const y=bild({auftraege:[{id:F.A(33),nr:'',titel:'Holzbau',kostenvergleich_id:'k1',gewerke:[],positionen_dazu:['p:kv6']}],nachtraege:[],rechnungen:[],vergaben:[],vergleiche:[k]});assert.equal(zeile(y,'Holzbau').ursachen.luecke,0n);assert.deepEqual([y.hinweise,zeile(y,'Holzbau').positionen.map(p=>p.id).sort()],[[],['p:kv6','p:kv7','p:kv8']]);
  // Ein abgelegter Kostenvergleich zählt nicht mehr, außer ein Auftrag beruht auf ihm.
  const l=[{id:'a'},{id:'b',is_archived:true},{id:'c',is_archived:true}];assert.deepEqual([KV.geltende(l,[{kostenvergleich_id:'c'},{kostenvergleich_id:null}],'kostenvergleich_id').map(q=>q.id),KV.geltende(l,[{kostenvergleich_id:'c',is_archived:true}],'kostenvergleich_id').map(q=>q.id),KV.geltende(null,null,'x')],[['a','c'],['a'],[]]);
});

test('Warum sich etwas ändert: Entscheidung, Angebot in der Kostenberechnung, Planung; eine noch nicht eingerechnete Entscheidung ist nur ein Hinweis', ()=>{
  const ohne={auftraege:[],nachtraege:[],rechnungen:[],vergaben:[]},mit=(f,mehr={})=>{const h=F.budget();f(h.positionen,h);return bild({...ohne,heute:h,entscheidungen:[],...mehr})},ur=x=>Object.fromEntries(x.ursachen.map(u=>[u.key,u.cent]));
  assert.deepEqual(ur(mit(l=>{l[5].betrag='30000'})),{planung:600000n});assert.deepEqual(ur(mit(l=>{Object.assign(l[8],{betrag:'151000',kennwert:{art:'angebot',fundstelle:'Angebot Fensterbau Muster vom 04.01.2027'}})})),{preis:300000n});
  assert.deepEqual(ur(mit(l=>{l.push({...l[0],id:'p:neu1',titel:'Fels',betrag:'9000'})})),{planung:900000n},'eine neue Position');assert.deepEqual(ur(mit(l=>{l[12].status='entfaellt'})),{planung:-10400000n});assert.deepEqual(mit(()=>{}).ursachen,[]);
  const x=bild({...ohne,heute:F.budget(),entscheidungen:E.faelle({zeilen:F.ENTSCHEIDUNGEN,stand:F.budget(),id:F.KB,R})});assert.equal(x.summe.delta,0n);assert.deepEqual(x.hinweise.map(h=>[h.art,h.titel]),[['entscheidung','Terrazzo statt Parkett']]);
  const l=mit((l,h)=>{l[5].betrag=''});assert.deepEqual(l.hinweise,[{art:'ohne_betrag',zahl:1}]);
});

test('Zufällige Häuser: jede Summe geht auf den Cent auf, gleich was vergeben, beauftragt und abgerechnet ist', ()=>{
  let z=20261229;const n=k=>{z=(z*1103515245+12345)%2147483648;return z%k},eins=l=>l[n(l.length)],cent=(a,b)=>a+n(b-a);
  for(let runde=0;runde<250;runde++){
    const b=F.budget(),h=F.budget();for(const p of h.positionen){if(!n(3))p.betrag=String(cent(0,20000000)/100);if(!n(9))p.status='entfaellt';if(!n(7))p.gewerk=eins(['BM','ZI','FE','HLS','','XYZ']);if(!n(8))p.kennwert={art:'angebot',fundstelle:'Angebot '+n(9)}}
    if(!n(3))h.positionen.splice(n(20),1+n(3));for(let i=n(3);i;i--)h.positionen.push({...eins(b.positionen),id:'p:neu'+i,betrag:String(cent(100,9000000)/100)});
    const auftraege=F.AUFTRAEGE.filter(()=>n(4)).map(a=>({...a,auftrag_cent:n(4)?cent(100000,50000000):null,gewerke:n(3)?a.gewerke:[eins(['BM','ELT','HLS'])],positionen_dazu:n(3)?[]:[eins(b.positionen).id,'p:gibtsnicht'],positionen_weg:n(3)?[]:[eins(b.positionen).id]}));
    const nachtraege=auftraege.flatMap(a=>Array.from({length:n(4)},(_,i)=>({id:a.id+i,auftrag_id:a.id,nr:i+1,titel:'N',grund:eins(Object.keys(KV.GRUND)),angebot_cent:n(5)?cent(-900000,2000000):null,cent:n(3)?null:cent(-900000,2000000),stand:eins(Object.keys(KV.STAND_NACHTRAG))})));
    const rechnungen=auftraege.flatMap(a=>{let g=0;return Array.from({length:n(5)},(_,i)=>{g+=cent(0,9000000);const st=eins(['offen','geprueft','bezahlt','zurueck']);return {id:a.id+'r'+i,auftrag_id:a.id,art:i===3?'schluss':'abschlag',nr:i+1,eingegangen_am:'2027-03-0'+(i+1),gefordert_cent:g,geprueft_cent:['geprueft','bezahlt'].includes(st)?g-n(5000):null,stand:st,pruefung:n(3)?null:{kg:{331:n(900),351:n(900)}}}})});
    // Kostenvergleiche mit beliebigen Verknüpfungen, auch auf dieselbe Stelle, auf nichts oder auf eine ganze Kostengruppe
    const vergleiche=Array.from({length:n(6)},(_,i)=>vergleich('k'+i,eins(['Fenster','Holzbau','Sanitär','Aufzug','Rohbau','Putz']),Array.from({length:1+n(3)},()=>['Leistung',Array.from({length:n(4)},()=>eins(b.positionen).id),n(3)?[]:[eins(['330','331','363','400','410','761'])],n(6)?[cent(1000,300000),cent(1000,300000)]:[]]),{kobe:h}));for(const a of auftraege)if(!n(4)&&vergleiche.length){a.kostenvergleich_id=eins(vergleiche).id;a.gewerke=[]}
    const x=bild({budget:n(6)?b:null,heute:h,auftraege,nachtraege,rechnungen,vergaben:vergaben(F.VERGABEN.filter(()=>n(3))),vergleiche});stimmt(x,x.summe.budget);
    for(const e of x.einheiten)assert.ok(!e.statt,'was abgelöst ist, zählt nicht mit');for(const e of x.neben)assert.equal(e.positionen.length,0);
    const alle=x.einheiten.concat(x.neben).flatMap(e=>e.positionen.map(p=>p.id));assert.equal(new Set(alle).size,alle.length,'keine Position zweimal');
    const euro=KV.ganzeEuro(x.einheiten.map(e=>e.prognose));assert.equal(summe(euro),KV.teile(x.summe.prognose,100n));euro.forEach((v,i)=>assert.ok(v*100n-x.einheiten[i].prognose<=100n&&x.einheiten[i].prognose-v*100n<=100n));
  }
});

test('Was zu zahlen ist: Umsatzsteuer, Einbehalt bis zur Grenze, Skonto; mit der Schlussrechnung wird er frei', ()=>{
  const b={einbehalt:5,einbehalt_bis:5,einbehalt_schluss:3,skonto:2,skonto_tage:14},z=KV.zahlung({leistung:28600000n,vor:21200000n,bedingungen:b,auftrag:43170000n,einbehalten:1261400n});
  assert.deepEqual([z.netto,z.ust,z.brutto,z.einbehalt,z.zwischen,z.skonto,z.zahlen,z.sicherheit],[7400000n,1406000n,8806000n,440300n,8365700n,167314n,8198386n,1701700n]);
  // Höchstens fünf Prozent der Auftragssumme brutto: 25.686,15 €
  const rand=KV.zahlung({leistung:28600000n,vor:21200000n,bedingungen:b,auftrag:43170000n,einbehalten:2400000n});assert.equal(rand.einbehalt,168615n);assert.equal(KV.zahlung({leistung:28600000n,vor:21200000n,bedingungen:b,auftrag:43170000n,einbehalten:2568615n}).einbehalt,0n);
  const s=KV.zahlung({leistung:43000000n,vor:40000000n,art:'schluss',bedingungen:b,auftrag:43170000n,einbehalten:2568615n});assert.deepEqual([s.brutto,s.frei,s.einbehalt,s.zwischen],[3570000n,2568615n,1535100n,4603515n]);assert.equal(s.sicherheit,1535100n);
  assert.deepEqual([KV.zahlung({leistung:1000000n,bedingungen:{ust:0}}).zahlen,KV.zahlung({leistung:1000000n,bedingungen:{einbehalt:25,ust:0}}).einbehalt,KV.zahlung({leistung:900000n,vor:1000000n,bedingungen:b}).zahlen],[1000000n,100000n,-119000n],'§ 13b ohne Umsatzsteuer; nie mehr als zehn Prozent; eine Überzahlung geht zurück');
  assert.deepEqual(KV.zahlung({leistung:1000000n,bedingungen:b,fest:{einbehalt:0,skonto:0}}).zahlen,1190000n,'von Hand gesetzt gilt');
  assert.deepEqual(KV.fristen({art:'abschlag',eingegangen_am:'2027-02-10'},b),{skonto:'2027-02-24',faellig:'2027-03-03',verzug:'2027-03-12'});assert.deepEqual(KV.fristen({art:'schluss',eingegangen_am:'2027-02-10'},{}),{skonto:'',faellig:'2027-03-12',verzug:'2027-03-12'});
});

test('Welche Kostenberechnung und welcher Stand gelten', ()=>{
  const k=(id,phase,n,am)=>({id,phase,updated_at:am,state:{positionen:Array(n).fill({})}}),l=[k('a','LPH3',0,'2027-03'),k('b','LPH2',5,'2027-02'),k('c','LPH3',5,'2027-01'),k('d','LPH3',9,'2026-12')];
  assert.deepEqual(KV.welcheKosten(l).map(x=>x.id),['c','d','b','a']);assert.equal(KV.welcheKosten(l,{kosten:'d'})[0].id,'d');assert.deepEqual(KV.welcheKosten([]),[]);
  const v=(id,stufe,am)=>({id,stufe,abgegeben_am:am}),s=[v('1','schaetzung','2027-02-01'),v('2','berechnung','2026-12-18'),v('3','berechnung','2026-11-01'),v('4','berechnung',null)];
  assert.deepEqual([KV.welchesBudget(s).id,KV.welchesBudget(s,{stand:'4'}).id,KV.welchesBudget(s,{stand:'heute'}),KV.welchesBudget(s,{stand:'weg'}).id,KV.welchesBudget([s[0]]).id,KV.welchesBudget([s[3]])],['2','4',null,'2','1',null]);
});
