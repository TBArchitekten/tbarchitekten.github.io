// Entwurfskarte (01.12.2026, Gari: «la tarjeta de correo es una excelente propuesta, me encanta como lo hace Claude, a
// veces da hasta más de una propuesta, y además después de la tarjeta da una explicación»). Eine Nachricht, die die
// Person selbst verschickt: ein bis drei Fassungen (Reiter), Betreff, Text, «Kopieren» und bei E-Mails «In Mail
// öffnen». Die Daten kommen vom Motor (entwurf_zeigen → metadata.message_draft); die Erklärung steht darunter als
// normale Antwort. Gilt im Chat mit dem Assistenten und in den Threads.
(function(){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fassungen=e=>(e&&Array.isArray(e.varianten)?e.varianten:[]).filter(v=>v&&String(v.text||'').trim()).slice(0,3);
  const adresse=a=>/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(String(a||''))?String(a):'';

  // mailto mit Betreff und Text; die Adresse nur, wenn sie eine reine Adresse ist.
  function mailto(e,v){
    const teile=[];
    if(v?.betreff)teile.push('subject='+encodeURIComponent(String(v.betreff)));
    teile.push('body='+encodeURIComponent(String(v?.text||'')));
    return 'mailto:'+encodeURIComponent(adresse(e?.an)).replace(/%40/g,'@')+'?'+teile.join('&');
  }

  // Kalender-Knopf (05.12.2026, Gari: «Botón sí»): nennt eine Fassung einen Tag, zeigt die Karte darunter selbst
  // «In den Kalender: Fr 11.12., 10:00» (bei «bis …» eine Aufgabe). Ein Tippen trägt ein, «Rückgängig» nimmt es zurück.
  const KAL='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  function terminKnopf(t,eingetragen){
    const was=window.TBA_TERMIN_ERKENNEN.beschriftung(t);
    const daten=`data-key="${esc(t.key)}" data-datum="${esc(t.datum)}" data-start="${esc(t.start||'')}" data-ende="${esc(t.ende||'')}" data-frist="${t.frist?'1':''}" data-titel="${esc(t.titel)}" data-notiz="${esc(t.notiz)}"`;
    if(eingetragen)return `<span class="entwurf-termin is-eingetragen" ${daten}><span>${KAL}${t.frist?'Aufgabe angelegt':'Im Kalender'}: ${esc(t.frist?'bis '+was:was)}</span>`+
      `<button type="button" data-entwurf-zurueck aria-label="${esc((t.frist?'Aufgabe':'Termin')+' '+was+' wieder entfernen')}">Rückgängig</button></span>`;
    return `<span class="entwurf-termin" ${daten}><button type="button" data-entwurf-termin>${KAL}${t.frist?'Als Aufgabe: bis ':'In den Kalender: '}${esc(was)}</button></span>`;
  }
  function termine(e,v,am){
    const erkennen=window.TBA_TERMIN_ERKENNEN;
    if(!erkennen)return '';
    let liste=[];
    try{liste=erkennen.termineImText((v.betreff?v.betreff+'\n':'')+String(v.text||''),am?new Date(am):new Date())}catch{return ''}
    if(!liste.length)return '';
    const app=window.ISABELLA_APP;
    return `<div class="entwurf-termine">${liste.map(t=>{
      const x={...t,key:erkennen.schluessel(e.art||'',v.betreff||'',v.text||'',t.datum,t.start||'',t.frist?'f':'t'),
        titel:erkennen.titel(v.betreff,t.frist),notiz:'Aus dem Entwurf «'+String(v.titel||'Entwurf')+'»: '+t.quelle};
      let schon=false;try{schon=!!app?.entwurfEintrag?.(x.key)}catch{}
      return terminKnopf(x,schon);
    }).join('')}</div>`;
  }

  function html(e,{am=null}={}){
    const liste=fassungen(e);
    if(!liste.length)return '';
    const email=(e.art||'email')==='email';
    const reiter=`<div class="entwurf-reiter" role="tablist" aria-label="Fassungen">${liste.map((v,i)=>
      `<button type="button" role="tab" aria-selected="${i===0?'true':'false'}" data-entwurf-reiter="${i}"${i===0?' class="is-aktiv"':''}>${esc(v.titel||'Entwurf')}</button>`).join('')}</div>`;
    const teile=liste.map((v,i)=>`<div class="entwurf-fassung" role="tabpanel" data-entwurf-fassung="${i}"${i?' hidden':''}>`+
      (v.betreff?`<div class="entwurf-betreff"><span>Betreff:</span><strong>${esc(v.betreff)}</strong></div>`:'')+
      `<div class="entwurf-text">${esc(v.text)}</div>`+
      `<div class="entwurf-aktionen"><button type="button" data-entwurf-kopieren="${i}">Kopieren</button>`+
      (email?`<a href="${esc(mailto(e,v))}" data-entwurf-mail="${i}">In Mail öffnen</a>`:'')+`</div>`+termine(e,v,am)+`</div>`).join('');
    return `<section class="entwurf-karte" data-entwurf aria-label="Entwurf">${reiter}${teile}</section>`;
  }

  async function kopieren(text){
    try{await navigator.clipboard.writeText(text);return true}catch{}
    try{
      const f=document.createElement('textarea');f.value=text;f.setAttribute('readonly','');f.style.position='fixed';f.style.opacity='0';
      document.body.appendChild(f);f.select();const ok=document.execCommand('copy');f.remove();return ok;
    }catch{return false}
  }

  // Ein Zuhörer für alle Karten der Seite (Chat und Threads werden neu gezeichnet).
  document.addEventListener('click',ev=>{
    const reiter=ev.target.closest?.('[data-entwurf-reiter]');
    if(reiter){
      const karte=reiter.closest('[data-entwurf]'),i=reiter.dataset.entwurfReiter;
      karte.querySelectorAll('[data-entwurf-reiter]').forEach(b=>{const an=b.dataset.entwurfReiter===i;b.classList.toggle('is-aktiv',an);b.setAttribute('aria-selected',an?'true':'false')});
      karte.querySelectorAll('[data-entwurf-fassung]').forEach(f=>{f.hidden=f.dataset.entwurfFassung!==i});
      return;
    }
    const termin=ev.target.closest?.('[data-entwurf-termin],[data-entwurf-zurueck]');
    if(termin){
      const box=termin.closest('.entwurf-termin'),d=box?.dataset,app=window.ISABELLA_APP;
      if(!d||!app?.entwurfEintragen)return;
      const t={key:d.key,datum:d.datum,start:d.start||null,ende:d.ende||null,frist:d.frist==='1',titel:d.titel,notiz:d.notiz};
      let ok=false;
      try{ok=termin.hasAttribute('data-entwurf-zurueck')?!!app.entwurfZuruecknehmen(t.key):!!app.entwurfEintragen(t)}catch{ok=false}
      if(!ok){termin.textContent='Nicht eingetragen';setTimeout(()=>{if(box.isConnected)box.outerHTML=terminKnopf(t,!!app.entwurfEintrag?.(t.key))},1800);return}
      const neu=document.createElement('span');neu.innerHTML=terminKnopf(t,!!app.entwurfEintrag?.(t.key));
      const ersatz=neu.firstElementChild;box.replaceWith(ersatz);
      ersatz.querySelector('button')?.focus();
      return;
    }
    const knopf=ev.target.closest?.('[data-entwurf-kopieren]');
    if(knopf){
      const karte=knopf.closest('[data-entwurf]');
      const text=karte?.querySelector(`[data-entwurf-fassung="${knopf.dataset.entwurfKopieren}"] .entwurf-text`)?.textContent||'';
      void kopieren(text).then(ok=>{
        knopf.textContent=ok?'Kopiert':'Nicht kopiert';
        setTimeout(()=>{if(knopf.isConnected)knopf.textContent='Kopieren'},1800);
      });
    }
  });

  window.TBA_ENTWURF={html,mailto};
})();
