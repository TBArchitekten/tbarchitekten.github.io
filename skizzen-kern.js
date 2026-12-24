/* TBA Office · Skizzenbuch, das Rechnen (23.12.2026, Claude; Edgar Martínez: «una verdadera herramienta de Skizzen … cada Skizze se guarda dentro»).
   Eine Skizze ist eine Liste von Dingen (Striche, Formen, Flächen, Texte, Unterlagen, Marken) auf Blättern, die wie Transparentpapier
   übereinanderliegen. Gespeichert wird jeder Schritt, nie ein Bild: So lässt sich jeder Strich später noch verschieben, radieren und
   scharf drucken, und zwei Personen können zugleich zeichnen.
   Maße in Millimetern auf dem Papier, x nach rechts, y nach unten. Ohne DOM: im Browser window.TBA_SKIZZE_KERN, in Node module.exports. */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v),klemme=(v,a,b)=>v<a?a:v>b?b:v,misch=(a,b,t)=>a+(b-a)*t;
const abstand=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rund=(v,n=3)=>{const f=10**n;return Math.round(v*f)/f};

// ---------- Kennungen ----------
const ZEICHEN='abcdefghijkmnpqrstuvwxyz23456789';
function kennung(n=10){let o='';const r=root.crypto?.getRandomValues?root.crypto.getRandomValues(new Uint8Array(n)):Array.from({length:n},()=>Math.floor(Math.random()*256));for(const b of r)o+=ZEICHEN[b%ZEICHEN.length];return o}

// ---------- Punkte packen ----------
/* Ein Strich hat Hunderte Punkte. Gespeichert werden Unterschiede in ganzen Schritten, als kurzer Text: rund drei Zeichen je Punkt.
   Wie fein ein Schritt ist, richtet sich nach dem Zoom beim Zeichnen (feinheit: Schritte je mm als Zweierpotenz). */
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',B64R=new Uint8Array(128).fill(255);for(let i=0;i<64;i++)B64R[B64.charCodeAt(i)]=i;
function b64(b){let o='';for(let i=0;i<b.length;i+=3){const n=b[i]<<16|(b[i+1]||0)<<8|(b[i+2]||0);o+=B64[n>>18]+B64[n>>12&63]+(i+1<b.length?B64[n>>6&63]:'')+(i+2<b.length?B64[n&63]:'')}return o}
function b64zurueck(t){
  const n=Math.floor(t.length*3/4),b=new Uint8Array(n);let j=0;
  for(let i=0;i<t.length;i+=4){
    const w=k=>{const c=t.charCodeAt(i+k);if(Number.isNaN(c))return 0;const v=c<128?B64R[c]:255;if(v===255)throw Error('Strich nicht lesbar');return v},x=w(0)<<18|w(1)<<12|w(2)<<6|w(3);
    if(j<n)b[j++]=x>>16&255;if(j<n)b[j++]=x>>8&255;if(j<n)b[j++]=x&255;
  }
  return b;
}
const schreiber=()=>{const o=[];return {o,v(n){n=n>>>0;while(n>127){o.push(n&127|128);n>>>=7}o.push(n)},z(n){this.v(n<<1^n>>31)}}};
const leser=b=>{let i=0;return {v(){let n=0,k=0,x;do{if(i>=b.length)throw Error('Strich nicht lesbar');x=b[i++];n|=(x&127)<<k;k+=7}while(x&128);return n>>>0},z(){const n=this.v();return n>>>1^-(n&1)}}};
const feinheitFuer=pxJeMm=>klemme(Math.ceil(Math.log2(Math.max(.1,pxJeMm)*8)),3,16);
/* punkte: [[x,y,druck 0..1,neigung 0..1]]; Druck und Neigung nur, wenn sie sich ändern. */
function packe(punkte,feinheit=6){
  const f=2**feinheit,w=schreiber(),n=punkte.length,q=(i,k,m,d)=>Math.round(klemme(punkte[i][k]??d,0,1)*m),druck=punkte.some((p,i)=>q(i,2,255,.5)!==q(0,2,255,.5)),neig=punkte.some((_,i)=>q(i,3,63,0)>0);
  w.v(1);w.v(feinheit);w.v(n);w.v((druck?1:0)|(neig?2:0));
  let x=0,y=0;for(const p of punkte){const a=Math.round(p[0]*f),b=Math.round(p[1]*f);w.z(a-x);w.z(b-y);x=a;y=b}
  let v=0;if(n&&!druck)w.v(q(0,2,255,.5));else for(let i=0;i<n;i++){const d=q(i,2,255,.5);w.z(d-v);v=d}
  if(neig){v=0;for(let i=0;i<n;i++){const d=q(i,3,63,0);w.z(d-v);v=d}}
  return b64(w.o);
}
function entpacke(text){
  const r=leser(b64zurueck(s(text)));if(r.v()!==1)throw Error('Strich nicht lesbar');
  const f=2**r.v(),n=r.v(),art=r.v(),l=new Array(n);if(n>200000)throw Error('Strich nicht lesbar');
  let x=0,y=0;for(let i=0;i<n;i++){x+=r.z();y+=r.z();l[i]=[x/f,y/f,.5,0]}
  if(n){if(art&1){let v=0;for(let i=0;i<n;i++){v+=r.z();l[i][2]=v/255}}else{const v=r.v()/255;for(const p of l)p[2]=v}}
  if(art&2){let v=0;for(let i=0;i<n;i++){v+=r.z();l[i][3]=v/63}}
  return l;
}

// Wie fein ein Strich gespeichert ist; daran steht, bei welchem Zoom er entstand (feinheitFuer).
const feinheitVon=text=>{try{return klemme(b64zurueck(s(text).slice(0,4))[1]||6,3,16)}catch{return 6}};

// ---------- Glätten ----------
/* Was der Stift liefert, zittert und kommt ungleich dicht. glaetter(px) nimmt Rohpunkte an und behält so viele, wie die Kurve braucht:
   auf geraden Strecken wenige, in Bögen viele. px: Millimeter je Bildpunkt beim Zeichnen; ruhe 0..1: wie stark beruhigt wird. */
function glaetter(px,{ruhe=.3,weit=4,fein=.14}={}){
  const l=[],roh=[];let v=null;const a=1-klemme(ruhe,0,.85),auslassen=[];
  const abweichung=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);return n<1e-9?abstand(p,a):Math.abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)/n};
  return {punkte:l,
    dazu(p){
      roh.push(p);
      if(!v){v=[p[0],p[1],p[2],p[3]||0];l.push([...v]);return true}
      v=[misch(v[0],p[0],a),misch(v[1],p[1],a),misch(v[2],p[2],.5),misch(v[3],p[3]||0,.4)];
      const letzter=l.at(-1),d=abstand(v,letzter);if(d<.7*px)return false;
      const gerade=l.length>1&&d<weit*px&&Math.abs(v[2]-letzter[2])<.06&&Math.abs(v[3]-letzter[3])<.08&&[...auslassen,v].every(q=>abweichung(q,letzter,v)<fein*px);
      if(gerade&&auslassen.length<12){auslassen.push([...v]);return true}
      const zu=auslassen.pop();auslassen.length=0;l.push(zu||[...v]);if(zu&&abstand(v,zu)>=.7*px)auslassen.push([...v]);return true;
    },
    // Für das Bild während des Zeichnens: bis zur Spitze des Stifts, dazu, was der Browser vorhersagt
    jetzt(voraus=[]){const q=[...l];if(auslassen.length)q.push(auslassen.at(-1));const r=roh.at(-1);if(r&&abstand(r,q.at(-1))>.2*px)q.push([r[0],r[1],v[2],v[3]]);for(const p of voraus)q.push([p[0],p[1],v[2],v[3]]);return q},
    fertig(){const q=this.jetzt();return q},roh
  };
}

