// Baukörper im Skizzenbuch, was sich ohne Browser prüfen lässt (23.12.2026): was die Hand mit dem Werkzeug meint, was aus alten Strichen wird,
// hin und zurück zwischen Papier und Plan, und dass das Haus dem Baurecht der Studie folgt. Alles erfunden. Zeichnen und Modell:
// tests/browser/office-skizzen-raum.chromium.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),K=require('../skizzen-kern.js'),M=require('../machbarkeit-kern.js'),R=require('../skizzen-raum.js');

// ---------- Ein erfundenes Hanggrundstück mit zwei Baufenstern ----------
const F=(id,art,p,o={})=>({id,art,name:'',von:'gezeichnet',p,...o}),Z=(id,art,wert,zahl,gilt='alle')=>({id,art,wert,zahl,gilt,stand:'bestaetigt',von:'ki',quelle:{name:'Bebauungsplan.pdf',seite:2,ziffer:'1.2',zitat:wert}});
const kasten=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const stand=(o={})=>M.normal({...M.LEER(),grundlage:{land:'BY',nord:0,breite:48.1,blick:180,gelaende:0},flaechen:[F('s','strasse',kasten(-6,34,66,42),{name:'Bergstraße'}),F('g1','grundstueck',kasten(0,0,30,34),{name:'101'}),F('g2','grundstueck',kasten(30,0,60,34),{name:'102'}),F('b1','baufenster',kasten(5,9,24,29),{name:'BF 1'}),F('b2','baufenster',kasten(36,9,55,29),{name:'BF 2'}),F('n','nachbar',kasten(70,12,82,24),{h:'514,00'}),F('h1','hoehe',[[0,34]],{z:'508,00'}),F('h2','hoehe',[[60,34]],{z:'508,00'}),F('h3','hoehe',[[30,0]],{z:'505,50'})],
  festsetzungen:[Z('r2','grz','0,4',.4),Z('r3','gfz','1,2',1.2),Z('r4','th','514,50 m ü. NN',514.5,'b1'),Z('r5','gh','518,00 m ü. NN',518,'b1'),Z('r8','dachform','Satteldach',null),Z('r9','neigung','30 bis 45°',null)],...o});
const st=stand(),{feld,regeln}=M.feldAus(st),r={M,feld,regeln,vorgaben:M.vorgabenAus(st,feld,regeln)},netz=R.netzAus(feld),lage={...R.lageAus({id:'x',titel:'Haus am Hang',state:st}),i:'lage',b:'b0',x:20,y:20,d:0},mm=p=>R.zuPapier(lage,p),plan=l=>l.map(q=>R.zuPlan(lage,q));

// ---------- Eine Hand: weiche Wellen, runde Ecken, ein Rest am Ende; aus einer festen Folge von Zufallszahlen ----------
let saat=1;const zuf=()=>{saat=(saat*1103515245+12345)%2147483648;return saat/2147483648},streu=()=>zuf()+zuf()+zuf()-1.5;
function hand(ecken,{welle=.6,ueber=0,luecke=0,offen=false}={}){
  const l=(offen?ecken:[...ecken,ecken[0]]).map(p=>[p[0]+streu()*welle*1.2,p[1]+streu()*welle*1.2]);if(!offen){const a=l.at(-2),b=l.at(-1),d=Math.hypot(b[0]-a[0],b[1]-a[1]),t=(d+ueber-luecke)/d;l[l.length-1]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
  const o=[],ph=zuf()*9;for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(d/1.2)),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d,am=welle*(.4+zuf()),f=.03+zuf()*.05;for(let k=i?1:0;k<=n;k++){const t=k/n,w=Math.sin(ph+t*d*f*6.28)*am*Math.sin(Math.PI*t);o.push([a[0]+(b[0]-a[0])*t+nx*w,a[1]+(b[1]-a[1])*t+ny*w,.5,0])}}
  for(let q=0;q<2;q++)for(let i=1;i+1<o.length;i++){o[i][0]=(o[i-1][0]+2*o[i][0]+o[i+1][0])/4;o[i][1]=(o[i-1][1]+2*o[i][1]+o[i+1][1])/4}return o;
}
let nr=0;const strich=(p,x={})=>({i:'s'+(++nr),a:'s',b:'b0',w:'feder',c:'#1b1c1e',g:.7,p:K.packe(p),...x});
const haus=(x=15,y=19)=>{const l=8+zuf()*11,b=7+zuf()*9;return {l,b,x:x+streu()*3,y:y+streu()*3}},ecken=h=>kasten(h.x-h.l/2,h.y-h.b/2,h.x+h.l/2,h.y+h.b/2);
const trifft=(t,h,was)=>{assert.ok(Math.abs(t.l*t.b/(h.l*h.b)-1)<.2,was+': '+t.l+' × '+t.b+' statt '+h.l.toFixed(1)+' × '+h.b.toFixed(1));assert.ok(Math.hypot(t.x-h.x,t.y-h.y)<1.1,was+': Mitte')};

