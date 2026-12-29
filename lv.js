/* TBA Office · Leistungsverzeichnis (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones para el LPH6
   y LPH7. Como Tools … solo Muster Tools»). v0.1:
   - Muster-LVs der Muster-Villa (app/data/lv-muster-v0.1.json, aus scripts/lv-muster/muster.mjs): Titel, Positionen mit
     Langtext, bepreist; Kostenkontrolle gegen die Vorgaben; Prüfung des LV.
   - Export als GAEB DA XML 3.3: X83 (Angebotsaufforderung, ohne Preise) und X81 (Leistungsbeschreibung); Druck mit oder
     ohne Preise.
   - Jede GAEB-DA-XML-Datei (X81 bis X86) öffnen und lesen, auch Angebote (X84): Bieter, Einheitspreise, Gesamtbeträge
     und die rechnerische Prüfung (Gesamtbetrag gegen Menge × Einheitspreis).
   - Preisspiegel je Position (v0.2, 19.12.2026): Angebote (X84) zum geöffneten LV laden, mehrere auf einmal, oder die
     Muster-Angebote (app/data/lv-muster-angebote aus scripts/lv-muster/angebote.mjs); Einheitspreise oder Gesamtbeträge
     nebeneinander, Prüfhinweise je Position und Bieter, Rang, Excel und Druck. Rechnen: preisspiegel-kern.js.
   - Vergabe abschließen (v0.3, 19.12.2026): Angaben der Vergabe (beim Muster aus dem Muster-Vergabeterminplan), Bürovorlagen
     als Word (Aufforderung zur Angebotsabgabe, Bietergespräch je Bieter, Vergabevorschlag, Vergabevermerk,
     Auftragsschreiben, Absagen), Kostenstand je KG, Auftrags-LV als GAEB X86 und die Auftragspreise als Excel
     (vergabe-dokumente.js). Auf der Startseite die Vergabeübersicht der Muster-Villa.
   - Vergaben im Projekt (v0.4, 19.12.2026, Gari: «haz todos los pendientes que faltan del LPH6-7»): je Vergabeeinheit
     LV, Angebote und Angaben der Vergabe gespeichert (office_vergaben, vergabe-stand.js), angelegt leer, aus einem
     Muster-LV oder aus einer GAEB-Datei; das LV bearbeiten (Positionen, Titel, Vorbemerkungen, Kostenvorgaben), Stände
     festhalten und zurückholen; Termine aus dem Vergabeterminplan (LPH 6) des Projekts. Aus der Vergabe in den
     Kostenvergleich des Projekts (je Titel eine Teilleistung, geprüfte Beträge netto) und der Vorschlag als vorbereitete
     Entscheidung in die Entscheidungsliste (vergabe-bruecken.js). LVs der Fachplanung (Herkunft) und die Schnittstellen der
     LVs eines Projekts (lv-schnittstellen.js, HOAI LPH 6 c).
   - Wertung (v0.7, 20.12.2026, Gari: «investiga … y decide si así están correctos»): «Auftrag an» nach dem Rang der
     Wertung (geprüfte Summe abzüglich eines Nachlasses in Prozent laut GAEB-Datei, vergabe-dokumente.js wertung), in der
     Karte «Auftrag und Kostenstand» Nachlass und Summe danach.
   Rechnen und GAEB: lv-kern.js. Muster und geöffnete Dateien werden nicht gespeichert, Vergaben im Projekt schon. */
