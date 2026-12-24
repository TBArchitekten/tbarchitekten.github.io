// Preise aus Vergaben im Datenpool (23.12.2026): Was die Firmen anbieten, steht der nächsten Kostenberechnung zur Verfügung.
// Erfundenes LV, erfundene Firmen. Geprüft wird ohne Netz: welcher Preis zählt (gewähltes Angebot, sonst Median), Nachlass,
// Kostenstand, was keine Kennwerte sind, dass keine Firma genannt wird, die Suche zusammen mit den Kostenberechnungen und
// dass die Seiten beim Laden sparsam sind.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const R=require('../kosten-rechnen.js'),P=require('../kosten-pool.js'),L=require('../lv-kern.js'),S=require('../vergabe-stand.js'),PS=require('../preisspiegel-kern.js'),V=require('../vergabe-preise.js');
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),K={L,S,PS};

const lv={titel:'Fenster und Außentüren',ve:'05',bereiche:[
  {id:'b1',oz:'01',titel:'Allgemeine Leistungen',positionen:[{id:'p1',oz:'0010',kurztext:'Baustelleneinrichtung',menge:'1',einheit:'psch',art:'pauschal',kg:'391'}]},
  {id:'b2',oz:'02',titel:'Fenster',positionen:[
    {id:'p2',oz:'0010',kurztext:'Fenster Holz-Aluminium einflügelig',langtext:'Rahmen aus Lärche, Parkett bauseits',menge:'16',einheit:'St',kg:'334',wahl:{g:1,n:0}},
    {id:'p3',oz:'0020',kurztext:'Fenster Holz-Aluminium einflügelig, Eiche',menge:'16',einheit:'St',kg:'334',wahl:{g:1,n:1}},
    {id:'p4',oz:'0030',kurztext:'Fensterbank Aluminium',menge:'48.5',einheit:'m',kg:'334'},
    {id:'p5',oz:'0040',kurztext:'Insektenschutz',menge:'10',einheit:'St',art:'bedarf',kg:'334'},
    {id:'p7',oz:'0050',kurztext:'Zulage Schallschutzverglasung',menge:'35',einheit:'m²',kg:'334'}]},
  {id:'b3',oz:'03',titel:'Stundenlohn',positionen:[{id:'p6',oz:'0010',kurztext:'Facharbeiter',menge:'16',einheit:'h',art:'bedarf'}]}]};
const angebot=(firma,preise,{datum='2027-02-10',nachlass=null}={})=>({datei:firma+'.x84',warnungen:[],gaeb:{phase:'X84',version:'3.3',datum,bieter:{name:firma,ort:'Musterstadt'},summe:null,
  summen:nachlass?{nachlassProzent:nachlass}:null,lv:{bereiche:lv.bereiche.map(b=>({oz:b.oz,titel:'',positionen:b.positionen.map(p=>({oz:p.oz,menge:p.menge,...(preise[p.id]?{ep:preise[p.id]}:{nichtAngeboten:true})})),bereiche:[]}))}}});
const ALFA=angebot('Alfa Fensterbau',{p1:'3000',p2:'1500',p3:'1700',p4:'90',p5:'180',p6:'66',p7:'68'}),
  BETA=angebot('Beta Schreinerei',{p1:'2800',p2:'1600',p3:'1650',p4:'100',p5:'190',p6:'68'},{datum:'2027-02-12',nachlass:'3'}),
  GAMMA=angebot('Gamma Metallbau',{p1:'3100',p2:'1900',p4:'85.555',p5:'0',p6:'70'},{datum:'2027-01-28'});
const zeile=(angebote,vergabe=null,mehr={})=>({id:'vergabe:v1',vergabe:'v1',titel:'Fenster und Außentüren',ve:'05',updated_at:'2027-04-02T10:00:00Z',project_number:'T-31',project_name:'Haus am Hang',state:{lv,angebote,vergabe},...mehr});
const von=(liste,id)=>liste.find(e=>e.position===id);

