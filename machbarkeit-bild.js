/* TBA Office · Machbarkeit, die Zeichnungen (22.12.2026, Claude): Lageplan und Ansicht als SVG, mit den Farben des Office und in
   der Art der eigenen Studien des Büros: weiße Baukörper, graue Dächer, grüne Abstandsflächen, das Gelände als Fläche. Dazu der
   Vergleich als Punktbild, der Schatten auf dem Boden und die Ausgabe als DXF und IFC. Zeichnet nur, rechnet in machbarkeit-kern.js.
   Im Browser window.TBA_MB_BILD, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null),Q=K.quer,RAD=Math.PI/180;
// Alle Ecken eines Hauses im Plan, auch die eines Querhauses vor der Fassade
const alleEcken=h=>[...K.ecken(h),...(h.quer||[]).flatMap(q=>Q.grund(h,q)||[])];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),f=n=>(Math.round(n*100)/100).toString();
const pfad=(p,zu=true)=>p.map((q,i)=>(i?'L':'M')+f(q[0])+' '+f(-q[1])).join('')+(zu?'Z':'');
// Abstandsflächen: übereinander bleibt es eine Fläche, die Umrisse liegen darüber.
const gruen=l=>'<g class="mb-abstand">'+l.map(x=>'<path d="'+x+'"/>').join('')+'</g><g class="mb-abstand-l">'+l.map(x=>'<path d="'+x+'"/>').join('')+'</g>';
const grau=n=>'color-mix(in srgb,var(--m-ink) '+n+'%,var(--m-paper))';

// ---------- Schatten ----------
// Der Schatten eines Baukörpers auf dem Boden: die Ecken von First, Traufe und Fuß entlang der Sonne geworfen, davon die Hülle.
function huelle(p){const l=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const s=[];for(const c of q){while(s.length>1&&x(s.at(-2),s.at(-1),c)<=0)s.pop();s.push(c)}s.pop();return s};return [...h(l),...h([...l].reverse())]}
function koerperPunkte(h){
  const e=K.ecken(h),t=h.traufe,o=K.first(h),out=e.map(p=>[p[0],p[1],t]);
  if(h.dach.form!=='flach'){const lang=h.dach.first==='l',halb=lang?h.l/2:h.b/2,ein=h.dach.form==='walm'?Math.min(halb,K.spanne(h)/2):0,r=lang?[[-halb+ein,0],[halb-ein,0]]:[[0,-halb+ein],[0,halb-ein]];for(const q of r){const [x,y]=K.drehe([[h.x+q[0],h.y+q[1]]],h.dreh,[h.x,h.y])[0];out.push([x,y,o])}}
  return out;
}
function schatten(haeuser,sonne,nord,boden){
  if(sonne.hoehe<=3)return [];const d=K.richtung(sonne.richtung,nord),w=1/Math.tan(sonne.hoehe*RAD);
  const wirf=(pts,p)=>huelle([...p,...pts.map(([x,y,z])=>{const l=Math.min(120,Math.max(0,z-boden(x,y))*w);return [x-d[0]*l,y-d[1]*l]})]);
  // Ein schräger Umriss kann einen Hof haben: Dann wirft jede Wand für sich.
  return haeuser.flatMap(h=>{if(h.um){const e=K.ecken(h);return [e,...e.map((a,i)=>{const b=e[(i+1)%e.length];return wirf([[...a,h.traufe],[...b,h.traufe]],[a,b])})].filter(p=>p.length>2)}const an=K.anbauEcken(h);return [wirf(koerperPunkte(h),K.ecken(h)),...(an?[wirf(an.map(p=>[p[0],p[1],K.unten(h)+h.anbau.geschosse*h.hoehe]),an)]:[]),...anbauten(h,null,boden).flatMap(x=>x.teil!=='balkon'?[wirf(x.f.filter(q=>q.art!=='unten').flatMap(q=>q.p),[])]:x.platten.map(q=>wirf(x.p.flatMap(c=>[[...c,q.z],[...c,q.z+K.BRUESTUNG]]),[])))]}).filter(p=>p.length>2);
}

// ---------- Lageplan ----------
const FLAECHE=Object.freeze({grundstueck:'Grundstück',baufenster:'Baufenster',zone:'Zone mit eigener Höhe',strasse:'Straße, öffentlich',gewaesser:'Wasser',gruen:'Grünfläche',nachbar:'Nachbarhaus',weg:'Weg',hoehe:'Höhenpunkt'});
/* Wo ein Name stehen kann: möglichst weit weg vom Rand und von dem, was sonst noch beschriftet ist. */
function platz(p,meiden=[]){
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let best=null,wert=-1;
  for(let i=1;i<16;i++)for(let j=1;j<16;j++){const c=[x0+(x1-x0)*i/16,y0+(y1-y0)*j/16];if(!K.innen(c,p,0)||meiden.some(m=>K.innen(c,m,0)))continue;const w=Math.min(K.amRand(c,p),...meiden.map(m=>K.amRand(c,m)))-Math.abs(i-8)*.01;if(w>wert){wert=w;best=c}}
  const c=best||K.mitte(p);return [c[0],-c[1]];
}
// Eine Gaube von oben: ihr Umriss auf dem Dach und, beim Giebel, ihr First.
function gaubeImPlan(h,g){
  const m=K.gaubeMass(h,g);if(!m)return null;const a=g.x-g.b/2,b=g.x+g.b/2,q=(x,u)=>K.anSeite(h,g.seite,x,u);
  return g.art==='giebel'?{p:[q(a,m.u),q(b,m.u),q(b,m.ue),q(g.x,m.u1),q(a,m.ue)],first:[q(g.x,m.u),q(g.x,m.u1)]}:{p:[q(a,m.u),q(b,m.u),q(b,m.u1),q(a,m.u1)]};
}
function hausImPlan(h,o={}){
  const quer=(h.quer||[]).map(q=>Q.imPlan(h,q)).filter(Boolean),e=K.ecken(h),an=K.anbauEcken(h),lang=h.dach.first==='l',halb=lang?h.l/2:h.b/2,sp=K.spanne(h)/2,ein=h.dach.form==='walm'?Math.min(halb,sp):0,l=(a,b)=>{const p=K.drehe([[h.x+a[0],h.y+a[1]],[h.x+b[0],h.y+b[1]]],h.dreh,[h.x,h.y]);return '<path d="'+pfad(p,false)+'" class="mb-first"/>'};
  let dach='';if(h.dach.form!=='flach'){const a=lang?[-halb+ein,0]:[0,-halb+ein],b=lang?[halb-ein,0]:[0,halb-ein];dach+=l(a,b);if(ein)for(const [r,s] of [[a,-1],[b,1]])for(const q of [-1,1])dach+=l(r,lang?[s*halb,q*sp]:[q*sp,s*halb])}
  return '<g class="mb-haus'+(o.gewaehlt?' gewaehlt':'')+'" data-haus="'+esc(h.id)+'">'+(h.balkone||[]).map(b=>'<path d="'+pfad(K.balkonEcken(h,b))+'" class="mb-balkon"/>').join('')+(an?'<path d="'+pfad(an)+'" class="mb-anbau"/>':'')+'<path d="'+pfad(e)+'" class="mb-koerper"/>'+quer.map(q=>'<path d="'+pfad(q.p)+'" class="mb-quer"/><path d="'+pfad(q.wand,false)+'" class="mb-koerper mb-offen"/>').join('')+(o.zone||[]).map(p=>'<path d="'+pfad(p)+'" class="mb-ueber"/>').join('')+dach+quer.map(q=>'<path d="'+pfad(q.kehle,false)+'" class="mb-first"/><path d="'+pfad(q.first,false)+'" class="mb-first"/>').join('')+(h.gauben||[]).map(g=>{const q=gaubeImPlan(h,g);return q?'<path d="'+pfad(q.p)+'" class="mb-gaube"/>'+(q.first?'<path d="'+pfad(q.first,false)+'" class="mb-first"/>':''):''}).join('')+'</g>';
}
/* o: {flaechen,haeuser,feld,regeln,abstand,schatten:[poly],auswahl,bild:{href,breite,hoehe,x,y,dreh},kataster:[{p,nr}],karte:{href,x,y (oben links),b},beschriftet,klein} */
function plan(o){
  const fl=o.flaechen||[],reihe=['gewaesser','gruen','strasse','weg','grundstueck','nachbar','baufenster','zone','hoehe'],sort=[...fl].sort((a,b)=>reihe.indexOf(a.art)-reihe.indexOf(b.art)),t=o.schrift||1.6;let s=o.karte?.href?'<image href="'+esc(o.karte.href)+'" x="'+f(o.karte.x)+'" y="'+f(-o.karte.y)+'" width="'+f(o.karte.b)+'" height="'+f(o.karte.b)+'" class="mb-karte0" preserveAspectRatio="none"/>':'';
  if(o.bild?.href)s+='<image href="'+esc(o.bild.href)+'" x="0" y="0" width="'+f(o.bild.breite)+'" height="'+f(o.bild.hoehe)+'" transform="translate('+f(o.bild.x)+' '+f(-o.bild.y)+') rotate('+f(-(o.bild.dreh||0))+')" class="mb-unterlage" preserveAspectRatio="none"/>';
  const vor=sort.filter(q=>!['baufenster','zone','hoehe'].includes(q.art)),nach=sort.filter(q=>['zone','baufenster'].includes(q.art)).sort((a,b)=>a.art===b.art?0:a.art==='zone'?-1:1);
  const eine=q=>'<path d="'+pfad(q.p)+'" class="mb-f mb-'+q.art+(q.aus?' aus':'')+(o.auswahl===q.id?' gewaehlt':'')+'" data-flaeche="'+esc(q.id)+'"/>';
  s+=vor.filter(q=>q.art!=='grundstueck'&&q.art!=='nachbar').map(eine).join('');
  // Die Flurstücke ringsum als feine Linien mit ihrer Nummer; die eigenen liegen kräftig darüber.
  if(o.kataster?.length){const r=o.rahmen,sicht=c=>!r||c[0]>r.x+t&&c[0]<r.x+r.b-t&&-c[1]>r.y+t&&-c[1]<r.y+r.h-t,eigen=fl.filter(q=>q.art==='grundstueck').map(q=>K.mitte(q.p)),nah=o.kataster.filter(q=>!r||q.p.some(sicht)||K.innen([r.x+r.b/2,-r.y-r.h/2],q.p));s+='<g class="mb-kat">'+nah.map(q=>'<path d="'+pfad(q.p)+'"/>').join('')+'</g>';if(o.beschriftet!==false)s+='<g class="mb-katnr" font-size="'+f(t*.72)+'">'+nah.filter(q=>q.nr&&!eigen.some(c=>K.innen(c,q.p))).map(q=>{const [x,y]=platz(q.p,fl.filter(n=>n.art==='nachbar'&&K.innen(K.mitte(n.p),q.p)).map(n=>n.p));return sicht([x,-y])?'<text x="'+f(x)+'" y="'+f(y+t*.25)+'">'+esc(q.nr)+'</text>':''}).join('')+'</g>'}
  s+=vor.filter(q=>q.art==='grundstueck').map(eine).join('')+vor.filter(q=>q.art==='nachbar').map(eine).join('');
  if(o.schatten?.length)s+='<g class="mb-schatten">'+o.schatten.map(p=>'<path d="'+pfad(p)+'"/>').join('')+'</g>';
  s+=nach.map(eine).join('');
  const hs=o.haeuser||[];
  if(o.abstand!==false&&hs.length&&o.regeln)s+=gruen(hs.flatMap(h=>K.abstandsUmrisse(h,o.regeln,o.feld)).map(a=>pfad(a.p)));
  s+=hs.map(h=>{const bf=(o.feld?.baufenster||[]).find(b=>b.id===h.bf),zone=(bf?.zonen||[]).filter(z=>K.first(h)>z.gh+.01).map(z=>K.schneide(K.ecken(h),z.p)).filter(p=>p.length>2&&K.flaeche(p)>1);return hausImPlan(h,{zone,gewaehlt:o.auswahl===h.id})}).join('');
  if(o.beschriftet!==false){
    const bauf=fl.filter(q=>q.art==='baufenster').map(q=>q.p),zon=fl.filter(q=>q.art==='zone').map(q=>q.p),koerp=hs.map(h=>K.ecken(h));
    // Die Höhe einer Zone steht an ihr selbst oder in einer bestätigten Festsetzung.
    const zh=new Map((o.feld?.baufenster||[]).flatMap(b=>b.zonen||[]).map(z=>[z.id,z1(z.gh)])),ghVon=q=>zh.get(q.id)||q.gh||'';
    s+='<g class="mb-text" font-size="'+f(t)+'">'+fl.filter(q=>q.art!=='hoehe'&&(q.name||q.art==='zone'&&ghVon(q))&&q.p.length>2).map(q=>{const sicht=o.rahmen?K.schneide(q.p,[[o.rahmen.x,-o.rahmen.y-o.rahmen.h],[o.rahmen.x+o.rahmen.b,-o.rahmen.y-o.rahmen.h],[o.rahmen.x+o.rahmen.b,-o.rahmen.y],[o.rahmen.x,-o.rahmen.y]]):q.p;if(sicht.length<3)return '';const c=platz(sicht,q.art==='grundstueck'?bauf:q.art==='baufenster'?[...zon,...koerp]:[]),bf=q.art==='baufenster'?(o.feld?.baufenster||[]).find(b=>b.id===q.id):null,haus=hs.find(h=>h.bf===q.id),y=c[1];if(q.art==='baufenster'&&haus)return '';
      return '<text x="'+f(c[0])+'" y="'+f(y)+'" class="t-'+q.art+'">'+esc(q.name)+(bf&&!haus&&(bf.th||bf.gh)?[bf.th&&'TH '+z1(bf.th),bf.gh&&'GH '+z1(bf.gh)].filter(Boolean).map(x=>'<tspan x="'+f(c[0])+'" dy="1.25em">'+x+'</tspan>').join(''):q.art==='zone'&&ghVon(q)?'<tspan'+(q.name?' x="'+f(c[0])+'" dy="1.25em"':'')+'>GH '+esc(ghVon(q))+'</tspan>':'')+'</text>'}).join('')+
      hs.map(h=>{const c=K.mitteVon(h);return '<text x="'+f(c[0])+'" y="'+f(-c[1]+t*.35)+'" class="t-haus">'+esc(h.name||'')+'</text>'}).join('')+'</g>';
  }
  if(o.hoehen)s+=fl.filter(q=>q.art==='hoehe'&&q.p.length===1).map(q=>'<g class="mb-hoehe'+(o.auswahl===q.id?' gewaehlt':'')+'" data-flaeche="'+esc(q.id)+'"><circle cx="'+f(q.p[0][0])+'" cy="'+f(-q.p[0][1])+'" r="'+f(t*.28)+'"/>'+(o.beschriftet===false?'':'<text x="'+f(q.p[0][0]+t*.5)+'" y="'+f(-q.p[0][1]-t*.4)+'" font-size="'+f(t*.8)+'">'+esc(q.z)+'</text>')+'</g>').join('');
  return s;
}
const z1=n=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:2});
// Was gezeigt wird, mit Rand: Rahmen in Metern {x,y,b,h} (y nach unten, wie im SVG).
function rahmen(o,rand=4){
  const p=[...(o.flaechen||[]).filter(q=>!['strasse','gewaesser','gruen','nachbar'].includes(q.art)).flatMap(q=>q.p),...(o.haeuser||[]).flatMap(alleEcken)];const l=p.length?p:(o.flaechen||[]).flatMap(q=>q.p);
  if(!l.length)return o.bild?{x:0,y:0,b:o.bild.breite,h:o.bild.hoehe}:{x:-30,y:-20,b:60,h:40};
  const x0=Math.min(...l.map(q=>q[0])),x1=Math.max(...l.map(q=>q[0])),y0=Math.min(...l.map(q=>-q[1])),y1=Math.max(...l.map(q=>-q[1]));return {x:x0-rand,y:y0-rand,b:x1-x0+2*rand,h:y1-y0+2*rand};
}
// Nordpfeil und Maßstab als Teil der Zeichnung (für Blatt und Bild). r: Rahmen in Metern.
function massstab(r,rechts=false){const ziel=r.b*.22,l=[1,2,5,10,20,50,100,200].reduce((a,x)=>Math.abs(x-ziel)<Math.abs(a-ziel)?x:a),t=r.b*.016,x=rechts?r.x+r.b*.97-l-t*4:r.x+r.b*.03,y=r.y+r.h-r.h*.035;return '<g class="mb-massstab"><path d="M'+f(x)+' '+f(y)+'h'+l+'" stroke-width="'+f(t*.18)+'"/><text x="'+f(x+l+t*.6)+'" y="'+f(y+t*.35)+'" font-size="'+f(t)+'">'+l+' m</text></g>'}
function nordpfeil(r,nord){const g=r.b*.026,x=r.x+r.b-g*1.9,y=r.y+g*2.7;return '<g class="mb-nord" transform="translate('+f(x)+' '+f(y)+') rotate('+f(nord||0)+') scale('+f(g)+')"><path d="M0 1L0 -1M-.38 -.35L0 -1L.38 -.35"/></g><text class="mb-nord-n" x="'+f(x+Math.sin((nord||0)*RAD)*g*1.55)+'" y="'+f(y-Math.cos((nord||0)*RAD)*g*1.55+g*.3)+'" font-size="'+f(g*.9)+'">N</text>'}
const lageplan=(o,r=rahmen(o))=>'<svg class="mb-svg mb-plan" viewBox="'+[r.x,r.y,r.b,r.h].map(f).join(' ')+'" role="img" aria-label="'+esc(o.titel||'Lageplan')+'">'+plan({schrift:r.b*.02,rahmen:r,...o})+(o.klein?'':massstab(r)+nordpfeil(r,o.regeln?.nord))+'</svg>';

