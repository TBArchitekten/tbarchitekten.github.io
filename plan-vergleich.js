/* TBA Office · Zwei Fassungen eines Plans vergleichen (22.12.2026, Claude; Edgar Martínez: «10 veces mejor»). Aus Bild und Text:
   welche Stellen sich geändert haben, welche Räume eine andere Fläche haben, neu sind oder fehlen, und daraus ein Vorschlag
   für den Änderungsvermerk. Gerechnet wird auf dem eigenen Rechner, ohne KI. Das Auge entscheidet: Das Überlagern zeigt,
   was nur im alten (rot) und was nur im neuen Plan steht (blau).
   Bilder: Graustufen (Uint8Array, 0 schwarz, 255 weiß), gleiche Größe. Ohne DOM: window.TBA_PLANVERGLEICH, module.exports. */
(function(root){
'use strict';
const TINTE=200,LEER=232;
const s=v=>v===undefined||v===null?'':String(v);
// Graustufen aus RGBA (Canvas)
function grau(rgba){const n=rgba.length>>2,g=new Uint8Array(n);for(let i=0,j=0;i<n;i++,j+=4){const a=rgba[j+3]/255;g[i]=255-(255-(rgba[j]*54+rgba[j+1]*183+rgba[j+2]*19>>8))*a}return g}

// Wie weit die Zeichnung auf dem Blatt gerutscht ist: Dunkelheit je Zeile und Spalte gegeneinander schieben.
function versatz(alt,neu,w,h,weit=60){
  const profil=b=>{const x=new Float64Array(w),y=new Float64Array(h),bis=Math.floor(w*.78);
    for(let r=0,i=0;r<h;r++){for(let c=0;c<w;c++,i++){if(c>=bis)continue;const d=255-b[i];if(d>30){x[c]+=d;y[r]+=d}}}return [x,y]};
  const [ax,ay]=profil(alt),[nx,ny]=profil(neu);
  const beste=(a,b)=>{let am=0,wert=-1;const n=a.length;for(let v=-weit;v<=weit;v++){let k=0;for(let i=Math.max(0,-v);i<Math.min(n,n-v);i++)k+=a[i]*b[i+v];k*=1-Math.abs(v)*1e-6;if(k>wert){wert=k;am=v}}return am};
  return {dx:beste(ax,nx),dy:beste(ay,ny)};
}
// Kleinster Grauwert in der Umgebung von einem Punkt: eine Linie, die um einen Bildpunkt wandert, zählt nicht als Änderung.
function duenn(b,w,h){
  const q=new Uint8Array(b.length),r=new Uint8Array(b.length);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)q[i]=Math.min(b[i],x?b[i-1]:255,x<w-1?b[i+1]:255);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)r[i]=Math.min(q[i],y?q[i-w]:255,y<h-1?q[i+w]:255);
  return r;
}
/* → {boxen:[{x,y,w,h,punkte,art}], anteil, dx, dy}: Stellen, an denen sich etwas geändert hat, in Bildpunkten des neuen Plans. Der
   Plankopf (unten rechts) zählt nicht: Index und Datum ändern sich immer. */
