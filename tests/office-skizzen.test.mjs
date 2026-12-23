// Das Skizzenbuch, was sich ohne Browser prüfen lässt (23.12.2026): Punkte packen, Schritte in jeder Reihenfolge, Rückgängig, Radieren,
// Formen erkennen, Maßstab, Schablonen; dazu, dass jede Seite dieselben Fassungen lädt. Der Rest: tests/browser/office-skizzen.chromium.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const K=require('../skizzen-kern.js'),S=require('../skizzen-schablonen.js');
const nah=(a,b,d=.02)=>assert.ok(Math.abs(a-b)<=d,a+' statt '+b);
const zug=(f,n=60)=>Array.from({length:n+1},(_,i)=>{const [x,y,d=.5,s=0]=f(i/n);return [x,y,d,s]});
const strich=(i,l,x={})=>['+',{i,a:'s',b:'b0',w:'feder',c:'#1b1c1e',g:.7,p:K.packe(l),...x}];
const bild=d=>JSON.stringify({dinge:K.reihe(d).map(({_z,_l,...x})=>x),blaetter:d.blaetter.map(({nr,...b})=>b),seite:d.seite});

test('Ein Strich wird klein gespeichert und kommt gleich zurück, mit Druck und Neigung',()=>{
  const l=zug(t=>[40*Math.cos(t*7),30*Math.sin(t*5),.2+.6*t,t*.8],300),p=K.packe(l,6),z=K.entpacke(p);assert.equal(z.length,l.length);assert.ok(p.length<l.length*6.5,p.length+' Zeichen');
  for(let i=0;i<l.length;i++){nah(z[i][0],l[i][0]);nah(z[i][1],l[i][1]);nah(z[i][2],l[i][2],.003);nah(z[i][3],l[i][3],.009)}
  assert.deepEqual(K.entpacke(K.packe([[1.5,-2.25]])),[[1.5,-2.25,128/255,0]]);assert.throws(()=>K.entpacke('??'),/nicht lesbar/);assert.throws(()=>K.entpacke('AQYC'),/nicht lesbar/);
});

test('Schritte ergeben dasselbe Blatt, gleich in welcher Reihenfolge sie ankommen',()=>{
  const l=zug(t=>[t*20,0]),reihen=[[1,[strich('a',l)]],[2,[strich('b',l),['b',{id:'t1',name:'Variante',h:1,schleier:.5}]]],[3,[['~','a',{c:'#cf3a30'}]]],[4,[['~','a',{c:'#2563c9',g:1.2}]]],[5,[['-','b']]],[6,[['s',{massstab:100}]]],[7,[['s',{massstab:50}]]]];
  const soll=bild(K.ausSchritten(reihen.map(([nr,was])=>({nr,was}))));
  // Eigene Schritte liegen zuerst ohne Nummer da und bekommen sie später; fremde kommen dazwischen.
  for(let n=0;n<60;n++){
    const d=K.dokument(),eigene=reihen.filter((_,i)=>(n>>i%5)%2),fremde=reihen.filter(r=>!eigene.includes(r)),misch=[];
    for(const r of eigene)misch.push(['ich',r]);let j=0;for(const r of fremde){misch.splice(Math.min(misch.length,j+=(n%3)),0,['fremd',r])}
    // Ein Ding muss da sein, bevor es sich ändert: Die Datenbank liefert Fremdes in seiner Reihenfolge.
    const vor=(nr,ab)=>misch.findIndex(m=>m[1][0]===nr)<misch.findIndex(m=>m[1][0]===ab);if(!vor(1,3)||!vor(1,4)||!vor(2,5))continue;
    for(const [wer,[nr,was]] of misch)for(const o of was)K.schritt(d,o,wer==='ich'?undefined:nr);for(const [wer,[nr,was]] of misch)if(wer==='ich')K.bestaetigt(d,was,nr);
    // Was zuletzt gilt, entscheidet die Nummer; lokal liegt Eigenes so lange obenauf, bis es seine hat.
    const e=K.ausSchritten([...misch].map(m=>m[1]).sort((a,b)=>a[0]-b[0]).map(([nr,was])=>({nr,was})));assert.equal(bild(e),soll);assert.equal(d.dinge.has('b'),false);
  }
});

