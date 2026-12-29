/*
 * TBA Office · Stand einer Vergabe im Projekt (Tabelle office_vergaben, Schema tba.office.vergabe.v1), 19.12.2026, Claude;
 * Gari: «haz todos los pendientes que faltan del LPH6-7».
 *  - leer({lv}): ein neuer Stand mit dem LV (leer, aus einem Muster-LV oder aus einer GAEB-Datei).
 *  - normalisiere(x): was gespeichert ist, defensiv gelesen: LV (Titel bis drei Ebenen, Positionen), Angebote (bis acht,
 *    je Datei mit dem gelesenen Angebot), Angaben der Vergabe; unbekannte Felder fallen weg, Längen sind begrenzt.
 *  - ausAnsicht({lv, angebote, vergabe}): der Stand zum Speichern aus dem, was die Seite zeigt.
 *  - Bearbeiten des LV: neueId, titelNeu, positionNeu (nächste freie Ordnungszahl, ohne die anderen zu ändern), entfernen.
 *  - Grund- und Wahlpositionen (23.12.2026): alternativeNeu legt zu einer Position eine andere Ausführung an, waehle sagt, welche zählt.
 *  - Ordnen (23.12.2026): Positionen und Titel verschieben, Untertitel; nummeriert wird nur, wo sich etwas geändert hat.
 *    Ist das LV bei den Bietern (Versand vorbei oder ein Angebot da), bleibt jede Ordnungszahl: ozFest.
 * Rein und ohne DOM; braucht lv-kern.js.
 */
