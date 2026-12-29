/* TBA Office · Entscheidungen mit Kosten (24.12.2026, Claude; Issue #132): Was der Auftraggeber entschieden hat und Geld kostet, gehört in die
   Kostenberechnung. Hier steht, was davon noch fehlt: aus der Entscheidungsliste des Projekts und dem Stand der Kostenberechnung. Von selbst ändert
   sich nichts; wer die Kostenberechnung führt, rechnet ein, sagt «schon drin» oder «ohne Folgen», und das bleibt mit Name und Tag im Stand
   (entscheidungen: {[Zeile]: {wie,spur,position,am,von}}). Ändert sich die gewählte Variante oder ihre Zahl danach, ist die Entscheidung wieder offen.
   Dieselbe Datei liegt beim Projekt-Check (supabase/functions/office-projekt-check); ein Test hält beide gleich. Rein, ohne DOM und ohne Netz;
   gerechnet wird mit kosten-rechnen.js (R). window.TBA_KOSTEN_ENTSCHEIDUNGEN, in Node module.exports. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_ENTSCHEIDUNGEN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const s=x=>String(x??'').trim(),kurz=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
const WIE=Object.freeze({uebernommen:'Eingerechnet',enthalten:'Schon drin',ohne:'Ohne Folgen für die Kosten'});
const deDatum=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s(iso));return m?m[3]+'.'+m[2]+'.'+m[1]:''};
const nummer=n=>'E-'+String(n??'').padStart(2,'0');
// Die gewählte Variante: «B: Faserzement …» (wie in projektdokumente-zahlen.js)
function gewaehlt(d){const id=/^\s*([A-H])\s*[:·.)]/.exec(s(d?.entscheidung))?.[1]||'';return id?(Array.isArray(d?.optionen)?d.optionen:[]).find(o=>o&&s(o.id)===id)||null:null}
/* «1.234,56 €/m²», «480 m²», «2.000 €» → {wert:'1234.56', einheit}; «2.000» ist zweitausend, wie im Dokument an den Auftraggeber. */
function zahl(text,R){
  const m=/(-?\d[\d.\s]*(?:,\d+)?)\s*(?:€|EUR)?\s*(?:\/\s*)?(m²|m³|m2|m3|m|St|kg|t|psch|h)?(?![A-Za-zäöü])/.exec(s(text));if(!m)return null;
  let roh=m[1].replace(/\s/g,'').replace(/\.$/,'');if(/^-?\d{1,3}(\.\d{3})+$/.test(roh))roh=roh.replace(/\./g,'');const wert=R.dezimal(roh);
  return wert===null||wert===undefined?null:{wert,einheit:({m2:'m²',m3:'m³'})[m[2]]||m[2]||''};
}
const inCent=(wert,R)=>R.teile(R.mikro(wert),10000n);
// Was eine Variante kostet: der Betrag, sonst Kennwert mal Menge. → {cent, kennwert, menge} oder null
function kosten(o,R){
  const b=zahl(o?.betrag,R),k=zahl(o?.kennwert,R),m=zahl(o?.menge,R);
  if(b)return {cent:inCent(b.wert,R),kennwert:null,menge:null};
  if(k&&m)return {cent:R.teile(R.mikro(k.wert)*R.mikro(m.wert),10000n*1000000n),kennwert:k,menge:m};
  return null;
}
const HAT_EURO=/\d[\d.,]*\s*(€|EUR\b|Euro\b)/i;
const spurVon=o=>[s(o.id),s(o.kennwert),s(o.menge),s(o.betrag),s(o.kosten)].join('|').slice(0,400);
/* zeilen: [{id,nr,daten}] der Entscheidungsliste; stand: state der Kostenberechnung; id: ihre Kennung.
   → [{id,nr,thema,frage,am,wer,variante,text,cent|null,kennwert,menge,satz (wenn nur Text da ist),mehr:{cent,gegen}|null,spur,wie:''|'uebernommen'|'enthalten'|'ohne',geaendert,position,marke}] */