test('Ohne Wahl zählt der Median der Angebote, abzüglich eines Nachlasses; je Position ein Eintrag',()=>{
  const e=V.eintraege([zeile([ALFA,BETA,GAMMA])],R,P,K);
  assert.deepEqual(e.map(x=>x.position),['p2','p3','p4','p5'],'Pauschale, Stundenlohn und Zulage sind keine Kennwerte');
  for(const [kurztext,n] of [['Zulage für Sonderfarbe',0],['Als Zulage: Eckverbindung',0],['Mehrpreis Eiche',0],['Zuschlagstoffe Estrich',1],['Fenster, Zulage enthalten',1]]){const q=JSON.parse(JSON.stringify(lv));q.bereiche[1].positionen=[{...q.bereiche[1].positionen[0],kurztext}];assert.equal(V.eintraege([zeile([ALFA],null,{state:{lv:q,angebote:[ALFA],vergabe:null}})],R,P,K).length,n,kurztext)}
  const f=von(e,'p2');
  // Beta: 1.600 € abzüglich 3 % = 1.552 €; Median aus 1.500, 1.552 und 1.900.
  assert.equal(f.epCent,155200n);assert.equal(f.detail,'Median aus 3 Angeboten, 1.500,00 € bis 1.900,00 €');
  assert.equal(f.kostenstand,'2027-Q1');assert.equal(f.herkunft,'angebot');assert.equal(f.reifegrad,'vergabe');assert.equal(f.kg,'334');assert.equal(f.menge,'16');
  assert.equal(f.quelle,'VE 05 Fenster und Außentüren, Pos. 02.0010');assert.equal(f.nr,'T-31');assert.equal(f.element,'Fenster');
  // Gamma bietet die andere Ausführung nicht an: zwei Preise, ihr Mittel. Die nicht gewählte Ausführung ist trotzdem ein echter Preis.
  assert.equal(von(e,'p3').epCent,(170000n+160050n)/2n);assert.equal(von(e,'p3').detail,'Mittel aus 2 Angeboten, 1.600,50 € bis 1.700,00 €, nicht gewählte Ausführung');
  // Drei Nachkommastellen werden auf Cent gerundet; ein Nullpreis zählt nicht.
  assert.equal(von(e,'p4').detail,'Median aus 3 Angeboten, 85,56 € bis 97,00 €');
  assert.equal(von(e,'p5').detail,'Mittel aus 2 Angeboten, 180,00 € bis 184,30 €, Bedarfsposition');
});

test('Ist ein Angebot gewählt, zählt sein Preis; die anderen geben die Spanne',()=>{
  const e=V.eintraege([zeile([ALFA,BETA,GAMMA],{vorschlagDatei:'Beta Schreinerei.x84',vorschlagName:'Beta Schreinerei',termine:{}})],R,P,K),f=von(e,'p2');
  assert.equal(f.epCent,155200n);assert.equal(f.detail,'gewählt unter 3 Angeboten, 1.500,00 € bis 1.900,00 €, nach 3 % Nachlass');
  assert.equal(von(e,'p4').epCent,9700n);
  const g=V.eintraege([zeile([ALFA,GAMMA],{vorschlagDatei:'Gamma Metallbau.x84',termine:{}})],R,P,K);
  assert.equal(von(g,'p3').epCent,170000n,'bietet das gewählte Angebot eine Position nicht an, zählen die anderen');assert.equal(von(g,'p3').detail,'ein Angebot, nicht gewählte Ausführung');
  const allein=V.eintraege([zeile([ALFA],{vorschlagDatei:'Alfa Fensterbau.x84',termine:{}})],R,P,K);assert.equal(von(allein,'p2').detail,'gewähltes Angebot');
  // Ohne Datum in der Datei gilt die Angebotsfrist, sonst der Tag der letzten Änderung.
  const ohne={...ALFA,gaeb:{...ALFA.gaeb,datum:''}};
  assert.equal(von(V.eintraege([zeile([ohne],{termine:{angebotsfrist:'2027-07-01'}})],R,P,K),'p2').kostenstand,'2027-Q3');
  assert.equal(von(V.eintraege([zeile([ohne])],R,P,K),'p2').kostenstand,'2027-Q2');
});

test('Keine Firma verlässt die Vergabe',()=>{
  const e=V.eintraege([zeile([ALFA,BETA,GAMMA],{vorschlagDatei:'Beta Schreinerei.x84',vorschlagName:'Beta Schreinerei',termine:{}})],R,P,K);
  const g=P.gruppiere(P.suche(e,{text:'Fenster',alleKg:true}));
  const alles=JSON.stringify([e.map(x=>[x.titel,x.element,x.kommentar,x.quelle,x.fundstelle,x.detail,x.text,x.bez]),g.map(x=>P.uebernahme(x,R))],(_,v)=>typeof v==='bigint'?String(v):v);
  assert.doesNotMatch(alles,/alfa|beta|gamma|schreinerei|musterstadt/i);
  assert.equal(P.uebernahme(g.find(x=>x.epCent===155200n),R).fundstelle,'Vergabe T-31 Haus am Hang, VE 05 Fenster und Außentüren, Pos. 02.0010 · gewählt unter 3 Angeboten, 1.500,00 € bis 1.900,00 €, nach 3 % Nachlass');
});