test('Zwei Personen am selben Strich: Es gilt je Eigenschaft der spätere Schritt, gelöscht bleibt gelöscht',()=>{
  const l=zug(t=>[t*20,0]),d=K.dokument();K.schritt(d,strich('a',l),1);K.schritt(d,['~','a',{c:'#2563c9'}],9);assert.equal(K.schritt(d,['~','a',{c:'#cf3a30',g:2}],5).c,'#2563c9','der frühere kommt zu spät');assert.equal(d.dinge.get('a').g,2,'eine andere Eigenschaft gilt trotzdem');
  K.schritt(d,['-','a'],12);assert.equal(K.schritt(d,strich('a',l),11),null);assert.equal(d.dinge.size,0);K.schritt(d,strich('a',l),13);assert.equal(d.dinge.size,1,'wer es später wieder holt, hat es wieder');
});

test('Fremdes, das ankommt, bevor die eigene Nummer da ist, geht nicht verloren',()=>{
  const l=zug(t=>[t*20,0]),d=K.dokument();K.schritt(d,strich('a',l),1);const eigen=['~','a',{c:'#2563c9'}];K.schritt(d,eigen);
  // Jemand hat denselben Strich danach umgefärbt; seine Nachricht ist schneller als die Bestätigung der eigenen.
  K.schritt(d,['~','a',{c:'#cf3a30'}],9);assert.equal(d.dinge.get('a').c,'#2563c9');assert.equal(K.bestaetigt(d,[eigen],7),true);assert.equal(d.dinge.get('a').c,'#cf3a30','9 ist später als 7');
  const auch=['~','a',{c:'#8b5b3c'}];K.schritt(d,auch);K.schritt(d,['-','a'],11);assert.equal(d.dinge.size,0,'gelöscht ist gelöscht');assert.equal(K.bestaetigt(d,[auch],12),false);assert.equal(d.dinge.size,0);
});

test('Rückgängig stellt jeden Schritt genau zurück',()=>{
  const l=zug(t=>[t*20,3*Math.sin(t*6)]),d=K.dokument(),oben=o=>(o[0]==='+'&&K.obenauf(d,o[1]),o);for(const o of [strich('a',l),strich('b',l),['b',{id:'t1',name:'Variante',h:1}],['s',{massstab:100}]])K.schritt(d,oben(o),1);
  // Auch die Höhe: Ein Strich, der wiederkommt, liegt danach nicht obenauf.
  for(const o of [['-','a'],['~','b',{c:'#cf3a30',o:.4}],['~','b',K.versetzt(d.dinge.get('b'),K.um(10,0,1.5,.4))],['b',{id:'t1',da:0,schleier:.3}],['b',{id:'t2',name:'Neu',h:2}],['x','t1'],['s',{papier:'iso',massstab:50}],['~','a',{z:99}],strich('c',l)]){const vor=bild(d),u=K.umkehr(d,oben(o));K.schritt(d,o);assert.notEqual(bild(d),vor,JSON.stringify(o).slice(0,60));K.schritt(d,u);assert.equal(bild(d),vor,'zurück nach '+JSON.stringify(o).slice(0,60))}
});

