/* TBA Office · Modell: der Grundriss je Geschoss als Zeichnung (29.12.2026, Claude, Auftrag Gari). Aus den Körpern des Modells wird je Geschoss, was ein Grundriss zeigt:
   geschnittene Wände und Stützen, Fenster und Türen, die Stufen darunter und die Flächen der Räume. Das sind wenige Kilobyte je Geschoss; damit zeigen Mustermappe und
   andere Seiten den Grundriss, ohne die IFC-Datei zu laden. Abgelegt in office_modell_grundrisse, gezeichnet in belagsplan.js.
     grundrisse(c, {kanten, raeume, kurz}) → [{nr, name, hoehe, daten}] mit c = TBA_MODELL.umfeld(…), raeume = TBA_MODELL.raumbuch(c), kurz = TBA_MODELL.kurz und
       kanten = TBA_MODELL_GESTALT.kanten
     daten  {mass:[Breite, Tiefe], dreh, r:[Raum], w:[[Zug …] je Bauteil], f:[Rechteck], t:[Rechteck], s:[x, y, x, y, …]}
            Raum {k: Kennung, nr, n: Name, c: Kategorie, z: [Zone …], q: m², h: lichte Höhe, a: 1 außen, l: 1 Aufenthaltsraum, p: [Zug …]}, Zug und Rechteck [x, y, x, y, …]
   Alles in Millimetern ab der linken unteren Ecke des Hauses, y nach oben; für alle Geschosse dieselbe Ecke. Steht das Haus schräg im Koordinatensystem, ist es gerade
   gedreht (dreh, in Grad).
   Rein, ohne DOM und Netz (Browser und Worker: TBA_MODELL_PLAN, Node: module.exports). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TBA_MODELL_PLAN=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='plan-1',SCHNITT=1.2,GRENZE=740000,GESCHNITTEN=new Set(['Wand','Stütze','Fassade','Bekleidung','Fundament','Schacht']),STUFEN=new Set(['Treppe','Treppenlauf','Rampe']);

/* ---------- Züge aus Strecken ---------- */
/* Punkte, die keinen Millimeter auseinander liegen, sind einer. */
function punkte(){
  const P=[],feld=new Map(),F=.001,k=(i,j)=>i*4194304+j;
  return {P,nr(x,y){const i=Math.round(x/F),j=Math.round(y/F);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const n=feld.get(k(i+a,j+b));if(n!==undefined&&Math.hypot(P[n][0]-x,P[n][1]-y)<F)return n}const n=P.length;P.push([x,y]);feld.set(k(i,j),n);return n}};
}
/* Strecken [[a, b], …] zwischen Punkten → geschlossene Züge. Liegt ein Punkt auf einer Strecke, teilt er sie; was doppelt liegt, hebt sich auf. */
function zuege(P,strecken){
  const teile=[];
  for(const [a,b] of strecken){if(a===b)continue;const [ax,ay]=P[a],dx=P[b][0]-ax,dy=P[b][1]-ay,l=Math.hypot(dx,dy),auf=[];for(let n=0;n<P.length;n++){if(n===a||n===b)continue;const px=P[n][0]-ax,py=P[n][1]-ay,t=(px*dx+py*dy)/l;if(t>.001&&t<l-.001&&Math.abs(px*dy-py*dx)/l<.0008)auf.push([t,n])}auf.sort((x,y)=>x[0]-y[0]);let v=a;for(const [,n] of auf){teile.push([v,n]);v=n}teile.push([v,b])}
  const da=new Map();for(const [a,b] of teile){if(a===b)continue;const k=a<b?a+'|'+b:b+'|'+a;if(da.has(k))da.delete(k);else da.set(k,[a,b])}
  const nachbarn=new Map(),dazu=(a,b)=>{if(!nachbarn.has(a))nachbarn.set(a,[]);nachbarn.get(a).push(b)};for(const [a,b] of da.values()){dazu(a,b);dazu(b,a)}
  const weg=(a,b)=>{const l=nachbarn.get(a),i=l.indexOf(b);if(i>=0)l.splice(i,1)},out=[];
  for(const [start,l] of nachbarn)while(l.length){const z=[start];let p=start;for(;;){const n=nachbarn.get(p)?.[0];if(n===undefined)break;weg(p,n);weg(n,p);if(n===start)break;z.push(n);p=n}if(z.length>2)out.push(z.map(n=>P[n]))}
  return out;
}
const flaeche=z=>{let a=0;for(let i=0;i<z.length;i++){const p=z[i],q=z[(i+1)%z.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
// Ecken, die auf einer Geraden liegen, sagen nichts.
function schlicht(z){let l=z;for(let runde=0;runde<3;runde++){const n=l.filter((p,i)=>{const a=l[(i+l.length-1)%l.length],b=l[(i+1)%l.length],dx=b[0]-a[0],dy=b[1]-a[1],w=Math.hypot(dx,dy);return w<1e-6||Math.abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)/w>.0008});if(n.length===l.length||n.length<3)break;l=n}return l}
const sauber=l=>l.map(schlicht).filter(z=>z.length>2&&Math.abs(flaeche(z))>.0004);

/* Der Schnitt eines Körpers in der Höhe z: Punkte und Strecken, dann als geschlossene Züge */
function strecken(d,z0){
  const z=z0+.00037,Q=punkte(),S=[],kreuz=(a,b)=>{const [p,q]=d[a]<d[b]||d[a]===d[b]&&(d[a+1]<d[b+1]||d[a+1]===d[b+1]&&d[a+2]<d[b+2])?[a,b]:[b,a],t=(z-d[p+2])/(d[q+2]-d[p+2]);return Q.nr(d[p]+(d[q]-d[p])*t,d[p+1]+(d[q+1]-d[p+1])*t)};
  for(let i=0;i<d.length;i+=9){const a=d[i+2]>z,b=d[i+5]>z,c=d[i+8]>z;if(a===b&&b===c)continue;const e=[];if(a!==b)e.push(kreuz(i,i+3));if(b!==c)e.push(kreuz(i+3,i+6));if(a!==c)e.push(kreuz(i,i+6));if(e.length===2)S.push(e)}
  return {P:Q.P,S};
}
const schnitt=(d,z)=>{const {P,S}=strecken(d,z);return sauber(zuege(P,S))};
/* Der Boden eines Raums: die Flächen, die unten liegen */
function boden(d){
  let tief=Infinity;for(let i=2;i<d.length;i+=3)tief=Math.min(tief,d[i]);const Q=punkte(),S=[];
  for(let i=0;i<d.length;i+=9){if(Math.max(d[i+2],d[i+5],d[i+8])>tief+.03)continue;const e=[Q.nr(d[i],d[i+1]),Q.nr(d[i+3],d[i+4]),Q.nr(d[i+6],d[i+7])];if(new Set(e).size<3)continue;S.push([e[0],e[1]],[e[1],e[2]],[e[2],e[0]])}
  return sauber(zuege(Q.P,S));
}
/* Das Rechteck um die Punkte: so steht ein Fenster im Grundriss, gleich wie fein sein Rahmen modelliert ist. Es liegt in einer der Richtungen (Winkel in Grad: gerade oder
   wie seine Wand), damit eine Klinke es nicht schief zieht; nur wenn keine passt, ist es das kleinste überhaupt. */
function rechteck(l,richtungen=[0]){
  const p=[...l].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),halb=q=>{const h=[];for(const x of q){while(h.length>1){const a=h[h.length-2],b=h[h.length-1];if((b[0]-a[0])*(x[1]-a[1])-(b[1]-a[1])*(x[0]-a[0])<=1e-12)h.pop();else break}h.push(x)}h.pop();return h},H=[...halb(p),...halb([...p].reverse())];if(H.length<2)return null;
  const um=(ux,uy)=>{let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;for(const q of H){const u=q[0]*ux+q[1]*uy,v=-q[0]*uy+q[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}return {f:(u1-u0)*(v1-v0),ux,uy,u0,u1,v0,v1}},besser=(a,b)=>!a||b.f<a.f-1e-9?b:a;
  let klein=null,best=null;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w>1e-6)klein=besser(klein,um((b[0]-a[0])/w,(b[1]-a[1])/w))}if(!klein)return null;
  for(const g of richtungen)best=besser(best,um(Math.cos(g*Math.PI/180),Math.sin(g*Math.PI/180)));if(!best||best.f>klein.f*1.5+.002)best=klein;let {ux,uy,u0,u1,v0,v1}=best;if(v1-v0>u1-u0)[ux,uy,u0,u1,v0,v1]=[-uy,ux,v0,v1,-u1,-u0];return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[u*ux-v*uy,u*uy+v*ux]);
}

