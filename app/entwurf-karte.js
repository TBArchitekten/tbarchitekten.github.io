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

  function html(e){
    const liste=fassungen(e);
    if(!liste.length)return '';
    const email=(e.art||'email')==='email';
    const reiter=`<div class="entwurf-reiter" role="tablist" aria-label="Fassungen">${liste.map((v,i)=>
      `<button type="button" role="tab" aria-selected="${i===0?'true':'false'}" data-entwurf-reiter="${i}"${i===0?' class="is-aktiv"':''}>${esc(v.titel||'Entwurf')}</button>`).join('')}</div>`;
    const teile=liste.map((v,i)=>`<div class="entwurf-fassung" role="tabpanel" data-entwurf-fassung="${i}"${i?' hidden':''}>`+
      (v.betreff?`<div class="entwurf-betreff"><span>Betreff:</span><strong>${esc(v.betreff)}</strong></div>`:'')+
      `<div class="entwurf-text">${esc(v.text)}</div>`+
      `<div class="entwurf-aktionen"><button type="button" data-entwurf-kopieren="${i}">Kopieren</button>`+
      (email?`<a href="${esc(mailto(e,v))}" data-entwurf-mail="${i}">In Mail öffnen</a>`:'')+`</div></div>`).join('');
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
