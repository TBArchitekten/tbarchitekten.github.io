/*
 * TBA Office · Bauherren-Ansicht des Bauzeitenplans (08.12.2026, Claude; Gari: «Bauherr: 6 o 7 bloques, por meses;
 * hitos … cabe en una hoja y se puede publicar en Pages»). Rein und ohne DOM (modell, svg), damit dieselbe Ansicht
 * später in Pages zeichnen kann.
 *  - Gesamtablauf: eine Zeile je Plan des Projekts (Entwurfsplanung, Ausführungsplanung, Vergabe, Bauzeit);
 *  - Bauablauf: die Abschnitte des Bauzeitenplans als Balken nach Monaten, mit den Meilensteinen für die Bauherrschaft;
 *  - Ihre Entscheidungen: was die Bauherrschaft bis wann entscheidet (der späteste Tag); seit 23.12.2026 auf der Zeitachse mit dem, was danach
 *    kommt, bis zum Einbau (kette, svgEntscheidungen), und mit dem Stand aus der Entscheidungsliste, wo sie dort verknüpft ist;
 *  - Mittelabfluss: die Kostenberechnung (KG 200 bis 600, nach Gewerken) über die Ausführung der Gewerke verteilt, je
 *    Monat. Baunebenkosten (KG 700) und Vorgänge ohne Ausführung (Lieferzeit, Trocknung) tragen keine Kosten.
 *  - Terminentwicklung (09.12.2026, Meilenstein-Trendanalyse): je Meilenstein eine Linie über die gesicherten
 *    Basispläne bis heute (mta, svgMta).
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_BAUABLAUF=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const MONATE=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
  const ISO=/^\d{4}-\d{2}-\d{2}$/;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const tag=s=>new Date(s+'T00:00:00Z');
  const iso=d=>d.toISOString().slice(0,10);
  const de=s=>ISO.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
  const BLOCKNAME={g01:'Erdarbeiten und Rohbau',g02:'Dach und Gebäudehülle',g03:'Haustechnik',g04:'Innenausbau',g05:'Außenanlagen',g06:'Abnahme und Übergabe'};
  const PHASE={LPH1:'Grundlagen (LPH 1)',LPH2:'Vorplanung (LPH 2)',LPH3:'Entwurfsplanung (LPH 3)',LPH4:'Genehmigungsplanung (LPH 4)',
    LPH5:'Ausführungsplanung (LPH 5)',LPH6:'Ausschreibung (LPH 6)',LPH7:'Vergabe (LPH 7)',LPH9:'Objektbetreuung (LPH 9)'};
  const istBauzeit=p=>p?.phase==='LPH8'||p?.state?.project?.planArt==='bauzeitenplan';
  function spanne(tasks){
    const t=(tasks||[]).filter(x=>ISO.test(String(x?.start||''))&&ISO.test(String(x?.end||'')));
    if(!t.length)return null;
    return {von:t.map(x=>x.start).sort()[0],bis:t.map(x=>x.end).sort().at(-1)};
  }
  // Zeiträume, in denen ein Abschnitt arbeitet: Vorgänge mit weniger als drei Wochen Abstand zusammen (die
  // Weihnachtspause trennt nicht), längere Pausen getrennt, etwa Stützwände im Herbst und Außenanlagen im Frühjahr.
  // Wie die Balken mehrerer Zeiträume in einer Zeile bei Powerproject; die Bauherrschaft sieht, wann gebaut wird.
  function zeitraeume(tasks,lueckeTage=21){
    const t=(tasks||[]).filter(x=>x?.type!=='milestone'&&ISO.test(String(x?.start||''))&&ISO.test(String(x?.end||'')))
      .map(x=>({von:x.start,bis:x.end})).sort((a,b)=>a.von.localeCompare(b.von));
    const out=[];
    for(const z of t){
      const letzte=out.at(-1);
      if(letzte&&(tag(z.von)-tag(letzte.bis))/864e5<=lueckeTage){if(z.bis>letzte.bis)letzte.bis=z.bis}
      else out.push({...z});
    }
    return out;
  }
  // Arbeitstage eines Vorgangs im Kalender des Plans (Wochenende und arbeitsfreie Tage zählen nicht).
  function arbeitstage(von,bis,frei){
    const out=[];for(let d=tag(von);iso(d)<=bis;d.setUTCDate(d.getUTCDate()+1)){const w=d.getUTCDay(),x=iso(d);if(w>0&&w<6&&!frei.has(x))out.push(x)}
    return out;
  }
  // Mittelabfluss: Cent je Gewerk (Map) über die Arbeitstage seiner Ausführung verteilt, je Monat; Rest am letzten Tag.
  function mittelabfluss(state,gewerkeCent){
    const frei=new Set(state?.project?.calendar?.nonWorkingDates||[]);
    const monate=new Map(),ohne=[];let summe=0n,ohneSumme=0n;
    for(const [code,cent] of gewerkeCent||[]){
      if(!code||typeof cent!=='bigint'||cent<=0n)continue;
      const tasks=(state?.tasks||[]).filter(t=>t.gewerk===code&&t.category==='bau'&&t.type!=='milestone'&&!t.lieferzeit&&!t.wartezeit&&ISO.test(String(t.start||'')));
      const tage=tasks.flatMap(t=>arbeitstage(t.start,t.end,frei));
      summe+=cent;
      if(!tage.length){ohne.push({gewerk:code,cent});ohneSumme+=cent;continue}
      const n=BigInt(tage.length),je=cent/n;let rest=cent-je*n;
      tage.sort().forEach((d,i)=>{const m=d.slice(0,7);let x=je;if(i===tage.length-1)x+=rest;monate.set(m,(monate.get(m)||0n)+x)});
    }
    const liste=[...monate.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
    // Lücken (Monate ohne Ausführung) als 0, damit die Reihe durchläuft.
    if(liste.length){
      const out=[];let [y,m]=liste[0][0].split('-').map(Number);const ende=liste.at(-1)[0];
      for(;;){const k=y+'-'+String(m).padStart(2,'0');out.push([k,monate.get(k)||0n]);if(k===ende)break;m++;if(m>12){m=1;y++}}
      let kum=0n;
      return {monate:out.map(([monat,cent])=>{kum+=cent;return {monat,cent,kumuliert:kum}}),summeCent:summe,ohneTermin:ohne,ohneTerminCent:ohneSumme};
    }
    return {monate:[],summeCent:summe,ohneTermin:ohne,ohneTerminCent:ohneSumme};
  }
  // Was auf eine Entscheidung folgt, bis das Bauteil eingebaut wird: Vergabe und Werkplanung, Fertigung und Lieferung, Einbau. Gefolgt wird den
  // Verknüpfungen des Plans; jeder Weg endet beim ersten Vorgang auf der Baustelle. Aus den Terminen des Plans gelesen, nichts geschätzt.
  // Einbau ist der erste Vorgang des eigenen Gewerks; braucht ein anderes die Entscheidung früher (die Unterfahrt den Aufzug), steht das in davor.
  function kette(tasks,id){
    const nach=new Map(),je=new Map(tasks.map(t=>[t.id,t]));for(const t of tasks)for(const d of t.dependencies||[])nach.set(d.pred,[...(nach.get(d.pred)||[]),t.id]);
    const da=t=>ISO.test(String(t?.start||''))&&ISO.test(String(t?.end||'')),vorher=[],liefer=[],baut=[];const gesehen=new Set([id]),offen=[id];
    while(offen.length)for(const n of nach.get(offen.shift())||[]){
      if(gesehen.has(n))continue;gesehen.add(n);const t=je.get(n);if(!da(t))continue;
      if(t.category==='bau'&&!t.lieferzeit&&!t.wartezeit&&t.type!=='milestone'&&t.group!=='g00'){baut.push(t);continue}
      if(t.group!=='g00'&&!t.lieferzeit)continue;if(t.type!=='milestone')(t.lieferzeit&&/liefer|fertigung/i.test(String(t.name||''))?liefer:vorher).push(t);offen.push(n);
    }
    baut.sort((a,b)=>a.start.localeCompare(b.start));const g=je.get(id)?.gewerk,einbau=(baut.find(t=>g&&t.gewerk===g)||baut[0])?.start||'',erste=baut[0];
    return {vorher:spanne(vorher),liefer:spanne(liefer),einbau,davor:erste&&erste.start<einbau?{datum:erste.start,name:String(erste.name||'')}:null};
  }
  const fertig=t=>t?.status==='Abgeschlossen'||t?.status==='Erledigt'||Number(t?.progress||0)>=100;
  // Das Modell der Ansicht: plan ist die Zeile des Bauzeitenplans ({id, phase, state}), plaene alle Pläne des Projekts.
  function modell(plan,{plaene=[],gewerkeCent=null,ustProzent='19',heute='',liste=[]}={}){
    const st=plan?.state||{},p=st.project||{};
    const tasks=Array.isArray(st.tasks)?st.tasks:[];
    const gesamt=[];
    for(const x of (plaene||[]).filter(x=>x&&!x.is_archived&&!istBauzeit(x)).sort((a,b)=>String(a.phase).localeCompare(String(b.phase)))){
      // Steht in einem Terminplan der Planung eine Übersicht der Bauzeit, zählt sie hier nicht mit: Dafür gibt es die Zeile «Bauzeit».
      const eigene=(x.state?.tasks||[]).filter(t=>t.category!=='bau'),s=spanne(eigene.length?eigene:x.state?.tasks);if(s)gesamt.push({label:PHASE[x.phase]||String(x.phase||'Plan'),...s,art:'planung'});
    }
    const vergabe=spanne(tasks.filter(t=>t.group==='g00'));
    if(vergabe)gesamt.push({label:'Vergabe und Bemusterung',...vergabe,art:'vergabe'});
    const bb=tasks.find(t=>t.id==='m101')?.start,ue=tasks.find(t=>t.id==='m602')?.start||spanne(tasks)?.bis;
    if(bb&&ue)gesamt.push({label:'Bauzeit',von:bb,bis:ue,art:'bau'});
    const bloecke=(st.groups||[]).filter(g=>g.id!=='g00').map(g=>{
      const eigene=tasks.filter(t=>t.group===g.id&&!t.lieferzeit),s=spanne(eigene);
      return s?{id:g.id,name:BLOCKNAME[g.id]||g.name,...s,teile:zeitraeume(eigene)}:null;
    }).filter(Boolean);
    const meilensteine=tasks.filter(t=>t.type==='milestone'&&t.bauherr===true&&ISO.test(String(t.start||'')))
      .map(t=>({id:t.id,name:t.name.replace(/\s*\(.*\)$/,''),datum:t.start})).sort((a,b)=>a.datum.localeCompare(b.datum));
    // liste: Zeilen der Entscheidungsliste; verknüpft über daten.termin = «<Plan>/<Vorgang>». Dort steht, ob sie vorliegt oder entschieden ist.
    const verknuepft=new Map((liste||[]).map(z=>z?.daten||z).filter(d=>d?.termin).map(d=>[String(d.termin),d]));
    const standVon=t=>{const d=verknuepft.get(String(plan?.id)+'/'+t.id),am=String(d?.entschieden_am||'').slice(0,10),erledigt=fertig(t)||d?.status==='entschieden';return {erledigt,liegtVor:!erledigt&&d?.status==='vorgelegt',am:erledigt&&ISO.test(am)?am:''}};
    const entscheidungen=tasks.filter(t=>String(t.id).startsWith('e_')&&ISO.test(String(t.start||'')))
      .map(t=>({id:t.id,name:t.name.replace(/^Entscheidung Bauherrschaft:\s*/,''),datum:t.start,gewerk:t.gewerk||'',
        ...kette(tasks,t.id),...standVon(t),ueberfaellig:!!heute&&t.start<heute&&!standVon(t).erledigt}))
      .sort((a,b)=>a.datum.localeCompare(b.datum));
    const alle=[...gesamt.flatMap(g=>[g.von,g.bis]),...bloecke.flatMap(b=>[b.von,b.bis])].filter(Boolean).sort();
    let ma=null;
    if(gewerkeCent){
      const netto=mittelabfluss(st,gewerkeCent);
      const ust=Math.round(Number(String(ustProzent||'19').replace(',','.'))*100);
      const brutto=c=>c+(c*BigInt(Number.isFinite(ust)?ust:1900)+5000n)/10000n;
      ma={...netto,monate:netto.monate.map(m=>({...m,brutto:brutto(m.cent),bruttoKumuliert:brutto(m.kumuliert)})),
        summeBrutto:brutto(netto.summeCent),ustProzent:String(ustProzent||'19')};
    }
    return {titel:[p.projectNumber,p.projectName].filter(Boolean).join(' · ')||p.name||'Bauzeitenplan',
      stand:p.standDate||'',entwurf:p.entwurf===true,heute,
      zeitraum:alle.length?{von:alle[0],bis:alle.at(-1)}:null,gesamt,bloecke,meilensteine,entscheidungen,mittelabfluss:ma};
  }

  // ---------- Zeichnen (SVG als Text) ----------
  function monatsListe(von,bis){
    const out=[];let d=new Date(Date.UTC(Number(von.slice(0,4)),Number(von.slice(5,7))-1,1));
    const ende=bis.slice(0,7);
    for(;;){const k=iso(d).slice(0,7);out.push(k);if(k>=ende)break;d.setUTCMonth(d.getUTCMonth()+1)}
    return out;
  }
  function svg(m,{breite=1120,links=250}={}){
    if(!m?.zeitraum)return '';
    const monate=monatsListe(m.zeitraum.von,m.zeitraum.bis);
    const von=tag(monate[0]+'-01'),bisD=new Date(tag(monate.at(-1)+'-01'));bisD.setUTCMonth(bisD.getUTCMonth()+1);
    const tage=(bisD-von)/864e5,spalte=(breite-links-12)/tage;
    const x=s=>links+((tag(s)-von)/864e5)*spalte;
    const xe=s=>x(s)+spalte;
    const zeile=26,kopf=40;
    const reihen=[];
    if(m.gesamt.length){reihen.push({kopf:'Gesamtablauf'});for(const g of m.gesamt)reihen.push({balken:g})}
    if(m.bloecke.length){reihen.push({kopf:'Bauablauf'});for(const b of m.bloecke)reihen.push({balken:{...b,label:b.name,art:'block'}})}
    const hoehe=kopf+reihen.length*zeile+(m.meilensteine.length?50:8);
    const teile=[];
    // Monate und Jahre.
    let vorjahr='';
    monate.forEach(k=>{
      const x0=x(k+'-01'),d=new Date(tag(k+'-01'));d.setUTCMonth(d.getUTCMonth()+1);const x1=x(iso(d));
      const jahr=k.slice(0,4),mon=Number(k.slice(5,7))-1;
      teile.push('<rect class="ba-monat'+(mon%2?' ba-monat-b':'')+'" x="'+x0.toFixed(1)+'" y="'+kopf+'" width="'+(x1-x0).toFixed(1)+'" height="'+(hoehe-kopf).toFixed(1)+'"/>');
      teile.push('<text class="ba-mtext" x="'+((x0+x1)/2).toFixed(1)+'" y="'+(kopf-8)+'" text-anchor="middle">'+MONATE[mon]+'</text>');
      if(jahr!==vorjahr){teile.push('<text class="ba-jahr" x="'+(x0+2).toFixed(1)+'" y="'+(kopf-24)+'">'+jahr+'</text>');
        if(vorjahr)teile.push('<line class="ba-jahrlinie" x1="'+x0.toFixed(1)+'" x2="'+x0.toFixed(1)+'" y1="'+(kopf-30)+'" y2="'+hoehe+'"/>');vorjahr=jahr}
    });
    reihen.forEach((r,i)=>{
      const y=kopf+i*zeile;
      if(r.kopf){teile.push('<text class="ba-abschnitt" x="4" y="'+(y+17)+'">'+esc(r.kopf)+'</text>');return}
      const b=r.balken,stuecke=b.teile?.length?b.teile:[{von:b.von,bis:b.bis}];
      teile.push('<text class="ba-label" x="16" y="'+(y+17)+'">'+esc(b.label)+'</text>');
      for(const z of stuecke){const x0=x(z.von),x1=xe(z.bis);
        teile.push('<rect class="ba-balken ba-'+esc(b.art)+'" x="'+x0.toFixed(1)+'" y="'+(y+7)+'" width="'+Math.max(3,x1-x0).toFixed(1)+'" height="13" rx="3"><title>'+
          esc(b.label+': '+de(z.von)+' bis '+de(z.bis))+'</title></rect>')}
    });
    // Meilensteine: Raute auf der Zeitachse unten, Name darüber versetzt.
    if(m.meilensteine.length){
      const y=kopf+reihen.length*zeile+24;
      teile.push('<line class="ba-achse" x1="'+links+'" x2="'+(breite-12)+'" y1="'+y+'" y2="'+y+'"/>');
      // Beschriftung abwechselnd über und unter der Achse; nah am rechten Rand links von der Raute. Liegen zwei
      // Beschriftungen derselben Seite zu nah, rückt die zweite eine Zeile weiter.
      const belegt=[[],[],[],[]];
      m.meilensteine.forEach((ms,i)=>{
        const mx=(x(ms.datum)+spalte/2),text=ms.name+' · '+de(ms.datum).slice(0,6),w=text.length*5.6+10;
        const links_=mx+8+w>breite-4,von=links_?mx-8-w:mx+8,bis=links_?mx-8:mx+8+w;
        let reihe=i%2;
        while(reihe<belegt.length&&belegt[reihe].some(([a,b])=>von<b+6&&bis>a-6))reihe+=2;
        if(reihe>=belegt.length)reihe=i%2;
        belegt[reihe].push([von,bis]);
        const ty=y+[-8,16,-20,28][reihe];
        teile.push('<line class="ba-mslinie" x1="'+mx.toFixed(1)+'" x2="'+mx.toFixed(1)+'" y1="'+kopf+'" y2="'+y+'"/>');
        teile.push('<path class="ba-ms" d="M'+mx.toFixed(1)+' '+(y-6)+'l6 6-6 6-6-6z"><title>'+esc(ms.name+': '+de(ms.datum))+'</title></path>');
        teile.push('<text class="ba-mslabel" x="'+(links_?mx-8:mx+8).toFixed(1)+'" y="'+ty+'"'+(links_?' text-anchor="end"':'')+'>'+esc(text)+'</text>');
      });
    }
    if(m.heute&&m.heute>=monate[0]+'-01'&&m.heute<=iso(bisD)){
      const hx=x(m.heute);teile.push('<line class="ba-heute" x1="'+hx.toFixed(1)+'" x2="'+hx.toFixed(1)+'" y1="'+(kopf-4)+'" y2="'+hoehe+'"/>');
    }
    return '<svg class="ba-svg" viewBox="0 0 '+breite+' '+(hoehe+18)+'" role="img" aria-label="Bauablauf nach Monaten">'+teile.join('')+'</svg>';
  }
  // Für die schmale Spalte: ohne den Zusatz in Klammern, am Wortende gekürzt; der ganze Name steht in der Tabelle.
  function knapp(n,max=34){
    const t=String(n||'').replace(/\s*\(.*$/,'').trim();if(t.length<=max)return t;
    return t.slice(0,max).replace(/\s+\S*$/,'').replace(/(,|\s+(und|oder|mit|für))+$/,'')+' …';
  }
  /* Ihre Entscheidungen auf der Zeitachse: je Zeile die Raute am spätesten Tag, danach Vergabe und Werkplanung, Fertigung und Lieferung, der
     Beginn des Einbaus. Zeigt, warum über Fenster entschieden wird, Monate bevor jemand sie einbaut. */
  function svgEntscheidungen(m,{breite=1120,links=250}={}){
    const l=(m?.entscheidungen||[]);if(!l.length)return '';
    const alle=l.flatMap(e=>[e.datum,e.vorher?.von,e.vorher?.bis,e.liefer?.von,e.liefer?.bis,e.einbau]).filter(Boolean).sort(),anfang=new Date(tag(alle[0].slice(0,7)+'-01'));anfang.setUTCMonth(anfang.getUTCMonth()-1);
    const monate=monatsListe(iso(anfang),alle.at(-1)),bisD=new Date(tag(monate.at(-1)+'-01'));bisD.setUTCMonth(bisD.getUTCMonth()+1);
    const spalte=(breite-links-12)/((bisD-anfang)/864e5),x=s=>links+((tag(s)-anfang)/864e5)*spalte,zeile=26,kopf=40,hoehe=kopf+l.length*zeile+6,t=[];let vorjahr='';
    monate.forEach(k=>{
      const x0=x(k+'-01'),d=new Date(tag(k+'-01'));d.setUTCMonth(d.getUTCMonth()+1);const x1=links+((d-anfang)/864e5)*spalte,jahr=k.slice(0,4),mon=Number(k.slice(5,7))-1;
      t.push('<rect class="ba-monat'+(mon%2?' ba-monat-b':'')+'" x="'+x0.toFixed(1)+'" y="'+kopf+'" width="'+(x1-x0).toFixed(1)+'" height="'+(hoehe-kopf)+'"/><text class="ba-mtext" x="'+((x0+x1)/2).toFixed(1)+'" y="'+(kopf-8)+'" text-anchor="middle">'+MONATE[mon]+'</text>');
      if(jahr!==vorjahr){t.push('<text class="ba-jahr" x="'+(x0+2).toFixed(1)+'" y="'+(kopf-24)+'">'+jahr+'</text>');vorjahr=jahr}
    });
    l.forEach((e,i)=>{
      const y=kopf+i*zeile+13,mx=x(e.datum)+spalte/2,ende=e.einbau||e.liefer?.bis||e.vorher?.bis||e.datum,name=knapp(e.name),balken=(z,art,was)=>z?'<rect class="ba-'+art+'" x="'+x(z.von).toFixed(1)+'" y="'+(y-5)+'" width="'+Math.max(3,x(z.bis)+spalte-x(z.von)).toFixed(1)+'" height="10" rx="2"><title>'+esc(name+', '+was+': '+de(z.von)+' bis '+de(z.bis))+'</title></rect>':'';
      t.push('<text class="ba-label'+(e.erledigt?' ba-fertig':'')+'" x="4" y="'+(y+4)+'">'+esc(name)+'</text><line class="ba-kette" x1="'+mx.toFixed(1)+'" x2="'+x(ende).toFixed(1)+'" y1="'+y+'" y2="'+y+'"/>'+balken(e.vorher,'vorher','Vergabe und Werkplanung')+balken(e.liefer,'liefer','Fertigung und Lieferung')+
        (e.davor?'<rect class="ba-davor" x="'+(x(e.davor.datum)-1).toFixed(1)+'" y="'+(y-7)+'" width="4" height="14" rx="1"><title>'+esc(name+', gebraucht schon ab '+de(e.davor.datum)+': '+e.davor.name)+'</title></rect>':'')+
        (e.einbau?'<rect class="ba-einbau" x="'+(x(e.einbau)-1).toFixed(1)+'" y="'+(y-8)+'" width="4" height="16" rx="1"><title>'+esc(name+', Einbau ab '+de(e.einbau))+'</title></rect>':'')+
        '<path class="ba-raute'+(e.erledigt?' ba-raute-leer':e.ueberfaellig?' ba-raute-spaet':'')+'" d="M'+mx.toFixed(1)+' '+(y-7)+'l7 7-7 7-7-7z"><title>'+esc(name+': '+(e.erledigt?'entschieden':'spätestens '+de(e.datum)))+'</title></path><text class="ba-mslabel" x="'+(mx-11).toFixed(1)+'" y="'+(y+4)+'" text-anchor="end">'+esc(de(e.datum).slice(0,6))+'</text>');
    });
    if(m.heute&&m.heute>=iso(anfang)&&tag(m.heute)<bisD){const hx=x(m.heute);t.push('<line class="ba-heute" x1="'+hx.toFixed(1)+'" x2="'+hx.toFixed(1)+'" y1="'+(kopf-4)+'" y2="'+hoehe+'"/>')}
    return '<svg class="ba-svg" viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Ihre Entscheidungen auf der Zeitachse, bis zum Einbau">'+t.join('')+'</svg>';
  }
  // Mittelabfluss als Säulen je Monat (eine Reihe, brutto), mit Beschriftung des größten Monats.
  function svgMittelabfluss(ma,{breite=1120,hoehe=170,links=70}={}){
    if(!ma?.monate?.length)return '';
    const werte=ma.monate.map(m=>Number(m.brutto)/100),max=Math.max(...werte,1);
    const stufe=10**Math.floor(Math.log10(max)),oben=Math.ceil(max/stufe)*stufe;
    const n=ma.monate.length,b=(breite-links-12)/n,innen=hoehe-34;
    const y=v=>12+innen-(v/oben)*innen;
    const t=[];
    for(let i=0;i<=4;i++){const v=oben*i/4;t.push('<line class="ba-gitter" x1="'+links+'" x2="'+(breite-12)+'" y1="'+y(v).toFixed(1)+'" y2="'+y(v).toFixed(1)+'"/>');
      t.push('<text class="ba-mtext" x="'+(links-6)+'" y="'+(y(v)+4).toFixed(1)+'" text-anchor="end">'+Math.round(v/1000).toLocaleString('de-DE')+' T€</text>')}
    ma.monate.forEach((m,i)=>{
      const v=werte[i],x0=links+i*b+2,w=Math.max(2,b-4);
      t.push('<rect class="ba-saeule" x="'+x0.toFixed(1)+'" y="'+y(v).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+Math.max(0,innen+12-y(v)).toFixed(1)+'" rx="2"><title>'+
        esc(MONATE[Number(m.monat.slice(5,7))-1]+' '+m.monat.slice(0,4)+': '+v.toLocaleString('de-DE',{maximumFractionDigits:0})+' € brutto')+'</title></rect>');
      if(n<=24||i%2===0)t.push('<text class="ba-mtext" x="'+(x0+w/2).toFixed(1)+'" y="'+(hoehe-6)+'" text-anchor="middle">'+MONATE[Number(m.monat.slice(5,7))-1]+(m.monat.slice(5,7)==='01'||i===0?' '+m.monat.slice(2,4):'')+'</text>');
    });
    return '<svg class="ba-svg" viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Mittelabfluss je Monat, brutto">'+t.join('')+'</svg>';
  }

  // ---------- Terminentwicklung (Meilenstein-Trendanalyse, MTA) ----------
  // Je Meilenstein eine Linie: waagrecht der Stand (gesicherte Basispläne, zuletzt heute), senkrecht sein Termin in diesem
  // Stand. Waagrecht hält der Termin, steigend verschiebt er sich nach hinten. Liegt der Termin nicht mehr nach dem Stand,
  // ist der Meilenstein erreicht: Die Linie endet auf der Diagonale. Vier Meilensteine, damit die Linien lesbar bleiben
  // (die Fertigstellung liegt immer eine Woche vor der Übergabe); Farben aus der geprüften Palette (dataviz, Kontrast
  // unter 3:1, deshalb Namen an den Linien und eine Tabelle).
  const MTA_IDS=['m101','m102','m201','m602'];
  const MTA_FARBEN=['#257de0','#f47230','#00b894','#f2a600'];
  const MTA_NAME={m101:'Baubeginn',m102:'Richtfest',m201:'Gebäude dicht',m602:'Übergabe'};
  const kt=(a,b)=>Math.round((tag(b)-tag(a))/864e5);
  function mta(plan,{heute=''}={}){
    const st=plan?.state||{},p=st.project||{},tasks=Array.isArray(st.tasks)?st.tasks:[];
    const jetzt=ISO.test(String(heute||''))?heute:iso(new Date());
    const staende=(Array.isArray(p.baselines)?p.baselines:[])
      .filter(b=>Array.isArray(b?.tasks)&&ISO.test(String(b.recordedAt||'').slice(0,10)))
      .map(b=>({datum:String(b.recordedAt).slice(0,10),label:String(b.label||b.id||'Basisplan'),tasks:new Map(b.tasks.map(t=>[t.id,t]))}))
      .sort((a,b)=>a.datum.localeCompare(b.datum));
    if(!staende.length)return null;
    staende.push({datum:jetzt,label:'heute',heute:true,tasks:new Map(tasks.map(t=>[t.id,t]))});
    const reihen=[];
    for(const id of MTA_IDS){
      const t=tasks.find(x=>x.id===id&&x.type==='milestone');if(!t)continue;
      const punkte=[];
      for(const s of staende){
        const x=s.tasks.get(id);if(!x||!ISO.test(String(x.start||'')))continue;
        const vorher=punkte.at(-1)?.stand||'';
        if(s.datum>=x.start){punkte.push({stand:x.start>vorher?x.start:vorher,termin:x.start,label:s.label,heute:!!s.heute,erreicht:true});break}
        punkte.push({stand:s.datum,termin:x.start,label:s.label,heute:!!s.heute});
      }
      // Die Farbe gehört zum Meilenstein, nicht zur Reihenfolge: fehlt einer, behalten die anderen ihre Farbe.
      if(punkte.length)reihen.push({id,name:MTA_NAME[id]||String(t.name||id).replace(/\s*\(.*\)$/,''),farbe:MTA_FARBEN[MTA_IDS.indexOf(id)],punkte,
        verschiebungKT:kt(punkte[0].termin,punkte.at(-1).termin),erreicht:!!punkte.at(-1).erreicht});
    }
    if(!reihen.length)return null;
    return {staende:staende.map(s=>({datum:s.datum,label:s.label,heute:!!s.heute,termine:Object.fromEntries(reihen.map(r=>[r.id,s.tasks.get(r.id)?.start||'']))})),reihen};
  }
  function svgMta(m,{breite=1120,hoehe=320,links=64,rechts=190,oben=16,unten=40}={}){
    if(!m?.reihen?.length)return '';
    // Beschriftet werden nur die Stände (Basispläne und heute); die Punkte auf der Diagonale liegen dazwischen.
    const staende=[...new Set(m.staende.map(s=>s.datum))].sort();
    const alle=[...staende,...m.reihen.flatMap(r=>r.punkte.map(p=>p.stand))].sort();
    let x0=+tag(alle[0]),x1=+tag(alle.at(-1));
    const mindestens=62*864e5;
    if(x1-x0<mindestens){const mitte=(x0+x1)/2;x0=mitte-mindestens/2;x1=mitte+mindestens/2}
    const randX=(x1-x0)*0.05;x0-=randX;x1+=randX;
    const termine=m.reihen.flatMap(r=>r.punkte.map(p=>p.termin)).sort();
    const y0d=tag(termine[0].slice(0,7)+'-01'),y1d=tag(termine.at(-1).slice(0,7)+'-01');y1d.setUTCMonth(y1d.getUTCMonth()+1);
    const y0=+y0d,y1=+y1d;
    const pw=breite-links-rechts,ph=hoehe-oben-unten;
    const X=d=>links+((+tag(d)-x0)/(x1-x0))*pw,Y=d=>oben+ph-((+tag(d)-y0)/(y1-y0))*ph;
    const f=n=>n.toFixed(1);
    const t=[];
    // Monate senkrecht: Gitter und Beschriftung (bei vielen Monaten jeder zweite oder dritte).
    const monate=monatsListe(iso(y0d),iso(new Date(y1-864e5)));
    const schritt=monate.length>24?3:monate.length>12?2:1;
    monate.forEach((k,i)=>{
      const y=Y(k+'-01');
      t.push('<line class="ba-gitter" x1="'+links+'" x2="'+(links+pw)+'" y1="'+f(y)+'" y2="'+f(y)+'"/>');
      if(i%schritt===0)t.push('<text class="ba-mtext" x="'+(links-8)+'" y="'+f(y-3)+'" text-anchor="end">'+MONATE[Number(k.slice(5,7))-1]+' '+k.slice(2,4)+'</text>');
    });
    t.push('<line class="ba-gitter" x1="'+links+'" x2="'+(links+pw)+'" y1="'+f(oben)+'" y2="'+f(oben)+'"/>');
    // Stände waagrecht: eine feine Linie je Stand, darunter das Datum (bei zu engen Ständen versetzt).
    let letzteX=-1e9,reihe=0;
    for(const d of staende){
      const x=X(d);reihe=x-letzteX<58?1-reihe:0;letzteX=x;
      t.push('<line class="ba-gitter" x1="'+f(x)+'" x2="'+f(x)+'" y1="'+f(oben)+'" y2="'+f(oben+ph)+'"/>');
      t.push('<text class="ba-mtext" x="'+f(x)+'" y="'+f(oben+ph+15+reihe*13)+'" text-anchor="middle">'+de(d).slice(0,6)+d.slice(2,4)+'</text>');
    }
    t.push('<line class="ba-achse" x1="'+links+'" x2="'+(links+pw)+'" y1="'+f(oben+ph)+'" y2="'+f(oben+ph)+'"/>');
    // Diagonale: Stand = Termin; erreichte Meilensteine enden hier.
    const d0=Math.max(x0,y0),d1=Math.min(x1,y1);
    if(d0<d1){const a=iso(new Date(d0)),b=iso(new Date(d1));
      t.push('<line class="ba-mslinie" x1="'+f(X(a))+'" y1="'+f(Y(a))+'" x2="'+f(X(b))+'" y2="'+f(Y(b))+'"/>');
      t.push('<text class="ba-mtext" x="'+f(X(b)-4)+'" y="'+f(Y(b)+15)+'" text-anchor="end">erreicht</text>')}
    // Linien, Punkte mit Ring, Namen am Ende (in Textfarbe; der Punkt davor trägt die Farbe).
    const marken=[];
    for(const r of m.reihen){
      const pts=r.punkte.map(p=>[X(p.stand),Y(p.termin)]);
      if(pts.length>1)t.push('<polyline fill="none" stroke="'+r.farbe+'" stroke-width="2" stroke-linejoin="round" points="'+pts.map(([a,b])=>f(a)+','+f(b)).join(' ')+'"/>');
      r.punkte.forEach((p,i)=>t.push('<circle cx="'+f(pts[i][0])+'" cy="'+f(pts[i][1])+'" r="4" fill="'+r.farbe+'" stroke="#fff" stroke-width="2"><title>'+
        esc(r.name+': '+de(p.termin)+(p.erreicht?' (erreicht)':'')+' · Stand '+(p.heute?'heute':de(p.stand)+', Basisplan «'+p.label+'»'))+'</title></circle>'));
      const [lx,ly]=pts.at(-1);
      marken.push({x:lx,y:ly,text:r.name+' · '+de(r.punkte.at(-1).termin).slice(0,6)+r.punkte.at(-1).termin.slice(2,4)});
    }
    marken.sort((a,b)=>a.y-b.y);
    for(let i=1;i<marken.length;i++)if(marken[i].y-marken[i-1].y<14)marken[i].y=marken[i-1].y+14;
    for(const mk of marken)t.push('<text class="ba-label" x="'+f(mk.x+10)+'" y="'+f(mk.y+4)+'">'+esc(mk.text)+'</text>');
    return '<svg class="ba-svg" viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="Terminentwicklung der Meilensteine über die gesicherten Basispläne">'+t.join('')+'</svg>';
  }
  return Object.freeze({modell,kette,mittelabfluss,svg,svgEntscheidungen,svgMittelabfluss,mta,svgMta,MTA_IDS,MTA_FARBEN,istBauzeit,de});
});
