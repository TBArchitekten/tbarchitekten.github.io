/* TBA Office · Rechnungen am Bau lesen und prüfen (29.12.2026, Claude, Auftrag Gari). Was auf der Rechnung steht, kommt aus einer E-Rechnung (ZUGFeRD, XRechnung) genau
   so, wie die Firma es schreibt; aus einem PDF liest es das Modell, und jede Zahl muss in der genannten Zeile wirklich stehen. Geprüft wird hier, mit Regeln:
     zeilen      der Text einer Seite als Zeilen, mit ihrer Lage auf dem Blatt; fuerKI ohne Bankverbindung, Steuernummer, Telefon und E-Mail
     normal      eine Lesung in fester Form, mit dem, was sich in der Datei nicht wiederfindet (unbelegt)
     ausXml      dasselbe aus einer E-Rechnung
     pruefe      Firma, Summen, frühere Abschläge, Nachträge, Mengen und Preise gegen den Auftrag → [{key, art: 'gut'|'frage'|'hinweis', text, dazu, position, vorschlag}]
     bisHeute    die Leistung bis heute laut Rechnung, nach ihrem Nachlass; korrekturen, was das Büro daran ändert
     marken      wo auf dem Blatt die gelesenen Werte stehen
   Rein, ohne DOM und Netz (Browser: window.TBA_RECHNUNG, Node: module.exports). Beträge netto in Cent als ganze Zahlen, damit sie sich speichern lassen. */
