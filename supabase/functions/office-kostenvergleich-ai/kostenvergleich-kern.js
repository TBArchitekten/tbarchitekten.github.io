/* TBA Office · Kostenvergleich (30.11.2026, Claude; Auftrag Gari: die Tabelle «Kostenvergleich» des Büros als Werkzeug,
   «de forma también live y que lo pueda editar y con asistente»; Entwurf am 30.11. freigegeben).
   Vorlage ist die Tabelle des Büros: je Teilleistung die Beträge der Bieter mit einer Notiz zum Umfang, daneben die
   Kostenberechnung, darunter die Summe der vergleichbaren Leistungen und die Summe aller Richtpreisangebote.
   Dazu kommt, was die Tabelle von Hand nicht kann:
   - die Kostenberechnung live: jede Zeile ist mit Positionen oder Kostengruppen der Kostenberechnung des Projekts
     verknüpft und rechnet mit ihrem aktuellen Stand (kosten-rechnen.js), statt einer Abschrift;
   - netto und brutto: jeder Bieter sagt, ob seine Beträge die Umsatzsteuer enthalten; die eingegebene Seite bleibt genau,
     die andere wird gerechnet; Nachlass und Skonto je Bieter;
   - ein Stand je Zelle: angeboten, teilweise, nachfragen, nicht angeboten, nicht vergleichbar. «Nicht angeboten» ist nie
     0 €; fehlt einer vergleichbaren Zeile ein Betrag, ist die Summe dieses Bieters unvollständig und sagt es;
   - Abweichungen zum günstigsten Bieter und zur Kostenberechnung in € und %, auffällige Werte markiert, nie entfernt;
   - «In die Kostenberechnung übernehmen»: der gewählte Betrag wird eine Position mit Herkunft «Angebot» (Firma, Datum),
     die bisher verknüpften Positionen bleiben stehen, aber außerhalb der Summe (rückgängig über die Stände). Gehört die
     Teilleistung zu mehreren Kostengruppen, wird er aufgeteilt wie die Kosten, die er ersetzt (29.12.2026);
   - der Preisspiegel als Excel.
   Rein und ohne DOM, in Node geprüft (tests/office-kostenvergleich.test.mjs). Geld in Cent (BigInt) mit den Rundungen
   des Rechenkerns der Kostenberechnung (R = kosten-rechnen.js). */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTENVERGLEICH=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';