// ---------- Breite eines Strichs ----------
/* Jedes Werkzeug hat seine Hand: Fineliner und Marker bleiben gleich breit, Feder und Pinsel leben vom Druck, der Bleistift wird flach
   gehalten breit. Ohne Druck (Finger, Maus) macht die Geschwindigkeit den Unterschied. */
const WERKZEUGE={
  fein:{name:'Fineliner',gleich:true,groesse:.35,min:.05,max:4,farbe:'tinte'},
  feder:{name:'Füller',groesse:.7,min:.15,max:6,farbe:'tinte',druck:[.42,1.25],spitz:1.6},
  blei:{name:'Bleistift',groesse:.6,min:.2,max:6,farbe:'graphit',druck:[.7,.55],neigung:9,korn:true},
  marker:{name:'Marker',gleich:true,groesse:6,min:1,max:40,farbe:'grau3',deck:.42,mal:true},
  pinsel:{name:'Pinsel',groesse:2.4,min:.5,max:24,farbe:'tinte',druck:[.12,1.75],spitz:5}
};
const werkzeug=k=>WERKZEUGE[k]||WERKZEUGE.fein;
/* → [[x,y,radius,schwärze 0..1]] */
function radien(punkte,w,g,{echt=true}={}){
  const W=werkzeug(w),n=punkte.length,h=g/2;if(W.gleich)return punkte.map(p=>[p[0],p[1],h,1]);
  const [d0,d1]=W.druck,weg=[0];for(let i=1;i<n;i++)weg.push(weg[i-1]+abstand(punkte[i],punkte[i-1]));const lang=weg[n-1]||0;
  let tempo=0;const l=punkte.map((p,i)=>{
    let d=p[2];if(!echt){const t=i?klemme(abstand(p,punkte[i-1])/Math.max(g*2.4,.6),0,1):0;tempo=misch(tempo,t,.28);d=.62-.34*tempo}
    let r=h*(d0+d1*Math.pow(klemme(d,0,1),w==='pinsel'?1.25:.85));
    if(W.neigung&&p[3]>.02)r*=1+W.neigung*Math.pow(p[3],1.3);
    if(W.spitz&&!echt){const t=Math.max(g*W.spitz,.01),e=x=>.25+.75*Math.sin(klemme(x/t,0,1)*Math.PI/2);r*=e(weg[i])*(w==='pinsel'?e(lang-weg[i]):Math.max(.55,e(lang-weg[i])))}
    const dunkel=W.korn?klemme((echt?.18+.9*Math.pow(d,.9):.62)*(1-.55*klemme(p[3]||0,0,1)),.08,1):1;
    return [p[0],p[1],Math.max(r,g*.06),dunkel];
  });
  // Breite nie sprunghaft: ein Hauch Nachlauf in beide Richtungen
  for(let i=1;i<n;i++)l[i][2]=misch(l[i-1][2],l[i][2],.62);for(let i=n-2;i>=0;i--)l[i][2]=misch(l[i+1][2],l[i][2],.7);
  return l;
}

// ---------- Umriss: aus Punkten mit Radius eine Fläche ----------
/* Der Pfad wird in ein Ziel geschrieben (m,l,q,c,z): Path2D im Browser, Text für SVG, Befehle für PDF. Wo die Kurve enger wird als der Strich breit
   ist, würde sich der Rand überschlagen; dort endet ein Teilstück rund und das nächste beginnt rund. Alle Teilstücke laufen gleich herum. */
const K4=.5522847498;
function halbkreis(z,x,y,r,wx,wy,erst){ // vom Punkt (x+wx·r) über die Spitze zum Gegenpunkt; (wx,wy) Einheitsvektor, Drehsinn: (wx,wy) → (−wy,wx)
  const tx=-wy,ty=wx,k=K4*r;if(erst)z.m(x+wx*r,y+wy*r);
  z.c(x+wx*r+tx*k,y+wy*r+ty*k,x+tx*r+wx*k,y+ty*r+wy*k,x+tx*r,y+ty*r);
  z.c(x+tx*r-wx*k,y+ty*r-wy*k,x-wx*r+tx*k,y-wy*r+ty*k,x-wx*r,y-wy*r);
}
function kreis(z,x,y,r){halbkreis(z,x,y,r,1,0,true);halbkreis(z,x,y,r,-1,0,false);z.z()}
const mitte=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function seite(z,l){ // weiche Linie durch die Randpunkte
  if(l.length<3){for(let i=1;i<l.length;i++)z.l(l[i][0],l[i][1]);return}
  for(let i=1;i<l.length-1;i++){const m=i===l.length-2?l[i+1]:mitte(l[i],l[i+1]);z.q(l[i][0],l[i][1],m[0],m[1])}
}
function teilstueck(z,p,t){
  const n=p.length;if(n===1){kreis(z,p[0][0],p[0][1],p[0][2]);return}
  const re=[],li=[];for(let i=0;i<n;i++){const [x,y,r]=p[i],nx=-t[i][1],ny=t[i][0];re.push([x-nx*r,y-ny*r]);li.push([x+nx*r,y+ny*r])}
  const a=p[0],e=p[n-1],ta=t[0],te=t[n-1];
  // Anfang rund: von links über hinten nach rechts; dann rechts entlang, Ende rund, links zurück
  halbkreis(z,a[0],a[1],a[2],-ta[1],ta[0],true);seite(z,re);
  halbkreis(z,e[0],e[1],e[2],te[1],-te[0],false);li.reverse();seite(z,li);z.z();
}
function umriss(z,radius){
  const p=[];for(const q of radius){const v=p.at(-1);if(!v||abstand(v,q)>Math.max(1e-6,.02*q[2]))p.push(q);else if(q[2]>v[2])v[2]=q[2]}
  if(!p.length)return z;if(p.length===1){kreis(z,p[0][0],p[0][1],p[0][2]);return z}
  const n=p.length,r=[];for(let i=0;i<n-1;i++){const d=abstand(p[i],p[i+1]);r.push([(p[i+1][0]-p[i][0])/d,(p[i+1][1]-p[i][1])/d,d])}
  const t=p.map((_,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(n-2,i)],x=a[0]+b[0],y=a[1]+b[1],d=Math.hypot(x,y);return d<1e-6?[b[0],b[1]]:[x/d,y/d]});
  let von=0;
  for(let i=1;i<n-1;i++){
    const a=r[i-1],b=r[i],cos=a[0]*b[0]+a[1]*b[1],halb=cos<=-1+1e-9?1e6:Math.sqrt((1-cos)/(1+cos)); // tan(halber Winkel)
    if(cos<.2||p[i][2]*halb>.48*Math.min(a[2],b[2])){
      if(i>von){const tt=t.slice(von,i+1);tt[tt.length-1]=[a[0],a[1]];if(von>0)tt[0]=[r[von][0],r[von][1]];teilstueck(z,p.slice(von,i+1),tt)}von=i;
    }
  }
  const tt=t.slice(von);if(von>0)tt[0]=[r[von][0],r[von][1]];teilstueck(z,p.slice(von),tt);return z;
}
// Die Mittellinie eines gleich breiten Strichs
function linie(z,p){
  if(!p.length)return z;z.m(p[0][0],p[0][1]);if(p.length===1){z.l(p[0][0]+1e-4,p[0][1]);return z}if(p.length===2){z.l(p[1][0],p[1][1]);return z}
  for(let i=1;i<p.length-1;i++){const m=i===p.length-2?p[i+1]:mitte(p[i],p[i+1]);z.q(p[i][0],p[i][1],m[0],m[1])}return z;
}
// Ein Ziel, das SVG-Text schreibt; n: Nachkommastellen
function svgPfad(n=2){let o='';const f=v=>{const t=(Math.round(v*10**n)/10**n).toString();return t};return {m(x,y){o+='M'+f(x)+' '+f(y)},l(x,y){o+='L'+f(x)+' '+f(y)},q(a,b,x,y){o+='Q'+f(a)+' '+f(b)+' '+f(x)+' '+f(y)},c(a,b,c,d,x,y){o+='C'+f(a)+' '+f(b)+' '+f(c)+' '+f(d)+' '+f(x)+' '+f(y)},z(){o+='Z'},toString:()=>o}}
/* Bleistift: Läufe gleicher Schwärze (stufen), damit jeder Lauf sein Korn bekommt; benachbarte Läufe teilen einen Punkt. */
function laeufe(radius,stufen=8){
  const l=[];let von=0;const st=q=>klemme(Math.round(q[3]*stufen),1,stufen);
  for(let i=1;i<=radius.length;i++){const jetzt=st(radius[von]);if(i===radius.length||(Math.abs(st(radius[i])-jetzt)>=1&&i-von>=3)){l.push({stufe:jetzt,punkte:radius.slice(von,Math.min(i+1,radius.length))});von=i}}
  return l;
}

