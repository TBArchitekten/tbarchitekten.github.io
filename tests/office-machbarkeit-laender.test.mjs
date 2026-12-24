// Machbarkeit (24.12.2026): Abstandsflächen und Vollgeschosse nach der Bauordnung jedes Landes, von Hand nachgerechnet, und dieselben Tiefen noch
// einmal Punkt für Punkt aus der Hülle. Erfundene Häuser, keine Netzaufrufe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../machbarkeit-kern.js'),O=require('../machbarkeit-ort.js'),nah=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,(m||'')+' '+a+' ≈ '+b),tan=w=>Math.tan(w*Math.PI/180);
// 12 × 10 m, First längs, Traufe 6,50 m über dem Gelände. Drei Wohnungen: also nie «klein».
const haus=(o={},w=40)=>({id:'h',name:'Haus',bf:'b1',x:0,y:0,l:12,b:10,dreh:0,eg:.3,gelaende:0,hoehe:3,gg:false,dach:{form:'sattel',neigung:w,first:'l'},traufe:6.5,anbau:null,wohnungen:3,...o});
const tiefen=(h,land,mehr={})=>{const l=K.abstandsflaechen(h,{land,...mehr}).filter(a=>!a.still&&a.teil==='haus');return {traufe:l.find(a=>a.seite===0).tiefe,giebel:l.find(a=>a.seite===1).tiefe,l}};