test('Versetzen, Drehen und Vergrößern ändert die Lage, nicht die gespeicherten Punkte',()=>{
  const d=K.dokument();K.schritt(d,strich('a',[[0,0,.5,0],[10,0,.5,0]]),1);const p=d.dinge.get('a').p;K.schritt(d,['~','a',K.versetzt(d.dinge.get('a'),K.um(5,0,2,Math.PI/2))]);const x=d.dinge.get('a');assert.equal(x.p,p);assert.equal(x.g,1.4);const q=K.punkteVon(x);nah(q[0][0],5);nah(q[0][1],-10);nah(q[1][1],10);
  for(let i=0;i<200;i++)K.schritt(d,['~','a',K.versetzt(d.dinge.get('a'),[1,0,0,1,.013,0])]);nah(K.punkteVon(d.dinge.get('a'))[0][0],5+200*.013,.03);
  const k=K.versetzt({a:'k',x:0,y:0,w:10,v:4,d:0},K.um(0,0,1,Math.PI/2));assert.deepEqual([k.x,k.y,k.w,k.v],[-7,3,10,4]);nah(k.d,Math.PI/2);
});

test('Radieren nimmt nur weg, was der Radierer berührt',()=>{
  const l=zug(t=>[t*100,0]),r=K.radiere(l,[[50,-10],[50,10]],4,.35);assert.equal(r.length,2);nah(r[0].at(-1)[0],45.8,.4);nah(r[1][0][0],54.2,.4);assert.equal(K.radiere(l,[[50,-20],[50,-12]],4,.35),null);assert.deepEqual(K.radiere([[1,1,.5,0]],[[1,1]],2),[]);
  // Zwei Punkte weit auseinander: Der Radierer rutscht nicht dazwischen durch.
  assert.equal(K.radiere([[0,0,.5,0],[100,0,.5,0]],[[50,-10],[50,10]],3,.3).length,2);
});

test('Still gehalten wird aus dem Zug eine Form; Handschrift bleibt Handschrift',()=>{
  const w=(a)=>(Math.sin(a*12.9898)*43758.5453)%1*.5,form=(f,o)=>K.erkenne(zug(f,120),o)?.form;
  assert.equal(form(t=>[t*80,2*w(t)+t*3]),'linie');assert.equal(form(t=>[40+30*Math.cos(t*6.2),40+30*Math.sin(t*6.2)+w(t)]),'kreis');assert.equal(form(t=>[40+50*Math.cos(t*6.25),40+20*Math.sin(t*6.25)]),'ellipse');
  const eck=(v,t)=>{const n=v.length-1,i=Math.min(n-1,Math.floor(t*n)),u=t*n-i;return [K.misch(v[i][0],v[i+1][0],u)+w(t),K.misch(v[i][1],v[i+1][1],u)+w(t+3)]};assert.equal(form(t=>eck([[0,0],[80,2],[81,50],[1,49],[0,1]],t)),'rechteck');assert.equal(form(t=>eck([[0,0],[80,0],[40,60],[0,0]],t)),'dreieck');assert.equal(form(t=>eck([[0,0],[40,0],[40,40],[90,42]],t)),'zug');
  assert.equal(form(t=>[60*Math.cos(1+t*1.4),60*Math.sin(1+t*1.4)]),'bogen');assert.equal(form(t=>[t*50+6*Math.sin(t*30),8*Math.cos(t*41)+4*Math.sin(t*17)]),undefined);
  // Fast waagrecht wird waagrecht; schräg bleibt schräg.
  const h=K.erkenne(zug(t=>[t*80,t*2])).punkte;nah(h[0][1],h[1][1],1e-6);const s=K.erkenne(zug(t=>[t*80,t*20])).punkte;nah(s[1][1]-s[0][1],20,.5);
});

