/* TBA Office · Kostenberechnung · Rechenkern (21.11.2026, Claude).
   Rein und ohne DOM: rechnet einen Stand `tba.office.kostenberechnung.v1` und sagt, was fehlt.
   Gleiche Regeln wie der Rechenkern aus PR #107 (ChatGPT), damit beide austauschbar bleiben:
   Beträge in Cent als BigInt, kaufmännisch gerundet; eine fehlende Angabe ist nicht 0;
   eine Summe mit offenen Positionen ist «vorläufig», nie vollständig.
   Neu gegenüber #107: die Herkunftskette eines Kennwerts (Umsatzsteuer, Baupreisindex,
   Regionalfaktor, Zuschlag) als sichtbare Schritte.
   Die DIN-276-Gliederung kommt aus dem Stand (Muster in der Datenbank), nie aus diesem Code.
   24.11.2026: Liegt ein Kostenstand nach dem letzten eingetragenen Baupreisindex, ist sein Wert
   noch nicht veröffentlicht (Destatis veröffentlicht etwa sechs Wochen nach dem Berichtsmonat).
   Dann gilt der letzte Wert, wie in der Praxis üblich, und die Kette sagt es («index_vorlaeufig»).
   Eine Lücke in der Reihe oder ein Quartal vor ihrem Anfang bleibt «index_fehlt».
   29.12.2026: Rechnen im Feld («rechne», «rechenweg»): Eine Menge oder ein Betrag darf als Rechnung dastehen und bleibt als solche
   stehen (Mengenermittlung). Was gilt, ist weiter die Zahl in der Position; weicht der Rechenweg von ihr ab, sagt es ein Hinweis.
   29.12.2026: Aufteilen («aufteilungen»): Ein Betrag oder Kennwert gehört zu mehreren Kostengruppen. Das Ganze und die Anteile stehen im Stand, jeder Teil
   ist eine gewöhnliche Position mit ausgerechnetem Wert. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_RECHNEN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';

const SCHEMA='tba.office.kostenberechnung.v1';
const MIKRO=1000000n;          // Faktoren, Mengen und Kennwerte in Millionsteln
const MIKRO_JE_CENT=10000n;

// Herkunftsarten eines Kennwerts und was ihre Werte üblicherweise enthalten.
const ARTEN=Object.freeze({
  bki:{label:'BKI-Buch',kurz:'BKI',brutto:true,regional:true,zuschlag:false,fundstelle:true},
  heinze:{label:'Heinze Baupreisinfo',kurz:'Heinze',brutto:false,regional:false,zuschlag:true,fundstelle:true},
  eigen:{label:'Eigenes Projekt',kurz:'Eigenes Projekt',brutto:false,regional:false,zuschlag:false,fundstelle:true},
  angebot:{label:'Angebot oder Richtpreis',kurz:'Angebot',brutto:false,regional:false,zuschlag:false,fundstelle:true},
  fachplanung:{label:'Fachplanung',kurz:'Fachplanung',brutto:false,regional:false,zuschlag:false,fundstelle:true},
  // 22.11.2026: Preise aus dem Internet (Hersteller, Händler, Index; Fundstelle = Adresse) und Schätzungen des
  // Assistenten («Annahme KI»), damit jeder Preis seine Herkunft zeigt, auch wenn er nicht aus einem Buch kommt.
  internet:{label:'Internet (Hersteller, Händler, Index)',kurz:'Internet',brutto:false,regional:false,zuschlag:false,fundstelle:true},
  annahme:{label:'Annahme TBA',kurz:'Annahme',brutto:false,regional:false,zuschlag:false,fundstelle:false},
  ki:{label:'Annahme KI (Assistent)',kurz:'Annahme KI',brutto:false,regional:false,zuschlag:false,fundstelle:false}
});
const MENGENQUELLEN=Object.freeze({archicad:'Archicad',fachplanung:'Fachplanung',manuell:'Handermittlung'});
const EINHEITEN=Object.freeze(['m²','m','m³','St','psch','kg','t']);

// ---------- Dezimalzahlen ----------
// Ergebnis immer kanonischer Text mit Punkt («1234.56»), null für leer, undefined für ungültig.
// dezimal(): gespeicherte Werte und Excel-Zahlen. Ein einzelner Punkt ist das Dezimalzeichen («1.045» = 1,045);
//   ein Komma heißt deutsche Schreibweise («1.234,56»).
// eingabe(): was jemand ins Feld tippt, deutsch gelesen: «1.250» ist 1250, «1,045» ist 1,045.
function dezimal(wert){return lese(wert,false)}
function eingabe(wert){return lese(wert,true)}
function lese(wert,deutsch){
  if(wert===null||wert===undefined)return null;
  if(typeof wert==='number'){
    if(!Number.isFinite(wert))return undefined;
    return kanonisch(String(wert).includes('e')?wert.toFixed(6):String(wert));
  }
  let s=String(wert).replace(/[\s\u00a0\u202f€%]/g,'').replace(/m²|m³|m2|m3|stk|st|psch/gi,'');
  if(s==='')return null;
  if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.');}
  else{
    const punkte=(s.match(/\./g)||[]).length;
    if(punkte>1)s=s.replace(/\./g,'');
    // «1.250» ist 1250, «0.365» aber 0,365: Mit einer Null fängt keine Tausendergruppe an.
    else if(deutsch&&punkte===1&&/^-?[1-9]\d{0,2}\.\d{3}$/.test(s))s=s.replace('.','');
  }
  if(/^-?\./.test(s))s=s.replace('.','0.');
  if(!/^-?\d+(\.\d+)?$/.test(s))return undefined;
  return kanonisch(s);
}
function kanonisch(s){
  let neg=s.startsWith('-');if(neg)s=s.slice(1);
  let [ganz,teil='']=s.split('.');
  ganz=ganz.replace(/^0+(?=\d)/,'');teil=teil.replace(/0+$/,'');
  const out=teil?ganz+'.'+teil:ganz;
  return (neg&&out!=='0')?'-'+out:out;
}
function mikro(text){ // kanonischer Text → BigInt in Millionsteln, kaufmännisch gerundet
  if(text===null||text===undefined)return null;
  const s=String(text);const neg=s.startsWith('-');const t=neg?s.slice(1):s;
  const [ganz,teil='']=t.split('.');
  const sechs=(teil+'0000000').slice(0,7);
  let v=BigInt(ganz||'0')*MIKRO+BigInt(sechs.slice(0,6));
  if(Number(sechs[6])>=5)v+=1n;
  return neg?-v:v;
}
function teile(a,b){ // a/b, kaufmännisch gerundet, b>0
  if(b===0n)throw new RangeError('Division durch null');
  const neg=(a<0n)!==(b<0n);const x=a<0n?-a:a,y=b<0n?-b:b;
  const q=(x*2n+y)/(2n*y);
  return neg?-q:q;
}
const mal=(a,b)=>teile(a*b,MIKRO);           // Mikro × Mikro → Mikro
const durch=(a,b)=>teile(a*MIKRO,b);         // Mikro ÷ Mikro → Mikro
const centAusMikro=m=>teile(m,MIKRO_JE_CENT);
const mikroAusCent=c=>c*MIKRO_JE_CENT;
const textAusMikro=(m,stellen=6)=>{ // kaufmännisch auf `stellen` Nachkommastellen gerundet
  const schritt=10n**BigInt(6-stellen);const r=teile(m,schritt);
  const neg=r<0n;const x=neg?-r:r;const basis=10n**BigInt(stellen);
  const ganz=x/basis;const rest=stellen?String(x%basis).padStart(stellen,'0').replace(/0+$/,''):'';
  return (neg?'-':'')+ganz+(rest?'.'+rest:'');
};

// ---------- Rechnen im Feld ----------
// Wie auf dem Papier: «Fenster Nord: 2 x 1,01 x 2,13», «(12,50 + 8,20) x 2,75», «120 / cos(35)». Gelesen wird deutsch wie in eingabe(); Längen
// stehen in Metern, «36 cm» und «240 mm» rechnet es um. Dazwischen zwölf Nachkommastellen, gerundet wird erst das Ergebnis der Zeile.
const FEIN=1000000000000n,PI_FEIN=3141592653590n,RECHNUNG_MAX=400;
const EINHEITSWORT=Object.freeze({m:[FEIN,'m'],cm:[FEIN/100n,'cm'],mm:[FEIN/1000n,'mm'],'m²':[FEIN,'m²'],m2:[FEIN,'m²'],'m³':[FEIN,'m³'],m3:[FEIN,'m³'],lfm:[FEIN,'m'],
  st:[FEIN,'St'],stk:[FEIN,'St'],'stück':[FEIN,'St'],kg:[FEIN,'kg'],t:[FEIN,'t'],'€':[FEIN,'€']});
const RECHENWORT=Object.freeze({wurzel:'wurzel',sqrt:'wurzel',cos:'cos',sin:'sin',tan:'tan'});
const bekanntesWort=w=>{const k=w.toLowerCase();return k==='x'||k==='mal'||k==='pi'||Object.hasOwn(EINHEITSWORT,k)||Object.hasOwn(RECHENWORT,k)};
class Rechenfehler extends Error{}
const feinAus=text=>{const neg=text.startsWith('-'),[ganz,teil='']=(neg?text.slice(1):text).split('.');const v=BigInt(ganz||'0')*FEIN+BigInt((teil+'000000000000').slice(0,12));return neg?-v:v};
const feinText=(v,stellen)=>{const r=teile(v,10n**BigInt(12-stellen)),neg=r<0n,x=neg?-r:r,b=10n**BigInt(stellen),rest=stellen?String(x%b).padStart(stellen,'0').replace(/0+$/,''):'';return (neg&&r!==0n?'-':'')+x/b+(rest?'.'+rest:'')};
function zahlTeil(roh){
  // Punkte sind Tausenderpunkte, wenn sie Dreiergruppen trennen, sonst höchstens einer als Dezimalzeichen.
  const [ganz,...mehr]=roh.split(',');if(mehr.length>1)return undefined;
  const punkte=(ganz.match(/\./g)||[]).length;
  if(punkte&&(mehr.length||punkte>1)&&!/^\d{1,3}(\.\d{3})+$/.test(ganz))return undefined;
  return lese(roh,true);
}
function zeichen(t){
  const aus=[];let i=0;
  while(i<t.length){
    const rest=t.slice(i);let m;
    if((m=/^\s+/.exec(rest))){i+=m[0].length;continue}
    if((m=/^(?:\d[\d.]*(?:,[\d,]+)?|,\d+|\.\d+)/.exec(rest))){
      const wert=zahlTeil(m[0]);if(wert===undefined||wert===null)throw new Rechenfehler('«'+m[0]+'» ist keine Zahl.');
      // Gezeigt wird immer mit Komma: «12.50» ist hier 12,50.
      aus.push({t:'zahl',roh:m[0].replace(/^(?=[,.])/,'0').replace(/^(\d+)\.(\d+)$/,(x,a,b)=>/^[1-9]\d{0,2}$/.test(a)&&b.length===3?x:a+','+b),wert});i+=m[0].length;continue;
    }
    if((m=/^(?:m[²³]|m[23](?![\dA-Za-z])|[A-Za-zÄÖÜäöüß]+|[€√π])/i.exec(rest))){
      const w=m[0],k=w.toLowerCase();
      if(k==='x'||k==='mal')aus.push({t:'op',v:'×'});
      else if(k==='pi'||k==='π')aus.push({t:'pi'});
      else if(k==='√')aus.push({t:'fn',v:'wurzel'});
      else if(Object.hasOwn(RECHENWORT,k))aus.push({t:'fn',v:RECHENWORT[k]});
      else if(Object.hasOwn(EINHEITSWORT,k))aus.push({t:'einheit',v:k});
      else throw new Rechenfehler('«'+w+'» gehört in die Bezeichnung, nicht in die Rechnung.');
      i+=w.length;continue;
    }
    const c=rest[0];i++;
    if('*×·⋅'.includes(c))aus.push({t:'op',v:'×'});
    else if('/÷:'.includes(c))aus.push({t:'op',v:'÷'});
    else if(c==='+')aus.push({t:'op',v:'+'});
    else if('-−–'.includes(c))aus.push({t:'op',v:'−'});
    else if('(['.includes(c))aus.push({t:'auf'});
    else if(')]'.includes(c))aus.push({t:'zu'});
    else if(c==='²'||c==='³')aus.push({t:'hoch',n:c==='²'?2:3});
    else if(c==='^'){m=/^\s*([1-9])(?![\d.,])/.exec(t.slice(i));if(!m)throw new Rechenfehler('Nach «^» steht eine Zahl von 1 bis 9.');aus.push({t:'hoch',n:Number(m[1])});i+=m[0].length}
    else if(c==='°')aus.push({t:'grad'});
    else if(c==='%')throw new Rechenfehler('Prozente bitte als Faktor: × 1,10 statt + 10 %.');
    else throw new Rechenfehler('«'+c+'» gehört nicht in eine Rechnung.');
  }
  return aus;
}
const zeige=x=>x.a==='zahl'?x.roh+(x.e?' '+EINHEITSWORT[x.e][1]:''):x.a==='pi'?'π':x.a==='fn'?(x.n==='wurzel'?'√':x.n)+'('+zeige(x.x)+(x.n!=='wurzel'&&x.x.a==='zahl'?'°':'')+')':x.a==='neg'?'−'+zeige(x.x):
  x.a==='hoch'?zeige(x.x)+(x.n===2?'²':x.n===3?'³':'^'+x.n):x.a==='()'?'('+zeige(x.x)+')':zeige(x.l)+' '+x.a+' '+(x.r.a==='neg'?'('+zeige(x.r)+')':zeige(x.r));
// Dieselbe Rechnung als Formel für Excel; Excel liest das Vorzeichen vor der Potenz, darum die Klammern.
const excel=x=>x.a==='zahl'?(x.e==='cm'?'('+x.wert+'*0.01)':x.e==='mm'?'('+x.wert+'*0.001)':x.wert):x.a==='pi'?'PI()':x.a==='fn'?(x.n==='wurzel'?'SQRT('+excel(x.x)+')':x.n.toUpperCase()+'(RADIANS('+excel(x.x)+'))'):
  x.a==='neg'?'-'+(x.x.a==='hoch'?'('+excel(x.x)+')':excel(x.x)):x.a==='hoch'?(x.x.a==='()'?excel(x.x):'('+excel(x.x)+')')+'^'+x.n:x.a==='()'?'('+excel(x.x)+')':
  excel(x.l)+({'×':'*','÷':'/','+':'+','−':'-'})[x.a]+(x.r.a==='neg'?'('+excel(x.r)+')':excel(x.r));
function wurzelFein(v){ // ganzzahlige Wurzel aus v·FEIN, nach Newton
  if(v<0n)throw new Rechenfehler('Aus einer negativen Zahl gibt es keine Wurzel.');
  const n=v*FEIN;if(n<2n)return n;let x=1n<<BigInt((n.toString(2).length+1)>>1);for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y}
}
function ausrechnen(x){
  const pruefe=v=>{if(v>FEIN*FEIN||v<-FEIN*FEIN)throw new Rechenfehler('Das Ergebnis ist zu groß.');return v};
  switch(x.a){
    case 'zahl':return pruefe(x.e?teile(feinAus(x.wert)*EINHEITSWORT[x.e][0],FEIN):feinAus(x.wert));
    case 'pi':return PI_FEIN;
    case '()':return ausrechnen(x.x);
    case 'neg':return -ausrechnen(x.x);
    case 'hoch':{const b=ausrechnen(x.x);let r=FEIN;for(let i=0;i<x.n;i++)r=pruefe(teile(r*b,FEIN));return r}
    case 'fn':{const v=ausrechnen(x.x);if(x.n==='wurzel')return wurzelFein(v);
      const g=Number(v)/1e12*Math.PI/180;if(x.n==='tan'&&Math.abs(Math.cos(g))<1e-9)throw new Rechenfehler('Den Tangens von 90° gibt es nicht.');return BigInt(Math.round(Math[x.n](g)*1e12))}
    case '+':return pruefe(ausrechnen(x.l)+ausrechnen(x.r));
    case '−':return pruefe(ausrechnen(x.l)-ausrechnen(x.r));
    case '×':return pruefe(teile(ausrechnen(x.l)*ausrechnen(x.r),FEIN));
    default:{const r=ausrechnen(x.r);if(r===0n)throw new Rechenfehler('Durch null lässt sich nicht teilen.');return pruefe(teile(ausrechnen(x.l)*FEIN,r))}
  }
}
function gliedere(z){
  let i=0,tiefe=0;const da=t=>z[i]?.t===t,op=(...v)=>z[i]?.t==='op'&&v.includes(z[i].v);
  const name=x=>x?x.t==='zahl'?'«'+x.roh+'»':x.t==='op'?'«'+x.v+'»':x.t==='pi'?'«π»':x.t==='auf'?'«(»':x.t==='zu'?'«)»':x.t==='fn'?'«'+(x.v==='wurzel'?'√':x.v)+'»':x.t==='hoch'?'«'+(x.n===2?'²':x.n===3?'³':'^'+x.n)+'»':'«'+(x.v||'°')+'»':'';
  const erste=()=>{
    const x=z[i];
    if(!x)throw new Rechenfehler(i?'Nach '+name(z[i-1])+' fehlt eine Zahl.':'Hier fehlt eine Zahl.');
    if(x.t==='zahl'){i++;const y={a:'zahl',roh:x.roh,wert:x.wert};if(da('einheit'))y.e=z[i++].v;if(da('grad'))i++;if(da('hoch')&&(y.e==='cm'||y.e==='mm'))throw new Rechenfehler('Flächen und Rauminhalte bitte in m² und m³.');return y}
    if(x.t==='pi'){i++;return {a:'pi'}}
    if(x.t==='fn'){i++;if(!da('auf'))throw new Rechenfehler('Nach '+name(x)+' steht der Wert in Klammern.');return {a:'fn',n:x.v,x:klammer()}}
    if(x.t==='auf')return {a:'()',x:klammer()};
    if(x.t==='zu')throw new Rechenfehler(i&&z[i-1].t==='auf'?'Die Klammer ist leer.':z[i-1]?.t==='op'?'Nach '+name(z[i-1])+' fehlt eine Zahl.':'Eine Klammer ist zu viel.');
    throw new Rechenfehler(i?'Zwischen '+name(z[i-1])+' und '+name(x)+' fehlt eine Zahl.':'Vor '+name(x)+' fehlt eine Zahl.');
  };
  const klammer=()=>{if(++tiefe>30)throw new Rechenfehler('Zu viele Klammern ineinander.');i++;const x=summe();if(!da('zu'))throw new Rechenfehler(z[i]?'Zwischen '+name(z[i-1])+' und '+name(z[i])+' fehlt ein Rechenzeichen.':'Eine Klammer ist nicht geschlossen.');i++;tiefe--;return x};
  const potenz=()=>{let x=erste();while(da('hoch')){x={a:'hoch',x,n:z[i].n};i++}return x};
  const faktor=()=>{if(op('−')){i++;return {a:'neg',x:faktor()}}if(op('+')){i++;return faktor()}return potenz()};
  // «2(12,5 + 3)» heißt mal; zwei Zahlen nebeneinander heißen nichts.
  const produkt=()=>{let x=faktor();for(;;){if(op('×','÷')){const v=z[i++].v;x={a:v,l:x,r:faktor()}}else if(da('auf')||da('fn')||da('pi'))x={a:'×',l:x,r:potenz()};else return x}};
  const summe=()=>{let x=produkt();while(op('+','−')){const v=z[i++].v;x={a:v,l:x,r:produkt()}}return x};
  const x=summe();
  if(i<z.length)throw new Rechenfehler(da('zu')?'Eine Klammer ist zu viel.':da('einheit')||da('grad')||da('hoch')?name(z[i])+' steht hier nicht nach einer Zahl.':'Zwischen '+name(z[i-1])+' und '+name(z[i])+' fehlt ein Rechenzeichen.');
  return x;
}
// Was vor oder hinter der Rechnung steht, ist die Bezeichnung: «Nordwand: 12,5 x 2,75», «AW-01 12,5 x 2,75», «12,5 x 2,75 (Nordwand)». Dahinter nur Text ohne
// Ziffern und Rechenzeichen; sonst fiele still etwas aus der Rechnung.
function bezeichnungAb(t){
  const worte=x=>x.match(/[A-Za-zÄÖÜäöüß]+/g)||[],d=t.indexOf(':');
  // Der Doppelpunkt trennt, wenn er an einem Wort klebt («Nordwand:») oder an einer Nummer, nach der es Abstand gibt («Raum 1.2: …»); sonst teilt er.
  if(d>0&&worte(t.slice(0,d)).some(w=>!bekanntesWort(w))&&(/[A-Za-zÄÖÜäöüß)]/.test(t[d-1])||/\S/.test(t[d-1])&&/^\s|^$/.test(t.slice(d+1,d+2))))return [t.slice(0,d).trim(),t.slice(d+1).trim()];
  let vorn='',rest=t,m;
  while((m=/^([A-Za-zÄÖÜäöüß][\wÄÖÜäöüß.\-/&]*,?)\s+(?=\S)/.exec(rest))&&!bekanntesWort(m[1].replace(/,$/,''))){vorn+=(vorn?' ':'')+m[1];rest=rest.slice(m[0].length)}
  if(vorn){
    if(/^[-−–]\s/.test(rest))throw new Rechenfehler('Nach der Bezeichnung bitte einen Doppelpunkt; ein Abzug beginnt ohne Abstand: «−3 × …».');
    return [vorn.replace(/,$/,''),rest];
  }
  if((m=/^(.*[\d)²³°π])\s*(\(?\s*[A-Za-zÄÖÜäöüß][^\d+*×÷=/]*)$/.exec(t))){
    let [,vor,hinten]=m,w;
    while((w=/^\s*(m[²³]?|cm|mm|lfm|St|Stk|Stück|kg|t|€)(?=[\s(]|$)/i.exec(hinten))){vor+=' '+w[1];hinten=hinten.slice(w[0].length)}
    if(!hinten.trim()||/^\s*(x|mal)(?![A-Za-zÄÖÜäöüß])/i.test(hinten))return ['',t];
    const text=hinten.replace(/^[\s(]+|[\s)]+$/g,'');
    if(worte(text).some(x=>!bekanntesWort(x)))return [text,vor];
  }
  return ['',t];
}
/* Eine Zeile lesen und ausrechnen. → null (leer), {text,fehler} oder {text,formel,wert,excel,nurZahl}; wert ist kanonischer Text mit höchstens
   «stellen» Nachkommastellen, formel die Rechnung, wie sie gezeigt und gespeichert wird. */
