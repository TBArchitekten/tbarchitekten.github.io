/* TBA Office · Listen · Assistent (07.12.2026, Claude; Gari: «Sí, hazlo», ein Assistent statt «KI fragen»).
   Im gemeinsamen Fenster der Assistenten (assistant-window.js, assistant-surface.css), wie im Kostenvergleich: ein Gespräch
   je Person und Liste (office_projektdokument_dialogue_messages; nur die Person selbst sieht es). Der Assistent beantwortet
   Fragen zur Liste und zu ausgewählten Zeilen, liest ein angehängtes Protokoll, eine Mail oder einen Plan (PDF, Bild oder
   eingefügter Text) und schlägt neue Zeilen, Änderungen und das Löschen von Zeilen vor (office-dokumente-ai, «gespraech»).
   Neue Zeilen und Änderungen stehen wie bisher blau in der Liste, für das ganze Team, und gelten erst nach «Übernehmen»;
   das Löschen schlägt er nur der Person vor, die fragt. «Alle übernehmen» ist ein Schritt, den «Rückgängig» (Strg+Z)
   zurücknimmt. Eine entschiedene Entscheidung löscht er nie. Rein und getestet: loeschbar, zaehle, zusammenfassung,
   material. Die Oberfläche: init(b) mit der Brücke zur Seite (projektdokumente.js). */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_LISTEN_ASSISTENT=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(root){
'use strict';
const FUNKTION='office-dokumente-ai';
// Ab dieser Fassung der Funktion gibt es das Gespräch.
const AB_VERSION=4;
const MAX_DATEI=8*1024*1024,MAX_NACHRICHT=2000,MAX_MATERIAL=60000,AB_MATERIAL=1500;
const MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};

// Eine entschiedene Entscheidung wird nie gelöscht (auch nicht, wenn der Assistent es vorschlägt).
function loeschbar(art,zeile){
  if(!zeile)return false;
  return !(art==='entscheidungsliste'&&zeile.daten?.status==='entschieden');
}
// Vorschläge einer Antwort zählen: neue Zeilen, Änderungen, Löschen.
function zaehle(vorschlaege){
  const n={neu:0,aenderung:0,loeschen:0};
  for(const v of vorschlaege||[])if(n[v?.art]!==undefined)n[v.art]++;
  return n;
}
const mehr=(n,eins,viele)=>n+' '+(n===1?eins:viele);
function zusammenfassung(n,{erledigt=false}={}){
  const teile=[];
  if(n.neu)teile.push(mehr(n.neu,'neue Zeile','neue Zeilen'));
  if(n.aenderung)teile.push(mehr(n.aenderung,'Änderung','Änderungen'));
  if(n.loeschen)teile.push(mehr(n.loeschen,'Zeile','Zeilen')+(erledigt?' gelöscht':' löschen'));
  return teile.join(', ');
}
// Langer eingefügter Text ist Material (ein Protokoll, eine Mail): er geht als Text an die KI, die Nachricht sagt, was zu tun ist.
function material(eingabe){
  const t=String(eingabe||'').trim();
  if(t.length<=AB_MATERIAL)return {nachricht:t,text:''};
  return {nachricht:'Werte den eingefügten Text aus: beantworte, was gefragt ist, und schlag Zeilen für diese Liste vor, jede mit Fundstelle.',
    text:t.slice(0,MAX_MATERIAL)};
}