// ---------- Ausmaße und Treffer ----------
const leer=()=>[Infinity,Infinity,-Infinity,-Infinity],istLeer=k=>!(k[2]>=k[0]);
const vereint=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],weiter=(k,r)=>[k[0]-r,k[1]-r,k[2]+r,k[3]+r];
const schneidet=(a,b)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
function kasten(punkte,r=0){let k=leer();for(const p of punkte){if(p[0]<k[0])k[0]=p[0];if(p[1]<k[1])k[1]=p[1];if(p[0]>k[2])k[2]=p[0];if(p[1]>k[3])k[3]=p[1]}return istLeer(k)?k:weiter(k,r)}
function zumSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,t=n?klemme(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n,0,1):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
const zurLinie=(p,l)=>{if(l.length===1)return abstand(p,l[0]);let d=Infinity;for(let i=1;i<l.length;i++)d=Math.min(d,zumSegment(p,l[i-1],l[i]));return d};
function innen(p,v){let ja=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],b=v[j];if(a[1]>p[1]!==b[1]>p[1]&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])ja=!ja}return ja}
const flaeche=v=>{let f=0;for(let i=0,j=v.length-1;i<v.length;j=i++)f+=(v[j][0]+v[i][0])*(v[j][1]-v[i][1]);return Math.abs(f)/2};
const laenge=l=>{let d=0;for(let i=1;i<l.length;i++)d+=abstand(l[i-1],l[i]);return d};
function schwerpunkt(v){let x=0,y=0,f=0;for(let i=0,j=v.length-1;i<v.length;j=i++){const k=v[j][0]*v[i][1]-v[i][0]*v[j][1];x+=(v[j][0]+v[i][0])*k;y+=(v[j][1]+v[i][1])*k;f+=k}if(Math.abs(f)<1e-9){const k=kasten(v);return [(k[0]+k[2])/2,(k[1]+k[3])/2]}return [x/(3*f),y/(3*f)]}

// ---------- Radieren ----------
/* Nimmt aus einem Strich heraus, was unter dem Radierer liegt. → null, wenn er nichts trifft; sonst die Reste (auch keine). */
function radiere(punkte,spur,r,halb=0){
  const nah=q=>zurLinie(q,spur)<=r+halb*.6,k=kasten(spur,r+halb);if(!schneidet(k,kasten(punkte,halb)))return null;
  if(punkte.length===1)return nah(punkte[0])?[]:null;
  // dicht genug, dass der Radierer zwischen zwei Punkten nicht durchrutscht
  const d=[punkte[0]],schritt=Math.max(r*.35,.02);
  for(let i=1;i<punkte.length;i++){const a=punkte[i-1],b=punkte[i],l=abstand(a,b),ueber=zumKasten(a,b,k),n=ueber?Math.min(400,Math.ceil(l/schritt)):1;for(let j=1;j<=n;j++){const t=j/n;d.push(j===n?b:[misch(a[0],b[0],t),misch(a[1],b[1],t),misch(a[2],b[2],t),misch(a[3]||0,b[3]||0,t)])}}
  const weg=d.map(nah);if(!weg.some(Boolean))return null;
  const grenze=(drin,draussen)=>{let a=draussen,b=drin;for(let i=0;i<7;i++){const m=[misch(a[0],b[0],.5),misch(a[1],b[1],.5),misch(a[2],b[2],.5),misch(a[3]||0,b[3]||0,.5)];if(nah(m))b=m;else a=m}return a};
  const reste=[];let lauf=null;
  for(let i=0;i<d.length;i++){
    if(weg[i]){if(lauf){lauf.push(grenze(d[i],d[i-1]));reste.push(lauf);lauf=null}continue}
    if(!lauf)lauf=i?[grenze(d[i-1],d[i])]:[];lauf.push(d[i]);
  }
  if(lauf)reste.push(lauf);
  return reste.filter(l=>laenge(l)>Math.max(.15,halb*.5)).map(ausduennen);
}
const zumKasten=(a,b,k)=>schneidet(kasten([a,b]),k);
// Zwischenpunkte, die auf der Geraden liegen, braucht niemand mehr.
function ausduennen(l){if(l.length<3)return l;const o=[l[0]];for(let i=1;i<l.length-1;i++){const a=o.at(-1),b=l[i+1],p=l[i];if(zumSegment(p,a,b)>.004||Math.abs(p[2]-a[2])>.05||abstand(a,p)>4)o.push(p)}o.push(l.at(-1));return o}

