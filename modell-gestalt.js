/* TBA Office · Modell: die Körper aus der IFC-Datei holen (26.12.2026, Claude). web-ifc (That Open, MPL-2.0) rechnet sie aus: Wände mit ihren Öffnungen, Dächer,
   Treppen. Hier werden daraus Dreiecke je Bauteil, in Metern, z nach oben. Räume, von denen die Datei nur den Umriss kennt, bekommen daraus ihren Körper.
   Läuft im Worker des Browsers und in Node (Browser: self.TBA_MODELL_GESTALT, Node: module.exports). */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_MODELL_GESTALT=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const w=x=>x&&typeof x==='object'&&'value' in x?x.value:x,zahl=x=>Number(w(x)),punkt=p=>(p?.Coordinates||[]).map(zahl);
// Lage eines Teils: [Ursprung, x, y, z] in den Achsen der Welt
function achsen(p){const o=punkt(p?.Location),n=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},z=p?.Axis?n((p.Axis.DirectionRatios||[]).map(zahl)):[0,0,1];let x=p?.RefDirection?(p.RefDirection.DirectionRatios||[]).map(zahl):[1,0,0];if(x.length<3)x=[x[0]||0,x[1]||0,0];
  const s=x[0]*z[0]+x[1]*z[1]+x[2]*z[2];x=n(x.map((v,i)=>v-s*z[i]));const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return {o:[o[0]||0,o[1]||0,o[2]||0],x,y,z}}
const setze=(a,p)=>[0,1,2].map(i=>a.o[i]+a.x[i]*p[0]+a.y[i]*p[1]+a.z[i]*(p[2]||0)),welt=(l,p)=>{let q=[p[0],p[1],p[2]||0];for(let x=l,n=0;x&&n<30;x=x.PlacementRelTo,n++)if(x.RelativePlacement)q=setze(achsen(x.RelativePlacement),q);return q};
// Ein Vieleck im Grundriss in Dreiecke teilen: Ohren abschneiden
function ohren(p){
  const l=p.map((_,i)=>i),d=[],kreuz=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let f=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];f+=a[0]*b[1]-a[1]*b[0]}if(f<0)l.reverse();
  for(let n=0;l.length>3&&n<5000;n++){let gut=false;for(let i=0;i<l.length;i++){const a=p[l[(i+l.length-1)%l.length]],b=p[l[i]],c=p[l[(i+1)%l.length]];if(kreuz(a,b,c)<=1e-9)continue;if(l.some(k=>{const q=p[k];return q!==a&&q!==b&&q!==c&&kreuz(a,b,q)>=0&&kreuz(b,c,q)>=0&&kreuz(c,a,q)>=0}))continue;d.push([a,b,c]);l.splice(i,1);gut=true;break}if(!gut)return d}
  if(l.length===3)d.push(l.map(k=>p[k]));return d;
}
function linie(x){if(!x)return null;if(Array.isArray(x.Points))return x.Points.map(punkt);if(Array.isArray(x.Points?.CoordList))return x.Points.CoordList.map(q=>(Array.isArray(q)?q:[]).map(zahl));return null}
// Raum aus Umriss und Höhe: ein Prisma
function ausUmriss(api,m,id,hoehe,mal){
  let e;try{e=api.GetLine(m,id,true)}catch{return null}const l=(e?.Representation?.Representations||[]).filter(r=>/footprint|floorplan|plan|annotation/i.test(w(r.RepresentationIdentifier)||'')||/curveset|curve2d/i.test(w(r.RepresentationType)||'')).flatMap(r=>r.Items||[]).flatMap(i=>i.Elements||[i]).map(linie).filter(p=>p&&p.length>3);if(!l.length)return null;
  const flaeche=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-a[1]*b[0]},0)/2);let p=l.sort((a,b)=>flaeche(b)-flaeche(a))[0];const a=p[0],b=p[p.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)p=p.slice(0,-1);
  const q=p.map(x=>welt(e.ObjectPlacement,x).map(v=>v*mal)),z0=q[0][2],z1=z0+(hoehe>0?hoehe:2.5),o=[];for(const [x,y,z] of ohren(q)){o.push(x[0],x[1],z1,y[0],y[1],z1,z[0],z[1],z1,z[0],z[1],z0,y[0],y[1],z0,x[0],x[1],z0)}
  let f=0;for(let i=0;i<q.length;i++){const x=q[i],y=q[(i+1)%q.length];f+=x[0]*y[1]-x[1]*y[0]}for(let i=0;i<q.length;i++){let x=q[i],y=q[(i+1)%q.length];if(f<0)[x,y]=[y,x];o.push(x[0],x[1],z0,y[0],y[1],z0,y[0],y[1],z1,x[0],x[1],z0,y[0],y[1],z1,x[0],x[1],z1)}
  return Float32Array.from(o);
}
/* hole(W, api, bytes, modell, {fortschritt}) → {netze: Map(id → Float32Array), glas: Map(id → ab dieser Zahl ist es Glas)}
   W: das Modul web-ifc, api: eine fertige IfcAPI; modell aus ifc-lesen.js */
