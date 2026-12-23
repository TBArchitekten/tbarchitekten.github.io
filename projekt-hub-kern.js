/* TBA Office · Pages (früher Projekt-Hub) · Regeln ohne Oberfläche (08.12.2026, Claude). Für projekt-hub.js und die Tests. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.TBA_PROJEKT_HUB=api;
})(typeof self!=='undefined'?self:globalThis,function(){
'use strict';
const BEREICHE=[['plaene','Pläne','der aktuelle Planstand mit seinen PDF'],['dokumente','Dokumente','Präsentationen, Protokolle und weitere Unterlagen'],
  ['termine','Termine','die Meilensteine, die Sie unten auswählen'],['verlauf','Projektverlauf','was wann veröffentlicht wurde']];
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const gueltig=t=>{if(!ISO.test(String(t||'')))return false;const d=new Date(t+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===t};
function datumLang(iso){if(!gueltig(String(iso||'').slice(0,10)))return '';const [j,m,d]=String(iso).slice(0,10).split('-');return d+'.'+m+'.'+j}
function heute(jetzt=new Date()){return jetzt.getFullYear()+'-'+String(jetzt.getMonth()+1).padStart(2,'0')+'-'+String(jetzt.getDate()).padStart(2,'0')}
const standardBezeichnung=datum=>'Planstand '+datumLang(datum);

// Meilensteine aller laufenden Terminpläne des Projekts; die Kennung verbindet Plan und Vorgang, damit eine Auswahl
// auch nach einer Verschiebung im Terminplan dieselbe bleibt. Nach Datum, dann Name.
function meilensteine(instanzen){
  const out=[];
  for(const i of Array.isArray(instanzen)?instanzen:[]){
    if(!i||i.is_archived)continue;
    // Bauzeitenplan (08.12.2026): im Entwurf nichts für Pages; die Meilensteine heißen «Bauzeit · …».
    if(i.state?.project?.entwurf===true)continue;
    const phase=i.phase==='LPH8'||i.state?.project?.planArt==='bauzeitenplan'?'Bauzeit':String(i.phase||'').trim();
    for(const t of Array.isArray(i.state?.tasks)?i.state.tasks:[]){
      if(t?.type!=='milestone'||t.frist===false||!gueltig(t.start))continue;
      const name=String(t.name||'').replace(/\s+/g,' ').trim();if(!name)continue;
      out.push({id:String(i.id)+':'+String(t.id),titel:(phase?phase+' · ':'')+name,datum:t.start});
    }
  }
  return out.sort((a,b)=>a.datum.localeCompare(b.datum)||a.titel.localeCompare(b.titel,'de'));
}
// PDF aus dem Desktop des Projekts, das neueste zuerst.
function pdfs(dateien){
  return (Array.isArray(dateien)?dateien:[]).filter(f=>f&&(String(f.mime_type||'').toLowerCase()==='application/pdf'||/\.pdf$/i.test(String(f.name||''))))
    .sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||String(a.name).localeCompare(String(b.name),'de'));
}
function groesse(bytes){const n=Number(bytes)||0;return n>=1048576?(n/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.max(1,Math.round(n/1024))+' KB'}
// Der Text, den die Projektleitung der Bauherrschaft persönlich schickt (das Office verschickt keine E-Mails).
function zugangText({projekt,name,email,startpasswort,seite}){
  const anrede=name?'Guten Tag '+name+',':'Guten Tag,';
  return [anrede,'','hier ist Ihr Zugang zu Pages'+(projekt?', der Seite Ihres Projekts «'+projekt+'»':'')+':',seite,'','E-Mail: '+email,
    startpasswort?'Startpasswort: '+startpasswort:'Ihr Passwort: wie bisher',
    ...(startpasswort?['','Beim ersten Anmelden legen Sie ein eigenes Passwort fest.']:[]),'','Viele Grüße'].join('\n');
}
// Eine Zeile für die Liste «Ausgaben»: die Planliste liest Datum und Anlass von dort.
function ausgabeZeile({label,datum,titel,empfaenger='Bauherrschaft'}){
  const liste=(Array.isArray(titel)?titel:[]).map(t=>String(t||'').trim()).filter(Boolean);
  return {datum:gueltig(datum)?datum:'',anlass:'Pages: '+String(label||'Planstand').trim(),meilenstein:'',
    empfaenger:(String(empfaenger||'').trim()||'Bauherrschaft')+' (Pages)',formate:'PDF',inhalt:liste.join(' · ').slice(0,4000),versandweg:'Pages',
    nachweis:'Pages · '+String(label||'Planstand').trim()};
}
// Kosten aus der Kostenberechnung für Pages (Lücke 6, 21.12.2026): Summen je Kostengruppe der 1. Ebene aus einem
// festgehaltenen Stand, netto mit dem Rechenkern (R) und brutto mit der Umsatzsteuer der Kostenberechnung. Was noch offen ist,
// zählt nicht mit und wird gezählt.
const STUFE_DER_PHASE={LPH1:'kostenrahmen',LPH2:'kostenschaetzung',LPH3:'kostenberechnung',LPH4:'kostenberechnung',LPH5:'kostenberechnung',
  LPH6:'kostenanschlag',LPH7:'kostenanschlag',LPH8:'kostenfeststellung',LPH9:'kostenfeststellung'};
function stufeDerPhase(phase){return STUFE_DER_PHASE[String(phase||'').toUpperCase().replace(/\s+/g,'')]||'kostenberechnung'}
// Welche Kostenermittlung es ist, steht seit 23.12.2026 in ihr selbst (kosten-stand.js, STUFEN). Pages kennt die Stufen der DIN 276; eine
// Fortschreibung steht dort unter Kostenberechnung und heißt im Titel, wie sie heißt.
const STUFE_DES_STANDS={rahmen:'kostenrahmen',schaetzung:'kostenschaetzung',berechnung:'kostenberechnung',fortschreibung:'kostenberechnung',anschlag:'kostenanschlag',feststellung:'kostenfeststellung'};
function stufeDesStands(state,phase){return STUFE_DES_STANDS[state?.stufe]||stufeDerPhase(phase)}
function kostenSummen(state,R){
  const b=R.berechne(state);
  const ust=Number(String(state?.ustProzent??'19').replace(',','.'));
  const faktor=Number.isFinite(ust)&&ust>=0?1+ust/100:1.19;
  const zahl=c=>Number(c)/100,brutto=c=>Math.round(Number(c)*faktor)/100;
  const summen=(Array.isArray(state?.katalog)?state.katalog:[]).filter(k=>/^[1-8]00$/.test(String(k?.kg)))
    .map(k=>({k,n:b.knoten.get(String(k.kg))})).filter(x=>x.n&&x.n.bekanntCent!==0n)
    .map(({k,n})=>({kg:String(k.kg),titel:String(k.titel||'').slice(0,200),netto:zahl(n.bekanntCent),brutto:brutto(n.bekanntCent)}));
  return {summen,gesamtNetto:zahl(b.gesamt.bekanntCent),gesamtBrutto:brutto(b.gesamt.bekanntCent),offen:Number(b.gesamt.offenePositionen)||0,
    ohneAnsatz:Number(b.gesamt.ohneAnsatz)||0,vollstaendig:b.gesamt.vollstaendig===true};
}
const ROLLE={bauherr:'Bauherrschaft',fachplaner:'Fachplanung',buero:'Büro'};
function zugangStand(z){
  if(z.entfernt_am)return 'entfernt am '+datumLang(z.entfernt_am);
  if(z.gruppe)return 'Zugang für eine Gruppe (gemeinsames Passwort)';
  if(z.passwort_offen)return z.angemeldet_am?'noch kein eigenes Passwort':'noch nicht angemeldet';
  return z.angemeldet_am?'zuletzt angemeldet am '+datumLang(z.angemeldet_am):'eigenes Passwort gesetzt';
}
return Object.freeze({BEREICHE,ROLLE,gueltig,datumLang,heute,standardBezeichnung,meilensteine,pdfs,groesse,zugangText,ausgabeZeile,zugangStand,
  STUFE_DER_PHASE,stufeDerPhase,STUFE_DES_STANDS,stufeDesStands,kostenSummen});
});
