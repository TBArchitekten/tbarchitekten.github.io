/* TBA Office · Kostenvergleich · Assistent (30.11.2026, Claude; Gari: «con asistente», Entwurf am 30.11. freigegeben).
   Im gemeinsamen Fenster der Assistenten (assistant-window.js, assistant-surface.css), wie in der Kostenberechnung:
   ein Gespräch je Person und Kostenvergleich. Er liest Angebote (PDF, Foto) und Tabellen (Excel, CSV), schlägt Bieter,
   Teilleistungen, Beträge mit Umfang und den Vergabevorschlag vor, nennt Unterschiede im Umfang und Fragen für das
   Bietergespräch. Die KI (Edge Function office-kostenvergleich-ai) schlägt nur vor; übernommen wird mit «Prüfen und
   übernehmen», gespeichert wie jede Änderung (bedingt auf die Revision) und rückgängig, solange danach nichts anderes
   geändert wurde. Rein und getestet: tabelleText, wendeAn. Die Oberfläche: init(). */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTENVERGLEICH_ASSISTENT=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(root){
'use strict';
const VERSION='office-kostenvergleich-ai-v1';
const FUNKTION='office-kostenvergleich-ai';
const MAX_DATEI=8*1024*1024,MAX_GESAMT=12*1024*1024,MAX_TABELLE=200000;
const MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};

// Zeilen einer Tabelle als Text: Zeilennummer wie im Blatt, dann die Zellen, getrennt durch Tabulatoren.
function tabelleText(zeilen,{max=MAX_TABELLE}={}){
  const out=[];let laenge=0,n=0,gekuerzt=false;
  (zeilen||[]).forEach((zeile,i)=>{
    if(gekuerzt)return;
    const z=Array.from(zeile||[],x=>String(x??'').replace(/[\t\r\n]+/g,' ').trim());
    while(z.length&&!z[z.length-1])z.pop();
    if(!z.length)return;
    const nr=Number.isInteger(zeile?.nr)&&zeile.nr>0?zeile.nr:i+1;
    const text=nr+'\t'+z.join('\t');
    if(laenge+text.length+1>max){gekuerzt=true;return}
    out.push(text);laenge+=text.length+1;n++;
  });
  return {text:out.join('\n'),zeilen:n,gekuerzt};
}

// Einen geprüften Vorschlag auf den Stand anwenden: neue Bieter und Teilleistungen (mit Verweisen «B1», «Z1»),
// Beträge je Zeile und Bieter, der Vergabevorschlag. Was nicht mehr passt, fällt weg und wird gezählt. Rein.
function wendeAn(stand,v,K){
  const st=K.normalisiere(stand);
  const bieterRef=new Map(),zeileRef=new Map();let weg=0;
  const r={bieter:0,zeilen:0,werte:0,vergabe:false,weg:0};
  for(const b of v?.bieter||[]){
    try{const id=K.bieterHinzu(st,{name:b.name,produkt:b.produkt,angebot:b.angebot,art:b.art,brutto:b.brutto});
      const neu=st.bieter.find(x=>x.id===id);neu.nachlass=K.prozentText(b.nachlass);neu.skonto=K.prozentText(b.skonto);neu.notiz=String(b.notiz||'').slice(0,2000);
      bieterRef.set(b.ref,id);r.bieter++}catch{weg++}
  }
  for(const z of v?.zeilen||[]){
    try{const id=K.zeileHinzu(st,{titel:z.titel,gruppe:z.gruppe});
      const neu=st.zeilen.find(x=>x.id===id);neu.notiz=String(z.notiz||'').slice(0,2000);neu.kobe.kgs=(z.kgs||[]).filter(kg=>/^[1-8]\d\d$/.test(kg)).slice(0,20);
      zeileRef.set(z.ref,id);r.zeilen++}catch{weg++}
  }
  for(const w of v?.werte||[]){
    const zid=zeileRef.get(w.zeile)||(st.zeilen.some(x=>x.id===w.zeile)?w.zeile:null);
    const bid=bieterRef.get(w.bieter)||(st.bieter.some(x=>x.id===w.bieter)?w.bieter:null);
    if(!zid||!bid){weg++;continue}
    const z=st.zeilen.find(x=>x.id===zid);
    const alt=z.werte[bid]||{betrag:'',umfang:'',status:''};
    // Ein leerer Betrag im Vorschlag ändert nur Umfang oder Stand; der bisherige Betrag bleibt (außer «nicht angeboten»).
    const status=K.STATUS[w.status]!==undefined?w.status:alt.status;
    z.werte[bid]={betrag:K.betragText(w.betrag)||(status==='nicht_angeboten'?'':alt.betrag),
      umfang:w.umfang!==undefined&&String(w.umfang).trim()?String(w.umfang).slice(0,600):alt.umfang,status};
    r.werte++;
  }
  for(const a of v?.aenderungen||[]){
    const z=st.zeilen.find(x=>x.id===a.zeile);if(!z){weg++;continue}
    if(a.feld==='gruppe'&&K.GRUPPEN[a.wert])z.gruppe=a.wert;
    else if(a.feld==='titel'&&a.wert)z.titel=String(a.wert).slice(0,160);
    else if(a.feld==='notiz')z.notiz=String(a.wert||'').slice(0,2000);
    else{weg++;continue}
    r.zeilen++;
  }
  if(v?.vergabe&&typeof v.vergabe.text==='string'&&v.vergabe.text.trim()){
    st.vergabe.text=v.vergabe.text.trim().slice(0,8000);
    const bid=bieterRef.get(v.vergabe.bieter)||(st.bieter.some(x=>x.id===v.vergabe.bieter)?v.vergabe.bieter:'');
    if(bid)st.vergabe.bieter=bid;
    r.vergabe=true;
  }
  r.weg=weg;
  return {stand:K.normalisiere(st),...r};
}