function hole(W,api,bytes,modell,{fortschritt=null}={}){
  const m=api.OpenModel(bytes,{COORDINATE_TO_ORIGIN:false}),netze=new Map(),glas=new Map(),formen=new Map(),alle=modell.teile.length+modell.raeume.length;let fertig=0;
  try{
    const form=id=>{let f=formen.get(id);if(!f){const g=api.GetGeometry(m,id);f=[api.GetVertexArray(g.GetVertexData(),g.GetVertexDataSize()).slice(),api.GetIndexArray(g.GetIndexData(),g.GetIndexDataSize()).slice()];g.delete();formen.set(id,f);if(formen.size>4000)formen.clear()}return f};
    const nimm=mesh=>{
      const g=mesh.geometries,n=g.size(),teile=[];let laenge=0,klar=0;
      for(let i=0;i<n;i++){const p=g.get(i),f=form(p.geometryExpressID),durch=p.color.w<.75;teile.push([f,Array.from(p.flatTransformation),durch]);laenge+=f[1].length*3;if(durch)klar+=f[1].length*3}
      teile.sort((a,b)=>a[2]-b[2]);
      if(!laenge)return;const d=new Float32Array(laenge);let k=0;
      // web-ifc stellt y nach oben; im Plan zeigt z nach oben
      for(const [[v,ix],T] of teile)for(let i=0;i<ix.length;i++){const q=ix[i]*6,a=v[q],b=v[q+1],c=v[q+2];d[k++]=T[0]*a+T[4]*b+T[8]*c+T[12];d[k++]=-(T[2]*a+T[6]*b+T[10]*c+T[14]);d[k++]=T[1]*a+T[5]*b+T[9]*c+T[13]}
      netze.set(mesh.expressID,d);if(klar)glas.set(mesh.expressID,laenge-klar);if(fortschritt&&++fertig%400===0)fortschritt(Math.min(1,fertig/Math.max(1,alle)));
    };
    api.StreamAllMeshes(m,nimm);for(const t of [W.IFCSPACE,W.IFCSITE])try{api.StreamAllMeshesWithTypes(m,[t],nimm)}catch{}
    for(const r of modell.raeume)if(!netze.has(r.id)){const d=ausUmriss(api,m,r.id,r.hoehe,modell.massstab);if(d&&d.length)netze.set(r.id,d)}
  }finally{api.CloseModel(m)}
  return {netze,glas};
}
/* Die Kanten eines Körpers für das Bild: wo zwei Flächen in verschiedene Richtungen schauen oder nur eine da ist. → Float32Array [x, y, z, x, y, z, …] */
function kanten(d){
  const x0=d[0],y0=d[1],z0=d[2],ecke=new Map(),k=new Map(),P=[],nr=i=>{const s=((Math.round((d[i]-x0)*500)+65536)*131072+Math.round((d[i+1]-y0)*500)+65536)*131072+Math.round((d[i+2]-z0)*500)+65536;let n=ecke.get(s);if(n===undefined){n=P.length/3;ecke.set(s,n);P.push(d[i],d[i+1],d[i+2])}return n};
  for(let i=0;i<d.length;i+=9){
    const ux=d[i+3]-d[i],uy=d[i+4]-d[i+1],uz=d[i+5]-d[i+2],vx=d[i+6]-d[i],vy=d[i+7]-d[i+1],vz=d[i+8]-d[i+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)continue;nx/=l;ny/=l;nz/=l;const e=[nr(i),nr(i+3),nr(i+6)];
    for(let j=0;j<3;j++){const a=e[j],b=e[(j+1)%3];if(a===b)continue;const s=a<b?a*4194304+b:b*4194304+a,q=k.get(s);if(!q)k.set(s,[nx,ny,nz,1]);else{q[3]=q[3]===1?(q[0]*nx+q[1]*ny+q[2]*nz>.93?0:2):q[3]}}
  }
  const o=[];for(const [s,q] of k)if(q[3]){const a=Math.floor(s/4194304),b=s%4194304;o.push(P[a*3],P[a*3+1],P[a*3+2],P[b*3],P[b*3+1],P[b*3+2])}return Float32Array.from(o);
}
return Object.freeze({hole,kanten,ohren,achsen});
});
