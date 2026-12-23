/*
 * TBA Office · Bauzeitenplan aus der Kostenberechnung (08.12.2026, Claude; Gari: «Integra el Bauzeitplan tal como lo
 * propones … analízalo en conjunto con office, que es algo que las otras no tienen»).
 *
 * Was andere Werkzeuge nicht können: der Bauzeitenplan entsteht aus dem, was im Projekt wirklich gebaut wird.
 *  - merkmale(kb): welche Gewerke die Kostenberechnung hat (Gewerk, das gilt: GW oder Vorschlag der Regel, gewerke.js)
 *    und welche Varianten (Keller, Holzbau, Steildach, Innenputz, Pool …); dazu die BGF.
 *  - zuschneiden(muster, merkmale): nur die Vorgänge dieser Gewerke und Varianten; fehlt einer, werden seine Vorgänger
 *    mit seinen Nachfolgern verbunden (ohne seine Dauer); die Ausführung wird mit der Größe skaliert (√(BGF/400),
 *    0,75 bis 1,6), Lieferzeiten, Trocknung und Vergabe nicht; laufende Vergaben (Kostenvergleich mit Angeboten)
 *    werden kürzer und stehen auf «In Bearbeitung».
 *  - startVor(baubeginn, at, frei): der erste Tag des Plans, so dass der Baubeginn auf das gewünschte Datum fällt.
 * Die Termine rechnet danach office-core.js (cloneStateForProject, mit «so spät wie möglich» für die Vorläufe).
 * Rein und deterministisch, ohne Netz und ohne DOM.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_BAUZEIT=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const clone=x=>JSON.parse(JSON.stringify(x));
  const REFERENZ_BGF=400;

  // ---------- Merkmale der Kostenberechnung ----------
  // kb: Stand der Kostenberechnung; R: kosten-rechnen.js; G: gewerke.js; katalog: G.index(...).
  function merkmale(kb,{R,G,katalog=null}={}){
    if(!kb||!R||!G)throw Error('Kostenberechnung, Rechenkern und Gewerke werden gebraucht.');
    const k=katalog||G.index(null);
    const titel=new Map((kb.elemente||[]).map(e=>[e.id,e.titel||'']));
    const wirksam=new Map();
    const kopie={...kb,positionen:(kb.positionen||[]).map(p=>{
      const w=G.wirksam(p,{element:titel.get(p.element)||'',katalog:k});wirksam.set(p.id,w);
      return {...p,gewerk:w.code};
    })};
    const e=R.berechne(kopie);
    const gewerke=new Map();
    const da=[];
    const text=p=>[p.titel,titel.get(p.element),p.bauteiltyp].filter(Boolean).join(' ').toLowerCase();
    e.positionen.forEach((r,i)=>{
      const p=kopie.positionen[i];
      if(!r||r.ausgeschlossen||r.status==='entfaellt'||!r.gewerk)return;
      if(r.betragCent!==null&&r.betragCent<=0n)return;
      da.push({kg:r.kg,gewerk:r.gewerk,text:text(p)});
      if(!gewerke.has(r.gewerk))gewerke.set(r.gewerk,{cent:0n,anzahl:0,offen:0});
      const g=gewerke.get(r.gewerk);g.anzahl++;if(r.betragCent===null)g.offen++;else g.cent+=r.betragCent;
    });
    const hat=(gw,kg,re)=>da.some(x=>(!gw||x.gewerk===gw)&&(!kg||kg.test(x.kg))&&(!re||re.test(x.text)));
    const bgf=Number(String(kb.bezug?.BGF??'').replace(',','.'));
    const m={
      gewerke,
      keller:hat('ER',/^31[1-3]$/)||hat('BM',/^3[3-5]\d$/,/\bug\b|untergeschoss|keller/),
      holzbau:hat('ZI',/^(33[12]|34[12]|35[15])$/),
      massivteile:hat('BM',/^(33[12]|34[12]|35[15])$/,/\beg\b|\bog\b|kern|treppenhaus|schacht|aussteif/),
      holzdach:hat('ZI',/^36[15]$/),
      steildach:gewerke.has('DA'),
      flachdach:gewerke.has('DAB'),
      innenputz:hat('PU',/^(336|345|354)$/),
      aussenputz:hat('PU',/^335$/),
      fbh:hat('HLS',null,/fußbodenheizung|fussbodenheizung|\bfbh\b/)||hat('ES',null,/heizestrich/),
      stuetzwand:hat('BM',/^5\d\d$/),
      gartenbauten:hat(null,/^(52\d|54[5-9]|56\d)$/),
      sauna:hat('WE',/^[34]\d\d$/),
      pool:hat('WE',/^5\d\d$/),
      bgf:Number.isFinite(bgf)&&bgf>0?bgf:null,
      bekanntCent:e.gesamt.bekanntCent
    };
    return m;
  }
  // Ohne Kostenberechnung: Villa mit Keller, massiv, Holzdachstuhl und Steildach, Innen- und Außenputz,
  // Fußbodenheizung; alle Gewerke des Musters außer Abbruch, Stahlbau, Flachdach, Fassadenbekleidung, Sauna, Pool,
  // Kamin, Aufzug, Medientechnik und Schließanlage.
  function standardMerkmale(muster){
    const ohne=new Set(['AR','SB','DAB','FA','WE','KA','AZ','MM','SA']);
    const gewerke=new Map();
    for(const t of muster?.tasks||[])for(const c of [t.gewerk,...(t.fuer||[])])if(c&&!ohne.has(c))gewerke.set(c,{cent:0n,anzahl:0,offen:0});
    return {gewerke,keller:true,holzbau:false,massivteile:false,holzdach:true,steildach:true,flachdach:false,innenputz:true,aussenputz:true,
      fbh:true,stuetzwand:false,gartenbauten:false,sauna:false,pool:false,bgf:null,bekanntCent:0n};
  }
  function bedingungErfuellt(bedingung,m){
    for(const teil of String(bedingung||'').split(/\s+/).filter(Boolean)){
      const nein=teil.startsWith('!'),name=nein?teil.slice(1):teil;
      if(!!m[name]===nein)return false;
    }
    return true;
  }
  function faktor(bgf){
    if(!bgf)return 1;
    return Math.round(Math.min(1.6,Math.max(0.75,Math.sqrt(bgf/REFERENZ_BGF)))*100)/100;
  }

  // ---------- Vergabestand aus den Kostenvergleichen ----------
  // liste: [{titel, state:{bieter:[], vergabe:{bieter,text}, stand}}]; ein Kostenvergleich je Vergabeeinheit.
  function vergabeStand(liste,{G}={}){
    const out=new Map();
    for(const kv of liste||[]){
      const code=G?.ausTitel(kv?.titel||kv?.state?.titel||'')||'';if(!code)continue;
      const st=kv.state||{},bieter=Array.isArray(st.bieter)?st.bieter.length:0,vergeben=!!String(st.vergabe?.bieter||'').trim();
      const alt=out.get(code);
      const neu={titel:String(kv.titel||st.titel||''),bieter:(alt?.bieter||0)+bieter,vergeben:(alt?.vergeben??true)&&vergeben,stand:st.stand||''};
      out.set(code,neu);
    }
    return out;
  }

  // ---------- Zuschneiden ----------
  function zuschneiden(muster,m,{vergaben=new Map(),katalog=null}={}){
    if(!muster?.tasks)throw Error('Muster ohne Vorgänge.');
    const st=clone(muster);
    const f=faktor(m.bgf);
    const da=code=>!code||m.gewerke.has(code);
    const behalten=t=>{
      if(!bedingungErfuellt(t.bedingung,m))return false;
      if(Array.isArray(t.fuer)&&t.fuer.length)return t.fuer.some(c=>m.gewerke.has(c));
      return da(t.gewerk);
    };
    const byId=new Map(st.tasks.map(t=>[t.id,t]));
    const bleibt=new Set(st.tasks.filter(behalten).map(t=>t.id));
    const entfallen=st.tasks.filter(t=>!bleibt.has(t.id)).map(t=>({id:t.id,name:t.name,grund:!bedingungErfuellt(t.bedingung,m)?'Variante '+t.bedingung:'Gewerk '+(t.gewerk||(t.fuer||[]).join(', '))+' nicht in der Kostenberechnung'}));
    // Abhängigkeiten über entfallene Vorgänge hinweg: P →(r1,l1)→ B →(r2,l2)→ T wird P →(r1[0]+r2[1], l1+l2)→ T.
    const memo=new Map();
    function aufgeloest(id){
      if(memo.has(id))return memo.get(id);
      const t=byId.get(id),out=[];
      for(const d of t?.dependencies||[]){
        if(bleibt.has(d.pred)){out.push({pred:d.pred,rel:d.rel||'EA',lagDays:d.lagDays??0});continue}
        for(const x of aufgeloest(d.pred))out.push({pred:x.pred,rel:x.rel[0]+(d.rel||'EA')[1],lagDays:x.lagDays+(d.lagDays??0)});
      }
      memo.set(id,out);return out;
    }
    const kurzVergabe=[];
    st.tasks=st.tasks.filter(t=>bleibt.has(t.id)).map(t=>{
      const deps=new Map();
      for(const d of aufgeloest(t.id)){const k=d.pred+':'+d.rel;if(!deps.has(k)||deps.get(k).lagDays<d.lagDays)deps.set(k,d)}
      const out={...t,dependencies:[...deps.values()]};
      out.pred=out.dependencies[0]?.pred||'';out.rel=out.dependencies[0]?.rel||'EA';
      if(out.type!=='milestone'&&out.skaliert===true)out.durationAT=Math.max(1,Math.round(out.durationAT*f));
      if(!out.owner&&out.gewerk)out.owner=katalog?.name(out.gewerk)||out.gewerk;
      // Laufende Vergabe (Kostenvergleich mit Angeboten): Prüfung, Verhandlung und Zuschlag in einer Woche.
      const v=out.id.startsWith('v_')&&out.gewerk?vergaben.get(out.gewerk):null;
      if(v&&(v.bieter>0||v.vergeben)){
        out.durationAT=v.vergeben?1:Math.min(out.durationAT,5);
        out.status=v.vergeben?'Abgeschlossen':'In Bearbeitung';out.progress=v.vergeben?100:50;
        kurzVergabe.push({id:out.id,gewerk:out.gewerk,titel:v.titel,bieter:v.bieter,vergeben:v.vergeben});
      }
      return out;
    });
    // Gruppen ohne Vorgänge entfallen.
    const gruppen=new Set(st.tasks.map(t=>t.group));
    st.groups=(st.groups||[]).filter(g=>gruppen.has(g.id));
    st.project={...st.project,ausKostenberechnung:{faktor:f,bgf:m.bgf,gewerke:[...m.gewerke.keys()].sort()}};
    return {state:st,bericht:{faktor:f,bgf:m.bgf,vorgaenge:st.tasks.length,entfallen,kurzVergabe,
      gewerke:[...m.gewerke.keys()],ohneVorgang:[...m.gewerke.keys()].filter(c=>!st.tasks.some(t=>t.gewerk===c||(t.fuer||[]).includes(c)))}};
  }

  // ---------- Kalender ----------
  // Der Tag «at» Arbeitstage vor dem Baubeginn (Wochenende und arbeitsfreie Tage zählen nicht).
  function startVor(baubeginn,at,frei){
    const set=frei instanceof Set?frei:new Set(frei||[]);
    const d=new Date(baubeginn+'T00:00:00Z');let rest=at;
    const frei_=x=>{const w=x.getUTCDay();return w===0||w===6||set.has(x.toISOString().slice(0,10))};
    while(rest>0){d.setUTCDate(d.getUTCDate()-1);if(!frei_(d))rest--}
    return d.toISOString().slice(0,10);
  }
  // Weihnachtspause als Vorschlag für die arbeitsfreien Tage (24.12. bis 6.1. jedes Jahres im Zeitraum).
  function weihnachtspause(vonJahr,bisJahr){
    const t=[];for(let j=vonJahr;j<=bisJahr;j++)t.push('24.12.'+j+'–06.01.'+(j+1));return t.join(', ');
  }
  // ---------- Anlegen ----------
  // Erster Arbeitstag ab «ziel», als Abstand in Arbeitstagen vom Beginn des Plans (für earliestOffsetAT).
  function abstandAb(state,ziel){
    const frei=new Set(state.project.calendar?.nonWorkingDates||[]);
    const d=new Date(state.project.start+'T00:00:00Z');let idx=-1;
    for(let i=0;i<5000;i++){
      const x=d.toISOString().slice(0,10),w=d.getUTCDay();
      if(w>0&&w<6&&!frei.has(x)){idx++;if(x>=ziel)return {offset:idx,ziel:x}}
      d.setUTCDate(d.getUTCDate()+1);
    }
    return null;
  }
  // Pflanzung ins Pflanzfenster (Frühjahr ab 1. März, Herbst ab 1. September): liegt sie im Winter oder im Sommer,
  // bekommt sie einen frühesten Beginn.
  function pflanzfenster(state){
    const t=(state?.tasks||[]).find(x=>x.pflanzzeit===true&&/^\d{4}-\d{2}-\d{2}$/.test(String(x.start||'')));
    if(!t||!state.project?.start)return null;
    const y=Number(t.start.slice(0,4)),m=Number(t.start.slice(5,7));
    const ziel=m===12?(y+1)+'-03-01':m<=2?y+'-03-01':m>=6&&m<=8?y+'-09-01':null;
    if(!ziel)return null;
    const a=abstandAb(state,ziel);
    return a?{id:t.id,...a}:null;
  }
  // Außenanlagen nicht im Winter: begänne das Gelände (t502) oder der Belag (t503) zwischen dem 15. Dezember und Ende
  // Februar, beginnen die Außenanlagen am 1. März. Abnahme, Fertigstellung und Übergabe hängen am Gebäude, nicht an den
  // Außenanlagen; das kostet die Fertigstellung keinen Tag. Alles andere im Winter (Erdarbeiten, Rohbau, Dach, Fassade)
  // bleibt ein Hinweis: dort entscheidet die Projektleitung zwischen Winterbaumaßnahmen und einem späteren Baubeginn.
  function aussenanlagenFenster(state){
    const by=new Map((state?.tasks||[]).map(t=>[t.id,t])),iso=x=>/^\d{4}-\d{2}-\d{2}$/.test(String(x?.start||''));
    const t=by.get('t502');
    if(!iso(t)||!state.project?.start)return null;
    const im=[t,by.get('t503')].find(x=>iso(x)&&WINTER(x.start));
    if(!im)return null;
    const y=Number(im.start.slice(0,4)),ziel=(im.start.slice(5,7)==='12'?y+1:y)+'-03-01';
    if(t.start>=ziel)return null;
    const a=abstandAb(state,ziel);
    return a?{id:t.id,...a}:null;
  }
  // Der ganze Weg vom Muster zum Plan des Projekts (Office-Dialog und Tests): zuschneiden, acht Wochen Vergabe vor dem
  // Baubeginn, Termine rechnen (office-core.js, mit «so spät wie möglich»), Außenanlagen nicht im Winter, Pflanzung
  // ins Pflanzfenster, Entwurf.
  function erzeugen({muster,merkmale,vergaben=new Map(),katalog=null,baubeginn,frei=[],core,projekt,version='0.1',heute}){
    if(!core?.cloneStateForProject)throw Error('office-core.js fehlt.');
    const z=zuschneiden(muster,merkmale,{vergaben,katalog});
    const vor=z.state.tasks.find(t=>t.id==='m101')?.earliestOffsetAT||0;
    const y=Number(String(baubeginn).slice(0,4));
    const start=startVor(baubeginn,vor,new Set(core.projectHolidayDates(y-1,y+5,frei)));
    const opts={start,number:projekt.number,name:projekt.name,phase:'LPH8',version,today:heute,extraNonWorkingDates:frei};
    let state=core.cloneStateForProject(z.state,opts);
    const af=aussenanlagenFenster(state);
    if(af){z.state.tasks.find(t=>t.id===af.id).earliestOffsetAT=af.offset;state=core.cloneStateForProject(z.state,opts)}
    const pf=pflanzfenster(state);
    if(pf){z.state.tasks.find(t=>t.id===pf.id).earliestOffsetAT=pf.offset;state=core.cloneStateForProject(z.state,opts)}
    state.project={...state.project,name:projekt.number+' '+projekt.name+' · Bauzeitenplan',planArt:'bauzeitenplan',entwurf:true,
      standLabel:'Entwurf',baubeginn:state.tasks.find(t=>t.id==='m101')?.start||baubeginn};
    return {state,bericht:{...z.bericht,aussenanlagen:af?.ziel||null,pflanzung:pf?.ziel||null,planStart:start}};
  }

  // ---------- Prüfungen des Bauablaufs ----------
  // Was ein Bauleiter sieht und ein Gantt nicht: Witterung, Pflanzzeit, Trocknung, «Gebäude dicht», fehlende Vorläufe
  // und überfällige Entscheidungen der Bauherrschaft. Nur Hinweise; nichts wird verschoben.
  // Winter: vom 15. Dezember bis Ende Februar (auch für die Außenanlagen beim Anlegen).
  const WINTER=d=>{const m=Number(d.slice(5,7)),t=Number(d.slice(8,10));return m===1||m===2||(m===12&&t>=15)};
  const WITTERUNG_TEXT={ER:'Erdarbeiten und Beton bei Frost nur mit Winterbaumaßnahmen',BM:'Beton und Mauerwerk bei Frost nur mit Winterbaumaßnahmen',
    AB:'Abdichtung bei Frost und Nässe eingeschränkt',ZI:'Holzbau bei Regen und Schnee nur mit Witterungsschutz',DA:'Dachdeckung bei Frost und Nässe eingeschränkt',
    DAB:'Dachabdichtung bei Frost und Nässe eingeschränkt',SP:'Spenglerarbeiten bei Frost eingeschränkt',FA:'Fassade bei Frost eingeschränkt',
    PU:'Außenputz nur über +5 °C, auch während des Abbindens',AA:'Außenanlagen bei Frost nicht möglich'};
  function tageIn(start,ende,test){
    const out=[];const d=new Date(start+'T00:00:00Z'),e=new Date(ende+'T00:00:00Z');
    for(;d<=e;d.setUTCDate(d.getUTCDate()+1)){const x=d.toISOString().slice(0,10);if(test(x))out.push(x)}
    return out;
  }
  // Abgleich mit der Kostenberechnung (09.12.2026, Gari: «hazlo como tú has propuesto»): Der Plan ändert sich nicht von
  // selbst, wenn sich die Kostenberechnung ändert. Die Leiste meldet aber, welche Gewerke seit dem Anlegen dazugekommen
  // oder entfallen sind und ob sich die Größe (BGF, Faktor der Ausführung) geändert hat. m: merkmale() der aktuellen
  // Kostenberechnung; verglichen wird mit project.ausKostenberechnung, dem Stand beim Anlegen.
  function kbAbgleich(state,m,{katalog=null}={}){
    const aus=state?.project?.ausKostenberechnung;
    if(!aus||!Array.isArray(aus.gewerke)||!(m?.gewerke instanceof Map))return [];
    const vorher=new Set(aus.gewerke),jetzt=new Set(m.gewerke.keys());
    const name=c=>{try{return katalog?.name?.(c)||c}catch{return c}};
    const tasks=Array.isArray(state?.tasks)?state.tasks:[];
    const out=[];
    for(const c of [...jetzt].filter(c=>!vorher.has(c)).sort())
      out.push({art:'kostenberechnung',schwere:'warnung',gewerk:c,
        text:'Kostenberechnung: '+c+' · '+name(c)+' ist dort neu und hat im Plan noch keine Vorgänge.'});
    for(const c of [...vorher].filter(c=>!jetzt.has(c)).sort()){
      const t=tasks.find(x=>x.gewerk===c&&x.type!=='milestone')||tasks.find(x=>x.gewerk===c);
      out.push({art:'kostenberechnung',schwere:'warnung',gewerk:c,taskId:t?.id||'',
        text:'Kostenberechnung: '+c+' · '+name(c)+' ist dort nicht mehr enthalten; die Vorgänge des Gewerks prüfen.'});
    }
    const fNeu=faktor(m.bgf),fAlt=Number(aus.faktor);
    if(Number.isFinite(fAlt)&&Math.abs(fNeu-fAlt)>=0.05){
      const zahl=x=>String(x).replace('.',',');
      out.push({art:'kostenberechnung',schwere:'hinweis',
        text:'Kostenberechnung: '+(m.bgf?'BGF jetzt '+zahl(Math.round(m.bgf))+' m², ':'')+'Faktor der Ausführung ×'+zahl(fNeu)+' statt ×'+zahl(fAlt)+'; die Dauern der Ausführung prüfen.'});
    }
    return out;
  }

  function pruefen(state,{heute='',katalog=null}={}){
    const tasks=Array.isArray(state?.tasks)?state.tasks:[];
    const byId=new Map(tasks.map(t=>[t.id,t]));
    const out=[];
    const name=t=>t?.name||t?.id||'';
    const de=x=>x?x.slice(8,10)+'.'+x.slice(5,7)+'.'+x.slice(0,4):'';
    for(const t of tasks){
      if(!t?.start||!t?.end)continue;
      // Witterung: Winter vom 15. Dezember bis Ende Februar.
      if(t.witterung===true&&t.type!=='milestone'){
        const w=tageIn(t.start,t.end,WINTER);
        if(w.length)out.push({art:'witterung',taskId:t.id,schwere:'warnung',
          text:name(t)+' ('+de(t.start)+' bis '+de(t.end)+') liegt '+(w.length>=5?'im Winter':'teils im Winter')+': '+(WITTERUNG_TEXT[t.gewerk]||'witterungsabhängig')+
            '. Puffer oder Winterbaumaßnahmen einplanen.'});
      }
      // Pflanzzeit: Frühjahr (März bis Mai) oder Herbst (September bis November).
      if(t.pflanzzeit===true){
        const m=Number(t.start.slice(5,7));
        if(!((m>=3&&m<=5)||(m>=9&&m<=11)))out.push({art:'pflanzzeit',taskId:t.id,schwere:'hinweis',
          text:name(t)+' beginnt am '+de(t.start)+'. Gepflanzt wird am besten im Frühjahr (März bis Mai) oder im Herbst (September bis November).'});
      }
    }
    // Bodenbeläge erst nach der Belegreife des Estrichs.
    const trocknen=tasks.filter(t=>t.gewerk==='ES'&&t.wartezeit===true);
    if(trocknen.length){
      const reif=trocknen.map(t=>t.end).sort().at(-1);
      for(const t of tasks)if(['BO','NS','FL'].includes(t.gewerk)&&t.category==='bau'&&!t.lieferzeit&&t.type!=='milestone'&&t.start<=reif)
        out.push({art:'trocknung',taskId:t.id,schwere:'warnung',text:name(t)+' beginnt am '+de(t.start)+', der Estrich ist erst am '+de(reif)+' belegreif.'});
    }
    // Innenausbau erst, wenn das Gebäude dicht ist.
    const dicht=byId.get('m201');
    if(dicht?.start)for(const t of tasks)if(['TB','ES','FL','NS','BO','MA','IT','BT'].includes(t.gewerk)&&t.category==='bau'&&!t.lieferzeit&&t.type!=='milestone'&&t.start<dicht.start)
      out.push({art:'dicht',taskId:t.id,schwere:'warnung',text:name(t)+' beginnt am '+de(t.start)+', bevor das Gebäude dicht ist ('+de(dicht.start)+').'});
    // Lange Lieferzeit ohne Vorlauf im Plan.
    const k=katalog;
    if(k){
      const mitVorlauf=new Set(tasks.filter(t=>t.lieferzeit===true||String(t.id).startsWith('v_')).map(t=>t.gewerk));
      const gesehen=new Set();
      for(const t of tasks){
        if(t.category!=='bau'||t.lieferzeit||t.wartezeit||!t.gewerk||gesehen.has(t.gewerk))continue;
        const v=k.eintrag(t.gewerk)?.vorlauf||0;
        if(v>=6&&!mitVorlauf.has(t.gewerk)){gesehen.add(t.gewerk);
          out.push({art:'vorlauf',taskId:t.id,schwere:'warnung',text:name(t)+': für '+(k.name(t.gewerk)||t.gewerk)+' fehlen Vergabe und Lieferzeit (üblich rund '+v+' Wochen nach dem Zuschlag).'})}
      }
    }
    // Entscheidungen der Bauherrschaft, die heute oder früher fällig sind und nicht erledigt.
    if(heute)for(const t of tasks)if(String(t.id).startsWith('e_')&&t.start&&t.start<=heute&&t.status!=='Abgeschlossen'&&t.status!=='Erledigt'&&Number(t.progress||0)<100)
      out.push({art:'entscheidung',taskId:t.id,schwere:t.start<heute?'warnung':'hinweis',text:name(t)+(t.start<heute?' war bis '+de(t.start)+' fällig.':' ist heute fällig.')});
    const rang={warnung:0,hinweis:1};
    return out.sort((a,b)=>rang[a.schwere]-rang[b.schwere]||String(byId.get(a.taskId)?.start||'').localeCompare(String(byId.get(b.taskId)?.start||'')));
  }
  return Object.freeze({REFERENZ_BGF,merkmale,standardMerkmale,bedingungErfuellt,faktor,vergabeStand,zuschneiden,startVor,weihnachtspause,pflanzfenster,aussenanlagenFenster,erzeugen,pruefen,kbAbgleich});
});