function rechne(eing,stellen=3){
  const t=String(eing??'').replace(/[\u00a0\u202f\u2009\t]/g,' ').replace(/^\s*=\s*/,'').trim();
  if(!t)return null;
  if(t.length>RECHNUNG_MAX)return {text:'',fehler:'Die Rechnung ist zu lang; bitte auf mehrere Zeilen verteilen.'};
  let text='';
  try{
    let r;[text,r]=bezeichnungAb(t);
    // «12,5 x 2,75 = 34,38»: Was hinter dem Gleichheitszeichen steht, wird neu gerechnet.
    r=r.replace(/\s*=.*$/,'').trim();if(!r)return {text,fehler:'Hier fehlt die Rechnung.'};
    const x=gliedere(zeichen(r)),v=ausrechnen(x);return {text,formel:zeige(x),wert:feinText(v,stellen),excel:excel(x),nurZahl:x.a==='zahl'&&!x.e||x.a==='neg'&&x.x.a==='zahl'&&!x.x.e};
  }catch(e){if(e instanceof Rechenfehler)return {text,fehler:e.message};throw e}
}
// Mehrere Zeilen: jede gerundet, dann zusammengezählt; so geht die Liste auch auf dem Papier auf. Zeilen ohne Rechnung sind Überschriften.
const STELLEN=Object.freeze({menge:3,betrag:2,'kennwert.wert':4});
function rechenweg(zeilen,stellen=3){
  let summe=0n,fehler=0,rechnungen=0;
  const l=(Array.isArray(zeilen)?zeilen:[]).map(z=>{
    const text=String(z?.text??''),formel=String(z?.formel??'').trim();if(!formel)return {text,formel:'',wert:null};
    const r=rechne(formel,stellen);if(!r||r.fehler){fehler++;return {text,formel,wert:null,fehler:r?.fehler||'Hier fehlt die Rechnung.'}}
    rechnungen++;summe+=feinAus(r.wert);return {text,formel:r.formel,wert:r.wert,excel:r.excel,nurZahl:r.nurZahl};
  });
  return {zeilen:l,fehler,rechnungen,wert:rechnungen&&!fehler?feinText(summe,stellen):null};
}
/* Eingefügter Text, Zeile für Zeile, auch aus Excel (Zellen mit Tabulator getrennt): Text ist die Bezeichnung, Zahlen nebeneinander sind Anzahl, Länge,
   Breite, Höhe und werden malgenommen. Steht am Ende schon ihr Ergebnis, fällt es weg; sein Minus bleibt. → {zeilen:[{text,formel}], ungelesen} */