// ---------- Ansicht ----------
/* Ein Blick von schräg oben ohne Fluchtpunkte: alle Maße bleiben messbar. von: Azimut der Kamera, steil: ihr Höhenwinkel. */
function achse(von,steil,nord=0){const d=K.richtung(von,nord),c=Math.cos(steil*RAD),s=Math.sin(steil*RAD),r=[-d[1],d[0]];return {d,r,blick:[d[0]*c,d[1]*c,s],pkt:(x,y,z)=>[x*r[0]+y*r[1],-(z*c-(x*d[0]+y*d[1])*s)],tief:(x,y,z)=>(x*d[0]+y*d[1])*c+z*s}}
function seiten(h,boden){
  const e=K.ecken(h),t=h.traufe,o=K.first(h),fuss=p=>Math.min(boden(p[0],p[1]),t),out=[],w=(p,n,art)=>out.push({p,n,art}),lok=(a,b,z)=>{const [x,y]=K.drehe([[h.x+a,h.y+b]],h.dreh,[h.x,h.y])[0];return [x,y,z]},nl=(a,b,z)=>{const [x,y]=K.drehe([[a,b]],h.dreh)[0];return [x,y,z]};
  const lang=h.dach.first==='l',L=h.l/2,B=h.b/2,sp=K.spanne(h)/2,ein=h.dach.form==='walm'?Math.min(lang?L:B,sp):0;
  for(let i=0;i<e.length;i++){const v=K.wandAus(e,i),p=[[...v.a,fuss(v.a)],[...v.b,fuss(v.b)],[...v.b,t]];if(K.istGiebel(h,i))p.push([(v.a[0]+v.b[0])/2,(v.a[1]+v.b[1])/2,o]);p.push([...v.a,t]);w(p,[v.n[0],v.n[1],0],'wand')}
  if(h.dach.form==='flach')w(e.map(q=>[...q,t]),[0,0,1],'dach');
  else{const a=h.dach.neigung*RAD,ca=Math.cos(a),sa=Math.sin(a);
    if(lang){w([lok(-L,-B,t),lok(L,-B,t),lok(L-ein,0,o),lok(-L+ein,0,o)],nl(0,-sa,ca),'dach');w([lok(L,B,t),lok(-L,B,t),lok(-L+ein,0,o),lok(L-ein,0,o)],nl(0,sa,ca),'dach');if(ein){w([lok(L,-B,t),lok(L,B,t),lok(L-ein,0,o)],nl(sa,0,ca),'dach');w([lok(-L,B,t),lok(-L,-B,t),lok(-L+ein,0,o)],nl(-sa,0,ca),'dach')}}
    else{w([lok(L,-B,t),lok(L,B,t),lok(0,B-ein,o),lok(0,-B+ein,o)],nl(sa,0,ca),'dach');w([lok(-L,B,t),lok(-L,-B,t),lok(0,-B+ein,o),lok(0,B-ein,o)],nl(-sa,0,ca),'dach');if(ein){w([lok(-L,-B,t),lok(L,-B,t),lok(0,-B+ein,o)],nl(0,-sa,ca),'dach');w([lok(L,B,t),lok(-L,B,t),lok(0,B-ein,o)],nl(0,sa,ca),'dach')}}
  }
  return out;
}
const prisma=(p,unten,oben)=>{const q=K.linksherum(p),out=[];for(let i=0;i<q.length;i++){const w=K.wandAus(q,i);out.push({p:[[...w.a,unten(...w.a)],[...w.b,unten(...w.b)],[...w.b,oben],[...w.a,oben]],n:[w.n[0],w.n[1],0],art:'wand'})}out.push({p:q.map(c=>[...c,oben]),n:[0,0,1],art:'dach'});return out};
/* Querhäuser, Gauben und Balkone eines Hauses als Flächen, nach außen gerichtet. Querhaus und Gaube: f; Balkon: je Geschoss eine Platte
   (geschlossener Körper f) und die Brüstung (drei Wände ohne Dicke). fuss(x,y): bis wohin die Wände eines Querhauses reichen. */
