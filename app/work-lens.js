// TBA Office · Abschnitte des Projekts in der Seitenleiste (B2, 27.11.2026; Entwurf von Gari freigegeben: «con la barra
// reducida a iconos»). Am Desktop stehen Projektwahl und Abschnitte (Panorama, Planner, Terminplan …) unter «Work» in
// den Ansichten; die Reiterzeile und die Projektzeile oben entfallen, das Werkzeug bekommt den Platz. Auf Symbole
// reduziert bleiben Projektkürzel und Symbole der Abschnitte. Die Logik bleibt in work.js: diese Datei spiegelt die
// Reiter und die Projektwahl und klickt sie an; ändert work.js etwas, zeichnet sie neu (MutationObserver).
(()=>{
  'use strict';
  const lenses=document.getElementById('desktopLenses');
  const workItem=lenses&&lenses.querySelector('.lens-nav-item[data-nav="work"]');
  if(!lenses||!workItem)return;
  const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+p+'</svg>';
  const NAV=typeof NAV_ICONS!=='undefined'?NAV_ICONS:{};
  const ICONS={
    overview:svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>'),
    leitidee:svg('<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.74c.63.5 1 1.27 1 2.26h6c0-.99.37-1.76 1-2.26A7 7 0 0 0 12 2z"/>'),
    skizzen:svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
    knowledge:svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
    desktop:svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'),
    planner:svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>'),
    listen:svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>'),
    austausch:svg('<path d="M3 8h14"/><path d="m13 4 4 4-4 4"/><path d="M21 16H7"/><path d="m11 12-4 4 4 4"/>'),
    baurecht:svg('<path d="M12 3v18M7 21h10"/><path d="M4 7h2c2 0 4-1 6-2 2 1 4 2 6 2h2"/><path d="m2 15 3-8 3 8a4.5 4.5 0 0 1-6 0zM16 15l3-8 3 8a4.5 4.5 0 0 1-6 0z"/>'),
    modell:svg('<path d="m12 2.8 8 4.4v9.6l-8 4.4-8-4.4V7.2z"/><path d="m4 7.2 8 4.4 8-4.4M12 11.6v9.6"/>'),
    machbarkeit:svg('<path d="M2 21h20"/><path d="M4 21V11l5-4 5 4v10"/><path d="M14 21v-7l3-2 3 2v7"/>'),
    terminplan:svg('<path d="M3 3v18h18"/><path d="M7 8h6M10 12h7M8 16h5"/>'),
    kostenverfolgung:svg('<path d="M3 20h18"/><path d="m4 15 5-5 4 3 7-8"/><path d="M15 5h5v5"/>'),
    kosten:NAV.kosten,controlling:NAV.controlling,mustermappe:NAV.mappe,produkte:NAV.produkte,hersteller:NAV.hersteller,
    threads:svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>')
  };
  const PLUS=svg('<path d="M12 5v14M5 12h14"/>'),PFEIL=svg('<path d="m6 9 6 6 6-6"/>');
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Kürzel für die schmale Leiste: Anfangsbuchstaben der ersten zwei großgeschriebenen Wörter («Wohnhaus am Lindenweg»
  // → WL), sonst der ersten zwei Wörter, bei einem Wort dessen erste zwei Buchstaben.
  function kuerzel(name){
    const woerter=String(name||'').split(/[\s·\-–]+/).filter(w=>/\p{L}/u.test(w));
    const gross=woerter.filter(w=>/^\p{Lu}/u.test(w)),wahl=gross.length>1?gross:woerter;
    const k=wahl.length>1?wahl[0].match(/\p{L}/u)[0]+wahl[1].match(/\p{L}/u)[0]:(wahl[0]||'').replace(/[^\p{L}\p{N}]/gu,'').slice(0,2);
    return k.toLocaleUpperCase('de-DE')||'·';
  }
  const box=document.createElement('div');
  box.id='lensWork';box.className='lens-work';box.hidden=true;
  workItem.after(box);

  const tabs=()=>[...document.querySelectorAll('.work-tabs [data-work-view]')];
  const plus=()=>document.querySelector('.work-tabs [data-work-abschnitte]');
  const projekte=()=>[...document.querySelectorAll('.work-project-switch [data-work-project]')];
  // Fassungen des geöffneten Werkzeugs (Terminpläne LPH 3/5, Mappen, Kostenberechnungen): die Wahl aus der Leiste
  // über dem Werkzeug steht am Desktop unter dem Abschnitt in der Seitenleiste.
  function fassungen(){
    const pane=[...document.querySelectorAll('#workToolHost [data-work-tool-pane]')].find(p=>!p.hidden&&!document.getElementById('workToolHost')?.hidden);
    const bar=pane&&pane.querySelector('.work-tool-bar');
    if(!bar||bar.hidden)return {ansicht:null,liste:[],neu:null};
    return {ansicht:pane.dataset.workToolPane,
      liste:[...bar.querySelectorAll('[data-work-tool-pick]')].map(b=>({id:b.dataset.workToolPick,text:b.textContent.replace(/\s+/g,' ').trim(),aktiv:b.getAttribute('aria-selected')==='true'})),
      neu:bar.querySelector('[data-work-tool-create]')?.textContent.trim()||null};
  }
  // Das Wissen (B2, wie im Entwurf: «die Seitenliste wandert in die Leiste links»): Neu, Entscheidungen und die Seiten
  // stehen unter dem Abschnitt «Wissen»; ein Klick klickt den Eintrag in der Liste des Wissens.
  function wissenEintraege(){
    return [...document.querySelectorAll('#workBody .wissen-liste .wissen-sonder,#workBody .wissen-liste .wissen-eintrag')];
  }
  function wissen(){
    return wissenEintraege().map((b,i)=>({i,aktiv:b.classList.contains('is-aktiv'),sonder:b.classList.contains('wissen-sonder'),
      text:(b.querySelector('strong')?.textContent||b.firstChild?.textContent||'').trim(),zahl:b.querySelector('.wissen-zahl')?.textContent.trim()||''}));
  }
  function lage(){
    const sichtbar=tabs().filter(b=>!b.hidden);
    const alle=projekte(),aktiv=alle.find(b=>b.classList.contains('active'));
    const name=(aktiv&&aktiv.textContent.trim())||document.getElementById('workProjectTitle')?.textContent.trim()||'Work';
    return {sichtbar,alle,name,titel:aktiv?.getAttribute('title')||name,plus:!!plus()&&!plus().hidden,fassungen:fassungen(),wissen:wissen()};
  }
  let menue=null;
  function schliesseMenue(){if(!menue)return;menue.remove();menue=null;box.querySelector('.lens-work-projekt')?.setAttribute('aria-expanded','false');
    document.removeEventListener('pointerdown',aussen,true);document.removeEventListener('keydown',taste,true)}
  function aussen(e){if(!e.target.closest?.('.lens-work-menue,.lens-work-projekt'))schliesseMenue()}
  function taste(e){if(e.key==='Escape'){schliesseMenue();box.querySelector('.lens-work-projekt')?.focus()}}
  function oeffneMenue(knopf){
    if(menue){schliesseMenue();return}
    const {alle}=lage();
    menue=document.createElement('div');
    menue.className='lens-work-menue';menue.setAttribute('role','menu');menue.setAttribute('aria-label','Projekt wählen');
    menue.innerHTML=alle.map(b=>`<button type="button" role="menuitemradio" aria-checked="${b.classList.contains('active')}" data-lens-project="${esc(b.dataset.workProject)}"><span class="lens-work-chip" aria-hidden="true">${esc(kuerzel(b.textContent))}</span><span>${esc(b.getAttribute('title')||b.textContent)}</span></button>`).join('')||'<p>Keine Projekte.</p>';
    document.body.append(menue);
    const r=knopf.getBoundingClientRect();
    menue.style.left=Math.min(r.right+8,window.innerWidth-menue.offsetWidth-8)+'px';
    menue.style.top=Math.max(8,Math.min(r.top,window.innerHeight-menue.offsetHeight-8))+'px';
    knopf.setAttribute('aria-expanded','true');
    menue.addEventListener('click',e=>{
      const p=e.target.closest('[data-lens-project]');if(!p)return;
      schliesseMenue();
      document.querySelector('.work-project-switch [data-work-project="'+CSS.escape(p.dataset.lensProject)+'"]')?.click();
    });
    document.addEventListener('pointerdown',aussen,true);document.addEventListener('keydown',taste,true);
    menue.querySelector('[aria-checked="true"]')?.focus()||menue.querySelector('button')?.focus();
  }

  let geplant=false;
  function zeichne(){
    geplant=false;
    const {sichtbar,alle,name,titel,plus:mitPlus,fassungen:f,wissen:w}=lage();
    const an=sichtbar.length>0;
    box.hidden=!an;
    document.body.classList.toggle('lens-work-an',an);
    if(!an){schliesseMenue();return}
    box.innerHTML=`<button type="button" class="lens-work-projekt" aria-haspopup="menu" aria-expanded="${menue?'true':'false'}" title="${esc(alle.length>1?'Projekt wechseln · '+titel:titel)}" ${alle.length?'':'disabled'}>
        <span class="lens-work-chip" aria-hidden="true">${esc(kuerzel(name))}</span><span class="lens-work-name">${esc(name)}</span>${alle.length>1?'<span class="lens-work-pfeil">'+PFEIL+'</span>':''}</button>
      <div class="lens-work-liste" role="tablist" aria-label="Abschnitte des Projekts">${sichtbar.map(b=>{
        const v=b.dataset.workView,label=b.textContent.trim(),aktiv=b.classList.contains('active');
        const knopf=`<button type="button" role="tab" aria-selected="${aktiv}" class="lens-work-abschnitt${aktiv?' active':''}" data-lens-view="${esc(v)}" title="${esc(label)}"><span class="lens-work-icon">${ICONS[v]||ICONS.overview}</span><span class="lens-work-label">${esc(label)}</span></button>`;
        if(aktiv&&v==='knowledge'&&w.length)return knopf+`<div class="lens-work-fassungen lens-work-wissen" role="group" aria-label="Projektwissen">${w.map(x=>
          `<button type="button" class="lens-work-fassung${x.aktiv?' active':''}${x.sonder?' lens-work-sonder':''}" aria-pressed="${x.aktiv}" data-lens-wissen="${x.i}" title="${esc(x.text)}"><span class="lens-work-punkt" aria-hidden="true"></span><span class="lens-work-label">${esc(x.text)}</span>${x.zahl?`<span class="lens-work-zahl">${esc(x.zahl)}</span>`:''}</button>`).join('')}</div>`;
        if(!aktiv||f.ansicht!==v||!(f.liste.length||f.neu))return knopf;
        return knopf+`<div class="lens-work-fassungen" role="group" aria-label="${esc(label)} wählen">${f.liste.map(x=>
          `<button type="button" class="lens-work-fassung${x.aktiv?' active':''}" aria-pressed="${x.aktiv}" data-lens-fassung="${esc(x.id)}" title="${esc(x.text)}"><span class="lens-work-punkt" aria-hidden="true"></span><span class="lens-work-label">${esc(x.text)}</span></button>`).join('')}${f.neu?
          `<button type="button" class="lens-work-fassung lens-work-fassung-neu" data-lens-fassung-neu title="${esc(f.neu)}"><span class="lens-work-punkt" aria-hidden="true">+</span><span class="lens-work-label">${esc(f.neu)}</span></button>`:''}</div>`}).join('')}
        ${mitPlus?`<button type="button" class="lens-work-plus" data-lens-plus aria-haspopup="dialog" title="Abschnitt hinzufügen" aria-label="Abschnitt hinzufügen"><span class="lens-work-icon">${PLUS}</span><span class="lens-work-label">Abschnitt</span></button>`:''}
      </div>`;
    melden();
  }
  function planen(){if(geplant)return;geplant=true;requestAnimationFrame(zeichne)}
  // Auf Symbole reduziert (B2, wie im Entwurf: «Bodenbeläge ▾» am Anfang der Werkzeugzeile): die Seite im Reiter fragt
  // hier nach den Fassungen (shared/reiter-fassung.js) und wählt über die Leiste über dem Werkzeug, die dann entfällt.
  // Hat die Seite keinen Ort dafür, bleibt die Leiste.
  const paneVon=win=>[...document.querySelectorAll('#workToolHost [data-work-tool-pane]')].find(p=>p.querySelector('iframe')?.contentWindow===win)||null;
  const reduziert=()=>['desk-enabled','minds-nav-collapsed','lens-work-an'].every(k=>document.body.classList.contains(k));
  window.TBA_WORK_FASSUNG={
    ort(win,da){
      const pane=paneVon(win);if(!pane||(pane.dataset.fassungImWerkzeug==='1')===!!da)return;
      if(da)pane.dataset.fassungImWerkzeug='1';else delete pane.dataset.fassungImWerkzeug;
    },
    lage(win){
      const pane=paneVon(win),bar=pane&&pane.querySelector('.work-tool-bar');
      if(!bar||bar.hidden||!reduziert())return {zeigen:false};
      return {zeigen:true,titel:(pane.getAttribute('aria-label')||'Fassung')+' wählen',
        liste:[...bar.querySelectorAll('[data-work-tool-pick]')].map(b=>({id:b.dataset.workToolPick,text:b.textContent.replace(/\s+/g,' ').trim(),aktiv:b.getAttribute('aria-selected')==='true'})),
        neu:bar.querySelector('[data-work-tool-create]')?.textContent.trim()||''};
    },
    waehlen(win,id){paneVon(win)?.querySelector('.work-tool-bar [data-work-tool-pick="'+CSS.escape(String(id))+'"]')?.click()},
    anlegen(win){paneVon(win)?.querySelector('.work-tool-bar [data-work-tool-create]')?.click()}
  };
  let gemeldet=false;
  function melden(){
    if(gemeldet)return;gemeldet=true;
    requestAnimationFrame(()=>{gemeldet=false;
      for(const f of document.querySelectorAll('#workToolHost [data-work-tool-pane] iframe'))
        try{const w=f.contentWindow;if(w)w.dispatchEvent(new w.Event('tba-work-fassung'))}catch{}});
  }
  box.addEventListener('click',e=>{
    const v=e.target.closest('[data-lens-view]');
    if(v){document.querySelector('.work-tabs [data-work-view="'+CSS.escape(v.dataset.lensView)+'"]')?.click();return}
    const fa=e.target.closest('[data-lens-fassung]');
    if(fa){[...document.querySelectorAll('#workToolHost [data-work-tool-pane]:not([hidden]) .work-tool-bar [data-work-tool-pick]')]
      .find(b=>b.dataset.workToolPick===fa.dataset.lensFassung)?.click();return}
    const wi=e.target.closest('[data-lens-wissen]');
    if(wi){wissenEintraege()[Number(wi.dataset.lensWissen)]?.click();return}
    if(e.target.closest('[data-lens-fassung-neu]')){document.querySelector('#workToolHost [data-work-tool-pane]:not([hidden]) .work-tool-bar [data-work-tool-create]')?.click();return}
    const p=e.target.closest('[data-lens-plus]');
    if(p){window.TBA_WORK_ABSCHNITTE?.oeffnen?.(p);return}
    const projekt=e.target.closest('.lens-work-projekt');
    if(projekt&&lage().alle.length>1)oeffneMenue(projekt);
  });
  const beobachter=new MutationObserver(planen);
  const beobachte=()=>{
    for(const el of [document.querySelector('.work-tabs'),document.querySelector('.work-project-switch'),document.getElementById('workProjectTitle'),document.getElementById('workToolHost')])
      if(el)beobachter.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden','title','aria-selected']});
  };
  beobachte();planen();
  // Leiste auf- oder zugeklappt: die Seiten im Reiter zeigen die Fassung oder nicht.
  new MutationObserver(melden).observe(document.body,{attributes:true,attributeFilter:['class']});
  // Das Wissen zeichnet sich in #workBody; der Rest von Work (Planner beim Ziehen) soll die Leiste nicht neu zeichnen.
  const body=document.getElementById('workBody');
  let wissenDa=false;
  if(body)new MutationObserver(()=>{const da=!!body.querySelector('.wissen-liste');if(da||wissenDa){wissenDa=da;planen()}})
    .observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  window.TBA_WORK_LENS={zeichne,kuerzel};
})();
