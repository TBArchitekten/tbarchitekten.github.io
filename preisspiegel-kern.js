/*
 * TBA Office · Preisspiegel je Position (HOAI LPH 7 b und c) aus Angeboten im GAEB-Format (19.12.2026, Claude; Gari:
 * «Empieza a construir todo lo que propones para el LPH6 y LPH7. Como Tools»).
 *  - annehmbar(lv, angebot) und abgleich(lv, angebot): ein gelesenes Angebot (lv-kern.js gaebLesen, X84) gegen das LV
 *    über die Ordnungszahl (führende Nullen zählen nicht). Je Position der Einheitspreis des Bieters und der
 *    Gesamtbetrag mit der Menge des LV: rechnerische Prüfung nach dem Vorbild der VOB/A § 16c Abs. 2 (es gilt der
 *    Einheitspreis). Prüfhinweise je Position: fehlt, ohne Preis, Nullpreis, Minuspreis, Menge geändert, Rechenfehler
 *    (Gesamtbetrag des Bieters weicht um mehr als 1 Cent von seiner Menge × Einheitspreis ab). Bedarfspositionen zählen
 *    nicht zur Summe; ihr Gesamtbetrag im Angebot wird nicht geprüft.
 *  - preisspiegel(lv, angebote): bis acht Angebote nebeneinander, das bepreiste LV als Bezug. Je Position der Median der
 *    Einheitspreise; ab drei Preisen gilt als auffällig, was mehr als 30 % darüber oder darunter liegt. Je Bieter:
 *    geprüfte Summe, Summe laut Angebot, Nachlass laut Datei, vollständig, Rang (nur vollständige Angebote, nach der
 *    geprüften Summe), Abweichung zum bepreisten LV, Abstand des günstigsten zum nächsten Angebot und ein Hinweis auf
 *    Mischkalkulation (mindestens zwei Positionen weit über und zwei weit unter dem Median).
 *  - blatt(ps, {projekt, stand}): das Blatt für den Excel-Export (projektdokumente-export.js); Gesamtbeträge und Summen
 *    als Formeln, damit das Blatt nachrechnet.
 * Prüfhinweise, keine Wertung: geprüft und gewertet wird im Büro. Rein und deterministisch; braucht lv-kern.js.
 */