const STAERKE=.2;
function anbauten(h,regeln,fuss=()=>K.unten(h)){
  const eb=new Map((h.balkone||[]).length?K.ebenen(h,regeln||{}).map(e=>[e.ebene,e.boden]):[]);
  return [...(h.quer||[]).map((q,i)=>({teil:'quer',i,seite:q.seite,x:q.x,f:Q.flaechen(h,q,fuss)})),...(h.gauben||[]).map((g,i)=>({teil:'gaube',i,seite:g.seite,x:g.x,f:K.gaubeFlaechen(h,g)}))].filter(x=>x.f.length).concat(
    (h.balkone||[]).map((b,i)=>{const p=K.balkonEcken(h,b),n=[...K.wandAus(K.ecken(h),b.seite).n,0];return {teil:'balkon',i,seite:b.seite,x:b.x,p,platten:b.ebenen.map(e=>{const z=eb.get(e)??h.eg+e*h.hoehe,q=K.linksherum(p);return {ebene:e,z,f:[...prisma(p,()=>z-STAERKE,z),{p:[...q].reverse().map(c=>[...c,z-STAERKE]),n:[0,0,-1],art:'unten'}],bruestung:[[3,2],[1,2],[0,3]].map(([a,c],k)=>({p:[[...p[a],z],[...p[c],z],[...p[c],z+K.BRUESTUNG],[...p[a],z+K.BRUESTUNG]],n:k===0?n:[0,0,0],art:'bruestung'}))}})}}));
}
// Ein Stück Dach der Nachbarn mit seiner Richtung, immer nach oben.
const flaecheMit=p=>{const [a,b,c]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=(Math.hypot(...n)||1)*(n[2]<0?-1:1);return {p,n:n.map(x=>x/l),art:'dach'}};
/* o wie bei plan, dazu von (Azimut), steil, umgebung, namen, gebaeude (Nachbarn mit ihren Dächern), nah (Ausschnitt um die Häuser) */
function ansicht(o){
  const g=o.feld?.gelaende||{a:0,b:0,c:0},boden=(x,y)=>K.gelaendeAn(g,x,y),nord=o.regeln?.nord||0,A=achse(o.von??((o.regeln?.blick??180)+28),o.steil??32,nord),P=p=>A.pkt(p[0],p[1],p[2]??boden(p[0],p[1])),d=l=>l.map((q,i)=>(i?'L':'M')+f(q[0])+' '+f(q[1])).join('')+'Z';
  const hs=o.haeuser||[],fl=o.flaechen||[],mitte=hs.length?hs:null,weit=mitte?Math.max(24,...hs.map(h=>Math.max(h.l,h.b)*1.5)):60,nah=q=>!mitte||o.umgebung!==false&&q.p.some(c=>hs.some(h=>Math.hypot(c[0]-h.x,c[1]-h.y)<weit*2.4));
  let s='';const alle=[],malen=(p,klasse)=>{const q=p.map(P);if(!o.nah||klasse==='mb-fenster')alle.push(...q);return '<path d="'+d(q)+'" class="'+klasse+'"/>'};
  for(const art of ['gewaesser','gruen','strasse','weg'])for(const q of fl.filter(x=>x.art===art&&nah(x)&&o.umgebung))s+=malen(q.p,'mb-f mb-'+art);
  for(const q of fl.filter(x=>x.art==='grundstueck'&&(!mitte||hs.some(h=>K.innen([h.x,h.y],x.p)||o.umgebung))))s+=malen(q.p,'mb-boden');
  if(o.schatten?.length)s+='<g class="mb-schatten">'+o.schatten.map(p=>'<path d="'+d(p.map(P))+'"/>').join('')+'</g>';
  for(const q of fl.filter(x=>x.art==='baufenster'&&(!mitte||hs.some(h=>h.bf===x.id)||o.umgebung)))s+=malen(q.p,'mb-fenster');
  if(o.abstand!==false&&o.regeln&&hs.length>1)s+=gruen(hs.flatMap((h,i)=>{const andere=hs.filter((_,j)=>j!==i);return K.abstandsUmrisse(h,o.regeln,o.feld).filter(a=>andere.some(b=>(b.x-h.x)*a.n[0]+(b.y-h.y)*a.n[1]>Math.hypot(b.x-h.x,b.y-h.y)*.6))}).map(a=>d(a.p.map(P))));
  const geordnet=(h,f)=>{
    const e=K.ecken(h),tief=p=>{const c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length,a[2]+q[2]/p.length],[0,0,0]);return A.tief(...c)},vorn=[],hinten=[];
    if(h.um)return [...f.filter(q=>q.art!=='dach').sort((a,b)=>tief(a.p)-tief(b.p)),...f.filter(q=>q.art==='dach')];
    /* Was an einer Wand steht, die der Blick trifft, kommt nach dem Haus, das andere davor. Sieht man ein Querhaus von hinten über den First,
       kommt noch einmal, was über der Traufe liegt: sein Dach und das Stück Flanke auf dem Hauptdach (rand: seine wirklichen Kanten). An einer
       Seite gilt die Reihenfolge entlang der Wand, vom Auge weg nach vorn. */
    const lege=(l,x,q)=>{const a=K.anSeite(h,x.seite,0,0),b=K.anSeite(h,x.seite,1,0);l.push({q,seite:x.seite,w:Math.round(x.x*((b[0]-a[0])*A.blick[0]+(b[1]-a[1])*A.blick[1])*100)})};
    for(const x of anbauten(h,o.regeln,boden)){
      const n=K.wandAus(e,x.seite).n,sicht=w=>n[0]*Math.sin(w)*A.blick[0]+n[1]*Math.sin(w)*A.blick[1]+Math.cos(w)*A.blick[2]>.001,wand=sicht(Math.PI/2),dach=sicht(h.dach.neigung*RAD),zu=f=>f.filter(q=>q.art!=='unten');
      if(x.teil==='quer'){lege(wand?vorn:hinten,x,zu(x.f));if(!wand&&dach)lege(vorn,x,[...x.f.filter(q=>q.art==='dach'),...Q.flaechen(h,{...h.quer[x.i],t:0},boden).filter(q=>q.art==='wand'&&q.p.length===3).map(q=>({...q,rand:q.p.map((c,k)=>[c,q.p[(k+1)%3]]).filter(([c,k])=>Math.hypot(c[0]-k[0],c[1]-k[1])>.001)}))])}
      else if(x.teil==='gaube')lege(dach?vorn:hinten,x,zu(x.f));else for(const q of x.platten)lege(wand?vorn:hinten,x,[...q.f,...q.bruestung]);
    }
    const nach=l=>l.sort((a,b)=>a.seite-b.seite||a.w-b.w||tief(a.q.flatMap(q=>q.p))-tief(b.q.flatMap(q=>q.p))).flatMap(x=>x.q);return [...nach(hinten),...f,...nach(vorn)];
  };
  const bau=[...hs.flatMap(h=>{const an=K.anbauEcken(h);return [{h,f:geordnet(h,seiten(h,boden)),c:[h.x,h.y]},...(an?[{f:prisma(an,boden,K.unten(h)+h.anbau.geschosse*h.hoehe),c:K.mitte(an)}]:[])]}),...(o.umgebung===false?[]:o.gebaeude?o.gebaeude.filter(n=>n.p.length>2&&nah(n)).map(n=>({f:[...prisma(n.p,boden,n.traufe).filter(q=>q.art==='wand'),...n.dach.map(flaecheMit)],c:K.mitte(n.p),fremd:true,glatt:true})):(o.feld?.nachbarn||[]).filter(n=>nah(n)).map(n=>({f:prisma(n.p,boden,n.h),c:K.mitte(n.p),fremd:true})))].sort((a,b)=>A.tief(a.c[0],a.c[1],0)-A.tief(b.c[0],b.c[1],0));
  const licht=(()=>{const l=[A.r[0]*-.55+A.d[0]*.62,A.r[1]*-.55+A.d[1]*.62,.56],n=Math.hypot(...l);return l.map(x=>x/n)})();
  let namen='';
  for(const b of bau){
    for(const q of b.f){if(q.art==='bruestung'){const pts=q.p.map(c=>A.pkt(...c));alle.push(...pts);s+='<path d="'+d(pts)+'" class="mb-bruestung"/>';continue}const v=q.n[0]*A.blick[0]+q.n[1]*A.blick[1]+q.n[2]*A.blick[2];if(v<=.001)continue;const h=Math.max(0,q.n[0]*licht[0]+q.n[1]*licht[1]+q.n[2]*licht[2]),ton=b.fremd?(q.art==='dach'?14:6+Math.round((1-h)*10)):q.art==='dach'?Math.round(22+(1-h)*30):Math.round((1-Math.min(1,h/.62))*16);const pts=q.p.map(c=>A.pkt(...c));alle.push(...pts);s+='<path d="'+d(pts)+'" class="mb-seite'+(b.fremd?' fremd':'')+'" style="fill:'+grau(ton)+(q.rand?';stroke:none':b.glatt&&q.art==='dach'?';stroke:'+grau(ton):'')+'"/>';if(q.rand)s+='<path d="'+q.rand.map(k=>k.map((c,i)=>{const u=A.pkt(...c);return (i?'L':'M')+f(u[0])+' '+f(u[1])}).join('')).join('')+'" class="mb-seite" style="fill:none"/>'}
    if(b.h&&o.namen!==false&&b.h.name){const c=K.mitteVon(b.h),q=A.pkt(c[0],c[1],K.first(b.h));namen+='<text x="'+f(q[0])+'" y="'+f(q[1]-1)+'">'+esc(b.h.name)+'</text>'}
  }
  if(!alle.length)return '<svg class="mb-svg mb-ansicht" viewBox="0 0 10 6" role="img" aria-label="Noch nichts zu zeigen"></svg>';
  const x0=Math.min(...alle.map(q=>q[0])),x1=Math.max(...alle.map(q=>q[0])),y0=Math.min(...alle.map(q=>q[1]))-2.4,y1=Math.max(...alle.map(q=>q[1])),ra=o.nah?(x1-x0)*.13:.6,r=o.rahmen||{x:x0-ra,y:y0-(o.nah?ra*.3:0),b:x1-x0+2*ra,h:y1-y0+ra*(o.nah?1.1:1)};
  return '<svg class="mb-svg mb-ansicht" viewBox="'+[r.x,r.y,r.b,r.h].map(f).join(' ')+'" role="img" aria-label="'+esc(o.titel||'Ansicht')+'">'+s+'<g class="mb-namen" font-size="'+f(r.b*(o.schrift||.02))+'">'+namen+'</g></svg>';
}
// Ein gemeinsamer Rahmen, damit mehrere Varianten im gleichen Maßstab nebeneinander stehen.
function ansichtsRahmen(liste){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const o of liste){const m=/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/.exec(ansicht(o));if(!m)continue;const [x,y,b,h]=m.slice(1).map(Number);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+b);y1=Math.max(y1,y+h)}return {x:x0,y:y0,b:x1-x0,h:y1-y0}}