test('Maßstab: aus dem Plankopf, aus einer bekannten Strecke, und was die Maße sagen',()=>{
  for(const [t,m] of [['M 1:50',50],['Maßstab 1 : 1.000',1000],['1:100 / 1:50',100],['ohne',0],['11:30 Uhr',0]])assert.equal(K.massstabAus(t),m,t);
  assert.equal(K.eichen(42.5,4.25),100);assert.equal(K.eichen(42.4,4.25),100,'die Hand trifft es nie genau');assert.equal(K.eichen(30,4),133.33);assert.equal(K.eichen(0,4),0);
  assert.equal(K.meterAus('4,25'),4.25);assert.equal(K.meterAus('90 cm'),.9);assert.equal(K.meterAus('365mm'),.365);assert.equal(K.meterAus('vier'),0);
  assert.equal(K.meter(42.5,100),'4,25 m');assert.equal(K.meter(18,10),'18,0 cm');assert.equal(K.quadrat(1500,100),'15,00 m²');assert.equal(K.massstabText(1000),'1000');assert.equal(K.massstabText(33.333),'33,33');
});

test('Eine Kopie enthält denselben Stand in weniger Schritten',()=>{
  const d=K.dokument(),l=zug(t=>[t*20,0]);for(const o of [strich('a',l),strich('b',l),['~','a',{c:'#cf3a30'}],['-','b'],['b',{id:'t1',name:'Variante',h:1,schleier:.5}],strich('c',l,{b:'t1'}),['s',{massstab:100,papier:'karo'}]])K.schritt(d,o,1);
  const s=K.alsSchritte(d),e=K.ausSchritten(s.map((was,i)=>({nr:i+1,was})));assert.deepEqual(K.reihe(e).map(({_z,_l,...x})=>x),K.reihe(d).map(({_z,_l,...x})=>x));assert.deepEqual(e.seite,d.seite);assert.deepEqual(e.blaetter.map(b=>[b.id,b.name,b.schleier]),d.blaetter.map(b=>[b.id,b.name,b.schleier]));assert.ok(K.alsSchritte(d,{gross:200}).length>1);
});

test('Schablonen: eigene Zeichnungen in wirklicher Größe',()=>{
  const ids=S.liste.map(x=>x.id);assert.equal(new Set(ids).size,ids.length);assert.ok(ids.length>=40);for(const x of S.liste){assert.ok(x.w>0&&x.h>0&&x.teile.length,x.id);for(const t of x.teile)assert.match(t.d,/^[MmLlHhVvCcQqAaZz\d\s.,-]+$/,x.id)}
  const m=S.liste.find(x=>x.id==='mensch');nah(m.h,1.76,.02);assert.deepEqual(S.groesse('mensch',50).map(v=>Math.round(v*10)/10),[10,35.2]);assert.deepEqual(S.groesse('nord',50),S.groesse('nord',200),'Zeichen haben ihre Größe auf dem Papier');
});

test('Pläne zur Auswahl: je Plan der letzte Index, gleich aus welcher Quelle',()=>{
  const w={};w.window=w;const ctx=vm.createContext(Object.assign(w,{matchMedia:()=>({matches:false}),console}));for(const f of ['plan-dateiname.js','plankopf-kern.js','skizzen-auswahl.js'])vm.runInContext(lies(f),ctx,{filename:f});
  const l=ctx.TBA_SKIZZE_AUSWAHL.plaeneAus({ausgaben:[{status:'ausgegeben',datum:'2026-11-02',inhalt:{plaene:[{datei_id:'1',nummer:'2701-3-GR-EG-01',titel:'Grundriss EG',index:'a',massstab:'1:100'}]}},{status:'ausgegeben',datum:'2026-12-14',inhalt:{plaene:[{datei_id:'2',nummer:'2701-3-GR-EG-01',titel:'Grundriss EG',index:'b',massstab:'1:100'},{datei_id:'3',nummer:'2701-3-SN-AA-01',titel:'Schnitt A',index:'a'}]}}],
    pages:[{id:'p',nummer:'2701-3-SN-AA-01',titel:'Schnitt A',massstab:'1:50'}],indizes:[{plan_id:'p',index_bez:'b',datei_id:'4',created_at:'2026-12-20T08:00:00Z'}],dateien:[{id:'5',name:'2701-3-GR-OG-01_a Grundriss OG.pdf',created_at:'2026-12-21T08:00:00Z'},{id:'6',name:'Notizen.pdf',created_at:'2026-12-21T08:00:00Z'}]});
  assert.deepEqual(JSON.parse(JSON.stringify(l.map(p=>[p.nummer,p.index,p.datei_id]))),[['2701-3-GR-EG-01','b','2'],['2701-3-GR-OG-01','a','5'],['2701-3-SN-AA-01','b','4']]);
});