// ---------- Formen erkennen ----------
/* Wer den Stift am Ende still hält, meint eine Form: Linie, Bogen, Kreis, Ellipse, Rechteck, Dreieck, Vieleck, Linienzug. → {form,punkte} oder null.
   fang: Richtungen in Grad, an denen eine Linie einrastet (nur, wenn sie ohnehin fast so liegt). */
function ecken(p,eps){
  const n=p.length,halt=new Uint8Array(n);halt[0]=halt[n-1]=1;const st=[[0,n-1]];
  while(st.length){const [a,b]=st.pop();let m=0,k=-1;for(let i=a+1;i<b;i++){const d=zumSegment(p[i],p[a],p[b]);if(d>m){m=d;k=i}}if(m>eps){halt[k]=1;st.push([a,k],[k,b])}}
  return p.filter((_,i)=>halt[i]);
}
const winkel=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,anWinkel=w=>((w%180)+180)%180;
function rasten(a,b,fang=[0,45,90,135],grad=3.2){
  const w=anWinkel(winkel(a,b));let z=null;for(const f of fang){const d=Math.min(Math.abs(w-anWinkel(f)),180-Math.abs(w-anWinkel(f)));if(d<=grad&&(!z||d<z.d))z={f:anWinkel(f),d}}
  if(!z)return [a,b];const l=abstand(a,b),r=z.f*Math.PI/180,vor=Math.cos(r)*(b[0]-a[0])+Math.sin(r)*(b[1]-a[1])<0?-1:1;return [a,[a[0]+vor*Math.cos(r)*l,a[1]+vor*Math.sin(r)*l]];
}
function kreisDurch(p){ // Kreis mit kleinstem Fehler (Kåsa)
  let sx=0,sy=0,sxx=0,syy=0,sxy=0,sz=0,sxz=0,syz=0;const n=p.length,[ox,oy]=p[0];
  for(const q of p){const x=q[0]-ox,y=q[1]-oy,z=x*x+y*y;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;sz+=z;sxz+=x*z;syz+=y*z}
  const a=sxx-sx*sx/n,b=sxy-sx*sy/n,c=syy-sy*sy/n,d=(sxz-sx*sz/n)/2,e=(syz-sy*sz/n)/2,det=a*c-b*b;if(Math.abs(det)<1e-9)return null;
  const mx=(d*c-b*e)/det,my=(a*e-b*d)/det,r=Math.sqrt(mx*mx+my*my+(sz-2*mx*sx-2*my*sy)/n);let f=0;for(const q of p)f=Math.max(f,Math.abs(Math.hypot(q[0]-ox-mx,q[1]-oy-my)-r));
  return {m:[mx+ox,my+oy],r,fehler:f};
}
function gleichmaessig(p,n){const l=laenge(p),o=[p[0]];let i=1,rest=l/(n-1),a=p[0];while(o.length<n-1&&i<p.length){const d=abstand(a,p[i]);if(d>=rest){const t=rest/d;a=[misch(a[0],p[i][0],t),misch(a[1],p[i][1],t)];o.push(a);rest=l/(n-1)}else{rest-=d;a=p[i++]}}o.push(p.at(-1));return o}
function ellipsePunkte(m,a,b,w,n=48){const o=[],c=Math.cos(w),d=Math.sin(w);for(let i=0;i<=n;i++){const t=i/n*2*Math.PI,x=a*Math.cos(t),y=b*Math.sin(t);o.push([m[0]+x*c-y*d,m[1]+x*d+y*c])}return o}
function erkenne(roh,{fang=[0,45,90,135],klein=2}={}){
  if(roh.length<2)return null;const p=gleichmaessig(roh.map(q=>[q[0],q[1]]),Math.min(120,Math.max(24,roh.length))),l=laenge(p),k=kasten(p),dia=Math.hypot(k[2]-k[0],k[3]-k[1]);if(dia<klein)return null;
  const a=p[0],e=p.at(-1),sehne=abstand(a,e),weit=Math.max(...p.map(q=>zumSegment(q,a,e)));
  if(sehne>.8*l&&weit<.055*sehne)return {form:'linie',punkte:rasten(a,e,fang)};
  if(sehne<.2*l){
    const zu=[...p.slice(0,-1),a];
    // Kreis und Ellipse: Hauptachsen aus der Streuung, dann der Fehler am Rand
    const m=schwerpunkt(p);let xx=0,yy=0,xy=0;for(const q of p){const x=q[0]-m[0],y=q[1]-m[1];xx+=x*x;yy+=y*y;xy+=x*y}
    const w=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(w),d=Math.sin(w);let A=0,B=0;const um=p.map(q=>{const x=q[0]-m[0],y=q[1]-m[1];return [x*c+y*d,-x*d+y*c]});for(const q of um){A=Math.max(A,Math.abs(q[0]));B=Math.max(B,Math.abs(q[1]))}
    const fehler=um.reduce((n,q)=>n+Math.abs(Math.hypot(q[0]/A,q[1]/B)-1),0)/um.length;
    const eck=ecken([...p,a],dia*.07).slice(0,-1),en=eck.length>2&&abstand(eck[0],eck.at(-1))<dia*.16?eck.slice(0,-1):eck;
    // Beginnt der Zug mitten auf einer Seite, ist der Anfang keine Ecke.
    let v=en;if(v.length>=4){const i=0,vor=v.at(-1),nach=v[1],b=Math.abs(anWinkel(winkel(vor,v[i]))-anWinkel(winkel(v[i],nach)));if(Math.min(b,180-b)<18)v=v.slice(1)}
    const eckig=v.length>=3&&v.length<=8?zu.reduce((n,q)=>Math.max(n,Math.min(...v.map((_,i)=>zumSegment(q,v[i],v[(i+1)%v.length])))),0)/dia:1;
    if(fehler<.075&&!(v.length===4&&eckig<.035&&fehler>.05)){if(B/A>.86){const r=(A+B)/2;return {form:'kreis',punkte:ellipsePunkte(m,r,r,0),m,r}}return {form:'ellipse',punkte:ellipsePunkte(m,A,B,Math.abs(Math.sin(2*w))<.12?Math.round(w/(Math.PI/2))*(Math.PI/2):w),m,a:A,b:B}}
    if(v.length===4&&eckig<.09){
      const ws=v.map((q,i)=>{const x=v[(i+3)%4],y=v[(i+1)%4],c=((x[0]-q[0])*(y[0]-q[0])+(x[1]-q[1])*(y[1]-q[1]))/(abstand(x,q)*abstand(y,q));return Math.acos(klemme(c,-1,1))*180/Math.PI});
      if(ws.every(x=>Math.abs(x-90)<17))return {form:'rechteck',punkte:rechteck(v,fang)};
    }
    if(v.length>=3&&v.length<=8&&eckig<.085)return {form:v.length===3?'dreieck':'vieleck',punkte:[...v,v[0]]};
    return null;
  }
  const b=kreisDurch(p);if(b&&b.fehler<.035*l&&b.r<4*l&&weit>.05*sehne){
    const w0=Math.atan2(a[1]-b.m[1],a[0]-b.m[0]);let w=0,v=w0;for(const q of p){let x=Math.atan2(q[1]-b.m[1],q[0]-b.m[0])-v;x=Math.atan2(Math.sin(x),Math.cos(x));w+=x;v+=x}
    if(Math.abs(w)>.18){const n=Math.max(10,Math.ceil(Math.abs(w)*12)),o=[];for(let i=0;i<=n;i++){const t=w0+w*i/n;o.push([b.m[0]+b.r*Math.cos(t),b.m[1]+b.r*Math.sin(t)])}return {form:'bogen',punkte:o}}
  }
  const z=ecken(p,dia*.05);if(z.length>=3&&z.length<=9&&p.every(q=>zurLinie(q,z)<.055*dia))return {form:'zug',punkte:z};
  return null;
}
function rechteck(v,fang){ // rechtwinklig gemacht, um den Schwerpunkt, nach der längsten Seite gerichtet
  const m=[v.reduce((n,q)=>n+q[0],0)/4,v.reduce((n,q)=>n+q[1],0)/4],lang=abstand(v[0],v[1])+abstand(v[2],v[3])>=abstand(v[1],v[2])+abstand(v[3],v[0])?0:1;
  const r1=[v[(lang+1)%4][0]-v[lang][0],v[(lang+1)%4][1]-v[lang][1]],r2=[v[(lang+2)%4][0]-v[(lang+3)%4][0],v[(lang+2)%4][1]-v[(lang+3)%4][1]],[,b]=rasten([0,0],[r1[0]+r2[0],r1[1]+r2[1]],fang,6),n=Math.hypot(b[0],b[1])||1,x=[b[0]/n,b[1]/n],y=[-x[1],x[0]];
  const A=(abstand(v[lang],v[(lang+1)%4])+abstand(v[(lang+2)%4],v[(lang+3)%4]))/4,B=(abstand(v[(lang+1)%4],v[(lang+2)%4])+abstand(v[(lang+3)%4],v[lang]))/4;
  const e=(i,j)=>[m[0]+x[0]*A*i+y[0]*B*j,m[1]+x[1]*A*i+y[1]*B*j],o=[e(-1,-1),e(1,-1),e(1,1),e(-1,1)];return [...o,o[0]];
}

