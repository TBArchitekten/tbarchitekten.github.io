/* TBA Office · Skizzenbuch, die Handschrift (24.12.2026, Claude): Damit die Suche findet, was mit dem Stift geschrieben ist, sucht dieses Modul auf
   den Blättern die geschriebenen Stellen, legt sie auf einen Bogen und lässt ihn einmal lesen (office-skizzen-ai, lesen). Gemerkt wird je Stelle ihr
   Text und wo sie steht. Gelesen wird nur, was neu ist: Wer eine Notiz verschiebt, löst nichts aus.
   In office_skizzen: lesetext, eine Zeile je Stelle; merkmale.stellen, je Zeile [Blatt, x, y, Breite, Höhe, Zeichen der Striche]; merkmale.ohne, was
   angesehen ist und keine Schrift enthält. Ohne DOM und Netz bis auf male() und lies(). window.TBA_SKIZZE_SCHRIFT, in Node module.exports. */
(function(root){
'use strict';
const KERN=()=>root.TBA_SKIZZE_KERN||(typeof require!=='undefined'?require('./skizzen-kern.js'):null),s=v=>v===undefined||v===null?'':String(v),klemme=(n,a,b)=>Math.max(a,Math.min(b,n)),einzeilig=t=>s(t).replace(/\s+/g,' ').trim();

// ---------- Was nach Schrift aussieht ----------
/* Wie groß jemand schreibt, hängt vom Bildschirm ab, nicht vom Papier: auf einem A0-Plan 20 mm, auf einem Notizblatt 4 mm. Jeder Strich weiß, bei
   welchem Zoom er entstanden ist (feinheit); gemessen wird deshalb in Bildpunkten von damals. */
const HOCH=170,BREIT=190;
function zug(x){
  const K=KERN();if(x.a!=='s'||x.form||x.w==='marker')return null;const p=K.punkteVon(x);if(!p.length)return null;
  const mal=x.m?Math.hypot(x.m[0],x.m[1])||1:1,z=2**K.feinheitVon(x.p)/8/Math.SQRT2/mal,k=K.kasten(p),b=(k[2]-k[0])*z,h=(k[3]-k[1])*z,l=K.laenge(p)*z;if(h>HOCH||b>900)return null;
  // Auf und ab: Ein Wort in einem Zug hat viele Wendungen, eine Linie keine.
  let wende=0,richtung=0,von=p[0][1]*z;for(const q of p){const y=q[1]*z,d=y-von;if(richtung>=0&&d>0||richtung<=0&&d<0||!richtung){if(Math.abs(d)>3||richtung&&Math.sign(d)===richtung){if(richtung===0)richtung=Math.sign(d);von=y}}else if(Math.abs(d)>3){wende++;richtung=Math.sign(d);von=y}}
  if(b>BREIT&&(wende<b/90||h>140))return null;
  const sehne=K.abstand(p[0],p.at(-1))*z;return {x,k,z,b,h,l,wende,gerade:l>14&&sehne>.96*l?((Math.atan2(p.at(-1)[1]-p[0][1],p.at(-1)[0]-p[0][0])*180/Math.PI)+180)%180:null};
}
// Dieselben Striche ergeben dasselbe Zeichen, gleich, wo sie liegen.
function zeichen(ids){let a=2166136261,b=5381;for(const c of [...ids].sort().join('|')){const n=c.charCodeAt(0);a=Math.imul(a^n,16777619)>>>0;b=(Math.imul(b,33)^n)>>>0}return a.toString(36)+(b%46656).toString(36)}
/* Die geschriebenen Stellen: Striche, die so nah beieinanderstehen wie Buchstaben, Wörter und Zeilen. → [{b (Blatt), k (Kasten in mm), m (Zeichen),
   z (Bildpunkte je mm), g (Höhe der Buchstaben), zuege}], von oben nach unten. Lieber eine Stelle zu viel: Ob es Schrift ist, sagt das Lesen. */
function gruppen(d){
  const o=[],je=new Map();for(const x of d.dinge.values()){const q=zug(x);if(!q)continue;const b=d.blaetter.some(e=>e.id===x.b)?x.b:d.blaetter[0].id;if(!je.has(b))je.set(b,[]);je.get(b).push(q)}
  for(const [b,l] of je){
    l.sort((p,q)=>p.k[0]-q.k[0]);const v=l.map((_,i)=>i),wurzel=i=>{while(v[i]!==i)i=v[i]=v[v[i]];return i},breitest=Math.max(...l.map(q=>q.k[2]-q.k[0]));
    for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){
      const p=l[i],q=l[j],z=Math.min(p.z,q.z);if((q.k[0]-p.k[0]-breitest)*z>80)break;if(Math.max(p.z,q.z)>z*2.9)continue;
      const H=Math.max(p.h,q.h,16),dx=klemme(1.8*H,24,80),dy=klemme(.9*H,12,44);if((q.k[0]-p.k[2])*z>dx||(p.k[0]-q.k[2])*z>dx||(q.k[1]-p.k[3])*z>dy||(p.k[1]-q.k[3])*z>dy)continue;const a=wurzel(i),c=wurzel(j);if(a!==c)v[c]=a;
    }
    const t=new Map();l.forEach((q,i)=>{const w=wurzel(i);if(!t.has(w))t.set(w,[]);t.get(w).push(q)});
    for(const g of t.values()){
      const k=g.reduce((a,q)=>[Math.min(a[0],q.k[0]),Math.min(a[1],q.k[1]),Math.max(a[2],q.k[2]),Math.max(a[3],q.k[3])],[Infinity,Infinity,-Infinity,-Infinity]),z=[...g].sort((p,q)=>p.z-q.z)[g.length>>1].z,h=(k[3]-k[1])*z;
      if(h<9||g.length>1500||g.reduce((n,q)=>n+Math.min(6,q.wende)+1,0)<5||g.reduce((n,q)=>n+q.l,0)<45)continue;
      // Viele gerade Striche in einer Richtung sind Schraffur.
      const w=g.filter(q=>q.gerade!==null).map(q=>q.gerade);if(g.length>=4&&w.some(a=>w.filter(c=>{const e=Math.abs(a-c);return Math.min(e,180-e)<10}).length>.85*g.length))continue;
      const hoehen=g.map(q=>q.h).filter(n=>n>=8).sort((p,q)=>p-q);o.push({b,k,z,g:hoehen.length?hoehen[hoehen.length>>1]:h,m:zeichen(g.map(q=>q.x.i)),zuege:g.map(q=>q.x)});
    }
  }
  const rang=new Map(d.blaetter.map((e,i)=>[e.id,i]));return o.sort((p,q)=>rang.get(p.b)-rang.get(q.b)||p.k[1]-q.k[1]||p.k[0]-q.k[0]);
}

// ---------- Der Bogen ----------
/* Alle Stellen auf ein Blatt, jede so groß, dass ihre Buchstaben gut zu lesen sind. → {felder:[{g,x,y,b,h,f (Bildpunkte je mm)}], breite, hoehe, rest} */
const SEITE=1536,RAND=12,KOPF=24;
function bogen(l,{hoechstens=60}={}){
  const felder=[];let x=0,y=0,reihe=0,i=0,breite=0;
  for(;i<l.length&&felder.length<hoechstens;i++){
    const g=l[i],w=g.k[2]-g.k[0],v=g.k[3]-g.k[1];let f=g.z*klemme(42/g.g,.4,3.2);f=Math.min(f,(SEITE-2*RAND)/Math.max(w,.01),(SEITE-2*RAND-KOPF)/Math.max(v,.01));
    const b=Math.max(56,Math.ceil(w*f+2*RAND)),h=Math.ceil(v*f+2*RAND+KOPF);if(x+b>SEITE){x=0;y+=reihe;reihe=0}if(y+h>SEITE&&felder.length)break;
    felder.push({g,x,y,b,h,f});x+=b;reihe=Math.max(reihe,h);breite=Math.max(breite,x);
  }
  return {felder,breite,hoehe:y+reihe,rest:l.slice(felder.length)};
}
// Schwarz auf Weiß, gleich, womit und worauf geschrieben wurde
function male(bg){
  const K=KERN(),c=document.createElement('canvas');c.width=bg.breite;c.height=bg.hoehe;const x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,c.width,c.height);x.lineCap=x.lineJoin='round';
  bg.felder.forEach((e,i)=>{
    x.strokeStyle='#d5d8dd';x.lineWidth=1;x.strokeRect(e.x+.5,e.y+.5,e.b-1,e.h-1);x.fillStyle='#0a58ff';x.font='700 17px sans-serif';x.textBaseline='top';x.fillText(String(i+1),e.x+6,e.y+5);x.strokeStyle=x.fillStyle='#000000';
    for(const q of e.g.zuege){const p=K.punkteVon(q).map(a=>[e.x+RAND+(a[0]-e.g.k[0])*e.f,e.y+RAND+KOPF+(a[1]-e.g.k[1])*e.f]);x.lineWidth=klemme(q.g*e.f,2,5);x.beginPath();x.moveTo(p[0][0],p[0][1]);if(p.length===1)x.lineTo(p[0][0]+.1,p[0][1]);for(const a of p.slice(1))x.lineTo(a[0],a[1]);x.stroke()}
  });return c.toDataURL('image/jpeg',.86);
}
/* Liest, was noch niemand gelesen hat. kennt: Map Zeichen → Text (leer: angesehen, keine Schrift); kommt etwas dazu, steht es danach darin.
   → true, wenn sich etwas geändert hat. Ohne Netz oder ohne KI bleibt es beim Bekannten und wird beim nächsten Mal nachgeholt. */