function stellen(alt,neu,w,h,{zelle=14,mindest=7,kopf=true}={}){
  const {dx,dy}=versatz(alt,neu,w,h),am=duenn(alt,w,h),nm=duenn(neu,w,h),gw=Math.ceil(w/zelle),gh=Math.ceil(h/zelle),plus=new Uint32Array(gw*gh),minus=new Uint32Array(gw*gh);
  let tinte=0,anders=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(kopf&&x>w*.78&&y>h*.5)continue;
    const n=neu[y*w+x],ax=x-dx,ay=y-dy,drin=ax>=0&&ay>=0&&ax<w&&ay<h,a=drin?alt[ay*w+ax]:255,z=Math.floor(y/zelle)*gw+Math.floor(x/zelle);
    if(n<TINTE){tinte++;if((drin?am[ay*w+ax]:255)>LEER){plus[z]++;anders++}}
    if(a<TINTE&&nm[y*w+x]>LEER){minus[z]++;anders++}
  }
  const voll=i=>plus[i]+minus[i]>=mindest,gesehen=new Uint8Array(gw*gh),boxen=[];
  for(let i=0;i<gw*gh;i++){
    if(gesehen[i]||!voll(i))continue;
    let x0=gw,y0=gh,x1=0,y1=0,p=0,m=0;const st=[i];gesehen[i]=1;
    while(st.length){const k=st.pop(),cx=k%gw,cy=(k-cx)/gw;x0=Math.min(x0,cx);x1=Math.max(x1,cx);y0=Math.min(y0,cy);y1=Math.max(y1,cy);p+=plus[k];m+=minus[k];
      for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const nx=cx+a,ny=cy+b;if(nx<0||ny<0||nx>=gw||ny>=gh)continue;const q=ny*gw+nx;if(!gesehen[q]&&voll(q)){gesehen[q]=1;st.push(q)}}}
    if(p+m>=mindest*2)boxen.push({x:x0*zelle,y:y0*zelle,w:(x1-x0+1)*zelle,h:(y1-y0+1)*zelle,punkte:p+m,art:p&&m?'geändert':p?'neu':'entfallen'});
  }
  return {boxen:boxen.sort((a,b)=>b.punkte-a.punkte),anteil:tinte?anders/tinte:0,dx,dy};
}
// Beide Fassungen übereinander als RGBA: gleich grau, nur alt rot, nur neu blau.
function ueberlagern(alt,neu,w,h,{dx=0,dy=0}={}){
  const am=duenn(alt,w,h),nm=duenn(neu,w,h),o=new Uint8ClampedArray(w*h*4);
  for(let y=0,i=0,j=0;y<h;y++)for(let x=0;x<w;x++,i++,j+=4){
    const ax=x-dx,ay=y-dy,drin=ax>=0&&ay>=0&&ax<w&&ay<h,q=drin?ay*w+ax:-1,a=drin?alt[q]:255,n=neu[i],av=drin?am[q]:255;
    let r,g,b;
    if(n<TINTE+30&&av>LEER){const t=n/255;r=0+t*255*.92;g=96+t*159;b=205+t*50}
    else if(a<TINTE+30&&nm[i]>LEER){const t=a/255;r=205+t*50;g=40+t*215;b=40+t*215}
    else{const v=Math.min(255,150+n*.42);r=g=b=v}
    o[j]=r;o[j+1]=g;o[j+2]=b;o[j+3]=255;
  }
  return o;
}

