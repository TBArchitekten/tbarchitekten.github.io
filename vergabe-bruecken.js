/*
 * TBA Office · Vergabe im Projekt → Kostenvergleich und Entscheidungsliste (19.12.2026, Claude; Gari: «haz todos los
 * pendientes que faltan del LPH6-7»). Rein und ohne DOM; braucht lv-kern.js und kostenvergleich-kern.js.
 *  - kostenvergleich({lv, ps, angebote, vergabe, vorhanden, heute}): der Stand eines Kostenvergleichs (Schema
 *    tba.office.kostenvergleich.v1) aus dem Preisspiegel. Je Bieter die geprüften Beträge netto, wie der Preisspiegel
 *    sie rechnet (Menge des LV × Einheitspreis des Bieters); je Titel des LV eine Teilleistung, Bedarfspositionen getrennt
 *    unter «Weitere Leistungen». Fehlt einem Bieter in einem Titel ein Preis, bleibt der Betrag leer und die Zeile steht
 *    auf «nachfragen» mit Teilsumme und Ordnungszahlen: so ist das Angebot auch im Kostenvergleich unvollständig und ohne
 *    Rang, wie im Preisspiegel. Hat er im Titel nichts angeboten, «nicht angeboten» (nie 0 €). Ein vorhandener Kostenvergleich behält, was das
 *    Büro dort ergänzt hat: Verknüpfungen mit der Kostenberechnung, Notizen, Übernahmen, Gruppen, weitere Bieter und
 *    Zeilen.
 *  - entscheidung({lv, ps, angebote, vergabe, vergabeId, heute}): die Zeile für die Entscheidungsliste (Status
 *    «vorbereitet», nie eine Entscheidung; vorlegen und entscheiden bleiben in der Liste): Frage an die Bauherrschaft, je
 *    vollständigem Angebot eine Option, nach dem Rang der Wertung (vergabe-dokumente.js wertung: geprüfte Summe abzüglich
 *    eines Nachlasses in Prozent laut GAEB-Datei) und mit der Summe des Auftrags, Empfehlung und Begründung des Büros,
 *    bis wann.
 *  - kostenvorgaben({lv, kb, R}) (20.12.2026, Lücke 4 der Systemkarte): je Kostengruppe des LV der Wert der
 *    Kostenberechnung netto als Vorschlag für die Kostenvorgabe. Jede Position der Kostenberechnung zählt bei der
 *    genauesten Kostengruppe des LV, unter die sie fällt (330 und 334 im LV: eine Position in 334 zählt nur bei 334).
 *    Hat das LV Gewerke und tragen Positionen dieser Kostengruppe eines davon, zählen nur sie (eine Vergabeeinheit umfasst
 *    selten die ganze Kostengruppe). Positionen ohne Wert werden genannt, nie als 0 € verschwiegen. Ändert nichts: was
 *    übernommen wird, bestätigt die Person.
 *  - positionenAusKb({lv, kb, R}) und positionenAusLv({lv, quelle}) (23.12.2026): Zeilen zum Übernehmen in ein LV. Aus der Kostenberechnung mit
 *    Menge und Einheitspreis, vorgewählt nach denselben Regeln wie die Kostenvorgaben; aus einem anderen LV nur die Texte.
 */
