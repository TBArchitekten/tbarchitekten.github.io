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
   Rechnen und GAEB: lv-kern.js. Nichts wird gespeichert; geöffnete Dateien bleiben in diesem Browserfenster. */
(()=>{
'use strict';
const L=window.TBA_LV,P=window.TBA_PREISSPIEGEL,D=window.TBA_VERGABE_DOKUMENTE,X=window.TBA_PROJEKTDOKUMENTE_EXPORT,OFFICE=window.TBA_OFFICE_CONFIG;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const root=document.getElementById('lv'),datei=document.getElementById('lvDatei'),angeboteFeld=document.getElementById('lvAngebote');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MUSTER_URL='./app/data/lv-muster-v0.1.json?v=3',ANGEBOTE_ORDNER='./app/data/lv-muster-angebote/',ANGEBOTE_V='?v=1';
const heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const deDatum=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
const zahlDe=(t,stellen)=>{const v=L.dezimal(t);if(v===null||v===undefined)return '';
  return new Intl.NumberFormat('de-DE',{minimumFractionDigits:stellen===3?0:2,maximumFractionDigits:stellen}).format(Number(v))};
const euro=c=>c===null||c===undefined?'–':L.euro(c);

let muster=null,musterAngebote=null,aktuell=null,ohnePreise=false,ansicht='lv',psSicht='ep',meldung=null;
const offen=new Set();

async function start(){
  if(!L||!P||!D){root.innerHTML='<div class="kb-wrap"><p class="meta">Das Modul des LV fehlt.</p></div>';return}
  try{
    const s=sb?(await sb.auth.getSession()).data?.session:null;
    if(!s){root.innerHTML='<div class="kb-wrap"><p class="meta">Bitte zuerst im <a href="./">Office anmelden</a>.</p></div>';return}
    const r=await fetch(MUSTER_URL,{cache:'no-store'});
    if(!r.ok)throw Error('Die Muster-LVs konnten nicht geladen werden.');
    muster=await r.json();
    if(!Array.isArray(muster?.lvs))throw Error('Die Muster-LVs sind fehlerhaft.');
  }catch(e){root.innerHTML='<div class="kb-wrap"><p class="meta">'+esc(e.message||'Fehler beim Laden.')+'</p></div>';return}
  const q=new URLSearchParams(location.search),ve=q.get('muster');
  const lv=ve&&muster.lvs.find(x=>x.ve===ve);
  if(!lv){liste();return}
  zeigeMuster(lv);
  // lv.html?muster=05&preisspiegel öffnet den Preisspiegel, …&vergabe die Vergabe; «=muster» lädt dazu die Muster-Angebote.
  const ziel=q.has('vergabe')?'vergabe':q.has('preisspiegel')?'preisspiegel':'';
  if(ziel){ansicht=ziel;zeichne();if(q.get(ziel)==='muster')await ladeMusterAngebote()}
}
// Ansicht wechseln; beim Muster steht die Ansicht in der Adresse.
function zeige(neu){
  ansicht=neu;meldung=null;
  if(aktuell?.quelle==='muster')history.replaceState(null,'','./lv.html?muster='+encodeURIComponent(aktuell.lv.ve)+(neu==='lv'?'':'&'+neu));
  zeichne();
}
const zurueck=()=>IM_REITER?'':'<a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a>';
const meldungHtml=()=>meldung?'<p class="ps-meldung'+(meldung.att?' att':'')+'" role="status">'+esc(meldung.text)+'</p>':'';

// ---------- Übersicht ----------
function liste(){
  aktuell=null;ansicht='lv';meldung=null;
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
    '<div class="kb-actions"><button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button></div></header>'+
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

// ---------- Ein LV ----------
function zeigeMuster(lv){aktuell={lv,quelle:'muster',angebote:[]};ansicht='lv';meldung=null;offen.clear();zeichne()}
function zeichne(){
  if(ansicht==='preisspiegel'){zeichnePreisspiegel();return}
  if(ansicht==='vergabe'){zeichneVergabe();return}
  const {lv,quelle,info}=aktuell,istAngebot=quelle==='datei'&&info?.phase==='X84';
  const r=L.rechne(lv),probleme=istAngebot?[]:L.pruefen(lv);
  const kk=lv.kostenvorgaben?L.kostenkontrolle(lv,lv.kostenvorgaben):[];
  const kopf=quelle==='muster'?'Muster · VE '+lv.ve:'Datei · '+(info.phase||'GAEB')+(info.version?' · DA XML '+info.version:'');
  const meta=quelle==='muster'
    ?['Stand '+deDatum(lv.stand),(lv.gewerke||[]).length?'Gewerk '+lv.gewerke.join(', '):'',lv.stlb?.length?'STLB-Bau LB '+lv.stlb.join(', '):''].filter(Boolean).join(' · ')
    :[info.dateiname,info.projekt?.name,info.bieter?.name?'Bieter: '+info.bieter.name:''].filter(Boolean).join(' · ');
  const aktionen=[
    '<button type="button" class="btn" data-act="liste">Alle LVs</button>',
    '<button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button>',
    quelle==='muster'?'<button type="button" class="btn btn-primary" data-act="x83">GAEB X83 (Angebotsaufforderung)</button>':'',
    quelle==='muster'?'<button type="button" class="btn" data-act="x81">GAEB X81</button>':'',
    istAngebot?'':'<button type="button" class="btn" data-act="preisspiegel">Preisspiegel'+(aktuell.angebote?.length?' ('+aktuell.angebote.length+')':'')+'</button>',
    istAngebot?'':'<button type="button" class="btn" data-act="vergabe">Vergabe</button>',
    '<button type="button" class="btn" data-act="preise" aria-pressed="'+ohnePreise+'">'+(ohnePreise?'Mit Preisen zeigen':'Ohne Preise zeigen')+'</button>',
    '<button type="button" class="btn" data-act="drucken">Drucken</button>'
  ].join('');
  const karten=[];
  if(quelle==='datei'&&(info.warnungen?.length||info.rechnerisch?.length))
    karten.push('<section class="card lv-no-print"><h2>Beim Lesen</h2><ul class="lv-liste">'+
      [...(info.warnungen||[]).map(w=>'<li>'+esc(w)+'</li>'),...(info.rechnerisch||[]).map(w=>'<li class="att">'+esc(w)+'</li>')].join('')+'</ul></section>');
  if(probleme.length)karten.push('<section class="card lv-no-print"><h2>Prüfung des LV</h2><ul class="lv-liste">'+
    probleme.slice(0,30).map(p=>'<li class="'+(p.schwere==='fehler'?'att':'')+'">'+esc(p.text)+'</li>').join('')+'</ul></section>');
  if(kk.length)karten.push('<section class="card lv-nur-preis"><h2>Kostenkontrolle</h2><table class="lv-mini"><thead><tr><th>KG</th><th class="z">LV bepreist</th><th class="z">Vorgabe</th><th class="z">Abweichung</th></tr></thead><tbody>'+
    kk.map(k=>'<tr><td>'+esc(k.kg)+'</td><td class="z">'+esc(euro(k.lvCent))+'</td><td class="z">'+esc(euro(k.vorgabeCent))+'</td><td class="z'+(k.prozent!==null&&Math.abs(k.prozent)>=10?' lv-abw':'')+'">'+
      esc(k.abweichungCent===null?'–':euro(k.abweichungCent)+(k.prozent!==null?' ('+String(k.prozent).replace('.',',').replace('-','−')+' %)':''))+'</td></tr>').join('')+'</tbody></table>'+
    '<p class="meta" style="margin-top:8px">Bepreistes LV (ohne Bedarfspositionen) gegen die Vorgaben der Kostenberechnung je Kostengruppe (HOAI LPH 6 e).</p></section>');
  if(lv.vorbemerkungen)karten.push('<section class="card"><h2>Vorbemerkungen</h2><p class="lv-vorbem">'+esc(lv.vorbemerkungen)+'</p></section>');
  root.classList.toggle('ohne-preise',ohnePreise);
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">'+esc(meta)+'</p></div><div class="kb-actions">'+aktionen+'</div></header>'+
    (karten.length?'<div class="lv-karten">'+karten.join('')+'</div>':'')+
    '<section class="card tbl">'+tabelle(lv,r,quelle==='datei'?info:null)+'</section>'+
    '<p class="meta" style="margin-top:12px">'+(quelle==='muster'?esc(muster.hinweis||''):'Gelesen aus der Datei; nichts wird gespeichert.')+'</p></div>';
}
function tabelle(lv,r,info){
  const zeilen=[];
  const titel=(b,tiefe,pfad)=>{
    const oz=[...pfad,b.oz].join('.');
    // Ein Titel nur mit Bedarfspositionen: deren Summe in Klammern (sie zählt nicht zur Summe des LV).
    const summe=r.bereiche.get(b.id)||0n,bedarf=r.bereicheBedarf?.get(b.id)||0n;
    zeilen.push('<tr class="lv-titel'+(tiefe?' lv-unter':'')+'"><td class="c-oz">'+esc(oz)+'</td><td colspan="4">'+esc(b.titel||'')+'</td><td class="c-gp">'+
      esc(summe===0n&&bedarf>0n?'('+euro(bedarf)+')':euro(summe))+'</td></tr>');
    for(const u of b.bereiche||[])titel(u,tiefe+1,[...pfad,b.oz]);
    for(const p of b.positionen||[]){
      const x=r.positionen.get(p.id)||{},pz=oz+'.'+p.oz,art=p.art||'normal',auf=offen.has(p.id);
      const chip=art==='bedarf'?'<span class="chip chip-mute lv-art">Bedarf</span>':art==='pauschal'?'<span class="chip lv-art">Pauschal</span>':'';
      const kurz=p.kurztext||(info?.phase==='X84'?'(im Angebot ohne Text)':'');
      const lang=p.langtext?'<button type="button" class="lv-kurz" data-lang="'+esc(p.id)+'" aria-expanded="'+auf+'">'+esc(kurz)+'</button>':esc(kurz);
      const gp=x.gpCent===null||x.gpCent===undefined?'–':(art==='bedarf'?'('+euro(x.gpCent)+')':euro(x.gpCent));
      zeilen.push('<tr class="lv-pos'+(art==='bedarf'?' lv-bedarf':'')+'" data-id="'+esc(p.id)+'"><td class="c-oz">'+esc(pz)+'</td><td class="c-text">'+lang+chip+'</td>'+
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
  ordne();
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
  const kopf='Preisspiegel · '+(quelle==='muster'?'Muster · VE '+lv.ve:'Datei'+(info?.dateiname?' · '+info.dateiname:''));
  const aktionen=[
    '<button type="button" class="btn" data-act="zumlv">Zum LV</button>',
    '<button type="button" class="btn btn-primary" data-act="angebote">Angebote öffnen …</button>',
    quelle==='muster'?'<button type="button" class="btn" data-act="musterangebote">Muster-Angebote laden</button>':'',
    n?'<button type="button" class="btn" data-act="pssicht" aria-pressed="'+(psSicht==='gp')+'">'+(psSicht==='gp'?'Einheitspreise zeigen':'Gesamtbeträge zeigen')+'</button>':'',
    n?'<button type="button" class="btn" data-act="psexcel">Excel</button>':'',
    n?'<button type="button" class="btn" data-act="drucken">Drucken</button>':'',
    '<button type="button" class="btn" data-act="vergabe">Vergabe</button>'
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
      bieterKarte(ps,angebote)+'<section class="card tbl ps-tabelle">'+psTabelle(ps)+'</section>'+
      (proPos.length?'<section class="card ps-karte"><h2>Prüfhinweise je Position</h2><ul class="lv-liste">'+proPos.map(x=>'<li><strong>'+esc(x.z.oz)+'</strong> '+
        esc(x.z.kurztext)+' · '+esc(x.b.name)+': '+esc(x.h.join(', '))+'</li>').join('')+'</ul></section>':'');
  }
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">'+esc(intro)+'</p></div><div class="kb-actions">'+aktionen+'</div></header>'+meldungHtml()+inhalt+
    '<p class="meta" style="margin-top:12px">Prüfhinweise, keine Wertung. Gerechnet wird mit den Mengen des LV und den Einheitspreisen der Bieter; weicht ein Gesamtbetrag im Angebot ab, '+
    'gilt der Einheitspreis (nach dem Vorbild der VOB/A § 16c Abs. 2). Auffällig ist ab '+P.AB_DREI+' Preisen ein Einheitspreis mehr als '+P.GRENZE+' % über oder unter dem Median. '+
    'Einen Rang haben nur vollständige Angebote. Nichts wird gespeichert.</p></div>';
}
function bieterKarte(ps,angebote){
  return '<section class="card ps-karte ps-bieter"><h2>Angebote</h2><div class="ps-scroll"><table class="lv-mini ps-mini"><thead><tr><th>Rang</th><th>Bieter</th><th class="z">Geprüfte Summe netto</th>'+
    '<th class="z">Summe laut Angebot</th><th class="z">zum bepreisten LV</th><th>Prüfhinweise</th><th class="lv-no-print"><span class="ps-sr">Entfernen</span></th></tr></thead><tbody>'+
    ps.bieter.map((b,j)=>{
      const h=P.bieterHinweise(b);
      return '<tr><td>'+(b.rang?esc(b.rang):'<span class="chip chip-mute">unvollständig</span>')+'</td>'+
        '<td><strong>'+esc(b.name)+'</strong><br><span class="meta">'+esc(angebote[j].datei)+'</span></td>'+
        '<td class="z">'+esc(L.euro(b.geprueftCent))+'</td><td class="z'+(b.summeAbweichend?' lv-abw':'')+'">'+esc(b.angebotCent===null?'–':L.euro(b.angebotCent))+'</td>'+
        '<td class="z">'+esc(b.abweichungLv===null?'–':P.prozentText(b.abweichungLv))+'</td>'+
        '<td>'+(h.length?'<ul class="ps-hinweise">'+h.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<span class="meta">keine</span>')+'</td>'+
        '<td class="lv-no-print"><button type="button" class="btn ps-weg" data-entfernen="'+j+'" aria-label="Angebot '+esc(b.name)+' entfernen">Entfernen</button></td></tr>';
    }).join('')+'</tbody></table></div>'+
    (ps.lv.nettoCent!==null?'<p class="meta" style="margin-top:8px">Bepreistes LV: '+esc(L.euro(ps.lv.nettoCent))+' netto (ohne Bedarfspositionen).</p>':'')+'</section>';
}
function psTabelle(ps){
  const gp=psSicht==='gp',n=ps.bieter.length,median=!gp;
  const kopf='<tr><th class="c-oz">OZ</th><th>Leistung</th><th class="c-menge">Menge</th><th class="c-eh">Einheit</th><th class="c-ep">LV bepreist</th>'+
    ps.bieter.map(b=>'<th class="c-ep ps-b">'+esc(b.name)+'<br><span class="ps-rang">'+(b.rang?'Rang '+b.rang:'unvollständig')+'</span></th>').join('')+
    (median?'<th class="c-ep">Median</th>':'')+'</tr>';
  const zeilen=ps.zeilen.map(z=>{
    if(z.typ==='titel')return '<tr class="lv-titel'+(z.tiefe?' lv-unter':'')+'"><td class="c-oz">'+esc(z.oz)+'</td><td colspan="'+(4+n+(median?1:0))+'">'+esc(z.titel)+'</td></tr>';
    const bedarf=z.art==='bedarf',betrag=c=>c===null||c===undefined?'–':bedarf?'('+L.euro(c)+')':L.euro(c);
    const zellen=z.werte.map(w=>{
      const h=P.hinweise(w,z);
      const wert=w.flags.includes('fehlt')?'fehlt':w.epM===null?'ohne Preis':gp?betrag(w.gpCent):P.epText(w.epM);
      const min=!gp&&n>1&&w.epM!==null&&z.minM!==null&&w.epM===z.minM;
      return '<td class="c-ep'+(h.length?' ps-auff':'')+(min?' ps-min':'')+'"'+(h.length?' title="'+esc(h.join('; '))+'"':'')+'>'+esc(wert)+
        (h.length?'<span class="ps-mark" aria-hidden="true"> !</span>':'')+'</td>';
    }).join('');
    const chip=bedarf?'<span class="chip chip-mute lv-art">Bedarf</span>':z.art==='pauschal'?'<span class="chip lv-art">Pauschal</span>':'';
    return '<tr class="lv-pos'+(bedarf?' lv-bedarf':'')+'"><td class="c-oz">'+esc(z.oz)+'</td><td class="c-text">'+esc(z.kurztext)+chip+'</td>'+
      '<td class="c-menge">'+esc(zahlDe(z.menge,3))+'</td><td class="c-eh">'+esc(z.einheit)+'</td>'+
      '<td class="c-ep ps-lv">'+esc(gp?betrag(z.lvGpCent):z.lvEpM===null?'–':P.epText(z.lvEpM))+'</td>'+zellen+
      (median?'<td class="c-ep ps-median">'+esc(z.medianM===null?'–':P.epText(z.medianM))+'</td>':'')+'</tr>';
  }).join('');
  const leer=median?'<td></td>':'';
  const fuss='<tfoot><tr><td></td><td colspan="3">Geprüfte Summe netto (ohne Bedarfspositionen)</td><td class="c-ep">'+esc(ps.lv.nettoCent===null?'–':L.euro(ps.lv.nettoCent))+'</td>'+
    ps.bieter.map(b=>'<td class="c-ep">'+esc(L.euro(b.geprueftCent))+'</td>').join('')+leer+'</tr>'+
    '<tr class="lv-fuss-leise"><td></td><td colspan="3">Summe laut Angebot</td><td></td>'+
    ps.bieter.map(b=>'<td class="c-ep'+(b.summeAbweichend?' lv-abw':'')+'">'+esc(b.angebotCent===null?'–':L.euro(b.angebotCent))+'</td>').join('')+leer+'</tr></tfoot>';
  return '<div class="ps-scroll"><table class="lv-tab ps-tab"><thead>'+kopf+'</thead><tbody>'+zeilen+'</tbody>'+fuss+'</table></div>';
}

// ---------- Vergabe abschließen ----------
function vergabeStart(){
  if(aktuell.vergabe)return aktuell.vergabe;
  const plan=aktuell.quelle==='muster'?(muster.vergabeplan||[]).find(e=>e.ve===aktuell.lv.ve)||null:null;
  const pa=aktuell.quelle==='muster'?muster.projektangaben||{}:{};
  aktuell.vergabe={plan,angaben:{bauvorhaben:pa.bauvorhaben||aktuell.info?.projekt?.name||'',bauherrschaft:{...(pa.bauherrschaft||{name:'',strasse:'',plz:'',ort:''})},
    verfahren:pa.verfahren||'',nebenangebote:'mitHaupt'},termine:D.termine(plan),vorschlagDatei:'',begruendung:''};
  return aktuell.vergabe;
}
const TERMINE=[['versand','Versand'],['angebotsfrist','Angebotsfrist'],['uhrzeit','Uhrzeit'],['fragenBis','Fragen bis'],['bindefrist','Bindefrist bis'],
  ['vorschlag','Vergabevorschlag'],['entscheidung','Entscheidung bis'],['auftrag','Auftrag am'],['ausfuehrungVon','Ausführung von'],['ausfuehrungBis','Ausführung bis']];
function leseFormular(){
  const f=root.querySelector('#vgForm');if(!f||!aktuell?.vergabe)return;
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
  root.classList.remove('ohne-preise');
  const feld=(name,label,wert,{typ='text',breit=false}={})=>'<label class="vg-feld'+(breit?' breit':'')+'"><span>'+esc(label)+'</span><input type="'+typ+'" name="'+name+'" value="'+esc(wert||'')+'"></label>';
  const a=v.angaben,t=v.termine,bh=a.bauherrschaft||{};
  const wahl=ps.bieter.map((b,i)=>({b,i})).filter(x=>x.b.vollstaendig).sort((x,y)=>x.b.rang-y.b.rang)
    .map(({b,i})=>'<option value="'+esc(aktuell.angebote[i].datei)+'"'+(aktuell.angebote[i].datei===v.vorschlagDatei?' selected':'')+'>Rang '+b.rang+' · '+esc(b.name)+' · '+esc(L.euro(b.geprueftCent))+'</option>').join('');
  const formular='<form id="vgForm" class="vg-form" autocomplete="off">'+
    '<fieldset><legend>Projekt</legend>'+feld('bauvorhaben','Bauvorhaben',a.bauvorhaben,{breit:true})+feld('bh_name','Bauherrschaft',bh.name)+feld('bh_strasse','Straße',bh.strasse)+
      feld('bh_plz','PLZ',bh.plz)+feld('bh_ort','Ort',bh.ort)+feld('verfahren','Verfahren',a.verfahren,{breit:true})+
      '<label class="vg-feld breit"><span>Nebenangebote</span><select name="nebenangebote">'+Object.entries(D.NEBENANGEBOTE).map(([k,x])=>'<option value="'+k+'"'+(a.nebenangebote===k?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></fieldset>'+
    '<fieldset><legend>Termine'+(v.plan?' (aus dem Muster-Vergabeterminplan)':'')+'</legend>'+TERMINE.map(([k,n])=>feld('t_'+k,n,t[k],{typ:k==='uhrzeit'?'text':'date'})).join('')+'</fieldset>'+
    '<fieldset><legend>Vorschlag</legend><label class="vg-feld breit"><span>Auftrag an</span><select name="vorschlag"><option value="">– bitte wählen –</option>'+wahl+'</select></label>'+
      '<label class="vg-feld breit"><span>Begründung'+(j!==null&&D.braucheBegruendung(ps,j)?' (nötig: nicht Rang 1 oder mit Prüfhinweisen)':'')+'</span><textarea name="begruendung" rows="3">'+esc(v.begruendung)+'</textarea></label></fieldset></form>';
  const hinweise=D.pruefe(fall);
  const dok=(k,label)=>'<button type="button" class="btn" data-dok="'+k+'">'+esc(label)+'</button>';
  const gespraeche=ps.bieter.map((b,i)=>'<button type="button" class="btn" data-gespraech="'+i+'">'+esc(b.name)+'</button>').join('');
  const kk=j===null?null:D.kostenstand(lv,ps,j);
  const kosten=kk?'<table class="lv-mini"><thead><tr><th>KG</th><th class="z">Kostenberechnung</th><th class="z">Bepreistes LV</th><th class="z">Auftrag</th><th class="z">Abweichung</th></tr></thead><tbody>'+
    kk.zeilen.map(z=>'<tr><td>'+esc(z.kg)+'</td><td class="z">'+esc(z.vorgabeCent===null?'–':L.euro(z.vorgabeCent))+'</td><td class="z">'+esc(L.euro(z.lvCent))+'</td><td class="z">'+esc(L.euro(z.auftragCent))+'</td>'+
      '<td class="z'+(z.prozent!==null&&Math.abs(z.prozent)>=10?' lv-abw':'')+'">'+esc(z.abweichungCent===null?'–':L.euro(z.abweichungCent)+(z.prozent!==null?' ('+P.prozentText(z.prozent)+')':''))+'</td></tr>').join('')+'</tbody></table>'
    :'<p class="meta">Nach der Wahl des Vorschlags: Kostenberechnung, bepreistes LV und Auftrag je Kostengruppe.</p>';
  const kopf='Vergabe · '+(quelle==='muster'?'Muster · VE '+lv.ve:'Datei'+(info?.dateiname?' · '+info.dateiname:''));
  root.innerHTML='<div class="kb-wrap">'+zurueck()+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">Bürovorlagen der LPH 6 und 7 als Word, Auftrag und Kostenstand. '+(ps.bieter.length?ps.bieter.length+(ps.bieter.length===1?' Angebot':' Angebote')+' im Preisspiegel.':'Noch keine Angebote im Preisspiegel.')+'</p></div>'+
    '<div class="kb-actions"><button type="button" class="btn" data-act="zumlv">Zum LV</button><button type="button" class="btn" data-act="preisspiegel">Preisspiegel'+(ps.bieter.length?' ('+ps.bieter.length+')':'')+'</button>'+
    (quelle==='muster'&&!ps.bieter.length?'<button type="button" class="btn" data-act="musterangebote">Muster-Angebote laden</button>':'')+'</div></header>'+meldungHtml()+
    '<div class="vg-raster"><section class="card ps-karte"><h2>Angaben</h2>'+formular+
      (hinweise.length?'<ul class="lv-liste" style="margin-top:10px">'+hinweise.map(h=>'<li class="att">'+esc(h)+'</li>').join('')+'</ul>':'')+'</section>'+
    '<div><section class="card ps-karte"><h2>Bürovorlagen</h2><p class="meta" style="margin:0 0 10px">Word, aus den Angaben, dem LV und dem Preisspiegel; ein Dokument entsteht nur vollständig.</p>'+
      '<div class="vg-knoepfe">'+dok('aufforderung','Aufforderung zur Angebotsabgabe')+'</div>'+
      (ps.bieter.length?'<p class="meta vg-zeile">Bietergespräch, Leitfaden aus den Prüfhinweisen:</p><div class="vg-knoepfe">'+gespraeche+'</div>':'')+
      '<div class="vg-knoepfe">'+dok('vorschlag','Vergabevorschlag')+dok('vermerk','Vergabevermerk')+dok('auftrag','Auftragsschreiben')+dok('absagen','Absagen')+'</div></section>'+
    '<section class="card ps-karte"><h2>Auftrag und Kostenstand</h2>'+kosten+
      '<div class="vg-knoepfe" style="margin-top:10px"><button type="button" class="btn" data-act="x86">Auftrags-LV (GAEB X86)</button><button type="button" class="btn" data-act="auftragspreise">Auftragspreise (Excel)</button></div>'+
      '<p class="meta" style="margin-top:8px">Im Projekt übernimmt der Kostenvergleich die Auftragssumme in die Kostenberechnung (Herkunft «Angebot»); damit stehen die Preise im Datenpool.</p></section></div></div>'+
    '<p class="meta" style="margin-top:12px">Die Vorlagen bereiten vor; prüfen, entscheiden und unterschreiben bleiben bei Büro und Bauherrschaft. Nichts wird gespeichert.</p></div>';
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
    const name=(lv.projekt?.nummer||'LV')+'_VE'+(lv.ve||'')+'_'+String(lv.titel||'LV').normalize('NFKD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'')+'.'+phase;
    laden(new Blob([xml],{type:'application/xml'}),name);
  }catch(e){alert(e.message||'Export nicht möglich.')}
}
// Kodierung aus der XML-Deklaration (GAEB-Dateien älterer Programme sind oft ISO-8859-1).
function dekodiere(buf){
  const kopf=new TextDecoder('latin1').decode(buf.slice(0,200));
  const enc=(kopf.match(/encoding\s*=\s*["']([\w-]+)["']/i)||[])[1]||'utf-8';
  try{return new TextDecoder(enc).decode(buf)}catch{return new TextDecoder('utf-8').decode(buf)}
}
async function oeffneDatei(f){
  if(!f)return;
  if(f.size>40*1024*1024){alert('Die Datei ist größer als 40 MB.');return}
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
      rechnerisch.push('Summe im Angebot '+L.euro(L.skaliert(g.summe,2))+', gerechnet '+L.euro(r.nettoCent)+'.');
    aktuell={lv:g.lv,quelle:'datei',angebote:[],info:{dateiname:f.name,phase:g.phase,version:g.version,projekt:g.projekt,bieter:g.bieter,warnungen:g.warnungen,rechnerisch}};
    ansicht='lv';meldung=null;offen.clear();zeichne();
  }catch(e){alert('Die Datei ließ sich nicht lesen: '+(e.message||e))}
  finally{datei.value=''}
}

root.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act],[data-lang],[data-muster],[data-entfernen],[data-dok],[data-gespraech]');if(!b)return;
  if(b.dataset.dok){wordLaden(b.dataset.dok);return}
  if(b.dataset.gespraech!==undefined){wordLaden('bietergespraech',Number(b.dataset.gespraech));return}
  if(b.dataset.entfernen!==undefined){
    const j=Number(b.dataset.entfernen),a=aktuell?.angebote?.[j];
    if(a){aktuell.angebote.splice(j,1);ordne();meldung={text:'Angebot «'+sichtbarerName(a)+'» entfernt.'};zeichne()}
    return;
  }
  if(b.dataset.muster){ev.preventDefault();const lv=muster.lvs.find(x=>x.ve===b.dataset.muster);if(lv){history.replaceState(null,'','./lv.html?muster='+encodeURIComponent(lv.ve));zeigeMuster(lv)}return}
  if(b.dataset.lang){const id=b.dataset.lang;if(offen.has(id))offen.delete(id);else offen.add(id);zeichne();return}
  const act=b.dataset.act;
  if(act==='liste'){history.replaceState(null,'','./lv.html');liste();return}
  if(act==='preisspiegel'||act==='zumlv'||act==='vergabe'){if(ansicht==='vergabe')leseFormular();zeige(act==='zumlv'?'lv':act);return}
  if(act==='x86'||act==='auftragspreise'){auftragLaden(act);return}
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
root.addEventListener('input',ev=>{if(ev.target.closest?.('#vgForm'))leseFormular()});
root.addEventListener('change',ev=>{if(ev.target.name==='vorschlag'&&ev.target.closest('#vgForm')){leseFormular();zeichne()}});
void start();
})();
