// Jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026): karten-zuordnung.js (Daten) und karten-werkzeuge.js. Jeder Prüfpunkt der vier Bibliotheken
// hat einen Grad, jedes Werkzeug gibt es, und ein Beleg sagt nur, was in den Daten steht und zu dieser Phase gehört. Rein, ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const W=require('../karten-werkzeuge.js'),K=require('../projektdokumente-kern.js'),T=require('../projektdokumente-texte.js'),bib=JSON.parse(lies('app/data/muster-planner-lph3-v0.3.json')),karten=bib.buckets.flatMap(b=>b.tasks);
const BIBS={LPH2:JSON.parse(lies('app/data/muster-planner-lph2-v0.1.json')),LPH3:bib,LPH5:JSON.parse(lies('app/data/muster-planner-lph5-v0.1.json')),LPH6:JSON.parse(lies('app/data/muster-planner-lph67-v0.1.json'))},ALLE=Object.values(BIBS).flatMap(x=>x.buckets.flatMap(b=>b.tasks)),codesVon=t=>t.checkCodes?.length?t.checkCodes:t.checks.map((_,i)=>t.id+'-'+String(i+1).padStart(2,'0'));
const karte=(code,x={})=>{const t=ALLE.find(k=>k.id===code);return {id:code,title:t.title,start_date:'2027-01-04',checklist:t.checks.map((text,i)=>({id:codesVon(t)[i],text,done:false})),metadata:{office_planner:{task_code:code,terminplan:{executes:t.schedule?.executes||[]}}},...x}};
// Die Karte einer Vergabe: der Schritt mit den Prüfpunkten aller seiner Karten
const veKarte=(code,x={})=>{const teile=W.teileVon(code).map(c=>ALLE.find(t=>t.id===c));return {id:code,title:'Schritt · Fenster',start_date:'2027-05-03',checklist:teile.flatMap(t=>t.checks.map((text,i)=>({id:codesVon(t)[i],text,done:false}))),metadata:{office_planner:{task_code:code}},...x}},plan=(phase,start,tasks=[],mehr={})=>({id:'p-'+phase,phase,updated_at:'2027-04-20T10:00:00Z',state:{project:{standDate:'2027-04-12',...mehr},tasks:[{id:'t1',name:'Beginn',start,end:start,type:'task'},...tasks]}});
const z=(l,n=0)=>l.map((daten,i)=>({id:'z'+n+i,nr:i+1,daten})),D=(x={})=>({heute:'2027-01-28',listen:{},ausgaben:[],eingaenge:[],gespraeche:[],terminplan:[],...x}),b=(id,d,k)=>W.beleg(id,k||karte(id.replace(/-\d\d$/,'')),d);

test('Jede Karte und jeder Prüfpunkt der LPH 1 bis 7 ist zugeordnet, nichts zeigt ins Leere',()=>{
  assert.ok(ALLE.length>140);for(const t of ALLE){
    const k=W.karte(t.id);assert.ok(k,t.id);assert.deepEqual(Object.keys(k.p).sort().map(n=>t.id+'-'+n),codesVon(t),t.id);assert.ok(k.w.length>=2&&k.w.length<=6,t.id+': zwei bis sechs Werkzeuge');assert.equal(new Set(k.w.map(w=>w[0])).size,k.w.length,t.id+': keins doppelt');
    for(const [w,tun] of k.w){assert.ok(W.WERKZEUGE[w],t.id+' '+w);assert.ok(tun.length>3&&tun.length<40,tun)}
    for(const c of codesVon(t)){const p=W.punkt(c);assert.ok(p&&'ovs'.includes(p.grad),c);if(p.werkzeug)assert.ok(W.WERKZEUGE[p.werkzeug],c+' '+p.werkzeug);if(p.regel)assert.ok(W.REGELN.includes(p.regel),c+' '+p.regel);if(p.grad!=='s')assert.ok(p.werkzeug,c+': wer etwas macht oder vorbereitet, hat ein Werkzeug')}
  }
  assert.deepEqual(Object.keys(W.KARTEN).sort(),ALLE.map(t=>t.id).sort());const arten=[...K.ARTEN,...T.ARTEN];
  for(const [n,w] of Object.entries(W.WERKZEUGE)){assert.ok(w.liste?arten.includes(w.liste):w.seite?fs.existsSync(new URL('../'+w.seite,import.meta.url)):/^[a-z]+$/.test(w.reiter),n);if(w.liste)assert.equal(W.werkzeugDerListe(w.liste),n)}
  // Das Skizzenbuch ist zum Denken und Sprechen da; es ersetzt keinen Plan und steht deshalb in keiner Karte (Edgar Martínez, 23.12.2026).
  assert.doesNotMatch(lies('karten-werkzeuge.js')+lies('karten-zuordnung.js')+lies('app/karten-platz.js'),/skizz/i);assert.doesNotMatch(lies('skizzenbuch.html'),/karten-(werkzeuge|verweis)/);
  const work=lies('app/work.js');for(const w of Object.values(W.WERKZEUGE))if(w.reiter&&!['desktop','knowledge','listen'].includes(w.reiter))assert.match(work,new RegExp('\\n ?'+w.reiter+':\\{'),w.reiter);
});