(()=>{
'use strict';
const L=window.TBA_LV,P=window.TBA_PREISSPIEGEL,D=window.TBA_VERGABE_DOKUMENTE,X=window.TBA_PROJEKTDOKUMENTE_EXPORT,OFFICE=window.TBA_OFFICE_CONFIG;
const V=window.TBA_VERGABE_STAND,VG=window.TBA_VERGABE,B=window.TBA_VERGABE_BRUECKEN,K=window.TBA_KOSTENVERGLEICH,S=window.TBA_LV_SCHNITTSTELLEN;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const root=document.getElementById('lv'),datei=document.getElementById('lvDatei'),angeboteFeld=document.getElementById('lvAngebote'),dialog=document.getElementById('lvDialog');
const PARAMS=new URLSearchParams(location.search),ID=PARAMS.get('id'),NEU=PARAMS.get('neu');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MUSTER_URL='./app/data/lv-muster-v0.1.json?v=3',ANGEBOTE_ORDNER='./app/data/lv-muster-angebote/',ANGEBOTE_V='?v=1';
const heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const deDatum=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
const zahlDe=(t,stellen)=>{const v=L.dezimal(t);if(v===null||v===undefined)return '';
  return new Intl.NumberFormat('de-DE',{minimumFractionDigits:stellen===3?0:2,maximumFractionDigits:stellen}).format(Number(v))};
const euro=c=>c===null||c===undefined?'–':L.euro(c);
// In Eingabefeldern ohne Tausenderpunkte. Gelesen wird deutsch wie in der Kostenberechnung (R.eingabe): «1.234» sind 1234, «12.5» bleibt 12,5.
const zahlEin=(t,stellen)=>{const v=L.dezimal(t);if(v===null||v===undefined)return '';
  const [g,n='']=v.split('.');return g+(stellen===2?','+(n+'00').slice(0,Math.max(2,n.length)):n?','+n:'')};

let muster=null,musterAngebote=null,aktuell=null,ohnePreise=false,ansicht='lv',psSicht='ep',meldung=null;
// Vergaben im Projekt: Person, Mitgliedschaft, Liste, Rechte und Speichern (wie der Kostenvergleich).
let nutzer=null,mitglied=null,listeDaten=null,kannBearbeiten=false,bearbeiten=false,staende=null,imModell=false;
let serverRevision=0,speichernTimer=null,laeuft=false,ausstehend=false,konflikt=false,speicherText='';
const imProjekt=()=>aktuell?.quelle==='projekt';
const offen=new Set();
/* Menge und Preis dürfen als Rechnung dastehen (kosten-rechnen.js); mehrere Zeilen sind die Mengenermittlung der Position. Sie bleibt im Office: Die
   Bieter bekommen die Menge. Eine Rechnung gilt erst, wenn sie fertig dasteht; bis dahin gilt, was vorher galt (29.12.2026). */
const R=window.TBA_KOSTEN_RECHNEN,W=window.TBA_RECHENWEG,wegOffen=new Set(),vorher=new WeakMap(),STELLE={menge:3,ep:2};
let entwurf=null;const entwurfFuer=key=>entwurf?.key===key?entwurf:null;

async function start(){
  if(!L||!P||!D||!V||!B){root.innerHTML='<div class="kb-wrap"><p class="meta">Das Modul des LV fehlt.</p></div>';return}
  try{
    const s=sb?(await sb.auth.getSession()).data?.session:null;
    if(!s){root.innerHTML='<div class="kb-wrap"><p class="meta">Bitte zuerst im <a href="./">Office anmelden</a>.</p></div>';return}
    nutzer=s.user;
    const r=await fetch(MUSTER_URL,{cache:'no-store'});
    if(!r.ok)throw Error('Die Muster-LVs konnten nicht geladen werden.');
    muster=await r.json();
    if(!Array.isArray(muster?.lvs))throw Error('Die Muster-LVs sind fehlerhaft.');
  }catch(e){root.innerHTML='<div class="kb-wrap"><p class="meta">'+esc(e.message||'Fehler beim Laden.')+'</p></div>';return}
  const q=PARAMS,ve=q.get('muster');
  const lv=ve&&muster.lvs.find(x=>x.ve===ve);
  try{
    if(ID){await ladeMitglied();await ladeVergabe(ID);return}
    // Aus Work («Neue Vergabe» im Reiter, seit 20.12.2026): nur der Dialog, ohne die Liste aller Projekte dahinter (wie
    // beim Kostenvergleich).
    if(!lv&&NEU&&IM_REITER){await ladeMitglied();await ladeListe();history.replaceState(null,'',location.pathname);
      root.innerHTML='<div class="kb-wrap"><p class="meta">Neue Vergabe …</p></div>';dialogNeu({projekt:NEU});return}
    if(!lv){await ladeMitglied();await liste();if(NEU){history.replaceState(null,'',location.pathname);dialogNeu({projekt:NEU})}return}
  }catch(e){console.error('LV',e);root.innerHTML='<div class="kb-wrap">'+zurueck()+'<div class="kb-banner warn">'+esc(e?.message||'Nicht erreichbar.')+'</div></div>';return}
  try{await ladeMitglied();await ladeListe()}catch(e){console.warn('Vergaben',e);listeDaten=null}
  zeigeMuster(lv);
  // lv.html?muster=05&preisspiegel öffnet den Preisspiegel, …&vergabe die Vergabe; «=muster» lädt dazu die Muster-Angebote.
  const ziel=q.has('vergabe')?'vergabe':q.has('preisspiegel')?'preisspiegel':'';
  if(ziel){ansicht=ziel;zeichne();if(q.get(ziel)==='muster')await ladeMusterAngebote()}
}
// Ansicht wechseln; beim Muster und im Projekt steht die Ansicht in der Adresse.
function zeige(neu){
  ansicht=neu;meldung=null;
  if(aktuell?.quelle==='muster')history.replaceState(null,'','./lv.html?muster='+encodeURIComponent(aktuell.lv.ve)+(neu==='lv'?'':'&'+neu));
  if(imProjekt())history.replaceState(null,'','./lv.html?id='+encodeURIComponent(aktuell.doc.id)+(neu==='lv'?'':'&'+neu));
  zeichne();
}
const zurueck=()=>IM_REITER?'':'<a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a>';
// Anleitung Vergabe LPH 6 und 7, je Ansicht beim passenden Teil.
const hilfe=teil=>'<a class="kb-hilfe" href="./vergabe-hilfe.html#'+teil+'" target="_blank" rel="noopener noreferrer" title="Anleitung" aria-label="Anleitung">?</a>';
const meldungHtml=()=>meldung?'<p class="ps-meldung'+(meldung.att?' att':'')+'" role="status">'+esc(meldung.text)+'</p>':'';

// ---------- Übersicht ----------
async function liste(){
  aktuell=null;ansicht='lv';meldung=meldung?.bleibt?meldung:null;bearbeiten=false;
  try{await ladeListe()}catch(e){console.error('Vergaben',e);listeDaten={vergaben:[],projekte:[],anlegbar:[],fehler:true}}
  const karten=muster.lvs.map(lv=>{
    const r=L.rechne(lv),n=[...L.allePositionen(lv)].length;
    return '<article class="card"><span class="nr">Muster · VE '+esc(lv.ve)+'</span><h2>'+esc(lv.titel)+'</h2>'+
      '<p class="meta">'+n+' Positionen · bepreist '+esc(euro(r.nettoCent))+' netto</p>'+
      '<div class="acts"><a class="btn btn-primary" href="./lv.html?muster='+encodeURIComponent(lv.ve)+'" data-muster="'+esc(lv.ve)+'">Öffnen</a></div></article>';
  }).join('');
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">Office · Vergabe LPH 6 und 7</p><h1>Leistungsverzeichnisse</h1>'+
    '<p class="kb-intro">Muster-LVs der Muster-Villa mit Langtexten und Richtpreisen, Kostenkontrolle, Export als GAEB-Datei und Druck. '+
    'Jede GAEB-Datei lässt sich öffnen, auch Angebote der Bieter (X84); zu jedem LV der Preisspiegel je Position und die Vergabe mit den Bürovorlagen.</p></div>'+
    '<div class="kb-actions">'+(listeDaten?.anlegbar?.length?'<button type="button" class="btn btn-primary" data-act="neu">Vergabe anlegen</button>':'')+
    '<button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button>'+
    '<a class="btn btn-quiet" href="./vergabe-hilfe.html" target="_blank" rel="noopener noreferrer">Anleitung</a></div></header>'+meldungHtml()+projektListe()+
    '<h2 class="lib">Muster-LVs · v'+esc(muster.version)+'</h2><div class="liste">'+karten+'</div>'+
    '<p class="meta" style="margin-top:14px">'+esc(muster.hinweis||'')+'</p>'+uebersicht()+'</div>';
}
// Vergabeübersicht der Muster-Villa: alle Vergabeeinheiten mit den Terminen des Muster-Vergabeterminplans; wo ein Muster-LV
// besteht, Kostenvorgabe und bepreistes LV.
function uebersicht(){
  const plan=muster.vergabeplan||[];if(!plan.length)return '';
  const summe=v=>Object.values(v||{}).reduce((s,x)=>s+(L.skaliert(L.dezimal(x),2)||0n),0n);
  const zeilen=plan.map(e=>{
    const lv=muster.lvs.find(x=>x.ve===e.ve),r=lv?L.rechne(lv):null;
    return '<tr><td>'+esc(e.ve)+'</td><td>'+(lv?'<a href="./lv.html?muster='+encodeURIComponent(e.ve)+'">'+esc(e.titel)+'</a>':esc(e.titel))+'</td>'+
      '<td>'+esc(deDatum(e.versand))+'</td><td>'+esc(deDatum(e.angebotsabgabe))+'</td><td>'+esc(deDatum(e.vorschlag))+'</td><td>'+esc(deDatum(e.auftrag))+'</td>'+
      '<td class="z">'+esc(lv?L.euro(summe(lv.kostenvorgaben)):'–')+'</td><td class="z">'+esc(r?L.euro(r.nettoCent):'–')+'</td>'+
      '<td>'+(lv?'<a href="./lv.html?muster='+encodeURIComponent(e.ve)+'&amp;preisspiegel=muster">Preisspiegel</a> · <a href="./lv.html?muster='+encodeURIComponent(e.ve)+'&amp;vergabe=muster">Vergabe</a>':'<span class="meta">kein Muster-LV</span>')+'</td></tr>';
  }).join('');
  return '<h2 class="lib" style="margin-top:28px">Vergabeübersicht · Muster-Villa</h2><section class="card ps-karte"><div class="ps-scroll"><table class="lv-mini ps-mini vg-uebersicht"><thead><tr>'+
    '<th>VE</th><th>Leistung</th><th>Versand</th><th>Angebote bis</th><th>Vorschlag</th><th>Auftrag</th><th class="z">Kostenvorgabe</th><th class="z">Bepreistes LV</th><th>Muster</th></tr></thead><tbody>'+
    zeilen+'</tbody></table></div><p class="meta" style="margin-top:8px">Termine aus dem Muster-Vergabeterminplan (Terminplan, LPH 6); '+plan.length+' Vergabeeinheiten.</p></section>';
}

// ---------- Vergaben im Projekt ----------
async function ladeMitglied(){
  if(mitglied!==null||!sb||!nutzer)return;
  const {data,error}=await sb.from('office_members').select('role,display_name,is_active').eq('user_id',nutzer.id).eq('is_active',true).maybeSingle();
  mitglied=error||!data?false:data;
}
async function ladeListe(){
  if(!mitglied){listeDaten={vergaben:[],projekte:[],anlegbar:[]};return}
  const [vg,pr,pm]=await Promise.all([
    sb.from('office_vergaben').select('id,project_id,titel,ve,updated_at').eq('is_archived',false).order('updated_at',{ascending:false}).limit(300),
    sb.from('office_projects').select('id,number,name,status,projektleiter_id').order('number').limit(250),
    sb.from('office_project_members').select('project_id').eq('user_id',nutzer.id).limit(500)]);
  const err=vg.error||pr.error||pm.error;if(err)throw err;
  const team=new Set((pm.data||[]).map(x=>x.project_id)),alle=pr.data||[];
  listeDaten={vergaben:vg.data||[],projekte:alle,
    anlegbar:alle.filter(p=>p.status==='aktiv'&&(mitglied.role==='admin'||p.projektleiter_id===nutzer.id||team.has(p.id)))};
}
function projektListe(){
  const d=listeDaten;if(!d||!mitglied)return '';
  if(d.fehler)return '<p class="meta att">Die Vergaben der Projekte sind gerade nicht erreichbar.</p>';
  const proj=new Map(d.projekte.map(p=>[p.id,p])),gruppen=new Map();
  for(const v of d.vergaben){if(!gruppen.has(v.project_id))gruppen.set(v.project_id,[]);gruppen.get(v.project_id).push(v)}
  const teile=[...gruppen.entries()].sort((a,b)=>String(proj.get(a[0])?.number||'').localeCompare(String(proj.get(b[0])?.number||''),'de')).map(([pid,liste])=>{
    const p=proj.get(pid);
    return '<div class="lv-projekt-kopf"><h2 class="lib">'+esc([p?.number,p?.name].filter(Boolean).join(' · ')||'Projekt')+'</h2>'+
      (S?'<button type="button" class="btn" data-schnittstellen="'+esc(pid)+'">Schnittstellen prüfen</button>':'')+'</div>'+schnittstellenKarte(pid)+'<div class="liste">'+
      liste.sort((a,b)=>String(a.ve).localeCompare(String(b.ve),'de',{numeric:true})).map(v=>'<article class="card"><span class="nr">Vergabe'+(v.ve?' · VE '+esc(v.ve):'')+'</span><h2>'+esc(v.titel)+'</h2>'+
        '<p class="meta">Zuletzt geändert: '+esc(deDatum(String(v.updated_at||'').slice(0,10)))+'</p>'+
        '<div class="acts"><a class="btn btn-primary" href="./lv.html?id='+encodeURIComponent(v.id)+'">Öffnen</a></div></article>').join('')+'</div>';
  }).join('');
  return teile?'<p class="kicker" style="margin:6px 0 0">Vergaben der Projekte</p>'+teile:(d.anlegbar.length?'<p class="meta">Noch keine Vergabe in einem Projekt. «Vergabe anlegen» übernimmt ein Muster-LV, eine GAEB-Datei oder beginnt leer.</p>':'');
}
// Schnittstellen der LVs eines Projekts (HOAI LPH 6 c): doppelte oder gemeinsame Positionen zwischen den LVs des Büros und
// der Fachplanung, Vergabeeinheiten des Vergabeterminplans ohne LV. Nur lesen; das Ergebnis hält das Büro in der
// Schnittstellenliste fest.
let schnittstellen=null;
async function schnittstellenLaden(pid){
  schnittstellen={pid,laden:true};zeichneListeNeu();
  try{
    const [vg,tp]=await Promise.all([
      sb.from('office_vergaben').select('id,titel,ve,state').eq('project_id',pid).eq('is_archived',false).limit(100),
      sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',pid).eq('phase','LPH6').eq('is_archived',false).order('updated_at',{ascending:false}).limit(1)]);
    if(vg.error)throw vg.error;
    const vergaben=(vg.data||[]).map(r=>({id:r.id,titel:r.titel,ve:r.ve,lv:V.normalisiere(r.state).lv}));
    const plan=!tp.error&&tp.data?.[0]&&VG?VG.uebersicht(tp.data[0].state):null;
    schnittstellen={pid,ergebnis:S.pruefe(vergaben,{plan}),mitPlan:!!plan};
  }catch(e){console.error('Schnittstellen',e);schnittstellen={pid,fehler:e?.message||'Nicht erreichbar.'}}
  zeichneListeNeu();
}
function schnittstellenKarte(pid){
  const x=schnittstellen;if(!x||x.pid!==pid)return '';
  if(x.laden)return '<section class="card ps-karte lv-schnitt"><p class="meta">Schnittstellen werden geprüft …</p></section>';
  if(x.fehler)return '<section class="card ps-karte lv-schnitt"><p class="meta att">Die Schnittstellen ließen sich nicht prüfen: '+esc(x.fehler)+'</p></section>';
  const e=x.ergebnis,seite=t=>'VE '+esc(t.ve||'–')+' '+esc(t.oz)+' «'+esc(t.text)+'»'+(t.einheit?' ('+esc(t.einheit)+')':'')+' · '+esc(t.herkunft);
  const paar=t=>'<li>'+seite(t.a)+' ↔ '+seite(t.b)+'</li>';
  const fp=e.lvs.filter(l=>l.herkunft!=='Büro').length;
  const teile=['<h2>Schnittstellen der LVs</h2><p class="meta">'+e.lvs.length+(e.lvs.length===1?' LV':' LVs')+(fp?' (davon '+fp+' der Fachplanung)':'')+' · '+
    e.doppelt.length+' möglicherweise doppelt · '+e.schnittstellen.length+(e.schnittstellen.length===1?' gemeinsames Bauteil':' gemeinsame Bauteile')+
    (x.mitPlan?' · '+e.ohneLv.length+(e.ohneLv.length===1?' Vergabeeinheit':' Vergabeeinheiten')+' ohne LV':'')+'</p>'];
  if(e.doppelt.length)teile.push('<h3 class="lv-unterkopf">Möglicherweise doppelt ausgeschrieben</h3><ul class="lv-liste">'+e.doppelt.map(paar).join('')+'</ul>');
  if(e.schnittstellen.length)teile.push('<h3 class="lv-unterkopf">Gemeinsame Bauteile: wer liefert was?</h3><ul class="lv-liste">'+e.schnittstellen.map(paar).join('')+'</ul>');
  if(e.weitere)teile.push('<p class="meta">und '+e.weitere+' weitere Treffer.</p>');
  if(x.mitPlan&&e.ohneLv.length)teile.push('<h3 class="lv-unterkopf">Vergabeeinheiten des Vergabeterminplans ohne LV, nach Versand</h3><p class="lv-ohne-lv">'+
    e.ohneLv.map(v=>'VE '+esc(v.ve)+' '+esc(v.titel)+(v.versand?' (Versand '+esc(deDatum(v.versand))+')':'')).join(' · ')+'</p>');
  if(x.mitPlan&&e.ohnePlan.length)teile.push('<p class="meta att">Nicht im Vergabeterminplan: '+e.ohnePlan.map(v=>esc((v.ve?'VE '+v.ve+' ':'')+v.titel)).join(', ')+'.</p>');
  if(!x.mitPlan)teile.push('<p class="meta">Das Projekt hat keinen Vergabeterminplan (Terminplan, LPH 6); ohne ihn fehlt der Abgleich der Vergabeeinheiten.</p>');
  if(!e.doppelt.length&&!e.schnittstellen.length)teile.push('<p class="meta">Keine gleichen oder ähnlichen Positionen zwischen den LVs (allgemeine wie Baustelleneinrichtung oder Stundenlohn zählen nicht).</p>');
  teile.push('<p class="meta" style="margin-top:8px">Hinweise, keine Wertung: gleiche Wörter im Kurztext, nicht der Inhalt. Was zu klären ist, in die '+
    '<a href="./projektdokumente.html?projekt='+encodeURIComponent(pid)+'&amp;liste=schnittstellen">Schnittstellenliste</a> des Projekts.</p>');
  return '<section class="card ps-karte lv-schnitt">'+teile.join('')+'</section>';
}
// Anlegen: Projekt, Vergabeeinheit, Titel und Grundlage des LV (leer, Muster-LV, GAEB-Datei).
function dialogNeu({projekt='',grundlage=''}={}){
  const d=listeDaten;
  if(!d?.anlegbar?.length){if(IM_REITER)abgebrochen();meldung={text:'Anlegen kann die Projektleitung oder das Projektteam eines laufenden Projekts.',att:true};zeichneListeNeu();return}
  const mus=(muster?.lvs||[]).map(lv=>'<option value="muster:'+esc(lv.ve)+'"'+(grundlage==='muster:'+lv.ve?' selected':'')+'>Muster-LV · VE '+esc(lv.ve)+' '+esc(lv.titel)+'</option>').join('');
  const vorlage=grundlage.startsWith('muster:')?(muster.lvs.find(x=>'muster:'+x.ve===grundlage)||null):null;
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Vergabe anlegen</h2>'+
    '<label class="feld">Projekt<select name="projekt" required>'+d.anlegbar.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===projekt?' selected':'')+'>'+esc(p.number+' · '+p.name)+'</option>').join('')+'</select></label>'+
    '<label class="feld">Vergabeeinheit (Nummer)<input name="ve" maxlength="20" placeholder="z. B. 05" value="'+esc(vorlage?.ve||'')+'"></label>'+
    '<label class="feld">Titel<input name="titel" required maxlength="160" placeholder="z. B. Fenster und Außentüren" value="'+esc(vorlage?.titel||'')+'"></label>'+
    '<label class="feld">Leistungsverzeichnis<select name="grundlage"><option value="leer">leer beginnen</option>'+mus+
      '<option value="datei"'+(grundlage==='datei'?' selected':'')+'>aus einer GAEB-Datei (X81, X83, X86)</option></select></label>'+
    '<label class="feld" data-feld-datei hidden>GAEB-Datei<input type="file" name="datei" accept=".x81,.x82,.x83,.x86,.X81,.X82,.X83,.X86,.xml"></label>'+
    '<label class="feld">Aufgestellt von<select name="herkunft"><option value="buero">Büro</option><option value="fachplanung">Fachplanung</option></select></label>'+
    '<div data-feld-fp hidden><label class="feld">Disziplin der Fachplanung<input name="disziplin" maxlength="60" placeholder="z. B. HLS, Elektro, Tragwerk"></label>'+
    '<label class="feld">Büro der Fachplanung (optional)<input name="fpbuero" maxlength="120"></label></div>'+
    '<p class="meta">Je Vergabeeinheit eine Vergabe. Das LV lässt sich danach bearbeiten; Angebote kommen im Preisspiegel dazu.</p>'+
    '<p class="meta att" id="lvNeuFehler" hidden></p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary">Anlegen</button></div></form>';
  const f=dialog.querySelector('form'),fehler=f.querySelector('#lvNeuFehler'),dateiFeld=f.querySelector('[data-feld-datei]');
  const fpFeld=f.querySelector('[data-feld-fp]');
  const zeigeDatei=()=>{dateiFeld.hidden=f.elements.grundlage.value!=='datei';fpFeld.hidden=f.elements.herkunft.value!=='fachplanung'};zeigeDatei();
  f.elements.herkunft.onchange=zeigeDatei;
  // Im Reiter von Work: wer den Dialog ohne Anlegen schließt (Abbrechen oder Escape), bringt Work zurück zum Reiter.
  let angelegt=false;
  if(IM_REITER)dialog.addEventListener('close',()=>{if(!angelegt)abgebrochen()},{once:true});
  f.elements.grundlage.onchange=()=>{zeigeDatei();const m=muster.lvs.find(x=>'muster:'+x.ve===f.elements.grundlage.value);
    if(m){if(!f.elements.ve.value)f.elements.ve.value=m.ve;if(!f.elements.titel.value)f.elements.titel.value=m.titel}};
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
  f.onsubmit=async ev=>{
    ev.preventDefault();fehler.hidden=true;
    const pid=f.elements.projekt.value,titel=f.elements.titel.value.trim(),ve=f.elements.ve.value.trim(),g=f.elements.grundlage.value;
    if(!titel)return;
    const knopf=f.querySelector('[type="submit"]');knopf.disabled=true;
    try{
      const p=d.anlegbar.find(x=>x.id===pid);
      let lv;
      if(g.startsWith('muster:')){
        const m=muster.lvs.find(x=>'muster:'+x.ve===g);if(!m)throw Error('Muster-LV nicht gefunden.');
        lv=JSON.parse(JSON.stringify(m));
      }else if(g==='datei'){
        const file=f.elements.datei.files?.[0];if(!file)throw Error('Bitte eine GAEB-Datei wählen.');
        if(file.size>40*1024*1024)throw Error('Die Datei ist größer als 40 MB.');
        const gl=L.gaebLesen(dekodiere(new Uint8Array(await file.arrayBuffer())));
        if(gl.phase==='X84')throw Error('Das ist ein Angebot (X84). Ein LV kommt als X81, X83 oder X86; Angebote kommen im Preisspiegel dazu.');
        lv=gl.lv;
      }else lv=L.leer({titel,ve});
      lv.titel=titel;lv.ve=ve;lv.projekt={name:p?.name||'',nummer:p?.number||''};
      if(f.elements.herkunft.value==='fachplanung'){
        const disziplin=f.elements.disziplin.value.trim();if(!disziplin)throw Error('Bitte die Disziplin der Fachplanung angeben.');
        lv.herkunft={art:'fachplanung',disziplin,buero:f.elements.fpbuero.value.trim()};
      }else delete lv.herkunft;
      if(!lv.stand)lv.stand=heute();
      const state=V.leer({lv});
      const {data,error}=await sb.from('office_vergaben').insert({project_id:pid,titel,ve,owner_id:nutzer.id,state}).select('id').single();
      if(error||!data?.id)throw Error('Nicht angelegt'+(error?.message?': '+error.message:'.'));
      // Der Abschnitt «Vergabe» in Work (seit 20.12.2026), damit das Team die Vergaben dort findet (gibt es ihn schon, ist
      // nichts zu tun).
      try{await sb.from('office_project_abschnitte').insert({project_id:pid,abschnitt:'vergabe',created_by:nutzer.id})}catch{}
      angelegt=true;dialog.close();
      location.replace('./lv.html?id='+encodeURIComponent(data.id));
    }catch(e){fehler.hidden=false;fehler.textContent=e.message||'Nicht angelegt.';knopf.disabled=false}
  };
  dialog.showModal();setTimeout(()=>f.elements.titel.focus(),0);
}
// Anlegen abgebrochen (aus Work): der Reiter zeigt wieder die Vergaben des Projekts.
function abgebrochen(){try{window.parent.postMessage({tbaOfficeTool:'abgebrochen'},location.origin)}catch{}}
function zeichneListeNeu(){if(!aktuell)void liste();else zeichne()}
async function ladeVergabe(id){
  if(!mitglied)throw Error('Kein Zugriff auf die Vergaben des Office.');
  const {data:row,error}=await sb.from('office_vergaben').select('id,project_id,titel,ve,owner_id,state,server_revision,updated_at,is_archived').eq('id',id).maybeSingle();
  if(error)throw error;
  if(!row)throw Error('Vergabe nicht gefunden.');
  const [p,t,modell]=await Promise.all([
    sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',row.project_id).maybeSingle(),
    sb.from('office_project_members').select('user_id').eq('project_id',row.project_id).eq('user_id',nutzer.id).maybeSingle(),
    window.TBA_MODELL_VERWEIS?.hat(sb,row.project_id)]);imModell=!!modell;
  const st=V.normalisiere(row.state);
  aktuell={quelle:'projekt',doc:row,projekt:p.data||null,lv:st.lv,vergabe:st.vergabe,info:null,
    angebote:st.angebote.map(a=>({datei:a.datei,gaeb:V.angebotZumLesen(a),warnungen:a.warnungen}))};
  serverRevision=Number(row.server_revision);konflikt=false;ausstehend=false;
  kannBearbeiten=!row.is_archived&&(mitglied.role==='admin'||row.owner_id===nutzer.id||p.data?.projektleiter_id===nutzer.id||!!t.data);
  speicherText=kannBearbeiten?'gespeichert · Revision '+serverRevision:'nur lesen';
  // Ein neues, leeres LV beginnt gleich mit dem Bearbeiten.
  bearbeiten=kannBearbeiten&&![...L.allePositionen(aktuell.lv)].length;
  offen.clear();staende=null;termineAusPlan=null;terminplanVe=null;projektInfo=null;
  const ziel=PARAMS.has('vergabe')?'vergabe':PARAMS.has('preisspiegel')?'preisspiegel':'lv';
  ansicht=ziel;zeichne();
}
// Speichern wie im Kostenvergleich: nach einer kurzen Pause, auf die bekannte Revision; bei einem Konflikt nichts
// überschreiben, sondern neu laden lassen.
function vorschlagName(){
  const j=(aktuell.angebote||[]).findIndex(a=>a.datei===aktuell.vergabe?.vorschlagDatei);
  return j>=0?(aktuell.angebote[j].gaeb?.bieter?.name||aktuell.angebote[j].datei):'';
}
function geaendert(){
  if(!imProjekt()||!kannBearbeiten||konflikt)return;
  ausstehend=true;speicherText='Änderungen werden gespeichert …';zeigeSpeicherstatus();
  clearTimeout(speichernTimer);speichernTimer=setTimeout(()=>{void speichern()},700);
}
async function speichern(){
  if(laeuft||!ausstehend||konflikt||!imProjekt())return;
  laeuft=true;ausstehend=false;
  try{
    const state=V.ausAnsicht({lv:aktuell.lv,angebote:aktuell.angebote,vergabe:aktuell.vergabe,vorschlagName:vorschlagName()});
    const titel=String(aktuell.lv.titel||aktuell.doc.titel).trim().slice(0,160)||aktuell.doc.titel;
    const {data,error}=await sb.from('office_vergaben').update({state,titel,ve:String(aktuell.lv.ve||'').slice(0,20)})
      .eq('id',aktuell.doc.id).eq('server_revision',serverRevision).select('id,server_revision,updated_at');
    if(error)throw error;
    if(!data||data.length!==1)throw Object.assign(Error('Revision'),{code:'REVISION'});
    serverRevision=Number(data[0].server_revision);aktuell.doc.titel=titel;aktuell.doc.updated_at=data[0].updated_at;
    speicherText='gespeichert · Revision '+serverRevision;
  }catch(e){
    console.error('Vergabe speichern',e);
    if(/zu groß/.test(e?.message||'')){meldung={text:e.message,att:true};ausstehend=false}
    else konflikt=true;
    speicherText='';zeichne();
  }finally{
    laeuft=false;zeigeSpeicherstatus();
    if(ausstehend&&!konflikt)void speichern();
  }
}
async function speichernJetzt(){clearTimeout(speichernTimer);while(laeuft)await new Promise(r=>setTimeout(r,80));if(ausstehend)await speichern()}
function zeigeSpeicherstatus(){const el=document.getElementById('lvSave');if(el)el.textContent=speicherText}
window.addEventListener('beforeunload',e=>{if(ausstehend||laeuft){e.preventDefault();e.returnValue=''}});
// Am Tablet verschwindet eine Seite ohne Rückfrage, wenn jemand die App wechselt: dann gleich speichern, nicht erst nach der Pause (23.12.2026).
document.addEventListener('visibilitychange',()=>{if(document.hidden)void speichernJetzt()});
// Für Work (Reiter): Revision und ausstehende Speicherung abfragen; vor dem Schließen des Rahmens speichern.
window.TBA_OFFICE_TOOL=Object.freeze({kind:'vergabe',revision:()=>serverRevision,pending:()=>ausstehend||laeuft,flush:()=>speichernJetzt()});
const konfliktHtml=()=>konflikt?'<div class="kb-banner warn">Diese Vergabe wurde inzwischen an anderer Stelle geändert; Ihre letzte Änderung ist nicht gespeichert. '+
  '<button type="button" class="btn" data-act="neuladen">Neu laden</button></div>':'';
// Stände: festhalten mit Bezeichnung, zurückholen (vorher hält das Office den jetzigen Stand fest).
async function ladeStaende(){
  if(!imProjekt())return;
  const {data,error}=await sb.from('office_vergabe_versions').select('id,label,created_at,server_revision').eq('vergabe_id',aktuell.doc.id).order('created_at',{ascending:false}).limit(50);
  staende=error?[]:(data||[]);
  if(imProjekt()&&ansicht==='lv')planeNeuZeichnen();
}
async function standSichern(label){
  await speichernJetzt();
  if(konflikt)throw Error('Erst neu laden.');
  const state=V.ausAnsicht({lv:aktuell.lv,angebote:aktuell.angebote,vergabe:aktuell.vergabe,vorschlagName:vorschlagName()});
  const {error}=await sb.from('office_vergabe_versions').insert({vergabe_id:aktuell.doc.id,label:String(label).slice(0,160),state,server_revision:serverRevision,created_by:nutzer.id});
  if(error)throw Error('Der Stand ließ sich nicht festhalten'+(error.message?': '+error.message:'.'));
}
function dialogStand(){
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Stand festhalten</h2>'+
    '<label class="feld">Bezeichnung<input name="label" required maxlength="140" placeholder="z. B. vor dem Versand"></label>'+
    '<p class="meta att" id="lvStandFehler" hidden></p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary">Festhalten</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
  f.onsubmit=async ev=>{
    ev.preventDefault();const label=f.elements.label.value.trim();if(!label)return;
    try{await standSichern(label+' · '+deDatum(heute()));dialog.close();meldung={text:'Stand «'+label+'» festgehalten.'};await ladeStaende();zeichne()}
    catch(e){const x=f.querySelector('#lvStandFehler');x.hidden=false;x.textContent=e.message}
  };
  dialog.showModal();setTimeout(()=>f.elements.label.focus(),0);
}
function standZurueck(id){
  const st=(staende||[]).find(x=>x.id===id);if(!st)return;
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Stand zurückholen?</h2><p>«'+esc(st.label)+'» ersetzt LV, Angebote und Angaben der Vergabe. '+
    'Der jetzige Stand wird vorher festgehalten.</p><p class="meta att" id="lvZurueckFehler" hidden></p>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary">Zurückholen</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
  f.onsubmit=async ev=>{
    ev.preventDefault();
    try{
      const {data,error}=await sb.from('office_vergabe_versions').select('state').eq('id',id).maybeSingle();
      if(error||!data)throw Error('Der Stand ist nicht lesbar.');
      await standSichern('Vor dem Zurückholen von «'+st.label+'» · '+deDatum(heute()));
      const n=V.normalisiere(data.state);
      aktuell.lv=n.lv;aktuell.vergabe=n.vergabe;aktuell.angebote=n.angebote.map(a=>({datei:a.datei,gaeb:V.angebotZumLesen(a),warnungen:a.warnungen}));
      dialog.close();geaendert();await speichernJetzt();meldung={text:'Stand «'+st.label+'» zurückgeholt.'};await ladeStaende();zeichne();
    }catch(e){const x=f.querySelector('#lvZurueckFehler');x.hidden=false;x.textContent=e.message}
  };
  dialog.showModal();
}
function staendeKarte(){
  if(!imProjekt())return '';
  if(staende===null){void ladeStaende();return ''}
  return '<section class="card ps-karte lv-no-print"><h2>Stände</h2>'+(staende.length?'<ul class="lv-liste">'+staende.map(x=>'<li>'+esc(x.label)+
    ' <span class="meta">· '+esc(deDatum(String(x.created_at).slice(0,10)))+' · Revision '+esc(x.server_revision)+'</span>'+
    (kannBearbeiten?' <button type="button" class="btn ps-weg" data-zurueck="'+esc(x.id)+'">Zurückholen</button>':'')+'</li>').join('')+'</ul>'
    :'<p class="meta">Noch kein Stand festgehalten.'+(kannBearbeiten?' Vor dem Versand oder dem Vergabevorschlag lohnt einer.':'')+'</p>')+'</section>';
}

// ---------- LV bearbeiten (nur im Projekt) ----------
const feldwert=(el)=>el.type==='checkbox'?el.checked:el.value;
function kopfBearbeiten(lv){
  const vorgaben=Object.entries(lv.kostenvorgaben||{});
  return '<section class="card ps-karte lv-edit-kopf"><h2>Angaben des LV</h2><div class="vg-form"><fieldset>'+
    '<label class="vg-feld breit"><span>Titel</span><input data-lv-kopf="titel" maxlength="160" value="'+esc(lv.titel)+'"></label>'+
    '<label class="vg-feld"><span>Vergabeeinheit</span><input data-lv-kopf="ve" maxlength="20" value="'+esc(lv.ve)+'"></label>'+
    '<label class="vg-feld"><span>Stand</span><input type="date" data-lv-kopf="stand" value="'+esc(lv.stand)+'"></label>'+
    '<label class="vg-feld"><span>Gewerke (Kürzel, durch Komma)</span><input data-lv-kopf="gewerke" maxlength="80" value="'+esc((lv.gewerke||[]).join(', '))+'"></label>'+
    '<label class="vg-feld"><span>Umsatzsteuer %</span><input data-lv-kopf="ustProzent" inputmode="decimal" maxlength="5" value="'+esc(String(lv.ustProzent||'19').replace('.',','))+'"></label>'+
    '<label class="vg-feld"><span>Aufgestellt von</span><select data-lv-herkunft="art"><option value="buero">Büro</option><option value="fachplanung"'+(lv.herkunft?.art==='fachplanung'?' selected':'')+'>Fachplanung</option></select></label>'+
    (lv.herkunft?.art==='fachplanung'?'<label class="vg-feld"><span>Disziplin</span><input data-lv-herkunft="disziplin" maxlength="60" value="'+esc(lv.herkunft.disziplin||'')+'"></label>'+
      '<label class="vg-feld breit"><span>Büro der Fachplanung</span><input data-lv-herkunft="buero" maxlength="120" value="'+esc(lv.herkunft.buero||'')+'"></label>':'')+
    '<label class="vg-feld breit"><span>Vorbemerkungen</span><textarea data-lv-kopf="vorbemerkungen" rows="4">'+esc(lv.vorbemerkungen||'')+'</textarea></label>'+
    '</fieldset></div><h3 class="lv-unterkopf">Kostenvorgaben aus der Kostenberechnung (netto)</h3><table class="lv-mini lv-vorgaben"><tbody>'+
    vorgaben.map(([kg,b])=>'<tr><td>KG <input data-lv-kg-alt="'+esc(kg)+'" class="lv-in lv-in-kg" maxlength="3" value="'+esc(kg)+'"></td>'+
      '<td class="z"><input data-lv-vorgabe="'+esc(kg)+'" class="lv-in lv-in-betrag" inputmode="decimal" value="'+esc(zahlEin(b,2))+'"> €</td>'+
      '<td><button type="button" class="btn ps-weg" data-lv-vorgabe-weg="'+esc(kg)+'">Entfernen</button></td></tr>').join('')+
    '</tbody></table>'+(lv.kostenvorgabenQuelle?.kosten?'<p class="meta lv-vorgaben-quelle">Aus der Kostenberechnung'+
      (lv.kostenvorgabenQuelle.phase?' '+esc(lv.kostenvorgabenQuelle.phase.replace('LPH','LPH ')):'')+(lv.kostenvorgabenQuelle.stand?' vom '+esc(deDatum(lv.kostenvorgabenQuelle.stand)):'')+
      (lv.kostenvorgabenQuelle.am?', übernommen am '+esc(deDatum(lv.kostenvorgabenQuelle.am)):'')+
      ((lv.kostenvorgabenQuelle.gewerke||[]).length?' (Gewerke '+esc(lv.kostenvorgabenQuelle.gewerke.join(', '))+')':'')+'.</p>':'')+
    '<button type="button" class="btn" data-lv="vorgabe-neu">Kostengruppe hinzufügen</button>'+
    '<button type="button" class="btn" data-lv="vorgaben-kb">Aus der Kostenberechnung …</button></section>';
}
// Kostenvorgaben aus der Kostenberechnung des Projekts (20.12.2026, Lücke 4 der Systemkarte): je Kostengruppe des LV
// der Wert der Kostenberechnung netto, bei Gewerken des LV nur deren Positionen (vergabe-bruecken.js, kostenvorgaben).
// Die Person sieht alt und neu, wählt die Zeilen und übernimmt; die Herkunft bleibt am LV stehen.
async function vorgabenAusKb(){
  const R=window.TBA_KOSTEN_RECHNEN,lv=aktuell?.lv,pid=aktuell?.doc?.project_id;
  if(!R||!B?.kostenvorgaben||!lv||!pid){meldung={text:'Die Kostenberechnung kann hier nicht gelesen werden.',att:true};zeichne();return}
  const {data,error}=await sb.from('office_kosten_instances').select('id,phase,updated_at,state').eq('project_id',pid).eq('is_archived',false)
    .order('updated_at',{ascending:false}).limit(5);
  if(error){meldung={text:'Die Kostenberechnung des Projekts ist gerade nicht erreichbar.',att:true};zeichne();return}
  const kbs=(data||[]).filter(k=>Array.isArray(k.state?.positionen));
  if(!kbs.length){meldung={text:'Das Projekt hat noch keine Kostenberechnung im Office.',att:true};zeichne();return}
  const zeigen=(k)=>{
    let r;
    try{r=B.kostenvorgaben({lv,kb:k.state,R})}catch(e){meldung={text:e.message||'Die Kostenberechnung ist nicht lesbar.',att:true};zeichne();return}
    const wahl=kbs.length>1?'<label class="feld">Kostenberechnung<select name="kb">'+kbs.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===k.id?' selected':'')+'>'+
      esc(String(x.phase||'').replace('LPH','LPH ')+' · geändert am '+deDatum(String(x.updated_at||'').slice(0,10)))+'</option>').join('')+'</select></label>':'';
    const basis=z=>z.gewerke.length?'nur Gewerke '+z.gewerke.join(', '):(r.gewerke.length?'ganze Kostengruppe (kein Gewerk '+r.gewerke.join(', ')+' darin)':'ganze Kostengruppe');
    const zeile=z=>'<tr><td><label class="lv-wahl"><input type="checkbox" name="kg" value="'+esc(z.kg)+'"'+(z.neu?' checked':' disabled')+'> KG '+esc(z.kg)+'</label>'+
      (z.titel?'<br><span class="meta">'+esc(z.titel)+'</span>':'')+'</td>'+
      '<td class="z">'+(z.neu?esc(L.euro(z.cent)):'–')+'<br><span class="meta">'+esc(z.positionen?basis(z)+', '+z.positionen+(z.positionen===1?' Position':' Positionen'):'keine Position')+
      (z.ohneWert?', '+z.ohneWert+' ohne Wert':'')+'</span></td>'+
      '<td class="z">'+(z.alt===null?'–':esc(zahlDe(z.alt,2))+' €')+'</td></tr>';
    dialog.innerHTML='<form class="dlg" method="dialog"><h2>Kostenvorgaben aus der Kostenberechnung</h2>'+wahl+
      (r.hinweis?'<p class="meta att">'+esc(r.hinweis)+'</p>':
        '<p class="meta">Je Kostengruppe des LV der Wert der Kostenberechnung (netto)'+(r.gewerke.length?'; mit den Gewerken des LV ('+esc(r.gewerke.join(', '))+') nur deren Positionen':'')+
        '. Positionen ohne Wert zählen nicht mit; sie stehen dabei.</p>'+
        '<table class="lv-mini lv-vorgaben-kb"><thead><tr><th>Kostengruppe</th><th class="z">Kostenberechnung</th><th class="z">bisher</th></tr></thead><tbody>'+r.zeilen.map(zeile).join('')+'</tbody></table>')+
      '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button>'+
      (r.zeilen.some(z=>z.neu)?'<button type="submit" class="btn btn-primary">Übernehmen</button>':'')+'</div></form>';
    const f=dialog.querySelector('form');
    f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
    f.elements.kb?.addEventListener('change',()=>zeigen(kbs.find(x=>x.id===f.elements.kb.value)||k));
    f.onsubmit=e=>{
      e.preventDefault();
      const gewaehlt=new Set([...f.querySelectorAll('input[name="kg"]:checked')].map(x=>x.value));
      const neu=r.zeilen.filter(z=>z.neu&&gewaehlt.has(z.kg));
      if(!neu.length){dialog.close();return}
      for(const z of neu)aktuell.lv.kostenvorgaben[z.kg]=z.neu;
      aktuell.lv.kostenvorgabenQuelle={kosten:k.id,phase:String(k.phase||''),stand:String(k.updated_at||'').slice(0,10),am:heute(),
        gewerke:[...new Set(neu.flatMap(z=>z.gewerke))].sort()};
      dialog.close();
      meldung={text:'Kostenvorgaben aus der Kostenberechnung übernommen: '+neu.map(z=>'KG '+z.kg).join(', ')+'.'};
      geaendert();zeichne();
    };
    if(!dialog.open)dialog.showModal();
  };
  zeigen(kbs[0]);
}
// ---------- Positionen übernehmen (23.12.2026) ----------
/* Aus der Kostenberechnung des Projekts (mit Menge und Einheitspreis), aus einem LV des Büros oder einem Muster-LV (nur die Texte: Menge und
   Preis gehören zu jenem Projekt). Man sucht, hakt an und wählt den Titel. LVs der Fachplanung gehören ihr und stehen nicht zur Wahl. */