(function(root,factory){
  'use strict';
  const L=root?.TBA_LV||(typeof require==='function'?require('./lv-kern.js'):null);
  const api=factory(L);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_VERGABE_STAND=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(L){
  'use strict';
  if(!L)throw Error('lv-kern.js fehlt.');
  const SCHEMA='tba.office.vergabe.v1';
  const GRENZE=Object.freeze({angebote:8,titel:160,ve:20,text:2000,langtext:20000,kurztext:200,begruendung:4000,datei:200,
    bytes:4500000,ebenen:3});
  const ISO=/^\d{4}-\d{2}-\d{2}$/;
  const ID=/^[A-Za-z0-9_-]{1,40}$/;
  const s=(t,n)=>String(t??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').slice(0,n);
  const datum=x=>ISO.test(String(x||''))?String(x):'';
  const zahl=t=>{if(t===null||t===undefined||t==='')return '';const d=L.dezimal(t);return d===undefined||d===null?'':d};
  let zaehler=0;
  const neueId=(p='p')=>p+Date.now().toString(36)+(++zaehler).toString(36)+Math.random().toString(36).slice(2,6);

  // Woher die Kostenvorgaben kommen (20.12.2026, Lücke 4): Kostenberechnung, ihr Stand, wann übernommen, welche Gewerke.
  const vorgabenQuelle=q=>{
    if(!q||typeof q!=='object'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(q.kosten||'')))return null;
    return {kosten:String(q.kosten).toLowerCase(),phase:/^LPH[1-9]$/.test(String(q.phase||''))?String(q.phase):'',stand:datum(q.stand),am:datum(q.am),
      gewerke:(Array.isArray(q.gewerke)?q.gewerke:[]).map(g=>s(g,8).trim()).filter(Boolean).slice(0,12)};
  };

  // ---------- LV ----------
  // Woraus sich Menge oder Preis ergeben (Mengenermittlung, 29.12.2026): je Feld Zeilen mit Bezeichnung und Rechnung; bleibt im Office, GAEB kennt sie nicht.
  const wegNormal=l=>(Array.isArray(l)?l:[]).slice(0,300).map(z=>({text:s(z?.text,200),formel:s(z?.formel,400)}));
  const rechenweg=w=>{const out={};for(const k of ['menge','ep']){const l=wegNormal(w?.[k]);if(l.length)out[k]=l}return Object.keys(out).length?out:null};
  function position(p,ids){
    let id=ID.test(String(p?.id||''))&&!ids.has(p.id)?p.id:neueId('p');ids.add(id);
    const art=L.ARTEN.includes(p?.art)?p.art:'normal';
    const out={id,oz:s(p?.oz,12),kurztext:s(p?.kurztext,GRENZE.kurztext),langtext:s(p?.langtext,GRENZE.langtext),
      menge:zahl(p?.menge),einheit:s(p?.einheit,8),art};
    const ep=zahl(p?.ep);if(ep!=='')out.ep=ep;
    if(/^[1-8]\d\d$/.test(String(p?.kg||'')))out.kg=String(p.kg);
    if(L.wahlVon(p))out.wahl=L.wahlVon(p);
    if(rechenweg(p?.rechenweg))out.rechenweg=rechenweg(p.rechenweg);
    if(p?.herkunft&&typeof p.herkunft==='object')out.herkunft={art:s(p.herkunft.art,40),text:s(p.herkunft.text,300)};
    return out;
  }
  function bereich(b,ids,tiefe){
    let id=ID.test(String(b?.id||''))&&!ids.has(b.id)?b.id:neueId('b');ids.add(id);
    return {id,oz:s(b?.oz,12),titel:s(b?.titel,GRENZE.titel),vorbemerkung:s(b?.vorbemerkung,GRENZE.text),
      positionen:(Array.isArray(b?.positionen)?b.positionen:[]).slice(0,L.GRENZEN.positionen).map(p=>position(p,ids)),
      bereiche:tiefe<GRENZE.ebenen?(Array.isArray(b?.bereiche)?b.bereiche:[]).slice(0,L.GRENZEN.bereiche).map(u=>bereich(u,ids,tiefe+1)):[]};
  }
  function lvNormal(lv){
    const x=lv&&typeof lv==='object'?lv:{},ids=new Set();
    const vorgaben={};
    for(const [kg,v] of Object.entries(x.kostenvorgaben&&typeof x.kostenvorgaben==='object'?x.kostenvorgaben:{}))
      if(/^[1-8]\d\d$/.test(kg)&&zahl(v)!=='')vorgaben[kg]=zahl(v);
    const stufen=Array.isArray(x.gliederung?.stufen)&&x.gliederung.stufen.length?x.gliederung.stufen.map(n=>Math.min(Math.max(Number(n)||2,1),9)).slice(0,GRENZE.ebenen):[2];
    return {schema:L.SCHEMA,titel:s(x.titel,GRENZE.titel)||'Leistungsverzeichnis',ve:s(x.ve,GRENZE.ve),
      gewerke:(Array.isArray(x.gewerke)?x.gewerke:[]).map(g=>s(g,12)).filter(Boolean).slice(0,12),
      stand:datum(x.stand),waehrung:/^[A-Z]{3}$/.test(String(x.waehrung||''))?x.waehrung:'EUR',
      ustProzent:/^\d{1,2}(\.\d{1,2})?$/.test(String(x.ustProzent??''))?String(x.ustProzent):'19',
      gliederung:{stufen,position:Math.min(Math.max(Number(x.gliederung?.position)||4,1),9)},
      vorbemerkungen:s(x.vorbemerkungen,GRENZE.langtext),
      ...(Array.isArray(x.stlb)&&x.stlb.length?{stlb:x.stlb.map(t=>s(t,12)).filter(Boolean).slice(0,12)}:{}),
      ...(x.projekt&&typeof x.projekt==='object'?{projekt:{name:s(x.projekt.name,160),nummer:s(x.projekt.nummer,40)}}:{}),
      // Wer das LV aufgestellt hat: das Büro (ohne Angabe) oder eine Fachplanung mit Disziplin und Büro.
      ...(x.herkunft&&typeof x.herkunft==='object'&&x.herkunft.art==='fachplanung'?{herkunft:{art:'fachplanung',disziplin:s(x.herkunft.disziplin,60),buero:s(x.herkunft.buero,120)}}:{}),
      // Welche Ausführung je Gruppe zählt; ohne Eintrag die Grundposition
      ...(w=>w.length?{wahl:Object.fromEntries(w)}:{})(Object.entries(x.wahl&&typeof x.wahl==='object'?x.wahl:{}).filter(([g,n])=>L.wahlVon({wahl:{g:Number(g),n}})&&n>0)),
      kostenvorgaben:vorgaben,
      ...(vorgabenQuelle(x.kostenvorgabenQuelle)?{kostenvorgabenQuelle:vorgabenQuelle(x.kostenvorgabenQuelle)}:{}),
      bereiche:(Array.isArray(x.bereiche)?x.bereiche:[]).slice(0,L.GRENZEN.bereiche).map(b=>bereich(b,ids,1))};
  }

  // ---------- Angebote und Vergabe ----------
  // Ein Angebot wird gespeichert, wie lv-kern.js gaebLesen es liefert, ohne leere Texte (X84 hat keine).
  function angebotNormal(a){
    if(!a||typeof a!=='object'||!a.gaeb||typeof a.gaeb!=='object')return null;
    const g=a.gaeb;
    const knapp=b=>({oz:s(b?.oz,12),titel:s(b?.titel,GRENZE.titel),
      positionen:(Array.isArray(b?.positionen)?b.positionen:[]).slice(0,L.GRENZEN.positionen).map(p=>{
        const q={oz:s(p?.oz,12)};
        for(const k of ['menge','ep','gp'])if(zahl(p?.[k])!=='')q[k]=zahl(p[k]);
        if(p?.kurztext)q.kurztext=s(p.kurztext,GRENZE.kurztext);
        if(L.ARTEN.includes(p?.art)&&p.art!=='normal')q.art=p.art;
        if(p?.nichtAngeboten===true)q.nichtAngeboten=true;
        return q;
      }),
      bereiche:(Array.isArray(b?.bereiche)?b.bereiche:[]).slice(0,L.GRENZEN.bereiche).map(knapp)});
    const summen=g.summen&&typeof g.summen==='object'?Object.fromEntries(['total','nachlassProzent','nachlassBetrag','nachNachlass','netto','brutto']
      .map(k=>[k,zahl(g.summen[k])===''?null:zahl(g.summen[k])])):null;
    const adresse=x=>x&&typeof x==='object'?{name:s(x.name,160),strasse:s(x.strasse,160),plz:s(x.plz,20),ort:s(x.ort,120)}:null;
    return {datei:s(a.datei,GRENZE.datei)||'Angebot',warnungen:(Array.isArray(a.warnungen)?a.warnungen:[]).map(w=>s(w,300)).slice(0,20),
      gaeb:{phase:s(g.phase,4),version:s(g.version,10),datum:datum(g.datum),bieter:adresse(g.bieter),summe:zahl(g.summe)===''?null:zahl(g.summe),
        summen,lv:{bereiche:(Array.isArray(g.lv?.bereiche)?g.lv.bereiche:[]).slice(0,L.GRENZEN.bereiche).map(knapp)},warnungen:[]}};
  }
  const TERMINE=['versand','angebotsfrist','fragenBis','bindefrist','vorschlag','entscheidung','auftrag','ausfuehrungVon','ausfuehrungBis'];
  function vergabeNormal(v){
    const x=v&&typeof v==='object'?v:{},a=x.angaben&&typeof x.angaben==='object'?x.angaben:{},t=x.termine&&typeof x.termine==='object'?x.termine:{};
    const bh=a.bauherrschaft&&typeof a.bauherrschaft==='object'?a.bauherrschaft:{};
    const out={angaben:{bauvorhaben:s(a.bauvorhaben,300),bauherrschaft:{name:s(bh.name,160),strasse:s(bh.strasse,160),plz:s(bh.plz,20),ort:s(bh.ort,120)},
        verfahren:s(a.verfahren,300),nebenangebote:a.nebenangebote==='nein'?'nein':'mitHaupt'},
      termine:Object.fromEntries([...TERMINE.map(k=>[k,datum(t[k])]),['uhrzeit',/^\d{1,2}:\d{2}$/.test(String(t.uhrzeit||''))?String(t.uhrzeit):'12:00']]),
      vorschlagDatei:s(x.vorschlagDatei,GRENZE.datei),vorschlagName:s(x.vorschlagName,160),begruendung:s(x.begruendung,GRENZE.begruendung)};
    if(x.plan&&typeof x.plan==='object')out.plan=Object.fromEntries(Object.entries(x.plan).filter(([,w])=>typeof w==='string'&&w.length<=200));
    if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x.kostenvergleich||'')))out.kostenvergleich=String(x.kostenvergleich).toLowerCase();
    // Die Zeile in der Entscheidungsliste des Projekts (vergabe-bruecken.js): Zeile, Liste und Nummer.
    const e=x.entscheidung&&typeof x.entscheidung==='object'?x.entscheidung:{},UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const ent=Object.fromEntries(['zeile','dokument'].filter(k=>UUID.test(String(e[k]||''))).map(k=>[k,String(e[k]).toLowerCase()]));
    if(ent.zeile){if(Number.isInteger(Number(e.nr))&&Number(e.nr)>0)ent.nr=Number(e.nr);out.entscheidung=ent}
    return out;
  }
  function leer({lv=null}={}){return {schema:SCHEMA,lv:lvNormal(lv),angebote:[],vergabe:null}}
  function normalisiere(x){
    const st=x&&typeof x==='object'?x:{};
    const angebote=[],dateien=new Set();
    for(const a of Array.isArray(st.angebote)?st.angebote:[]){
      const n=angebotNormal(a);if(!n||dateien.has(n.datei)||angebote.length>=GRENZE.angebote)continue;
      dateien.add(n.datei);angebote.push(n);
    }
    return {schema:SCHEMA,lv:lvNormal(st.lv),angebote,vergabe:st.vergabe?vergabeNormal(st.vergabe):null};
  }
  // Aus der Ansicht: das LV, die Angebote (Datei und gelesenes Angebot) und die Angaben der Vergabe mit dem Namen des
  // Vorschlags (für den Verlauf des Projekts).
  function ausAnsicht({lv,angebote=[],vergabe=null,vorschlagName=''}){
    const st=normalisiere({lv,angebote:angebote.map(a=>({datei:a.datei,gaeb:a.gaeb,warnungen:a.warnungen})),
      vergabe:vergabe?{...vergabe,vorschlagName}:null});
    const bytes=JSON.stringify(st).length;
    if(bytes>GRENZE.bytes)throw Error('Die Vergabe ist zu groß zum Speichern ('+Math.round(bytes/1e6*10)/10+' MB).');
    return st;
  }
  // Ein gespeichertes Angebot für den Preisspiegel: wie gaebLesen (Ids der Positionen ergänzt).
  function angebotZumLesen(a){
    let n=0;
    const auf=b=>({...b,id:'b'+(++n),titel:b.titel||'',positionen:(b.positionen||[]).map(p=>({id:'p'+(++n),kurztext:'',langtext:'',einheit:'',art:'normal',...p})),
      bereiche:(b.bereiche||[]).map(auf)});
    return {...a.gaeb,lv:{schema:L.SCHEMA,gliederung:{stufen:[2],position:4},bereiche:(a.gaeb?.lv?.bereiche||[]).map(auf)},warnungen:a.gaeb?.warnungen||[]};
  }

  // ---------- Bearbeiten ----------
  // Nächste freie Ordnungszahl in einem Titel (in Zehnerschritten nach der höchsten), ohne andere zu ändern; so passen
  // Angebote, die schon vorliegen, weiter.
  function naechsteOz(b,stellen=4){
    const max=(b.positionen||[]).reduce((m,p)=>{const n=/^\d+$/.test(p.oz)?Number(p.oz):0;return n>m?n:m},0);
    return String(Math.floor(max/10)*10+10).padStart(stellen,'0');
  }
  function naechsteTitelOz(liste,stellen=2){
    const max=(liste||[]).reduce((m,b)=>{const n=/^\d+$/.test(b.oz)?Number(b.oz):0;return n>m?n:m},0);
    return String(max+1).padStart(stellen,'0');
  }
  function titelNeu(lv,{titel='Neuer Titel'}={}){
    const st=lv.gliederung?.stufen?.[0]||2;
    const b={id:neueId('b'),oz:naechsteTitelOz(lv.bereiche,st),titel,vorbemerkung:'',positionen:[],bereiche:[]};
    lv.bereiche.push(b);return b;
  }
  function positionNeu(lv,bereichId,{kurztext='',einheit='St',menge='1'}={}){
    const b=finde(lv,bereichId);if(!b)throw Error('Titel nicht gefunden.');
    if((b.bereiche||[]).length)throw Error('Dieser Titel hat Untertitel; Positionen gehören in einen Untertitel.');
    const p={id:neueId('p'),oz:naechsteOz(b,lv.gliederung?.position||4),kurztext,langtext:'',menge,einheit,art:'normal'};
    b.positionen.push(p);return p;
  }
  /* Mehrere Positionen auf einmal (vergabe-bruecken.js positionenAusKb, positionenAusLv): in den Titel «bereich» oder, ohne ihn, in Titel wie in
     der Quelle; einen gleichnamigen gibt es schon oder er entsteht. → die neuen Positionen */
  function positionenDazu(lv,zeilen,{bereich='',herkunft=null}={}){
    const n=[...L.allePositionen(lv)].length;if(n+zeilen.length>L.GRENZEN.positionen)throw Error('Ein LV hat höchstens '+L.GRENZEN.positionen+' Positionen.');
    const gleich=(a,b)=>String(a).trim().toLowerCase()===String(b).trim().toLowerCase(),blatt=()=>blaetter(lv.bereiche),neu=[],gruppen=new Map();
    for(const z of zeilen){
      const ziel=bereich||(blatt().find(b=>gleich(b.titel,z.gruppe))||titelNeu(lv,{titel:s(z.gruppe,GRENZE.titel)||'Neuer Titel'})).id;
      const p=positionNeu(lv,ziel,{kurztext:s(z.kurztext,GRENZE.kurztext),einheit:s(z.einheit,8),menge:zahl(z.menge)});
      p.langtext=s(z.langtext,GRENZE.langtext);p.art=L.ARTEN.includes(z.art)?z.art:'normal';if(zahl(z.ep)!=='')p.ep=zahl(z.ep);if(/^[1-8]\d\d$/.test(String(z.kg||'')))p.kg=String(z.kg);
      if(rechenweg({menge:z.rechenweg}))p.rechenweg=rechenweg({menge:z.rechenweg});
      if(herkunft)p.herkunft={art:s(herkunft.art,40),text:s(herkunft.text,300)};neu.push(p);
      if(L.wahlVon(z))gruppen.set(z.wahl.g,[...(gruppen.get(z.wahl.g)||[]),[z.wahl.n,p]]);
    }
    // Grund- und Wahlpositionen bleiben beisammen, mit einer Gruppe, die hier noch frei ist; eine allein ist eine gewöhnliche Position.
    for(const l of gruppen.values())if(l.length>1){const g=freieGruppe(lv);l.sort((a,b)=>a[0]-b[0]).forEach(([,p],n)=>{p.wahl={g,n}})}
    return neu;
  }
  function finde(lv,id){
    const geh=liste=>{for(const b of liste||[]){if(b.id===id)return b;const u=geh(b.bereiche);if(u)return u}return null};
    return geh(lv.bereiche);
  }
  function findePosition(lv,id){
    for(const {position:p,bereich:b} of L.allePositionen(lv))if(p.id===id)return {p,b};
    return null;
  }
  function entfernePosition(lv,id){
    const f=findePosition(lv,id);if(!f)return false;
    f.b.positionen=f.b.positionen.filter(p=>p.id!==id);if(L.wahlVon(f.p))gruppeOrdnen(lv,f.p.wahl.g);return true;
  }

  // ---------- Grund- und Wahlpositionen ----------
  const freieGruppe=lv=>{const da=L.wahlgruppen(lv);for(let g=1;g<=999;g++)if(!da.has(g))return g;throw Error('Ein LV hat höchstens 999 Gruppen von Wahlpositionen.')};
  // Nach dem Entfernen: Ist die Grundposition weg, ist es die nächste Ausführung; bleibt nur eine, ist sie eine gewöhnliche Position.
  function gruppeOrdnen(lv,g){
    const x=L.wahlgruppen(lv).get(g),v=x?.varianten||[],gewaehlt=v.find(q=>q.n===x?.gewaehlt)?.id;
    if(v.length===1)delete v[0].position.wahl;else if(v.length&&v[0].n!==0)v[0].position.wahl={g,n:0};
    if(lv.wahl){const p=v.length>1&&v.find(q=>q.id===gewaehlt)?.position;if(p&&p.wahl.n>0&&lv.wahl[g]!==undefined)lv.wahl[g]=p.wahl.n;else delete lv.wahl[g];if(!Object.keys(lv.wahl).length)delete lv.wahl}
  }
  /* Eine andere Ausführung zu einer Position: dieselbe noch einmal, als Wahlposition gleich darunter, ohne Preis. Sind die Ordnungszahlen fest,
     kommt sie mit der nächsten freien ans Ende des Titels. → die neue Position */
  function alternativeNeu(lv,id,{fest=false}={}){
    const f=findePosition(lv,id);if(!f)throw Error('Position nicht gefunden.');if(f.p.art==='bedarf')throw Error('Eine Bedarfsposition hat keine Wahlposition.');
    if(!L.wahlVon(f.p))f.p.wahl={g:freieGruppe(lv),n:0};
    const g=f.p.wahl.g,v=L.wahlgruppen(lv).get(g).varianten,n=v[v.length-1].n+1;if(n>9)throw Error('Zu einer Grundposition gibt es höchstens neun Wahlpositionen.');
    const p={id:neueId('p'),oz:naechsteOz(f.b,lv.gliederung?.position||4),kurztext:f.p.kurztext,langtext:f.p.langtext,menge:f.p.menge,einheit:f.p.einheit,art:f.p.art,...(f.p.kg?{kg:f.p.kg}:{}),...(f.p.rechenweg?.menge?{rechenweg:{menge:f.p.rechenweg.menge.map(z=>({...z}))}}:{}),wahl:{g,n}};
    if(fest){f.b.positionen.push(p);return p}
    const hier=new Set(v.map(q=>q.id)),i=f.b.positionen.reduce((m,q,k)=>hier.has(q.id)?k:m,0);f.b.positionen.splice(i+1,0,p);zaehlePositionen(lv,f.b);return p;
  }
  // Diese Ausführung zählt, statt der bisherigen. → true, wenn sich etwas geändert hat
  function waehle(lv,id){
    const f=findePosition(lv,id),w=f&&L.wahlVon(f.p);if(!w||L.wahlgruppen(lv).get(w.g).gewaehlt===w.n)return false;
    if(w.n>0)lv.wahl={...lv.wahl,[w.g]:w.n};else{delete lv.wahl?.[w.g];if(lv.wahl&&!Object.keys(lv.wahl).length)delete lv.wahl}
    return true;
  }
  function entferneTitel(lv,id){
    const geh=liste=>{const i=(liste||[]).findIndex(b=>b.id===id);if(i>=0){liste.splice(i,1);return true}return (liste||[]).some(b=>geh(b.bereiche))};
    return geh(lv.bereiche);
  }

  // ---------- Ordnen ----------
  // Die Ordnungszahl sagt den Bietern, welche Position gemeint ist: Ab dem Versand und mit dem ersten Angebot bleibt sie.
  const ozFest=(st,heute='')=>!!(st?.angebote||[]).length||!!(st?.vergabe?.termine?.versand&&heute&&st.vergabe.termine.versand<=heute);
  // Wo ein Titel steht: {liste, i, ueber (der Titel darüber oder null), b}
  function ort(lv,id){
    const geh=(liste,ueber)=>{const i=liste.findIndex(b=>b.id===id);if(i>=0)return {liste,i,ueber,b:liste[i]};
      for(const b of liste){const r=geh(b.bereiche||[],b);if(r)return r}return null};
    return geh(lv.bereiche||[],null);
  }
  const stellen=(lv,tiefe)=>{const l=lv.gliederung?.stufen||[2];return l[Math.min(tiefe,l.length-1)]||2};
  const zaehlePositionen=(lv,b)=>(b?.positionen||[]).forEach((p,i)=>{p.oz=String((i+1)*10).padStart(lv.gliederung?.position||4,'0')});
  const zaehleTitel=(lv,liste,ueber)=>liste.forEach((b,i)=>{b.oz=String(i+1).padStart(stellen(lv,ueber?1:0),'0')});
  /* Eine Position in einen Titel, vor die Position «vor» (ohne sie ans Ende). → true, wenn sich etwas geändert hat */
  function verschiebePosition(lv,id,{bereich,vor=''}={}){
    const f=findePosition(lv,id),ziel=finde(lv,bereich);if(!f||!ziel||(ziel.bereiche||[]).length||vor===id)return false;
    const alt=f.b.positionen.findIndex(p=>p.id===id);f.b.positionen.splice(alt,1);
    const i=vor?ziel.positionen.findIndex(p=>p.id===vor):-1,neu=i<0?ziel.positionen.length:i;ziel.positionen.splice(neu,0,f.p);
    if(ziel===f.b&&neu===alt)return false;
    zaehlePositionen(lv,ziel);if(ziel!==f.b)zaehlePositionen(lv,f.b);return true;
  }
  /* Ein Titel an eine andere Stelle: vor den Titel «vor» derselben Ebene, sonst ans Ende von «in» (ein Titel ohne Positionen) oder der
     obersten Ebene. Ein Titel mit Untertiteln bleibt oben: Tiefer als zwei Ebenen gliedert das Werkzeug nicht. */
  function verschiebeTitel(lv,id,{vor='',in:hinein=''}={}){
    const q=ort(lv,id);if(!q||vor===id||hinein===id)return false;
    const z=vor?ort(lv,vor):null,ueber=vor?z?.ueber:hinein?finde(lv,hinein):null;if(vor&&!z)return false;
    if(ueber&&(ueber===q.b||(ueber.positionen||[]).length||(q.b.bereiche||[]).length||ort(lv,ueber.id)?.ueber))return false;
    if(ueber&&(lv.gliederung?.stufen||[]).length<2)lv.gliederung={...lv.gliederung,stufen:[lv.gliederung?.stufen?.[0]||2,2]};
    const liste=ueber?ueber.bereiche:lv.bereiche;q.liste.splice(q.i,1);const i=vor?liste.findIndex(b=>b.id===vor):-1,neu=i<0?liste.length:i;liste.splice(neu,0,q.b);
    if(liste===q.liste&&neu===q.i)return false;
    zaehleTitel(lv,liste,ueber);if(liste!==q.liste)zaehleTitel(lv,q.liste,q.ueber);return true;
  }
  // Ein Untertitel. Hat der Titel schon Positionen, gehen sie in den ersten: Beides nebeneinander kennt GAEB nicht.
  function untertitelNeu(lv,id,{titel='Neuer Untertitel'}={}){
    const q=ort(lv,id);if(!q)throw Error('Titel nicht gefunden.');if(q.ueber)throw Error('Ein Untertitel hat keine eigenen Untertitel.');
    if((lv.gliederung?.stufen||[]).length<2)lv.gliederung={...lv.gliederung,stufen:[lv.gliederung?.stufen?.[0]||2,2]};
    const b={id:neueId('b'),oz:naechsteTitelOz(q.b.bereiche,stellen(lv,1)),titel,vorbemerkung:'',positionen:[],bereiche:[]};
    if((q.b.positionen||[]).length){b.positionen=q.b.positionen;q.b.positionen=[]}
    q.b.bereiche=[...(q.b.bereiche||[]),b];return b;
  }
  // Alle Titel, in denen Positionen stehen können, in ihrer Reihenfolge
  const blaetter=l=>(l||[]).flatMap(b=>(b.bereiche||[]).length?blaetter(b.bereiche):[b]);
  // Einen Schritt nach oben oder unten, auch über die Grenze eines Titels hinweg (Tastatur).
  function schritt(lv,id,richtung){
    const f=findePosition(lv,id);
    if(f){
      const i=f.b.positionen.findIndex(p=>p.id===id),j=i+richtung;if(j>=0&&j<f.b.positionen.length)return verschiebePosition(lv,id,{bereich:f.b.id,vor:richtung>0?f.b.positionen[j+1]?.id||'':f.b.positionen[j].id});
      const blatt=blaetter(lv.bereiche),n=blatt[blatt.indexOf(f.b)+richtung];
      return n?verschiebePosition(lv,id,{bereich:n.id,vor:richtung>0?n.positionen[0]?.id||'':''}):false;
    }
    const q=ort(lv,id),j=q?q.i+richtung:-1;if(!q||j<0||j>=q.liste.length)return false;
    return verschiebeTitel(lv,id,{vor:richtung>0?q.liste[j+1]?.id||'':q.liste[j].id,in:q.ueber?.id||''});
  }

  return Object.freeze({SCHEMA,GRENZE,TERMINE,neueId,leer,normalisiere,lvNormal,angebotNormal,vergabeNormal,ausAnsicht,angebotZumLesen,
    naechsteOz,naechsteTitelOz,titelNeu,positionNeu,positionenDazu,finde,findePosition,entfernePosition,entferneTitel,alternativeNeu,waehle,
    ozFest,ort,verschiebePosition,verschiebeTitel,untertitelNeu,schritt});
});