const SCHEMA='tba.office.kostenvergleich.v1';
// Stand einer Zelle; leer heißt angeboten (mit Betrag) oder noch offen (ohne Betrag).
const STATUS=Object.freeze({'':'angeboten',teilweise:'teilweise',nachfragen:'nachfragen',nicht_angeboten:'nicht angeboten',nicht_vergleichbar:'nicht vergleichbar'});
const GRUPPEN=Object.freeze({vergleichbar:'Vergleichbare Leistungen',weitere:'Weitere Leistungen'});
const ARTEN=Object.freeze({angebot:'Angebot',richtpreis:'Richtpreisangebot'});
const GRENZE=Object.freeze({bieter:8,zeilen:200,titel:160,name:120,umfang:600,notiz:2000,vergabe:8000,verknuepft:60});
const MIKRO=1000000n;
const ID=/^[A-Za-z0-9_-]{1,40}$/;
const KG=/^[1-8]\d\d$/;
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const s=(t,n)=>String(t??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,n);
// Ein echter Kalendertag (kein 30. Februar).
const datumGueltig=x=>{if(!ISO.test(String(x||'')))return false;const d=new Date(x+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===x};

// ---------- Stand ----------
function leer({titel='',heute=''}={}){
  return {schema:SCHEMA,titel:s(titel,GRENZE.titel),stand:datumGueltig(heute)?heute:'',ustProzent:'19',kostenberechnung:'',
    bieter:[],zeilen:[],vergabe:{bieter:'',text:''}};
}
// Was gespeichert ist, defensiv gelesen: unbekannte Felder fallen weg, Längen sind begrenzt, Ids eindeutig.
function normalisiere(x){
  const st=x&&typeof x==='object'?x:{};
  const out=leer({titel:st.titel,heute:st.stand});
  out.ustProzent=/^\d{1,2}(\.\d{1,2})?$/.test(String(st.ustProzent??''))?String(st.ustProzent):'19';
  out.kostenberechnung=/^[0-9a-f-]{36}$/i.test(String(st.kostenberechnung||''))?String(st.kostenberechnung):'';
  const ids=new Set();
  for(const b of Array.isArray(st.bieter)?st.bieter:[]){
    if(!b||!ID.test(String(b.id||''))||ids.has(b.id)||out.bieter.length>=GRENZE.bieter)continue;
    ids.add(b.id);
    // produkt: Fabrikat oder Produkt des Angebots, wenn der Bieter es nicht selbst herstellt (Gari, 30.11.2026).
    out.bieter.push({id:b.id,name:s(b.name,GRENZE.name),produkt:s(b.produkt,GRENZE.name),angebot:datumGueltig(b.angebot)?b.angebot:'',art:ARTEN[b.art]?b.art:'angebot',
      brutto:b.brutto!==false,nachlass:prozentText(b.nachlass),skonto:prozentText(b.skonto),notiz:s(b.notiz,GRENZE.notiz)});
  }
  const zids=new Set();
  for(const z of Array.isArray(st.zeilen)?st.zeilen:[]){
    if(!z||!ID.test(String(z.id||''))||zids.has(z.id)||out.zeilen.length>=GRENZE.zeilen)continue;
    zids.add(z.id);
    const werte={};
    for(const [bid,w] of Object.entries(z.werte&&typeof z.werte==='object'?z.werte:{})){
      if(!ids.has(bid)||!w||typeof w!=='object')continue;
      const betrag=betragText(w.betrag);
      werte[bid]={betrag,umfang:s(w.umfang,GRENZE.umfang),status:STATUS[w.status]!==undefined?String(w.status||''):''};
    }
    const k=z.kobe&&typeof z.kobe==='object'?z.kobe:{};
    const positionen=[...new Set((Array.isArray(k.positionen)?k.positionen:[]).map(String).filter(p=>p.length<=80))].slice(0,GRENZE.verknuepft);
    const kgs=[...new Set((Array.isArray(k.kgs)?k.kgs:[]).map(String).filter(g=>KG.test(g)))].slice(0,GRENZE.verknuepft);
    const u=z.uebernommen&&typeof z.uebernommen==='object'&&ids.has(z.uebernommen.bieter)?{bieter:z.uebernommen.bieter,
      am:datumGueltig(z.uebernommen.am)?z.uebernommen.am:'',position:s(z.uebernommen.position,80),betrag:betragText(z.uebernommen.betrag)}:null;
    out.zeilen.push({id:z.id,titel:s(z.titel,GRENZE.titel),gruppe:GRUPPEN[z.gruppe]?z.gruppe:'vergleichbar',notiz:s(z.notiz,GRENZE.notiz),
      kobe:{positionen,kgs,betrag:betragText(k.betrag),notiz:s(k.notiz,GRENZE.umfang)},werte,...(u?{uebernommen:u}:{})});
  }
  const v=st.vergabe&&typeof st.vergabe==='object'?st.vergabe:{};
  out.vergabe={bieter:ids.has(v.bieter)?v.bieter:'',text:s(v.text,GRENZE.vergabe)};
  return out;
}
// Beträge als kanonischer Text mit Punkt («12345.67»), sonst leer; negativ ist kein Angebot.
function betragText(x){
  const t=String(x??'').trim();
  if(!/^\d{1,12}(\.\d{1,4})?$/.test(t))return '';
  return t.replace(/^0+(?=\d)/,'');
}
function prozentText(x){
  const t=String(x??'').trim();
  if(!/^\d{1,2}(\.\d{1,3})?$/.test(t))return '';
  return Number(t)>0?t:'';
}
// Eingabe im Feld, deutsch gelesen («1.250,50» oder «1250,5»): kanonischer Text, '' für leer, null für ungültig.
function eingabe(text,R){
  const d=R.eingabe(text);
  if(d===null)return '';
  if(d===undefined||String(d).startsWith('-'))return null;
  const t=betragText(d);
  return t||(d==='0'?'0':null);
}

// ---------- Geld ----------
const centAus=(text,R)=>{const d=betragText(text);return d?R.centAusMikro(R.mikro(d)):null};
// Netto aus brutto und umgekehrt, kaufmännisch gerundet wie im Rechenkern.
function ustMikro(st,R){return R.mikro(R.dezimal(st?.ustProzent)??'19')}
const nettoAusBrutto=(cent,ust,R)=>R.teile(cent*100n*MIKRO,100n*MIKRO+ust);
const bruttoAusNetto=(cent,ust,R)=>cent+R.teile(cent*ust,100n*MIKRO);
const anteil=(cent,prozent,R)=>{const p=R.mikro(R.dezimal(prozent)??'0');return p>0n?R.teile(cent*p,100n*MIKRO):0n};
// Ein Wert in beiden Sichten: die eingegebene Seite genau, die andere gerechnet.
function beide(cent,brutto,ust,R){
  if(cent===null)return null;
  return brutto?{netto:nettoAusBrutto(cent,ust,R),brutto:cent}:{netto:cent,brutto:bruttoAusNetto(cent,ust,R)};
}
const plus=(a,b)=>({netto:a.netto+b.netto,brutto:a.brutto+b.brutto});
const NULL=()=>({netto:0n,brutto:0n});
function median(liste){
  const x=[...liste].sort((a,b)=>(a<b?-1:a>b?1:0));if(!x.length)return null;
  const m=Math.floor(x.length/2);return x.length%2?x[m]:(x[m-1]+x[m])/2n;
}
function prozentVon(diff,basis){if(basis===null||basis===undefined||basis<=0n)return null;return Number(diff*1000000n/basis)/10000}

// ---------- Kostenberechnung live ----------
// Werte der Kostenberechnung je Zeile: verknüpfte Kostengruppen (ihre Summe) und Positionen (ihr Betrag), ohne doppelt
// zu zählen, was unter einer verknüpften Kostengruppe liegt (Positionen und Unter-Kostengruppen). Positionen außerhalb der Summe («entfällt») zählen nicht.
// Trägt nichts Verknüpftes einen Betrag (alles entfällt dort, oder es fehlt noch ein Ansatz), hat die Zeile keinen Wert
// der Kostenberechnung (nicht 0 €): sie fehlt dann in deren Summe, und das steht da (entfaellt sagt, warum).
function kobeIndex(kobe,R){
  if(!kobe)return null;
  let calc;try{calc=R.berechne(kobe)}catch{return null}
  return {kobe,calc,positionen:new Map(calc.positionen.map(r=>[r.id,r])),titel:new Map((kobe.positionen||[]).map(p=>[p.id,p]))};
}
// Eine Position, die in der Kostenberechnung auf mehrere Kostengruppen aufgeteilt ist: Ist nur ihr erster Teil verknüpft, zählt das Ganze (die
// Verknüpfung ist älter als die Aufteilung, und der erste Teil hat ihre Kennung behalten). → die Kennungen, für die eine Verknüpfung steht
function gemeint(kobe,k,id,R){
  const a=R.aufteilungVon(kobe,id);if(!a||R.ersterTeil(kobe,a)?.id!==id)return [id];
  const teile=a.teile.map(t=>t.position);return teile.some(x=>x!==id&&(k?.positionen||[]).includes(x))?[id]:teile;
}
function kobeWert(zeile,idx,R){
  const k=zeile.kobe||{};
  const verknuepft=(k.positionen||[]).length+(k.kgs||[]).length>0;
  if(!verknuepft){
    const c=centAus(k.betrag,R);
    return c===null?{cent:null,quelle:null,fehlt:[]}:{cent:c,quelle:'manuell',fehlt:[]};
  }
  if(!idx)return {cent:null,quelle:'verknuepft',fehlt:[],ohneKobe:true};
  let cent=0n,gezaehlt=0,entfaellt=0;const fehlt=[];
  for(const kg of k.kgs||[]){
    // Eine Kostengruppe unter einer ebenfalls verknüpften (331 unter 330) steckt schon in deren Summe.
    if((k.kgs||[]).some(o=>R.liegtUnter(kg,o)))continue;
    const n=idx.calc.knoten.get(kg);
    if(!n){fehlt.push('KG '+kg);continue}
    if(n.status==='entfaellt'){entfaellt++;continue}
    if(n.bekanntCent>0n){cent+=n.bekanntCent;gezaehlt++}
  }
  for(const id of (k.positionen||[]).flatMap(id=>gemeint(idx.kobe,k,id,R))){
    const r=idx.positionen.get(id);
    if(!r){fehlt.push(id);continue}
    if((k.kgs||[]).some(kg=>kg===r.kg||R.liegtUnter(r.kg,kg)))continue;
    if(r.ausgeschlossen||r.status==='entfaellt'){entfaellt++;continue}
    if(r.betragCent===null)continue;
    cent+=r.betragCent;gezaehlt++;
  }
  if(!gezaehlt)return {cent:null,quelle:'verknuepft',fehlt,entfaellt:entfaellt>0};
  return {cent,quelle:'verknuepft',fehlt};
}

// ---------- Rechnen ----------
// Ergebnis je Zeile und Bieter, Summen je Bieter (vergleichbar, weitere, gesamt, Nachlass, Wertung, Skonto), Rang und
// Abweichungen; immer in beiden Sichten (netto, brutto). kobe: Stand der Kostenberechnung oder null.
function rechne(stand,{R,kobe=null}={}){
  const st=normalisiere(stand),ust=ustMikro(st,R),idx=kobeIndex(kobe,R);
  const bieterIds=st.bieter.map(b=>b.id);
  const summen=new Map(st.bieter.map(b=>[b.id,{vergleichbar:NULL(),weitere:NULL(),fehltVergleichbar:0,fragen:0,angeboten:0}]));
  const kobeSumme={vergleichbar:NULL(),weitere:NULL(),fehltVergleichbar:0,fehlt:[]};
  const zeilen=st.zeilen.map(z=>{
    const werte={};
    for(const b of st.bieter){
      const w=z.werte[b.id]||{betrag:'',umfang:'',status:''};
      const cent=centAus(w.betrag,R);
      const ausgeschlossen=w.status==='nicht_angeboten'||w.status==='nicht_vergleichbar';
      const wert=ausgeschlossen?null:beide(cent,b.brutto,ust,R);
      werte[b.id]={status:w.status,umfang:w.umfang,eingegeben:cent,wert,offen:!ausgeschlossen&&cent===null,
        nutzbar:!!wert};
      const sum=summen.get(b.id);
      if(wert){sum[z.gruppe]=plus(sum[z.gruppe],wert);sum.angeboten++}
      if(z.gruppe==='vergleichbar'&&!wert)sum.fehltVergleichbar++;
      if(w.status==='nachfragen')sum.fragen++;
    }
    const kw=kobeWert(z,idx,R);
    const kobeBeide=kw.cent===null?null:{netto:kw.cent,brutto:bruttoAusNetto(kw.cent,ust,R)};
    if(kobeBeide)kobeSumme[z.gruppe]=plus(kobeSumme[z.gruppe],kobeBeide);
    else if(z.gruppe==='vergleichbar')kobeSumme.fehltVergleichbar++;
    for(const f of kw.fehlt)kobeSumme.fehlt.push({zeile:z.id,ref:f});
    // Günstigster der Zeile (ab zwei Werten) und auffällige Werte: weniger als die Hälfte oder mehr als das Doppelte
    // des Medians der übrigen Werte der Zeile (andere Bieter und Kostenberechnung). Markiert, nie entfernt.
    // Ein Teilangebot («teilweise», etwa nur Mehrkosten) zählt in der Summe seines Bieters, wird aber nicht mit vollen
    // Angeboten verglichen: es wäre sonst fast immer der günstigste oder auffällig (30.11.2026).
    const nutzbar=bieterIds.filter(id=>werte[id].nutzbar&&werte[id].status!=='teilweise');
    let guenstigster=null;
    if(nutzbar.length>=2){
      const min=nutzbar.reduce((m,id)=>werte[id].wert.netto<m?werte[id].wert.netto:m,werte[nutzbar[0]].wert.netto);
      const mit=nutzbar.filter(id=>werte[id].wert.netto===min);
      guenstigster=mit.length===1?mit[0]:null;
    }
    const auffaellig=[];
    for(const id of nutzbar){
      const andere=[...nutzbar.filter(x=>x!==id).map(x=>werte[x].wert.netto),...(kobeBeide?[kobeBeide.netto]:[])];
      const med=median(andere);if(med===null||med<=0n)continue;
      const v=werte[id].wert.netto;
      if(v*2n<med||v>med*2n)auffaellig.push(id);
    }
    return {id:z.id,gruppe:z.gruppe,werte,kobe:{...kw,wert:kobeBeide},guenstigster,auffaellig};
  });
  // Summen je Bieter: Nachlass auf alles, Wertung = vergleichbare Leistungen nach Nachlass; Skonto nur als Hinweis.
  const bieter={};
  for(const b of st.bieter){
    const x=summen.get(b.id);
    const gesamt=plus(x.vergleichbar,x.weitere);
    const nachlass={netto:anteil(gesamt.netto,b.nachlass,R),brutto:anteil(gesamt.brutto,b.nachlass,R)};
    const nachlassVgl={netto:anteil(x.vergleichbar.netto,b.nachlass,R),brutto:anteil(x.vergleichbar.brutto,b.nachlass,R)};
    const gesamtNach={netto:gesamt.netto-nachlass.netto,brutto:gesamt.brutto-nachlass.brutto};
    const wertung={netto:x.vergleichbar.netto-nachlassVgl.netto,brutto:x.vergleichbar.brutto-nachlassVgl.brutto};
    const skonto={netto:anteil(gesamtNach.netto,b.skonto,R),brutto:anteil(gesamtNach.brutto,b.skonto,R)};
    bieter[b.id]={vergleichbar:x.vergleichbar,weitere:x.weitere,gesamt,nachlass,nachlassVgl,gesamtNach,wertung,skonto,
      vollstaendig:x.fehltVergleichbar===0&&st.zeilen.some(z=>z.gruppe==='vergleichbar'),fehltVergleichbar:x.fehltVergleichbar,
      fragen:x.fragen,angeboten:x.angeboten};
  }
  const kobeGesamt=plus(kobeSumme.vergleichbar,kobeSumme.weitere);
  const kobeErgebnis={vergleichbar:kobeSumme.vergleichbar,weitere:kobeSumme.weitere,gesamt:kobeGesamt,
    vollstaendig:kobeSumme.fehltVergleichbar===0&&st.zeilen.some(z=>z.gruppe==='vergleichbar'),fehltVergleichbar:kobeSumme.fehltVergleichbar,
    fehlt:kobeSumme.fehlt,verbunden:!!idx};
  // Rang nach der Wertung (nur vollständige), Abweichung zum günstigsten und zur Kostenberechnung je Sicht.
  const vollstaendige=st.bieter.filter(b=>bieter[b.id].vollstaendig).map(b=>b.id);
  const rang={},abweichung={};
  for(const sicht of ['netto','brutto']){
    const sortiert=[...vollstaendige].sort((a,b)=>{const x=bieter[a].wertung[sicht],y=bieter[b].wertung[sicht];return x<y?-1:x>y?1:0});
    const min=sortiert.length?bieter[sortiert[0]].wertung[sicht]:null;
    for(const id of bieterIds){
      if(!rang[id])rang[id]={};if(!abweichung[id])abweichung[id]={};
      const w=bieter[id].wertung[sicht];
      rang[id][sicht]=bieter[id].vollstaendig?sortiert.filter(x=>bieter[x].wertung[sicht]<w).length+1:null;
      const zumGuenstigsten=bieter[id].vollstaendig&&min!==null?{cent:w-min,prozent:prozentVon(w-min,min)}:null;
      const k=kobeErgebnis.vergleichbar[sicht];
      const zurKobe=bieter[id].vollstaendig&&k>0n?{cent:w-k,prozent:prozentVon(w-k,k),kobeVollstaendig:kobeErgebnis.vollstaendig}:null;
      abweichung[id][sicht]={zumGuenstigsten,zurKobe};
    }
  }
  return {stand:st,zeilen,bieter,kobe:kobeErgebnis,rang,abweichung,ust};
}

// ---------- Änderungen (rein; die Seite speichert) ----------
function neueId(prefix,vorhanden){let i=vorhanden.length+1,id;do{id=prefix+(i++).toString(36)}while(vorhanden.includes(id));return id}
function bieterHinzu(st,{name='',produkt='',angebot='',art='angebot',brutto=true}={}){
  if(st.bieter.length>=GRENZE.bieter)throw Error('Höchstens '+GRENZE.bieter+' Bieter je Kostenvergleich.');
  const id=neueId('b',st.bieter.map(b=>b.id));
  st.bieter.push({id,name:s(name,GRENZE.name),produkt:s(produkt,GRENZE.name),angebot:datumGueltig(angebot)?angebot:'',art:ARTEN[art]?art:'angebot',brutto:brutto!==false,nachlass:'',skonto:'',notiz:''});
  return id;
}
function zeileHinzu(st,{titel='',gruppe='vergleichbar',nach=null}={}){
  if(st.zeilen.length>=GRENZE.zeilen)throw Error('Höchstens '+GRENZE.zeilen+' Zeilen je Kostenvergleich.');
  const id=neueId('z',st.zeilen.map(z=>z.id));
  const z={id,titel:s(titel,GRENZE.titel),gruppe:GRUPPEN[gruppe]?gruppe:'vergleichbar',notiz:'',kobe:{positionen:[],kgs:[],betrag:'',notiz:''},werte:{}};
  const i=nach?st.zeilen.findIndex(x=>x.id===nach):-1;
  if(i>=0)st.zeilen.splice(i+1,0,z);else st.zeilen.push(z);
  return id;
}
function bieterEntfernen(st,id){
  st.bieter=st.bieter.filter(b=>b.id!==id);
  for(const z of st.zeilen){delete z.werte[id];if(z.uebernommen?.bieter===id)delete z.uebernommen}
  if(st.vergabe.bieter===id)st.vergabe.bieter='';
}
function zeileEntfernen(st,id){st.zeilen=st.zeilen.filter(z=>z.id!==id)}
function zeileVerschieben(st,id,richtung){
  const i=st.zeilen.findIndex(z=>z.id===id),j=i+(richtung<0?-1:1);
  if(i<0||j<0||j>=st.zeilen.length)return false;
  [st.zeilen[i],st.zeilen[j]]=[st.zeilen[j],st.zeilen[i]];return true;
}

// ---------- In die Kostenberechnung übernehmen ----------
// Der Betrag eines Bieters für eine Zeile wird in der Kostenberechnung eine Position mit Herkunft «Angebot»: netto, als
// Betrag (pauschal) in der Kostengruppe der verknüpften Leistung, mit Firma, Datum und Zeile als Fundstelle und dem
// Quartal des Angebots als Kostenstand. Was bisher verknüpft war, bleibt mit seinem Betrag stehen, zählt aber nicht mehr
// («entfällt», mit dem Grund). Rein: liefert den neuen Stand der Kostenberechnung und was die Zeile sich merkt.
function quartalVon(iso){if(!datumGueltig(iso))return '';return iso.slice(0,4)+'-Q'+(Math.floor((Number(iso.slice(5,7))-1)/3)+1)}
const deDatum=iso=>datumGueltig(iso)?iso.slice(8,10)+'.'+iso.slice(5,7)+'.'+iso.slice(0,4):'';
// Was der Betrag ersetzt: die verknüpften Positionen und alles unter den verknüpften Kostengruppen.
function ersetztVon(z,kobe,R){
  const ids=new Set(z.kobe.positionen.flatMap(id=>gemeint(kobe,z.kobe,id,R))),out=new Set();
  for(const p of kobe.positionen)if(p?.id&&(ids.has(p.id)||z.kobe.kgs.some(kg=>String(p.kg)===kg||R.liegtUnter(String(p.kg),kg))))out.add(p.id);
  return out;
}
/* Wie sich diese Kosten bisher verteilen: je verknüpfter Kostengruppe, sonst je Kostengruppe der Positionen. Nur, was zählt und einen Betrag hat.
   → [{kg, prozent}] mit zusammen hundert, oder null, wenn es nur eine Kostengruppe ist */
const TEILE_MAX=24;
function verteilung(z,kobe,R,ersetzt=ersetztVon(z,kobe,R)){
  let calc;try{calc=R.berechne(kobe)}catch{return null}
  const je=new Map(),kgs=[...z.kobe.kgs].sort((a,b)=>R.ebene(a)-R.ebene(b));
  for(const r of calc.positionen){
    if(!ersetzt.has(r.id)||r.ausgeschlossen||r.status==='entfaellt'||r.betragCent===null||r.betragCent<=0n)continue;
    const kg=kgs.find(k=>k===r.kg||R.liegtUnter(r.kg,k))||r.kg;je.set(kg,(je.get(kg)||0n)+r.betragCent);
  }
  if(je.size<2||je.size>TEILE_MAX)return null;
  const summe=[...je.values()].reduce((a,b)=>a+b,0n),l=[...je].sort((a,b)=>a[0].localeCompare(b[0])).map(([kg,c])=>({kg,prozent:Number(R.teile(c*10000n,summe))/100}));
  const groesste=l.reduce((a,b)=>b.prozent>a.prozent?b:a);groesste.prozent=Math.round((100-l.filter(x=>x!==groesste).reduce((a,x)=>a+x.prozent,0))*100)/100;
  return l;
}
function uebernahme(stand,{zeileId,bieterId,kobe,R,neueId:neu,heute}){
  const st=normalisiere(stand);
  const z=st.zeilen.find(x=>x.id===zeileId),b=st.bieter.find(x=>x.id===bieterId);
  if(!z||!b)throw Error('Zeile oder Bieter nicht gefunden.');
  if(!kobe||!Array.isArray(kobe.positionen))throw Error('Keine Kostenberechnung verknüpft.');
  const w=z.werte[b.id]||{};
  if(w.status==='nicht_angeboten'||w.status==='nicht_vergleichbar')throw Error('Dieser Betrag ist nicht angeboten oder nicht vergleichbar.');
  const cent=centAus(w.betrag,R);
  if(cent===null)throw Error('Für diesen Bieter steht in der Zeile kein Betrag.');
  const ust=ustMikro(st,R),netto=b.brutto?nettoAusBrutto(cent,ust,R):cent;
  // Kostengruppe der neuen Position: die erste verknüpfte Kostengruppe, sonst die der ersten verknüpften Position.
  const katalog=new Set((kobe.katalog||[]).map(k=>String(k.kg)));
  const ersetzt=ersetztVon(z,kobe,R),anteile=verteilung(z,kobe,R,ersetzt);
  const erste=kobe.positionen.find(p=>ersetzt.has(p.id));
  const kg=z.kobe.kgs.find(x=>katalog.has(x))||(erste&&katalog.has(String(erste.kg))?String(erste.kg):'');
  if(!kg)throw Error('Erst die Zeile mit der Kostenberechnung verknüpfen (Kostengruppe oder Positionen).');
  const neuerStand=JSON.parse(JSON.stringify(kobe));
  const id=neu();
  const datum=deDatum(b.angebot);
  const fundstelle=(b.name||'Bieter')+(datum?', '+(b.art==='richtpreis'?'Richtpreisangebot':'Angebot')+' vom '+datum:'')+
    ' · Kostenvergleich «'+(st.titel||'ohne Titel')+'», '+(z.titel||'Zeile');
  const grund='Ersetzt durch '+(b.art==='richtpreis'?'Richtpreisangebot':'Angebot')+' '+(b.name||'')+(datum?' vom '+datum:'')+
    ' (Kostenvergleich, '+deDatum(heute)+').';
  for(const p of neuerStand.positionen){
    if(!ersetzt.has(p.id)||p.status==='entfaellt')continue;
    p.status='entfaellt';
    p.notiz=(grund+(p.notiz?' '+String(p.notiz):'')).slice(0,1000);
  }
  const position={id,kg,titel:((b.art==='richtpreis'?'Richtpreis ':'Angebot ')+(b.name||'')+': '+(z.titel||'')).slice(0,200),
    modus:'betrag',betrag:R.textAusMikro(netto*10000n,2),
    kennwert:{art:'angebot',wert:'',fundstelle:fundstelle.slice(0,240),kostenstand:quartalVon(b.angebot)||''},
    notiz:(w.umfang?'Umfang laut Kostenvergleich: '+w.umfang:'').slice(0,1000)};
  // Hinter die letzte ersetzte Position derselben Kostengruppe, sonst ans Ende.
  let pos=-1;neuerStand.positionen.forEach((p,i)=>{if(ersetzt.has(p.id)&&String(p.kg)===kg)pos=i});
  if(pos>=0)neuerStand.positionen.splice(pos+1,0,position);else neuerStand.positionen.push(position);
  // Mehrere Kostengruppen: Der größte Anteil trägt den Rest, damit die Summe auf den Cent stimmt.
  if(anteile){
    const groesste=anteile.reduce((a,b)=>b.prozent>a.prozent?b:a);
    const a=R.setzeAufteilung(neuerStand,id,anteile.map(x=>x===groesste?{kg:x.kg,art:'rest'}:{kg:x.kg,art:'prozent',wert:x.prozent.toFixed(2)}),{neueId:v=>v==='t:'?'t:'+id:neu()});
    if(a)a.grundlage='Anteile wie die Kosten, die das Angebot ersetzt.';
  }
  return {kobe:neuerStand,positionId:id,ersetzt:[...ersetzt],nettoCent:netto,kg,anteile,
    zeile:{uebernommen:{bieter:b.id,am:datumGueltig(heute)?heute:'',position:id,betrag:R.textAusMikro(netto*10000n,2)},
      // Danach zeigt die Zeile die neue Position: verknüpft über die Kostengruppe bleibt es so, sonst die neue Position.
      kobe:z.kobe.kgs.length?z.kobe:{...z.kobe,positionen:[id]}}};
}

// ---------- Preisspiegel als Tabelle (für Excel) ----------
// Je Bieter zwei Spalten (Betrag, Umfang), dann die Kostenberechnung; Zahlen als Zahl, Summen als Formel mit Wert.
function preisspiegel(r,{sicht='brutto',projekt=''}={}){
  const st=r.stand,euro=c=>c===null||c===undefined?'':Number(c)/100;
  const koepfe=['Teilleistung',...st.bieter.flatMap(b=>[(b.name||'Bieter')+(b.produkt?' ('+b.produkt+')':'')+(b.angebot?' · '+deDatum(b.angebot):''),'Umfang / Hinweis']),'Kostenberechnung','Notiz'];
  const zeilen=[];
  const spalteVon=i=>{let t='';for(let n=i+1;n>0;n=Math.floor((n-1)/26))t=String.fromCharCode(65+(n-1)%26)+t;return t};
  const ersteDaten=7;let bereich={vergleichbar:[],weitere:[]};
  for(const gruppe of ['vergleichbar','weitere']){
    const liste=r.zeilen.filter(z=>z.gruppe===gruppe);if(!liste.length)continue;
    zeilen.push([GRUPPEN[gruppe],...st.bieter.flatMap(()=>['','']),'','']);
    for(const z of liste){
      const quelle=st.zeilen.find(x=>x.id===z.id);
      bereich[gruppe].push(ersteDaten+zeilen.length);
      zeilen.push([quelle.titel,...st.bieter.flatMap(b=>{const w=z.werte[b.id];
        const text=[w.status?STATUS[w.status]:'',w.umfang].filter(Boolean).join(' · ');
        return [w.wert?euro(w.wert[sicht]):'',text]}),z.kobe.wert?euro(z.kobe.wert[sicht]):'',quelle.notiz||'']);
    }
  }
  const summe=(gruppen,label,wert)=>{
    const reihen=gruppen.flatMap(g=>bereich[g]);
    zeilen.push([label,...st.bieter.flatMap((b,i)=>{
      const sp=spalteVon(1+i*2);
      return [reihen.length?{formel:reihen.map(n=>sp+n).join('+'),wert:String(euro(wert(r.bieter[b.id])))}:'',''];
    }),(()=>{const sp=spalteVon(1+st.bieter.length*2);return reihen.length?{formel:reihen.map(n=>sp+n).join('+'),wert:String(euro(wert(r.kobe)))}:''})(),'']);
  };
  zeilen.push(['',...st.bieter.flatMap(()=>['','']),'','']);
  summe(['vergleichbar'],'Summe vergleichbare Leistungen',x=>x.vergleichbar[sicht]);
  summe(['weitere'],'Summe weitere Leistungen',x=>x.weitere[sicht]);
  summe(['vergleichbar','weitere'],'Gesamtsumme',x=>x.gesamt[sicht]);
  if(st.bieter.some(b=>b.nachlass))zeilen.push(['Wertung (vergleichbar, nach Nachlass)',...st.bieter.flatMap(b=>[euro(r.bieter[b.id].wertung[sicht]),b.nachlass?'Nachlass '+String(b.nachlass).replace('.',',')+' %':'']),'','']);
  return {name:'Preisspiegel',titel:'Kostenvergleich · '+(st.titel||'ohne Titel'),
    untertitel:(sicht==='brutto'?'Beträge brutto (inkl. '+String(st.ustProzent).replace('.',',')+' % USt)':'Beträge netto')+(st.stand?' · Stand '+deDatum(st.stand):''),
    projekt,koepfe,breiten:[34,...st.bieter.flatMap(()=>[16,34]),16,30],zeilen,fixiert:{spalten:1,zeilen:6}};
}

return Object.freeze({SCHEMA,STATUS,GRUPPEN,ARTEN,GRENZE,leer,normalisiere,betragText,prozentText,eingabe,rechne,kobeWert,gemeint,
  bieterHinzu,zeileHinzu,bieterEntfernen,zeileEntfernen,zeileVerschieben,verteilung,uebernahme,quartalVon,deDatum,preisspiegel});
});