test('Ganz herum, mit Lücke, drei Seiten, zwei Seiten oder nur die Diagonale: Es ist immer dasselbe Haus',()=>{
  for(let i=0;i<60;i++){
    saat=1000+i*77;const h=haus(),k=i%4,p=ecken(h),e=[...p.slice(k),...p.slice(0,k)];if(i%2)e.reverse();const E=e.map(mm);
    for(const [was,l] of [['ganz herum',hand(E,{ueber:zuf()*7})],['mit Lücke',hand(E,{luecke:zuf()*8})],['drei Seiten',hand(E,{offen:true})],['Diagonale',hand([E[0],E[2]],{offen:true})]]){const g=R.gemeint(plan(l),netz);assert.equal(g?.teile.length,1,was+' '+i);trifft(g.teile[0],h,was+' '+i)}
    const z=R.gemeint(plan(hand(E.slice(0,3),{offen:true,welle:.4})),netz);assert.equal(z?.teile.length,1);
  }
});

test('Gerade wird, was ungefähr gerade ist: an Grenzen und Baugrenzen, in halben Metern; frei gedreht bleibt gedreht',()=>{
  saat=5;const g=R.gemeint(plan(hand([[5.4,9.3],[19.8,9.1],[20.1,22.2],[5.2,21.9]].map(mm))),netz);assert.equal(g.w%(Math.PI/2),0);const t=g.teile[0],x0=t.x-t.l/2,y0=t.y-t.b/2;assert.ok(Math.abs(x0-5)<.01&&Math.abs(y0-9)<.01,'an die Baugrenzen gelegt: '+x0+', '+y0);assert.equal(t.l*2%1,0);assert.equal(t.b*2%1,0);
  const w=.5,c=Math.cos(w),e=Math.sin(w),schief=ecken({l:14,b:10,x:15,y:19}).map(([x,y])=>[15+(x-15)*c-(y-19)*e,19+(x-15)*e+(y-19)*c]),s=R.gemeint(plan(hand(schief.map(mm))),netz);assert.ok(Math.abs(s.w-w)<.06,'Winkel '+s.w);
  assert.deepEqual(R.angelegt({x:12.3,y:15.4,l:14,b:12,w:0},netz),{x:12,y:15});assert.deepEqual(R.angelegt({x:14.2,y:19.6,l:8,b:7,w:0},netz),{x:14.2,y:19.6},'weit weg bleibt, wo es ist');
});

test('Ein Winkel, ein T, ein U: mehrere Teile, zusammen so groß wie gezeichnet, und ein Gebäude ohne Abstand zu sich selbst',()=>{
  const FORM={L:[[0,0],[1,0],[1,.45],[.45,.45],[.45,1],[0,1]],T:[[0,0],[1,0],[1,.45],[.7,.45],[.7,1],[.3,1],[.3,.45],[0,.45]],U:[[0,0],[1,0],[1,1],[.7,1],[.7,.4],[.3,.4],[.3,1],[0,1]]};
  for(const [n,f] of Object.entries(FORM))for(let i=0;i<20;i++){saat=50+i*31;const p=f.map(q=>[5+q[0]*18,10+q[1]*18]),g=R.gemeint(plan(hand(p.map(mm))),netz),s=g.teile.reduce((a,t)=>a+t.l*t.b,0);assert.ok(g.teile.length>1&&g.teile.length<5,n);assert.ok(Math.abs(s/R.flaeche(p)-1)<.14,n+' '+s)}
  const d=K.dokument();K.schritt(d,['+',{...lage}],1);for(const [i,t] of [{x:10,y:18,l:8,b:16},{x:18,y:14,l:8,b:8}].entries())K.schritt(d,['+',{i:'e'+i,...R.ding(lage,t,0,{b:'b0',t:'A',g:1,dach:'sattel',n:32,first:'l',gr:'x'})}],1);
  const hs=R.haeuser(d,lage,r);assert.ok(hs[0].gruppe&&hs[0].gruppe===hs[1].gruppe);assert.equal(M.pruefe(hs,feld,regeln).filter(p=>p.art==='abstand').length,0);
  K.schritt(d,['~','e1',R.ding(lage,{x:20,y:14,l:8,b:8},0)],2);const zwei=R.haeuser(d,lage,r);assert.equal(zwei[0].gruppe,undefined);assert.equal(M.pruefe(zwei,feld,regeln).filter(p=>p.art==='abstand').length,1);
});