function zeilenAus(text,stellen=3){
  let ungelesen=0;const zeilen=[];
  for(const roh of String(text??'').split(/\r?\n/)){
    if(!roh.trim())continue;
    const zellen=roh.split('\t').map(x=>x.trim()).filter(Boolean),r=zellen.length===1?rechne(zellen[0],stellen):null;
    if(zellen.length===1){if(r&&!r.fehler)zeilen.push({text:r.text,formel:r.formel});else{const nurText=!/\d/.test(zellen[0]);if(!nurText)ungelesen++;zeilen.push({text:zellen[0].slice(0,200),formel:''})}continue}
    const worte=[],zahlen=[];let schlecht=false;
    for(const z of zellen){const n=rechne(z,6);if(n&&!n.fehler&&!n.text)zahlen.push(n);else if(/[A-Za-zÄÖÜäöüß]/.test(z)&&!zahlen.length)worte.push(z);else if(/^(St|Stk|Stück|m|m²|m³|m2|m3|kg|t|psch|lfm)\.?$/i.test(z))continue;else if(/[A-Za-zÄÖÜäöüß]/.test(z))worte.push(z);else schlecht=true}
    let l=zahlen;
    // Zweimal dieselbe Zahl: ein Quadrat oder ein Maß mit seinem Ergebnis? Das entscheidet ein Mensch.
    if(l.length===2&&l[0].wert===l[1].wert){ungelesen++;zeilen.push({text:zellen.join(' ').slice(0,200),formel:''});continue}
    if(l.length>2){const vor=l.slice(0,-1).reduce((a,x)=>teile(a*feinAus(x.wert),FEIN),FEIN),e=feinAus(l[l.length-1].wert),abs=x=>x<0n?-x:x;
      if(vor!==0n&&abs(abs(vor)-abs(e))*200n<=abs(vor)){l=l.slice(0,-1);if((vor<0n)!==(e<0n))l=[{...l[0],formel:'−'+(l[0].nurZahl?l[0].formel.replace(/^−/,''):'('+l[0].formel+')')},...l.slice(1)]}}
    const formel=l.map(x=>x.nurZahl||l.length===1?x.formel:'('+x.formel+')').join(' × '),p=formel?rechne(formel,stellen):null;
    if(schlecht||formel&&(!p||p.fehler))ungelesen++;
    zeilen.push({text:worte.join(' ').slice(0,200),formel:p&&!p.fehler?p.formel:''});
  }
  return {zeilen,ungelesen};
}

// ---------- Kostengruppen ----------
const KG=/^[1-8]\d\d$/;
function ebene(kg){if(!KG.test(String(kg)))return 0;return kg.endsWith('00')?1:kg.endsWith('0')?2:3}
function eltern(kg){const s=String(kg);return {e1:s[0]+'00',e2:s.slice(0,2)+'0',e3:ebene(s)===3?s:null}}
function katalogTitel(state,kg){
  const k=(state?.katalog||[]).find(x=>x.kg===String(kg));
  return k?.titel||'';
}

// ---------- Quartale (Kostenstand) ----------
const QUARTAL=/^(\d{4})-Q([1-4])$/;
function quartalIndex(q){const m=QUARTAL.exec(String(q||''));return m?Number(m[1])*4+Number(m[2])-1:null}
function quartalText(q){const m=QUARTAL.exec(String(q||''));return m?m[2]+'. Quartal '+m[1]:''}