test('Jedes Land hat seine Bauordnung: Name, Fundstelle mit Stand und ein Satz, wie gerechnet wird; nur ohne Land gilt das Muster',()=>{
  assert.deepEqual(Object.keys(K.LAND).filter(k=>k!=='andere').sort(),Object.keys(O.LAENDER).sort());
  for(const [k,L] of Object.entries(K.LAND)){assert.equal(!!L.muster,k==='andere',k);if(k==='andere')continue;assert.equal(L.name,O.LAENDER[k]);assert.match(L.quelle,/^(§§?|Art\.) \d+.* (BauO|LBO|BayBO|BbgBO|BremLBO|HBauO|HBO|LBauO|NBauO|SächsBO|ThürBO).*(\d\d\.\d\d\.20\d\d|2018)/,k);assert.match(L.satz,/^(0,4 H, mindestens (3|2,50) m|Feste Tiefen)/,k);assert.ok(L.satz.length<330,k)}
});
test('Dach 40°, Traufe 6,50 m: was Traufwand und Giebel in jedem Land verlangen',()=>{
  const d=5*tan(40),T=6.5,F=T+d,drittel=.4*(T+d/3),spitze=.4*F;
  for(const [land,traufe,giebel] of [['SN',drittel,spitze],['ST',drittel,spitze],['HB',drittel,spitze],['HH',drittel,spitze],['andere',drittel,spitze],['BY',drittel,spitze],
    ['BE',3,spitze],['BB',3,spitze],['TH',3,spitze],['SH',3,spitze],['NW',3,drittel],['SL',3,drittel],['RP',3,drittel],['BW',2.6,.4*(T+d/4)],
    ['HE',2.6,Math.floor(.4*(T+d/2)*10)/10],['NI',3,Math.floor(.4*(T+d*(1-6/10))*10)/10],['MV',3,3]]){
    const t=tiefen(haus(),land);nah(t.traufe,traufe,1e-6,land+' Traufe');nah(t.giebel,giebel,1e-6,land+' Giebel');
  }
});
test('Steile Dächer: über 45° zählt ein Teil, über 70° alles; wo jeder Punkt für sich zählt, erst über 68°',()=>{
  const T=6.5,d=5*tan(50);for(const [land,x] of [['NW',.4*(T+d/3)],['SL',.4*(T+d/3)],['RP',.4*(T+d/3)],['HE',Math.floor(.4*(T+d/3)*10)/10],['SH',.4*(T+d/4)],['BE',3],['BB',3],['TH',3],['NI',3]])nah(tiefen(haus({},50),land).traufe,x,1e-6,land+' 50°');
  const s=5*tan(72);for(const land of ['NW','SL','RP','SH','SN','ST','HB'])nah(tiefen(haus({},72),land).traufe,.4*(T+s),1e-6,land+' 72°');for(const land of ['BE','BB','TH'])nah(tiefen(haus({},72),land).traufe,.4*(T+s)-5,1e-6,land+': der First steht 5 m hinter der Wand');
});
test('Gebiete: Gewerbe 0,2 H, in Rheinland-Pfalz 0,25 H; Kerngebiet in Nordrhein-Westfalen 0,25 H',()=>{
  const h=haus({traufe:20,dach:{form:'flach',neigung:0,first:'l'}});for(const [land,n,x] of [['NW','GE',4],['NW','MK',5],['NW','WA',8],['RP','GI',5],['HE','GE',4],['SN','GE',4],['NI','GE',4],['HH','GE',4],['TH','MK',8]])nah(tiefen(h,land,{nutzung:n}).traufe,x,1e-6,land+' '+n);
});
test('Kleine Häuser: zwei Wohnungen, 400 m², drei Geschosse, dann genügen 3 m; nicht in Hamburg, Hessen, Niedersachsen und Rheinland-Pfalz',()=>{
  const klein=haus({wohnungen:2,traufe:7.5},45);
  for(const land of ['BE','BB','HB','NW','SL','SN','ST','SH','TH','andere']){const t=tiefen(klein,land);assert.equal(t.traufe,3,land);assert.equal(t.giebel,3,land);assert.equal(K.abstandsflaechen(klein,{land}).filter(a=>a.teil==='giebel').length,0,land+': kein Dreieck darüber')}
  for(const land of ['HH','HE','NI','RP','BY','BW'])assert.ok(tiefen(klein,land).giebel>3.2,land);
  assert.ok(tiefen({...klein,wohnungen:3},'SN').giebel>4.9,'drei Wohnungen');assert.ok(tiefen({...klein,l:20,wohnungen:2},'SN').giebel>4.9,'über 400 m²');assert.ok(tiefen({...klein,traufe:9.6,wohnungen:2},'SN').traufe>3.8,'der oberste Fußboden über 7 m');
  assert.ok(tiefen({...klein,gruppe:'g'},'SN').giebel>4.9,'mehrere Baukörper, die zusammen ein Haus sind');assert.ok(tiefen(klein,'SN',{nutzung:'GE'}).giebel===3,'0,2 H, mindestens 3 m');
  const k=K.hausklasse(klein,{land:'SN'});assert.deepEqual([k.klasse,k.we,k.geschosse],[1,2,3]);assert.equal(K.hausklasse(klein,{land:'SN'},{frei:false}).klasse,2);
});
test('Mecklenburg-Vorpommern: 3, 4 oder 5 m nach der Gebäudeklasse, gleich wie hoch die Wand ist',()=>{
  const f=(traufe,we=6)=>tiefen(haus({l:20,b:12,traufe,wohnungen:we,dach:{form:'flach',neigung:0,first:'l'}}),'MV').traufe;assert.equal(f(9.6),3,'oberster Fußboden 6,30 m');assert.equal(f(12.6),4,'9,30 m');assert.equal(f(18.6),5,'über 13 m');assert.equal(f(12.6,1),5,'eine Einheit über 400 m²');
});
test('Gauben: in vier Ländern zählen sie erst über der halben Wandbreite, in Hessen ab einem Fünftel; sonst sind sie eine eigene Wand',()=>{
  const g=(b,n=2,u=1)=>haus({gauben:Array.from({length:n},(_,i)=>({seite:0,x:-3+6*i,b,s:1.6,u,art:'flach'}))}),d=5*tan(40),T=6.5;
  for(const [land,a] of [['NW',1/3],['SL',1/3],['RP',1/3],['SH',1/4]]){assert.equal(tiefen(g(2.5),land).traufe,3,land+' 5 von 12 m');nah(tiefen(g(3.2),land).traufe,.4*(T+d*a),1e-6,land+' 6,40 von 12 m');assert.equal(K.abstandsflaechen(g(3.2),{land}).filter(x=>x.teil==='gaube').length,0,land);assert.equal(K.abstandsflaechen(g(3.2,2,0),{land}).filter(x=>x.teil==='gaube').length,2,land+': bündig mit der Fassade ist sie Wand')}
  const m=K.gaubeMass(g(2),g(2).gauben[0]),hoch=m.zf-m.z0;assert.equal(tiefen(g(1.1),'HE').traufe,2.6,'bis zu einem Fünftel');nah(tiefen(g(2),'HE').traufe,Math.floor(.4*(T+hoch/3)*10)/10,1e-6,'ein Drittel ihrer Höhe');assert.equal(K.abstandsflaechen(g(2),{land:'HE'}).filter(x=>x.teil==='gaube').length,0);assert.equal(K.abstandsflaechen(g(3.2),{land:'HE'}).filter(x=>x.teil==='gaube').length,2,'über der halben Breite eine Wand');assert.equal(K.abstandsflaechen(g(1.1,2,.5),{land:'HE'}).filter(x=>x.teil==='gaube').length,2,'höchstens 0,50 m zurück');
  for(const land of ['SN','BE','BB','TH','NI','HB','HH','ST'])assert.equal(K.abstandsflaechen(g(1.5),{land}).filter(x=>x.teil==='gaube').length,2,land);
});
test('Rheinland-Pfalz: Ein kleiner Giebel zählt nicht, außer eine Gaube steht dicht daran; Niedersachsen: ohne die Spitze bis 6 m Breite',()=>{
  const h=haus({b:8,traufe:8},40);assert.ok(4*tan(40)<4);nah(tiefen(h,'RP').giebel,3.2,1e-6);nah(tiefen({...h,gauben:[{seite:0,x:4,b:2,s:1.4,u:.5,art:'flach'}]},'RP').giebel,.4*(8+4*tan(40)/3),1e-6);nah(tiefen(haus({b:8,traufe:8},50),'RP').giebel,.4*(8+4*tan(50)/3),1e-6,'höher als 4 m');
  const n=K.abstandsflaechen(haus({b:6,traufe:9}),{land:'NI'}).filter(a=>a.teil==='giebel');assert.equal(n.length,0,'ganz unter 6 m');const w=K.abstandsflaechen(haus({b:12,traufe:9},45),{land:'NI'}),a=w.find(x=>x.seite===1&&x.teil==='haus'),flach=a.umriss.filter(p=>Math.abs(p[0]-6-a.tiefe)<1e-6).map(p=>p[1]);nah(a.tiefe,Math.floor(.4*(9+6*.5)*10)/10,1e-6);nah(Math.abs(flach[0]-flach[1]),6,1e-6,'oben 6 m breit');
});
test('Niedersachsen misst auch um die Ecke, und zwischen zwei Häusern gilt der Abstand in jedem Winkel',()=>{
  const h=haus({traufe:10,dach:{form:'flach',neigung:0,first:'l'}}),l=K.abstandsflaechen(h,{land:'NI'}),e=l.filter(a=>a.teil==='ecke');assert.equal(e.length,4);for(const a of e){nah(Math.max(...a.p.map(p=>Math.hypot(p[0]-a.p[0][0],p[1]-a.p[0][1]))),4,1e-6);nah(K.flaeche(a.p),Math.PI*16/4,.35);assert.ok(!K.innen(K.mitte(a.p),K.ecken(h),-.01))}
  // Eine Grenze quer zur Hausecke, 3 m davor: nach dem Muster frei, in Niedersachsen fehlt 1 m.
  const c=[6,5],s=Math.SQRT1_2,g=[[-60,-60],[c[0]+s*3+60,-60],[c[0]+s*3+60,c[1]+s*3-60],[c[0]+s*3-60,c[1]+s*3+60],[-60,c[1]+s*3+60]].filter(Boolean),fehlt=land=>Math.max(...K.abstandsflaechen(h,{land}).map(a=>K.aufGrundstueck(a.p,[g])));
  assert.ok(fehlt('SN')<=.05,'Muster '+fehlt('SN'));nah(fehlt('NI'),1,.06);
  const quer=[haus({traufe:10,dach:{form:'flach',neigung:0,first:'l'}}),haus({traufe:10,x:13.5,y:9,dreh:90,dach:{form:'flach',neigung:0,first:'l'}})],ueber=land=>K.ueberdeckung(K.abstandsflaechen(quer[0],{land}).filter(a=>a.seite===1),K.abstandsflaechen(quer[1],{land}).filter(a=>a.seite===3));void ueber;
  const p=[{n:[1,0],p:[[0,0],[2,0],[2,2],[0,2]]}],q=[{n:[0,1],p:[[1,1],[3,1],[3,3],[1,3]]}];assert.equal(K.ueberdeckung(p,q),0,'senkrecht zueinander');nah(K.ueberdeckung(p.map(x=>({...x,winkel:90})),q),1,1e-6);
});
test('Vollgeschosse: Anteil, lichte Höhe und Keller nach Landesrecht',()=>{
  // Dachgeschoss mit 2,30 m auf 70 % der Fläche: ab zwei Dritteln voll, ab drei Vierteln nicht.
  const w=45,b=10,ueber=.8,h=haus({traufe:6.3+ueber},w),breite=b-2*(2.3-ueber)/tan(w);nah(breite/b,.7,1e-9);const dg=(x,land)=>K.ebenen(x,{land}).find(e=>e.ebene===2),voll=land=>dg(h,land).voll;
  for(const land of ['BE','HB','HH','MV','NI','SN','ST','TH','BY','BB'])assert.equal(voll(land),true,land);for(const land of ['NW','RP','SL','SH','HE','BW'])assert.equal(voll(land),false,land);
  const klein=haus({traufe:6.3+.2},35);assert.equal(dg(klein,'BB').voll,true,'Brandenburg: jedes nutzbare Geschoss');assert.equal(dg(klein,'BE').voll,false);const spitz=K.ebenen(h,{land:'BB'}).find(e=>e.ebene===3);assert.deepEqual([spitz.raum,spitz.voll],[false,false],'der Spitzboden ist keines');
  // 2,20 m in Niedersachsen: hier 67,6 % der Fläche, mit 2,30 m wären es 65,6 %.
  const n=haus({traufe:6.3+.58},45);nah((10-2*(2.3-.58))/10,.656,1e-9);assert.equal(dg(n,'NI').voll,true);assert.equal(dg(n,'SN').voll,false);
  const keller=(land,oben)=>K.ebenen(haus({gg:true,eg:oben}),{land})[0].voll;assert.deepEqual([keller('SN',1.5),keller('NW',1.5),keller('ST',1.5),keller('NW',1.7),keller('SN',1.3)],[true,false,false,true,false]);
});
test('Balkone: wie tief und wie nah, ohne zu zählen',()=>{
  const b=(land,o,feld=null)=>K.abstandsflaechen(haus({balkone:[{seite:0,x:0,b:3.8,t:1.5,ebenen:[1],...o}]}),{land},feld).filter(a=>a.teil==='balkon').length>0;
  for(const land of ['NW','HB','TH'])assert.deepEqual([b(land,{t:1.6}),b(land,{t:1.7})],[false,true],land);assert.deepEqual([b('BB',{t:2,b:5}),b('BB',{t:2,b:5.2}),b('SN',{t:1.6}),b('SN',{b:4.2})],[false,true,true,true]);
  const feld=y=>({grundstuecke:[[[-30,y],[30,y],[30,40],[-30,40]]],oeffentlich:[]});assert.equal(b('SN',{},feld(-5-1.5-2)),false);assert.equal(b('HH',{},feld(-5-1.5-2)),true,'Hamburg: 2,50 m');assert.equal(b('HH',{},feld(-5-1.5-2.5)),false);
  // Niedersachsen: Der Balkon darf seinen eigenen Abstand um 1,50 m unterschreiten, höchstens um ein Drittel.
  const n=K.abstandsflaechen(haus({balkone:[{seite:0,x:0,b:3.8,t:1.5,ebenen:[1]}]}),{land:'NI'}).filter(a=>a.teil==='balkon');assert.equal(n.length,3);nah(n[0].tiefe,2,1e-6);nah(K.abstandsflaechen(haus({balkone:[{seite:0,x:0,b:4.5,t:1.5,ebenen:[1]}]}),{land:'NI'}).find(a=>a.teil==='balkon').tiefe,3,1e-6,'breiter als ein Drittel');
});
test('Wo jeder Punkt zählt: dieselben Tiefen noch einmal aus vielen Punkten der Hülle',()=>{
  for(const land of ['BE','BB','TH'])for(const w of [15,30,45,55,65,70,75])for(const form of ['sattel','walm'])for(const traufe of [5,8,11]){
    const h=haus({l:14,b:9,traufe,dach:{form,neigung:w,first:'l'}},w),t=tiefen(h,land),m={0:0,1:0};
    for(let x=-7;x<=7.0001;x+=.05)for(let y=-4.5;y<=4.5001;y+=.05){const z=K.hoeheAn({p:K.ecken(h),h},x*.99999,y*.99999);m[0]=Math.max(m[0],.4*z-(4.5+y));m[1]=Math.max(m[1],.4*z-(7-x))}
    nah(t.traufe,Math.max(3,m[0]),.03,land+' '+form+' '+w+'° Traufe');nah(t.giebel,Math.max(3,m[1]),.03,land+' '+form+' '+w+'° Giebel');
  }
});
