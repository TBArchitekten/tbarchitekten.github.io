// TBA Office · Pages, die Tür: wo eine Entscheidung am Haus steckt (29.12.2026, Claude, Auftrag Gari). Die Ansicht des Hauses (modell-ansicht.js)
// nennt ihre Netze und Räume nur mit Nummern. Was sie sind (Kostengruppe, Bauteiltyp, Raumkategorie), steht bei der Datei im Office und bleibt
// dort; hinaus gehen je vorgelegter Entscheidung die Nummern. Verbunden wird mit denselben Kernen wie im Reiter «Modell» (modell-verbund.js,
// modell-belaege.js) und mit allen Zeilen der Liste: Welcher Belag in einem Raum liegt, hängt auch an denen, die nicht vorgelegt sind.

// Was im Haus liegt, sieht man von außen nicht: Dann tritt der Rest zurück.
const INNEN=/^(?:32|34|35|37|38|39|4)/;
const liste=x=>Array.isArray(x)?x:[];

/** @param {{ansicht:any,zeilen?:any[],offen?:string[],kobe?:any,produkte?:any[]}} a zeilen: die ganze Entscheidungsliste; offen: Kennungen der gezeigten
 *  @param {{V:any,B:any}} kerne
 *  @returns {{strategien:string[],entscheidungen:Record<string,{teile?:string[],innen?:boolean,belag?:Record<string,{raeume:string[],flaeche:number}>}>}} */
export function hausWo({ansicht,zeilen=[],offen=[],kobe=null,produkte=[]},{V,B}){
  const teile=liste(ansicht?.mengen).filter(x=>x?.kg&&x.k),raeume=liste(ansicht?.raeume).filter(x=>x?.k),da=new Set(offen),aus={},muster=B.belaege(zeilen,produkte),strategien=B.strategien(muster);
  if(raeume.length&&muster.some(m=>da.has(m.id))){
    const je=strategien.map(st=>[st,B.bilanz(raeume,muster,st).zeilen]);
    for(const m of muster){
      if(!da.has(m.id))continue;const belag={};for(const [st,l] of je){const z=l.find(x=>x.m===m);if(z?.raeume.length)belag[st]={raeume:z.raeume.map(r=>r.k),flaeche:Math.round((z.flaeche+z.dazu)*10)/10}}
      if(Object.keys(belag).length)aus[m.id]={belag};
    }
  }
  const rest=zeilen.filter(z=>da.has(z.id)&&!aus[z.id]);
  if(rest.length&&teile.length){
    const mengen={zeilen:[[],...teile.map((x,i)=>[String(x.kg),String(x.typ||''),'',String(x.art||''),'','','z'+i,Number(x.n)||1,Number(x.f)||0,Number(x.l)||0,Number(x.v)||0])],teile:teile.map((_,i)=>i),geraten:[]};
    for(const e of V.verbinde({mengen,kobe,entscheidungen:rest}).entscheidungen){const l=e.gruppen.flatMap(g=>g.teile.map(t=>teile[t.id]));if(l.length)aus[e.id]={teile:[...new Set(l.map(x=>x.k))],...(l.every(x=>INNEN.test(String(x.kg)))?{innen:true}:{})}}
  }
  return {strategien:strategien.filter(Boolean),entscheidungen:aus};
}