(function(root,factory){
  const node=typeof module==='object'&&module.exports,api=factory(node?require('./lv-kern.js'):root.TBA_LV);if(node)module.exports=api;else root.TBA_RECHNUNG=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(L){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim(),ISO=/^\d{4}-\d\d-\d\d$/,GRENZE=Object.freeze({zeilen:4000,positionen:600,text:300});
const zahl=v=>{const d=typeof v==='number'?L.dezimal(String(v)):L.dezimal(s(v));return d===null||d===undefined||d===''?null:d},cent=v=>{const d=zahl(v);if(d===null)return null;const c=Number(L.skaliert(d,2));return Number.isSafeInteger(c)?c:null};
const deCent=c=>L.euro(BigInt(c)),deZahl=v=>{const d=zahl(v);return d===null?'':Number(d).toLocaleString('de-DE',{maximumFractionDigits:3})},deTag=t=>ISO.test(s(t))?t.slice(8,10)+'.'+t.slice(5,7)+'.'+t.slice(0,4):'';
// Menge mal Einheitspreis in Cent, kaufmännisch gerundet
const mal=(menge,ep)=>{const m=zahl(menge),e=zahl(ep);if(m===null||e===null)return null;const p=L.skaliert(m,3)*L.skaliert(e,3),neg=p<0n,x=neg?-p:p,q=(x*2n+10000n)/20000n;return Number(neg?-q:q)};

/* ---------- Der Text des Blatts ---------- */
/* texte: [{s, x, y, w, h}] einer Seite, Ursprung oben links. → [{s: Seite, z: Zeile, text, x, y, b, h, teile: [{s, x, w}]}] */
function zeilen(texte,seite=1){
  const l=[];for(const t of [...texte].filter(t=>s(t.s)).sort((a,b)=>a.y-b.y||a.x-b.x)){const z=l.at(-1),h=t.h||8;if(z&&Math.abs(t.y-z.y)<=Math.max(2,h*.45))z.teile.push(t);else l.push({y:t.y,teile:[t]})}
  return l.slice(0,GRENZE.zeilen).map((z,i)=>{
    let text='',vor=null;const teile=z.teile.sort((a,b)=>a.x-b.x);
    for(const t of teile){const h=t.h||8,l=vor?t.x-(vor.x+(vor.w||0)):0;text+=(!vor?'':l>1.6*h?' | ':l>.12*h?' ':'')+t.s;vor=t}
    const x=teile[0].x,rechts=Math.max(...teile.map(t=>t.x+(t.w||0))),h=Math.max(...teile.map(t=>t.h||8));
    // y ist die Grundlinie: Der Kasten reicht über die Oberlängen und unter die Unterlängen.
    return {s:seite,z:i+1,text:text.replace(/\s+/g,' ').trim(),x,y:z.y-h*.95,b:rechts-x,h:h*1.35,teile};
  });
}
// Was die Prüfung nicht braucht, verlässt das Office nicht: Bankverbindung, Steuernummern, Telefon, E-Mail
const PRIVAT=[/\b[A-Z]{2}\d{2}(?:[ ]?[0-9A-Z]{4}){3,7}(?:[ ]?[0-9A-Z]{1,3})?\b/g,/\b(?:BIC|SWIFT)(?:-Code)?\s*:?\s*[A-Z0-9]{8,11}\b/gi,/\b(?:Konto(?:nummer|-Nr\.?)?|BLZ|Bankleitzahl)\s*:?\s*[\d ]{5,}/gi,/\b(?:USt-?Id-?Nr\.?|Steuer(?:nummer|-Nr\.?)|St\.?-?Nr\.?)\s*:?\s*[A-Z]{0,2}[\d /.-]{7,}/gi,
  /\b(?:Tel(?:efon)?\.?|Fax|Mobil|Handy)\s*:?\s*[+()\d /-]{6,}/gi,/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g];
const schwaerze=t=>PRIVAT.reduce((x,re)=>x.replace(re,'…'),s(t));
const fuerKI=l=>l.map(z=>z.s+'-'+z.z+'\t'+schwaerze(z.text)).join('\n');

/* ---------- Eine Lesung ---------- */
const DEUTSCH=/(?<![\d.,])-?\d{1,3}(?:[.\u202f ]\d{3})*(?:,\d+)?-?(?![\d])|(?<![\d.,])-?\d+(?:[.,]\d+)?-?(?![\d])/g;
// Alle Zahlen einer Zeile, deutsch gelesen: «1.234,56», «186,000», «31 620,00»
function zahlenIn(text){
  const out=new Set();for(const m of s(text).matchAll(DEUTSCH)){let t=m[0].replace(/[\u202f ]/g,'');const neg=/^-|-$/.test(t);t=t.replace(/^-|-$/g,'');const wege=t.includes(',')?[t.replace(/\./g,'').replace(',','.')]:/^\d{1,3}(?:\.\d{3})+$/.test(t)?[t.replace(/\./g,''),t]:[t];
    for(const w of wege){const d=zahl(w);if(d!==null){out.add(d);if(neg)out.add(d==='0'?d:'-'+d)}}}
  return out;
}
const stelle=(v,nach)=>{const m=/^(\d+)-(\d+)$/.exec(s(v));return m&&nach.has(m[0])?[Number(m[1]),Number(m[2])]:null},datumIn=(text,iso)=>{const [j,m,t]=iso.split('-'),x=s(text);return new RegExp('(?<!\\d)0?'+Number(t)+'\\.\\s?0?'+Number(m)+'\\.\\s?(?:'+j+'|'+j.slice(2)+')(?!\\d)').test(x)||x.includes(iso)};
const ARTEN=['abschlag','schluss','einzel','unklar'],ABZUG=['abschlag','einbehalt','nachlass','skonto','sonstiges'];
/* roh: was das Modell zurückgibt (alle Zahlen als Text), l: die Zeilen aus zeilen(). Eine Zahl, die in ihrer Zeile nicht steht, bleibt stehen und wird genannt. */
function normal(roh,l=[],{quelle='ki'}={}){
  const nach=new Map(l.map(z=>[z.s+'-'+z.z,z])),mitText=nach.size>0,unbelegt=[],orte={},text=(v,n=200)=>s(v).replace(/\s+/g,' ').slice(0,n),x=roh&&typeof roh==='object'?roh:{},wo=x.zeilen&&typeof x.zeilen==='object'?x.zeilen:{};
  const steht=(wert,ort)=>{if(!mitText)return true;const z=ort&&nach.get(ort.join('-'));return !!z&&(zahlenIn(z.text).has(wert)||zahlenIn(z.text).has(wert.startsWith('-')?wert.slice(1):'-'+wert))};
  const feld=(k,ort=stelle(wo[k],nach))=>{const d=zahl(x[k]);if(d===null)return null;if(ort)orte[k]=ort;if(!steht(d,ort))unbelegt.push(k);return cent(d)};
  const tag=k=>{const d=s(x[k]),ort=stelle(wo[k],nach);if(!ISO.test(d)||Number.isNaN(Date.parse(d)))return '';if(ort)orte[k]=ort;if(mitText&&!(ort&&datumIn(nach.get(ort.join('-')).text,d)))unbelegt.push(k);return d};
  const wort=k=>{const t=text(x[k]),ort=stelle(wo[k],nach);if(t&&ort)orte[k]=ort;return t};
  const positionen=(Array.isArray(x.positionen)?x.positionen:[]).slice(0,GRENZE.positionen).map(p=>{
    const zeile=stelle(p?.zeile,nach),betrag=cent(p?.betrag),menge=zahl(p?.menge),ep=zahl(p?.ep),fehlt=[];
    for(const [k,v] of [['menge',menge],['ep',ep],['betrag',p?.betrag===null||p?.betrag===undefined?null:zahl(p.betrag)]])if(v!==null&&!steht(v,zeile)&&!(mitText&&zeile&&[1,2].some(n=>{const z=nach.get(zeile[0]+'-'+(zeile[1]+n));return z&&zahlenIn(z.text).has(v)})))fehlt.push(k);
    return {oz:text(p?.oz,30),text:text(p?.text,GRENZE.text),menge:menge??'',einheit:text(p?.einheit,12),ep:ep??'',betrag,nachtrag:p?.nachtrag===true,summe:p?.summe===true,...(zeile?{zeile}:{}),...(fehlt.length?{unbelegt:fehlt}:{})};
  }).filter(p=>p.betrag!==null||p.text);
  const abzuege=(Array.isArray(x.abzuege)?x.abzuege:[]).slice(0,60).map(a=>{const zeile=stelle(a?.zeile,nach);return {art:ABZUG.includes(a?.art)?a.art:'sonstiges',text:text(a?.text),nr:Number.isInteger(a?.nr)&&a.nr>0?a.nr:null,netto:cent(a?.netto),brutto:cent(a?.brutto),...(zeile?{zeile}:{})}}).filter(a=>a.netto!==null||a.brutto!==null);
  const out={quelle,firma:wort('firma'),nummer:wort('nummer'),datum:tag('datum'),art:ARTEN.includes(x.art)?x.art:'unklar',nr:Number.isInteger(x.nr)&&x.nr>0&&x.nr<200?x.nr:null,bauvorhaben:wort('bauvorhaben'),auftrag:wort('auftrag'),zeitraum:wort('zeitraum'),kumuliert:x.kumuliert!==false,
    positionen,leistung:feld('leistung'),abzuege,netto:feld('netto'),ust_prozent:zahl(x.ust_prozent),ust:feld('ust'),brutto:feld('brutto'),zahlbetrag:feld('zahlbetrag'),skonto_prozent:zahl(x.skonto_prozent),skonto_tage:Number.isInteger(x.skonto_tage)?x.skonto_tage:null,aufmass:x.aufmass===true,orte,unbelegt};
  if(out.leistung===null){const p=positionen.filter(p=>!p.summe&&p.betrag!==null);if(p.length)out.leistung=p.reduce((n,p)=>n+p.betrag,0)}
  return out;
}

/* ---------- E-Rechnung ---------- */
const EINHEIT=Object.freeze({MTK:'m²',MTQ:'m³',MTR:'m',LM:'m',C62:'St',H87:'St',EA:'St',NAR:'St',PCE:'St',LS:'psch',SET:'psch',HUR:'h',KGM:'kg',TNE:'t',DAY:'Tag',KMT:'km',LTR:'l'});
/* CII (ZUGFeRD, Factur-X, XRechnung) und UBL (XRechnung). → roh wie vom Modell, mit quelle 'xml', oder null, wenn es keine Rechnung ist */
function ausXml(quelle){
  let doc;try{doc=L.xmlLesen(quelle)}catch{return null}
  const kind=(e,n)=>e?.kinder.find(k=>k.name===n)||null,alle=(e,n)=>(e?.kinder||[]).filter(k=>k.name===n),p=(e,...n)=>n.reduce(kind,e),t=e=>s(e?.text),tag=e=>{const m=/^(\d{4})-?(\d\d)-?(\d\d)/.exec(t(e));return m?m[1]+'-'+m[2]+'-'+m[3]:''};
  // 326 und 875: Abschlag, 876 und 877: Teil- und Schlussrechnung am Bau (UNTDID 1001)
  const art=c=>({326:'abschlag',875:'abschlag',876:'schluss',877:'schluss'})[c]||'unklar',basis={zeitraum:'',kumuliert:true,abzuege:[],zeilen:{},aufmass:false,nr:null};
  const cii=kind(doc,'CrossIndustryInvoice'),ubl=kind(doc,'Invoice');
  if(cii){
    const kopf=kind(cii,'ExchangedDocument'),h=kind(cii,'SupplyChainTradeTransaction'),v=kind(h,'ApplicableHeaderTradeAgreement'),a=kind(h,'ApplicableHeaderTradeSettlement'),su=kind(a,'SpecifiedTradeSettlementHeaderMonetarySummation'),st=kind(a,'ApplicableTradeTax'),f=alle(a,'SpecifiedTradePaymentTerms').map(x=>kind(x,'ApplicableTradePaymentDiscountTerms')).find(Boolean),z=kind(a,'BillingSpecifiedPeriod');
    const vorher=t(kind(su,'TotalPrepaidAmount'));
    return {...basis,firma:t(p(v,'SellerTradeParty','Name')),nummer:t(kind(kopf,'ID')),datum:tag(p(kopf,'IssueDateTime','DateTimeString')),art:art(t(kind(kopf,'TypeCode'))),bauvorhaben:t(p(v,'SpecifiedProcuringProject','Name'))||t(p(h,'ApplicableHeaderTradeDelivery','ShipToTradeParty','Name')),auftrag:t(p(v,'BuyerOrderReferencedDocument','IssuerAssignedID')),
      zeitraum:[tag(p(z,'StartDateTime','DateTimeString')),tag(p(z,'EndDateTime','DateTimeString'))].filter(Boolean).map(deTag).join(' bis '),
      positionen:alle(h,'IncludedSupplyChainTradeLineItem').map(x=>{const m=p(x,'SpecifiedLineTradeDelivery','BilledQuantity'),pr=kind(x,'SpecifiedTradeProduct'),g=p(x,'SpecifiedLineTradeAgreement','NetPriceProductTradePrice');return {oz:t(kind(pr,'SellerAssignedID'))||t(p(x,'AssociatedDocumentLineDocument','LineID')),text:t(kind(pr,'Name')),menge:t(m),einheit:EINHEIT[m?.attrs.unitCode]||s(m?.attrs.unitCode),ep:t(kind(g,'ChargeAmount')),betrag:t(p(x,'SpecifiedLineTradeSettlement','SpecifiedTradeSettlementLineMonetarySummation','LineTotalAmount')),nachtrag:false}}),
      leistung:t(kind(su,'LineTotalAmount')),netto:t(kind(su,'TaxBasisTotalAmount')),ust_prozent:t(kind(st,'RateApplicablePercent')),ust:t(kind(su,'TaxTotalAmount')),brutto:t(kind(su,'GrandTotalAmount')),zahlbetrag:t(kind(su,'DuePayableAmount')),
      abzuege:zahl(vorher)&&zahl(vorher)!=='0'?[{art:'abschlag',text:'bereits gezahlt',nr:null,netto:null,brutto:vorher}]:[],skonto_prozent:t(kind(f,'CalculationPercent')),skonto_tage:Number(t(kind(f,'BasisPeriodMeasure')))||null};
  }
  if(ubl){
    const v=p(ubl,'AccountingSupplierParty','Party'),su=kind(ubl,'LegalMonetaryTotal'),st=kind(ubl,'TaxTotal'),z=kind(ubl,'InvoicePeriod'),vorher=t(kind(su,'PrepaidAmount'));
    return {...basis,firma:t(p(v,'PartyLegalEntity','RegistrationName'))||t(p(v,'PartyName','Name')),nummer:t(kind(ubl,'ID')),datum:tag(kind(ubl,'IssueDate')),art:art(t(kind(ubl,'InvoiceTypeCode'))),bauvorhaben:t(p(ubl,'ProjectReference','ID')),auftrag:t(p(ubl,'OrderReference','ID')),zeitraum:[tag(kind(z,'StartDate')),tag(kind(z,'EndDate'))].filter(Boolean).map(deTag).join(' bis '),
      positionen:alle(ubl,'InvoiceLine').map(x=>{const m=kind(x,'InvoicedQuantity');return {oz:t(p(x,'Item','SellersItemIdentification','ID'))||t(kind(x,'ID')),text:t(p(x,'Item','Name')),menge:t(m),einheit:EINHEIT[m?.attrs.unitCode]||s(m?.attrs.unitCode),ep:t(p(x,'Price','PriceAmount')),betrag:t(kind(x,'LineExtensionAmount')),nachtrag:false}}),
      leistung:t(kind(su,'LineExtensionAmount')),netto:t(kind(su,'TaxExclusiveAmount')),ust_prozent:t(p(st,'TaxSubtotal','TaxCategory','Percent')),ust:t(kind(st,'TaxAmount')),brutto:t(kind(su,'TaxInclusiveAmount')),zahlbetrag:t(kind(su,'PayableAmount')),abzuege:zahl(vorher)&&zahl(vorher)!=='0'?[{art:'abschlag',text:'bereits gezahlt',nr:null,netto:null,brutto:vorher}]:[],skonto_prozent:null,skonto_tage:null};
  }
  return null;
}

/* ---------- Prüfen ---------- */
const nahe=(a,b)=>a!==null&&b!==null&&Math.abs(a-b)<=2,abzuegeNetto=(x,art)=>x.abzuege.filter(a=>a.art===art&&a.netto!==null).reduce((n,a)=>n+a.netto,0);
/* Ein Nachlass, den die Firma auf der Rechnung selbst abzieht, gehört nicht zur Leistung. Manche nennen die Leistung davor, manche danach: Das zeigt der Nettobetrag. → Cent, die
   von der genannten Leistung noch abgehen */
function nachlassVon(x){
  const n=abzuegeNetto(x,'nachlass');if(!n||x.leistung===null)return 0;const f=abzuegeNetto(x,'abschlag');return x.netto!==null&&nahe(x.leistung-f,x.netto)&&!nahe(x.leistung-n-f,x.netto)?0:n;
}
// Was die Firma als Leistung bis heute verlangt, nach ihrem Nachlass
const geleistet=x=>x.leistung===null?null:x.leistung-nachlassVon(x);
const glatt=t=>s(t).toLocaleLowerCase('de').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(),FUELL=new Set('gmbh co kg ag ug mbh ohg gbr ek e k und der die das fuer fur bau firma inh'.split(' '));
const worte=t=>glatt(t).split(' ').filter(w=>w.length>2&&!FUELL.has(w)),gleich=(a,b)=>{const x=worte(a),y=new Set(worte(b));return !x.length||!y.size?null:x.some(w=>y.has(w)||[...y].some(v=>v.length>4&&w.length>4&&(v.startsWith(w)||w.startsWith(v))))};
const ozSchluessel=oz=>s(oz).split(/[.\s]+/).filter(Boolean).map(t=>/^\d+$/.test(t)?String(Number(t)):t.toUpperCase()).join('.');
/* Die Positionen des Auftrags: aus einem LV mit den Preisen der Firma → [{oz, text, menge, einheit, ep, kg, titel, betrag}] */
const vertragAus=lv=>lv?[...L.allePositionen(lv)].map(({position:p,oz,bereich:b})=>({oz:s(oz),text:s(p.kurztext),menge:zahl(p.menge)??'',einheit:s(p.einheit),ep:zahl(p.ep)??'',kg:s(p.kg),titel:s(b?.titel),art:s(p.art)||'normal',betrag:mal(p.menge,p.ep)})):[];
/* Welche Position des Auftrags gemeint ist: dieselbe Ordnungszahl (vorn darf eine Losnummer stehen), sonst derselbe Text. */
function zuordnen(positionen,vertrag){
  const v=vertrag.map(p=>({p,k:ozSchluessel(p.oz),w:new Set(worte(p.text))})),nah=(a,b)=>{const x=worte(a);return x.length?x.filter(w=>b.has(w)||[...b].some(q=>q.length>4&&w.length>4&&(q.startsWith(w)||w.startsWith(q)))).length/x.length:0};
  return positionen.map(p=>{
    if(p.summe||p.nachtrag)return null;const k=ozSchluessel(p.oz),l=k?v.filter(x=>x.k===k||k.endsWith('.'+x.k)&&x.k.includes('.')||x.k.endsWith('.'+k)&&k.includes('.')):[];
    if(l.length===1)return l[0].p;const kand=(l.length?l:v).map(x=>[x,nah(p.text,x.w)]).filter(x=>x[1]>=.6).sort((a,b)=>b[1]-a[1]);return kand.length&&(kand.length===1||kand[0][1]>kand[1][1])?kand[0][0].p:null;
  });
}
const nachtragNr=p=>{const m=/^\s*(?:NT?|Nachtrag)[\s.-]*0*(\d{1,3})\b/i.exec(p.oz)||/\bNachtrag(?:\s*Nr\.?)?\s*0*(\d{1,3})\b/i.exec(p.text)||/^\s*N(?:T)?[\s.-]*0*(\d{1,3})\b/i.exec(p.text);return m?Number(m[1]):null};
/* lesung: aus normal(); auftrag: {firma, titel, cent (mit beauftragten Nachträgen)}; projekt: {name, nummer, adresse}; vertrag: aus vertragAus(); nachtraege: [{nr, titel, stand, cent}];
   vor: bis zur letzten Rechnung geprüft, netto; gezahlt: was dafür bezahlt wurde, brutto; andere: Rechnungsnummern derselben Firma; menge(p): was das Office zur Menge dieser
   Auftragsposition weiß → {menge, einheit, wo, position} oder null */
function pruefe({lesung:x,auftrag={},projekt={},vertrag=[],nachtraege=[],vor=0,gezahlt=null,andere=[],menge=()=>null}){
  const out=[],dazu=(key,art,text,mehr={})=>out.push({key,art,text,...mehr});if(!x)return out;
  // Wer und wofür
  const f=gleich(x.firma,auftrag.firma),b=[projekt.name,projekt.nummer,projekt.adresse].map(t=>gleich(x.bauvorhaben,t)),bv=b.includes(true)?true:x.bauvorhaben?false:null;
  if(f===false)dazu('firma','frage','Die Rechnung kommt von «'+x.firma+'», der Auftrag ging an «'+auftrag.firma+'»');
  if(bv===false)dazu('bauvorhaben','frage','Als Bauvorhaben steht «'+x.bauvorhaben+'» auf der Rechnung');
  if(f!==false&&bv!==false)dazu('wer',f||bv?'gut':'hinweis',f&&bv?'Firma, Auftrag und Bauvorhaben passen':bv?'Bauvorhaben passt':f?'Firma passt':'Firma und Bauvorhaben nennt die Rechnung nicht eindeutig');
  if(!x.nummer)dazu('nummer','hinweis','Auf der Rechnung steht keine Rechnungsnummer');else if(andere.some(n=>glatt(n)===glatt(x.nummer)))dazu('nummer','frage','Die Rechnungsnummer '+x.nummer+' gibt es schon',{dazu:'Vielleicht ist es dieselbe Rechnung noch einmal.'});
  // Rechnen
  const einzeln=x.positionen.filter(p=>!p.summe&&p.betrag!==null),fehler=[],summe=einzeln.reduce((n,p)=>n+p.betrag,0);
  x.positionen.forEach((p,i)=>{const soll=mal(p.menge,p.ep);if(!p.summe&&soll!==null&&p.betrag!==null&&Math.abs(soll-p.betrag)>1)fehler.push({position:i,text:(p.text||p.oz)+': '+deZahl(p.menge)+(p.einheit?' '+p.einheit:'')+' × '+deZahl(p.ep)+' € sind '+deCent(soll)+', auf der Rechnung stehen '+deCent(p.betrag),vorschlag:{betrag:soll}})});
  if(einzeln.length&&x.leistung!==null&&Math.abs(summe-x.leistung)>2)fehler.push({text:'Die Positionen ergeben '+deCent(summe)+', die Rechnung nennt '+deCent(x.leistung)});
  if(x.netto!==null&&x.ust!==null&&x.ust_prozent!==null){const soll=Math.round(x.netto*Number(x.ust_prozent)/100);if(Math.abs(soll-x.ust)>1)fehler.push({text:deZahl(x.ust_prozent)+' % Umsatzsteuer aus '+deCent(x.netto)+' sind '+deCent(soll)+', auf der Rechnung stehen '+deCent(x.ust)})}
  if(x.netto!==null&&x.ust!==null&&x.brutto!==null&&Math.abs(x.netto+x.ust-x.brutto)>1)fehler.push({text:'Netto und Umsatzsteuer ergeben '+deCent(x.netto+x.ust)+', die Rechnung nennt '+deCent(x.brutto)});
  // Von der Leistung über die Abzüge zum Nettobetrag. Was vor und was nach der Umsatzsteuer abgezogen ist, ist nicht immer klar: Nur wenn kein Weg hinführt, ist es eine Frage.
  const weg=x.abzuege.filter(a=>a.netto!==null).map(a=>a.netto);
  if(x.leistung!==null&&x.netto!==null&&weg.length&&weg.length<=10&&x.abzuege.length===weg.length&&!Array.from({length:2**weg.length},(_,m)=>weg.reduce((n,c,i)=>m>>i&1?n+c:n,0)).some(c=>nahe(x.leistung-c,x.netto)))fehler.push({text:'Nach den Abzügen bleiben '+deCent(x.leistung-weg.reduce((a,b)=>a+b,0))+', die Rechnung nennt '+deCent(x.netto)+' netto'});
  for(const e of fehler)dazu('rechnen','frage',e.text,e.position===undefined?{}:{position:e.position,vorschlag:e.vorschlag});
  // Was schon abgerechnet war, muss abgezogen sein, netto oder als geleistete Zahlung.
  const frueher=x.abzuege.filter(a=>a.art==='abschlag'),netto=frueher.length&&frueher.every(a=>a.netto!==null)?frueher.reduce((n,a)=>n+a.netto,0):null,brutto=frueher.length&&frueher.every(a=>a.brutto!==null)?frueher.reduce((n,a)=>n+a.brutto,0):null,mitUst=vor+Math.round(vor*Number(x.ust_prozent??19)/100);
  const nah=nahe,passt=nah(netto,vor)||nah(brutto,mitUst)||nah(brutto,gezahlt)||nah(netto,gezahlt)||nah(brutto,vor);let abzug='';
  if(vor&&!frueher.length&&x.kumuliert&&x.netto!==null&&x.leistung!==null&&(nah(x.netto,x.leistung)||nah(x.netto,geleistet(x))))dazu('frueher','frage','Frühere Abschläge sind nicht abgezogen',{neu:true,dazu:'Geprüft sind bisher '+deCent(vor)+' netto.'});
  else if(vor&&frueher.length&&!passt)dazu('frueher','frage','Als früher abgerechnet zieht die Firma '+deCent(netto??brutto)+(netto===null?' brutto':'')+' ab, geprüft sind '+deCent(netto===null?mitUst:vor)+(netto===null?' brutto':''),{dazu:gezahlt!==null&&gezahlt!==mitUst?'Bezahlt sind bisher '+deCent(gezahlt)+'.':''});
  else if(vor&&frueher.length)abzug=', frühere Abschläge abgezogen';else if(!vor&&frueher.length)dazu('frueher','frage','Die Firma zieht frühere Abschläge ab ('+deCent(netto??brutto)+'), im Office steht noch keiner');
  if(!fehler.length&&x.leistung!==null)dazu('summe','gut',einzeln.length||x.brutto!==null?'Richtig gerechnet'+abzug:'Betrag gelesen'+abzug);
  // Nachträge: nur, was beauftragt ist
  const nt=new Map(nachtraege.map(n=>[Number(n.nr),n])),je=new Map();
  x.positionen.forEach((p,i)=>{const nr=nachtragNr(p);if(p.summe||!p.nachtrag&&nr===null)return;const k=nr??'?'+i;if(!je.has(k))je.set(k,{nr,cent:0,i,text:p.text});je.get(k).cent+=p.betrag||0});
  for(const g of je.values()){
    const n=nt.get(g.nr),name='Nachtrag '+(g.nr?'N'+g.nr:'«'+g.text+'»');
    if(!n)dazu('nachtrag','frage',name+' ist im Office nicht bekannt',{position:g.i,dazu:'Abgerechnet sind '+deCent(g.cent)+'.'});
    else if(n.stand!=='beauftragt')dazu('nachtrag','frage',name+' ist '+(n.stand==='abgelehnt'?'abgelehnt':'noch nicht beauftragt'),{position:g.i,dazu:'Abgerechnet sind '+deCent(g.cent)+'.',vorschlag:{betrag:0}});
    else if(n.cent!==null&&n.cent!==undefined&&g.cent>n.cent+2)dazu('nachtrag','frage',name+': '+deCent(g.cent)+' abgerechnet, beauftragt sind '+deCent(n.cent),{position:g.i,vorschlag:{betrag:n.cent}});
    else dazu('nachtrag','gut',name+' ist beauftragt');
  }
  // Mengen und Preise gegen den Auftrag
  const zu=zuordnen(x.positionen,vertrag);let ohne=0;
  x.positionen.forEach((p,i)=>{
    if(p.summe||p.nachtrag||nachtragNr(p)!==null)return;const v=zu[i];if(!v){if(vertrag.length&&p.betrag&&(p.menge!==''||p.ep!==''))ohne++;return}const name=v.text||p.text||p.oz,eh=v.einheit?'\u00a0'+v.einheit:'';
    if(p.ep!==''&&v.ep!==''&&Math.abs(Number(p.ep)-Number(v.ep))>.0049&&v.art!=='pauschal')dazu('preis','frage',name+': '+deZahl(p.ep)+'\u00a0€ je '+(v.einheit||'Einheit')+' abgerechnet, im Auftrag '+deZahl(v.ep)+'\u00a0€',{position:i,vorschlag:p.menge!==''?{ep:v.ep}:null});
    if(p.menge!==''&&v.menge!==''&&Number(v.menge)>0&&Number(p.menge)>Number(v.menge)*1.0001){
      const w=menge(v),mehr=Number(p.menge)/Number(v.menge)-1,saetze=[!x.aufmass?x.quelle==='xml'?'Bitte am Aufmaß prüfen.':'Das Aufmaß fehlt.':'',w?w.wo+' sind es '+deZahl(w.menge)+'\u00a0'+(w.einheit||v.einheit)+'.':'',mehr>.1?'Über zehn Prozent mehr: Für den Teil darüber kann ein neuer Preis verlangt werden (VOB/B § 2 Abs. 3).':''].filter(Boolean);
      dazu('menge','frage',name+': '+deZahl(p.menge)+eh+' abgerechnet, im Auftrag '+deZahl(v.menge)+eh,{position:i,dazu:saetze.join(' '),vorschlag:{menge:w&&Number(w.menge)<Number(p.menge)?String(w.menge):v.menge},...(w?.position?{ziel:w.position}:{})});
    }else if(p.menge===''&&p.betrag!==null&&v.betrag!==null&&p.betrag>v.betrag+2)dazu('menge','frage',name+': '+deCent(p.betrag)+' abgerechnet, im Auftrag '+deCent(v.betrag),{position:i,vorschlag:{betrag:v.betrag}});
  });
  if(ohne)dazu('unbekannt','hinweis',ohne+(ohne===1?' Position findet sich':' Positionen finden sich')+' im Auftrag nicht wieder',{dazu:'Vielleicht unter einer anderen Ordnungszahl, oder ein Nachtrag.'});
  // Ein Nachlass aus dem Auftrag, den die Rechnung nicht abzieht. Er gilt für die Positionen des Auftrags; für Nachträge nur, wenn es so vereinbart ist.
  const nl=auftrag.nachlass,mitNl=x.abzuege.some(a=>a.art==='nachlass')||x.positionen.some(p=>/\bnachla(?:ss|ß)\b/i.test(p.text)),gleichePreise=x.positionen.some((p,i)=>zu[i]&&p.ep!==''&&zu[i].ep!==''&&Number(p.ep)===Number(zu[i].ep))&&!out.some(b=>b.key==='preis');
  if(nl&&!mitNl&&gleichePreise){
    const basis=einzeln.filter(p=>!p.nachtrag&&nachtragNr(p)===null).reduce((n,p)=>n+p.betrag,0),c=nl.prozent?Math.round(basis*Number(nl.prozent)/100):x.art==='schluss'?Number(nl.cent)||0:0;
    if(c>0)dazu('nachlass','frage',(nl.prozent?deZahl(nl.prozent)+' % Nachlass':'Der Nachlass von '+deCent(c))+' aus dem Auftrag fehl'+(nl.prozent?'en':'t'),{dazu:nl.prozent?'Das sind '+deCent(c)+' auf die Leistungen des Auftrags.':'',vorschlag:{nachlass:c,text:'Nachlass laut Auftrag'+(nl.prozent?', '+deZahl(nl.prozent)+' %':'')}});
  }
  if(x.ust_prozent!==null&&auftrag.ust!==undefined&&auftrag.ust!==null&&Number(x.ust_prozent)!==Number(auftrag.ust))dazu('ust','frage','Die Rechnung hat '+deZahl(x.ust_prozent)+' % Umsatzsteuer, im Auftrag stehen '+deZahl(auftrag.ust)+' %',{dazu:Number(x.ust_prozent)===0?'Schuldet die Bauherrschaft die Steuer selbst (§ 13b UStG), bitte im Auftrag 0 % eintragen.':'Gilt der Satz der Rechnung, bitte im Auftrag ändern.'});
  if(x.skonto_prozent!==null&&x.skonto_tage&&auftrag.skonto===0)dazu('skonto','hinweis','Die Firma bietet '+deZahl(x.skonto_prozent)+' % Skonto binnen '+x.skonto_tage+' Tagen',{dazu:'Im Auftrag eingetragen, rechnet das Office damit.'});
  const bis=geleistet(x),bisher=x.kumuliert?bis:bis===null?null:vor+bis;
  if(auftrag.cent!==null&&auftrag.cent!==undefined&&bisher!==null&&bisher>Number(auftrag.cent)+2)dazu('auftrag','frage','Bis heute '+deCent(bisher)+' abgerechnet, beauftragt sind '+deCent(Number(auftrag.cent)));
  const un=[...x.unbelegt.map(k=>({leistung:'Leistung bis heute',netto:'Nettobetrag',ust:'Umsatzsteuer',brutto:'Bruttobetrag',zahlbetrag:'Zahlbetrag',datum:'Datum'})[k]||k),...(x.positionen.some(p=>p.unbelegt)?[x.positionen.filter(p=>p.unbelegt).length+' Positionen']:[])];
  if(un.length)dazu('unbelegt','hinweis','Bitte in der Datei nachsehen: '+un.join(', '),{dazu:'Diese Zahlen ließen sich dort nicht wiederfinden.'});
  return out;
}
/* Die Leistung bis heute, wie die Firma sie abrechnet, netto in Cent. Nennt die Rechnung nur die neue Leistung, kommt dazu, was schon abgerechnet war. */
const bisHeute=(x,vor=0,neu=!x?.kumuliert)=>!x||x.leistung===null?null:neu?vor+geleistet(x):geleistet(x);
/* Was die Korrekturen des Büros ausmachen. korrektur: {positionen: {[i]: {menge, ep, betrag}}, abzuege: [{text, cent} oder {text, prozent}]}; Prozent gilt für die Leistung bis
   heute nach den Korrekturen der Positionen. basis: diese Leistung laut Rechnung, in Cent. → {cent, je: Map(i → Cent), abzuege: [{text, cent}] (positiv: geht ab)} */
function korrekturen(x,korrektur={},basis=0){
  const je=new Map();for(const [i,k] of Object.entries(korrektur?.positionen||{})){const p=x?.positionen[Number(i)];if(!p||p.betrag===null||!k)continue;const neu=Number.isSafeInteger(k.betrag)?k.betrag:mal(k.menge??p.menge,k.ep??p.ep);if(neu!==null)je.set(Number(i),neu-p.betrag)}
  const p=[...je.values()].reduce((a,b)=>a+b,0),abzuege=(Array.isArray(korrektur?.abzuege)?korrektur.abzuege:[]).map(a=>({text:s(a.text),prozent:a.prozent??null,cent:a.prozent?Math.round((Number(basis)+p)*Number(a.prozent)/100):Number(a.cent)||0}));
  return {cent:p-abzuege.reduce((n,a)=>n+a.cent,0),je,abzuege};
}

/* Was bis heute je Kostengruppe geleistet ist, aus den Positionen des Auftrags, die sich in der Rechnung wiederfinden. Findet sich weniger als vier Fünftel wieder, sagt es
   nichts. → {'331': Cent} oder null */
function jeKostengruppe(x,korrektur,vertrag){
  if(!x?.positionen.length||!vertrag.length)return null;const je=korrekturen(x,korrektur).je,zu=zuordnen(x.positionen,vertrag),out={};let da=0,alles=0;
  x.positionen.forEach((p,i)=>{if(p.summe||p.betrag===null)return;const c=p.betrag+(je.get(i)||0);alles+=c;if(!zu[i]?.kg)return;da+=c;out[zu[i].kg]=(out[zu[i].kg]||0)+c});return alles>0&&da/alles>=.8?out:null;
}

/* ---------- Auf dem Blatt ---------- */
/* Wo die gelesenen Werte stehen: l aus zeilen(), befunde aus pruefe(). → [{s, x, y, b, h, art: 'gelesen'|'frage', key, position}] in Punkten */
function marken(x,l,befunde=[]){
  const nach=new Map(l.map(z=>[z.s+'-'+z.z,z])),out=[],da=new Set(),frage=new Set(befunde.filter(b=>b.art==='frage'&&b.position!==undefined).map(b=>b.position));
  // Ein Textstück ist oft ein ganzer Satz: Gezeigt wird darin nur die Stelle, nach dem Anteil der Zeichen.
  const teil=(t,suche)=>{const g=s(t.s),m=suche.zahl!==undefined?[...g.matchAll(DEUTSCH)].find(m=>zahlenIn(m[0]).has(suche.zahl)):{index:g.indexOf(suche.text),0:suche.text};if(!m||m.index<0||!m[0])return null;const je=(t.w||0)/g.length;return {x:t.x+je*m.index,w:je*m[0].length}};
  const kasten=(ort,suche,mehr)=>{
    const z=ort&&nach.get(ort.join('-'));if(!z)return;let l=null;if(suche)for(const t of z.teile){const q=teil(t,suche);if(q)l=[q]}l??=z.teile;
    const a=Math.min(...l.map(t=>t.x)),e=Math.max(...l.map(t=>t.x+(t.w||0))),k=ort.join('-')+':'+Math.round(a);if(da.has(k))return;da.add(k);out.push({s:ort[0],x:a,y:z.y,b:e-a,h:z.h,art:'gelesen',...mehr});
  };
  x.positionen.forEach((p,i)=>{if(frage.has(i)&&p.zeile)kasten(p.zeile,null,{art:'frage',position:i})});
  for(const k of ['leistung','netto','brutto','zahlbetrag'])if(x[k]!==null&&x.orte[k])kasten(x.orte[k],{zahl:zahl((x[k]/100).toFixed(2))},{key:k});
  if(x.orte.nummer)kasten(x.orte.nummer,{text:x.nummer},{key:'nummer'});if(x.datum&&x.orte.datum)kasten(x.orte.datum,{text:deTag(x.datum)},{key:'datum'});if(x.zeitraum&&x.orte.zeitraum)kasten(x.orte.zeitraum,{text:x.zeitraum},{key:'zeitraum'});
  return out;
}
return Object.freeze({zeilen,schwaerze,fuerKI,zahlenIn,normal,ausXml,vertragAus,zuordnen,pruefe,nachlassVon,bisHeute,korrekturen,jeKostengruppe,marken,mal,cent,deCent,deZahl,ozSchluessel});
});