// ---------- Oberfläche ----------
// b: Brücke zur Seite (Stand, Speichern, Rendern, Auswahl), siehe kostenvergleich.js.
function init(b){
  const d=root?.document;if(!d||!b?.sb)return null;
  const {sb,K}=b,I=root.TBA_KOSTEN_IMPORT;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let offen=false,geprueft=false,bereit=false,modell='',geladen=false,schreibt=false;
  // Wartezeit sichtbar (08.12.2026): was sie gerade tut, nach der Zeit gestuft (assistant-warten.js).
  const warten=root?.TBA_ASSISTANT_WARTEN||null;
  let verlauf=[],vorschlag=null,anhaenge=[],tabelle=null,rueckgaengig=null,startArt='';
  const aside=d.createElement('aside');
  aside.id='kvAssistent';aside.className='assistant-panel assistent';aside.hidden=true;aside.setAttribute('aria-label','Assistent des Kostenvergleichs');
  aside.innerHTML='<div class="assistant-head">'+
    '<button type="button" class="assistant-toggle" id="asToggle" aria-expanded="false" aria-controls="asBody">▸ Vergleich Assistent</button>'+
    '<button type="button" class="assistant-window-action" id="asWeit" aria-label="Fenster vergrößern" title="Fenster vergrößern">⤢</button>'+
    '<button type="button" class="assistant-window-action" data-as="zu" aria-label="Assistent schließen" title="Schließen">×</button></div>'+
    '<div class="assistant-body as-body" id="asBody" hidden>'+
    '<div class="dialogue-label as-label"><strong>Kostenvergleich Gespräch</strong><span class="ai-mode"><span id="asModell">KI · schlägt vor, du entscheidest</span></span></div>'+
    '<div class="as-verlauf" id="asVerlauf"><div class="as-leer" id="asLeer"><p class="as-lead">Frag, was du willst: zu diesem Vergleich, zu den Angeboten und ihrem Umfang, zu Preisen und zur Vergabe. '+
    'Hänge Angebote (PDF, Foto) oder eine Tabelle (Excel, CSV) an: der Assistent schlägt Bieter, Teilleistungen und Beträge mit Umfang vor. In den Vergleich kommt nur, was du übernimmst.</p>'+
    '<div class="as-starts">'+[['angebot','Angebot auswerten'],['tabelle','Tabelle übernehmen'],['umfang','Unterschiede im Umfang'],['fragen','Fragen für das Bietergespräch'],['vergabe','Vergabevorschlag entwerfen']]
      .map(([k,t])=>'<button type="button" class="as-start" data-as="start" data-start="'+k+'">'+t+'</button>').join('')+'</div></div>'+
    '<div class="as-stream" id="asStream" role="log" aria-live="polite"></div><div id="asVorschlag"></div></div>'+
    '<form class="as-form" id="asForm"><div class="as-anhaenge" id="asAnhaenge"></div>'+
    '<div class="as-zeile"><button type="button" class="as-plus" data-as="datei" aria-label="Datei anhängen" title="PDF, Foto, Excel (.xlsx) oder CSV anhängen">+</button>'+
    '<textarea id="asText" rows="2" maxlength="2000" aria-label="Nachricht an den Assistenten" placeholder="Nachricht an den Assistenten"></textarea>'+
    '<button type="submit" class="as-senden" id="asSenden" aria-label="Senden">Senden</button></div>'+
    '<p class="meta as-fuss">Mit jeder Anfrage gehen der Kostenvergleich, die Summen der Kostenberechnung und die angehängten Dateien an den KI-Anbieter des Office; ins Internet gehen nur allgemeine Suchbegriffe, nie Projekt oder Firmen.</p>'+
    '<input type="file" id="asDatei" multiple hidden accept=".pdf,.png,.jpg,.jpeg,.webp,.xlsx,.csv,.tsv,.txt,application/pdf,image/png,image/jpeg,image/webp"></form></div>';
  d.body.append(aside);
  const $=s=>aside.querySelector(s);
  const text=$('#asText');
  const fenster=root.TBA_ASSISTANT_WINDOW?.mount(aside,{key:'kostenvergleich',titel:'Vergleich Assistent',
    toggle:$('#asToggle'),wide:$('#asWeit'),body:$('#asBody'),onToggle:()=>umschalten()})||null;
  const zeigeFenster=()=>{if(fenster)fenster.zeige(offen);else{aside.classList.toggle('is-open',offen);$('#asBody').hidden=!offen}};

  async function ladeVerlauf(){
    if(geladen||!b.doc()?.id||!b.nutzerId())return;
    geladen=true;
    const {data,error}=await sb.from('office_kostenvergleich_dialogue_messages').select('role,body,event_kind,event_data,created_at')
      .eq('vergleich_id',b.doc().id).eq('user_id',b.nutzerId()).order('created_at',{ascending:false}).limit(40);
    if(error){console.warn('Assistent: Verlauf nicht lesbar',error.message);return}
    verlauf=[...(data||[]).reverse().map(x=>({role:x.role,body:x.body,kind:x.event_kind,
      fragen:Array.isArray(x.event_data?.fragen)?x.event_data.fragen:[],links:Array.isArray(x.event_data?.links)?x.event_data.links:[],
      hinweise:Array.isArray(x.event_data?.hinweise)?x.event_data.hinweise:[]})),...verlauf];
    zeigeVerlauf();
  }
  function merke(m){
    verlauf.push(m);if(verlauf.length>80)verlauf=verlauf.slice(-80);
    zeigeVerlauf();
    if(!b.doc()?.id||!b.nutzerId())return;
    void sb.from('office_kostenvergleich_dialogue_messages').insert({vergleich_id:b.doc().id,user_id:b.nutzerId(),role:m.role,body:String(m.body||'').slice(0,4000),
      event_kind:m.kind||'answer',event_data:{quelle:VERSION,fragen:(m.fragen||[]).slice(0,6),links:(m.links||[]).slice(0,8),hinweise:(m.hinweise||[]).slice(0,20)}})
      .then(({error})=>{if(error)console.warn('Assistent: Verlauf nicht gespeichert',error.message)});
  }
  async function pruefeStatus(){
    if(geprueft||!b.doc()?.id)return;
    geprueft=true;$('#asModell').textContent='Prüfe Verfügbarkeit …';
    try{
      const {data,error}=await sb.functions.invoke(FUNKTION,{body:{action:'status',vergleich_id:b.doc().id}});
      bereit=!error&&data?.version===VERSION&&data.ready===true;modell=bereit?String(data.model||''):'';
    }catch(e){console.warn('Assistent: Status',String(e?.message||e));bereit=false}
    $('#asModell').textContent=bereit?'KI · '+modell+' · schlägt vor, du entscheidest':'KI zurzeit nicht verfügbar';
    zeigeEingabe();
  }

  // ---------- Anzeigen ----------
  const unveraendert=()=>!!rueckgaengig&&JSON.stringify(b.stand())===rueckgaengig.nachher;
  function zeigeVerlauf(){
    $('#asStream').innerHTML=verlauf.map(m=>{
      if(m.role==='user')return '<div class="as-msg ich"><p>'+esc(m.body)+'</p></div>';
      let extra='';
      if(m.fragen?.length)extra+='<ul class="as-fragen">'+m.fragen.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>';
      const links=(m.links||[]).filter(l=>/^https?:\/\//i.test(String(l?.url||'')));
      if(links.length)extra+='<p class="as-links"><span>Quellen</span>'+links.map(l=>'<a href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(l.titel||l.url)+'</a>').join('')+'</p>';
      if(m.hinweise?.length)extra+='<details class="as-hinweise"><summary>'+m.hinweise.length+(m.hinweise.length===1?' Hinweis der Prüfung':' Hinweise der Prüfung')+'</summary><ul>'+
        m.hinweise.map(h=>'<li>'+esc(h)+'</li>').join('')+'</ul></details>';
      if(m.undo&&rueckgaengig?.id===m.undo&&unveraendert())extra+='<button type="button" class="btn as-undo" data-as="rueckgaengig">Rückgängig</button>';
      return '<div class="as-msg ki'+(m.kind==='warning'?' warn':m.kind==='receipt'?' ok':'')+'"><p>'+esc(m.body)+'</p>'+extra+'</div>';
    }).join('')+(schreibt?'<div class="as-msg ki denkt" role="status"><span class="as-punkte" aria-hidden="true"><i></i><i></i><i></i></span><span class="assistent-warten">'+esc(warten?.text()||'Assistent denkt nach …')+'</span></div>':'');
    warten?.binden($('#asStream .assistent-warten'));
    $('#asLeer').hidden=verlauf.length>0||schreibt;
    zeigeVorschlag();
    const body=$('#asVerlauf');body.scrollTop=body.scrollHeight;
  }
  function zeigeVorschlag(){
    const host=$('#asVorschlag');
    if(!vorschlag){host.innerHTML='';return}
    const v=vorschlag.vorschlag,st=b.stand(),darf=b.darfBearbeiten()&&!b.konflikt();
    const bName=ref=>(v.bieter.find(x=>x.ref===ref)?.name)||st.bieter.find(x=>x.id===ref)?.name||ref;
    const zName=ref=>(v.zeilen.find(x=>x.ref===ref)?.titel)||st.zeilen.find(x=>x.id===ref)?.titel||ref;
    const teile=[];
    if(v.bieter.length)teile.push(v.bieter.length+(v.bieter.length===1?' Bieter':' Bieter'));
    if(v.zeilen.length)teile.push(v.zeilen.length+(v.zeilen.length===1?' Teilleistung':' Teilleistungen'));
    if(v.werte.length)teile.push(v.werte.length+(v.werte.length===1?' Betrag':' Beträge'));
    if(v.aenderungen.length)teile.push(v.aenderungen.length+(v.aenderungen.length===1?' Änderung':' Änderungen'));
    if(v.vergabe?.text)teile.push('Vergabevorschlag');
    let liste='';
    for(const x of v.bieter)liste+='<div class="as-pos"><span class="t">'+esc(x.name)+'<small>'+esc([K.ARTEN[x.art]||'Angebot',K.deDatum(x.angebot),x.brutto?'inkl. USt':'netto'].filter(Boolean).join(' · '))+'</small></span><span></span><span class="chip chip-src">neu</span></div>';
    let zeile='';
    for(const w of v.werte.slice(0,150)){
      if(w.zeile!==zeile){zeile=w.zeile;liste+='<p class="as-kg">'+esc(zName(w.zeile))+'</p>'}
      const betrag=K.betragText(w.betrag);
      liste+='<div class="as-pos im-el"><span class="t">'+esc(bName(w.bieter))+(w.umfang?'<small>'+esc(w.umfang)+'</small>':'')+'</span>'+
        '<span class="num">'+(betrag?esc(new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(betrag)))+' €':'–')+'</span>'+
        (w.status?'<span class="chip chip-att">'+esc(K.STATUS[w.status]||'')+'</span>':'<span></span>')+'</div>';
    }
    for(const z of v.zeilen.filter(z=>!v.werte.some(w=>w.zeile===z.ref)))liste+='<p class="as-kg">'+esc(z.titel)+' <span class="meta">('+(z.gruppe==='weitere'?'weitere':'vergleichbar')+')</span></p>';
    for(const a of v.aenderungen)liste+='<div class="as-pos aend"><span class="t">'+esc(zName(a.zeile))+'<small>'+esc(a.feld)+' → '+esc(a.wert)+'</small></span><span></span><span></span></div>';
    if(v.vergabe?.text)liste+='<p class="as-kg">Vergabevorschlag'+(v.vergabe.bieter?' · '+esc(bName(v.vergabe.bieter)):'')+'</p><div class="as-pos"><span class="t"><small>'+esc(v.vergabe.text.slice(0,400))+(v.vergabe.text.length>400?' …':'')+'</small></span></div>';
    host.innerHTML='<section class="as-karte" aria-label="Vorschlag"><p class="as-karte-kopf">Vorschlag · noch nicht übernommen</p>'+
      '<p class="meta">'+esc(teile.join(' · ')||'Keine Änderung')+'</p>'+(liste?'<div class="as-liste">'+liste+'</div>':'')+
      '<div class="as-aktionen"><button type="button" class="btn btn-primary" data-as="uebernehmen"'+(darf?'':' disabled')+'>Prüfen und übernehmen</button>'+
      '<button type="button" class="btn" data-as="verwerfen">Verwerfen</button></div>'+
      (darf?'<p class="meta">Beträge stehen so da, wie sie im Angebot stehen (mit oder ohne Umsatzsteuer, je Bieter). Rückgängig geht, solange du danach nichts anderes änderst.</p>':
        '<p class="meta">'+(b.konflikt()?'Erst den Speicherkonflikt lösen.':'Nur Ansicht: übernehmen kann das Projektteam.')+'</p>')+'</section>';
  }
  function zeigeAnhaenge(){
    const chips=[];
    if(tabelle)chips.push('<span class="as-chip"><span>'+esc(tabelle.name)+(tabelle.blatt?' · Blatt «'+esc(tabelle.blatt)+'»':'')+' · '+tabelle.zeilen+' Zeilen'+(tabelle.gekuerzt?', gekürzt':'')+'</span>'+
      '<button type="button" data-as="anhang-weg" data-i="t" aria-label="Anhang entfernen: '+esc(tabelle.name)+'">×</button></span>');
    anhaenge.forEach((a,i)=>chips.push('<span class="as-chip"><span>'+esc(a.name)+'</span><button type="button" data-as="anhang-weg" data-i="'+i+'" aria-label="Anhang entfernen: '+esc(a.name)+'">×</button></span>'));
    $('#asAnhaenge').innerHTML=chips.join('')+(chips.length?'<p class="meta">Bleibt angehängt, bis du es entfernst.</p>':'');
  }
  function zeigeEingabe(){
    $('#asSenden').disabled=schreibt||!bereit;
    $('[data-as="datei"]').disabled=schreibt||!bereit;
    aside.querySelectorAll('.as-start').forEach(x=>{x.disabled=schreibt||!bereit});
    text.placeholder=bereit?'Nachricht an den Assistenten':geprueft?'Der Assistent ist zurzeit nicht verfügbar':'Nachricht an den Assistenten';
  }
  function hoehe(){text.style.height='auto';text.style.height=Math.min(160,Math.max(40,text.scrollHeight))+'px'}

  // ---------- Dateien ----------
  function mimeVon(f){const m=String(f.type||'').toLowerCase();if(Object.values(MIME).includes(m))return m;return MIME[String(f.name||'').split('.').pop().toLowerCase()]||''}
  const alsDataUrl=f=>new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>typeof r.result==='string'?ok(r.result):bad(Error('Datei nicht lesbar'));r.onerror=()=>bad(Error('Datei nicht lesbar'));r.readAsDataURL(f)});
  async function nimmDateien(liste){
    for(const f of liste){
      const name=String(f.name||'Datei').slice(0,180).replace(/[\\/]/g,'_');
      try{
        if(/\.(xlsx|csv|tsv|txt)$/i.test(name)){
          let zeilen,blatt='';
          if(/\.xlsx$/i.test(name)){
            if(!I?.leseXlsxBlaetter)throw Error('Excel kann hier gerade nicht gelesen werden.');
            const blaetter=await I.leseXlsxBlaetter(await f.arrayBuffer());
            const best=blaetter.reduce((m,x)=>(x?.zeilen?.length||0)>(m?.zeilen?.length||0)?x:m,null);zeilen=best?.zeilen||[];blatt=blaetter.length>1?best?.name||'':'';
          }else zeilen=I?.leseCsv?I.leseCsv(await f.text()):[];
          const t=tabelleText(zeilen);
          if(!t.zeilen)throw Error('Die Tabelle ist leer.');
          tabelle={name,blatt,text:t.text,zeilen:t.zeilen,gekuerzt:t.gekuerzt};
        }else if(/\.xls$/i.test(name)){throw Error('Bitte die Mappe als .xlsx oder CSV speichern.')}
        else{
          const mime=mimeVon(f);
          if(!mime)throw Error('Nur PDF, Fotos (JPEG, PNG, WebP), Excel (.xlsx) oder CSV.');
          if(anhaenge.length>=3)throw Error('Höchstens drei PDFs oder Fotos auf einmal.');
          if(f.size>MAX_DATEI||anhaenge.reduce((s,a)=>s+a.size,0)+f.size>MAX_GESAMT)throw Error('Zu groß: höchstens 8 MB je Datei und 12 MB zusammen.');
          anhaenge.push({name,mime,size:f.size,data:await alsDataUrl(f)});
        }
      }catch(e){merke({role:'assistant',kind:'warning',body:name+': '+(e?.message||'Datei nicht lesbar.')})}
    }
    zeigeAnhaenge();
    if(startArt&&(tabelle||anhaenge.length)&&!text.value.trim()){
      text.value=STARTS[startArt]||'';hoehe();
    }
    startArt='';text.focus();
  }

  // ---------- Senden ----------
  const FEHLER={ai_request_not_allowed:'Für diesen Kostenvergleich ist keine Anfrage möglich.',
    revision_changed:'Der Kostenvergleich wurde inzwischen geändert. Bitte die Seite neu laden und noch einmal fragen.',
    ai_timeout_or_network:'Die Anfrage hat zu lange gedauert. Mit weniger oder kleineren Anhängen geht es schneller.',
    invalid_attachments:'Ein Anhang ist nicht lesbar (PDF, JPEG, PNG oder WebP, höchstens 8 MB).',invalid_table:'Die Tabelle ist nicht lesbar oder zu lang.',
    vergleich_not_accessible:'Dieser Kostenvergleich ist für dich nicht sichtbar.',ai_not_configured:'Der Assistent ist im Office noch nicht eingerichtet.',
    vergleich_context_unavailable:'Der Kostenvergleich ist zu groß für eine Anfrage.'};
  async function senden(){
    if(schreibt||!bereit)return;
    const eingabe=text.value.trim();
    const nachricht=eingabe||(tabelle||anhaenge.length?'Bitte werte die Anhänge aus und schlage Bieter, Teilleistungen und Beträge mit Umfang vor.':'');
    if(nachricht.length<2)return;
    const namen=[...(tabelle?[tabelle.name]:[]),...anhaenge.map(a=>a.name)];
    text.value='';hoehe();vorschlag=null;schreibt=true;
    warten?.beginnen(namen.length?'📄 {Wer} liest die Anhänge …':'📊 {Wer} geht den Kostenvergleich durch …');zeigeEingabe();
    merke({role:'user',kind:'question',body:nachricht+(namen.length?'\nAnhänge: '+namen.join(' · '):'')});
    try{
      await b.speichernJetzt();
      if(b.konflikt()){merke({role:'assistant',kind:'warning',body:'Erst den Speicherkonflikt lösen (oben), dann noch einmal fragen. Es wurde nichts geändert.'});return}
      const {data,error}=await sb.functions.invoke(FUNKTION,{body:{action:'frage',vergleich_id:b.doc().id,expected_revision:b.revision(),
        message:nachricht.slice(0,2000),auswahl:b.auswahl(),tabelle:tabelle?{name:tabelle.name,text:tabelle.text}:null,
        attachments:anhaenge.map(({name,mime,size,data})=>({name,mime,size,data}))}});
      if(error||!data||data.error){
        let grund=data?.error||'';
        if(!grund&&error?.context){try{const r=error.context.clone?error.context.clone():error.context;const j=await r.json();grund=typeof j?.error==='string'?j.error:''}catch{}}
        merke({role:'assistant',kind:'warning',body:(FEHLER[grund]||'Die Anfrage konnte nicht abgeschlossen werden ('+(grund||'nicht erreichbar')+').')+' Es wurde nichts geändert.'});
        return;
      }
      const r=data.result;
      if(data.version!==VERSION||data.authority!=='none'||!r||typeof r.text!=='string'){merke({role:'assistant',kind:'warning',body:'Die Antwort ist nicht prüfbar. Es wurde nichts geändert.'});return}
      const v=r.vorschlag;
      const brauchbar=v&&(v.bieter?.length||v.zeilen?.length||v.werte?.length||v.aenderungen?.length||v.vergabe?.text);
      merke({role:'assistant',kind:brauchbar?'proposal':'answer',body:r.text,fragen:r.fragen||[],links:Array.isArray(r.links)?r.links:[],hinweise:r.hinweise||[]});
      if(brauchbar)vorschlag={vorschlag:{bieter:v.bieter||[],zeilen:v.zeilen||[],werte:v.werte||[],aenderungen:v.aenderungen||[],vergabe:v.vergabe||null},anfrage:nachricht};
    }catch(e){
      console.error('Assistent',e);
      merke({role:'assistant',kind:'warning',body:'Die Anfrage konnte nicht abgeschlossen werden. Es wurde nichts geändert.'});
    }finally{schreibt=false;warten?.ende();zeigeEingabe();zeigeVerlauf()}
  }
  function uebernehmen(){
    if(!vorschlag||!b.darfBearbeiten()||b.konflikt())return;
    const vorher=JSON.stringify(b.stand()),anfrage=vorschlag.anfrage;
    const r=wendeAn(b.stand(),vorschlag.vorschlag,K);
    vorschlag=null;
    if(!r.bieter&&!r.zeilen&&!r.werte&&!r.vergabe){merke({role:'assistant',kind:'warning',body:'Nichts davon passt noch zum aktuellen Stand. Es wurde nichts geändert.'});return}
    // Gespeichert als Änderung des Assistenten mit der Anfrage der Person (Projekt-Ereignis); Rückgängig ist die Person.
    b.setzeStand(r.stand);b.alsKi?.(anfrage);b.geaendert();b.render();
    const teile=[];
    if(r.bieter)teile.push(r.bieter+' Bieter');
    if(r.zeilen)teile.push(r.zeilen+(r.zeilen===1?' Teilleistung':' Teilleistungen'));
    if(r.werte)teile.push(r.werte+(r.werte===1?' Betrag':' Beträge'));
    if(r.vergabe)teile.push('Vergabevorschlag');
    const id='u'+Date.now().toString(36);
    rueckgaengig={id,vorher,nachher:JSON.stringify(b.stand())};
    merke({role:'assistant',kind:'receipt',undo:id,body:'Übernommen: '+teile.join(', ')+(r.weg?'; '+r.weg+' nicht mehr passende Teile weggelassen':'')+'.'});
  }
  function rueckgaengigMachen(){
    if(!rueckgaengig||!unveraendert()||!b.darfBearbeiten())return;
    b.setzeStand(JSON.parse(rueckgaengig.vorher));rueckgaengig=null;
    b.geaendert();b.render();
    merke({role:'assistant',kind:'receipt',body:'Rückgängig gemacht: der Kostenvergleich steht wieder wie vor der Übernahme.'});
  }
  const STARTS={angebot:'Werte das Angebot aus: Bieter mit Datum, ob die Beträge die Umsatzsteuer enthalten, und je Teilleistung Betrag und Umfang (was enthalten ist und was nicht). Ordne die Beträge den bestehenden Teilleistungen zu, wo sie passen.',
    tabelle:'Übernimm den Kostenvergleich aus der Tabelle: Bieter mit Datum, Teilleistungen (vergleichbar oder weitere) und je Zelle Betrag und Umfang, wie in der Tabelle.',
    umfang:'Vergleiche den Umfang der Angebote je Teilleistung: was ist bei wem enthalten, was fehlt, wo sind die Beträge deshalb nicht vergleichbar? Schlag den Stand der Zellen vor, wo es nötig ist.',
    fragen:'Welche Fragen sollten wir im Bietergespräch klären, je Bieter, damit die Angebote vergleichbar werden?',
    vergabe:'Entwirf einen Vergabevorschlag: vergleichbare Leistungen, Abweichungen zum günstigsten Bieter und zur Kostenberechnung, Unterschiede im Umfang, offene Fragen und eine Empfehlung.'};
  function start(art){
    if(art==='angebot'||art==='tabelle'){startArt=art;$('#asDatei').click();return}
    text.value=STARTS[art]||'';hoehe();void senden();
  }

  // ---------- Öffnen, Schließen, Abgleich mit der Seite ----------
  function umschalten(){
    offen=!offen;
    if(offen){if(!bereit)geprueft=false;void pruefeStatus();void ladeVerlauf()}
    sync();
    if(offen)setTimeout(()=>text.focus(),0);
  }
  function oeffnen(art=''){
    if(!offen)umschalten();
    if(art==='vergabe'){const los=()=>{if(bereit){text.value=STARTS.vergabe;hoehe();void senden()}else if(!geprueft||$('#asModell').textContent.startsWith('Prüfe'))setTimeout(los,400)};los()}
  }
  function sync(){
    aside.hidden=!b.doc()?.id;
    zeigeFenster();
    if(offen&&!aside.hidden){zeigeAnhaenge();zeigeEingabe();zeigeVorschlag();const u=$('.as-undo');if(u&&!unveraendert())zeigeVerlauf()}
  }
  aside.addEventListener('click',ev=>{
    const el=ev.target.closest('[data-as]');if(!el)return;
    const a=el.dataset.as;
    if(a==='zu'){offen=false;sync();return}
    if(a==='datei'){startArt='';$('#asDatei').click();return}
    if(a==='start'){start(el.dataset.start);return}
    if(a==='anhang-weg'){if(el.dataset.i==='t')tabelle=null;else anhaenge.splice(Number(el.dataset.i),1);zeigeAnhaenge();return}
    if(a==='uebernehmen'){uebernehmen();return}
    if(a==='verwerfen'){vorschlag=null;merke({role:'assistant',kind:'answer',body:'Vorschlag verworfen. Es wurde nichts geändert.'});return}
    if(a==='rueckgaengig'){rueckgaengigMachen();return}
  });
  $('#asForm').addEventListener('submit',ev=>{ev.preventDefault();void senden()});
  $('#asDatei').addEventListener('change',ev=>{const f=[...(ev.target.files||[])];ev.target.value='';if(f.length)void nimmDateien(f);else startArt=''});
  text.addEventListener('input',hoehe);
  text.addEventListener('keydown',ev=>{
    const tippen=root.matchMedia?.('(pointer: coarse)')?.matches;
    if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&!tippen){ev.preventDefault();void senden()}
  });
  aside.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ev.isComposing){ev.preventDefault();offen=false;sync()}});
  aside.addEventListener('dragover',ev=>{if(bereit&&ev.dataTransfer?.types?.includes('Files')){ev.preventDefault();aside.classList.add('ziel')}});
  aside.addEventListener('dragleave',ev=>{if(ev.target===aside)aside.classList.remove('ziel')});
  aside.addEventListener('drop',ev=>{aside.classList.remove('ziel');if(!bereit||!ev.dataTransfer?.files?.length)return;ev.preventDefault();void nimmDateien([...ev.dataTransfer.files])});
  sync();
  return {offen:()=>offen,oeffnen,umschalten,sync};
}

return Object.freeze({VERSION,tabelleText,wendeAn,init});
});
