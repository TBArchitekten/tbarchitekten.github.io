/*
 * TBA Office · Kostenberechnung als Excel (23.12.2026, Claude; Gari: «Empieza con todo lo que puedas hacer tú»; Issue #131).
 * Für alle, die weiterrechnen: Bauherrschaft, Fachplanung, Bank, das Büro selbst. Bisher gab es nur den Bericht als PDF.
 *  - Blatt «Zusammenfassung»: 1. und 2. Ebene, Umsatzsteuer, Anteil, je m² BGF, worauf die Zahlen beruhen und ob sie vorläufig sind.
 *  - Blatt «Kostenberechnung» wie das Büro-Excel: KG, GW, Bezeichnung, Ort, Menge, EH, EP netto, Netto, Brutto, Quelle, Fundstelle und
 *    Kommentar, Stand. Mit der Gliederung von Excel auf- und zuzuklappen: 1., 2., 3. Ebene, Elemente, Positionen.
 *  - Blatt «Gewerke»: je Gewerk die Summe seiner Positionen.
 *  - Blatt «Mengenermittlung»: Zeile für Zeile, woraus sich eine Menge ergibt; die Menge im Blatt «Kostenberechnung» verweist darauf. Nur, wenn
 *    eine Position einen Rechenweg hat.
 *  - Blatt «Aufteilung»: Beträge, die zu mehreren Kostengruppen gehören: das Ganze einmal, darunter die Anteile; nur, wenn es welche gibt.
 *  - Blatt «Offene Punkte»: Annahmen und was noch fehlt; nur, wenn es etwas gibt.
 * Alles rechnet nach: Netto = RUNDEN(Menge × EP; 2), Kostengruppen und Elemente mit TEILERGEBNIS (verschachtelte zählen nicht doppelt, ein
 * Filter nach GW zeigt gleich die Summe des Gewerks), Brutto mit dem Satz oben im Blatt. Jede Formel trägt ihren Wert aus dem Rechenkern
 * mit, damit auch eine Vorschau die Zahlen zeigt.
 * Rein und ohne DOM. mappe(state, {R, …}) beschreibt die Blätter, xlsx(mappe, X) schreibt die Datei (X: projektdokumente-export.js, zip). Auch die
 * Kostenverfolgung schreibt so (kostenverfolgung-blatt.js); welche Spalten Beträge sind, sagt dort geld.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_EXCEL=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const BLATT='Kostenberechnung',MENGEN='Mengenermittlung',TEILE='Aufteilung',KOPF=6,ERSTE=7;
const SPALTEN=Object.freeze([['KG',7],['GW',7],['Bezeichnung',52],['Ort',16],['Menge',11],['EH',6],['EP netto',12],['Netto',15],['Brutto',15],['Quelle',15],['Fundstelle · Kommentar',46],['Stand',11]]);
const zahl=c=>Number(c)/100;

// ---------- Die Blätter ----------
// opt: {R, art (Art der Kostenermittlung), projekt, stand, grundlage (worauf die Beträge beruhen), name(position), gewerkName(code), gewerkOrdnung(code)}
function mappe(state,{R,art='Kostenberechnung',projekt='',stand='',grundlage='',name=null,gewerkName=c=>c,gewerkOrdnung=null}={}){
  const e=R.berechne(state),erg=new Map(e.positionen.map(r=>[r.id,r])),ust=Number(R.dezimal(state.ustProzent)??'19')/100,brutto=c=>zahl(BigInt(c)+R.teile(BigInt(c)*R.mikro(R.dezimal(state.ustProzent)??'19'),100000000n));
  const katalog=(state.katalog||[]).filter(k=>/^[1-8]\d\d$/.test(String(k.kg))),titelVon=new Map(katalog.map(k=>[String(k.kg),k.titel])),optional=new Set(katalog.filter(k=>k.optional).map(k=>String(k.kg)));
  // Positionen je Kostengruppe, wie im Bericht: Was unter einer entfallenen Kostengruppe steht, zählt nicht und fehlt hier.
  const je=new Map();for(const p of state.positionen||[]){const r=erg.get(p.id),kg=String(p.kg||'');if(!r||r.ausgeschlossen||!/^[1-8]\d\d$/.test(kg))continue;if(!je.has(kg))je.set(kg,[]);je.get(kg).push(p)}
  const kgs=[...new Set([...titelVon.keys(),...je.keys()].flatMap(kg=>[kg[0]+'00',kg.slice(0,2)+'0',kg]))].sort();
  const bezeichnung=p=>(name?name(p):p.titel&&p.titel!==titelVon.get(String(p.kg))?p.titel:p.bauteiltyp)||titelVon.get(String(p.kg))||'Position';
  const reihen=[],zeileVon=new Map(),r0=()=>ERSTE+reihen.length,mengen=[];
  // Der Rechenweg einer Zahl, wenn er sie wirklich ergibt; sonst gilt die Zahl allein.
  const wegZu=(p,feld,wert)=>{const l=p.rechenweg?.[feld];if(!Array.isArray(l)||!l.length)return null;const w=R.rechenweg(l,R.STELLEN[feld]);return w.wert!==null&&R.mikro(w.wert)===R.mikro(wert)?w:null};
  const mengeVon=new Map();
  const alsMenge=(p,zahl)=>{
    const w=wegZu(p,'menge',R.dezimal(p.menge));if(!w)return {n:zahl};
    // Teile einer Aufteilung haben eine gemeinsame Mengenermittlung; sie steht einmal da.
    const a=e.aufteilungen.get(p.aufteilung),da=a&&mengeVon.get(p.aufteilung);if(da)return {f:da,n:zahl};
    const kopf={art:'kg3',ebene:0,zellen:[a?a.teile.map(x=>x.p.kg).join(', '):String(p.kg),bezeichnung(p)+(p.ort?' · '+p.ort:''),'',{n:zahl},p.einheit||'m²']};mengen.push(kopf);const von=ERSTE+mengen.length;
    for(const z of w.zeilen)if(z.text||z.formel)mengen.push({art:z.formel?'pos':'el',ebene:1,zellen:['',z.text,z.formel,z.wert===null?'':{f:'ROUND('+z.excel+',3)',n:Number(z.wert)},'']});
    kopf.zellen[3]={f:'SUM(D'+von+':D'+(ERSTE+mengen.length-1)+')',n:zahl};const f="'"+MENGEN+"'!D"+(von-1);if(a)mengeVon.set(p.aufteilung,f);return {f,n:zahl};
  };
  // Eine Pauschale, die sich aus Beträgen zusammensetzt, bleibt auch in Excel eine Rechnung.
  const alsRechnung=(p,cent)=>{const w=wegZu(p,'betrag',R.dezimal(p.betrag));return w?{f:'ROUND('+w.zeilen.filter(z=>z.formel).map(z=>w.rechnungen>1?'ROUND('+z.excel+',2)':z.excel).join('+')+',2)',n:zahl(cent)}:{n:zahl(cent)}};
  // Aufteilungen: Wer in Excel das Ganze oder einen Anteil ändert, ändert alle Teile mit. Was beim Runden übrig bleibt, trägt der Rest.
  const geteilt=[],teilZelle=new Map(),cent=x=>R.centAusMikro(R.mikro(x));
  for(const [id,v] of e.aufteilungen){
    const a=(state.aufteilungen||[]).find(x=>x.id===id);if(!a||a.modus!=='betrag'||v.ganzes===null||!v.passt||v.zuviel||v.teile.length<2||v.teile.some(x=>x.soll===null))continue;
    const ganz=R.ganzes(state,id),oben=ERSTE+geteilt.length;geteilt.push({art:'kg3',ebene:0,zellen:[String(ganz.kg),bezeichnung(ganz),'',alsRechnung(ganz,cent(v.ganzes))]});
    const nr=v.teile.map((_,i)=>oben+1+i),gerundet=x=>R.teile(cent(v.ganzes)*R.mikro(x.wert),100000000n);
    let rest=v.teile.findIndex(x=>x.art==='rest');if(rest<0)rest=v.teile.findIndex(x=>x.art==='prozent'&&gerundet(x)!==cent(x.soll));
    v.teile.forEach((x,i)=>{
      const n=zahl(cent(x.soll));teilZelle.set(x.p.id,"'"+TEILE+"'!D"+nr[i]);
      geteilt.push({art:'pos',ebene:1,zellen:[String(x.p.kg),titelVon.get(String(x.p.kg))||'',x.art==='prozent'?{n:Number((Number(x.wert)/100).toFixed(8)),prozent:'genau'}:x.art==='rest'?'Rest':'',
        i===rest&&v.offen==='0'?{f:'D'+oben+nr.filter((_,j)=>j!==i).map(y=>'-D'+y).join(''),n}:x.art==='prozent'?{f:'ROUND(D'+oben+'*C'+nr[i]+',2)',n}:{n}]});
    });
  }
  const alsBetrag=(p,c)=>teilZelle.has(p.id)?{f:teilZelle.get(p.id),n:zahl(c)}:alsRechnung(p,c);
  const position=(p,ebene)=>{
    const r=erg.get(p.id),kw=p.kennwert||{},n=r0(),aus=r.status==='entfaellt',bet=p.modus==='betrag',menge=bet?1:Number(R.dezimal(p.menge)??NaN),ep=bet?r.betragCent:r.kennwertCent,da=r.betragCent!==null&&!aus;
    reihen.push({art:aus?'weg':'pos',ebene,zellen:['',r.gewerk||'–',bezeichnung(p),p.ort||'',Number.isFinite(menge)?bet||aus?{n:menge}:alsMenge(p,menge):'',bet?'psch':p.einheit||'',ep===null||ep===undefined||aus?'':bet?alsBetrag(p,ep):{n:zahl(ep)},
      da?{f:'ROUND(E'+n+'*G'+n+',2)',n:zahl(r.betragCent)}:'',da?{f:'ROUND(H'+n+'*(1+$I$4),2)',n:brutto(r.betragCent)}:'',R.ARTEN[kw.art]?.kurz||'',[R.anteilText(state,p.id,{mit:true}),kw.fundstelle,p.notiz].map(x=>String(x||'').trim()).filter(Boolean).join(' · '),aus?'entfällt':r.status==='offen'?'offen':'']});
  };
  // Eine Summe über die Zeilen darunter; steht erst fest, wenn sie geschrieben sind.
  const summe=(zeile,cent)=>{const n=zeile.nr,bis=r0()-1;if(bis<=n){return}zeile.zellen[7]={f:'SUBTOTAL(9,H'+(n+1)+':H'+bis+')',n:zahl(cent)};zeile.zellen[8]={f:'ROUND(H'+n+'*(1+$I$4),2)',n:brutto(cent)}};
  const STAND={entfaellt:'entfällt',leer:'offen',offen:'offen',enthalten:'enthalten'};
  const gruppe=kg=>{
    const eb=R.ebene(kg),k=e.knoten.get(kg),st=k?.status||'',z={art:st==='entfaellt'?'weg':'kg'+eb,ebene:eb-1,nr:r0(),zellen:[kg,'',titelVon.get(kg)||('Kostengruppe '+kg),'','','','','','','','',STAND[st]||'']};
    // Was entfällt, steht als eine Zeile da; Positionen, die jemand einzeln entfallen ließ (etwa für ein Angebot), bleiben sichtbar.
    reihen.push(z);zeileVon.set(kg,z.nr);if(st==='entfaellt'&&!k.anzahl)return;
    const liste=je.get(kg)||[],els=(state.elemente||[]).filter(x=>x&&x.kg===kg&&liste.some(p=>p.element===x.id)),ids=new Set(els.map(x=>x.id));
    for(const p of liste)if(!ids.has(p.element))position(p,eb);
    for(const x of els){const s={art:'el',ebene:eb,nr:r0(),zellen:['','',x.titel||'Element','','','','','','','',x.notiz||'','']};reihen.push(s);for(const p of liste)if(p.element===x.id)position(p,eb+1);summe(s,e.elemente.get(x.id)?.bekanntCent||0n)}
    for(const u of kgs)if(R.ebene(u)===eb+1&&R.eltern(u)['e'+eb]===kg&&!(optional.has(u)&&!je.has(u)))gruppe(u);
    // Ohne eine Position darunter keine Summe: Null hieße, es kostet nichts.
    if(k?.anzahl&&st!=='entfaellt')summe(z,k.bekanntCent);
  };
  for(const kg of kgs)if(R.ebene(kg)===1)gruppe(kg);
  const letzte=Math.max(ERSTE,r0()-1),g=e.gesamt,quartal=R.quartalText(state.kostenstand),vorlaeufig=!g.vollstaendig;
  const untertitel=['nach '+(state.norm||'DIN 276'),quartal?'Kostenstand '+quartal:'',stand?'Stand '+stand:'',vorlaeufig?'vorläufig':''].filter(Boolean).join(' · ');
  const detail={name:BLATT,titel:art,untertitel,projekt,breiten:SPALTEN.map(s=>s[1]),koepfe:SPALTEN.map(s=>s[0]),reihen,letzte,fix:{spalten:3,zeilen:KOPF},gliederung:true,quer:true,papier:8,
    oben:{4:[[7,'Umsatzsteuer','r'],[8,{n:ust},'prozent']],5:[[2,'Summe','fett'],[7,{f:'SUBTOTAL(9,H'+ERSTE+':H'+letzte+')',n:zahl(g.bekanntCent)},'summe'],[8,{f:'ROUND(H5*(1+$I$4),2)',n:zahl(e.bruttoCent)},'summe']]}};

  // Zusammenfassung: verweist auf die Zeilen des Blatts daneben
  const q="'"+BLATT+"'!",zus=[],bgf=Number(R.dezimal(state.bezug?.BGF)??0),bau=[];
  for(const kg of kgs.filter(x=>R.ebene(x)<=2)){
    const eb=R.ebene(kg),k=e.knoten.get(kg),n=ERSTE+zus.length,von=zeileVon.get(kg),weg=k?.status==='entfaellt';if(!von||eb===2&&!k?.anzahl)continue;
    const da=!weg&&k?.anzahl;if(da&&(kg==='300'||kg==='400'))bau.push('C'+n);
    zus.push({art:weg?'weg':eb===1?'kg1':'pos',ebene:eb-1,zellen:[kg,titelVon.get(kg)||'',da?{f:q+'H'+von,n:zahl(k.bekanntCent)}:weg?'entfällt':'offen',da?{f:q+'I'+von,n:brutto(k.bekanntCent)}:'',
      da&&g.bekanntCent>0n?{f:'IF('+q+'$H$5=0,"",C'+n+'/'+q+'$H$5)',n:Number(k.bekanntCent)/Number(g.bekanntCent),prozent:true}:'',da&&bgf>0?{f:'IF($F$4>0,ROUND(C'+n+'/$F$4,2),"")',n:Math.round(zahl(k.bekanntCent)/bgf*100)/100}:'']});
  }
  const fuss=[['Summe netto',q+'H5',g.bekanntCent,true],['Umsatzsteuer '+String(Math.round(ust*10000)/100).replace('.',',')+' %',q+'I5-'+q+'H5',e.ustCent,false],['Summe brutto',q+'I5',e.bruttoCent,true]];
  for(const [text,f,c,fett] of fuss)zus.push({art:fett?'kg1':'pos',ebene:0,zellen:['',text,{f,n:zahl(c)},'','','']});
  if(bau.length&&bgf>0)zus.push({art:'kg2',ebene:0,zellen:['','Bauwerk (KG 300 und 400) je m² BGF','','','',{f:'IF($F$4>0,ROUND(('+bau.join('+')+')/$F$4,2),"")',n:zahl(e.kennzahlen.jeBGF??0n)}]});
  const menge=(t,x)=>{const d=R.dezimal(x);return d?t+' '+R.zahl(d,2):''},texte=[
    vorlaeufig?'Vorläufig: '+e.vollstaendigkeit.erledigt+' von '+e.vollstaendigkeit.gesamt+' Kostengruppen sind geklärt.':'',
    ['Bezugsgrößen',[menge('BGF',state.bezug?.BGF)+(R.dezimal(state.bezug?.BGF)?' m²':''),menge('BRI',state.bezug?.BRI)+(R.dezimal(state.bezug?.BRI)?' m³':''),menge('NUF',state.bezug?.NUF)+(R.dezimal(state.bezug?.NUF)?' m²':'')].filter(Boolean).join(', ')].filter(Boolean),
    ['Herkunft der Beträge',grundlage],['Baupreisindex',state.indexReihe||''],['Regionalfaktor',R.dezimal(state.regionalfaktor?.wert)?R.zahl(state.regionalfaktor.wert,3)+(state.regionalfaktor.fundstelle?' ('+state.regionalfaktor.fundstelle+')':''):'']
  ].map(x=>Array.isArray(x)?x[1]?x.join(': '):'':x).filter(Boolean);
  const uebersicht={name:'Zusammenfassung',titel:art,untertitel,projekt,breiten:[7,58,17,17,10,15],koepfe:['KG','Bezeichnung','Netto','Brutto','Anteil','Netto je m² BGF'],reihen:zus,letzte:ERSTE+zus.length-1,
    fix:{spalten:0,zeilen:KOPF},gliederung:true,quer:false,papier:9,oben:bgf>0?{4:[[4,'BGF in m²','r'],[5,{n:bgf},'menge']]}:{},nach:texte};

  // Gewerke
  const ordnung=gewerkOrdnung||(()=>0),gew=[...e.gewerke.entries()].filter(([,s])=>s.anzahl).sort((a,b)=>Number(!a[0])-Number(!b[0])||ordnung(a[0])-ordnung(b[0])||a[0].localeCompare(b[0],'de')),bereich=s=>q+'$'+s+'$'+ERSTE+':$'+s+'$'+letzte;
  const gw=gew.map(([c,s],i)=>{const n=ERSTE+i;return {art:'pos',ebene:0,zellen:[c||'–',c?gewerkName(c)||c:'ohne Gewerk',{f:'SUMIFS('+bereich('H')+','+bereich('B')+',A'+n+')',n:zahl(s.bekanntCent)},{f:'ROUND(C'+n+'*(1+'+q+'$I$4),2)',n:brutto(s.bekanntCent)},
    g.bekanntCent>0n?{f:'IF('+q+'$H$5=0,"",C'+n+'/'+q+'$H$5)',n:Number(s.bekanntCent)/Number(g.bekanntCent),prozent:true}:'']}});
  if(gw.length){const bis=ERSTE+gw.length-1,n=bis+1;gw.push({art:'kg1',ebene:0,zellen:['','Summe',{f:'SUM(C'+ERSTE+':C'+bis+')',n:zahl(g.bekanntCent)},{f:'ROUND(C'+n+'*(1+'+q+'$I$4),2)',n:zahl(e.bruttoCent)},'']})}
  const gewerke={name:'Gewerke',titel:'Kosten nach Gewerken',untertitel,projekt,breiten:[8,58,17,17,10],koepfe:['GW','Gewerk','Netto','Brutto','Anteil'],reihen:gw,letzte:ERSTE+Math.max(gw.length,1)-1,fix:{spalten:0,zeilen:KOPF},quer:false,papier:9,oben:{}};

  const ermittlung={name:MENGEN,titel:'Mengenermittlung',untertitel,projekt,breiten:[7,58,58,14,7],koepfe:['KG','Position · Bezeichnung','Rechnung','Menge','EH'],reihen:mengen,letzte:ERSTE+Math.max(mengen.length,1)-1,fix:{spalten:0,zeilen:KOPF},gliederung:true,quer:true,papier:9,oben:{}};
  const aufteilung={name:TEILE,titel:'Aufteilung auf Kostengruppen',untertitel,projekt,breiten:[7,66,10,16],koepfe:['KG','Position · Kostengruppe','Anteil','Netto'],reihen:geteilt,letzte:ERSTE+Math.max(geteilt.length,1)-1,fix:{spalten:0,zeilen:KOPF},gliederung:true,quer:false,papier:9,oben:{}};
  const punkte=[...String(state.annahmen||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(x=>['Annahme','',x]),
    ...[...e.fehlt].sort((a,b)=>Number(b.schwere==='hoch')-Number(a.schwere==='hoch')).map(f=>[f.schwere==='hoch'?'offen':'Hinweis',f.kg||'',f.text])];
  const offen={name:'Offene Punkte',titel:'Annahmen und offene Punkte',untertitel,projekt,breiten:[12,8,110],koepfe:['Art','KG','Punkt'],reihen:punkte.map(z=>({art:'pos',ebene:0,zellen:z})),letzte:ERSTE+Math.max(punkte.length,1)-1,fix:{spalten:0,zeilen:KOPF},quer:true,papier:9,oben:{}};
  return {titel:'Kostenberechnung'+(projekt?' '+projekt:''),blaetter:[uebersicht,detail,...(mengen.length?[ermittlung]:[]),...(geteilt.length?[aufteilung]:[]),...(gw.length?[gewerke]:[]),...(punkte.length?[offen]:[])]};
}

// ---------- Die Datei ----------
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const esc=t=>String(t??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const spalte=i=>{let t='';for(let n=i+1;n>0;n=Math.floor((n-1)/26))t=String.fromCharCode(65+(n-1)%26)+t;return t};
// Stile entstehen beim Schreiben: Schrift, Fläche, Zahlenformat und Ausrichtung je einmal.
const ART={kg1:{fett:1,flaeche:'D9D9D9'},kg2:{fett:1,flaeche:'F2F2F2'},kg3:{fett:1},el:{kursiv:1},pos:{},weg:{grau:1}};
const FORMAT={betrag:'#,##0.00',menge:'#,##0.00##',prozent:'0.0%',satz:'0.##%'};
function stile(){
  const schriften=['<font><sz val="9"/><name val="Arial"/><family val="2"/></font>'],flaechen=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],formate=[],xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'],da=new Map();
  const nr=(l,x)=>{let i=l.indexOf(x);if(i<0){l.push(x);i=l.length-1}return i};
  const hole=o=>{
    const k=JSON.stringify(o);if(da.has(k))return da.get(k);
    const f=nr(schriften,'<font>'+(o.fett?'<b/>':'')+(o.kursiv?'<i/>':'')+'<sz val="'+(o.groesse||9)+'"/>'+(o.grau?'<color rgb="FF8C8C8C"/>':'')+'<name val="Arial"/><family val="2"/></font>'),
      b=o.flaeche?nr(flaechen,'<fill><patternFill patternType="solid"><fgColor rgb="FF'+o.flaeche+'"/><bgColor indexed="64"/></patternFill></fill>'):0,z=o.format?164+nr(formate,o.format):0;
    xfs.push('<xf numFmtId="'+z+'" fontId="'+f+'" fillId="'+b+'" borderId="'+(o.rand?1:0)+'" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"'+(o.rechts?' horizontal="right"':'')+(o.umbruch?' wrapText="1"':'')+(o.einzug?' horizontal="left" indent="'+o.einzug+'"':'')+'/></xf>');
    da.set(k,xfs.length-1);return xfs.length-1;
  };
  const xml=()=>XML+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+(formate.length?'<numFmts count="'+formate.length+'">'+formate.map((f,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+esc(f)+'"/>').join('')+'</numFmts>':'')+
    '<fonts count="'+schriften.length+'">'+schriften.join('')+'</fonts><fills count="'+flaechen.length+'">'+flaechen.join('')+'</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'+
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return {hole,xml};
}
function zelle(ref,w,s){
  if(w===''||w===null||w===undefined)return '<c r="'+ref+'" s="'+s+'"/>';
  if(typeof w==='object'){const v=Number.isFinite(w.n)?'<v>'+w.n+'</v>':'';return '<c r="'+ref+'" s="'+s+'">'+(w.f?'<f>'+esc(w.f)+'</f>':'')+v+'</c>'}
  return '<c r="'+ref+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+esc(w)+'</t></is></c>';
}
function blattXml(b,S,kopfzeile){
  const n=b.koepfe.length,ende=spalte(n-1),l=[],betraege=new Set([...(b.geld||[]),...b.koepfe.flatMap((k,i)=>/^(EP netto|Netto|Brutto)/.test(k)?[i]:[])]),mengen=b.koepfe.indexOf('Menge'),umbruch=new Set(b.koepfe.flatMap((k,i)=>/^(Bezeichnung|Position|Rechnung|Ort|Fundstelle|Punkt|Gewerk$)/.test(k)?[i]:[])),luft=new Set(b.koepfe.flatMap((k,i)=>/^(EH|Quelle)$/.test(k)?[i]:[]));
  const OBEN={r:{grau:1,rechts:1},prozent:{format:FORMAT.satz,fett:1,rechts:1},menge:{format:FORMAT.menge,fett:1,rechts:1},fett:{fett:1},summe:{format:FORMAT.betrag,fett:1,rechts:1}};
  l.push('<row r="1" ht="20" customHeight="1">'+zelle('A1',b.titel,S.hole({fett:1,groesse:14}))+'</row>','<row r="2">'+zelle('A2',b.untertitel,S.hole({grau:1}))+'</row>','<row r="3">'+zelle('A3',b.projekt,S.hole({fett:1}))+'</row>');
  for(const z of [4,5])if(b.oben[z])l.push('<row r="'+z+'">'+b.oben[z].map(([i,w,art])=>zelle(spalte(i)+z,w,S.hole(OBEN[art]))).join('')+'</row>');
  l.push('<row r="'+KOPF+'" ht="26" customHeight="1">'+b.koepfe.map((k,i)=>zelle(spalte(i)+KOPF,k,S.hole({fett:1,flaeche:'E7E6E6',rand:1,umbruch:1,...(betraege.has(i)||i===mengen||k==='Anteil'?{rechts:1}:luft.has(i)?{einzug:1}:{})}))).join('')+'</row>');
  b.reihen.forEach((z,j)=>{
    const r=ERSTE+j,a=ART[z.art]||{},bez=b.koepfe.indexOf('Bezeichnung');
    l.push('<row r="'+r+'"'+(b.gliederung&&z.ebene?' outlineLevel="'+Math.min(z.ebene,7)+'"':'')+'>'+z.zellen.map((w,i)=>{
      const zahlig=typeof w==='object'&&w,o={...a,rand:1,...(zahlig&&w.prozent?{format:w.prozent==='genau'?FORMAT.satz:FORMAT.prozent,rechts:1}:betraege.has(i)?{format:FORMAT.betrag,rechts:1}:i===mengen?{format:FORMAT.menge,rechts:1}:umbruch.has(i)?{umbruch:1,...(i===bez&&b.gliederung&&z.ebene>1?{einzug:z.ebene-1}:{})}:luft.has(i)?{einzug:1}:{})};
      return zelle(spalte(i)+r,w,S.hole(o))}).join('')+'</row>');
  });
  (b.nach||[]).forEach((t,i)=>{const r=b.letzte+2+i;l.push('<row r="'+r+'">'+zelle('B'+r,t,S.hole({grau:1}))+'</row>')});
  const unten=b.letzte+(b.nach?.length?1+b.nach.length:0),f=b.fix,links=spalte(f.spalten)+(f.zeilen+1),tief=b.gliederung?Math.max(0,...b.reihen.map(z=>Math.min(z.ebene||0,7))):0;
  const hf=t=>String(t??'').replace(/&/g,'&&');
  return XML+'<worksheet '+NS+'><sheetPr>'+(b.gliederung?'<outlinePr summaryBelow="0"/>':'')+'<pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:'+ende+unten+'"/>'+
    '<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane '+(f.spalten?'xSplit="'+f.spalten+'" ':'')+'ySplit="'+f.zeilen+'" topLeftCell="'+links+'" activePane="'+(f.spalten?'bottomRight':'bottomLeft')+'" state="frozen"/></sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="12.75"'+(tief?' outlineLevelRow="'+tief+'"':'')+'/><cols>'+b.breiten.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+l.join('')+'</sheetData>'+
    '<autoFilter ref="A'+KOPF+':'+ende+b.letzte+'"/><pageMargins left="0.5" right="0.4" top="0.7" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="'+b.papier+'" orientation="'+(b.quer?'landscape':'portrait')+'" fitToWidth="1" fitToHeight="0"/>'+
    '<headerFooter><oddHeader>'+esc('&L&"Arial,Fett"'+hf(kopfzeile)+'&R&"Arial,Standard"'+hf(b.titel))+'</oddHeader><oddFooter>'+esc('&L&"Arial,Standard"'+hf(b.projekt)+'&RSeite &P von &N')+'</oddFooter></headerFooter></worksheet>';
}
function xlsx(m,X,{jetzt=new Date(),kopfzeile='Titus Bernhard Architekten BDA'}={}){
  const S=stile(),blaetter=m.blaetter.map(b=>blattXml(b,S,kopfzeile)),q=b=>"'"+b.name.replace(/'/g,"''")+"'",rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships/',paket='http://schemas.openxmlformats.org/package/2006/';
  const namen=m.blaetter.flatMap((b,i)=>['<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">'+esc(q(b))+'!$A$'+KOPF+':$'+spalte(b.koepfe.length-1)+'$'+b.letzte+'</definedName>','<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">'+esc(q(b))+'!$'+KOPF+':$'+KOPF+'</definedName>']).join('');
  return X.zip([
    {name:'[Content_Types].xml',daten:XML+'<Types xmlns="'+paket+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      blaetter.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'},
    {name:'_rels/.rels',daten:XML+'<Relationships xmlns="'+paket+'relationships"><Relationship Id="rId1" Type="'+rel+'officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="'+paket+'relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'},
    {name:'docProps/core.xml',daten:XML+'<cp:coreProperties xmlns:cp="'+paket+'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+esc(m.titel)+'</dc:title><dc:creator>TBA Office</dc:creator><dc:language>de-DE</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">'+jetzt.toISOString().replace(/\.\d+Z$/,'Z')+'</dcterms:created></cp:coreProperties>'},
    {name:'xl/workbook.xml',daten:XML+'<workbook '+NS+'><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="16000"/></bookViews><sheets>'+m.blaetter.map((b,i)=>'<sheet name="'+esc(b.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><definedNames>'+namen+'</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'},
    {name:'xl/_rels/workbook.xml.rels',daten:XML+'<Relationships xmlns="'+paket+'relationships">'+blaetter.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(blaetter.length+1)+'" Type="'+rel+'styles" Target="styles.xml"/></Relationships>'},
    ...blaetter.map((daten,i)=>({name:'xl/worksheets/sheet'+(i+1)+'.xml',daten})),
    {name:'xl/styles.xml',daten:S.xml()}
  ],jetzt);
}
return Object.freeze({SPALTEN,BLATT,mappe,xlsx});
});