test('Der Weg zurück: Jede Liste und jedes Werkzeug kennt seine Aufgaben',()=>{
  assert.ok(W.aufgabenVon('planliste').some(a=>a.code==='L3.PLI.1'&&a.tun==='Planliste führen'));for(const w of Object.keys(W.WERKZEUGE))assert.ok(W.aufgabenVon(w).length||w==='verteiler'||w==='dokumente',w+' dient keiner Aufgabe');
  // Was die Listen selbst als ihre Karte nennen, stimmt mit der Zuordnung überein.
  for(const [art,d] of Object.entries(K.DOKUMENTE)){const w=W.werkzeugDerListe(art);for(const c of d.code.match(/L3\.[A-Z0-9]{2,3}\.[A-Z0-9]+/g)||[])if(w&&W.karte(c))assert.ok(W.karte(c).w.some(x=>x[0]===w)||Object.values(W.karte(c).p).some(p=>p.includes(' '+w)),art+' ↔ '+c)}
});

test('Ohne Daten schweigt das Office: kein Beleg, und «noch nicht angelegt» nur, wenn die Listen wirklich gelesen sind',()=>{
  for(const t of ALLE){assert.deepEqual(W.belege(karte(t.id),D()),{},t.id);assert.deepEqual(W.belege(karte(t.id),{heute:'2027-01-28'}),{},t.id+' ohne alles')}for(const n of [2,3,4,5,6])assert.deepEqual(W.belege(veKarte('VE03.S'+n),D({vergaben:[]})),{},'VE03.S'+n);
  assert.deepEqual(W.stand('planliste',D()),{text:'noch nicht angelegt',art:'fehlt'});assert.deepEqual(W.stand('planliste',{heute:'2027-01-28'}),{text:'',art:''});assert.deepEqual(W.stand('ausgabe',{heute:'2027-01-28'}),{text:'',art:''});
  assert.equal(W.beleg('L3.PLI.1-01',karte('L3.PLI.1'),null),null);assert.equal(W.beleg('selbst-dazu',karte('L3.PLI.1'),D()),null);
  // Kaputte Zeilen nehmen nur ihren Beleg weg, nie die Karte.
  assert.doesNotThrow(()=>W.belege(karte('L3.PLI.1'),D({listen:{planliste:[null,{daten:null},{id:'x'}]}})));
});

test('Planliste: Arten, Nummern und Index je Planart; ersetzte Pläne zählen nicht',()=>{
  const p=(planart,x={})=>({planart,titel:planart,lfd:'01',massstab:'1:100',status:'Arbeitsstand 01',index:'a',indexdatum:'2027-01-26',...x}),d=l=>D({listen:{planliste:z(l)}});
  assert.deepEqual(b('L3.PLI.1-01',d([p('LP'),p('GR'),p('GR'),p('SC'),p('AN')])),{voll:true,text:'In der Planliste: 5 Pläne, davon 1 Lageplan, 2 Grundrisse, 1 Schnitt und 1 Ansicht.'});
  assert.deepEqual(b('L3.PLI.1-01',d([p('GR')])),{voll:false,text:'In der Planliste: 1 Plan, davon 1 Grundriss; es fehlt Lageplan, Schnitt und Ansicht.'});
  assert.deepEqual(b('L3.PLI.1-02',d([p('GR'),p('SC',{massstab:''})])),{voll:false,text:'In der Planliste: Nummer bei 2, Maßstab bei 1 von 2 Plänen.'});
  assert.deepEqual(b('L3.GRU.1-08',d([p('GR'),p('GR',{index:''}),p('GR',{status:'ersetzt',index:''})])),{voll:false,text:'In der Planliste: Index und Datum bei 1 von 2 Grundrissen.'});assert.equal(b('L3.GRU.1-08',d([p('SC')])),null);
  assert.equal(b('L3.PLA.3-06',d([p('GR',{status:'Endstand LPH 3'}),p('SC',{status:'Endstand LPH 3'})])).voll,true);
  assert.deepEqual(W.stand('planliste',d([p('GR'),p('SC',{index:''}),p('AN',{status:'in Bearbeitung',index:''})])),{text:'3 Pläne · 1 ohne Index',art:'achtung'});
  // LPH 5: Die Stände gibt die Planliste vor; was «zur Ausführung» steht, braucht einen gültigen Index. Ob es geprüft ist, bestätigt eine Person.
  assert.match(b('L5.PLI.1-02',d([p('GR',{massstab:'1:50'})])).text,/^In der Planliste: Nummer bei 1, Maßstab bei 1 von 1 Plan; die Stände der LPH 5 \(Vorabzug, zur Abstimmung, zur Ausführung\)/);assert.equal(b('L5.PLI.1-02',d([p('GR')])).voll,true);
  const a=(x={})=>p('GR',{titel:'Grundriss EG',status:'zur Ausführung',...x});assert.equal(b('L5.PLI.2-02',d([p('GR')])),null);
  assert.deepEqual(b('L5.PLI.2-02',d([a(),p('SC')])),{voll:false,text:'In der Planliste stehen 1 von 2 Plänen auf «zur Ausführung», alle mit gültigem Index.'});
  assert.deepEqual(b('L5.PLI.2-02',d([a({index:'VA02'}),a({titel:'Schnitt',index:''})])),{voll:false,text:'In der Planliste stehen 2 von 2 Plänen auf «zur Ausführung»; ohne gültigen Index: Grundriss EG (VA02) und Schnitt.'});
});