test('Marken: der Plan darunter, die nächste Nummer, und die Zeile der Listen in genau ihren Feldern',()=>{
  const w={};w.window=w;const ctx=vm.createContext(Object.assign(w,{console,TBA_SKIZZE_KERN:K}));vm.runInContext(lies('skizzen-marken.js'),ctx,{filename:'skizzen-marken.js'});const M=ctx.TBA_SKIZZE_MARKEN,P=require('../projektdokumente-kern.js'),klar=x=>JSON.parse(JSON.stringify(x));
  const u=(i,x,y,m={})=>['+',{i,a:'u',b:'b0',x,y,w:420,v:297,d:0,art:'pdf',plan:1,...m}],d=K.ausSchritten([{nr:1,was:[u('eg',0,0,{nummer:'2701-3-GR-EG-01',name:'Grundriss EG',index:'b'}),u('og',430,0,{nummer:'2701-3-GR-OG-01',name:'Grundriss OG',index:'a'}),['+',{i:'m1',a:'m',b:'b0',x:10,y:10,nr:4}]]}]);
  assert.deepEqual(klar(M.planUnter(d,[100,100])),{nummer:'2701-3-GR-EG-01',titel:'Grundriss EG',index:'b'});assert.equal(M.planUnter(d,[500,100]).index,'a');assert.equal(M.planUnter(d,[425,100]),null);assert.equal(M.naechste(d),5);assert.equal(M.naechste(K.dokument()),1);
  const f=M.feldUm(d,{x:100,y:80},[0,0,1000,700]);assert.ok(f[0]<100&&f[2]>100&&f[1]<80&&f[3]>80&&f[2]-f[0]===140,'der Ausschnitt bleibt überschaubar');
  // Die Listen gehören zu projektdokumente-kern.js: Ihre Felder, ihre Wörter, ihre Disziplinen
  const plan=M.planUnter(d,[100,100]),skizze={id:'s',marke:'m1',nr:4},z={text:'Schacht trifft auf den Unterzug',wer:'HLS',bis:'2027-01-12',ag:true,plan,woher:'Skizze «EG», Marke 4',skizze};
  for(const [art,liste] of [['klaerung','klaerungsliste'],['frage','fragenliste']]){
    const q=klar(M.zeileAus(art,z));assert.deepEqual(Object.keys(q).filter(k=>!P.FELDER[liste].includes(k)),['skizze'],liste);assert.deepEqual(Object.keys(P.leereZeile(liste)).filter(k=>!(k in q)),[],liste);assert.equal(M.ARTEN[art].liste,liste);assert.deepEqual(q.skizze,skizze);
    const sp=k=>P.SPALTEN[liste].find(s=>s.key===k).werte;assert.ok(sp('status').includes(q.status));for(const s of M.ARTEN[art].fertig)assert.ok(sp('status').includes(s)&&P.erledigt(liste,{status:s}),s);
  }
  assert.ok(P.SPALTEN.fragenliste.find(s=>s.key==='wer').werte.includes(M.zeileAus('frage',z).wer));const codes=P.DISZIPLINEN.map(x=>x[0]);for(const [c] of M.FACH)assert.ok(codes.includes(c),c);
  assert.equal(M.zeileAus('klaerung',{text:'x',skizze}).plan,'','ohne Plan darunter bleibt das Feld leer');assert.equal(M.zeileAus('klaerung',z).ag,'ja');
});

