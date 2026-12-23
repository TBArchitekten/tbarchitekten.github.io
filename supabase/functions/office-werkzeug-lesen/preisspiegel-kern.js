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
 *  - Grund- und Wahlpositionen (23.12.2026): In der geprüften Summe steht je Gruppe die gewählte Ausführung (lv.wahl, sonst die
 *    Grundposition). ps.wahl sagt je anderer Ausführung, was sie bei jedem Bieter mehr oder weniger kostet und wer dann vorn liegt.
 *    Fehlt nur einer nicht gewählten Wahlposition der Preis, bleibt das Angebot vollständig.
 *  - wertung(ps): Zuschlagskriterium Preis: geprüfte Summe abzüglich eines Nachlasses in Prozent, Rang danach (bis 23.12.2026 in
 *    vergabe-dokumente.js).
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
  const LABEL=Object.freeze({fehlt:'fehlt im Angebot',ohnePreis:'ohne Einheitspreis',nichtAngeboten:'nicht angeboten',null:'Einheitspreis 0,00 €',minus:'negativer Einheitspreis',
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
    const lvSchluessel=new Set(),jeId=new Map(),zaehlt=L.zaehlt(lv),laut=L.zaehlt({...lv,wahl:null});
    let geprueft=0n,grund=0n,bedarf=0n,gefunden=0,positionen=0,fehlen=0,ohnePreis=0,wahlOffen=0;
    for(const {position:p,oz} of L.allePositionen(lv)){
      positionen++;
      const k=ozSchluessel(oz),a=imAngebot.get(k),art=p.art||'normal',flags=[],details={},mLv=zahl(p.menge,3);
      // Eine nicht gewählte Wahlposition: Ihr Preis ist gut zu wissen, fehlt er, ist das Angebot trotzdem vollständig.
      const hier=zaehlt(p),neben=!hier&&art!=='bedarf';
      lvSchluessel.add(k);
      let epM=null,gp=null;
      if(!a){flags.push('fehlt');if(neben)wahlOffen++;else fehlen++}
      else{
        gefunden++;
        epM=zahl(a.ep,3);
        if(epM===null){flags.push(a.nichtAngeboten?'nichtAngeboten':'ohnePreis');if(neben)wahlOffen++;else ohnePreis++}
        else{
          if(epM===0n)flags.push('null');else if(epM<0n)flags.push('minus');
          if(mLv!==null)gp=gesamt(mLv,epM);
          const mA=zahl(a.menge,3);
          if(mA!==null&&mLv!==null&&mA!==mLv){flags.push('menge');details.menge=a.menge}
          const it=zahl(a.gp,2);
          if(laut(p)&&it!==null&&mA!==null){
            const soll=gesamt(mA,epM),d=it-soll;
            if(d>TOLERANZ_CENT||d<-TOLERANZ_CENT){flags.push('rechen');details.angebotCent=it;details.gerechnetCent=soll}
          }
        }
      }
      if(gp!==null){if(art==='bedarf')bedarf+=gp;if(hier)geprueft+=gp;if(laut(p))grund+=gp}
      jeId.set(p.id,{oz,art,epM,gpCent:gp,flags,details});
    }
    const s=angebot.summen||{};
    const nachlass=!leer(s.nachlassProzent)||!leer(s.nachlassBetrag)
      ?{prozent:leer(s.nachlassProzent)?null:String(s.nachlassProzent),betragCent:zahl(s.nachlassBetrag,2),nachCent:zahl(s.nachNachlass,2)}:null;
    return {bieter:{name:String(angebot.bieter?.name||'').trim(),ort:String(angebot.bieter?.ort||'').trim()},jeId,
      // grundCent: wie das Angebot selbst rechnet, immer mit den Grundpositionen; daran misst sich seine Summe.
      geprueftCent:geprueft,grundCent:grund,bedarfCent:bedarf,angebotCent:zahl(angebot.summe,2),nachlass,
      gefunden,positionen,fehlen,ohnePreis,wahlOffen,fremd:[...imAngebot.keys()].filter(k=>!lvSchluessel.has(k))};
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
    const lvMitPreisen=r.ohnePreis===0&&r.nettoCent>0n,gruppen=L.wahlgruppen(lv);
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
        zeilen.push({typ:'position',oz:oz+'.'+p.oz,id:p.id,kurztext:p.kurztext||'',menge:p.menge,einheit:p.einheit||'',art:p.art||'normal',zaehlt:r.positionen.get(p.id)?.inSumme!==false,...(L.wahlVon(p)?{wahl:L.wahlVon(p)}:{}),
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
        angebotCent:a.angebotCent,summeAbweichend:a.angebotCent!==null&&a.angebotCent!==a.grundCent,nachlass:a.nachlass,
        vollstaendig:a.fehlen===0&&a.ohnePreis===0,fehlen:a.fehlen,ohnePreis:a.ohnePreis,wahlOffen:a.wahlOffen,fremd:a.fremd,
        rechenfehler:zaehle('rechen'),mengen:zaehle('menge'),nullpreise:zaehle('null'),minuspreise:zaehle('minus'),ueber,unter,
        mischkalkulation:ueber>=MISCH&&unter>=MISCH,abweichungLv:lvMitPreisen?prozent(a.geprueftCent,r.nettoCent):null,
        rang:null,abstandNaechster:null};
    });
    const wertbar=bieter.filter(b=>b.vollstaendig).sort((x,y)=>x.geprueftCent<y.geprueftCent?-1:x.geprueftCent>y.geprueftCent?1:0);
    wertbar.forEach((b,k)=>{b.rang=k>0&&wertbar[k-1].geprueftCent===b.geprueftCent?wertbar[k-1].rang:k+1});
    const naechster=wertbar.find(b=>b.geprueftCent>(wertbar[0]?.geprueftCent??0n));
    if(wertbar.length&&naechster)for(const b of wertbar.filter(x=>x.rang===1))
      b.abstandNaechster=Number(runde((naechster.geprueftCent-b.geprueftCent)*1000n,naechster.geprueftCent))/10;
    /* Je Gruppe jede Ausführung gegen die gewählte: beim LV und je Bieter in Cent (null: ein Preis fehlt), und wer mit ihr vorn läge (die
       Nummern der günstigsten vollständigen Angebote nach der Wertung, also mit einem Nachlass in Prozent). */
    const wahl=[...gruppen.values()].filter(g=>g.varianten.length>1).map(g=>{
      const jetzt=g.varianten.find(v=>v.n===g.gewaehlt),diff=(a,b)=>a===null||a===undefined||b===null||b===undefined?null:a-b;
      return {g:g.g,gewaehlt:g.gewaehlt,varianten:g.varianten.map(v=>{
        const je=ab.map(a=>diff(a.jeId.get(v.id)?.gpCent,a.jeId.get(jetzt.id)?.gpCent)),summen=bieter.map((b,j)=>b.vollstaendig&&je[j]!==null?b.geprueftCent+je[j]:null),gewertet=summen.map((c,j)=>c===null?null:c-nachlassVon(bieter[j],c)),gut=gewertet.filter(x=>x!==null),min=gut.length?gut.reduce((a,b)=>a<b?a:b):null;
        return {n:v.n,id:v.id,oz:v.oz,kurztext:v.position.kurztext||'',lvCent:diff(r.positionen.get(v.id)?.gpCent,r.positionen.get(jetzt.id)?.gpCent),je,summen,vorn:min===null?[]:gewertet.flatMap((x,j)=>x===min?[j]:[])};
      })};
    });
    return {lv:{titel:lv?.titel||'',ve:lv?.ve||'',nettoCent:lvMitPreisen?r.nettoCent:null,positionen:pos.length},bieter,zeilen,wahl,
      grenze:GRENZE,abDrei:AB_DREI};
  }

  // ---------- Wertung ----------
  // Zuschlagskriterium ist der Preis (VOB/A § 16d Abs. 1 Nr. 4 und 5: nur genannte Kriterien; die Aufforderung nennt
  // ihn). Wertungssumme: die geprüfte Summe abzüglich eines Nachlasses ohne Bedingungen in Prozent aus der GAEB-Datei
  // (X84); nur dort angegebene Nachlässe werden gewertet (§ 13 Abs. 4, § 16d Abs. 4; VHB 212 Nr. 3.7: «als Vomhundertsatz
  // auf die Abrechnungssumme»), Skonti nie. Ein Nachlass als Betrag wird nicht gewertet, bleibt aber Teil des Angebots.
  // Nur vollständige Angebote haben einen Rang; gleiche Summen teilen ihn. aendert: die Reihenfolge ist eine andere als
  // die nach der geprüften Summe (Preisspiegel).
  const nachlassSkaliert=b=>{const p=b?.nachlass?.prozent;if(p===null||p===undefined||p==='')return null;const s=L.skaliert(L.dezimal(p),2);return s&&s>0n?s:null};
  // Was der Nachlass in Prozent von einer Summe dieses Bieters abzieht.
  const nachlassVon=(b,cent)=>{const s=nachlassSkaliert(b);return s?runde(cent*s,10000n):0n};
  function wertung(ps){
    const je=new Map();
    (ps?.bieter||[]).forEach((b,j)=>{
      if(!b.vollstaendig)return;
      const s=nachlassSkaliert(b),nachlassCent=nachlassVon(b,b.geprueftCent);
      const betrag=b.nachlass?.betragCent;
      je.set(j,{prozent:s?L.dezimal(b.nachlass.prozent):null,nachlassCent,wertungCent:b.geprueftCent-nachlassCent,
        betragCent:!s&&typeof betrag==='bigint'&&betrag>0n?betrag:null});
    });
    const folge=[...je.entries()].sort((a,b)=>a[1].wertungCent<b[1].wertungCent?-1:a[1].wertungCent>b[1].wertungCent?1:a[0]-b[0]),rang=new Map();
    folge.forEach(([j,w],k)=>rang.set(j,k>0&&folge[k-1][1].wertungCent===w.wertungCent?rang.get(folge[k-1][0]):k+1));
    return {je,rang,mitNachlass:[...je.values()].some(w=>w.nachlassCent>0n),aendert:[...rang.entries()].some(([j,r])=>r!==ps.bieter[j].rang)};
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
    if(b.wahlOffen)h.push(n(b.wahlOffen,'Wahlposition','Wahlpositionen')+' ohne Preis (nicht gewählt)');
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

  // Die Art einer Position in Worten. Was nicht zur Summe zählt, hat ein eigenes Wort; danach filtert die Summenformel im Blatt.
  const ART_WORT=Object.freeze({bedarf:'Bedarf',wahl:'Wahl',weg:'Grund, ersetzt'});
  const artWort=z=>z.art==='bedarf'?ART_WORT.bedarf:z.wahl?z.wahl.n===0?(z.zaehlt===false?ART_WORT.weg:'Grund'):(z.zaehlt===false?ART_WORT.wahl:'Wahl, gewählt'):z.art==='pauschal'?'Pauschal':'';
  const summenFormel=(ps,spalte,erste,letzte)=>{const art='$C$'+erste+':$C$'+letzte,betrag=spalte+erste+':'+spalte+letzte,ohne=w=>'"<>'+w+'"';
    return (ps?.wahl||[]).length?'SUMIFS('+betrag+','+Object.values(ART_WORT).map(w=>art+','+ohne(w)).join(',')+')':'SUMIF('+art+','+ohne(ART_WORT.bedarf)+','+betrag+')'};
  const OHNE='ohne Bedarfspositionen und nicht gewählte Wahlpositionen',ohneText=ps=>(ps?.wahl||[]).length?OHNE:'ohne Bedarfspositionen',
    // Was statt der Grundposition gewählt ist: [{neu, alt}], je {oz, kurztext}.
    ersetzt=ps=>(ps?.wahl||[]).filter(g=>g.gewaehlt!==0).flatMap(g=>{const f=n=>g.varianten.find(v=>v.n===n),neu=f(g.gewaehlt),alt=f(0);return neu&&alt?[{neu,alt}]:[]}),
    // Ein Angebot nennt seine Summe mit den Grundpositionen; ist etwas anderes gewählt, steht das dabei.
    lautAngebot=ps=>(ps?.wahl||[]).some(g=>g.gewaehlt!==0)?'Summe laut Angebot (mit den Grundpositionen)':'Summe laut Angebot';

  // Blatt für projektdokumente-export.js xlsx: A OZ, B Leistung, C Art, D Menge, E Einheit, F EP und G GP des bepreisten
  // LV, je Bieter EP und GP, Median EP, Prüfhinweise. GP = RUNDEN(Menge × EP; 2); Summen nur über das, was zählt (SUMMEWENNS).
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
      zeilen.push([z.oz,z.kurztext,artWort(z),Number(L.dezimal(z.menge)??0),z.einheit,
        ep(z.lvEpM),gp(r,'F',z.lvGpCent),...z.werte.flatMap((w,j)=>[ep(w.epM),gp(r,epSp(j),w.gpCent)]),ep(z.medianM),hin]);
    }
    const letzte=erste+Math.max(zeilen.length,1)-1;
    const summe=(spalte,c)=>({formel:summenFormel(ps,spalte,erste,letzte),wert:String(Number(c)/100),betrag:true});
    const fuss=(text,lvWert,je)=>['',text,'','','','',lvWert,...ps.bieter.flatMap((b,j)=>['',je(b,j)]),'',''];
    zeilen.push(fuss('Geprüfte Summe netto ('+ohneText(ps)+')',ps.lv.nettoCent!==null?summe('G',ps.lv.nettoCent):'',(b,j)=>summe(gpSp(j),b.geprueftCent)));
    zeilen.push(fuss(lautAngebot(ps),'',b=>b.angebotCent===null?'':{betrag:Number(b.angebotCent)/100}));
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
    annehmbar,abgleich,preisspiegel,hinweise,bieterHinweise,artWort,summenFormel,ohneText,lautAngebot,ersetzt,wertung,nachlassSkaliert,blatt});
});
