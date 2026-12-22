// Erfundene Pläne als PDF (22.12.2026): ein A1-Blatt mit Räumen, Wänden und Plankopf unten rechts, gezeichnet mit pdf-blatt.js.
// Nummer, Index, Räume und Datum gibt der Test vor; nichts davon stammt aus einem Projekt.
const B=require('../../pdf-blatt.js');
const T=(x,y,s,g=9,fett=false)=>({art:'text',x,y,s,g,fett}),L=(x1,y1,x2,y2,dick=1)=>({art:'linie',x1,y1,x2,y2,dick,farbe:0});
const rechteck=(x,y,b,h,d=3)=>[L(x,y,x+b,y,d),L(x+b,y,x+b,y+h,d),L(x+b,y+h,x,y+h,d),L(x,y+h,x,y,d)];
/* raeume: [{name,m2,x,y,b,h}] in Punkten; kopf: {nummer:['2701','3','GR-EG','01'],index,titel,massstab,datum,status,zusatz} */
function teile({kopf={},raeume=[],striche=[],breite=2384,hoehe=1684,scan=false}={}){
  const t=[...rechteck(28,28,breite-56,hoehe-56,1.5)];
  for(const r of raeume){t.push(...rechteck(r.x,r.y,r.b,r.h));const cx=r.x+r.b/2-30,cy=r.y+r.h/2;if(!scan)t.push(T(cx,cy,r.name,9,true),T(cx,cy+13,r.m2.toFixed(2).replace('.',',')+' m',9),T(cx+B.weite(r.m2.toFixed(2)+' m',9)+1,cy+9,'2',5))}
  for(const s of striche)t.push(L(...s));
  // Plankopf: Bezeichnungen klein, Werte darüber oder darunter, wie im CAD üblich
  const x=breite-300,y=hoehe-160;t.push(...rechteck(x-10,y-90,282,222,1));
  if(!scan){
    const k={nummer:['2701','3','GR','EG','01'],index:'VA01',titel:'Grundriss Erdgeschoss',massstab:'1:100',datum:'01.02.2027',status:'VORABZUG',...kopf};
    t.push(T(x,y-70,'Status',7),T(x,y-54,k.status,14),T(x,y-36,'Planinhalt',7),T(x,y-22,k.titel,11,true),T(x,y,'Plannummer',7),T(x,y+16,k.nummer.join('-'),13,true),T(x,y+28,'Projekt',7),T(x+60,y+28,'LPH',7),T(x+100,y+28,'Inhalt',7),T(x+230,y+28,'Index',7));
    if(k.index)t.push(T(x+230,y+16,k.index,13,true));
    t.push(T(x,y+44,'Maßstab',7),T(x,y+58,k.massstab,9),T(x+110,y+44,'Datum',7),T(x+110,y+58,k.datum,9),T(x,y+80,'Bauherr',7),T(x,y+92,k.zusatz||'Familie Beispiel, Lindenweg 7',9));
  }
  return {breite,hoehe,teile:t};
}
const plan=(o={})=>Buffer.from(B.pdf([teile(o)],{titel:'Plan'}));
// Derselbe Plan so, wie pdf.js seinen Text liefert: für die Kerne, ohne Browser.
const gelesen=(o={})=>{const b=teile(o);return {breite:b.breite,hoehe:b.hoehe,texte:b.teile.filter(t=>t.art==='text').map(t=>({s:t.s,x:t.x,y:t.y,w:B.weite(t.s,t.g,t.fett),h:t.g}))}};
const RAEUME=[{name:'Wohnen',m2:42.4,x:300,y:300,b:560,h:420},{name:'Küche',m2:14.2,x:860,y:300,b:320,h:260},{name:'Flur',m2:9.8,x:860,y:560,b:320,h:160},{name:'Bad',m2:7.1,x:1180,y:300,b:260,h:260},{name:'Schlafen',m2:18.6,x:1180,y:560,b:420,h:300}];
module.exports={plan,gelesen,RAEUME};
