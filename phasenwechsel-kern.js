/* TBA Office · Ablauf «Phasenwechsel» (29.11.2026, Claude; Schritte von Gari freigegeben: Freigabe und Beauftragung,
   offene Punkte, Kosten festhalten, Honorar im Controlling, Terminplan der nächsten Phase, Aufgaben der nächsten Phase,
   «Phasenabschluss» im Projektwissen).
   Der Ablauf merkt sich nichts selbst: jeder Schritt liest seinen Stand aus dem Werkzeug, in dem er erledigt wird. Freigabe
   und Beauftragung sind zwei Entscheidungen der Entscheidungsliste (daten.phasenwechsel), die Übergabe der offenen Punkte
   und der Abschluss sind Beiträge im Projektwissen, die Kosten ein Stand der Kostenberechnung, der Terminplan einer der
   nächsten Phase, Honorar und Aufgaben eine Aufgabe im Planner, wenn das Werkzeug nicht allen offensteht. So sieht das
   ganze Projektteam denselben Stand, auf jedem Gerät. Rein und ohne DOM, im Browser und in Node prüfbar. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TBA_PHASENWECHSEL=api;
})(typeof self!=='undefined'?self:this,function(){
'use strict';

const s=v=>v===null||v===undefined?'':String(v);
const ISO=/^(\d{4})-(\d{2})-(\d{2})/;
const datumLang=iso=>{const m=ISO.exec(s(iso));return m?m[3]+'.'+m[2]+'.'+m[1]:''};
const kurzText=(t,n=90)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};

// Leistungsphasen nach HOAI § 34 Abs. 3 (Gebäude und Innenräume).
const PHASEN=[['LPH1','Grundlagenermittlung'],['LPH2','Vorplanung'],['LPH3','Entwurfsplanung'],['LPH4','Genehmigungsplanung'],
  ['LPH5','Ausführungsplanung'],['LPH6','Vorbereitung der Vergabe'],['LPH7','Mitwirkung bei der Vergabe'],['LPH8','Objektüberwachung'],
  ['LPH9','Objektbetreuung']];
const gueltig=c=>PHASEN.some(p=>p[0]===c);
const kurz=c=>gueltig(c)?'LPH '+c.slice(3):s(c);
const phaseName=c=>{const p=PHASEN.find(x=>x[0]===c);return p?kurz(c)+' '+p[1]:s(c)};
const naechste=c=>{const i=PHASEN.findIndex(p=>p[0]===c);return i>=0&&i<PHASEN.length-1?PHASEN[i+1][0]:''};
// Bibliothek der Aufgaben: Vorsatz der Codes je Phase (L3.PSV.1 …). Bibliotheken gibt es für die LPH 3, die LPH 5
// (20.12.2026), die LPH 6 und 7 (eine gemeinsame, 19.12.2026; ihr Muster-Planner heißt in Work «LPH6») und die LPH 1 und 2
// (ein Paket, 22.12.2026; «LPH2»).
const codeVorsatz=c=>gueltig(c)?'L'+c.slice(3)+'.':'';
const MIT_BIBLIOTHEK=['LPH1','LPH2','LPH3','LPH5','LPH6','LPH7'];
const musterVon=c=>MIT_BIBLIOTHEK.includes(c)?(c==='LPH7'?'LPH6':c==='LPH1'?'LPH2':c):'';
const bibliothekText=c=>['LPH6','LPH7'].includes(c)?'Die Aufgabenbibliothek der LPH 6 und 7 gibt Karten und Prüfpunkte je Schritt der Vergabe vor.':
  ['LPH1','LPH2'].includes(c)?'Die Aufgabenbibliothek der LPH 1 und 2 gibt Karten, Prüfpunkte und Abgaben vor.':
  'Die Aufgabenbibliothek der '+kurz(c)+' gibt Karten, Prüfpunkte und Abgaben vor.';
// Die Phase, in der das Projekt steht: die des zuletzt geänderten Terminplans.
// Ein Entwurf (Vergabeterminplan vor der Freigabe) zeigt nicht, in welcher Phase das Projekt steht.
function aktuellePhase(plaene){
  const l=(plaene||[]).filter(p=>!p?.is_archived&&!p?.entwurf&&gueltig(s(p?.phase))).sort((a,b)=>s(b.updated_at).localeCompare(s(a.updated_at)));
  return l[0]?.phase||'';
}
const herkunft=(von,nach)=>'Phasenwechsel '+kurz(von)+' → '+kurz(nach);

const SCHRITTE=[['freigabe','Freigabe und Beauftragung'],['offene','Offene Punkte'],['kosten','Kosten festhalten'],['honorar','Honorar im Controlling'],
  ['terminplan','Terminplan der nächsten Phase'],['aufgaben','Aufgaben der nächsten Phase'],['abschluss','«Phasenabschluss» im Projektwissen']];

// Die beiden Entscheidungen des Auftraggebers, mit denen der Wechsel beginnt (Zeilen der Entscheidungsliste).
function entscheidungen(von,nach){
  const h=herkunft(von,nach),pv=phaseName(von),pn=phaseName(nach);
  return [
    {herkunft:h,phasenwechsel:{von,nach,art:'freigabe'},thema:'Freigabe der '+pv,
      frage:'Gibt der Auftraggeber die Ergebnisse der '+pv+' frei?',
      anlass:'Abschluss der '+kurz(von)+': Freigabe der Ergebnisse durch den Auftraggeber in Textform, gegebenenfalls mit Auflagen.',
      optionen:[{id:'A',text:'Freigabe ohne Auflagen'},{id:'B',text:'Freigabe mit Auflagen'},{id:'C',text:'Keine Freigabe; Änderungen'}],
      festliegt:'Die Ergebnisse der '+kurz(von)+' sind Grundlage der '+kurz(nach)+'.',status:'vorbereitet',empfehlung:'',begruendung:'',bis:'',annahme:'',fundstelle:''},
    {herkunft:h,phasenwechsel:{von,nach,art:'beauftragung'},thema:'Beauftragung der '+pn,
      frage:'Beauftragt der Auftraggeber die '+pn+'?',
      anlass:'Vor Beginn der '+kurz(nach)+': Abruf bzw. Beauftragung der Leistungsphase, mit Umfang und Besonderen Leistungen.',
      optionen:[{id:'A',text:'Beauftragung der '+kurz(nach)},{id:'B',text:'Beauftragung später'},{id:'C',text:'Keine Beauftragung'}],
      festliegt:'Ohne Beauftragung beginnt die '+kurz(nach)+' nicht.',status:'vorbereitet',empfehlung:'',begruendung:'',bis:'',annahme:'',fundstelle:''}];
}
const istVon=(d,von,art)=>d?.phasenwechsel?.von===von&&(!art||d.phasenwechsel.art===art);
// Laufende Phasenwechsel eines Projekts (aus der Entscheidungsliste), der jüngste zuerst.
function laufende(entscheidungsliste){
  const m=new Map();
  for(const z of entscheidungsliste||[]){const p=z?.daten?.phasenwechsel;if(p&&gueltig(p.von)&&gueltig(p.nach)){const k=p.von+'>'+p.nach;m.set(k,Math.max(m.get(k)||0,Number(z.nr)||0))}}
  return [...m.entries()].sort((a,b)=>b[1]-a[1]).map(([k])=>{const [von,nach]=k.split('>');return {von,nach}});
}
const titelOffene=von=>'Offene Punkte zum Abschluss der '+kurz(von);
const titelAbschluss=von=>'Phasenabschluss '+kurz(von);
const labelKosten=(von,heute)=>'Phasenabschluss '+kurz(von)+' · '+datumLang(heute);
const entschieden=d=>s(d?.status)==='entschieden';
const OFFEN_KLAERUNG=d=>!['gelöst','entfällt'].includes(s(d?.status));
const OFFEN_ENTSCHEIDUNG=d=>!['entschieden','entfällt'].includes(s(d?.status))&&!d?.phasenwechsel;
const OFFEN_FRAGE=d=>['offen','Termin vereinbart',''].includes(s(d?.status));
const aufgabeVon=(aufgaben,von,schritt)=>(aufgaben||[]).filter(a=>a?.metadata?.phasenwechsel?.von===von&&a.metadata.phasenwechsel.schritt===schritt);

// Was offen ist, für die Übergabe in die nächste Phase.
function offenePunkte(ctx){
  const kl=(ctx.klaerungen||[]).filter(z=>OFFEN_KLAERUNG(z.daten));
  const en=(ctx.entscheidungsliste||[]).filter(z=>OFFEN_ENTSCHEIDUNG(z.daten));
  const fr=(ctx.fragen||[]).filter(z=>OFFEN_FRAGE(z.daten));
  return {klaerungen:kl,entscheidungen:en,fragen:fr,gesamt:kl.length+en.length+fr.length,
    ohneZustaendigkeit:kl.filter(z=>!s(z.daten.verantwortlich).trim()||!s(z.daten.frist).trim()).length};
}
const plural=(n,e,m)=>n+' '+(n===1?e:m);

// Stand jedes Schritts aus den Daten des Projekts. ctx: {von,nach,heute,entscheidungsliste,klaerungen,fragen,
// kosten:[{id,phase,summe}],versionen:[{instance_id,label,created_at}],pakete:[{bezeichnung,status}]|null,
// terminplaene:[{phase,is_archived,entwurf}],aufgaben:[{title,completed_at,metadata}],beitraege:[{titel,created_at}]}
function schritte(ctx){
  const {von,nach}=ctx,el=ctx.entscheidungsliste||[],aufg=ctx.aufgaben||[],beitr=ctx.beitraege||[];
  const out=[];
  const fr=el.find(z=>istVon(z.daten,von,'freigabe')),be=el.find(z=>istVon(z.daten,von,'beauftragung'));
  {
    const fertig=fr&&be&&entschieden(fr.daten)&&entschieden(be.daten)&&s(fr.daten.bestaetigt_am).trim();
    const t=z=>!z?'noch nicht in der Entscheidungsliste':entschieden(z.daten)?'entschieden am '+datumLang(z.daten.entschieden_am)+(s(z.daten.entscheidung).trim()?' («'+kurzText(z.daten.entscheidung,60)+'»)':'')+
      (s(z.daten.bestaetigt_am).trim()?', in Textform bestätigt am '+datumLang(z.daten.bestaetigt_am):', Bestätigung in Textform fehlt'):s(z.daten.status)||'vorbereitet';
    out.push({key:'freigabe',status:fertig?'erledigt':fr||be?'teilweise':'offen',zeilen:[fr,be].filter(Boolean),
      text:'Freigabe der '+kurz(von)+': '+t(fr)+'. Beauftragung der '+kurz(nach)+': '+t(be)+'.'});
  }
  {
    const o=offenePunkte(ctx),b=beitr.find(x=>s(x.titel)===titelOffene(von));
    out.push({key:'offene',status:b||!o.gesamt?'erledigt':'offen',offene:o,
      text:!o.gesamt?'Keine offenen Klärungen, Entscheidungen oder Fragen.':
        [[o.klaerungen.length,'Klärung','Klärungen'],[o.entscheidungen.length,'Entscheidung','Entscheidungen'],[o.fragen.length,'Frage','Fragen']].filter(([n])=>n).map(x=>plural(...x)).join(', ')+' offen'+
        (o.ohneZustaendigkeit?'; '+plural(o.ohneZustaendigkeit,'Klärung','Klärungen')+' ohne Verantwortlichen oder Frist':'')+'.'+(b?' Übergeben im Projektwissen am '+datumLang(b.created_at)+'.':'')});
  }
  {
    const k=ctx.kosten||[],v=ctx.versionen||[];
    const st=v.filter(x=>s(x.label).startsWith('Phasenabschluss '+kurz(von))).sort((a,b)=>s(b.created_at).localeCompare(s(a.created_at)))[0];
    out.push({key:'kosten',status:st?'erledigt':'offen',kosten:k,stand:st||null,
      text:st?'Stand «'+st.label+'» festgehalten.':!k.length?'Im Office gibt es für dieses Projekt noch keine Kostenberechnung.':
        plural(k.length,'Kostenberechnung','Kostenberechnungen')+' im Office'+(k.some(x=>x.summe)?' ('+k.filter(x=>x.summe).map(x=>(x.phase?kurz(x.phase)+': ':'')+x.summe).join(', ')+')':'')+'; noch kein Stand zum Phasenabschluss.'});
  }
  {
    const a=aufgabeVon(aufg,von,'honorar'),fertig=a.some(x=>x.completed_at),p=ctx.pakete;
    out.push({key:'honorar',status:fertig?'erledigt':a.length?'teilweise':'offen',aufgaben:a,pakete:p,
      text:(Array.isArray(p)?p.length?'Im Controlling: '+p.map(x=>s(x.bezeichnung)+' ('+s(x.status)+')').join(', ')+'. ':'Im Controlling ist für dieses Projekt kein Paket sichtbar. ':'')+
        (fertig?'Erledigt (Aufgabe im Planner).':a.length?'Als Aufgabe im Planner, noch offen.':'Leistungsstand der '+kurz(von)+' abschließen, das Paket der '+kurz(nach)+' anlegen.')});
  }
  {
    // Der Vergabeterminplan (Phase LPH6) gilt für LPH 6 und 7; als Entwurf (20.12.2026) ist er angelegt, aber noch freizugeben.
    const t=(ctx.terminplaene||[]).filter(p=>!p.is_archived&&(p.phase===nach||(nach==='LPH7'&&p.phase==='LPH6')));
    const frei=t.filter(p=>!p.entwurf),vergabe=(frei[0]||t[0])?.phase==='LPH6';
    out.push({key:'terminplan',status:frei.length?'erledigt':'offen',
      text:frei.length?(vergabe?'Der Vergabeterminplan (LPH 6 und 7) ist angelegt.':'Terminplan der '+kurz(nach)+' ist angelegt.')
        :t.length?'Der Vergabeterminplan ist ein Entwurf: im Terminplan prüfen und freigeben.':'Noch kein Terminplan der '+kurz(nach)+'.'});
  }
  {
    const vor=codeVorsatz(nach),mit=aufg.filter(a=>s(a?.metadata?.office_planner?.task_code).startsWith(vor));
    const a=aufgabeVon(aufg,von,'aufgaben'),fertig=mit.length>0||a.some(x=>x.completed_at);
    out.push({key:'aufgaben',status:fertig?'erledigt':a.length?'teilweise':'offen',bibliothek:MIT_BIBLIOTHEK.includes(nach),
      text:mit.length?plural(mit.length,'Aufgabe','Aufgaben')+' der '+kurz(nach)+' im Planner ('+plural(mit.filter(x=>!x.completed_at).length,'offen','offen')+').':
        a.some(x=>x.completed_at)?'Erledigt (Aufgabe im Planner).':a.length?'Als Aufgabe im Planner, noch offen.':
        MIT_BIBLIOTHEK.includes(nach)?bibliothekText(nach):'Für die '+kurz(nach)+' gibt es noch keine Aufgabenbibliothek; die Abgaben des Terminplans geben die Buckets vor.'});
  }
  {
    const b=beitr.find(x=>s(x.titel)===titelAbschluss(von));
    out.push({key:'abschluss',status:b?'erledigt':'offen',text:b?'Im Projektwissen geteilt am '+datumLang(b.created_at)+'.':'Freigabe, Kosten, offene Punkte und nächste Phase als Beitrag für das Projektteam.'});
  }
  return out.map((x,i)=>({nr:i+1,titel:SCHRITTE[i][1],...x}));
}
const erledigt=l=>l.filter(x=>x.status==='erledigt').length;

// Beitrag «Offene Punkte zum Abschluss der LPH n».
function offeneText(ctx,nummer=(art,z)=>s(z.nr)){
  const o=offenePunkte(ctx);
  const zeile=(art,z,teile)=>'- '+nummer(art,z)+' · '+teile.map(x=>s(x).trim()).filter(Boolean).join(' · ');
  return [titelOffene(ctx.von)+' (Übergabe in die '+kurz(ctx.nach)+', '+datumLang(ctx.heute)+').',
    o.klaerungen.length?'Klärungen:\n'+o.klaerungen.map(z=>zeile('klaerungsliste',z,[z.daten.sachverhalt||z.daten.ort,z.daten.verantwortlich,z.daten.frist?'bis '+datumLang(z.daten.frist):'',z.daten.status])).join('\n'):'',
    o.entscheidungen.length?'Entscheidungen des Auftraggebers:\n'+o.entscheidungen.map(z=>zeile('entscheidungsliste',z,[z.daten.thema||z.daten.frage,z.daten.bis?'bis '+datumLang(z.daten.bis):'',z.daten.status])).join('\n'):'',
    o.fragen.length?'Fragen an die Fachplanung:\n'+o.fragen.map(z=>zeile('fragenliste',z,[z.daten.frage,z.daten.disziplin,z.daten.status])).join('\n'):'',
    !o.gesamt?'Keine offenen Punkte.':''].filter(Boolean).join('\n\n');
}
// Beitrag «Phasenabschluss LPH n».
function abschlussText(ctx){
  const l=schritte(ctx),f=x=>l.find(y=>y.key===x);
  return [titelAbschluss(ctx.von)+' ('+phaseName(ctx.von)+'), festgehalten am '+datumLang(ctx.heute)+'. Nächste Phase: '+phaseName(ctx.nach)+'.',
    'Freigabe und Beauftragung: '+f('freigabe').text,'Kosten: '+f('kosten').text,'Offene Punkte: '+f('offene').text,
    'Honorar: '+f('honorar').text,'Terminplan: '+f('terminplan').text,'Aufgaben: '+f('aufgaben').text].join('\n\n');
}
// Aufgabe im Planner für einen Schritt, der in einem anderen Werkzeug erledigt wird.
function aufgabe(schritt,{von,nach,projektId}){
  const h=herkunft(von,nach);
  const t=schritt==='honorar'?{title:'Honorar: '+kurz(von)+' im Controlling abschließen, '+kurz(nach)+' anlegen',
      notes:h+'. Im Controlling den Leistungsstand der '+kurz(von)+' festhalten und das Paket abschließen; das Paket der '+kurz(nach)+' mit Honorar anlegen (Grundlage: Kostenberechnung, anrechenbare Kosten).'}
    :{title:'Aufgaben der '+kurz(nach)+' im Planner anlegen',
      notes:h+'. Buckets nach den Abgaben des Terminplans der '+kurz(nach)+', Aufgaben mit Verantwortlichen und Fälligkeit.'};
  return {...t,project_id:projektId,work_status:'not_started',metadata:{source:'phasenwechsel',phasenwechsel:{von,nach,schritt}}};
}

return Object.freeze({PHASEN,SCHRITTE,MIT_BIBLIOTHEK,musterVon,gueltig,kurz,phaseName,naechste,codeVorsatz,aktuellePhase,herkunft,entscheidungen,laufende,
  titelOffene,titelAbschluss,labelKosten,offenePunkte,schritte,erledigt,offeneText,abschlussText,aufgabe});
});
