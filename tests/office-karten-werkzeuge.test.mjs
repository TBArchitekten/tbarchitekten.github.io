// Jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026): die Zuordnung karten-werkzeuge.js. Jeder Prüfpunkt der Bibliothek hat einen Grad, jedes
// Werkzeug gibt es, und ein Beleg sagt nur, was in den Daten steht. Rein, ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const W=require('../karten-werkzeuge.js'),K=require('../projektdokumente-kern.js'),T=require('../projektdokumente-texte.js'),bib=JSON.parse(lies('app/data/muster-planner-lph3-v0.3.json')),karten=bib.buckets.flatMap(b=>b.tasks);
const karte=(code,x={})=>{const t=karten.find(k=>k.id===code);return {id:code,title:t.title,start_date:'2027-01-04',checklist:t.checks.map((text,i)=>({id:t.checkCodes[i],text,done:false})),metadata:{office_planner:{task_code:code,terminplan:{executes:t.schedule.executes}}},...x}};
const z=(l,n=0)=>l.map((daten,i)=>({id:'z'+n+i,nr:i+1,daten})),D=(x={})=>({heute:'2027-01-28',listen:{},ausgaben:[],eingaenge:[],gespraeche:[],terminplan:[],...x}),b=(id,d,k)=>W.beleg(id,k||karte(id.replace(/-\d\d$/,'')),d);

test('Jede Karte und jeder Prüfpunkt der LPH 3 ist zugeordnet, nichts zeigt ins Leere',()=>{
  for(const t of karten){
    const k=W.karte(t.id);assert.ok(k,t.id);assert.deepEqual(Object.keys(k.p).sort().map(n=>t.id+'-'+n),t.checkCodes,t.id);assert.ok(k.w.length>=2&&k.w.length<=6,t.id+': zwei bis sechs Werkzeuge');assert.equal(new Set(k.w.map(w=>w[0])).size,k.w.length,t.id+': keins doppelt');
    for(const [w,tun] of k.w){assert.ok(W.WERKZEUGE[w],t.id+' '+w);assert.ok(tun.length>3&&tun.length<40,tun)}
    for(const c of t.checkCodes){const p=W.punkt(c);assert.ok(p&&'ovs'.includes(p.grad),c);if(p.werkzeug)assert.ok(W.WERKZEUGE[p.werkzeug],c+' '+p.werkzeug);if(p.regel)assert.ok(W.REGELN.includes(p.regel),c+' '+p.regel);if(p.grad!=='s')assert.ok(p.werkzeug,c+': wer etwas macht oder vorbereitet, hat ein Werkzeug')}
  }
  assert.deepEqual(Object.keys(W.KARTEN).sort(),karten.map(t=>t.id).sort());const arten=[...K.ARTEN,...T.ARTEN];
  for(const [n,w] of Object.entries(W.WERKZEUGE)){assert.ok(w.liste?arten.includes(w.liste):/^[a-z]+$/.test(w.reiter),n);if(w.liste)assert.equal(W.werkzeugDerListe(w.liste),n)}
  // Das Skizzenbuch ist zum Denken und Sprechen da; es ersetzt keinen Plan und steht deshalb in keiner Karte (Edgar Martínez, 23.12.2026).
  assert.doesNotMatch(lies('karten-werkzeuge.js')+lies('app/karten-platz.js'),/skizz/i);assert.doesNotMatch(lies('skizzenbuch.html'),/karten-(werkzeuge|verweis)/);
  const work=lies('app/work.js');for(const w of Object.values(W.WERKZEUGE))if(w.reiter&&!['desktop','knowledge','listen'].includes(w.reiter))assert.match(work,new RegExp('\\n ?'+w.reiter+':\\{'),w.reiter);
});

test('Der Weg zurück: Jede Liste und jedes Werkzeug kennt seine Aufgaben',()=>{
  assert.ok(W.aufgabenVon('planliste').some(a=>a.code==='L3.PLI.1'&&a.tun==='Planliste führen'));for(const w of Object.keys(W.WERKZEUGE))assert.ok(W.aufgabenVon(w).length||w==='verteiler'||w==='dokumente',w+' dient keiner Aufgabe');
  // Was die Listen selbst als ihre Karte nennen, stimmt mit der Zuordnung überein.
  for(const [art,d] of Object.entries(K.DOKUMENTE)){const w=W.werkzeugDerListe(art);for(const c of d.code.match(/L3\.[A-Z0-9]{2,3}\.[A-Z0-9]+/g)||[])if(w&&W.karte(c))assert.ok(W.karte(c).w.some(x=>x[0]===w)||Object.values(W.karte(c).p).some(p=>p.includes(' '+w)),art+' ↔ '+c)}
});

test('Ohne Daten schweigt das Office: kein Beleg, und «noch nicht angelegt» nur, wenn die Listen wirklich gelesen sind',()=>{
  for(const t of karten){assert.deepEqual(W.belege(karte(t.id),D()),{},t.id);assert.deepEqual(W.belege(karte(t.id),{heute:'2027-01-28'}),{},t.id+' ohne alles')}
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

test('Leistungen: im Wortlaut der HOAI, jede Karte mindestens einmal, im Ganzen genau einmal gezählt',()=>{
  const grund=T.DOKUMENTE?JSON.stringify(lies('projektdokumente-texte.js')):'';for(const [c,,text] of W.LEISTUNGEN.LPH3.liste)if(c&&c!=='a')assert.ok(grund.includes(text),c+') '+text);
  const l=W.leistungen(bib,[karte('L3.PLI.1',{completed_at:'2027-01-08T10:00:00Z'}),karte('L3.A2.AUS')]);
  assert.deepEqual(l.gruppen.map(g=>g.buchstabe||'–'),['a','b','c','d','e','f','g','–']);assert.equal(new Set(l.gruppen.flatMap(g=>g.karten.map(k=>k.code))).size,karten.length);assert.equal(l.zahlen.karten,karten.length);assert.equal(l.zahlen.da,2);assert.equal(l.zahlen.erledigt,1);assert.equal(l.fehlen,karten.length-2);
  assert.ok(['a','f'].every(b=>l.gruppen.find(g=>g.buchstabe===b).karten.some(k=>k.code==='L3.A2.AUS')));const g=l.zahlen.grad;assert.equal(g.o+g.v+g.s,karten.reduce((n,t)=>n+t.checkCodes.length,0));assert.equal(W.leistungen({phase:'LPH5'},[]),null);
});

test('Eine Quelle: die Texte sind neutral, und die Dateien nennen kein Projekt',()=>{
  for(const f of ['karten-werkzeuge.js','app/karten-platz.js','karten-verweis.js'])assert.doesNotMatch(lies(f),/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i,f);
  const texte=karten.flatMap(t=>W.karte(t.id).w.map(w=>w[1])).join('\n');assert.doesNotMatch(texte,/\b(du|dein|KI|Claude|Dot)\b/i);
});