// ---------- Schnitt ----------
// Wie hoch das Dach über einem Punkt des Hauses liegt; daneben null.
function dachHoehe(h,x,y){
  if(h.quer?.length){const c=Math.cos(h.dreh*RAD),q=Math.sin(h.dreh*RAD),dx=x-h.x,dy=y-h.y,z=Q.hoehe(h,dx*c+dy*q,-dx*q+dy*c),z0=dachHoehe({...h,quer:null},x,y);return z>-1e9?Math.max(z,z0??-1e9):z0}
  if(h.um)return K.innen([x,y],K.ecken(h),1e-6)?h.traufe:null;
  const c=Math.cos(h.dreh*RAD),q=Math.sin(h.dreh*RAD),dx=x-h.x,dy=y-h.y,u=Math.abs(dx*c+dy*q),v=Math.abs(-dx*q+dy*c);if(u>h.l/2+1e-6||v>h.b/2+1e-6)return null;if(h.dach.form==='flach')return h.traufe;
  const lang=h.dach.first==='l',ab=lang?v:u,am=lang?u:v,sp=(lang?h.b:h.l)/2,halb=(lang?h.l:h.b)/2,t=Math.tan(h.dach.neigung*RAD),z0=h.traufe+(sp-ab)*t,z=h.dach.form==='walm'?Math.min(z0,h.traufe+(halb-am)*t):z0;return h.gauben?.length?Math.max(z,K.gaubenHoehe(h,dx*c+dy*q,-dx*q+dy*c)):z;
}
// Wo die Gerade c + s·a die Kanten eines Vielecks kreuzt.
function kreuzt(p,c,a){const out=[];for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],d=[r[0]-q[0],r[1]-q[1]],n=a[0]*d[1]-a[1]*d[0];if(Math.abs(n)<1e-9)continue;const s=((q[0]-c[0])*d[1]-(q[1]-c[1])*d[0])/n,t=((q[0]-c[0])*a[1]-(q[1]-c[1])*a[0])/n;if(t>=-1e-9&&t<1-1e-9)out.push(s)}return out.sort((x,y)=>x-y)}
/* Ein Schnitt durch das gewählte oder das größte Haus: am Hang in der Richtung des Gefälles, sonst quer zum First. Gelände, Geschosse und
   Dach, die Höhen des Bebauungsplans über dem Baufenster, die Grundstücksgrenzen mit ihren Abständen, was dahinter steht in Grau.
   o wie bei plan, dazu gebaeude:[{dach:[[p,p,p]…]}] (die Nachbarn mit ihren Dächern, sonst als Körper) und weit (m zu jeder Seite). */