async function lies(sb,skizze,d,kennt,{runden=3}={}){
  let rest=gruppen(d).filter(g=>!kennt.has(g.m)),neu=false;
  for(let i=0;i<runden&&rest.length;i++){
    const bg=bogen(rest);if(!bg.felder.length)break;const {data,error}=await sb.functions.invoke('office-skizzen-ai',{body:{action:'lesen',skizze_id:skizze,bild:male(bg),anzahl:bg.felder.length}});if(error)throw error;
    const je=new Map((data?.result?.stellen||[]).map(x=>[x.nr,einzeilig(x.text)]));if(!je.size)break;bg.felder.forEach((e,j)=>{if(je.has(j+1)){kennt.set(e.g.m,je.get(j+1));neu=true}});rest=bg.rest;
  }
  return neu;
}

// ---------- Alles Geschriebene, mit seiner Stelle ----------
/* Getippter Text, Marken, Raumnamen und gelesene Handschrift. → [{b,k:[x,y,b,h],t,m}]; m: das Zeichen der Striche, sonst leer */
function stellen(d,kennt=new Map()){
  const K=KERN(),l=[],kasten=x=>{const k=K.ausmass(x);return [k[0],k[1],k[2]-k[0],k[3]-k[1]]},rang=new Map(d.blaetter.map((b,i)=>[b.id,i]));
  for(const x of d.dinge.values()){const t=einzeilig(x.t);if(t&&(['t','m','f'].includes(x.a)||x.a==='e'&&['raum','haus'].includes(x.e)))l.push({b:x.b,k:x.a==='e'&&x.e==='raum'?[x.x,x.y,0,0]:kasten(x),t,m:''})}
  for(const g of gruppen(d)){const t=kennt.get(g.m);if(t)l.push({b:g.b,k:[g.k[0],g.k[1],g.k[2]-g.k[0],g.k[3]-g.k[1]],t,m:g.m})}
  return l.sort((p,q)=>(rang.get(p.b)??0)-(rang.get(q.b)??0)||p.k[1]-q.k[1]||p.k[0]-q.k[0]);
}
/* So steht es in der Datenbank: je Stelle eine Zeile und ihr Ort; was keine Schrift ist, nur als Zeichen. Begrenzt, damit es in die Zeile passt. */
function packe(d,kennt=new Map(),{platz=7600}={}){
  const l=stellen(d,kennt).slice(0,400),orte=[];let voll=2;for(const x of l){const o=[x.b,...x.k.map(Math.round),...(x.m?[x.m]:[])],n=JSON.stringify(o).length+1;if(voll+n>platz)break;voll+=n;orte.push(o)}
  const da=new Set(gruppen(d).map(g=>g.m)),ohne=[...kennt].filter(([m,t])=>!t&&da.has(m)).map(([m])=>m);while(ohne.length&&voll+ohne.length*13>platz+1600)ohne.pop();
  return {lesetext:l.map(x=>x.t).join('\n').slice(0,30000),...(orte.length?{stellen:orte}:{}),...(ohne.length?{ohne}:{})};
}
// Was schon gelesen ist, aus der gespeicherten Zeile
function kennt(z){const m=new Map(),t=s(z?.lesetext).split('\n'),f=z?.merkmale||{};for(const x of f.ohne||[])m.set(x,'');(f.stellen||[]).forEach((o,i)=>{if(o[5]&&t[i])m.set(o[5],t[i])});return m}

