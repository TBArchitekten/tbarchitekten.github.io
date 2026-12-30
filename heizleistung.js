/* TBA Office · Heizkörper: Leistung bei anderen Temperaturen (30.12.2026, Claude).
   Ein Datenblatt nennt die Normleistung meist bei 75/65/20 °C (Vorlauf, Rücklauf, Raum). Mit einer Wärmepumpe kommt das Wasser mit
   55 oder 45 °C, und vom selben Heizkörper bleibt die Hälfte oder ein Drittel. Das Produktblatt rechnet das aus dem, was im Datenblatt
   steht: Leistung = Normleistung · (Übertemperatur / Normübertemperatur) hoch n, mit der logarithmischen Übertemperatur
   (Vorlauf − Rücklauf) / ln((Vorlauf − Raum) / (Rücklauf − Raum)). Der Exponent n steht im Datenblatt; nennt es zwei Leistungen, folgt
   er aus ihnen; sonst gilt 1,3, und das steht dabei. Rein und ohne DOM (window.TBA_HEIZLEISTUNG, in Node module.exports). */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_HEIZLEISTUNG=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const STUFEN=Object.freeze([[75,65],[55,45],[45,35]]),RAEUME=Object.freeze([20,24]),N=1.3;
const zahl=t=>{let v=String(t);if(v.includes(',')&&v.includes('.'))v=v.lastIndexOf(',')>v.lastIndexOf('.')?v.replace(/\./g,'').replace(',','.'):v.replace(/,/g,'');
  else if(v.includes(','))v=v.replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');
  const n=Number(v);return Number.isFinite(n)?n:null};
const ueber=(v,r,l)=>v>r&&r>l?(v-r)/Math.log((v-l)/(r-l)):null;
/** Was im Datenblatt steht: Leistungen mit ihren Temperaturen, der Exponent und die Baugröße. */
function lies(merkmale){
  const punkte=[];let n=null;
  for(const m of merkmale||[]){
    const feld=String(m?.feld||''),wert=String(m?.wert||'');
    const t=/(\d{2,3})\s*\/\s*(\d{2})(?:\s*\/\s*(\d{2}))?/.exec(feld)||/(\d{2,3})\s*\/\s*(\d{2})\s*\/\s*(\d{2})/.exec(wert);
    const w=/(\d[\d.,]*)\s*W(?:att)?(?![\p{L}/])/u.exec(wert);
    if(/leistung/i.test(feld)&&t&&w&&ueber(+t[1],+t[2],+(t[3]||20))){
      const watt=zahl(w[1]);if(watt>0)punkte.push({v:+t[1],r:+t[2],l:+(t[3]||20),watt,groesse:/\(([^)]*\d[^)]*)\)/.exec(wert)?.[1]||''});
    }
    if(/exponent/i.test(feld)){const x=zahl(/\d[\d.,]*/.exec(wert)?.[0]);if(x>=1&&x<=1.6)n=x}
  }
  return {punkte,n};
}
/**
 * Die Leistung je Vorlauftemperatur und Raum: {zeilen:[{v,r,werte:[{l,watt,blatt}]}],n,herkunft,basis,groesse} oder null ohne Angabe.
 * blatt = true heißt: steht so im Datenblatt. herkunft: 'blatt', 'zwei' (aus zwei Leistungen) oder 'angenommen'.
 */
function rechne(merkmale){
  const {punkte,n:gelesen}=lies(merkmale);if(!punkte.length)return null;
  const basis=punkte.find(p=>p.v===75&&p.r===65&&p.l===20)||punkte.slice().sort((a,b)=>b.watt-a.watt)[0],dT=ueber(basis.v,basis.r,basis.l);
  let n=gelesen,herkunft='blatt';
  if(!n){
    const zweiter=punkte.find(p=>p!==basis&&Math.abs(ueber(p.v,p.r,p.l)-dT)>5);
    const x=zweiter?Math.log(zweiter.watt/basis.watt)/Math.log(ueber(zweiter.v,zweiter.r,zweiter.l)/dT):null;
    if(x>=1&&x<=1.6){n=Math.round(x*100)/100;herkunft='zwei'}else{n=N;herkunft='angenommen'}
  }
  const zeilen=STUFEN.map(([v,r])=>({v,r,werte:RAEUME.map(l=>{
    const da=punkte.find(p=>p.v===v&&p.r===r&&p.l===l);
    return da?{l,watt:da.watt,blatt:true}:{l,watt:Math.round(basis.watt*Math.pow(ueber(v,r,l)/dT,n)),blatt:false};
  })}));
  return {zeilen,n,herkunft,basis,groesse:basis.groesse};
}
return Object.freeze({STUFEN,RAEUME,N,ueber,lies,rechne});
});