function schnitt(o){
  const hs=o.haeuser||[];if(!hs.length)return '';const g=o.feld?.gelaende||{a:0,b:0,c:0},boden=(x,y)=>K.gelaendeAn(g,x,y),H=hs.find(h=>h.id===o.auswahl)||hs.reduce((a,h)=>K.standflaeche(h)>K.standflaeche(a)?h:a),w=H.dreh*RAD,ax=[[Math.cos(w),Math.sin(w)],[-Math.sin(w),Math.cos(w)]],fall=ax.map(a=>boden(H.x+a[0]*18,H.y+a[1]*18)-boden(H.x-a[0]*18,H.y-a[1]*18));
  let a=Math.max(...fall.map(Math.abs))>1.4?(Math.abs(fall[0])>Math.abs(fall[1])?ax[0]:ax[1]):ax[H.dach.first==='l'?1:0];const hin=boden(H.x+a[0]*18,H.y+a[1]*18)-boden(H.x-a[0]*18,H.y-a[1]*18);if(hin>.05||Math.abs(hin)<=.05&&a[0]<0)a=[-a[0],-a[1]];
  // Hat das Haus Querhäuser, geht der Schnitt durch das, was am weitesten vortritt, sonst durch die mittlere Gaube, sonst durch die Hausmitte.
  const q=[-a[1],a[0]],mitGaube=(H.quer?.length?H.quer:H.gauben||[]).filter(g=>{const n=K.wandAus(K.ecken(H),g.seite).n;return Math.abs(n[0]*a[0]+n[1]*a[1])>.9}).sort((x,y)=>(y.t||0)-(x.t||0)||Math.abs(x.x)-Math.abs(y.x))[0],p0=mitGaube?K.anSeite(H,mitGaube.seite,mitGaube.x,0):null,quer=p0?(p0[0]-H.x)*q[0]+(p0[1]-H.y)*q[1]:0,c=[H.x+q[0]*quer,H.y+q[1]*quer],an=(s,t=0)=>[c[0]+a[0]*s+q[0]*t,c[1]+a[1]*s+q[1]*t],grund=(o.feld?.grundstuecke||[]).flatMap(p=>kreuzt(p,c,a)),innen=kreuzt(K.ecken(H),c,a),halb=Math.max(...innen.map(Math.abs),6),links=Math.max(-46,Math.min(-halb-13,...grund.filter(s=>s<0).slice(-1).map(s=>s-7))),rechts=Math.min(46,Math.max(halb+13,...grund.filter(s=>s>0).slice(0,1).map(s=>s+7))),W=rechts-links,t=W*.0145;
  const linie=l=>l.map((p,i)=>(i?'L':'M')+f(p[0])+' '+f(-p[1])).join(''),knick=l=>l.filter((p,i)=>!i||i===l.length-1||Math.abs((l[i+1][1]-p[1])/((l[i+1][0]-p[0])||1)-(p[1]-l[i-1][1])/((p[0]-l[i-1][0])||1))>1e-4);
  // Was der Schnitt trifft: beim Rechteck ein Stück, bei einem Umriss mit Hof auch mehrere
  const profile=(h,t0)=>{const x=kreuzt(K.ecken(h),an(0,t0),a),l=[];if(h.um)for(let i=0;i+1<x.length;i+=2)l.push([x[i],x[i+1]]);else if(x.length>1){const w=[x[0],x.at(-1)];for(const q of h.quer||[]){const p=Q.grund(h,q),y=p?kreuzt(p,an(0,t0),a):[];if(y.length>1&&y[0]<=w[1]+.01&&y.at(-1)>=w[0]-.01){w[0]=Math.min(w[0],y[0]);w[1]=Math.max(w[1],y.at(-1))}}l.push(w)}return l.filter(([u,v])=>v-u>=.4).map(([u,v])=>stueck(h,t0,u,v))},stueck=(h,t0,s0,s1)=>{const n=Math.ceil((s1-s0)/.05),l=[];for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,z=dachHoehe(h,...an(Math.min(s1-1e-4,Math.max(s0+1e-4,s)),t0));if(z!==null)l.push([s,z])}return {s0,s1,l:knick(l)}};
  const erde=[];for(let s=links;s<=rechts+.01;s+=.5)erde.push([s,boden(...an(s))]);let s='',hoch=Math.max(...erde.map(p=>p[1])),tief=Math.min(...erde.map(p=>p[1]));
  // Dahinter: Nachbarn mit ihren Dächern und die eigenen Häuser, die der Schnitt nicht trifft.
  const nah=p=>{const u=p.map(x=>(x[0]-c[0])*a[0]+(x[1]-c[1])*a[1]),v=p.map(x=>(x[0]-c[0])*q[0]+(x[1]-c[1])*q[1]);return Math.max(...u)>links&&Math.min(...u)<rechts&&Math.max(...v)>-8&&Math.min(...v)<70?[Math.min(...u),Math.max(...u),Math.min(...v)]:null},projekt=p=>[(p[0]-c[0])*a[0]+(p[1]-c[1])*a[1],p[2]],fern=[];
  for(const n of o.gebaeude||[]){const p=n.p?.length>2?n.p:n.dach.flat(),r=nah(p);if(!r)continue;const flaechen=[...n.dach.map(d=>d.map(projekt)),[[r[0],n.boden-1],[r[1],n.boden-1],[r[1],n.traufe],[r[0],n.traufe]]];fern.push({v:r[2],s:flaechen.map(d=>'<path d="'+linie(d)+'Z"/>').join('')});hoch=Math.max(hoch,n.first)}
  if(!o.gebaeude)for(const n of o.feld?.nachbarn||[]){const r=nah(n.p);if(r&&n.h){fern.push({v:r[2],s:'<path d="'+linie([[r[0],boden(...K.mitte(n.p))-1],[r[1],boden(...K.mitte(n.p))-1],[r[1],n.h],[r[0],n.h]])+'Z"/>'});hoch=Math.max(hoch,n.h)}}
  s+='<g class="mb-sfern">'+fern.sort((x,y)=>y.v-x.v).map(x=>x.s).join('')+'</g>';
  const geschnitten=[],dahinter=[];for(const h of hs){const p=profile(h,0);if(p.length){geschnitten.push(...p.map(q=>({h,...q})));if(h.um){const r=nah(K.ecken(h));if(r)dahinter.push({h,r:[r[0],r[1],Math.max(1,r[2])]})}}else{const r=nah(alleEcken(h));if(r)dahinter.push({h,r})}}
  for(const {h,r} of dahinter){const l=[];for(let i=0;i<=60;i++){const u=r[0]+(r[1]-r[0])*i/60;let z=-1e9;for(let v=r[2]-1;v<r[2]+60;v+=.5){const d=dachHoehe(h,...an(u,v));if(d!==null)z=Math.max(z,d)}if(z>-1e8)l.push([u,z])}if(l.length>1){s+='<path class="mb-shinten" d="'+linie([[l[0][0],h.gelaende-1],...l,[l.at(-1)[0],h.gelaende-1]])+'Z"/>';hoch=Math.max(hoch,...l.map(p=>p[1]))}}
  tief=Math.min(tief,...geschnitten.map(x=>K.unten(x.h)-.4))-W*.052;s+='<path class="mb-serde" d="'+linie([[links,tief],...erde,[rechts,tief]])+'Z"/><path class="mb-sboden" d="'+linie(erde)+'"/>';
  for(const {h,s0,s1,l} of geschnitten){
    const u=K.unten(h);hoch=Math.max(hoch,K.first(h));s+='<path class="mb-shaus" d="'+linie([[s0,u-.3],...l,[s1,u-.3]])+'Z"/>';
    for(const e of K.ebenen(h,o.regeln||{})){const frei=[];for(let x=s0+.3;x<=s1-.3+.01;x+=.1){const d=dachHoehe(h,...an(x));if(d!==null&&d>e.boden+.15)frei.push(x)}if(frei.length<2)continue;const x0=frei[0],x1=frei.at(-1);s+='<path class="mb-sdecke" d="M'+f(x0)+' '+f(-e.boden)+'H'+f(x1)+'v.3H'+f(x0)+'Z"/>';const eng=(dachHoehe(h,...an(x0+t*.7))??0)<e.boden+t*1.9,mi=frei.reduce((b,x)=>(dachHoehe(h,...an(x))??0)>(dachHoehe(h,...an(b))??0)+.02?x:b);s+='<text class="mb-sname" x="'+f(eng?mi:x0+t*.7)+'" y="'+f(-e.boden-t*.55)+'" font-size="'+f(t)+'"'+(eng?' text-anchor="middle"':'')+'>'+esc(e.name)+'</text>'}
    s+='<path class="mb-sumriss" d="'+linie([[s0,u-.3],...l,[s1,u-.3]])+'Z"/>';
    for(const x of anbauten(h,o.regeln).filter(x=>x.teil==='balkon')){const k=kreuzt(x.p,c,a);if(k.length<2||k.at(-1)-k[0]<.3)continue;const aussen=Math.abs(k[0]-(s0+s1)/2)>Math.abs(k.at(-1)-(s0+s1)/2)?k[0]:k.at(-1);for(const y of x.platten)s+='<path class="mb-sdecke" d="M'+f(k[0])+' '+f(-y.z)+'H'+f(k.at(-1))+'v'+STAERKE+'H'+f(k[0])+'Z"/><path class="mb-sbruest" d="M'+f(aussen)+' '+f(-y.z)+'v'+f(-K.BRUESTUNG)+'"/>'}
  }
  // Höhen des Bebauungsplans über seinem Baufenster, rechts beschriftet; die des Hauses links.
  const rechtsAn=[],linksAn=[];for(const b of o.feld?.baufenster||[]){const x=kreuzt(b.p,c,a);if(x.length<2||x.at(-1)<links||x[0]>rechts)continue;const x0=Math.max(links,x[0]),x1=Math.min(rechts,x.at(-1));for(const [n,z] of [['TH',b.th],['GH',b.gh]])if(z){s+='<path class="mb-sgrenze" d="M'+f(x0)+' '+f(-z)+'H'+f(x1+1.2)+'"/>';hoch=Math.max(hoch,z);if(b.id===H.bf)rechtsAn.push([x1+1.6,z,n+' '+z1(z)])}for(const y of b.zonen||[]){const e=kreuzt(y.p,c,a);if(e.length>1&&y.gh)s+='<path class="mb-sgrenze" d="M'+f(Math.max(x0,e[0]))+' '+f(-y.gh)+'H'+f(Math.min(x1,e.at(-1)))+'"/>'}}
  const haupt=geschnitten.find(x=>x.h===H);if(haupt)for(const [n,z] of [['First',K.first(H)],...(H.dach.form==='flach'?[]:[['Traufe',H.traufe]]),['EG',H.eg],...(H.gg?[['GG',K.unten(H)]]:[])])linksAn.push([haupt.s0-1.2,z,n+' '+Number(z).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})]);
  const setze=(l,seite)=>{l.sort((x,y)=>y[1]-x[1]);let y0=-1e9;for(const [x,z,txt] of l){const y=Math.max(-z,y0+t*1.5);y0=y;s+='<path class="mb-smarke" d="M'+f(x)+' '+f(-z)+'l'+f(seite*t*.45)+' '+f(-t*.7)+'h'+f(-seite*t*.9)+'z"/><text class="mb-shoehe'+(seite>0?' plan':'')+'" x="'+f(x+seite*t*.9)+'" y="'+f(y-t*.1)+'" font-size="'+f(t)+'" text-anchor="'+(seite>0?'start':'end')+'">'+esc(txt)+'</text>'}};
  // Grundstücksgrenzen und Abstände unter dem Gelände.
  const g0=grund.filter(x=>x<=(haupt?.s0??0)+.01&&x>=links).at(-1),g1=grund.find(x=>x>=(haupt?.s1??0)-.01&&x<=rechts),y=-tief-t*1.35;for(const x of [g0,g1])if(x!==undefined){const e=boden(...an(x));s+='<path class="mb-sgrund" d="M'+f(x)+' '+f(-e-3.4)+'V'+f(y+t*.6)+'"/>'}
  const mass=(x0,x1)=>{if(x0===undefined||x1===undefined||x1-x0<.6)return;s+='<path class="mb-smass" d="M'+f(x0)+' '+f(y)+'H'+f(x1)+'M'+f(x0)+' '+f(y-t*.4)+'v'+f(t*.8)+'M'+f(x1)+' '+f(y-t*.4)+'v'+f(t*.8)+'"/><text class="mb-smasszahl" x="'+f((x0+x1)/2)+'" y="'+f(y-t*.5)+'" font-size="'+f(t)+'">'+z1(Math.round((x1-x0)*100)/100)+'</text>'};if(haupt){mass(g0,haupt.s0);mass(haupt.s0,haupt.s1);mass(haupt.s1,g1)}
  setze(rechtsAn,1);setze(linksAn,-1);
  const oben=hoch+W*.035,nord=o.regeln?.nord||0,az=r=>K.richtungsName(Math.atan2(r*a[0],r*a[1])/RAD-nord);s+='<text class="mb-sseite" x="'+f(links+t*.6)+'" y="'+f(-oben+t*1.4)+'" font-size="'+f(t)+'">'+az(-1)+'</text><text class="mb-sseite" x="'+f(rechts-t*.6)+'" y="'+f(-oben+t*1.4)+'" font-size="'+f(t)+'" text-anchor="end">'+az(1)+'</text>';
  return '<svg class="mb-svg mb-schnittbild" viewBox="'+[links,-oben,W,oben-tief].map(f).join(' ')+'" role="img" aria-label="Schnitt durch '+esc(H.name||'das Haus')+', von '+az(-1)+' nach '+az(1)+'">'+s+'</svg>';
}

