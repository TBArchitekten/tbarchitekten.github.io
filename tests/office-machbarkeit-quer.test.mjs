// Machbarkeit: Querhäuser und Zwerchhäuser (24.12.2026). Von Hand gerechnet, gegen ein Raster nachgemessen, geschlossene Körper, was aus den
// Vorschriften gelesen wird, Vorschläge, die alles einhalten, Gauben und Balkone daneben, Zeichnungen und Ausgaben. Alles erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../machbarkeit-kern.js'),Q=require('../machbarkeit-quer.js'),B=require('../machbarkeit-bild.js'),BL=require('../machbarkeit-blatt.js'),nah=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,(m||'')+' '+a+' ≈ '+b);
const haus=(o={})=>({id:'h',name:'Haus A',bf:'b1',x:15,y:20,l:20,b:12,dreh:12,eg:100.75,gelaende:100.6,hoehe:3,gg:false,dach:{form:'sattel',neigung:40,first:'l'},traufe:107.2,anbau:null,wohnungen:3,...o});
const eck=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const feld=(o={},bf={})=>({gelaende:{a:0,b:0,c:0},grundstuecke:[eck(0,0,24,24)],oeffentlich:[],nachbarn:[],baufenster:[{id:'b1',name:'BF 1',haus:'Haus A',p:eck(2,2,22,22),th:null,gh:null,we:null,zonen:[],...bf}],...o});
const Z=(wert,kurz,wirkung='grenze')=>({id:'f'+Math.random().toString(36).slice(2),art:'gestaltung',wert,kurz,wirkung,gilt:'alle',stand:'gelesen'});
// 16 × 10 m, 45°, Traufe 6 m: damit lässt sich im Kopf rechnen.
const einfach=(q=[],o={})=>({id:'h',name:'Haus',bf:'b1',x:12,y:12,l:16,b:10,dreh:0,eg:0,gelaende:0,hoehe:3,gg:false,dach:{form:'sattel',neigung:45,first:'l'},traufe:6,anbau:null,wohnungen:3,quer:q,...o});
const formen=[['First längs',haus()],['First quer',haus({l:12,b:18,dreh:-30,dach:{form:'sattel',neigung:45,first:'b'}})],['Walm',haus({dach:{form:'walm',neigung:42,first:'l'}})]];
const MASSE=[{x:1.2,b:4,t:0,s:0},{x:0,b:4.4,t:0,s:1.5},{x:-1.5,b:4,t:2.5,s:0},{x:.4,b:3.6,t:3.5,s:1.2}];