function faelle({zeilen=[],stand={},id='',R}={}){
  const liste=Array.isArray(stand?.positionen)?stand.positionen:[],pos=new Map(liste.map(p=>[s(p?.id),p])),marken=stand?.entscheidungen&&typeof stand.entscheidungen==='object'?stand.entscheidungen:{},out=[];
  for(const z of zeilen){
    const d=z?.daten||{};if(s(d.status)!=='entschieden')continue;const o=gewaehlt(d);if(!o)continue;
    const k=kosten(o,R),text=s(o.kosten);if(!k&&!HAT_EURO.test(text))continue;
    // Gegenüber der Empfehlung, sonst gegenüber der günstigsten Variante
    const andere=(d.optionen||[]).filter(x=>x&&s(x.id)!==s(o.id)).map(x=>({id:s(x.id),k:kosten(x,R)})).filter(x=>x.k),basis=andere.find(x=>x.id===s(d.empfehlung))||(s(d.empfehlung)===s(o.id)?null:[...andere].sort((a,b)=>a.k.cent<b.k.cent?-1:1)[0]);
    const nr=nummer(z.nr),spur=spurVon(o),m=marken[z.id],
      // Eine übernommene Position, die es nicht mehr gibt, rechnet auch nichts mehr ein.
      weg=m?.wie==='uebernommen'&&!!s(m.position)&&!pos.has(s(m.position)),gilt=m&&WIE[m.wie]&&s(m.spur)===spur&&!weg;let wie=gilt?m.wie:'',position=gilt?s(m.position):'';
    // Ohne eigene Angabe: Hat die Mappe den Kennwert schon hineingeschrieben, oder stammt er unverändert aus dieser Kostenberechnung?
    if(!wie){const p=liste.find(p=>s(p?.kennwert?.fundstelle).startsWith('Entscheidungsliste '+nr+', Variante '+s(o.id)));const u=d.kobe_uebernahme;if(p||u&&s(u.variante)===s(o.id)&&s(u.kennwert)===s(o.kennwert)){wie='uebernommen';position=s(p?.id||u?.position)}}
    if(!wie){const [ki,pi]=R.bezug(o.kobe_ref),p=ki&&ki===s(id)&&pos.has(pi)?R.ganzes(stand,pi)||pos.get(pi):null,kw=zahl(o.kennwert,R);if(p&&kw){let r=null;try{r=R.position(p,stand)}catch{}const da=r?.kennwertCent;if(da!==null&&da!==undefined&&BigInt(da)-inCent(kw.wert,R)<=1n&&inCent(kw.wert,R)-BigInt(da)<=1n){wie='enthalten';position=pi}}}
    out.push({id:s(z.id),nr,thema:s(d.thema)||kurz(s(d.frage),80),frage:s(d.frage),am:s(d.entschieden_am),wer:s(d.entscheider),variante:s(o.id),text:s(o.produkt)||s(o.text),cent:k?.cent??null,kennwert:k?.kennwert||zahl(o.kennwert,R),menge:k?.menge||zahl(o.menge,R),
      satz:k?'':kurz(text,200),mehr:k&&basis?{cent:k.cent-basis.k.cent,gegen:basis.id,empfohlen:basis.id===s(d.empfehlung)}:null,spur,wie,geaendert:!!(m&&!gilt&&!weg),weg,position,marke:gilt?m:null,ref:s(o.kobe_ref),quelle:s(o.kennwert_quelle),bezug:s(d.kostenbezug)});
  }
  return out.sort((a,b)=>Number(!!a.wie)-Number(!!b.wie)||a.nr.localeCompare(b.nr,'de',{numeric:true}));
}
const offene=l=>l.filter(x=>!x.wie);
// Woher die Zahl kommt; dieselbe Schreibweise wie beim Übernehmen aus der Mustermappe
const fundstelle=f=>kurz('Entscheidungsliste '+f.nr+', Variante '+f.variante+(deDatum(f.am)?' (entschieden am '+deDatum(f.am)+(f.wer?', '+f.wer:'')+')':'')+': '+f.text+(f.quelle?' · '+f.quelle:''),240);
/* Die Kostengruppe, die in der Entscheidung schon steht («KG 335»), wenn der Katalog sie kennt */
function kostengruppe(f,katalog=[]){const kennt=new Set(katalog.map(k=>s(k?.kg)));for(const t of [f.bezug,f.quelle,f.text,f.thema]){const m=/\bKG\s*(\d{3})\b/.exec(s(t));if(m&&(!kennt.size||kennt.has(m[1])))return m[1]}return ''}
// Woher der Preis der Variante stammt, in den Arten der Kostenberechnung (wie kennwertArt in projektdokumente-zahlen.js)
const herkunft=f=>/^(Datenpool:|Kostenberechnung)/.test(f.quelle)||/Abrechnung|Ansatz Kostenberechnung/.test(f.quelle)?'eigen':/Listenpreis/.test(f.quelle)?'internet':/Angebot/.test(f.quelle)?'angebot':'annahme';
const inEuro=c=>c===null||c===undefined?null:(c<0n?'-':'')+((c<0n?-c:c)/100n)+'.'+String((c<0n?-c:c)%100n).padStart(2,'0');
const kennwertVon=(f,art,kostenstand,wert)=>({art,...(wert!==undefined?{wert}:{}),fundstelle:fundstelle(f),...(s(kostenstand)?{kostenstand:s(kostenstand)}:{})});
/* Eine neue Position aus der Entscheidung: Menge mal Kennwert, wenn beides da ist, sonst ihr Betrag. art: Herkunft (R.ARTEN) */
function alsPosition(f,{id,kg,art='',kostenstand='',R}){
  const a=art||herkunft(f),p={id,kg:s(kg),titel:kurz(f.text||f.thema,160),gewerk:'',ort:'',element:'',bauteiltyp:'',notiz:kurz(f.thema+(f.frage&&f.frage!==f.thema?': '+f.frage:''),400)};
  if(f.kennwert&&f.menge)return {...p,modus:'menge',menge:f.menge.wert,einheit:R.EINHEITEN.includes(f.menge.einheit||f.kennwert.einheit)?f.menge.einheit||f.kennwert.einheit:'psch',mengenquelle:{art:'manuell',text:kurz('Entscheidungsliste '+f.nr,120)},kennwert:kennwertVon(f,a,kostenstand,f.kennwert.wert)};
  return {...p,modus:'betrag',betrag:inEuro(f.cent),kennwert:kennwertVon(f,a,kostenstand)};
}
/* Dieselbe Zahl in eine vorhandene Position: Rechnet sie nach Menge, wechselt ihr Kennwert, ihre Menge bleibt; ist sie ein Betrag, wechselt der.
   vorher: was dort stand, als Satz für die Notiz. → {p} die neue Fassung oder {grund}, warum es hier nicht geht */