// ---------- Kennwert und Herkunftskette ----------
function schalter(kw,name){const art=ARTEN[kw?.art];if(typeof kw?.[name]==='boolean')return kw[name];return !!art?.[name]}
function kennwertKette(kw,state){
  const schritte=[],hinweise=[];
  const wert=dezimal(kw?.wert);
  if(wert===undefined){hinweise.push('kennwert_ungueltig');return {nettoCent:null,schritte,hinweise}}
  if(wert===null){hinweise.push('kennwert_fehlt');return {nettoCent:null,schritte,hinweise}}
  let m=mikro(wert);
  const art=ARTEN[kw.art];
  schritte.push({art:'start',text:(art?.label||'Kennwert'),detail:kw.fundstelle||'',ergebnis:m});
  if(schalter(kw,'brutto')){
    const ust=mikro(dezimal(state?.ustProzent)??'19');
    const f=MIKRO+teile(ust,100n);
    m=durch(m,f);
    schritte.push({art:'ust',text:'ohne Umsatzsteuer',op:'÷',faktor:f,ergebnis:m});
  }
  const ziel=state?.kostenstand||'',von=kw.kostenstand||'';
  if(von&&ziel&&von!==ziel&&kw.indexieren!==false){
    const reihe=new Map();
    for(const x of state?.indizes||[]){const w=dezimal(x?.wert);if(quartalIndex(x?.quartal)!==null&&w&&mikro(w)>0n)reihe.set(x.quartal,w)}
    // Der letzte eingetragene Wert gilt für spätere, noch nicht veröffentlichte Quartale.
    const letzter=[...reihe.keys()].sort((a,b)=>quartalIndex(a)-quartalIndex(b)).pop()||null;
    const nimm=q=>reihe.has(q)?q:(letzter&&quartalIndex(q)!==null&&quartalIndex(q)>quartalIndex(letzter)?letzter:null);
    const qa=nimm(von),qn=nimm(ziel);
    if(qa&&qn){
      const f=durch(mikro(reihe.get(qn)),mikro(reihe.get(qa)));
      m=mal(m,f);
      const offen=[von,ziel].filter((q,i)=>(i?qn:qa)!==q);
      const schritt={art:'index',text:'Baupreisindex '+quartalText(von)+' → '+quartalText(ziel),op:'×',faktor:f,ergebnis:m};
      if(offen.length){
        schritt.vorlaeufig=letzter;
        schritt.detail=offen.map(quartalText).join(' und ')+' noch nicht veröffentlicht: gerechnet mit dem letzten Wert, '+quartalText(letzter)+' ('+zahl(reihe.get(letzter),1)+')';
        hinweise.push('index_vorlaeufig');
      }
      schritte.push(schritt);
    }else hinweise.push('index_fehlt');
  }
  if(schalter(kw,'regional')){
    const rf=dezimal(state?.regionalfaktor?.wert);
    if(rf&&mikro(rf)>0n){
      const f=mikro(rf);m=mal(m,f);
      schritte.push({art:'region',text:'Regionalfaktor',detail:state.regionalfaktor.fundstelle||'',op:'×',faktor:f,ergebnis:m});
    }else hinweise.push('regionalfaktor_fehlt');
  }
  if(schalter(kw,'zuschlag')){
    const z=dezimal(state?.zuschlag?.wert);
    if(z!==null&&z!==undefined){
      const f=MIKRO+teile(mikro(z),100n);m=mal(m,f);
      schritte.push({art:'zuschlag',text:'Zuschlag Gemeinkosten, Wagnis und Gewinn',detail:state.zuschlag.notiz||'',op:'×',faktor:f,ergebnis:m});
    }else hinweise.push('zuschlag_fehlt');
  }
  const nettoCent=centAusMikro(m);
  schritte.push({art:'ende',text:'In der Kostenberechnung',ergebnis:mikroAusCent(nettoCent)});
  return {nettoCent,schritte,hinweise};
}

// ---------- Menge aus dem Modell oder von Hand ----------
// Eine eingelesene Menge, die jemand ändert, gehört ab da ihm: Der nächste Import überschreibt sie nicht mehr, was im Modell steht, bleibt daneben
// stehen (modell: {menge, einheit, text}). Vor der Änderung aufrufen. → true, wenn sie bis eben aus dem Modell kam
function vonHand(p){
  if(!p?.import||p.modell||p.mengenquelle?.art!=='archicad')return false;
  p.modell={menge:p.menge??null,einheit:p.einheit||'m²',text:String(p.mengenquelle.text||'')};p.mengenquelle={art:'manuell',text:''};return true;
}
function ausModell(p){
  if(!p?.modell)return false;
  Object.assign(p,{menge:p.modell.menge,einheit:p.modell.einheit||p.einheit,mengenquelle:{art:'archicad',text:p.modell.text||''}});delete p.modell;
  if(p.rechenweg){delete p.rechenweg.menge;if(!Object.keys(p.rechenweg).length)delete p.rechenweg}
  return true;
}
// Steht im Modell etwas anderes als in der Position? → {menge, einheit, delta (Text oder null bei anderer Einheit)} oder null
function modellAnders(p){
  if(!p?.modell)return null;const m=dezimal(p.modell.menge),n=dezimal(p.menge),einheit=p.modell.einheit||'m²',gleicheEh=einheit===(p.einheit||'m²');
  if(m===null||m===undefined)return null;if(gleicheEh&&n!==null&&n!==undefined&&mikro(m)===mikro(n))return null;
  return {menge:m,einheit,delta:gleicheEh&&n!==null&&n!==undefined?textAusMikro(mikro(m)-mikro(n),3):null};
}

// ---------- Aufteilen ----------
// Die Pauschale eines Fachplaners, ein Angebot über mehrere Bauteile, ein Kennwert der 2. Ebene: Das Ganze steht in state.aufteilungen, jeder Teil ist eine
// gewöhnliche Position mit ausgerechnetem Betrag (oder Kennwert) und aufteilung = Kennung. Wer nur Positionen liest, muss davon nichts wissen.
//   {id, modus: betrag|menge, kg: Kostengruppe davor, betrag | kennwert:{wert}, rechenweg, teile:[{position, art: rest|prozent|betrag, wert}]}
// Menge, Einheit und Quelle sind bei allen Teilen dieselben. Der erste Teil behält die Kennung der Position von vorher: Der Import aus Archicad, eine
// Entscheidung oder ein Kostenvergleich, die auf sie zeigen, meinen das Ganze.
const GEMEINSAM=new Set(['modus','menge','einheit','mengenquelle.art','mengenquelle.text','kennwert.art','kennwert.fundstelle','kennwert.kostenstand','kennwert.brutto','kennwert.regional','kennwert.zuschlag','kennwert.indexieren']);
const kopie=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const mitKennung=(state,id)=>(state?.positionen||[]).find(p=>p?.id===id)||null;
const alsDezimal=x=>{const d=dezimal(x);return d===undefined?null:d};
/* Ein Ganzes auf Anteile verteilen: Prozent, fester Wert oder der Rest (höchstens einer). Ergeben die Prozente hundert, bekommt der größte Teil die Rundung.
   → {werte:[Text|null], offen: Text (was keinem Teil gehört, negativ: zu viel) oder null, wenn das Ganze fehlt, zuviel, rest: Index oder −1} */
