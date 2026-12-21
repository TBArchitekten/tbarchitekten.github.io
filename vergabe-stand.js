/*
 * TBA Office · Stand einer Vergabe im Projekt (Tabelle office_vergaben, Schema tba.office.vergabe.v1), 19.12.2026, Claude;
 * Gari: «haz todos los pendientes que faltan del LPH6-7».
 *  - leer({lv}): ein neuer Stand mit dem LV (leer, aus einem Muster-LV oder aus einer GAEB-Datei).
 *  - normalisiere(x): was gespeichert ist, defensiv gelesen: LV (Titel bis drei Ebenen, Positionen), Angebote (bis acht,
 *    je Datei mit dem gelesenen Angebot), Angaben der Vergabe; unbekannte Felder fallen weg, Längen sind begrenzt.
 *  - ausAnsicht({lv, angebote, vergabe}): der Stand zum Speichern aus dem, was die Seite zeigt.
 *  - Bearbeiten des LV: neueId, titelNeu, positionNeu (nächste freie Ordnungszahl, ohne die anderen zu ändern), entfernen.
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
  function position(p,ids){
    let id=ID.test(String(p?.id||''))&&!ids.has(p.id)?p.id:neueId('p');ids.add(id);
    const art=L.ARTEN.includes(p?.art)?p.art:'normal';
    const out={id,oz:s(p?.oz,12),kurztext:s(p?.kurztext,GRENZE.kurztext),langtext:s(p?.langtext,GRENZE.langtext),
      menge:zahl(p?.menge),einheit:s(p?.einheit,8),art};
    const ep=zahl(p?.ep);if(ep!=='')out.ep=ep;
    if(/^[1-8]\d\d$/.test(String(p?.kg||'')))out.kg=String(p.kg);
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
    f.b.positionen=f.b.positionen.filter(p=>p.id!==id);return true;
  }
  function entferneTitel(lv,id){
    const geh=liste=>{const i=(liste||[]).findIndex(b=>b.id===id);if(i>=0){liste.splice(i,1);return true}return (liste||[]).some(b=>geh(b.bereiche))};
    return geh(lv.bereiche);
  }

  return Object.freeze({SCHEMA,GRENZE,TERMINE,neueId,leer,normalisiere,lvNormal,angebotNormal,vergabeNormal,ausAnsicht,angebotZumLesen,
    naechsteOz,naechsteTitelOz,titelNeu,positionNeu,finde,findePosition,entfernePosition,entferneTitel});
});