// ---------- Suchen ----------
/* Ohne Groß und Klein, ohne Punkte und Striche; ae, oe, ue gelten wie ä, ö, ü. Handschrift wird manchmal falsch gelesen: Dort darf ein langes Wort
   an einer Stelle abweichen. */
const glatt=t=>s(t).toLocaleLowerCase('de').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/([aou])e/g,'$1'),worte=t=>glatt(t).split(/\s+/).filter(Boolean);
function fast(a,b,n){ // Höchstens n Buchstaben anders? a: gesucht, b: ein Wort im Text; ein längeres Wort darf damit beginnen
  let v=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const w=[i];let klein=i;for(let j=1;j<=b.length;j++){w[j]=Math.min(v[j]+1,w[j-1]+1,v[j-1]+(a[i-1]===b[j-1]?0:1));klein=Math.min(klein,w[j])}if(klein>n)return false;v=w}return Math.min(...v.slice(Math.max(0,a.length-n)))<=n;
}
const passt=(wort,text,hand)=>text.includes(wort)||hand&&wort.length>4&&text.split(/[^\p{L}\p{N}]+/u).some(w=>w.length>3&&fast(wort,w,wort.length>8?2:1));
/* Eine Zeile aus office_skizzen und die gesuchten Worte. → null, wenn sie nicht passt; sonst {stelle:{b,x,y,w,h,t}|null, t (die Zeile, in der es steht)} */
function suche(z,q){
  const w=worte(q);if(!w.length)return {stelle:null,t:''};const kopf=glatt([z.titel,...(z.merkmale?.plaene||[])].join(' ')),orte=z.merkmale?.stellen||[],l=s(z.lesetext).split('\n').map((t,i)=>({t,i,g:glatt(t),hand:!!orte[i]?.[5]})).filter(x=>x.t),ganz=x=>w.filter(k=>x.g.includes(k)).length,etwa=x=>w.filter(k=>passt(k,x.g,x.hand)).length;
  if(!w.every(k=>kopf.includes(k)||l.some(x=>passt(k,x.g,x.hand))))return null;const best=l.map(x=>({...x,n:etwa(x),e:ganz(x)})).filter(x=>x.n).sort((a,b)=>b.n-a.n||b.e-a.e||a.i-b.i)[0];if(!best)return {stelle:null,t:''};
  return {stelle:ort(orte[best.i],best.t),t:best.t};
}
const ort=(o,t)=>o?{b:o[0],x:o[1],y:o[2],w:o[3],h:o[4],t}:null;
// Alle Stellen einer Skizze, auf die es passt, für die Suche darin
function finde(l,q){const w=worte(q);return !w.length?l:l.filter(x=>{const g=glatt(x.t);return w.every(k=>passt(k,g,!!x.m))})}

const api=Object.freeze({gruppen,bogen,male,lies,stellen,packe,kennt,suche,finde,glatt});root.TBA_SKIZZE_SCHRIFT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