function inPosition(p0,f,{art='',kostenstand='',vorher='',R}){
  const a=art||herkunft(f),notiz=kurz([s(vorher),s(p0?.notiz)].filter(Boolean).join(' '),1000);
  // Der alte Rechenweg ergab den alten Preis; die Mengenermittlung bleibt.
  if(p0?.rechenweg){const {betrag:_,'kennwert.wert':__,...rest}=p0.rechenweg,{rechenweg:___,...ohne}=p0;p0=Object.keys(rest).length?{...ohne,rechenweg:rest}:ohne}
  if(!p0)return {grund:'Diese Position gibt es nicht mehr.'};if(p0.status==='entfaellt')return {grund:'Diese Position entfällt in der Kostenberechnung.'};
  if(p0.modus==='betrag')return f.cent===null?{grund:'Die Entscheidung nennt keinen Betrag.'}:{p:{...p0,betrag:inEuro(f.cent),kennwert:kennwertVon(f,a,kostenstand),notiz}};
  if(!f.kennwert)return {grund:f.cent===null?'Die Entscheidung nennt keine Zahl.':'Diese Position rechnet nach Menge, die Entscheidung nennt nur einen Betrag. Als neue Position geht es.'};
  if(f.kennwert.einheit&&s(p0.einheit)&&f.kennwert.einheit!==s(p0.einheit))return {grund:'Die Einheit passt nicht: '+f.kennwert.einheit+' in der Entscheidung, '+s(p0.einheit)+' in der Position.'};
  return {p:{...p0,kennwert:kennwertVon(f,a,kostenstand,f.kennwert.wert),notiz}};
}
return Object.freeze({WIE,nummer,gewaehlt,zahl,kosten,faelle,offene,fundstelle,kostengruppe,herkunft,alsPosition,inPosition,deDatum});
});