// ---------- Vergleich als Punktbild ----------
/* Jede zulässige Variante ein Punkt: rechts mehr Fläche, oben mehr vom zweiten Merkmal. Die Linie trägt die besten Kombinationen. */
function punktbild({alle,linie,vorschlaege,kriterium,breite=560,hoehe=300}){
  const k=kriterium,wert=x=>k.key==='sonnig'?x.k.sonnig*100:x.k[k.key],l={o:16,r:14,u:38,l:46},xs=alle.map(x=>x.k.bgf),ys=alle.map(wert);if(!alle.length)return '';
  const nett=(a,b,n)=>{const r=(b-a)||1,p=Math.pow(10,Math.floor(Math.log10(r/n))),s=[1,2,5,10].map(m=>m*p).find(s=>r/s<=n)||10*p;return {von:Math.floor(a/s)*s,bis:Math.ceil(b/s)*s,s}},X=nett(Math.min(...xs),Math.max(...xs),6),Y=nett(Math.min(...ys),Math.max(...ys),5);
  const px=v=>l.l+(v-X.von)/(X.bis-X.von||1)*(breite-l.l-l.r),py=v=>{const t=(v-Y.von)/(Y.bis-Y.von||1),u=k.mehr?t:1-t;return hoehe-l.u-u*(hoehe-l.o-l.u)},zahl=n=>Math.round(n*100)/100;
  let s='<g class="mb-raster">';for(let v=X.von;v<=X.bis+1e-9;v+=X.s)s+='<path d="M'+f(px(v))+' '+l.o+'V'+(hoehe-l.u)+'"/><text x="'+f(px(v))+'" y="'+(hoehe-l.u+15)+'" text-anchor="middle">'+zahl(v).toLocaleString('de-DE')+'</text>';for(let v=Y.von;v<=Y.bis+1e-9;v+=Y.s)s+='<path d="M'+l.l+' '+f(py(v))+'H'+(breite-l.r)+'"/><text x="'+(l.l-7)+'" y="'+f(py(v)+4)+'" text-anchor="end">'+zahl(v).toLocaleString('de-DE')+'</text>';
  s+='<text x="'+f((l.l+breite-l.r)/2)+'" y="'+(hoehe-5)+'" text-anchor="middle" class="achse">m² BGF</text></g>';
  const dicht=alle.length>900?alle.filter((_,i)=>i%Math.ceil(alle.length/900)===0):alle;s+='<g class="mb-punkte">'+dicht.map(x=>'<circle cx="'+f(px(x.k.bgf))+'" cy="'+f(py(wert(x)))+'" r="1.7"/>').join('')+'</g>';
  const z=[...alle].sort((a,b)=>b.k.bgf-a.k.bgf||(k.mehr?1:-1)*(wert(b)-wert(a))),li=[];for(const x of z)if(!li.length||(k.mehr?wert(x)>wert(li.at(-1))+1e-9:wert(x)<wert(li.at(-1))-1e-9))li.push(x);
  if(li.length>1)s+='<path class="mb-linie" d="'+li.map((x,i)=>(i?'L':'M')+f(px(x.k.bgf))+' '+f(py(wert(x)))).join('')+'"/>';
  s+=(vorschlaege||[]).map((x,i)=>'<g class="mb-nr" data-vorschlag="'+i+'" tabindex="0" role="button" aria-label="Vorschlag '+(i+1)+': '+Math.round(x.k.bgf).toLocaleString('de-DE')+' m² BGF, '+zahl(wert(x)).toLocaleString('de-DE')+' '+esc(k.einheit)+'"><circle cx="'+f(px(x.k.bgf))+'" cy="'+f(py(wert(x)))+'" r="9.5"/><text x="'+f(px(x.k.bgf))+'" y="'+f(py(wert(x))+4)+'" text-anchor="middle">'+(i+1)+'</text></g>').join('');
  return '<svg class="mb-punktbild" viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Fläche gegen '+esc(k.name)+'">'+s+'</svg>';
}

// ---------- Ausgabe: DXF ----------
/* R12, weil jedes CAD es liest: Lageplan als geschlossene Polylinien je Ebene, die Baukörper zusätzlich als 3D-Flächen. Maße in Metern,
   mit dem Versatz der Vorlage, damit alles wieder an seinem Platz liegt. */