test('Neue Fassungen: nur ein wirklich neuerer Index desselben Plans; der Tausch lässt gleiche Blätter liegen und rechnet andere um',()=>{
  const w={};w.window=w;const ctx=vm.createContext(Object.assign(w,{console,TBA_SKIZZE_KERN:K}));for(const f of ['plan-dateiname.js','plankopf-kern.js','skizzen-fassung.js'])vm.runInContext(lies(f),ctx,{filename:f});const F=ctx.TBA_SKIZZE_FASSUNG,klar=x=>JSON.parse(JSON.stringify(x));
  const u=(i,x)=>['+',{i,a:'u',b:'b0',x:10,y:20,w:420,v:297,d:0,art:'pdf',plan:1,...x}],d=K.ausSchritten([{nr:1,was:[['s',{massstab:100}],u('a',{nummer:'2701-3-GR-EG-01',index:'b',datei:'f1',mass:100}),u('b',{nummer:'2701-3-GR-OG-01',index:'c',datei:'f2',mass:100}),u('c',{nummer:'',index:'a',datei:'f3'}),['+',{i:'foto',a:'u',b:'b0',x:0,y:0,w:100,v:75,art:'bild',datei:'f4'}]]}]);
  const l=[{nummer:'2701_3_GR_EG_01',titel:'Grundriss EG',index:'c',datei_id:'n1',datum:'2026-12-21'},{nummer:'2701-3-GR-OG-01',titel:'Grundriss OG',index:'b',datei_id:'n2'},{nummer:'2701-3-SN-AA-01',index:'a',datei_id:'n3'}],n=F.neuere(d,l);
  assert.deepEqual(klar(n.map(x=>[x.nummer,x.alt,x.neu.index,x.dinge])),[['2701-3-GR-EG-01','b','c',['a']]],'ein älterer Index und ein anderer Plan zählen nicht');
  const t=F.tausch(d,n[0],{breite:420,hoehe:297,massstab:100});assert.equal(t.anders,false);assert.deepEqual(klar(t.ops),[['~','a',{datei:'n1',index:'c'}]]);
  // Größeres Blatt, gleicher Maßstab: Es wächst nach rechts und unten; ein anderer Maßstab wird auf den der Skizze gebracht.
  const g=F.tausch(d,n[0],{breite:594,hoehe:420,massstab:100});assert.equal(g.anders,true);assert.deepEqual(klar(g.ops[0][2]),{datei:'n1',index:'c',w:594,v:420});
  const m=F.tausch(d,n[0],{breite:841,hoehe:594,massstab:50});assert.equal(m.anders,false,'A1 in 1:50 deckt dieselbe Fläche wie A3 in 1:100');assert.deepEqual(klar(m.ops[0][2]),{datei:'n1',index:'c',mass:50});const o=F.tausch(d,n[0],{breite:420,hoehe:297,massstab:50});assert.equal(o.anders,true);assert.deepEqual(klar(o.ops[0][2]),{datei:'n1',index:'c',w:210,v:148.5,mass:50});
  // Von Hand eingepasst (der Plan lag verkleinert vor): Gleiches Blatt bleibt, wie es liegt; ein größeres wächst im selben Verhältnis.
  const alt={breite:297,hoehe:210};assert.deepEqual(klar(F.tausch(d,n[0],{breite:297,hoehe:210,massstab:100,alt}).ops[0][2]),{datei:'n1',index:'c'});const r=F.tausch(d,n[0],{breite:420,hoehe:297,massstab:100,alt}).ops[0][2];nah(r.w,420*420/297,.1);nah(r.v,297*420/297,.1);
  // Gedreht liegend bleibt die Ecke oben links des Plans, wo sie war.
  const e=K.ausSchritten([{nr:1,was:[['s',{massstab:100}],u('a',{nummer:'2701-3-GR-EG-01',index:'b',datei:'f1',mass:100,d:Math.PI/2})]}]),ecke=()=>{const x=e.dinge.get('a'),c=Math.cos(x.d),q=Math.sin(x.d),a=-x.w/2,b=-x.v/2;return [x.x+x.w/2+a*c-b*q,x.y+x.v/2+a*q+b*c]},vor=ecke();for(const o of F.tausch(e,n[0],{breite:594,hoehe:420,massstab:100}).ops)K.schritt(e,o,2);nah(ecke()[0],vor[0],.05);nah(ecke()[1],vor[1],.05);
  const b=F.blattMit(d,n[0],[{x:.5,y:.5,w:.1,h:.1}],{farbe:'#ffcc00'});for(const o of b.ops)K.schritt(d,o,2);const k=K.ausmass([...d.dinge.values()].find(x=>x.a==='f'));nah((k[0]+k[2])/2,10+420*.55,.1);nah((k[1]+k[3])/2,20+297*.55,.1);assert.equal(d.blaetter.at(-1).id,b.id);assert.match(d.blaetter.at(-1).name,/^Geändert von b nach c$/);assert.equal(F.blattMit(d,n[0],[],{}),null);
});