function verteile(ganzes,anteile,stellen=2){
  const schritt=10n**BigInt(6-stellen),ein=x=>{const d=alsDezimal(x);return d===null?null:teile(mikro(d),schritt)},text=x=>x===null?null:textAusMikro(x*schritt,stellen);
  const l=Array.isArray(anteile)?anteile:[],g=ein(ganzes),rest=l.findIndex(x=>x?.art==='rest'),betrag=x=>x<0n?-x:x;
  const w=l.map((x,i)=>{if(i===rest||x?.art==='rest')return i===rest?null:0n;const z=x?.art==='prozent'?alsDezimal(x.wert):null;return x?.art==='prozent'?(g===null||z===null?null:teile(g*mikro(z),100n*MIKRO)):ein(x?.wert)});
  if(g===null)return {werte:w.map(text),offen:null,zuviel:false,rest};
  let offen=g-w.reduce((a,x)=>a+(x??0n),0n);
  if(rest>=0){w[rest]=offen;return {werte:w.map(text),offen:'0',zuviel:g<0n?offen>0n:offen<0n,rest}}
  const prozente=l.flatMap((x,i)=>x?.art==='prozent'&&w[i]!==null?[i]:[]),hundert=prozente.reduce((a,i)=>a+mikro(alsDezimal(l[i].wert)),0n);
  if(offen!==0n&&prozente.length&&w.every(x=>x!==null)&&(betrag(offen)<=BigInt(prozente.length)||prozente.length===l.length&&betrag(hundert-100n*MIKRO)<=MIKRO/100n)){
    w[prozente.reduce((a,i)=>betrag(w[i])>betrag(w[a])?i:a,prozente[0])]+=offen;offen=0n;
  }
  return {werte:w.map(text),offen:text(offen),zuviel:g<0n?offen>0n:offen<0n,rest};
}
// Die Aufteilung zu ihrer Kennung oder zur Kennung eines Teils.
function aufteilungVon(state,id){return id&&(state?.aufteilungen||[]).find(a=>a?.id===id||(a?.teile||[]).some(t=>t?.position===id))||null}
const teileVon=(state,a)=>(a?.teile||[]).flatMap((t,i)=>{const p=mitKennung(state,t?.position);return p?[{t,i,p}]:[]});
const ersterTeil=(state,a)=>teileVon(state,a)[0]?.p||null;
const ganzerWert=a=>alsDezimal(a?.modus==='betrag'?a.betrag:a?.kennwert?.wert);
/* Eine Aufteilung ausgerechnet, ohne etwas zu ändern. → {ganzes, stellen, offen, zuviel, passt, teile:[{i,p,art,wert,soll,prozent}]} */
function verteilt(state,a){
  const l=teileVon(state,a),g=ganzerWert(a),pauschal=a?.modus==='betrag',nach=(String(g??'').split('.')[1]||'').length,stellen=pauschal?2:Math.min(4,Math.max(2,nach));
  const v=verteile(g,l.map(x=>x.t),stellen);
  // Beim Kennwert wird jeder Teil nach Umsatzsteuer, Index und Faktoren auf den Cent gerundet; der Rest (oder größte Teil) nimmt auf, was dabei fehlt.
  if(!pauschal&&l.length>1&&v.offen==='0'&&!v.zuviel&&v.werte.every(x=>x!==null)){
    const kw=l[0].p.kennwert||{},netto=wert=>kennwertKette({...kw,wert},state).nettoCent,summe=netto(g),n=v.werte.map(netto);
    if(summe&&n.every(x=>x!==null)){
      const fehlt=summe-n.reduce((x,y)=>x+y,0n),i=v.rest>=0?v.rest:n.reduce((b,x,j)=>x>n[b]?j:b,0);
      if(fehlt!==0n){const wert=textAusMikro(teile(mikro(g)*(n[i]+fehlt),summe),4);if(netto(wert)===n[i]+fehlt)v.werte[i]=wert}
    }
  }
  const ist=p=>alsDezimal(pauschal?p.betrag:p.kennwert?.wert),spiel=pauschal?0n:20000n,gleich=(x,y)=>x===null||y===null?x===y:(d=>(d<0n?-d:d)<=spiel)(mikro(x)-mikro(y)),G=g===null?0:Number(g);
  const teile_=l.map((x,j)=>({i:x.i,p:x.p,art:x.t.art||'betrag',wert:alsDezimal(x.t.wert),soll:v.werte[j],prozent:G&&v.werte[j]!==null?Number(v.werte[j])/G*100:null}));
  return {ganzes:g,stellen,offen:v.offen,zuviel:v.zuviel,passt:teile_.every(x=>gleich(ist(x.p),x.soll)),teile:teile_};
}
// Die Werte der Teile neu ausrechnen und eintragen.
function rechneAufteilung(state,a){
  const v=verteilt(state,a);
  for(const x of v.teile)if(a.modus==='betrag')x.p.betrag=x.soll;else x.p.kennwert={...(x.p.kennwert||{}),wert:x.soll};
  return {...v,passt:true};
}
// Wer eine Angabe trägt: Was allen Teilen gemeinsam ist, steht beim ersten; alles andere bei der Position selbst.
function zustaendig(state,p,pfad){const a=p?.aufteilung&&GEMEINSAM.has(pfad)?aufteilungVon(state,p.id):null;return a&&ersterTeil(state,a)||p}
// Menge, Einheit, Quelle und Mengenermittlung von einem Teil auf die anderen übertragen und neu rechnen.
function gleichziehen(state,von){
  const a=aufteilungVon(state,von?.id);if(!a)return null;
  for(const {p} of teileVon(state,a)){
    if(p===von)continue;
    if(a.modus==='betrag'){p.kennwert=kopie(von.kennwert)||{};continue}
    p.kennwert={...(kopie(von.kennwert)||{}),wert:p.kennwert?.wert??null};
    Object.assign(p,{menge:von.menge??null,einheit:von.einheit||'m²',mengenquelle:kopie(von.mengenquelle)||{}});
    const {menge:_,...rest}=p.rechenweg||{};if(von.rechenweg?.menge?.length)rest.menge=kopie(von.rechenweg.menge);if(Object.keys(rest).length)p.rechenweg=rest;else delete p.rechenweg;
  }
  return rechneAufteilung(state,a);
}
// Der Verweis einer Entscheidung auf ihre Position, «<Kostenberechnung>:<Position>», in seine zwei Teile. Die Kennung der Position enthält selbst Doppelpunkte.
const bezug=ref=>{const t=String(ref??'').trim(),i=t.indexOf(':');return i<0?[t,'']:[t.slice(0,i),t.slice(i+1)]};
// Das Ganze als eine Position, wie sie ohne Aufteilung aussähe.
function ganzes(state,id){
  const a=aufteilungVon(state,id),p=a&&ersterTeil(state,a);if(!p)return null;
  const {aufteilung:_,...x}=kopie(p),kg=a.kg&&liegtUnter(String(p.kg),a.kg)?a.kg:String(p.kg||'');
  if(kg!==x.kg){if(!x.titel||x.titel===katalogTitel(state,x.kg))x.titel=katalogTitel(state,kg);Object.assign(x,{kg,element:''})}
  if(a.modus==='betrag')x.betrag=a.betrag??null;else x.kennwert={...(x.kennwert||{}),wert:a.kennwert?.wert??null};
  if(a.rechenweg)x.rechenweg={...(x.rechenweg||{}),...kopie(a.rechenweg)};
  return x;
}
// Das Ganze mit neuem Preis zurückschreiben (x aus ganzes()). → false, wenn die Position nicht aufgeteilt ist
function setzeGanzes(state,x){
  const a=aufteilungVon(state,x?.id),p=a&&ersterTeil(state,a);if(!p)return false;
  const feld=a.modus==='betrag'?'betrag':'kennwert.wert',weg=x.rechenweg?.[feld];
  if(a.modus==='betrag')a.betrag=x.betrag??null;else a.kennwert={wert:x.kennwert?.wert??null};
  if(weg?.length)a.rechenweg={[feld]:kopie(weg)};else delete a.rechenweg;
  p.kennwert=kopie(x.kennwert)||{};if(x.notiz!==undefined)p.notiz=x.notiz;gleichziehen(state,p);return true;
}
const einordnen=(state,p)=>{let nach=-1;state.positionen.forEach((x,i)=>{if(x.kg===p.kg)nach=i});if(nach>=0)state.positionen.splice(nach+1,0,p);else state.positionen.push(p)};
// Ein weiterer Teil: dieselbe Leistung in einer anderen Kostengruppe.
function teilDazu(state,a,{id,kg,titel='',art='betrag',wert=null}){
  const p=ersterTeil(state,a);if(!p)return null;
  const eigen=p.titel&&p.titel!==katalogTitel(state,p.kg)?p.titel:'';
  const n={id,kg:String(kg||''),titel:titel||eigen||katalogTitel(state,kg),gewerk:p.gewerk||'',ort:p.ort||'',element:'',bauteiltyp:p.bauteiltyp||'',...(p.aufbau?{aufbau:p.aufbau}:{}),notiz:'',modus:a.modus,kennwert:{},...(a.modus==='betrag'?{betrag:null}:{}),aufteilung:a.id};
  einordnen(state,n);a.teile.push({position:id,art,wert});gleichziehen(state,p);return n;
}
const klaerungenZu=(state,von,nach)=>{for(const k of Array.isArray(state.klaerungen)?state.klaerungen:[])if(k?.position===von)k.position=nach};
/* Aufheben: Aus den Teilen wird wieder eine Position mit dem ganzen Wert. → die Position */
function hebeAuf(state,id){
  const a=aufteilungVon(state,id);if(!a)return null;
  const l=teileVon(state,a),p=l[0]?.p,x=p&&ganzes(state,a.id);state.aufteilungen=state.aufteilungen.filter(y=>y!==a);if(!p)return null;
  for(const y of l.slice(1))klaerungenZu(state,y.p.id,p.id);
  const weg=new Set(l.slice(1).map(y=>y.p));state.positionen=state.positionen.filter(y=>!weg.has(y));
  delete p.aufteilung;return Object.assign(p,x);
}
/* Einen Teil herausnehmen: Das Ganze bleibt, der Rest nimmt seinen Betrag auf; ohne Rest wird der erste Teil zum Rest. Bleibt nur einer, ist es wieder eine
   Position. Geht der erste, übernimmt der nächste seine Kennung. → die Position, die den Betrag jetzt trägt */
function teilWeg(state,id){
  const a=aufteilungVon(state,id),l=a?teileVon(state,a):[],j=l.findIndex(x=>x.p.id===id);if(j<0)return null;
  a.teile=l.map(x=>x.t);let weg=l[j].p;
  if(j===0&&l.length>1){
    const erster=l[0].p,z=l[1].p;for(const k of ['kg','titel','ort','gewerk','element','notiz','status'])if(z[k]===undefined)delete erster[k];else erster[k]=z[k];
    klaerungenZu(state,erster.id,'');klaerungenZu(state,z.id,erster.id);a.teile[0]={...a.teile[1],position:erster.id};a.teile.splice(1,1);weg=z;
  }else a.teile.splice(j,1);
  state.positionen=state.positionen.filter(p=>p!==weg);
  if(a.teile.length<2){const p=mitKennung(state,a.teile[0]?.position);if(!p)return null;const kg=p.kg,titel=p.titel,element=p.element,x=hebeAuf(state,a.id);return Object.assign(x,{kg,titel,element})}
  if(!a.teile.some(t=>t.art==='rest'))a.teile[0]={position:a.teile[0].position,art:'rest'};
  rechneAufteilung(state,a);return mitKennung(state,a.teile.find(t=>t.art==='rest').position);
}
/* Eine Position (oder eine Aufteilung) auf diese Kostengruppen verteilen. Teile, deren Kostengruppe bleibt, behalten Bezeichnung und Kommentar.
   anteile: [{kg, titel, art, wert}], neueId(vorsatz). → die Aufteilung oder null */