function dxf({flaechen,haeuser,regeln,feld,versatz=[0,0]}){
  const z=[],e=(...a)=>{for(let i=0;i<a.length;i+=2)z.push(String(a[i]),typeof a[i+1]==='number'?a[i+1].toFixed(4):String(a[i+1]))},ex=versatz[0]||0,ey=versatz[1]||0,g=feld?.gelaende||{a:0,b:0,c:0},boden=(x,y)=>K.gelaendeAn(g,x,y);
  const name=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ß/g,'ss').replace(/[^\w-]/g,'_').toUpperCase().slice(0,31),L={grundstueck:['TBA-GRUNDSTUECK',7],baufenster:['TBA-BAUGRENZE',5],zone:['TBA-ZONE',30],strasse:['TBA-STRASSE',8],gewaesser:['TBA-WASSER',4],gruen:['TBA-GRUEN',3],nachbar:['TBA-NACHBAR',9],weg:['TBA-WEG',8],hoehe:['TBA-HOEHE',6],haus:['TBA-HAUS',7],first:['TBA-FIRST',7],gaube:['TBA-GAUBE',7],quer:['TBA-QUERHAUS',7],balkon:['TBA-BALKON',8],abstand:['TBA-ABSTANDSFLAECHE',3],volumen:['TBA-VOLUMEN',7]};
  e(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,'6',0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,String(Object.keys(L).length));for(const [n,c] of Object.values(L))e(0,'LAYER',2,n,70,'0',62,String(c),6,'CONTINUOUS');e(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  const poly=(p,l,zu=1)=>{e(0,'POLYLINE',8,l,66,'1',70,String(zu),10,0,20,0,30,0);for(const c of p)e(0,'VERTEX',8,l,10,c[0]+ex,20,c[1]+ey,30,0);e(0,'SEQEND',8,l)},text=(t,x,y,l,h=.8)=>e(0,'TEXT',8,l,10,x+ex,20,y+ey,30,0,40,h,1,String(t).replace(/ä/g,'%%228').replace(/ö/g,'%%246').replace(/ü/g,'%%252').replace(/ß/g,'%%223').replace(/Ä/g,'%%196').replace(/Ö/g,'%%214').replace(/Ü/g,'%%220'));
  for(const q of flaechen||[]){const l=L[q.art]?.[0];if(!l)continue;if(q.p.length===1){text('+ '+q.z,q.p[0][0],q.p[0][1],l,.5);continue}poly(q.p,l);if(q.name){const c=K.mitte(q.p);text(q.name,c[0],c[1],l)}}
  const dreieck=(p,l)=>{if(p.length>4&&p.every(q=>Math.abs(q[2]-p[0][2])<1e-6)){for(const d of K.dreiecke(p.map(q=>[q[0],q[1]])))dreieck(d.map(q=>[...q,p[0][2]]),l);return}for(let i=1;i+1<p.length;i+=2){const a=p[0],b=p[i],c=p[i+1],d=p[i+2]||p[i+1];e(0,'3DFACE',8,l);[a,b,c,d].forEach((q,k)=>e(10+k,q[0]+ex,20+k,q[1]+ey,30+k,q[2]))}};
  for(const h of haeuser||[]){
    poly(K.ecken(h),L.haus[0]);const an=K.anbauEcken(h);if(an)poly(an,L.haus[0]);text(h.name||'Haus',...K.mitteVon(h),L.haus[0]);
    if(h.dach.form==='sattel'){const k=h.dach.first==='l'?[[-h.l/2,0],[h.l/2,0]]:[[0,-h.b/2],[0,h.b/2]];poly(K.drehe(k.map(q=>[h.x+q[0],h.y+q[1]]),h.dreh,[h.x,h.y]),L.first[0],0)}
    for(const k of h.quer||[]){const q=Q.imPlan(h,k),p=Q.grund(h,k);if(p)poly(p,L.haus[0]);if(q){poly(q.p,L.quer[0]);poly(q.first,L.first[0],0)}}
    for(const g of h.gauben||[]){const q=gaubeImPlan(h,g);if(q){poly(q.p,L.gaube[0]);if(q.first)poly(q.first,L.gaube[0],0)}}for(const b of h.balkone||[])poly(K.balkonEcken(h,b),L.balkon[0]);
    if(regeln)for(const a of K.abstandsUmrisse(h,regeln,feld))poly(a.p,L.abstand[0]);
    for(const q of [...seiten(h,boden),...(an?prisma(an,boden,K.unten(h)+h.anbau.geschosse*h.hoehe):[]),...anbauten(h,regeln,boden).flatMap(x=>x.teil!=='balkon'?x.f.filter(q=>q.art!=='unten'):x.platten.flatMap(y=>[...y.f,...y.bruestung]))])dreieck(q.p,L.volumen[0]);
  }
  e(0,'ENDSEC',0,'EOF');return z.join('\r\n')+'\r\n';
}
// Einlesen: geschlossene Linienzüge je Ebene, dazu Punkte mit Höhe. Bögen werden zu Sehnen, Blöcke bleiben draußen.
function dxfLesen(text){
  const z=String(text||'').split(/\r\n|\r|\n/),p=[];for(let i=0;i+1<z.length;i+=2)p.push([parseInt(z[i],10),z[i+1].trim()]);
  let i=p.findIndex((x,j)=>x[0]===2&&x[1]==='ENTITIES'&&p[j-1]?.[1]==='SECTION');if(i<0)return {zuege:[],punkte:[],fehler:'keine Zeichnung gefunden'};
  const teile=[];let e=null;for(i++;i<p.length;i++){if(p[i][0]===0){if(e)teile.push(e);if(p[i][1]==='ENDSEC')break;e={typ:p[i][1],w:[]}}else e?.w.push(p[i])}
  const erst=(x,c)=>x.w.find(q=>q[0]===c)?.[1],zahl=v=>Number.parseFloat(v),zuege=[],punkte=[],linien=[];let offen=null;
  const fertig=(l,pts,zu)=>{const q=pts.filter((c,k)=>!k||Math.hypot(c[0]-pts[k-1][0],c[1]-pts[k-1][1])>1e-6);if(q.length>2&&Math.hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1])<1e-3){q.pop();zu=true}if(q.length>2&&zu)zuege.push({ebene:l,p:q});else if(q.length===2)linien.push({ebene:l,p:q})};
  for(const x of teile){
    const l=erst(x,8)||'0';
    if(x.typ==='LWPOLYLINE'){const pts=[];for(const [c,v] of x.w){if(c===10)pts.push([zahl(v),0]);else if(c===20&&pts.length)pts.at(-1)[1]=zahl(v)}fertig(l,pts,(parseInt(erst(x,70)||'0',10)&1)===1)}
    else if(x.typ==='POLYLINE')offen={l,pts:[],zu:(parseInt(erst(x,70)||'0',10)&1)===1};else if(x.typ==='VERTEX'&&offen)offen.pts.push([zahl(erst(x,10)),zahl(erst(x,20))]);else if(x.typ==='SEQEND'&&offen){fertig(offen.l,offen.pts,offen.zu);offen=null}
    else if(x.typ==='LINE')linien.push({ebene:l,p:[[zahl(erst(x,10)),zahl(erst(x,20))],[zahl(erst(x,11)),zahl(erst(x,21))]]});
    else if(x.typ==='POINT'&&Math.abs(zahl(erst(x,30)||'0'))>.01)punkte.push({ebene:l,p:[zahl(erst(x,10)),zahl(erst(x,20))],z:zahl(erst(x,30))});
  }
  // Einzelne Linien, die sich zu einem Vieleck schließen, zählen auch (so zeichnen viele Vermesser).
  const je=new Map();for(const k of linien){if(!je.has(k.ebene))je.set(k.ebene,[]);je.get(k.ebene).push(k.p)}
  for(const [l,liste] of je){if(liste.length>4000)continue;const rest=[...liste],nah=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.01;while(rest.length>2){const zug=[...rest.shift()];let weiter=true;while(weiter&&!nah(zug[0],zug.at(-1))){const k=rest.findIndex(q=>nah(q[0],zug.at(-1))||nah(q[1],zug.at(-1)));if(k<0)weiter=false;else{const q=rest.splice(k,1)[0];zug.push(nah(q[0],zug.at(-1))?q[1]:q[0])}}if(zug.length>3&&nah(zug[0],zug.at(-1)))fertig(l,zug,true)}}
  return {zuege:zuege.filter(q=>K.flaeche(q.p)>.5),punkte};
}
// Welche Ebene was ist: am Namen erkannt, damit niemand alles zuordnen muss.
const ebeneAls=n=>{const t=String(n).toLowerCase();return /baugrenz|baufenster|baulinie/.test(t)?'baufenster':/nachbar|bestand|geb(ae|ä)ude|haus/.test(t)?'nachbar':/grundst|flurst|grenz|parzell/.test(t)?'grundstueck':/stra(ss|ß)e|verkehr/.test(t)?'strasse':/wasser|see|bach/.test(t)?'gewaesser':/gr(ue|ü)n/.test(t)?'gruen':/zone/.test(t)?'zone':/weg/.test(t)?'weg':/h(oe|ö)he/.test(t)?'hoehe':''};