test('Überall dieselben Fassungen: Skizzenbuch, Leitidee und die App',()=>{
  const seite=lies('skizzenbuch.html'),laden=lies('skizzen-laden.js'),l=[...laden.matchAll(/'([\w./-]+\.js\?v=[\w]+)'/g)].map(m=>m[1]),reihe=[...seite.matchAll(/<script src="\.\/([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(reihe.filter(x=>l.includes(x)),l,'gleiche Dateien, gleiche Reihenfolge');assert.ok(reihe.filter(x=>/^(skizzen|aufbauten)-/.test(x)).every(x=>l.includes(x)));const stile=[...laden.matchAll(/'([\w./-]+\.css\?v=\w+)'/g)].map(m=>m[1]);assert.equal(stile.length,2);for(const n of stile)assert.ok(seite.includes(n),n);
  assert.match(lies('app/office-werkzeug.js'),/'skizzenbuch\.html'/);assert.match(lies('app/shell.js'),/data-work-view="skizzen" hidden>Skizzenbuch</);assert.match(lies('app/work-lens.js'),/\n\s+skizzen:svg\(/);assert.match(lies('app/work.js'),/skizzen:\{page:'\.\.\/skizzenbuch\.html',name:'Skizzenbuch',single:true/);
});

test('Datenbank: Schritte kommen nur dazu, eigene Skizzen sieht nur die Person',()=>{
  const sql=lies('supabase/migrations/20261223180000_office_skizzen.sql');for(const t of ['office_skizzen','office_skizze_schritte'])assert.match(sql,new RegExp('alter table public\\.'+t+' enable row level security'));
  assert.match(sql,/grant select, insert on public\.office_skizze_schritte to authenticated;/);assert.doesNotMatch(sql,/on public\.office_skizze_schritte for (update|delete)/);assert.match(sql,/p_eigen = \(select auth\.uid\(\)\)/);
});

test('Farben kommen aus den Design-Tokens, die Texte sind deutsch und nennen niemanden',()=>{
  const tokens=lies('shared/minds-design-tokens.css'),tisch=lies('skizzen-tisch.js'),namen=/const FARBEN=\[([^\]]+)\]/.exec(tisch)[1].split(',').map(x=>x.replace(/'/g,''));for(const n of namen)assert.match(tokens,new RegExp('--m-stift-'+n+':#[0-9a-f]{6};'),n);
  for(const f of ['skizzenbuch.css','aufbauten.css'])assert.deepEqual(lies(f).match(/#[0-9a-f]{3,8}\b/gi)||[],[],f+': Farben nur aus den Tokens');
  for(const f of fs.readdirSync(new URL('../',import.meta.url)).filter(f=>/^skizze.*\.(js|html|css)$/.test(f)))assert.doesNotMatch(lies(f),/bernried|höhenweg|reichenau|nagy|schönmeyer|aßmann/i,f);
});
