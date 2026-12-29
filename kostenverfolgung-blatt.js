/* TBA Office · Kostenverfolgung auf Papier und in Excel (29.12.2026, Claude, Auftrag Gari).
     mappe      vier Blätter: Vergaben, Kostengruppen, Nachträge, Rechnungen; Prognose, Unterschied und Summen rechnen in Excel nach
     excel      dieselbe Mappe als Datei
     vermerk    der Prüfvermerk zu einer Rechnung, ein Blatt A4 für die Bauherrschaft → Uint8Array (PDF)
   mappe und vermerk ohne DOM (Node: module.exports); geschrieben wird mit kosten-excel.js und pdf-blatt.js. */
(function(root,factory){
  const node=typeof module==='object'&&module.exports,api=node?factory(require('./kostenverfolgung-kern.js'),require('./lv-kern.js'),require('./pdf-blatt.js'),()=>require('./kosten-excel.js')):factory(root.TBA_KOSTENVERFOLGUNG,root.TBA_LV,root.TBA_PDF_BLATT,()=>root.TBA_KOSTEN_EXCEL);if(node)module.exports=api;else root.TBA_KOSTENVERFOLGUNG_BLATT=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(KV,L,PB,EX){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim(),zahl=c=>Number(c)/100,KOPF=6,ERSTE=7,deTag=t=>KV.deTag(s(t).slice(0,10)),sp=i=>String.fromCharCode(65+i);
const blatt=(name,titel,opt,koepfe,breiten,reihen,geld,mehr={})=>({name,titel,untertitel:opt.untertitel,projekt:opt.projekt,koepfe,breiten,reihen,letzte:ERSTE+Math.max(reihen.length,1)-1,fix:{spalten:2,zeilen:KOPF},quer:true,papier:9,oben:{},geld,...mehr});
const summen=(reihen,spalten,wert,text)=>{const bis=ERSTE+reihen.length-1,z=Array(Math.max(...Object.keys(wert).map(Number))+1).fill('');z[1]=text;for(const i of spalten)z[i]={f:'SUM('+sp(i)+ERSTE+':'+sp(i)+bis+')',n:zahl(wert[i])};return {art:'kg1',ebene:0,zellen:z}};
/* x: aus kostenverfolgung-kern.js bilde; name(einheit), katalogTitel(kg) */
function mappe({x,projekt={},budgetName='',katalogTitel=()=>'',name=e=>e.titel,heute=''}){
  const opt={projekt:[projekt.number,projekt.name].filter(Boolean).join(' '),untertitel:'Beträge netto · Budget: '+budgetName+' · Stand '+deTag(heute)},su=f=>x.einheiten.reduce((n,e)=>n+f(e),0n),nn=c=>c===null||c===undefined||c===0n?'':{n:zahl(c)};
  const v=x.einheiten.map((e,i)=>{
    const r=ERSTE+i,au=e.auftrag?.auftrag_cent===null||!e.auftrag?null:BigInt(e.auftrag.auftrag_cent),an=['angebot','vorschlag'].includes(e.basis.art)?e.basis.cent:null,wo={auftrag:'H',vorschlag:'G',angebot:'G',lv:'F'}[e.basis.art];
    return {art:'pos',ebene:0,zellen:[e.nr||(e.rest?s(e.code):''),name(e).replace(new RegExp('^'+e.nr.replace(/[^\w]/g,'.')+' '),''),e.auftrag?.firma||'',KV.satz(e),{n:zahl(e.budget)},nn(e.lv),nn(an),nn(au),nn(e.beauftragt),nn(e.offen),e.fertig?{f:'M'+r,n:zahl(e.prognose)}:wo?{f:'MAX('+wo+r+'+I'+r+'+J'+r+',M'+r+')',n:zahl(e.prognose)}:{n:zahl(e.prognose)},{f:'K'+r+'-E'+r,n:zahl(e.delta)},nn(e.abgerechnet)]};
  });
  const alles={4:x.summe.budget,8:su(e=>e.beauftragt),9:su(e=>e.offen),10:x.summe.prognose,11:x.summe.delta,12:x.summe.abgerechnet},z=summen(v,[4,8,9,10,11,12],alles,'Zusammen');
  const vergaben=blatt('Vergaben','Kostenverfolgung',opt,['VE','Bezeichnung','Firma','Stand','Budget','LV','Angebot','Auftrag','Nachträge beauftragt','Nachträge offen','Prognose','Unterschied','abgerechnet'],[7,34,26,34,14,14,14,14,14,14,14,14,14],[...v,z],[4,5,6,7,8,9,10,11,12],
    {nach:[...(x.ursachen.length?['Woher der Unterschied kommt:',...x.ursachen.map(u=>'   '+u.titel+': '+(u.cent>0n?'+':'')+L.euro(u.cent)+(u.text?' ('+u.text+')':''))]:[]),'Die Prognose nimmt je Vergabeeinheit die jüngste Auskunft: Auftrag mit Nachträgen, sonst Vorschlag oder günstigstes Angebot, sonst das bepreiste LV, sonst die Kostenberechnung.']});
  const g=[...x.gruppen.values()],kg=g.map((q,i)=>{const r=ERSTE+i,e=!q.kg?1:q.kg.endsWith('00')?1:q.kg.endsWith('0')?2:3;return {art:e===1?'kg1':e===2?'kg3':'pos',ebene:e-1,oben:e===1,zellen:[q.kg||'–',q.kg?katalogTitel(q.kg):'Ohne Kostengruppe',{n:zahl(q.budget)},{n:zahl(q.prognose)},{f:'D'+r+'-C'+r,n:zahl(q.prognose-q.budget)},nn(q.abgerechnet)]}}),oben=kg.flatMap((q,i)=>q.oben?[ERSTE+i]:[]),ueber=(c,w)=>({f:oben.map(r=>c+r).join('+'),n:zahl(w)});
  if(kg.length)kg.push({art:'kg1',ebene:0,zellen:['','Zusammen',ueber('C',x.summe.budget),ueber('D',x.summe.prognose),ueber('E',x.summe.delta),ueber('F',x.summe.abgerechnet)]});
  const gruppen=blatt('Kostengruppen','Kostenverfolgung nach Kostengruppen',opt,['KG','Bezeichnung','Budget','Prognose','Unterschied','abgerechnet'],[7,52,16,16,16,16],kg,[2,3,4,5],{gliederung:true,quer:false});
  const nt=x.einheiten.flatMap(e=>e.nachtraege.map(({n,cent,ohneBetrag})=>({art:n.stand==='abgelehnt'?'weg':'pos',ebene:0,zellen:[name(e),'N'+n.nr+' '+s(n.titel),KV.GRUND[n.grund]||'',KV.STAND_NACHTRAG[n.stand]||'',ohneBetrag?'offen':{n:zahl(cent)},deTag(n.eingegangen_am),deTag(n.entschieden_am),s(n.text)]})));
  const nachtraege=blatt('Nachträge','Nachträge',opt,['Vergabeeinheit','Bezeichnung','Grund','Stand','Betrag','eingegangen','entschieden','Punkt'],[30,42,15,16,15,13,13,46],nt,[4]);
  const re=x.einheiten.flatMap(e=>e.rechnungen.zeilen.map(({r,leistung,diese,zaehlt})=>({art:zaehlt?'pos':'weg',ebene:0,zellen:[name(e),KV.rechnungName(r),s(r.nummer),deTag(r.datum),deTag(r.eingegangen_am),KV.STAND_RECHNUNG[r.stand]||'',deTag(r.geprueft_am),{n:zahl(leistung)},zaehlt?{n:zahl(diese)}:'',r.zahlbar_cent===null||r.zahlbar_cent===undefined?'':{n:zahl(BigInt(r.einbehalt_cent||0))},r.zahlbar_cent===null||r.zahlbar_cent===undefined?'':{n:zahl(BigInt(r.zahlbar_cent))},deTag(r.bezahlt_am),r.bezahlt_cent===null||r.bezahlt_cent===undefined?'':{n:zahl(BigInt(r.bezahlt_cent))}]})));
  const rechnungen=blatt('Rechnungen','Rechnungen',opt,['Vergabeeinheit','Rechnung','Nr. der Firma','vom','eingegangen','Stand','geprüft','Netto bis heute','Netto diese Rechnung','Brutto einbehalten','Brutto zu zahlen','bezahlt am','Brutto bezahlt'],[30,17,15,11,12,13,11,16,16,15,15,11,15],re,[]);
  return {titel:'Kostenverfolgung '+opt.projekt,blaetter:[vergaben,gruppen,...(nt.length?[nachtraege]:[]),...(re.length?[rechnungen]:[])]};
}
function excel(o){
  const a=document.createElement('a'),datei=[s(o.projekt.number),'Kostenverfolgung',o.heute].filter(Boolean).join('_')+'.xlsx';a.href=URL.createObjectURL(new Blob([EX().xlsx(mappe(o),window.TBA_PROJEKTDOKUMENTE_EXPORT)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=datei;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}

/* ---------- Der Prüfvermerk ---------- */
const BUERO='Titus Bernhard Architekten BDA';
/* zahlung: aus kostenverfolgung-kern.js zahlung, dazu leistung, vor, b (Bedingungen), f (Fristen); korrekturen: [{text, wie, cent}] */
function vermerk({projekt={},einheit='',firma='',rechnung:r,name='',zahlung:z,korrekturen=[],vermerk:notiz='',wer='',am=''}){
  const B=595.28,H=841.89,R=56,innen=B-2*R,seiten=[];let p=null,y=0;const grau=.42,ohne=c=>L.euro(c).replace(/ €$/,''),minus=c=>(c>0n?'−':'')+ohne(c<0n?-c:c),proz=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:2})+' %';
  const seite=()=>{p={breite:B,hoehe:H,teile:[]};seiten.push(p);y=R+4},platz=h=>{if(y+h>H-R-14)seite()},satz=t=>s(t).replace(/−/g,'–').replace(/[\u00a0\u202f]/g,' '),text=(t,x,o={})=>p.teile.push({art:'text',x,y,s:satz(t),g:10,...o}),
    // Ziffern sind auch fett gleich breit
    rechts=(t,o={})=>text(t,B-R-PB.weite(satz(t),o.g||10,o.fett&&!/^[\d.,–+€ ]+$/.test(satz(t))),o),linie=(dick=.4,farbe=.75)=>p.teile.push({art:'linie',x1:R,y1:y,x2:B-R,y2:y,dick,farbe});
  seite();text(BUERO,R,{fett:true});rechts([s(projekt.number),s(projekt.name)].filter(Boolean).join(' '),{farbe:grau});y+=46;text('Rechnungsprüfung',R,{g:19,fett:true});y+=20;text(name+(einheit?', '+einheit:''),R,{g:12});y+=30;
  const angabe=(k,w)=>{if(!w)return;const l=PB.umbruch(w,innen-120,10);platz(l.length*14);text(k,R,{farbe:grau});l.forEach((t,i)=>{text(t,R+120);if(i<l.length-1)y+=14});y+=16};
  angabe('Firma',firma);angabe('Rechnung',[r.nummer&&'Nr. '+r.nummer,r.datum&&'vom '+deTag(r.datum)].filter(Boolean).join(' '));angabe('Eingegangen',deTag(r.eingegangen_am));angabe('Leistungszeitraum',s(r.zeitraum));y+=12;
  const zeile=(t,w,o={})=>{platz(22);if(o.strich){linie(o.strich>1?1:.4,o.strich>1?0:.75);y+=o.strich>1?17:14}text(t,R,o);rechts(w,o);y+=o.g?20:16};
  const gefordert=BigInt(r.gefordert_cent),k=z.leistung-gefordert,bis=z.f;
  zeile('Leistung bis heute laut Rechnung, netto',ohne(gefordert),{strich:1});if(k)zeile('Korrekturen des Büros',(k>0n?'+':'−')+ohne(k<0n?-k:k));if(z.vor)zeile('bereits geprüft',minus(z.vor));if(k||z.vor)zeile('Diese Rechnung, netto',ohne(z.netto),{strich:1,fett:true});
  zeile('Umsatzsteuer '+proz(z.b.ust),ohne(z.ust));if(z.einbehalt||z.frei||z.skonto)zeile('Rechnungsbetrag',ohne(z.brutto),{strich:1});if(z.frei)zeile('bisheriger Sicherheitseinbehalt wird frei','+'+ohne(z.frei));
  if(z.einbehalt)zeile(r.art==='schluss'?'Einbehalt für Mängelansprüche'+(z.b.einbehalt_schluss?' ('+proz(z.b.einbehalt_schluss)+')':''):'Sicherheitseinbehalt'+(z.b.einbehalt?' ('+proz(z.b.einbehalt)+')':''),minus(z.einbehalt));
  if(z.skonto){zeile('Zahlbar bis '+deTag(bis.faellig),ohne(z.zwischen),{strich:1});zeile('Skonto '+proz(z.b.skonto),minus(z.skonto))}
  zeile(z.skonto?'Zu zahlen bis '+deTag(bis.skonto):'Zu zahlen bis '+deTag(bis.faellig),L.euro(z.zahlen),{strich:2,fett:true,g:12.5});y+=8;
  const absatz=(t,o={})=>{for(const q of PB.umbruch(t,innen,o.g||9.5)){platz(14);text(q,R,{g:9.5,...o});y+=13.5}};
  if(z.skonto)absatz('Nach dem '+deTag(bis.skonto)+' gilt kein Skonto mehr; dann sind bis '+deTag(bis.faellig)+' '+L.euro(z.zwischen)+' zu zahlen.',{farbe:grau});
  if(korrekturen.length){y+=16;platz(40);text('Korrekturen',R,{fett:true});y+=17;for(const q of korrekturen){platz(30);const l=PB.umbruch(q.text+(q.wie?': '+q.wie:''),innen-90,9.5);rechts((q.cent>0?'+':'−')+ohne(BigInt(Math.abs(q.cent))),{g:9.5});l.forEach(t=>{text(t,R,{g:9.5});y+=13.5});y+=2}}
  if(notiz){y+=16;platz(40);text('Vermerk',R,{fett:true});y+=17;absatz(notiz)}
  y+=30;platz(44);linie();y+=18;text('Rechnerisch und fachlich geprüft'+(am?' am '+deTag(am):'')+(wer?': '+wer:''),R);y+=15;text(BUERO,R,{farbe:grau,g:9.5});
  if(seiten.length>1)seiten.forEach((q,i)=>{const t='Seite '+(i+1)+' von '+seiten.length;q.teile.push({art:'text',x:B-R-PB.weite(t,8),y:H-R+10,s:t,g:8,farbe:grau})});
  return PB.pdf(seiten,{titel:'Rechnungsprüfung '+[einheit,name].filter(Boolean).join(', ')});
}
return Object.freeze({mappe,excel,vermerk});
});
