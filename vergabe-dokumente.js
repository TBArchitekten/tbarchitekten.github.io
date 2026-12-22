/*
 * TBA Office · Vergabe abschließen (HOAI LPH 6 f und 7 b bis h): Bürovorlagen als Word, Kostenstand, Auftrags-LV und
 * Auftragspreise (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones para el LPH6 y LPH7. Como Tools»).
 *  - termine(plan): Fragefrist und Bindefrist aus den Terminen einer Vergabeeinheit (Muster-Vergabeterminplan). Die
 *    Bindefrist reicht 7 Kalendertage über den geplanten Auftrag hinaus, nach dem Vorbild der VOB/A § 10 so kurz wie
 *    möglich; mehr als 30 Kalendertage nach der Angebotsfrist nennt pruefe().
 *  - kostenstand(lv, ps, j): je Kostengruppe die Vorgabe der Kostenberechnung, das bepreiste LV und der Auftrag (das
 *    Angebot des Vorschlags, mit den Mengen des LV), mit Abweichung zur Vorgabe.
 *  - auftragsLv(lv, ps, j): das LV mit den Einheitspreisen des Vorschlags, für GAEB X86.
 *  - Bürovorlagen (Blöcke für projektdokumente-export.js docx): aufforderung, bietergespraech, vorschlag, vermerk,
 *    auftrag, absagen. fehlt(dokument, fall) nennt, was für ein Dokument noch fehlt; ein Dokument entsteht nur
 *    vollständig, ohne Platzhalter.
 *  - auftragspreise(fall): Blatt für den Excel-Export, die Preise des Auftrags mit Herkunft für Kostenberechnung und
 *    Datenpool.
 *  - wertung(ps): Zuschlagskriterium Preis. Wertungssumme = geprüfte Summe abzüglich eines Nachlasses ohne Bedingungen
 *    in Prozent aus der GAEB-Datei (X84), der Stelle, die die Aufforderung dafür nennt; Rang nach der Wertungssumme.
 *    Ein Nachlass als Betrag wird nicht gewertet, bleibt aber Teil des Angebots (auftragssumme zieht ihn ab).
 * Geprüft am 20.12.2026 gegen VOB/A 2019 Abschnitt 1 (§§ 10, 12a, 13, 15, 16a, 16c, 16d, 18, 19, 20), VOB/B 2016 (§ 1,
 * § 5), BGB § 150 und die Formblätter 211, 212, 321, 331, 332 und 338 des VHB Bund (Gari: «investiga … y decide si así
 * están correctos»). Private Bauherren sind daran nicht gebunden; das Büro nimmt sie als Vorbild.
 * Ein Fall: {projekt:{name,nummer}, angaben:{bauvorhaben, bauherrschaft:{name,strasse,plz,ort}, verfahren,
 * nebenangebote}, termine:{versand, angebotsfrist, uhrzeit, fragenBis, bindefrist, vorschlag, entscheidung, auftrag},
 * plan (Termine der Vergabeeinheit aus dem Vergabeterminplan), lv, ps (preisspiegel-kern.js), angebote (gaebLesen je
 * Bieter, in der Reihenfolge von ps.bieter), vorschlag (Index in ps.bieter oder null), begruendung}.
 * Rein und deterministisch; braucht lv-kern.js und preisspiegel-kern.js.
 */