(function(root,factory){
  'use strict';
  const L=root?.TBA_LV||(typeof require==='function'?require('./lv-kern.js'):null);
  const K=root?.TBA_KOSTENVERGLEICH||(typeof require==='function'?require('./kostenvergleich-kern.js'):null);
  const D=root?.TBA_VERGABE_DOKUMENTE||(typeof require==='function'?require('./vergabe-dokumente.js'):null);
  const P=root?.TBA_PREISSPIEGEL||(typeof require==='function'?require('./preisspiegel-kern.js'):null);
  const api=factory(L,K,D,P);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_VERGABE_BRUECKEN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(L,K,D,P){
  'use strict';
  if(!L||!K||!D||!P)throw Error('lv-kern.js, kostenvergleich-kern.js, vergabe-dokumente.js oder preisspiegel-kern.js fehlt.');
  const ISO=/^\d{4}-\d{2}-\d{2}$/;
  const deDatum=s=>ISO.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
  const ohneEuro=c=>L.euro(c).replace(/\s*€$/,'');
  const text=(t,n)=>String(t??'').replace(/\s+/g,' ').trim().slice(0,n);
  const schluessel=n=>String(n||'').toLowerCase().replace(/\s+/g,' ').trim();
  const veText=lv=>lv?.ve?'VE '+lv.ve:'';
  // Cent (BigInt, nicht negativ) als Betrag des Kostenvergleichs («12345.67»).
  const betrag=c=>K.betragText(L.text(c,2).replace(/\.?0+$/,'').replace(/^$/,'0'));

  // Je Titel der obersten Ebene: die Positionen darunter (auch in Untertiteln); Bedarfspositionen und nicht gewählte Wahlpositionen getrennt.
  function teilleistungen(lv){
    const out=[],zaehlt=L.zaehlt(lv);
    for(const b of lv?.bereiche||[]){
      const alle=[];
      const geh=x=>{for(const p of x.positionen||[])alle.push(p);for(const u of x.bereiche||[])geh(u)};
      geh(b);
      const kgs=[...new Set(alle.map(p=>p.kg).filter(Boolean))].sort();
      const name=text([b.oz,b.titel].filter(Boolean).join(' '),K.GRENZE.titel)||'Titel';
      const normal=alle.filter(zaehlt),bedarf=alle.filter(p=>p.art==='bedarf'),wahl=alle.filter(p=>p.art!=='bedarf'&&!zaehlt(p));
      const id=String(b.oz||'').replace(/[^A-Za-z0-9]/g,'').slice(0,30)||String(out.length+1);
      if(normal.length)out.push({id:'lv'+id,titel:name,gruppe:'vergleichbar',positionen:normal,kgs});
      if(bedarf.length)out.push({id:'lv'+id+'b',titel:text(name+(normal.length?' (Bedarfspositionen)':''),K.GRENZE.titel),gruppe:'weitere',positionen:bedarf,kgs});
      if(wahl.length)out.push({id:'lv'+id+'w',titel:text(name+' (Wahlpositionen, nicht gewählt)',K.GRENZE.titel),gruppe:'weitere',positionen:wahl,kgs});
    }
    return out;
  }
  // Der Wert eines Bieters in einer Teilleistung: Summe der geprüften Gesamtbeträge, Stand und Umfang (mit den
  // Prüfhinweisen des Preisspiegels je OZ, kurz).
  const KURZ={menge:'Menge',rechen:'Rechenfehler',null:'Nullpreis',minus:'Minuspreis',ueber:'über Median',unter:'unter Median'};
  function wert(t,j,psPos){
    let summe=0n,mit=0;const ohne=[],auff=[];
    for(const p of t.positionen){
      const z=psPos.get(p.id),w=z?.werte?.[j];
      if(w&&w.gpCent!==null&&w.gpCent!==undefined){summe+=w.gpCent;mit++}
      else ohne.push(z?.oz||p.oz);
      const f=(w?.flags||[]).map(x=>KURZ[x]).filter(Boolean);
      if(f.length)auff.push((z?.oz||p.oz)+' ('+f.join(', ')+')');
    }
    if(!mit)return {betrag:'',umfang:'',status:'nicht_angeboten'};
    const hinweis=auff.length?'Prüfhinweise: '+auff.slice(0,6).join('; ')+(auff.length>6?' …':''):'';
    if(ohne.length)return {betrag:'',status:'nachfragen',umfang:text('Teilsumme '+L.euro(summe)+' netto; '+(ohne.length===1?'ohne Preis: ':'ohne Preis ('+ohne.length+'): ')+
      ohne.slice(0,6).join(', ')+(ohne.length>6?' …':'')+(hinweis?'; '+hinweis:''),K.GRENZE.umfang)};
    if(summe<0n)return {betrag:'',umfang:text('Summe negativ ('+L.euro(summe)+')'+(hinweis?'; '+hinweis:''),K.GRENZE.umfang),status:'nachfragen'};
    return {betrag:betrag(summe),umfang:text(hinweis,K.GRENZE.umfang),status:''};
  }
  function neueId(prefix,ids){let i=1,id;do{id=prefix+i++}while(ids.has(id));ids.add(id);return id}
  const HERKUNFT='Aus der Vergabe';

  function kostenvergleich({lv,ps,angebote=[],vergabe=null,vorhanden=null,heute=''}={}){
    if(!lv||!ps)throw Error('LV oder Preisspiegel fehlt.');
    if(!ps.bieter.length)throw Error('Noch keine Angebote im Preisspiegel.');
    const alt=vorhanden?K.normalisiere(vorhanden):null;
    const st=alt||K.leer({titel:text([veText(lv),lv.titel].filter(Boolean).join(' · '),K.GRENZE.titel)||'Vergabe',heute});
    st.stand=ISO.test(heute)?heute:st.stand;
    st.ustProzent=/^\d{1,2}(\.\d{1,2})?$/.test(String(lv.ustProzent||''))?String(lv.ustProzent):st.ustProzent;
    const psPos=new Map(ps.zeilen.filter(z=>z.typ==='position').map(z=>[z.id,z]));
    const hinweise=[];
    // Bieter: wiedererkannt am Namen (nur einer, den der Kostenvergleich netto führt); sonst neu.
    const ids=new Set(st.bieter.map(b=>b.id)),zuordnung=[];
    ps.bieter.forEach((b,j)=>{
      const a=angebote[j]||{},g=a.gaeb||{};
      const name=text(b.name,K.GRENZE.name)||'Angebot '+(j+1);
      let x=st.bieter.find(y=>!y.brutto&&schluessel(y.name)===schluessel(name)&&!zuordnung.includes(y.id));
      if(!x){
        if(st.bieter.length>=K.GRENZE.bieter){hinweise.push('«'+name+'» nicht übernommen: der Kostenvergleich hat schon '+K.GRENZE.bieter+' Bieter.');zuordnung.push(null);return}
        x={id:neueId('vg',ids),name,produkt:'',angebot:'',art:'angebot',brutto:false,nachlass:'',skonto:'',notiz:''};
        st.bieter.push(x);
      }
      x.name=name;x.brutto=false;x.art='angebot';
      if(ISO.test(String(g.datum||'')))x.angebot=g.datum;
      const nl=K.prozentText(g.summen?.nachlassProzent);if(nl)x.nachlass=nl;
      // Ein Nachlass als Betrag (ohne Prozent) passt nicht in den Kostenvergleich: er steht in der Notiz.
      const nlBetrag=!nl&&b.nachlass?.betragCent?'; Nachlass laut Angebot '+L.euro(b.nachlass.betragCent)+' (als Betrag, hier nicht abgezogen)':'';
      x.notiz=text(HERKUNFT+' (GAEB X84 «'+(a.datei||'Angebot')+'»), geprüft mit den Mengen des LV'+nlBetrag+
        (b.vollstaendig?'':'; unvollständig: '+[b.fehlen?b.fehlen+' fehlen':'',b.ohnePreis?b.ohnePreis+' ohne Preis':''].filter(Boolean).join(', ')),K.GRENZE.notiz);
      zuordnung.push(x.id);
    });
    // Teilleistungen je Titel des LV; vorhandene Zeilen behalten Verknüpfung, Notiz, Gruppe und Übernahme.
    const teile=teilleistungen(lv);
    if(!teile.length)throw Error('Das LV hat noch keine Positionen.');
    const zids=new Set(st.zeilen.map(z=>z.id));
    for(const t of teile){
      let z=st.zeilen.find(x=>x.id===t.id);
      if(!z){
        if(st.zeilen.length>=K.GRENZE.zeilen){hinweise.push('Teilleistung «'+t.titel+'» nicht übernommen: höchstens '+K.GRENZE.zeilen+' Zeilen.');continue}
        z={id:t.id,titel:t.titel,gruppe:t.gruppe,notiz:text((t.kgs.length?'KG '+t.kgs.join(', ')+' · ':'')+'aus dem LV der Vergabe'+(lv.ve?' VE '+lv.ve:''),K.GRENZE.notiz),
          kobe:{positionen:[],kgs:[],betrag:'',notiz:''},werte:{}};
        st.zeilen.push(z);zids.add(z.id);
      }
      z.titel=t.titel;
      ps.bieter.forEach((b,j)=>{const bid=zuordnung[j];if(bid)z.werte[bid]=wert(t,j,psPos)});
    }
    // Unvollständig im Preisspiegel, im Kostenvergleich aber mit allen vergleichbaren Leistungen (es fehlen nur Preise von
    // Bedarfspositionen): dort bekäme das Angebot einen Rang. Das wird gesagt.
    ps.bieter.forEach((b,j)=>{
      const bid=zuordnung[j];if(!bid||b.vollstaendig)return;
      const vgl=st.zeilen.filter(z=>z.gruppe==='vergleichbar'&&teile.some(t=>t.id===z.id));
      if(vgl.length&&vgl.every(z=>z.werte[bid]?.betrag))hinweise.push('«'+b.name+'» ist im Preisspiegel unvollständig ('+
        [b.fehlen?b.fehlen+' fehlen':'',b.ohnePreis?b.ohnePreis+' ohne Preis':''].filter(Boolean).join(', ')+', nur bei Bedarfspositionen) und hat dort keinen Rang; der Kostenvergleich wertet nur die vergleichbaren Leistungen.');
    });
    // Was aus einer früheren Übernahme stammt und jetzt fehlt, bleibt stehen (das Büro entscheidet) und wird genannt.
    for(const b of st.bieter)if(b.notiz.startsWith(HERKUNFT)&&!zuordnung.includes(b.id))
      hinweise.push('«'+b.name+'» steht noch im Kostenvergleich, ist aber nicht mehr im Preisspiegel.');
    const ids_lv=new Set(teile.map(t=>t.id));
    for(const z of st.zeilen)if(/^lv[A-Za-z0-9]+b?$/.test(z.id)&&!ids_lv.has(z.id))
      hinweise.push('Teilleistung «'+z.titel+'» steht noch im Kostenvergleich, aber nicht mehr im LV.');
    // Vergabe: der Vorschlag, wenn er ein Bieter des Kostenvergleichs ist; der Text bleibt, wenn das Büro einen hat.
    const jv=(angebote||[]).findIndex(a=>a.datei&&a.datei===vergabe?.vorschlagDatei);
    if(jv>=0&&zuordnung[jv]){st.vergabe.bieter=zuordnung[jv];if(!st.vergabe.text&&vergabe?.begruendung)st.vergabe.text=text(vergabe.begruendung,K.GRENZE.vergabe)}
    return {state:K.normalisiere(st),hinweise,neu:!alt,bieter:zuordnung};
  }

  // ---------- Entscheidungsliste ----------
  const BUCHSTABEN='ABCDEFGH';
  // begruendungNoetig: wie für den Vergabevorschlag (vergabe-dokumente.js braucheBegruendung); dann ohne Begründung nicht.
  function entscheidung({lv,ps,angebote=[],vergabe,vergabeId='',heute='',begruendungNoetig=false}={}){
    if(!lv||!ps)throw Error('LV oder Preisspiegel fehlt.');
    const j=(angebote||[]).findIndex(a=>a.datei&&a.datei===vergabe?.vorschlagDatei);
    if(j<0)throw Error('Zuerst den Vorschlag wählen (Auftrag an).');
    const vb=ps.bieter[j];
    if(!vb?.vollstaendig)throw Error('Ein unvollständiges Angebot kann nicht vorgeschlagen werden.');
    const w=D.wertung(ps);
    const voll=ps.bieter.map((b,i)=>({b,i,r:w.rang.get(i)})).filter(x=>w.je.has(x.i)).sort((x,y)=>x.r-y.r||x.i-y.i).slice(0,BUCHSTABEN.length);
    const ust=Number(L.dezimal(lv.ustProzent||'19')||19);
    const brutto=c=>c+(c*BigInt(Math.round(ust*100))+5000n)/10000n;
    const leistung=text(lv.titel,160)||'Leistung';
    const ve=veText(lv);
    // Betrag der Option: die Summe des Auftrags (geprüfte Summe abzüglich des Nachlasses laut Angebot, auch eines
    // Betrags, der nicht gewertet wird); der Rang kommt aus der Wertung.
    const optionen=voll.map(({b,i,r},k)=>{
      const g=angebote[i]?.gaeb||{},s=D.auftragssumme(ps,i);
      const abzug=s.prozent!==null?'abzüglich '+String(s.prozent).replace('.',',')+' % Nachlass':s.betragCent!==null?'abzüglich des Nachlasses von '+L.euro(s.betragCent)+' laut Angebot (als Betrag nicht gewertet)':'';
      return {id:BUCHSTABEN[k],text:text('Auftrag an '+b.name+' (Rang '+r+')',300),betrag:ohneEuro(s.nettoCent),
        quelle:text('Angebot'+(deDatum(g.datum)?' vom '+deDatum(g.datum):'')+', geprüft mit den Mengen des LV (Preisspiegel)',300),
        kosten:text('Geprüfte Summe '+L.euro(s.geprueftCent)+' netto'+(abzug?', '+abzug+': '+L.euro(s.nettoCent)+' netto':'')+', '+L.euro(brutto(s.nettoCent))+' brutto',300)};
    });
    const empf=optionen[voll.findIndex(x=>x.i===j)]?.id||'';
    const t=vergabe?.termine||{};
    const kgs=[...new Set([...L.allePositionen(lv)].map(x=>x.position.kg).filter(Boolean))].sort();
    const daten={
      herkunft:text('Vergabe'+(ve?' '+ve:''),200),
      herkunft_ref:{art:'vergabe',vergabe_id:String(vergabeId||''),ve:String(lv.ve||'')},
      thema:text(['Vergabe',ve,leistung].filter(Boolean).join(' '),200),
      frage:text('Wer erhält den Auftrag für «'+leistung+'»'+(ve?' ('+ve+')':'')+'?',600),
      anlass:text('Angebote geprüft und gewertet (Preisspiegel'+(deDatum(heute)?' vom '+deDatum(heute):'')+'); Vergabevorschlag des Büros.',600),
      optionen,empfehlung:empf,
      begruendung:text(vergabe?.begruendung||(!begruendungNoetig&&w.rang.get(j)===1?'Wirtschaftlichstes Angebot (Rang 1) nach der Prüfung und Wertung; Zuschlagskriterium Preis.':''),2000),
      festliegt:text('Auftragnehmer und Auftragssumme'+(ve?' der '+ve:'')+P.ersetzt(ps).map(({neu,alt})=>'; «'+neu.kurztext+'» statt «'+alt.kurztext+'»').join('')+(ISO.test(t.ausfuehrungVon||'')&&ISO.test(t.ausfuehrungBis||'')?
        '; Ausführung vom '+deDatum(t.ausfuehrungVon)+' bis '+deDatum(t.ausfuehrungBis):''),600),
      kostenbezug:text('Angebotsstand'+(deDatum(heute)?' '+deDatum(heute):'')+(kgs.length?', KG '+kgs.join(', '):''),300),
      status:'vorbereitet'
    };
    if(ISO.test(t.entscheidung||''))daten.bis=t.entscheidung;
    if(!daten.begruendung)throw Error('Für den Vorschlag fehlt die Begründung.');
    return {daten,fundstelle:text('Vergabe'+(ve?' '+ve:'')+' «'+leistung+'» · Vergabevorschlag'+(deDatum(heute)?' vom '+deDatum(heute):''),400),
      quelle:'LV-Werkzeug · Vergabe'};
  }
  const gleicheFrage=(a,b)=>schluessel(a)!==''&&schluessel(a)===schluessel(b);

  // ---------- Kostenvorgaben aus der Kostenberechnung ----------
  const KG=/^[1-8]\d\d$/;
  const stamm=kg=>String(kg).replace(/0+$/,'');
  function kostenvorgaben({lv,kb,R}={}){
    if(!R?.berechne)throw Error('kosten-rechnen.js fehlt.');
    if(!kb||!Array.isArray(kb.positionen))throw Error('Die Kostenberechnung ist nicht lesbar.');
    const kgs=new Set();
    for(const {position:p} of L.allePositionen(lv||{bereiche:[]}))if(KG.test(String(p?.kg||'')))kgs.add(String(p.kg));
    for(const k of Object.keys(lv?.kostenvorgaben||{}))if(KG.test(k))kgs.add(k);
    if(!kgs.size)return {zeilen:[],gewerke:[],hinweis:'Die Positionen des LV haben noch keine Kostengruppe. Erst im LV die Kostengruppen eintragen.'};
    const calc=R.berechne(kb),ergebnis=new Map((calc.positionen||[]).map(r=>[r.id,r]));
    const kurz=x=>typeof R.gewerkKurz==='function'?R.gewerkKurz(x):String(x??'').trim().toUpperCase();
    const gewerke=new Set((Array.isArray(lv?.gewerke)?lv.gewerke:[]).map(kurz).filter(Boolean));
    // Die genaueste Kostengruppe des LV zuerst.
    const reihe=[...kgs].sort((a,b)=>stamm(b).length-stamm(a).length||a.localeCompare(b));
    const je=new Map([...kgs].map(k=>[k,[]]));
    for(const p of kb.positionen){
      const k=String(p?.kg||'');if(!k||ergebnis.get(p.id)?.ausgeschlossen)continue;
      const ziel=reihe.find(x=>k.startsWith(stamm(x)));
      if(ziel)je.get(ziel).push(p);
    }
    const titel=kg=>text((kb.katalog||[]).find(k=>String(k?.kg)===kg)?.titel,90);
    const zeilen=[...kgs].sort().map(kg=>{
      const alle=je.get(kg),imGewerk=gewerke.size?alle.filter(p=>gewerke.has(kurz(p.gewerk))):[];
      const basis=imGewerk.length?imGewerk:alle;
      let cent=0n,ohneWert=0;
      for(const p of basis){const b=ergebnis.get(p.id)?.betragCent;if(b===null||b===undefined)ohneWert++;else cent+=BigInt(b)}
      const alt=lv?.kostenvorgaben?.[kg];
      return {kg,titel:titel(kg),positionen:basis.length,ohneWert,cent,neu:cent>0n?L.dezimal(L.text(cent,2)):null,
        alt:alt===undefined||alt===null?null:String(alt),gewerke:[...new Set(imGewerk.map(p=>kurz(p.gewerk)))].sort()};
    });
    return {zeilen,gewerke:[...gewerke].sort(),hinweis:''};
  }

  // ---------- Positionen übernehmen ----------
  const wort=x=>String(x||'').toLowerCase().replace(/[^a-zäöüß0-9]+/g,' ').trim();
  const vorhanden=lv=>new Set([...L.allePositionen(lv||{bereiche:[]})].map(x=>wort(x.position.kurztext)).filter(Boolean));
  const EINHEIT={stk:'St',stck:'St','stück':'St',st:'St',m2:'m²',qm:'m²',m3:'m³',cbm:'m³',lfm:'m',lfdm:'m',pauschal:'psch',psch:'psch',std:'h',stunden:'h',to:'t'};
  const einheit=x=>{const e=String(x||'').trim();return EINHEIT[e.toLowerCase().replace(/[.\s]/g,'')]||e.slice(0,4)};
  /* Notizen der Kostenberechnung bleiben im Büro: Ein LV geht an die Bieter. Ein Betrag ohne Menge wird eine Pauschale. */
  function positionenAusKb({lv,kb,R}={}){
    if(!R?.berechne)throw Error('kosten-rechnen.js fehlt.');
    if(!kb||!Array.isArray(kb.positionen))throw Error('Die Kostenberechnung ist nicht lesbar.');
    const calc=new Map((R.berechne(kb).positionen||[]).map(r=>[r.id,r])),kurz=x=>typeof R.gewerkKurz==='function'?R.gewerkKurz(x):String(x??'').trim().toUpperCase();
    const gewerke=new Set((Array.isArray(lv?.gewerke)?lv.gewerke:[]).map(kurz).filter(Boolean)),kgs=new Set(Object.keys(lv?.kostenvorgaben||{}).filter(k=>KG.test(k)));
    for(const {position:p} of L.allePositionen(lv||{bereiche:[]}))if(KG.test(String(p?.kg||'')))kgs.add(String(p.kg));
    const da=vorhanden(lv),name=kg=>text((kb.katalog||[]).find(k=>String(k?.kg)===kg)?.titel,90),mitGewerk=gewerke.size>0&&kb.positionen.some(p=>gewerke.has(kurz(p?.gewerk)));
    // Teile einer Aufteilung heißen meist gleich; im LV sagt die Kostengruppe, welcher gemeint ist: «Heizung, Wärmeverteilnetze».
    const wieOft=new Map(),teil=p=>p?.aufteilung?p.aufteilung+'|'+wort(p.titel):'';for(const p of kb.positionen)if(teil(p))wieOft.set(teil(p),(wieOft.get(teil(p))||0)+1);
    return kb.positionen.map(p=>{
      const kg=String(p?.kg||''),r=calc.get(p?.id),titel=text(p?.titel,200),kurztext=titel&&wieOft.get(teil(p))>1&&name(kg)&&wort(name(kg))!==wort(titel)?text(titel+', '+name(kg),200):titel;if(!r||r.ausgeschlossen||r.status==='entfaellt'||!kurztext||!KG.test(kg))return null;
      const pauschal=p.modus==='betrag'||einheit(p.einheit)==='psch',cent=pauschal&&p.modus==='betrag'?r.betragCent:r.kennwertCent,menge=pauschal&&p.modus==='betrag'?'1':L.dezimal(p.menge)||'';
      const schon=da.has(wort(kurztext));
      return {id:String(p.id),gruppe:name(kg)||'KG '+kg,kg,kurztext,langtext:'',menge,einheit:pauschal?'psch':einheit(p.einheit),ep:cent===null||cent===undefined?'':L.dezimal(L.text(BigInt(cent),2)),art:pauschal?'pauschal':'normal',
        // Die Mengenermittlung kommt mit; sie bleibt im Office, die Bieter bekommen die Menge.
        ...(!pauschal&&Array.isArray(p.rechenweg?.menge)&&p.rechenweg.menge.length&&!r.hinweise.includes('rechenweg_passt_nicht')?{rechenweg:p.rechenweg.menge}:{}),
        schon,passt:!schon&&(mitGewerk?gewerke.has(kurz(p.gewerk)):[...kgs].some(k=>kg.startsWith(stamm(k))))};
    }).filter(Boolean).sort((a,b)=>a.kg.localeCompare(b.kg));
  }
  /* Aus einem Muster-LV oder einem LV des Büros: Menge und Preis gehören zu jenem Projekt und kommen nicht mit. */
  function positionenAusLv({lv,quelle}={}){
    const da=vorhanden(lv);
    return [...L.allePositionen(quelle||{bereiche:[]})].filter(x=>String(x.position.kurztext||'').trim()).map(({position:p,bereich:b})=>({id:String(p.id),gruppe:text(b?.titel,160)||'Ohne Titel',kg:KG.test(String(p.kg||''))?String(p.kg):'',
      kurztext:String(p.kurztext).slice(0,200),langtext:String(p.langtext||''),menge:p.art==='pauschal'?'1':'',einheit:einheit(p.einheit),ep:'',art:L.ARTEN.includes(p.art)?p.art:'normal',...(L.wahlVon(p)?{wahl:L.wahlVon(p)}:{}),schon:da.has(wort(p.kurztext)),passt:false}));
  }

  return Object.freeze({teilleistungen,kostenvergleich,entscheidung,gleicheFrage,kostenvorgaben,positionenAusKb,positionenAusLv});
});