// Ecken einer Form so dicht mit Punkten, dass der Strich sie wie von Hand gezogen trägt
function dicht(p,schritt,druck=.5){const o=[];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(abstand(a,b)/schritt));for(let j=i===1?0:1;j<=n;j++)o.push([misch(a[0],b[0],j/n),misch(a[1],b[1],j/n),druck,0])}return o}

// ---------- Maßstab ----------
/* 1:100 heißt: ein Millimeter auf dem Papier sind 100 mm in Wirklichkeit. */
function massstabAus(t){const m=/(?:^|[^\d.,])1\s*[:/]\s*(\d{1,3}(?:[.\s]\d{3})+|\d{1,6})(?![\d])/.exec(s(t));if(!m)return 0;const n=Number(m[1].replace(/[.\s]/g,''));return n>=1&&n<=200000?n:0}
const massstabText=m=>Number(m).toLocaleString('de-DE',{useGrouping:false,maximumFractionDigits:2}),zahlDe=(v,n)=>v.toLocaleString('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n});
function meter(mm,m){const w=mm*m/1000;return w<.995&&m<=20?zahlDe(w*100,1)+' cm':zahlDe(w,2)+' m'}
function quadrat(mm2,m){const w=mm2*m*m/1e6;return zahlDe(w,w>=1000?0:w>=100?1:2)+' m²'}
/* Eine bekannte Strecke stellt den Maßstab ein: gezeichnete Länge in mm, wirkliche in m. Liegt er nah an einem üblichen, gilt der übliche. */
const UEBLICH=[1,2,5,10,20,25,33.333,50,75,100,125,200,250,300,400,500,750,1000,2000,2500,5000,10000,25000];
function eichen(mm,m){if(!(mm>0)||!(m>0))return 0;const w=m*1000/mm,u=UEBLICH.find(x=>Math.abs(x/w-1)<.006);return u||rund(w,2)}
const meterAus=t=>{const m=/^\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\s*$/i.exec(s(t));if(!m)return 0;const w=Number(m[1].replace(',','.')),e=(m[2]||'m').toLowerCase();return w>0?e==='mm'?w/1000:e==='cm'?w/100:w:0};

// ---------- Das Dokument und seine Schritte ----------
/* Schritte (eine Liste je Sicherung): ['+',ding] kommt dazu · ['-',id] geht · ['~',id,{…}] ändert sich · ['b',{…}] ein Blatt (neu oder geändert) ·
   ['x',blattId] Blatt weg · ['s',{…}] die Seite (Papier, Maßstab). nr: die Nummer aus der Datenbank. Sie ordnet alles: Bei allen steht am Ende, was
   herauskommt, wenn man die Schritte in dieser Reihenfolge anwendet, gleich, wann sie bei wem ankommen.
   Eigenes ohne Nummer gilt vorerst als zuletzt, in der Reihenfolge, in der es geschah (NEU+1, NEU+2 …). Trifft es sich mit Fremdem, wartet das
   Fremde, bis die eigene Nummer da ist (bestaetigt). Je Eigenschaft gilt der spätere Schritt; gelöscht bleibt gelöscht, bis es jemand wieder holt; ein
   Ding, das wieder da ist, ist so, wie es geholt wurde, mit dem, was danach geschah.
   Wie hoch ein Ding liegt, trägt es selbst (z: eins über allem, was beim Zeichnen da war): So liegt nach «Rückgängig» alles, wie es lag. */
const BLATT0='b0',NEU=2**52,unterwegs=n=>n>=NEU;
// Eine Zeile der Datenbank trägt mehrere Schritte unter einer Nummer; auch sie haben eine Reihenfolge.
const nummer=(nr,k)=>nr+Math.min(k,2**20-1)*2**-20;
const ERSTES=()=>[{id:BLATT0,name:'Blatt 1',da:1,nr:0}];
/* stand: je Ding {da: Nummer, bei der es kam oder ging, f: je geänderte Eigenschaft ihre Nummer}; '' ist die Seite. nummern: welche vorläufige Nummer ein
   eigener Schritt hat. vorab: Änderungen an Dingen, die gerade nicht da sind. beiseite: was gerade geschrieben oder radiert wird. probe: was beim Ziehen
   schon zu sehen, aber noch kein Schritt ist, je Ding und Eigenschaft der Wert, der wirklich gilt. folge: die Schritte der Blätter; es sind wenige, sie
   werden der Reihe nach neu gelesen, wenn einer dazwischen gehört. */
function dokument(){return {dinge:new Map(),blaetter:ERSTES(),seite:{papier:'punkte',ton:'weiss',weite:5,massstab:0},stand:new Map(),bis:0,lauf:0,hoch:0,wartet:[],zaehler:0,nummern:new WeakMap(),vorab:new Map(),beiseite:new Map(),probe:new Map(),folge:[]}}
function blattVon(d,id){return d.blaetter.find(b=>b.id===id)}
const ding=(d,i)=>d.dinge.get(i)||d.beiseite.get(i)||null;
function schritt(d,o,nr){
  const [was,a,b]=o;let n=nr;if(n===undefined){n=NEU+ ++d.zaehler;const l=d.nummern.get(o);if(l)l.push(n);else d.nummern.set(o,[n])}
  if(was==='b'||was==='x')return blattSchritt(d,o,n);
  const i=was==='s'?'':was==='+'?a.i:a,fremd=!unterwegs(n);let st=d.stand.get(i);if(!st){if(!'+-~s'.includes(was))return null;d.stand.set(i,st={da:-1,f:null})}
  const warte=()=>{d.wartet.push([o,n]);return null};
  // Eigenschaften setzen; was gerade selbst geändert wird, wartet, und was gerade gezogen wird, ändert sich dahinter
  const hinten=d.probe.get(i),echt=(x,f)=>hinten?.has(f)?hinten.get(f):x[f];
  const setze=(x,werte)=>{let offen=false;st.f||=new Map();for(const [f,v] of Object.entries(werte||{})){if(f==='i'||f[0]==='_')continue;const m=st.f.get(f)??-1;if(fremd&&unterwegs(m)){offen=true;continue}if(m>n)continue;st.f.set(f,n);if(hinten?.has(f))hinten.set(f,v===null?undefined:v);else if(v===null)delete x[f];else x[f]=v}if(offen)warte();return x};
  if(was==='s')return setze(d.seite,a);
  const alt=ding(d,i);
  if(was==='~'){
    if(!alt){if(st.da<=n||fremd&&unterwegs(st.da)){const l=d.vorab.get(i);if(l)l.push([o,n]);else d.vorab.set(i,[[o,n]])}return null}
    if(fremd&&unterwegs(st.da))return warte();if(st.da>n)return null;
    const x=setze(alt,b);if(x.z>d.hoch)d.hoch=x.z;return x;
  }
  if(was!=='+'&&was!=='-')return null;
  if(fremd&&unterwegs(st.da))return warte();if(st.da>n)return null;st.da=n;
  const spaeter=[...st.f||[]].filter(([,m])=>m>n);
  if(was==='-'){
    // Was danach geändert wurde, gilt wieder, wenn jemand das Ding dazwischen geholt hat.
    if(alt&&spaeter.length)d.vorab.set(i,[...d.vorab.get(i)||[],...spaeter.map(([f,m])=>[['~',i,{[f]:echt(alt,f)??null}],m])]);st.f=null;d.dinge.delete(i);d.beiseite.delete(i);d.probe.delete(i);return alt;
  }
  const x={...a,_z:n,_l:alt?._l??++d.lauf};st.f=spaeter.length?new Map(spaeter):null;for(const [f] of spaeter)if(alt){const v=echt(alt,f);if(v===undefined)delete x[f];else x[f]=v}
  d.probe.delete(i);(d.beiseite.has(i)?d.beiseite:d.dinge).set(i,x);if(x.z>d.hoch)d.hoch=x.z;
  const vor=d.vorab.get(i);if(vor){d.vorab.delete(i);for(const [q,m] of vor.sort((p,q)=>p[1]-q[1]))if(m>n)schritt(d,q,m)}
  // Mein Eigenes liegt vorerst darüber; ob es das spätere ist, sagt erst seine Nummer: Dann wird noch einmal verglichen.
  if(fremd&&st.f&&[...st.f.values()].some(unterwegs))warte();
  return x;
}
/* Ein Blatt entsteht mit Namen und Lage; wer nur etwas daran ändert, holt ein gelöschtes nicht zurück. Das letzte Blatt bleibt. */
function blattAuf(l,o,n){
  const [was,a]=o;if(was==='x')return [l.length>1?l.filter(x=>x.id!==a):l,null];
  let x=l.find(q=>q.id===a.id);if(!x){if(!('name' in a&&('da' in a||'h' in a)))return [l,null];x={id:a.id,name:'',da:1,nr:n};l.push(x)}
  for(const [f,v] of Object.entries(a)){if(f==='id')continue;if(v===null)delete x[f];else x[f]=v}
  l.sort((p,q)=>(p.h??0)-(q.h??0));return [l,x];
}
function blattSchritt(d,o,n){
  const hinten=!d.folge.length||d.folge.at(-1)[1]<=n;d.folge.push([o,n]);if(hinten){const [l,x]=blattAuf(d.blaetter,o,n);d.blaetter=l;return x}
  falte(d);return o[0]==='b'?blattVon(d,o[1].id)||null:null;
}
function falte(d){
  d.folge.sort((p,q)=>p[1]-q[1]);let l=ERSTES();for(const [o,n] of d.folge)l=blattAuf(l,o,n)[0];
  d.blaetter=l.map(x=>{const da=blattVon(d,x.id);if(!da)return x;for(const f of Object.keys(da))delete da[f];return Object.assign(da,x)});
}
/* Nur am Bildschirm, kein Schritt: Was gerade geschrieben oder radiert wird, liegt so lange beiseite. Was in der Zeit von anderen kommt, gilt danach;
   hat es jemand gelöscht, kommt es nicht zurück (null). */
function beiseite(d,i){const x=d.dinge.get(i);if(!x)return null;d.dinge.delete(i);d.beiseite.set(i,x);return x}
// Beim Ziehen: Das Bild zeigt es schon, ein Schritt ist es noch nicht. ohneVorschau: Es steht wieder da, was gilt, auch wenn es inzwischen jemand geändert hat.
function vorschau(d,[,i,werte]){const x=ding(d,i);if(!x)return null;let r=d.probe.get(i);if(!r)d.probe.set(i,r=new Map());for(const [f,v] of Object.entries(werte)){if(!r.has(f))r.set(f,x[f]);if(v===null)delete x[f];else x[f]=v}return x}
function ohneVorschau(d){for(const [i,r] of d.probe){const x=ding(d,i);if(x)for(const [f,v] of r)if(v===undefined)delete x[f];else x[f]=v}d.probe.clear()}
function legeZurueck(d,i){const x=d.beiseite.get(i);if(!x)return null;d.beiseite.delete(i);d.dinge.set(i,x);return x}
// Ein neues Ding liegt obenauf.
const obenauf=(d,x)=>{if(x.z===undefined)x.z=++d.hoch;return x};
// Was einen Schritt rückgängig macht, gerechnet vor dem Schritt
function umkehr(d,o){
  const [was,a,b]=o,nackt=x=>Object.fromEntries(Object.entries(x).filter(([k])=>k[0]!=='_')),alt=(x,neu)=>Object.fromEntries(Object.keys(neu).filter(k=>k!=='id'&&k!=='i').map(k=>[k,x?.[k]??null]));
  if(was==='+')return d.dinge.has(a.i)?['+',nackt(d.dinge.get(a.i))]:['-',a.i];
  if(was==='-'){const x=d.dinge.get(a);return x?['+',nackt(x)]:null}
  if(was==='~'){const x=d.dinge.get(a);return x?['~',a,alt(x,b)]:null}
  if(was==='b'){const x=blattVon(d,a.id);return x?['b',{id:a.id,...alt(x,a)}]:['x',a.id]}
  if(was==='x'){const x=blattVon(d,a);return x?['b',Object.fromEntries(Object.entries(x).filter(([k])=>k!=='nr'))]:null}
  if(was==='s')return ['s',alt(d.seite,a)];
  return null;
}
// Die Nummer aus der Datenbank kommt nach dem Sichern dazu. → true, wenn dadurch Fremdes nachträglich gilt (dann neu malen)
function bestaetigt(d,schritte,nr){
  let blatt=false;const zeile=nr;
  for(let k=0;k<schritte.length;k++){
    const o=schritte[k],[was,a,b]=o,l=d.nummern.get(o),n=l?.shift(),nr=nummer(zeile,k);if(n===undefined)continue;
    if(was==='b'||was==='x'){const e=d.folge.find(q=>q[1]===n);if(e){e[1]=nr;blatt=true}continue}
    const i=was==='s'?'':was==='+'?a.i:a,st=d.stand.get(i);if(!st)continue;
    if((was==='+'||was==='-')&&st.da===n){st.da=nr;const x=ding(d,i);if(x&&x._z===n)x._z=nr}
    if(st.f)for(const f of Object.keys((was==='~'?b:was==='s'?a:null)||{}))if(st.f.get(f)===n)st.f.set(f,nr);
    for(const e of d.vorab.get(i)||[])if(e[1]===n)e[1]=nr;
  }
  if(blatt)falte(d);
  d.bis=Math.max(d.bis,nr);if(!d.wartet.length)return false;
  const l=d.wartet.sort((p,q)=>p[1]-q[1]);d.wartet=[];for(const [o,n] of l)schritt(d,o,n);return true;
}
/* Die Dinge in der Reihenfolge, in der sie liegen: nach Blatt, darin Unterlagen, dann Flächen und Bauteile, darüber alles Gezeichnete; sonst nach
   ihrer Höhe. */
const RANG={u:0,f:1,e:1.5};
function reihe(d,blatt=null){
  const ord=new Map(d.blaetter.map((b,i)=>[b.id,i])),l=[...d.dinge.values()].filter(x=>blatt?x.b===blatt||(!ord.has(x.b)&&blatt===d.blaetter[0].id):true),o=x=>ord.get(x.b)??0;
  return l.sort((p,q)=>o(p)-o(q)||(RANG[p.a]??2)-(RANG[q.a]??2)||(p.z??0)-(q.z??0)||p._z-q._z||p._l-q._l);
}
// Alles auf einmal: gespeicherte Schritte in ihrer Reihenfolge
function ausSchritten(zeilen,d=dokument()){for(const z of zeilen){(z.was||[]).forEach((o,k)=>{try{schritt(d,o,nummer(z.nr,k))}catch{}});d.bis=Math.max(d.bis,z.nr)}return d}

/* Der jetzige Stand als kürzeste Folge von Schritten, in Stapeln von höchstens gross Zeichen: für eine Kopie. blatt: nur dieses Blatt. */
function alsSchritte(d,{gross=900000,wandle=x=>x}={}){
  const nackt=x=>Object.fromEntries(Object.entries(x).filter(([k])=>k[0]!=='_'&&k!=='nr')),l=[[['s',{...d.seite}],...d.blaetter.map((b,i)=>['b',{...nackt(b),h:i}])]];let n=0;
  for(const x of reihe(d)){const o=['+',wandle(nackt(x))],g=JSON.stringify(o).length;if(n+g>gross){l.push([]);n=0}l.at(-1).push(o);n+=g}return l;
}

// ---------- Dinge: Punkte, Ausmaß, Versetzen ----------
/* Verschobenes behält seine Punkte und bekommt eine Matrix (m: a b c d e f): Tausend Striche zu versetzen, kostet dann tausend kurze Zeilen. */
const PUNKTE=new WeakMap(),wendeAn=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
const mal=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
function punkteVon(x){
  let l=PUNKTE.get(x);if(l&&l.p===x.p&&l.m===x.m)return l.l;
  try{l=entpacke(x.p);if(x.m)l=l.map(p=>{const q=wendeAn(x.m,p);return [q[0],q[1],p[2],p[3]]})}catch{l=[]}PUNKTE.set(x,{p:x.p,m:x.m,l});return l;
}
/* Löcher einer gefüllten Fläche (lo: gepackte Vielecke wie p), mit derselben Matrix. mitteIn: wo in einer Fläche ihre Zahl steht, bei einem Winkel oder
   Ring nicht im Leeren */
const LOECHER=new WeakMap();
function loecherVon(x){if(!x.lo?.length)return [];const da=LOECHER.get(x);if(da&&da.lo===x.lo&&da.m===x.m)return da.l;let l=[];try{l=x.lo.map(q=>entpacke(q).map(p=>x.m?wendeAn(x.m,p):[p[0],p[1]]))}catch{}LOECHER.set(x,{lo:x.lo,m:x.m,l});return l}
function mitteIn(l,loecher=[]){
  const ringe=[l,...loecher],drin=p=>innen(p,l)&&!loecher.some(q=>innen(p,q)),weit=p=>{let n=Infinity;for(const q of ringe)for(let i=0;i<q.length;i++)n=Math.min(n,zumSegment(p,q[i],q[(i+1)%q.length]));return n},s0=schwerpunkt(l),k=kasten(l,0),gut=Math.sqrt(flaeche(l))*.22;if(drin(s0)&&weit(s0)>gut)return s0;
  let best=null,b=k[2]-k[0],h=k[3]-k[1],m=[(k[0]+k[2])/2,(k[1]+k[3])/2];for(let r=0;r<3;r++){for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){const p=[m[0]+(i/16-.5)*b,m[1]+(j/16-.5)*h];if(!drin(p))continue;const n=weit(p)-abstand(p,s0)*.02;if(!best||n>best.n)best={n,p}}if(!best)return s0;m=best.p;b/=5;h/=5}return best.p;
}
const textZeilen=x=>s(x.t).split('\n');
// Zeilen umbrechen, die breiter sind als erlaubt: an Leerzeichen, ein zu langes Wort in sich. breite(Text) misst → Text mit Zeilenschaltungen
function umbrochen(t,erlaubt,breite){
  return s(t).split('\n').flatMap(z=>{
    if(breite(z)<=erlaubt)return [z];const aus=[];let jetzt='';
    for(let w of z.split(/(?<=\s)(?=\S)/)){
      if(jetzt&&breite((jetzt+w).trimEnd())>erlaubt){aus.push(jetzt.trimEnd());jetzt=''}
      while(!jetzt&&breite(w.trimEnd())>erlaubt&&w.trimEnd().length>1){let n=w.length-1;while(n>1&&breite(w.slice(0,n))>erlaubt)n--;aus.push(w.slice(0,n));w=w.slice(n)}
      jetzt+=w;
    }
    return [...aus,jetzt.trimEnd()];
  }).join('\n');
}
// Achsen (ax) und Vielecke (pl) der Bauteile liegen als flache Reihe x, y, x, y … vor.
const paare=l=>{const o=[];for(let i=0;i+1<l.length;i+=2)o.push([l[i],l[i+1]]);return o};
// Die Ecken eines gedrehten Kastens, bei einem Baukörper mit schrägen Seiten (um: Ecken als Anteile des Kastens) die seines Umrisses
const eckenVon=x=>{const c=Math.cos(x.d||0),e=Math.sin(x.d||0),X=x.x+x.w/2,Y=x.y+x.v/2;return (x.um?paare(x.um):[[0,0],[1,0],[1,1],[0,1]]).map(([a,b])=>{const u=(a-.5)*x.w,v=(b-.5)*x.v;return [X+u*c-v*e,Y+u*e+v*c]})};
function ausmass(x){
  if(x.a==='s')return kasten(punkteVon(x),x.g*(werkzeug(x.w).gleich?.5:werkzeug(x.w).neigung&&punkteVon(x).some(p=>p[3]>.02)?5:1.1));
  if(x.a==='f'||x.a==='g')return kasten(punkteVon(x),(x.g||0)*.5+(x.form==='mass'?4:x.form==='pfeil'?x.g*5:0));
  if(x.ax)return kasten(paare(x.ax),(x.s||0)*1.1);if(x.pl)return kasten(paare(x.pl),.5);
  if(x.a==='u'||x.a==='k'||x.a==='e')return kasten(eckenVon(x),x.a==='e'?.5:0);
  if(x.a==='t'){const z=textZeilen(x);return [x.x,x.y,x.x+Math.max(x.w||0,...z.map(t=>t.length*x.g*.56)),x.y+z.length*x.g*1.32]}
  if(x.a==='m')return [x.x-5,x.y-12,x.x+5,x.y+1];
  return leer();
}
/* Verschieben, Drehen, Skalieren (m: Matrix a b c d e f, gleichmäßig). → die Änderung für den Schritt '~' */
function versetzt(x,m){
  const k=Math.hypot(m[0],m[1]),w=Math.atan2(m[1],m[0]);
  if(x.a==='s'||x.a==='f'||x.a==='g')return {m:(x.m?mal(m,x.m):m).map((v,i)=>rund(v,i<4?6:4)),...(Math.abs(k-1)>1e-6?{...(x.g?{g:rund(x.g*k,4)}:{}),...(x.ab?{ab:rund(x.ab*k,4)}:{}),...(x.fl?{fl:rund(x.fl*k*k,2)}:{})}:{})};
  if(x.ax)return {ax:paare(x.ax).flatMap(p=>wendeAn(m,p)).map(n=>rund(n,3)),...(Math.abs(k-1)>1e-6?{s:rund(x.s*k,3)}:{})};
  if(x.pl)return {pl:paare(x.pl).flatMap(p=>wendeAn(m,p)).map(n=>rund(n,3))};
  if(x.a==='u'||x.a==='k'||x.a==='e'){const q=wendeAn(m,[x.x+x.w/2,x.y+x.v/2]),b=x.w*k,h=x.v*k;return {x:rund(q[0]-b/2),y:rund(q[1]-h/2),w:rund(b),v:rund(h),d:rund((x.d||0)+w,5),...(x.lb&&Math.abs(k-1)>1e-6?{lb:rund(x.lb*k),...(x.ta?{ta:rund(x.ta*k)}:{})}:{})}}
  if(x.a==='t'){const q=wendeAn(m,[x.x,x.y]);return {x:rund(q[0]),y:rund(q[1]),g:rund(x.g*k),...(x.w?{w:rund(x.w*k)}:{})}}
  if(x.a==='m'){const q=wendeAn(m,[x.x,x.y]);return {x:rund(q[0]),y:rund(q[1])}}
  return {};
}
const um=(mx,my,k,w)=>{const c=Math.cos(w)*k,e=Math.sin(w)*k;return [c,e,-e,c,mx-c*mx+e*my,my-e*mx-c*my]};
/* Mit dem Lasso: was überwiegend darin liegt */
function imLasso(x,v){
  if(x.a==='s'||x.a==='f'||x.a==='g'){const l=punkteVon(x);if(!l.length)return false;const j=Math.max(1,Math.floor(l.length/40));let n=0,m=0;for(let i=0;i<l.length;i+=j){m++;if(innen(l[i],v))n++}return n/m>=.6}
  const k=ausmass(x);return innen([(k[0]+k[2])/2,(k[1]+k[3])/2],v);
}
function getroffen(x,p,r){
  if(x.a==='s')return zurLinie(p,punkteVon(x))<=r+x.g*.5;
  if(x.a==='g')return zurLinie(p,punkteVon(x))<=r+(x.g||0)*.5;
  if(x.a==='f')return innen(p,punkteVon(x))&&!loecherVon(x).some(l=>innen(p,l));
  if(x.ax)return zumSegment(p,[x.ax[0],x.ax[1]],[x.ax[2],x.ax[3]])<=r+(x.s||0)/2;
  if(x.pl){const l=paare(x.pl);return zurLinie(p,[...l,l[0]])<=r}
  if(x.um){const l=eckenVon(x);return innen(p,l)||r>0&&zurLinie(p,[...l,l[0]])<=r}
  if(x.a==='e'){const c=Math.cos(x.d||0),e=Math.sin(x.d||0),u=p[0]-x.x-x.w/2,v=p[1]-x.y-x.v/2;return Math.abs(u*c+v*e)<=x.w/2+r&&Math.abs(v*c-u*e)<=x.v/2+r}
  const k=ausmass(x);return p[0]>=k[0]-r&&p[0]<=k[2]+r&&p[1]>=k[1]-r&&p[1]<=k[3]+r;
}
// Alles, was zu sehen ist, auch was sich aus den Dingen ergibt und über sie hinausreicht: Maßketten und der Überstand eines Dachs (skizzen-bauteile.js)
const inhalt=d=>{let k=leer();for(const x of d.dinge.values())k=vereint(k,ausmass(x));const u=root.TBA_SKIZZE_BAUTEILE?.ueberstand?.(d);return u&&!istLeer(u)?vereint(k,u):k};

const api={s,klemme,misch,abstand,rund,kennung,packe,entpacke,feinheitFuer,feinheitVon,glaetter,WERKZEUGE,werkzeug,radien,umriss,linie,svgPfad,laeufe,kreis,
  leer,istLeer,vereint,weiter,schneidet,kasten,zumSegment,zurLinie,innen,flaeche,laenge,schwerpunkt,radiere,ecken,winkel,rasten,erkenne,massstabAus,massstabText,meter,quadrat,eichen,meterAus,
  BLATT0,NEU,dokument,blattVon,obenauf,schritt,umkehr,bestaetigt,nummer,beiseite,legeZurueck,vorschau,ohneVorschau,reihe,ausSchritten,alsSchritte,loecherVon,mitteIn,punkteVon,eckenVon,ausmass,wendeAn,mal,versetzt,dicht,um,imLasso,getroffen,inhalt,textZeilen,umbrochen};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_SKIZZE_KERN=Object.freeze(api);
})(typeof globalThis!=='undefined'?globalThis:this);