(function(root,factory){
  'use strict';
  const L=root?.TBA_LV||(typeof require==='function'?require('./lv-kern.js'):null);
  const P=root?.TBA_PREISSPIEGEL||(typeof require==='function'?require('./preisspiegel-kern.js'):null);
  const api=factory(L,P);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_VERGABE_DOKUMENTE=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(L,P){
  'use strict';
  if(!L||!P)throw Error('lv-kern.js und preisspiegel-kern.js fehlen.');
  const BUERO=Object.freeze({name:'Titus Bernhard Architekten BDA',ort:'Augsburg'});
  const RESERVE_KT=7,FRAGEN_KT=7,BINDEFRIST_REGEL_KT=30,ANGEBOTSFRIST_MIN_KT=10;
  const NEBENANGEBOTE=Object.freeze({mitHaupt:'zugelassen, nur zusammen mit einem Hauptangebot',nein:'nicht zugelassen'});
  const DOKUMENTE=Object.freeze({
    aufforderung:{titel:'Aufforderung zur Angebotsabgabe',datei:'Aufforderung_Angebotsabgabe',code:'L6.VGU.1 · L7.VER.1'},
    bietergespraech:{titel:'Bietergespräch',datei:'Bietergespraech',code:'L7.BGE.1'},
    vorschlag:{titel:'Vergabevorschlag',datei:'Vergabevorschlag',code:'L7.VVS.1'},
    vermerk:{titel:'Vergabevermerk',datei:'Vergabevermerk',code:'L7.DOK.1'},
    auftrag:{titel:'Auftragsschreiben',datei:'Auftragsschreiben',code:'L7.VTU.1 · L7.AUF.1'},
    absagen:{titel:'Absagen',datei:'Absagen',code:'L7.AUF.1'}
  });

  const ISO=/^(\d{4})-(\d{2})-(\d{2})$/;
  const istDatum=s=>ISO.test(String(s||''));
  const deDatum=s=>{const m=ISO.exec(String(s||''));return m?m[3]+'.'+m[2]+'.'+m[1]:''};
  const plusKT=(iso,n)=>{const m=ISO.exec(iso);if(!m)return '';const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]+n));return d.toISOString().slice(0,10)};
  const kt=(a,b)=>istDatum(a)&&istDatum(b)?Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000):null;
  const ve=lv=>(lv?.ve?'VE '+lv.ve+' ':'')+(lv?.titel||'Leistungsverzeichnis');
  const adresse=a=>[a?.name,a?.strasse,[a?.plz,a?.ort].filter(Boolean).join(' ')].filter(Boolean).join('\n');
  const runde=(x,t)=>{const neg=x<0n,a=neg?-x:x,q=(a*2n+t)/(2n*t);return neg?-q:q};
  const ust=lv=>Number(L.dezimal(lv?.ustProzent??'19')||0);
  // Umsatzsteuer wie lv-kern.js rechne: Betrag × Satz, kaufmännisch auf Cent.
  const brutto=(c,lv)=>c+runde(c*BigInt(Math.round(ust(lv)*100)),10000n);
  const ustText=lv=>String(L.dezimal(lv?.ustProzent??'19')).replace('.',',');

  // ---------- Termine ----------
  function termine(plan){
    if(!plan)return {versand:'',angebotsfrist:'',uhrzeit:'12:00',fragenBis:'',bindefrist:'',vorschlag:'',entscheidung:'',auftrag:'',ausfuehrungVon:'',ausfuehrungBis:''};
    const frist=plan.angebotsabgabe||'';
    const fragen=istDatum(frist)?(()=>{const f=plusKT(frist,-FRAGEN_KT),min=istDatum(plan.versand)?plusKT(plan.versand,3):'';return min&&f<min?min:f})():'';
    const binde=istDatum(plan.auftrag)?plusKT(plan.auftrag,RESERVE_KT):'';
    return {versand:plan.versand||'',angebotsfrist:frist,uhrzeit:'12:00',fragenBis:fragen,bindefrist:binde,
      vorschlag:plan.vorschlag||'',entscheidung:plan.vergabeentscheidung||'',auftrag:plan.auftrag||'',
      ausfuehrungVon:plan.ausfuehrungVon||'',ausfuehrungBis:plan.ausfuehrungBis||''};
  }
  // Hinweise zu den Terminen eines Falls (keine Fehler: das Büro entscheidet).
  function pruefe(fall){
    const t=fall?.termine||{},h=[];
    const reihe=[['versand','Versand'],['fragenBis','Fragen bis'],['angebotsfrist','Angebotsfrist'],['vorschlag','Vergabevorschlag'],['entscheidung','Entscheidung'],['auftrag','Auftrag'],
      ['ausfuehrungVon','Ausführung von'],['ausfuehrungBis','Ausführung bis']];
    const da=reihe.filter(([k])=>istDatum(t[k]));
    for(let i=1;i<da.length;i++)if(t[da[i][0]]<t[da[i-1][0]])h.push(da[i][1]+' ('+deDatum(t[da[i][0]])+') liegt vor '+da[i-1][1]+' ('+deDatum(t[da[i-1][0]])+').');
    // Angebotsfrist: auch bei Dringlichkeit nicht unter zehn Kalendertagen (VOB/A § 10 Abs. 1 als Vorbild), wie im
    // Vergabeterminplan (vergabe.js).
    const af=kt(t.versand,t.angebotsfrist);
    if(af!==null&&af>=0&&af<ANGEBOTSFRIST_MIN_KT)h.push('Angebotsfrist '+af+(af===1?' Kalendertag':' Kalendertage')+' nach dem Versand; mindestens 10 (VOB/A § 10 Abs. 1 als Vorbild).');
    const n=kt(t.angebotsfrist,t.bindefrist);
    if(n!==null&&n>BINDEFRIST_REGEL_KT)h.push('Bindefrist '+n+' Kalendertage nach der Angebotsfrist; mehr als 30 nur in begründeten Fällen (VOB/A § 10 Abs. 4 als Vorbild).');
    if(istDatum(t.auftrag)&&istDatum(t.bindefrist)&&t.auftrag>t.bindefrist)h.push('Der Auftrag ist nach dem Ende der Bindefrist geplant.');
    return h;
  }

  // ---------- Wertung ----------
  // Zuschlagskriterium ist der Preis (VOB/A § 16d Abs. 1 Nr. 4 und 5: nur genannte Kriterien; die Aufforderung nennt
  // ihn). Wertungssumme: die geprüfte Summe abzüglich eines Nachlasses ohne Bedingungen in Prozent aus der GAEB-Datei
  // (X84); nur dort angegebene Nachlässe werden gewertet (§ 13 Abs. 4, § 16d Abs. 4; VHB 212 Nr. 3.7: «als Vomhundertsatz
  // auf die Abrechnungssumme»), Skonti nie. Ein Nachlass als Betrag wird nicht gewertet, bleibt aber Teil des Angebots.
  // Nur vollständige Angebote haben einen Rang; gleiche Summen teilen ihn. aendert: die Reihenfolge ist eine andere als
  // die nach der geprüften Summe (Preisspiegel).
  const prozentDe=p=>String(p).replace('.',',');
  const nachlassSkaliert=b=>{const p=b?.nachlass?.prozent;if(p===null||p===undefined||p==='')return null;const s=L.skaliert(L.dezimal(p),2);return s&&s>0n?s:null};
  function wertung(ps){
    const je=new Map();
    (ps?.bieter||[]).forEach((b,j)=>{
      if(!b.vollstaendig)return;
      const s=nachlassSkaliert(b),nachlassCent=s?runde(b.geprueftCent*s,10000n):0n;
      const betrag=b.nachlass?.betragCent;
      je.set(j,{prozent:s?L.dezimal(b.nachlass.prozent):null,nachlassCent,wertungCent:b.geprueftCent-nachlassCent,
        betragCent:!s&&typeof betrag==='bigint'&&betrag>0n?betrag:null});
    });
    const folge=[...je.entries()].sort((a,b)=>a[1].wertungCent<b[1].wertungCent?-1:a[1].wertungCent>b[1].wertungCent?1:a[0]-b[0]),rang=new Map();
    folge.forEach(([j,w],k)=>rang.set(j,k>0&&folge[k-1][1].wertungCent===w.wertungCent?rang.get(folge[k-1][0]):k+1));
    return {je,rang,mitNachlass:[...je.values()].some(w=>w.nachlassCent>0n),aendert:[...rang.entries()].some(([j,r])=>r!==ps.bieter[j].rang)};
  }
  // Summe des Auftrags: geprüfte Summe abzüglich des Nachlasses laut Angebot, auch eines Betrags (nicht gewertet, aber
  // Inhalt des Angebots und damit des Auftrags; VHB 212 Nr. 3.7).
  function auftragssumme(ps,j){
    const b=ps?.bieter?.[j];if(!b)throw Error('Kein Vorschlag gewählt.');
    const w=wertung(ps).je.get(j)||{prozent:null,nachlassCent:0n,betragCent:null};
    const abzugCent=w.nachlassCent>0n?w.nachlassCent:w.betragCent??0n;
    return {geprueftCent:b.geprueftCent,prozent:w.prozent,betragCent:w.betragCent,abzugCent,nettoCent:b.geprueftCent-abzugCent};
  }
  // «abzüglich 2 % Nachlass (4.620,45 €)» oder «abzüglich des Nachlasses von 1.000,00 € laut Angebot».
  const abzugText=s=>s.prozent!==null?'abzüglich '+prozentDe(s.prozent)+' % Nachlass ('+L.euro(s.abzugCent)+')'
    :s.betragCent!==null?'abzüglich des Nachlasses von '+L.euro(s.betragCent)+' laut Angebot':'';

  // ---------- Kosten und Auftrag ----------
  const positionen=lv=>new Map([...L.allePositionen(lv)].map(({position:p})=>[p.id,p]));
  function kostenstand(lv,ps,j){
    const pos=positionen(lv),kk=L.kostenkontrolle(lv,lv?.kostenvorgaben||{}),auftrag=new Map();
    if(j!==null&&j!==undefined&&ps?.bieter?.[j])for(const z of ps.zeilen){
      if(z.typ!=='position'||z.art==='bedarf')continue;
      const w=z.werte[j],kg=pos.get(z.id)?.kg||'ohne';
      if(w?.gpCent!==null&&w?.gpCent!==undefined)auftrag.set(kg,(auftrag.get(kg)||0n)+w.gpCent);
    }
    const zeilen=kk.map(k=>{
      const a=j===null||j===undefined?null:(auftrag.get(k.kg)??0n);
      return {kg:k.kg,vorgabeCent:k.vorgabeCent,lvCent:k.lvCent,auftragCent:a,
        abweichungCent:a!==null&&k.vorgabeCent!==null?a-k.vorgabeCent:null,
        prozent:a!==null&&k.vorgabeCent>0n?Number(runde((a-k.vorgabeCent)*10000n,k.vorgabeCent))/100:null};
    });
    const summe=f=>zeilen.some(z=>z[f]!==null)?zeilen.reduce((s,z)=>s+(z[f]??0n),0n):null;
    return {zeilen,summe:{vorgabeCent:summe('vorgabeCent'),lvCent:summe('lvCent'),auftragCent:summe('auftragCent')}};
  }
  function auftragsLv(lv,ps,j){
    const b=ps?.bieter?.[j];if(!b)throw Error('Kein Vorschlag gewählt.');
    if(!b.vollstaendig)throw Error('Das Angebot von '+b.name+' ist unvollständig; für den Auftrag braucht jede Position einen Einheitspreis.');
    const st=JSON.parse(JSON.stringify(lv)),je=new Map(ps.zeilen.filter(z=>z.typ==='position').map(z=>[z.id,z.werte[j]]));
    for(const {position:p} of L.allePositionen(st)){const w=je.get(p.id);p.ep=L.dezimal(L.text(w.epM,3))}
    delete st.kostenvorgaben;
    return st;
  }

  // ---------- Was fehlt ----------
  function fehlt(dok,fall){
    const f=[],t=fall?.termine||{},a=fall?.angaben||{},ps=fall?.ps,j=fall?.vorschlag;
    const datum=(k,n)=>{if(!istDatum(t[k]))f.push(n)};
    if(!a.bauherrschaft?.name)f.push('Bauherrschaft');
    if(!a.bauvorhaben)f.push('Bauvorhaben');
    if(dok==='aufforderung'){datum('angebotsfrist','Angebotsfrist');datum('fragenBis','Fragen bis');datum('bindefrist','Bindefrist');if(!a.verfahren)f.push('Verfahren')}
    if(['bietergespraech','vorschlag','vermerk','auftrag','absagen'].includes(dok)&&!ps?.bieter?.length)f.push('Angebote');
    if(['vorschlag','vermerk','auftrag','absagen'].includes(dok)){
      const b=ps?.bieter?.[j];
      if(!b)f.push('Vorschlag');
      else{
        if(!b.vollstaendig)f.push('ein vollständiges Angebot als Vorschlag');
        else if(braucheBegruendung(ps,j)&&!String(fall.begruendung||'').trim())f.push('Begründung');
      }
    }
    if(dok==='vorschlag'){datum('entscheidung','Entscheidung bis');datum('bindefrist','Bindefrist')}
    if(dok==='vermerk'){datum('versand','Versand');datum('angebotsfrist','Angebotsfrist');if(!a.verfahren)f.push('Verfahren')}
    // Das Auftragsschreiben nennt Beginn und Fertigstellung als Vertragsfristen (VOB/B § 5 Abs. 1); ohne sie hätte der
    // Vertrag keine verbindlichen Fristen.
    if(dok==='auftrag'){datum('auftrag','Auftrag am');if(!a.bauherrschaft?.ort)f.push('Ort der Bauherrschaft');datum('ausfuehrungVon','Ausführung von');datum('ausfuehrungBis','Ausführung bis')}
    if(dok==='absagen'){datum('auftrag','Auftrag am');if(ps?.bieter?.length<2)f.push('weitere Angebote')}
    return f;
  }
  // Eine Begründung braucht es, wenn der Vorschlag nach der Wertung nicht Rang 1 ist oder Prüfhinweise hat (auch ein
  // Nachlass laut Datei: das Büro bestätigt, dass er ohne Bedingungen gilt).
  function braucheBegruendung(ps,j){
    const b=ps?.bieter?.[j];if(!b)return false;
    return wertung(ps).rang.get(j)!==1||P.bieterHinweise(b).length>0||ps.zeilen.some(z=>z.typ==='position'&&z.werte[j].flags.length);
  }
  const pruefeFall=(dok,fall)=>{const f=fehlt(dok,fall);if(f.length)throw Error('Für «'+DOKUMENTE[dok].titel+'» fehlt: '+f.join(', ')+'.')};

  // ---------- Bausteine ----------
  // Ausführungszeit aus den Terminen (Bauzeitenplan), sonst der Verweis auf ihn.
  const ausfuehrungText=t=>istDatum(t?.ausfuehrungVon)&&istDatum(t?.ausfuehrungBis)
    ?deDatum(t.ausfuehrungVon)+' bis '+deDatum(t.ausfuehrungBis)+', nach dem Bauzeitenplan des Projekts':'nach dem Bauzeitenplan des Projekts';
  const kopfzeile=fall=>({typ:'klein',text:BUERO.name+' · '+BUERO.ort+(fall.projekt?.nummer?' · Projekt '+fall.projekt.nummer:'')});
  const grunddaten=(fall,mehr=[])=>({typ:'felder',zeilen:[['Bauvorhaben',fall.angaben.bauvorhaben],['Bauherrschaft',adresse(fall.angaben.bauherrschaft).replace(/\n/g,', ')],
    ['Leistung',ve(fall.lv)+((fall.lv.gewerke||[]).length?' (Gewerk '+fall.lv.gewerke.join(', ')+')':'')],...mehr]});
  const euro=c=>L.euro(c);
  const angebotVom=(fall,j)=>deDatum(fall.angebote?.[j]?.datum);
  // Reihenfolge der Bieter: nach dem Rang der Wertung, unvollständige Angebote am Ende.
  const reihenfolge=ps=>{const w=wertung(ps);return ps.bieter.map((b,j)=>({b,j,rang:w.rang.get(j)??null})).sort((x,y)=>(x.rang??Infinity)-(y.rang??Infinity)||x.j-y.j)};
  function angeboteTabelle(fall,{mitBrutto=true}={}){
    const w=wertung(fall.ps),mit=w.mitNachlass;
    const kopf=['Rang','Bieter','Geprüfte Summe netto',...(mit?['Wertungs-\nsumme netto']:[]),...(mitBrutto?['brutto']:[]),'zum bepreisten LV'];
    const breiten=mit?(mitBrutto?[9,23,17,18,18,15]:[9,37,19,19,16]):(mitBrutto?[9,37,19,17,18]:[10,44,24,22]);
    return {typ:'tabelle',kopf,breiten,rechts:kopf.map((_,i)=>i).filter(i=>i>=2),
      zeilen:reihenfolge(fall.ps).map(({b,j,rang})=>{
        const x=w.je.get(j),summe=x?x.wertungCent:b.geprueftCent;
        return [rang?String(rang):'–',b.name+(b.ort?', '+b.ort:'')+(b.vollstaendig?'':' (unvollständig)'),euro(b.geprueftCent),
          ...(mit?[x?euro(x.wertungCent)+(x.nachlassCent>0n?'\n(−'+prozentDe(x.prozent)+' %)':''):'–']:[]),
          ...(mitBrutto?[euro(brutto(summe,fall.lv))]:[]),b.abweichungLv===null?'–':P.prozentText(b.abweichungLv)];
      })};
  }
  // Feststellungen der Prüfung je Bieter, als Ergebnis formuliert (für Vorschlag und Vermerk; keine offenen Punkte).
  function feststellungen(b,{ps=null,j=null}={}){
    const h=[],n=(x,eins,mehr)=>x+' '+(x===1?eins:mehr);
    const x=ps&&j!==null&&j!==undefined?wertung(ps).je.get(j):null;
    if(!b.vollstaendig)h.push('unvollständig ('+[b.fehlen?n(b.fehlen,'Position fehlt','Positionen fehlen'):'',b.ohnePreis?n(b.ohnePreis,'Position ohne Preis','Positionen ohne Preis'):''].filter(Boolean).join(', ')+'), ohne Rang');
    if(b.rechenfehler)h.push(n(b.rechenfehler,'Rechenfehler','Rechenfehler')+', gewertet mit dem Einheitspreis');
    if(b.summeAbweichend)h.push('Summe laut Angebot '+euro(b.angebotCent));
    if(b.mengen)h.push(n(b.mengen,'Menge im Angebot geändert','Mengen im Angebot geändert')+', gewertet mit den Mengen des LV');
    if(b.nachlass){
      if(nachlassSkaliert(b))h.push('Nachlass '+prozentDe(L.dezimal(b.nachlass.prozent))+' % laut GAEB-Datei'+(x?', gewertet: Wertungssumme '+euro(x.wertungCent):''));
      else if(typeof b.nachlass.betragCent==='bigint'&&b.nachlass.betragCent>0n)h.push('Nachlass '+euro(b.nachlass.betragCent)+' als Betrag angeboten, nicht gewertet (gewertet werden Nachlässe in Prozent), bleibt Teil des Angebots');
    }
    if(b.nullpreise)h.push(n(b.nullpreise,'Nullpreis','Nullpreise'));
    if(b.minuspreise)h.push(n(b.minuspreise,'negativer Einheitspreis','negative Einheitspreise'));
    if(b.mischkalkulation)h.push('Hinweis auf Mischkalkulation: '+n(b.ueber,'Position','Positionen')+' mehr als '+P.GRENZE+' % über, '+n(b.unter,'Position','Positionen')+' mehr als '+P.GRENZE+' % unter dem Median');
    if(b.abstandNaechster!==null&&b.abstandNaechster>=P.AUFGREIFEN[0])h.push(String(b.abstandNaechster).replace('.',',')+' % unter dem nächsten Angebot');
    if(b.fremd.length)h.push(n(b.fremd.length,'Position','Positionen')+' im Angebot, die das LV nicht kennt');
    return h;
  }
  const hinweisAbsaetze=fall=>reihenfolge(fall.ps).map(({b,j})=>{const h=feststellungen(b,{ps:fall.ps,j});return {typ:'absatz',text:b.name+': '+(h.length?h.join('; ')+'.':'ohne Auffälligkeiten.')}});
  function kostenTabelle(fall){
    const k=kostenstand(fall.lv,fall.ps,fall.vorschlag);
    const z=k.zeilen.map(x=>['KG '+x.kg,x.vorgabeCent===null?'–':euro(x.vorgabeCent),euro(x.lvCent),x.auftragCent===null?'–':euro(x.auftragCent),
      x.abweichungCent===null?'–':euro(x.abweichungCent)+(x.prozent!==null?'\n('+P.prozentText(x.prozent)+')':'')]);
    if(k.zeilen.length>1)z.push(['Summe',k.summe.vorgabeCent===null?'–':euro(k.summe.vorgabeCent),euro(k.summe.lvCent),k.summe.auftragCent===null?'–':euro(k.summe.auftragCent),
      k.summe.auftragCent!==null&&k.summe.vorgabeCent!==null?euro(k.summe.auftragCent-k.summe.vorgabeCent):'–']);
    // Ein Nachlass gilt für das ganze Angebot: je Kostengruppe stehen die Beträge davor, darunter der Nachlass und die Summe danach.
    const s=fall.ps?.bieter?.[fall.vorschlag]?auftragssumme(fall.ps,fall.vorschlag):null;
    if(s&&s.abzugCent>0n&&k.summe.auftragCent!==null){
      const nach=k.summe.auftragCent-s.abzugCent;
      z.push(['Nachlass','–','–',euro(-s.abzugCent),'–'],
        ['Nach Nachlass',k.summe.vorgabeCent===null?'–':euro(k.summe.vorgabeCent),euro(k.summe.lvCent),euro(nach),k.summe.vorgabeCent===null?'–':euro(nach-k.summe.vorgabeCent)]);
    }
    return {typ:'tabelle',kopf:['KG','Kosten-\nberechnung','Bepreistes LV','Vorschlag','Abweichung zur\nKostenberechnung'],breiten:[12,21,20,20,27],rechts:[1,2,3,4],zeilen:z};
  }

  // ---------- Dokumente ----------
  // An jeden Bieter dasselbe Schreiben, ohne die Namen der anderen: die Namen der aufgeforderten Unternehmen sind geheim
  // zu halten (VOB/A § 12a Abs. 3). Sie stehen im Vergabevermerk.
  function aufforderung(fall){
    pruefeFall('aufforderung',fall);
    const t=fall.termine,a=fall.angaben;
    const neben=NEBENANGEBOTE[a.nebenangebote]||NEBENANGEBOTE.mitHaupt;
    return [kopfzeile(fall),{typ:'titel',text:'Aufforderung zur Abgabe eines Angebots'},{typ:'unter',text:ve(fall.lv)+' · '+a.bauvorhaben},
      grunddaten(fall,[['Verfahren',a.verfahren],['Angebotsfrist',deDatum(t.angebotsfrist)+(t.uhrzeit?', '+t.uhrzeit+' Uhr':'')],
        ['Angebot an','die Bauherrschaft'],
        ['Abgabe','in Textform per E-Mail an die Projektleitung von '+BUERO.name+': Angebotsschreiben und Leistungsverzeichnis als GAEB-Datei (X84) und als PDF'],
        ['Fragen','bis '+deDatum(t.fragenBis)+' in Textform, ebenso Hinweise auf Unklarheiten in den Vergabeunterlagen; die Antworten erhalten alle Bieter gleich'],
        ['Bindefrist','bis '+deDatum(t.bindefrist)],['Nebenangebote',neben],
        ['Zuschlagskriterium','der Preis: die geprüfte Angebotssumme netto ohne Bedarfspositionen, abzüglich eines Nachlasses ohne Bedingungen in Prozent'],
        ...(istDatum(t.auftrag)?[['Auftrag','geplant am '+deDatum(t.auftrag)]]:[]),
        ['Ausführung',ausfuehrungText(t)]]),
      {typ:'absatz',text:'Sehr geehrte Damen und Herren,\nim Auftrag der Bauherrschaft bitten wir Sie um ein Angebot für die Leistungen des beiliegenden Leistungsverzeichnisses.'},
      {typ:'h2',text:'Zum Angebot'},
      {typ:'absatz',text:'Bitte jede Position mit Einheitspreis und Gesamtbetrag anbieten, in Euro, netto, mit zwei Nachkommastellen. Ein Angebot, in dem geforderte Preise fehlen, ist unvollständig; fehlende Preise werden grundsätzlich nicht nachgefordert. '+
        'Bedarfspositionen sind gekennzeichnet; bitte auch sie mit Einheitspreis anbieten, sie zählen nicht zur Angebotssumme.'},
      {typ:'absatz',text:'Bitte die Mengen und Texte des Leistungsverzeichnisses nicht ändern; gewertet wird mit den Mengen des Leistungsverzeichnisses. Stimmt ein Gesamtbetrag nicht mit Menge × Einheitspreis überein, gilt der Einheitspreis.'},
      {typ:'absatz',text:'Preisnachlässe ohne Bedingungen bitte nur als Prozentsatz auf die Angebotssumme in der GAEB-Datei (X84) angeben; nur so angegebene werden bei der Wertung berücksichtigt. '+
        'Skonti und Nachlässe mit Bedingungen werden nicht gewertet; nicht gewertete Nachlässe bleiben Teil des Angebots.'},
      {typ:'absatz',text:'Fabrikate und Typen bitte dort angeben, wo das Leistungsverzeichnis es verlangt; Nachweise nach den Vorbemerkungen. '+
        'Grundlage des Vertrags sind die Vergabeunterlagen, die VOB/B und die VOB/C in der bei Vertragsschluss geltenden Fassung; Allgemeine Geschäftsbedingungen des Bieters werden nicht Vertragsbestandteil. '+
        'Die Angebote werden vertraulich behandelt und erst nach Ablauf der Angebotsfrist geprüft.'},
      {typ:'absatz',text:'Anlagen: Leistungsverzeichnis '+ve(fall.lv)+' als GAEB-Datei (X83) und als PDF, mit Vorbemerkungen; Pläne nach Planliste; Vertragsbedingungen.'},
      {typ:'absatz',text:'Mit freundlichen Grüßen\n'+BUERO.name+'\nim Auftrag der Bauherrschaft'}];
  }

  // Fragen aus den Prüfhinweisen eines Bieters, dazu feste Punkte.
  function gespraechsPunkte(fall,j){
    const ps=fall.ps,b=ps.bieter[j],punkte=[];
    for(const z of ps.zeilen){
      if(z.typ!=='position')continue;
      const w=z.werte[j],pos='Position '+z.oz+' '+z.kurztext;
      for(const f of w.flags){
        if(f==='rechen')punkte.push([pos,'Gesamtbetrag im Angebot '+euro(w.details.angebotCent)+', gerechnet '+euro(w.details.gerechnetCent)+'. Es gilt der Einheitspreis; bitte bestätigen.']);
        if(f==='ueber')punkte.push([pos,'Einheitspreis '+P.prozentText(w.abMedian)+' zum Median der Angebote. Was ist eingerechnet (Leistungsumfang, Material, Montage)?']);
        if(f==='unter')punkte.push([pos,'Einheitspreis '+P.prozentText(w.abMedian)+' zum Median der Angebote. Ist die Leistung vollständig kalkuliert?']);
        if(f==='null')punkte.push([pos,'Einheitspreis 0,00 €. Ist die Leistung in anderen Positionen enthalten, und in welchen?']);
        if(f==='minus')punkte.push([pos,'Negativer Einheitspreis. Bitte erläutern.']);
        if(f==='menge')punkte.push([pos,'Menge im Angebot '+String(L.dezimal(w.details.menge)).replace('.',',')+' statt '+String(L.dezimal(z.menge)).replace('.',',')+' '+z.einheit+'. Gerechnet wird mit der Menge des LV; bitte bestätigen.']);
        // Fehlende Preise: grundsätzlich nicht nachfordern (VOB/A § 16a Abs. 2), außer bei unwesentlichen Positionen,
        // die die Reihenfolge auch mit dem höchsten Preis der anderen Bieter nicht ändern.
        if(f==='ohnePreis'||f==='fehlt')punkte.push([pos,'Ohne Einheitspreis: das Angebot ist unvollständig. Nachgefordert wird der Preis nur, wenn die Position unwesentlich ist und die Reihenfolge auch mit dem höchsten Preis der anderen Bieter gleich bleibt (VOB/A § 16a Abs. 2 als Vorbild).']);
      }
    }
    if(b.mischkalkulation)punkte.push(['Kalkulation','Einzelne Einheitspreise liegen weit über, andere weit unter dem Median (Hinweis auf Mischkalkulation). Bitte die Kalkulation dieser Positionen erläutern.']);
    if(b.abstandNaechster!==null&&b.abstandNaechster>=P.AUFGREIFEN[0])punkte.push(['Angemessenheit',String(b.abstandNaechster).replace('.',',')+' % unter dem nächsten Angebot. Bitte die Preisermittlung erläutern (Aufklärung in Textform, VOB/A § 16d Abs. 1 als Vorbild).']);
    if(b.nachlass)punkte.push(['Nachlass','Nachlass laut Datei '+(b.nachlass.prozent!==null?prozentDe(L.dezimal(b.nachlass.prozent))+' %':euro(b.nachlass.betragCent))+'. Gilt er ohne Bedingungen?'+
      (b.nachlass.prozent===null&&typeof b.nachlass.betragCent==='bigint'&&b.nachlass.betragCent>0n?' Als Betrag wird er nicht gewertet, bleibt aber Teil des Angebots.':'')]);
    punkte.push(['Fabrikate','Fabrikate und Typen wie angeboten; Muster und Nachweise nach den Vorbemerkungen.']);
    punkte.push(['Termine','Werk- und Montageplanung, Lieferzeit und Montage nach dem Bauzeitenplan möglich?']);
    punkte.push(['Nachunternehmer','Werden Leistungen an Nachunternehmer vergeben, und welche?']);
    return punkte;
  }
  function bietergespraech(fall,j){
    pruefeFall('bietergespraech',fall);
    const b=fall.ps.bieter[j];if(!b)throw Error('Bieter fehlt.');
    const punkte=gespraechsPunkte(fall,j);
    const rang=wertung(fall.ps).rang.get(j);
    return [kopfzeile(fall),{typ:'titel',text:'Bietergespräch'},{typ:'unter',text:ve(fall.lv)+' · '+b.name},
      grunddaten(fall,[['Bieter',[b.name,b.ort].filter(Boolean).join(', ')],...(angebotVom(fall,j)?[['Angebot vom',angebotVom(fall,j)]]:[]),
        ['Geprüfte Summe netto',euro(b.geprueftCent)],['Rang',rang?String(rang):'unvollständig'],['Teilnehmende',''],['Datum, Ort','']]),
      // Aufklärung, keine Nachverhandlung; Ergebnisse geheim und in Textform (VOB/A § 15 Abs. 1 und 3 als Vorbild).
      {typ:'klein',text:'Vertraulich. Gegenstand ist die Aufklärung des Angebots: Inhalt, Preise, Fabrikate, Termine. Die Ergebnisse werden hier in Textform festgehalten und nicht an andere Bieter weitergegeben.'},
      {typ:'h2',text:'Zu klären'},
      {typ:'tabelle',kopf:['Nr.','Thema','Frage','Antwort des Bieters'],breiten:[6,24,38,32],
        zeilen:punkte.map(([thema,frage],i)=>[String(i+1),thema,frage,''])},
      {typ:'h2',text:'Ergebnis'},
      {typ:'auswahl',zeilen:['Preise aufgeklärt; das Angebot bleibt in der Wertung.','Aufklärung in Textform nachgefordert bis:','Angebot wird nicht weiter berücksichtigt; Begründung im Vergabevermerk.']},
      {typ:'unterschrift',links:BUERO.name,rechts:'Bieter: '+b.name+' (bestätigt)'}];
  }

  // Erklärung unter der Tabelle der Angebote (Vorschlag und Vermerk).
  const summenErklaerung=(fall,{mitBrutto=true}={})=>{const mit=wertung(fall.ps).mitNachlass;
    return 'Geprüfte Summe: Einheitspreise der Bieter mit den Mengen des Leistungsverzeichnisses, ohne Bedarfspositionen.'+
      (mit?' Wertungssumme: die geprüfte Summe abzüglich eines Nachlasses ohne Bedingungen in Prozent laut GAEB-Datei.':'')+
      (mitBrutto?' Brutto mit '+ustText(fall.lv)+' % Umsatzsteuer.':'')+' Einen Rang haben nur vollständige Angebote, nach der '+(mit?'Wertungssumme':'geprüften Summe')+'.'};
  // «226.401,95 € netto (geprüfte Summe 231.022,40 € abzüglich 2 % Nachlass (4.620,45 €)), 269.418,32 € brutto»
  const summeSatz=(fall,s)=>euro(s.nettoCent)+' netto'+(s.abzugCent>0n?' (geprüfte Summe '+euro(s.geprueftCent)+' '+abzugText(s)+')':'')+', '+euro(brutto(s.nettoCent,fall.lv))+' brutto';
  function vorschlag(fall){
    pruefeFall('vorschlag',fall);
    const t=fall.termine,a=fall.angaben,j=fall.vorschlag,b=fall.ps.bieter[j],s=auftragssumme(fall.ps,j);
    const begr=String(fall.begruendung||'').trim()||'Das Angebot ist vollständig, rechnerisch geprüft und nach der Wertung das wirtschaftlichste; Zuschlagskriterium ist der Preis. Der Preisspiegel je Position zeigt keine Auffälligkeiten.';
    return [kopfzeile(fall),{typ:'titel',text:'Vergabevorschlag'},{typ:'unter',text:ve(fall.lv)+' · '+a.bauvorhaben},
      grunddaten(fall,[['Verfahren',a.verfahren],['Angebote',fall.ps.bieter.length+' eingegangen'+(istDatum(t.angebotsfrist)?', Angebotsfrist '+deDatum(t.angebotsfrist):'')],
        ['Zuschlagskriterium','Preis'],['Bindefrist','bis '+deDatum(t.bindefrist)],['Entscheidung erbeten bis',deDatum(t.entscheidung)]]),
      {typ:'h2',text:'Angebote'},angeboteTabelle(fall),
      {typ:'klein',text:summenErklaerung(fall)},
      {typ:'h2',text:'Prüfung und Wertung'},
      {typ:'absatz',text:'Alle Angebote wurden rechnerisch geprüft; bei Abweichungen gilt der Einheitspreis. Der Preisspiegel je Position vergleicht die Einheitspreise mit dem bepreisten Leistungsverzeichnis des Büros und untereinander. Gewertet wird nach dem Preis.'},
      ...hinweisAbsaetze(fall),
      {typ:'h2',text:'Kosten je Kostengruppe, netto'},kostenTabelle(fall),
      {typ:'h2',text:'Vorschlag'},
      {typ:'absatz',text:'Wir schlagen vor, den Auftrag an '+b.name+(b.ort?', '+b.ort+',':'')+' zu erteilen: Auftragssumme '+summeSatz(fall,s)+'.'+
        (s.betragCent!==null?' Der Nachlass als Betrag ist nicht gewertet, gehört aber zum Angebot und damit zum Auftrag.':'')},
      {typ:'absatz',text:begr},
      {typ:'h2',text:'Entscheidung der Bauherrschaft'},
      {typ:'auswahl',zeilen:['Einverstanden: Auftrag an '+b.name+'.','Nicht einverstanden; Rückfrage an das Büro.']},
      {typ:'unterschrift',links:BUERO.name+', Projektleitung',rechts:'Bauherrschaft: Ort, Datum, Unterschrift'}];
  }

  // Ergebnis je Bieter für den Vermerk: berücksichtigt, vorgeschlagen oder nicht, und warum (VOB/A § 20 Abs. 1 Nr. 4, 5, 7).
  function ergebnisJeBieter(fall){
    const j=fall.vorschlag,w=wertung(fall.ps),rv=w.rang.get(j);
    return reihenfolge(fall.ps).map(({b,j:i,rang})=>({typ:'absatz',text:b.name+': '+(
      i===j?'Rang '+rang+', vorgeschlagen'+(rang!==1?'; Gründe in der Begründung':'')+'.'
      :!b.vollstaendig?'unvollständig, ohne Rang; nicht gewertet.'
      :rang<rv||rang===rv?'Rang '+rang+', nicht vorgeschlagen; Gründe in der Begründung.'
      :'Rang '+rang+', nicht vorgeschlagen: höherer Preis nach der Wertung.')}));
  }
  function vermerk(fall){
    pruefeFall('vermerk',fall);
    const t=fall.termine,a=fall.angaben,j=fall.vorschlag,b=fall.ps.bieter[j],plan=fall.plan||{},w=wertung(fall.ps),s=auftragssumme(fall.ps,j);
    const kk=kostenstand(fall.lv,fall.ps,j);
    const ablauf=[['Freigabe der Vergabeunterlagen durch die Bauherrschaft',plan.freigabe],['Versand an '+fall.ps.bieter.length+' Bieter',t.versand],
      ['Fragen der Bieter bis',t.fragenBis],['Ablauf der Angebotsfrist',t.angebotsfrist],['Prüfung und Preisspiegel bis',plan.pruefungBis],
      ['Vergabevorschlag',t.vorschlag],['Entscheidung der Bauherrschaft',t.entscheidung],['Auftrag',t.auftrag],['Ende der Bindefrist',t.bindefrist]]
      .filter(([,d])=>istDatum(d)).map(([s,d])=>[s,deDatum(d)]);
    const begr=String(fall.begruendung||'').trim();
    return [kopfzeile(fall),{typ:'titel',text:'Vergabevermerk'},{typ:'unter',text:ve(fall.lv)+' · '+a.bauvorhaben},
      grunddaten(fall,[['Verfahren',a.verfahren],['Bepreistes LV',euro(L.rechne(fall.lv).nettoCent)+' netto'],
        ...(kk.summe.vorgabeCent!==null?[['Kostenberechnung',euro(kk.summe.vorgabeCent)+' netto']]:[])]),
      {typ:'h2',text:'Ablauf'},{typ:'tabelle',kopf:['Schritt','Termin'],breiten:[70,30],zeilen:ablauf},
      {typ:'klein',text:'Termine aus dem Vergabeterminplan des Projekts und den Angaben der Vergabe.'},
      {typ:'h2',text:'Angebote'},
      {typ:'tabelle',kopf:['Bieter','Angebot vom','Summe laut Angebot','Geprüfte Summe',...(w.mitNachlass?['Wertungs-\nsumme']:[]),'Rang'],
        breiten:w.mitNachlass?[28,14,16,16,16,10]:[34,16,18,18,14],rechts:w.mitNachlass?[2,3,4]:[2,3],
        zeilen:reihenfolge(fall.ps).map(({b:x,j:i,rang})=>[x.name+(x.vollstaendig?'':' (unvollständig)'),angebotVom(fall,i)||'–',x.angebotCent===null?'–':euro(x.angebotCent),euro(x.geprueftCent),
          ...(w.mitNachlass?[w.je.has(i)?euro(w.je.get(i).wertungCent):'–']:[]),rang?String(rang):'–'])},
      {typ:'klein',text:summenErklaerung(fall,{mitBrutto:false})},
      {typ:'h2',text:'Prüfung und Wertung'},
      {typ:'absatz',text:'Rechnerische Prüfung mit den Mengen des Leistungsverzeichnisses; bei Abweichungen gilt der Einheitspreis. Preisspiegel je Position mit dem bepreisten Leistungsverzeichnis als Bezug; auffällig sind ab drei Preisen Einheitspreise mehr als '+P.GRENZE+' % über oder unter dem Median. '+
        'Zuschlagskriterium ist der Preis; Nachlässe ohne Bedingungen zählen, wenn sie als Prozentsatz in der GAEB-Datei stehen, Skonti nicht.'},
      ...hinweisAbsaetze(fall),
      {typ:'h2',text:'Ergebnis je Bieter'},
      ...ergebnisJeBieter(fall),
      {typ:'h2',text:'Ergebnis'},
      {typ:'absatz',text:'Vorschlag: Auftrag an '+b.name+(b.ort?', '+b.ort:'')+', '+euro(s.nettoCent)+' netto'+(s.abzugCent>0n?' nach Nachlass':'')+' ('+euro(brutto(s.nettoCent,fall.lv))+' brutto).'+(begr?' '+begr:'')},
      kostenTabelle(fall),
      {typ:'unterschrift',links:'Aufgestellt: '+BUERO.name,rechts:'Ort, Datum'}];
  }

  function auftrag(fall){
    pruefeFall('auftrag',fall);
    const t=fall.termine,a=fall.angaben,j=fall.vorschlag,b=fall.ps.bieter[j],g=fall.angebote?.[j]||{};
    const bh=a.bauherrschaft,s=auftragssumme(fall.ps,j),netto=s.nettoCent,br=brutto(netto,fall.lv),vom=angebotVom(fall,j);
    // Zuschlag nach der Bindefrist oder mit Änderungen (hier: die Mengen des LV statt geänderter Mengen im Angebot) ist
    // ein neuer Antrag (BGB § 150); der Bieter soll sich unverzüglich erklären (VOB/A § 18 Abs. 2 als Vorbild).
    const spaet=istDatum(t.bindefrist)&&t.auftrag>t.bindefrist,mengen=b.mengen>0;
    const annahme=[...(spaet?['Die Bindefrist Ihres Angebots endete am '+deDatum(t.bindefrist)+'.']:[]),
      ...(mengen?['Grundlage des Auftrags sind die Mengen des Leistungsverzeichnisses; Ihr Angebot nannte bei '+b.mengen+(b.mengen===1?' Position eine andere Menge.':' Positionen andere Mengen.')]:[])];
    return [{typ:'klein',text:adresse(bh).replace(/\n/g,' · ')},
      {typ:'absatz',text:adresse({...(g.bieter||{}),name:b.name})},
      {typ:'absatz',text:bh.ort+', '+deDatum(t.auftrag)},
      {typ:'h1',text:'Auftrag: '+ve(fall.lv)},
      {typ:'absatz',text:'Sehr geehrte Damen und Herren,\nauf Grundlage Ihres Angebots'+(vom?' vom '+vom:'')+' erteilen wir Ihnen den Auftrag für die folgenden Leistungen:'},
      {typ:'felder',zeilen:[['Bauvorhaben',a.bauvorhaben],['Leistung',ve(fall.lv)],
        ...(s.prozent!==null?[['Nachlass',prozentDe(s.prozent)+' % ohne Bedingungen auf die Abrechnungssumme, laut Ihrem Angebot']]
          :s.betragCent!==null?[['Nachlass',euro(s.betragCent)+' auf die Abrechnungssumme, laut Ihrem Angebot']]:[]),
        ['Auftragssumme',(s.abzugCent>0n?'geprüfte Angebotssumme '+euro(s.geprueftCent)+' netto, abzüglich Nachlass '+euro(s.abzugCent)+': ':'')+
          euro(netto)+' netto zuzüglich '+ustText(fall.lv)+' % Umsatzsteuer ('+euro(br-netto)+'), '+euro(br)+' brutto; vorläufig, nach den Mengen des Leistungsverzeichnisses'],
        ['Vertragsart','Einheitspreisvertrag: abgerechnet wird nach Aufmaß mit den Einheitspreisen des Angebots'],
        ['Ausführungsfristen','Beginn der Ausführung am '+deDatum(t.ausfuehrungVon)+', Fertigstellung bis '+deDatum(t.ausfuehrungBis)+
          ' (Vertragsfristen); Werk- und Montageplanung ab Auftrag; weitere Termine nach dem Bauzeitenplan des Projekts (Einzelfristen, keine Vertragsfristen)'],
        ['Objektüberwachung',BUERO.name]]},
      // Rangfolge nach VOB/B § 1 Abs. 2, dieses Schreiben vorn; die VOB/C gehört nach § 1 Abs. 1 dazu.
      {typ:'h2',text:'Vertragsbestandteile'},
      {typ:'absatz',text:'Bei Widersprüchen gelten sie in dieser Reihenfolge:\n1. dieses Auftragsschreiben\n2. die Leistungsbeschreibung: das Leistungsverzeichnis in der Auftragsfassung (GAEB X86) mit Vorbemerkungen und Ihren Einheitspreisen, '+
        'die Angaben Ihres Angebots'+(vom?' vom '+vom:'')+' zu Fabrikaten und Typen und die Pläne nach Planliste\n3. die Vertragsbedingungen der Vergabeunterlagen'+
        '\n4. die Allgemeinen Technischen Vertragsbedingungen für Bauleistungen (VOB/C)\n5. die VOB/B in der bei Vertragsschluss geltenden Fassung'},
      {typ:'absatz',text:'Allgemeine Geschäftsbedingungen des Auftragnehmers werden nicht Vertragsbestandteil.'},
      {typ:'absatz',text:annahme.length?annahme.join(' ')+' Bitte erklären Sie uns deshalb unverzüglich in Textform, ob Sie den Auftrag so annehmen.'
        :'Bitte bestätigen Sie den Eingang dieses Auftrags innerhalb von 7 Kalendertagen in Textform.'},
      {typ:'absatz',text:'Mit freundlichen Grüßen'},
      {typ:'unterschrift',links:'Auftraggeber: '+bh.name,rechts:'Auftrag bestätigt: '+b.name+', Ort, Datum'}];
  }

  function absagen(fall){
    pruefeFall('absagen',fall);
    const t=fall.termine,j=fall.vorschlag,bl=[];
    fall.ps.bieter.forEach((b,i)=>{
      if(i===j)return;
      if(bl.length)bl.push({typ:'umbruch'});
      bl.push(kopfzeile(fall),{typ:'absatz',text:adresse({...(fall.angebote?.[i]?.bieter||{}),name:b.name})},
        {typ:'absatz',text:BUERO.ort+', '+deDatum(t.auftrag)},
        {typ:'h1',text:'Ihr Angebot: '+ve(fall.lv)},
        {typ:'absatz',text:'Sehr geehrte Damen und Herren,\nvielen Dank für Ihr Angebot'+(angebotVom(fall,i)?' vom '+angebotVom(fall,i):'')+' für das Bauvorhaben '+fall.angaben.bauvorhaben+
          '. Nach Prüfung und Wertung der Angebote hat die Bauherrschaft den Auftrag an einen anderen Bieter vergeben.'},
        {typ:'absatz',text:'Wir danken Ihnen für Ihre Mühe und würden uns freuen, Sie bei künftigen Projekten wieder anzufragen.'},
        {typ:'absatz',text:'Mit freundlichen Grüßen\n'+BUERO.name+'\nim Auftrag der Bauherrschaft'});
    });
    return bl;
  }

  // Auftragspreise für Kostenberechnung und Datenpool: je Position Einheitspreis und Gesamtbetrag des Auftrags mit Herkunft.
  function auftragspreise(fall,{stand=''}={}){
    pruefeFall('auftrag',fall);
    const j=fall.vorschlag,b=fall.ps.bieter[j],pos=positionen(fall.lv),erste=7,zeilen=[];
    const herkunft='Angebot '+b.name+(angebotVom(fall,j)?' vom '+angebotVom(fall,j):'');
    for(const z of fall.ps.zeilen){
      if(z.typ!=='position')continue;
      const w=z.werte[j],r=erste+zeilen.length,p=pos.get(z.id)||{};
      zeilen.push([z.oz,z.kurztext,z.art==='bedarf'?'Bedarf':z.art==='pauschal'?'Pauschal':'',p.kg||'',Number(L.dezimal(z.menge)??0),z.einheit,
        {betrag:Number(w.epM)/1000},{formel:'ROUND(E'+r+'*G'+r+',2)',wert:String(Number(w.gpCent)/100),betrag:true},
        z.lvEpM===null?'':{betrag:Number(z.lvEpM)/1000},w.abMedian===null?'':P.prozentText(w.abMedian),herkunft]);
    }
    const letzte=erste+Math.max(zeilen.length,1)-1,summeZeile=erste+zeilen.length;
    zeilen.push(['','Auftragssumme netto (ohne Bedarfspositionen)','','','','','',{formel:'SUMIF($C$'+erste+':$C$'+letzte+',"<>Bedarf",H'+erste+':H'+letzte+')',wert:String(Number(b.geprueftCent)/100),betrag:true},'','','']);
    // Nachlass laut Angebot (Prozent oder Betrag) und die Summe danach; die Einheitspreise oben sind die vor dem Nachlass.
    const s=auftragssumme(fall.ps,j);
    if(s.abzugCent>0n){
      const nz=erste+zeilen.length;
      zeilen.push(['',s.prozent!==null?'Nachlass '+prozentDe(s.prozent)+' % laut Angebot':'Nachlass laut Angebot (Betrag)','','','','','',
        s.prozent!==null?{formel:'-ROUND(H'+summeZeile+'*'+s.prozent+'/100,2)',wert:String(-Number(s.abzugCent)/100),betrag:true}:{betrag:-Number(s.abzugCent)/100},'','','']);
      zeilen.push(['','Auftragssumme netto nach Nachlass','','','','','',{formel:'H'+summeZeile+'+H'+nz,wert:String(Number(s.nettoCent)/100),betrag:true},'','','']);
    }
    return {name:'Auftragspreise',titel:'Auftragspreise · '+ve(fall.lv),untertitel:'Einheitspreise des Auftrags, netto; Herkunft für Kostenberechnung und Datenpool.',
      projekt:[fall.projekt?.nummer,fall.projekt?.name].filter(Boolean).join(' · '),stand,
      koepfe:['OZ','Leistung','Art','KG','Menge','Einheit','EP Auftrag','GP Auftrag','EP bepreistes LV','zum Median','Herkunft'],
      breiten:[10,40,9,7,9,7,13,14,13,11,34],zeilen,fixiert:{spalten:2,zeilen:6},kopfzeile:BUERO.name};
  }

  const BAUER={aufforderung,vorschlag,vermerk,auftrag,absagen};
  // Ein Dokument als {titel, bloecke, fusszeile, datei} für projektdokumente-export.js docx.
  function dokument(dok,fall,{bieter=null}={}){
    const d=DOKUMENTE[dok];if(!d)throw Error('Unbekanntes Dokument: '+dok);
    const bloecke=dok==='bietergespraech'?bietergespraech(fall,bieter):BAUER[dok](fall);
    const zusatz=dok==='bietergespraech'?'_'+fall.ps.bieter[bieter].name:'';
    const datei=(d.datei+'_'+(fall.lv.ve?'VE'+fall.lv.ve:'LV')+zusatz).replace(/[ÄÖÜäöüß]/g,c=>({Ä:'Ae',Ö:'Oe',Ü:'Ue',ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^\w.-]+/g,'_')+'.docx';
    // Fußzeile kurz, damit «Seite x von y» in die Zeile passt; das Auftragsschreiben ist ein Schreiben der Bauherrschaft.
    const kurzVe=fall.lv.ve?'VE '+fall.lv.ve:'LV';
    return {titel:d.titel+' · '+ve(fall.lv),bloecke,fusszeile:(dok==='auftrag'?'Vorbereitet von ':'')+BUERO.name+' · '+d.titel+' · '+kurzVe,datei};
  }

  return Object.freeze({BUERO,DOKUMENTE,NEBENANGEBOTE,RESERVE_KT,FRAGEN_KT,termine,pruefe,wertung,auftragssumme,kostenstand,auftragsLv,fehlt,braucheBegruendung,feststellungen,
    gespraechsPunkte,aufforderung,bietergespraech,vorschlag,vermerk,auftrag,absagen,auftragspreise,dokument,deDatum,plusKT});
});
