// Belagsplan (29.12.2026): Aus den Körpern des Modells wird je Geschoss ein Grundriss, die Muster der Entscheidungsliste färben ihn, gezeichnet wird im Maßstab.
// Erfundenes Haus (fixtures/ifc-haus.mjs), erfundene Muster (fixtures/modell-verbund.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {haus,koerper} from './fixtures/ifc-haus.mjs';
import {BELAEGE,BODENPRODUKTE,PRODUKTE} from './fixtures/modell-verbund.mjs';
const require=createRequire(import.meta.url),IFC=require('../ifc-lesen.js'),K=require('../modell-kern.js'),G=require('../modell-gestalt.js'),P=require('../modell-plan.js'),B=require('../modell-belaege.js'),BP=require('../belagsplan.js'),M=require('../mustermappe-kern.js');
function plan({dreh=0,dazu=null}={}){
  const h=haus({}),m=IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc)));dazu?.(m,h);
  if(dreh){const w=dreh*Math.PI/180,c=Math.cos(w),s=Math.sin(w);for(const [id,d] of h.netze){const e=new Float32Array(d);for(let i=0;i<d.length;i+=3){e[i]=d[i]*c-d[i+1]*s+20;e[i+1]=d[i]*s+d[i+1]*c+7}h.netze.set(id,e)}}
  const c=K.umfeld(m,h.netze);return P.grundrisse(c,{kanten:G.kanten,raeume:K.raumbuch(c),kurz:K.kurz}).map(g=>({...g,stand:'2026-12-20'}));
}
const paare=z=>{const l=[];for(let i=0;i<z.length;i+=2)l.push([z[i]/1000,z[i+1]/1000]);return l},qm=zuege=>Math.abs(zuege.reduce((n,z)=>n+Math.abs(P.flaeche(paare(z))),0));
const MUSTER=B.belaege(BELAEGE,[...PRODUKTE,...BODENPRODUKTE]),FARBE={b1:'#c39a63',b2:'#d8d2c4',b3:'#43464b',b4:'#6f7f94'},inhalt=(l,name,strategie,mehr={})=>BP.inhalt(l,{name,strategie,muster:MUSTER,farbe:m=>FARBE[m.id],...mehr});

test('Der Grundriss je Geschoss: Räume mit ihrer Fläche, Wände mit ihren Öffnungen, Fenster und Türen als Rechteck; wenige Kilobyte',()=>{
  const [eg,og,...rest]=plan();assert.deepEqual([eg.name,eg.hoehe,og.name,og.hoehe,rest.length],['Erdgeschoss',0,'1. Obergeschoss',3,0]);assert.deepEqual(eg.daten.mass,[10000,8000]);
  assert.deepEqual(eg.daten.r.map(r=>[r.nr,r.n,r.q,r.h,r.l||0,r.p.length,Math.abs(qm(r.p)-r.q)<.01]),[['0.01','Wohnen',33.12,2.63,1,1,true],['0.02','Küche',15.05,2.63,1,1,true],['0.03','Flur',16.31,2.63,0,1,true]]);assert.equal(new Set(eg.daten.r.map(r=>r.k)).size,3);
  assert.equal(eg.daten.w.length,6,'vier Außenwände, zwei innen');assert.deepEqual(eg.daten.w.map(w=>w.length).sort(),[1,1,2,2,3,3],'jede Öffnung trennt die Wand');assert.equal(Math.round(qm(eg.daten.w.flat())*100)/100,Math.round((10*8-9.2*7.2-.4*(2.4+1.6+1.6+1.01+1.4)+.175*(7.2-.885)+4.425*.115)*100)/100);
  assert.equal(eg.daten.f.length,4);assert.equal(eg.daten.t.length,2);for(const q of [...eg.daten.f,...eg.daten.t])assert.equal(q.length,8);const breit=eg.daten.f.map(q=>Math.round(Math.hypot(q[2]-q[0],q[3]-q[1]))).sort((a,b)=>a-b);assert.deepEqual(breit,[1400,1600,1600,2400]);assert.ok(JSON.stringify(eg.daten).length<1500);
});