test('Ausgabe: belegt ist der Versand erst, wenn sie hinausging; ohne Index bleibt der Haken offen',()=>{
  const a=x=>({id:'a',titel:'Planpaket Arbeitsstand 01',datum:'2027-01-26',status:'ausgegeben',empfaenger:[{name:'Auftraggeber',rolle:'auftraggeber'}],nachricht:{text:''},inhalt:{plaene:[{titel:'EG',index:'a'}],unterlagen:[]},...x}),n='L3.A2.AUS-09';
  assert.deepEqual(b(n,D({ausgaben:[a()]})),{voll:true,text:'Ausgegeben am 26.01.2027 an Auftraggeber, 1 Plan mit Index.'});assert.equal(b(n,D({ausgaben:[a({status:'entwurf'})]})).voll,false);assert.equal(b(n,D({ausgaben:[a({inhalt:{plaene:[{titel:'EG',index:''}]}})]})).voll,false);
  assert.equal(b(n,D({ausgaben:[a({titel:'Vorabzug Fachplaner'})]})),null,'eine andere Ausgabe belegt nichts');
  assert.deepEqual(b('L3.A2.AUS-06',D({ausgaben:[a({inhalt:{plaene:[],unterlagen:[{titel:'Terminplan LPH 3'},{titel:'Entscheidungsliste'}]}})]})),{voll:true,text:'Terminplan und Entscheidungsliste liegen bei.'});assert.equal(b('L3.A2.AUS-06',D({ausgaben:[a({inhalt:{plaene:[],unterlagen:[{titel:'Terminplan LPH 3'}]}})]})).voll,false);
  assert.equal(b('L3.A4.AUS-05',D({ausgaben:[a({titel:'Planpaket Stand 02',nachricht:{text:'Ihre Rückmeldung ist keine Freigabe des Entwurfs.'}})]})).voll,true);
  assert.equal(b('L3.A2.AUS-07',D({ausgaben:[a()]})).voll,false,'die gestalterische Freigabe steht nicht im Office');
});

test('Gespräch: festgehalten belegt, vorbereitet nicht; gefunden über den Vorgang, sonst über den Namen',()=>{
  const g=x=>({id:'g',titel:'Koordination',datum:'2027-01-26',status:'festgehalten',punkte:[],optionen:{},vorgang:null,...x}),v=karten.find(t=>t.id==='L3.A1.ABS').schedule.executes[0];
  assert.deepEqual(b('L3.A1.ABS-08',D({gespraeche:[g({vorgang:{plan:'p',vorgang:v},punkte:[{erg:{status:'entschieden'}}]})]})),{voll:true,text:'«Koordination» vom 26.01.2027 ist festgehalten, 1 Entscheidung; das Protokoll liegt im Desktop.'});
  assert.equal(b('L3.A1.ABS-08',D({gespraeche:[g()]})),null);assert.equal(b('L3.A1.ABS-08',D({gespraeche:[g({titel:'Kick-off Fachplanung',status:'geplant',datum:'2027-02-02'})]})).voll,false);
  assert.match(b('L3.A1.ABS-08',D({gespraeche:[g({titel:'Kick-off',status:'geplant'})]})).text,/war am 26\.01\.2027 angesetzt und ist noch nicht festgehalten/);
});

