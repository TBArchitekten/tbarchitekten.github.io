/* TBA Office · Der Weg ins Modell (29.12.2026, Claude): «Im Modell zeigen» in der Kostenberechnung, der Entscheidungsliste, der Produktbibliothek, dem
   Bauzeitenplan und der Vergabe. Das Modell zeigt dann nur die Bauteile, um die es dort geht (modell-verbund.js, ziel; modell-bauablauf.js, hin).
     hat(sb, projekt)       → liegt im Projekt ein Modell? (der Steckbrief «haus_modell»; gefragt wird einmal je Projekt)
     oeffne(projekt, ziel)  ziel: {position | typ | entscheidung | produkt | vorgang | gewerk}
   window.TBA_MODELL_VERWEIS */
(function(root){
'use strict';
const gefragt=new Map(),IM_REITER=root.self!==root.top&&root.name!=='tba-werkzeug';
function hat(sb,projekt){
  if(!projekt)return Promise.resolve(false);
  if(!gefragt.has(projekt))gefragt.set(projekt,(async()=>{const {data,error}=await sb.from('office_projekt_angaben').select('schluessel').eq('project_id',projekt).eq('schluessel','haus_modell').limit(1);if(error){gefragt.delete(projekt);return false}return !!data?.length})().catch(()=>{gefragt.delete(projekt);return false}));
  return gefragt.get(projekt);
}
function oeffne(projekt,ziel){
  if(IM_REITER)root.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'modell',...ziel},root.location.origin);
  else root.location.href='./modell.html?'+new URLSearchParams({projekt})+'#'+new URLSearchParams(ziel);
}
root.TBA_MODELL_VERWEIS=Object.freeze({hat,oeffne});
})(window);