// Seit dem 24.12.2026 darf ein Baukörper schräge Seiten haben: Ein Dreieck, mit dem Werkzeug gezeichnet, ist einer (tests/office-skizzen-schraeg.test.mjs).
test('Was kein Haus ist, wird keins: ein Strich, ein Baum, eine Notiz',()=>{
  saat=3;const rund=(rr,k=0)=>Array.from({length:70},(_,i)=>{const [x,y]=mm([14,18]),a=i/69*6.4,q=rr+k*Math.abs(Math.sin(a*5));return [x+q*Math.cos(a),y+q*Math.sin(a),.5,0]});
  for(const [was,l] of [['Strich',hand([[6,12],[22,12]].map(mm),{offen:true})],['Baum',rund(20)],['Baumkrone',rund(20,4)],['Punkt',[[80,80,.5,0]]]])assert.equal(R.gemeint(plan(l),netz),null,was);
  assert.deepEqual(R.ausStrichen(lage,[strich(rund(20)),{a:'t',t:'III',x:10,y:10,g:4,i:'t'}],netz),[]);
});

test('«Als Baukörper»: aus Strichen im eigenen Stil, mit First, Graten und römischen Ziffern; eine Schraffur bleibt eine Schraffur',()=>{
  const E=ecken({l:16,b:11,x:14,y:18}),z=(a,b)=>strich(hand([a,b].map(mm),{offen:true})),umriss=()=>strich(hand(E.map(mm))),lies=l=>R.ausStrichen(lage,l,netz);
  for(let i=0;i<25;i++){
    saat=300+i*13;
    // Vier Linien, die an den Ecken überlaufen, in beliebiger Reihenfolge und Richtung
    const vier=E.map((p,k)=>{const q=E[(k+1)%4],n=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/n,(q[1]-p[1])/n],m=.6+zuf()*1.2,l=[[p[0]-u[0]*m,p[1]-u[1]*m],[q[0]+u[0]*m,q[1]+u[1]*m]];return z(...(zuf()>.5?l:l.reverse()))}).sort(()=>zuf()-.5),v=lies(vier);assert.equal(v.length,1);trifft(v[0].t,{l:16,b:11,x:14,y:18},'vier Linien');assert.equal(v[0].quelle.length,4);
    const f=lies([umriss(),z([6.4,18],[21.6,18])]);assert.deepEqual([f[0].will.dach,f[0].will.first,f[0].quelle.length],['sattel','l',2]);
    const w=lies([umriss(),z([11.5,18],[16.5,18]),z(E[0],[11.5,18]),z(E[3],[11.5,18]),z(E[1],[16.5,18]),z(E[2],[16.5,18])]);assert.deepEqual([w[0].will.dach,w[0].quelle.length],['walm',6]);
    const I=(x,g=9)=>{const [a,b]=mm([x,20]);return strich(hand([[a,b],[a+streu()*.6,b+g]],{offen:true,welle:.15}))},V=(x,g=9)=>{const [a,b]=mm([x,20]);return strich(hand([[a,b],[a+3.4,b+g],[a+6.8,b]],{offen:true,welle:.15}))};
    assert.equal(lies([umriss(),I(12),I(13),I(14)])[0].will.g,3);assert.equal(lies([umriss(),I(12),V(13)])[0].will.g,4);assert.equal(lies([umriss(),V(12),I(14.4)])[0].will.g,6);
  }
  saat=9;const schraffur=[umriss()];for(let k=-9;k<15;k+=1.5){const a=[Math.max(6,6+k),12.5+Math.max(0,-k)],n=Math.min(22-a[0],23.5-a[1]);if(n>1)schraffur.push(z(a,[a[0]+n,a[1]+n]))}const s=lies(schraffur);assert.equal(s.length,1);assert.deepEqual(s[0].will,{});assert.equal(s[0].quelle.length,1,'die Schraffur bleibt liegen');
  assert.deepEqual([R.ausText('III+D'),R.ausText('2 Geschosse, SD 35°'),R.ausText('FD'),R.ausText('Garten')],[{g:3},{g:2,dach:'sattel',n:35},{dach:'flach'},{}]);
});