function setzeAufteilung(state,id,anteile,{neueId}){
  let rest=0;const l=(Array.isArray(anteile)?anteile:[]).filter(x=>KG.test(String(x?.kg||''))).map(x=>x.art==='rest'&&rest++?{...x,art:'betrag',wert:null}:x);let a=aufteilungVon(state,id);const p=a?ersterTeil(state,a):mitKennung(state,id);if(!p||l.length<2)return null;
  if(!a){
    a={id:neueId('t:'),modus:p.modus==='betrag'?'betrag':'menge',kg:String(p.kg||''),teile:[{position:p.id,art:'rest'}]};
    const feld=a.modus==='betrag'?'betrag':'kennwert.wert';if(a.modus==='betrag')a.betrag=p.betrag??null;else a.kennwert={wert:p.kennwert?.wert??null};
    if(p.rechenweg?.[feld]){const {[feld]:weg,...andere}=p.rechenweg;a.rechenweg={[feld]:weg};if(Object.keys(andere).length)p.rechenweg=andere;else delete p.rechenweg}
    (state.aufteilungen=state.aufteilungen||[]).push(a);p.aufteilung=a.id;
  }
  // Zwei Teile dürfen dieselbe Kostengruppe haben: Jeder wird für sich wiedergefunden.
  const da=teileVon(state,a).slice(1).map(x=>x.p),nimm=kg=>{const i=da.findIndex(q=>String(q.kg)===String(kg));return i<0?null:da.splice(i,1)[0]},vorn=Math.max(0,l.findIndex(x=>String(x.kg)===String(p.kg))),erster=l[vorn],teil=(position,x)=>({position,art:['rest','prozent'].includes(x.art)?x.art:'betrag',...(x.art==='rest'?{}:{wert:alsDezimal(x.wert)})});
  if(String(p.kg)!==String(erster.kg)){if(!p.titel||p.titel===katalogTitel(state,p.kg))p.titel=katalogTitel(state,erster.kg);Object.assign(p,{kg:String(erster.kg),element:''})}
  if(erster.titel)p.titel=erster.titel;
  a.teile=[teil(p.id,erster)];
  for(const x of l.filter((_,i)=>i!==vorn)){
    const alt=nimm(x.kg);if(alt){if(x.titel)alt.titel=x.titel;a.teile.push(teil(alt.id,x))}
    else teilDazu(state,a,{id:neueId('p:'),kg:String(x.kg),titel:x.titel||'',...teil('',x)});
  }
  const weg=new Set(da);for(const x of weg)klaerungenZu(state,x.id,p.id);if(weg.size)state.positionen=state.positionen.filter(x=>!weg.has(x));
  gleichziehen(state,p);return a;
}
// Der Stand mit jeder Aufteilung als einer Position (aufgeteilt: ihre Kostengruppen): zum Vergleich zweier Stände. Was nicht aufgeht oder zum Teil entfällt, bleibt, wie es ist.
function zusammen(state){
  const statt=new Map(),weg=new Set(),fertig=new Set();
  for(const a of state?.aufteilungen||[]){
    const v=verteilt(state,a);if(v.teile.length<2||!v.passt||v.offen!=='0'||v.teile.some(x=>x.p.status==='entfaellt'||kette(String(x.p.kg||'')).some(k=>state.gruppen?.[k]?.status==='entfaellt')))continue;
    const [erster,...andere]=v.teile;statt.set(erster.p.id,{...ganzes(state,a.id),aufgeteilt:v.teile.map(x=>String(x.p.kg)),teile:v.teile.map(x=>x.p.id)});for(const x of andere)weg.add(x.p.id);fertig.add(a);
  }
  return statt.size?{...state,positionen:state.positionen.filter(p=>!weg.has(p.id)).map(p=>statt.get(p.id)||p),aufteilungen:state.aufteilungen.filter(a=>!fertig.has(a))}:state;
}
// «20 % von 60.000,00 €», «Rest von 60.000,00 €», «Teil von 650,00 €/m²»; mit den anderen Kostengruppen: «… (mit KG 422, 423)».
function anteilText(state,id,{mit=false}={}){
  const a=aufteilungVon(state,id),v=a&&verteilt(state,a),x=v?.teile.find(t=>t.p.id===id);if(!x)return '';
  const g=v.ganzes===null?'einem Ganzen ohne Betrag':a.modus==='betrag'?euro(centAusMikro(mikro(v.ganzes)),{nachkomma:true}):preisText(v.ganzes)+' €/'+(x.p.einheit||'m²'),andere=v.teile.filter(t=>t!==x).map(t=>t.p.kg||'–');
  return (x.art==='rest'?'Rest von ':x.art==='prozent'&&x.wert!==null?zahl(x.wert,2)+' % von ':'Teil von ')+g+(mit&&andere.length?' (mit KG '+andere.join(', ')+')':'');
}
const preisText=x=>new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:4}).format(Number(x));

// ---------- Position ----------
function position(pos,state){
  const kg=String(pos?.kg||'');
  const r={id:pos?.id,kg,ebene:ebene(kg),status:'offen',betragCent:null,kennwertCent:null,kette:null,fehlt:[],hinweise:[]};
  if(!KG.test(kg))r.fehlt.push('kg');
  if(pos?.status==='entfaellt'){r.status='entfaellt';r.betragCent=0n;return r}
  const kw=pos?.kennwert||{};
  const art=ARTEN[kw.art];
  if(!art)r.fehlt.push('quelle');
  else if(art.fundstelle&&!String(kw.fundstelle||'').trim())r.fehlt.push('fundstelle');
  if(pos?.modus==='betrag'){
    const b=dezimal(pos.betrag);
    if(b===null||b===undefined)r.fehlt.push('betrag');
    else r.betragCent=centAusMikro(mikro(b));
  }else{
    const menge=dezimal(pos?.menge);
    if(menge===null||menge===undefined)r.fehlt.push('menge');
    if(!MENGENQUELLEN[pos?.mengenquelle?.art])r.fehlt.push('mengenquelle');
    const kette=kennwertKette(kw,state);r.kette=kette;r.kennwertCent=kette.nettoCent;
    r.hinweise.push(...kette.hinweise.filter(h=>Object.prototype.hasOwnProperty.call(HINWEIS_TEXT,h)));
    if(kette.nettoCent===null)r.fehlt.push('kennwert');
    if(menge!==null&&menge!==undefined&&kette.nettoCent!==null)r.betragCent=teile(mikro(menge)*kette.nettoCent,MIKRO);
  }
  if(pos?.ausImportEntfernt)r.hinweise.push('nicht_mehr_im_modell');
  // Was gilt, ist die Zahl; ihr Rechenweg muss sie ergeben, sonst hat sie jemand an ihm vorbei geändert.
  for(const feld of pos?.modus==='betrag'?['betrag']:['menge','kennwert.wert']){
    const weg=pos?.rechenweg?.[feld];if(!weg?.length)continue;const w=rechenweg(weg,STELLEN[feld]).wert,z=dezimal(feld==='kennwert.wert'?kw.wert:pos[feld]);
    if(w!==null&&(z===null||z===undefined||mikro(w)!==mikro(z)))r.hinweise.push('rechenweg_passt_nicht');
  }
  r.status=r.fehlt.length?'offen':'vollstaendig';
  return r;
}