test('Ein Haus, das schräg im Koordinatensystem steht, liegt gerade auf dem Blatt; Stufen und eine Stütze im Raum kommen mit',()=>{
  const [eg]=plan({dreh:23.4});assert.ok(Math.abs(eg.daten.dreh-23.4)<.01,String(eg.daten.dreh));assert.ok(Math.abs(eg.daten.mass[0]-10000)<3&&Math.abs(eg.daten.mass[1]-8000)<3,String(eg.daten.mass));
  for(const z of eg.daten.r.flatMap(r=>r.p))for(let i=0;i<z.length;i+=2){const j=(i+2)%z.length,dx=Math.abs(z[j]-z[i]),dy=Math.abs(z[j+1]-z[i+1]);assert.ok(Math.min(dx,dy)<=2,'jede Kante waagerecht oder senkrecht')}
  const teil=(m,h,id,art,box)=>{m.teile.push({...m.teile[0],id,guid:'t'+id,kennung:'t'+id,art,name:art,geschoss:m.geschosse[0].id,in:null,von:null});h.netze.set(id,koerper(box))},mit=plan({dazu:(m,h)=>{for(let i=0;i<5;i++)teil(m,h,90000+i,'Treppenlauf',[1,1+i*.28,i*.18,2,1.28+i*.28,(i+1)*.18]);teil(m,h,90010,'Stütze',[3,3,0,3.3,3.3,2.6])}})[0].daten;
  assert.equal(mit.w.length,7);assert.ok(mit.s.length>=5*4&&mit.s.length%4===0,'Stufen als Strecken');assert.ok(mit.s.every((v,i)=>i%2?v>=990&&v<=2420:v>=990&&v<=2010));assert.deepEqual(plan()[0].daten.s,[]);
  // Eine Klinke zieht das Rechteck einer Tür nicht schief; in einer schrägen Wand liegt es wie die Wand.
  const tuer=[[0,0],[1,0],[1,.05],[0,.05],[.95,.12],[.93,.12]],q=P.rechteck(tuer,[0]);assert.ok(q.every(([x,y],i)=>{const [a,b]=q[(i+1)%4];return Math.abs(x-a)<1e-9||Math.abs(y-b)<1e-9}));const w=30*Math.PI/180,um=l=>l.map(([x,y])=>[x*Math.cos(w)-y*Math.sin(w),x*Math.sin(w)+y*Math.cos(w)]),r=P.rechteck(um(tuer),[0,30]);assert.ok(Math.abs(Math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0])*180/Math.PI-30)<.001);
});

test('Was der Plan zeigt: je Strategie Farbe und Code der Räume, Legende mit den Flächen dieses Geschosses, und was noch offen ist',()=>{
  const l=plan(),a=inhalt(l,'Erdgeschoss','A');assert.deepEqual(a.raeume.map(r=>[r.n,r.code,r.farbe,r.q]),[['Wohnen','B1','#c39a63',33.1],['Küche','B2','#43464b',15.1],['Flur','B2','#43464b',16.3]]);assert.deepEqual(a.legende.map(x=>[x.id,x.code,x.name,x.q]),[['b1','B1','Diele Eiche',33.1],['b3','B2','Feinsteinzeug',31.4]]);assert.deepEqual([a.ohne,a.andere,a.anders],[[],[],[{code:'B2',plan:31.4,liste:28}]]);
  const b=inhalt(l,'1. Obergeschoss','B');assert.deepEqual([b.ohne,b.legende.map(x=>x.code)],[[{n:'Kind',q:31.9}],['B3']]);
  // Eine Mappe mit nur einem Teil der Muster färbt nur diese Räume und sagt, wo etwas anderes liegt.
  const teil=inhalt(l,'Erdgeschoss','A',{dabei:new Set(['b3'])});assert.deepEqual(teil.raeume.map(r=>r.code||''),['','B2','B2']);assert.deepEqual(teil.andere,[{n:'Wohnen',q:33.1,code:'B1'}]);assert.equal(inhalt(l,'Dachgeschoss','A'),null);
});