test('Von Hand gerechnet: Grundfläche, Rauminhalt, Geschosse und Abstandsflächen eines Querhauses',()=>{
  const r={land:'BY',licht:2.3},h=einfach([{seite:0,x:0,b:4,t:2,s:0}]),o=einfach();nah(K.grundflaeche(h)-K.grundflaeche(o),8,1e-9,'4 × 2 m vor der Fassade');
  // Vor der Fassade 2 × 4 m, im Mittel 7 m hoch; auf dem Dach eine Pyramide mit 2 × 4 m Grund und 2 m Höhe.
  nah(K.rauminhalt(h)-K.rauminhalt(o),56+8/3,1e-9);const g=x=>K.ebenen(x,r).map(e=>Math.round(e.flaeche*100)/100);assert.deepEqual([g(o)[0],g(h)[0],g(h)[1]],[160,168,168]);
  // Im Dachgeschoss (Boden 6 m) ist das Querhaus bis 8 m hoch: 2,30 m erreicht es nirgends. Mit 1 m höherer Traufe steht man auf 1,40 m Breite.
  assert.equal(g(h)[2],g(o)[2]);const hoch=einfach([{seite:0,x:0,b:4,t:2,s:1}]);nah(g(hoch)[2]-g(o)[2],1.4*(2+2.3),.011);
  // Vorn der Giebel in seiner Form, 0,4 × 6 und 0,4 × 8 m, die Flanken mit einem Drittel ihres Dachs; unter 3 m bleibt es bei 3 m.
  const a=K.abstandsflaechen(einfach([{seite:0,x:0,b:4,t:2,s:0}],{traufe:9}),{land:'BY'}).filter(x=>x.wand[0][1]<6.9);nah(a.find(x=>x.teil==='quer'&&x.n[1]<-.9).umriss.length,5,0);nah(a.find(x=>x.teil==='giebel').tiefe,4.4,1e-9);for(const x of a.filter(x=>x.teil==='quer'&&Math.abs(x.n[0])>.9)){nah(x.tiefe,.4*(9+2/3),1e-9,'Flanke');nah(Math.hypot(x.wand[0][0]-x.wand[1][0],x.wand[0][1]-x.wand[1][1]),2,1e-9,'zwei Meter lang')}
  assert.equal(K.first(h),11);assert.deepEqual(Q.mass(h,h.quer[0]),{tan:Math.tan(Math.PI/4),s:0,t:2,zv:6,zf:6+2*Math.tan(Math.PI/4),ue:0,u1:2});
});
test('Flächen, Rauminhalt und Höhen stimmen mit dem Raster überein; jedes Querhaus ist ein geschlossener Körper, nach außen gerichtet',()=>{
  for(const [n,h0] of formen)for(const m of MASSE){
    const r={land:'BY',licht:2.3},[s0,s1]=K.traufseiten(h0),h={...h0,quer:[{seite:s0,...m},{seite:s1,...m,x:-m.x,b:m.b-.6}].map(q=>Q.passend(h0,q))};assert.ok(h.quer.every(Boolean),n);
    const st=.1,eb=K.ebenen(h,r),fl=eb.map(()=>0),k=K.grundrisse(h).map((p,i)=>i?{p,quer:h}:{p,h});let raum=0,grund=0;assert.equal(k.length,m.t?3:1);
    for(let i=.5-60;i*st<h.l+6;i++)for(let j=.5-60;j*st<h.b+6;j++){const q=K.drehe([[h.x-h.l/2+i*st,h.y-h.b/2+j*st]],h.dreh,[h.x,h.y])[0],hier=k.filter(x=>K.innen(q,x.p,0));if(!hier.length)continue;const z=Math.max(...hier.map(x=>K.hoeheAn(x,...q)));grund+=st*st;raum+=(z-K.unten(h))*st*st;eb.forEach((e,x)=>{if(z-e.boden>=2.3)fl[x]+=st*st})}
    nah(K.grundflaeche(h),grund,1.2,n+' Grund');nah(K.rauminhalt(h),raum,raum*.005,n+' Raum');eb.forEach((e,x)=>nah(e.haupt,fl[x],2.2,n+' '+JSON.stringify(m)+' '+e.name));
    let vol=0;for(const q of h.quer){const kanten=[],s=x=>x.map(v=>v.toFixed(4)).join();for(const f of Q.flaechen(h,q,()=>K.unten(h))){f.p.forEach((a,i)=>kanten.push(s(a)+'|'+s(f.p[(i+1)%f.p.length])));for(let i=1;i+1<f.p.length;i++){const [a,b,c]=[f.p[0],f.p[i],f.p[i+1]];vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
        // Auch als Fächer aus Dreiecken zeigt jedes nach außen (so liest es ein CAD aus der DXF).
        const u=[0,1,2].map(d=>b[d]-a[d]),v=[0,1,2].map(d=>c[d]-a[d]);assert.ok((u[1]*v[2]-u[2]*v[1])*f.n[0]+(u[2]*v[0]-u[0]*v[2])*f.n[1]+(u[0]*v[1]-u[1]*v[0])*f.n[2]>-1e-9,'verkehrtes Dreieck')}}
      assert.equal(new Set(kanten).size,kanten.length);for(const x of kanten){const [a,b]=x.split('|');assert.ok(kanten.includes(b+'|'+a),'offene Kante')}}
    nah(K.rauminhalt(h)-K.rauminhalt(h0),vol,1e-6,n+' nach außen gerichtet');
  }
});
test('Wo jeder Punkt zählt: die Abstandsfläche vor dem Giebel noch einmal aus vielen Punkten der Hülle',()=>{
  for(const land of ['BE','BB','TH','BY'])for(const [t,s,T] of [[2,0,9],[0,1.5,9],[3,1,7],[2,0,5]]){
    const h=einfach([{seite:0,x:1,b:5,t,s}],{traufe:T}),l=K.abstandsflaechen(h,{land}),m=Q.mass(h,h.quer[0]);
    for(const x of [-1.2,-.4,.6,1,1.9,3.2]){let d=3;for(let u=-t;u<=m.u1;u+=.05){const z=Q.hoehe(h,x,u-5);if(z>-1e9)d=Math.max(d,.4*z-(u+t))}
      const am=y=>l.some(a=>K.innen([h.x+x,h.y-5-t-y],a.p,.001));assert.ok(am(d-.03),land+' '+[t,s,T,x]+': bis '+d);assert.ok(!am(d+.03),land+' '+[t,s,T,x]+': nicht weiter als '+d)}
  }
  // Um die Ecke gemessen wird auch hier: In Niedersachsen liegt an beiden Ecken des Giebels ein Bogen.
  assert.equal(K.abstandsflaechen(einfach([{seite:0,x:0,b:4,t:2,s:0}],{traufe:9}),{land:'NI'}).filter(a=>a.teil==='ecke'&&a.seite===0&&a.wand[0][1]<6).length,2);
});
test('Was die Vorschrift über Zwerchgiebel und Querhäuser sagt, wird gelesen; der Vorschlag hält es ein, und was abweicht, steht da',()=>{
  const l=[Z('höchstens ein Drittel der Gebäudelänge','Breite der Zwerchgiebel begrenzt'),Z('höchstens 4,50 m','Quergiebel je Gebäude in der Breite begrenzt'),Z('höchstens 1,50 m','Querhäuser dürfen vor die Fassade vortreten','erlaubt'),Z('mindestens 0,60 m','First des Quergiebels unter dem Hauptfirst')],g=K.querRegeln(l);
  assert.deepEqual([g.erlaubt,g.anteil,g.breite,g.tief,g.first,g.gelesen,g.angenommen],[true,1/3,4.5,1.5,.6,4,[]]);assert.ok(l.every(K.betrifftDran));
  const n=K.querRegeln([Z('naturrote Ziegel','Dach mit Ziegeln decken'),Z('quer zum Hang','Gebäude quer zum Hang stellen')]);assert.deepEqual([n.gelesen,n.erlaubt,n.angenommen],[0,null,['anteil','first']]);
  const nein=K.querRegeln([Z('Zwerchgiebel','Zwerchgiebel sind unzulässig','verboten')]);assert.equal(nein.erlaubt,false);assert.deepEqual(K.querVorschlag(einfach(),{land:'BY',quer:nein}),[]);assert.match(K.querGrund(einfach(),{quer:nein}),/nicht zulässig/);assert.match(K.querPruefen(einfach([{seite:0,x:0,b:4,t:0,s:0}]),{quer:nein})[0].text,/nicht zulässig/);
  const r={land:'BW',licht:2.3,quer:g},F=feld(),q=K.querVorschlag(einfach(),r,F,F.baufenster[0]);assert.ok(q.length);for(const x of q){assert.ok(x.b<=4.5&&x.t<=1.5,JSON.stringify(x));assert.ok(Q.mass(einfach(),x).zf<=11-.6+.005)}
  // Auch so stehen sie in örtlichen Bauvorschriften: mindestens und höchstens vor der Fassade, die Traufe über dem Boden des Dachgeschosses.
  const oert=[Z('mindestens 60 cm vor der Fassade, mit Satteldach','Wiederkehr tritt vor das Haupthaus','pflicht'),Z('höchstens 1/2 der Giebelbreite und 4,50 m','Länge des Querhauses ab Hauptfassade begrenzt'),Z('höchstens 2,70 m über dem Fertigfußboden des Dachgeschosses','Traufhöhe des Querhauses begrenzt'),Z('mindestens 2,00 m Abstand zur Giebelwand','Lage der Zwerchgiebel')],o=K.querRegeln(oert);
  assert.deepEqual([o.erlaubt,o.tiefMin,o.tief,o.tiefAnteil,o.dach,o.ecke,o.angenommen],[true,.6,4.5,.5,2.7,2,['anteil','first']]);assert.deepEqual([K.querRegeln([Z('höchstens 1,00 m über der Traufe des Hauptdachs','Traufe des Quergiebels')]).hoeher,K.querRegeln([Z('höchstens 1/3 der Trauflänge, je 4,00 m breit','Zwerchhäuser')]).breite,K.querRegeln([Z('höchstens 1/3 der Trauflänge, je 4,00 m breit','Zwerchhäuser')]).angenommen],[1,4,['first']]);
  const bezug=[Z('höchstens 50 % der Gebäudelänge','Gauben an Haupt- oder Querhaus')];assert.equal(K.querRegeln(bezug).gelesen,0,'das Querhaus ist dort nur ein Bezug');assert.ok(!K.gaubenRegeln(bezug).mitQuer);assert.equal(K.gaubenRegeln(bezug).anteil,.5);assert.equal(K.querRegeln([Z('regelmäßig wiederkehrende Gliederung','Fassaden gliedern')]).gelesen,0);
  const weit=feld({grundstuecke:[eck(-20,-20,50,50)]},{p:eck(-10,-10,40,40)}),ro={land:'BW',licht:2.3,quer:o},prueft=x=>K.querPruefen(einfach([{seite:0,x:0,b:4,t:2,s:0,...x}],{b:8,traufe:4,eg:0}),ro,weit.baufenster[0]).filter(y=>!y.gut).map(y=>y.text).join('; ');
  assert.equal(prueft({}),'');assert.match(prueft({t:0}),/tritt 0,00 m vor, verlangt sind mindestens 0,60 m/);assert.match(prueft({t:4.2}),/tritt 4,20 m vor, zulässig sind 4,00 m/,'die Hälfte von 8 m Giebel');assert.match(prueft({s:2,b:3}),/Traufe des Querhauses 6,00 von höchstens 5,70/);assert.match(prueft({x:5}),/1,00 m neben der Hausecke, verlangt sind 2,00 m/);
  const vo=K.querVorschlag(einfach([],{b:8,traufe:4,eg:0}),ro,weit,weit.baufenster[0]);assert.equal(vo.length,2);for(const x of vo){assert.equal(x.t,4);assert.ok(4+x.s<=5.7+.001)}
  // Regelt die Vorschrift Querhäuser, aber nicht ihre Traufe, bleibt die Traufhöhe des Plans eine Frage, kein Verstoß.
  const frage=K.querPruefen(einfach([{seite:0,x:0,b:4,t:1,s:1}]),{...r,quer:K.querRegeln([Z('höchstens 5,00 m breit','Querhäuser')])},{...weit.baufenster[0],th:6});assert.ok(frage.every(x=>x.gut));assert.match(frage.find(x=>x.hinweis).text,/7,00\. Ob die Traufhöhe 6,00 auch für das Querhaus gilt/);
  const texte=x=>K.querPruefen(einfach([{seite:0,x:0,...x}]),r,F.baufenster[0]).filter(y=>!y.gut).map(y=>y.text).join('; ');assert.equal(texte({b:4.4,t:1.5,s:0}),'');assert.match(texte({b:6,t:1.5,s:0}),/6,00 m breit, zulässig sind 33 % der Wand, also 5,33 m; Querhaus breiter als 4,50 m/);assert.match(texte({b:4,t:2,s:0}),/tritt 2,00 m vor, zulässig sind 1,50 m/);assert.match(texte({b:4,t:0,s:2.8}),/First des Querhauses 0,20 m unter dem Hauptfirst, verlangt sind 0,60 m/);
  // Gilt der Anteil für Gauben und Zwerchgiebel zusammen, zählt die Summe, und sie steht einmal da.
  const beide=[Z('zusammen höchstens 40 % der Dachlänge','Dachgauben und Zwerchgiebel begrenzt')],rr={land:'BW',licht:2.3,quer:K.querRegeln(beide),gauben:K.gaubenRegeln(beide)},h=einfach([{seite:0,x:0,b:4,t:0,s:0}]);h.gauben=[-5,5].map(x=>({seite:0,x,b:2,s:1.2,u:.5,art:'flach'}));const p=K.pruefe([h],F,rr).filter(x=>['quer','gauben'].includes(x.art)&&!x.gut&&/zulässig sind/.test(x.text));assert.equal(p.length,1);assert.match(p[0].text,/Zwerchhaus und Gauben zusammen 8,00 m breit, zulässig sind 40 % der Wand, also 6,40 m/);
});
test('Der Vorschlag bringt Fläche und hält Baufenster, Grenze, GRZ, GFZ, Zone und Traufhöhe ein; wo es eng ist, bleibt er bündig',()=>{
  const h=einfach([],{l:14,traufe:4.6,eg:.3}),r={land:'BY',nutzung:'WA',licht:2.3},je=(F,R=r,o={})=>{const q=K.querVorschlag(h,R,F,F.baufenster[0],o),x={...h,quer:q},vor=new Set(K.pruefe([h],F,R).filter(p=>!p.gut&&!p.offen).map(p=>p.text));for(const p of K.pruefe([x],F,R).filter(p=>!p.gut&&!p.offen))assert.ok(vor.has(p.text),p.text);if(q.length)assert.ok(K.bgf(x,R)>K.bgf(h,R)+1);return q};
  const frei=je(feld({grundstuecke:[eck(-9,-9,33,33)]},{p:eck(-6,-6,30,30)}));assert.equal(frei.length,2);assert.ok(frei.every(q=>q.t===4));assert.ok(je(feld({},{p:eck(5,7,19,17)})).every(q=>q.t===0),'Das Baufenster ist so groß wie das Haus.');
  const grenze=je(feld({grundstuecke:[eck(0,4,24,24)]},{p:eck(5,4,19,22)}));assert.equal(grenze[0].seite,2,'zuerst dort, wo Platz ist');assert.ok(!grenze.some(q=>q.seite===0&&q.t>0));
  nah(je(feld(),{...r,grz:.25}).reduce((a,q)=>a+q.b*q.t,0),0,4.01,'GRZ 0,25 lässt 4 m² übrig');assert.equal(je(feld(),r,{seiten:[2]}).length,1);
  const zone=je(feld({},{zonen:[{id:'z',gh:6.7,p:eck(2,2,22,6)}]}));assert.ok(zone.filter(q=>q.seite===0&&q.t>1).every(q=>Q.mass(h,q).zf<=6.71));assert.ok(je(feld({},{th:5})).every(q=>4.6+q.s<=5.001),'die Traufhöhe gilt auch für das Querhaus');assert.match(K.querPruefen({...h,quer:[{seite:0,x:0,b:4,t:1,s:1}]},r,{...feld().baufenster[0],th:5}).map(x=>x.text).join(),/Traufe des Querhauses 5,60 von höchstens 5,00/);
  // Ein Nachbarhaus der eigenen Variante zählt mit.
  const n={...h,id:'n',name:'Haus B',y:24.6},F2=feld({grundstuecke:[eck(0,0,24,40)]},{p:eck(2,2,22,38)}),allein=K.querVorschlag(h,r,F2,F2.baufenster[0]),zuzweit=K.querVorschlag(h,r,F2,F2.baufenster[0],{andere:[n]});assert.ok(allein.some(q=>q.seite===2&&q.t===4));assert.ok(!zuzweit.some(q=>q.seite===2&&q.t>0),JSON.stringify(zuzweit));const w=K.querVorschlag(h,r,F2,F2.baufenster[0],{andere:[{...n,y:29}]}).find(q=>q.seite===2);assert.ok(w&&w.t>0&&w.t<4,'zwischen zwei Häusern nur, so weit die Abstandsflächen frei bleiben');
  assert.equal(K.querGrund(h),'');assert.match(K.querGrund({...h,dach:{form:'flach',neigung:0,first:'l'}}),/Flachdach/);assert.match(K.querGrund({...h,dach:{form:'sattel',neigung:4,first:'l'}}),/zu flach/);
});
test('Gauben und Balkone rücken neben das Querhaus und stehen ihm nie im Weg',()=>{
  const r={land:'BW',licht:2.3,blick:180,wohnung:80},F=feld({grundstuecke:[eck(-20,-20,50,50)]},{p:eck(-10,-10,40,40)});
  for(const [n,h0] of formen)for(const m of MASSE){const s0=K.traufseiten(h0)[0],h={...h0,quer:[Q.passend(h0,{seite:s0,...m})]},frei=(l,was)=>l.forEach(k=>assert.ok(!h.quer.some(q=>Q.stoert(q,k,0)),n+' '+was+' '+JSON.stringify([m,k])));
    const reihe=K.gaubenReihe(h,s0,{n:2,art:'schlepp',b:2,s:1.3},r);assert.equal(reihe.length,2,n);frei(reihe,'Reihe');frei(K.gaubenVorschlag(h,r),'Vorschlag');frei(K.balkonReihe(h,s0,{n:2,b:2.5,t:1.5},r),'Balkone');h.balkone=K.balkonVorschlag(h,r,F,F.baufenster[0]);frei(h.balkone,'Balkonvorschlag');assert.ok(h.balkone.length);
    if(h.dach.form==='walm')for(const g of reihe)assert.ok(Math.abs(g.x)+g.b/2<=K.seitenLaenge(h,s0)/2-K.gaubeMass(h,g).u1+.01,'hinter dem Grat')}
  const h=einfach([{seite:0,x:0,b:4,t:1,s:0}]);h.gauben=[-5,-1,5].map(x=>({seite:0,x,b:2,s:1.2,u:.5,art:'flach'}));h.balkone=[{seite:0,x:-3,b:3,t:1.5,ebenen:[1]},{seite:2,x:0,b:3,t:1.5,ebenen:[1]}];assert.match(K.querPruefen(h,r).map(x=>x.text).join(),/einander im Weg/);const f=K.raeumeQuer(h);assert.deepEqual(f.gauben.map(g=>g.x),[-5,5]);assert.deepEqual(f.balkone.map(k=>k.seite),[2]);
  assert.deepEqual(Q.frei(h,0,0),[{mitte:-5,L:6,teil:.5},{mitte:5,L:6,teil:.5}]);assert.deepEqual(Q.frei(h,2),[{mitte:0,L:16,teil:1}]);
});
test('Von Hand: Reihe, schieben, herausziehen, mitrücken; die lange Seite zuerst ändert nichts am Ort; Gespeichertes bleibt sauber',()=>{
  const r={land:'BW'},h=einfach();h.quer=Q.reihe(h,0,{n:2,b:4,t:1.5,s:.5});assert.deepEqual(h.quer.map(q=>q.x),[-4,4].map(x=>Math.sign(x)*h.quer[1].x));assert.equal(K.jeSeite(h.quer,0).n,2);assert.ok(h.quer.every(q=>q.t===1.5&&q.s===.5));assert.deepEqual(Q.reihe(h,1,{n:1}),[],'nicht am Giebel');
  K.schiebe(h,'quer',1,50,r);nah(h.quer[1].x,8-2-.3,.01,'bis zur Ecke');K.schiebe(h,'quer',1,0,r,1.25);nah(h.quer[1].t,2.75,1e-9);K.schiebe(h,'quer',1,0,r,-9);assert.equal(h.quer[1].t,0,'höchstens bis zur Fassade');
  // Wird das Haus schmaler oder flacher, passt sich das Querhaus an; auf dem Flachdach fällt es weg.
  const eng=K.nachziehen({...h,b:6,quer:[{seite:0,x:0,b:5.5,t:1,s:1}]},r);assert.equal(eng.quer.length,1);assert.ok(Q.mass(eng,eng.quer[0]).zf<=K.first(eng)+.005);assert.ok(eng.quer[0].b<5.5);assert.deepEqual(K.nachziehen({...h,dach:{form:'flach',neigung:0,first:'l'}},r).quer,[]);
  for(const dreh of [10,-35]){const q=haus({l:12,b:18,dreh,dach:{form:'sattel',neigung:45,first:'b'}});q.quer=[Q.passend(q,{seite:1,x:1.7,b:4,t:2,s:.5}),Q.passend(q,{seite:3,x:-2.2,b:3,t:0,s:1})];const w=K.laengs(q),ort=x=>x.quer.map(k=>K.mitte(Q.imPlan(x,k).p).map(v=>Math.round(v*1000)/1000).join()).sort();assert.equal(w.l,18);assert.deepEqual(ort(w),ort(q));nah(K.bgf(w,r),K.bgf(q,r),1e-6);nah(K.rauminhalt(w),K.rauminhalt(q),1e-6)}
  // Was jemand gerade ändert, geht vor: die Breite nimmt der Traufe etwas weg, oder die Traufe der Breite.
  const e=einfach();assert.deepEqual([Q.passend(e,{seite:0,x:0,b:8,t:1,s:2}),Q.passend(e,{seite:0,x:0,b:8,t:1,s:2},'b')].map(q=>[q.b,q.s]),[[6,2],[8,1]]);
  const gut=[{seite:0,x:0,b:4,t:1,s:0}],s=K.normal({...K.LEER(),varianten:[{id:'v1',name:'V',haeuser:[einfach([...gut,{seite:0,x:'a',b:1,t:1,s:0},{seite:7,x:0,b:1,t:1,s:0},{seite:0,x:0,b:0,t:1,s:0}])]}]}).varianten[0].haeuser[0];assert.deepEqual(s.quer,gut);
  assert.equal(Q.text([]),'');assert.equal(Q.text(gut),'ein Querhaus, 4,0 m breit');assert.equal(Q.text([{...gut[0],t:0},{...gut[0],t:0,b:3}]),'2 Zwerchhäuser');
});
test('Kennzahlen: Fenster zum Blick im Dachgeschoss, das Haus gegenüber kommt näher, die Suche setzt sie auf Wunsch',()=>{
  const r={land:'BY',nutzung:'WA',licht:2.3,blick:180,nord:0,breite:48,wohnung:95},F=feld({grundstuecke:[eck(0,0,24,60)]},{p:eck(2,2,22,58)}),k=l=>K.kennzahlen(l,F,r,{genau:false}),a=einfach([],{traufe:4,eg:.3}),q=[{seite:0,x:0,b:4,t:0,s:2}];
  nah(k([{...a,quer:q}]).blick-k([a]).blick,4,1e-6,'vier Meter Fenster im Dach');const b=einfach([],{id:'b',y:34}),nahe={...a,quer:[{seite:2,x:0,b:4,t:4,s:0}]};assert.ok(k([nahe,b]).verbauung>k([a,b]).verbauung+3);
  const g=feld({grundstuecke:[eck(0,0,30,34)]},{p:eck(4,6,26,28),th:7,gh:12}),v={hoehe:3,schritt:1,tief:12,gauben:false,balkone:false,je:{b1:{eg:.3,befreiung:0}}},R={...r,grz:.5,gfz:1.6,dachform:['sattel'],neigung:{min:40,max:40},blick:null},ohne=K.suche(g,R,v,{wichtig:{bgf:2}}),mit=K.suche(g,R,{...v,quer:true},{wichtig:{bgf:2}});
  assert.ok(ohne.vorschlaege.every(x=>!x.haeuser[0].quer?.length));assert.ok(mit.vorschlaege.some(x=>x.haeuser[0].quer?.length));mit.vorschlaege.forEach((x,i)=>{assert.ok(x.k.bgf>=ohne.vorschlaege[i].k.bgf-1e-6);assert.ok(K.pruefe(x.haeuser,g,R).every(p=>p.gut||p.offen))});
  const f=K.feldAus(K.LEER());assert.equal(K.vorgabenAus(K.LEER(),f.feld,f.regeln).quer,false,'nur auf Wunsch');assert.equal(K.vorgabenAus({...K.LEER(),vorgaben:{quer:true}},f.feld,f.regeln).quer,true);
});
test('Zeichnungen und Ausgaben zeigen sie: Plan, Ansicht von allen Seiten, Schnitt, Schatten, DXF, IFC als eigener Körper, Bericht',()=>{
  const r={land:'BY',nord:0,breite:48,blick:null,licht:2.3},F=feld({grundstuecke:[eck(-20,-20,60,60)]},{p:eck(-10,-10,50,50)}),h=haus({dreh:0,quer:[{seite:0,x:2,b:4,t:3,s:0},{seite:2,x:-1,b:4,t:0,s:1.2}]}),o={flaechen:[],haeuser:[h],feld:F,regeln:r},sauber=t=>assert.ok(!/NaN|undefined|Infinity/.test(t));
  const plan=B.lageplan(o);sauber(plan);assert.equal((plan.match(/class="mb-quer"/g)||[]).length,2);const zahl=x=>(x.match(/class="mb-seite/g)||[]).length;for(let von=5;von<360;von+=35)for(const steil of [15,32,60]){const a=B.ansicht({...o,von,steil});sauber(a);assert.ok(zahl(a)>=zahl(B.ansicht({...o,haeuser:[{...h,quer:[]}],von,steil})),'von '+von)}
  // Der Schnitt geht durch das Querhaus: 3 m weiter, vorn so hoch wie sein First.
  const zf=Q.mass(h,h.quer[0]).zf;nah(B.dachHoehe(h,...K.anSeite(h,0,2,-2)),zf,1e-9);assert.equal(B.dachHoehe(h,...K.anSeite(h,0,5,-2)),null);assert.equal(B.dachHoehe({...h,quer:[]},...K.anSeite(h,0,2,-2)),null);const s=B.schnitt(o),breit=x=>{const p=/class="mb-sumriss" d="([^"]+)"/.exec(x)[1].match(/-?[\d.]+ -?[\d.]+/g).map(q=>q.split(' ').map(Number));return Math.max(...p.map(q=>q[0]))-Math.min(...p.map(q=>q[0]))};sauber(s);nah(breit(s),15,.02);nah(breit(B.schnitt({...o,haeuser:[{...h,quer:[]}]})),12,.02);
  assert.equal(B.schatten([h],{hoehe:30,richtung:180},0,()=>100.6).length,3);
  const d=B.dxf({...o,versatz:[0,0]});sauber(d);assert.equal((d.match(/POLYLINE\r\n8\r\nTBA-QUERHAUS/g)||[]).length,2);assert.equal((d.match(/POLYLINE\r\n8\r\nTBA-HAUS/g)||[]).length,2,'Haus und Querhaus vor der Fassade');assert.equal((d.match(/POLYLINE\r\n8\r\nTBA-FIRST/g)||[]).length,3);
  const i=B.ifc({...o,zufall:(()=>{let x=1;return ()=>(x=(x*16807)%2147483647)/2147483647})(),zeit:new Date('2026-12-24T12:00:00Z')});sauber(i);assert.match(i,/Haus A Querhaus 1/);assert.match(i,/Haus A Zwerchhaus 2/);assert.equal((i.match(/IFCCLOSEDSHELL/g)||[]).length,3);
  assert.match(BL.beschreibe(h),/Haus A 20,0 × 12,0 m, Satteldach 40°, 2 Querhäuser, 4,0 m breit$/);assert.deepEqual(K.grundrisse(h).map(p=>Math.round(K.flaeche(p))),[240,12]);
});