// ---------- Ganze Kostenberechnung ----------
// Die Gliederung kommt aus dem Stand (Katalog). Jede KG ohne Unter-KG im Katalog ist ein Blatt und hat einen Stand:
//   vollstaendig  Positionen vollständig belegt      offen      Positionen mit Lücken
//   entfaellt     als «entfällt» markiert (auch über eine Eltern-KG) oder alle Positionen entfallen
//   enthalten     in einer Pauschale der Eltern-KG enthalten (z. B. Kostenbeitrag für KG 410 im Ganzen)
//   leer          noch nicht entschieden            frei       optional (im Katalog so markiert) und leer
// Vollständig ist die Kostenberechnung erst, wenn kein Blatt mehr leer oder offen ist.
// Kürzel eines Gewerks (GW) wie im Büro-Excel: BM, PU, MA …; leer heißt «ohne Gewerk».
function gewerkKurz(x){return String(x??'').trim().toUpperCase().replace(/\s+/g,'').slice(0,8)}
function kette(kg){const {e1,e2,e3}=eltern(kg);return [e1,e2,e3].filter((x,i,a)=>x&&a.indexOf(x)===i&&ebene(x)<=ebene(kg))}
function liegtUnter(blatt,knoten){
  if(blatt===knoten)return false;
  const e=ebene(knoten);
  return e===1?blatt[0]===knoten[0]:e===2?ebene(blatt)===3&&blatt.slice(0,2)===knoten.slice(0,2):false;
}
function berechne(state){
  if(!state||state.schema!==SCHEMA)throw new TypeError('Unbekannter Stand der Kostenberechnung');
  const markiert=state.gruppen||{};
  const katalog=(state.katalog||[]).filter(k=>KG.test(String(k.kg)));
  const ersteEbene=katalog.filter(k=>ebene(k.kg)===1).map(k=>k.kg);
  const knoten=new Map();
  const knotenFuer=kg=>{if(!knoten.has(kg))knoten.set(kg,{kg,ebene:ebene(kg),bekanntCent:0n,offen:0,anzahl:0,entfaellt:0,direkt:0,herkunft:{}});return knoten.get(kg)};
  for(const k of katalog)knotenFuer(k.kg);
  const entfaelltMarkiert=kg=>kette(kg).some(x=>markiert[x]?.status==='entfaellt');
  // Vom Muster vorbelegt und unverändert (24.11.2026; Gari: eine neue Kostenberechnung zeigte 14 % geklärt, ohne dass
  // etwas geklärt war): ein solches «entfällt» zählt in der Vollständigkeit nicht mit, weder geklärt noch zu klären.
  // Wer die Kostengruppe bearbeitet oder bestätigt, entscheidet sie für das Projekt; dann zählt sie.
  const vorbelegtMarkiert=kg=>{const m=kette(kg).filter(x=>markiert[x]?.status==='entfaellt');return m.length>0&&m.every(x=>markiert[x].vorbelegt===true)};
  const positionen=[];
  let bekannt=0n,offenPos=0,anzahl=0;
  const herkunft={};
  // Aufteilungen: Was keinem Teil gehört, fehlt in der Summe; darum ist der erste Teil dann offen.
  const aufteilungen=new Map(),bei=new Map();
  for(const a of Array.isArray(state.aufteilungen)?state.aufteilungen:[]){const v=verteilt(state,a);if(!v.teile.length)continue;aufteilungen.set(a.id,v);bei.set(v.teile[0].p.id,v)}
  for(const pos of state.positionen||[]){
    const r=position(pos,state);positionen.push(r);
    const v=bei.get(pos?.id);if(v&&r.status!=='entfaellt'){if(v.zuviel||v.offen!==null&&v.offen!=='0'){r.fehlt.push('aufteilung');r.status='offen'}if(!v.passt)r.hinweise.push('aufteilung_passt_nicht')}
    if(!KG.test(r.kg))continue;
    r.ausgeschlossen=entfaelltMarkiert(r.kg);
    if(r.ausgeschlossen)continue;
    const art=pos.kennwert?.art||'ohne';
    for(const kg of kette(r.kg)){
      const k=knotenFuer(kg);k.anzahl++;
      if(r.status==='offen')k.offen++;
      if(r.status==='entfaellt')k.entfaellt++;
      else if(kg===r.kg)k.direkt++;
      if(r.betragCent!==null){k.bekanntCent+=r.betragCent;k.herkunft[art]=(k.herkunft[art]||0n)+r.betragCent}
    }
    anzahl++;if(r.status==='offen')offenPos++;
    if(r.betragCent!==null){bekannt+=r.betragCent;herkunft[art]=(herkunft[art]||0n)+r.betragCent}
  }
  // Elemente (Gruppen von Positionen in einer KG, etwa «WDVS + Putz») und Gewerke (Kürzel der Vergabeeinheit, GW):
  // nur Summen über dieselben Positionen. Die Gliederung nach DIN 276 bleibt die Rechengrundlage, beide Sichten ergeben dieselbe Summe.
  const elementIds=new Set((state.elemente||[]).map(e=>e&&e.id).filter(Boolean));
  const elemente=new Map(),gewerke=new Map();
  const summeIn=(map,key)=>{if(!map.has(key))map.set(key,{bekanntCent:0n,anzahl:0,offen:0});return map.get(key)};
  (state.positionen||[]).forEach((pos,i)=>{
    const r=positionen[i];if(!r||!KG.test(r.kg)||r.ausgeschlossen)return;
    r.element=elementIds.has(pos?.element)?pos.element:null;r.gewerk=gewerkKurz(pos?.gewerk);
    const ziele=[summeIn(gewerke,r.gewerk)];if(r.element)ziele.push(summeIn(elemente,r.element));
    for(const z of ziele){z.anzahl++;if(r.status==='offen')z.offen++;if(r.betragCent!==null)z.bekanntCent+=r.betragCent}
  });
  // Blätter und ihr Stand.
  const hatKinder=new Set();
  for(const k of katalog){const e=ebene(k.kg);if(e>=2)hatKinder.add(k.kg[0]+'00');if(e===3)hatKinder.add(k.kg.slice(0,2)+'0')}
  const optional=new Set(katalog.filter(k=>k.optional).map(k=>k.kg));
  const pauschalDarueber=kg=>kette(kg).some(x=>x!==kg&&(knoten.get(x)?.direkt||0)>0);
  const blaetter=new Map();
  for(const k of katalog){
    if(hatKinder.has(k.kg))continue;
    const n=knoten.get(k.kg);let s;
    if(entfaelltMarkiert(k.kg))s='entfaellt';
    else if(n.anzahl>0)s=n.offen?'offen':(n.entfaellt===n.anzahl?'entfaellt':'vollstaendig');
    else if(pauschalDarueber(k.kg))s='enthalten';
    else s=optional.has(k.kg)?'frei':'leer';
    blaetter.set(k.kg,s);
  }
  const vorbelegt=new Set([...blaetter].filter(([kg,s])=>s==='entfaellt'&&vorbelegtMarkiert(kg)).map(([kg])=>kg));
  const zaehle=(s,kg)=>s==='frei'||vorbelegt.has(kg)?[0,0,0]:(s==='leer'||s==='offen')?[1,0,1]:[1,1,0]; // [zählt, geklärt, zu klären]
  for(const n of knoten.values()){
    if(blaetter.has(n.kg)){
      const [g,k,z]=zaehle(blaetter.get(n.kg),n.kg);n.blatt=true;n.status=blaetter.get(n.kg);n.kgGesamt=g;n.geklaert=k;n.zuKlaeren=z;
      n.vorbelegt=vorbelegt.has(n.kg)?1:0;continue;
    }
    let g=0,k=0,z=0,entf=0,alle=0,vb=0;
    for(const [b,s] of blaetter){if(!liegtUnter(b,n.kg))continue;const [a,c,d]=zaehle(s,b);g+=a;k+=c;z+=d;
      if(s!=='frei')alle++;if(s==='entfaellt')entf++;if(vorbelegt.has(b))vb++}
    n.blatt=false;n.kgGesamt=g;n.geklaert=k;n.zuKlaeren=z;n.vorbelegt=vb;
    // Trägt die Gruppe selbst eine Pauschale und sind nur ihre Unter-KG entfallen, entfällt sie nicht (23.12.2026: Ihr Betrag zählte in der
    // Summe, in der Gliederung stand «entfällt»).
    n.status=markiert[n.kg]?.status==='entfaellt'||(alle>0&&entf===alle&&n.anzahl===n.entfaellt)?'entfaellt':(z||n.offen?'offen':(g||n.anzahl?'vollstaendig':'leer'));
  }
  const leer=[...blaetter].filter(([,s])=>s==='leer').map(([kg])=>kg);
  let geklaert=0,zuKlaeren=0;
  for(const [b,s] of blaetter){const [,k,z]=zaehle(s,b);geklaert+=k;zuKlaeren+=z}
  const vollstaendig=offenPos===0&&zuKlaeren===0&&(anzahl>0||geklaert>0);
  const ust=mikro(dezimal(state.ustProzent)??'19');
  const ustCent=teile(bekannt*ust,100n*MIKRO);
  // Kennzahlen: Bauwerk = KG 300 + KG 400.
  const bauwerk=(knoten.get('300')?.bekanntCent||0n)+(knoten.get('400')?.bekanntCent||0n);
  const bezug=name=>{const d=dezimal(state.bezug?.[name]);return d&&mikro(d)>0n?mikro(d):null};
  const je=(cent,m)=>m?teile(cent*MIKRO,m):null;
  // Vergleich mit der Kostenschätzung, je KG der 1. Ebene.
  const vergleich=ersteEbene.map(kg=>{
    const ksText=dezimal(state.kostenschaetzung?.[kg]);
    const ks=ksText===null||ksText===undefined?null:centAusMikro(mikro(ksText));
    const kb=knoten.get(kg)?.bekanntCent||0n;
    const delta=ks===null?null:kb-ks;
    return {kg,ksCent:ks,kbCent:kb,deltaCent:delta,deltaProzent:(ks&&ks!==0n)?Number(teile(delta*10000n,ks))/100:null,
      ursache:String(state.ursachen?.[kg]||''),entfaellt:knoten.get(kg)?.status==='entfaellt'};
  });
  const ksSumme=vergleich.some(v=>v.ksCent!==null)?vergleich.reduce((s,v)=>s+(v.ksCent||0n),0n):null;
  const vorgabeText=dezimal(state.kostenvorgabe);
  const vorgabe=vorgabeText===null||vorgabeText===undefined?null:centAusMikro(mikro(vorgabeText));
  // Fortschritt: geklärte Kostengruppen; ohne Katalog ersatzweise die Positionen.
  let erledigt=geklaert,gesamtZahl=geklaert+zuKlaeren;
  if(!blaetter.size){erledigt=positionen.filter(p=>!p.ausgeschlossen&&p.status!=='offen').length;gesamtZahl=positionen.filter(p=>!p.ausgeschlossen).length}
  const ergebnis={
    schema:'tba.office.kostenberechnung.ergebnis.v1',
    positionen,knoten,blaetter,elemente,gewerke,aufteilungen,
    gesamt:{bekanntCent:bekannt,gesamtCent:vollstaendig?bekannt:null,offen:offenPos+leer.length,offenePositionen:offenPos,ohneAnsatz:leer.length,anzahl,vollstaendig},
    ustCent,bruttoCent:bekannt+ustCent,
    vollstaendigkeit:{erledigt,gesamt:gesamtZahl,prozent:gesamtZahl?Math.floor(erledigt*100/gesamtZahl):0,nachKg:blaetter.size>0,vorbelegt:vorbelegt.size},
    kennzahlen:{bauwerkCent:bauwerk,jeBGF:je(bauwerk,bezug('BGF')),jeBRI:je(bauwerk,bezug('BRI'))},
    herkunft,
    vergleich,ksSummeCent:ksSumme,deltaSummeCent:ksSumme===null?null:bekannt-ksSumme,
    vorgabe:{cent:vorgabe,differenzCent:vorgabe===null?null:bekannt-vorgabe}
  };
  ergebnis.fehlt=wasFehlt(state,ergebnis,leer);
  return ergebnis;
}