test('Im Maßstab gezeichnet: der größte übliche, der passt; die Schrift steht im Raum, auch wenn er um die Ecke geht, und fehlt, wo kein Platz ist',()=>{
  assert.deepEqual([[10000,8000],[24000,18000],[60000,30000],[110000,60000]].map(m=>BP.massstaebe(m,284,252)[0]),[50,100,250,500]);assert.deepEqual(BP.massstaebe([10000,8000],284,252).slice(0,4),[50,75,100,125]);
  const l=plan(),a=inhalt(l,'Erdgeschoss','A'),z=BP.svg(a),x=/class="bp-wand"[^>]* d="([^"]+)"/.exec(z.svg)[1].match(/-?[\d.]+/g).map(Number),X=x.filter((_,i)=>i%2===0);assert.equal(z.massstab,50);assert.ok(Math.abs(Math.max(...X)-Math.min(...X)-200)<.02,'10 m sind bei 1:50 zwanzig Zentimeter');assert.equal(BP.svg(a),z,'dieselbe Zeichnung nur einmal');
  assert.equal((z.svg.match(/class="bp-raum"/g)||[]).length,3);assert.equal((z.svg.match(/bp-hell/g)||[]).length,2,'helle Schrift auf dunklem Belag');assert.match(z.svg,/<tspan[^>]*>B1 · 33,1 m²<\/tspan>/);assert.doesNotMatch(BP.svg(a,{flaechen:false}).svg,/m²/);assert.equal(BP.svg(a,{massstab:100}).massstab,100);assert.equal(BP.svg(a,{massstab:20}).massstab,50,'was nicht passt, gilt nicht');
  // Gedreht passt ein tiefes Haus größer auf das Blatt; die linke untere Ecke liegt dann rechts unten.
  const tief={...a,mass:[52000,66000]};assert.deepEqual([BP.svg(tief).massstab,BP.svg(tief,{gedreht:true}).massstab],[500,250]);const g=BP.svg({...a,raeume:[{p:[[0,0,1000,0,1000,500,0,500]],n:'',q:0}]},{gedreht:true}).svg,[,d]=/class="bp-raum" d="([^"]+)"/.exec(g),zahl=d.match(/[\d.]+/g).map(Number);assert.deepEqual([Math.max(...zahl.filter((_,i)=>!(i%2)))-Math.min(...zahl.filter((_,i)=>!(i%2))),Math.max(...zahl.filter((_,i)=>i%2))-Math.min(...zahl.filter((_,i)=>i%2))],[10,20]);assert.equal(Math.max(...zahl.filter((_,i)=>!(i%2))),(284-160)/2+160);
  // Ein Raum um die Ecke: Seine Mitte liegt draußen.
  const ecke=[0,0,8000,0,8000,1500,1500,1500,1500,8000,0,8000],o=BP.stelle([ecke],1200,400),drin=o.x<1500||o.y<1500;assert.ok(o.passt>=1&&drin&&o.x>0&&o.y>0,JSON.stringify(o));
  const lang={...a,raeume:[{p:[[0,0,1000,0,1000,1200,0,1200]],n:'Büro Leitung Nord',q:1.2,code:'B2',farbe:'#ffffff'}]};assert.deepEqual([...BP.svg(lang,{massstab:50}).svg.matchAll(/<tspan[^>]*>([^<]+)<\/tspan>/g)].map(x=>x[1]),['Büro','Leitung Nord','B2 · 1,2 m²'],'ein langer Name bricht um');
  const klein={...a,raeume:[{p:[[0,0,700,0,700,700,0,700]],n:'Abstellraum',q:.5,code:'B2',farbe:'#ffffff'},{p:[[0,0,150,0,150,150,0,150]],n:'Schacht',q:.1,code:'B2',farbe:'#ffffff'}]},t=BP.svg(klein,{massstab:50}).svg;assert.match(t,/>B2</,'im kleinen Raum nur der Code');assert.doesNotMatch(t,/Abstellraum|Schacht/);assert.equal((t.match(/<text class="bp-text/g)||[]).length,1);
});

test('Die Seite der Mustermappe: Kopf mit Maßstab und Stand, Legende mit Produkt; ohne Grundriss ein Hinweis nur beim Bearbeiten; ein Stand bleibt klein genug',()=>{
  const l=plan(),zeilen=BELAEGE.map(z=>({...z,daten:{...z.daten,optionen:z.daten.optionen.map(o=>({...o,muster_produkt:{name:'Muster <'+z.nr+'>',hersteller:'Werk',serie:'S'}}))}})),v={daten:{form:'mustermappe',titel:'Mustermappe Bodenbeläge',punkte:BELAEGE.map(z=>z.id),strategie_a:'Eiche',seiten:[{id:'p1',typ:'plan',geschoss:'Erdgeschoss',strategie:'A'},{id:'p2',typ:'plan',geschoss:'Keller'}]}};
  const inh=M.mappeInhalt(v,zeilen,{projekt:{number:'2701',name:'Haus am Hang'},stand:'2026-12-28',plan:s=>inhalt(l,s.geschoss,s.strategie||'')});assert.deepEqual(Object.keys(inh.plaene),['p1']);assert.equal(M.seiteName(inh.seiten[0]),'Erdgeschoss · Strategie A · Belagsplan');
  const h=M.seiteHtml(inh.seiten[0],inh);assert.match(h,/<h2 class="mm-t-titel">Erdgeschoss<\/h2><p>Strategie A · Eiche<\/p>/);assert.match(h,/M 1:50 · Modell vom 20\.12\.2026/);assert.match(h,/<b>B1<\/b> Diele Eiche<\/p><p class="mm-t-klein">Muster &lt;21&gt;<\/p>/);assert.match(h,/33,1 m²/);
  assert.doesNotMatch(M.seiteHtml(inh.seiten[1],inh),/Kein Grundriss/);assert.match(M.seiteHtml(inh.seiten[1],inh,{modus:'bearbeiten'}),/Kein Grundriss «Keller» im Projekt/);
  // Kleiner gezogen rechnet die Zeichnung für den neuen Rahmen.
  const eng={...inh.seiten[0],layout:M.layoutSetzen(null,'plan','plan',{c:1,r:1,w:5,h:5})};assert.deepEqual(M.planRahmen(eng),{breite:156,hoehe:156});assert.match(M.seiteHtml(eng,inh),/M 1:100/);
  // Ein sehr großer Plan verliert erst die Stufen, dann Fenster und Türen, nie Wände und Räume.
  const dick=JSON.parse(JSON.stringify(inh));dick.plaene.p1.s=Array.from({length:40000},(_,i)=>i);const d=M.leichter(dick,60000);assert.deepEqual([d.plaene.p1.s.length,d.plaene.p1.f.length,d.plaene.p1.w.length],[0,4,6]);assert.equal(M.leichter(inh).plaene.p1.f.length,4);
});