test('Klärungsliste, Entscheidungen und Eingang: voll nur, wenn nichts mehr fehlt',()=>{
  const k=x=>({sachverhalt:'Unterzug',ort:'EG',verantwortlich:'TWP',frist:'2027-02-05',status:'offen',ag:'nein',disziplinen:['TWP'],...x}),e=x=>({thema:'Stütze',frage:'?',status:'vorbereitet',bis:'2027-02-12',optionen:[{id:'A',text:'x'},{id:'B',text:'y'}],...x});
  assert.equal(b('L3.KLA.1-07',D({listen:{klaerungsliste:z([k(),k()])}})).voll,true);assert.deepEqual(b('L3.KLA.1-07',D({listen:{klaerungsliste:z([k(),k({frist:''})])}})),{voll:false,text:'2 Punkte erfasst, bei 1 fehlt Ort, Verantwortlicher oder Frist.'});
  assert.equal(b('L3.KLA.3-06',D({listen:{klaerungsliste:z([k({status:'gelöst'}),k({status:'Vorbehalt'})])}})).voll,true);assert.equal(b('L3.KLA.3-06',D({listen:{klaerungsliste:z([k()])}})).voll,false);
  const kl=[{id:'k1',nr:1,daten:k({ag:'ja'})}];assert.equal(b('L3.ENV.1-01',D({listen:{klaerungsliste:kl,entscheidungsliste:[]}})).voll,false);assert.equal(b('L3.ENV.1-01',D({listen:{klaerungsliste:kl,entscheidungsliste:z([e({herkunft_ref:{zeile_id:'k1'}})])}})).voll,true);
  assert.equal(b('L3.ENV.1-02',D({listen:{entscheidungsliste:z([e()])}})).voll,true);assert.equal(b('L3.ENV.1-02',D({listen:{entscheidungsliste:z([e(),e({optionen:[{id:'A',text:'x'}]})])}})).voll,false);
  const f=x=>e({status:'entschieden',entschieden_am:'2027-03-03',entscheider:'Auftraggeber',...x});assert.equal(b('L3.A3.ABS-01',D({listen:{entscheidungsliste:z([f()])}})).voll,true);assert.equal(b('L3.A3.ABS-01',D({listen:{entscheidungsliste:z([f(),f({entscheider:''})])}})).voll,false);
  assert.deepEqual(b('L3.A3.ABS-04',D({listen:{entscheidungsliste:z([f(),f({bestaetigt_am:'2027-03-05'})])}})),{voll:false,text:'1 von 2 Entscheidungen sind noch nicht in Textform bestätigt.'});
  const x=(disziplin,eingang01,vollstaendig='ja')=>({disziplin,eingang01,vollstaendig});assert.equal(b('L3.KLA.1-01',D({listen:{eingang:z([x('TWP','2027-02-01'),x('HLS','2027-02-02')])}})).voll,true);assert.equal(b('L3.KLA.1-01',D({listen:{eingang:z([x('TWP','2027-02-01'),x('HLS','')])}})).voll,false);assert.equal(b('L3.KLA.1-01',D({listen:{eingang:z([x('TWP','2027-02-01','')])}})).voll,false);
  assert.match(W.stand('klaerung',D({listen:{klaerungsliste:z([k({frist:'2027-01-20'})])}})).text,/1 Punkt · 1 offen · 1 überfällig/);
});

test('Schnittstellen zählen wie die Liste selbst',()=>{
  const reihen=[{thema:'Schacht',z_hls:'G',z_arch:'V'},{thema:'Aufzug',z_arch:'G',z_elt:'B'},{thema:'Dach',z_arch:'?'},{thema:'Ohne',eindeutig:'–'},{thema:'Leer'}];
  const wie=reihen.map(r=>!/^(offen|keine|mehrere)/.test(K.zustaendigkeit(r))&&K.zustaendigkeit(r)!=='');const t=b('L3.SSM.1-03',D({listen:{schnittstellen:z(reihen)}}));
  assert.equal(t.voll,false);assert.ok(t.text.startsWith('Zuständigkeit eindeutig bei '+wie.filter(Boolean).length+' von 5 Schnittstellen'),t.text);
});