/* Räume: gleicher Name, nächste Lage. Eine Änderung zählt ab 0,1 m². */
function raumVergleich(alt=[],neu=[]){
  const rest=alt.map(r=>({...r})),aus={geaendert:[],neu:[],weg:[]},k=n=>s(n).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  for(const n of neu){
    const b=rest.filter(a=>k(a.name)===k(n.name)).sort((p,q)=>Math.hypot(p.x-n.x,p.y-n.y)-Math.hypot(q.x-n.x,q.y-n.y)||Math.abs(p.m2-n.m2)-Math.abs(q.m2-n.m2))[0];
    if(!b){aus.neu.push({name:n.name,m2:n.m2,x:n.x,y:n.y});continue}
    rest.splice(rest.indexOf(b),1);if(Math.abs(b.m2-n.m2)>=.1)aus.geaendert.push({name:n.name,alt:b.m2,neu:n.m2,x:n.x,y:n.y});
  }
  aus.weg=rest.map(r=>({name:r.name,m2:r.m2}));
  // Ein Raum an derselben Stelle mit neuem Namen ist umbenannt, nicht weg und neu.
  aus.umbenannt=[];
  for(const n of [...aus.neu]){const b=rest.find(a=>Math.hypot(a.x-n.x,a.y-n.y)<14&&aus.weg.some(w=>w.name===a.name&&w.m2===a.m2));if(!b)continue;
    aus.umbenannt.push({alt:b.name,neu:n.name});aus.neu.splice(aus.neu.indexOf(n),1);aus.weg.splice(aus.weg.findIndex(w=>w.name===b.name&&w.m2===b.m2),1);rest.splice(rest.indexOf(b),1);
    if(Math.abs(b.m2-n.m2)>=.1)aus.geaendert.push({name:n.name,alt:b.m2,neu:n.m2,x:n.x,y:n.y})}
  return aus;
}
const qm=n=>Number(n).toFixed(1).replace('.',',');
// Ein Name mit Komma steht in Anführungszeichen, sonst liest er sich wie zwei.
const nenne=n=>/,/.test(s(n))?'«'+n+'»':s(n);
const reihe=(l,mehr=0)=>{const x=mehr>0?[...l,mehr+' weitere']:l;return x.length<2?x.join(''):x.slice(0,-1).join(', ')+' und '+x.at(-1)};
// Welche Räume liegen in den geänderten Stellen? raeume mit Lage in Bildpunkten.
function orte(boxen,raeume,nah=90){
  const n=[];
  for(const b of boxen){
    const cx=b.x+b.w/2,cy=b.y+b.h/2,in_=raeume.filter(r=>r.x>=b.x-20&&r.x<=b.x+b.w+20&&r.y>=b.y-20&&r.y<=b.y+b.h+20);
    const t=in_.length&&in_.length<=3?in_:raeume.map(r=>({r,d:Math.hypot(r.x-cx,r.y-cy)})).filter(x=>x.d<nah).sort((p,q)=>p.d-q.d).slice(0,1).map(x=>x.r);
    for(const r of t)if(!n.includes(r.name))n.push(r.name);
  }
  return n;
}
/* Der Vorschlag für den Änderungsvermerk: kurze Sätze, wie man sie im Büro schreibt. Leer, wenn nichts zu sagen ist. */
function vermerk({raeume=null,boxen=[],namen=[],anteil=0}={}){
  const t=[];
  if(raeume){
    const g=[...raeume.geaendert].sort((a,b)=>Math.abs(b.neu-b.alt)-Math.abs(a.neu-a.alt));
    if(g.length)t.push(reihe(g.slice(0,4).map(r=>nenne(r.name)+' '+qm(r.neu)+' statt '+qm(r.alt)+' m²'),g.length-4));
    if(raeume.neu.length)t.push('neu: '+reihe(raeume.neu.slice(0,4).map(r=>nenne(r.name)+(r.m2?' ('+qm(r.m2)+' m²)':'')),raeume.neu.length-4));
    if(raeume.weg.length)t.push('entfallen: '+reihe(raeume.weg.slice(0,4).map(r=>nenne(r.name)),raeume.weg.length-4));
    if(raeume.umbenannt?.length)t.push(reihe(raeume.umbenannt.slice(0,3).map(r=>nenne(r.alt)+' heißt jetzt '+nenne(r.neu)),raeume.umbenannt.length-3));
  }
  if(anteil>.6)t.push('Zeichnung weitgehend neu');
  else if(boxen.length){
    const schon=new Set(raeume?[...raeume.geaendert,...raeume.neu,...(raeume.umbenannt||[]).map(r=>({name:r.neu}))].map(r=>r.name):[]),andere=namen.filter(n=>!schon.has(n));
    if(andere.length)t.push('Zeichnung geändert bei '+reihe(andere.slice(0,4).map(nenne),andere.length-4));
    else if(!t.length)t.push(boxen.length===1?'eine Stelle geändert':boxen.length+' Stellen geändert');
  }
  const x=t.join('; ');return x?x[0].toUpperCase()+x.slice(1):'';
}
const api={grau,versatz,stellen,ueberlagern,raumVergleich,orte,vermerk};
root.TBA_PLANVERGLEICH=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
