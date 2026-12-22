/* TBA Office · Plan aus dem Dateinamen (22.12.2026, Claude; Edgar Martínez: «Los proyectos nuevos llevan el del Office:
   2701-2-GR-EG-01»). Liest aus dem Namen einer Plandatei Projekt, Leistungsphase, Planart, Geschoss, laufende Nummer,
   Index, Titel und Maßstab. Kennt den Planschlüssel des Office (Projektnummer-LPH-Planart-Geschoss-Nummer, auch mit
   eigenem Kürzel) und die ältere Schreibweise der Planköpfe (GR_EG_001). Was der Name nicht sagt, bleibt leer: ein Index
   wird nie erfunden. Ohne DOM: im Browser window.TBA_PLANNAME, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v);
// Planart → Gruppe in Pages. SN ist die ältere Schreibweise für Schnitte.
const GRUPPEN={LP:'lage',GR:'grundrisse',SC:'schnitte',SN:'schnitte',AN:'ansichten',DT:'details',TH:'sonstige',SO:'sonstige'};
const ARTEN='LP|GR|SC|SN|AN|DT|TH|SO';
// Übliche Maßstäbe: nur sie gelten als Maßstab, damit Nummern («OG 1», «-2-») keiner werden.
const MASSSTAEBE=new Set([1,2,5,10,20,25,50,75,100,200,250,300,333,400,500,750,1000,1250,1500,2000,2500,5000,10000,25000]);
// Wie die Planart im Titel heißt, wenn Dateiname und Planliste keinen nennen («Grundriss EG», «Schnitt A-A»).
const NAMEN={LP:'Lageplan',GR:'Grundriss',SC:'Schnitt',SN:'Schnitt',AN:'Ansicht',DT:'Detail',TH:'Themenplan',SO:'Plan'};
const HIMMEL={N:'Nord',O:'Ost',S:'Süd',W:'West',NO:'Nordost',NW:'Nordwest',SO:'Südost',SW:'Südwest'};
function titelAus({planart,geschoss,lfd}={}){
  const n=NAMEN[planart];if(!n)return '';
  const g=/^(xx|–|-)?$/i.test(s(geschoss))?'':planart==='AN'?HIMMEL[geschoss]||geschoss:/^(SC|SN)$/.test(planart)&&/^([A-Z])\1$/.test(geschoss)?geschoss[0]+'-'+geschoss[1]:
    geschoss.replace(/^(\d)([A-Z]+)$/,'$1. $2');
  const nr=parseInt(s(lfd),10);
  return (n+(g?' '+g:'')+(nr>1?' '+nr:'')).trim();
}
const leer=()=>({nummer:'',projekt:'',lph:'',planart:'',geschoss:'',lfd:'',index:'',titel:'',massstab:'',gruppe:''});

// Titel vergleichbar: ohne Zeichen und Groß/Klein, «Var» wie «Variante».
function titelSchluessel(t){
  return s(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}.]+/gu,' ').replace(/\bvar\b/g,'variante').replace(/\s+/g,' ').trim();
}
function gruppeAusTitel(t){
  const x=titelSchluessel(t);
  return /nachweis|\bgrz\b|\bgfz\b/.test(x)?'nachweise':/grundriss|dachaufsicht/.test(x)?'grundrisse':/ansicht/.test(x)?'ansichten':/schnitt/.test(x)?'schnitte':
    /lageplan|schwarzplan/.test(x)?'lage':/detail/.test(x)?'details':'sonstige';
}
// kennungen: Projektnummer und eigenes Kürzel der Planliste; damit gilt auch ein Kürzel aus Buchstaben.
function lesen(datei,{kennungen=[]}={}){
  const out=leer();
  let n=s(datei).normalize('NFC').replace(/\.(pdf|dwg|dxf|png|jpe?g)$/i,'').trim();
  const eigene=kennungen.map(k=>s(k).trim()).filter(Boolean).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const projekt='(?:'+[...eigene,'\\d{4}'].join('|')+')';
  // 1. Planschlüssel des Office am Anfang: 2701-2-GR-EG-01, 2701_2_LP_01, 2701-LPH5-DT-FAS-12.
  let m=new RegExp('^('+projekt+')[-_ .](?:LPH ?)?([1-9])[-_ .]('+ARTEN+')(?:[-_ .]([\\p{L}\\d]{1,5}))?[-_ .](\\d{1,3})(?=$|[-_ .])','iu').exec(n);
  if(m){
    Object.assign(out,{projekt:m[1],lph:m[2],planart:m[3].toUpperCase(),geschoss:s(m[4]).toUpperCase(),lfd:m[5].padStart(2,'0')});
    out.nummer=[out.projekt,out.lph,out.planart,out.geschoss,out.lfd].filter(Boolean).join('-');
    n=n.slice(m[0].length);
  }else{
    // 2. Schreibweise des Plankopfs: [ARC_][2401_][3_]GR_EG_001.
    m=new RegExp('^(?:ARC[-_ ])?(?:('+projekt+')[-_ ])?(?:([1-9])[-_ ])?('+ARTEN+')[-_]([\\p{L}\\d]{1,4})[-_](\\d{2,3})(?=$|[-_ .])','iu').exec(n);
    if(m){
      Object.assign(out,{projekt:s(m[1]),lph:s(m[2]),planart:m[3].toUpperCase(),geschoss:/^x+$/i.test(m[4])?'xx':m[4].toUpperCase(),lfd:m[5]});
      out.nummer=out.planart+'_'+out.geschoss+'_'+out.lfd;
      n=n.slice(m[0].length);
    }
  }
  // Index: Vorabzug (VA01), «Index b» oder, nach einer Plannummer, ein einzelner Buchstabe.
  const va=/(?:^|[-_ .(])(VA ?\d{1,2})(?=$|[-_ .)])/i.exec(n);
  if(va){out.index=va[1].replace(/ /,'').toUpperCase().replace(/^VA(\d)$/,'VA0$1');n=n.replace(va[0],' ')}
  const ix=/(?:^|[-_ .(])(?:index|idx)[-_ ]?([a-z])(?=$|[-_ .)])/i.exec(n);
  if(ix){if(!out.index)out.index=ix[1].toLowerCase();n=n.replace(ix[0],' ')}
  if(out.nummer&&!out.index){const b=/^[-_ ]([a-z])(?=$|[-_ ])/i.exec(n);if(b){out.index=b[1].toLowerCase();n=n.slice(b[0].length)}}
  // Maßstab: «1-100», «1:50», «M 1_200»; nur als eigenes Wort und nur übliche Werte.
  n=n.replace(/(^|[^\p{L}\p{N}])(?:M ?)?1 ?[:\-_] ?(\d{1,5})(?![\p{N}])/iu,(ganz,vor,z)=>{
    if(!MASSSTAEBE.has(+z))return ganz;
    out.massstab='1:'+z;return vor;
  });
  out.titel=n.replace(/_+/g,' ').replace(/\(\s*\)/g,' ').replace(/^[\s\-–.·]+|[\s\-–·(]+$/g,'').replace(/\s{2,}/g,' ').trim();
  // «Grundriss-EG» meint «Grundriss EG»; ein Bindestrich mit Abstand («Ansicht SO - Schnitt F») bleibt.
  if(out.nummer)out.titel=out.titel.replace(/(?<=\S)-(?=\S)/g,' ').replace(/\s*-\s*/g,' - ').replace(/\s{2,}/g,' ').trim();
  const t=gruppeAusTitel(out.titel);
  out.gruppe=t==='nachweise'?t:GRUPPEN[out.planart]||t;
  return out;
}
// Teile einer Plannummer der Planliste, damit Datei und Zeile auch bei anderer Leistungsphase oder Schreibweise passen.
const teile=x=>[s(x.planart).toUpperCase().replace('SN','SC'),/^(x+|–|-)?$/i.test(s(x.geschoss).trim())?'':s(x.geschoss).trim().toUpperCase(),String(parseInt(s(x.lfd),10)||0)].join('|');
// zeilen: Zeilen der Planliste [{id,daten}]; nummerVon: rechnet die Plannummer einer Zeile (projektdokumente-kern.js).
function zeileZu(gelesen,zeilen,nummerVon){
  if(!gelesen?.nummer)return null;
  const gleich=(a,b)=>s(a).toUpperCase().replace(/[_ .]/g,'-')===s(b).toUpperCase().replace(/[_ .]/g,'-');
  const genau=(zeilen||[]).filter(z=>gleich(nummerVon(z.daten||{}),gelesen.nummer));
  if(genau.length===1)return genau[0];
  const k=teile(gelesen),alle=zeilen||[],nah=alle.filter(z=>teile(z.daten||{})===k);if(nah.length)return nah.length===1?nah[0]:null;
  // Hat das Haus nur ein Obergeschoss, heißt es einmal «OG» und einmal «1OG»; gibt es ein zweites, bleibt «OG» offen.
  const weich=x=>teile(x).replace(/\|1?([OU]G)1?\|/,'|$1|'),w=weich(gelesen),fast=alle.filter(z=>weich(z.daten||{})===w),art=k.split('|')[0];
  return fast.length===1&&!alle.some(z=>{const t=teile(z.daten||{}).split('|');return t[0]===art&&/^[2-9][OU]G$/.test(t[1])&&t[1].slice(1)===w.split('|')[1]})?fast[0]:null;
}
const api={lesen,titelAus,titelSchluessel,gruppeAusTitel,zeileZu,GRUPPEN};
root.TBA_PLANNAME=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
