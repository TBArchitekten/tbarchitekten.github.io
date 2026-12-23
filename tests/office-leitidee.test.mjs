// Leitidee und Notizbuch (22.12.2026): Sätze, Prüfungen und Anlässe rechnet leitidee-kern.js; die Seite, der Streifen in
// Listen und Kostenberechnung, das Panorama, der Assistent und die Wissenspflege kennen sie. Nichts davon urteilt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {projektStand} from '../supabase/functions/_office/werkzeug-lesen.mjs';
import {abgabeVon,kostenSumme} from '../supabase/functions/_office/projekt-check.mjs';
const require=createRequire(import.meta.url),read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const L=require('../leitidee-kern.js'),C=require('../projekt-check-kern.js'),R=require('../kosten-rechnen.js');
const idee={satz:' Zur Straße verschlossen,\n zum See ganz offen. ',saetze:[{id:'s1',text:'Von der Haustür sieht man bis zum Wasser.',wo:'Grundriss EG'},{id:'s2',text:'Die Straßenseite hat eine einzige Öffnung.'},{id:'s3',text:'  '}]};

test('Sätze: leere fallen weg, Kennungen bleiben eindeutig, höchstens sieben',()=>{
  assert.deepEqual(L.saetze(idee.saetze).map(x=>x.id),['s1','s2']);assert.deepEqual(L.saetze([{text:'a'},{id:'s1',text:'b'},{id:'s1',text:'c'},{id:'x',text:'d'}]).map(x=>x.id).length,4);
  const ids=L.saetze([{text:'a'},{id:'s1',text:'b'},{id:'s1',text:'c'},{id:'x',text:'d'}]).map(x=>x.id);assert.equal(new Set(ids).size,4);assert.ok(ids.includes('s1'));assert.equal(L.saetze(Array.from({length:12},(_,i)=>({text:'Satz '+i}))).length,L.MAX);assert.deepEqual(L.saetze(null),[]);
  assert.deepEqual(L.fragen({satz:'Nur ein Satz.',saetze:[]}),[{id:'satz',text:'Nur ein Satz.'}],'ohne Sätze fragt das Blatt nach dem Leitsatz');assert.ok(!L.vorhanden({satz:' ',saetze:[{text:''}]}));
});
test('Prüfung: jeder Satz braucht eine Antwort, der Wortlaut bleibt, eine Notiz nur, wenn etwas anders ist',()=>{
  assert.deepEqual(L.antwortZeile(idee,{s1:{ist:'ja',notiz:'egal'}}).fehlt,['s2']);
  const r=L.antwortZeile(idee,{s1:{ist:'ja',notiz:'egal'},s2:{ist:'nein',notiz:' Das Küchenfenster  kam dazu. '}});assert.deepEqual(r.fehlt,[]);assert.deepEqual(r.antworten,[{satz:'s1',text:'Von der Haustür sieht man bis zum Wasser.',ist:'ja'},{satz:'s2',text:'Die Straßenseite hat eine einzige Öffnung.',ist:'nein',notiz:'Das Küchenfenster kam dazu.'}]);
  assert.equal(L.zusammen(r.antworten),'1 da, 1 nicht mehr da');assert.deepEqual(L.antwortZeile(idee,{s1:{ist:'super'}}).fehlt,['s1','s2'],'nur die drei Antworten');
  const p=[{created_at:'2027-03-04T10:00:00Z',anlass:'Schlusspräsentation am 04.03.2027',antworten:r.antworten},{created_at:'2027-02-08T10:00:00Z',anlass:'Sparrunde',antworten:[{satz:'s2',ist:'ja'}]}];
  assert.deepEqual(L.verlauf(p,'s2').map(x=>x.ist),['ja','nein'],'die älteste zuerst');assert.equal(L.punktText(L.verlauf(p,'s2')[0]),'Sparrunde am 08.02.2027: da');assert.equal(L.punktText(L.verlauf(p,'s2')[1]),'Schlusspräsentation am 04.03.2027: nicht mehr da. Das Küchenfenster kam dazu.');
  assert.match(L.text(idee,p),/^Leitidee: Zur Straße verschlossen, zum See ganz offen\.\n1\. Von der Haustür.*\(zu sehen: Grundriss EG\)\n2\. .*\nZuletzt geprüft: Schlusspräsentation am 04\.03\.2027: 1 da, 1 nicht mehr da\.$/);
});
test('Anlässe: die nächsten Abgaben des Terminplans, dann Entscheidung, Sparrunde, Zwischendurch; ein Entwurf zählt nicht',()=>{
  const plan=(o={})=>({id:'p',state:{project:o,tasks:[{id:'m03',type:'milestone',name:'M03 · Zwischenpräsentation beim Auftraggeber',start:'2027-02-08'},{id:'m06',type:'milestone',name:'M06 · Schlusspräsentation und Übergabe der Planunterlagen',start:'2027-03-04'},{id:'m05',type:'milestone',name:'M05 · Planstand Vorentwurf geschlossen',start:'2027-02-23'},{id:'t1',type:'task',name:'Präsentation zusammenstellen',start:'2027-03-01'}]}});
  const a=L.anlaesse([plan()],'2027-02-20',{abgabe:C.ABGABE,ohneCode:C.ohneCode});assert.deepEqual(a.map(x=>x.text),['Schlusspräsentation und Übergabe der Planunterlagen am 04.03.2027','Zwischenpräsentation beim Auftraggeber am 08.02.2027','Entscheidung des Auftraggebers','Sparrunde','Zwischendurch']);assert.deepEqual(a[0].bezug,{terminplan:'p',vorgang:'m06'});
  assert.equal(L.anlaesse([plan({entwurf:true})],'2027-02-20',{abgabe:C.ABGABE}).length,3);
});
test('Notizbuch: Einträge geputzt, gefiltert, das Neue zuerst',()=>{
  assert.deepEqual(L.eintrag({art:'unfug',titel:' A  B ',text:' x ',url:'javascript:alert(1)',satz_ids:['s1','s1','zz']}),{art:'notiz',titel:'A B',text:'x',quelle:null,url:null,satz_ids:['s1']});assert.equal(L.eintrag({art:'referenz',url:'https://example.org/a b'}).url,null);assert.ok(L.leer(L.eintrag({art:'notiz'})));
  const e=[{id:1,art:'bild',satz_ids:['s1'],sort_order:1},{id:2,art:'theorie',satz_ids:[],sort_order:3},{id:3,art:'bild',satz_ids:['s2'],sort_order:2,archiviert:true},{id:4,art:'bild',satz_ids:['s2'],sort_order:2}];
  assert.deepEqual(L.ordnen(L.filtern(e)).map(x=>x.id),[2,4,1]);assert.deepEqual(L.filtern(e,{art:'bild',satz:'s2'}).map(x=>x.id),[4]);assert.equal(L.zaehlen(e).bild,2);
});
test('Der Assistent liest Leitsatz, Sätze, die letzte Prüfung und das Notizbuch; die Wissenspflege lässt den Ordner in Ruhe',async()=>{
  const db={office_projekt_angaben:[],office_projekt_fragen:[],office_leitideen:[{satz:'Ein Hof in der Mitte.',saetze:[{id:'s1',text:'Jeder Raum hat am Hof teil.',wo:'Grundriss EG'}]}],office_leitidee_pruefungen:[{anlass:'Sparrunde',created_at:'2027-02-08T10:00:00Z',antworten:[{satz:'s1',text:'Jeder Raum hat am Hof teil.',ist:'schwaecher',notiz:'Das Büro nicht mehr.'}]}],office_leitidee_eintraege:[{art:'theorie',titel:'Der Hof ist ein Zimmer ohne Decke.',text:'',quelle:'Eigene Notiz'}]};
  const sb={from:t=>{const b={};for(const k of ['select','eq','order','limit'])b[k]=()=>b;b.then=(ja,nein)=>Promise.resolve({data:db[t]||[],error:null}).then(ja,nein);return b}};
  const l=(await projektStand(sb,'p')).leitidee;assert.equal(l.satz,'Ein Hof in der Mitte.');assert.deepEqual(l.saetze,['Jeder Raum hat am Hof teil. (zu sehen: Grundriss EG)']);assert.match(l.zuletzt_geprueft.antworten[0],/ist schwächer geworden · Das Büro nicht mehr\./);assert.equal(l.notizbuch[0].titel,'Der Hof ist ein Zimmer ohne Decke.');
  assert.match(read('supabase/functions/_office/wissen-pflege.mjs'),/d\.ordner === 'Leitidee'/);assert.equal(L.ORDNER,'Leitidee');
});
test('Kosten gegen Vorgabe: gleicher Umfang, gleiche Basis; eine halbe Kostenberechnung sagt nichts',()=>{
  const kat=['200','300','331','400','411','500','700','800'].map(kg=>({kg,titel:'KG '+kg})),pos=(kg,b,i)=>({id:'p'+i,kg,titel:'x',modus:'betrag',betrag:b===null?'':String(b),kennwert:{art:'angebot',fundstelle:'Angebot A'}});
  const st=l=>({schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:kat,elemente:[],gruppen:{},positionen:l.map(([k,b],i)=>pos(k,b,i))});
  const voll=st([['200',50000],['331',900000],['411',300000],['500',80000],['700',250000],['800',20000]]),c=R.berechne(voll);assert.equal(Number(c.gesamt.bekanntCent)/100,1600000);assert.ok(c.gesamt.vollstaendig);
  assert.equal(kostenSumme(voll,'300_400',R).summe,1200000);assert.equal(kostenSumme(voll,'200_700',R).summe,1580000);assert.equal(kostenSumme(voll,'gesamt',R).summe,1600000);
  assert.equal(kostenSumme(st([['331',900000],['411',null],['500',null],['700',null]]),'300_400',R),null);
  const f=(v,leitidee)=>C.pruefe({heute:'2027-02-01',plaene:[],karten:[],listen:{},angaben:{kostenvorgabe:{wert:v}},kosten:{id:'k',basis:'netto',...kostenSumme(voll,v.umfang,R)},leitidee})[0];
  const x=f({betrag:1200000,basis:'brutto',umfang:'300_400'},idee);assert.equal(x.titel,'Die Kosten liegen 19 % über der Vorgabe');assert.match(x.text,/Vorgabe 1\.200\.000 € brutto \(nur Bauwerk, KG 300 und 400\), nach der Kostenberechnung 1\.428\.000 € brutto/);assert.match(x.warum,/Vor dem Sparen: «Zur Straße verschlossen/);assert.equal(f({betrag:1200000,basis:'netto',umfang:'300_400'}),undefined,'in der Vorgabe: nichts sagen');
  assert.ok(C.REGEL_SERVER.test(x.schluessel)&&!C.REGEL.test(x.schluessel),'der Browser zeigt, was der Server gespeichert hat');
});
test('Kosten seit der Abgabe: ab fünf Prozent und 10.000 €, mit Datum und Empfänger; der Klick öffnet den Vergleich (23.12.2026)',async()=>{
  const g=(summe,heute)=>C.pruefe({heute:'2027-02-01',plaene:[],karten:[],listen:{},angaben:{},abgabe:{id:'v1',kosten:'k1',am:'2027-01-12',an:'Bauherrschaft',summe,heute}}).find(x=>/^kosten:abgabe:/.test(x.schluessel));
  const x=g(1000000,1120000);assert.equal(x.schluessel,'kosten:abgabe:v1:10');assert.equal(x.titel,'Seit der Abgabe sind die Kosten um 12 % gestiegen');assert.match(x.text,/^Am 12\.01\.2027 gingen 1\.000\.000 € netto an Bauherrschaft, heute sind es 1\.120\.000 €\./);
  assert.deepEqual(x.bezug,{kosten:'k1',seit:'v1'});assert.deepEqual(x.antworten.map(a=>a[0]),['kosten','gesagt']);assert.ok(C.REGEL_SERVER.test(x.schluessel)&&!C.REGEL.test(x.schluessel),'der Browser zeigt, was der Server gespeichert hat');
  for(const [a,b] of [[1000000,1050000],[1000000,900000],[100000,109000],[0,50000]])assert.equal(g(a,b),undefined,a+' → '+b);
  assert.notEqual(g(1000000,1200000).schluessel,x.schluessel,'steigen sie weiter, ist es eine neue Frage');assert.equal(g(1000000,1115000).schluessel,x.schluessel,'dieselbe Frage kommt nicht wegen jeder kleinen Änderung wieder');
  assert.match(read('app/braucht-sie.js'),/ctx\.oeffneKosten\?\.\(x\.bezug\?\.kosten\|\|null,x\.bezug\?\.seit\|\|''\)/);assert.match(read('app/work.js'),/#tab=vergleich&seit='\+z/);
  // Der Server: der zuletzt abgegebene Stand einer Kostenberechnung, die noch gilt; ohne Abgabe nichts.
  const st=b=>({schema:R.SCHEMA,ustProzent:'19',kostenstand:'2026-Q4',indizes:[],regionalfaktor:{wert:''},zuschlag:{wert:''},katalog:[{kg:'300',titel:'Bauwerk'},{kg:'331',titel:'Wände'}],elemente:[],gruppen:{},positionen:[{id:'p1',kg:'331',titel:'x',modus:'betrag',betrag:String(b),kennwert:{art:'angebot',fundstelle:'A'}}]});
  const sb=(inst,vers)=>({from:t=>{const f=[];let ord=[];const q={select:()=>q,eq:(k,v)=>{f.push(r=>r[k]===v);return q},in:(k,v)=>{f.push(r=>v.includes(r[k]));return q},not:(k,o,v)=>{f.push(r=>(r[k]??null)!==v);return q},order:(k,o)=>{ord.push([k,o.ascending?1:-1]);return q},limit:()=>q,
    then:(ja,nein)=>Promise.resolve({data:(t==='office_kosten_instances'?inst:vers).filter(r=>f.every(x=>x(r))).sort((a,b)=>{for(const [k,s] of ord){const n=String(a[k]).localeCompare(String(b[k]))*s;if(n)return n}return 0}),error:null}).then(ja,nein)};return q}});
  const inst=[{id:'k1',project_id:'p',is_archived:false,updated_at:'2027-01-30',state:st(560000)},{id:'k0',project_id:'p',is_archived:true,updated_at:'2027-01-31',state:st(1)}];
  const v=(id,am,b,k='k1')=>({id,instance_id:k,abgegeben_am:am,abgegeben_an:'Bauherrschaft',created_at:'2027-01-0'+id.slice(1),state:st(b)});
  assert.deepEqual(await abgabeVon({id:'p'},{sb:sb(inst,[v('v1','2026-12-01',400000),v('v2','2027-01-12',500000),v('v3',null,1),v('v4','2027-01-31',2,'k0')]),R}),{id:'v2',kosten:'k1',am:'2027-01-12',an:'Bauherrschaft',summe:500000,heute:560000});
  assert.equal(await abgabeVon({id:'p'},{sb:sb(inst,[v('v3',null,1)]),R}),null);assert.equal(await abgabeVon({id:'p'},{sb:sb([],[]),R}),null);assert.equal(await abgabeVon({id:'p'},{sb:sb(inst,[])}),null);
});
test('Einbindung: Reiter nach dem Panorama, Leitsatz unter dem Projektnamen, Streifen in Listen und Kostenberechnung, erlaubt im Werkzeugrahmen',()=>{
  assert.match(read('app/shell.js'),/Panorama<\/button>\s*<button data-work-view="leitidee" hidden>Leitidee<\/button>/);assert.match(read('app/work.js'),/leitidee:\{page:'\.\.\/leitidee\.html',name:'Leitidee',single:true/);assert.match(read('app/work.js'),/class="cockpit-leitidee" data-work-go="leitidee"/);assert.match(read('app/work-lens.js'),/leitidee:svg\(/);assert.match(read('app/office-werkzeug.js'),/'leitidee\.html'/);
  for(const p of ['projektdokumente','kostenberechnung']){const h=read(p+'.html');assert.ok(h.indexOf('leitidee-kern.js')<h.indexOf('leitidee-streifen.js')&&h.indexOf('leitidee-streifen.js')<h.indexOf(p+'.js'),p);assert.match(h,/leitidee-streifen\.css/);assert.ok(!/leitidee\.css/.test(h),'die Druckregeln der Seite bleiben dort')}
  assert.ok(!/@page/.test(read('leitidee-streifen.css')));for(const f of ['leitidee.css','leitidee-streifen.css'])assert.ok(!/#[0-9a-f]{3,8}\b/i.test(read(f)),f+': Farben nur aus den Tokens');
  for(const f of ['leitidee.js','leitidee-streifen.js','leitidee-kern.js','leitidee.html'])assert.ok(!/bernried|höhenweg|reichenau|nagy|schönmeyer/i.test(read(f)),f);
});