// ---------- Oberfläche ----------
function init(b){
  const d=root?.document;if(!d||!b?.sb)return null;
  const sb=b.sb;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let offen=false,geprueft=false,bereit=false,modell='',schreibt=false,art='',anhang=null;
  // Wartezeit sichtbar (08.12.2026): was sie gerade tut, nach der Zeit gestuft (assistant-warten.js).
  const warten=root?.TBA_ASSISTANT_WARTEN||null;
  // Je Liste: das Gespräch und die Karte der letzten Vorschläge.
  const gespraeche=new Map();
  const g=()=>{if(!gespraeche.has(art))gespraeche.set(art,{verlauf:[],geladen:false,karte:null});return gespraeche.get(art)};
  const aside=d.createElement('aside');
  aside.id='laAssistent';aside.className='assistant-panel assistent la-assistent';aside.hidden=true;aside.setAttribute('aria-label','Assistent der Liste');
  aside.innerHTML='<div class="assistant-head">'+
    '<button type="button" class="assistant-toggle" id="laToggle" aria-expanded="false" aria-controls="laBody">▸ Listen Assistent</button>'+
    '<button type="button" class="assistant-window-action" id="laWeit" aria-label="Fenster vergrößern" title="Fenster vergrößern">⤢</button>'+
    '<button type="button" class="assistant-window-action" data-la="zu" aria-label="Assistent schließen" title="Schließen">×</button></div>'+
    '<div class="assistant-body la-body" id="laBody" hidden>'+
    '<div class="la-label"><strong id="laTitel">Gespräch zur Liste</strong><span id="laModell">KI · schlägt vor, ihr entscheidet</span></div>'+
    '<div class="la-verlauf" id="laVerlauf"><div class="la-leer" id="laLeer"><p class="la-lead">Frag, was du willst: zu dieser Liste, zu einzelnen Zeilen (wähle sie aus) oder was sich ändern soll. '+
    'Häng ein Protokoll, eine Mail oder einen Plan an (PDF oder Bild) oder füg den Text ein: der Assistent schlägt neue Zeilen, Änderungen und Zeilen zum Löschen vor, jede mit Fundstelle. In die Liste kommt nur, was jemand übernimmt.</p>'+
    '<div class="la-starts">'+[['material','Protokoll oder Mail auswerten'],['offen','Was ist offen oder überfällig?'],['dubletten','Dubletten und Lücken finden']]
      .map(([k,t])=>'<button type="button" class="la-start" data-la="start" data-start="'+k+'">'+t+'</button>').join('')+'</div></div>'+
    '<div class="la-stream" id="laStream" role="log" aria-live="polite"></div><div id="laKarte"></div></div>'+
    '<form class="la-form" id="laForm"><div class="la-anhaenge" id="laAnhaenge"></div>'+
    '<div class="la-zeile"><button type="button" class="la-plus" data-la="datei" aria-label="Datei anhängen" title="PDF oder Bild anhängen (bis 8 MB)">+</button>'+
    '<textarea id="laText" rows="2" maxlength="'+MAX_MATERIAL+'" aria-label="Nachricht an den Assistenten" placeholder="Nachricht an den Assistenten"></textarea>'+
    '<button type="submit" class="la-senden" id="laSenden" aria-label="Senden">Senden</button></div>'+
    '<p class="la-fuss">Mit jeder Anfrage gehen die Zeilen dieser Liste, die Auswahl und der Anhang an den KI-Anbieter des Office.</p>'+
    '<input type="file" id="laDatei" hidden accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"></form></div>';
  d.body.append(aside);
  const $=s=>aside.querySelector(s);
  const text=$('#laText');
  const fenster=root.TBA_ASSISTANT_WINDOW?.mount(aside,{key:'listen',titel:'Listen Assistent',
    toggle:$('#laToggle'),wide:$('#laWeit'),body:$('#laBody'),onToggle:()=>umschalten()})||null;
  const zeigeFenster=()=>{if(fenster)fenster.zeige(offen);else{aside.classList.toggle('is-open',offen);$('#laBody').hidden=!offen}};

  async function ladeVerlauf(){
    const gs=g(),dok=b.dok(art);
    if(gs.geladen||!dok?.id||!b.nutzerId())return;
    gs.geladen=true;
    const {data,error}=await sb.from('office_projektdokument_dialogue_messages').select('role,body,event_kind,event_data,created_at')
      .eq('dokument_id',dok.id).eq('user_id',b.nutzerId()).order('created_at',{ascending:false}).limit(40);
    if(error){console.warn('Listen-Assistent: Verlauf nicht lesbar',error.message);return}
    const alt=(data||[]).reverse().map(x=>({role:x.role,body:x.body,kind:x.event_kind,hinweise:Array.isArray(x.event_data?.hinweise)?x.event_data.hinweise:[],
      karte:x.event_kind==='proposal'&&x.event_data?.karte?x.event_data.karte:null}));
    gs.verlauf=[...alt,...gs.verlauf];
    // Die Karte der letzten Vorschläge kommt zurück, solange davon noch etwas offen ist und danach nichts übernommen oder
    // verworfen wurde.
    const i=gs.verlauf.map(m=>!!m.karte).lastIndexOf(true);
    if(i>=0&&!gs.karte&&!gs.verlauf.slice(i+1).some(m=>m.kind==='receipt'))gs.karte={...gs.verlauf[i].karte,art};
    zeigeVerlauf();
  }
  function merke(m,{speichern=true}={}){
    const gs=g();
    gs.verlauf.push(m);if(gs.verlauf.length>80)gs.verlauf=gs.verlauf.slice(-80);
    zeigeVerlauf();
    const dok=b.dok(art);
    if(!speichern||!dok?.id||!b.nutzerId())return;
    void sb.from('office_projektdokument_dialogue_messages').insert({dokument_id:dok.id,user_id:b.nutzerId(),role:m.role,
      body:String(m.body||'').slice(0,4000)||'…',event_kind:m.kind||'answer',
      event_data:{quelle:FUNKTION,hinweise:(m.hinweise||[]).slice(0,12),...(m.karte?{karte:m.karte}:{})}})
      .then(({error})=>{if(error)console.warn('Listen-Assistent: Verlauf nicht gespeichert',error.message)});
  }
  async function pruefeStatus(){
    if(geprueft)return;
    geprueft=true;$('#laModell').textContent='Prüfe Verfügbarkeit …';
    try{
      const {data,error}=await sb.functions.invoke(FUNKTION,{body:{action:'status'}});
      const v=Number(/office-dokumente-ai-v(\d+)/.exec(String(data?.version||''))?.[1]||0);
      bereit=!error&&data?.ready===true&&v>=AB_VERSION;modell=bereit?String(data.model||''):'';
    }catch(e){console.warn('Listen-Assistent: Status',String(e?.message||e));bereit=false}
    $('#laModell').textContent=bereit?'KI · '+modell+' · schlägt vor, ihr entscheidet':'KI zurzeit nicht verfügbar';
    zeigeEingabe();
  }

  // ---------- Anzeigen ----------
  function zeigeVerlauf(){
    const gs=g();
    $('#laStream').innerHTML=gs.verlauf.map(m=>{
      if(m.role==='user')return '<div class="la-msg ich"><p>'+esc(m.body)+'</p></div>';
      const hinweise=m.hinweise?.length?'<details class="la-hinweise"><summary>'+mehr(m.hinweise.length,'Hinweis','Hinweise')+'</summary><ul>'+
        m.hinweise.map(h=>'<li>'+esc(h)+'</li>').join('')+'</ul></details>':'';
      return '<div class="la-msg ki'+(m.kind==='warning'?' warn':m.kind==='receipt'?' ok':'')+'"><p>'+esc(m.body)+'</p>'+hinweise+'</div>';
    }).join('')+(schreibt?'<div class="la-msg ki denkt" role="status"><span class="la-punkte" aria-hidden="true"><i></i><i></i><i></i></span><span class="assistent-warten">'+esc(warten?.text()||'Assistent denkt nach …')+'</span></div>':'');
    warten?.binden($('#laStream .assistent-warten'));
    $('#laLeer').hidden=gs.verlauf.length>0||schreibt;
    $('#laTitel').textContent='Gespräch zur '+(art?b.titel(art):'Liste');
    zeigeKarte();
    const body=$('#laVerlauf');body.scrollTop=body.scrollHeight;
  }
  // Was von der Karte noch offen ist: gespeicherte Vorschläge, die noch niemand übernommen oder verworfen hat, und Zeilen
  // zum Löschen, die es noch gibt.
  function kartenStand(k){
    if(!k)return null;
    const vs=b.offen(k.ids||[]);
    const weg=(k.loeschen||[]).map(x=>({...x,z:b.zeile(x.zeile_id)})).filter(x=>x.z&&loeschbar(k.art,x.z));
    return {vs,weg};
  }
  // Zeilen, die der Assistent zum Löschen vorschlägt, sind auch in der Liste markiert (die Seite zeichnet neu, sync() markiert).
  function markiere(ids){
    d.querySelectorAll('tr.la-weg-markiert').forEach(tr=>{if(!ids.includes(tr.dataset.zeile))tr.classList.remove('la-weg-markiert')});
    for(const id of ids)d.querySelector('tr[data-zeile="'+(root.CSS?.escape?root.CSS.escape(id):id)+'"]')?.classList.add('la-weg-markiert');
  }
  function zeigeKarte(){
    const host=$('#laKarte'),gs=g(),k=gs.karte,st=kartenStand(k);
    if(!st||!st.vs.length&&!st.weg.length){host.innerHTML='';markiere([]);return}
    const n={neu:st.vs.filter(v=>v.art==='neu').length,aenderung:st.vs.filter(v=>v.art==='aenderung').length,loeschen:st.weg.length};
    const darf=b.darf();
    let liste='';
    for(const v of st.vs.filter(v=>v.art==='neu'))liste+='<div class="la-pos"><span class="chip la-neu">neu</span><span class="t">'+esc(b.kernText(k.art,v.daten))+
      '<small>'+esc(v.fundstelle||'')+'</small></span></div>';
    for(const v of st.vs.filter(v=>v.art==='aenderung')){
      const z=b.zeile(v.zeile_id);if(!z)continue;
      liste+='<div class="la-pos"><span class="chip">'+esc(b.nummer(k.art,z))+'</span><span class="t">'+esc(b.aenderungText(k.art,z,v.daten))+'<small>'+esc(v.fundstelle||'')+'</small></span></div>';
    }
    for(const x of st.weg)liste+='<div class="la-pos weg"><span class="chip la-weg">löschen</span><span class="t"><span class="w">'+esc(b.nummer(k.art,x.z))+' · '+esc(b.kernText(k.art,x.z.daten)||'')+'</span>'+
      (x.begruendung?'<small>'+esc(x.begruendung)+'</small>':'')+'</span></div>';
    host.innerHTML='<section class="la-karte" aria-label="Vorschlag"><p class="la-karte-kopf">Vorschlag · noch nicht übernommen</p>'+
      '<p class="la-meta">'+esc(zusammenfassung(n))+(n.neu||n.aenderung?' · auch blau in der Liste':'')+'</p><div class="la-liste">'+liste+'</div>'+
      '<div class="la-aktionen"><button type="button" class="btn btn-primary" data-la="uebernehmen"'+(darf&&!schreibt?'':' disabled')+'>Alle übernehmen</button>'+
      '<button type="button" class="btn" data-la="verwerfen"'+(darf&&!schreibt?'':' disabled')+'>Verwerfen</button></div>'+
      '<p class="la-meta">'+(darf?'Ein Schritt: «Rückgängig» (↶ oder Strg+Z) nimmt alles zurück.'+(n.neu||n.aenderung?' Einzeln geht es in der Liste.':''):'Nur Ansicht: übernehmen kann das Projektteam.')+'</p></section>';
    markiere(st.weg.map(x=>x.zeile_id));
  }
  function zeigeAnhang(){
    $('#laAnhaenge').innerHTML=anhang?'<span class="la-chip"><span>'+esc(anhang.name)+'</span><button type="button" data-la="anhang-weg" aria-label="Anhang entfernen: '+esc(anhang.name)+'">×</button></span>':'';
  }
  function zeigeEingabe(){
    $('#laSenden').disabled=schreibt||!bereit;
    $('[data-la="datei"]').disabled=schreibt||!bereit;
    aside.querySelectorAll('.la-start').forEach(x=>{x.disabled=schreibt||!bereit});
    text.placeholder=bereit?'Nachricht an den Assistenten':geprueft?'Der Assistent ist zurzeit nicht verfügbar':'Nachricht an den Assistenten';
  }
  function hoehe(){text.style.height='auto';text.style.height=Math.min(160,Math.max(40,text.scrollHeight))+'px'}

  // ---------- Datei ----------
  const mimeVon=f=>{const m=String(f.type||'').toLowerCase();if(Object.values(MIME).includes(m))return m;return MIME[String(f.name||'').split('.').pop().toLowerCase()]||''};
  const alsDataUrl=f=>new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>typeof r.result==='string'?ok(r.result):bad(Error('Datei nicht lesbar'));r.onerror=()=>bad(Error('Datei nicht lesbar'));r.readAsDataURL(f)});
  async function nimmDatei(f){
    const name=String(f?.name||'Datei').slice(0,180).replace(/[\\/]/g,'_');
    try{
      const mime=mimeVon(f);
      if(!mime)throw Error('Nur PDF oder Bild (JPEG, PNG, WebP).');
      if(f.size>MAX_DATEI)throw Error('Zu groß: höchstens 8 MB.');
      anhang={name,mime,size:f.size,data:await alsDataUrl(f)};
    }catch(e){merke({role:'assistant',kind:'warning',body:name+': '+(e?.message||'Datei nicht lesbar.')},{speichern:false})}
    zeigeAnhang();text.focus();
  }

  // ---------- Senden ----------
  const FEHLER={ai_request_not_allowed:'Für diese Liste ist keine Anfrage möglich.',no_access:'Diese Liste ist für dich nicht sichtbar.',
    ai_timeout_or_network:'Die Anfrage hat zu lange gedauert. Mit einem kleineren Anhang geht es schneller.',
    invalid_attachments:'Der Anhang ist nicht lesbar (PDF oder Bild bis 8 MB).',one_document_required:'Bitte nur eine Datei auf einmal.',
    ai_not_configured:'Der Assistent ist im Office noch nicht eingerichtet.',conversation_unavailable:'Das Gespräch ist gerade nicht lesbar.',
    invalid_request:'Der Assistent ist noch nicht bereit (die Funktion ist älter als die Seite).',message_required:'Bitte eine Nachricht schreiben.'};
  async function senden(vorgabe=''){
    if(schreibt||!bereit||!art)return;
    const eingabe=(vorgabe||text.value).trim();
    const m=material(eingabe);
    const nachricht=m.nachricht||(anhang?'Werte den Anhang aus: beantworte, was gefragt ist, und schlag Zeilen für diese Liste vor, jede mit Fundstelle.':'');
    if(nachricht.length<2)return;
    const mitArt=art,datei=anhang;
    text.value='';hoehe();schreibt=true;warten?.beginnen(datei?'📄 {Wer} liest den Anhang …':'📋 {Wer} geht die Liste durch …');zeigeEingabe();zeigeVerlauf();
    try{
      // Erst speichern, was in der Liste noch offen ist, und die Liste anlegen, falls es sie noch nicht gibt.
      await b.alleSpeichern();
      const dok=await b.sichereDokument(mitArt);
      if(!dok?.id)throw Error('Die Liste konnte nicht angelegt werden.');
      merke({role:'user',kind:'question',body:(m.text?m.text.slice(0,600)+(m.text.length>600?' …':''):nachricht)+(datei?'\nAnhang: '+datei.name:'')});
      const {data,error}=await sb.functions.invoke(FUNKTION,{body:{action:'gespraech',dokument_id:dok.id,lph:root.TBA_PROJEKTDOKUMENTE?.planschluessel().lph||undefined,message:nachricht.slice(0,MAX_NACHRICHT),
        text:m.text||undefined,auswahl:b.auswahl(),quelle:datei?.name||undefined,
        attachments:datei?[{name:datei.name,mime:datei.mime,size:datei.size,data:datei.data}]:undefined}});
      if(error||!data||data.error){
        let grund=data?.error||'';
        if(!grund&&error?.context){try{const r=error.context.clone?error.context.clone():error.context;const j=await r.json();grund=typeof j?.error==='string'?j.error:''}catch{}}
        merke({role:'assistant',kind:'warning',body:(FEHLER[grund]||'Die Anfrage konnte nicht abgeschlossen werden ('+(grund||'nicht erreichbar')+').')+' Es wurde nichts geändert.'});
        return;
      }
      const r=data.result;
      if(data.authority!=='none'||!r||typeof r.text!=='string'){merke({role:'assistant',kind:'warning',body:'Die Antwort ist nicht prüfbar. Es wurde nichts geändert.'});return}
      anhang=null;zeigeAnhang();
      const liste=Array.isArray(r.vorschlaege)?r.vorschlaege:[];
      // Neue Zeilen und Änderungen als Vorschläge der Liste (für das Team, blau); Löschen nur hier, für die Person.
      const gespeichert=await b.vorschlaegeSpeichern(mitArt,liste.filter(v=>v.art==='neu'||v.art==='aenderung'),datei?.name||'Gespräch mit dem Assistenten');
      const loeschen=liste.filter(v=>v.art==='loeschen'&&loeschbar(mitArt,b.zeile(v.zeile_id)))
        .map(v=>({zeile_id:v.zeile_id,nr:v.nr,begruendung:String(v.begruendung||'').slice(0,300)}));
      const karte=gespeichert.length||loeschen.length?{ids:gespeichert.map(v=>v.id),loeschen}:null;
      if(mitArt===art&&karte)g().karte={...karte,art:mitArt};
      merke({role:'assistant',kind:karte?'proposal':'answer',body:r.text,hinweise:r.hinweise||[],karte});
      b.render();
    }catch(e){
      console.error('Listen-Assistent',e);
      merke({role:'assistant',kind:'warning',body:(e?.message&&!/fetch|network/i.test(e.message)?e.message+' ':'')+'Es wurde nichts geändert.'});
    }finally{schreibt=false;warten?.ende();zeigeEingabe();zeigeVerlauf()}
  }
  async function uebernehmen(){
    const k=g().karte,st=kartenStand(k);
    if(!st||!b.darf())return;
    if(st.weg.length&&!await root.TBA_FENSTER.ja(zusammenfassung({neu:st.vs.filter(v=>v.art==='neu').length,aenderung:st.vs.filter(v=>v.art==='aenderung').length,loeschen:st.weg.length})+'?',
      {text:'Mit «Rückgängig» (Strg+Z) kommt alles zurück.',knopf:'Übernehmen',gefahr:true}))return;
    try{
      const r=await b.uebernimm(st.vs.map(v=>v.id),st.weg.map(x=>x.zeile_id));
      g().karte=null;
      merke({role:'assistant',kind:'receipt',body:'Übernommen: '+(zusammenfassung({neu:r.neu,aenderung:r.aenderung,loeschen:r.geloescht},{erledigt:true})||'nichts mehr offen')+
        '. «Rückgängig» (↶ oder Strg+Z) nimmt es zurück.'});
    }catch(e){merke({role:'assistant',kind:'warning',body:(e?.message||'Das hat nicht geklappt.')+' Was schon übernommen war, steht in der Liste.'})}
    b.render();
  }
  async function verwerfen(){
    const k=g().karte,st=kartenStand(k);
    g().karte=null;
    try{if(st?.vs.length)await b.verwirf(st.vs.map(v=>v.id))}catch(e){merke({role:'assistant',kind:'warning',body:e?.message||'Das hat nicht geklappt.'});return}
    merke({role:'assistant',kind:'receipt',body:'Vorschlag verworfen. Es wurde nichts geändert.'});
    b.render();
  }
  const STARTS={offen:'Was ist in dieser Liste offen oder überfällig? Nenne die Nummern und was jeweils fehlt.',
    dubletten:'Gibt es Dubletten oder Zeilen, denen Wichtiges fehlt? Schlag vor, was ergänzt, zusammengeführt oder gelöscht werden sollte.'};
  function start(was){
    if(was==='material'){$('#laDatei').click();return}
    void senden(STARTS[was]||'');
  }

  // ---------- Öffnen, Schließen, Abgleich mit der Seite ----------
  function umschalten(){
    offen=!offen;
    if(offen){if(!bereit)geprueft=false;void pruefeStatus();void ladeVerlauf()}
    sync();
    if(offen)setTimeout(()=>text.focus(),0);
  }
  function oeffnen(){if(!offen)umschalten()}
  // Die Seite ruft sync() nach jedem Zeichnen: die Liste kann gewechselt haben, Vorschläge können übernommen sein.
  function sync(){
    const jetzt=b.art();
    if(jetzt!==art){art=jetzt;anhang=null;zeigeAnhang();if(offen&&art)void ladeVerlauf();if(art)zeigeVerlauf()}
    aside.hidden=!art;
    zeigeFenster();
    if(art)zeigeKarte();else markiere([]);
    if(offen&&art)zeigeEingabe();
  }
  aside.addEventListener('click',ev=>{
    const el=ev.target.closest('[data-la]');if(!el)return;
    const a=el.dataset.la;
    if(a==='zu'){offen=false;sync();return}
    if(a==='datei'){$('#laDatei').click();return}
    if(a==='start'){start(el.dataset.start);return}
    if(a==='anhang-weg'){anhang=null;zeigeAnhang();return}
    if(a==='uebernehmen'){void uebernehmen();return}
    if(a==='verwerfen'){void verwerfen();return}
  });
  $('#laForm').addEventListener('submit',ev=>{ev.preventDefault();void senden()});
  $('#laDatei').addEventListener('change',ev=>{const f=ev.target.files?.[0];ev.target.value='';if(f)void nimmDatei(f)});
  text.addEventListener('input',hoehe);
  text.addEventListener('keydown',ev=>{
    const tippen=root.matchMedia?.('(pointer: coarse)')?.matches;
    if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&!tippen){ev.preventDefault();void senden()}
  });
  aside.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ev.isComposing){ev.preventDefault();offen=false;sync()}});
  aside.addEventListener('dragover',ev=>{if(bereit&&ev.dataTransfer?.types?.includes('Files')){ev.preventDefault();aside.classList.add('ziel')}});
  aside.addEventListener('dragleave',ev=>{if(ev.target===aside)aside.classList.remove('ziel')});
  aside.addEventListener('drop',ev=>{aside.classList.remove('ziel');if(!bereit||!ev.dataTransfer?.files?.length)return;ev.preventDefault();void nimmDatei(ev.dataTransfer.files[0])});
  sync();
  return {offen:()=>offen,oeffnen,umschalten,sync};
}

return Object.freeze({AB_VERSION,loeschbar,zaehle,zusammenfassung,material,init});
});
