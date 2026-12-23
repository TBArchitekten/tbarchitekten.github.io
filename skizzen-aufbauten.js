/* TBA Office · Skizzenbuch, Aufbauten (23.12.2026, Claude; Edgar Martínez: «yo escoja una pared y después elija su grosor»): die Typen, mit denen
   gezeichnet wird. Ein Typ ist eine Folge von Schichten mit ihrer Dicke; die Wand bekommt daraus ihre Stärke, die Mengen laufen je Typ.
   Es sind Annahmen, mit denen man eine Skizze anfängt: unsere Aufbauvorgaben. Den Bauteilkatalog mit bemessenen Aufbauten erstellt die Bauphysik.
   Rein und ohne DOM. window.TBA_SKIZZE_AUFBAUTEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v);
const ARTEN=Object.freeze({aussenwand:{name:'Außenwand',k:'AW'},innenwand:{name:'Innenwand',k:'IW'},decke:{name:'Decke',k:'DE'}});
// Schichten von außen nach innen, bei Decken von oben nach unten; d in Millimetern
const VORLAGEN=Object.freeze([
  {id:'aw-ziegel',art:'aussenwand',name:'Ziegel, einschalig',schichten:[['Außenputz',20],['Hochlochziegel, wärmedämmend',425],['Innenputz',15]]},
  {id:'aw-ks',art:'aussenwand',name:'Kalksandstein mit Dämmung',schichten:[['Außenputz',10],['Dämmung',200],['Kalksandstein',175],['Innenputz',15]]},
  {id:'aw-beton',art:'aussenwand',name:'Stahlbeton, hinterlüftet',schichten:[['Fassadenbekleidung',30],['Hinterlüftung',40],['Dämmung',200],['Stahlbeton',200],['Innenputz',15]]},
  {id:'aw-holz',art:'aussenwand',name:'Holzrahmen',schichten:[['Holzschalung',24],['Hinterlüftung',40],['Holzfaserplatte',60],['Holzrahmen, gedämmt',240],['OSB-Platte',18],['Installationsebene',60],['Gipskarton, zweilagig',25]]},
  {id:'iw-24',art:'innenwand',name:'Mauerwerk, tragend',schichten:[['Innenputz',15],['Kalksandstein',240],['Innenputz',15]]},
  {id:'iw-175',art:'innenwand',name:'Mauerwerk 17,5',schichten:[['Innenputz',15],['Kalksandstein',175],['Innenputz',15]]},
  {id:'iw-115',art:'innenwand',name:'Mauerwerk 11,5',schichten:[['Innenputz',15],['Kalksandstein',115],['Innenputz',15]]},
  {id:'iw-trocken',art:'innenwand',name:'Trockenbau',schichten:[['Gipskarton, zweilagig',25],['Ständer, gedämmt',75],['Gipskarton, zweilagig',25]]},
  {id:'iw-beton',art:'innenwand',name:'Sichtbeton',schichten:[['Stahlbeton',200]]},
  {id:'de-beton',art:'decke',name:'Stahlbeton, Heizestrich',schichten:[['Bodenbelag',15],['Heizestrich',65],['Trittschalldämmung',30],['Ausgleichsdämmung',40],['Stahlbeton',220],['Deckenputz',10]]},
  {id:'de-holz',art:'decke',name:'Brettsperrholz',schichten:[['Bodenbelag',15],['Heizestrich',65],['Trittschalldämmung',40],['Schüttung',60],['Brettsperrholz',200]]}
].map(t=>Object.freeze({...t,vorlage:true,schichten:Object.freeze(t.schichten.map(([n,d])=>Object.freeze({n,d})))})));
const dicke=t=>(t?.schichten||[]).reduce((a,x)=>a+(Number(x.d)||0),0)/1000;
const finde=(id,eigene=[])=>eigene.find(t=>t.id===id)||VORLAGEN.find(t=>t.id===id)||null;
const alle=(art,eigene=[])=>[...eigene.filter(t=>t.art===art),...VORLAGEN.filter(t=>t.art===art)];
const cm=t=>(Math.round(dicke(t)*1000)/10).toLocaleString('de-DE',{maximumFractionDigits:1})+' cm';
// Der Schnitt durch einen Aufbau als kleine Zeichnung: jede Schicht in ihrer Dicke
const SCHRAFFUR=[[/dämm|holzfaser|gedämmt/i,'daemmung'],[/ziegel|kalksand|mauer|porenbeton/i,'mauerwerk'],[/beton|estrich/i,'beton'],[/luft|lüftung/i,'luft'],[/holz|osb|ständer|rahmen/i,'holz'],[/./,'duenn']];
const material=n=>SCHRAFFUR.find(x=>x[0].test(s(n)))[1];
const api={ARTEN,VORLAGEN,dicke,finde,alle,cm,material};
root.TBA_SKIZZE_AUFBAUTEN=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
