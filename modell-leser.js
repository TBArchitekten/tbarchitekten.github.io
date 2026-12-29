/* TBA Office · Modell: der Weg zum Worker (26.12.2026, Claude). Für die Seite «Modell» und für die Kostenberechnung, die ihre Mengen auch aus einer IFC-Datei nimmt.
   window.TBA_MODELL_LESER: {lies(datei|bytes, {schluessel, bild, fortschritt}), eigenschaften(schluessel, id), grundrisse(schluessel), vergleiche(a, b), vergiss(schluessel), packe(datei|bytes, name) → .ifczip,
   grund(fehler)} */
(function(root){
'use strict';
const eigen=document.currentScript?.src||location.href;let arbeiter=null,nr=0;const offen=new Map();
function worker(){
  if(arbeiter)return arbeiter;const u=new URL('./modell-arbeiter.js?v=3',eigen);if(root.TBA_WEBIFC)u.searchParams.set('webifc',root.TBA_WEBIFC);arbeiter=new Worker(u);
  arbeiter.onmessage=e=>{const {nr:n,stufe,anteil,ergebnis,fehler}=e.data,o=offen.get(n);if(!o)return;if(stufe){o.fortschritt?.(stufe,anteil);return}offen.delete(n);if(fehler!==undefined)o.nein(new Error(fehler));else o.ja(ergebnis)};
  // Bricht der Worker ab (Speicher voll), sagt es jede offene Frage, und der nächste Versuch beginnt neu.
  arbeiter.onerror=e=>{e.preventDefault?.();arbeiter?.terminate();arbeiter=null;for(const o of offen.values())o.nein(new Error('abgebrochen'));offen.clear()};return arbeiter;
}
const frage=(art,x,weg=[],fortschritt=null)=>new Promise((ja,nein)=>{const n=++nr;offen.set(n,{ja,nein,fortschritt});worker().postMessage({nr:n,art,...x},weg)});
const alsBytes=async d=>d instanceof ArrayBuffer?d:ArrayBuffer.isView(d)?d.slice().buffer:d.arrayBuffer();
async function lies(datei,{schluessel='modell',bild=false,fortschritt=null}={}){const bytes=await alsBytes(datei);return frage('lies',{bytes,schluessel,bild},[bytes],fortschritt)}
async function packe(datei,name){const bytes=await alsBytes(datei);return frage('packe',{bytes,name},[bytes])}
const GRUND={kein_ifc:'Das ist keine IFC-Datei.',leeres_ifc:'In der Datei stehen keine Bauteile.',abgebrochen:'Das Modell ist für dieses Gerät zu groß.',stand_fehlt:'Einer der beiden Stände ist nicht mehr geladen.',kein_programm:'Das Programm für die Körper lädt nicht. Ohne Internet geht es nicht.'};
const grund=e=>GRUND[e?.message]||'Das Modell lässt sich nicht lesen.';
root.TBA_MODELL_LESER=Object.freeze({lies,eigenschaften:(schluessel,id)=>frage('eigenschaften',{schluessel,id}),vergleiche:(a,b)=>frage('vergleiche',{a,b}),grundrisse:schluessel=>frage('grundrisse',{schluessel}),vergiss:schluessel=>frage('vergiss',{schluessel}),packe,grund});
})(window);