(function(root,factory){
  'use strict';
  const L=root?.TBA_LV||(typeof require==='function'?require('./lv-kern.js'):null);
  const api=factory(L);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_PREISSPIEGEL=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(L){
  'use strict';
  if(!L)throw Error('lv-kern.js fehlt.');
  // Grenze in Prozent zum Median; Aufgreifschwellen in Prozent zum nächsten Angebot (Rechtsprechung: meist 20, teils 10).
  const GRENZE=30,AB_DREI=3,MISCH=2,MAX_ANGEBOTE=8,PASSUNG=0.5,TOLERANZ_CENT=1n,AUFGREIFEN=Object.freeze([10,20]);
  const LABEL=Object.freeze({fehlt:'fehlt im Angebot',ohnePreis:'ohne Einheitspreis',null:'Einheitspreis 0,00 €',minus:'negativer Einheitspreis',
    menge:'Menge geändert',rechen:'Rechenfehler',ueber:'über dem Median',unter:'unter dem Median'});

  const leer=v=>v===null||v===undefined||v==='';
  // Einheitspreise in Tausendstel Euro (ein Bieter darf drei Nachkommastellen angeben), Mengen in Tausendstel, Beträge in Cent.
  const zahl=(t,stellen)=>{if(leer(t))return null;const d=L.dezimal(t);return d===null||d===undefined?null:L.skaliert(d,stellen)};
  const runde=(x,teiler)=>{const neg=x<0n,a=neg?-x:x,q=(a*2n+teiler)/(2n*teiler);return neg?-q:q};
  const gesamt=(mengeT,epM)=>runde(mengeT*epM,10000n);
  // Prozent mit einer Nachkommastelle: (a − b) / b.
  const prozent=(a,b)=>b>0n?Number(runde((a-b)*1000n,b))/10:null;
  const ozSchluessel=oz=>String(oz||'').split('.').map(t=>{t=t.trim();return /^\d+$/.test(t)?String(BigInt(t)):t.toUpperCase()}).join('.');
  const medianVon=w=>{const s=[...w].sort((a,b)=>a<b?-1:a>b?1:0),n=s.length;return n%2?s[(n-1)/2]:runde(s[n/2-1]+s[n/2],2n)};
  const zahlDe=t=>String(L.dezimal(t)??t??'').replace('-','−').replace('.',',');
  const prozentText=p=>p===null||p===undefined?'':(p>0?'+':p<0?'−':'')+String(Math.abs(p)).replace('.',',')+' %';
  function epText(m){
    if(m===null||m===undefined)return '';
    if(m%10n===0n)return L.euro(m/10n);
    const neg=m<0n,x=neg?-m:m;
    return (neg?'−':'')+String(x/1000n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+String(x%1000n).padStart(3,'0')+' €';
  }

  function abgleich(lv,angebot){
    if(!angebot?.lv)throw Error('Das Angebot ist leer.');
    const imAngebot=new Map();
    for(const {position:p,oz} of L.allePositionen(angebot.lv)){const k=ozSchluessel(oz);if(!imAngebot.has(k))imAngebot.set(k,p)}
    const lvSchluessel=new Set(),jeId=new Map();
    let geprueft=0n,bedarf=0n,gefunden=0,positionen=0,fehlen=0,ohnePreis=0;
    for(const {position:p,oz} of L.allePositionen(lv)){
      positionen++;
      const k=ozSchluessel(oz),a=imAngebot.get(k),art=p.art||'normal',flags=[],details={},mLv=zahl(p.menge,3);
      lvSchluessel.add(k);
      let epM=null,gp=null;
      if(!a){flags.push('fehlt');fehlen++}
      else{
        gefunden++;
        epM=zahl(a.ep,3);
        if(epM===null){flags.push('ohnePreis');ohnePreis++}
        else{
          if(epM===0n)flags.push('null');else if(epM<0n)flags.push('minus');
          if(mLv!==null)gp=gesamt(mLv,epM);
          const mA=zahl(a.menge,3);
          if(mA!==null&&mLv!==null&&mA!==mLv){flags.push('menge');details.menge=a.menge}
          const it=zahl(a.gp,2);
          if(art!=='bedarf'&&it!==null&&mA!==null){
            const soll=gesamt(mA,epM),d=it-soll;
            if(d>TOLERANZ_CENT||d<-TOLERANZ_CENT){flags.push('rechen');details.angebotCent=it;details.gerechnetCent=soll}
          }
        }
      }
      if(gp!==null){if(art==='bedarf')bedarf+=gp;else geprueft+=gp}
      jeId.set(p.id,{oz,art,epM,gpCent:gp,flags,details});
    }
    const s=angebot.summen||{};
    const nachlass=!leer(s.nachlassProzent)||!leer(s.nachlassBetrag)
      ?{prozent:leer(s.nachlassProzent)?null:String(s.nachlassProzent),betragCent:zahl(s.nachlassBetrag,2),nachCent:zahl(s.nachNachlass,2)}:null;
    return {bieter:{name:String(angebot.bieter?.name||'').trim(),ort:String(angebot.bieter?.ort||'').trim()},jeId,
      geprueftCent:geprueft,bedarfCent:bedarf,angebotCent:zahl(angebot.summe,2),nachlass,
      gefunden,positionen,fehlen,ohnePreis,fremd:[...imAngebot.keys()].filter(k=>!lvSchluessel.has(k))};
  }

  // Ob ein gelesenes Angebot in den Preisspiegel dieses LV passt; sonst der Grund.
  function annehmbar(lv,angebot){
    const warnungen=[];
    const mitPreis=[...L.allePositionen(angebot?.lv)].some(({position:p})=>!leer(p.ep));
    if(angebot?.phase!=='X84'){
      if(!mitPreis)return {ok:false,grund:'Die Datei ist kein Angebot ('+(angebot?.phase||'Austauschphase unbekannt')+', ohne Einheitspreise). Für den Preisspiegel werden Angebote (X84) gelesen.'};
      warnungen.push('Austauschphase '+(angebot?.phase||'unbekannt')+', gelesen als Angebot.');
    }
    const a=abgleich(lv,angebot);
    if(!a.positionen)return {ok:false,grund:'Das LV hat keine Positionen.'};
    if(a.gefunden/a.positionen<PASSUNG)return {ok:false,grund:'Das Angebot passt nicht zu diesem LV: '+a.gefunden+' von '+a.positionen+' Positionen gefunden.'};
    // Gleiche Ordnungszahlen, aber andere Mengen: wohl ein anderes LV mit derselben Gliederung.
    const mengen=[...a.jeId.values()].filter(z=>z.flags.includes('menge')).length;
    if(mengen/a.gefunden>PASSUNG)return {ok:false,grund:'Das Angebot passt nicht zu diesem LV: bei '+mengen+' von '+a.gefunden+' Positionen weichen die Mengen ab.'};
    const veAngebot=(String(angebot.lv?.titel||'').match(/^VE\s*(\w+)$/)||[])[1];
    if(veAngebot&&lv?.ve&&veAngebot!==String(lv.ve))warnungen.push('Das Angebot nennt VE '+veAngebot+', das LV ist VE '+lv.ve+'.');
    if(a.fremd.length)warnungen.push(a.fremd.length+(a.fremd.length===1?' Position':' Positionen')+' im Angebot '+(a.fremd.length===1?'steht':'stehen')+' nicht im LV: '+a.fremd.slice(0,5).join(', ')+(a.fremd.length>5?' …':'')+'.');
    return {ok:true,warnungen};
  }

  function preisspiegel(lv,angebote=[]){
    if(!Array.isArray(angebote))throw Error('Angebote fehlen.');
    if(angebote.length>MAX_ANGEBOTE)throw Error('Höchstens '+MAX_ANGEBOTE+' Angebote in einem Preisspiegel.');
    const r=L.rechne(lv),ab=angebote.map(a=>abgleich(lv,a));
    const lvMitPreisen=r.ohnePreis===0&&r.nettoCent>0n;
    const zeilen=[];
    // Reihenfolge wie die Tabelle des LV (lv.js): Titel, Untertitel, dann die Positionen des Titels.
    const geh=(b,pfad,tiefe)=>{
      const oz=[...pfad,b.oz].join('.');
      zeilen.push({typ:'titel',oz,titel:b.titel||'',tiefe});
      for(const u of b.bereiche||[])geh(u,[...pfad,b.oz],tiefe+1);
      for(const p of b.positionen||[]){
        const werte=ab.map(a=>a.jeId.get(p.id));
        const preise=werte.map(w=>w.epM).filter(e=>e!==null&&e>0n);
        const medianM=preise.length>=AB_DREI?medianVon(preise):null;
        zeilen.push({typ:'position',oz:oz+'.'+p.oz,id:p.id,kurztext:p.kurztext||'',menge:p.menge,einheit:p.einheit||'',art:p.art||'normal',
          lvEpM:zahl(p.ep,3),lvGpCent:r.positionen.get(p.id)?.gpCent??null,medianM,
          minM:preise.length?preise.reduce((a,b)=>a<b?a:b):null,
          werte:werte.map(w=>{
            const flags=[...w.flags];let abMedian=null;
            if(medianM!==null&&w.epM!==null&&w.epM>0n){
              abMedian=prozent(w.epM,medianM);
              if(abMedian>GRENZE)flags.push('ueber');else if(abMedian<-GRENZE)flags.push('unter');
            }
            return {epM:w.epM,gpCent:w.gpCent,flags,details:w.details,abMedian};
          })});
      }
    };
    for(const b of lv?.bereiche||[])geh(b,[],0);
    const pos=zeilen.filter(z=>z.typ==='position');
    const bieter=ab.map((a,j)=>{
      const zaehle=f=>pos.filter(z=>z.werte[j].flags.includes(f)).length;
      const ueber=zaehle('ueber'),unter=zaehle('unter');
      return {name:a.bieter.name||('Angebot '+(j+1)),ort:a.bieter.ort,geprueftCent:a.geprueftCent,bedarfCent:a.bedarfCent,
        angebotCent:a.angebotCent,summeAbweichend:a.angebotCent!==null&&a.angebotCent!==a.geprueftCent,nachlass:a.nachlass,
        vollstaendig:a.fehlen===0&&a.ohnePreis===0,fehlen:a.fehlen,ohnePreis:a.ohnePreis,fremd:a.fremd,
        rechenfehler:zaehle('rechen'),mengen:zaehle('menge'),nullpreise:zaehle('null'),minuspreise:zaehle('minus'),ueber,unter,
        mischkalkulation:ueber>=MISCH&&unter>=MISCH,abweichungLv:lvMitPreisen?prozent(a.geprueftCent,r.nettoCent):null,
        rang:null,abstandNaechster:null};
    });
    const wertbar=bieter.filter(b=>b.vollstaendig).sort((x,y)=>x.geprueftCent<y.geprueftCent?-1:x.geprueftCent>y.geprueftCent?1:0);
    wertbar.forEach((b,k)=>{b.rang=k>0&&wertbar[k-1].geprueftCent===b.geprueftCent?wertbar[k-1].rang:k+1});
    const naechster=wertbar.find(b=>b.geprueftCent>(wertbar[0]?.geprueftCent??0n));
    if(wertbar.length&&naechster)for(const b of wertbar.filter(x=>x.rang===1))
      b.abstandNaechster=Number(runde((naechster.geprueftCent-b.geprueftCent)*1000n,naechster.geprueftCent))/10;
    return {lv:{titel:lv?.titel||'',ve:lv?.ve||'',nettoCent:lvMitPreisen?r.nettoCent:null,positionen:pos.length},bieter,zeilen,
      grenze:GRENZE,abDrei:AB_DREI};
  }

  // Prüfhinweise einer Zelle (Position × Bieter) als Text.
  function hinweise(zelle,{einheit=''}={}){
    return (zelle?.flags||[]).map(f=>{
      if(f==='menge')return 'Menge im Angebot '+zahlDe(zelle.details.menge)+(einheit?' '+einheit:'');
      if(f==='rechen')return 'Rechenfehler: Gesamtbetrag im Angebot '+L.euro(zelle.details.angebotCent)+', gerechnet '+L.euro(zelle.details.gerechnetCent)+' (es gilt der Einheitspreis)';
      if(f==='ueber'||f==='unter')return prozentText(zelle.abMedian)+' zum Median';
      return LABEL[f]||f;
    });
  }
  // Hinweise zu einem Bieter als Text.
  function bieterHinweise(b){
    const h=[],n=(x,eins,mehr)=>x+' '+(x===1?eins:mehr);
    if(!b.vollstaendig)h.push('unvollständig: '+[b.fehlen?n(b.fehlen,'Position fehlt','Positionen fehlen'):'',b.ohnePreis?n(b.ohnePreis,'Position ohne Preis','Positionen ohne Preis'):''].filter(Boolean).join(', '));
    if(b.rechenfehler)h.push(n(b.rechenfehler,'Rechenfehler','Rechenfehler')+' (es gilt der Einheitspreis)');
    if(b.summeAbweichend)h.push('Summe laut Angebot '+L.euro(b.angebotCent)+' weicht von der geprüften Summe ab');
    if(b.nachlass)h.push('Nachlass laut Datei '+(b.nachlass.prozent!==null?zahlDe(b.nachlass.prozent)+' %':L.euro(b.nachlass.betragCent))+
      (b.nachlass.nachCent!==null?' ('+L.euro(b.nachlass.nachCent)+' danach)':'')+': für die Wertung prüfen');
    if(b.mengen)h.push(n(b.mengen,'Menge geändert','Mengen geändert'));
    if(b.nullpreise)h.push(n(b.nullpreise,'Nullpreis','Nullpreise'));
    if(b.minuspreise)h.push(n(b.minuspreise,'negativer Einheitspreis','negative Einheitspreise'));
    if(b.mischkalkulation)h.push('Hinweis auf Mischkalkulation: '+n(b.ueber,'Position','Positionen')+' mehr als '+GRENZE+' % über, '+n(b.unter,'Position','Positionen')+' mehr als '+GRENZE+' % unter dem Median');
    if(b.abstandNaechster!==null&&b.abstandNaechster>=AUFGREIFEN[0])
      h.push(String(b.abstandNaechster).replace('.',',')+' % unter dem nächsten Angebot: Angemessenheit der Preise prüfen (VOB/A § 16d Abs. 1)');
    if(b.fremd.length)h.push(n(b.fremd.length,'Position','Positionen')+' im Angebot, die das LV nicht kennt');
    return h;
  }

  // Blatt für projektdokumente-export.js xlsx: A OZ, B Leistung, C Art, D Menge, E Einheit, F EP und G GP des bepreisten
  // LV, je Bieter EP und GP, Median EP, Prüfhinweise. GP = RUNDEN(Menge × EP; 2); Summen ohne Bedarfspositionen (SUMMEWENN).
  function blatt(ps,{projekt='',stand=''}={}){
    const erste=7,sp=i=>{let t='';for(let k=i+1;k>0;k=Math.floor((k-1)/26))t=String.fromCharCode(65+(k-1)%26)+t;return t};
    const epSp=j=>sp(7+2*j),gpSp=j=>sp(8+2*j);
    const ep=m=>m===null||m===undefined?'':{betrag:Number(m)/1000};
    const gp=(r,spalte,c)=>c===null||c===undefined?'':{formel:'ROUND(D'+r+'*'+spalte+r+',2)',wert:String(Number(c)/100),betrag:true};
    const leerB=()=>ps.bieter.flatMap(()=>['','']);
    const zeilen=[];
    for(const z of ps.zeilen){
      const r=erste+zeilen.length;
      if(z.typ==='titel'){zeilen.push([z.oz,z.titel,'','','','','',...leerB(),'','']);continue}
      const hin=z.werte.map((w,j)=>{const h=hinweise(w,z);return h.length?ps.bieter[j].name+': '+h.join(', '):''}).filter(Boolean).join(' · ');
      zeilen.push([z.oz,z.kurztext,z.art==='bedarf'?'Bedarf':z.art==='pauschal'?'Pauschal':'',Number(L.dezimal(z.menge)??0),z.einheit,
        ep(z.lvEpM),gp(r,'F',z.lvGpCent),...z.werte.flatMap((w,j)=>[ep(w.epM),gp(r,epSp(j),w.gpCent)]),ep(z.medianM),hin]);
    }
    const letzte=erste+Math.max(zeilen.length,1)-1;
    const summe=(spalte,c)=>({formel:'SUMIF($C$'+erste+':$C$'+letzte+',"<>Bedarf",'+spalte+erste+':'+spalte+letzte+')',wert:String(Number(c)/100),betrag:true});
    const fuss=(text,lvWert,je)=>['',text,'','','','',lvWert,...ps.bieter.flatMap((b,j)=>['',je(b,j)]),'',''];
    zeilen.push(fuss('Geprüfte Summe netto (ohne Bedarfspositionen)',ps.lv.nettoCent!==null?summe('G',ps.lv.nettoCent):'',(b,j)=>summe(gpSp(j),b.geprueftCent)));
    zeilen.push(fuss('Summe laut Angebot','',b=>b.angebotCent===null?'':{betrag:Number(b.angebotCent)/100}));
    zeilen.push(fuss('Rang (vollständige Angebote, nach der geprüften Summe)','',b=>b.rang?String(b.rang):'unvollständig'));
    zeilen.push(fuss('Abweichung zum bepreisten LV','',b=>prozentText(b.abweichungLv)));
    zeilen.push(fuss('Hinweise','',b=>bieterHinweise(b).join(' · ')));
    return {name:'Preisspiegel',titel:'Preisspiegel je Position'+(ps.lv.ve?' · VE '+ps.lv.ve:'')+(ps.lv.titel?' · '+ps.lv.titel:''),
      untertitel:'Einheitspreise und Gesamtbeträge netto, gerechnet mit den Mengen des LV. Prüfhinweise, keine Wertung.',
      projekt,stand,koepfe:['OZ','Leistung','Art','Menge','Einheit','EP bepreistes LV','GP bepreistes LV',
        ...ps.bieter.flatMap(b=>['EP '+b.name,'GP '+b.name]),'Median EP','Prüfhinweise'],
      breiten:[10,40,9,9,7,13,14,...ps.bieter.flatMap(()=>[13,14]),13,48],zeilen,fixiert:{spalten:2,zeilen:6},
      kopfzeile:'Titus Bernhard Architekten BDA'};
  }

  return Object.freeze({GRENZE,AB_DREI,MISCH,MAX_ANGEBOTE,PASSUNG,AUFGREIFEN,LABEL,ozSchluessel,epText,prozentText,
    annehmbar,abgleich,preisspiegel,hinweise,bieterHinweise,blatt});
});