// Paare, bei denen die Bekleidung meist im Aufbau steckt und leicht vergessen wird.
const PAARE=Object.freeze([
  {wenn:['331','332'],dann:['335','336']},
  {wenn:['341','342'],dann:['345']},
  {wenn:['361'],dann:['363','364']}
]);
const HINWEIS_TEXT=Object.freeze({
  index_fehlt:'Baupreisindex für einen Kostenstand fehlt',
  index_vorlaeufig:'Baupreisindex für den Kostenstand noch nicht veröffentlicht, gerechnet mit dem letzten Wert',
  regionalfaktor_fehlt:'Regionalfaktor fehlt (BKI-Werte sind Bundesdurchschnitt)',
  zuschlag_fehlt:'Zuschlag für Gemeinkosten, Wagnis und Gewinn fehlt',
  nicht_mehr_im_modell:'nicht mehr im Archicad-Modell',
  rechenweg_passt_nicht:'Der Rechenweg ergibt einen anderen Wert als der eingetragene',
  aufteilung_passt_nicht:'Die Teile der Aufteilung ergeben nicht den Gesamtwert'
});
const FEHLT_TEXT=Object.freeze({kg:'Kostengruppe',quelle:'Quelle',fundstelle:'Fundstelle',betrag:'Betrag',menge:'Menge',
  mengenquelle:'Herkunft der Menge',kennwert:'Kennwert',aufteilung:'Aufteilung'});

const FEHLT_REIHE=['kg','menge','betrag','kennwert','mengenquelle','quelle','fundstelle'];
function fehltText(fehlt){
  const t=[...fehlt].sort((a,b)=>FEHLT_REIHE.indexOf(a)-FEHLT_REIHE.indexOf(b)).map(f=>FEHLT_TEXT[f]||f);
  if(t.length===1)return t[0]+' fehlt';
  return t.slice(0,-1).join(', ')+' und '+t[t.length-1]+' fehlen';
}
// «5.000,00 € sind noch keiner Kostengruppe zugeordnet» oder «Die Anteile ergeben 2.000,00 € mehr als das Ganze»
function aufteilungFehlt(v,pos){
  const minus=v.teile.find(x=>x.art==='rest')?.soll,x=v.zuviel?(v.offen!=='0'?v.offen:minus):v.offen,t=x===null||x===undefined?'':(pos?.modus==='betrag'?euro(centAusMikro(mikro(x.replace(/^-/,''))),{nachkomma:true}):preisText(x.replace(/^-/,''))+' €/'+(pos?.einheit||'m²'));
  return v.zuviel?'Die Anteile ergeben '+t+' mehr als das Ganze':t+' sind noch keiner Kostengruppe zugeordnet';
}
const GRUNDLAGE=new Set(['index_fehlt','index_vorlaeufig','regionalfaktor_fehlt','zuschlag_fehlt']);
function wasFehlt(state,e,leer){
  const liste=[],grundlagen=new Map();
  const name=kg=>'KG '+kg+(katalogTitel(state,kg)?' '+katalogTitel(state,kg):'');
  // Kostengruppen ohne Ansatz, je Eltern-KG zusammengefasst.
  const jeEltern=new Map();
  for(const kg of leer){const p=ebene(kg)===3?kg.slice(0,2)+'0':kg[0]+'00';if(!jeEltern.has(p))jeEltern.set(p,[]);jeEltern.get(p).push(kg)}
  for(const [p,kgs] of jeEltern)liste.push({art:'leer',schwere:'hoch',kg:p,kgs,
    text:name(p)+': '+(kgs.length===1?'KG '+kgs[0]:kgs.join(', '))+' ohne Ansatz'});
  // Pauschale und Einzelpositionen in derselben KG zugleich. Teile einer Aufteilung sind kein Doppel: Der Rest steht noch oben, der Anteil schon unten.
  const teilVon=new Map([...e.aufteilungen].flatMap(([id,v])=>v.teile.map(x=>[x.p.id,id])));
  for(const k of e.knoten.values()){
    if(k.ebene===3||!k.direkt||!(k.anzahl-k.entfaellt-k.direkt>0))continue;
    const hier=new Set(e.positionen.filter(p=>!p.ausgeschlossen&&p.status!=='entfaellt'&&(p.kg===k.kg||liegtUnter(p.kg,k.kg))).map(p=>teilVon.get(p.id)||''));
    if(hier.size>1||hier.has(''))liste.push({art:'doppelt',schwere:'hoch',kg:k.kg,
      text:name(k.kg)+': Pauschale und Positionen in den Unter-Kostengruppen zugleich – doppelt gezählt?'});
  }
  for(const p of e.positionen){
    if(p.ausgeschlossen)continue;
    const pos=(state.positionen||[]).find(x=>x.id===p.id)||{};
    const titel=pos.titel||katalogTitel(state,p.kg)||'';
    if(p.status==='offen'){
      const fehlt=p.fehlt.filter(f=>f!=='aufteilung'),v=p.fehlt.length>fehlt.length?e.aufteilungen.get(pos.aufteilung):null,wo='KG '+p.kg+(titel?' '+titel:'')+(pos.bauteiltyp?' · '+pos.bauteiltyp:'')+': ';
      if(fehlt.length)liste.push({art:'position',schwere:'hoch',kg:p.kg,positionId:p.id,text:wo+fehltText(fehlt)});
      if(v)liste.push({art:'position',schwere:'hoch',kg:p.kg,positionId:p.id,text:wo+aufteilungFehlt(v,pos)});
    }
    for(const h of [...new Set(p.hinweise)]){
      if(GRUNDLAGE.has(h)){grundlagen.set(h,(grundlagen.get(h)||0)+1);continue}
      liste.push({art:'hinweis',schwere:'info',kg:p.kg,positionId:p.id,code:h,
        text:'KG '+p.kg+(pos.bauteiltyp?' · '+pos.bauteiltyp:'')+': '+(HINWEIS_TEXT[h]||h)});
    }
  }
  // Fehlende Grundlagen (Index, Regionalfaktor, Zuschlag) einmal nennen, mit der Zahl der betroffenen Positionen.
  for(const [h,n] of grundlagen)liste.push({art:'grundlage',schwere:h==='index_vorlaeufig'?'info':'hoch',code:h,anzahl:n,
    text:HINWEIS_TEXT[h]+': betrifft '+n+(n===1?' Position':' Positionen')});
  const mitWert=new Set(e.positionen.filter(p=>!p.ausgeschlossen&&p.betragCent!==null&&p.status!=='entfaellt').map(p=>p.kg));
  const vorhanden=new Set(e.positionen.filter(p=>!p.ausgeschlossen).map(p=>p.kg));
  const entschieden=kg=>{const s=e.knoten.get(kg)?.status;return s==='entfaellt'||s==='enthalten'};
  for(const paar of PAARE){
    if(paar.wenn.some(k=>mitWert.has(k))&&!paar.dann.some(k=>vorhanden.has(k)||entschieden(k)))
      liste.push({art:'paar',schwere:'info',kg:paar.dann[0],
        text:paar.wenn.filter(k=>mitWert.has(k)).map(k=>'KG '+k).join(' und ')+' ohne '+paar.dann.map(k=>'KG '+k).join(' oder ')+': Bekleidung vergessen?'});
  }
  if(!dezimal(state.bezug?.BGF))liste.push({art:'bezug',schwere:'info',text:'BGF fehlt: ohne sie keine Kennzahl €/m² BGF'});
  if(e.ksSummeCent===null)liste.push({art:'vergleich',schwere:'info',text:'Kostenschätzung zum Vergleich fehlt'});
  for(const v of e.vergleich){
    if(v.entfaellt||v.deltaCent===null)continue;
    const abs=v.deltaCent<0n?-v.deltaCent:v.deltaCent;
    if((Math.abs(v.deltaProzent??0)>=5||abs>=1000000n)&&!v.ursache.trim())
      liste.push({art:'ursache',schwere:'hoch',kg:v.kg,text:name(v.kg)+': Abweichung zur Kostenschätzung ohne Ursache'});
  }
  return liste;
}

// Vorschlag für ein Aufbau-Rezept: welche KG der 3. Ebene eine Archicad-Menge meist mitträgt.
function rezeptVorschlag(kg){
  const s=String(kg);
  const map={'331':[['331','1'],['335','1'],['336','1']],'332':[['332','1'],['335','1'],['336','1']],
    '341':[['341','1'],['345','2']],'342':[['342','1'],['345','2']],'361':[['361','1'],['363','1'],['364','1']]};
  return (map[s]||[[s,'1']]).map(([k,faktor])=>({kg:k,faktor}));
}

// ---------- Anzeige ----------
const fmt0=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0});
function euro(cent,{nachkomma=false,vorzeichen=false}={}){
  if(cent===null||cent===undefined)return '–';
  const c=BigInt(cent);const neg=c<0n;const x=neg?-c:c;
  let txt;
  if(nachkomma){txt=fmt0.format(Number(x/100n))+','+String(x%100n).padStart(2,'0')}
  else txt=fmt0.format(Number(teile(x,100n)));
  return (neg?'−':(vorzeichen&&c>0n?'+':''))+txt+' €';
}
function zahl(text,stellen=2){
  const d=typeof text==='bigint'?textAusMikro(text):dezimal(text);
  if(d===null||d===undefined)return '';
  return new Intl.NumberFormat('de-DE',{maximumFractionDigits:stellen}).format(Number(d));
}
function prozent(p,{vorzeichen=false}={}){
  if(p===null||p===undefined||!Number.isFinite(p))return '–';
  return (p<0?'−':(vorzeichen&&p>0?'+':''))+new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(Math.abs(p))+' %';
}

return Object.freeze({SCHEMA,ARTEN,MENGENQUELLEN,EINHEITEN,PAARE,STELLEN,dezimal,eingabe,rechne,rechenweg,zeilenAus,mikro,textAusMikro,centAusMikro,teile,
  verteile,verteilt,aufteilungVon,ersterTeil,zustaendig,rechneAufteilung,gleichziehen,ganzes,bezug,setzeGanzes,setzeAufteilung,teilDazu,teilWeg,hebeAuf,zusammen,anteilText,aufteilungFehlt,
  ebene,eltern,kette,liegtUnter,gewerkKurz,katalogTitel,quartalIndex,quartalText,kennwertKette,vonHand,ausModell,modellAnders,position,berechne,rezeptVorschlag,euro,zahl,prozent});
});
