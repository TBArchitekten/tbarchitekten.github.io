// Termine und Fristen in einem Entwurf erkennen (05.12.2026). Gari zur Entwurfskarte: «porque no me preguntó si
// quiero que lo agregue al calendario?» – und am 05.12. «Botón sí»: unter der Karte zeigt die App selbst einen Knopf,
// wenn der Entwurf einen Tag (und eine Uhrzeit) nennt; das hängt nicht mehr davon ab, ob das Modell daran denkt.
// Nur was im Text steht, auf Deutsch oder Spanisch: «Freitag um 10 Uhr», «am 12.12. von 14 bis 15:30 Uhr»,
// «morgen 9:00», «el viernes a las 10», «bis 15. Dezember». Der Knopf zeigt immer das ausgerechnete Datum, damit man
// vor dem Tippen sieht, was eingetragen wird. Ohne DOM, damit es in Node getestet werden kann.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TBA_TERMIN_ERKENNEN=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const WOCHENTAGE={sonntag:0,montag:1,dienstag:2,mittwoch:3,donnerstag:4,freitag:5,samstag:6,
    domingo:0,lunes:1,martes:2,'miércoles':3,miercoles:3,jueves:4,viernes:5,'sábado':6,sabado:6};
  const MONATE={januar:1,'jänner':1,jan:1,februar:2,feb:2,'märz':3,'mär':3,maerz:3,april:4,apr:4,mai:5,juni:6,jun:6,juli:7,jul:7,
    august:8,aug:8,september:9,sep:9,sept:9,oktober:10,okt:10,november:11,nov:11,dezember:12,dez:12,
    enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
  const KURZ=['So','Mo','Di','Mi','Do','Fr','Sa'];
  const WT='montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo';
  const MON=Object.keys(MONATE).sort((a,b)=>b.length-a.length).join('|');
  // Tagesangaben: numerisch, mit Monatsnamen, Wochentag, morgen/übermorgen, mañana/pasado mañana, heute/hoy.
  const TAG=new RegExp(
    '(\\d{1,2})\\.\\s?(\\d{1,2})\\.(\\d{2,4})?(?!\\d)'+               // 12.12. / 12.12.2026
    '|(\\d{1,2})\\.\\s?('+MON+')\\.?(?:\\s+(\\d{4}))?(?![a-zäöü])'+      // 12. Dezember (2026)
    '|(\\d{1,2})\\s+de\\s+('+MON+')(?:\\s+de\\s+(\\d{4}))?(?![a-zñ])'+   // 12 de diciembre (de 2026)
    '|(?<![a-zäöüß])('+WT+')(?![a-zäöüß])'+                             // Freitag / viernes
    '|(?<![a-zäöüß])(übermorgen|pasado\\s+mañana)(?![a-zäöüß])'+
    // «Guten Morgen», «am Morgen», «heute Morgen», «por la mañana», «esta mañana» sind Tageszeiten, kein Datum.
    '|(?<![a-zäöüß]|guten\\s|am\\s|heute\\s|jeden\\s|den\\s|la\\s|esta\\s|cada\\s)(morgen|mañana)(?![a-zäöüß])'+
    '|(?<![a-zäöüß])(heute|hoy)(?![a-zäöüß])','giu');
  const UHR='(?:um\\s+|ab\\s+|gegen\\s+|von\\s+|a\\s+las?\\s+|sobre\\s+las?\\s+|desde\\s+las?\\s+|de\\s+)?';
  const ZEIT=new RegExp(UHR+'(\\d{1,2})(?:[:.](\\d{2}))?\\s*(uhr|h\\b)?'+
    '(?:\\s*(?:–|-|bis|a|hasta)\\s*(?:las?\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(uhr|h\\b)?)?','giu');
  const FRIST=/(?:\bbis(?:\s+(?:zum|spätestens|zu[mr]?|einschließlich))?|spätestens(?:\s+(?:am|bis))?|\bhasta(?:\s+el)?|a\s+más\s+tardar(?:\s+el)?|\bvor)\s*(?:dem\s+|den\s+|kommenden\s+|nächsten\s+|el\s+|próximo\s+)?$/iu;

  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const tag0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
  const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
  function gueltig(y,m,d){const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d?x:null}
  function jahr(y,m,d,ref){
    if(y!==undefined&&y!==null&&y!==''){let n=Number(y);if(n<100)n+=2000;return gueltig(n,m,d)}
    const dieses=gueltig(ref.getFullYear(),m,d);if(!dieses)return null;
    // «am 3.1.» Ende Dezember meint das nächste Jahr.
    return dieses<plus(ref,-7)?gueltig(ref.getFullYear()+1,m,d):dieses;
  }

  // Uhrzeit gleich nach dem Tag (oder kurz davor, «um 10 Uhr am Freitag»), in derselben Zeile und demselben Satz.
  function zeitBei(text,von,bis){
    const satzEnde=i=>{const m=/[\n!?]|\.\s+(?=[A-ZÄÖÜ¿¡])/u.exec(text.slice(i));return m?i+m.index:text.length};
    const nach=text.slice(bis,Math.min(satzEnde(bis),bis+45));
    const vor=text.slice(Math.max(0,von-28),von).split(/[\n!?]/).pop();
    for(const [stück,vorn] of [[nach,false],[vor,true]]){
      ZEIT.lastIndex=0;let m;
      while((m=ZEIT.exec(stück))){
        const h=Number(m[1]),min=m[2]?Number(m[2]):0,uhr=!!m[3]||!!m[6]||/^(?:um|ab|gegen|a\s+las?|sobre|desde)\s/iu.test(m[0]);
        // Eine Zahl allein ist keine Uhrzeit (Hausnummer, Menge): «Uhr», «h», «um …», «a las …» oder hh:mm.
        if(!uhr&&!(m[2]&&m[0].includes(':')))continue;
        if(h>23||min>59)continue;
        if(vorn&&!/\s*(?:am|el|den)?\s*$/iu.test(stück.slice(m.index+m[0].length)))continue;
        let ende=null;
        if(m[4]){const h2=Number(m[4]),m2=m[5]?Number(m[5]):0;if(h2<=23&&m2<=59&&h2*60+m2>h*60+min)ende=pad(h2)+':'+pad(m2)}
        return {start:pad(h)+':'+pad(min),ende,text:m[0].trim()};
      }
    }
    return null;
  }

  /**
   * Termine im Text. ref: Zeitpunkt des Entwurfs (Date oder ISO-Text). Ergebnis (höchstens max):
   * {datum:'YYYY-MM-DD', start:'HH:MM'|null, ende:'HH:MM'|null, frist:boolean, quelle:'…'}.
   * Vergangene Tage fallen weg; derselbe Tag mit derselben Uhrzeit nur einmal.
   */
  function termineImText(text,ref=new Date(),{max=2}={}){
    const s=String(text||''),heute=tag0(ref instanceof Date?ref:new Date(ref));
    if(isNaN(heute))return [];
    const out=[];TAG.lastIndex=0;let m,letzterWochentag=null;
    while((m=TAG.exec(s))&&out.length<max){
      let d=null;const wort=(m[10]||m[11]||m[12]||m[13]||'').toLowerCase();
      if(m[1])d=jahr(m[3],Number(m[2]),Number(m[1]),heute);
      else if(m[4])d=jahr(m[6],MONATE[m[5].toLowerCase().replace(/\.$/,'')],Number(m[4]),heute);
      else if(m[7])d=jahr(m[9],MONATE[m[8].toLowerCase()],Number(m[7]),heute);
      else if(m[10]){
        // «Freitag, den 12.12.»: das Datum gleich danach gilt, der Wochentag allein nicht.
        if(/^[\s,]*(?:den|el|der)?\s*\d{1,2}(?:\.|\s+de\s)/iu.test(s.slice(m.index+m[0].length,m.index+m[0].length+14))){letzterWochentag=m.index;continue}
        // «Montag bis Freitag», «Mo–Fr», «de lunes a viernes»: Öffnungszeiten, kein Termin.
        const spanne=new RegExp('^\\s*(?:bis|–|-|a)\\s*(?:'+WT+')(?![a-zäöüß])','iu').exec(s.slice(m.index+m[0].length));
        if(spanne||new RegExp('(?:'+WT+')\\s*(?:bis|–|-|a)\\s*$','iu').test(s.slice(Math.max(0,m.index-16),m.index))){if(spanne)TAG.lastIndex=m.index+m[0].length+spanne[0].length;continue}
        const ziel=WOCHENTAGE[wort];let n=(ziel-heute.getDay()+7)%7;if(n===0)n=7;d=plus(heute,n);
      }
      else if(m[11])d=plus(heute,2);
      else if(m[12]){
        // «por la mañana», «mañana por la tarde» (morgen früh) bleiben Tageszeiten nur mit Artikel davor.
        d=plus(heute,1);
      }
      else if(m[13])d=heute;
      if(!d)continue;
      const von=letzterWochentag!==null&&m.index-letzterWochentag<16?letzterWochentag:m.index;letzterWochentag=null;
      const bis=m.index+m[0].length,zeit=zeitBei(s,von,bis);
      if(d<heute)continue;
      const davor=s.slice(Math.max(0,von-28),von),frist=FRIST.test(davor);
      // Ohne Uhrzeit nur, was klar ein Tag ist: ein Datum, «am Freitag»/«el viernes» oder eine Frist («bis morgen»).
      // «heute», «morgen» und ein Wochentag ohne Präposition allein sind kein Termin.
      if(!zeit&&!frist&&!(m[1]||m[4]||m[7]||(m[10]&&/(?:\bam|\bab|\bzum|nächsten|kommenden|diesen|\bel|\beste|próximo)\s*$/iu.test(davor))))continue;
      const eintrag={datum:iso(d),start:zeit?.start||null,ende:zeit?.ende||null,frist:frist&&!zeit,
        quelle:(s.slice(von,bis).trim()+(zeit&&!s.slice(von,bis).includes(zeit.text)?' '+zeit.text:'')).replace(/[.,;:]$/,'')};
      if(!out.some(x=>x.datum===eintrag.datum&&x.start===eintrag.start))out.push(eintrag);
    }
    return out;
  }

  // «Fr 12.12., 10:00» bzw. «Fr 12.12., 10:00–11:30» bzw. «Fr 12.12.».
  function beschriftung(t){
    const [y,mo,d]=t.datum.split('-').map(Number),wt=KURZ[new Date(y,mo-1,d).getDay()];
    return wt+' '+pad(d)+'.'+pad(mo)+'.'+(t.start?', '+t.start+(t.ende?'–'+t.ende:''):'');
  }

  // Titel des Eintrags: der Betreff ohne «AW:»/«Re:»; sonst ein neutraler Titel.
  function titel(betreff,frist){
    const b=String(betreff||'').replace(/^(?:\s*(?:aw|re|wg|fw|fwd|antw|rv|rif)\s*:\s*)+/iu,'').replace(/\s+/g,' ').trim().slice(0,120);
    return (frist?'Frist: ':'')+(b||(frist?'aus Entwurf':'Termin aus Entwurf'));
  }

  // Ein kurzer Schlüssel, damit dieselbe Angabe derselben Karte nicht zweimal eingetragen wird.
  function schluessel(...teile){
    let h=0x811c9dc5;for(const c of teile.join('|')){h^=c.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}
    return 'entwurf-'+h.toString(36);
  }

  return {termineImText,beschriftung,titel,schluessel};
});
