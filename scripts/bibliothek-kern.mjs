// TBA Office · Aufgabenbibliotheken: der gemeinsame Kern (22.12.2026, Claude), herausgelöst aus dem Skript der LPH 5. Prüft
// eine Bibliothek und baut die Daten des Muster-Planners. Die Inhalte stehen je Phase in ihrem Skript:
// scripts/lph5-bibliothek/bibliothek.mjs und scripts/lph2/bibliothek.mjs.

// Vorgänge des Muster-Terminplans: PSP aus Gruppe und Reihenfolge, Meilensteinnummer aus dem Namen.
export function vorgaenge(vorlage){
  const st=vorlage.state,wbs=new Map(st.groups.map(g=>[g.id,g.wbs])),n={},V=new Map();
  for(const t of st.tasks){n[t.group]=(n[t.group]||0)+1;
    V.set(t.id,{id:t.id,psp:wbs.get(t.group)+'.'+String(n[t.group]).padStart(2,'0'),name:t.name,typ:t.type,owner:t.owner,
      start:t.start,end:t.end,optional:!!t.optional,ms:(/^(M\d+A?) · /.exec(t.name)||[])[1]||null})}
  return {V,ORDER:st.tasks.map(t=>t.id)};
}
// Worauf eine Karte beruht, für Menschen: In den Skripten steht es mit Kürzeln (H HOAI, R Recht, E Norm, V Vertrag, I Arbeitsweise des Büros); auf der
// Karte und in der Anleitung ausgeschrieben, und was nur das Büro selbst angeht, entfällt.
export function grundlage(text){
  const teile=String(text||'').split(/(?:^|\s)(?=[HREVI]: )/).map(x=>x.trim()).filter(Boolean),aus=[];
  for(const x of teile){
    const m=/^([HREVI]): ([\s\S]*)$/.exec(x);if(!m){aus.push(x);continue}
    if(m[1]==='I')continue;
    const vor=m[1]==='R'?'Recht: ':m[1]==='V'?'Vertrag: ':m[1]==='E'&&!/^HOAI/.test(m[2])?'Norm: ':'';
    aus.push(vor?vor+m[2]:m[2][0].toUpperCase()+m[2].slice(1));
  }
  return aus.join(' ')||'Arbeitsweise des Büros.';
}
const buero=owner=>/\b(ARC|Projektleitung)\b/.test(owner);
const datumDe=iso=>iso.slice(8,10)+'.'+iso.slice(5,7)+'.';

// Abgeleitete Felder: Bezug zum Terminplan, PSP, Beginn und Ende im Muster.
function ableiten(karten,V,ORDER){
  return karten.map(t=>{
    const bezug=[...new Set([...t.vorgang,...t.wartet,...(t.anker?[t.anker[0]]:[])])].sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b));
    const fehlt=bezug.filter(x=>!V.has(x));
    let beginn=null,ende=null;
    if(!fehlt.length){
      if(t.anker){const v=V.get(t.anker[0]);ende=t.anker[1]==='start'?v.start:v.end;beginn=t.vorgang.length?t.vorgang.map(x=>V.get(x).start).sort()[0]:null}
      else if(t.vorgang.length){ende=t.vorgang.map(x=>V.get(x).end).sort().at(-1);beginn=t.vorgang.map(x=>V.get(x).start).sort()[0]}
    }
    return {...t,bezug,fehlt,beginn,ende,psp:bezug.filter(x=>V.has(x)).map(x=>V.get(x).psp)};
  });
}