/* ---------- Das Haus ---------- */
// Um wie viel Grad das Haus schräg steht, höchstens 45° nach jeder Seite: zuerst die häufigste Richtung der Wandflächen auf ein Grad, dann ihr genaues Mittel
function schraege(c){
  const l=[];for(const t of c.modell.teile){if(t.art!=='Wand'||c.verirrt.has(t.id)||!c.netze.has(t.id))continue;const d=c.netze.get(t.id);
    for(let i=0;i<d.length;i+=9){const ux=d[i+3]-d[i],uy=d[i+4]-d[i+1],uz=d[i+5]-d[i+2],vx=d[i+6]-d[i],vy=d[i+7]-d[i+1],vz=d[i+8]-d[i+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,f=Math.hypot(nx,ny,nz);if(f<1e-6||Math.abs(nz)>f*.1)continue;l.push([((Math.atan2(ny,nx)*180/Math.PI)%90+90)%90,f])}}
  const je=new Float64Array(90);for(const [g,f] of l)je[Math.floor(g)%90]+=f;let b=0,m=0;for(let g=0;g<90;g++){const f=je[(g+89)%90]+je[g]+je[(g+1)%90];if(f>m){m=f;b=g}}
  let summe=0,gewicht=0;for(const [g,f] of l){const a=((g-b-.5+135)%90)-45;if(Math.abs(a)<2){summe+=a*f;gewicht+=f}}let w=b+.5+(gewicht?summe/gewicht:0);if(w>45)w-=90;return Math.abs(w)<.05?0:Math.round(w*1000)/1000;
}
function grundrisse(c,{kanten=null,raeume=[],kurz=null}={}){
  if(!c?.box)return [];const buch=new Map(raeume.map(x=>[x.id,x])),dreh=schraege(c),w=-dreh*Math.PI/180,co=Math.cos(w),si=Math.sin(w),um=(x,y)=>[x*co-y*si,x*si+y*co],[x0,y0,,x1,y1]=c.box,ecken=[um(x0,y0),um(x1,y0),um(x1,y1),um(x0,y1)];
  // Bei einem schräg stehenden Haus ist die Hülle größer als das Haus: Dann zählen seine Wände.
  const alle=dreh?c.modell.teile.filter(t=>t.art==='Wand'&&c.netze.has(t.id)&&!c.verirrt.has(t.id)).flatMap(t=>{const d=c.netze.get(t.id),l=[];for(let i=0;i<d.length;i+=3)l.push(um(d[i],d[i+1]));return l}):ecken,o=[0,1].map(k=>alle.reduce((a,p)=>Math.min(a,p[k]),Infinity)),e=[0,1].map(k=>alle.reduce((a,p)=>Math.max(a,p[k]),-Infinity));
  const mm=([x,y])=>{const [a,b]=um(x,y);return [Math.round((a-o[0])*1000),Math.round((b-o[1])*1000)]},zug=z=>z.flatMap(mm);
  const weg=t=>c.verirrt.has(t.id)||!c.masse.has(t.id),runde=(x,k)=>Math.round(x*k)/k;
  return c.geschosse.map((g,i)=>{
    const hoehe=g.hoehe+Math.min(SCHNITT,g.naechstes!==null&&g.naechstes!==undefined?(g.naechstes-g.hoehe)*.45:SCHNITT),durch=t=>{const b=c.masse.get(t.id).box;return b[2]<hoehe-.001&&b[5]>hoehe+.001},r=[],w_=[],f=[],t_=[],s=new Set(),stufen=[];
    for(const x of g.raeume){const d=c.netze.get(x.id),p=d?boden(d).map(zug):[];if(!p.length)continue;const m=buch.get(x.id);
      r.push({k:kurz?kurz(x):'',nr:String(x.nr||'').slice(0,12),n:String(x.name||'').slice(0,60),...(x.kategorie?{c:String(x.kategorie).slice(0,60)}:{}),...(x.zonen?.length?{z:x.zonen.slice(0,4).map(q=>String(q).slice(0,60))}:{}),q:runde(m?.flaeche??x.flaeche??c.masse.get(x.id)?.unten??0,100),h:m?.hoehe?runde(m.hoehe,100):0,...(m?.aussen||x.aussen?{a:1}:{}),...(m?.aufenthalt?{l:1}:{}),p})}
    for(const t of c.modell.teile){
      if(weg(t)||!durch(t))continue;const d=c.netze.get(t.id);
      if(GESCHNITTEN.has(t.art)){const z=schnitt(d,hoehe).map(zug);if(z.length)w_.push(z)}
      else if(t.art==='Fenster'||t.art==='Tür'||t.art==='Platte'||t.art==='Stab'){const wand=c.masse.get(t.in)?.richtung,q=rechteck(strecken(d,hoehe).P,[dreh,...(Number.isFinite(wand)?[wand]:[])]);if(q)(t.art==='Tür'?t_:f).push(zug(q))}
    }
    // Stufen: die waagerechten Kanten unter dem Schnitt
    if(kanten)for(const t of c.modell.teile){if(weg(t)||!STUFEN.has(t.art))continue;const b=c.masse.get(t.id).box;if(b[5]<g.hoehe+.1||b[2]>hoehe)continue;const k=kanten(c.netze.get(t.id));
      for(let j=0;j<k.length;j+=6){if(Math.max(k[j+2],k[j+5])>hoehe||Math.min(k[j+2],k[j+5])<g.hoehe-.05||Math.abs(k[j+2]-k[j+5])>.005||Math.hypot(k[j]-k[j+3],k[j+1]-k[j+4])<.12)continue;const a=mm([k[j],k[j+1]]),b=mm([k[j+3],k[j+4]]),q=[a,b].sort((p,u)=>p[0]-u[0]||p[1]-u[1]).flat(),key=q.map(v=>Math.round(v/10)).join();if(s.has(key))continue;s.add(key);stufen.push(...q)}}
    const daten={mass:[Math.round((e[0]-o[0])*1000),Math.round((e[1]-o[1])*1000)],dreh,r,w:w_,f,t:t_,s:stufen};
    // Ein sehr großes Geschoss verliert zuerst die Stufen, dann die Fenster.
    if(JSON.stringify(daten).length>GRENZE)daten.s=[];if(JSON.stringify(daten).length>GRENZE)daten.f=[];
    return {nr:i,name:String(g.name||'Geschoss '+(i+1)).slice(0,120),hoehe:runde(g.hoehe,1000),daten};
  }).filter(g=>g.daten.r.length||g.daten.w.length);
}
return Object.freeze({VERSION,grundrisse,schnitt,boden,rechteck,flaeche});
});