test('Mustermappe: nur die Mappe des eigenen Pakets; Kostenberechnung: nichts gilt als belegt, was offen ist',()=>{
  const listen={entscheidungsvorlagen:[{id:'m1',nr:1,daten:{form:'mustermappe',themenpaket:'Bäder',punkte:['p1','p2']}},{id:'m2',nr:2,daten:{form:'mustermappe',themenpaket:'Treppen',punkte:['p3']}}],entscheidungsliste:[{id:'p1',nr:1,daten:{status:'entschieden',muster:{code:'B1'},optionen:[{text:'a'},{text:'b'}]}},{id:'p2',nr:2,daten:{status:'vorbereitet',muster:{},optionen:[{text:'a'}]}},{id:'p3',nr:3,daten:{status:'vorbereitet',muster:{}}}]};
  assert.deepEqual(b('L3.BAD.1-04',D({listen})),{voll:false,text:'In der Mappe «Bäder» haben mindestens zwei Varianten 1 von 2 Positionen.'});assert.equal(W.stand('mappe',D({listen}),karte('L3.TRE.1')).text,'1 Position · 0 entschieden');assert.equal(W.stand('mappe',D({listen}),karte('L3.FAS.1')).text,'noch nicht angelegt');
  const kosten={netto:2450000,prozent:82,offen:3,positionen:10,ohneKg:0,mitQuelle:9,ausModell:4,bezug:{BGF:'1240',BRI:'4310'},norm:'DIN 276',kostenstand:'4. Quartal 2026',ust:'19 %',vergleich:true,abweichungen:2,ohneUrsache:1,vorgabe:2300000,ueberVorgabe:150000,staende:1,abgegeben:null};
  assert.equal(b('L3.KOB.1-02',D({kosten})).voll,false);assert.match(b('L3.KOB.1-08',D({kosten})).text,/eine Ursache steht bei 1 von 2 Abweichungen/);assert.match(b('L3.KOB.1-09',D({kosten})).text,/Kostenvorgabe 2,30 Mio\. €, darüber um 150 T€/);assert.equal(b('L3.KOB.1-03',D({kosten:{...kosten,mitQuelle:10}})).voll,true);
  assert.equal(W.stand('kosten',D({kosten})).text,'2,45 Mio. € netto · 82 % geklärt');assert.equal(W.stand('kosten',D({kosten:null})).art,'fehlt');
});

test('Was die Person allein trägt, belegt das Office nie ganz',()=>{
  const voll=D({listen:{planliste:z([{planart:'GR',titel:'EG',lfd:'01',index:'a',indexdatum:'2027-01-01',massstab:'1:100',status:'Stand 02'}]),klaerungsliste:z([{sachverhalt:'x',status:'gelöst'}]),entscheidungsliste:z([{thema:'x',status:'entschieden',entschieden_am:'2027-01-01',entscheider:'AG',bestaetigt_am:'2027-01-02'}])},eingaenge:['TWP','HLS','BPH','BRS','AG'].map(disziplin=>({titel:disziplin,datum:'2027-02-01',status:'eingegangen',disziplin,stand:'endstand',inhalt:{plaene:[{titel:'x'}]}}))});
  for(const t of karten)for(const c of t.checkCodes)if(W.punkt(c).grad==='s'){const x=W.beleg(c,karte(t.id),voll);assert.ok(!x||!x.voll,c)}
});

test('Jede Phase zählt für sich: Was vor ihrem Beginn liegt, belegt nichts; ohne Plan wird nichts als erledigt vorgeschlagen',()=>{
  const p=(d,x={})=>({planart:'GR',titel:'Grundriss',lfd:'01',massstab:'1:50',status:'in Bearbeitung',index:'c',indexdatum:d,...x}),d=(l,mehr={})=>D({heute:'2027-06-01',listen:{planliste:z(l)},terminplan:[plan('LPH5','2027-04-26')],...mehr});
  assert.equal(b('L5.GRU.1-09',d([p('2027-02-01'),p('2027-03-10')])),null,'die Indizes der LPH 3');assert.deepEqual(b('L5.GRU.1-09',d([p('2027-05-03'),p('2027-03-10')])),{voll:false,text:'In der Planliste: Index und Datum aus dieser Phase bei 1 von 2 Grundrissen.'});assert.equal(b('L5.GRU.1-09',d([p('2027-05-03'),p('2027-05-04')])).voll,true);
  assert.equal(b('L5.GRU.1-09',d([p('2027-05-03')],{terminplan:[]})).voll,false,'der Beginn der Phase ist nicht bekannt');assert.equal(b('L3.GRU.1-08',d([p('2027-02-01')],{terminplan:[]})).voll,true,'die LPH 3 wie bisher');assert.equal(b('L5.GRU.1-09',d([p('2027-05-03')],{terminplan:[plan('LPH5','2027-04-26',[],{entwurf:true})]})).voll,false,'ein Entwurf zählt nicht');
  // «Projektstart» gibt es in jeder Phase; gemeint ist der dieser Phase.
  const g=(datum,x={})=>({id:'g',titel:'Projektstart',datum,status:'festgehalten',punkte:[],...x}),e=l=>D({gespraeche:l,terminplan:[plan('LPH5','2027-04-26')]});assert.equal(b('L5.GRL.1-09',e([g('2027-01-11')])),null);assert.equal(b('L5.GRL.1-09',e([g('2027-04-28')])).voll,true);assert.equal(b('L5.GRL.1-09',D({gespraeche:[g('2027-04-28')]})),null);
  // Eine Kostenberechnung belegt keine Kostenschätzung, und umgekehrt.
  const k=(stufe,stufenName)=>D({kosten:{stufe,stufenName,netto:1200000,prozent:100,offen:0,positionen:3,mitQuelle:3,bezug:{BGF:'640',BRI:'2100',NUF:'410'}}});assert.equal(b('L2.KSC.1-01',k('berechnung','Kostenberechnung')),null);assert.equal(b('L2.KSC.1-01',k('schaetzung','Kostenschätzung')).voll,true);assert.equal(b('L3.KOB.1-02',k('schaetzung','Kostenschätzung')),null);assert.match(b('L2.KSC.1-02',k('schaetzung','Kostenschätzung')).text,/^In der Kostenschätzung: BGF 640 m², BRI 2\.100 m³ und NUF 410 m²\.$/);
  assert.deepEqual(W.stand('kosten',k('berechnung','Kostenberechnung'),karte('L2.KSC.1')),{text:'noch als Kostenberechnung geführt; Stufe in «Quellen» wählen',art:'achtung'});
});

