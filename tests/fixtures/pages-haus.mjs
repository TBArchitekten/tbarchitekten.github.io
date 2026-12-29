// Das erfundene Haus (ifc-haus.mjs), wie es das Büro in Pages ablegt (29.12.2026): die leichte Datei und was die Tür dazu liest, aus denselben Kernen wie im Browser.
import {createRequire} from 'node:module';
import {haus} from './ifc-haus.mjs';
const require=createRequire(import.meta.url),IFC=require('../../ifc-lesen.js'),K=require('../../modell-kern.js'),G=require('../../modell-gestalt.js'),A=require('../../modell-ansicht.js'),PA=require('../../modell-pages.js');
export function pagesHaus({fehler=false,stand=1}={}){
  const h=haus({fehler,stand}),modell=IFC.modell(IFC.lies(new TextEncoder().encode(h.ifc))),c=K.umfeld(modell,h.netze),mengen=K.auswertung(c),netze=new Map([...h.netze].map(([id,d])=>[id,{d,glas:-1,kanten:G.kanten(d)}]));
  const e={modell:{...modell,geschosse:c.geschosse},mengen,befunde:K.pruefe(c)},raeume=K.haus(c).raeume.map(r=>{const m=modell.raeume.find(x=>x.id===r.id);return {...r,key:K.kurz(m),zonen:m.zonen||[]}});
  const z=PA.zusammenstellen({e,netze,raeume,istHilfe:K.istHilfe}),p=A.packe({titel:'Haus',stand:'2026-12-20',geschosse:z.geschosse,gruppen:z.gruppen.map(g=>({k:g.k,art:g.art,...A.vereine(g.l)})),raeume:z.raeume});
  return {...z,...p,mengen,netze,modell};
}
