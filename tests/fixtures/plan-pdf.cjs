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
/* Der Plan eines Fachplaners: unser Grundriss blass darunter (um dx, dy verschoben, auf seinem eigenen Blatt), darüber Leitungen, sein
   Plankopf mit eigenen Bezeichnungen und seine Änderungsliste. leitungen: [[x1,y1,x2,y2]] in unseren Koordinaten. */
function fachTeile({kopf={},raeume=[],leitungen=[],dx=0,dy=0,breite=2384,hoehe=1684}={}){
  const t=[...rechteck(20,20,breite-40,hoehe-40,2)],grau=l=>l.map(q=>({...q,farbe:.62}));
  for(const r of raeume)t.push(...grau(rechteck(r.x+dx,r.y+dy,r.b,r.h)));for(const [a,b,c,d] of leitungen)t.push({...L(a+dx,b+dy,c+dx,d+dy,4),farbe:.15});
  const k={buero:'Ingenieurbüro Beispiel und Partner',nummer:'HLS-GR-100',index:'b',titel:'Lüftung Erdgeschoss',massstab:'1:100',datum:'02.02.2027',aenderungen:[['a','20.01.2027','Vorabzug'],['b','02.02.2027','Schacht 2 nach Norden verschoben']],grundlage:'',...kopf},x=breite-380,y=hoehe-240;
  t.push(...rechteck(x-10,y-90,360,300,1));let h=y-70;for(const [i,d,w] of k.aenderungen){t.push(T(x,h,i,8),T(x+30,h,d,8),T(x+95,h,w,8));h+=13}
  t.push(T(x,y,k.buero,12,true),T(x,y+14,'Heizung · Lüftung · Sanitär',8),T(x,y+40,'Planbezeichnung:',7),T(x+90,y+40,k.titel,11,true),T(x,y+62,'Zeichnungs-Nr.',7),T(x,y+76,k.nummer,11,true),T(x+150,y+62,'Änd.-Index',7),...(k.index?[T(x+150,y+76,'Index: '+k.index,9)]:[]),T(x,y+100,'Maßstab: '+k.massstab,8),T(x+150,y+100,'Datum: '+k.datum,8));
  if(k.grundlage)t.push(T(x,y+122,'Plangrundlage: '+k.grundlage,8));t.push(T(x,y+144,'Haus Beispiel, Lindenweg 7',8),T(x,y+158,'Alle Maße sind am Bau zu prüfen.',7));
  return {breite,hoehe,teile:t};
}
const fachplan=(...l)=>Buffer.from(B.pdf((l.length?l:[{}]).map(fachTeile),{titel:'Fachplan'}));   // mehrere: ein PDF mit so vielen Blättern
const fachGelesen=(o={})=>{const b=fachTeile(o);return {breite:b.breite,hoehe:b.hoehe,texte:b.teile.filter(t=>t.art==='text').map(t=>({s:t.s,x:t.x,y:t.y,w:B.weite(t.s,t.g,t.fett),h:t.g}))}};
const RAEUME=[{name:'Wohnen',m2:42.4,x:300,y:300,b:560,h:420},{name:'Küche',m2:14.2,x:860,y:300,b:320,h:260},{name:'Flur',m2:9.8,x:860,y:560,b:320,h:160},{name:'Bad',m2:7.1,x:1180,y:300,b:260,h:260},{name:'Schlafen',m2:18.6,x:1180,y:560,b:420,h:300}];
module.exports={plan,gelesen,fachplan,fachGelesen,RAEUME};