test('LPH 1 und 2: die Studie, die Angaben zum Projekt und die Leitidee sprechen für sich, nie mehr als sie wissen',()=>{
  const m={titel:'Studie',varianten:2,belege:[{code:'L1.BAU.1-01',voll:true,satz:'Bebauungsplan «Am Hang», § 30 BauGB.'},{code:'L2.VAR.2-03',voll:false,satz:'Kostenrahmen 1,2 bis 1,6 Mio. €, brutto.'}]};
  assert.deepEqual(b('L1.BAU.1-01',D({machbarkeit:m})),{voll:true,text:'Machbarkeit: Bebauungsplan «Am Hang», § 30 BauGB.'});assert.equal(b('L2.VAR.2-03',D({machbarkeit:m})).voll,false);assert.equal(b('L1.BAU.1-02',D({machbarkeit:m})),null,'was die Studie nicht nennt, fehlt');assert.equal(b('L1.BAU.1-01',D({machbarkeit:{titel:'ältere Studie',belege:[]}})),null);assert.match(b('L2.ZWI.1-03',D({machbarkeit:m})).text,/2 Varianten, im Bericht nebeneinander/);
  // Jeder Beleg, den die Studie schreibt, findet seine Karte.
  const quelle=lies('machbarkeit-projekt.js');for(const [,c] of quelle.matchAll(/b\('(L[12]\.[A-Z]{3}\.\d-\d\d)'/g))assert.ok(W.punkt(c),c);
  const a=(stand,text='1,4 Mio. €, brutto, nur Bauwerk')=>D({angaben:{kostenvorgabe:{stand,text}}});assert.equal(b('L1.AUF.1-03',a('angegeben')).voll,true);assert.deepEqual(b('L1.AUF.1-03',a('angenommen')),{voll:false,text:'In den Angaben zum Projekt, angenommen: 1,4 Mio. €, brutto, nur Bauwerk.'});assert.equal(b('L1.AUF.1-03',a('offen')),null);assert.equal(b('L1.AUF.1-01',D({angaben:{leitidee:{stand:'angegeben',text:'Ein Haus am Hang'}}})).voll,false,'nur ein Teil des Satzes');
  const l=x=>D({leitidee:{satz:'Ein Haus, das der Hang trägt.',saetze:4,notizen:3,ohneText:0,pruefung:null,...x}});assert.deepEqual(['01','02','04'].map(n=>b('L2.LEI.1-'+n,l()).voll),[true,true,true]);assert.equal(b('L2.LEI.1-02',l({saetze:2})).voll,false);assert.match(b('L2.LEI.1-04',l({ohneText:1})).text,/3 Einträge, 1 ohne einen Satz dazu/);assert.equal(b('L2.A2.PRF-02',l()),null);assert.deepEqual(b('L2.A2.PRF-02',l({pruefung:{am:'2027-01-20T09:00:00Z',anlass:'Zwischenpräsentation',da:3,alle:4}})),{voll:false,text:'Zuletzt geprüft am 20.01.2027 («Zwischenpräsentation»): 3 von 4 Sätzen noch da.'});
});

test('Vergabe: eine Karte je Schritt bündelt die der Bibliothek; belegt wird aus der eigenen Vergabe, ohne Namen von Firmen',()=>{
  assert.deepEqual(W.teileVon('VE03.S2'),['L6.MEN.1','L6.LVB.1','L6.SST.1','L6.FPL.1']);assert.deepEqual(W.teileVon('VE00.S3'),['L6.VTB.1']);assert.equal(W.karte('VE03.S9'),null);assert.equal(W.karte('VE00.S7'),null);assert.equal(W.phaseVon('VE03.S2'),'LPH6');assert.equal(W.phaseVon('L1.AUF.1'),'LPH2');
  for(const n of [2,3,4,5,6]){const k=W.karte('VE07.S'+n);assert.equal(new Set(k.w.map(x=>x[0])).size,k.w.length);assert.ok(k.w.some(x=>x[0]==='vergabe'),'S'+n);assert.ok(W.braucht(['VE07.S'+n]).daten.includes('vergaben'))}
  const v={id:'v3',ve:3,titel:'Fenster',positionen:12,titelZahl:3,vorbemerkungen:true,mitMenge:12,mitPreis:12,mitHerkunft:12,fachplanung:'',netto:184000,ohnePreis:0,kontrolle:{lv:184000,vorgabe:176000,ohneVorgabe:0,ueber:['334']},termine:{versand:'2027-05-10',angebotsfrist:'2027-05-31',bindefrist:'2027-06-30',uhrzeit:'12:00'},angebote:{zahl:3,geprueft:true,unvollstaendig:1,abweichend:1},vorschlag:true,begruendung:false,entscheidung:'e1'},d=(x={},mehr={})=>D({heute:'2027-06-02',vergaben:[{...v,ve:4,id:'v4',positionen:0,angebote:{zahl:0}},{...v,...x}],...mehr}),q=(id,x,mehr)=>W.beleg(id,veKarte('VE03.S'+({L6:{MEN:2,LVB:2,FPL:2,SST:2,BEP:3,KKO:3,VGU:3,FRG:3},L7:{VER:4,FRA:4,ERF:4,FOP:5,REP:5,PRS:5,WER:5,BGE:5,VVS:6,DOK:6,VTU:6,AUF:6,KAN:6}})[id.slice(0,2)][id.slice(3,6)]),d(x,mehr));
  assert.deepEqual(q('L6.LVB.1-02'),{voll:true,text:'Im LV stehen 12 Positionen in 3 Titeln, jede mit Menge und Einheit.'});assert.equal(q('L6.LVB.1-02',{mitMenge:10}).voll,false);assert.equal(q('L6.BEP.1-03').voll,true);assert.match(q('L6.BEP.1-03',{ohnePreis:2}).text,/184 T€ netto; ohne Preis 2 Positionen/);assert.match(q('L6.KKO.1-01').text,/LV 184 T€ gegen 176 T€ in der Kostenberechnung; darüber liegt KG 334/);
  assert.equal(q('L6.VGU.1-01').voll,true);assert.match(q('L6.VGU.1-01',{termine:{angebotsfrist:'2027-05-31'}}).text,/Angebotsabgabe am 31\.05\.2027, 12:00 Uhr; es fehlt die Bindefrist/);assert.deepEqual(q('L7.VER.1-03'),{voll:true,text:'Vom Versand bis zur Abgabe sind es 21 Kalendertage.'});assert.equal(q('L7.VER.1-03',{termine:{versand:'2027-05-10',angebotsfrist:'2027-05-17'}}).voll,false);assert.match(q('L7.VER.1-03',{termine:{versand:'2027-07-30',angebotsfrist:'2027-08-20'}}).text,/August liegen darin/);
  assert.match(q('L7.ERF.1-01').text,/^Eingelesen: 3 Angebote, 1 unvollständig\.$/);assert.equal(q('L7.REP.1-01').voll,true);assert.match(q('L7.REP.1-03').text,/bei 1 weicht die Summe ab/);assert.equal(q('L7.PRS.1-01').voll,true);assert.equal(q('L7.PRS.1-04').voll,false,'die Nebenangebote bleiben zu werten');assert.equal(q('L7.PRS.1-01',{angebote:{zahl:1,geprueft:true}}).voll,false,'ein Angebot ist kein Vergleich');assert.match(q('L7.VVS.1-02').text,/noch ohne Begründung, aus 3 Angeboten/);
  const e=x=>({listen:{entscheidungsliste:[{id:'e1',nr:4,daten:{thema:'Vergabe Fenster',...x}}]}});assert.equal(q('L7.AUF.1-01',{},e({status:'offen'})).voll,false);assert.equal(q('L7.AUF.1-01',{},e({status:'entschieden',entschieden_am:'2027-06-20',bestaetigt_am:'2027-06-21'})).voll,true);
  // Der Stand des Werkzeugs meint die eigene Vergabe; ohne sie «noch nicht angelegt».
  assert.deepEqual(W.stand('vergabe',d(),veKarte('VE03.S2')),{text:'3 Angebote · 184 T€ netto',art:'da'});assert.equal(W.stand('vergabe',d(),veKarte('VE09.S2')).art,'fehlt');assert.equal(W.beleg('L6.LVB.1-02',veKarte('VE09.S2'),d()),null);
  // Vergabeterminplan
  const u={ve:'03',titel:'Fenster',auftrag:'2027-07-05',angebotsfristKT:21,bindefristKT:28,pufferAT:5,entscheidungen:[{id:'x'}]},t=(l,h=[])=>D({vergabeplan:{einheiten:l,hinweise:h}});assert.equal(b('L6.VTP.1-02',t([u])).voll,true);assert.equal(b('L6.VTP.1-04',t([u])).voll,false,'Weihnachten und August prüft auch ein Mensch');assert.equal(b('L6.VTP.1-06',t([u,{...u,pufferAT:0}])).voll,false);assert.match(b('L6.VTP.1-05',t([u,{...u,pufferAT:12}],[{art:'bindefrist'}])).text,/5 bis 12 Arbeitstage; 1 Bindefrist ist länger als 30 Kalendertage/);assert.equal(b('L6.VTP.1-08',t([u])).voll,true);
});

test('Leistungen der Vergabe: je Vergabeeinheit die Karten der Bibliothek, mit ihren eigenen Prüfpunkten',()=>{
  const S2=veKarte('VE03.S2',{title:'Leistungsverzeichnis · Fenster'});S2.checklist.filter(c=>c.id.startsWith('L6.MEN.1-')).forEach(c=>{c.done=true});const l=W.leistungen(BIBS.LPH6,[S2,veKarte('VE04.S2',{title:'Leistungsverzeichnis · Dach',completed_at:'2027-05-20T10:00:00Z'}),veKarte('VE00.S1',{title:'Vergabeterminplan aufstellen'})]),b6=l.gruppen.find(g=>g.buchstabe==='6 b').karten,m=b6.filter(k=>k.code==='L6.MEN.1');
  assert.deepEqual(m.map(k=>[k.abgabe,k.abgabeName,k.erledigt]),[['VE 03','Fenster',true],['VE 04','Dach',true]]);assert.equal(b6.find(k=>k.code==='L6.LVB.1'&&k.abgabe==='VE 03').getan,0);assert.equal(l.gruppen.find(g=>g.buchstabe==='6 a').karten[0].abgabe,'Grundlagen');assert.equal(l.fehlen,0);assert.ok(!l.gruppen.some(g=>g.buchstabe==='7 b'),'was noch nicht im Planner steht, steht auch hier nicht');
});

test('Leistungen: im Wortlaut der HOAI, jede Karte mindestens einmal, im Ganzen genau einmal gezählt',()=>{
  const grund=T.DOKUMENTE?JSON.stringify(lies('projektdokumente-texte.js')):'';for(const [c,,text] of W.LEISTUNGEN.LPH3.liste)if(c&&c!=='a')assert.ok(grund.includes(text),c+') '+text);
  const l=W.leistungen(bib,[karte('L3.PLI.1',{completed_at:'2027-01-08T10:00:00Z'}),karte('L3.A2.AUS')]);
  assert.deepEqual(l.gruppen.map(g=>g.buchstabe||'–'),['a','b','c','d','e','f','g','–']);assert.equal(new Set(l.gruppen.flatMap(g=>g.karten.map(k=>k.code))).size,karten.length);assert.equal(l.zahlen.karten,karten.length);assert.equal(l.zahlen.da,2);assert.equal(l.zahlen.erledigt,1);assert.equal(l.fehlen,karten.length-2);
  assert.ok(['a','f'].every(b=>l.gruppen.find(g=>g.buchstabe===b).karten.some(k=>k.code==='L3.A2.AUS')));const g=l.zahlen.grad;assert.equal(g.o+g.v+g.s,karten.reduce((n,t)=>n+t.checkCodes.length,0));assert.equal(W.leistungen({phase:'LPH4'},[]),null);
  // Jede Bibliothek: jede Karte steht unter ihrer Grundleistung, und keine Grundleistung bleibt leer.
  for(const [p,x] of Object.entries(BIBS)){const q=W.leistungen(x,[]),n=x.buckets.flatMap(b=>b.tasks).length;assert.equal(new Set(q.gruppen.flatMap(g=>g.karten.map(k=>k.code))).size,n,p);assert.equal(q.gruppen.length,W.LEISTUNGEN[p].liste.length,p+': jede Grundleistung hat eine Karte')}
});

test('Eine Quelle: die Texte sind neutral, und die Dateien nennen kein Projekt',()=>{
  for(const f of ['karten-werkzeuge.js','karten-zuordnung.js','app/karten-platz.js','karten-verweis.js'])assert.doesNotMatch(lies(f),/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i,f);
  const texte=ALLE.flatMap(t=>W.karte(t.id).w.map(w=>w[1])).join('\n');assert.doesNotMatch(texte,/\b(du|dein|KI|Claude|Dot)\b/i);
});