// ---------- Ausgabe: IFC ----------
/* IFC4 mit Projekt, Grundstück, je Haus ein Gebäude mit seinen Geschossen und dem Baukörper als geschlossener Fläche. Archicad liest es als
   Modell, an dem man weiterzeichnet. */
function ifc({name='Machbarkeit',nummer='',haeuser,feld,regeln,versatz=[0,0],zeit=new Date(),zufall=Math.random}){
  const Z='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$',id=()=>Z[Math.floor(zufall()*4)]+Array.from({length:21},()=>Z[Math.floor(zufall()*64)]).join('');
  const s=t=>"'"+String(t??'').replace(/\\/g,'\\\\').replace(/'/g,"''").replace(/[^\x20-\x7e]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')+'\\X0\\')+"'",n=x=>{const t=(Math.round(x*1e6)/1e6).toString();return t.includes('.')||t.includes('e')?t:t+'.'},out=[];let nr=0;const e=t=>{out.push('#'+(++nr)+'='+t+';');return '#'+nr};
  const g=feld?.gelaende||{a:0,b:0,c:0},boden=(x,y)=>K.gelaendeAn(g,x,y),null0=Math.floor((haeuser||[]).reduce((a,h)=>Math.min(a,K.unten(h)),Infinity));const basis=Number.isFinite(null0)?null0:0;
  const pers=e("IFCPERSON($,$,'',$,$,$,$,$)"),org=e("IFCORGANIZATION($,'Titus Bernhard Architekten',$,$,$)"),po=e('IFCPERSONANDORGANIZATION('+pers+','+org+',$)'),app=e('IFCAPPLICATION('+org+",'1.0','TBA Office Machbarkeit','TBAOffice')"),oh=e('IFCOWNERHISTORY('+po+','+app+',$,.ADDED.,$,$,$,'+Math.floor(+zeit/1000)+')');
  const o0=e('IFCCARTESIANPOINT((0.,0.,0.))'),dz=e('IFCDIRECTION((0.,0.,1.))'),dx=e('IFCDIRECTION((1.,0.,0.))'),a0=e('IFCAXIS2PLACEMENT3D('+o0+','+dz+','+dx+')'),w=(regeln?.nord||0)*RAD,no=e('IFCDIRECTION(('+n(Math.sin(w))+','+n(Math.cos(w))+'))'),ctx=e("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,"+a0+','+no+')'),sub=e("IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,"+ctx+',$,.MODEL_VIEW.,$)');
  const u=[e('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)'),e('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),e('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'),e('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)')],ua=e('IFCUNITASSIGNMENT(('+u.join(',')+'))'),pr=e('IFCPROJECT('+s(id())+','+oh+','+s([nummer,name].filter(Boolean).join(' '))+',$,$,$,$,('+ctx+'),'+ua+')');
  const lage=(rel,x,y,zz)=>e('IFCLOCALPLACEMENT('+(rel||'$')+','+e('IFCAXIS2PLACEMENT3D('+e('IFCCARTESIANPOINT(('+n(x)+','+n(y)+','+n(zz)+'))')+',$,$)')+')'),ls=lage(null,versatz[0]||0,versatz[1]||0,0),site=e('IFCSITE('+s(id())+','+oh+','+s('Grundstück')+',$,$,'+ls+',$,$,.ELEMENT.,$,$,'+n(basis)+',$,$)');e('IFCRELAGGREGATES('+s(id())+','+oh+',$,$,'+pr+',('+site+'))');
  const brep=fl=>{const key=new Map(),pt=c=>{const k=c.map(v=>v.toFixed(5)).join();if(!key.has(k))key.set(k,e('IFCCARTESIANPOINT(('+c.map(n).join(',')+'))'));return key.get(k)};return e('IFCFACETEDBREP('+e('IFCCLOSEDSHELL(('+fl.map(p=>e('IFCFACE(('+e('IFCFACEOUTERBOUND('+e('IFCPOLYLOOP(('+p.map(pt).join(',')+'))')+',.T.)')+'))')).join(',')+'))')+')')};
  const farbe=e('IFCSURFACESTYLE($,.BOTH.,('+e('IFCSURFACESTYLESHADING('+e('IFCCOLOURRGB($,0.95,0.95,0.94)')+',0.)')+'))'),geb=[];
  for(const h of haeuser||[]){
    const lg=lage(ls,0,0,0),b=e('IFCBUILDING('+s(id())+','+oh+','+s(h.name||'Haus')+',$,$,'+lg+',$,$,.ELEMENT.,'+n(h.eg)+','+n(h.gelaende||boden(h.x,h.y))+',$)');geb.push(b);
    const eb=K.ebenen(h,regeln||{}),st=eb.map(x=>e('IFCBUILDINGSTOREY('+s(id())+','+oh+','+s(x.name)+',$,$,'+lage(lg,0,0,x.boden)+',$,$,.ELEMENT.,'+n(x.boden)+')'));if(st.length)e('IFCRELAGGREGATES('+s(id())+','+oh+',$,$,'+b+',('+st.join(',')+'))');
    // Geschlossener Körper: Fuß waagerecht auf dem untersten Boden, Wände, Dach.
    const fuss=()=>K.unten(h),koerper=(fl,p)=>[...fl.map(q=>q.p),K.linksherum(p).map(c=>[...c,fuss()]).reverse()],an=K.anbauEcken(h),stuecke=[[h.name||'Haus',koerper(seiten(h,fuss),K.ecken(h))],...(an?[[(h.name||'Haus')+' Vorbau',koerper(prisma(an,fuss,K.unten(h)+h.anbau.geschosse*h.hoehe),an)]]:[]),...anbauten(h,regeln,fuss).flatMap((x,k)=>x.teil==='quer'?[[(h.name||'Haus')+(h.quer[x.i].t>.01?' Querhaus ':' Zwerchhaus ')+(x.i+1),x.f.map(q=>q.p)]]:x.teil==='gaube'?[[(h.name||'Haus')+' '+K.GAUBE[h.gauben[x.i].art]+' '+(x.i+1),x.f.map(q=>q.p)]]:x.platten.map(y=>[(h.name||'Haus')+' Balkon '+(x.i+1)+', '+(eb.find(z=>z.ebene===y.ebene)?.name||''),y.f.map(q=>q.p)]))];
    const teile=stuecke.map(([t,fl])=>{const br=brep(fl);e('IFCSTYLEDITEM('+br+',('+farbe+'),$)');const sh=e('IFCPRODUCTDEFINITIONSHAPE($,$,('+e('IFCSHAPEREPRESENTATION('+sub+",'Body','Brep',("+br+'))')+'))');return e('IFCBUILDINGELEMENTPROXY('+s(id())+','+oh+','+s(t)+',$,'+s('Volumen')+','+lage(lg,0,0,0)+','+sh+',$,.NOTDEFINED.)')});
    e('IFCRELCONTAINEDINSPATIALSTRUCTURE('+s(id())+','+oh+',$,$,('+teile.join(',')+'),'+(st[Math.max(0,eb.findIndex(x=>x.ebene===0))]||b)+')');
    const mass=[['BGF',K.bgf(h,regeln||{}),'IFCAREAMEASURE'],['BRI',K.rauminhalt(h),'IFCVOLUMEMEASURE'],['Traufe',h.traufe,'IFCLENGTHMEASURE'],['First',K.first(h),'IFCLENGTHMEASURE'],['Dachneigung',h.dach.neigung,'IFCREAL']].map(([t,v,m])=>e('IFCPROPERTYSINGLEVALUE('+s(t)+',$,'+m+'('+n(v)+'),$)'));e('IFCRELDEFINESBYPROPERTIES('+s(id())+','+oh+',$,$,('+teile[0]+'),'+e('IFCPROPERTYSET('+s(id())+','+oh+",'TBA_Machbarkeit',$,("+mass.join(',')+'))')+')');
  }
  if(geb.length)e('IFCRELAGGREGATES('+s(id())+','+oh+',$,$,'+site+',('+geb.join(',')+'))');
  const t=zeit.toISOString().slice(0,19);return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');\nFILE_NAME("+s('machbarkeit.ifc')+",'"+t+"',(''),('Titus Bernhard Architekten'),'TBA Office','TBA Office','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+out.join('\n')+'\nENDSEC;\nEND-ISO-10303-21;\n';
}
const api={anbauten,gaubeImPlan,schnitt,dachHoehe,prisma,pfad,plan,lageplan,rahmen,massstab,nordpfeil,ansicht,ansichtsRahmen,achse,seiten,schatten,huelle,punktbild,dxf,dxfLesen,ebeneAls,ifc,FLAECHE,esc};
root.TBA_MB_BILD=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