async function positionenHolen(){
  const lv=aktuell.lv,doc=aktuell.doc,R=window.TBA_KOSTEN_RECHNEN;
  const [kb,vg,pr]=await Promise.all([
    sb.from('office_kosten_instances').select('id,phase,updated_at,state').eq('project_id',doc.project_id).eq('is_archived',false).order('updated_at',{ascending:false}).limit(5),
    sb.from('office_vergaben').select('id,project_id,titel,ve,updated_at,herkunft:state->lv->herkunft').eq('is_archived',false).order('updated_at',{ascending:false}).limit(300),
    sb.from('office_projects').select('id,number,name').limit(300)]);
  const nr=new Map((pr.data||[]).map(p=>[p.id,p.number||p.name])),tag=x=>deDatum(String(x||'').slice(0,10)),phase=k=>String(k.phase||'').replace('LPH','LPH ');
  const quellen=[...(R?kb.data||[]:[]).filter(k=>(k.state?.positionen||[]).length).map(k=>({id:'kb:'+k.id,gruppe:'Dieses Projekt',name:'Kostenberechnung '+phase(k)+' · geändert am '+tag(k.updated_at),preise:true,
      herkunft:{art:'kostenberechnung',text:'Kostenberechnung '+phase(k)+', Stand '+tag(k.updated_at)},lesen:async()=>B.positionenAusKb({lv,kb:k.state,R})})),
    ...(vg.data||[]).filter(x=>x.id!==doc.id&&(x.herkunft??x.state?.lv?.herkunft)?.art!=='fachplanung').map(x=>({id:'lv:'+x.id,gruppe:'LVs des Büros',name:[nr.get(x.project_id),x.ve?'VE '+x.ve:'',x.titel].filter(Boolean).join(' · '),
      herkunft:{art:'lv',text:'LV '+[x.ve?'VE '+x.ve:'',x.titel].filter(Boolean).join(' ')+', Projekt '+(nr.get(x.project_id)||'')},
      lesen:async()=>{const {data,error}=await sb.from('office_vergaben').select('state').eq('id',x.id).maybeSingle();if(error||!data)throw Error('Dieses LV ist gerade nicht lesbar.');return B.positionenAusLv({lv,quelle:V.normalisiere(data.state).lv})}})),
    ...(muster?.lvs||[]).map(m=>({id:'muster:'+m.ve,gruppe:'Muster-LVs',name:'VE '+m.ve+' '+m.titel,herkunft:{art:'muster',text:'Muster-LV VE '+m.ve+' '+m.titel},lesen:async()=>B.positionenAusLv({lv,quelle:m})}))];
  if(!quellen.length){meldung={text:'Es gibt noch nichts zum Übernehmen: keine Kostenberechnung und kein anderes LV.',att:true};zeichne();return}
  const gruppen=[...new Set(quellen.map(q=>q.gruppe))],titel=[];(function geh(l,pfad){for(const b of l||[]){const oz=[...pfad,b.oz];if((b.bereiche||[]).length)geh(b.bereiche,oz);else titel.push([b.id,oz.join('.')+' '+b.titel])}})(lv.bereiche,[]);
  dialog.innerHTML='<form class="dlg lv-holen" method="dialog"><h2>Positionen übernehmen</h2>'+
    '<label class="feld">Aus<select name="quelle">'+gruppen.map(g=>'<optgroup label="'+esc(g)+'">'+quellen.filter(q=>q.gruppe===g).map(q=>'<option value="'+esc(q.id)+'">'+esc(q.name)+'</option>').join('')+'</optgroup>').join('')+'</select></label>'+
    '<label class="feld">Suchen<input name="suche" type="search" maxlength="80" placeholder="Text oder Kostengruppe" autocomplete="off"></label><p class="meta" data-hinweis></p><div class="lv-holen-liste" data-liste></div>'+
    '<label class="feld">In<select name="titel"><option value="">Titel wie in der Quelle</option>'+titel.map(([id,t])=>'<option value="'+esc(id)+'">'+esc(t)+'</option>').join('')+'</select></label>'+
    '<div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary" disabled>Übernehmen</button></div></form>';
  const f=dialog.querySelector('form'),feld=f.querySelector('[data-liste]'),knopf=f.querySelector('[type=submit]'),hinweis=f.querySelector('[data-hinweis]'),wahl=new Set();let zeilen=[],q=quellen[0];
  const sichtbar=()=>{const w=f.elements.suche.value.toLowerCase().split(/\s+/).filter(Boolean);return zeilen.filter(z=>{const t=[z.kurztext,z.langtext,z.gruppe,z.kg].join(' ').toLowerCase();return w.every(x=>t.includes(x))})};
  const zahlen=()=>{knopf.disabled=!wahl.size;knopf.textContent=wahl.size?'Übernehmen ('+wahl.size+')':'Übernehmen'};
  // Vorgeschlagen ist der Titel, in dem die meisten Positionen derselben Kostengruppen stehen; ohne einen solchen die Titel der Quelle.
  let gesetzt=false;const vorschlag=()=>{
    if(gesetzt)return;const kg=new Set(zeilen.filter(z=>wahl.has(z.id)&&z.kg).map(z=>z.kg)),je=titel.map(([id])=>[id,V.finde(lv,id).positionen.filter(p=>kg.has(p.kg)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);f.elements.titel.value=je[0]?.[0]||'';
  };
  f.elements.titel.onchange=()=>{gesetzt=true};
  const zeige=()=>{
    const s=sichtbar();zahlen();vorschlag();
    feld.innerHTML=s.length?'<table class="lv-mini"><tbody>'+[...new Set(s.map(z=>z.gruppe))].map(g=>{const teil=s.filter(z=>z.gruppe===g);
      return '<tr class="lv-holen-titel"><td colspan="'+(q.preise?3:2)+'"><label class="lv-wahl"><input type="checkbox" data-gruppe="'+esc(g)+'"'+(teil.every(z=>wahl.has(z.id))?' checked':'')+'> '+esc(g)+'</label></td></tr>'+
        teil.map(z=>'<tr><td><label class="lv-wahl"><input type="checkbox" value="'+esc(z.id)+'"'+(wahl.has(z.id)?' checked':'')+'> '+esc(z.kurztext)+'</label>'+(z.schon||z.kg?'<br><span class="meta">'+esc([z.kg?'KG '+z.kg:'',z.schon?'steht schon im LV':''].filter(Boolean).join(' · '))+'</span>':'')+'</td>'+
          '<td class="z">'+esc([q.preise&&z.menge?zahlEin(z.menge,3):'',z.einheit].filter(Boolean).join(' '))+'</td>'+(q.preise?'<td class="z">'+(z.ep?esc(zahlDe(z.ep,2))+' €':'–')+'</td>':'')+'</tr>').join('')}).join('')+'</tbody></table>':'<p class="meta">'+(zeilen.length?'Dazu steht hier nichts.':'Diese Quelle hat keine Positionen.')+'</p>';
  };
  const hole=async()=>{
    q=quellen.find(x=>x.id===f.elements.quelle.value)||quellen[0];zeilen=[];wahl.clear();feld.innerHTML='<p class="meta">Wird gelesen …</p>';zahlen();
    hinweis.textContent=q.preise?'Mit Menge und Einheitspreis netto. Vorgewählt ist, was zu Gewerk oder Kostengruppen dieses LV gehört; Notizen bleiben im Büro.':'Kommen mit: Kurztext, Langtext, Einheit und Kostengruppe. Menge und Preis gehören zu jenem Projekt.';
    const dies=q;try{const z=await dies.lesen();if(q!==dies)return;zeilen=z;for(const x of z)if(x.passt)wahl.add(x.id);zeige()}catch(e){if(q===dies)feld.innerHTML='<p class="meta att">'+esc(e.message||'Nicht lesbar.')+'</p>'}
  };
  f.elements.quelle.onchange=()=>void hole();f.elements.suche.oninput=zeige;f.elements.suche.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
  feld.onchange=e=>{const c=e.target,setze=(id,an)=>an?wahl.add(id):wahl.delete(id);if(c.dataset.gruppe!==undefined){for(const z of sichtbar())if(z.gruppe===c.dataset.gruppe)setze(z.id,c.checked)}else setze(c.value,c.checked);const oben=feld.scrollTop;zeige();feld.scrollTop=oben};
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
  f.onsubmit=e=>{
    e.preventDefault();const gewaehlt=zeilen.filter(z=>wahl.has(z.id));if(!gewaehlt.length)return;
    try{
      const neu=V.positionenDazu(lv,gewaehlt,{bereich:f.elements.titel.value,herkunft:q.herkunft}),ohne=neu.filter(p=>!p.menge).length;dialog.close();
      meldung={text:(neu.length===1?'Eine Position':neu.length+' Positionen')+' übernommen'+(ohne?'; '+(ohne===1?'einer fehlt':ohne+' fehlt')+' noch die Menge.':'.')};geaendert();zeichne();
      root.querySelector('[data-lv-pos="'+CSS.escape(neu[0].id)+'"][data-k="'+(neu[0].menge?'kurztext':'menge')+'"]')?.focus();
    }catch(x){hinweis.textContent=x.message;hinweis.classList.add('att')}
  };
  dialog.showModal();void hole();
}
// Kennzeichen einer Position: Bedarf, pauschal, Grund- oder Wahlposition; was gerade nicht zählt, leise. p: Position des LV oder Zeile des Preisspiegels.
function artChip(p,gruppen){
  const w=L.wahlVon(p),chip=(t,leise)=>'<span class="chip'+(leise?' chip-mute':'')+' lv-art">'+esc(t)+'</span>';
  if(!w)return p.art==='bedarf'?chip('Bedarf',true):p.art==='pauschal'?chip('Pauschal'):'';
  const g=gruppen.get(w.g),zaehlt=g.gewaehlt===w.n,grund=g.varianten.find(v=>v.n===0);
  return w.n===0?chip(zaehlt?'Grundposition':'Grundposition, ersetzt',!zaehlt):chip((zaehlt?'Gewählt statt ':'Wahl zu ')+(grund?.oz||'Grundposition'),!zaehlt);
}
function tabelleBearbeiten(lv,r){
  const gruppen=L.wahlgruppen(lv);
  const zeilen=[],mitAngeboten=(aktuell.angebote||[]).length>0,fest=V.ozFest(aktuell,heute());
  const griff=(id,was)=>fest?'':'<button type="button" class="lv-griff" data-lv-griff="'+esc(id)+'" aria-label="'+esc(was)+' verschieben: ziehen oder Pfeiltasten" title="Ziehen oder Pfeiltasten">⠿</button>';
  const titel=(b,tiefe,pfad)=>{
    const oz=[...pfad,b.oz].join('.');
    zeilen.push('<tr class="lv-titel'+(tiefe?' lv-unter':'')+'" data-lv-reihe="titel" data-id="'+esc(b.id)+'"><td class="c-oz">'+griff(b.id,'Titel '+oz)+esc(oz)+'</td><td colspan="5"><input class="lv-in lv-in-titel" data-lv-titel="'+esc(b.id)+'" maxlength="160" value="'+esc(b.titel)+'" aria-label="Titel '+esc(oz)+'"></td>'+
      '<td class="c-akt">'+((b.bereiche||[]).length?'':'<button type="button" class="btn ps-weg" data-lv-pos-neu="'+esc(b.id)+'">+ Position</button>')+(tiefe||fest&&(b.positionen||[]).length?'':' <button type="button" class="btn ps-weg" data-lv-unter-neu="'+esc(b.id)+'"'+((b.positionen||[]).length?' title="Die Positionen gehen in den Untertitel"':'')+'>+ Untertitel</button>')+
      (!(b.positionen||[]).length&&!(b.bereiche||[]).length?' <button type="button" class="btn ps-weg" data-lv-titel-weg="'+esc(b.id)+'">Titel entfernen</button>':'')+'</td></tr>');
    for(const u of b.bereiche||[])titel(u,tiefe+1,[...pfad,b.oz]);
    for(const p of b.positionen||[]){
      const x=r.positionen.get(p.id)||{},auf=offen.has(p.id);
      const art=['normal','bedarf','pauschal'].map(a=>'<option value="'+a+'"'+(p.art===a?' selected':'')+'>'+({normal:'normal',bedarf:'Bedarf',pauschal:'Pauschal'}[a])+'</option>').join('');
      zeilen.push('<tr class="lv-pos lv-edit" data-lv-reihe="position" data-id="'+esc(p.id)+'"><td class="c-oz">'+griff(p.id,'Position '+oz+'.'+p.oz)+esc(oz+'.'+p.oz)+'</td>'+
        '<td class="c-text"><input class="lv-in" data-lv-pos="'+esc(p.id)+'" data-k="kurztext" maxlength="200" value="'+esc(p.kurztext)+'" aria-label="Kurztext '+esc(oz+'.'+p.oz)+'">'+
          '<div class="lv-edit-zeile"><select class="lv-in lv-in-klein" data-lv-pos="'+esc(p.id)+'" data-k="art" aria-label="Art">'+art+'</select>'+
          '<label class="lv-kg">KG <input class="lv-in lv-in-kg" data-lv-pos="'+esc(p.id)+'" data-k="kg" maxlength="3" value="'+esc(p.kg||'')+'"></label>'+
          '<button type="button" class="lv-kurz" data-lang="'+esc(p.id)+'" aria-expanded="'+auf+'">Langtext'+(p.langtext?'':' (leer)')+'</button>'+
          (p.art==='pauschal'?'':'<button type="button" class="lv-kurz" data-lv-weg="auf" data-id="'+esc(p.id)+'" aria-expanded="'+wegOffen.has(p.id)+'">Mengenermittlung'+(W.von(p,'menge').length&&!W.eine(W.von(p,'menge'))?' · '+W.zahlDerZeilen(W.von(p,'menge')):'')+'</button>')+
          (p.art==='bedarf'?'':'<button type="button" class="lv-kurz" data-lv-wahl-neu="'+esc(p.id)+'" title="Eine andere Ausführung dazu; die Bauherrschaft kann sich dafür entscheiden">+ Wahlposition</button>')+
          (L.wahlVon(p)?artChip(p,gruppen)+(x.inSumme===false&&p.art!=='bedarf'?'<button type="button" class="lv-kurz" data-lv-waehlen="'+esc(p.id)+'">Diese wählen</button>':''):'')+'</div></td>'+
        '<td class="c-menge">'+zahlFeld(p,'menge','Menge')+'</td>'+
        '<td class="c-eh"><input class="lv-in lv-in-eh" data-lv-pos="'+esc(p.id)+'" data-k="einheit" maxlength="4" list="lvEinheiten" value="'+esc(p.einheit)+'" aria-label="Einheit"></td>'+
        '<td class="c-ep">'+zahlFeld(p,'ep','Einheitspreis')+'</td>'+
        '<td class="c-gp">'+esc(x.gpCent===null||x.gpCent===undefined?'–':(x.inSumme===false?'('+euro(x.gpCent)+')':euro(x.gpCent)))+'</td>'+
        '<td class="c-akt"><button type="button" class="btn ps-weg" data-lv-pos-weg="'+esc(p.id)+'" aria-label="Position '+esc(oz+'.'+p.oz)+' entfernen">Entfernen</button></td></tr>');
      if(auf)zeilen.push('<tr class="lv-lang"><td></td><td colspan="6"><textarea class="lv-in lv-in-lang" data-lv-pos="'+esc(p.id)+'" data-k="langtext" rows="5" aria-label="Langtext">'+esc(p.langtext||'')+'</textarea></td></tr>');
      if(wegOffen.has(p.id)&&W.von(p,'menge').length){
        const weg=W.von(p,'menge'),e=R.rechenweg(weg,3);
        zeilen.push('<tr class="lv-lang lv-weg"><td></td><td colspan="6">'+W.liste(weg,{R,stellen:3,einheit:p.einheit,feld:(i,s)=>'data-lv-zeile="'+esc(p.id)+'" data-i="'+i+'" data-s="'+s+'"',
          knopf:(art,i)=>'data-lv-weg="'+art+'" data-id="'+esc(p.id)+'"'+(i===undefined?'':' data-i="'+i+'"'),entwurf:i=>entwurfFuer('zeile|'+p.id+'|'+i),passt:e.wert===null||e.wert===L.dezimal(p.menge)})+'</td></tr>');
      }
    }
  };
  for(const b of lv.bereiche||[])titel(b,0,[]);
  return '<datalist id="lvEinheiten">'+L.EINHEITEN.map(e=>'<option value="'+esc(e)+'">').join('')+'</datalist>'+
    '<table class="lv-tab lv-tab-edit"><thead><tr><th class="c-oz">OZ</th><th>Leistung</th><th class="c-menge">Menge</th><th class="c-eh">Einheit</th><th class="c-ep">EP netto</th><th class="c-gp">GP netto</th><th class="c-akt"></th></tr></thead>'+
    '<tbody>'+zeilen.join('')+'</tbody><tfoot><tr><td></td><td colspan="4">Summe netto</td><td class="c-gp">'+esc(euro(r.nettoCent))+'</td><td></td></tr></tfoot></table>'+
    '<div class="vg-knoepfe" style="margin:12px 0 0"><button type="button" class="btn" data-lv="titel-neu">+ Titel</button><button type="button" class="btn" data-lv="holen">Positionen übernehmen …</button>'+
    (fest?'':'<button type="button" class="btn" data-lv="nummerieren">Neu nummerieren</button>')+'</div>'+
    (fest?'<p class="meta" style="margin-top:8px">'+(mitAngeboten?'Es liegen Angebote vor':'Das LV ist seit dem '+esc(deDatum(aktuell.vergabe.termine.versand))+' bei den Bietern')+': Ordnungszahlen bleiben, damit die Angebote passen; neue Positionen bekommen die nächste freie Nummer.</p>':'');
}
// Menge oder Preis: die Zahl, mit dem Cursor darin ihre Rechnung. Ergibt sich die Menge aus mehreren Zeilen, wird sie dort geändert.
function zahlFeld(p,k,label){
  const weg=W.von(p,k),eine=W.eine(weg),e=entwurfFuer(k+'|'+p.id),wert=p[k]===undefined||p[k]===null||p[k]===''?'':zahlEin(p[k],k==='ep'?2:3);
  return '<input class="lv-in lv-in-zahl'+(e?' lv-in-fehler':eine?' mit-formel':'')+'" data-lv-pos="'+esc(p.id)+'" data-k="'+k+'" '+W.FELD+' value="'+esc(e?e.wert:wert)+'" aria-label="'+label+'"'+
    (e?' aria-invalid="true" title="'+esc(e.fehler)+'"':eine?' data-formel="'+esc(eine)+'" title="'+esc(eine+' = '+wert)+'"':weg.length?' readonly title="Ergebnis der Mengenermittlung"':'')+'>';
}
// → false, wenn die Rechnung nicht aufgeht; sie bleibt dann im Feld stehen.
function zahlAusFeld(p,k,v,el,fertig){
  const key=k+'|'+p.id;if(el.dataset.formel!==undefined&&v.trim()===el.dataset.formel)return true;
  if(!vorher.has(el))vorher.set(el,{wert:p[k],weg:W.von(p,k)});
  if(entwurf?.key===key){entwurf=null;meldung=null}
  const nimm=(w,weg)=>{if(w===''&&k==='ep'||w===undefined)delete p[k];else p[k]=w;W.setze(p,k,weg)},d=R.eingabe(v);
  if(d!==undefined){nimm(d===null?'':d,null);return true}
  const x=R.rechne(v,STELLE[k]),alt=vorher.get(el);
  if(!fertig||!x||x.fehler){
    // Was beim Tippen schon als Zahl galt («7» vor «7 x»), wird zurückgenommen.
    if(p[k]!==alt.wert||JSON.stringify(W.von(p,k))!==JSON.stringify(alt.weg)){nimm(alt.wert,alt.weg);geaendert()}
    if(!fertig)return /\d/.test(v);
    entwurf={key,wert:v,fehler:x?.fehler||'Das ist keine Zahl.'};meldung={text:(k==='ep'?'Einheitspreis':'Menge')+' «'+v+'»: '+entwurf.fehler+' Es gilt weiter '+(alt.wert?zahlEin(alt.wert,3):'keine Zahl')+'.',att:true};return false;
  }
  nimm(x.wert,x.nurZahl&&!x.text?null:[{text:x.text,formel:x.formel}]);return true;
}
// Die Zeilen der Mengenermittlung: Bezeichnungen sofort, Rechnungen, wenn sie fertig sind.
function zeileAusFeld(el,fertig){
  const f=V.findePosition(aktuell.lv,el.dataset.lvZeile),i=Number(el.dataset.i);if(!f||!W.von(f.p,'menge')[i])return;
  if(!fertig){if(el.dataset.s==='text'){W.von(f.p,'menge')[i].text=el.value.slice(0,200);geaendert()}return}
  const key='zeile|'+f.p.id+'|'+i;if(entwurf?.key===key)entwurf=null;
  const x=W.aendere(W.von(f.p,'menge'),i,el.dataset.s,el.value,{R,stellen:3});if(x.fehler){entwurf={key,wert:el.value.trim(),fehler:x.fehler};return}
  W.setze(f.p,'menge',x.weg);mengeAusZeilen(f.p);geaendert();
}
function mengeAusZeilen(p){const e=R.rechenweg(W.von(p,'menge'),3);if(e.wert!==null)p.menge=e.wert}
const fokusZeile=(id,i,s)=>setTimeout(()=>root.querySelector('[data-lv-zeile="'+CSS.escape(id)+'"][data-i="'+i+'"][data-s="'+s+'"]')?.focus(),0);
function wegAktion(b){
  const art=b.dataset.lvWeg,f=V.findePosition(aktuell.lv,b.dataset.id);if(!f)return;const p=f.p,id=p.id;
  if(art==='auf'){
    if(wegOffen.has(id)&&W.von(p,'menge').length>1){wegOffen.delete(id);zeichne();return}
    wegOffen.add(id);if(W.von(p,'menge').length&&!W.eine(W.von(p,'menge'))){zeichne();return}
  }
  if(art==='loesen'&&b.dataset.sicher===undefined){b.dataset.sicher='';b.textContent='Wirklich? Die Zeilen gehen verloren.';setTimeout(()=>{if(b.isConnected){delete b.dataset.sicher;b.textContent='Nur die Zahl behalten'}},4000);return}
  entwurf=null;const {weg,fokus}=W.tun(art==='auf'?'neu':art,W.von(p,'menge'),{i:Number(b.dataset.i),wert:p.menge,R,stellen:3});
  W.setze(p,'menge',weg);if(art==='weg'||art==='gilt')mengeAusZeilen(p);if(weg.length<2&&!weg[0]?.text)wegOffen.delete(id);
  geaendert();zeichne();if(fokus>=0)fokusZeile(id,fokus,'text');
}
// Eingaben ins LV: Texte sofort, Zahlen geprüft und deutsch gelesen wie in der Kostenberechnung; gezeichnet wird nach dem Verlassen
// des Feldes, damit Gesamtbeträge und Prüfung stimmen.
function lvEingabe(el,fertig=false){
  const lv=aktuell.lv;let ok=true;
  if(el.dataset.lvKopf){
    const k=el.dataset.lvKopf,v=feldwert(el);
    if(k==='gewerke')lv.gewerke=String(v).split(/[,;\s]+/).map(x=>x.trim().toUpperCase()).filter(Boolean).slice(0,12);
    else if(k==='ustProzent'){const d=R.eingabe(v);ok=d!==undefined&&d!==null&&/^\d{1,2}(\.\d{1,2})?$/.test(d);if(ok)lv.ustProzent=d}
    else lv[k]=String(v);
  }else if(el.dataset.lvHerkunft){
    const k=el.dataset.lvHerkunft,v=String(el.value);
    if(k==='art'){if(v==='fachplanung')lv.herkunft={art:'fachplanung',disziplin:lv.herkunft?.disziplin||'',buero:lv.herkunft?.buero||''};else delete lv.herkunft;planeNeuZeichnen()}
    else if(lv.herkunft)lv.herkunft[k]=v.slice(0,k==='buero'?120:60);
  }else if(el.dataset.lvTitel){const b=V.finde(lv,el.dataset.lvTitel);if(b)b.titel=String(el.value).slice(0,160)}
  else if(el.dataset.lvPos){
    const f=V.findePosition(lv,el.dataset.lvPos);if(!f)return;
    const k=el.dataset.k,v=String(feldwert(el));
    if(k==='menge'||k==='ep')ok=zahlAusFeld(f.p,k,v,el,fertig);
    else if(k==='kg'){ok=v===''||/^[1-8]\d\d$/.test(v);if(ok){if(v)f.p.kg=v;else delete f.p.kg}}
    else if(k==='art')f.p.art=['normal','bedarf','pauschal'].includes(v)?v:'normal';
    else f.p[k]=v;
  }else if(el.dataset.lvVorgabe!==undefined){
    const d=R.eingabe(el.value);ok=d!==undefined&&d!==null;if(ok)lv.kostenvorgaben[el.dataset.lvVorgabe]=d;
  }else if(el.dataset.lvKgAlt!==undefined){
    const alt=el.dataset.lvKgAlt,neu=String(el.value).trim();ok=/^[1-8]\d\d$/.test(neu)&&(neu===alt||!(neu in lv.kostenvorgaben));
    if(ok&&neu!==alt){lv.kostenvorgaben[neu]=lv.kostenvorgaben[alt];delete lv.kostenvorgaben[alt];el.dataset.lvKgAlt=neu}
  }else return;
  el.classList.toggle('lv-in-fehler',!ok);
  if(ok)el.removeAttribute('aria-invalid');else el.setAttribute('aria-invalid','true');
  if(ok)geaendert();
}
// Neu zeichnen, ohne dass das Feld, in dem jemand gerade schreibt, den Fokus verliert. Wer beim Verlassen eines Feldes
// schon auf einen Knopf drückt, soll den Klick nicht verlieren: solange der Zeiger unten ist, wartet das Neuzeichnen.
let neuZeichnen=0,zeigerUnten=false,renderSpaeter=false;
const feldSchluessel=el=>['lvPos','k','lvZeile','i','s','lvTitel','lvKopf','lvVorgabe','lvKgAlt','lvHerkunft'].map(k=>el.dataset[k]||'').join('|')+'|'+(el.name||'');
function zeichneMitFokus(){
  renderSpaeter=false;
  const a=document.activeElement,key=a&&a!==root&&root.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)?feldSchluessel(a):null;
  const sel=key&&typeof a.selectionStart==='number'?[a.selectionStart,a.selectionEnd]:null;
  zeichne();
  if(key)for(const el of root.querySelectorAll('input,textarea,select'))if(feldSchluessel(el)===key){
    el.focus();if(sel&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(sel[0],sel[1])}catch{}break}
}
function planeNeuZeichnen(){if(zeigerUnten){renderSpaeter=true;return}clearTimeout(neuZeichnen);neuZeichnen=setTimeout(zeichneMitFokus,0)}
document.addEventListener('pointerdown',()=>{zeigerUnten=true},true);
const zeigerLos=()=>{zeigerUnten=false;if(renderSpaeter)setTimeout(()=>{if(renderSpaeter)zeichneMitFokus()},0)};
document.addEventListener('pointerup',zeigerLos,true);
document.addEventListener('pointercancel',zeigerLos,true);
function lvAktion(b){
  const lv=aktuell.lv;
  if(b.dataset.lv==='titel-neu'){V.titelNeu(lv);geaendert();zeichne();return true}
  if(b.dataset.lv==='nummerieren'){if(V.ozFest(aktuell,heute()))return true;aktuell.lv=L.nummerieren(lv);geaendert();zeichne();return true}
  if(b.dataset.lv==='vorgaben-kb'){void vorgabenAusKb();return true}
  if(b.dataset.lv==='holen'){void positionenHolen().catch(e=>{console.error('Positionen',e);meldung={text:'Die Quellen sind gerade nicht erreichbar.',att:true};zeichne()});return true}
  if(b.dataset.lv==='vorgabe-neu'){const frei=['300','391','330','340','350','360','400'].find(k=>!(k in lv.kostenvorgaben))||'';if(frei){lv.kostenvorgaben[frei]='0';geaendert();zeichne()}return true}
  if(b.dataset.lvPosNeu){try{const p=V.positionNeu(lv,b.dataset.lvPosNeu);geaendert();zeichne();
    root.querySelector('[data-lv-pos="'+CSS.escape(p.id)+'"][data-k="kurztext"]')?.focus()}catch(e){meldung={text:e.message,att:true};zeichne()}return true}
  if(b.dataset.lvUnterNeu){try{const u=V.untertitelNeu(lv,b.dataset.lvUnterNeu);geaendert();zeichne();root.querySelector('[data-lv-titel="'+CSS.escape(u.id)+'"]')?.select()}catch(e){meldung={text:e.message,att:true};zeichne()}return true}
  if(b.dataset.lvWahlNeu){try{const p=V.alternativeNeu(lv,b.dataset.lvWahlNeu,{fest:V.ozFest(aktuell,heute())});geaendert();zeichne();root.querySelector('[data-lv-pos="'+CSS.escape(p.id)+'"][data-k="kurztext"]')?.select()}catch(e){meldung={text:e.message,att:true};zeichne()}return true}
  if(b.dataset.lvWaehlen){if(V.waehle(lv,b.dataset.lvWaehlen)){ordne();geaendert();zeichne()}return true}
  if(b.dataset.lvWeg){wegAktion(b);return true}
  if(b.dataset.lvPosWeg){V.entfernePosition(lv,b.dataset.lvPosWeg);offen.delete(b.dataset.lvPosWeg);geaendert();zeichne();return true}
  if(b.dataset.lvTitelWeg){V.entferneTitel(lv,b.dataset.lvTitelWeg);geaendert();zeichne();return true}
  if(b.dataset.lvVorgabeWeg){delete lv.kostenvorgaben[b.dataset.lvVorgabeWeg];geaendert();zeichne();return true}
  return false;
}

// ---------- Ordnen ----------
/* Am Griff ziehen: Eine Linie zeigt, wohin die Position oder der Titel kommt; Esc bricht ab. Mit den Pfeiltasten geht es einen Schritt, auch
   in den nächsten Titel. Nummeriert wird danach von selbst, was sich geändert hat (vergabe-stand.js). */
let zug=null;
const linie=document.createElement('div');linie.className='lv-linie';linie.hidden=true;
function geordnet(id,ging){if(ging){geaendert();zeichne()}root.querySelector('[data-lv-griff="'+CSS.escape(id)+'"]')?.focus({preventScroll:!ging});return ging}
const reihenVon=nur=>[...root.querySelectorAll('.lv-tab-edit tr[data-lv-reihe'+(nur?'="'+nur+'"':'')+']')];
// Alles, was unter einem Titel steht (Untertitel und Positionen), mit ihm selbst
const darunter=b=>new Set([b.id,...(b.positionen||[]).map(p=>p.id),...(b.bereiche||[]).flatMap(u=>[...darunter(u)])]);
// Wohin ein Zug an dieser Stelle führt: {ziel, y}. Eine Position kommt in einen Titel, vor eine andere; ein Titel vor einen anderen.
function zugZiel(y){
  const lv=aktuell.lv,titel=zug.art==='titel',reihen=reihenVon(titel?'titel':'');if(!reihen.length)return null;
  const tr=reihen.find(r=>y<r.getBoundingClientRect().bottom)||reihen.at(-1),r=tr.getBoundingClientRect(),unten=y>(r.top+r.bottom)/2,id=tr.dataset.id;
  if(titel){
    if(!unten)return {ziel:{vor:id},y:r.top};
    const o=V.ort(lv,id),n=o.liste[o.i+1],teil=darunter(o.b),letzte=reihenVon('').filter(q=>teil.has(q.dataset.id)).at(-1)||tr;return {ziel:n?{vor:n.id}:{in:o.ueber?.id||''},y:letzte.getBoundingClientRect().bottom};
  }
  if(tr.dataset.lvReihe==='titel'){const b=V.finde(lv,id);return (b.bereiche||[]).length?null:{ziel:{bereich:id,vor:b.positionen[0]?.id||''},y:r.bottom}}
  const {b}=V.findePosition(lv,id),i=b.positionen.findIndex(p=>p.id===id);return unten?{ziel:{bereich:b.id,vor:b.positionen[i+1]?.id||''},y:r.bottom}:{ziel:{bereich:b.id,vor:id},y:r.top};
}
function zugEnde(gilt){
  if(!zug)return;const z=zug;zug=null;linie.hidden=true;root.querySelector('tr.lv-zieht')?.classList.remove('lv-zieht');if(!gilt||!z.ziel)return;
  const lv=aktuell.lv,w=z.ziel.ziel;geordnet(z.id,z.art==='titel'?V.verschiebeTitel(lv,z.id,w):V.verschiebePosition(lv,z.id,w));
}
root.addEventListener('pointerdown',e=>{
  const g=e.target.closest?.('[data-lv-griff]');if(!g||e.button)return;e.preventDefault();g.focus({preventScroll:true});const tr=g.closest('tr');
  try{g.setPointerCapture(e.pointerId)}catch{}zug={id:g.dataset.lvGriff,art:tr.dataset.lvReihe,ziel:null,y0:e.clientY};tr.classList.add('lv-zieht');
});
addEventListener('pointermove',e=>{
  if(!zug||!zug.ziel&&Math.abs(e.clientY-zug.y0)<4)return;if(!linie.isConnected)document.body.append(linie);
  if(e.clientY<70)scrollBy(0,-14);else if(e.clientY>innerHeight-50)scrollBy(0,14);
  zug.ziel=zugZiel(e.clientY);const t=root.querySelector('.lv-tab-edit')?.getBoundingClientRect();linie.hidden=!zug.ziel||!t;if(zug.ziel&&t)Object.assign(linie.style,{top:zug.ziel.y-1+'px',left:t.left+'px',width:t.width+'px'});
});
addEventListener('pointerup',()=>zugEnde(true));addEventListener('pointercancel',()=>zugEnde(false));
root.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&zug){zugEnde(false);return}
  const g=e.target.closest?.('[data-lv-griff]');if(!g||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();geordnet(g.dataset.lvGriff,V.schritt(aktuell.lv,g.dataset.lvGriff,e.key==='ArrowUp'?-1:1));
});