test('Zusammen mit den Kostenberechnungen: gleiche Suche, der Preis des Marktes vorn, sein Stand gilt',()=>{
  const kb={id:'k1',project_number:'T-12',project_name:'Altes Haus',is_archived:true,state:{schema:R.SCHEMA,ustProzent:'19',kostenstand:'2024-Q2',indizes:[],katalog:[{kg:'334',titel:'G334'}],elemente:[],gruppen:{},bezug:{},regionalfaktor:{wert:''},zuschlag:{wert:''},archiv:{},
    positionen:[['a','Fenster Holz-Aluminium einflügelig','1552'],['b','Fenster Holz einflügelig','1100']].map(([id,titel,wert])=>({id,kg:'334',titel,modus:'menge',menge:'4',einheit:'St',mengenquelle:{art:'manuell'},kennwert:{art:'annahme',wert,kostenstand:'',fundstelle:''}}))}};
  const e=[...P.eintraege([kb],R),...V.eintraege([zeile([ALFA,BETA,GAMMA])],R,P,K)];
  const g=P.gruppiere(P.suche(e,{text:'Fenster Holz-Aluminium einflügelig',kg:'334',einheit:'St'})),st=P.statistik(g,{schema:R.SCHEMA,kostenstand:'2027-Q1',indizes:[]},R);
  assert.equal(g[0].epCent,155200n);assert.equal(g[0].vergaben,1);assert.equal(g[0].kostenberechnungen,1);assert.equal(g[0].kopie,false,'ein Angebot ist keine Abschrift');
  assert.equal(g[0].ursprung.vergabe,'v1');assert.equal(g[0].ursprung.kostenstand,'2027-Q1','nicht der ältere Stand der Kostenberechnung');
  assert.equal(st.kostenberechnungen,1);assert.equal(st.vergaben,1);assert.equal(st.projekte,2);assert.equal(P.quellenText(st),'1 Kostenberechnung und 1 Vergabe');
  assert.equal(P.quellenText({kostenberechnungen:3}),'3 Kostenberechnungen');assert.equal(P.quellenText({vergaben:2}),'2 Vergaben');
  assert.ok(P.suche(e,{text:'Fenster',kg:'334',nurAngebote:true}).every(t=>t.e.vergabe),'«nur Angebote» zeigt die Preise der Vergaben');
  // Der Langtext zählt nicht zur Suche: Er nennt zu vieles.
  assert.equal(P.suche(e,{text:'Parkett',alleKg:true}).length,0);
  // Das eigene Projekt ist kein Vergleich.
  assert.deepEqual(P.andereProjekte([zeile([ALFA])],{id:'x',project_number:'T-31'}),[]);
});

test('Ohne Angebote gibt es nichts und wird nichts nachgeladen; ein Fehler hält die Kostenberechnungen nicht auf',async()=>{
  assert.deepEqual(V.eintraege([zeile([]),{id:'x',state:null},null],R,P,K),[]);
  const spur=[],sb=antwort=>({from(t){const q={select(s){spur.push([t,s]);return q},eq(){return q},not(...a){spur.push(a);return q},order(){return q},limit(){return Promise.resolve(antwort)}};return q}});
  const leer=await V.pool(sb({data:[],error:null}),R,P,{project_number:'T-1'});
  assert.deepEqual(leer,{eintraege:[],vergaben:0,fehler:''});assert.deepEqual(spur[1],['state->angebote->0','is',null],'nur Vergaben mit Angeboten');
});

test('Die drei Seiten laden den Kern nach dem Datenpool; die Rechenkerne kommen erst bei Bedarf',()=>{
  for(const f of ['kostenberechnung.html','projektdokumente.html','produktbibliothek.html']){
    const h=read(f);assert.ok(h.indexOf('kosten-pool.js?v=office5')>0&&h.indexOf('kosten-pool.js?v=office5')<h.indexOf('vergabe-preise.js?v=2'),f);
    assert.doesNotMatch(h,/lv-kern\.js/,f+': die LV-Kerne lädt vergabe-preise.js selbst');
  }
  // Nachgeladen wird dieselbe Fassung wie im LV-Werkzeug.
  const lvSeite=read('lv.html');for(const [,src] of V.KERNE)assert.ok(lvSeite.includes(src),src);
});