// cfg: ERGEBNISSE, PARAMETER, BAUSTEINE, STEP, SRC, ABGABEN, KARTEN, GRUNDLEISTUNGEN, KARTEN_CODE, VERWEIS, EIGENE (Codes dieser
// Bibliothek), codeVon(Abgabe), TEXTE (codes, hoai, verweise), kopf({vorlage,lph3}).
export function kern(cfg){
  const {ERGEBNISSE,PARAMETER,BAUSTEINE,STEP,SRC,ABGABEN,KARTEN,GRUNDLEISTUNGEN,KARTEN_CODE,VERWEIS,EIGENE,codeVon,TEXTE,kopf}=cfg;
  // Prüfungen der Bibliothek; bibliothek() wirft, wenn eine scheitert.
  function pruefen(karten,{V,ORDER},{lph3Codes=null}={}){
    const P=[],ok=(check,fehler,detail,hinweis=false)=>P.push({check,result:fehler.length?(hinweis?'Hinweis':'FEHLER'):'OK',detail:fehler.length?fehler.join('; '):detail});
    const T=ableiten(karten,V,ORDER),TB=new Map(T.map(t=>[t.id,t]));
    const formfalsch=T.filter(t=>!KARTEN_CODE.test(t.id)).map(t=>t.id),doppelt=T.map(t=>t.id).filter((c,i,a)=>a.indexOf(c)!==i);
    ok(TEXTE.codes,[...formfalsch,...doppelt],T.length+' Codes');
    ok('Jede Karte nennt nur Vorgänge des Muster-Terminplans',T.flatMap(t=>t.fehlt.map(x=>t.id+' → '+x)),'alle bekannt');
    const ergdef=new Set(ERGEBNISSE.flatMap(([c,,st])=>Object.keys(st).map(s=>c+'.'+s)));
    const abgst=new Set(T.filter(t=>t.schritt!=='E').map(t=>t.id.slice(3)));
    const prod=new Map(),dup=[];
    for(const t of T)for(const e of t.erzeugt){if(prod.has(e))dup.push(e+' in '+prod.get(e)+' und '+t.id);prod.set(e,t.id)}
    ok('Jeder erzeugte Ergebnisstand ist im Ergebnisregister definiert',[...prod.keys()].filter(e=>!ergdef.has(e)&&!abgst.has(e)),
      [...prod.keys()].filter(e=>ergdef.has(e)).length+' Ergebnisstände, '+abgst.size+' Abgabe-Zustände');
    ok('Jeder Ergebnisstand wird von genau einer Aufgabe erzeugt',[...dup,...[...ergdef].filter(e=>!prod.has(e)).map(e=>e+' ohne Aufgabe')],'kein Stand doppelt, keiner ohne Aufgabe');
    ok('Jede Voraussetzung verweist auf einen erzeugten Ergebnisstand',T.flatMap(t=>t.braucht.filter(b=>!prod.has(b)).map(b=>t.id+' → '+b)),
      T.reduce((n,t)=>n+t.braucht.length,0)+' Verweise aufgelöst');
    const farbe=new Map(),zyklen=[];
    const tiefe=(u,pfad)=>{farbe.set(u,1);for(const b of TB.get(u).braucht){const w=prod.get(b);if(!w||w===u)continue;
      if(farbe.get(w)===1)zyklen.push([...pfad,u,w].join(' → '));else if(!farbe.has(w))tiefe(w,[...pfad,u])}farbe.set(u,2)};
    for(const t of T)if(!farbe.has(t.id))tiefe(t.id,[]);
    ok('Abhängigkeiten ohne Zirkelbezug',zyklen,'Graph ist zyklenfrei');
    const spaet=T.flatMap(t=>t.braucht.filter(b=>prod.has(b)&&TB.get(prod.get(b)).ende&&t.ende&&TB.get(prod.get(b)).ende>t.ende)
      .map(b=>t.id+' ('+datumDe(t.ende)+') braucht '+b+' ('+datumDe(TB.get(prod.get(b)).ende)+')'));
    ok('Zeitliche Konsistenz: kein Ergebnis wird früher gebraucht, als es laut Muster-Terminplan fertig ist',spaet,'alle Voraussetzungen liegen terminlich vor dem Verbraucher');
    const warten=T.flatMap(t=>t.wartet.filter(w=>V.has(w)&&t.ende&&V.get(w).end>t.ende).map(w=>t.id+' wartet auf '+w));
    ok('Wartezeiten enden vor der Fälligkeit der wartenden Aufgabe',warten,'alle externen Vorgänge enden rechtzeitig');
    const genutzt=new Set(T.flatMap(t=>t.bezug));
    ok('Alle '+ORDER.length+' Vorgänge des Muster-Terminplans sind einer Aufgabe zugeordnet (ausgeführt, Wartezeit oder Anker)',
      ORDER.filter(x=>!genutzt.has(x)).map(x=>x+' '+V.get(x).psp),ORDER.length+' Vorgänge zugeordnet');
    ok('Vorgänge Dritter sind nie als Büroarbeit verknüpft (nur Wartezeit oder Anker)',
      T.flatMap(t=>t.vorgang.filter(x=>V.has(x)&&!buero(V.get(x).owner)).map(x=>t.id+' führt '+x+' ('+V.get(x).owner+') aus')),
      'Fachplaner, Auftraggeber und Projektteam nur als Wartezeit oder Anker');
    const anat=[];
    for(const a of ABGABEN){
      const ts=T.filter(t=>t.abg===a.id),aus=ts.filter(t=>t.schritt==='AUS'),abs=ts.filter(t=>t.schritt==='ABS'),prf=ts.filter(t=>t.schritt==='PRF');
      if(aus.length!==1)anat.push(a.id+': '+aus.length+' Ausgabe-Karten');
      else if(!aus[0].bezug.includes(a.ausgabe))anat.push(a.id+': Ausgabe-Vorgang nicht in '+aus[0].id);
      if(abs.length>1||(abs.length===1)!==!!a.abschluss)anat.push(a.id+': Abschluss-Karte passt nicht zum Abschluss-Vorgang');
      else if(abs.length&&!abs[0].bezug.includes(a.abschluss))anat.push(a.id+': Abschluss-Vorgang nicht in '+abs[0].id);
      if((prf.length===1)!==!!a.pruefung||prf.length>1)anat.push(a.id+': Prüf-Karte passt nicht zur internen Prüfung');
      else if(prf.length&&!prf[0].vorgang.includes(a.pruefung))anat.push(a.id+': Prüf-Vorgang nicht in '+prf[0].id);
      for(const e of [...a.liefer,...a.abschlussErg])if(TB.get(prod.get(e))?.abg!==a.id)anat.push(a.id+': '+e+' wird nicht im eigenen Bucket erzeugt');
    }
    ok('Jede Abgabe hat genau eine Ausgabe-Karte; Prüf- und Abschluss-Karten genau dort, wo der Terminplan sie vorsieht; der Lieferumfang entsteht im eigenen Bucket',
      anat,ABGABEN.length+' Abgaben');
    const hoai=new Map(GRUNDLEISTUNGEN.map(g=>[g,0]));for(const t of T)for(const h of t.hoai)hoai.set(h,(hoai.get(h)||0)+1);
    ok(TEXTE.hoai,
      [...GRUNDLEISTUNGEN.filter(g=>!hoai.get(g)).map(g=>g+') fehlt'),...[...hoai.keys()].filter(g=>!GRUNDLEISTUNGEN.includes(g)).map(g=>g+') gibt es nicht')],
      GRUNDLEISTUNGEN.map(g=>g+') '+hoai.get(g)).join(', '));
    const n=T.map(t=>t.checks.length);
    ok('Checklisten: Länge nach Bedarf, höchstens 10 Punkte',T.filter(t=>t.checks.length>10||t.checks.length<3).map(t=>t.id+' ('+t.checks.length+')'),
      n.reduce((a,b)=>a+b,0)+' Prüfpunkte, je Karte '+Math.min(...n)+' bis '+Math.max(...n));
    const texte=T.flatMap(t=>t.checks.filter(([,b])=>!b).map(([c])=>c));
    ok('Kein Prüfpunkt doppelt (Bausteine ausgenommen)',texte.filter((c,i,a)=>a.indexOf(c)!==i),'');
    ok('Bausteine bekannt',T.flatMap(t=>t.checks.filter(([,b])=>b&&!BAUSTEINE[b]).map(([,b])=>t.id+': '+b)),Object.keys(BAUSTEINE).join(', '));
    const codes=new Set(T.map(t=>t.id)),fremd=[];
    for(const t of T)for(const c of JSON.stringify([t.title,t.result,t.basis,t.fertig,t.checks]).match(VERWEIS)||[]){
      const ohne=c.replace(/-\d{2}$/,'');
      if(EIGENE.test(c)&&!codes.has(ohne)&&!ABGABEN.some(a=>codeVon(a.id)===ohne))fremd.push(t.id+' → '+c);
      if(c.startsWith('L3.')&&lph3Codes&&!lph3Codes.has(ohne))fremd.push(t.id+' → '+c);
    }
    ok(TEXTE.verweise,fremd,'alle Verweise gefunden');
    ok('Aufgaben ohne eigenen Vorgang im Muster-Terminplan (Lücke – Vorschlag: Vorgang ergänzen)',T.filter(t=>t.luecke).map(t=>t.id),'keine',true);
    const liefer=new Set(ABGABEN.flatMap(a=>[...a.liefer,...a.abschlussErg])),gebraucht=new Set(T.flatMap(t=>t.braucht));
    ok('Ergebnisstände, die weder Lieferumfang noch Voraussetzung sind (reine Arbeitsstände oder Abschlüsse)',
      [...prod.keys()].filter(e=>ergdef.has(e)&&!liefer.has(e)&&!gebraucht.has(e)).sort(),'keine',true);
    return {P,T,prod};
  }

  // Die Bibliothek im Format des Muster-Planners (wie app/data/muster-planner-lph3-v0.3.json).
  function bibliothek({vorlage,lph3=null}){
    const VO=vorgaenge(vorlage);
    // Codes der LPH 3: Abgaben, Karten und Ergebnisstände (etwa L3.QUA.2, erzeugt von einer Abschluss-Karte).
    const lph3Codes=lph3?new Set([...lph3.buckets.map(b=>'L3.'+b.id),...lph3.buckets.flatMap(b=>b.tasks.map(t=>t.id)),
      ...lph3.results.flatMap(r=>['L3.'+r.code,...Object.keys(r.states||{}).map(s=>'L3.'+r.code+'.'+s)])]):null;
    const {P,T,prod}=pruefen(KARTEN,VO,{lph3Codes});
    const {V}=VO,label=x=>{const v=V.get(x);return v.ms?v.psp+' ('+v.ms+')':v.psp};
    const ref=(x,role)=>{const v=V.get(x),d={taskId:x,psp:v.psp,role,name:v.name,type:v.typ};
      if(v.typ==='milestone')d.date=v.end;else{d.dateStart=v.start;d.dateEnd=v.end}return d};
    const nr=(t,i)=>t.id+'-'+String(i+1).padStart(2,'0');
    const buckets=ABGABEN.map(a=>{
      const rollen=[[a.ausgabe,'Ausgabe'],...(a.pruefung?[[a.pruefung,'Interne Prüfung']]:[]),
        ...a.weitere.map(x=>[x,V.get(x).typ==='milestone'?'Weiterer Meilenstein':'Weiterer Vorgang']),...(a.abschluss?[[a.abschluss,'Abschluss']]:[])];
      const gate='PSP '+[...rollen].sort((x,y)=>VO.ORDER.indexOf(x[0])-VO.ORDER.indexOf(y[0])).map(([x])=>label(x)).join(' / ');
      const tasks=T.filter(t=>t.abg===a.id).map(t=>({id:t.id,title:t.title,result:t.result,checks:t.checks.map(([c])=>c),
        checkCodes:t.checks.map((_,i)=>nr(t,i)),checkBlocks:t.checks.map(([,b])=>b),psp:t.psp,scope:t.scope,owner:t.owner,review:t.review,
        participants:t.bet,basis:grundlage(t.basis),effortHours:null,sourceType:SRC[t.schritt],step:STEP[t.schritt],labels:t.schritt==='AUS'?['Abgabe']:[],
        produces:t.erzeugt,requires:t.braucht,hoai:t.hoai,condition:t.bed,doneWhen:t.fertig,
        schedule:{executes:t.vorgang,waitsFor:t.wartet,anchor:t.anker?{taskId:t.anker[0],edge:t.anker[1]}:null,
          templateStart:t.beginn,templateEnd:t.ende,noOwnActivity:t.luecke}}));
      return {id:a.id,code:codeVon(a.id),title:a.title,gate,kind:'Abgabe',recipient:a.empfaenger,summary:a.summary,plannerDescription:a.summary,
        scheduleReferences:rollen.map(([x,r])=>ref(x,r)),deliverables:a.liefer,closingResults:a.abschlussErg,tasks};
    });
    return {...kopf({vorlage,lph3}),
      steps:STEP,blocks:BAUSTEINE,
      results:ERGEBNISSE.map(([code,name,st,hook])=>({code,name,states:Object.fromEntries(Object.entries(st).map(([s,b])=>[String(s),b])),toolHook:hook,
        producedBy:Object.fromEntries(Object.keys(st).map(s=>[String(s),prod.get(code+'.'+s)||null]))})),
      parameters:PARAMETER.map(([code,name,values,effect])=>({code,name,values,effect})),
      retired:{pruefpunkte:{}},validation:P,buckets};
  }
  return {pruefen,bibliothek};
}