// ---------- Ein LV ----------
function zeigeMuster(lv){aktuell={lv,quelle:'muster',angebote:[]};ansicht='lv';meldung=null;offen.clear();zeichne()}
function zeichne(){
  if(ansicht==='preisspiegel'){zeichnePreisspiegel();return}
  if(ansicht==='vergabe'){zeichneVergabe();return}
  const {lv,quelle,info}=aktuell,istAngebot=quelle==='datei'&&info?.phase==='X84';
  const r=L.rechne(lv),probleme=istAngebot?[]:L.pruefen(lv);
  const kk=lv.kostenvorgaben?L.kostenkontrolle(lv,lv.kostenvorgaben):[];
  const kopf=quelle==='muster'?'Muster · VE '+lv.ve:quelle==='projekt'?projektKopf():'Datei · '+(info.phase||'GAEB')+(info.version?' · DA XML '+info.version:'');
  const meta=quelle==='datei'?[info.dateiname,info.projekt?.name,info.bieter?.name?'Bieter: '+info.bieter.name:''].filter(Boolean).join(' · ')
    :[lv.herkunft?.art==='fachplanung'?'Fachplanung'+(lv.herkunft.disziplin?' '+lv.herkunft.disziplin:'')+(lv.herkunft.buero?' ('+lv.herkunft.buero+')':''):'',
      lv.stand?'Stand '+deDatum(lv.stand):'',(lv.gewerke||[]).length?'Gewerk '+lv.gewerke.join(', '):'',lv.stlb?.length?'STLB-Bau LB '+lv.stlb.join(', '):''].filter(Boolean).join(' · ');
  const editor=quelle==='projekt'&&bearbeiten&&kannBearbeiten;
  const aktionen=[
    '<button type="button" class="btn" data-act="liste">Alle LVs</button>',
    quelle==='projekt'?'':'<button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button>',
    quelle==='projekt'&&kannBearbeiten?'<button type="button" class="btn'+(editor?' btn-primary':'')+'" data-act="bearbeiten" aria-pressed="'+editor+'">'+(editor?'Fertig':'Bearbeiten')+'</button>':'',
    quelle!=='datei'?'<button type="button" class="btn'+(quelle==='muster'?' btn-primary':'')+'" data-act="x83">GAEB X83 (Angebotsaufforderung)</button>':'',
    quelle!=='datei'?'<button type="button" class="btn" data-act="x81">GAEB X81</button>':'',
    quelle==='muster'&&listeDatenAnlegbar()?'<button type="button" class="btn" data-act="insprojekt">In ein Projekt übernehmen</button>':'',
    quelle==='projekt'&&kannBearbeiten?'<button type="button" class="btn" data-act="stand">Stand festhalten</button>':'',
    istAngebot?'':'<button type="button" class="btn" data-act="preisspiegel">Preisspiegel'+(aktuell.angebote?.length?' ('+aktuell.angebote.length+')':'')+'</button>',
    istAngebot?'':'<button type="button" class="btn" data-act="vergabe">Vergabe</button>',
    '<button type="button" class="btn" data-act="preise" aria-pressed="'+ohnePreise+'">'+(ohnePreise?'Mit Preisen zeigen':'Ohne Preise zeigen')+'</button>',
    quelle==='projekt'&&lv.gewerke?.length&&imModell?'<button type="button" class="btn" data-act="im-modell">Im Modell zeigen</button>':'',
    '<button type="button" class="btn" data-act="drucken">Drucken</button>',
    hilfe('lv')
  ].join('');
  const karten=[];
  if(quelle==='datei'&&(info.warnungen?.length||info.rechnerisch?.length))
    karten.push('<section class="card lv-no-print"><h2>Beim Lesen</h2><ul class="lv-liste">'+
      [...(info.warnungen||[]).map(w=>'<li>'+esc(w)+'</li>'),...(info.rechnerisch||[]).map(w=>'<li class="att">'+esc(w)+'</li>')].join('')+'</ul></section>');
  if(probleme.length&&[...L.allePositionen(lv)].length)karten.push('<section class="card lv-no-print"><h2>Prüfung des LV</h2><ul class="lv-liste">'+
    probleme.slice(0,30).map(p=>'<li class="'+(p.schwere==='fehler'?'att':'')+'">'+esc(p.text)+'</li>').join('')+'</ul></section>');
  if(kk.length)karten.push('<section class="card lv-nur-preis"><h2>Kostenkontrolle</h2><div class="ps-scroll"><table class="lv-mini"><thead><tr><th>KG</th><th class="z">LV bepreist</th><th class="z">Vorgabe</th><th class="z">Abweichung</th></tr></thead><tbody>'+
    kk.map(k=>'<tr><td>'+esc(k.kg)+'</td><td class="z">'+esc(euro(k.lvCent))+'</td><td class="z">'+esc(euro(k.vorgabeCent))+'</td><td class="z'+(k.prozent!==null&&Math.abs(k.prozent)>=10?' lv-abw':'')+'">'+
      (k.abweichungCent===null?'–':esc(euro(k.abweichungCent))+(k.prozent!==null?' <span class="lv-proz">('+esc(String(k.prozent).replace('.',',').replace('-','−'))+' %)</span>':''))+'</td></tr>').join('')+'</tbody></table></div>'+
    '<p class="meta" style="margin-top:8px">Bepreistes LV ('+P.ohneText({wahl:[...L.wahlgruppen(lv).values()].filter(g=>g.varianten.length>1)})+') gegen die Vorgaben der Kostenberechnung je Kostengruppe (HOAI LPH 6 e).</p></section>');
  if(lv.vorbemerkungen&&!editor)karten.push('<section class="card"><h2>Vorbemerkungen</h2><p class="lv-vorbem">'+esc(lv.vorbemerkungen)+'</p></section>');
  root.classList.toggle('ohne-preise',ohnePreise&&!editor);
  const fuss=quelle==='muster'?esc(muster.hinweis||''):quelle==='projekt'?(kannBearbeiten?'Änderungen speichert das Office von selbst.':'Nur lesen: fortschreiben darf das Projektteam.'):'Gelesen aus der Datei; nichts wird gespeichert.';
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">'+esc(meta)+(quelle==='projekt'?' <span class="meta lv-save" id="lvSave">'+esc(speicherText)+'</span>':'')+'</p></div><div class="kb-actions">'+aktionen+'</div></header>'+
    konfliktHtml()+meldungHtml()+(editor?kopfBearbeiten(lv):'')+
    (karten.length?'<div class="lv-karten">'+karten.join('')+'</div>':'')+
    '<section class="card tbl">'+(editor?tabelleBearbeiten(lv,r):tabelle(lv,r,quelle==='datei'?info:null))+'</section>'+
    staendeKarte()+'<p class="meta" style="margin-top:12px">'+fuss+'</p></div>';
  W?.hoehen(root);
}
function projektKopf(){
  const p=aktuell.projekt;
  return ['Vergabe',p?[p.number,p.name].filter(Boolean).join(' · '):'',aktuell.lv.ve?'VE '+aktuell.lv.ve:''].filter(Boolean).join(' · ');
}
const listeDatenAnlegbar=()=>!!(mitglied&&listeDaten?.anlegbar?.length);
function tabelle(lv,r,info){
  const zeilen=[],gruppen=L.wahlgruppen(lv);
  const titel=(b,tiefe,pfad)=>{
    const oz=[...pfad,b.oz].join('.');
    // Ein Titel nur mit dem, was nicht zählt: dessen Summe in Klammern.
    const summe=r.bereiche.get(b.id)||0n,bedarf=r.bereicheBedarf?.get(b.id)||0n;
    zeilen.push('<tr class="lv-titel'+(tiefe?' lv-unter':'')+'"><td class="c-oz">'+esc(oz)+'</td><td colspan="4">'+esc(b.titel||'')+'</td><td class="c-gp">'+
      esc(summe===0n&&bedarf>0n?'('+euro(bedarf)+')':euro(summe))+'</td></tr>');
    for(const u of b.bereiche||[])titel(u,tiefe+1,[...pfad,b.oz]);
    for(const p of b.positionen||[]){
      const x=r.positionen.get(p.id)||{},pz=oz+'.'+p.oz,auf=offen.has(p.id);
      const chip=artChip(p,gruppen),still=x.inSumme===false;
      const kurz=p.kurztext||(info?.phase==='X84'?'(im Angebot ohne Text)':'');
      const lang=p.langtext?'<button type="button" class="lv-kurz" data-lang="'+esc(p.id)+'" aria-expanded="'+auf+'">'+esc(kurz)+'</button>':esc(kurz);
      const gp=x.gpCent===null||x.gpCent===undefined?'–':(still?'('+euro(x.gpCent)+')':euro(x.gpCent));
      zeilen.push('<tr class="lv-pos'+(still?' lv-bedarf':'')+'" data-id="'+esc(p.id)+'"><td class="c-oz">'+esc(pz)+'</td><td class="c-text">'+lang+chip+'</td>'+
        '<td class="c-menge">'+esc(zahlDe(p.menge,3))+'</td><td class="c-eh">'+esc(p.einheit||'')+'</td><td class="c-ep">'+esc(p.ep===undefined||p.ep===null||p.ep===''?'–':zahlDe(p.ep,2)+' €')+'</td><td class="c-gp">'+esc(gp)+'</td></tr>');
      if(auf&&p.langtext)zeilen.push('<tr class="lv-lang"><td></td><td colspan="5">'+esc(p.langtext)+'</td></tr>');
    }
  };
  for(const b of lv.bereiche||[])titel(b,0,[]);
  const ust=String(lv.ustProzent||'19').replace('.',',');
  const fuss='<tfoot class="lv-nur-preis"><tr><td></td><td colspan="4">Summe netto</td><td class="c-gp">'+esc(euro(r.nettoCent))+'</td></tr>'+
    '<tr class="lv-fuss-leise"><td></td><td colspan="4">Umsatzsteuer '+esc(ust)+' %</td><td class="c-gp">'+esc(euro(r.ustCent))+'</td></tr>'+
    '<tr><td></td><td colspan="4">Summe brutto</td><td class="c-gp">'+esc(euro(r.bruttoCent))+'</td></tr>'+
    (r.bedarfCent?'<tr class="lv-fuss-leise"><td></td><td colspan="4">Bedarfspositionen, nicht in der Summe (netto)</td><td class="c-gp">'+esc(euro(r.bedarfCent))+'</td></tr>':'')+
    ([...gruppen.values()].some(g=>g.varianten.length>1)?'<tr class="lv-fuss-leise"><td></td><td colspan="5">Grund- und Wahlpositionen: In der Summe steht je Gruppe die gewählte Ausführung.</td></tr>':'')+
    (r.ohnePreis?'<tr class="lv-fuss-leise"><td></td><td colspan="5">'+r.ohnePreis+(r.ohnePreis===1?' Position':' Positionen')+' ohne Einheitspreis</td></tr>':'')+'</tfoot>';
  return '<table class="lv-tab"><thead><tr><th class="c-oz">OZ</th><th>Leistung</th><th class="c-menge">Menge</th><th class="c-eh">Einheit</th>'+
    '<th class="c-ep">EP netto</th><th class="c-gp">GP netto</th></tr></thead><tbody>'+zeilen.join('')+'</tbody>'+fuss+'</table>';
}