test('Vom Papier zum Plan und zurück, auch wenn der Lageplan gedreht oder in einem anderen Maßstab liegt',()=>{
  for(const x of [lage,{...lage,d:.4},{...lage,w:lage.w/2.5,v:lage.v/2.5,massstab:500}]){const t={x:12.5,y:17.25,l:14.2,b:9.6},e=R.ding(x,t,.2),m=R.mass(x,e);for(const k of ['x','y','l','b'])assert.ok(Math.abs(m[k]-t[k])<.02,k+' '+m[k]);assert.ok(Math.abs(m.w-.2)<1e-4);const p=R.zuPlan(x,R.zuPapier(x,[3.3,7.7]));assert.ok(Math.abs(p[0]-3.3)<1e-9&&Math.abs(p[1]-7.7)<1e-9)}
  // Ein Ding wie jedes andere: messen, treffen, mit dem Lasso versetzen
  const e={i:'e',...R.ding(lage,{x:12,y:18,l:14,b:10},0)},k=K.ausmass(e);assert.ok(Math.abs(k[2]-k[0]-71)<.01);assert.equal(K.getroffen(e,[e.x+e.w/2,e.y+e.v/2],0),true);assert.equal(K.getroffen(e,[e.x-3,e.y],1),false);const q=K.versetzt(e,K.um(e.x+e.w/2,e.y+e.v/2,1,Math.PI/2));assert.deepEqual([q.w,q.v],[70,50]);assert.ok(Math.abs(q.d-Math.PI/2)<1e-4);
  // Ohne Lageplan gilt der Maßstab der Skizze, ohne Maßstab gibt es keinen Grund.
  const d=K.dokument();assert.equal(R.grund(d),null);K.schritt(d,['s',{massstab:100}],1);const g=R.grund(d);assert.equal(g.art,'frei');assert.equal(R.mmJeMeter(g),10);assert.equal(R.mass(g,{x:0,y:0,w:120,v:80,d:0}).l,12);
});

test('Ein neues Haus hält ein, was an seiner Stelle gilt; wer mehr will, sieht, was dagegen steht',()=>{
  const t={x:14,y:19,l:15,b:12,w:0},v=R.vorschlag(t,r);assert.deepEqual(v,{dach:'sattel',n:32,first:'l',g:2});const h=R.haus(t,{i:'e',...v},r);assert.equal(h.bf,'b1');assert.ok(M.pruefe([h],feld,regeln).every(p=>p.gut||p.offen));
  // Fehlt für die Geschosse nur wenig, werden sie etwas niedriger, nicht das Haus unzulässig.
  const eng=stand({festsetzungen:[Z('r4','th','513,10 m ü. NN',513.1,'b1'),Z('r8','dachform','Satteldach',null),Z('r9','neigung','30 bis 45°',null)]}),f2=M.feldAus(eng),r2={M,feld:f2.feld,regeln:f2.regeln,vorgaben:M.vorgabenAus(eng,f2.feld,f2.regeln)},n=R.haus(t,{...v},r2);assert.ok(n.hoehe<3&&n.hoehe>=2.75,'Geschosshöhe '+n.hoehe);assert.ok(n.traufe<=513.1);assert.equal(R.haus(t,{...v,hg:3},r2).hoehe,3,'wer sie festlegt, behält sie');
  const drei=R.rechne([R.haus(t,{i:'e',t:'A',...v,g:3},r)],r);assert.ok(drei.schlecht.some(p=>p.art==='th'));assert.ok(drei.k.bgf>400);
  assert.equal(R.vorschlag({x:10,y:12,l:6,b:6,w:0},r).g,1,'eine Garage hat ein Geschoss');assert.equal(R.vorschlag(t,null).g,2);assert.equal(R.vorschlag(t,r,{g:4,dach:'flach'}).g,4);
  const d=K.dokument();assert.equal(R.freierName(d,'b0'),'A');K.schritt(d,['+',{i:'e',b:'b0',...R.ding(lage,t,0,{t:'A',g:1})}],1);assert.equal(R.freierName(d,'b0'),'B');assert.equal(R.freierName(d,'andere'),'A');
});

test('Der Lageplan: Grundstück, Nachbarn, Straßen in ihren Koordinaten, am Rand beschnitten, klein gespeichert',()=>{
  const u=R.lageAus({id:'x',titel:'Haus am Hang',state:st});assert.equal(u.massstab,200);assert.equal(R.mmJeMeter(u),5);assert.equal(u.name,'Lageplan · Haus am Hang');assert.ok(u.f.every(([,,,p])=>p.every((n,i)=>n>=0&&n<=u.geo[i%2?3:2]*100)));assert.deepEqual(u.f.map(f=>f[0]),['strasse','nachbar','grundstueck','grundstueck','baufenster','baufenster']);assert.ok(JSON.stringify(u).length<1200);
  assert.equal(R.lageAus({id:'x',state:M.LEER()}),null,'ohne Grundstück und Baufenster kein Lageplan');assert.equal(R.lageAus({id:'x',state:stand({flaechen:[F('g','grundstueck',kasten(0,0,220,180))]})}).massstab,500);
});