// ---------- Preisspiegel je Position ----------
const sichtbarerName=a=>a.gaeb?.bieter?.name||a.datei;
function preisspiegelJetzt(){return P.preisspiegel(aktuell.lv,aktuell.angebote.map(a=>a.gaeb))}
// Spalten nach Rang: vollständige Angebote nach der geprüften Summe, danach die unvollständigen.
function ordne(){
  if(!aktuell.angebote.length)return;
  const ps=preisspiegelJetzt(),rang=new Map(aktuell.angebote.map((a,j)=>[a,ps.bieter[j].rang??Infinity]));
  aktuell.angebote.sort((a,b)=>rang.get(a)-rang.get(b)||sichtbarerName(a).localeCompare(sichtbarerName(b),'de'));
}
function nimmAngebot(dateiname,text){
  const g=L.gaebLesen(text),ok=P.annehmbar(aktuell.lv,g);
  if(!ok.ok)throw Error(ok.grund);
  const liste=aktuell.angebote,alt=liste.findIndex(a=>a.datei===dateiname);
  if(alt<0&&liste.length>=P.MAX_ANGEBOTE)throw Error('Höchstens '+P.MAX_ANGEBOTE+' Angebote in einem Preisspiegel.');
  const eintrag={datei:dateiname,gaeb:g,warnungen:[...(g.warnungen||[]),...ok.warnungen]};
  if(alt>=0)liste[alt]=eintrag;else liste.push(eintrag);
}
async function angeboteOeffnen(dateien){
  const liste=[...(dateien||[])];angeboteFeld.value='';
  if(!liste.length||!aktuell)return;
  const fehler=[];let gut=0;
  for(const f of liste){
    if(f.size>40*1024*1024){fehler.push(f.name+': größer als 40 MB.');continue}
    try{nimmAngebot(f.name,dekodiere(new Uint8Array(await f.arrayBuffer())));gut++}catch(e){fehler.push(f.name+': '+(e.message||e))}
  }
  ordne();if(gut)geaendert();
  meldung=fehler.length?{text:(gut?gut+(gut===1?' Angebot übernommen. ':' Angebote übernommen. '):'')+'Nicht übernommen: '+fehler.join(' '),att:true}
    :{text:gut===1?'Angebot übernommen.':gut+' Angebote übernommen.'};
  zeichne();
}
async function ladeMusterAngebote(){
  try{
    if(!musterAngebote){
      const r=await fetch(ANGEBOTE_ORDNER+'index.json'+ANGEBOTE_V,{cache:'no-store'});
      if(!r.ok)throw Error('Die Muster-Angebote konnten nicht geladen werden.');
      musterAngebote=await r.json();
    }
    const liste=(musterAngebote.angebote||[]).filter(a=>a.ve===aktuell.lv.ve);
    if(!liste.length)throw Error('Zu diesem LV gibt es keine Muster-Angebote.');
    for(const a of liste){
      const r=await fetch(ANGEBOTE_ORDNER+encodeURIComponent(a.datei)+ANGEBOTE_V,{cache:'no-store'});
      if(!r.ok)throw Error('Das Muster-Angebot '+a.datei+' fehlt.');
      nimmAngebot(a.datei,await r.text());
    }
    ordne();
    meldung={text:liste.length+' Muster-Angebote geladen. '+(musterAngebote.hinweis||'')};
  }catch(e){meldung={text:e.message||'Die Muster-Angebote konnten nicht geladen werden.',att:true}}
  zeichne();
}
function exportPreisspiegel(){
  if(!X?.xlsx||!aktuell?.angebote?.length){meldung={text:'Der Export ist gerade nicht verfügbar.',att:true};zeichne();return}
  const ps=preisspiegelJetzt(),p=aktuell.lv.projekt||aktuell.info?.projekt||{};
  const blatt=P.blatt(ps,{projekt:[p.nummer,p.name].filter(Boolean).join(' · '),stand:deDatum(heute())});
  // Umlaute umschreiben: Chromium ohne Fenster nennt einen Download mit Umlauten sonst «download».
  const name=('Preisspiegel_'+(aktuell.lv.ve?'VE'+aktuell.lv.ve+'_':'')+String(aktuell.lv.titel||'LV')+'_'+heute())
    .replace(/[ÄÖÜäöüß]/g,c=>({Ä:'Ae',Ö:'Oe',Ü:'Ue',ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^\w.-]+/g,'_')+'.xlsx';
  laden(new Blob([X.xlsx(blatt)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),name);
}
function zeichnePreisspiegel(){
  const {lv,quelle,info}=aktuell,angebote=aktuell.angebote||[],ps=preisspiegelJetzt(),n=angebote.length;
  root.classList.remove('ohne-preise');
  const kopf='Preisspiegel · '+(quelle==='muster'?'Muster · VE '+lv.ve:quelle==='projekt'?projektKopf():'Datei'+(info?.dateiname?' · '+info.dateiname:''));
  const aktionen=[
    '<button type="button" class="btn" data-act="zumlv">Zum LV</button>',
    quelle==='projekt'&&!kannBearbeiten?'':'<button type="button" class="btn btn-primary" data-act="angebote">Angebote öffnen …</button>',
    quelle==='muster'?'<button type="button" class="btn" data-act="musterangebote">Muster-Angebote laden</button>':'',
    n?'<button type="button" class="btn" data-act="pssicht" aria-pressed="'+(psSicht==='gp')+'">'+(psSicht==='gp'?'Einheitspreise zeigen':'Gesamtbeträge zeigen')+'</button>':'',
    n?'<button type="button" class="btn" data-act="psexcel">Excel</button>':'',
    n?'<button type="button" class="btn" data-act="drucken">Drucken</button>':'',
    '<button type="button" class="btn" data-act="vergabe">Vergabe</button>',
    hilfe('preisspiegel')
  ].join('');
  const intro=n?n+(n===1?' Angebot':' Angebote')+' · '+(psSicht==='gp'?'Gesamtbeträge':'Einheitspreise')+' netto, gerechnet mit den Mengen des LV · Stand '+deDatum(heute())
    :'Angebote der Bieter als GAEB-Datei (X84) öffnen, auch mehrere auf einmal'+(quelle==='muster'?', oder die Muster-Angebote laden':'')+'.';
  let inhalt='';
  if(!n)inhalt='<section class="card ps-leer"><h2>Noch keine Angebote</h2><p class="meta">Der Preisspiegel stellt die Einheitspreise der Bieter je Position nebeneinander, '+
    'rechnet mit den Mengen des LV nach und zeigt Prüfhinweise: fehlende oder Nullpreise, geänderte Mengen, Rechenfehler, Preise weit über oder unter dem Median, '+
    'Hinweise auf Mischkalkulation. Bis '+P.MAX_ANGEBOTE+' Angebote; jedes muss zu diesem LV passen (gleiche Ordnungszahlen).</p></section>';
  else{
    const warn=angebote.flatMap(a=>(a.warnungen||[]).map(w=>sichtbarerName(a)+': '+w));
    const proPos=ps.zeilen.filter(z=>z.typ==='position').flatMap(z=>z.werte.map((w,j)=>{const h=P.hinweise(w,z);return h.length?{z,b:ps.bieter[j],h}:null}).filter(Boolean));
    inhalt=(warn.length?'<section class="card lv-no-print ps-karte"><h2>Beim Lesen</h2><ul class="lv-liste">'+warn.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></section>':'')+
      bieterKarte(ps,angebote)+wahlKarte(ps)+'<section class="card tbl ps-tabelle">'+psTabelle(ps)+'</section>'+
      (proPos.length?'<section class="card ps-karte"><h2>Prüfhinweise je Position</h2><ul class="lv-liste">'+proPos.map(x=>'<li><strong>'+esc(x.z.oz)+'</strong> '+
        esc(x.z.kurztext)+' · '+esc(x.b.name)+': '+esc(x.h.join(', '))+'</li>').join('')+'</ul></section>':'');
  }
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">'+esc(intro)+(quelle==='projekt'?' <span class="meta lv-save" id="lvSave">'+esc(speicherText)+'</span>':'')+'</p></div><div class="kb-actions">'+aktionen+'</div></header>'+konfliktHtml()+meldungHtml()+inhalt+
    '<p class="meta" style="margin-top:12px">Prüfhinweise, keine Wertung. Gerechnet wird mit den Mengen des LV und den Einheitspreisen der Bieter; weicht ein Gesamtbetrag im Angebot ab, '+
    'gilt der Einheitspreis (nach dem Vorbild der VOB/A § 16c Abs. 2). Auffällig ist ab '+P.AB_DREI+' Preisen ein Einheitspreis mehr als '+P.GRENZE+' % über oder unter dem Median. '+
    'Einen Rang haben nur vollständige Angebote. '+(quelle==='projekt'?'Die Angebote speichert das Office mit der Vergabe.':'Nichts wird gespeichert.')+'</p></div>';
}
function bieterKarte(ps,angebote){
  return '<section class="card ps-karte ps-bieter"><h2>Angebote</h2><div class="ps-scroll"><table class="lv-mini ps-mini"><thead><tr><th>Rang</th><th>Bieter</th><th class="z">Geprüfte Summe netto</th>'+
    '<th class="z">Summe laut Angebot</th><th class="z">zum bepreisten LV</th><th>Prüfhinweise</th><th class="lv-no-print"><span class="ps-sr">Entfernen</span></th></tr></thead><tbody>'+
    ps.bieter.map((b,j)=>{
      const h=P.bieterHinweise(b);
      const weg=!imProjekt()||kannBearbeiten;
      return '<tr><td>'+(b.rang?esc(b.rang):'<span class="chip chip-mute">unvollständig</span>')+'</td>'+
        '<td><strong>'+esc(b.name)+'</strong><br><span class="meta">'+esc(angebote[j].datei)+'</span></td>'+
        '<td class="z">'+esc(L.euro(b.geprueftCent))+'</td><td class="z'+(b.summeAbweichend?' lv-abw':'')+'">'+esc(b.angebotCent===null?'–':L.euro(b.angebotCent))+'</td>'+
        '<td class="z">'+esc(b.abweichungLv===null?'–':P.prozentText(b.abweichungLv))+'</td>'+
        '<td>'+(h.length?'<ul class="ps-hinweise">'+h.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<span class="meta">keine</span>')+'</td>'+
        '<td class="lv-no-print">'+(weg?'<button type="button" class="btn ps-weg" data-entfernen="'+j+'" aria-label="Angebot '+esc(b.name)+' entfernen">Entfernen</button>':'')+'</td></tr>';
    }).join('')+'</tbody></table></div>'+
    (ps.lv.nettoCent!==null?'<p class="meta" style="margin-top:8px">Bepreistes LV: '+esc(L.euro(ps.lv.nettoCent))+' netto ('+esc(P.ohneText(ps))+').</p>':'')+'</section>';
}
/* Grund- und Wahlpositionen: was jede andere Ausführung bei jedem Bieter mehr oder weniger kostet als die gewählte, und wer dann vorn liegt.
   Hier wählt man; Summen, Reihenfolge und Unterlagen rechnen sofort damit. */
function wahlKarte(ps){
  if(!ps.wahl.length)return '';
  const darf=!imProjekt()||kannBearbeiten,betrag=c=>c===null?'<span class="meta">ohne Preis</span>':c===0n?'–':esc((c>0n?'+':'')+L.euro(c)),namen=l=>l.map(j=>ps.bieter[j].name).join(', '),mitLv=ps.wahl.some(g=>g.varianten.some(v=>v.lvCent!==null));
  return '<section class="card ps-karte ps-wahl"><h2>Grund- und Wahlpositionen</h2><p class="meta">Mehr oder weniger als die gewählte Ausführung, netto. In jeder Gruppe zählt eine.'+(P.wertung(ps).mitNachlass?' Das günstigste Angebot rechnet den Nachlass in Prozent mit, wie die Wertung.':'')+'</p><div class="ps-scroll"><table class="lv-mini"><thead><tr><th>Ausführung</th>'+(mitLv?'<th class="z">LV bepreist</th>':'')+
    ps.bieter.map(b=>'<th class="z">'+esc(b.name)+'</th>').join('')+'<th>Günstigstes Angebot damit</th></tr></thead>'+
    ps.wahl.map(g=>{const vorn=namen(g.varianten.find(v=>v.n===g.gewaehlt).vorn);return '<tbody>'+g.varianten.map(v=>{const an=v.n===g.gewaehlt,dann=namen(v.vorn);
      return '<tr'+(an?' class="an"':'')+'><td><label class="lv-wahl"><input type="radio" name="wahl-'+g.g+'" data-lv-waehlen="'+esc(v.id)+'"'+(an?' checked':'')+(darf?'':' disabled')+'> <span>'+esc(v.oz+' '+v.kurztext)+(v.n===0?' <span class="meta">Grundposition</span>':'')+'</span></label></td>'+(mitLv?'<td class="z">'+betrag(v.lvCent)+'</td>':'')+
        v.je.map(c=>'<td class="z">'+betrag(c)+'</td>').join('')+'<td>'+(dann?esc(dann)+(!an&&dann!==vorn?' <span class="chip chip-att">andere Reihenfolge</span>':''):'–')+'</td></tr>'}).join('')+'</tbody>'}).join('')+'</table></div></section>';
}
function psTabelle(ps){
  const gruppen=L.wahlgruppen(aktuell.lv);
  const gp=psSicht==='gp',n=ps.bieter.length,median=!gp;
  const kopf='<tr><th class="c-oz">OZ</th><th>Leistung</th><th class="c-menge">Menge</th><th class="c-eh">Einheit</th><th class="c-ep">LV bepreist</th>'+
    ps.bieter.map(b=>'<th class="c-ep ps-b">'+esc(b.name)+'<br><span class="ps-rang">'+(b.rang?'Rang '+b.rang:'unvollständig')+'</span></th>').join('')+
    (median?'<th class="c-ep">Median</th>':'')+'</tr>';
  const zeilen=ps.zeilen.map(z=>{
    if(z.typ==='titel')return '<tr class="lv-titel'+(z.tiefe?' lv-unter':'')+'"><td class="c-oz">'+esc(z.oz)+'</td><td colspan="'+(4+n+(median?1:0))+'">'+esc(z.titel)+'</td></tr>';
    const still=z.zaehlt===false,betrag=c=>c===null||c===undefined?'–':still?'('+L.euro(c)+')':L.euro(c);
    const zellen=z.werte.map(w=>{
      const h=P.hinweise(w,z);
      const wert=w.flags.includes('fehlt')?'fehlt':w.flags.includes('nichtAngeboten')?'nicht angeboten':w.epM===null?'ohne Preis':gp?betrag(w.gpCent):P.epText(w.epM);
      const min=!gp&&n>1&&w.epM!==null&&z.minM!==null&&w.epM===z.minM;
      return '<td class="c-ep'+(h.length?' ps-auff':'')+(min?' ps-min':'')+'"'+(h.length?' title="'+esc(h.join('; '))+'"':'')+'>'+esc(wert)+
        (h.length?'<span class="ps-mark" aria-hidden="true"> !</span>':'')+'</td>';
    }).join('');
    const chip=artChip(z,gruppen);
    return '<tr class="lv-pos'+(still?' lv-bedarf':'')+'"><td class="c-oz">'+esc(z.oz)+'</td><td class="c-text">'+esc(z.kurztext)+chip+'</td>'+
      '<td class="c-menge">'+esc(zahlDe(z.menge,3))+'</td><td class="c-eh">'+esc(z.einheit)+'</td>'+
      '<td class="c-ep ps-lv">'+esc(gp?betrag(z.lvGpCent):z.lvEpM===null?'–':P.epText(z.lvEpM))+'</td>'+zellen+
      (median?'<td class="c-ep ps-median">'+esc(z.medianM===null?'–':P.epText(z.medianM))+'</td>':'')+'</tr>';
  }).join('');
  const leer=median?'<td></td>':'';
  const fuss='<tfoot><tr><td></td><td colspan="3">Geprüfte Summe netto ('+esc(P.ohneText(ps))+')</td><td class="c-ep">'+esc(ps.lv.nettoCent===null?'–':L.euro(ps.lv.nettoCent))+'</td>'+
    ps.bieter.map(b=>'<td class="c-ep">'+esc(L.euro(b.geprueftCent))+'</td>').join('')+leer+'</tr>'+
    '<tr class="lv-fuss-leise"><td></td><td colspan="3">'+esc(P.lautAngebot(ps))+'</td><td></td>'+
    ps.bieter.map(b=>'<td class="c-ep'+(b.summeAbweichend?' lv-abw':'')+'">'+esc(b.angebotCent===null?'–':L.euro(b.angebotCent))+'</td>').join('')+leer+'</tr></tfoot>';
  return '<div class="ps-scroll"><table class="lv-tab ps-tab"><thead>'+kopf+'</thead><tbody>'+zeilen+'</tbody>'+fuss+'</table></div>';
}

// ---------- Vergabe abschließen ----------
function vergabeStart(){
  if(aktuell.vergabe){if(!aktuell.vergabe.termine)aktuell.vergabe.termine=D.termine(aktuell.vergabe.plan||null);return aktuell.vergabe}
  const plan=aktuell.quelle==='muster'?(muster.vergabeplan||[]).find(e=>e.ve===aktuell.lv.ve)||null:null;
  const pa=aktuell.quelle==='muster'?muster.projektangaben||{}:{};
  const p=aktuell.projekt;
  aktuell.vergabe={plan,angaben:{bauvorhaben:pa.bauvorhaben||(p?[p.number,p.name].filter(Boolean).join(' · '):'')||aktuell.info?.projekt?.name||'',
    bauherrschaft:{...(pa.bauherrschaft||{name:'',strasse:'',plz:'',ort:''})},
    verfahren:pa.verfahren||(imProjekt()?'Angebotsanfrage bei ausgewählten Firmen':''),nebenangebote:'mitHaupt'},termine:D.termine(plan),vorschlagDatei:'',begruendung:''};
  return aktuell.vergabe;
}
// Im Projekt: die Termine der Vergabeeinheit aus dem Vergabeterminplan (Terminplan LPH 6) des Projekts, wenn es einen gibt
// und die Einheit darin vorkommt (Vorgänge veNN_…).
let termineAusPlan=null,terminplanVe=null;
async function sucheTerminplan(){
  termineAusPlan=null;
  try{
    if(!VG||!imProjekt()||!aktuell.lv.ve)return;
    const {data,error}=await sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',aktuell.doc.project_id).eq('phase','LPH6').eq('is_archived',false).order('updated_at',{ascending:false}).limit(3);
    if(error||!data?.length)return;
    const ve=String(aktuell.lv.ve).padStart(2,'0');
    for(const inst of data){
      const u=(VG.uebersicht(inst.state)||[]).find(x=>String(x.ve).padStart(2,'0')===ve);if(!u)continue;
      const schritt=k=>(inst.state.tasks||[]).find(t=>t?.ve===u.ve&&t.schritt===k)||{};
      termineAusPlan={ve:u.ve,titel:u.titel,gewerke:u.gewerke,freigabe:schritt('freigabe').end||'',versand:u.versand||'',angebotsabgabe:u.angebotsabgabe||'',
        pruefungBis:schritt('wertung').end||'',vorschlag:u.vorschlag||'',vergabeentscheidung:schritt('vergabeentscheidung').end||'',auftrag:u.auftrag||'',
        bedarf:u.bedarf||'',bindefristKT:u.bindefristKT,entscheidungen:u.entscheidungen||[],entwurf:inst.state?.project?.entwurf===true};
      break;
    }
  }catch(e){console.warn('Vergabeterminplan',e)}
  if(termineAusPlan&&ansicht==='vergabe')planeNeuZeichnen();
}
// Die Termine kamen aus dem Vergabeterminplan, und der hat sich seitdem geändert, etwa weil er dem Bauzeitenplan folgt (23.12.2026). Wer hier
// selbst einen anderen Tag eingetragen hat, hört davon nichts: Verglichen wird der Plan mit dem Plan.
function planGeaendert(v){
  if(!termineAusPlan||!v?.plan)return [];
  const l=[['versand','Versand'],['angebotsabgabe','Angebotsfrist'],['vorschlag','Vergabevorschlag'],['vergabeentscheidung','Entscheidung'],['auftrag','Auftrag']].filter(([k])=>v.plan[k]&&termineAusPlan[k]&&v.plan[k]!==termineAusPlan[k]).map(([k,n])=>n+' am '+deDatum(termineAusPlan[k])+' statt am '+deDatum(v.plan[k]));
  return l.length?['Im Vergabeterminplan stehen inzwischen andere Termine: '+l.join(', ')+'.'+(imProjekt()&&kannBearbeiten?' «Termine aus dem Vergabeterminplan» übernimmt sie.':'')]:[];
}
function uebernimmTerminplan(){
  if(!termineAusPlan)return;
  leseFormular();
  const v=aktuell.vergabe,neu=D.termine(termineAusPlan);
  v.plan=Object.fromEntries(Object.entries(termineAusPlan).filter(([,w])=>typeof w==='string'));
  // Aus dem Entwurf (20.12.2026): die Termine sind geplant, aber noch nicht freigegeben; das zeigt die Überschrift.
  if(termineAusPlan.entwurf)v.plan.stand='Entwurf';
  for(const [k,w] of Object.entries(neu))if(w&&k!=='uhrzeit')v.termine[k]=w;
  geaendert();meldung={text:'Termine aus dem '+(termineAusPlan.entwurf?'Entwurf des Vergabeterminplans':'Vergabeterminplan')+' übernommen (VE '+termineAusPlan.ve+'). Ausführung von und bis bitte aus dem Bauzeitenplan eintragen.'};zeichne();
}
const TERMINE=[['versand','Versand'],['angebotsfrist','Angebotsfrist'],['uhrzeit','Uhrzeit'],['fragenBis','Fragen bis'],['bindefrist','Bindefrist bis'],
  ['vorschlag','Vergabevorschlag'],['entscheidung','Entscheidung bis'],['auftrag','Auftrag am'],['ausfuehrungVon','Ausführung von'],['ausfuehrungBis','Ausführung bis']];
function leseFormular(){
  const f=root.querySelector('#vgForm');if(!f||!aktuell?.vergabe||imProjekt()&&!kannBearbeiten)return;
  const v=aktuell.vergabe,d=new FormData(f),w=k=>String(d.get(k)??'').trim();
  v.angaben={bauvorhaben:w('bauvorhaben'),bauherrschaft:{name:w('bh_name'),strasse:w('bh_strasse'),plz:w('bh_plz'),ort:w('bh_ort')},verfahren:w('verfahren'),nebenangebote:w('nebenangebote')||'mitHaupt'};
  for(const [k] of TERMINE)v.termine[k]=w('t_'+k);
  v.vorschlagDatei=w('vorschlag');v.begruendung=String(d.get('begruendung')??'');
}
function vergabeFall(){
  const v=aktuell.vergabe,j=aktuell.angebote.findIndex(a=>a.datei===v.vorschlagDatei);
  return {projekt:aktuell.lv.projekt||aktuell.info?.projekt||{},angaben:v.angaben,termine:v.termine,plan:v.plan,lv:aktuell.lv,
    ps:preisspiegelJetzt(),angebote:aktuell.angebote.map(a=>a.gaeb),vorschlag:j<0?null:j,begruendung:v.begruendung};
}
function wordLaden(dok,bieter=null){
  leseFormular();
  try{
    if(!X?.docx)throw Error('Der Export ist gerade nicht verfügbar.');
    const d=D.dokument(dok,vergabeFall(),{bieter});
    laden(new Blob([X.docx(d)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),d.datei);
    meldung={text:'«'+d.titel+'» erstellt ('+d.datei+').'};
  }catch(e){meldung={text:e.message||'Nicht erstellt.',att:true}}
  zeichne();
}
function auftragLaden(art){
  leseFormular();
  try{
    const fall=vergabeFall(),f=D.fehlt('auftrag',fall);
    if(f.length)throw Error('Für den Auftrag fehlt: '+f.join(', ')+'.');
    const b=fall.ps.bieter[fall.vorschlag],name=(t=>t.replace(/[ÄÖÜäöüß]/g,c=>({Ä:'Ae',Ö:'Oe',Ü:'Ue',ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^\w.-]+/g,'_'));
    if(art==='x86'){
      const xml=L.gaebSchreiben(D.auftragsLv(fall.lv,fall.ps,fall.vorschlag),{phase:'X86',datum:heute(),auftragsdatum:fall.termine.auftrag,projekt:fall.projekt,
        bieter:{...(fall.angebote[fall.vorschlag]?.bieter||{}),name:b.name},auftraggeber:fall.angaben.bauherrschaft});
      laden(new Blob([xml],{type:'application/xml'}),name('Auftrag_'+(fall.lv.ve?'VE'+fall.lv.ve+'_':'')+b.name)+'.X86');
      meldung={text:'Auftrags-LV (GAEB X86) für '+b.name+' erstellt.'};
    }else{
      laden(new Blob([X.xlsx(D.auftragspreise(fall,{stand:deDatum(heute())}))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),
        name('Auftragspreise_'+(fall.lv.ve?'VE'+fall.lv.ve+'_':'')+b.name)+'.xlsx');
      meldung={text:'Auftragspreise für '+b.name+' erstellt.'};
    }
  }catch(e){meldung={text:e.message||'Nicht erstellt.',att:true}}
  zeichne();
}
function zeichneVergabe(){
  const {lv,quelle,info}=aktuell,v=vergabeStart(),ps=preisspiegelJetzt(),fall=vergabeFall(),j=fall.vorschlag;
  if(quelle==='projekt'&&terminplanVe!==String(lv.ve||'')){terminplanVe=String(lv.ve||'');void sucheTerminplan()}
  const nurLesen=quelle==='projekt'&&!kannBearbeiten;
  root.classList.remove('ohne-preise');
  const ro=nurLesen?' readonly':'',aus=nurLesen?' disabled':'';
  const feld=(name,label,wert,{typ='text',breit=false}={})=>'<label class="vg-feld'+(breit?' breit':'')+'"><span>'+esc(label)+'</span><input type="'+typ+'" name="'+name+'" value="'+esc(wert||'')+'"'+ro+'></label>';
  const a=v.angaben,t=v.termine,bh=a.bauherrschaft||{};
  // Rang und Summe nach der Wertung: geprüfte Summe abzüglich eines Nachlasses in Prozent laut GAEB-Datei (vergabe-dokumente.js).
  const wt=D.wertung(ps);
  const wahl=ps.bieter.map((b,i)=>({b,i,w:wt.je.get(i),r:wt.rang.get(i)})).filter(x=>x.w).sort((x,y)=>x.r-y.r||x.i-y.i)
    .map(({b,i,w,r})=>'<option value="'+esc(aktuell.angebote[i].datei)+'"'+(aktuell.angebote[i].datei===v.vorschlagDatei?' selected':'')+'>Rang '+r+' · '+esc(b.name)+' · '+esc(L.euro(w.wertungCent))+
      (w.nachlassCent>0n?' nach '+esc(String(w.prozent).replace('.',','))+' % Nachlass':'')+'</option>').join('');
  const formular='<form id="vgForm" class="vg-form" autocomplete="off">'+
    '<fieldset><legend>Projekt</legend>'+feld('bauvorhaben','Bauvorhaben',a.bauvorhaben,{breit:true})+feld('bh_name','Bauherrschaft',bh.name)+feld('bh_strasse','Straße',bh.strasse)+
      feld('bh_plz','PLZ',bh.plz)+feld('bh_ort','Ort',bh.ort)+feld('verfahren','Verfahren',a.verfahren,{breit:true})+
      '<label class="vg-feld breit"><span>Nebenangebote</span><select name="nebenangebote"'+aus+'>'+Object.entries(D.NEBENANGEBOTE).map(([k,x])=>'<option value="'+k+'"'+(a.nebenangebote===k?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></fieldset>'+
    '<fieldset><legend>Termine'+(v.plan?(quelle==='projekt'?(v.plan.stand==='Entwurf'?' (aus dem Entwurf des Vergabeterminplans)':' (aus dem Vergabeterminplan des Projekts)'):' (aus dem Muster-Vergabeterminplan)'):'')+'</legend>'+TERMINE.map(([k,n])=>feld('t_'+k,n,t[k],{typ:k==='uhrzeit'?'text':'date'})).join('')+'</fieldset>'+
    '<fieldset><legend>Vorschlag</legend><label class="vg-feld breit"><span>Auftrag an</span><select name="vorschlag"'+aus+'><option value="">– bitte wählen –</option>'+wahl+'</select></label>'+
      '<label class="vg-feld breit"><span>Begründung'+(j!==null&&D.braucheBegruendung(ps,j)?' (nötig: nicht Rang 1 nach der Wertung oder mit Prüfhinweisen)':'')+'</span><textarea name="begruendung" rows="3"'+ro+'>'+esc(v.begruendung)+'</textarea></label></fieldset></form>';
  const hinweise=[...planGeaendert(v),...D.pruefe(fall)];
  const dok=(k,label)=>'<button type="button" class="btn" data-dok="'+k+'">'+esc(label)+'</button>';
  const gespraeche=ps.bieter.map((b,i)=>'<button type="button" class="btn" data-gespraech="'+i+'">'+esc(b.name)+'</button>').join('');
  const kk=j===null?null:D.kostenstand(lv,ps,j);
  const kosten=kk?'<table class="lv-mini"><thead><tr><th>KG</th><th class="z">Kostenberechnung</th><th class="z">Bepreistes LV</th><th class="z">Auftrag</th><th class="z">Abweichung</th></tr></thead><tbody>'+
    kk.zeilen.map(z=>'<tr><td>'+esc(z.kg)+'</td><td class="z">'+esc(z.vorgabeCent===null?'–':L.euro(z.vorgabeCent))+'</td><td class="z">'+esc(L.euro(z.lvCent))+'</td><td class="z">'+esc(L.euro(z.auftragCent))+'</td>'+
      '<td class="z'+(z.prozent!==null&&Math.abs(z.prozent)>=10?' lv-abw':'')+'">'+esc(z.abweichungCent===null?'–':L.euro(z.abweichungCent)+(z.prozent!==null?' ('+P.prozentText(z.prozent)+')':''))+'</td></tr>').join('')+
    // Nachlass laut Angebot: gilt für das ganze Angebot, darunter die Summe danach (wie im Vergabevorschlag).
    (()=>{const s=D.auftragssumme(ps,j);if(s.abzugCent<=0n||kk.summe.auftragCent===null)return '';const nach=kk.summe.auftragCent-s.abzugCent;
      const summe=kk.zeilen.length>1?'<tr><td>Summe</td><td class="z">'+esc(kk.summe.vorgabeCent===null?'–':L.euro(kk.summe.vorgabeCent))+'</td><td class="z">'+esc(L.euro(kk.summe.lvCent))+'</td><td class="z">'+esc(L.euro(kk.summe.auftragCent))+'</td>'+
        '<td class="z">'+esc(kk.summe.vorgabeCent===null?'–':L.euro(kk.summe.auftragCent-kk.summe.vorgabeCent))+'</td></tr>':'';
      return summe+'<tr><td>Nachlass</td><td class="z">–</td><td class="z">–</td><td class="z">'+esc(L.euro(-s.abzugCent))+'</td><td class="z">–</td></tr>'+
        '<tr><td>nach Nachlass</td><td class="z">'+esc(kk.summe.vorgabeCent===null?'–':L.euro(kk.summe.vorgabeCent))+'</td><td class="z">'+esc(L.euro(kk.summe.lvCent))+'</td><td class="z">'+esc(L.euro(nach))+'</td>'+
        '<td class="z">'+esc(kk.summe.vorgabeCent===null?'–':L.euro(nach-kk.summe.vorgabeCent))+'</td></tr>'})()+'</tbody></table>'
    :'<p class="meta">Nach der Wahl des Vorschlags: Kostenberechnung, bepreistes LV und Auftrag je Kostengruppe.</p>';
  const kopf=quelle==='projekt'?projektKopf():'Vergabe · '+(quelle==='muster'?'Muster · VE '+lv.ve:'Datei'+(info?.dateiname?' · '+info.dateiname:''));
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">Bürovorlagen der LPH 6 und 7 als Word, Auftrag und Kostenstand. '+(ps.bieter.length?ps.bieter.length+(ps.bieter.length===1?' Angebot':' Angebote')+' im Preisspiegel.':'Noch keine Angebote im Preisspiegel.')+
      (quelle==='projekt'?' <span class="meta lv-save" id="lvSave">'+esc(speicherText)+'</span>':'')+'</p></div>'+
    '<div class="kb-actions"><button type="button" class="btn" data-act="zumlv">Zum LV</button><button type="button" class="btn" data-act="preisspiegel">Preisspiegel'+(ps.bieter.length?' ('+ps.bieter.length+')':'')+'</button>'+
    (quelle==='muster'&&!ps.bieter.length?'<button type="button" class="btn" data-act="musterangebote">Muster-Angebote laden</button>':'')+
    (quelle==='projekt'&&kannBearbeiten&&termineAusPlan?'<button type="button" class="btn" data-act="terminplan">Termine aus dem Vergabeterminplan'+(termineAusPlan.entwurf?' (Entwurf)':'')+'</button>':'')+hilfe('vergabe')+'</div></header>'+konfliktHtml()+meldungHtml()+
    '<div class="vg-raster"><section class="card ps-karte"><h2>Angaben</h2>'+formular+
      (hinweise.length?'<ul class="lv-liste" style="margin-top:10px">'+hinweise.map(h=>'<li class="att">'+esc(h)+'</li>').join('')+'</ul>':'')+'</section>'+
    '<div><section class="card ps-karte"><h2>Bürovorlagen</h2><p class="meta" style="margin:0 0 10px">Word, aus den Angaben, dem LV und dem Preisspiegel; ein Dokument entsteht nur vollständig.</p>'+
      '<div class="vg-knoepfe">'+dok('aufforderung','Aufforderung zur Angebotsabgabe')+'</div>'+
      (ps.bieter.length?'<p class="meta vg-zeile">Bietergespräch, Leitfaden aus den Prüfhinweisen:</p><div class="vg-knoepfe">'+gespraeche+'</div>':'')+
      '<div class="vg-knoepfe">'+dok('vorschlag','Vergabevorschlag')+dok('vermerk','Vergabevermerk')+dok('auftrag','Auftragsschreiben')+dok('absagen','Absagen')+'</div></section>'+
    '<section class="card ps-karte"><h2>Auftrag und Kostenstand</h2>'+kosten+
      '<div class="vg-knoepfe" style="margin-top:10px"><button type="button" class="btn" data-act="x86">Auftrags-LV (GAEB X86)</button><button type="button" class="btn" data-act="auftragspreise">Auftragspreise (Excel)</button></div>'+
      (quelle==='projekt'?auftragZeile():'')+
      '<p class="meta" style="margin-top:8px">'+(quelle==='projekt'?'Im Kostenvergleich lässt sich der Auftrag je Teilleistung in die Kostenberechnung übernehmen (Herkunft «Angebot»); damit stehen die Preise im Datenpool.'
        :'In einer Vergabe im Projekt gehen die geprüften Beträge in den Kostenvergleich und der Vorschlag in die Entscheidungsliste.')+'</p></section>'+
      (quelle==='projekt'?projektKarte(ps,j):'')+'</div></div>'+
    '<p class="meta" style="margin-top:12px">Die Vorlagen bereiten vor; prüfen, entscheiden und unterschreiben bleiben bei Büro und Bauherrschaft. '+
    (quelle==='projekt'?(kannBearbeiten?'Die Angaben speichert das Office von selbst.':'Nur lesen: fortschreiben darf das Projektteam.'):'Nichts wird gespeichert.')+'</p></div>';
}

// ---------- Aus der Vergabe ins Projekt: Kostenvergleich und Entscheidungsliste ----------
let projektInfo=null;
const angeboteFuerBruecke=()=>aktuell.angebote.map(a=>({datei:a.datei,gaeb:a.gaeb}));
const listeUrl=()=>'./projektdokumente.html?projekt='+encodeURIComponent(aktuell.doc.project_id)+'&liste=entscheidungsliste';
async function ladeProjektInfo(){
  const v=aktuell.vergabe||{},info={kv:null,ent:null,auftrag:null};
  try{
    // Der Auftrag dieser Vergabe steht in der Kostenverfolgung.
    const {data:au}=await sb.from('office_auftraege').select('id,auftrag_cent,auftrag_am').eq('vergabe_id',aktuell.doc.id).eq('is_archived',false).limit(1);info.auftrag=au?.[0]||null;
    if(v.kostenvergleich){
      const {data}=await sb.from('office_kostenvergleiche').select('id,titel,updated_at,is_archived').eq('id',v.kostenvergleich).maybeSingle();
      info.kv=data||'fehlt';
    }
    if(v.entscheidung?.zeile){
      const {data:z}=await sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('id',v.entscheidung.zeile).maybeSingle();
      info.ent=z?{nr:z.nr,status:String(z.daten?.status||'vorbereitet'),entscheidung:String(z.daten?.entscheidung||'').slice(0,300)}:'fehlt';
    }
  }catch(e){console.warn('Vergabe im Projekt',e)}
  projektInfo=info;
  if(imProjekt()&&ansicht==='vergabe')planeNeuZeichnen();
}
// Der Weg in die Kostenverfolgung: «Auftrag erteilt» trägt dort Firma, Summe und Zahlungsbedingungen ein; danach steht hier, was beauftragt ist.
function auftragZeile(){
  if(!projektInfo)return '';const a=projektInfo.auftrag,da=a&&a.auftrag_cent!==null&&a.auftrag_cent!==undefined;
  return '<p class="vg-zeile" style="margin-top:12px">'+(da?'Beauftragt'+(a.auftrag_am?' am '+esc(deDatum(a.auftrag_am)):'')+' mit '+esc(L.euro(BigInt(a.auftrag_cent)))+' netto. ':'')+
    '<button type="button" class="btn'+(da||!kannBearbeiten?'':' btn-primary')+'" data-act="verfolgung">'+(da||!kannBearbeiten?'Kostenverfolgung':'Auftrag erteilt')+'</button></p>';
}
async function zurVerfolgung(){
  const a=projektInfo&&projektInfo.auftrag,neu=kannBearbeiten&&!(a&&a.auftrag_cent!==null&&a.auftrag_cent!==undefined);if(ansicht==='vergabe')leseFormular();
  if(kannBearbeiten)await speichernJetzt();const id=aktuell.doc.id,pid=aktuell.doc.project_id;
  if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'kostenverfolgung',vergabe:id,...(neu?{auftrag:true}:{})},location.origin);
  else location.href='./kostenverfolgung.html?projekt='+encodeURIComponent(pid)+'&vergabe='+encodeURIComponent(id)+(neu?'&auftrag=neu':'');
}
function projektKarte(ps,j){
  if(projektInfo===null){projektInfo=false;void ladeProjektInfo()}
  const info=projektInfo||{},v=aktuell.vergabe||{};
  const kv=info.kv&&info.kv!=='fehlt'?info.kv:null;
  const kvZeile=kv?'<p class="meta">Kostenvergleich: <a href="./kostenvergleich.html?id='+encodeURIComponent(kv.id)+'">'+esc(kv.titel)+'</a>'+
      (kv.updated_at?' · zuletzt geändert '+esc(deDatum(String(kv.updated_at).slice(0,10))):'')+'</p>'
    :info.kv==='fehlt'?'<p class="meta att">Der verknüpfte Kostenvergleich ist nicht mehr da; «In den Kostenvergleich übernehmen» legt einen neuen an.</p>'
    :'<p class="meta">Noch kein Kostenvergleich aus dieser Vergabe.</p>';
  const e=info.ent&&info.ent!=='fehlt'?info.ent:null;
  const nr=e?.nr||v.entscheidung?.nr?'E-'+String(e?.nr||v.entscheidung.nr).padStart(2,'0'):'';
  const entZeile=v.entscheidung?.zeile&&info.ent!=='fehlt'?'<p class="meta">Entscheidungsliste: '+esc(nr||'Zeile')+(e?' · '+esc(e.status)+(e.entscheidung?' · Entscheidung: '+esc(e.entscheidung):''):'')+
      ' · <a href="'+esc(listeUrl())+'">Liste öffnen</a></p>'
    :info.ent==='fehlt'?'<p class="meta att">Die Zeile in der Entscheidungsliste ist nicht mehr da; «Vorschlag in die Entscheidungsliste» legt sie neu an.</p>'
    :'<p class="meta">Der Vorschlag kommt als vorbereitete Entscheidung in die Entscheidungsliste; vorgelegt und entschieden wird dort mit der Bauherrschaft.</p>';
  const knoepfe=kannBearbeiten?'<div class="vg-knoepfe"><button type="button" class="btn" data-act="kv"'+(ps.bieter.length?'':' disabled')+'>'+(kv?'Kostenvergleich aktualisieren':'In den Kostenvergleich übernehmen')+'</button>'+
    '<button type="button" class="btn" data-act="entscheidung"'+(j===null?' disabled':'')+'>Vorschlag in die Entscheidungsliste</button></div>':'';
  return '<section class="card ps-karte vg-projekt"><h2>Im Projekt</h2>'+kvZeile+entZeile+knoepfe+'</section>';
}
// Kostenvergleich anlegen oder aktualisieren; vor dem Aktualisieren hält das Office dessen Stand fest.
function dialogKv(){
  leseFormular();
  if(!aktuell.angebote.length){meldung={text:'Noch keine Angebote im Preisspiegel.',att:true};zeichne();return}
  const vorhanden=!!aktuell.vergabe?.kostenvergleich&&projektInfo?.kv!=='fehlt';
  if(!vorhanden){void kvUebernehmen();return}
  dialog.innerHTML='<form class="dlg" method="dialog"><h2>Kostenvergleich aktualisieren?</h2><p>Die Beträge der Bieter aus dem Preisspiegel ersetzen die bisherigen aus dieser Vergabe. '+
    'Verknüpfungen mit der Kostenberechnung, Notizen, Übernahmen und eigene Bieter oder Zeilen bleiben. Vorher hält das Office den jetzigen Stand des Kostenvergleichs fest.</p>'+
    '<p class="meta att" id="lvKvFehler" hidden></p><div class="dlg-actions"><button type="button" class="btn" data-dlg="abbrechen">Abbrechen</button><button type="submit" class="btn btn-primary">Aktualisieren</button></div></form>';
  const f=dialog.querySelector('form');
  f.querySelector('[data-dlg="abbrechen"]').onclick=()=>dialog.close();
  f.onsubmit=async ev=>{ev.preventDefault();const k=f.querySelector('[type="submit"]');k.disabled=true;
    const ok=await kvUebernehmen(f.querySelector('#lvKvFehler'));if(ok)dialog.close();else k.disabled=false};
  dialog.showModal();
}
async function kvUebernehmen(fehlerFeld=null){
  const fehler=t=>{if(fehlerFeld){fehlerFeld.hidden=false;fehlerFeld.textContent=t}else{meldung={text:t,att:true};zeichne()}return false};
  if(laeuft||konflikt)return fehler('Erst speichern oder neu laden.');
  try{
    const v=aktuell.vergabe,ve=aktuell.lv.ve?'VE '+aktuell.lv.ve:'';
    let row=null;
    if(v.kostenvergleich){
      const {data,error}=await sb.from('office_kostenvergleiche').select('id,titel,state,server_revision,is_archived').eq('id',v.kostenvergleich).maybeSingle();
      if(error)throw error;
      row=data&&!data.is_archived?data:null;
    }
    const r=B.kostenvergleich({lv:aktuell.lv,ps:preisspiegelJetzt(),angebote:angeboteFuerBruecke(),vergabe:v,vorhanden:row?.state||null,heute:heute()});
    if(row){
      const {error:ve1}=await sb.from('office_kostenvergleich_versions').insert({vergleich_id:row.id,label:('Vor der Übernahme aus der Vergabe '+ve+' · '+deDatum(heute())).replace(/\s+/g,' ').slice(0,160),
        state:row.state,server_revision:row.server_revision,created_by:nutzer.id});
      if(ve1)throw Error('Der Stand des Kostenvergleichs ließ sich nicht festhalten'+(ve1.message?': '+ve1.message:'.'));
      const {data,error}=await sb.from('office_kostenvergleiche').update({state:r.state}).eq('id',row.id).eq('server_revision',row.server_revision).select('id,titel,updated_at');
      if(error)throw error;
      if(!data||data.length!==1)return fehler('Der Kostenvergleich wurde gerade an anderer Stelle geändert; bitte noch einmal übernehmen.');
      projektInfo={...(projektInfo||{}),kv:data[0]};
    }else{
      const {data,error}=await sb.from('office_kostenvergleiche').insert({project_id:aktuell.doc.project_id,titel:r.state.titel,owner_id:nutzer.id,state:r.state}).select('id,titel,updated_at').single();
      if(error||!data?.id)throw Error('Der Kostenvergleich ließ sich nicht anlegen'+(error?.message?': '+error.message:'.'));
      v.kostenvergleich=data.id;projektInfo={...(projektInfo||{}),kv:data};
      geaendert();await speichernJetzt();
    }
    const n=r.bieter.filter(Boolean).length,z=r.state.zeilen.filter(x=>/^lv/.test(x.id)).length;
    meldung={text:'Kostenvergleich «'+r.state.titel+'» '+(row?'aktualisiert':'angelegt')+': '+n+(n===1?' Bieter, ':' Bieter, ')+z+(z===1?' Teilleistung':' Teilleistungen')+
      ' mit den geprüften Beträgen netto.'+(r.hinweise.length?' '+r.hinweise.join(' '):''),att:r.hinweise.length>0};
    zeichne();return true;
  }catch(e){console.error('Kostenvergleich',e);return fehler(e?.message||'Der Kostenvergleich ließ sich nicht übernehmen.')}
}
// Der Vorschlag der Vergabe als Zeile «vorbereitet» in die Entscheidungsliste, wie «+ Entscheidung» dort (nie als
// Entscheidung: vorlegen und entscheiden bleiben in der Liste). Fehlt die Liste, entsteht sie leer, wie «Leer anlegen»;
// steht dieselbe Frage schon da (als Zeile oder als offener Vorschlag), nichts Neues.
async function entscheidungVorschlagen(){
  leseFormular();
  try{
    const fall=vergabeFall(),f=D.fehlt('vorschlag',fall);
    if(f.length)throw Error('Für den Vorschlag fehlt: '+f.join(', ')+'.');
    const e=B.entscheidung({lv:aktuell.lv,ps:fall.ps,angebote:angeboteFuerBruecke(),vergabe:aktuell.vergabe,vergabeId:aktuell.doc.id,heute:heute(),
      begruendungNoetig:D.braucheBegruendung(fall.ps,fall.vorschlag)});
    const pid=aktuell.doc.project_id;
    let {data:dok,error}=await sb.from('office_projektdokumente').select('id').eq('project_id',pid).eq('art','entscheidungsliste').maybeSingle();
    if(error)throw error;
    if(!dok){
      const neu=await sb.from('office_projektdokumente').insert({project_id:pid,art:'entscheidungsliste',owner_id:nutzer.id,meta:{}}).select('id').single();
      dok=neu.data;
      if(!dok){const nochmal=await sb.from('office_projektdokumente').select('id').eq('project_id',pid).eq('art','entscheidungsliste').maybeSingle();dok=nochmal.data}
      if(!dok)throw Error('Die Entscheidungsliste des Projekts ließ sich nicht anlegen'+(neu.error?.message?': '+neu.error.message:'.'));
    }
    const [zeilen,offene]=await Promise.all([
      sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',dok.id).limit(1000),
      sb.from('office_projektdokument_vorschlaege').select('id,daten,status,art').eq('dokument_id',dok.id).eq('status','offen').limit(500)]);
    if(zeilen.error||offene.error)throw zeilen.error||offene.error;
    const da=(zeilen.data||[]).find(z=>B.gleicheFrage(z.daten?.frage,e.daten.frage));
    if(da)throw Error('Diese Frage steht schon in der Entscheidungsliste (E-'+String(da.nr).padStart(2,'0')+').');
    const offen=(offene.data||[]).find(x=>x.art==='neu'&&B.gleicheFrage(x.daten?.frage,e.daten.frage));
    if(offen)throw Error('Ein Vorschlag mit dieser Frage ist in der Entscheidungsliste noch offen: dort übernehmen oder verwerfen.');
    const {data:z,error:fz}=await sb.from('office_projektdokument_zeilen').insert({dokument_id:dok.id,daten:{...e.daten,fundstelle:e.fundstelle},created_by:nutzer.id})
      .select('id,nr').single();
    if(fz||!z?.id)throw Error('Die Zeile ließ sich nicht anlegen'+(fz?.message?': '+fz.message:'.'));
    aktuell.vergabe.entscheidung={zeile:z.id,dokument:dok.id,...(Number(z.nr)>0?{nr:Number(z.nr)}:{})};
    projektInfo={...(projektInfo||{}),ent:{nr:z.nr,status:'vorbereitet',entscheidung:''}};
    geaendert();await speichernJetzt();
    meldung={text:'In der Entscheidungsliste: E-'+String(z.nr).padStart(2,'0')+' «'+e.daten.thema+'», vorbereitet, '+e.daten.optionen.length+(e.daten.optionen.length===1?' Option':' Optionen')+
      ', Empfehlung '+e.daten.empfehlung+'. Vorlegen und entscheiden in der Liste mit der Bauherrschaft.'};
  }catch(e){meldung={text:e?.message||'Der Vorschlag ließ sich nicht anlegen.',att:true}}
  zeichne();
}

// ---------- Export und Datei ----------
function laden(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
function herunterladen(phase){
  const lv=aktuell?.lv;if(!lv)return;
  try{
    const xml=L.gaebSchreiben(lv,{phase,datum:heute()});
    // Umlaute umschreiben wie bei Preisspiegel und Auftrag («Außentüren» → «Aussentueren»), sonst bleiben nur Bruchstücke.
    const teil=t=>String(t||'').replace(/[ÄÖÜäöüß]/g,c=>({Ä:'Ae',Ö:'Oe',Ü:'Ue',ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^\w]+/g,'-').replace(/^-|-$/g,'');
    const name=(teil(lv.projekt?.nummer)||'LV')+'_VE'+teil(lv.ve)+'_'+(teil(lv.titel)||'LV')+'.'+phase;
    laden(new Blob([xml],{type:'application/xml'}),name);
  }catch(e){void window.TBA_FENSTER.hinweis('Die GAEB-Datei ließ sich nicht schreiben.',{text:e.message||''})}
}
// Kodierung aus der XML-Deklaration (GAEB-Dateien älterer Programme sind oft ISO-8859-1).
function dekodiere(buf){
  const kopf=new TextDecoder('latin1').decode(buf.slice(0,200));
  const enc=(kopf.match(/encoding\s*=\s*["']([\w-]+)["']/i)||[])[1]||'utf-8';
  try{return new TextDecoder(enc).decode(buf)}catch{return new TextDecoder('utf-8').decode(buf)}
}
async function oeffneDatei(f){
  if(!f)return;
  if(f.size>40*1024*1024){void window.TBA_FENSTER.hinweis('Die Datei ist größer als 40 MB.');return}
  try{
    const g=L.gaebLesen(dekodiere(new Uint8Array(await f.arrayBuffer())));
    // Rechnerische Prüfung (L7.REP.1): Gesamtbetrag des Bieters gegen Menge × Einheitspreis.
    const r=L.rechne(g.lv),rechnerisch=[];
    for(const {position:p,oz} of L.allePositionen(g.lv)){
      if(p.gp===undefined||p.gp===null)continue;
      const x=r.positionen.get(p.id),angebot=L.skaliert(p.gp,2);
      if(x?.gpCent!==null&&x?.gpCent!==undefined&&angebot!==x.gpCent)
        rechnerisch.push('Position '+oz+': Gesamtbetrag im Angebot '+L.euro(angebot)+', gerechnet '+L.euro(x.gpCent)+'.');
    }
    if(g.summe!==null&&g.summe!==undefined&&L.skaliert(g.summe,2)!==r.nettoCent)
      rechnerisch.push('Summe im Angebot '+L.euro(L.skaliert(g.summe,2))+', gerechnet '+L.euro(r.nettoCent)+'.'+(g.phase==='X84'?' Welche Positionen nur Bedarf oder Wahl sind, steht nicht im Angebot; im Preisspiegel rechnet das Office mit dem LV.':''));
    aktuell={lv:g.lv,quelle:'datei',angebote:[],info:{dateiname:f.name,phase:g.phase,version:g.version,projekt:g.projekt,bieter:g.bieter,warnungen:g.warnungen,rechnerisch}};
    ansicht='lv';meldung=null;offen.clear();zeichne();
  }catch(e){void window.TBA_FENSTER.hinweis('Die Datei ließ sich nicht lesen.',{text:String(e.message||e)})}
  finally{datei.value=''}
}

root.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act],[data-lang],[data-muster],[data-entfernen],[data-dok],[data-gespraech],[data-lv],[data-lv-weg],[data-lv-pos-neu],[data-lv-unter-neu],[data-lv-pos-weg],[data-lv-wahl-neu],button[data-lv-waehlen],[data-lv-titel-weg],[data-lv-vorgabe-weg],[data-zurueck],[data-schnittstellen]');if(!b)return;
  if(b.dataset.schnittstellen){if(S)void schnittstellenLaden(b.dataset.schnittstellen);return}
  if(imProjekt()&&bearbeiten&&kannBearbeiten&&lvAktion(b))return;
  if(b.dataset.zurueck){if(kannBearbeiten)standZurueck(b.dataset.zurueck);return}
  if(b.dataset.dok){wordLaden(b.dataset.dok);return}
  if(b.dataset.gespraech!==undefined){wordLaden('bietergespraech',Number(b.dataset.gespraech));return}
  if(b.dataset.entfernen!==undefined){
    const j=Number(b.dataset.entfernen),a=aktuell?.angebote?.[j];
    if(a){aktuell.angebote.splice(j,1);ordne();geaendert();meldung={text:'Angebot «'+sichtbarerName(a)+'» entfernt.'};zeichne()}
    return;
  }
  if(b.dataset.muster){ev.preventDefault();const lv=muster.lvs.find(x=>x.ve===b.dataset.muster);if(lv){history.replaceState(null,'','./lv.html?muster='+encodeURIComponent(lv.ve));zeigeMuster(lv)}return}
  if(b.dataset.lang){const id=b.dataset.lang;if(offen.has(id))offen.delete(id);else offen.add(id);zeichne();return}
  const act=b.dataset.act;
  if(act==='liste'){void (async()=>{await speichernJetzt();history.replaceState(null,'','./lv.html');await ladeMitglied();await liste()})();return}
  if(act==='neu'){dialogNeu();return}
  if(act==='insprojekt'){dialogNeu({grundlage:'muster:'+aktuell.lv.ve});return}
  if(act==='bearbeiten'){bearbeiten=!bearbeiten;meldung=null;zeichne();return}
  if(act==='stand'){dialogStand();return}
  if(act==='im-modell'){window.TBA_MODELL_VERWEIS.oeffne(aktuell.doc.project_id,{gewerk:aktuell.lv.gewerke[0]});return}
  if(act==='neuladen'){ausstehend=false;clearTimeout(speichernTimer);location.reload();return}
  if(act==='preisspiegel'||act==='zumlv'||act==='vergabe'){if(ansicht==='vergabe')leseFormular();zeige(act==='zumlv'?'lv':act);return}
  if(act==='x86'||act==='auftragspreise'){auftragLaden(act);return}
  if(act==='terminplan'){uebernimmTerminplan();return}
  if(act==='kv'){if(kannBearbeiten)dialogKv();return}
  if(act==='entscheidung'){if(kannBearbeiten)void entscheidungVorschlagen();return}
  if(act==='verfolgung'){void zurVerfolgung();return}
  if(act==='angebote'){angeboteFeld.click();return}
  if(act==='musterangebote'){if(ansicht==='vergabe')leseFormular();void ladeMusterAngebote();return}
  if(act==='pssicht'){psSicht=psSicht==='gp'?'ep':'gp';zeichne();return}
  if(act==='psexcel'){exportPreisspiegel();return}
  if(act==='datei'){datei.click();return}
  if(act==='x83'||act==='x81'){herunterladen(act.toUpperCase());return}
  if(act==='preise'){ohnePreise=!ohnePreise;zeichne();return}
  if(act==='drucken'){window.print();return}
});
datei.addEventListener('change',()=>void oeffneDatei(datei.files?.[0]));
angeboteFeld.addEventListener('change',()=>void angeboteOeffnen(angeboteFeld.files));
// Vergabe: Eingaben merken; die Wahl des Vorschlags zeichnet neu (Kostenstand, Begründung).
root.addEventListener('input',ev=>{
  if(ev.target.closest?.('#vgForm')){leseFormular();geaendert();return}
  if(!imProjekt()||!bearbeiten||!kannBearbeiten)return;
  if(ev.target.matches?.('[data-lv-zeile]')){zeileAusFeld(ev.target,false);return}
  if(ev.target.matches?.('[data-lv-kopf],[data-lv-titel],[data-lv-pos],[data-lv-vorgabe],[data-lv-kg-alt],[data-lv-herkunft]'))lvEingabe(ev.target);
});
root.addEventListener('change',ev=>{
  if(ev.target.dataset?.lvWaehlen){const id=ev.target.dataset.lvWaehlen;lvAktion(ev.target);root.querySelector('input[data-lv-waehlen="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});return}
  if(ev.target.name==='vorschlag'&&ev.target.closest('#vgForm')){leseFormular();geaendert();zeichne();return}
  if(!imProjekt()||!bearbeiten||!kannBearbeiten)return;
  if(ev.target.matches?.('[data-lv-zeile]')){zeileAusFeld(ev.target,true);planeNeuZeichnen();return}
  if(ev.target.matches?.('[data-lv-kopf],[data-lv-titel],[data-lv-pos],[data-lv-vorgabe],[data-lv-kg-alt],[data-lv-herkunft]')){lvEingabe(ev.target,true);planeNeuZeichnen()}
});
W?.binde(root);
root.addEventListener('paste',ev=>{
  const el=ev.target,f=el.dataset?.lvZeile&&imProjekt()&&bearbeiten&&kannBearbeiten?V.findePosition(aktuell.lv,el.dataset.lvZeile):null;if(!f)return;
  const x=W.einfuegen(W.von(f.p,'menge'),Number(el.dataset.i),ev.clipboardData?.getData('text/plain'),{R,stellen:3,leer:!el.value.trim()});if(!x)return;
  ev.preventDefault();el.value=el.defaultValue;meldung={text:x.meldung};W.setze(f.p,'menge',x.weg);mengeAusZeilen(f.p);geaendert();zeichne();
});
// Enter geht von der Bezeichnung zur Rechnung und von dort in die nächste Zeile; nach der letzten kommt eine neue.
root.addEventListener('keydown',ev=>{
  const el=ev.target,id=el.dataset?.lvZeile;if(!id||ev.key!=='Enter'||ev.isComposing)return;ev.preventDefault();
  const i=Number(el.dataset.i),leer=!el.value.trim(),s=el.dataset.s;el.blur();const f=V.findePosition(aktuell.lv,id);if(!f)return;
  if(entwurf?.key==='zeile|'+id+'|'+i&&s==='formel'){fokusZeile(id,i,'formel');return}
  if(s==='text'){fokusZeile(id,i,'formel');return}
  const weg=W.von(f.p,'menge');if(i===weg.length-1){if(leer)return;W.setze(f.p,'menge',W.tun('zeile',weg).weg);geaendert();planeNeuZeichnen()}
  fokusZeile(id,i+1,'text');
});
void start();
})();
